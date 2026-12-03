// Night Six — "Ice". New: the storm kills lines one by one. A dead line can't be rung — find another way.
// Dell is driving home over the pass. Who you befriended decides who sees her headlights.
(function (G) {
  const NX = G.NX, T = NX.TALKS, A = NX.Audio;

  T.c6_dell1 = {
    name: 'c6dell', start: 'a', nodes: {
      a: { who: 'opal', say: ['Hazel — Opal. I\'ve got your sister on a pay phone at Harlan\'s Crossing, foot of the pass. Patching her through. The wire\'s icing, so be quick.'], next: 'b' },
      b: { who: 'dell', lag: 1.6, say: ['Haze? I\'m at Harlan\'s. The diner. I promised I\'d be home tonight and I am going to be home tonight.', S => S.flags.message_frank ? 'I told him. That you read them. He cried, Hazel. Right there in his kitchen.' : 'Dad says hello. He says a lot of things. I\'ll tell you at breakfast.'],
        opts: [
          { t: 'Stay there. Get a room. Please, Dell — for me.', fx: S => S.stats.bond >= 4 || S.flags.confessed ? { flag: 'dell_stays', bond: 0.5, log: 'Begged Dell to wait out the storm at Harlan\'s Crossing. She listened.' } : { flag: 'dell_drives', bond: -0.5 }, next: 'stay' },
          { t: 'Watch for Mr. Pruitt\'s lamp at the switchback. He keeps it lit.', if: S => S.flags.pruitt_lamp, fx: { flag: ['dell_drives', 'dell_lamp'], log: 'Told Dell to watch for Pruitt\'s lamp over the switchback.' }, next: 'lamp' },
          { t: 'Then drive slow. Low gear on the switchback.', fx: { flag: 'dell_drives' }, next: 'slow' },
          { t: 'Fine. Do what you want. You always do.', fx: { flag: 'dell_drives', bond: -1.5 }, next: 'fine' },
        ], silence: { next: 'slow', fx: { flag: 'dell_drives' } }, wait: 13 },
      stay: { who: 'dell', lag: 1.4, go: S => S.flags.dell_stays ? null : 'nostay', say: ['(a long, staticky sigh) …Okay. For you. I\'ll sleep in a booth if I have to. Rosie\'s cousin runs this place.'], end: true },
      nostay: { who: 'dell', say: ['I can\'t, Haze. I gave my word. In this family we break enough of those.', 'Leave the light on.'], end: true },
      lamp: { who: 'dell', lag: 1.2, say: ['Pruitt\'s lamp. Okay. I\'ll look for the lamp.', 'Leave the line open for me.'], end: true },
      slow: { who: 'dell', lag: 1.2, say: ['Low gear. Yes, Mother.', 'See you by midnight.'], end: true },
      fine: { who: 'dell', lag: 1.2, say: ['…I will.'], end: true },
    },
  };

  T.c6_pruitt = {
    name: 'c6pruitt', start: 'a', nodes: {
      a: { who: 'pruitt', say: ['CENTRAL. It\'s Pruitt. Headlights just went off the switchback below my place.', 'Little car. They\'re still burning — pointing up at the sky through the trees. Nobody\'s getting out.'],
        listen: [['pruitt', '(behind him, a lantern being lit, a coat coming off a hook) I\'ve got chains in the barn. I\'m sixty-eight years old.']], listenFx: { pruitt: 1, flag: 'heard_pruitt_chains' },
        opts: [
          { t: 'Ring Pike\'s. Sam has the wrecker. [Route]', if: S => S.flags.sam_owes || S.flags.ruth_sam || S.flags.sam_warned || S.flags.sam_drove_dell, fx: { flag: 'sent_sam' }, next: 'sam' },
          { t: 'The Sheriff. [Route]', fx: { flag: 'sent_sheriff' }, next: 'sheriff' },
          { t: 'Can you get down to her, Mr. Pruitt? Take your lantern.', if: S => S.stats.pruitt >= 4 || S.flags.heard_pruitt_chains, fx: { flag: ['pruitt_went', 'dell_found'], pruitt: 1, log: 'Mr. Pruitt went down the switchback with a lantern and a chain for Dell.' }, next: 'went' },
        ], silence: { next: 'sheriff' }, wait: 11, hold: false },
      sam: { who: 'pruitt', say: ['Pike\'s. Good. Ring \'em.'], end: { route: 'pike', spec: { who: 'pruitt', req: '', connectWho: 'sam', connectLine: 'Sam Pike. …The switchback? I\'m already in my boots. Tell her to stay in the car, Hazel.', fx: { flag: ['dell_found', 'dell_rescued_sam'], town: 0.5, log: 'Sam Pike pulled Dell\'s car off the switchback with the wrecker.' }, misroute: null, accept: ['sheriff'] } } },
      sheriff: { who: 'pruitt', say: ['Sheriff, then. Hurry, girl.'], end: { route: 'sheriff', spec: { who: 'pruitt', connectWho: 'sheriff', connectLine: 'Dunmore. Switchback, below Pruitt\'s. I\'ll take the county truck. Thirty minutes in this, Hazel.', fx: { flag: ['dell_found', 'dell_rescued_sheriff'], log: 'The Sheriff went up the switchback for Dell. It took him most of an hour.' }, accept: ['pike'] } } },
      went: { who: 'pruitt', say: ['I\'m going. Martha would\'ve had my hide if I didn\'t.', 'Keep the line open, Central. I\'ll ring from the house when I\'ve got her.'], end: true },
    },
  };

  T.c6_found = {
    name: 'c6found', start: 'a', nodes: {
      a: { who: 'dell', say: S => [S.flags.pruitt_went ? 'Hazel? It\'s me. I\'m at Mr. Pruitt\'s. He carried a lantern down a cliff for me. In his slippers.' : S.flags.dell_rescued_sam ? 'Hazel? It\'s me. I\'m at Pike\'s. Sam pulled the car up with a chain. He keeps saying he owed you one.' : S.flags.dell_rescued_sheriff ? 'Hazel? It\'s me. The Sheriff brought me down to Pike\'s — they\'ve got the stove going. I was in that car a long time.' : 'Haze… I walked. I saw a light and I walked toward it. I\'m at Mr. Pruitt\'s. I can\'t feel my hands.', 'I think my arm\'s broken. I don\'t care. I\'m so cold I don\'t care.'],
        listen: [['dell', '(her teeth are chattering against the mouthpiece) When the car went over, all I could think was: Hazel\'s on the board. Hazel will hear.']], listenFx: { bond: 1.5, flag: 'heard_hazel_will_hear' },
        opts: [
          { t: 'I heard. I always hear you.', fx: { bond: 1.5, log: 'Dell went off the switchback in the ice storm and lived.' }, next: 'heard' },
          { t: 'You should have stayed at Harlan\'s!', fx: { bond: -1 }, next: 'scold' },
          { t: 'Stay on the line. I\'m getting you a doctor.', fx: { bond: 0.5 }, next: 'doc' },
        ], silence: { next: 'doc' }, wait: 12 },
      heard: { who: 'dell', say: ['(She starts crying, and then laughing at herself for crying.) Of course you did.'], next: 'doc' },
      scold: { who: 'dell', say: ['I know. I KNOW. Yell at me tomorrow. Please just get somebody.'], next: 'doc' },
      doc: { who: 'dell', say: ['My arm, Haze. Can you get somebody for my arm?'], end: { route: 'doc', spec: { who: 'dell', accept: ['church'], req: '', connectLine: '', onConnect: (S, sh, c) => {
        if (c.dest.id === 'church') { NX.applyFx(S, { flag: 'nurse_dell', town: 0.3, log: 'Nurse Whitlock set Dell\'s arm by lamplight.' }); c.connectWho = 'nurse'; c.connectLine = 'Whitlock. A broken arm? I\'ll need the Sheriff\'s chains on my tires — I\'m coming.'; }
        else if (S.flags.doc_drinks || S.flags.gossip_doc) { NX.applyFx(S, { flag: 'doc_drunk_dell', bond: -0.5 }); c.connectLine = '(slurring) Splint it with a… shingle. I\'ll come when the road\'s… when it\'s…'; }
        else { NX.applyFx(S, { flag: 'doc_set_dell' }); c.connectLine = 'Abernathy. A break? Keep it still, keep her warm. I\'m on my way.'; }
      }, onMiss: { flag: 'no_doc_dell', bond: -0.5 } } } },
    },
  };

  T.c6_frank = {
    name: 'c6frank', start: 'a', nodes: {
      a: { who: 'opal', say: ['Calder toll. Mr. Calloway asked me to try you, Hazel. The pass wires are still up — barely.'], next: 'b' },
      b: { who: 'frank', lag: 2, say: ['Hazel. It\'s your father. Dellie\'s asleep in a booth at Harlan\'s, Ellie\'s keeping an eye. She called me. She told me you asked her to stay.', 'She said, "Hazel asked." Like that settled it. Like that\'s the law in your house.'],
        listen: [['frank', '(quietly) You\'re the one holding that family up, aren\'t you. Since you were sixteen.']], listenFx: { frank: 1, flag: 'heard_frank_holding' },
        opts: [
          { t: 'Thank you for calling, Dad.', fx: { frank: 1.5, flag: 'said_dad_6' }, next: 'dad' },
          { t: 'She\'s safe. That\'s all I need to know.', fx: { frank: 0.5 }, next: 'safe' },
        ], silence: { next: 'safe' }, wait: 13, hold: false },
      dad: { who: 'frank', lag: 1.8, say: ['(the wire hums a long time) …You called me Dad.', 'Goodnight, Hazelnut. Keep warm.'], end: true },
      safe: { who: 'frank', lag: 1.8, say: ['That\'s fair. Goodnight, Hazel.'], end: true },
    },
  };

  const driving = S => S.flags.dell_drives && !S.flags.dell_stays;
  const beat = { t: 0 };

  NX.CH[6] = {
    title: 'Ice', date: 'Friday, January 9, 1959', month: 'JANUARY 1959', monthStart: 4, monthDays: 31, day: 9,
    epigraph: 'Freezing rain since noon. Every wire in the valley wears a sleeve of ice, and the poles are groaning. Dell is somewhere on the pass.',
    twist: 'New: lines die in the storm. A dead line cannot be rung — when someone needs Doc or the Sheriff and the wire is down, think of who else can help.',
    recap: 'Dell drove to Calder City to see Dad. She promised to be home on the ninth. Tonight is the ninth.',
    weather: { kind: 'storm', storm: true, snow: 0.35, rain: 0.5, wind: 0.85, frost: true, lights: 0.4 }, seed: 9,
    score: NX.SCORES[6],
    lines: ['calloway', 'pruitt', 'doc', 'lindqvist', 'church', 'pike', 'hale', 'sheriff', 'depot', 'mill', 'toll'],
    cords: 5, autoClear: true, listen: true,
    start: '22:00', end: '05:00', seconds: 340,
    onStart: sh => { sh.think('Ice on the wires since noon. Dell left Calder at four. Two hours over the pass, on a good night.'); },
    mech: {
      update(sh, dt) {
        const S = NX.S;
        if (S.flags.dell_missing && !S.flags.dell_found) { beat.t -= dt; if (beat.t <= 0) { beat.t = 1.05; A.heartbeat(0.28); } }
      },
    },
    events: [
      { at: '22:06', id: 'c6_dell1', talk: 'c6_dell1', from: 'toll', patience: 36, onMiss: { flag: ['dell_drives', 'dell1_6_missed'], bond: -1 }, missLine: 'The toll lamp. Opal, trying to reach me. I wasn\'t fast enough.' },
      { at: '22:20', ambient: 2 },
      { at: '22:34', id: 'c6_kill1', dead: 'hale', think: 'A crack like a rifle up on the Ridge. The Hale line is gone.' },
      { at: '22:40', id: 'c6_birth', call: { from: 'mill', who: 'man', to: 'doc', accept: ['church'], req: 'Doc! Doc Abernathy — it\'s Erik Ostrom at the mill office, my wife\'s time has come and the road is glass!', patience: 18, urgent: true,
        onConnect: (S, sh, c) => {
          if (c.dest.id === 'church') { NX.applyFx(S, { flag: 'nurse_birth', town: 0.5 }); c.connectLine = 'Whitlock. Boil water, Erik, and stop shouting. Babies come in ice storms all the time.'; }
          else if (S.flags.doc_drinks || S.flags.gossip_doc) { NX.applyFx(S, { flag: 'doc_drunk_birth', town: -0.5 }); c.connectLine = '(a long pause, glass clinking) Ostrom? Is it… is it time already?'; }
          else c.connectLine = 'On my way, Erik. Keep her warm.';
        },
        onMiss: { flag: 'birth_missed', town: -1 }, missLine: 'The mill lamp went dark. Erik Ostrom will deliver his own baby tonight.' },
        fn: (S, sh) => { if (S.flags.doc_drinks || S.flags.gossip_doc) sh.think('The Doc will have had a bottle by now. Nurse Whitlock is at St. Luke\'s.'); } },
      { at: '23:00', ambient: 2 },
      { at: '23:12', id: 'c6_kill2', dead: 'mill', think: 'The mill line. Sparks blue as gas flame in the window.' },
      { at: '23:20', id: 'c6_freight', call: { from: 'depot', to: 'sheriff', req: 'Sheriff. The 11:40\'s stuck in the cut — trees on the line. Forty passengers and no heat.', patience: 18, urgent: true, script: [['depot', 'Forty people, Walt. Kids.'], ['sheriff', 'I\'ll get the church to open the hall. Can you walk them?'], ['depot', 'Half a mile in this. We\'ll walk.']], wary: 0.4, fx: { town: 0.3 } } },
      { at: '23:40', ambient: 2 },
      { at: '00:00', id: 'c6_kill3', dead: 'doc', think: 'Doc\'s line just died. If anyone needs a doctor tonight, it will have to be Nurse Whitlock at St. Luke\'s.' },
      { at: '00:10', id: 'c6_late', if: driving, fn: S => NX.applyFx(S, { flag: 'dell_missing' }), think: 'Ten past midnight. Dell should be home. The Calloway lamp is dark and I can\'t ring out. I can only wait for someone to ring in.' },
      { at: '00:20', id: 'c6_lind', call: { from: 'lindqvist', who: 'anna', to: 'doc', accept: ['church'], req: 'The Doc, please — Erik\'s Karin is having her baby and she is asking for me, and Lars has fallen on the ice—', patience: 18,
        onConnect: (S, sh, c) => { if (c.dest.id === 'church') { NX.applyFx(S, { town: 0.3 }); c.connectLine = 'Whitlock. Lars can wait for daylight unless he\'s bleeding. Is he bleeding?'; } },
        misroute: {}, onMiss: { town: -0.5 } } },
      { at: '00:35', id: 'c6_pruitt', if: S => driving(S) && (S.stats.pruitt >= 3 || S.flags.pruitt_lamp || S.flags.pruitt_promise), talk: 'c6_pruitt', from: 'pruitt', patience: 30, urgent: true, onMiss: { flag: 'pruitt_unanswered6' }, missLine: 'Pruitt\'s lamp. It burned and burned and I couldn\'t get to it.' },
      { at: '01:05', id: 'c6_frank', if: S => S.flags.dell_stays, talk: 'c6_frank', from: 'toll', patience: 34 },
      { at: '01:15', ambient: 2 },
      { at: '01:40', id: 'c6_kill4', dead: 'sheriff', think: 'The Sheriff\'s line. Down.' },
      { at: '02:00', id: 'c6_walk', if: S => driving(S) && !S.flags.dell_found, fn: S => NX.applyFx(S, { flag: ['dell_found', 'dell_walked_ice', 'dell_hurt'], bond: 0.5, log: 'Nobody saw Dell go off the road. She walked a mile through the ice to the only lit window.' }) },
      { at: '02:10', id: 'c6_found', if: driving, talk: 'c6_found', from: S => S.flags.dell_rescued_sam ? 'pike' : S.flags.dell_rescued_sheriff ? 'pike' : 'pruitt', patience: 40, onMiss: { bond: -2, flag: 'found_unanswered' }, missLine: 'I let it ring. I let her ring. I don\'t know why I did that.' },
      { at: '02:40', ambient: 1 },
      { at: '03:10', id: 'c6_kill5', dead: 'pike', think: 'Pike\'s Garage is dark now too. The valley is going out one window at a time.' },
      { at: '03:30', ambient: 1 },
      { at: '04:00', id: 'c6_kill6', dead: 'toll', think: 'The toll line. Calder City is gone. Just us, and the ice.' },
      { at: '04:40', think: 'The rain has stopped. Everything shines. Everything is broken.' },
    ],
    note: (S, R) => {
      let s = 'The storm took six lines. You kept ' + R.connected + ' calls going through it. ';
      if (S.flags.nurse_birth || S.flags.nurse_dell) s += 'Nurse Whitlock has told everyone who will listen that the night girl has better sense than the doctor. ';
      if (S.flags.dell_rescued_sam) s += 'The Pike boy is a hero, I hear. ';
      if (S.flags.pruitt_went) s += 'Walter Pruitt, sixty-eight, down the switchback in his slippers. He will dine out on it until Easter. ';
      if (S.flags.dell_walked_ice) s += 'I am so sorry about your sister\'s hands, dear. ';
      return s + '  — E. Odell';
    },
    journal: S => S.flags.dell_stays ? 'Jan 9. I asked her to stay, and she stayed. I never knew I could do that.' : S.flags.dell_walked_ice ? 'Jan 9. Nobody saw. She walked toward a light. I keep thinking: what if nobody had left one on.' : 'Jan 9. Somebody saw. Somebody I talked to at three in the morning for no reason at all.',
    vignette: S => S.flags.dell_stays ? ({
      scene: 'kitchen', time: 'day', caption: 'January 10. The noon bus from Harlan\'s Crossing.', score: NX.SCORES[6],
      people: [{ who: 'dell', x: 560, y: 650, pose: 'sit', s: 1.5, facing: 1, armF: [1.25, 0.35] }, S2 => ({ who: 'hazel', x: NX.gap(840) + 20, y: 650, pose: 'sit', s: 1.55, facing: -1, armF: [1.25, 0.35] })],
      talk: { name: 'v6', start: 'a', nodes: Object.assign({
        a: { say: [['thought', 'She came home on the noon bus with her suitcase and the Plymouth on a tow chain behind a Harlan\'s Crossing wrecker. Not a scratch on her.']], next: 'b' },
        b: { who: 'dell', say: ['You asked me to stay, so I stayed. You\'ve never asked me for anything, Haze. Not once in my whole life.', 'It was kind of nice.'], next: 'dad' },
      }, V6_COMMON) },
    }) : ({
      scene: 'farm', time: 'dawn', caption: 'Dawn. The Pruitt farmhouse.', score: NX.SCORES[6],
      people: [
        { who: 'dell', x: 400, y: 650, pose: 'wrap', s: 1.5, facing: 1 },
        { who: 'pruitt', x: 1010, y: 650, pose: 'stand', s: 1.55, facing: -1, armF: [-0.6, -0.4], holding: '#e8e0d0' },
        S2 => ({ who: 'hazel', x: NX.gap(600) + 10, y: 650, pose: 'stand', s: 1.6, facing: -1, armF: [-0.4, -0.3] }),
      ],
      talk: { name: 'v6', start: 'a', nodes: Object.assign({
        a: { say: [['thought', 'I walked up the hill at dawn, over ice that rang like glass. Mr. Pruitt\'s kitchen smelled of coffee and wet wool. Dell was by the stove in Martha\'s quilt, her arm splinted to a cutting board.']], next: 'p' },
        p: { who: 'pruitt', say: ['Central.', '(He holds out a cup of coffee. His hands are shaking. He pretends they aren\'t.)', 'Six-fifteen, if you were wondering.'],
          opts: [{ t: 'Thank you, Mr. Pruitt. For the lamp.', fx: { pruitt: 1, flag: 'thanked_pruitt' }, next: 'p2' }, { t: '[Take the coffee.]', next: 'b' }], silence: { next: 'b' }, wait: 10 },
        p2: { who: 'pruitt', say: ['Martha\'s lamp. I only ever kept it lit because you kept answering. Funny how that goes.'], next: 'b' },
        b: { who: 'dell', say: S2 => S2.flags.dell_walked_ice ? ['My fingers are going to be fine. Nurse Whitlock says. Probably.', 'Don\'t look at me like that.'] : ['You look worse than me. Sit down.'], next: 'dad' },
      }, V6_COMMON) },
    }),
  };
  const V6_COMMON = {
    dad: { who: 'dell', say: ['Haze. Dad keeps your school picture in his wallet. Third grade, no front teeth.', 'He wants to see you. He said he hasn\'t got many winters left, and he said it like a joke, and it wasn\'t.'],
      listen: [['dell', '(she picks at the quilt) And I\'m going in March either way. The audition. I need you to know that before you answer.']], listenFx: { bond: 0.5, flag: 'heard_going_anyway' },
      opts: [
        { t: 'Then I\'ll talk to him. On the wire. That\'s where I\'m brave.', fx: { frank: 1, flag: 'frank_call_ok', bond: 1 }, next: 'ok' },
        { t: 'I don\'t know if I can.', fx: { flag: 'frank_maybe' }, next: 'maybe' },
        { t: 'No. He doesn\'t get my forgiveness by being sick.', fx: { frank: -1, flag: 'frank_refused6', bond: -0.5 }, next: 'no' },
      ], silence: { next: 'maybe' }, wait: 14 },
    ok: { who: 'dell', say: ['(She smiles with her whole face, the way she did before the tin.) I\'ll tell him to call on a quiet night.'], end: true },
    maybe: { who: 'dell', say: ['That\'s okay. I didn\'t either. Then I did.'], end: true },
    no: { who: 'dell', say: ['It\'s not forgiveness he\'s asking for. It\'s just your voice.'], end: true },
  };
})(typeof window !== 'undefined' ? window : global);
