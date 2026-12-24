// The island, drawn the way a dialect atlas is: every town is labelled with what people there say.
import { W, H, rng, languages, spell } from '../engine/world.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent?.append(e); return e; };

// A border is wrinkled once and shared by the two territories it divides.
function wrinkle(a, b, r, out, depth, size) {
  if (depth === 0) { out.push(b); return; }
  const dx = b[0] - a[0], dy = b[1] - a[1], k = (r() - .5) * size, m = [(a[0] + b[0]) / 2 - dy * k, (a[1] + b[1]) / 2 + dx * k];
  wrinkle(a, m, r, out, depth - 1, size); wrinkle(m, b, r, out, depth - 1, size);
}

export function drawMap(svg, world, { onPick }) {
  svg.replaceChildren();
  const { cells, dry } = world, xs = dry.flatMap(c => c.poly.map(p => p[0])), ys = dry.flatMap(c => c.poly.map(p => p[1]));
  const box = [Math.min(...xs) - 34, Math.min(...ys) - 34, Math.max(...xs) + 34, Math.max(...ys) + 34];
  svg.setAttribute('viewBox', `${box[0]} ${box[1]} ${box[2] - box[0]} ${box[3] - box[1]}`);
  const edge = new Map(), shores = [], borders = [];
  const line = pts => pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
  for (const c of dry) {
    let d = '';
    c.poly.forEach((p, i) => {
      const q = c.poly[(i + 1) % c.poly.length], o = p[2], key = Math.min(c.id, o) + ',' + Math.max(c.id, o), shore = o < 0 || !cells[o].land;
      let pts = edge.get(key);
      if (pts) pts = [...pts].reverse(); else {
        pts = [p]; wrinkle(p, q, rng(world.seed * 7919 + c.id * 1000 + o), pts, shore ? 4 : 3, shore ? .42 : .26); edge.set(key, pts);
        if (shore) shores.push(line(pts)); else borders.push({ a: c.id, b: o, d: 'M' + line(pts) });
      }
      d += (i ? 'L' : 'M') + line(i ? pts.slice(1) : pts);
    });
    c.path = d + 'Z';
  }
  const coast = 'M' + shores.join('M');
  const water = el('g', { class: 'shallows' }, svg); for (const w of [46, 32, 18]) el('path', { d: dry.map(c => c.path).join(''), 'stroke-width': w }, water);
  const landG = el('g', { class: 'land' }, svg), path = {}, label = {}, dot = {};
  for (const c of dry) path[c.id] = el('path', { d: c.path, 'data-town': c.id }, landG);
  el('path', { d: coast, class: 'coast' }, svg);
  // rivers run from each place's middle to the next one down
  const riv = el('g', { class: 'rivers' }, svg);
  for (const c of dry) if (c.down !== undefined && c.flow >= 3) {
    const to = cells[c.down], end = to.coast ? shoreNear(to) : [to.x, to.y], up = dry.filter(d => d.down === c.id).sort((a, b) => b.flow - a.flow)[0];
    const mid = up ? [c.x + (to.x - up.x) * .16, c.y + (to.y - up.y) * .16] : [(c.x + to.x) / 2 + 5, (c.y + to.y) / 2 - 5];
    el('path', { d: `M${c.x} ${c.y}Q${mid} ${to.x} ${to.y}${to.coast ? `L${end}` : ''}`, 'stroke-width': Math.min(4.5, 1 + c.flow * .16) }, riv);
  }
  function shoreNear(c) { let b, m = Infinity; c.poly.forEach((p, i) => { if (p[2] >= 0 && cells[p[2]].land) return; const q = c.poly[(i + 1) % c.poly.length], x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, d = Math.hypot(x - c.x, y - c.y); if (d < m) { m = d; b = [x, y]; } }); return b; }
  const hills = el('g', { class: 'hills' }, svg), r = rng(world.seed);
  for (const c of dry) if (c.h > .56) for (let i = 0, n = c.h > .68 ? 3 : 2; i < n; i++) { const x = c.x + (r() - .5) * 26, y = c.y + 8 + (r() - .5) * 26, s = 5 + (c.h - .5) * 16; el('path', { d: `M${x - s} ${y}L${x} ${y - s * 1.25}L${x + s} ${y}M${x} ${y - s * 1.25}L${x + s * .25} ${y - s * .2}` }, hills); }
  const borderG = el('g', { class: 'borders' }, svg); for (const b of borders) b.el = el('path', { d: b.d }, borderG);
  const reach = el('path', { class: 'reach' }, svg), chosen = el('path', { class: 'chosen' }, svg);
  const words = el('g', { class: 'words' }, svg);
  for (const c of dry) { dot[c.id] = el('circle', { cx: c.x, cy: c.y, r: 2.2 }, words); label[c.id] = el('text', { x: c.x, y: c.y }, words); }
  landG.addEventListener('click', e => { const t = e.target.dataset.town; if (t) onPick(+t); });

  // Colour is a shadow of speech itself: every innovation nudges a town's colour in its own random direction,
  // so towns that share a history share a colour, and the distance between colours is the distance between tongues.
  const sums = new WeakMap(), sum = s => { let v = sums.get(s); if (!v) { v = [0, 0, 0]; for (const m of s.marks) world.marks[m].vec.forEach((x, i) => { v[i] += x; }); sums.set(s, v); } return v; };
  const spreadOf = now => { const vs = dry.flatMap(c => now[c.id] ? [sum(now[c.id])] : []), mean = [0, 1, 2].map(i => vs.reduce((s, v) => s + v[i], 0) / vs.length); return { mean, far: Math.sqrt(vs.reduce((s, v) => s + v.reduce((q, x, i) => q + (x - mean[i]) ** 2, 0), 0) / vs.length) }; };
  const tint = (s, mean) => { const v = sum(s).map((x, i) => Math.tanh((x - mean[i]) / full * .9)); return `oklab(${(.88 + v[2] * .04).toFixed(3)} ${(v[0] * .09).toFixed(3)} ${(.02 + v[1] * .09).toFixed(3)})`; };
  const full = spreadOf(world.history.at(-1)).far || 1;

  return {
    color: (t, id) => world.history[t][id] ? tint(world.history[t][id], spreadOf(world.history[t]).mean) : null,
    show(t, text, { town, law } = {}) {
      const now = world.history[t], { mean } = spreadOf(now), size = svg.clientWidth / (box[2] - box[0]) || 1, fs = Math.max(12.5, Math.min(17, 15 * size)) / size;
      for (const c of dry) {
        const s = now[c.id];
        path[c.id].classList.toggle('empty', !s);
        path[c.id].style.fill = s ? tint(s, mean) : '';
      }
      for (const b of borders) { const x = now[b.a], y = now[b.b], k = x && y ? world.kin(x, y) : 1; b.el.setAttribute('class', !x !== !y ? 'frontier' : k < .45 ? 'tongue' : k < .72 ? 'dialect' : ''); }
      // labels: biggest languages speak first, and nobody talks over anybody
      words.style.fontSize = fs + 'px';
      const placed = [], order = town !== undefined ? [town] : [], langs = languages(world, t), rest = [];
      for (const l of langs) { order.push(l[0]); rest.push(...l.slice(1)); }
      const done = new Set();
      for (const c of dry) { label[c.id].textContent = ''; dot[c.id].style.display = now[c.id] ? '' : 'none'; }
      for (const id of [...order, ...rest]) {
        if (done.has(id) || !now[id]) continue; done.add(id);
        const c = cells[id], str = text(now[id], id), w = (str.replace(/\u0303/g, '').length * .56 + .5) * fs, b = [c.x - w / 2, c.y - fs * .6, c.x + w / 2, c.y + fs * .55];
        if (placed.some(p => p[0] < b[2] && p[2] > b[0] && p[1] < b[3] && p[3] > b[1])) continue;
        placed.push(b); label[id].textContent = str; dot[id].style.display = 'none';
      }
      chosen.setAttribute('d', town !== undefined ? cells[town].path : '');
      const has = id => law !== undefined && now[id]?.marks.has(law);
      reach.setAttribute('d', law === undefined ? '' : borders.filter(b => has(b.a) !== has(b.b)).map(b => b.d).join('') + '');
      svg.classList.toggle('lawful', law !== undefined);
      if (law !== undefined) for (const c of dry) path[c.id].classList.toggle('untouched', !has(c.id));
      else for (const c of dry) path[c.id].classList.remove('untouched');
    },
  };
}
