// The linguist. It is handed the wordlists of living languages and nothing else: no history, no map, no answer.
// What it knows about how sounds change it learned by studying other worlds (see tools/apprentice.mjs).
import { SEGS, isV, dist } from './sounds.js';

export const GAP = SEGS.length, S = GAP + 1;       // every sound, plus "nothing here"
const ID = Object.fromEntries(SEGS.map((s, i) => [s, i]));
export const ids = f => f.map(s => ID[s]);
export const LAGS = [250, 500, 1000, 2000, 3000];

// A sound's surroundings: what comes before it, and what comes after.
const KINDS = SEGS.map(s => !isV(s) ? 0 : /^[ieɛyø]/.test(s) ? 2 : 1); // 0 consonant, 1 vowel, 2 front vowel
export const CTX = 12;
export const ctx = (prev, next) => (prev === undefined || prev === GAP ? 0 : KINDS[prev] ? 1 : 2) * 4 + (next === undefined || next === GAP ? 0 : 1 + KINDS[next]);

// ---------------------------------------------------------------- lining two words up
const D = Array.from({ length: S }, (_, a) => Float64Array.from({ length: S }, (_, b) => a === b ? 0 : a === GAP || b === GAP ? .55 : dist(SEGS[a], SEGS[b])));
export function align(a, b, cost = (i, j) => D[i][j]) { // -> {cost, pairs: [[i|-1, j|-1]...]}
  const n = a.length, m = b.length, w = m + 1, T = new Float64Array((n + 1) * w);
  for (let i = 1; i <= n; i++) T[i * w] = T[(i - 1) * w] + cost(a[i - 1], GAP);
  for (let j = 1; j <= m; j++) T[j] = T[j - 1] + cost(GAP, b[j - 1]);
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++)
    T[i * w + j] = Math.min(T[(i - 1) * w + j - 1] + cost(a[i - 1], b[j - 1]), T[(i - 1) * w + j] + cost(a[i - 1], GAP), T[i * w + j - 1] + cost(GAP, b[j - 1]));
  const pairs = [];
  for (let i = n, j = m; i || j;) {
    const t = T[i * w + j];
    if (i && j && t === T[(i - 1) * w + j - 1] + cost(a[i - 1], b[j - 1])) pairs.push([--i, --j]);
    else if (i && t === T[(i - 1) * w + j] + cost(a[i - 1], GAP)) pairs.push([--i, -1]);
    else pairs.push([-1, --j]);
  }
  return { cost: T[n * w + m], pairs: pairs.reverse() };
}
export const slips = (a, b) => align(ids(a), ids(b), (i, j) => +(i !== j)).cost;                             // wrong, missing or extra sounds

// ---------------------------------------------------------------- step 1: which words are cousins?
// Two words are cousins if their sounds match in ways that keep recurring between the same two languages.
function cousinScores(A, B, r) {
  const order = A.flatMap((a, i) => a && B[i] ? [i] : []), n = order.length; // an inscription knows only a few words
  if (n < 2) return [];
  let score = (i, j) => D[i][j], real, chance;
  for (let pass = 0; pass < 3; pass++) {
    real = []; for (const i of order) real[i] = align(A[i], B[i], score); chance = [];
    for (let k = 1; k <= 4; k++) { const off = 1 + Math.floor(r() * (n - 1)); order.forEach((i, q) => { const j = order[(q + off) % n]; chance.push([i, j, align(A[i], B[j], score)]); }); }
    if (pass === 2) break;
    const seen = new Float64Array(S * S), luck = new Float64Array(S * S);
    const count = (t, a, b, al, w) => { for (const [i, j] of al.pairs) t[(i < 0 ? GAP : a[i]) * S + (j < 0 ? GAP : b[j])] += w; };
    const norm = (al, a, b) => al.cost / (.55 * Math.max(a.length, b.length));
    for (const i of order) if (norm(real[i], A[i], B[i]) < .75) count(seen, A[i], B[i], real[i], 1);
    for (const [i, j, al] of chance) count(luck, A[i], B[j], al, .25);
    const base = new Float64Array(S * S);
    for (let i = 0; i < S; i++) for (let j = 0; j < S; j++) {
      const k = i * S + j, odds = Math.log((seen[k] + .4) / (luck[k] + .4));   // a match seen often, and rarely by luck, is a law
      base[k] = Math.min(1.1, Math.max(0, D[i][j] * .75 + .18 - .16 * odds));
    }
    score = (i, j) => base[i * S + j];
  }
  const norm = (al, a, b) => al.cost / Math.max(a.length, b.length);
  const luck = chance.map(([i, j, al]) => norm(al, A[i], B[j])).sort((a, b) => a - b);
  const rank = x => { let lo = 0, hi = luck.length; while (lo < hi) { const m = lo + hi >> 1; luck[m] < x ? lo = m + 1 : hi = m; } return lo / luck.length; };
  return real.map((al, i) => rank(norm(al, A[i], B[i])));  // share of chance pairs that look at least this alike
}

