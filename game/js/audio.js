// audio.js — procedural WebAudio: generative pads/plucks, leitmotifs, ambience beds, SFX.
(function () {
  const SL = window.SL;
  const au = SL.audio = {};
  let ac = null, master, comp, rev, revIn, musicBus, musicLP, sfxBus, ambBus, noiseBuf;
  const amb = {}; let sched = null, mus = null, nextBar = 0, barIdx = 0, heart = { bpm: 0, next: 0 };
  const mf = m => 440 * Math.pow(2, (m - 69) / 12);

  au.unlock = function () {
    if (ac) { if (ac.state === 'suspended' && !SL.isPaused()) ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ac = new AC(); } catch (e) { return; }
    master = ac.createGain(); master.gain.value = SL.settings.vol;
    comp = ac.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 10; comp.attack.value = 0.004; comp.release.value = 0.2;
    master.connect(comp); comp.connect(ac.destination);
    // reverb
    rev = ac.createConvolver(); const len = ac.sampleRate * 3.2, ib = ac.createBuffer(2, len, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ib.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    rev.buffer = ib; revIn = ac.createGain(); revIn.gain.value = 0.55; revIn.connect(rev); rev.connect(master);
    musicLP = ac.createBiquadFilter(); musicLP.type = 'lowpass'; musicLP.frequency.value = 1400; musicLP.Q.value = 0.5;
    musicBus = ac.createGain(); musicBus.gain.value = 0.42; musicLP.connect(musicBus); musicBus.connect(master);
    sfxBus = ac.createGain(); sfxBus.gain.value = 0.85; sfxBus.connect(master);
    ambBus = ac.createGain(); ambBus.gain.value = 0.7; ambBus.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    // ambience beds (always running, gain 0 until set)
    amb.wind = bed('bandpass', 500, 0.8); amb.sea = bed('lowpass', 420, 0.5); amb.creak = bed('bandpass', 900, 9);
    amb.water = bed('bandpass', 1300, 1.5); amb.reel = bed('highpass', 3000, 0.7);
    sched = setInterval(tickSched, 50);
    if (pendingMusic) au.music(pendingMusic);
  };
  function bed(type, f, q) {
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = ac.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(ambBus); s.start();
    return { f: fl, g, base: f };
  }
  au.suspend = () => { if (ac && ac.state === 'running') ac.suspend(); };
  au.resume = () => { if (ac && ac.state === 'suspended') ac.resume(); };
  au.setVol = v => { if (master) master.gain.setTargetAtTime(v, ac.currentTime, 0.05); };
  const set = (p, v, tc) => { if (ac) p.setTargetAtTime(v, ac.currentTime, tc || 0.12); };
  au.wind = (lvl, tone) => { if (!ac) return; set(amb.wind.g.gain, 0.32 * lvl, 0.25); set(amb.wind.f.frequency, 300 + 700 * (tone == null ? lvl : tone), 0.3); };
  au.sea = lvl => { if (!ac) return; set(amb.sea.g.gain, 0.5 * lvl, 0.5); };
  au.creak = t => { if (!ac) return; t = SL.clamp(t, 0, 1); set(amb.creak.g.gain, t > 0.15 ? 0.22 * (t - 0.15) : 0, 0.05); set(amb.creak.f.frequency, 500 + 1600 * t, 0.05); };
  au.water = lvl => { if (!ac) return; set(amb.water.g.gain, 0.25 * lvl, 0.2); };
  au.reel = lvl => { if (!ac) return; set(amb.reel.g.gain, 0.06 * lvl, 0.04); };
  au.heart = bpm => { heart.bpm = bpm; };
  au.lean = x => { if (ac) set(musicLP.frequency, 1300 + 2200 * SL.clamp(x, 0, 1), 0.3); };
  au.musicLevel = (v, tc) => { if (ac) set(musicBus.gain, 0.42 * v, tc || 1.5); };

  // ---------- voices ----------
  function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function tone(freq, t, type, peak, a, d, dest, send) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = freq;
    env(g, t, a, peak, d); o.connect(g); g.connect(dest || sfxBus); if (send) { const s = ac.createGain(); s.gain.value = send; g.connect(s); s.connect(revIn); }
    o.start(t); o.stop(t + a + d + 0.05); return o;
  }
  function noise(t, dur, type, f, q, peak, dest, send) {
    const s = ac.createBufferSource(); s.buffer = noiseBuf; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || 1;
    const g = ac.createGain(); env(g, t, 0.005, peak, dur); s.connect(fl); fl.connect(g); g.connect(dest || sfxBus);
    if (send) { const r = ac.createGain(); r.gain.value = send; g.connect(r); r.connect(revIn); }
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.1); return fl;
  }
  function bell(freq, t, peak, d, dest) { // light FM bell
    const c = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain();
    c.frequency.value = freq; m.frequency.value = freq * 3.5; mg.gain.setValueAtTime(freq * 1.2, t); mg.gain.exponentialRampToValueAtTime(1, t + d * 0.6);
    m.connect(mg); mg.connect(c.frequency); env(g, t, 0.004, peak, d); c.connect(g); g.connect(dest || sfxBus);
    const s = ac.createGain(); s.gain.value = 0.5; g.connect(s); s.connect(revIn);
    c.start(t); m.start(t); c.stop(t + d + 0.1); m.stop(t + d + 0.1);
  }

  // ---------- music ----------
  let pendingMusic = null;
  // m = {root: midi, prog: [[semis...],...], bpm, density 0..1, pad:'tri'|'saw', mood}
  au.music = function (m) {
    pendingMusic = m; if (!ac) return;
    mus = Object.assign({ root: 62, prog: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]], bpm: 70, density: 0.35, pad: 'triangle', vol: 1 }, m);
    barIdx = 0; nextBar = Math.max(nextBar, ac.currentTime + 0.1);
    au.musicLevel(mus.vol, 2);
  };
  au.stopMusic = () => { mus = null; };
  au.curRoot = () => (mus ? mus.root : 62);
  function scaleNote(deg) { // major pentatonic around root
    const pent = [0, 2, 4, 7, 9]; const o = Math.floor(deg / 5); return (mus ? mus.root : 62) + pent[((deg % 5) + 5) % 5] + 12 * o;
  }
  function tickSched() {
    if (!ac || ac.state !== 'running') return;
    const now = ac.currentTime;
    if (mus && nextBar < now + 0.25) {
      const bar = 60 / mus.bpm * 4, ch = mus.prog[barIdx % mus.prog.length], t = Math.max(nextBar, now + 0.05);
      ch.forEach((s, i) => {
        const n = mus.root - 12 + s + (i === 0 ? -12 : 0);
        [-7, 7].forEach(dt => {
          const o = ac.createOscillator(), g = ac.createGain(); o.type = mus.pad; o.frequency.value = mf(n); o.detune.value = dt;
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + bar * 0.35);
          g.gain.setValueAtTime(0.05, t + bar * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + bar * 1.6);
          o.connect(g); g.connect(musicLP); const s = ac.createGain(); s.gain.value = 0.6; g.connect(s); s.connect(revIn);
          o.start(t); o.stop(t + bar * 1.7);
        });
      });
      // plucks on chord tones / pentatonic, 8th grid, density-weighted
      const eighth = bar / 8;
      for (let k = 0; k < 8; k++) {
        if (Math.random() < mus.density * (k % 2 ? 0.5 : 1)) {
          const s = ch[Math.floor(Math.random() * ch.length)] + (Math.random() < 0.5 ? 12 : 0);
          const tt = t + k * eighth + (Math.random() - 0.5) * 0.02;
          const o = tone(mf(mus.root + s), tt, 'triangle', 0.045 + Math.random() * 0.03, 0.004, 0.9 + Math.random(), musicLP, 0.5);
        }
      }
      nextBar = t + bar; barIdx++;
    }
    if (heart.bpm > 0) {
      if (heart.next < now) heart.next = now + 0.05;
      if (heart.next < now + 0.2) { thumpAt(heart.next, 0.5, 70); thumpAt(heart.next + 0.27, 0.35, 80); heart.next += 60 / heart.bpm; }
    }
  }
  function thumpAt(t, peak, f) {
    const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f * 1.8, t); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.12);
    env(g, t, 0.005, peak, 0.18); o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.3);
  }

  // ---------- leitmotifs ----------
  const MOTIF = { wren: [0, 1, 2, 4], cal: [4, 2, 1, 0], isa: [0, 4, 7, 6] };
  au.motif = function (who, oct) {
    if (!ac) return; const t = ac.currentTime + 0.05, m = MOTIF[who] || MOTIF.wren;
    m.forEach((d, i) => bell(mf(scaleNote(d + 5 * (oct || 0)) + 0), t + i * 0.32, 0.07, 1.6, musicLP));
  };

  // ---------- one-shots ----------
  const ok = () => ac && ac.state === 'running';
  au.tick = () => { if (ok()) tone(1400, ac.currentTime, 'sine', 0.05, 0.002, 0.06); };
  au.confirm = () => { if (!ok()) return; const t = ac.currentTime; bell(mf(scaleNote(5)), t, 0.08, 0.9); bell(mf(scaleNote(7)), t + 0.08, 0.06, 1.1); };
  au.choiceCue = () => { if (!ok()) return; const t = ac.currentTime; bell(mf(scaleNote(4)), t, 0.06, 2.2); bell(mf(scaleNote(8)), t + 0.02, 0.03, 2.4); };
  au.feel = s => { if (!ok() || !s) return; const t = ac.currentTime; if (s > 0) { bell(mf(scaleNote(7)), t, 0.035, 1.4); bell(mf(scaleNote(9)), t + 0.12, 0.03, 1.6); } else { tone(mf(scaleNote(1) - 12), t, 'sine', 0.05, 0.02, 1.2, sfxBus, 0.5); } };
  au.knot = () => { if (!ok()) return; const t = ac.currentTime; noise(t, 0.25, 'bandpass', 1800, 2, 0.12); [0, 2, 4, 7].forEach((d, i) => bell(mf(scaleNote(d + 5)), t + 0.3 + i * 0.16, 0.06, 1.8)); };
  au.thump = (i) => { if (!ok()) return; const t = ac.currentTime; thumpAt(t, 0.3 + 0.5 * (i || 0.5), 60); noise(t, 0.08, 'lowpass', 600, 0.7, 0.2 * (i || 0.5)); };
  au.clink = () => { if (!ok()) return; const t = ac.currentTime; bell(2400 + Math.random() * 400, t, 0.05, 0.35); bell(3600 + Math.random() * 300, t + 0.01, 0.03, 0.25); };
  au.snap = () => { if (!ok()) return; const t = ac.currentTime; noise(t, 0.12, 'highpass', 2500, 0.7, 0.5, sfxBus, 0.4); tone(180, t, 'sawtooth', 0.12, 0.002, 0.25); };
  au.splash = (i) => { if (!ok()) return; i = i || 0.5; const t = ac.currentTime; noise(t, 0.4 + i * 0.6, 'lowpass', 900 + i * 1500, 0.8, 0.25 + i * 0.3, sfxBus, 0.3); noise(t + 0.05, 0.6, 'bandpass', 2600, 1.5, 0.08 * i); };
  au.whoosh = (i) => { if (!ok()) return; i = i || 0.5; const t = ac.currentTime; const f = noise(t, 0.5 + i * 0.4, 'bandpass', 400, 1.2, 0.18 * i + 0.05); f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(1600, t + 0.3); f.frequency.exponentialRampToValueAtTime(500, t + 0.8); };
  au.gull = () => { if (!ok()) return; const t = ac.currentTime; for (let k = 0; k < 3; k++) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; const tt = t + k * 0.22; o.frequency.setValueAtTime(1500, tt); o.frequency.exponentialRampToValueAtTime(900, tt + 0.18); env(g, tt, 0.02, 0.025, 0.16); o.connect(g); g.connect(ambBus); const s = ac.createGain(); s.gain.value = 0.6; g.connect(s); s.connect(revIn); o.start(tt); o.stop(tt + 0.3); } };
  au.page = () => { if (!ok()) return; const t = ac.currentTime; noise(t, 0.22, 'bandpass', 2200, 0.8, 0.07); noise(t + 0.12, 0.3, 'highpass', 4000, 0.5, 0.04); };
  au.static = (lvl) => { if (ok()) noise(ac.currentTime, 0.25 + Math.random() * 0.3, 'bandpass', 1800 + Math.random() * 1500, 0.6, 0.05 * (lvl || 1)); };
  au.chalk = () => { if (ok()) noise(ac.currentTime, 0.18, 'bandpass', 3500, 1, 0.05); };
  au.step = (i) => { if (ok()) noise(ac.currentTime, 0.07, 'lowpass', 700, 0.7, 0.05 * (i || 1)); };
  au.bell = (d) => { if (ok()) bell(mf(scaleNote(d || 0)), ac.currentTime, 0.08, 2); };
  au.note = (d, peak, dur) => { if (ok()) bell(mf(scaleNote(d)), ac.currentTime, peak || 0.05, dur || 1.4); };
  au.voice = function (who, len) {
    if (!ok() || who === 'narr') return;
    const base = who === 'wren' ? 74 : who === 'isa' ? 69 : 57, t = ac.currentTime, n = Math.min(6, 2 + Math.floor(len / 14));
    for (let i = 0; i < n; i++) {
      const o = ac.createOscillator(), g = ac.createGain(), fl = ac.createBiquadFilter();
      o.type = 'triangle'; o.frequency.value = mf(base + [0, 2, 4, 7, 2, 0][i % 6] + (Math.random() < 0.3 ? 2 : 0));
      fl.type = 'lowpass'; fl.frequency.value = 900; env(g, t + i * 0.085, 0.01, who === 'isa' ? 0.02 : 0.028, 0.07);
      o.connect(fl); fl.connect(g); g.connect(sfxBus); o.start(t + i * 0.085); o.stop(t + i * 0.085 + 0.12);
    }
  };
})();
