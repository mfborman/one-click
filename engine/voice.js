// A mouth. Turns a word (IPA segments) into sound: a buzz from the throat or a hiss from the lips and tongue,
// shaped by a chain of resonances that glide from one sound's position to the next.
import { SEG, isV } from './sounds.js';

export const RATE = 22050;
const FRAME = 110; // samples per control frame (5 ms)

// where the first three resonances of the vocal tract sit for each vowel, in Hz
const VOWEL = { i: [290, 2250, 2950], y: [290, 1850, 2200], u: [310, 900, 2250], e: [400, 2050, 2600], ø: [410, 1550, 2200], o: [440, 830, 2400], ə: [500, 1450, 2450], ɛ: [580, 1800, 2520], ɔ: [610, 930, 2450], a: [760, 1300, 2520] };
// consonants: [F1, F2, F3], and for the noisy ones [noise frequency, width, loudness]
const PLACE = { 0: [250, 880, 2200], 1: [280, 1450, 2600], 1.4: [280, 1750, 2650], 2: [280, 1950, 2500], 2.6: [270, 2250, 3000], 4: [270, 1500, 2150] };
const HISS = { f: [6800, 6000, .045], θ: [6000, 4200, .045], s: [6200, 1700, .075], ʃ: [2900, 600, .24], x: [1500, 700, .16] };
const HISS_OF = { v: 'f', ð: 'θ', z: 's', ʒ: 'ʃ', ɣ: 'x', ts: 's', dz: 's', tʃ: 'ʃ', dʒ: 'ʃ' };
const BURST = { 0: [900, 1500, .1], 1.4: [4200, 1800, .13], 2: [3000, 1200, .15], 4: [1700, 700, .24] };

// each sound becomes a few stretches of time: [ms, voice, breath, hiss, formants, hiss shape, nasal]
function plan(word) {
  const near = i => { for (const j of [i + 1, i - 1, i + 2, i - 2]) if (isV(word[j])) return VOWEL[SEG[word[j]].base]; return VOWEL.ə; };
  const out = [], put = (ms, voice, breath, hiss, F, shape, nasal = 0) => out.push({ ms, voice, breath, hiss, F, shape, nasal });
  word.forEach((s, i) => {
    const x = SEG[s], last = i === word.length - 1, v = near(i);
    if (!x.c) {
      const ms = (x.long ? 215 : x.nasal ? 150 : s === 'ə' ? 80 : 118) * (last ? 1.35 : 1);
      put(ms, s === 'ə' ? .8 : 1, .006, 0, x.nasal ? [VOWEL[x.base][0] + 60, VOWEL[x.base][1], VOWEL[x.base][2]] : VOWEL[x.base], null, x.nasal);
      return;
    }
    const F = x.place === 4 ? [270, 600 + v[1] * .62, 2200] : PLACE[x.place], tone = x.voice;
    if (x.manner === 'stop' && s === 'ʔ') { put(55, 0, 0, 0, v); put(18, .35, 0, 0, v); return; }
    if (x.manner === 'stop' || x.manner === 'affricate') {
      const b = x.place === 4 ? [500 + v[1] * .75, 600, .24] : BURST[x.place];
      put(i ? 68 : 30, tone ? .16 : 0, 0, 0, [200, F[1], F[2]]);
      put(tone ? 9 : 13, 0, .02, 1, F, b);
      if (x.manner === 'affricate') put(tone ? 55 : 75, tone ? .3 : 0, 0, 1, F, HISS[HISS_OF[s]]);
      else put(tone ? 4 : last ? 50 : 34, 0, last ? .02 : .06, 0, v);
    } else if (s === 'h') put(75, 0, .08, 0, v);
    else if (x.manner === 'fricative') put(tone ? 90 : 125, tone ? .42 : 0, 0, tone ? .7 : 1, F, HISS[HISS_OF[s] || s]);
    else if (x.manner === 'nasal') put(last ? 115 : 85, .85, 0, 0, [260, { 0: 850, 1.4: 1600, 2.6: 2150, 4: 1900 }[x.place], x.place ? 2600 : 2150], null, 1);
    else if (s === 'l') put(80, .6, 0, 0, [350, 1250, 2750]);
    else if (s === 'r') for (const g of last ? [0, 1, 0, 1, 0] : [0, 1, 0]) put(g ? 22 : 24, g ? .6 : .12, 0, 0, [450, 1350, 2050]);
    else put(75, .7, 0, 0, s === 'w' ? [310, 680, 2200] : [280, 2250, 3000]);
  });
  return out;
}

