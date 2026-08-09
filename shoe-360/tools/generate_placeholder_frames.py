"""
Placeholder frame generator for the Eclipse One 360 viewer.

Renders a procedural sneaker form across a 2D turntable grid so the web viewer
can be built and tested before the real Blender renders exist. Output matches
the contract in RENDER-SPEC.md exactly -- same grid, same naming, same framing,
same transparent background -- so real frames drop in with no code changes.

Geometry is a lofted solid: cross-sections swept from heel to toe, coloured by
height into outsole / midsole / Air window / upper. Software z-buffer raster,
Gouraud shaded, rendered at 2x and downsampled for clean alpha edges.

Usage:
    python generate_placeholder_frames.py            # full grid (252 frames)
    python generate_placeholder_frames.py --preview  # 3 frames, for eyeballing
"""

import argparse
import json
import math
import os
import time

import numpy as np
from PIL import Image

# --------------------------------------------------------------------------
# RENDER CONTRACT -- these values must match the Blender render exactly.
# --------------------------------------------------------------------------
COLS = 36                 # horizontal steps -> 360 / 36 = 10 deg apart
ROWS = 7                  # vertical steps
ELEVATIONS = [45, 30, 15, 0, -15, -30, -45]   # row 0 = top-down .. row 6 = sole
PITCH_DEG = 35.0          # heel-up pose, locked across every frame
OUT_SIZE = 720            # final square frame, px
SUPERSAMPLE = 2           # render at OUT_SIZE * this, then downsample
FOV_DEG = 26.0            # long-lens product look, minimal edge distortion
FILL = 0.80               # fraction of frame the shoe spans at its widest

# --------------------------------------------------------------------------
# Mesh resolution
# --------------------------------------------------------------------------
STATIONS = 48             # cross-sections heel -> toe
RING = 32                 # points per cross-section
LENGTH = 2.6              # heel-to-toe span in local units

# --------------------------------------------------------------------------
# Palette, sampled from the Eclipse One product shots (linear-ish sRGB 0..1)
# --------------------------------------------------------------------------
C_OUTSOLE = np.array([0.11, 0.11, 0.12])
C_MIDSOLE = np.array([0.93, 0.93, 0.91])
C_AIR = np.array([0.87, 0.45, 0.17])
C_UPPER_GREY = np.array([0.30, 0.30, 0.31])
C_UPPER_BLACK = np.array([0.10, 0.10, 0.11])
C_SWOOSH = np.array([0.72, 0.73, 0.75])

# --------------------------------------------------------------------------
# Silhouette control points, traced off the side-profile product shot.
# Each is (t, value) with t = 0 at the heel and 1 at the toe.
# --------------------------------------------------------------------------
CP_BOTTOM = [(0.00, -0.22), (0.05, -0.34), (0.14, -0.385), (0.34, -0.395),
             (0.58, -0.392), (0.78, -0.368), (0.92, -0.312), (1.00, -0.215)]
CP_TOP = [(0.00, 0.245), (0.09, 0.330), (0.17, 0.310), (0.30, 0.238),
          (0.40, 0.205), (0.55, 0.178), (0.70, 0.108), (0.85, -0.020),
          (0.94, -0.115), (1.00, -0.205)]
CP_WIDTH = [(0.00, 0.150), (0.09, 0.235), (0.22, 0.292), (0.40, 0.330),
            (0.60, 0.358), (0.72, 0.365), (0.84, 0.330), (0.94, 0.235),
            (1.00, 0.095)]
# Midsole cap height above the sole underside -- chunky at the heel, slim at
# the toe, which is what gives the Air Max stance.
CP_MIDSOLE = [(0.00, 0.30), (0.16, 0.315), (0.40, 0.245), (0.65, 0.195),
              (0.85, 0.155), (1.00, 0.130)]

# The control points above are traced in profile proportions; these scale them
# to a real runner's aspect ratio (roughly 300 x 110 x 130 mm).
Z_SCALE = 1.50
W_SCALE = 1.30

