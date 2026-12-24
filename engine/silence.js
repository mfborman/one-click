// The languages that ended: spoken once, with no descendant alive at the end. What, if anything, did they leave behind?
import { languages, biography, STEP, NAME } from './world.js';
import { N } from './concepts.js';

export function silenced(world) {
  const { history, years, dry, kin } = world, last = history.length - 1;
  // how long each line of speech went on feeding into one that is still alive
  const fed = new Map();
  for (const s of history[last]) for (let line = s?.line, t = years; line && !(fed.get(line) >= t); t = line.y, line = line.from) fed.set(line, t);
  const doomed = (id, t) => (fed.get(history[t][id].line) ?? -1) < t * STEP;

  const dead = [], heir = new Map(); // heir: a doomed line -> where its language's last speakers fell
  const tongues = history.map((_, t) => languages(world, t));
  for (let t = last; t >= 1; t--) for (const towns of tongues[t - 1]) {
    const falls = towns.filter(id => history[t][id]?.line !== history[t - 1][id].line);
    if (!falls.length || !towns.every(id => doomed(id, t - 1))) continue;
    const left = towns.filter(id => !falls.includes(id)); // speakers who hold out a little longer
    let end = left.map(id => heir.get(history[t][id].line)).filter(Boolean).sort((a, b) => b.t - a.t)[0];
    if (!end && !left.length) {
      const voice = history[t - 1][falls[0]];
      if (history[t].some(s => s && kin(s, voice) > .45)) continue; // somebody elsewhere still speaks nearly this
      end = { t: t - 1, since: t - 1, height: 0, town: falls[0], words: [], names: [], plague: !history[t][falls[0]] };
      // its greatest extent, going back only as far as it was a language of its own and not yet the ancestor of something that survives
      for (let k = t - 1; k >= 0; k--) { const l = tongues[k].find(l => l.includes(end.town)); if (!l || !l.every(id => doomed(id, k))) break; end.height = Math.max(end.height, l.length); end.since = k; }
      dead.push(end);
    }
    if (end) for (const id of falls) heir.set(history[t - 1][id].line, end);
  }
  // words alive today that the last speakers taught to the people who replaced them
  for (const c of dry) history[last][c.id]?.lex.slice(0, NAME + 1).forEach((w, i) => {
    if (i >= N && i !== NAME) return;
    for (const v of biography(w)) if (v.k === 'kept') {
      const end = heir.get(history[v.y / STEP - 1][v.town]?.line);
      if (!end) continue;
      if (i === NAME) { if (!end.names.includes(c.id)) end.names.push(c.id); continue; }
      const old = end.words.find(x => x.c === i); old ? old.towns++ : end.words.push({ c: i, then: v.p.f, now: w.f, towns: 1 });
    }
  });
  for (const d of dead) d.words.sort((a, b) => b.towns - a.towns);
  return dead.sort((a, b) => b.height - a.height || b.t - a.t);
}
