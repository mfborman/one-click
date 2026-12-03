// ch1.js — "Line": the kite on the beach. Also defines SL.Beach (reused in title, ch8, ch10).
(function () {
  const SL = window.SL, A = SL.art, W = SL.W, H = SL.H, I = SL.input, cam = SL.cam;

  // ---------------- shared beach backdrop ----------------
  SL.Beach = function (pal) {
    const b = { pal, t: 0, wind: null, w: 6, foam: 0 };
    b.update = function (dt, wind, w) { b.t += dt; b.wind = wind; b.w = w; };
    b.drawBack = function (c) {
      const P = b.pal, gy = cam.toScreen(0, 0)[1];
      A.sky(c, P.sky);
      A.glow(c, P.sunX, P.sunY, P.sunR, P.sun, 0.75, true);
      A.glow(c, P.sunX, P.sunY, P.sunR * 0.35, '#ffffff', 0.5, true);
      c.fillStyle = A.mix(P.sun, '#ffffff', 0.6); c.beginPath(); c.arc(P.sunX, P.sunY, P.sunR * 0.13, 0, 6.283); c.fill();
      const sp = b.t * (b.w * 2.2);
      for (let i = 0; i < 6; i++) {
        const x = ((i * 337 + sp * (0.6 + i * 0.1) - cam.x * cam.ppm * 0.04) % (W + 500) + W + 500) % (W + 500) - 250;
        A.cloud(c, x, 70 + (i * 53) % 190 + (cam.y * cam.ppm * 0.03), 0.7 + (i % 3) * 0.25, P.cloud, P.cloudA * (0.6 + (i % 2) * 0.4), i + 3);
      }
      const hz = Math.min(H - 40, gy - 46 - cam.ppm * 1.3);
      A.ridge(c, hz + 4, 34, 2.2, cam.x * cam.ppm * 0.08 + 500, P.hill2, { freq: 0.7 });
      A.ridge(c, hz + 8, 16, 5.1, cam.x * cam.ppm * 0.12, P.hill, { freq: 1.3 });
      // sea band
      const sea = c.createLinearGradient(0, hz, 0, gy); sea.addColorStop(0, P.sea[0]); sea.addColorStop(1, P.sea[1]);
      c.fillStyle = sea; c.fillRect(0, hz, W, gy - hz + 2);
      // sun glint path
      c.globalAlpha = 0.35; for (let i = 0; i < 18; i++) { const yy = hz + 3 + i * (gy - hz) / 18, ww = 10 + i * 6; c.fillStyle = P.glint; c.fillRect(P.sunX - ww / 2 + Math.sin(b.t * 2 + i) * 8, yy, ww, 1.5); } c.globalAlpha = 1;
      // wind events drawn as dark (gust) / glassy (lull) patches sweeping toward the shore
      const calX = cam.toScreen(b.ox || 0, 0)[0], pps = Math.max(80, calX / 3.6);
      if (b.wind) for (const e of b.wind.ev) {
        const x1 = calX + (e.xf / b.wind.speed) * pps, x0 = calX + ((e.xf - e.len) / b.wind.speed) * pps;
        if (x1 < -50 || x0 > W + 50) continue;
        const gust = e.amp > 0;
        c.fillStyle = gust ? A.rgba(P.gust, 0.42 + Math.min(0.35, e.amp * 0.05)) : A.rgba(P.glass, 0.5);
        const y0 = hz + 2, h = gy - hz - 4;
        c.beginPath(); c.moveTo(x0, y0 + h * 0.15); c.quadraticCurveTo((x0 + x1) / 2, y0 - 2, x1, y0 + h * 0.2); c.lineTo(x1 + 30, y0 + h); c.lineTo(x0 - 30, y0 + h); c.closePath(); c.fill();
        if (gust) { c.strokeStyle = A.rgba('#ffffff', 0.35); c.lineWidth = 1.5; for (let k = 0; k < 7; k++) { const yy = y0 + h * (0.25 + k * 0.1), xx = x0 + ((k * 61 + b.t * 120) % Math.max(20, x1 - x0)); c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + 18, yy); c.stroke(); } }
        if (gust && e.xf < 0 && !b.noCue) { // approaching: a soft column of wind in the sky too, so the warning reads at any zoom
          const d = -e.xf / b.wind.speed, ga = 0.1 + 0.15 * SL.clamp((2 - d) / 2, 0, 1), sg = c.createLinearGradient(0, 0, 0, hz);
          sg.addColorStop(0, A.rgba(P.gust, ga * 0.3)); sg.addColorStop(1, A.rgba(P.gust, ga)); c.fillStyle = sg; c.fillRect(x0, 0, x1 - x0, hz);
          c.strokeStyle = A.rgba('#ffffff', Math.min(0.5, ga * 1.8)); c.lineWidth = 1.5;
          for (let k = 0; k < 12; k++) { const yy = 30 + k * (hz - 40) / 12, xx = x0 + ((k * 73 + b.t * 160) % Math.max(20, x1 - x0)); c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + 22, yy); c.stroke(); }
        }
      }
      // the gust that is here now: the whole sky shows it, and fades as it passes (the column above only warns)
      const gw = b.wind && !b.noCue ? SL.clamp((b.w - b.wind.base) / 5, 0, 1) : 0;
      if (gw > 0.02) {
        c.fillStyle = A.rgba(P.gust, 0.2 * gw); c.fillRect(0, 0, W, hz);
        c.strokeStyle = A.rgba('#ffffff', 0.5 * gw); c.lineWidth = 1.5;
        for (let k = 0; k < 18; k++) { const yy = 20 + k * (hz - 30) / 18, xx = (k * 137 + b.t * 280) % (W + 200) - 100; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + 46, yy); c.stroke(); }
      }
      // waves
      c.strokeStyle = A.rgba('#ffffff', 0.3); c.lineWidth = 1.2;
      for (let k = 0; k < 6; k++) { const yy = hz + (gy - hz) * (0.2 + k * 0.14), off = (b.t * (20 + k * 6) + k * 90) % 160; c.beginPath(); for (let x = -160 + off; x < W; x += 160) { c.moveTo(x, yy); c.lineTo(x + 40 + k * 6, yy); } c.stroke(); }
      // sand
      const sand = c.createLinearGradient(0, gy - 10, 0, H); sand.addColorStop(0, P.sand[0]); sand.addColorStop(1, P.sand[1]);
      c.fillStyle = A.rgba(P.wet, 0.9); c.fillRect(0, gy - 12, W, 10);
      const fo = Math.sin(b.t * 0.7) * 4;
      c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.moveTo(0, gy - 12 + fo);
      for (let x = 0; x <= W; x += 40) c.lineTo(x, gy - 12 + fo + Math.sin(x * 0.03 + b.t) * 2); c.lineTo(W, gy - 9); c.lineTo(0, gy - 9); c.fill();
      c.fillStyle = sand; c.fillRect(0, gy - 4, W, H - gy + 4);
      // ripples in the sand
      c.strokeStyle = A.rgba(P.sand[1], 0.6); c.lineWidth = 1;
      for (let k = 0; k < 7; k++) { const yy = gy + 14 + k * 20 * (1 + k * 0.3); if (yy > H) break; const off = -cam.x * cam.ppm % 90; c.beginPath(); for (let x = off - 90; x < W; x += 90) { c.moveTo(x + k * 13, yy); c.quadraticCurveTo(x + 30 + k * 13, yy - 3, x + 60 + k * 13, yy); } c.stroke(); }
    };
    b.drawFront = function (c) {
      const P = b.pal, gy = cam.toScreen(0, 0)[1];
      // dune grass tufts in the foreground, bending with the wind
      c.strokeStyle = P.grass; c.lineCap = 'round';
      for (let i = 0; i < 26; i++) {
        const bx = ((i * 97 - cam.x * cam.ppm * 1.25) % (W + 200) + W + 200) % (W + 200) - 100, by = H + 6, h = (40 + (i * 37) % 50) * (cam.ppm < 25 ? 0.5 : 1); // zoomed out: keep the water band visible
        const bend = (b.w - 4) * 0.045 + Math.sin(b.t * 3 + i) * 0.06 * (b.w / 6);
        c.lineWidth = 2.5;
        for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(bx + k * 4, by); c.quadraticCurveTo(bx + k * 6, by - h * 0.6, bx + k * 8 + Math.sin(bend + k * 0.2) * h * 0.8, by - h * Math.cos(bend)); c.stroke(); }
      }
      A.vignette(c, 0.4); A.grain(c);
    };
    return b;
  };
  SL.Beach.MORNING = { sky: ['#78b0d8', '#b9dcec', '#f5ead4'], sun: '#fff1cc', sunX: 1020, sunY: 120, sunR: 220, cloud: '#ffffff', cloudA: 0.7, sea: ['#5f9fb4', '#3d7f94'], glint: '#fff6d8', gust: '#24566b', glass: '#bfe3ee', sand: ['#ecd7ad', '#d4b886'], wet: '#bfa57c', hill: '#86a8b5', hill2: '#a6c2cc', grass: '#7a8c4c' };
  SL.Beach.GOLD = { sky: ['#6d86b8', '#e7a88a', '#f9d6a0'], sun: '#ffd28a', sunX: 1050, sunY: 300, sunR: 260, cloud: '#ffe6d0', cloudA: 0.6, sea: ['#6b7fa0', '#3d5577'], glint: '#ffe0a8', gust: '#2a3a5a', glass: '#e9c7b0', sand: ['#e3bf95', '#b9946e'], wet: '#a98663', hill: '#7d7090', hill2: '#9b8ba6', grass: '#6c6b45' };
  SL.Beach.DUSK = { sky: ['#272748', '#6e4c6c', '#df8f6b', '#f4c487'], sun: '#ffc27a', sunX: 900, sunY: 430, sunR: 300, cloud: '#f1b39a', cloudA: 0.45, sea: ['#4d4f74', '#2b2f4b'], glint: '#ffcf96', gust: '#1c2038', glass: '#9c8fb0', sand: ['#a7826b', '#6f5549'], wet: '#7d6152', hill: '#4c3f5d', hill2: '#6b5676', grass: '#3d3d34' };
  SL.Beach.WINTER = { sky: ['#9fb0c4', '#d5dde4', '#efe9e0'], sun: '#fffaf0', sunX: 980, sunY: 170, sunR: 240, cloud: '#ffffff', cloudA: 0.8, sea: ['#8aa0ad', '#61798a'], glint: '#ffffff', gust: '#3f5664', glass: '#e0eaef', sand: ['#d9cfbf', '#b8ab96'], wet: '#a49883', hill: '#93a3ad', hill2: '#b3c0c8', grass: '#7f846c' };
  SL.lerpPal = function (a, b, t) {
    const o = {};
    for (const k in a) {
      if (typeof a[k] === 'number') o[k] = SL.lerp(a[k], b[k], t);
      else if (Array.isArray(a[k])) o[k] = a[k].map((v, i) => A.mix(v, b[k][Math.min(i, b[k].length - 1)], t));
      else o[k] = A.mix(a[k], b[k], t);
    }
    return o;
  };

  // ---------------- shared kite rig (used by ch1, ch8, ch10) ----------------
  SL.KiteRig = function (sx, sy) {
    const r = { kite: new SL.Kite(sx, sy), line: new SL.Rope(26), tail: new SL.Rope(10), down: true, gx: 5, ang: 0, flutter: 0, run: 0 };
    r.kite.len = 6; r.kite.th = 0.35; r.kite.place();
    r.update = function (dt, w, hold, ax, ay) {
      const k = r.kite; k.sx = ax; k.sy = ay;
      if (!r.down) {
        const sub = 4; for (let i = 0; i < sub; i++) k.step(dt / sub, w, hold);
        if (k.crashed && !k.snapped) { r.down = true; r.gx = k.x; SL.audio && SL.audio.thump(0.3); SL.burst(k.x, 0.1, 10, { color: '#e7d2a6', speed: 2, life: 0.8, g: 6, size: 0.08 }); }
      } else { k.x = r.gx; k.y = 0.25; }
      r.run += k.out * dt * 3;
      r.ang = r.down ? -1.2 : SL.damp(r.ang, -0.35 + SL.clamp(k.vx * 0.04, -0.4, 0.4) + Math.sin(SL.time * (2 + w * 0.3)) * 0.06 * w / 6, 6, dt);
      const tensionK = SL.clamp(k.T / k.Tsnap, 0, 1.2);
      const vib = tensionK > 0.7 ? (Math.random() - 0.5) * 0.15 * (tensionK - 0.6) : 0;
      if (k.snapped) r.line.step(dt, ax, ay, 0, 0, Math.max(3, k.len * 0.4), { gravity: 6, wind: w * 0.8, freeEnd: true, floor: () => 0.02 });
      else r.line.step(dt, ax, ay, k.x + vib, k.y - 0.15 + vib, Math.max(k.len, Math.hypot(k.x - ax, k.y - ay)) * (r.down ? 1.0 : 1.004), { gravity: r.down ? 9 : 1.2, wind: w * 0.35, floor: () => 0.02 });
      const tx = k.x + Math.sin(r.ang) * 1.05, ty = k.y - Math.cos(r.ang) * 1.05;
      r.tail.step(dt, tx, ty, 0, 0, 3.0, { gravity: 5, wind: w * 3.2 + SL.noise(SL.time * 3) * w * 2.5, freeEnd: true, floor: () => 0.05 });
    };
    r.draw = function (c, tens) {
      const k = r.kite, tk = SL.clamp(k.T / k.Tsnap, 0, 1);
      const col = A.mix('#fff7ea', '#ff5a4a', Math.max(0, tk - 0.45) / 0.55);
      c.save(); c.lineCap = 'round'; c.lineWidth = (1.5 + tk * 1.2) / cam.ppm; c.strokeStyle = col;
      c.beginPath(); c.moveTo(r.line.x[0], r.line.y[0]); for (let i = 1; i < r.line.n; i++) c.lineTo(r.line.x[i], r.line.y[i]); c.stroke(); c.restore();
      A.tail(c, r.tail);
      if (tk > 0.75 && !r.down) A.glow(c, k.x, k.y, 2.2, '#ff7050', (tk - 0.75) * 1.6 * (0.6 + 0.4 * Math.sin(SL.time * 30)));
      A.kite(c, k.x, k.y, r.ang, SL.clamp(16 / cam.ppm, 0.7, 1.7));
    };
    r.launch = function (x) { const k = r.kite; r.down = false; k.crashed = false; k.snapped = false; k.over = 0; k.len = Math.max(6, Math.hypot(x - k.sx, 2)); k.th = 0.3; k.T = 0; k.place(); r.line.init = false; r.tail.init = false; };
    return r;
  };

  // ---------------- chapter 1 ----------------
  const MUSIC = { root: 62, prog: [[0, 4, 7, 11], [9, 12, 16], [5, 9, 12, 16], [7, 11, 14, 17]], bpm: 72, density: 0.38 };
  SL.defChapter(1, {
    title: 'Line', sub: 'Wren is five. The wind is up.',
    music: MUSIC,
    recap: ['Wren is five. Two years since Kestrel. You promised.', 'The kite is up. Wren wants it to touch the sky.', 'Wren wants to hold the line herself.', 'Walking home along the tide line.'],
    setup(beat) {
      this.cal = A.Person(A.STYLE.cal, { s: 1, face: 1 });
      this.wren = A.Person(A.STYLE.wren, { s: 0.6, kid: 1, face: 1 });
      this.wren.st.hairLen = 3;
      this.calX = 0; this.wx = -1.1; this.wy = 0; this.wvx = 0; this.wjump = 0; this.wpoint = null; this.wrun = 0;
      this.wind = new SL.Wind(6.2, 11);
      this.pal = SL.Beach.MORNING; this.beach = SL.Beach(this.pal);
      this.rig = SL.KiteRig(0.35, 1.15); this.rig.kite.maxLen = 48; // the spool ends where the camera does: the kite never flies off the top
      this.mode = 'cal'; // who holds the spool: 'cal' | 'wren'
      this.targets = []; this.done = 0; this.snaps = 0; this.falls = 0; this.safe = true;
      this.gusts = false; this.holdHer = false; this.stumble = 0; this.joy = 0; this.overHold = 0;
      this.carry = false; this.walk = 0;
      if (beat >= 1) { this.rig.launch(6); this.rig.kite.len = 14; this.rig.kite.th = 0.8; this.rig.kite.place(); this.wx = -1.2; }
      if (beat >= 3) { this.rig.down = true; this.rig.gx = 9; }
      cam.set(4, 3, 60); this.camK = 1;
      SL.audio && SL.audio.wind(0.4); SL.audio && SL.audio.sea(0.6);
    },
    anchor() { const f = this.fs || 1; return this.mode === 'wren' ? [this.wx + 0.28 * f, 0.72 * f] : [this.calX + 0.35 * f, 1.15 * f]; },
    calHead() { return [this.calX, 2.0 * (this.fs || 1)]; },
    wrenHead() { return [this.wx, (1.15 + this.wy) * (this.fs || 1)]; },
    update(dt) {
      const w = this.wind.at(0);
      this.wind.step(dt); this.beach.update(dt, this.wind, w);
      const hold = I.down && this.mode === 'cal' && !this.lockInput;
      const a = this.anchor();
      const k = this.rig.kite;
      if (this.safe || SL.time < (this.graceT || 0)) { k.Tsnap = 999; } else k.Tsnap = 42 * (SL.settings.assist ? 1.25 : 1); // letting any gust run stays under it; holding through a real one does not
      if (this.mode === 'wren') { k.Tsnap = 999; k.reel = 0; }
      if (this.noSnap) k.over = 0;
      const wasSnapped = k.snapped;
      this.rig.update(dt, w, this.mode === 'wren' ? true : hold, a[0], a[1]);
      if (k.snapped && !wasSnapped) this.onSnap && this.onSnap();
      // audio
      const tk = SL.clamp(k.T / 34, 0, 1.2);
      const ah = this.wind.ahead(0), pre = ah && ah.amp > 0 && ah.d < 1.6 ? (1.6 - ah.d) * 0.12 : 0;
      if (SL.audio) { SL.audio.wind(0.2 + w / 22 + pre, w / 12 + pre); SL.audio.creak(this.rig.down ? 0 : tk); SL.audio.reel(hold && !this.rig.down ? 1 : k.out > 0.3 ? 0.6 : 0); SL.audio.lean(hold ? 0.6 : 0); }
      // wind streak particles
      if (Math.random() < dt * (w * 2.2)) SL.emit({ type: 'streak', x: cam.left() - 1, y: cam.bottom() + Math.random() * (cam.top() - cam.bottom()), vx: w * 3.2, vy: 0, life: 3, size: 1.2 / cam.ppm, color: 'rgba(255,255,255,0.5)', a: 0.5, len: 0.12 });
      if (w > 9 && Math.random() < dt * 30) SL.emit({ x: cam.left() + Math.random() * (cam.right() - cam.left()), y: 0.05 + Math.random() * 0.3, vx: w * 1.2, vy: 0.5, life: 0.8, size: 0.035, color: '#e7d2a6', g: 1 });
      if (Math.random() < dt * 0.05) SL.audio && SL.audio.gull();
      // figures grow a little when the camera pulls back, so faces stay readable
      this.fs = SL.damp(this.fs || 1, SL.clamp(46 / cam.ppm, 1, 2.5), 3, dt);
      this.cal.s = this.fs; this.wren.s = 0.6 * this.fs;
      // Wren
      this.updWren(dt, w);
      // camera frames spool + kite
      let kx = this.rig.down ? Math.max(this.rig.gx, this.wx) : k.x, ky = this.rig.down ? 2 : k.y;
      const lt = this.targets[this.done]; if (lt && !lt.hit) { kx = Math.max(kx, lt.x + lt.r); ky = Math.max(ky, lt.y + lt.r); }
      const minX = Math.min(this.calX, this.wx) - 2.5, maxX = Math.max(kx, this.wx, this.calX) + 3;
      const fit = SL.clamp(Math.min(W * 0.9 / (maxX - minX), H * 0.8 / (ky + 3)), 13, 62);
      const z = this.zoom || fit, ppm = this.zoom = fit < z ? fit : SL.damp(z, fit, 0.3, dt); // zoom out at once, back in slowly, so reeling in reads as the kite coming down
      cam.target((minX + maxX) / 2, Math.max(H / 2 / ppm - 1.6, ky / 2 + 1), ppm);
    },
    updWren(dt, w) {
      const k = this.rig.kite;
      if (this.mode === 'wren') {
        // she holds the line: tension drags her downwind unless Cal holds her
        const T = k.T;
        this.holdHer = I.down;
        const reach = Math.abs(this.calX - this.wx) < 0.9;
        if (this.fallen) { this.wvx = 0; this.stumble = 0; }
        else if (this.holdHer && reach) { this.wvx = SL.damp(this.wvx, 0, 10, dt); this.stumble = Math.max(0, this.stumble - dt * 0.8); }
        else {
          const pull = SL.clamp((T - 6) / 10, 0, 3);
          this.wvx = SL.damp(this.wvx, 0.8 + pull * 1.4, 2.5, dt);
          if (T > 19) this.stumble += dt * (T - 19) / 7 / SL.assistK(); else this.stumble = Math.max(0, this.stumble - dt * 0.5);
          if (this.noFall) this.stumble = Math.min(this.stumble, 0.95); // practising: she staggers but stays up
        }
        this.wx += this.wvx * dt; this.wrun += this.wvx * dt * 4.5;
        // Cal jogs after her
        const gap = this.wx - (this.holdHer ? 0.35 : 0.7) - this.calX; this.calX += SL.clamp(gap * (this.holdHer ? 8 : 2.2), -1, this.holdHer ? 6 : 3.4) * dt; this.calRun = (this.calRun || 0) + Math.abs(gap) * dt * 5; // holding closes the gap: 'hold on to her' must be reachable
      } else if (this.carry) {
        this.wx = this.calX; this.wy = 1.25 * (this.fs || 1);
      } else {
        this.wy = Math.max(0, this.wy + (this.wjump -= dt * 9.8) * dt); if (this.wy <= 0) this.wjump = 0;
        if (this.wgoal != null) { const d = this.wgoal - this.wx; this.wx += SL.clamp(d * 3, -3.2, 3.2) * dt; this.wrun += Math.min(Math.abs(d * 3), 3.2) * dt * 4.5; if (Math.abs(d) < 0.05) this.wgoal = null; }
      }
      this.wren.wind = w * 2; this.cal.wind = w;
    },
    jump() { if (this.wy <= 0.01) { this.wjump = 3.2; SL.audio && SL.audio.step(1); } },
    draw(c) {
      const k = this.rig.kite, tk = SL.clamp(k.T / 34, 0, 1.2), f = this.fs || 1;
      this.beach.pal = this.pal; this.beach.drawBack(c);
      cam.begin(c);
      // targets
      for (const t of this.targets) this.drawTarget(c, t);
      // shadows
      c.fillStyle = 'rgba(80,60,40,0.18)';
      c.beginPath(); c.ellipse(this.calX, 0.02, 0.5 * f, 0.08 * f, 0, 0, 6.283); c.fill();
      c.beginPath(); c.ellipse(this.wx, 0.02, 0.32 * f, 0.06 * f, 0, 0, 6.283); c.fill();
      // Cal
      const holding = this.mode === 'cal' && !this.carry;
      const lean = holding ? -0.08 - tk * 0.22 : this.mode === 'wren' ? (this.holdHer ? -0.2 : 0.15) : 0;
      const calRunning = this.mode === 'wren' || this.walking;
      const a = this.anchor();
      const jc = SL.pose.stand(this.cal, this.calX, 0, {
        lean, crouch: holding ? 0.1 + tk * 0.15 : 0.05, walk: calRunning ? (this.calRun || this.walk * 4) : 0, walkAmp: calRunning ? 0.8 : 0,
        hL: holding ? [a[0] - 0.05 + (I.down ? 0.0 : 0.04), a[1] - 0.02] : this.mode === 'wren' && this.holdHer ? [this.wx - 0.15 * f, 0.95 * f] : this.carry ? [this.calX - 0.15 * f, 2.05 * f] : null,
        hR: holding ? [a[0] + 0.05 + (I.down ? Math.sin(SL.time * 22) * 0.04 : 0), a[1] + 0.03] : this.mode === 'wren' && this.holdHer ? [this.wx + 0.1 * f, 0.9 * f] : this.carry ? [this.calX + 0.2 * f, 2.05 * f] : null,
      });
      if (!this.carry) this.cal.draw(c, jc);
      // Wren
      const wl = this.mode === 'wren';
      const wrunning = wl || this.wgoal != null;
      const st = this.stumble;
      const jw = SL.pose.stand(this.wren, this.wx, this.wy, {
        lean: wl ? 0.12 + SL.clamp(k.T / 50, 0, 0.35) + st * 0.3 : this.carry ? -0.05 : 0,
        walk: wrunning ? this.wrun : 0, walkAmp: wrunning ? 1 : 0,
        hL: wl ? [a[0] - 0.04, a[1]] : this.wpoint ? [this.wx + 0.1 * f, 0.95 * f + this.wy] : this.carry ? [this.calX - 0.3 * f, 2.3 * f] : null,
        hR: wl ? [a[0] + 0.04, a[1] + 0.02] : this.wpoint ? this.pointHand() : this.carry ? [this.calX + 0.3 * f, 2.3 * f] : null,
        fL: this.carry ? [this.calX - 0.28 * f, 1.6 * f] : null, fR: this.carry ? [this.calX + 0.3 * f, 1.6 * f] : null,
      });
      this.wren.draw(c, jw);
      if (this.carry) this.cal.draw(c, jc);
      if (!this.rig.hidden) this.rig.draw(c);
      SL.drawParticles(c);
      cam.end(c);
      this.beach.drawFront(c);
    },
    pointHand() {
      const f = this.fs || 1, t = this.wpoint, sx = this.wx, sy = 0.95 * f + this.wy, dx = t.x - sx, dy = t.y - sy, d = Math.hypot(dx, dy) || 1;
      return [sx + dx / d * 0.5 * f, sy + dy / d * 0.5 * f];
    },
    drawTarget(c, t) {
      if (t.gone) return;
      const pulse = 1 + 0.08 * Math.sin(SL.time * 3), live = t === this.targets[this.done];
      if (t.kind === 'gull') {
        const fl = Math.sin(SL.time * 9) * 0.35;
        c.strokeStyle = '#f7f4ee'; c.lineWidth = 0.12; c.lineCap = 'round';
        c.beginPath(); c.moveTo(t.x - 0.7, t.y + fl); c.quadraticCurveTo(t.x - 0.3, t.y + 0.25, t.x, t.y); c.quadraticCurveTo(t.x + 0.3, t.y + 0.25, t.x + 0.7, t.y + fl); c.stroke();
      } else if (t.kind === 'cloud') {
        c.fillStyle = 'rgba(255,255,255,0.92)';
        [[0, 0, 2.2], [-2, -0.4, 1.6], [2.1, -0.5, 1.5], [0.9, 0.9, 1.4], [-1.1, 0.7, 1.2]].forEach(q => { c.beginPath(); c.arc(t.x + q[0], t.y + q[1], q[2], 0, 6.283); c.fill(); });
      } else if (t.kind === 'star') { // a daytime star: Venus
        const tw = 0.75 + 0.25 * Math.sin(SL.time * 5);
        A.glow(c, t.x, t.y, 3.2 * tw, '#ffffff', 0.55);
        c.fillStyle = 'rgba(255,255,245,0.95)'; c.beginPath();
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 0.22 : 1.1 * tw; c.lineTo(t.x + Math.cos(a) * r, t.y + Math.sin(a) * r); }
        c.fill();
      } else if (t.kind === 'moon') {
        A.glow(c, t.x, t.y, 4, '#ffffff', 0.4);
        c.fillStyle = 'rgba(255,255,250,0.85)'; c.beginPath(); c.arc(t.x, t.y, 1.3, 0, 6.283); c.fill();
        c.fillStyle = 'rgba(180,200,220,0.5)'; c.beginPath(); c.arc(t.x + 0.5, t.y + 0.2, 1.15, 0, 6.283); c.fill();
      }
      if (live && !t.hit) {
        c.save(); c.setLineDash([0.4, 0.5]); c.lineDashOffset = SL.time * 0.8;
        c.strokeStyle = 'rgba(255,230,170,0.85)'; c.lineWidth = 2 / cam.ppm; c.beginPath(); c.arc(t.x, t.y, t.r * pulse, 0, 6.283); c.stroke(); c.restore();
      }
      if (t.hit) { t.ht = (t.ht || 0) + SL.dt; A.glow(c, t.x, t.y, 3 + t.ht * 6, '#ffe7a0', Math.max(0, 1 - t.ht)); }
    },
    // ----- helpers for beats -----
    *launchSeq(first) {
      this.lockInput = true;
      this.wgoal = 4.5; yield () => this.wgoal == null;
      this.wren.face = -1; this.wpoint = null;
      SL.say('wren', first ? 'Ready, Dad? I\'ll throw it!' : 'Again! I\'ll throw it!', { at: () => this.wrenHead() });
      yield 0.8;
      this.lockInput = false;
      yield* SL.practice({ text: 'Hold Space: pull the line as she throws.', nudge: 'Press Space', done: () => I.down, max: 600 });
      this.rig.launch(this.wx + 0.4); this.rig.kite.len = 5.5; this.jump(); this.graceT = SL.time + 2.5; // a relaunch never snaps on the throw
      SL.audio && SL.audio.whoosh(0.7); SL.burst(this.wx + 0.4, 1.2, 12, { color: '#fff', speed: 2.5, life: 0.6, size: 0.04 });
      this.wren.face = 1; this.wgoal = -1.2;
    },
    *beatLaunch() {
      this.safe = true;
      SL.say('narr', 'Two years since Kestrel Ridge. You came down with half a rope.');
      yield 4.2;
      SL.say('narr', 'You haven\'t held one since. Spring. The first windy Saturday. You promised.');
      yield 3.4;
      yield* this.launchSeq(true);
      SL.audio && SL.audio.motif('wren');
      yield 1.5;
      SL.say('wren', 'Let it GO, Dad! Give it string!', { at: () => this.wrenHead() });
      { let nag = 0; // keeps holding, or keeps tapping: she says it again, and after 40 s the wind takes the line anyway
        yield* SL.practice({ text: 'Now let go: the kite pulls the line out.', nudge: 'Take your finger off Space and keep it off', max: 40,
          done: () => { if (I.down && (nag += SL.dt) > 5) { nag = -3; SL.say('wren', 'Let it GO, Dad! Give it string!', { at: () => this.wrenHead() }); } return this.rig.kite.len > 9; } });
        if (this.rig.kite.len <= 9) this.rig.kite.len = 9.5; }
      SL.say('wren', 'It\'s flying! It\'s FLYING!', { at: () => this.wrenHead() }); this.jump();
      yield 2.5;
      SL.say('cal', 'Try it. Hold to bring it in, let go to give it line.', { at: () => this.calHead() });
      { const k = this.rig.kite; let top = k.len; // nothing can go wrong yet: the wind is steady and the line can't snap
        yield* SL.practice({ text: 'Hold Space: reel it in. Watch it come down.', nudge: 'Press Space and keep holding it', done: () => { if (!I.down) top = Math.max(top, k.len); return I.down && k.len < top - 2.5 || this.rig.down; }, max: 40 });
        SL.say('wren', 'It\'s coming DOWN!', { at: () => this.wrenHead() });
        yield* SL.practice({ text: 'Let go: the line runs out and it climbs.', nudge: 'Take your finger off Space and wait', done: () => !I.down && k.len > 15 && k.alt > 9 || this.rig.down, max: 45 });
        if (!this.rig.down && k.len < 12) k.len = 12; }
      if (this.rig.down) { SL.say('wren', 'It fell! Again!', { at: () => this.wrenHead() }); yield 1.5; yield* this.launchSeq(false); yield () => this.rig.kite.len > 15 && this.rig.kite.alt > 9; }
      SL.say('wren', 'Higher than the house!', { at: () => this.wrenHead() }); this.jump();
      yield 2;
    },
    *beatWishes() {
      this.safe = false;
      this.targets = [
        { kind: 'gull', x: 14, y: 19, r: 3.3, say: 'Touch the bird!', got: 'It said hello!' },
        { kind: 'cloud', x: 11, y: 9.5, r: 3.8, say: 'Now the cloud! Make it go in the cloud!', got: 'It\'s IN it!' },
        { kind: 'moon', x: 15, y: 24, r: 3.6, say: 'The moon. Dad. Touch the moon.', got: 'You touched the MOON.' },
      ];
      this.done = 0;
      SL.say('cal', 'Watch the water. Dark patches are gusts coming in.', { at: () => this.calHead() });
      // one gust to learn on: the line goes red if you hold, but it can't snap yet
      this.noSnap = true;
      for (let tries = 0; tries < 3 && !this.rig.down; tries++) {
        this.wind.add(4.5, 2.4, 4.5 * SL.assistK());
        let seen = false, passed = false, heldIn = 0;
        const got = yield* SL.practice({ text: 'A gust is coming (the dark water). Let go and let it run.', nudge: 'When the sky darkens, keep your finger OFF Space',
          done: () => { const on = this.wind.at(0) > this.wind.base + 1.5; if (on) { seen = true; if (I.down) heldIn += SL.dt; } passed = seen && !on; return passed && heldIn < 0.5; },
          fail: () => passed && heldIn >= 0.5 || this.rig.down, max: 25 });
        if (got) { SL.say('cal', 'That\'s it. It climbs on the gust and the line stays safe.', { at: () => this.calHead() }); yield 2.6; break; }
        if (this.rig.down) break;
        SL.say('cal', 'See the line go red? Hold through a gust and it snaps. Let it run. Again.', { at: () => this.calHead() }); yield 3.2;
      }
      this.noSnap = false;
      // gust/lull scheduler
      const self = this; let next = 3;
      SL.run((function* () {
        yield next + 5; // a calm start to learn the line on
        while (self.gusts !== 'off') { // weather, not a metronome: calm stretches, puffs, real gusts, doubles, lulls
          const lead = 3.2 * SL.assistK(); let r = Math.random();
          if (self.wpoint && /moon|star/.test(self.wpoint.kind) && SL.time - (self.lift || 0) > 12) r = 0.25 + Math.random() * 0.63; // a wish that needs a lift is never left waiting long
          if (r < 0.25) { yield 10 + Math.random() * 8; continue; } // a long calm: the time to climb
          if (r < 0.88) self.lift = SL.time;
          if (r < 0.5) self.wind.add(2.5 + Math.random() * 1.5, 1.5 + Math.random(), lead); // a puff: enough to lift it to the moon
          else if (r < 0.75) self.wind.add(4.5 + Math.random() * 2, 2.5 + Math.random() * 1.5, lead); // a real gust
          else if (r < 0.88) { self.wind.add(3 + Math.random(), 1.6, lead); self.wind.add(5 + Math.random() * 1.5, 2.2, lead + 3.5); } // a puff, then the big one behind it
          else self.wind.add(-3.3, 3 + Math.random() * 2, lead); // a lull: hold to keep it up
          yield 8 + Math.random() * 7;
        }
      })(), this);
      this.onSnap = () => {
        this.snaps++; SL.audio && SL.audio.snap(); cam.shake(0.5); SL.slowmo(0.35, 0.8);
        SL.say('wren', ['NO! Dad, it\'s getting away!', 'Not again!', 'Daaad!'][Math.min(2, this.snaps - 1)], { at: () => this.wrenHead() });
        if (this.snaps <= 2) this.adjSoft({ trust: -2 }); // a skill problem, not a choice: it stops costing trust
        if (this.snaps === 3) SL.hint('Struggling? Assist (Settings — title or Esc) widens every timing window.', 8);
      };
      SL.hint('Gusts: let the line run. Calm patches: hold to keep it up.', 9);
      while (this.done < this.targets.length) {
        const t = this.targets[this.done];
        this.wpoint = t; SL.say('wren', t.say, { at: () => this.wrenHead() }); SL.audio && SL.audio.note(this.done * 2 + 2);
        if (t.kind === 'cloud') SL.hint('Hold to reel in: the kite comes in and dips. Pull it down into the cloud.', 7);
        if (t.kind === 'moon') { SL.hint('The moon is higher than this wind flies. Keep the line short of it, and when a gust comes, let it run.', 9); SL.run((function* () { yield 2.6; SL.say('cal', 'Too high for this wind. Wait for a gust, and let it carry you.', { at: () => self.calHead() }); })(), this); }
        let lastNag = SL.time; const said = SL.time, tw0 = t.t0 = t.t0 || SL.time; t.s0 = t.s0 == null ? this.snaps : t.s0; // the wish clock survives a snap and relaunch
        while (true) {
          yield 0;
          const k = this.rig.kite;
          if (t.kind === 'gull') { t.x = 14 + Math.sin(SL.time * 0.4) * 3; t.y = 19 + Math.sin(SL.time * 0.7) * 1.2; }
          if (k.snapped || this.rig.down) break;
          if (Math.hypot(k.x - t.x, k.y - t.y) < t.r) { t.hit = true; break; }
          if ((SL.time - tw0 > 90 || this.snaps - t.s0 >= 6) && SL.time - said > 3) { t.hit = true; SL.say('wren', 'That\'s close enough, Dad! It counts!', { at: () => this.wrenHead() }); yield 1.2; break; } // a wish never becomes a wall
          if (SL.time - tw0 > 40 && !t.grown) { t.grown = true; t.r *= 1.6; SL.say('wren', 'Closer! That\'s close enough!', { at: () => this.wrenHead() }); } // the ring visibly widens
          if (SL.time - lastNag > 22) { lastNag = SL.time; SL.say('wren', k.len < Math.hypot(t.x, t.y) - 3 ? 'More string! Give it more string!' : k.y > t.y ? 'Down! Pull it down to it!' : 'Wait for a gust! Let it lift it!', { at: () => this.wrenHead() }); }
        }
        if (t.hit) {
          SL.audio && SL.audio.confirm(); SL.burst(t.x, t.y, 30, { color: '#ffe7a0', speed: 4, life: 1.2, size: 0.12, add: true, type: 'glow' });
          SL.say('wren', t.got, { at: () => this.wrenHead() }); this.jump(); this.done++;
          if (this.done === 1) this.adjSoft({ trust: 2 });
          yield 2.2; t.gone = t.kind === 'gull';
        } else yield* this.fetchRelaunch();
      }
      this.wpoint = null; this.safe = true; // no snap during the dialogue: the star beat must start with a kite in the air
      SL.say('cal', 'The moon. Not bad for a Saturday.', { at: () => this.calHead() });
      yield 2.2;
      yield* this.beatStar();
      this.gusts = 'off';
    },
    *fetchRelaunch() { // snapped or crashed: Wren fetches it, relaunch
      this.wpoint = null;
      const quick = this.snaps >= 2; // a snap is a great moment once; after that, get her flying again fast
      yield quick ? 0.5 : 1.6;
      if (this.rig.kite.snapped) { if (quick) SL.say('wren', ['Spare one!', 'Pull when I throw!', 'One more go!'][this.snaps % 3], { at: () => this.wrenHead() }); else SL.say('cal', 'I tied a spare. Bring it back, love.', { at: () => this.calHead() }); this.rig.down = true; this.rig.gx = this.snaps >= 2 ? this.wx + 0.5 : 9; /* the spare at her feet: no second walk */ this.rig.kite.snapped = false; }
      else SL.say('wren', 'It fell asleep. Wake up, kite!', { at: () => this.wrenHead() });
      this.wgoal = this.rig.gx; yield () => this.wgoal == null; yield 0.4;
      yield* this.launchSeq(false);
      this.rig.kite.len = Math.max(this.rig.kite.len, 10);
      if (!quick) yield 2; // the 2.5 s relaunch grace already protects a quick retry
    },
    // mastery (optional): a daytime star, very high, for a short while. Skill earns an extra story line.
    *beatStar() {
      if (this.rig.kite.snapped || this.rig.down) yield* this.fetchRelaunch();
      const star = { kind: 'star', x: 23, y: 40, r: 4 * (SL.settings.assist ? 1.25 : 1) };
      this.targets.push(star); this.done = this.targets.length - 1; this.wpoint = star;
      SL.say('wren', 'Dad! A STAR! In the daytime! Touch it before it goes!', { at: () => this.wrenHead() }); this.jump();
      yield 2.2;
      SL.say('cal', 'That\'s Venus. Your mum used to find it for me.', { at: () => this.calHead() });
      SL.hint('Optional: the star is very high, and it won\'t stay. Line out, then let a gust lift it.', 8);
      this.safe = false;
      const t0 = SL.time, lim = 42 * SL.assistK();
      while (SL.time - t0 < lim) {
        yield 0; const k = this.rig.kite;
        if (k.snapped || this.rig.down) break;
        if (Math.hypot(k.x - star.x, k.y - star.y) < star.r) { star.hit = true; break; }
      }
      this.wpoint = null; SL.clearHint();
      if (star.hit) {
        SL.flag('star', true);
        SL.audio && (SL.audio.confirm(), SL.audio.motif('isa', 1)); SL.burst(star.x, star.y, 40, { color: '#ffffff', speed: 5, life: 1.4, size: 0.14, add: true, type: 'glow' });
        SL.say('wren', 'You touched a STAR! I\'m telling Mum. She\'s up there, right?', { at: () => this.wrenHead() }); this.jump();
        this.adjSoft({ trust: 2, freedom: 2 }, 'she believed you could do anything');
        yield 3.6;
        SL.say('cal', '(She\'d have loved that.)', { at: () => this.calHead(), small: true }); yield 2.6;
        star.gone = true;
      } else {
        SL.flag('star', false); star.gone = true;
        SL.say('wren', 'It went away... Next time we\'ll get it.', { at: () => this.wrenHead() }); yield 2.4;
        if (this.rig.kite.snapped || this.rig.down) yield* this.fetchRelaunch();
      }
      this.done = this.targets.length;
    },
    *beatGive() {
      this.safe = true;
      this.wgoal = this.calX - 0.6; yield () => this.wgoal == null;
      SL.say('wren', 'Can I hold it? By myself? It\'s got my NAME on!', { at: () => this.wrenHead() });
      yield 1.2;
      const ch = SL.choice({ hold: 'keep the line', release: 'give it to her', at: () => [this.calX, 2.4], win: 7, silent: { c: 'She asked to hold the spool. I said nothing, and she flew it.', w: 'I asked to hold the kite. You didn\'t say a word. You just let me.' } });
      yield ch;
      SL.flag('gaveSpool', ch.result === 'release');
      if (ch.result === 'release') {
        SL.say('cal', 'Both hands. Don\'t let go.', { at: () => this.calHead() });
        yield 1.4;
        this.wx = this.calX + 0.8; this.mode = 'wren'; this.wrenLen = this.rig.kite.len; this.rig.kite.reel = 0; this.wren.face = 1;
        SL.audio && SL.audio.motif('wren', 1);
        SL.say('wren', 'I\'m flying it, Dad! I\'m FLYING it!', { at: () => this.wrenHead() });
        yield 2;
        SL.say('cal', 'If it pulls too hard, I\'ve got you.', { at: () => this.calHead() });
        // learn the new meaning of the button with nothing at stake: she can stagger, but not fall, until this is done
        this.noFall = true;
        yield* SL.practice({ text: 'Hold Space: your hand on her shoulder.', nudge: 'Press Space and keep holding it', done: () => I.down && Math.abs(this.calX - this.wx) < 0.9, need: 0.8, max: 25 });
        yield* SL.practice({ text: 'Let go: let her run with it.', nudge: 'Take your finger off Space', done: () => !I.down && this.wx > this.calX + 1.4, max: 25 });
        SL.say('wren', 'Look, Dad! No hands! Well, my hands.', { at: () => this.wrenHead() });
        for (let tries = 0; tries < 2; tries++) {
          this.wind.add(6, 2.4, 4.5 * SL.assistK());
          let seen = false, passed = false, worst = 0;
          const got = yield* SL.practice({ text: 'A gust is coming (dark water). Hold her just before it reaches her.', nudge: 'Watch the dark water. Hold Space as it arrives',
            done: () => { const on = this.wind.at(0) > this.wind.base + 2; if (on) seen = true; worst = Math.max(worst, this.stumble); passed = seen && !on; return passed && worst < 0.6; },
            fail: () => passed && worst >= 0.6, max: 25 });
          if (got) break;
          SL.say('wren', 'Whoa — it nearly pulled me OVER!', { at: () => this.wrenHead() }); yield 2;
          SL.say('cal', 'Hold her when the gust hits. Let her run when it\'s gone.', { at: () => this.calHead() }); yield 2.6;
        }
        this.noFall = false; this.stumble = 0;
        SL.hint('HOLD Space — hold on to her.   Let go — let her run.', 7);
        // gusts drag her; holding her when calm makes her cross
        const self = this;
        let g = 0;
        SL.run((function* () { while (self.mode === 'wren') { yield 5 + Math.random() * 3; self.wind.add(5.5 + Math.random() * 2.5, 2.5 + Math.random(), 3 * SL.assistK()); g++; } })(), this);
        let free = 0, nag = 0; const x0 = this.wx; // the run is measured from here: practising doesn't use up the beach
        while (free < 34 && this.wx < x0 + 40) {
          yield 0;
          const dt = SL.dt, T = this.rig.kite.T, w0 = this.wind.at(0); // calm air: holding her is just holding her back
          if (!I.down) { free += dt; this.joy += dt; }
          else if (T < 15 || w0 < this.wind.base + 1) { this.overHold += dt; if (this.overHold > 1.4) { this.overHold = 0; nag++; if (nag <= 3) { SL.say('wren', ['Let GO, Dad! I can do it!', 'Daaad. By MYSELF.', 'You\'re squashing me!'][nag - 1], { at: () => this.wrenHead() }); this.adjSoft({ freedom: -3 }, 'she felt held back'); } } }
          if (this.stumble >= 1) {
            this.stumble = 0; this.falls++;
            SL.audio && SL.audio.thump(0.6); cam.shake(0.3); SL.burst(this.wx + 0.4, 0.2, 24, { color: '#e7d2a6', speed: 3, life: 0.9, g: 8, size: 0.06 });
            this.wvx = 0; this.fallen = true; this.wy = 0;
            SL.say('wren', this.falls === 1 ? 'Ow... I got sand in my mouth.' : 'It pulled me OVER!', { at: () => this.wrenHead() });
            this.adjSoft({ trust: -4 }, 'she fell');
            yield 2.2; this.fallen = false;
            SL.say('cal', this.falls === 1 ? 'You\'re alright. Up you get.' : 'I should have grabbed you.', { at: () => this.calHead() });
          }
        }
        this.rig.down = true; this.rig.gx = this.wx + 6; SL.audio && SL.audio.thump(0.2);
        SL.say('wren', this.falls ? 'I flew it! Even when I fell!' : 'I flew it ALL BY MYSELF!', { at: () => this.wrenHead() });
        this.adjSoft({ freedom: 8 }, 'she felt free');
        if (!this.falls) this.adjSoft({ trust: 3 });
        this.knot = this.falls ? ['free', 'Overhand — she flew it, and fell, and flew it'] : ['warm', 'Bowline — she flew it by herself'];
      } else {
        SL.say('cal', 'When you\'re bigger. It pulls hard.', { at: () => this.calHead() });
        this.adjSoft({ freedom: -6, trust: 2 }, 'she felt held back');
        yield 2.2;
        this.wgoal = this.calX - 2.2; yield () => this.wgoal == null;
        this.wren.face = 1;
        SL.say('narr', 'She sat down in the sand and watched you fly it.');
        yield 3;
        SL.say('wren', '...Mum would have let me.', { at: () => this.wrenHead() });
        SL.audio && SL.audio.motif('isa');
        yield 3;
        SL.say('cal', '...She would.', { at: () => this.calHead() });
        yield 3;
        this.knot = ['held', 'Clove hitch — you kept the line'];
      }
      yield 2;
    },
    *beatHome() {
      this.mode = 'cal'; this.rig.down = true; this.rig.gx = this.calX + 3;
      this.gusts = 'off';
      SL.fade(1, 1); yield 1.2;
      this.pal = SL.Beach.GOLD; this.wind = new SL.Wind(3, 2); this.carry = true; this.walking = true;
      this.rig.hidden = true; this.wx = this.calX;
      SL.fade(0, 1.5);
      SL.audio && SL.audio.music({ root: 62, prog: [[0, 4, 7], [5, 9, 12], [9, 12, 16], [7, 11, 14]], bpm: 56, density: 0.2 });
      const self = this;
      const walker = SL.run((function* () { while (self.walking) { yield 0; self.calX += SL.dt * 1.1; self.walk += SL.dt * 1.1; if (Math.random() < SL.dt * 1.5) SL.audio && SL.audio.step(0.5); } })(), this);
      yield 1.5;
      SL.say('wren', 'Dad? Was Mum good at kites?', { at: () => this.wrenHead() }); yield 3.2;
      SL.say('cal', 'Your mum was good at anything that went up.', { at: () => this.calHead() }); yield 3.6;
      SL.say('wren', 'Is that why she went up the mountain?', { at: () => this.wrenHead() }); yield 3.6;
      SL.say('cal', '...Something like that.', { at: () => this.calHead() }); yield 3;
      SL.say('wren', 'When I\'m big I\'m going up too. Higher than the moon.', { at: () => this.wrenHead() }); yield 2;
      const ch = SL.choice({ hold: 'hold her tighter', release: 'let her dream', at: () => [this.calX, 3.2], win: 7, silent: { c: 'She said she\'d go higher than the moon. I didn\'t say a word.', w: 'Higher than the moon, I said. You didn\'t say no. I took that as yes.' } });
      yield ch;
      if (ch.result === 'hold') {
        SL.say('cal', 'Not too high. Promise me.', { at: () => this.calHead() });
        this.adjSoft({ trust: 2, freedom: -2 });
        yield 3; SL.say('wren', '...Promise.', { at: () => this.wrenHead() }); SL.flag('promise', true);
      } else {
        SL.say('narr', 'You say nothing. She hums the tune her mother used to hum.');
        SL.audio && SL.audio.motif('isa');
        this.adjSoft({ freedom: 2 });
        yield 3.5;
      }
      yield 3;
      SL.say('narr', 'She was asleep before the car.');
      yield 3;
      this.walking = false;
      SL.knot(SL.state, 1, this.knot[0], this.knot[1]);
    },
    logbook() {
      const F = SL.state.flags, falls = this.falls || 0, snaps = this.snaps || 0, n = x => x === 1 ? 'once' : x + ' times';
      return {
        lines: [
          F.gaveSpool ? (falls ? 'Let her hold the spool. It pulled her over ' + n(falls) + '. She got up every time.' : 'Let her hold the spool. She didn\'t let go once.') : 'Kept the spool. She watched from the sand.',
          F.star ? 'Touched a star with a two-pound kite. Venus, in the daytime. Isa would have laughed.' : snaps ? 'Snapped the line ' + n(snaps) + '. Should have let it run.' : 'Gull, cloud, moon. Never lost the kite once.',
          'She asked why Isa went up the mountain. I didn\'t tell her I went too.',
        ],
        remember: F.promise ? '"Not too high." She promised.' : F.gaveSpool ? 'She\'ll remember who held the spool.' : 'She\'ll remember who kept the spool.',
      };
    },
    adjSoft(d, text) { SL.adj(d, text, () => this.wrenHead()); },
    beats: [
      function* () { yield* this.beatLaunch(); },
      function* () { yield* this.beatWishes(); },
      function* () { yield* this.beatGive(); },
      function* () { if (!this.knot) this.knot = SL.flag('gaveSpool') ? ['warm', 'Bowline — she flew it by herself'] : ['held', 'Clove hitch — you kept the line']; yield* this.beatHome(); },
    ],
    dbg() { const k = this.rig.kite; return `wind ${this.wind.at(0).toFixed(1)} len ${k.len.toFixed(1)} alt ${k.alt.toFixed(1)} T ${k.T.toFixed(1)} th ${k.th.toFixed(2)} mode ${this.mode} stumble ${this.stumble.toFixed(2)}`; },
  });
})();
