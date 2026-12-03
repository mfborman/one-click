// Endings (5) and the epilogue: a rotary dial (the scanner made gentle), the memory reel (one lamp per
// remembered moment), the town's afterward, credits.
(function (G) {
  const NX = G.NX, W = NX.W, H = NX.H, gfx = NX.gfx, A = NX.Audio;

  NX.finalOf = S => S.flags.final_cling ? 'cling' : S.flags.final_come ? 'come' : S.flags.final_stay ? 'stay' : S.flags.final_go ? 'go' : null;
  // endings found survive New Game
  NX.endingsFound = () => { try { return JSON.parse(NX.Store.get('nightexchange.endings') || '{}') || {}; } catch (e) { return {}; } };
  const markEnding = id => { const f = NX.endingsFound(); f[id] = 1; NX.Store.set('nightexchange.endings', JSON.stringify(f)); };

  const ENDS = {
    tickets: S => ({
      scene: 'depot', dawn: 0.75, train: true, caption: 'March 2, 1959. 6:09 A.M.', score: NX.SCORES[9],
      people: [{ who: 'dell', x: 430, y: 600, pose: 'stand', s: 1.6, facing: 1, armF: [-0.3, -1.2] }, { who: 'hazel', x: 520, y: 600, pose: 'stand', s: 1.62, facing: -1, armF: [-0.2, -0.2], holding: '#5a3a24' }],
      talk: { name: 'e_tickets', start: 'a', nodes: {
        a: { say: [['thought', 'I hung up first. Then I set Mrs. Odell\'s brass key on the desk, took off the headset, and ran four blocks in my work shoes.'], ['dell', 'You\'re insane. You are INSANE. Do you even have a ticket?'], ['hazel', S.flags.job_offer ? 'Opal\'s saving me a stool.' : 'Dad says there are two beds.'], ['thought', 'The conductor sold me one on the train. One way, Hollins Gap to Calder City, two dollars and fifteen cents. I still have the stub.'], ['dell', 'Leave the line open, Haze?']],
          opts: [{ t: 'No. Now we\'re on the same end of it.', next: 'b' }, { t: '[Look back at the Gap.]', next: 'c' }], silence: { next: 'c' }, wait: 14 },
        b: { say: [['dell', '(She laughs, and puts her head on my shoulder, and the valley slides away behind us like a lamp going out.)']], end: true },
        c: { say: [['thought', 'One window was still lit on Main Street. The exchange. Martha Pruitt\'s lamp, burning for nobody, burning anyway.']], end: true },
      } },
    }),
    distance: S => ({
      scene: 'kitchen', time: 'day', caption: S.flags.job_offer ? 'April. Calder City.' : 'April. Hollins Gap.', score: NX.SCORES[7],
      people: [S2 => ({ who: 'hazel', x: 700, y: 650, pose: 'sit', s: 1.55, facing: -1, armF: [1.25, 0.35] })],
      talk: { name: 'e_distance', start: 'a', nodes: {
        a: { say: [['thought', 'She went. I let her. It was the hardest thing I ever did on that board, and Mrs. Odell was right: it was a kindness.'],
          ['thought', S.flags.job_offer && !S.flags.job_shaky ? 'In April I took the red stool beside Opal on the Calder toll board. Some nights a girl singer from WCLR calls home to an empty number in the Gap, just to hear it ring, and I put her through anyway.' : 'In April I took work at the mill office. I am good at it. Nobody calls me at three in the morning.'],
          ['wclr', '(the kitchen radio, Saturday night) "…from WCLR Calder City, our newest voice: Miss Adele Calloway."'],
          ['dell', '♪ …leave the line open, leave the line open for me.']],
          opts: [{ t: '[Turn it up.]', next: 'b' }, { t: '[Sing along, very quietly.]', next: 'b' }], silence: { next: 'b' }, wait: 12 },
        b: { say: [['thought', 'She writes every week. I answer every letter the day it comes. Nobody hides them. They live in Mama\'s biscuit tin, in the middle of the kitchen table.']], end: true },
      } },
    }),
    stay: S => ({
      scene: 'porch', time: 'gray', caption: 'May. The porch steps.', score: NX.SCORES[4],
      people: [{ who: 'dell', x: 520, y: 600, pose: 'step', s: 1.6, facing: 1, armF: [1.2, -0.6] }, S2 => ({ who: 'hazel', x: 700, y: 600, pose: 'step', s: 1.65, facing: -1, armF: [1.0, -0.4] })],
      talk: { name: 'e_stay', start: 'a', nodes: {
        a: { say: [['thought', 'I asked her to stay, and she stayed. She heard the 6:10 leave on the telephone, all the way to the end of the platform, and then she walked home.'],
          ['thought', 'She sings at St. Luke\'s now, and at the Grange on Saturdays. WCLR has written twice. The letters are in the biscuit tin with Dad\'s. She doesn\'t hide them. She doesn\'t answer them either.'],
          ['dell', 'Do you ever wonder what it\'d sound like? Me, on the big station?']],
          opts: [
            { t: 'Every day. Go next spring. I mean it this time.', next: 'b' },
            { t: 'You sound fine right here.', next: 'c' },
          ], silence: { next: 'c' }, wait: 14 },
        b: { say: [['dell', '(She looks at me for a long time.) Next spring. Say it again in March, Haze. Say it when it\'s hard.']], end: true },
        c: { say: [['dell', 'Yeah. Right here.'], ['thought', 'I got what I asked for. I\'m still learning what it cost her.']], end: true },
      } },
    }),
    dialtone: S => ({
      scene: 'exchange', allGone: true, ch: 9, caption: '6:00 A.M. The switch.', score: NX.SCORES[8],
      talk: { name: 'e_dial', start: 'a', nodes: {
        a: { say: [['thought', S.flags.final_cling ? 'I held on. Somewhere in Calder City a man threw a switch, and my sister was taken out of my hand mid-word.' : 'She said goodbye to a wire I\'d let go cold a long time before. I could hear in her voice that she\'d stopped expecting anything else.'],
          ['thought', 'Then the sound. A flat, endless hum. The dial tone. The sound of nobody listening, forever.'],
          ['thought', 'The 6:10 left on time. I heard the whistle from the exchange window.'],
          ['thought', 'Three weeks later, a postcard of the Calder bridge at night. On the back, in pencil: "Got here. — D."']],
          opts: [{ t: '[Keep it on the icebox.]', next: 'b' }, { t: '[Put it in the tin.]', next: 'b' }], silence: { next: 'b' }, wait: 12 },
        b: { say: [['thought', 'There is a telephone in every house in the Gap now, with a dial. You can call anyone. You only have to know the number, and the nerve.']], end: true },
      } },
    }),
    silence: S => ({
      scene: 'depot', dawn: 0.7, train: true, trainX: sc => 560 - Math.max(0, sc.t - 4) * 40, caption: '6:10 A.M.', score: NX.SCORES[8],
      people: [S2 => ({ who: 'hazel', x: 200, y: 600, pose: 'stand', s: 1.5, facing: 1, armF: [-0.1, -0.1] })],
      talk: { name: 'e_silence', start: 'a', nodes: {
        a: { say: [['thought', 'She didn\'t call. The depot lamp never lit. At six the board died under my hands and I walked to the station without my coat.'],
          ['thought', 'I got there in time to see the 6:10 pull out. A window, a red scarf, maybe. Maybe not.'],
          ['thought', 'She was right not to call. I had never once picked up for her the way I picked up for the valley.']],
          opts: [{ t: '[Wave anyway.]', next: 'b' }, { t: '[Go home.]', next: 'b' }], silence: { next: 'b' }, wait: 12 },
        b: { say: [['thought', 'The tin is still under my bed. I know the number now. It\'s written on ninety-one envelopes.']], end: true },
      } },
    }),
  };

  NX.makeEnding = function () {
    const S = NX.S, final = NX.finalOf(S), id = NX.resolveEnding(S, final);
    S.flags['ending_' + id] = true; markEnding(id);
    NX.writeSave(S, { phase: 'card' });
    const def = ENDS[id](S);
    const sc = NX.makeVignette(10, def, () => NX.Game.go(() => NX.makeEpilogue(id)));
    sc.saveNow = () => NX.writeSave(S, { phase: 'card' });
    sc.botStep = press => { const t = sc.talk; if (t && t.phase === 'choose' && t.ci === 0 && t.scanT > 0.1) press(40); };
    return sc;
  };

  // ---------- epilogue ----------
  const CALLS = {
    tickets: S => ({ label: 'EASTER SUNDAY · CALDER CITY', note: 'Mr. Pruitt — Hollins Gap 3-0-7', digits: '307', who: 'pruitt', talk: { name: 'ep_tickets', start: 'a', nodes: {
      a: { say: [['pruitt', 'Pruitt.'], ['hazel', 'Mr. Pruitt? It\'s Hazel Calloway. Calling from Calder City.'], ['pruitt', S.flags.pruitt_easter ? '(a long pause; behind him, a child laughing) …Central! My boy\'s here. My grandson. He\'s got my ears, God help him.' : '(a long pause) …Central. Well, I\'ll be.']],
        opts: [{ t: 'What time is it in the Gap, Walter?', next: 'b' }], silence: { next: 'b' }, wait: 12 },
      b: { say: [['pruitt', '(He laughs until he coughs.) Ten past four. Easter Sunday. Obliged, Central.']], end: true } } } }),
    distance: S => ({ label: 'A SATURDAY IN MAY', note: 'Dell — Harmon 4-4420', digits: '44420', who: 'dell', talk: { name: 'ep_distance', start: 'a', nodes: {
      a: { say: [['dell', 'Calloway residence, Adele speaking, if this is WCLR I\'m on my way.'], ['hazel', 'It\'s me.'], ['dell', 'HAZE. You dialed. Yourself. With your own finger.']],
        opts: [{ t: 'Number, please?', next: 'b' }, { t: 'I just wanted to hear you.', next: 'b' }], silence: { next: 'b' }, wait: 12 },
      b: { say: [['dell', '(She\'s laughing.) Stay on. Dad\'s making eggs. He burns them. Stay on and listen to him burn them.']], end: true } } } }),
    stay: S => ({ label: 'A SUNDAY IN JUNE', note: 'Dad — Harmon 4-4420', digits: '44420', who: 'frank', talk: { name: 'ep_stay', start: 'a', nodes: {
      a: { say: [['frank', 'Calloway.'], ['hazel', 'Dad. It\'s Hazel. I\'m calling to ask — will you come to the Gap for the Fourth? Dell\'s singing at the Grange.']],
        opts: [{ t: 'There\'s a room. With two beds.', next: 'b' }], silence: { next: 'b' }, wait: 12 },
      b: { say: [['frank', '(The line is quiet for so long I think it\'s dropped.) …I\'ll take the bus. Tell Dellie I\'ll be in the front row.']], end: true } } } }),
    dialtone: S => ({ label: 'APRIL', note: 'Dell — Harmon 4-4420', digits: '44420', who: 'dell', talk: { name: 'ep_dial', start: 'a', nodes: {
      a: { say: [['thought', 'It rang nine times. I counted them, like lamps.'], ['dell', '…Hello?'], ['hazel', 'Dell. It\'s me. I\'m not on a board. I\'m in the kitchen. I\'m just — me.']],
        opts: [{ t: 'I\'m sorry I didn\'t let go.', next: 'b' }, { t: 'I miss you.', next: 'b' }], silence: { next: 'b' }, wait: 14 },
      b: { say: [['dell', '(A breath. Then, very quietly:) Okay. Okay, Haze. Stay on a while. Let me hang up first this time.']], end: true } } } }),
    silence: S => ({ label: 'MARCH 9', note: 'Harmon 4-4420 (from the envelopes)', digits: '44420', who: 'frank', talk: { name: 'ep_silence', start: 'a', nodes: {
      a: { say: [['frank', 'Calloway.'], ['hazel', 'Dad. It\'s Hazel. Is she…?'], ['frank', 'She\'s here. She\'s asleep on the couch with the radio on. She cried most of the first week.', 'Should I wake her?']],
        opts: [{ t: 'Wake her. Please.', next: 'b' }, { t: 'Let her sleep. I\'ll call tomorrow. And the day after.', next: 'c' }], silence: { next: 'c' }, wait: 14 },
      b: { say: [['thought', '(Footsteps. A blanket. A voice thick with sleep.)'], ['dell', '…Haze?']], end: true },
      c: { say: [['frank', 'Tomorrow, then. I\'ll tell her you called. She\'ll want to know you dialed.']], end: true } } } }),
  };

  const AFTER = S => {
    const out = [];
    out.push(S.flags.pruitt_lamp_gift ? 'Walter Pruitt’s son came home at Easter. Martha’s lamp went wherever Hazel went.' : S.stats.pruitt >= 3 ? 'Walter Pruitt bought a clock with a loud tick. He says it keeps him company.' : 'Walter Pruitt never learned the dial. He stopped calling anyone at all.');
    out.push(S.flags.ruth_married ? 'Ruth and Sam Pike had a daughter in Calder City. ' + (S.flags.amos_writes ? 'Amos Hale drove down to see her. He held her for an hour and didn’t say a word.' : 'Her grandfather has not seen her yet.') : S.flags.ruth_escape_plan ? 'Ruth Hale went out the cellar door one Friday in her red coat. The 11:40 waited for her.' : S.flags.gossip_ruth ? 'Ruth Hale is still on the Ridge. Myrtle Greer still answers every ring.' : 'Ruth Hale and Sam Pike are still waiting for the right train.');
    out.push(S.flags.doc_sober ? 'Doc Abernathy has not had a drink since January. He drives himself on Thursdays now.' : (S.flags.nurse_baby || S.flags.nurse_birth || S.flags.nurse_dell) ? 'Nurse Whitlock opened a clinic in the old exchange building. It was Hazel’s idea.' : 'Doc Abernathy still sets out two cups.');
    out.push(S.stats.town >= 3 ? 'The valley still says “Central” when they pick up the phone. It’s a habit, they say. It isn’t.' : S.stats.caught >= 2 ? 'Some in the valley say the night girl listened to everything. Some of them are right.' : S.stats.town <= -4 ? 'Some nights that winter the lamps rang out and nobody came. The valley remembers it the way it remembers weather.' : 'The valley got used to the dial. It took most of a year.');
    out.push(S.flags.odell_covered || S.flags.thanked_odell ? 'Mrs. Odell keeps bees. She has named the queen Hazel.' : 'Mrs. Odell keeps bees, and outlives them, as promised.');
    return out;
  };

  NX.makeEpilogue = function (id) {
    const S = NX.S; id = id || NX.resolveEnding(S, NX.finalOf(S));
    const call = CALLS[id](S);
    const sc = { t: 0, pausable: true, phase: 'dial', digits: call.digits, k: 0, sel: 0, selT: 0, spin: 0, spinDir: 0, panel: new NX.LinePanel(), parts: new gfx.Particles(300), reel: [], reelK: 0, reelT: 0 };
    sc.saveNow = () => NX.writeSave(S, { phase: 'card' });
    sc.enter = () => { A.setScore(NX.SCORES[9].prog, 50, { sparse: 0.25 }); A.setWeather(0.05, 0); };
    const DX = W / 2 + 150, DY = 400, DR = 150;
    const holeAng = d => { const i = d === '0' ? 9 : (+d - 1); return -Math.PI / 3 - i * (Math.PI * 1.55 / 9); }; // 1 at upper right, sweeping counter-clockwise
    const dialDigit = d => {
      if (d === sc.digits[sc.k]) { sc.k++; A.thunk(); }
      else { sc.wrong = 1.4; A.denied(); sc.k = 0; }
      sc.spin = 0; sc.spinDir = 1; sc.spinTarget = 0.6 + (d === '0' ? 10 : +d) * 0.18; sc.clicks = d === '0' ? 10 : +d; sc.clickT = 0;
    };
    sc.onDown = () => {
      if (sc.phase === 'dial' && sc.spinDir === 0) dialDigit(String((sc.sel + 1) % 10));
      else if (sc.phase === 'talk' && sc.talk) { sc.pend = NX.now(); if (sc.talk.phase === 'say') { sc.talk.onTap(); sc.pend = null; } }
      else if (sc.phase === 'reel' || sc.phase === 'after') { sc.skip = true; }
    };
    sc.onUp = () => { if (sc.phase === 'talk' && sc.pend != null && sc.talk) sc.talk.onTap(); sc.pend = null; };
    sc.update = dt => {
      sc.t += dt; sc.panel.update(dt); sc.parts.update(dt); S.playMs += dt * 1000;
      if (sc.wrong) sc.wrong = Math.max(0, sc.wrong - dt);
      if (sc.phase === 'dial') {
        if (sc.spinDir === 1) { sc.spin = Math.min(sc.spinTarget, sc.spin + dt * 5); if (sc.spin >= sc.spinTarget) sc.spinDir = -1; }
        else if (sc.spinDir === -1) {
          const before = sc.spin; sc.spin = Math.max(0, sc.spin - dt * 2.2);
          sc.clickT += before - sc.spin; if (sc.clickT > sc.spinTarget / Math.max(1, sc.clicks)) { sc.clickT = 0; A.tick(3); }
          if (sc.spin <= 0) { sc.spinDir = 0; if (sc.k >= sc.digits.length) { sc.phase = 'ring'; sc.ringT = 0; } }
        } else {
          // the hand sweeps the finger holes slowly; it lingers on the digit you need
          sc.selT += dt;
          const want = sc.digits[sc.k], cur = String((sc.sel + 1) % 10);
          const dwell = (cur === want ? 2.0 : 0.7) * NX.scanMul();
          if (sc.selT > dwell) { sc.selT = 0; sc.sel = (sc.sel + 1) % 10; A.tick(sc.sel); }
        }
      } else if (sc.phase === 'ring') {
        sc.ringT += dt;
        if (Math.floor(sc.ringT / 2.4) !== Math.floor((sc.ringT - dt) / 2.4)) A.ring(1.0);
        if (sc.ringT > 5.2) {
          sc.phase = 'talk';
          sc.talk = new NX.Talk(call.talk, { show: (w, t, ch, l) => sc.panel.show(w, t, ch, l), blip: w => A.blip(NX.voiceOf(w), (Math.random() * 99) | 0), canHold: () => false, onEnd: () => { setTimeout(() => { sc.phase = 'reel'; sc.reelT = 0; sc.panel.clear(); buildReel(); }, 1200); } });
        }
      } else if (sc.phase === 'talk') {
        if (sc.talk && !sc.talk.done) sc.talk.update(dt, false, false);
      } else if (sc.phase === 'reel') {
        sc.reelT += dt * (sc.skip ? 6 : 1);
        const per = 2.6, k = Math.floor(sc.reelT / per);
        if (k > sc.reelK && sc.reelK < sc.reel.length) { sc.reelK = k; A.lamp(false); }
        if (sc.reelT > per * sc.reel.length + 3) { sc.phase = 'after'; sc.afterT = 0; sc.skip = false; sc.after = AFTER(S); }
      } else if (sc.phase === 'after') {
        sc.afterT += dt * (sc.skip ? 4 : 1);
        if (sc.afterT > 3.2 * sc.after.length + 3) { sc.phase = 'credits'; sc.credT = 0; sc.skip = false; A.chime(true); }
      } else if (sc.phase === 'credits') {
        sc.credT += dt;
        if (NX.Input.down && sc.credT > 2) { sc.hold = (sc.hold || 0) + dt; if (sc.hold > 1 && !sc.gone) { sc.gone = true; A.select(); NX.Game.go(() => NX.makeTitle()); } } else sc.hold = 0;
      }
    };
    function buildReel() {
      const log = (S.log || []).map(e => e.t);
      sc.reel = log.length ? log.slice(-14) : ['A night shift at the Hollins Gap exchange.'];
    }
    sc.botStep = press => {
      if (sc.phase === 'dial' && sc.spinDir === 0 && String((sc.sel + 1) % 10) === sc.digits[sc.k] && sc.selT > 0.2) press(40);
      else if (sc.phase === 'talk' && sc.talk && sc.talk.phase === 'choose' && sc.talk.scanT > 0.2) press(40);
      else if (sc.phase === 'credits' && sc.credT > 3) press(1300);
    };
    sc.draw = c => {
      // night window wall, lamp, the telephone
      gfx.valley(c, 0, 0, W, H, { kind: 'clear', seed: 77, dawn: sc.phase === 'credits' ? 0.6 : 0.15, moonX: 0.2 });
      c.fillStyle = 'rgba(8,6,5,0.55)'; c.fillRect(0, 0, W, H);
      if (sc.phase === 'dial' || sc.phase === 'ring' || sc.phase === 'talk') drawPhone(c);
      if (sc.phase === 'reel') drawReel(c);
      if (sc.phase === 'after') drawAfter(c);
      if (sc.phase === 'credits') drawCredits(c);
      sc.panel.draw(c, 200, 16, 880, 98);
      gfx.vignette(c, 0.6);
      if (!NX.settings.motion) gfx.grain(c, 0.04);
    };
    function drawPhone(c) {
      const t = NX.Game.t;
      gfx.glow(c, DX - 120, DY - 40, 520, '#ffcf87', 0.22);
      c.fillStyle = '#1e1612'; c.fillRect(0, 560, W, 160);
      c.fillStyle = 'rgba(255,220,170,0.05)'; c.fillRect(0, 560, W, 3);
      // label + note
      c.fillStyle = 'rgba(242,220,176,0.8)'; c.font = '16px ' + NX.SERIF; c.textAlign = 'left'; c.fillText(call.label, 110, 200);
      c.save(); c.translate(250, 330); c.rotate(-0.04);
      c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(-136, -56, 280, 120); c.fillStyle = '#efe4c8'; c.fillRect(-140, -60, 280, 120);
      c.fillStyle = '#2a2420'; c.font = 'italic 20px ' + NX.SERIF; c.textAlign = 'center'; c.fillText(call.note, 0, -12);
      c.font = 'bold 34px ' + NX.TYPE; let x0 = -((call.digits.length - 1) * 30) / 2;
      for (let i = 0; i < call.digits.length; i++) { c.fillStyle = i < sc.k ? '#b02a1a' : '#2a2420'; c.fillText(call.digits[i], x0 + i * 30, 36); }
      c.restore();
      if (sc.phase === 'dial') { c.fillStyle = 'rgba(242,220,176,0.6)'; c.font = 'italic 15px ' + NX.SERIF; c.textAlign = 'center'; c.fillText(sc.wrong ? 'Wrong number. Start again.' : 'TAP when the hand is on the next number.', 250, 430); }
      // body of the phone
      c.fillStyle = '#0c0b0b'; c.beginPath(); c.moveTo(DX - 230, 600); c.quadraticCurveTo(DX - 210, 230, DX, 220); c.quadraticCurveTo(DX + 210, 230, DX + 230, 600); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,210,150,0.22)'; c.lineWidth = 3; c.beginPath(); c.moveTo(DX - 200, 520); c.quadraticCurveTo(DX - 190, 250, DX, 240); c.stroke();
      // handset (lifted while ringing/talking)
      const lift = sc.phase === 'dial' ? 0 : Math.min(1, (sc.ringT || 0) * 2);
      c.save(); c.translate(DX, 210 - lift * 60); c.rotate(-lift * 0.15);
      c.fillStyle = '#111'; gfx.rr(c, -200, -26, 400, 52, 26); c.fill(); c.beginPath(); c.ellipse(-190, 6, 50, 34, 0, 0, Math.PI * 2); c.ellipse(190, 6, 50, 34, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(255,210,150,0.25)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-170, -24); c.lineTo(170, -24); c.stroke();
      c.restore();
      // dial plate + rotating finger wheel
      c.fillStyle = '#e8e0cc'; c.beginPath(); c.arc(DX, DY, DR * 0.58, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#2a2420'; c.font = 'bold 12px ' + NX.TYPE; c.textAlign = 'center'; c.fillText('HOLLINS GAP', DX, DY - 6); c.fillText(S.flags.job_offer && call.digits === '307' ? 'CALDER CITY' : '1959', DX, DY + 12);
      c.save(); c.translate(DX, DY); c.rotate(sc.spin);
      c.fillStyle = 'rgba(20,18,18,0.92)'; c.beginPath(); c.arc(0, 0, DR, 0, Math.PI * 2); c.arc(0, 0, DR * 0.6, 0, Math.PI * 2, true); c.fill();
      for (let i = 0; i < 10; i++) {
        const d = String((i + 1) % 10), a = holeAng(d), hx = Math.cos(a) * DR * 0.8, hy = Math.sin(a) * DR * 0.8;
        c.fillStyle = '#efe6d4'; c.beginPath(); c.arc(hx, hy, 21, 0, Math.PI * 2); c.fill();
        c.save(); c.translate(hx, hy); c.rotate(-sc.spin); c.fillStyle = '#1a1410'; c.font = 'bold 20px ' + NX.TYPE; c.textBaseline = 'middle'; c.fillText(d, 0, 1); c.restore();
      }
      c.restore();
      // finger stop
      c.fillStyle = '#c9a24a'; const fs = holeAng('0') - 0.42; c.beginPath(); c.arc(DX + Math.cos(fs) * DR * 0.98, DY + Math.sin(fs) * DR * 0.98, 7, 0, Math.PI * 2); c.fill();
      // the hand, hovering over the selected hole
      if (sc.phase === 'dial') {
        const d = String((sc.sel + 1) % 10), a = holeAng(d) + sc.spin, hx = DX + Math.cos(a) * DR * 0.8, hy = DY + Math.sin(a) * DR * 0.8;
        const want = d === sc.digits[sc.k];
        gfx.glow(c, hx, hy, 46, want ? '#ffd27a' : '#c8b8a0', want ? 0.55 + 0.2 * Math.sin(t * 6) : 0.25);
        c.strokeStyle = want ? 'rgba(255,214,140,0.95)' : 'rgba(255,214,140,0.45)'; c.lineWidth = 3; c.beginPath(); c.arc(hx, hy, 25, 0, Math.PI * 2); c.stroke();
        c.fillStyle = '#d6ae8e'; c.beginPath(); c.ellipse(hx + 30, hy + 40, 16, 24, -0.6, 0, Math.PI * 2); c.fill();
        c.fillRect(hx + 4, hy + 2, 10, 30);
      }
    }
    function drawReel(c) {
      const n = sc.reel.length, per = 2.6;
      c.textAlign = 'center';
      c.fillStyle = 'rgba(242,220,176,0.55)'; c.font = '15px ' + NX.SERIF; c.fillText('WHAT THE BOARD REMEMBERS', W / 2, 140);
      // a row of lamps, one per memory
      const sp = Math.min(70, 900 / Math.max(1, n)), x0 = W / 2 - (n - 1) * sp / 2;
      for (let i = 0; i < n; i++) {
        const on = i < sc.reelK || (i === sc.reelK && sc.reelT % per > 0.2);
        gfx.lampDot(c, x0 + i * sp, 220, 9, on ? '#ffb347' : '#3a2a1a', on ? 0.95 : 0.4);
      }
      const k = Math.min(n - 1, Math.floor(sc.reelT / per)), lt = sc.reelT - k * per, a = Math.min(1, lt * 2, Math.max(0, (per + 0.4 - lt) * 2));
      if (k >= 0 && k < n) { c.globalAlpha = a; c.fillStyle = '#f2e6cc'; c.font = 'italic 26px ' + NX.SERIF; c.textAlign = 'center'; gfx.textBlock(c, sc.reel[k], W / 2, 340, 800, 36); c.globalAlpha = 1; }
    }
    function drawAfter(c) {
      c.textAlign = 'left';
      c.fillStyle = 'rgba(242,220,176,0.55)'; c.font = '15px ' + NX.SERIF; c.textAlign = 'center'; c.fillText('AFTERWARD', W / 2, 140);
      sc.after.forEach((line, i) => {
        const a = NX.clamp((sc.afterT - i * 3.2) * 1.2, 0, 1);
        c.globalAlpha = a; c.fillStyle = '#f2e6cc'; c.font = 'italic 21px ' + NX.SERIF; c.textAlign = 'left';
        gfx.textBlock(c, line, W / 2 - 420, 200 + i * 86, 840, 28);
      });
      c.globalAlpha = 1;
    }
    function drawCredits(c) {
      const a = Math.min(1, sc.credT * 0.6), found = NX.endingsFound(), ids = ['tickets', 'distance', 'stay', 'dialtone', 'silence'];
      c.globalAlpha = a; c.textAlign = 'center';
      c.fillStyle = '#f6e2b8'; c.font = 'italic 60px ' + NX.SERIF; c.fillText('Night Exchange', W / 2, 220);
      c.fillStyle = 'rgba(242,220,176,0.8)'; c.font = '20px ' + NX.SERIF; c.fillText('Ending: ' + NX.ENDINGS[id] + '   ·   ' + Object.keys(found).length + ' of 5 found', W / 2, 270);
      ids.forEach((e, i) => { const on = found[e]; c.fillStyle = on ? '#ffcf87' : 'rgba(200,180,150,0.35)'; c.font = (on ? 'italic ' : '') + '18px ' + NX.SERIF; c.fillText(on ? NX.ENDINGS[e] : '· · ·', W / 2 - 360 + i * 180, 330); gfx.lampDot(c, W / 2 - 360 + i * 180, 360, 7, on ? '#ffb347' : '#3a2a1a', on ? 0.9 : 0.4); });
      const hint = !found.tickets ? 'Some endings need the truth told early, and a sister who trusts you.' : !found.stay ? 'Some endings need you to ask for what you want.' : !found.silence ? 'Some endings are what happens when you never pick up.' : !found.dialtone ? 'Some endings are what happens when you hold on too long.' : 'Thank you for keeping the line open.';
      c.fillStyle = 'rgba(232,211,168,0.65)'; c.font = 'italic 17px ' + NX.SERIF; c.fillText(hint, W / 2, 430);
      c.fillStyle = 'rgba(232,211,168,0.5)'; c.font = '14px ' + NX.SERIF; c.fillText('A one-button game. Written, drawn and scored in code. No samples, no fonts, no network.', W / 2, 520);
      c.fillText('Played for ' + Math.round(S.playMs / 60000) + ' minutes.', W / 2, 546);
      if (sc.credT > 2) { c.fillStyle = 'rgba(240,225,190,0.75)'; c.font = 'italic 16px ' + NX.SERIF; c.fillText('hold Space to return to the title', W / 2, H - 40); }
      c.globalAlpha = 1;
    }
    return sc;
  };
})(window);
