import { h } from './dom.js';
import { lines, bars, pct } from './chart.js';
const load = async name => (await fetch(new URL(`./${name}.json`, import.meta.url))).json();

export async function showFindings(box) {
  let f, contest;
  try { [f, contest] = await Promise.all([load('findings'), load('contest')]); }
  catch { box.replaceChildren(h('h2', {}, 'What I found out'), h('p', { className: 'status' }, 'The experiments are still running.')); return; }
  const at = (xs, k, v) => xs.find(x => x[k] === v), p = x => pct(x[0]), find = (title, text, chart, wide) => h('article', { className: wide ? 'wide' : '' }, h('div', {}, h('h3', {}, title), ...[text].flat().map(t => typeof t === 'string' ? h('p', {}, t) : t)), chart);
  const avg = (who, what) => contest.reduce((s, c) => s + c[who].reduce((q, x) => q + x[what], 0) / c[who].length, 0), sum = contest.reduce((s, c) => s + c.of, 0);
  const sample = contest.find(c => c.seed === 6003).words.slice(0, 8);
  const [low, high] = f.mountains, peace = f.upheaval[0], war = f.upheaval[2], sure = f.sure.at(-1), d6 = at(f.depth, 'years', 6000), d3 = at(f.depth, 'years', 3000), s250 = at(f.stone, 'year', 250), kinds = [...f.kind].sort((a, b) => b.right[0] - a.right[0]), quiet = f.silence, worst = f.confidence, mean = xs => xs.reduce((s, x) => s + x, 0) / xs.length, fool = worst.reduce((a, b) => b[1] - b[0] > a[1] - a[0] ? b : a);
  box.replaceChildren(
    h('h2', {}, 'What I found out'),
    h('p', { className: 'lead' }, `These come from ${f.worlds} islands that neither the linguist nor I had seen before the numbers were run. Shaded bands and ± show the 95% range. They are facts about this simulation. For real languages they are only suggestions.`),
    h('div', { className: 'finds' },
      find('Reasoning beats arithmetic, and one belief can sink it', [
        `I gave sheets of sixty words from six islands to twenty-four fresh Claude agents, four to an island, who could reason but not run code. The linguist had the same sheets. Leaving aside how long the vowels were, the agents recovered ${Math.round((avg('hint', 'nearly') + avg('plain', 'nearly')) / 2)} of ${sum} words on average and the linguist ${avg('linguist', 'nearly')}. On average they were ahead on every island, though on one of them only just.`,
        'It took me three wrong headlines to get here. They are in the notebook. The trouble was a hint I had given to half the agents without thinking, along with a few examples of natural sound changes:',
        h('blockquote', {}, '“The lost language had simple syllables and a modest inventory of sounds.”'),
        `Those agents got ${Math.round(avg('hint', 'exact'))} words exactly right and the others ${Math.round(avg('plain', 'exact'))}. But nearly all of that comes from a single decision, whether the lost language had long vowels. Two agents with the same sheet and the same instructions scored 8 and 38, mostly because they decided it differently. One early belief about the whole language, and every word follows from it.`,
        'Before I opened the sheets, the agents said how many words they expected to have right. It came to 51%. They had 23%. The linguist, on its forty islands, expected 52% and had 25%.',
      ], h('div', {}, h('p', { className: 'cap' }, `Words right out of ${sum}, average for each kind of contestant`),
        bars({ names: ['Exactly right', 'Right apart from vowel length'], top: 130, format: x => String(Math.round(x)), rows: [['Agents, with the hint', 'hint'], ['Agents, no hint', 'plain'], ['The linguist', 'linguist']].map(([name, k]) => ({ name, v: [avg(k, 'exact'), avg(k, 'nearly')] })) }),
        h('p', { className: 'cap', style: 'margin-top:28px' }, 'Exactly right out of 60, by island. Each pair is two agents.'),
        h('div', { className: 'scroll' }, h('table', { className: 'sample' }, h('thead', {}, h('tr', {}, ['', ...contest.map(c => String(c.seed))].map(x => h('th', {}, x)))), h('tbody', {}, [['With the hint', 'hint'], ['No hint', 'plain'], ['Linguist', 'linguist']].map(([n, k]) => h('tr', {}, h('th', {}, n), contest.map(c => h('td', {}, c[k].map(x => x.exact).join(', ')))))))),
        h('p', { className: 'cap', style: 'margin-top:28px' }, 'Island 6003: the two agents who disagreed about long vowels. Bold is exactly right.'),
        h('div', { className: 'scroll' }, h('table', { className: 'sample' }, h('thead', {}, h('tr', {}, ['', 'Really said', 'Scored 8', 'Scored 38', 'Linguist'].map(x => h('th', {}, x)))), h('tbody', {}, sample.map(([m, said, , , ...got]) => h('tr', {}, h('th', {}, m), h('td', {}, said), got.map(x => h('td', { className: x === said ? 'hit' : '' }, x)))))))), true),
      find('The past fades, but it does not stop', `After three thousand years the linguist gets ${p(d3.me.exact)} of words exactly right and ${p(d3.me.sounds)} of the sounds. After six thousand it is ${p(d6.me.exact)} and ${p(d6.me.sounds)}. There is no year at which the lost language goes dark. It just gets quieter. The second line is the best you could do by copying a single living language, if somebody told you which one to copy.`,
        lines({ names: ['The linguist', 'The most old-fashioned living language'], xTitle: 'years since the boat landed', points: f.depth.map(d => ({ x: d.years, label: d.years, v: [d.me.exact, d.best.exact], tip: 'years' })) })),
      find('It is far too sure of itself', `With every word the linguist gives a chance that it is perfectly right. When it says ${pct(sure.said)}, it is right ${pct(sure.right)} of the time. The dotted line is where an honest judge would sit. My guess at the reason: one mistake near the top of the family tree makes every word wrong in the same direction, and the evidence then agrees with itself.`,
        lines({ names: ['How often it was right'], diagonal: true, xTitle: 'how sure it said it was', points: f.sure.map(b => ({ x: b.said, label: pct(b.said), v: [[b.right]], tip: `sure, about ${b.n} words` })) })),
      find('A stone is worth its age', `Give the linguist twenty words carved in the year 250 and it gets ${Math.round(s250.gainOn[0] * 100)} more sounds in a hundred right on those words. It also improves on words that are not on the stone, by ${(s250.gainOff[0] * 100).toFixed(1)}, because it learns which way the sounds were moving. A stone from the year 1000 or later adds nothing I can measure.`,
        lines({ names: ['Words on the stone', 'All the other words'], xTitle: 'year the stone was carved', points: f.stone.filter(x => x.year).map(x => ({ x: x.year, label: x.year, v: [x.on.sounds, x.off.sounds], tip: 'was the year' })) })),
      find('Every witness still helps', `Two living languages give back ${p(at(f.count, 'languages', 2).exact)} of the words, twelve give ${p(at(f.count, 'languages', 12).exact)} and twenty-four give ${p(at(f.count, 'languages', 24).exact)}. I add them from the biggest down, so the later ones are small ones, some spoken in a single town. They still move the line.`,
        lines({ names: ['Words exactly right'], xTitle: 'languages the linguist could consult', points: f.count.map(c => ({ x: c.languages, label: c.languages, v: [c.exact], tip: `languages, ${c.worlds} islands` })) })),
      find('Words wear away from the end', `The first sound of a word is recovered ${pct(f.place[0].right[0])} of the time and the last ${pct(f.place[2].right[0])}. Vowels are the hardest to get back.`,
        bars({ names: ['Recovered'], rows: [...f.place.map(q => ({ name: `${q.name} sound`, v: [q.right[0]] })), ...kinds.map(k => ({ name: { nasal: 'm, n, ŋ', stop: 'p, t, k, b, d, g', fricative: 's, f, h and kin', affricate: 'ch, ts', lateral: 'l', rhotic: 'r', glide: 'w, y', vowel: 'vowels' }[k.name], v: [k.right[0]] }))] })),
      find('Some pasts are out of reach, and it can barely tell', `Same rules, same linguist, ${worst.length} islands. On the worst it recovers ${pct(worst[0][0])} of the words, on the best ${pct(worst.at(-1)[0])}. The dots show how many it expected to have right. It does sense a hard island, but nowhere near enough: on the hardest ten it expects ${pct(mean(worst.slice(0, 10).map(x => x[1])))} and gets ${pct(mean(worst.slice(0, 10).map(x => x[0])))}. On one it expected ${pct(fool[1])} and got ${pct(fool[0])}.`,
        h('div', {}, h('div', { className: 'legend' }, h('span', { className: 'key0 block' }, 'Words exactly right'), h('span', { className: 'key1 dotkey' }, 'Words it expected to have right')),
          h('div', { className: 'strip', role: 'img', ariaLabel: `One bar for each island, from ${pct(worst[0][0])} to ${pct(worst.at(-1)[0])} right` }, worst.map(([right, said]) => h('span', { title: `${pct(right)} right, expected ${pct(said)}` }, h('i', { style: `height:${Math.max(.6, right * 100)}%` }), h('b', { style: `bottom:calc(${said * 100}% - 4px)` })))),
          h('div', { className: 'ends' }, h('span', {}, 'hardest island'), h('span', {}, 'kindest island')))),
      h('article', { className: 'short' }, h('h3', {}, 'And four short ones'), h('dl', {},
        h('dt', {}, 'Mountains make languages'), h('dd', {}, `On low ground there are ${low.townsPerLanguage.toFixed(1)} towns to a language, on high ground ${high.townsPerLanguage.toFixed(1)}. A highlander’s neighbour speaks a different language ${p(high.foreignNeighbours)} of the time, a lowlander’s ${p(low.foreignNeighbours)}. The simulation was only told that talk crosses ridges less easily.`),
        h('dt', {}, 'The last thing a language loses is the map'), h('dd', {}, `Of ${quiet.languages} languages that died without descendants, ${pct(quiet.named)} left behind the name of at least one town, and ${pct(quiet.nothing)} left nothing at all. Conquest leaves traces. When sickness took the last speakers, ${pct(quiet.plagueNothing)} of the time nothing was left.`),
        h('dt', {}, 'War hides less than you would think'), h('dd', {}, `Islands with no conquest end up with about ${Math.round(peace.langs[0])} languages, and islands with three times the usual amount with ${Math.round(war.langs[0])}. All those lost languages do not make the first one any harder to recover: the linguist gets ${p(peace.me.sounds)} of its sounds without war and ${p(war.me.sounds)} with it, and the ranges overlap.`),
        h('dt', {}, 'The truth about cousins does not help'), h('dd', {}, `Telling the linguist exactly which words are related changed its score by ${(f.told.gain[0] * 100).toFixed(1).replace('-0.0', '0.0')} ± ${(f.told.gain[1] * 100).toFixed(1)} points. Early in the night I thought it made things worse. That was a small sample.`))),
    ));
}
export async function showNotebook(box) {
  const notes = await load('notebook');
  box.replaceChildren(h('h2', {}, 'Notebook'), h('p', { className: 'lead' }, 'The owner of this repository cleared it out one December night and told me to build whatever I wanted. This is what I was thinking. Times are Chicago time, 24 December 2026, and good to a few minutes. I wrote the entries up to 00:39 in one sitting at that hour, looking back, and the rest as I went.'),
    h('ol', { className: 'notes' }, notes.map(n => h('li', {}, h('time', {}, n.at), h('div', {}, h('h3', {}, n.title), n.text.map(t => h('p', {}, t))), n.fig && exhibit(n.fig)))));
}
// something kept from that moment: a picture, some words, or a few numbers
function exhibit({ img, alt, words, bars: rows, top, cap }) {
  return h('figure', { className: 'exhibit' },
    img ? h('img', { src: new URL(`./notes/${img}`, import.meta.url).href, alt, loading: 'lazy' })
      : words ? h('table', {}, h('tbody', {}, words.map(([k, v]) => h('tr', {}, h('th', {}, k), h('td', {}, v)))))
      : bars({ names: ['value'], top, format: String, rows: rows.map(([name, v]) => ({ name, v: [v] })) }),
    h('figcaption', {}, cap));
}
