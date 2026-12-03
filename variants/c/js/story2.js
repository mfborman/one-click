// Night Two — "The Click". New: HOLD to listen in. Dell's secret long-distance call.
(function (G) {
  const NX = G.NX, T = NX.TALKS;

  const DELL_FRANK = [
    ['opal', 'Calder toll. Go ahead, Hollins Gap.'],
    ['frank', 'Hello? …Dell? Is that you, sweetheart?'],
    ['dell', 'Hi. I didn\'t know if you\'d really be there.'],
    ['frank', 'Every Thursday, I said. How\'s that voice of yours? Still singing?'],
    ['dell', 'Saturday. On the radio. I wish you could hear it.'],
    ['frank', 'Maybe you\'ll sing it for me in person. Before this old heart quits on me.'],
    ['dell', 'Don\'t say that. …Dad.'],
  ];
  const dellCallSpec = (from) => ({
    script: DELL_FRANK, wary: 1.55, dur: 30, who: 'dell',
    onListen: { flag: 'ears_dell', log: 'Opened the key on Dell\'s call.' },
    onHeard: { flag: ['knows_frank', 'heard_dad'], log: 'Listened to Dell\'s call. She called him Dad.' },
    heardThought: 'Dad. She called him Dad. Like it was easy.',
    caughtWho: 'dell', caughtLine: 'Hazel. Get off the line. …Now.', onCaught: { bond: -2, flag: 'caught_dell', town: 0, log: 'Dell heard the click on her call.' },
    caughtThought: 'She knew the sound of my key. Of course she did.',
    fx: { flag: 'dell_connected' },
  });

  T.c2_odell = {
    pause: true, hold: false, start: 'a', nodes: {
      a: { who: 'odell', say: ['Something you should know. Tri-County is sending a man to look over the exchange after New Year\'s. A Mr. Voss.', 'And the rule hasn\'t changed since your first night. An operator never listens. Not to gossip, not to sweethearts. Not to anybody.', 'They can hear it, you know. The click when you open the key. Folks always know.'], next: 'b' },
      b: {
        opts: [
          { t: 'I never listen, Mrs. Odell.', next: 'never' },
          { t: 'Have you ever? Listened?', next: 'once' },
          { t: 'Why is Tri-County sending a man?', next: 'voss' },
        ], silence: { next: 'night' }, wait: 12,
      },
      never: { who: 'odell', say: ['Good girl. Keep it that way. Goodnight.'], next: 'out' },
      once: { who: 'odell', say: ['…Once. Nineteen thirty-one. I heard something I couldn\'t un-hear, and I\'ve carried it ever since.', 'Goodnight, Hazel.'], fx: { flag: 'odell_once' }, next: 'out' },
      voss: { who: 'odell', say: ['Men from the company don\'t come up the valley to say thank you, dear. Goodnight.'], fx: { flag: 'odell_voss' }, next: 'out' },
      night: { who: 'odell', say: ['Goodnight, then.'], next: 'out' },
      out: { fn: (S, h) => { h.shift.visitor = null; h.shift.hint('listenBoard', 'HOLD on a live line to listen in. If the needle hits red, they hear you.'); }, end: true },
    },
  };

  T.c2_pruitt = {
    start: 'a', nodes: {
      a: { who: 'pruitt', say: S => S.flags.pruitt_promise ? ['Central. Right on time, the both of us.'] : ['Evenin\', Central. Time, if you\'ve got it.'], next: 'b' },
      b: {
        opts: [
          { t: S => 'It\'s ' + NX.clockStr() + '. How\'s Bess?', fx: { pruitt: 1.5 }, next: 'bess' },
          { t: S => NX.clockStr() + ', Mr. Pruitt.', fx: { pruitt: 1 }, next: 'ok' },
          { t: 'Not tonight, Mr. Pruitt. The board\'s busy.', fx: { pruitt: -1 }, next: 'busy' },
        ], silence: { next: 'busy', fx: { pruitt: -1 } }, wait: 10,
      },
      bess: { who: 'pruitt', say: ['Bess is old and deaf and sleeps on my feet. We suit each other.', 'Snowing up on the ridge. I can see your window from here, you know. Little yellow square, all night.'], fx: { flag: 'pruitt_window' }, end: true },
      ok: { who: 'pruitt', say: ['Much obliged.'], end: true },
      busy: { who: 'pruitt', say: ['Course. Course it is. Night.'], end: true },
    },
  };

  T.c2_dell = {
    name: 'c2dell', hold: false, start: 'a', nodes: {
      a: { who: 'dell', say: ['Hazel. It\'s me. I\'m at the Grange payphone — don\'t ask why.', 'I need a long-distance call. Calder City, Harmon four, four-four-two-oh.', 'Please just put me through. And please… don\'t listen.'], next: 'b' },
      b: {
        opts: [
          { t: '[Put her through.]', fx: { bond: 1, flag: 'trusted_dell' }, next: 'thanks' },
          { t: 'Who\'s in Calder City, Dell?', next: 'who' },
          { t: 'Is it him? Is it Dad?', if: S => S.flags.env_read || S.flags.knows_frank_writes, next: 'dad' },
          { t: 'No. Go home, Dell. It\'s two in the morning.', fx: { bond: -2, flag: 'refused_dell', log: 'Refused to put Dell\'s call through.' }, next: 'refuse' },
        ], silence: { next: 'hung', fx: { bond: -1, flag: 'dell_hung_up' } }, wait: 12,
      },
      who: {
        who: 'dell', say: ['Hazel. Please. Not tonight.'],
        opts: [
          { t: '[Put her through.]', fx: { bond: 0.5 }, next: 'thanks' },
          { t: 'Not until you tell me.', fx: { bond: -2, flag: 'refused_dell' }, next: 'refuse' },
        ], silence: { next: 'hung', fx: { bond: -1, flag: 'dell_hung_up' } }, wait: 10,
      },
      dad: {
        who: 'dell', say: S => S.flags.env_read ? ['…You read it. Didn\'t you. My letter.'] : ['You know it is. You saw the envelope.'],
        fx: S => S.flags.env_read ? { bond: -1, flag: 'dell_knows_read' } : null,
        opts: [
          { t: 'I did. I\'m sorry. I\'ll put you through.', fx: { honest: 1, flag: ['knows_frank'] }, next: 'thanks' },
          { t: 'He left us, Dell. He doesn\'t get to call.', fx: { bond: -2, flag: ['refused_dell', 'knows_frank'] }, next: 'refuse' },
        ], silence: { next: 'thanks' }, wait: 10,
      },
      thanks: { who: 'dell', say: ['Thank you.'], end: { route: 'toll', spec: dellCallSpec('grange') } },
      refuse: { who: 'dell', say: ['Fine. FINE. I\'ll walk to the depot and use theirs.', 'Some sister. You connect the whole valley and you won\'t connect me.'], end: true },
      hung: { who: 'dell', say: ['Hazel? …Forget it.'], end: true },
    },
  };

  T.c2_silent = {
    start: 'a', nodes: {
      a: { who: 'opal', say: ['Hollins Gap, it\'s Opal. I\'ve got your quiet fellow again. He\'s holding. Want him?'], next: 'b' },
      b: {
        opts: [
          { t: '[Put him on my line.]', next: 'line' },
          { t: 'Tell him to stop calling.', next: 'stop' },
        ], silence: { next: 'drop' }, wait: 10,
      },
      line: {
        who: 'thought', say: ['Silence. Breathing. Far behind it, a station announcer, echoing.'],
        listen: [['frank', '(far off) "…Union Station, the three-ten to Bellmont, now boarding, track four…"'], ['frank', '(close, quiet) …I\'m sorry. I shouldn\'t have—']],
        listenFx: { flag: 'silent_voice' },
        opts: [
          { t: 'Hello? Who is this?', next: 'click' },
          { t: 'Dad?', if: S => S.flags.knows_frank || S.flags.heard_dad, fx: { flag: 'said_dad', log: 'Said "Dad?" into the silent line.' }, next: 'dad' },
        ], silence: { next: 'click' }, wait: 12,
      },
      click: { who: 'thought', say: ['Click. Dial tone. Then Opal again: "Gone, honey. Every time."'], end: true },
      dad: { who: 'frank', say: ['…Hazel?', '(click)'], fx: { flag: 'frank_heard_hazel' }, next: 'after' },
      after: { who: 'thought', say: ['He knows my voice. After ten years, one word, and he knew my voice.'], end: true },
      stop: { who: 'opal', say: ['I\'ll tell him, sugar. Don\'t think it\'ll take.'], fx: { flag: 'told_stop' }, end: true },
      drop: { who: 'opal', say: ['Suit yourself. Night, Gap.'], end: true },
    },
  };

  NX.CH[2] = {
    title: 'The Click', date: 'Thursday, December 4, 1958', month: 'DECEMBER 1958', monthStart: 1, monthDays: 31, day: 4,
    epigraph: 'An operator opens the listening key with her thumb. It makes a small sound on the line. Almost nothing.',
    twist: 'New: HOLD on a live line to listen in. If the needle reaches red, they hear you.',
    recap: 'Dell wants to sing on the radio. A letter from Calder City lay on the kitchen table in a handwriting Hazel knows.',
    weather: { kind: 'snow', snow: 0.5, wind: 0.2 }, seed: 5,
    score: NX.SCORES[2],
    lines: ['rosie', 'calloway', 'pruitt', 'doc', 'lindqvist', 'grange', 'hale', 'pike', 'sheriff', 'depot', 'toll'],
    cords: 6, autoClear: true, listen: true,
    start: '22:00', end: '05:30', seconds: 340,
    events: [
      { at: '22:00', id: 'c2_odell', scene: 'c2_odell', visitor: { who: 'odell', x: 1150, facing: -1, lean: -0.2 } },
      { at: '22:05', id: 'c2_ruth', call: { from: 'hale', to: 'pike', who: 'ruth', req: '(a whisper) Pike\'s Garage, please. Quickly.', patience: 26, wary: 0.85, dur: 28,
        script: [['ruth', 'Sam? It\'s me. I can\'t stay on long.'], ['sam', 'Is he asleep?'], ['ruth', 'Snoring like a sawmill. I counted it again — forty-one dollars.'], ['sam', 'With mine, that\'s a hundred and six. Two tickets and a room.'], ['ruth', 'New Year\'s Eve, then. The eleven-fifty to Calder. Before I lose my nerve.'], ['sam', 'Before your father finds out. I love you, Ruthie.']],
        onHeard: { flag: 'ruth_sam', log: 'Overheard Ruth and Sam: New Year\'s Eve, the 11:50 to Calder.' }, heardThought: 'A Hale and a Pike. New Year\'s Eve. Lord help them.',
        caughtWho: 'ruth', caughtLine: '…Did you hear that? Somebody\'s on the line. Sam, hang up—', onCaught: { flag: 'ruth_heard_click' } } },
      { at: '22:22', id: 'c2_pruitt', talk: 'c2_pruitt', from: 'pruitt', patience: 26, onMiss: { pruitt: -1 }, missLine: 'Mr. Pruitt\'s lamp went out.' },
      { at: '22:40', ambient: 2 },
      { at: '23:00', id: 'c2_doc', call: { from: 'doc', to: 'sheriff', req: 'Sheriff\'s office. …Dunmore. Walt Dunmore, I mean.', patience: 22, wary: 0.45, dur: 26,
        script: [['doc', 'Walt. It\'s Abernathy. Could you… come get my car keys.'], ['sheriff', 'Again, Doc?'], ['doc', 'I\'ve had a few. Margaret\'s birthday. She\'d have been sixty.'], ['sheriff', 'I\'ll come by. Don\'t you go anywhere tonight.'], ['doc', 'Where would I go, Walt. Where would I go.']],
        onHeard: { flag: 'doc_drinks', log: 'Heard the Doc has been drinking. Every night since Margaret.' }, heardThought: 'The only doctor in the valley. Every night since his wife died.' } },
      { at: '23:20', ambient: 2 },
      { at: '23:50', call: { from: 'lindqvist', to: 'doc', who: 'anna', req: 'The Doctor, please. Nils is wheezing again.', urgent: true, patience: 15, wary: 0.5, fx: { town: 1 }, onMiss: { town: -2, flag: 'baby3_missed' },
        script: [['doc', '(slow) Abernathy.'], ['anna', 'Doctor, it\'s Nils, he\'s wheezing—'], ['doc', 'Steam. Kettle, towel over his head. I\'ll… I\'ll come at first light.'], ['anna', 'First light? Doctor, please—']], onHeard: { flag: 'doc_drinks' } } },
      { at: '00:20', ambient: 3 },
      { at: '01:20', ambient: 2 },
      { at: '01:55', id: 'c2_dell', talk: 'c2_dell', from: 'grange', patience: 40, onMiss: { bond: -2, flag: 'dell_unanswered' }, missLine: 'The Grange lamp went dark. Someone gave up on me.' },
      { at: '02:30', id: 'c2_depot', if: S => (S.flags.refused_dell || S.flags.dell_hung_up || S.flags.dell_unanswered) && !S.flags.dell_connected,
        call: Object.assign({ from: 'depot', to: 'toll', req: '(Dell\'s voice, not saying your name) Long distance, please. Calder City. Harmon four, four-four-two-oh.', patience: 22,
          onMiss: { bond: -3, flag: 'blocked_dell', log: 'Let Dell\'s second call go unanswered.' }, missLine: 'I let it ring. I let my sister ring until she stopped.' }, dellCallSpec('depot')) },
      { at: '03:05', id: 'c2_silent', talk: 'c2_silent', from: 'toll', patience: 30 },
      { at: '03:40', ambient: 2 },
      { at: '04:30', ambient: 1 },
      { at: '05:00', think: 'Snow on the sill. Somewhere out there my sister is walking home in it.' },
    ],
    note: (S, R) => {
      let s = R.missed <= 1 ? 'Good steady board.' : R.missed + ' callers gave up.';
      if (R.caught) s += ' And Hazel — ' + (R.caught === 1 ? 'someone' : R.caught + ' people') + ' asked me today whether the night girl listens in. I said of course not. Don\'t make a liar of me.';
      else if (R.heard) s += ' Quiet night, by all accounts.';
      if (S.flags.blocked_dell || S.flags.refused_dell) s += ' Your sister looked like she\'d been crying.';
      return s + '  — E. Odell';
    },
    journal: S => S.flags.heard_dad ? 'Dec 4. She called him Dad. I connected the call myself.' : S.flags.dell_connected ? 'Dec 4. I put Dell through to Calder City and closed my key. I don\'t know who she talked to. I think I do.' : 'Dec 4. Dell wanted a number in Calder City. I didn\'t give it to her.',
    vignette: S => ({
      scene: 'kitchen', time: 'day', caption: 'Friday, eight in the morning.', score: NX.SCORES[2],
      people: [
        { who: 'dell', x: 600, y: 650, pose: 'sit', s: 1.7, facing: 1, armF: [2.2, 0.6], armB: [2.0, 0.8], tilt: S.flags.caught_dell || S.flags.refused_dell ? 0.25 : -0.05 },
        S2 => ({ who: 'hazel', x: NX.gap(1000), y: 664, s: 1.85, facing: -1, armF: [0.2, -0.2] }),
      ],
      props: (c) => { c.fillStyle = '#1a120c'; c.fillRect(562, 560, 8, 90); c.fillRect(562, 560, 74, 8); c.fillRect(628, 560, 8, 90); c.fillRect(556, 470, 8, 98); c.fillStyle = '#e8e0d0'; c.fillRect(690, 500, 22, 14); },
      talk: {
        name: 'v2', start: 'a', nodes: {
          a: { go: S => S.flags.caught_dell ? 'caught' : (S.flags.refused_dell || S.flags.blocked_dell) ? 'cold' : S.flags.ears_dell ? 'quiet' : S.flags.dell_connected ? 'warm' : 'plain' },
          caught: {
            who: 'dell', say: ['You listened.', 'I asked you one thing. One.'],
            opts: [
              { t: 'I\'m sorry. I had to know who it was.', fx: { honest: 1, bond: 0.5 }, next: 'caught2' },
              { t: 'I didn\'t hear anything. The line clicked by itself.', fx: { honest: -2, bond: -1, flag: 'lied_click', log: 'Lied to Dell about listening.' }, next: 'lie' },
            ], silence: { next: 'caught3' }, wait: 12,
          },
          caught2: { who: 'dell', say: ['Then you know.', 'I\'m not sorry I called him. I\'m sorry you had to find out like that.'], fx: { flag: 'knows_frank' }, next: 'sat' },
          lie: { who: 'dell', say: ['…Sure, Hazel. The line clicked by itself.'], next: 'sat' },
          caught3: { who: 'dell', say: ['That\'s what I thought.'], next: 'sat' },
          cold: { who: 'dell', say: ['I walked to the depot in the snow. In my good shoes.', 'Don\'t look at me like that. You don\'t get to look at me like that.'],
            opts: [
              { t: 'I was trying to protect you.', fx: { bond: -0.5 }, next: 'protect' },
              { t: 'You\'re right. I\'m sorry.', fx: { bond: 1 }, next: 'sat' },
            ], silence: { next: 'sat' }, wait: 10,
          },
          protect: { who: 'dell', say: ['From what? From a phone call?', 'You protect everybody, Hazel. All night long. Nobody asked you to.'], next: 'sat' },
          quiet: { who: 'dell', say: ['Long night?', '(She doesn\'t look up from her coffee. Something is different in how she holds the cup.)'], next: 'sat' },
          warm: { who: 'dell', say: ['Thanks. For last night. For not asking.', 'I\'ll tell you. Soon. I just need it to be mine for a little while first.'], fx: { bond: 1, flag: 'dell_will_tell' }, next: 'sat' },
          plain: { who: 'dell', say: ['You look like death warmed over, Haze.'], next: 'sat' },
          sat: {
            who: 'dell', say: ['Tomorrow night. The Jamboree. Nine-thirty, live from the Grange.', 'Will you listen? On your radio up there?'],
            opts: [
              { t: 'I wouldn\'t miss it.', fx: { flag: 'promised_listen', bond: 0.5 }, next: 'end' },
              { t: 'Saturdays are the busiest night on the board.', fx: { flag: 'warned_busy' }, next: 'busy' },
            ], silence: { next: 'end2' }, wait: 10,
          },
          busy: { who: 'dell', say: ['I know. I know it is.'], end: true },
          end: { who: 'dell', say: ['Liar. …Nice liar. I\'ll sing loud.'], end: true },
          end2: { who: 'dell', say: ['(She rinses her cup and goes to work without saying goodbye.)'], end: true },
        },
      },
    }),
  };
})(typeof window !== 'undefined' ? window : global);
