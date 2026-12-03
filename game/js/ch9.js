// ch9.js — "Kestrel Ridge": Wren (23) and Cal on Isa's ridge. The climax inverts the verb.
// Traverse: RELEASE to move, HOLD to brace against gusts (the storm keeps coming).
// Lowering: HOLD brakes, RELEASE lets her down. Then she falls — and the only way to hold her is to let go and jump.
(function () {
  const SL = window.SL, A = SL.art, W = SL.W, H = SL.H, I = SL.input, cam = SL.cam;
  const GOAL = 58; // metres of ridge to the cairn

  SL.defChapter(9, {
    title: 'Kestrel Ridge', sub: 'Wren is twenty-three. Her mother\'s ridge.',
    music: { root: 57, prog: [[0, 3, 7, 12], [-4, 3, 8, 12], [-2, 2, 5, 10], [-5, 2, 7, 10]], bpm: 66, density: 0.34 },
    recap: ['Wren is twenty-three. Kestrel Ridge. She doesn\'t know.', 'Isa\'s cairn. Wren wants to know what happened here.', 'Lowering Wren down the north side. Where Isa fell.', 'Hanging on the ridge.', 'Dawn on the ridge.'],
    setup(beat) {
      this.cal = A.Person(Object.assign({}, A.STYLE.cal, { coat: '#c9923e', hair: '#9a948c' }), { s: 1, face: 1 });
      this.wren = A.Person(Object.assign({}, A.STYLE.wren, { coat: '#d43f3a', pants: '#26303f' }), { s: 0.98, kid: 0, face: 1 });
      this.wren.st.hairLen = 5;
      this.wind = new SL.Wind(5, 77); this.wind.speed = 11;
      this.cx = 0; this.wx = 6; this.cph = 0; this.wph = 0; this.prog = 0; this.storm = 0; this.brace = 0; this.stumbles = 0; this.overBrace = 0;
      this.rope = new SL.Rope(24); this.mode = ['traverse', 'cairn', 'lower', 'hang', 'dawn'][beat] || 'traverse';
      this.plume = []; this.flakes = []; for (let i = 0; i < 140; i++) this.flakes.push({ x: Math.random() * W, y: Math.random() * H, s: 0.6 + Math.random() * 1.6 });
      this.gustT = 4; this.flash = 0; this.wStep = 0; this.stepX = null; SL.tug.reset();
      if (beat >= 1) { this.prog = GOAL; this.cx = GOAL; this.wx = GOAL + 4; this.storm = 0.5; }
      if (beat >= 2) this.storm = 0.85;
      if (beat >= 4) this.storm = 0;
      cam.set(this.cx + 3, 1.5, 60);
      SL.audio && (SL.audio.wind(0.4, 0.6), SL.audio.sea(0), SL.audio.water(0));
    },
    crest(x) { return 0.25 * Math.sin(x * 0.45) + 0.12 * Math.sin(x * 1.7 + 1) + 0.06 * Math.sin(x * 4.3); },
    calHead() {
      if (this.mode === 'lower' || this.mode === 'hang' || this.mode === 'alone') return [this.c2x, this.c2y + 0.9];
      return [this.cx, this.crest(this.cx) + 1.9];
    },
    wrenHead() {
      if (this.mode === 'lower' || this.mode === 'hang' || this.mode === 'alone') return [this.w2x, this.w2y + 0.9];
      return [this.wx, this.crest(this.wx) + 1.9];
    },
    adjSoft(d, text) { SL.adj(d, text, () => this.wrenHead()); },
    update(dt) {
      const hold = I.down && !this.lock;
      this.holding = hold;
      this.wind.step(dt);
      this.flash = Math.max(0, this.flash - dt * 3);
      if (this.storm > 0.6 && Math.random() < dt * 0.08 * this.storm) { this.flash = 1; SL.run(this.thunder(), this); }
      if (this.mode === 'traverse') this.traverseStep(dt, hold);
      else if (this.mode === 'lower') this.lowerStep(dt, hold);
      else if (this.mode === 'fall') this.fallStep(dt, hold);
      else if (this.mode === 'hang') this.hangStep(dt, hold);
      // snow
      const w = this.wind.at(this.cx);
      for (const f of this.flakes) { f.x += (60 + w * 22) * f.s * dt; f.y += (25 + f.s * 10) * dt; if (f.x > W + 10) { f.x = -10; f.y = Math.random() * H; } if (f.y > H) f.y = -5; }
      SL.audio && SL.audio.wind(0.25 + w / 20 + this.storm * 0.15 + (this.mode === 'traverse' ? this.pre || 0 : 0) * 0.3, 0.4 + w / 25);
      SL.tug.update(dt);
    },
    crestPath() { return [[this.c2x - 0.15, this.c2y + 0.05], [0, 0.1], [this.w2x, this.w2y + 0.05]]; },
    gusting() { return this.wind.at(this.cx) > this.wind.base + 3; },
    // ---------- the storm takes your voices: only the rope ----------
    *stormCode() {
      SL.tug.learn('SAFE', 'OK?', 'TAKE', 'SLACK', 'COMING', 'HERE');
      SL.tug.begin({ rope: this.rope, lost: () => this.gusting(), risky: () => this.wStep > 0 && !this.gusting(), onYank: () => this.stepYank() });
      SL.say('narr', 'The wind is a wall now. Five metres apart, and you can\'t hear each other. Only the rope.');
      SL.hint('In a gust the rope flaps and eats your tugs. Talk in the lulls.', 8);
      yield 0;
    },
    *stormAsk() {
      const a = SL.tug.ask({ q: 'OK?', win: 11, accept: ['SAFE', 'OK?', 'HERE', 'COMING'], lost: () => this.gusting(), silence: { id: 'tug:9:storm', c: 'In the storm she tugged OK? along the ridge. I kept walking.', w: 'On the ridge I tugged OK? and you just kept walking.' } });
      yield a;
      if (a.result === 'silence') { if (!a.tried) this.adjSoft({ trust: -2 }, 'you left her question hanging'); }
      else if (a.result !== 'yank') { this.adjSoft({ trust: 2 }, 'you answered her on the rope'); yield 0.6; yield SL.tug.send('SAFE'); }
    },
    *rockStep() { // she climbs over a rock tower: a tug now pulls her off it
      this.wStep = 3.6; this.stepX = this.wx; this.gustT = Math.max(this.gustT, 4.5); // a lull while she climbs it
      if (!SL.flag('tugTremble')) { SL.flag('tugTremble', true); SL.hint('She\'s on a hard step — the rope trembles. Don\'t tug now.', 5); }
      yield () => this.wStep <= 0;
    },
    stepYank() {
      if (this.wStep <= 0) return;
      this.wStep = 0; this.wx -= 0.6; this.stumbles++; cam.shake(0.5);
      SL.audio && (SL.audio.thump(0.8), SL.audio.voice('wren', 3));
      SL.burst(this.wx, this.crest(this.wx) + 0.4, 16, { color: '#ffffff', speed: 2, life: 0.8, size: 0.05 });
      this.adjSoft({ trust: -3 }, 'you pulled her off the step');
    },
    *warnGust() { // she sees a big one coming down the ridge: TAKE means brace
      yield SL.tug.send('TAKE');
      const before = this.stumbles;
      this.wind.add(12 + this.storm * 4, 2.4, 1.1, this.cx); this.gustT = Math.max(this.gustT, 6);
      yield 4;
      if (this.stumbles === before) this.adjSoft({ trust: 1 }, 'you read her warning');
    },
    *thunder() { yield 0.4 + Math.random() * 1.2; SL.audio && SL.audio.thump(0.6); cam.shake(0.08); },

    // ---------- traverse ----------
    traverseStep(dt, hold) {
      const wNow = this.wind.at(this.cx), gust = wNow > this.wind.base + 3;
      // gust scheduler: telegraphed by plumes off the crest upwind
      this.gustT -= dt;
      if (this.gustT <= 0 && !this.event) { const amp = 7 + Math.random() * 5 + this.storm * 4; this.wind.add(amp, 1.6 + Math.random() * 1.4, 2.4 * SL.assistK(), this.cx); this.gustT = 4.5 + Math.random() * 4 - this.storm * 1.5; }
      this.brace = SL.damp(this.brace, hold ? 1 : 0, 10, dt);
      if (hold && !this.braceSnd) { this.braceSnd = true; SL.audio && SL.audio.step(0.9); } if (!hold) this.braceSnd = false; // a crunch on every brace
      if (!hold && !this.event) {
        if (Math.sin(this.cph) > 0.95 && !this.stepS) { this.stepS = true; SL.audio && SL.audio.step(0.5); } if (Math.sin(this.cph) < 0) this.stepS = false;
        const v = 0.95 * (1 - this.storm * 0.2);
        this.cx = Math.min(this.cx + v * dt, this.wx - 1.6, this.learn ? 14 : 1e9); this.cph += dt * 6; this.prog = this.cx; // can't walk through her; practice stays on the first stretch
        if (gust) { // caught moving in a gust: stagger
          this.stag = (this.stag || 0) + dt * (wNow - this.wind.base) / 6;
          if (this.stag > 0.5 && !this.learn) { this.stag = -1.2; this.stumbles++; cam.shake(0.5); SL.audio && (SL.audio.thump(0.7), SL.audio.voice('cal', 2)); SL.burst(this.cx, this.crest(this.cx) + 0.2, 14, { color: '#ffffff', speed: 2, life: 0.8, size: 0.05 }); SL.say('wren', ['DAD! Get down when it gusts!', 'Brace! You nearly went over!', 'Dad— please—'][Math.min(2, this.stumbles - 1)], { at: () => this.wrenHead() }); this.adjSoft({ trust: -3 }, 'you nearly went over'); }
        } else this.stag = Math.max(0, (this.stag || 0) - dt);
      } else if (hold && !gust && !this.event && !this.learn) {
        const ah = this.wind.ahead(this.cx);
        if (!ah || ah.d > 1.8) { this.overBrace += dt; this.storm = Math.min(1, this.storm + dt * 0.012); }
      }
      // the storm advances regardless
      this.storm = Math.min(1, this.storm + dt * (this.learn ? 0 : 0.0045));
      // Wren leads at ~5 m ahead, bracing on her own
      const wg = this.wind.at(this.wx) > this.wind.base + 3;
      this.wStep = Math.max(0, this.wStep - dt);
      if (this.wStep > 0) { for (let i = 3; i < this.rope.n - 3; i += 4) this.rope.y[i] += (Math.random() - 0.5) * 0.02; }
      else if (!wg && this.wx < this.cx + 5.5) { this.wx += 1.0 * dt; this.wph += dt * 6; }
      this.wbrace = SL.damp(this.wbrace || 0, wg ? 1 : 0, 8, dt);
      const a = [this.cx + 0.15, this.crest(this.cx) + 0.95 - this.brace * 0.35], b = [this.wx - 0.12, this.crest(this.wx) + 0.95 - this.wbrace * 0.35];
      this.rope.step(dt, a[0], a[1], b[0], b[1], 6.2, { floor: x => this.crest(x) + 0.03, wind: wNow * 0.6, damping: 0.96 });
      // plumes of spindrift lifting off the crest in gusts
      if (Math.random() < dt * (wNow - 4) * 3) SL.emit({ x: cam.left() + Math.random() * (cam.right() - cam.left()), y: this.crest(this.cx) + Math.random() * 0.5, vx: wNow * 0.8, vy: 0.6 + Math.random(), g: -0.2, drag: 0.6, life: 1.6, size: 0.12 + Math.random() * 0.12, color: 'rgba(255,255,255,0.5)', a: 0.5 });
      // the telegraph: before a gust reaches Cal, the crest upwind starts smoking
      const ah = this.wind.ahead(this.cx); this.pre = ah && ah.amp > 0 && ah.d < 2.6 ? 1 - ah.d / 2.6 : 0;
      if (Math.random() < dt * this.pre * 60) { const px = cam.left() + Math.random() * (this.cx - cam.left()); SL.emit({ type: 'streak', x: px, y: this.crest(px) + Math.random() * 0.4, vx: 7 + Math.random() * 5, vy: 1 + Math.random() * 1.5, g: -0.3, drag: 0.3, life: 1.1, size: 0.07, len: 0.14, color: 'rgba(255,255,255,0.85)', a: 0.85 }); }
      SL.audio && SL.audio.heart(this.storm > 0.7 ? 80 : 0);
      cam.target((this.cx + this.wx) / 2 + 1, this.crest(this.cx) + 1.4, 62);
      if (!this.event) for (const e of this.ev || []) if (!e.done && this.cx >= e.x) { e.done = true; if (e.run) SL.run(e.run.call(this), this); else SL.say(e.who || 'wren', e.text, { at: () => e.who === 'cal' ? this.calHead() : this.wrenHead() }); break; }
    },

    // ---------- lowering + the fall (cross-section view) ----------
    // ridge cross-section: crest at (0,0); south face falls to the left, north face to the right with a cornice
    face(x) { return x < 0 ? x * 1.25 : -x * 1.6; },
    lowerStep(dt, hold) {
      if (this.lock) { this.lv = 0; this.placeLowered(); return; }
      // Cal sits just south of the crest; the rope runs over the crest to Wren on the north face
      const v0 = this.lv || 0;
      this.lv = hold ? Math.max(0, v0 - 6 * dt) : Math.min(1.6, v0 + 1.6 * dt);
      this.ld += this.lv * dt;
      if (this.ritualDone === false && this.ld > this.breakAt - 0.05) { this.ld = this.breakAt - 0.05; this.lv = 0; } // she waits at the lip until the knot ritual is said
      SL.audio && SL.audio.reel(this.lv > 0.1 ? this.lv / 1.6 : 0);
      if (this.lv > 1.3) { this.fast = (this.fast || 0) + dt; if (this.fast > 1.2) { this.fast = -2; SL.say('wren', 'Slower! It\'s icy!', { at: () => this.wrenHead() }); if (!this.learn) this.adjSoft({ trust: -1 }); } }
      this.placeLowered();
      if (this.ld >= this.breakAt && this.ritualDone !== false && !this.stopCall) { this.stopCall = true; this.stopT = 0; SL.say('wren', 'STOP! Hold me. Checking the snow. Not rushing it.', { at: () => this.wrenHead() }); }
      if (this.stopCall && !this.broke) { this.stopT += dt; this.heldT = hold ? (this.heldT || 0) + dt : 0; if (this.heldT > 1.0 || this.stopT > 5) { this.broke = true; SL.run(this.cornice(), this); } }
    },
    placeLowered() {
      this.c2x = -0.9; this.c2y = this.face(-0.9) + 0.1;
      const d = this.ld; this.w2x = 0.25 + d * 0.5; this.w2y = this.face(this.w2x) + 0.05 + (this.mode === 'lower' ? 0 : 0);
    },
    *cornice() {
      this.lock = false;
      SL.say('wren', 'Dad, the snow here is—', { at: () => this.wrenHead() });
      yield 0.5;
      // the cornice goes
      SL.audio && (SL.audio.thump(1), SL.audio.snap(), SL.audio.voice('wren', 4));
      cam.shake(0.9); SL.hitstop(0.1); SL.slowmo(0.35, 2.2);
      for (let i = 0; i < 60; i++) SL.emit({ x: this.w2x + Math.random() * 1.5, y: this.w2y + Math.random(), vx: 1 + Math.random() * 2, vy: -Math.random() * 3, g: 9.8, life: 2, size: 0.08 + Math.random() * 0.12, color: '#f2f7fb' });
      SL.clearHint(); this.mode = 'fall'; this.pressedSince = false; this.fallT = 0; this.drag = 0; this.jumped = false; this.upT = 0; this.ropeCut = 0;
      this.body = new SL.Body(this.w2x, this.w2y); this.body.vx = 2.5; this.body.vy = 1;
      if (SL.flag('readJournal')) SL.run(this.echo(), this);
    },
    *echo() {
      yield 1.6; if (this.mode !== 'fall') return;
      SL.say('isa', 'When one falls, the other jumps.', { at: () => [this.c2x - 1.4, this.c2y + 2.2] });
      yield 2.2; if (this.mode !== 'fall') return; // the ch7 tent answer, heard while you decide
      const a = SL.flag('jumpAnswer');
      if (a === 'hold') SL.say('cal', '(I\'d hold on. I always hold on.)', { at: () => this.calHead(), small: true });
      else if (a === 'quiet') SL.say('wren', '(Would you? Jump?)', { small: true });
      yield 2.2; if (this.mode !== 'fall' || !SL.flag('toldTruth')) return; // the cairn confession, heard while you decide
      SL.say('wren', '(Don\'t do it twice.)', { small: true });
    },
    fallStep(dt, hold) {
      this.fallT += dt;
      // she drags Cal toward the crest. Holding digs in — and gets dragged anyway; the rope saws on the cornice.
      const b = this.body; b.step(dt, 0.3, 0.05, this.dragL || (this.dragL = Math.hypot(b.x - 0.3, b.y) + 0.8), { k: 400, c: 30 });
      b.x = Math.max(b.x, -b.y / 1.6 + 0.25);
      if (I.pressed) this.pressedSince = true;
      // letting go counts once you've grabbed since she fell (or after a long beat of not grabbing): a deliberate choice, not a misread frame
      if (this.fallT > 0.6 && !this.pressedSince && !this.hinted) { this.hinted = true; SL.hint('HOLD to dig in — or let go.', 4); }
      if (!hold && (this.pressedSince || this.fallT > 3.0)) this.upT += dt; else this.upT = 0;
      if (this.upT > 0.5 && !this.jumped) { this.jump(); return; }
      if (!this.jumped) {
        this.drag = Math.min(1, this.drag + dt * (hold ? 0.09 : 0.25) / SL.assistK());
        this.c2x = SL.lerp(-0.9, -0.12, this.drag); this.c2y = this.face(this.c2x) + 0.1;
        this.ropeCut = Math.min(1, this.ropeCut + dt * (hold ? 0.12 : 0.05));
        SL.audio && (SL.audio.creak(0.6 + this.drag * 0.4), SL.audio.heart(120));
        if (Math.random() < dt * 10) SL.emit({ x: 0.15, y: 0.02, vx: 0.5, vy: Math.random(), g: 4, life: 0.5, size: 0.02, color: '#efe3c6' });
        if (this.fallT > 7.5 * SL.assistK() && this.drag >= 1) this.heldOn();
      }
    },
    jump() {
      this.jumped = true; this.mode = 'hang'; this.lock = true;
      SL.audio && (SL.audio.whoosh(1), SL.audio.thump(0.8)); cam.shake(0.6); SL.hitstop(0.1);
      SL.flag('ridgeJump', true); SL.audio && (SL.audio.heart(0), SL.audio.creak(0));
      // Cal throws himself off the south side; the rope over the crest catches both
      this.hb = { cx: this.c2x, cy: this.c2y, vx: -2.6, vy: 1.6 };
      SL.run(this.afterJump(), this);
    },
    heldOn() {
      this.mode = 'alone'; this.lock = true; this.w2x = this.body.x; this.w2y = this.body.y;
      SL.flag('ridgeJump', false); SL.audio && (SL.audio.heart(0), SL.audio.creak(0));
      SL.run(this.aloneSeq(), this);
    },

    // ---------- counterweight ----------
    hangStep(dt, hold) {
      if (this.hb) { // Cal's flight off the south side
        const h = this.hb; h.vy -= 9.8 * dt; h.cx += h.vx * dt; h.cy += h.vy * dt;
        if (h.cy < this.cHang) { h.cy = this.cHang; if (!h.landed) { h.landed = true; cam.shake(0.7); SL.audio && SL.audio.thump(1); SL.hitstop(0.12); } h.vx *= 0.3; }
        this.c2x = Math.max(h.cx, -3.2); this.c2y = h.cy;
      }
      if (this.cw) {
        const c = this.cw, last = c.n >= 6, need = last ? 1.9 : 1.3 + c.n * 0.04; // the top (turns 7-8 of ~8) is the hardest: turns slow, slips come sooner
        if (c.sig && !c.sig.done) { /* her tugs are still coming up the rope */ }
        else if (c.turn === 'wren') { // she climbs: you must be the weight
          if (hold) { c.p += dt / need; this.w2y = Math.min(-0.25, this.w2y + dt * 0.45); SL.audio && SL.audio.creak(0.35 + c.n * 0.05); } // her whole weight in your fists, heavier toward the top
          else { SL.audio && SL.audio.creak(0); c.slip += dt; if (c.slip > (last ? 0.3 : 0.5)) { c.slip = -1; SL.say('wren', ['Hold still! I\'m sliding!', 'Dad! Weight! Be my weight!', 'I\'m slipping — HOLD!'][this.learn ? 1 : this.cwSlips % 3], { at: () => this.wrenHead() }); if (!this.learn) { this.w2y = Math.max(this.w2y - 0.3, -2.4); this.cwSlips++; cam.shake(0.2); } } }
        } else { // you climb: release lets the rope run up over the crest with you
          if (!hold) { c.p += dt / need; this.c2y = Math.min(-0.25, this.c2y + dt * 0.55); this.cph += dt * 6; }
          else { c.wait += dt; if (c.wait > 2.5) { c.wait = -3; SL.say('wren', 'Dad, climb! Let it run!', { at: () => this.wrenHead() }); } }
        }
        this.c2x = Math.min(-0.15, this.c2y / 1.25 - 0.15); this.w2x = Math.max(0.3, -this.w2y / 1.6 + 0.3);
        if (c.p >= 1) {
          c.p = 0; c.n++; c.turn = c.turn === 'wren' ? 'cal' : 'wren'; SL.audio && (SL.audio.note(c.n + 2), SL.audio.creak(0)); c.sig = SL.tug.send(c.turn === 'wren' ? 'TAKE' : 'SLACK');
          cam.shake(0.1 + c.n * 0.012); SL.burst(0, 0.12, 8 + c.n, { color: '#f2f7fb', speed: 1.4, life: 0.7, size: 0.05, g: 3 }); // the rope running over the crest throws spindrift
          if (c.n === 3) { SL.audio && SL.audio.whoosh(0.8); SL.say('narr', 'A gust tears over the crest. The rope hums between you.'); }
          if (c.n === 6) SL.say('wren', 'Last bit! Don\'t you dare let go!', { at: () => this.wrenHead() });
        }
        if (this.w2y >= -0.3 && this.c2y >= -0.3) this.cwDone = true;
      }
    },
    *afterJump() {
      this.cHang = -3.0;
      yield 1.4;
      this.hb = null;
      this.w2x = 1.1; this.w2y = -1.5;
      SL.say('narr', 'The rope bites into the crest between you. You on the south face, her on the north. Both hanging. Both held.'); yield 4.2;
      this.adjSoft({ trust: 6, freedom: 6 }, 'you let go');
      SL.say('narr', 'The storm screams over the crest. You can\'t see her. You can\'t hear her. There is only the rope.'); yield 3.6;
      yield* this.isaWord();
      SL.say('narr', 'In a lull, from the far side of the crest: singing. Every song she knows.'); yield 3.6;
      SL.say('cal', '(Badly.)', { at: () => this.calHead(), small: true }); yield 1.8;
      SL.hint('Her tugs call the turns. TAKE (— —): HOLD, be her weight.  SLACK (· —): RELEASE and climb.', 10);
      this.lock = false; this.cw = { turn: 'wren', p: 0, n: 0, slip: 0, wait: 0, sig: SL.tug.send('TAKE') }; this.cwSlips = 0;
      this.learn = true; // her first climb and yours are the lesson: she can't slip yet
      yield () => this.cw.sig.done;
      yield* SL.practice({ text: 'TAKE (— —): hold Space. Be her weight while she climbs.', nudge: 'Press Space and keep holding it', done: () => this.cw.n >= 1, max: 40 });
      yield () => this.cw.sig.done;
      yield* SL.practice({ text: 'SLACK (· —): let go. The rope runs and you climb.', nudge: 'Take your finger off Space', done: () => this.cw.n >= 2, max: 40 });
      this.learn = false;
      let ht = 0, lastN = 0; // stuck on a turn for 15 s: say the rule again
      yield () => { if (this.cw.n !== lastN) { lastN = this.cw.n; ht = 0; } else if ((ht += SL.dt) > 15) { ht = 0; SL.hint(this.cw.turn === 'wren' ? 'Her turn — TAKE (— —): HOLD, be her weight.' : 'Your turn — SLACK (· —): RELEASE and climb.', 6); } return this.cwDone || (this.cw.n >= 10); };
      this.cw = null; this.lock = true;
      SL.slowmo(0.5, 1.4); SL.audio && (SL.audio.creak(0), SL.audio.motif('wren'), SL.audio.motif('cal', 1), SL.audio.bell(5)); // the two leitmotifs meet as the hands do
      SL.say('narr', 'Two hands come over the crest at the same moment. Hers and yours.'); yield 3.6;
      this.done9 = true;
    },
    *isaWord() { // the last word of Isa's code, at the climax
      SL.tug.learn('SAFE', 'OK?', 'TAKE', 'SLACK', 'COMING', 'HERE');
      SL.tug.begin({ path: () => this.crestPath() });
      const q = SL.tug.ask({ q: 'OK?', win: 10, silence: { id: 'tug:9:crest', c: 'Hanging off the ridge she tugged OK? over the crest. I didn\'t answer.', w: 'Hanging off the ridge I tugged OK? and nothing came back.' } });
      yield q;
      if (q.result === 'silence') { SL.say('narr', 'Nothing comes back. Then she tugs again, frantic. OK? OK?'); yield SL.tug.send('..'); yield SL.tug.send('..'); }
      if (SL.flag('ch2here')) { SL.say('narr', 'Then: short, short, long. You sent her that once, behind a rock, when she was eight.'); yield 1.2; }
      const h = SL.tug.ask({ q: 'HERE', win: 12, silence: { id: 'tug:9:here', c: 'On the ridge she sent Isa\'s word up the rope. I didn\'t send it back.', w: 'On the ridge I sent you Mum\'s word, and the rope just hung there.' } });
      yield h;
      SL.flag('tugHereMeant', true);
      if (h.result === 'HERE') {
        SL.flag('tugHere', true);
        SL.audio && (SL.audio.motif('isa'), SL.audio.bell(9)); cam.shake(0.15);
        SL.say('narr', 'Short, short, long. Here. I\'m here.'); yield 3;
        SL.say('isa', 'Here.', { at: () => [-1.6, 1.6] }); yield 2.2;
        SL.say('narr', 'Twenty years ago that word came up a rope to you. Tonight it goes both ways.'); this.adjSoft({ trust: 4, freedom: 2 }, 'you sent Isa\'s word back'); yield 3.8;
      } else {
        SL.flag('tugHere', false);
        SL.say('narr', h.result === 'silence' ? 'She waits. The rope stays quiet. After a while she stops asking.' : 'You tug ' + h.result + '. She sends Isa\'s word once more, softer. Then stops.'); this.adjSoft({ trust: -2 }); yield 3.6;
      }
      SL.tug.end();
    },
    *aloneSeq() {
      SL.say('narr', 'You hold. You hold the way you always have.'); yield 3;
      SL.audio && SL.audio.snap(); cam.shake(0.4);
      SL.say('narr', 'At the edge, the axe catches. The rope is half cut through where it ran over the cornice.'); yield 4;
      SL.tug.learn('SAFE', 'OK?', 'TAKE', 'SLACK', 'COMING', 'HERE');
      SL.tug.begin({ path: () => this.crestPath() });
      const a = SL.tug.ask({ q: 'SAFE', win: 9, silence: { id: 'tug:9:alone', c: 'She tugged SAFE from under the cornice. I didn\'t answer. I just held.', w: 'I tugged SAFE from under the cornice. You just held on.' } });
      yield a; SL.tug.end();
      if (a.result === 'HERE') { SL.flag('tugHere', true); SL.flag('tugHereMeant', true); SL.say('narr', 'You send Isa\'s word over the crest. The rope goes still for a long time. Then: short, short, long.'); yield SL.tug.send('HERE'); yield 2; }
      else SL.flag('tugHere', false);
      SL.say('narr', 'Then the rope starts to twitch: she\'s prusiking up it, alone. Don\'t move. Don\'t pull.'); yield 4;
      yield* SL.practice({ text: 'Keep still: let go of Space and let her climb.', nudge: 'Take your finger off Space', need: 6, max: 40, done: () => {
        if (I.down) { if (!this.pullSaid) { this.pullSaid = true; SL.say('wren', 'Don\'t pull! I\'ve got it!', { at: () => this.wrenHead() }); } return false; } // holding still is the act
        this.w2y = Math.min(-0.3, this.w2y + SL.dt * 0.5); this.w2x = Math.max(0.3, -this.w2y / 1.6 + 0.3); return true; } });
      SL.say('narr', 'She climbs out alone, one prusik at a time, past the frayed place in the rope.'); yield 4;
      SL.say('narr', 'You hear her the whole way up. Singing. Badly.'); yield 3.2;
      SL.say('wren', 'I\'m up. ...I\'m still here, Dad.', { at: () => this.wrenHead() }); yield 3;
      this.adjSoft({ trust: -2, freedom: -4 }, 'you held on');
      this.done9 = true;
    },

    // ---------- drawing ----------
    draw(c) {
      const t = SL.time, st = this.storm;
      const sky = SL.lerpPal({ s: ['#3f6ea8', '#8fb4d6', '#dfe8ee'] }, { s: ['#1b2130', '#3a4152', '#6a6f7c'] }, st).s;
      A.sky(c, this.mode === 'dawn' ? ['#3a4a7a', '#d79a8a', '#f7d6a8'] : sky);
      if (this.flash > 0 && !SL.settings.reduced) { c.fillStyle = `rgba(230,235,255,${this.flash * 0.35})`; c.fillRect(0, 0, W, H); }
      // sea of cloud below + distant peaks
      const crestView = this.mode === 'traverse' || this.mode === 'cairn' || this.mode === 'dawn';
      const gy = crestView ? Math.min(H * 0.85, cam.toScreen(0, -2.6)[1]) - 60 : H * 0.66;
      A.ridge(c, gy - 30, 150, 4.4, cam.x * cam.ppm * 0.04, A.mix('#8ea3c0', '#3a4152', st), { freq: 1.5, sharp: 1 });
      A.ridge(c, gy + 10, 90, 7.2, cam.x * cam.ppm * 0.08, A.mix('#a9bccf', '#4a5262', st), { freq: 1.1, sharp: 1 });
      c.fillStyle = A.rgba(A.mix('#eef2f6', '#5a6070', st), 0.85); c.fillRect(0, gy + 60, W, H);
      for (let i = 0; i < 6; i++) A.cloud(c, ((i * 300 + t * 8) % (W + 400)) - 200, gy + 50 + (i % 3) * 18, 1.4, A.mix('#ffffff', '#6a7080', st), 0.7, i + 90);
      // storm wall rolling in from the west
      if (this.mode === 'traverse' || this.mode === 'cairn') { c.fillStyle = A.rgba('#1a1d28', 0.25 + st * 0.5); const sx = -200 + st * 520; c.beginPath(); c.moveTo(0, 0); c.lineTo(sx + 120, 0); for (let y = 0; y <= H; y += 40) c.lineTo(sx + Math.sin(y * 0.03 + t) * 40, y); c.lineTo(0, H); c.fill(); }
      cam.begin(c);
      if (this.mode === 'traverse' || this.mode === 'cairn' || this.mode === 'dawn') this.drawCrest(c, t);
      else this.drawSection(c, t);
      SL.drawParticles(c);
      cam.end(c);
      c.fillStyle = `rgba(255,255,255,${0.35 + st * 0.4})`; for (const f of this.flakes) c.fillRect(f.x, f.y, f.s * (1.5 + this.wind.at(this.cx) * 0.4), f.s);
      if (this.mode === 'traverse') this.drawClock(c);
      A.vignette(c, 0.45 + st * 0.2); A.grain(c, 0.06);
      SL.tug.draw(c);
    },
    drawCrest(c, t) {
      const L = cam.left() - 1, R = cam.right() + 1;
      // the ridge: a thin blade of snow and rock with the cloud sea far below
      const bot = x => this.crest(x) - 2.2 - 0.7 * (0.5 + 0.5 * Math.sin(x * 1.3) * Math.sin(x * 0.37));
      const g = c.createLinearGradient(0, 0.4, 0, -3.2); g.addColorStop(0, '#f6f8fb'); g.addColorStop(0.25, '#b9c4d0'); g.addColorStop(0.7, '#5d6574'); g.addColorStop(1, '#3a404c');
      c.fillStyle = g; c.beginPath(); c.moveTo(L, bot(L)); for (let x = L; x <= R; x += 0.2) c.lineTo(x, this.crest(x)); for (let x = R; x >= L; x -= 0.3) c.lineTo(x, bot(x)); c.closePath(); c.fill();
      // rock ribs running down the faces
      c.strokeStyle = 'rgba(50,52,64,0.55)'; c.lineWidth = 0.08; c.lineCap = 'round';
      for (let i = Math.floor(L / 1.7); i < R / 1.7; i++) { const x = i * 1.7 + (i * 7 % 3) * 0.2, y = this.crest(x); c.beginPath(); c.moveTo(x, y - 0.25); c.lineTo(x - 0.25 + (i % 2) * 0.4, y - 1.1); c.lineTo(x - 0.1, bot(x) + 0.2); c.stroke(); }
      // wind-scoured lip of the crest
      c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 0.05; c.beginPath(); for (let x = L; x <= R; x += 0.2) x === L ? c.moveTo(x, this.crest(x)) : c.lineTo(x, this.crest(x)); c.stroke();
      // Isa's cairn
      const kx = GOAL + 5.5, ky = this.crest(kx);
      c.fillStyle = '#7a7480'; for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(kx + (i % 2) * 0.05, ky + 0.12 + i * 0.16, 0.28 - i * 0.04, 0.1, 0, 0, 6.283); c.fill(); }
      if (this.stone) { c.fillStyle = '#9a94a0'; c.beginPath(); c.ellipse(kx, ky + 0.95, 0.09, 0.06, 0, 0, 6.283); c.fill(); }
      c.strokeStyle = '#e0782f'; c.lineWidth = 0.04; const fl = Math.sin(t * 9) * 0.12; c.beginPath(); c.moveTo(kx, ky + 0.85); c.quadraticCurveTo(kx + 0.3, ky + 0.85 + fl, kx + 0.55, ky + 0.8 - fl); c.stroke();
      // people
      const cy = this.crest(this.cx), wy = this.crest(this.wx), br = this.brace || 0, wb = this.wbrace || 0, moving = !this.holding && this.mode === 'traverse';
      this.cal.face = 1; this.cal.wind = this.wind.at(this.cx) * 2; this.wren.wind = this.wind.at(this.wx) * 2;
      const Jc = SL.pose.stand(this.cal, this.cx, cy, { walk: this.cph, walkAmp: moving ? 1 : 0, crouch: br * 0.6, lean: -0.15 * br + (this.stag > 0 ? Math.sin(t * 20) * 0.2 : 0), hL: br > 0.5 ? [this.cx - 0.2, cy + 0.15] : null });
      this.cal.draw(c, Jc);
      const wMove = this.mode === 'traverse' && wb < 0.3 && this.wx < this.cx + 5.5;
      this.wren.face = this.mode === 'cairn' || this.mode === 'dawn' ? -1 : 1;
      if (this.stepX != null) { const sx = this.stepX, sy = this.crest(sx); c.fillStyle = '#4b4f5c'; c.beginPath(); c.moveTo(sx - 0.7, sy - 0.1); c.lineTo(sx - 0.35, sy + 0.75); c.lineTo(sx + 0.15, sy + 0.85); c.lineTo(sx + 0.6, sy - 0.1); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(sx - 0.3, sy + 0.74, 0.4, 0.05); }
      const up = this.wStep > 0 ? Math.sin((1 - this.wStep / 3.6) * Math.PI) * 0.7 : 0;
      const Jw = SL.pose.stand(this.wren, this.wx, wy + up, { walk: this.wph, walkAmp: wMove ? 1 : 0, crouch: this.kneel ? 0.7 : wb * 0.6, lean: this.kneel ? 0.2 : -0.15 * wb, hR: this.kneel ? [this.wx - 0.45, wy + 0.5] : null });
      this.wren.draw(c, Jw);
      if (this.mode !== 'dawn') A.rope(c, this.rope, 0.04, '#e05a2a', '#ffd16a', this.cx * 2);
    },
    drawSection(c, t) {
      const L = cam.left() - 1, R = cam.right() + 1;
      // the ridge in cross-section: south face left, north face right with a cornice lip
      const g = c.createLinearGradient(0, 0.3, 0, -8); g.addColorStop(0, '#f2f6fa'); g.addColorStop(0.3, '#b6c2cf'); g.addColorStop(1, '#3c4352');
      c.fillStyle = g; c.beginPath(); c.moveTo(L, this.face(L)); c.lineTo(0, 0.05); c.lineTo(R, this.face(R)); c.lineTo(R, -14); c.lineTo(L, -14); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(L, this.face(L)); c.lineTo(0, 0.05); c.lineTo(R, this.face(R)); c.stroke();
      // rock bands
      c.fillStyle = 'rgba(60,60,72,0.5)'; for (let i = 0; i < 9; i++) { const x = -3 + i * 0.9, y = this.face(x) - 0.3 - (i % 3) * 0.4; c.beginPath(); c.ellipse(x, y, 0.35, 0.12, x < 0 ? 0.9 : -1.0, 0, 6.283); c.fill(); }
      if (!this.broke) { c.fillStyle = '#f7fafc'; c.beginPath(); c.moveTo(-0.1, 0.05); c.lineTo(1.6, 0.0); c.quadraticCurveTo(1.8, -0.25, 1.4, -0.4); c.lineTo(0.2, -0.3); c.fill(); }
      // people
      const hold = this.holding;
      this.cal.face = 1; this.wren.face = -1;
      const cx = this.c2x, cy = this.c2y, wx = this.w2x, wy = this.w2y;
      // Cal: braced on the south side, or hanging after the jump
      let Jc;
      if (this.mode === 'hang' && !this.hb) Jc = SL.pose.hang(this.cal, cx - 0.25, cy, t * 0.5);
      else if (this.hb && !this.hb.landed) { this.cal.face = -1; Jc = { hip: [cx, cy], chest: [cx - 0.3, cy + 0.45], head: [cx - 0.45, cy + 0.65], hL: [cx + 0.3, cy + 0.9], hR: [cx + 0.1, cy + 1.0], fL: [cx + 0.4, cy - 0.6], fR: [cx + 0.6, cy - 0.4], kneeSgn: -1, elbowSgn: 1 }; }
      else Jc = { hip: [cx - 0.3, cy + 0.25], chest: [cx + 0.05 + (hold ? -0.15 : 0), cy + 0.7], head: [cx + 0.12 + (hold ? -0.15 : 0), cy + 0.95], hL: [cx + 0.35, cy + 0.55], hR: [cx + 0.3, cy + 0.65], fL: [cx - 0.8, cy - 0.45], fR: [cx - 0.7, cy - 0.3], kneeSgn: 1, elbowSgn: -1 };
      this.cal.draw(c, Jc);
      // Wren on the north face / falling / hanging
      let Jw;
      if (this.mode === 'fall' || this.mode === 'alone') { const b = this.body || { x: wx, y: wy }; if (this.mode === 'alone') { b.x = wx; b.y = wy; } Jw = SL.pose.hang(this.wren, b.x, b.y, t); }
      else if (this.mode === 'hang') Jw = SL.pose.hang(this.wren, wx, wy, t * 0.5);
      else Jw = { hip: [wx, wy + 0.5], chest: [wx - 0.3, wy + 0.95], head: [wx - 0.42, wy + 1.15], hL: [wx - 0.6, wy + 0.95], hR: [wx - 0.55, wy + 1.0], fL: [wx + 0.35, wy - 0.02], fR: [wx + 0.2, wy + 0.08], kneeSgn: -1, elbowSgn: 1 };
      this.wren.draw(c, Jw);
      // rope over the crest
      const wp = (this.mode === 'fall' && this.body) ? [this.body.x, this.body.y + 0.9] : [Jw.hip[0], Jw.hip[1] + 0.05];
      const cp = [Jc.hip[0] + 0.1, Jc.hip[1] + 0.05];
      c.lineCap = 'round'; c.lineWidth = 0.045; c.strokeStyle = '#e05a2a';
      c.beginPath(); c.moveTo(cp[0], cp[1]); c.lineTo(0, 0.1); c.lineTo(wp[0], wp[1]); c.stroke();
      if (this.ropeCut > 0.05) { A.glow(c, 0.2, 0.05, 0.3 + this.ropeCut * 0.3, '#ffcf8a', 0.5 * this.ropeCut); c.strokeStyle = '#efe3c6'; c.lineWidth = 0.01; for (let i = 0; i < this.ropeCut * 8; i++) { c.beginPath(); c.moveTo(0.15, 0.08); c.lineTo(0.15 + Math.cos(i * 1.7) * 0.12, 0.08 + Math.sin(i * 1.7) * 0.12); c.stroke(); } }
      // counterweight cue
      if (this.cw && (!this.cw.sig || this.cw.sig.done)) { const who = this.cw.turn === 'wren' ? Jw.head : Jc.head; A.glow(c, who[0], who[1], 0.6, this.cw.turn === 'wren' ? '#ffd48a' : '#9fd0ff', 0.45 + 0.2 * Math.sin(t * 6)); }
    },
    drawClock(c) {
      // the storm clock: how far to the cairn vs how close the weather is
      const x0 = W / 2 - 160, y = SL.practicing() ? 104 : 40, w = 320, p = SL.clamp(this.prog / GOAL, 0, 1); // below a try-it panel
      c.save(); c.lineCap = 'round';
      c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 4; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + w, y); c.stroke();
      c.strokeStyle = '#ffe6b0'; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + w * p, y); c.stroke();
      c.fillStyle = '#e0782f'; c.beginPath(); c.arc(x0 + w, y, 6, 0, 6.283); c.fill();
      c.fillStyle = `rgba(40,44,60,${0.5 + this.storm * 0.5})`; c.beginPath(); c.arc(x0 + w * this.storm, y + 14, 7, 0, 6.283); c.fill();
      c.font = 'italic 13px ' + SL.FONT; c.fillStyle = 'rgba(255,245,230,0.7)'; c.textAlign = 'center'; c.fillText('the cairn', x0 + w, y - 12); c.fillText('storm', x0 + w * this.storm, y + 34);
      c.restore();
    },

    // ---------- beats ----------
    *beatTraverse() {
      this.mode = 'traverse'; this.event = true; // no walking or gusts until the rule has been read
      SL.say('narr', 'Kestrel Ridge. Three kilometres of snow and rock, a knife laid on its edge.'); yield 3.8;
      SL.say('wren', 'Weather\'s coming in from the west. Faster than they said.', { at: () => this.wrenHead() }); yield 3;
      // learn the moves on a calm stretch: no gusts until one is sent to learn on, the storm clock stopped, no stumbles
      this.event = false; this.learn = true; this.gustT = 1e9;
      SL.say('wren', 'Walk in the lulls. Drop when it gusts.', { at: () => this.wrenHead() });
      { const x0 = this.cx;
        yield* SL.practice({ text: 'Let go of Space: walk along the crest.', nudge: 'Keep your finger off Space', done: () => this.cx > x0 + 1.2, max: 30 }); }
      yield* SL.practice({ text: 'Hold Space: drop and brace.', nudge: 'Press Space and keep holding it', done: () => I.down, need: 0.6, max: 30 });
      SL.say('wren', 'See the plumes off the crest? That\'s the wind, before it hits.', { at: () => this.wrenHead() });
      for (let tries = 0; tries < 3; tries++) {
        this.wind.add(9, 2, 3.5 * SL.assistK(), this.cx); this.stag = 0;
        let seen = false, passed = false, worst = 0;
        const got = yield* SL.practice({ text: 'Plumes: a gust is coming. Hold Space as it hits, let go after.', nudge: 'When the snow smokes off the crest, hold Space',
          done: () => { const on = this.gusting(); if (on) seen = true; worst = Math.max(worst, this.stag || 0); passed = seen && !on; return passed && worst < 0.3 && !I.down; },
          fail: () => passed && worst >= 0.3, max: 30 });
        if (got) break;
        SL.say('wren', 'You were walking when it hit! Watch the plumes, and drop.', { at: () => this.wrenHead() }); yield 2.8;
      }
      this.learn = false; this.stag = 0; this.gustT = 3;
      SL.hint('Brace only for gusts. Crouching in calm air lets the storm catch up.', 8);
      this.ev = [
        { x: 22, who: 'cal', text: 'She used to say the ridge breathes.' },
        { x: 30, text: 'Tell me about her. Not the accident. Her.' },
        { x: 36, who: 'cal', text: 'She sang when she was scared. Badly. Every song at once.' },
        { x: 40.5, text: 'I sing when I\'m scared.' },
        { x: 43.5, who: 'cal', text: 'I know. Badly.' },
        { x: 46, run: this.stormCode },
        { x: 48.5, run: this.stormAsk },
        { x: 52.5, run: this.rockStep },
        { x: 55, run: this.warnGust },
      ];
      yield () => this.prog >= GOAL;
      SL.tug.end();
      SL.flag('ch9storm', +this.storm.toFixed(2));
      if (this.overBrace > 12) SL.say('wren', 'We\'re too slow. The storm\'s on us.', { at: () => this.wrenHead() });
      yield 1.5;
    },
    *beatCairn() {
      this.mode = 'cairn'; this.lock = true;
      for (let t = 0; t < 2.5; t += SL.dt) { this.cx = SL.damp(this.cx, GOAL + 3.6, 2, SL.dt); this.wx = SL.damp(this.wx, GOAL + 4.9, 2, SL.dt); this.cph += SL.dt * 5; this.wph += SL.dt * 5; cam.target(GOAL + 4.5, this.crest(GOAL) + 1.4, 90); yield 0; }
      cam.target(GOAL + 4.5, this.crest(GOAL) + 1.4, 90);
      this.kneel = true;
      SL.say('narr', 'A small stack of stones. A faded orange sling, tied in a figure eight.'); yield 3.6;
      SL.say('wren', 'Hi, Mum.', { at: () => this.wrenHead() }); yield 2.4;
      const reader = SL.flag('journal') === 'cal' ? 'cal' : 'wren';
      SL.say(reader, '"Top of Kestrel. Cal fell. I jumped. We laughed all the way back up."', { at: () => reader === 'cal' ? this.calHead() : this.wrenHead() }); yield 4.2;
      this.stone = true; SL.audio && SL.audio.clink();
      SL.say('wren', 'Dad. What happened here? Really?', { at: () => this.wrenHead() }); yield 2.6;
      this.lock = false;
      const ch = SL.choice({ hold: 'keep it to yourself', release: 'tell her', at: () => this.calHead(), win: 9 });
      yield ch;
      if (ch.result === 'release') {
        SL.flag('toldTruth', true);
        SL.say('cal', 'She went through the cornice. North side.', { at: () => this.calHead() }); yield 3;
        SL.say('cal', 'On the raft I said nobody was on her other end. I was.', { at: () => this.calHead() }); yield 3.6;
        SL.say('cal', 'I knew the rule. I didn\'t jump. My hands wouldn\'t open.', { at: () => this.calHead() }); yield 3.6;
        SL.say('cal', 'She sent her word up the rope. Short, short, long.', { at: () => this.calHead() }); yield 3.4;
        SL.say('cal', 'Then the rope ran over the edge. And went light.', { at: () => this.calHead() }); yield 3.4;
        SL.say('wren', 'Dad.', { at: () => this.wrenHead() }); yield 1.8;
        SL.say('wren', SL.flag('otherEnd') ? 'I\'m on the other end now. Don\'t do it twice.' : 'Then don\'t do it twice.', { at: () => this.wrenHead() }); yield 3;
        this.adjSoft({ trust: 5 }, 'you told her');
      } else {
        SL.flag('toldTruth', false);
        SL.say('cal', 'The weather turned. That\'s all.', { at: () => this.calHead() }); yield 2.6;
        SL.say('wren', 'On the raft you said nobody was on her other end. Who was?', { at: () => this.wrenHead() }); yield 3.4;
        // the player learns it anyway; Wren gets it at dawn
        SL.say('narr', 'You look at the stones. Her word came up the rope. Your hands wouldn\'t open. Then it went light.'); yield 4.6;
        SL.say('wren', 'Fine. Tell me at the bottom.', { at: () => this.wrenHead() }); yield 2.4;
        this.adjSoft({ trust: -3 }, 'you kept it');
      }
      this.kneel = false;
      SL.say('wren', 'North side\'s quickest off. Lower me down the first bit?', { at: () => this.wrenHead() }); yield 3.2;
      if (SL.flag('toldTruth')) { SL.say('cal', 'North side.', { at: () => this.calHead() }); yield 1.8; SL.say('wren', 'I know. I\'ll test every step.', { at: () => this.wrenHead() }); yield 2.6; }
      else { SL.say('narr', 'North side. You open your mouth. The wind gets there first.'); yield 3.4; }
      SL.fade(1, 1); yield 1.1;
    },
    *beatLower() {
      this.mode = 'lower'; this.storm = Math.max(this.storm, 0.85); this.ld = 0; this.lv = 0; this.broke = false; this.lock = true; this.breakAt = 2.6;
      this.placeLowered();
      cam.set(0, -0.8, 80); cam.target(0.2, -0.8, 80);
      SL.fade(0, 1); yield 1;
      SL.say('narr', 'You, braced on the south side. The rope over the crest. Wren, going down the north.'); yield 4;
      this.lock = false; this.ritualDone = false; this.learn = true; // learning the rope: too fast costs nothing yet
      SL.run((function* () {
      SL.say('wren', SL.flag('gaveHarness') ? 'Mum\'s harness. My bar-tacks. Check them?' : 'I took Mum\'s harness from the attic. I didn\'t ask.', { at: () => this.wrenHead() }); yield 2.8;
      SL.say('cal', SL.flag('gaveHarness') ? 'They\'ll hold.' : 'I know. I re-did the stitching before we left.', { at: () => this.calHead() }); yield 2.4;
      SL.say('wren', 'Is it a good knot?', { at: () => this.wrenHead() }); yield 1.8;
      SL.say('cal', 'Your mum\'s knot. Never ever.', { at: () => this.calHead() }); yield 2.4;
      SL.say('wren', 'Lowering! Slowly!', { at: () => this.wrenHead() }); yield 1.4;
      this.ritualDone = true;
      }).call(this), this);
      yield* SL.practice({ text: 'Let go: the rope runs out and she goes down.', nudge: 'Take your finger off Space', done: () => this.ld > 0.5, max: 30 });
      const braked = yield* SL.practice({ text: 'Hold Space: brake. She stops.', nudge: 'Press Space and keep holding it', done: () => I.down && this.lv < 0.05, need: 0.5, max: 30, fail: () => this.stopCall }); // never still up when she falls
      this.learn = !braked; // too fast only costs once braking has been learned
      yield () => this.mode === 'hang' || this.mode === 'alone';
      yield () => this.done9;
    },
    *beatHang() {
      if (!this.done9) { // resumed here: drop straight into the counterweight
        this.mode = 'hang'; this.c2x = -2.5; this.c2y = -3.0; this.w2x = 1.1; this.w2y = -1.5; this.broke = true; this.lock = true;
        cam.set(0.2, -0.8, 80);
        SL.flag('ridgeJump') === false ? SL.run(this.aloneSeq(), this) : (this.hb = { cx: -0.3, cy: -0.5, vx: -2, vy: 0.5 }, SL.run(this.afterJump(), this));
        yield () => this.done9;
      }
      SL.fade(1, 1.4); yield 1.5;
    },
    *beatDawn() {
      this.mode = 'dawn'; this.storm = 0; this.lock = true; this.cx = GOAL + 3.6; this.wx = GOAL + 4.9; this.stone = true;
      cam.set(GOAL + 4.5, this.crest(GOAL) + 1.4, 80);
      SL.fade(0, 2); yield 2.2;
      SL.say('narr', 'Dawn. You sat out the storm in a snow hole below the crest. Neither of you slept.'); yield 4;
      const jumped = SL.flag('ridgeJump');
      for (const [who, t] of SL.dawnLines(SL.state.flags)) { SL.say(who, t, { at: () => who === 'cal' ? this.calHead() : this.wrenHead() }); yield 1.3 + t.length / 18; }
      if (SL.flag('tugHere')) { SL.say('wren', jumped ? 'Short, short, long. You sent it back.' : 'Short, short, long. You sent it first.', { at: () => this.wrenHead() }); yield 2.8; SL.say('cal', 'It was hers. Now it\'s yours.', { at: () => this.calHead() }); yield 2.8; }
      else { const n = SL.flag('tugSilence') || 0; if (n >= 2) { SL.say('wren', 'My questions on the rope just hung there. I counted. ' + (['', '', 'Twice.', 'Three times.', 'Four times.'][n] || 'More than four.'), { at: () => this.wrenHead() }); yield 4.4; } }
      // Venus, the morning star: she finds it for him now
      SL.say('wren', 'Look. Over the col. Venus.', { at: () => this.wrenHead() }); yield 2.4;
      SL.say('cal', 'Your mum used to find it for me.', { at: () => this.calHead() }); yield 2.6;
      SL.say('wren', 'I know. My turn.', { at: () => this.wrenHead() }); yield 2.6;
      SL.say('narr', { team: 'Below you, the whole range. She\'s already looking at the next ridge.', short: 'Below you, the whole range. She looks at it a long time. Then at you.', solo: 'Below you, the whole range. She\'s already picked the next ridge. She doesn\'t ask.', frayed: 'Below you, the whole range. She coils the rope before you\'re up. Her end, then yours.' }[SL.ending(SL.state)]); yield 3.6;
      const slips = this.cwSlips || 0;
      SL.knot(SL.state, 9, jumped ? (slips >= 3 ? 'warm' : 'gold') : 'held', jumped ? 'Figure-eight on a bight — when one fell, the other jumped' : 'Munter hitch, half cut — you held, she climbed out alone');
    },
    logbook() { const F = SL.state.flags; return { lines: [
      F.ridgeJump ? 'Kestrel. She went through the cornice. I jumped. Twenty years late.' : 'Kestrel. She went through the cornice. I held on. Again.',
      F.toldTruth ? 'Told her at the cairn. All of it. The rope going light.' : 'Kept it at the cairn. She had it out of me by morning.',
      F.tugHere ? (F.ridgeJump ? 'Her word came over the crest. I sent it back.' : 'I sent Isa\'s word over the crest. She sent it back.') : 'Venus over the col at dawn. She found it for me.',
    ], remember: F.ridgeJump ? 'Both hanging. Both held.' : 'She climbed out alone.' }; },
    beats: [
      function* () { yield* this.beatTraverse(); },
      function* () { yield* this.beatCairn(); },
      function* () { yield* this.beatLower(); },
      function* () { yield* this.beatHang(); },
      function* () { yield* this.beatDawn(); },
    ],
    dbg() { return `mode ${this.mode} prog ${this.prog.toFixed(1)} storm ${this.storm.toFixed(2)} wind ${this.wind.at(this.cx).toFixed(1)} ${this.mode === 'fall' ? 'drag ' + this.drag.toFixed(2) + ' up ' + this.upT.toFixed(2) : ''} ${this.cw ? 'cw ' + this.cw.turn + ' ' + this.cw.n + ' ' + this.cw.p.toFixed(2) : ''} w2y ${(this.w2y || 0).toFixed(2)} c2y ${(this.c2y || 0).toFixed(2)}`; },
  });
})();
