/*
 * Shoe360 -- drag-to-rotate viewer over a 2D turntable frame grid.
 *
 * The grid is COLS azimuth steps x ROWS elevation steps. Dragging left/right
 * walks the columns (wrapping), dragging up/down walks the rows (clamped).
 * Frames are plain transparent PNGs, so the shoe composites over whatever
 * background the page sets.
 *
 * Loading is progressive: the equator row loads first and the viewer becomes
 * interactive as soon as it is complete, then the remaining rows stream in
 * outward from the equator. Until a row has arrived, the nearest loaded row is
 * drawn, so vertical drag degrades gracefully instead of showing gaps.
 *
 *   const viewer = new Shoe360(canvas, { basePath: 'shoe-360/frames/' });
 *   await viewer.load(p => console.log(p.ratio));
 *   viewer.setAngles({ azimuth: 90, elevation: 0 });
 */
(function (global) {
  'use strict';

  var DEFAULTS = {
    basePath: 'shoe-360/frames/',
    dragSpeed: 1.0,      // full viewport width drag ~= one full revolution
    inertia: 0.94,       // spin decay per frame after release
    idleSpin: 0.10,      // degrees per frame when idle
    idleDelay: 2500,     // ms of stillness before idle spin resumes
    minFlick: 0.15       // below this the release is treated as a stop
  };

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  function Shoe360(canvas, options) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.opts = Object.assign({}, DEFAULTS, options || {});

    this.manifest = null;
    this.frames = [];        // frames[row][col] -> HTMLImageElement | null
    this.rowLoaded = [];     // rowLoaded[row] -> bool

    this.azimuth = 0;        // degrees, wraps
    this.elevation = 0;      // degrees, clamped to the manifest range
    this.velocity = 0;       // azimuth degrees per frame, from flicks
    this.idleEnabled = true;
    this.interactive = false;

    this._dragging = false;
    this._pointerId = null;
    this._lastX = 0;
    this._lastY = 0;
    this._lastMoveAt = 0;
    this._lastInteraction = 0;
    this._rafId = null;
    this._dpr = 1;

    this._onResize = this._resize.bind(this);
  }

  // ---------------------------------------------------------------- loading

  Shoe360.prototype.load = function (onProgress) {
    var self = this;
    return fetch(this.opts.basePath + 'manifest.json')
      .then(function (r) {
        if (!r.ok) throw new Error('manifest ' + r.status);
        return r.json();
      })
      .then(function (m) {
        self.manifest = m;
        self.frames = [];
        self.rowLoaded = [];
        for (var r = 0; r < m.rows; r++) {
          self.frames.push(new Array(m.cols).fill(null));
          self.rowLoaded.push(false);
        }
        return self._loadProgressively(onProgress);
      });
  };

  Shoe360.prototype._framePath = function (row, col) {
    var m = this.manifest;
    var pad = m.colPad || 2;
    var c = String(col);
    while (c.length < pad) c = '0' + c;
    return this.opts.basePath +
      m.pattern.replace('{row}', String(row)).replace('{col}', c);
  };

  Shoe360.prototype._loadRow = function (row) {
    var self = this;
    var m = this.manifest;
    var jobs = [];
    for (var c = 0; c < m.cols; c++) {
      jobs.push((function (col) {
        return new Promise(function (resolve) {
          var img = new Image();
          img.decoding = 'async';
          img.onload = function () { self.frames[row][col] = img; resolve(true); };
          // A missing frame must not stall the row -- leave the slot null and
          // let the nearest-frame fallback cover it.
          img.onerror = function () { resolve(false); };
          img.src = self._framePath(row, col);
        });
      })(c));
    }
    return Promise.all(jobs).then(function () { self.rowLoaded[row] = true; });
  };

  Shoe360.prototype._loadProgressively = function (onProgress) {
    var self = this;
    var m = this.manifest;
    var equator = m.equatorRow != null ? m.equatorRow : (m.rows >> 1);

    // Rows ordered outward from the equator, so vertical drag fills in from
    // the angles the user is most likely to reach first.
    var order = [equator];
    for (var d = 1; d < m.rows; d++) {
      if (equator - d >= 0) order.push(equator - d);
      if (equator + d < m.rows) order.push(equator + d);
    }

    var done = 0;
    function report() {
      if (!onProgress) return;
      onProgress({
        rowsLoaded: done,
        rowsTotal: m.rows,
        ratio: done / m.rows,
        interactive: self.interactive
      });
    }

    // Phase 1: the equator row alone gates interactivity.
    return this._loadRow(equator).then(function () {
      done++;
      self.elevation = m.elevations[equator];
      self.interactive = true;
      self._resize();
      self.start();
      report();

      // Phase 2: everything else streams in behind the live viewer.
      var chain = Promise.resolve();
      order.slice(1).forEach(function (row) {
        chain = chain.then(function () {
          return self._loadRow(row).then(function () { done++; report(); });
        });
      });
      return chain;
    });
  };

  // ----------------------------------------------------------- frame lookup

  Shoe360.prototype._indices = function () {
    var m = this.manifest;
    var col = Math.round(this.azimuth / m.azimuthStep) % m.cols;
    if (col < 0) col += m.cols;

    // Elevations descend (top -> bottom), so find the nearest by value.
    var best = 0, bestD = Infinity;
    for (var r = 0; r < m.elevations.length; r++) {
      var d = Math.abs(m.elevations[r] - this.elevation);
      if (d < bestD) { bestD = d; best = r; }
    }
    return { row: best, col: col };
  };

  Shoe360.prototype._pickFrame = function (row, col) {
    if (this.frames[row] && this.frames[row][col]) return this.frames[row][col];
    // Walk outward to the nearest loaded row at this column.
    for (var d = 1; d < this.manifest.rows; d++) {
      var up = row - d, down = row + d;
      if (up >= 0 && this.frames[up][col]) return this.frames[up][col];
      if (down < this.manifest.rows && this.frames[down][col]) {
        return this.frames[down][col];
      }
    }
    return null;
  };

  // -------------------------------------------------------------- rendering

  Shoe360.prototype._resize = function () {
    var rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    this._dpr = Math.min(global.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(rect.width * this._dpr);
    this.canvas.height = Math.round(rect.height * this._dpr);
    this._draw();
  };

  Shoe360.prototype._draw = function () {
    if (!this.manifest) return;
    var idx = this._indices();
    var img = this._pickFrame(idx.row, idx.col);
    var ctx = this.ctx;

    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (!img) return;

    // Contain, so the shoe keeps its true proportions in any container.
    var cw = this.canvas.width, ch = this.canvas.height;
    var scale = Math.min(cw / img.naturalWidth, ch / img.naturalHeight);
    var w = img.naturalWidth * scale;
    var h = img.naturalHeight * scale;
    ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
  };

  Shoe360.prototype._tick = function () {
    var now = performance.now();

    if (!this._dragging) {
      if (Math.abs(this.velocity) > 0.01) {
        this.azimuth += this.velocity;
        this.velocity *= this.opts.inertia;
      } else if (this.idleEnabled &&
                 now - this._lastInteraction > this.opts.idleDelay) {
        this.azimuth += this.opts.idleSpin;
      }
    }

    this.azimuth = ((this.azimuth % 360) + 360) % 360;
    this._draw();
    this._rafId = requestAnimationFrame(this._tick.bind(this));
  };

  Shoe360.prototype.start = function () {
    if (this._rafId == null) {
      this._bind();
      global.addEventListener('resize', this._onResize);
      this._rafId = requestAnimationFrame(this._tick.bind(this));
    }
  };

  Shoe360.prototype.destroy = function () {
    if (this._rafId != null) cancelAnimationFrame(this._rafId);
    this._rafId = null;
    global.removeEventListener('resize', this._onResize);
  };

  // --------------------------------------------------------------- pointers

  Shoe360.prototype._bind = function () {
    var self = this;
    var el = this.canvas;

    el.style.touchAction = 'pan-y';   // let the page still scroll vertically
    el.style.cursor = 'grab';

    el.addEventListener('pointerdown', function (e) {
      if (!self.interactive) return;
      self._dragging = true;
      self._pointerId = e.pointerId;
      self._lastX = e.clientX;
      self._lastY = e.clientY;
      self._lastMoveAt = performance.now();
      self.velocity = 0;
      el.style.cursor = 'grabbing';
      el.setPointerCapture(e.pointerId);
    });

    el.addEventListener('pointermove', function (e) {
      if (!self._dragging || e.pointerId !== self._pointerId) return;

      var m = self.manifest;
      var rect = el.getBoundingClientRect();
      var dx = e.clientX - self._lastX;
      var dy = e.clientY - self._lastY;

      // Horizontal: a full-width drag is one revolution.
      var dAz = (dx / Math.max(rect.width, 1)) * 360 * self.opts.dragSpeed;
      self.azimuth += dAz;

      // Vertical: a full-height drag spans the whole elevation range. Drag
      // down to tip the shoe toward you and see more of the upper.
      var top = m.elevations[0];
      var bottom = m.elevations[m.elevations.length - 1];
      var span = top - bottom;
      var dEl = (dy / Math.max(rect.height, 1)) * span * self.opts.dragSpeed;
      self.elevation = clamp(self.elevation + dEl, bottom, top);

      var now = performance.now();
      var dt = Math.max(now - self._lastMoveAt, 1);
      // Per-frame velocity at ~60fps, for the release flick.
      self.velocity = dAz * (16.7 / dt);

      self._lastX = e.clientX;
      self._lastY = e.clientY;
      self._lastMoveAt = now;
      self._lastInteraction = now;
    });

    function release(e) {
      if (!self._dragging || (e && e.pointerId !== self._pointerId)) return;
      self._dragging = false;
      self._pointerId = null;
      el.style.cursor = 'grab';
      self._lastInteraction = performance.now();
      // Stale pointer samples produce phantom spin; drop tiny ones.
      if (Math.abs(self.velocity) < self.opts.minFlick) self.velocity = 0;
      if (performance.now() - self._lastMoveAt > 120) self.velocity = 0;
    }

    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('lostpointercapture', release);
  };

  // -------------------------------------------------------------- public API

  Shoe360.prototype.setAngles = function (a) {
    if (a.azimuth != null) this.azimuth = ((a.azimuth % 360) + 360) % 360;
    if (a.elevation != null && this.manifest) {
      var els = this.manifest.elevations;
      this.elevation = clamp(a.elevation, els[els.length - 1], els[0]);
    }
    this.velocity = 0;
    this._lastInteraction = performance.now();
  };

  Shoe360.prototype.getAngles = function () {
    return { azimuth: this.azimuth, elevation: this.elevation };
  };

  Shoe360.prototype.setIdleSpin = function (on) {
    this.idleEnabled = !!on;
    if (on) this._lastInteraction = 0;
  };

  Shoe360.prototype.isDragging = function () { return this._dragging; };

  global.Shoe360 = Shoe360;
})(window);
