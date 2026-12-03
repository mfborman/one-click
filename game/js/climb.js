// climb.js — shared rock-wall, climber posing and belay-rope helpers (ch2, ch6, ch7, ch9).
(function () {
  const SL = window.SL, A = SL.art, cam = SL.cam;

  // Wall: profile points [[y, x], ...] (rock occupies x > surface). Sorted by y.
  SL.Wall = function (pts, o) {
    const w = { pts, o: Object.assign({ rock: '#9b8a76', rock2: '#7d6c5c', edge: '#cdbba2', top: 14, far: 40, seed: 3, lichen: '#a7b07a' }, o || {}) };
    w.xs = function (y) {
      const p = w.pts; if (y <= p[0][0]) return p[0][1];
      for (let i = 1; i < p.length; i++) if (y <= p[i][0]) { const a = p[i - 1], b = p[i]; return a[1] + (b[1] - a[1]) * (y - a[0]) / Math.max(1e-6, b[0] - a[0]); }
      return p[p.length - 1][1];
    };
    const r = SL.rng(w.o.seed); w.tex = [];
    for (let i = 0; i < 70; i++) w.tex.push({ y: r() * (w.o.top + 2) - 1, dx: r() * 6, len: 0.6 + r() * 2.5, k: r(), t: r() < 0.25 ? 'lichen' : r() < 0.6 ? 'strata' : 'crack' });
    w.holds = [];
    w.path = function (c) {
      const p = w.pts, o = w.o;
      c.beginPath(); c.moveTo(o.far, -3); c.lineTo(p[0][1], -3);
      for (const q of p) c.lineTo(q[1], q[0]);
      c.lineTo(p[p.length - 1][1], o.top); c.lineTo(o.far, o.top); c.closePath();
    };
    w.draw = function (c) {
      const o = w.o;
      c.save();
      const g = c.createLinearGradient(2, 0, 8, 0); g.addColorStop(0, o.rock); g.addColorStop(1, o.rock2);
      c.fillStyle = g; w.path(c); c.fill(); c.clip();
      c.lineCap = 'round';
      for (const t of w.tex) {
        const x0 = w.xs(t.y) + t.dx * 0.6 + 0.15;
        if (t.t === 'strata') { c.strokeStyle = A.rgba('#000000', 0.12); c.lineWidth = 0.05; c.beginPath(); c.moveTo(x0, t.y); c.quadraticCurveTo(x0 + t.len / 2, t.y + 0.15 * (t.k - 0.5), x0 + t.len, t.y - 0.1); c.stroke(); c.strokeStyle = A.rgba('#ffffff', 0.08); c.beginPath(); c.moveTo(x0, t.y + 0.05); c.lineTo(x0 + t.len, t.y - 0.05); c.stroke(); }
        else if (t.t === 'crack') { c.strokeStyle = A.rgba('#000000', 0.22); c.lineWidth = 0.035; c.beginPath(); c.moveTo(x0, t.y); c.lineTo(x0 + 0.2 * (t.k - 0.5), t.y + t.len * 0.4); c.lineTo(x0 + 0.1, t.y + t.len * 0.7); c.stroke(); }
        else { c.fillStyle = A.rgba(o.lichen, 0.35); c.beginPath(); c.ellipse(x0, t.y, 0.18 + t.k * 0.3, 0.1 + t.k * 0.12, t.k, 0, 6.283); c.fill(); }
      }
      // shade toward the face edge for volume
      c.restore();
      // sunlit edge
      c.save(); c.strokeStyle = o.edge; c.lineWidth = 0.09; c.lineJoin = 'round'; c.beginPath();
      w.pts.forEach((q, i) => i ? c.lineTo(q[1] + 0.03, q[0]) : c.moveTo(q[1] + 0.03, q[0])); c.stroke(); c.restore();
      // holds
      for (const h of w.holds) {
        const x = w.xs(h.y);
        c.fillStyle = h.col || o.rock2; c.beginPath(); c.ellipse(x - 0.03, h.y, 0.09, 0.06, 0, 0, 6.283); c.fill();
        c.fillStyle = A.rgba('#ffffff', 0.35); c.beginPath(); c.ellipse(x - 0.05, h.y + 0.025, 0.05, 0.02, 0, 0, 6.283); c.fill();
        if (h.chalk) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.arc(x - 0.02, h.y + 0.04, 0.06, 0, 6.283); c.fill(); }
      }
    };
    w.addHolds = function (y0, y1, gap) { for (let y = y0; y <= y1; y += gap * (0.8 + 0.4 * ((y * 7.3) % 1))) w.holds.push({ y, chalk: Math.random() < 0.4 }); };
    return w;
  };

  // pose a climber whose harness is at height y on wall w (face +1 = wall on the right)
  // phase: 0..1 cycles limbs; reachUp shifts hands
  SL.pose.climb = function (p, w, y, phase, o) {
    o = o || {};
    const s = p.s, off = (o.off || 0.32) * s, lean = o.lean || 0;
    const hipX = w.xs(y) - off - lean, hip = [hipX, y];
    const cy = y + 0.52 * s, chest = [w.xs(cy) - off * 0.75 - lean * 1.3, cy];
    const head = [chest[0] - 0.08 * s - lean * 0.4, cy + 0.22 * s * (1 + 0.3 * p.kid)];
    const ph = phase * Math.PI * 2;
    const hy1 = y + (0.95 + 0.18 * Math.sin(ph)) * s, hy2 = y + (0.75 - 0.18 * Math.sin(ph)) * s;
    const fy1 = y - (0.75 - 0.12 * Math.sin(ph)) * s, fy2 = y - (0.45 + 0.12 * Math.sin(ph)) * s;
    const J = {
      hip, chest, head,
      hR: o.hR || [w.xs(hy1) - 0.04, hy1], hL: o.hL || [w.xs(hy2) - 0.04, hy2],
      fR: o.fR || [w.xs(fy1) - 0.05, fy1], fL: o.fL || [w.xs(fy2) - 0.05, fy2],
      kneeSgn: 1, elbowSgn: -1, look: 0.8, harness: 1,
    };
    if (o.shake) { const k = o.shake * 0.05 * s; J.hR = [J.hR[0] + (Math.random() - 0.5) * k, J.hR[1] + (Math.random() - 0.5) * k]; J.fL = [J.fL[0] + (Math.random() - 0.5) * k, J.fL[1]]; }
    return J;
  };
  // hanging on the rope (sitting in harness)
  SL.pose.hang = function (p, x, y, t, o) {
    o = o || {};
    const s = p.s, f = p.face, sw = Math.sin(t * 3) * 0.05;
    const hip = [x, y], chest = [x + f * 0.08 * s, y + 0.5 * s], head = [chest[0] + f * 0.05 * s, chest[1] + 0.22 * s * (1 + 0.3 * p.kid)];
    return {
      hip, chest, head,
      hL: o.hL || [x + f * 0.02 * s, y + 0.65 * s], hR: o.hR || [x + f * 0.1 * s, y + 0.75 * s],
      fL: [x + f * 0.45 * s + sw, y - 0.35 * s], fR: [x + f * 0.55 * s - sw, y - 0.2 * s],
      kneeSgn: f, elbowSgn: -f, harness: 1,
    };
  };

  // two-segment belay rope through an anchor (visual). slack (m) shared as sag.
  SL.BelayRope = function () {
    const r = { a: new SL.Rope(14), b: new SL.Rope(18), run: 0 };
    r.update = function (dt, B, An, Hx, Hy, slack, o) {
      o = o || {};
      const s = Math.max(0, slack);
      const d1 = Math.hypot(An[0] - B[0], An[1] - B[1]), d2 = Math.hypot(An[0] - Hx, An[1] - Hy);
      r.a.step(dt, B[0], B[1], An[0], An[1], d1 + s * 0.45, { gravity: 9.8, floor: () => 0.03 });
      r.b.step(dt, An[0], An[1], Hx, Hy, d2 + s * 0.55, { gravity: 9.8, floor: () => 0.03, wallX: o.wallX, wallSide: o.wallSide });
    };
    r.draw = function (c, col, col2) {
      A.rope(c, r.a, 0.045, col || '#2f7fc1', col2 || '#f4d35e', r.run);
      A.rope(c, r.b, 0.045, col || '#2f7fc1', col2 || '#f4d35e', -r.run);
      // anchor hardware
      const ax = r.a.x[r.a.n - 1], ay = r.a.y[r.a.n - 1];
      c.strokeStyle = '#c9ced6'; c.lineWidth = 0.035; c.beginPath(); c.arc(ax, ay, 0.07, 0, 6.283); c.stroke();
      c.fillStyle = '#8a9099'; c.beginPath(); c.arc(ax + 0.06, ay + 0.08, 0.035, 0, 6.283); c.fill();
    };
    return r;
  };

  // generic outdoor backdrop for crags (screen space)
  SL.crag = function (c, pal, t) {
    const W = SL.W, H = SL.H;
    A.sky(c, pal.sky);
    A.glow(c, pal.sunX, pal.sunY, pal.sunR, pal.sun, 0.7, true);
    A.glow(c, pal.sunX, pal.sunY, pal.sunR * 0.3, '#ffffff', 0.4, true);
    for (let i = 0; i < 4; i++) A.cloud(c, ((i * 380 + t * 6 - cam.x * cam.ppm * 0.05) % (W + 400) + W + 400) % (W + 400) - 200, 80 + i * 41 + cam.y * cam.ppm * 0.04, 0.8, pal.cloud, 0.5, i + 20);
    const gy = cam.toScreen(0, 0)[1];
    pal.ridges.forEach((rc, i) => A.ridge(c, gy - 40 - (pal.ridges.length - i) * 34 + cam.y * cam.ppm * (0.1 + i * 0.12), 70 - i * 10, i * 3.7 + 1, cam.x * cam.ppm * (0.1 + i * 0.15), rc, { freq: 0.8 + i * 0.3, sharp: pal.sharp || 0 }));
    // trees on the nearest ridge
    if (pal.trees) {
      c.fillStyle = pal.trees;
      for (let i = 0; i < 22; i++) {
        const x = ((i * 71 - cam.x * cam.ppm * 0.55) % (W + 100) + W + 100) % (W + 100) - 50, h = 40 + (i * 23) % 40, y = gy + 4 + cam.y * cam.ppm * 0.0;
        c.beginPath(); c.moveTo(x, y - h); c.lineTo(x - h * 0.22, y); c.lineTo(x + h * 0.22, y); c.closePath(); c.fill();
      }
    }
  };
})();
