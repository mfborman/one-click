// Sounds, and the laws that change them. A word is an array of IPA segments.
// A law is written the way linguists write one, "p t k > b d g / V_V", and that text is the program.

const place = { labial: 0, dental: 1, alveolar: 1.4, postalveolar: 2, palatal: 2.6, velar: 4, glottal: 6 };
const C = {};
const cons = (manner, voice, s) => s.trim().split(/\s+/).forEach(x => {
  const [seg, p] = x.split(':');
  C[seg] = { c: true, manner, voice, place: place[p] };
});
cons('stop', 0, 'p:labial t:alveolar k:velar ʔ:glottal');
cons('stop', 1, 'b:labial d:alveolar g:velar');
cons('affricate', 0, 'ts:alveolar tʃ:postalveolar');
cons('affricate', 1, 'dz:alveolar dʒ:postalveolar');
cons('fricative', 0, 'f:labial θ:dental s:alveolar ʃ:postalveolar x:velar h:glottal');
cons('fricative', 1, 'v:labial ð:dental z:alveolar ʒ:postalveolar ɣ:velar');
cons('nasal', 1, 'm:labial n:alveolar ɲ:palatal ŋ:velar');
cons('lateral', 1, 'l:alveolar');
cons('rhotic', 1, 'r:alveolar');
cons('glide', 1, 'w:labial j:palatal');

// height 0 (close) to 3 (open); back 0 (front) to 2 (back)
const V = {};
for (const [s, height, back, round] of [['i', 0, 0, 0], ['y', 0, 0, 1], ['u', 0, 2, 1], ['e', 1, 0, 0], ['ø', 1, 0, 1],
  ['o', 1, 2, 1], ['ə', 1.5, 1, 0], ['ɛ', 2, 0, 0], ['ɔ', 2, 2, 1], ['a', 3, 1, 0]]) {
  V[s] = { c: false, base: s, height, back, round, long: 0, nasal: 0 };
  V[s + 'ː'] = { ...V[s], long: 1 };
  V[s + '\u0303'] = { ...V[s], nasal: 1 };
}
export const SEG = { ...C, ...V };
export const SEGS = Object.keys(SEG);
export const isV = s => !!s && SEG[s] && !SEG[s].c;
const isC = s => !!s && SEG[s] && SEG[s].c;

const longestFirst = [...SEGS].sort((a, b) => b.length - a.length);
export function tokenize(str) {
  str = str.normalize('NFD'); // ã typed as one character is a plus a tilde
  const out = [];
  for (let i = 0; i < str.length;) {
    const s = longestFirst.find(x => str.startsWith(x, i));
    if (!s) throw new Error(`Unknown sound at "${str.slice(i)}" in "${str}"`);
    out.push(s); i += s.length;
  }
  return out;
}

const manner = (...m) => s => isC(s) && m.includes(SEG[s].manner);
const CLASS = {
  V: isV, C: isC,
  E: s => isV(s) && SEG[s].back === 0,
  I: s => isV(s) && SEG[s].height === 0,
  Y: s => s === 'i' || s === 'iː' || s === 'j',
  T: s => manner('stop')(s) && !SEG[s].voice,
  O: s => isC(s) && ['stop', 'affricate', 'fricative'].includes(SEG[s].manner),
  N: manner('nasal'), L: manner('lateral', 'rhotic'),
  '#': s => s === undefined,
};

// ---- how far apart two sounds are, 0 to 1 ----
const MANNER = { stop: 0, affricate: 1, fricative: 2, nasal: 3, lateral: 4.4, rhotic: 4.8, glide: 5.6 };
const memoDist = new Map();
export function dist(a, b) {
  if (a === b) return 0;
  const key = a < b ? a + ' ' + b : b + ' ' + a;
  let d = memoDist.get(key);
  if (d === undefined) {
    const x = SEG[a], y = SEG[b];
    if (x.c !== y.c) d = 1;
    else if (x.c) d = Math.min(.9, .12 + .11 * Math.abs(x.place - y.place) + .09 * Math.abs(MANNER[x.manner] - MANNER[y.manner]) + .1 * (x.voice !== y.voice));
    else d = Math.min(.8, .1 * ((x.long !== y.long) + (x.nasal !== y.nasal) + (x.round !== y.round)) + .16 * Math.abs(x.height - y.height) + .16 * Math.abs(x.back - y.back));
    memoDist.set(key, d);
  }
  return d;
}

