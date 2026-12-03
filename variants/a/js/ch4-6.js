// Chapters 4-6: Mirror, Fog, The Teeth
(function () {
  'use strict';
  const A = window.Audio2, TAU = Math.PI * 2;
  const say = (w, t, o) => G.say(w, t, o);
  const S = () => G.st.stats, F = () => G.st.flags;

  // ======================= IV. MIRROR =======================
  const ch = {
    n: 4, title: 'Mirror', when: 'Harrow Rock — December, a clear day', twist: 'Catch the sun. Hold to flash it across the sound.',
    music: { root: 53, prog: [[0, 4, 7, 14], [5, 9, 12, 16], [-3, 4, 9, 12], [2, 7, 11, 14]], bar: 7, tempo: 84, pluck: 0.4, padType: 'triangle', cutoff: 1400 },
    beats: [],
  };
  function scene() {
    const m = new MirrorScene(); G.scene = m;
    A.setAmb({ sea: 0.4, surf: 0.2, wind: 0.2, rain: 0, room: 0 });
    G.hud.oil = false; G.hud.code = true; G.hud.pressure = null; G.hud.fatigue = null;
    G.morse.on = true; G.morse.target = () => m.sunOut();
    G.ctrl = { mirror: true, down() { if (m.sunOut()) A.shutter(true); }, up() { if (m.sunOut()) A.shutter(false); } };
    return m;
  }
  // Pip flashes a pattern (waits for sun)
  function* pipFlash(m, pat, unit) {
    unit = unit || 0.3;
    yield G.until(() => m.sunOut());
    for (const ch2 of pat) {
      m.pipOn = true; A.flashTone(ch2 === '.' ? unit : unit * 3, 0.6); yield ch2 === '.' ? unit : unit * 3;
      m.pipOn = false; yield unit * 1.2;
    }
  }
  function waitPattern(timeout) { // next raw pattern the player sends while the sun is out
    let got = null; const off = G.onWord(w => { if (got == null) got = w; });
    return { update(dt) { this.t = (this.t || 0) + dt; if (got || this.t > timeout) { off(); this.value = got; return true; } return false; } };
  }
  ch.beats.push(function* () {
    const m = scene(); G.fade = 1;
    yield* G.card(ch);
    yield G.fadeTo(0, 2);
    yield say('maren', 'December. Clear and cold, the kind of day that makes the sound look narrow enough to swim.');
    if (F().tobiHurt) yield say('maren', 'Tobi can’t fish with his arm in a sling. So Pip spends her days on the headland, watching the light.');
    else yield say('maren', 'The fleet was in for mending. Pip spent the day on the headland, watching the light.');
    if (F().pipInvited) yield say('maren', 'I’d said she could come out to the rock. Then I found reasons. The sea, the cold, the work.');
    else yield say('maren', 'I’d told Tobi not yet. She found her own way across.');
    yield 0.5;
    yield* pipFlash(m, '.-.-.', 0.22);
    yield say('maren', 'A hand mirror. She’s worked out how to throw the sun at me.');
    G.hint('Hold Space to tilt Father’s signal mirror into the sun');
    yield G.until(() => m.mf > 0.6, 40);
    yield 0.6; G.hint(null);
    m.pip.jump = 1; A.motif('pip');
    yield say('maren', 'She jumps when it reaches her. I can see it through the telescope.');
    yield say('maren', 'It only works while the sun is out. When a cloud crosses, the mirror goes dull.');
  });
  // the echo game
  ch.beats.push(function* () {
    const m = scene();
    yield say('maren', 'She flashes. I flash it back. It’s a game. It’s the only game Father ever played with us.', { wait: false });
    const pats = ['..', '-.', '.-.', '..-', '-..-'];
    let good = 0;
    for (let i = 0; i < pats.length; i++) {
      const p = pats[i];
      let ok = false;
      for (let tries = 0; tries < 2 && !ok; tries++) {
        yield 1.2;
        yield* pipFlash(m, p, 0.3);
        if (i === 0 && tries === 0) G.hint('Flash back what she sent');
        const r = yield waitPattern(14);
        G.hint(null);
        if (r && r.pattern === p && r.reached) { ok = true; good++; m.pip.jump = 1; A.chime(i); G.add('pip', 0.3); }
        else if (r && !r.reached) G.toast('The sun was in — she couldn’t see it.', '#c9d8e8');
        else if (r) { G.toast('Not quite — she sends it again.', '#ffd8b0'); m.pip.tilt = 0.25; yield 0.6; m.pip.tilt = 0; }
        else G.toast('She waits, then tries again.', '#ffd8b0');
      }
    }
    G.flag('echoGood', good);
    yield say('maren', good >= 4 ? 'She’s quick. Quicker than Tobi was.' : 'She laughs every time I get it wrong. I can see her doubled over on the grass.');
  });
  // teaching: the sun is the budget
  ch.beats.push(function* () {
    const m = scene();
    G.learn('HERE');
    const qs = [
      { w: 'HERE', text: 'HOW DO YOU SAY I’M HERE?', wrong: '.-' },
      { w: 'HELP', text: 'HOW DO YOU SAY HELP?', wrong: '..', learn: 'Father had a word for help. Three short. Of course he did.' },
      { w: 'GOODNIGHT', text: 'HOW DO YOU SAY GOODNIGHT?', wrong: '-' },
      { w: 'HOME', text: 'WHATS THE ONE FOR COME HOME?', none: true },
    ];
    yield say('maren', 'Then she holds up a slate. She’s written on it in chalk, big enough for a telescope.');
    yield say('maren', 'The sun’s already on its way down behind Corran Hill. I won’t have long.');
    m.cloudRate = 1.25;
    const sunDur = G.settings.patient ? 150 : 115;
    let sunGone = false;
    G.spawn(function* () { while (m.sunT < 1) { m.sunT = Math.min(1, m.sunT + G.dt / sunDur); yield null; } sunGone = true; });
    G.hud.custom = c => { c.save(); c.font = 'italic 15px ' + G.FONT; c.fillStyle = 'rgba(255,236,200,0.85)'; c.textAlign = 'left'; c.fillText('daylight', 40, 690); c.fillStyle = 'rgba(255,255,255,0.15)'; c.fillRect(110, 684, 160, 5); c.fillStyle = '#ffd890'; c.fillRect(110, 684, 160 * (1 - m.sunT), 5); c.restore(); };
    const wrongs = {};
    for (const q of qs) {
      if (sunGone) break;
      m.slate = { text: q.text, a: 1 };
      A.motif('pip', 0.05);
      if (q.none) {
        yield say('maren', 'There isn’t one. Father never wrote one down. Nobody ever left.');
        yield* pipFlash(m, '?'.replace('?', '.-.-'), 0.22);
        m.slate = { text: 'THEN MAKE ONE UP', a: 1 };
        yield say('pip', '(she rubs it out and writes again)');
        G.flag('pipAskedHome', true);
        yield 3;
        break;
      }
      if (q.learn && G.st.known.indexOf(q.w) < 0) { G.learn(q.w); yield say('maren', q.learn, { wait: false }); }
      G.hint('Flash ' + q.w + ' to teach it — or stay dark to let the question go');
      let attempts = 0, done = false;
      while (!done && !sunGone) {
        const r = yield waitPattern(attempts ? 12 : 16);
        G.hint(null);
        if (!r) { if (!attempts) { m.pip.tilt = -0.2; yield say('maren', 'I let that one go. She shrugs and wipes the slate.', { wait: false }); yield 1; m.pip.tilt = 0; } else { wrongs[q.w] = q.wrong; G.st.pipWords.push(q.w); G.flag('pipWrong_' + q.w, q.wrong); yield say('maren', 'I let her keep it the way she has it. Close enough, I told myself.', { wait: false }); } done = true; break; }
        if (!r.reached) { G.toast('Cloud — she didn’t see it.', '#c9d8e8'); continue; }
        if (r.pattern !== L.WORDS[q.w]) { G.toast('That’s not ' + q.w + '.', '#ffd8b0'); continue; }
        attempts++;
        yield 0.8;
        const right = attempts >= 2 || L.WORDS[q.w].length < 2 || (q.w === 'GOODNIGHT');
        if (right) {
          yield* pipFlash(m, L.WORDS[q.w], 0.3);
          m.pip.jump = 1; A.chime(G.st.pipWords.length + 2); G.st.pipWords.push(q.w); G.add('pip', 1);
          G.toast('Pip learned ' + q.w, '#ffe0a0');
          done = true;
        } else {
          yield* pipFlash(m, q.wrong, 0.3);
          G.toast('She sends ' + L.glyphs(q.wrong) + ' — not quite.', '#ffd8b0');
          G.hint('Flash it again to correct her — or let it go');
        }
      }
      G.hint(null); m.slate = null;
      yield 1;
    }
    m.slate = null;
    if (!sunGone) { yield G.until(() => sunGone, 25); }
    G.hud.custom = null;
    yield say('maren', 'The sun went behind Corran Hill.');
    const n = G.st.pipWords.length;
    yield say('maren', n === 0 ? 'I hadn’t taught her anything. I’d stood there with the mirror and let the day go.' : 'She knew ' + n + (n === 1 ? ' word' : ' words') + ' of Father’s code. ' + G.st.pipWords.join(', ') + '.');
    G.remember(n ? 'You taught Pip ' + G.st.pipWords.join(' and ') + ' with a mirror.' : 'You taught Pip nothing on the day of the mirror.');
  });
  // the letter
  ch.beats.push(function* () {
    const m = scene(); m.sunT = 1; m.cover = 1; m.dim = 1;
    G.ctrl = null;
    m.launch = { x: 1400, tx: 330 };
    yield 2;
    yield say('maren', 'Ida came out at dusk, which she never does.');
    yield 3;
    yield say('ida', 'Letter from the Board. I thought you’d rather have it from me than from the post.');
    yield say('board', '“The Commissioners have resolved that Harrow Light be converted to automatic operation on or after the thirty-first of March next.”', { read: 3 });
    yield say('board', '“The Keeper’s appointment will terminate on that date. The Commissioners thank her for fifteen years of faithful service.”', { read: 3 });
    yield 1;
    yield say('maren', 'Faithful service.');
    yield say('ida', 'You could come ashore, love. Plenty of room in Saltmouth. Your brother’s there.');
    yield say('maren', 'I didn’t answer her.');
    G.flag('letter', true);
    // Pip's goodnight across the dark
    const pw = G.st.pipWords;
    const word = pw.indexOf('GOODNIGHT') >= 0 ? 'GOODNIGHT' : pw.indexOf('HERE') >= 0 ? 'HERE' : pw[0];
    const pat = word ? (F()['pipWrong_' + word] || L.WORDS[word]) : '.-..-.';
    yield 2;
    m.pip.y = 352;
    yield say('maren', 'Then, from the headland, a lantern. Pip.', { wait: false });
    m.sunT = 0.999; m.cover = 0; const prevOut = m.sunOut; m.sunOut = () => true;
    yield* pipFlash(m, pat, 0.34);
    yield say('maren', word ? (F()['pipWrong_' + word] ? 'Not quite right. I knew what she meant.' : 'Long. Long. Goodnight, she was saying, or the nearest she had.') : 'Nothing in the book. Just a child waving a lamp at a lighthouse.');
    G.morse.target = null;
    G.ctrl = { mirror: true, down() { A.shutter(true); }, up() { A.shutter(false); } };
    G.hint('Answer her — or don’t');
    const r = yield G.ask({ time: 16, words: null, label: '' });
    G.hint(null);
    if (r) { G.add('pip', 1); m.pip.jump = 1; A.motif('pip'); yield say('maren', 'I flashed the lamp back at her. ' + r + '. She danced on the headland until Tobi carried her in.'); }
    else { G.add('silences', 1); yield say('maren', 'I didn’t answer. After a while her lantern went in.'); }
    m.sunOut = prevOut;
    yield G.fadeTo(1, 3);
  });
  G.chapters.push(ch);
})();

