// An island, one boat, three thousand years.
import { SEG, SEGS, isV, dist, LAWS } from './sounds.js';
import { CONCEPTS, INDEX, N, RHYME, PLACE } from './concepts.js';

export const STEP = 25;               // years per step
export const DIM = N, NAME = N + 1, SONG = N + 2; // extra slots after the vocabulary: the "little" suffix, the town's name, the rhyme
const SLOTS = SONG + RHYME.length;

export function rng(seed) { // mulberry32
  let a = seed >>> 0;
  const r = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  r.int = n => Math.floor(r() * n);
  r.pick = xs => xs[r.int(xs.length)];
  r.weighted = (xs, w) => { let t = r() * w.reduce((s, x) => s + x, 0); for (let i = 0; i < xs.length; i++) if ((t -= w[i]) < 0) return xs[i]; return xs[xs.length - 1]; };
  r.shuffle = xs => { const o = [...xs]; for (let i = o.length - 1; i > 0; i--) { const j = r.int(i + 1);[o[i], o[j]] = [o[j], o[i]]; } return o; };
  return r;
}

// ---------------------------------------------------------------- the island
export const W = 1000, H = 720;
function noise(r) {
  const g = Array.from({ length: 1024 }, () => r());
  const at = (x, y) => g[(x * 73 + y * 151 + (x * y) % 7 * 13) & 1023], s = t => t * t * (3 - 2 * t);
  const one = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = s(x - i), v = s(y - j); return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
  return (x, y, oct = 4) => { let a = .5, f = 1, t = 0, m = 0; for (let o = 0; o < oct; o++, a /= 2, f *= 2.03) { t += a * one(x * f + 31 * o, y * f + 17 * o); m += a; } return t / m; };
}
function land(r) {
  const n1 = noise(r), n2 = noise(r), tilt = r() * Math.PI, cx = Math.cos(tilt), sy = Math.sin(tilt);
  const height = (x, y) => {
    const u = (x - W / 2) / (W / 2), v = (y - H / 2) / (H / 2);
    const fall = Math.max(Math.hypot(u, v) * .92, Math.abs(u), Math.abs(v));
    const ridge = Math.max(0, 1 - Math.abs(u * cx + v * sy + (n2(x / 260, y / 260) - .5) * 1.1) * 2.6);
    return n1(x / 210, y / 210, 5) * 1.25 - .06 - fall ** 2.2 * .95 + ridge * .34 * (1 - fall ** 2);
  };
  // jittered grid of places, each one's territory cut out of the sheet by its neighbours
  const S = 46, sites = [];
  for (let gy = 0, y = S / 2; y < H; y += S * .87, gy++) for (let x = S / 2 + (gy % 2) * S / 2; x < W; x += S)
    sites.push({ x: x + (r() - .5) * S * .62, y: y + (r() - .5) * S * .62 });
  const cells = sites.map((s, i) => {
    let poly = [[0, 0, -1], [W, 0, -1], [W, H, -1], [0, H, -1]]; // each vertex carries the neighbour across the edge that starts there
    for (const [j, o] of sites.entries()) {
      const dx = o.x - s.x, dy = o.y - s.y;
      if (j === i || dx * dx + dy * dy > 26000) continue;
      const k = (o.x * o.x + o.y * o.y - s.x * s.x - s.y * s.y) / 2, side = p => p[0] * dx + p[1] * dy - k, out = [];
      for (let a = 0; a < poly.length; a++) {
        const p = poly[a], q = poly[(a + 1) % poly.length], sp = side(p), sq = side(q);
        if (sp <= 0) out.push(p);
        if (sp <= 0 !== sq <= 0) { const t = sp / (sp - sq); out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1]), sp <= 0 ? j : p[2]]); }
      }
      poly = out;
    }
    return { id: i, x: s.x, y: s.y, h: height(s.x, s.y), poly, near: [...new Set(poly.map(p => p[2]))].filter(j => j >= 0) };
  });
  for (const c of cells) c.land = c.h > .2;
  for (const c of cells) { if (c.land && !c.near.some(j => cells[j].land)) c.lonely = true; }
  for (const c of cells) if (c.lonely) c.land = false; // single-cell islets go under; there would be nobody to talk to
  const dry = cells.filter(c => c.land);
  for (const c of dry) { c.coast = c.near.some(j => !cells[j].land); c.flow = 1; c.links = []; }
  // rivers: water leaves each place by its lowest neighbour
  for (const c of [...dry].sort((a, b) => b.h - a.h)) {
    if (c.coast) continue;
    const low = c.near.map(j => cells[j]).reduce((a, b) => b.h < a.h ? b : a);
    if (low.h < c.h) { c.down = low.id; low.flow += c.flow; }
  }
  for (const c of dry) { const up = dry.filter(d => d.down === c.id); c.river = c.flow >= 4 && (c.down !== undefined || up.some(d => d.flow >= 3)); }
  // how easily talk crosses each border
  const link = (a, b, ease) => { a.links.push({ to: b.id, ease }); b.links.push({ to: a.id, ease }); };
  for (const a of dry) for (const j of a.near) if (j > a.id && cells[j].land) {
    const b = cells[j], high = Math.max(a.h, b.h);
    const along = a.down === b.id && b.flow >= 4 || b.down === a.id && a.flow >= 4;
    link(a, b, Math.min(1, Math.max(.06, 1 - Math.max(0, high - .48) * 3.2) * (along ? 1.3 : .85)));
  }
  // separate islands: join each to the rest by its shortest crossing
  const part = new Map();
  const flood = () => { part.clear(); let k = 0; for (const c of dry) if (!part.has(c.id)) { const q = [c]; part.set(c.id, k); while (q.length) for (const l of q.pop().links) if (!part.has(l.to)) { part.set(l.to, k); q.push(cells[l.to]); } k++; } return k; };
  while (flood() > 1) {
    let best = null;
    for (const a of dry) for (const b of dry) if (part.get(a.id) < part.get(b.id)) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (!best || d < best.d) best = { a, b, d }; }
    link(best.a, best.b, .05); best.a.ferry = best.b.id;
  }
  return { cells, dry, height };
}