// ---- law compiler ----
function elements(str) { // "V{p b}#" -> list of predicates
  const out = [];
  for (let i = 0; i < str.length;) {
    if (str[i] === '{') {
      const j = str.indexOf('}', i), set = str.slice(i + 1, j).split(' ');
      out.push(s => set.includes(s)); i = j + 1;
    } else if (CLASS[str[i]]) out.push(CLASS[str[i++]]);
    else {
      const seg = longestFirst.find(x => str.startsWith(x, i));
      if (!seg) throw new Error('Bad environment ' + str);
      out.push(s => s === seg); i += seg.length;
    }
  }
  return out;
}
function environments(str) { // "_(C)Y | _#" -> [{left, right}]
  return str.split('|').flatMap(e => e.includes('(') ? [e.replace(/\((.+?)\)/, ''), e.replace(/\((.+?)\)/, '$1')] : [e])
    .map(e => { const [l, r] = e.trim().split('_'); return { left: elements(l).reverse(), right: elements(r) }; });
}
const strip = s => s.replace(/[ː\u0303]/g, '');
const OPS = {
  '+ː': s => SEG[s].long || SEG[s].nasal || s === 'ə' ? s : s + 'ː',
  '-ː': s => s.replace('ː', ''),
  '+~': s => strip(s) + '\u0303',
  '-~': s => s.replace('\u0303', ''),
};
function step(text) {
  const [change, env] = text.split('/').map(s => s.trim());
  const [l, r] = change.split('>').map(s => s.trim());
  const envs = env ? environments(env) : [{ left: [], right: [] }];
  const fits = (w, i, n) => envs.some(e => e.left.every((p, k) => p(w[i - 1 - k])) && e.right.every((p, k) => p(w[i + n + k])));
  if (l === '0') {
    const ins = tokenize(r);
    return w => { const out = []; for (let i = 0; i <= w.length; i++) { if (fits(w, i, 0)) out.push(...ins); if (i < w.length) out.push(w[i]); } return out; };
  }
  if (r === '2 1') {
    const [a, b] = l.split(' ').map(x => CLASS[x]);
    return w => { const out = [...w]; for (let i = 0; i < w.length - 1; i++) if (a(w[i]) && b(w[i + 1]) && fits(w, i, 2)) { out[i] = w[i + 1]; out[i + 1] = w[i]; i++; } return out; };
  }
  const lhs = l.split(' ').map(elements), rhs = r.split(' ');
  const outOf = k => { const x = rhs[Math.min(k, rhs.length - 1)]; return OPS[x] ? OPS[x] : x === '0' ? [] : tokenize(x); };
  const outs = lhs.map((_, k) => outOf(k));
  return w => {
    const out = [];
    for (let i = 0; i < w.length;) {
      const k = lhs.findIndex(p => p.every((f, j) => f(w[i + j])) && fits(w, i, p.length));
      if (k < 0) { out.push(w[i++]); continue; }
      if (typeof outs[k] === 'function') out.push(outs[k](w[i])); else out.push(...outs[k]);
      i += lhs[k].length;
    }
    return out;
  };
}
// Every language here refuses three consonants in a row (unless a liquid or glide eases them) and adjacent twins.
const easy = manner('lateral', 'rhotic', 'glide');
function repair(w) {
  const out = [];
  for (const s of w) {
    const n = out.length;
    if (s === out[n - 1]) continue;
    if (isC(s) && isC(out[n - 1]) && isC(out[n - 2]) && !easy(s) && !easy(out[n - 1])) out.push('ə');
    out.push(s);
  }
  return out;
}
export function compile(text) {
  const steps = text.split(';').map(step);
  return w => { const r = repair(steps.reduce((x, f) => f(x), w)); return r.length ? r : w; };
}

