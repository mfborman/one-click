// Self-test: node variants/a/selftest.js   (or open index.html?selftest=1)
// Covers the pure game logic: Morse decoding, save/load (incl. corrupt + backup + no storage), endings, boat drift.
(function () {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports !== undefined && typeof window === 'undefined';
  const L = isNode ? require('./js/logic.js') : window.L;
  let pass = 0, fail = 0; const out = [];
  const ok = (c, name) => { if (c) pass++; else { fail++; out.push('FAIL ' + name); } };

  // morse
  const all = Object.keys(L.WORDS);
  for (const w of all) ok(L.decode(L.WORDS[w], all) === w, 'decode ' + w);
  ok(L.decode('..-', ['YES', 'NO']) === '?', 'unknown word not decoded');
  ok(new Set(Object.values(L.WORDS)).size === all.length, 'patterns unique');
  ok(L.prefixMatches('.', all).length >= 4 && L.prefixMatches('.', all).indexOf('NO') < 0, 'prefix');
  ok(L.symbolFor(120, 300) === '.' && L.symbolFor(450, 300) === '-', 'symbolFor');
  ok(L.glyphs('.-') === '· —', 'glyphs');

  // state + validation
  const st = L.newState();
  L.addStat(st, 'trust', 99); ok(st.stats.trust === L.STAT_RANGE.trust[1], 'stat clamp');
  L.learn(st, 'YES'); L.learn(st, 'YES'); ok(st.known.length === 1, 'learn once');
  for (let i = 0; i < 60; i++) L.remember(st, 1, 'x' + i); ok(st.log.length === 40, 'log capped');
  ok(L.validate({ v: 1 }) === null, 'old version rejected');
  ok(L.validate(Object.assign(L.newState(), { chapter: 99 })) === null, 'bad chapter rejected');
  const bad = Object.assign(L.newState(), { known: ['YES', 'BOGUS'] }); bad.stats.pip = 'x';
  const vb = L.validate(JSON.parse(JSON.stringify(bad))); ok(vb && vb.known.length === 1 && vb.stats.pip === 0, 'validate repairs');

  // store: round trip, backup on corruption, memory fallback when storage throws
  const mem = () => { const d = {}; return { getItem: k => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: k => { delete d[k]; }, d }; };
  const b1 = mem(), s1 = L.makeStore(b1, 'k');
  const a = L.newState(); a.chapter = 4; a.flags.x = 1; s1.save(a);
  const c = L.newState(); c.chapter = 5; s1.save(c);
  ok(s1.load().chapter === 5, 'round trip');
  b1.d.k = '{corrupt'; const s1b = L.makeStore(b1, 'k'); ok(s1b.load() && s1b.load().chapter === 4, 'backup used when primary corrupt');
  const s2 = L.makeStore({ getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); }, removeItem() {} }, 'k');
  ok(!s2.persistent, 'detects no storage'); s2.save(c); ok(s2.load().chapter === 5, 'memory fallback');
  const full = mem(); const s3 = L.makeStore(full, 'k'); full.setItem = () => { throw new Error('quota'); }; s3.save(c); ok(s3.load().chapter === 5, 'quota error survives');

  // endings
  const E = (flags, ans, extra) => { const s = L.newState(); Object.assign(s.flags, flags); if (extra) extra(s); return L.resolveEnding(s, ans); };
  ok(E({}, 'YES') === 'automatic', 'never asked -> automatic');
  ok(E({ askedHome: true }, 'YES') === 'home' && E({ askedHome: true }, 'HOME') === 'home', 'home');
  ok(E({ askedHome: true }, 'HERE') === 'keeper', 'keeper');
  ok(E({ askedHome: true }, 'WAIT') === 'springtide', 'springtide');
  ok(E({ askedHome: true }, 'NO') === 'openwater' && E({ askedHome: true }, null) === 'openwater', 'openwater');
  const secret = { askedHome: true, answeredStranger: true, savedLinnet: true, savedKittiwake: true, truth: 'full', pipFound: true };
  ok(E(secret, 'HOME', s => { s.pipWords = ['HERE']; s.stats.village = 8; }) === 'ssl', 'secret ending');
  ok(E(secret, 'HOME', s => { s.pipWords = ['HERE']; s.stats.village = 5; }) === 'home', 'secret needs village');
  for (const k of ['home', 'keeper', 'springtide', 'openwater', 'automatic', 'ssl']) ok(!!L.ENDINGS[k], 'ending name ' + k);

  // boat drift: dark boats drift toward hazard, lit ones recover; never NaN
  const boat = { sight: 1, off: 0, hz: 1 };
  for (let i = 0; i < 600; i++) L.stepBoatSight(boat, 1 / 60, false, 3, 10);
  ok(boat.sight === 0 && boat.off > 5, 'dark boat drifts');
  for (let i = 0; i < 600; i++) L.stepBoatSight(boat, 1 / 60, true, 3, 10);
  ok(boat.sight === 1 && Math.abs(boat.off) < 5 && isFinite(boat.off), 'lit boat recovers');

  const msg = 'selftest: ' + pass + ' passed, ' + fail + ' failed' + (out.length ? '\n' + out.join('\n') : '');
  if (isNode) { console.log(msg); process.exit(fail ? 1 : 0); }
  else { console.log(msg); if (window.G && G.toast) G.toast(msg, fail ? '#ff8a80' : '#b0f0b0'); }
})();
