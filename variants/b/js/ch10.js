// ch10.js — "Let Go": the epilogue. Cal is old; the same beach as chapter one.
// HOLD reels in the knot cord, one memory at a time, on shaking hands. Then the last press of the game: let go.
(function () {
  const SL = window.SL, A = SL.art, W = SL.W, H = SL.H, I = SL.input, cam = SL.cam;

  SL.defChapter(10, {
    title: 'Let Go', sub: 'Thirty years after the kite.',
    music: { root: 62, prog: [[0, 4, 7, 11], [9, 12, 16], [5, 9, 12, 16], [7, 11, 14, 17]], bpm: 60, density: 0.26 },
    recap: ['The old beach. The knot cord.', 'Letting go.'],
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
      this.rig = SL.KiteRig(0.35, 1.1); this.rig.kite.Tsnap = 999; this.rig.kite.maxLen = 26;
      this.rig.kite.maxLen = 13; this.rig.launch(6); this.rig.kite.len = 12; this.rig.kite.th = 0.8; this.rig.kite.place();
      this.calX = 0; this.kidX = 1.6; this.wrenX = -1.6; this.reel = 0; this.shake = 1; this.free = false;
      this.knots = SL.state.knots.slice().sort((a, b) => a.ch - b.ch);
      cam.set(5, 4, 40);
      SL.audio && (SL.audio.wind(0.3), SL.audio.sea(0.6), SL.audio.water(0), SL.audio.creak(0), SL.audio.heart(0));
    },
    anchor() { const f = this.fs || 1; return this.holder === 'kid' ? [this.kidX + 0.25 * f, 0.7 * f] : this.holder === 'wren' ? [this.wrenX + 0.3 * f, 1.15 * f] : [this.calX + 0.32 * f, 1.08 * f]; },
    calHead() { return [this.calX, 1.95 * (this.fs || 1)]; },
    wrenHead() { return [this.wrenX, 1.95 * (this.fs || 1)]; },
    kidHead() { return [this.kidX, 1.2 * (this.fs || 1)]; },
    update(dt) {
      const w = this.wind.at(0); this.wind.step(dt); this.beach.update(dt, this.wind, w);
      const hold = I.down && !this.lock;
      this.holding = hold;
      const a = this.anchor();
      if (!this.free) this.rig.update(dt, w, false, a[0] + (this.holder ? 0 : Math.sin(SL.time * 13) * 0.02 * this.shake), a[1]);
      else { // the kite goes free: it rises and drifts away with its line
        const k = this.rig.kite; k.x += (w * 0.6) * dt; k.y += 1.2 * dt; this.rig.ang = SL.damp(this.rig.ang, -0.3, 2, dt);
        this.rig.line.step(dt, k.x, k.y - 0.1, 0, 0, Math.max(6, k.len * 0.5), { gravity: 2, wind: w, freeEnd: true });
        this.rig.tail.step(dt, k.x, k.y - 1, 0, 0, 3, { gravity: 4, wind: w * 3, freeEnd: true });
      }
      this.rig.kite.Tsnap = 999;
      // the knot reel: HOLD draws the cord in, one knot at a time
      if (this.reeling) {
        if (hold) { this.reel = Math.min(this.knots.length, this.reel + dt * 0.42); SL.audio && SL.audio.reel(0.5); }
        else SL.audio && SL.audio.reel(0);
        const i = Math.floor(this.reel);
        if (i > (this.shown || 0) && i <= this.knots.length) { this.shown = i; const k = this.knots[i - 1]; SL.audio && (SL.audio.knot(), SL.audio.note(i)); SL.say('narr', SL.ROMAN[k.ch] + '.  ' + k.label, { hold: 3.4 }); }
      }
      this.fs = SL.damp(this.fs || 1, SL.clamp(42 / cam.ppm, 1, 2.4), 3, dt);
      this.cal.s = 0.97 * this.fs; this.wren.s = 0.98 * this.fs; this.kid.s = 0.58 * this.fs;
      this.cal.wind = this.wren.wind = this.kid.wind = w;
      SL.audio && SL.audio.wind(0.2 + w / 24, w / 14);
      const k = this.rig.kite, kx = k.x, ky = k.y;
      const minX = Math.min(this.calX, this.wrenX) - 2.5, maxX = Math.max(kx, this.kidX) + 3;
      const ppm = SL.clamp(Math.min(W * 0.9 / (maxX - minX), H * 0.8 / (ky + 4)), 13, 70);
      cam.target((minX + maxX) / 2, Math.max(H / 2 / ppm - 1.6, ky / 2 + 1), ppm);
    },
    draw(c) {
      this.beach.drawBack(c);
      cam.begin(c);
      const f = this.fs || 1, t = SL.time, hold = this.holding;
      // old Cal with the spool
      this.cal.face = 1;
      const a = this.anchor(), sh = this.holder ? 0 : Math.sin(t * 13) * 0.02 * this.shake * f;
      const Jc = SL.pose.stand(this.cal, this.calX, 0, { lean: 0.08, crouch: 0.06, hR: this.holder ? [this.calX + 0.25 * f, 0.95 * f] : [a[0] + sh, a[1]], hL: this.holder ? null : [a[0] - 0.08 * f + sh, a[1] - 0.05 * f] });
      this.cal.draw(c, Jc);
      // walking stick
      c.strokeStyle = '#6b4a35'; c.lineWidth = 0.05 * f; c.beginPath(); c.moveTo(this.calX - 0.35 * f, 0); c.lineTo(this.calX - 0.28 * f, 0.95 * f); c.stroke();
      if (this.hasWren) { this.wren.face = 1; const Jw = SL.pose.stand(this.wren, this.wrenX, 0, { hR: this.holder === 'wren' ? this.anchor() : this.wrenHand ? [this.calX - 0.1 * f, 1.0 * f] : null }); this.wren.draw(c, Jw); }
      if (this.hasKid) { this.kid.face = 1; const Jk = SL.pose.stand(this.kid, this.kidX, this.kidJump || 0, { hR: this.holder === 'kid' ? this.anchor() : null, hL: this.holder === 'kid' ? [this.anchor()[0] - 0.05, this.anchor()[1]] : [this.kidX - 0.2 * f, 0.9 * f + Math.sin(t * 5) * 0.05] }); this.kid.draw(c, Jk); }
      // the spool in whoever's hands
      if (!this.free) { const p = this.anchor(); c.fillStyle = '#8a5a3a'; c.beginPath(); c.arc(p[0], p[1], 0.09 * f, 0, 6.283); c.fill(); c.strokeStyle = '#f0e0c0'; c.lineWidth = 0.02 * f; c.beginPath(); c.arc(p[0], p[1], 0.06 * f, 0, 6.283); c.stroke(); }
      this.rig.draw(c);
      SL.drawParticles(c);
      cam.end(c);
      // the knot cord, drawn in as he reels
      if (this.reeling || this.cordA) {
        this.cordA = SL.damp(this.cordA || 0, this.reeling ? 1 : 0, 2, SL.rdt);
        c.save(); c.globalAlpha = this.cordA;
        const n = Math.floor(this.reel), shown = this.knots.slice(0, Math.min(this.knots.length, n + 1)), cur = this.knots[n];
        A.knotCord(c, W / 2, 110, shown, this.reel - n, cur ? cur.ch : 0);
        c.restore();
      }
      this.beach.drawFront(c);
    },
    *beatReel() {
      this.holder = null; this.reeling = false;
      SL.say('narr', 'Thirty years after the kite. The same beach, in winter.'); yield 3.4;
      const e = this.end;
      if (e === 'team') { SL.say('narr', 'Wren guides on the big ridges now. Her daughter is six. They named her Isa.'); yield 4.2; }
      else if (e === 'short') { SL.say('narr', 'Wren lives two streets away. She never went far. Her daughter is six. They named her Isa.'); yield 4.6; }
      else if (e === 'solo') { SL.say('narr', 'Wren is home for one day between expeditions. Tomorrow, the Karakoram.'); yield 4; }
      else { SL.say('narr', 'Wren sends a postcard every winter. This year\'s came from very high up. Nothing on the back but her name.'); yield 4.6; }
      SL.say('narr', 'Your hands shake now. They never used to.'); yield 3;
      this.reeling = true;
      SL.hint('HOLD to reel in the cord. Every knot is a year you held.', 8);
      yield () => this.reel >= this.knots.length;
      yield 3.6;
      this.reeling = false;
      const kept = SL.flag('kept') || [];
      if (kept.length) { SL.say('cal', kept.includes('isa') ? 'Isa. You\'d have liked her.' : 'All of it. I kept all of it.', { at: () => this.calHead() }); yield 3; }
    },
    *beatLetGo() {
      this.holder = null; this.reeling = false; this.lock = false;
      const e = this.end;
      // who asks for the spool
      if (this.hasKid) {
        SL.say('isa', 'Grandad, can I fly it? By myself?', { at: () => this.kidHead() }); yield 3;
        SL.say('wren', 'Let her, Dad. I\'ll be right here.', { at: () => this.wrenHead() }); yield 3;
      } else if (this.hasWren) {
        SL.say('wren', 'Give it here, old man. Your hands are freezing.', { at: () => this.wrenHead() }); yield 3;
      } else {
        SL.say('narr', 'Nobody to give it to. Just the kite, and the line, and the wind.'); yield 3.4;
      }
      SL.hint('Hold on as long as you like. Then let go.', 8);
      this.shake = 1.6;
      // the last press: it begins held. Releasing is the ending.
      yield () => I.down;
      SL.clearHint(); this.gripT = 0;
      SL.say('narr', 'You hold on.');
      let nudged = 0;
      yield () => {
        this.gripT += SL.dt;
        if (this.gripT > 6 && nudged === 0) { nudged = 1; SL.say(this.hasWren ? 'wren' : 'narr', this.hasWren ? 'Dad. You can let go now.' : 'You can let go now.', { at: () => this.hasWren ? this.wrenHead() : null }); }
        if (this.gripT > 14 && nudged === 1) { nudged = 2; SL.say('isa', 'When one falls, the other jumps.', { at: () => [this.calX - 1.2, 3.2 * (this.fs || 1)] }); }
        return !I.down;
      };
      SL.audio && (SL.audio.motif('isa'), SL.audio.bell(7));
      this.lock = true;
      if (this.hasKid) { this.holder = 'kid'; SL.say('isa', 'I\'m flying it! Grandad, I\'m FLYING it!', { at: () => this.kidHead() }); this.kidJump = 0; for (let t = 0; t < 1.2; t += SL.dt) { this.kidJump = Math.abs(Math.sin(t * 8)) * 0.15; yield 0; } this.kidJump = 0; yield 2.2; }
      else if (this.hasWren) { this.holder = 'wren'; SL.say('wren', 'Got it. I\'ve got it, Dad.', { at: () => this.wrenHead() }); yield 3; }
      else { this.free = true; SL.say('narr', 'The kite goes up and up, line and all, until it is just a mark on the sky. Then not even that.'); yield 5; }
      this.wrenHand = this.hasWren;
      SL.state.flags.ending = e;
      const fin = { team: 'You stand on the sand between them, hands empty and warm.', short: 'She never went far. You never had to let go of much. You did, today.', solo: 'Tomorrow she\'ll be gone again. Today she holds the line, and you hold her hand.', frayed: 'Your hands are empty. For the first time in a long time, they\'re still.' }[e];
      SL.say('narr', fin); yield 4.6;
      SL.knot(SL.state, 10, e === 'frayed' ? 'frayed' : 'gold', e === 'frayed' ? 'No knot — the line ran out' : 'Slipped knot — let go');
    },
    beats: [
      function* () { yield* this.beatReel(); },
      function* () { yield* this.beatLetGo(); },
    ],
    dbg() { return `end ${this.end} reel ${this.reel.toFixed(2)}/${this.knots.length} holder ${this.holder} grip ${(this.gripT || 0).toFixed(1)}`; },
  });
})();
