// ch10.js — "Let Go": the epilogue. Cal is old; the same beach as chapter one.
// Launch the kite once more and fly it, on shaking hands, to the old wishes. HOLD reels in the knot cord.
// Then sit: the memories (and every silence) play only while you DON'T press. Then the last press of the game: let go.
(function () {
  const SL = window.SL, A = SL.art, W = SL.W, H = SL.H, I = SL.input, cam = SL.cam;

  SL.defChapter(10, {
    title: 'Let Go', sub: 'Thirty years after the kite.',
    music: { root: 62, prog: [[0, 4, 7, 11], [9, 12, 16], [5, 9, 12, 16], [7, 11, 14, 17]], bpm: 60, density: 0.26 },
    recap: ['The old beach, in winter.', 'The old wishes.', 'Along the tide line.', 'The knot cord.', 'Sitting on the sand.', 'Letting go.'],
    setup(beat) {
      const end = SL.ending(SL.state);
      this.end = end;
      this.cal = A.Person(Object.assign({}, A.STYLE.cal, { hair: '#d8d4ce', coat: '#a8865a', coat2: '#86683f' }), { s: 0.97, face: 1 });
      this.wren = A.Person(Object.assign({}, A.STYLE.wren, { coat: '#c4493f', hair: '#6b4a34' }), { s: 0.98, kid: 0, face: -1 });
      this.wren.st.hairLen = 4;
      this.kid = A.Person(Object.assign({}, A.STYLE.wren, { coat: '#f0a63a', coat2: '#c98422', pants: '#3a4a6a', hair: '#7a4a2a' }), { s: 0.58, kid: 1, face: 1 });
      this.kid.st.hairLen = 3;
      this.hasWren = end !== 'frayed'; this.hasKid = end === 'team' || end === 'short';
      this.wind = new SL.Wind(6.2, 101);
      this.beach = SL.Beach(SL.Beach.WINTER); this.pal = SL.Beach.WINTER;
      this.rig = SL.KiteRig(0.35, 1.1); this.rig.kite.Tsnap = 999; this.rig.kite.maxLen = 13;
      this.calX = 0; this.kidX = 1.6; this.wrenX = -1.6; this.reel = 0; this.shake = 1; this.free = false; this.targets = []; this.done = 0;
      if (beat === 0) { this.rig.down = true; this.rig.gx = 4; this.calX = -5; this.kidX = -3.6; this.wrenX = -6.4; }
      else { this.rig.launch(6); this.rig.kite.len = 12; this.rig.kite.th = 0.8; this.rig.kite.place(); }
      this.knots = SL.state.knots.slice().sort((a, b) => a.ch - b.ch);
      cam.set(5, 4, 40);
      SL.audio && (SL.audio.wind(0.3), SL.audio.sea(0.6), SL.audio.water(0), SL.audio.creak(0), SL.audio.heart(0));
    },
    anchor() { const f = this.fs || 1; return this.holder === 'kid' ? [this.kidX + 0.25 * f, 0.7 * f] : this.holder === 'wren' ? [this.wrenX + 0.3 * f, 1.15 * f] : [this.calX + 0.32 * f, 1.08 * f]; },
    calHead() { return [this.calX, (this.sitting ? 1.25 : 1.95) * (this.fs || 1)]; },
    wrenHead() { return [this.wrenX, 1.95 * (this.fs || 1)]; },
    kidHead() { return [this.kidX, 1.2 * (this.fs || 1)]; },
    update(dt) {
      const w0 = this.wind.at(0); this.wind.step(dt); this.beach.update(dt, this.wind, w0);
      const hold = I.down && !this.lock;
      this.holding = hold;
      // the last hold strains: the longer he holds, the harder it pulls; let go and it all goes quiet
      const strain = this.phase === 'grip' && this.gripT != null && hold ? Math.min(1, this.gripT / 12) : 0;
      if (this.phase === 'grip') { this.shake = 1.6 + strain * 2; SL.audio && (SL.audio.creak(strain ? 0.3 + strain * 0.5 : 0), SL.audio.heart(strain ? 64 + strain * 40 : 0)); }
      const a = this.anchor(), k = this.rig.kite;
      // old hands: a tremor in the line while he flies it himself
      const w = w0 + (this.flying ? SL.noise(SL.time * 6) * 1.1 * this.shake : 0) + strain * (2 + 1.5 * SL.noise(SL.time * 3));
      if (!this.free) {
        this.rig.update(dt, w, this.flying ? hold : false, a[0] + (this.holder ? 0 : Math.sin(SL.time * 13) * 0.02 * this.shake), a[1]);
      } else { // the kite goes free: it rises and drifts away with its line
        k.x += (w * 0.6) * dt; k.y += 1.2 * dt; this.rig.ang = SL.damp(this.rig.ang, -0.3, 2, dt);
        this.rig.line.step(dt, k.x, k.y - 0.1, 0, 0, Math.max(6, k.len * 0.5), { gravity: 2, wind: w, freeEnd: true });
        this.rig.tail.step(dt, k.x, k.y - 1, 0, 0, 3, { gravity: 4, wind: w * 3, freeEnd: true });
      }
      k.Tsnap = 999;
      if (this.flying && this.rig.down && !this.relaunching && !this.waitLaunch) { this.relaunching = true; SL.run(this.relaunch(), this); }
      if (this.flying) SL.audio && SL.audio.reel(hold && !this.rig.down ? 0.7 : k.out > 0.3 ? 0.4 : 0);
      // the knot reel: HOLD draws the cord in, one knot at a time
      if (this.reeling) {
        if (hold) { this.reel = Math.min(this.knots.length, this.reel + dt * 0.5); SL.audio && SL.audio.reel(0.5); }
        else SL.audio && SL.audio.reel(0);
        const i = Math.floor(this.reel);
        if (i > (this.shown || 0) && i <= this.knots.length) {
          this.shown = i; const kn = this.knots[i - 1], logs = (SL.state.logs || {})[kn.ch];
          SL.audio && (SL.audio.knot(), SL.audio.note(i)); SL.say('narr', SL.ROMAN[kn.ch] + '.  ' + kn.label, { hold: 3.4 });
          this.logLine = logs && logs.length ? { text: logs[0], t: 0 } : null;
        }
      }
      if (this.logLine) this.logLine.t += dt;
      // the quiet: memories move only while Space is up
      if (this.quiet) {
        const q = this.quiet;
        q.dim = SL.damp(q.dim, I.down ? 0.15 : 1, 4, dt);
        if (!I.down) { q.t += dt; q.heldT = 0; } else { q.heldT += dt; q.held += dt; }
      }
      this.fs = SL.damp(this.fs || 1, SL.clamp(42 / cam.ppm, 1, 2.4), 3, dt);
      this.cal.s = 0.97 * this.fs; this.wren.s = 0.98 * this.fs; this.kid.s = 0.58 * this.fs;
      this.cal.wind = this.wren.wind = this.kid.wind = w0;
      SL.audio && SL.audio.wind(0.2 + w0 / 24 + strain * 0.3, w0 / 14 + strain * 0.4);
      const kx = this.rig.down ? this.rig.gx : k.x, ky = this.rig.down ? 2 : k.y;
      let tx = kx, ty = ky; const lt = this.targets[this.done]; if (this.flying && lt && !lt.hit) { tx = Math.max(tx, lt.x + lt.r); ty = Math.max(ty, lt.y + lt.r); }
      const minX = Math.min(this.calX, this.wrenX) - 2.5, maxX = Math.max(tx, this.kidX) + 3;
      const ppm = SL.clamp(Math.min(W * 0.9 / (maxX - minX), H * 0.8 / (ty + 4)), 12, 70) * (1 + strain * 0.12); // a slow push-in while he holds
      cam.target((minX + maxX) / 2, Math.max(H / 2 / ppm - (this.phase === 'letgo' || this.phase === 'grip' ? 4.5 : 1.6), ty / 2 + 1), ppm);
    },
    *relaunch() {
      yield 1.4;
      const who = this.hasKid ? 'isa' : this.hasWren ? 'wren' : 'cal';
      SL.say(who, { isa: 'I\'ll get it, Grandad!', wren: 'I\'ve got it. Again?', cal: 'Up you go. Slowly.' }[who], { at: () => who === 'isa' ? this.kidHead() : who === 'wren' ? this.wrenHead() : this.calHead() });
      yield 1.2; this.rig.launch(6); this.relaunching = false;
    },
    draw(c) {
      this.beach.drawBack(c);
      cam.begin(c);
      const f = this.fs || 1, t = SL.time;
      if (this.flying || this.targets.some(t => t.hit && t.kind === 'moon')) for (const tg of this.targets) SL.chapters[1].drawTarget.call(this, c, tg);
      const lt = this.flying && this.targets[this.done]; // dwell ring: how long you've held it in the cloud / at the moon
      if (lt && !lt.hit && lt.need && lt.in > 0) { c.save(); c.strokeStyle = 'rgba(255,231,160,0.85)'; c.lineWidth = 0.18; c.beginPath(); c.arc(lt.x, lt.y, lt.r + 0.4, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.min(1, lt.in * SL.assistK() / lt.need)); c.stroke(); c.restore(); }
      // old Cal with the spool (or sitting on the sand for the quiet)
      this.cal.face = 1;
      const a = this.anchor(), sh = this.holder ? 0 : Math.sin(t * 13) * 0.02 * this.shake * f;
      let Jc;
      if (this.sitting) Jc = { hip: [this.calX, 0.18 * f], chest: [this.calX + 0.05 * f, 0.7 * f], head: [this.calX + 0.08 * f, 0.95 * f], hL: [a[0] - 0.05 * f + sh, a[1]], hR: [a[0] + sh, a[1] + 0.03 * f], fL: [this.calX + 0.6 * f, 0.03], fR: [this.calX + 0.7 * f, 0.15 * f], kneeSgn: 1, elbowSgn: -1, look: 0.4 };
      else Jc = SL.pose.stand(this.cal, this.calX, 0, { lean: 0.08, crouch: 0.06, walk: this.walk || 0, walkAmp: this.walk ? 0.5 : 0, hR: this.holder ? [this.calX + 0.25 * f, 0.95 * f] : [a[0] + sh, a[1]], hL: this.holder ? null : [a[0] - 0.08 * f + sh, a[1] - 0.05 * f] });
      this.cal.draw(c, Jc);
      if (!this.sitting) { c.strokeStyle = '#6b4a35'; c.lineWidth = 0.05 * f; c.beginPath(); c.moveTo(this.calX - 0.35 * f, 0); c.lineTo(this.calX - 0.28 * f, 0.95 * f); c.stroke(); }
      if (this.hasWren) { this.wren.face = 1; const Jw = SL.pose.stand(this.wren, this.wrenX, 0, { walk: this.walk || 0, walkAmp: this.walk ? 0.8 : 0, hR: this.holder === 'wren' ? this.anchor() : this.wrenHand ? [this.calX - 0.1 * f, 1.0 * f] : null }); this.wren.draw(c, Jw); }
      if (this.hasKid) { this.kid.face = 1; const Jk = SL.pose.stand(this.kid, this.kidX, this.kidJump || 0, { walk: this.kidRun || 0, walkAmp: this.kidRun ? 1 : 0, hR: this.holder === 'kid' ? this.anchor() : this.kidKite ? [this.kidX + 0.3 * f, 1.0 * f] : null, hL: this.holder === 'kid' ? [this.anchor()[0] - 0.05, this.anchor()[1]] : [this.kidX - 0.2 * f, 0.9 * f + Math.sin(t * 5) * 0.05] }); this.kid.draw(c, Jk); }
      if (!this.free) { const p = this.anchor(); c.fillStyle = '#8a5a3a'; c.beginPath(); c.arc(p[0], p[1], 0.09 * f, 0, 6.283); c.fill(); c.strokeStyle = '#f0e0c0'; c.lineWidth = 0.02 * f; c.beginPath(); c.arc(p[0], p[1], 0.06 * f, 0, 6.283); c.stroke(); }
      this.rig.draw(c);
      SL.drawParticles(c);
      cam.end(c);
      // the knot cord, drawn in as he reels, with a line from that chapter's logbook
      if (this.reeling || this.cordA) {
        this.cordA = SL.damp(this.cordA || 0, this.reeling ? 1 : 0, 2, SL.rdt);
        c.save(); c.globalAlpha = this.cordA;
        const n = Math.floor(this.reel), shown = this.knots.slice(0, Math.min(this.knots.length, n + 1)), cur = this.knots[n];
        A.knotCord(c, W / 2, 110, shown, this.reel - n, cur ? cur.ch : 0);
        if (this.logLine) { const l = this.logLine; c.globalAlpha = this.cordA * Math.min(1, l.t * 1.5) * Math.max(0, Math.min(1, (6 - l.t) / 1.5)); c.font = '20px ' + SL.HAND; c.textAlign = 'center'; c.fillStyle = 'rgba(40,46,70,0.85)'; c.fillText(l.text, W / 2, 182); }
        c.restore();
      }
      if (this.quiet) this.drawQuiet(c);
      this.beach.drawFront(c);
    },
    drawQuiet(c) { // the memories, rising like lanterns, only while you don't press
      const q = this.quiet, per = q.per;
      c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
      c.globalAlpha = 0.42 * q.dim; c.fillStyle = '#1a2030'; c.fillRect(0, 0, W, H);
      for (let i = 0; i < q.list.length; i++) {
        const lt = q.t - i * per; if (lt < 0 || lt > per * 2.2) continue;
        const m = q.list[i], u = lt / per, a = Math.min(1, lt * 1.2) * Math.max(0, Math.min(1, (per * 2.2 - lt) / (per * 0.8))) * q.dim;
        const x = W / 2 + Math.sin(i * 2.4) * 140, y = 300 - u * 110;
        const col = m.quiet ? '#cfe0ff' : m.kept ? '#ffe6b0' : '#fff4e2';
        c.globalAlpha = 1; A.glow(c, x, y, 130, m.quiet ? '#9fb8ff' : '#ffd9a0', 0.3 * a);
        c.globalAlpha = a; c.font = (m.quiet ? 'italic ' : '') + '22px ' + SL.FONT; c.fillStyle = 'rgba(10,12,20,0.5)';
        const rows = SL.wrap(c, m.t, 720); rows.forEach((r, j) => c.fillText(r, x + 1, y + 1 + j * 28)); c.fillStyle = col; rows.forEach((r, j) => c.fillText(r, x, y + j * 28));
        if (m.quiet) { c.font = 'italic 13px ' + SL.FONT; c.fillStyle = 'rgba(200,215,255,0.7)'; c.fillText('unsaid', x, y - 26); }
      }
      c.restore();
    },
    quietMems() {
      const F = SL.state.flags, m = [{ t: 'A red kite over a spring beach. "Higher than the house!"' }];
      SL.silences().forEach(s => m.push({ t: s.c, quiet: true }));
      (F.keptText || []).forEach(t => { if (t && !m.some(x => x.t === t)) m.push({ t, kept: true }); });
      if (F.racePlace) m.push({ t: 'The club race. We came ' + ['', 'first', 'second', 'last'][F.racePlace] + '. She told everyone she called every gust.' });
      if (F.otherEnd) m.push({ t: '"I\'ll always be on the other end. Okay?"' });
      if (F.ridgeJump === true) m.push({ t: 'Kestrel Ridge. The rope over the crest. You jumped, and it caught you both.' });
      else if (F.ridgeJump === false) m.push({ t: 'Kestrel Ridge. The rope, the cornice, her hand.' });
      if (F.toldTruth === true) m.push({ t: 'Isa\'s cairn. You told her, finally. "Don\'t do it twice."' });
      else if (F.toldTruth === false) m.push({ t: 'Isa\'s cairn. "The weather turned. That\'s all." It wasn\'t.', quiet: true });
      m.push({ t: 'Her, asleep on your shoulder, on the walk home. Before the car.' });
      return m.slice(0, 1).concat(m.slice(1, -1).slice(-8), m.slice(-1)); // at most ten: the quiet is the payoff, not a wait
    },
    // ---------- beats ----------
    *beatArrive() {
      this.phase = 'arrive'; this.holder = null;
      const e = this.end, self = this;
      SL.say('narr', 'The same beach, in winter. The kite was never your idea.');
      this.walk = 0; this.kidRun = 0; this.kidKite = this.hasKid;
      for (let t = 0; t < 3.4; t += SL.dt) { const d = SL.dt * 1.45; this.calX += d; this.wrenX += d; this.kidX += d * 1.6; this.walk += d * 3; this.kidRun += d * 6; if (Math.random() < SL.dt * 1.5) SL.audio && SL.audio.step(0.4); yield 0; }
      this.walk = 0; this.kidRun = 0; yield 0.6;
      if (e === 'team') { SL.say('narr', 'Wren guides on the big ridges now. Her daughter is six. They named her Isa.'); yield 4.2; }
      else if (e === 'short') { SL.say('narr', 'Wren lives two streets away. She teaches at the wall. Top-rope only. Her daughter is six. They named her Isa.'); yield 5; }
      else if (e === 'solo') { SL.say('narr', 'Wren is home for one day between expeditions.'); yield 4; }
      else { SL.say('narr', 'Wren sends a postcard every winter. You keep them in the kite box.'); yield 3.8; }
      SL.say('narr', 'Your hands shake now. Not fear, these days. Just years.'); yield 3;
      if (SL.flag('kiteLost')) { SL.say('narr', 'A new kite. Red, like hers. The old one went out to sea the night she called.'); yield 3.8; }
      // the launch, as in chapter one — someone else throws now
      const tx = 4.2;
      if (this.hasKid) {
        SL.say('isa', 'Race you, gull!', { at: () => this.kidHead() });
        for (let t = 0; t < 1.6; t += SL.dt) { this.kidX = SL.damp(this.kidX, tx, 3, SL.dt); this.kidRun = (this.kidRun || 0) + SL.dt * 6; yield 0; } this.kidRun = 0;
        SL.say('wren', SL.flag('duck') === false ? '(The duck won, though.)' : '(I beat a duck once.)', { at: () => this.wrenHead(), small: true }); yield 1.8;
        SL.say('isa', 'Ready, Grandad? I\'ll throw it!', { at: () => this.kidHead() });
      } else if (this.hasWren) {
        for (let t = 0; t < 1.6; t += SL.dt) { this.wrenX = SL.damp(this.wrenX, tx, 3, SL.dt); this.walk = (this.walk || 0) + SL.dt * 4; yield 0; } this.walk = 0;
        SL.say('wren', 'Like old times. Ready? I\'ll throw.', { at: () => this.wrenHead() });
      } else { SL.say('narr', 'Nobody to throw it. You prop it on the sand against your stick and walk the line out.'); }
      yield 1.2;
      this.waitLaunch = true; this.phase = 'launch';
      yield* SL.practice({ text: 'Hold Space: pull the line as the kite goes up.', nudge: 'Press Space', done: () => I.down, max: 600 });
      this.waitLaunch = false; this.kidKite = false; this.phase = 'arrive';
      this.rig.launch(tx + 0.4); this.rig.kite.len = 5.5; this.rig.kite.maxLen = 40; this.flying = true;
      SL.audio && SL.audio.whoosh(0.6); SL.burst(tx + 0.4, 1.2, 12, { color: '#fff', speed: 2.5, life: 0.6, size: 0.04 });
      if (this.hasKid) { this.kidJump = 0; SL.run((function* () { for (let t = 0; t < 0.6; t += SL.dt) { self.kidJump = Math.sin(t / 0.6 * Math.PI) * 0.35; yield 0; } self.kidJump = 0; for (let t = 0; t < 2; t += SL.dt) { self.kidX = SL.damp(self.kidX, 1.6, 2, SL.dt); yield 0; } })(), this); }
      if (this.hasWren) SL.run((function* () { for (let t = 0; t < 2.5; t += SL.dt) { self.wrenX = SL.damp(self.wrenX, -1.6, 1.6, SL.dt); yield 0; } })(), this);
      yield 1;
      const who = this.hasKid ? 'isa' : 'wren', at = () => this.hasKid ? this.kidHead() : this.hasWren ? this.wrenHead() : null, small = !this.hasWren;
      const ask = t => SL.say(who, this.hasWren ? t[0] : '(' + t[1] + ')', { at, small });
      let waitT = 0; // the epilogue is not a test: a nudge every 12 s, and after 40 s the line runs out by itself
      yield* SL.practice({ text: 'Now let go: the kite takes the line out.', nudge: 'Take your finger off Space and keep it off', max: 40, done: () => {
        if ((waitT += SL.dt) > 12) { waitT = 0; ask(this.hasKid ? ['Let it go, Grandad! Give it string!'] : ['Give it string, old man. Let it go.', 'Let it GO, Dad! Give it string!']); }
        return this.rig.kite.len > 10 && this.rig.kite.alt > 6 || this.rig.down; } });
      if (this.rig.kite.len <= 10) this.rig.kite.len = 10.5;
      // the reworked line, once, as a game: holding dips it, letting go lets it climb
      { const k = this.rig.kite; let top = k.len, low = 99;
        ask(this.hasKid ? ['Make it dive, Grandad! Like a gull!'] : ['Show me the dip. Like you taught me.', 'Make it dive, Dad!']);
        yield* SL.practice({ text: 'Hold Space: reel it in. It comes in and dips.', nudge: 'Press Space and keep holding it', done: () => { if (!I.down) top = Math.max(top, k.len); return I.down && k.len < top - 2.5 || this.rig.down; }, max: 30 });
        ask(this.hasKid ? ['Now UP! Up high!'] : ['And up again.', 'Now up! Up high!']);
        yield* SL.practice({ text: 'Let go: the line runs out and it climbs.', nudge: 'Take your finger off Space and wait', done: () => { low = Math.min(low, k.alt); return !I.down && k.alt > low + 2 || this.rig.down; }, max: 30 }); }
      SL.say('cal', 'Still got it.', { at: () => this.calHead() }); yield 2;
    },
    *beatWishes() {
      this.phase = 'wishes'; this.flying = true; this.rig.kite.maxLen = 40; this.holder = null;
      if (this.rig.down && !this.relaunching) { this.rig.launch(6); }
      const who = this.hasKid ? 'isa' : this.hasWren ? 'wren' : 'wren', at = () => this.hasKid ? this.kidHead() : this.hasWren ? this.wrenHead() : null, small = !this.hasWren;
      const ask = this.hasKid ? ['Touch the bird, Grandad!', 'Now the cloud! Make it go IN the cloud!', SL.flag('star') ? 'Mummy says you touched a STAR once. Now the moon!' : 'Now the moon! Mummy says you touched the moon once.'] : this.hasWren ? ['Go on. The gull. Like you used to.', 'The cloud. Remember the cloud?', SL.flag('star') ? 'And the moon. You\'ve done harder.' : 'And the moon. You still owe me a star.'] : ['(Touch the bird, Dad!)', '(Now the cloud!)', '(The moon. Dad. Touch the moon.)'];
      const got = this.hasKid ? ['It said hello!', 'It\'s IN it!', 'You touched the MOON, Grandad.'] : this.hasWren ? ['Show-off.', 'Ha. In it.', '...You did. You touched the moon.'] : ['(It said hello!)', '(It\'s IN it!)', '(You touched the MOON.)'];
      if (!this.hasWren) { SL.say('narr', 'A voice that isn\'t there anymore. Five years old.'); yield 3; }
      this.targets = [{ kind: 'gull', x: 10, y: 10, r: 3.4 }, { kind: 'cloud', x: 16, y: 17, r: 3.8, need: 2.2, stay: 'Stay IN it! Stay in it!' }, { kind: 'moon', x: 18, y: 23.5, r: 3.8, need: 1.8, stay: 'Hold it there... hold it...' }];
      this.done = 0;
      const self = this; this.gusts = true;
      SL.run((function* () { while (self.gusts) { yield 6 + Math.random() * 8; const r = Math.random(); if (self.gusts && r > 0.2) self.wind.add(r < 0.6 ? 2 + Math.random() : 3.5 + Math.random() * 2, 2 + Math.random() * 1.5, 3 * SL.assistK()); } })(), this); // uneven weather: calm spells, puffs, real gusts
      for (let i = 0; i < 3; i++) {
        const tg = this.targets[i]; this.done = i;
        SL.say(who, ask[i], { at, small }); SL.audio && SL.audio.note(i * 3 + 2);
        if (tg.kind === 'moon') SL.hint('Gusts lift it: let go when the water darkens, and ride one up.', 7);
        const t0 = SL.time;
        while (true) {
          yield 0; const k = this.rig.kite;
          if (tg.kind === 'gull') { tg.x = 10 + Math.sin(SL.time * 0.4) * 2.5; tg.y = 10 + Math.sin(SL.time * 0.7) * 1; }
          const inside = !this.rig.down && Math.hypot(k.x - tg.x, k.y - tg.y) < tg.r;
          tg.in = inside ? (tg.in || 0) + SL.dt : Math.max(0, (tg.in || 0) - SL.dt * 0.5);
          if (inside && tg.stay && !tg.told) { tg.told = true; SL.say(who, this.hasWren || this.hasKid ? tg.stay : '(' + tg.stay + ')', { at, small }); }
          if (inside && tg.in * SL.assistK() >= (tg.need || 0)) { tg.hit = true; break; }
          if (SL.time - t0 > 15 && !tg.grown) { tg.grown = true; tg.r *= 1.4; SL.say(who, this.hasWren || this.hasKid ? 'Nearly! Closer — there!' : '(Nearly! Closer!)', { at, small }); }
          if (SL.time - t0 > 30) break; // tired hands: it is fine not to reach it
        }
        if (tg.hit) { SL.audio && SL.audio.confirm(); SL.burst(tg.x, tg.y, 30, { color: '#ffe7a0', speed: 4, life: 1.2, size: 0.12, add: true, type: 'glow' }); SL.say(who, got[i], { at, small }); if (this.hasKid) SL.run(this.hop(), this); yield 2.4; tg.gone = tg.kind === 'gull'; }
        else { SL.say(who, this.hasKid ? 'Never mind, Grandad. Next time.' : this.hasWren ? 'Close enough, old man.' : '(Next time.)', { at, small }); yield 2.2; tg.gone = true; }
      }
      SL.flag('oldMoon', !!this.targets[2].hit);
      this.done = 3; this.gusts = false;
      SL.say('cal', this.targets[2].hit ? 'Not bad for an old man.' : 'The moon can wait. It always has.', { at: () => this.calHead() }); yield 2.6;
      // settle the kite for the rest of the afternoon
      this.flying = false;
      const k = this.rig.kite; while (k.maxLen > 13) { k.maxLen = Math.max(13, Math.min(k.maxLen, k.len) - SL.dt * 6); yield 0; }
    },
    // the walk home along the tide line, as in chapter one — and the same question, one generation down
    *beatWalk() {
      this.phase = 'walk'; this.flying = false; this.holder = null; this.rig.kite.maxLen = 13;
      const self = this, F = SL.state.flags; this.walking = true;
      SL.run((function* () { while (self.walking) { yield 0; const d = SL.dt * 0.6; self.calX += d; self.wrenX += d; self.kidX += d; self.walk = (self.walk || 0) + d * 3; self.kidRun = (self.kidRun || 0) + d * 5; if (Math.random() < SL.dt) SL.audio && SL.audio.step(0.4); } self.walk = 0; self.kidRun = 0; })(), this);
      const C = (t, d) => { SL.say('cal', t, { at: () => this.calHead() }); return d; };
      const K = (t, d) => { SL.say('isa', t, { at: () => this.kidHead() }); return d; };
      const Wr = (t, d) => { SL.say('wren', t, { at: () => this.wrenHead() }); return d; };
      const N = (t, d) => { SL.say('narr', t); return d; };
      yield 1.2;
      let ch;
      if (this.hasKid) {
        yield K('Grandad? Was Granny Isa good at kites?', 3.2);
        yield C('She was good at anything that went up.', 3);
        yield K('When I\'m big I\'m going up too. Higher than the moon.', 2.4);
        ch = SL.choice({ hold: 'not too high. Promise me.', release: 'let her dream', at: () => [this.calX, 3.4], win: 7, silent: { c: 'The little one said she\'d go higher than the moon. I said nothing. Again.', w: 'She told you she\'d go higher than the moon, and you let her.' } });
        yield ch; SL.flag('oldPromise', ch.result === 'hold');
        if (ch.result === 'hold') {
          yield C('Not too high. Promise me.', 2.6);
          if (F.promise) {
            yield Wr('Dad. You made me promise that too.', 2.8); yield C('...Did you keep it?', 2.2);
            if (this.end === 'team') { yield Wr('No.', 2); yield C('...Good.', 2.4); }
            else { yield Wr('Every day.', 2.4); yield Wr('...Don\'t make her.', 2.6); }
          } else { yield K('...Promise.', 2); yield Wr(this.end === 'team' ? '(She won\'t.)' : '(She will. That\'s what worries me.)', 2.8); }
        } else if (this.end === 'team') { SL.audio && SL.audio.motif('isa'); yield N('You say nothing. She hums a tune you haven\'t heard in thirty years. Badly.', 4); }
        else { yield Wr('Not too high, Isa.', 2.2); yield N('She sounds exactly like you.', 3); }
      } else if (this.hasWren) {
        yield Wr('You used to carry me along here. Asleep.', 3);
        yield C('You were heavier than you looked.', 2.6);
        yield Wr('Tomorrow, the Karakoram. Eight thousand metres. Nearly the moon.', 2.8);
        ch = SL.choice({ hold: '"Come back down."', release: 'say nothing', at: () => [this.calX, 3.4], win: 7, silent: { c: 'She said eight thousand metres. I said nothing. I took her arm.', w: 'I told you about the Karakoram and you just took my arm.' } });
        yield ch;
        if (ch.result === 'hold') { yield C('Come back down. That\'s all. Come back down.', 3); yield Wr('Always have.', 2.4); }
        else yield N('You say nothing. She takes your arm anyway.', 3.4);
      } else {
        yield N('You walk the tide line alone. Thirty years ago you carried her along here, asleep.', 4);
        yield C('Higher than the moon, she said.', 2.8);
        yield N('This winter\'s postcard is in your pocket. You have never once written back.', 3.4);
        ch = SL.choice({ hold: 'write back tonight', release: 'let it be', at: () => [this.calX, 3.4], win: 7, silent: { c: 'Another postcard. I let it be.', w: 'You never wrote back.' } });
        yield ch;
        if (ch.result === 'hold') { SL.flag('wroteBack', true); yield N('Tonight you\'ll write back. Three lines. It will take you all evening.', 4); }
        else yield N('You let it be. The sea does the talking.', 3.4);
      }
      // the ledger, read back on the walk (the last silence is saved for the very end)
      const sils = SL.silences(0, 9);
      if (sils.length >= 2) {
        const gap = sils[0].gap;
        if (this.hasWren) { yield Wr(sils[0].w, 3.6); yield C(gap ? 'I heard you. I never knew what to say back.' : 'I was listening. I was always listening.', 3); if (this.hasKid) yield K('Grandad listens to EVERYTHING.', 2.6); }
        else { yield N('In the logbook, in your own hand: "' + sils[0].c + '"', 4.4); yield N(gap ? 'You heard her. You never knew what to say back.' : 'You were listening. You were always listening.', 3); }
      }
      this.walking = false; yield 1;
    },
    *hop() { for (let t = 0; t < 1.2; t += SL.dt) { this.kidJump = Math.abs(Math.sin(t * 8)) * 0.15; yield 0; } this.kidJump = 0; },
    *beatReel() {
      this.phase = 'reel'; this.flying = false; this.holder = null; this.reeling = false; this.rig.kite.maxLen = 13;
      SL.say('narr', 'In your pocket, the knot cord. One knot for every year that mattered.'); yield 3.4;
      this.reeling = true;
      if (this.knots.length) yield* SL.practice({ text: 'Hold Space: reel in the cord. A knot for every year you held.', nudge: 'Press Space and keep holding it', done: () => this.reel >= 1, max: 45 });
      yield () => this.reel >= this.knots.length;
      yield 3.6;
      this.reeling = false; this.logLine = null;
      const kept = SL.flag('kept') || [];
      if (kept.length) { SL.say('cal', kept.includes('isa') || kept.includes('laugh') ? 'Isa. You\'d have liked her.' : 'Not all of it. The parts that mattered.', { at: () => this.calHead() }); yield 3; }
    },
    *beatQuiet() {
      this.phase = 'quiet'; this.flying = false; this.reeling = false;
      SL.say('narr', 'You sit down on the cold sand. It takes a while.'); yield 1;
      this.sitting = true; SL.audio && SL.audio.step(0.8); yield 2.4;
      const list = this.quietMems();
      this.quiet = { list, t: 0, per: 5.0 * (SL.settings.assist ? 1.2 : 1), dim: 1, held: 0, heldT: 0 };
      SL.hint('Don\'t press. Just let them come.', 7);
      SL.audio && (SL.audio.musicLevel(0.55), SL.audio.motif('isa'));
      let nag = 0;
      const total = (list.length - 1) * this.quiet.per + this.quiet.per * 2;
      yield () => {
        const q = this.quiet;
        if (q.heldT > 1.6 && nag < 3) { // the present tugs at you
          q.heldT = -99; nag++;
          if (this.hasKid) SL.say('isa', ['Grandad? Are you sleeping?', 'Grandad, look at me!', 'Grandad!'][nag - 1], { at: () => this.kidHead() });
          else if (this.hasWren) SL.say('wren', ['Dad? You\'re miles away.', 'Dad. Stay with me.', 'Here. I\'m here.'][nag - 1], { at: () => this.wrenHead() });
          else SL.audio && SL.audio.gull();
        }
        return q.t >= total;
      };
      SL.flag('quietHeld', +this.quiet.held.toFixed(1));
      this.quiet = null;
      SL.audio && SL.audio.musicLevel(1);
      const sil = SL.silences();
      SL.say('narr', sil.length >= 2 ? 'You never did say much. She heard it anyway.' : sil.length ? 'The one time you said nothing, she remembered it.' : 'You always had something to say. She kept the quiet bits anyway.'); yield 4;
      this.sitting = false; SL.audio && SL.audio.step(0.6); yield 1.2;
    },
    *beatLetGo() {
      this.phase = 'letgo'; this.holder = null; this.reeling = false; this.lock = false; this.flying = false; this.sitting = false; this.rig.kite.maxLen = 13;
      const e = this.end, last = SL.silences(0, 9).pop(); // a memory, not the walk five minutes ago
      // who asks for the spool
      if (this.hasKid) {
        SL.say('isa', 'Grandad, can I fly it? By myself?', { at: () => this.kidHead() }); yield 3;
        if (e === 'team') { SL.say('wren', 'Let her, Dad. Let her run.', { at: () => this.wrenHead() }); yield 3; }
        else { SL.say('wren', 'Both hands, Isa. Don\'t let go.', { at: () => this.wrenHead() }); yield 3; SL.say('cal', 'Wren. Let her run.', { at: () => this.calHead() }); yield 2.6; }
      } else if (this.hasWren) {
        SL.say('wren', 'Give it here, old man. Your hands are freezing.', { at: () => this.wrenHead() }); yield 3;
      } else {
        SL.say('narr', 'Nobody to give it to. Just the kite, and the line, and the wind.'); yield 3.4;
      }
      if (last && this.hasWren) { SL.say('wren', last.w, { at: () => this.wrenHead() }); yield 4.2; }
      else if (last) { SL.say('narr', 'In pencil, in the logbook\'s margin: "' + last.c + '"'); yield 4; }
      // Isa's last page: the kite in chapter one was her plan, and Cal's promise to her
      SL.say('narr', 'Isa\'s last page, before the blank ones:'); yield 2;
      SL.say('isa', '"After Kestrel: a kite for Wren. A red one."', { at: () => [this.calX - 1.2, 3.2 * (this.fs || 1)] }); yield 3.6;
      if (this.hasWren) { SL.say('wren', 'I know. I read it at seventeen. I never said.', { at: () => this.wrenHead() }); yield 2.4; SL.say('cal', 'Hers. I promised her. It took me two years.', { at: () => this.calHead() }); yield 3; }
      else { SL.say('cal', '(Hers. I promised her. It took me two years.)', { at: () => this.calHead(), small: true }); yield 3; }
      SL.say('narr', { team: 'The old spool. WREN in crayon. Under it, newer: ISA.', short: 'The old spool. WREN in crayon. Under it, newer: ISA.', solo: 'The old spool. Her name in crayon, nearly worn off.', frayed: 'The old spool. Her name in crayon. You never sanded it off.' }[e]); yield 3.4;
      SL.hint('Hold on as long as you like. Then let go.', 8);
      this.shake = 1.6; this.phase = 'grip';
      // the last press: it begins held. Releasing is the ending.
      yield () => I.down;
      SL.clearHint(); this.gripT = 0;
      SL.say('narr', 'You hold on.');
      let nudged = 0;
      yield () => {
        this.gripT += SL.dt;
        if (this.gripT > 3 && nudged === 0 && (this.hasKid || this.hasWren)) { nudged = 0.5; SL.say(this.hasKid ? 'isa' : 'wren', this.hasKid ? 'It\'s pulling, Grandad! It wants to go!' : 'Feel that? It wants to go.', { at: () => this.hasKid ? this.kidHead() : this.wrenHead(), small: true }); }
        if (this.gripT > 6 && nudged < 1) { nudged = 1; SL.say('wren', this.hasWren ? 'Let it go, Dad. Give it string.' : '(Let it GO, Dad! Give it string!)', { at: () => this.hasWren ? this.wrenHead() : null, small: !this.hasWren }); }
        if (this.gripT > 14 && nudged === 1) { nudged = 2; SL.say('isa', 'When one falls, the other jumps.', { at: () => [this.calX - 1.2, 3.2 * (this.fs || 1)] }); }
        return !I.down;
      };
      this.lock = true; // the release: the strain drops away at once, the kite leaps
      SL.audio && (SL.audio.creak(0), SL.audio.heart(0), SL.audio.whoosh(0.7), SL.audio.motif('isa'), SL.audio.bell(7));
      SL.slowmo(0.5, 1.6); cam.shake(0.15);
      SL.burst(this.anchor()[0], this.anchor()[1], 14, { color: '#fff4dc', speed: 1.2, life: 1.1, size: 0.05, g: -1 });
      if (this.hasKid) { this.holder = 'kid'; SL.say('isa', 'I\'m flying it! Grandad, I\'m FLYING it!', { at: () => this.kidHead() }); yield* this.hop(); yield 2.2; SL.say('wren', e === 'team' ? 'Higher than the house, Isa!' : 'Not too high, love!', { at: () => this.wrenHead() }); yield 2.6; }
      else if (this.hasWren) { this.holder = 'wren'; SL.say('wren', 'Got it. I\'ve got it, Dad.', { at: () => this.wrenHead() }); yield 3; }
      else { this.free = true; SL.say('narr', 'The kite goes up and up, line and all, toward her mountains. Then not even that.'); yield 5; }
      this.wrenHand = this.hasWren;
      // Isa's word, said out loud at last, once the spool has left his hands
      if (SL.flag('tugHere') && this.hasWren) { SL.say('narr', 'Wren finds your empty hand. Squeezes. Short, short, long.'); yield 3.2; SL.say('cal', 'Here.', { at: () => this.calHead() }); yield 2.4; }
      if (SL.flag('kept') && SL.flag('kept').includes('laugh')) { SL.say('narr', 'Somewhere up there, Isa is laughing into the wind.'); yield 3.6; }
      SL.state.flags.ending = e;
      const fin = { team: SL.flag('oldPromise') ? 'You told her "not too high" today. Watching her run, you take it back.' : 'Nobody tells her "not too high." Not even you.', short: 'Wren\'s hand hovers by the spool. You know that hand. It used to be yours.', solo: 'Tomorrow she\'ll be gone again. Today she holds the line, and you watch her hold it.', frayed: SL.flag('wroteBack') ? 'Your hands are empty. Still, for once. Tonight they\'ll write to her.' : 'Your hands are empty. For the first time in a long time, they\'re still.' }[e];
      SL.say('narr', fin); yield 4.6;
      SL.knot(SL.state, 10, e === 'frayed' ? 'frayed' : 'gold', e === 'frayed' ? 'No knot — the line ran out' : this.gripT > 14 ? 'Slipped knot — held to the last, then let go' : this.gripT < 3 ? 'Slipped knot — let go when asked' : 'Slipped knot — let go');
    },
    logbook() {
      const e = this.end, F = SL.state.flags, sil = SL.silences().length;
      return {
        lines: [
          { team: 'Gave the spool to Isa. She didn\'t let go once.', short: 'Gave the spool to Isa. Wren stood right behind her.', solo: 'Gave the spool to Wren. One day home. It was enough.', frayed: 'Let the kite go. Line and all.' }[e],
          F.oldMoon ? 'Touched the moon again. Shaking hands and all.' : 'Didn\'t reach the moon this time. That\'s alright.',
          sil === 1 ? 'Said nothing once, when it counted. It came back today.' : sil ? 'Said nothing ' + sil + ' times, when it counted. Every one of them came back today.' : 'I always had something to say. Today I didn\'t.',
        ],
        mood: 'That\'s the last of the rope.',
        remember: 'The end of the line.',
      };
    },
    beats: [
      function* () { yield* this.beatArrive(); },
      function* () { yield* this.beatWishes(); },
      function* () { yield* this.beatWalk(); },
      function* () { yield* this.beatReel(); },
      function* () { yield* this.beatQuiet(); },
      function* () { yield* this.beatLetGo(); },
    ],
    dbg() { const k = this.rig.kite; return `end ${this.end} phase ${this.phase} reel ${this.reel.toFixed(2)}/${this.knots.length} len ${k.len.toFixed(1)} alt ${k.alt.toFixed(1)} holder ${this.holder} grip ${(this.gripT || 0).toFixed(1)} q ${this.quiet ? this.quiet.t.toFixed(1) : '-'}`; },
  });
})();