export function cousins(lists, r, cut = .06) { // -> sets[concept][language] = label
  const L = lists.length, n = lists[0].length, p = {};
  for (let a = 0; a < L; a++) for (let b = a + 1; b < L; b++) p[a + ',' + b] = cousinScores(lists[a], lists[b], r);
  const sets = [];
  for (let c = 0; c < n; c++) {
    let groups = lists.flatMap((l, i) => l[c] ? [[i]] : []);
    for (;;) { // merge the two groups that look most alike on average, until none do
      let best = cut, at = null;
      for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) {
        let s = 0; for (const x of groups[i]) for (const y of groups[j]) s += p[Math.min(x, y) + ',' + Math.max(x, y)][c] ?? 1;
        s /= groups[i].length * groups[j].length;
        if (s < best) { best = s; at = [i, j]; }
      }
      if (!at) break;
      groups[at[0]] = groups[at[0]].concat(groups[at[1]]); groups.splice(at[1], 1);
    }
    const lab = Array(L); groups.forEach((g, k) => g.forEach(x => { lab[x] = k; })); sets.push(lab);
  }
  return sets;
}

// ---------------------------------------------------------------- step 2: the family tree
// Languages change at very different speeds, so first draw the tree without a top (neighbour joining) ...
function unrooted(lists, sets, craft) { // -> links[node] = Map(neighbour -> years of change); nodes below L are the languages
  const L = lists.length, n = lists[0].length, d = Array.from({ length: L }, () => Array(L).fill(0));
  for (let a = 0; a < L; a++) for (let b = a + 1; b < L; b++) {
    let same = 0, off = 0, both = 0;
    for (let c = 0; c < n; c++) if (lists[a][c] && lists[b][c] && ++both && sets[c][a] === sets[c][b]) { same++; off += align(lists[a][c], lists[b][c]).cost / Math.max(lists[a][c].length, lists[b][c].length); }
    const byWords = -Math.log(Math.max(.02, (same + .7) / (both + 1))) / craft.loss, bySounds = craft.yearsFor(off / Math.max(1, same));
    d[a][b] = d[b][a] = (byWords + bySounds * 2) / 3;
  }
  const links = Array.from({ length: L }, () => new Map()), join = (a, b, y) => { y = Math.max(25, y); links[a].set(b, y); links[b].set(a, y); };
  let live = links.map((_, i) => i);
  while (live.length > 2) {
    const sum = Object.fromEntries(live.map(i => [i, live.reduce((s, j) => s + d[i][j], 0)])), m = live.length;
    let low = Infinity, a, b;
    for (const i of live) for (const j of live) if (i < j) { const q = (m - 2) * d[i][j] - sum[i] - sum[j]; if (q < low) { low = q; a = i; b = j; } }
    const u = links.length, la = d[a][b] / 2 + (sum[a] - sum[b]) / (2 * (m - 2)); links.push(new Map()); d.push([]);
    join(a, u, la); join(b, u, d[a][b] - la);
    for (const k of live) d[u][k] = d[k][u] = (d[a][k] + d[b][k] - d[a][b]) / 2; d[u][u] = 0;
    live = live.filter(i => i !== a && i !== b).concat(u);
  }
  join(live[0], live[1], d[live[0]][live[1]]);
  return links;
}
function hang(links, L, [a, b], t) { // hold the tree up by a point on the edge a-b
  const grow = (n, from, span) => n < L ? { leaf: n, span } : { span, kids: [...links[n]].filter(([m]) => m !== from).map(([m, y]) => grow(m, n, y)) };
  const y = links[a].get(b); return { kids: [grow(a, b, Math.max(25, y * t)), grow(b, a, Math.max(25, y * (1 - t)))] };
}
const edges = links => links.flatMap((m, a) => [...m.keys()].filter(b => b > a).map(b => [a, b]));
// ... then find the top. Sounds change in one direction more than the other (p turns into f, f hardly ever into p),
// so only from the right starting point do all the changes run downhill.
const wordsFit = (tree, sets, craft) => sets.reduce((q, lab, c) => q + Math.log(oldest(tree, lab, craft.loss * craft.rate[c]).total), 0);
function findRoot(links, L, columns, sets, craft) { // columns: matching sounds, as lined up on a rough tree
  const flat = new Map(), table = y => { y = Math.round(Math.max(50, y) / 50) * 50; let M = flat.get(y); if (!M) { M = new Float64Array(S * S); for (let k = 0; k < CTX; k++) craft.table(y, k).forEach((p, i) => { M[i] += p / CTX; }); flat.set(y, M); } return M; };
  const all = edges(links), spots = [0, .5, 1], score = all.map(() => spots.map(() => 0));
  for (const at of columns) {
    const memo = new Map();
    const gather = (n, from) => { // what everything on n's side says about the sound at n; null when it says nothing
      const key = n * 64 + from; if (memo.has(key)) return memo.get(key);
      let v = null;
      if (n < L) { if (at[n] !== undefined) { v = new Float64Array(S); v[at[n]] = 1; } }
      else for (const [m, y] of links[n]) if (m !== from) { const u = gather(m, n); if (u) { const w = through(table(y), u); if (!v) v = w; else for (let x = 0; x < S; x++) v[x] *= w[x]; } }
      memo.set(key, v); return v;
    };
    all.forEach(([a, b], e) => {
      const A = gather(a, b), B = gather(b, a), y = links[a].get(b);
      spots.forEach((t, k) => { const u = A && through(table(y * t), A), v = B && through(table(y * (1 - t)), B); let s = 0; for (let x = 0; x < S; x++) s += craft.prior[x] * (u ? u[x] : 1) * (v ? v[x] : 1); score[e][k] += Math.log(s + 1e-300); });
    });
  }
  const options = all.flatMap((e, i) => spots.map((t, k) => { const T = hang(links, L, e, t); return { T, s: score[i][k] + wordsFit(T, sets, craft) }; }));
  return options.reduce((a, b) => b.s > a.s ? b : a).T;
}