// ---------------------------------------------------------------- words
// A word remembers the word it used to be: {f: sounds, p: previous word, k: what happened, y: year, root, ...}
let roots = 0;
const word = (f, k, y, more) => ({ f, k, y, p: null, root: ++roots, ...more });
const after = (p, f, k, y, more) => ({ f, k, y, p, root: p.root, ...more });

function motherTongue(r) {
  const some = (xs, p) => xs.split(' ').filter(() => r() < p);
  const cons = ['p', 't', 'k', 'm', 'n', 's', ...some('b d g', .6), ...some('l r', .8), ...some('w j', .75), ...some('h x ʃ tʃ ŋ f ʔ', .25)];
  if (!cons.includes('l') && !cons.includes('r')) cons.push('r');
  const vow = ['a', 'i', 'u', ...(r() < .75 ? ['e', 'o'] : []), ...(r() < .4 ? ['aː', 'iː', 'uː'] : [])];
  const weight = xs => { const w = r.shuffle(xs).map((x, i) => [x, 1 / (i + 2.5)]); return () => r.weighted(w.map(a => a[0]), w.map(a => a[1])); };
  const onset = weight(cons), vowel = weight(vow), coda = weight(cons.filter(c => 'n m s r l t k'.split(' ').includes(c)));
  const closed = .15 + r() * .4, long = .15 + r() * .3;
  const syllable = first => [...(first && r() < .12 ? [] : [onset()]), vowel(), ...(r() < closed ? [coda()] : [])];
  return (syl = r() < long ? 3 : r() < .82 ? 2 : 1) => Array.from({ length: syl }, (_, i) => syllable(i === 0)).flat().filter((s, i, w) => s !== w[i - 1]);
}

const sample = r => r() * 2 - 1;

