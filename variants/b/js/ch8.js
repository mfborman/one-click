// ch8.js — "Slack": Wren is twenty-two and far away. Cal alone on the beach with the old kite.
// Memories ride the wind. The line catches them; HOLD reels a caught memory down to your hand. You can only keep three.
(function () {
  const SL = window.SL, A = SL.art, W = SL.W, H = SL.H, I = SL.input, cam = SL.cam;

  function memories() {
    const F = SL.state.flags, m = [];
    m.push({ id: 'isa', text: 'Isa, coiling the orange rope the morning she left.' });
    m.push(F.gaveSpool ? { id: 'spool', text: '"I\'m flying it, Dad! I\'m FLYING it!"' } : { id: 'spool', text: '"Mum would have let me."' });
    m.push(F.oneMore ? { id: 'orange', text: 'Eight years old, at the top of the pointy one. The whole sea orange.' } : { id: 'orange', text: '"You ALWAYS say not today."' });
    m.push(F.raftAlone ? { id: 'raft', text: 'She swam to the raft alone, and turned, and waved.' } : { id: 'raft', text: 'Swimming beside her to the raft, stroke for stroke.' });
    m.push(F.admittedFear ? { id: 'scared', text: '"Me neither. I lied."' } : { id: 'scared', text: '"Liar. Your hands are still shaking."' });
    const alps = F.alps;
    m.push({ id: 'tug', text: alps === 'yes' ? '"Every night." She called every night from Chamonix.' : alps === 'defied' ? 'The kitchen door, and the rope in two pieces on the floor.' : alps === 'no' ? '"Keep it. Keep all of it."' : '"You\'d let me lead?"' });
    m.push(F.ch6take ? { id: 'take', text: '"Sit back. I\'ve got all of you."' } : { id: 'take', text: 'The flake breaking. Her voice from the top: "GOT YOU."' });
    m.push({ id: 'journal', text: '"When one falls, the other jumps."' });
    return m;
  }

  SL.defChapter(8, {
    title: 'Slack', sub: 'Wren is twenty-two. The house is very quiet.',
    music: { root: 60, prog: [[0, 4, 7, 14], [-3, 4, 9, 12], [-7, 0, 4, 9], [-5, 2, 7, 11]], bpm: 58, density: 0.22 },
    recap: ['Wren is twenty-two and far away. The old kite.', 'A phone call at dusk.'],
    setup(beat) {
      this.cal = A.Person(Object.assign({}, A.STYLE.cal, { hair: '#8a837c', coat: '#b98a52' }), { s: 1, face: 1 });
      this.wind = new SL.Wind(6.4, 31);
      this.beach = SL.Beach(SL.Beach.DUSK); this.pal = SL.Beach.DUSK;
      this.rig = SL.KiteRig(0.35, 1.15); this.rig.kite.Tsnap = 999; this.rig.kite.maxLen = 24;
      this.calX = 0; this.mem = memories(); this.motes = []; this.kept = []; this.next = 0; this.spawnT = 6; this.t = 0;
      this.mode = beat === 0 ? 'fly' : 'sit';
      if (beat === 0) { this.rig.launch(6); this.rig.kite.len = 16; this.rig.kite.th = 0.7; this.rig.kite.place(); }
      else { this.rig.down = true; this.rig.gx = 7; }
      cam.set(6, 5, 40);
      SL.audio && (SL.audio.wind(0.25), SL.audio.sea(0.5), SL.audio.water(0));
    },
    anchor() { const f = this.fs || 1; return this.mode === 'sit' ? [this.calX + 0.3 * f, 0.5 * f] : [this.calX + 0.35 * f, 1.15 * f]; },
    calHead() { return [this.calX, (this.mode === 'sit' ? 1.3 : 2.0) * (this.fs || 1)]; },
    wrenHead() { return this.calHead(); },
    update(dt) {
      this.t += dt;
      const w = this.wind.at(0); this.wind.step(dt); this.beach.update(dt, this.wind, w);
      const hold = I.down && !this.lock && this.mode === 'fly';
      const a = this.anchor(), k = this.rig.kite;
      k.Tsnap = 999;
      this.rig.update(dt, w, hold, a[0], a[1]);
      if (this.mode === 'fly' && this.rig.down && !this.relaunching) { this.relaunching = true; SL.run(this.relaunch(), this); }
      SL.audio && (SL.audio.wind(0.15 + w / 30, w / 14), SL.audio.reel(hold && !this.rig.down ? 0.8 : k.out > 0.3 ? 0.4 : 0), SL.audio.creak(0));
      this.fs = SL.damp(this.fs || 1, SL.clamp(46 / cam.ppm, 1, 2.5), 3, dt); this.cal.s = this.fs; this.cal.wind = w;
      // memories drift in on the wind, one at a time, oldest first. The kite itself must meet them.
      if (this.mode === 'fly') {
        this.spawnT -= dt;
        if (this.spawnT <= 0 && this.next < this.mem.length) {
          const m = this.mem[this.next++];
          const y = this.next % 2 ? 4 + Math.random() * 3 : 9 + Math.random() * 4;
          this.motes.push({ m, x: cam.left() - 1, y, y0: y, vx: 1.05 + Math.random() * 0.25, ph: Math.random() * 6, caught: false, u: 1, a: 0 });
          this.spawnT = 9.5;
        }
      }
      const L = this.rig.line, n = L.n;
      for (const o of this.motes) {
        o.a = Math.min(1, o.a + dt);
        if (!o.caught) {
          o.x += o.vx * dt; o.y = o.y0 + Math.sin(this.t * 0.8 + o.ph) * 0.5;
          if (!this.rig.down && this.kept.length < 3 && Math.hypot(o.x - k.x, o.y - k.y) < 1.1 * SL.assistK()) {
            o.caught = true; o.u = 1; SL.audio && SL.audio.note(4 + (this.kept.length * 2), 0.06, 1.8); o.flash = 1;
          }
        } else {
          // caught on the kite: it slides down the line into your hand
          o.u -= dt * (hold ? 0.5 : 0.28);
          const i = SL.clamp(Math.round(o.u * (n - 1)), 0, n - 1);
          o.x = SL.damp(o.x, L.x[i], 10, dt); o.y = SL.damp(o.y, L.y[i] + 0.15, 10, dt);
          if (o.u <= 0.02) { o.kept = true; this.keep(o); }
        }
        o.flash = Math.max(0, (o.flash || 0) - dt);
      }
      this.motes = this.motes.filter(o => !o.kept && o.x < cam.right() + 3);
      // camera frames Cal and the kite
      const kxx = this.rig.down ? this.rig.gx : k.x, kyy = this.rig.down ? 2 : k.y;
      const minX = this.calX - 3, maxX = Math.max(kxx, this.calX) + 4;
      const ppm = this.mode === 'sit' ? 70 : SL.clamp(Math.min(W * 0.9 / (maxX - minX), H * 0.8 / (kyy + 4)), 13, 60);
      cam.target(this.mode === 'sit' ? this.calX + 1.5 : (minX + maxX) / 2, this.mode === 'sit' ? 1.6 : Math.max(H / 2 / ppm - 1.6, kyy / 2 + 1.2), ppm);
    },
    keep(o) {
      this.kept.push(o.m);
      SL.audio && (SL.audio.knot(), SL.audio.motif(['wren', 'cal', 'isa'][this.kept.length - 1] || 'wren'));
      SL.burst(this.anchor()[0], this.anchor()[1], 16, { color: '#ffe6b0', speed: 1.2, life: 1, size: 0.06 });
      SL.say('narr', o.m.text, { hold: 4.5 });
      SL.whisper(['one', 'two', 'three'][this.kept.length - 1] + ' kept', () => this.calHead(), '#ffd9b0');
    },
    *relaunch() {
      yield 1.2;
      SL.say('cal', ['Come on, old thing.', 'Up you go.'][(this.rel = (this.rel || 0) + 1) % 2], { at: () => this.calHead() });
      yield 1; this.rig.launch(6); this.relaunching = false;
    },
    draw(c) {
      this.beach.drawBack(c);
      cam.begin(c);
      const f = this.fs || 1, t = SL.time;
      // Cal
      this.cal.face = 1;
      let J;
      if (this.mode === 'sit') J = { hip: [this.calX, 0.18 * f], chest: [this.calX + 0.05 * f, 0.72 * f], head: [this.calX + 0.08 * f, 0.97 * f], hL: [this.calX + 0.35 * f, 0.5 * f], hR: [this.calX + 0.3 * f, 0.6 * f + (this.phone ? 0.25 * f : 0)], fL: [this.calX + 0.6 * f, 0.03], fR: [this.calX + 0.7 * f, 0.15 * f], kneeSgn: 1, elbowSgn: -1, look: 0.3 };
      else { const a = this.anchor(); J = SL.pose.stand(this.cal, this.calX, 0, { lean: I.down ? -0.12 : 0.02, hR: [a[0], a[1]], hL: [a[0] - 0.1 * f, a[1] - 0.05 * f] }); }
      this.cal.draw(c, J);
      if (this.phone) { const p = [this.calX + 0.3 * f, 0.85 * f]; c.fillStyle = '#1a1a22'; c.fillRect(p[0] - 0.04 * f, p[1] - 0.08 * f, 0.08 * f, 0.15 * f); A.glow(c, p[0], p[1], 0.3 * f, '#bfe0ff', 0.4 + 0.2 * Math.sin(t * 3)); }
      this.rig.draw(c);
      // memories: small paper lanterns of light
      for (const o of this.motes) {
        const r = 0.35 + (o.caught ? 0.1 : 0), al = o.a * (o.caught ? 1 : this.kept.length >= 3 ? 0.4 : 0.85);
        A.glow(c, o.x, o.y, r * 4 + (o.flash || 0) * 3, '#ffd9a0', 0.35 * al);
        c.save(); c.translate(o.x, o.y); c.rotate(Math.sin(t * 2 + o.ph) * 0.3);
        c.fillStyle = A.rgba('#fff3dc', al); SL.rr(c, -r * 0.5, -r * 0.35, r, r * 0.7, r * 0.15); c.fill();
        c.strokeStyle = A.rgba('#c9925a', al * 0.6); c.lineWidth = r * 0.06; c.beginPath(); c.moveTo(-r * 0.3, 0.05 * r); c.lineTo(r * 0.3, 0.05 * r); c.moveTo(-r * 0.3, -0.1 * r); c.lineTo(r * 0.2, -0.1 * r); c.stroke();
        c.restore();
      }
      SL.drawParticles(c);
      cam.end(c);
      // the text of a caught memory, legible near it
      c.save(); c.font = 'italic 17px ' + SL.FONT; c.textAlign = 'center';
      for (const o of this.motes) if (o.caught || o.a > 0.5) {
        const p = cam.toScreen(o.x, o.y), txt = o.m.text.length > 48 ? o.m.text.slice(0, 46) + '…' : o.m.text;
        c.fillStyle = `rgba(255,240,215,${o.caught ? 0.95 : 0.55})`; c.fillText(txt, SL.clamp(p[0], 220, W - 220), p[1] - 26);
      }
      c.restore();
      // three slots for what you keep
      c.save(); for (let i = 0; i < 3; i++) { const x = W / 2 - 40 + i * 40, y = 44; c.strokeStyle = 'rgba(255,230,190,0.5)'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 9, 0, 6.283); c.stroke(); if (this.kept[i]) { A.glow(c, x, y, 18, '#ffd9a0', 0.6, true); c.fillStyle = '#ffe6b0'; c.beginPath(); c.arc(x, y, 6, 0, 6.283); c.fill(); } } c.restore();
      this.beach.drawFront(c);
    },
    *beatFly() {
      this.mode = 'fly';
      SL.say('narr', 'Wren is twenty-two. Edinburgh, then the Highlands, then everywhere.'); yield 3.6;
      SL.say('narr', 'You found the old kite in the shed. The spool still has her name on it, in crayon.'); yield 4;
      SL.say('cal', 'Just you and me, then.', { at: () => this.calHead() }); yield 2.4;
      SL.hint('Memories ride the wind. Fly the kite into the ones you want — HOLD reels it in and down, RELEASE lets it climb. You can keep three.', 10);
      yield () => this.next >= this.mem.length && !this.motes.some(o => o.caught || o.x < cam.right() - 2);
      yield 3;
      SL.flag('kept', this.kept.map(m => m.id));
      SL.say('narr', this.kept.length >= 3 ? 'Three is all the line would hold. The rest went by.' : this.kept.length ? 'You held on to what you could. The rest went by.' : 'You let them all go by.'); yield 3.4;
      this.lock = true;
      // bring the kite down gently
      for (let t = 0; t < 4 && !this.rig.down; t += SL.dt) { this.rig.kite.len = Math.max(4, this.rig.kite.len - SL.dt * 4); yield 0; }
      SL.fade(1, 1); yield 1.1;
    },
    *beatCall() {
      this.mode = 'sit'; this.rig.down = true; this.rig.gx = this.calX + 4; this.motes = []; this.lock = true;
      cam.set(this.calX + 1.5, 1.6, 70);
      SL.fade(0, 1.2); yield 1.4;
      SL.audio && SL.audio.bell(9); yield 0.6; SL.audio && SL.audio.bell(9); yield 0.8;
      this.phone = true;
      SL.say('wren', 'Dad? Can you hear me? The signal\'s rubbish.'); yield 3;
      SL.say('cal', 'I hear you.', { at: () => this.calHead() }); yield 1.8;
      SL.say('wren', 'I\'m doing it. Kestrel Ridge. July.'); yield 3;
      SL.say('wren', 'I want to finish her route. I want to stand where she...'); yield 3.4;
      SL.say('wren', 'Come with me. Please. I don\'t want to do it with anyone else.'); yield 3;
      this.lock = false;
      const ch = SL.choice({ hold: '"Don\'t go."', release: '"I\'ll come."', at: () => [this.calX + 0.8, 2.2], win: 8 });
      yield ch;
      if (ch.result === 'hold') {
        SL.flag('ch8', 'plead');
        SL.say('cal', 'Don\'t go. Please. Not that ridge.', { at: () => this.calHead() }); this.adjSoft({ freedom: -3 }, 'you asked her not to'); yield 3;
        SL.say('wren', 'I\'m going, Dad. I\'d just rather you were on the other end of the rope.'); yield 3.6;
        SL.say('cal', '...Then I\'d better be.', { at: () => this.calHead() }); yield 2.6;
      } else {
        SL.flag('ch8', 'join');
        SL.say('cal', 'I\'ll come. Somebody has to carry the stove.', { at: () => this.calHead() }); this.adjSoft({ freedom: 3, trust: 1 }, 'you said yes'); yield 3;
        SL.say('wren', 'Dad. Thank you.'); yield 2.2;
      }
      this.phone = false;
      SL.say('narr', 'After she hangs up, you sit until the tide comes in over your boots.'); yield 4;
      const kept = SL.flag('kept') || [];
      SL.knot(SL.state, 8, kept.length >= 3 ? 'warm' : 'held', kept.length >= 3 ? 'Bowline on a bight — three memories kept' : 'Bowline — the line held what it could');
    },
    adjSoft(d, text) { SL.adj(d, text, () => this.calHead()); },
    beats: [
      function* () { yield* this.beatFly(); },
      function* () { yield* this.beatCall(); },
    ],
    dbg() { const k = this.rig.kite; return `mode ${this.mode} len ${k.len.toFixed(1)} kx ${k.x.toFixed(1)} ky ${k.y.toFixed(1)} motes ${this.motes.length} kept ${this.kept.length} t ${this.t.toFixed(0)}`; },
  });
})();
