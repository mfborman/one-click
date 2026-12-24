// The linguist works in a room of its own so the page stays responsive.
import { reconstruct, unpack } from '../engine/linguist.js';
import { SEGS } from '../engine/sounds.js';
import { rng } from '../engine/world.js';
const craft = fetch(new URL('../engine/craft.json', import.meta.url)).then(r => r.json()).then(unpack);
export async function work({ id, lists, seed }, post) {
  try {
    const { words, sets, tree } = reconstruct(lists, await craft, { r: rng(seed), onStep: round => post({ id, round }) });
    const plain = n => n.kids ? { span: n.span, kids: n.kids.map(plain) } : { span: n.span, leaf: n.leaf };
    post({ id, sets, tree: plain(tree), words: words.map(w => ({ ...w, columns: w.columns.map(({ sound, chance, seen }) => ({ sound, chance, seen: lists.map((_, l) => l in seen ? SEGS[seen[l]] ?? null : undefined) })) })) });
  } catch (e) { post({ id, error: String(e.stack || e) }); }
}
if (typeof document === 'undefined') onmessage = e => work(e.data, d => postMessage(d));
