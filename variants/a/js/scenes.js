// Scene helpers shared by chapters, and the title scene.
(function () {
  'use strict';
  const A = window.Audio2, W = 1280, H = 720, TAU = Math.PI * 2;

  G.seaScene = function (o) { const s = new Sea(o); s.isSea = true; G.scene = s; return s; };

  // spawn a timed list of boats; track who got home
  G.fleet = function (sea, list, o) {
    o = o || {};
    const tr = { total: list.length, home: 0, wrecked: 0, spawned: 0, boats: [], names: { home: [], wreck: [] } };
    G.spawn(function* () {
      let t = 0;
      const items = list.slice().sort((a, b) => a.t - b.t);
      for (const it of items) {
        while (t < it.t) { t += G.dt; yield null; }
        const b = sea.addBoat(Object.assign({ speed: 9, sight: 1, sail: it.sailCol || null }, o.boat || {}, it));
        b.onHome = () => { tr.home++; tr.names.home.push(b.name); if (o.onHome) o.onHome(b); };
        b.onWreck = () => { tr.wrecked++; tr.names.wreck.push(b.name); if (o.onWreck) o.onWreck(b); };
        tr.boats.push(b); tr.spawned++;
      }
    });
    tr.done = () => tr.spawned === tr.total && tr.home + tr.wrecked >= tr.total;
    tr.waiter = () => G.until(tr.done);
    return tr;
  };
  // a boat's flashing message as a caption: queue the flashes, show glyphs + meaning
  G.flashSay = function* (sea, boat, word, meaning, who) {
    const pat = L.WORDS[word] || word;
    const w = sea.flashWord(boat, pat);
    yield w;
    yield G.say(who || 'tobi', meaning, { glyph: L.glyphs(pat) + (L.WORDS[word] ? '   ' + word : '') });
  };

  // ---------- title ----------
  G.makeTitleScene = function () {
    const s = new Sea({ pal: 'night', moon: { x: 1010, y: 120, r: 22 }, weather: { cloud: 0.35, swell: 0.35, wind: 0.25 }, theta: -0.9 });
    s.isSea = true; s.alwaysOpen = true; s.rot = TAU / 9; s.keeper = true;
    s.addBoat({ route: 'east', s: 160, speed: 6, name: 'a', sail: [180, 150, 120] });
    s.addBoat({ route: 'west', s: 90, speed: 6, name: 'b' });
    const up = s.update.bind(s);
    s.update = function (dt) { up(dt); if (G.screen === 'title') G.fade = Math.max(0, G.fade - dt * 0.5); if (s.boats.length < 2) s.addBoat({ route: Math.random() < 0.5 ? 'east' : 'north', speed: 6, name: 'c' }); };
    return s;
  };
})();

