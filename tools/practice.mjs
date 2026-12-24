// After its apprenticeship the linguist sits practice islands where it can check its answers,
// and learns how much its own certainty is worth. Adds two pairs of numbers to engine/craft.json.
// Run after tools/apprentice.mjs: node tools/practice.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createWorld, survivors, rng } from '../engine/world.js';
import { reconstruct, unpack, ids, align, logit } from '../engine/linguist.js';
import { pool } from './pool.mjs';

const file = new URL('../engine/craft.json', import.meta.url), { humility, ...craft } = JSON.parse(readFileSync(file)), skill = unpack(craft);
const lived = await pool(import.meta.url, Array.from({ length: 40 }, (_, i) => 200000 + i), seed => {
  const w = createWorld(seed), { words } = reconstruct(survivors(w, 12).map(l => l.words.map(x => x.f)), skill, { r: rng(seed) }), word = [], sound = [];
  words.forEach((x, c) => {
    const truth = w.proto[c].f, said = x.columns.filter(q => q.sound);
    word.push([x.felt, +(x.form.join('') === truth.join(''))]);
    for (const [i, j] of align(ids(x.form), ids(truth)).pairs) if (i >= 0) sound.push([said[i].felt, +(j >= 0 && x.form[i] === truth[j])]);
  });
  return { word, sound };
});
function fit(pairs) { // the a and b for which 1 / (1 + e^-(a + b * logit(felt))) best foretells being right
  let a = 0, b = 1; const small = x => Math.max(-.3, Math.min(.3, x));
  for (let i = 0; i < 400; i++) {
    let g = 0, h = 0, p = 1e-6, q = 0, r = 1e-6;
    for (const [felt, right] of pairs) { const x = logit(felt), y = 1 / (1 + Math.exp(-(a + b * x))), v = y * (1 - y); g += y - right; h += (y - right) * x; p += v; q += v * x; r += v * x * x; }
    const d = p * r - q * q; a -= small((r * g - q * h) / d); b -= small((p * h - q * g) / d);
  }
  return [+a.toFixed(3), +b.toFixed(3)];
}
craft.humility = { word: fit(lived.flatMap(l => l.word)), sound: fit(lived.flatMap(l => l.sound)) };
writeFileSync(file, JSON.stringify(craft));
console.log(craft.humility);
