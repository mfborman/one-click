// Test autoplayer (?debug=1&bot=1[&speed=N][&mood=kind|cold|random]). Presses real Space key events.
(function (G) {
  const NX = G.NX;
  if (!(NX.DEBUG && NX.params.get('bot') === '1')) return;
  const mood = NX.params.get('mood') || 'random';
  const B = NX.bot = { busyUntil: 0, want: null, wantNode: null, log: [] };
  const key = (type) => G.dispatchEvent(new KeyboardEvent(type, { code: 'Space', key: ' ', bubbles: true }));
  function press(ms) { if (NX.Input.down) return; key('keydown'); B.busyUntil = NX.now() + ms + 80; setTimeout(() => key('keyup'), ms); }
  function pickCard(talk) {
    if (B.wantNode === talk.id + talk.t0) return B.want;
    B.wantNode = talk.id + talk.t0;
    const n = talk.cards.length, real = talk.cards.filter(c => !c.hold && !c.silent).length;
    if (mood === 'kind') B.want = 0;
    else if (mood === 'cold') B.want = Math.min(real - 1, Math.max(0, real - 1));
    else if (mood === 'silent') B.want = -1;
    else B.want = Math.random() < 0.12 ? -1 : (Math.random() * real) | 0;
    return B.want;
  }
  B.step = function () {
    if (NX.now() < B.busyUntil || NX.Input.down) return;
    const g = NX.Game, sc = g.scene;
    if (g.overlay) { g.overlay.close && g.overlay.close(); return; }
    if (g.fade.busy || !sc) return;
    if (sc.main && sc.menu) { press(800); return; } // title: hold first item
    if (sc.hold !== undefined && !sc.talk && !(sc instanceof NX.Shift)) { press(1200); return; } // card
    const talk = sc.talk;
    if (sc instanceof NX.Shift) {
      if (sc.phase === 'report') { if ((sc.repT || 0) > 1.5) press(1000); return; }
      if (sc.phase !== 'run') return;
      if (sc.mech && sc.mech.bot && sc.mech.bot(sc, press)) return;
      if (talk) { talkStep(talk); return; }
      if (sc.ringer && sc.scan.mode === 'ring') { ringStep(sc.ringer); return; }
      const tg = sc.curTarget(); if (!tg) return;
      if (tg.act === 'answer' || tg.act === 'clear') press(40);
      else if (tg.act === 'route' && sc.routing && (tg.line.id === sc.routing.to || (Math.random() < 0.002))) press(40);
      else if (tg.act === 'listen' && Math.random() < 0.01) press(2500 + Math.random() * 3000);
      else if (tg.act === 'radio' && Math.random() < 0.02) press(9000);
      else if (tg.act === 'ticket' && Math.random() < 0.02) press(40);
      return;
    }
    if (talk) { talkStep(talk); return; }
    if (sc.botStep) sc.botStep(press);
  };
  function ringStep(r) {
    if (B.ringFor !== r) { B.ringFor = r; const code = r.c.dest.party[r.c.ring]; B.ringPlan = (mood === 'random' && Math.random() < 0.2 ? Object.values(r.c.dest.party)[0] : code).split(''); }
    if (r.seq === '' && r.idle === 0 && !B.ringPlan.length && r.tries > 0) { B.ringPlan = r.c.dest.party[r.c.ring].split(''); }
    if (!B.ringPlan.length) return;
    const ch = B.ringPlan.shift();
    press(ch === 'S' ? 70 : 480); B.busyUntil += 180;
  }
  function talkStep(talk) {
    if (talk.phase !== 'choose' || !talk.cards) return;
    talk.t0 = talk.t0 || Math.random();
    if (talk.canListen() && Math.random() < 0.5 && mood !== 'cold') { press(6000); return; }
    const w = pickCard(talk);
    if (w < 0) return; // wait out the fuse
    if (talk.ci === w && talk.scanT > 0.15) press(40);
  }
  setInterval(B.step, 30);
})(window);
