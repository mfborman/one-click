// ch4.js — "Mainsheet": Wren (12) on the tiller, Cal on the mainsheet. Trim/ease against gusts, her calls, man overboard.
(function () {
  const SL = window.SL, A = SL.art, W = SL.W, H = SL.H, I = SL.input, cam = SL.cam;
  const HZ = 300, BX = 640, BY = 575, PX = 120; // horizon, boat waterline centre, px per metre
  const BRIGHT = { sky: ['#5d93c9', '#a9cbe0', '#e6eef0'], sea: ['#3f7f9a', '#1f4f6a'], gust: '#123448', isl: '#6f8f86', cloud: '#ffffff' };
  const SQUALL = { sky: ['#2f3a48', '#55606b', '#7d8790'], sea: ['#3b5560', '#1a2c34'], gust: '#0b1a20', isl: '#3e4c4c', cloud: '#9aa3aa' };

  SL.defChapter(4, {
    title: 'Mainsheet', sub: 'Wren is twelve. Her first race, on the tiller.',
    music: { root: 69, prog: [[0, 4, 7], [-2, 2, 5], [5, 9, 12], [0, 4, 7, 14]], bpm: 96, density: 0.42 },
    recap: ['Wren is twelve. Rigging the dinghy.', 'The club race. Wren calls the gusts.', 'A squall on the way home.', 'Wren is in the water.', 'Back at the harbour. Your hands won\'t stop shaking.'],
    setup(beat) {
      this.cal = A.Person(A.STYLE.cal, { s: 1, face: -1 });
      this.wren = A.Person(Object.assign({}, A.STYLE.wren, { coat: '#f2c14e', coat2: '#c99a2e' }), { s: 0.86, kid: 0.35, face: -1 });
      this.wren.st.hairLen = 4;
      this.boat = new SL.Boat(); this.boat.trim = 0.5;
      this.wind = new SL.Wind(8, 41); this.wind.speed = 12;
      this.pal = beat >= 2 ? SQUALL : BRIGHT; this.palT = beat >= 2 ? 1 : 0;
      this.rivals = [{ d: 0, v: 2.25, x: -1, col: '#3a6ea5' }, { d: 0, v: 2.6, x: 1, col: '#2e8b57' }]; // ~2.05 and ~2.37 m/s after noise: easing for all dark water (~2.3) is second, reading it well (~2.6) wins
      this.marks = []; this.dist = 0; this.goal = 0; this.rain = 0; this.flow = 0; this.safe = true; this.view = 'stern';
      this.callsF = 0; this.callsI = 0; this.caps = 0; this.call = null;
      this.mob = null;
    },
    calHead() { return this.view === 'stern' ? this.toWorld(-70, -150) : [this.cx || 0, 2.2]; },
    wrenHead() { return this.view === 'stern' ? this.toWorld(10, -140) : [this.mob ? this.mob.x : 0, 0.9]; },
    toWorld(lx, ly) { // boat-local px -> world for caption anchors (cam fixed at ppm=1 identity-ish)
      const ph = this.boat.phi, c = Math.cos(ph), s = Math.sin(ph);
      const sx = BX + lx * c - ly * s, sy = BY + lx * s + ly * c;
      return [(sx - W / 2) / cam.ppm + cam.x, -(sy - H / 2) / cam.ppm + cam.y];
    },
    update(dt) {
      if (this.view !== 'stern') { this.mobUpdate && this.mobUpdate(dt); return; }
      cam.set(0, 0, 1);
      const hold = I.down && !this.lock;
      this.wind.step(dt);
      const w = this.wind.at(0);
      const b = this.boat;
      if (!this.gustOn && w > this.wind.base + 3) { // a gust arriving lands: thump of wind, spray off the bow
        this.gustOn = true; cam.shake(0.12); SL.audio && SL.audio.whoosh(0.5);
        for (let i = 0; i < 12; i++) SL.emit({ x: BX + 110 + Math.random() * 40, y: BY - 14, vx: 60 + Math.random() * 160, vy: -180 - Math.random() * 160, g: -520, life: 0.7, size: 3.5, color: 'rgba(235,248,255,0.9)', layer: 2 });
      } else if (this.gustOn && w < this.wind.base + 1) this.gustOn = false;
      const sub = 4; for (let i = 0; i < sub; i++) { b.step(dt / sub, w, hold, 1.1); if (this.safe && b.phi > 0.7) { b.phi = 0.7; b.w = Math.min(0, b.w); } }
      this.dist += b.speed * dt; this.flow += b.speed * dt;
      for (const r of this.rivals) r.d += r.v * dt * (0.9 + 0.2 * SL.noise(SL.time * 0.3 + r.v));
      if (this.palGoal != null) { this.palT = SL.damp(this.palT, this.palGoal, 0.4, dt); this.pal = SL.lerpPal(BRIGHT, SQUALL, this.palT); }
      // spray
      if (b.speed > 2.2 && Math.random() < dt * b.speed * 3) SL.emit({ x: BX + 120 + Math.random() * 30, y: BY - 10, vx: 80 + Math.random() * 120, vy: -150 - Math.random() * 100, g: -500, life: 0.6, size: 3, color: 'rgba(235,248,255,0.8)', layer: 2 });
      if (this.rain > 0) for (let i = 0; i < this.rain * 8; i++) SL.emit({ type: 'streak', x: Math.random() * (W + 200) - 100, y: -10, vx: 120 + w * 10, vy: 900, life: 0.9, size: 1.2, color: 'rgba(200,215,230,0.5)', len: 0.03, layer: 2 });
      // audio
      const ah = this.wind.ahead(0), pre = ah && ah.amp > 0 && ah.d < 1.5 ? (1.5 - ah.d) * 0.15 : 0;
      if (SL.audio) { SL.audio.wind(0.2 + w / 30 + pre + this.rain * 0.2, w / 16); SL.audio.sea(0.4 + b.speed / 8); SL.audio.water(0.2 + b.speed / 10); SL.audio.creak(SL.clamp(b.trim * w / 14, 0, 1) * 0.8); SL.audio.lean(hold ? 0.5 : 0); }
      if (b.capsized && !this.capsizing) SL.run(this.capsize(), this);
    },
    *capsize() {
      this.capsizing = true; this.caps++;
      SL.audio && SL.audio.splash(1); cam.trauma = 0; SL.cam.shake(0.6);
      for (let i = 0; i < 40; i++) SL.emit({ x: BX + (Math.random() - 0.3) * 300, y: BY - 20, vx: (Math.random() - 0.3) * 300, vy: -200 - Math.random() * 300, g: -600, life: 1.2, size: 4, color: '#e8f6ff', layer: 2 });
      SL.say('wren', ['WE\'RE GOING OVER—', 'Not AGAIN!', 'DAD!'][Math.min(2, this.caps - 1)], { at: () => this.wrenHead() });
      yield 1.6;
      SL.say('narr', 'Over you go. Cold water, a lot of swearing, the boat righted again.'); yield 2.6;
      this.boat.capsized = false; this.boat.phi = 0.1; this.boat.w = 0; this.boat.speed = 0; this.boat.trim = 0.2;
      this.adjSoft({ trust: -3 }, 'she got a fright');
      SL.say('wren', this.caps > 1 ? 'You have to EASE when the dark water comes!' : 'Okay. Okay. Ease earlier.', { at: () => this.wrenHead() });
      this.capsizing = false;
    },
    // ---------------- drawing (stern view) ----------------
    draw(c) {
      if (this.view !== 'stern') { this.mobDraw(c); return; }
      const P = this.pal, b = this.boat, t = SL.time;
      c.save(); c.translate(cam.sx, cam.sy);
      A.sky(c, P.sky);
      for (let i = 0; i < 5; i++) A.cloud(c, ((i * 300 + t * 12) % (W + 400)) - 200, 70 + i * 40, 1, P.cloud, 0.5 + 0.1 * (i % 2), i + 50);
      // distant island/harbour grows with progress
      const pr = this.goal ? SL.clamp(this.dist / this.goal, 0, 1) : 0.2;
      c.fillStyle = P.isl; c.beginPath(); const iw = 160 + pr * 420, ih = 26 + pr * 70; c.ellipse(W * 0.55, HZ, iw, ih, 0, Math.PI, 0); c.fill();
      if (this.goal) { c.fillStyle = '#f2ece0'; c.fillRect(W * 0.55 + iw * 0.4, HZ - ih * 0.9 - 30 * (0.4 + pr), 8 + pr * 10, 30 * (0.4 + pr)); c.fillStyle = '#c4553e'; c.fillRect(W * 0.55 + iw * 0.4, HZ - ih * 0.9 - 30 * (0.4 + pr), 8 + pr * 10, 8); }
      // sea with perspective bands
      const g = c.createLinearGradient(0, HZ, 0, H); g.addColorStop(0, P.sea[0]); g.addColorStop(1, P.sea[1]); c.fillStyle = g; c.fillRect(0, HZ, W, H - HZ); this.seaG = g;
      // gust patches sweep in from the left (windward)
      for (const e of this.wind.ev) {
        const tf = -e.xf / this.wind.speed, tb = -(e.xf - e.len) / this.wind.speed; // seconds until front / back reach us
        const xf = BX - tf * 190, xb = BX - tb * 190;
        if (xf < -100 || xb > W + 400) continue;
        c.fillStyle = e.amp > 0 ? A.rgba(P.gust, 0.25 + Math.min(0.35, e.amp * 0.05)) : 'rgba(220,235,240,0.2)';
        c.beginPath(); c.moveTo(xb + 60, HZ + 2); c.lineTo(xf + 60, HZ + 2); c.lineTo(xf + (xf - BX) * 0.4, H); c.lineTo(xb + (xb - BX) * 0.4, H); c.fill();
        if (e.amp > 0) { c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.5; for (let k = 0; k < 9; k++) { const yy = HZ + 10 + k * k * 5, xx = xb + ((k * 97 + t * 200) % Math.max(30, xf - xb)); c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + 10 + k * 3, yy); c.stroke(); } }
      }
      // flowing wave lines (toward camera)
      c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 1.2;
      for (let k = 0; k < 26; k++) {
        const z = ((k * 7.3 - this.flow * 1.6) % 60 + 60) % 60, py = HZ + 2600 / (z + 6) - 30; if (py < HZ + 2 || py > H) continue;
        const sc = (py - HZ) / (H - HZ), xx = ((k * 211) % W - W / 2) * (0.3 + sc * 1.6) + W / 2;
        c.beginPath(); c.moveTo(xx, py); c.lineTo(xx + 20 + sc * 60, py); c.stroke();
      }
      // rivals on the horizon (ahead = smaller and higher)
      for (const r of this.rivals) {
        const ahead = r.d - this.dist, z = SL.clamp(ahead, -12, 80) + 20, sc = 18 / z;
        const x = BX + r.x * 900 * sc + (r.x > 0 ? 80 : -80), y = HZ + 2400 / (z * 2.2) - 10;
        if (ahead < -15) continue;
        c.fillStyle = '#f4f1ea'; c.beginPath(); c.moveTo(x, y - 260 * sc); c.lineTo(x, y - 30 * sc); c.lineTo(x + 120 * sc, y - 30 * sc); c.fill();
        c.fillStyle = r.col; c.fillRect(x - 50 * sc, y - 30 * sc, 120 * sc, 25 * sc);
      }
      // buoys passing
      for (const m of this.marks) { const z = m.d - this.dist; if (z < -3 || z > 70) continue; const zz = z + 6, sc = 30 / zz, x = BX + m.x * 300 * sc, y = HZ + 2600 / (zz) - 30; c.fillStyle = '#e8743b'; c.beginPath(); c.arc(x, y - 18 * sc, 14 * sc, 0, 6.283); c.fill(); c.fillStyle = '#fff'; c.fillRect(x - 14 * sc, y - 18 * sc, 28 * sc, 5 * sc); }
      this.drawBoat(c);
      SL.drawParticles(c, 2);
      // wake foam
      c.fillStyle = 'rgba(240,250,255,0.5)';
      for (let k = 0; k < 8; k++) { const f = ((this.flow * 2 + k * 0.6) % 4.8) / 4.8, y = BY + 10 + f * 160, sp = 110 + f * 260; c.globalAlpha = 0.5 * (1 - f); c.fillRect(BX - sp, y, 30, 3); c.fillRect(BX + sp - 30, y, 30, 3); }
      c.globalAlpha = 1;
      c.restore();
      A.vignette(c, 0.4); A.grain(c);
      this.drawCall(c);
    },
    drawBoat(c) {
      const b = this.boat, hold = I.down, ph = b.phi, t = SL.time;
      c.save(); c.translate(BX, BY + Math.sin(t * 2) * 3); c.rotate(ph);
      // boom & sail. eased = boom swings to leeward (right)
      const ease = 1 - b.trim, mastTop = -470, boomY = -110, bx = 40 + Math.sin(ease * 1.25) * 300, by = boomY + Math.cos(ease * 1.25) * 10;
      const luff = b.trim < 0.22 ? (0.22 - b.trim) * 5 : 0, belly = SL.clamp(this.wind.at(0) * (0.4 + b.trim) * 4, 10, 80);
      c.fillStyle = '#f4f1ea'; c.strokeStyle = 'rgba(60,60,70,0.35)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(0, mastTop);
      const mx = bx * 0.5 + belly * 0.6, my = (mastTop + by) / 2;
      for (let i = 1; i <= 12; i++) { const u = i / 12; const x = bx * u + Math.sin(u * Math.PI) * belly * 0.7 + (luff ? Math.sin(t * 30 + u * 9) * luff * 18 : 0); const y = mastTop + (by - mastTop) * u; c.lineTo(x, y); }
      c.lineTo(0, boomY); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#d0453a'; c.font = 'bold 38px ' + SL.FONT; c.textAlign = 'center'; c.fillText('7', bx * 0.32 + belly * 0.3, -250);
      c.strokeStyle = 'rgba(200,70,58,0.8)'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, -330); c.lineTo(bx * 0.45 + belly * 0.4, -230); c.stroke();
      // mast + boom
      c.strokeStyle = '#c9ccd2'; c.lineWidth = 8; c.beginPath(); c.moveTo(0, -20); c.lineTo(0, mastTop); c.stroke();
      c.strokeStyle = '#a6a9b0'; c.lineWidth = 7; c.beginPath(); c.moveTo(0, boomY); c.lineTo(bx, by); c.stroke();
      // mainsheet: boom end -> block -> Cal's hands
      const hx = -105 + (hold ? Math.sin(t * 16) * 4 : 0), hy = -72;
      c.strokeStyle = '#e9e1cf'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(bx * 0.85, by); c.lineTo(10, -28); c.lineTo(hx, hy); c.stroke();
      // hull from behind
      c.fillStyle = '#eef0f2'; c.beginPath(); c.moveTo(-140, -30); c.lineTo(140, -30); c.quadraticCurveTo(130, 40, 0, 52); c.quadraticCurveTo(-130, 40, -140, -30); c.fill();
      c.fillStyle = '#2d5d8a'; c.beginPath(); c.moveTo(-138, -20); c.lineTo(138, -20); c.lineTo(134, -6); c.lineTo(-134, -6); c.fill();
      c.fillStyle = '#7a5a40'; c.fillRect(-142, -34, 284, 7);
      // rudder + tiller
      c.fillStyle = '#5a4030'; c.fillRect(-6, -30, 12, 90);
      // crew (drawn in metres, y-up) hiking on the windward (left) side
      const hike = SL.clamp(ph * 1.2 + 0.25, 0.2, 0.9);
      c.save(); c.translate(0, -34); c.scale(PX * 0.75, -PX * 0.75);
      this.crew(c, hike, hx / (PX * 0.75), -(hy + 34) / (PX * 0.75));
      c.restore();
      c.restore();
      // water over the hull bottom
      c.fillStyle = this.seaG; c.globalAlpha = 0.9; c.beginPath(); c.moveTo(BX - 330, BY + 30);
      for (let x = -330; x <= 330; x += 15) c.lineTo(BX + x, BY + 8 + Math.sin(x * 0.05 + t * 3) * 4 + Math.pow(Math.abs(x) / 330, 3) * 22);
      c.lineTo(BX + 330, BY + 90); c.lineTo(BX - 330, BY + 90); c.fill(); c.globalAlpha = 1;
      c.strokeStyle = 'rgba(240,250,255,0.55)'; c.lineWidth = 2; c.beginPath();
      for (let x = -180; x <= 180; x += 15) { const yy = BY + 8 + Math.sin(x * 0.05 + t * 3) * 4; x === -180 ? c.moveTo(BX + x, yy) : c.lineTo(BX + x, yy); } c.stroke();
    },
    crew(c, hike, hx, hy) {
      // Cal on the left gunwale, leaning out; Wren behind him at the tiller
      const cal = this.cal, wren = this.wren;
      const s1 = -1.75, lean = -0.3 - hike * 0.7;
      wren.face = -1;
      const wx = -0.35, wl = -0.2 - hike * 0.5;
      wren.draw(c, { hip: [wx, 0.05], chest: [wx + Math.sin(wl) * 0.45, 0.05 + Math.cos(wl) * 0.45], head: [wx + Math.sin(wl) * 0.7, 0.05 + Math.cos(wl) * 0.7], hL: [0.05, 0.25], hR: [0.1, 0.3], fL: [0.35, -0.25], fR: [0.45, -0.2], kneeSgn: 1, elbowSgn: 1 });
      cal.draw(c, { hip: [s1 + 0.25, 0.05], chest: [s1 + 0.25 + Math.sin(lean) * 0.55, 0.05 + Math.cos(lean) * 0.55], head: [s1 + 0.25 + Math.sin(lean) * 0.85, 0.05 + Math.cos(lean) * 0.85], hL: [hx - 0.05, hy], hR: [hx + 0.08, hy - 0.04], fL: [s1 + 0.9, -0.25], fR: [s1 + 1.0, -0.2], kneeSgn: 1, elbowSgn: 1 });
    },
    // ---------------- Wren's calls ----------------
    *callLoop() {
      let n = 0, last = SL.time;
      while (this.calling) {
        yield 0;
        if (this.capsizing || SL.time - last < 4) continue;
        // she calls off the water: "Ease!" as real dark water nears, "Trim!" once it has gone and the sail is still out
        const ah = this.wind.ahead(0), gustSoon = !!(ah && ah.amp > 4 && ah.d < 2.2);
        const slack = this.wind.at(0) < this.wind.base + 1 && this.boat.trim < 0.45 && !(ah && ah.amp > 0 && ah.d < 3);
        if (!gustSoon && !slack && SL.time - last < 14) continue;
        last = SL.time;
        const wrong = n % 3 === 2; n++;
        let kind = gustSoon ? 'ease' : 'trim';
        if (wrong) kind = kind === 'ease' ? 'trim' : 'ease';
        SL.say('wren', kind === 'ease' ? ['Ease! Ease!', 'Let it out, Dad!', 'EASE!'][n % 3] : ['Trim! Pull it in!', 'Faster! Sheet in!', 'Trim, we\'re slow!'][n % 3], { at: () => this.wrenHead() });
        // she watches the next 2 s and goes by whichever she sees more of, pulling or letting out: one stray tap doesn't decide it
        const win = 2 * SL.assistK(), call = this.call = { kind, win, t: 0, held: 0, marks: [], verdict: null };
        while (call.t < win) { yield 0; call.t = Math.min(win, call.t + SL.dt); if (I.down) call.held += SL.dt; call.marks.push([call.t / win, I.down]); }
        const followed = kind === 'trim' ? call.held > win / 2 : call.held < win / 2;
        call.verdict = followed ? 'ok' : 'no'; call.vt = SL.time;
        yield 1.2;
        if (this.call === call) this.call = null;
        const ah2 = this.wind.at(0) > this.wind.base + 2 || this.boat.phi > 0.6;
        const right = kind === 'ease' ? (ah2 || gustSoon) : !gustSoon;
        if (followed) { this.callsF++; SL.flag('followed', (SL.flag('followed') || 0) + 1); if (right) this.adjSoft({ freedom: 2 }, 'she felt like a skipper'); else { SL.say('wren', 'Oops. That was the wrong call.', { at: () => this.wrenHead() }); this.adjSoft({ freedom: 1 }); } }
        else { this.callsI++; if (right) { SL.say('wren', 'Dad, I SAID ' + (kind === 'ease' ? 'ease!' : 'trim!'), { at: () => this.wrenHead() }); this.adjSoft({ freedom: -2 }, 'she felt ignored'); } else { SL.say('wren', 'Oh. You were right.', { at: () => this.wrenHead() }); this.adjSoft({ trust: 1 }); } }
      }
    },
    // her call on screen: the word, then 2 s of what you did (gold = pulled in, blue = let out) and her verdict
    drawCall(c) {
      const k = this.call; if (!k) return;
      const x = W / 2, y = 96, w = 300, ease = k.kind === 'ease', col = ease ? '#7fb2ff' : '#ffd48a';
      c.save(); c.globalAlpha = k.verdict ? SL.clamp(1.6 - (SL.time - k.vt), 0, 1) : 1;
      c.fillStyle = 'rgba(10,12,20,0.72)'; SL.rr(c, x - w / 2, y - 30, w, 64, 12); c.fill();
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '600 22px ' + SL.FONT; c.fillStyle = col;
      c.fillText(ease ? 'EASE! (let go)' : 'TRIM! (hold)', x, y - 12);
      const bx = x - 120, by = y + 10, bw = 240;
      c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(bx, by, bw, 10);
      let px = 0; for (const [u, d] of k.marks) { c.fillStyle = d ? '#ffd48a' : '#7fb2ff'; c.fillRect(bx + px * bw, by, Math.max(1, (u - px) * bw + 0.5), 10); px = u; }
      c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(bx + bw / 2 - 1, by - 3, 2, 16); // more than half decides it
      if (k.verdict) { c.font = '600 26px ' + SL.FONT; c.fillStyle = k.verdict === 'ok' ? '#9be07a' : '#ff8a6a'; c.fillText(k.verdict === 'ok' ? '✓' : '✗', bx + bw + 22, by + 5); }
      c.restore();
    },
    // weather: a quiet stretch, then one of several kinds of wind. k scales strength (squall > race > rig)
    weather(gap, k) {
      const self = this, add = (a, d, lead) => self.wind.add(a * k, d, lead * SL.assistK());
      return (function* () {
        yield 3 + Math.random() * 3;
        while (self.gusting) {
          const r = Math.random(); let span;
          if (r < 0.25) { add(2.5 + Math.random() * 1.5, 1.5 + Math.random(), 3); span = 2.5; } // a puff: faint water, sail through it
          else if (r < 0.6) { add(5 + Math.random() * 2.5, 2 + Math.random() * 1.5, 3); span = 3.5; } // a gust: ease
          else if (r < 0.78) { add(7 + Math.random() * 2, 3.5 + Math.random() * 1.5, 3); span = 5; } // a long hard one: stay eased till it's gone
          else { const a = 5 + Math.random() * 2, g2 = 1.4 + Math.random(); add(a, 1.6, 3); add(a + 1, 2, 4.6 + g2); span = 6; } // a double: trim in the gap, ease again
          yield span + gap[0] + Math.random() * (gap[1] - gap[0]);
        }
      })();
    },
    // ---------------- beats ----------------
    *beatRig() {
      this.safe = true; this.goal = 120; this.dist = 0;
      SL.say('narr', 'Saturday. The sailing club. Wren has been on the tiller all summer.'); yield 3;
      SL.say('narr', 'Since the raft she hasn\'t asked about her mum. Not once. You keep waiting.'); yield 3.4;
      SL.say('wren', 'I steer. You do the rope. Deal?', { at: () => this.wrenHead() }); yield 2.4;
      SL.say('cal', 'Deal, skipper.', { at: () => this.calHead() }); yield 1.4;
      // learn the sheet in flat water first: safe is on, so she can heel hard but never go over
      const b = this.boat;
      yield* SL.practice({ text: 'Hold Space: sheet in. She speeds up and leans over.', nudge: 'Press Space and keep holding it', done: () => I.down && b.trim > 0.9, need: 0.8, max: 30 });
      SL.say('wren', 'Whoa. FAST.', { at: () => this.wrenHead() });
      yield* SL.practice({ text: 'Let go: ease the sail. She slows and sits up.', nudge: 'Take your finger off Space', done: () => !I.down && b.trim < 0.35 && b.phi < 0.3, need: 0.5, max: 30 });
      SL.say('cal', 'See the dark water on the left? That\'s a gust coming.', { at: () => this.calHead() }); yield 2.2;
      for (let tries = 0; tries < 3; tries++) { // one gust to learn on before the loop starts: it heels her, but can't capsize her
        this.wind.add(6, 2.4, 4.5 * SL.assistK());
        let seen = false, passed = false, worst = 0;
        const got = yield* SL.practice({ text: 'A gust is coming (dark water). Let go before it hits.', nudge: 'When the dark water reaches the boat, keep OFF Space',
          done: () => { const on = this.wind.at(0) > this.wind.base + 2; if (on) { seen = true; worst = Math.max(worst, b.phi); } passed = seen && !on; return passed && worst < 0.6; },
          fail: () => passed && worst >= 0.6, max: 25 });
        if (got) { SL.say('wren', 'Flat as a table. Nice, Dad.', { at: () => this.wrenHead() }); yield 2; break; }
        SL.say('wren', 'We nearly went OVER! Ease when the dark water hits!', { at: () => this.wrenHead() }); yield 2.6;
      }
      SL.hint('HOLD Space: sheet in.   Let go: ease. Ease before the dark water.', 8);
      this.goal = this.dist + 60; // the free sail is measured from here: practising doesn't use it up
      this.gusting = true; SL.run(this.weather([8, 12], 0.85), this);
      yield () => this.dist > this.goal;
      this.gusting = false;
      SL.say('wren', 'Okay. Okay. We\'re fast. Race time.', { at: () => this.wrenHead() }); yield 2;
    },
    *beatRace() {
      this.safe = true; this.goal = 160;
      SL.say('narr', 'Three boats on the line, waiting for the gun.'); yield 2.4;
      SL.say('wren', 'I\'ll call it. Trim means pull. Ease means let go.', { at: () => this.wrenHead() }); yield 2.4;
      // her calls, tried before the gun: nothing is judged yet and she can't go over
      SL.say('wren', 'Trim! Pull it in!', { at: () => this.wrenHead() });
      yield* SL.practice({ text: 'Wren calls "Trim!": hold Space to sheet in.', nudge: 'Press Space and keep holding it', done: () => I.down && this.boat.trim > 0.85, need: 0.5, max: 25 });
      SL.say('wren', 'Ease! Ease!', { at: () => this.wrenHead() });
      yield* SL.practice({ text: 'Wren calls "Ease!": let go to ease the sail.', nudge: 'Take your finger off Space', done: () => !I.down && this.boat.trim < 0.4, need: 0.3, max: 25 });
      SL.say('cal', 'And if you call it wrong?', { at: () => this.calHead() }); yield 1.8;
      SL.say('wren', 'Then do what the water says. But I won\'t.', { at: () => this.wrenHead() }); yield 2.6;
      this.safe = false; this.dist = 0; this.rivals.forEach(r => r.d = 0);
      this.marks = [{ d: 55, x: 1.4 }, { d: 110, x: -1.4 }];
      SL.say('narr', 'The gun.'); SL.audio && SL.audio.thump(1); yield 1.5;
      this.gusting = true; SL.run(this.weather([6, 10], 1), this);
      this.calling = true; SL.run(this.callLoop(), this);
      SL.say('wren', 'I\'ll call the gusts! Do what I say!', { at: () => this.wrenHead() });
      yield () => this.dist > this.goal;
      this.gusting = false; this.calling = false;
      const place = 1 + this.rivals.filter(r => r.d > this.dist).length;
      SL.flag('racePlace', place);
      SL.audio && SL.audio.bell(place === 1 ? 7 : 2);
      SL.say('wren', place === 1 ? 'WE WON! Dad! We WON!' : place === 2 ? 'Second! Second\'s good! Right?' : 'Last. ...Next year.', { at: () => this.wrenHead() });
      if (place === 1) SL.audio && SL.audio.motif('wren', 1);
      yield 3;
      SL.say('cal', this.callsF >= this.callsI ? 'You called it well, skipper.' : 'We\'ll work on the calls.', { at: () => this.calHead() }); yield 2.4;
    },
    *beatSquall() {
      this.safe = false; this.dist = 0; this.goal = 130; this.palGoal = 1;
      SL.audio && SL.audio.music({ root: 62, prog: [[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-5, -1, 2]], bpm: 100, density: 0.3 });
      SL.say('narr', 'On the way home the sky goes the colour of a bruise.'); yield 3;
      SL.say('wren', 'Dad... that cloud is coming really fast.', { at: () => this.wrenHead() }); yield 2;
      this.rain = 1; this.wind.base = 9.5;
      this.gusting = true; SL.run(this.weather([4, 7], 1.1), this);
      this.calling = true; SL.run(this.callLoop(), this);
      yield () => this.dist > this.goal * 0.65;
      this.calling = false; this.gusting = false;
      yield () => !this.capsizing; // a capsize in progress finishes before the boom
      // the boom: scripted, so it can't capsize the boat (that would cost trust and talk over the overboard)
      this.safe = true;
      this.wind.add(10, 2.5, 1.2);
      SL.say('wren', 'GUST— DAD—', { at: () => this.wrenHead() });
      yield 1.4;
      SL.audio && SL.audio.thump(1); SL.audio && SL.audio.splash(1); cam.shake(0.8);
      SL.say('narr', 'The boom comes across. Wren is gone over the side.'); yield 2.2;
    },
    // ---------------- man overboard (side view) ----------------
    *beatOverboard() {
      this.view = 'side'; this.rain = 0.6; this.pal = SQUALL;
      this.cx = 0.2; this.mob = { x: -8.5, y: 0, v: -0.25, cold: 0, holdT: 0, phase: 0 }; this.throwRope = new SL.Rope(22); this.throwState = 'ready'; this.charge = 0; this.dist2 = 0;
      cam.set(-4.5, 1.5, 62);
      SL.audio && SL.audio.music({ root: 62, prog: [[0, 3, 7], [-4, 0, 3]], bpm: 70, density: 0.12 });
      SL.say('wren', 'DAD!', { at: () => this.wrenHead() }); yield 1.2;
      SL.say('cal', 'Hang on! Line coming!', { at: () => this.calHead() });
      // the first three throws are practice: she doesn't chill or drift, and they aren't counted
      let tries = 0, throws = 0, taught = false; this.drill = true;
      while (true) {
        this.throwState = 'ready'; this.charge = 0; this.charging = false;
        if (!taught) { // the wind-up stops growing while the tick shows, so the next panel isn't already too late
          const wound = yield* SL.practice({ text: 'Hold Space: wind up. A tick on the water shows where it lands.', nudge: 'Press Space and keep holding it', done: () => this.wait = this.charge > 0.3, fail: () => this.throwState === 'flying', max: 600 });
          this.wait = false;
          if (wound && this.throwState === 'charging') taught = yield* SL.practice({ text: 'Let go as the tick reaches her: the line flies.', nudge: 'Take your finger off Space', done: () => this.throwState !== 'ready' && this.throwState !== 'charging', max: 30 });
        }
        yield () => this.throwState === 'landed';
        throws++; if (!this.drill) tries++;
        const miss = this.land - this.mob.x;
        if (Math.abs(miss) < (1.1 + 0.4 * (throws - 1)) * SL.assistK()) break; // every miss widens the catch: a few throws, not two dozen
        SL.say('wren', miss > 0 ? 'Short! It\'s SHORT!' : 'Too far! Over me!', { at: () => this.wrenHead() });
        SL.say('cal', ['Again. Again.', 'Come on, come on...', 'Hold on, love!'][throws % 3], { at: () => this.calHead() });
        if (throws >= 3) this.drill = false;
        yield 1.6; this.throwState = 'reel'; yield 1.2;
      }
      SL.say('wren', 'Got it! I\'ve got it!', { at: () => this.wrenHead() });
      SL.flag('throwTries', Math.max(1, tries));
      yield 1;
      // haul with the swell, learnt first: she doesn't chill or slip back until it's done
      this.throwState = 'haul'; this.drill = true;
      SL.say('narr', 'The swell lifts her, then drops her.');
      yield* SL.practice({ text: 'Hold Space while the swell lifts her (gold): pull her in.', nudge: 'When she glows gold, press and hold Space', done: () => I.down && this.rising, need: 0.6, max: 25 });
      for (let k = 0; k < 3 && this.mob.x < -1.4; k++) {
        let slip = 0;
        const got = yield* SL.practice({ text: 'Let go as she drops (blue), or the rope slips.', nudge: 'When she glows blue, take your finger off Space', need: 0.5, max: 25,
          done: () => { if (I.down && !this.rising) slip += SL.dt; return !I.down && !this.rising || this.mob.x >= -1.4; }, fail: () => slip > 0.9 });
        if (got) break;
        SL.say('cal', 'Feel it slip? When she drops, let go.', { at: () => this.calHead() }); yield 2.2;
      }
      this.drill = false;
      SL.hint('Gold: hold and pull.   Blue: let go.', 8);
      while (this.mob.x < -1.4) yield 0;
      SL.clearHint();
      this.throwState = 'aboard';
      SL.say('narr', 'You get a hand on her life jacket and haul her over the side.'); yield 2.8;
      SL.say('narr', 'She\'s aboard. Your hands won\'t open. You have to tell them to.'); yield 3.2;
      const cold = this.mob.cold;
      if (cold < 0.45) { SL.say('wren', 'You got me. You got me.', { at: () => this.wrenHead() }); this.adjSoft({ trust: 6 }, 'you got her'); }
      else { SL.say('wren', '(teeth chattering) I c-couldn\'t feel my hands...', { at: () => this.wrenHead() }); this.adjSoft({ trust: 2 }); }
      yield 2.8;
    },
    mobUpdate(dt) {
      const m = this.mob, hold = I.down;
      m.phase += dt * 2.4; m.y = Math.sin(m.phase) * 0.35; if (!this.drill) m.cold = Math.min(1, m.cold + dt / 70);
      if (this.throwState === 'ready' || this.throwState === 'charging') {
        if (!this.drill) { m.x += m.v * dt * 0.4; m.x = Math.max(m.x, -11); }
        if (hold) { this.throwState = 'charging'; if (!this.wait) this.charge = Math.min(1.5, this.charge + dt / 2.2); }
        else if (this.throwState === 'charging') {
          // throw: projectile end of the rope
          const p = this.charge, v = 5 + p * 4.5, a = 0.75;
          this.proj = { x: this.cx - 0.2, y: 1.9, vx: -v * Math.cos(a), vy: v * Math.sin(a) };
          this.throwState = 'flying'; SL.audio && SL.audio.whoosh(0.6);
        }
      }
      if (this.throwState === 'flying') {
        const p = this.proj; p.vy -= 9.8 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.y <= m.y * 0.3) { this.land = p.x; this.throwState = 'landed'; SL.audio && SL.audio.splash(0.3); for (let i = 0; i < 8; i++) SL.emit({ x: p.x, y: 0, vx: (Math.random() - 0.5) * 2, vy: 1 + Math.random() * 2, g: 9, life: 0.6, size: 0.04, color: '#eef8ff' }); }
      }
      if (this.throwState === 'reel') { const p = this.proj; p.x = SL.damp(p.x, this.cx - 0.3, 3, dt); p.y = SL.damp(p.y, 1.6, 3, dt); }
      if (this.throwState === 'haul') {
        const rising = Math.cos(m.phase) > 0; // swell lifting her
        this.rising = rising;
        if (hold) { if (rising) { m.x += dt * 1.25; m.holdT += dt; } else { if (!this.drill) m.x -= dt * 0.9; m.slip = (m.slip || 0) + dt; if (Math.random() < dt * 10) SL.emit({ x: m.x + 0.2, y: 0.1, vx: 0, vy: 1.2, g: 6, life: 0.4, size: 0.03, color: '#eef8ff' }); } }
        SL.audio && SL.audio.reel(hold ? 0.8 : 0);
        this.proj.x = m.x + 0.25; this.proj.y = m.y + 0.5;
      }
      if (this.proj && this.throwState !== 'ready' && this.throwState !== 'charging') this.throwRope.step(dt, this.cx - 0.2, 1.75, this.proj.x, this.proj.y, Math.max(2, Math.hypot(this.proj.x - this.cx, this.proj.y - 1.7) * 1.05), { gravity: 9.8, floor: x => Math.sin(x * 1.3 + SL.time * 2) * 0.05 });
      if (Math.random() < dt * 12) SL.emit({ type: 'streak', x: cam.left() + Math.random() * 20, y: cam.top() + 1, vx: 3, vy: -18, life: 0.8, size: 0.02, color: 'rgba(200,215,230,0.5)', len: 0.04 });
      SL.audio && (SL.audio.wind(0.35, 0.5), SL.audio.sea(0.7));
      cam.target(-4.6, 1.3, 62);
    },
    mobDraw(c) {
      const P = SQUALL, t = SL.time, m = this.mob;
      A.sky(c, P.sky);
      for (let i = 0; i < 4; i++) A.cloud(c, ((i * 330 + t * 30) % (W + 400)) - 200, 60 + i * 30, 1.4, '#6b757e', 0.6, i + 70);
      cam.begin(c);
      const L = cam.left() - 1, R = cam.right() + 1, sw = x => Math.sin(x * 0.7 - m.phase) * 0.35 * (x < -1 ? 1 : 0.5) + Math.sin(x * 2.3 + t * 2) * 0.05;
      // boat side profile (right)
      const bxx = this.cx + 1.6, bob = Math.sin(t * 1.8) * 0.08;
      c.save(); c.translate(bxx, bob); c.rotate(Math.sin(t * 1.3) * 0.05);
      c.fillStyle = '#eef0f2'; c.beginPath(); c.moveTo(-2.2, 0.55); c.lineTo(2.4, 0.6); c.quadraticCurveTo(2.0, -0.3, 0.8, -0.35); c.lineTo(-2.0, -0.3); c.closePath(); c.fill();
      c.fillStyle = '#2d5d8a'; c.fillRect(-2.15, 0.25, 4.4, 0.12);
      c.strokeStyle = '#c9ccd2'; c.lineWidth = 0.08; c.beginPath(); c.moveTo(0.4, 0.6); c.lineTo(0.4, 5.5); c.stroke();
      c.fillStyle = 'rgba(244,241,234,0.9)'; c.beginPath(); c.moveTo(0.4, 5.4); for (let i = 0; i <= 10; i++) { const u = i / 10; c.lineTo(0.4 - 2.4 * u + Math.sin(t * 25 + u * 8) * 0.15, 5.4 - 4.5 * u); } c.lineTo(0.4, 0.9); c.fill();
      c.restore();
      // Cal at the stern
      const ch = this.charge, throwing = this.throwState === 'charging';
      const J = SL.pose.stand(this.cal, this.cx, 0.55 + bob, { lean: throwing ? 0.25 - ch * 0.2 : this.throwState === 'haul' ? 0.35 : 0.1, crouch: this.throwState === 'haul' ? 0.3 : 0.1, hR: throwing ? [this.cx + 0.5 + ch * 0.3, 2.1 + ch * 0.4] : [this.cx - 0.5, 1.8], hL: [this.cx - 0.45, 1.6] });
      this.cal.face = -1; this.cal.draw(c, J);
      if (throwing) { // power arc
        c.save(); c.lineWidth = 0.05; c.strokeStyle = 'rgba(255,212,138,0.8)'; c.beginPath(); c.arc(this.cx, 1.9, 1.1, Math.PI * 0.55, Math.PI * (0.55 + Math.min(1, ch / 1.5) * 0.6)); c.stroke();
        // where the line would land if you let go now: a faint tick on the water
        const v = 5 + ch * 4.5, vy = v * Math.sin(0.75), lx = this.cx - 0.2 - v * Math.cos(0.75) * (vy + Math.sqrt(vy * vy + 2 * 9.8 * 1.9)) / 9.8;
        c.strokeStyle = c.fillStyle = 'rgba(255,212,138,0.95)'; c.lineWidth = 0.08; c.beginPath(); c.moveTo(lx, -0.25); c.lineTo(lx, 0.8); c.stroke(); c.beginPath(); c.arc(lx, 0.85, 0.1, 0, 6.283); c.fill(); c.restore(); // the panels point at this: it must read in the rain
      }
      // throw rope
      if (this.proj && this.throwState !== 'ready' && this.throwState !== 'charging') A.rope(c, this.throwRope, 0.04, '#e9a23b', '#fff4d0', t);
      // Wren in the water
      const wy = m.y + sw(m.x) * 0.3;
      this.wren.face = 1; this.wren.vest = '#ff7a2a';
      const fl = Math.sin(t * 6) * 0.15;
      this.wren.draw(c, { hip: [m.x, wy - 0.5], chest: [m.x + 0.05, wy - 0.05], head: [m.x + 0.08, wy + 0.25], hL: [m.x + 0.5 + fl, wy + 0.35], hR: this.throwState === 'haul' ? [m.x + 0.3, wy + 0.5] : [m.x - 0.4 - fl, wy + 0.3], fL: [m.x - 0.2, wy - 1.1], fR: [m.x + 0.2, wy - 1.05], kneeSgn: 1, elbowSgn: -1 });
      // sea
      c.fillStyle = A.rgba('#2b4650', 0.88); c.beginPath(); c.moveTo(L, -5); for (let x = L; x <= R; x += 0.2) c.lineTo(x, sw(x)); c.lineTo(R, -5); c.fill();
      c.strokeStyle = 'rgba(230,240,245,0.6)'; c.lineWidth = 0.035; c.beginPath(); for (let x = L; x <= R; x += 0.2) { x === L ? c.moveTo(x, sw(x)) : c.lineTo(x, sw(x)); } c.stroke();
      // swell cue during the haul: a glow on her when the water lifts her
      if (this.throwState === 'haul') A.glow(c, m.x, wy, 1.2, this.rising ? '#ffd48a' : '#6a8cff', 0.35);
      SL.drawParticles(c);
      cam.end(c);
      A.vignette(c, 0.55); A.grain(c, 0.06);
    },
    *beatHarbour() {
      this.view = 'side'; this.rain = 0;
      if (this.mob) { SL.fade(1, 1); yield 1.1; } // resumed saves have no overboard scene to fade out of
      this.mobUpdate = dt => { cam.target(0, 1.2, 80); SL.audio && (SL.audio.wind(0.1, 0.2), SL.audio.sea(0.3)); };
      this.mobDraw = c => {
        A.sky(c, ['#2b2f4a', '#6b5a7a', '#d28f78']);
        cam.begin(c);
        c.fillStyle = '#3b4250'; c.fillRect(-20, -5, 40, 5);
        c.fillStyle = '#6b4a35'; c.fillRect(-3, 0.0, 6.5, 0.18);
        const by = 0.18;
        this.cal.face = 1; this.wren.face = -1; this.wren.vest = null; this.wren.towel = '#7d8fb3';
        this.cal.draw(c, { hip: [-0.6, by + 0.1], chest: [-0.55, by + 0.7], head: [-0.5, by + 0.95], hL: [-0.1, by + 0.6], hR: [-0.2, by + 0.5], fL: [-0.2, by - 0.45], fR: [-0.1, by - 0.5], kneeSgn: 1, elbowSgn: -1 });
        this.wren.draw(c, { hip: [0.35, by + 0.1], chest: [0.33, by + 0.6], head: [0.3, by + 0.83], hL: [0.15, by + 0.45], hR: [0.2, by + 0.4], fL: [0.0, by - 0.45], fR: [0.1, by - 0.5], kneeSgn: -1, elbowSgn: 1 });
        c.fillStyle = '#2a3440'; c.fillRect(-20, -5, 40, 4.92 + Math.sin(SL.time) * 0.03);
        cam.end(c);
        A.vignette(c, 0.5); A.grain(c);
      };
      cam.set(0, 1.2, 80);
      SL.fade(0, 1.4);
      yield 1.4;
      SL.say('wren', 'I wasn\'t scared.', { at: () => [0.3, 1.4] }); yield 2.4;
      SL.say('wren', 'Were you scared?', { at: () => [0.3, 1.4] }); yield 1;
      const ch = SL.choice({ hold: 'tell her the truth', release: 'say "No."', at: () => [-0.5, 2.0], win: 7, silent: { c: 'She asked if I was scared. I said "No." One word. My hands said the rest.', w: 'At the harbour you said "No." Just "No." Your hands were shaking.', gap: true } });
      yield ch;
      if (ch.result === 'hold') { SL.flag('admittedFear', true); SL.say('cal', 'I have never been so scared in my life.', { at: () => [-0.5, 1.4] }); yield 3; SL.say('wren', '...Me neither. I lied.', { at: () => [0.3, 1.4] }); this.adjSoft({ trust: 3 }, 'she felt close'); yield 2.6; }
      else { SL.flag('admittedFear', false); SL.say('cal', 'No.', { at: () => [-0.5, 1.4] }); yield 1.8; SL.say('wren', 'Liar. Your hands are still shaking.', { at: () => [0.3, 1.4] }); yield 2.8; }
      SL.say('wren', 'Dad? Were you there? When Mum fell?', { at: () => [0.3, 1.4] }); yield 2.8;
      SL.say('narr', 'You look at your hands. She waits. Then she doesn\'t.'); yield 3.4;
      SL.say('wren', 'Can we still sail next week?', { at: () => [0.3, 1.4] }); yield 2.6;
      SL.say('cal', 'Next week.', { at: () => [-0.5, 1.4] }); yield 2.4;
      const place = SL.flag('racePlace');
      SL.knot(SL.state, 4, this.caps >= 2 ? 'frayed' : this.callsF > this.callsI ? 'free' : 'held', this.callsF > this.callsI ? 'Cleat hitch — she called it, you followed' : 'Cleat hitch — you kept the sheet in your own hands');
      SL.flag('ch4caps', this.caps);
      void place;
    },
    logbook() {
      const F = SL.state.flags, place = F.racePlace, caps = this.caps || F.ch4caps || 0, tries = F.throwTries || 1;
      return {
        lines: [
          place ? (place === 1 ? 'Won the club race. She called the gusts.' : place === 2 ? 'Second in the club race. She says second\'s good.' : 'Last in the club race. Next year.') + (this.callsF > this.callsI ? ' I did what she said.' : this.callsI ? ' I overruled her more than I should have.' : '') : null,
          caps ? 'Capsized ' + (caps === 1 ? 'once' : caps + ' times') + '. Cold water. A lot of swearing.' : 'Never went over. Not once, not even in the squall.',
          'The boom took her over the side. ' + (tries <= 1 ? 'Reached her with the first throw.' : 'Took me ' + tries + ' throws to reach her.'),
        ],
        remember: F.admittedFear ? '"Me neither. I lied."' : 'She saw my hands shaking.',
      };
    },
    adjSoft(d, text) { SL.adj(d, text, () => this.wrenHead()); },
    beats: [
      function* () { yield* this.beatRig(); },
      function* () { yield* this.beatRace(); },
      function* () { this.rain = 0.6; yield* this.beatSquall(); },
      function* () { yield* this.beatOverboard(); },
      function* () { yield* this.beatHarbour(); },
    ],
    dbg() { const b = this.boat; return `view ${this.view} phi ${b.phi.toFixed(2)} trim ${b.trim.toFixed(2)} spd ${b.speed.toFixed(2)} dist ${this.dist.toFixed(0)}/${this.goal} wind ${this.wind.at(0).toFixed(1)} ${this.mob ? 'mob ' + this.mob.x.toFixed(1) + ' ' + this.throwState + ' ch ' + this.charge.toFixed(2) : ''}`; },
  });
})();