// ---------------------------------------------------------------- step 3: which family of cousins is the original word?
function oldest(tree, labels, rate) { // chance that each label was the one at the root
  const K = 40, k = Math.max(...labels.filter(l => l !== undefined)) + 1;
  const up = node => {
    if (node.kids) { const [a, b] = node.kids.map(c => { const v = up(c), stay = Math.exp(-rate * c.span), sum = v.reduce((s, x) => s + x, 0); return v.map(x => stay * x + (1 - stay) * sum / K); }); return a.map((x, i) => x * b[i]); }
    const own = labels[node.leaf]; return Array.from({ length: k }, (_, i) => own === undefined ? 1 : +(own === i));
  };
  const v = up(tree), t = v.reduce((s, x) => s + x, 0);
  return { odds: v.map(x => x / t), total: t };
}

// ---------------------------------------------------------------- step 4: run the sound changes backwards
const prune = (tree, keep) => { // the part of the tree that leads to the languages in keep
  if (!tree.kids) return keep.has(tree.leaf) ? { leaf: tree.leaf, span: tree.span, id: tree.id } : null;
  const kids = tree.kids.map(k => prune(k, keep)).filter(Boolean);
  if (!kids.length) return null;
  if (kids.length === 1) return { ...kids[0], span: kids[0].span + (tree.span || 0) };
  return { kids, span: tree.span, id: tree.id };
};
const best = (v, prior) => { let b = 0, m = -1; for (let i = 0; i < S; i++) { const x = v[i] * prior[i]; if (x > m) { m = x; b = i; } } return b; };

function through(M, v) { // how well each sound at the top of a branch explains what is known at the bottom
  const out = new Float64Array(S); let top = 0;
  for (const x of v) if (x > top) top = x;
  for (let y = 0; y < S; y++) { const w = v[y]; if (w > top * 1e-7) for (let x = 0, o = y; x < S; x++, o += S) out[x] += M[o] * w; }
  return out;
}

