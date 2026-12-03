// Chapters 7-9 and the epilogue: Ice, Two Lights, The Last Lit Night, Let Go
(function () {
  'use strict';
  const A = window.Audio2, TAU = Math.PI * 2;
  const say = (w, t, o) => G.say(w, t, o);
  const S = () => G.st.stats, F = () => G.st.flags;

  // ======================= VII. ICE =======================
  const ch = {
    n: 7, title: 'Ice', when: 'Harrow Rock — February', twist: 'Hold to lead him with the light. Let go and the light falls back to him.',
    music: { root: 47, prog: [[0, 7, 14, 16], [-5, 2, 9, 14], [-3, 4, 7, 12], [-7, 0, 4, 11]], bar: 9, tempo: 58, pluck: 0.24, padType: 'triangle', cutoff: 1000 },
    beats: [],
  };
  function iceSea(pal) {
    const sea = G.seaScene({ pal: pal || 'winter', moon: { x: 880, y: 90, r: 20 }, weather: { cloud: 0.2, swell: 0, wind: 0.3, snow: 0.35 }, theta: 0, seed: 71, landward: true });
    sea.surface = 'ice'; sea.hideRocks = true; sea.noBeam = true; sea.alwaysOpen = true; sea.beamMode = 'fixed';
    A.setAmb({ sea: 0.05, surf: 0, wind: 0.45, rain: 0, room: 0 });
    G.hud.oil = true; G.hud.code = true;
    return sea;
  }
  // the ice: floes and leads between the shore (far) and the rock (near)
  function buildIce() {
    const segs = [
      { type: 'lead', z0: 152, z1: 147, per: 6.5, ph: 0.3 },
      { type: 'thin', z0: 136, z1: 130 },
      { type: 'lead', z0: 124, z1: 119, per: 5.6, ph: 2.1 },
      { type: 'thin', z0: 108, z1: 102 },
      { type: 'lead', z0: 96, z1: 91, per: 6.0, ph: 4.0 },
      { type: 'thin', z0: 82, z1: 76 },
      { type: 'lead', z0: 68, z1: 63, per: 5.2, ph: 1.0 },
      { type: 'thin', z0: 50, z1: 44 },
    ];
    segs.forEach(s => { s.rev = 0; });
    const cracks = []; const r = L.rng(5);
    for (let i = 0; i < 140; i++) { const z = 30 + r() * 260, x = (r() - 0.5) * 3 * (z + 50); cracks.push([x, z, (r() - 0.5) * 20, (r() - 0.5) * 6]); }
    return { segs, cracks, t: 0 };
  }
  const PX = -24; // his path runs left of the tower so the tower never hides him
  function leadOpen(s, t) { const slack = (G.settings.patient ? 0.2 : 0) + (s.assist || 0); return L.clamp((Math.sin(TAU * t / s.per + s.ph) - 0.5 - slack) * 2.5, 0, 1); }
  ch.beats.push(function* () {
    const sea = iceSea('winter'); const ice = buildIce();
    sea.drawSurface = (c, s) => drawIce(c, s, ice, null, null);
    G.fade = 1; G.nightOil = null;
    yield* G.card(ch);
    yield G.fadeTo(0, 2.5);
    yield say('maren', 'February. The sound froze from the rock to the shore, for the first time since I was a girl.');
    yield say('maren', 'Ida’s launch can’t get through. I’ve been burning the store down a careful gallon at a time.');
    yield 1;
    const lamp = { x: PX, z: 165, on: false };
    sea.extra.push({ z: 165, draw(c, s) { const p = s.proj(lamp.x, 1, lamp.z); if (p) G.glow(c, p.x, p.y, lamp.on ? 30 : 8, 'rgba(255,220,150,1)', lamp.on ? 1 : 0.6); } });
    const flash = function* (pat) { for (const ch2 of pat) { lamp.on = true; A.flashTone(ch2 === '.' ? 0.3 : 0.9, 0); yield ch2 === '.' ? 0.3 : 0.9; lamp.on = false; yield 0.35; } };
    yield* flash('..-');
    yield say('tobi', 'I’m here.', { glyph: '· · —' });
    yield* flash('-.');
    yield say('tobi', 'Wait.', { glyph: '— ·' });
    yield say('maren', 'A lantern on the shore, coming down onto the ice. Dragging a sledge.');
    yield say('maren', 'He’s walking out. The fool is walking out.');
  });
  function drawIce(c, s, ice, T, spotZ) {
    const P = s.pal, HZc = Sea.proj.HZ + s.camY, W = 1280, H = 720;
    const yAt = z => s.proj(0, 0, z).y;
    const g = c.createLinearGradient(0, HZc, 0, H); g.addColorStop(0, `rgb(${P.seaFar.map(v => v | 0)})`); g.addColorStop(1, `rgb(${P.seaNear.map(v => v | 0)})`);
    c.fillStyle = g; c.fillRect(0, HZc, W, H - HZc);
    // cracks and pressure ridges
    c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 1; c.beginPath();
    for (const k of ice.cracks) { const a = s.proj(k[0], 0, k[1]), b = s.proj(k[0] + k[2], 0, k[1] + k[3]); if (a && b) { c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); } } c.stroke();
    // moon sheen
    if (s.moon) { const mx = s.moon.x; const sh = c.createLinearGradient(mx - 200, 0, mx + 200, 0); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(230,240,255,' + 0.12 * P.moon + ')'); sh.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = sh; c.fillRect(mx - 200, HZc, 400, H - HZc); }
    for (const sg of ice.segs) {
      const y0 = yAt(sg.z0), y1 = yAt(sg.z1);
      if (sg.type === 'lead') {
        const o = leadOpen(sg, ice.t), mid = (sg.z0 + sg.z1) / 2, half = (sg.z0 - sg.z1) / 2 * o;
        const ya = yAt(mid + half), yb = yAt(mid - half);
        c.strokeStyle = 'rgba(40,60,90,0.5)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, yAt(mid)); for (let x = 0; x <= W; x += 30) c.lineTo(x, yAt(mid) + Math.sin(x * 0.05 + sg.ph) * 1.5); c.stroke();
        if (o > 0.01) {
          c.fillStyle = 'rgba(8,16,30,0.92)'; c.beginPath(); c.moveTo(0, ya);
          for (let x = 0; x <= W; x += 24) c.lineTo(x, ya + Math.sin(x * 0.07 + sg.ph) * 1.2); for (let x = W; x >= 0; x -= 24) c.lineTo(x, yb + Math.sin(x * 0.05 + sg.ph * 2) * 1.5); c.fill();
          c.strokeStyle = 'rgba(150,180,220,' + 0.3 * o + ')'; c.beginPath(); for (let x = (s.t * 20) % 60; x < W; x += 60) { c.moveTo(x, (ya + yb) / 2); c.lineTo(x + 18, (ya + yb) / 2); } c.stroke();
        }
      } else if (sg.rev > 0.02) {
        const a = sg.rev;
        const p0 = s.proj(PX - 14, 0, sg.z0), p1 = s.proj(PX + 14, 0, sg.z1);
        c.fillStyle = 'rgba(40,70,110,' + 0.45 * a + ')'; c.beginPath(); c.ellipse((p0.x + p1.x) / 2, (y0 + y1) / 2, Math.abs(p1.x - p0.x) * 0.7, Math.abs(y1 - y0) * 0.6 + 2, 0, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(20,40,70,' + 0.8 * a + ')'; c.lineWidth = 1.5; c.beginPath();
        for (let i = 0; i < 7; i++) { const zz = sg.z0 - (sg.z0 - sg.z1) * (i / 6); const q = s.proj(PX - 10 + (i * 37 % 20), 0, zz), q2 = s.proj(PX - 4 + (i * 13 % 14), 0, zz - 2); c.moveTo(q.x, q.y); c.lineTo(q2.x, q2.y); } c.stroke();
      }
    }
    // the pool of light
    if (spotZ != null) {
      const r = 8, a = s.proj(PX - r, 0, spotZ), b = s.proj(PX + r, 0, spotZ), f = s.proj(PX, 0, spotZ + r), n = s.proj(PX, 0, spotZ - r);
      if (a && b && f && n) {
        c.save(); c.globalCompositeOperation = 'lighter';
        const cy = (f.y + n.y) / 2, rx = (b.x - a.x) / 2, ry = Math.max(3, (n.y - f.y) / 2);
        const gr = c.createRadialGradient(a.x + rx, cy, 0, a.x + rx, cy, rx); gr.addColorStop(0, 'rgba(255,230,180,0.6)'); gr.addColorStop(1, 'rgba(255,230,180,0)');
        c.setTransform(c.getTransform().scale(1, 1)); c.fillStyle = gr; c.beginPath(); c.ellipse(a.x + rx, cy, rx, ry, 0, 0, TAU); c.fill();
        const L0 = s.lantern(); const bg = c.createLinearGradient(L0.x, L0.y, a.x + rx, cy); bg.addColorStop(0, 'rgba(255,240,210,0.35)'); bg.addColorStop(1, 'rgba(255,240,210,0.06)');
        c.fillStyle = bg; c.beginPath(); c.moveTo(L0.x - 3, L0.y); c.lineTo(a.x + rx * 0.2, cy); c.lineTo(b.x - rx * 0.2, cy); c.lineTo(L0.x + 3, L0.y); c.fill();
        c.restore();
      }
    }
  }
  function drawWalker(c, s, T) {
    const p = s.proj(T.x, 0, T.z); if (!p) return;
    const k = Math.max(p.s, 1.2) * 1.6, t = s.t;
    if (T.fallT > 0) { const d = Math.min(1, (2.6 - T.fallT) * 3); c.fillStyle = '#121820'; c.beginPath(); c.arc(p.x, p.y - k * 1.2 * (1 - d * 0.6), k * 1.1, 0, TAU); c.fill(); c.strokeStyle = 'rgba(200,220,240,0.6)'; c.beginPath(); c.ellipse(p.x, p.y, k * 3, k * 0.8, 0, 0, TAU); c.stroke(); return; }
    const step = T.walking ? Math.sin(t * 9) : 0;
    c.save(); c.translate(p.x, p.y); c.strokeStyle = '#121820'; c.fillStyle = '#121820'; c.lineWidth = Math.max(1.5, k * 0.6); c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, -k * 4); c.lineTo(-step * k, 0); c.moveTo(0, -k * 4); c.lineTo(step * k, 0); c.stroke();
    c.fillRect(-k * 1.1, -k * 8, k * 2.2, k * 4.4); c.beginPath(); c.arc(0, -k * 9.2, k * 1.2, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(k, -k * 6); c.lineTo(k * 2.6, -k * 4.6); c.stroke();
    c.fillStyle = '#3a2a1a'; c.fillRect(k * 2, -k * 1.4 + 0, k * 4, k * 1.2);
    c.restore();
    G.glow(c, p.x + k * 2.6, p.y - k * 4.4, 14 + k * 3, 'rgba(255,210,140,1)', 0.8);
    if (T.shiver > 0) { c.fillStyle = 'rgba(220,235,255,0.6)'; c.font = 'italic 13px ' + G.FONT; c.textAlign = 'center'; }
  }
  ch.beats.push(function* () {
    const sea = iceSea('winter'); sea.setPal('winternight', 60); const ice = buildIce();
    const T = { x: PX, z: 165, walking: false, delayT: 0, fallT: 0, standT: 0, falls: 0, shiver: 0 };
    let spot = 160;
    sea.drawSurface = (c, s) => drawIce(c, s, ice, T, spot);
    sea.extra.push({ get z() { return T.z; }, draw: (c, s) => drawWalker(c, s, T) });
    const trust = S().trust, delay = L.clamp(0.15 + (5 - trust) * 0.1, 0.12, 1.1), walk = 3.6 + L.clamp(trust, 0, 8) * 0.2;
    let stepT = 0, done = false;
    G.iceState = { T, ice, leadOpen, walk, delay, spot: () => spot };
    G.ctrl = {
      down() {}, up() {},
      update(dt) {
        ice.t += dt;
        for (const sg of ice.segs) if (sg.type === 'thin') { const lit = Math.abs((sg.z0 + sg.z1) / 2 - spot) < 9; sg.rev = L.smooth(sg.rev, lit ? 1 : sg.rev * 0.98, lit ? 2.5 : 0.2, dt); }
        if (T.fallT > 0) { T.fallT -= dt; if (T.fallT <= 0) { T.z = T.back; spot = T.z - 1; } return; }
        if (G.input.down) spot = Math.max(24, T.z - 9, spot - (G.settings.patient ? 5 : 6.5) * dt);
        else if (spot < T.z - 1) spot = Math.min(T.z - 1, spot + 8 * dt);
        const ahead = T.z - spot;
        T.walking = false;
        if (ahead > 2.5) { T.delayT += dt; if (T.delayT > delay) { T.z = Math.max(spot + 1.5, T.z - walk * dt); T.walking = true; stepT -= dt; if (stepT <= 0) { A.step(); stepT = 0.42; } } }
        else T.delayT = 0;
        // hazards
        for (const sg of ice.segs) {
          if (T.z > sg.z0 || T.z < sg.z1) continue;
          if (sg.type === 'lead' && leadOpen(sg, ice.t) > 0.5) fall(sg.z0 + 3, 'The ice opened under him.', sg);
          else if (sg.type === 'thin') { if (!T.walking) { T.standT += dt; if (T.standT > 0.5 && Math.random() < dt * 4) A.ice(false); if (T.standT > 1.1) fall(sg.z0 + 2, 'He stopped on thin ice. It went.', sg); } else T.standT = Math.max(0, T.standT - dt); }
        }
        if (T.z <= 32) done = true;
      },
    };
    function fall(back, msg, sg) {
      (G.iceLog = G.iceLog || []).push([sg.type, sg.z0, Math.round(T.z)]);
      T.fallT = 2.6; T.back = back; T.falls++; T.standT = 0; A.ice(true); A.splash(0); G.shake(0.3); G.toast(msg, '#c8dcf0');
      if (sg.type === 'lead' && T.falls >= 2) sg.assist = 0.25;
      if (T.falls >= 3) ice.segs.forEach(s => { if (s.type === 'lead') s.assist = 0.35; });
    }
    G.hint('Hold to lead him with the light. Let go and he stops.');
    G.spawn(function* () {
      yield 12; G.hint(null);
      yield say('maren', 'The black lines are open water. They open and close as the floes breathe. He mustn’t be on one when it opens.', { wait: false });
      yield 25;
      yield say('maren', 'Dark patches where the light rests are thin ice. Don’t let him stand still on those.', { wait: false });
      yield 30;
      if (S().trust < 3) yield say('maren', 'He waits before every step, checking the ice himself. He doesn’t quite trust where I put the light.', { wait: false });
      else yield say('maren', 'He steps wherever the light goes, without looking. As if he’s never doubted it.', { wait: false });
    });
    yield G.until(() => done);
    G.ctrl = null; G.flag('iceFalls', T.falls);
    yield 1;
    yield say('maren', T.falls ? 'He came up the iron ladder soaked to the waist, ' + (T.falls > 1 ? 'shaking so hard he couldn’t speak.' : 'swearing at the cold.') : 'He came up the iron ladder with frost in his eyebrows and the sledge rope still in his fist.');
    G.remember(T.falls ? 'Tobi went through the ice ' + T.falls + (T.falls > 1 ? ' times' : ' time') + ' following your light.' : 'You walked Tobi across the ice without a misstep.');
  });
  // the lantern room: hold to tell him the truth, line by line
  ch.beats.push(function* () {
    const room = new RoomScene(); G.scene = room; room.gap = L.clamp(1 - S().trust / 10, 0.1, 1);
    A.setAmb({ sea: 0, surf: 0, wind: 0.3, rain: 0, room: 0.6 }); G.hud.oil = false; G.hud.code = false;
    A.setMusic({ root: 47, prog: [[0, 7, 12, 16], [-3, 4, 9, 12]], bar: 12, tempo: 50, pluck: 0.12, padType: 'triangle', cutoff: 800 });
    yield G.fadeTo(0, 2);
    yield say('maren', 'Fifteen years since he was last up these stairs. He touches the lens like it might be hot.');
    yield say('tobi', 'It’s smaller than I remember. Everything is.');
    if (F().saidSorry) yield say('tobi', 'I meant it. In the fog. The word.');
    yield say('tobi', 'I want to ask you about that night. Then I’ll never ask again.');
    yield say('tobi', 'Why did the light go out, Mare?');
    const lines = [
      'It didn’t go out because I fell asleep.',
      'Father flashed me from the boat. Find him. Light him.',
      'I swung the lamp out onto you. I held it there until my arms gave, and then I held it again.',
      'There was one can of oil, Tobi. I burned it on you.',
      'When he turned for home, there was nothing left to light him with.',
      'It was you or him. I chose you.',
    ];
    G.hint('Hold to tell him. Let go to stop.');
    let told = 0, acc = 0, stopped = false, idle = 0;
    G.ctrl = { down() {}, up() { if (told > 0) stopped = true; } };
    const fragile = S().trust < 3;
    while (!stopped && told < lines.length) {
      if (G.input.down) { acc += G.dt; idle = 0; G.hint(null); room.glow = L.smooth(room.glow, 0.5 + told * 0.1, 3, G.dt); room.mLean = L.smooth(room.mLean, 1, 3, G.dt); }
      else { idle += G.dt; if (told === 0 && idle > 16) break; }
      const need = (told + 1) * 2.6;
      if (acc >= need) { told++; say('maren', lines[told - 1], { wait: false, read: 30 }); A.heartbeat(70 + told * 10); if (fragile && told >= 3) { room.tTurn = Math.min(1, room.tTurn + 0.3); room.tShake = 0.3 + 0.15 * told; } else room.tLean = Math.min(1, told * 0.18); }
      G.hud.custom = c => { const k = (acc - (told) * 2.6) / 2.6; if (!G.input.down || told >= 6) return; c.save(); c.strokeStyle = 'rgba(255,230,180,0.7)'; c.lineWidth = 3; c.beginPath(); c.arc(640, 640, 16, -Math.PI / 2, -Math.PI / 2 + TAU * L.clamp(k, 0, 1)); c.stroke(); c.restore(); };
      yield null;
    }
    G.hud.custom = null; G.hint(null); G.ctrl = null; A.heartbeat(0); G.clearCap();
    yield 1.5;
    const truth = told === 0 ? 'none' : told <= 3 ? 'partial' : told < 6 ? 'most' : 'full';
    G.flag('truth', truth); G.flag('toldLines', told);
    room.tShake = 0;
    if (truth === 'none') {
      yield say('maren', 'I didn’t say anything. I watched the lens.');
      yield say('tobi', 'All right. All right.');
      yield say('tobi', 'I don’t blame you any more. For the light. I wanted to say that up here, where he could hear it.');
      G.add('trust', 1); G.add('peace', -1); room.tLean = 0.4;
      G.remember('In the lantern room you let Tobi forgive you for something you never did.');
    } else if (truth === 'partial') {
      yield say('tobi', 'Then why did it go dark? If you were awake. Why did it go dark?');
      yield say('maren', 'I didn’t answer. He didn’t ask again. He’d promised.');
      G.add('trust', 0.5); room.tLean = 0.3;
      G.remember('You told Tobi part of the truth about the night on the Teeth.');
    } else if (truth === 'most') {
      yield say('tobi', 'On me. The whole can. On me.');
      yield 1.5;
      yield say('tobi', 'You never said. Fifteen years and you never said.');
      G.add('trust', 1.5); G.add('peace', 1); room.tLean = 0.6;
      G.remember('You told Tobi the light went to him, that night.');
    } else if (fragile) {
      room.tStand = 1; room.tTurn = 1;
      yield say('tobi', 'So it was me. It was always me. I took the dinghy, and you had to choose, and he’s dead.');
      yield say('tobi', 'I’ve hated you for fifteen years for something you did for me.');
      yield say('maren', 'He went down the stairs. I heard the door, and then nothing, and then his lantern going back across the ice.');
      G.add('trust', -2); G.add('peace', 1); G.flag('tobiLeftAngry', true); room.tobi = false;
      G.remember('You told Tobi the whole truth before he was ready. He walked back across the ice alone.');
    } else {
      room.tShake = 0;
      yield 1;
      yield say('tobi', 'I’ve hated you for fifteen years for something you did for me.');
      yield 2;
      yield say('tobi', 'Mare.');
      yield say('maren', 'He put his head on my shoulder like he did when he was six and the foghorn scared him. We sat there till the lamp needed trimming.');
      G.add('trust', 3); G.add('peace', 2); room.gap = 0; room.tLean = 1;
      G.remember('You told Tobi the whole truth in the lantern room. He stayed.');
    }
  });
  ch.beats.push(function* () {
    const room = new RoomScene(); G.scene = room; room.gap = L.clamp(1 - S().trust / 10, 0, 1); room.tobi = !F().tobiLeftAngry;
    A.setAmb({ room: 0.6, wind: 0.3 });
    const reserve = Math.round(Math.min(140, S().oil * 0.5));
    if (room.tobi) {
      yield say('tobi', 'There’s another thing. Pip’s got a cough that won’t shift. The stove eats oil and there’s none in the village till the ice goes.');
      yield say('maren', 'My reserve. ' + reserve + ' gallons. Fifteen years of never letting it fall below half.');
    } else {
      yield say('maren', 'In the morning there was a note on the sledge, in Pip’s handwriting. DAD SAYS THE STOVE IS EMPTY. I HAVE A COUGH.');
      yield say('maren', 'My reserve. ' + reserve + ' gallons. Fifteen years of never letting it fall below half.');
    }
    G.hud.oil = true;
    G.hint('Hold to give him the reserve — or keep it for the light');
    let k = 0, t = 0;
    G.ctrl = { down() {}, up() {} };
    G.hud.custom = c => { if (k <= 0) return; c.save(); c.strokeStyle = 'rgba(255,224,160,0.85)'; c.lineWidth = 4; c.beginPath(); c.arc(640, 560, 26, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke(); c.restore(); };
    while (k < 1 && t < 14) { t += G.dt; if (G.input.down) k = Math.min(1, k + G.dt / 1.6); else k = Math.max(0, k - G.dt * 1.5); yield null; }
    G.hud.custom = null; G.hint(null); G.ctrl = null;
    if (k >= 1) {
      G.add('oil', -reserve); G.add('trust', 1.5); G.add('pip', 1); G.flag('gaveOil', reserve); A.cadence(true);
      G.toast('−' + reserve + ' gallons', '#ffd0a0');
      yield say('maren', room.tobi ? 'I helped him lash the drums onto the sledge. He didn’t thank me. He didn’t need to.' : 'I dragged the drums across the ice myself at first light, and left them on the slip.');
      G.remember('You gave your oil reserve to Tobi’s family in the freeze.');
    } else {
      yield say('maren', 'I kept it. The light comes first. Father would have said so. I said so.');
      if (room.tobi) { yield say('tobi', 'Aye. The light.'); G.add('trust', -0.5); }
      G.remember('You kept your oil reserve for the light.');
    }
    yield G.fadeTo(1, 3);
  });
  G.chapters.push(ch);
})();

// ======================= VIII. TWO LIGHTS =======================
(function () {
  'use strict';
  const A = window.Audio2, TAU = Math.PI * 2;
  const say = (w, t, o) => G.say(w, t, o);
  const S = () => G.st.stats, F = () => G.st.flags;
  const ch = {
    n: 8, title: 'Two Lights', when: 'Harrow Rock — March', twist: 'Your light blinds you. Stay dark to see her.',
    music: { root: 49, prog: [[0, 3, 7, 14], [-4, 3, 8, 12], [-2, 5, 10, 14], [-5, 2, 7, 11]], bar: 7, tempo: 72, pluck: 0.3, cutoff: 800 },
    beats: [],
  };
  function nightSea() {
    const sea = G.seaScene({ pal: 'night', moon: { x: 1120, y: 70, r: 14, phase: 0.7 }, weather: { cloud: 0.75, swell: 0.55, wind: 0.5 }, theta: -1.3, seed: 81 });
    sea.rot = TAU / 9; sea.sightTime = 9; sea.driftRate = 3;
    A.setAmb({ sea: 0.7, surf: 0.4, wind: 0.5, rain: 0, room: 0 });
    G.hud.oil = true; G.hud.code = true;
    return sea;
  }
  ch.beats.push(function* () {
    const sea = nightSea(); G.fade = 1; G.nightOil = 0;
    G.ctrl = G.Ctrl.shutter(sea, { rate: 1.0 });
    yield* G.card(ch);
    yield G.fadeTo(0, 2);
    yield say('maren', 'March. The ice went out in a single night, groaning like cattle.');
    yield say('maren', 'Three weeks until the Board’s men come with their automatic lamp.');
    const lin = sea.addBoat({ name: 'Linnet', state: 'anchor', x: -190, z: 100, cabin: [60, 110, 90], noArc: true });
    yield 2;
    yield sea.flashWord(lin, '...');
    G.learn('HELP');
    yield say('tobi', 'HELP.', { glyph: '· · ·' });
    yield sea.flashWord(lin, '.-.--');
    yield say('tobi', 'Pip. Gone. The dinghy’s gone from the slip.', { glyph: '· — · — —' });
    yield say('maren', 'She’d said she wanted to bring me something before the light went automatic. She’s nine. She thinks the sea is a road.');
    yield say('maren', 'The ebb runs straight out past the point. Straight onto the Teeth.');
  });
  ch.beats.push(function* () {
    const sea = nightSea();
    G.nightOil = G.nightOil || 0;
    const base = G.Ctrl.shutter(sea, { rate: 1.0 }); G.ctrl = base;
    // night eyes: your own light blinds you
    sea.eyes = 1;
    sea.eyesFor = () => Math.pow(sea.eyes, 1.6);
    sea.preBeam = (c) => { const a = 0.55 * (1 - sea.eyes); if (a > 0.01) { c.fillStyle = 'rgba(0,0,4,' + a + ')'; c.fillRect(0, 0, 1280, 720); } };
    // Pip's dinghy, drifting on the ebb
    const pip = sea.addBoat({ name: 'Pip', kind: 'dinghy', state: 'drift', x: 30, z: 236, size: 0.8, lamp: 0.18, crew: 1, noArc: true, noWreck: true, hull: [200, 196, 186], lampCol: 'rgba(255,214,150,1)' });
    const tgt = [64, 96]; const dd = Math.hypot(tgt[0] - pip.x, tgt[1] - pip.z), dur = G.settings.patient ? 160 : 125;
    pip.vx = (tgt[0] - pip.x) / dur; pip.vz = (tgt[1] - pip.z) / dur;
    const lin = sea.addBoat({ name: 'Linnet', state: 'anchor', x: -190, z: 100, speed: 9, cabin: [60, 110, 90], noArc: true, label: null });
    // searching boats with lanterns: decoys
    const decoys = [[-120, 220], [140, 260], [-40, 320]].map(([x, z], i) => { const b = sea.addBoat({ name: 'search' + i, state: 'anchor', x, z, speed: 4, noArc: true, lamp: 0.5 }); b.wander = i; return b; });
    const words = G.st.pipWords.slice();
    const pats = words.map(w => F()['pipWrong_' + w] || L.WORDS[w]);
    let seen = null, know = 0, target = null, rescued = false, onRock = false, litPip = 0, firstLit = true;
    const S2 = { mercy: false };
    G.spawn(function* () { // Pip signals with what she has
      yield 4;
      let i = 0;
      while (!rescued) {
        if (pats.length) { const p = pats[i++ % pats.length]; yield sea.flashWord(pip, p, { unit: 0.3 }); }
        else { const n = 2 + (Math.random() * 4 | 0); for (let k = 0; k < n; k++) { pip.flashQ.push({ on: true, d: 0.2 + Math.random() * 0.6 }); pip.flashQ.push({ on: false, d: 0.2 + Math.random() * 0.4 }); } yield () => !pip.flashQ.length; }
        yield 3.5 + Math.random() * 2;
      }
    });
    G.spawn(function* () { while (!rescued) { for (const d of decoys) { if (!d.flashQ.length && Math.random() < 0.01) { const n = 1 + (Math.random() * 3 | 0); for (let k = 0; k < n; k++) { d.flashQ.push({ on: true, d: 0.15 + Math.random() * 0.8 }); d.flashQ.push({ on: false, d: 0.3 }); } } d.moveTo = [d.x + Math.sin(sea.t * 0.2 + d.wander) * 5, d.z + Math.cos(sea.t * 0.17 + d.wander) * 5]; } yield null; } });
    G.hud.custom = c => {
      if (seen && sea.t - seen.t < 12) {
        const p = sea.proj(seen.x, 0, seen.z); if (!p) return; const a = Math.max(0, 1 - (sea.t - seen.t) / 12);
        c.save(); c.globalAlpha = a * 0.8; c.strokeStyle = 'rgba(255,220,170,0.8)'; c.setLineDash([4, 5]); c.lineWidth = 1.5; c.beginPath(); c.arc(p.x, p.y - 8, 18, 0, TAU); c.stroke(); c.setLineDash([]);
        c.font = 'italic 14px ' + G.FONT; c.fillStyle = '#ffe0b0'; c.textAlign = 'center'; c.fillText(seen.label, p.x, p.y - 32); c.restore();
      }
      c.save(); c.font = 'italic 14px ' + G.FONT; c.fillStyle = 'rgba(220,225,240,0.8)'; c.textAlign = 'left'; c.fillText('night eyes', 40, 590); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(120, 584, 120, 5); c.fillStyle = '#c8d8ff'; c.fillRect(120, 584, 120 * sea.eyes, 5); c.restore();
    };
    G.hint('Stay dark and watch for her lamp');
    G.spawn(function* () {
      yield 14; G.hint(null);
      yield say('maren', 'Every boat in Saltmouth is out with a lantern. She’ll be the one that talks.', { wait: false });
    });
    let tick = 0, dry = 0;
    while (!rescued) {
      const dt = G.dt; tick += dt;
      sea.eyes = sea.open ? Math.max(0, sea.eyes - dt * 2.6) : Math.min(1, sea.eyes + dt * 0.42);
      // seeing her flash
      if (!pats.length && tick > 45 && !S2.mercy) { S2.mercy = true; say('maren', 'Every lamp out there is holding station but one. One keeps sliding toward the Teeth on the ebb. That one.', { wait: false }); }
      if (pip.flashOn && sea.eyes > 0.45 && !sea.beamOnBoat(pip) && (pats.length || S2.mercy)) {
        const lab = pats.length ? (pats.some((p, i) => p !== L.WORDS[words[i]]) ? 'Pip — her not-quite word' : 'Pip — ' + words.join(' / ')) : 'a lamp, waving';
        if (!seen || sea.t - seen.t > 1) { if (!seen) A.motif('pip', 0.05); seen = { x: pip.x, z: pip.z, t: sea.t, label: lab }; }
      }
      // lighting her shows Tobi where she is
      if (sea.beamOnBoat(pip)) { know = 1; target = [pip.x - 4, pip.z + 4]; litPip += dt; if (firstLit) { firstLit = false; G.toast('Tobi has seen her — he turns toward the light', '#ffe0a0'); } }
      if (sea.beamOnBoat(lin)) lin.sight = 1;
      know = Math.max(0, know - dt / (G.settings.patient ? 10 : 7));
      if (target && know > 0) { lin.speed = 3 + 6 * know; lin.moveTo = target; } else { lin.moveTo = null; }
      // she reaches the rocks
      if (!onRock && pip.z <= 98) { onRock = true; pip.vx = 0; pip.vz = 0; pip.state = 'anchor'; A.crash(0.3); G.shake(0.3); G.flag('pipHurt', true); G.toast('The dinghy is on the Teeth. Her lamp is still moving.', '#ff9a80'); }
      if (Math.hypot(lin.x - pip.x, lin.z - pip.z) < 9) rescued = true;
      if (G.st.stats.oil <= 0) { dry += dt; if (dry > 5) { dry = -99; G.add('oil', 30); yield say('maren', 'The tank ran dry. I broke the seal on the last drum in the store with a hammer.', { wait: false }); } }
      yield null;
    }
    pip.remove = true; lin.crew = 2; lin.moveTo = [-40, 60]; lin.speed = 6;
    G.flag('pipFound', true); G.add('trust', 2); G.add('pip', 2);
    G.hud.custom = null; sea.preBeam = null;
    A.cadence(true); A.motif('pip');
    yield say('maren', 'His lantern and hers, in the same place. Then one lantern.');
    G.remember(F().pipHurt ? 'Pip’s dinghy struck the Teeth, but Tobi found her by your light.' : 'You found Pip in the dark by her own lamp, and lit her for Tobi.');
    G.ctrl = G.Ctrl.shutter(sea, { rate: 1.0 });
    yield 4;
  });
  ch.beats.push(function* () {
    const sea = nightSea(); sea.setPal('dawn', 14); sea.alwaysOpen = false; sea.open = false;
    G.ctrl = null; G.morse.on = false;
    const lin = sea.addBoat({ name: 'Linnet', state: 'anchor', x: -30, z: 60, cabin: [60, 110, 90], noArc: true, crew: 2 });
    yield 2;
    if (F().pipHurt) yield say('maren', 'She’d cut her hands on the rocks and lost her shoes. She was holding something wrapped in oilcloth, and she wouldn’t let go of it.');
    else yield say('maren', 'She was soaked and furious and holding something wrapped in oilcloth, and she wouldn’t let go of it.');
    const pw = G.st.pipWords;
    if (pw.length) {
      const w = pw.indexOf('GOODNIGHT') >= 0 ? 'GOODNIGHT' : pw[0];
      yield sea.flashWord(lin, F()['pipWrong_' + w] || L.WORDS[w]);
      yield say('pip', w === 'GOODNIGHT' ? 'Goodnight, she flashed at me, with Tobi’s lamp. It was nearly morning.' : 'She flashed ' + w + ' at me with Tobi’s lamp, over and over, until he took it off her.');
    }
    yield say('tobi', 'She says it’s for you. She won’t say what. She says it’s for the last night.');
    A.cadence(true);
    yield G.fadeTo(1, 3);
  });
  G.chapters.push(ch);
})();

// ======================= IX. THE LAST LIT NIGHT =======================
(function () {
  'use strict';
  const A = window.Audio2, TAU = Math.PI * 2;
  const say = (w, t, o) => G.say(w, t, o);
  const S = () => G.st.stats, F = () => G.st.flags;
  const ch = {
    n: 9, title: 'The Last Lit Night', when: 'Harrow Rock — the thirty-first of March', twist: 'Everything you know. Burn it all.',
    music: { root: 50, prog: [[0, 4, 7, 14], [-5, 2, 7, 11], [-3, 4, 9, 12], [-7, 0, 4, 11], [0, 4, 7, 12], [-5, 2, 7, 14]], bar: 6, tempo: 80, pluck: 0.42, cutoff: 1100 },
    beats: [],
  };
  function lastSea(pal) {
    const sea = G.seaScene({ pal: pal || 'night', moon: { x: 640, y: 92, r: 30 }, weather: { cloud: 0.15, swell: 0.3, wind: 0.15 }, theta: -1.2, seed: 91 });
    sea.rot = TAU / 8; sea.sightTime = 14; sea.driftRate = 2;
    A.setAmb({ sea: 0.55, surf: 0.25, wind: 0.15, rain: 0, room: 0 });
    G.hud.oil = true; G.hud.code = true;
    return sea;
  }
  ch.beats.push(function* () {
    const sea = lastSea('dusk'); sea.lampOn = false; G.fade = 1; G.nightOil = null;
    yield* G.card(ch);
    yield G.fadeTo(0, 2);
    sea.setPal('night', 40);
    const launch = sea.addBoat({ name: 'launch', state: 'anchor', x: -160, z: 70, size: 1.1, speed: 14, hull: [60, 70, 60], cabin: [200, 190, 160], noArc: true, lamp: 0.6 });
    launch.moveTo = [-26, 34];
    yield say('maren', 'The last night. The Board’s tender will be at the rock by ten tomorrow.');
    yield G.until(() => Math.hypot(launch.x + 26, launch.z - 34) < 2, 14);
    yield say('ida', 'Every drum I had left. Burn it all tonight. Nobody’s going to count it after.');
    G.add('oil', 220); G.toast('+220 gallons', '#ffe0a0');
    if (F().gaveOil) yield say('ida', 'The Board\u2019s inspector went through the ledger last week. Asked where ' + F().gaveOil + ' gallons of reserve went in February. I told him the ice took it.');
    else if (F().tobiLeftAngry) yield say('ida', 'Your brother\u2019s been in the Anchor every night since the thaw. Not drinking. Just sitting. You might row over.');
    yield say('ida', 'And look sharp at moonrise. The whole harbour’s coming out.');
    launch.moveTo = [-300, 90];
    sea.lampOn = true;
  });
  ch.beats.push(function* () {
    const sea = lastSea(); G.nightOil = G.nightOil || 0;
    G.ctrl = G.Ctrl.shutter(sea, { rate: 0.5 });
    const count = Math.round(4 + S().village * 0.6);
    const names = ['Gannet', 'Cormorant', 'Brisk', 'Saltash', 'Dora May', 'Puffin', 'Hope', 'Marigold', 'Merrow', 'Kittiwake'];
    const list = [];
    for (let i = 0; i < count; i++) list.push({ t: i * 5.5, route: ['east', 'west', 'north'][i % 3], name: names[i % names.length], sail: [[170, 140, 110], [140, 150, 170], [200, 190, 150], [190, 120, 110]][i % 4], sightTime: 999, driftRate: 0, sight: 1 });
    if (F().savedKittiwake) list[Math.min(list.length - 1, 3)].name = 'Kittiwake';
    yield say('maren', count >= 9 ? 'Every boat in Saltmouth. Every single one, with every lamp lit.' : count >= 7 ? 'Most of the fleet came out. Not all. Some of them had reasons.' : 'A handful of boats came out. The ones whose crews still spoke to me.', { wait: false });
    let answered = 0;
    const tr = G.fleet(sea, list, { boat: { speed: 10 } });
    G.hint('Light each boat as it salutes you');
    G.spawn(function* () { // every boat flashes as it passes; light it while it does and it counts as an answer
      const done = new Set();
      while (true) {
        for (const b of tr.boats) {
          if (done.has(b) || b.state !== 'sail') continue;
          if (b.z < 220 && !b.saluting) { b.saluting = true; const w = ['GOODNIGHT', 'HERE', 'YES'][b.name.length % 3]; sea.flashWord(b, L.WORDS[w], { unit: 0.4 }); b.salT = 0; b.label = w.toLowerCase(); }
          if (b.saluting) { b.salT += G.dt; if (sea.beamOnBoat(b)) { done.add(b); answered++; b.thanksT = 2; A.chime(answered); b.label = null; } else if (b.salT > 14) { done.add(b); b.label = null; } }
        }
        yield null;
      }
    });
    G.spawn(function* () {
      yield 18; G.hint(null);
      if (F().savedKittiwake) yield say('ned', 'Ned Pell, on the Kittiwake, standing on the wheelhouse roof with a lantern in each hand.', { wait: false });
      else yield say('ned', 'Ned Pell, in a borrowed punt, standing up to wave both arms. Ida shouting at him to sit down.', { wait: false });
    });
    yield tr.waiter();
    G.hint(null);
    G.flag('saluted', answered);
    yield say('maren', answered >= count - 1 ? 'I answered every one of them.' : 'I answered ' + answered + ' of them. The rest went by in the dark.');
    G.remember('On the last night, ' + count + ' boats came out to salute the light. You answered ' + answered + '.');
  });
  ch.beats.push(function* () {
    const sea = lastSea(); G.nightOil = G.nightOil || 0;
    G.morse.on = true;
    const lin = sea.addBoat({ name: 'Linnet', path: [[-80, 400], [-30, 220], [-22, 190]], speed: 12, sightTime: 999, driftRate: 0, cabin: [60, 110, 90], noArc: true, crew: 2, label: 'the Linnet' });
    const base = G.Ctrl.shutter(sea, { rate: 0.5 });
    const stop = { parked: false, last: 0, left: -9 };
    G.ctrl = {
      down() { base.down(); stop.last = G.gt; }, up(d) { base.up(d); stop.last = G.gt; }, cancel() { base.cancel(); },
      update(dt) {
        base.update(dt); if (lin.state !== 'anchor') return;
        const b = Math.atan2(lin.x, lin.z);
        if (!stop.parked && sea.open && Math.abs(L.angDiff(sea.theta, b)) < 0.14 && G.gt - stop.left > 1.5) { stop.parked = true; sea.beamMode = 'fixed'; sea.theta = b; A.crank(); stop.last = G.gt; }
        if (stop.parked && !G.input.down && !G.morse.syms.length && G.gt - stop.last > G.gapS() + 0.6) { stop.parked = false; stop.left = G.gt; sea.beamMode = 'auto'; }
      },
    };
    G.morse.target = () => lin.state === 'anchor' && sea.beamOnBoat(lin);
    yield G.until(() => lin.state !== 'sail', 40); lin.state = 'anchor';
    yield say('maren', 'The Linnet came last, the way Tobi always did, so he could watch everyone else go in.');
    yield sea.flashWord(lin, '..-');
    yield say('tobi', 'I’m here.', { glyph: '· · —' });
    if (F().pipFound) { yield sea.flashWord(lin, '.-.-'); yield say('pip', 'Pip unwraps the oilcloth parcel on the foredeck: a jar with a candle in it, and a mirror glued behind, so it shines one way. Her own lighthouse.'); }
    if (S().trust < 3) {
      yield sea.flashWord(lin, '--');
      yield say('tobi', 'Goodnight, Mare.', { glyph: '— —' });
      G.flag('askedHome', false);
      const r = yield G.ask({ target: lin, words: null, time: 20, label: '' });
      if (r) yield say('maren', 'I flashed ' + r + '. He was already turning for the harbour.');
      else yield say('maren', 'I let him go in. I’d let him go in before.');
      G.flag('finalAnswer', null);
    } else {
      yield say('tobi', 'I made another word. For tonight. Short, long, long.', { glyph: '· — —' });
      G.learn('HOME');
      yield say('maren', 'Come home.');
      if (F().pipAskedHome) yield say('maren', 'Pip asked me for that word, on the day of the mirror. I told her there wasn’t one.');
      yield 1;
      yield sea.flashWord(lin, '.--');
      yield say('tobi', 'Home?', { glyph: '· — —  ?' });
      G.flag('askedHome', true);
      G.hint('Catch him with the beam, then answer — any word you know, or none');
      const r = yield G.ask({ target: lin, words: ['YES', 'HOME', 'HERE', 'WAIT', 'NO', 'GOODNIGHT', 'SORRY', 'HELP'], time: 45, label: 'his last question', missMsg: 'He can’t see it — catch him with the beam first.' });
      G.hint(null);
      G.flag('finalAnswer', r);
      if (r === 'YES' || r === 'HOME') { yield sea.flashWord(lin, '..-'); yield say('maren', 'He answered with the first word Father ever taught us.'); }
      else if (r === 'HERE') yield say('maren', 'I’m here. He knew what I meant. I’d always be here.');
      else if (r === 'WAIT') yield say('maren', 'Not yet. He flashed back one short. Yes. All right. He’d wait.');
      else if (r) yield say('maren', r + '. He was quiet for a long time. Then he flashed goodnight.');
      else yield say('maren', 'I didn’t answer. The beam went round and round.');
    }
    G.flag('ending', L.resolveEnding(G.st, F().finalAnswer));
    // burn it all
    G.morse.on = false; G.morse.target = null;
    lin.state = 'sail'; lin.path = [[lin.x, lin.z], [-120, 110], [-260, 96]]; lin.s = 0; lin.segs = null; sea.boats.splice(sea.boats.indexOf(lin), 1); sea.addBoat(Object.assign(lin, { route: null }));
    sea.beamMode = 'auto';
    yield say('maren', 'There was still oil in the tank. More than I’d ever let myself burn in one night.');
    G.hint('Hold it open. As long as you like.');
    G.ctrl = G.Ctrl.shutter(sea, { rate: 0.6 });
    let held = 0, t = 0, k = 0;
    sea.post = c => { if (k < 0.01) return; const L0 = sea.lantern(); G.glow(c, L0.x, L0.y, 260 + 420 * k, 'rgba(255,214,150,1)', 0.45 * k); G.glow(c, 640, 250, 900, 'rgba(255,200,140,1)', 0.12 * k); };
    while (t < 32) {
      t += G.dt; const on = G.input.down && sea.open;
      if (on) held += G.dt;
      k = L.smooth(k, on ? 1 : 0, on ? 0.5 : 1.2, G.dt);
      sea.beamScale = 1 + 1.4 * k; sea.power = 1 + 0.5 * k; sea.rot = TAU / 8 * (1 + 0.8 * k); A.musicLevel(1 + 0.4 * k);
      if (held > 18 && t > 20) break; yield null;
    }
    sea.rot = TAU / 8;
    G.hint(null);
    G.flag('burned', Math.round(held));
    yield say('maren', held > 8 ? 'The brightest Harrow Light has ever been. They said in Saltmouth you could read a newspaper on the slip.' : 'I couldn’t do it. Fifteen years of counting. I let it go round the way it always had.');
    sea.setPal('dawn', 12);
    yield 6;
    yield G.fadeTo(1, 3);
  });
  G.chapters.push(ch);
})();

// ======================= EPILOGUE: LET GO =======================
(function () {
  'use strict';
  const A = window.Audio2, TAU = Math.PI * 2;
  const say = (w, t, o) => G.say(w, t, o);
  const S = () => G.st.stats, F = () => G.st.flags;
  const ch = {
    n: 10, title: 'Let Go', when: 'April', twist: 'The light doesn’t need you any more.',
    music: { root: 50, prog: [[0, 7, 14, 16], [-3, 4, 9, 12], [-7, 0, 4, 11], [-5, 2, 7, 14]], bar: 10, tempo: 52, pluck: 0.18, padType: 'triangle', cutoff: 900 },
    beats: [],
  };
  ch.beats.push(function* () {
    const sea = G.seaScene({ pal: 'dawn', moon: null, weather: { cloud: 0.3, swell: 0.25, wind: 0.1 }, theta: 0.2, seed: 101 });
    sea.lampOn = false; G.fade = 1; G.hud.oil = false; G.hud.code = false; G.ctrl = null; G.morse.on = false;
    A.setAmb({ sea: 0.5, surf: 0.2, wind: 0.1, rain: 0, room: 0 });
    yield* G.card(ch);
    yield G.fadeTo(0, 3);
    yield say('maren', 'They put the new lamp in before noon. It turns itself. It lights itself at dusk and puts itself out at dawn.');
    yield say('maren', 'It doesn’t need anyone to decide anything.');
    yield say('maren', 'I went up one last time, out of habit, and put my hand on the shutter lever.');
    // the reel plays only while you don't press
    const log = G.st.log.length ? G.st.log.slice() : [{ t: 'You kept the light.' }];
    G.hint('Let go.');
    G.ctrl = { down() {}, up() {} };
    let i = 0, t = 0, pressedOnce = false;
    while (i < log.length) {
      if (G.input.down) { if (!pressedOnce || !G.cap || G.cap.text !== 'Still holding on.') say('sys', 'Still holding on.', { wait: false, read: 0.5 }); pressedOnce = true; t = 0; yield null; continue; }
      if (t === 0) { G.hint(null); say('sys', log[i].t, { wait: false, read: 2.6 }); }
      t += G.dt;
      if (t > 4.2 + log[i].t.length * 0.035) { i++; t = 0; }
      yield null;
    }
    G.ctrl = null; G.hint(null);
    yield G.fadeTo(1, 2.5);
  });
  // the ending
  ch.beats.push(function* () {
    const e = F().ending || L.resolveEnding(G.st, F().finalAnswer);
    let sea;
    if (e === 'keeper') { sea = G.seaScene({ pal: 'day', moon: null, weather: { cloud: 0.3, swell: 0.2 }, seed: 102 }); sea.lampOn = false; }
    else if (e === 'springtide') { sea = G.seaScene({ pal: 'dawn', moon: null, weather: { cloud: 0.4, swell: 0.2 }, seed: 103 }); sea.lampOn = false; }
    else { sea = G.seaScene({ pal: 'night', moon: { x: 980, y: 110, r: 22 }, weather: { cloud: 0.2, swell: 0.3, wind: 0.15 }, seed: 104 }); sea.alwaysOpen = true; sea.rot = TAU / 8; }
    sea.keeper = e === 'keeper'; G.ctrl = null; G.hud.oil = false; G.hud.code = false;
    A.setAmb({ sea: 0.5, surf: 0.2, wind: 0.1 });
    yield G.fadeTo(0, 3);
    const tell = function* (lines) { for (const l of lines) yield say('maren', l); };
    if (e === 'home' || e === 'ssl') {
      sea.extraLights = (c, hy, cx) => { const on = Math.floor(sea.t * 2.2) % 6; const pat = [1, 0, 1, 0, 1, 1]; if (pat[on]) G.glow(c, 300 + cx, hy - 20, 16, 'rgba(255,220,150,1)', 1); if (e === 'ssl' && pat[on]) for (const w of sea.windows) G.glow(c, w.x + cx, hy + w.y, 12, 'rgba(255,220,150,1)', 0.9); };
      yield* tell(['I live in the Corran cottage now, in the room over the slip.', 'Every night at dusk the light comes on by itself. And every night Pip stands at the window with her jar lantern and flashes at it.', 'Short. Short. Long.', 'The light doesn’t answer. It can’t. So I do, from the porch, with Father’s old hand lamp.']);
      if (e === 'ssl') yield* tell(['On the first night, the whole harbour did it with her. Every window on the slip. Short, short, long.', 'I’m here.']);
      if (F().truth !== 'full' && F().truth !== 'most') yield say('maren', 'Some nights I nearly tell him the rest. Some nights I think he knows.');
    } else if (e === 'keeper') {
      yield* tell(['The Board needed someone to keep the automatic lamp in oil and clear the gulls off the glass. I said I knew someone.', 'I live on the rock still. On Sundays the Linnet comes out, and Pip runs up the stairs before the rope’s even tied.', 'She keeps the codebook now. She’s added eleven words. Most of them are rude.']);
    } else if (e === 'springtide') {
      const lin = sea.addBoat({ name: 'Linnet', state: 'anchor', x: -30, z: 80, cabin: [60, 110, 90], noArc: true, crew: 2 });
      yield* tell(['I asked for one more season. The Board said no. I stayed anyway, as a lodger in my own lighthouse, and they let me.', 'Every morning the Linnet is anchored off the point when I come down. He never says anything. He just waits.', 'One of these mornings I’ll get in the boat.']);
    } else if (e === 'openwater') {
      const o = sea.addBoat({ name: 'Orra', kind: 'steamer', path: [[-200, 120], [40, 200], [200, 460]], speed: 6, size: 1.4, noArc: true, sightTime: 999, driftRate: 0 });
      yield* tell(['I took the Orra south the next morning. I had a sister’s address in a city I’d never seen, and fifteen years of wages.', 'As we passed the point, a lamp on the slip flashed two long. Goodnight.', 'I didn’t have a lamp. I raised my hand, in case.']);
    } else {
      sea.keeper = false;
      yield* tell(['I left on the Board’s tender. Nobody came down to the slip.', 'The light turns by itself now. It’s very regular. It never hesitates and it never chooses.', 'Some nights I think about the Linnet, anchored off the point in the dark, waiting three turns of the beam.']);
    }
    yield 2;
    G.flag('endingShown', e);
    G.st.flags.complete = true; G.saveNow();
    const found = G.settings.endings = (G.settings.endings || []).filter(k => L.ENDINGS[k]); if (found.indexOf(e) < 0) found.push(e); G.saveSettings();
    const HINTS = { home: 'One ending: answer his last question the way he hopes.', keeper: 'One ending: there is a word for staying exactly where you are.', springtide: 'One ending: there is a word for \u201cnot yet\u201d.', openwater: 'One ending: tell him no \u2014 or tell him nothing.', automatic: 'One ending happens if, by the last night, he no longer trusts you enough to ask.', ssl: 'One ending needs everything: the stranger answered, both boats saved, Pip\u2019s first word, the whole truth, a grateful town.' };
    const unfound = Object.keys(HINTS).filter(k => found.indexOf(k) < 0);
    // final card
    G.cardState = null; G.hud.custom = null;
    G.endCard = { e, a: 0 };
    const name = L.ENDINGS[e] || e;
    G.hud.custom = c => {
      const k = G.endCard.a; c.save(); c.globalAlpha = k; c.fillStyle = 'rgba(3,4,8,0.82)'; c.fillRect(0, 0, 1280, 720); c.textAlign = 'center';
      c.font = '60px ' + G.FONT; c.fillStyle = '#f4e8cc'; c.fillText('HARROW LIGHT', 640, 260);
      c.font = 'italic 26px ' + G.FONT; c.fillStyle = '#e8d4a8'; c.fillText('Ending: ' + name, 640, 314);
      const st = G.st.stats; const lines = ['trust between you: ' + (st.trust >= 6 ? 'whole' : st.trust >= 3 ? 'mending' : st.trust >= 0 ? 'thin' : 'broken'), 'Pip: ' + (st.pip >= 5 ? 'your shadow' : st.pip >= 2 ? 'your pupil' : 'a stranger'), 'Saltmouth: ' + (st.village >= 7 ? 'grateful' : st.village >= 4 ? 'civil' : 'cold'), 'times you stayed dark when someone asked: ' + st.silences];
      c.font = '18px ' + G.FONT; c.fillStyle = 'rgba(230,218,190,0.85)'; lines.forEach((l, i) => c.fillText(l, 640, 380 + i * 28));
      c.font = 'italic 17px ' + G.FONT; c.fillStyle = 'rgba(240,226,196,0.9)'; c.fillText('Endings found: ' + found.length + ' of 6', 640, 540); c.fillStyle = 'rgba(230,218,190,0.75)'; c.fillText(unfound.length ? HINTS[unfound[0]] : 'All of them. Thank you for keeping the light.', 640, 568); c.fillStyle = 'rgba(230,218,190,' + (0.45 + 0.3 * Math.sin(G.t * 2)) + ')'; c.fillText('Hold Space to return to the title.', 640, 620);
      c.restore();
    };
    while (G.endCard.a < 1) { G.endCard.a += G.dt * 0.5; yield null; }
    G.ctrl = { down() {}, up() {} };
    let h = 0; while (h < 1) { h = G.input.down ? h + G.dt / 1.2 : 0; yield null; }
    G.hud.custom = null; G.endCard = null;
    G.toTitle();
  });
  G.chapters.push(ch);
})();
