// The reader's turn: the same evidence the linguist had, one lost word at a time.
import { CONCEPTS, N } from '../engine/concepts.js';
import { SEG } from '../engine/sounds.js';
import { slips, ids, align } from '../engine/linguist.js';
import { spell, rng, NAME } from '../engine/world.js';
import { h, sayButton } from './dom.js';

export function startPuzzle(box, state) {
  const { world, study } = state, r = rng(Math.random() * 2 ** 31), proto = world.proto;
  const kept = c => study.langs.map((l, i) => l.words[c].root === proto[c].root ? i : -1).filter(i => i >= 0);
  // five languages that disagree, and words that nearly all five still have
  const langs = r.shuffle(study.langs.map((_, i) => i)).slice(0, 5), full = r.shuffle(CONCEPTS.map((_, c) => c)).map(c => [c, kept(c).filter(i => langs.includes(i)).length]).filter(([c]) => proto[c].f.length <= 6).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  const ask = full[0], shown = full.slice(1, 7), truth = proto[ask].f;
  const sounds = [...new Set(proto.flatMap(p => p.f))].sort((a, b) => SEG[a].c - SEG[b].c || (SEG[a].c ? SEG[a].place - SEG[b].place : SEG[a].height - SEG[b].height));
  const cell = (c, i) => { const w = study.langs[i].words[c]; return h('td', {}, spell(w.f)); };
  const name = i => { const s = spell(study.langs[i].words.length ? study.langs[i].name : []); return s[0].toUpperCase() + s.slice(1); };
  let guess = []; const slot = h('output', { className: 'guess' }), out = h('div', { ariaLive: 'polite' });
  const show = () => { slot.replaceChildren('*' + guess.join('')); check.disabled = !guess.length; };
  const check = h('button', { type: 'button', onclick: done }, 'Check it against the truth');
  function done() {
    const mine = slips(guess, truth), its = study.words[ask].form, theirs = slips(its, truth), n = k => k === 0 ? 'no slips' : k === 1 ? 'one slip' : `${k} slips`;
    out.replaceChildren(h('p', { className: 'verdict' }, mine === 0 ? 'Exactly right. You just heard a word nobody has said for three thousand years.' : `They said ${spell(truth)}. Your guess has ${n(mine)}.`),
      h('p', {}, `The linguist, with all ${study.langs.length} languages to look at, wrote *${spell(its)}: ${n(theirs)}. ${mine < theirs ? 'You beat it.' : mine === theirs ? 'You tied.' : 'It wins this one.'}`),
      h('p', { className: 'keys' }, sayButton(truth), h('button', { type: 'button', onclick: () => startPuzzle(box, state) }, 'Another word')));
  }
  box.replaceChildren(
    h('p', { className: 'lead' }, `Here are five living languages, and six words whose first forms are already known. Look for sounds that change the same way every time. Then work out what the settlers called ${`“${CONCEPTS[ask].name}”`}.`),
    h('div', { className: 'game' }, h('div', { className: 'scroll' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Meaning'), langs.map(i => h('th', {}, name(i))), h('th', {}, 'First word'))),
      h('tbody', {}, shown.map(c => h('tr', {}, h('th', {}, CONCEPTS[c].name), langs.map(i => cell(c, i)), h('td', { className: 'known' }, spell(proto[c].f)))), h('tr', { className: 'asked' }, h('th', {}, CONCEPTS[ask].name), langs.map(i => cell(ask, i)), h('td', {}, '?'))))),
    h('div', {}, slot, h('div', { className: 'keys' }, sounds.map(s => h('button', { type: 'button', onclick: () => { if (guess.length < 10) guess.push(s); show(); } }, s)), h('button', { type: 'button', className: 'wide', onclick: () => { guess.pop(); show(); } }, 'Undo'), check), out)));
  show();
}