// First pass: line up all the cousins at once, joining neighbours on the tree before strangers.
function lineUp(tree, forms, craft, prior) { // -> columns: [{leaf: sound|GAP}...]
  const visit = node => {
    if (!node.kids) return { cols: forms[node.leaf].map(s => { const v = new Float64Array(S); v[s] = 1; return { v, s, at: { [node.leaf]: s } }; }), none: (() => { const v = new Float64Array(S); v[GAP] = 1; return v; })(), leaves: [node.leaf] };
    const side = node.kids.map(k => {
      const n = visit(k), shown = n.cols.filter(c => c.s !== GAP), up = [], gaps = [];
      let i = 0;
      for (const c of n.cols) { const pv = shown[i - 1]?.s, nx = c.s === GAP ? shown[i]?.s : shown[i + 1]?.s; up.push(through(craft.table(k.span, ctx(pv, nx)), c.v)); if (c.s !== GAP) i++; }
      for (let j = 0; j <= n.cols.length; j++) { const l = n.cols.slice(0, j).filter(c => c.s !== GAP).at(-1)?.s, rr = n.cols.slice(j).find(c => c.s !== GAP)?.s; gaps.push(through(craft.table(k.span, ctx(l, rr)), n.none)); }
      return { ...n, up, gaps };
    });
    const [A, B] = side, n = A.cols.length, m = B.cols.length, w = m + 1, T = new Float64Array((n + 1) * w).fill(-Infinity), from = new Uint8Array((n + 1) * w);
    const fit = (u, v) => { let s = 0; for (let x = 0; x < S; x++) s += prior[x] * u[x] * v[x]; return Math.log(s + 1e-300); };
    T[0] = 0;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const k = i * w + j; if (!k) continue;
      const a = i && j ? T[k - w - 1] + fit(A.up[i - 1], B.up[j - 1]) : -Infinity, b = i ? T[k - w] + fit(A.up[i - 1], B.gaps[j]) : -Infinity, c = j ? T[k - 1] + fit(A.gaps[i], B.up[j - 1]) : -Infinity;
      if (a >= b && a >= c) { T[k] = a; from[k] = 0; } else if (b >= c) { T[k] = b; from[k] = 1; } else { T[k] = c; from[k] = 2; }
    }
    const cols = [], blank = ls => Object.fromEntries(ls.map(l => [l, GAP]));
    for (let i = n, j = m; i || j;) {
      const f = from[i * w + j], u = f === 2 ? A.gaps[i] : A.up[i - 1], v = f === 1 ? B.gaps[j] : B.up[j - 1];
      const val = u.map((x, k) => x * v[k]), top = Math.max(...val);
      const c = { v: val.map(x => x / top), at: { ...(f === 2 ? blank(A.leaves) : A.cols[i - 1].at), ...(f === 1 ? blank(B.leaves) : B.cols[j - 1].at) } };
      c.s = best(c.v, prior); cols.push(c);
      if (f !== 2) i--; if (f !== 1) j--;
    }
    return { cols: cols.reverse(), none: A.gaps[0].map((x, k) => x * B.gaps[0][k]), leaves: [...A.leaves, ...B.leaves] };
  };
  return visit(tree).cols.map(c => c.at);
}

function chosen(tree, labels, c, lists, craft) { // the likeliest original word's descendants, lined up
  const { odds } = oldest(tree, labels, craft.loss * craft.rate[c]), pick = odds.indexOf(Math.max(...odds));
  const keep = new Set(labels.flatMap((l, i) => l === pick ? [i] : [])), forms = lists.map(l => l[c]);
  return { p: odds[pick], keep: [...keep], cols: lineUp(prune(tree, keep), forms, craft, craft.prior) };
}

