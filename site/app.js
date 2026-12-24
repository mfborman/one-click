import { createWorld, survivors, languages, biography, spell, rng, STEP, NAME, SONG } from '../engine/world.js';
import { CONCEPTS, INDEX, N, RHYME } from '../engine/concepts.js';
import { LAWS } from '../engine/sounds.js';
import { slips, ids, align } from '../engine/linguist.js';
import { silenced } from '../engine/silence.js';
import { drawMap } from './map.js';
import { $, h, say, sayButton } from './dom.js';
import { startPuzzle } from './puzzle.js';
import { showFindings, showNotebook } from './story.js';

const state = { world: null, map: null, t: 120, concept: INDEX.moon, town: null, law: undefined, study: null };
const quote = c => `“${CONCEPTS[c].name}”`;
const townName = (id, t = state.t) => { const s = state.world.history[t][id]; return s ? cap(spell(s.lex[NAME].f)) : 'an empty place'; };
const cap = s => /^[a-zà-ÿ]/.test(s) ? s[0].toUpperCase() + s.slice(1) : s; // phonetic letters have no capitals worth reading
const list = xs => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs.at(-1);

// ---------------------------------------------------------------- the island
function render() {
  const { world, map, t, concept, town, law } = state;
  map.show(t, s => spell(s.lex[concept].f), { town: town ?? undefined, law });
  $('year').value = t; $('when').textContent = `Year ${t * STEP}`;
  const y = t * STEP, recent = [...world.events, ...world.stones.map(s => ({ ...s, k: 'stone' }))].filter(e => e.y <= y && e.y > y - 150).sort((a, b) => b.y - a.y)[0];
  const tongues = languages(world, t).length, towns = world.history[t].filter(Boolean).length;
  $('news').textContent = (law !== undefined ? `Red line: how far “${LAWS[world.marks[law].law].gloss}” had spread. ` : '') + (recent ? `${recent.y}: ${tell(recent)} ` : '') + `${towns} ${towns > 1 ? 'towns' : 'town'}, ${tongues} ${tongues > 1 ? 'languages' : 'language'}.`;
  renderTown();
}
function tell(e) {
  const who = e.name ? cap(spell(e.name)) : '';
  if (e.k === 'landing') return 'one boat lands, and everybody on the island speaks the same way.';
  if (e.k === 'war') return `the people of ${who} spread over ${e.towns.length} towns, and the speech that was there goes quiet.`;
  if (e.k === 'sickness') return `sickness empties ${who} and ${e.towns.length - 1} towns around it. Whatever they called things is gone.`;
  return `somebody in ${who} carves ${e.words.length} words on a stone.`;
}

function chapter(w, i, all) { // one line of a word's life
  const { world } = state;
  switch (w.k) {
    case 'root': return `the word the first settlers had for ${quote(w.of ?? 0)}`;
    case 'coin': return `a new word for ${quote(w.of)}. Nobody knows who said it first`;
    case 'built': return `made by joining ${list(w.parts.map(p => `${quote(p.c)} (${spell(p.w.f)})`))}`;
    case 'name': return `the town is founded and named ${quote(w.parts[0].c)} + ${quote(w.parts[1].c)}`;
    case 'shift': return `people begin using their word for ${quote(w.c)} to mean ${quote(w.to)}`;
    case 'little': return 'it takes on the ending that means “little”, and the ending stays';
    case 'loan': return `borrowed from ${townName(w.town, Math.min(world.history.length - 1, w.y / STEP))}`;
    case 'kept': return all[0].k === 'name' ? 'the town is taken by others, who keep its name without knowing what it means' : 'the conquered teach this word to the conquerors';
    case 'law': return h('button', { type: 'button', ariaPressed: String(state.law === w.m), onclick: () => { stop(); state.law = state.law === w.m ? undefined : w.m; render(); } }, LAWS[world.marks[w.m].law].gloss);
  }
}
const life = word => h('ol', { className: 'life' }, biography(word).map((w, i, all) => h('li', {}, h('time', {}, String(w.y)), h('div', {}, h('b', {}, spell(w.f)), h('span', {}, chapter(w, i, all))))));

