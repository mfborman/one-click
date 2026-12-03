// scenes.js — title, ending/credits.
(function () {
  const SL = window.SL, A = SL.art, W = SL.W, H = SL.H, I = SL.input;

  SL.TitleScene = function () {
    const sc = { pausable: false, t: 0, leaving: false };
    const save = SL.store.load();
    let menu;
    const kite = new SL.Kite(0, 1.1); kite.len = 22; kite.th = 0.9; kite.place();
    const line = new SL.Rope(22), tail = new SL.Rope(9);
    const wind = new SL.Wind(6.2, 3);
    const beach = SL.Beach(SL.Beach.DUSK);
    const cal = A.Person(A.STYLE.cal, { s: 1, face: 1 }), wren = A.Person(A.STYLE.wren, { s: 0.6, kid: 1, face: 1 }); wren.st.hairLen = 3;
    SL.cam.set(9, 9, 30); SL.fade(0, 1.5);
    SL.audio && SL.audio.music({ root: 62, prog: [[0, 4, 7, 14], [9, 12, 16], [5, 9, 12, 16], [7, 11, 14]], bpm: 60, density: 0.22 });
    function start(st) {
      if (sc.leaving) return; sc.leaving = true; SL.fade(1, 0.8);
      SL.run((function* () { yield () => SL.fadeDone(); SL.state = st; SL.go(SL.ChapterScene(st.chapter, st.beat)); })(), sc);
    }
    function mainMenu() {
      const items = [];
      if (save) items.push({ label: 'Continue', note: 'Chapter ' + SL.ROMAN[save.chapter] + ' — ' + (save.recap || ''), act: () => start(save) });
      items.push({ label: 'New Game', note: save ? 'begins again (replaces your save)' : 'about 50 minutes · Space only · Esc pauses', act: () => start(SL.newState()) });
      items.push({ label: 'Settings', act: () => { menu = SL.Menu(SL.settingsItems(() => { menu = mainMenu(); })); menu.title = 'Settings'; } });
      if (SL.debug) items.push({ label: 'Chapter select', act: () => { menu = SL.Menu([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => ({ label: n + '. ' + (SL.chapters[n] ? SL.chapters[n].title : '?'), act: () => { const st = SL.newState(); st.chapter = n; start(st); } })).concat([{ label: 'Back', act: () => { menu = mainMenu(); } }])); } });
      return SL.Menu(items);
    }
    menu = mainMenu();
    sc.update = function (dt) {
      sc.t += dt; wind.step(dt);
      if (Math.random() < dt * 0.12) wind.add(3 + Math.random() * 2, 2 + Math.random() * 2, 3);
      const w = wind.at(0);
      kite.step(dt, w, kite.T > 26 ? false : kite.len > 26);
      if (kite.snapped || kite.crashed) { kite.snapped = false; kite.crashed = false; kite.len = 20; kite.th = 0.9; }
      line.step(dt, 0, 1.1 * 1.7, kite.x, kite.y - 0.1, kite.len * 1.015, { gravity: 2, wind: 1 });
      tail.step(dt, kite.x, kite.y - 0.85, kite.x + 3, kite.y - 3, 3.2, { gravity: 3, wind: w * 4 });
      beach.update(dt, wind, w);
      SL.audio && (SL.audio.wind(0.25 + w / 30), SL.audio.sea(0.5));
      if (!sc.leaving) menu.update(dt);
    };
    sc.draw = function (c) {
      beach.drawBack(c);
      SL.cam.begin(c);
      c.lineWidth = 1.4 / SL.cam.ppm; c.strokeStyle = 'rgba(255,245,230,0.7)'; c.beginPath(); c.moveTo(line.x[0], line.y[0]); for (let i = 1; i < line.n; i++) c.lineTo(line.x[i], line.y[i]); c.stroke();
      A.tail(c, tail); A.kite(c, kite.x, kite.y, Math.sin(sc.t * 1.3) * 0.12 - 0.25, 1.3);
      // two small figures on the sand: Cal with the line, Wren reaching for it
      const f = 1.7;
      cal.s = f; wren.s = 0.6 * f; cal.wind = wren.wind = wind.at(0);
      cal.draw(c, SL.pose.stand(cal, -0.25 * f, 0, { lean: -0.06, hR: [0, 1.1 * f], hL: [-0.05 * f, 1.0 * f] }));
      wren.draw(c, SL.pose.stand(wren, -0.95 * f, 0, { hR: [-0.6 * f, 1.05 * f + Math.sin(sc.t * 3) * 0.08], nod: -0.2 }));
      SL.cam.end(c);
      beach.drawFront(c);
      // title
      const a = Math.min(1, sc.t / 2);
      c.globalAlpha = a; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = 'rgba(20,16,30,0.35)'; c.font = '112px ' + SL.FONT; c.fillText('SLACK', W / 2 + 3, 150 + 4);
      c.fillStyle = '#fff4e6'; c.fillText('SLACK', W / 2, 150);
      c.font = 'italic 24px ' + SL.FONT; c.fillStyle = '#f6dcc0'; c.fillText('a story told in rope', W / 2, 222);
      c.fillStyle = 'rgba(10,10,20,0.35)'; SL.rr(c, W / 2 - 300, 300, 600, 250, 18); c.fill();
      if (menu.title) { c.font = '30px ' + SL.FONT; c.fillStyle = '#fff3dc'; c.fillText(menu.title, W / 2, 328); }
      menu.draw(c, W / 2, menu.title ? 375 : 345, 50);
      if (save && save.knots && save.knots.length) A.knotCord(c, W / 2, H - 70, save.knots, 1, -1);
      const ends = SL.store.get('endings', []);
      c.font = 'italic 15px ' + SL.FONT; c.fillStyle = 'rgba(255,240,220,0.6)';
      if (!SL.store.persistent) c.fillText("This browser can't save from a local file — use Chrome, Edge or Firefox, or keep this tab open.", W / 2, H - 22);
      else if (ends.length) c.fillText('Endings found: ' + ends.length + ' / 4  —  ' + ends.map(e => SL.ENDINGS[e].name).join(', '), W / 2, H - 22);
      c.globalAlpha = 1;
      A.vignette(c, 0.45); A.grain(c);
    };
    sc.debugKey = e => { if (/^[0-9]$/.test(e.key)) { const st = SL.newState(); st.chapter = e.key === '0' ? 10 : +e.key; start(st); } };
    return sc;
  };

  const HINTS = { team: 'let her lead — and be there when she falls.', short: 'stay close, and catch everything.', solo: 'let go more often than you hold.', frayed: 'hold on, even when she asks you not to.' };
  SL.CreditsScene = function () {
    const sc = { pausable: false, t: 0 };
    const st = SL.state, end = st.flags.ending || SL.ending(st);
    const ends = SL.store.get('endings', []); if (!ends.includes(end)) { ends.push(end); SL.store.set('endings', ends); }
    SL.store.clear();
    SL.fade(0, 2);
    let held = 0;
    sc.update = function (dt) {
      sc.t += dt;
      if (I.down && sc.t > 3) { held += dt; if (held > 1.2) { SL.fade(1, 1); sc.t = -100; SL.run((function* () { yield () => SL.fadeDone(); SL.go(SL.TitleScene()); })(), sc); } } else held = Math.max(0, held - dt * 2);
    };
    sc.draw = function (c) {
      A.sky(c, ['#141a2e', '#2a2840', '#4a3a48']);
      for (let i = 0; i < 80; i++) { const x = (i * 197) % W, y = (i * 71) % (H * 0.6); c.fillStyle = 'rgba(255,255,255,' + (0.2 + 0.3 * Math.sin(SL.time + i)) + ')'; c.fillRect(x, y, 2, 2); }
      const e = SL.ENDINGS[end];
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.globalAlpha = Math.min(1, sc.t / 2);
      c.fillStyle = '#d9c9a8'; c.font = '18px ' + SL.FONT; c.fillText('ENDING', W / 2, 150);
      c.fillStyle = '#fff4e2'; c.font = '60px ' + SL.FONT; c.fillText(e.name, W / 2, 210);
      c.fillStyle = '#cfd6dd'; c.font = 'italic 22px ' + SL.FONT; c.fillText(e.line, W / 2, 270);
      A.knotCord(c, W / 2, 380, st.knots, 1, -1);
      c.font = '17px ' + SL.FONT; c.fillStyle = 'rgba(240,230,210,0.75)';
      st.knots.forEach((k, i) => { c.fillText(SL.ROMAN[k.ch] + '.  ' + k.label, W / 2, 440 + i * 22); });
      c.font = 'italic 15px ' + SL.FONT; c.fillStyle = 'rgba(240,230,210,0.5)';
      c.fillText('Played ' + Math.round(st.playMs / 60000) + ' minutes · ' + ends.length + ' of 4 endings found · hold Space to return', W / 2, H - 30);
      const miss = ['team', 'short', 'solo', 'frayed'].find(k => !ends.includes(k));
      if (miss) { c.fillStyle = 'rgba(255,217,176,0.6)'; c.fillText('Another way it could go: ' + HINTS[miss], W / 2, H - 54); }
      c.globalAlpha = 1; A.grain(c);
    };
    return sc;
  };
})();
