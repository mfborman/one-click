// ch3.js — "Deep End": Wren (10) learns to swim. Hold = your hand under her; release = she floats alone.
(function () {
  const SL = window.SL, A = SL.art, W = SL.W, H = SL.H, I = SL.input, cam = SL.cam;
  const EVE = { sky: ['#41507f', '#c9839a', '#f3b98a', '#f8d9a0'], sun: '#ffcf8a', sunX: 980, sunY: 360, deep: '#0f2f45', mid: '#1f5a6e', surf: '#5f97a1', shore: '#2a3b3a', hill: '#4c5a6e', hill2: '#6a6f88' };

  SL.defChapter(3, {
    title: 'Deep End', sub: 'Wren is ten. The lake, late in August.',
    music: { root: 63, prog: [[0, 4, 7, 14], [5, 9, 12, 16], [9, 12, 16, 19], [7, 11, 14, 17]], bpm: 64, density: 0.28 },
    recap: ['Wren is ten. Teaching her to float.', 'Kicking to the dock, boats passing.', 'Wren wants to swim to the raft alone.', 'On the raft. She wants to jump.', 'Sunset on the raft. She has a question about her mum.'],
    setup(beat) {
      this.cal = A.Person(A.STYLE.cal, { s: 1, face: 1 });
      this.wren = A.Person(Object.assign({}, A.STYLE.wren, { coat: '#e9605a', coat2: '#c04640', pants: '#e9605a' }), { s: 0.8, kid: 0.6, face: 1 });
      this.wren.st.hairLen = 4;
      this.cx = 1.5; this.cy = 0; this.wx = 2.6; this.wy = 0.02; this.wvy = 0; this.tilt = 0;
      this.conf = beat >= 1 ? 0.5 : 0; this.panic = 0; this.support = 0; this.style = 'back'; this.stroke = 0; this.calSwim = false;
      this.waves = []; this.boat = null; this.raftX = 21; this.dockX = -6; this.buoyX = 9.5;
      this.onRaft = false; this.overT = 0; this.overN = 0; this.under = 0; this.rescues = 0;
      if (beat >= 2) { this.wx = 3; this.style = 'front'; }
      if (beat >= 3) { this.onRaft = true; this.wx = this.raftX + 0.4; this.cx = this.raftX - 2.2; this.calSwim = true; }
      cam.set(3, 0.3, 62);
      SL.audio && SL.audio.water(0.5);
    },
    surf(x) { // water surface height incl. wake waves
      let y = 0.03 * Math.sin(x * 1.3 + SL.time * 1.6) + 0.02 * Math.sin(x * 2.7 - SL.time * 2.1);
      for (const w of this.waves) { const d = x - w.x; if (Math.abs(d) < 2.5) y += w.a * Math.cos(d / 2.5 * Math.PI / 2) * Math.cos(d * 2.2) * Math.min(1, w.life); }
      return y;
    },
    bottom(x) { return x < 6 ? -1.35 : x < 10 ? SL.lerp(-1.35, -3, (x - 6) / 4) : -3; },
    wrenHead() { return [this.wx + (this.style === 'raft' ? 0 : 0.6), this.wy + 0.7]; },
    calHead() { return [this.cx, (this.calSwim ? 0.5 : 0.75)]; },
    update(dt) {
      const hold = I.down && !this.lock;
      this.holding = hold;
      // wake waves travel left (toward shore)
      for (const w of this.waves) { w.x += w.v * dt; w.life -= dt * 0.18; }
      this.waves = this.waves.filter(w => w.life > 0);
      if (this.boat) { this.boat.x += this.boat.v * dt; if (Math.random() < dt * 3) SL.emit({ x: this.boat.x - 1.5, y: 0.1, vx: -1, vy: 0.8, g: 4, life: 0.8, size: 0.06, color: '#ffffff', a: 0.6, layer: 1 }); }
      // Wren physics (vertical) — handled by phase-specific code via this.swim()
      if (this.active) this.swim(dt, hold);
      // light, sound
      SL.audio && SL.audio.water(0.3 + Math.abs(this.wvy) * 0.4 + (this.active && !hold ? 0.15 : 0));
      const fx = this.onRaft ? this.raftX : (this.wx + this.cx) / 2;
      cam.target(fx + 1, 0.4, this.camPPM || 62);
    },
    // vertical float model. support = Cal's hand. conf grows when afloat alone.
    swim(dt, hold) {
      const reach = Math.abs(this.cx - this.wx - 0.3) < 1.2 && !this.noReach;
      const sup = (hold && reach) || this.forceHold;
      if (sup && !this.supWas) SL.audio && SL.audio.splash(0.15); this.supWas = sup;
      this.support = SL.damp(this.support, sup ? 1 : 0, 8, dt);
      const surf = this.surf(this.wx + 0.5);
      const kick = this.style === 'front' ? 0.08 * Math.max(0, Math.sin(this.stroke * 2)) : 0;
      const eq = sup ? 0.06 : -0.16 + 0.24 * this.conf + kick - (this.tired || 0) * 0.2;
      this.wvy += ((eq + surf * 0.6) - this.wy) * 9 * dt - this.wvy * 3 * dt;
      this.wy += this.wvy * dt;
      this.tilt = SL.damp(this.tilt, sup ? 0 : SL.clamp((-this.wy) * 3, -0.2, 0.6), 3, dt);
      const face = this.wy + 0.1 - surf;
      if (face < 0 && !sup) { this.panic += dt * (0.55 + (-face) * 3) / SL.assistK(); this.under += dt; if (Math.random() < dt * 14) SL.emit({ x: this.wx + 0.6, y: this.wy, vx: (Math.random() - 0.5) * 0.3, vy: 0.6, life: 1, size: 0.03 + Math.random() * 0.03, color: 'rgba(220,240,255,0.8)', layer: 1 }); }
      else this.panic = Math.max(0, this.panic - dt * (sup ? 0.8 : 0.35));
      if (this.safe) this.panic = Math.min(this.panic, 0.98); // practising: her breath can run low, but she never goes under for real
      if (!sup && face > 0.02) this.conf = Math.min(1, this.conf + dt * this.learn);
      if (sup && !this.forceHold && this.panic < 0.15 && face > -0.05 && this.overCheck) { this.overT += dt; if (this.overT > (this.overN ? 1.4 : 3)) { this.overT = 0; this.overN++; if (this.overN <= 4) { SL.say('wren', ['I had it, Dad!', 'Let GO. I\'m floating!', 'You\'re not even letting me try!', 'Da-ad.'][this.overN - 1], { at: () => this.wrenHead() }); this.adjSoft({ freedom: -2 }, 'she felt held back'); } } }
      else this.overT = Math.max(0, this.overT - dt);
      if (this.panic >= 1 && !this.flail && !this.cramp) { this.flail = true; SL.run(this.rescue(), this); }
    },
    *rescue() {
      SL.audio && SL.audio.splash(0.9); cam.shake(0.25);
      for (let i = 0; i < 20; i++) SL.emit({ x: this.wx + 0.5 + (Math.random() - 0.5), y: 0.1, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 2, g: 9, life: 0.8, size: 0.05, color: '#e6f4ff', layer: 1 });
      SL.say('wren', ['DAD—', 'I can\'t— DAD!', 'Help—'][this.rescues % 3], { at: () => this.wrenHead() });
      this.rescues = (this.rescues || 0) + 1;
      this.noReach = false; this.forceHold = true;
      // Cal lunges in
      const tx = this.wx - 0.3; for (let t = 0; t < 0.5; t += SL.dt) { this.cx = SL.damp(this.cx, tx, 8, SL.dt); yield 0; }
      this.wy = 0.06; this.wvy = 0; this.panic = 0; this.conf = Math.max(0, this.conf - 0.2);
      SL.audio && SL.audio.splash(0.4);
      yield 0.6;
      SL.say('wren', 'I swallowed the lake...', { at: () => this.wrenHead() });
      this.adjSoft({ trust: -4 }, 'she got scared');
      yield 1.4;
      SL.say('cal', 'I\'ve got you. Breathe.', { at: () => this.calHead() });
      this.forceHold = false; this.flail = false;
    },
    draw(c) {
      const P = EVE, t = SL.time;
      A.sky(c, P.sky);
      A.glow(c, P.sunX, P.sunY, 320, P.sun, 0.7, true); A.glow(c, P.sunX, P.sunY, 90, '#ffffff', 0.5, true);
      const wy = cam.toScreen(0, 0)[1];
      A.ridge(c, wy - 10, 60, 3.3, cam.x * cam.ppm * 0.06, P.hill2, { freq: 0.6 });
      A.ridge(c, wy - 2, 34, 6.1, cam.x * cam.ppm * 0.12, P.hill, { freq: 1.2 });
      // treeline
      c.fillStyle = P.shore; for (let i = 0; i < 40; i++) { const x = ((i * 47 - cam.x * cam.ppm * 0.2) % (W + 60) + W + 60) % (W + 60) - 30, h = 18 + (i * 13) % 22; c.beginPath(); c.moveTo(x, wy - h); c.lineTo(x - h * 0.3, wy); c.lineTo(x + h * 0.3, wy); c.fill(); }
      cam.begin(c);
      const L = cam.left() - 1, R = cam.right() + 1, Bt = cam.bottom() - 1;
      // underwater body
      const g = c.createLinearGradient(0, 0, 0, -4); g.addColorStop(0, P.surf); g.addColorStop(0.3, P.mid); g.addColorStop(1, P.deep);
      c.fillStyle = g; c.beginPath(); c.moveTo(L, Bt); for (let x = L; x <= R; x += 0.25) c.lineTo(x, this.surf(x)); c.lineTo(R, Bt); c.fill();
      // light shafts
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) { const x = Math.floor(L) + ((i * 3.7 + t * 0.2) % (R - L)), w = 0.6 + (i % 3) * 0.4; c.fillStyle = 'rgba(255,220,170,' + (0.05 + 0.03 * Math.sin(t + i)) + ')'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + w, 0); c.lineTo(x + w + 1.6, -3.5); c.lineTo(x + 1.2, -3.5); c.fill(); }
      c.restore();
      // lake bed
      c.fillStyle = '#2b3a33'; c.beginPath(); c.moveTo(L, Bt); for (let x = L; x <= R; x += 0.5) c.lineTo(x, this.bottom(x) + 0.08 * Math.sin(x * 2)); c.lineTo(R, Bt); c.fill();
      c.strokeStyle = 'rgba(80,120,70,0.6)'; c.lineWidth = 0.04;
      for (let x = Math.floor(L); x < R; x += 0.7) { const b = this.bottom(x); c.beginPath(); c.moveTo(x, b); c.quadraticCurveTo(x + 0.1 * Math.sin(t + x), b + 0.3, x + 0.15 * Math.sin(t * 1.3 + x), b + 0.55); c.stroke(); }
      // dock + raft
      c.fillStyle = '#6b4a35'; c.fillRect(this.dockX - 8, 0.35, 8.2, 0.18);
      for (let k = 0; k < 4; k++) c.fillRect(this.dockX - 7.5 + k * 2.4, this.bottom(this.dockX) , 0.18, 0.4 - this.bottom(this.dockX));
      const rb = this.surf(this.raftX) * 0.8;
      c.fillStyle = '#7a5a40'; c.fillRect(this.raftX - 1.5, 0.12 + rb, 3, 0.2);
      c.fillStyle = '#c9c2b5'; c.fillRect(this.raftX - 1.4, -0.12 + rb, 0.5, 0.26); c.fillRect(this.raftX + 0.9, -0.12 + rb, 0.5, 0.26);
      c.fillStyle = '#5b3f2d'; c.fillRect(this.raftX + 1.2, 0.32 + rb, 0.08, 0.8); // ladder rail
      // buoy
      { const by = this.surf(this.buoyX), bx = this.buoyX; c.fillStyle = '#d8473a'; c.beginPath(); c.ellipse(bx, by + 0.05, 0.28, 0.32, Math.sin(SL.time * 1.7) * 0.1, 0, 6.283); c.fill(); c.fillStyle = '#f2ece0'; c.fillRect(bx - 0.27, by + 0.02, 0.54, 0.08); c.strokeStyle = '#333'; c.lineWidth = 0.02; c.beginPath(); c.moveTo(bx, by - 0.25); c.lineTo(bx, this.bottom(bx)); c.stroke(); }
      // boat
      if (this.boat) { const b = this.boat; c.fillStyle = '#e9e3d6'; c.beginPath(); c.moveTo(b.x - 2, 0.15); c.lineTo(b.x + 1.6, 0.15); c.lineTo(b.x + 2.1, 0.55); c.lineTo(b.x - 1.8, 0.55); c.fill(); c.fillStyle = '#c4553e'; c.fillRect(b.x - 0.6, 0.55, 1.2, 0.4); }
      if (this.duck) { const d = this.duck, dy = this.surf(d.x) + 0.02, bob = Math.sin(SL.time * 4) * 0.02; d.x += SL.dt * (d.v > 0.8 ? d.v : 0); c.fillStyle = '#7a5a3a'; c.beginPath(); c.ellipse(d.x, dy + 0.08 + bob, 0.24, 0.1, 0, 0, 6.283); c.fill(); c.fillStyle = '#2f6a3a'; c.beginPath(); c.arc(d.x + 0.2, dy + 0.24 + bob, 0.07, 0, 6.283); c.fill(); c.fillStyle = '#e8a23a'; c.beginPath(); c.moveTo(d.x + 0.26, dy + 0.25 + bob); c.lineTo(d.x + 0.36, dy + 0.22 + bob); c.lineTo(d.x + 0.26, dy + 0.21 + bob); c.fill(); }
      if (this.fly) { const f = this.fly, fl = Math.sin(SL.time * (f.on ? 6 : 60)) * (f.on ? 0.02 : 0.05); c.strokeStyle = '#1f6a8a'; c.lineWidth = 0.025; c.beginPath(); c.moveTo(f.x - 0.12, f.y); c.lineTo(f.x + 0.1, f.y); c.stroke(); c.fillStyle = 'rgba(200,235,255,0.6)'; for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(f.x + 0.01, f.y + sx * (0.06 + fl), 0.08, 0.025, sx * 0.3, 0, 6.283); c.fill(); c.beginPath(); c.ellipse(f.x - 0.05, f.y + sx * (0.05 + fl), 0.07, 0.02, sx * 0.5, 0, 6.283); c.fill(); } }
      // invisible tether (distance) in the raft swim
      if (this.tether) { const d = this.wx - this.cx; c.save(); c.setLineDash([0.12, 0.18]); c.lineDashOffset = -t * 0.5; c.strokeStyle = d < 1.8 ? 'rgba(170,200,255,0.6)' : d > 4.5 ? 'rgba(255,140,110,0.6)' : 'rgba(255,240,210,0.55)'; c.lineWidth = 0.03; c.beginPath(); c.moveTo(this.cx + 0.2, 0.3); c.quadraticCurveTo((this.cx + this.wx) / 2, 0.3 - Math.max(0, 4 - d) * 0.08, this.wx + 0.3, 0.25); c.stroke(); c.restore(); }
      // Cal
      this.drawCal(c);
      // Wren
      this.drawWren(c);
      // water surface overlay (tints submerged parts)
      c.globalAlpha = 0.42; c.fillStyle = P.mid; c.beginPath(); c.moveTo(L, Bt); for (let x = L; x <= R; x += 0.2) c.lineTo(x, this.surf(x)); c.lineTo(R, Bt); c.fill(); c.globalAlpha = 1;
      c.strokeStyle = 'rgba(255,235,210,0.7)'; c.lineWidth = 0.03; c.beginPath(); for (let x = L; x <= R; x += 0.2) { const y = this.surf(x); x === L ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
      // sun glints on the surface
      c.fillStyle = 'rgba(255,230,190,0.6)'; for (let i = 0; i < 30; i++) { const x = Math.floor(L) + (i * 1.37 + Math.sin(t * 0.7 + i) * 0.3) % (R - L), y = this.surf(x); c.fillRect(x, y + 0.01, 0.25 + (i % 3) * 0.1, 0.02); }
      SL.drawParticles(c, 1); SL.drawParticles(c);
      cam.end(c);
      if (this.active && (this.showPanic || SL.settings.assist)) this.drawBreath(c);
      A.vignette(c, 0.45); A.grain(c);
    },
    drawCal(c) {
      const cal = this.cal, hold = this.holding || this.forceHold;
      if (this.calSwim) {
        // treading / swimming, head above water
        const x = this.cx, y = -0.25 + Math.sin(SL.time * 2) * 0.03, sw = Math.sin(SL.time * (this.calStroke ? 6 : 3));
        cal.face = 1;
        const J = { hip: [x - 0.2, y - 0.5], chest: [x, y + 0.05], head: [x + 0.05, y + 0.42], hL: [x + 0.45 + sw * 0.2, y + 0.1], hR: [x - 0.3 - sw * 0.2, y + 0.1], fL: [x - 0.5 + sw * 0.2, y - 1.2], fR: [x - 0.1 - sw * 0.2, y - 1.25], kneeSgn: 1, elbowSgn: -1 };
        if (hold && Math.abs(this.wx - this.cx) < 1.4) J.hL = [this.wx + 0.3, this.wy - 0.12];
        cal.draw(c, J);
      } else {
        const b = this.bottom(this.cx);
        const J = SL.pose.stand(cal, this.cx, b, { lean: 0.12, hR: hold ? [this.wx + 0.35, this.wy - 0.1] : [this.cx + 0.4, -0.05], hL: hold ? [this.wx + 0.8, this.wy - 0.08] : [this.cx + 0.3, -0.2] });
        cal.draw(c, J);
      }
    },
    drawWren(c) {
      const w = this.wren, s = w.s, x = this.wx, y = this.wy - 0.09, tl = this.tilt, fl = this.flail ? Math.sin(SL.time * 20) * 0.2 : 0;
      w.face = 1;
      if (this.style === 'raft' || this.style === 'stand') {
        const J = SL.pose.stand(w, x, 0.32 + this.surf(this.raftX) * 0.8 + (this.jumpY || 0), { crouch: this.crouch || 0, hL: this.armsUp ? [x - 0.2, 1.8] : null, hR: this.armsUp ? [x + 0.2, 1.85] : null });
        w.draw(c, J); return;
      }
      if (this.style === 'sit') { const by = 0.32 + this.surf(this.raftX) * 0.8; const J = { hip: [x, by + 0.12], chest: [x + 0.05, by + 0.6], head: [x + 0.1, by + 0.85], hL: [x + 0.25, by + 0.2], hR: [x - 0.25, by + 0.15], fL: [x + 0.55, by - 0.3 + Math.sin(SL.time * 2) * 0.05], fR: [x + 0.45, by - 0.35 - Math.sin(SL.time * 2) * 0.05], kneeSgn: 1, elbowSgn: -1 }; w.draw(c, J); return; }
      if (this.style === 'back') {
        const hip = [x, y - tl * 0.25], chest = [x + 0.48 * s, y + 0.02], head = [x + 0.78 * s, y + 0.08];
        const sw = Math.sin(SL.time * 2.5) * 0.08;
        w.draw(c, { hip, chest, head, hL: [chest[0] + 0.1 + fl, chest[1] + 0.25 + sw], hR: [chest[0] - 0.3 - fl, chest[1] + 0.2 - sw], fL: [x - 0.75 * s, y - 0.1 - tl * 0.8 + sw], fR: [x - 0.7 * s, y - 0.18 - tl * 0.8 - sw], kneeSgn: -1, elbowSgn: 1, look: -1 });
      } else {
        const st = this.stroke, a1 = Math.sin(st), a2 = Math.sin(st + Math.PI);
        const hip = [x - 0.1, y - 0.05 - tl * 0.2], chest = [x + 0.42 * s, y + 0.02], head = [x + 0.72 * s, y + 0.06 + Math.max(0, Math.sin(st * 0.5)) * 0.08];
        w.draw(c, { hip, chest, head, hR: [chest[0] + 0.35 * Math.cos(st) + fl, chest[1] + 0.3 * a1], hL: [chest[0] + 0.35 * Math.cos(st + Math.PI) - fl, chest[1] + 0.3 * a2], fL: [x - 0.8 * s, y - 0.05 + Math.sin(st * 3) * 0.1 - tl], fR: [x - 0.8 * s, y - 0.05 - Math.sin(st * 3) * 0.1 - tl], kneeSgn: -1, elbowSgn: 1 });
      }
    },
    drawBreath(c) {
      const p = cam.toScreen(this.wx + 0.6, this.wy + 0.55);
      c.save(); c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.arc(p[0] + 36, p[1], 12, 0, 6.283); c.stroke();
      c.strokeStyle = this.panic > 0.4 ? '#ff7a5c' : '#bfe3ff'; c.beginPath(); c.arc(p[0] + 36, p[1], 12, -Math.PI / 2, -Math.PI / 2 + (1 - Math.min(1, this.panic)) * 6.283); c.stroke(); // red with ~0.8 s to spare: time to react
      c.font = 'italic 13px ' + SL.FONT; c.fillStyle = 'rgba(230,240,255,0.8)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('breath', p[0] + 36, p[1] + 28);
      c.restore();
    },
    // ---------- beats ----------
    *beatFloat() {
      this.active = true; this.style = 'back'; this.learn = 0.07; this.overCheck = false; this.showPanic = true; this.camPPM = 120;
      this.cx = this.wx - 0.3; this.forceHold = true; // Cal holds her through the intro: no near-drowning before the player is told how
      SL.say('narr', 'August. The lake is warm at the edges and cold in the middle.'); yield 2.6;
      SL.say('wren', 'Don\'t let go. Don\'t let go, okay?', { at: () => this.wrenHead() }); yield 2.2;
      SL.say('cal', 'Lie back. Ears in the water. I\'ve got your back.', { at: () => this.calHead() }); yield 2.2;
      // practise both moves before anything counts: her breath ring can run low, but she can't go under and nothing is scored
      this.safe = true;
      yield* SL.practice({ text: 'Hold Space: your hand under her back. She lies flat.', nudge: 'Press Space and keep holding it', done: () => I.down, need: 0.8, max: 30 });
      this.forceHold = false;
      SL.say('cal', 'Now I\'ll take my hand away. Just for a moment.', { at: () => this.calHead() });
      for (let tries = 0; tries < 3; tries++) {
        let sank = false;
        const got = yield* SL.practice({ text: 'Let go: she floats. Hold again when her breath ring turns red.', nudge: 'Take your finger off Space, then press it when the ring goes red',
          done: () => { if (!I.down && this.panic > 0.4) sank = true; return sank && I.down && this.panic < 0.3; }, fail: () => this.panic >= 0.98, max: 30 });
        if (got) break;
        this.forceHold = true; SL.say('wren', '(spluttering) Dad!', { at: () => this.wrenHead() }); yield 1.4; this.forceHold = false;
        SL.say('cal', 'Sorry. Catch her as the ring goes red, before it runs out.', { at: () => this.calHead() }); yield 2.4;
      }
      this.safe = false; this.conf = 0; // the real float starts from scratch: practising doesn't use it up
      SL.say('wren', 'Are you still holding?', { at: () => this.wrenHead() });
      this.overCheck = true;
      // she needs to float alone long enough; catch her before her face goes under. The lake has other ideas.
      let said = 0, fish = false, fly = false, heldT = 0;
      while (this.conf < 0.85) {
        yield 0;
        heldT = I.down ? heldT + SL.dt : 0; // holding forever never floats her: say so again
        if (heldT > 8) { heldT = -4; SL.hint('Let go — she floats alone. Hold again if her breath ring turns red.', 6); }
        if (this.conf > 0.3 && said === 0) { said = 1; SL.say('wren', 'Wait. Are you holding me?', { at: () => this.wrenHead() }); }
        if (!fish && this.conf > 0.4 && !this.flail) { fish = true; yield* this.fishScare(); }
        if (this.conf > 0.55 && said === 1) { said = 2; SL.say('wren', 'Dad. DAD. I\'m floating!', { at: () => this.wrenHead() }); SL.audio && SL.audio.motif('wren'); }
        if (!fly && this.conf > 0.68 && !this.flail) { fly = true; yield* this.dragonfly(); }
      }
      this.adjSoft({ freedom: 3, trust: 2 }, 'she felt brave');
      SL.say('cal', 'You\'re floating. All by yourself.', { at: () => this.calHead() }); yield 2.6;
      this.showPanic = false;
    },
    *fishScare() { // something touches her foot: she jerks and sinks — be there
      SL.say('wren', 'Something TOUCHED my FOOT!', { at: () => this.wrenHead() }); SL.audio && SL.audio.splash(0.4);
      this.panic = Math.min(0.9, this.panic + 0.45); this.wvy -= 0.7; this.conf = Math.max(0, this.conf - 0.1);
      let caught = false;
      for (let t = 0; t < 1.8 * SL.assistK(); t += SL.dt) { yield 0; if (this.support > 0.5) caught = true; }
      if (this.flail) return;
      SL.say('wren', caught ? '...It was a fish. A FISH, Dad. On my FOOT.' : '...It was weed. I think. Was it weed?', { at: () => this.wrenHead() });
      if (caught) this.adjSoft({ trust: 1 });
      yield 1.6;
    },
    *dragonfly() { // a dragonfly lands on her nose. It stays only if you don't touch her.
      const d = this.fly = { x: this.wx + 4, y: 1.4, on: false };
      SL.say('wren', 'Dad. Dad. Look. Don\'t move.', { at: () => this.wrenHead() });
      const nose = () => [this.wx + 0.86, this.wy + 0.12];
      for (let t = 0; t < 1.4; t += SL.dt) { const n = nose(); d.x = SL.damp(d.x, n[0], 3, SL.dt); d.y = SL.damp(d.y, n[1] + Math.sin(t * 9) * 0.1, 3, SL.dt); yield 0; }
      d.on = true;
      let pressed = 0;
      for (let t = 0; t < 3.6 * SL.assistK(); t += SL.dt) { yield 0; const n = nose(); d.x = n[0]; d.y = n[1]; if (I.down && t > 0.6) pressed += SL.dt; if (pressed > 0.25 || this.flail) break; }
      d.on = false;
      if (pressed > 0.25 || this.flail) {
        SL.flag('dragonfly', false); SL.say('wren', 'Daaad. You wobbled me. It went.', { at: () => this.wrenHead() }); this.adjSoft({ freedom: -1 });
      } else {
        SL.flag('dragonfly', true); SL.say('wren', '(whispering) It\'s looking at me...', { at: () => this.wrenHead() }); this.adjSoft({ freedom: 2 }, 'she held still');
        SL.silenceMark({ c: 'A dragonfly landed on her nose. I kept still. So did she.', w: 'The dragonfly on the lake. You kept so still it stayed.' });
        yield 2.2;
      }
      for (let t = 0; t < 1.2; t += SL.dt) { d.x += SL.dt * 5; d.y += SL.dt * 2.5; yield 0; }
      this.fly = null;
    },
    wake() { this.waves.push({ x: cam.right() + 3, v: -3.2, a: 0.32, life: 1.6 }, { x: cam.right() + 5.5, v: -3.2, a: 0.26, life: 1.6 }); },
    *beatDock() {
      this.active = true; this.style = 'front'; this.learn = 0.03; this.conf = Math.max(this.conf, 0.5); this.overCheck = false; this.camPPM = 70;
      this.wx = 2.6; this.cx = 1.9; this.duck = { x: 3.4, v: 0.5 };
      SL.say('cal', 'Now kick. Out to the buoy.', { at: () => this.calHead() }); yield 1.5;
      // one boat's wake on the spot before the race starts: she can swallow water but not go under, and nothing is scored
      this.safe = true;
      for (let tries = 0; tries < 3; tries++) {
        SL.say('cal', tries ? 'Here\'s another. Lift her as it comes.' : 'Wait. A boat. Let its wake go by first.', { at: () => this.calHead() });
        this.boat = { x: cam.left() - 6, v: 6 }; SL.audio && SL.audio.whoosh(0.3);
        let bt = 0, under = 0;
        const got = yield* SL.practice({ text: 'Hold Space as the waves reach her. Let go when they pass.', nudge: 'Hold Space while the waves pass her, then let go',
          done: () => {
            this.stroke += SL.dt * 2; if ((bt += SL.dt) > 1.2 && !this.boat.waked) { this.boat.waked = true; this.wake(); }
            if (this.wy + 0.1 < this.surf(this.wx + 0.5) && this.support < 0.5) under += SL.dt;
            return this.boat.waked && this.waves.every(w => w.x < this.wx - 2.5) && !I.down;
          }, fail: () => under > 0.3, max: 30 });
        yield () => { this.stroke += SL.dt * 2; if (this.boat && this.boat.x > cam.right() + 10) this.boat = null; return !this.boat && this.waves.every(w => w.x < this.wx - 2.5); };
        if (got) break;
        SL.say('wren', '(coughing) I swallowed a wave!', { at: () => this.wrenHead() }); yield 1.8;
      }
      this.safe = false; this.overCheck = true;
      SL.hint('She sinks between strokes. Boats make waves — lift her through them.', 9);
      const target = this.buoyX - 1.0; let boatT = 2.5, sinceBoat = 0;
      SL.say('wren', 'Race you, duck!', { at: () => this.wrenHead() });
      while (this.wx < target) {
        yield 0; const dt = SL.dt;
        const sup = this.support > 0.5;
        this.stroke += dt * (sup ? 4 : 6.5);
        this.wx += dt * (sup ? 0.35 : 0.6) * (this.flail ? 0 : 1);
        this.cx = SL.damp(this.cx, this.wx - 0.45, 2.5, dt); this.calSwim = this.cx > 6;
        this.tired = SL.clamp((this.tired || 0) + dt * (sup ? -0.08 : 0.025), 0, 0.6);
        this.duck.x = Math.min(this.buoyX - 0.5, this.duck.x + dt * this.duck.v * (1 + 0.2 * Math.sin(SL.time * 2.3)));
        boatT -= dt;
        if (boatT <= 0 && !this.boat) { this.boat = { x: cam.left() - 6, v: 6 }; boatT = 999; SL.audio && SL.audio.whoosh(0.3); SL.say('cal', 'Boat. Here comes the wake.', { at: () => this.calHead() }); sinceBoat = 0; }
        if (this.boat) { sinceBoat += dt; if (sinceBoat > 1.2 && !this.boat.waked) { this.boat.waked = true; this.wake(); } if (this.boat.x > cam.right() + 10) { this.boat = null; boatT = 3 + Math.random() * 2; } }
      }
      this.adjSoft({ freedom: 2 });
      const won = this.duck.x < this.buoyX - 0.55; this.duckWon = !won; SL.flag('duck', won);
      SL.say('wren', won ? 'I touched the buoy! I beat a DUCK!' : 'I touched the buoy! I SWAM! ...The duck won, though.', { at: () => this.wrenHead() }); this.active = false; this.wy = 0.05; SL.audio && SL.audio.bell(4);
      yield 2.2; this.duck.v = 0.9;
    },
    *beatRaft() {
      this.style = 'front'; this.wx = this.buoyX - 0.9; this.cx = this.buoyX - 1.6; this.calSwim = true; this.wy = 0.02; this.active = false; this.camPPM = 50;
      SL.say('wren', 'Can I swim to the raft? On my own? You stay here.', { at: () => this.wrenHead() }); yield 2;
      const ch = SL.choice({ hold: 'swim right beside her', release: 'let her go on her own', at: () => [this.cx + 0.5, 1.6], win: 7, silent: { c: 'She asked to swim to the raft alone. I just nodded.', w: 'At the lake you let me swim to the raft on my own. You didn\'t even argue.' } });
      yield ch;
      const alone = ch.result === 'release'; SL.flag('raftAlone', alone);
      SL.say('cal', alone ? 'Go on. I\'m right behind you.' : 'I\'ll swim next to you. Just in case.', { at: () => this.calHead() });
      if (!alone) this.adjSoft({ freedom: -3, trust: 2 });
      yield 1.4;
      this.calSwim = true; this.tether = true; this.active = true; this.overCheck = false; this.learn = 0.01; this.wren.face = 1;
      // practise following her before the cramp can come: hang back, then reach her when she calls. Nothing is scored here.
      const self = this; let nag = 0; this.safe = true;
      SL.run((function* () { while (self.safe) { yield 0; if (self.safe) self.raftStep(); } })(), this);
      yield* SL.practice({ text: 'Let go: hang back and give her room.', nudge: 'Take your finger off Space: you drop back',
        done: () => {
          this.wait = I.down && this.wx - this.cx < 1.2; // with you on her heels she stops and waits: practising doesn't use up the lake
          if (this.wait && (nag += SL.dt) > 2) { nag = -2; SL.say('wren', 'Hang BACK, Dad! Give me room!', { at: () => this.wrenHead() }); }
          return !I.down && this.wx - this.cx > 2.6;
        }, max: 30 });
      this.wait = true; // she treads water for the test calls
      for (let tries = 0; tries < 3; tries++) {
        let t = 0;
        SL.say('wren', tries ? 'Again! DAD!' : 'Test! If I shout, you come quick. DAD!', { at: () => this.wrenHead() });
        const got = yield* SL.practice({ text: 'She\'s calling. Hold Space: swim to her, quick.', nudge: 'Press Space and keep holding it',
          done: () => this.wx - this.cx <= 1.0, fail: () => (t += SL.dt) > 4.2 * SL.assistK(), max: 30 });
        if (got) { SL.say('wren', 'Okay. You passed.', { at: () => this.wrenHead() }); yield 1.4; break; }
        SL.say('wren', 'Too slow! If it was real, I\'d be a fish by now.', { at: () => this.wrenHead() }); yield 2;
      }
      this.safe = false; this.wait = false; nag = 0;
      SL.hint('Too close and she feels watched. Too far and you can\'t reach her.', 8);
      const crampX = Math.min(this.raftX - 3, this.wx + 3.4 + Math.random() * 3); let cramped = false, nearT = -4; // measured from here, so practising doesn't use up the swim; and grace to drop back after reaching her
      while (this.wx < this.raftX - 1.8) {
        yield 0; const dt = SL.dt;
        const d = this.wx - this.cx;
        this.raftStep();
        if (d < (alone ? 2.2 : 1.2) && !this.cramp) { nearT += dt; if (nearT > 2.2) { nearT = 0; nag++; if (nag <= 3) { SL.say('wren', alone ? ['I said ON MY OWN.', 'Stop following so close!', 'I can hear you breathing, Dad.'][nag - 1] : ['You\'re splashing me!', 'Give me some room!', 'Dad, space!'][nag - 1], { at: () => this.wrenHead() }); this.adjSoft({ freedom: -2 }, 'she felt watched'); } } }
        else nearT = Math.max(0, nearT - dt);
        // cramp: she needs you within reach before she goes under
        if (!cramped && this.wx > crampX) {
          cramped = true; this.cramp = true; this.tired = 0.6; this.conf = 0.1;
          SL.say('wren', 'Dad— my leg— it\'s—', { at: () => this.wrenHead() }); SL.audio && SL.audio.splash(0.5);
          let t = 0; const lim = 4.2 * SL.assistK(); this.noReach = true;
          while (t < lim && this.wx - this.cx > 1.0) { yield 0; t += SL.dt; this.cx += SL.dt * (I.down ? 1.9 : 0.25); this.calStroke = I.down; this.wy -= SL.dt * 0.08; }
          this.noReach = false;
          if (this.wx - this.cx <= 1.0) {
            this.cx = this.wx - 0.5; this.wy = 0.06; this.wvy = 0; this.panic = 0;
            SL.say('cal', 'Got you. Hold my shoulders. Breathe.', { at: () => this.calHead() }); this.adjSoft({ trust: 5 }, 'you were there');
            SL.flag('cramp', 'caught');
          } else {
            this.active = false; SL.audio && SL.audio.splash(1); cam.shake(0.4);
            SL.say('narr', 'She goes under. Two seconds. Three. You dive.'); yield 2.6;
            this.cx = this.wx - 0.5; this.wy = 0.05; this.panic = 0;
            SL.say('wren', '(coughing) ...you were too far away.', { at: () => this.wrenHead() }); this.adjSoft({ trust: -7 }, 'you were too far');
            SL.flag('cramp', 'late'); this.active = true;
          }
          yield 2.4;
          this.cramp = false; this.tired = 0; this.conf = 0.55; this.panic = 0; nearT = -4; // grace to drop back after the rescue; panic built while she was held doesn't fire a second rescue
          SL.say('wren', 'It\'s gone. I can do the rest.', { at: () => this.wrenHead() }); yield 1.2;
        }
      }
      this.active = false; this.tether = false;
      SL.say('wren', 'Made it!', { at: () => this.wrenHead() });
      this.style = 'raft'; this.onRaft = true; this.wx = this.raftX + 0.4; this.cx = this.raftX - 2.2;
      yield 1.6;
    },
    raftStep() { // she swims for the raft unless cramped (or waiting for you); you swim up (hold) or hang back
      const dt = SL.dt, hold = I.down;
      if (!this.cramp && !this.wait) { this.stroke += dt * 6.5; this.wx += dt * 0.95; }
      this.calStroke = hold; this.cx = Math.min(this.cx + dt * (hold ? 1.7 : 0.25), this.wx - 0.4);
    },
    *beatJump() {
      this.style = 'raft'; this.onRaft = true; this.calSwim = true; this.cx = this.raftX - 2.2; this.camPPM = 70;
      SL.say('wren', 'Watch me jump! Into the deep bit!', { at: () => this.wrenHead() }); yield 2;
      SL.say('wren', 'Will you catch me?', { at: () => this.wrenHead() }); yield 0.8;
      const ch = SL.choice({ hold: 'catch her', release: 'let her come up on her own', at: () => [this.cx + 0.5, 1.8], win: 6, silent: { c: '"Will you catch me?" I didn\'t answer. She came up on her own.', w: 'I asked if you\'d catch me off the raft. You didn\'t answer.', gap: true } });
      yield ch;
      // jump arc
      this.crouch = 0.4; yield 0.4; this.crouch = 0; this.armsUp = true;
      const x0 = this.wx, xs = this.raftX - 1.2; let t = 0;
      SL.audio && SL.audio.whoosh(0.5);
      while (t < 0.75) { yield 0; t += SL.dt; const k = t / 0.75; this.wx = SL.lerp(x0, xs, k); this.jumpY = Math.sin(k * Math.PI) * 1.1 - k * 0.6; }
      this.armsUp = false; this.jumpY = 0; this.style = 'back'; this.onRaft = false; this.wy = -0.6; this.wvy = 0;
      SL.audio && SL.audio.splash(1); cam.shake(0.2);
      for (let i = 0; i < 26; i++) SL.emit({ x: this.wx + (Math.random() - 0.5) * 0.6, y: 0.05, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 3, g: 9, life: 0.9, size: 0.05, color: '#eef8ff', layer: 1 });
      if (ch.result === 'hold') {
        this.cx = this.wx - 0.6; this.wy = 0.05; SL.flag('caughtJump', true);
        SL.say('wren', 'You caught me! ...I could\'ve come up myself, though.', { at: () => this.wrenHead() }); this.adjSoft({ trust: 3 }, 'she felt caught');
      } else {
        SL.flag('caughtJump', false);
        for (let k = 0; k < 90; k++) { yield 0; this.wy = SL.lerp(-0.6, -0.9, k / 90); if (Math.random() < 0.3) SL.emit({ x: this.wx + 0.3, y: this.wy + 0.2, vx: 0, vy: 0.8, life: 1, size: 0.03, color: 'rgba(220,240,255,0.8)', layer: 1 }); }
        const brave = SL.state.trust >= 50 && (this.rescues || 0) < 2;
        this.wy = 0.05;
        SL.audio && SL.audio.splash(0.4);
        if (brave) { SL.say('wren', 'I came up BY MYSELF! Did you see?', { at: () => this.wrenHead() }); this.adjSoft({ freedom: 5 }, 'she felt free'); }
        else { SL.say('wren', '(coughing) Why didn\'t you— I said catch me!', { at: () => this.wrenHead() }); this.adjSoft({ trust: -4, freedom: 2 }, 'she felt dropped'); }
      }
      yield 2.6;
    },
    *beatSunset() {
      SL.fade(1, 1); yield 1.1;
      this.style = 'sit'; this.onRaft = true; this.wx = this.raftX + 0.1; this.calSwim = false; this.cx = this.raftX - 0.8; this.calOnRaft = true; this.camPPM = 95;
      this.drawCal = function (c) { const x = this.cx, by = 0.32 + this.surf(this.raftX) * 0.8; this.cal.face = 1; this.cal.draw(c, { hip: [x, by + 0.15], chest: [x + 0.05, by + 0.75], head: [x + 0.12, by + 1.0], hL: [x + 0.35, by + 0.3], hR: [x - 0.3, by + 0.18], fL: [x + 0.65, by - 0.4], fR: [x + 0.55, by - 0.45], kneeSgn: 1, elbowSgn: -1 }); };
      SL.fade(0, 1.4);
      SL.audio && SL.audio.music({ root: 63, prog: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], bpm: 52, density: 0.16 });
      yield 1.5;
      SL.say('wren', 'Dad? When Mum fell, was it like going under?', { at: () => this.wrenHead() }); yield 3;
      SL.say('cal', 'It was quick. On a ridge called Kestrel.', { at: () => this.calHead() }); yield 3.4;
      SL.say('wren', 'Why didn\'t the rope catch her?', { at: () => this.wrenHead() }); yield 3;
      SL.say('cal', 'Sometimes there\'s nobody on the other end.', { at: () => this.calHead() }); yield 3.4;
      const ch = SL.choice({ hold: 'put your arm around her', release: 'look at the water', at: () => [this.cx + 0.4, 1.9], win: 6, silent: { c: 'She asked about Isa. I looked at the water.', w: 'I asked about Mum on the raft and you just looked at the water.', gap: true } });
      yield ch;
      if (ch.result === 'hold') { SL.say('wren', '...You\'re all wet.', { at: () => this.wrenHead() }); this.adjSoft({ trust: 2 }); yield 2.4; SL.say('wren', 'I\'ll always be on the other end. Okay?', { at: () => this.wrenHead() }); SL.flag('otherEnd', true); }
      else { SL.say('narr', 'The sun goes into the trees. Neither of you says anything for a long time.'); this.adjSoft({ freedom: 1 }); }
      yield 3.4;
      const late = SL.flag('cramp') === 'late';
      SL.knot(SL.state, 3, late ? 'frayed' : SL.flag('raftAlone') ? 'free' : 'held', late ? 'Sheet bend, wet — she went under' : SL.flag('raftAlone') ? 'Sheet bend — she swam to the raft alone' : 'Sheet bend — you swam beside her');
    },
    logbook() {
      const F = SL.state.flags, r = this.rescues || 0;
      return {
        lines: [
          F.dragonfly ? 'A dragonfly landed on her nose. Neither of us breathed.' : r ? 'She went under ' + (r === 1 ? 'once' : r + ' times') + ' learning to float. I got there every time.' : 'She floated on her own. Never went under.',
          F.cramp === 'late' ? 'Cramp, halfway to the raft. I was too far back. She went under.' : F.cramp === 'caught' ? (F.raftAlone ? 'Swam to the raft on her own. Cramp halfway. I was close enough.' : 'Swam beside her to the raft. Caught her when the cramp came.') : (F.raftAlone ? 'Swam to the raft on her own.' : 'Swam to the raft beside her.'),
          'Told her there was nobody on the other end of the rope. I was the other end.',
        ],
        remember: F.otherEnd ? '"I\'ll always be on the other end."' : 'She\'ll remember the raft.',
      };
    },
    adjSoft(d, text) { SL.adj(d, text, () => this.wrenHead()); },
    beats: [
      function* () { yield* this.beatFloat(); },
      function* () { yield* this.beatDock(); },
      function* () { yield* this.beatRaft(); },
      function* () { yield* this.beatJump(); },
      function* () { yield* this.beatSunset(); },
    ],
    dbg() { return `wy ${this.wy.toFixed(2)} conf ${this.conf.toFixed(2)} panic ${this.panic.toFixed(2)} sup ${this.support.toFixed(2)} wx ${this.wx.toFixed(1)} cx ${this.cx.toFixed(1)}`; },
  });
})();
