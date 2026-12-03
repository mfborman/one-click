// Drawing helpers: glow sprites, text, grain, vignette, particles, wood, window/valley, people silhouettes.
(function (G) {
  const NX = G.NX, W = NX.W, H = NX.H;
  const gfx = NX.gfx = {};
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  gfx.mk = mk;

  // ---------- glow sprite cache ----------
  const glowCache = {};
  function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  gfx.hexRgb = hexRgb;
  gfx.glowSprite = function (color) {
    if (glowCache[color]) return glowCache[color];
    const c = mk(128, 128), x = c.getContext('2d'), [r, g, b] = hexRgb(color);
    const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(0.18, `rgba(${r},${g},${b},0.55)`);
    gr.addColorStop(0.5, `rgba(${r},${g},${b},0.14)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    return (glowCache[color] = c);
  };
  gfx.glow = function (c, x, y, r, color, a) {
    if (a <= 0.003) return;
    const prev = c.globalCompositeOperation, pa = c.globalAlpha;
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, a);
    c.drawImage(gfx.glowSprite(color), x - r, y - r, r * 2, r * 2);
    c.globalCompositeOperation = prev; c.globalAlpha = pa;
  };
  gfx.lampDot = function (c, x, y, r, color, a) {
    gfx.glow(c, x, y, r * 5, color, 0.6 * a);
    c.fillStyle = color; c.globalAlpha = a; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.35, r * 0.35, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 1;
  };
  gfx.rr = function (c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  };

  // ---------- text ----------
  const wrapCache = new Map();
  gfx.wrap = function (c, text, maxW) {
    const key = c.font + '|' + maxW + '|' + text;
    if (wrapCache.has(key)) return wrapCache.get(key);
    const out = [];
    String(text).split('\n').forEach(par => {
      const words = par.split(' '); let line = '';
      for (const w of words) {
        const t = line ? line + ' ' + w : w;
        if (c.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
      }
      out.push(line);
    });
    if (wrapCache.size > 600) wrapCache.clear();
    wrapCache.set(key, out);
    return out;
  };
  gfx.textBlock = function (c, text, x, y, maxW, lh, visibleChars) {
    const lines = gfx.wrap(c, text, maxW);
    let left = visibleChars == null ? Infinity : visibleChars;
    for (let i = 0; i < lines.length && left > 0; i++) {
      const s = lines[i].slice(0, Math.max(0, left));
      c.fillText(s, x, y + i * lh);
      left -= lines[i].length + 1;
    }
    return lines.length;
  };

  // ---------- grain + vignette ----------
  let grainC = null;
  gfx.grain = function (c, a) {
    if (!grainC) {
      grainC = mk(256, 256); const x = grainC.getContext('2d'), id = x.createImageData(256, 256);
      for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
      x.putImageData(id, 0, 0);
    }
    c.save(); c.globalAlpha = a || 0.045; c.globalCompositeOperation = 'overlay';
    const ox = (Math.random() * 256) | 0, oy = (Math.random() * 256) | 0;
    c.translate(-ox, -oy);
    for (let x = 0; x < W + 256; x += 256) for (let y = 0; y < H + 256; y += 256) c.drawImage(grainC, x, y);
    c.restore();
  };
  const vigCache = {};
  gfx.vignette = function (c, s) {
    const k = s.toFixed(2);
    if (!vigCache[k]) {
      const v = mk(W, H), x = v.getContext('2d');
      const g = x.createRadialGradient(W / 2, H * 0.46, H * 0.3, W / 2, H / 2, H * 0.95);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${s})`);
      x.fillStyle = g; x.fillRect(0, 0, W, H); vigCache[k] = v;
    }
    c.drawImage(vigCache[k], 0, 0);
  };

  // ---------- particles ----------
  gfx.Particles = function (max) {
    this.p = []; this.max = max || 600;
  };
  gfx.Particles.prototype = {
    add(o) { if (this.p.length >= this.max) this.p.shift(); o.life = o.life || 1; o.t = 0; this.p.push(o); return o; },
    update(dt) {
      for (let i = this.p.length - 1; i >= 0; i--) {
        const q = this.p[i]; q.t += dt;
        if (q.t >= q.life) { this.p.splice(i, 1); continue; }
        q.vy += (q.g || 0) * dt; q.vx *= (1 - (q.drag || 0) * dt); q.vy *= (1 - (q.drag || 0) * dt);
        q.x += q.vx * dt + (q.wob ? Math.sin(q.t * q.wob + q.ph) * 12 * dt : 0); q.y += q.vy * dt;
      }
    },
    draw(c, filter) {
      for (const q of this.p) {
        if (filter && q.layer !== filter) continue;
        const k = q.t / q.life, a = (q.a || 1) * (q.fade === 'in-out' ? Math.sin(k * Math.PI) : 1 - k);
        if (q.kind === 'glow') gfx.glow(c, q.x, q.y, q.r * (q.grow ? 1 + k * q.grow : 1), q.color, a);
        else if (q.kind === 'line') {
          c.strokeStyle = q.color; c.globalAlpha = a; c.lineWidth = q.w || 1;
          c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - q.vx * 0.03, q.y - q.vy * 0.03); c.stroke(); c.globalAlpha = 1;
        } else {
          c.fillStyle = q.color; c.globalAlpha = a;
          c.beginPath(); c.arc(q.x, q.y, q.r * (q.grow ? 1 + k * q.grow : 1), 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
        }
      }
    },
    burst(x, y, n, color, spd, opts) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, s = spd * (0.3 + Math.random() * 0.7);
        this.add(Object.assign({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - spd * 0.3, r: 1.5 + Math.random() * 2, color, kind: 'glow', life: 0.4 + Math.random() * 0.5, g: 200, drag: 2 }, opts || {}));
      }
    },
  };

  // ---------- wood texture ----------
  const woodCache = {};
  gfx.wood = function (w, h, base, seed, vertical) {
    const key = [w, h, base, seed, vertical].join();
    if (woodCache[key]) return woodCache[key];
    const cv = mk(w, h), x = cv.getContext('2d'), r = NX.rng(seed || 7), [R, Gg, B] = hexRgb(base);
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    const n = vertical ? w : h;
    for (let i = 0; i < n * 0.9; i++) {
      const p = r() * n, a = 0.03 + r() * 0.07, dark = r() < 0.6;
      x.strokeStyle = dark ? `rgba(0,0,0,${a})` : `rgba(${Math.min(255, R + 60)},${Math.min(255, Gg + 40)},${Math.min(255, B + 25)},${a * 0.7})`;
      x.lineWidth = 0.5 + r() * 1.6;
      x.beginPath();
      const amp = 2 + r() * 6, fr = 0.004 + r() * 0.01, ph = r() * 6;
      if (vertical) { for (let y = 0; y <= h; y += 8) { const xx = p + Math.sin(y * fr + ph) * amp; y ? x.lineTo(xx, y) : x.moveTo(xx, y); } }
      else { for (let xx = 0; xx <= w; xx += 8) { const y = p + Math.sin(xx * fr + ph) * amp; xx ? x.lineTo(xx, y) : x.moveTo(xx, y); } }
      x.stroke();
    }
    return (woodCache[key] = cv);
  };

  // ---------- night valley (window or full-screen) ----------
  // opts: {t (0..1 night progress), weather, dawn (0..1), seed}
  gfx.skyColors = function (dawn, kind) {
    const night = kind === 'storm' ? ['#05070d', '#141a24'] : kind === 'fog' ? ['#0e1218', '#2b3440'] : ['#060a1c', '#1d2a4a'];
    const pre = ['#1c2748', '#c98a6a'];
    const lerpHex = (a, b, t) => { const A = hexRgb(a), B = hexRgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
    return [lerpHex(night[0], pre[0], dawn), lerpHex(night[1], pre[1], dawn)];
  };
  const ridgeCache = {};
  function ridge(w, h, seed, amp, base, color) {
    const k = [w, h, seed, amp, base, color].join();
    if (ridgeCache[k]) return ridgeCache[k];
    const cv = mk(w, h), x = cv.getContext('2d'), r = NX.rng(seed);
    const ps = [r() * 6, r() * 6, r() * 6];
    x.fillStyle = color; x.beginPath(); x.moveTo(0, h);
    for (let i = 0; i <= w; i += 3) {
      const y = base - amp * (0.55 * Math.sin(i * 0.006 + ps[0]) + 0.3 * Math.sin(i * 0.017 + ps[1]) + 0.15 * Math.sin(i * 0.05 + ps[2]));
      x.lineTo(i, y);
    }
    x.lineTo(w, h); x.fill();
    return (ridgeCache[k] = cv);
  }
  gfx.valley = function (c, x0, y0, w, h, o) {
    const t = NX.Game.t, dawn = o.dawn || 0, kind = o.kind || 'clear';
    const [top, hor] = gfx.skyColors(dawn, kind);
    const g = c.createLinearGradient(0, y0, 0, y0 + h * 0.75);
    g.addColorStop(0, top); g.addColorStop(1, hor);
    c.fillStyle = g; c.fillRect(x0, y0, w, h);
    // stars
    if (kind !== 'storm' && kind !== 'fog') {
      const r = NX.rng(31), sa = (1 - dawn) * (kind === 'snow' ? 0.35 : 1);
      for (let i = 0; i < w * h / 900; i++) {
        const sx = x0 + r() * w, sy = y0 + r() * h * 0.6, tw = 0.5 + 0.5 * Math.sin(t * (1 + r() * 2) + i);
        c.fillStyle = `rgba(255,250,235,${sa * (0.25 + 0.6 * tw) * r()})`; c.fillRect(sx, sy, 1.2, 1.2);
      }
      // moon
      if (o.moon !== false) {
        const mx = x0 + w * (o.moonX || 0.72), my = y0 + h * 0.18;
        gfx.glow(c, mx, my, 60, '#c8d4ff', 0.35 * (1 - dawn));
        c.fillStyle = `rgba(244,239,216,${0.95 - dawn * 0.5})`; c.beginPath(); c.arc(mx, my, Math.max(6, w * 0.028), 0, Math.PI * 2); c.fill();
        c.fillStyle = top; c.beginPath(); c.arc(mx + w * 0.012, my - 2, Math.max(6, w * 0.026), 0, Math.PI * 2); c.fill();
      }
    }
    // ridges (far -> near)
    const cols = kind === 'fog' ? ['#39434f', '#2b333d', '#1c2229'] : dawn > 0.3 ? ['#4a4a66', '#2e3048', '#191a2a'] : ['#1f2b47', '#151d33', '#0b0f1c'];
    const s = o.seed || 3;
    c.drawImage(ridge(Math.ceil(w), Math.ceil(h), s, h * 0.1, h * 0.55, cols[0]), x0, y0);
    if (kind === 'fog') { c.fillStyle = 'rgba(120,135,150,0.25)'; c.fillRect(x0, y0 + h * 0.45, w, h * 0.55); }
    c.drawImage(ridge(Math.ceil(w), Math.ceil(h), s + 1, h * 0.08, h * 0.68, cols[1]), x0, y0);
    // town lights on the middle slope
    const r2 = NX.rng(77);
    const lights = o.lights == null ? 1 : o.lights;
    for (let i = 0; i < 26 * lights; i++) {
      const lx = x0 + w * (0.15 + r2() * 0.75), ly = y0 + h * (0.7 + r2() * 0.14), fl = 0.7 + 0.3 * Math.sin(t * 3 + i * 7);
      if (r2() > lights) continue;
      gfx.glow(c, lx, ly, 6, '#ffbf6a', 0.5 * fl);
      c.fillStyle = 'rgba(255,214,150,0.9)'; c.fillRect(lx, ly, 1.5, 1.5);
    }
    if (kind === 'fog') { c.fillStyle = 'rgba(140,150,165,0.28)'; c.fillRect(x0, y0 + h * 0.6, w, h * 0.4); }
    c.drawImage(ridge(Math.ceil(w), Math.ceil(h), s + 2, h * 0.05, h * 0.86, cols[2]), x0, y0);
    // telephone poles receding
    c.strokeStyle = 'rgba(5,6,10,0.9)'; c.lineWidth = 1;
    const poles = [];
    for (let i = 0; i < 6; i++) {
      const k = i / 5, px = x0 + w * (0.08 + 0.85 * Math.pow(k, 1.3)), base = y0 + h * (0.97 - 0.2 * k), ph = h * (0.36 - 0.27 * k);
      poles.push([px, base - ph]);
      c.lineWidth = 2.6 - 2 * k; c.beginPath(); c.moveTo(px, base); c.lineTo(px, base - ph); c.stroke();
      c.lineWidth = 1.5 - k; c.beginPath(); c.moveTo(px - ph * 0.14, base - ph * 0.92); c.lineTo(px + ph * 0.14, base - ph * 0.92); c.stroke();
    }
    if (!o.wiresDown) {
      c.lineWidth = 0.8; c.strokeStyle = 'rgba(5,6,10,0.75)';
      for (let j = -1; j <= 1; j += 2) {
        c.beginPath();
        for (let i = 0; i < poles.length - 1; i++) {
          const [ax, ay] = poles[i], [bx, by] = poles[i + 1], off = j * (by - ay) * 0;
          const hs = (bx - ax);
          c.moveTo(ax + j * 6 * (1 - i / 5), ay + 3); c.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + hs * 0.08 + off, bx + j * 6 * (1 - (i + 1) / 5), by + 3);
        }
        c.stroke();
      }
    }
  };

  // ---------- people silhouettes ----------
  // p: {x, y (feet), s (scale), lean, head, coat, scarf, hair, arm (0..1 raise), sit, facing (1 right/-1 left), bun, alpha}
  gfx.person = function (c, p) {
    const s = p.s || 1, f = p.facing || 1, br = 1 + 0.012 * Math.sin(NX.Game.t * 1.6 + (p.ph || 0));
    c.save(); c.translate(p.x, p.y); c.scale(s * f, s * br);
    c.rotate((p.lean || 0) * 0.12);
    c.globalAlpha = p.alpha == null ? 1 : p.alpha;
    const coat = p.coat || '#22283a', hair = p.hair || '#2a1a12', skin = p.skin || '#d9b394';
    const sit = p.sit ? 34 : 0;
    // legs
    c.fillStyle = p.legs || '#15161c';
    if (p.sit) { c.fillRect(-12, -46, 34, 12); c.fillRect(14, -46, 10, 46); c.fillRect(-4, -46, 10, 46); }
    else { c.fillRect(-11, -58, 9, 58); c.fillRect(2, -58, 9, 58); }
    // coat / body
    c.fillStyle = coat;
    c.beginPath(); c.moveTo(-17, -60 + sit * 0.4); c.quadraticCurveTo(-21, -100 + sit, -14, -122 + sit);
    c.quadraticCurveTo(0, -130 + sit, 14, -122 + sit); c.quadraticCurveTo(21, -100 + sit, 17, -60 + sit * 0.4); c.closePath(); c.fill();
    if (p.dress) { c.beginPath(); c.moveTo(-17, -62); c.lineTo(-23, -40); c.lineTo(23, -40); c.lineTo(17, -62); c.fill(); }
    // arm
    const ar = p.arm || 0;
    c.strokeStyle = coat; c.lineWidth = 9; c.lineCap = 'round';
    c.beginPath(); c.moveTo(10, -116 + sit); c.quadraticCurveTo(22 + ar * 10, -95 + sit - ar * 30, 16 + ar * 14, -72 + sit - ar * 62); c.stroke();
    if (p.arm2 != null) { c.beginPath(); c.moveTo(-10, -116 + sit); c.quadraticCurveTo(-22, -95 + sit - p.arm2 * 30, -18 - p.arm2 * 6, -72 + sit - p.arm2 * 50); c.stroke(); }
    // scarf
    if (p.scarf) { c.fillStyle = p.scarf; c.fillRect(-11, -126 + sit, 22, 8); c.fillRect(4, -122 + sit, 7, 22); }
    // head
    const hy = -140 + sit + (p.head || 0) * 4;
    c.fillStyle = skin; c.beginPath(); c.ellipse(1, hy, 10.5, 12.5, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = hair;
    c.beginPath(); c.ellipse(-1, hy - 4, 12, 10.5, -0.2, Math.PI * 0.95, Math.PI * 2.1); c.fill();
    if (p.bun) { c.beginPath(); c.arc(-10, hy - 2, 6, 0, Math.PI * 2); c.fill(); }
    if (p.longHair) { c.beginPath(); c.moveTo(-12, hy - 6); c.quadraticCurveTo(-16, hy + 14, -8, hy + 20); c.lineTo(-3, hy + 6); c.fill(); }
    if (p.hat) { c.fillStyle = p.hat; c.fillRect(-14, hy - 12, 28, 4); c.fillRect(-9, hy - 22, 18, 11); }
    c.restore();
  };

  // soft light shaft
  gfx.shaft = function (c, x, y, w, h, ang, color, a) {
    c.save(); c.translate(x, y); c.rotate(ang);
    const g = c.createLinearGradient(0, 0, 0, h); const [r, gg, b] = hexRgb(color);
    g.addColorStop(0, `rgba(${r},${gg},${b},${a})`); g.addColorStop(1, `rgba(${r},${gg},${b},0)`);
    c.globalCompositeOperation = 'lighter'; c.fillStyle = g;
    c.beginPath(); c.moveTo(-w * 0.2, 0); c.lineTo(w * 0.2, 0); c.lineTo(w / 2, h); c.lineTo(-w / 2, h); c.fill();
    c.restore();
  };
})(window);
// ---------- rim-lit figures for painted scenes ----------
// o: {x, y(floor), s, facing, pose:'stand'|'sit'|'slump'|'step'|'wrap', lean, tilt, armF:[a1,a2], armB:[a1,a2],
//     coat, hair, hairStyle:'bun'|'long'|'short', hat, skin, legs, dress, scarf, light:[lx,ly] direction to light, rim, alpha}
(function (G) {
  const NX = G.NX, gfx = NX.gfx;
  function shade(hex, k) { const [r, g, b] = gfx.hexRgb(hex); return `rgb(${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)})`; }
  function limb(c, x0, y0, a1, l1, a2, l2, w, col) {
    const x1 = x0 + Math.sin(a1) * l1, y1 = y0 + Math.cos(a1) * l1;
    const x2 = x1 + Math.sin(a1 + a2) * l2, y2 = y1 + Math.cos(a1 + a2) * l2;
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    return [x2, y2];
  }
  function shape(c, o, mono) {
    const col = k => mono || k;
    const pose = o.pose || 'stand', t = NX.Game.t, br = Math.sin(t * 1.7 + (o.ph || 0)) * 0.8;
    const coat = col(shade(o.coat || '#333344', o.dim || 0.55)), legs = col(shade(o.legs || '#22222a', o.dim || 0.55));
    const skin = col(shade(o.skin || '#d9b394', (o.dim || 0.55) * 1.1)), hair = col(shade(o.hair || '#3a2a1a', o.dim || 0.55));
    let hipX = 0, hipY = -82;
    // legs
    if (pose === 'stand') { limb(c, -4, hipY, 0.04, 42, -0.02, 42, 11, legs); limb(c, 5, hipY, -0.05, 42, 0.03, 42, 11, legs); }
    else if (pose === 'sit' || pose === 'slump' || pose === 'wrap') { hipY = -50; limb(c, -2, hipY, Math.PI / 2, 36, -Math.PI / 2, 46, 12, legs); limb(c, 6, hipY, Math.PI / 2 - 0.1, 34, -Math.PI / 2 + 0.15, 46, 12, legs); }
    else if (pose === 'step') { hipY = -40; limb(c, -2, hipY, Math.PI / 2 - 0.5, 38, -1.4, 34, 12, legs); limb(c, 6, hipY, Math.PI / 2 - 0.35, 38, -1.5, 34, 12, legs); }
    c.save(); c.translate(hipX, hipY);
    const lean = (o.lean || 0) + (pose === 'slump' ? 1.05 : 0);
    c.rotate(lean);
    // torso / coat
    c.fillStyle = coat;
    c.beginPath(); c.moveTo(-13, 4); c.quadraticCurveTo(-17, -30, -13, -56 + br); c.quadraticCurveTo(0, -64 + br, 13, -56 + br); c.quadraticCurveTo(17, -30, 13, 4); c.closePath(); c.fill();
    if (o.dress || pose === 'stand' && o.coatLong) { c.beginPath(); c.moveTo(-14, 0); c.lineTo(-19, 34); c.lineTo(19, 34); c.lineTo(14, 0); c.fill(); }
    if (pose === 'wrap') { c.fillStyle = col(shade(o.blanket || '#7a5a3a', 0.6)); c.beginPath(); c.ellipse(2, -26, 24, 36, 0, 0, Math.PI * 2); c.fill(); }
    if (o.scarf) { c.fillStyle = col(shade(o.scarf, 0.7)); c.fillRect(-10, -60 + br, 20, 8); c.fillRect(4, -56 + br, 6, 22); }
    // back arm, front arm
    const ab = o.armB || [0.25, 0.15], af = o.armF || [-0.15, -0.2];
    limb(c, -6, -52 + br, ab[0], 28, ab[1], 27, 8.5, coat);
    const hand = limb(c, 7, -52 + br, af[0], 28, af[1], 27, 8.5, coat);
    if (o.holding) { c.fillStyle = col(o.holding); c.fillRect(hand[0] - 7, hand[1] - 5, 14, 10); }
    c.fillStyle = skin; c.beginPath(); c.arc(hand[0], hand[1], 4, 0, Math.PI * 2); c.fill();
    // head
    c.save(); c.translate(1, -70 + br); c.rotate((o.tilt || 0) + (pose === 'slump' ? 0.5 : 0));
    c.fillStyle = skin; c.fillRect(-3.5, 2, 7, 8);
    c.beginPath(); c.ellipse(1.5, -4, 10.5, 12.5, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = hair;
    c.beginPath(); c.ellipse(-0.5, -8, 11.5, 10, -0.15, Math.PI * 0.92, Math.PI * 2.08); c.fill();
    const hs = o.hairStyle || (o.bun ? 'bun' : o.longHair ? 'long' : 'short');
    if (hs === 'bun') { c.beginPath(); c.arc(-10, -6, 6, 0, Math.PI * 2); c.fill(); }
    if (hs === 'long') { c.beginPath(); c.moveTo(-11, -10); c.quadraticCurveTo(-15, 8, -6, 16); c.lineTo(-2, 2); c.fill(); }
    if (o.hat) { c.fillStyle = col(shade(o.hat, 0.6)); c.fillRect(-14, -17, 30, 4); c.fillRect(-8, -27, 18, 11); }
    c.restore();
    c.restore();
  }
  gfx.figure = function (c, o) {
    const s = o.s || 1, f = o.facing || 1;
    const L = o.light || [-1, -0.3], len = Math.hypot(L[0], L[1]) || 1, lx = L[0] / len * f, ly = L[1] / len;
    c.save(); c.globalAlpha = o.alpha == null ? 1 : o.alpha;
    c.translate(o.x, o.y); c.scale(s * f, s);
    // contact shadow
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(4, 0, 26, 5, 0, 0, Math.PI * 2); c.fill();
    c.save(); c.translate(lx * 1.6, ly * 1.6); shape(c, o, o.rim || 'rgba(255,210,160,0.85)'); c.restore();
    shape(c, o, null);
    c.restore();
  };
})(window);
