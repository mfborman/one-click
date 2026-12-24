// Two small charts: lines with their uncertainty, and bars. Every value is also in a table underneath.
import { h } from './dom.js';
const NS = 'http://www.w3.org/2000/svg';
const s = (tag, at, parent, text) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (text !== undefined) e.textContent = text; parent?.append(e); return e; };
export const pct = v => Math.round(v * 100) + '%';

const tableOf = (head, rows) => h('details', {}, h('summary', {}, 'The numbers'), h('div', { className: 'scroll' }, h('table', {}, h('thead', {}, h('tr', {}, head.map(x => h('th', {}, x)))), h('tbody', {}, rows.map(r => h('tr', {}, r.map((x, i) => h(i ? 'td' : 'th', {}, x))))))));
const range = ([m, d], f = pct) => `${f(m)} ± ${f(d)}`;

// names: one per series. points: [{x, label, v: [[mean, half-width of the 95% interval], ...]}]
export function lines({ names, points, xTitle, top = 1, diagonal }) {
  const svg = s('svg', { class: 'plot', tabindex: 0, role: 'img', 'aria-label': `${names.join(' and ')}, by ${xTitle}. The numbers are in the table below.` }), tip = h('div', { className: 'tip', hidden: true }), box = h('div', { className: 'chart' }, svg, tip);
  let at = -1, X, Y, H = 300;
  const draw = () => {
    const W = svg.clientWidth; if (!W) return;
    svg.replaceChildren(); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const xs = points.map(p => p.x), lo = Math.min(...xs), hi = Math.max(...xs), end = names.length > 1 ? 4 : 4, L = 44, R = W - 14, B = H - 48, T = 14;
    X = x => L + 8 + (x - lo) / (hi - lo) * (R - L - 16); Y = v => B - v / top * (B - T);
    for (let k = 0; k <= 4; k++) { const v = top * k / 4; s('line', { x1: L, x2: R, y1: Y(v), y2: Y(v), class: k ? 'grid' : 'axis' }, svg); s('text', { x: L - 8, y: Y(v) + 5, class: 'tick', 'text-anchor': 'end' }, svg, pct(v)); }
    let clear = -99; for (const p of points) if (X(p.x) - clear > String(p.label).length * 8 + 14) { clear = X(p.x); s('text', { x: X(p.x), y: B + 20, class: 'tick', 'text-anchor': 'middle' }, svg, p.label); }
    s('text', { x: (L + R) / 2, y: H - 6, class: 'tick', 'text-anchor': 'middle' }, svg, xTitle);
    if (diagonal) s('line', { x1: X(lo), y1: Y(lo), x2: X(hi), y2: Y(hi), class: 'perfect' }, svg);
    names.forEach((_, i) => {
      const ps = points.filter(p => p.v[i]);
      if (ps[0].v[i][1] !== undefined) s('path', { class: `band${i}`, d: 'M' + ps.map(p => `${X(p.x)} ${Y(Math.min(top, p.v[i][0] + p.v[i][1]))}`).join('L') + 'L' + [...ps].reverse().map(p => `${X(p.x)} ${Y(Math.max(0, p.v[i][0] - p.v[i][1]))}`).join('L') + 'Z' }, svg);
      s('path', { class: `line${i}`, d: 'M' + ps.map(p => `${X(p.x)} ${Y(p.v[i][0])}`).join('L') }, svg);
      for (const p of ps) s('circle', { class: `dot${i}`, cx: X(p.x), cy: Y(p.v[i][0]), r: 4.5 }, svg);
    });
    if (at >= 0) s('line', { x1: X(points[at].x), x2: X(points[at].x), y1: T, y2: B, class: 'cross' }, svg);
  };
  const show = i => {
    at = i; tip.hidden = i < 0; draw(); if (i < 0) return;
    const p = points[i]; tip.replaceChildren(h('div', {}, `${p.label} ${p.tip ?? xTitle}`), ...names.map((n, k) => p.v[k] && h('div', { className: `key${k}` }, h('b', {}, p.v[k][1] === undefined ? pct(p.v[k][0]) : range(p.v[k])), ' ', n)).filter(Boolean));
    tip.style.left = Math.min(Math.max(0, X(p.x) + 12), svg.clientWidth - tip.offsetWidth) + 'px';
  };
  svg.onpointermove = e => { const x = e.clientX - svg.getBoundingClientRect().left; show(points.reduce((b, p, i) => Math.abs(X(p.x) - x) < Math.abs(X(points[b].x) - x) ? i : b, 0)); };
  svg.onpointerleave = svg.onblur = () => show(-1); svg.onfocus = () => show(points.length - 1);
  svg.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); show(Math.max(0, Math.min(points.length - 1, at + d))); } };
  new ResizeObserver(draw).observe(svg);
  return h('figure', {}, names.length > 1 && h('div', { className: 'legend' }, names.map((n, i) => h('span', { className: `key${i}` }, n))), box,
    tableOf([xTitle, ...names], points.map(p => [String(p.label), ...names.map((_, i) => !p.v[i] ? '' : p.v[i][1] === undefined ? pct(p.v[i][0]) : range(p.v[i]))])));
}

// rows: [{name, v: [value, ...], note}] one bar per series, all measured against the same top
export function bars({ names, rows, top = 1, format = pct }) {
  return h('figure', {}, names.length > 1 && h('div', { className: 'legend' }, names.map((n, i) => h('span', { className: `key${i} block` }, n))),
    h('div', { className: 'bars' }, rows.map(r => h('div', { className: 'bar' }, h('span', {}, r.name), h('div', {}, r.v.map((v, i) => h('div', { className: 'rail' }, h('i', { className: `fill${i}`, style: `width:${Math.max(.4, v / top * 100)}%` }), h('b', {}, format(v), r.note && i === r.v.length - 1 ? h('small', {}, ' ' + r.note) : ''))))))));
}
