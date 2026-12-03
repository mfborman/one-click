// Chapters 1-3: The Watch, Father's Codebook, Gale
(function () {
  'use strict';
  const A = window.Audio2, TAU = Math.PI * 2;
  const say = (w, t, o) => G.say(w, t, o);
  const S = () => G.st.stats, F = () => G.st.flags;

  // ======================= I. THE WATCH =======================
  const ch1 = {
    n: 1, title: 'The Watch', when: 'Harrow Rock — October', twist: 'Hold Space to open the shutter.',
    music: { root: 50, prog: [[0, 4, 7, 14], [-3, 4, 7, 12], [-7, 4, 7, 11], [-5, 2, 7, 12]], bar: 9, tempo: 60, pluck: 0.28, cutoff: 850 },
    beats: [],
  };
  function ch1Sea(pal) {
    const sea = G.seaScene({ pal: pal || 'night', moon: { x: 960, y: 118, r: 24 }, weather: { cloud: 0.3, swell: 0.35, wind: 0.2 }, theta: -1.2 });
    sea.rot = TAU / 8; sea.sightTime = 11; sea.driftRate = 3.2;
    A.setAmb({ sea: 0.6, surf: 0.3, wind: 0.2, rain: 0, room: 0 });
    return sea;
  }
  ch1.beats.push(function* () {
    const sea = ch1Sea('dusk');
    G.fade = 1; G.hud.oil = false; G.hud.code = false;
    yield* G.card(ch1);
    sea.setPal('night', 26);
    yield G.fadeTo(0, 2.5);
    yield say('maren', 'Father kept this light for thirty years. I have kept it for fifteen.');
    yield say('maren', 'Every night the same. Wind the clockwork. Trim the wick. Watch the lens turn.');
    yield say('maren', 'And when the beam finds a boat, open the shutter, so they can see the Teeth before the Teeth find them.');
  });
  ch1.beats.push(function* () {
    const sea = ch1Sea();
    G.hud.oil = true; G.nightOil = 0;
    G.ctrl = G.Ctrl.shutter(sea);
    const b = sea.addBoat({ name: 'Merrow', route: 'north', s: 150, speed: 6, sight: 0.45, label: 'the Merrow', sightTime: 60, driftRate: 0 });
    yield say('maren', 'There. The Merrow. Sam Ruddock, late as always.');
    G.hint('Hold Space while the beam crosses his boat');
    let lits = 0, last = false;
    yield G.until(() => { const l = b.lit > 0.5; if (l && !last) lits++; last = l; return lits >= 1; }, 90);
    G.hint(null);
    yield say('maren', 'Two blinks of his masthead lamp. Thank you, keeper.');
    yield say('maren', 'The ring over a boat is how sure they are of the rocks. In the dark it drains, and they drift toward whatever is nearest.');
    b.sight = 0.4;
    G.hint('Again — open only while the beam is on him');
    yield G.until(() => { const l = b.lit > 0.5; if (l && !last) lits++; last = l; return lits >= 2; }, 60);
    G.hint(null);
    yield say('maren', 'When I open the shutter I turn the wick up. A bright flame drinks oil.');
    yield say('maren', 'Ida brings oil out on the launch, when the village can spare it. What I burn in October, I can’t burn in January.');
    G.hint('Light the empty sea and you burn oil for nothing');
    yield G.until(() => b.state !== 'sail' || b.x < -60, 50);
    G.hint(null);
  });
  ch1.beats.push(function* () {
    const sea = ch1Sea();
    G.hud.oil = true; G.nightOil = G.nightOil || 0;
    G.ctrl = G.Ctrl.shutter(sea);
    yield say('maren', 'Then the herring fleet, all at once, the way they always come.', { wait: false });
    const tr = G.fleet(sea, [
      { t: 0, route: 'east', name: 'Gannet', sail: [170, 140, 110] },
      { t: 7, route: 'north', name: 'Brisk' },
      { t: 15, route: 'west', name: 'Cormorant', sail: [140, 150, 170] },
      { t: 31, route: 'east', name: 'Saltash' },
      { t: 36, route: 'west', name: 'Dora May', sail: [190, 120, 110] },
      { t: 50, route: 'north', name: 'Kittiwake', label: 'Ned Pell’s Kittiwake', cabin: [60, 90, 150] },
      { t: 58, route: 'east', name: 'Puffin', sail: [200, 190, 150] },
      { t: 70, route: 'west', name: 'Hope' },
      { t: 76, route: 'east', name: 'Marigold', sail: [210, 170, 90] },
    ], {
      onHome: b => { G.add('village', 0.25); },
      onWreck: b => { G.add('village', -1); G.toast(b.name + ' struck the ' + (b.x > 0 ? 'Teeth' : 'Shags') + '.', '#ff9a80'); },
    });
    G.spawn(function* () {
      yield 24;
      yield say('maren', 'East of the light are the Teeth. West, the Shags. Between them the channel, and the harbour beyond.', { wait: false });
      yield 22;
      sea.setWeather({ fog: 0.55, cloud: 0.7 });
      yield say('maren', 'A fog bank off the point. The beam won’t carry as far. They’ll lose themselves faster.', { wait: false });
      yield 28;
      sea.setWeather({ fog: 0, cloud: 0.3 });
      yield 12;
      yield say('maren', 'Don’t hold it open for the whole sweep. Catch them as the beam crosses.', { wait: false });
    });
    yield tr.waiter();
    G.flag('ch1home', tr.home); G.flag('ch1total', tr.total);
    yield 1.5;
    if (tr.wrecked === 0) yield say('maren', 'Every one of them home. Nine lamps along the harbour wall.');
    else yield say('maren', tr.home + ' home. ' + tr.names.wreck.join(' and ') + ' on the rocks — the crews in the punts, rowing in cold. They’ll be at the Anchor all week, telling it.');
    G.remember(tr.wrecked ? tr.names.wreck.join(' and ') + ' went onto the rocks on the first night.' : 'The whole fleet came home on the first night.');
  });
  ch1.beats.push(function* () {
    const sea = ch1Sea();
    G.hud.oil = true; G.nightOil = G.nightOil || 0;
    G.ctrl = G.Ctrl.shutter(sea);
    yield 3;
    const st = sea.addBoat({ name: 'stranger', path: [[-60, 420], [-50, 200], [-44, 150]], speed: 10, sight: 1, sightTime: 999, driftRate: 0, cabin: [70, 70, 80], lamp: 0.5, noArc: true });
    yield say('maren', 'One more. Coming in from the north-west, no name on her board. Not one of ours.');
    yield G.until(() => st.state !== 'sail', 60);
    st.state = 'anchor';
    yield say('maren', 'She drops anchor off the point and sits there. Watching the light.');
    yield 2.5;
    yield sea.flashWord(st, '..-', { unit: 0.32 });
    yield say('maren', 'Short. Short. Long.', { glyph: '· · —' });
    yield say('maren', 'Father made that signal up when we were children. It means: I’m here.');
    yield say('maren', 'Three people ever knew it. One of them drowned on the Teeth fifteen years ago.');
    G.learn('HERE'); G.hud.code = true;
    yield 1;
    yield sea.flashWord(st, '..-', { unit: 0.32 });
    G.morse.target = () => sea.beamOnBoat(st);
    G.hint('Answer · · — while the beam is on her — or stay dark');
    const r = yield G.ask({ target: st, words: ['HERE'], time: 26, label: 'three turns of the beam' });
    G.hint(null); G.morse.target = null;
    if (r === 'HERE') {
      G.flag('answeredStranger', true); G.add('trust', 2);
      A.motif('tobi');
      yield 1.2;
      yield sea.flashWord(st, '..-', { unit: 0.45 });
      yield say('maren', 'Slower, the second time. As if whoever it is had to be sure.');
      st.lamp = 0;
      yield say('maren', 'Then the lamp goes out, and she turns for Saltmouth.');
      G.remember('You answered the stranger’s signal: I’m here.');
    } else {
      G.flag('answeredStranger', false); G.add('silences', 1);
      yield say('maren', 'I stay dark.');
      yield 1.5;
      yield sea.flashWord(st, '..-', { unit: 0.32 });
      yield say('maren', 'She waits three turns of the beam. Then her lamp goes out, and she turns for Saltmouth.');
      G.remember('You stayed dark when the stranger signalled.');
    }
    st.path = [[st.x, st.z], [-120, 110], [-260, 96]]; st.s = 0; st.state = 'sail'; st.segs = null; sea.boats.splice(sea.boats.indexOf(st), 1); sea.addBoat(Object.assign(st, { route: null }));
    yield 4;
  });
  ch1.beats.push(function* () {
    const sea = ch1Sea();
    G.hud.oil = true; G.ctrl = G.Ctrl.shutter(sea);
    sea.setPal('dawn', 9); A.setAmb({ sea: 0.5, surf: 0.25, wind: 0.1 });
    yield 2;
    G.ctrl = null; sea.open = false; sea.lampOn = false;
    yield say('maren', 'Dawn. I put the lamp out and write up the log.');
    yield say('maren', '“Vessel unknown. Anchored off the point, two hours. Signalled.”');
    yield say('maren', F().answeredStranger ? 'I don’t write down what I signalled back.' : 'I don’t write down that I didn’t answer.');
    yield say('maren', 'Oil burned: ' + Math.round(G.nightOil || 0) + ' gallons. ' + Math.round(S().oil) + ' left in the store.');
    A.cadence(true);
    yield G.fadeTo(1, 3);
  });
  G.chapters.push(ch1);

  window.CH = window.CH || {}; window.CH.helpers = { say };
})();

