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
  // Person: style + secondary motion (hair chain, coat lag, breath, blinks). Isa's style draws as a pale-gold memory.
  A.Person = function (style, o) {
    o = o || {};
    const p = { st: Object.assign({}, style), s: o.s || 1, kid: o.kid || 0, face: o.face || 1, hair: null, alpha: 1, ghost: o.ghost != null ? !!o.ghost : style === A.STYLE.isa, seed: Math.random() * 50 };
    p.hairN = p.st.hairLen;
    p.draw = function (c, J) { A.person(c, p, J); };
    return p;
  };
  // proportions in metres for scale s (adult s=1 ~ 1.8 m)
  A.prop = function (p) {
    const s = p.s, k = p.kid;
    return { leg: 0.46 * s * (1 - 0.12 * k), torso: 0.56 * s * (1 - 0.05 * k), neck: 0.1 * s * (1 - 0.3 * k), head: 0.125 * s * (1 + 0.45 * k), arm: 0.31 * s * (1 - 0.08 * k), lw: 0.115 * s, aw: 0.09 * s, tw: 0.3 * s };
  };
  // pose builders return joints J = {hip, chest, head, hL, hR, fL, fR, kneeSgn, elbowSgn}
  SL.pose = {
    stand(p, x, y, o) {
      o = o || {};
      const P = A.prop(p), lean = o.lean || 0, cr = o.crouch || 0, f = p.face;
      const wph = o.walk || 0, wa = o.walkAmp || 0;
      const legH = P.leg * 2 * (1 - cr * 0.32) - Math.abs(Math.sin(wph)) * wa * 0.04;
      const sway = Math.sin(SL.time * 0.9 + x * 2.1) * 0.012 * p.s * (1 - wa);
      const hip = [x - f * cr * 0.08 * p.s + sway, y + legH];
      const br = 1 + 0.012 * Math.sin(SL.time * 2.2 + x);
      const chest = [hip[0] + Math.sin(lean) * P.torso, hip[1] + Math.cos(lean) * P.torso * br];
      const head = [chest[0] + Math.sin(lean * 1.2 + (o.nod || 0)) * (P.neck + P.head), chest[1] + Math.cos(lean * 1.2) * (P.neck + P.head)];
      const st = 0.13 * p.s + cr * 0.06 * p.s;
      const fL = o.fL || [x - st * 0.6 + Math.sin(wph) * wa * 0.3 * p.s, y + Math.max(0, Math.cos(wph)) * wa * 0.08 * p.s];
      const fR = o.fR || [x + st * 0.6 - Math.sin(wph) * wa * 0.3 * p.s, y + Math.max(0, -Math.cos(wph)) * wa * 0.08 * p.s];
      const sw = Math.sin(wph) * wa * 0.25 * p.s, idle = Math.sin(SL.time * 1.3 + x) * 0.012 * p.s;
      const hL = o.hL || [chest[0] - 0.06 * p.s - sw - f * idle, chest[1] - P.arm * 1.8];
      const hR = o.hR || [chest[0] + 0.06 * p.s + sw + f * idle, chest[1] - P.arm * 1.8];
      return { hip, chest, head, hL, hR, fL, fR, kneeSgn: f, elbowSgn: -f, br: 1 };
    },
  };

  const TAU = 6.2832;
  // torso side profiles [depth m (front +), height as fraction of torso]: back top→bottom, then front bottom→top
  const PROF = {
    man: [[-0.085, 1], [-0.13, 0.78], [-0.112, 0.4], [-0.125, 0], [0.12, 0], [0.115, 0.42], [0.125, 0.8], [0.045, 1.04]],
    wom: [[-0.07, 1], [-0.11, 0.78], [-0.09, 0.42], [-0.11, 0], [0.11, 0], [0.09, 0.45], [0.12, 0.74], [0.04, 1.03]],
    kid: [[-0.07, 1], [-0.12, 0.8], [-0.13, 0.45], [-0.13, 0], [0.13, 0], [0.14, 0.45], [0.13, 0.78], [0.05, 1.03]],
  };
  function palette(p) {
    const S = p.st, key = S.coat + S.coat2 + S.pants + S.skin + S.hair + S.boot + p.kid + p.ghost;
    if (p._pk === key) return p._pal;
    const dk = (col, k) => A.mix(col, '#141420', k), hc = A.rgb(S.hair);
    const swim = S.pants === S.coat, boot = swim ? S.skin : p.kid > 0.85 && !p.ghost ? '#f2b544' : S.boot; // little kids wear yellow wellies
    p._pk = key;
    return (p._pal = {
      swim, boot, bootF: dk(boot, 0.3), legs: swim ? S.skin : S.pants, legsF: dk(swim ? S.skin : S.pants, 0.3),
      sleeve: swim ? S.skin : S.coat, sleeveF: dk(swim ? S.skin : S.coat2, 0.18),
      shade: dk(S.coat2, 0.08), hi: A.mix(S.coat, '#fff6e0', 0.3), trim: dk(S.coat2, 0.35),
      skinD: A.mix(S.skin, '#b0603c', 0.3), skinF: dk(S.skin, 0.2), hairD: dk(S.hair, 0.3), hairL: A.mix(S.hair, '#fff2dc', 0.22),
      old: !S.hairLen && (hc[0] * 0.3 + hc[1] * 0.59 + hc[2] * 0.11) > 168 && Math.max(hc[0], hc[1], hc[2]) - Math.min(hc[0], hc[1], hc[2]) < 40,
    });
  }
  // closed smooth outline through the midpoints of pts (a repeated point keeps a corner)
  function blob(c, pts) {
    const n = pts.length, a = pts[n - 1], b = pts[0];
    c.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    for (let i = 0; i < n; i++) { const p0 = pts[i], p1 = pts[(i + 1) % n]; c.quadraticCurveTo(p0[0], p0[1], (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2); }
  }
  function seg(c, a, r, w1, w2, col) {
    c.strokeStyle = col;
    c.lineWidth = w1; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(r[0], r[1]); c.stroke();
    c.lineWidth = w2; c.beginPath(); c.moveTo(r[0], r[1]); c.lineTo(r[2], r[3]); c.stroke();
  }
  // boot / bare foot at the ankle r[2..3]; toes point to the knee's front side
  function boot(c, r, kn, bs, col) {
    let dx = r[2] - r[0], dy = r[3] - r[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    c.save(); c.transform(-kn * dy * bs, kn * dx * bs, -dx * bs, -dy * bs, r[2], r[3]);
    c.fillStyle = col; c.beginPath();
    c.moveTo(-0.055, 0.11); c.lineTo(-0.07, 0.0); c.quadraticCurveTo(-0.075, -0.03, -0.04, -0.03);
    c.lineTo(0.14, -0.03); c.quadraticCurveTo(0.19, -0.03, 0.18, 0.01); c.quadraticCurveTo(0.16, 0.06, 0.05, 0.065); c.lineTo(0.05, 0.11); c.closePath(); c.fill();
    c.restore();
  }
  function hand(c, r, s, col) {
    const a = Math.atan2(r[3] - r[1], r[2] - r[0]);
    c.fillStyle = col; c.beginPath(); c.ellipse(r[2] + Math.cos(a) * 0.022 * s, r[3] + Math.sin(a) * 0.022 * s, 0.052 * s, 0.038 * s, a, 0, TAU); c.fill();
  }
  function ponytail(c, p, q, hd, hx, hy, vx, vy, r, n) {
    const back = p.ghost ? 0.7 : 0.8, up = p.ghost ? 0.1 : p.kid > 0.85 ? 0.15 : 0.42;
    const bx = hd[0] - hx * back * r + vx * up * r, by = hd[1] - hy * back * r + vy * up * r;
    if (!p.hair || p.hair.x.length !== n) { p.hair = { x: [], y: [], px: [], py: [] }; for (let i = 0; i < n; i++) { p.hair.x.push(bx); p.hair.y.push(by - i * r * 0.5); p.hair.px.push(bx); p.hair.py.push(by - i * r * 0.5); } }
    const h = p.hair, sg = r * (p.ghost ? 0.95 : p.kid > 0.85 ? 0.55 : 0.72), dt = SL.rdt || 0.016, wind = p.wind || 0;
    h.x[0] = bx; h.y[0] = by;
    let fx = SL.clamp(wind, -5, 5) * 2 - hx * 5, fy = -hy * 5;
    const fw = fx * hx + fy * hy; if (fw > -2) { fx -= hx * (fw + 2); fy -= hy * (fw + 2); } // a tail wind never blows it over her face
    for (let i = 1; i < n; i++) {
      const ix = (h.x[i] - h.px[i]) * 0.9, iy = (h.y[i] - h.py[i]) * 0.9;
      h.px[i] = h.x[i]; h.py[i] = h.y[i];
      h.x[i] += ix + (fx + Math.sin(SL.time * 7 + i + p.seed) * Math.min(4, Math.abs(wind)) * 2) * dt * dt; h.y[i] += iy + (fy - 9.8) * dt * dt;
    }
    for (let k = 0; k < 3; k++) for (let i = 1; i < n; i++) {
      const dx = h.x[i] - h.x[i - 1], dy = h.y[i] - h.y[i - 1], d = Math.hypot(dx, dy) || 1e-5;
      h.x[i] = h.x[i - 1] + dx / d * sg; h.y[i] = h.y[i - 1] + dy / d * sg;
    }
    const w0 = r * (p.ghost ? 0.95 : p.kid > 0.85 ? 0.5 : 0.62);
    c.strokeStyle = q.hairD; c.lineCap = 'round';
    for (let i = 1; i < n; i++) { c.lineWidth = w0 * (1 - 0.55 * i / n); c.beginPath(); c.moveTo(h.x[i - 1], h.y[i - 1]); c.lineTo(h.x[i], h.y[i]); c.stroke(); }
    c.strokeStyle = p.st.hair;
    for (let i = 1; i < n; i++) { c.lineWidth = w0 * (0.72 - 0.45 * i / n); c.beginPath(); c.moveTo(h.x[i - 1] - hx * w0 * 0.08, h.y[i - 1] - hy * w0 * 0.08); c.lineTo(h.x[i], h.y[i]); c.stroke(); }
    if (!p.ghost) { // hair tie (a bow for the little one)
      c.fillStyle = p.st.coat2;
      if (p.kid > 0.85) { const tx = h.x[0] - vx * r * 0.05, ty = h.y[0] - vy * r * 0.05; c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx + vx * r * 0.32 - hx * r * 0.14, ty + vy * r * 0.32 - hy * r * 0.14); c.lineTo(tx + vx * r * 0.3 + hx * r * 0.18, ty + vy * r * 0.3 + hy * r * 0.18); c.closePath(); c.moveTo(tx, ty); c.lineTo(tx - vx * r * 0.3 - hx * r * 0.18, ty - vy * r * 0.3 - hy * r * 0.18); c.lineTo(tx - vx * r * 0.34 + hx * r * 0.14, ty - vy * r * 0.34 + hy * r * 0.14); c.closePath(); c.fill(); }
      else { c.beginPath(); c.arc(h.x[0] - hx * r * 0.08, h.y[0] - hy * r * 0.08, r * 0.17, 0, TAU); c.fill(); }
    }
  }
  // head in a local frame: x = towards the face, y = up the neck
  function head(c, p, q, r, look) {
    const S = p.st, k = p.kid, man = !S.hairLen, t = SL.time;
    c.fillStyle = S.skin;
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(0.2 * r, -0.36 * r, (0.68 - 0.1 * k) * r, (0.56 - 0.12 * k) * r, -0.2, 0, TAU); c.fill();
    c.beginPath(); c.arc(0.9 * r - 0.06 * k * r, -0.1 * r, (0.17 - 0.08 * k) * r, 0, TAU); c.fill();
    c.fillStyle = q.skinD; c.beginPath(); c.ellipse(-0.12 * r, -0.1 * r, 0.15 * r, 0.21 * r, 0.1, 0, TAU); c.fill();
    // hair cap
    c.fillStyle = S.hair; c.beginPath();
    if (man) {
      c.arc(0, 0.02 * r, 1.08 * r, 0.62, 3.8); c.lineTo(-0.6 * r, -0.55 * r); c.lineTo(-0.24 * r, 0.06 * r); c.lineTo(0.32 * r, 0.45 * r); c.lineTo(0.62 * r, 0.82 * r);
    } else {
      const bob = p.ghost ? 1.25 : k > 0.85 ? 0.92 : 0.7; // how far the hair falls at the back
      c.arc(0, 0.03 * r, 1.09 * r, 0.32, 3.95); c.lineTo(-0.92 * r, -bob * r); c.lineTo(-0.45 * r, -bob * r * 0.85);
      c.lineTo(-0.28 * r, 0.02 * r); c.lineTo(0.36 * r, 0.3 * r); c.lineTo(0.72 * r, 0.22 * r); c.lineTo(0.98 * r, 0.32 * r);
    }
    c.closePath(); c.fill();
    c.fillStyle = q.hairL; c.globalAlpha *= 0.5; c.beginPath(); c.ellipse(-0.15 * r, 0.72 * r, 0.42 * r, 0.14 * r, 0.25, 0, TAU); c.fill(); c.globalAlpha *= 2; // sheen
    if (man && k < 0.3) { // Cal's short beard (white by the last chapter)
      c.fillStyle = q.old ? S.hair : q.hairD; c.beginPath();
      c.moveTo(0.02 * r, 0.02 * r); c.lineTo(0.08 * r, -0.45 * r); c.quadraticCurveTo(0.3 * r, -0.98 * r, 0.62 * r, -0.95 * r); c.quadraticCurveTo(0.9 * r, -0.85 * r, 0.86 * r, -0.52 * r);
      c.lineTo(0.66 * r, -0.5 * r); c.quadraticCurveTo(0.45 * r, -0.45 * r, 0.3 * r, -0.22 * r); c.lineTo(0.2 * r, 0.04 * r); c.closePath(); c.fill();
    }
    if (p.ghost) return;
    const blink = (t + p.seed) % 4.7 < 0.12, ey = (0.04 + (look || 0) * 0.14) * r, er = (0.085 + 0.045 * k) * r;
    c.fillStyle = '#2a1e1c'; c.beginPath(); c.ellipse(0.56 * r, ey, er * 0.85, blink ? er * 0.18 : er, 0, 0, TAU); c.fill();
    if (k > 0.3 && !blink) { c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.arc(0.59 * r, ey + er * 0.35, er * 0.32, 0, TAU); c.fill(); }
    c.strokeStyle = q.old ? A.mix(S.hair, '#5a5048', 0.4) : q.hairD; c.lineWidth = 0.08 * r; c.beginPath(); c.moveTo(0.4 * r, ey + 0.24 * r); c.lineTo(0.74 * r, ey + 0.2 * r + (look || 0) * 0.04 * r); c.stroke();
    c.strokeStyle = q.skinD; c.lineWidth = 0.06 * r; c.beginPath(); c.moveTo(0.64 * r, -0.5 * r); c.quadraticCurveTo(0.74 * r, -0.55 * r + k * 0.05 * r, 0.84 * r, -0.47 * r); c.stroke();
    if (k > 0.25) { c.fillStyle = 'rgba(240,110,100,0.32)'; c.beginPath(); c.arc(0.48 * r, -0.33 * r, 0.2 * r, 0, TAU); c.fill(); }
  }

  A.person = function (c, p, J) {
    const P = A.prop(p), S = p.st, s = p.s, k = p.kid, t = SL.time, f = p.face, q = palette(p), man = !S.hairLen;
    c.save(); c.globalAlpha *= p.alpha * (p.ghost ? 0.82 + 0.08 * Math.sin(t * 1.7 + p.seed) : 1); c.lineCap = 'round'; c.lineJoin = 'round';
    const hip = J.hip;
    let ux = J.chest[0] - hip[0], uy = J.chest[1] - hip[1]; const T = Math.hypot(ux, uy) || 1e-4; ux /= T; uy /= T;
    const kn = J.kneeSgn != null ? J.kneeSgn : f, el = J.elbowSgn != null ? J.elbowSgn : -f;
    const nx = kn * uy, ny = -kn * ux; // body front = the side the knees bend to
    const br = J.br ? 0 : Math.sin(t * 2.3 + p.seed) * 0.007 * s; // breath (pose.stand already breathes)
    const ch = [J.chest[0] + ux * br, J.chest[1] + uy * br];
    let hd = [J.head[0] + ux * br * 1.4, J.head[1] + uy * br * 1.4];
    if (q.old) hd = [hd[0] + nx * 0.035 * s, hd[1] + ny * 0.035 * s - 0.012 * s]; // a little stoop at 54
    const L = (a, b) => [hip[0] + nx * a * s + ux * b, hip[1] + ny * a * s + uy * b];
    // velocity → coat and hair lag (falls flare the coat up)
    const dt = SL.rdt || 0.016;
    if (p._lx == null) { p._lx = hip[0]; p._ly = hip[1]; p._vx = 0; p._vy = 0; }
    let ivx = (hip[0] - p._lx) / dt, ivy = (hip[1] - p._ly) / dt; p._lx = hip[0]; p._ly = hip[1];
    if (Math.abs(ivx) > 30 || Math.abs(ivy) > 30) ivx = ivy = 0;
    const kv = Math.min(1, dt * 6); p._vx += (ivx - p._vx) * kv; p._vy += (ivy - p._vy) * kv;
    const wind = p.wind || 0, gust = Math.min(1, Math.abs(wind) / 6 + Math.hypot(p._vx, p._vy) / 4);
    const flx = (SL.clamp(wind * 0.007 - p._vx * 0.03, -0.16, 0.16) + Math.sin(t * 8.5 + p.seed) * 0.012 * gust) * s;
    const fly = SL.clamp(-p._vy * 0.035, -0.04, 0.22) * s;
    // head frame
    let vx = hd[0] - ch[0], vy = hd[1] - ch[1]; const vl = Math.hypot(vx, vy) || 1e-4; vx /= vl; vy /= vl;
    let hx = vy, hy = -vx; if (hx * nx + hy * ny < 0) { hx = -hx; hy = -hy; }
    const r = P.head;
    if (p.ghost) A.glow(c, (ch[0] + hip[0]) / 2, (ch[1] + hip[1]) / 2 + 0.2 * s, 1.5 * s, '#ffe2a0', 0.4);
    // limbs (IK)
    const farF = f > 0 ? J.fL : J.fR, nearF = f > 0 ? J.fR : J.fL, farH = f > 0 ? J.hL : J.hR, nearH = f > 0 ? J.hR : J.hL;
    const lf = A.ik(hip[0], hip[1], farF[0], farF[1], P.leg, P.leg, kn), ln = A.ik(hip[0], hip[1], nearF[0], nearF[1], P.leg, P.leg, kn);
    const sh = [ch[0] - ux * 0.05 * s, ch[1] - uy * 0.05 * s];
    const af = A.ik(sh[0], sh[1], farH[0], farH[1], P.arm, P.arm, el), an = A.ik(sh[0], sh[1], nearH[0], nearH[1], P.arm, P.arm, el);
    const tw = P.lw * (q.swim ? 0.9 : 1.12) * (1 + 0.15 * k), sw = tw * 0.8, aw = P.aw * (q.swim ? 0.8 : 1), bs = s * (1 + 0.3 * k);
    if (S.hairLen) ponytail(c, p, q, hd, hx, hy, vx, vy, r, S.hairLen);
    // far side
    seg(c, sh, af, aw, aw * 0.85, q.sleeveF); hand(c, af, s, q.skinF);
    seg(c, hip, lf, tw, sw, q.legsF); boot(c, lf, kn, bs, q.bootF);
    seg(c, hip, ln, tw, sw, q.legs); boot(c, ln, kn, bs, q.boot);
    // coat: torso profile + a skirt that follows the thighs, gravity and the wind
    const pr = PROF[man ? 'man' : 'wom'], pk = PROF.kid, pts = [];
    for (let i = 0; i < 8; i++) { const a = pr[i][0] + (pk[i][0] - pr[i][0]) * k, b = pr[i][1] + (pk[i][1] - pr[i][1]) * k; pts.push(L(a, b * T + (b > 0.99 ? 0.02 * s : 0))); }
    const coatLen = q.swim ? 0.03 * s : man ? 0.36 * s : p.ghost ? 0.34 * s : (0.13 + 0.12 * k) * s;
    let kx = (lf[0] + ln[0]) / 2 - hip[0], ky = (lf[1] + ln[1]) / 2 - hip[1]; const kl = Math.hypot(kx, ky) || 1;
    let dx = kx / kl * 0.55 + flx * 2, dy = ky / kl * 0.55 - 0.45 + fly * 2; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    const px = -kn * dy, py = kn * dx; // skirt "front" side
    const cx = hip[0] + dx * coatLen, cy = hip[1] + dy * coatLen, fb = (q.swim ? 0.11 : 0.15 + 0.03 * k) * s, ff = (q.swim ? 0.1 : 0.13 + 0.03 * k) * s;
    const hemB = [cx - px * fb + flx * 0.6, cy - py * fb + fly * 0.5], hemF = [cx + px * ff + flx * 0.2, cy + py * ff];
    const outline = [pts[0], pts[1], pts[2], pts[3], hemB, hemB, hemF, hemF, pts[4], pts[5], pts[6], pts[7], L(-0.02, T + 0.07 * s)];
    c.fillStyle = S.coat; c.beginPath(); blob(c, outline); c.fill();
    if (!q.swim) {
      c.save(); c.clip();
      c.fillStyle = q.shade; c.globalAlpha *= 0.6; c.beginPath(); // back shading
      blob(c, [L(-0.3, T + 0.2 * s), pts[0], pts[1], pts[2], pts[3], hemB, [hemB[0] + px * 0.06 * s - dx * 0.1 * s, hemB[1] + py * 0.06 * s - dy * 0.1 * s], L(-0.05, 0.1 * T), L(-0.055, 0.5 * T), L(-0.045, 0.85 * T)]); c.fill();
      c.globalAlpha /= 0.6;
      c.strokeStyle = q.hi; c.lineWidth = 0.025 * s; c.globalAlpha *= 0.5; c.beginPath(); c.moveTo(pts[5][0], pts[5][1]); c.lineTo(pts[6][0], pts[6][1]); c.stroke(); c.globalAlpha *= 2;
      c.strokeStyle = q.trim; c.lineWidth = 0.035 * s; c.beginPath(); c.moveTo(hemB[0], hemB[1]); c.lineTo(hemF[0], hemF[1]); c.stroke();
      if (!p.ghost) {
        if (man) { // belt and placket
          c.strokeStyle = q.shade; c.lineWidth = 0.035 * s; c.beginPath(); c.moveTo(...L(-0.15, 0.34 * T)); c.lineTo(...L(0.15, 0.37 * T)); c.stroke();
          c.strokeStyle = q.trim; c.lineWidth = 0.012 * s; c.beginPath(); c.moveTo(...L(0.1, 0.9 * T)); c.lineTo(...L(0.09, 0)); c.lineTo(hemF[0] - px * 0.025 * s, hemF[1] - py * 0.025 * s); c.stroke();
        } else if (k > 0.5) { // duffle toggles
          c.strokeStyle = '#f4e7c6'; c.lineWidth = 0.022 * s;
          for (const b of [0.72, 0.48, 0.24]) { c.beginPath(); c.moveTo(...L(0.08, b * T)); c.lineTo(...L(0.15, b * T + 0.01 * s)); c.stroke(); }
        } else { c.strokeStyle = q.trim; c.lineWidth = 0.014 * s; c.beginPath(); c.moveTo(...L(0.095, 0.92 * T)); c.lineTo(...L(0.095, 0)); c.lineTo(hemF[0] - px * 0.03 * s, hemF[1] - py * 0.03 * s); c.stroke(); }
      }
      c.restore();
      // collar (Cal) / hood (Wren, Isa)
      if (man) { c.fillStyle = q.shade; c.beginPath(); blob(c, [L(-0.09, T * 0.97), L(-0.07, T + 0.1 * s), L(0.01, T + 0.08 * s), L(0.09, T * 0.86), L(0.05, T * 0.92)]); c.fill(); }
      else { c.fillStyle = q.shade; c.beginPath(); c.arc(...L(-0.075, T * 0.96), (0.075 + 0.015 * k) * s, 0, TAU); c.fill(); }
    }
    if (J.harness) {
      c.strokeStyle = '#2e3542'; c.lineWidth = 0.045 * s; c.beginPath(); c.moveTo(...L(-0.13, 0.06 * T)); c.lineTo(...L(0.13, 0.06 * T)); c.stroke();
      c.strokeStyle = '#c9ced6'; c.lineWidth = 0.02 * s; c.beginPath(); c.arc(...L(0.14, 0.01 * T), 0.035 * s, 0, TAU); c.stroke();
    }
    if (p.vest) { // life jacket: p.vest = colour
      c.fillStyle = p.vest; c.beginPath(); blob(c, [L(-0.16, 0.95 * T), L(-0.17, 0.5 * T), L(-0.16, 0.08 * T), L(0.17, 0.08 * T), L(0.18, 0.5 * T), L(0.13, 0.95 * T), L(-0.01, T + 0.05 * s)]); c.fill();
      c.strokeStyle = '#2e3542'; c.lineWidth = 0.035 * s; c.beginPath(); c.moveTo(...L(-0.17, 0.3 * T)); c.lineTo(...L(0.18, 0.33 * T)); c.stroke();
      c.strokeStyle = '#f4f1e8'; c.lineWidth = 0.025 * s; c.beginPath(); c.moveTo(...L(-0.16, 0.7 * T)); c.lineTo(...L(0.17, 0.72 * T)); c.stroke();
    }
    const neckHead = () => {
      c.strokeStyle = q.skinF; c.lineWidth = (0.075 - 0.02 * k) * s; c.beginPath(); c.moveTo(...L(0.01, T * 0.95)); c.lineTo(hd[0] - vx * r * 0.5, hd[1] - vy * r * 0.5); c.stroke();
      c.save(); c.transform(hx, hy, vx, vy, hd[0], hd[1]); head(c, p, q, r, J.look); c.restore();
    };
    if (!p.towel) neckHead();
    seg(c, sh, an, aw, aw * 0.85, q.sleeve); hand(c, an, s, S.skin); // near arm on top
    if (p.towel) { // a towel round the shoulders (p.towel = colour), held closed in front
      c.fillStyle = p.towel; c.beginPath(); blob(c, [L(-0.17, T + 0.06 * s), L(-0.21, 0.55 * T), L(-0.2, 0.1 * T), L(-0.2, 0.1 * T), L(0.18, 0.2 * T), L(0.18, 0.2 * T), L(0.19, 0.62 * T), L(0.1, T + 0.05 * s), L(-0.05, T + 0.13 * s)]); c.fill();
      c.strokeStyle = A.mix(p.towel, '#ffffff', 0.5); c.lineWidth = 0.028 * s;
      for (const b of [0.2, 0.3]) { c.beginPath(); c.moveTo(...L(-0.2, b * T)); c.lineTo(...L(0.18, (b + 0.09) * T)); c.stroke(); }
      c.strokeStyle = A.mix(p.towel, '#141420', 0.3); c.lineWidth = 0.02 * s; c.beginPath(); c.moveTo(...L(0.05, T)); c.quadraticCurveTo(...L(-0.02, 0.6 * T), ...L(0.02, 0.18 * T)); c.stroke();
      hand(c, an, s, S.skin); neckHead();
    }
    c.restore();
  };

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
  // each outcome ties a different knot: bowline loop, figure eight, clove hitch, a frayed overhand
  function knotPath(c, kind) {
    c.beginPath();
    if (kind === 'warm') { c.moveTo(6.5, 9); c.ellipse(0, 9, 6.5, 8.5, 0, 0, TAU); c.moveTo(-7.5, -3); c.quadraticCurveTo(0, 8, 7.5, -3); }
    else if (kind === 'held') { for (const dx of [-4, 4]) { c.moveTo(dx + 3.6 * Math.cos(0.35), 3.6 * Math.sin(0.35)); c.ellipse(dx, 0, 3.6, 9, 0.35, 0, TAU); } }
    else if (kind === 'frayed') { c.moveTo(6, 1); c.arc(0, 1, 6, 0, TAU); c.moveTo(-7, -5); c.lineTo(7, 7); }
    else for (let i = 0; i <= 28; i++) { const u = i / 28 * TAU, x = 7 * Math.sin(2 * u), y = 11 * Math.sin(u); i ? c.lineTo(x, y) : c.moveTo(x, y); }
  }
  // a knot tied in rope: dark outline, colour, a highlight strand (screen px; s = scale)
  A.knot = function (c, x, y, kind, s, col) {
    col = col || KNOT_COL[kind] || '#d8c7a0';
    c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = 'round'; c.lineJoin = 'round';
    knotPath(c, kind); c.strokeStyle = A.mix(col, '#120c10', 0.6); c.lineWidth = 7.5; c.stroke();
    c.strokeStyle = col; c.lineWidth = 5; c.stroke();
    c.translate(-0.8, -0.9); c.strokeStyle = A.mix(col, '#ffffff', 0.55); c.lineWidth = 1.6; c.globalAlpha *= 0.8; c.stroke();
    if (kind === 'frayed') { c.strokeStyle = col; c.lineWidth = 1; for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; c.beginPath(); c.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); c.lineTo(Math.cos(a + 0.2) * 11, Math.sin(a + 0.2) * 11); c.stroke(); } }
    c.restore();
  };
  // a length of laid rope along y = f(x) from x0 to x1 (screen px)
  A.cordLine = function (c, x0, x1, f, w, col) {
    c.save(); c.lineCap = 'round'; c.beginPath();
    for (let i = 0; i <= 24; i++) { const x = x0 + (x1 - x0) * i / 24; i ? c.lineTo(x, f(x)) : c.moveTo(x, f(x)); }
    c.strokeStyle = 'rgba(20,12,16,0.55)'; c.lineWidth = w + 2.5; c.stroke();
    c.strokeStyle = col; c.lineWidth = w; c.stroke();
    c.setLineDash([w * 0.9, w * 1.3]); c.lineDashOffset = -SL.time * 3; c.strokeStyle = A.mix(col, '#3a2a20', 0.35); c.lineWidth = w * 0.7; c.stroke();
    c.setLineDash([]); c.strokeStyle = A.rgba('#ffffff', 0.35); c.lineWidth = 1; c.translate(0, -w * 0.25); c.stroke();
    c.restore();
    for (const x of [x0, x1]) { c.fillStyle = A.mix(col, '#2a1a14', 0.55); c.fillRect(x - 3, f(x) - w * 0.75, 6, w * 1.5); } // whipped ends
  };
  A.knotCord = function (c, cx, cy, knots, prog, hi) {
    const span = 760, x0 = cx - span / 2, t = SL.time;
    const sag = 9 + Math.sin(t * 0.8) * 1.5, f = x => { const u = (x - cx) / (span / 2); return cy + sag * (1 - u * u) + Math.sin(u * 5 + t * 1.1) * 1.2; };
    c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
    A.cordLine(c, x0, x0 + span, f, 4.5, '#d8c7a0');
    for (let ch = 1; ch <= 10; ch++) {
      const x = x0 + span * (ch - 0.5) / 10, y = f(x);
      const k = knots.find(k => k.ch === ch);
      c.font = (k ? '600 ' : '') + '12px ' + SL.FONT; c.fillStyle = k ? 'rgba(255,240,215,0.6)' : 'rgba(255,255,255,0.18)'; c.fillText(SL.ROMAN[ch], x, cy + 38);
      if (!k) { c.fillStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.arc(x, y, 2, 0, TAU); c.fill(); continue; }
      const pr = ch === hi ? SL.ease.outBack(SL.clamp(prog, 0, 1)) : 1;
      const col = KNOT_COL[k.kind] || '#d8c7a0';
      A.glow(c, x, y, (ch === hi ? 46 : 22) * pr, col, ch === hi ? 0.6 : 0.22);
      if (pr > 0.01) A.knot(c, x, y + Math.sin(t * 1.3 + ch) * 0.8, k.kind, pr * 1.05, col);
    }
    c.restore();
  };
})();
