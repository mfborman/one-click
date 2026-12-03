// Night Seven — "Thaw". New: a quiet board and the long-distance lag — Frank's words take seconds to cross
// the wire, and some lines are worth hearing all the way to the end.
(function (G) {
  const NX = G.NX, T = NX.TALKS;


  T.c7_voss = {
    pause: true, hold: false, start: 'a', nodes: {
      a: { who: 'voss', say: ['Miss Calloway. Voss, Tri-County. Don\'t get up. Please — I\'ve been on my feet in cold offices since Tuesday.', '(He does not take his gloves off. He looks at the board the way some men look at a church.)', 'Forty-one years Mrs. Odell has run this exchange. You know she wrote me a four-page letter about you?'], go: S => S.stats.waived >= 3 ? 'tix' : 'b' },
      tix: { who: 'voss', say: S => ['I also read the Christmas Eve toll tickets. ' + Math.round(S.stats.waived) + ' marked "no charge" in a hand that isn\'t yours, Miss Calloway. Mrs. Odell\'s. She says she sat the board that night.', 'She did not sit the board that night. We both know that.'],
        opts: [
          { t: 'It was me. Don\'t blame her.', fx: { honest: 2, flag: 'owned_tickets', log: 'Told Mr. Voss the waived tickets were mine, not Mrs. Odell\'s.' }, next: 'owned' },
          { t: '[Say nothing. Let Odell\'s story stand.]', fx: { flag: 'odell_covered' }, next: 'covered' },
        ], silence: { next: 'covered', fx: { flag: 'odell_covered' } }, wait: 13 },
      owned: { who: 'voss', say: ['(He almost smiles.) Good. I don\'t like a lie, even a generous one. The company will dock it from your last pay.', 'It will also note that you told the truth when it cost you.'], fx: { flag: 'voss_respects' }, next: 'b' },
      covered: { who: 'voss', say: ['Hm. Loyalty runs both directions in this building.'], next: 'b' },
      b: { who: 'voss', say: S => [S.stats.caught >= 3 ? 'I\'ll be blunt. There are complaints — people say they hear a click on their lines at night. I hope that\'s the ice.' : 'I\'ll be blunt. Nobody in this valley has a bad word to say about the night girl. I checked. Thoroughly.', 'On March the first the Gap goes to dial. But the toll center in Calder City stays manual for years yet. Long distance needs people.', 'There is a position on the Calder toll board, nights, beside a Mrs. Opal Reyes. It\'s yours if you want it.'],
        opts: [
          { t: 'Calder City. …I\'ll think about it.', fx: S => S.stats.caught >= 3 && !S.flags.voss_respects ? { flag: 'job_shaky' } : { flag: 'job_offer', log: 'Mr. Voss offered me a seat on the Calder City toll board.' }, next: 'think' },
          { t: 'My place is here, Mr. Voss.', fx: { flag: 'job_declined' }, next: 'here' },
          { t: 'Why me?', next: 'why' },
        ], silence: { next: 'think', fx: S => ({ flag: S.stats.caught >= 3 && !S.flags.voss_respects ? 'job_shaky' : 'job_offer' }) }, wait: 14 },
      why: { who: 'voss', say: ['Because the valley tells me you can hear a lie through two miles of copper. And that you mostly choose not to.', 'Think about it. You have until the first.'], fx: S => S.stats.caught >= 3 && !S.flags.voss_respects ? { flag: 'job_shaky' } : { flag: 'job_offer' }, next: 'out' },
      think: { who: 'voss', say: ['Do. Until the first, then.'], next: 'out' },
      here: { who: 'voss', say: ['After March first, "here" will be a gray box on a pole, Miss Calloway. The offer stands until the first.'], fx: { flag: 'job_offer' }, next: 'out' },
      out: { fn: (S, h) => { h.shift.visitor = null; }, end: true },
    },
  };

  T.c7_ruth = {
    name: 'c7ruth', start: 'a', go: null, nodes: {
      a: { go: S => S.flags.gossip_ruth ? 'trap' : 'free' },
      free: { who: 'opal', say: ['Calder toll. Collect call from a Mrs. Samuel Pike for the Hollins Gap night operator. Will you accept?'],
        opts: [{ t: 'Mrs. — yes! Yes, I accept.', next: 'free2' }, { t: 'I accept.', next: 'free2' }], silence: { next: 'free2' }, wait: 10 },
      free2: { who: 'ruth', lag: 1.4, say: ['Hazel? It\'s Ruth. Ruth PIKE. We did it — New Year\'s Eve, the eleven-forty, a justice of the peace with a head cold.', 'Sam\'s at the Ford plant. We have a room with a hot plate and a window that looks at a brick wall and I love it.', 'I wanted to say thank you. Sam says you knew. He says the operator always knows.'],
        opts: [
          { t: 'I didn\'t know a thing, Mrs. Pike.', fx: { town: 0.5, flag: ['ruth_married', 'ruth_thanks'] }, next: 'wink' },
          { t: 'Does your father know you\'re safe?', fx: { flag: ['ruth_married', 'ruth_father'] }, next: 'father' },
        ], silence: { next: 'wink', fx: { flag: 'ruth_married' } }, wait: 12, hold: false },
      wink: { who: 'ruth', lag: 1, say: ['(She laughs.) Of course you didn\'t. Goodnight, Central.'], fx: { log: 'Ruth Hale and Sam Pike ran away and married. She called collect to say thank you.' }, end: true },
      father: { who: 'ruth', lag: 1, say: ['I wrote him. He hasn\'t written back. Would you — if he ever calls Calder, put him through? Even if he\'s shouting.'], fx: { log: 'Ruth asked me to put her father through, if he ever calls. Even shouting.' }, end: true },
      trap: { who: 'ruth', say: ['Central? It\'s Ruth Hale. Please — talk quiet. Pa sleeps by the phone since Myrtle Greer told the whole valley.', 'He found my bag. He nailed the window. Sam\'s been ringing and Pa answers every time.', 'Can you get a message to Sam Pike? Just one?'],
        listen: [['ruth', '(a door creaks somewhere in the farmhouse; she stops breathing until it\'s quiet) Friday. Tell him Friday. The 11:40. I\'ll go out the cellar.']], listenFx: { flag: 'heard_ruth_friday' },
        opts: [
          { t: 'I\'ll put you through to Pike\'s. Quickly.', fx: { flag: 'ruth_sam_call7' }, next: 'route' },
          { t: 'Tell me the message. I\'ll carry it myself.', fx: { flag: 'ruth_message', town: 0.5, log: 'Carried Ruth Hale\'s message to Sam Pike myself, at the end of my shift.' }, next: 'carry' },
          { t: 'I can\'t get involved, Ruth. I\'m sorry.', fx: { flag: 'ruth_refused' }, next: 'refuse' },
        ], silence: { next: 'refuse', fx: { flag: 'ruth_refused' } }, wait: 12 },
      route: { who: 'ruth', say: ['Thank you. Thank you—'], end: { route: 'pike', spec: { who: 'ruth', connectWho: 'sam', connectLine: 'Pike\'s… Ruthie?', script: [['sam', 'Ruthie?'], ['ruth', 'Friday. The 11:40. The cellar.'], ['sam', 'I\'ll be at the depot at eleven. With both tickets this time.']], wary: 1.2, fx: { flag: 'ruth_escape_plan' }, caughtWho: 'amos', caughtLine: '(a second receiver lifts on the Hale line) RUTH. Who are you talking to.', onCaught: { flag: 'amos_caught_ruth7', town: -0.5 } } } },
      carry: { who: 'ruth', say: ['Friday. The 11:40. The cellar door. Tell him I\'ll have my red coat on so he can see me in the dark.'], fx: { flag: 'ruth_escape_plan' }, end: true },
      refuse: { who: 'ruth', say: ['…Okay. Okay. I understand.', '(She hangs up so softly it barely clicks.)'], end: true },
    },
  };

  T.c7_frank = {
    name: 'c7frank', start: 'a', nodes: {
      a: { who: 'opal', say: S => [S.flags.spoke_frank || S.flags.said_dad_6 ? 'Calder toll. Your father again, Hazel. He asked for "the night operator, if she\'s not busy." I told him you\'re never busy on Tuesdays.' : 'Calder toll. Hazel… it\'s a Mr. Frank Calloway, for the night operator. Not for your sister. For you.'],
        opts: [{ t: 'Put him on.', fx: { frank: 0.5 }, next: 'b' }, { t: 'Tell him I\'m busy.', fx: { flag: 'frank_busy7' }, next: 'busy' }], silence: { next: 'b' }, wait: 12, hold: false },
      busy: { who: 'opal', say: ['(a pause) He says that\'s all right. He says he\'ll try again on a quieter night.', 'Hazel, honey — there aren\'t going to be many more nights.'], fx: { frank: -0.5 }, end: true },
      b: { who: 'frank', lag: 2.2, say: ['Hazel. Thank you. I\'ll keep it short, long distance being what it costs.', 'I don\'t want to talk about me. I\'ve done ten years of talking about me to a ceiling.', 'I want to ask you one thing. What do you want? Not for Dellie. Not for the valley. For you.'],
        listen: [['frank', '(The wire hisses for a long time. He waits. He has learned how to wait.)']], listenFx: { frank: 1, flag: 'heard_frank_waits' },
        opts: [
          { t: 'I don\'t know. Nobody\'s ever asked.', fx: { frank: 1, honest: 1, flag: 'hazel_unsure' }, next: 'unsure' },
          { t: 'I want to keep the board. Keep the valley. Keep her.', fx: { flag: 'hazel_keep' }, next: 'keep' },
          { t: 'I want to hear a city. Just once. All those lamps.', fx: { flag: 'hazel_city', frank: 0.5 }, next: 'city' },
          { t: 'I want to know why you left.', fx: { honest: 1 }, next: 'why' },
        ], silence: { next: 'unsure' }, wait: 16, hold: false },
      unsure: { who: 'frank', lag: 2, say: ['(A soft laugh, two hundred miles away.) That\'s the most honest thing anyone\'s said to me since Truman.', 'Find out, Hazelnut. Before somebody else decides it for you.'], next: 'end' },
      keep: { who: 'frank', lag: 2, say: ['Keep her. Yes. Your mother tried that with me. Held on so tight there was nothing left to hold.', 'I\'m not saying she was wrong. I\'m saying it cost her.'], next: 'end' },
      city: { who: 'frank', lag: 2, say: ['They\'re something. From the bridge at night it looks like somebody spilled your switchboard into the river.', 'There\'s a spare room. No strings. It\'s just a room with a radiator that knocks.'], fx: { flag: 'frank_room' }, next: 'end' },
      why: { who: 'frank', lag: 2.4, say: ['Because I was drinking, and I was cruel when I drank, and your mother said leave or stop, and I couldn\'t stop yet.', 'I stopped two years later. By then the letters were coming back unanswered. I thought that was my answer.', 'It wasn\'t your fault, Hazel. None of it. Not even the tin.'], fx: { frank: 1, flag: 'frank_why' }, next: 'end' },
      end: { who: 'frank', lag: 1.6, say: ['That\'s my three minutes. Goodnight, Hazel.'],
        opts: [{ t: 'Goodnight, Dad.', fx: { frank: 1, flag: 'goodnight_dad' }, next: 'bye' }, { t: 'Goodnight.', next: 'bye' }], silence: { next: 'bye' }, wait: 10, hold: false },
      bye: { end: true },
    },
  };

  T.c7_dell = {
    name: 'c7dell', start: 'a', nodes: {
      a: { who: 'dell', say: ['Haze? It\'s raining on the roof like applause. I can\'t sleep with this cast.', 'Tell me something about Mama. Something true. Not the church-lady version.'],
        listen: [['dell', '(She\'s lying on the kitchen floor with the receiver; you can hear the linoleum creak.) I\'m starting to forget her voice. Yours is the closest thing.']], listenFx: { bond: 1, flag: 'heard_forget_voice' },
        opts: [
          { t: 'She sang to the switchboard, when she worked nights before you were born.', fx: { bond: 1.5, flag: 'mama_sang', log: 'Told Dell that Mama used to sing to the switchboard.' }, next: 'sang' },
          { t: 'She was angry, Dell. Most of the time. At him. At everything.', fx: { honest: 1.5, bond: 0.5, flag: 'mama_angry' }, next: 'angry' },
          { t: 'She loved you more than anything.', fx: { bond: 0.5 }, next: 'loved' },
        ], silence: { next: 'quiet' }, wait: 14 },
      sang: { who: 'dell', say: ['She WORKED here? She sang to it? What songs?', '(You hum four notes. Dell goes very quiet on the line. Then she hums them back — and keeps going, into her own song.)'], next: 'end' },
      angry: { who: 'dell', say: ['…Thank you. Everybody makes her a saint. Saints don\'t hide letters. Saints don\'t make their daughters hide letters.'], next: 'end' },
      loved: { who: 'dell', say: ['I know. That\'s the church-lady version, Haze. But I know.'], next: 'end' },
      quiet: { who: 'dell', say: ['It\'s okay. Just stay on a minute. Listen to the rain with me.'], next: 'end' },
      end: { who: 'dell', say: ['Goodnight, Central. (Her joke. She always says it like a question.)'], end: true },
    },
  };

  T.c7_opal = {
    start: 'a', nodes: {
      a: { who: 'opal', say: S => S.flags.job_offer ? ['Hazel! Mr. Voss says there might be a new girl next to me in March. He wouldn\'t say who. I can guess.', 'The stool\'s red leather. It squeaks. I\'ve been saving it.'] : ['Slow night in Calder too. Just me and a crossword and four hundred lamps that won\'t light.', 'You ever wonder what we\'ll do, after? Girls like us, who know everybody\'s voice and nobody\'s face?'],
        opts: [{ t: 'Save the stool, Opal.', if: S => S.flags.job_offer, fx: { flag: 'opal_stool' }, next: 'stool' }, { t: 'Learn their faces, I suppose.', next: 'faces' }], silence: { next: 'faces' }, wait: 11 },
      stool: { who: 'opal', say: ['Saved. Goodnight, wire-sister.'], end: true },
      faces: { who: 'opal', say: ['Lord help us. Goodnight, Hollins Gap.'], end: true },
    },
  };

  NX.CH[7] = {
    title: 'Thaw', date: 'Tuesday, January 20, 1959', month: 'JANUARY 1959', monthStart: 4, monthDays: 31, day: 20,
    epigraph: 'The ice let go all at once. Gutters roar. The linemen have strung new wire, and the valley, exhausted, goes to bed early.',
    twist: 'New: a quiet board, and the long-distance lag — calls from Calder take seconds to arrive. Wait for them. Tonight, the lines worth hearing are worth hearing all the way through.',
    recap: 'Dell came home from the ice. Her audition in Calder City is March the second. The board goes dark on March the first.',
    weather: { kind: 'clear', rain: 0.7, wind: 0.3, lights: 0.7, dawn: 0.4 }, seed: 17,
    score: NX.SCORES[7],
    lines: ['calloway', 'pruitt', 'doc', 'rosie', 'church', 'pike', 'hale', 'sheriff', 'depot', 'toll'],
    cords: 4, autoClear: false, listen: true,
    start: '22:00', end: '05:00', seconds: 300,
    events: [
      { at: '22:00', id: 'c7_voss', scene: 'c7_voss', visitor: { who: 'voss', x: 1150, facing: -1, lean: -0.05 } },
      { at: '22:20', ambient: 2 },
      { at: '22:50', id: 'c7_ruth', talk: 'c7_ruth', from: S => S.flags.gossip_ruth ? 'hale' : 'toll', patience: 30, onMiss: { flag: 'ruth_unanswered' }, missLine: 'A lamp burned out while I sat listening to the rain. Somebody needed me.' },
      { at: '23:20', id: 'c7_doc', call: { from: 'doc', to: 'church', req: 'The parsonage, Central. Reverend Tolliver, not the nurse. Please.', patience: 26, wary: 0.9,
        script: [['doc', 'Reverend. It\'s Harold Abernathy. I\'ve poured it out. All of it. Down the sink.'], ['man', 'Harold. Good. Good man.'], ['doc', 'There\'s a meeting in Calder on Thursdays. Men like me, in a church basement. Will you drive me?'], ['man', 'Every Thursday until you can drive yourself.']],
        onHeard: { flag: 'doc_sober', log: 'Heard Doc Abernathy pour out the bottle and ask for a ride to Calder on Thursdays.' }, heardThought: 'Down the sink. All of it. I hope Margaret heard.', fx: { flag: 'doc_trying' } } },
      { at: '23:45', ambient: 1 },
      { at: '00:10', id: 'c7_frank', talk: 'c7_frank', from: 'toll', patience: 36, if: S => !S.flags.frank_refused6 || S.flags.spoke_frank, onMiss: { flag: 'frank_unanswered7', frank: -1 }, missLine: 'The toll lamp. Dad. I let the lamp go out.' },
      { at: '00:50', ambient: 2 },
      { at: '01:20', id: 'c7_pruitt', call: S => ({ from: 'pruitt', to: 'depot', req: S.stats.pruitt >= 4 ? 'Depot, Central. And — it\'s one-twenty, I know. I looked at my own clock tonight. Thought I\'d save you the trouble.' : 'Depot, please. Easter timetable.', patience: 28, wary: 0.3, script: [['pruitt', 'What\'s the Easter Saturday train from Dayton?'], ['depot', 'Gets in at four-ten.'], ['pruitt', 'Four-ten. My boy\'s on it. My grandson too. I never met him.']], onHeard: { pruitt: 1, flag: 'pruitt_easter' }, heardThought: S.flags.pruitt_called_son ? 'His son. The Christmas call. It took.' : 'Mr. Pruitt\'s son is coming home for Easter.' }) },
      { at: '01:50', id: 'c7_dell', talk: 'c7_dell', from: 'calloway', patience: 40, onMiss: { bond: -1.5, flag: 'dell_unanswered7' }, missLine: 'Our lamp. On a night with nothing else lit, I still missed it.' },
      { at: '02:30', ambient: 2 },
      { at: '03:10', id: 'c7_opal', talk: 'c7_opal', from: 'toll', patience: 30 },
      { at: '03:40', ambient: 1 },
      { at: '04:20', think: 'Forty days of board left. I have started counting them, like Pruitt counts the hours.' },
    ],
    note: (S, R) => {
      let s = 'A quiet night. ' + R.connected + ' connections. ';
      if (S.flags.job_offer) s += 'Mr. Voss came by to see me after. He asked if you would take it. I said you would do whatever you decided to do, and that he should get out of my parlor. ';
      if (S.flags.doc_sober) s += 'The Reverend says the Doc has poured it out. We will see. We will pray. ';
      s += 'An old operator\'s rule, since we are near the end of things: when a call is over, hang up first. Don\'t make them do it. ';
      return s + '  — E. Odell';
    },
    journal: S => S.flags.goodnight_dad ? 'Jan 20. "Goodnight, Dad." Two words. I said them into a wire two hundred miles long and they arrived.' : S.flags.mama_sang ? 'Jan 20. I hummed Mama\'s song for Dell and she sang it back to me, all the way to the end.' : 'Jan 20. The thaw. Everything that was frozen is moving again.',
    vignette: S => ({
      scene: 'porch', time: 'night', rain: true, caption: 'January 21. Rain on the porch roof.', score: NX.SCORES[7],
      people: [
        { who: 'dell', x: 500, y: 600, pose: 'step', s: 1.6, facing: 1, armF: [1.3, -0.5] },
        S2 => ({ who: 'hazel', x: NX.gap(660) + 40, y: 600, pose: 'step', s: 1.65, facing: -1, armF: [1.0, -0.4] }),
      ],
      talk: {
        name: 'v7', start: 'a', nodes: {
          a: { say: [['thought', 'Dell\'s cast was covered in signatures: Sam Pike, Nurse Whitlock, a very shaky W. PRUITT. She made me sign it last, in the only clean spot, over her wrist.']], next: 'b' },
          b: { who: 'dell', say: ['I bought my train ticket today. The 6:10, March second. Ten minutes after they throw the switch on you.', S2 => S2.flags.job_offer ? 'Opal told me about Voss\'s offer. A seat on the Calder board. Hazel. HAZEL.' : 'I keep thinking there should be a second ticket.', 'Come with me.'],
            listen: [['dell', '(She doesn\'t look at you. She looks at the rain.) If you say no, I\'ll still go. I just need to have asked.']], listenFx: { bond: 0.5, flag: 'heard_need_asked' },
            opts: [
              { t: 'Yes. Maybe. I don\'t know how to be anywhere else.', fx: { bond: 1, flag: 'maybe_come' }, next: 'maybe' },
              { t: 'Somebody has to stay with Mama\'s house.', fx: { bond: -0.5, flag: 'hazel_stays_house' }, next: 'house' },
              { t: 'Don\'t go, Dell. Stay. Sing at St. Luke\'s. Stay with me.', fx: { bond: -0.5, flag: 'asked_stay', log: 'Asked Dell to stay in the Gap instead of going to Calder.' }, next: 'stay' },
            ], silence: { next: 'maybe' }, wait: 15 },
          maybe: { who: 'dell', say: ['"Maybe" is the most beautiful word you\'ve ever said to me.'], end: true },
          house: { who: 'dell', say: ['Mama\'s house is a house, Haze. It doesn\'t get lonely. You do.'], end: true },
          stay: { who: 'dell', say: ['(For a long time she just listens to the rain.)', 'Don\'t ask me that. Please. Because I might.'], end: true },
        },
      },
    }),
  };
})(typeof window !== 'undefined' ? window : global);
