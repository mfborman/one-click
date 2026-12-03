// Night Five — "Long Distance". New: the toll board. Calls to Calder go through Opal (wait for the relay);
// every toll call leaves a ticket sliding across the desk — TAP to stamp & charge, or let it pass and it was free.
(function (G) {
  const NX = G.NX, T = NX.TALKS;

  T.c5_opal = {
    start: 'a', nodes: {
      a: { who: 'opal', say: S => [S.flags.met_opal ? 'Hollins Gap, it\'s Calder toll. Opal. Merry Christmas Eve, night owl.' : 'Hollins Gap? Calder City toll board. I\'m Opal. We\'ve never met but I know your voice — you say "number, please" like you mean it.', 'Fair warning: everybody in three states is calling their mother tonight. My board looks like a Christmas tree.', 'Tri-County\'s auditor reads the toll tickets after New Year\'s. Every one. Just so you know.'],
        opts: [
          { t: 'And if a ticket… slid off my desk?', fx: { flag: 'asked_opal_tickets' }, next: 'slid' },
          { t: 'Merry Christmas, Opal.', fx: { flag: 'opal_friend' }, next: 'merry' },
        ], silence: { next: 'merry' }, wait: 10 },
      slid: { who: 'opal', say: ['(she laughs) Then it slid. Desks are slippery on Christmas Eve.', 'Just don\'t let too many slide, hon. Voss counts.'], fx: { flag: 'opal_friend' }, end: true },
      merry: { who: 'opal', say: ['Merry Christmas, Hazel. Holler if the wire gets lonely.'], end: true },
    },
  };

  // Frank calls person-to-person for Dell. Hazel decides what happens on her board.
  T.c5_frank = {
    name: 'c5frank', start: 'a', nodes: {
      a: { who: 'opal', say: ['Hollins Gap, Calder toll. I have a person-to-person call for a Miss Adele Calloway.', 'From a Mr. Frank Calloway.', '(softer, off the record) Hazel… that\'s your name too, isn\'t it?'],
        opts: [
          { t: 'Connecting you. [Ring the Calloway house.]', fx: { bond: 1, flag: 'put_frank_through', log: 'Put Dad\'s Christmas call through to Dell.' }, next: 'through' },
          { t: 'This is her sister. …Put him on, Opal.', fx: { flag: 'spoke_frank', frank: 1, log: 'Spoke to my father for the first time in ten years.' }, next: 'frank' },
          { t: 'Miss Calloway is not available.', fx: { bond: -2, flag: 'blocked_frank', log: 'Told Opal my sister wasn\'t available. On Christmas Eve.' }, next: 'block' },
        ], silence: { next: 'opalwait' }, wait: 14 },
      opalwait: { who: 'opal', say: ['Hazel? He\'s still on. He\'ll wait as long as you need. I think he\'s waited ten years.'],
        opts: [
          { t: 'Connecting you.', fx: { bond: 1, flag: 'put_frank_through' }, next: 'through' },
          { t: 'Put him on.', fx: { flag: 'spoke_frank', frank: 1 }, next: 'frank' },
          { t: 'Not available.', fx: { bond: -2, flag: 'blocked_frank' }, next: 'block' },
        ], silence: { next: 'block', fx: { bond: -2, flag: ['blocked_frank', 'silent_frank'] } }, wait: 10 },
      block: { who: 'opal', say: ['…Miss Calloway is not available, sir.', '(a pause, the wire singing) He says thank you, operator. He says tell her Merry Christmas anyway.'], end: true },
      through: { who: 'opal', say: ['Ringing.'], end: { route: 'calloway', spec: { who: 'frank', connectWho: 'dell', connectLine: '(sleepy, then not at all) Hello? …Dad?', wary: 1.6, dur: 26, script: [['frank', 'Merry Christmas, Dellie.'], ['dell', 'You called. You actually called.'], ['frank', 'Is your sister there? Did she — did either of you ever get my letters?'], ['dell', 'Letters? Dad, what letters?'], ['frank', '…Every month. Ten years. To the house.']], onHeard: { flag: 'heard_frank_letters' }, heardThought: 'Every month. Ten years. To the house. I could recite them.', caughtWho: 'dell', caughtLine: '…Hazel. I know that\'s you.', onCaught: { bond: -1, flag: 'caught_frank_call' } } } },
      frank: { who: 'frank', say: ['Hazel? Is that — Hazelnut?', 'Lord. You sound like your mother. I\'m sorry. I didn\'t— I practiced this for a week and it\'s all gone.'],
        listen: [['frank', '(he is breathing like a man who has climbed stairs) I wasn\'t sure you\'d let it through. Opal said you might not.']], listenFx: { frank: 1 },
        opts: [
          { t: 'You left us.', fx: { honest: 1 }, next: 'left' },
          { t: 'I got your letters, Dad. All of them. I hid them.', if: S => !S.flags.confessed_frank, fx: { honest: 3, frank: 2, flag: ['confessed_frank'], log: 'Told Dad I had his letters. Before I told Dell.' }, next: 'letters' },
          { t: 'Dell\'s asleep. I\'ll ring her.', next: 'ring' },
        ], silence: { next: 'quiet', fx: { frank: 0.5 } }, wait: 14, hold: false },
      left: { who: 'frank', say: ['I did. I was a coward and a drunk and I left. There\'s nothing I can say to fix it.', 'But I\'m not drinking now. Eight years. I wanted you to know that, even if you hang up.'], next: 'ring' },
      letters: { who: 'frank', say: ['(a long silence on the wire) …You did?', 'Then you know I never stopped. That\'s — Hazel, that\'s more than I hoped for. You don\'t have to explain. Your mother asked you to, didn\'t she.'], fx: { flag: 'frank_forgives' }, next: 'ring' },
      quiet: { who: 'frank', say: ['That\'s all right. You don\'t have to say anything. I just wanted to hear you breathing on the line.', 'Merry Christmas, Hazel.'], next: 'ring' },
      ring: { who: 'frank', say: ['Could you ring your sister for me? Please?'],
        opts: [{ t: 'Yes. [Ring the Calloway house.]', fx: { bond: 1, flag: 'put_frank_through' }, next: 'through' }, { t: 'Not tonight.', fx: { bond: -1, flag: 'blocked_frank' }, next: 'nottonight' }],
        silence: { next: 'through', fx: { flag: 'put_frank_through' } }, wait: 10 },
      nottonight: { who: 'frank', say: ['…All right. Thank you for talking to me, Hazelnut.'], end: true },
    },
  };

  // 3 AM: Dell walks into the exchange holding the biscuit tin.
  T.c5_tin = {
    name: 'c5tin', pause: true, hold: false, start: 'a', nodes: {
      a: { say: [['thought', 'Three in the morning. The street door. Snow on her shoulders, no hat, and under her arm — the tin. Mama\'s biscuit tin. The roses on the lid worn white where my thumbs have been.']], go: S => S.flags.confessed ? 'read' : 'found' },
      read: { who: 'dell', say: ['I read them. All of them. I sat on the kitchen floor and read ten years of my father.', S => S.flags.put_frank_through ? 'And then he called. And you put him through. I didn\'t know what to do with my hands.' : S.flags.blocked_frank ? 'He called tonight. Opal told me you said I wasn\'t available.' : 'He tried to call tonight.', 'I\'m not here to fight. I just didn\'t want to be in that house alone with them.'],
        opts: [
          { t: 'Sit with me. The stool by the radiator is warm.', fx: { bond: 2, flag: 'dell_stayed_exchange', log: 'Dell sat with me at the board on Christmas Eve, reading Dad\'s letters.' }, next: 'sit' },
          { t: 'You shouldn\'t be here, Dell. It\'s company property.', fx: { bond: -1.5 }, next: 'go' },
        ], silence: { next: 'sit', fx: { bond: 1 } }, wait: 14 },
      sit: { who: 'dell', say: ['(She pulls the stool close. Opens the tin. Reads one aloud, low, under the lamps.)', '"Dear girls. It snowed in Calder. I thought of Hazel making snow angels on the depot roof and getting a whipping for it."', 'You never told me you were on the depot roof.'], next: 'end' },
      go: { who: 'dell', say: ['Right. Company property.', '(She leaves the tin on the corner of your desk and goes.)'], next: 'end' },
      found: { who: 'dell', say: ['I was looking for Mama\'s Christmas candles.', S => (S.flags.env_took ? 'Ninety-two' : 'Ninety-one') + ' letters, Hazel. With his handwriting. Addressed to us.', 'Some of them are opened. With a knife. Neat. Like you do the electric bill.'],
        listen: [['dell', '(Her hands are shaking so hard the lid rattles.) Tell me Mama did it. Please. Tell me it was Mama.']], listenFx: { bond: 0.5, flag: 'heard_tell_me' },
        opts: [
          { t: 'It was me. I hid them. I\'m so sorry, Dell.', fx: { honest: 3, bond: 0.5, flag: ['confessed', 'confessed_tin'], log: 'Christmas Eve: told Dell the truth about the letters.' }, next: 'conf' },
          { t: 'Mama made me promise. I was sixteen. She was dying.', fx: { honest: 2, flag: ['confessed', 'justified_tin'], log: 'Christmas Eve: told Dell about Mama\'s promise.' }, next: 'just' },
          { t: 'I\'ve never seen that tin in my life.', fx: { honest: -4, bond: -3, flag: 'denied_tin', log: 'Christmas Eve: looked at the tin and lied to my sister\'s face.' }, next: 'deny' },
        ], silence: { next: 'silent', fx: { flag: 'silent_tin', bond: -1 } }, wait: 15 },
      conf: { who: 'dell', say: ['Why?', S => S.flags.knows_sick ? 'He\'s sick, Hazel. We could have had ten years.' : 'We could have had ten years of him. Even just on paper.', 'I\'m not going to forgive you tonight. I don\'t know when.', '…But you said it. You didn\'t make me drag it out of you.'], fx: { bond: 1 }, next: 'end' },
      just: { who: 'dell', say: ['Mama.', '(She laughs, a terrible little laugh.) Of course. Mama said he never wrote, and you made it true for her.', 'You were sixteen. I know. I KNOW. I\'m still so angry I can\'t see.'], next: 'end' },
      deny: { who: 'dell', say: ['(She looks at you for a long time.)', 'The tin was under your bed, Hazel. Under YOUR bed.', 'Merry Christmas.'], next: 'end' },
      silent: { who: 'dell', say: ['Say something. Say ANYTHING.', '(The board buzzes. You don\'t.)', 'That\'s what I thought.'], next: 'end' },
      end: { fn: (S, h) => { h.shift.visitor = null; }, end: true },
    },
  };

  const ticket = (line1, line2, amount, onWaive, dur) => ({ line1, line2, amount, onWaive, dur });
  const tollCall = (o) => Object.assign({ to: 'toll', relay: 2.6, patience: 22, wary: 0.6 }, o);

  NX.CH[5] = {
    title: 'Long Distance', date: 'Wednesday, December 24, 1958', month: 'DECEMBER 1958', monthStart: 1, monthDays: 31, day: 24,
    epigraph: 'On Christmas Eve the whole valley calls somebody far away. Every long-distance minute is a ticket, and every ticket has a price.',
    twist: 'New: the toll board. Calder City calls wait on Opal\'s relay. Each leaves a toll ticket sliding across your desk — TAP it to stamp and charge. Let it slide past, and the call was free.',
    recap: 'Dad is calling on Christmas Eve, person-to-person for Dell. The tin is still under Hazel\'s bed.',
    weather: { kind: 'clear', snow: 0.5, frost: true, wind: 0.15, lights: 0.9 }, seed: 24,
    score: NX.SCORES[5],
    lines: ['calloway', 'rosie', 'pruitt', 'doc', 'lindqvist', 'church', 'sheriff', 'depot', 'toll'],
    cords: 5, autoClear: true, listen: true,
    start: '22:00', end: '05:00', seconds: 330,
    onStart: sh => sh.think('Christmas Eve. Odell left a tin of shortbread and a note: "Charge every ticket. Voss counts."'),
    events: [
      { at: '22:03', id: 'c5_opal', talk: 'c5_opal', from: 'toll', patience: 30 },
      { at: '22:10', id: 'c5_t1', call: tollCall({ from: 'lindqvist', who: 'anna', req: 'Long distance, please. My mother, in Duluth, Minnesota. I have saved since August.', script: [['anna', 'Mamma? God jul, Mamma!'], ['woman', 'Anna! How is the baby? Is she eating?'], ['anna', 'She is eating, she is fat, she is perfect. I miss you so much it hurts in my teeth.']], wary: 0.4,
        ticket: ticket('HOLLINS GAP → DULUTH', 'LINDQVIST · 11 MIN', '$3.85', { town: 0.6, flag: 'waived_lindqvist', log: 'Let the Lindqvists\' Christmas call to Duluth slide off my desk.' }, 14) }) },
      { at: '22:22', ambient: 2 },
      { at: '22:34', id: 'c5_t2', call: tollCall({ from: 'rosie', req: 'Toll, hon. My brother Lou, Fort Dix, New Jersey. Army.', script: [['rosie', 'Lou! You eating?'], ['man', 'Army food, Rosie.'], ['rosie', 'So no. I\'m sending pie.']], wary: 0.5,
        ticket: ticket('HOLLINS GAP → FT. DIX NJ', 'ROSIE\'S DINER · 8 MIN', '$4.10', { town: 0.2, flag: 'waived_rosie' }, 14) }) },
      { at: '22:48', ambient: 2 },
      { at: '23:00', id: 'c5_t3', if: S => S.stats.pruitt >= 3,
        call: tollCall({ from: 'pruitt', req: 'Long distance. Dayton, Ohio. My son. …I don\'t know what I\'ll say, Central. Ring it anyway.', patience: 26, script: [['pruitt', 'Tom. It\'s your father.'], ['man', '…Dad? Is something wrong?'], ['pruitt', 'No. Nothing. I just— Merry Christmas, son. Your mother would\'ve wanted me to call. I wanted to call.'], ['man', '(a long pause) Merry Christmas, Dad. Call again. Okay? Call again.']], wary: 0.3, fx: { pruitt: 1, flag: 'pruitt_called_son', log: 'Mr. Pruitt called his son in Ohio for the first time in nine years.' },
          ticket: ticket('HOLLINS GAP → DAYTON OH', 'PRUITT · 6 MIN', '$2.40', { town: 0.3, pruitt: 1, flag: 'waived_pruitt' }, 14) }) },
      { at: '23:15', ambient: 2 },
      { at: '23:30', id: 'c5_t4', call: tollCall({ from: 'church', who: 'man', req: 'Long distance to the Bishop\'s residence in Calder, please. Reverend Tolliver.', script: [['man', 'Your Excellency, the roof fund is short again.'], ['man', 'Pray harder, Tolliver.'], ['man', '…Yes, Your Excellency.']], wary: 0.5,
        ticket: ticket('HOLLINS GAP → CALDER CITY', 'ST. LUKE PARSONAGE · 5 MIN', '$1.15', { flag: 'waived_church' }, 13) }) },
      { at: '23:50', ambient: 2 },
      { at: '00:05', id: 'c5_doc', call: tollCall({ from: 'doc', req: 'Toll, Central. Chicago. Margaret\'s sister. I… want to tell her I still set two cups out.', script: [['doc', 'Ruth Ann. It\'s Harold.'], ['woman', 'Harold. You\'ve been drinking.'], ['doc', 'Not tonight. Tonight I\'m only sad.'], ['woman', '…Then stay on a while. Tell me about the snow.']], wary: 0.6, fx: { flag: 'doc_called_chicago' }, onHeard: { flag: 'doc_sad', log: 'Heard Doc Abernathy tell his sister-in-law he still sets out two cups.' },
        ticket: ticket('HOLLINS GAP → CHICAGO ILL', 'DR. ABERNATHY · 14 MIN', '$4.90', { town: 0.2, flag: 'waived_doc' }, 15) }) },
      { at: '00:30', ambient: 2 },
      { at: '01:10', id: 'c5_frank', talk: 'c5_frank', from: 'toll', patience: 40, onMiss: { flag: ['frank_unanswered', 'blocked_frank'], bond: -1 }, missLine: 'The toll lamp went dark. Opal gave up on me. Or he did.' },
      { at: '01:40', ambient: 2 },
      { at: '02:10', id: 'c5_t5', call: tollCall({ from: 'depot', req: 'Long distance to Pittsburgh, Central. The freight crew wants their wives. All six of them, one after the other.', script: [['depot', 'Merry Christmas, Dot. I\'m snowed in at the Gap.'], ['woman', 'Again, Earl?'], ['depot', 'Again. Kiss the kids.']], wary: 0.4,
        ticket: ticket('HOLLINS GAP → PITTSBURGH PA', 'RR DEPOT · 22 MIN', '$7.30', { flag: 'waived_rr', town: 0.1 }, 14) }) },
      { at: '02:30', ambient: 1 },
      { at: '03:00', id: 'c5_tin', scene: 'c5_tin', visitor: { who: 'dell', x: 1150, facing: -1, lean: -0.1 } },
      { at: '03:30', id: 'c5_t6', call: tollCall({ from: 'lindqvist', who: 'anna', req: 'I am sorry, Central — again, Duluth. My father was asleep the first time. He wants to hear the baby.', script: [['anna', 'Pappa, listen. (A baby gurgles into the receiver.)'], ['man', '(an old man, laughing and crying) Ja. Ja. That is a Lindqvist.']], wary: 0.2,
        ticket: ticket('HOLLINS GAP → DULUTH', 'LINDQVIST · 4 MIN', '$1.40', { town: 0.4, flag: 'waived_lindqvist2' }, 13) }) },
      { at: '04:00', ambient: 1 },
      { at: '04:40', think: 'Christmas morning. The church bell will ring at seven, and I\'ll be asleep for it again.' },
    ],
    note: (S, R) => {
      let s = R.connected + ' connections on Christmas Eve. ';
      if (R.waived >= 4) s += 'Hazel — ' + R.waived + ' toll tickets marked no charge. Mr. Voss will read every one. I can\'t protect you from arithmetic. ';
      else if (R.waived > 0) s += R.waived + ' tickets came to me unstamped. I didn\'t see them. Merry Christmas. ';
      else s += 'Every ticket stamped. The company thanks you, I suppose. ';
      if (S.flags.put_frank_through) s += 'I hear there was a call from Calder for your house. I hope it was a good one.';
      return s + '  — E. Odell';
    },
    journal: S => S.flags.confessed_tin || S.flags.justified_tin ? 'Dec 24. I said it out loud. The tin is on the kitchen table now, where everyone can see it.' : S.flags.denied_tin ? 'Dec 24. I lied to her face. I\'d never heard myself lie without a wire between us.' : S.flags.silent_tin ? 'Dec 24. She asked me to say anything. I had a whole valley of words in my ears and not one of my own.' : 'Dec 24. She read them all. She came and sat by the board. We didn\'t talk much. We didn\'t have to.',
    vignette: S => ({
      scene: 'kitchen', time: 'day', caption: 'Christmas morning.',
      score: NX.SCORES[5],
      props: (c) => { // the tin on the table
        const g = NX.gfx; c.fillStyle = '#7a2a22'; g.rr(c, 640, 486, 70, 28, 6); c.fill(); c.fillStyle = '#d8b878'; c.fillRect(640, 494, 70, 3); c.fillStyle = 'rgba(255,230,200,0.5)'; c.beginPath(); c.arc(675, 498, 7, 0, Math.PI * 2); c.fill();
      },
      people: [
        S2 => ({ who: 'dell', x: 560, y: 650, pose: 'sit', s: 1.5, facing: 1, armF: S2.flags.denied_tin ? [0.35, 0.25] : [1.25, 0.35] }),
        S2 => ({ who: 'hazel', x: NX.gap(840) + 20, y: 650, pose: 'sit', s: 1.55, facing: -1, armF: [1.25, 0.35] }),
      ],
      talk: {
        name: 'v5', start: 'a', nodes: {
          a: { say: [['thought', 'Christmas morning. Neither of us went to bed. The tin sat on the table between the coffee cups like a third sister.']], go: S2 => S2.flags.denied_tin ? 'cold' : 'warm' },
          cold: { who: 'dell', say: ['I\'m going to Calder after New Year\'s. To see him. I\'m going to read him his own letters, since nobody in this house would.', 'I\'ll take the Plymouth. I\'ll be back on the ninth.'], fx: { flag: 'dell_visit_plan' },
            opts: [
              { t: 'Dell — wait. They were under my bed because I put them there.', fx: { honest: 4, flag: ['confessed', 'confessed_late'], bond: 1, log: 'Christmas morning: finally admitted the letters were mine to hide.' }, next: 'late' },
              { t: 'Drive careful. The pass ices up.', next: 'careful' },
            ], silence: { next: 'careful' }, wait: 14 },
          late: { who: 'dell', say: ['(She closes her eyes.) Thank you. That\'s the first true thing you\'ve said since yesterday.', 'I\'m still going.'], next: 'careful' },
          careful: { who: 'dell', say: ['I know about the pass, Hazel. Everybody knows about the pass.'], end: true },
          warm: { who: 'dell', say: ['Pick one. Any one. Read it to me.'],
            opts: [
              { t: '[Read the one from the Christmas after he left.]', fx: { bond: 1, frank: 0.5, flag: 'read_1949', log: 'Read Dad\'s 1949 Christmas letter aloud to Dell.' }, next: 'l49' },
              { t: '[Read the newest one.]', fx: { bond: 0.5, frank: 0.5, flag: 'read_newest' }, next: 'lnew' },
              { t: 'I can\'t. You read.', fx: { bond: 0.5 }, next: 'dread' },
            ], silence: { next: 'dread' }, wait: 14 },
          l49: { who: 'hazel', say: ['"Dear Hazel and Adele. I am in a rooming house in Calder with a radiator that knocks like it wants to come in. I am not drinking. I am not drinking. I am writing it twice so it\'s true twice."'], next: 'plan' },
          lnew: { who: 'hazel', say: ['"Dear girls. The doctor says my heart is tired. I told him it has reasons. If either of you ever wants to hear my voice, the number is Harmon 4-4420. I\'ll pick up. I always pick up."'], fx: { flag: 'knows_sick' }, next: 'plan' },
          dread: { who: 'dell', say: ['(She reads one silently. Then another. Halfway through the third she reaches over and takes your hand without looking up.)'], fx: { bond: 0.5 }, next: 'plan' },
          plan: { who: 'dell', say: ['I\'m going to drive to Calder after New Year\'s. To see him. Back on the ninth.', 'Come with me?'],
            opts: [
              { t: 'I can\'t leave the board. But go. Tell him… tell him I read them.', fx: { bond: 1, frank: 1, flag: ['dell_visit_plan', 'message_frank'] }, next: 'msg' },
              { t: 'Not yet. I\'m not ready.', fx: { flag: 'dell_visit_plan' }, next: 'notyet' },
              { t: 'Don\'t go. Not in January. The pass is murder.', fx: { bond: -0.5, flag: ['dell_visit_plan', 'warned_pass'] }, next: 'pass' },
            ], silence: { next: 'notyet', fx: { flag: 'dell_visit_plan' } }, wait: 14 },
          msg: { who: 'dell', say: ['I will. Word for word.'], end: true },
          notyet: { who: 'dell', say: ['Okay. "Not yet" isn\'t "no." I\'ll take it.'], end: true },
          pass: { who: 'dell', say: ['I\'ll drive slow. I\'ll stop at Pruitt\'s if it\'s bad. I\'m not eight anymore, Haze.'], end: true },
        },
      },
    }),
  };
})(typeof window !== 'undefined' ? window : global);