function renderTown() {
  const { world, t, town, concept } = state, box = $('town');
  $('where').value = town;
  if (town === null) return;
  const s = world.history[t][town];
  if (!s) { box.replaceChildren(h('h2', {}, 'Nobody lives here'), h('p', {}, `In the year ${t * STEP} this place is empty.`)); return; }
  const lang = languages(world, t).find(l => l.includes(town)), word = s.lex[concept], name = s.lex[NAME];
  const meaning = biography(name)[0].parts.map(p => CONCEPTS[p.c].name).join(' '), dead = world.events.filter(e => e.k === 'war' && e.y <= t * STEP && e.towns.includes(town));
  box.replaceChildren(
    h('h2', {}, cap(spell(name.f))),
    h('p', {}, (town === world.landing ? 'Where the first boat landed. ' : '') + (spell(name.f) === spell(biography(name)[0].f) ? `The name means ${quote2(meaning)}. ` : `Founded as ${quote2(meaning)}, though it no longer sounds like that. `), lang.length > 1 ? `Its language is spoken in ${lang.length} towns.` : 'Its language is spoken nowhere else.', dead.length ? ` Taken by newcomers in ${list(dead.map(e => String(e.y)))}.` : ''),
    h('p', {}, `Its word for ${quote(concept)}:`), sayButton(word.f, town),
    life(word),
    h('p', {}, 'The rhyme its children count with:'),
    h('p', { className: 'rhyme' }, RHYME.map((_, i) => spell(s.lex[SONG + i].f)).join(' ') + '. ', sayButton(RHYME.flatMap((_, i) => s.lex[SONG + i].f), town, true)),
    h('p', {}, `It once ran “${RHYME.map(c => CONCEPTS[c].name).join(', ')}”. ${lostWords(s)}`),
  );
  box.querySelector('.rhyme .say').textContent = 'Hear it';
}
const quote2 = s => `“${s}”`;
function lostWords(s) {
  const gone = RHYME.filter((c, i) => s.lex[c].root !== s.lex[SONG + i].root).map(c => CONCEPTS[c].name);
  return gone.length ? `The town has since replaced its everyday ${gone.length > 1 ? 'words' : 'word'} for ${list(gone.map(quote2))}, so the children no longer know what they are saying.` : 'The words are still in use, so the children can still tell what it means.';
}

let timer;
function stop() { clearInterval(timer); timer = null; $('play').textContent = 'Play'; }
function play(pace = 160) {
  if (timer) return stop();
  if (state.t >= state.world.history.length - 1) state.t = 0;
  $('play').textContent = 'Pause';
  timer = setInterval(() => { state.t++; if (state.t >= state.world.history.length - 1) stop(); render(); }, pace);
}

// ---------------------------------------------------------------- the linguist
let jobs = 0; const waiting = new Map();
const answer = ({ data }) => { const j = waiting.get(data.id); if (!j) return; if (data.round !== undefined) return j.step?.(data.round); waiting.delete(data.id); data.error ? j.no(new Error(data.error)) : j.ok(data); };
export const ask = (lists, seed, step) => new Promise((ok, no) => { const id = ++jobs; const job = { id, lists, seed }; waiting.set(id, { ok, no, step, job }); send(job); });
let send;
try {
  const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = answer; send = m => worker.postMessage(m);
  worker.onerror = e => { e.preventDefault(); here(); for (const j of waiting.values()) send(j.job); };
} catch { here(); }
function here() { send = async m => (await import('./worker.js')).work(m, data => answer({ data })); } // no workers allowed: do it on the page

const grade = (words, proto) => { let exact = 0, right = 0; words.forEach((w, c) => { const p = proto[c].f; exact += spell(w.form) === spell(p); right += 1 - Math.min(1, slips(w.form, p) / p.length); }); return { exact, right: right / N }; };

async function study() {
  const { world } = state, langs = survivors(world, 12), lists = langs.map(l => l.words.map(w => w.f)), box = $('study');
  $('verdict').hidden = $('score').hidden = true; box.hidden = false;
  box.textContent = `Reading ${langs.length} wordlists and deciding which words are cousins…`;
  const said = ['Lined up the cousins. Learning each branch’s own sound laws…', 'Guessing again with those laws…', 'Writing it up…'];
  try {
    const result = await ask(lists, world.seed, r => { if (world === state.world) box.textContent = said[r]; });
    if (world !== state.world) return;
    state.study = { langs, lists, ...result, grade: grade(result.words, world.proto) };
    box.hidden = true; $('verdict').hidden = $('score').hidden = false; $('kind').hidden = world.seed !== 11;
    renderStudy(); $('stoneSays').replaceChildren();
    startPuzzle($('puzzle'), state);
  } catch (e) { console.error(e); box.textContent = 'The linguist could not finish this island. Try another island.'; }
}

