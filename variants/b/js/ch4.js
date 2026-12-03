// ch4.js — stub (in progress)
(function () {
  const SL = window.SL;
  SL.defChapter(4, {
    title: 'Chapter 4', sub: 'in progress',
    setup() {}, update() {}, draw(c) { SL.art.sky(c, ['#223', '#445']); },
    beats: [function* () { SL.say('narr', 'This chapter is still being written.'); yield 3; SL.knot(SL.state, 4, 'warm', 'Placeholder'); }],
  });
})();
