// ch2.js — "Belay": Wren (8) on top-rope at the sea crag. Take in slack, catch slips, answer calls, lower her.
(function () {
  const SL = window.SL, A = SL.art, W = SL.W, H = SL.H, I = SL.input, cam = SL.cam;
  const DAY = { sky: ['#6fa7d3', '#bcd9e4', '#f2e2c0'], sun: '#fff2cf', sunX: 240, sunY: 110, sunR: 260, cloud: '#ffffff', ridges: ['#a9bfc9', '#8aa6a8', '#6e8c7f'], trees: '#4e6b55', ground: '#7c8a4e', dirt: '#8a7457' };
  const DUSK = { sky: ['#4a5a8c', '#d98f7a', '#f6c48d'], sun: '#ffc27a', sunX: 260, sunY: 420, sunR: 320, cloud: '#ffd2b0', ridges: ['#8c7d98', '#6d6580', '#4d5060'], trees: '#2f3640', ground: '#5d5a3a', dirt: '#6a5242' };

  SL.defChapter(2, {
    title: 'Belay', sub: 'Wren is eight. Her mother\'s crag.',
    music: { root: 67, prog: [[0, 4, 7, 11], [2, 5, 9, 12], [4, 7, 11, 14], [5, 9, 12, 16]], bpm: 76, density: 0.32 },
    recap: ['Wren is eight. Her first real climb.', 'Lowering her down the little wall.', 'Rope telephone: her mother\'s code. One word has no meaning.', 'The big route, with the roof.', 'The sun is going down. One more?', 'Walking out through the pines.'],
    setup(beat) {
      this.cal = A.Person(A.STYLE.cal, { s: 1, face: 1 });
      this.wren = A.Person(A.STYLE.wren, { s: 0.72, kid: 0.8, face: 1 });
      this.wren.st.hairLen = 4;
      this.wall = SL.Wall([[-1, 4.3], [2.5, 4.05], [4.45, 3.95], [4.55, 3.2], [4.95, 3.2], [5.0, 3.9], [7.5, 3.8], [8.8, 3.7], [9.7, 2.4], [12.9, 2.3]], { top: 12.9, seed: 8 });
      this.wall.addHolds(0.8, 12.6, 0.45);
      this.A1 = [this.wall.xs(7.3) - 0.15, 7.35]; this.A2 = [this.wall.xs(12.9) + 0.05, 13.05];
      this.An = this.A1;
      this.B = [1.25, 1.05]; this.calLift = 0; this.calT = 0;
      this.R = 0; this.mode = 'ground'; this.wy = 0.62; this.wx = 3.0; this.body = null; this.phase = 0;
      this.rope = SL.BelayRope();
      this.pal = beat >= 4 ? DUSK : DAY; this.palT = beat >= 4 ? 1 : 0;
      this.tele = new SL.Rope(26); this.peek = 0; this.teleRun = 0; SL.tug.reset();
      this.ev = []; this.fallY = 0; this.minY = 0; this.haulT = 0; this.haulN = 0; this.calls = 0; this.good = 0; this.hurt = 0;
      this.showGauge = beat === 0;
      this.placeGround(); cam.set(2.2, 3, 60);
    },
    placeGround() { this.mode = 'ground'; this.wy = 0.62; this.wx = this.wall.xs(0.5) - 0.6; this.R = this.need(this.wx, this.wy) + 1.2; },
    need(x, y) { const B = this.B, An = this.An; return Math.hypot(An[0] - B[0], An[1] - B[1]) + Math.hypot(An[0] - x, An[1] - y); },
    harness() {
      if (this.body) return [this.body.x, this.body.y];
      if (this.mode === 'climb' || this.mode === 'rest') return [this.wall.xs(this.wy) - 0.32 * this.wren.s, this.wy];
      if (this.mode === 'lower') return [this.wall.xs(this.wy) - 0.55 * this.wren.s, this.wy];
      return [this.wx, this.wy];
    },
    wrenHead() { const h = this.harness(); return [h[0], h[1] + 0.85]; },
    calHead() { return [0.9, 2.05 + this.calLift]; },
    update(dt) {
      const hold = I.down && !this.lock;
      this.calT += dt;
      const h = this.harness();
      let slack = this.R - this.need(h[0], h[1]);
      this.slack = slack; this.holding = hold;
      // ----- belayer -----
      if (this.mode === 'climb' || this.mode === 'rest' || this.mode === 'ground') {
        if (hold) {
          if (slack > 0) { const d = Math.min(1.35 * dt, slack); this.R -= d; this.rope.run += d * 3; SL.audio && SL.audio.reel(0.8); }
          else if (this.mode === 'climb') { this.haulT += dt; this.wy += 0.12 * dt; SL.audio && SL.audio.reel(0); }
        } else { SL.audio && SL.audio.reel(0); if (this.haulT > 0) this.haulT = Math.max(0, this.haulT - dt * 2); }
        if (this.haulT > 0.9 && this.mode === 'climb') {
          this.haulT = 0; this.haulN++;
          if (this.haulN <= 4) { SL.say('wren', ['Dad! You\'re pulling me up!', 'I\'m doing it MYSELF!', 'Stop HAULING me!', 'DAD.'][this.haulN - 1], { at: () => this.wrenHead() }); if (!this.practising) this.adjSoft({ freedom: -2 }, 'she felt hauled'); }
        }
      }
      // ----- Wren -----
      if (this.mode === 'climb') this.climbStep(dt, slack);
      else if (this.mode === 'lower') this.lowerStep(dt, hold);
      if (this.body) this.fallStep(dt, hold);
      if (this.calLift > 0) this.calLift = Math.max(0, this.calLift - dt * 0.8);
      // rope visuals
      const hh = this.harness(), s2 = this.R - this.need(hh[0], hh[1]);
      const B = [this.B[0] + (hold ? Math.sin(this.calT * 14) * 0.05 : 0), this.B[1] + this.calLift + (hold ? Math.sin(this.calT * 14) * 0.08 : 0)];
      this.rope.update(dt, B, this.An, hh[0], hh[1] + 0.05, this.body ? 0 : s2, { wallX: this.wall.xs(hh[1]) - 0.02, wallSide: 1 });
      // audio: tension creak only when loaded
      SL.audio && SL.audio.creak(this.body ? SL.clamp(this.body.T / 600, 0, 1) : this.mode === 'rest' ? 0.3 : 0);
      SL.audio && SL.audio.wind(0.12, 0.3);
      // palette / camera
      if (this.palGoal != null) { this.palT = SL.damp(this.palT, this.palGoal, 0.5, dt); this.pal = SL.lerpPal(DAY, DUSK, this.palT); }
      const wy = hh[1];
      const ppm = SL.clamp(H * 0.8 / (Math.max(wy, 2) + 3.2), 28, 66);
      cam.target(2.4, Math.max(H / 2 / ppm - 1.2, (wy + 1.2) / 2 + 0.6), ppm);
      if (this.mode === 'tele') this.teleStep(dt);
      SL.tug.update(dt);
    },
    // rope telephone: the rope's tail runs from Cal's hands along the grass to Wren behind the boulder
    teleStep(dt) {
      this.peek = Math.max(0, this.peek - dt);
      if (this.teleRun > 0) { this.teleRun = Math.max(0, this.teleRun - dt); this.wx = SL.lerp(-3.35, 1.9, this.teleRun / 1.6); }
      const a = this.calHand(), b = [this.wx + 0.15, 0.55 + (this.peek > 0 ? 0.3 : 0)], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      this.teleL = SL.damp(this.teleL || d + 0.5, d + (I.down ? 0.04 : 0.5), I.down ? 14 : 4, dt); // a tug pulls the sag out of it
      this.tele.step(dt, a[0], a[1], b[0], b[1], this.teleL, { floor: () => 0.03, damping: 0.97, iters: 18 });
      cam.target(-1.1, 2.3, 74);
    },
    calHand() { return [0.55, 1.05]; },
    climbStep(dt, slack) {
      const w = this.wren;
      if (this.event) return;
      // scripted events by height
      for (const e of this.ev) if (!e.done && this.wy >= e.y) { e.done = true; SL.run(this.handle(e), this); return; }
      if (this.wy >= this.topY) { this.atTop = true; return; }
      this.mt = (this.mt || 0) - dt;
      if (this.moving) {
        this.mp += dt / this.md; this.phase += dt / this.md * 0.5;
        const k = SL.ease.inOutSine(Math.min(1, this.mp));
        this.wy = this.my0 + (this.my1 - this.my0) * k;
        if (this.mp >= 1) { this.moving = false; this.mt = (0.25 + Math.random() * 0.9) / this.pace; if (Math.random() < 0.35) { SL.audio && SL.audio.chalk(); const hh = this.harness(); SL.burst(hh[0] + 0.25, hh[1] + 0.7, 5, { color: '#ffffff', speed: 0.4, life: 0.8, size: 0.04, a: 0.6 }); } }
      } else if (this.mt <= 0) {
        this.moving = true; this.mp = 0; this.my0 = this.wy; this.my1 = Math.min(this.topY, this.wy + 0.32 + Math.random() * 0.2); this.md = (0.55 + Math.random() * 0.35) / this.pace;
        SL.audio && SL.audio.step(0.4);
      }
    },
    *handle(e) {
      this.event = e;
      if (e.type === 'say') { SL.say(e.who || 'wren', e.text, { at: () => e.who === 'cal' ? this.calHead() : this.wrenHead() }); yield 0.5; }
      else if (e.type === 'slip') { yield* this.slip(e); }
      else if (e.type === 'slack') {
        SL.say('wren', e.text || 'Slack! I need to step down!', { at: () => this.wrenHead() }); SL.audio && SL.audio.note(1);
        let got = 0, t = 0, nag = false; this.practising = !!e.first; // a taught call can't haul her for holding on
        if (e.first) SL.run(SL.practice({ text: 'Let go: the rope pays out so she can step down.', done: () => got >= 0.6, fail: () => t >= 4.5 * SL.assistK() }), this);
        while (got < 0.6 && t < 4.5 * SL.assistK()) {
          yield 0; t += SL.dt;
          if (!I.down) { const d = 1.1 * SL.dt; got += d; this.R += d; this.wy -= d * 0.5; this.rope.run -= d * 3; }
          if (t > 2.2 * SL.assistK() && !nag) { nag = true; SL.say('wren', 'SLACK, Dad!', { at: () => this.wrenHead() }); }
        }
        if (got >= 0.6) { this.calls++; SL.say('wren', 'Thanks!', { at: () => this.wrenHead() }); this.adjSoft({ freedom: 2 }); SL.flag('ch2calls', (SL.flag('ch2calls') || 0) + 1); }
        else if (e.first) { SL.say('wren', 'SLACK means let go, Dad! I\'ll ask again.', { at: () => this.wrenHead() }); this.again(e); }
        else { this.adjSoft({ freedom: -3 }, 'she felt held back'); SL.say('wren', 'Never mind. I\'ll go up instead.', { at: () => this.wrenHead() }); }
        this.practising = false;
        yield 0.8;
      } else if (e.type === 'take') {
        SL.say('wren', e.text || 'Take! I want to rest!', { at: () => this.wrenHead() }); SL.audio && SL.audio.note(3);
        let t = 0, ok = 0, nag = false; this.practising = !!e.first;
        if (e.first) SL.run(SL.practice({ text: 'Hold Space: keep the rope tight so she can rest on it.', done: () => ok > 0.7, fail: () => t >= 5 * SL.assistK() }), this);
        while (t < 5 * SL.assistK()) {
          yield 0; t += SL.dt;
          if (this.slack < 0.12 && I.down) ok += SL.dt; else ok = Math.max(0, ok - SL.dt * 0.5);
          if (ok > 0.7) break;
          if (t > 2.6 * SL.assistK() && !nag) { nag = true; SL.say('wren', 'Dad! TAKE!', { at: () => this.wrenHead() }); }
        }
        if (ok > 0.7) {
          this.mode = 'rest'; this.calls++; SL.say('wren', 'Okay. Just... resting my arms.', { at: () => this.wrenHead() }); this.adjSoft({ trust: 3 }, 'she trusted the rope');
          yield 2.6; this.mode = 'climb';
          SL.say('cal', 'Whenever you\'re ready.', { at: () => this.calHead() });
        } else if (e.first) { SL.say('wren', 'TAKE means hold me tight, Dad! I\'ll ask again.', { at: () => this.wrenHead() }); this.again(e); }
        else { this.adjSoft({ trust: -3 }, 'she felt alone up there'); SL.say('wren', 'Fine. I\'ll just hang on.', { at: () => this.wrenHead() }); }
        this.practising = false;
        yield 0.6;
      }
      this.event = null;
    },
    // the first call of each kind is taught: a miss costs nothing and she asks again a little higher (three goes)
    again(e) { if ((e.tries = (e.tries || 1) + 1) <= 3) this.ev.push(Object.assign({}, e, { y: this.wy + 0.3, done: false })); },
    *slip(e) {
      // telegraph: shaking limbs, chalk, a squeak
      this.shake = 1; SL.audio && SL.audio.chalk();
      const hh = this.harness(); SL.burst(hh[0] + 0.3, hh[1] + 0.8, 10, { color: '#ffffff', speed: 0.8, life: 0.9, size: 0.05, a: 0.7 });
      if (e.text) SL.say('wren', e.text, { at: () => this.wrenHead() });
      yield 0.85 * SL.assistK();
      this.shake = 0;
      // fall!
      const h = this.harness();
      this.body = new SL.Body(h[0], h[1]); this.body.vx = -0.7; this.body.vy = 0.4;
      this.L = this.R - Math.hypot(this.An[0] - this.B[0], this.An[1] - this.B[1]);
      this.fallY = h[1]; this.minY = h[1]; this.fallT = 0; this.caught = false; this.peak = 0; this.ledgeHit = 0; this.decked = false;
      this.mode = 'fall'; SL.audio && SL.audio.whoosh(0.6); SL.audio && SL.audio.voice('wren', 4);
      this.fallDone = false; this.catchFx = false;
      yield () => this.fallDone;
      this.fallDone = false;
      const drop = this.fallY - this.minY;
      // grade the catch (a practice slip is only measured)
      if (e.practice) e.drop = drop;
      else if (this.ledgeHit || this.decked) { this.hurt++; SL.say('wren', this.decked ? 'OW! Dad... my leg...' : 'Ow! My knee hit the ledge!', { at: () => this.wrenHead() }); this.adjSoft({ trust: -6 }, 'she got hurt'); yield 2.6; SL.say('cal', 'I\'ve got you. I\'m sorry. Too much rope out.', { at: () => this.calHead() }); }
      else if (drop < 0.9) { this.good++; SL.say('wren', ['You caught me!', 'Whee! Again!', 'I didn\'t even go down!'][this.good % 3], { at: () => this.wrenHead() }); this.adjSoft({ trust: 3 }, 'she felt caught'); }
      else if (drop < 1.9) { SL.say('wren', 'That was... a lot of falling.', { at: () => this.wrenHead() }); this.adjSoft({ trust: -1 }); }
      else { this.hurt++; SL.say('wren', 'DAD! I fell SO far!', { at: () => this.wrenHead() }); this.adjSoft({ trust: -5 }, 'she felt dropped'); }
      yield 2.2;
      // back onto the rock
      const b = this.body; this.body = null;
      this.wy = Math.max(0.8, b.y); this.mode = 'climb';
      this.R = this.need(this.wall.xs(this.wy) - 0.32 * this.wren.s, this.wy) + Math.max(0, 0.05);
      SL.audio && SL.audio.step(0.6);
    },
    fallStep(dt, hold) {
      if (this.practising && this.fallY - this.body.y > 1) hold = true; // practice: Cal's brake hand stops her within a metre
      const b = this.body, An = this.An, d1 = Math.hypot(An[0] - this.B[0], An[1] - this.B[1]);
      const dist = Math.hypot(b.x - An[0], b.y - An[1]);
      // rope runs through Cal's hands unless he's holding
      if (!hold && !this.caught) { if (dist > this.L) { this.L = dist; } }
      if (hold && !this.caught && b.T > 30) { this.caught = true; }
      const prevY = b.y;
      const T = b.step(dt, An[0], An[1], this.L, { k: 900, c: 40, drag: 0.25 });
      this.R = this.L + d1;
      // ledge shelf (y 5.0, x 3.2..3.9)
      if (prevY >= 5.0 + 0.3 && b.y < 5.0 + 0.3 && b.x > 3.1 && b.x < 3.95) { b.y = 5.3; this.ledgeHit = Math.abs(b.vy); b.vy = 0; b.vx = -0.8; cam.shake(0.45); SL.audio && SL.audio.thump(0.8); }
      const xs = this.wall.xs(b.y) - 0.22;
      if (b.x > xs) { const imp = Math.abs(b.vx); b.x = xs; b.vx = -b.vx * 0.3; if (imp > 1.5) { cam.shake(imp * 0.08); SL.audio && SL.audio.thump(0.3); } }
      if (b.y < 0.55) { b.y = 0.55; if (b.vy < -2) { this.decked = true; cam.shake(0.6); SL.audio && SL.audio.thump(1); } b.vy = 0; b.vx *= 0.5; }
      this.minY = Math.min(this.minY, b.y);
      if (T > this.peak) this.peak = T;
      if (T > 60 && !this.catchFx) { this.catchFx = true; const k = SL.clamp(T / 900, 0.2, 1); cam.shake(0.2 + k * 0.4); SL.hitstop(0.05 + k * 0.05); SL.audio && SL.audio.thump(k); this.calLift = SL.clamp(T / 2500, 0.05, 0.3); SL.burst(this.B[0], this.B[1], 6, { color: '#f4d35e', speed: 1.2, life: 0.4, size: 0.03 }); }
      this.fallT += dt;
      if (this.fallT > 1.6 && Math.abs(b.vy) < 0.4 || this.fallT > 4) { this.fallDone = true; this.catchFx = false; this.mode = 'hang'; }
    },
    lowerStep(dt, hold) {
      const v0 = this.lv || 0;
      this.lv = hold ? Math.max(0, v0 - 7 * dt) : Math.min(this.lvMax || 3.2, v0 + 2.4 * dt);
      if (this.lvMax && this.wy < 6.3) this.lv = 0; // practising: Cal's brake hand keeps her well above the ledge
      this.R += this.lv * dt; this.rope.run += this.lv * dt * 3;
      const L = this.R - Math.hypot(this.An[0] - this.B[0], this.An[1] - this.B[1]), dx = this.An[0] - (this.wall.xs(this.wy) - 0.55 * this.wren.s);
      this.wy = this.An[1] - Math.sqrt(Math.max(0.01, L * L - dx * dx));
      SL.audio && SL.audio.reel(this.lv > 0.2 ? Math.min(1, this.lv / 2) : 0);
      if (!this.warned && this.wy < 6.0 && this.wy > 5.3 && this.lv > 1.0) { this.warned = true; SL.say('wren', 'Ledge! Slow!', { at: () => this.wrenHead() }); }
      if (this.wy < 5.3 && this.wy > 4.6 && this.lv > 2.0 && !this.bumped) {
        this.bumped = true; this.lv = 0.3;
        if (this.practising) SL.say('wren', 'Whoa! I nearly hit the ledge!', { at: () => this.wrenHead() }); // practice: Cal's brake hand stops her short
        else { cam.shake(0.3); SL.audio && SL.audio.thump(0.5); SL.say('wren', 'Ow! The ledge!', { at: () => this.wrenHead() }); this.adjSoft({ trust: -2 }, 'she hit the ledge'); }
      }
      if (this.wy <= 0.72) {
        this.wy = 0.72;
        if (this.lv > 1.2) { this.landHard = true; cam.shake(0.35); SL.audio && SL.audio.thump(0.6); }
        this.mode = 'landed'; this.lv = 0; this.wx = this.wall.xs(0.72) - 0.55 * this.wren.s;
      }
    },
    draw(c) {
      const P = this.pal;
      SL.crag(c, P, SL.time);
      cam.begin(c);
      // ground
      c.fillStyle = P.dirt; c.fillRect(-40, -6, 90, 6);
      c.fillStyle = P.ground; c.beginPath(); c.moveTo(-40, 0);
      for (let x = -40; x <= 50; x += 0.5) c.lineTo(x, 0.04 * Math.sin(x * 3.1) + 0.03 * Math.sin(x * 7.7)); c.lineTo(50, -0.4); c.lineTo(-40, -0.4); c.fill();
      this.wall.draw(c);
      // boulders + rope bag
      c.fillStyle = A.mix(P.dirt, '#000000', 0.15); c.beginPath(); c.ellipse(-2.2, 0.1, 0.9, 0.45, 0, 0, 6.283); c.fill();
      c.fillStyle = '#b6503c'; c.beginPath(); c.ellipse(0.0, 0.15, 0.32, 0.2, 0, 0, 6.283); c.fill();
      // grass tufts
      c.strokeStyle = A.mix(P.ground, '#ffffff', 0.15); c.lineWidth = 0.03;
      for (let i = 0; i < 40; i++) { const x = -8 + i * 0.37 + (i * 0.13 % 0.2); c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + 0.04, 0.12, x + 0.08 + Math.sin(SL.time * 2 + i) * 0.03, 0.22 + (i % 3) * 0.04); c.stroke(); }
      // Cal (belayer)
      const hold = this.holding, hh = this.harness();
      const up = [this.An[0] - this.B[0], this.An[1] - this.B[1]], ul = Math.hypot(up[0], up[1]);
      const gx = this.B[0] + up[0] / ul * 0.45, gy = this.B[1] + up[1] / ul * 0.45;
      const pull = hold ? Math.sin(this.calT * 14) : 0;
      if (this.mode === 'tele') { this.drawTele(c); SL.drawParticles(c); cam.end(c); A.vignette(c, 0.4); A.grain(c); SL.tug.draw(c); return; }
      const jc = SL.pose.stand(this.cal, 0.9, this.calLift, {
        lean: -0.08 - (this.body ? 0.15 : 0), crouch: 0.08 + (this.body ? 0.2 : 0),
        hR: [gx + pull * 0.08, gy + pull * 0.12], hL: [this.B[0] - 0.1, this.B[1] - 0.25 + this.calLift],
      });
      this.cal.draw(c, jc);
      // Wren
      const w = this.wren;
      let J;
      if (this.body) { w.face = 1; J = SL.pose.hang(w, this.body.x, this.body.y, SL.time); }
      else if (this.mode === 'climb') J = SL.pose.climb(w, this.wall, this.wy, this.phase, { shake: this.shake });
      else if (this.mode === 'rest' || this.mode === 'hang') { J = SL.pose.hang(w, hh[0], hh[1], SL.time); }
      else if (this.mode === 'lower') { const x = hh[0]; J = SL.pose.hang(w, x, this.wy, SL.time * 0.3, {}); J.fL = [this.wall.xs(this.wy - 0.3) - 0.05, this.wy - 0.3 + Math.sin(this.wy * 6) * 0.06]; J.fR = [this.wall.xs(this.wy - 0.4) - 0.05, this.wy - 0.4 - Math.sin(this.wy * 6) * 0.06]; }
      else J = SL.pose.stand(w, this.wx, 0, { hL: this.wavy ? [this.wx - 0.25, 1.2 + Math.sin(SL.time * 8) * 0.1] : null });
      w.draw(c, J);
      this.rope.draw(c);
      SL.drawParticles(c);
      cam.end(c);
      // slack gauge (diegetic-ish, near Cal's hands)
      if (this.showGauge || SL.settings.assist) this.drawGauge(c);
      A.vignette(c, 0.4); A.grain(c);
      SL.tug.draw(c);
    },
    drawTele(c) {
      const t = SL.time, h = this.calHand(), pull = I.down ? 0.08 : 0;
      this.cal.face = -1;
      this.cal.draw(c, SL.pose.stand(this.cal, 0.9, 0, { lean: 0.05 + pull, hR: [h[0] + pull, h[1]], hL: [h[0] + 0.12 + pull, h[1] - 0.06], nod: this.book ? 0.25 : 0 }));
      if (this.book) { c.fillStyle = '#7a4a2e'; c.fillRect(h[0] + 0.02, h[1] + 0.05, 0.22, 0.16); c.fillStyle = '#f3e6c8'; c.fillRect(h[0] + 0.04, h[1] + 0.07, 0.18, 0.12); }
      // Wren crouched behind the boulder; she pops up when she feels a tug
      const w = this.wren, hid = this.wx < -2.5 && this.teleRun <= 0, up = hid && this.peek > 0 ? 0.32 * Math.min(1, this.peek * 3) : 0;
      w.face = this.teleRun > 0 ? -1 : 1;
      w.draw(c, SL.pose.stand(w, this.wx, up, { crouch: hid ? 0.55 : 0, walk: this.teleRun * 14, walkAmp: this.teleRun > 0 ? 1 : 0, hR: hid ? [this.wx + 0.18, 0.6 + up] : null, hL: up ? [this.wx - 0.2, 1.05 + up + Math.sin(t * 12) * 0.05] : null }));
      A.rope(c, this.tele, 0.045, '#2f7fc1', '#f4d35e', 0);
      const bx = -3.0;
      c.fillStyle = A.mix(this.pal.dirt, '#000000', 0.25); c.beginPath(); c.ellipse(bx + 0.05, 0.05, 1.05, 0.22, 0, 0, 6.283); c.fill();
      c.fillStyle = '#8d8174'; c.beginPath(); c.moveTo(bx - 0.95, 0); c.quadraticCurveTo(bx - 1.0, 0.95, bx - 0.2, 1.08); c.quadraticCurveTo(bx + 0.6, 1.12, bx + 0.9, 0.55); c.quadraticCurveTo(bx + 1.0, 0.1, bx + 0.85, 0); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.12)'; c.beginPath(); c.ellipse(bx - 0.35, 0.85, 0.35, 0.12, -0.3, 0, 6.283); c.fill();
      c.fillStyle = A.rgba('#a7b07a', 0.5); c.beginPath(); c.ellipse(bx + 0.45, 0.4, 0.22, 0.1, 0.4, 0, 6.283); c.fill();
      // her score, scratched in the dirt with a stick
      if (this.score) { c.strokeStyle = 'rgba(60,40,25,0.7)'; c.lineWidth = 0.03; for (let i = 0; i < this.score; i++) { c.beginPath(); c.moveTo(-1.6 + i * 0.12, 0.02); c.lineTo(-1.58 + i * 0.12, 0.2); c.stroke(); } }
    },
    drawGauge(c) {
      const p = cam.toScreen(this.B[0] - 0.6, this.B[1] + 0.2), s = SL.clamp(this.slack || 0, -0.3, 2.2);
      const x = p[0] - 30, y = p[1];
      c.save(); c.lineCap = 'round';
      c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.moveTo(x, y + 60); c.lineTo(x, y - 60); c.stroke();
      c.strokeStyle = 'rgba(140,220,150,0.7)'; c.beginPath(); c.moveTo(x, y + 60 - 120 * (0.1 + 0.3) / 2.5); c.lineTo(x, y + 60 - 120 * (0.8 + 0.3) / 2.5); c.stroke();
      const yy = y + 60 - 120 * (s + 0.3) / 2.5;
      c.fillStyle = s > 1.1 ? '#ff7a5c' : s < 0.05 ? '#a9c6ff' : '#fff3dc'; c.beginPath(); c.arc(x, yy, 6, 0, 6.283); c.fill();
      c.font = 'italic 14px ' + SL.FONT; c.fillStyle = 'rgba(255,245,230,0.8)'; c.textAlign = 'center'; c.fillText('slack', x, y + 78);
      c.restore();
    },
    // ----- beat helpers -----
    route(topY, anchor, events, pace) {
      this.An = anchor; this.topY = topY; this.ev = events; this.pace = pace || 1; this.atTop = false; this.mode = 'climb'; this.wy = 0.95; this.moving = false; this.mt = 0.6; this.haulN = 0;
      this.R = this.need(this.wall.xs(this.wy) - 0.32 * this.wren.s, this.wy) + 0.15;
    },
    *lowerSeq(first) {
      this.mode = 'rest'; yield 0.6;
      SL.say('wren', first ? 'Okay! Lower me! Slowly!' : 'Lower me, please!', { at: () => this.wrenHead() });
      yield 1;
      this.mode = 'lower'; this.lv = 0; this.bumped = false; this.warned = false; this.landHard = false;
      { const x = this.wall.xs(this.wy) - 0.55 * this.wren.s; this.R = this.need(x, this.wy); }
      if (first) yield* this.lowerPractice();
      yield () => this.mode === 'landed';
      SL.clearHint();
      if (this.landHard) { SL.say('wren', 'Oof! Bumpy landing.', { at: () => this.wrenHead() }); this.adjSoft({ trust: -1 }); }
      else { SL.say('wren', 'Soft as a cloud!', { at: () => this.wrenHead() }); this.adjSoft({ trust: 1 }); }
      this.wx = this.harness()[0] - 0.2; this.mode = 'ground'; this.wy = 0.2;
      yield 1.5;
    },
    // the button means something new: practise it slowly above the ledge, then pass the ledge once where a bump costs nothing
    *lowerPractice() {
      this.practising = true; this.lvMax = 0.5;
      yield* SL.practice({ text: 'Let go: the rope runs and she comes down.', nudge: 'Take your finger off Space', done: () => !I.down && this.lv > 0.3, max: 30 });
      yield* SL.practice({ text: 'Hold Space: brake. She stops on the rope.', nudge: 'Press Space and keep holding it', done: () => I.down && this.lv < 0.05, need: 0.4, max: 30 });
      this.lvMax = null;
      SL.say('wren', 'There\'s a ledge halfway! Slow down for it!', { at: () => this.wrenHead() });
      for (let tries = 0; tries < 3; tries++) {
        const got = yield* SL.practice({ text: 'Let her down past the ledge. Hold to slow her before it.', nudge: 'Let go to lower her. Hold Space as she nears the ledge',
          done: () => this.wy < 4.6, fail: () => this.bumped, max: 40 });
        if (got || tries === 2) break;
        SL.say('cal', 'Too fast. Up you come. Brake before the ledge, not on it.', { at: () => this.calHead() });
        this.lock = true;
        for (let t = 0; t < 1.6; t += SL.dt) { this.lv = 0; this.R -= SL.dt * 0.8; yield 0; } // haul her back above the ledge
        this.lock = false; this.bumped = false; this.warned = false;
      }
      this.practising = false;
      SL.hint('Hold to slow her before her feet touch the ground.', 6);
    },
    *beatTieIn() {
      this.mode = 'ground'; this.wx = 2.4;
      SL.say('narr', 'Summer. The sea crag your wife loved.');
      yield 3.5;
      SL.say('wren', 'Is it a good knot?', { at: () => this.wrenHead() }); yield 2.2;
      SL.say('cal', 'Figure eight. Your mum\'s knot. It doesn\'t come undone.', { at: () => this.calHead() }); yield 3.4;
      SL.say('wren', 'Never ever?', { at: () => this.wrenHead() }); yield 1.8;
      SL.say('cal', 'Never ever. Up you go.', { at: () => this.calHead() }); yield 2;
      // learn the rope on the bottom of the wall with nothing at stake: hauling costs nothing and Cal's brake hand stops any slip
      this.route(1.75, this.A1, [], 0.85); this.practising = true;
      yield () => this.atTop;
      SL.say('wren', 'Dad! The rope\'s all floppy!', { at: () => this.wrenHead() });
      yield* SL.practice({ text: 'Hold Space: take in the slack. The rope goes snug.', nudge: 'Press Space and keep holding it', done: () => I.down && this.slack < 0.15, max: 40 });
      yield* SL.practice({ text: 'Let go once it\'s snug. Holding a tight rope hauls her up.', nudge: 'Take your finger off Space', done: () => !I.down, need: 1, max: 30 });
      SL.say('wren', 'Don\'t look down, right?', { at: () => this.wrenHead() }); yield 2;
      SL.say('cal', 'Look wherever you like. I\'ve got you.', { at: () => this.calHead() }); yield 2.2;
      for (let tries = 0; tries < 3; tries++) { // one slip to learn on: it is telegraphed, and the fall is measured, not graded
        const e = { y: this.wy + 0.4, type: 'slip', practice: true, text: tries ? 'Whoa— again—' : 'Whoa— my foot—' };
        this.ev = [e]; this.topY = 6.9; this.atTop = false;
        const got = yield* SL.practice({ text: 'Take in as she climbs. If she shakes, hold Space: the rope catches her.', nudge: 'When she shakes, press Space and hold it',
          done: () => e.drop < 0.9, fail: () => e.drop >= 0.9, max: 30 });
        yield () => !this.event;
        if (got) { SL.say('wren', 'You caught me! I hardly even moved!', { at: () => this.wrenHead() }); yield 1.6; break; }
        SL.say('cal', 'Too much rope ran. Hold the moment she shakes.', { at: () => this.calHead() }); yield 2.4;
      }
      this.practising = false; this.haulN = 0;
      this.ev = [{ y: 4.0, type: 'slip', text: 'Dad, my foot—' }, { y: 6.0, type: 'say', text: 'I\'m nearly at the shiny ring!' }];
      SL.hint('Keep the slack small — if she slips, you must be holding.', 7);
      yield () => this.atTop;
      this.showGauge = false;
      SL.say('wren', 'I touched it! I touched the ring!', { at: () => this.wrenHead() }); SL.audio && SL.audio.motif('wren');
      yield 2.4;
    },
    *beatLower1() {
      if (this.mode !== 'climb' && this.mode !== 'rest') { this.route(6.9, this.A1, [], 1); this.wy = 6.9; this.atTop = true; this.R = this.need(this.harness()[0], this.wy); }
      yield* this.lowerSeq(true);
    },
    // ---- rope telephone: Isa's tug code (taught, practised, a first question, and one word with no meaning) ----
    *teach(wd, how, line, done) {
      for (let tries = 0; tries < 3; tries++) {
        const a = SL.tug.ask({ win: 12, quiet: true });
        yield* SL.practice({ text: 'Send ' + wd + ': ' + how, done: () => a.result === wd, fail: () => !!a.result && a.result !== wd, max: 30 });
        yield a;
        if (a.result === wd) { this.peek = 2.2; SL.audio && SL.audio.motif('wren', 1); SL.say('wren', done, { at: () => this.wrenHead() }); yield 2.2; return true; }
        SL.say('wren', a.result === 'silence' ? (a.tried ? 'Huh? That was gobbledygook!' : ['Dad? Did you fall asleep?', 'Daaad. Tug the rope!'][tries % 2]) : 'That\'s not ' + wd + ', that\'s ' + a.result + '!', { at: () => this.wrenHead() });
        yield 2; if (tries < 2) { SL.say('cal', line, { at: () => this.calHead() }); yield 2; }
      }
      SL.say('wren', 'You\'re rubbish at this. Mum was probably MUCH better.', { at: () => this.wrenHead() }); yield 2.4;
      return false;
    },
    *beatCode() {
      this.mode = 'tele'; this.wx = 1.9; this.wy = 0.62; this.book = true; this.score = 0;
      SL.say('narr', 'In the rope bag she finds Isa\'s journal. At the back: dots and dashes, and words.'); yield 3.6;
      SL.say('wren', 'Is it a SECRET CODE?', { at: () => this.wrenHead() }); yield 2;
      SL.say('cal', 'Your mum\'s. Rope tugs. For when the wind eats your voice.', { at: () => this.calHead() }); yield 3.8;
      SL.tug.learn('SAFE', 'OK?', 'TAKE');
      SL.say('wren', 'Rope telephone! I\'m hiding behind the big rock. Don\'t peek!', { at: () => this.wrenHead() });
      this.teleRun = 1.6; yield 2.2;
      this.book = false;
      SL.tug.begin({ rope: this.tele, coach: true, onWord: w => { this.peek = 1.5; if (w === 'HERE') SL.say('wren', 'Ooh, the mystery one!', { at: () => this.wrenHead() }); } });
      SL.hint('Space is the rope now. Tap = short tug ·   Hold = long tug —   Pause = end of a word.', 7);
      SL.say('cal', 'SAFE is three short tugs. It means: I\'m safe. I\'m fine.', { at: () => this.calHead() }); yield 3.4;
      let ok = 0;
      if (yield* this.teach('SAFE', 'tap, tap, tap. Then wait.', 'Three short ones. Tap, tap, tap. Then wait.', 'I FELT it! Three! Like a fish biting!')) ok++;
      SL.say('wren', 'Now mine. Did you feel it?', { at: () => this.wrenHead() }); yield SL.tug.send('SAFE'); yield 1;
      SL.say('cal', 'TAKE is two long ones. Hold each one till the rope creaks.', { at: () => this.calHead() }); yield 3.2;
      if (yield* this.teach('TAKE', 'two long holds. Then wait.', 'Two long ones. Hold... let go. Hold... let go.', 'Grrr. TAKE is a grumpy one.')) ok++;
      yield SL.tug.send('TAKE'); yield 0.6;
      // her first question: a question always gets an answer
      SL.say('wren', 'Now I ask YOU one! You have to answer!', { at: () => this.wrenHead() }); yield 1.8;
      const q = SL.tug.ask({ q: 'OK?', win: 9, silence: { id: 'tug:2:first', c: 'Behind the rock she tugged OK? at me. I didn\'t answer. She was eight.', w: 'When I was eight I asked you OK? on the rope, and you didn\'t answer.' } });
      SL.hint('OK? (· ·) is a question. Answer it — SAFE means yes.', 8);
      yield q; SL.clearHint();
      if (q.result === 'SAFE') { this.peek = 2; SL.say('wren', 'You\'re SAFE! Good. Me too.', { at: () => this.wrenHead() }); this.adjSoft({ trust: 2 }, 'you answered her on the rope'); }
      else if (q.result === 'silence' && q.tried) { SL.say('wren', 'Huh? That was gobbledygook! ...I\'ll count it as a yes.', { at: () => this.wrenHead() }); }
      else if (q.result === 'silence') { SL.say('wren', 'DAD. A question ALWAYS gets an answer. That\'s the rule.', { at: () => this.wrenHead() }); yield 2.6; SL.say('cal', 'Who made that rule?', { at: () => this.calHead() }); yield 1.6; SL.say('wren', 'Me. Just now.', { at: () => this.wrenHead() }); this.adjSoft({ trust: -2 }, 'you left her question hanging'); }
      else { this.peek = 2; SL.say('wren', q.result === 'TAKE' ? 'TAKE? You want a hug? ...Later. I\'m busy.' : q.result + '? That\'s a funny answer. Okay!', { at: () => this.wrenHead() }); this.adjSoft({ trust: 1 }); }
      yield 2.4;
      // the copying game: she tugs, you tug it back
      SL.say('wren', 'Copy me! Fast! I\'m scratching the score in the dirt.', { at: () => this.wrenHead() }); yield 2.2;
      for (const wd of ['TAKE', 'SAFE', 'OK?', 'SAFE']) {
        yield SL.tug.send(wd);
        const a = SL.tug.ask({ win: 6, quiet: true }); yield a;
        if (a.result === wd) { this.score++; this.peek = 1.2; SL.audio && SL.audio.bell(5 + this.score); SL.whisper(['one!', 'two!', 'three!', 'FOUR!'][this.score - 1], () => this.wrenHead(), '#ffd9b0'); }
        else SL.say('wren', a.result === 'silence' ? (a.tried ? 'Huh? Gobbledygook!' : 'Too slow!') : 'Nope! That was ' + wd + '!', { at: () => this.wrenHead() });
        yield 0.8;
      }
      SL.flag('ch2code', { taught: ok, score: this.score });
      SL.say('wren', this.score >= 3 ? 'You\'re REALLY good at this.' : this.score >= 1 ? 'Not bad. For a dad.' : 'Zero. You got ZERO, Dad.', { at: () => this.wrenHead() }); if (this.score >= 3) this.adjSoft({ trust: 1 }, 'you played her game');
      yield 2.4;
      // the last line in the book
      SL.tug.learn('HERE');
      SL.say('wren', 'What\'s the last one? Short, short, long. It hasn\'t got a word.', { at: () => this.wrenHead() }); yield 3;
      SL.say('cal', 'That one was just hers. Hers and mine.', { at: () => this.calHead() }); yield 2.4;
      SL.say('narr', 'You haven\'t felt it come up a rope in five years.'); yield 3;
      SL.say('wren', 'What did it mean?', { at: () => this.wrenHead() }); yield 1.4;
      SL.hint('Send it to her?   · · —   Or say nothing.', 8);
      const h = SL.tug.ask({ win: 8, quiet: true }); yield h; SL.clearHint();
      if (h.result === 'HERE') {
        SL.flag('ch2here', true); this.peek = 3;
        SL.say('narr', 'Short, short, long. Behind the rock, she goes very quiet.'); yield 3;
        SL.say('wren', 'I felt it. I don\'t know what it means. But I felt it.', { at: () => this.wrenHead() }); this.adjSoft({ trust: 2 }, 'you sent her Isa\'s word'); yield 3.2;
      } else {
        SL.flag('ch2here', false);
        SL.say('cal', 'Ask me when you\'re older.', { at: () => this.calHead() }); yield 2.2;
        SL.say('wren', 'I AM older. I\'m eight.', { at: () => this.wrenHead() }); yield 2.4;
      }
      SL.tug.end();
      SL.say('wren', 'Okay. The big one now. The one with the roof.', { at: () => this.wrenHead() });
      SL.fade(1, 0.8); yield 0.9;
      this.mode = 'ground'; this.wx = 2.2; SL.fade(0, 0.8); yield 0.6;
    },
    *beatBigOne() {
      this.mode = 'ground'; this.wx = 2.2; this.wren.face = 1;
      SL.say('wren', 'That one. The big one with the roof.', { at: () => this.wrenHead() }); yield 2.6;
      SL.say('cal', 'That\'s a grown-up route.', { at: () => this.calHead() }); yield 2;
      SL.say('wren', 'I\'m a grown-up girl.', { at: () => this.wrenHead() }); yield 2.2;
      this.route(12.5, this.A2, [
        { y: 2.0, type: 'slack', first: true, text: 'Slack! I need to step down — wrong foot!' },
        { y: 5.6, type: 'slip', text: 'It\'s slippy—' },
        { y: 8.3, type: 'take', first: true, text: 'Take! Take! I\'m scared of the roof.' },
        { y: 9.5, type: 'slip', text: 'Dad, I can\'t hold it—' },
        { y: 11.2, type: 'say', text: 'I can see the SEA, Dad!' },
      ], 1);
      yield () => this.atTop;
      SL.audio && SL.audio.bell(7); SL.audio && SL.audio.motif('wren', 1);
      SL.say('wren', 'I DID THE BIG ONE!', { at: () => this.wrenHead() }); yield 2.6;
      SL.say('cal', '(Isa, are you seeing this?)', { at: () => this.calHead(), small: true }); yield 2.4;
      yield* this.lowerSeq(false);
    },
    *beatOneMore() {
      this.palGoal = 1; this.mode = 'ground'; this.wx = 2.0;
      SL.say('narr', 'The sun is going down behind the sea.'); yield 2.5;
      SL.say('wren', 'One more. Please. Just one more. The pointy one.', { at: () => this.wrenHead() }); yield 2;
      const ch = SL.choice({ hold: 'pack the rope away', release: 'one more', at: () => [1.6, 3.0], win: 7 });
      yield ch;
      if (ch.result === 'release') {
        SL.flag('oneMore', true);
        SL.say('cal', 'One more. Quick, before the light goes.', { at: () => this.calHead() }); this.adjSoft({ freedom: 4 }, 'she felt trusted');
        yield 2;
        this.route(12.5, this.A2, [
          { y: 3.1, type: 'slip', text: 'Tired arms—' },
          { y: 6.5, type: 'slack', text: 'Slack, I\'m going left!' },
          { y: 9.9, type: 'slip', text: 'Oh no oh no—' },
          { y: 12.0, type: 'say', text: 'The whole sea is orange...' },
        ], 1.25);
        yield () => this.atTop;
        SL.say('wren', 'Dad. You can see the whole world from here.', { at: () => this.wrenHead() }); SL.audio && SL.audio.motif('isa');
        yield 3;
        yield* this.lowerSeq(false);
      } else {
        SL.flag('oneMore', false);
        SL.say('cal', 'Not today. The light\'s going.', { at: () => this.calHead() }); this.adjSoft({ freedom: -4 }, 'she felt held back');
        yield 2.4;
        SL.say('wren', 'You ALWAYS say not today.', { at: () => this.wrenHead() }); yield 2.6;
      }
    },
    *beatWalkOut() {
      this.mode = 'ground';
      SL.fade(1, 1); yield 1.1; this.walkOut = true; SL.fade(0, 1);
      SL.say('wren', 'Did Mum climb here?', { at: () => this.wrenHead() }); yield 2.6;
      SL.say('cal', 'This was her favourite crag.', { at: () => this.calHead() }); yield 2.8;
      SL.say('wren', 'Did she ever fall?', { at: () => this.wrenHead() }); yield 2.4;
      SL.say('cal', 'Everyone falls. That\'s what the rope is for.', { at: () => this.calHead() }); yield 3.2;
      SL.say('wren', 'Then why did—', { at: () => this.wrenHead() }); yield 1.6;
      SL.say('narr', 'She doesn\'t finish. You don\'t help her.'); yield 3.4;
      const hurt = this.hurt, good = this.good;
      const k = hurt >= 2 ? ['frayed', 'Figure eight, scuffed — she fell too far'] : SL.flag('oneMore') ? ['free', 'Figure eight — one more, in the orange light'] : good >= 2 ? ['warm', 'Figure eight — every fall caught'] : ['held', 'Figure eight — tied tight, packed early'];
      SL.knot(SL.state, 2, k[0], k[1]);
    },
    adjSoft(d, text) { SL.adj(d, text, () => this.wrenHead()); },
    beats: [
      function* () { yield* this.beatTieIn(); },
      function* () { yield* this.beatLower1(); },
      function* () { yield* this.beatCode(); },
      function* () { yield* this.beatBigOne(); },
      function* () { yield* this.beatOneMore(); },
      function* () { yield* this.beatWalkOut(); },
    ],
    dbg() { return `mode ${this.mode} wy ${this.wy.toFixed(2)} R ${this.R.toFixed(2)} slack ${(this.slack || 0).toFixed(2)} L ${(this.L || 0).toFixed(2)} lv ${(this.lv || 0).toFixed(2)}`; },
  });
})();