// Then: guess the ancestor, see which changes each branch must have made, trust the ones that keep happening, guess again.
export function reconstruct(lists, craft, { rounds = 2, trust = 25, r = Math.random, sets, tree, onStep } = {}) {
  if (lists.length === 1) lists = [lists[0], lists[0]]; // a lone witness has only itself to agree with
  lists = lists.map(l => l.map(f => f && ids(f)));
  sets ??= cousins(lists, r);
  const n = lists[0].length, branches = [];
  if (!tree) { // line the words up on a rough tree, use that to find the root, then line them up again
    const links = unrooted(lists, sets, craft), draft = hang(links, lists.length, edges(links).reduce((a, b) => links[b[0]].get(b[1]) > links[a[0]].get(a[1]) ? b : a), .5);
    tree = findRoot(links, lists.length, sets.flatMap((lab, c) => chosen(draft, lab, c, lists, craft).cols), sets, craft);
  }
  (function number(node) { node.id = branches.length; branches.push(node); node.kids?.forEach(number); })(tree);
  const jobs = Array.from({ length: n }, (_, c) => {
    return { c, sub: tree, ...chosen(tree, sets[c], c, lists, craft) };
  });
  let prior = craft.prior, local = new Map(), out;
  const near = (cols, id, i, d) => { for (let j = i + d; j >= 0 && j < cols.length; j += d) { const s = cols[j].guess[id]; if (s !== GAP) return s; } };
  // to begin with, take every ancestor's word to look like the average of its descendants, so each sound has a neighbourhood
  for (const j of jobs) j.cols = j.cols.map(at => { const guess = {}; for (const node of branches) { const v = Float64Array.from(craft.prior, x => x * .01); for (const l of leaves(node)) if (at[l] !== undefined) v[at[l]]++; guess[node.id] = best(v, ONE); } return { at, guess }; });
  for (let round = 0; round <= rounds; round++) {
    const counts = branches.map(() => new Map()), tally = new Float64Array(S);
    const table = (node, k) => local.get(node.id * CTX + k) || craft.table(node.span, k);
    out = jobs.map(job => {
      const post = job.cols.map((col, i) => {
        const next = {};
        // Upwards: k.v is what everything below k says about the sound at k (null: silent), k.up is what that says one node higher.
        const up = node => {
          if (!node.kids) { const s = col.at[node.leaf]; if (s === undefined) return null; const v = new Float64Array(S); v[s] = 1; next[node.id] = s; return v; }
          let v = null;
          for (const k of node.kids) {
            k.v = up(k); if (!k.v) continue;
            k.k = ctx(near(job.cols, k.id, i, -1), near(job.cols, k.id, i, 1));
            k.M = table(k, k.k); k.up = through(k.M, k.v);
            if (!v) v = Float64Array.from(k.up); else for (let x = 0; x < S; x++) v[x] *= k.up[x];
          }
          return v && scale(v);
        };
        // Downwards: tell each branch what the rest of the family thinks, and note which changes it probably made.
        const down = (node, above) => {
          const told = node.kids.filter(k => k.v);
          for (const k of told) {
            const top = Float64Array.from(above); for (const o of told) if (o !== k) for (let x = 0; x < S; x++) top[x] *= o.up[x];
            scale(top);
            let N = counts[k.id].get(k.k); if (!N) counts[k.id].set(k.k, N = new Float64Array(S * S));
            const bottom = new Float64Array(S), cell = []; let sum = 0;
            for (let x = 0; x < S; x++) if (top[x] > 1e-7) for (let y = 0, o = x * S; y < S; y++, o++) {
              const q = top[x] * k.M[o], both = q * k.v[y]; bottom[y] += q;
              if (both > 1e-9) { cell.push(o, both); sum += both; }
            }
            for (let q = 0; q < cell.length; q += 2) N[cell[q]] += cell[q + 1] / sum;
            if (k.kids) { next[k.id] = best(k.v, bottom); down(k, scale(bottom)); }
          }
        };
        const v = up(tree), p = v.map((x, s) => x * prior[s]), t = p.reduce((s, x) => s + x, 0);
        for (let x = 0; x < S; x++) { p[x] /= t; tally[x] += p[x]; }
        next[tree.id] = best(p, ONE);
        down(tree, prior);
        return { p, next };
      });
      job.cols.forEach((col, i) => { col.guess = post[i].next; });
      const cols = post.map(({ p }, i) => { const s = best(p, ONE); return { sound: s === GAP ? null : SEGS[s], sure: p[s], p, seen: job.cols[i].at }; });
      return { concept: job.c, sure: job.p, from: job.keep, columns: cols, form: cols.filter(c => c.sound).map(c => c.sound) };
    });
    onStep?.(round, out);
    if (round === rounds) break;
    for (const node of branches) if (node !== tree) {
      const seen = counts[node.id]; if (!seen.size) continue;
      node.span = SPANS.map(y => { let s = 0; for (const [k, N] of seen) { const M = craft.table(y, k); for (let i = 0; i < N.length; i++) if (N[i] > 1e-4) s += N[i] * Math.log(M[i]); } return [s, y]; }).reduce((a, b) => b[0] > a[0] ? b : a)[1];
      for (const [k, N] of seen) { // this branch's own sound laws: what it showed, leaning on general experience where it showed little
        const G = craft.table(node.span, k), M = new Float64Array(S * S);
        for (let x = 0; x < S; x++) { let t = trust; for (let y = 0; y < S; y++) t += N[x * S + y]; for (let y = 0; y < S; y++) M[x * S + y] = (N[x * S + y] + trust * G[x * S + y]) / t; }
        local.set(node.id * CTX + k, M);
      }
    }
    const total = tally.reduce((s, x) => s + x, 0);
    prior = craft.prior.map((g, x) => (tally[x] + 40 * g) / (total + 40)); // and this language's own stock of sounds
  }
  // What it feels sure of, and what that has been worth on islands where it could check (see tools/practice.mjs).
  for (const w of out) {
    w.felt = w.columns.reduce((s, c) => s * c.sure, w.sure);
    w.chance = humbled(w.felt, craft.humility?.word);
    for (const c of w.columns) { c.felt = c.sure * w.sure; c.chance = humbled(c.felt, craft.humility?.sound); }
  }
  return { words: out, sets, tree };
}
export const logit = p => { p = Math.min(1 - 1e-4, Math.max(1e-4, p)); return Math.log(p / (1 - p)); };
const humbled = (p, [a, b] = [0, 1]) => 1 / (1 + Math.exp(-(a + b * logit(p))));
const leaves = node => node.kids ? node.kids.flatMap(leaves) : [node.leaf];
const SPANS = [50, 150, 300, 500, 800, 1200, 1700, 2300, 3000];
const scale = v => { let t = 0; for (const x of v) if (x > t) t = x; if (t) for (let i = 0; i < v.length; i++) v[i] /= t; return v; };
const ONE = new Float64Array(S).fill(1);

