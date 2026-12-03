// ch5.js — "Tug": Wren (15) found Isa's climbing things. The argument, staged as a tug-of-war on Isa's old rope.
// HOLD = pull back (keep her). RELEASE = give her rope. Both pulling frays the rope. Her quiet moments only speak if you're not pulling.
(function () {
  const SL = window.SL, A = SL.art, I = SL.input, cam = SL.cam;
  const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
  const word = n => NUM[n] || String(n);

  // The argument. pull: her strength (0..1). quiet: she goes slack — listen or take ground.
  function script() {
    const n = SL.flag('heldBack') || 0, sil = SL.silences(1, 4)[0], F = SL.state.flags;
    // she names the moments, not just the number
    const it = [F.gaveSpool === false && 'The kite.', F.oneMore === false && '"Not today."', F.raftAlone === false && 'The raft.', F.promise && '"Not too high."'].filter(Boolean).slice(0, 3).join(' ');
    const counted = n >= 1 ? `You held me back ${word(n)} time${n > 1 ? 's' : ''}. I counted. ${it || (n >= 3 ? 'Little ones. They add up.' : 'I remember all of them.')}`
      : 'You know what\'s weird? You never held me back. Not once. So why now?';
    return [
      { k: 'pull', p: 0.65, dur: 3.4, w: 'I found Mum\'s things. In the attic.', P: 'Those aren\'t yours to go through.', G: '...I wondered when you would.' },
      { k: 'pull', p: 0.85, dur: 3.8, w: 'The club\'s going to Chamonix in July. I want to go.', P: 'No.', G: 'Tell me about it, then.' },
      { k: 'quiet', dur: 4.6, w: '...', sub: 'She has been re-stitching Isa\'s old harness strap. Badly. With dental floss.', flag: 'sawHarness', P: 'Put it back in the box, Wren.', Pw: '...Fine. You win. You always win.' },
      { k: 'pull', p: 0.9, dur: 3.8, w: 'Every climb I\'ve ever done, you were on the other end.', P: 'That\'s what the rope is for.', G: '...Is that what it feels like?' },
      { k: 'pull', p: 1.0, dur: 4.2, w: counted, P: 'I was keeping you alive.', G: '...I didn\'t know you were counting.' },
      // the silence ledger: the times he said nothing come back in her mouth
      sil ? (sil.gap ? { k: 'pull', p: 0.95, dur: 4.2, w: sil.w + ' You do that.', P: 'I didn\'t know what to say.', G: '...I\'m listening now.' }
        : { k: 'pull', p: 0.95, dur: 4.2, w: sil.w + ' Where did that dad go?', P: 'He got scared.', G: '...He\'s still here.' })
        : { k: 'pull', p: 0.95, dur: 4.2, w: 'You always have an answer. Every single time. You\'ve never once just... let me.', P: 'Because I\'m your father.', G: '...Maybe I should say less.' },
      { k: 'quiet', dur: 5, w: 'Kestrel. She climbed it with you. Before me.', sub: 'Isa\'s guidebook is in Wren\'s school bag. One route is circled in pencil: Kestrel Ridge.', flag: 'sawMap', P: 'And look how that ended.', Pw: '...Don\'t. Don\'t you dare.' },
      { k: 'pull', p: 1.0, dur: 4.4, w: 'If you say no, I\'ll go when I\'m eighteen. Without you.', P: 'Then you\'ll go at eighteen.', G: '...I know you will.' },
      { k: 'quiet', dur: 5.5, w: 'Dad. Say something.', sub: 'She is holding the rope the way you taught her. Brake hand low.', last: true },
    ];
  }

  SL.defChapter(5, {
    title: 'Tug', sub: 'Wren is fifteen. A kitchen, late.',
    music: { root: 57, prog: [[0, 3, 7, 10], [-4, 0, 3, 7], [-2, 2, 5, 9], [-5, -1, 2, 7]], bpm: 54, density: 0.16, vol: 0.8 },
    recap: ['Wren is fifteen. She found Isa\'s things.', 'The argument.', 'After the argument. Isa\'s rope on the floor, ragged end up.'],
    setup(beat) {
      this.cal = A.Person(A.STYLE.cal, { s: 1, face: 1 });
      this.wren = A.Person(Object.assign({}, A.STYLE.wren, { coat: '#3f6d8c', coat2: '#2c4f68' }), { s: 0.96, kid: 0.1, face: -1 });
      this.wren.st.hairLen = 5;
      this.rope = new SL.Rope(26); this.tailC = new SL.Rope(10); this.tailW = new SL.Rope(10);
      this.m = 0; this.mv = 0; this.fray = 0; this.Fc = 0; this.Fw = 0; this.her = 0; this.stage = 0; this.taut = 0;
      this.lc = 0; this.lw = 0; this.cxo = 0; this.wxo = 0; this.snapped = false; this.cut = null; this.mode = beat === 0 ? 'talk' : beat === 1 ? 'tug' : 'after';
      this.fib = []; this.frayN = 0;
      cam.set(0.4, 1.35, 112);
      if (SL.audio) { SL.audio.wind(0.05, 0.1); SL.audio.sea(0); SL.audio.water(0); }
    },
    ropeY: 1.02,
    hands() { // positions of the four hands on the rope
      const X = this.m * 1.25, cx = X - 1.9 + this.cxo, wx = X + 1.9 + this.wxo;
      return { X, cx, wx, c1: [cx + 0.58 + this.lc * 0.3, this.ropeY - this.lcr() * 0.15], c2: [cx + 0.3 + this.lc * 0.35, this.ropeY - 0.05 - this.lcr() * 0.15], w1: [wx - 0.55 + this.lw * 0.3, this.ropeY - this.lwr() * 0.15], w2: [wx - 0.28 + this.lw * 0.35, this.ropeY - 0.05 - this.lwr() * 0.15] };
    },
    lcr() { return Math.max(0, -this.lc) * 1.2; }, lwr() { return Math.max(0, this.lw) * 1.2; },
    calHead() { const h = this.hands(); return this.mode === 'tug' ? [h.cx - 0.1, 2.0] : [this.calX || -0.8, 2.0]; },
    wrenHead() { const h = this.hands(); return this.mode === 'tug' ? [h.wx + 0.1, 1.95] : [this.wrenX || 1.6, this.wrenSit ? 1.55 : 1.95]; },
    update(dt) {
      const hold = I.down && !this.lock;
      if (this.mode === 'tug' && !this.snapped) {
        // Cal's pull ramps (arms take a moment to load); her pull follows the script
        this.Fc = SL.damp(this.Fc, hold ? 0.8 : 0, hold ? 7 : 10, dt);
        this.Fw = SL.damp(this.Fw, this.her, 6, dt);
        const net = this.Fw - this.Fc;
        this.mv += (net * 0.65 - this.mv * 2.6) * dt; this.m = SL.clamp(this.m + this.mv * dt, -1, 1);
        if (Math.abs(this.m) >= 1) this.mv = 0;
        this.taut = SL.clamp(Math.max(this.Fc, this.Fw) * 1.3, 0, 1);
        const both = Math.min(this.Fc, this.Fw);
        if (both > 0.25) {
          const was = this.fray;
          this.fray += both * both * dt * 0.11 / SL.assistK();
          if (Math.floor(was * 6) !== Math.floor(this.fray * 6)) this.popFibres();
          if (this.fray >= 1 && !this.drill) this.snap();
        }
        // his own pull creaks in his fists even when she goes slack: taking the quiet is audible
        SL.audio && (SL.audio.creak(Math.max(both * 0.9, this.Fc * 0.45) + this.fray * 0.2), SL.audio.heart(70 + both * 40 + this.fray * 30));
        // lean: back when pulling, dragged forward when losing
        this.lc = SL.damp(this.lc, this.Fc > 0.1 ? -(0.1 + 0.5 * this.Fc) : this.Fw * 0.22, 6, dt);
        this.lw = SL.damp(this.lw, this.Fw > 0.1 ? (0.1 + 0.5 * this.Fw) : -this.Fc * 0.22, 6, dt);
        this.pullAcc && (this.pullAcc.t += dt, this.pullAcc.c += this.Fc * dt);
      } else if (SL.audio) { SL.audio.creak(0); SL.audio.heart(0); }
      if (this.after) this.after(dt);
      // rope sim
      const h = this.hands();
      if (!this.snapped) {
        const d = Math.hypot(h.w1[0] - h.c1[0], h.w1[1] - h.c1[1]);
        this.rope.step(dt, h.c1[0], h.c1[1], h.w1[0], h.w1[1], d * (0.99 + 0.17 * (1 - this.taut)), { floor: () => 0.025, damping: 0.97, iters: 24 });
        const r = this.rope, k = this.taut * 0.9, n = r.n; // pulled tight: straighten toward the chord
        for (let i = 1; i < n - 1; i++) { const u = i / (n - 1); r.y[i] = SL.lerp(r.y[i], SL.lerp(h.c1[1], h.w1[1], u), k); }
      } else {
        this.cut[0].step(dt, h.c1[0], h.c1[1], 0, 0, this.cut[0].L, { freeEnd: true, floor: () => 0.025, damping: 0.97 });
        this.cut[1].step(dt, h.w1[0], h.w1[1], 0, 0, this.cut[1].L, { freeEnd: true, floor: () => 0.025, damping: 0.97 });
      }
      this.tailC.step(dt, h.c2[0], h.c2[1], h.cx - 0.8, 0.03, 1.6, { floor: () => 0.025, damping: 0.96 });
      this.tailW.step(dt, h.w2[0], h.w2[1], h.wx + 0.8, 0.03, 1.6, { floor: () => 0.025, damping: 0.96 });
      for (const f of this.fib) f.a = Math.min(1, f.a + dt * 3);
      const tx = this.mode === 'tug' ? h.X * 0.6 + 0.1 : 0.6;
      cam.target(tx, 1.35, this.mode === 'tug' ? 118 - this.Fc * 6 : 112);
    },
    popFibres() {
      const r = this.rope, i = r.n >> 1;
      for (let k = 0; k < 3; k++) this.fib.push({ o: (Math.random() - 0.5) * 0.3, ang: (Math.random() - 0.5) * 2.4, len: 0.05 + Math.random() * 0.08, a: 0 });
      for (let k = 0; k < 8; k++) SL.emit({ x: r.x[i], y: r.y[i], vx: (Math.random() - 0.5) * 1.2, vy: Math.random() * 1.2, g: 2, drag: 1.5, life: 1.2, size: 0.012, color: '#e8dcc0', a: 0.9 });
      SL.audio && SL.audio.chalk(); cam.shake(0.12);
      this.frayN++;
      if (this.frayN === 1) SL.hint('Both pulling frays the rope.', 4);
      if (this.frayN === 4) SL.say('narr', 'The rope is old. It has parted once already.');
    },
    snap() {
      this.snapped = true; this.her = 0;
      const r = this.rope, i = r.n >> 1;
      const mk = (from, to) => { const q = new SL.Rope(13); for (let k = 0; k < 13; k++) { const j = from + (to - from) * k / 12 | 0; q.x[k] = q.px[k] = r.x[j]; q.y[k] = q.py[k] = r.y[j]; } q.init = true; q.L = 1.3; return q; };
      this.cut = [mk(0, i), mk(r.n - 1, i + 1)];
      // recoil: both fly back
      this.cut[0].px[12] = r.x[i] + 0.5; this.cut[1].px[12] = r.x[i] - 0.5;
      SL.audio && (SL.audio.snap(), SL.audio.thump(1));
      cam.shake(0.7); SL.hitstop(0.12); SL.slowmo(0.35, 0.6);
      for (let k = 0; k < 40; k++) SL.emit({ x: r.x[i], y: r.y[i], vx: (Math.random() - 0.5) * 5, vy: Math.random() * 3, g: 3, drag: 1, life: 1.5, size: 0.015, color: '#efe3c6', a: 1, type: 'streak' });
      SL.run(this.fallBack(), this);
    },
    *fallBack() { // both stumble back onto the floor
      for (let t = 0; t < 0.5; t += SL.dt) { this.cxo -= SL.dt * 2.6 * (1 - t * 1.8); this.wxo += SL.dt * 2.6 * (1 - t * 1.8); this.lc = SL.damp(this.lc, -0.9, 10, SL.dt); this.lw = SL.damp(this.lw, 0.9, 10, SL.dt); yield 0; }
      this.fallen = true; SL.audio && (SL.audio.thump(0.8), SL.audio.step(1.5));
      this.Fc = this.Fw = 0;
    },

    // ---------- drawing ----------
    draw(c) {
      const t = SL.time, W = SL.W, H = SL.H;
      c.fillStyle = '#141018'; c.fillRect(0, 0, W, H);
      cam.begin(c);
      this.drawRoom(c, t);
      cam.end(c);
      // stage: the kitchen goes dark; two pools of light remain
      if (this.stage > 0.01) {
        c.fillStyle = `rgba(6,5,10,${0.88 * this.stage})`; c.fillRect(0, 0, W, H);
        cam.begin(c);
        const h = this.hands();
        c.save(); c.scale(1, 0.28);
        A.glow(c, h.cx, 0.1 / 0.28, 1.6, '#f0c37a', 0.42 * this.stage);
        A.glow(c, h.wx, 0.1 / 0.28, 1.6, '#ff8a76', 0.42 * this.stage);
        c.restore();
        // light cones from above
        c.save(); c.globalCompositeOperation = 'lighter';
        for (const [x, col] of [[h.cx, '#f0c37a'], [h.wx, '#ff8a76']]) {
          const g = c.createLinearGradient(0, 4.5, 0, 0); g.addColorStop(0, A.rgba(col, 0)); g.addColorStop(1, A.rgba(col, 0.1 * this.stage));
          c.fillStyle = g; c.beginPath(); c.moveTo(x - 0.25, 4.6); c.lineTo(x + 0.25, 4.6); c.lineTo(x + 1.1, 0); c.lineTo(x - 1.1, 0); c.fill();
        }
        c.restore();
        cam.end(c);
      }
      cam.begin(c);
      this.drawPeople(c, t);
      SL.drawParticles(c);
      cam.end(c);
      A.vignette(c, 0.6); A.grain(c, 0.07);
    },
    drawRoom(c, t) {
      // back wall
      c.fillStyle = '#3b2f33'; c.fillRect(-8, 0, 16, 3.4);
      c.fillStyle = '#463a3c'; for (let x = -8; x < 8; x += 0.5) c.fillRect(x, 0.95, 0.02, 2.45);
      c.fillStyle = '#2b2125'; c.fillRect(-8, 0.9, 16, 0.07);
      // window with night & rain
      const wx0 = -4.2, wy0 = 1.15;
      const g = c.createLinearGradient(0, wy0, 0, wy0 + 1.4); g.addColorStop(0, '#1a2440'); g.addColorStop(1, '#2d3a5e');
      c.fillStyle = g; c.fillRect(wx0, wy0, 1.5, 1.4);
      c.fillStyle = '#e8e4d0'; c.beginPath(); c.arc(wx0 + 1.1, wy0 + 1.1, 0.12, 0, 6.283); c.fill();
      A.glow(c, wx0 + 1.1, wy0 + 1.1, 0.5, '#c8d4ff', 0.25);
      c.strokeStyle = 'rgba(190,210,255,0.35)'; c.lineWidth = 0.012;
      for (let i = 0; i < 14; i++) { const x = wx0 + ((i * 0.37 + t * 0.07) % 1.5), y = wy0 + 1.4 - ((i * 0.53 + t * 1.9) % 1.4); c.beginPath(); c.moveTo(x, y); c.lineTo(x - 0.02, y - 0.12); c.stroke(); }
      c.strokeStyle = '#5a4a44'; c.lineWidth = 0.08; c.strokeRect(wx0, wy0, 1.5, 1.4); c.beginPath(); c.moveTo(wx0 + 0.75, wy0); c.lineTo(wx0 + 0.75, wy0 + 1.4); c.moveTo(wx0, wy0 + 0.7); c.lineTo(wx0 + 1.5, wy0 + 0.7); c.stroke();
      // counter + cupboards on the left
      c.fillStyle = '#5a4438'; c.fillRect(-6.5, 0, 2.0, 0.9); c.fillStyle = '#6e5546'; c.fillRect(-6.6, 0.88, 2.2, 0.06);
      c.fillStyle = '#4b3a32'; c.fillRect(-6.4, 2.3, 1.8, 0.8);
      // shelf with jars
      c.fillStyle = '#5a4438'; c.fillRect(-1.6, 2.35, 2.2, 0.05);
      const jars = ['#a8c0b0', '#d9b77a', '#b6a6c9', '#c9897a'];
      for (let i = 0; i < 5; i++) { c.fillStyle = A.rgba(jars[i % 4], 0.8); SL.rr(c, -1.5 + i * 0.42, 2.4, 0.22, 0.26 + (i % 2) * 0.06, 0.04); c.fill(); }
      // photo frame (Isa) — a pale square on the wall
      c.fillStyle = '#6b5a4e'; c.fillRect(1.4, 1.75, 0.5, 0.62); c.fillStyle = '#d9cdb0'; c.fillRect(1.45, 1.8, 0.4, 0.52);
      c.fillStyle = '#c9b47a'; c.beginPath(); c.arc(1.65, 2.12, 0.08, 0, 6.283); c.fill(); c.fillRect(1.58, 1.82, 0.14, 0.2);
      c.fillStyle = '#8fa3b8'; c.beginPath(); c.moveTo(1.45, 1.8); c.lineTo(1.58, 1.95); c.lineTo(1.7, 1.86); c.lineTo(1.85, 2.0); c.lineTo(1.85, 1.8); c.fill();
      // door on the right
      c.fillStyle = '#2a2024'; c.fillRect(4.6, 0, 0.95, 2.1);
      c.fillStyle = this.doorOpen ? '#e8c98a' : '#54423a'; c.fillRect(4.66, 0, 0.83, 2.04);
      if (!this.doorOpen) { c.fillStyle = '#c9a05a'; c.beginPath(); c.arc(4.78, 1.0, 0.04, 0, 6.283); c.fill(); }
      // table + Isa's box
      c.fillStyle = '#6e4f3a'; c.fillRect(2.4, 0.72, 1.8, 0.07); c.fillRect(2.5, 0, 0.06, 0.72); c.fillRect(4.05, 0, 0.06, 0.72);
      if (this.boxOn !== false) {
        c.fillStyle = '#9b7b52'; c.fillRect(3.2, 0.79, 0.7, 0.4); c.fillStyle = '#b8955f'; c.fillRect(3.15, 1.17, 0.8, 0.05);
        c.fillStyle = '#d0b98a'; c.font = '0.09px Georgia'; c.save(); c.scale(1, -1); c.fillText('ISA', 3.42, -0.95); c.restore();
        // harness loops spilling out
        c.strokeStyle = '#c4493f'; c.lineWidth = 0.035; c.beginPath(); c.ellipse(3.0, 0.86, 0.18, 0.07, 0.2, 0, 6.283); c.stroke();
      }
      // floor (planks)
      const fg = c.createLinearGradient(0, 0, 0, -2); fg.addColorStop(0, '#5b4334'); fg.addColorStop(1, '#2e221c');
      c.fillStyle = fg; c.fillRect(-8, -2.5, 16, 2.5);
      c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 0.015;
      for (let y = -0.2; y > -2.5; y -= 0.28) { c.beginPath(); c.moveTo(-8, y); c.lineTo(8, y); c.stroke(); }
      // pendant lamp + warm pool
      const sw = Math.sin(t * 0.7) * 0.03;
      c.strokeStyle = '#1b1416'; c.lineWidth = 0.02; c.beginPath(); c.moveTo(0.4, 3.4); c.lineTo(0.4 + sw, 2.75); c.stroke();
      c.fillStyle = '#2f2a28'; c.beginPath(); c.moveTo(0.22 + sw, 2.55); c.lineTo(0.58 + sw, 2.55); c.lineTo(0.46 + sw, 2.78); c.lineTo(0.34 + sw, 2.78); c.fill();
      A.glow(c, 0.4 + sw, 2.5, 0.35, '#fff1c8', 0.9);
      c.save(); c.globalCompositeOperation = 'lighter';
      const lg = c.createRadialGradient(0.4, 2.5, 0.1, 0.4, 1.0, 3.4); lg.addColorStop(0, 'rgba(255,214,150,0.26)'); lg.addColorStop(1, 'rgba(255,214,150,0)');
      c.fillStyle = lg; c.beginPath(); c.moveTo(0.25 + sw, 2.55); c.lineTo(0.55 + sw, 2.55); c.lineTo(3.4, -0.3); c.lineTo(-2.6, -0.3); c.fill();
      c.restore();
      // chalk lines on the floor (the tug marks)
      if (this.mode === 'tug') {
        const a = 0.25 + 0.5 * this.stage;
        const cl = 0.3 * 1.25; // at the m = ±0.3 where the outcome actually flips: an honest win zone
        c.strokeStyle = `rgba(240,195,122,${a})`; c.lineWidth = 0.035; c.beginPath(); c.moveTo(-cl, 0.02); c.lineTo(-cl - 0.12, -0.5); c.stroke();
        c.strokeStyle = `rgba(255,138,118,${a})`; c.beginPath(); c.moveTo(cl, 0.02); c.lineTo(cl + 0.12, -0.5); c.stroke();
        c.strokeStyle = `rgba(255,255,255,${a * 0.4})`; c.setLineDash([0.06, 0.06]); c.beginPath(); c.moveTo(0, 0.02); c.lineTo(0, -0.5); c.stroke(); c.setLineDash([]);
      }
    },
    drawPeople(c, t) {
      const h = this.hands();
      if (this.mode === 'tug') {
        // tails behind each of them
        A.rope(c, this.tailC, 0.045, '#8a7a5c', '#c9b98e', 0);
        A.rope(c, this.tailW, 0.045, '#8a7a5c', '#c9b98e', 0);
        // Cal
        this.cal.face = 1;
        const cc = this.fallen ? 0.55 : 0.12 + Math.max(0, -this.lc) * 0.35;
        let J = SL.pose.stand(this.cal, h.cx, 0, { lean: this.fallen ? -0.5 : this.lc, crouch: cc, hR: h.c1, hL: h.c2, fR: [h.cx + 0.35, 0], fL: [h.cx - 0.25, 0] });
        if (this.fallen) J = this.sitPose(this.cal, h.cx - 0.2, 1);
        this.cal.draw(c, J);
        // Wren
        this.wren.face = -1; this.wren.wind = -this.lw * 4;
        const wc = this.fallen ? 0.55 : 0.12 + Math.max(0, this.lw) * 0.35;
        J = SL.pose.stand(this.wren, h.wx, 0, { lean: this.fallen ? 0.5 : this.lw, crouch: wc, nod: this.quiet ? 0.45 : 0, hR: h.w2, hL: h.w1, fR: [h.wx + 0.25, 0], fL: [h.wx - 0.32, 0] });
        if (this.fallen) J = this.sitPose(this.wren, h.wx + 0.2, -1);
        if (this.wrenGone) { this.wren.alpha = Math.max(0, this.wren.alpha - SL.rdt * 0.6); }
        this.wren.draw(c, J);
        // the rope
        const fr = this.fray, col = A.mix('#8a7a5c', '#d8cba8', fr * 0.6);
        if (!this.snapped) {
          A.rope(c, this.rope, 0.05 - fr * 0.012, col, '#c9b98e', this.m * 2);
          const i = this.rope.n >> 1, rx = this.rope.x[i], ry = this.rope.y[i];
          // fibres sticking out where it's wearing through
          c.strokeStyle = '#efe3c6'; c.lineWidth = 0.008;
          for (const f of this.fib) { c.globalAlpha = f.a; c.beginPath(); c.moveTo(rx + f.o, ry); c.lineTo(rx + f.o + Math.sin(f.ang) * f.len, ry + Math.cos(f.ang) * f.len); c.stroke(); }
          c.globalAlpha = 1;
          // centre ribbon
          const fl = Math.sin(t * 7 + this.m * 9) * 0.04 + this.mv * 0.05;
          c.fillStyle = '#e04444'; c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx - 0.09 + fl, ry - 0.34); c.lineTo(rx + 0.04 + fl, ry - 0.3); c.closePath(); c.fill();
          c.fillStyle = '#b83030'; c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx + 0.12 + fl, ry - 0.27); c.lineTo(rx + 0.2 + fl, ry - 0.2); c.closePath(); c.fill();
          c.fillStyle = '#e04444'; c.beginPath(); c.arc(rx, ry, 0.045, 0, 6.283); c.fill();
          if (this.taut > 0.6 && fr > 0.3) A.glow(c, rx, ry, 0.25 + fr * 0.2, '#ffcf8a', 0.25 * fr);
        } else for (const q of this.cut) A.rope(c, q, 0.04, col, '#c9b98e', 0);
      } else {
        // talk / after: people placed by the beat
        if (this.drawScene) this.drawScene(c, t);
      }
    },
    sitPose(p, x, f) { // sitting on the floor after a fall, leaning back on one hand
      const s = p.s;
      return { hip: [x, 0.14 * s], chest: [x - f * 0.2 * s, 0.62 * s], head: [x - f * 0.25 * s, 0.86 * s], hL: [x - f * 0.45 * s, 0.03], hR: [x + f * 0.15 * s, 0.4 * s], fL: [x + f * 0.75 * s, 0.03], fR: [x + f * 0.6 * s, 0.18 * s], kneeSgn: f, elbowSgn: -f };
    },
    adjSoft(d, text) { SL.adj(d, text, () => this.wrenHead()); },
    stub() { const q = new SL.Rope(2); q.L = 0.01; return q; },
    rev(r) { const q = new SL.Rope(r.n); for (let k = 0; k < r.n; k++) { const j = r.n - 1 - k; q.x[k] = r.x[j]; q.y[k] = r.y[j]; q.px[k] = r.px[j]; q.py[k] = r.py[j]; } q.init = true; return q; },

    // ---------- beats ----------
    *beatTalk() {
      this.mode = 'talk'; this.calX = 5.0; this.wrenX = 3.0; this.wrenSit = true;
      this.drawScene = (c, t) => {
        this.wren.face = -1; this.cal.face = this.calWalk ? -1 : 1;
        // Wren at the table with the rope in her lap
        const wx = this.wrenX, bob = Math.sin(t * 1.4) * 0.01;
        c.fillStyle = '#4b3328'; c.fillRect(wx - 0.25, 0.45, 0.45, 0.05); c.fillRect(wx + 0.12, 0, 0.04, 0.95); c.fillRect(wx - 0.22, 0, 0.04, 0.45);
        if (this.wrenSit) this.wren.draw(c, { hip: [wx, 0.55], chest: [wx - 0.05 + bob, 1.08], head: [wx - 0.1, 1.33], hL: [wx - 0.4, 0.85], hR: [wx - 0.35, 0.8], fL: [wx - 0.45, 0.03], fR: [wx - 0.35, 0.03], kneeSgn: -1, elbowSgn: 1, look: 0.6 });
        else this.wren.draw(c, SL.pose.stand(this.wren, wx, 0, { hR: [wx - 0.5, 1.0], hL: [wx - 0.3, 0.95] }));
        // coil in her lap
        c.strokeStyle = '#8a7a5c'; c.lineWidth = 0.04; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(wx - 0.35, this.wrenSit ? 0.78 : 0.9, 0.16 - i * 0.03, 0.08, 0.2, 0, 6.283); c.stroke(); }
        this.cal.draw(c, SL.pose.stand(this.cal, this.calX, 0, { walk: this.calWalk || 0, walkAmp: this.calWalk ? 1 : 0, lean: 0.03 }));
      };
      SL.fade(0, 1.6);
      this.doorOpen = true; yield 1.2;
      // Cal comes in from the door
      for (let t = 0; t < 2.2; t += SL.dt) { this.calX = SL.lerp(5.0, 1.2, SL.ease.inOutSine(t / 2.2)); this.calWalk = t * 9; if (Math.random() < SL.dt * 3) SL.audio && SL.audio.step(0.6); yield 0; }
      this.calWalk = 0; this.doorOpen = false; SL.audio && SL.audio.thump(0.2);
      SL.say('cal', 'You\'re up late.', { at: () => [this.calX, 2.0] }); yield 2.2;
      SL.say('wren', 'So are you.', { at: () => [this.wrenX, 1.6] }); yield 2;
      SL.say('cal', 'What\'s that?', { at: () => [this.calX, 2.0] }); yield 1.8;
      SL.say('wren', 'You know what it is.', { at: () => [this.wrenX, 1.6] }); yield 2.4;
      SL.say('narr', 'Isa\'s rope. Faded orange. She coiled it the morning she left. You coiled it the night you came home.'); yield 4.6;
      SL.say('wren', 'One end\'s all ragged. Like something sawed through it.', { at: () => [this.wrenX, 1.6] }); yield 2.8;
      SL.say('narr', 'Twelve years, and you have never looked at that end.'); yield 3.2;
      this.wrenSit = false; SL.audio && SL.audio.step(0.8);
      SL.say('wren', 'Don\'t go to bed. Not this time.', { at: () => [this.wrenX, 1.95] }); yield 2.4;
      SL.say('narr', 'She holds out the ragged end.');
      let pressed = false; // a fresh tap (so nobody walks into the tug already pulling); after 15 s she puts it in your hand
      yield () => !I.down;
      yield* SL.practice({ text: 'Tap Space: take the rope from her.', nudge: 'Press Space once, then let go', done: () => (pressed = pressed || I.pressed) && !I.down, max: 15 });
      yield () => !I.down;
      SL.say('narr', 'You take it.'); yield 1.2;
      SL.fade(1, 1); yield 1.1;
    },
    *beatTug() {
      this.mode = 'tug'; this.drawScene = null; this.stage = 0;
      this.her = 0; this.m = 0; this.mv = 0;
      const h0 = this.hands(); this.rope.reset(h0.c1[0], h0.c1[1], h0.w1[0], h0.w1[1]);
      SL.fade(0, 1.2);
      for (let t = 0; t < 1.6; t += SL.dt) { this.stage = SL.ease.inOutSine(t / 1.6); SL.audio && SL.audio.musicLevel(1 - this.stage * 0.6); yield 0; }
      this.stage = 1;
      // feel the rope before the argument starts: nothing she says yet counts, and it can't part
      this.drill = true;
      SL.say('narr', 'Isa\'s rope between you. She takes up the slack.'); this.her = 0.15; yield 2;
      yield* SL.practice({ text: 'Hold Space: pull back. The red ribbon comes to you.', nudge: 'Press Space and keep holding it', done: () => I.down && this.mv < -0.06, need: 0.8, max: 25 });
      for (let k = 0; k < 2; k++) { SL.audio && SL.audio.thump(0.4 + k * 0.3); this.lw = 0.25; yield 0.35; } // her tell before a pull
      this.her = 0.55;
      yield* SL.practice({ text: 'Let go: give her rope. The ribbon slides to her.', nudge: 'Take your finger off Space', done: () => !I.down && this.mv > 0.06, need: 0.8, max: 25 });
      this.her = 0.1; this.quiet = true; SL.audio && SL.audio.musicLevel(0.15);
      for (let k = 0; k < 3; k++) {
        let pulled = 0;
        SL.say('wren', '...', { at: () => this.wrenHead() });
        const got = yield* SL.practice({ text: 'She goes quiet. Let go and wait: she may say something.', nudge: 'Keep your finger off Space and wait', need: 1.8, max: 20,
          done: () => !I.down && this.Fc < 0.2, fail: () => (pulled += this.Fc * SL.dt) > 0.8 });
        if (got) { SL.say('narr', 'She turns the ragged end over in her hands. Then she looks up.'); yield 3; break; }
        SL.say('narr', 'You pulled. Whatever it was, she keeps it.'); yield 2.6;
      }
      // back to the middle, clean rope: the practice doesn't tip the argument or wear the rope
      this.lock = true; this.quiet = false; this.her = 0; SL.audio && SL.audio.musicLevel(0.4);
      for (let t = 0; t < 1; t += SL.dt) { this.m = SL.damp(this.m, 0, 5, SL.dt); this.mv = 0; yield 0; }
      this.m = 0; this.fray = 0; this.fib = []; this.frayN = 0; this.lock = false; this.drill = false;
      SL.hint('HOLD: pull back.   Let go: give her rope.   Quiet: listen.', 7);
      const EX = script();
      this.listened = 0; this.took = 0; this.gave = 0; this.fought = 0;
      for (const e of EX) {
        if (this.snapped) break;
        if (e.k === 'pull') {
          // telegraph: she wraps the rope, a drum, then the yank
          this.quiet = false; this.her = 0.15;
          SL.say('wren', e.w, { at: () => this.wrenHead() });
          for (let k = 0; k < 2; k++) { SL.audio && SL.audio.thump(0.4 + k * 0.3); this.lw = 0.25; yield 0.35; }
          this.pullAcc = { t: 0, c: 0 };
          this.her = e.p; SL.audio && SL.audio.whoosh(0.6); cam.shake(0.1 + e.p * 0.15);
          const t0 = SL.time;
          yield () => SL.time - t0 >= e.dur || this.snapped;
          this.her = 0.12;
          if (this.snapped) break;
          const avg = this.pullAcc.c / Math.max(0.1, this.pullAcc.t); this.pullAcc = null;
          if (avg > 0.4) { this.fought++; SL.say('cal', e.P, { at: () => this.calHead() }); this.adjSoft({ freedom: -2 }, 'you pulled back'); }
          else { this.gave++; SL.say('cal', e.G, { at: () => this.calHead() }); this.adjSoft({ freedom: 2 }, 'you gave her rope'); }
          yield 2.6;
        } else {
          // quiet: she lets the rope go slack. Listening costs ground; taking ground costs the moment.
          this.quiet = true; this.her = 0.1;
          SL.say('wren', e.w, { at: () => this.wrenHead() });
          SL.audio && SL.audio.musicLevel(0.15);
          this.pullAcc = { t: 0, c: 0 };
          let shown = false; const t0 = SL.time;
          yield () => {
            if (!shown && SL.time - t0 > 1.6 && this.pullAcc.c / Math.max(0.1, this.pullAcc.t) < 0.2) { shown = true; SL.say('narr', e.sub); }
            return SL.time - t0 >= e.dur || this.snapped;
          };
          const avg = this.pullAcc.c / Math.max(0.1, this.pullAcc.t); this.pullAcc = null;
          SL.audio && SL.audio.musicLevel(0.4);
          if (e.last) {
            this.lastPull = avg;
            if (avg < 0.2) SL.silenceMark({ c: 'She said "Say something." I didn\'t. I let the rope go quiet.', w: 'In the kitchen I said "Say something." You just held the rope.', gap: true });
            break;
          }
          if (avg >= 0.2) { this.took++; SL.say('cal', e.P, { at: () => this.calHead() }); yield 2.2; SL.say('wren', e.Pw, { at: () => this.wrenHead() }); this.adjSoft({ trust: -3 }, 'you took the quiet'); yield 2.6; }
          else { this.listened++; if (e.flag) SL.flag(e.flag, true); this.adjSoft({ trust: 3 }, 'she felt heard'); yield 2.4; }
          this.quiet = false;
        }
      }
      this.quiet = false;
      // ---------- resolution ----------
      let res;
      if (this.snapped) {
        res = 'defied';
        yield 1.6;
        SL.say('wren', '...', { at: () => this.wrenHead() }); yield 1.6;
        SL.say('wren', 'I\'m going anyway.', { at: () => this.wrenHead() }); yield 2.2;
        this.wrenGone = true; this.doorOpen = true; SL.audio && SL.audio.step(1); yield 2;
        SL.audio && SL.audio.thump(1); cam.shake(0.3); this.doorOpen = false;
        SL.say('narr', 'The door. Then the house, very quiet.'); yield 3.2;
        this.adjSoft({ trust: -8 }, 'it snapped');
      } else {
        res = this.m < -0.3 ? 'no' : this.m > 0.3 ? 'yes' : 'mid';
        if (res === 'no') {
          // she lets go — Cal stumbles back with all that rope
          this.her = 0; SL.say('wren', 'Fine.', { at: () => this.wrenHead() }); yield 1.2;
          this.lock = true;
          this.snapped = true; this.rope.L = 3.2; this.cut = [this.rope, this.stub()];
          for (let t = 0; t < 0.6; t += SL.dt) { this.cxo -= SL.dt * 2.2 * (1 - t / 0.6); this.lc = SL.damp(this.lc, -0.8, 8, SL.dt); yield 0; }
          this.fallen = true; SL.audio && SL.audio.thump(0.7); cam.shake(0.3); this.fallenW = false;
          this.lock = false;
          SL.say('wren', 'Keep it. Keep all of it.', { at: () => this.wrenHead() }); yield 2.6;
          this.wrenGone = true; yield 2.2;
          SL.say('narr', 'You won. You sit on the kitchen floor with Isa\'s rope in your lap.'); yield 3.6;
          this.adjSoft({ freedom: -5 }, 'you won');
        } else if (res === 'yes') {
          this.her = 0.5; this.lock = true;
          SL.say('cal', '...Okay.', { at: () => this.calHead() }); yield 1.6;
          // Cal opens his hands; the rope runs to her
          this.Fc = 0; this.m = SL.clamp(this.m + 0.2, -1, 1);
          this.snapped = true; const r = this.rev(this.rope); r.L = 3.2; this.cut = [this.stub(), r];
          for (let t = 0; t < 0.5; t += SL.dt) { this.wxo += SL.dt * 1.6 * (1 - t / 0.5); this.lw = SL.damp(this.lw, 0.5, 8, SL.dt); yield 0; }
          this.lock = false;
          SL.say('wren', 'Okay?', { at: () => this.wrenHead() }); yield 1.6;
          SL.say('cal', 'Okay. Chamonix. You call me every night.', { at: () => this.calHead() }); yield 3;
          SL.say('wren', 'Every night.', { at: () => this.wrenHead() }); yield 2;
          this.adjSoft({ freedom: 5, trust: 2 }, 'you let her go');
        } else {
          this.her = 0;
          SL.say('cal', 'Not this year.', { at: () => this.calHead() }); yield 2;
          SL.say('cal', 'Next year. I\'ll come. I\'ll hold your rope, and you lead.', { at: () => this.calHead() }); yield 3.4;
          SL.say('wren', '...You\'d let me lead?', { at: () => this.wrenHead() }); yield 2.2;
          SL.say('cal', 'I\'d let you lead.', { at: () => this.calHead() }); yield 2.2;
          this.adjSoft({ trust: 3 }, 'you met halfway');
        }
      }
      SL.flag('alps', res);
      SL.flag('tug', { gave: this.gave, fought: this.fought, listened: this.listened, took: this.took });
      SL.fade(1, 1.4); yield 1.5;
    },
    *beatAfter() {
      // later: Cal alone with the box. Give her Isa's harness, or put it back.
      this.mode = 'after'; this.stage = 0; this.boxOn = true; this.calX = 2.0;
      const res = SL.flag('alps') || 'mid';
      SL.audio && SL.audio.musicLevel(0.8);
      this.drawScene = (c, t) => {
        this.cal.face = 1;
        const x = this.calX;
        c.fillStyle = '#4b3328'; c.fillRect(x - 0.25, 0.45, 0.45, 0.05); c.fillRect(x - 0.22, 0, 0.04, 0.95);
        this.cal.draw(c, { hip: [x, 0.55], chest: [x + 0.12, 1.1], head: [x + 0.2, 1.36], hL: [x + 0.7, 0.85], hR: [x + 0.65 + Math.sin(t) * 0.02, 0.83], fL: [x + 0.4, 0.03], fR: [x + 0.5, 0.03], kneeSgn: 1, elbowSgn: -1, look: 0.8 });
        // the harness in his hands
        c.strokeStyle = '#c4493f'; c.lineWidth = 0.035; c.beginPath(); c.ellipse(x + 0.68, 0.86, 0.14, 0.06, 0.2, 0, 6.283); c.stroke();
      };
      cam.set(1.8, 1.35, 120);
      SL.fade(0, 1.6); yield 1.8;
      SL.say('narr', res === 'defied' ? 'Two in the morning. Her light is still on.' : 'Two in the morning. The house asleep.'); yield 3.4;
      SL.say('narr', SL.flag('sawHarness') ? 'Isa\'s harness. Wren has been re-stitching the strap. Badly. With dental floss.' : 'Isa\'s harness. Someone has been at the strap with dental floss.'); yield 4;
      const sils = SL.silences(1, 5);
      if (sils.length >= 2) { SL.say('narr', 'You think about the quiet times. "' + sils[1].c + '"'); yield 4.4; }
      SL.say('cal', 'You\'d know what to do with this.', { at: () => [this.calX + 0.2, 2.0] }); yield 3;
      const ch = SL.choice({ hold: 'put it back in the attic', release: 'leave it on her bed', at: () => [this.calX + 0.4, 2.3], win: 8, silent: { c: 'Left Isa\'s harness on her bed. No speech. Just a note.', w: 'You left Mum\'s harness on my bed without a word.' } });
      yield ch;
      if (ch.result === 'hold') {
        SL.flag('gaveHarness', false);
        SL.say('narr', 'Back in the box. Back up the ladder. The hatch, shut.'); this.boxOn = false; yield 3.6;
        this.adjSoft({ freedom: -2 }, 'you kept it');
      } else {
        SL.flag('gaveHarness', true);
        SL.say('narr', 'You leave it on her bed with a note: "Re-do the stitching. Bar-tack. Ask me how."'); yield 4.4;
        this.adjSoft({ freedom: 3, trust: 2 }, 'you gave her Isa\'s harness');
      }
      yield 1;
      SL.say('narr', res === 'defied' ? 'Isa\'s rope on the kitchen floor. Two pieces now. She\'ll ask again.' : 'Isa\'s rope is still on the kitchen floor. Ragged end up. She\'ll ask again.'); yield 3.6;
      SL.say('cal', '(Not yet.)', { at: () => [this.calX + 0.2, 2.0], small: true }); yield 2.2;
      const kn = { defied: ['frayed', 'Overhand, snapped — the door slammed'], no: ['held', 'Overhand, pulled tight — she isn\'t going'], yes: ['free', 'Figure-eight, handed over — Chamonix'], mid: ['warm', 'Reef knot — next year, she leads'] }[res];
      SL.knot(SL.state, 5, kn[0], kn[1]);
    },
    logbook() {
      const F = SL.state.flags, t = F.tug || {}, res = F.alps;
      return {
        lines: [
          { defied: 'We both pulled. Isa\'s rope snapped in my kitchen. She slammed the door.', no: 'I won. She isn\'t going to Chamonix. I sat on the floor with the rope.', yes: 'Let the rope run. Chamonix, in July. She calls every night.', mid: 'Not this year. Next year she leads, and I hold her rope.' }[res] || 'We argued.',
          (t.listened || 0) + (t.took || 0) ? (t.listened ? 'When she went quiet I listened. ' + (t.listened === 1 ? 'Once.' : t.listened + ' times.') : 'Every time she went quiet, I took the ground.') + (F.sawMap ? ' She\'s circled Kestrel.' : '') : null,
          F.gaveHarness ? 'Left Isa\'s harness on her bed. Bar-tacks. She\'ll ask me how.' : 'Isa\'s harness is back in the attic.',
        ],
        remember: F.sawMap ? 'Kestrel Ridge, circled in pencil.' : 'She counted every time I held her back.',
      };
    },
    beats: [
      function* () { yield* this.beatTalk(); },
      function* () { yield* this.beatTug(); },
      function* () { yield* this.beatAfter(); },
    ],
    dbg() { return `mode ${this.mode} m ${this.m.toFixed(2)} Fc ${this.Fc.toFixed(2)} Fw ${this.Fw.toFixed(2)} fray ${this.fray.toFixed(2)} her ${this.her}`; },
  });
})();