// ======================= II. FATHER'S CODEBOOK =======================
(function () {
  'use strict';
  const A = window.Audio2, TAU = Math.PI * 2;
  const say = (w, t, o) => G.say(w, t, o);
  const S = () => G.st.stats, F = () => G.st.flags;
  const ch = {
    n: 2, title: 'Father’s Codebook', when: 'Harrow Rock — late October', twist: 'A tap is short. A hold is long. A pause ends the word.',
    music: { root: 52, prog: [[0, 7, 12, 16], [-3, 4, 7, 12], [-8, 3, 7, 12], [-5, 2, 7, 11]], bar: 9, tempo: 62, pluck: 0.26, cutoff: 900 },
    beats: [],
  };
  function nightSea(pal) {
    const sea = G.seaScene({ pal: pal || 'night', moon: { x: 300, y: 96, r: 20, phase: 0.45 }, weather: { cloud: 0.4, swell: 0.4, wind: 0.3 }, theta: -1.4, seed: 21 });
    sea.rot = TAU / 10; sea.sightTime = 12; sea.driftRate = 3;
    A.setAmb({ sea: 0.6, surf: 0.3, wind: 0.3, rain: 0, room: 0 });
    return sea;
  }
  // beat 0: morning, Ida's launch
  ch.beats.push(function* () {
    const sea = G.seaScene({ pal: 'dawn', moon: null, weather: { cloud: 0.3, swell: 0.25, wind: 0.2 }, lampOn: false, seed: 4 });
    sea.lampOn = false; A.setAmb({ sea: 0.5, surf: 0.25, wind: 0.15 });
    G.fade = 1; G.hud.oil = true; G.hud.code = false; G.nightOil = null;
    yield* G.card(ch);
    yield G.fadeTo(0, 2);
    sea.setPal('day', 14);
    const ida = sea.addBoat({ name: 'launch', state: 'anchor', x: -150, z: 60, size: 1.1, speed: 14, hull: [60, 70, 60], cabin: [200, 190, 160], noArc: true, lamp: 0 });
    ida.moveTo = [-26, 34];
    A.gull(-0.4);
    yield say('maren', 'Ida Pell’s launch, Thursday morning, regular as the tide.');
    yield G.until(() => Math.hypot(ida.x + 26, ida.z - 34) < 2, 14);
    const home = F().ch1home || 0, total = F().ch1total || 9;
    const drums = Math.round(40 + 8 * S().village);
    yield say('ida', home === total ? 'Morning, keeper. The Anchor’s been toasting you all week. Every boat home.' : 'Morning, keeper. Ruddock says the Teeth were hungry on Tuesday. Nobody blames you. Much.');
    G.add('oil', drums); G.toast('+' + drums + ' gallons of lamp oil', '#ffe0a0'); A.chime(2);
    yield say('ida', 'There’s talk in the village, Maren. Your brother’s back.');
    yield 1.4;
    yield say('ida', 'Took the Corran cottage above the slip. Has a girl with him. Nine, maybe. His wife died in the spring, they say.');
    yield say('ida', F().answeredStranger ? 'He was out off the point on Tuesday night, I hear. Came back white as a sheet.' : 'He was out off the point on Tuesday night. Came back and didn’t say a word to anyone.');
    yield say('ida', 'He’s bought old Corran’s boat. Painted a new name on her. The Linnet.');
    A.motif('tobi');
    yield say('maren', 'That night I took Father’s codebook down from the shelf.');
    ida.moveTo = [-300, 90];
    yield G.fadeTo(1, 2);
  });
  // beat 1: practice at dusk
  ch.beats.push(function* () {
    const sea = nightSea('dusk');
    G.hud.oil = true; G.hud.code = true; G.nightOil = 0;
    ['YES', 'NO', 'WAIT'].forEach(w => G.learn(w)); G.learn('HERE');
    G.ctrl = G.Ctrl.shutter(sea, { rate: 1.0 }); G.morse.on = true; G.morse.target = null;
    sea.setPal('night', 30);
    yield G.fadeTo(0, 2);
    yield say('maren', 'Every word in his book is short flashes and long ones. A tap is short. Hold past a heartbeat and it’s long. Then stop, and the word is finished.');
    const drill = [['YES', 'one short flash'], ['NO', 'one long flash'], ['WAIT', 'long, then short'], ['HERE', 'short, short, long']];
    for (const [i, [w, how]] of drill.entries()) {
      G.hint('Flash ' + w + ' — ' + how);
      let got = false; const off = G.onWord(x => { if (x.word === w) got = true; });
      yield G.until(() => got, G.debug ? 2 : 90);
      off(); A.chime(i + 1); if (!got) G.toast('The book says ' + L.glyphs(L.WORDS[w]) + '. My hands will learn it tonight.', '#e8d8b8');
      G.hint(null);
      yield 0.6;
    }
    yield say('maren', 'My hands remember it better than I do.');
    yield say('maren', 'I slowed the lens a little, too. I told myself it was to spare the clockwork.');
  });
  // beat 2: the conversation, while the fleet comes in
  ch.beats.push(function* () {
    const sea = nightSea();
    G.hud.oil = true; G.hud.code = true; G.nightOil = G.nightOil || 0;
    G.morse.on = true;
    const linnet = sea.addBoat({ name: 'Linnet', path: [[-90, 440], [-36, 230], [-24, 196]], speed: 11, sightTime: 999, driftRate: 0, cabin: [60, 110, 90], label: 'the Linnet', noArc: true });
    const bearing = () => Math.atan2(linnet.x, linnet.z);
    // the speaking stop: if the shutter is open when the beam meets him, the lens rests on him while you keep talking
    const base = G.Ctrl.shutter(sea, { rate: 1.0 });
    const stop = { parked: false, last: 0, caught: 0 };
    G.ctrl = {
      down() { base.down(); stop.last = G.gt; }, up(d) { base.up(d); stop.last = G.gt; }, cancel() { base.cancel(); },
      update(dt) {
        base.update(dt);
        if (linnet.state !== 'anchor') return;
        const b = bearing();
        if (!stop.parked && sea.open && Math.abs(L.angDiff(sea.theta, b)) < 0.14 && G.gt - stop.left > 1.5) { stop.parked = true; stop.caught++; sea.beamMode = 'fixed'; sea.theta = b; A.crank(); stop.last = G.gt; }
        if (stop.parked && !G.input.down && !G.morse.syms.length && G.gt - stop.last > G.gapS() + 0.6) { stop.parked = false; stop.left = G.gt; sea.beamMode = 'auto'; }
      },
    };
    stop.left = -9;
    G.morse.target = () => linnet.state === 'anchor' && sea.beamOnBoat(linnet);
    const tr = G.fleet(sea, [
      { t: 18, route: 'east', name: 'Gannet', sail: [170, 140, 110] },
      { t: 40, route: 'west', name: 'Cormorant', sail: [140, 150, 170] },
      { t: 62, route: 'east', name: 'Kittiwake', label: 'Ned Pell’s Kittiwake', cabin: [60, 90, 150] },
      { t: 86, route: 'north', name: 'Brisk' },
      { t: 104, route: 'west', name: 'Puffin', sail: [200, 190, 150] },
      { t: 124, route: 'east', name: 'Marigold', sail: [210, 170, 90] },
    ], { onHome: () => G.add('village', 0.25), onWreck: b => { G.add('village', -1); G.toast(b.name + ' struck the ' + (b.x > 0 ? 'Teeth' : 'Shags') + '.', '#ff9a80'); } });
    yield say('maren', 'He comes back at moonrise. Same place off the point.');
    yield G.until(() => linnet.state !== 'sail', 50);
    linnet.state = 'anchor';
    yield 1;
    yield* G.flashSay(sea, linnet, 'HERE', 'I’m here.');
    yield say('maren', 'If the shutter’s open when the beam meets him, the stop catches and the lens rests on him for as long as I keep talking.');
    G.hint('Open as the beam reaches the Linnet — then answer');
    // a question loop: Tobi asks, you answer when you catch him (or don't)
    function* askT(word, text, words, time) {
      yield* G.flashSay(sea, linnet, word, text);
      const r = yield G.ask({ target: linnet, words, time: time || 32, label: 'Tobi is waiting', missMsg: 'He can’t see it — catch him with the beam first.' });
      G.hint(null);
      if (r == null) G.add('silences', 1);
      return r;
    }
    // Q1
    let r = yield* askT('?', 'Is that you on the lamp, Mare?', ['YES', 'NO', 'WAIT', 'HERE'], 36);
    if (r === 'YES' || r === 'HERE') { G.add('trust', 1); yield* G.flashSay(sea, linnet, '.', 'Thought so. Nobody else holds a long flash that long.'); }
    else if (r === 'NO') { G.add('trust', -0.5); G.flag('liedOnLamp', true); yield* G.flashSay(sea, linnet, '-.', 'Liar. You always held the long one too long.'); }
    else if (r === 'WAIT') { yield* G.flashSay(sea, linnet, '.', 'All right. I can wait. I’m good at it now.'); }
    else { yield* G.flashSay(sea, linnet, '..-', 'I know it’s you. Who else would it be.'); }
    // Q2
    yield 4;
    r = yield* askT('?', 'Are you still angry with me?', ['YES', 'NO', 'WAIT'], 34);
    if (r === 'YES') { G.add('trust', -0.5); G.flag('saidAngry', true); yield* G.flashSay(sea, linnet, '.', 'Fair. I’d be angry with me.'); }
    else if (r === 'NO') { G.add('trust', 1); yield* G.flashSay(sea, linnet, '-', 'Then I’m the only one who is.'); }
    else if (r === 'WAIT') { G.add('trust', 0.5); yield* G.flashSay(sea, linnet, '.', 'Still deciding. That’s more than I hoped for.'); }
    else { G.add('trust', -0.5); yield* G.flashSay(sea, linnet, '-.', 'I’ll take the dark as a yes.'); }
    // Q3
    yield 4;
    r = yield* askT('?', 'I’ve a girl now. Pip. She wants to see the light up close. Will you let her?', ['YES', 'NO', 'WAIT'], 34);
    if (r === 'YES') { G.add('trust', 1); G.add('pip', 1); G.flag('pipInvited', true); yield* G.flashSay(sea, linnet, '.', 'She’ll not sleep tonight. Thank you.'); G.remember('You told Tobi his daughter could come to the light.'); }
    else if (r === 'NO') { G.add('trust', -1); yield* G.flashSay(sea, linnet, '-', '...Right. I’ll tell her it’s too far.'); }
    else if (r === 'WAIT') { yield* G.flashSay(sea, linnet, '.', 'When you’re ready, then.'); }
    else { yield* G.flashSay(sea, linnet, '-.', 'I’ll tell her you were busy with the boats. It’s even true.'); }
    // Q4: the book
    yield 4;
    r = yield* askT('?', 'Do you still have his book?', ['YES', 'NO'], 30);
    if (r === 'NO') yield* G.flashSay(sea, linnet, '--', 'Liar. Then you’ll have forgotten this one. Long, long. Goodnight.');
    else yield* G.flashSay(sea, linnet, '--', 'Then you know the last word. Long, long. Goodnight.');
    G.learn('GOODNIGHT');
    yield say('maren', 'Father ended every watch with it. Two long flashes to the harbour at dawn.');
    r = yield G.ask({ target: linnet, words: ['GOODNIGHT'], time: 30, label: 'goodnight?' });
    if (r === 'GOODNIGHT') { G.add('trust', 1); G.flag('goodnight2', true); A.motif('maren'); yield say('maren', 'Long. Long.'); G.remember('You said goodnight to Tobi in Father’s code.'); }
    else { G.add('silences', 1); yield say('maren', 'I let the beam go round.'); }
    linnet.state = 'sail'; linnet.path = [[linnet.x, linnet.z], [-120, 110], [-260, 96]]; linnet.s = 0; sea.boats.splice(sea.boats.indexOf(linnet), 1); sea.addBoat(linnet);
    G.ctrl = G.Ctrl.shutter(sea, { rate: 1.0 }); G.morse.target = null;
    yield G.until(tr.done, 160);
    G.flag('ch2home', tr.home);
    yield say('maren', tr.wrecked ? 'Not every boat home. ' + tr.names.wreck.join(' and ') + ' on the rocks while I was talking.' : 'All the boats home. And I talked the whole time.');
    if (tr.wrecked) { G.flag('talkedWreck', true); G.remember(tr.names.wreck.join(' and ') + ' went aground while you talked with Tobi.'); }
  });
  ch.beats.push(function* () {
    const sea = nightSea(); sea.setPal('dawn', 8); sea.open = false;
    yield 3; sea.lampOn = false;
    yield say('maren', 'Fifteen years, and we’re talking in our father’s lamp code like children past bedtime.');
    yield say('maren', 'Neither of us said his name.');
    A.cadence(true);
    yield G.fadeTo(1, 3);
  });
  G.chapters.push(ch);
})();

