// ch8.js — "Slack": Wren is twenty-two and far away. Cal alone on the beach with the old kite.
// Memories ride the wind as paper lanterns. The kite catches them; they slide down the line to your hand.
// The line holds three: catch a fourth and the oldest lets go. Quiet lanterns (the things you never said)
// only show — and can only be caught — while you are NOT pressing. Then a squall, and a phone call while you fly.
(function () {
  const SL = window.SL, A = SL.art, W = SL.W, H = SL.H, I = SL.input, cam = SL.cam;
  const NIGHT = { sky: ['#0e1024', '#24223e', '#4a3550', '#7a4e52'], sun: '#ff9a6a', sunX: 900, sunY: 520, sunR: 220, cloud: '#6a5a78', cloudA: 0.4, sea: ['#2a2c48', '#15182c'], glint: '#c98a6a', gust: '#0a0c1a', glass: '#6a6488', sand: ['#6f5a52', '#43362f'], wet: '#54443c', hill: '#2a2438', hill2: '#3e3450', grass: '#2a2a26' };
  const NAME = { isa: 'Isa and the orange rope', spool: 'the spool', star: 'the star', orange: 'the orange sea', dragonfly: 'the dragonfly', raft: 'the raft', scared: '"me neither"', tug: 'the kitchen', harness: 'the harness', take: 'the sea cliff', journal: 'the journal', cornice: 'the cornice', laugh: 'Isa laughing' };

  function memories(wave) {
    const F = SL.state.flags, m = [];
    const quiet = s => ({ id: 'q' + s.ch, text: s.c, quiet: true });
    if (wave === 1) {
      m.push({ id: 'isa', text: 'Isa, coiling the orange rope the morning she left.' });
      m.push(F.gaveSpool ? { id: 'spool', text: '"I\'m flying it, Dad! I\'m FLYING it!"' } : { id: 'spool', text: '"Mum would have let me."' });
      if (F.star) m.push({ id: 'star', text: 'The kite on a star. She told Isa about it at bedtime, out loud.' });
      m.push(F.oneMore ? { id: 'orange', text: 'Eight years old, at the top of the pointy one. The whole sea orange.' } : { id: 'orange', text: '"You ALWAYS say not today."' });
      if (F.dragonfly) m.push({ id: 'dragonfly', text: 'A dragonfly on her nose. She held her breath so it would stay.' });
      m.push(F.raftAlone ? { id: 'raft', text: 'She swam to the raft alone, and turned, and waved.' } : { id: 'raft', text: 'Swimming beside her to the raft, stroke for stroke.' });
      m.push(F.admittedFear ? { id: 'scared', text: '"Me neither. I lied."' } : { id: 'scared', text: '"Liar. Your hands are still shaking."' });
      SL.silences(1, 4).forEach((s, i) => m.splice(Math.min(m.length, 2 + i * 2), 0, quiet(s)));
    } else {
      const alps = F.alps;
      m.push({ id: 'tug', text: alps === 'yes' ? '"Every night." She called every night from Chamonix.' : alps === 'defied' ? 'The kitchen door, and the rope in two pieces on the floor.' : alps === 'no' ? '"Keep it. Keep all of it."' : '"You\'d let me lead?"' });
      m.push(F.gaveHarness ? { id: 'harness', text: 'Isa\'s harness, re-stitched. Bar-tacks. Perfect.' } : { id: 'harness', text: 'The attic hatch, shut on Isa\'s harness.' });
      m.push(F.ch6take ? { id: 'take', text: '"Sit back. I\'ve got all of you."' } : { id: 'take', text: 'The flake breaking. Her voice from the top: "GOT YOU."' });
      m.push({ id: 'journal', text: '"When one falls, the other jumps."' });
      m.push({ id: 'cornice', text: 'Kestrel. The rope going light in your hands.', quiet: true }); // the thing he has never said
      SL.silences(5, 7).forEach((s, i) => m.splice(Math.min(m.length, 1 + i * 2), 0, quiet(s)));
      m.push({ id: 'laugh', text: 'Isa at the top of Kestrel, the first year, laughing into the wind.', gold: true });
    }
    return m;
  }

  SL.defChapter(8, {
    title: 'Slack', sub: 'Wren is twenty-two. The house is very quiet.',
    music: { root: 60, prog: [[0, 4, 7, 14], [-3, 4, 9, 12], [-7, 0, 4, 9], [-5, 2, 7, 11]], bpm: 58, density: 0.22 },
    recap: ['Wren is twenty-two and far away. The old kite.', 'The wind gets up. The later memories.', 'Her name lights up the phone.', 'The tide coming in. Kestrel Ridge. July.'],
    setup(beat) {
      this.cal = A.Person(Object.assign({}, A.STYLE.cal, { hair: '#8a837c', coat: '#b98a52' }), { s: 1, face: 1 });
      this.wind = new SL.Wind(6.4, 31);
      this.beach = SL.Beach(SL.Beach.DUSK); this.palT = beat >= 1 ? 0.6 : 0;
      this.rig = SL.KiteRig(0.35, 1.15); this.rig.kite.maxLen = 24;
      this.calX = 0; this.motes = []; this.next = 0; this.spawnT = 5; this.t = 0; this.snaps = 0; this.caught = 0;
      const F = SL.state.flags; // kept memories survive a reload between beats
      this.kept = (F.kept || []).map((id, i) => ({ id, text: (F.keptText || [])[i] || '' }));
      this.mode = beat >= 3 ? 'sit' : 'fly';
      if (beat < 3) { this.rig.launch(6); this.rig.kite.len = 15; this.rig.kite.th = 0.75; this.rig.kite.place(); }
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
      this.beach.pal = SL.lerpPal(SL.Beach.DUSK, NIGHT, this.palT);
      const hold = I.down && !this.lock && this.mode === 'fly';
      const a = this.anchor(), k = this.rig.kite;
      k.Tsnap = this.fragile ? (this.tsnap || 38) * (SL.settings.assist ? 1.25 : 1) : 999; // tuned: letting a gust run stays under it, holding through one does not
      if (this.noSnap) k.over = 0; // learning: the line goes red but holds
      const was = k.snapped;
      this.rig.update(dt, w, hold, a[0], a[1]);
      if (k.snapped && !was) this.onSnap();
      if (this.mode === 'fly' && this.rig.down && !this.relaunching && !this.noRelaunch) { this.relaunching = true; SL.run(this.relaunch(), this); }
      const ah = this.wind.ahead(0), pre = ah && ah.amp > 0 && ah.d < 1.6 ? (1.6 - ah.d) * 0.12 : 0;
      SL.audio && (SL.audio.wind(0.15 + w / 30 + pre, w / 14), SL.audio.reel(hold && !this.rig.down ? 0.8 : k.out > 0.3 ? 0.4 : 0), SL.audio.creak(this.rig.down ? 0 : SL.clamp(k.T / 34, 0, 1) * 0.8));
      if (Math.random() < dt * w * 1.6) SL.emit({ type: 'streak', x: cam.left() - 1, y: cam.bottom() + Math.random() * (cam.top() - cam.bottom()), vx: w * 3, vy: 0, life: 3, size: 1.2 / cam.ppm, color: 'rgba(255,255,255,0.4)', a: 0.4, len: 0.12 });
      this.fs = SL.damp(this.fs || 1, SL.clamp(46 / cam.ppm, 1, 2.5), 3, dt); this.cal.s = this.fs; this.cal.wind = w;
      // lanterns drift in on the wind, oldest first
      if (this.mode === 'fly' && this.mem) {
        this.spawnT -= dt;
        if (this.spawnT <= 0 && this.next < this.mem.length) {
          const o = this.spawn(this.mem[this.next++]);
          this.spawnT = this.waveN === 2 ? 6 : 6.5;
          if (o.m.quiet && !this.taughtQuiet) { this.taughtQuiet = true; SL.run(this.lanternDrill(o, 'Pale ones vanish while you hold. Dip below it, then let go as it nears.', 'Dip under the pale one, then take your finger off Space', 'Gone by. Get under it early, then keep still.'), this); }
        }
      }
      this.quietOpen = !I.down; // quiet lanterns answer only to not pressing
      const L = this.rig.line, n = L.n;
      for (const o of this.motes) {
        o.a = Math.min(1, o.a + dt);
        o.vis = SL.damp(o.vis, !o.m.quiet || this.quietOpen ? 1 : 0.12, 5, dt);
        if (o.gone) { o.x += o.vx * dt; o.y += 0.9 * dt; o.a = Math.max(0, o.a - dt * 0.5); continue; }
        if (!o.caught) {
          o.x += (o.vx + Math.max(0, w - this.wind.base) * 0.12) * dt; o.y = o.y0 + Math.sin(this.t * 0.8 + o.ph) * 0.5 + Math.max(0, w - this.wind.base) * 0.08 * Math.sin(this.t * 3 + o.ph);
          if (!this.rig.down && !k.snapped && (!o.m.quiet || this.quietOpen) && Math.hypot(o.x - k.x, o.y - k.y) < 1.5 * SL.assistK()) {
            o.caught = true; o.u = 1; o.flash = 1; this.caught++;
            SL.audio && SL.audio.note(o.m.quiet ? 1 : 4 + this.caught % 4, 0.06, 1.8);
          }
        } else {
          o.u -= dt * (hold ? 0.5 : 0.28); // it slides down the line into your hand
          const i = SL.clamp(Math.round(o.u * (n - 1)), 0, n - 1);
          o.x = SL.damp(o.x, L.x[i], 10, dt); o.y = SL.damp(o.y, L.y[i] + 0.15, 10, dt);
          if (o.u <= 0.02 && this.kept.length < 3) { o.kept = true; this.keep(o); }
          else if (o.u <= 0.02) { // line full: a choice, not first-in-first-out
            o.u = 0.02;
            if (o.full == null && !this.taughtFull && !SL.practicing()) { this.taughtFull = true; o.full = 8; o.hold = 0; SL.run(this.fullDrill(o), this); } // the first time: time to read it
            if (o.full == null) { o.full = 1.6; o.hold = 0; SL.hint('Line full — HOLD 1 s to swap it for ' + (NAME[this.kept[0].id] || 'a silence') + '.  Let go to let it pass.', 4); }
            if (hold) { o.hold += dt; if (o.hold >= 1) { o.kept = true; this.keep(o); } }
            else { o.hold = 0; o.full -= dt; if (o.full <= 0) { o.caught = false; o.gone = true; SL.whisper('let it pass', () => this.calHead(), '#a9c6ff'); } }
          }
        }
        o.flash = Math.max(0, (o.flash || 0) - dt);
      }
      this.motes = this.motes.filter(o => !o.kept && o.x < cam.right() + 3 && (!o.gone || o.a > 0));
      // camera frames Cal and the kite
      const kxx = this.rig.down ? this.rig.gx : k.x, kyy = this.rig.down ? 2 : k.y;
      const minX = this.calX - 3, maxX = Math.max(kxx, this.calX) + 4;
      const ppm = this.mode === 'sit' ? 70 : SL.clamp(Math.min(W * 0.9 / (maxX - minX), H * 0.8 / (kyy + 4)), 12, 60);
      cam.target(this.mode === 'sit' ? this.calX + 1.5 : (minX + maxX) / 2, this.mode === 'sit' ? 1.6 : Math.max(H / 2 / ppm - 1.6, kyy / 2 + 1.2), ppm);
    },
    keep(o) {
      this.kept.push(o.m);
      if (this.kept.length > 3) { const old = this.kept.shift(); this.drift(old); SL.whisper('let go: ' + (NAME[old.id] || 'a silence'), () => this.calHead(), '#a9c6ff'); }
      SL.audio && (SL.audio.knot(), SL.audio.motif(o.m.quiet ? 'cal' : o.m.gold ? 'isa' : 'wren'));
      SL.burst(this.anchor()[0], this.anchor()[1], 16, { color: o.m.quiet ? '#cfe0ff' : '#ffe6b0', speed: 1.2, life: 1, size: 0.06 });
      SL.say('narr', o.m.text, { hold: 4.5 });
      this.saveKept();
    },
    spawn(m, x) {
      const y = m.gold ? 19 + Math.random() : (this.waveN === 2 ? [10, 13.5, 17] : [4.5, 8.5, 12.5])[this.next % 3] + Math.random() * 1.5;
      const o = { m, x: x == null ? cam.left() - 1 : x, y, y0: y, vx: (m.gold ? 0.75 : 1.0) + Math.random() * 0.2, ph: Math.random() * 6, caught: false, u: 1, a: 0, vis: 1 };
      this.motes.push(o); return o;
    },
    *lanternDrill(o, text, nudge, miss) { // one lantern to learn on: calm air, nothing snaps, none behind it, and a missed one comes round again
      yield () => !SL.practicing();
      const k = this.rig.kite; this.calm = this.noSnap = true; this.spawnT = 1e9;
      const near = o => { o.x = Math.max(o.x, k.x - 10); o.y = o.y0 = SL.clamp(k.y - 4, 7, 14); return o; }; // in reach: a short dip below the kite
      if (!o.caught) near(o);
      for (let tries = 0; ; tries++) {
        const got = yield* SL.practice({ text, nudge, done: () => o.caught, fail: () => !o.caught && o.x > k.x + 4, max: 40 });
        if (got || tries === 2) break;
        o.gone = true; SL.say('cal', miss, { at: () => this.calHead() });
        o = near(this.spawn(o.m));
      }
      this.calm = this.noSnap = false; this.spawnT = 2;
    },
    *fullDrill(o) {
      yield* SL.practice({ text: 'Line full: hold Space 1 s to swap it for ' + (NAME[this.kept[0].id] || 'a silence') + '.', nudge: 'Or keep your finger off Space, and let it pass', need: 1, done: () => I.down, fail: () => o.gone, max: 20 });
    },
    drift(m) { const a = this.anchor(); this.motes.push({ m, x: a[0], y: a[1] + 0.3, y0: a[1], vx: 0.6, ph: 0, caught: false, gone: true, u: 0, a: 1, vis: 1 }); },
    saveKept() { SL.flag('kept', this.kept.map(m => m.id)); SL.flag('keptText', this.kept.map(m => m.text)); },
    onSnap() {
      this.snaps++; SL.audio && SL.audio.snap(); cam.shake(0.5); SL.slowmo(0.4, 0.7);
      for (const o of this.motes) if (o.caught) { o.caught = false; o.gone = true; }
      const lost = this.kept.pop(); if (lost) { this.drift(lost); this.saveKept(); }
      SL.say('cal', lost ? ['No— no, no.', 'Not that one.', 'Damn it.'][this.snaps % 3] : ['It\'s old. The line\'s old.', 'Damn it.'][this.snaps % 2], { at: () => this.calHead() });
      if (lost) SL.whisper('lost: ' + (NAME[lost.id] || 'a silence'), () => this.calHead(), '#a9c6ff');
      SL.run(this.afterSnap(), this);
    },
    *afterSnap() { yield 1.8; this.rig.down = true; this.rig.gx = this.calX + 7; this.rig.kite.snapped = false; this.tied = true; },
    *relaunch() {
      yield 1.2;
      SL.say('cal', this.tied ? 'Knotted it back together. It\'ll hold. Probably.' : ['Come on, old thing.', 'Up you go.'][(this.rel = (this.rel || 0) + 1) % 2], { at: () => this.calHead() });
      this.tied = false;
      yield 1; this.rig.launch(6); this.relaunching = false;
    },
    gustLoop(gap0, gap1, amp0, amp1, lead, wave) {
      const self = this;
      return (function* () {
        let i = 0;
        while (self.gusting === wave) {
          yield gap0 + Math.random() * (gap1 - gap0);
          if (self.gusting !== wave || self.quietNow || self.calm) continue;
          if (i++ % 3 === 2) self.wind.add(-(2.6 + Math.random()), 2.4 + Math.random(), lead * SL.assistK());
          else self.wind.add(amp0 + Math.random() * (amp1 - amp0), 2 + Math.random() * 1.5, lead * SL.assistK());
        }
      })();
    },
    draw(c) {
      this.beach.drawBack(c);
      cam.begin(c);
      const f = this.fs || 1, t = SL.time;
      this.cal.face = 1;
      let J, ph = null;
      if (this.mode === 'sit') { J = { hip: [this.calX, 0.18 * f], chest: [this.calX + 0.05 * f, 0.72 * f], head: [this.calX + 0.08 * f, 0.97 * f], hL: [this.calX + 0.35 * f, 0.5 * f], hR: [this.calX + 0.3 * f, 0.6 * f + (this.phone ? 0.25 * f : 0)], fL: [this.calX + 0.6 * f, 0.03], fR: [this.calX + 0.7 * f, 0.15 * f], kneeSgn: 1, elbowSgn: -1, look: 0.3 }; if (this.phone) ph = [this.calX + 0.3 * f, 0.85 * f]; }
      else {
        const a = this.anchor();
        if (this.phone) ph = [this.calX + 0.14 * f, 1.78 * f];
        J = SL.pose.stand(this.cal, this.calX, 0, { lean: I.down ? -0.12 : 0.02, hR: [a[0], a[1]], hL: ph || [a[0] - 0.1 * f, a[1] - 0.05 * f] });
      }
      this.cal.draw(c, J);
      if (ph) { c.fillStyle = '#1a1a22'; c.fillRect(ph[0] - 0.04 * f, ph[1] - 0.08 * f, 0.08 * f, 0.15 * f); A.glow(c, ph[0], ph[1], 0.3 * f, '#bfe0ff', 0.4 + 0.2 * Math.sin(t * 3)); }
      this.rig.draw(c);
      // memories: small paper lanterns of light (quiet ones are pale and only show while you don't press)
      for (const o of this.motes) {
        const r = (o.m.gold ? 0.55 : 0.35) + (o.caught ? 0.1 : 0), al = o.a * o.vis * (o.caught ? 1 : 0.85) * (o.gone ? 0.6 : 1);
        const col = o.m.quiet ? '#bcd2ff' : o.m.gold ? '#ffe08a' : '#ffd9a0';
        A.glow(c, o.x, o.y, r * 4 + (o.flash || 0) * 3, col, 0.35 * al);
        c.save(); c.translate(o.x, o.y); c.rotate(Math.sin(t * 2 + o.ph) * 0.3);
        c.fillStyle = A.rgba(o.m.quiet ? '#e6eeff' : '#fff3dc', al); SL.rr(c, -r * 0.5, -r * 0.35, r, r * 0.7, r * 0.15); c.fill();
        c.strokeStyle = A.rgba(o.m.quiet ? '#7f95c0' : '#c9925a', al * 0.6); c.lineWidth = r * 0.06; c.beginPath(); c.moveTo(-r * 0.3, 0.05 * r); c.lineTo(r * 0.3, 0.05 * r); c.moveTo(-r * 0.3, -0.1 * r); c.lineTo(r * 0.2, -0.1 * r); c.stroke();
        c.restore();
      }
      SL.drawParticles(c);
      cam.end(c);
      // the text of each memory, legible near it
      c.save(); c.font = 'italic 17px ' + SL.FONT; c.textAlign = 'center'; let tk = 0;
      for (const o of this.motes) if (!o.gone && (o.caught || o.a > 0.5) && o.vis > 0.3) {
        const p = cam.toScreen(o.x, o.y - (tk++ % 3) * 18 / cam.ppm), txt = o.m.text.length > 52 ? o.m.text.slice(0, 50) + '…' : o.m.text;
        c.fillStyle = o.m.quiet ? `rgba(200,215,255,${(o.caught ? 0.95 : 0.6) * o.vis})` : `rgba(255,240,215,${o.caught ? 0.95 : 0.55})`; c.fillText(txt, SL.clamp(p[0], 230, W - 230), p[1] - 26);
      }
      c.restore();
      // three slots for what the line holds
      const sy = SL.practicing() ? 100 : 44; // below a try-it panel
      c.save(); for (let i = 0; i < 3; i++) { const x = W / 2 - 40 + i * 40, y = sy; c.strokeStyle = 'rgba(255,230,190,0.5)'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 9, 0, 6.283); c.stroke(); const m = this.kept[i]; if (m) { const col = m.quiet || /^q/.test(m.id) ? '#cfe0ff' : '#ffe6b0'; A.glow(c, x, y, 18, col, 0.6, true); c.fillStyle = col; c.beginPath(); c.arc(x, y, 6, 0, 6.283); c.fill(); } }
      if (this.kept.length) { c.font = 'italic 14px ' + SL.FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(255,236,205,0.8)'; c.fillText(this.kept.map(m => NAME[m.id] || 'a silence').join('  ·  '), W / 2, sy + 28); } // what the line holds, by name
      c.restore();
      this.beach.drawFront(c);
    },
    *wave(n, gaps) {
      this.waveN = n; if (!this.mem) { this.mem = memories(n); this.next = 0; this.spawnT = 2; } // beatFly may have started it
      this.gusting = n; SL.run(this.gustLoop(...gaps, n), this);
      yield () => this.next >= this.mem.length && !this.motes.some(o => !o.gone && (o.caught || o.x < cam.right() - 2));
      this.gusting = 0; this.mem = null;
    },
    *beatFly() {
      this.mode = 'fly'; this.fragile = true; this.noSnap = true; // nothing can snap until the moves are learned
      SL.say('narr', 'Edinburgh, then the Highlands, then everywhere. She hasn\'t said "Kestrel" since the glacier.'); yield 4.4;
      SL.say('narr', 'You found the old kite in the shed. The spool still has her name on it, in crayon.'); yield 4;
      SL.say('cal', 'Just you and me, then.', { at: () => this.calHead() }); yield 2;
      SL.say('cal', 'Let\'s see if I still remember how.', { at: () => this.calHead() }); yield 1.2;
      { const k = this.rig.kite; let top = k.len, low = 99; // a running line flies flatter: judge the climb by height
        yield* SL.practice({ text: 'Hold Space: reel it in. The kite comes in and dips.', nudge: 'Press Space and keep holding it', done: () => { if (!I.down) top = Math.max(top, k.len); return I.down && k.len < top - 2.5; }, max: 40 });
        yield* SL.practice({ text: 'Let go: the line runs out and it climbs.', nudge: 'Take your finger off Space and wait', done: () => { low = Math.min(low, k.alt); return !I.down && k.alt > low + 2; }, max: 45 }); }
      SL.hint('Memories ride the wind. Fly the kite into the ones you want. The line holds three.', 9);
      this.waveN = 1; this.mem = memories(1); this.next = 1;
      yield* this.lanternDrill(this.spawn(this.mem[0]), 'Fly the kite into the lantern: hold to dip it, let go to climb.', 'Hold as it comes: the kite dips down to meet it', 'Missed. Dip it down to meet them, old man.');
      yield* this.wave(1, [6, 9, 3, 5, 3]);
      yield 1;
      SL.say('cal', this.kept.length ? 'Still got you.' : 'All gone by.', { at: () => this.calHead() }); yield 2.4;
    },
    *beatSquall() {
      this.mode = 'fly'; this.fragile = true; this.tsnap = 54; this.rig.kite.maxLen = 34; this.wind.base = 7.2; this.palGoal = 0.85;
      SL.say('narr', 'The sun goes. The wind doesn\'t. Out over the water, the sea goes dark in patches.'); yield 3.6;
      SL.say('cal', 'Easy. Easy. Let it run when it pulls.', { at: () => this.calHead() }); yield 2.4;
      this.noSnap = true; // one gust to learn on before the lanterns come: the line goes red if you hold, but it can't snap yet
      for (let tries = 0; tries < 3; tries++) {
        this.wind.add(6, 2.4, 4.5 * SL.assistK());
        let seen = false, passed = false, heldIn = 0;
        const got = yield* SL.practice({ text: 'A gust is coming (the dark water). Let go: it lifts the kite.', nudge: 'When the water darkens, keep your finger OFF Space',
          done: () => { const on = this.wind.at(0) > this.wind.base + 1.5; if (on) { seen = true; if (I.down) heldIn += SL.dt; } passed = seen && !on; return passed && heldIn < 0.5; },
          fail: () => passed && heldIn >= 0.5, max: 25 });
        if (got) break;
        SL.say('cal', 'See it go red? Hold through one and this old line goes. Let it run.', { at: () => this.calHead() }); yield 3.2;
      }
      this.noSnap = false;
      SL.hint('A squall. The old line snaps if you hold through a gust — and drops what it\'s carrying.', 8);
      const self = this; SL.run((function* () { while (self.palT < self.palGoal) { yield 0; self.palT = Math.min(self.palGoal, self.palT + SL.dt / 40); } })(), this);
      const s0 = this.snaps;
      yield* this.wave(2, [3.4, 5, 5, 7.5, 2.6]);
      SL.flag('ch8held', this.snaps === s0);
      if (this.kept.some(m => m.id === 'laugh')) { SL.say('cal', 'There you are. Laughing at me.', { at: () => this.calHead() }); yield 3; }
      SL.say('narr', this.snaps === s0 ? 'The old line held through all of it.' : this.kept.length >= 3 ? 'Three is all the line would hold. The rest went by.' : 'You held on to what you could. The rest went by.'); yield 3.4;
      this.wind.base = 6.4; this.tsnap = 38;
    },
    *beatCall() {
      this.mode = 'fly'; this.fragile = true; this.tsnap = 38; this.wind.base = 6.4; this.motes = this.motes.filter(o => o.gone); this.rig.kite.maxLen = 34; this.palT = Math.max(this.palT, 0.85);
      if (this.rig.down && !this.relaunching) yield () => !this.rig.down;
      SL.say('narr', 'Dark now. The kite is a pale diamond against the last of the light.'); yield 3.2;
      SL.audio && SL.audio.bell(9); yield 0.5; SL.audio && SL.audio.bell(9); yield 0.8;
      this.phone = true; this.callStart = this.snaps;
      SL.hint('Keep it flying with one hand.', 6);
      this.gusting = 3; SL.run(this.gustLoop(5, 7.5, 3, 5, 3, 3), this);
      const say = (t, s) => { SL.say(t === 'c' ? 'cal' : 'wren', s, t === 'c' ? { at: () => this.calHead() } : {}); if (t === 'w' && Math.random() < 0.5) SL.audio && SL.audio.static(0.6); };
      const QUIET = [
        { w: SL.flag('journal') === 'cal' ? '...I copied Mum\'s ridge pages before you kept the journal. I know them by heart.' : '...I\'ve been reading Mum\'s journal again. The ridge pages. Over and over.', x: 'Dad? Are you... reeling something in? Are you flying my KITE?' },
        { w: '...I\'m scared, Dad. I don\'t tell anyone that. I\'m telling you.', x: '...Never mind. It\'s nothing.', mark: true },
        { w: '...You taught me everything I know on a rope. I want you to see me use it.', x: 'Dad? You there? ...Hello?' },
      ];
      const script = [['w', 'Dad? Can you hear me? The signal\'s rubbish.', 3], ['c', 'I hear you.', 1.8], ['w', 'Where are you? It sounds like a gale.', 2.6], ['c', 'The beach. I found the old kite.', 2.6], ['w', 'MY kite? With my name on the spool?', 2.6], ['q', 0],
        ['w', 'I\'m doing it. Kestrel Ridge. July.', 3], ['c', '...', 1.6], ['q', 1], ['w', 'I want to finish her route. I want to stand where she...', 3.4], ['q', 2], ['w', 'Come with me. Please. I don\'t want to do it with anyone else.', 3]];
      let heard = 0, cut = 0;
      for (const [t, s, d] of script) {
        if (this.snaps > this.callStart && !this.lostOnCall) { this.lostOnCall = true; SL.say('wren', 'What was that? Dad?'); yield 2; SL.say('cal', '...Your kite. The line went.', { at: () => this.calHead() }); yield 2.4; SL.say('wren', 'Oh, Dad.'); yield 1.8; SL.flag('kiteLost', true); this.noRelaunch = true; this.mode = 'sit'; }
        if (t !== 'q') { say(t, s); yield d; continue; }
        // she goes quiet. Static. Anything you reel in now, she hears.
        const q = QUIET[s]; this.quietNow = true; let pressed = 0;
        if (!s) SL.hint('She\'s gone quiet. You can listen — or reel in.', 5);
        SL.say('wren', '...'); SL.audio && SL.audio.static(0.4);
        for (let tt = 0; tt < 4 * SL.assistK(); tt += SL.dt) { yield 0; if (I.down) pressed += SL.dt; if (Math.random() < SL.dt * 1.2) SL.audio && SL.audio.static(0.3); }
        this.quietNow = false;
        if (pressed > 0.5) { cut++; SL.say('wren', q.x); this.adjSoft({ freedom: -1 }, 'you filled the silence'); yield 3.2; }
        else {
          heard++; SL.say('wren', q.w); this.adjSoft({ trust: 2 }, 'you let her talk'); yield 4.2;
          if (q.mark) SL.silenceMark({ c: 'On the phone she went quiet, and I let her. She said she was scared.', w: 'On the phone I went quiet and you didn\'t fill it. You let me be scared.' });
        }
      }
      SL.flag('callHeard', heard);
      const ch = SL.choice({ hold: '"Don\'t go."', release: '"I\'ll come."', at: () => [this.calX + 0.8, 2.6], win: 8, silent: { c: 'She asked me to come. I didn\'t argue. I just said yes.', w: 'You didn\'t even argue. You just said you\'d come.' } });
      yield ch;
      this.gusting = 0;
      if (ch.result === 'hold') {
        SL.flag('ch8', 'plead');
        SL.say('cal', 'Don\'t go. Please. Not that ridge.', { at: () => this.calHead() }); this.adjSoft({ freedom: -3 }, 'you asked her not to'); yield 3;
        if (SL.flag('otherEnd')) { SL.say('wren', 'I\'m going, Dad. On the raft I said I\'d always be on the other end.'); yield 3.6; SL.say('wren', 'Now I need you on mine.'); yield 2.6; }
        else { SL.say('wren', heard >= 2 ? 'I\'m going, Dad. Scared and all. I\'d rather you were on the other end.' : 'I\'m going, Dad. I\'d just rather you were on the other end of the rope.'); yield 4; }
        SL.say('cal', '...Then I\'d better be.', { at: () => this.calHead() }); yield 2.6;
      } else {
        SL.flag('ch8', 'join');
        SL.say('cal', 'I\'ll come. Somebody has to carry the stove.', { at: () => this.calHead() }); this.adjSoft({ freedom: 3, trust: 1 }, 'you said yes'); yield 3;
        SL.say('wren', heard >= 2 ? 'Dad. You let me be scared. Nobody lets me be scared.' : 'You hate carrying the stove.'); yield 3;
      }
      this.phone = false; this.lock = true; this.noRelaunch = true;
      for (let t = 0; t < 4 && !this.rig.down; t += SL.dt) { this.rig.kite.len = Math.max(4, this.rig.kite.len - SL.dt * 5); yield 0; }
    },
    *beatTide() {
      SL.fade(1, 1); yield 1.1;
      this.mode = 'sit'; this.rig.down = true; this.rig.gx = this.calX + 4; this.motes = []; this.lock = true; this.noRelaunch = true; this.palT = 1;
      cam.set(this.calX + 1.5, 1.6, 70);
      SL.fade(0, 1.2); yield 1.4;
      SL.say('narr', 'After she hangs up, you sit until the tide comes in over your boots.'); yield 4;
      const kept = this.kept;
      if (kept.length) { SL.say('narr', 'In your pocket, the spool. On it, wound tight: ' + kept.map(m => NAME[m.id] || 'a thing you never said').join(', ') + '.'); yield 4.4; }
      SL.say('cal', SL.flag('ch8') === 'join' ? 'July, then.' : 'July.', { at: () => this.calHead() }); yield 2.4;
      SL.knot(SL.state, 8, kept.length >= 3 ? 'warm' : 'held', kept.length >= 3 ? 'Bowline on a bight — three memories kept' : 'Bowline — the line held what it could');
    },
    logbook() {
      const kept = SL.flag('kept') || [], F = SL.state.flags;
      const names = kept.map(id => NAME[id] || 'a silence');
      return {
        lines: [
          names.length ? 'The line held ' + ['nothing', 'one', 'two', 'three'][names.length] + ': ' + names.join(', ') + '.' : 'Let every one of them go by.',
          this.snaps ? 'The old line snapped ' + (this.snaps === 1 ? 'once' : this.snaps + ' times') + '. Lost what was on it.' : 'The old line held all night. So did I.',
          F.ch8 === 'plead' ? 'Told her not to go. She\'s going. So am I.' : 'Said I\'d come. I\'m carrying the stove.',
        ],
        remember: 'Kestrel Ridge. July.',
      };
    },
    adjSoft(d, text) { SL.adj(d, text, () => this.calHead()); },
    beats: [
      function* () { yield* this.beatFly(); },
      function* () { yield* this.beatSquall(); },
      function* () { yield* this.beatCall(); },
      function* () { yield* this.beatTide(); },
    ],
    dbg() { const k = this.rig.kite; return `mode ${this.mode} len ${k.len.toFixed(1)} T ${k.T.toFixed(1)} kx ${k.x.toFixed(1)} ky ${k.y.toFixed(1)} motes ${this.motes.length} kept ${this.kept.length} snaps ${this.snaps} w ${this.wind.at(0).toFixed(1)}`; },
  });
})();
