// The bay at Harrow Rock: perspective sea, sky, weather, the beam, boats, rocks.
(function () {
  'use strict';
  const W = 1280, H = 720, A = window.Audio2;
  const HZ = 250, F = 420, D = 50, HC = 60.7, LH = 26; // horizon y, focal, cam distance, cam height, lantern height
  const TAU = Math.PI * 2;
  const rgb = (c, a) => 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a == null ? 1 : a) + ')';
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  const PAL = {
    night: { skyTop: [6, 10, 26], skyMid: [16, 26, 50], skyHor: [44, 60, 90], seaFar: [30, 44, 68], seaNear: [5, 9, 18], land: [9, 13, 22], wave: [150, 178, 215], amb: 0.25, stars: 1, moon: 1, lights: 1 },
    dusk: { skyTop: [24, 30, 66], skyMid: [110, 74, 108], skyHor: [236, 146, 104], seaFar: [104, 84, 104], seaNear: [16, 18, 36], land: [26, 22, 38], wave: [250, 196, 164], amb: 0.5, stars: 0.25, moon: 0.6, lights: 0.8 },
    dawn: { skyTop: [44, 66, 116], skyMid: [168, 140, 160], skyHor: [255, 204, 164], seaFar: [140, 140, 162], seaNear: [28, 38, 60], land: [46, 48, 68], wave: [255, 232, 204], amb: 0.75, stars: 0, moon: 0.2, lights: 0.2 },
    day: { skyTop: [70, 130, 200], skyMid: [140, 188, 228], skyHor: [214, 230, 240], seaFar: [104, 154, 186], seaNear: [24, 70, 104], land: [72, 92, 84], wave: [255, 255, 255], amb: 1, stars: 0, moon: 0, lights: 0 },
    storm: { skyTop: [8, 10, 14], skyMid: [20, 24, 30], skyHor: [38, 44, 52], seaFar: [26, 32, 38], seaNear: [5, 7, 10], land: [7, 9, 11], wave: [165, 176, 188], amb: 0.18, stars: 0, moon: 0, lights: 0.6 },
    fog: { skyTop: [44, 50, 58], skyMid: [70, 76, 84], skyHor: [96, 100, 106], seaFar: [84, 90, 96], seaNear: [26, 32, 38], land: [70, 74, 80], wave: [160, 168, 176], amb: 0.35, stars: 0, moon: 0, lights: 0.3 },
    winter: { skyTop: [26, 36, 74], skyMid: [120, 108, 146], skyHor: [246, 182, 150], seaFar: [180, 186, 210], seaNear: [86, 96, 130], land: [36, 36, 58], wave: [255, 236, 220], amb: 0.55, stars: 0.4, moon: 0.7, lights: 1 },
    winternight: { skyTop: [6, 10, 28], skyMid: [20, 28, 58], skyHor: [60, 70, 110], seaFar: [70, 84, 116], seaNear: [24, 30, 50], land: [12, 14, 26], wave: [190, 210, 240], amb: 0.3, stars: 1, moon: 1, lights: 1 },
  };
  const PKEYS = ['skyTop', 'skyMid', 'skyHor', 'seaFar', 'seaNear', 'land', 'wave'];
  const NKEYS = ['amb', 'stars', 'moon', 'lights'];
  function lerpPal(a, b, t) { const o = {}; PKEYS.forEach(k => (o[k] = mix(a[k], b[k], t))); NKEYS.forEach(k => (o[k] = a[k] + (b[k] - a[k]) * t)); return o; }

  // The bay's geography never changes: players learn it.
  const ROCKS = [
    // the Teeth (east of the light)
    { x: 58, z: 74, r: 6, h: 5 }, { x: 72, z: 88, r: 5, h: 4 }, { x: 84, z: 68, r: 7, h: 6 }, { x: 98, z: 94, r: 5, h: 3.5 }, { x: 76, z: 104, r: 4, h: 3 }, { x: 108, z: 78, r: 5, h: 4.5 },
    // the Shags (west)
    { x: -74, z: 132, r: 6, h: 5 }, { x: -94, z: 146, r: 5, h: 4 }, { x: -118, z: 136, r: 6, h: 5.5 }, { x: -58, z: 122, r: 4, h: 3 },
  ];
  ROCKS.forEach((r, i) => { r.id = i; r.group = r.x > 0 ? 'Teeth' : 'Shags'; const rnd = L.rng(i * 77 + 5); r.pts = []; for (let k = 0; k <= 8; k++) r.pts.push([k / 8, 0.35 + rnd() * 0.65]); r.lit = 0; });
  // routes (world x,z); boats drift toward the nearest rock in the dark
  const ROUTES = {
    east: [[230, 430], [140, 172], [40, 122], [-50, 96], [-150, 92], [-270, 96]],
    north: [[10, 470], [24, 210], [28, 132], [-50, 96], [-150, 92], [-270, 96]],
    west: [[-250, 420], [-150, 236], [-30, 176], [12, 130], [-50, 96], [-150, 92], [-270, 96]],
    out: [[-360, 100], [-150, 96], [-40, 104], [36, 140], [150, 230], [300, 470]],
  };

  function Sea(o) {
    o = o || {};
    this.t = 0; this.pal = lerpPal(PAL[o.pal || 'night'], PAL[o.pal || 'night'], 0); this.palTo = null;
    this.weather = Object.assign({ rain: 0, wind: 0.2, fog: 0, storm: 0, snow: 0, swell: 0.3, cloud: 0.25 }, o.weather || {});
    this.wTarget = Object.assign({}, this.weather);
    this.moon = Object.assign({ x: 980, y: 110, r: 26 }, o.moon || {});
    this.sun = o.sun || null;
    this.theta = o.theta || -0.6; this.rot = o.rot != null ? o.rot : TAU / 8; this.beamW = 0.085; this.range = 330; this.power = 1;
    this.open = false; this.shut = 0; this.lampOn = o.lampOn !== false; this.beamMode = o.beamMode || 'auto';
    this.boats = []; this.rocks = ROCKS; this.parts = []; this.rings = []; this.extra = [];
    this.sightTime = 11; this.driftRate = 3.2; this.memory = o.memory || 0;
    this.lightning = 0; this.bolt = null; this.nextBolt = 6; this.surfT = 3;
    this.showTower = o.showTower !== false; this.keeper = o.keeper !== false; this.lean = 0;
    this.rain = []; this.snow = [];
    for (let i = 0; i < 520; i++) this.rain.push({ x: Math.random() * W, y: Math.random() * H, l: 10 + Math.random() * 18, v: 900 + Math.random() * 500 });
    for (let i = 0; i < 260; i++) this.snow.push({ x: Math.random() * W, y: Math.random() * H, r: 0.8 + Math.random() * 2.2, v: 30 + Math.random() * 50, p: Math.random() * 6 });
    const rs = L.rng(o.seed || 7);
    this.stars = []; for (let i = 0; i < 260; i++) this.stars.push({ x: rs() * W, y: rs() * (HZ - 10), s: rs() < 0.1 ? 1.8 : 0.6 + rs() * 0.9, p: rs() * 6 });
    this.clouds = []; for (let i = 0; i < 9; i++) this.clouds.push({ x: rs() * 1700 - 200, y: 20 + rs() * 170, s: 0.6 + rs() * 1.1, k: (rs() * CLOUDS.length) | 0, v: 0.5 + rs() });
    this.landSeed = o.landSeed || 3; this.landward = !!o.landward;
    this.buildLand();
    this.surface = o.surface || 'sea';
    this.eyes = 1; // night vision (ch8)
  }
  Sea.prototype.proj = function (x, y, z) {
    const d = z + D; if (d < 2) return null;
    const s = F / d; return { x: 640 + x * s + this.camX * (1 - Math.min(1, 40 / d)), y: HZ + (HC - y) * s + this.camY, s };
  };
  Sea.prototype.camX = 0; Sea.prototype.camY = 0;
  Sea.prototype.setPal = function (name, secs) { this.palFrom = this.pal; this.palTo = PAL[name]; this.palT = 0; this.palDur = secs || 0.001; this.palName = name; };
  Sea.prototype.setWeather = function (w) { Object.assign(this.wTarget, w); };
  Sea.prototype.lantern = function () { return { x: 640 + this.camX * 0.2, y: 541 + this.camY }; };

  // ---------- the beam ----------
  Sea.prototype.beamOnPoint = function (x, z, extra) {
    if (!this.lampOn || this.shut < 0.35) return 0;
    const dist = Math.hypot(x, z); if (dist > this.range) return 0;
    const a = Math.abs(L.angDiff(Math.atan2(x, z), this.theta));
    const w = this.beamW * 1.35 + (extra || 0) / Math.max(dist, 1);
    return a < w ? 1 : 0;
  };
  Sea.prototype.beamOnBoat = function (b) { return this.beamOnPoint(b.x, b.z, 4 * b.size); };

  // ---------- boats ----------
  Sea.prototype.addBoat = function (o) {
    const b = Object.assign({
      name: 'boat', kind: 'fleet', route: null, path: null, s: 0, speed: 8, off: 0, hz: 1, sight: 1, state: 'sail', size: 1,
      x: 0, z: 100, dirx: -1, lit: 0, litAcc: 0, thanksT: 0, danger: 0, bellT: Math.random() * 2, lamp: 0.8, lampCol: 'rgba(255,200,120,1)',
      trail: [], trailT: 0, phase: Math.random() * 6, flashQ: [], flashOn: false, flashT: 0, wreckT: 0, alpha: 0, hidden: false, label: null,
      hull: [24, 22, 26], cabin: [140, 46, 40], sail: null, crew: 1, litCount: 0, homeT: 0, steer: 0,
    }, o);
    if (b.route) b.path = ROUTES[b.route].map(p => [p[0] + (o.dx || 0), p[1] + (o.dz || 0)]);
    if (b.path) { b.segs = []; b.len = 0; for (let i = 1; i < b.path.length; i++) { const l = Math.hypot(b.path[i][0] - b.path[i - 1][0], b.path[i][1] - b.path[i - 1][1]); b.segs.push(l); b.len += l; } this.placeBoat(b); }
    this.boats.push(b); return b;
  };
  Sea.prototype.placeBoat = function (b) {
    let s = Math.max(0, Math.min(b.s, b.len - 0.01)), i = 0;
    while (i < b.segs.length - 1 && s > b.segs[i]) { s -= b.segs[i]; i++; }
    const p0 = b.path[i], p1 = b.path[i + 1], t = s / b.segs[i];
    const tx = (p1[0] - p0[0]) / b.segs[i], tz = (p1[1] - p0[1]) / b.segs[i];
    b.tx = tx; b.tz = tz;
    b.x = p0[0] + (p1[0] - p0[0]) * t + tz * b.off; b.z = p0[1] + (p1[1] - p0[1]) * t - tx * b.off;
  };
  Sea.prototype.nearestRock = function (x, z) {
    let best = null, bd = 1e9; for (const r of this.rocks) { const d = Math.hypot(r.x - x, r.z - z) - r.r; if (d < bd) { bd = d; best = r; } } return { r: best, d: bd };
  };
  Sea.prototype.flashWord = function (b, pattern, opts) { // queue a morse word on a boat's lamp
    const unit = (opts && opts.unit) || 0.28;
    pattern.split('').forEach((ch, i) => { b.flashQ.push({ on: true, d: ch === '.' ? unit : unit * 3 }); b.flashQ.push({ on: false, d: unit * 1.3 }); });
    b.flashQ.push({ on: false, d: unit * 2 });
    return { update: () => b.flashQ.length === 0 };
  };
  Sea.prototype.updateBoat = function (b, dt) {
    b.alpha = Math.min(1, b.alpha + dt * 0.8);
    const lit = this.beamOnBoat(b) && !b.hidden;
    b.lit = L.smooth(b.lit, lit ? 1 : 0, 14, dt);
    if (lit) { b.litAcc += dt; if (b.sight < 0.72 && b.thanksT <= 0 && b.state === 'sail') { b.thanksT = 1.6; A.chime(b.litCount++, (b.x / 200), 0.06); if (this.onThanks) this.onThanks(b); } }
    if (b.thanksT > 0) b.thanksT -= dt;
    // incoming flash queue
    if (b.flashQ.length) { const f = b.flashQ[0]; if (b.flashT === 0 && f.on) A.flashTone(f.d, b.x / 200); b.flashOn = f.on; b.flashT += dt; if (b.flashT >= f.d) { b.flashQ.shift(); b.flashT = 0; } } else b.flashOn = false;
    if (b.state === 'sail' && b.path) {
      const rk = this.nearestRock(b.x, b.z);
      const near = rk.r && rk.d < 55, inZone = Math.hypot(b.x, b.z) < (this.zone || 300);
      if (near) { const nx = b.tz, nz = -b.tx; b.hz = ((rk.r.x - b.x) * nx + (rk.r.z - b.z) * nz) >= 0 ? 1 : -1; }
      const sightTime = inZone ? (b.sightTime || this.sightTime) : 1e9;
      L.stepBoatSight(b, dt, lit || b.guided, sightTime, near ? (b.driftRate != null ? b.driftRate : this.driftRate) : 0);
      if (!near && b.sight < 0.6) b.off *= Math.exp(-dt * 0.4);
      b.off = L.clamp(b.off, -40, 40);
      const slow = 1 - 0.35 * (1 - b.sight);
      b.s += b.speed * slow * dt; this.placeBoat(b);
      // danger: how close to a rock, scaled by how lost they are
      b.danger = L.clamp((16 - rk.d) / 12, 0, 1) * (1 - b.sight * 0.8);
      if (b.danger > 0.45) { b.bellT -= dt; if (b.bellT <= 0) { A.bell(b.x / 200, 1180 + b.size * -200, 0.05); b.bellT = 1.4; } }
      if (rk.d < 1.2 * b.size) this.wreck(b, rk.r);
      if (b.s >= b.len - 0.5) { b.state = 'home'; b.homeT = 0; if (b.onHome) b.onHome(b); if (this.onHome) this.onHome(b); }
      b.trailT -= dt; if (b.trailT <= 0) { b.trailT = 0.25; b.trail.push([b.x, b.z, 0]); if (b.trail.length > 14) b.trail.shift(); }
      const sx = this.proj(b.x + b.tx, 0, b.z + b.tz), s0 = this.proj(b.x, 0, b.z); if (sx && s0) b.dirx = sx.x >= s0.x ? 1 : -1;
    } else if (b.state === 'anchor' || b.state === 'drift') {
      if (b.state === 'drift') { b.x += (b.vx || 0) * dt; b.z += (b.vz || 0) * dt; const rk = this.nearestRock(b.x, b.z); b.danger = L.clamp((14 - rk.d) / 12, 0, 1); if (rk.d < 0.8 * b.size && !b.noWreck) this.wreck(b, rk.r); }
      if (b.moveTo) { const dx = b.moveTo[0] - b.x, dz = b.moveTo[1] - b.z, dd = Math.hypot(dx, dz); if (dd > 1) { const sp = Math.min(dd, (b.speed || 8) * dt); b.x += dx / dd * sp; b.z += dz / dd * sp; b.dirx = dx >= 0 ? 1 : -1; b.trailT -= dt; if (b.trailT <= 0) { b.trailT = 0.25; b.trail.push([b.x, b.z, 0]); if (b.trail.length > 14) b.trail.shift(); } } }
    } else if (b.state === 'home') { b.homeT += dt; b.alpha = Math.max(0, 1 - b.homeT / 2); }
    else if (b.state === 'wreck') { b.wreckT += dt; }
    b.trail.forEach(p => (p[2] += dt));
  };
  Sea.prototype.wreck = function (b, rock) {
    if (b.state === 'wreck') return;
    b.state = 'wreck'; b.wreckT = 0; A.crash(b.x / 200); G.shake(0.35);
    const p = this.proj(b.x, 0, b.z); if (p) for (let i = 0; i < 40; i++) this.parts.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 160, vy: -Math.random() * 160, g: 300, life: 1 + Math.random(), t: 0, sz: 1 + Math.random() * 2.5, col: i % 3 ? '220,230,240' : '120,90,60' });
    if (b.onWreck) b.onWreck(b); if (this.onWreck) this.onWreck(b);
  };

  // ---------- update ----------
  Sea.prototype.update = function (dt) {
    this.t += dt;
    if (this.palTo) { this.palT += dt; const k = L.ease.inOut(this.palT / this.palDur); this.pal = lerpPal(this.palFrom, this.palTo, k); if (k >= 1) this.palTo = null; }
    for (const k in this.wTarget) this.weather[k] = L.smooth(this.weather[k] || 0, this.wTarget[k], 0.6, dt);
    const w = this.weather;
    const sway = G.settings.reduced ? 0 : (0.6 + w.storm * 6 + w.wind * 1.5);
    this.camX = Math.sin(this.t * 0.31) * sway * 2; this.camY = Math.sin(this.t * 0.43 + 1) * sway;
    // beam
    if (this.beamMode === 'auto' && this.lampOn) this.theta += this.rot * (G.settings.patient ? 0.8 : 1) * dt;
    if (this.theta > Math.PI) this.theta -= TAU; if (this.theta < -Math.PI) this.theta += TAU;
    const tgt = (this.lampOn && (this.open || this.alwaysOpen)) ? 1 : 0;
    this.shut = L.smooth(this.shut, tgt, tgt ? 30 : 22, dt);
    this.beamW = (G.settings.patient ? 0.12 : 0.085) * (this.beamScale || 1);
    this.range = this.rangeBase != null ? this.rangeBase : (330 - w.rain * 120 - w.storm * 120 - w.fog * 270 - w.snow * 120);
    A.light(this.shut * this.power * (this.lampOn ? 1 : 0));
    this.lean = L.smooth(this.lean, G.input.down ? 1 : 0, 10, dt);
    for (const r of this.rocks) r.lit = L.smooth(r.lit, this.beamOnPoint(r.x, r.z, r.r) ? 1 : 0, 10, dt);
    for (const b of this.boats) this.updateBoat(b, dt);
    this.boats = this.boats.filter(b => !(b.state === 'home' && b.homeT > 2.5) && !b.remove);
    // lightning
    if (w.storm > 0.5 && this.lightningOn !== false) { this.nextBolt -= dt; if (this.nextBolt <= 0) this.strike(); }
    this.lightning = Math.max(0, this.lightning - dt * 2.2);
    if (this.bolt) { this.bolt.t += dt; if (this.bolt.t > 0.35) this.bolt = null; }
    // surf at the tower base
    if (w.swell > 0.5) { this.surfT -= dt; if (this.surfT <= 0) { this.surfT = 2.5 + Math.random() * 3 / w.swell; this.spray(); } }
    // horn rings
    this.rings.forEach(r => { r.r += 70 * dt; r.t += dt; }); this.rings = this.rings.filter(r => r.r < r.max + 30);
    // particles
    for (const p of this.parts) { p.t += dt; p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    this.parts = this.parts.filter(p => p.t < p.life);
    for (const e of this.extra) if (e.update) e.update(dt, this);
    this.extra = this.extra.filter(e => !e.dead);
  };
  Sea.prototype.strike = function (power) {
    this.nextBolt = 4 + Math.random() * 9;
    this.lightning = power || 1; G.flash(0.35 * (power || 1));
    const x0 = 200 + Math.random() * 880; const pts = [[x0, 0]]; let x = x0, y = 0; const yEnd = HZ + Math.random() * 60;
    while (y < yEnd) { y += 18 + Math.random() * 26; x += (Math.random() - 0.5) * 60; pts.push([x, y]); }
    this.bolt = { pts, t: 0 }; A.thunder(0.9, 0.25 + Math.random() * 0.6);
  };
  Sea.prototype.spray = function () {
    const lx = 640 + this.camX * 0.2; A.wave(0.12 + this.weather.swell * 0.15, (Math.random() - 0.5) * 0.4);
    for (let i = 0; i < 50 * this.weather.swell; i++) this.parts.push({ x: lx + (Math.random() - 0.5) * 140, y: 712, vx: (Math.random() - 0.5) * 120, vy: -150 - Math.random() * 260, g: 420, life: 1.1 + Math.random() * 0.6, t: 0, sz: 1.5 + Math.random() * 3, col: '225,235,245', soft: true });
  };
  Sea.prototype.ring = function (max, strength) { this.rings.push({ r: 4, max, t: 0, k: strength || 1 }); };

  // ---------- drawing ----------
  const CLOUDS = [];
  function buildClouds() {
    for (let k = 0; k < 4; k++) {
      const c = document.createElement('canvas'); c.width = 420; c.height = 150; const g = c.getContext('2d'); const r = L.rng(k * 31 + 2);
      for (let i = 0; i < 26; i++) {
        const x = 60 + r() * 300, y = 60 + r() * 50 - Math.abs(x - 210) * 0.12, rad = 20 + r() * 46;
        const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(255,255,255,0.32)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      CLOUDS.push(c);
    }
  }
  buildClouds();
  const FOGBAND = (function () { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d'); const gr = g.createRadialGradient(256, 256, 0, 256, 256, 256); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.2)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.setTransform(1, 0, 0, 96 / 512, 0, 0); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); return c; })();

  Sea.prototype.buildLand = function () {
    const r = L.rng(this.landSeed);
    const left = [], right = [];
    for (let x = -40; x <= 460; x += 8) { const t = (x + 40) / 500; const h = 8 + 34 * Math.sin(t * Math.PI * 0.95) * (0.8 + 0.2 * Math.sin(x * 0.05)) + r() * 2; left.push([x, h]); }
    for (let x = 820; x <= 1140; x += 10) { const t = (x - 820) / 320; right.push([x, 4 + 12 * Math.sin(t * Math.PI) + r() * 1.5]); }
    this.landL = left; this.landR = right;
    this.windows = []; for (let i = 0; i < 26; i++) { const x = 120 + r() * 250; const idx = Math.max(0, Math.min(left.length - 1, Math.round((x + 40) / 8))); this.windows.push({ x, y: -left[idx][1] * (0.2 + r() * 0.6), p: r() * 6, on: r() < 0.85 }); }
  };

  Sea.prototype.draw = function (c) {
    const P = this.pal, w = this.weather, t = this.t;
    c.save();
    // sky
    const g = c.createLinearGradient(0, 0, 0, HZ + this.camY);
    g.addColorStop(0, rgb(P.skyTop)); g.addColorStop(0.6, rgb(P.skyMid)); g.addColorStop(1, rgb(P.skyHor));
    c.fillStyle = g; c.fillRect(0, 0, W, HZ + this.camY + 2);
    const cover = Math.min(1, w.cloud + w.storm + w.fog);
    if (P.stars > 0.01) {
      c.fillStyle = '#fff';
      for (const s of this.stars) { const a = P.stars * (1 - cover * 0.9) * (0.45 + 0.55 * Math.sin(t * 1.7 + s.p * 3)) * (s.y < HZ - 30 ? 1 : (HZ - s.y) / 30); if (a > 0.03) { c.globalAlpha = a; c.fillRect(s.x + this.camX * 0.1, s.y + this.camY * 0.3, s.s, s.s); } }
      c.globalAlpha = 1;
    }
    if (P.moon > 0.01 && this.moon) {
      const mx = this.moon.x + this.camX * 0.1, my = this.moon.y + this.camY * 0.3, ma = P.moon * (1 - cover * 0.75);
      G.glow(c, mx, my, this.moon.r * 6, 'rgba(200,215,255,1)', 0.35 * ma);
      c.globalAlpha = ma; const mg = c.createRadialGradient(mx - this.moon.r * 0.35, my - this.moon.r * 0.35, 2, mx, my, this.moon.r); mg.addColorStop(0, '#fbfbf6'); mg.addColorStop(1, '#c8ccd8'); c.fillStyle = mg; c.beginPath(); c.arc(mx, my, this.moon.r, 0, TAU); c.fill();
      c.fillStyle = 'rgba(160,170,190,0.35)'; [[-8, -5, 6], [7, 6, 4], [3, -10, 3], [-4, 9, 3]].forEach(k => { c.beginPath(); c.arc(mx + k[0], my + k[1], k[2], 0, TAU); c.fill(); });
      if (this.moon.phase) { c.fillStyle = rgb(P.skyTop, 0.9); c.beginPath(); c.arc(mx + this.moon.r * this.moon.phase, my - 2, this.moon.r, 0, TAU); c.fill(); }
      c.globalAlpha = 1;
    }
    if (this.sun) { const sx = this.sun.x, sy = this.sun.y; G.glow(c, sx, sy, 260, 'rgba(255,240,200,1)', 0.6 * (this.sun.a == null ? 1 : this.sun.a)); c.fillStyle = 'rgba(255,250,235,' + (this.sun.a == null ? 1 : this.sun.a) + ')'; c.beginPath(); c.arc(sx, sy, 30, 0, TAU); c.fill(); }
    // clouds
    const ca = Math.min(1, 0.25 + cover);
    for (const cl of this.clouds) {
      cl.x += (8 + w.wind * 40 + w.storm * 60) * cl.v * G.dt; if (cl.x > W + 300) cl.x = -460;
      const spr = CLOUDS[cl.k % CLOUDS.length]; const sw = 420 * cl.s * (1 + w.storm * 0.6), sh = 150 * cl.s * (1 + w.storm * 0.4);
      c.globalAlpha = ca * (0.35 + P.amb * 0.5) * (w.storm > 0.3 ? 0.5 : 1);
      c.drawImage(spr, cl.x + this.camX * 0.2, cl.y + this.camY * 0.3 - sh * 0.4, sw, sh);
    }
    c.globalAlpha = 1;
    if (w.storm > 0.05) { c.fillStyle = 'rgba(6,8,12,' + (0.55 * w.storm) + ')'; c.fillRect(0, 0, W, HZ + 2); }
    if (this.lightning > 0) { const lg = c.createLinearGradient(0, 0, 0, HZ); lg.addColorStop(0, 'rgba(200,210,255,' + 0.5 * this.lightning + ')'); lg.addColorStop(1, 'rgba(200,210,255,0)'); c.fillStyle = lg; c.fillRect(0, 0, W, HZ); }
    if (this.bolt) { c.strokeStyle = 'rgba(235,240,255,' + (1 - this.bolt.t / 0.35) + ')'; c.lineWidth = 2.5; c.beginPath(); this.bolt.pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); G.glow(c, this.bolt.pts[0][0], 40, 240, 'rgba(190,200,255,1)', 0.4); }
    this.drawLand(c);
    if (this.surface === 'sea') this.drawSea(c); else if (this.drawSurface) this.drawSurface(c, this);
    // world entities sorted far to near
    const ents = [];
    for (const r of this.rocks) if (!this.hideRocks) ents.push({ z: r.z, f: () => this.drawRock(c, r) });
    for (const b of this.boats) ents.push({ z: b.z, f: () => this.drawBoat(c, b) });
    for (const e of this.extra) if (e.draw) ents.push({ z: e.z != null ? e.z : 0, f: () => e.draw(c, this) });
    ents.sort((a, b) => b.z - a.z).forEach(e => e.f());
    this.drawRings(c);
    if (this.preBeam) this.preBeam(c, this);
    this.drawBeam(c);
    if (this.showTower) this.drawTower(c);
    this.drawWeather(c);
    this.drawParts(c);
    if (this.post) this.post(c, this);
    if (this.memory > 0.01) {
      c.globalCompositeOperation = 'saturation'; c.globalAlpha = this.memory * 0.85; c.fillStyle = 'hsl(0,0%,50%)'; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'color'; c.globalAlpha = this.memory * 0.45; c.fillStyle = 'hsl(32,45%,50%)'; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    }
    c.restore();
  };
  Sea.prototype.drawLand = function (c) {
    const P = this.pal, cx = this.camX * 0.25 + (this.landward ? 430 : 0), cy = this.camY;
    const hy = HZ + cy;
    const fogK = this.weather.fog;
    c.fillStyle = rgb(mix(P.land, P.skyHor, 0.35 + fogK * 0.5));
    c.beginPath(); c.moveTo(this.landR[0][0] + cx, hy); this.landR.forEach(p => c.lineTo(p[0] + cx, hy - p[1])); c.lineTo(this.landR[this.landR.length - 1][0] + cx, hy); c.fill();
    c.fillStyle = rgb(mix(P.land, P.skyHor, fogK * 0.7));
    c.beginPath(); c.moveTo(-60, hy + 1); this.landL.forEach(p => c.lineTo(p[0] + cx, hy - p[1])); c.lineTo(470 + cx, hy + 1); c.fill();
    // houses + church on the headland
    c.fillStyle = rgb(mix(P.land, [0, 0, 0], 0.25));
    [[150, 9, 8], [168, 7, 10], [186, 10, 9], [210, 8, 12], [232, 11, 9], [262, 7, 8], [300, 9, 10], [330, 8, 7], [355, 7, 9]].forEach(h => { const idx = Math.round((h[0] + 40) / 8); const by = hy - this.landL[Math.min(idx, this.landL.length - 1)][1] * 0.55; c.fillRect(h[0] + cx, by - h[2], h[1] + 4, h[2] + 6); c.beginPath(); c.moveTo(h[0] + cx - 1, by - h[2]); c.lineTo(h[0] + cx + h[1] / 2 + 2, by - h[2] - 6); c.lineTo(h[0] + cx + h[1] + 5, by - h[2]); c.fill(); });
    const sp = Math.round((245 + 40) / 8), sy = hy - this.landL[sp][1] * 0.75; c.fillRect(244 + cx, sy - 26, 6, 30); c.beginPath(); c.moveTo(243 + cx, sy - 26); c.lineTo(247 + cx, sy - 40); c.lineTo(251 + cx, sy - 26); c.fill();
    if (P.lights > 0.02) {
      for (const wv of this.windows) { if (!wv.on) continue; const a = P.lights * (0.6 + 0.4 * Math.sin(this.t * 0.7 + wv.p)) * (1 - fogK * 0.8); c.fillStyle = 'rgba(255,196,110,' + a + ')'; c.fillRect(wv.x + cx, hy + wv.y - 2, 2.2, 2.2); G.glow(c, wv.x + cx + 1, hy + wv.y - 1, 7, 'rgba(255,180,90,1)', a * 0.5); }
      const ha = P.lights * (0.7 + 0.3 * Math.sin(this.t * 2)); G.glow(c, 420 + cx, hy - 3, 10, 'rgba(255,80,70,1)', ha * 0.8); G.glow(c, 440 + cx, hy - 3, 10, 'rgba(90,255,140,1)', ha * 0.7);
      if (this.extraLights) this.extraLights(c, hy, cx);
    }
  };
  // wave dashes, bucketed for speed
  const BUCK = 10;
  Sea.prototype.drawSea = function (c) {
    const P = this.pal, w = this.weather, t = this.t, cy = this.camY;
    const g = c.createLinearGradient(0, HZ + cy, 0, H);
    g.addColorStop(0, rgb(mix(P.seaFar, P.skyHor, 0.25))); g.addColorStop(0.18, rgb(P.seaFar)); g.addColorStop(1, rgb(P.seaNear));
    c.fillStyle = g; c.fillRect(0, HZ + cy, W, H - HZ);
    const hb = c.createLinearGradient(0, HZ + cy - 6, 0, HZ + cy + 22); hb.addColorStop(0, rgb(P.skyHor, 0)); hb.addColorStop(0.4, rgb(P.skyHor, 0.35)); hb.addColorStop(1, rgb(P.skyHor, 0));
    c.fillStyle = hb; c.fillRect(0, HZ + cy - 6, W, 28);
    // beam footprint on the water
    if (this.lampOn && this.shut > 0.02 && Math.cos(this.theta) > -0.2) {
      const pts = []; const r0 = 8, r1 = Math.min(this.range, 420);
      for (let i = 0; i <= 6; i++) { const a = this.theta - this.beamW * 1.6 + (this.beamW * 3.2 * i) / 6; const p = this.proj(Math.sin(a) * r1, 0, Math.cos(a) * r1); if (p) pts.push(p); }
      const pn = this.proj(Math.sin(this.theta) * r0, 0, Math.cos(this.theta) * r0);
      if (pts.length > 2 && pn) {
        c.save(); c.globalCompositeOperation = 'lighter';
        const pm = pts[pts.length >> 1]; const fg = c.createLinearGradient(pn.x, pn.y, pm.x, pm.y);
        fg.addColorStop(0, 'rgba(255,236,190,' + 0.16 * this.shut * this.power + ')'); fg.addColorStop(1, 'rgba(255,236,190,0)');
        c.fillStyle = fg; c.beginPath(); c.moveTo(pn.x, pn.y); pts.forEach(p => c.lineTo(p.x, p.y)); c.closePath(); c.fill(); c.restore();
      }
    }
    // glints
    const paths = []; for (let i = 0; i < BUCK * 6; i++) paths.push(null);
    const moonX = this.moon ? this.moon.x + this.camX * 0.1 : -999, mA = P.moon * (1 - Math.min(1, w.cloud * 0.6 + w.storm + w.fog));
    const sunX = this.sun ? this.sun.x : -999;
    const fogK = 1 - w.fog * 0.8;
    const beamOn = this.lampOn && this.shut > 0.05;
    const swell = 0.4 + w.swell * 1.6 + w.storm * 2;
    for (let sy = HZ + 3; sy < H + 10; sy += 6.5) {
      const v = (sy - HZ) / (H - HZ);
      const d = (HC * F) / (sy - HZ), z = d - D, s = F / d;
      const span = (700 / F) * d * 2.2;
      const n = 26, row = Math.round(sy * 7.13);
      const len = 6 + 26 * v, band = v < 0.25 ? 0 : v < 0.6 ? 1 : 2;
      for (let k = 0; k < n; k++) {
        const h = Math.sin(row * 12.9898 + k * 78.233) * 43758.5453; const fr = h - Math.floor(h);
        let xw = ((k + fr * 0.9 + t * (0.03 + fr * 0.04)) % n) / n * span - span / 2;
        const sx = 640 + xw * s + this.camX * (1 - Math.min(1, 40 / d));
        if (sx < -40 || sx > W + 40) continue;
        const ph = t * (1.4 + fr) + k * 1.7 + row;
        const wy = sy + cy + Math.sin(ph) * swell * s * 0.6;
        let a = P.amb * 0.16 * (0.35 + 0.65 * v) * (0.5 + 0.5 * Math.sin(ph * 0.7));
        if (mA > 0) { const sig = 20 + v * 150; const mm = Math.exp(-((sx - moonX) * (sx - moonX)) / (2 * sig * sig)); a += mm * mA * 0.75 * (0.3 + 0.7 * Math.max(0, Math.sin(ph * 1.9))); }
        if (this.sun) { const sig = 30 + v * 220; a += Math.exp(-((sx - sunX) * (sx - sunX)) / (2 * sig * sig)) * 0.8 * Math.max(0, Math.sin(ph * 2.3)); }
        a += this.lightning * 0.4 * v;
        let warm = 0;
        if (beamOn && z < this.range) { const ad = Math.abs(L.angDiff(Math.atan2(xw, z), this.theta)); if (ad < this.beamW * 2.2) { warm = (1 - ad / (this.beamW * 2.2)) * Math.sqrt(1 - z / this.range) * this.shut * this.power * (0.4 + 0.6 * Math.max(0, Math.sin(ph * 1.6))); } }
        a *= fogK;
        const col = warm > a ? 1 : 0; const av = Math.max(a, warm * 1.3);
        if (av < 0.03) continue;
        const bi = (col * 3 + band) * BUCK + Math.min(BUCK - 1, Math.floor(av * BUCK));
        let p = paths[bi]; if (!p) { p = paths[bi] = []; }
        p.push(sx - len / 2, wy, sx + len / 2, wy);
      }
    }
    c.lineCap = 'round';
    for (let i = 0; i < paths.length; i++) {
      const p = paths[i]; if (!p) continue;
      const col = Math.floor(i / (BUCK * 3)), band = Math.floor(i / BUCK) % 3, a = ((i % BUCK) + 0.5) / BUCK;
      c.strokeStyle = col ? 'rgba(255,232,180,' + Math.min(1, a) + ')' : rgb(P.wave, Math.min(1, a));
      c.lineWidth = [1, 1.6, 2.4][band];
      c.beginPath(); for (let k = 0; k < p.length; k += 4) { c.moveTo(p[k], p[k + 1]); c.lineTo(p[k + 2], p[k + 3]); } c.stroke();
    }
  };
  Sea.prototype.drawRock = function (c, r) {
    const p = this.proj(r.x, 0, r.z); if (!p) return;
    const P = this.pal, lit = r.lit, ww = r.r * 2 * p.s * 1.25, hh = r.h * p.s * 1.6;
    const base = mix([10, 12, 16], [96, 92, 88], P.amb * P.amb);
    const col = mix(base, [150, 145, 135], lit * 0.8 + this.lightning * 0.4);
    const rg = c.createLinearGradient(p.x - ww / 2, p.y - hh, p.x + ww / 2, p.y);
    rg.addColorStop(0, rgb(mix(col, [0, 0, 0], 0.35))); rg.addColorStop(0.6, rgb(col)); rg.addColorStop(1, rgb(mix(col, [200, 210, 230], 0.12 + 0.2 * P.moon)));
    c.fillStyle = rg;
    c.beginPath(); c.moveTo(p.x - ww / 2, p.y);
    r.pts.forEach(q => c.lineTo(p.x - ww / 2 + q[0] * ww, p.y - q[1] * hh)); c.lineTo(p.x + ww / 2, p.y); c.closePath(); c.fill();
    c.strokeStyle = rgb(mix(col, [230, 235, 245], 0.25 + lit * 0.4), 0.7); c.lineWidth = 1; c.beginPath();
    r.pts.forEach((q, i) => { const x = p.x - ww / 2 + q[0] * ww, y = p.y - q[1] * hh; if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke();
    const sp = Math.sin(this.t * 0.9 + r.id * 2.1); if (sp > 0.93 && Math.random() < 0.3) for (let i = 0; i < 5; i++) this.parts.push({ x: p.x + (Math.random() - 0.5) * ww, y: p.y - 2, vx: (Math.random() - 0.5) * 30, vy: -20 - Math.random() * 40 * p.s, g: 90, life: 0.8, t: 0, sz: 1 + p.s * 0.4, col: '220,232,245', soft: true });
    if (lit > 0.05) { c.fillStyle = 'rgba(255,240,210,' + 0.35 * lit + ')'; c.beginPath(); c.moveTo(p.x - ww / 2, p.y); r.pts.forEach(q => c.lineTo(p.x - ww / 2 + q[0] * ww, p.y - q[1] * hh)); c.lineTo(p.x - ww / 2 + ww * 0.6, p.y - hh * 0.2); c.closePath(); c.fill(); }
    // foam
    const fa = (0.18 + 0.5 * lit + this.weather.swell * 0.2 + this.lightning * 0.3) * (0.5 + 0.5 * Math.sin(this.t * 1.3 + r.id)) * (1 - this.weather.fog * 0.6);
    c.strokeStyle = 'rgba(230,240,250,' + fa + ')'; c.lineWidth = Math.max(1, p.s * 0.5);
    c.beginPath(); c.ellipse(p.x, p.y + 1, ww * (0.6 + 0.08 * Math.sin(this.t * 1.3 + r.id)), Math.max(1.5, ww * 0.12), 0, 0, TAU); c.stroke();
  };
  Sea.prototype.drawBoat = function (c, b) {
    if (b.hidden && !b.halo) return;
    const p = this.proj(b.x, 0, b.z); if (!p) return;
    const fogVis = this.weather.fog > 0.3 ? L.clamp(1 - (Math.hypot(b.x, b.z) - 40) / 60, 0, 1) : 1;
    const vis = (b.hidden ? 0 : fogVis) * b.alpha;
    const s = Math.max(p.s, 1.8) * b.size * 1.8, t = this.t;
    const bob = Math.sin(t * 1.3 + b.phase) * (0.4 + this.weather.swell) * s * 0.35;
    const roll = (b.state === 'wreck' ? Math.min(0.9, b.wreckT * 0.3) : 0) + Math.sin(t * 1.1 + b.phase) * (0.05 + this.weather.storm * 0.12);
    const sink = b.state === 'wreck' ? Math.min(1, b.wreckT / 6) : 0;
    const bx = p.x, by = p.y + bob + sink * s * 2.5;
    const lit = Math.max(b.lit, this.lightning * 0.6);
    // wake
    if (vis > 0.05 && b.trail.length > 1) {
      c.strokeStyle = 'rgba(220,232,245,' + 0.25 * vis * (0.4 + lit) + ')'; c.lineWidth = Math.max(1, s * 0.25);
      c.beginPath(); let started = false;
      for (const q of b.trail) { const qp = this.proj(q[0], 0, q[1]); if (!qp) continue; if (!started) { c.moveTo(qp.x, qp.y); started = true; } else c.lineTo(qp.x, qp.y); }
      c.lineTo(bx, by); c.stroke();
    }
    c.save(); c.globalAlpha = vis; c.translate(bx, by); c.rotate(roll); c.scale(b.dirx, 1);
    const hull = rgb(mix(b.hull, [235, 230, 220], lit * 0.85)), cab = rgb(mix(mix(b.cabin, [0, 0, 0], 0.55), b.cabin, lit));
    const L5 = 5 * s, H1 = 1.4 * s;
    if (b.kind === 'steamer') {
      c.fillStyle = hull; c.beginPath(); c.moveTo(-L5 * 1.4, -H1 * 1.6); c.lineTo(L5 * 1.5, -H1 * 1.6); c.lineTo(L5 * 1.2, H1 * 0.3); c.lineTo(-L5 * 1.2, H1 * 0.3); c.fill();
      c.fillStyle = cab; c.fillRect(-L5 * 0.6, -H1 * 3.2, L5 * 1.1, H1 * 1.6); c.fillStyle = rgb(mix([40, 20, 20], [190, 60, 40], lit)); c.fillRect(-L5 * 0.15, -H1 * 5, H1 * 1.1, H1 * 1.8);
      c.fillStyle = 'rgba(255,220,150,' + (0.6 + 0.4 * lit) + ')'; for (let i = 0; i < 6; i++) c.fillRect(-L5 * 1.1 + i * L5 * 0.4, -H1 * 1.0, s * 0.5, s * 0.4);
    } else if (b.kind === 'dinghy') {
      c.fillStyle = hull; c.beginPath(); c.moveTo(-L5 * 0.45, -H1 * 0.6); c.lineTo(L5 * 0.5, -H1 * 0.8); c.lineTo(L5 * 0.35, H1 * 0.2); c.lineTo(-L5 * 0.35, H1 * 0.2); c.fill();
      if (b.crew) { c.fillStyle = rgb(mix([30, 30, 40], [220, 120, 90], lit)); c.beginPath(); c.arc(0, -H1 * 1.4, s * 0.45, 0, TAU); c.fill(); c.fillRect(-s * 0.35, -H1 * 1.2, s * 0.7, H1 * 0.6); }
    } else {
      c.fillStyle = hull; c.beginPath(); c.moveTo(-L5, -H1); c.lineTo(L5 * 1.1, -H1 * 1.3); c.lineTo(L5 * 0.75, H1 * 0.35); c.lineTo(-L5 * 0.85, H1 * 0.35); c.closePath(); c.fill();
      c.fillStyle = rgb(mix([10, 10, 12], [120, 40, 30], lit)); c.fillRect(-L5, -H1 * 0.15, L5 * 2, H1 * 0.25);
      c.fillStyle = cab; c.fillRect(-L5 * 0.75, -H1 * 2.6, L5 * 0.8, H1 * 1.6);
      c.strokeStyle = rgb(mix([14, 14, 18], [200, 190, 170], lit)); c.lineWidth = Math.max(1, s * 0.22);
      c.beginPath(); c.moveTo(L5 * 0.2, -H1); c.lineTo(L5 * 0.2, -H1 * 6); c.stroke();
      if (b.sail) { c.fillStyle = rgb(mix(mix(b.sail, [0, 0, 0], 0.6), b.sail, lit)); c.beginPath(); c.moveTo(L5 * 0.28, -H1 * 5.8); c.lineTo(L5 * 0.28, -H1 * 1.6); c.lineTo(L5 * 1.0, -H1 * 1.6); c.fill(); }
      if (b.crew) { // figure on deck; waves when thanked
        c.fillStyle = rgb(mix([12, 12, 16], [60, 70, 90], lit)); c.fillRect(-L5 * 0.05, -H1 * 2.3, s * 0.7, H1 * 1.3); c.beginPath(); c.arc(-L5 * 0.05 + s * 0.35, -H1 * 2.6, s * 0.4, 0, TAU); c.fill();
        if (b.thanksT > 0) { c.strokeStyle = c.fillStyle; c.lineWidth = Math.max(1, s * 0.22); const wa = Math.sin(t * 14) * 0.5; c.beginPath(); c.moveTo(-L5 * 0.05 + s * 0.5, -H1 * 2.2); c.lineTo(-L5 * 0.05 + s * 0.5 + Math.sin(wa - 0.6) * s * 1.2, -H1 * 2.2 - Math.cos(wa - 0.6) * s * 1.4); c.stroke(); }
      }
    }
    c.restore();
    if (lit > 0.05 && vis > 0.05) G.glow(c, bx, by - s * 2, s * 9, 'rgba(255,240,200,1)', 0.22 * lit * vis);
    // lamp: masthead lantern, morse flashes, distress red
    const lx = bx + (b.kind === 'steamer' ? 0 : b.dirx * 1 * s), ly = by - (b.kind === 'steamer' ? H1 * 5.5 : b.kind === 'dinghy' ? H1 * 2.4 : H1 * 6.2);
    let lampA = b.lamp, col = b.lampCol, lr = s * 5;
    if (b.flashOn) { lampA = 1.6; lr = s * 13 + 18; col = 'rgba(255,240,200,1)'; }
    else if (b.danger > 0.45 && b.state === 'sail' && Math.sin(t * 9) > 0) { col = 'rgba(255,70,50,1)'; lampA = 1; }
    if (b.thanksT > 0 && Math.sin(b.thanksT * 18) > 0.2) { lampA = 1.3; lr *= 1.6; }
    if (b.state === 'wreck') lampA *= Math.max(0, 1 - b.wreckT / 3);
    const lampVis = b.hidden ? (b.halo || 0) : Math.max(vis, b.alpha * (this.weather.fog > 0.3 ? L.clamp(1 - (Math.hypot(b.x, b.z) - 40) / 160, 0.06, 1) : 1));
    if (lampA > 0) { G.glow(c, lx, ly, lr, col, lampA * lampVis * this.eyesFor(lx, ly)); c.fillStyle = 'rgba(255,245,225,' + Math.min(1, lampA) * lampVis + ')'; c.fillRect(lx - 1, ly - 1, 2, 2); }
    if (b.flashOn) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,240,200,0.35)'; c.lineWidth = 1.5; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4 + t; c.beginPath(); c.moveTo(lx - Math.cos(a) * lr * 0.9, ly - Math.sin(a) * lr * 0.9); c.lineTo(lx + Math.cos(a) * lr * 0.9, ly + Math.sin(a) * lr * 0.9); c.stroke(); } c.restore(); }
    b.sx = bx; b.sy = by; b.ss = s; b.lx = lx; b.ly = ly; b.vis = vis;
  };
  Sea.prototype.eyesFor = function () { return 1; };
  Sea.prototype.drawRings = function (c) {
    for (const r of this.rings) {
      const a = (1 - r.r / (r.max + 30)) * 0.5 * r.k; if (a <= 0) continue;
      c.strokeStyle = 'rgba(230,235,240,' + a + ')'; c.lineWidth = 2; c.beginPath(); let st = false;
      for (let i = -14; i <= 14; i++) { const an = i / 14 * 1.75; const p = this.proj(Math.sin(an) * r.r, 0, Math.cos(an) * r.r); if (!p) continue; if (!st) { c.moveTo(p.x, p.y); st = true; } else c.lineTo(p.x, p.y); }
      c.stroke();
    }
  };
  Sea.prototype.beamFar = function (a, R) {
    let ca = Math.cos(a); let r = R; if (ca < 0) r = Math.min(R, (D - 6) / -ca);
    return this.proj(Math.sin(a) * r, LH, ca * r);
  };
  Sea.prototype.drawBeam = function (c) {
    const L0 = this.lantern(); const k = this.shut * this.power;
    if (!this.lampOn || this.noBeam) return;
    const w = this.weather;
    if (k > 0.01) {
      c.save(); c.globalCompositeOperation = 'lighter';
      if (Math.cos(this.theta) > -0.45) {
        const R = Math.max(40, Math.min(this.range * 2.2, 3000)), vw = this.beamW * 1.7;
        const p1 = this.beamFar(this.theta - vw, R), p2 = this.beamFar(this.theta + vw, R), pm = this.beamFar(this.theta, R);
        if (p1 && p2 && pm) {
          const alpha = (0.3 + w.rain * 0.15 + w.snow * 0.2) * k * (1 - 0.6 * w.fog);
          const h1 = this.beamFar(this.theta - vw * 2.2, R), h2 = this.beamFar(this.theta + vw * 2.2, R);
          if (h1 && h2) { const gh = c.createLinearGradient(L0.x, L0.y, pm.x, pm.y); gh.addColorStop(0, 'rgba(255,240,210,' + alpha * 0.35 + ')'); gh.addColorStop(0.5, 'rgba(255,240,210,' + alpha * 0.08 + ')'); gh.addColorStop(1, 'rgba(255,240,210,0)'); c.fillStyle = gh; c.beginPath(); c.moveTo(L0.x, L0.y - 8); c.lineTo(h1.x, h1.y); c.lineTo(h2.x, h2.y); c.lineTo(L0.x, L0.y + 8); c.closePath(); c.fill(); }
          const g = c.createLinearGradient(L0.x, L0.y, pm.x, pm.y);
          g.addColorStop(0, 'rgba(255,246,220,' + alpha + ')'); g.addColorStop(0.2, 'rgba(255,240,205,' + alpha * 0.55 + ')'); g.addColorStop(0.6, 'rgba(255,238,200,' + alpha * 0.18 + ')'); g.addColorStop(1, 'rgba(255,236,200,' + alpha * 0.03 + ')');
          c.fillStyle = g; c.beginPath(); c.moveTo(L0.x, L0.y - 5); c.lineTo(p1.x, p1.y); c.lineTo(p2.x, p2.y); c.lineTo(L0.x, L0.y + 5); c.closePath(); c.fill();
          const q1 = this.beamFar(this.theta - vw * 0.3, R), q2 = this.beamFar(this.theta + vw * 0.3, R);
          const g2 = c.createLinearGradient(L0.x, L0.y, pm.x, pm.y); g2.addColorStop(0, 'rgba(255,250,235,' + alpha * 0.9 + ')'); g2.addColorStop(0.25, 'rgba(255,248,230,' + alpha * 0.25 + ')'); g2.addColorStop(1, 'rgba(255,248,230,0)');
          c.fillStyle = g2; c.beginPath(); c.moveTo(L0.x, L0.y - 2); c.lineTo(q1.x, q1.y); c.lineTo(q2.x, q2.y); c.lineTo(L0.x, L0.y + 2); c.closePath(); c.fill();
          this.beamScreen = { x: L0.x, y: L0.y, a1: Math.atan2(p1.y - L0.y, p1.x - L0.x), a2: Math.atan2(p2.y - L0.y, p2.x - L0.x) };
        }
      } else this.beamScreen = null;
      // glare when the beam swings toward us
      const back = -Math.cos(this.theta);
      if (back > 0.55) { const ga = Math.pow((back - 0.55) / 0.45, 2) * 0.55 * k; const gr = c.createRadialGradient(L0.x, L0.y, 10, L0.x, L0.y, 900); gr.addColorStop(0, 'rgba(255,240,210,' + ga + ')'); gr.addColorStop(1, 'rgba(255,240,210,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, H); }
      c.restore();
      G.glow(c, L0.x, L0.y, 60 + 90 * k + w.fog * 200, 'rgba(255,236,196,1)', 0.5 * k + w.fog * 0.3 * k);
    } else this.beamScreen = null;
  };
  Sea.prototype.drawTower = function (c) {
    const L0 = this.lantern(), x = L0.x, y = L0.y, P = this.pal, amb = P.amb;
    const lit = Math.max(this.lightning * 0.7, amb * 0.6);
    // tower body
    const g = c.createLinearGradient(x - 40, 0, x + 40, 0);
    const wall = mix([22, 24, 30], [220, 216, 206], Math.min(1, lit + 0.1));
    g.addColorStop(0, rgb(mix(wall, [0, 0, 0], 0.55))); g.addColorStop(0.55, rgb(wall)); g.addColorStop(1, rgb(mix(wall, [0, 0, 0], 0.35)));
    c.fillStyle = g; c.beginPath(); c.moveTo(x - 24, y + 24); c.lineTo(x + 24, y + 24); c.lineTo(x + 40, H + 10); c.lineTo(x - 40, H + 10); c.fill();
    c.fillStyle = rgb(mix([40, 12, 12], [170, 50, 40], Math.min(1, lit + 0.1))); c.beginPath(); c.moveTo(x - 28.5, y + 70); c.lineTo(x + 28.5, y + 70); c.lineTo(x + 33, y + 104); c.lineTo(x - 33, y + 104); c.fill();
    // windows
    c.fillStyle = 'rgba(255,190,110,' + (0.5 + 0.2 * Math.sin(this.t)) * (this.lampOn ? 1 : 0.2) + ')'; c.fillRect(x - 4, y + 128, 7, 12);
    // gallery
    c.fillStyle = rgb(mix([6, 6, 8], [60, 60, 64], lit)); c.fillRect(x - 36, y + 18, 72, 7);
    c.strokeStyle = rgb(mix([10, 10, 12], [90, 90, 96], lit)); c.lineWidth = 1.3; c.beginPath(); c.moveTo(x - 36, y + 4); c.lineTo(x + 36, y + 4); for (let i = -36; i <= 36; i += 8) { c.moveTo(x + i, y + 4); c.lineTo(x + i, y + 18); } c.stroke();
    // lantern glass
    const k = this.shut * this.power * (this.lampOn ? 1 : 0);
    const inner = this.lampOn ? (0.22 + 0.78 * k) : 0.03;
    const lg = c.createLinearGradient(0, y - 34, 0, y + 18); lg.addColorStop(0, 'rgba(255,230,170,' + inner + ')'); lg.addColorStop(1, 'rgba(255,190,110,' + inner * 0.7 + ')');
    c.fillStyle = lg; c.fillRect(x - 19, y - 34, 38, 52);
    c.strokeStyle = 'rgba(20,18,16,0.85)'; c.lineWidth = 2; c.beginPath(); for (let i = -19; i <= 19; i += 9.5) { c.moveTo(x + i, y - 34); c.lineTo(x + i, y + 18); } c.moveTo(x - 19, y - 8); c.lineTo(x + 19, y - 8); c.stroke();
    // shutter vanes (visible when closed)
    if (this.lampOn && k < 0.95) { c.fillStyle = 'rgba(30,24,18,' + (1 - k) * 0.75 + ')'; for (let i = 0; i < 5; i++) c.fillRect(x - 17, y - 30 + i * 9.5, 34, 6 * (1 - k)); }
    // dome
    c.fillStyle = rgb(mix([14, 12, 12], [70, 60, 52], lit)); c.beginPath(); c.moveTo(x - 23, y - 34); c.quadraticCurveTo(x, y - 66, x + 23, y - 34); c.fill();
    c.fillRect(x - 25, y - 37, 50, 4); c.beginPath(); c.arc(x, y - 56, 4, 0, TAU); c.fill(); c.fillRect(x - 0.7, y - 74, 1.4, 18);
    G.glow(c, x, y - 8, 34, 'rgba(255,200,120,1)', this.lampOn ? 0.35 + 0.6 * k : 0);
    // the keeper on the gallery, hand on the shutter lever
    if (this.keeper) {
      const kx = x - 30, ky = y + 18, lean = this.lean;
      c.fillStyle = rgb(mix([4, 4, 6], [40, 36, 40], lit * 0.6));
      c.save(); c.translate(kx, ky); c.rotate(-0.12 * lean);
      c.beginPath(); c.moveTo(-6, 0); c.lineTo(-5, -20); c.quadraticCurveTo(0, -24, 5, -20); c.lineTo(6, 0); c.fill();
      c.beginPath(); c.arc(0, -26, 4.6, 0, TAU); c.fill();
      c.strokeStyle = c.fillStyle; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(3, -18); c.lineTo(10 + lean * 3, -14 - lean * 6); c.stroke();
      c.restore();
      if (k > 0.3) G.glow(c, kx + 4, ky - 18, 16, 'rgba(255,220,170,1)', 0.25 * k);
    }
  };
  Sea.prototype.drawWeather = function (c) {
    const w = this.weather, dt = G.dt;
    // fog banks
    if (w.fog > 0.02) {
      const P = this.pal; const fc = mix(P.skyHor, [200, 205, 210], 0.3);
      const fg = c.createLinearGradient(0, HZ - 140, 0, H); fg.addColorStop(0, rgb(fc, 0)); fg.addColorStop(0.2, rgb(fc, 0.8 * w.fog)); fg.addColorStop(0.3, rgb(fc, 0.85 * w.fog)); fg.addColorStop(0.65, rgb(fc, 0.45 * w.fog)); fg.addColorStop(1, rgb(fc, 0.22 * w.fog));
      c.fillStyle = fg; c.fillRect(0, HZ - 140, W, H);
      for (let i = 0; i < 7; i++) {
        const y = HZ - 20 + i * 72, sp = 10 + i * 6, x = ((this.t * sp + i * 300) % (W + 900)) - 600;
        c.globalAlpha = w.fog * 0.5 * (0.6 + P.amb * 0.4); c.drawImage(FOGBAND, x, y - 60, 1100 + i * 90, 130 + i * 20); c.drawImage(FOGBAND, x - 1000, y - 40, 1000, 120);
      }
      c.globalAlpha = 1;
    }
    // rain streaks; brighter inside the beam
    if (w.rain > 0.02) {
      const n = Math.floor(this.rain.length * Math.min(1, w.rain)), wind = -0.25 - w.storm * 0.35 - w.wind * 0.2;
      const bs = this.beamScreen, a1 = bs ? Math.min(bs.a1, bs.a2) : 0, a2 = bs ? Math.max(bs.a1, bs.a2) : 0;
      const dim = [], bright = [];
      for (let i = 0; i < n; i++) {
        const r = this.rain[i]; r.y += r.v * dt; r.x += r.v * wind * dt;
        if (r.y > H) { r.y = -20; r.x = Math.random() * (W + 300); } if (r.x < -40) r.x += W + 80;
        let inb = false; if (bs) { const an = Math.atan2(r.y - bs.y, r.x - bs.x); inb = an > a1 && an < a2 && r.y < bs.y; }
        (inb ? bright : dim).push(r);
      }
      c.lineWidth = 1;
      c.strokeStyle = 'rgba(180,195,215,' + 0.22 * Math.min(1, w.rain) + ')'; c.beginPath(); for (const r of dim) { c.moveTo(r.x, r.y); c.lineTo(r.x + r.l * wind, r.y + r.l); } c.stroke();
      c.strokeStyle = 'rgba(255,245,220,0.75)'; c.beginPath(); for (const r of bright) { c.moveTo(r.x, r.y); c.lineTo(r.x + r.l * wind, r.y + r.l); } c.stroke();
    }
    if (w.snow > 0.02) {
      const n = Math.floor(this.snow.length * Math.min(1, w.snow));
      c.fillStyle = 'rgba(240,244,255,0.8)';
      for (let i = 0; i < n; i++) { const s = this.snow[i]; s.y += s.v * dt; s.x += (Math.sin(this.t + s.p) * 20 - w.wind * 60) * dt; if (s.y > H) { s.y = -5; s.x = Math.random() * W; } if (s.x < -5) s.x = W + 5; c.globalAlpha = 0.4 + s.r / 4; c.fillRect(s.x, s.y, s.r, s.r); }
      c.globalAlpha = 1;
    }
  };
  Sea.prototype.drawParts = function (c) {
    for (const p of this.parts) {
      const a = 1 - p.t / p.life; c.fillStyle = 'rgba(' + p.col + ',' + a * (p.soft ? 0.55 : 0.9) + ')';
      if (p.add) { G.glow(c, p.x, p.y, p.sz * 4, 'rgba(' + p.col + ',1)', a); } else c.fillRect(p.x, p.y, p.sz, p.sz);
    }
  };

  window.Sea = Sea; Sea.ROCKS = ROCKS; Sea.CLOUDS = CLOUDS; Sea.ROUTES = ROUTES; Sea.PAL = PAL; Sea.proj = { HZ, F, D, HC, LH };
})();