function judged(form, truth) { // the guess, with every slip marked
  return align(ids(form), ids(truth), (a, b) => +(a !== b)).pairs.map(([i, j]) => i < 0 ? h('span', { className: 'wrong', title: `missed ${truth[j]}` }, '–') : j < 0 || form[i] !== truth[j] ? h('span', { className: 'wrong' }, form[i]) : form[i]);
}
function renderStudy() {
  const { study: { langs, words, grade: g }, world, map, concept } = state, last = world.history.length - 1;
  const own = langs.map(l => ({ l, right: l.words.reduce((s, w, c) => s + 1 - Math.min(1, slips(w.f, world.proto[c].f) / world.proto[c].f.length), 0) / N })).sort((a, b) => b.right - a.right)[0];
  const fig = (n, t) => h('div', {}, h('dt', {}, t), h('dd', {}, n)), pct = x => Math.round(x * 100) + '%';
  $('score').replaceChildren(fig(`${g.exact} of ${N}`, 'words recovered perfectly, never having heard one'), fig(pct(g.right), 'of all sounds right'), fig(pct(own.right), `right if you simply asked in ${townName(own.l.town, last)}, the most old-fashioned town left`));
  // one word, with its evidence
  const w = words[concept], truth = world.proto[concept].f, ok = spell(w.form) === spell(truth);
  $('answer').replaceChildren(
    h('div', { className: 'big' }, h('small', {}, `The linguist’s word for ${quote(concept)}`), '*', ...judged(w.form, truth)), sayButton(w.form),
    h('div', { className: 'sure', ariaLabel: 'How likely it thinks each sound is right' }, w.columns.filter(c => c.sound).map(c => h('span', { title: pct(c.chance) }, h('i', { style: `--p:${c.chance.toFixed(3)}` }), c.sound))),
    h('p', {}, `How likely it thinks each sound is right. It gives the whole word a ${pct(w.chance)} chance.`),
    h('div', { className: 'big' }, h('small', {}, 'What the first settlers said'), spell(truth)), sayButton(truth),
    h('p', {}, ok ? 'Exactly right.' : why(w, truth)));
  drawTree(w);
  $('wall').replaceChildren(...words.map((x, c) => {
    const p = world.proto[c].f, hit = spell(x.form) === spell(p);
    return h('button', { type: 'button', ariaPressed: String(c === concept), onclick: () => { pick(c); $('answer').scrollIntoView({ block: 'nearest' }); } }, h('small', {}, CONCEPTS[c].name), h('b', {}, '*', ...judged(x.form, p)), h('em', {}, hit ? 'exactly right' : `was ${spell(p)}`));
  }));
}
function why(w, truth) {
  const { study: { langs }, world, concept } = state, root = world.proto[concept].root, heirs = langs.filter(l => l.words[concept].root === root);
  if (!heirs.length) return 'It had no chance. Not one of these languages still uses the first word for this, so nothing was left to work from.';
  if (!w.from.some(l => langs[l].words[concept].root === root)) return `It followed the wrong family. ${heirs.length === 1 ? 'One language still has' : `${heirs.length} languages still have`} a descendant of the real word, but it trusted a later replacement.`;
  const seen = new Set(heirs.flatMap(l => l.words[concept].f)), lost = truth.filter(s => !seen.has(s) && !w.form.includes(s));
  return lost.length ? `The ${list([...new Set(lost)])} it missed ${new Set(lost).size > 1 ? 'are' : 'is'} no longer heard in this word in any of the ${heirs.length} languages that kept it.` : 'Every sound it needed was still there in some town. It weighed them wrongly.';
}

