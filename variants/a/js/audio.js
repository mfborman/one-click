// Procedural WebAudio: ambience beds, generative pad + plucks, motifs, SFX. All in key.
(function () {
  'use strict';
  const A = { ready: false, volume: 0.8, muted: false };
  let ctx, master, comp, music, amb, sfx, revIn, rev, noiseBuf, voices = 0;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  A.init = function () {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = A.volume;
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12; comp.ratio.value = 10; comp.attack.value = 0.004; comp.release.value = 0.25;
    master.connect(comp); comp.connect(ctx.destination);
    music = ctx.createGain(); music.gain.value = 0.55; music.connect(master);
    amb = ctx.createGain(); amb.gain.value = 0.7; amb.connect(master);
    sfx = ctx.createGain(); sfx.gain.value = 0.8; sfx.connect(master);
    // reverb: decaying stereo noise impulse
    rev = ctx.createConvolver();
    const len = ctx.sampleRate * 3.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    rev.buffer = ir;
    revIn = ctx.createGain(); revIn.gain.value = 0.5;
    const revLP = ctx.createBiquadFilter(); revLP.type = 'lowpass'; revLP.frequency.value = 4200;
    revIn.connect(rev); rev.connect(revLP); revLP.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    buildBeds();
    buildLight();
    A.ready = true;
    A.setVolume(A.volume);
    setInterval(schedule, 50);
  };
  A.suspend = () => { if (ctx && ctx.state === 'running') ctx.suspend(); };
  A.resume = () => { if (ctx && ctx.state === 'suspended') ctx.resume(); };
  A.setVolume = v => { A.volume = v; if (master) master.gain.setTargetAtTime(v, ctx.currentTime, 0.05); };
  A.now = () => (ctx ? ctx.currentTime : 0);

  function noiseSrc(loop) { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = !!loop; s.loopStart = Math.random(); return s; }
  function env(g, t, a, peak, d, sus) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a); g.gain.exponentialRampToValueAtTime(Math.max(sus || 0.0001, 0.0001), t + a + d); }
  function out(node, pan, wet, bus) {
    let n = node;
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); n.connect(p); n = p; }
    n.connect(bus || sfx);
    if (wet) { const w = ctx.createGain(); w.gain.value = wet; n.connect(w); w.connect(revIn); }
  }
  function track(osc, end) { voices++; osc.onended = () => voices--; osc.stop(end); }

  // ---------------- ambience beds ----------------
  const beds = {};
  function bed(name, type, freq, q, lfoRate, lfoDepth) {
    const src = noiseSrc(true), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
    src.connect(f); f.connect(g); g.connect(amb); src.start();
    if (lfoRate) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = lfoRate; lg.gain.value = lfoDepth; l.connect(lg); lg.connect(f.frequency); l.start(); }
    beds[name] = { g, f };
  }
  function buildBeds() {
    bed('sea', 'lowpass', 420, 0.6, 0.07, 160);
    bed('surf', 'bandpass', 900, 0.7, 0.11, 400);
    bed('wind', 'bandpass', 700, 1.4, 0.17, 380);
    bed('rain', 'highpass', 2600, 0.5, 0, 0);
    bed('room', 'lowpass', 180, 0.7, 0.05, 40);
  }
  A.setAmb = function (o, tau) {
    if (!ctx) return;
    const t = ctx.currentTime, k = tau == null ? 1.2 : tau;
    for (const n in o) if (beds[n]) beds[n].g.gain.setTargetAtTime(o[n] * 0.5, t, k);
  };

  // ---------------- music ----------------
  let key = { root: 50, prog: [[0, 4, 7, 11, 14]], bar: 8, tempo: 70, pluck: 0.35, padType: 'sawtooth', cutoff: 900, mood: 1 };
  let chordIx = 0, nextChordT = 0, nextBeatT = 0, padVoices = [], musicOn = false, tension = 0;
  A.setMusic = function (m) {
    key = Object.assign({ bar: 8, tempo: 66, pluck: 0.3, padType: 'sawtooth', cutoff: 900, root: 50 }, m);
    if (!ctx) return;
    musicOn = !!(key.prog && key.prog.length);
    chordIx = -1; nextChordT = ctx.currentTime + 0.1; nextBeatT = ctx.currentTime + 0.5;
    if (!musicOn) releasePad();
    setLightChord();
  };
  A.musicLevel = v => { if (music) music.gain.setTargetAtTime(v * 0.55, ctx.currentTime, 1.5); };
  A.setTension = v => { tension = v; if (drone) drone.g.gain.setTargetAtTime(v * 0.05, ctx.currentTime, 0.8); };
  function releasePad() { const t = ctx.currentTime; padVoices.forEach(v => { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0.0001, t, 1.6); v.o.forEach(o => o.stop(t + 8)); }); padVoices = []; }
  function curChord() { return key.prog[Math.max(0, chordIx) % key.prog.length]; }
  function playPad(chord, t) {
    releasePad();
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = key.cutoff; f.Q.value = 0.7;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.09; lg.gain.value = key.cutoff * 0.3; lfo.connect(lg); lg.connect(f.frequency); lfo.start(t); lfo.stop(t + key.bar + 9);
    f.connect(music); const w = ctx.createGain(); w.gain.value = 0.7; f.connect(w); w.connect(revIn);
    chord.slice(0, 4).forEach((iv, i) => {
      const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(f);
      const os = [];
      [-7, 7].forEach(det => { const o = ctx.createOscillator(); o.type = key.padType; o.frequency.value = mtof(key.root + iv + (i === 0 ? -12 : 0)); o.detune.value = det; o.connect(g); o.start(t); os.push(o); });
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.028 / (i === 0 ? 0.8 : 1.2), t + 2.8);
      padVoices.push({ g, o: os });
    });
  }
  function pluck(m, t, vol, pan, dur) {
    if (voices > 46) return;
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = mtof(m); o2.type = 'sine'; o2.frequency.value = mtof(m + 12);
    const g2 = ctx.createGain(); g2.gain.value = 0.3; o2.connect(g2); g2.connect(g); o.connect(g);
    env(g, t, 0.006, vol, dur || 1.6);
    out(g, pan || 0, 0.55, music);
    o.start(t); o2.start(t); track(o, t + (dur || 1.6) + 0.1); o2.stop(t + (dur || 1.6) + 0.1);
  }
  function schedule() {
    if (!ctx || ctx.state !== 'running' || !musicOn) return;
    const now = ctx.currentTime;
    if (now + 0.2 > nextChordT) {
      chordIx++; playPad(curChord(), Math.max(now, nextChordT)); setLightChord();
      nextChordT = Math.max(now, nextChordT) + key.bar;
    }
    const beat = 60 / key.tempo;
    while (nextBeatT < now + 0.25) {
      if (Math.random() < key.pluck) {
        const ch = curChord(); const iv = ch[(Math.random() * ch.length) | 0];
        const oct = Math.random() < 0.3 ? 24 : 12;
        pluck(key.root + iv + oct, nextBeatT, 0.05 + Math.random() * 0.03, (Math.random() - 0.5) * 0.6);
      }
      nextBeatT += beat * (Math.random() < 0.25 ? 2 : 1);
    }
  }
  // motifs (scale degrees in semitones from root)
  const MOTIFS = { maren: [19, 16, 14], tobi: [12, 14, 19], pip: [24, 26, 28, 31], father: [7, 12, 11, 7], fleet: [12, 16, 19, 24] };
  A.motif = function (name, vol) {
    if (!ctx) return;
    const t = ctx.currentTime + 0.05, notes = MOTIFS[name] || MOTIFS.maren;
    notes.forEach((n, i) => pluck(key.root + n + 12, t + i * 0.42, vol || 0.09, 0, 2.2));
  };
  // a resolving cadence: sus -> major (good), or -> minor (sad)
  A.cadence = function (good) {
    if (!ctx) return;
    const t = ctx.currentTime + 0.05, r = key.root + 12;
    const a = [0, 5, 7, 12], b = good ? [0, 4, 7, 12, 16] : [-3, 0, 4, 9];
    a.forEach((n, i) => pluck(r + n, t + i * 0.03, 0.06, 0, 1.4));
    b.forEach((n, i) => pluck(r + n, t + 0.9 + i * 0.05, 0.07, 0, 3));
  };

  // ---------------- the light layer: shimmer that follows the shutter ----------------
  let lightG, lightOsc = [], drone;
  function buildLight() {
    lightG = ctx.createGain(); lightG.gain.value = 0;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3000;
    lightG.connect(f); f.connect(music); const w = ctx.createGain(); w.gain.value = 1.2; f.connect(w); w.connect(revIn);
    for (let i = 0; i < 3; i++) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 440;
      const v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.value = 4.5 + i; vg.gain.value = 3; v.connect(vg); vg.connect(o.detune); v.start();
      o.connect(lightG); o.start(); lightOsc.push(o);
    }
    const d = ctx.createOscillator(), dg = ctx.createGain(), df = ctx.createBiquadFilter();
    d.type = 'sawtooth'; d.frequency.value = mtof(38); df.type = 'lowpass'; df.frequency.value = 220; dg.gain.value = 0;
    d.connect(df); df.connect(dg); dg.connect(music); d.start(); drone = { o: d, g: dg };
  }
  function setLightChord() {
    if (!lightOsc.length) return;
    const ch = curChord(), t = ctx.currentTime;
    lightOsc.forEach((o, i) => o.frequency.setTargetAtTime(mtof(key.root + 24 + ch[(i * 2) % ch.length]), t, 0.3));
    if (drone) drone.o.frequency.setTargetAtTime(mtof(key.root - 12 + ch[0]), t, 0.5);
  }
  A.light = function (v) { if (lightG) lightG.gain.setTargetAtTime(v * 0.022, ctx.currentTime, 0.12); };

  // ---------------- SFX ----------------
  A.tick = function (hi) {
    if (!ctx) return; const t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = hi ? 1320 : 880;
    env(g, t, 0.002, 0.05, 0.06); o.connect(g); out(g, 0, 0.2); o.start(t); track(o, t + 0.1);
  };
  A.confirm = function () { if (!ctx) return; const t = ctx.currentTime; [0, 7, 12].forEach((n, i) => pluck(key.root + 24 + n, t + i * 0.06, 0.06, 0, 1)); };
  A.shutter = function (open) {
    if (!ctx) return; const t = ctx.currentTime;
    const n = noiseSrc(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'bandpass'; f.frequency.value = open ? 2400 : 1500; f.Q.value = 4;
    env(g, t, 0.002, open ? 0.22 : 0.16, 0.05); n.connect(f); f.connect(g); out(g, 0, 0.25); n.start(t); n.stop(t + 0.1);
    const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(open ? 190 : 140, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.09);
    env(og, t, 0.003, 0.18, 0.1); o.connect(og); out(og, 0, 0.1); o.start(t); track(o, t + 0.15);
  };
  A.chime = function (deg, pan, vol) { // in-key bell for "lit" feedback
    if (!ctx) return; const ch = curChord(); const n = key.root + 24 + ch[((deg || 0) % ch.length + ch.length) % ch.length];
    fmBell(mtof(n), ctx.currentTime, vol || 0.07, pan || 0, 3.5, 1.4);
  };
  function fmBell(freq, t, vol, pan, ratio, dur) {
    if (voices > 46) return;
    const c = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain();
    c.frequency.value = freq; m.frequency.value = freq * ratio; mg.gain.setValueAtTime(freq * 2.2, t); mg.gain.exponentialRampToValueAtTime(1, t + dur * 0.6);
    m.connect(mg); mg.connect(c.frequency); c.connect(g); env(g, t, 0.004, vol, dur);
    out(g, pan, 0.6); c.start(t); m.start(t); track(c, t + dur + 0.1); m.stop(t + dur + 0.1);
  }
  A.bell = function (pan, pitch, vol) { if (!ctx) return; fmBell(pitch || 1180, ctx.currentTime, vol || 0.05, pan, 2.76, 1.8); };
  A.buoy = function (pan) { if (!ctx) return; fmBell(520, ctx.currentTime, 0.04, pan, 2.4, 3); };
  A.blip = function (voice) {
    if (!ctx || voices > 40) return; const t = ctx.currentTime;
    const p = { maren: 330, tobi: 220, pip: 660, ida: 400, father: 180, ned: 300 }[voice] || 500;
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = p * (0.95 + Math.random() * 0.1);
    env(g, t, 0.003, 0.012, 0.04); o.connect(g); out(g, 0, 0); o.start(t); track(o, t + 0.06);
  };
  // incoming flash tone (so you can HEAR his words too)
  A.flashTone = function (dur, pan) {
    if (!ctx) return; const t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = mtof(key.root + 31);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.045, t + 0.02); g.gain.setValueAtTime(0.045, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
    out(g, pan || 0, 0.5); o.start(t); track(o, t + dur + 0.12);
  };
  A.crank = function () {
    if (!ctx) return; const t = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const n = noiseSrc(), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'highpass'; f.frequency.value = 2500;
      env(g, t + i * 0.035, 0.001, 0.12, 0.025); n.connect(f); f.connect(g); out(g, 0, 0.1); n.start(t + i * 0.035); n.stop(t + i * 0.035 + 0.05);
    }
    const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = 95; env(og, t, 0.002, 0.08, 0.06); o.connect(og); out(og); o.start(t); track(o, t + 0.1);
  };
  let hornNodes = null;
  A.hornStart = function () {
    if (!ctx || hornNodes) return; const t = ctx.currentTime;
    const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; f.Q.value = 3;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.28, t + 0.25);
    const os = [[98, 'sawtooth'], [98.6, 'square'], [147, 'sawtooth']].map(([fr, ty]) => { const o = ctx.createOscillator(); o.type = ty; o.frequency.value = fr; o.connect(f); o.start(t); return o; });
    f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(700, t + 0.35);
    f.connect(g); out(g, 0, 0.9); hornNodes = { g, f, os };
  };
  A.hornStop = function () {
    if (!hornNodes) return; const t = ctx.currentTime, h = hornNodes; hornNodes = null;
    h.os.forEach(o => { o.frequency.setTargetAtTime(o.frequency.value * 0.72, t, 0.12); o.stop(t + 0.7); });
    h.g.gain.cancelScheduledValues(t); h.g.gain.setValueAtTime(h.g.gain.value, t); h.g.gain.setTargetAtTime(0.0001, t + 0.12, 0.12);
    h.f.frequency.setTargetAtTime(200, t, 0.15);
  };
  A.shipHorn = function (pan, dur) {
    if (!ctx) return; const t = ctx.currentTime, d = dur || 2.2;
    const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
    [65, 65.4, 97.5].forEach(fr => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.connect(f); o.start(t); track(o, t + d + 0.6); });
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.3); g.gain.setValueAtTime(0.12, t + d); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.5);
    f.connect(g); out(g, pan, 1);
  };
  A.thunder = function (power, delay) {
    if (!ctx) return; const t = ctx.currentTime + (delay || 0), p = power || 1;
    const n = noiseSrc(), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'lowpass';
    f.frequency.setValueAtTime(900 * p, t); f.frequency.exponentialRampToValueAtTime(90, t + 3.5);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5 * p, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 4);
    n.connect(f); f.connect(g); out(g, (Math.random() - 0.5) * 0.6, 0.6, amb); n.start(t); n.stop(t + 4.2);
  };
  A.crash = function (pan) { // wreck on rocks
    if (!ctx) return; const t = ctx.currentTime;
    const n = noiseSrc(), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'lowpass'; f.frequency.value = 1400;
    env(g, t, 0.005, 0.45, 1.2); n.connect(f); f.connect(g); out(g, pan, 0.5); n.start(t); n.stop(t + 1.3);
    const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.6);
    env(og, t, 0.01, 0.15, 0.7); o.connect(og); out(og, pan, 0.3); o.start(t); track(o, t + 0.8);
  };
  A.wave = function (vol, pan) {
    if (!ctx) return; const t = ctx.currentTime;
    const n = noiseSrc(), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'lowpass';
    f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(2200, t + 0.5); f.frequency.exponentialRampToValueAtTime(300, t + 2.4);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
    n.connect(f); f.connect(g); out(g, pan || 0, 0.3, amb); n.start(t); n.stop(t + 2.7);
  };
  A.ice = function (big) {
    if (!ctx) return; const t = ctx.currentTime;
    const n = noiseSrc(), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.Q.value = 12;
    f.frequency.setValueAtTime(big ? 900 : 3000 + Math.random() * 2000, t); f.frequency.exponentialRampToValueAtTime(big ? 120 : 600, t + (big ? 0.8 : 0.15));
    env(g, t, 0.001, big ? 0.6 : 0.25, big ? 0.9 : 0.15); n.connect(f); f.connect(g); out(g, (Math.random() - 0.5) * 0.5, 0.7); n.start(t); n.stop(t + 1);
  };
  A.splash = function (pan) {
    if (!ctx) return; const t = ctx.currentTime;
    const n = noiseSrc(), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.frequency.value = 1200; f.Q.value = 0.8;
    env(g, t, 0.01, 0.3, 0.6); n.connect(f); f.connect(g); out(g, pan, 0.4); n.start(t); n.stop(t + 0.7);
  };
  A.step = function () {
    if (!ctx) return; const t = ctx.currentTime;
    const n = noiseSrc(), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.frequency.value = 2800; f.Q.value = 2;
    env(g, t, 0.003, 0.05, 0.07); n.connect(f); f.connect(g); out(g, 0, 0.1); n.start(t); n.stop(t + 0.1);
  };
  A.gull = function (pan) {
    if (!ctx) return; const t = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; const s = t + i * 0.28;
      o.frequency.setValueAtTime(1500, s); o.frequency.exponentialRampToValueAtTime(900, s + 0.22);
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1600; f.Q.value = 3;
      env(g, s, 0.02, 0.025, 0.22); o.connect(f); f.connect(g); out(g, pan, 0.5); o.start(s); track(o, s + 0.3);
    }
  };
  A.gutter = function () { // dying flame crackle
    if (!ctx) return; const t = ctx.currentTime;
    for (let i = 0; i < 5; i++) { const n = noiseSrc(), f = ctx.createBiquadFilter(), g = ctx.createGain(), s = t + Math.random() * 0.4; f.type = 'highpass'; f.frequency.value = 1800; env(g, s, 0.001, 0.08, 0.03); n.connect(f); f.connect(g); out(g, 0, 0.3); n.start(s); n.stop(s + 0.05); }
  };
  let hbTimer = null, hbBpm = 0;
  A.heartbeat = function (bpm) {
    hbBpm = bpm || 0;
    if (!hbBpm) { if (hbTimer) clearTimeout(hbTimer); hbTimer = null; return; }
    if (hbTimer) return;
    const beat = () => {
      if (!hbBpm || !ctx) { hbTimer = null; return; }
      const t = ctx.currentTime;
      [[0, 1], [0.27, 0.7]].forEach(([dt, v]) => {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(85, t + dt); o.frequency.exponentialRampToValueAtTime(42, t + dt + 0.12);
        env(g, t + dt, 0.005, 0.32 * v, 0.16); o.connect(g); out(g); o.start(t + dt); track(o, t + dt + 0.25);
      });
      hbTimer = setTimeout(beat, 60000 / hbBpm);
    };
    beat();
  };

  window.Audio2 = A;
})();
