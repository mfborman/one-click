// Painted interludes: kitchen, porch, street, living room, farmhouse, depot, apartment.
(function (G) {
  const NX = G.NX, W = NX.W, H = NX.H, gfx = NX.gfx;
  const PAINT = NX.PAINT = {};
  NX.LOOK = {
    hazel: { coat: '#22304a', hair: '#4a2a1a', bun: true, skin: '#d9b394' },
    dell: { coat: '#8a2e26', hair: '#7a4420', longHair: true, scarf: '#e8d6a8', skin: '#e0bc9c' },
    pruitt: { coat: '#4a3a28', hair: '#9a9a90', hat: '#2a2018', skin: '#c8a080' },
    frank: { coat: '#3a3a44', hair: '#8a8078', hat: '#22222a', skin: '#c8a488' },
    odell: { coat: '#4a3a4a', hair: '#7a7070', hat: '#2a1a2a', skin: '#d4b098' },
    sam: { coat: '#3a4a2a', hair: '#2a1a10', skin: '#c89a78' },
    ruth: { coat: '#6a4a6a', hair: '#c8a060', longHair: true, skin: '#e8c8a8' },
    voss: { coat: '#2a2c34', hair: '#b8b0a0', hat: '#1a1a20', skin: '#d0b4a0' },
  };
  const look = (who, extra) => Object.assign({}, NX.LOOK[who] || {}, extra || {});
  NX.look = look;
  // distance between sisters from bond: closer when warm
  NX.gap = (base) => base + NX.clamp(-NX.S.stats.bond * 9, -60, 120);

  function skyFor(time) {
    return {
      dawn: ['#3a3a6a', '#e8a070'], day: ['#8aa0b8', '#d8d8d0'], dusk: ['#2a2a4a', '#c87050'], night: ['#060a1c', '#1d2a4a'],
      gray: ['#6a7480', '#a8acb0'], storm: ['#2a3038', '#5a6068'], spring: ['#7ab0d8', '#f0e0c0'],
    }[time] || ['#060a1c', '#1d2a4a'];
  }
  function windowView(c, x, y, w, h, time, o) {
    const [a, b] = skyFor(time);
    const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, a); g.addColorStop(1, b);
    c.fillStyle = g; c.fillRect(x, y, w, h);
    if (time === 'night') { const r = NX.rng(3); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,250,230,${r() * 0.8})`; c.fillRect(x + r() * w, y + r() * h * 0.6, 1.2, 1.2); } }
    c.fillStyle = time === 'night' ? '#0c1020' : time === 'dawn' ? '#4a3a5a' : '#5a6070';
    c.beginPath(); c.moveTo(x, y + h * 0.75);
    for (let i = 0; i <= w; i += 6) c.lineTo(x + i, y + h * (0.62 + 0.1 * Math.sin(i * 0.02 + 1) + 0.05 * Math.sin(i * 0.07)));
    c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.fill();
    c.fillStyle = time === 'night' ? '#060810' : 'rgba(40,40,50,0.8)';
    c.beginPath(); c.moveTo(x, y + h * 0.88); for (let i = 0; i <= w; i += 6) c.lineTo(x + i, y + h * (0.84 + 0.04 * Math.sin(i * 0.05 + 3))); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.fill();
    if (o && o.snow) { c.fillStyle = 'rgba(240,245,255,0.75)'; c.fillRect(x, y + h * 0.93, w, h * 0.07); }
  }
  function frame(c, x, y, w, h, col) {
    c.fillStyle = col || '#e8e0cc'; c.fillRect(x - 10, y - 10, w + 20, 10); c.fillRect(x - 10, y + h, w + 20, 14); c.fillRect(x - 10, y, 10, h); c.fillRect(x + w, y, 10, h);
    c.fillRect(x + w / 2 - 4, y, 8, h); c.fillRect(x, y + h / 2 - 4, w, 8);
  }
  function floorChecker(c, y0, colA, colB) {
    for (let r = 0; r < 8; r++) {
      const y = y0 + Math.pow(r / 8, 1.4) * (H - y0), y2 = y0 + Math.pow((r + 1) / 8, 1.4) * (H - y0);
      for (let i = -12; i < 12; i++) {
        const xa = W / 2 + i * (40 + r * 14), xb = W / 2 + (i + 1) * (40 + r * 14);
        const xa2 = W / 2 + i * (40 + (r + 1) * 14), xb2 = W / 2 + (i + 1) * (40 + (r + 1) * 14);
        c.fillStyle = (i + r) % 2 ? colA : colB;
        c.beginPath(); c.moveTo(xa, y); c.lineTo(xb, y); c.lineTo(xb2, y2); c.lineTo(xa2, y2); c.fill();
      }
    }
  }
  function people(c, sc, def, light) {
    (def.people || []).forEach(p => {
      const o = typeof p === 'function' ? p(NX.S, sc) : p;
      if (!o) return;
      const L = look(o.who, o);
      if (!L.pose) L.pose = o.sit ? 'sit' : 'stand';
      if (o.arm != null && !o.armF) L.armF = [-(o.arm * 2.2), -0.3];
      if (!L.light) L.light = light || [-1, -0.4];
      gfx.figure(c, L);
    });
  }
  function shade(c, a) { c.fillStyle = `rgba(0,0,0,${a})`; c.fillRect(0, 0, W, H); }

  PAINT.kitchen = {
    draw(c, sc, def) {
      const time = def.time || 'dawn', t = NX.Game.t;
      const light = time === 'dawn' ? '#ffb07a' : time === 'night' ? '#7f9fd8' : time === 'day' ? '#fff0d0' : '#c8d0e0';
      c.fillStyle = '#191512'; c.fillRect(0, 0, W, H);
      for (let x = 0; x < W; x += 34) { c.fillStyle = 'rgba(255,235,200,0.022)'; c.fillRect(x, 0, 14, 500); }
      // wainscot + floor
      c.fillStyle = '#231b15'; c.fillRect(0, 420, W, 90);
      c.fillStyle = 'rgba(255,220,180,0.06)'; c.fillRect(0, 420, W, 3);
      const fg = c.createLinearGradient(0, 510, 0, H); fg.addColorStop(0, '#2a1f17'); fg.addColorStop(1, '#120d0a');
      c.fillStyle = fg; c.fillRect(0, 510, W, H - 510);
      for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(0, 520 + i * i * 2.6, W, 1); }
      // window + light
      const wx = 150, wy = 110, ww = 290, wh = 250;
      gfx.glow(c, wx + ww / 2, wy + wh / 2, 420, light, time === 'night' ? 0.12 : 0.28);
      windowView(c, wx, wy, ww, wh, time, { snow: true });
      c.fillStyle = '#2a1d14'; c.fillRect(wx - 12, wy - 12, ww + 24, 12); c.fillRect(wx - 12, wy + wh, ww + 24, 16); c.fillRect(wx - 12, wy, 12, wh); c.fillRect(wx + ww, wy, 12, wh);
      c.fillRect(wx + ww / 2 - 4, wy, 8, wh); c.fillRect(wx, wy + wh / 2 - 4, ww, 8);
      // curtains
      [[wx - 40, 1], [wx + ww + 40, -1]].forEach(([x, d]) => { c.fillStyle = '#3a1a16'; c.beginPath(); c.moveTo(x, wy - 26); c.quadraticCurveTo(x + d * 44, wy + 90, x + d * 18, wy + wh + 40); c.lineTo(x - d * 6, wy + wh + 40); c.lineTo(x - d * 6, wy - 26); c.fill(); });
      // light pool on the floor and table (soft)
      gfx.glow(c, 640, 600, 380, light, time === 'night' ? 0.05 : 0.13);
      gfx.glow(c, 560, 512, 240, light, time === 'night' ? 0.04 : 0.12);
      // shelf + radio
      c.fillStyle = '#2e2018'; c.fillRect(800, 250, 200, 9);
      c.fillStyle = '#3a2418'; gfx.rr(c, 830, 192, 120, 58, 12); c.fill();
      c.fillStyle = 'rgba(255,200,120,0.25)'; gfx.rr(c, 846, 204, 40, 34, 6); c.fill();
      if (def.radioOn !== false) { c.fillStyle = '#ffcf87'; gfx.rr(c, 896, 204, 40, 16, 3); c.fill(); gfx.glow(c, 916, 212, 70, '#ffb050', 0.4 + 0.05 * Math.sin(t * 3)); }
      // stove (dark enamel) at right
      c.fillStyle = '#2a2826'; gfx.rr(c, 1060, 330, 180, 190, 8); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.06)'; c.fillRect(1064, 334, 172, 4);
      c.fillStyle = '#141210'; c.fillRect(1080, 380, 140, 100);
      // chairs (back one)
      c.fillStyle = '#1e140e'; c.fillRect(900, 430, 8, 200); c.fillRect(900, 520, 70, 8); c.fillRect(962, 520, 8, 110);
      // table (side view)
      c.fillStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.ellipse(700, 650, 300, 22, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#2a1c12'; c.fillRect(480, 528, 14, 120); c.fillRect(900, 528, 14, 120);
      c.fillStyle = '#d8cdb8'; c.fillRect(460, 512, 476, 12);
      c.fillStyle = '#b8a890'; c.beginPath(); c.moveTo(460, 524); c.lineTo(936, 524); c.lineTo(942, 560); c.lineTo(454, 560); c.fill();
      c.fillStyle = 'rgba(150,40,40,0.35)'; for (let i = 0; i < 16; i++) c.fillRect(462 + i * 30, 524, 14, 36);
      { const [lr, lg, lb] = gfx.hexRgb(light); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(${lr},${lg},${lb},0.12)`; c.fillRect(460, 512, 476, 12); c.restore(); }
      // hanging lamp at night
      if (time === 'night' || def.lamp) { c.strokeStyle = '#000'; c.beginPath(); c.moveTo(700, 0); c.lineTo(700, 160); c.stroke(); c.fillStyle = '#1a2418'; c.beginPath(); c.moveTo(650, 185); c.quadraticCurveTo(700, 140, 750, 185); c.fill(); gfx.glow(c, 700, 200, 420, '#ffcf87', 0.4); }
      if (def.props) def.props(c, sc, NX.S);
      people(c, sc, def, [-1, -0.45]);
      if (time === 'dawn') { c.fillStyle = 'rgba(60,30,50,0.12)'; c.fillRect(0, 0, W, H); }
    },
  };
  PAINT.porch = {
    draw(c, sc, def) {
      const time = def.time || 'gray', night = time === 'night';
      gfx.valley(c, 0, 0, W, H * 0.9, { kind: night ? 'clear' : 'fog', seed: 12, moon: night, dawn: night ? 0 : 0.5, lights: night ? 0.7 : 0.2 });
      if (!night) { c.fillStyle = 'rgba(200,205,210,0.35)'; c.fillRect(0, 0, W, H); }
      const gg = c.createLinearGradient(0, 560, 0, H); gg.addColorStop(0, night ? '#3a4250' : '#e8ecf0'); gg.addColorStop(1, night ? '#1a1e26' : '#c8ccd4');
      c.fillStyle = gg; c.fillRect(0, 560, W, 160);
      // house wall (clapboard)
      c.fillStyle = night ? '#4a4640' : '#c8c0b0'; c.fillRect(0, 120, 380, 460);
      for (let y = 130; y < 580; y += 18) { c.fillStyle = 'rgba(0,0,0,0.14)'; c.fillRect(0, y, 380, 2); }
      c.fillStyle = '#2a2018'; c.fillRect(120, 300, 120, 220);
      c.fillStyle = night ? 'rgba(255,190,110,0.9)' : 'rgba(255,200,120,0.6)'; c.fillRect(136, 316, 88, 80);
      // porch floor + steps
      c.fillStyle = night ? '#4a4034' : '#7a6a58'; c.fillRect(0, 520, 760, 26);
      for (let i = 0; i < 3; i++) { c.fillStyle = night ? (i % 2 ? '#3a3228' : '#4a4034') : (i % 2 ? '#6a5a48' : '#7a6a58'); c.fillRect(380 + i * 20, 546 + i * 22, 380 - i * 20, 22); }
      c.fillStyle = night ? '#8a8a84' : '#efefef'; c.fillRect(380, 518, 380, 4);
      // posts + roof
      c.fillStyle = night ? '#9a948a' : '#e8e0d0'; c.fillRect(390, 150, 14, 372); c.fillRect(740, 150, 14, 372); c.fillRect(0, 140, 780, 18);
      c.fillStyle = night ? '#b8b8b4' : '#f4f6f8'; c.fillRect(0, 132, 790, 8);
      if (night) { shade(c, 0.35); gfx.glow(c, 180, 360, 420, '#ffb060', 0.35); gfx.glow(c, 560, 560, 300, '#ffb060', 0.12); }
      if (def.rain) { c.strokeStyle = 'rgba(200,210,230,0.5)'; c.lineWidth = 2; for (let i = 0; i < 40; i++) { const x = (i * 97 + NX.Game.t * 30) % 780; c.beginPath(); c.moveTo(x, 158); c.lineTo(x, 166 + (i % 3) * 4); c.stroke(); } }
      people(c, sc, def, night ? [-1, -0.2] : [-1, -0.4]);
    },
    update(sc, dt) {
      const rain = sc.def && sc.def.rain;
      if (rain) { if (Math.random() < dt * 60) sc.parts.add({ x: Math.random() * W * 1.3, y: -10, vx: -60, vy: 640, w: 1, color: 'rgba(190,210,235,0.45)', kind: 'line', life: 1.4 }); }
      else if (Math.random() < dt * 25) sc.parts.add({ x: Math.random() * W * 1.2, y: -10, vx: -10, vy: 30 + Math.random() * 20, r: 1 + Math.random() * 1.6, color: '#ffffff', kind: 'dot', life: 25, wob: 2, ph: Math.random() * 6, a: 0.8 });
    },
  };
  PAINT.street = {
    draw(c, sc, def) {
      gfx.valley(c, 0, 0, W, H, { kind: 'clear', dawn: def.dawn != null ? def.dawn : 0.7, seed: 4, moon: false });
      c.fillStyle = '#d8dce4'; c.fillRect(0, 590, W, 130);
      const bl = [[0, 300, 220, '#2a2228'], [220, 260, 200, '#30262a'], [420, 220, 260, '#2a2026'], [680, 290, 180, '#2c2428'], [860, 250, 240, '#2a2226'], [1100, 310, 180, '#30282c']];
      bl.forEach(([x, y, w, col], i) => {
        c.fillStyle = col; c.fillRect(x, y, w, 600 - y);
        c.fillStyle = 'rgba(240,240,250,0.8)'; c.fillRect(x, y - 6, w, 6);
        for (let k = 0; k < Math.floor(w / 60); k++) { const lit = (i * 3 + k) % 4 === 0; c.fillStyle = lit ? 'rgba(255,200,120,0.75)' : 'rgba(20,20,30,0.8)'; c.fillRect(x + 18 + k * 60, y + 40, 30, 40); if (lit) gfx.glow(c, x + 33 + k * 60, y + 60, 40, '#ffb050', 0.3); }
      });
      c.fillStyle = 'rgba(255,190,110,0.85)'; c.fillRect(520, 260, 60, 46); gfx.glow(c, 550, 283, 80, '#ffb050', 0.4);
      c.fillStyle = 'rgba(232,211,168,0.7)'; c.font = 'bold 12px ' + NX.SERIF; c.textAlign = 'center'; c.fillText('DRUGS · SODA', 550, 420);
      c.strokeStyle = 'rgba(0,0,0,0.8)'; c.lineWidth = 1;
      for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-10, 230 + i * 5); c.quadraticCurveTo(640, 300 + i * 5, 1290, 220 + i * 5); c.stroke(); }
      people(c, sc, def);
    },
    update(sc, dt) { if (Math.random() < dt * 14) sc.parts.add({ x: Math.random() * W * 1.2, y: -10, vx: -8, vy: 25 + Math.random() * 20, r: 1 + Math.random() * 1.4, color: '#ffffff', kind: 'dot', life: 30, wob: 2, ph: Math.random() * 6, a: 0.7 }); },
  };
  PAINT.living = {
    draw(c, sc, def) {
      const t = NX.Game.t;
      c.fillStyle = '#1c1414'; c.fillRect(0, 0, W, H);
      for (let x = 0; x < W; x += 40) { c.fillStyle = 'rgba(255,220,180,0.025)'; c.fillRect(x, 0, 18, 520); }
      c.drawImage(gfx.wood(W, 200, '#2a1a10', 61), 0, 520);
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(0, 520, W, 200);
      windowView(c, 860, 120, 260, 220, 'night', { snow: true }); frame(c, 860, 120, 260, 220, '#5a4a3a');
      // lamp in the corner: the warm key light
      gfx.glow(c, 1120, 420, 420, '#ffcf87', 0.3);
      c.fillStyle = '#2a1a10'; c.fillRect(1116, 430, 8, 170); c.fillStyle = '#c8a870'; c.beginPath(); c.moveTo(1090, 430); c.lineTo(1150, 430); c.lineTo(1136, 390); c.lineTo(1104, 390); c.fill();
      // armchair, rim-lit
      c.fillStyle = '#3a1a16'; gfx.rr(c, 840, 450, 200, 150, 30); c.fill(); c.fillStyle = '#301410'; gfx.rr(c, 860, 390, 160, 120, 30); c.fill();
      c.strokeStyle = 'rgba(255,200,140,0.25)'; c.lineWidth = 3; gfx.rr(c, 860, 390, 160, 120, 30); c.stroke();
      // tree with lights that throw colour on the wall
      const tx = 300, ty = 520;
      c.fillStyle = '#2a1a10'; c.fillRect(tx - 8, ty - 30, 16, 30);
      c.fillStyle = '#0e2a18'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(tx - 110 + i * 22, ty - 30 - i * 70); c.lineTo(tx, ty - 120 - i * 70); c.lineTo(tx + 110 - i * 22, ty - 30 - i * 70); c.fill(); }
      const r = NX.rng(8), cols = ['#ffb347', '#ff6a50', '#7fb8ff', '#b8ff9a'];
      for (let i = 0; i < 26; i++) { const k = r(); const y = ty - 40 - k * 280, w = 100 * (1 - k * 0.8); const x = tx + (r() - 0.5) * w * 1.6; const on = Math.sin(t * 1.5 + i) > -0.3; if (on) { gfx.lampDot(c, x, y, 3.5, cols[i % 4], 0.9); if (i % 3 === 0) gfx.glow(c, x, y, 60, cols[i % 4], 0.08); } }
      gfx.lampDot(c, tx, ty - 410, 7, '#ffe08a', 1); gfx.glow(c, tx, ty - 300, 300, '#ffb070', 0.12);
      if (def.props) def.props(c, sc, NX.S);
      people(c, sc, def, [1, -0.3]);
    },
  };
  PAINT.farm = {
    draw(c, sc, def) {
      c.fillStyle = '#2a1e16'; c.fillRect(0, 0, W, H);
      c.drawImage(gfx.wood(W, 520, '#3a2818', 71, true), 0, 0);
      c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(0, 0, W, 520);
      c.drawImage(gfx.wood(W, 200, '#2a1a10', 72), 0, 520);
      windowView(c, 520, 110, 240, 190, def.time || 'gray', { snow: true }); frame(c, 520, 110, 240, 190, '#5a4030');
      c.strokeStyle = 'rgba(220,235,255,0.6)'; c.lineWidth = 2; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(520 + i * 30, 110); c.lineTo(525 + i * 30, 125 + (i % 3) * 6); c.stroke(); }
      // wood stove
      c.fillStyle = '#151515'; gfx.rr(c, 120, 360, 170, 200, 10); c.fill(); c.fillRect(190, 100, 26, 260);
      const fl = 0.7 + 0.3 * Math.sin(NX.Game.t * 9) * Math.sin(NX.Game.t * 3.3);
      c.fillStyle = `rgba(255,${120 + fl * 60},40,${0.8 * fl})`; c.fillRect(150, 430, 110, 50);
      gfx.glow(c, 205, 455, 380, '#ff8a3a', 0.45 * fl);
      // lantern
      gfx.glow(c, 980, 300, 300, '#ffcf87', 0.4); c.fillStyle = '#c9a24a'; c.fillRect(970, 280, 20, 36);
      c.fillStyle = '#6a4a2a'; c.fillRect(820, 470, 360, 20); c.fillRect(840, 490, 14, 150); c.fillRect(1150, 490, 14, 150);
      people(c, sc, def);
      if (def.props) def.props(c, sc, NX.S);
    },
  };
  PAINT.depot = {
    draw(c, sc, def) {
      const dawn = def.dawn != null ? def.dawn : 0.55;
      gfx.valley(c, 0, 0, W, H, { kind: 'clear', dawn, seed: 21, moon: false, lights: 0.4 });
      // station building
      c.fillStyle = '#2a2024'; c.fillRect(60, 250, 420, 330);
      c.fillStyle = '#1a1418'; c.beginPath(); c.moveTo(40, 254); c.lineTo(270, 190); c.lineTo(500, 254); c.fill();
      c.fillStyle = 'rgba(240,245,250,0.85)'; c.beginPath(); c.moveTo(40, 254); c.lineTo(270, 190); c.lineTo(500, 254); c.lineTo(490, 258); c.lineTo(270, 198); c.lineTo(50, 258); c.fill();
      c.fillStyle = '#e8dcc0'; c.fillRect(170, 290, 200, 30); c.fillStyle = '#2a2024'; c.font = 'bold 18px ' + NX.SERIF; c.textAlign = 'center'; c.fillText('HOLLINS GAP', 270, 312);
      c.fillStyle = 'rgba(255,200,120,0.8)'; c.fillRect(110, 360, 70, 90); c.fillRect(360, 360, 70, 90); gfx.glow(c, 145, 405, 90, '#ffb050', 0.35); gfx.glow(c, 395, 405, 90, '#ffb050', 0.35);
      // phone booth
      c.fillStyle = '#5a1a14'; c.fillRect(500, 380, 60, 200); c.fillStyle = 'rgba(255,220,150,0.5)'; c.fillRect(510, 400, 40, 120); gfx.glow(c, 530, 430, 60, '#ffcf87', 0.4);
      // platform
      c.fillStyle = '#c8ccd4'; c.fillRect(0, 580, W, 40); c.fillStyle = '#e8ecf2'; c.fillRect(0, 576, W, 6);
      c.fillStyle = '#1a1a20'; c.fillRect(0, 620, W, 100);
      c.fillStyle = '#5a5a60'; c.fillRect(0, 650, W, 6); c.fillRect(0, 690, W, 6);
      if (def.train) {
        const tx = def.trainX != null ? def.trainX(sc) : 700;
        c.fillStyle = '#121216'; gfx.rr(c, tx, 430, 640, 200, 10); c.fill();
        c.fillStyle = 'rgba(255,210,140,0.7)'; for (let i = 0; i < 7; i++) c.fillRect(tx + 30 + i * 85, 470, 55, 50);
        c.fillStyle = '#0a0a0c'; c.fillRect(tx - 20, 600, 680, 20);
        gfx.glow(c, tx + 8, 530, 120, '#fff0c0', 0.6);
      }
      people(c, sc, def);
      if (def.props) def.props(c, sc, NX.S);
    },
    update(sc, dt) { if (Math.random() < dt * 18) sc.parts.add({ x: Math.random() * W * 1.2, y: -10, vx: -10, vy: 28 + Math.random() * 20, r: 1 + Math.random() * 1.5, color: '#ffffff', kind: 'dot', life: 30, wob: 2, ph: Math.random() * 6, a: 0.7 }); },
  };
  PAINT.apartment = {
    draw(c, sc, def) {
      c.fillStyle = '#c8b898'; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(255,255,255,0.06)'; for (let x = 0; x < W; x += 50) c.fillRect(x, 0, 25, 560);
      c.drawImage(gfx.wood(W, 170, '#6a4a2a', 81), 0, 560);
      windowView(c, 120, 100, 360, 300, def.time || 'spring'); frame(c, 120, 100, 360, 300, '#f0ece0');
      gfx.shaft(c, 300, 260, 320, 500, -0.5, '#fff4d0', 0.2);
      people(c, sc, def);
      if (def.props) def.props(c, sc, NX.S);
    },
  };
  PAINT.exchange = { // empty exchange at dawn (endings)
    draw(c, sc, def) {
      if (!sc.fake) { sc.fake = new NX.Shift(def.ch || 9); sc.fake.lines.forEach(l => l.gone = !!def.allGone); sc.fake.scan.hx = 330; sc.fake.scan.hy = 600; }
      sc.fake.clock = sc.fake.endMin; sc.fake.t += 0;
      sc.fake.draw(c);
      people(c, sc, def);
      if (def.props) def.props(c, sc, NX.S);
    },
  };
})(window);
