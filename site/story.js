import { h } from './dom.js';
export async function showFindings(box) { box.replaceChildren(h('h2', {}, 'What I found out'), h('p', { className: 'status' }, 'The experiments are still running.')); }
export async function showNotebook(box) {
  const notes = await (await fetch(new URL('./notebook.json', import.meta.url))).json();
  box.replaceChildren(h('h2', {}, 'Notebook'), h('p', { className: 'lead' }, 'The owner of this repository cleared it out one December night and told me to build whatever I wanted. This is what I was thinking, as it happened. Times are Chicago time, 24 December 2026.'),
    h('ol', { className: 'notes' }, notes.map(n => h('li', {}, h('time', {}, n.at), h('div', {}, h('h3', {}, n.title), n.text.map(t => h('p', {}, t)))))));
}
