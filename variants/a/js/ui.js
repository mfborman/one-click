// HUD (diegetic gauges, codebook card, flash glyphs), chapter cards, and the light controllers.
(function () {
  'use strict';
  const W = 1280, H = 720, A = window.Audio2, TAU = Math.PI * 2;
  const UI = G.UI = {};
  G.hud = { oil: false, code: false, pressure: null, fatigue: null, arcs: true };
  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

  UI.drawHud = function (c) {
    const sea = G.scene && G.scene.isSea ? G.scene : null;
    if (sea && G.hud.arcs) drawArcs(c, sea);
    if (sea && G.asking && G.asking.target) drawAsk(c, G.asking);
    if (G.hud.oil) drawOil(c);
    if (G.hud.pressure != null) drawMeter(c, 'PRESSURE', G.hud.pressure, 40, H - 150, '#cfe3f0');
    if (G.hud.fatigue != null) drawMeter(c, 'ARMS', 1 - G.hud.fatigue, 40, H - 150, '#f0c8a8');
    if (G.hud.code && G.st.known.length) drawCodebook(c);
    if (G.morse.on) drawGlyphs(c);
    if (G.hud.custom) G.hud.custom(c);
  };
  UI.drawOver = function (c) { if (G.cardState) drawCard(c, G.cardState); };

  function drawArcs(c, sea) {
    for (const b of sea.boats) {
      if (b.state !== 'sail' || b.hidden || !b.sx || b.vis < 0.3 || b.noArc) continue;
      if (b.sight > 0.92 && b.danger < 0.3) continue;
      const x = b.lx, y = b.ly - 16, r = 7 + Math.min(6, b.ss);
      const col = b.danger > 0.45 ? '255,90,70' : b.sight < 0.35 ? '255,190,110' : '235,235,225';
      c.save(); c.globalAlpha = 0.85 * b.vis;
      c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 3.5; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
      c.strokeStyle = 'rgba(' + col + ',0.9)'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.02, b.sight)); c.stroke();
      if (b.danger > 0.45 && Math.sin(G.t * 8) > 0) { c.fillStyle = 'rgba(255,110,90,0.95)'; c.font = 'bold 14px ' + G.FONT; c.textAlign = 'center'; c.fillText('!', x, y + 5); }
      if (b.label) { c.font = 'italic 13px ' + G.FONT; c.fillStyle = 'rgba(240,230,210,0.8)'; c.textAlign = 'center'; c.fillText(b.label, x, y - r - 6); }
      c.restore();
    }
  }
  function drawAsk(c, ask) {
    const b = ask.target; if (!b.lx) return;
    const k = 1 - ask.t / ask.time, x = b.lx, y = b.ly;
    c.save();
    c.strokeStyle = 'rgba(255,236,190,0.25)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 26, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(255,236,190,0.85)'; c.beginPath(); c.arc(x, y, 26, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0, k)); c.stroke();
    c.font = 'italic 14px ' + G.FONT; c.fillStyle = 'rgba(255,240,210,0.85)'; c.textAlign = 'center';
    c.fillText(ask.label || 'waiting for your answer', x, y + 46);
    c.restore();
  }
  function drawOil(c) {
    const oil = G.st.stats.oil, x = 86, y = H - 66, r = 40;
    c.save();
    c.fillStyle = 'rgba(8,10,14,0.55)'; c.beginPath(); c.arc(x, y, r + 10, 0, TAU); c.fill();
    const g = c.createRadialGradient(x - 10, y - 12, 4, x, y, r + 6); g.addColorStop(0, '#d9b878'); g.addColorStop(1, '#6b5228');
    c.strokeStyle = g; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
    c.fillStyle = 'rgba(240,228,200,0.9)'; c.beginPath(); c.arc(x, y, r - 4, 0, TAU); c.fill();
    const a0 = Math.PI * 0.8, a1 = Math.PI * 2.2, max = 400;
    c.strokeStyle = 'rgba(160,40,30,0.8)'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, r - 10, a0, a0 + (a1 - a0) * (40 / max)); c.stroke();
    c.strokeStyle = 'rgba(40,30,20,0.8)'; c.lineWidth = 1.2;
    for (let i = 0; i <= 10; i++) { const a = a0 + (a1 - a0) * i / 10; c.beginPath(); c.moveTo(x + Math.cos(a) * (r - 6), y + Math.sin(a) * (r - 6)); c.lineTo(x + Math.cos(a) * (r - (i % 5 ? 10 : 14)), y + Math.sin(a) * (r - (i % 5 ? 10 : 14))); c.stroke(); }
    UI.oilNeedle = L.smooth(UI.oilNeedle == null ? oil : UI.oilNeedle, oil, 6, G.dt || 0.016);
    const a = a0 + (a1 - a0) * L.clamp(UI.oilNeedle / max, 0, 1);
    c.strokeStyle = '#2a1a10'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9)); c.stroke();
    c.fillStyle = '#2a1a10'; c.beginPath(); c.arc(x, y, 3.5, 0, TAU); c.fill();
    c.font = 'bold 10px ' + G.FONT; c.textAlign = 'center'; c.fillStyle = '#3a2a18'; c.fillText('OIL', x, y + 18);
    c.font = 'italic 15px ' + G.FONT; c.textAlign = 'left'; c.fillStyle = oil < 40 && Math.sin(G.t * 6) > 0 ? '#ff9a80' : 'rgba(240,228,200,0.9)';
    c.fillText(Math.round(oil) + ' gal in store', x + r + 16, y + 2);
    if (G.nightOil != null) { c.fillStyle = 'rgba(220,205,175,0.7)'; c.font = 'italic 13px ' + G.FONT; c.fillText('burned tonight: ' + Math.round(G.nightOil), x + r + 16, y + 20); }
    c.restore();
  }
  function drawMeter(c, label, v, x, y, col) {
    c.save(); c.fillStyle = 'rgba(8,10,14,0.55)'; G.rr(c, x, y, 190, 34, 8); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(x + 12, y + 20, 166, 6);
    c.fillStyle = v < 0.2 && Math.sin(G.t * 8) > 0 ? '#ff8a70' : col; c.fillRect(x + 12, y + 20, 166 * L.clamp(v, 0, 1), 6);
    c.font = 'bold 11px ' + G.FONT; c.fillStyle = 'rgba(240,230,210,0.85)'; c.textAlign = 'left'; c.fillText(label, x + 12, y + 14);
    c.restore();
  }
  function drawCodebook(c) {
    const words = G.st.known, rowH = 25, w = 236, h = 44 + words.length * rowH, x = W - w - 26, y = H - h - 24;
    const prefix = G.morse.syms.map(s => s.s).join('') + (G.morse.cur ? (G.input.held * 1000 >= G.dashMs() ? '-' : '.') : '');
    const allowed = G.asking && G.asking.words;
    c.save();
    const pulse = G.codebookPulse > 0 ? G.codebookPulse / 2.5 : 0;
    c.translate(x + w / 2, y + h / 2); c.rotate(-0.012); c.translate(-(x + w / 2), -(y + h / 2));
    c.fillStyle = 'rgba(0,0,0,0.35)'; G.rr(c, x + 4, y + 5, w, h, 6); c.fill();
    const pg = c.createLinearGradient(x, y, x, y + h); pg.addColorStop(0, '#e9dcbc'); pg.addColorStop(1, '#d4c39c');
    c.fillStyle = pg; G.rr(c, x, y, w, h, 6); c.fill();
    if (pulse > 0) { c.strokeStyle = 'rgba(255,220,140,' + pulse + ')'; c.lineWidth = 4; G.rr(c, x - 3, y - 3, w + 6, h + 6, 8); c.stroke(); }
    c.fillStyle = '#5a4630'; c.font = 'italic 15px ' + G.FONT; c.textAlign = 'center'; c.fillText('Father’s codebook', x + w / 2, y + 24);
    c.strokeStyle = 'rgba(90,70,48,0.35)'; c.beginPath(); c.moveTo(x + 16, y + 33); c.lineTo(x + w - 16, y + 33); c.stroke();
    words.forEach((wd, i) => {
      const pat = L.WORDS[wd], ry = y + 52 + i * rowH;
      const match = prefix && pat.indexOf(prefix) === 0, dim = allowed && allowed.indexOf(wd) < 0;
      if (match) { c.fillStyle = 'rgba(255,214,120,0.45)'; c.fillRect(x + 8, ry - 16, w - 16, 22); }
      c.globalAlpha = dim ? 0.35 : 1;
      c.fillStyle = '#2e2216'; c.font = 'bold 18px ' + G.FONT; c.textAlign = 'left';
      let gx = x + 18; for (const ch of pat) { if (ch === '.') { c.beginPath(); c.arc(gx + 3, ry - 5, 3.2, 0, TAU); c.fill(); gx += 13; } else { c.fillRect(gx, ry - 7.5, 18, 5); gx += 25; } }
      c.font = '15px ' + G.FONT; c.fillText(wd, x + 104, ry);
      c.globalAlpha = 1;
    });
    c.restore();
  }
  function drawGlyphs(c) {
    const M = G.morse; const sea = G.scene && G.scene.isSea ? G.scene : null;
    const L0 = G.scene && G.scene.glyphPos ? G.scene.glyphPos : sea && sea.showTower ? sea.lantern() : { x: W / 2, y: H - 150 };
    const x = L0.x, y = L0.y - 96;
    const syms = M.syms.slice(); const cur = M.cur && G.input.down ? G.input.held * 1000 : null;
    if (!syms.length && cur == null && !(M.wordShow > 0)) return;
    c.save(); c.textAlign = 'center';
    if (syms.length || cur != null) {
      const items = syms.map(s => s.s); if (cur != null) items.push(cur >= G.dashMs() ? '-' : '.');
      const widths = items.map(s => (s === '.' ? 14 : 34)), total = widths.reduce((a, b) => a + b + 10, -10);
      let gx = x - total / 2;
      items.forEach((s, i) => {
        const isCur = cur != null && i === items.length - 1;
        const missed = !isCur && syms[i] && !syms[i].reached;
        c.fillStyle = missed ? 'rgba(160,150,140,0.7)' : isCur ? 'rgba(255,248,225,1)' : 'rgba(255,226,160,0.95)';
        if (s === '.') { c.beginPath(); c.arc(gx + 7, y, 7, 0, TAU); c.fill(); if (!missed) G.glow(c, gx + 7, y, 22, 'rgba(255,220,150,1)', 0.5); }
        else { const ww = isCur ? Math.min(34, 14 + (cur - G.dashMs()) / 10 + 14) : 34; G.rr(c, gx, y - 6, ww, 12, 6); c.fill(); if (!missed) G.glow(c, gx + 17, y, 28, 'rgba(255,220,150,1)', 0.5); }
        gx += widths[i] + 10;
      });
      if (cur != null && cur < G.dashMs()) { c.strokeStyle = 'rgba(255,240,210,0.6)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y + 26, 7, -Math.PI / 2, -Math.PI / 2 + TAU * cur / G.dashMs()); c.stroke(); }
      if (!G.input.down && syms.length) { const k = (G.gt - M.lastUp) / G.gapS(); c.fillStyle = 'rgba(255,240,210,0.4)'; c.fillRect(x - 30, y + 18, 60 * (1 - L.clamp(k, 0, 1)), 2); }
    } else if (M.word && M.wordShow > 0) {
      const a = Math.min(1, M.wordShow);
      c.globalAlpha = a; c.font = 'bold 26px ' + G.FONT;
      const ok = M.word.word !== '?';
      c.fillStyle = ok ? (M.word.reached ? '#ffe7b0' : '#b8aea0') : '#c8b8a8';
      c.fillText(ok ? M.word.word : L.glyphs(M.word.pattern) + '  ?', x, y + 6);
      if (ok) { c.font = 'italic 14px ' + G.FONT; c.fillText(M.word.reached ? '“' + L.WORD_MEANING[M.word.word] + '”' : '(no one saw it)', x, y + 26); }
    }
    c.restore();
  }
  function drawCard(c, s) {
    const a = s.a;
    if (a <= 0) return;
    c.save(); c.globalAlpha = a; c.textAlign = 'center';
    c.fillStyle = 'rgba(3,4,8,' + 0.55 + ')'; c.fillRect(0, 0, W, H);
    c.font = '30px ' + G.FONT; c.fillStyle = '#c9b58e'; c.fillText(ROMAN[s.num] || '', W / 2, 250);
    c.font = '64px ' + G.FONT; c.fillStyle = '#f4e8cc'; c.fillText(s.title, W / 2, 330);
    c.font = 'italic 22px ' + G.FONT; c.fillStyle = '#cdbf9f'; c.fillText(s.when, W / 2, 374);
    if (s.twist) { c.font = 'italic 18px ' + G.FONT; c.fillStyle = 'rgba(220,205,175,0.75)'; c.fillText(s.twist, W / 2, 420); }
    const rx = W / 2, ry = 520;
    G.glow(c, rx, ry, 40 + 30 * s.hold, 'rgba(255,214,140,1)', 0.35 + 0.5 * s.hold);
    c.strokeStyle = 'rgba(255,236,200,0.25)'; c.lineWidth = 3; c.beginPath(); c.arc(rx, ry, 18, 0, TAU); c.stroke();
    c.strokeStyle = '#ffe2a8'; c.beginPath(); c.arc(rx, ry, 18, -Math.PI / 2, -Math.PI / 2 + TAU * s.hold); c.stroke();
    c.font = '16px ' + G.FONT; c.fillStyle = 'rgba(230,218,190,' + (0.5 + 0.3 * Math.sin(G.t * 2.5)) + ')'; c.fillText('hold Space to begin', rx, ry + 50);
    c.restore();
  }

  // chapter title card: waits for a deliberate hold
  G.card = function* (ch) {
    const s = G.cardState = { num: ch.n, title: ch.title, when: ch.when, twist: ch.twist, a: 0, hold: 0 };
    G.ctrl = { down() {}, up() {} };
    let t = 0;
    while (true) {
      t += G.dt; s.a = Math.min(1, s.a + G.dt * 1.5);
      if (G.input.down && t > 0.4) s.hold = Math.min(1, s.hold + G.dt / 0.9); else s.hold = Math.max(0, s.hold - G.dt * 2);
      if (s.hold >= 1 || (G.debug && t > 0.6)) break;
      yield null;
    }
    A.confirm();
    G.ctrl = null;
    while (s.a > 0) { s.a -= G.dt * 1.6; yield null; }
    G.cardState = null;
  };

  // ---------- light controllers ----------
  const Ctrl = G.Ctrl = {};
  // HOLD = shutter open on the rotating beam; oil burns while open
  Ctrl.shutter = function (sea, o) {
    o = o || {};
    const rate = o.rate || 1.2;
    return {
      down() { if (G.st.stats.oil <= 0) { A.gutter(); G.toast('The tank is dry.', '#ff9a80'); return; } sea.open = true; A.shutter(true); },
      up() { if (sea.open) A.shutter(false); sea.open = false; },
      cancel() { sea.open = false; },
      update(dt) {
        if (sea.open) { const d = rate * dt; G.add('oil', -d); G.nightOil = (G.nightOil || 0) + d; if (G.st.stats.oil <= 0) { sea.open = false; A.gutter(); } }
      },
    };
  };
  // TAP = one notch of the lens, HOLD = crank continuously. Clockwise only. Lamp burns constantly.
  Ctrl.crank = function (sea, o) {
    o = o || {};
    let tick = 0, notch = 0;
    sea.beamMode = 'crank'; sea.alwaysOpen = true;
    return {
      down() { notch = 0.32; A.crank(); sea.crankKick = 1; },
      up() {},
      update(dt) {
        if (notch > 0) { const d = Math.min(notch, dt * 4.5); sea.theta += d; notch -= d; }
        if (G.input.down && G.input.held > 0.22) { sea.theta += (o.speed || 1.25) * dt; tick -= dt; if (tick <= 0) { A.crank(); tick = 0.11; } }
        sea.crankKick = Math.max(0, (sea.crankKick || 0) - dt * 4);
        const d = (o.rate || 0.55) * dt; G.add('oil', -d); G.nightOil = (G.nightOil || 0) + d;
        if (G.st.stats.oil <= 0) { sea.power = L.smooth(sea.power, 0.25, 2, dt); } else sea.power = L.smooth(sea.power, 1, 2, dt);
      },
    };
  };
  // HOLD = foghorn. Length = reach. Pressure budget. Everyone within reach hears it.
  Ctrl.horn = function (sea, o) {
    o = o || {};
    G.hornPressure = G.hornPressure == null ? 1 : G.hornPressure;
    let on = false, t0 = 0;
    const ctl = {
      blasts: [],
      down() { if (G.hornPressure < 0.06) { A.gutter(); G.toast('No pressure. Wait for the engine.', '#c9d8e8'); return; } on = true; t0 = G.gt; A.hornStart(); sea.ring(30, 0.6); },
      up() { if (!on) return; on = false; A.hornStop(); const dur = G.gt - t0; const reach = Math.min(320, 45 + dur * 120); sea.ring(reach, 1); ctl.blasts.push({ t: G.gt, dur, reach }); if (o.onBlast) o.onBlast(dur, reach); },
      cancel() { if (on) { on = false; A.hornStop(); } },
      update(dt) {
        if (on) { G.hornPressure -= dt * (o.drain || 0.32); if (G.hornPressure <= 0) { G.hornPressure = 0; ctl.up(); } }
        else G.hornPressure = Math.min(1, G.hornPressure + dt * (o.refill || 0.055));
        G.hud.pressure = G.hornPressure;
      },
      get on() { return on; },
    };
    return ctl;
  };
})();