// ---------------------------------------------------------------- history
export function createWorld(seed, { years = 3000, laws = 1, words = 1, upheaval = 1 } = {}) {
  const r = rng(seed), { cells, dry, height } = land(r), steps = Math.round(years / STEP);
  const events = [], marks = []; // events: things worth telling. marks: innovations a town's speech can carry
  const mark = m => { m.id = marks.length; m.vec = [sample(r), sample(r), sample(r)]; m.towns = []; marks.push(m); return m; };
  const state = Array(cells.length).fill(null); // town id -> {lex, marks}; never edited in place, so history can keep old ones
  const history = [];
  let year = 0;

  // ---- the first boat
  const make = motherTongue(r), seen = new Set(), lex = Array(SLOTS);
  for (let i = 0; i < N; i++) { let f; do f = make(); while (f.length < 2 || seen.has(f.join(''))); seen.add(f.join('')); lex[i] = word(f, 'root', 0, { of: i }); }
  { const f = make(1); lex[DIM] = word(f.length > 1 ? f : [...f, 'a'], 'root', 0); }
  RHYME.forEach((c, i) => { lex[SONG + i] = lex[c]; });
  const proto = lex.slice(0, N);
  const mouths = dry.filter(c => c.coast && c.links.length > 2).sort((a, b) => b.flow - a.flow);
  const landing = r.pick(mouths.slice(0, 5));

  function nameFor(cell, lex) {
    const kinds = [...(cell.coast ? PLACE.coast : []), ...(cell.river ? [...PLACE.river, ...PLACE.river] : []), ...(cell.h > .55 ? PLACE.high : PLACE.low)];
    const parts = [INDEX[r.pick(PLACE.any)], INDEX[r.pick(kinds)]];
    return word(parts.flatMap(p => lex[p].f).filter((s, i, w) => s !== w[i - 1]), 'name', year, { parts: parts.map(p => ({ c: p, w: lex[p] })) });
  }
  function settle(cell, from) {
    const src = from ? state[from.id].lex : lex, l = src.slice();
    l[NAME] = nameFor(cell, src);
    state[cell.id] = { lex: l, marks: from ? state[from.id].marks : new Set(), since: year, line: { from: from && state[from.id].line, y: year } }; // line: whose speech this town's speech continues
  }
  settle(landing, null);
  events.push({ y: 0, k: 'landing', at: landing.id });

  // two towns understand each other less with every innovation only one of them made
  const gaps = new WeakMap(); // speech states never change once made, so a comparison is made once
  function gap(a, b) {
    let g = gaps.get(a); if (!g) gaps.set(a, g = new Map());
    let n = g.get(b);
    if (n === undefined) { let both = 0; for (const m of a.marks) if (b.marks.has(m)) both++; g.set(b, n = a.marks.size + b.marks.size - 2 * both); }
    return n;
  }
  const kin = (a, b) => a === b ? 1 : Math.exp(-gap(a, b) / 26);

  const carry = (cell, m, lex) => { const s = state[cell.id]; state[cell.id] = { ...s, lex, marks: new Set(s.marks).add(m.id) }; m.towns.push([cell.id, year]); };

  // ---- sound laws
  function applyLaw(m, lex) { // same word in, same word out, wherever the law reaches it
    let hit = 0;
    const out = lex.map(w => {
      if (m.seen.has(w)) { const v = m.seen.get(w); if (v !== w) hit++; return v; }
      const f = LAWS[m.law].apply(w.f), same = f.length === w.f.length && f.every((s, i) => s === w.f[i]);
      const v = same ? w : after(w, f, 'law', year, { m: m.id });
      if (!same) hit++;
      m.seen.set(w, v);
      return v;
    });
    return { out, hit };
  }
  const clashes = lex => { const s = new Set(); let n = 0; for (let i = 0; i < N; i++) { const f = lex[i].f.join(''); if (s.has(f)) n++; s.add(f); } return n; };
  const lawWeights = LAWS.map(l => l.weight), lawIds = LAWS.map((_, i) => i);
  function newLaw(cell) {
    const lex = state[cell.id].lex, before = clashes(lex);
    for (let tries = 0; tries < 8; tries++) {
      const m = { k: 'law', id: marks.length, law: r.weighted(lawIds, lawWeights), y: year, from: cell.id, seen: new Map() };
      const { out, hit } = applyLaw(m, lex);
      if (hit < 5 || clashes(out) > before + 6) continue; // too rare to notice, or too many words would fall together
      mark(m); carry(cell, m, out);
      return m;
    }
  }

  // ---- new words for old things
  function nativize(f, lex) { // foreign sounds become the nearest sound people here already make
    const own = new Set(); for (let i = 0; i < N; i++) for (const s of lex[i].f) own.add(s);
    return f.map(s => { if (own.has(s)) return s; let b = s, d = 9; for (const o of own) { const e = dist(s, o); if (e < d) { d = e; b = o; } } return b; });
  }
  function newWord(cell) {
    const s = state[cell.id], lex = s.lex, count = new Map();
    for (let i = 0; i < N; i++) { const f = lex[i].f.join(''); count.set(f, (count.get(f) || 0) + 1); }
    // worn-down words and words that sound like some other word are the ones that get replaced
    const i = r.weighted(lawIdsN, CONCEPTS.map((c, i) => c.rate * ([9, 7, 2.2][lex[i].f.length] || 1) * (count.get(lex[i].f.join('')) > 1 ? 3 : 1)));
    const old = lex[i], c = CONCEPTS[i], short = old.f.length < 3;
    const foreign = cell.links.map(l => state[l.to]).filter(t => t && kin(s, t) < .45 && t.lex[i].root !== old.root);
    const kinds = [], add = (k, w) => kinds.push([k, w]);
    if (c.shifts.length) add('shift', short ? 1 : 2.5);
    if (c.built.length) add('built', 2.5);
    add('little', short ? 4 : 1);
    if (foreign.length) add('loan', 3);
    add('coin', .7);
    const k = r.weighted(kinds.map(x => x[0]), kinds.map(x => x[1]));
    let w;
    if (k === 'shift') { const from = r.pick(c.shifts); w = after(lex[from], lex[from].f, 'shift', year, { c: from, to: i }); }
    if (k === 'built') { const parts = r.pick(c.built); w = word(join(parts.map(p => lex[p].f)), 'built', year, { parts: parts.map(p => ({ c: p, w: lex[p] })) }); }
    if (k === 'little') w = after(old, join([old.f, lex[DIM].f]), 'little', year);
    if (k === 'loan') { const t = r.pick(foreign); w = after(t.lex[i], nativize(t.lex[i].f, lex), 'loan', year, { town: state.indexOf(t) }); }
    if (k === 'coin') w = word(nativize(make(), lex), 'coin', year, { of: i });
    if (w.f.length > 9 || w.f.join('') === old.f.join('')) return;
    const m = mark({ k: 'word', how: k, c: i, y: year, from: cell.id, old, w });
    const l = lex.slice(); l[i] = w; carry(cell, m, l);
    return m;
  }
  const lawIdsN = CONCEPTS.map((_, i) => i);
  const join = fs => { const out = []; for (const f of fs) for (const s of f) if (s !== out[out.length - 1]) out.push(s); return out; };

  // ---- an innovation travels as far as people talk
  function spread(m) {
    for (const [id] of m.towns.filter(t => t[1] < year)) {
      const s = state[id];
      if (!s || !s.marks.has(m.id)) continue;
      for (const { to, ease } of cells[id].links) {
        const t = state[to];
        if (!t || t.marks.has(m.id) || r() > .8 * ease * kin(s, t) * m.force) continue;
        adopt(m, s, id, to);
      }
    }
    if (m.ttl > 1) return;
    for (const c of dry) { // latecomers: a town whose neighbours nearly all talk the new way ends up doing so too
      const t = state[c.id]; if (!t || t.marks.has(m.id)) continue;
      let yes = 0, all = 0, best = null;
      for (const { to, ease } of c.links) { const s = state[to]; if (!s) continue; all += ease; if (s.marks.has(m.id)) { yes += ease * kin(s, t) ** .5; if (!best || ease > best.ease) best = { to, ease }; } }
      if (best && yes > all * .5) adopt(m, state[best.to], best.to, c.id);
    }
  }
  function adopt(m, s, id, to) {
    const t = state[to];
        if (m.k === 'law') { const { out, hit } = applyLaw(m, t.lex); if (hit) carry(cells[to], m, out); }
        else {
          const w = s.lex[m.c]; if (w.root !== m.w.root) return; // already replaced again at home
          const close = kin(s, t) > .6, l = t.lex.slice();
          l[m.c] = close ? w : after(w, nativize(w.f, t.lex), 'loan', year, { town: id });
          carry(cells[to], m, l);
        }
  }

  // ---- upheavals
  function country(cell, least) { // the towns around here that speak nearly alike
    const out = new Set([cell.id]), q = [cell.id];
    while (q.length) for (const { to } of cells[q.pop()].links) if (!out.has(to) && state[to] && kin(state[cell.id], state[to]) > least) { out.add(to); q.push(to); }
    return out;
  }
  const wars = [];
  function conquer(war) {
    for (const id of [...war.held]) for (const { to, ease } of cells[id].links) {
      const t = state[to], s = state[id];
      if (!t || !s || war.held.has(to) || war.left <= 0 || kin(s, t) > .8 || r() > .55 * ease) continue;
      const l = s.lex.slice();
      l[NAME] = after(t.lex[NAME], nativize(t.lex[NAME].f, s.lex), 'kept', year, { town: to }); // the name of a place outlives the people who gave it
      for (let i = 0; i < N; i++) if (r() < .035) l[i] = after(t.lex[i], nativize(t.lex[i].f, s.lex), 'kept', year, { town: to });
      if (!war.lost.length) war.first = to;
      war.lost.push(to); war.held.add(to); war.left--;
      state[to] = { lex: l, marks: s.marks, since: year, line: { from: s.line, y: year } };
    }
  }
  function sickness() {
    const c = r.pick(dry.filter(c => state[c.id])), n = 4 + r.int(8), gone = new Set([c.id]), q = [c.id];
    while (q.length && gone.size < n) for (const { to } of cells[q.shift()].links) if (state[to] && gone.size < n && r() < .8 && !gone.has(to)) { gone.add(to); q.push(to); }
    if (gone.size > state.filter(Boolean).length / 3) return;
    events.push({ y: year, k: 'sickness', at: c.id, towns: [...gone], name: state[c.id].lex[NAME].f });
    for (const id of gone) state[id] = null;
  }

  // ---- stones: somebody wrote a few words down and the stone survived
  const stones = [], carveAt = Array.from({ length: 7 }, () => Math.round((.12 + .7 * r()) * steps));

  const active = [], area = dry.length;
  const snapshot = () => history.push(state.slice());
  snapshot();
  for (let t = 1; t <= steps; t++) {
    year = t * STEP;
    for (const c of r.shuffle(dry)) { // empty land
      if (state[c.id]) continue;
      const near = c.links.filter(l => state[l.to] && state[l.to].since < year);
      if (near.length && r() < .4 * near.reduce((s, l) => s + l.ease, 0)) settle(c, cells[r.weighted(near.map(l => l.to), near.map(l => l.ease))]);
    }
    for (let i = active.length - 1; i >= 0; i--) { spread(active[i]); if (--active[i].ttl <= 0) active.splice(i, 1); }
    const lived = dry.filter(c => state[c.id]);
    const born = m => { if (m) { m.force = .55 + r() * 1.1; m.ttl = 4 + r.int(9); active.push(m); } };
    for (const c of lived) {
      if (r() < .017 * laws) born(newLaw(c));
      if (r() < .034 * words) born(newWord(c));
    }
    if (lived.length > area * .8) {
      if (r() < .11 * upheaval) {
        const c = r.pick(lived), held = country(c, .7);
        const war = { held, left: 6 + r.int(24), ttl: 5 + r.int(6), at: c.id, y: year, name: state[c.id].lex[NAME].f, lost: [] };
        if (held.size < area * .4) wars.push(war);
      }
      if (r() < .014 * upheaval) sickness();
    }
    for (let i = wars.length - 1; i >= 0; i--) {
      const w = wars[i]; conquer(w);
      if (--w.ttl <= 0 || w.left <= 0) { wars.splice(i, 1); if (w.lost.length > 2) events.push({ y: w.y, k: 'war', at: w.at, towns: w.lost, name: w.name }); }
    }
    for (const at of carveAt) if (at === t) {
      const c = r.pick(lived.filter(c => state[c.id])), l = state[c.id].lex;
      stones.push({ y: year, at: c.id, name: l[NAME].f, words: r.shuffle(lawIdsN).slice(0, 7 + r.int(9)).map(i => ({ c: i, f: l[i].f })) });
    }
    snapshot();
  }
  for (const m of marks) delete m.seen;
  events.sort((a, b) => a.y - b.y); stones.sort((a, b) => a.y - b.y);
  return { seed, years, cells, dry, height, landing: landing.id, proto, history, marks, events, stones, gap, kin };
}