// weight | law | what it does, in plain words
export const LAWS = `
5 | p t k > b d g / V_V | p, t, k soften to b, d, g between vowels
4 | b d g > v ð ɣ / V_V | b, d, g loosen into a hum between vowels
2 | p t k > f θ x | every p, t, k turns into a breath
2 | p t k > f θ x / V_ | p, t, k turn into a breath after a vowel
2 | b d g > p t k | b, d, g lose their voice
4 | b d g v ð z ɣ ʒ dʒ > p t k f θ s x ʃ tʃ / _# | words stop ending in a voiced sound
3 | s > h / V_V | s fades to h between vowels
2 | s > h / #_V | s fades to h at the start of a word
3 | s > h / _# | s fades to h at the end of a word
4 | h > 0 | every h falls silent
3 | h x ɣ > 0 / V_V | h and its cousins vanish between vowels
2 | p > f | p opens into f
1 | p > h / #_ | p thins to h at the start of a word
2 | f > h / #_V | f thins to h at the start of a word
2 | x > h | x weakens to h
2 | ɣ > j / _E | gh becomes y before a front vowel
2 | ɣ > w | gh rounds into w
2 | ð > d | the voiced th hardens to d
2 | ð ɣ > 0 / V_V | soft consonants melt away between vowels
2 | θ > s | th sharpens to s
2 | θ > t | th hardens to t
1 | θ > f | th slips forward to f
4 | w > v | w tightens to v
1 | v > b / #_ | v closes to b at the start of a word
1 | w > gw / #_V | w grows a g in front of it
5 | k g > tʃ dʒ / _{i iː e eː ɛ ɛː j y} | k and g slide to ch and j before front vowels
3 | k g > ts dz / _{i iː e eː j} | k and g slide to ts and dz before front vowels
3 | t d > tʃ dʒ / _Y | t and d slide to ch and j before i
2 | t d > ts dz / _{i iː u uː} | t and d burst into ts and dz before close vowels
3 | s z > ʃ ʒ / _Y | s hushes to sh before i
2 | n > ɲ / _Y | n softens before i
3 | tʃ dʒ > ʃ ʒ | ch relaxes to sh
3 | ts dz > s z | ts relaxes to s
1 | tʃ dʒ > ts dz | ch moves forward to ts
1 | dʒ ʒ > j | soft j becomes y
1 | ʃ > x / V_ | sh slides back to x after a vowel
1 | ʃ ʒ > s z | sh and s merge
2 | z > r / V_V | z becomes r between vowels
3 | s > z / V_V | s takes voice between vowels
2 | s > ʃ / _C | s hushes to sh before a consonant
1 | s > ʃ / _# | s hushes to sh at the end of a word
2 | l > r / V_V | l becomes r between vowels
1 | r > l / #_ | r becomes l at the start of a word
3 | l > w / V_C | V_# | l darkens to w after a vowel
3 | V > +ː / _rC | _r# ; r > 0 / V_C | V_# | r dissolves and the vowel before it stretches
1 | l > j / C_V | l melts to y after a consonant
2 | m > n / _# | final m closes to n
1 | n > ŋ / _# | final n slips back in the mouth
4 | V > +~ / _N# | _NO ; N > 0 / V_# | V_O | nasals vanish into the vowel before them
2 | V > -~ | nasal vowels lose their nose
2 | V > +ː / _N{s f θ x h} ; N > 0 / V_{s f θ x h} | nasals drop before a hiss, and the vowel stretches
1 | m > w / V_V | m loosens to w between vowels
2 | n > m / _{p b f v} ; n > ŋ / _{k g x ɣ} | n leans toward the consonant after it
2 | ŋ > n | ng merges with n
2 | ɲ > n | the soft n hardens
2 | T > ʔ / _# | final p, t, k become a catch in the throat
2 | t > ʔ / V_V | t becomes a catch in the throat between vowels
1 | k > ʔ | every k becomes a catch in the throat
4 | ʔ > 0 | the catch in the throat disappears
2 | j > dʒ / #_ | y hardens to j at the start of a word
2 | j > 0 / C_ | #_ | y drops out
2 | w > 0 / C_ | w drops after a consonant
2 | kw gw > p b | kw closes to p
2 | tj dj sj kj gj nj > tʃ dʒ ʃ tʃ dʒ ɲ | consonants swallow a following y
2 | ks ps > s s | ks and ps thin to s
2 | kt pt > jt wt | k and p melt before t
1 | p t k b d g > 0 / _{t d k g p b s} | the first of two clashing stops is lost
2 | C > 0 / C_# | words shed the last of two final consonants
2 | k g > 0 / #_{n m l r} | k and g fall silent before n, m, l, r
1 | s > 0 / #_O | s drops off the front of a cluster
1 | 0 > e / #_sO | an e grows in front of s-clusters
2 | T > 0 / V_# | final p, t, k fall away
2 | s h > 0 / V_# | final s and h fall away
1 | N > 0 / V_# | final nasals fall away
4 | V > ə / VC_# | VCC_# | the last vowel of a word blurs to a murmur
4 | ə > 0 / VC_# | the final murmur falls silent
2 | V > 0 / VC_# | words lose their final vowel
3 | ə > 0 / VC_CV | the middle murmur falls silent
2 | i u > 0 / VC_CV | short i and u drop out of the middle of words
2 | aː ɔː oː > ɔː oː uː | the long back vowels climb a step
2 | ɛː eː > eː iː | the long front vowels climb a step
2 | eː oː > iː uː | long e and o close to i and u
2 | iː uː > aj aw | long i and u break in two
2 | iː uː > ej ow | long i and u begin to glide
2 | e o > je wo / C_CV | short e and o break in two
3 | aj ej ow aw > ɛː eː oː ɔː / _C | _# | glides fold back into long vowels
2 | u uː > y yː | u moves to the front of the mouth
2 | y yː ø øː > i iː e eː | the rounded front vowels lose their rounding
4 | a o u aː oː uː > ɛ ø y ɛː øː yː / _(C)Y | _CCY | back vowels lean toward an i in the next syllable
1 | a > ɔ / _(C){u uː w} | a rounds before a u in the next syllable
2 | e o > i u / _(C)I | e and o close before a close vowel
2 | i u > e o / _(C)a | i and u open before an a
2 | e o > i u / VC_ | e and o close after the first syllable
2 | i u > e o | short i and u relax to e and o
2 | ɛ ɔ ɛː ɔː > e o eː oː | the half-open vowels close up
1 | ɛ ɔ > a a | the half-open vowels fall together in a
1 | a > o | every short a rounds to o
1 | o > a | every short o opens to a
1 | e > a | every short e opens to a
1 | a > e / _{s t d n l} | a moves forward before a tongue-tip consonant
1 | aː > eː | long a moves to the front
1 | ə > a | the murmur opens to a
1 | ə > e | the murmur clears to e
2 | e ɛ > a / _r | e opens before r
3 | V > +ː / _CV | vowels stretch in open syllables
2 | V > -ː | vowel length is forgotten
2 | V > -ː / _CC | _# | long vowels shorten in tight places
3 | V > +ː / #C_# | #CC_# | #_# | very short words stretch their vowel
4 | aa ee ii oo uu > aː eː iː oː uː | twin vowels merge into one long one
3 | i u e o > j w j w / _{a aː ɔ ɔː ɛ ɛː} | a close vowel before an open one becomes a glide
2 | ə > 0 / _V | V_ | a murmur beside a vowel is absorbed
1 | 0 > j / #_{e eː ɛ ɛː} | a y grows in front of e
1 | V L > 2 1 / C_C | vowel and liquid trade places
1 | r > 0 / C_ | r drops out of clusters
`.trim().split('\n').map(line => {
  const [weight, ...rest] = line.split(' | ');
  const gloss = rest.pop(), text = rest.join(' | ');
  return { weight: +weight, text, gloss, apply: compile(text) };
});
