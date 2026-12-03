// selftest.js — run with `node variants/b/selftest.js` or open index.html?selftest=1 (results in console + overlay).
(function () {
  const isNode = typeof window === 'undefined';
  let SL;
  if (isNode) { const p = require('path'); require(p.join(__dirname, 'js/core.js')); SL = require(p.join(__dirname, 'js/sim.js')); }
  else SL = window.SL;
  const out = []; let fails = 0;
  const ok = (cond, name) => { out.push((cond ? 'PASS ' : 'FAIL ') + name); if (!cond) fails++; };
  const finite = (...v) => v.every(Number.isFinite);

  // ---------- save store ----------
  const be = SL.memoryBackend(), store = SL.Store(be, 'test.');
  const st = SL.newState(); st.chapter = 4; st.beat = 2; st.trust = 61; st.flags.promise = true; SL.knot(st, 1, 'warm', 'x');
  ok(store.save(st) !== false, 'save writes');
  const ld = store.load();
  ok(ld && ld.chapter === 4 && ld.beat === 2 && ld.trust === 61 && ld.flags.promise === true && ld.knots.length === 1, 'save/load round trip');
  st.chapter = 5; store.save(st); be.setItem('test.save', '{corrupt');
  const rec = store.load();
  ok(rec && rec.chapter === 4, 'corrupt save falls back to backup');
  be.setItem('test.save', JSON.stringify({ v: 1, chapter: 99 })); be.setItem('test.save.bak', 'nope');
  ok(store.load() === null, 'invalid save rejected');
  store.clear(); ok(store.load() === null, 'clear removes save');
  const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); }, removeItem() { throw new Error('denied'); } };
  const mem = SL.Store(broken, 'x.'); mem.save(st);
  ok(!mem.persistent && mem.load() && mem.load().chapter === 5, 'storage failure falls back to memory');

  // ---------- state + endings ----------
  const s2 = SL.newState(); SL.adjust(s2, { trust: 80, freedom: -90 });
  ok(s2.trust === 100 && s2.freedom === 0, 'stats clamp to 0..100');
  const E = (t, f) => SL.ending({ trust: t, freedom: f });
  ok(E(60, 60) === 'team' && E(60, 40) === 'short' && E(40, 60) === 'solo' && E(40, 40) === 'frayed', 'ending table covers all four');
  ok(Object.keys(SL.ENDINGS).length === 4, 'four endings defined');
  const s3 = SL.newState(); SL.knot(s3, 2, 'free', 'a'); SL.knot(s3, 2, 'held', 'b'); SL.knot(s3, 1, 'warm', 'c');
  ok(s3.knots.length === 2 && s3.knots[0].ch === 1 && s3.knots[1].label === 'b', 'one knot per chapter, sorted');

  // ---------- round 2: the ending follows the play style, not the hands ----------
  // per chapter I..X: net trust, net freedom (repeat cap applied), rope questions answered (+) / left hanging (-),
  // recorded from full style-bot runs (smart mechanics); the rope-presence term and the chapter drift are re-applied here
  const STYLE_RUNS = {
    short: '8 -6 0|10 -2 1|15 4 0|13 0 0|-11 -6 0|13 0 4|9 2 2|4 -3 0|-5 -4 2|0 0 0', // hold on at choices, answer the rope
    team: '-4 12 0|11 8 1|8 13 0|10 0 0|10 12 0|13 5 4|8 4 2|5 3 0|13 8 2|0 0 0', // let go at choices, answer the rope
    frayed: '8 -6 0|3 -2 -1|15 4 0|11 2 0|-11 -6 0|6 0 -4|4 2 -2|4 -3 0|-7 -4 -1|0 0 0', // hold on, leave her questions hanging
    solo: '7 6 0|4 8 -1|8 13 0|10 0 0|10 12 0|6 5 -4|3 4 -2|5 3 0|12 6 -1|0 0 0', // let go, leave her questions hanging
  };
  const styleEnd = rows => { const st = SL.newState(); rows.split('|').forEach((w, i) => { const [t, f, q] = w.split(' ').map(Number); SL.drift(st, i + 1); SL.drift(st, i + 1); SL.adjust(st, { trust: t + SL.PRESENCE * q, freedom: f }); }); return SL.ending(st); };
  ok(Object.entries(STYLE_RUNS).every(([e, rows]) => styleEnd(rows) === e), 'ending table by style: hold/let go x answer/silent -> Short, Team, Frayed, Solo');
  ok(/hold on/.test(SL.HINTS.short + SL.HINTS.frayed) && /let go/.test(SL.HINTS.team + SL.HINTS.solo) && /answer/.test(SL.HINTS.team + SL.HINTS.short) && /hanging/.test(SL.HINTS.solo + SL.HINTS.frayed), 'ending hints name the style that reaches each ending');
  { const st = SL.newState(); st.trust = 100; SL.drift(st, 5); SL.drift(st, 5); SL.drift(st, 10); ok(st.trust === 88, 'chapter drift: once per chapter, II-IX only'); }

  // ---------- Isa's tug code: taps, holds and pauses become words ----------
  // play a list of [heldSeconds, gapAfterSeconds] presses through a parser; return the words it emits
  const tug = (presses, known) => {
    const p = SL.TugParser(), words = []; let t = 0;
    const tickTo = end => { for (; t < end; t += 0.05) { const w = p.tick(t, known); if (w) words.push(w.word || '?' + w.code); } };
    for (const [h, gap] of presses) { p.down(t); t += h; p.up(t); tickTo(t + gap); }
    tickTo(t + 2);
    return words;
  };
  const tap = 0.12, hold = 0.6, pause = 1.2, beat = 0.25;
  ok(tug([[tap, beat], [tap, beat], [tap, pause]]).join() === 'SAFE', 'tug: tap tap tap, pause = SAFE');
  ok(tug([[hold, beat], [hold, pause]]).join() === 'TAKE', 'tug: hold hold = TAKE');
  ok(tug([[tap, beat], [hold, pause]]).join() === 'SLACK' && tug([[hold, beat], [tap, pause]]).join() === 'COMING', 'tug: tap-hold = SLACK, hold-tap = COMING');
  ok(tug([[tap, beat], [tap, beat], [hold, pause]]).join() === 'HERE' && tug([[tap, beat], [tap, pause]]).join() === 'OK?', 'tug: tap tap hold = HERE, tap tap = OK?');
  ok(tug([[tap, beat], [tap, pause], [hold, beat], [hold, pause]]).join() === 'OK?,TAKE', 'tug: a pause splits two words');
  ok(tug([[tap, pause], [tap, pause]]).join() === '?.,?.', 'tug: taps a pause apart are not one word');
  ok(tug([[2.0, pause]]).length === 0 && tug([[tap, beat], [2.0, beat], [tap, beat], [tap, beat], [tap, pause]]).join() === 'SAFE', 'tug: a long hold is just holding the rope (clears the word)');
  ok(tug([[SL.TUG.dash - 0.02, pause]]).join() === '?.' && tug([[SL.TUG.dash + 0.02, pause]]).join() === '?-', 'tug: dash threshold splits short from long');
  ok(tug([[tap, beat], [tap, beat], [tap, pause]], ['OK?']).join() === '?...', 'tug: words not yet learnt do not decode');
  { const p = SL.TugParser(); p.down(0); p.up(0.1); ok(p.tick(0.5) === null && p.tick(1.0).word === null && p.tick(2) === null, 'tug: word only after the pause, emitted once'); }
  ok(SL.TUG_WORDS.length === 6 && new Set(SL.TUG_WORDS.map(w => w.code)).size === 6 && SL.tugGlyphs('..-') === '· · —', 'tug: six distinct words, glyphs');
  const lineOf = (k, f) => SL.endingLine(k, { flags: f });
  ok(lineOf('frayed', {}) !== lineOf('frayed', { tugHere: true }) && lineOf('team', { tugSilence: 3 }) !== lineOf('team', {}) && lineOf('solo', { tugHere: true, tugSilence: 5 }) === lineOf('solo', { tugHere: true }), 'ending text quotes what was said in code');
  ok(typeof SL.ENDINGS.team.line === 'string' && SL.ENDINGS.team.line.length > 10, 'ending line readable without a game state');
  ok(/postcard/.test(lineOf('frayed', {})) && !/phone/.test(lineOf('frayed', {})), 'frayed ending: postcards, as ch10 says');
  { const all = ['team', 'short', 'solo', 'frayed'].flatMap(k => [{}, { tugHere: true }, { tugSilence: 3 }].map(f => lineOf(k, f)));
    ok(new Set(all).size === all.length, 'every ending line is distinct'); }

  // ---------- ch9 dawn: jump x cairn x tent answer ----------
  const paths = [];
  for (const ridgeJump of [true, false]) for (const toldTruth of [true, false]) for (const jumpAnswer of ['hold', 'quiet', undefined]) paths.push({ f: { ridgeJump, toldTruth, jumpAnswer }, L: SL.dawnLines({ ridgeJump, toldTruth, jumpAnswer }) });
  ok(paths.every(p => p.L.length >= 4 && p.L.every(([w, t]) => (w === 'wren' || w === 'cal') && t.length <= 60)), 'dawn: every path has lines, short enough for a bubble');
  ok(new Set(paths.map(p => JSON.stringify(p.L))).size === paths.length, 'dawn: all 12 paths read differently');
  ok(paths.filter(p => !p.f.toldTruth).every(p => p.L.some(([w, t]) => w === 'cal' && /held on|Yes/.test(t))), 'dawn: kept it at the cairn -> Wren still learns the truth');
  ok(paths.filter(p => p.f.toldTruth).every(p => p.L.some(([, t]) => /twice/.test(t))), 'dawn: told at the cairn -> "twice" pays it off');
  ok(paths.filter(p => p.f.jumpAnswer).every(p => p.L.some(([, t]) => /tent/.test(t))) && paths.filter(p => !p.f.jumpAnswer).every(p => !p.L.some(([, t]) => /tent/.test(t))), 'dawn: the ch7 tent answer echoes only when given');

  // ---------- kite ----------
  const k = new SL.Kite(0, 1); k.len = 12; k.th = 0.6; k.place();
  for (let i = 0; i < 600; i++) k.step(1 / 120, 7, false);
  ok(finite(k.x, k.y, k.T, k.len) && !k.crashed && k.y > 3, 'kite flies steadily in 7 m/s wind');
  const k2 = new SL.Kite(0, 1); k2.len = 12; k2.th = 0.6; k2.place();
  for (let i = 0; i < 1200 && !k2.snapped; i++) k2.step(1 / 120, 14, true);
  ok(k2.snapped, 'kite snaps when reeled hard in a 14 m/s gust');
  const k3 = new SL.Kite(0, 1); k3.len = 12; k3.th = 0.6; k3.place();
  for (let i = 0; i < 2400 && !k3.crashed; i++) k3.step(1 / 120, 1, false);
  ok(k3.crashed, 'kite falls in a dead calm');

  // ---------- rope ----------
  const r = new SL.Rope(20);
  for (let i = 0; i < 300; i++) r.step(1 / 60, 0, 5, 4, 5, 6, { floor: () => 0 });
  ok(finite(...r.x, ...r.y) && r.sag() > 0.5, 'rope sags with extra length');
  for (let i = 0; i < 300; i++) r.step(1 / 60, 0, 5, 4, 5, 4, { iters: 30 });
  ok(r.sag() < 0.35, 'rope straightens when taut');

  // ---------- falling body on a rope ----------
  const b = new SL.Body(0, 0);
  let peak = 0; for (let i = 0; i < 600; i++) peak = Math.max(peak, b.step(1 / 120, 0, 1, 2, { k: 900, c: 40 }));
  ok(finite(b.x, b.y) && b.y < -0.5 && b.y > -1.4 && peak > 9.8, 'body is caught by the rope');
  const soft = new SL.Body(0, 0); let ps = 0; for (let i = 0; i < 600; i++) ps = Math.max(ps, soft.step(1 / 120, 0, 1, 2, { k: 260, c: 26 }));
  ok(ps < peak, 'a softer rope gives a softer catch');

  // ---------- boat ----------
  if (SL.Boat) {
    const bt = new SL.Boat();
    for (let i = 0; i < 600; i++) bt.step(1 / 60, 8, false, 0);
    ok(finite(bt.phi, bt.speed) && !bt.capsized, 'boat sails in steady wind with the sheet eased');
    const b2 = new SL.Boat(); let caps = false;
    for (let i = 0; i < 1200 && !caps; i++) { b2.step(1 / 60, 22, true, 0); caps = b2.capsized; }
    ok(caps, 'boat capsizes when sheeted hard in a squall');
  }

  // ---------- wind ----------
  const w = new SL.Wind(6, 3); w.add(6, 2, 1.5, 0);
  const ah = w.ahead(0); ok(ah && Math.abs(ah.d - 1.5) < 0.01, 'gust telegraph reports lead time');
  let maxW = 0; for (let i = 0; i < 300; i++) { w.step(1 / 60); maxW = Math.max(maxW, w.at(0)); }
  ok(maxW > 10, 'gust arrives');

  // ---------- round 1 playability: a repeated slip stops costing trust after twice per chapter ----------
  { const st = SL.newState(), note = { n: 0 };
    for (let i = 0; i < 20; i++) { SL.adjust(st, SL.capRepeat(note, { trust: -3, freedom: -1 })); note.n++; }
    ok(st.trust === 44 && st.freedom === 48 && SL.capRepeat({ n: 1 }, { trust: 2 }).trust === 2 && SL.capRepeat(note, { trust: 2 }).trust === undefined, 'repeat cap: 20 identical outcomes count twice per chapter (trust, freedom, gains alike)'); }

  // ---------- round 1 playability: chapter logic run in node against stubs ----------
  if (isNode) {
    const p = require('path'), I = { down: false, pressed: false, released: false };
    let hits = 0, hints = [];
    SL.chapters = {}; SL.time = 0;
    Object.assign(SL, { W: 1280, H: 720, art: {}, input: I, cam: { shake() {} }, defChapter: (n, d) => { SL.chapters[n] = d; }, hitstop: () => hits++, assistK: () => 1,
      state: SL.newState(), flag: k => SL.state.flags[k], say() {}, whisper() {}, emit() {}, burst() {}, run() {}, hint: t => hints.push(t), tug: { fire() {} }, adj: d => SL.adjust(SL.state, d) });
    global.window = { SL };
    for (const n of [6, 7, 9]) require(p.join(__dirname, 'js/ch' + n + '.js'));
    // ch6: the fall timeout lands while the rope is taut (T >> 50); hit-stop makes dt 0 from then on
    const c6 = Object.assign(Object.create(SL.chapters[6]), { bolts: [], B: [0, 1], wall: { xs: () => 5 }, who: 'wren', fAnchor: [0, 10], L: 2, bit: true, caught: 'hard', catchFx: false, fallDone: false, fallT: 5.01, minY: 9 });
    c6.body = new SL.Body(0, 7.5);
    for (let i = 0; i < 30; i++) c6.fallStep(0, false); // dt 0: the frames inside a hit-stop
    ok(hits === 1 && c6.fallDone, 'ch6: a fall that times out on a taut rope fires one hit-stop, not one per frame (soft-lock)');
    // ch7: always holding the haul rope still gets her out; the lip stops collapsing after two lessons
    const c7 = Object.assign(Object.create(SL.chapters[7]), { wy: -2.5, saw: 0, lipFalls: 0, kicks: 0, swing: 0, rope: {} });
    SL.state.trust = 30; I.down = true; let minWy = 0, t7 = 0;
    for (; t7 < 120 && !c7.out; t7 += 1 / 60) { SL.time += 1 / 60; c7.haulStep(1 / 60, true); minWy = Math.min(minWy, c7.wy); }
    ok(c7.out && c7.lipFalls <= 2 && minWy >= -3.2 && SL.state.trust >= 26 && hints.some(h => /ONLY when she kicks/.test(h)), 'ch7: always-hold haul gets out (no sinking, <= 2 lip falls, rule taught)');
    // ch9: never pressing after the cornice still lets go — but only after a hint and 3 s, not 1.35 s
    I.down = false; hints = [];
    const c9 = Object.assign(Object.create(SL.chapters[9]), { fallT: 0, upT: 0, drag: 0, ropeCut: 0, jumped: false, pressedSince: false, c2x: -0.9, c2y: 0 });
    c9.body = new SL.Body(1, -1); let t9 = 0;
    for (; !c9.jumped && t9 < 20; t9 += 1 / 60) c9.fallStep(1 / 60, false);
    ok(c9.jumped && t9 > 3 && hints.some(h => /let go/.test(h)), 'ch9: the jump is never automatic within 3 s of the fall, and is prompted');
    delete global.window;
  }

  // ---------- round 2 playability: engine (menus, saves, pause) against DOM stubs ----------
  if (isNode) {
    const p = require('path'), fs = require('fs'), L = {};
    global.window = { SL, addEventListener: (k, f) => { L[k] = f; }, innerWidth: 1280, innerHeight: 720, localStorage: SL.memoryBackend() };
    global.document = { getElementById: () => ({ getContext: () => ({}), style: {} }), addEventListener() {} };
    global.location = { search: '' };
    require(p.join(__dirname, 'js/engine.js'));
    const I = SL.input, key = (type, k) => L[type]({ key: k === 'Space' ? ' ' : k, code: k, repeat: false, preventDefault() {} });
    const frame = (m, n) => { for (let i = 0; i < (n || 1); i++) { if (I.down) I.held += 1 / 60; m && m.update(1 / 60); I.pressed = I.released = false; } };
    const holdSel = m => { key('keydown', 'Space'); frame(m, 50); key('keyup', 'Space'); frame(m, 2); };
    const tap = m => { key('keydown', 'Space'); frame(m, 6); key('keyup', 'Space'); frame(m, 2); };
    // menu: the hold that opened it, or that chose an item, never moves the cursor on release
    let chosen = [];
    const m = SL.Menu(['a', 'b', 'c'].map(x => ({ label: x, act: () => chosen.push(x) })));
    key('keydown', 'Space'); frame(m, 5); key('keyup', 'Space'); frame(m, 2); // still holding from the previous screen
    const afterOpen = m.i; tap(m); const afterTap = m.i; holdSel(m);
    ok(afterOpen === 0 && afterTap === 1 && chosen.join() === 'b' && m.i === 1, 'menu: releasing a hold selects without also moving the cursor');
    // New Game over a save: first hold only arms it, a tap disarms, a second hold overwrites
    let started = 0; const t = SL.Menu([{ label: 'Continue', act() {} }, { label: 'New Game', confirm: true, act: () => started++ }]); t.i = 1; frame(t);
    holdSel(t); const armed = t.items[1].armed && started === 0; tap(t); tap(t); holdSel(t); const disarmed = started === 0; holdSel(t);
    ok(armed && disarmed && started === 1 && t.i === 1, 'menu: New Game over a save needs a deliberate second hold');
    ok(/label: 'New Game'[^\n]*confirm: !!save/.test(fs.readFileSync(p.join(__dirname, 'js/scenes.js'), 'utf8')), 'title: New Game is a confirm item when a save exists');
    // mid-beat save: stats as of the beat's checkpoint, not the live state
    SL.state = SL.newState(); SL.state.chapter = 1; SL.checkpoint(2);
    SL.adj({ freedom: 8, trust: 2 }); SL.state.playMs = 5000; SL.saveResume();
    const r = SL.store.load();
    ok(r.beat === 2 && r.freedom === 50 && r.trust === 50 && r.playMs === 5000 && SL.state.freedom === 58, 'save mid-beat: resume replays the beat from its starting stats (no double count)');
    // Esc / blur while Space is held: frozen hold, never a release
    SL.scene = { pausable: true }; let rel = 0; const watch = () => { rel += I.released ? 1 : 0; I.pressed = I.released = false; };
    key('keydown', 'Space'); watch(); key('keydown', 'Escape'); watch(); const pausedDown = SL.isPaused() && !I.down;
    key('keyup', 'Space'); watch(); key('keydown', 'Escape'); watch(); // let go during the pause, then resume
    const frozen = !SL.isPaused() && I.down && rel === 0;
    key('keydown', 'Space'); watch(); const still = I.down && rel === 0; key('keyup', 'Space'); watch();
    ok(pausedDown && frozen && still && rel === 1 && !I.down, 'pause mid-hold: no release until a real key-up after resume');
    rel = 0; key('keydown', 'Space'); watch(); L.blur(); watch(); key('keydown', 'Space'); watch(); SL.togglePause(); watch(); // resume chosen by holding Space in the menu
    key('keyup', 'Space'); watch();
    ok(rel === 0 && I.down, 'blur mid-hold, resume by menu hold: the menu key-up is swallowed, the hold stays frozen');
    key('keydown', 'Space'); key('keyup', 'Space'); watch(); SL.scene = null;
    delete global.window; delete global.document; delete global.location;
  }

  // ---------- round 3 playability: a fumbled rope answer is a try, not a silence (tug.js against stubs) ----------
  if (isNode) {
    const p = require('path'), I = { down: false, pressed: false, released: false };
    let tasks = [], marks = 0;
    const run = g => { tasks.push({ g, w: null }); };
    const tick = dt => { for (const t of tasks.slice()) for (let guard = 0; guard < 20; guard++) { // engine.js updTasks, minus owners
      const w = t.w;
      if (typeof w === 'number') { t.w -= dt; if (t.w > 0) break; } else if (typeof w === 'function') { if (!w()) break; } else if (w && (('done' in w && !w.done) || ('result' in w && !w.result))) break;
      const r = t.g.next(); if (r.done) { tasks.splice(tasks.indexOf(t), 1); break; } t.w = r.value == null ? 1e-4 : r.value; if (typeof t.w === 'number') break; } };
    Object.assign(SL, { W: 1280, H: 720, art: {}, input: I, cam: { shake() {} }, run, scene: {}, settings: { assist: 0 }, assistK: () => 1, hitstop() {}, audio: null,
      state: SL.newState(), adj: d => SL.adjust(SL.state, d), silenceMark: () => marks++ });
    global.window = { SL };
    require(p.join(__dirname, 'js/tug.js'));
    const T = SL.tug, frame = (n, dt) => { for (let i = 0; i < n; i++) { SL.dt = SL.rdt = dt || 1 / 60; T.update(SL.dt); tick(SL.dt); I.pressed = I.released = false; } };
    const press = (sec, gap) => { I.down = I.pressed = true; frame(Math.round(sec * 60)); I.down = false; I.released = true; frame(Math.round(gap * 60)); };
    const askWith = (input, o) => { tasks = []; marks = 0; SL.state = SL.newState(); T.reset(); T.learn('SAFE', 'OK?', 'TAKE'); T.begin(o || {}); const a = T.ask({ win: 3 }); frame(2); input(); frame(60 * 12); return a; };
    const quiet = askWith(() => {});
    ok(quiet.result === 'silence' && !quiet.tried && SL.state.trust === 50 - SL.PRESENCE && marks === 1, 'tug: real silence costs presence and is recorded');
    const garbled = askWith(() => { press(0.1, 1.2); });
    ok(garbled.result === 'silence' && garbled.tried && SL.state.trust === 50 && marks === 0 && /pause ended the word/.test(T.note), 'tug: a garbled answer explains itself and is not scored as silence');
    const tooLong = askWith(() => { press(2.0, 0.5); });
    ok(tooLong.tried && SL.state.trust === 50 && marks === 0 && /too long/.test(T.note), 'tug: an over-long hold says so and is not scored as silence');
    const retry = askWith(() => { frame(60 * 2.5); press(0.1, 1.0); press(0.1, 0.2); press(0.1, 0.2); press(0.1, 1.0); }); // fumble near the end, then SAFE
    ok(retry.result === 'SAFE' && SL.state.trust === 50 + SL.PRESENCE, 'tug: a fumble near the end of the window leaves time to try again');
    T.reset(); T.learn('SAFE'); T.begin({ coach: true }); press(0.1, 0.2); press(0.1, 0.2); press(0.1, 1.2);
    I.down = I.pressed = true; frame(3); const stale = T.out; I.down = false; I.released = true; frame(80);
    ok(stale === '' && T.outWord === null || stale === '' && T.outWord === '?', 'tug HUD: starting a new word clears the last one');
    SL.settings.assist = 1; T.begin({}); const g = T.parser().o.gap; SL.settings.assist = 0; T.begin({});
    ok(g > SL.TUG.gap && T.parser().o.gap === SL.TUG.gap, 'tug: Assist widens the pause and hold windows');
    delete global.window;
  }

  // ---------- browser-only: chapters ----------
  if (!isNode && SL.chapters) {
    let good = true; for (let n = 1; n <= 10; n++) { const c = SL.chapters[n]; if (!c || !c.beats || !c.beats.length || !c.title) good = false; }
    ok(good, 'ten chapters registered, each with beats');
  }

  const summary = `selftest: ${out.length - fails}/${out.length} passed`;
  if (isNode) { console.log(out.join('\n')); console.log(summary); process.exitCode = fails ? 1 : 0; }
  else {
    console.log(out.join('\n') + '\n' + summary);
    const d = document.createElement('pre'); d.id = 'selftest';
    d.style.cssText = 'position:fixed;left:8px;bottom:8px;max-height:60vh;overflow:auto;background:rgba(0,0,0,.8);color:' + (fails ? '#ff9a8a' : '#9aff9a') + ';font:12px monospace;padding:8px;z-index:9;margin:0';
    d.textContent = out.join('\n') + '\n' + summary; document.body.appendChild(d);
    window.__selftest = { passed: out.length - fails, total: out.length, fails };
  }
})();
