// Boot, window.__game test API, ?debug=1 overlay, ?selftest=1 in-page checks.
(function (G) {
  const NX = G.NX;
  NX.S = NX.newState();

  G.__game = {
    get state() { return NX.S; },
    get chapter() { return NX.S.chapter; },
    get scene() { const s = NX.Game.scene; return s instanceof NX.Shift ? 'shift' : (s && s.kind) || 'other'; },
    skipTo(n) {
      n = Math.max(1, Math.min(10, n | 0));
      NX.Game.overlay = null;
      NX.S.chapter = n; NX.S.reached = Math.max(NX.S.reached, n);
      NX.writeSave(NX.S, { phase: 'card' });
      NX.Game.fade.busy = false;
      NX.Game.setScene(NX.makeCard(n));
    },
    startShift(n) { NX.S.chapter = n; NX.Game.fade.busy = false; NX.Game.fade.a = 0; NX.Game.fade.dir = 0; NX.Game.setScene(new NX.Shift(n)); },
    vignette(n) { NX.Game.fade.busy = false; NX.Game.fade.a = 0; NX.Game.fade.dir = 0; NX.Game.setScene(NX.makeVignette(n, NX.CH[n].vignette, () => NX.after(n))); },
    ending(final) { if (final) NX.S.flags['final_' + final] = true; NX.Game.fade.busy = false; NX.Game.fade.a = 0; NX.Game.fade.dir = 0; NX.Game.setScene(NX.makeEnding(final)); },
    save() { return NX.writeSave(NX.S, { phase: 'card' }); },
    load() { return NX.readSave(); },
    set(stats, flags) { Object.assign(NX.S.stats, stats || {}); Object.assign(NX.S.flags, flags || {}); },
    get shift() { return NX.Game.scene instanceof NX.Shift ? NX.Game.scene : null; },
  };

  if (NX.DEBUG) {
    NX.debugKey = e => {
      if (/^[1-9]$/.test(e.key)) { G.__game.skipTo(+e.key); }
      if (e.key === '0') G.__game.skipTo(10);
      const sh = G.__game.shift;
      if (e.key === 'f' && sh) { sh.rate *= 3; }
      if (e.key === 'e' && sh) { sh.clock = sh.endMin; }
      if (e.key === 'v') G.__game.vignette(NX.S.chapter);
    };
    NX.drawDebug = c => {
      const S = NX.S, sh = G.__game.shift;
      c.save(); c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(4, 690, 1272, 26);
      c.fillStyle = '#8f8'; c.font = '12px monospace'; c.textAlign = 'left';
      const st = Object.entries(S.stats).map(([k, v]) => k + ':' + (Math.round(v * 10) / 10)).join(' ');
      c.fillText(`ch${S.chapter} ${sh ? NX.fmtClock(sh.clock) : ''} ${st} | flags:${Object.keys(S.flags).length} | 1-9 skip, f fast, e end, v vignette`, 10, 708);
      c.restore();
    };
  }

  // in-page self-test
  if (NX.params.get('selftest') === '1') {
    G.addEventListener('load', () => {
      const res = NX.runSelfTest ? NX.runSelfTest() : ['selftest missing'];
      console.log('SELFTEST', res.length ? 'FAIL\n' + res.join('\n') : 'OK');
      document.title = res.length ? 'SELFTEST FAIL' : 'SELFTEST OK';
    });
  }

  G.addEventListener('pagehide', () => { const sc = NX.Game.scene; if (sc && sc.saveNow) sc.saveNow(); });

  NX.Game.setScene(NX.makeTitle());
  NX.startLoop();
})(window);
