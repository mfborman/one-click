// Night Three — "Saturday Rush". New: four cord pairs and red lamps to clear; hold the radio to hear Dell sing.
(function (G) {
  const NX = G.NX, T = NX.TALKS;

  T.c3_benny = {
    start: 'a', nodes: {
      a: { who: 'benny', say: ['Central! Benny Shaw, WMRC, the Night Owl himself.', 'Your kid sister\'s on in fifteen minutes, live from the Grange. Turn that radio up, sweetheart — she\'s going to knock this valley flat.'],
        opts: [
          { t: 'I\'ll be listening, Benny.', fx: { flag: 'told_benny' }, next: 'b' },
          { t: 'It\'s Saturday, Benny. Every lamp in the valley is lit.', next: 'c' },
        ], silence: { next: 'b' }, wait: 9 },
      b: { who: 'benny', say: ['Atta girl. Dial\'s at thirteen-forty.'], end: true },
      c: { who: 'benny', say: ['Then she\'ll sing loud enough to cover \'em.'], end: true },
    },
  };

  T.c3_pruitt = {
    start: 'a', nodes: {
      a: { who: 'pruitt', say: S => S.stats.pruitt >= 2 ? ['Central. Saturday. I can hear the Grange band clear up here when the wind\'s right.', 'Time, when you\'ve a second.'] : ['Time, Central.'], next: 'b' },
      b: {
        opts: [
          { t: S => NX.clockStr() + '. Dance music\'s good for the soul, Mr. Pruitt.', fx: { pruitt: 1.5 }, next: 'dance' },
          { t: S => NX.clockStr() + '.', fx: { pruitt: 0.5 }, next: 'ok' },
        ], silence: { next: 'ok', fx: { pruitt: -1 } }, wait: 8,
      },
      dance: { who: 'pruitt', say: ['Martha and I won a waltz at the Grange in \'22. She led. Don\'t tell anybody.'], fx: { flag: 'pruitt_waltz' }, end: true },
      ok: { who: 'pruitt', say: ['Obliged.'], end: true },
    },
  };

  const AMOS_SCRIPT = [['amos', 'Walt. My girl\'s at the Grange with the Pike boy. Go get her.'], ['sheriff', 'Amos, it\'s a dance. Half the county\'s there.'], ['amos', 'GO GET HER, Walt. Or I go myself, with the shotgun.'], ['sheriff', '…I\'m going. Leave the gun on the wall.']];

  T.c3_dell = {
    name: 'c3dell', start: 'a', nodes: {
      a: {
        who: 'dell', say: ['Hazel! It\'s me, I\'m at the Grange — did you hear me?! Did you hear it?'],
        opts: [
          { t: 'Every word. "Leave the line open for me."', if: S => S.flags.heard_song, fx: { bond: 1.5, honest: 1 }, next: 'heard' },
          { t: 'I heard some of it. The board was wild.', if: S => S.flags.heard_some_song, fx: { bond: 0.5, honest: 1 }, next: 'some' },
          { t: 'You were wonderful.', if: S => !S.flags.heard_song, fx: { honest: -1, flag: 'lied_song' }, next: 'lie' },
          { t: 'I couldn\'t, Dell. It\'s Saturday. I\'m sorry.', if: S => !S.flags.heard_song && !S.flags.heard_some_song, fx: { honest: 1, bond: -1 }, next: 'missed' },
        ], silence: { next: 'missed', fx: { bond: -1 } }, wait: 10,
      },
      heard: { who: 'dell', say: ['You heard it. You actually— Hazel, that line\'s about you. The lantern. You know that, right?'], fx: { flag: 'song_is_hazel' }, next: 'trouble' },
      some: { who: 'dell', say: ['Some of it. Well. Some is more than none.'], next: 'trouble' },
      lie: { who: 'dell', say: ['Yeah? Which part did you like?', '…Never mind. Doesn\'t matter.'], next: 'trouble' },
      missed: { who: 'dell', say: ['…Right. Saturday.'], next: 'trouble' },
      trouble: {
        who: 'dell', say: ['Listen, the band\'s car left without me. Carl Voight offered me a ride home.', 'He\'s had a lot. He keeps holding my elbow. I said no twice.', 'Could you call somebody? Or just… stay on the line with me a minute?'],
        opts: [
          { t: 'I\'ll ring the Sheriff to drive you home.', if: S => !S.flags.ruth_caught, fx: { bond: 1, flag: 'sheriff_drove_dell' }, next: 'sheriff' },
          { t: 'Is Sam Pike still there? Ask Sam.', if: S => !S.flags.ruth_caught, fx: { bond: 1, flag: 'sam_drove_dell', log: 'Sam Pike drove Dell home from the dance.' }, next: 'sam' },
          { t: 'Stay right there. Talk to me till Rosie closes up.', fx: { bond: 2, flag: 'stayed_with_dell', log: 'Stayed on the line with Dell while the board burned.' }, next: 'stay' },
          { t: 'I can\'t, Dell — the board. Go inside and wait.', fx: { bond: -2, flag: 'dell_alone' }, next: 'alone' },
        ], silence: { next: 'alone', fx: { bond: -2, flag: 'dell_alone' } }, wait: 11,
      },
      sheriff: { who: 'dell', say: ['The Sheriff? Oh Lord, Carl will die. …Thank you.'], end: { route: 'sheriff', spec: { who: 'dell', connectLine: 'Dunmore. I\'ll come get her, Hazel. Five minutes.' } } },
      sam: { who: 'dell', say: ['Sam! SAM— he\'s coming. He\'s got his truck. Thank you, Haze.', 'He says to tell you he owes you one. Whatever that means.'], fx: { flag: 'sam_owes' }, end: true },
      stay: {
        who: 'dell', say: ['…Okay.', 'Rosie\'s stacking chairs. She\'s waving at me. She says hi.', 'Hazel? Can I tell you something while we wait?'],
        listen: [['dell', 'When I sing, I pretend you\'re listening. Every time. Even in church.'], ['dell', 'Isn\'t that stupid. You\'re always listening. Just never to me.']],
        listenFx: { bond: 1.5, flag: 'dell_pretends' },
        opts: [{ t: 'Tell me.', next: 'stay2' }, { t: 'You\'re safe now. That\'s what matters.', next: 'stay2' }],
        silence: { next: 'stay2' }, wait: 12, hold: false,
      },
      stay2: { who: 'dell', say: ['Rosie\'s driving me. Go — I can hear your lamps buzzing from here.'], end: true },
      alone: { who: 'dell', say: ['…Fine. Fine, I\'ll manage.', '(The line goes dead.)'], fx: { flag: 'dell_walked' }, end: true },
    },
  };

  NX.CH[3] = {
    title: 'Saturday Rush', date: 'Saturday, December 6, 1958', month: 'DECEMBER 1958', monthStart: 1, monthDays: 31, day: 6,
    epigraph: 'Saturday is dance night at the Grange. Everyone in the valley needs a ride, a doctor, or a word with someone they shouldn\'t.',
    twist: 'New: only four cord pairs. Red lamp = the call is over — tap to pull the cord.',
    recap: 'Hazel can listen in now — and every line has someone who might hear the click. Dell sings on the radio tonight.',
    weather: { kind: 'clear', frost: true, wind: 0.25 }, seed: 6,
    score: NX.SCORES[3],
    lines: ['rosie', 'calloway', 'pruitt', 'doc', 'grange', 'hale', 'pike', 'sheriff', 'depot', 'wmrc'],
    cords: 4, autoClear: false, listen: true,
    start: '22:00', end: '05:00', seconds: 330,
    onStart: sh => { sh.hint('clear', 'Tonight: four cords. A red lamp means a call ended — TAP it to pull the cord free.'); },
    events: [
      { at: '22:04', call: { from: 'grange', to: 'rosie', req: 'Rosie\'s. Tell \'em we need forty more doughnuts at the Grange!', patience: 24 } },
      { at: '22:10', id: 'c3_benny', talk: 'c3_benny', from: 'wmrc', patience: 22 },
      { at: '22:20', call: { from: 'pike', to: 'grange', req: 'The Grange hall, Central.', patience: 18, wary: 0.7, script: [['sam', 'Is Ruth there yet?'], ['man', 'Just walked in. Wearing blue.'], ['sam', 'Tell her I\'m on my way. Tell her blue\'s my favorite.']] } },
      { at: '22:28', id: 'c3_radio', radio: { lines: NX.SONG1, notes: NX.SONG_NOTES, until: '23:30',
        onListen: S => NX.applyFx(S, { flag: 'heard_some_song' }),
        onHeard: S => NX.applyFx(S, { bond: 2, flag: 'heard_song', log: 'Heard every word of Dell\'s song on the radio.' }),
        onMiss: (S, sh, k) => NX.applyFx(S, k > 0 ? { flag: 'heard_some_song' } : { flag: 'missed_song', log: 'Missed Dell\'s song. Saturday.' }) },
        think: 'WMRC. The Jamboree. Dell\'s on after the fiddlers.', fn: (S, sh) => sh.hint('radio', 'Dell is on the radio. HOLD on the radio to listen — the board will wait.') },
      { at: '22:30', ambient: 3 },
      { at: '22:36', call: { from: 'depot', to: 'sheriff', req: 'Sheriff. Two fellows fighting on the platform.', patience: 16, urgent: true } },
      { at: '22:42', call: { from: 'rosie', to: 'grange', req: 'Grange, please. Where are my doughnut trays?', patience: 18 } },
      { at: '22:50', id: 'c3_pruitt', talk: 'c3_pruitt', from: 'pruitt', patience: 24, onMiss: { pruitt: -1 }, missLine: 'Mr. Pruitt hung up. Saturday nights he gets the board\'s leftovers.' },
      { at: '23:00', ambient: 3 },
      { at: '23:15', call: { from: 'doc', to: 'grange', req: 'Grange. Somebody there sprained an ankle, they say.', patience: 18 } },
      { at: '23:25', id: 'c3_amos', call: { from: 'hale', to: 'sheriff', who: 'amos', req: 'Get me the Sheriff. NOW, Central.', patience: 18, wary: 0.6, dur: 20, script: AMOS_SCRIPT,
        fx: { flag: 'ruth_caught', log: 'Put Amos Hale through to the Sheriff. They went for Ruth.' },
        onMiss: { flag: 'amos_stalled', town: -0.5, log: 'Stalled Amos Hale until he gave up.' }, missLine: 'Amos Hale slammed his receiver down. Ruth gets one more dance.',
        misroute: {
          pike: { ends: true, dur: 9, fx: { flag: ['sam_warned', 'amos_misrouted'], town: -1, log: 'Put Amos Hale through to Pike\'s Garage. On purpose.' }, script: [['sam', '(a mechanic, not at the dance) Pike\'s Garage.'], ['amos', 'PIKE?! Where is my daughter?!'], ['sam', '…Sir, I— I\'ll bring her home myself. Right now.']], lines: null },
          grange: { ends: true, dur: 8, fx: { flag: ['ruth_warned', 'amos_misrouted'], town: -0.5 }, script: [['man', 'Grange hall!'], ['amos', 'Put my daughter on. Ruth Hale.'], ['man', 'Ruthie! Your pa!']] },
        } } },
      { at: '23:40', ambient: 2 },
      { at: '00:05', id: 'c3_dell', talk: 'c3_dell', from: 'grange', patience: 40, onMiss: { bond: -3, flag: ['dell_alone', 'dell_unanswered3'] }, missLine: 'The Grange lamp went dark. I don\'t know who it was. I think I do.' },
      { at: '00:20', ambient: 3 },
      { at: '01:00', if: S => S.flags.ruth_caught, call: { from: 'sheriff', to: 'hale', req: 'Hale farm.', patience: 18, script: [['sheriff', 'She\'s home, Amos. Crying her eyes out.'], ['amos', 'Good. She\'ll get over it. Pikes are poison.'], ['sheriff', 'Amos, I found an envelope of money in her coat. Train fare.'], ['amos', '…Bring it to me.']], wary: 0.6, onHeard: { flag: 'money_found' } } },
      { at: '01:30', ambient: 2 },
      { at: '02:30', ambient: 2 },
      { at: '03:40', ambient: 1 },
      { at: '04:30', think: 'Ten cords, four pairs, one pair of hands. The Grange lights go out one by one.' },
    ],
    note: (S, R) => {
      let s = R.connected + ' connections on a Saturday. ' + (R.missed > 4 ? 'Too many abandoned, Hazel — Saturdays need a quick hand.' : 'A fine Saturday.');
      if (S.flags.amos_misrouted) s += ' Amos Hale is telling the whole valley the night girl crossed his line on purpose.';
      else if (S.flags.amos_stalled) s += ' Amos Hale says he couldn\'t get through. I told him Saturdays are Saturdays.';
      if (S.flags.heard_song) s += ' Your sister sang beautifully, by the way. I had it on in the kitchen.';
      return s + '  — E. Odell';
    },
    journal: S => S.flags.heard_song ? 'Dec 6. I heard her sing. All of it. I let four lamps burn to do it, and I\'d do it again.' : 'Dec 6. Dell sang on the radio tonight. Everyone in the valley heard her but me.',
    vignette: S => ({
      scene: 'porch', time: 'gray', caption: 'Sunday afternoon. The porch steps.',
      people: [
        { who: 'dell', x: 520, y: 600, pose: 'step', s: 1.6, facing: 1, armF: [1.2, -0.6] },
        S2 => ({ who: 'hazel', x: NX.gap(680) + 40, y: 600, pose: 'step', s: 1.65, facing: -1, armF: [1.0, -0.4] }),
      ],
      talk: {
        name: 'v3', start: 'a', nodes: {
          a: { say: [['thought', 'Sunday. Cold enough to see our breath. She brought out two cups of coffee and sat a step lower than me, the way she did when she was eight.']],
            next: 'b' },
          b: { who: 'dell', say: S2 => S2.flags.dell_walked ? ['I walked home last night. Two miles. Carl followed in his truck for one of them.', 'I\'m fine. Don\'t.'] : S2.flags.stayed_with_dell ? ['Thanks for staying on the line. Rosie says you were the only voice in the Grange that wasn\'t drunk.'] : ['Rosie says the Grange made forty dollars for the church roof.'],
            next: 'c' },
          c: { who: 'dell', say: ['Do you ever think about him? Dad?'],
            opts: [
              { t: 'Every day.', fx: { honest: 1, bond: 0.5 }, next: 'every' },
              { t: 'No. He made his choice.', fx: { honest: -1 }, next: 'no' },
              { t: 'Why are you asking?', next: 'why' },
            ], silence: { next: 'why' }, wait: 12 },
          every: { who: 'dell', say: ['Me too. I was eight. I remember his hands smelled like train oil.', 'Mama said he never wrote. Not once. Did you believe that?'], next: 'wrote' },
          no: { who: 'dell', say: ['That\'s what Mama always said. "He made his choice." Like it was a door that only opened one way.', 'She said he never even wrote. Not once.'], next: 'wrote' },
          why: { who: 'dell', say: ['No reason. Mama said he never wrote us. Not once. Do you think that\'s true?'], next: 'wrote' },
          wrote: {
            listen: [['thought', '(The tin under my bed. Ninety-one envelopes. I can see the stamps with my eyes closed.)']],
            listenFx: { honest: 0 },
            opts: [
              { t: 'He wrote. I… I have his letters, Dell.', fx: { honest: 3, flag: ['confessed_early', 'confessed'], bond: -1, log: 'Told Dell about the letters on the porch.' }, next: 'conf' },
              { t: 'Mama wouldn\'t lie to us.', fx: { honest: -2, flag: 'lied_letters' }, next: 'lie' },
            ], silence: { next: 'quiet', fx: { flag: 'silent_letters' } }, wait: 14 },
          conf: { who: 'dell', say: ['…What?', 'You have them. Here. In this house.', '(She sets her cup down very carefully on the step. Like it might break.)', 'I need to go for a walk. Don\'t follow me. I\'ll— I\'ll ask you about it when I can breathe.'], fx: { flag: 'dell_knows_letters' }, end: true },
          lie: { who: 'dell', say: ['No. I guess she wouldn\'t.'], next: 'tell' },
          quiet: { who: 'dell', say: ['You\'ve got that look. Like you\'re listening to a line nobody else can hear.'], next: 'tell' },
          tell: { go: S2 => (!S2.flags.knows_frank && !S2.flags.ears_dell && S2.stats.bond >= 2) ? 'tell2' : 'end' },
          tell2: { who: 'dell', say: ['Hazel. Those calls to Calder City. It\'s him. It\'s Dad. He wrote to me in October.', 'You never listened in. I know you didn\'t — I listened for your click every time. So I\'m telling you myself.'], fx: { flag: ['dell_told', 'knows_frank'], bond: 1, log: 'Dell told me herself: the calls are to Dad.' },
            opts: [{ t: 'Thank you for telling me.', fx: { bond: 1 }, next: 'end2' }, { t: 'He doesn\'t deserve you.', fx: { bond: -1 }, next: 'end2' }], silence: { next: 'end2' }, wait: 12 },
          end2: { who: 'dell', say: ['He\'s sick, Haze. His heart. He wants to see us. Both of us.'], fx: { flag: 'knows_sick' }, end: true },
          end: { who: 'dell', say: ['Your coffee\'s gone cold. Come inside.'], end: true },
        },
      },
    }),
  };
})(typeof window !== 'undefined' ? window : global);
