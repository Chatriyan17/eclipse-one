"""
Cut the studio background out of the Eclipse One turntable video.

Per-frame matting with rembg (isnet-general-use), then a matte cleanup pass
that the raw model output needs:

  * Levels stretch -- the model tops out at alpha 254, not 255, so the shoe
    body would composite as very slightly see-through. This pins the interior
    to fully opaque while leaving the edge gradient intact.
  * 1px erode -- edge pixels are a blend of shoe and the white studio
    background, so they carry a light fringe. Pulling the matte in by a pixel
    drops the contaminated band instead of baking a halo into the output.
  * Slight re-blur -- restores a soft edge after the erode, so the shoe does
    not composite with a stair-stepped outline.
  * Temporal smoothing -- per-frame matting flickers slightly on a rotating
    subject; a 3-frame weighted mean on alpha steadies it without ghosting.

Outputs a PNG sequence plus two videos: WebM/VP9 with alpha for the web, and
ProRes 4444 for editing tools that will not read WebM.

Usage:
    python remove_video_background.py <input.mp4> [--out DIR] [--fps 24]
"""

import argparse
import os
import shutil
import subprocess
import sys
import time

import cv2
import numpy as np
from PIL import Image

# Matte cleanup constants, tuned against this footage.
LEVELS_LO = 6         # below this -> fully transparent
LEVELS_HI = 248       # above this -> fully opaque
ERODE_PX = 1          # shrink the matte to drop the light fringe
EDGE_BLUR = 0.6       # gaussian sigma used to re-soften after eroding
TEMPORAL = (0.25, 0.50, 0.25)   # prev / current / next alpha weights


def run(cmd):
    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0:
        sys.stderr.write(proc.stderr[-4000:])
        raise SystemExit(f'command failed: {" ".join(cmd[:3])}...')
    return proc


def extract_frames(src, raw_dir, fps):
    os.makedirs(raw_dir, exist_ok=True)
    run(['ffmpeg', '-y', '-v', 'error', '-i', src,
         '-vsync', '0', os.path.join(raw_dir, 'f_%04d.png')])
    frames = sorted(f for f in os.listdir(raw_dir) if f.endswith('.png'))
    print(f'extracted {len(frames)} frames at {fps}fps')
    return frames


def clean_matte(alpha):
    """Levels, erode and re-soften a raw model matte."""
    a = alpha.astype(np.float32)
    a = (a - LEVELS_LO) / float(LEVELS_HI - LEVELS_LO)
    a = np.clip(a, 0.0, 1.0) * 255.0
    a = a.astype(np.uint8)

    if ERODE_PX > 0:
        k = np.ones((ERODE_PX * 2 + 1, ERODE_PX * 2 + 1), np.uint8)
        a = cv2.erode(a, k, iterations=1)
    if EDGE_BLUR > 0:
        a = cv2.GaussianBlur(a, (0, 0), EDGE_BLUR)
    return a


def matte_frames(raw_dir, frames, work_dir):
    """Run the model over every frame, writing cleaned RGBA to work_dir."""
    from rembg import new_session, remove

    os.makedirs(work_dir, exist_ok=True)
    session = new_session('isnet-general-use')

    rgbs, alphas = [], []
    started = time.time()
    for i, name in enumerate(frames, 1):
        img = Image.open(os.path.join(raw_dir, name)).convert('RGB')
        out = np.array(remove(img, session=session, post_process_mask=False))
        rgbs.append(out[..., :3])
        alphas.append(clean_matte(out[..., 3]))
        if i % 20 == 0 or i == len(frames):
            per = (time.time() - started) / i
            print(f'  matted {i}/{len(frames)}  '
                  f'({per:.2f}s each, {per * (len(frames) - i):.0f}s left)',
                  flush=True)
    return rgbs, alphas


def write_rgba(rgbs, alphas, out_dir):
    """Apply temporal alpha smoothing and write the RGBA sequence."""
    os.makedirs(out_dir, exist_ok=True)
    n = len(alphas)
    wp, wc, wn = TEMPORAL

    for i in range(n):
        # The clip is a full 360 loop, so the neighbours wrap.
        prev = alphas[(i - 1) % n].astype(np.float32)
        cur = alphas[i].astype(np.float32)
        nxt = alphas[(i + 1) % n].astype(np.float32)
        a = np.clip(wp * prev + wc * cur + wn * nxt, 0, 255).astype(np.uint8)

        rgba = np.dstack([rgbs[i], a])
        Image.fromarray(rgba, 'RGBA').save(
            os.path.join(out_dir, f'shoe_{i + 1:04d}.png'))
    print(f'wrote {n} RGBA frames -> {out_dir}')


def encode(png_dir, out_dir, fps):
    pattern = os.path.join(png_dir, 'shoe_%04d.png')
    webm = os.path.join(out_dir, 'shoe-360-transparent.webm')
    mov = os.path.join(out_dir, 'shoe-360-transparent.mov')

    # VP9 needs -auto-alt-ref 0 or the alpha plane is dropped.
    print('encoding WebM/VP9 with alpha...', flush=True)
    run(['ffmpeg', '-y', '-v', 'error', '-framerate', str(fps),
         '-i', pattern,
         '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p',
         '-crf', '22', '-b:v', '0', '-auto-alt-ref', '0',
         '-row-mt', '1', webm])

    print('encoding ProRes 4444 with alpha...', flush=True)
    run(['ffmpeg', '-y', '-v', 'error', '-framerate', str(fps),
         '-i', pattern,
         '-c:v', 'prores_ks', '-profile:v', '4444',
         '-pix_fmt', 'yuva444p10le', '-alpha_bits', '16', mov])

    return webm, mov


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src')
    ap.add_argument('--out', default=None)
    ap.add_argument('--fps', type=int, default=24)
    ap.add_argument('--keep-temp', action='store_true')
    args = ap.parse_args()

    here = os.path.dirname(os.path.abspath(__file__))
    out_dir = args.out or os.path.normpath(os.path.join(here, '..', 'video'))
    os.makedirs(out_dir, exist_ok=True)

    tmp = os.path.join(out_dir, '_tmp')
    raw_dir = os.path.join(tmp, 'raw')
    png_dir = os.path.join(out_dir, 'frames-rgba')

    frames = extract_frames(args.src, raw_dir, args.fps)
    rgbs, alphas = matte_frames(raw_dir, frames, tmp)
    write_rgba(rgbs, alphas, png_dir)
    webm, mov = encode(png_dir, out_dir, args.fps)

    if not args.keep_temp:
        shutil.rmtree(tmp, ignore_errors=True)

    for path in (webm, mov):
        print(f'{os.path.basename(path)}  '
              f'{os.path.getsize(path) / 1048576:.1f} MB')


if __name__ == '__main__':
    main()