function drawTree(w) { // the family tree it drew, with this word's descendants lined up beside it
  const { study: { langs, tree }, world, map, concept } = state, last = world.history.length - 1, rows = [], ROW = 36;
  const place = (n, x) => { n.x = x + (n.span || 0); if (n.kids) { n.kids.forEach(k => place(k, n.x)); n.y = (n.kids[0].y + n.kids.at(-1).y) / 2; } else { n.y = rows.length * ROW + ROW / 2; rows.push(n); } return n; };
  tree.span = 0; place(tree, 0);
  const far = Math.max(...rows.map(r => r.x)), X = x => 1 + x / far * 36;
  const box = $('tree'), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); let d = '';
  svg.setAttribute('viewBox', `0 0 100 ${rows.length * ROW}`); svg.setAttribute('preserveAspectRatio', 'none');
  (function walk(n) { n.kids?.forEach(k => { d += `M${X(n.x)} ${n.y}V${k.y}H${X(k.x)}`; walk(k); }); })(tree);
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); p.setAttribute('vector-effect', 'non-scaling-stroke'); svg.append(p);
  box.replaceChildren(svg, ...rows.map(r => {
    const l = langs[r.leaf], own = w.from.includes(r.leaf), color = map.color(last, l.town), f = l.words[concept].f;
    return h('div', { className: 'row' }, h('div', { className: 'leaf' },
      h('button', { type: 'button', className: own ? '' : 'alien', style: `background:${color}`, ariaLabel: `Hear ${spell(f)}, from ${townName(l.town, last)}`, onclick: () => say(f, l.town) }, own ? w.columns.map(c => h('s', {}, c.seen[r.leaf] ?? '·')) : h('s', { style: 'width:auto' }, spell(f))),
      h('em', {}, townName(l.town, last) + (own ? '' : l.words[concept].root === world.proto[concept].root ? ', a cousin it missed' : ', unrelated'))));
  }));
}

// ---------------------------------------------------------------- the languages it cannot know about
const count = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
function renderDead() {
  const { world, dead, concept } = state, last = world.history.length - 1, bare = dead.filter(d => !d.words.length), shown = dead.slice(0, 12);
  if (!dead.length) return $('dead').replaceChildren(h('p', { className: 'lead' }, 'On this island every language has a descendant still alive. That is rare. Try another island.'));
  $('dead').replaceChildren(
    h('p', { className: 'lead' }, `Nothing in the linguist’s report says that anything is missing. But ${count(dead.length, 'other language')} ended on this island with no descendant left alive. From where the linguist stands there is no gap to notice, so it cannot even wonder about them.${bare.length ? ` ${bare.length === 1 ? 'One' : bare.length} of them did not leave behind a single word.` : ''}`),
    h('ul', { className: 'graves' }, shown.map(d => {
      const s = world.history[d.t][d.town], kept = d.words.slice(0, 3).map(w => [`its word for ${quote(w.c)}, `, h('b', {}, spell(w.now)), `, still said in ${count(w.towns, 'town')}`]);
      if (d.names.length) kept.push(d.names.length === 1 ? ['the name of one town, ', h('b', {}, townName(d.names[0], last))] : `the names of ${d.names.length} towns, whose people cannot say what they mean`);
      return h('li', {},
        h('h3', {}, cap(spell(s.lex[NAME].f))),
        h('p', {}, `Its line parted from all the survivors’ around ${Math.max(1, d.since) * STEP} and filled ${d.height > 1 ? `up to ${d.height} towns` : 'one town'}. ${d.plague ? 'Sickness took its last speakers' : 'Last spoken'} around ${d.t * STEP}. `, h('button', { type: 'button', className: 'link', onclick: () => { stop(); Object.assign(state, { t: d.t, town: d.town, law: undefined }); render(); scrollTo({ top: 0 }); } }, 'See it on the map')),
        h('p', {}, `Its word for ${quote(concept)}: `, sayButton(s.lex[concept].f, d.town, true)),
        kept.length ? h('div', {}, 'What is left:', h('ul', {}, kept.map(k => h('li', {}, k)))) : h('p', {}, 'Nothing is left.'));
    })),
    dead.length > shown.length ? h('p', {}, `And ${count(dead.length - shown.length, 'smaller language')}.`) : '');
}

