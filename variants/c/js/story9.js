// Night Nine — "The Last Night". Three jacks left. The inversion: at the end, HOLD keeps Dell on the line
// (clinging) and RELEASE lets her go (the gift). At 6:00 the switch is thrown, held or not.
(function (G) {
  const NX = G.NX, T = NX.TALKS, A = NX.Audio;

  T.c9_odell = {
    pause: true, hold: false, start: 'a', nodes: {
      a: { who: 'odell', say: ['I couldn\'t stay home. Forty-one years, Hazel. I wanted to see the last lamp light.', '(She sets something on the desk: a brass ringing key, worn smooth, with a ribbon through the eye.)', 'From the first board. Nineteen-eighteen. It\'s yours.'],
        opts: [
          { t: 'Stay with me tonight. Sit the last shift with me.', fx: { flag: 'odell_stays_late' }, next: 'stay' },
          { t: 'What do I do now, Mrs. Odell?', next: 'what' },
          { t: 'Thank you. For everything. For Christmas Eve.', if: S => S.flags.odell_covered, fx: { flag: 'thanked_odell' }, next: 'xmas' },
        ], silence: { next: 'what' }, wait: 12 },
      stay: { who: 'odell', say: ['No, dear. The last shift belongs to the night girl. I had mine.'], next: 'adv' },
      what: { who: 'odell', say: ['Now? Now you get to be somebody nobody\'s listening to. Imagine.'], next: 'adv' },
      xmas: { who: 'odell', say: ['(She pats your hand.) What tickets? I never saw any tickets.'], next: 'adv' },
      adv: { who: 'odell', say: ['One last piece of advice from an old operator.', 'When a call is over, hang up first. Don\'t make them do it. It\'s the last kindness the operator gets to give.', 'Goodnight, Central.'], fx: { flag: 'odell_advice' }, next: 'out' },
      out: { fn: (S, h) => { h.shift.visitor = null; }, end: true },
    },
  };

  T.c9_opal = {
    start: 'a', nodes: {
      a: { who: 'opal', say: S => [S.flags.job_shaky ? 'Hollins Gap. Opal. I heard about Voss and the job, honey. For what it\'s worth, I\'d have had you. The stool would\'ve had you.' : S.flags.job_declined ? 'Hollins Gap. Opal. Last night on your end. Voss says you turned him down. I almost respect it.' : 'Hollins Gap. Opal. Last night of you. Voss says you haven\'t answered him. The stool\'s red leather and it squeaks.', 'Ten years on the long wire and you\'re the only voice I\'ll miss.'],
        opts: [
          { t: 'Save me the stool, Opal.', if: S => S.flags.job_offer && !S.flags.job_shaky, fx: { flag: 'leaning_come' }, next: 'save' },
          { t: 'Come visit the Gap. Learn my face.', next: 'face' },
          { t: 'I\'ll miss you, wire-sister.', fx: { flag: 'opal_bye' }, next: 'face' },
        ], silence: { next: 'face' }, wait: 12 },
      save: { who: 'opal', say: ['It\'s saved. It\'s been saved since January. Goodnight, Hazel.'], end: true },
      face: { who: 'opal', say: ['Freckles. I\'ve decided you have freckles. Goodnight, Hollins Gap.'], end: true },
    },
  };

  T.c9_frank = {
    name: 'c9frank', start: 'a', nodes: {
      a: { who: 'frank', lag: 2, say: S => ['Hazel. Opal put me through on her own time — don\'t tell Voss.', 'Dellie gets in at noon Monday. I\'ve got the room ready. There\'s two beds in it.', 'I\'m not asking. I\'m just telling you there\'s two.'],
        listen: [['frank', '(He clears his throat twice.) Your mother kept the letters from you girls because she was afraid I\'d take you. You kept them because she asked. Nobody in this family was ever the villain, Hazel. Just afraid.']], listenFx: { frank: 1, flag: 'heard_nobody_villain' },
        opts: [
          { t: 'Two beds. I heard you, Dad.', fx: { frank: 1, flag: 'heard_two_beds' }, next: 'two' },
          { t: 'Take care of her. Better than you took care of us.', fx: { frank: -0.5 }, next: 'care' },
        ], silence: { next: 'two' }, wait: 13, hold: false },
      two: { who: 'frank', lag: 1.6, say: ['That\'s all I wanted. Goodnight, Hazelnut.'], end: true },
      care: { who: 'frank', lag: 1.8, say: ['I will. I promise you I will. Goodnight, Hazel.'], end: true },
    },
  };

  T.c9_pruitt = {
    pause: true, hold: false, start: 'a', nodes: {
      a: { say: [['thought', 'One-thirty in the morning. Stamping on the stairs. Snow on a hat brim. Mr. Pruitt — in the flesh, sixty-eight, red-faced from the walk down the hill.']], next: 'b' },
      b: { who: 'pruitt', say: ['Couldn\'t ring. They took my line. So I walked.', 'What time is it, Central?'],
        opts: [{ t: S => NX.clockStr() + ', Mr. Pruitt.', next: 'c' }, { t: S => NX.clockStr() + ', Walter.', fx: { pruitt: 1 }, next: 'c' }], silence: { next: 'c' }, wait: 12 },
      c: { who: 'pruitt', say: ['(He nods like you\'ve told him something important. Then he sets a lamp on your desk — a brass lamp, the glass chimney black at the top.)', 'Martha\'s. The one from the window. Take it wherever you end up. Somebody might be lost on the switchback.'], fx: { flag: 'pruitt_lamp_gift', pruitt: 1, log: 'Mr. Pruitt walked down the hill in the snow to give me Martha\'s lamp.' }, next: 'd' },
      d: { who: 'pruitt', say: ['Goodnight, Central.'], fn: (S, h) => { h.shift.visitor = null; h.shift.gift = 'lamp'; }, end: true },
    },
  };

  T.c9_home = {
    start: 'a', nodes: {
      a: { who: 'dell', say: ['Haze. I\'m sitting in your chair in the kitchen. It\'s still warm from Mama\'s ghost or the stove, I can\'t tell.', 'I just wanted to hear the board one more time. The hum behind your voice. I\'m going to miss that hum.'],
        opts: [{ t: 'It\'ll be here till six. So will I.', fx: { bond: 0.5 }, next: 'b' }, { t: 'Go to sleep, Dell. Big day.', next: 'b' }], silence: { next: 'b' }, wait: 12 },
      b: { who: 'dell', say: ['Five-thirty. The depot. Pick up.'], end: true },
    },
  };

  // the last call
  const choose = k => (S, host) => { NX.S.flags['final_' + k] = true; };
  T.c9_dell = {
    name: 'c9dell', pause: true, hold: false, start: 'a',
    onEnd: (S, sh) => NX.CH[9].startFinal(sh),
    nodes: {
      a: { who: 'dell', fx: { flag: 'dell_last_call' }, say: ['(The depot. A train breathing somewhere behind her. The loudspeaker clearing its throat.)', 'Hazel. I\'m here. I\'ve got my ticket in my glove so I can\'t lose it.', S => S.flags.pruitt_lamp_gift ? 'Is that Martha Pruitt\'s lamp I can see in the exchange window from here? It IS. He walked it down, didn\'t he.' : 'I can see the exchange window from the platform. Your lamp\'s the only one lit on the whole street.', S => S.stats.holds >= 2 ? 'You put me on hold ' + Math.round(S.stats.holds) + ' times this winter. I counted. I\'m not mad. I just wanted you to know somebody was counting.' : null, 'Train\'s in at ten past. Say something, Haze.'],
        listen: [['dell', '(She is crying a little and trying to make it sound like the cold.) Ask me. Ask me anything. I\'ll say yes to anything you ask me right now. That\'s why you can\'t.']], listenFx: { bond: 0.5, flag: 'heard_say_yes' },
        opts: [
          { t: 'Wait for me. I\'m coming with you.', if: S => S.flags.confessed && S.stats.bond >= 6 && (S.flags.job_offer || S.flags.maybe_come || S.flags.heard_two_beds || S.flags.frank_room || S.flags.leaning_come), fn: choose('come'), next: 'come' },
          { t: 'Go. I\'ll leave the line open.', fn: choose('go'), next: 'go' },
          { t: 'Stay. Please. Don\'t get on the train.', fn: choose('stay'), next: 'stay' },
        ], silence: { next: 'quiet', fx: { flag: 'final_go' } }, wait: 16 },
      come: { who: 'dell', say: ['(A sound like the whole platform laughing.) You — HAZEL. The board—', 'Okay. Okay! I\'ll hold the door. Don\'t hang up yet. Not yet. Talk to me till they throw the switch.'], end: true },
      go: { who: 'dell', say: ['(Quiet.) Leave the line open. Like the song.', 'Don\'t hang up yet. Stay on with me till the train. Please.'], end: true },
      stay: { who: 'dell', say: ['(A long breath. The train hisses.)', 'Hazel… Don\'t hang up. Let me think. Just stay on the line.'], end: true },
      quiet: { who: 'dell', say: ['That\'s okay. You don\'t have to say it. Just don\'t hang up yet.'], end: true },
    },
  };

  // ---------- the final hold ----------
  const HOLD_LINES = [
    ['dell', 'You still there? I can hear the board humming behind you.'],
    ['dell', 'Remember teaching me "number, please" into a soup can on a string? You made me say it a hundred times.'],
    ['dell', 'The conductor is looking at me. I\'m pretending to look for something in my bag.'],
    ['dell', 'Hazel. The train.'],
    ['dell', 'Haze, you have to hang up. I can\'t do it. I never could. You know I never could.'],
    ['dell', '(The loudspeaker, under her breathing: "Six-ten for Calder City. All aboard.")'],
    ['dell', 'Please. Please let me go.'],
    ['dell', '…Hazel?'],
  ];
  const RELEASE = {
    come: [['dell', 'Then hang up and RUN, Hazel Calloway! I\'ll hold the door!']],
    go: [['dell', 'Leave the line open for me.'], ['dell', '…Bye, Haze.']],
    stay: [['dell', S => S.stats.bond >= 3 ? '(The train pulls out without her. You hear it go, on the line, all the way to the end of the platform.) …Okay. I\'m coming home.' : 'I can\'t, Haze. I\'m sorry. I love you. Goodbye.']],
  };
  NX.CH[9] = {
    title: 'The Last Night', date: 'Sunday, March 1, 1959', month: 'MARCH 1959', monthStart: 0, monthDays: 31, day: 1,
    epigraph: 'At six o\'clock in the morning, a man in Calder City throws a switch and every telephone in Hollins Gap gets a dial. Three jacks left on the board. One more night.',
    twist: 'The last night. Three lamps. When it matters most, the button turns around: HOLD keeps a voice on the line. LETTING GO is the gift.',
    recap: 'The board is down to three jacks. Dell leaves on the 6:10. She promised to ring from the depot at half past five.',
    weather: { kind: 'clear', snow: 0.2, frost: true, wind: 0.1, lights: 0.6, dawn: 0.9 }, seed: 31,
    score: NX.SCORES[9],
    lines: ['calloway', 'depot', 'toll'],
    cords: 2, autoClear: true, listen: false,
    start: '22:00', end: '06:00', seconds: 300,
    onStart: sh => sh.think('Calloway. Depot. Toll. Three brass plates where there were fifteen.'),
    after: S => {
      S.chapter = 10; S.reached = 10;
      NX.writeSave(S, { phase: 'card' });
      NX.Game.go(() => NX.makeEnding());
    },
    startFinal(sh) {
      const S = NX.S;
      sh.fin = { t: 0, st: 'prompt', k: 0, lineT: 0, held: false, heldT: 0, msgs: [] };
      sh.rate = Math.max(0.5, (sh.endMin - sh.clock) / 44);
      // weave memories from the log into the held call
      const mem = (S.log || []).slice(-6).map(e => ['thought', '(' + e.t + ')']);
      const lines = []; HOLD_LINES.forEach((l, i) => { lines.push(l); if (mem[i] && i < 4) lines.push(mem[i]); });
      sh.fin.lines = lines;
      sh.panel.show('dell', 'Don\'t hang up yet.');
      sh.hint('final', 'HOLD to keep her on the line.  Let go when you\'re ready.');
      A.setScore(NX.SCORES[9].prog, 46, { sparse: 0.2 });
    },
    mech: {
      onDown(sh) { if (!sh.fin) return false; if (sh.fin.st === 'prompt' || sh.fin.st === 'hold') { sh.fin.st = 'hold'; sh.fin.held = true; A.click(); } return true; },
      onUp(sh) {
        const f = sh.fin; if (!f) return false;
        if (f.st === 'hold') release(sh);
        return true;
      },
      update(sh, dt) {
        const f = sh.fin;
        if (!f) { // nobody called: the switch still comes
          if (sh.clock >= sh.endMin - 0.05) { if (!sh.switched0) { sh.switched0 = true; sh.after0 = 0; A.spark(); NX.Game.addShake(0.35); sh.flash = 0.6; sh.lines.forEach(l => { if (!l.gone) sh.removeLine(l.id); }); A.setHum(0.4); } sh.after0 += dt; }
          return;
        }
        f.t += dt;
        if (f.st === 'prompt' && f.t > 14) release(sh); // never held: let go without a word
        if (f.st === 'hold') {
          f.heldT += dt; f.lineT += dt;
          if (Math.random() < dt * 0.9) A.heartbeat(0.12);
          const L = f.lines[f.k];
          if (L) { const txt = typeof L[1] === 'function' ? L[1](NX.S) : L[1]; sh.panel.show(L[0], txt, Math.floor(f.lineT * NX.textCps())); if (f.lineT > 1.6 + txt.length / 22) { f.k++; f.lineT = 0; } }
          if (sh.clock >= sh.endMin - 0.05) cut(sh);
        }
        if (f.st === 'bye') {
          f.lineT += dt;
          const L = f.bye[f.k];
          if (L) { const txt = typeof L[1] === 'function' ? L[1](NX.S) : L[1]; sh.panel.show(L[0], txt, Math.floor(f.lineT * NX.textCps())); if (f.lineT > 1.8 + txt.length / 20) { f.k++; f.lineT = 0; } }
          else { f.st = 'dark'; f.t = 0; A.unplug(); sh.rate = Math.max(0.5, (sh.endMin - sh.clock) / 4); }
        }
        if (f.switched) f.after = (f.after || 0) + dt;
        if (f.st === 'dark' || f.st === 'cut') {
          // the switch: lamps die one by one
          if (sh.clock >= sh.endMin - 0.05 && !f.switched) {
            f.switched = true; A.spark(); NX.Game.addShake(0.35); sh.flash = 0.6;
            sh.lines.forEach(l => { if (!l.gone) sh.removeLine(l.id); });
            if (f.st === 'cut') A.setHum(0.5);
          }
        }
      },
      handTarget(sh) { const f = sh.fin; if (!f || f.st === 'dark' || f.st === 'cut') return null; const l = sh.line('depot'); return l && !l.gone ? { x: l.x, y: 412 + (f.st === 'hold' ? 6 : -2) } : null; },
      draw(sh, c) {
        const f = sh.fin; if (!f) return;
        const W = NX.W, l = sh.line('depot');
        if (l && !l.gone && (f.st === 'prompt' || f.st === 'hold' || f.st === 'bye')) {
          const k = f.st === 'hold' ? 0.75 + 0.25 * Math.sin(NX.Game.t * 3) : 0.45;
          NX.gfx.glow(c, l.x, 336, 120, '#ffd27a', k);
          // the cord from Hazel's hand to the depot jack, pulled taut while held
          c.strokeStyle = '#7a2a22'; c.lineWidth = 5; c.beginPath(); c.moveTo(l.x, 412); c.quadraticCurveTo(l.x - 40, f.st === 'hold' ? 470 : 540, sh.scan.hx, sh.scan.hy); c.stroke();
        }
        if (f.st === 'prompt' || f.st === 'hold') {
          const a = Math.min(1, f.t * 0.8);
          c.save(); c.globalAlpha = a; c.textAlign = 'center'; c.font = 'italic 24px ' + NX.SERIF;
          c.fillStyle = 'rgba(255,226,176,0.9)';
          c.fillText(f.st === 'prompt' ? 'She\'s still on the line.  HOLD to keep her there.' : 'Holding…  let go when you\'re ready.', W / 2, 180);
          c.font = '15px ' + NX.SERIF; c.fillStyle = 'rgba(232,211,168,0.6)';
          c.fillText('6:00 — the switch', W / 2, 206);
          const k = NX.clamp((sh.clock - NX.toMin('05:00')) / 60, 0, 1);
          c.fillStyle = 'rgba(255,190,110,0.35)'; c.fillRect(W / 2 - 160, 216, 320 * k, 3);
          c.restore();
        }
      },
      bot(sh, press) { const f = sh.fin; if (!f) return false; if (f.st === 'prompt' && !f.botPressed) { f.botPressed = true; const m = NX.params.get('mood') || 'random'; press(m === 'cold' ? 60000 : m === 'kind' ? 8000 : 3000 + Math.random() * 45000); } return true; },
      holdEnd(sh) { const f = sh.fin; if (f) return !(f.switched && f.after > 3.5); return !(sh.switched0 && sh.after0 > 3); },
    },
    events: [
      { at: '22:00', id: 'c9_odell', scene: 'c9_odell', visitor: { who: 'odell', x: 1150, facing: -1, lean: -0.2 } },
      { at: '22:50', id: 'c9_opal', talk: 'c9_opal', from: 'toll', patience: 36 },
      { at: '23:40', id: 'c9_frank', if: S => S.stats.frank >= 2 || S.flags.spoke_frank, talk: 'c9_frank', from: 'toll', patience: 36 },
      { at: '00:40', id: 'c9_home', if: S => S.stats.bond >= 1, talk: 'c9_home', from: 'calloway', patience: 36 },
      { at: '01:30', id: 'c9_pruitt', if: S => S.stats.pruitt >= 5, scene: 'c9_pruitt', visitor: { who: 'pruitt', x: 1150, facing: -1, lean: -0.15 } },
      { at: '02:20', id: 'c9_freight', call: { from: 'depot', to: 'toll', req: 'Toll, Central. Calder yard. Telling them the 6:10\'s made up and on time.', patience: 26, relay: 2 } },
      { at: '03:00', think: 'Three o\'clock. Mama used to say three in the morning is when the dead call. I used to believe her. Some nights I still do.' },
      { at: '04:00', think: 'Two hours. I keep touching the depot plate like it\'s warm.' },
      { at: '04:40', id: 'c9_milk', call: { from: 'calloway', who: 'woman', to: 'depot', req: '(Mrs. Hatch from next door, on our phone, Dell let her in) The depot, dear — I\'m seeing your sister off. Is the coffee on?', patience: 24, if: S => S.stats.bond >= 3 } },
      { at: '05:10', id: 'c9_dell', if: S => !(S.stats.bond < -1 && !S.flags.confessed), talk: 'c9_dell', from: 'depot', patience: 60, onMiss: { flag: 'missed_last' }, missLine: 'The depot lamp burned, and burned, and went out.' },
      { at: '05:12', id: 'c9_none', if: S => S.stats.bond < -1 && !S.flags.confessed, think: 'Ten past five. The depot lamp stays dark. She said she would ring. She didn\'t say she would ring me.' },
    ],
    note: (S, R) => {
      let s = 'FINAL REPORT. The Hollins Gap exchange was cut over to automatic service at 6:00 A.M., March 2, 1959. Forty-one years, three months. ';
      s += S.flags.final_cling ? 'The last call on the board was still connected when the switch was thrown.' : S.flags.dell_last_call ? 'The last call on the board was cleared by the operator, properly, before the switch.' : 'The last lamp on the board went unlit.';
      return s + '  — E. Odell, Chief Operator (ret.)';
    },
    journal: S => S.flags.final_cling ? 'Mar 2. I held on. The machine let go for me.' : S.flags.final_come ? 'Mar 2. I hung up first. Then I ran.' : S.flags.final_stay ? 'Mar 2. I asked. I hung up first, like Odell said. Then I waited.' : S.flags.dell_last_call ? 'Mar 2. I hung up first. It was the hardest thing I ever did on that board, and the kindest.' : 'Mar 2. Nobody called. I sat with the lamps until they went out.',
  };
  function release(sh) {
    const f = sh.fin, S = NX.S;
    const choice = S.flags.final_come ? 'come' : S.flags.final_stay ? 'stay' : 'go';
    if (!S.flags.final_come && !S.flags.final_stay) S.flags.final_go = true;
    f.st = 'bye'; f.k = 0; f.lineT = 0; f.bye = RELEASE[choice]; sh.rate = 0; A.unplug();
    NX.applyFx(S, { log: f.held ? 'Held on as long as I could. Then I let her go.' : 'Hung up first. The last kindness.' });
    sh.saveNow();
  }
  function cut(sh) {
    const f = sh.fin, S = NX.S;
    f.st = 'cut'; S.flags.final_cling = true;
    NX.applyFx(S, { log: 'Held the line until the machine cut it.' });
    sh.panel.show('thought', '(A click. Then a sound I had never heard in my life: the dial tone.)');
    sh.saveNow();
  }
})(typeof window !== 'undefined' ? window : global);
