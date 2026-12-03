// Night Four — "Party Line". New: party lines share one wire; ring the household's code (TAP short, HOLD long).
// Everyone on the wire can pick up — and Mrs. Greer always does.
(function (G) {
  const NX = G.NX, T = NX.TALKS;

  T.c4_odell = {
    pause: true, hold: false, start: 'a', nodes: {
      a: { who: 'odell', say: ['Fog\'s come down like wet wool. Half the valley will be ringing just to hear a voice.', 'Mr. Voss came to the house today, Hazel. Tri-County has set a date.', 'March the first. At six in the morning they throw a switch in Calder City, and every telephone in the Gap gets a dial.', 'No more Central. No more us.'], next: 'b' },
      b: {
        opts: [
          { t: 'What happens to you?', fx: { flag: 'asked_odell_future' }, next: 'her' },
          { t: 'What happens to me?', next: 'me' },
          { t: 'Good. Maybe folks will finally keep their own secrets.', fx: { honest: 0.5 }, next: 'good' },
        ], silence: { next: 'quiet' }, wait: 12,
      },
      her: { who: 'odell', say: ['Me? Forty-one years on this board. I\'ll keep bees and outlive them all.', 'Thank you for asking, dear. Nobody else has.'], fx: { town: 0.5 }, next: 'party' },
      me: { who: 'odell', say: ['You\'re young, and you can hear a lie through two miles of copper. Somebody will want that.'], next: 'party' },
      good: { who: 'odell', say: ['Ha. Folks never kept a secret in their lives, Hazel. They only kept them from each other.'], next: 'party' },
      quiet: { who: 'odell', say: ['I know. I didn\'t have words either.'], next: 'party' },
      party: { who: 'odell', say: ['Tonight the Ridge and Mill Road are on their party lines — the private wires are down in the fog.', 'Ring each house its code: short and long. And remember: when one phone rings on a party line, every phone rings.', 'Hello, Myrtle Greer.'], next: 'out' },
      out: { fn: (S, h) => { h.shift.visitor = null; }, end: true },
    },
  };

  T.c4_pruitt = {
    start: 'a', nodes: {
      a: { who: 'pruitt', say: S => S.stats.pruitt >= 3 ? ['Central. It\'s Pruitt. Can\'t see my own barn in this.', 'I put a lamp in the window anyway. Martha always did, in fog. Said somebody might be lost on the switchback.'] : ['Pruitt. Time.'], next: 'b' },
      b: {
        opts: [
          { t: S => NX.clockStr() + '. Keep that lamp lit, Mr. Pruitt. I like knowing it\'s there.', if: S => S.stats.pruitt >= 3, fx: { pruitt: 1.5, flag: 'pruitt_lamp', log: 'Mr. Pruitt keeps a lamp in his window over the switchback.' }, next: 'lamp' },
          { t: S => NX.clockStr() + ', Mr. Pruitt. Merry Christmas, nearly.', fx: { pruitt: 1 }, next: 'xmas' },
          { t: S => NX.clockStr() + '.', fx: { pruitt: 0.3 }, next: 'ok' },
        ], silence: { next: 'ok', fx: { pruitt: -1 } }, wait: 9,
      },
      lamp: { who: 'pruitt', say: ['My window looks straight down the switchback road. Anybody goes off that road, I\'ll see it.', 'You hear me, Central? Anybody.'], end: true },
      xmas: { who: 'pruitt', say: ['Hm. First time anybody\'s said it to me this year.', '…Same to you, girl.'], end: true },
      ok: { who: 'pruitt', say: ['Obliged.'], end: true },
    },
  };

  const knowsFrank = S => S.flags.knows_frank || S.flags.dell_told;

  T.c4_dell = {
    name: 'c4dell', start: 'a', nodes: {
      a: { who: 'dell', say: ['Haze. Can\'t sleep. The fog makes the house creak like a ship.'], go: S => (S.flags.ears_dell || S.flags.caught_dell) ? 'click' : 'a2' },
      a2: { who: 'dell', say: S => S.flags.dell_told ? ['Thank you. For not listening, back then. I keep thinking about that.'] : ['I wanted to hear somebody awake.'], go: S => knowsFrank(S) ? 'xmas' : 'tell' },
      click: {
        who: 'dell', say: ['I need to ask you something and I need you not to lie.', 'December fourth. The call to Calder City. I heard the click, Hazel.', 'I sat in that freezing payphone and heard my own sister open the key.'],
        opts: [
          { t: 'Yes. It was me. I was frightened for you.', fx: { honest: 2, bond: 0.5, flag: 'owned_click', log: 'Told Dell the truth: I was the click on her line.' }, next: 'owned' },
          { t: 'The line was noisy that night. It wasn\'t me.', fx: { honest: -2, bond: -1, flag: 'lied_click' }, next: 'lied' },
          { t: 'Everyone on that board can hear everything. That\'s the job.', fx: { bond: -0.5 }, next: 'job' },
        ], silence: { next: 'silentc', fx: { bond: -1 } }, wait: 12,
      },
      owned: { who: 'dell', say: ['…Okay. Okay. That\'s — thank you for not pretending.', 'Then you know. It\'s Dad.'], next: 'xmas' },
      lied: { who: 'dell', listen: [['dell', '(very quiet) I know your breathing, Haze. I\'ve known it since I was born.']], listenFx: { honest: 0 }, say: ['Right. The line.'], next: 'xmas0' },
      xmas0: { who: 'dell', say: ['Well. Since you didn\'t hear anything: it\'s Dad. I\'ve been calling Dad.'], next: 'xmas' },
      job: { who: 'dell', say: ['Is that what I am? The job?', 'Fine. Then you already know it\'s Dad.'], next: 'xmas' },
      silentc: { who: 'dell', say: ['Your silence sounds exactly like a yes.'], next: 'xmas' },
      tell: {
        who: 'dell', say: ['Hazel… the long-distance calls. To Calder City. It\'s Dad. It\'s been Dad since October.', 'I wanted to tell you a hundred times. You get a look when anyone says his name.'],
        fx: { flag: ['knows_frank', 'dell_told4'] },
        opts: [
          { t: 'Thank you for telling me yourself.', fx: { bond: 1 }, next: 'xmas' },
          { t: 'Ten years, Dell. Ten years and not one word from him.', if: S => !S.flags.confessed, fx: { honest: -1, flag: 'lied_letters2' }, next: 'noword' },
          { t: 'He doesn\'t get to come back just because he\'s lonely.', fx: { bond: -1 }, next: 'xmas' },
        ], silence: { next: 'xmas' }, wait: 12,
      },
      noword: { who: 'dell', say: ['He says he wrote. Every month. He says he wrote to both of us.', '(a long breath on the line) Mama must have burned them. Right?'], next: 'xmas' },
      xmas: {
        who: 'dell', say: ['He\'s calling Christmas Eve. Person-to-person, from Calder. Opal will ring it through to you.', S => S.flags.knows_sick ? 'His heart is bad, Haze. He might not get many more Christmases.' : 'He says he has something to tell us. Both of us.', 'Will you put him through? Will you… would you talk to him?'],
        opts: [
          { t: 'I\'ll put him through. And I\'ll talk to him.', fx: { bond: 1.5, flag: ['promised_frank', 'promised_talk'], log: 'Promised Dell I\'d put Dad through on Christmas Eve.' }, next: 'yes' },
          { t: 'I\'ll put him through to you. That\'s all.', fx: { bond: 0.5, flag: 'promised_frank' }, next: 'half' },
          { t: 'No. Not on my board.', fx: { bond: -2, flag: 'refused_frank', log: 'Told Dell I wouldn\'t put Dad through.' }, next: 'no' },
        ], silence: { next: 'half' }, wait: 13,
      },
      yes: { who: 'dell', say: ['(she laughs, and it cracks in the middle) You mean it. Okay. Okay!', 'Merry almost-Christmas, Hazel.'], end: true },
      half: { who: 'dell', say: ['That\'s… more than I thought I\'d get. Goodnight, Haze.'], end: true },
      no: { who: 'dell', say: ['Then I\'ll take the bus to Calder and call from his kitchen. You can\'t switchboard the whole world.'], fx: { flag: 'dell_will_go' }, end: true },
    },
  };

  const SAM_RUTH = S => S.flags.ruth_caught
    ? [['sam', 'Ruthie? It\'s me.'], ['ruth', 'Sam — Pa took the train money. Out of my coat. He took everything.'], ['sam', 'Then I\'ll save it again. New Year\'s Eve. The eleven-forty.'], ['ruth', 'New Year\'s Eve. I\'ll be at the depot if I have to climb out the window.']]
    : [['sam', 'Ruthie? It\'s me.'], ['ruth', 'Sam. Pa\'s asleep in his chair. Talk quiet.'], ['sam', 'New Year\'s Eve. The eleven-forty to Calder. I\'ve got the fare for two.'], ['ruth', 'New Year\'s Eve. I\'ll be there. Don\'t you dare be late.']];

  NX.CH[4] = {
    title: 'Party Line', date: 'Saturday, December 20, 1958', month: 'DECEMBER 1958', monthStart: 1, monthDays: 31, day: 20,
    epigraph: 'In the fog the private wires go dead, and the valley falls back on its party lines: six houses, two wires, every receiver within reach of every secret.',
    twist: 'New: party lines. To reach a house, ring its code — TAP for a short ring, HOLD for a long one, then wait. Every phone on the wire hears it.',
    recap: 'Dell has been calling Calder City. Christmas is coming, and so is the man from Tri-County.',
    weather: { kind: 'fog', frost: true, wind: 0.1, lights: 0.3 }, seed: 20,
    score: NX.SCORES[4],
    lines: ['rosie', 'calloway', 'ridge', 'doc', 'millrd', 'church', 'sheriff', 'depot'],
    cords: 5, autoClear: false, listen: true,
    start: '22:00', end: '05:00', seconds: 320,
    events: [
      { at: '22:00', id: 'c4_odell', scene: 'c4_odell', visitor: { who: 'odell', x: 1150, facing: -1, lean: -0.2 } },
      { at: '22:04', id: 'c4_pie', call: { from: 'rosie', to: 'millrd', ring: 'pruitt', req: 'Mr. Pruitt, on Mill Road, hon. Long-long. His Christmas pie is ready.', patience: 30, script: [['rosie', 'Your pie, Mr. Pruitt. Mince. I put a little extra.'], ['pruitt', 'Didn\'t order a pie.'], ['rosie', 'I know you didn\'t. Come get it anyway.']], wary: 0.3, fx: { pruitt: 0.3 } } },
      { at: '22:14', id: 'c4_greer1', call: { from: 'ridge', who: 'greer', to: 'church', req: 'The parsonage, dear. Mrs. Tolliver. I have NEWS.', patience: 18, wary: 0.9,
        script: [['greer', 'Doc Abernathy was at the tavern until closing again. Third night running.'], ['nurse', 'Myrtle, it\'s nearly Christmas.'], ['greer', 'Margaret would die twice, God rest her.']],
        fx: { flag: 'gossip_doc', town: -0.3 }, onMiss: { flag: 'stalled_greer1', town: -0.2 }, missLine: 'Mrs. Greer hung up. The Doc\'s business stays the Doc\'s, for one more night.',
        misroute: { depot: { ends: true, dur: 5, fx: { flag: 'misrouted_greer' }, script: [['depot', 'Depot.'], ['greer', 'The DEPOT? Central, you\'re slipping.']] } } } },
      { at: '22:24', ambient: 2 },
      { at: '22:34', id: 'c4_sam', call: S => ({ from: 'millrd', who: 'sam', to: 'ridge', ring: 'hale', req: 'The Hale place on the Ridge, Central. Short-short — Ruth always gets to it first.', patience: 26, wary: 1.0, script: SAM_RUTH(S),
        fx: { flag: ['greer_heard_ruth', 'ruth_plan_ny'] }, onHeard: { flag: 'heard_ny_plan' }, heardThought: 'Somewhere on the Ridge, another receiver set down very softly. Myrtle Greer heard every word.',
        onMiss: { flag: 'sam_unanswered' }, missLine: 'Sam Pike gave up. Whatever he wanted to tell Ruth will wait.',
        wrongHouse: { greer: { line: 'Greer residence. …Sam PIKE? Calling for Ruth Hale, at this hour? Well!', fx: { flag: ['gossip_ruth', 'wrongrang_greer'], town: -0.5, log: 'Rang Mrs. Greer\'s code instead of the Hales\'. Now she knows about Sam and Ruth.' }, ends: true } } }) },
      { at: '22:50', id: 'c4_pruitt', talk: 'c4_pruitt', from: 'millrd', patience: 26, onMiss: { pruitt: -1 }, missLine: 'The Mill Road lamp went out. Pruitt\'s ring. I let him go.' },
      { at: '23:05', id: 'c4_greer2', call: { from: 'ridge', who: 'greer', to: 'rosie', req: 'Rosie\'s, dear. Quickly. You will not BELIEVE what I just heard on the line.', patience: 20, wary: 0.9,
        script: [['greer', 'Ruth Hale and the Pike boy. New Year\'s Eve. The eleven-forty.'], ['rosie', 'Myrtle, you were listening on the party line again.'], ['greer', 'It rang. I answered. Is that a crime? Somebody ought to tell Amos.']],
        fx: { flag: 'gossip_ruth', town: -0.3, log: 'Put Mrs. Greer through to Rosie\'s. The whole valley will know about Ruth and Sam by morning.' },
        onMiss: { flag: 'stalled_greer2', log: 'Kept Mrs. Greer on hold until she gave up. Ruth\'s secret held.' }, missLine: 'Mrs. Greer gave up on me. Ruth\'s secret stays in the fog tonight.',
        misroute: { depot: { ends: true, dur: 5, fx: { flag: 'misrouted_greer' }, script: [['depot', 'Depot.'], ['greer', 'Central! I said ROSIE\'S.']] }, sheriff: { ends: true, dur: 6, fx: { flag: 'misrouted_greer' }, script: [['sheriff', 'Sheriff Dunmore.'], ['greer', 'Oh — Walter. No. Nothing. Wrong number.']] } } },
        if: S => S.flags.greer_heard_ruth && !S.flags.gossip_ruth,
        think: 'Mrs. Greer\'s ring, already. I could put her through. Or I could let her wait — "please hold" until she gives up.' },
      { at: '23:20', ambient: 2 },
      { at: '23:40', id: 'c4_baby', call: { from: 'ridge', who: 'anna', to: 'doc', accept: ['church'], req: 'Doc Abernathy, Central — or anybody! The baby, she is barking like a seal, she can\'t get breath!', patience: 20, urgent: true,
        onConnect: (S, sh, c) => {
          const drunk = S.flags.doc_drinks || S.flags.gossip_doc;
          if (c.dest.id === 'church') { NX.applyFx(S, { flag: 'nurse_baby', town: 0.5, log: 'Sent Anna Lindqvist to Nurse Whitlock instead of the Doc.' }); c.connectLine = 'Steam the kitchen, Anna. I\'m coming up the Ridge now.'; }
          else if (drunk) { NX.applyFx(S, { flag: 'doc_drunk_baby', town: -0.5 }); c.connectLine = '(thick-voiced) Mm. Croup. Steam kettle. I\'ll… come by. In a bit.'; }
          else { NX.applyFx(S, { flag: 'doc_baby' }); c.connectLine = 'Steam the bathroom, Anna. I\'m on my way.'; }
        },
        onMiss: { flag: 'baby4_missed', town: -1 }, missLine: 'The Ridge lamp went dark. Anna. God help that baby.' },
        fn: (S, sh) => { if (S.flags.doc_drinks || S.flags.gossip_doc) sh.think('Doc\'s been at the tavern since nine. Nurse Whitlock sleeps at the parsonage — St. Luke\'s.'); } },
      { at: '00:10', id: 'c4_greer3', if: S => S.flags.greer_heard_ruth && !S.flags.gossip_ruth,
        call: { from: 'ridge', who: 'greer', to: 'church', req: 'The parsonage again, Central. And don\'t you dare tell me the line\'s busy.', patience: 18, wary: 0.9,
          script: [['greer', 'Ruth Hale. The Pike boy. New Year\'s Eve.'], ['nurse', 'Myrtle, go to bed.'], ['greer', 'I\'m only saying what I heard. Someone should tell her father.']],
          fx: { flag: 'gossip_ruth', town: -0.3 }, onMiss: { flag: 'stalled_greer3', town: -0.3, log: 'Stalled Mrs. Greer twice. She knows it was me.' }, missLine: 'Myrtle Greer slammed her receiver down. She knows exactly what I did.',
          misroute: { depot: { ends: true, dur: 5, fx: { flag: 'misrouted_greer' }, script: [['depot', 'Depot.'], ['greer', 'I see. I SEE, Central.']] } } } },
      { at: '00:30', id: 'c4_dell', talk: 'c4_dell', from: 'calloway', patience: 40, onMiss: { bond: -2, flag: 'dell_unanswered4' }, missLine: 'The Calloway lamp. Our lamp. It went dark while I was busy.' },
      { at: '01:00', ambient: 2 },
      { at: '01:40', id: 'c4_ostrom', call: { from: 'depot', to: 'millrd', ring: 'ostrom', req: 'The Ostroms on Mill Road. Short-long-short. Erik\'s shift is changed.', patience: 24, script: [['depot', 'Erik, the five-ten freight\'s late. You\'re on at seven.'], ['man', 'Seven. Good. Baby slept tonight, first time in a week.']], wary: 0.4 } },
      { at: '02:10', ambient: 2 },
      { at: '02:50', id: 'c4_lind', call: { from: 'church', to: 'ridge', ring: 'lindqvist', who: 'nurse', req: 'The Lindqvists on the Ridge, please. Long-short-short. Checking on the baby.', patience: 24, script: [['nurse', 'How is she, Anna?'], ['anna', 'Breathing. Sleeping. You are an angel, Nurse Whitlock.']], wary: 0.3 },
        if: S => S.flags.nurse_baby },
      { at: '03:20', ambient: 2 },
      { at: '04:20', think: 'The fog is lifting off the river. Somewhere a rooster has the time wrong.' },
    ],
    note: (S, R) => {
      let s = R.connected + ' connections in the fog. ';
      if (R.wrong > 3) s += 'You rang a good many wrong houses — party codes take practice. ';
      if (S.flags.gossip_ruth) s += 'Myrtle Greer telephoned me at seven to tell me about Ruth Hale. I expect she telephoned everyone. ';
      else if (S.flags.stalled_greer2 || S.flags.stalled_greer3 || S.flags.misrouted_greer) s += 'Myrtle Greer says the night girl kept her waiting on purpose. I said the night girl is very busy. ';
      if (S.flags.nurse_baby) s += 'Nurse Whitlock says you sent Anna to her and not the Doc. Good thinking.';
      return s + '  — E. Odell';
    },
    journal: S => S.flags.gossip_ruth ? 'Dec 20. Every phone on a party line rings. I forgot that. Ruth won\'t.' : 'Dec 20. Fog. Dell called at half past midnight to ask me about Christmas Eve. I keep hearing my own answer.',
    vignette: S => ({
      scene: 'living', caption: 'December 21. The tree.',
      score: NX.SCORES[4],
      people: [
        { who: 'dell', x: 470, y: 640, pose: 'stand', s: 1.55, facing: -1, armF: [-2.4, -0.5] },
        S2 => ({ who: 'hazel', x: NX.gap(640) + 40, y: 640, pose: 'stand', s: 1.6, facing: -1, armF: [-0.4, -0.2] }),
      ],
      talk: {
        name: 'v4', start: 'a', nodes: {
          a: { say: [['thought', 'Dell found the box of Mama\'s ornaments and the house smelled like pine and paraffin. She saved the glass bird for last. She always does.']], next: 'b' },
          b: { who: 'dell', say: ['Mama\'s bird. You hang it this year.'],
            opts: [
              { t: 'You do it. You were always her favorite.', fx: { bond: 0.5 }, next: 'fav' },
              { t: '[Hang it at the very top.]', fx: { bond: 1, flag: 'hung_bird' }, next: 'top' },
              { t: 'I\'ve got to sleep before my shift.', fx: { bond: -1 }, next: 'sleep' },
            ], silence: { next: 'sleep' }, wait: 12 },
          fav: { who: 'dell', say: ['That\'s not true and you know it. She was proudest of you. "My Hazel holds this family together."', '(Dell hangs it low, where she can see it from the couch.)'], next: 'c' },
          top: { who: 'dell', say: ['Show-off. (She\'s smiling.)'], next: 'c' },
          sleep: { who: 'dell', say: ['Right. Your shift. Your board. Your valley.', '(She hangs it herself.)'], next: 'c' },
          c: { who: 'dell', say: ['Benny Shaw sent a tape of the Jamboree to WCLR in Calder City. The big station.', 'They want me to audition. March the second.', '…That\'s the day after they throw the switch on you, isn\'t it.'],
            listen: [['dell', '(she\'s turning the bird\'s little clip over and over) I need you to say go. I can\'t go if you don\'t say go.']],
            listenFx: { bond: 1, flag: 'heard_need_go' },
            opts: [
              { t: 'Go. You were made for it.', fx: { bond: 1.5, flag: 'blessed_audition', log: 'Told Dell to go to her audition in Calder City.' }, next: 'go' },
              { t: 'We\'ll see. March is a long way off.', fx: { flag: 'hedged_audition' }, next: 'see' },
              { t: 'And leave me alone in Mama\'s house?', fx: { bond: -1.5, flag: 'guilted_dell', log: 'Asked Dell who would stay with me if she went.' }, next: 'guilt' },
            ], silence: { next: 'see' }, wait: 14 },
          go: { who: 'dell', say: ['(She hugs you hard enough to knock a branch.) You mean it?', 'Then I\'ll go. And I\'ll come back on the weekends. And I\'ll call you every night, collect.'], end: true },
          see: { who: 'dell', say: ['"We\'ll see." That\'s what Mama said about everything she meant no to.'], end: true },
          guilt: { who: 'dell', say: ['(Very quietly.) That\'s not fair, Haze.', 'You\'ve got the whole valley in your ear every night. I\'ve got a glass bird.'], end: true },
        },
      },
    }),
  };
})(typeof window !== 'undefined' ? window : global);
