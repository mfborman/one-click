// sim.js — pure physics models (no DOM). Units: meters, seconds, y UP. Node-testable.
(function (root) {
  const SL = root.SL = root.SL || {};
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  // ---------- verlet rope (visual + light collision) ----------
  // n points between A and B with total rest length `len`. If |AB| > len it hangs straight.
  SL.Rope = class {
    constructor(n) {
      this.n = n; this.x = new Float32Array(n); this.y = new Float32Array(n);
      this.px = new Float32Array(n); this.py = new Float32Array(n); this.init = false;
    }
    reset(ax, ay, bx, by) {
      for (let i = 0; i < this.n; i++) {
        const t = i / (this.n - 1);
        this.x[i] = this.px[i] = ax + (bx - ax) * t; this.y[i] = this.py[i] = ay + (by - ay) * t;
      }
      this.init = true;
    }
    // floor(x) -> ground height (y up) or null; wind adds sideways drift
    step(dt, ax, ay, bx, by, len, opt) {
      opt = opt || {};
      if (!this.init) this.reset(ax, ay, bx, by);
      const n = this.n, X = this.x, Y = this.y, PX = this.px, PY = this.py;
      const g = opt.gravity == null ? 9.8 : opt.gravity, damp = opt.damping == null ? 0.985 : opt.damping;
      const wind = opt.wind || 0;
      for (let i = 1; i < n - 1; i++) {
        const vx = (X[i] - PX[i]) * damp, vy = (Y[i] - PY[i]) * damp;
        PX[i] = X[i]; PY[i] = Y[i];
        X[i] += vx + wind * dt * dt; Y[i] += vy - g * dt * dt;
      }
      const free = !!opt.freeEnd, last = free ? n : n - 1;
      if (free) { const vx = (X[n - 1] - PX[n - 1]) * damp, vy = (Y[n - 1] - PY[n - 1]) * damp; PX[n - 1] = X[n - 1]; PY[n - 1] = Y[n - 1]; X[n - 1] += vx + wind * dt * dt; Y[n - 1] += vy - g * dt * dt; }
      X[0] = ax; Y[0] = ay; if (!free) { X[n - 1] = bx; Y[n - 1] = by; }
      const seg = Math.max(len, 0.01) / (n - 1), it = opt.iters || 14;
      for (let k = 0; k < it; k++) {
        for (let i = 0; i < n - 1; i++) {
          const dx = X[i + 1] - X[i], dy = Y[i + 1] - Y[i];
          const d = Math.sqrt(dx * dx + dy * dy) || 1e-6, diff = (d - seg) / d;
          const wa = i === 0 ? 0 : 1, wb = i + 1 === n - 1 && !free ? 0 : 1, s = wa + wb;
          if (!s) continue;
          X[i] += dx * diff * wa / s; Y[i] += dy * diff * wa / s;
          X[i + 1] -= dx * diff * wb / s; Y[i + 1] -= dy * diff * wb / s;
        }
        if (opt.floor) for (let i = 1; i < last; i++) {
          const f = opt.floor(X[i]);
          if (f != null && Y[i] < f) { Y[i] = f; PX[i] = X[i] * 0.4 + PX[i] * 0.6; }
        }
        if (opt.wallX != null) for (let i = 1; i < n - 1; i++) { // wall on the left side of x=wallX
          if (opt.wallSide > 0 ? X[i] > opt.wallX : X[i] < opt.wallX) X[i] = opt.wallX;
        }
      }
    }
    sag() { // max perpendicular distance from the chord, a "slackness" readout for visuals
      const n = this.n, ax = this.x[0], ay = this.y[0], bx = this.x[n - 1], by = this.y[n - 1];
      const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1; let m = 0;
      for (let i = 1; i < n - 1; i++) m = Math.max(m, Math.abs(((this.x[i] - ax) * dy - (this.y[i] - ay) * dx) / L));
      return m;
    }
  };

  // ---------- kite on a line ----------
  // Elevation-angle model (stable + tunable). hold = reel in (more airspeed, more tension, climbs);
  // release = spool freewheels out under tension (gains line, loses airspeed). Gusts spike tension.
  SL.Kite = class {
    constructor(sx, sy) {
      this.sx = sx; this.sy = sy; this.len = 8; this.th = 0.5; this.T = 0; this.over = 0;
      this.snapped = false; this.crashed = false; this.out = 0; this.va = 0;
      this.reel = 3.6; this.Tsnap = 34; this.minLen = 4; this.maxLen = 80; this.x = 0; this.y = 0; this.vx = 0; this.vy = 0;
      this.place();
    }
    place() { this.x = this.sx + this.len * Math.cos(this.th); this.y = this.sy + this.len * Math.sin(this.th); }
    get alt() { return this.y - this.sy; }
    step(dt, wind, hold) {
      if (this.snapped) { // loose kite tumbles away downwind and down
        this.vx += (wind * 0.9 - this.vx) * dt; this.vy += (-1.8 - this.vy) * dt * 0.7;
        this.x += this.vx * dt; this.y += this.vy * dt; this.T = 0; return;
      }
      let rate = hold ? (this.len > this.minLen ? -this.reel : 0) : clamp((this.T - 6) * 0.12, 0, 6);
      if (this.crashed) rate = 0;
      this.len = clamp(this.len + rate * dt, this.minLen, this.maxLen);
      this.out = Math.max(0, rate);
      const air = Math.max(0, rate > 0 ? wind - rate * 0.6 : wind); // the load on the line: a gust on a held line spikes it, a running line sheds it
      // pulling in keeps a sagging kite flying in light air, but in good wind it draws the kite in and down along the line (it dips), never up and over
      this.va = hold ? Math.max(wind - 1, Math.min(wind + this.reel, 5)) : air;
      const sm = x => x * x * (3 - 2 * x);
      const tgt = Math.min(1.08, 1.3 * sm(clamp((this.va - 3.2) / 4.3, 0, 1))); // a gust lifts it to ~60 deg, not overhead
      this.th += (tgt - this.th) * dt * (tgt > this.th ? 0.9 : 0.55);
      if (this.crashed) { this.th = 0; if (this.va > 4.5) this.crashed = false; } // relaunch needs some wind
      else if (this.th < 0.04 && tgt < 0.12) this.crashed = true;
      const T = this.crashed ? 0 : 0.55 * air * air * (1 - 0.45 * Math.sin(this.th));
      this.T += (T - this.T) * Math.min(1, dt * 10);
      if (this.T > this.Tsnap) this.over += dt; else this.over = Math.max(0, this.over - dt * 2); // a fixed ~0.6 s to react once the line turns red
      if (this.over > 0.6) { this.snapped = true; this.vx = wind * 0.5; this.vy = 1; }
      const px = this.x, py = this.y; this.place();
      this.vx = (this.x - px) / dt; this.vy = (this.y - py) / dt;
    }
  };

  // ---------- travelling wind events (gusts / lulls) ----------
  // Fronts move +x at `speed`. windAt(x) = base + sum of events covering x. ahead(x) = seconds until next front reaches x.
  SL.Wind = class {
    constructor(base, seed) { this.base = base; this.ev = []; this.t = 0; this.speed = 9; this.r = (SL.rng ? SL.rng(seed || 5) : Math.random); }
    add(amp, dur, lead, x) { // arrives at x after `lead` seconds, lasts `dur` seconds
      this.ev.push({ amp, len: dur * this.speed, xf: (x || 0) - lead * this.speed, t0: this.t });
    }
    step(dt) { this.t += dt; for (const e of this.ev) e.xf += this.speed * dt; this.ev = this.ev.filter(e => e.xf - e.len < 400); }
    at(x) {
      let w = this.base;
      for (const e of this.ev) {
        const into = e.xf - x; if (into <= 0 || into >= e.len) continue;
        const edge = Math.min(into, e.len - into) / Math.min(4, e.len / 2); // soft edges
        w += e.amp * Math.min(1, edge);
      }
      return Math.max(0, w);
    }
    ahead(x) { let best = null; for (const e of this.ev) { const d = (x - e.xf) / this.speed; if (d > 0 && (best == null || d < best.d)) best = { d, amp: e.amp }; } return best; }
  };

  // ---------- body on a rope (falls, swings, lowering) ----------
  // anchor (ax,ay); free length L (rope out). Elastic when taut. Optional wall (x >= wallX or <=) and ground.
  SL.Body = class {
    constructor(x, y) { this.x = x; this.y = y; this.vx = 0; this.vy = 0; this.T = 0; this.peakT = 0; this.m = 1; this.hitWall = 0; this.hitGround = 0; }
    step(dt, ax, ay, L, o) {
      o = o || {};
      const k = o.k || 320, c = o.c || 22, g = o.g == null ? 9.8 : o.g;
      let fx = 0, fy = -g;
      const dx = this.x - ax, dy = this.y - ay, d = Math.hypot(dx, dy) || 1e-6;
      const ux = dx / d, uy = dy / d, vr = this.vx * ux + this.vy * uy;
      let T = 0;
      if (d > L) T = Math.max(0, k * (d - L) + c * vr);
      fx -= T * ux; fy -= T * uy;
      this.T = T; this.peakT = Math.max(this.peakT * Math.exp(-dt * 2), T);
      this.vx += fx * dt; this.vy += fy * dt;
      const drag = o.drag == null ? 0.15 : o.drag;
      this.vx *= 1 - drag * dt; this.vy *= 1 - drag * dt;
      this.x += this.vx * dt; this.y += this.vy * dt;
      this.hitWall = 0; this.hitGround = 0;
      if (o.wallX != null) {
        const s = o.wallSide || 1; // +1: wall is to the left of the body (body x >= wallX)
        if ((this.x - o.wallX) * s < 0) { this.hitWall = Math.abs(this.vx); this.x = o.wallX; this.vx = -this.vx * 0.25; this.vy *= 0.8; }
      }
      if (o.groundY != null && this.y < o.groundY) { this.hitGround = Math.abs(this.vy); this.y = o.groundY; this.vy = 0; this.vx *= 0.6; }
      return T;
    }
  };

  // ---------- dinghy heel ----------
  SL.Boat = class {
    constructor() { this.phi = 0; this.w = 0; this.trim = 0.4; this.speed = 0; this.capsized = false; this.dist = 0; }
    // hold = sheet in. wind in m/s. hike = crew righting multiplier.
    step(dt, wind, hold, hike) {
      if (this.capsized) { this.phi += (1.45 - this.phi) * dt * 2; this.speed *= 1 - dt; return; }
      this.trim = clamp(this.trim + (hold ? 0.55 : -0.7) * dt, 0, 1);
      const power = wind * wind * 0.0105 * Math.pow(this.trim, 1.3) * Math.cos(this.phi);
      const righting = (1.1 + (hike || 1) * 0.9) * Math.sin(this.phi + 0.12) - 0.12;
      const acc = (power - righting) * 9 - this.w * 3.2;
      this.w += acc * dt; this.phi += this.w * dt;
      if (this.phi < -0.15) { this.phi = -0.15; this.w = 0; }
      const luff = this.trim < 0.25 ? this.trim / 0.25 : 1;
      const target = wind * 0.42 * luff * Math.max(0, Math.cos(this.phi * 1.4)) * (0.55 + 0.45 * this.trim);
      this.speed += (target - this.speed) * dt * 0.8;
      this.dist += this.speed * dt;
      if (this.phi > 0.92) this.capsized = true;
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SL;
})(typeof window !== 'undefined' ? window : globalThis);
