// Title, chapter cards, vignettes (painted interludes with cue cards), flow between chapters.
(function (G) {
  const NX = G.NX, W = NX.W, H = NX.H, gfx = NX.gfx, A = NX.Audio;
  const NUM = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  NX.NUM = NUM;

  // ---------- flow ----------
  NX.newGame = function () {
    NX.S = NX.newState();
    NX.writeSave(NX.S, { phase: 'card' });
    NX.Game.go(() => NX.makeCard(1));
  };
  NX.continueGame = function () {
    const s = NX.readSave(); if (!s) { NX.newGame(); return; }
    NX.S = s;
    const n = s.chapter;
    if (s.phase === 'shift' && NX.CH[n]) NX.Game.go(() => new NX.Shift(n, { clock: s.clock, done: s.done, report: s._report, lineState: s._lineState }));
    else if (s.phase === 'vignette' && NX.CH[n] && NX.CH[n].vignette) NX.Game.go(() => NX.makeVignette(n, NX.CH[n].vignette, () => NX.after(n)));
    else NX.Game.go(() => NX.makeCard(n));
  };
  NX.startChapter = function (n) {
    NX.S.chapter = n; NX.S.reached = Math.max(NX.S.reached || 1, n);
    if (n >= 10) { NX.Game.go(() => NX.makeEpilogue()); return; }
    NX.Game.go(() => new NX.Shift(n));
  };
  NX.next = function (n, from) {
    const ch = NX.CH[n];
    if (from === 'report' && ch.vignette) {
      NX.writeSave(NX.S, { phase: 'vignette', recap: ch.recap || '' });
      NX.Game.go(() => NX.makeVignette(n, ch.vignette, () => NX.after(n)));
    } else NX.after(n);
  };
  NX.after = function (n) {
    if (NX.CH[n].after) { NX.CH[n].after(NX.S); return; }
    const m = n + 1;
    NX.S.chapter = m; NX.S.reached = Math.max(NX.S.reached || 1, m);
    NX.S.snaps = NX.S.snaps || {};
    NX.S.snaps[m] = JSON.parse(JSON.stringify({ stats: NX.S.stats, flags: NX.S.flags, log: NX.S.log }));
    NX.writeSave(NX.S, { phase: 'card' });
    NX.Game.go(() => NX.makeCard(m));
  };

  // ---------- title ----------
  NX.makeTitle = function () {
    const save = NX.readSave();
    const sc = { t: 0, pausable: false, parts: new gfx.Particles(300), lamps: [] };
    for (let i = 0; i < 14; i++) sc.lamps.push({ x: 140 + i * 72, ph: Math.random() * 20, on: 0 });
    const items = [];
    if (save) items.push({ label: 'Continue', act: () => NX.continueGame() });
    items.push({ label: 'New Game', act: () => { if (save && !sc.confirm) { sc.confirm = true; it2.label = 'New Game (hold again: erase save)'; return; } NX.newGame(); } });
    const it2 = items[items.length - 1];
    if (save && save.reached > 1) items.push({ label: 'Nights', value: () => 'Night ' + sc.pick, act: () => { const s = NX.readSave(); const snap = s.snaps && s.snaps[sc.pick]; NX.S = s; if (snap) { NX.S.stats = snap.stats; NX.S.flags = snap.flags; NX.S.log = snap.log; } NX.S.chapter = sc.pick; NX.writeSave(NX.S, { phase: 'card' }); NX.Game.go(() => NX.makeCard(sc.pick)); } });
    sc.pick = save ? Math.min(9, Math.max(1, save.reached)) : 1;
    items.push({ label: 'How to Play', act: () => { sc.help = !sc.help; } });
    items.push({ label: 'Settings', act: () => { sc.menu = NX.makeSettingsMenu(() => { sc.menu = sc.main; }); } });
    sc.main = sc.menu = new NX.Menu(items, { size: 26, hold: 0.55 });
    sc.enter = () => { A.setScore([A.ch(48, 'M'), A.ch(45, 'm'), A.ch(41, 'M'), A.ch(43, 'M6')], 56, { sparse: 0.4 }); A.setWeather(0.15, 0); };
    sc.onDown = () => { if (sc.help) { sc.help = false; sc.swallow = true; return; } sc.menu.onDown(); };
    sc.onUp = () => { if (sc.swallow) { sc.swallow = false; return; } const before = sc.menu.i; sc.menu.onUp(); if (sc.menu.cur() && sc.menu.cur().label === 'Nights' && sc.menu.i === before) { } };
    sc.update = dt => {
      sc.t += dt; sc.menu.update(dt);
      // nights picker: while focused, the value cycles slowly so Space alone can pick it
      const cur = sc.menu.cur();
      if (cur && cur.label === 'Nights') { sc.pickT = (sc.pickT || 0) + dt; if (sc.pickT > 1.4 && !sc.menu.holding) { sc.pickT = 0; sc.pick = sc.pick % Math.min(9, Math.max(1, save.reached)) + 1; A.menuTick(); } }
      sc.lamps.forEach(l => { l.ph -= dt; if (l.ph < 0) { l.on = 1; l.ph = 3 + Math.random() * 12; if (sc.t > 1) A.tick(l.x / 100); } l.on = Math.max(0, l.on - dt * 0.35); });
      if (Math.random() < dt * 8) sc.parts.add({ x: Math.random() * W * 1.2, y: -10, vx: -12, vy: 22 + Math.random() * 20, r: 0.7 + Math.random() * 1.5, color: '#e8f0ff', kind: 'dot', life: 30, wob: 1.5, ph: Math.random() * 6, a: 0.6 });
      sc.parts.update(dt);
    };
    sc.draw = c => {
      gfx.valley(c, 0, 0, W, H, { kind: 'clear', seed: 9, moonX: 0.8 });
      sc.parts.draw(c);
      // the exchange building silhouette with a lit upstairs window
      c.fillStyle = '#07080d'; c.fillRect(0, 560, W, 160);
      c.fillStyle = '#0b0c12'; c.fillRect(470, 380, 340, 200);
      c.fillStyle = '#0b0c12'; c.beginPath(); c.moveTo(460, 382); c.lineTo(640, 330); c.lineTo(820, 382); c.fill();
      const wl = 0.85 + 0.15 * Math.sin(sc.t * 2.3);
      gfx.glow(c, 640, 445, 200, '#ffb050', 0.35 * wl);
      c.fillStyle = `rgba(255,190,110,${0.85 * wl})`; c.fillRect(605, 420, 70, 52);
      c.fillStyle = '#0b0c12'; c.fillRect(638, 420, 4, 52); c.fillRect(605, 444, 70, 3);
      c.fillStyle = 'rgba(40,20,10,0.9)'; c.fillRect(612, 452, 24, 20); // operator silhouette in window
      c.beginPath(); c.arc(624, 448, 7, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#16110c'; c.fillRect(520, 500, 90, 80); c.fillStyle = 'rgba(255,200,120,0.18)'; c.fillRect(530, 510, 70, 40);
      c.fillStyle = 'rgba(232,211,168,0.6)'; c.font = 'bold 11px ' + NX.SERIF; c.textAlign = 'center'; c.fillText('DRUGS · SODA', 565, 497);
      // wires leaving the building
      c.strokeStyle = 'rgba(0,0,0,0.85)'; c.lineWidth = 1.2;
      for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(800, 395 + i * 4); c.quadraticCurveTo(980, 450 + i * 6, 1290, 360 + i * 9); c.stroke(); c.beginPath(); c.moveTo(480, 395 + i * 4); c.quadraticCurveTo(300, 450 + i * 6, -10, 380 + i * 9); c.stroke(); }
      // title
      c.textAlign = 'center';
      gfx.glow(c, W / 2, 140, 380, '#ffb060', 0.10 + 0.03 * Math.sin(sc.t * 1.3));
      c.fillStyle = 'rgba(0,0,0,0.5)'; c.font = 'italic 88px ' + NX.SERIF; c.fillText('Night Exchange', W / 2 + 3, 171);
      c.fillStyle = '#f2dcb0'; c.fillText('Night Exchange', W / 2, 168);
      c.fillStyle = 'rgba(242,220,176,0.7)'; c.font = '17px ' + NX.SERIF;
      c.fillText('Hollins Gap, winter 1958.  Every voice in the valley passes through your hands.', W / 2, 212);
      // lamp row
      sc.lamps.forEach(l => { c.fillStyle = '#1a0d08'; c.beginPath(); c.arc(l.x, 258, 6, 0, Math.PI * 2); c.fill(); if (l.on > 0) gfx.lampDot(c, l.x, 258, 5, '#ffb347', l.on); });
      // menu panel
      if (sc.help) drawHelp(c);
      else {
        const n = sc.menu.visible().length, my = 470 - (n - 3) * 20;
        const pg = c.createLinearGradient(850, 0, 1260, 0); pg.addColorStop(0, 'rgba(6,5,8,0)'); pg.addColorStop(0.25, 'rgba(6,5,8,0.55)'); pg.addColorStop(1, 'rgba(6,5,8,0.55)');
        c.fillStyle = pg; c.fillRect(850, my - 40, 430, n * 42 + 50);
        sc.menu.draw(c, 900, my, 42, 'left');
      }
      c.fillStyle = 'rgba(232,211,168,0.45)'; c.font = '14px ' + NX.SERIF;
      c.fillText('Space only.  Tap: next   ·   Hold: choose   ·   Esc: pause', W / 2, H - 16);
      if (!NX.Store.ok) { c.fillStyle = 'rgba(255,170,140,0.7)'; c.fillText('This browser can\'t save from a local file — progress lasts while this tab stays open.', W / 2, H - 38); }
      gfx.vignette(c, 0.55);
    };
    return sc;
  };
  function drawHelp(c) {
    c.save();
    c.fillStyle = 'rgba(14,10,8,0.92)'; gfx.rr(c, 250, 290, 780, 400, 10); c.fill();
    c.strokeStyle = 'rgba(201,162,74,0.6)'; gfx.rr(c, 250, 290, 780, 400, 10); c.stroke();
    c.fillStyle = '#f2dcb0'; c.font = 'italic 26px ' + NX.SERIF; c.textAlign = 'center'; c.fillText('One button. Three answers.', W / 2, 330);
    const rows = [
      ['TAP', 'Act. Your hand sweeps across the lamps that need you — tap to plug in, tap the jack they ask for, tap a cue card to say it.'],
      ['HOLD', 'Listen. Hold on a live line to hear what they say (they may hear the click). Hold while someone talks to let them say more.'],
      ['WAIT', 'Silence. Let a fuse burn down, a lamp go dark, a call slide past. Not answering is an answer — it is remembered.'],
    ];
    c.textAlign = 'left';
    rows.forEach(([k, v], i) => {
      const y = 380 + i * 92;
      gfx.lampDot(c, 300, y, 9, ['#ffb347', '#b8ff9a', '#7fb8ff'][i], 1);
      c.fillStyle = '#ffe2b0'; c.font = 'bold 20px ' + NX.SERIF; c.fillText(k, 325, y + 7);
      c.fillStyle = 'rgba(242,230,204,0.9)'; c.font = '17px ' + NX.SERIF; gfx.textBlock(c, v, 410, y - 6, 580, 23);
    });
    c.fillStyle = 'rgba(232,211,168,0.6)'; c.font = 'italic 15px ' + NX.SERIF; c.textAlign = 'center'; c.fillText('Nobody keeps score of you. But everybody remembers.   (press Space)', W / 2, 670);
    c.restore();
  }

  // ---------- chapter card ----------
  NX.makeCard = function (n) {
    if (n >= 10) return NX.makeEnding();
    const ch = NX.CH[n];
    const sc = { t: 0, pausable: true, hold: 0, parts: new gfx.Particles(200) };
    sc.enter = () => {
      if (NX.S.chapter !== n) NX.S.chapter = n;
      NX.writeSave(NX.S, { phase: 'card' });
      A.setScore(ch.score ? ch.score.prog : null, ch.score ? ch.score.tempo : 60, { sparse: 0.3 });
      A.setWeather((ch.weather || {}).wind || 0.1, (ch.weather || {}).rain || 0);
    };
    sc.saveNow = () => NX.writeSave(NX.S, { phase: 'card' });
    sc.onDown = () => { };
    sc.onUp = () => { };
    sc.update = dt => {
      sc.t += dt;
      if (NX.Input.down && sc.t > 0.8) { sc.hold += dt; if (sc.hold > 0.9 && !sc.gone) { sc.gone = true; A.select(); NX.startChapter(n); } }
      else sc.hold = Math.max(0, sc.hold - dt * 2);
      const w = ch.weather || {};
      if (w.snow && Math.random() < dt * 30 * w.snow) sc.parts.add({ x: Math.random() * W * 1.2, y: -10, vx: -15, vy: 30 + Math.random() * 30, r: 1 + Math.random() * 1.5, color: '#eef4ff', kind: 'dot', life: 25, wob: 2, ph: Math.random() * 6, a: 0.7 });
      if (w.rain && Math.random() < dt * 60 * w.rain) sc.parts.add({ x: Math.random() * W * 1.3, y: -10, vx: -80, vy: 700, w: 1, color: 'rgba(190,210,235,0.5)', kind: 'line', life: 1.2 });
      sc.parts.update(dt);
    };
    sc.draw = c => {
      const w = ch.weather || {};
      gfx.valley(c, 0, 0, W, H, { kind: w.kind, seed: ch.seed || 3, dawn: n === 9 ? 0.1 : 0, wiresDown: w.wiresDown, lights: w.lights });
      sc.parts.draw(c);
      c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(0, 0, W, H);
      const a = NX.ease.outCubic(Math.min(1, sc.t / 1.2));
      c.save(); c.globalAlpha = a; c.textAlign = 'center';
      c.fillStyle = 'rgba(242,220,176,0.75)'; c.font = '18px ' + NX.SERIF;
      c.fillText(n <= 9 ? ('NIGHT ' + NUM[n].toUpperCase()) : 'AFTERWARD', W / 2, 250);
      c.fillStyle = '#f6e2b8'; c.font = 'italic 64px ' + NX.SERIF; c.fillText(ch.title, W / 2, 330);
      c.fillStyle = 'rgba(242,220,176,0.7)'; c.font = '18px ' + NX.SERIF; c.fillText(ch.date || '', W / 2, 374);
      if (ch.epigraph) { c.fillStyle = 'rgba(242,220,176,0.55)'; c.font = 'italic 17px ' + NX.SERIF; gfx.textBlock(c, ch.epigraph, W / 2, 440, 700, 24); }
      if (ch.twist) { c.fillStyle = 'rgba(255,214,150,0.85)'; c.font = '16px ' + NX.SERIF; gfx.textBlock(c, ch.twist, W / 2, 528, 820, 22); }
      c.restore();
      const k = NX.clamp(sc.hold / 0.9, 0, 1);
      c.fillStyle = `rgba(242,220,176,${0.5 + 0.3 * Math.sin(sc.t * 2)})`; c.font = 'italic 17px ' + NX.SERIF; c.textAlign = 'center';
      c.fillText('hold Space to take the headset', W / 2, H - 70);
      c.strokeStyle = 'rgba(255,207,135,0.3)'; c.lineWidth = 3; c.beginPath(); c.arc(W / 2, H - 120, 16, 0, Math.PI * 2); c.stroke();
      if (k > 0) { c.strokeStyle = '#ffcf87'; c.beginPath(); c.arc(W / 2, H - 120, 16, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); c.stroke(); gfx.glow(c, W / 2, H - 120, 40, '#ffb347', k * 0.6); }
      if (NX.S.recapShow !== false && n > 1 && ch.recap && sc.t < 999) { c.fillStyle = 'rgba(232,211,168,0.4)'; c.font = 'italic 14px ' + NX.SERIF; gfx.textBlock(c, 'Previously: ' + ch.recap, W / 2, 196, 820, 20); }
      gfx.vignette(c, 0.6);
    };
    return sc;
  };

  // ---------- vignette ----------
  // def: {scene:'kitchen', time:'dawn', people:[{who:'dell', ...person opts}], talk:{start,nodes}, props:{envelope:true}}
  NX.makeVignette = function (n, def, done) {
    def = typeof def === 'function' ? def(NX.S) : def;
    const sc = { t: 0, pausable: true, panel: new NX.LinePanel(), parts: new gfx.Particles(300), def };
    sc.snap = JSON.parse(JSON.stringify({ stats: NX.S.stats, flags: NX.S.flags, log: NX.S.log }));
    sc.saveNow = () => { const st = Object.assign({}, NX.S, sc.snap); NX.writeSave(st, { phase: 'vignette' }); };
    sc.enter = () => {
      if (def.score) A.setScore(def.score.prog, def.score.tempo, def.score);
      A.setWeather(def.wind || 0.05, def.rain || 0);
      sc.talk = new NX.Talk(typeof def.talk === 'string' ? NX.TALKS[def.talk] : def.talk, {
        show: (who, text, chars, listen) => sc.panel.show(who, text, chars, listen),
        blip: who => A.blip(NX.voiceOf(who), (Math.random() * 99) | 0),
        canHold: () => false,
        onEnd: () => { sc.ending = true; setTimeout(() => done(), 900); },
        hint: () => { },
      });
    };
    sc.onDown = () => { if (!sc.talk || sc.ending) return; sc.pend = NX.now(); if (sc.talk.phase === 'say') { sc.talk.onTap(); sc.pend = null; } };
    sc.onUp = ms => {
      if (sc.listening) { sc.listening = false; return; }
      if (sc.pend != null && sc.talk) { sc.talk.onTap(); }
      sc.pend = null;
    };
    sc.onCancel = () => { sc.pend = null; sc.listening = false; };
    sc.update = dt => {
      sc.t += dt; NX.S.playMs += dt * 1000;
      if (sc.pend != null && NX.Input.down && NX.now() - sc.pend > NX.HOLD_MS && sc.talk.canListen()) { sc.listening = true; sc.pend = null; A.click(); }
      if (sc.talk && !sc.ending) sc.talk.update(dt, sc.listening, false);
      if (sc.listening && !sc.talk.canListen()) sc.listening = false;
      sc.panel.update(dt);
      const P = NX.PAINT[def.scene];
      if (P && P.update) P.update(sc, dt);
      sc.parts.update(dt);
    };
    sc.draw = c => {
      const P = NX.PAINT[def.scene];
      if (P) P.draw(c, sc, def); else { c.fillStyle = '#111'; c.fillRect(0, 0, W, H); }
      sc.parts.draw(c);
      // the room's warmth follows the sisters' bond (never shown as a number)
      const bw = NX.clamp((NX.S.stats.bond || 0) / 7, -1, 1);
      if (Math.abs(bw) > 0.05) { c.save(); c.globalCompositeOperation = 'soft-light'; c.fillStyle = bw > 0 ? `rgba(255,150,60,${0.35 * bw})` : `rgba(60,100,170,${-0.45 * bw})`; c.fillRect(0, 0, W, H); c.restore(); }
      if (sc.talk) sc.talk.drawCards(c, W / 2, 640);
      sc.panel.draw(c, 200, 16, 880, 98);
      gfx.vignette(c, 0.55);
      if (!NX.settings.motion) gfx.grain(c, 0.04);
      if (sc.t < 2.5 && def.caption) { const a = Math.min(1, sc.t * 2, (2.5 - sc.t) * 2); c.fillStyle = `rgba(242,220,176,${a * 0.85})`; c.font = 'italic 20px ' + NX.SERIF; c.textAlign = 'center'; c.fillText(def.caption, W / 2, 150); }
    };
    return sc;
  };
})(window);
