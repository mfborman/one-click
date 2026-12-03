// Night Eight — "Cutover". New: the crews cut the valley over to dial in sections; each line falls off the
// board on schedule. Everyone wants to say goodbye before their plate drops. You can't reach them all.
(function (G) {
  const NX = G.NX, T = NX.TALKS;

  T.c8_voss = {
    pause: true, hold: false, start: 'a', nodes: {
      a: { who: 'voss', say: S => ['Miss Calloway. The crews start on the Hale road at half past ten and work toward town. Each line will drop off your board as they cut it to dial.', S.flags.job_offer ? 'Mrs. Reyes in Calder asks me daily whether you\'ve decided. I tell her the operator will tell us at six o\'clock on Sunday, like a train.' : S.flags.job_shaky ? 'Regarding the Calder position. With the complaints about listening, I\'m afraid I can\'t recommend you. I\'m sorry.' : 'The Calder position remains open, if you ever want it.', 'People will want to call and say goodbye to you. You can\'t possibly take them all. I thought you should know that before it starts hurting.'],
        opts: [{ t: 'Thank you, Mr. Voss.', next: 'b' }, { t: 'You could have cut them over in daylight.', next: 'day' }], silence: { next: 'b' }, wait: 10 },
      day: { who: 'voss', say: ['Daylight is when they need their telephones. Nights are when they need you. Goodnight, Miss Calloway.'], next: 'out' },
      b: { who: 'voss', say: ['Goodnight, Miss Calloway.'], next: 'out' },
      out: { fn: (S, h) => { h.shift.visitor = null; }, end: true },
    },
  };

  // goodbye talk factory
  const bye = (key, who, lines, opts, extra) => Object.assign({ name: 'bye_' + key, start: 'a', nodes: {
    a: { who, say: lines, opts: opts.map(o => Object.assign({ next: 'z' }, o)), silence: { next: 'z' }, wait: 10 },
    z: { who, say: extra || [], fx: { flag: 'bye_' + key, town: 0.4 }, end: true },
  } });

  T.c8_hale = { name: 'bye_hale', start: 'a', nodes: {
    a: { who: 'amos', say: S => S.flags.ruth_married || S.flags.ruth_escape_plan ? ['Central. Amos Hale. They\'re cutting me over in ten minutes, and then I won\'t need you.', 'My girl\'s in Calder. She writes. I haven\'t written back.', 'If she ever calls the Gap — does the dial know to put her through to me? Even if I shout?'] : ['Central. Amos Hale. Cutting me over in ten minutes. Just wanted to say — you never once put a Pike through to my house. Thank you for that.'],
      opts: [
        { t: 'Write back to her, Mr. Hale. Tonight.', if: S => S.flags.ruth_married || S.flags.ruth_escape_plan, fx: { flag: 'amos_writes', town: 0.5, log: 'Told Amos Hale to write back to his daughter. He said he would.' }, next: 'z' },
        { t: 'The dial puts everybody through, Mr. Hale.', next: 'z' },
        { t: 'Goodnight, Mr. Hale.', next: 'z' },
      ], silence: { next: 'z' }, wait: 10 },
    z: { who: 'amos', say: ['…Goodnight, Central.'], fx: { flag: 'bye_hale', town: 0.3 }, end: true },
  } };
  T.c8_lind = bye('lind', 'anna', S => [S.flags.nurse_baby || S.flags.doc_baby ? 'Central, it is Anna. Little Britta is asleep. She has never been sick since December. You know why.' : 'Central, it is Anna Lindqvist. I wanted only to say: thank you for every night.', 'Who will I call now, when I am frightened at two in the morning? A dial?'],
    [{ t: 'Call Nurse Whitlock. Her number\'s 2-1-4. Write it on the wall.', fx: { town: 0.3 } }, { t: 'You\'ll be all right, Anna.' }], ['God bless you, Hazel. Goodbye.']);
  T.c8_pike = bye('pike', 'man', S => [S.flags.ruth_married || S.flags.ruth_escape_plan ? 'Central? Earl Pike, Sam\'s father. My boy says you\'re the reason I have a daughter-in-law. I don\'t know whether to thank you or sue you.' : 'Central, Earl Pike. Just — goodbye. Thirty years you girls have rung that garage.', 'Garage\'s getting a dial today. Feels like losing a tooth.'],
    [{ t: 'Thank me, Mr. Pike.' }, { t: 'Goodbye, Mr. Pike.' }], ['Ha! Goodbye, girl.']);
  T.c8_church = bye('church', 'nurse', S => ['Hazel, it\'s Edith Whitlock. I\'m at the parsonage — I wanted to say it before the wire goes.', S.flags.nurse_baby || S.flags.nurse_birth || S.flags.nurse_dell ? 'This winter you sent me three people the doctor couldn\'t have helped. I\'ve told the bishop you should get a medal. He laughed. I didn\'t.' : 'You\'ve been a steady voice in the dark. Not everyone gets one.'],
    [{ t: 'You were the one who drove through the ice, Edith.' }, { t: 'Goodbye, Nurse Whitlock.' }], ['Goodbye, dear. Sleep in the daytime for once.']);
  T.c8_rosie = bye('rosie', 'rosie', ['Hon! Rosie. They\'re cutting the diner over at one-thirty, middle of the Owl Special.', 'Listen — pie, every morning, on the house, the rest of your life. I wrote it on the wall by the register. It\'s legal now.'],
    [{ t: 'Mince. Every morning.', fx: { town: 0.3 } }, { t: 'Rosie, I might not be here.' }], ['Then I\'ll mail it. Bye, hon.']);
  T.c8_doc = { name: 'bye_doc', start: 'a', nodes: {
    a: { who: 'doc', say: S => S.flags.doc_sober ? ['Central. Harold Abernathy. Thirty-eight days. The Reverend drives like a bootlegger, but I go every Thursday.', 'I know it was you who sent Anna to Edith Whitlock. In the fog. Don\'t deny it.'] : ['Central. Abernathy. I\'m — (a breath) I\'m sober tonight. Thought you should hear me sober once before they take the wire.'],
      opts: [{ t: 'I\'m proud of you, Doc.', fx: { flag: 'doc_proud' }, next: 'z' }, { t: 'Margaret would be too.', next: 'z' }], silence: { next: 'z' }, wait: 10 },
    z: { who: 'doc', say: ['Goodnight, Hazel.'], fx: { flag: 'bye_doc', town: 0.4 }, end: true },
  } };
  T.c8_pruitt = { name: 'bye_pruitt', start: 'a', nodes: {
    a: { who: 'pruitt', say: S => S.stats.pruitt >= 4 ? ['Central.', 'What time is it?'] : ['Central. Pruitt. They\'re cutting me over. What time is it?'],
      opts: [
        { t: S => NX.clockStr() + ', Mr. Pruitt.', fx: { pruitt: 1 }, next: 'b' },
        { t: 'Time for me to say thank you, Mr. Pruitt.', if: S => S.stats.pruitt >= 4, fx: { pruitt: 1.5 }, next: 'b' },
      ], silence: { next: 'b' }, wait: 11 },
    b: { who: 'pruitt', say: S => ['…It doesn\'t matter anymore, does it. What time it is. I know it\'s silly.', 'I just liked asking. Martha used to tell me the time. Then you did.', S.stats.pruitt >= 5 ? 'My boy\'s coming at Easter. Four-ten train. I\'ll know what time it is that day without asking anybody.' : 'Well. Goodnight.'],
      fx: { flag: 'bye_pruitt', town: 0.4, log: 'Mr. Pruitt asked me the time one last time.' },
      opts: [{ t: 'It was never silly.', fx: { pruitt: 1 }, next: 'c' }, { t: 'Goodnight, Walter.', fx: { pruitt: 1, flag: 'called_walter' }, next: 'c' }], silence: { next: 'c' }, wait: 11 },
    c: { who: 'pruitt', say: S => [S.flags.called_walter ? '(He laughs, surprised.) Walter. Nobody\'s called me Walter since \'51.' : 'Obliged, Central. Obliged.'], end: true },
  } };
  T.c8_sheriff = bye('sheriff', 'sheriff', S => ['Dunmore. Hazel, I\'ve been sheriff nineteen years and every bad night in this valley, your voice was the first one I heard.', S.flags.dell_rescued_sheriff ? 'Glad I got up that switchback in time. Glad you rang me first.' : 'County\'s going to dial. I\'m going to miss being told where to go by somebody who actually knew.'],
    [{ t: 'Goodnight, Sheriff.' }, { t: 'Be careful out there, Walt.' }], ['Goodnight, Central. Over and out. (He always says that. He has never owned a radio.)']);
  T.c8_benny = {
    name: 'c8benny', start: 'a', nodes: {
      a: { who: 'benny', say: ['Hazel! Benny Shaw, the Night Owl. Your sister\'s coming on at a quarter to two. Farewell show — she\'s leaving us for the big city, you know that.', 'She says it\'s a new verse. She says it\'s for you. Radio up, operator.'],
        opts: [{ t: 'I\'ll be listening, Benny.', fx: { flag: 'told_benny8' }, next: 'b' }, { t: 'The board\'s falling apart around me, Benny.', next: 'c' }], silence: { next: 'b' }, wait: 9 },
      b: { who: 'benny', say: ['Thirteen-forty on your dial, sweetheart. Last time I get to say that to the Gap.'], end: true },
      c: { who: 'benny', say: ['Then let it. Some things only happen once.'], end: true },
    },
  };

  const goodbye = (at, id, talk, from, cut) => [
    { at, id, talk, from, patience: 26, onMiss: { flag: 'nobye_' + from, town: -0.3 }, missLine: 'The ' + (NX.LINES && NX.LINES[from] ? NX.LINES[from].label : from.toUpperCase()) + ' lamp burned out unanswered. Goodbyes don\'t ring twice.' },
    { at: cut, id: 'cut_' + from, gone: from },
  ];

  NX.CH[8] = {
    title: 'Cutover', date: 'Friday, February 27, 1959', month: 'FEBRUARY 1959', monthStart: 0, monthDays: 28, day: 27,
    epigraph: 'The crews work through the night, road by road. When they cut a line to dial, its brass plate drops off the board, and somebody in the valley never needs Central again.',
    twist: 'New: lines fall off the board on schedule. Everyone wants to say goodbye before their plate drops — and the calls overlap. Choose who you reach.',
    recap: 'Dell has a one-way ticket on the 6:10 to Calder City. Mr. Voss has offered Hazel a seat on the Calder toll board.',
    weather: { kind: 'clear', snow: 0.15, frost: true, wind: 0.2, lights: 0.8 }, seed: 27,
    score: NX.SCORES[8],
    lines: ['calloway', 'hale', 'lindqvist', 'pike', 'church', 'rosie', 'doc', 'pruitt', 'sheriff', 'depot', 'wmrc', 'toll'],
    cords: 4, autoClear: true, listen: true,
    start: '22:00', end: '05:00', seconds: 320,
    events: [].concat(
      [{ at: '22:00', id: 'c8_voss', scene: 'c8_voss', visitor: { who: 'voss', x: 1150, facing: -1, lean: -0.05 } }],
      goodbye('22:20', 'c8_hale', 'c8_hale', 'hale', '22:50'),
      goodbye('22:44', 'c8_lind', 'c8_lind', 'lindqvist', '23:20'),
      [{ at: '22:56', ambient: 1 }],
      goodbye('23:08', 'c8_pike', 'c8_pike', 'pike', '23:40'),
      goodbye('23:30', 'c8_church', 'c8_church', 'church', '00:20'),
      [{ at: '23:52', id: 'c8_benny', talk: 'c8_benny', from: 'wmrc', patience: 22 }],
      goodbye('00:02', 'c8_rosie', 'c8_rosie', 'rosie', '00:50'),
      [{ at: '00:36', id: 'c8_radio', radio: { lines: NX.SONG2, notes: NX.SONG_NOTES, until: '01:50',
        onListen: S => NX.applyFx(S, { flag: 'heard_some_song2' }),
        onHeard: S => NX.applyFx(S, { bond: 2, flag: 'heard_song2', log: 'Heard Dell\'s farewell song on WMRC: "She\'s at the board. She always is."' }),
        onMiss: (S, sh, k) => NX.applyFx(S, k > 0 ? { flag: 'heard_some_song2' } : { flag: 'missed_song2', log: 'Missed Dell\'s farewell broadcast. The board was falling apart.' }) },
        think: 'WMRC. Dell\'s farewell. HOLD on the radio.', fn: (S, sh) => sh.hint('radio', 'Dell is on the radio. HOLD on the radio to listen — the board will wait.') }],
      goodbye('00:52', 'c8_doc', 'c8_doc', 'doc', '01:40'),
      goodbye('01:14', 'c8_pruitt', 'c8_pruitt', 'pruitt', '02:10'),
      [{ at: '01:30', ambient: 1 }],
      goodbye('01:52', 'c8_sheriff', 'c8_sheriff', 'sheriff', '02:50'),
      [{ at: '02:20', id: 'c8_depot', call: { from: 'depot', to: 'calloway', req: 'The Calloway house, Central. Just confirming a ticket.', patience: 22, wary: 0.6, script: [['depot', 'Miss Calloway? Confirming: one passenger, the 6:10, Monday the second.'], ['dell', 'One. Yes.'], ['depot', 'You\'re sure? You asked about two, last week.'], ['dell', '…One. For now.']], onHeard: { flag: 'heard_one_ticket' }, heardThought: 'She asked about two.' } }],
      [{ at: '03:00', id: 'cut_depot0', think: 'Half the plates are on the floor. My hand sweeps across holes.' }],
      [{ at: '03:40', ambient: 1 }],
      [{ at: '04:10', id: 'cut_wmrc', gone: 'wmrc', think: 'WMRC is on the dial now. Benny\'s voice will come through a machine.' }],
      [{ at: '04:40', think: 'Calloway. Depot. Toll. Three lamps. One more night.' }]
    ),
    note: (S, R) => {
      const byes = ['hale', 'lind', 'pike', 'church', 'rosie', 'doc', 'pruitt', 'sheriff'].filter(k => S.flags['bye_' + k]).length;
      let s = 'Eight lines cut over. You said goodbye to ' + byes + ' of them. ';
      s += byes >= 6 ? 'The whole valley called this morning to tell me so. ' : byes >= 3 ? 'The ones you missed understand. Most of them. ' : 'Some of them waited a long time for that lamp, dear. ';
      if (S.flags.heard_song2) s += 'And your sister. Lord, your sister.';
      return s + '  — E. Odell';
    },
    journal: S => S.flags.heard_song2 ? 'Feb 27. "She\'s at the board. She always is." Everyone in the valley heard her say it. I heard it with the board coming apart in my hands.' : 'Feb 27. The plates came down one by one. Pruitt\'s at ten past two. I counted.',
    vignette: S => ({
      scene: 'kitchen', time: 'night', caption: 'Saturday night. The last night before the last night.', score: NX.SCORES[8],
      props: (c) => { const g = NX.gfx; c.fillStyle = '#5a3a24'; g.rr(c, 600, 470, 150, 46, 5); c.fill(); c.fillStyle = '#c9a24a'; c.fillRect(668, 470, 14, 6); c.strokeStyle = 'rgba(0,0,0,0.4)'; c.strokeRect(600, 470, 150, 46); },
      people: [
        { who: 'dell', x: 520, y: 650, pose: 'stand', s: 1.55, facing: 1, armF: [-0.9, -0.3] },
        S2 => ({ who: 'hazel', x: NX.gap(860) + 20, y: 650, pose: 'sit', s: 1.55, facing: -1, armF: [1.25, 0.35] }),
      ],
      talk: {
        name: 'v8', start: 'a', nodes: {
          a: { say: [['thought', 'Her suitcase on the kitchen table: Mama\'s, the brown one with the broken clasp, tied with my old belt. Everything she owns fit inside with room left over.']], next: 'b' },
          b: { who: 'dell', say: S2 => [S2.flags.confessed ? 'I\'m taking six of his letters. The rest I\'m leaving in the tin for you. They\'re half yours.' : 'I\'m taking the tin. You never wanted it anyway.', 'Hazel. Tomorrow night is your last night at the board. And at ten past six I\'m on a train.', 'Will you call me? At the depot, before I go? Your very last call?'],
            listen: [['dell', '(Her hands are on the suitcase clasp. Open, shut. Open, shut.) I can\'t be the one to hang up on you. I\'ve never once been able to.']], listenFx: { bond: 0.5, flag: 'heard_cant_hang_up' },
            opts: [
              { t: 'I\'ll be on the line. I promise.', fx: { bond: 1, flag: 'promised_last' }, next: 'p' },
              { t: 'I don\'t know if I can stand it.', fx: { flag: 'afraid_last' }, next: 'f' },
              { t: '[Untie the belt. Fix the clasp properly.]', fx: { bond: 1.5, flag: ['fixed_clasp', 'promised_last'], log: 'Fixed the clasp on Mama\'s suitcase for Dell.' }, next: 'c' },
            ], silence: { next: 'f' }, wait: 15 },
          p: { who: 'dell', say: ['Then I\'ll ring the board from the depot. Five-thirty. Be there.'], end: true },
          f: { who: 'dell', say: ['Me neither. I\'ll call anyway. Five-thirty. Pick up, Haze.'], end: true },
          c: { who: 'dell', say: ['(She watches you work the bent metal straight with a butter knife.)', 'You always fix the thing instead of saying the thing.', '…It\'s okay. I can hear it anyway. Five-thirty. I\'ll ring.'], end: true },
        },
      },
    }),
  };
})(typeof window !== 'undefined' ? window : global);
