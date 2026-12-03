// Pure game logic: state, effects, save format, endings, scanner math. No DOM. Loaded by node selftest too.
(function (G) {
  const NX = G.NX = G.NX || {};
  NX.VERSION = 1;
  NX.SAVE_KEY = 'nightexchange.v1';
  NX.SET_KEY = 'nightexchange.settings';

  NX.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  NX.lerp = (a, b, t) => a + (b - a) * t;
  NX.damp = (x, target, k, dt) => x + (target - x) * (1 - Math.exp(-k * dt));
  NX.ease = {
    outCubic: t => 1 - Math.pow(1 - t, 3),
    inCubic: t => t * t * t,
    inOutSine: t => -(Math.cos(Math.PI * t) - 1) / 2,
    outQuad: t => 1 - (1 - t) * (1 - t),
    outBack: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    inOutCubic: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  };
  NX.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  };
  // smooth 1D value noise in [-1,1]
  NX.noise = function (x) {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    const h = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
    return h(i) * (1 - u) + h(i + 1) * u;
  };

  // ---------- state ----------
  NX.STAT_KEYS = ['bond', 'honest', 'town', 'ears', 'caught', 'pruitt', 'waived', 'frank', 'holds'];
  NX.newState = function () {
    const stats = {};
    NX.STAT_KEYS.forEach(k => stats[k] = 0);
    return { chapter: 1, stats, flags: {}, log: [], reached: 1, playMs: 0, seed: (Math.random() * 1e9) | 0 };
  };

  // fx: {bond:+1, town:-1, flag:'x', flags:{a:true}, unflag:'y', log:'text'}
  NX.applyFx = function (s, fx) {
    if (!fx) return s;
    for (const k of NX.STAT_KEYS) if (typeof fx[k] === 'number') s.stats[k] = NX.clamp(s.stats[k] + fx[k], -20, 40);
    if (fx.flag) (Array.isArray(fx.flag) ? fx.flag : [fx.flag]).forEach(f => s.flags[f] = true);
    if (fx.flags) Object.assign(s.flags, fx.flags);
    if (fx.unflag) delete s.flags[fx.unflag];
    if (fx.log) s.log.push({ ch: s.chapter, t: fx.log });
    return s;
  };

  // ---------- save ----------
  NX.serialize = function (s, extra) {
    return JSON.stringify(Object.assign({
      v: NX.VERSION, chapter: s.chapter, stats: s.stats, flags: s.flags, log: s.log,
      reached: s.reached, playMs: Math.round(s.playMs), seed: s.seed, ts: Date.now(),
      snaps: s.snaps || {}, ambUsed: s.ambUsed || {},
    }, extra || {}));
  };
  NX.validate = function (o) {
    if (!o || typeof o !== 'object' || o.v !== NX.VERSION) return null;
    if (typeof o.chapter !== 'number' || o.chapter < 1 || o.chapter > 10) return null;
    if (!o.stats || typeof o.stats !== 'object' || !o.flags || typeof o.flags !== 'object') return null;
    const s = NX.newState();
    for (const k of NX.STAT_KEYS) if (typeof o.stats[k] === 'number' && isFinite(o.stats[k])) s.stats[k] = o.stats[k];
    for (const k in o.flags) if (o.flags[k]) s.flags[k] = true;
    s.chapter = o.chapter | 0;
    s.log = Array.isArray(o.log) ? o.log.filter(e => e && typeof e.t === 'string').slice(0, 200) : [];
    s.reached = Math.max(s.chapter, o.reached | 0);
    s.playMs = +o.playMs || 0;
    s.seed = o.seed | 0;
    s.snaps = (o.snaps && typeof o.snaps === 'object') ? o.snaps : {};
    s.phase = typeof o.phase === 'string' ? o.phase : 'card';
    s.clock = typeof o.clock === 'number' ? o.clock : null;
    s.done = Array.isArray(o.done) ? o.done.filter(x => typeof x === 'string') : [];
    s.recap = typeof o.recap === 'string' ? o.recap : '';
    s._report = (o.report && typeof o.report === 'object') ? o.report : null;
    s._lineState = (o.lineState && typeof o.lineState === 'object') ? o.lineState : null;
    s.ambUsed = (o.ambUsed && typeof o.ambUsed === 'object') ? o.ambUsed : {};
    s.ts = o.ts || 0;
    return s;
  };
  NX.deserialize = function (str) {
    try { return NX.validate(JSON.parse(str)); } catch (e) { return null; }
  };

  // storage adapter: localStorage -> memory fallback
  NX.Store = {
    mem: {}, ok: false,
    probe() {
      try {
        const k = 'nightexchange.probe';
        G.localStorage.setItem(k, '1');
        const v = G.localStorage.getItem(k);
        G.localStorage.removeItem(k);
        this.ok = v === '1';
      } catch (e) { this.ok = false; }
      return this.ok;
    },
    get(k) {
      try { if (this.ok) { const v = G.localStorage.getItem(k); if (v != null) return v; } } catch (e) { }
      return k in this.mem ? this.mem[k] : null;
    },
    set(k, v) {
      this.mem[k] = v;
      try { if (this.ok) { G.localStorage.setItem(k, v); return true; } } catch (e) { }
      return false;
    },
    del(k) { delete this.mem[k]; try { if (this.ok) G.localStorage.removeItem(k); } catch (e) { } },
  };
  NX.writeSave = function (s, extra) {
    const str = NX.serialize(s, extra);
    const prev = NX.Store.get(NX.SAVE_KEY);
    if (prev) NX.Store.set(NX.SAVE_KEY + '.bak', prev);
    NX.Store.set(NX.SAVE_KEY, str);
    return str;
  };
  NX.readSave = function () {
    return NX.deserialize(NX.Store.get(NX.SAVE_KEY)) || NX.deserialize(NX.Store.get(NX.SAVE_KEY + '.bak'));
  };

  // ---------- input classification ----------
  NX.HOLD_MS = 190; // press longer than this on a listenable target = listen
  NX.classify = (ms) => ms >= NX.HOLD_MS ? 'hold' : 'tap';

  // ---------- scanner ----------
  // targets: array of {x, key}. Returns index of the next target strictly right of curX (wrapping).
  NX.nextTarget = function (targets, curX) {
    if (!targets.length) return -1;
    let best = -1, bx = Infinity;
    for (let i = 0; i < targets.length; i++) if (targets[i].x > curX + 0.5 && targets[i].x < bx) { bx = targets[i].x; best = i; }
    if (best >= 0) return best;
    let mi = 0;
    for (let i = 1; i < targets.length; i++) if (targets[i].x < targets[mi].x) mi = i;
    return mi;
  };

  // ---------- clock ----------
  NX.toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return (h < 12 ? h + 24 : h) * 60 + m; };
  NX.fmtClock = (min) => {
    let h = Math.floor(min / 60) % 24, m = Math.floor(min % 60);
    const ap = h >= 12 ? 'PM' : 'AM';
    let hh = h % 12; if (hh === 0) hh = 12;
    return hh + ':' + (m < 10 ? '0' : '') + m + ' ' + ap;
  };

  // ---------- endings ----------
  // final: the last-night choice ('come','go','stay','cling', or null when Dell never called)
  NX.resolveEnding = function (s, final) {
    const st = s.stats, f = s.flags;
    if (!f.dell_last_call || final == null) return 'silence';
    if (final === 'come' && f.confessed && st.bond >= 6) return 'tickets';
    if (final === 'stay' && st.bond >= 3) return 'stay';
    if (final === 'cling' || st.bond < 2) return 'dialtone';
    return 'distance';
  };
  NX.ENDINGS = {
    tickets: 'Two Tickets', distance: 'Long Distance', stay: 'Stay', dialtone: 'Dial Tone', silence: 'Silence',
  };

  // graph integrity check for conversations (used by selftest + debug)
  NX.checkTalk = function (name, talk) {
    const errs = [];
    if (!talk || !talk.start || !talk.nodes) { errs.push(name + ': missing start/nodes'); return errs; }
    const nodes = talk.nodes;
    if (!nodes[talk.start]) errs.push(name + ': start node ' + talk.start + ' missing');
    for (const id in nodes) {
      const n = nodes[id];
      const refs = [];
      if (n.next) refs.push(n.next);
      if (n.opts) n.opts.forEach(o => { if (o.next) refs.push(o.next); if (!o.t) errs.push(name + '.' + id + ': option without text'); });
      if (n.silence && n.silence.next) refs.push(n.silence.next);
      refs.forEach(r => { if (typeof r === 'string' && !nodes[r]) errs.push(name + '.' + id + ' -> missing ' + r); });
      if (!n.end && !n.next && !(n.opts && n.opts.length) && !n.go) errs.push(name + '.' + id + ': dead end (no next/opts/end)');
    }
    return errs;
  };
})(typeof window !== 'undefined' ? window : global);