// ======================= V. FOG =======================
(function () {
  'use strict';
  const A = window.Audio2, TAU = Math.PI * 2;
  const say = (w, t, o) => G.say(w, t, o);
  const S = () => G.st.stats, F = () => G.st.flags;
  const ch = {
    n: 5, title: 'Fog', when: 'Harrow Rock — January', twist: 'The light is useless. Hold Space to sound the horn.',
    music: { root: 48, prog: [[0, 7, 10, 15], [-2, 5, 9, 14], [-4, 3, 7, 12], [-5, 2, 7, 10]], bar: 10, tempo: 54, pluck: 0.2, cutoff: 600 },
    beats: [],
  };
  function fogSea(pal) {
    const sea = G.seaScene({ pal: pal || 'fog', moon: null, weather: { cloud: 0.6, swell: 0.25, wind: 0.05, fog: 1 }, theta: -0.5, seed: 51 });
    sea.rot = TAU / 10; sea.alwaysOpen = true; sea.sightTime = 9; sea.driftRate = 3.4;
    A.setAmb({ sea: 0.35, surf: 0.15, wind: 0.05, rain: 0, room: 0 });
    G.hud.oil = false; G.hud.code = true; G.hud.pressure = 1;
    return sea;
  }
  // a horn blast is heard by every boat its ring reaches
  function hearing(sea, extra) {
    G.spawn(function* () {
      while (true) {
        for (const r of sea.rings) {
          r.heard = r.heard || new Set();
          for (const b of sea.boats) {
            if (r.heard.has(b)) continue; const d = Math.hypot(b.x, b.z);
            if (r.r >= d && d <= r.max && r.k >= 1) { r.heard.add(b); if (b.state === 'sail') { b.sight = 1; b.thanksT = 1.2; A.bell(b.x / 200, 900 + Math.random() * 300, 0.035); } if (extra) extra(b); }
          }
        }
        yield null;
      }
    });
  }
  ch.beats.push(function* () {
    const sea = fogSea('dusk'); sea.setPal('fog', 12);
    G.fade = 1; G.hud.pressure = null;
    yield* G.card(ch);
    yield G.fadeTo(0, 2.5);
    yield say('maren', 'Fog is worse than storm. In a storm, at least you can see what’s trying to kill you.');
    yield say('maren', 'The light doesn’t carry fifty yards in this. So I start the engine for the fog signal. Father called it the Cow.');
    G.ctrl = G.Ctrl.horn(sea);
    G.morse.on = false;
    const b = sea.addBoat({ name: 'Brisk', route: 'north', s: 330, speed: 5, sight: 0.3, label: 'the Brisk', sightTime: 30 });
    hearing(sea);
    yield say('maren', 'A bell, close. Somebody’s lost between the Shags and the light.', { wait: false });
    G.hint('Hold Space to sound the horn. Longer carries further.');
    yield G.until(() => b.sight > 0.95, 60);
    G.hint(null);
    yield say('maren', 'Every boat that hears it knows where the rock is. All of them at once. Not like the light.');
    yield say('maren', 'A short blast reaches the near water. A long one carries out past the Teeth, but it empties the pressure tank, and the engine is slow to fill it.');
    yield G.until(() => b.state !== 'sail' || b.x < -60, 40);
  });
  ch.beats.push(function* () {
    const sea = fogSea(); sea.setPal('fog', 0.01); sea.setWeather({ fog: 1 });
    G.morse.on = true; G.morse.target = null;
    const horn = G.Ctrl.horn(sea); G.ctrl = horn;
    G.nightOil = null;
    let orraHeard = 0;
    hearing(sea, b => { if (b.name === 'Orra' && b.state === 'sail') { orraHeard++; b.off = Math.min(b.off, -10 * orraHeard); b.hz = -1; } });
    const tr = G.fleet(sea, [
      { t: 6, route: 'west', name: 'Cormorant', sail: [140, 150, 170] },
      { t: 40, route: 'east', name: 'Gannet', sail: [170, 140, 110] },
      { t: 80, route: 'north', name: 'Hope' },
      { t: 118, route: 'west', name: 'Dora May', sail: [190, 120, 110] },
      { t: 150, route: 'east', name: 'Puffin', sail: [200, 190, 150] },
    ], { onHome: () => G.add('village', 0.25), onWreck: b => { G.add('village', -1); G.toast(b.name + ' went onto the rocks in the fog.', '#ff9a80'); } });
    const tobi = sea.addBoat({ name: 'Linnet', path: [[-60, 300], [-24, 90], [-22, 74]], speed: 8, sightTime: 999, driftRate: 0, cabin: [60, 110, 90], noArc: true });
    // the mail steamer, blind, steaming for the Teeth
    G.spawn(function* () {
      yield 34;
      const o = sea.addBoat({ name: 'Orra', kind: 'steamer', path: [[250, 440], [150, 240], [70, 118], [-60, 96], [-270, 96]], speed: 7, size: 1.4, sight: 0.2, sightTime: 7, driftRate: 3.5, label: 'the Orra, mail steamer', lampCol: 'rgba(255,230,170,1)' });
      o.onWreck = () => { G.flag('lostOrra', true); G.add('village', -2); };
      G.toast('A ship’s horn, far out. The mail steamer.', '#d8e4f0');
      A.shipHorn(0.5, 2.5);
      yield say('maren', 'The Orra, the mail steamer, blind and late and steaming straight at the Teeth. She needs a long blast to hear me that far out.', { wait: false });
      while (o.state === 'sail') { yield 7; if (o.state === 'sail') A.shipHorn(o.x / 250, 1.6); }
      if (o.state !== 'wreck') { G.flag('savedOrra', true); G.add('village', 1); G.toast('The Orra found the channel.', '#ffe0a0'); }
      else G.toast('The Orra is aground on the Teeth.', '#ff9a80');
    });
    yield G.until(() => tobi.state !== 'sail', 40);
    tobi.state = 'anchor'; tobi.lamp = 0.6;
    A.motif('tobi');
    // Tobi talks out of the fog; anything sounded on the horn is a word to him
    function* ask(text, words, time) {
      yield say('tobi', text);
      const r = yield G.ask({ time: time || 24, words, label: '' });
      if (r == null) G.add('silences', 1);
      return r;
    }
    yield say('tobi', 'Mare? It’s me. I came out to sit out the fog by the light, the way Father taught us.');
    yield say('maren', 'Careful. In the fog, everything I sound is a word to him. A short blast is yes. A long one is no.');
    let r = yield* ask('Can you hear me?', ['YES', 'NO', 'HERE', 'WAIT']);
    if (r === 'YES' || r === 'HERE') yield say('tobi', 'Good. I’ll talk, then. You blow when you mean it.');
    else if (r === 'NO') yield say('tobi', 'Ha. That was a horn, Mare. I heard it.');
    else yield say('tobi', '...I’ll talk anyway. It’s easier when I can’t see your face.');
    yield 3;
    // the ledger
    if (!F().answeredStranger) yield say('tobi', 'That first night, off the point. I waited three turns of the beam for you.');
    else yield say('tobi', 'That first night, when you answered me. I had to sit down in the bottom of the boat.');
    if (S().silences >= 3) { yield say('tobi', 'You go quiet on me a lot. I count them, you know. That’s ' + S().silences + ' times now.'); G.flag('ledgerReveal', true); }
    yield 3;
    if (G.st.pipWords.length) yield say('tobi', 'Pip says you taught her the code. She practises on the cat. The cat doesn’t answer either.');
    else yield say('tobi', 'Pip stood on the headland with a mirror all one afternoon. She said the lighthouse didn’t want to play.');
    if (F().tobiHurt) yield say('tobi', 'Arm’s mending. Doctor says I’ll not haul nets till March.');
    yield 3;
    r = yield* ask('They’re automating the light. Ida told me. Will you come ashore, when it’s done?', ['YES', 'NO', 'WAIT']);
    G.flag('ashore', r || 'silence');
    if (r === 'YES') { G.add('trust', 1); yield say('tobi', 'Good. Good. Pip will want to show you everything.'); }
    else if (r === 'NO') { G.add('trust', -0.5); yield say('tobi', 'Where, then? There’s nowhere further out than this.'); }
    else if (r === 'WAIT') { G.add('trust', 0.5); yield say('tobi', 'Aye. It’s a lot. You’ve been out here half your life.'); }
    else yield say('tobi', 'You don’t have to answer that.');
    yield 3;
    r = yield* ask('Do you think about that night?', ['YES', 'NO', 'WAIT']);
    if (r === 'YES') { G.add('trust', 1); yield say('tobi', 'So do I. Every night. I was in the water, Mare. I saw the light go out.'); }
    else if (r === 'NO') yield say('tobi', 'I don’t believe you. I was in the water. I saw the light go out.');
    else yield say('tobi', 'Aye. Me neither, out loud. I was in the water, you know. I saw the light go out.');
    G.flag('tobiSawDark', true);
    yield 2;
    yield say('tobi', 'Father never had a word for sorry. I made one up, after. Short, long, short.');
    G.learn('SORRY');
    yield say('tobi', 'I flashed it at this rock every night the first winter, from the Ness. You never saw it.');
    A.flashTone(0.3, -0.2); yield 0.5; A.flashTone(0.9, -0.2); yield 1.1; A.flashTone(0.3, -0.2); yield 0.6;
    r = yield* ask('So. Short, long, short.', ['SORRY', 'YES', 'NO', 'WAIT', 'HERE'], 28);
    if (r === 'SORRY') { G.add('trust', 2); G.add('peace', 1); G.flag('saidSorry', true); yield 2; yield say('tobi', '...Aye.'); yield say('tobi', 'Aye.'); G.remember('In the fog, you sounded Tobi’s word for sorry back to him.'); A.cadence(true); }
    else if (r) yield say('tobi', 'That’s not the word. But I’ll take it.');
    else yield say('tobi', 'That’s all right. It’s a hard one to say.');
    G.morse.on = false;
    yield G.until(() => tr.done() && !sea.boats.some(b => b.name === 'Orra' && b.state === 'sail'), 120);
    G.flag('fogHome', tr.home);
  });
  ch.beats.push(function* () {
    const sea = fogSea(); sea.setPal('dawn', 12); sea.setWeather({ fog: 0.05 }); sea.alwaysOpen = false; sea.lampOn = false;
    G.hud.pressure = null; G.ctrl = null; G.morse.on = false;
    const tobi = sea.addBoat({ name: 'Linnet', state: 'anchor', x: -22, z: 74, cabin: [60, 110, 90], noArc: true, lamp: 0.2, crew: 1 });
    yield say('maren', 'Towards dawn the fog thinned all at once, the way it does, like a sheet pulled off a bed.');
    yield 3;
    yield say('maren', 'The Linnet was close. Close enough to see his face. He’s got Father’s jaw now.');
    yield say('maren', 'He lifts one hand off the gunwale.');
    G.hint('Hold Space to raise your hand — or don’t');
    G.ctrl = { down() {}, up() {} };
    let waved = false;
    yield G.until(() => { if (G.input.down && G.input.held > 0.5) waved = true; return waved; }, 9);
    G.hint(null);
    if (waved) { G.add('trust', 0.5); G.flag('waved', true); tobi.thanksT = 3; yield say('maren', 'I lift mine.'); yield say('maren', 'Neither of us says anything. There’s nothing in the book for it.'); }
    else { yield say('maren', 'My hands stay on the rail.'); yield say('maren', 'After a while he starts the engine.'); }
    A.cadence(waved);
    yield G.fadeTo(1, 3);
  });
  G.chapters.push(ch);
})();

