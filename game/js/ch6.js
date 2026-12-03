// ch6.js — "Second": Wren (17) leads a sea cliff; Cal belays. Then Cal climbs second on her rope.
// Lead belay: RELEASE feeds rope, HOLD takes in. Soft catch: let the rope run as it bites, then HOLD.
// Seconding: HOLD coils your body for the next reach, RELEASE goes for it. A tap shakes out.
(function () {
  const SL = window.SL, A = SL.art, H = SL.H, I = SL.input, cam = SL.cam;
  const PAL = { sky: ['#5f8fc4', '#a9cbe0', '#f3e6c8'], sun: '#fff0c8', sea: ['#3f7894', '#1f4a66'], haze: '#d8e6ea', rock: '#a08e78', rock2: '#7a6a58', edge: '#d8c7aa' };
  const GOLD = { sky: ['#4f5f97', '#d79a83', '#f7cf94'], sun: '#ffcf8a', sea: ['#7d6b84', '#2e3f5c'], haze: '#f2c9a0', rock: '#9a7a66', rock2: '#6f5648', edge: '#f0c9a0' };
  const BOLTS = [2.3, 4.4, 6.5, 8.7, 10.9, 13.1, 15.3];
  const TOP = 17.7;
  const GAPS = [0.6, 0.7, 0.55, 0.8, 0.65, 0.9, 0.6, 0.75, 0.85, 0.7, 1.0, 0.6, 0.8, 0.75, 1.12, 0.7, 0.9, 0.6, 0.8, 0.85, 0.7, 0.6];
  const CRUX = 14;
  const JUGS = { 6: 1, 11: 1, 17: 1 };

  SL.defChapter(6, {
    title: 'Second', sub: 'Wren is seventeen. A sea cliff, her lead.',
    music: { root: 62, prog: [[0, 4, 7, 11], [5, 9, 12, 16], [2, 5, 9, 12], [7, 11, 14, 17]], bpm: 72, density: 0.3 },
    recap: ['Wren is seventeen. A ledge above the sea.', 'Wren leads. You feed her rope.', 'Your turn. She belays you from the top.', 'The cliff-top, golden hour.'],
    setup(beat) {
      this.cal = A.Person(A.STYLE.cal, { s: 1, face: 1 });
      this.cal.st.hair = '#6b625a';
      this.wren = A.Person(Object.assign({}, A.STYLE.wren, { coat: '#d94f45', pants: '#334055' }), { s: 0.97, kid: 0.05, face: 1 });
      this.wren.st.hairLen = 5;
      this.wall = SL.Wall([[-4, 4.3], [0, 4.0], [3, 3.8], [6, 3.6], [8, 3.9], [10.5, 3.4], [12.6, 3.0], [13.4, 2.3], [15, 2.5], [17.7, 2.8]], { top: TOP, far: 50, seed: 17, rock: PAL.rock, rock2: PAL.rock2, edge: PAL.edge, lichen: '#c9c27a' });
      this.wall.addHolds(0.8, 17.4, 0.5);
      this.B = [this.wall.xs(0) - 1.9, 1.05];
      this.pal = beat >= 3 ? GOLD : PAL; this.palT = beat >= 3 ? 1 : beat === 2 ? 0.5 : 0;
      this.bolts = BOLTS.map(y => ({ y, x: this.wall.xs(y) - 0.08, clipped: false }));
      this.anchor = [this.wall.xs(TOP) - 0.05, TOP + 0.05];
      this.rA = new SL.Rope(16); this.rB = new SL.Rope(16); this.rC = new SL.Rope(20);
      this.mode = 'ground'; this.who = 'wren'; this.wy = 0.0; this.wx = this.B[0] + 1.1; this.R = 3; this.extra = 0; this.phase = 0;
      this.ev = []; this.body = null; this.soft = 0; this.hard = 0; this.hurt = 0; this.nags = 0; this.calLift = 0; this.biteFx = 0;
      this.gaps = GAPS.slice(); this.cy = 0; this.coil = 0; this.pump = 0; this.gi = 0; this.wrenTop = false; this.wrenLift = 0;
      this.showGauge = beat <= 1; this.blind = false; this.hardT = 0; SL.tug.reset();
      if (beat >= 2) { this.who = 'cal'; this.bolts.forEach(b => (b.clipped = false)); this.wrenTop = true; this.cy = 0.95; this.mode = 'cground'; }
      cam.set(this.B[0] + 2, 3, 56);
      SL.audio && (SL.audio.sea(0.55), SL.audio.wind(0.15, 0.35), SL.audio.water(0));
    },
    clipped() { return this.bolts.filter(b => b.clipped); },
    pathTo(n) { // rope length from belayer through the first n clipped bolts
      const cb = this.clipped().slice(0, n); let p = this.B, L = 0;
      for (const b of cb) { L += Math.hypot(b.x - p[0], b.y - p[1]); p = [b.x, b.y]; }
      return [L, p];
    },
    harness() {
      if (this.body) return [this.body.x, this.body.y];
      if (this.who === 'cal') return [this.wall.xs(this.cy) - 0.33, this.cy - this.coil * 0.12];
      if (this.mode === 'ground') return [this.wx, 0.62];
      return [this.wall.xs(this.wy) - 0.31 * this.wren.s, this.wy];
    },
    need() { const [L, p] = this.pathTo(99), h = this.harness(); return L + Math.hypot(h[0] - p[0], h[1] - p[1]) + this.extra; },
    wrenHead() {
      if (this.wrenTop) return [this.anchor[0] + 1.3, TOP + 1.2 + this.wrenLift];
      const h = this.harness(); return [h[0], h[1] + 0.85];
    },
    calHead() { if (this.who === 'cal') { const h = this.harness(); return [h[0], h[1] + 0.9]; } return [this.B[0] - 0.4, 2.1 + this.calLift]; },
    adjSoft(d, text) { SL.adj(d, text, () => this.wrenHead()); },

    update(dt) {
      const hold = I.down && !this.lock;
      this.holding = hold;
      if (this.who === 'wren') this.leadUpdate(dt, hold);
      else this.secondUpdate(dt, hold);
      if (this.body && this.who === 'wren') this.fallStep(dt, hold);
      if (this.calLift > 0) this.calLift = Math.max(0, this.calLift - dt * 0.8);
      if (this.wrenLift > 0) this.wrenLift = Math.max(0, this.wrenLift - dt * 0.6);
      this.biteFx = Math.max(0, this.biteFx - dt * 2);
      if (this.palGoal != null) { this.palT = SL.damp(this.palT, this.palGoal, 0.4, dt); }
      this.pal = SL.lerpPal(PAL, GOLD, this.palT);
      // ropes
      const h = this.harness();
      if (this.who === 'wren') {
        const cb = this.clipped(), first = cb.length ? [cb[0].x, cb[0].y] : [h[0], h[1] + 0.05], last = cb.length ? [cb[cb.length - 1].x, cb[cb.length - 1].y] : this.B;
        const slack = Math.max(0, this.R - this.need());
        const d1 = Math.hypot(first[0] - this.B[0], first[1] - this.B[1]);
        this.rA.step(dt, this.B[0], this.B[1], first[0], first[1], d1 + (cb.length ? slack * 0.75 : slack), { floor: () => 0.03 });
        if (cb.length) {
          const d2 = Math.hypot(h[0] - last[0], h[1] - last[1]);
          this.rB.step(dt, last[0], last[1], h[0], h[1] + 0.05, this.body ? Math.max(d2, this.L || d2) : d2 + slack * 0.25 + 0.05, { floor: () => 0.03, wallX: this.wall.xs(h[1]) - 0.02, wallSide: 1 });
        }
      } else {
        const d = Math.hypot(h[0] - this.anchor[0], h[1] - this.anchor[1]);
        this.rC.step(dt, this.anchor[0], this.anchor[1], h[0], h[1] + 0.05, this.body ? Math.max(d, this.L || d) : d + 0.25, { floor: () => 0.03, wallX: this.wall.xs(h[1]) - 0.02, wallSide: 1 });
      }
      SL.audio && SL.audio.creak(this.body ? SL.clamp(this.body.T / 700, 0, 1) : 0);
      // camera: frame the climber and (for the lead) the belayer
      const top = this.who === 'cal' ? Math.max(h[1] + 2.4, this.cy > 13 ? TOP + 2 : 0) : h[1] + 2.2;
      const bot = this.who === 'cal' ? Math.max(-1.5, h[1] - 4.5) : Math.max(-1.2, top - 11);
      const span = Math.max(6, top - bot), ppm = SL.clamp(H * 0.86 / span, 26, 62);
      if (this.mode === 'sit') cam.target(this.anchor[0] + 2.2, TOP + 1.2, 70);
      else if (this.blind && this.who === 'wren' && !this.body) cam.target(this.B[0] + 2.6, 5.3, 43); // she's over the roof: you see the roof, not her
      else cam.target(this.B[0] + 2.6 + (this.who === 'cal' ? 0.8 : 0), Math.max(bot + span / 2, H / 2 / ppm - 2), ppm);
      // a hard move above the roof: the rope trembles and chalk drifts down over the lip
      this.hardT = Math.max(0, this.hardT - dt);
      if (this.hardT > 0) {
        const r = this.who === 'wren' ? this.rA : this.rC; for (let i = 2; i < r.n - 2; i += 3) r.x[i] += (Math.random() - 0.5) * 0.02;
        if (Math.random() < dt * 9) SL.emit({ x: this.wall.xs(13.4) - 0.1 - Math.random() * 0.4, y: 13.5, vx: -0.2 + Math.random() * 0.1, vy: -0.6, g: 0.6, drag: 0.4, life: 2.2, size: 0.04, color: '#ffffff', a: 0.7 });
      }
      SL.tug.update(dt);
    },
    leadPath() { // Cal's device → the clipped bolts → Wren
      const P = [], r = this.rA; for (let i = 0; i < r.n; i++) P.push([r.x[i], r.y[i]]);
      const cb = this.clipped(); if (cb.length) { for (const b of cb) P.push([b.x, b.y - 0.2]); const q = this.rB; for (let i = 0; i < q.n; i++) P.push([q.x[i], q.y[i]]); }
      return P;
    },
    yankOff() { // a tug on a hard move pulls her off
      this.hardT = 0; this.yanked = (this.yanked || 0) + 1;
      if (this.body || (this.mode !== 'climb' && this.mode !== 'clip')) return;
      this.adjSoft({ trust: -3, freedom: -1 }, 'you tugged her off a hard move');
      const own = !this.event; if (own) this.event = { type: 'yank' };
      SL.run((function* () { yield* this.slip({ text: 'Wh— the ROPE— FALLING!', fast: true }); if (own) this.event = null; }).call(this), this);
    },

    // ---------------- lead belay ----------------
    leadUpdate(dt, hold) {
      if (this.mode === 'climb' || this.mode === 'clip') {
        const slack = this.R - this.need();
        if (!hold) { this.R += 0.95 * dt; this.rA.run = (this.rA.run || 0) + dt * 3; SL.audio && SL.audio.reel(0.35); }
        else if (slack > 0) { const d = Math.min(0.85 * dt, slack); this.R -= d; SL.audio && SL.audio.reel(d > 0.001 ? 0.6 : 0); }
        else SL.audio && SL.audio.reel(0);
        this.slack = slack;
        if (slack > 2.6 && this.mode === 'climb') { this.loopT = (this.loopT || 0) + dt; if (this.loopT > 3.5) { this.loopT = -6; SL.say('wren', ['Dad, there\'s a huge loop. Take in!', 'Too much slack! If I fall now...'][this.nags++ % 2], { at: () => this.wrenHead() }); if (!this.drill) this.adjSoft({ trust: -1 }); } }
        else this.loopT = Math.max(0, (this.loopT || 0) - dt);
      }
      if (this.mode === 'climb') this.climbStep(dt);
      else if (this.mode === 'clip') this.clipStep(dt);
    },
    climbStep(dt) {
      if (this.event) return;
      for (const e of this.ev) if (!e.done && this.wy >= e.y) { e.done = true; SL.run(this.handle(e), this); return; }
      for (const b of this.bolts) if (!b.clipped && this.wy >= b.y - 0.45 && this.wy < b.y + 0.5) { this.mode = 'clip'; this.clipB = b; this.clipT = 0; this.extra = 0; this.clipNag = false; if (this.blind) SL.tug.send('SLACK'); else SL.say('wren', ['Clipping!', 'Clip!', 'Slack to clip!', 'Clipping!'][this.clipped().length % 4], { at: () => this.wrenHead() }); SL.audio && SL.audio.note(2); return; }
      if (this.wy >= TOP - 0.3) { this.atTop = true; return; }
      const slack = this.R - this.need();
      this.mt = (this.mt || 0) - dt;
      if (this.moving) {
        if (slack <= 0.02) { // short-roped: she can't move up
          this.stallT = (this.stallT || 0) + dt;
          if (this.stallT > 1.3 && !this.drill) { this.stallT = -1.5; this.nags++; if (this.nags <= 5) { SL.say('wren', ['Slack!', 'SLACK, Dad! You\'re holding me!', 'I can\'t move!', 'Dad! Rope!', 'Let it RUN.'][(this.nags - 1) % 5], { at: () => this.wrenHead() }); this.adjSoft({ freedom: -2 }, 'you short-roped her'); } }
          return;
        }
        this.stallT = 0;
        this.mp += dt / this.md; this.phase += dt / this.md * 0.5;
        const k = SL.ease.inOutSine(Math.min(1, this.mp));
        this.wy = Math.min(this.my0 + (this.my1 - this.my0) * k, this.my0 + Math.max(0, slack) + 0.02 + (this.my1 - this.my0) * 0);
        if (this.mp >= 1) { this.moving = false; this.mt = (0.2 + Math.random() * 0.7) / this.pace; if (Math.random() < 0.3) { SL.audio && SL.audio.chalk(); const hh = this.harness(); SL.burst(hh[0] + 0.25, hh[1] + 0.7, 5, { color: '#ffffff', speed: 0.4, life: 0.8, size: 0.04, a: 0.6 }); } }
      } else if (this.mt <= 0) {
        this.moving = true; this.mp = 0; this.my0 = this.wy; this.my1 = Math.min(TOP, this.wy + 0.3 + Math.random() * 0.25); this.md = (0.6 + Math.random() * 0.35) / this.pace;
        SL.audio && SL.audio.step(0.35);
      }
    },
    clipStep(dt) {
      const slack = this.R - this.need();
      this.clipT += dt;
      if (slack > 0.04) { const d = Math.min(1.7 * dt, slack - 0.02); this.extra += d; }
      else if (this.clipT > 1.8 && !this.clipNag) { this.clipNag = true; if (this.blind) SL.tug.send('SLACK'); else SL.say('wren', 'SLACK! I need to clip!', { at: () => this.wrenHead() }); if (!this.drill) this.adjSoft({ freedom: -2 }, 'she couldn\'t clip'); }
      if (this.extra >= 1.0 || this.clipT > 5.5) {
        const late = this.clipT > 5.5;
        this.clipB.clipped = true; this.extra = 0; this.mode = 'climb'; this.mt = 0.4;
        SL.audio && SL.audio.clink(); const b = this.clipB; SL.burst(b.x, b.y, 6, { color: '#e9eef5', speed: 0.6, life: 0.4, size: 0.03 });
        if (late) SL.say('wren', 'Finally.', { at: () => this.wrenHead() });
        else if (!this.clipNag && this.clipped().length === 1) SL.say('wren', 'Clipped. Thanks.', { at: () => this.wrenHead() });
        if (!late && !this.clipNag && !this.drill) this.goodClips = (this.goodClips || 0) + 1;
      }
    },
    *handle(e) {
      this.event = e;
      if (e.type === 'say') { SL.say(e.who || 'wren', e.text, { at: () => e.who === 'cal' ? this.calHead() : this.wrenHead() }); yield 0.4; }
      else if (e.type === 'slip') yield* this.slip(e);
      else if (e.type === 'blind') yield* this.goBlind();
      else if (e.type === 'okq') yield* this.roofAsk();
      else if (e.type === 'hard') { this.hardT = 2.6; this.event = null; return; }
      else if (e.type === 'take') yield* this.roofTake();
      this.event = null;
    },
    // ---------------- over the roof: only the rope talks ----------------
    *goBlind() {
      this.blind = true; this.showGauge = false;
      SL.say('narr', 'Over the roof. Gone. The sea takes her voice. Now there is only the rope.');
      SL.tug.begin({ path: () => this.leadPath(), risky: () => this.hardT > 0, onYank: () => this.yankOff(),
        onWord: w => { if (w === 'OK?' && !SL.tug.sending) SL.run((function* () { yield 0.8; yield SL.tug.send('SAFE'); })(), this); } });
      SL.hint('Her tugs arrive in your hands. Tug back to answer — but not while the rope trembles.', 8);
      yield 0.6;
    },
    *roofAsk() {
      // a hard move first (the rope trembles), THEN her question: answering promptly must never pull her off
      this.hardT = 3.0;
      if (!SL.flag('tugTremble')) { SL.flag('tugTremble', true); SL.whisper('the rope trembles — she\'s on a hard move', () => [this.B[0] + 0.6, 2.6], '#a9c6ff'); }
      yield 3.2;
      const a = SL.tug.ask({ q: 'OK?', win: 9, silence: { id: 'tug:6:roof', c: 'Over the roof she tugged OK? and I didn\'t answer. I couldn\'t even see her.', w: 'Over the roof I asked if you were there. Nothing came up the rope.' } });
      yield a;
      if (a.result === 'yank') { yield () => !this.body && this.mode === 'climb'; return; }
      if (a.result === 'silence') { if (!a.tried) this.adjSoft({ trust: -2 }, 'you left her question hanging'); return; } // tried: a fumble, not a silence
      this.adjSoft({ trust: 2 }, 'you answered her on the rope');
      yield 1; yield SL.tug.send(a.result === 'TAKE' ? 'OK?' : 'SAFE'); // TAKE from below reads as "are YOU okay?"
    },
    *roofTake() {
      this.hardT = 0;
      yield SL.tug.send('TAKE');
      let t = 0, ok = 0;
      while (t < 6 * SL.assistK() && ok < 0.9) { yield 0; t += SL.dt; if (I.down && this.R - this.need() < 0.35) ok += SL.dt; }
      if (ok >= 0.9) {
        this.adjSoft({ trust: 2 }, 'you took her weight'); this.mode = 'rest'; SL.audio && SL.audio.creak(0.4);
        SL.say('narr', 'The rope comes tight and heavy. She\'s sitting on it, somewhere above the roof, shaking out.'); yield 3.4;
        this.mode = 'climb'; yield SL.tug.send('COMING');
      } else { this.adjSoft({ trust: -2 }, 'she hung on alone'); SL.say('narr', 'She asked for a tight rope. It didn\'t come. She climbs on, pumped.'); yield 2.6; }
    },
    *slip(e) {
      this.shake = 1; SL.audio && SL.audio.chalk();
      const hh = this.harness(); SL.burst(hh[0] + 0.3, hh[1] + 0.8, 10, { color: '#ffffff', speed: 0.8, life: 0.9, size: 0.05, a: 0.7 });
      if (e.text) SL.say('wren', e.text, { at: () => this.wrenHead() });
      if (e.teach) SL.hint('Soft catch: let the rope RUN as it bites — then HOLD.', 6);
      yield (e.fast ? 0.2 : 0.9) * SL.assistK();
      this.shake = 0;
      const h = this.harness(), cb = this.clipped(), [Lp, p] = this.pathTo(99);
      this.body = new SL.Body(h[0], h[1]); this.body.vx = -0.6; this.body.vy = 0.5;
      this.fAnchor = p; this.L = Math.max(0.3, this.R - Lp); this.bit = false; this.runT = 0; this.caught = null; this.fallY = h[1]; this.minY = h[1]; this.fallT = 0;
      this.slackAtFall = this.R - this.need();
      this.mode = 'fall'; SL.audio && (SL.audio.whoosh(0.7), SL.audio.voice('wren', 3));
      SL.slowmo(0.45, e.practice ? 3 : 1.3); // the test fall is all slow motion: time to see the rope bite
      void cb;
      this.fallDone = false; this.catchFx = false;
      yield () => this.fallDone;
      this.fallDone = false;
      // grade (a test fall counts for nothing)
      const drop = this.fallY - this.minY;
      if (e.practice) yield 0.6;
      else if (this.ledge) { this.hurt++; SL.say('wren', 'AH— my ankle— the ledge...', { at: () => this.wrenHead() }); this.adjSoft({ trust: -6 }, 'she hit the ledge'); yield 2.6; SL.say('cal', 'I\'m sorry. I\'m sorry. Too slow.', { at: () => this.calHead() }); }
      else if (this.caught === 'soft') { this.soft++; SL.say('wren', ['Oh, that was soft. Nice catch.', 'Like falling into a hammock.', 'Perfect. You\'ve been practising.'][this.soft % 3], { at: () => this.wrenHead() }); this.adjSoft({ trust: 3 }, 'a soft catch'); }
      else if (this.caught === 'hard') { this.hard++; SL.say('wren', ['Ow! You slammed me into the wall!', 'Dad! Soft! SOFT catches!', 'My knees...'][this.hard % 3], { at: () => this.wrenHead() }); this.adjSoft({ trust: -2 }, 'a hard catch'); }
      else { SL.say('wren', 'That was... a long way.', { at: () => this.wrenHead() }); this.adjSoft({ trust: -2 }, 'a long fall'); }
      if (!e.practice) {
        if (this.slackAtFall > 2.2 && !this.ledge) { yield 2; SL.say('wren', 'Way too much rope out, Dad.', { at: () => this.wrenHead() }); }
        yield 2.2;
        SL.say('wren', drop > 4 ? 'Okay. Okay. Breathe. Back on.' : 'Back on.', { at: () => this.wrenHead() });
        yield 1.2;
      }
      const b = this.body; this.body = null; this.ledge = false;
      this.wy = Math.max(0.9, b.y); this.mode = 'climb'; this.moving = false; this.mt = 0.5;
      this.R = this.need() + 0.3;
      SL.audio && SL.audio.step(0.6);
    },
    fallStep(dt, hold) {
      const b = this.body, an = this.fAnchor;
      const dist = Math.hypot(b.x - an[0], b.y - an[1]);
      let k = 1200, c = 45;
      if (!this.bit && dist >= this.L) { // the rope bites
        this.bit = true; this.biteFx = 1; SL.audio && SL.audio.thump(0.5);
        if (hold) { this.caught = 'hard'; }
      }
      if (this.bit && !this.caught) {
        // rope running through the device
        this.runT += dt; this.L = Math.max(this.L, dist); SL.audio && SL.audio.reel(1);
        if (hold) { this.caught = this.runT <= 0.5 * SL.assistK() ? 'soft' : 'late'; this.L += this.caught === 'soft' ? 0.25 : 0; }
      }
      if (this.caught === 'soft') { k = 260; c = 26; }
      else if (this.caught === 'late') { k = 600; c = 35; }
      const T = this.caught || !this.bit ? b.step(dt, an[0], an[1], this.L, { k, c, drag: 0.25 }) : b.step(dt, an[0], an[1], 1e9, {});
      this.R = this.pathTo(99)[0] + this.L;
      const xs = this.wall.xs(b.y) - 0.22;
      if (b.x > xs) { const imp = Math.abs(b.vx); b.x = xs; b.vx = -b.vx * 0.3; if (imp > 1.2) { cam.shake(imp * 0.1); SL.audio && SL.audio.thump(0.4); } }
      if (b.y < 0.75 && b.x > this.B[0] - 1) { if (b.vy < -2) { this.ledge = true; cam.shake(0.6); SL.audio && SL.audio.thump(1); } b.y = 0.75; b.vy = 0; b.vx *= 0.4; if (!this.caught) { this.caught = 'late'; this.L = Math.hypot(b.x - an[0], b.y - an[1]); } }
      this.minY = Math.min(this.minY, b.y);
      if (T > 50 && !this.catchFx && !this.fallDone) {
        this.catchFx = true; const q = SL.clamp(T / 900, 0.2, 1);
        if (this.caught === 'soft') { // the skilled catch gets its own signature: a float and a bright note, not a smaller jolt
          SL.slowmo(0.6, 0.45); cam.shake(0.08); SL.audio && (SL.audio.thump(0.25), SL.audio.note(7, 0.06, 1.2), SL.audio.note(11, 0.05, 1.4));
          SL.burst(b.x, b.y + 0.9, 10, { color: '#ffe6a8', speed: 0.6, life: 0.9, size: 0.045, a: 0.85 });
        } else { cam.shake(0.15 + q * 0.45); SL.hitstop(0.04 + q * 0.06); SL.audio && SL.audio.thump(q); } this.calLift = SL.clamp(T / 2000, 0.05, 0.35); if (this.who === 'cal') this.wrenLift = SL.clamp(T / 1500, 0.1, 0.4); }
      this.fallT += dt;
      if ((this.fallT > 1.8 && Math.abs(b.vy) < 0.5 && this.caught) || this.fallT > 5) { this.fallDone = true; if (!this.caught) this.caught = 'late'; } // catchFx stays set until the next slip(): re-arming it here re-fired the hit-stop forever on a taut rope
    },

    // ---------------- Cal seconds ----------------
    secondUpdate(dt, hold) {
      if (this.mode !== 'csclimb' || this.body || this.event) { this.coil = SL.damp(this.coil, 0, 6, dt); return; }
      const g = this.gaps[this.gi] || 0.7;
      if (hold) {
        this.coil = Math.min(1.08, this.coil + dt / (1.3 * SL.assistK())); // slow enough that letting go on the 'it fits' tick lands inside the window
        this.pump += dt * (this.coil >= 1 ? 0.22 : 0.07);
        if (!this.wasHeld) SL.audio && SL.audio.step(0.6);
        if (Math.abs(0.3 + this.coil * 0.95 - (this.gaps[this.gi] || 0.7)) <= 0.2 * SL.assistK() && !this.fitT) { this.fitT = true; SL.audio && SL.audio.tick(); } // the release timing, made audible
        this.wasHeld = true;
      } else if (this.wasHeld) {
        this.wasHeld = false; this.fitT = false;
        const reach = 0.3 + this.coil * 0.95, tol = 0.2 * SL.assistK();
        if (this.coil < 0.2) { // tap: shake out
          const jug = JUGS[this.gi]; this.pump = Math.max(0, this.pump - (jug ? 0.3 : 0.08)); this.shakeT = 0.6;
          if (jug && !this.jugSaid) { this.jugSaid = true; SL.whisper('good hold — shake out', () => this.calHead(), '#ffd9b0'); }
        } else if (Math.abs(reach - g) <= tol) this.latch(g);
        else if (reach < g) { this.pump += 0.1; this.slump = 0.5; SL.audio && SL.audio.chalk(); if (Math.random() < 0.5) SL.say('wren', ['Further, Dad!', 'Bit more!', 'Reach!'][this.gi % 3], { at: () => this.wrenHead() }); }
        else if (this.drill) { this.slump = 0.5; SL.audio && SL.audio.chalk(); SL.whisper('too far: let go sooner', () => this.calHead(), '#a9c6ff'); } // practising: an over-reach can't fall
        else { this.miss('over'); }
        this.coil = 0;
      } else this.pump = Math.max(0, this.pump - dt * 0.015);
      if (this.pump >= 1 && !this.body && !this.drill) this.miss('pump');
      this.moveT = Math.max(0, (this.moveT || 0) - dt);
      this.slump = Math.max(0, (this.slump || 0) - dt);
      this.shakeT = Math.max(0, (this.shakeT || 0) - dt);
      if (this.cy >= TOP - 0.5) this.atTop = true;
    },
    latch(g) {
      if (this.gi === CRUX && !this.cruxBroke) { // the flake snaps
        this.cruxBroke = true; this.cy += g * 0.7;
        const h = this.harness(); for (let i = 0; i < 18; i++) SL.emit({ x: h[0] + 0.2, y: h[1] + 1.0, vx: (Math.random() - 0.5) * 2, vy: Math.random() * 2, g: 9.8, life: 1.6, size: 0.05 + Math.random() * 0.06, color: '#8a7a66' });
        SL.audio && SL.audio.snap();
        this.miss('break');
        return;
      }
      this.cy += g; this.gi++; this.moveT = 0.45; this.phase += 0.5; this.pump = Math.max(0, this.pump + 0.02);
      SL.audio && (SL.audio.chalk(), SL.audio.step(0.5));
      const h = this.harness(); SL.burst(h[0] + 0.2, h[1] + 1.0, 6, { color: '#ffffff', speed: 0.5, life: 0.7, size: 0.04, a: 0.6 });
    },
    miss(why) {
      const h = this.harness();
      this.body = new SL.Body(h[0], h[1]); this.body.vx = -0.8; this.body.vy = why === 'over' ? 1.2 : 0.3;
      this.fAnchor = this.anchor; this.L = Math.hypot(h[0] - this.anchor[0], h[1] - this.anchor[1]) + (why === 'break' ? 0.9 : 0.35);
      this.bit = false; this.caught = 'wren'; this.fallT = 0; this.fallY = h[1]; this.minY = h[1]; this.coil = 0;
      SL.audio && (SL.audio.whoosh(0.6), SL.audio.voice('cal', 2));
      this.cmiss = (this.cmiss || 0) + 1; this.whyMiss = why;
      SL.run(this.cFall(why), this);
    },
    *cFall(why) {
      this.event = 'fall';
      // Wren catches — the catch is hers, not yours
      yield () => this.fallTd();
      const b = this.body; this.body = null;
      this.cy = Math.max(0.95, b.y + 0.1); this.pump = why === 'pump' ? 0.45 : Math.max(0, this.pump - 0.25);
      if (why === 'break') { this.event = null; return; }
      const lines = why === 'pump' ? ['Got you. Arms gone?', 'Got you. Shake them out.'] : ['Got you! Too far, Dad.', 'Got you. Easy — not so big.'];
      SL.say('wren', lines[this.cmiss % 2], { at: () => this.wrenHead() });
      if (this.cmiss === 1) this.adjSoft({ trust: 2 }, 'she caught you');
      yield 1.6;
      this.event = null;
    },
    fallTd() { // finish fall when the body settles
      const b = this.body; if (!b) return true;
      this.fallT += SL.dt;
      const an = this.anchor, T = b.step(SL.dt, an[0], an[1], this.L, { k: 500, c: 30, drag: 0.3 });
      const xs = this.wall.xs(b.y) - 0.22; if (b.x > xs) { b.x = xs; b.vx = -b.vx * 0.3; }
      if (T > 60 && !this.catchFx) { this.catchFx = true; cam.shake(0.25); SL.hitstop(0.05); SL.audio && SL.audio.thump(0.6); this.wrenLift = 0.3; }
      if ((this.fallT > 1.6 && Math.abs(b.vy) < 0.4) || this.fallT > 5) { this.catchFx = false; return true; }
      return false;
    },

    // ---------------- drawing ----------------
    draw(c) {
      const P = this.pal, W = SL.W, t = SL.time;
      A.sky(c, P.sky);
      const hz = H * 0.6 + cam.y * cam.ppm * 0.03;
      A.glow(c, W * 0.2, hz - 120 + this.palT * 90, 280, P.sun, 0.6, true);
      A.glow(c, W * 0.2, hz - 120 + this.palT * 90, 70, '#ffffff', 0.5, true);
      for (let i = 0; i < 4; i++) A.cloud(c, ((i * 360 + t * 5) % (W + 400)) - 200, hz - 260 + i * 40, 0.9, '#ffffff', 0.35, i + 60);
      const sg = c.createLinearGradient(0, hz, 0, H); sg.addColorStop(0, P.haze); sg.addColorStop(0.08, P.sea[0]); sg.addColorStop(1, P.sea[1]);
      c.fillStyle = sg; c.fillRect(0, hz, W, H - hz);
      c.fillStyle = A.rgba('#ffffff', 0.12); for (let i = 0; i < 26; i++) { const y = hz + 6 + (i * i) * 0.9, x = ((i * 173 + t * (8 + i)) % (W + 200)) - 100; c.fillRect(x, y, 30 + i * 3, 1.2 + i * 0.08); }
      // sun glitter path
      c.fillStyle = A.rgba(P.sun, 0.25); for (let i = 0; i < 18; i++) { const y = hz + 4 + i * 9, w = 6 + i * 3; c.fillRect(W * 0.2 - w / 2 + Math.sin(t * 3 + i) * 6, y, w, 2); }
      // gulls
      c.strokeStyle = 'rgba(40,40,50,0.6)'; c.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) { const x = ((t * (20 + i * 6) + i * 400) % (W + 200)) - 100, y = hz - 180 - i * 40 + Math.sin(t + i) * 10, f = Math.sin(t * 6 + i) * 4; c.beginPath(); c.moveTo(x - 8, y - f); c.quadraticCurveTo(x - 4, y - 4, x, y); c.quadraticCurveTo(x + 4, y - 4, x + 8, y - f); c.stroke(); }
      cam.begin(c);
      // sea at the foot of the cliff
      const sy = -2.4;
      c.fillStyle = A.rgba(P.sea[1], 0.95); c.beginPath(); c.moveTo(-30, sy); for (let x = -30; x <= 20; x += 0.4) c.lineTo(x, sy + Math.sin(x * 0.8 + t * 1.4) * 0.12 + Math.sin(x * 2.1 - t * 2) * 0.05); c.lineTo(20, -20); c.lineTo(-30, -20); c.fill();
      // the ledge
      const lx = this.B[0] - 2.2, wx0 = this.wall.xs(0);
      c.fillStyle = A.mix(P.rock2, '#000000', 0.2); c.beginPath(); c.moveTo(lx, 0); c.lineTo(wx0 + 0.5, 0); c.lineTo(wx0 + 0.5, sy - 1); c.lineTo(lx + 0.8, sy - 1); c.lineTo(lx + 0.3, -0.8); c.closePath(); c.fill();
      c.fillStyle = P.rock; c.beginPath(); c.moveTo(lx, 0); c.lineTo(wx0 + 0.5, 0); c.lineTo(wx0 + 0.5, -0.18); c.lineTo(lx + 0.15, -0.22); c.closePath(); c.fill();
      // surf against the ledge foot
      for (let i = 0; i < 3; i++) { const k = (t * 0.4 + i / 3) % 1; c.fillStyle = A.rgba('#ffffff', 0.5 * (1 - k)); c.beginPath(); c.ellipse(lx + 0.8, sy + 0.1 + k * 0.4, 0.4 + k * 0.6, 0.08 + k * 0.1, 0, 0, 6.283); c.fill(); }
      this.wall.draw(c);
      // cliff-top grass
      c.fillStyle = '#6f8a4a'; c.fillRect(this.wall.xs(TOP) - 0.05, TOP - 0.08, 40, 0.18);
      c.strokeStyle = '#8fa65e'; c.lineWidth = 0.03; for (let i = 0; i < 30; i++) { const x = this.wall.xs(TOP) + i * 0.33; c.beginPath(); c.moveTo(x, TOP + 0.08); c.quadraticCurveTo(x + 0.04, TOP + 0.2, x + 0.08 + Math.sin(t * 2 + i) * 0.03, TOP + 0.3); c.stroke(); }
      // bolts + quickdraws
      for (const b of this.bolts) {
        c.fillStyle = '#c9ced6'; c.beginPath(); c.arc(b.x + 0.05, b.y, 0.045, 0, 6.283); c.fill();
        if (b.clipped || this.who === 'wren') {
          c.strokeStyle = b.clipped ? '#e05a4f' : 'rgba(201,206,214,0.5)'; c.lineWidth = 0.035; c.beginPath(); c.moveTo(b.x + 0.04, b.y); c.lineTo(b.x - 0.02, b.y - 0.16); c.stroke();
          c.strokeStyle = '#d0d4da'; c.lineWidth = 0.02; c.beginPath(); c.ellipse(b.x - 0.02, b.y - 0.19, 0.03, 0.05, 0, 0, 6.283); c.stroke();
        }
      }
      // anchor chains at the top
      c.strokeStyle = '#c9ced6'; c.lineWidth = 0.03; c.beginPath(); c.arc(this.anchor[0], this.anchor[1] - 0.1, 0.06, 0, 6.283); c.stroke();
      this.drawPeople(c, t);
      SL.drawParticles(c);
      cam.end(c);
      if (this.who === 'wren' && (this.showGauge || SL.settings.assist)) this.drawGauge(c);
      if (this.who === 'cal' && this.mode === 'csclimb') this.drawPump(c);
      if (this.blind && this.who === 'wren') { // spray hides everything above the roof
        const ry = cam.toScreen(0, 13.2)[1], g = c.createLinearGradient(0, ry - 90, 0, ry + 30);
        g.addColorStop(0, 'rgba(225,236,240,0.92)'); g.addColorStop(1, 'rgba(225,236,240,0)'); c.fillStyle = g; c.fillRect(0, 0, SL.W, ry + 30);
      }
      A.vignette(c, 0.4); A.grain(c);
      SL.tug.draw(c);
    },
    drawPeople(c, t) {
      const hold = this.holding, h = this.harness();
      // Cal on the ledge (belaying) or climbing
      if (this.who === 'wren') {
        const gx = this.B[0] + 0.3, gy = this.B[1] + 0.25, pull = hold ? Math.sin(t * 12) * 0.04 : 0;
        const J = SL.pose.stand(this.cal, this.B[0] - 0.25, this.calLift, { lean: this.body ? -0.2 : -0.05, crouch: this.body ? 0.25 : 0.08, hR: [gx + pull, gy + (hold ? 0 : 0.18)], hL: [this.B[0] - 0.05, this.B[1] - 0.3 + this.calLift] });
        this.cal.face = 1; this.cal.draw(c, J);
        // belay device glow at the bite moment
        if (this.biteFx > 0) { A.glow(c, this.B[0], this.B[1], 0.6 * this.biteFx + 0.2, '#ffd48a', 0.8 * this.biteFx); c.strokeStyle = A.rgba('#ffd48a', this.biteFx); c.lineWidth = 0.04; c.beginPath(); c.arc(this.B[0], this.B[1], 0.5 * (1.4 - this.biteFx), 0, 6.283); c.stroke(); }
        const w = this.wren;
        let Jw;
        if (this.body) { w.face = 1; Jw = SL.pose.hang(w, this.body.x, this.body.y, t); }
        else if (this.mode === 'ground') Jw = SL.pose.stand(w, this.wx, 0, {});
        else {
          const o = { shake: this.shake };
          if (this.mode === 'clip') { const b = this.clipB; o.hR = [b.x - 0.1, Math.min(b.y - 0.15, h[1] + 1.1)]; }
          Jw = SL.pose.climb(w, this.wall, this.wy, this.phase, o);
        }
        w.draw(c, Jw);
        if (this.mode === 'clip' && this.extra > 0.05) { // armful of rope pulled up
          c.strokeStyle = '#2f7fc1'; c.lineWidth = 0.04; c.beginPath(); c.moveTo(h[0], h[1] + 0.05); c.quadraticCurveTo(h[0] - 0.35, h[1] + 0.2 - this.extra * 0.4, Jw.hR[0], Jw.hR[1]); c.stroke();
        }
        // ropes
        A.rope(c, this.rA, 0.045, '#2f7fc1', '#f4d35e', this.rA.run || 0);
        const cb = this.clipped();
        if (cb.length) {
          c.strokeStyle = '#2f7fc1'; c.lineWidth = 0.045; c.beginPath(); c.moveTo(cb[0].x, cb[0].y - 0.2); for (const b of cb) c.lineTo(b.x, b.y - 0.2); c.stroke();
          A.rope(c, this.rB, 0.045, '#2f7fc1', '#f4d35e', 0);
        }
      } else {
        // Cal climbing
        const cal = this.cal; cal.face = 1;
        const sh = Math.max(0, this.pump - 0.5) * 2 + (this.shakeT > 0 ? 0.5 : 0);
        let J;
        if (this.body) J = SL.pose.hang(cal, this.body.x, this.body.y, t);
        else if (this.mode === 'cground' || this.mode === 'talk') J = SL.pose.stand(cal, this.wall.xs(0.5) - 0.9, 0, {});
        else {
          const y = h[1], g = this.gaps[this.gi] || 0.7, reach = 0.3 + this.coil * 0.95;
          const o = { shake: sh, off: 0.34 + this.coil * 0.08 };
          if (this.coil > 0.05) o.hR = [this.wall.xs(y + 0.8 + this.coil * 0.2) - 0.05 - this.coil * 0.15, y + 0.8 + this.coil * 0.25];
          if (this.shakeT > 0) o.hL = [h[0] - 0.4, y + 0.3 + Math.sin(t * 30) * 0.08];
          J = SL.pose.climb(cal, this.wall, y, this.phase + this.moveT, o);
          // the next hold: glows as the coiled reach matches the gap
          const ty = this.cy + g + 0.95, tx = this.wall.xs(ty);
          const fit = SL.clamp(1 - Math.abs(reach - g) / 0.32, 0, 1) * (this.coil > 0.05 ? 1 : 0.25);
          A.glow(c, tx - 0.05, ty, 0.25 + fit * 0.2, fit > 0.55 ? '#ffe7a8' : '#ffffff', 0.25 + fit * 0.6);
          if (this.gi === CRUX && !this.cruxBroke) { c.fillStyle = '#d9c6a2'; c.beginPath(); c.moveTo(tx, ty - 0.16); c.lineTo(tx - 0.2, ty + 0.04); c.lineTo(tx, ty + 0.16); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 0.015; c.stroke(); }
          else { c.fillStyle = JUGS[this.gi] ? '#e8d7b0' : '#cbb994'; c.beginPath(); c.ellipse(tx - 0.05, ty, JUGS[this.gi] ? 0.15 : 0.11, 0.07, 0, 0, 6.283); c.fill(); }
          if (this.slump > 0) J.hR = [tx - 0.15, ty - 0.2 - this.slump * 0.3];
        }
        cal.draw(c, J);
        A.rope(c, this.rC, 0.045, '#2f7fc1', '#f4d35e', 0);
        // Wren on the cliff-top, belaying, braced against a boulder
        const wx = this.anchor[0] + 1.4, wy = TOP + 0.1 + this.wrenLift;
        c.fillStyle = A.mix(this.pal.rock, '#000000', 0.15); c.beginPath(); c.ellipse(wx + 0.75, TOP + 0.3, 0.55, 0.4, 0, 0, 6.283); c.fill();
        this.wren.face = -1;
        this.wren.draw(c, { hip: [wx, wy + 0.15], chest: [wx + 0.12, wy + 0.65], head: [wx + 0.14, wy + 0.9], hL: [wx - 0.35, wy + 0.4], hR: [wx - 0.1, wy + 0.25 + (hold ? 0 : 0)], fL: [wx - 0.55, TOP + 0.05], fR: [wx - 0.45, TOP + 0.2], kneeSgn: -1, elbowSgn: 1, look: 0.5 });
        c.strokeStyle = '#2f7fc1'; c.lineWidth = 0.045; c.beginPath(); c.moveTo(this.anchor[0], this.anchor[1]); c.lineTo(wx - 0.3, wy + 0.35); c.stroke();
      }
    },
    drawGauge(c) {
      let p = cam.toScreen(this.B[0] - 1.0, this.B[1] + 0.3); const s = SL.clamp(this.slack || 0, -0.3, 3);
      if (p[1] > H - 90) p = [150, H * 0.55]; // belayer off-screen: pin the gauge
      const x = p[0] - 20, y = p[1];
      c.save(); c.lineCap = 'round';
      c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.moveTo(x, y + 60); c.lineTo(x, y - 60); c.stroke();
      c.strokeStyle = 'rgba(140,220,150,0.7)'; c.beginPath(); c.moveTo(x, y + 60 - 120 * (0.3 + 0.3) / 3.3); c.lineTo(x, y + 60 - 120 * (1.4 + 0.3) / 3.3); c.stroke();
      const yy = y + 60 - 120 * (s + 0.3) / 3.3;
      c.fillStyle = s > 2 ? '#ff7a5c' : s < 0.05 ? '#a9c6ff' : '#fff3dc'; c.beginPath(); c.arc(x, yy, 6, 0, 6.283); c.fill();
      c.font = 'italic 14px ' + SL.FONT; c.fillStyle = 'rgba(255,245,230,0.8)'; c.textAlign = 'center'; c.fillText('slack', x, y + 78);
      c.restore();
    },
    drawPump(c) { // forearm pump as a reddening of Cal's hands + a thin arc near him
      const h = this.harness(), p = cam.toScreen(h[0] - 0.7, h[1] + 0.5);
      c.save(); c.lineCap = 'round'; c.lineWidth = 5;
      c.strokeStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.arc(p[0], p[1], 22, Math.PI * 0.75, Math.PI * 2.25); c.stroke();
      c.strokeStyle = this.pump > 0.7 ? '#ff6a5c' : '#ffd9a0'; c.beginPath(); c.arc(p[0], p[1], 22, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * Math.min(1, this.pump))); c.stroke();
      c.font = 'italic 13px ' + SL.FONT; c.fillStyle = 'rgba(255,245,230,0.75)'; c.textAlign = 'center'; c.fillText('arms', p[0], p[1] + 38);
      c.restore();
    },

    // ---------------- beats ----------------
    *beatLedge() {
      this.mode = 'ground'; this.wx = this.B[0] + 1.2;
      SL.say('narr', 'You abseil in to a ledge above the sea. Spray on the rock. Her route goes straight up.'); yield 4.2;
      const alps = SL.flag('alps');
      const line = { yes: 'Chamonix taught me to clip fast. You\'ll have to keep up.', no: 'I\'ve been leading at the wall all year. You never came to watch.', defied: 'I led forty routes in Chamonix. You never asked about one.', mid: 'You said I could lead. So I\'m leading.' }[alps] || 'You said I could lead. So I\'m leading.';
      SL.say('wren', line, { at: () => this.wrenHead() }); yield 3.6;
      SL.say('cal', 'I\'m keeping up.', { at: () => this.calHead() }); yield 2;
      SL.say('wren', 'Soft catches. If I come off, let it run, then catch.', { at: () => this.wrenHead() }); yield 4;
      SL.say('cal', 'Let it run. Then catch.', { at: () => this.calHead() }); yield 2.2;
      SL.say('wren', 'Over the roof you won\'t hear me. The sea\'s too loud. So — Mum\'s code.', { at: () => this.wrenHead() }); yield 3.2;
      SL.tug.learn('SAFE', 'OK?', 'TAKE', 'HERE'); SL.tug.learn('SLACK', 'COMING');
      SL.say('wren', 'Two more in her book. SLACK and COMING. Send me SLACK.', { at: () => this.wrenHead() });
      SL.tug.begin({ rope: this.rA });
      const a = SL.tug.ask({ win: 12, quiet: true }); yield a;
      SL.say('wren', a.result === 'SLACK' ? 'Good. Now don\'t mix them up when I\'m sixty feet up.' : a.result === 'silence' ? 'Dad. Practise later then. Watch the card.' : 'That\'s ' + a.result + '. SLACK is short-long. Close enough — watch the card.', { at: () => this.wrenHead() });
      SL.tug.end(); yield 2.8;
    },
    *beatLead() {
      this.who = 'wren'; this.mode = 'climb'; this.wy = 0.95; this.pace = 1; this.moving = false; this.mt = 0.8;
      this.R = this.need() + 0.4; this.extra = 0; this.bolts.forEach(b => (b.clipped = false));
      // learn the lead belay low on the route: no nags, no grades, and the test fall counts for nothing
      this.drill = true; this.event = { type: 'drill' }; this.ev = [];
      const wh = () => this.wrenHead();
      SL.say('wren', 'Rope check. Give me some, then take it back.', { at: wh });
      yield* SL.practice({ text: 'Let go: rope feeds out. The slack dot rises past the green.', nudge: 'Take your finger off Space and wait', done: () => !I.down && this.slack >= 1.8, max: 20 });
      yield* SL.practice({ text: 'Hold Space: take rope in. Bring the dot back to the green.', nudge: 'Press Space and keep holding it', done: () => I.down && this.slack <= 1, max: 25 });
      SL.say('wren', 'Okay. Climbing.', { at: wh }); this.event = null;
      const pause = { type: 'drill' }, climbTo = y => SL.practice({ text: 'She climbs: let go to feed her, hold if the dot leaves the green.', nudge: 'Let go of Space so she can move up',
        done: () => this.wy >= y && (this.event = pause), max: 30 }); // she waits there while you read the next panel
      for (let tries = 0; tries < 2; tries++) { // the first clip, then the next bolt if she had to wait
        const n = this.clipped().length;
        yield* climbTo(this.bolts[n].y - 0.8);
        this.event = null;
        if (yield* SL.practice({ text: 'When she shouts "Clipping!", let go fast: she needs an armful.', nudge: 'Let go of Space now', done: () => this.clipped().length > n, fail: () => this.clipNag, max: 20 })) break;
        yield () => this.mode === 'climb';
        SL.say('wren', 'When I shout clip, let go. Fast. Next bolt.', { at: wh }); yield 2.4;
      }
      SL.say('wren', 'Test fall from up there. Let it run, then catch.', { at: wh });
      const top = Math.max(this.wy, this.bolts[1].y) + 0.6; // above the second bolt: a soft catch needs room to run
      for (let tries = 0; tries < 3; tries++) {
        this.event = null; yield* climbTo(top);
        this.caught = null;
        SL.run(SL.practice({ text: 'Let go as she falls. When the rope snaps tight, hold.', done: () => this.caught === 'soft', fail: () => !!this.caught, max: 30 }), this);
        yield 1.8;
        this.R = Math.min(this.R, this.need() + 0.3); // a snug rope: rope fed while she waited would drop her onto the ledge
        yield* this.slip({ text: tries ? 'Again— falling!' : 'Falling!', practice: true, fast: true });
        if (this.caught === 'soft') { SL.say('wren', 'Soft. Okay. That\'s the catch.', { at: wh }); yield 2; break; }
        SL.say('wren', this.caught === 'hard' ? 'Ow. You grabbed before it bit. Let it run, then hold.' : 'Too long! Hold as soon as the rope snaps tight.', { at: wh }); yield 2.6;
      }
      this.drill = false; this.event = null; this.stallT = 0; this.nags = 0;
      this.ev = [
        { y: 1.5, type: 'say', text: 'Watch me.' },
        { y: 3.4, type: 'say', who: 'cal', text: 'Watching.' },
        { y: 7.0, type: 'slip', text: 'Greasy— FALLING!', teach: true },
        { y: 8.0, type: 'say', text: 'The sea is so loud up here.' },
        { y: 11.6, type: 'slip', text: 'Ah— my foot—' },
        { y: 12.4, type: 'say', text: 'Mum climbed this. In nineteen ninety-eight. It\'s in her book.' },
        { y: 13.5, type: 'blind' },
        { y: 13.9, type: 'okq' },
        { y: 14.6, type: 'slip', text: 'Pumped— Dad— FALLING!' },
        { y: 15.9, type: 'hard' },
        { y: 16.4, type: 'take' },
      ];
      SL.hint('She climbs: RELEASE to feed rope, HOLD to stop or take in.', 8);
      yield () => this.atTop;
      this.showGauge = false;
      SL.audio && (SL.audio.bell(7), SL.audio.motif('wren', 1));
      if (this.blind) { // she's at the anchor: three short tugs
        const a = SL.tug.ask({ q: 'SAFE', win: 8, silence: { id: 'tug:6:safe', c: 'She tugged SAFE from the top. I didn\'t answer, just took her off belay.', w: 'I tugged SAFE from the top and you didn\'t even tug back.' } });
        yield a; SL.tug.end();
        if (a.result !== 'silence') this.adjSoft({ trust: 1 }, 'you answered her on the rope');
        SL.say('narr', 'She\'s safe. You take her off belay with hands that won\'t quite stop.'); yield 2.6;
        this.blind = false;
        SL.say('wren', 'I could feel you down there the whole way.', { at: () => this.wrenHead() }); yield 2.6;
      } else {
        SL.say('wren', 'SAFE! Off belay!', { at: () => this.wrenHead() }); yield 2.4;
        SL.say('cal', 'Off belay!', { at: () => this.calHead() }); yield 1.6;
      }
      const s = this.soft, hd = this.hard + this.hurt;
      if (s >= 2) SL.say('wren', 'Those were the softest catches I\'ve ever had. Who taught you that?', { at: () => this.wrenHead() });
      else if (hd >= 2) SL.say('wren', 'You catch like a brick wall, Dad.', { at: () => this.wrenHead() });
      else SL.say('wren', 'Not bad, old man.', { at: () => this.wrenHead() });
      yield 3;
      SL.flag('ch6catch', { soft: s, hard: this.hard, hurt: this.hurt, clips: this.goodClips || 0 });
      SL.fade(1, 1); yield 1.1;
    },
    *beatSecond() {
      this.atTop = false; // set by the lead: without this the crux and the top fire at the foot of the cliff
      this.who = 'cal'; this.wrenTop = true; this.mode = 'cground'; this.palGoal = 0.5; this.cy = 0.95; this.gi = 0; this.pump = 0;
      SL.fade(0, 1); yield 1;
      SL.say('narr', 'Up top she can\'t hear you either. The rope comes tight in your harness. She\'s got you.'); yield 2.6;
      SL.tug.begin({ rope: this.rC, rev: true });
      const go = SL.tug.ask({ q: 'OK?', win: 10, silence: { id: 'tug:6:ready', c: 'She tugged to ask if I was ready. I just started climbing.', w: 'I asked if you were ready, and you just started climbing.' } });
      SL.hint('She\'s asking if you\'re ready. COMING (— ·) means "climbing".', 8);
      yield go; SL.clearHint(); SL.tug.end();
      if (go.result === 'COMING') this.adjSoft({ trust: 1 }, 'you told her you were climbing');
      else if (go.result !== 'silence') SL.whisper('she wasn\'t sure what you meant', () => this.wrenHead(), '#a9c6ff');
      SL.say('narr', 'Fifty-three years old. You haven\'t seconded anyone since Isa.'); yield 3.4;
      // the first moves are practice: an over-reach or a pumped arm can't fall yet
      this.mode = 'csclimb'; this.drill = true;
      SL.say('narr', 'Your hands remember before you do. Coil low, then reach.');
      yield* SL.practice({ text: 'Hold Space to coil. Let go as the hold above lights up.', nudge: 'Hold, and let go the moment the hold above starts to glow', done: () => this.gi >= 2, max: 35 });
      this.shakeT = 0;
      yield* SL.practice({ text: 'Tap Space: shake out your arms. Best on a big hold.', nudge: 'A quick tap: press and let go at once', done: () => this.shakeT > 0, max: 20 });
      this.drill = false; this.pump = 0;
      SL.hint('HOLD to coil for the next hold. RELEASE to reach. A tap shakes out your arms.', 9);
      let said = 0;
      yield () => {
        if (said === 0 && this.gi >= 4) { said = 1; SL.say('wren', SL.state.trust >= 55 ? 'Looking strong. I\'ve got you.' : 'You okay down there?', { at: () => this.wrenHead() }); }
        if (said === 1 && this.gi >= 9) { said = 2; SL.say('wren', 'Mum\'s book says the crux is a flake. Don\'t trust it.', { at: () => this.wrenHead() }); }
        return this.gi >= CRUX || this.atTop;
      };
      // the crux
      this.mode = 'talk2'; this.shakeT = 2;
      SL.say('narr', 'Your hands are shaking. Not the pump. Something older.'); yield 3;
      SL.say('wren', 'Dad? You\'re shaking. I can feel it through the rope.', { at: () => this.wrenHead() }); yield 2.4;
      SL.tug.begin({ rope: this.rC, rev: true });
      const ch = SL.tug.ask({ q: 'OK?', win: 9, silence: { id: '6:climb on', c: 'My hands shook on her rope and I didn\'t say a word. I climbed on.', w: 'On the sea cliff you were shaking, and you didn\'t say a word. You just climbed.' } });
      SL.hint('Answer her: TAKE (— —) to lean on her rope.  SAFE (· · ·) to climb on.', 9);
      yield ch; SL.clearHint(); SL.tug.end();
      if (ch.result === 'TAKE') {
        SL.flag('ch6take', true);
        SL.say('cal', 'Take. Take, Wren. I need a minute.', { at: () => this.calHead() }); yield 1.6;
        this.wrenLift = 0.2; SL.audio && SL.audio.thump(0.3);
        SL.say('wren', 'Got you. Sit back. I\'ve got all of you.', { at: () => this.wrenHead() }); this.adjSoft({ trust: 4 }, 'you leaned on her'); yield 3.2;
        this.pump = 0;
      } else {
        SL.flag('ch6take', false);
        SL.say('cal', ch.result === 'silence' ? '(Nothing. Just climb.)' : 'I\'m fine. Climbing.', { at: () => this.calHead(), small: ch.result === 'silence' }); this.adjSoft({ freedom: 2 }, 'you trusted her rope'); yield 2;
      }
      this.mode = 'csclimb';
      yield () => this.cruxBroke && !this.body;
      // after the flake breaks
      yield 0.2;
      SL.say('wren', 'GOT YOU. I\'ve got you, Dad.', { at: () => this.wrenHead() }); yield 2.4;
      SL.say('cal', '...The flake went.', { at: () => this.calHead() }); yield 1.8;
      SL.say('wren', 'Told you. Mum\'s book. Go right — there\'s a jug.', { at: () => this.wrenHead() }); this.adjSoft({ trust: 2 }, 'she caught you');
      this.gaps[CRUX] = 0.85; this.gi = CRUX;
      yield 2;
      yield () => this.atTop;
      SL.audio && SL.audio.bell(5);
      SL.say('wren', 'There he is.', { at: () => this.wrenHead() }); yield 2;
      SL.fade(1, 1.2); yield 1.3;
    },
    *beatTop() {
      this.palGoal = 1; this.palT = 0.9; this.mode = 'sit'; this.who = 'cal'; this.cy = TOP; this.wrenTop = true; this.lock = true;
      cam.set(this.anchor[0] + 2.2, TOP + 1.2, 70);
      this.drawPeople = (c, t) => {
        const y = TOP + 0.1, x = this.anchor[0] + 1.4;
        this.cal.face = -1; this.wren.face = -1;
        this.cal.draw(c, { hip: [x + 0.4, y + 0.15], chest: [x + 0.32, y + 0.7], head: [x + 0.3, y + 0.96], hL: [x + 0.0, y + 0.4], hR: [x + 0.1, y + 0.35], fL: [x - 0.35, y + 0.05], fR: [x - 0.25, y + 0.1], kneeSgn: -1, elbowSgn: 1 });
        this.wren.draw(c, { hip: [x - 0.2, y + 0.15], chest: [x - 0.26, y + 0.66], head: [x - 0.28, y + 0.9], hL: [x - 0.6, y + 0.35], hR: [x - 0.5, y + 0.3], fL: [x - 0.85, y + 0.05], fR: [x - 0.78, y + 0.1], kneeSgn: -1, elbowSgn: 1, look: 0.3 });
        // the coiled rope between them
        c.strokeStyle = '#2f7fc1'; c.lineWidth = 0.04; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(x + 0.12, y + 0.1, 0.3 - i * 0.05, 0.08, 0, 0, 6.283); c.stroke(); }
      };
      SL.fade(0, 1.4);
      const hx = () => [this.anchor[0] + 1.1, TOP + 1.3], cx = () => [this.anchor[0] + 1.7, TOP + 1.35];
      yield 1.5;
      SL.say('narr', 'The sea goes gold, then copper. Neither of you wants to coil the rope.'); yield 3.8;
      SL.say('cal', 'I\'d forgotten. The top. What it\'s like.', { at: cx }); yield 2.8;
      SL.say('wren', 'You never said you missed it.', { at: hx }); yield 2.4;
      SL.say('cal', 'I didn\'t let myself.', { at: cx }); yield 2.4;
      SL.say('wren', 'I\'ve been offered a place. Edinburgh. Geology.', { at: hx }); yield 3.2;
      SL.say('cal', 'Edinburgh. That\'s... far.', { at: cx }); yield 2.4;
      SL.say('wren', 'It\'s eight hours. And there\'s the Highlands. Proper mountains.', { at: hx }); yield 3.4;
      SL.say('wren', 'One more route before dark? Somebody has to lead it.', { at: hx }); yield 2.4;
      const ch = SL.choice({ hold: '"I\'ll lead it."', release: '"Your lead."', at: cx, win: 7 });
      yield ch;
      if (ch.result === 'hold') {
        SL.flag('ch6lead', 'cal');
        SL.say('cal', 'I\'ll lead this one. Humour me.', { at: cx }); yield 2.4;
        SL.say('wren', 'Okay. But I\'m checking your knot.', { at: hx }); this.adjSoft({ freedom: -2 }, 'you took the sharp end'); yield 2.6;
      } else {
        SL.flag('ch6lead', 'wren');
        SL.say('cal', 'Your lead. I\'ll second.', { at: cx }); yield 2.2;
        SL.say('wren', 'You\'re getting good at this, you know. Following.', { at: hx }); this.adjSoft({ freedom: 3 }, 'you let her lead'); yield 3;
      }
      SL.say('wren', 'Mum\'s journal stops at Kestrel. Every page after it is blank.', { at: hx }); yield 3.4;
      SL.say('narr', 'She says it like a plan.'); yield 2.8;
      const s = this.soft || 0, hurt = this.hurt || 0;
      const k = hurt ? ['frayed', 'Clove hitch, scuffed — she hit the ledge'] : SL.flag('ch6lead') === 'wren' ? ['free', 'Clove hitch — you seconded her rope'] : s >= 2 ? ['warm', 'Clove hitch — soft catches, all day'] : ['held', 'Clove hitch — you took the sharp end back'];
      SL.knot(SL.state, 6, k[0], k[1]);
    },
    beats: [
      function* () { yield* this.beatLedge(); },
      function* () { yield* this.beatLead(); },
      function* () { yield* this.beatSecond(); },
      function* () { yield* this.beatTop(); },
    ],
    dbg() { return `who ${this.who} mode ${this.mode} wy ${this.wy.toFixed(2)} cy ${this.cy.toFixed(2)} R ${this.R.toFixed(2)} slack ${(this.slack || 0).toFixed(2)} gi ${this.gi} coil ${this.coil.toFixed(2)} pump ${this.pump.toFixed(2)} ${this.body ? 'FALL ' + (this.caught || '-') : ''} s${this.soft}h${this.hard}u${this.hurt}`; },
  });
})();
