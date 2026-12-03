// Canvas, input (Space only in play), loop, scene manager, one-button menus, pause/settings overlay.
(function (G) {
  const NX = G.NX;
  const W = NX.W = 1280, H = NX.H = 720;
  NX.SERIF = 'Georgia, "Iowan Old Style", "Palatino Linotype", "Book Antiqua", serif';
  NX.TYPE = '"Courier New", Courier, monospace';
  NX.params = new URLSearchParams(G.location.search);
  NX.DEBUG = NX.params.get('debug') === '1';
  NX.SPEED = NX.DEBUG ? (+NX.params.get('speed') || 1) : 1;

  const canvas = NX.canvas = document.getElementById('c');
  const ctx = NX.ctx = canvas.getContext('2d');
  let scale = 1, dpr = 1, offX = 0, offY = 0;
  function resize() {
    dpr = Math.min(G.devicePixelRatio || 1, 2);
    const ww = G.innerWidth, wh = G.innerHeight;
    scale = Math.min(ww / W, wh / H);
    const cw = Math.round(W * scale), ch = Math.round(H * scale);
    canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
    canvas.style.left = Math.round((ww - cw) / 2) + 'px'; canvas.style.top = Math.round((wh - ch) / 2) + 'px';
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    offX = offY = 0;
  }
  G.addEventListener('resize', resize); resize();

  // ---------- settings ----------
  const defaults = { scan: 1, patient: false, text: 1, vol: 0.8, music: 0.7, motion: false };
  NX.settings = Object.assign({}, defaults);
  try { if (G.matchMedia && G.matchMedia('(prefers-reduced-motion: reduce)').matches) NX.settings.motion = true; } catch (e) { }
  NX.Store.probe();
  try { Object.assign(NX.settings, JSON.parse(NX.Store.get(NX.SET_KEY) || '{}')); } catch (e) { }
  NX.saveSettings = () => NX.Store.set(NX.SET_KEY, JSON.stringify(NX.settings));
  NX.saveSettings();
  NX.scanMul = () => [1.45, 1, 0.75][NX.settings.scan] * (NX.settings.patient ? 1.25 : 1);
  NX.timeMul = () => NX.settings.patient ? 1.7 : 1;
  NX.textCps = () => (NX.DEBUG ? 4 : 1) * [28, 42, 70][NX.settings.text];
  NX.listenCps = () => [16, 22, 32][NX.settings.text] * (NX.settings.patient ? 0.85 : 1);

  // ---------- input ----------
  const I = NX.Input = { down: false, t0: 0, captured: null };
  NX.now = () => performance.now();
  function isSpace(e) { return e.code === 'Space' || e.key === ' ' || e.key === 'Spacebar'; }
  G.addEventListener('keydown', e => {
    if (isSpace(e)) {
      e.preventDefault();
      if (e.repeat || I.down) return;
      NX.Audio.init();
      I.down = true; I.t0 = NX.now();
      route('onDown');
      return;
    }
    if (e.key === 'Escape') { e.preventDefault(); NX.Audio.init(); togglePause(); return; }
    const ov = NX.Game.overlay || (NX.Game.scene && NX.Game.scene.menu);
    if (ov && ov.menu) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); ov.menu.step(1); return; }
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); ov.menu.step(-1); return; }
      if (e.key === 'Enter') { e.preventDefault(); NX.Audio.init(); ov.menu.activate(); return; }
    }
    if (NX.DEBUG && NX.debugKey) NX.debugKey(e);
  }, { passive: false });
  G.addEventListener('keyup', e => {
    if (!isSpace(e)) return;
    e.preventDefault();
    if (!I.down) return;
    I.down = false;
    route('onUp', NX.now() - I.t0);
  }, { passive: false });
  function route(fn, arg) {
    const g = NX.Game;
    if (g.overlay) { g.overlay[fn] && g.overlay[fn](arg); return; }
    if (g.fade.busy) return;
    g.scene && g.scene[fn] && g.scene[fn](arg);
  }
  NX.heldMs = () => I.down ? NX.now() - I.t0 : 0;
  function lostFocus() {
    if (I.down) { I.down = false; const sc = NX.Game.scene; sc && sc.onCancel && sc.onCancel(); }
    if (NX.Game.scene && NX.Game.scene.pausable && !NX.Game.overlay) openPause();
    NX.Audio.suspend();
  }
  G.addEventListener('blur', lostFocus);
  document.addEventListener('visibilitychange', () => { if (document.hidden) lostFocus(); else NX.Audio.resume(); });
  G.addEventListener('focus', () => NX.Audio.resume());

  // ---------- one-button menu: tap = next, hold = choose ----------
  NX.Menu = function (items, opts) {
    this.items = items; this.i = 0; this.opts = opts || {}; this.holdT = 0; this.flash = 0; this.anim = items.map(() => 0);
    this.holdNeed = this.opts.hold || 0.55;
  };
  NX.Menu.prototype = {
    visible() { return this.items.filter(it => !it.hidden || !it.hidden()); },
    cur() { const v = this.visible(); return v[NX.clamp(this.i, 0, v.length - 1)]; },
    step(d) { const n = this.visible().length; this.i = (this.i + d + n) % n; NX.Audio.menuTick(); },
    activate() { const it = this.cur(); if (it && it.act) { NX.Audio.select(); this.flash = 1; it.act(); } },
    onDown() { this.holding = true; this.fired = false; this.holdT = 0; },
    onUp() { this.holding = false; if (!this.fired) this.step(1); this.holdT = 0; },
    update(dt) {
      if (this.holding && NX.Input.down) {
        this.holdT += dt;
        if (!this.fired && this.holdT >= this.holdNeed) { this.fired = true; this.activate(); }
      }
      this.flash = Math.max(0, this.flash - dt * 2);
      const v = this.visible();
      v.forEach((it, k) => { it._a = NX.damp(it._a || 0, k === this.i ? 1 : 0, 14, dt); });
    },
    draw(c, x, y, gap, align) {
      const v = this.visible();
      c.save(); c.textAlign = align || 'center'; c.textBaseline = 'middle';
      v.forEach((it, k) => {
        const a = it._a || 0, yy = y + k * gap;
        const label = it.label + (it.value ? '   ' + it.value() : '');
        c.font = (this.opts.size || 26) + 'px ' + NX.SERIF;
        c.fillStyle = `rgba(${Math.round(180 + 75 * a)},${Math.round(160 + 60 * a)},${Math.round(130 + 20 * a)},${0.55 + 0.45 * a})`;
        const xx = x + (align === 'left' ? 34 * a : 0);
        c.fillText(label, xx, yy);
        if (a > 0.05) {
          const w = c.measureText(label).width;
          const lx = align === 'left' ? xx - 26 : xx - w / 2 - 26;
          NX.gfx.lampDot(c, lx, yy, 7 * a, '#ffb347', a);
          if (k === this.i && this.holding && this.holdT > 0.08) {
            const p = NX.clamp(this.holdT / this.holdNeed, 0, 1);
            c.strokeStyle = 'rgba(255,200,120,0.95)'; c.lineWidth = 3;
            c.beginPath(); c.arc(lx, yy, 14, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); c.stroke();
          }
        }
      });
      c.restore();
    },
  };

  // ---------- game shell ----------
  const Game = NX.Game = {
    scene: null, overlay: null, t: 0, fade: { a: 1, dir: -1, busy: false, cb: null, speed: 1.6 }, shake: 0,
    setScene(sc) {
      if (this.scene && this.scene.exit) this.scene.exit();
      this.scene = sc; sc.enter && sc.enter();
    },
    go(makeScene, speed) {
      if (this.fade.busy) return;
      const f = this.fade; f.busy = true; f.dir = 1; f.speed = speed || 1.6;
      f.cb = () => { this.setScene(makeScene()); f.dir = -1; };
    },
    addShake(v) { if (!NX.settings.motion) this.shake = Math.min(1, this.shake + v); },
  };

  function togglePause() {
    if (Game.overlay) { Game.overlay.close(); return; }
    if (Game.scene && Game.scene.pausable) openPause();
  }
  function openPause() {
    if (Game.overlay) return;
    Game.overlay = NX.makePause();
  }
  NX.openPause = openPause;

  NX.makeSettingsMenu = function (back) {
    const S = NX.settings, A = NX.Audio;
    const items = [
      { label: 'Scan speed', value: () => ['Slow', 'Normal', 'Fast'][S.scan], act: () => { S.scan = (S.scan + 1) % 3; NX.saveSettings(); } },
      { label: 'Patient mode', value: () => S.patient ? 'On' : 'Off', act: () => { S.patient = !S.patient; NX.saveSettings(); } },
      { label: 'Text speed', value: () => ['Slow', 'Normal', 'Fast'][S.text], act: () => { S.text = (S.text + 1) % 3; NX.saveSettings(); } },
      { label: 'Volume', value: () => Math.round(S.vol * 100) + '%', act: () => { S.vol = S.vol >= 1 ? 0 : Math.round((S.vol + 0.2) * 10) / 10; A.setVolume(S.vol); NX.saveSettings(); } },
      { label: 'Music', value: () => Math.round(S.music * 100) + '%', act: () => { S.music = S.music >= 1 ? 0 : Math.round((S.music + 0.25) * 100) / 100; A.setMusicVol(S.music); NX.saveSettings(); } },
      { label: 'Reduced motion', value: () => S.motion ? 'On' : 'Off', act: () => { S.motion = !S.motion; NX.saveSettings(); } },
      { label: 'Back', act: back },
    ];
    return new NX.Menu(items, { size: 24, hold: 0.45 });
  };

  NX.makePause = function () {
    const ov = { t: 0, mode: 'main' };
    const main = new NX.Menu([
      { label: 'Resume', act: () => ov.close() },
      { label: 'Settings', act: () => { ov.mode = 'settings'; ov.menu = NX.makeSettingsMenu(() => { ov.mode = 'main'; ov.menu = main; }); } },
      { label: 'Save & Quit to Title', act: () => { const sc = Game.scene; sc && sc.saveNow && sc.saveNow(); Game.overlay = null; NX.Audio.setHum(0); Game.go(() => NX.makeTitle()); } },
    ], { size: 28, hold: 0.45 });
    ov.menu = main;
    ov.close = () => { Game.overlay = null; NX.Audio.resume(); };
    ov.onDown = () => ov.menu.onDown();
    ov.onUp = () => ov.menu.onUp();
    ov.update = dt => { ov.t += dt; ov.menu.update(dt); };
    ov.draw = c => {
      const a = Math.min(1, ov.t * 4);
      c.fillStyle = `rgba(8,6,5,${0.78 * a})`; c.fillRect(0, 0, W, H);
      c.save(); c.globalAlpha = a;
      c.textAlign = 'center'; c.fillStyle = '#e8d3a8'; c.font = 'italic 44px ' + NX.SERIF;
      c.fillText(ov.mode === 'main' ? 'Off the line' : 'Settings', W / 2, 170);
      c.font = '16px ' + NX.SERIF; c.fillStyle = 'rgba(232,211,168,0.6)';
      c.fillText('Tap Space: next  ·  Hold Space: choose  ·  Arrows/Enter also work  ·  Esc: resume', W / 2, 650);
      ov.menu.draw(c, W / 2, ov.mode === 'main' ? 300 : 240, ov.mode === 'main' ? 64 : 46);
      c.restore();
    };
    NX.Audio.setHum(0);
    return ov;
  };

  // ---------- loop ----------
  let last = NX.now();
  function frame() {
    const tNow = NX.now();
    let dt = Math.min(0.05, (tNow - last) / 1000) * NX.SPEED; last = tNow;
    Game.t += dt;
    const f = Game.fade;
    if (f.dir > 0) { f.a += dt * f.speed; if (f.a >= 1) { f.a = 1; const cb = f.cb; f.cb = null; cb && cb(); } }
    else if (f.dir < 0) { f.a -= dt * f.speed; if (f.a <= 0) { f.a = 0; f.dir = 0; f.busy = false; } }
    const steps = Math.max(1, Math.ceil(dt / 0.034 - 1e-9));
    for (let i = 0; i < steps; i++) {
      if (Game.overlay) Game.overlay.update(dt / steps);
      else if (Game.scene && Game.scene.update) Game.scene.update(dt / steps);
    }
    NX.Audio.musicTick && NX.Audio.musicTick();
    Game.shake = Math.max(0, Game.shake - dt * 1.6);
    // draw
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    const s = scale * dpr;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.save();
    if (Game.shake > 0) {
      const tr = Game.shake * Game.shake, tt = Game.t * 30;
      ctx.translate(NX.noise(tt) * 14 * tr, NX.noise(tt + 50) * 10 * tr);
      ctx.rotate(NX.noise(tt + 99) * 0.012 * tr);
    }
    if (Game.scene && Game.scene.draw) Game.scene.draw(ctx);
    ctx.restore();
    if (Game.overlay) Game.overlay.draw(ctx);
    if (f.a > 0) { ctx.fillStyle = `rgba(0,0,0,${NX.ease.inOutSine(f.a)})`; ctx.fillRect(0, 0, W, H); }
    if (NX.DEBUG && NX.drawDebug) NX.drawDebug(ctx);
    requestAnimationFrame(frame);
  }
  NX.startLoop = () => requestAnimationFrame(frame);
})(window);
