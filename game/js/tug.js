// tug.js — Isa's tug code, live. While a chapter listens, Space presses are rope tugs (tap ·, hold —, pause = word).
// Pulses travel the rope both ways, Wren tugs words back, her questions open answer windows (silence is recorded),
// a tug while she is on a hard move can pull her off, and a codebook card fades as you learn the words.
(function () {
  const SL = window.SL, A = SL.art, W = SL.W, I = SL.input, cam = SL.cam;
  const T = SL.tug = {};
  const F = () => SL.state.flags;
  const GOLD = '#ffd48a', CORAL = '#ff8a76';
  let parser = SL.TugParser(), clock = 0, riskDown = false, lostWord = false;

  // chapter setup calls this: forget the last scene's rope and listeners
  T.reset = function () {
    T.on = false; T.rope = null; T.path = null; T.rev = false; T.risky = null; T.onYank = null; T.onWord = null; T.lost = null; T.coach = false;
    T.pulses = []; T.out = ''; T.outWord = null; T.outT = 9; T.in = ''; T.inWord = null; T.inT = 9; T.asking = null; T.sending = false;
    T.cardT = 0; T.fresh = {}; T.hitC = 0; T.hitW = 0; T.hudA = 0; T.note = null; T.noteT = 9;
    parser.reset();
  };
  T.reset();
  // o: {rope: SL.Rope (index 0 = Cal unless rev), path: () => [[x,y]...] Cal→Wren, risky(), onYank(), onWord(w), lost(),
  //     coach: explain a tug that isn't a word even with no question open (not while belay pulls double as tugs)}
  T.begin = function (o) { Object.assign(T, { rope: null, path: null, rev: false, risky: null, onYank: null, onWord: null, lost: null, coach: false }, o); T.on = true; parser = SL.TugParser(SL.settings.assist ? { gap: 1.3, max: 2.2 } : null); }; // Assist: longer pauses and holds stay one word
  T.end = function () { T.on = false; parser.reset(); if (T.asking && !T.asking.result) T.asking.result = 'silence'; };
  T.known = () => F().tugWords || [];
  T.learn = function (...ws) {
    const k = T.known().slice();
    for (const w of ws) if (!k.includes(w)) { k.push(w); T.fresh[w] = 4; }
    F().tugWords = k; T.cardT = 7;
  };
  T.say = (text, t) => { T.note = text; T.noteT = 0; T.noteDur = t || 2.6; };

  // ---------- rope geometry ----------
  function pts() {
    if (T.path) return T.path();
    const r = T.rope; if (!r || !r.init) return null;
    const out = []; for (let i = 0; i < r.n; i++) out.push([r.x[i], r.y[i]]);
    return T.rev ? out.reverse() : out;
  }
  function along(P, s) { // point at fraction s of the arc length, 0 = Cal's end
    let L = 0; const seg = [];
    for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); seg.push(d); L += d; }
    let want = SL.clamp(s, 0, 1) * L;
    for (let i = 0; i < seg.length; i++) {
      if (want <= seg[i] || i === seg.length - 1) { const k = seg[i] ? Math.min(1, want / seg[i]) : 0, a = P[i], b = P[i + 1]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
      want -= seg[i];
    }
    return P[0];
  }

  // ---------- pulses ----------
  function pulse(from, long, lost) {
    T.pulses.push({ from, long, lost, t: 0, dur: long ? 0.8 : 0.55, s: from === 'cal' ? 0 : 1 });
  }
  function kink(p, k) { // shove the verlet rope sideways where the pulse is: the kink travels with it
    const r = T.rope; if (!r || !r.init || T.path) return;
    const n = r.n, idx = Math.round((T.rev ? 1 - p.s : p.s) * (n - 1));
    if (idx <= 0 || idx >= n - 1) return;
    const tx = r.x[idx + 1] - r.x[idx - 1], ty = r.y[idx + 1] - r.y[idx - 1], l = Math.hypot(tx, ty) || 1, amp = (p.long ? 0.045 : 0.028) * (1 - k * 0.5);
    r.x[idx] -= ty / l * amp; r.y[idx] += tx / l * amp;
  }
  function arrive(p) {
    if (p.from === 'cal') { T.hitW = 1; return; } // she felt it
    T.in += p.long ? '-' : '.'; T.inT = 0; T.hitC = 1; T.hudA = 1;
    cam.shake(p.long ? 0.13 : 0.07);
    SL.audio && (SL.audio.thump(p.long ? 0.3 : 0.18), SL.audio.note(p.long ? 6 : 9, 0.06, p.long ? 1.1 : 0.4));
  }
  // a raw pulse with no word attached (e.g. the "kick" tug in the crevasse haul)
  T.fire = function (from, long) {
    pulse(from, long);
    if (from === 'cal') { cam.shake(long ? 0.08 : 0.04); SL.audio && (SL.audio.thump(long ? 0.3 : 0.18), SL.audio.note(long ? -1 : 2, 0.045, long ? 0.9 : 0.3)); }
  };

  // ---------- Wren tugs a word (or a raw code) down the rope; returns {done} for `yield` ----------
  T.send = function (word, o) {
    o = o || {};
    const job = { done: false }, code = SL.tugCode(word) || word;
    SL.run((function* () {
      yield () => !T.sending;
      T.sending = true; T.in = ''; T.inWord = null; T.hudA = 1;
      for (const s of code) { pulse('wren', s === '-', !!(o.lost && o.lost())); yield (s === '-' ? 0.8 : 0.55) + 0.22; }
      yield 0.3;
      T.inWord = SL.tugWord(T.in) || '?'; T.inT = 0; T.sending = false; // a pulse lost in the wind garbles the word
      if (T.known().includes(T.inWord)) T.fresh[T.inWord] = Math.max(T.fresh[T.inWord] || 0, 1.5);
      job.done = true;
    })(), SL.scene);
    return job;
  };

  // ---------- a question on the rope: o = {q: word she sends first, win, quiet (not a question: no silence), silence: {c, w, id}, lost}
  // returns {result}: a known word, 'silence', or 'yank' (you tugged her off mid-move)
  T.ask = function (o) {
    o = o || {};
    const a = { result: null, q: o.q || null, accept: o.accept || null, t: 0, win: (o.win || 8) * SL.assistK(), tried: false };
    a.win0 = a.win;
    SL.run((function* () {
      if (o.q) yield T.send(o.q, { lost: o.lost }); else { T.in = ''; T.inWord = null; } // her old word isn't the question
      a.t = 0; T.asking = a; T.hudA = 1;
      // a word in progress gets a grace period, but a rope held down (belaying) can't stall the question forever
      yield () => { if (!a.result && (a.t >= a.win && parser.t0 == null && !parser.code || a.t >= a.win + 3)) a.result = 'silence'; return !!a.result; };
      if (T.asking === a) T.asking = null;
      if (!o.quiet) {
        const st = F(); (st.tugLog = st.tugLog || []).push({ ch: SL.state.chapter, q: o.q || '', a: a.result });
        // a fumbled answer (tried, never landed) is neither presence nor a silence: callers see 'silence' + a.tried
        if (a.result !== 'yank' && !(a.result === 'silence' && a.tried)) SL.adj({ trust: a.result === 'silence' ? -SL.PRESENCE : SL.PRESENCE }); // being there on the rope is the trust axis of the endings
        if (a.result === 'silence' && !a.tried) {
          st.tugSilence = (st.tugSilence || 0) + 1;
          const s = o.silence || {};
          // gap: a question left hanging, not a kindness (ch5 and ch10 answer gaps differently)
          SL.silenceMark && SL.silenceMark({ gap: true, id: s.id || 'tug:' + SL.state.chapter + ':' + (o.q || 'ask'), c: s.c || 'She asked ' + (o.q || 'me something') + ' on the rope. I let it hang there.', w: s.w || 'I tugged ' + (o.q || 'a question') + ' and the rope just hung there.' });
        }
      }
    })(), SL.scene);
    return a;
  };

  // ---------- listening ----------
  function down() {
    if (!parser.code) { T.out = ''; T.outWord = null; } // a new word: don't show the last one as if it's being sent
    parser.down(clock); riskDown = !!(T.risky && T.risky());
    SL.audio && SL.audio.step(0.7);
  }
  // a try that didn't make a word: say why, and give her question a few more seconds
  function fumble(msg) {
    T.say(msg);
    const a = T.asking; if (!a || a.result) return;
    a.tried = true; a.win = Math.min(a.win0 + 4, Math.max(a.win, a.t + 3));
  }
  function up() {
    const h = clock - parser.t0, s = parser.up(clock);
    SL.audio && SL.audio.creak(0);
    if (s === 'hold') { // just holding the rope, not talking (a brace in a gust is not a try)
      T.out = '';
      if (h < 3.5 && (T.asking || T.coach) && !(T.lost && T.lost())) fumble('too long — that\'s just holding the rope. Let go once it creaks');
      return;
    }
    if (!s) return;
    if (riskDown) { yank(); return; } // only a tug that STARTS mid-move pulls her; letting go of a belay pull is not a tug
    const lost = !!(T.lost && T.lost());
    if (lost) lostWord = true;
    pulse('cal', s === '-', lost);
    T.out = parser.code; T.outWord = null; T.outT = 0; T.hudA = 1;
    cam.shake(s === '-' ? 0.09 : 0.05);
    SL.audio && (SL.audio.thump(s === '-' ? 0.32 : 0.2), SL.audio.note(s === '-' ? -1 : 2, 0.045, s === '-' ? 0.9 : 0.3));
  }
  function yank() {
    parser.reset(); T.out = ''; lostWord = false;
    F().tugYank = (F().tugYank || 0) + 1;
    cam.shake(0.35); SL.hitstop(0.05); SL.audio && (SL.audio.thump(0.7), SL.audio.snap());
    pulse('cal', true);
    if (T.asking) T.asking.result = 'yank';
    T.onYank && T.onYank();
  }
  function word(w) {
    const known = T.known().includes(w.word) ? w.word : null;
    T.outWord = lostWord ? '~' : known || '?'; T.outT = 0; T.out = w.code;
    if (lostWord) { lostWord = false; fumble('the wind took part of it — she didn\'t get that'); return; }
    if (!known) { // belay pulls are just pulls: only explain when she's listening for a word
      SL.audio && SL.audio.tick();
      if (T.asking || T.coach) fumble(w.code.length === 1 ? 'the pause ended the word — tug it all in one go' : (w.code.length > 5 ? '…' : SL.tugGlyphs(w.code)) + '  isn\'t a word in the book');
      return;
    }
    F().tugN = (F().tugN || 0) + 1;
    const said = F().tugSaid = F().tugSaid || {}; said[known] = (said[known] || 0) + 1;
    SL.audio && SL.audio.note(4, 0.04, 0.9);
    if (T.asking && !T.asking.result && (!T.asking.accept || T.asking.accept.includes(known))) T.asking.result = known; // accept: only these words answer (storm braces spell TAKE by accident)
    else if (T.asking && !T.asking.result) fumble(known + ' doesn\'t answer ' + (T.asking.q || 'her') + ' — SAFE does');
    else T.onWord && T.onWord(known);
  }

  T.update = function (dt) {
    const rdt = SL.rdt || dt; clock += rdt;
    T.hitC = Math.max(0, T.hitC - rdt * 3); T.hitW = Math.max(0, T.hitW - rdt * 3);
    T.outT += rdt; T.inT += rdt; T.noteT += rdt; T.cardT = Math.max(0, T.cardT - rdt);
    for (const k in T.fresh) T.fresh[k] = Math.max(0, T.fresh[k] - rdt);
    if (T.asking) T.asking.t += dt;
    if (T.on) {
      if (I.released && parser.t0 != null) up();
      if (I.pressed) down();
      if (!I.down && parser.t0 != null) up(); // keyup lost to a blur/pause
      if (I.down && parser.t0 != null) { const h = clock - parser.t0; SL.audio && SL.audio.creak(h > parser.o.dash && h < parser.o.max ? 0.5 : 0); }
      const w = parser.tick(clock, null);
      if (w) word(w);
    }
    const busy = T.on || T.asking || T.sending || T.pulses.length;
    T.hudA = SL.damp(T.hudA, busy ? 1 : 0, busy ? 8 : 1.5, rdt);
    for (let i = T.pulses.length - 1; i >= 0; i--) {
      const p = T.pulses[i]; p.t += dt; // game time: stays in step with T.send under slow-mo and hit-stop
      const k = Math.min(1, p.t / p.dur); p.s = p.from === 'cal' ? k : 1 - k;
      if (p.lost && k > 0.55) { T.pulses.splice(i, 1); continue; } // the wind ate it halfway
      kink(p, k);
      if (k >= 1) { T.pulses.splice(i, 1); arrive(p); }
    }
  };

  // ---------- drawing (screen space; call after cam.end) ----------
  T.draw = function (c) {
    const P = (T.pulses.length || T.hitC > 0 || T.hitW > 0 || T.asking) ? pts() : null;
    if (P && P.length > 1) {
      for (const p of T.pulses) {
        const col = p.from === 'cal' ? GOLD : CORAL, r = p.long ? 26 : 16, back = p.from === 'cal' ? -1 : 1;
        for (let j = 3; j >= 0; j--) { // a bright bead with a short tail; long tugs are longer and fatter
          const q = along(P, p.s + back * j * (p.long ? 0.035 : 0.018)), s = cam.toScreen(q[0], q[1]);
          A.glow(c, s[0], s[1], r * (1 - j * 0.18), col, (p.lost ? 0.45 : 0.85) * (1 - j * 0.22));
        }
        const q = along(P, p.s), s = cam.toScreen(q[0], q[1]);
        c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(s[0], s[1], p.long ? 4.5 : 3, 0, 6.283); c.fill();
      }
      const e0 = cam.toScreen(P[0][0], P[0][1]), e1 = cam.toScreen(P[P.length - 1][0], P[P.length - 1][1]);
      if (T.hitC > 0) ring(c, e0, CORAL, T.hitC);
      if (T.hitW > 0) ring(c, e1, GOLD, T.hitW);
      if (T.asking && !T.asking.result) { // her question hangs at her end of the rope
        const x = SL.clamp(e1[0], 30, W - 30), y = SL.clamp(e1[1], 30, SL.H - 30), k = Math.max(0, 1 - T.asking.t / T.asking.win);
        c.lineWidth = 3; c.strokeStyle = SL.art.rgba(CORAL, 0.8); c.beginPath(); c.arc(x, y, 18 + 3 * Math.sin(SL.time * 6), -Math.PI / 2, -Math.PI / 2 + k * 6.283); c.stroke();
      }
    }
    if (T.hudA > 0.01) hud(c);
    if (T.hudA > 0.01 && (T.on || T.asking || T.sending || T.cardT > 0)) card(c);
  };
  function ring(c, p, col, k) {
    c.lineWidth = 3 * k; c.strokeStyle = SL.art.rgba(col, k); c.beginPath(); c.arc(p[0], p[1], 10 + (1 - k) * 26, 0, 6.283); c.stroke();
    A.glow(c, p[0], p[1], 30 * k, col, 0.6 * k);
  }
  function hud(c) {
    const a = T.hudA, x = 24, y = 56, note = T.note && T.noteT < T.noteDur;
    c.save(); c.globalAlpha = a;
    c.fillStyle = 'rgba(10,12,20,0.55)'; SL.rr(c, x, y, 360, (T.on ? 104 : 62) + (note ? 30 : 0), 12); c.fill();
    c.textBaseline = 'middle'; c.textAlign = 'left';
    // Wren's row: glyphs as they arrive in your hands, then the word
    c.font = '600 13px ' + SL.FONT; c.fillStyle = CORAL; c.fillText('WREN', x + 14, y + 22);
    const inA = T.sending || T.asking ? 1 : SL.clamp(4 - T.inT, 0, 1);
    c.globalAlpha = a * inA;
    c.font = '30px ' + SL.FONT; c.fillStyle = '#ffd9cf'; c.fillText(SL.tugGlyphs(T.in), x + 74, y + 22);
    const iw = c.measureText(SL.tugGlyphs(T.in)).width;
    if (T.inWord) { c.font = '600 20px ' + SL.FONT; c.fillStyle = CORAL; c.fillText('→ ' + T.inWord, x + 86 + iw, y + 22); }
    if (T.asking && !T.asking.result) { // answer window
      const k = Math.max(0, 1 - T.asking.t / T.asking.win);
      c.globalAlpha = a; c.fillStyle = 'rgba(255,255,255,0.15)'; c.fillRect(x + 74, y + 40, 270, 4);
      c.fillStyle = k < 0.3 ? '#ff9a8a' : CORAL; c.fillRect(x + 74, y + 40, 270 * k, 4);
      c.font = 'italic 12px ' + SL.FONT; c.fillStyle = 'rgba(255,230,220,0.8)'; c.fillText('answer her', x + 14, y + 43);
    }
    c.globalAlpha = a;
    if (T.on) {
      // your row: the word you're tugging, then what it means
      c.font = '600 13px ' + SL.FONT; c.fillStyle = GOLD; c.fillText('YOU', x + 14, y + 72);
      const outA = parser.code || parser.t0 != null ? 1 : SL.clamp(3 - T.outT, 0, 1), code = parser.code || T.out;
      const gl = code.length > 5 ? '… ' + SL.tugGlyphs(code.slice(-4)) : SL.tugGlyphs(code); // belay pulls run on; keep the row inside the box
      c.globalAlpha = a * outA; c.font = '30px ' + SL.FONT; c.fillStyle = '#fff1d6'; c.fillText(gl, x + 74, y + 72);
      const gw = c.measureText(gl).width;
      const guess = parser.code ? SL.tugWord(parser.code, T.known()) : null, wd = parser.code ? (guess ? guess + '…' : '') : T.outWord;
      if (wd) { c.font = '600 20px ' + SL.FONT; c.fillStyle = parser.code ? 'rgba(255,212,138,0.55)' : wd === '?' || wd === '~' ? '#a9b4c4' : GOLD; c.fillText('→ ' + wd, x + 86 + gw, y + 72); }
      // hold meter: tap | long | just holding
      c.globalAlpha = a;
      const bx = x + 74, by = y + 92, bw = 270, D = parser.o.dash, M = parser.o.max, sc = bw / (M + 0.3);
      c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(bx, by, D * sc, 4); c.fillStyle = 'rgba(255,212,138,0.25)'; c.fillRect(bx + D * sc, by, (M - D) * sc, 4); c.fillStyle = 'rgba(150,160,175,0.2)'; c.fillRect(bx + M * sc, by, 0.3 * sc, 4);
      if (parser.t0 != null) { const h = clock - parser.t0; c.fillStyle = h < D ? '#ffffff' : h < M ? GOLD : '#8a93a3'; c.fillRect(bx, by - 2, Math.min(h, M + 0.3) * sc, 8); }
      c.font = 'italic 13px ' + SL.FONT; c.fillStyle = 'rgba(240,230,210,0.8)'; c.fillText('tap ·', bx, by + 13); c.fillText('hold —', bx + D * sc + 4, by + 13); c.fillText('holding', bx + M * sc - 6, by + 13);
    }
    if (note) { c.globalAlpha = a * SL.clamp((T.noteDur - T.noteT) * 2, 0, 1); c.font = 'italic 15px ' + SL.FONT; c.fillStyle = '#e9e1d2'; c.fillText(T.note, x + 14, y + (T.on ? 122 : 80)); }
    c.restore();
  }
  function card(c) {
    const k = T.known(); if (!k.length) return;
    const n = F().tugN || 0, learnt = SL.clamp(1 - (n - 8) / 16, 0.2, 1), a = T.hudA * (T.cardT > 0 ? 1 : learnt);
    const x = W - 354, y = 56, w = 330, rh = 27, h = 40 + k.length * rh;
    c.save(); c.globalAlpha = a;
    c.fillStyle = 'rgba(244,234,210,0.93)'; SL.rr(c, x, y, w, h, 8); c.fill();
    c.strokeStyle = 'rgba(120,90,50,0.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 12, y + 30); c.lineTo(x + w - 12, y + 30); c.stroke();
    c.textBaseline = 'middle'; c.textAlign = 'left';
    c.font = 'italic 15px ' + SL.FONT; c.fillStyle = '#6a4a2a'; c.fillText('Isa\'s rope code', x + 14, y + 17);
    c.font = '11px ' + SL.FONT; c.textAlign = 'right'; c.fillStyle = 'rgba(106,74,42,0.6)'; c.fillText('tap ·  hold —  pause', x + w - 12, y + 17); c.textAlign = 'left';
    const pre = parser.code || (T.sending ? T.in : '');
    k.forEach((wd, i) => {
      const e = SL.TUG_WORDS.find(t => t.w === wd); if (!e) return;
      const yy = y + 44 + i * rh, hot = pre && e.code.indexOf(pre) === 0, fr = T.fresh[wd] || 0;
      if (hot || fr > 0) { c.fillStyle = hot ? 'rgba(255,190,90,0.35)' : `rgba(255,150,110,${0.35 * Math.min(1, fr)})`; c.fillRect(x + 6, yy - rh / 2 + 2, w - 12, rh - 4); }
      c.font = '600 20px ' + SL.FONT; c.fillStyle = '#3a2816'; c.fillText(SL.tugGlyphs(e.code), x + 14, yy);
      c.font = '600 14px ' + SL.FONT; c.fillText(wd, x + 84, yy);
      const gloss = wd === 'HERE' && !F().tugHereMeant ? 'Isa\'s word — no meaning written' : e.gloss;
      c.font = 'italic 13px ' + SL.FONT; c.fillStyle = '#6a4a2a'; c.fillText(gloss, x + 150, yy);
    });
    c.restore();
  }
  T.listening = () => T.on;
  T.parser = () => parser;
})();
