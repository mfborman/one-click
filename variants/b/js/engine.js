// engine.js — canvas, loop, input, camera, particles, captions, scripts, menus, saves.
(function () {
  const SL = window.SL;
  const W = SL.W = 1280, H = SL.H = 720;
  const Q = new URLSearchParams(location.search);
  SL.debug = Q.get('debug') === '1';
  const cv = document.getElementById('c'), ctx = cv.getContext('2d');
  SL.ctx = ctx;
  let scaleK = 1;
  function resize() {
    const ww = window.innerWidth, wh = window.innerHeight;
    const s = Math.min(ww / W, wh / H), cw = Math.floor(W * s), ch = Math.floor(H * s);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    cv.style.left = Math.floor((ww - cw) / 2) + 'px'; cv.style.top = Math.floor((wh - ch) / 2) + 'px';
    cv.width = Math.floor(cw * dpr); cv.height = Math.floor(ch * dpr);
    scaleK = cv.width / W;
  }
  window.addEventListener('resize', resize); resize();

  // ---------- store & settings ----------
  let backend; try { backend = window.localStorage; } catch (e) { backend = null; }
  SL.store = SL.Store(backend || SL.memoryBackend());
  SL.settings = Object.assign({ assist: 0, reduced: 0, text: 1, vol: 0.8 }, SL.store.get('settings', {}));
  try { if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches && SL.store.get('settings', null) == null) SL.settings.reduced = 1; } catch (e) { }
  SL.saveSettings = () => SL.store.set('settings', SL.settings);
  SL.saveSettings(); // also proves storage works early
  SL.assistK = () => SL.settings.assist ? 1.6 : 1; // timing-window multiplier
  SL.state = SL.newState();

  // ---------- input ----------
  const I = SL.input = { down: false, pressed: false, released: false, held: 0, lastHeld: 0, any: false };
  let paused = false, pauseMenu = null;
  function isSpace(e) { return e.code === 'Space' || e.key === ' ' || e.key === 'Spacebar'; }
  window.addEventListener('keydown', e => {
    if (isSpace(e) || e.key === 'Enter' || e.key.startsWith('Arrow')) e.preventDefault();
    if (isSpace(e) || e.key === 'Enter') SL.audio && SL.audio.unlock();
    if (e.key === 'Escape') { if (SL.scene && SL.scene.pausable) togglePause(); return; }
    if (paused) { pauseMenu && pauseMenu.key(e); return; }
    if (SL.debug && SL.scene && SL.scene.debugKey) SL.scene.debugKey(e);
    if (!isSpace(e) || e.repeat) return;
    if (!I.down) { I.down = true; I.pressed = true; I.held = 0; }
  });
  window.addEventListener('keyup', e => {
    if (isSpace(e)) e.preventDefault();
    if (paused) { pauseMenu && pauseMenu.keyup(e); return; }
    if (!isSpace(e)) return;
    if (I.down) { I.down = false; I.released = true; I.lastHeld = I.held; }
  });
  function loseFocus() {
    if (I.down) { I.down = false; I.held = 0; } // lost keyup: not a deliberate release
    if (SL.scene && SL.scene.pausable && !paused) togglePause();
    SL.audio && SL.audio.suspend();
  }
  window.addEventListener('blur', loseFocus);
  document.addEventListener('visibilitychange', () => { if (document.hidden) loseFocus(); });
  window.addEventListener('pagehide', () => SL.scene && SL.scene.onSave && SL.scene.onSave());

  // ---------- camera ----------
  const cam = SL.cam = { x: 0, y: 0, ppm: 40, trauma: 0, rot: 0, sx: 0, sy: 0, tx: 0, ty: 0, tppm: 40, follow: 4 };
  cam.set = (x, y, ppm) => { cam.x = cam.tx = x; cam.y = cam.ty = y; if (ppm) cam.ppm = cam.tppm = ppm; };
  cam.target = (x, y, ppm) => { cam.tx = x; cam.ty = y; if (ppm) cam.tppm = ppm; };
  cam.shake = a => { cam.trauma = Math.min(1, cam.trauma + a * (SL.settings.reduced ? 0.25 : 1)); };
  cam.update = dt => {
    cam.x = SL.damp(cam.x, cam.tx, cam.follow, dt); cam.y = SL.damp(cam.y, cam.ty, cam.follow, dt);
    cam.ppm = SL.damp(cam.ppm, cam.tppm, cam.follow * 0.6, dt);
    cam.trauma = Math.max(0, cam.trauma - dt * 1.4);
    const t = SL.time, s = cam.trauma * cam.trauma;
    cam.sx = 16 * s * SL.noise(t * 23); cam.sy = 16 * s * SL.noise(t * 23 + 50); cam.rot = 0.03 * s * SL.noise(t * 19 + 90);
  };
  cam.begin = c => {
    c.save(); c.translate(W / 2 + cam.sx, H / 2 + cam.sy); c.rotate(cam.rot);
    c.scale(cam.ppm, -cam.ppm); c.translate(-cam.x, -cam.y);
  };
  cam.end = c => c.restore();
  cam.toScreen = (x, y) => [W / 2 + (x - cam.x) * cam.ppm + cam.sx, H / 2 - (y - cam.y) * cam.ppm + cam.sy];
  cam.left = () => cam.x - W / 2 / cam.ppm; cam.right = () => cam.x + W / 2 / cam.ppm;
  cam.bottom = () => cam.y - H / 2 / cam.ppm; cam.top = () => cam.y + H / 2 / cam.ppm;

  // ---------- time / hit-stop ----------
  SL.time = 0; SL.timeScale = 1; let hitstop = 0, slowT = 0, slowK = 1;
  SL.hitstop = s => { hitstop = Math.max(hitstop, s); };
  SL.slowmo = (k, s) => { slowK = k; slowT = s; };

  // ---------- particles (world space) ----------
  const P = []; SL.particles = P;
  SL.emit = function (o) { if (P.length > 900) P.shift(); const p = Object.assign({ vx: 0, vy: 0, life: 1, size: 0.05, g: 0, drag: 0, type: 'dot', color: '#fff', add: false, a: 1, grow: 0 }, o); p.max = p.life; P.push(p); return p; };
  SL.burst = function (x, y, n, o) {
    if (SL.settings.reduced) n = Math.ceil(n / 2);
    for (let i = 0; i < n; i++) {
      const a = (o.ang == null ? Math.random() * Math.PI * 2 : o.ang + (Math.random() - 0.5) * (o.spread || 1));
      const sp = (o.speed || 2) * (0.4 + Math.random() * 0.8);
      SL.emit(Object.assign({}, o, { x: x + (Math.random() - 0.5) * (o.jit || 0), y: y + (Math.random() - 0.5) * (o.jit || 0), vx: Math.cos(a) * sp + (o.bvx || 0), vy: Math.sin(a) * sp + (o.bvy || 0), life: (o.life || 1) * (0.6 + Math.random() * 0.6), size: (o.size || 0.05) * (0.6 + Math.random() * 0.8) }));
    }
  };
  function updParticles(dt) {
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i]; p.life -= dt; if (p.life <= 0) { P.splice(i, 1); continue; }
      p.vy -= p.g * dt; p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt;
      if (p.wind) p.vx += p.wind * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.size += p.grow * dt;
    }
  }
  SL.drawParticles = function (c, layer) {
    for (const p of P) {
      if ((p.layer || 0) !== (layer || 0)) continue;
      const f = p.life / p.max, a = p.a * (p.fade === 'in' ? Math.sin(f * Math.PI) : f);
      c.globalAlpha = Math.max(0, Math.min(1, a));
      c.globalCompositeOperation = p.add ? 'lighter' : 'source-over';
      if (p.type === 'streak') {
        c.strokeStyle = p.color; c.lineWidth = p.size; c.lineCap = 'round';
        const k = p.len || 0.06; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * k, p.y - p.vy * k); c.stroke();
      } else if (p.type === 'glow') {
        SL.art.glow(c, p.x, p.y, p.size, p.color, 1);
      } else {
        c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, Math.max(0.001, p.size), 0, 6.283); c.fill();
      }
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  };

  // ---------- captions ----------
  const SPK = SL.speakers = {
    cal: { name: 'Cal', col: '#f0c37a' }, wren: { name: 'Wren', col: '#ff8a76' },
    isa: { name: 'Isa', col: '#f6e7b4', italic: true }, narr: { name: '', col: '#e9eef2', italic: true },
  };
  const lines = [];
  SL.lines = lines;
  // anchor: function returning world [x,y] (caption floats above) or null for a bottom caption.
  SL.say = function (who, text, o) {
    o = o || {};
    const sp = 34 * SL.settings.text * (SL.debug ? 3 : 1);
    const ln = { who, text, anchor: o.at || null, t: 0, cps: sp, done: false, hold: o.hold || (1.1 + text.length / 17) / Math.sqrt(SL.settings.text) / (SL.debug ? 2.5 : 1), alpha: 0, small: o.small };
    // one caption per speaker at a time
    for (const l of lines) if (l.who === who && !l.dead) l.dead = true;
    lines.push(ln);
    if (SL.audio && who !== 'narr') SL.audio.voice(who, text.length);
    return ln;
  };
  SL.clearLines = () => { for (const l of lines) l.dead = true; };
  function updLines(dt) {
    for (let i = lines.length - 1; i >= 0; i--) {
      const l = lines[i]; l.t += dt;
      const typed = l.t * l.cps;
      if (l.dead) { l.alpha -= dt * 4; if (l.alpha <= 0) { l.done = true; lines.splice(i, 1); } continue; }
      l.alpha = Math.min(1, l.alpha + dt * 5);
      if (typed >= l.text.length && l.t > l.text.length / l.cps + l.hold) l.dead = true;
    }
  }
  // tap during pure dialogue: finish typing / advance (only when the scene allows it)
  SL.skipLine = function () {
    for (const l of lines) if (!l.dead) {
      if (l.t * l.cps < l.text.length) l.t = l.text.length / l.cps;
      else l.dead = true;
      return true;
    }
    return false;
  };
  function wrap(c, text, maxW) {
    const words = text.split(' '), out = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (c.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
    if (cur) out.push(cur); return out;
  }
  SL.wrap = wrap;
  SL.FONT = 'Georgia, "Iowan Old Style", "Palatino Linotype", "Book Antiqua", serif';
  function drawLines(c) {
    let bottomY = H - 70;
    for (const l of lines) {
      const s = SPK[l.who] || SPK.narr, shown = l.text.slice(0, Math.floor(l.t * l.cps));
      const fs = l.small ? 19 : 23;
      c.font = (s.italic ? 'italic ' : '') + fs + 'px ' + SL.FONT;
      const ws = wrap(c, l.text, l.anchor ? 380 : 760);
      const lw = Math.max(...ws.map(w => c.measureText(w).width));
      const lh = fs * 1.3, bh = ws.length * lh + 18, bw = lw + 30;
      let x, y;
      if (l.anchor) {
        const a = l.anchor(); const p = cam.toScreen(a[0], a[1]);
        x = SL.clamp(p[0] - bw / 2, 16, W - bw - 16); y = SL.clamp(p[1] - bh - 14, 14, H - bh - 90);
      } else { x = W / 2 - bw / 2; y = bottomY - bh; bottomY = y - 8; }
      c.globalAlpha = l.alpha * 0.82; c.fillStyle = 'rgba(12,14,22,0.78)';
      rr(c, x, y, bw, bh, 12); c.fill();
      c.globalAlpha = l.alpha; c.fillStyle = s.col; c.fillRect(x + 10, y + 9, 3, bh - 18);
      c.textBaseline = 'top'; c.textAlign = 'left';
      // typewriter across wrapped lines
      let left = shown.length;
      ws.forEach((w, i) => { const part = w.slice(0, Math.max(0, left)); left -= w.length + 1; c.fillStyle = s.col; c.fillText(part, x + 20, y + 9 + i * lh); });
      c.globalAlpha = 1;
    }
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  SL.rr = rr;

  // ---------- hints, whispers, cards, fade ----------
  let hint = null; const whispers = [];
  SL.hint = (text, dur) => { hint = { text, t: 0, dur: dur || 5 }; };
  SL.clearHint = () => { if (hint) hint.t = Math.max(hint.t, hint.dur - 0.4); };
  // small italic feedback near a world anchor ("she felt free")
  SL.whisper = (text, at, col) => { if (whispers.some(w => w.text === text && w.t < 2)) return; whispers.push({ text, at, col: col || '#ffd9b0', t: 0 }); };
  let card = null; SL.card = (num, title, sub) => { card = { num, title, sub, t: 0 }; };
  SL.cardActive = () => !!card;
  let fadeA = 1, fadeT = 0, fadeSp = 1; SL.fade = (to, s) => { fadeT = to; fadeSp = 1 / (s || 1); };
  SL.fadeDone = () => Math.abs(fadeA - fadeT) < 0.01;
  SL.fadeA = () => fadeA;
  function drawOverlay(c, dt) {
    for (let i = whispers.length - 1; i >= 0; i--) {
      const w = whispers[i]; w.t += dt; if (w.t > 3.2) { whispers.splice(i, 1); continue; }
      const a = w.at(), p = cam.toScreen(a[0], a[1]);
      c.globalAlpha = Math.min(1, w.t * 3) * Math.min(1, (3.2 - w.t) * 1.5);
      c.font = 'italic 18px ' + SL.FONT; c.textAlign = 'left'; c.textBaseline = 'middle';
      const wx = SL.clamp(p[0] + 26, 10, W - 220), wy = SL.clamp(p[1] + 10 - w.t * 12 + i * 22, 30, H - 60);
      c.fillStyle = 'rgba(10,12,20,0.45)'; c.fillText(w.text, wx + 1, wy + 1);
      c.fillStyle = w.col; c.fillText(w.text, wx, wy);
    }
    c.globalAlpha = 1;
    if (hint) {
      hint.t += dt; if (hint.t > hint.dur) hint = null; else {
        const a = Math.min(1, hint.t * 3, (hint.dur - hint.t) * 2.5);
        c.globalAlpha = a * 0.9; c.font = '600 17px ' + SL.FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
        const tw = c.measureText(hint.text).width + 36; c.fillStyle = 'rgba(10,12,20,0.6)'; rr(c, W / 2 - tw / 2, H - 46, tw, 32, 16); c.fill();
        c.fillStyle = '#f4ead8'; c.fillText(hint.text, W / 2, H - 30); c.globalAlpha = 1;
      }
    }
    if (card) {
      card.t += dt; const T = card.t, a = Math.min(1, T * 1.2) * Math.min(1, Math.max(0, (4.6 - T) * 1.2));
      if (T > 4.6) card = null; else {
        c.globalAlpha = a * 0.55; c.fillStyle = '#05060a'; c.fillRect(0, H / 2 - 110, W, 220);
        c.globalAlpha = a; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillStyle = '#d9c9a8'; c.font = '16px ' + SL.FONT; c.fillText(card.num, W / 2, H / 2 - 58);
        c.fillStyle = '#fff4e2'; c.font = '54px ' + SL.FONT; c.fillText(card.title, W / 2, H / 2 - 6);
        c.fillStyle = '#cfd6dd'; c.font = 'italic 20px ' + SL.FONT; c.fillText(card.sub, W / 2, H / 2 + 50);
        c.globalAlpha = 1;
      }
    }
    fadeA = SL.damp(fadeA, fadeT, 6 * fadeSp, dt); if (Math.abs(fadeA - fadeT) < 0.004) fadeA = fadeT;
    if (fadeA > 0.002) { c.globalAlpha = fadeA; c.fillStyle = '#04050a'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  }

  // ---------- choice gesture: hold to commit X, or let the window run out ----------
  // returns obj {result:null|'hold'|'release'}; drawn in screen space near a world anchor.
  let gesture = null;
  SL.choice = function (o) {
    gesture = Object.assign({ t: 0, win: 7, need: 1.1, fill: 0, result: null, armed: false }, o);
    gesture.win *= SL.assistK();
    if (SL.audio) SL.audio.choiceCue();
    return gesture;
  };
  function updGesture(dt) {
    const g = gesture; if (!g || g.result) return;
    g.t += dt;
    if (!I.down) g.armed = true; // must press fresh inside the window
    if (I.down && g.armed) g.fill = Math.min(1, g.fill + dt / g.need); else g.fill = Math.max(0, g.fill - dt * 1.5);
    if (g.fill >= 1) { g.result = 'hold'; SL.audio && SL.audio.confirm(); }
    else if (g.t >= g.win && g.fill < 0.05) { g.result = 'release'; }
    else if (g.t >= g.win + 2.5) g.result = g.fill > 0.5 ? 'hold' : 'release';
    if (g.result) { const r = g; setTimeout(() => { if (gesture === r) gesture = null; }, 600); }
  }
  function drawGesture(c) {
    const g = gesture; if (!g) return;
    const a = g.at ? g.at() : [cam.x, cam.y]; const p = cam.toScreen(a[0], a[1]);
    const x = SL.clamp(p[0], 160, W - 160), y = SL.clamp(p[1] - (g.dy || 0), 120, H - 140);
    const k = g.result ? Math.max(0, 1 - (g.done = (g.done || 0) + 1 / 36)) : 1;
    c.globalAlpha = k;
    // window timer arc
    const rem = Math.max(0, 1 - g.t / g.win);
    c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.arc(x, y, 34, 0, 6.283); c.stroke();
    c.strokeStyle = 'rgba(160,200,255,0.55)'; c.beginPath(); c.arc(x, y, 34, -Math.PI / 2, -Math.PI / 2 + rem * 6.283); c.stroke();
    c.lineWidth = 7; c.strokeStyle = '#ffd48a'; c.beginPath(); c.arc(x, y, 24, -Math.PI / 2, -Math.PI / 2 + g.fill * 6.283); c.stroke();
    c.fillStyle = 'rgba(255,240,210,' + (0.25 + 0.5 * g.fill) + ')'; c.beginPath(); c.arc(x, y, 6 + 6 * g.fill, 0, 6.283); c.fill();
    c.font = '600 17px ' + SL.FONT; c.textBaseline = 'middle';
    c.textAlign = 'right'; c.fillStyle = '#ffd48a'; c.fillText('HOLD · ' + g.hold, x - 50, y);
    c.textAlign = 'left'; c.fillStyle = '#a8c8ff'; c.fillText(g.release + ' · WAIT', x + 50, y);
    c.globalAlpha = 1;
  }
  SL.gestureActive = () => gesture && !gesture.result;

  // ---------- scripts (generator coroutines) ----------
  const tasks = [];
  SL.run = function (gen, owner) { const t = { gen, wait: null, owner, dead: false }; tasks.push(t); return t; };
  SL.killTasks = owner => { for (const t of tasks) if (!owner || t.owner === owner) t.dead = true; };
  function updTasks(dt) {
    for (let i = 0; i < tasks.length; i++) {
      const t = tasks[i]; if (t.dead) continue;
      let guard = 0, ldt = dt;
      while (!t.dead && guard++ < 20) {
        const w = t.wait;
        if (typeof w === 'number') { t.wait -= ldt; if (t.wait > 0) break; ldt = 0; }
        else if (typeof w === 'function') { if (!w()) break; }
        else if (w && typeof w === 'object') {
          if ('done' in w && !w.done) break;
          if ('result' in w && !w.result) break;
        }
        let r; try { r = t.gen.next(); } catch (err) { console.error(err); t.dead = true; break; }
        if (r.done) { t.dead = true; t.result = r.value; break; }
        t.wait = r.value == null ? 0.0001 : r.value;
        if (typeof t.wait === 'number') break;
      }
    }
    for (let i = tasks.length - 1; i >= 0; i--) if (tasks[i].dead) tasks.splice(i, 1);
  }

  // ---------- chapters ----------
  SL.chapters = {};
  SL.defChapter = (n, def) => { def.n = n; SL.chapters[n] = def; };
  SL.ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  SL.checkpoint = function (beat) {
    const st = SL.state; st.beat = beat;
    const ch = SL.chapters[st.chapter];
    st.recap = (ch && ch.recap && ch.recap[beat]) || (ch ? ch.title : '');
    SL.store.save(st);
  };
  SL.flag = (k, v) => { if (v === undefined) return SL.state.flags[k]; SL.state.flags[k] = v; };
  SL.adj = function (d, text, at) {
    const out = SL.adjust(SL.state, d), F = SL.state.flags;
    if ((d.freedom || 0) < 0) F.heldBack = (F.heldBack || 0) + 1; // quoted back in ch5
    if ((d.trust || 0) < 0) F.dropped = (F.dropped || 0) + 1;
    if ((d.trust || 0) > 0) F.there = (F.there || 0) + 1;
    if (text && at) SL.whisper(text, at, (d.trust || 0) + (d.freedom || 0) >= 0 ? '#ffd9b0' : '#a9c6ff');
    if (SL.audio) SL.audio.feel((d.trust || 0) + (d.freedom || 0));
    return out;
  };

  const ChapterScene = function (n, beat) {
    const def = SL.chapters[n];
    const self = Object.create(def);
    self.pausable = true; self.n = n; self.beat = beat;
    SL.state.chapter = n;
    SL.clearLines(); SL.killTasks(); P.length = 0; gesture = null; hint = null;
    SL.timeScale = 1; cam.trauma = 0;
    if (SL.audio) { SL.audio.heart(0); SL.audio.creak(0); SL.audio.reel(0); }
    self.setup(beat);
    SL.checkpoint(beat);
    if (def.music && SL.audio) SL.audio.music(def.music);
    SL.fade(0, 1.2);
    const runner = function* () {
      if (beat === 0) { SL.card('Chapter ' + SL.ROMAN[n], def.title, def.sub); yield 1.2; }
      for (let b = beat; b < def.beats.length; b++) {
        self.beat = b; if (b !== beat) SL.checkpoint(b);
        yield* def.beats[b].call(self);
      }
      // chapter end: knot ceremony then next chapter
      yield* SL.knotCeremony(n);
      SL.fade(1, 1.2); yield () => SL.fadeDone();
      if (n < 10) { SL.state.chapter = n + 1; SL.state.beat = 0; SL.store.save(SL.state); SL.go(ChapterScene(n + 1, 0)); }
      else SL.go(SL.CreditsScene());
    };
    SL.run(runner(), self);
    self.onSave = () => SL.store.save(SL.state);
    self.debugKey = e => { if (/^[0-9]$/.test(e.key)) SL.skipTo(e.key === '0' ? 10 : +e.key); };
    return self;
  };
  SL.ChapterScene = ChapterScene;

  let knotShow = null;
  SL.knotCeremony = function* (n) {
    knotShow = { t: 0, n };
    if (SL.audio) SL.audio.knot();
    yield 4.2;
    knotShow = null;
  };
  function drawKnotShow(c, dt) {
    if (!knotShow) return;
    knotShow.t += dt; const t = knotShow.t, a = Math.min(1, t * 1.5, Math.max(0, (4.2 - t) * 1.5));
    c.globalAlpha = a * 0.6; c.fillStyle = '#05060a'; c.fillRect(0, H - 170, W, 170); c.globalAlpha = a;
    SL.art.knotCord(c, W / 2, H - 92, SL.state.knots, Math.min(1, t / 1.6), knotShow.n);
    const k = SL.state.knots.find(k => k.ch === knotShow.n);
    if (k) { c.font = 'italic 19px ' + SL.FONT; c.textAlign = 'center'; c.fillStyle = '#efe2c8'; c.fillText(k.label, W / 2, H - 38); }
    c.globalAlpha = 1;
  }

  // ---------- scene manager ----------
  SL.go = function (scene) { SL.scene = scene; };
  SL.skipTo = function (n, beat) {
    paused = false; pauseMenu = null;
    const st = SL.state; st.chapter = n;
    SL.go(ChapterScene(n, beat || 0));
  };

  // ---------- one-button menus (tap = next, hold = select) ----------
  SL.Menu = function (items, o) {
    const m = { items, i: 0, hold: 0, o: o || {}, lock: true };
    m.update = function (dt) {
      if (!I.down) m.lock = false;
      if (I.pressed) m.hold = 0;
      if (I.down && !m.lock) { m.hold += dt; if (m.hold >= 0.7) { m.hold = 0; m.lock = true; m.select(); } }
      else if (I.released && !m.lock) { m.next(); } // any press released before the ring fills = next
      if (!I.down) m.hold = Math.max(0, m.hold - dt * 3);
    };
    m.next = () => { m.i = (m.i + 1) % m.items.length; SL.audio && SL.audio.tick(); };
    m.prev = () => { m.i = (m.i + m.items.length - 1) % m.items.length; SL.audio && SL.audio.tick(); };
    m.select = () => { const it = m.items[m.i]; SL.audio && SL.audio.confirm(); it.act && it.act(); };
    m.draw = function (c, x, y, gap) {
      gap = gap || 46;
      m.items.forEach((it, j) => {
        const sel = j === m.i, yy = y + j * gap;
        const label = typeof it.label === 'function' ? it.label() : it.label;
        c.font = (sel ? '600 ' : '') + '26px ' + SL.FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillStyle = sel ? '#fff3dc' : 'rgba(230,225,215,0.55)';
        c.fillText(label, x, yy);
        if (sel) {
          const tw = c.measureText(label).width;
          c.strokeStyle = 'rgba(255,212,138,0.35)'; c.lineWidth = 3; c.beginPath(); c.arc(x - tw / 2 - 26, yy, 10, 0, 6.283); c.stroke();
          c.strokeStyle = '#ffd48a'; c.beginPath(); c.arc(x - tw / 2 - 26, yy, 10, -Math.PI / 2, -Math.PI / 2 + Math.min(1, m.hold / 0.7) * 6.283); c.stroke();
          if (it.note) { c.font = 'italic 15px ' + SL.FONT; c.fillStyle = 'rgba(230,220,200,0.6)'; c.fillText(it.note, x, yy + 22); }
        }
      });
      c.font = 'italic 15px ' + SL.FONT; c.fillStyle = 'rgba(230,225,215,0.5)'; c.textAlign = 'center';
      c.fillText('tap Space: next   ·   hold Space: choose', x, y + m.items.length * gap + 12);
    };
    m.key = function (e) {
      if (e.key === 'ArrowDown') m.next(); else if (e.key === 'ArrowUp') m.prev();
      else if (e.key === 'Enter') m.select();
      else if (isSpace(e) && !e.repeat) { I.down = true; I.pressed = true; I.held = 0; }
    };
    m.keyup = function (e) { if (isSpace(e) && I.down) { I.down = false; I.released = true; I.lastHeld = I.held; } };
    return m;
  };

  function settingsItems(back) {
    const S = SL.settings;
    return [
      { label: () => 'Assist: ' + (S.assist ? 'Gentle (wider windows)' : 'Off'), act: () => { S.assist = S.assist ? 0 : 1; SL.saveSettings(); } },
      { label: () => 'Motion: ' + (S.reduced ? 'Reduced' : 'Full'), act: () => { S.reduced = S.reduced ? 0 : 1; SL.saveSettings(); } },
      { label: () => 'Text speed: ' + ({ 0.7: 'Slow', 1: 'Normal', 1.6: 'Fast' }[S.text] || 'Normal'), act: () => { S.text = S.text === 1 ? 1.6 : S.text === 1.6 ? 0.7 : 1; SL.saveSettings(); } },
      { label: () => 'Volume: ' + Math.round(S.vol * 100) + '%', act: () => { S.vol = S.vol >= 1 ? 0 : Math.round((S.vol + 0.2) * 10) / 10; SL.saveSettings(); SL.audio && SL.audio.setVol(S.vol); } },
      { label: 'Back', act: back },
    ];
  }
  SL.settingsItems = settingsItems;

  function togglePause() {
    if (paused) { paused = false; pauseMenu = null; SL.audio && SL.audio.resume(); return; }
    paused = true; I.down = false;
    const main = () => SL.Menu([
      { label: 'Resume', act: () => togglePause() },
      { label: 'Settings', act: () => { const m = SL.Menu(settingsItems(() => { pauseMenu = main(); })); m.title = 'Settings'; pauseMenu = m; } },
      { label: 'Save & Quit to title', act: () => { SL.store.save(SL.state); paused = false; pauseMenu = null; SL.killTasks(); SL.clearLines(); SL.go(SL.TitleScene()); } },
    ]);
    pauseMenu = main(); pauseMenu.title = 'Paused';
  }
  SL.togglePause = togglePause;
  SL.isPaused = () => paused;

  function drawPause(c) {
    c.fillStyle = 'rgba(6,8,14,0.72)'; c.fillRect(0, 0, W, H);
    c.textAlign = 'center'; c.fillStyle = '#fff3dc'; c.font = '44px ' + SL.FONT; c.fillText(pauseMenu.title || 'Paused', W / 2, 150);
    pauseMenu.draw(c, W / 2, 260, 52);
    if (SL.state.knots.length) SL.art.knotCord(c, W / 2, H - 80, SL.state.knots, 1, -1);
    c.font = 'italic 16px ' + SL.FONT; c.fillStyle = 'rgba(230,225,215,0.55)';
    c.fillText('Chapter ' + SL.ROMAN[SL.state.chapter] + (SL.store.persistent ? ' · progress is saved at every checkpoint' : ' · this browser cannot save from a local file'), W / 2, H - 30);
  }

  // ---------- main loop ----------
  let last = performance.now(), fps = 60;
  function frame(now) {
    requestAnimationFrame(frame);
    try { step(now); } catch (err) { console.error(err); }
  }
  function step(now) {
    let dt = Math.min(0.05, (now - last) / 1000); last = now;
    fps = SL.lerp(fps, 1 / Math.max(dt, 1e-3), 0.05);
    ctx.setTransform(scaleK, 0, 0, scaleK, 0, 0);
    if (paused) {
      if (I.down) I.held += dt;
      pauseMenu && pauseMenu.update(dt);
    } else {
      if (I.down) I.held += dt;
      let sdt = dt;
      if (hitstop > 0) { hitstop -= dt; sdt = 0; }
      if (slowT > 0) { slowT -= dt; sdt *= slowK; }
      sdt *= SL.timeScale;
      SL.time += sdt; SL.dt = sdt; SL.rdt = dt;
      if (SL.scene) SL.scene.update(sdt, dt);
      updGesture(sdt); updTasks(sdt); updParticles(sdt); updLines(dt); cam.update(dt);
      if (SL.state && SL.scene && SL.scene.pausable) SL.state.playMs += dt * 1000;
    }
    I.pressed = false; I.released = false;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    if (SL.scene) SL.scene.draw(ctx, dt);
    drawLines(ctx); drawGesture(ctx); drawKnotShow(ctx, paused ? 0 : dt); drawOverlay(ctx, paused ? 0 : dt);
    if (paused && pauseMenu) drawPause(ctx);
    if (SL.debug) {
      ctx.setTransform(scaleK, 0, 0, scaleK, 0, 0); ctx.globalAlpha = 1;
      ctx.font = '12px monospace'; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(255,255,255,0.7)';
      const st = SL.state;
      ctx.fillText(`fps ${fps.toFixed(0)}  ch ${st.chapter}.${st.beat}  trust ${st.trust.toFixed(0)}  freedom ${st.freedom.toFixed(0)}  play ${(st.playMs / 60000).toFixed(1)}m  [1-9,0 jump]`, 8, 14);
      if (SL.scene && SL.scene.dbg) ctx.fillText(SL.scene.dbg(), 8, 30);
    }
  }

  // ---------- test hook ----------
  window.__game = {
    get state() { return SL.state; },
    get chapter() { return SL.state.chapter; },
    get beat() { return SL.state.beat; },
    skipTo: (n, b) => SL.skipTo(n, b),
    get scene() { return SL.scene; },
    SL,
  };

  SL.boot = function () {
    SL.go(SL.TitleScene());
    requestAnimationFrame(t => { last = t; frame(t); });
  };
})();
