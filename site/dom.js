export const $ = id => document.getElementById(id);
export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v !== undefined) k in e && k !== 'list' ? e[k] = v : e.setAttribute(k, v);
  e.append(...kids.flat().filter(k => k !== null && k !== undefined && k !== false));
  return e;
}
// Let anyone hear a word. Each town has its own speaker: pitch and size of mouth come from its number.
import { speak, RATE } from '../engine/voice.js';
let audio, playing;
export function say(form, town) {
  audio ??= new AudioContext(); audio.resume();
  const v = town === undefined ? { pitch: 112 } : { pitch: 96 + (town * 37) % 118, tract: 1 + ((town * 37) % 118) / 118 * .17, seed: town + 1 };
  const pcm = speak(form, v), buf = audio.createBuffer(1, pcm.length, RATE); buf.copyToChannel(pcm, 0);
  playing?.stop(); playing = audio.createBufferSource(); playing.buffer = buf; playing.connect(audio.destination); playing.start();
  return buf.duration;
}
export const sayButton = (form, town, small) => h('button', { type: 'button', className: 'say' + (small ? ' small' : ''), ariaLabel: `Hear ${form.join('')}`, onclick: () => say(form, town) }, form.join(''));
