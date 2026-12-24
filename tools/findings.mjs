// The experiments. Every world here (seeds 5001 and up, and 7001 and up for certainty) is one neither the linguist nor its author had seen before.
// node tools/findings.mjs [worlds] [experiment ...]  ->  site/findings.json (naming experiments reruns only those)
import { readFileSync, writeFileSync } from 'node:fs';
import { createWorld, survivors, languages, rng, STEP } from '../engine/world.js';
import { N } from '../engine/concepts.js';
import { SEG } from '../engine/sounds.js';
import { reconstruct, unpack, ids, slips, align } from '../engine/linguist.js';
import { silenced } from '../engine/silence.js';
import { pool } from './pool.mjs';

const craft = unpack(JSON.parse(readFileSync(new URL('../engine/craft.json', import.meta.url))));
const worlds = +(process.argv[2] || 40), FIRST = 5001, only = process.argv.slice(3), file = new URL('../site/findings.json', import.meta.url);
const forms = L => L.map(l => l.words.map(w => w.f));
const grade = (fs, truth, only = () => true) => { let n = 0, x = 0, e = 0; fs.forEach((f, c) => { if (!only(c)) return; const p = truth[c].f; n++; x += f.join('') === p.join(''); e += Math.min(1, slips(f, p) / p.length); }); return [x / n, 1 - e / n]; }; // [words exactly right, share of sounds right]
const best = (lists, truth) => lists.map(l => grade(l, truth)).reduce((a, b) => b[1] > a[1] ? b : a);
const study = (lists, seed, opt) => reconstruct(lists, craft, { r: rng(seed), ...opt }).words;
const DEPTHS = [500, 1000, 1500, 2000, 3000, 4000, 5000, 6000], COUNTS = [2, 3, 4, 6, 8, 12, 18, 24], STONES = [0, 250, 500, 1000, 1500, 2000, 2500], UPHEAVAL = [0, 1, 3];

