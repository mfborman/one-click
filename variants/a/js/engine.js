// Engine: canvas, input (Space only), storage, script runner, captions, menus, main loop.
(function () {
  'use strict';
  const W = 1280, H = 720;
  const A = window.Audio2;
  const qs = new URLSearchParams(location.search);
  const G = window.G = {
    W, H, t: 0, gt: 0, dt: 0, debug: qs.get('debug') === '1',
    st: L.newState(), screen: 'boot', paused: false, menu: null,
    scene: null, ctrl: null, cap: null, hintText: null, hintT: 0, toasts: [],
    fade: 1, procs: [], main: null, chapters: [], trauma: 0, shakeX: 0, shakeY: 0,
    input: { down: false, t0: 0, held: 0 }, morse: { syms: [], lastUp: 0, cur: null, listeners: [], target: null, on: false, display: [], displayT: 0 },
    settings: { patient: false, textFast: false, reduced: false, volume: 0.8 },
    flashFx: 0, letterbox: 0,
  };
  const FONT = 'Georgia, "Iowan Old Style", "Palatino Linotype", Palatino, serif';
  G.FONT = FONT;

  // ---------------- canvas ----------------
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');
  G.ctx = ctx;
  let dpr = 1, sc = 1, ox = 0, oy = 0;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = window.innerWidth, ch = window.innerHeight;
    sc = Math.min(cw / W, ch / H); ox = (cw - W * sc) / 2; oy = (ch - H * sc) / 2;
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
  }
  window.addEventListener('resize', resize); resize();

  // ---------------- storage ----------------
  let backend = null; try { backend = window.localStorage; } catch (e) { backend = null; }
  const fakeBackend = { getItem() { return null; }, setItem() { throw new Error('no storage'); }, removeItem() {} };
  G.store = L.makeStore(backend || fakeBackend, 'harrowlight.v1');
  G.saveNow = function () { G.st.ts = Date.now(); G.store.save(G.st); G.savedT = 2.2; };
  function loadSettings() { try { const s = JSON.parse(G.store.getRaw('harrowlight.settings') || 'null'); if (s) Object.assign(G.settings, s); } catch (e) { /* keep defaults */ } }
  G.saveSettings = () => G.store.setRaw('harrowlight.settings', JSON.stringify(G.settings));
  loadSettings();
  try { if (!localStorage.getItem('harrowlight.settings') && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) G.settings.reduced = true; } catch (e) { /* ignore */ }
  A.volume = G.settings.volume;

  // ---------------- helpers ----------------
  G.dashMs = () => (G.settings.patient ? 430 : 300);
  G.gapS = () => (G.settings.patient ? 1.6 : 1.0);
  G.shake = v => { if (!G.settings.reduced) G.trauma = Math.min(1, G.trauma + v); };
  G.flash = v => { G.flashFx = Math.max(G.flashFx, G.settings.reduced ? v * 0.3 : v); };
  G.toast = function (text, col) { G.toasts.push({ text, col: col || '#e8dcc0', t: 0, life: 3.6 }); if (G.toasts.length > 4) G.toasts.shift(); };
  G.hint = function (text) { if (text !== G.hintText) { G.hintText = text; G.hintT = 0; } };
  G.stat = k => G.st.stats[k];
  G.add = (k, d) => L.addStat(G.st, k, d);
  G.flag = (k, v) => { if (v === undefined) return G.st.flags[k]; G.st.flags[k] = v; return v; };
  G.remember = t => L.remember(G.st, G.st.chapter, t);
  G.learn = w => { if (G.st.known.indexOf(w) < 0) { L.learn(G.st, w); G.codebookPulse = 2.5; } };

  // glow sprites (cached per color)
  const glowCache = {};
  G.glowSprite = function (col) {
    if (glowCache[col]) return glowCache[col];
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, col); gr.addColorStop(0.25, col.replace(/[\d.]+\)$/, '0.45)')); gr.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); glowCache[col] = c; return c;
  };
  G.glow = function (c, x, y, r, col, a) {
    if (a <= 0.003 || r <= 0) return;
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, a);
    c.drawImage(G.glowSprite(col || 'rgba(255,230,180,1)'), x - r, y - r, r * 2, r * 2); c.restore();
  };
  const wrapCache = new Map();
  G.wrap = function (c, text, maxW, font) {
    const k = font + '|' + maxW + '|' + text; if (wrapCache.has(k)) return wrapCache.get(k);
    c.font = font; const words = text.split(' '), lines = []; let line = '';
    for (const w of words) { const t = line ? line + ' ' + w : w; if (c.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
    if (line) lines.push(line); if (wrapCache.size > 400) wrapCache.clear(); wrapCache.set(k, lines); return lines;
  };
  G.rr = function (c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };

  // grain + vignette (cached)
  const grain = document.createElement('canvas'); grain.width = grain.height = 256;
  (function () { const g = grain.getContext('2d'), id = g.createImageData(256, 256); for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } g.putImageData(id, 0, 0); })();
  const vign = document.createElement('canvas'); vign.width = W; vign.height = H;
  (function () { const g = vign.getContext('2d'), gr = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.62)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); })();

  // ---------------- script runner ----------------
  function toWaiter(v) {
    if (v == null) return { f: true, update() { if (this.f) { this.f = false; return false; } return true; } };
    if (typeof v === 'number') return { t: v, update(dt) { this.t -= dt; return this.t <= 0; } };
    if (typeof v === 'function') return { update() { return !!v(); } };
    if (Array.isArray(v)) { const ws = v.map(toWaiter); return { update(dt) { let ok = true; ws.forEach(w => { if (!w.done) { w.done = w.update(dt); } ok = ok && w.done; }); return ok; } }; }
    if (v.update) return v;
    return toWaiter(null);
  }
  G.toWaiter = toWaiter;
  function Script(gen, onDone) { this.gen = gen; this.w = null; this.done = false; this.onDone = onDone; }
  Script.prototype.step = function (dt) {
    if (this.done) return;
    if (this.w && !this.w.update(dt)) return;
    let val = this.w ? this.w.value : undefined; this.w = null;
    for (let i = 0; i < 64; i++) {
      let r;
      try { r = this.gen.next(val); } catch (e) { console.warn('script error', e); this.done = true; return; }
      if (r.done) { this.done = true; if (this.onDone) this.onDone(); return; }
      this.w = toWaiter(r.value);
      if (!this.w.update(0)) return;
      val = this.w.value; this.w = null;
    }
  };
  G.Script = Script;
  G.spawn = function (genFn) { const s = new Script(typeof genFn === 'function' ? genFn(G) : genFn); G.procs.push(s); return s; };
  G.killProcs = function () { G.procs.forEach(p => { p.done = true; }); G.procs = []; };
  G.until = (fn, timeout) => { let t = 0; return { update(dt) { t += dt; return fn() || (timeout != null && t >= timeout); } }; };

  G.fadeTo = function (v, secs) { const from = G.fade; let t = 0; secs = secs || 1; return { update(dt) { t += dt; G.fade = L.lerp(from, v, L.ease.inOut(t / secs)); return t >= secs; } }; };

  // captions --------------------------------------------------------
  const SPEAKERS = {
    maren: { name: '', col: '#f1e3c4', italic: true }, tobi: { name: 'Tobi', col: '#9fd0e8' }, pip: { name: 'Pip', col: '#ffc6a0' },
    ida: { name: 'Ida', col: '#d6e6b0' }, father: { name: 'Father', col: '#e8c890' }, ned: { name: 'Ned', col: '#c8d4ff' },
    board: { name: '', col: '#ddd6c8' }, sys: { name: '', col: '#bfb8aa', italic: true }, sign: { name: '', col: '#ffe9b0' },
  };
  G.say = function (who, text, opts) {
    opts = opts || {};
    if (typeof text === 'function') text = text();
    const cps = G.debug ? 400 : G.settings.textFast ? 85 : 42;
    const readBase = G.debug ? 0.15 : (G.settings.textFast ? 0.7 : 1.1) + text.length * (G.settings.textFast ? 0.022 : 0.034);
    const cap = { who, text, shown: 0, cps, read: opts.read != null ? opts.read : readBase, t: 0, glyph: opts.glyph || null, done: false, alpha: 0, pos: opts.pos || null };
    G.cap = cap; if (who !== 'maren' && who !== 'sys' && SPEAKERS[who] && SPEAKERS[who].name) cap.blip = true;
    const w = { update() { return cap.done || G.cap !== cap; } };
    return opts.wait === false ? null : w;
  };
  G.clearCap = () => { if (G.cap) G.cap.done = true; };
  function updateCap(dt) {
    const c = G.cap; if (!c) return;
    c.t += dt;
    const before = Math.floor(c.shown);
    if (c.shown < c.text.length) { c.shown = Math.min(c.text.length, c.shown + c.cps * dt); if (c.blip && Math.floor(c.shown) !== before && Math.floor(c.shown) % 3 === 0) A.blip(c.who); }
    else { c.read -= dt; if (c.read <= 0) c.done = true; }
    c.alpha = c.done ? Math.max(0, c.alpha - dt * 3) : Math.min(1, c.alpha + dt * 4);
    if (c.done && c.alpha <= 0) G.cap = null;
  }
  G.skipCap = function () { const c = G.cap; if (!c || c.done) return; if (c.shown < c.text.length) c.shown = c.text.length; else c.read = Math.min(c.read, 0.05); };

  // chapter flow ------------------------------------------------------
  G.startChapter = function (n, beat) {
    const ch = G.chapters[n - 1]; if (!ch) { G.toTitle(); return; }
    G.killProcs(); G.ctrl = null; G.cap = null; G.hint(null); G.asking = null; G.morse.on = false; G.morse.target = null;
    G.st.chapter = n; G.st.reached = Math.max(G.st.reached || 1, n);
    G.screen = 'game'; G.paused = false; G.menu = null;
    if (ch.music) A.setMusic(ch.music);
    G.main = new Script(chapterRunner(ch, beat || 0), () => {
      if (n < G.chapters.length) G.startChapter(n + 1, 0); else G.toTitle();
    });
  };
  function* chapterRunner(ch, b0) {
    for (let b = b0; b < ch.beats.length; b++) {
      G.st.beat = b; G.killProcs(); G.ctrl = null; G.hint(null); G.asking = null;
      G.hud.custom = null; G.hud.pressure = null; G.hud.fatigue = null;
      G.saveNow();
      yield* ch.beats[b](G);
    }
    G.killProcs();
  }
  G.toTitle = function () {
    G.killProcs(); G.main = null; G.ctrl = null; G.cap = null; G.hint(null); G.asking = null; G.morse.on = false;
    G.screen = 'title'; G.paused = false; G.menu = titleMenu(); G.fade = 1;
    if (G.makeTitleScene) G.scene = G.makeTitleScene();
    A.setMusic({ root: 50, prog: [[0, 7, 14, 16], [-3, 4, 7, 12], [-7, 0, 4, 11], [-5, 2, 7, 9]], bar: 9, tempo: 56, pluck: 0.22, cutoff: 800 });
    A.setAmb({ sea: 0.6, surf: 0.25, wind: 0.15, rain: 0, room: 0 });
  };

  // ---------------- menus ----------------
  const HOLD_SEL = 0.6;
  function Menu(title, items, opts) { this.title = title; this.items = items; this.ix = 0; this.hold = 0; this.consumed = false; this.opts = opts || {}; this.flash = 0; }
  Menu.prototype.visible = function () { return this.items.filter(i => !i.hidden || !i.hidden()); };
  Menu.prototype.next = function (d) { const v = this.visible(); this.ix = (this.ix + (d || 1) + v.length) % v.length; A.tick(); };
  Menu.prototype.select = function () { const it = this.visible()[this.ix]; if (it) { A.confirm(); this.flash = 1; it.act(); } };
  G.Menu = Menu;
  const label = it => (typeof it.label === 'function' ? it.label() : it.label);

  function settingsMenu(back) {
    const S = G.settings;
    const m = new Menu('Settings', [
      { label: () => 'Patient mode: ' + (S.patient ? 'On' : 'Off'), act() { S.patient = !S.patient; G.saveSettings(); }, desc: 'Slower beam, wider windows, longer pauses between flashes.' },
      { label: () => 'Text speed: ' + (S.textFast ? 'Fast' : 'Normal'), act() { S.textFast = !S.textFast; G.saveSettings(); } },
      { label: () => 'Reduced motion: ' + (S.reduced ? 'On' : 'Off'), act() { S.reduced = !S.reduced; G.saveSettings(); } },
      { label: () => 'Volume: ' + Math.round(S.volume * 100) + '%', act() { const v = [1, 0.8, 0.55, 0.3, 0]; S.volume = v[(v.indexOf(S.volume) + 1) % v.length]; if (v.indexOf(S.volume) < 0) S.volume = 0.8; A.setVolume(S.volume); G.saveSettings(); } },
      { label: 'Back', act() { G.menu = back(); } },
    ], { sub: true });
    m.back = back;
    return m;
  }
  function chaptersMenu() {
    const items = G.chapters.map((ch, i) => ({
      label: (i < 9 ? ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][i] : '~') + '   ' + ch.title,
      hidden: () => !(G.debug || i + 1 <= (G.reachedMax || 1)),
      act() { const keep = G.store.load(); G.st = keep && keep.chapter >= i + 1 ? keep : L.newState(); if (G.chSnap && G.chSnap[i + 1]) G.st = L.validate(JSON.parse(G.chSnap[i + 1])) || G.st; G.st.reached = Math.max(G.st.reached, G.reachedMax || 1); G.startChapter(i + 1, 0); },
    }));
    items.push({ label: 'Back', act() { G.menu = titleMenu(); } });
    const m = new Menu('Chapters', items, { sub: true }); m.back = titleMenu; return m;
  }
  function titleMenu() {
    const saved = G.store.load();
    G.reachedMax = Math.max(saved ? saved.reached || saved.chapter : 1, G.reachedMax || 1);
    const m = new Menu('', [
      { label: 'Continue', hidden: () => !saved || saved.flags.complete, act() { G.st = saved; G.startChapter(saved.chapter, saved.beat); }, sub: () => saved ? previously(saved) : '' },
      { label: 'New Game', act() { G.st = L.newState(); G.startChapter(1, 0); } },
      { label: 'Chapters', hidden: () => !(G.debug || (G.reachedMax || 1) > 1), act() { G.menu = chaptersMenu(); } },
      { label: 'Settings', act() { G.menu = settingsMenu(titleMenu); } },
    ], { title: true });
    return m;
  }
  function previously(s) {
    const ch = G.chapters[s.chapter - 1]; const last = s.log && s.log.length ? s.log[s.log.length - 1].t : '';
    return 'Chapter ' + s.chapter + ' — ' + (ch ? ch.title : '') + (last ? '.  Previously: ' + last : '');
  }
  function pauseMenu() {
    const m = new Menu('Paused', [
      { label: 'Resume', act() { G.unpause(); } },
      { label: 'Settings', act() { G.menu = settingsMenu(pauseMenu); } },
      { label: 'Save & Quit to title', act() { G.saveNow(); G.toTitle(); } },
    ], { sub: true });
    m.back = null; return m;
  }
  G.pause = function () {
    if (G.screen !== 'game' || G.paused) return;
    releaseInput(true);
    G.paused = true; G.menu = pauseMenu(); A.musicLevel(0.3); A.light(0); A.hornStop();
  };
  G.unpause = function () { G.paused = false; G.menu = null; A.musicLevel(1); A.resume(); };

  // ---------------- input ----------------
  function isSpace(e) { return e.code === 'Space' || e.key === ' ' || e.key === 'Spacebar'; }
  function releaseInput(cancel) {
    if (!G.input.down) return;
    G.input.down = false;
    if (G.screen === 'game' && !G.paused) { if (G.ctrl && G.ctrl.cancel) G.ctrl.cancel(); else if (G.ctrl && G.ctrl.up && !cancel) G.ctrl.up(0); }
    G.morse.cur = null;
  }
  window.addEventListener('keydown', e => {
    A.init();
    if (isSpace(e)) {
      e.preventDefault();
      if (e.repeat || G.input.down) return;
      G.input.down = true; G.input.t0 = performance.now(); G.input.held = 0;
      onDown();
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      if (G.screen === 'game') { if (G.paused) { if (G.menu && G.menu.back) G.menu = G.menu.back(); else G.unpause(); } else G.pause(); }
      else if (G.menu && G.menu.back) G.menu = G.menu.back();
      return;
    }
    if (G.menu && (G.screen !== 'game' || G.paused)) {
      if (e.key === 'Enter') { e.preventDefault(); G.menu.select(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); G.menu.next(1); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); G.menu.next(-1); }
      return;
    }
    if (G.debug && G.screen === 'game') {
      if (/^[0-9]$/.test(e.key)) { const n = e.key === '0' ? 10 : +e.key; window.__game.skipTo(n); }
      if (e.key === 'n') { G.main && G.main.w && (G.main.w.t = 0); G.skipCap(); }
      if (e.key === 'f') G.settings.textFast = !G.settings.textFast;
    }
  });
  window.addEventListener('keyup', e => {
    if (!isSpace(e)) return;
    e.preventDefault();
    if (!G.input.down) return;
    const dur = (performance.now() - G.input.t0);
    G.input.down = false;
    onUp(dur);
  });
  window.addEventListener('blur', () => { if (G.screen === 'game') G.pause(); else releaseInput(true); A.hornStop(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G.screen === 'game') G.pause(); A.suspend(); } else A.resume(); });
  window.addEventListener('pagehide', () => { if (G.screen === 'game') G.saveNow(); });

  function onDown() {
    if (G.menu && (G.screen !== 'game' || G.paused)) { G.menu.hold = 0; G.menu.consumed = false; G.menu.holding = true; return; }
    if (G.screen !== 'game' || G.paused) return;
    if (G.morse.on) G.morse.cur = { t0: G.gt, on: 0, tot: 0 };
    if (G.ctrl && G.ctrl.down) G.ctrl.down();
    else if (!G.ctrl) G.skipCap();
  }
  function onUp(dur) {
    if (G.menu && (G.screen !== 'game' || G.paused)) {
      const m = G.menu; m.holding = false;
      if (!m.consumed) m.next(1);
      m.consumed = false; m.hold = 0; return;
    }
    if (G.screen !== 'game' || G.paused) return;
    if (G.morse.on && G.morse.cur) {
      const c = G.morse.cur; G.morse.cur = null;
      const sym = L.symbolFor(dur, G.dashMs());
      const reached = c.tot <= 0 ? true : ((c.on / c.tot) >= 0.45 || (G.morse.target ? !!G.morse.target() : false));
      G.morse.syms.push({ s: sym, reached }); G.morse.lastUp = G.gt;
      G.morse.display = G.morse.syms.slice(); G.morse.displayT = 3;
    }
    if (G.ctrl && G.ctrl.up) G.ctrl.up(dur);
  }
  // morse: track whether the target can see the light during the press; emit words after a gap
  function updateMorse(dt) {
    const M = G.morse;
    if (M.cur) { M.cur.tot += dt; if (!M.target || M.target()) M.cur.on += dt; }
    if (M.syms.length && !G.input.down && G.gt - M.lastUp > G.gapS()) {
      const pattern = M.syms.map(s => s.s).join(''), reached = M.syms.every(s => s.reached);
      const word = L.decode(pattern, G.st.known);
      M.syms = []; M.word = { word, pattern, reached, t: G.gt }; M.wordShow = 2.5;
      M.listeners.slice().forEach(fn => fn(M.word));
    }
    if (M.wordShow > 0) M.wordShow -= dt;
    if (M.displayT > 0 && !M.syms.length) M.displayT -= dt;
  }
  G.onWord = function (fn) { G.morse.listeners.push(fn); return () => { const i = G.morse.listeners.indexOf(fn); if (i >= 0) G.morse.listeners.splice(i, 1); }; };
  // ask: wait for a word that reaches the target (or silence after `time`). value = word | null
  G.ask = function (o) {
    const ask = { target: o.target || null, time: o.time || 20, t: 0, words: o.words || null, value: undefined, label: o.label || '', missed: 0 };
    G.asking = ask; G.morse.on = true;
    const off = G.onWord(w => {
      if (ask.value !== undefined) return;
      if (!w.reached) { ask.missed++; G.toast(o.missMsg || 'Not seen — the beam was turned away from him.', '#c9b8a0'); return; }
      if (w.word === '?') { G.toast('“' + L.glyphs(w.pattern) + '” isn’t in the codebook.', '#c9b8a0'); if (o.onGarble) o.onGarble(w); return; }
      if (ask.words && ask.words.indexOf(w.word) < 0) { G.toast(w.word + ' — not an answer to this.', '#c9b8a0'); return; }
      ask.value = w.word;
    });
    return {
      update(dt) {
        if (ask.value === undefined) { ask.t += dt; if (ask.t >= ask.time && !G.morse.syms.length && !G.input.down) ask.value = null; }
        if (ask.value !== undefined) { off(); if (G.asking === ask) G.asking = null; this.value = ask.value; return true; }
        return false;
      },
    };
  };

  // ---------------- main loop ----------------
  let last = performance.now(), fps = 60;
  function frame(now) {
    const rdt = Math.min(0.05, (now - last) / 1000); last = now; fps = fps * 0.95 + (1 / Math.max(rdt, 0.001)) * 0.05;
    G.t += rdt;
    if (G.input.down) G.input.held = (now - G.input.t0) / 1000;
    if (G.menu && G.menu.holding && G.input.down && (G.screen !== 'game' || G.paused)) {
      G.menu.hold = G.input.held / HOLD_SEL;
      if (G.menu.hold >= 1 && !G.menu.consumed) { G.menu.consumed = true; G.menu.select(); }
    }
    if (G.menu) G.menu.flash = Math.max(0, G.menu.flash - rdt * 3);
    const dt = (G.screen === 'game' && G.paused) ? 0 : rdt;
    G.dt = dt;
    if (dt > 0) {
      G.gt += dt;
      if (G.screen === 'game') {
        G.st.playtime += dt;
        if (G.main) G.main.step(dt);
        G.procs.forEach(p => p.step(dt)); G.procs = G.procs.filter(p => !p.done);
        updateMorse(dt);
        if (G.ctrl && G.ctrl.update) G.ctrl.update(dt);
      }
      if (G.scene && G.scene.update) G.scene.update(dt);
      updateCap(dt);
      G.toasts.forEach(t => (t.t += dt)); G.toasts = G.toasts.filter(t => t.t < t.life);
      G.hintT += dt; if (G.savedT > 0) G.savedT -= dt; if (G.codebookPulse > 0) G.codebookPulse -= dt;
      G.trauma = Math.max(0, G.trauma - dt * 0.9);
      G.flashFx = Math.max(0, G.flashFx - dt * 2.5);
    }
    const tr = G.trauma * G.trauma * 14;
    G.shakeX = tr * (Math.sin(G.t * 37.1) + Math.sin(G.t * 23.7) * 0.5); G.shakeY = tr * (Math.sin(G.t * 31.3 + 1) + Math.sin(G.t * 19.1) * 0.5);
    draw();
    requestAnimationFrame(frame);
  }

  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * sc, 0, 0, dpr * sc, ox * dpr, oy * dpr);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    ctx.save(); ctx.translate(G.shakeX, G.shakeY);
    if (G.scene && G.scene.draw) G.scene.draw(ctx);
    ctx.restore();
    if (G.flashFx > 0) { ctx.fillStyle = 'rgba(235,240,255,' + Math.min(0.85, G.flashFx) + ')'; ctx.fillRect(0, 0, W, H); }
    ctx.drawImage(vign, 0, 0);
    ctx.save(); ctx.globalAlpha = 0.045; const gx = (Math.random() * 256) | 0, gy = (Math.random() * 256) | 0; ctx.translate(-gx, -gy);
    ctx.fillStyle = ctx.createPattern(grain, 'repeat'); ctx.fillRect(gx, gy, W, H); ctx.restore();
    if (G.letterbox > 0) { ctx.fillStyle = '#000'; const h = 70 * G.letterbox; ctx.fillRect(0, 0, W, h); ctx.fillRect(0, H - h, W, h); }
    if (G.screen === 'game') { if (G.UI) G.UI.drawHud(ctx); drawCaption(ctx); drawHint(ctx); drawToasts(ctx); }
    if (G.fade > 0.002) { ctx.fillStyle = 'rgba(3,4,8,' + G.fade + ')'; ctx.fillRect(0, 0, W, H); }
    if (G.screen === 'game' && G.UI && G.UI.drawOver) G.UI.drawOver(ctx);
    if (G.screen === 'title') drawTitle(ctx);
    if (G.menu && (G.screen !== 'game' || G.paused)) drawMenu(ctx, G.menu);
    if (G.debug) { ctx.font = '12px monospace'; ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.textAlign = 'left'; ctx.fillText('ch ' + G.st.chapter + ' beat ' + G.st.beat + '  fps ' + fps.toFixed(0) + '  t ' + G.st.playtime.toFixed(0) + 's  ' + JSON.stringify(G.st.stats), 8, H - 8); }
    ctx.restore();
  }

  function drawCaption(c) {
    const cap = G.cap; if (!cap || cap.alpha <= 0) return;
    const sp = SPEAKERS[cap.who] || SPEAKERS.sys;
    const font = (sp.italic ? 'italic ' : '') + '25px ' + FONT;
    const lines = G.wrap(c, cap.text, 820, font);
    const lh = 34, nameH = sp.name ? 26 : 0, gl = cap.glyph ? 34 : 0;
    const h = lines.length * lh + 28 + nameH + gl, w = 880, x = (W - w) / 2, y = cap.pos === 'low' ? H - h - 120 : 34;
    c.save(); c.globalAlpha = cap.alpha;
    const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(6,9,16,0.72)'); g.addColorStop(1, 'rgba(6,9,16,0.58)');
    G.rr(c, x, y, w, h, 14); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(255,240,210,0.08)'; c.lineWidth = 1; c.stroke();
    let ty = y + 16;
    if (sp.name) { c.font = 'bold 17px ' + FONT; c.fillStyle = sp.col; c.textAlign = 'center'; c.fillText(sp.name.toUpperCase(), W / 2, ty + 14); ty += nameH; }
    if (cap.glyph) { c.font = 'bold 30px ' + FONT; c.fillStyle = '#ffe9b0'; c.textAlign = 'center'; c.fillText(cap.glyph, W / 2, ty + 26); ty += gl; }
    c.font = font; c.fillStyle = sp.col; c.textAlign = 'center';
    let left = Math.floor(cap.shown);
    for (let i = 0; i < lines.length; i++) {
      const L2 = lines[i]; const part = L2.slice(0, Math.max(0, left)); left -= L2.length + 1;
      c.fillText(part, W / 2, ty + 25 + i * lh);
    }
    c.restore();
  }
  function keycap(c, x, y, label, fill) {
    c.save(); G.rr(c, x - 46, y - 15, 92, 30, 7); c.fillStyle = 'rgba(20,24,32,0.75)'; c.fill(); c.strokeStyle = 'rgba(255,236,200,0.55)'; c.lineWidth = 1.5; c.stroke();
    if (fill > 0) { c.save(); c.clip(); c.fillStyle = 'rgba(255,220,150,0.35)'; c.fillRect(x - 46, y - 15, 92 * Math.min(1, fill), 30); c.restore(); }
    c.fillStyle = '#f3e6c8'; c.font = 'bold 13px ' + FONT; c.textAlign = 'center'; c.fillText(label, x, y + 5); c.restore();
  }
  G.keycap = keycap;
  function drawHint(c) {
    if (!G.hintText) return;
    const a = Math.min(1, G.hintT * 2) * (0.75 + 0.25 * Math.sin(G.t * 3));
    c.save(); c.globalAlpha = a; c.font = '20px ' + FONT;
    const tw = c.measureText(G.hintText).width; const x = W / 2 - (tw + 110) / 2, y = H - 46;
    const bg = c.createLinearGradient(x - 60, 0, x + tw + 170, 0); bg.addColorStop(0, 'rgba(4,6,12,0)'); bg.addColorStop(0.15, 'rgba(4,6,12,0.55)'); bg.addColorStop(0.85, 'rgba(4,6,12,0.55)'); bg.addColorStop(1, 'rgba(4,6,12,0)');
    c.fillStyle = bg; c.fillRect(x - 60, y - 24, tw + 230, 46);
    keycap(c, x + 46, y, 'SPACE', G.input.down ? 1 : 0);
    c.fillStyle = '#f3e6c8'; c.textAlign = 'left'; c.fillText(G.hintText, x + 106, y + 7); c.restore();
  }
  function drawToasts(c) {
    G.toasts.forEach((t, i) => {
      const a = Math.min(1, t.t * 3, (t.life - t.t) * 1.5);
      c.save(); c.globalAlpha = a; c.font = 'italic 18px ' + FONT; c.textAlign = 'right';
      const y = 210 + i * 30; const tw = c.measureText(t.text).width;
      G.rr(c, W - 36 - tw - 18, y - 21, tw + 30, 30, 8); c.fillStyle = 'rgba(6,9,16,0.55)'; c.fill();
      c.fillStyle = t.col; c.fillText(t.text, W - 36, y); c.restore();
    });
    if (G.savedT > 0) { c.save(); c.globalAlpha = Math.min(1, G.savedT) * 0.6; c.font = 'italic 14px ' + FONT; c.fillStyle = '#d8ccb0'; c.textAlign = 'right'; c.fillText(G.store.persistent ? 'saved' : 'progress kept for this tab only', W - 24, H - 18); c.restore(); }
  }
  function drawTitle(c) {
    c.save(); c.textAlign = 'center';
    const a = 1 - Math.min(1, G.fade * 1.2);
    c.globalAlpha = Math.max(0, a);
    c.font = '78px ' + FONT; c.fillStyle = '#f4e8cc'; c.shadowColor = 'rgba(255,210,140,0.5)'; c.shadowBlur = 30;
    c.fillText('HARROW LIGHT', W / 2, 160); c.shadowBlur = 0;
    c.font = 'italic 22px ' + FONT; c.fillStyle = '#cdbf9f'; c.fillText('a story in one light', W / 2, 200);
    if (!G.store.persistent) { c.font = 'italic 15px ' + FONT; c.fillStyle = '#b8a888'; c.fillText('This browser can’t save from a local file — progress lasts while this tab is open.', W / 2, H - 22); }
    c.restore();
  }
  function drawMenu(c, m) {
    const items = m.visible(); if (m.ix >= items.length) m.ix = 0;
    c.save(); c.textAlign = 'center';
    const isTitle = m.opts.title;
    if (!isTitle) { c.fillStyle = 'rgba(4,6,12,0.66)'; c.fillRect(0, 0, W, H); c.font = '44px ' + FONT; c.fillStyle = '#f1e3c4'; c.fillText(m.title, W / 2, 190); }
    const y0 = isTitle ? 318 : 270, gap = isTitle ? 46 : 56;
    if (isTitle) { c.shadowColor = 'rgba(0,0,0,0.9)'; c.shadowBlur = 8; }
    items.forEach((it, i) => {
      const sel = i === m.ix, y = y0 + i * gap;
      c.font = (sel ? '30px ' : '25px ') + FONT; c.fillStyle = sel ? '#ffeccc' : 'rgba(226,214,190,0.55)';
      const txt = label(it); c.fillText(txt, W / 2, y);
      if (sel) {
        const tw = c.measureText(txt).width;
        const lx = W / 2 - tw / 2 - 34; // lamp marker with hold ring
        G.glow(c, lx, y - 10, 26, 'rgba(255,214,140,1)', 0.5 + 0.2 * Math.sin(G.t * 4));
        c.beginPath(); c.arc(lx, y - 10, 9, 0, Math.PI * 2); c.strokeStyle = 'rgba(255,230,180,0.35)'; c.lineWidth = 3; c.stroke();
        if (m.hold > 0 && m.holding) { c.beginPath(); c.arc(lx, y - 10, 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, m.hold)); c.strokeStyle = '#ffe2a8'; c.stroke(); }
        if (it.sub && it.sub()) { c.font = 'italic 16px ' + FONT; c.fillStyle = 'rgba(220,205,175,0.75)'; const ls = G.wrap(c, it.sub(), 760, 'italic 16px ' + FONT); ls.forEach((l, k) => c.fillText(l, W / 2, H - 92 + k * 20)); }
        if (it.desc) { c.font = 'italic 16px ' + FONT; c.fillStyle = 'rgba(220,205,175,0.7)'; c.fillText(it.desc, W / 2, H - 120); }
      }
    });
    c.font = '15px ' + FONT; c.fillStyle = 'rgba(220,205,175,0.6)';
    c.fillText('tap Space: next     hold Space: choose' + (m.opts.sub ? '     Esc: back' : ''), W / 2, H - 48);
    c.restore();
  }

  // ---------------- boot ----------------
  G.boot = function () {
    window.__game = {
      get state() { return G.st; }, get chapter() { return G.st.chapter; }, get screen() { return G.screen; },
      skipTo(n, beat) { G.st.chapter = n; G.startChapter(n, beat || 0); return n; },
      G,
    };
    G.toTitle();
    G.fade = 1;
    requestAnimationFrame(frame);
  };
})();
