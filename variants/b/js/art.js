// art.js — procedural drawing: sky, ridges, glow, grain, people, rope, kite, knot cord.
(function () {
  const SL = window.SL, W = SL.W, H = SL.H;
  const A = SL.art = {};

  // ---------- colour ----------
  const hexCache = {};
  A.rgb = function (h) {
    if (hexCache[h]) return hexCache[h];
    const n = parseInt(h.slice(1), 16);
    return (hexCache[h] = h.length === 4 ? [((n >> 8) & 15) * 17, ((n >> 4) & 15) * 17, (n & 15) * 17] : [(n >> 16) & 255, (n >> 8) & 255, n & 255]);
  };
  A.mix = function (a, b, t) {
    const x = A.rgb(a), y = A.rgb(b);
    const r = Math.round(x[0] + (y[0] - x[0]) * t), g = Math.round(x[1] + (y[1] - x[1]) * t), bl = Math.round(x[2] + (y[2] - x[2]) * t);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
  };
  A.rgba = (h, a) => { const c = A.rgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };

  // ---------- cached sprites ----------
  const glowCache = {};
  function glowSprite(col) {
    if (glowCache[col]) return glowCache[col];
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, A.rgba(col, 1)); gr.addColorStop(0.25, A.rgba(col, 0.5)); gr.addColorStop(1, A.rgba(col, 0));
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return (glowCache[col] = cv);
  }
  A.glow = function (c, x, y, r, col, a, normal) {
    const pa = c.globalAlpha, op = c.globalCompositeOperation;
    c.globalAlpha = pa * (a == null ? 1 : a); c.globalCompositeOperation = normal ? 'source-over' : 'lighter';
    c.drawImage(glowSprite(col), x - r, y - r, r * 2, r * 2);
    c.globalAlpha = pa; c.globalCompositeOperation = op;
  };
  let grainCv = null;
  A.grain = function (c, a) {
    if (!grainCv) {
      grainCv = document.createElement('canvas'); grainCv.width = grainCv.height = 256;
      const g = grainCv.getContext('2d'), id = g.createImageData(256, 256);
      for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
      g.putImageData(id, 0, 0);
    }
    c.save(); c.globalAlpha = a || 0.045; c.globalCompositeOperation = 'overlay';
    const ox = Math.random() * 256 | 0, oy = Math.random() * 256 | 0;
    for (let x = -ox; x < W; x += 256) for (let y = -oy; y < H; y += 256) c.drawImage(grainCv, x, y);
    c.restore();
  };
  let vigCv = null;
  A.vignette = function (c, a) {
    if (!vigCv) {
      vigCv = document.createElement('canvas'); vigCv.width = W; vigCv.height = H;
      const g = vigCv.getContext('2d'), gr = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    }
    c.save(); c.globalAlpha = a == null ? 0.55 : a; c.drawImage(vigCv, 0, 0); c.restore();
  };
  // ---------- sky / ridges ----------
  const gradCache = {};
  A.sky = function (c, stops) {
    const key = stops.join();
    let g = gradCache[key];
    if (!g) {
      g = c.createLinearGradient(0, 0, 0, H);
      stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
      gradCache[key] = g;
    }
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  };
  // screen-space ridge: baseY (px), amplitude (px), seed, parallax offset px, colour
  A.ridge = function (c, baseY, amp, seed, off, col, o) {
    o = o || {};
    const f = o.freq || 1, step = o.step || 16, sharp = o.sharp || 0;
    c.fillStyle = col; c.beginPath(); c.moveTo(-10, H + 10);
    for (let x = -10; x <= W + 10; x += step) {
      const u = (x + off) / 300 * f + seed * 13.1;
      let h = Math.sin(u) * 0.5 + Math.sin(u * 2.13 + seed) * 0.28 + Math.sin(u * 4.7 + seed * 2) * 0.12 + SL.noise(u * 3) * 0.18;
      if (sharp) h = h * (1 - sharp) + (1 - Math.abs(Math.sin(u * 0.9 + seed))) * sharp;
      c.lineTo(x, baseY - h * amp);
    }
    c.lineTo(W + 10, H + 10); c.closePath(); c.fill();
  };
  // soft cloud made of overlapping ellipses (screen space)
  A.cloud = function (c, x, y, s, col, a, seed) {
    c.save(); c.globalAlpha = a; c.fillStyle = col;
    const r = SL.rng(seed || 7);
    for (let i = 0; i < 7; i++) {
      const dx = (r() - 0.5) * 160 * s, dy = (r() - 0.6) * 26 * s, rr = (24 + r() * 34) * s;
      c.beginPath(); c.ellipse(x + dx, y + dy, rr * 1.6, rr, 0, 0, 6.283); c.fill();
    }
    c.restore();
  };

  // ---------- IK & people ----------
  A.ik = function (ax, ay, tx, ty, l1, l2, sgn) {
    let dx = tx - ax, dy = ty - ay, d = Math.hypot(dx, dy) || 1e-5;
    const dc = SL.clamp(d, Math.abs(l1 - l2) + 1e-4, l1 + l2 - 1e-4);
    const a = Math.acos(SL.clamp((l1 * l1 + dc * dc - l2 * l2) / (2 * l1 * dc), -1, 1));
    const b = Math.atan2(dy, dx) + sgn * a;
    const jx = ax + Math.cos(b) * l1, jy = ay + Math.sin(b) * l1;
    // end point: reach toward target but limited
    const ex = jx + (tx - jx) / (Math.hypot(tx - jx, ty - jy) || 1) * l2, ey = jy + (ty - jy) / (Math.hypot(tx - jx, ty - jy) || 1) * l2;
    return [jx, jy, d > l1 + l2 ? ex : tx, d > l1 + l2 ? ey : ty];
  };
  A.STYLE = {
    cal: { coat: '#c98f45', coat2: '#9a6a2e', pants: '#3c4250', skin: '#e3bf9a', hair: '#4a3a30', boot: '#2b2624', hairLen: 0 },
    wren: { coat: '#e2574c', coat2: '#b23c36', pants: '#2f3b52', skin: '#f0caa6', hair: '#5b3a26', boot: '#2b2624', hairLen: 4 },
    isa: { coat: '#e9d9a6', coat2: '#c9b47a', pants: '#b9a988', skin: '#f3e2c0', hair: '#d7c08a', boot: '#a8946c', hairLen: 3 },
  };
  // Person: holds style + secondary motion (ponytail chain)
  A.Person = function (style, o) {
    o = o || {};
    const p = { st: Object.assign({}, style), s: o.s || 1, kid: o.kid || 0, face: o.face || 1, hair: null, alpha: 1, ghost: false };
    p.hairN = p.st.hairLen;
    p.draw = function (c, J) { A.person(c, p, J); };
    return p;
  };
  // proportions in metres for scale s (adult s=1 ~ 1.8 m)
  A.prop = function (p) {
    const s = p.s, k = p.kid;
    return { leg: 0.46 * s * (1 - 0.12 * k), torso: 0.56 * s * (1 - 0.05 * k), neck: 0.1 * s, head: 0.125 * s * (1 + 0.45 * k), arm: 0.31 * s * (1 - 0.08 * k), lw: 0.115 * s, aw: 0.09 * s, tw: 0.3 * s };
  };
  // pose builders return joints J = {hip, chest, head, hL, hR, fL, fR, kneeSgn, elbowSgn}
  SL.pose = {
    stand(p, x, y, o) {
      o = o || {};
      const P = A.prop(p), lean = o.lean || 0, cr = o.crouch || 0, f = p.face;
      const wph = o.walk || 0, wa = o.walkAmp || 0;
      const legH = P.leg * 2 * (1 - cr * 0.32) - Math.abs(Math.sin(wph)) * wa * 0.04;
      const hip = [x - f * cr * 0.08 * p.s, y + legH];
      const br = 1 + 0.012 * Math.sin(SL.time * 2.2 + x);
      const chest = [hip[0] + Math.sin(lean) * P.torso, hip[1] + Math.cos(lean) * P.torso * br];
      const head = [chest[0] + Math.sin(lean * 1.2 + (o.nod || 0)) * (P.neck + P.head), chest[1] + Math.cos(lean * 1.2) * (P.neck + P.head)];
      const st = 0.13 * p.s + cr * 0.06 * p.s;
      const fL = o.fL || [x - st * 0.6 + Math.sin(wph) * wa * 0.3 * p.s, y + Math.max(0, Math.cos(wph)) * wa * 0.08 * p.s];
      const fR = o.fR || [x + st * 0.6 - Math.sin(wph) * wa * 0.3 * p.s, y + Math.max(0, -Math.cos(wph)) * wa * 0.08 * p.s];
      const sw = Math.sin(wph) * wa * 0.25 * p.s;
      const hL = o.hL || [chest[0] - 0.06 * p.s - sw, chest[1] - P.arm * 1.8];
      const hR = o.hR || [chest[0] + 0.06 * p.s + sw, chest[1] - P.arm * 1.8];
      return { hip, chest, head, hL, hR, fL, fR, kneeSgn: f, elbowSgn: -f };
    },
  };
  function limb(c, ax, ay, tx, ty, l1, l2, sgn, w, col, foot) {
    const r = A.ik(ax, ay, tx, ty, l1, l2, sgn);
    c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(ax, ay); c.lineTo(r[0], r[1]); c.lineTo(r[2], r[3]); c.stroke();
    return r;
  }
  A.person = function (c, p, J) {
    const P = A.prop(p), S = p.st, f = p.face;
    c.save(); c.globalAlpha *= p.alpha; c.lineCap = 'round'; c.lineJoin = 'round';
    const sh = J.chest, hip = J.hip;
    const dark = (col) => A.mix(col, '#101018', 0.28);
    // far limbs (darker)
    const farF = f > 0 ? J.fL : J.fR, nearF = f > 0 ? J.fR : J.fL;
    const farH = f > 0 ? J.hL : J.hR, nearH = f > 0 ? J.hR : J.hL;
    const kn = J.kneeSgn != null ? J.kneeSgn : f, el = J.elbowSgn != null ? J.elbowSgn : -f;
    let r = limb(c, hip[0], hip[1], farF[0], farF[1], P.leg, P.leg, kn, P.lw, dark(S.pants));
    boot(c, r[2], r[3], f, P, dark(S.boot));
    limb(c, sh[0], sh[1] - P.aw * 0.3, farH[0], farH[1], P.arm, P.arm, el, P.aw, dark(S.coat2));
    // torso capsule with shading
    c.strokeStyle = S.coat; c.lineWidth = P.tw; c.beginPath(); c.moveTo(hip[0], hip[1] + P.tw * 0.1); c.lineTo(sh[0], sh[1]); c.stroke();
    c.strokeStyle = S.coat2; c.lineWidth = P.tw * 0.45; c.globalAlpha *= 0.55;
    c.beginPath(); c.moveTo(hip[0] - f * P.tw * 0.22, hip[1] + P.tw * 0.1); c.lineTo(sh[0] - f * P.tw * 0.22, sh[1]); c.stroke();
    c.globalAlpha /= 0.55;
    // head
    const hx = J.head[0], hy = J.head[1], hr = P.head;
    // ponytail chain (secondary motion)
    if (p.hairN) hair(c, p, hx, hy, hr, f);
    c.fillStyle = S.skin; c.beginPath(); c.arc(hx, hy, hr, 0, 6.283); c.fill();
    c.fillStyle = S.hair; c.beginPath(); c.arc(hx - f * hr * 0.12, hy + hr * 0.1, hr * 1.02, Math.PI * 0.05 + (f > 0 ? 0.35 : -0.35), Math.PI * 0.95 + (f > 0 ? 0.35 : -0.35)); c.fill();
    if (!p.ghost) {
      c.fillStyle = '#2a2020'; c.beginPath(); c.arc(hx + f * hr * 0.45, hy + hr * 0.02 + (J.look || 0) * hr * 0.2, hr * 0.1, 0, 6.283); c.fill();
      if (p.kid > 0.3) { c.fillStyle = 'rgba(240,120,110,0.35)'; c.beginPath(); c.arc(hx + f * hr * 0.35, hy - hr * 0.35, hr * 0.2, 0, 6.283); c.fill(); }
    }
    // near limbs
    r = limb(c, hip[0], hip[1], nearF[0], nearF[1], P.leg, P.leg, kn, P.lw, S.pants);
    boot(c, r[2], r[3], f, P, S.boot);
    r = limb(c, sh[0], sh[1] - P.aw * 0.3, nearH[0], nearH[1], P.arm, P.arm, el, P.aw, S.coat);
    c.fillStyle = S.skin; c.beginPath(); c.arc(r[2], r[3], P.aw * 0.55, 0, 6.283); c.fill();
    c.restore();
  };
  function boot(c, x, y, f, P, col) { c.fillStyle = col; c.beginPath(); c.ellipse(x + f * P.lw * 0.35, y + P.lw * 0.1, P.lw * 0.85, P.lw * 0.42, 0, 0, 6.283); c.fill(); }
  function hair(c, p, hx, hy, hr, f) {
    const n = p.hairN;
    if (!p.hair) { p.hair = { x: [], y: [], px: [], py: [] }; for (let i = 0; i < n; i++) { p.hair.x.push(hx); p.hair.y.push(hy); p.hair.px.push(hx); p.hair.py.push(hy); } }
    const h = p.hair, seg = hr * 0.75, dt = SL.rdt || 0.016, wind = (p.wind || 0);
    h.x[0] = hx - f * hr * 0.85; h.y[0] = hy + hr * 0.35;
    for (let i = 1; i < n; i++) {
      const vx = (h.x[i] - h.px[i]) * 0.9, vy = (h.y[i] - h.py[i]) * 0.9;
      h.px[i] = h.x[i]; h.py[i] = h.y[i];
      h.x[i] += vx + wind * dt * dt * 3 - f * dt * dt * 6; h.y[i] += vy - 9.8 * dt * dt;
    }
    for (let k = 0; k < 4; k++) for (let i = 1; i < n; i++) {
      const dx = h.x[i] - h.x[i - 1], dy = h.y[i] - h.y[i - 1], d = Math.hypot(dx, dy) || 1e-5;
      h.x[i] = h.x[i - 1] + dx / d * seg; h.y[i] = h.y[i - 1] + dy / d * seg;
    }
    c.strokeStyle = p.st.hair; c.lineCap = 'round';
    for (let i = 1; i < n; i++) { c.lineWidth = hr * (0.55 - i * 0.08); c.beginPath(); c.moveTo(h.x[i - 1], h.y[i - 1]); c.lineTo(h.x[i], h.y[i]); c.stroke(); }
  }

  // ---------- rope ----------
  // xs/ys arrays (world). width metres. run = offset for the twist texture so paying out "moves".
  A.rope = function (c, rope, w, col, col2, run) {
    const n = rope.n, X = rope.x, Y = rope.y;
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(X[0], Y[0]);
    for (let i = 1; i < n - 1; i++) c.quadraticCurveTo(X[i], Y[i], (X[i] + X[i + 1]) / 2, (Y[i] + Y[i + 1]) / 2);
    c.lineTo(X[n - 1], Y[n - 1]);
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = w * 1.6; c.stroke();
    c.strokeStyle = col; c.lineWidth = w; c.stroke();
    if (col2) { c.setLineDash([w * 1.2, w * 1.4]); c.lineDashOffset = -(run || 0); c.strokeStyle = col2; c.lineWidth = w * 0.55; c.stroke(); c.setLineDash([]); }
    c.restore();
  };

  // ---------- kite ----------
  A.kite = function (c, x, y, ang, s, col) {
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s);
    c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.moveTo(0.03, 0.62); c.lineTo(0.48, 0.03); c.lineTo(0.03, -0.92); c.lineTo(-0.42, 0.03); c.closePath(); c.fill();
    c.fillStyle = col || '#e2574c'; c.beginPath(); c.moveTo(0, 0.65); c.lineTo(0.45, 0.05); c.lineTo(0, -0.9); c.lineTo(-0.45, 0.05); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,240,220,0.9)'; c.beginPath(); c.moveTo(0, 0.65); c.lineTo(0.45, 0.05); c.lineTo(0, 0.05); c.closePath(); c.fill();
    c.fillStyle = '#f2b544'; c.beginPath(); c.moveTo(0, 0.05); c.lineTo(-0.45, 0.05); c.lineTo(0, -0.9); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(60,30,20,0.7)'; c.lineWidth = 0.035; c.beginPath(); c.moveTo(0, 0.65); c.lineTo(0, -0.9); c.moveTo(-0.45, 0.05); c.lineTo(0.45, 0.05); c.stroke();
    // bird eye on the kite face
    c.fillStyle = '#2a1a18'; c.beginPath(); c.arc(0.12, 0.32, 0.045, 0, 6.283); c.fill();
    c.restore();
  };
  A.tail = function (c, rope, col) {
    const n = rope.n;
    c.save(); c.strokeStyle = 'rgba(60,30,20,0.6)'; c.lineWidth = 0.025; c.beginPath(); c.moveTo(rope.x[0], rope.y[0]);
    for (let i = 1; i < n; i++) c.lineTo(rope.x[i], rope.y[i]); c.stroke();
    for (let i = 2; i < n; i += 2) {
      c.fillStyle = i % 4 ? (col || '#f2b544') : '#fff2dc';
      const x = rope.x[i], y = rope.y[i], a = Math.atan2(rope.y[i] - rope.y[i - 1], rope.x[i] - rope.x[i - 1]);
      c.save(); c.translate(x, y); c.rotate(a);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(-0.12, 0.1); c.lineTo(-0.12, -0.1); c.closePath(); c.moveTo(0, 0); c.lineTo(0.12, 0.1); c.lineTo(0.12, -0.1); c.closePath(); c.fill();
      c.restore();
    }
    c.restore();
  };

  // ---------- knot cord (screen space) ----------
  const KNOT_COL = { warm: '#f2b544', free: '#ff7a5c', held: '#7fb2ff', frayed: '#8b8f99', gold: '#fff0b0' };
  A.knotCord = function (c, cx, cy, knots, prog, hi) {
    const span = 760, x0 = cx - span / 2;
    c.save(); c.lineCap = 'round';
    c.strokeStyle = '#d8c7a0'; c.lineWidth = 4; c.beginPath();
    for (let i = 0; i <= 60; i++) { const x = x0 + span * i / 60, y = cy + Math.sin(i * 0.5 + SL.time * 1.2) * 2.5; i ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.stroke();
    for (let ch = 1; ch <= 10; ch++) {
      const x = x0 + span * (ch - 0.5) / 10, y = cy + Math.sin((ch - 0.5) * 3 + SL.time * 1.2) * 2.5;
      const k = knots.find(k => k.ch === ch);
      c.fillStyle = 'rgba(255,255,255,0.15)'; c.font = '12px ' + SL.FONT; c.textAlign = 'center'; c.fillText(SL.ROMAN[ch], x, cy + 30);
      if (!k) continue;
      const pr = ch === hi ? SL.ease.outBack(SL.clamp(prog, 0, 1)) : 1;
      const col = KNOT_COL[k.kind] || '#d8c7a0';
      if (ch === hi) A.glow(c, x, y, 40 * pr, col, 0.6);
      c.save(); c.translate(x, y); c.scale(pr, pr);
      c.strokeStyle = col; c.lineWidth = 5;
      c.beginPath(); c.ellipse(-4, -3, 9, 7, -0.5, 0, 6.283); c.stroke();
      c.beginPath(); c.ellipse(5, 3, 9, 7, 0.6, 0, 6.283); c.stroke();
      c.fillStyle = col; c.beginPath(); c.arc(0, 0, 4.5, 0, 6.283); c.fill();
      c.restore();
    }
    c.restore();
  };
})();