// ---------- Mirror: daylight side view across the sound ----------
(function () {
  'use strict';
  const A = window.Audio2, W = 1280, H = 720, TAU = Math.PI * 2, HZ = 412;
  const rgb = (c, a) => 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a == null ? 1 : a) + ')';
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  function Mirror() {
    this.t = 0; this.sunT = 0; this.sunX = 640; this.sunY = 120; this.cover = 0; this.mf = 0; this.pf = 0; this.dim = 0;
    this.clouds = []; this.cloudRate = 1; let x = 640 - 900;
    for (let i = 0; i < 14; i++) { const w = 240 + Math.random() * 200; this.clouds.push({ x, w, y: 90 + Math.random() * 70, k: i % 4 }); x -= w + 360 + Math.random() * 420; }
    this.pip = { x: 1012, y: 352, jump: 0, tilt: 0, wave: 0 }; this.tobi = { x: 1150, y: 362 };
    this.gulls = []; for (let i = 0; i < 5; i++) this.gulls.push({ x: Math.random() * W, y: 120 + Math.random() * 200, v: 20 + Math.random() * 30, p: Math.random() * 6 });
    this.boats = [{ x: 600, y: HZ + 40, v: 9, s: 1 }, { x: 300, y: HZ + 12, v: -5, s: 0.6 }];
    this.launch = null; this.glyphPos = { x: 470, y: 330 }; this.slate = null;
    this.rngs = L.rng(9);
  }
  Mirror.prototype.sunOut = function () { return this.cover < 0.35 && this.sunT < 1; };
  Mirror.prototype.update = function (dt) {
    this.t += dt;
    this.sunX = 640 - 260 * this.sunT; this.sunY = 120 + 230 * Math.pow(this.sunT, 1.4);
    let cov = 0;
    for (const c of this.clouds) { c.x += 46 * this.cloudRate * dt; const d = Math.abs(c.x + c.w / 2 - this.sunX); cov = Math.max(cov, L.clamp(1 - (d - c.w * 0.28) / (c.w * 0.22), 0, 1)); }
    const last = this.clouds[this.clouds.length - 1]; if (this.clouds[0].x > W + 200) { const c = this.clouds.shift(); c.x = last.x - c.w - (300 + Math.random() * 400) / this.cloudRate; c.w = (240 + Math.random() * 200) * (0.8 + 0.4 * this.cloudRate); this.clouds.push(c); }
    this.cover = L.smooth(this.cover, cov, 8, dt);
    this.dim = L.smooth(this.dim, this.sunOut() ? 0 : 1, 3, dt);
    this.mf = L.smooth(this.mf, G.input.down && this.sunOut() && G.ctrl && G.ctrl.mirror ? 1 : 0, 26, dt);
    this.pf = L.smooth(this.pf, this.pipOn ? 1 : 0, 30, dt);
    this.pip.jump = Math.max(0, this.pip.jump - dt * 2.2);
    for (const g of this.gulls) { g.x += g.v * dt; if (g.x > W + 40) { g.x = -40; g.y = 100 + Math.random() * 220; } }
    for (const b of this.boats) { b.x += b.v * dt; if (b.x > 900) b.x = 380; if (b.x < 320) b.x = 860; }
    if (this.launch) { const l = this.launch; l.x += (l.tx - l.x) * (1 - Math.exp(-dt * 0.5)); }
    if (Math.random() < dt * 0.08) A.gull((Math.random() - 0.5));
  };
  Mirror.prototype.draw = function (c) {
    const t = this.t, s = this.sunT, dim = this.dim * 0.28;
    const skyT = mix([86, 140, 204], [60, 60, 110], s), skyM = mix([160, 198, 232], [210, 130, 120], s), skyH = mix([226, 234, 238], [255, 190, 140], s);
    const g = c.createLinearGradient(0, 0, 0, HZ); g.addColorStop(0, rgb(skyT)); g.addColorStop(0.6, rgb(skyM)); g.addColorStop(1, rgb(skyH));
    c.fillStyle = g; c.fillRect(0, 0, W, HZ);
    // sun
    G.glow(c, this.sunX, this.sunY, 300, 'rgba(255,240,200,1)', 0.7 * (1 - this.cover * 0.8));
    c.fillStyle = rgb(mix([255, 252, 240], [255, 200, 140], s), 1 - this.cover * 0.6); c.beginPath(); c.arc(this.sunX, this.sunY, 30, 0, TAU); c.fill();
    // clouds (lit edges when over the sun)
    for (const cl of this.clouds) {
      if (cl.x > W + 50 || cl.x + cl.w < -50) continue;
      const spr = Sea.CLOUDS[cl.k]; c.globalAlpha = 1;
      for (let i = 0; i < 3; i++) c.drawImage(spr, cl.x + i * 8, cl.y - cl.w * 0.18 + i * 4, cl.w, cl.w * 0.36);
      c.drawImage(spr, cl.x + cl.w * 0.15, cl.y - cl.w * 0.26, cl.w * 0.7, cl.w * 0.3);
      c.globalAlpha = 0.35; c.filter && 0; c.drawImage(spr, cl.x + 10, cl.y - cl.w * 0.02, cl.w * 0.95, cl.w * 0.2);
    }
    c.globalAlpha = 1;
    // far hills
    c.fillStyle = rgb(mix([120, 140, 160], skyH, 0.4)); c.beginPath(); c.moveTo(360, HZ); for (let x = 360; x <= 820; x += 20) c.lineTo(x, HZ - 10 - 14 * Math.sin((x - 360) / 460 * Math.PI) - 3 * Math.sin(x * 0.05)); c.lineTo(820, HZ); c.fill();
    // sea
    const sg = c.createLinearGradient(0, HZ, 0, H); sg.addColorStop(0, rgb(mix([120, 160, 190], skyH, 0.3 + s * 0.3))); sg.addColorStop(1, rgb(mix([24, 66, 100], [30, 30, 60], s)));
    c.fillStyle = sg; c.fillRect(0, HZ, W, H - HZ);
    c.strokeStyle = 'rgba(255,250,235,0.6)'; c.lineWidth = 1.5; c.beginPath();
    for (let y = HZ + 4; y < H; y += 7) { const v = (y - HZ) / (H - HZ); const sig = 30 + v * 200; for (let k = 0; k < 18; k++) { const h = Math.sin(y * 12.9898 + k * 78.233) * 43758.5453, fr = h - Math.floor(h); const x = (fr * 1.6 - 0.3) * W + Math.sin(t * 0.5 + k) * 8; const a = Math.exp(-((x - this.sunX) ** 2) / (2 * sig * sig)) * (1 - this.cover); if (a * Math.max(0, Math.sin(t * 2 + k + y)) > 0.25) { c.moveTo(x - 6 - v * 10, y); c.lineTo(x + 6 + v * 10, y); } } }
    c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 1; c.beginPath(); for (let y = HZ + 8; y < H; y += 11) { for (let x = (y * 37) % 90; x < W; x += 90 + (y % 40)) { const o = Math.sin(t + x * 0.01 + y) * 6; c.moveTo(x + o, y); c.lineTo(x + o + 14 + (y - HZ) * 0.05, y); } } c.stroke();
    // boats in the sound
    for (const b of this.boats) { c.save(); c.translate(b.x, b.y + Math.sin(t * 1.3 + b.x) * 1.5); c.scale(b.s * (b.v > 0 ? 1 : -1), b.s); c.fillStyle = '#3a3a40'; c.beginPath(); c.moveTo(-16, 0); c.lineTo(18, -2); c.lineTo(12, 5); c.lineTo(-12, 5); c.fill(); c.fillStyle = '#d8d0c0'; c.beginPath(); c.moveTo(2, -26); c.lineTo(2, -2); c.lineTo(16, -2); c.fill(); c.restore(); }
    if (this.launch) { const l = this.launch; c.save(); c.translate(l.x, HZ + 150 + Math.sin(t * 1.4) * 2); c.scale(-1.4, 1.4); c.fillStyle = '#3d4a3d'; c.beginPath(); c.moveTo(-22, 0); c.lineTo(24, -3); c.lineTo(17, 7); c.lineTo(-17, 7); c.fill(); c.fillStyle = '#d6cdb2'; c.fillRect(-12, -12, 14, 10); c.restore(); }
    // headland (right)
    const hg = c.createLinearGradient(0, 330, 0, H); hg.addColorStop(0, '#6f7f5a'); hg.addColorStop(0.08, '#5a5446'); hg.addColorStop(1, '#2d2a28');
    c.fillStyle = hg; c.beginPath(); c.moveTo(760, H); c.lineTo(790, 520); c.lineTo(820, 440); c.lineTo(860, 380); c.lineTo(900, 364); for (let x = 900; x <= W; x += 20) c.lineTo(x, 360 - Math.sin(x * 0.012) * 6); c.lineTo(W, H); c.fill();
    c.strokeStyle = 'rgba(30,26,24,0.35)'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < 9; i++) { const y = 400 + i * 34; c.moveTo(800 + i * 3, y); for (let x = 820; x < W; x += 40) c.lineTo(x, y + Math.sin(x * 0.03 + i) * 4 + (x - 820) * 0.02); } c.stroke();
    c.strokeStyle = 'rgba(240,248,255,' + (0.5 + 0.3 * Math.sin(t * 1.5)) + ')'; c.lineWidth = 3; c.beginPath(); c.moveTo(770, 690); c.quadraticCurveTo(780, 600, 800, 500); c.stroke();
    c.fillStyle = '#7d8f60'; c.beginPath(); c.moveTo(858, 381); c.lineTo(900, 362); for (let x = 900; x <= W; x += 20) c.lineTo(x, 358 - Math.sin(x * 0.012) * 6); c.lineTo(W, 372); c.lineTo(900, 374); c.fill();
    // cottages
    [[1080, 1], [1190, 0.9], [1236, 1.1]].forEach(([x, k]) => { c.fillStyle = '#e8e2d4'; c.fillRect(x, 330 - 26 * k, 46 * k, 28 * k); c.fillStyle = '#5b3a32'; c.beginPath(); c.moveTo(x - 4, 330 - 26 * k); c.lineTo(x + 23 * k, 330 - 44 * k); c.lineTo(x + 50 * k, 330 - 26 * k); c.fill(); c.fillStyle = '#3a4048'; c.fillRect(x + 8 * k, 330 - 18 * k, 8 * k, 8 * k); });
    this.drawTobi(c); this.drawPip(c);
    // lighthouse (left), close
    this.drawTower(c);
    // light rays
    const mx = 292, my = 268;
    if (this.mf > 0.02) { this.ray(c, mx, my, this.pip.x - 10, this.pip.y - 28, this.mf); G.glow(c, mx, my, 50 + 60 * this.mf, 'rgba(255,250,230,1)', this.mf); this.star(c, mx, my, this.mf); }
    if (this.pf > 0.02) { G.glow(c, this.pip.x - 10, this.pip.y - 28, 40 + 60 * this.pf, 'rgba(255,250,230,1)', this.pf); this.star(c, this.pip.x - 10, this.pip.y - 28, this.pf); }
    // gulls
    c.strokeStyle = 'rgba(40,40,50,0.7)'; c.lineWidth = 1.6; for (const gu of this.gulls) { const f = Math.sin(t * 6 + gu.p) * 4; c.beginPath(); c.moveTo(gu.x - 7, gu.y - f); c.quadraticCurveTo(gu.x - 3, gu.y - 4, gu.x, gu.y); c.quadraticCurveTo(gu.x + 3, gu.y - 4, gu.x + 7, gu.y - f); c.stroke(); }
    // cloud shadow
    if (dim > 0.01) { c.fillStyle = 'rgba(30,40,60,' + dim + ')'; c.fillRect(0, 0, W, H); }
    if (s > 0.6) { c.fillStyle = 'rgba(40,20,40,' + (s - 0.6) * 0.8 + ')'; c.fillRect(0, 0, W, H); }
    if (this.slate) this.drawSlate(c);
  };
  Mirror.prototype.ray = function (c, x1, y1, x2, y2, k) {
    c.save(); c.globalCompositeOperation = 'lighter';
    const g = c.createLinearGradient(x1, y1, x2, y2); g.addColorStop(0, 'rgba(255,248,225,' + 0.5 * k + ')'); g.addColorStop(1, 'rgba(255,248,225,' + 0.12 * k + ')');
    c.fillStyle = g; c.beginPath(); c.moveTo(x1, y1 - 3); c.lineTo(x2, y2 - 14); c.lineTo(x2, y2 + 14); c.lineTo(x1, y1 + 3); c.fill(); c.restore();
  };
  Mirror.prototype.star = function (c, x, y, k) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,250,235,' + 0.7 * k + ')'; c.lineWidth = 2;
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4 + this.t * 0.6, r = 30 + 40 * k; c.beginPath(); c.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.stroke(); }
    c.restore();
  };
  Mirror.prototype.drawTower = function (c) {
    const x = 150, top = 300;
    const g = c.createLinearGradient(x - 80, 0, x + 80, 0); g.addColorStop(0, '#9a9690'); g.addColorStop(0.5, '#f2eee6'); g.addColorStop(1, '#b8b4ac');
    c.fillStyle = g; c.beginPath(); c.moveTo(x - 62, top + 20); c.lineTo(x + 62, top + 20); c.lineTo(x + 96, H + 10); c.lineTo(x - 96, H + 10); c.fill();
    c.fillStyle = '#b6382c'; c.beginPath(); c.moveTo(x - 70, top + 120); c.lineTo(x + 70, top + 120); c.lineTo(x + 78, top + 190); c.lineTo(x - 78, top + 190); c.fill();
    c.fillStyle = '#2c2c30'; c.fillRect(x - 96, top + 8, 192, 14);
    c.strokeStyle = '#2c2c30'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 96, top - 30); c.lineTo(x + 96, top - 30); for (let i = -96; i <= 96; i += 16) { c.moveTo(x + i, top - 30); c.lineTo(x + i, top + 8); } c.stroke();
    const lg = c.createLinearGradient(0, top - 110, 0, top); lg.addColorStop(0, 'rgba(200,220,235,0.9)'); lg.addColorStop(1, 'rgba(150,170,190,0.9)');
    c.fillStyle = lg; c.fillRect(x - 48, top - 112, 96, 112);
    c.strokeStyle = '#2a2a2e'; c.lineWidth = 3; c.beginPath(); for (let i = -48; i <= 48; i += 24) { c.moveTo(x + i, top - 112); c.lineTo(x + i, top); } c.moveTo(x - 48, top - 56); c.lineTo(x + 48, top - 56); c.stroke();
    c.fillStyle = 'rgba(255,240,200,0.5)'; c.beginPath(); c.ellipse(x, top - 58, 22, 34, 0, 0, TAU); c.fill();
    c.fillStyle = '#3a3230'; c.beginPath(); c.moveTo(x - 56, top - 112); c.quadraticCurveTo(x, top - 190, x + 56, top - 112); c.fill(); c.fillRect(x - 60, top - 118, 120, 8); c.beginPath(); c.arc(x, top - 160, 7, 0, TAU); c.fill();
    // Maren with the signal mirror on its stand
    const mx = 262, my = top - 2, lean = G.input.down ? 1 : 0;
    c.fillStyle = '#2a2630';
    c.beginPath(); c.moveTo(mx - 11, my); c.lineTo(mx - 9, my - 40); c.quadraticCurveTo(mx, my - 47, mx + 9, my - 40); c.lineTo(mx + 11, my); c.fill();
    c.beginPath(); c.arc(mx, my - 52, 8.5, 0, TAU); c.fill();
    c.fillStyle = '#6b4a38'; c.beginPath(); c.arc(mx - 2, my - 55, 9, Math.PI, TAU); c.fill();
    c.strokeStyle = '#2a2630'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(mx + 6, my - 36); c.lineTo(mx + 22, my - 30 - lean * 6); c.stroke();
    c.strokeStyle = '#4a4440'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(mx + 30, my); c.lineTo(mx + 30, my - 26); c.moveTo(mx + 22, my); c.lineTo(mx + 30, my - 14); c.moveTo(mx + 38, my); c.lineTo(mx + 30, my - 14); c.stroke();
    c.save(); c.translate(mx + 30, my - 32); c.rotate(-0.5 - lean * 0.25); c.fillStyle = '#8a7a60'; c.fillRect(-10, -12, 20, 24); c.fillStyle = this.mf > 0.1 ? '#fffbe8' : '#bcd0dc'; c.fillRect(-7, -9, 14, 18); c.restore();
  };
  Mirror.prototype.drawPip = function (c) {
    const p = this.pip, j = Math.sin(Math.min(1, p.jump) * Math.PI) * 16, x = p.x, y = p.y - j;
    c.save(); c.translate(x, y); c.rotate(p.tilt);
    c.fillStyle = '#b8322a'; c.beginPath(); c.moveTo(-8, 0); c.lineTo(-6, -24); c.quadraticCurveTo(0, -28, 6, -24); c.lineTo(8, 0); c.fill();
    c.fillStyle = '#2a2224'; c.fillRect(-5, 0, 3.5, 8); c.fillRect(1.5, 0, 3.5, 8);
    c.fillStyle = '#f0d0b0'; c.beginPath(); c.arc(0, -32, 6.5, 0, TAU); c.fill();
    c.fillStyle = '#5a3a22'; c.beginPath(); c.arc(0, -34, 7, Math.PI * 0.9, TAU * 1.05); c.fill(); c.fillRect(4, -34, 4, 12);
    c.strokeStyle = '#b8322a'; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-4, -20); c.lineTo(-11, -27 - (this.pf > 0.1 ? 4 : 0)); c.stroke();
    c.fillStyle = this.pf > 0.1 ? '#fffbe8' : '#c8d8e0'; c.fillRect(-15, -33, 7, 7);
    c.restore();
  };
  Mirror.prototype.drawTobi = function (c) {
    if (this.noTobi) return;
    const x = this.tobi.x, y = this.tobi.y;
    c.fillStyle = '#2e3a44'; c.beginPath(); c.moveTo(x - 10, y); c.lineTo(x - 9, y - 34); c.quadraticCurveTo(x, y - 40, x + 9, y - 34); c.lineTo(x + 10, y); c.fill();
    c.fillStyle = '#e4c4a4'; c.beginPath(); c.arc(x, y - 44, 7.5, 0, TAU); c.fill();
    c.fillStyle = '#3a2a1e'; c.beginPath(); c.arc(x, y - 47, 7.5, Math.PI, TAU); c.fill();
    if (G.st.flags.tobiHurt) { c.strokeStyle = '#eee'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 8, y - 32); c.lineTo(x + 8, y - 20); c.stroke(); }
  };
  Mirror.prototype.drawSlate = function (c) {
    const s = this.slate, x = 960, y = 150, a = Math.min(1, s.a);
    c.save(); c.globalAlpha = a;
    c.fillStyle = '#6a4a2a'; G.rr(c, x - 6, y - 6, 252, 102, 8); c.fill();
    c.fillStyle = '#2c3430'; G.rr(c, x, y, 240, 90, 5); c.fill();
    c.fillStyle = '#e8e8e0'; c.font = '20px "Comic Sans MS", "Chalkboard SE", ' + G.FONT; c.textAlign = 'center';
    G.wrap(c, s.text, 220, c.font).forEach((l, i) => c.fillText(l, x + 120, y + 32 + i * 26));
    c.font = 'italic 13px ' + G.FONT; c.fillStyle = 'rgba(240,230,210,0.8)'; c.fillText('Pip’s slate, through the telescope', x + 120, y + 116);
    c.restore();
  };
  window.MirrorScene = Mirror;
})();