_CURVE_RES = 512
_curves = {}


def smoothstep(edge0, edge1, x):
    t = np.clip((x - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def _curve(name, control):
    """Piecewise-linear control points, smoothed into a fair curve."""
    if name in _curves:
        return _curves[name]
    grid = np.linspace(0.0, 1.0, _CURVE_RES)
    ts = [p[0] for p in control]
    vs = [p[1] for p in control]
    vals = np.interp(grid, ts, vs)
    # Gaussian blur to round off the control-point corners, edge-clamped so
    # the heel and toe extremes are not pulled inward.
    k = np.exp(-np.linspace(-2.5, 2.5, 41) ** 2)
    k /= k.sum()
    padded = np.concatenate([np.full(20, vals[0]), vals, np.full(20, vals[-1])])
    vals = np.convolve(padded, k, mode='valid')
    _curves[name] = (grid, vals)
    return _curves[name]


def profile(t):
    """Shoe silhouette at normalised length t (0 = heel, 1 = toe).

    Returns (bottom_z, top_z, half_width, midsole_cap).
    """
    gb, vb = _curve('bottom', CP_BOTTOM)
    gt, vt = _curve('top', CP_TOP)
    gw, vw = _curve('width', CP_WIDTH)
    gm, vm = _curve('mid', CP_MIDSOLE)
    bottom = float(np.interp(t, gb, vb)) * Z_SCALE
    top = float(np.interp(t, gt, vt)) * Z_SCALE
    hw = max(float(np.interp(t, gw, vw)) * W_SCALE, 0.055)
    mid = float(np.interp(t, gm, vm)) * Z_SCALE
    # Never let the upper collapse through the midsole at the toe.
    top = max(top, bottom + mid + 0.06)
    return bottom, top, hw, mid


def section_points(t, n=RING):
    """Closed outline of one cross-section: flat-ish bottom, rounded top."""
    bottom, top, hw, _ = profile(t)
    zc = 0.5 * (top + bottom)
    hz = 0.5 * (top - bottom)

    pts = np.zeros((n, 3))
    for k in range(n):
        phi = 2.0 * math.pi * k / n
        c, s = math.cos(phi), math.sin(phi)
        # Superellipse exponent: near-flat underside, rounded upper, and
        # slab-sided through the midsole so it reads as a moulded sole.
        n_exp = 3.2 if s >= 0 else 7.0
        p = 2.0 / n_exp
        y = hw * math.copysign(abs(c) ** p, c)
        z = zc + hz * math.copysign(abs(s) ** p, s)
        pts[k] = (0.0, y, z)
    return pts


def _swoosh_mask(t, z_rel, height):
    """Side-panel stripe standing in for the silver swoosh."""
    if not (0.26 < t < 0.76):
        return 0.0
    # Centreline sweeps up as it runs forward, thickening toward the hook.
    # Sits clear of the midsole seam, or the ring sampling swallows it.
    x = (t - 0.26) / 0.50
    centre = (0.52 + 0.22 * x ** 1.3) * height
    thick = (0.100 + 0.050 * x) * height
    d = abs(z_rel - centre) / thick
    return float(np.clip(1.6 - 1.6 * d, 0.0, 1.0))


def vertex_colour(t, z_rel, mid, hw, y, height):
    """Colour a vertex from length position, height above sole, and side."""
    if z_rel < 0.052 * Z_SCALE:
        return C_OUTSOLE
    if z_rel < mid:
        # Midsole wedge, with the orange Air window punched into the heel.
        ax = (t - 0.135) / 0.135
        az = (z_rel - 0.155 * Z_SCALE) / (0.105 * Z_SCALE)
        if ax * ax + az * az < 1.0:
            return C_AIR
        return C_MIDSOLE
    # Upper: grey ripstop mid-panel, black suede at toe, heel and collar.
    black = max(smoothstep(0.66, 0.90, t), smoothstep(0.26, 0.06, t))
    span = max(height - mid, 1e-3)
    black = max(black, smoothstep(0.55, 0.85, (z_rel - mid) / span) * 0.9)
    base = C_UPPER_GREY * (1.0 - black) + C_UPPER_BLACK * black

    # Swoosh only on the outer faces, never wrapped over the top of the shoe.
    if abs(y) > 0.62 * hw:
        s = _swoosh_mask(t, z_rel, height)
        if s > 0.0:
            return base * (1.0 - s) + C_SWOOSH * s
    return base


def build_mesh():
    """Loft the cross-sections into a closed solid with outward normals."""
    ts = np.linspace(0.0, 1.0, STATIONS)
    verts, cols = [], []

    for t in ts:
        pts = section_points(t)
        pts[:, 0] = (t - 0.5) * LENGTH       # heel -> toe along +X
        bottom, top, hw, mid = profile(t)
        for p in pts:
            verts.append(p)
            cols.append(vertex_colour(t, p[2] - bottom, mid, hw, p[1],
                                      top - bottom))

    verts = np.array(verts, dtype=np.float64)
    cols = np.array(cols, dtype=np.float64)

    faces = []
    for i in range(STATIONS - 1):
        for k in range(RING):
            a = i * RING + k
            b = i * RING + (k + 1) % RING
            c = (i + 1) * RING + (k + 1) % RING
            d = (i + 1) * RING + k
            faces.append((a, b, c))
            faces.append((a, c, d))

    # Cap both ends with a fan to the section centroid.
    for idx, base in ((0, 0), (STATIONS - 1, (STATIONS - 1) * RING)):
        ring = verts[base:base + RING]
        centre = ring.mean(axis=0)
        ci = len(verts)
        verts = np.vstack([verts, centre])
        t_end = ts[idx]
        bottom, top, hw, mid = profile(t_end)
        cols = np.vstack([cols, vertex_colour(t_end, centre[2] - bottom,
                                              mid, hw, 0.0, top - bottom)])
        for k in range(RING):
            a = base + k
            b = base + (k + 1) % RING
            faces.append((ci, a, b))

    faces = np.array(faces, dtype=np.int32)

    # Force outward winding: flip everything if the signed volume is negative.
    p0, p1, p2 = verts[faces[:, 0]], verts[faces[:, 1]], verts[faces[:, 2]]
    vol = np.sum(np.einsum('ij,ij->i', p0, np.cross(p1, p2))) / 6.0
    if vol < 0:
        faces = faces[:, ::-1].copy()

    # Smooth vertex normals, accumulated from face normals.
    p0, p1, p2 = verts[faces[:, 0]], verts[faces[:, 1]], verts[faces[:, 2]]
    fn = np.cross(p1 - p0, p2 - p0)
    vn = np.zeros_like(verts)
    for i in range(3):
        np.add.at(vn, faces[:, i], fn)
    lens = np.linalg.norm(vn, axis=1, keepdims=True)
    vn /= np.maximum(lens, 1e-9)

    return verts, faces, cols, vn


def apply_pitch(verts, normals, deg):
    """Rotate about Y so the heel lifts and the toe drops."""
    a = math.radians(deg)
    ca, sa = math.cos(a), math.sin(a)
    R = np.array([[ca, 0.0, sa],
                  [0.0, 1.0, 0.0],
                  [-sa, 0.0, ca]])
    return verts @ R.T, normals @ R.T


# Studio rig expressed in CAMERA space as (right, up, toward-viewer). The rig
# is parented to the orbiting camera, so every frame is lit identically -- a
# world-fixed rig would swing the key light behind the shoe on half the grid
# and render those frames as silhouettes.
KEY_CAM = np.array([-0.40, 0.55, 0.72])
FILL_CAM = np.array([0.75, -0.15, 0.55])


def shade(normals, colours, view_dir, basis):
    """Three-light studio rig: key, cool fill, rim. Matches the product shots."""
    right, true_up, forward = basis
    key = (right * KEY_CAM[0] + true_up * KEY_CAM[1] - forward * KEY_CAM[2])
    key /= np.linalg.norm(key)
    fill = (right * FILL_CAM[0] + true_up * FILL_CAM[1] - forward * FILL_CAM[2])
    fill /= np.linalg.norm(fill)

    n_key = np.clip(normals @ key, 0.0, 1.0)
    n_fill = np.clip(normals @ fill, 0.0, 1.0)
    rim = np.clip(1.0 - np.abs(normals @ view_dir), 0.0, 1.0) ** 2.5

    lit = colours * (0.42 + 0.66 * n_key[:, None] + 0.24 * n_fill[:, None])
    lit += rim[:, None] * 0.14
    # Restrained specular -- enough sheen to read as moulded rubber and
    # glossy heel counter without blowing out the panel colours.
    spec = n_key ** 30
    lit += spec[:, None] * 0.16
    return np.clip(lit, 0.0, 1.0)


def render(verts, faces, colours, normals, az_deg, el_deg, size, radius, centre):
    """Rasterise one frame to an RGBA array with a transparent background."""
    az, el = math.radians(az_deg), math.radians(el_deg)
    cam_dir = np.array([math.cos(el) * math.cos(az),
                        math.cos(el) * math.sin(az),
                        math.sin(el)])

    focal_half = math.tan(math.radians(FOV_DEG) / 2.0)
    dist = radius / (FILL * focal_half)
    cam = centre + cam_dir * dist

    forward = centre - cam
    forward /= np.linalg.norm(forward)
    world_up = np.array([0.0, 0.0, 1.0])
    if abs(forward @ world_up) > 0.999:
        world_up = np.array([0.0, 1.0, 0.0])
    right = np.cross(forward, world_up); right /= np.linalg.norm(right)
    true_up = np.cross(right, forward)

    rel = verts - cam
    depth = rel @ forward
    depth = np.maximum(depth, 1e-6)
    focal = (size / 2.0) / focal_half
    sx = size / 2.0 + focal * (rel @ right) / depth
    sy = size / 2.0 - focal * (rel @ true_up) / depth

    shaded = shade(normals, colours, -cam_dir, (right, true_up, forward))

    colour_buf = np.zeros((size, size, 3), dtype=np.float32)
    alpha_buf = np.zeros((size, size), dtype=np.float32)
    z_buf = np.full((size, size), np.inf, dtype=np.float32)

    fx, fy, fd = sx[faces], sy[faces], depth[faces]
    fc = shaded[faces]

    # No backface cull: the loft quads and the end-cap fans do not share a
    # winding convention, so culling punched holes through the caps. The
    # z-buffer resolves interior surfaces correctly on its own, and the
    # signed area is still needed for barycentric coordinates.
    area = ((fx[:, 1] - fx[:, 0]) * (fy[:, 2] - fy[:, 0])
            - (fx[:, 2] - fx[:, 0]) * (fy[:, 1] - fy[:, 0]))
    keep = np.abs(area) > 1e-9

    for i in np.nonzero(keep)[0]:
        x0, x1, x2 = fx[i]; y0, y1, y2 = fy[i]
        lo_x = max(int(math.floor(min(x0, x1, x2))), 0)
        hi_x = min(int(math.ceil(max(x0, x1, x2))), size - 1)
        lo_y = max(int(math.floor(min(y0, y1, y2))), 0)
        hi_y = min(int(math.ceil(max(y0, y1, y2))), size - 1)
        if lo_x > hi_x or lo_y > hi_y:
            continue

        xs = np.arange(lo_x, hi_x + 1) + 0.5
        ys = np.arange(lo_y, hi_y + 1) + 0.5
        gx, gy = np.meshgrid(xs, ys)

        inv = 1.0 / area[i]
        w0 = ((x1 - gx) * (y2 - gy) - (x2 - gx) * (y1 - gy)) * inv
        w1 = ((x2 - gx) * (y0 - gy) - (x0 - gx) * (y2 - gy)) * inv
        w2 = 1.0 - w0 - w1

        mask = (w0 >= 0) & (w1 >= 0) & (w2 >= 0)
        if not mask.any():
            continue

        d = w0 * fd[i, 0] + w1 * fd[i, 1] + w2 * fd[i, 2]
        sub_z = z_buf[lo_y:hi_y + 1, lo_x:hi_x + 1]
        write = mask & (d < sub_z)
        if not write.any():
            continue

        rgb = (w0[..., None] * fc[i, 0]
               + w1[..., None] * fc[i, 1]
               + w2[..., None] * fc[i, 2])

        sub_z[write] = d[write].astype(np.float32)
        colour_buf[lo_y:hi_y + 1, lo_x:hi_x + 1][write] = rgb[write]
        alpha_buf[lo_y:hi_y + 1, lo_x:hi_x + 1][write] = 1.0

    rgba = np.zeros((size, size, 4), dtype=np.uint8)
    rgba[..., :3] = np.clip(colour_buf * 255.0, 0, 255).astype(np.uint8)
    rgba[..., 3] = np.clip(alpha_buf * 255.0, 0, 255).astype(np.uint8)
    return rgba


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--preview', action='store_true',
                    help='render 3 sample frames instead of the full grid')
    ap.add_argument('--out', default=None, help='output directory')
    args = ap.parse_args()

    here = os.path.dirname(os.path.abspath(__file__))
    out_dir = args.out or os.path.normpath(os.path.join(here, '..', 'frames'))
    os.makedirs(out_dir, exist_ok=True)

    verts, faces, cols, normals = build_mesh()
    verts, normals = apply_pitch(verts, normals, PITCH_DEG)

    centre = 0.5 * (verts.min(axis=0) + verts.max(axis=0))
    radius = np.linalg.norm(verts - centre, axis=1).max()

    render_size = OUT_SIZE * SUPERSAMPLE
    jobs = []
    if args.preview:
        jobs = [(3, 0), (3, 9), (0, 18)]
    else:
        jobs = [(r, c) for r in range(ROWS) for c in range(COLS)]

    started = time.time()
    for n, (r, c) in enumerate(jobs, 1):
        az = c * (360.0 / COLS)
        el = ELEVATIONS[r]
        rgba = render(verts, faces, cols, normals, az, el,
                      render_size, radius, centre)
        img = Image.fromarray(rgba, 'RGBA').resize(
            (OUT_SIZE, OUT_SIZE), Image.LANCZOS)
        img.save(os.path.join(out_dir, f'frame_r{r}_c{c:02d}.png'))
        if n % 12 == 0 or n == len(jobs):
            rate = (time.time() - started) / n
            print(f'  {n}/{len(jobs)} frames  '
                  f'({rate:.2f}s each, {rate * (len(jobs) - n):.0f}s left)',
                  flush=True)

    if not args.preview:
        manifest = {
            'name': 'Eclipse One 360',
            'source': 'placeholder',
            'cols': COLS,
            'rows': ROWS,
            'azimuthStep': 360.0 / COLS,
            'elevations': ELEVATIONS,
            'pitchDeg': PITCH_DEG,
            'frameSize': OUT_SIZE,
            'equatorRow': ELEVATIONS.index(0),
            'pattern': 'frame_r{row}_c{col}.png',
            'colPad': 2,
        }
        with open(os.path.join(out_dir, 'manifest.json'), 'w') as fh:
            json.dump(manifest, fh, indent=2)
        print(f'manifest.json written -> {out_dir}')

    print(f'done in {time.time() - started:.1f}s')


if __name__ == '__main__':
    main()
