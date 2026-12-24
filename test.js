// node test.js
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LAWS, SEG, compile, tokenize } from './engine/sounds.js';
import { createWorld, survivors, biography, spell, rng, STEP } from './engine/world.js';
import { N } from './engine/concepts.js';
import { reconstruct, slips, unpack } from './engine/linguist.js';
import { speak } from './engine/voice.js';

const law = (text, word) => spell(compile(text)(tokenize(word)));
assert.equal(law('p t k > f θ x', 'pater'), 'faθer');                 // Grimm
assert.equal(law('p t k > b d g / V_V', 'kapita'), 'kabida');          // lenition
assert.equal(law('a o u > ɛ ø y / _(C)Y | _CCY', 'nokti'), 'nøkti');   // umlaut
assert.equal(law('V > +ː / _rC | _r# ; r > 0 / V_C | V_#', 'pater'), 'pateː'); // two steps, in order
assert.equal(law('V L > 2 1 / C_C', 'gard'), 'grad');                  // metathesis
assert.equal(law('ə > 0 / VC_CV', 'kaskətpa'), 'kaskətpa');            // context must really match
assert.deepEqual(tokenize('ã'), tokenize('a\u0303'));
assert.throws(() => tokenize('qat'));
for (const l of LAWS) for (const w of ['kapita', 'stainə', 'ŋgwolr', 'a', 'sʃtʃ']) assert(l.apply(tokenize(w)).every(s => SEG[s]) && l.apply(tokenize(w)).length, l.text);

const w = createWorld(11), again = createWorld(11), now = w.history.at(-1);
const all = x => JSON.stringify(x.history.at(-1).map(s => s && s.lex.map(v => spell(v.f))));
assert.equal(all(w), all(again), 'the same seed must give the same island');
assert.equal(w.history.length, w.years / STEP + 1);
let checked = 0;
for (const c of w.dry) if (now[c.id]) for (const word of now[c.id].lex) for (const v of biography(word)) if (v.k === 'law') { // every recorded change must follow from its law
  assert.equal(spell(LAWS[w.marks[v.m].law].apply(v.p.f)), spell(v.f)); checked++;
}
assert(checked > 10000);

const craft = unpack(JSON.parse(readFileSync(new URL('./engine/craft.json', import.meta.url))));
const langs = survivors(w, 12), lists = langs.map(l => l.words.map(x => x.f));
const { words } = reconstruct(lists, craft, { r: rng(11) });
const exact = words.filter((x, c) => spell(x.form) === spell(w.proto[c].f)).length;
const said = words.reduce((s, x) => s + x.chance, 0) / N, felt = words.reduce((s, x) => s + x.felt, 0) / N;
assert(words.every(x => x.chance > 0 && x.chance < 1 && x.columns.every(c => c.chance > 0 && c.chance < 1)) && said < felt, 'practice should have made it humbler');
assert.equal(words.length, N); assert(exact >= 90, `island 11 used to give 99 perfect words, now ${exact}`);
assert.equal(reconstruct([lists[0]], craft, { r: rng(1) }).words.length, N, 'one witness is thin evidence, not a crash');
assert.equal(slips(tokenize('pater'), tokenize('fate')), 2);

for (const l of langs) for (const x of l.words.slice(0, 20)) { const pcm = speak(x.f); assert(pcm.length > 2000 && pcm.every(Number.isFinite) && Math.max(...pcm) <= 1); }
console.log(`ok: ${LAWS.length} laws, ${checked} recorded changes replayed, ${exact} of ${N} words recovered on island 11`);