// ---------------------------------------------------------------- what an apprenticeship leaves behind
export function craftFrom({ tables, prior, loss, rate, drift, humility }) { // tables[lag * CTX + ctx]: Float64Array(S*S), rows sum to 1
  const memo = new Map();
  return {
    prior, loss, rate, humility,
    yearsFor(d) { for (let i = 1; i < drift.length; i++) if (d <= drift[i][1]) { const [[y0, d0], [y1, d1]] = [drift[i - 1], drift[i]]; return y0 + (y1 - y0) * (d - d0) / (d1 - d0); } return drift.at(-1)[0]; },
    table(years, k) {
      const y = Math.round(Math.min(3000, Math.max(50, years)) / 50) * 50, key = y * CTX + k;
      let M = memo.get(key);
      if (!M) {
        // between two studied time spans, blend; below the shortest, blend with "nothing changed"
        const i = LAGS.findIndex(l => l >= y), t = i ? (y - LAGS[i - 1]) / (LAGS[i] - LAGS[i - 1]) : y / LAGS[0], hi = tables[i * CTX + k], lo = i ? tables[(i - 1) * CTX + k] : null;
        M = new Float64Array(S * S);
        for (let x = 0; x < S; x++) for (let z = 0; z < S; z++) M[x * S + z] = t * hi[x * S + z] + (1 - t) * (lo ? lo[x * S + z] : +(x === z));
        memo.set(key, M);
      }
      return M;
    },
  };
}
export function unpack(j) { // engine/craft.json -> craft
  const tables = j.tables.map(t => {
    const M = Float64Array.from(t, ch => Math.exp(-(ch === '~' ? 57 : ch.charCodeAt(0) - 35) / 8));
    for (let x = 0; x < S; x++) { let s = 0; for (let y = 0; y < S; y++) s += M[x * S + y]; for (let y = 0; y < S; y++) M[x * S + y] /= s; }
    return M;
  });
  return craftFrom({ ...j, prior: Float64Array.from(j.prior), tables });
}