const smooth = (track, half) => track.map((_, i) => { // slide between targets instead of jumping
  let s = 0, w = 0;
  for (let k = -half; k <= half; k++) { const v = track[Math.max(0, Math.min(track.length - 1, i + k))], g = 1 + Math.cos(Math.PI * k / (half + 1)); s += v * g; w += g; }
  return s / w;
});

export function speak(word, { pitch = 118, tract = 1, seed = 1 } = {}) { // -> Float32Array at RATE
  const parts = [{ ms: 30, voice: 0, breath: 0, hiss: 0, F: null }, ...plan(word), { ms: 40, voice: .25, breath: .01, hiss: 0, F: null }, { ms: 60, voice: 0, breath: 0, hiss: 0, F: null }]; // a breath in, the word, and a voice trailing off
  parts[0].F = parts[1].F; const end = parts.at(-3); parts.at(-1).F = parts.at(-2).F = end.F; if (end.voice < .5) parts.at(-2).voice = 0;
  const frames = parts.flatMap(p => Array(Math.max(1, Math.round(p.ms / 5))).fill(p)), n = frames.length;
  const F = [0, 1, 2].map(k => smooth(frames.map(p => p.F[k] * tract), 7));
  const voice = smooth(frames.map(p => p.voice), 3), breath = smooth(frames.map(p => p.breath), 1), hiss = smooth(frames.map(p => p.hiss && p.shape ? p.hiss * p.shape[2] : 0), 1), nasal = smooth(frames.map(p => p.nasal || 0), 5);
  let noise = seed; const rand = () => (noise = Math.imul(noise, 1664525) + 1013904223 | 0) / 2147483648;
  const res = () => { let a = 0, b = 0, A = 0, B = 0, G = 1; return { set(f, bw) { const r = Math.exp(-Math.PI * bw / RATE); B = -r * r; A = 2 * r * Math.cos(2 * Math.PI * Math.min(f, RATE * .47) / RATE); G = 1 - A - B; }, run(x) { const y = G * x + A * a + B * b; b = a; a = y; return y; } }; };
  const zero = () => { let a = 0, b = 0, A = 0, B = 0, G = 1; return { set(f, bw) { const r = Math.exp(-Math.PI * bw / RATE); B = -r * r; A = 2 * r * Math.cos(2 * Math.PI * f / RATE); G = 1 / (1 - A - B); }, run(x) { const y = G * (x - A * a - B * b); b = a; a = x; return y; } }; };
  const tube = [res(), res(), res(), res(), res()], np = res(), nz = zero(), h1 = res(), h2 = res();
  tube[3].set(3500 * tract, 250); tube[4].set(4500 * tract, 300);
  const out = new Float32Array(n * FRAME); let phase = 0, period = RATE / pitch, amp = 1, last = 0, lastd = 0, lastHiss = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n, nas = nasal[i];
    tube[0].set(F[0][i], 60 + 90 * nas); tube[1].set(F[1][i], 90 + 60 * nas); tube[2].set(F[2][i], 130 + 60 * nas);
    np.set(270, 100); nz.set(270 + 330 * nas, 100); // when the nose is closed the pair cancels out
    const shape = frames[i].shape; if (shape) { h1.set(shape[0], shape[1]); h2.set(shape[0] * 1.8, shape[1] * 3); }
    for (let k = 0; k < FRAME; k++) {
      if (++phase >= period) { phase -= period; period = RATE / (pitch * (1.16 - .34 * t + .06 * Math.sin(Math.PI * Math.min(1, t * 3))) * (1 + rand() * .012)); amp = 1 + rand() * .04; }
      const p = phase / period; // one opening and closing of the vocal folds
      const flow = p < .42 ? .5 * (1 - Math.cos(Math.PI * p / .42)) : p < .6 ? Math.cos(Math.PI / 2 * (p - .42) / .18) : 0;
      let x = flow * amp * voice[i] + rand() * breath[i] * .5;
      x = nz.run(np.run(x)); for (const r of tube) x = r.run(x);
      const dx = x - last, y = dx - .8 * lastd; last = x; lastd = dx; // the lips radiate change, not pressure; then lift the highs
      const w = hiss[i] ? rand() : 0, z = h1.run(w) + h2.run(w) * .5, zz = z - lastHiss * (shape && shape[0] > 2000 ? .95 : .3); lastHiss = z;
      out[i * FRAME + k] = y * 7 + zz * hiss[i] * (shape && shape[0] > 5000 ? .35 : .55);
    }
  }
  let top = 0; for (const x of out) top = Math.max(top, Math.abs(x));
  return out.map(x => x / top * .85);
}