export const spell = f => f.join('');

// Group the living towns into languages: neighbours who still mostly understand each other.
export function languages(world, t = world.history.length - 1, least = .45) {
  const now = world.history[t], seen = new Set(), out = [];
  for (const c of world.dry) {
    if (!now[c.id] || seen.has(c.id)) continue;
    const towns = [c.id], q = [c.id]; seen.add(c.id);
    while (q.length) { const id = q.pop(); for (const { to } of world.cells[id].links) if (now[to] && !seen.has(to) && world.kin(now[id], now[to]) > least && world.kin(now[c.id], now[to]) > least * .7) { seen.add(to); towns.push(to); q.push(to); } }
    out.push(towns);
  }
  return out.sort((a, b) => b.length - a.length);
}

// The life of one word, oldest first.
export function biography(w) { const out = []; for (; w; w = w.p) out.push(w); return out.reverse(); }

// What is left for a linguist to visit: one town from each of the biggest languages still spoken.
export function survivors(world, count = 12, t = world.history.length - 1) {
  const now = world.history[t];
  return languages(world, t).slice(0, count).map(towns => {
    const cx = towns.reduce((s, i) => s + world.cells[i].x, 0) / towns.length, cy = towns.reduce((s, i) => s + world.cells[i].y, 0) / towns.length;
    const town = towns.reduce((a, b) => Math.hypot(world.cells[b].x - cx, world.cells[b].y - cy) < Math.hypot(world.cells[a].x - cx, world.cells[a].y - cy) ? b : a);
    return { town, towns, name: now[town].lex[NAME].f, words: now[town].lex.slice(0, N) };
  });
}