// ======================= VI. THE TEETH (memory) =======================
(function () {
  'use strict';
  const A = window.Audio2, TAU = Math.PI * 2;
  const say = (w, t, o) => G.say(w, t, o);
  const S = () => G.st.stats, F = () => G.st.flags;
  const ch = {
    n: 6, title: 'The Teeth', when: 'Fifteen years ago', twist: 'Hold to swing the lamp toward him. Let go and it falls back.',
    music: { root: 45, prog: [[0, 3, 7, 12], [-4, 0, 3, 8], [-7, -3, 0, 5], [-5, -1, 2, 7]], bar: 8, tempo: 58, pluck: 0.22, cutoff: 650 },
    beats: [],
  };
  const REST = -0.4, FAR = 1.0;
  function memSea() {
    const sea = G.seaScene({ pal: 'storm', moon: null, weather: { cloud: 1, swell: 1.1, wind: 1, rain: 1, storm: 1 }, theta: REST, seed: 66, memory: 1 });
    sea.beamMode = 'fixed'; sea.alwaysOpen = true; sea.lightningOn = true; sea.nextBolt = 3;
    A.setAmb({ sea: 0.9, surf: 0.8, wind: 0.9, rain: 0.9, room: 0 }); A.setTension(0.7);
    G.hud.oil = false; G.hud.code = false; G.hud.pressure = null;
    return sea;
  }
  ch.beats.push(function* () {
    const sea = memSea(); G.fade = 1;
    yield* G.card(ch);
    yield G.fadeTo(0, 3);
    yield say('maren', 'I was seventeen. Tobi was fourteen.');
    yield say('maren', 'The lens had seized that winter. Father rigged the lamp on a pivot arm so it could be swung by hand, and left me to swing it.');
    yield say('maren', 'Tobi had taken the dinghy out to the lobster pots. Father had told him no. He went anyway.');
    yield say('maren', 'And the oil boat was a week late. We were down to the last can.');
  });
  ch.beats.push(function* () {
    const sea = memSea();
    // pendulum lamp: hold swings it out toward the Teeth, release lets it fall back to the channel
    const P = { th: REST, v: 0, fat: 0, forced: 0, oil: 1 };
    let found = false, carry = false, oilOut = false;
    G.ctrl = {
      down() {}, up() {},
      update(dt) {
        const held = G.input.down && P.forced <= 0 && !oilOut;
        if (held) { P.fat = Math.min(1, P.fat + dt * (G.settings.patient ? 0.07 : 0.1)); if (P.fat >= 1) { P.forced = 2.2; A.gutter(); G.toast('My arms gave out.', '#f0c8a8'); } }
        else P.fat = Math.max(0, P.fat - dt * 0.2);
        if (P.forced > 0) P.forced -= dt;
        if (P.auto != null) { P.th = L.smooth(P.th, P.auto, 1.5, dt); P.v = 0; } // memory plays itself
        else { const tgt = held ? FAR : REST; P.v += ((tgt - P.th) * (held ? 3.2 * (1 - 0.5 * P.fat) : 2.6) - P.v * 1.6) * dt; P.th += P.v * dt; }
        sea.theta = P.th;
        G.hud.fatigue = P.fat;
      },
    };
    G.hud.custom = c => { c.save(); c.font = 'italic 14px ' + G.FONT; c.fillStyle = 'rgba(240,220,190,0.85)'; c.textAlign = 'left'; c.fillText('the last can of oil', 40, 104 + 520); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(52, 630, 166, 6); c.fillStyle = P.oil < 0.2 && Math.sin(G.t * 9) > 0 ? '#ff8a70' : '#f0d8a0'; c.fillRect(52, 630, 166 * P.oil, 6); c.restore(); };
    const chan = [-62, 150];
    const father = sea.addBoat({ name: 'Mary', state: 'anchor', x: -150, z: 110, speed: 9, cabin: [120, 60, 40], noArc: true, lamp: 0.9, crew: 1 });
    father.moveTo = chan;
    const boy = { x: 54, z: 92, lit: 0, seen: 0 };
    sea.extra.push({ z: boy.z, draw(c, s) { const p = s.proj(boy.x, 0, boy.z); if (!p) return; const vis = Math.max(boy.lit, s.lightning * 0.8); if (vis < 0.03 || boy.gone) return; const k = p.s * 1.8; c.save(); c.globalAlpha = vis; c.fillStyle = '#e8e4da'; c.beginPath(); c.ellipse(p.x, p.y, k * 3, k * 0.8, 0, Math.PI, TAU); c.fill(); c.fillStyle = '#20242a'; c.beginPath(); c.arc(p.x + k * 3.2, p.y - k * 0.6 + Math.sin(s.t * 2) * 1.5, k * 0.7, 0, TAU); c.fill(); c.strokeStyle = '#20242a'; c.lineWidth = k * 0.4; c.beginPath(); c.moveTo(p.x + k * 2.6, p.y - k * 0.4); c.lineTo(p.x + k * 1.6, p.y - k * 0.9); c.stroke(); c.restore(); }, update(dt, s) { boy.lit = L.smooth(boy.lit, s.beamOnPoint(boy.x, boy.z, 6) ? 1 : 0, 12, dt); } });
    const fsay = (txt, glyph) => say('father', txt, { glyph });
    yield G.until(() => Math.hypot(father.x - chan[0], father.z - chan[1]) < 3, 20);
    yield sea.flashWord(father, '-.-');
    yield fsay('Keep the channel lit. I’ll find him.', '— · —');
    yield 4;
    yield sea.flashWord(father, '.--.');
    yield fsay('Where is he? Light him for me, Mare.', '· — — ·');
    G.hint('Hold to swing the lamp out toward the Teeth');
    let t = 0, refused = false;
    while (!found) {
      t += G.dt; boy.seen += boy.lit > 0.5 ? G.dt : 0;
      if (boy.seen > 1.0) found = true;
      if (t > 30 && !refused) { refused = true; G.hint(null); G.flag('memRefused', true); yield say('maren', 'I know. I’ve thought about it too. Leaving him in the dark.'); yield say('maren', 'It wouldn’t have changed anything. Father wasn’t coming back without him.'); G.input.down = false; }
      if (refused) P.auto = Math.atan2(boy.x, boy.z);
      yield null;
    }
    G.hint(null);
    yield sea.flashWord(father, '.');
    yield fsay('I see him. Hold it there.', '·');
    G.hint('Keep the light on Tobi so Father can reach him');
    // Father steers toward the light only while Tobi is lit
    let prog = 0, litTime = 0, pt = 0; const need = G.settings.patient ? 10 : 13;
    while (prog < 1) {
      pt += G.dt; if (pt > 50 && !refused) { refused = true; G.hint(null); say('maren', 'It doesn\u2019t matter what I do now. My arms remember it the way it happened.', { wait: false }); }
      if (boy.lit > 0.5) { prog += G.dt / need; litTime += G.dt; }
      father.moveTo = null; father.x = L.lerp(chan[0], boy.x - 6, prog); father.z = L.lerp(chan[1], boy.z + 8, prog); father.dirx = 1;
      P.oil = Math.max(0.35, P.oil - G.dt * 0.03);
      if (refused) P.auto = Math.atan2(boy.x, boy.z);
      yield null;
    }
    G.hint(null); G.flag('memLit', Math.round(litTime)); if (refused) P.auto = REST;
    boy.gone = true; father.crew = 2; A.splash(0.3);
    yield fsay('I have him.', '');
    yield 1;
    yield sea.flashWord(father, '-.-');
    yield fsay('Now the channel. Bring us home.', '— · —');
    G.hint('Let go — let the lamp fall back to the channel');
    // the return: the oil does not last. It never did.
    let back = 0;
    while (back < 0.55) {
      const onChan = Math.abs(L.angDiff(sea.theta, REST)) < 0.15;
      back += G.dt / 16 * (onChan ? 1 : 0.3);
      father.x = L.lerp(boy.x - 6, chan[0] + 30, back); father.z = L.lerp(boy.z + 8, chan[1] - 30, back); father.dirx = -1;
      P.oil = Math.max(0, P.oil - G.dt * 0.06);
      if (P.oil < 0.15) { sea.power = 0.5 + 0.5 * Math.random(); if (Math.random() < 0.05) A.gutter(); }
      yield null;
    }
    G.hint(null);
    P.oil = 0; oilOut = true;
    for (let i = 0; i < 14; i++) { sea.power = Math.random() * 0.7; A.gutter(); yield 0.12; }
    sea.lampOn = false; sea.power = 0;
    yield say('maren', 'The flame went down to a blue bead, and then it went out.');
    // in the dark, he loses the channel
    G.spawn(function* () { let k = 0; while (k < 1) { k += G.dt / 5; father.x = L.lerp(chan[0] + 30, 60, k); father.z = L.lerp(chan[1] - 30, 86, k); father.dirx = 1; yield null; } });
    yield 4.5;
    A.crash(0.2); G.shake(0.6); sea.strike(1.2); father.state = 'wreck'; father.wreckT = 0;
    yield 3;
    yield say('maren', 'I heard it. You can hear a hull on the Teeth from the gallery, even in a gale.');
    yield 2;
    sea.strike(1);
    boy.gone = false; boy.x = 66; boy.z = 82; boy.lit = 0;
    yield say('maren', 'The lightning showed me Tobi, holding on to the rocks with both arms.');
    yield 2;
    yield say('maren', 'It didn’t show me Father.');
    G.hud.custom = null; G.hud.fatigue = null;
    A.setTension(0);
    yield G.fadeTo(1, 4);
  });
  ch.beats.push(function* () {
    const sea = G.seaScene({ pal: 'night', moon: { x: 900, y: 130, r: 18 }, weather: { cloud: 0.5, swell: 0.3, wind: 0.2 }, theta: 0.3, seed: 67 });
    sea.rot = TAU / 8; sea.alwaysOpen = true;
    A.setAmb({ sea: 0.5, surf: 0.2, wind: 0.2, rain: 0 }); A.setTension(0);
    G.ctrl = null; G.hud.oil = true; G.nightOil = null;
    yield G.fadeTo(0, 3);
    yield say('maren', 'I gave the light to Tobi. There wasn’t enough left for Father.');
    yield say('maren', 'Tobi was in the water. He only saw the light go out.');
    yield say('maren', 'He thinks I let it go dark. I let him think it. It seemed kinder than the truth, which is that it was him or Father, and I chose.');
    yield say('maren', 'I have never let the oil fall below half since.');
    G.remember('You relived the night on the Teeth: the light went to Tobi, and the oil ran out.');
    yield G.fadeTo(1, 3);
  });
  G.chapters.push(ch);
})();