// ---------- the lantern room, inside, at night ----------
(function () {
  'use strict';
  const W = 1280, H = 720, TAU = Math.PI * 2;
  function Room() {
    this.t = 0; this.glow = 0.5; this.gap = 1; this.tTurn = 0; this.tShake = 0; this.tStand = 0; this.tobi = true; this.mLean = 0; this.tLean = 0;
    this.snow = []; for (let i = 0; i < 120; i++) this.snow.push({ x: Math.random() * W, y: Math.random() * 400, v: 15 + Math.random() * 30, r: 1 + Math.random() * 2 });
    this.stars = []; for (let i = 0; i < 90; i++) this.stars.push({ x: Math.random() * W, y: Math.random() * 300, p: Math.random() * 6 });
    this.glyphPos = { x: W / 2, y: 250 };
  }
  Room.prototype.update = function (dt) { this.t += dt; for (const s of this.snow) { s.y += s.v * dt; s.x -= 8 * dt; if (s.y > 430) { s.y = -5; s.x = Math.random() * W; } if (s.x < 0) s.x = W; } };
  Room.prototype.draw = function (c) {
    const t = this.t, gl = this.glow;
    // outside through the glass
    const g = c.createLinearGradient(0, 0, 0, 430); g.addColorStop(0, '#05070f'); g.addColorStop(1, '#1a2238');
    c.fillStyle = g; c.fillRect(0, 0, W, 430);
    c.fillStyle = '#fff'; for (const s of this.stars) { c.globalAlpha = 0.3 + 0.3 * Math.sin(t + s.p); c.fillRect(s.x, s.y, 1.3, 1.3); } c.globalAlpha = 1;
    c.fillStyle = '#0c1018'; c.beginPath(); c.moveTo(0, 380); for (let x = 0; x <= W; x += 40) c.lineTo(x, 372 - 14 * Math.sin(x * 0.006) - 6 * Math.sin(x * 0.03)); c.lineTo(W, 430); c.lineTo(0, 430); c.fill();
    for (let i = 0; i < 16; i++) { const x = 200 + i * 47 % 700, a = 0.5 + 0.3 * Math.sin(t * 0.8 + i); c.fillStyle = 'rgba(255,190,110,' + a + ')'; c.fillRect(x, 366 - (i % 3) * 5, 2, 2); }
    c.fillStyle = 'rgba(235,240,255,0.75)'; for (const s of this.snow) c.fillRect(s.x, s.y, s.r, s.r);
    // glass mullions
    c.strokeStyle = '#141418'; c.lineWidth = 10; c.beginPath(); for (let x = 0; x <= W; x += 213) { c.moveTo(x, 0); c.lineTo(x, 430); } c.moveTo(0, 215); c.lineTo(W, 215); c.stroke();
    // warm light washing the room
    G.glow(c, W / 2, 330, 700, 'rgba(255,190,110,1)', 0.28 + 0.4 * gl);
    // floor + wall
    const fg = c.createLinearGradient(0, 430, 0, H); fg.addColorStop(0, '#2a2018'); fg.addColorStop(1, '#0c0907');
    c.fillStyle = fg; c.fillRect(0, 430, W, H - 430);
    c.strokeStyle = 'rgba(0,0,0,0.22)'; c.lineWidth = 1.5; c.beginPath(); for (let x = -400; x < W + 400; x += 36) { c.moveTo(W / 2 + (x - W / 2) * 0.4, 430); c.lineTo(x, H); } for (let y = 450; y < H; y += 26 + (y - 430) * 0.12) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke();
    // the lens
    const lx = W / 2, ly = 300;
    c.save();
    const lg = c.createLinearGradient(lx - 110, 0, lx + 110, 0); lg.addColorStop(0, 'rgba(120,90,50,0.6)'); lg.addColorStop(0.5, 'rgba(255,220,160,' + (0.5 + 0.4 * gl) + ')'); lg.addColorStop(1, 'rgba(120,90,50,0.6)');
    c.fillStyle = lg; c.beginPath(); c.ellipse(lx, ly, 104, 150, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,245,220,0.35)'; c.lineWidth = 2; for (let i = -6; i <= 6; i++) { const y = ly + i * 21, w = 104 * Math.sqrt(Math.max(0, 1 - (i * 21 / 150) ** 2)); c.beginPath(); c.moveTo(lx - w, y); c.quadraticCurveTo(lx, y + 8, lx + w, y); c.stroke(); }
    c.strokeStyle = '#3a2a1a'; c.lineWidth = 6; c.beginPath(); c.moveTo(lx - 70, ly + 150); c.lineTo(lx - 50, 470); c.moveTo(lx + 70, ly + 150); c.lineTo(lx + 50, 470); c.stroke();
    c.fillStyle = '#2a1c12'; c.fillRect(lx - 90, 462, 180, 24);
    c.restore();
    G.glow(c, lx, ly, 120 + 120 * gl, 'rgba(255,236,190,1)', 0.5 + 0.5 * gl);
    G.glow(c, lx, ly, 40, 'rgba(255,255,240,1)', 0.8);
    // figures on the bench either side
    const gap = 150 + 120 * this.gap;
    c.fillStyle = '#1a120c'; c.fillRect(lx - gap - 50, 596, 110, 12); c.fillRect(lx + gap - 60, 596, 110, 12);
    this.figure(c, lx - gap, 600, '#1e1b22', '#4a3226', 1, this.mLean, 0, 0, 'm');
    if (this.tobi) this.figure(c, lx + gap, 600 - this.tStand * 40, '#1a2028', '#2c3a48', -1, this.tLean, this.tTurn, this.tShake, 't');
  };
  // seated figure facing the lens (dir 1 = faces right); dark silhouette, rim-lit by the lens
  Room.prototype.figure = function (c, x, y, body, hair, dir, lean, turn, shake, who) {
    const sx = shake ? Math.sin(this.t * 40) * shake * 2 : 0, rim = 'rgba(255,200,130,' + (0.45 + 0.3 * this.glow) + ')';
    c.save(); c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(x + dir * 14, y + 50, 64, 8, 0, 0, TAU); c.fill(); c.restore();
    c.save(); c.translate(x + sx, y); c.scale(dir * (1 - turn * 0.25), 1);
    c.fillStyle = body; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-16, -6); c.lineTo(36, -10); c.lineTo(42, 4); c.lineTo(-14, 10); c.fill(); // thigh
    c.fillRect(31, -4, 11, 48); c.beginPath(); c.ellipse(42, 46, 12, 4.5, 0, 0, TAU); c.fill(); // shin + boot
    c.rotate(0.14 * lean - 0.08 * turn);
    c.beginPath(); c.moveTo(-22, 6); c.quadraticCurveTo(-28, -40, -17, -72); c.quadraticCurveTo(0, -88, 17, -75); c.quadraticCurveTo(25, -40, 22, 6); c.closePath(); c.fill(); // coat
    c.strokeStyle = body; c.lineWidth = 12; c.beginPath(); c.moveTo(10, -66); c.quadraticCurveTo(22, -34, 36 - lean * 4, -12); c.stroke(); // arm to knee
    if (who === 'm') { c.fillStyle = '#7a2a24'; c.beginPath(); c.ellipse(4, -80, 15, 6, 0.1, 0, TAU); c.fill(); } // her scarf, the tower's red
    const hx = 6 - turn * 7, hy = -97;
    c.fillStyle = body; c.beginPath(); c.arc(hx, hy, 15, 0, TAU); c.fill();
    c.fillStyle = hair;
    if (who === 'm') { c.beginPath(); c.arc(hx - 2, hy - 3, 15.5, Math.PI * 0.8, TAU * 1.0); c.fill(); c.beginPath(); c.arc(hx - 15, hy - 4, 7.5, 0, TAU); c.fill(); }
    else { c.beginPath(); c.ellipse(hx - 1, hy - 7, 17, 11, 0, Math.PI, TAU); c.fill(); c.fillRect(hx - 18, hy - 9, 34, 5); }
    c.strokeStyle = rim; c.lineWidth = 2.5;
    c.beginPath(); c.arc(hx, hy, 15, -1.0, 1.0); c.stroke();
    c.beginPath(); c.moveTo(17, -74); c.quadraticCurveTo(25, -40, 22, 4); c.stroke();
    c.beginPath(); c.moveTo(16, -62); c.quadraticCurveTo(27, -36, 41 - lean * 4, -14); c.stroke();
    c.beginPath(); c.moveTo(36, -9); c.lineTo(42, 4); c.lineTo(42, 44); c.stroke();
    c.restore();
  };
  window.RoomScene = Room;
})();