// ======================= III. GALE =======================
(function () {
  'use strict';
  const A = window.Audio2, TAU = Math.PI * 2;
  const say = (w, t, o) => G.say(w, t, o);
  const S = () => G.st.stats, F = () => G.st.flags;
  const ch = {
    n: 3, title: 'Gale', when: 'Harrow Rock — November', twist: 'Tap Space to crank the lens. Hold to keep cranking.',
    music: { root: 45, prog: [[0, 3, 7, 10], [-4, 3, 8, 12], [-2, 2, 5, 10], [-5, 2, 7, 10]], bar: 7, tempo: 76, pluck: 0.32, cutoff: 700 },
    beats: [],
  };
  function stormSea(level) {
    const sea = G.seaScene({ pal: level > 0.5 ? 'storm' : 'dusk', moon: null, weather: { cloud: 0.9, swell: 0.4 + level * 0.8, wind: 0.4 + level * 0.6, rain: level, storm: level }, theta: -1.2, seed: 33 });
    sea.sightTime = 5.5; sea.driftRate = 4.4;
    A.setAmb({ sea: 0.7 + level * 0.3, surf: 0.4 + level * 0.5, wind: 0.4 + level * 0.6, rain: level, room: 0 });
    A.setTension(level * 0.8);
    return sea;
  }
  ch.beats.push(function* () {
    const sea = stormSea(0.15);
    G.fade = 1; G.hud.oil = true; G.hud.code = false; G.nightOil = 0;
    G.ctrl = G.Ctrl.shutter(sea, { rate: 1.0 });
    yield* G.card(ch);
    yield G.fadeTo(0, 2);
    yield say('maren', 'The glass fell all afternoon. By dusk the gulls had gone inland.');
    yield say('maren', 'The fleet went out anyway. Herring don’t wait for weather, and neither do debts.');
    yield say('maren', 'The Linnet went with them. I watched her go from the gallery until I couldn’t.');
    sea.setPal('storm', 16); sea.setWeather({ rain: 0.8, storm: 0.8, swell: 1, wind: 0.9 });
    A.setAmb({ sea: 0.9, surf: 0.8, wind: 0.9, rain: 0.8 }); A.setTension(0.6);
    yield 6;
    sea.strike(1);
    yield 1.5;
    sea.beamMode = 'stuck';
    A.gutter(); G.shake(0.4);
    yield say('maren', 'Then the lens stopped turning.');
    yield say('maren', 'The weight cable had jumped its drum. No fixing it until the wind drops.');
    yield say('maren', 'There’s a hand crank. I’d have to turn the light myself, and keep the wick up all night.');
  });
  ch.beats.push(function* () {
    const sea = stormSea(0.8); sea.setPal('storm', 0.01); sea.theta = -0.4;
    G.hud.oil = true; G.nightOil = G.nightOil || 0;
    G.ctrl = G.Ctrl.crank(sea, { rate: 0.4 });
    G.hint('Tap to crank the lens a notch. Hold to keep cranking.');
    const b = sea.addBoat({ name: 'Brisk', route: 'east', s: 285, speed: 8, sight: 0.6, label: 'the Brisk', sightTime: 9 });
    yield say('maren', 'The Brisk, first home. Off to the right, coming past the Teeth.', { wait: false });
    yield G.until(() => b.lit > 0.5, 60);
    G.hint(null);
    yield say('maren', 'The lens only turns one way. Clockwise, left to right, the way Father built it.');
    yield say('maren', 'If I go past someone, the only way back is all the way round, through the dark.');
    G.hint('Keep the beam on her until she’s clear of the rocks');
    yield G.until(() => b.state !== 'sail' || b.x < -20, 70);
    G.hint(null);
    yield say('maren', b.state !== 'wreck' ? 'Clear. One.' : 'The Brisk is on the Teeth. I saw her go.');
  });
  ch.beats.push(function* () {
    const sea = stormSea(1); sea.setPal('storm', 0.01); sea.theta = -1.0;
    G.hud.oil = true; G.nightOil = G.nightOil || 0;
    G.ctrl = G.Ctrl.crank(sea, { rate: 0.4 });
    yield say('maren', 'Then the rest of them, scattered by the wind, all coming at once.', { wait: false });
    const tr = G.fleet(sea, [
      { t: 0, route: 'west', name: 'Cormorant', sail: [140, 150, 170] },
      { t: 4, route: 'east', name: 'Gannet', sail: [170, 140, 110] },
      { t: 20, route: 'north', name: 'Saltash' },
      { t: 30, route: 'west', name: 'Dora May', sail: [190, 120, 110] },
      { t: 38, route: 'east', name: 'Puffin', sail: [200, 190, 150] },
      { t: 56, route: 'north', name: 'Hope' },
      { t: 64, route: 'east', name: 'Marigold', sail: [210, 170, 90] },
    ], { boat: { speed: 9 }, onHome: () => G.add('village', 0.3), onWreck: b => { G.add('village', -1); G.toast(b.name + ' is on the ' + (b.x > 0 ? 'Teeth' : 'Shags') + '.', '#ff9a80'); } });
    G.spawn(function* () {
      yield 30; yield say('maren', 'Lightning shows me everything for a heartbeat. Then nothing.', { wait: false });
      yield 30; yield say('maren', 'Order matters. Left to right. Don’t pass anyone you’ll need again.', { wait: false });
    });
    yield tr.waiter();
    G.flag('galeHome', tr.home); G.flag('galeWreck', tr.wrecked);
    yield say('maren', tr.wrecked ? tr.home + ' home. ' + tr.wrecked + ' on the rocks.' : 'All of them past the rocks.');
    yield say('maren', 'Not the Linnet. Not the Kittiwake. Tobi and Ned Pell were still out there.');
  });
  // the choice: two boats, opposite sides, one lens that only turns one way
  ch.beats.push(function* () {
    const sea = stormSea(1); sea.setPal('storm', 0.01); sea.theta = -1.0;
    G.hud.oil = true; G.nightOil = G.nightOil || 0;
    G.ctrl = G.Ctrl.crank(sea, { rate: 0.4 });
    const mk = (name, x, z, tx, tz, cabin, label) => {
      const b = sea.addBoat({ name, state: 'drift', x, z, label, cabin, speed: 0, sight: 0.25, noArc: false });
      const d = Math.hypot(tx - x, tz - z); b.home = [x, z]; b.need = G.settings.patient ? 4.2 : 5.2; b.t2r = G.settings.patient ? 12 : 9.5; b.left = b.t2r; b.dir = [(tx - x) / d, (tz - z) / d]; b.dist = d; b.vx = 0; b.vz = 0; b.noWreck = true; b.alpha = 1;
      return b;
    };
    yield 2;
    // Tobi first, so the instinct is to go right
    const lin = mk('Linnet', 22, 104, 58, 80, [60, 110, 90], 'the Linnet');
    sea.strike(0.8);
    yield say('maren', 'The Linnet. Her engine’s gone — she’s drifting on the flood tide straight onto the Teeth.', { wait: false });
    yield 2.2;
    const kit = mk('Kittiwake', -42, 156, -74, 134, [60, 90, 150], 'Ned Pell’s Kittiwake');
    yield say('maren', 'And the Kittiwake, on the far side, broached in the swell and sliding for the Shags. Ned is nineteen.', { wait: false });
    let done = false;
    const res = {};
    while (!done) {
      for (const b of [lin, kit]) {
        if (res[b.name]) continue;
        const lit = sea.beamOnBoat(b);
        if (lit) { b.need -= G.dt; b.sight = Math.min(1, b.sight + G.dt * 2); }
        else { b.left -= G.dt; b.sight = Math.max(0.1, b.sight - G.dt * 0.15); }
        const k = 1 - Math.max(0, b.left) / b.t2r; b.x = b.home[0] + b.dir[0] * b.dist * k; b.z = b.home[1] + b.dir[1] * b.dist * k;
        b.danger = k > 0.5 ? 1 : 0.6;
        if (b.need <= 0) { res[b.name] = 'saved'; b.state = 'sail'; b.danger = 0; b.path = [[b.x, b.z], b.name === 'Linnet' ? [-20, 110] : [-30, 112], [-140, 94], [-260, 96]]; b.s = 0; b.sightTime = 999; b.driftRate = 0; sea.boats.splice(sea.boats.indexOf(b), 1); sea.addBoat(b); A.chime(4); G.toast(b.name + ' is clear of the rocks', '#ffe0a0'); }
        else if (b.left <= 0) { res[b.name] = 'lost'; sea.wreck(b); }
      }
      done = res.Linnet && res.Kittiwake;
      yield null;
    }
    const savedL = res.Linnet === 'saved', savedK = res.Kittiwake === 'saved';
    G.flag('savedLinnet', savedL); G.flag('savedKittiwake', savedK);
    yield 2;
    if (savedL && savedK) { G.add('village', 2); G.add('trust', 1); A.cadence(true); yield say('maren', 'Both of them. Both of them, clear of the rocks.'); G.remember('In the gale you brought both the Linnet and the Kittiwake past the rocks.'); }
    else if (savedL) { G.add('village', -2); A.cadence(false); yield say('maren', 'I went to my brother. The Kittiwake went onto the Shags while my back was turned.'); G.remember('In the gale you went to Tobi first. The Kittiwake was lost on the Shags.'); }
    else if (savedK) { G.add('village', 1); G.flag('tobiHurt', true); A.cadence(false); yield say('maren', 'I kept the light on Ned. The Linnet struck the Teeth.'); G.remember('In the gale you kept the light on Ned. The Linnet struck the Teeth.'); }
    else { G.add('village', -2); G.flag('tobiHurt', true); A.cadence(false); yield say('maren', 'Both. I lost them both to the rocks.'); G.remember('In the gale both the Linnet and the Kittiwake went onto the rocks.'); }
  });
  ch.beats.push(function* () {
    const sea = stormSea(0.3); sea.setPal('dawn', 10); sea.setWeather({ rain: 0, storm: 0, swell: 0.5, wind: 0.3, cloud: 0.5 }); A.setAmb({ sea: 0.6, surf: 0.4, wind: 0.3, rain: 0 }); A.setTension(0);
    G.ctrl = null; sea.lampOn = false;
    const L1 = F().savedLinnet, K1 = F().savedKittiwake;
    yield 2;
    yield say('maren', 'Morning came grey and ordinary, the way it does after.');
    if (!K1) yield say('maren', 'The lifeboat found Ned on the Shags at first light, holding on to a rock with both arms. He lived. The Kittiwake didn’t.');
    if (!L1) yield say('maren', 'Tobi and his deckhand spent the night on the Teeth. The lifeboat took them off at dawn. Tobi’s arm was broken. The Linnet was holed but they’ll float her.');
    const launch = sea.addBoat({ name: 'launch', state: 'anchor', x: -160, z: 70, size: 1.1, speed: 14, hull: [60, 70, 60], cabin: [200, 190, 160], noArc: true, lamp: 0 });
    launch.moveTo = [-26, 34];
    yield G.until(() => Math.hypot(launch.x + 26, launch.z - 34) < 2, 12);
    const deliver = Math.round(30 + (K1 ? 50 : 0) + 6 * S().village);
    if (K1) { yield say('ida', 'Ned told me where your light was, all night. Told me twice.'); yield say('ida', 'There’s extra on the launch. Don’t argue with me.'); }
    else yield say('ida', 'Ned’s alive. That’s what matters. I’m not going to stand here and tell you which way to turn your light.');
    G.add('oil', deliver); G.toast('+' + deliver + ' gallons', '#ffe0a0');
    if (L1 && K1) yield say('ida', 'Your brother came up the slip at two in the morning and sat on the harbour wall till you put the light out. Didn’t say a word.');
    else if (L1) yield say('ida', 'Your brother’s been at the Pells’ door all morning. They won’t open it to him either.');
    else yield say('ida', 'Your brother’s at the doctor’s. He asked me to tell you something.');
    if (!L1) {
      if (S().trust >= 2) { G.add('trust', 1); yield say('ida', '“Tell her she did right. Ned’s nineteen.”'); }
      else { G.add('trust', -1); G.flag('leftOnTeeth', true); yield say('ida', '“Tell her she left me on the Teeth again.”'); yield say('ida', 'I’m sorry, love. I said I’d tell you.'); }
    }
    yield say('maren', 'I fixed the cable by noon. My hands shook the whole time.');
    yield G.fadeTo(1, 3);
  });
  G.chapters.push(ch);
})();
