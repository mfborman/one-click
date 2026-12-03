// WebAudio: procedural SFX, telephone-band voices, ambience beds and a small generative score.
(function (G) {
  const NX = G.NX;
  const A = NX.Audio = {
    ctx: null, ready: false, vol: 0.8, musicVol: 0.7,
    chord: [60, 64, 67, 71], key: 60,
  };
  const midi = m => 440 * Math.pow(2, (m - 69) / 12);
  A.midi = midi;

  A.init = function () {
    if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
    const AC = G.AudioContext || G.webkitAudioContext;
    if (!AC) return;
    const c = A.ctx = new AC();
    A.master = c.createGain(); A.master.gain.value = A.vol;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -12; comp.ratio.value = 10; comp.attack.value = 0.004; comp.release.value = 0.2;
    A.master.connect(comp); comp.connect(c.destination);
    // reverb
    A.verb = c.createConvolver(); A.verb.buffer = makeIR(c, 3.2, 2.6);
    A.verbIn = c.createGain(); A.verbIn.gain.value = 1;
    const verbOut = c.createGain(); verbOut.gain.value = 0.55;
    A.verbIn.connect(A.verb); A.verb.connect(verbOut); verbOut.connect(A.master);
    // buses
    A.music = bus(0.55, 0.5); A.sfx = bus(0.8, 0.12); A.amb = bus(0.5, 0.05);
    // telephone voice chain: highpass 320 -> lowpass 3200 -> slight drive
    A.voice = c.createGain(); A.voice.gain.value = 0.55;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 320;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3000;
    A.voice.connect(hp); hp.connect(lp); lp.connect(A.master);
    const vs = c.createGain(); vs.gain.value = 0.08; lp.connect(vs); vs.connect(A.verbIn);
    A.noiseBuf = makeNoise(c, 2);
    A.ready = true;
    A.setMusicVol(A.musicVol);
    startHum();
  };
  function bus(g, send) {
    const c = A.ctx, b = c.createGain(); b.gain.value = g; b.connect(A.master);
    const s = c.createGain(); s.gain.value = send; b.connect(s); s.connect(A.verbIn);
    return b;
  }
  function makeIR(c, secs, decay) {
    const len = Math.floor(c.sampleRate * secs), buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch); let lp = 0;
      for (let i = 0; i < len; i++) { lp = lp * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = lp * Math.pow(1 - i / len, decay); }
    }
    return buf;
  }
  function makeNoise(c, secs) {
    const len = Math.floor(c.sampleRate * secs), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }
  A.setVolume = function (v) { A.vol = v; if (A.master) A.master.gain.setTargetAtTime(v, A.ctx.currentTime, 0.05); };
  A.setMusicVol = function (v) { A.musicVol = v; if (A.music) A.music.gain.setTargetAtTime(0.55 * v, A.ctx.currentTime, 0.3); };
  A.suspend = () => { if (A.ctx && A.ctx.state === 'running') A.ctx.suspend(); };
  A.resume = () => { if (A.ctx && A.ctx.state === 'suspended') A.ctx.resume(); };
  const now = () => A.ctx.currentTime;

  // generic voice
  function tone(o) {
    if (!A.ready) return;
    const c = A.ctx, t = (o.t != null ? o.t : now()), dur = o.dur || 0.3;
    const osc = c.createOscillator(); osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + (o.glide || dur));
    if (o.detune) osc.detune.value = o.detune;
    const g = c.createGain(), a = o.a || 0.005, peak = o.g || 0.2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
    let node = osc;
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = o.q || 0.7; node.connect(f); node = f; }
    node.connect(g); g.connect(o.bus || A.sfx);
    osc.start(t); osc.stop(t + a + dur + 0.05);
    return osc;
  }
  function noise(o) {
    if (!A.ready) return;
    const c = A.ctx, t = (o.t != null ? o.t : now()), dur = o.dur || 0.05;
    const src = c.createBufferSource(); src.buffer = A.noiseBuf;
    src.playbackRate.value = o.rate || 1;
    const f = c.createBiquadFilter(); f.type = o.ft || 'bandpass'; f.frequency.value = o.f || 2000; f.Q.value = o.q || 1;
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
    const g = c.createGain(), a = o.a || 0.002;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.g || 0.2, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
    src.connect(f); f.connect(g); g.connect(o.bus || A.sfx);
    src.start(t, Math.random()); src.stop(t + a + dur + 0.05);
  }
  A.tone = tone; A.noise = noise;
  const chordNote = (i, oct) => A.chord[((i % A.chord.length) + A.chord.length) % A.chord.length] + 12 * (oct || 0);

  // ---------- SFX ----------
  A.plug = function () {
    noise({ f: 2600, q: 2, dur: 0.02, g: 0.35 });
    tone({ f: 150, f2: 55, dur: 0.09, g: 0.5, glide: 0.08 });
    tone({ type: 'square', f: 2200, dur: 0.015, g: 0.03, lp: 5000 });
    tone({ type: 'triangle', f: midi(chordNote(0, 1)), dur: 0.6, g: 0.06, bus: A.music });
  };
  A.unplug = function () {
    noise({ f: 1800, q: 3, dur: 0.03, g: 0.25 });
    tone({ f: 320, f2: 820, dur: 0.06, g: 0.12, glide: 0.05 });
    tone({ type: 'triangle', f: midi(chordNote(1, 1)), dur: 0.5, g: 0.04, bus: A.music });
  };
  A.connect = function (step) {
    tone({ type: 'triangle', f: midi(chordNote(2 + (step | 0), 1)), dur: 0.9, g: 0.07, bus: A.music });
    tone({ type: 'sine', f: midi(chordNote(0, 2)), dur: 1.2, g: 0.03, bus: A.music, t: now() + 0.08 });
  };
  A.lamp = function (urgent) {
    // relay drop + soft annunciator buzz
    noise({ f: 3200, q: 4, dur: 0.012, g: 0.18 });
    const t = now() + 0.02;
    tone({ type: 'square', f: urgent ? 330 : 247, dur: 0.16, g: 0.05, lp: 900, t });
    tone({ type: 'square', f: urgent ? 333 : 249, dur: 0.16, g: 0.04, lp: 900, t: t + 0.01 });
    tone({ type: 'sine', f: midi(chordNote(3, 1)), dur: 0.35, g: 0.05, t: t + 0.02 });
  };
  A.tick = function (i) {
    tone({ type: 'sine', f: midi(chordNote(i | 0, 2)), dur: 0.06, g: 0.025, a: 0.002 });
    noise({ f: 5000, q: 6, dur: 0.008, g: 0.04 });
  };
  A.ring = function (dur) {
    // phone bell heard through the headset: two struck gongs at ~20Hz
    if (!A.ready) return;
    const c = A.ctx, t = now(), d = dur || 1.1;
    [ [880, 0.05], [1180, 0.04] ].forEach(([f, gv]) => {
      const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
      const am = c.createGain(); am.gain.value = 0;
      const lfo = c.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 18;
      const lg = c.createGain(); lg.gain.value = gv; lfo.connect(lg); lg.connect(am.gain);
      const env = c.createGain(); env.gain.setValueAtTime(0.0001, t); env.gain.exponentialRampToValueAtTime(1, t + 0.02);
      env.gain.setValueAtTime(1, t + d); env.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.25);
      o.connect(am); am.connect(env); env.connect(A.voice);
      o.start(t); lfo.start(t); o.stop(t + d + 0.3); lfo.stop(t + d + 0.3);
    });
  };
  A.card = function () { noise({ f: 4200, q: 1.2, dur: 0.05, g: 0.06, f2: 2500 }); };
  A.cardTick = function (i) { tone({ type: 'sine', f: midi(chordNote(i | 0, 1)), dur: 0.12, g: 0.02 }); noise({ f: 5200, q: 3, dur: 0.02, g: 0.03 }); };
  A.say = function () {
    noise({ f: 3800, q: 1, dur: 0.07, g: 0.08, f2: 1800 });
    tone({ type: 'triangle', f: midi(chordNote(0, 1)), dur: 0.7, g: 0.06, bus: A.music });
    tone({ type: 'triangle', f: midi(chordNote(2, 1)), dur: 0.7, g: 0.04, bus: A.music, t: now() + 0.06 });
  };
  A.wrong = function () {
    tone({ type: 'sawtooth', f: 92, dur: 0.35, g: 0.08, lp: 600 });
    tone({ type: 'sawtooth', f: 97, dur: 0.35, g: 0.06, lp: 600 });
  };
  A.denied = function () { tone({ type: 'square', f: 180, dur: 0.08, g: 0.05, lp: 1200 }); tone({ type: 'square', f: 150, dur: 0.1, g: 0.05, lp: 1200, t: now() + 0.1 }); };
  A.missed = function () {
    tone({ type: 'triangle', f: midi(chordNote(2, 1)), dur: 0.4, g: 0.05 });
    tone({ type: 'triangle', f: midi(chordNote(1, 0)), dur: 0.7, g: 0.05, t: now() + 0.18 });
  };
  A.click = function () { noise({ f: 1500, q: 8, dur: 0.01, g: 0.5 }); tone({ type: 'square', f: 60, dur: 0.03, g: 0.08, lp: 400 }); };
  A.caught = function () {
    A.click();
    tone({ type: 'sawtooth', f: 500, f2: 120, dur: 0.5, g: 0.08, lp: 1400, glide: 0.45 });
    noise({ f: 900, q: 0.8, dur: 0.4, g: 0.1, ft: 'lowpass' });
  };
  A.stamp = function () { tone({ f: 110, f2: 50, dur: 0.12, g: 0.6 }); noise({ f: 1200, q: 1, dur: 0.06, g: 0.3 }); };
  A.chime = function (good) {
    const notes = good ? [0, 2, 4] : [2, 1];
    notes.forEach((n, i) => tone({ type: 'sine', f: midi(chordNote(n, 2)), dur: 1.4, g: 0.05, t: now() + i * 0.11, bus: A.music }));
  };
  A.select = function () { tone({ type: 'triangle', f: midi(72), dur: 0.25, g: 0.06 }); tone({ type: 'triangle', f: midi(79), dur: 0.5, g: 0.05, t: now() + 0.08 }); };
  A.menuTick = function () { tone({ type: 'sine', f: midi(84), dur: 0.05, g: 0.03 }); };
  A.thunk = function () { tone({ f: 90, f2: 40, dur: 0.25, g: 0.5 }); noise({ f: 400, q: 0.7, dur: 0.15, g: 0.2, ft: 'lowpass' }); };
  A.spark = function () { noise({ f: 6000, q: 0.5, dur: 0.25, g: 0.25, ft: 'highpass' }); tone({ type: 'sawtooth', f: 60, dur: 0.3, g: 0.08, lp: 300 }); };
  A.typeKey = function () { noise({ f: 2500 + Math.random() * 1500, q: 3, dur: 0.015, g: 0.05 }); };
  A.heartbeat = function (g) {
    const t = now(), v = g || 0.4;
    tone({ f: 85, f2: 42, dur: 0.14, g: v, glide: 0.12, lp: 160, t });
    tone({ f: 95, f2: 48, dur: 0.12, g: v * 0.7, glide: 0.1, lp: 160, t: t + 0.27 });
  };
  A.whistle = function (far) {
    // distant train whistle: two detuned saws through a lowpass, slight vibrato
    if (!A.ready) return;
    const c = A.ctx, t = now(), g = c.createGain(), f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = far ? 900 : 1600;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(far ? 0.03 : 0.06, t + 0.4);
    g.gain.setValueAtTime(far ? 0.03 : 0.06, t + 1.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 3);
    [311, 370, 466].forEach(fr => {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr;
      const v = c.createOscillator(); v.frequency.value = 5; const vg = c.createGain(); vg.gain.value = 3; v.connect(vg); vg.connect(o.frequency);
      o.connect(f); o.start(t); v.start(t); o.stop(t + 3.1); v.stop(t + 3.1);
    });
    f.connect(g); g.connect(A.amb);
  };
  // telephone voice blip, per-character timbre
  const VOICES = {
    dell: [262, 'triangle', 1.0], hazel: [220, 'triangle', 0.9], pruitt: [105, 'sawtooth', 0.6], doc: [125, 'sawtooth', 0.8],
    rosie: [235, 'triangle', 1.1], odell: [205, 'square', 0.8], opal: [215, 'triangle', 0.7], frank: [115, 'sawtooth', 0.6],
    ruth: [250, 'triangle', 1.0], sam: [150, 'sawtooth', 0.9], amos: [98, 'square', 1.1], greer: [245, 'square', 1.2],
    benny: [138, 'sawtooth', 1.0], sheriff: [118, 'square', 0.8], voss: [150, 'square', 0.7], anna: [230, 'triangle', 1.0],
    man: [135, 'sawtooth', 0.9], woman: [220, 'triangle', 0.9], kid: [300, 'triangle', 1.2], radio: [180, 'sawtooth', 1],
  };
  A.blip = function (who, i) {
    if (!A.ready) return;
    const v = VOICES[who] || VOICES.man, c = A.ctx, t = now();
    const f0 = v[0] * (1 + 0.12 * Math.sin(i * 1.7) + (Math.random() - 0.5) * 0.08 * v[2]);
    const o = c.createOscillator(); o.type = v[1]; o.frequency.setValueAtTime(f0, t);
    o.frequency.linearRampToValueAtTime(f0 * (0.92 + Math.random() * 0.16), t + 0.07);
    const fm = c.createBiquadFilter(); fm.type = 'bandpass'; fm.frequency.value = 700 + Math.random() * 1100; fm.Q.value = 3;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
    o.connect(fm); fm.connect(g); g.connect(A.voice); o.start(t); o.stop(t + 0.1);
  };

  // ---------- continuous line hum (listening), weather and room beds ----------
  function loopNoise(filterType, freq, q, gain, dest) {
    const c = A.ctx, src = c.createBufferSource(); src.buffer = A.noiseBuf; src.loop = true;
    const f = c.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.value = gain;
    src.connect(f); f.connect(g); g.connect(dest); src.start();
    return { src, f, g };
  }
  function startHum() {
    const c = A.ctx;
    A.hum = c.createGain(); A.hum.gain.value = 0; A.hum.connect(A.voice);
    const o = c.createOscillator(); o.frequency.value = 60; o.type = 'sawtooth';
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
    const og = c.createGain(); og.gain.value = 0.15; o.connect(lp); lp.connect(og); og.connect(A.hum); o.start();
    const n = loopNoise('bandpass', 1400, 0.6, 0.12, A.hum);
    A.humNoise = n;
    // room tone
    A.room = loopNoise('lowpass', 220, 0.5, 0.05, A.amb);
    A.wind = loopNoise('bandpass', 500, 0.9, 0, A.amb);
    A.rain = loopNoise('highpass', 2500, 0.3, 0, A.amb);
    A.radioBed = loopNoise('bandpass', 1800, 0.8, 0, A.sfx);
    const wl = c.createOscillator(); wl.frequency.value = 0.13; const wg = c.createGain(); wg.gain.value = 260;
    wl.connect(wg); wg.connect(A.wind.f.frequency); wl.start();
  }
  A.setHum = function (v) { if (A.hum) A.hum.gain.setTargetAtTime(v, now(), 0.06); };
  A.setWeather = function (wind, rain) {
    if (!A.wind) return;
    A.wind.g.gain.setTargetAtTime(wind * 0.28, now(), 1.2);
    A.rain.g.gain.setTargetAtTime(rain * 0.09, now(), 1.2);
  };
  A.setStatic = function (v) { if (A.radioBed) A.radioBed.g.gain.setTargetAtTime(v * 0.04, now(), 0.2); };
  A.clockTick = function (tock) { tone({ type: 'sine', f: tock ? 1900 : 2300, dur: 0.02, g: 0.012, a: 0.001 }); noise({ f: tock ? 2600 : 3200, q: 5, dur: 0.01, g: 0.02, bus: A.amb }); };

  // ---------- generative score ----------
  // prog: array of chords (midi arrays). tempo: bpm. mood: 0 calm..1 tense
  const M = A.M = { on: false, prog: null, bar: 0, beat: 0, next: 0, tempo: 64, intensity: 0, motifQ: [], rng: Math.random, pads: [] };
  A.setScore = function (prog, tempo, opts) {
    M.prog = prog; M.tempo = tempo || 64; M.intensity = (opts && opts.intensity) || 0;
    M.sparse = (opts && opts.sparse) || 0.5; M.bar = 0; M.beat = 0;
    if (A.ready) M.next = Math.max(M.next, now() + 0.1);
    M.on = !!prog;
  };
  A.setIntensity = v => { M.intensity = v; };
  A.motif = function (notes, opts) { M.motifQ.push({ notes, opts: opts || {} }); };
  function piano(m, t, g, dur) {
    const f = midi(m);
    tone({ type: 'triangle', f, dur: dur || 1.6, g: g, t, bus: A.music, a: 0.004 });
    tone({ type: 'sine', f: f * 2, dur: (dur || 1.6) * 0.5, g: g * 0.25, t, bus: A.music, a: 0.004 });
    tone({ type: 'sine', f: f * 3.01, dur: 0.25, g: g * 0.08, t, bus: A.music, a: 0.002 });
  }
  A.piano = (m, g, dur) => A.ready && piano(m, now() + 0.01, g || 0.08, dur);
  function pad(ch, t, dur) {
    const c = A.ctx, out = c.createGain(), f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 500 + M.intensity * 700; f.Q.value = 0.6;
    out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(0.05, t + 1.8);
    out.gain.setValueAtTime(0.05, t + dur - 0.2); out.gain.exponentialRampToValueAtTime(0.0001, t + dur + 2.5);
    f.connect(out); out.connect(A.music);
    ch.slice(0, 3).forEach((m, i) => {
      [-7, 7].forEach(dt => {
        const o = c.createOscillator(); o.type = i === 0 ? 'triangle' : 'sawtooth'; o.frequency.value = midi(m - 12 + (i === 0 ? 0 : 0)); o.detune.value = dt;
        const g = c.createGain(); g.gain.value = i === 0 ? 0.5 : 0.18; o.connect(g); g.connect(f);
        o.start(t); o.stop(t + dur + 2.6);
      });
    });
  }
  A.musicTick = function () {
    if (!A.ready || !M.on || !M.prog) return;
    const c = A.ctx, spb = 60 / M.tempo;
    if (M.next < now()) M.next = now() + 0.05;
    while (M.next < now() + 0.25) {
      const t = M.next, ch = M.prog[M.bar % M.prog.length];
      A.chord = ch;
      if (M.beat === 0) {
        pad(ch, t, spb * 4);
        piano(ch[0] - 12, t, 0.07, 2.5);
      }
      // melody / arpeggio
      if (M.motifQ.length && M.beat === 0) {
        const mo = M.motifQ.shift();
        mo.notes.forEach((n, i) => { if (n != null) piano(n, t + i * spb * (mo.opts.step || 0.5), mo.opts.g || 0.1, 1.8); });
      } else if (Math.random() < M.sparse) {
        const n = ch[(Math.random() * ch.length) | 0] + (Math.random() < 0.5 ? 12 : 0);
        piano(n, t + (Math.random() < 0.3 ? spb * 0.5 : 0), 0.045 + Math.random() * 0.03, 1.8);
      }
      if (M.intensity > 0.35) {
        piano(ch[0] - 24, t, 0.06 * M.intensity, 0.4);
        if (M.intensity > 0.6) piano(ch[0] - 24, t + spb * 0.5, 0.04 * M.intensity, 0.3);
      }
      M.beat++;
      if (M.beat >= 4) { M.beat = 0; M.bar++; }
      M.next += spb;
    }
  };
  // chord helpers
  A.ch = (root, q) => {
    const Q = { M: [0, 4, 7, 11], m: [0, 3, 7, 10], M6: [0, 4, 7, 9], d: [0, 4, 7, 10], s: [0, 5, 7, 10], m9: [0, 3, 7, 14] }[q || 'M'];
    return Q.map(x => root + x);
  };
})(window);
// Dell's singing voice through a radio speaker: saw pair + formants + vibrato, telephone-band.
(function (G) {
  const A = G.NX.Audio;
  A.sing = function (notes, step, opts) {
    if (!A.ready) return;
    const c = A.ctx, t0 = c.currentTime + 0.05, o = opts || {};
    const out = c.createGain(); out.gain.value = o.g || 0.16;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = o.radio === false ? 120 : 380;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.radio === false ? 5000 : 3200;
    out.connect(hp); hp.connect(lp); lp.connect(A.master);
    const sendG = c.createGain(); sendG.gain.value = 0.35; lp.connect(sendG); sendG.connect(A.verbIn);
    const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 760; f1.Q.value = 5;
    const f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1180; f2.Q.value = 6;
    const f3 = c.createBiquadFilter(); f3.type = 'bandpass'; f3.frequency.value = 2600; f3.Q.value = 8;
    const mix = c.createGain(); mix.gain.value = 1;
    [f1, f2, f3].forEach((f, i) => { const g = c.createGain(); g.gain.value = [1, 0.7, 0.25][i]; mix.connect(f); f.connect(g); g.connect(out); });
    const env = c.createGain(); env.gain.value = 0; env.connect(mix);
    const o1 = c.createOscillator(), o2 = c.createOscillator(); o1.type = 'sawtooth'; o2.type = 'sawtooth'; o2.detune.value = 6;
    const vib = c.createOscillator(); vib.frequency.value = 5.4; const vg = c.createGain(); vg.gain.value = 0; vib.connect(vg);
    vg.connect(o1.frequency); vg.connect(o2.frequency);
    o1.connect(env); o2.connect(env);
    let t = t0;
    notes.forEach((m, i) => {
      if (m == null) { env.gain.setTargetAtTime(0.0001, t, 0.05); t += step; return; }
      const f = 440 * Math.pow(2, (m - 69) / 12), d = step * (i === notes.length - 1 ? 2.2 : 1);
      o1.frequency.setTargetAtTime(f, t, 0.03); o2.frequency.setTargetAtTime(f, t, 0.03);
      vg.gain.setTargetAtTime(f * 0.012, t + 0.15, 0.2); vg.gain.setTargetAtTime(0, t + d - 0.05, 0.05);
      env.gain.setTargetAtTime(1, t, 0.04); env.gain.setTargetAtTime(0.75, t + 0.1, 0.1);
      f1.frequency.setTargetAtTime(i % 2 ? 650 : 800, t, 0.06);
      t += d;
    });
    env.gain.setTargetAtTime(0.0001, t, 0.15);
    [o1, o2, vib].forEach(x => { x.start(t0); x.stop(t + 1); });
    // accompaniment: soft chord plucks
    if (o.accomp !== false) notes.forEach((m, i) => { if (m != null && i % 2 === 0) A.tone({ type: 'triangle', f: 440 * Math.pow(2, (m - 24 - 69) / 12), dur: step * 1.8, g: 0.05, t: t0 + i * step, bus: A.music }); });
  };
})(window);