// ---------------------------------------------------------------- one stone
async function bury() {
  const { world, study: s, map } = state, year = +$('carved').value, button = $('bury'), out = $('stoneSays'), t = Math.round(year / STEP), r = rng(world.seed * 31 + year);
  const town = r.pick(world.dry.filter(c => world.history[t][c.id])).id, lex = world.history[t][town].lex, carved = r.shuffle(CONCEPTS.map((_, i) => i)).slice(0, 20);
  button.disabled = true; out.replaceChildren(h('p', { className: 'status' }, 'The linguist starts again from the beginning…'));
  try {
    const res = await ask([...s.lists, lex.slice(0, N).map((w, c) => carved.includes(c) ? w.f : null)], world.seed);
    if (world !== state.world) return;
    const g = grade(res.words, world.proto), on = f => carved.filter(c => spell(f[c].form) === spell(world.proto[c].f)).length;
    const better = res.words.flatMap((w, c) => !carved.includes(c) && spell(w.form) === spell(world.proto[c].f) && spell(s.words[c].form) !== spell(world.proto[c].f) ? [CONCEPTS[c].name] : []);
    const worse = res.words.flatMap((w, c) => !carved.includes(c) && spell(w.form) !== spell(world.proto[c].f) && spell(s.words[c].form) === spell(world.proto[c].f) ? [CONCEPTS[c].name] : []);
    out.replaceChildren(h('div', { className: 'tablet' }, carved.map(c => spell(lex[c].f)).join(' · ')),
      h('p', { style: 'margin-top:1em' }, `Carved in ${townName(town, t)} in the year ${year}. Of the twenty words on it, the linguist now has ${on(res.words)} exactly right. It had ${on(s.words)} before.`),
      h('p', {}, better.length || worse.length ? `The stone also changed its mind about words that are not on it. ${better.length ? `Newly right: ${list(better.map(quote2))}. ` : ''}${worse.length ? `Newly wrong: ${list(worse.map(quote2))}. ` : ''}` : 'It changed nothing about the words that are not on it. ', `Overall it goes from ${s.grade.exact} perfect words to ${g.exact}.`));
  } catch (e) { console.error(e); out.replaceChildren(h('p', { className: 'status' }, 'The linguist could not read this stone. Try another year.')); }
  button.disabled = false;
}

// ---------------------------------------------------------------- starting up
function pick(c) { state.concept = c; $('concept').value = c; state.law = undefined; render(); renderDead(); if (state.study) renderStudy(); }
function open(seed) {
  stop();
  $('loading').hidden = false; $('map').style.display = 'none'; state.study = null;
  $('verdict').hidden = $('score').hidden = $('kind').hidden = true; $('study').hidden = false; $('study').textContent = 'The linguist is waiting for the island to be settled.';
  $('puzzle').replaceChildren(h('p', { className: 'status' }, 'Waiting for the linguist to finish.'));
  setTimeout(() => { // let the page paint before three thousand years go by
    const world = state.world = createWorld(seed);
    $('loading').hidden = true; $('map').style.display = '';
    Object.assign(state, { t: world.history.length - 1, law: undefined, map: drawMap($('map'), world, { onPick: id => { stop(); state.town = id; state.law = undefined; render(); } }) });
    state.town = world.landing;
    $('where').replaceChildren(...world.dry.map(c => [c.id, townName(c.id)]).sort((a, b) => a[1].localeCompare(b[1])).map(([id, name]) => h('option', { value: String(id) }, name)));
    const at = y => `left:${y / world.years * 100}%`;
    $('marks').replaceChildren(...world.events.map(e => h('i', { style: at(e.y) })), ...world.stones.map(s => h('i', { className: 'carving', style: at(s.y) })));
    state.dead = silenced(world);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { state.t = 0; play(50); } // watch it settle
    render(); renderDead(); study();
  }, 30);
}
$('concept').append(...CONCEPTS.map((c, i) => h('option', { value: String(i) }, c.name)));
$('concept').value = state.concept;
$('where').onchange = e => { stop(); state.town = +e.target.value; state.law = undefined; render(); };
$('concept').onchange = e => pick(+e.target.value);
$('year').oninput = e => { stop(); state.t = +e.target.value; render(); };
$('play').onclick = () => play();
$('island').onclick = () => { const s = 1 + Math.floor(Math.random() * 99999); history.replaceState(null, '', `#island-${s}`); open(s); };
$('carved').oninput = e => { $('carvedYear').textContent = e.target.value; };
$('bury').onclick = bury;
addEventListener('resize', () => state.map && render());
const seedIn = () => +(location.hash.match(/^#island-(\d+)$/)?.[1] || 0);
addEventListener('hashchange', () => { if (seedIn() && seedIn() !== state.world?.seed) open(seedIn()); });
open(seedIn() || 11);
document.fonts.ready.then(() => state.map && render());
showFindings($('findings')); showNotebook($('notebook'));
