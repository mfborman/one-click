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
