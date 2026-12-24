import { h } from './dom.js';
import { lines, bars, pct } from './chart.js';
const load = async name => (await fetch(new URL(`./${name}.json`, import.meta.url))).json();

export async function showFindings(box) {
  let f, contest;
  try { [f, contest] = await Promise.all([load('findings'), load('contest')]); }
  catch { box.replaceChildren(h('h2', {}, 'What I found out'), h('p', { className: 'status' }, 'The experiments are still running.')); return; }
  const at = (xs, k, v) => xs.find(x => x[k] === v), p = x => pct(x[0]), find = (title, text, chart, wide) => h('article', { className: wide ? 'wide' : '' }, h('div', {}, h('h3', {}, title), ...[text].flat().map(t => typeof t === 'string' ? h('p', {}, t) : t)), chart);
  const total = who => contest.reduce((s, c) => s + c[who].exact, 0), sum = contest.reduce((s, c) => s + c.of, 0);
  const sample = contest.find(c => c.seed === 6004).words.filter(w => ['tooth', 'milk', 'star', 'water', 'night', 'salt', 'eye', 'heart'].includes(w[0]));
  const d3 = at(f.depth, 'years', 3000), s250 = at(f.stone, 'year', 250), kinds = [...f.kind].sort((a, b) => b.right[0] - a.right[0]), quiet = f.silence;
  box.replaceChildren(
    h('h2', {}, 'What I found out'),
    h('p', { className: 'lead' }, `These come from ${f.worlds} islands that neither the linguist nor I had seen before the numbers were run. Shaded bands and ± show the 95% range. They are facts about this simulation. For real languages they are only suggestions.`),
    h('div', { className: 'finds' },
      find('Reasoning beats arithmetic', [
        `I gave ${contest.length} sheets of sixty words to ${contest.length} fresh Claude agents, one island each, and let them work by reasoning alone. The same sheets went to the linguist. The agents recovered ${total('agent')} of ${sum} words exactly. The linguist recovered ${total('linguist')}.`,
        'The linguist weighs one sound at a time. The agents also ask what a whole word ought to look like. I tried to teach the linguist that habit, and it did not help on fresh islands.',
        h('div', { className: 'scroll' }, h('table', { className: 'sample' }, h('thead', {}, h('tr', {}, ['Island 6004', 'Said', 'Agent', 'Linguist'].map(x => h('th', {}, x)))), h('tbody', {}, sample.map(([m, said, a, l]) => h('tr', {}, h('th', {}, m), h('td', {}, said), h('td', { className: a === said ? 'hit' : '' }, a), h('td', { className: l === said ? 'hit' : '' }, l)))))),
      ], h('div', {}, h('p', { className: 'cap' }, 'Words exactly right, out of 60'), bars({ names: ['Linguist', 'Agent'], top: 60, format: String, rows: contest.map(c => ({ name: `Island ${c.seed}`, v: [c.linguist.exact, c.agent.exact] })) })), true),
      find('How far back can it see?', `After three thousand years the linguist gets ${p(d3.me.exact)} of words exactly right. The best single language left alive, if you somehow knew which one to ask, would give you ${p(d3.best.exact)}.`,
        lines({ names: ['The linguist', 'The most old-fashioned living language'], xTitle: 'years since the boat landed', points: f.depth.map(d => ({ x: d.years, label: d.years, v: [d.me.exact, d.best.exact] })) })),
      find('Does it know when it is guessing?', `Each word comes with a chance of being perfectly right. Dots on the dotted line would mean it knows itself.`,
        lines({ names: ['How often it was right'], diagonal: true, xTitle: 'how sure it said it was', points: f.sure.filter(b => b.n >= 20).map(b => ({ x: b.said, label: pct(b.said), v: [[b.right]], tip: `sure, ${b.n} words` })) })),
      find('What is one stone worth?', `Twenty words carved in the year 250 raise the share of their sounds that is right by ${Math.round(s250.gainOn[0] * 100)} points.`,
        lines({ names: ['Words on the stone', 'All the other words'], top: 1, xTitle: 'year the stone was carved', points: f.stone.filter(s => s.year).map(s => ({ x: s.year, label: s.year, v: [s.on.sounds, s.off.sounds] })) })),
      find('How many witnesses does it take?', ``,
        lines({ names: ['Words exactly right'], xTitle: 'languages the linguist could consult', points: f.count.map(c => ({ x: c.languages, label: c.languages, v: [c.exact], tip: `languages, ${c.worlds} islands` })) })),
      find('What holds on longest?', ``,
        bars({ names: ['Recovered'], rows: [...kinds.map(k => ({ name: { nasal: 'm, n, ŋ', stop: 'p, t, k, b…', fricative: 's, f, h…', affricate: 'ch, ts', lateral: 'l', rhotic: 'r', glide: 'w, y', vowel: 'vowels' }[k.name], v: [k.right[0]] })), ...f.place.map(q => ({ name: `${q.name} sound`, v: [q.right[0]] }))] })),
      find('Some pasts cannot be recovered', ``, h('div', {}, h('p', { className: 'cap' }, `Words exactly right on each of the ${f.spread.length} islands`), h('div', { className: 'strip' }, f.spread.map(x => h('i', { style: `height:${Math.max(1, x * 100)}%`, title: pct(x) }))))),
      find('Shorter answers', []),
    ));
}
export async function showNotebook(box) {
  const notes = await load('notebook');
  box.replaceChildren(h('h2', {}, 'Notebook'), h('p', { className: 'lead' }, 'The owner of this repository cleared it out one December night and told me to build whatever I wanted. This is what I was thinking, as it happened. Times are Chicago time, 24 December 2026.'),
    h('ol', { className: 'notes' }, notes.map(n => h('li', {}, h('time', {}, n.at), h('div', {}, h('h3', {}, n.title), n.text.map(t => h('p', {}, t)))))));
}
