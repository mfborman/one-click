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
  // Esc/blur mid-hold must never count as letting go (ch9 jump, ch10 spool): the hold is frozen across the pause.
  // frozen: the held key-state survives until a real keyup or a fresh press takes it over; swallowUp: the menu's own Space
  let heldAtPause = null, frozen = false, swallowUp = false;
  function isSpace(e) { return e.code === 'Space' || e.key === ' ' || e.key === 'Spacebar'; }
  window.addEventListener('keydown', e => {
    if (isSpace(e) || e.key === 'Enter' || e.key.startsWith('Arrow')) e.preventDefault();
    if (isSpace(e) || e.key === 'Enter') SL.audio && SL.audio.unlock();
    if (e.key === 'Escape') { if (SL.scene && SL.scene.pausable) togglePause(); return; }
    if (paused) { pauseMenu && pauseMenu.key(e); return; }
    if (SL.debug && SL.scene && SL.scene.debugKey) SL.scene.debugKey(e);
    if (!isSpace(e) || e.repeat) return;
    swallowUp = false;
    if (frozen) { frozen = false; return; } // a fresh press takes over the frozen hold: still one hold, no new tap
    if (!I.down) { I.down = true; I.pressed = true; I.held = 0; }
  });
  window.addEventListener('keyup', e => {
    if (isSpace(e)) e.preventDefault();
    if (paused) { pauseMenu && pauseMenu.keyup(e); return; }
    if (!isSpace(e)) return;
    if (swallowUp) { swallowUp = false; return; } // the key-up of the hold that chose "Resume"
    frozen = false;
    if (I.down) { I.down = false; I.released = true; I.lastHeld = I.held; }
  });
  function loseFocus() {
    if (I.down && !(SL.scene && SL.scene.pausable && !paused)) { I.down = false; I.held = 0; } // lost keyup: not a deliberate release (in play, togglePause freezes it)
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
    for (const l of lines) if (l.who === who && !l.dead && !l.expire) {
      const typed = l.text.length / l.cps, normal = l.t - l.text.length / (l.cps / SL.settings.text); // readable time it would have had at Normal
      l.expire = typed + Math.max(1.2, normal) / SL.settings.text; if (l.t >= l.expire) l.dead = true;
    }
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
      if (typed >= l.text.length && l.t > l.text.length / l.cps + l.hold || l.expire && l.t >= l.expire) l.dead = true;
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
    const placed = SL.gestureActive() ? [{ x: W / 2 - 330, y: 52, w: 660, h: 88 }] : []; // the choice pill, then each anchored caption: no overprinting
    for (const l of lines) {
      const s = SPK[l.who] || SPK.narr, shown = l.text.slice(0, Math.floor(l.t * l.cps));
      const fs = l.small ? 19 : 23;
      c.font = (s.italic ? 'italic ' : '') + fs + 'px ' + SL.FONT;
      const a = l.anchor && l.anchor(); // an anchor may return null: fall back to a bottom caption
      const ws = wrap(c, l.text, a ? (l.text.length > 70 ? 560 : 380) : 760); // a long quote-back widens rather than stacking 4 rows over a head
      const lw = Math.max(...ws.map(w => c.measureText(w).width));
      const lh = fs * 1.3, bh = ws.length * lh + 18, bw = lw + 30;
      let x, y;
      if (a) {
        const p = cam.toScreen(a[0], a[1]);
        x = SL.clamp(p[0] - bw / 2, 16, W - bw - 16); y = SL.clamp(p[1] - bh - 14, 14, H - bh - 90);
        for (const r of placed) if (x < r.x + r.w && x + bw > r.x && y < r.y + r.h + 6 && y + bh + 6 > r.y) y = r.y - bh - 8 >= 14 ? r.y - bh - 8 : r.y + r.h + 8;
        placed.push({ x, y, w: bw, h: bh });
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
  // ---------- try-it panel: teach a verb with nothing at stake until the player has done it ----------
  // yield* SL.practice({ text, done: () => bool, need: seconds it must last, nudge: plainer text after 12 s, max: seconds before it moves on anyway,
  //   fail: () => bool (ends the try without a tick, e.g. to let the scene explain and offer another go) }) -> true when done
  let drill = null;
  SL.practice = function* (o) {
    const d = drill = { text: o.text, nudge: o.nudge, t: 0, p: 0, ok: 0, need: o.need || 0 }, max = (o.max || 45) * SL.assistK();
    let got = true;
    while (true) {
      yield 0; d.t += SL.dt;
      const on = !!o.done(); d.p = on ? d.p + SL.dt : Math.max(0, d.p - SL.dt * 0.5);
      if (on && d.p >= d.need || d.t > max) break; // never a wall
      if (o.fail && o.fail()) { got = false; break; }
    }
    if (got) { d.ok = 1; SL.audio && SL.audio.confirm(); yield 1; }
    if (drill === d) drill = null;
    return got;
  };
  SL.practicing = () => drill && !drill.ok ? drill.text : ''; // the live instruction, for scenes and tests
  function drawDrill(c) {
    const d = drill, nag = !d.ok && d.nudge && d.t > 12, text = nag ? d.nudge : d.text;
    c.font = '600 19px ' + SL.FONT; const tw = Math.max(c.measureText(text).width, 120) + 120, x = W / 2 - tw / 2, y = 18, h = 58;
    c.globalAlpha = Math.min(1, d.t * 4) * (d.ok ? 0.75 : 1); c.fillStyle = 'rgba(10,12,20,0.72)'; rr(c, x, y, tw, h, 14); c.fill();
    if (nag) { c.strokeStyle = 'rgba(255,214,140,' + (0.45 + 0.35 * Math.sin(d.t * 5)) + ')'; c.lineWidth = 2; rr(c, x, y, tw, h, 14); c.stroke(); }
    const kx = x + 16, ky = y + 13, on = I.down && !d.ok; // the Space key, lit while it is held
    c.fillStyle = d.ok ? '#7fd08a' : on ? '#ffd98c' : 'rgba(255,255,255,0.16)'; rr(c, kx, ky, 72, 32, 7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 1.5; rr(c, kx, ky, 72, 32, 7); c.stroke();
    c.fillStyle = d.ok || on ? '#1a1408' : '#f4ead8'; c.font = '700 13px ' + SL.FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(d.ok ? '✓' : 'SPACE', kx + 36, ky + 16);
    c.fillStyle = '#f4ead8'; c.font = '600 19px ' + SL.FONT; c.textAlign = 'left'; c.fillText(text, kx + 88, y + (d.need ? 25 : 29));
    c.fillStyle = 'rgba(255,214,140,0.8)'; c.font = '600 11px ' + SL.FONT; c.fillText(d.ok ? 'GOT IT' : 'TRY IT', x + 16, y + 52);
    if (d.need && !d.ok) { const bw = tw - 120; c.fillStyle = 'rgba(255,255,255,0.15)'; c.fillRect(kx + 88, y + 42, bw, 4); c.fillStyle = '#ffd98c'; c.fillRect(kx + 88, y + 42, bw * SL.clamp(d.p / d.need, 0, 1), 4); }
    c.globalAlpha = 1;
  }
  function drawOverlay(c, dt) {
    if (drill && !paused) drawDrill(c);
    for (let i = whispers.length - 1; i >= 0; i--) {
      const w = whispers[i]; w.t += dt; if (w.t > 3.2) { whispers.splice(i, 1); continue; }
      const a = (w.at && w.at()) || [cam.x, cam.y], p = cam.toScreen(a[0], a[1]);
      c.globalAlpha = Math.min(1, w.t * 3) * Math.min(1, (3.2 - w.t) * 1.5);
      c.font = 'italic 18px ' + SL.FONT; c.textAlign = 'left'; c.textBaseline = 'middle';
      const tw = c.measureText(w.text).width, wx = SL.clamp(p[0] + 26, 20, W - 20 - tw), wy = SL.clamp(p[1] + 10 - w.t * 12 + i * 30, 30, H - 60);
      c.fillStyle = 'rgba(10,12,20,0.55)'; rr(c, wx - 10, wy - 14, tw + 20, 28, 14); c.fill(); // readable on snow and sky
      c.fillStyle = w.col; c.fillText(w.text, wx, wy);
    }
    c.globalAlpha = 1;
    if (hint && !paused) {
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
    if (I.down && g.armed) { g.touched = true; g.fill = Math.min(1, g.fill + dt / g.need); } else g.fill = Math.max(0, g.fill - dt * 1.5);
    if (g.fill >= 1) { g.result = 'hold'; SL.audio && SL.audio.confirm(); }
    else if (g.t >= g.win && g.fill < 0.05) { g.result = 'release'; }
    else if (g.t >= g.win + 2.5) g.result = g.fill > 0.5 ? 'hold' : 'release';
    if (g.result === 'release' && !g.touched) { // never pressed: a silence, remembered
      const n = SL.state.chapter;
      SL.silenceMark(Object.assign({ c: 'Said nothing. So: ' + g.release + (/[.!?"]$/.test(g.release) ? '' : '.'), w: 'You went quiet on me. You do that.' }, SILENT[n + ':' + g.release], g.silent, { id: n + ':' + g.release }));
    }
    if (g.result) { const r = g; setTimeout(() => { if (gesture === r) gesture = null; }, 600); }
  }
  function drawGesture(c) {
    const g = gesture; if (!g) return;
    const x = W / 2, y = 96; // choices always live top-centre, on their own pill (never over a caption)
    const k = g.result ? Math.max(0, 1 - (g.done = (g.done || 0) + 1 / 36)) : 1;
    c.globalAlpha = k;
    c.fillStyle = 'rgba(10,12,20,0.8)'; rr(c, x - 330, y - 44, 660, 88, 44); c.fill();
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
  let beatSave = null; // the state as of the current beat's checkpoint: a resumed beat replays from here, so it can't count twice
  SL.checkpoint = function (beat) {
    const st = SL.state; st.beat = beat;
    const ch = SL.chapters[st.chapter];
    st.recap = (ch && ch.recap && ch.recap[beat]) || (ch ? ch.title : '');
    SL.store.save(st); beatSave = JSON.stringify(st);
  };
  SL.saveResume = () => { const s = beatSave ? JSON.parse(beatSave) : SL.state; s.playMs = SL.state.playMs; return SL.store.save(s); };
  SL.flag = (k, v) => { if (v === undefined) return SL.state.flags[k]; SL.state.flags[k] = v; };
  // what happened in the current chapter (saved with the state, so it survives a mid-chapter reload)
  SL.ledger = function () {
    const st = SL.state, n = st.chapter;
    if (!st.cur || st.cur.ch !== n) st.cur = { ch: n, t0: st.trust, f0: st.freedom, flags: Object.keys(st.flags), notes: {}, silent: [] };
    return st.cur;
  };
  // silence ledger: every no-press window is remembered and quoted back later (ch5, ch8, ch10)
  const SILENT = {
    '2:one more': { c: 'She asked for one more route. I didn\'t say no. She climbed into the sunset.', w: 'When I begged for one more route, you didn\'t say no. You just let me climb.' },
    '6:climb on': { c: 'My hands shook on her rope and I didn\'t say a word. I climbed on.', w: 'On the sea cliff you were shaking, and you didn\'t say a word. You just climbed.' },
    '6:"Your lead."': { c: 'She asked who would lead. I let her answer it.', w: 'When I asked who leads, you didn\'t even argue.' },
    '7:she keeps it': { c: 'She held out Isa\'s journal. I didn\'t take it back.', w: 'You let me keep Mum\'s journal. You never asked for it back.' },
    '9:tell her': { c: 'At the cairn I stopped holding it in, and told her.', w: 'At the cairn you finally stopped holding it in.' },
  };
  SL.silenceMark = function (e) {
    const st = SL.state; st.silence = st.silence || [];
    e = Object.assign({ ch: st.chapter }, e); e.id = e.id || e.ch + ':' + e.c;
    if (st.silence.some(s => s.id === e.id)) return; // a replayed beat after a reload
    st.silence.push(e); SL.ledger().silent.push(e.c);
  };
  SL.silences = (from, to) => (SL.state.silence || []).filter(s => s.ch >= (from || 0) && s.ch <= (to || 99));
  SL.adj = function (d, text, at) {
    const d0 = d; if (text) d = SL.capRepeat(SL.ledger().notes[text], d);
    const out = SL.adjust(SL.state, d), F = SL.state.flags;
    if ((d0.freedom || 0) < 0) F.heldBack = (F.heldBack || 0) + 1; // quoted back in ch5 (every time, even once it stops costing)
    if ((d0.trust || 0) < 0) F.dropped = (F.dropped || 0) + 1;
    if ((d0.trust || 0) > 0) F.there = (F.there || 0) + 1;
    if (text) { const N = SL.ledger().notes, q = N[text] || (N[text] = { n: 0, s: 0 }); q.n++; q.s += (d.trust || 0) + (d.freedom || 0); }
    if (text && at) SL.whisper(text, at, (d0.trust || 0) + (d0.freedom || 0) >= 0 ? '#ffd9b0' : '#a9c6ff');
    if (SL.audio) SL.audio.feel((d.trust || 0) + (d.freedom || 0));
    return out;
  };

  const ChapterScene = function (n, beat) {
    const def = SL.chapters[n];
    const self = Object.create(def);
    self.pausable = true; self.n = n; self.beat = beat;
    SL.state.chapter = n;
    SL.clearLines(); SL.killTasks(); P.length = 0; gesture = null; hint = null;
    SL.timeScale = 1; cam.trauma = 0; logShow = null;
    if (SL.audio) { SL.audio.heart(0); SL.audio.creak(0); SL.audio.reel(0); }
    if (beat === 0) {
      const st = SL.state;
      SL.drift(st, n); // once per chapter, even if beat 0 is resumed
      st.cur = null; SL.store.set('snap' + n, st); // chapter select after the credits replays from here
    }
    SL.ledger();
    self.setup(beat);
    SL.checkpoint(beat);
    if (def.music && SL.audio) SL.audio.music(def.music);
    SL.fade(0, 1.2);
    const runner = function* () {
      if (beat === 0) { SL.card('Chapter ' + SL.ROMAN[n], def.title, def.sub); yield 3.4; } // the opening line gets its own screen, not the card's
      for (let b = beat; b < def.beats.length; b++) {
        self.beat = b; if (b !== beat) SL.checkpoint(b);
        yield* def.beats[b].call(self);
      }
      // chapter end: knot ceremony then next chapter
      yield* SL.knotCeremony(n);
      yield* SL.logbook(n, self);
      SL.fade(1, 1.2); yield () => SL.fadeDone();
      if (n < 10) { SL.state.chapter = n + 1; SL.state.beat = 0; SL.store.save(SL.state); SL.go(ChapterScene(n + 1, 0)); }
      else SL.go(SL.CreditsScene());
    };
    SL.run(runner(), self);
    self.onSave = SL.saveResume;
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

  // ---------- Cal's logbook: a hand-written page after every knot, built from what actually happened ----------
  // A chapter may define logbook(ledger) -> {lines:[...], remember, mood}; otherwise lines come from the whispers.
  let logShow = null;
  const HAND = '"Segoe Print", "Bradley Hand", "Chalkboard SE", "Comic Sans MS", cursive';
  SL.HAND = HAND;
  const TIMES = ['', '', 'Twice.', 'Three times.', 'Four times.', 'Five times.'];
  const CALLBACK = ['gaveSpool', 'star', 'promise', 'oneMore', 'raftAlone', 'caughtJump', 'otherEnd', 'cramp', 'dragonfly', 'admittedFear', 'alps', 'sawHarness', 'sawMap', 'gaveHarness', 'ch6take', 'ch6lead', 'readJournal', 'jumpAnswer', 'journal', 'kept', 'ch8', 'kiteLost', 'toldTruth', 'ridgeJump'];
  const KCOL = { warm: '#f2b544', free: '#ff7a5c', held: '#7fb2ff', frayed: '#8b8f99', gold: '#e8c860' };
  const calVoice = s => { s = s.replace(/\byou (were|could)\b/g, (m, v) => 'I ' + (v === 'were' ? 'was' : v)).replace(/^you\b/, 'I').replace(/\byou\b/g, 'me'); return s[0].toUpperCase() + s.slice(1); };
  function autoLines(L) {
    const notes = Object.entries(L.notes).sort((a, b) => b[1].n - a[1].n), out = [];
    for (const e of [notes.find(e => e[1].s > 0), notes.find(e => e[1].s < 0)]) if (e) out.push(calVoice(e[0]) + '.' + (e[1].n > 1 ? ' ' + (TIMES[e[1].n] || 'Again and again.') : ''));
    return out;
  }
  function moodLine(L) {
    const st = SL.state, dt = st.trust - L.t0, df = st.freedom - L.f0, T = dt > 3 ? 1 : dt < -3 ? -1 : 0, F = df > 3 ? 1 : df < -3 ? -1 : 0;
    return {
      '1,1': 'She trusts me more, and she went higher. Both at once. I didn\'t know that was allowed.',
      '1,0': 'She leans on me a little more tonight.',
      '1,-1': 'She leaned on me today. She also looked smaller. I don\'t like that trade.',
      '0,1': 'She went a little higher today. I let her.',
      '0,0': 'An ordinary day. Those count too.',
      '0,-1': 'I kept her close. She noticed.',
      '-1,1': 'She got further away today. Some of that was me letting go. Some of it wasn\'t.',
      '-1,0': 'I wasn\'t where she needed me today.',
      '-1,-1': 'Held too tight and still dropped her. Wrong at both ends of the rope.',
    }[T + ',' + F];
  }
  SL.logbook = function* (n, self) {
    const L = SL.ledger(), st = SL.state, def = SL.chapters[n];
    let cu = null; try { cu = self && self.logbook ? self.logbook(L) : null; } catch (e) { console.error(e); }
    const ink = ((cu && cu.lines) || autoLines(L)).filter(Boolean).slice(0, 3);
    const lines = ink.map(t => ({ t }));
    if (L.silent.length && n < 10) lines.push({ t: L.silent[L.silent.length - 1], pencil: true }); // what you didn't say, in pencil
    if (lines.length < 4) lines.push({ t: (cu && cu.mood) || moodLine(L) });
    const fresh = Object.keys(st.flags).some(k => CALLBACK.includes(k) && !L.flags.includes(k));
    st.logs = st.logs || {}; st.logs[n] = lines.map(l => l.t);
    const k = st.knots.find(k => k.ch === n);
    logShow = { n, t: 0, w: 0, ct: 0, lines, title: 'Ch. ' + SL.ROMAN[n] + ' — ' + def.title, sub: def.sub, knot: k, remember: fresh ? (cu && cu.remember) || 'Something about today will come back.' : null };
    logShow.total = lines.reduce((a, l) => a + l.t.length + 12, 0);
    if (self) { self.lock = true; self.lockInput = true; }
    SL.audio && SL.audio.page();
    let armed = false;
    while (true) {
      yield 0;
      if (n === 10) { if (logShow.w >= logShow.total && (logShow.idle = (logShow.idle || 0) + SL.rdt) > 4) break; continue; } // the last page closes itself: the spool release stays the last press
      if (!I.down) armed = true;
      if (armed && I.pressed && logShow.t > 0.8) { if (logShow.w < logShow.total) logShow.w = logShow.total; else break; }
    }
    logShow.closing = true; SL.audio && SL.audio.page();
    yield 0.55; logShow = null;
  };
  SL.logActive = () => !!logShow;
  let paperCv = null;
  function paper(PW, PH) { // pre-rendered paper: tone, fibres, foxing, ruled lines, margin, coffee ring
    if (paperCv) return paperCv;
    paperCv = document.createElement('canvas'); paperCv.width = PW; paperCv.height = PH;
    const c = paperCv.getContext('2d'), r = SL.rng(77);
    const g = c.createLinearGradient(0, 0, PW, PH); g.addColorStop(0, '#f4ead2'); g.addColorStop(0.6, '#efe1c2'); g.addColorStop(1, '#e6d3ad'); c.fillStyle = g; c.fillRect(0, 0, PW, PH);
    for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '120,90,50' : '255,255,240'},${0.03 + r() * 0.05})`; c.fillRect(r() * PW, r() * PH, 1 + r() * 2, 1); }
    for (let i = 0; i < 9; i++) { const x = r() * PW, y = r() * PH, rr = 8 + r() * 30, sg = c.createRadialGradient(x, y, 0, x, y, rr); sg.addColorStop(0, 'rgba(150,110,60,0.10)'); sg.addColorStop(1, 'rgba(150,110,60,0)'); c.fillStyle = sg; c.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    c.strokeStyle = 'rgba(80,115,170,0.28)'; c.lineWidth = 1; for (let y = 124; y < PH - 20; y += 36) { c.beginPath(); c.moveTo(0, y + 0.5); c.lineTo(PW, y + 0.5); c.stroke(); }
    c.strokeStyle = 'rgba(200,70,60,0.45)'; c.beginPath(); c.moveTo(88.5, 0); c.lineTo(88.5, PH); c.stroke();
    c.strokeStyle = 'rgba(120,80,40,0.13)'; c.lineWidth = 7; c.beginPath(); c.arc(PW - 150, PH - 70, 46, 0.4, 5.6); c.stroke(); c.lineWidth = 2; c.beginPath(); c.arc(PW - 146, PH - 66, 40, 1.2, 5.9); c.stroke();
    const eg = c.createRadialGradient(PW / 2, PH / 2, PH * 0.3, PW / 2, PH / 2, PW * 0.62); eg.addColorStop(0, 'rgba(0,0,0,0)'); eg.addColorStop(1, 'rgba(110,70,30,0.22)'); c.fillStyle = eg; c.fillRect(0, 0, PW, PH);
    return paperCv;
  }
  function sketchKnot(c, x, y, s, kind) { // an overhand (trefoil) knot in ink, with a coloured-pencil body
    const pts = [], col = KCOL[kind] || '#d8c7a0';
    const P = t => [Math.sin(t) + 2 * Math.sin(2 * t), -(Math.cos(t) - 2 * Math.cos(2 * t))];
    const a = 0.5, b = 6.283 - 0.5, d0 = P(a), d1 = P(a + 0.01), e0 = P(b), e1 = P(b - 0.01);
    for (let k = 4; k > 0; k--) pts.push([d0[0] - (d1[0] - d0[0]) * k * 30, d0[1] - (d1[1] - d0[1]) * k * 30]);
    for (let t = a; t <= b; t += 0.05) pts.push(P(t));
    for (let k = 1; k <= 4; k++) pts.push([e0[0] - (e1[0] - e0[0]) * k * 30, e0[1] - (e1[1] - e0[1]) * k * 30]);
    const path = (from, to, j) => { c.beginPath(); for (let i = from; i < to; i++) { const p = pts[i], jx = SL.noise(i * 0.37 + j) * 0.05, jy = SL.noise(i * 0.41 + j + 9) * 0.05; i === from ? c.moveTo(x + (p[0] + jx) * s, y + (p[1] + jy) * s) : c.lineTo(x + (p[0] + jx) * s, y + (p[1] + jy) * s); } };
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    A_glowWash(c, x, y, s * 3.4, col);
    const half = pts.length >> 1;
    for (const [from, to] of [[0, half + 1], [half, pts.length]]) { // second half drawn over the first: a crossing
      c.strokeStyle = 'rgba(34,40,60,0.9)'; c.lineWidth = s * 0.5; path(from, to, 0); c.stroke();
      c.strokeStyle = col; c.lineWidth = s * 0.34; path(from, to, 0); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = s * 0.08; path(from, to, 3); c.stroke();
    }
    c.strokeStyle = 'rgba(34,40,60,0.55)'; c.lineWidth = 1.2; // twist hatching
    for (let i = 2; i < pts.length - 1; i += 2) { const p = pts[i], q = pts[i + 1], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, px = x + p[0] * s, py = y + p[1] * s; c.beginPath(); c.moveTo(px - nx * s * 0.15 + dx / L * 3, py - ny * s * 0.15 + dy / L * 3); c.lineTo(px + nx * s * 0.15 - dx / L * 3, py + ny * s * 0.15 - dy / L * 3); c.stroke(); }
    if (kind === 'frayed') for (const e of [pts[0], pts[pts.length - 1]]) for (let f = 0; f < 6; f++) { c.beginPath(); c.moveTo(x + e[0] * s, y + e[1] * s); c.lineTo(x + e[0] * s + Math.cos(f * 1.1) * 12, y + e[1] * s + Math.sin(f * 1.1) * 12); c.stroke(); }
    c.restore();
  }
  function A_glowWash(c, x, y, r, col) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, SL.art.rgba(col, 0.28)); g.addColorStop(1, SL.art.rgba(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  function drawLogbook(c, dt) {
    const L = logShow; if (!L) return;
    L.t += dt; if (L.closing) L.ct += dt;
    else if (L.t > 0.7) L.w = Math.min(L.total, L.w + dt * 40 * SL.settings.text * (SL.debug ? 2 : 1));
    const k = L.closing ? 1 - SL.ease.inCubic(Math.min(1, L.ct / 0.5)) : SL.ease.outCubic(Math.min(1, L.t / 0.7));
    const PW = 880, PH = 520;
    c.save();
    c.fillStyle = `rgba(5,6,10,${0.62 * k})`; c.fillRect(0, 0, W, H);
    c.translate(W / 2, H / 2 - 14 + (1 - k) * H * 0.9); c.rotate(-0.014 + (1 - k) * 0.06);
    c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(-PW / 2 + 12, -PH / 2 + 16, PW, PH);
    c.drawImage(paper(PW, PH), -PW / 2, -PH / 2);
    const x0 = -PW / 2 + 110, ink = '#22304f';
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillStyle = ink; c.font = '30px ' + HAND; c.fillText(L.title, x0, -PH / 2 + 62);
    c.fillStyle = 'rgba(70,70,80,0.75)'; c.font = 'italic 16px ' + SL.FONT; c.fillText(L.sub, x0, -PH / 2 + 92);
    // the lines, written in as you watch; silences in pencil with a margin note
    let left = L.w, y = -PH / 2 + 156;
    c.font = '22px ' + HAND;
    for (const ln of L.lines) {
      const rows = wrap(c, ln.t, 470);
      if (left <= 0) break;
      if (ln.pencil) { c.save(); c.font = 'italic 13px ' + SL.FONT; c.fillStyle = 'rgba(90,90,100,0.8)'; c.textAlign = 'right'; c.fillText('unsaid', x0 - 30, y - 4); c.restore(); }
      c.fillStyle = ln.pencil ? 'rgba(85,88,98,0.85)' : ink;
      for (const r of rows) {
        const part = r.slice(0, Math.max(0, Math.floor(left))); left -= r.length + 1;
        c.fillText(part, x0, y);
        if (part.length < r.length && part.length > 0) { const pw = c.measureText(part).width; c.beginPath(); c.arc(x0 + pw + 3, y - 4, 2, 0, 6.283); c.fill(); }
        y += 36; if (left <= 0) break;
      }
      left -= 12;
    }
    // the chapter's knot, sketched on the right
    const kx = PW / 2 - 150, ky = -50;
    if (L.knot) {
      const kp = SL.clamp((L.t - 0.4) / 0.8, 0, 1);
      c.save(); c.globalAlpha = kp; c.translate(kx, ky); c.rotate(0.08); c.scale(0.8 + 0.2 * kp, 0.8 + 0.2 * kp);
      sketchKnot(c, 0, 0, 27, L.knot.kind); c.restore();
      c.globalAlpha = kp; c.fillStyle = 'rgba(60,60,70,0.85)'; c.font = 'italic 15px ' + SL.FONT; c.textAlign = 'center';
      wrap(c, L.knot.label, 230).forEach((r, i) => c.fillText(r, kx, ky + 136 + i * 20)); c.globalAlpha = 1;
    }
    if (L.remember && L.w >= L.total) {
      const a = Math.min(1, (L.ra = (L.ra || 0) + dt) / 1.2);
      c.save(); c.globalAlpha = a; c.translate(kx - 10, PH / 2 - 40); c.rotate(-0.04);
      c.fillStyle = '#8a4a3a'; c.font = '17px ' + HAND; c.textAlign = 'center'; c.fillText(L.remember, 0, 0);
      const tw = Math.min(260, c.measureText(L.remember).width); c.strokeStyle = 'rgba(138,74,58,0.6)'; c.lineWidth = 1.5; c.beginPath();
      for (let i = 0; i <= 20; i++) { const xx = -tw / 2 + tw * i / 20, yy = 8 + Math.sin(i * 1.3) * 2; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); c.restore();
    }
    c.restore();
    if (!L.closing && L.t > 0.8 && L.n !== 10) {
      c.fillStyle = 'rgba(10,12,20,0.6)'; rr(c, W / 2 - 130, H - 38, 260, 30, 15); c.fill(); // a pill, like the hints: the way on is always readable
      c.globalAlpha = 0.65 + 0.25 * Math.sin(L.t * 3); c.fillStyle = '#f4ead8'; c.font = 'italic 16px ' + SL.FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(L.w < L.total ? 'Space — finish the page' : 'Space — close the logbook', W / 2, H - 23); c.globalAlpha = 1;
    }
  }

  // ---------- scene manager ----------
  SL.go = function (scene) { SL.scene = scene; drill = null; };
  SL.skipTo = function (n, beat) {
    paused = false; pauseMenu = null; heldAtPause = null; frozen = false;
    const st = SL.state; st.chapter = n;
    SL.go(ChapterScene(n, beat || 0));
  };

  // ---------- one-button menus (tap = next, hold = select) ----------
  SL.Menu = function (items, o) {
    const m = { items, i: 0, hold: 0, o: o || {}, lock: true };
    m.update = function (dt) {
      const fresh = !m.lock; // the key-up that ends a select (or the hold that opened this menu) must not also move the cursor
      if (!I.down) m.lock = false;
      if (I.pressed) m.hold = 0;
      if (I.down && !m.lock) { m.hold += dt; if (m.hold >= 0.7) { m.hold = 0; m.lock = true; m.select(); } }
      else if (I.released && fresh) { m.next(); } // a tap released before the ring fills = next
      if (!I.down) m.hold = Math.max(0, m.hold - dt * 3);
    };
    const disarm = () => { for (const it of m.items) it.armed = false; };
    m.next = () => { disarm(); m.i = (m.i + 1) % m.items.length; SL.audio && SL.audio.tick(); };
    m.prev = () => { disarm(); m.i = (m.i + m.items.length - 1) % m.items.length; SL.audio && SL.audio.tick(); };
    // an item with `confirm` (overwrites a save) needs a second, deliberate hold
    m.select = () => { const it = m.items[m.i]; if (it.confirm && !it.armed) { it.armed = true; SL.audio && SL.audio.tick(); return; } disarm(); SL.audio && SL.audio.confirm(); it.act && it.act(); };
    m.rows = () => Math.min(m.o.rows || 99, m.items.length); // long lists scroll around the selection
    m.draw = function (c, x, y, gap) {
      gap = gap || 46;
      const n = m.rows(), top = SL.clamp(m.i - (n >> 1), 0, m.items.length - n);
      if (top > 0 || top + n < m.items.length) { c.font = '15px ' + SL.FONT; c.fillStyle = 'rgba(230,225,215,0.4)'; c.textAlign = 'center'; c.textBaseline = 'middle'; if (top > 0) c.fillText('▲', x, y - gap * 0.6); if (top + n < m.items.length) c.fillText('▼', x, y + (n - 0.45) * gap); }
      m.items.slice(top, top + n).forEach((it, k) => {
        const j = top + k, sel = j === m.i, yy = y + k * gap;
        const label = typeof it.label === 'function' ? it.label() : it.label;
        c.font = (sel ? '600 ' : '') + '26px ' + SL.FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillStyle = sel ? '#fff3dc' : 'rgba(230,225,215,0.55)';
        c.fillText(label, x, yy);
        if (sel) {
          const tw = c.measureText(label).width;
          c.strokeStyle = 'rgba(255,212,138,0.35)'; c.lineWidth = 3; c.beginPath(); c.arc(x - tw / 2 - 26, yy, 10, 0, 6.283); c.stroke();
          c.strokeStyle = '#ffd48a'; c.beginPath(); c.arc(x - tw / 2 - 26, yy, 10, -Math.PI / 2, -Math.PI / 2 + Math.min(1, m.hold / 0.7) * 6.283); c.stroke();
          const note = it.armed ? 'Hold again to overwrite your save · tap to keep it' : it.note;
          if (note) { c.font = 'italic 15px ' + SL.FONT; c.fillStyle = it.armed ? '#ffb38a' : 'rgba(230,220,200,0.6)'; c.fillText(note, x, yy + 22); }
        }
      });
      c.font = 'italic 15px ' + SL.FONT; c.fillStyle = 'rgba(230,225,215,0.5)'; c.textAlign = 'center';
      c.fillText('tap Space: next   ·   hold Space: choose', x, y + n * gap + 12);
    };
    m.key = function (e) {
      if (e.key === 'ArrowDown') m.next(); else if (e.key === 'ArrowUp') m.prev();
      else if (e.key === 'Enter' && !e.repeat) m.select();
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
    if (paused) {
      paused = false; pauseMenu = null; SL.audio && SL.audio.resume();
      swallowUp = I.down; // Space is down only if it chose Resume: its key-up belongs to the menu
      if (heldAtPause) { I.down = true; I.held = heldAtPause.held; frozen = true; SL.hint('Still holding on. Your next release of Space lets go.', 5); } else I.down = false;
      I.pressed = I.released = false; heldAtPause = null;
      return;
    }
    paused = true; heldAtPause = I.down ? { held: I.held } : null; I.down = false; frozen = false;
    const main = () => SL.Menu([
      { label: 'Resume', act: () => togglePause() },
      { label: 'Settings', act: () => { const m = SL.Menu(settingsItems(() => { pauseMenu = main(); })); m.title = 'Settings'; pauseMenu = m; } },
      { label: 'Save & Quit to title', act: () => { SL.saveResume(); paused = false; pauseMenu = null; heldAtPause = null; SL.killTasks(); SL.clearLines(); SL.go(SL.TitleScene()); } },
    ]);
    pauseMenu = main(); pauseMenu.title = 'Paused';
  }
  SL.togglePause = togglePause;
  SL.isPaused = () => paused;

  function drawPause(c) {
    c.fillStyle = 'rgba(6,8,14,0.85)'; c.fillRect(0, 0, W, H);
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
    if (SL.scene && SL.scene.isTitle) drawEndingHint(ctx);
    if (!paused) { drawLines(ctx); drawGesture(ctx); } // nothing shows through the pause menu
    drawKnotShow(ctx, paused ? 0 : dt); drawOverlay(ctx, paused ? 0 : dt); drawLogbook(ctx, paused ? 0 : dt);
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

  // endings gallery hint on the title (scenes.js lists the endings found; this adds a pointer to one not yet found)
  function drawEndingHint(c) {
    const ends = SL.store.get('endings', []), miss = ['team', 'short', 'solo', 'frayed'].find(k => !ends.includes(k));
    if (!ends.length || !miss) return;
    c.save(); c.globalAlpha = Math.min(1, SL.scene.t / 2) * 0.75; c.font = 'italic 16px ' + SL.FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#ffd9b0'; c.fillText('Another way it could go: ' + SL.HINTS[miss], W / 2, 266); c.restore();
  }
  SL.boot = function () {
    const T = SL.TitleScene;
    if (!/Another way|HINTS/.test(String(T))) SL.TitleScene = function () { const s = T(); s.isTitle = true; return s; }; // skip if scenes.js already shows a hint
    SL.go(SL.TitleScene());
    requestAnimationFrame(t => { last = t; frame(t); });
  };
})();
