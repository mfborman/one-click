// Shared story data: chapter registry, talks registry, scores, ambient town calls.
(function (G) {
  const NX = G.NX;
  NX.CH = {}; NX.TALKS = {};
  const A = NX.Audio;
  // chords as midi arrays (computed lazily so audio.js is not needed in node)
  const ch = (r, q) => { const Q = { M: [0, 4, 7, 11], m: [0, 3, 7, 10], M6: [0, 4, 7, 9], d: [0, 4, 7, 10], s: [0, 5, 7, 10], m9: [0, 3, 7, 14], add9: [0, 4, 7, 14] }[q || 'M']; return Q.map(x => r + x); };
  NX.chord = ch;
  NX.SCORES = {
    1: { prog: [ch(60, 'M'), ch(57, 'm'), ch(53, 'M'), ch(55, 'M6')], tempo: 60, sparse: 0.45 },
    2: { prog: [ch(57, 'm'), ch(53, 'M'), ch(60, 'M'), ch(55, 's')], tempo: 58, sparse: 0.4 },
    3: { prog: [ch(62, 'M'), ch(59, 'm'), ch(55, 'M'), ch(57, 'd')], tempo: 76, sparse: 0.55, intensity: 0.45 },
    4: { prog: [ch(53, 'M'), ch(50, 'm'), ch(58, 'M'), ch(60, 's')], tempo: 56, sparse: 0.35 },
    5: { prog: [ch(63, 'M'), ch(60, 'm'), ch(56, 'M'), ch(58, 'd')], tempo: 62, sparse: 0.5 },
    6: { prog: [ch(62, 'm'), ch(58, 'M'), ch(55, 'm'), ch(57, 'd')], tempo: 84, sparse: 0.6, intensity: 0.8 },
    7: { prog: [ch(55, 'M'), ch(52, 'm'), ch(60, 'M'), ch(62, 's')], tempo: 54, sparse: 0.35 },
    8: { prog: [ch(52, 'm'), ch(60, 'M'), ch(55, 'M'), ch(62, 'M')], tempo: 60, sparse: 0.45 },
    9: { prog: [ch(60, 'add9'), ch(57, 'm'), ch(53, 'M'), ch(55, 's')], tempo: 52, sparse: 0.3 },
  };
  // Dell's song "Lamplight" — melody per lyric line (midi)
  NX.SONG_NOTES = [[64, 67, 69, 67, 64], [62, 64, 67, 64, 62, 60], [64, 67, 69, 72, 71], [69, 67, 64, 62, 60]];
  NX.SONG1 = [
    ['dell', '♪ Lamplight, lamplight, burning in the Gap —'],
    ['dell', '♪ somebody\'s waiting with a lantern in her lap.'],
    ['dell', '♪ Ring me up at midnight, ring me up at three —'],
    ['dell', '♪ leave the line open, leave the line open for me.'],
    ['benny', '(applause crackling through the little speaker) "Miss Adele Calloway, folks! Remember the name."'],
  ];
  NX.SONG2 = [
    ['dell', '♪ Lamplight, lamplight, the wires are coming down —'],
    ['dell', '♪ no one at the switchboard, no one in the town.'],
    ['dell', '♪ If I\'m in the city, and you\'re where you\'ll be —'],
    ['dell', '♪ leave the line open, leave the line open for me.'],
    ['dell', '(her speaking voice, close to the microphone) "That one\'s for my sister. She\'s at the board. She always is."'],
  ];

  // Hazel's own speech helper for clock-dependent lines
  NX.clockStr = () => { const sh = NX.Game && NX.Game.scene instanceof NX.Shift ? NX.Game.scene : null; return sh ? NX.fmtClock(sh.clock) : 'late'; };

  // ---------- ambient town calls (overheard only if you listen) ----------
  NX.AMBIENT = [
    { id: 'a1', lines: [['woman', 'Did you remember the milk, Walter?'], ['man', 'I remembered that I forgot it.'], ['woman', 'Then don\'t come home without it.']] },
    { id: 'a2', lines: [['kid', 'Gran? I can\'t sleep.'], ['woman', 'Count the trains, sweet pea. The eleven-forty\'s coming.'], ['kid', 'One…'], ['woman', 'That\'s it. I\'ll stay on till you\'re under.']], wary: 0.3 },
    { id: 'a3', lines: [['man', 'They say Tri-County\'s putting in dial phones.'], ['man', 'Here? Never. Who\'d tell Pruitt the time?'], ['man', 'Nobody. That\'s the point of progress.']] },
    { id: 'a4', lines: [['woman', 'Edna, is your Harold home?'], ['woman', 'He\'s at the lodge.'], ['woman', 'There\'s no lodge on Tuesdays, Edna.'], ['woman', '…I know.']], wary: 0.8 },
    { id: 'a5', from: 'rosie', lines: [['rosie', 'Two crates of eggs, not one.'], ['man', 'Yes ma\'am.'], ['rosie', 'And tell Lou his pies are getting smaller. I measure.']] },
    { id: 'a6', to: 'sheriff', lines: [['depot', 'Cows on the line at Miller\'s crossing again.'], ['sheriff', 'Whose cows?'], ['depot', 'Whose do you think.'], ['sheriff', '…Pruitt\'s. I\'ll go up in the morning.']] },
    { id: 'a7', lines: [['woman', 'Did you hear the Reverend\'s sermon?'], ['woman', 'Slept through it.'], ['woman', 'So did he, I think.']] },
    { id: 'a8', lines: [['man', 'I\'m sorry about what I said.'], ['woman', 'Which part?'], ['man', 'All the parts after hello.'], ['woman', '…Come home, then.']], wary: 0.9 },
    { id: 'a9', lines: [['woman', 'You looked handsome at church.'], ['man', 'Same suit as always.'], ['woman', 'I know. I like the same suit.']] },
    { id: 'a10', lines: [['kid', 'Did you finish the algebra?'], ['kid', 'I finished looking at it.'], ['kid', 'Mr. Tolliver\'s gonna skin us.']] },
    { id: 'a11', lines: [['man', 'Is the mill running a night crew Friday?'], ['ezra', 'If the saws hold out. If the owners do.'], ['man', 'Heard they might close it by summer.'], ['ezra', 'Heard that every summer.']] },
    { id: 'a12', lines: [['woman', 'That Calloway girl can sing, can\'t she.'], ['woman', 'Like her mother. June had that voice.'], ['woman', 'Shame about the father.'], ['woman', 'Shame about a lot of things.']], wary: 0.7 },
    { id: 'a13', lines: [['man', 'The night girl at the exchange — six years she\'s done that.'], ['man', 'Never misses a lamp.'], ['man', 'Never misses anything, I bet.']], wary: 0.7 },
    { id: 'a14', lines: [['woman', 'He proposed!'], ['woman', 'Who did?'], ['woman', 'Earl! With his mother\'s ring and a fish he caught!'], ['woman', '…Why a fish?'], ['woman', 'I didn\'t ask. I said yes.']] },
    { id: 'a15', lines: [['man', 'Bess had her pups.'], ['man', 'How many?'], ['man', 'Seven. One\'s got a white ear. You want him?'], ['man', 'My wife\'ll kill me. …Yes.']] },
    { id: 'a16', lines: [['woman', 'Mother, it\'s midnight.'], ['woman', 'I know what time it is, I\'m not senile.'], ['woman', 'Then why are you calling?'], ['woman', 'To hear you be annoyed with me. It\'s comforting.']] },
    { id: 'a17', lines: [['man', 'Did the furnace go out again?'], ['man', 'Kicked it. It\'s back.'], ['man', 'Engineering.']] },
    { id: 'a18', lines: [['woman', 'Don\'t tell anyone, but I\'m leaving him.'], ['woman', 'Agnes! When?'], ['woman', 'Spring. When the roads are good.'], ['woman', 'You said that last spring.']], wary: 1.1 },
    { id: 'a19', lines: [['man', 'Can you hear the radio over there?'], ['benny', '(faint) …and this one goes out to everybody still awake in the Gap…'], ['man', 'Turn it up. I like this one.']] },
    { id: 'a20', lines: [['kid', 'Is Santa real?'], ['man', 'Who is this?'], ['kid', 'Tommy.'], ['man', 'Tommy, this is the feed store. Go to bed.']], ch: [4, 5] },
    { id: 'a21', lines: [['woman', 'Did you see the lights at the Grange?'], ['woman', 'Every year they put up more.'], ['woman', 'Every year Harlan falls off the ladder.']], ch: [3, 4, 5] },
    { id: 'a22', lines: [['man', 'Ice on the wires up at the gap.'], ['man', 'Lineman says if it keeps up, half the valley goes dark.'], ['man', 'Fill the lamps, then.']], ch: [5, 6] },
    { id: 'a23', lines: [['woman', 'I made too much pie.'], ['woman', 'Nobody makes too much pie.'], ['woman', 'Come get some before Ed eats it all.']] },
    { id: 'a24', lines: [['man', 'You still awake?'], ['woman', 'Can\'t sleep without you snoring.'], ['man', 'Two more nights at the mill.'], ['woman', 'I\'ll hum, then. Goodnight, love.']], wary: 0.5 },
    { id: 'a25', lines: [['man', 'Hello? Hello? Is this thing on?'], ['woman', 'It\'s a telephone, Dad. It\'s always on.'], ['man', 'Well how am I supposed to know.']] },
    { id: 'a26', lines: [['woman', 'Have you seen Ruth Hale lately? Glowing.'], ['woman', 'Glowing is never good news in that house.'], ['woman', 'Amos would sooner see her dead than with a Pike.']], wary: 0.9, ch: [2, 3, 4] },
    { id: 'a27', lines: [['man', 'Who\'s Tri-County sending to put in the dial?'], ['man', 'Some fellow named Voss. Wears gloves indoors.'], ['man', 'Never trust a man in indoor gloves.']], ch: [6, 7, 8] },
    { id: 'a28', lines: [['woman', 'What will we do without Central?'], ['woman', 'Dial, I suppose. Like they do in the city.'], ['woman', 'I don\'t want to talk to a dial. I want to talk to Hazel.']], ch: [7, 8], fx: { town: 0.3 } },
    { id: 'a29', lines: [['man', 'Erik? It\'s the foreman. You\'re on the morning saw.'], ['man', 'The baby\'s sick again, Mr. Ostrom.'], ['man', '…Then come in at noon. Don\'t tell anybody I said it.']], ch: [2, 3, 4] },
    { id: 'a30', lines: [['woman', 'Is it true the Doc was at the tavern till closing?'], ['woman', 'Since Margaret passed, every night.'], ['woman', 'Lord help us if anybody gets sick after nine.']], wary: 0.9, ch: [2, 3, 4, 5] },
    { id: 'a31', lines: [['man', 'You hear the depot\'s getting a new clock?'], ['man', 'What was wrong with the old one?'], ['man', 'It was right. Made everybody nervous.']] },
    { id: 'a32', lines: [['woman', 'Merry Christmas, Ma.'], ['woman', 'It\'s the twentieth.'], ['woman', 'I\'m practicing.']], ch: [4, 5] },
    { id: 'a33', lines: [['kid', 'I got the part! I\'m the donkey!'], ['woman', 'The donkey has the best lines.'], ['kid', 'The donkey has no lines.'], ['woman', 'Exactly.']], ch: [3, 4] },
    { id: 'a34', lines: [['man', 'They found Hap\'s truck in the creek.'], ['man', 'Hap in it?'], ['man', 'Hap was on the roof of it, singing.']] },
    { id: 'a35', lines: [['woman', 'Thaw\'s coming. You can smell it.'], ['woman', 'All I smell is the creek.'], ['woman', 'That\'s the thaw.']], ch: [7, 8] },
    { id: 'a36', lines: [['man', 'Last week of the old exchange.'], ['woman', 'Feels like a funeral.'], ['man', 'Bring a casserole, then.']], ch: [8] },
    { id: 'a37', lines: [['woman', 'I wrote the Calloway girl a letter for the city. Introductions.'], ['woman', 'Is she going, then?'], ['woman', 'Everybody goes, sooner or later. The good ones come back.']], ch: [7, 8] },
    { id: 'a38', lines: [['man', 'Can you smell smoke?'], ['man', 'That\'s my cooking.'], ['man', 'Ah. Carry on.']] },
    { id: 'a39', lines: [['woman', 'Wake me when the bus comes.'], ['woman', 'It\'s a phone, Mae, I can\'t wake you through a phone.'], ['woman', 'Then sing loud.']] },
    { id: 'a40', lines: [['man', 'Lost a whole roof up the north road.'], ['man', 'Whose?'], ['man', 'The Gundersons. They\'re at the church. Bring blankets.']], ch: [6] },
    { id: 'a41', lines: [['woman', 'Is this the Hendersons?'], ['man', 'This is the Pruitt farm, ma\'am.'], ['woman', 'Oh! Mr. Pruitt. How are you keeping?'], ['pruitt', '…Nobody\'s asked me that since spring.']], from: 'church', to: 'pruitt', ch: [3, 4, 5], fx: { pruitt: 0.3 } },
    { id: 'a42', lines: [['man', 'Pop wants to know if you\'re coming to Sunday dinner.'], ['man', 'Tell Pop I\'ll come if he doesn\'t talk about the war.'], ['man', 'He says he won\'t.'], ['man', 'He will.']] },
  ];
})(typeof window !== 'undefined' ? window : global);