const lab = {
  depth(seed) { // how far back can it see?
    const w = createWorld(seed, { years: 6000 });
    return DEPTHS.map(y => { const L = survivors(w, 12, y / STEP), F = forms(L); return { me: grade(study(F, seed).map(x => x.form), w.proto), best: best(F, w.proto), langs: L.length }; });
  },
  count(seed) { // how many witnesses does it take?
    const w = createWorld(seed), all = survivors(w, 24), out = { by: [], place: [] };
    for (const k of COUNTS) {
      if (all.length < k) { out.by.push(null); continue; }
      const F = forms(all.slice(0, k)), R = study(F, seed); out.by.push(grade(R.map(x => x.form), w.proto));
      if (k !== 12) continue;
      R.forEach((x, c) => {
        const p = w.proto[c].f;
        const pair = align(ids(p), ids(x.form)).pairs;
        for (const [i, j] of pair) if (i >= 0) out.place.push([i === 0 ? 0 : i === p.length - 1 ? 2 : 1, p[i], +(j >= 0 && x.form[j] === p[i])]);
      });
      // what a flawless linguist could still not know: roots nobody uses for that meaning any more
      out.gone = w.proto.filter((p, c) => !all.slice(0, k).some(l => l.words[c].root === p.root)).length / N;
      out.wrongRoot = R.filter((x, c) => !x.from.some(l => all[l].words[c].root === w.proto[c].root)).length / N;
      const truth = Array.from({ length: N }, (_, c) => { const m = new Map(); return all.slice(0, k).map(l => { const q = l.words[c].root; if (!m.has(q)) m.set(q, m.size); return m.get(q); }); });
      out.told = grade(study(F, seed, { sets: truth }).map(x => x.form), w.proto);
    }
    const now = w.history.at(-1), zone = [w.dry.filter(c => c.h < .5), w.dry.filter(c => c.h >= .5)], home = new Map(); languages(w).forEach((t, i) => t.forEach(id => home.set(id, i)));
    out.zones = zone.map(z => [z.length, new Set(z.map(c => home.get(c.id))).size]); // towns, languages: low ground, high ground
    out.border = zone.map(z => { let n = 0, d = 0; for (const c of z) for (const l of c.links) if (now[c.id] && now[l.to]) { n++; d += home.get(c.id) !== home.get(l.to); } return [n, d]; });
    return out;
  },
  stone(seed) { // what is one inscription worth, by age?
    const w = createWorld(seed), F = forms(survivors(w, 12)), carved = new Set(rng(seed).shuffle(Array.from({ length: N }, (_, i) => i)).slice(0, 20));
    return STONES.map(y => {
      const lists = [...F];
      if (y) { const h = w.history[y / STEP], t = rng(seed + y).pick(w.dry.filter(c => h[c.id])).id; lists.push(h[t].lex.slice(0, N).map((x, c) => carved.has(c) ? x.f : null)); }
      const f = study(lists, seed).map(x => x.form); return [grade(f, w.proto, c => carved.has(c)), grade(f, w.proto, c => !carved.has(c))];
    });
  },
  certainty(seed) { // does it know when it is wrong, and what is it wrong about?
    const w = createWorld(seed), L = survivors(w, 12), R = study(forms(L), seed), words = [], sounds = [], mixed = new Map(), slipsIn = [];
    R.forEach((x, c) => {
      const p = w.proto[c].f, heirs = L.map(l => l.words[c]).filter(q => q.root === w.proto[c].root), pair = (a, b, cost) => align(ids(a), ids(b), cost).pairs;
      words.push([x.felt, x.chance, +(x.form.join('') === p.join(''))]);
      const got = new Map(pair(p, x.form).map(([i, j]) => [i, x.form[j]])), kept = heirs.map(q => new Map(pair(p, q.f).map(([i, j]) => [i, q.f[j]])));
      if (heirs.length) p.forEach((s, i) => { // how many survivors keep this sound, did the linguist get it, did it say what some survivor says, and do they all say the same?
        const now = kept.map(k => k.get(i)); sounds.push([now.filter(k => k === s).length, +(got.get(i) === s), +now.includes(got.get(i)), +(now.length > 2 && now.every(k => k === now[0])), +(now.length > 2)]);
      });
      const wrong = pair(p, x.form, (a, b) => +(a !== b)).map(([i, j]) => `${p[i] ?? ''}>${x.form[j] ?? ''}`).filter(k => { const [a, b] = k.split('>'); return a !== b; });
      slipsIn.push(wrong); if (wrong.length <= p.length * .6) for (const k of wrong) mixed.set(k, (mixed.get(k) || 0) + 1); // more than that, and it followed another word altogether
    });
    const top = [...mixed].sort((a, b) => b[1] - a[1]), three = new Set(top.slice(0, 3).map(t => t[0])), sum = xs => xs.reduce((s, t) => s + t[1], 0);
    return { words, sounds, share: sum(top.slice(0, 3)) / sum(top), mended: slipsIn.filter(e => e.every(k => three.has(k))).length / N, top: top.slice(0, 2) };
  },
  silence(seed) { // what do dead languages leave?
    return silenced(createWorld(seed)).map(d => [d.words.length, d.names.length, d.height, +d.plague]);
  },
  upheaval(seed) { return UPHEAVAL.map(u => { const w = createWorld(seed, { upheaval: u }), F = forms(survivors(w, 12)); return { me: grade(study(F, seed).map(x => x.form), w.proto), best: best(F, w.proto), langs: languages(w).length }; }); },
};
const jobs = Object.keys(lab).filter(k => !only.length || only.includes(k)).flatMap(k => Array.from({ length: worlds }, (_, i) => [k, (k === 'certainty' ? 7001 : FIRST) + i]));
const mean = xs => xs.reduce((s, x) => s + x, 0) / xs.length;
const raw = await pool(import.meta.url, jobs, ([k, seed]) => lab[k](seed));
const of = k => raw.filter((_, i) => jobs[i][0] === k);
const stat = xs => { const m = mean(xs), sd = Math.sqrt(mean(xs.map(x => (x - m) ** 2)) * xs.length / (xs.length - 1)); return [+m.toFixed(4), +(1.96 * sd / Math.sqrt(xs.length)).toFixed(4)]; }; // mean, half-width of the 95% interval
const pairs = xs => ({ exact: stat(xs.map(x => x[0])), sounds: stat(xs.map(x => x[1])) });
const C = of('count'), D = of('depth'), T = of('stone'), U = of('upheaval'), Q = of('silence'), place = C.flatMap(c => c.place);
const share = xs => [+mean(xs.map(x => x[2])).toFixed(4), xs.length], kindOf = s => SEG[s].c ? SEG[s].manner : 'vowel';
const report = {
  depth: () => ({ depth: DEPTHS.map((y, i) => ({ years: y, me: pairs(D.map(d => d[i].me)), best: pairs(D.map(d => d[i].best)), langs: +mean(D.map(d => d[i].langs)).toFixed(1) })) }),
  count: () => ({
  count: COUNTS.map((k, i) => { const xs = C.map(c => c.by[i]).filter(Boolean); return { languages: k, worlds: xs.length, ...pairs(xs) }; }),
  place: ['first', 'middle', 'last'].map((name, i) => ({ name, right: share(place.filter(p => p[0] === i)) })),
  kind: ['nasal', 'stop', 'fricative', 'affricate', 'lateral', 'rhotic', 'glide', 'vowel'].map(name => ({ name, right: share(place.filter(p => kindOf(p[1]) === name)) })),
  gone: stat(C.filter(c => c.gone !== undefined).map(c => c.gone)), wrongRoot: stat(C.filter(c => c.told).map(c => c.wrongRoot)),
  told: { without: pairs(C.filter(c => c.told).map(c => c.by[5])), withTruth: pairs(C.filter(c => c.told).map(c => c.told)), gain: stat(C.filter(c => c.told).map(c => c.told[1] - c.by[5][1])) },
  mountains: ['low', 'high'].map((name, i) => ({ name, townsPerLanguage: +(C.reduce((s, c) => s + c.zones[i][0], 0) / C.reduce((s, c) => s + c.zones[i][1], 0)).toFixed(2), foreignNeighbours: stat(C.filter(c => c.border[i][0]).map(c => c.border[i][1] / c.border[i][0])) })),
  }),
  stone: () => ({ stone: STONES.map((y, i) => ({ year: y, on: pairs(T.map(t => t[i][0])), off: pairs(T.map(t => t[i][1])), gainOn: stat(T.map(t => t[i][0][1] - t[0][0][1])), gainOff: stat(T.map(t => t[i][1][1] - t[0][1][1])) })) }),
  upheaval: () => ({ upheaval: UPHEAVAL.map((u, i) => ({ wars: u, me: pairs(U.map(x => x[i].me)), best: pairs(U.map(x => x[i].best)), langs: stat(U.map(x => x[i].langs)) })) }),
  certainty: () => {
    const K = of('certainty'), all = K.flatMap(k => k.words), heard = K.flatMap(k => k.sounds), lost = heard.filter(x => !x[1]).length, m = (xs, i) => +mean(xs.map(x => x[i])).toFixed(3);
    const bins = i => Array.from({ length: 10 }, (_, b) => all.filter(x => Math.min(9, Math.floor(x[i] * 10)) === b)).filter(b => b.length >= 20).map(b => ({ said: m(b, i), right: m(b, 2), n: b.length }));
    return { certainty: { felt: bins(0), chance: bins(1), mean: { felt: m(all, 0), chance: m(all, 1), right: m(all, 2) },
      islands: K.map(k => [m(k.words, 2), m(k.words, 0), m(k.words, 1)]).sort((a, b) => a[0] - b[0]),
      kept: [[0, 0], [1, 1], [2, 3], [4, 12]].map(([lo, hi]) => { const g = heard.filter(x => x[0] >= lo && x[0] <= hi); return { by: lo === hi ? String(lo) : `${lo} to ${hi}`, sounds: +(g.length / heard.length).toFixed(3), right: m(g, 1), errors: +(g.filter(x => !x[1]).length / lost).toFixed(3) }; }),
      absent: (g => ({ echoed: m(g, 2), agreed: +(g.filter(x => x[3]).length / g.filter(x => x[4]).length).toFixed(3) }))(heard.filter(x => !x[0] && !x[1])), // wrong, and nobody had it to give
      confusions: { three: stat(K.map(k => k.share)), exact: stat(K.map(k => m(k.words, 2))), mended: stat(K.map(k => k.mended)), worst: K.map((k, i) => [7001 + i, +k.share.toFixed(2), k.top]).sort((a, b) => b[1] - a[1]).slice(0, 3) } } };
  },
  silence: () => { const all = Q.flat(), part = f => +(all.filter(f).length / all.length).toFixed(4); return { silence: { perIsland: stat(Q.map(q => q.length)), languages: all.length, nothing: part(d => !d[0] && !d[1]), namesOnly: part(d => !d[0] && d[1]), named: part(d => d[1]), plagueNothing: +(all.filter(d => d[3] && !d[0] && !d[1]).length / Math.max(1, all.filter(d => d[3]).length)).toFixed(4) } }; },
};
const out = { ...(only.length ? JSON.parse(readFileSync(file)) : {}), worlds, first: FIRST, ...Object.assign({}, ...[...new Set(jobs.map(j => j[0]))].map(k => report[k]())) };
writeFileSync(file, JSON.stringify(out, null, 1));
console.log(JSON.stringify(out));
