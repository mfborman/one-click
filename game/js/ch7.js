// ch7.js — "Crevasse": Wren (19), roped together on a glacier.
// Walking: RELEASE = you walk (rope slackens), HOLD = you stop and brace (rope tightens). Keep it just off the snow.
// Arrest: HOLD digs the axe in — on her swing. Haul: tap to call "kick!", HOLD while she kicks (unweighted).
(function () {
  const SL = window.SL, A = SL.art, W = SL.W, H = SL.H, I = SL.input, cam = SL.cam;
  const SKY = ['#1d3f78', '#4f86c2', '#bcd8ec', '#eef4f6'];
  const ROPE_L = 9;
  const LIP = 66;

  SL.defChapter(7, {
    title: 'Crevasse', sub: 'Wren is nineteen. A glacier, roped together.',
    music: { root: 64, prog: [[0, 7, 12, 16], [-3, 4, 9, 12], [-7, 0, 5, 9], [-5, 2, 7, 11]], bpm: 60, density: 0.2 },
    recap: ['Wren is nineteen. Crossing the glacier, roped together.', 'She went through a snow bridge.', 'She\'s under the lip. Only the rope can talk.', 'Hauling her out of the crevasse.', 'Night in the tent. Isa\'s journal, and her rule.'],
    setup(beat) {
      this.cal = A.Person(Object.assign({}, A.STYLE.cal, { coat: '#d8a24a', coat2: '#a8782e', hair: '#7a7068' }), { s: 1, face: 1 });
      this.wren = A.Person(Object.assign({}, A.STYLE.wren, { coat: '#d9473f', pants: '#2b3445' }), { s: 0.97, kid: 0, face: 1 });
      this.wren.st.hairLen = 5;
      this.cx = -7; this.wx = 0.5; this.wv = 0; this.wph = 0; this.cph = 0; this.rope = new SL.Rope(32);
      this.mode = beat === 0 ? 'walk' : beat === 4 ? 'tent' : 'pre'; this.wy = -2.5; this.busyT = 0; this.giveT = 0; this.tentRope = false; this.sketch = null; SL.tug.reset();
      this.ev = []; this.drags = 0; this.kicks = 0; this.yanks = 0; this.dragT = 0; this.jumps = 0; this.badJumps = 0;
      this.stam = 1; this.slide = 0; this.depth = 3; this.swing = 0; this.saw = 0; this.lipFalls = 0; this.drillT = 0;
      this.flakes = []; for (let i = 0; i < 80; i++) this.flakes.push({ x: Math.random() * W, y: Math.random() * H, s: 0.5 + Math.random() * 1.5 });
      if (beat >= 1) { this.wx = LIP + 0.4; this.cx = LIP - 6; }
      cam.set(this.cx + 4, 1.4, 70);
      SL.audio && (SL.audio.wind(0.3, 0.55), SL.audio.sea(0), SL.audio.water(0));
    },
    surf(x) { return 0.05 * Math.sin(x * 0.7) + 0.03 * Math.sin(x * 1.9 + 1) - (Math.abs(x - LIP) < 1.6 && this.mode === 'walk' ? 0.05 * Math.cos((x - LIP) / 1.6 * Math.PI / 2) : 0); },
    calHead() { if (this.mode === 'arrest' || this.mode === 'haul' || this.mode === 'below') return [this.cx, 0.9]; return [this.cx, 2.0]; },
    wrenHead() { if (this.mode === 'tent') return [cam.x + 1.2, cam.y + 1]; if (this.mode === 'arrest' || this.mode === 'haul' || this.mode === 'below') return [LIP + 0.6, Math.min(1.2, this.wy + 1.6)]; return [this.wx, 2.0]; },
    adjSoft(d, text) { SL.adj(d, text, () => this.wrenHead()); },
    update(dt) {
      const hold = I.down && !this.lock;
      this.holding = hold;
      if (this.mode === 'walk') this.walkStep(dt, hold);
      else if (this.mode === 'arrest') this.arrestStep(dt, hold);
      else if (this.mode === 'haul') this.haulStep(dt, hold);
      else if (this.mode === 'below') this.belowStep(dt, hold);
      // rope
      if (this.mode === 'walk') {
        const a = [this.cx + 0.15, 0.95 + this.surf(this.cx)], b = [this.wx - 0.12, 0.95 + this.surf(this.wx)];
        this.rope.step(dt, a[0], a[1], b[0], b[1], ROPE_L, { floor: x => this.surf(x) + 0.03, damping: 0.96, iters: 20 });
      } else if (this.mode === 'arrest' || this.mode === 'haul' || this.mode === 'below') {
        const a = [this.cx + 0.5, 0.25], b = [LIP + 0.35 + this.swing, this.wy + 0.95];
        const d = Math.hypot(LIP - a[0], a[1]) + Math.hypot(b[0] - LIP, b[1]);
        this.rope.step(dt, a[0], a[1], b[0], b[1], d, { floor: x => (x < LIP - 0.05 ? 0.03 : -99), damping: 0.95, iters: 20 });
        // the rope runs over the lip: keep nodes out of the snow edge
        for (let i = 1; i < this.rope.n - 1; i++) if (this.rope.x[i] > LIP - 0.1 && this.rope.x[i] < LIP + 0.3 && this.rope.y[i] < 0.02 && this.rope.y[i] > -0.3) { this.rope.x[i] = Math.max(this.rope.x[i], LIP + 0.02); }
      }
      // snow drift
      for (const f of this.flakes) { f.x -= (40 + f.s * 30) * dt; f.y += (8 + f.s * 6) * dt; if (f.x < -10) { f.x = W + 10; f.y = Math.random() * H; } if (f.y > H) f.y = -5; }
      SL.audio && SL.audio.wind(0.25 + (this.mode === 'tent' ? -0.1 : 0) + Math.sin(SL.time * 0.3) * 0.05, 0.5);
      if (this.mode === 'walk') cam.target((this.cx + this.wx) / 2 + 1, 1.5, 72);
      else if (this.mode === 'arrest' || this.mode === 'haul' || this.mode === 'below') cam.target(LIP - 0.8, Math.min(0.2, this.wy * 0.5), 66);
      SL.tug.update(dt);
    },

    // ---------- below the lip: she can't hear you; the rope is the only voice ----------
    belowStep(dt, hold) {
      this.swing = SL.damp(this.swing, 0, 1.5, dt);
      SL.audio && SL.audio.creak(0.15);
      if (this.busyT > 0) { // rigging prusiks: busy hands, trembling rope, ice chips
        this.busyT -= dt;
        for (let i = 3; i < this.rope.n - 3; i += 4) this.rope.x[i] += (Math.random() - 0.5) * 0.015;
        if (Math.random() < dt * 12) SL.emit({ x: LIP + 0.2 + Math.random() * 0.9, y: this.wy + 1 + Math.random() * 0.8, vx: (Math.random() - 0.5) * 0.5, vy: -0.5, g: 6, life: 1.2, size: 0.025 + Math.random() * 0.02, color: '#dff2ff' });
      }
      if (this.giveT > 0) { // she asked for slack: letting go pays it out, holding keeps it
        this.giveT -= dt;
        if (!hold) { const d = 0.35 * dt; this.given = (this.given || 0) + d; this.wy -= d; this.rope.run = (this.rope.run || 0) - d * 3; SL.audio && SL.audio.reel(0.4); } else SL.audio && SL.audio.reel(0);
      }
    },
    dropAxe() { // a tug while she rigs: she drops her axe (the haul gets harder)
      this.busyT = 0;
      if (SL.flag('tugDrop')) return;
      SL.flag('tugDrop', true); this.adjSoft({ trust: -3 }, 'you tugged her mid-rig');
      SL.emit({ x: LIP + 0.7, y: this.wy + 0.9, vx: 0.15, vy: 0.4, g: 7, life: 2.4, size: 0.07, color: '#3a3a40' });
      SL.run((function* () { yield 0.3; SL.audio && SL.audio.clink(); SL.say('narr', 'Your tug jerks her sideways. Something small and metal falls a long, long way. Her axe.'); yield 2; SL.audio && SL.audio.clink(); })(), this);
    },

    // ---------- walking ----------
    walkStep(dt, hold) {
      // Wren's pace comes from the script
      let v = this.wTarget == null ? 0.85 : this.wTarget;
      if (!hold) { this.cx += 1.12 * dt; this.cph += dt * 7; if (Math.sin(this.cph) > 0.95 && !this.stepS) { this.stepS = true; SL.audio && SL.audio.step(0.5); } if (Math.sin(this.cph) < 0) this.stepS = false; }
      const d = this.wx - this.cx, s = ROPE_L - d; // after your step: walking on frees a tight rope instead of dragging her along still "anchored"
      this.slack = s;
      if (s <= 0.05 && v > 0) { // the rope comes tight: she's yanked
        v = 0; this.wx = this.cx + ROPE_L - 0.04; // inside the 0.05 test, or the yank flickers on/off and never registers
        this.yankT = (this.yankT || 0) + (this.drill ? 0 : dt); // practising: she stops, nobody minds
        if (this.yankT > 0.7) { this.yankT = -2.5; this.yanks++; if (this.yanks <= 5) { SL.say('wren', ['Hey— you\'re anchoring me!', 'Dad. Walk.', 'I can\'t move if you plant yourself.', 'You\'re doing it again.', 'DAD.'][this.yanks - 1], { at: () => this.wrenHead() }); this.adjSoft({ freedom: -2 }, 'you held her back'); cam.shake(0.1); } else if ((this.yanks - 5) % 3 === 1) SL.hint('RELEASE Space to walk. She can\'t move while you brace.', 5); }
      } else this.yankT = Math.max(0, (this.yankT || 0) - dt);
      if (this.cx > this.wx - 0.9) this.cx = this.wx - 0.9;
      this.wx += v * dt; if (v > 0) this.wph += dt * 7 * v;
      // too much rope lying in the snow
      if (s > 3.2 && !this.drill) { this.dragT += dt; if (this.dragT > 4) { this.dragT = -4; SL.say('wren', ['Rope\'s dragging, Dad. If I go in, I go DEEP.', 'Too much slack! Take some in.', 'Keep it off the snow!'][this.drags++ % 3 || 0], { at: () => this.wrenHead() }); this.adjSoft({ trust: -1 }); } }
      else this.dragT = Math.max(0, this.dragT - dt);
      // scripted events
      if (!this.event) for (const e of this.ev) if (!e.done && this.wx >= e.x) { e.done = true; SL.run(this.handle(e), this); break; }
    },
    *handle(e) {
      this.event = e;
      if (e.type === 'say') { SL.say(e.who || 'wren', e.text, { at: () => e.who === 'cal' ? this.calHead() : this.wrenHead() }); yield 0.2; }
      else if (e.type === 'probe') {
        this.wTarget = 0; this.probe = true; SL.say('wren', e.text || 'Probing.', { at: () => this.wrenHead() });
        yield e.dur || 2.6; this.probe = false; this.wTarget = null;
      } else if (e.type === 'fast') { this.wTarget = 1.35; SL.say('wren', e.text, { at: () => this.wrenHead() }); yield e.dur; this.wTarget = null; }
      else if (e.type === 'jump') for (let tries = 0; ; tries++) { // a practice jump that falls short costs nothing: she goes again
        this.wTarget = 0; this.drill = e.drill; SL.say('wren', tries ? 'Again. Rope first!' : e.text || 'Crack. Jumping it — give me rope!', { at: () => this.wrenHead() });
        let t = 0;
        if (e.drill) yield* SL.practice({ text: 'She jumps in a moment. Let go: walk up and give her slack.', done: () => (t += SL.dt) > 2.4 && this.slack >= 0.8, fail: () => t > 2.4 });
        else yield 1.4;
        // the jump needs ~1 m of slack
        const ok = this.slack >= 0.8;
        this.jumpT = 0; this.jumping = true; SL.audio && SL.audio.whoosh(0.4);
        const x0 = this.wx, gain = ok ? 1.6 : Math.max(0.3, this.slack + 0.2);
        for (let t = 0; t < 0.6; t += SL.dt) { this.wx = x0 + gain * SL.ease.outCubic(t / 0.6); this.jy = Math.sin(t / 0.6 * Math.PI) * 0.45; yield 0; }
        this.jy = 0; this.jumping = false; SL.audio && SL.audio.step(1.2);
        this.jumps++;
        if (!ok) { cam.shake(0.3); SL.burst(this.wx, 0.1, 14, { color: '#ffffff', speed: 1.5, life: 0.8, size: 0.05 }); SL.say('wren', 'WHOA— the rope yanked me back! I nearly landed IN it!', { at: () => this.wrenHead() }); if (!e.drill) { this.badJumps++; this.adjSoft({ trust: -3, freedom: -1 }, 'yanked mid-jump'); } yield 2.4; }
        else { SL.say('wren', 'Over. Thanks.', { at: () => this.wrenHead() }); if (!e.drill) this.adjSoft({ trust: 1 }); }
        if (!ok && e.drill && tries < 2) { SL.say('cal', 'Slack before she jumps. Walk up to her.', { at: () => this.calHead() }); yield 2; continue; }
        this.drill = false; this.wTarget = null; break;
      }
      else if (e.type === 'break') {
        yield* this.breakThrough();
      }
      this.event = null;
    },
    *breakThrough() {
      this.wTarget = 0.6;
      SL.say('wren', 'Dad... the snow sounds hollow here—', { at: () => this.wrenHead() });
      yield 0.9;
      // through!
      const s = Math.max(0, this.slack);
      this.fallSlack = s;
      SL.audio && (SL.audio.thump(1), SL.audio.whoosh(1), SL.audio.voice('wren', 3));
      cam.shake(0.7); SL.hitstop(0.08);
      for (let i = 0; i < 40; i++) SL.emit({ x: this.wx + (Math.random() - 0.5) * 1.2, y: 0.1, vx: (Math.random() - 0.5) * 3, vy: Math.random() * 3, g: 9, life: 1.2, size: 0.04 + Math.random() * 0.06, color: '#f2f7fb' });
      this.mode = 'arrest'; this.wy = 0; this.slideV = Math.min(4.2, 1.2 + s * 0.7); this.depth = 1.6 + s; this.swingAmp = 0.6 + s * 0.12; this.arrestT = 0;
      SL.slowmo(0.5, 0.8);
      this.drill = true; this.cx0 = this.cx; // the first swings are practice (beatArrest)
      SL.flag('ch7slack', +s.toFixed(1));
    },

    // ---------- arrest ----------
    arrestStep(dt, hold) {
      this.arrestT += dt; if (this.drill) this.drillT += dt; // her swing doesn't die down while you practise
      // she drops into the crevasse, swinging
      this.wy = SL.damp(this.wy, -this.depth, 5, dt);
      const amp = this.swingAmp * Math.exp(-(this.arrestT - this.drillT) / 9), ph = this.arrestT * 3.6;
      this.swing = Math.sin(ph) * amp;
      const load = 0.4 + Math.max(0, Math.sin(ph)) * amp * 1.7 + (this.arrestT < 0.5 ? 0.8 : 0);
      this.load = load;
      const fr = hold ? (this.stam > 0 ? 1.15 : 0.38) : 0.6;
      if (hold) this.stam = Math.max(0, this.stam - dt * 0.26); else this.stam = Math.min(1, this.stam + dt * 0.34);
      const acc = (load - fr) * 3.2;
      this.slideV = Math.max(0, this.slideV + acc * dt - this.slideV * (hold && this.stam > 0 ? 3 : 0.4) * dt);
      if (this.drill) this.slideV = Math.min(this.slideV, 0.5); // practising: a slow drag you can see stop
      if (this.slideV > 0.05) {
        this.cx += this.slideV * dt; this.wy -= this.slideV * dt * 0.3; this.depth += this.slideV * dt;
        if (hold && Math.random() < dt * 30) SL.emit({ x: this.cx + 1.0, y: 0.1, vx: -1 - Math.random(), vy: Math.random() * 1.5, g: 6, life: 0.6, size: 0.04, color: '#ffffff', a: 0.8 });
        SL.audio && SL.audio.reel(Math.min(1, this.slideV));
      } else SL.audio && SL.audio.reel(0);
      if (hold && load > 1.1 && this.stam > 0) this.bite = (this.bite || 0) + dt;
      const stop = this.drill ? Math.max(this.cx0, Math.min(this.cx0 + 1, LIP - 1.3)) : Infinity; // practising: a metre of slide at most, never to the lip
      if (this.cx > stop) { this.cx = stop; this.slideV = 0; }
      if (this.cx > LIP - 1.25) { // dragged to the lip
        this.cx = LIP - 1.25; this.slideV = 0;
        if (!this.atLip) { this.atLip = true; cam.shake(0.5); SL.audio && SL.audio.thump(0.9); SL.say('cal', 'NO— no no no—', { at: () => this.calHead() }); this.depth += 1.2; }
      }
      SL.audio && SL.audio.creak(SL.clamp(load / 2.5, 0, 1));
      SL.audio && SL.audio.heart(90 + load * 20);
    },

    // ---------- haul ----------
    haulStep(dt, hold) {
      this.swing = SL.damp(this.swing, 0, 2, dt);
      // a tap is a call: "Kick!"
      if (I.pressed) this.pressT = SL.time;
      if (I.released && SL.time - (this.pressT || 0) < 0.25 && !this.kicking && !this.callPending) {
        SL.tug.fire('cal', false); SL.whisper('one tug: kick', () => this.calHead(), '#ffd9b0');
        const lat = 0.25 + (1 - SL.state.trust / 100) * 1.5;
        const ignore = !this.drill && SL.state.trust < 40 && Math.random() < 0.35;
        this.callPending = !ignore; this.kickAt = SL.time + lat;
        if (ignore) SL.whisper('she didn\'t feel it', () => this.wrenHead(), '#a9c6ff');
      }
      this.selfT = (this.selfT || 0) - dt;
      if (!this.kicking && ((this.callPending && SL.time >= this.kickAt) || (this.selfT <= 0 && !this.callPending && !this.drill))) {
        this.kicking = 0.75; this.callPending = false; this.selfT = 2.4 + Math.random() * 0.8; // same rhythm at any trust: a struggling haul shouldn't get fewer kicks
        this.kicks++; SL.tug.fire('wren', false); // she tugs once as she kicks
        SL.audio && SL.audio.thump(0.4); SL.burst(LIP + 0.75, this.wy + 0.3, 8, { color: '#dff2ff', speed: 1, life: 0.6, size: 0.04 });
      }
      if (this.kicking) this.kicking = Math.max(0, this.kicking - dt);
      if (hold) {
        if (this.kicking) { const d = (SL.flag('tugDrop') ? 0.5 : 0.75) * dt; this.wy = Math.min(0, this.wy + d); this.rope.run = (this.rope.run || 0) + d * 3; SL.audio && SL.audio.reel(0.7); this.hauled = (this.hauled || 0) + d; }
        else if (this.lipFalls >= 2) { this.saw = 0; SL.audio && SL.audio.reel(0); } // the lesson is learnt: dead weight just doesn't move now
        else { this.saw += dt; SL.audio && SL.audio.reel(0); SL.audio && SL.audio.creak(0.8); if (Math.random() < dt * 8) SL.emit({ x: LIP, y: 0.0, vx: 0.4, vy: -0.6, g: 3, life: 0.6, size: 0.03, color: '#ffffff' }); }
      } else { this.saw = Math.max(0, this.saw - dt * 0.4); SL.audio && SL.audio.creak(0.1); }
      if (this.saw > 2.2 && !this.drill) { // the lip collapses under the loaded rope
        this.saw = 0; this.lipFalls++; this.wy = Math.max(this.wy - 0.5, Math.min(this.wy, -3.2)); cam.shake(0.4); SL.audio && SL.audio.thump(0.7);
        for (let i = 0; i < 16; i++) SL.emit({ x: LIP + Math.random() * 0.3, y: 0, vx: Math.random(), vy: -Math.random(), g: 9, life: 1.2, size: 0.05, color: '#eef6fb' });
        SL.say('wren', 'The lip! It\'s breaking off on me!', { at: () => this.wrenHead() }); this.adjSoft({ trust: -2 }, 'you hauled on dead weight');
        if (this.lipFalls === 2) SL.hint('Pull ONLY when she kicks — feel for it.', 6);
      }
      if (this.wy >= -0.05) this.out = true;
    },

    // ---------- drawing ----------
    draw(c) {
      const t = SL.time;
      if (this.mode === 'tent') return this.drawTent(c, t);
      A.sky(c, SKY);
      A.glow(c, W * 0.78, 120, 220, '#ffffff', 0.5, true);
      // mountains
      const cx = cam.x * cam.ppm, gy = Math.min(H * 0.8, cam.toScreen(0, 0)[1]);
      A.ridge(c, gy - 70, 190, 3.1, cx * 0.05, '#a9bfd8', { freq: 1.6, sharp: 1 });
      A.ridge(c, gy - 40, 130, 5.7, cx * 0.1, '#86a2c2', { freq: 1.2, sharp: 1 });
      A.ridge(c, gy - 10, 70, 8.2, cx * 0.18, '#cddbe9', { freq: 0.9, sharp: 0.6 });
      cam.begin(c);
      const L = cam.left() - 1, R = cam.right() + 1;
      // glacier surface
      const g = c.createLinearGradient(0, 0.2, 0, -6); g.addColorStop(0, '#f4f8fb'); g.addColorStop(0.15, '#d9e6ef'); g.addColorStop(1, '#8fb0c9');
      c.fillStyle = g; c.beginPath(); c.moveTo(L, -8);
      for (let x = L; x <= R; x += 0.25) { if (this.mode !== 'walk' && x > LIP - 0.02 && x < LIP + 1.4) { c.lineTo(x, -8); continue; } c.lineTo(x, this.surf(x)); }
      c.lineTo(R, -8); c.fill();
      // sastrugi + old cracks
      c.strokeStyle = 'rgba(90,130,170,0.25)'; c.lineWidth = 0.02;
      for (let i = Math.floor(L / 3); i < R / 3; i++) { const x = i * 3 + (i * 7 % 3); c.beginPath(); c.moveTo(x, this.surf(x) - 0.05); c.quadraticCurveTo(x + 0.6, -0.12, x + 1.4, this.surf(x + 1.4) - 0.04); c.stroke(); }
      for (const cr of [27.5, 53.5]) { c.strokeStyle = '#2c5d8a'; c.lineWidth = 0.08; c.beginPath(); c.moveTo(cr, this.surf(cr) + 0.01); c.lineTo(cr + 0.15, -0.35); c.stroke(); c.fillStyle = 'rgba(44,93,138,0.35)'; c.fillRect(cr - 0.05, -0.6, 0.3, 0.6); }
      // the hidden bridge: a faint sag + shadow line (readable if you look)
      if (this.mode === 'walk') { c.strokeStyle = 'rgba(120,160,200,0.35)'; c.lineWidth = 0.03; c.beginPath(); c.moveTo(LIP - 1.3, -0.02); c.quadraticCurveTo(LIP, -0.1, LIP + 1.3, -0.02); c.stroke(); }
      // crevasse cutaway
      if (this.mode !== 'walk') this.drawCrevasse(c, t);
      // people
      if (this.mode === 'walk') this.drawWalk(c, t);
      else this.drawArrest(c, t);
      SL.drawParticles(c);
      cam.end(c);
      // blowing snow
      c.fillStyle = 'rgba(255,255,255,0.6)'; for (const f of this.flakes) c.fillRect(f.x, f.y, f.s * 1.6, f.s);
      if (this.mode === 'arrest') this.drawStam(c);
      A.vignette(c, 0.4); A.grain(c, 0.05);
      SL.tug.draw(c);
    },
    drawCrevasse(c, t) {
      const x0 = LIP, x1 = LIP + 1.4, bot = -14;
      const g = c.createLinearGradient(0, 0, 0, -9); g.addColorStop(0, '#5aa0cf'); g.addColorStop(0.4, '#1f5c8f'); g.addColorStop(1, '#06182c');
      c.fillStyle = g; c.beginPath(); c.moveTo(x0, 0.02); c.lineTo(x1, 0.02); c.lineTo(x1 - 0.2, bot); c.lineTo(x0 + 0.3, bot); c.closePath(); c.fill();
      // ice wall striations
      c.strokeStyle = 'rgba(200,235,255,0.25)'; c.lineWidth = 0.02;
      for (let i = 0; i < 14; i++) { const y = -0.4 - i * 0.6; c.beginPath(); c.moveTo(x0 + 0.02 * i, y); c.lineTo(x0 + 0.25, y - 0.2); c.stroke(); c.beginPath(); c.moveTo(x1 - 0.02 * i, y - 0.3); c.lineTo(x1 - 0.3, y - 0.45); c.stroke(); }
      // lip overhang
      c.fillStyle = '#eef5fa'; c.beginPath(); c.moveTo(x0 - 0.4, 0.05); c.lineTo(x0 + 0.12, 0.05); c.quadraticCurveTo(x0 + 0.16, -0.12, x0 + 0.02, -0.22); c.lineTo(x0 - 0.4, -0.25); c.fill();
      // glow from depth
      A.glow(c, x0 + 0.7, -3, 2.5, '#7fd0ff', 0.12);
    },
    drawWalk(c, t) {
      const cy = this.surf(this.cx), wy = this.surf(this.wx) + (this.jy || 0);
      const cw = !this.holding;
      this.cal.face = 1; this.wren.face = 1;
      // packs
      const Jc = SL.pose.stand(this.cal, this.cx, cy, { walk: this.cph, walkAmp: cw ? 1 : 0, lean: cw ? 0.08 : -0.12, crouch: cw ? 0 : 0.12, hL: [this.cx - 0.25, cy + 0.85], hR: [this.cx + 0.25, cy + 0.95] });
      this.pack(c, Jc, '#3c5a7a'); this.cal.draw(c, Jc);
      // ice axe in Cal's hand
      c.strokeStyle = '#3a3a40'; c.lineWidth = 0.035; c.beginPath(); c.moveTo(Jc.hL[0], Jc.hL[1]); c.lineTo(Jc.hL[0] + 0.05, Jc.hL[1] - 0.55); c.stroke();
      const moving = (this.wTarget == null || this.wTarget > 0) && this.slack > 0.05;
      const Jw = SL.pose.stand(this.wren, this.wx, wy, { walk: this.wph, walkAmp: moving && !this.jumping ? 1 : 0, lean: this.jumping ? 0.3 : this.slack <= 0.06 ? -0.25 : 0.06, hR: this.probe ? [this.wx + 0.45, wy + 0.6] : null });
      this.pack(c, Jw, '#4a6b3a'); this.wren.draw(c, Jw);
      if (this.probe) { c.strokeStyle = '#c9ced6'; c.lineWidth = 0.025; const d = Math.sin(t * 4) * 0.15; c.beginPath(); c.moveTo(this.wx + 0.45, wy + 0.65); c.lineTo(this.wx + 0.7, wy - 0.3 + d); c.stroke(); }
      // rope: lying in the snow reads as danger
      A.rope(c, this.rope, 0.04, '#e05a2a', '#ffd16a', this.cx * 3);
      if (this.slack > 3.2) { let n = 0; for (let i = 0; i < this.rope.n; i++) if (this.rope.y[i] < this.surf(this.rope.x[i]) + 0.05) n++; if (n > 6) A.glow(c, (this.cx + this.wx) / 2, 0.1, 1.2, '#6aa8ff', 0.15); }
    },
    pack(c, J, col) { const dx = J.chest[0] - J.hip[0], f = 1; c.fillStyle = col; c.save(); c.translate(J.chest[0] - 0.2 * f - dx * 0.2, J.chest[1] - 0.25); c.rotate(-dx * 0.6); SL.rr(c, -0.14, -0.2, 0.28, 0.5, 0.08); c.fill(); c.restore(); },
    drawArrest(c, t) {
      // Cal on his belly, axe in, feet downslope (away from the hole)
      const x = this.cx, hold = this.holding && this.stam > 0;
      this.cal.face = 1;
      const dig = hold ? 0.06 : 0;
      this.cal.draw(c, { hip: [x - 0.45, 0.18], chest: [x + 0.12, 0.2], head: [x + 0.38, 0.26 + dig], hL: [x + 0.55, 0.15 - dig], hR: [x + 0.48, 0.32], fL: [x - 1.25, 0.06], fR: [x - 1.15, 0.14 + (hold ? Math.sin(t * 20) * 0.03 : 0)], kneeSgn: 1, elbowSgn: -1, look: 0.4 });
      // axe pick into the snow
      c.strokeStyle = '#3a3a40'; c.lineWidth = 0.04; c.beginPath(); c.moveTo(x + 0.5, 0.25); c.lineTo(x + 0.62, -0.05 - dig * 2); c.stroke();
      if (hold && this.load > 1.1) A.glow(c, x + 0.6, 0.0, 0.35, '#ffffff', 0.5);
      // the rope
      A.rope(c, this.rope, 0.045, '#e05a2a', '#ffd16a', this.rope.run || 0);
      // Wren hanging in the crevasse
      const wx = LIP + 0.35 + this.swing, wy = this.wy;
      this.wren.face = 1;
      const kick = this.kicking ? Math.sin((0.75 - this.kicking) / 0.75 * Math.PI) : 0;
      const J = SL.pose.hang(this.wren, wx, wy, t * 0.5);
      J.hR = [wx + 0.05, wy + 0.85]; J.hL = [wx - 0.05, wy + 0.95];
      if (this.busyT > 0) { J.hR = [wx + 0.06, wy + 1.05 + Math.sin(t * 13) * 0.07]; J.hL = [wx - 0.04, wy + 0.9 + Math.cos(t * 11) * 0.06]; }
      if (this.mode === 'haul') { J.fR = [LIP + 1.2 - 0.05, wy - 0.25 + kick * 0.3]; J.fL = [wx + 0.35 + kick * 0.3, wy - 0.45]; J.hL = [LIP + 1.2 - 0.08, wy + 0.9 + kick * 0.2]; }
      this.wren.draw(c, J);
      // her ice axe planted in the far wall during the haul
      if (this.mode === 'haul' && !SL.flag('tugDrop')) { c.strokeStyle = '#3a3a40'; c.lineWidth = 0.035; c.beginPath(); c.moveTo(J.hL[0], J.hL[1]); c.lineTo(LIP + 1.25, J.hL[1] + 0.15); c.stroke(); }
      if (this.kicking && this.holding) A.glow(c, wx, wy + 0.5, 0.6, '#ffd48a', 0.35);
      // anchor during haul: axe + pulley at the snow
      if (this.mode === 'haul') { c.fillStyle = '#c9ced6'; c.beginPath(); c.arc(this.cx + 0.8, 0.12, 0.06, 0, 6.283); c.fill(); }
    },
    drawStam(c) {
      const p = cam.toScreen(this.cx - 1.6, 1.3);
      c.save(); c.lineCap = 'round'; c.lineWidth = 5;
      c.strokeStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.arc(p[0], p[1], 20, Math.PI * 0.75, Math.PI * 2.25); c.stroke();
      c.strokeStyle = this.stam < 0.25 ? '#ff6a5c' : '#ffe6b0'; c.beginPath(); c.arc(p[0], p[1], 20, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * this.stam)); c.stroke();
      c.font = 'italic 13px ' + SL.FONT; c.fillStyle = 'rgba(30,40,60,0.75)'; c.textAlign = 'center'; c.fillText('grip', p[0], p[1] + 36);
      // distance to the lip
      const q = cam.toScreen(LIP - 0.2, 0.6);
      c.fillStyle = 'rgba(30,40,60,0.6)'; c.fillText(Math.max(0, LIP - 1.25 - this.cx).toFixed(1) + ' m to the edge', q[0] - 40, q[1] - 40);
      c.restore();
    },
    tentPath() { // screen-space tent → world points, Cal's bag to Wren's (drawTent is in screen space)
      const tx = W * 0.5, ty = H * 0.72, w = (sx, sy) => [cam.x + (sx - W / 2 - cam.sx) / cam.ppm, cam.y - (sy - H / 2 - cam.sy) / cam.ppm];
      return [w(tx - 34, ty + 14), w(tx - 10, ty + 24), w(tx + 16, ty + 24), w(tx + 40, ty + 14)];
    },
    drawTent(c, t) {
      A.sky(c, ['#050a1c', '#0f1f3f', '#1f3560']);
      // stars
      for (let i = 0; i < 120; i++) { const x = (i * 97.3) % W, y = (i * 53.7) % (H * 0.6), a = 0.3 + 0.7 * Math.abs(Math.sin(t * 0.7 + i)); c.fillStyle = `rgba(255,255,255,${a * 0.8})`; c.fillRect(x, y, 1.6, 1.6); }
      A.ridge(c, H * 0.6, 140, 3.1, 0, '#1a2c4a', { freq: 1.6, sharp: 1 });
      const g = c.createLinearGradient(0, H * 0.66, 0, H); g.addColorStop(0, '#2a4468'); g.addColorStop(1, '#0d1a2e');
      c.fillStyle = g; c.fillRect(0, H * 0.66, W, H);
      // tent glowing
      const tx = W * 0.5, ty = H * 0.72;
      A.glow(c, tx, ty - 40, 260, '#ffb060', 0.35);
      c.fillStyle = '#e8873a'; c.beginPath(); c.moveTo(tx - 150, ty + 30); c.lineTo(tx, ty - 110); c.lineTo(tx + 150, ty + 30); c.closePath(); c.fill();
      c.fillStyle = '#ffcf8a'; c.globalAlpha = 0.5; c.beginPath(); c.moveTo(tx - 120, ty + 26); c.lineTo(tx, ty - 90); c.lineTo(tx + 120, ty + 26); c.fill(); c.globalAlpha = 1;
      // silhouettes inside
      c.fillStyle = 'rgba(80,40,20,0.55)';
      c.beginPath(); c.arc(tx - 40, ty - 30, 16, 0, 6.283); c.fill(); c.beginPath(); c.ellipse(tx - 40, ty + 5, 26, 32, 0, 0, 6.283); c.fill();
      c.beginPath(); c.arc(tx + 45 + Math.sin(t * 0.8) * 2, ty - 24, 14, 0, 6.283); c.fill(); c.beginPath(); c.ellipse(tx + 45, ty + 8, 22, 28, 0, 0, 6.283); c.fill();
      if (this.tentRope) { const P = this.tentPath().map(p => cam.toScreen(p[0], p[1])); c.strokeStyle = 'rgba(70,35,15,0.7)'; c.lineWidth = 2; c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); } // the rope between the bags
      // the journal (a small rectangle in her hands)
      c.fillStyle = 'rgba(60,30,10,0.6)'; c.fillRect(tx + 18, ty - 6, 22, 14);
      c.fillStyle = 'rgba(255,255,255,0.7)'; for (const f of this.flakes) c.fillRect(f.x, f.y, f.s, f.s);
      A.vignette(c, 0.55); A.grain(c, 0.06);
      this.drawSketch(c);
      SL.tug.draw(c); // Isa's word on the rope between the bags
    },
    // Isa's journal page: four pencil panels of the ridge rule, shown as Cal explains it (screen space)
    drawSketch(c) {
      const s = this.sketch; if (!s) return;
      const a = SL.clamp((SL.time - s.t0) / 0.6, 0, 1) * (s.out ? SL.clamp(1 - (SL.time - s.out) / 0.8, 0, 1) : 1);
      if (a <= 0) return;
      const pw = 690, ph = 266, px = W / 2 - pw / 2, py = 24, ink = '#3d2f22';
      c.save(); c.globalAlpha = a;
      c.fillStyle = 'rgba(0,0,0,0.35)'; SL.rr(c, px + 6, py + 8, pw, ph, 6); c.fill();
      c.fillStyle = '#efe4c8'; SL.rr(c, px, py, pw, ph, 6); c.fill();
      c.strokeStyle = 'rgba(120,95,60,0.22)'; c.lineWidth = 1;
      for (let y = py + 48; y < py + ph - 8; y += 22) { c.beginPath(); c.moveTo(px + 14, y); c.lineTo(px + pw - 14, y); c.stroke(); }
      c.fillStyle = ink; c.font = 'italic 19px ' + SL.FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('"When one falls, the other jumps."', W / 2, py + 22);
      const caps = [['tied together', 'on the crest'], ['one falls:', 'the other can\'t hold'], ['so the other jumps', 'off the far side'], ['the rope over the top', 'holds them both']];
      for (let i = 0; i < 4; i++) {
        if (s.at[i] == null) continue;
        c.globalAlpha = a * SL.clamp((SL.time - s.at[i]) / 0.5, 0, 1);
        const cx = px + 93 + i * 168;
        this.sketchPanel(c, i, cx, py + 90, ink);
        c.fillStyle = ink; c.font = 'italic 15px ' + SL.FONT; c.textAlign = 'center'; c.fillText(caps[i][0], cx, py + ph - 36); c.fillText(caps[i][1], cx, py + ph - 17);
      }
      c.restore();
    },
    sketchPanel(c, i, cx, top, ink) {
      const H2 = 118, half = 56, face = (side, d) => [cx + side * half * d, top + H2 * d]; // a point down the left (-1) or right (+1) face
      c.strokeStyle = ink; c.lineWidth = 2; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(cx - half * 1.05, top + H2 * 1.05); c.lineTo(cx, top); c.lineTo(cx + half * 1.05, top + H2 * 1.05); c.stroke(); // the ridge, end-on
      const fig = (x, y, rot) => { // pencil climber; (x, y) = harness. Returns the tie-in point
        c.save(); c.translate(x, y); c.rotate(rot); c.lineWidth = 2;
        c.beginPath(); c.arc(0, -22, 5, 0, 6.283); c.moveTo(0, -17); c.lineTo(0, 0); c.moveTo(0, 0); c.lineTo(-5, 12); c.moveTo(0, 0); c.lineTo(5, 12);
        c.moveTo(0, -12); c.lineTo(-7, -5); c.moveTo(0, -12); c.lineTo(7, -5); c.stroke(); c.restore();
        return [x + Math.sin(rot) * 3, y - Math.cos(rot) * 3];
      };
      const rope = pts => { c.save(); c.strokeStyle = '#b5472a'; c.lineWidth = 2.2; c.beginPath(); pts.forEach((p, k) => k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); c.restore(); };
      const apex = [cx, top + 1];
      if (i === 0) { const A = fig(cx - 9, top - 12, 0), B = fig(cx + 9, top - 12, 0); rope([A, [cx, top - 2], B]); }
      else if (i === 1) {
        const f = face(-1, 0.45), A = fig(f[0] - 12, f[1] - 2, -1.1), B = fig(cx + 3, top - 12, -0.45); rope([A, apex, B]);
        c.beginPath(); c.moveTo(cx + 30, top - 30); c.lineTo(cx + 12, top - 30); c.moveTo(cx + 17, top - 35); c.lineTo(cx + 12, top - 30); c.lineTo(cx + 17, top - 25); c.stroke(); // dragged
      } else if (i === 2) {
        const f = face(-1, 0.55), A = fig(f[0] - 9, f[1] + 4, 0.2), B = fig(cx + 34, top + 18, 0.7); rope([A, apex, B]);
        c.save(); c.setLineDash([3, 4]); c.beginPath(); c.moveTo(cx + 4, top - 8); c.quadraticCurveTo(cx + 26, top - 14, cx + 34, top + 4); c.stroke(); c.restore(); // the leap
      } else {
        const fl = face(-1, 0.62), fr = face(1, 0.62), A = fig(fl[0] - 14, fl[1] + 6, 0.12), B = fig(fr[0] + 14, fr[1] + 6, -0.12); rope([A, apex, B]);
        c.font = '600 18px ' + SL.FONT; c.fillStyle = '#4f7a3a'; c.textAlign = 'center'; c.fillText('✓', cx, top - 16);
      }
    },

    // ---------- beats ----------
    *beatWalk() {
      this.mode = 'walk'; this.cx = -7; this.wx = 0.5; // 7 m back: the rope check walks her up to where the talk starts
      this.drill = true; // learn the rope on easy snow first: nothing nags until the rope check is done
      SL.say('narr', 'Six hours up the glacier. One rope, nine metres, between you.'); yield 3.4;
      this.wTarget = 0; const s0 = this.slack; // she waits for you
      SL.say('wren', 'Rope check. Come up to me, then let me pull it tight.', { at: () => this.wrenHead() });
      yield* SL.practice({ text: 'Let go: you walk. The rope sags onto the snow.', nudge: 'Take your finger off Space and wait', done: () => !I.down && this.slack > s0 + 1.2, max: 20 });
      this.wTarget = null;
      yield* SL.practice({ text: 'Hold Space: you stop and brace. She pulls the rope tight.', nudge: 'Press Space and keep holding it', done: () => I.down && this.slack < 1, max: 25 });
      yield* SL.practice({ text: 'Let go: walk with her. Keep the rope just off the snow.', nudge: 'Take your finger off Space', done: () => !I.down, need: 1.5, max: 20 });
      this.drill = false;
      SL.hint('RELEASE to walk. HOLD to stop and brace. Keep the rope just off the snow.', 9);
      this.ev = [
        { x: 11, type: 'say', text: 'If I go in a crevasse, what do you do?' },
        { x: 14, type: 'say', who: 'cal', text: 'Drop. Dig in. Don\'t let you drag me in after you.' },
        { x: 17, type: 'say', text: 'Romantic.' },
        { x: 21, type: 'probe', text: 'Probing...', dur: 2.6 },
        { x: 26.6, type: 'jump', drill: true },
        { x: 33, type: 'say', text: SL.flag('sawMap') ? 'I\'ve read Mum\'s book cover to cover. Kestrel Ridge is next summer.' : 'There\'s a ridge in Mum\'s book. Kestrel Ridge. Next summer.' },
        { x: 37, type: 'say', who: 'cal', text: 'That\'s the ridge she...' },
        { x: 39, type: 'fast', text: 'I know which ridge it is. Keep up.', dur: 6 },
        { x: 47, type: 'probe', text: 'Hm. Soft here.', dur: 2.4 },
        { x: 52.6, type: 'jump', text: 'Another one. Rope!' },
        { x: 59, type: 'say', text: 'This is training, Dad. That\'s all this is.' },
        { x: LIP - 0.4, type: 'break' },
      ];
      yield () => this.mode === 'arrest';
    },
    *beatArrest() {
      if (this.mode !== 'arrest') { this.mode = 'arrest'; this.wy = -2; this.slideV = 1.5; this.depth = 2.4; this.swingAmp = 0.7; this.arrestT = 0; this.cx = LIP - 6; this.stam = 1; this.drill = true; this.cx0 = this.cx; }
      yield 0.4;
      SL.say('wren', 'DAD—', { at: () => this.wrenHead() });
      // practice first: you can't be dragged to the lip until you've held her swing
      yield* SL.practice({ text: 'Hold Space: drop and dig the axe in. The slide stops.', nudge: 'Press Space and keep holding it', done: () => I.down && this.slideV < 0.1, need: 0.4, max: 20 });
      for (let tries = 0; tries < 3; tries++) {
        let out = 0, back = 0;
        if (yield* SL.practice({ text: 'Hold as she swings out. Let go as she swings back: grip refills.', nudge: 'Hold while the rope pulls hard. Rest when it eases',
          done: () => { if (this.load > 0.6) out += I.down ? SL.dt : 0; else back += I.down ? 0 : SL.dt; return out > 0.6 && back > 0.4; }, fail: () => this.stam <= 0, max: 25 })) break;
        SL.say('narr', 'Your grip is gone. Hold only on her swing. Rest in between.'); yield 2.6; this.stam = 1; // a fresh grip for the next try
      }
      this.drill = false;
      SL.hint('HOLD to dig the axe in. Hardest when she swings out.', 7);
      yield () => this.arrestT - this.drillT > 10 && this.slideV < 0.05;
      SL.audio && SL.audio.heart(0);
      const lip = this.atLip;
      SL.say('narr', lip ? 'Right at the edge. The rope cutting into the lip. But stopped.' : 'Stopped. The axe holds. You breathe for the first time in ten seconds.'); yield 3.4;
      SL.say('wren', 'I\'m okay! I\'m okay. I\'m hanging. Nothing broken.', { at: () => this.wrenHead() }); yield 3;
      if (lip) this.adjSoft({ trust: -3 }, 'dragged to the edge'); else this.adjSoft({ trust: 4 }, 'you held her');
      SL.flag('ch7arrest', lip ? 'lip' : 'held');
      SL.say('narr', 'Ice screw. Sling. Axe as a deadman. You build the anchor one-handed, the other arm locked.'); yield 4;
    },
    *beatBelow() {
      this.mode = 'below'; if (!this.wy || this.wy > -1.5) this.wy = -(this.depth || 3); this.swing = 0;
      if (this.cx > LIP - 1.25 || !this.cx) this.cx = LIP - 1.6;
      SL.audio && SL.audio.heart(0);
      SL.tug.learn('SAFE', 'OK?', 'TAKE', 'SLACK', 'COMING', 'HERE');
      SL.say('narr', 'You shout her name into the crevasse. The wind takes it. Nothing comes back.'); yield 3.6;
      SL.tug.begin({ rope: this.rope, risky: () => this.busyT > 0, onYank: () => this.dropAxe() });
      SL.hint('She can\'t hear you. Ask with the rope — OK? is two short tugs:  · ·', 9);
      let first = null, t = 0; SL.tug.coach = true; SL.tug.onWord = w => { if (!first) first = w; };
      yield () => first || (t += SL.dt) > 9 * SL.assistK();
      SL.tug.onWord = null; SL.tug.coach = false; SL.clearHint();
      if (first) {
        SL.flag('ch7asked', true);
        SL.say('narr', 'You tug ' + first + ' down into the blue. You wait.'); yield 0.8 + (1 - SL.state.trust / 100) * 2.5;
        yield SL.tug.send('SAFE');
        this.adjSoft({ trust: 2 }, 'you reached for her first');
        SL.say('narr', 'Three short tugs come back up. SAFE. Your forehead goes down onto the snow.'); yield 3.4;
      } else {
        const q = SL.tug.ask({ q: 'OK?', win: 9, silence: { id: 'tug:7:below', c: 'From the bottom of the crevasse she tugged OK? I didn\'t answer.', w: 'In the crevasse I tugged OK? and the rope just hung there.' } });
        yield q;
        if (q.result === 'silence' && q.tried) { SL.say('narr', 'Your tugs come out wrong. She waits, then starts working anyway.'); yield 3; }
        else if (q.result === 'silence') { SL.flag('ch7silent', true); this.adjSoft({ trust: -3 }, 'you left her question hanging'); SL.say('narr', 'The rope goes still. Then, slowly, she starts working anyway. Alone.'); yield 3.4; }
        else { this.adjSoft({ trust: 1 }, 'you answered her on the rope'); SL.say('narr', 'She asked first. You answered. It will do.'); yield 3; }
      }
      SL.say('narr', 'She\'s rigging prusiks on the rope below you. Ice chips rattle down the walls.'); this.busyT = 4.2; yield 0.5;
      SL.hint('The rope trembles while she works. Don\'t tug it now.', 6);
      yield () => this.busyT <= 0;
      yield SL.tug.send('SLACK'); // she needs a little rope to step into her foot loop
      this.given = 0; this.giveT = 7 * SL.assistK();
      yield () => this.given >= 0.5 || this.giveT <= 0;
      this.giveT = 0;
      if (this.given >= 0.5) this.adjSoft({ freedom: 2 }, 'you gave her the slack she asked for');
      else { this.adjSoft({ freedom: -2 }, 'you held the rope she asked for'); SL.say('narr', 'She asked for slack and you held it. She makes do, one-legged, on the prusik.'); yield 3; }
      this.busyT = 3.4; yield () => this.busyT <= 0;
      const r = SL.tug.ask({ q: 'TAKE', win: 9, silence: { id: 'tug:7:take', c: 'She tugged TAKE, ready to come up. I left her waiting.', w: 'I tugged TAKE and waited, and waited.' } });
      SL.hint('TAKE: she\'s ready to come up. Tug TAKE back (— —): "hauling".', 8);
      yield r; SL.clearHint();
      if (r.result !== 'silence') this.adjSoft({ trust: 1 }, 'you answered her on the rope');
      SL.tug.end();
      SL.say('narr', 'Isa wrote it in the margin, for exactly this: one tug, she kicks. You haul only while she kicks.'); yield 3.8;
    },
    *beatHaul() {
      this.mode = 'haul'; this.wy = this.wy || -this.depth || -3; if (this.wy > -1.5) this.wy = -2.5; this.kicks = 0; this.saw = 0; this.busyT = 0;
      if (this.cx > LIP - 1.25 || !this.cx) this.cx = LIP - 1.6;
      SL.tug.begin({ rope: this.rope }); SL.tug.end(); // pulses only: here a tap is a call, not a word
      // practise the call and the pull before the lip can break: she kicks only when called
      this.drill = true;
      yield* SL.practice({ text: 'Tap Space: one short tug tells her to kick.', nudge: 'A quick tap: press and let go at once', done: () => this.kicking > 0, max: 25 });
      for (let tries = 0; tries < 3; tries++) {
        const h0 = this.hauled || 0;
        if (yield* SL.practice({ text: 'Tap, then hold Space while she kicks. She comes up.', nudge: 'Tap, watch her legs, and hold only while they kick',
          done: () => (this.hauled || 0) - h0 >= 0.2, fail: () => this.saw > 1.2, max: 30 })) break;
        SL.say('wren', 'Not yet— the lip! Pull only while I kick!', { at: () => this.wrenHead() }); this.saw = 0; yield 2.4;
      }
      this.drill = false; this.saw = 0;
      SL.hint('Tap: one short tug = "kick". HOLD to haul while she kicks — hauling dead weight saws the lip.', 9);
      yield () => this.out;
      SL.audio && SL.audio.bell(4);
      this.wy = 0;
      SL.say('wren', 'Out. I\'m out.', { at: () => [LIP - 0.5, 1.2] }); yield 2;
      SL.say('narr', 'She crawls to you on her knees. Neither of you lets go of the rope.'); yield 3.6;
    },
    *beatTent() {
      this.mode = 'tent';
      SL.fade(1, 0.8); yield 0.9; SL.fade(0, 1.6);
      SL.audio && SL.audio.wind(0.12, 0.3);
      yield 1.6;
      SL.say('narr', 'Night. The tent glows like a lantern on the ice.'); yield 3;
      // her flaw, owned: she rushes to prove she doesn't need the rope
      SL.say('wren', 'The bridge was my fault. I was going too fast.'); yield 2.8;
      SL.say('cal', 'You were.'); yield 1.8;
      SL.say('wren', 'I wanted you to see me not need the rope.'); yield 3;
      SL.say('cal', SL.flag('ch7arrest') === 'lip' ? 'I was watching. I nearly went in after you.' : 'I was watching.'); yield 2.8;
      SL.say('wren', 'I brought Mum\'s journal. I\'ve never read you this bit.'); yield 3.2;
      SL.say('wren', '"On a ridge, there is only one rule. When one falls, the other jumps."'); yield 4.4;
      SL.say('wren', 'Jumps? That sounds like falling together.'); yield 2.6;
      // Isa's sketch, one panel per line: the jump is the rescue, not a death wish
      const sk = this.sketch = { t0: SL.time, at: [] }, panel = i => { sk.at[i] = SL.time; };
      SL.say('cal', 'It\'s how you save them. Look. She drew it.'); yield 2.6;
      panel(0); SL.say('cal', 'On a knife-edge you\'re tied to each other, and to nothing else.'); yield 3.6;
      panel(1); SL.say('cal', 'One slips off this side. The other can\'t hold. Nothing to dig into.'); yield 3.8;
      panel(2); SL.say('cal', 'So the other jumps off the far side. On purpose.'); yield 3.2;
      panel(3); SL.say('cal', 'The rope runs over the crest. Each one\'s weight holds the other.'); yield 3.6;
      SL.say('cal', 'Both hanging. Both held. Then you climb back up.'); yield 3.2;
      SL.say('wren', 'You have to jump. Off a ridge. On purpose.'); yield 2.6;
      SL.say('cal', 'Everything in you screams hold on. That\'s what drags you both off.'); yield 3.8;
      SL.say('wren', 'So the jump is the rescue.'); yield 2.2;
      SL.say('cal', 'She wrote it about me. Kestrel, the first year. I fell. She jumped.'); yield 4;
      SL.say('wren', 'And when she fell? Did you jump?'); yield 2.6;
      SL.say('narr', 'You look at the tent wall.'); yield 3;
      SL.flag('readJournal', true);
      // the climax question, asked out loud: the answer comes back at the fall (ch9 echo) and at dawn
      SL.say('wren', 'Would you? Jump? For me?'); yield 1;
      const jq = SL.choice({ hold: '"I\'d hold on."', release: 'let the wind answer', at: () => [0.3, 2.2], win: 7, silent: { c: 'In the tent she asked if I would jump. I let the wind answer.', w: 'In the tent I asked if you\'d jump. You let the wind answer.', gap: true } });
      yield jq;
      SL.flag('jumpAnswer', jq.result === 'hold' ? 'hold' : 'quiet'); sk.out = SL.time;
      if (jq.result === 'hold') { SL.say('cal', 'I\'d hold on. I always hold on.'); yield 2.6; SL.say('wren', '...That\'s not what I asked.'); yield 2.8; }
      else { SL.say('narr', 'The wind fills the silence. She doesn\'t ask again.'); yield 3.2; }
      SL.say('wren', SL.flag('ch2here') === false ? 'Short, short, long. You said ask when I\'m older. I\'m nineteen.' : 'Her rope code\'s at the back. And the one with no meaning. Short, short, long.'); yield 3.4;
      // played, not read: she taps Isa's word on the rope between the sleeping bags, and he may tap it back
      this.tentRope = true; SL.tug.learn('SAFE', 'OK?', 'TAKE', 'SLACK', 'COMING', 'HERE');
      SL.tug.begin({ path: () => this.tentPath() });
      const here = SL.tug.ask({ q: 'HERE', win: 9, quiet: true });
      yield () => here.t > 0 || here.result; SL.hint('She taps it on the rope between you. Tap it back?   · · —   Or just listen.', 8);
      yield here; SL.clearHint(); SL.tug.end();
      if (here.result === 'HERE') { SL.flag('ch7here', true); SL.say('narr', 'Short, short, long, back along the rope. Her hand goes still on it.'); this.adjSoft({ trust: 1 }, 'you tapped Isa\'s word back'); yield 3.2; }
      SL.say('cal', 'It meant "I\'m here." For when we couldn\'t see each other.'); yield 3.4;
      SL.flag('tugHereMeant', true);
      SL.say('wren', SL.flag('ch2here') ? 'You sent it to me once. Behind a rock. I was eight.' : 'That\'s all it meant?'); yield 2.8;
      SL.say('cal', SL.flag('ch2here') ? 'I remember.' : 'That was everything.'); yield 2.4;
      if (SL.flag('tugDrop')) { SL.say('wren', 'Also. You owe me an ice axe.'); yield 2.4; }
      else if (SL.flag('ch7silent')) { SL.say('wren', 'Today, down there, I tugged OK? and the rope just hung.'); yield 3; SL.say('narr', 'You don\'t have an answer for that either.'); yield 2.6; }
      SL.say('wren', 'Here. You keep it. Or I will.'); yield 1.2;
      const ch = SL.choice({ hold: 'keep the journal', release: 'she keeps it', at: () => [0.3, 2.2], win: 7 });
      yield ch;
      if (ch.result === 'hold') { SL.flag('journal', 'cal'); SL.say('cal', 'I\'ll keep it. For now.'); this.adjSoft({ trust: 1 }); yield 2.4; }
      else { SL.flag('journal', 'wren'); SL.say('cal', 'It\'s yours. It was always going to be yours.'); this.adjSoft({ freedom: 2 }, 'you let her carry it'); yield 3; }
      SL.say('narr', SL.flag('journal') === 'wren' ? 'She falls asleep over it, open at the last page before the blank ones.' : 'You lie awake with it on your chest. You don\'t turn to the last page.'); yield 3.6;
      const lip = SL.flag('ch7arrest') === 'lip', bad = (this.lipFalls || 0) >= 2 || this.badJumps >= 2;
      SL.knot(SL.state, 7, lip || bad ? 'frayed' : (this.yanks || 0) >= 3 ? 'held' : 'warm', lip ? 'Prusik, frozen — dragged to the lip' : bad ? 'Prusik, rough — the lip kept breaking' : 'Prusik — she climbed out on your haul');
    },
    logbook() { const F = SL.state.flags; return { lines: [
      F.ch7arrest === 'lip' ? 'Snow bridge went under her. Stopped her at the lip. Only just.' : 'Snow bridge went under her. The axe held. So did I.',
      F.tugDrop ? 'Hauled her out. Kick, pull. I owe her an ice axe.' : 'Hauled her out. Kick, pull. Kick, pull.',
      F.jumpAnswer === 'hold' ? 'She asked if I\'d jump for her. I said I\'d hold on.' : 'She says the bridge was her fault. Going too fast. She was.',
    ], remember: 'When one falls, the other jumps.' }; },
    beats: [
      function* () { yield* this.beatWalk(); },
      function* () { yield* this.beatArrest(); },
      function* () { yield* this.beatBelow(); },
      function* () { yield* this.beatHaul(); },
      function* () { yield* this.beatTent(); },
    ],
    dbg() { return `mode ${this.mode} cx ${this.cx.toFixed(1)} wx ${this.wx.toFixed(1)} slack ${(this.slack || 0).toFixed(2)} wy ${(this.wy || 0).toFixed(2)} v ${(this.slideV || 0).toFixed(2)} stam ${this.stam.toFixed(2)} load ${(this.load || 0).toFixed(2)} saw ${this.saw.toFixed(2)}`; },
  });
})();
