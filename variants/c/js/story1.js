// Night One — "Number, Please". Teaches TAP (answer, connect), cue cards, silence, [Hold the line].
(function (G) {
  const NX = G.NX, T = NX.TALKS;

  T.c1_odell = {
    pause: true, hold: false, start: 'a', nodes: {
      a: { who: 'odell', say: ['Board\'s yours, Hazel. Quiet one, I expect. Cold keeps folks in.', 'The Lindqvist baby\'s poorly again. If Anna rings for the Doc, don\'t make her wait.', 'And your sister came by. Left you a sandwich in the drawer.', 'She had a look about her. Like she was carrying something heavy and didn\'t want to set it down.'], next: 'b' },
      b: {
        opts: [
          { t: 'Did she say what was wrong?', next: 'asked', fx: { flag: 'odell_asked' } },
          { t: 'Dell always looks like that. She\'s eighteen.', next: 'dismiss', fx: { flag: 'hazel_dismissive' } },
          { t: 'Thank you, Mrs. Odell. Goodnight.', next: 'night' },
        ], silence: { next: 'quiet' }, wait: 12,
      },
      asked: { who: 'odell', say: ['Not to me. Ask her yourself, dear.', 'You do talk to her, don\'t you? Not just to the whole valley?'], next: 'out' },
      dismiss: { who: 'odell', say: ['Mm. So were you, once. Not that you\'d remember.'], next: 'out' },
      night: { who: 'odell', say: ['Goodnight. Mind the lamps.'], next: 'out' },
      quiet: { who: 'odell', say: ['…Well. Goodnight, then.'], next: 'out' },
      out: { fn: (S, h) => { h.shift.visitor = null; h.shift.hint('answer', 'When a lamp lights, your hand goes to it. TAP to answer.'); }, end: true },
    },
  };

  T.c1_pruitt = {
    start: 'a', nodes: {
      a: { who: 'pruitt', say: ['Evenin\', Central. What time\'ve you got?'], next: 'b' },
      b: {
        opts: [
          { t: S => 'It\'s ' + NX.clockStr() + ', Mr. Pruitt.', fx: { pruitt: 1 }, next: 'thanks' },
          { t: S => NX.clockStr() + '. Did your clock stop again?', fx: { pruitt: 1.5 }, next: 'clock' },
          { t: 'It\'s late, Mr. Pruitt. Goodnight.', fx: { pruitt: -0.5 }, next: 'cold' },
        ], silence: { next: 'gone', fx: { pruitt: -1 } }, wait: 10,
      },
      thanks: { who: 'pruitt', say: ['Thank you kindly. Clock\'s stopped on me.'], end: true },
      clock: {
        who: 'pruitt', say: ['Hasn\'t run since spring. Martha used to wind it Sundays.', 'I keep meaning to. Then I don\'t.'],
        opts: [
          { t: 'I can tell you the time every night, if you like.', fx: { pruitt: 1, flag: 'pruitt_promise', log: 'Promised Mr. Pruitt the time, every night.' }, next: 'deal' },
          { t: 'You should wind it, Mr. Pruitt. She\'d want you to.', next: 'wind' },
        ], silence: { next: 'thanks2' }, wait: 10,
      },
      deal: { who: 'pruitt', say: ['…That\'d be a kindness, Central. That\'d be a real kindness.'], end: true },
      wind: { who: 'pruitt', say: ['Maybe so. Maybe so. Night, Central.'], end: true },
      thanks2: { who: 'pruitt', say: ['Well. Night, Central.'], end: true },
      cold: { who: 'pruitt', say: ['…So it is. Night.'], end: true },
      gone: { who: 'pruitt', say: ['Central? …Must be busy. Never mind.'], end: true },
    },
  };

  T.c1_dell = {
    name: 'c1dell', start: 'a', nodes: {
      a: {
        who: 'dell', say: ['Hey, Central.', '…It\'s me. Don\'t sound so surprised.'],
        opts: [
          { t: 'Dell? It\'s nearly midnight.', next: 'b' },
          { t: 'Hello, trouble.', fx: { bond: 0.5 }, next: 'b' },
        ], silence: { next: 'b' }, wait: 8,
      },
      b: {
        who: 'dell', say: ['I can\'t sleep. The house makes noises when you\'re not in it.', 'Guess what. Benny Shaw from WMRC heard me at church.', 'He wants me on the Saturday Jamboree. On the radio, Hazel. The whole valley.'],
        opts: [
          { t: 'Dell! That\'s wonderful.', fx: { bond: 1 }, next: 'glad' },
          { t: 'The radio? What about your shifts at Rosie\'s?', fx: { bond: -0.5, flag: 'hazel_practical' }, next: 'practical' },
          { t: 'Who\'s driving you home after?', next: 'drive' },
        ], silence: { next: 'quiet', fx: { bond: -1 } }, wait: 11,
      },
      glad: {
        who: 'dell', say: ['You mean it? I thought you\'d say something sensible.', 'It\'s Saturday the sixth. Will you listen? You\'ve got that old radio up there.'],
        opts: [
          { t: 'I\'ll listen. I promise.', fx: { bond: 1, flag: 'promised_listen', log: 'Promised to listen to Dell sing on the radio.' }, next: 'more' },
          { t: 'If the board is quiet.', fx: { flag: 'maybe_listen' }, next: 'more' },
        ], silence: { next: 'more' }, wait: 10,
      },
      practical: {
        who: 'dell', say: ['Rosie already said I could swap.', 'You always do that. Go straight to the problem.'],
        opts: [
          { t: 'Somebody has to.', fx: { bond: -0.5 }, next: 'more' },
          { t: 'You\'re right. I\'m sorry. Tell me about it.', fx: { bond: 1 }, next: 'glad' },
        ], silence: { next: 'more' }, wait: 10,
      },
      drive: {
        who: 'dell', say: ['Sam Pike said he\'d drive me. Don\'t make that face — I can hear you making it.', 'Sam\'s nice. He\'s sweet on Ruth Hale anyway, not me.'],
        opts: [
          { t: 'A Pike and a Hale. Amos will skin him.', next: 'gossip' },
          { t: 'Then I\'m happy for you. Truly.', fx: { bond: 1 }, next: 'glad' },
        ], silence: { next: 'more' }, wait: 10,
      },
      gossip: { who: 'dell', say: ['Don\'t you dare tell anyone. You hear everything up there, but you don\'t TELL. That\'s the deal.'], fx: { flag: 'dell_mentioned_ruth' }, next: 'more' },
      quiet: { who: 'dell', say: ['…Hazel? Did I lose you?', 'Never mind. I know. The lamps.'], next: 'more' },
      more: {
        who: 'dell', say: ['Hazel… there\'s something else.', 'Do you ever think about—', 'Never mind. It\'s stupid.'],
        opts: [
          { t: 'Think about what, Dell?', next: 'almost' },
          { t: 'It\'s not stupid. Tell me.', fx: { bond: 0.5 }, next: 'almost2' },
        ], silence: { next: 'bye', fx: { flag: 'let_it_go' } }, wait: 10,
      },
      almost: { who: 'dell', say: ['…Nothing. Forget it. I\'ll tell you another time.'], fx: { flag: 'dell_almost' }, next: 'bye' },
      almost2: { who: 'dell', say: ['Not over the phone. Mrs. Greer has ears like a bat.', 'Another time. I promise.'], fx: { flag: 'dell_almost' }, next: 'bye' },
      bye: { who: 'dell', say: ['Goodnight, Central. Don\'t let the lamps bite.'], end: true },
    },
  };

  T.c1_opal = {
    start: 'a', nodes: {
      a: { who: 'opal', say: ['Hollins Gap, this is Calder City toll. I have a party calling your exchange—', '…Hold on, honey.', '…He\'s dropped. That\'s the third time this week. Same fellow.'], next: 'b' },
      b: {
        opts: [
          { t: 'Who is he?', next: 'who' },
          { t: 'Long night over there too?', fx: { flag: 'met_opal' }, next: 'opal' },
        ], silence: { next: 'end' }, wait: 10,
      },
      who: { who: 'opal', say: ['Didn\'t give a name. Asks for Hollins Gap, then nothing.', 'Sounds older. Sounds tired. Calls from a booth at Union Station — I can hear the trains.'], fx: { flag: 'silent_station' }, next: 'end' },
      opal: { who: 'opal', say: ['Every night\'s long in Calder, sugar. I\'m Opal. Twelve years on the toll board.', 'You\'re the night girl in the Gap? I like your voice. Very calm. Like a nurse.'], next: 'end' },
      end: { who: 'opal', say: ['If he tries again, I\'ll put him through. Night, Hollins Gap.'], end: true },
    },
  };

  NX.CH[1] = {
    title: 'Number, Please', date: 'Monday, December 1, 1958', month: 'DECEMBER 1958', monthStart: 1, monthDays: 31, day: 1,
    epigraph: 'Ten at night to five-thirty in the morning. Eight lines, one operator, and a valley asleep around a single lit window.',
    twist: 'Tap when your hand is over a lit lamp. Tap the jack they ask for.',
    recap: '',
    weather: { kind: 'clear', frost: true, wind: 0.15 }, seed: 3,
    score: NX.SCORES[1],
    lines: ['rosie', 'calloway', 'pruitt', 'doc', 'lindqvist', 'sheriff', 'depot', 'toll'],
    cords: 6, autoClear: true, listen: false,
    start: '22:00', end: '05:30', seconds: 330,
    events: [
      { at: '22:00', id: 'c1_odell', scene: 'c1_odell', visitor: { who: 'odell', x: 1150, facing: -1, lean: -0.2 } },
      { at: '22:04', id: 'c1_first', call: { from: 'rosie', to: 'depot', req: 'Central, the depot please. Lou\'s pies are coming on the late freight and he\'d better have them.', patience: 40 } },
      { at: '22:16', id: 'c1_doc', call: { from: 'doc', to: 'lindqvist', req: 'The Lindqvist place, please. Just checking on the little one.', patience: 30 } },
      { at: '22:30', id: 'c1_pruitt', talk: 'c1_pruitt', from: 'pruitt', patience: 26, onMiss: { pruitt: -1 }, missLine: 'The Pruitt lamp went out. He gave up waiting.' },
      { at: '22:48', ambient: 2 },
      { at: '23:05', id: 'c1_baby', call: { from: 'lindqvist', to: 'doc', req: 'Doctor Abernathy — please, hurry. She can\'t stop coughing.', urgent: true, patience: 16, fx: { town: 1 }, onMiss: { town: -2, flag: 'baby1_missed' }, missLine: 'Anna Lindqvist hung up. I hope she ran to the Doc\'s on foot.' } },
      { at: '23:20', ambient: 1 },
      { at: '23:40', id: 'c1_dell', talk: 'c1_dell', from: 'calloway', patience: 45, holdable: true, onMiss: { bond: -2, flag: 'dell1_missed' }, missLine: 'The Calloway lamp went dark. Dell stopped waiting.', backLine: t => t > 10 ? 'You came back. That was ' + Math.round(t) + ' seconds. I counted.' : 'You came back.', longHold: { bond: -1 } },
      { at: '23:46', id: 'c1_baby2', call: { from: 'lindqvist', to: 'doc', req: 'It\'s Anna again — the Doctor, please, she\'s burning up—', urgent: true, patience: 14, fx: { town: 1.5, flag: 'baby2_fast' }, onMiss: { town: -2, flag: 'baby2_missed', log: 'Let the Lindqvist lamp go dark while I talked to Dell.' }, missLine: 'The Lindqvist lamp went dark while I was talking to Dell.' } },
      { at: '23:48', call: { from: 'sheriff', to: 'depot', req: 'Depot. Freight\'s late again, I want to know why.', patience: 18 } },
      { at: '00:30', ambient: 2 },
      { at: '01:15', id: 'c1_doc2', call: { from: 'doc', to: 'lindqvist', req: 'Lindqvist. …Tell her the fever\'ll break by morning. I\'ve seen a hundred of these.', patience: 22, script: [['doc', 'Anna. How\'s the girl.'], ['anna', 'Sleeping, Doctor. Finally.'], ['doc', 'Good. Good.']] } },
      { at: '01:40', ambient: 2 },
      { at: '02:40', id: 'c1_opal', talk: 'c1_opal', from: 'toll', patience: 30 },
      { at: '03:30', ambient: 2 },
      { at: '04:40', id: 'c1_milk', call: { from: 'depot', to: 'rosie', req: 'Rosie\'s, please. The milk train\'s in early for once.', patience: 22 } },
      { at: '05:05', think: 'First trucks on Main Street. Frost on the inside of the glass. My hands smell of brass.' },
    ],
    note: (S, R) => {
      const f = S.flags;
      let s = R.missed === 0 ? 'A clean board, Hazel. Not one lamp left burning.' : R.missed <= 2 ? 'Steady work. ' + R.missed + ' callers gave up — it happens on cold nights.' : R.missed + ' callers gave up on us last night. People notice, dear.';
      if (f.baby2_missed || f.baby1_missed) s += ' Anna Lindqvist came by this morning. She waited a long time for the Doctor.';
      else s += ' Anna Lindqvist sends her thanks.';
      if (S.stats.pruitt >= 2) s += ' Mr. Pruitt stopped by the store — said Central was kind to him.';
      return s + '  — E. Odell';
    },
    journal: (S) => S.flags.dell_almost ? 'Dec 1. Dell wants to sing on the radio. She almost told me something. She didn\'t.' : 'Dec 1. Dell wants to sing on the radio. A man in Calder City keeps calling and hanging up.',
    vignette: {
      scene: 'kitchen', time: 'dawn', caption: 'Six-ten in the morning. Home.', score: NX.SCORES[1],
      people: [
        S => S.flags.env_woke ? null : { who: 'dell', x: 560, y: 650, pose: 'slump', s: 1.7, facing: 1, armF: [2.45, 0.5], armB: [2.3, 0.7] },
        S => ({ who: 'hazel', x: NX.gap(1010), y: 664, s: 1.85, facing: -1, lean: S.flags.env_took ? -0.08 : 0.03, armF: [0.1, -0.1], tilt: 0.15 }),
      ],
      props: (c, sc, S) => {
        const f = S.flags;
        c.fillStyle = '#1a120c'; c.fillRect(522, 560, 8, 90); c.fillRect(522, 560, 74, 8); c.fillRect(588, 560, 8, 90); c.fillRect(516, 470, 8, 98);
        c.save(); c.translate(640, 509); c.rotate(-0.05); c.fillStyle = '#efe6d2'; c.fillRect(-30, -4, 60, 6); c.restore();
        if (f.env_took || f.env_woke) return;
        NX.gfx.glow(c, 720, 512, 60, '#ffe0a0', 0.25 + 0.1 * Math.sin(NX.Game.t * 2));
        c.save(); c.translate(720, 512); c.rotate(0.1); c.fillStyle = '#f4ecd8'; c.fillRect(-26, -12, 52, 26); c.fillStyle = '#8a2a1a'; c.fillRect(14, -9, 9, 10);
        c.strokeStyle = '#4a3a6a'; c.lineWidth = 1; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-18, -2 + i * 5); c.lineTo(6, -2 + i * 5); c.stroke(); }
        c.restore();
      },
      talk: {
        name: 'v1', start: 'a', nodes: {
          a: { say: ['The kitchen is still warm. Dell asleep at the table again, cheek on a page of song lyrics.', 'Beside her elbow, an envelope. Opened. Postmarked Calder City.', 'I know that handwriting.', 'I have ninety-one letters in that handwriting in a shortbread tin under my bed.', 'Mama told me to burn them. I was sixteen. I didn\'t burn them. I didn\'t give them to Dell, either.'], next: 'b' },
          b: {
            opts: [
              { t: '[Read the letter.]', fx: { flag: 'env_read', honest: -1, log: 'Read Dad\'s letter to Dell on the kitchen table.' }, next: 'read' },
              { t: '[Leave it. It\'s hers.]', fx: { flag: 'env_left', honest: 1 }, next: 'left' },
              { t: '[Take it. It goes in the tin with the others.]', fx: { flag: 'env_took', honest: -2, log: 'Took Dad\'s new letter. Ninety-two in the tin.' }, next: 'took' },
              { t: '[Wake her and ask.]', fx: { flag: 'env_woke', honest: 1 }, next: 'woke' },
            ], silence: { next: 'froze', fx: { flag: 'env_froze' } }, wait: 16,
          },
          read: { say: ['"My dear Adele — I was so glad you wrote back. I know I have no right to ask anything of you."', '"Thursday, two in the morning, I\'ll be by the telephone at the station. If you call, I will answer. If you don\'t, I\'ll understand. — Your father."', 'I fold it along its creases and put it back. Thursday. Two in the morning.', 'I\'m on the board Thursday.'], next: 'end' },
          left: { say: ['I don\'t touch it. My hands are shaking anyway.', 'Whatever is in it, she chose to keep it on the kitchen table. Not hidden. Not like me.'], next: 'end' },
          took: { say: ['It goes into my coat pocket. Upstairs, into the tin. Ninety-two.', 'She\'ll think she lost it. She loses everything. That\'s what I tell myself on the stairs.'], next: 'end' },
          woke: {
            who: 'dell', say: ['Mm…? Hazel? What time is it—', '…', 'That\'s mine.'],
            opts: [
              { t: 'It\'s from him, isn\'t it?', next: 'woke2' },
              { t: 'Dell, how long has he been writing to you?', next: 'woke2' },
            ], silence: { next: 'woke2' }, wait: 10,
          },
          woke2: { who: 'dell', say: ['Don\'t. Not at six in the morning, with your coat still on. Please.', '(She takes the envelope and goes upstairs. Her door clicks shut.)'], fx: { bond: -0.5, flag: 'knows_frank_writes' }, next: 'end' },
          froze: { say: ['I stand there until the radiator knocks. Then I go up to bed and don\'t sleep.'], next: 'end' },
          end: { say: ['Through the floor, Dell humming that song she\'s been writing. Something about a light left on.'], end: true },
        },
      },
    },
  };
})(typeof window !== 'undefined' ? window : global);
