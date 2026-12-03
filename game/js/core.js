// core.js — pure logic (no DOM): math, rng, state, endings, save store. Node-testable.
(function (root) {
  const SL = root.SL = root.SL || {};

  // ---------- math ----------
  SL.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  SL.lerp = (a, b, t) => a + (b - a) * t;
  SL.inv = (a, b, v) => SL.clamp((v - a) / (b - a), 0, 1);
  SL.damp = (cur, target, k, dt) => cur + (target - cur) * (1 - Math.exp(-k * dt)); // frame-rate independent
  SL.ease = {
    outCubic: t => 1 - Math.pow(1 - t, 3),
    inOutSine: t => -(Math.cos(Math.PI * t) - 1) / 2,
    outBack: t => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
    inCubic: t => t * t * t,
  };
  SL.rng = function (seed) { // mulberry32
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0; let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  // smooth 1D value noise in [-1,1]
  const NP = []; { const r = SL.rng(1234); for (let i = 0; i < 256; i++) NP.push(r() * 2 - 1); }
  SL.noise = function (x) {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return SL.lerp(NP[i & 255], NP[(i + 1) & 255], u);
  };

  // ---------- state ----------
  SL.STAT_KEYS = ['trust', 'freedom'];
  SL.newState = function () {
    return { v: 1, chapter: 1, beat: 0, trust: 50, freedom: 50, flags: {}, knots: [], playMs: 0, recap: '' };
  };
  // returns the applied delta so the UI can show a rope pulse
  SL.adjust = function (st, d) {
    const out = {};
    for (const k of SL.STAT_KEYS) if (d[k]) {
      const before = st[k];
      st[k] = SL.clamp(before + d[k], 0, 100);
      out[k] = st[k] - before;
    }
    return out;
  };
  // a repeated mechanical outcome (same ledger note) counts only twice per chapter, good or bad: hands never decide the ending, style does
  SL.capRepeat = (note, d) => note && note.n >= 2 ? {} : d;
  SL.DRIFT = 0.75; // at each chapter start (II-IX) stats drift a quarter of the way back to 50: recent chapters count most
  SL.drift = (st, n) => { if (n >= 2 && n <= 9 && st.regCh !== n) { st.regCh = n; for (const k of SL.STAT_KEYS) st[k] = Math.round(50 + (st[k] - 50) * SL.DRIFT); } };
  SL.PRESENCE = 7; // trust per rope question answered (+) or left hanging (-), on top of each scene's own reaction
  // title/credits pointer to an ending not found yet: names the play style that reaches it
  SL.HINTS = {
    team: 'let go when she asks — and answer her on the rope.',
    short: 'hold on when she asks to go — and answer her on the rope.',
    solo: 'let go when she asks — and leave her rope questions hanging.',
    frayed: 'hold on when she asks to go — and leave her rope questions hanging.',
  };
  // ending lines: [plain, answered Isa's word on the ridge, left 3+ of her rope questions unanswered]
  const ENDL = {
    team: ['She leads. You follow. The rope runs warm between you.', 'She leads. You follow. Some days the rope still says it: short, short, long.', 'She leads. You follow. You still miss half of what the rope says.'],
    short: ['She stayed close and safe — never higher than you could reach.', 'She stayed close and safe. Every ledge, three short tugs. Every time, you answer.', 'She stayed close. She stopped tugging OK? years ago. You never noticed.'],
    solo: ['She climbs alone now. The postcards come from higher every year.', 'She climbs alone now. Every postcard is signed the same way:  · · —', 'She climbs alone now. She stopped tugging the rope. Nobody answered.'],
    frayed: ['The rope wore through somewhere. A postcard every winter. Just her name.', 'The rope wore through somewhere. But once, on a ridge, it said: here.', 'The rope wore through somewhere. She asked in her mother\'s code. You never answered.'],
  };
  SL.endingLine = function (k, st) {
    const F = (st && st.flags) || {}, L = ENDL[k];
    return F.tugHere === true ? L[1] : (F.tugSilence || 0) >= 3 ? L[2] : L[0];
  };
  SL.ENDINGS = {
    team: { name: 'Rope Team', get line() { return SL.endingLine('team', SL.state); } },
    short: { name: 'Short Rope', get line() { return SL.endingLine('short', SL.state); } },
    solo: { name: 'Free Solo', get line() { return SL.endingLine('solo', SL.state); } },
    frayed: { name: 'Frayed', get line() { return SL.endingLine('frayed', SL.state); } },
  };

  // ---------- Isa's tug code: words made of rope tugs ----------
  // tap = short (·), hold past `dash` = long (—), a pause of `gap` ends the word; a hold past `max` is just holding the rope.
  SL.TUG = { dash: 0.35, gap: 0.8, max: 1.5 };
  SL.TUG_WORDS = [
    { w: 'SAFE', code: '...', gloss: 'I\'m safe · I\'m fine' },
    { w: 'OK?', code: '..', gloss: 'are you okay?' },
    { w: 'TAKE', code: '--', gloss: 'take in · hold me' },
    { w: 'SLACK', code: '.-', gloss: 'give me rope' },
    { w: 'COMING', code: '-.', gloss: 'I\'m climbing' },
    { w: 'HERE', code: '..-', gloss: 'I\'m here' },
  ];
  SL.tugWord = (code, known) => { const e = SL.TUG_WORDS.find(x => x.code === code && (!known || known.includes(x.w))); return e ? e.w : null; };
  SL.tugCode = w => { const e = SL.TUG_WORDS.find(x => x.w === w); return e ? e.code : null; };
  SL.tugGlyphs = code => code.split('').map(s => (s === '-' ? '—' : '·')).join(' ');
  // streaming parser fed with press/release times (seconds)
  SL.TugParser = function (o) {
    o = Object.assign({}, SL.TUG, o);
    const p = { code: '', t0: null, last: -1e9, o };
    p.down = t => { if (p.t0 == null) p.t0 = t; };
    // returns '.', '-', 'hold' (too long to be a tug: clears the word) or null
    p.up = t => {
      if (p.t0 == null) return null;
      const h = t - p.t0; p.t0 = null; p.last = t;
      if (h > o.max) { p.code = ''; return 'hold'; }
      const s = h >= o.dash ? '-' : '.'; p.code += s; return s;
    };
    // call every frame: returns {code, word} once a pause ends the word (word null if not in the known list)
    p.tick = (t, known) => {
      if (p.t0 != null || !p.code || t - p.last < o.gap) return null;
      const code = p.code; p.code = '';
      return { code, word: SL.tugWord(code, known) };
    };
    p.reset = () => { p.code = ''; p.t0 = null; };
    return p;
  };
  // ch9 dawn, after the cornice: [who, text] lines from the jump, the cairn and the tent answer.
  // Every path answers the central question: if Cal kept it at the cairn, Wren gets it here.
  SL.dawnLines = function (F) {
    const jumped = !!F.ridgeJump, told = !!F.toldTruth, ans = F.jumpAnswer, L = [];
    const Wr = t => L.push(['wren', t]), C = t => L.push(['cal', t]);
    if (jumped) {
      Wr('You jumped.'); C('You fell. That\'s the rule.');
      if (told) { Wr('You didn\'t do it twice.'); C('No.'); }
      else { Wr('You knew the rule with Mum, too. Didn\'t you.'); C('...I held on. That time, I held on.'); }
      if (ans === 'hold') { Wr('In the tent you said you\'d hold on.'); C('I was wrong about me.'); }
      else if (ans === 'quiet') { Wr('In the tent you never answered me.'); C('I answered tonight.'); }
    } else {
      Wr('You held on.'); C('I couldn\'t do anything else. I\'m sorry.');
      if (told) { Wr('You did it twice.'); C('I know.'); }
      else { Wr('That\'s what happened to Mum. Isn\'t it.'); C('...Yes.'); }
      if (ans === 'hold') Wr('In the tent you said you\'d hold on. You did.');
      else if (ans === 'quiet') Wr('In the tent you never answered. So that was it.');
      Wr('I climbed out myself. I always knew I\'d have to.');
    }
    return L;
  };
  SL.ending = function (st) {
    const t = st.trust >= 55, f = st.freedom >= 55;
    return t && f ? 'team' : t ? 'short' : f ? 'solo' : 'frayed';
  };
  SL.knot = function (st, chapter, kind, label) {
    st.knots = st.knots.filter(k => k.ch !== chapter);
    st.knots.push({ ch: chapter, kind, label });
    st.knots.sort((a, b) => a.ch - b.ch);
  };

  // ---------- save store ----------
  // backend: {getItem,setItem,removeItem}. Falls back to memory if the backend throws.
  SL.memoryBackend = function () {
    const m = {};
    return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } };
  };
  SL.Store = function (backend, prefix) {
    prefix = prefix || 'slack.b.';
    let be = backend, persistent = true;
    try { // probe: write, read, delete
      be.setItem(prefix + 'probe', '1');
      if (be.getItem(prefix + 'probe') !== '1') throw new Error('probe');
      be.removeItem(prefix + 'probe');
    } catch (e) { be = SL.memoryBackend(); persistent = false; }
    const valid = s => s && s.v === 1 && typeof s.chapter === 'number' && s.chapter >= 1 && s.chapter <= 11 &&
      typeof s.trust === 'number' && typeof s.freedom === 'number' && typeof s.flags === 'object' && Array.isArray(s.knots);
    function read(k) { try { const s = JSON.parse(be.getItem(prefix + k)); return valid(s) ? s : null; } catch (e) { return null; } }
    return {
      persistent,
      save(st) {
        try {
          const prev = be.getItem(prefix + 'save');
          if (prev) be.setItem(prefix + 'save.bak', prev);
          st.ts = Date.now();
          be.setItem(prefix + 'save', JSON.stringify(st));
          return true;
        } catch (e) { return false; }
      },
      load() { return read('save') || read('save.bak'); },
      clear() { try { be.removeItem(prefix + 'save'); be.removeItem(prefix + 'save.bak'); } catch (e) { } },
      get(k, def) { try { const v = be.getItem(prefix + k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } },
      set(k, v) { try { be.setItem(prefix + k, JSON.stringify(v)); } catch (e) { } },
    };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SL;
})(typeof window !== 'undefined' ? window : globalThis);
