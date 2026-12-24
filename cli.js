#!/usr/bin/env node
// Unattested, for agents and terminals.
//   node cli.js puzzle <seed> [languages=12] [words=60]              wordlists as JSON, no answers
//   node cli.js solve  <seed> [languages] [words]                    the built-in linguist's answers to that puzzle
//   node cli.js grade  <seed> <answers.json> [languages] [words]     marks {"water": "kati", ...} against what was really said
//   node cli.js life   <seed> <meaning> [town number]                the whole life of one word
import { readFileSync } from 'node:fs';
import { createWorld, survivors, biography, spell, rng, NAME } from './engine/world.js';
import { CONCEPTS, INDEX, N } from './engine/concepts.js';
import { LAWS, SEGS, tokenize } from './engine/sounds.js';
import { reconstruct, unpack, slips } from './engine/linguist.js';

const [cmd, seedArg, ...rest] = process.argv.slice(2), seed = Number(seedArg);
const fail = msg => { console.error(msg); process.exit(1); };
if (!['puzzle', 'solve', 'grade', 'life'].includes(cmd) || !Number.isInteger(seed)) fail(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 6).map(l => l.slice(3)).join('\n'));
const world = createWorld(seed);

function setup(languages = 12, words = 60) {
  const langs = survivors(world, +languages), asked = rng(seed).shuffle(CONCEPTS.map((_, i) => i)).slice(0, +words).sort((a, b) => a - b);
  return { langs, asked };
}
const print = x => console.log(JSON.stringify(x, null, 1));

if (cmd === 'puzzle') {
  const { langs, asked } = setup(...rest);
  print({
    task: 'These languages all descend from one lost language, spoken 3000 years ago. For each meaning, reconstruct the lost word. Sound changes are regular. Some words were borrowed, replaced, compounded or changed meaning, so not every word in a row is related. Answer with a JSON object from meaning to word, in IPA, using only the sounds listed.',
    sounds: SEGS.filter(s => !/^ə[ː\u0303]/.test(s)),
    languages: langs.map(l => spell(l.name)),
    words: Object.fromEntries(asked.map(c => [CONCEPTS[c].name, langs.map(l => spell(l.words[c].f))])),
  });
} else if (cmd === 'solve') {
  const { langs, asked } = setup(...rest), craft = unpack(JSON.parse(readFileSync(new URL('./engine/craft.json', import.meta.url))));
  const { words } = reconstruct(langs.map(l => asked.map(c => l.words[c].f)), { ...craft, rate: asked.map(c => craft.rate[c]) }, { r: rng(seed) });
  print(Object.fromEntries(words.map((w, i) => [CONCEPTS[asked[i]].name, spell(w.form)])));
} else if (cmd === 'grade') {
  const [file, ...size] = rest, { langs, asked } = setup(...size);
  let answers; try { answers = JSON.parse(readFileSync(file)); } catch (e) { fail(`Could not read answers from ${file}: ${e.message}`); }
  // judge words as they are written: t and ʃ that happened to meet are spelled like tʃ, and nobody could tell
  const mark = (get) => { let exact = 0, right = 0; const rows = asked.map(c => { const as = x => tokenize(spell(x)), truth = as(world.proto[c].f), f = as(get(c)), miss = Math.min(1, slips(f, truth) / truth.length); exact += !miss; right += 1 - miss; return { meaning: CONCEPTS[c].name, said: spell(truth), answer: spell(f), slips: slips(f, truth) }; }); return { exact, of: asked.length, sounds: +(right / asked.length).toFixed(3), rows }; };
  const read = c => { const a = answers[CONCEPTS[c].name]; if (!a) return []; try { return tokenize(String(a).replace(/^\*/, '')); } catch (e) { console.error(`${CONCEPTS[c].name}: ${e.message}`); return []; } };
  const best = langs.map(l => ({ language: spell(l.name), ...mark(c => l.words[c].f) })).reduce((a, b) => b.sounds > a.sounds ? b : a);
  const { rows, ...score } = mark(read);
  print({ ...score, mostOldFashionedLanguage: { language: best.language, exact: best.exact, sounds: best.sounds }, words: rows });
} else {
  const c = INDEX[rest[0]]; if (c === undefined) fail(`No word for "${rest[0]}". Try one of: ${CONCEPTS.map(x => x.name).join(', ')}`);
  const town = rest[1] === undefined ? survivors(world, 1)[0].town : +rest[1], s = world.history.at(-1)[town]; if (!s) fail(`Nobody lives at ${town}.`);
  print({ town: spell(s.lex[NAME].f), meaning: rest[0], life: biography(s.lex[c]).map(w => ({ year: w.y, word: spell(w.f), how: w.k === 'law' ? LAWS[world.marks[w.m].law].text : w.k })) });
}
