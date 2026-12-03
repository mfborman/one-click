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
  SL.ENDINGS = {
    team: { name: 'Rope Team', line: 'She leads. You follow. The rope runs warm between you.' },
    short: { name: 'Short Rope', line: 'She stayed close and safe — never higher than you could reach.' },
    solo: { name: 'Free Solo', line: 'She climbs alone now. The postcards come from higher every year.' },
    frayed: { name: 'Frayed', line: 'The rope wore through somewhere. One phone call a year.' },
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
