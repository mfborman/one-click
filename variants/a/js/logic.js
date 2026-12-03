// Pure game logic: no DOM. Loaded by index.html and by selftest.js (node).
(function (root) {
  'use strict';
  const L = {};

  // ---------- math ----------
  L.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  L.lerp = (a, b, t) => a + (b - a) * t;
  L.smooth = (x, target, k, dt) => x + (target - x) * (1 - Math.exp(-k * dt));
  L.ease = {
    inOut: t => 0.5 - 0.5 * Math.cos(Math.PI * L.clamp(t, 0, 1)),
    out: t => 1 - Math.pow(1 - L.clamp(t, 0, 1), 3),
    in: t => Math.pow(L.clamp(t, 0, 1), 3),
    back: t => { t = L.clamp(t, 0, 1); const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  };
  L.angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  L.rng = function (seed) { let s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  // ---------- Father's codebook ----------
  // '.' short flash, '-' long flash
  L.WORDS = {
    YES: '.', NO: '-', HERE: '..-', WAIT: '-.', GOODNIGHT: '--',
    HELP: '...', SORRY: '.-.', HOME: '.--',
  };
  L.WORD_MEANING = {
    YES: 'yes', NO: 'no', HERE: "I'm here", WAIT: 'wait / not yet', GOODNIGHT: 'goodnight',
    HELP: 'help', SORRY: "I'm sorry", HOME: 'come home',
  };
  L.glyphs = p => p.split('').map(c => (c === '.' ? '·' : '—')).join(' ');
  // decode a pattern against the words the player knows. returns word, or '?' if unknown.
  L.decode = function (pattern, known) {
    for (const w of known || Object.keys(L.WORDS)) if (L.WORDS[w] === pattern) return w;
    return '?';
  };
  // which known words still match this prefix (for the codebook highlight)
  L.prefixMatches = (prefix, known) => known.filter(w => L.WORDS[w].indexOf(prefix) === 0);
  L.symbolFor = (durMs, dashMs) => (durMs < dashMs ? '.' : '-');

  // ---------- state ----------
  L.SAVE_VERSION = 3;
  L.newState = function () {
    return {
      v: L.SAVE_VERSION, chapter: 1, beat: 0, playtime: 0, ts: 0, reached: 1,
      stats: { trust: 0, pip: 0, village: 5, oil: 240, silences: 0, peace: 0 },
      flags: {},
      known: [],
      pipWords: [],
      log: [], // memory reel: short lines of what mattered
    };
  };
  L.STAT_RANGE = { trust: [-6, 12], pip: [0, 10], village: [0, 10], oil: [0, 600], silences: [0, 99], peace: [-5, 5] };
  L.addStat = function (st, k, d) {
    const r = L.STAT_RANGE[k] || [-999, 999];
    st.stats[k] = L.clamp((st.stats[k] || 0) + d, r[0], r[1]);
    return st.stats[k];
  };
  L.learn = function (st, word) { if (st.known.indexOf(word) < 0) st.known.push(word); };
  L.remember = function (st, chapter, text) { st.log.push({ c: chapter, t: text }); if (st.log.length > 40) st.log.shift(); };

  L.serialize = st => JSON.stringify(st);
  L.validate = function (o) {
    if (!o || typeof o !== 'object') return null;
    if (o.v !== L.SAVE_VERSION) return null;
    if (typeof o.chapter !== 'number' || o.chapter < 1 || o.chapter > 10) return null;
    if (typeof o.beat !== 'number' || o.beat < 0) return null;
    if (!o.stats || typeof o.stats.trust !== 'number' || typeof o.stats.oil !== 'number') return null;
    const base = L.newState();
    const st = Object.assign(base, o);
    st.stats = Object.assign(L.newState().stats, o.stats);
    for (const k in st.stats) if (typeof st.stats[k] !== 'number' || !isFinite(st.stats[k])) st.stats[k] = L.newState().stats[k] || 0;
    st.flags = (o.flags && typeof o.flags === 'object') ? o.flags : {};
    st.known = Array.isArray(o.known) ? o.known.filter(w => L.WORDS[w]) : [];
    st.pipWords = Array.isArray(o.pipWords) ? o.pipWords.filter(w => L.WORDS[w]) : [];
    st.log = Array.isArray(o.log) ? o.log.slice(-40) : [];
    return st;
  };
  L.deserialize = function (s) { try { return L.validate(JSON.parse(s)); } catch (e) { return null; } };

  // storage adapter: primary + backup, falls back to memory
  L.makeStore = function (backend, key) {
    const mem = {};
    let ok = false;
    try { backend.setItem(key + '.probe', '1'); ok = backend.getItem(key + '.probe') === '1'; backend.removeItem(key + '.probe'); } catch (e) { ok = false; }
    const get = k => { if (k in mem) return mem[k]; try { if (ok) return backend.getItem(k); } catch (e) { /* fall through */ } return null; }; // this session's writes win (backend may have refused them)
    const set = (k, v) => { mem[k] = v; try { if (ok) backend.setItem(k, v); } catch (e) { /* quota or security: memory copy kept */ } };
    return {
      persistent: ok,
      save(st) { const prev = get(key); if (prev) set(key + '.bak', prev); set(key, L.serialize(st)); },
      load() { return L.deserialize(get(key)) || L.deserialize(get(key + '.bak')); },
      clear() { set(key, ''); set(key + '.bak', ''); },
      getRaw: get, setRaw: set,
    };
  };

  // ---------- endings ----------
  // answer: the word Maren flashed to "HOME?" (null = silence / not asked)
  L.resolveEnding = function (st, answer) {
    const s = st.stats, f = st.flags;
    if (!f.askedHome) return 'automatic';
    if (answer === 'YES' || answer === 'HOME') {
      const secret = f.answeredStranger && f.savedLinnet && f.savedKittiwake && st.pipWords.indexOf('HERE') >= 0 &&
        f.truth === 'full' && f.pipFound && s.village >= 7;
      return secret ? 'ssl' : 'home';
    }
    if (answer === 'HERE') return 'keeper';
    if (answer === 'WAIT') return 'springtide';
    return 'openwater';
  };
  L.ENDINGS = {
    home: 'Two Lights', keeper: 'Keeper', springtide: 'Spring Tide', openwater: 'Open Water',
    automatic: 'Automatic', ssl: 'Short, Short, Long',
  };

  // ---------- boat drift model (shared by game + selftest) ----------
  // sight 1 = knows where the reef is. Darkness decays sight; low sight drifts toward hazard side.
  L.stepBoatSight = function (b, dt, lit, sightTime, driftRate) {
    if (lit) b.sight = Math.min(1, b.sight + dt * 7);
    else b.sight = Math.max(0, b.sight - dt / sightTime);
    if (b.sight < 0.6) b.off += b.hz * driftRate * ((0.6 - b.sight) / 0.6) * dt;
    else b.off *= Math.exp(-dt * 0.9 * b.sight);
    return b;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = L;
  else root.L = L;
})(typeof window !== 'undefined' ? window : this);
