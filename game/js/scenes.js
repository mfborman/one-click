// scenes.js — title, ending/credits.
(function () {
  const SL = window.SL, A = SL.art, W = SL.W, H = SL.H, I = SL.input;
  // shortcut: every chapter is open in the Chapters menu for testing; set false to open each only once it has been reached
  SL.ALL_CHAPTERS_OPEN = true;

  // soft dark pool behind menus (pre-rendered, no shadowBlur)
  let poolCv = null;
  function pool(c, x, y, w, h, a) {
    if (!poolCv) {
      poolCv = document.createElement('canvas'); poolCv.width = 256; poolCv.height = 256;
      const g = poolCv.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      gr.addColorStop(0, 'rgba(14,10,26,0.75)'); gr.addColorStop(0.55, 'rgba(14,10,26,0.45)'); gr.addColorStop(1, 'rgba(14,10,26,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    }
    c.save(); c.globalAlpha *= a; c.drawImage(poolCv, x - w / 2, y - h / 2, w, h); c.restore();
  }
  // spaced title letters that rise in one by one; grad is the fill
  function spaced(c, text, x, y, px, gap, t0, grad) {
    c.font = px + 'px ' + SL.FONT; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    const ws = [...text].map(ch => c.measureText(ch).width), tw = ws.reduce((a, b) => a + b, 0) + gap * (text.length - 1);
    let xx = x - tw / 2;
    [...text].forEach((ch, i) => {
      const u = SL.clamp((t0 - i * 0.13) / 0.9, 0, 1), e = SL.ease.outCubic(u), dy = (1 - e) * 18;
      c.globalAlpha = u * 0.4; c.fillStyle = '#1c1024'; c.fillText(ch, xx + 3, y + 6 + dy);
      c.globalAlpha = u; c.fillStyle = grad; c.fillText(ch, xx, y + dy);
      xx += ws[i] + gap;
    });
    c.globalAlpha = 1; c.textAlign = 'center'; c.textBaseline = 'middle';
  }

  SL.TitleScene = function () {
    const sc = { pausable: false, t: 0, leaving: false };
    const save = SL.store.load();
    let menu;
    const F = 2.7; // figures on the sand, scaled up so they carry the frame
    const kite = new SL.Kite(0, 1.1); kite.maxLen = 24; kite.len = 22; kite.th = 0.9; kite.place();
    const line = new SL.Rope(22), tail = new SL.Rope(9);
    const wind = new SL.Wind(6.2, 3);
    const beach = SL.Beach(SL.Beach.DUSK); beach.noCue = true;
    const cal = A.Person(A.STYLE.cal, { s: F, face: 1 }), wren = A.Person(A.STYLE.wren, { s: 0.6 * F, kid: 1, face: 1 }), isa = A.Person(A.STYLE.isa, { s: 0.96 * F, face: 1 });
    wren.st.hairLen = 3;
    const motes = Array.from({ length: 28 }, (_, i) => ({ x: (i * 173) % W, y: (i * 97) % H, v: 5 + (i * 7) % 12, r: 3 + (i * 5) % 6, ph: i * 1.7 }));
    const birds = [0, 1, 2].map(i => ({ x: 200 + i * 330, y: 300 - i * 46, v: 12 + i * 4, ph: i * 2.1, s: 1 - i * 0.18 }));
    let hop = 0, grad = null;
    SL.cam.set(9, 9, 30); SL.fade(0, 1.5);
    SL.audio && SL.audio.music({ root: 62, prog: [[0, 4, 7, 14], [9, 12, 16], [5, 9, 12, 16], [7, 11, 14]], bpm: 60, density: 0.22 });
    function start(st) {
      if (sc.leaving) return; sc.leaving = true; SL.fade(1, 0.8);
      SL.run((function* () { yield () => SL.fadeDone(); SL.state = st; SL.go(SL.ChapterScene(st.chapter, st.beat)); })(), sc);
    }
    function mainMenu() {
      const items = [];
      if (save) items.push({ label: 'Continue', note: 'Chapter ' + SL.ROMAN[save.chapter] + ' — ' + (save.recap || ''), act: () => start(save) });
      items.push({ label: 'New Game', note: save ? 'begins again (replaces your save)' : 'about 50 minutes · Space only · Esc pauses', confirm: !!save, act: () => start(SL.newState()) });
      // a chapter is open once it has been reached (its snapshot is stored at beat 0); ALL_CHAPTERS_OPEN opens every one
      const snap = n => { const st = SL.store.get('snap' + n, null); return st && st.v === 1 && st.flags && Array.isArray(st.knots) ? st : null; };
      const open = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(n => SL.chapters[n] && (SL.ALL_CHAPTERS_OPEN || SL.debug || snap(n)));
      if (open.length) items.push({ label: 'Chapters', note: SL.ALL_CHAPTERS_OPEN ? 'play any chapter' : 'play any chapter you have reached', act: () => {
        const last = SL.store.get('lastRun', {}).knots || [];
        menu = SL.Menu(open.map(n => ({ label: SL.ROMAN[n] + '. ' + SL.chapters[n].title,
          note: save ? 'replaces your save (Chapter ' + SL.ROMAN[save.chapter] + ')' : ((last.find(k => k.ch === n) || {}).label || SL.chapters[n].sub), confirm: !!save, act: () => {
            const st = snap(n) || SL.newState(); // never reached: a fresh start at this chapter (only while all are open)
            st.chapter = n; st.beat = 0; start(st);
          } })).concat([{ label: 'Back', act: () => { menu = mainMenu(); } }]), { rows: 5 }); menu.title = 'Chapters';
      } });
      items.push({ label: 'Settings', act: () => { menu = SL.Menu(SL.settingsItems(() => { menu = mainMenu(); })); menu.title = 'Settings'; } });
      return SL.Menu(items);
    }
    menu = mainMenu();
    sc.update = function (dt) {
      sc.t += dt; wind.step(dt);
      if (Math.random() < dt * 0.12) wind.add(3 + Math.random() * 2, 2 + Math.random() * 2, 3);
      const w = wind.at(0);
      kite.step(dt, w, kite.T > 26 ? false : kite.len > 26);
      if (kite.th > 0.7) { kite.th = 0.7; kite.place(); } // keep the emblem in frame, just right of the title
      if (kite.snapped || kite.crashed) { kite.snapped = false; kite.crashed = false; kite.len = 20; kite.th = 0.9; }
      line.step(dt, 0, 1.1 * F, kite.x, kite.y - 0.1, kite.len * 1.015, { gravity: 2, wind: 1 });
      tail.step(dt, kite.x, kite.y - 0.85, kite.x + 3, kite.y - 3, 3.2, { gravity: 3, wind: w * 4 });
      beach.update(dt, wind, w);
      hop = hop > 0 ? hop - dt : (Math.random() < dt * 0.3 ? 0.5 : 0); // Wren hops for the line now and then
      for (const m of motes) { m.y -= m.v * dt; m.x += (w * 2 + Math.sin(sc.t + m.ph) * 6) * dt; if (m.y < 280) { m.y = H - 40; m.x = (m.x + 397) % W; } }
      for (const b of birds) { b.x += b.v * dt; if (b.x > W + 40) b.x = -40; }
      SL.audio && (SL.audio.wind(0.25 + w / 30), SL.audio.sea(0.5));
      if (!sc.leaving) menu.update(dt);
    };
    sc.draw = function (c) {
      beach.drawBack(c);
      // gulls far out over the water
      c.strokeStyle = 'rgba(40,28,52,0.55)'; c.lineCap = 'round';
      for (const b of birds) {
        const fl = Math.sin(SL.time * 5 + b.ph) * 5 * b.s, x = b.x, y = b.y + Math.sin(SL.time * 0.7 + b.ph) * 6, k = 9 * b.s;
        c.lineWidth = 1.8 * b.s; c.beginPath(); c.moveTo(x - k, y - fl); c.quadraticCurveTo(x - k * 0.4, y - 3 - fl * 0.3, x, y); c.quadraticCurveTo(x + k * 0.4, y - 3 - fl * 0.3, x + k, y - fl); c.stroke();
      }
      SL.cam.begin(c);
      c.lineWidth = 1.4 / SL.cam.ppm; c.strokeStyle = 'rgba(255,245,230,0.75)'; c.beginPath(); c.moveTo(line.x[0], line.y[0]); for (let i = 1; i < line.n; i++) c.lineTo(line.x[i], line.y[i]); c.stroke();
      A.tail(c, tail); A.kite(c, kite.x, kite.y, Math.sin(sc.t * 1.3) * 0.12 - 0.25, 1.3);
      // her mother, a memory at the edge of the frame; Cal holding the line; Wren reaching for it
      const w = wind.at(0); cal.wind = isa.wind = w; wren.wind = w * 1.5;
      isa.alpha = SL.clamp(sc.t / 4, 0, 1) * (0.2 + 0.12 * Math.sin(sc.t * 0.45));
      const Ji = SL.pose.stand(isa, -1.45 * F, 0, { lean: 0.02 }); Ji.look = 0.5; isa.draw(c, Ji);
      const Jc = SL.pose.stand(cal, -0.25 * F, 0, { lean: -0.05, nod: 0.12, hR: [0, 1.1 * F], hL: [-0.04 * F, 1.0 * F] }); Jc.look = -0.6; cal.draw(c, Jc);
      const hy = hop > 0 ? Math.sin((0.5 - hop) / 0.5 * Math.PI) * 0.22 * F : 0, wx = 0.48 * F;
      const Jw = SL.pose.stand(wren, wx, hy, { lean: 0.05, hR: [wx + 0.3 * F, 1.45 * F + hy], hL: [wx + 0.18 * F, 1.38 * F + hy + Math.sin(sc.t * 3) * 0.05], crouch: hop > 0.4 ? 0.3 : 0 }); Jw.look = 1; wren.draw(c, Jw);
      SL.cam.end(c);
      beach.drawFront(c);
      // warm dust rising through the low sun
      for (const m of motes) A.glow(c, m.x, m.y, m.r * 3, '#ffd9a0', 0.22 + 0.15 * Math.sin(SL.time * 2 + m.ph));
      // title
      const a = Math.min(1, sc.t / 2);
      A.glow(c, W / 2, 150, 280, '#ffb98a', 0.14 * a);
      if (!grad) { grad = c.createLinearGradient(0, 70, 0, 175); grad.addColorStop(0, '#fffaf0'); grad.addColorStop(0.6, '#fde6c8'); grad.addColorStop(1, '#f2b98e'); }
      spaced(c, 'SLACK', W / 2, 172, 118, 26, sc.t - 0.2, grad);
      // a rope under the title, tied in a figure eight, with a little slack that breathes
      const ra = SL.clamp((sc.t - 0.9) / 1, 0, 1);
      if (ra > 0) {
        c.globalAlpha = ra; const half = 230 * SL.ease.outCubic(ra), sg = 6 + Math.sin(sc.t * 0.9) * 3;
        const f = x => { const u = (x - W / 2) / 230; return 206 + sg * (1 - u * u); };
        A.cordLine(c, W / 2 - half, W / 2 + half, f, 4, '#e9d6ae');
        A.knot(c, W / 2, f(W / 2), 'free', 1.15, '#ff7a5c');
        c.globalAlpha = 1;
      }
      c.globalAlpha = SL.clamp((sc.t - 1.3) / 1, 0, 1);
      c.font = 'italic 24px ' + SL.FONT; c.fillStyle = '#f6dcc0'; c.fillText('a story told in rope', W / 2, 246);
      // menu on a soft pool of dusk
      const my = menu.title ? 392 : 352, ma = SL.clamp((sc.t - 1.5) / 0.8, 0, 1);
      c.globalAlpha = ma; pool(c, W / 2, my + menu.rows() * 25 + 4, 980, 140 + menu.rows() * 56, 0.75);
      if (menu.title) { c.font = '30px ' + SL.FONT; c.fillStyle = '#fff3dc'; c.fillText(menu.title, W / 2, my - 44); }
      menu.draw(c, W / 2, my, 50);
      if (save && save.knots && save.knots.length && !menu.title) A.knotCord(c, W / 2, H - 78, save.knots, 1, -1);
      const ends = SL.store.get('endings', []);
      c.font = 'italic 15px ' + SL.FONT; c.fillStyle = 'rgba(255,240,220,0.65)';
      if (!SL.store.persistent) c.fillText("This browser can't save from a local file — use Chrome, Edge or Firefox, or keep this tab open.", W / 2, H - 22);
      else if (ends.length) c.fillText('Endings found: ' + ends.length + ' / 4  —  ' + ends.map(e => SL.ENDINGS[e].name).join(', '), W / 2, H - 22);
      c.globalAlpha = 1;
    };
    sc.debugKey = e => { if (/^[0-9]$/.test(e.key)) { const st = SL.newState(); st.chapter = e.key === '0' ? 10 : +e.key; start(st); } };
    return sc;
  };

  SL.CreditsScene = function () {
    const sc = { pausable: false, t: 0 };
    const st = SL.state, end = st.flags.ending || SL.ending(st);
    const ends = SL.store.get('endings', []); if (!ends.includes(end)) { ends.push(end); SL.store.set('endings', ends); }
    SL.store.set('lastRun', { knots: st.knots, end }); // chapter select shows what happened in each chapter last time
    SL.store.clear();
    SL.fade(0, 2);
    let held = 0, grad = null;
    // the two of them as silhouettes against the dawn; how far apart (and whether roped) depends on the ending
    const SIL = { coat: '#221d30', coat2: '#1a1628', pants: '#1a1628', skin: '#221d30', hair: '#1a1628', boot: '#130f1d', hairLen: 0 };
    const cal = A.Person(SIL, { s: 1, face: -1 }), wren = A.Person(Object.assign({}, SIL, { hairLen: 5 }), { s: 0.97, face: -1 });
    const gap = { team: 1.5, short: 0.75, solo: 3.4 }[end], PPM = 54, GX = 1010;
    const ground = x => 640 + Math.pow((x - GX) / 260, 2) * 70; // the near ridge (screen px)
    sc.update = function (dt) {
      sc.t += dt;
      if (I.down && sc.t > 3) { held += dt; if (held > 1.2) { SL.fade(1, 1); sc.t = -100; SL.run((function* () { yield () => SL.fadeDone(); SL.go(SL.TitleScene()); })(), sc); } } else held = Math.max(0, held - dt * 2);
    };
    sc.draw = function (c) {
      const t = SL.time, dawn = SL.clamp(sc.t / 14, 0, 1);
      A.sky(c, ['#0f1328', '#272643', '#5e4460', '#c98468']);
      A.glow(c, W * 0.42, 700, 520 + 80 * dawn, '#ffb27a', 0.35 + 0.3 * dawn, true);
      for (let i = 0; i < 90; i++) { const x = (i * 197) % W, y = (i * 71) % (H * 0.55); c.fillStyle = 'rgba(255,248,235,' + Math.max(0, (0.25 + 0.3 * Math.sin(t * 0.8 + i * 1.3)) * (1 - dawn * 0.6)) + ')'; c.fillRect(x, y, i % 7 ? 1.5 : 2.5, i % 7 ? 1.5 : 2.5); }
      A.ridge(c, 600, 60, 4.2, 0, '#4a3a58', { freq: 0.7, sharp: 0.4 });
      A.ridge(c, 650, 40, 7.7, 300, '#30283f', { freq: 1.1, sharp: 0.3 });
      c.fillStyle = '#18141f'; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 20) c.lineTo(x, ground(x)); c.lineTo(W, H); c.fill();
      // figures on the crest, the rope between them catching the light
      c.save(); c.translate(GX, ground(GX)); c.scale(PPM, -PPM);
      const gy = x => (ground(GX) - ground(GX + x * PPM)) / PPM, w = Math.sin(t * 0.7) * 3;
      cal.wind = w; wren.wind = w * 1.5;
      const cx = 0.4, Jc = SL.pose.stand(cal, cx, gy(cx), { lean: 0.04 }); cal.draw(c, Jc);
      if (gap) {
        const wx = cx - gap, Jw = SL.pose.stand(wren, wx, gy(wx), { lean: end === 'solo' ? 0.1 : 0.03 }); wren.draw(c, Jw);
        if (end !== 'solo') { c.strokeStyle = '#e8743c'; c.lineWidth = 0.045; c.lineCap = 'round'; c.beginPath(); c.moveTo(Jw.hip[0], Jw.hip[1]); c.quadraticCurveTo((Jw.hip[0] + Jc.hip[0]) / 2, Math.min(Jw.hip[1], Jc.hip[1]) - 0.35 * gap, Jc.hip[0], Jc.hip[1]); c.stroke(); }
      } else { // Frayed: the kite he let go, far up and drifting
        const kx = 2 + sc.t * 0.1, ky = 6.2 + sc.t * 0.06 + Math.sin(t * 0.6) * 0.3;
        c.strokeStyle = 'rgba(255,236,210,0.35)'; c.lineWidth = 0.02; c.beginPath(); c.moveTo(kx, ky - 0.4); c.quadraticCurveTo(kx + 0.6, ky - 2.5, kx + 1.6 + Math.sin(t) * 0.3, ky - 4); c.stroke();
        A.kite(c, kx, ky, Math.sin(t * 1.1) * 0.2 + 0.4, 0.7, '#c4493f');
      }
      c.restore();
      // text
      const e = SL.ENDINGS[end], a = Math.min(1, sc.t / 2);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.globalAlpha = a; c.fillStyle = '#d9c9a8'; c.font = '16px ' + SL.FONT; c.fillText('E  N  D  I  N  G', W / 2, 92);
      if (!grad) { grad = c.createLinearGradient(0, 110, 0, 175); grad.addColorStop(0, '#fffaf0'); grad.addColorStop(1, '#f2c49a'); }
      spaced(c, e.name, W / 2, 170, 64, 8, sc.t - 0.3, grad);
      c.globalAlpha = SL.clamp((sc.t - 1) / 1.5, 0, 1);
      c.fillStyle = '#e3dcd6'; c.font = 'italic 22px ' + SL.FONT; c.fillText(e.line, W / 2, 222);
      c.globalAlpha = SL.clamp((sc.t - 1.8) / 1.5, 0, 1);
      A.knotCord(c, W / 2, 292, st.knots, 1, -1);
      c.font = '15px ' + SL.FONT; c.fillStyle = 'rgba(240,230,210,0.78)'; c.textAlign = 'left';
      st.knots.forEach((k, i) => { const col = i < 5 ? 0 : 1, row = i % 5; c.fillText(SL.ROMAN[k.ch] + '.  ' + k.label, W / 2 - 390 + col * 410, 372 + row * 25); });
      c.textAlign = 'center';
      c.globalAlpha = a; c.font = 'italic 15px ' + SL.FONT; c.fillStyle = 'rgba(240,230,210,0.6)';
      c.fillText('Played ' + Math.round(st.playMs / 60000) + ' minutes · ' + ends.length + ' of 4 endings found · hold Space to return', W / 2, H - 30);
      const miss = ['team', 'short', 'solo', 'frayed'].find(k => !ends.includes(k));
      if (miss) { c.fillStyle = 'rgba(255,217,176,0.7)'; c.fillText('Another way it could go: ' + SL.HINTS[miss], W / 2, H - 54); }
      if (held > 0) { c.strokeStyle = '#ffd48a'; c.lineWidth = 3; c.beginPath(); c.arc(W / 2, H - 88, 10, -Math.PI / 2, -Math.PI / 2 + Math.min(1, held / 1.2) * 6.283); c.stroke(); }
      c.globalAlpha = 1; A.vignette(c, 0.4); A.grain(c);
    };
    return sc;
  };
})();
