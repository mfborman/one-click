// Before it sees the island, the linguist studies other islands whose histories are known.
// It counts what each sound turned into after 250 to 3000 years, in each kind of surrounding. Writes engine/craft.json.
import { writeFileSync } from 'node:fs';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { createWorld, rng } from '../engine/world.js';
import { N } from '../engine/concepts.js';
import { SEGS, dist, isV } from '../engine/sounds.js';
import { S, GAP, CTX, LAGS, ctx, ids, align } from '../engine/linguist.js';

const [first = 100000, worlds = 150] = process.argv.slice(2).map(Number), team = availableParallelism();
let counts = LAGS.flatMap(() => Array.from({ length: CTX }, () => new Float64Array(S * S)));
let prior = new Float64Array(S), drift = LAGS.map(() => [0, 0]), kept = Array.from({ length: N }, () => [0, 0]);

if (!isMainThread) for (let seed = first + workerData; seed < first + worlds; seed += team) {
  const w = createWorld(seed), r = rng(seed), now = w.history.at(-1), towns = r.shuffle(w.dry.filter(c => now[c.id])).slice(0, 12), Y = w.years;
  for (const p of w.proto) for (const s of ids(p.f)) prior[s]++;
  const seen = new Set();
  for (const t of towns) for (let c = 0; c < N; c++) {
    const word = now[t.id].lex[c];
    kept[c][0] += word.root === w.proto[c].root; kept[c][1]++;
    if (seen.has(word)) continue; seen.add(word);
    // walk back through the word's life, carrying each present sound's link to the older one
    const f = ids(word.f); let back = f.map((_, i) => i), lost = [], cur = word, li = 0;
    const record = () => {
      const old = ids(cur.f), T = counts.slice(li * CTX, li * CTX + CTX);
      back.forEach((o, i) => { T[ctx(f[i - 1], f[i + 1])][(o < 0 ? GAP : old[o]) * S + f[i]]++; });
      old.forEach((s, o) => { if (back.includes(o)) return; let at = f.length; for (let i = f.length - 1; i >= 0; i--) if (back[i] > o) at = i; T[ctx(f[at - 1], f[at])][s * S + GAP]++; });
      for (let i = 0; i <= f.length; i++) T[ctx(f[i - 1], f[i])][GAP * S + GAP]++;
      if (cur.root === word.root) { drift[li][0] += align(old, f).cost / Math.max(old.length, f.length); drift[li][1]++; }
    };
    for (; li < LAGS.length; li++) {
      while (cur.p && cur.y > Y - LAGS[li]) {
        const map = new Map(align(ids(cur.p.f), ids(cur.f)).pairs.filter(([a, b]) => a >= 0 && b >= 0).map(([a, b]) => [b, a]));
        back = back.map(o => o < 0 ? -1 : map.get(o) ?? -1); cur = cur.p;
      }
      if (cur.y > Y - LAGS[li]) break; // the word was not born yet
      record();
    }
  }
}
if (!isMainThread) { parentPort.postMessage([counts, prior, drift, kept]); process.exit(); }
const add = (a, b) => typeof a === 'number' ? a + b : a.map((x, i) => add(x, b[i]));
const parts = await Promise.all(Array.from({ length: team }, (_, k) => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: k, argv: process.argv.slice(2) }).on('message', ok).on('error', no))));
[counts, prior, drift, kept] = parts.reduce(add);
// smooth: a context leans on all contexts together, and those lean on plain resemblance
const like = new Float64Array(S * S);
for (let x = 0; x < S; x++) { let t = 0; for (let y = 0; y < S; y++) t += like[x * S + y] = x === GAP || y === GAP ? .02 : Math.exp(-7 * dist(SEGS[x], SEGS[y])); for (let y = 0; y < S; y++) like[x * S + y] /= t; }
const lean = (N, G, k) => { const M = new Float64Array(S * S); for (let x = 0; x < S; x++) { let t = k; for (let y = 0; y < S; y++) t += N[x * S + y]; for (let y = 0; y < S; y++) M[x * S + y] = (N[x * S + y] + k * G[x * S + y]) / t; } return M; };
const tables = LAGS.flatMap((_, l) => {
  const all = new Float64Array(S * S); for (let k = 0; k < CTX; k++) counts[l * CTX + k].forEach((v, i) => { all[i] += v; });
  const G = lean(all, like, 3); return Array.from({ length: CTX }, (_, k) => lean(counts[l * CTX + k], G, 25));
});
prior[GAP] = prior.reduce((s, x) => s + x, 0) * .12;
const total = prior.reduce((s, x) => s + x + .5, 0);
const share = kept.reduce((s, k) => s + k[0], 0) / kept.reduce((s, k) => s + k[1], 0), loss = -Math.log(share) / 3000;
// each table entry as one character: its log, in 90 steps. Small enough to ship to a browser.
const pack = M => Array.from(M, p => String.fromCharCode(35 + Math.min(89, Math.round(-Math.log(p) * 8)))).join('').replace(/\\/g, '~');
writeFileSync(new URL('../engine/craft.json', import.meta.url), JSON.stringify({
  worlds, prior: Array.from(prior, x => +((x + .5) / total).toFixed(5)), loss,
  rate: kept.map(([a, b]) => +(-Math.log(Math.min(.999, (a + .5) / (b + 1))) / 3000 / loss).toFixed(3)),
  drift: [[0, 0], ...LAGS.map((l, i) => [l, +(drift[i][0] / drift[i][1]).toFixed(4)])],
  tables: tables.map(pack),
}, null, 0));
console.error('kept', share.toFixed(3), 'drift', drift.map(d => (d[0] / d[1]).toFixed(3)).join(' '));
