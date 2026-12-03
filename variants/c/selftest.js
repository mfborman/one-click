// Night Exchange self-test. Runs in node (`node variants/c/selftest.js`) and in the page (`?selftest=1`).
// Checks: save round-trip + corruption fallback, storage fallback, fx, scanner wrap, endings coverage,
// chapter data integrity, conversation graph integrity, and random walks through every conversation.
(function () {
  const isNode = typeof window === 'undefined';
  if (isNode) {
    global.window = global;
    const path = require('path'), dir = path.join(__dirname, 'js');
    const X = global.NX = global.NX || {};
    Object.assign(X, { W: 1280, H: 720, settings: { patient: false, text: 1, scan: 1 }, DEBUG: false, params: new Map(), Game: { t: 0 } });
    ['logic', 'talk', 'board', 'story_common', 'story1', 'story2', 'story3', 'story4', 'story5', 'story6', 'story7', 'story8', 'story9'].forEach(f => require(path.join(dir, f + '.js')));
  }
  const NX = window.NX;

  NX.runSelfTest = function () {
    const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
    const mute = new Proxy({}, { get: () => () => { } });
    const saved = { S: NX.S, Audio: NX.Audio, timeMul: NX.timeMul, textCps: NX.textCps, scanMul: NX.scanMul, listenCps: NX.listenCps, mem: Object.assign({}, NX.Store.mem), ok: NX.Store.ok, key: NX.SAVE_KEY };
    NX.Audio = mute; NX.timeMul = NX.timeMul || (() => 1); NX.textCps = NX.textCps || (() => 30); NX.scanMul = NX.scanMul || (() => 1); NX.listenCps = NX.listenCps || (() => 20);
    try {
      // --- save round trip (in-memory store under a test key, never touching the player's save) ---
      NX.Store.ok = false; NX.Store.mem = {}; NX.SAVE_KEY = 'nightexchange.selftest';
      const s = NX.newState(); s.chapter = 5; s.reached = 6;
      NX.applyFx(s, { bond: 2.5, town: -1, flag: ['confessed', 'job_offer'], log: 'A memory.' });
      ok(s.stats.bond === 2.5 && s.stats.town === -1, 'applyFx stats');
      ok(s.flags.confessed && s.flags.job_offer, 'applyFx flags');
      ok(s.log.length === 1 && s.log[0].t === 'A memory.', 'applyFx log');
      NX.writeSave(s, { phase: 'shift', clock: NX.toMin('01:30'), done: ['c5_opal'], report: { connected: 3 } });
      const r = NX.readSave();
      ok(r && r.chapter === 5 && r.stats.bond === 2.5 && r.flags.job_offer, 'save round trip');
      ok(r && r.phase === 'shift' && Math.abs(r.clock - NX.toMin('01:30')) < 1e-6 && r.done[0] === 'c5_opal', 'save keeps shift checkpoint');
      // corruption: main save garbage -> backup used
      NX.writeSave(s, { phase: 'card' });
      NX.Store.set(NX.SAVE_KEY, '{not json');
      const r2 = NX.readSave();
      ok(r2 && r2.chapter === 5, 'corrupt save falls back to .bak');
      NX.Store.set(NX.SAVE_KEY + '.bak', '"x"'); ok(NX.readSave() === null, 'fully corrupt save -> null (new game)');
      ok(NX.deserialize(JSON.stringify({ v: NX.VERSION, chapter: 99, stats: {}, flags: {} })) === null, 'reject bad chapter');
      ok(NX.deserialize(JSON.stringify({ v: NX.VERSION, chapter: 3, stats: { bond: 'NaN' }, flags: { a: 1 } })).stats.bond === 0, 'sanitize stats');
      // --- input / scanner ---
      ok(NX.classify(50) === 'tap' && NX.classify(400) === 'hold', 'tap/hold classify');
      const tg = [{ x: 100 }, { x: 300 }, { x: 500 }];
      ok(NX.nextTarget(tg, 120) === 1 && NX.nextTarget(tg, 500) === 0, 'scanner wraps left to right');
      ok(NX.toMin('23:30') < NX.toMin('01:00') && NX.fmtClock(NX.toMin('05:10')).indexOf('5:10') >= 0, 'night clock');
      // --- endings: all five reachable ---
      const st = (bond, flags) => { const x = NX.newState(); x.stats.bond = bond; flags.forEach(f => x.flags[f] = true); return x; };
      const E = new Set([
        NX.resolveEnding(st(7, ['dell_last_call', 'confessed']), 'come'),
        NX.resolveEnding(st(4, ['dell_last_call']), 'go'),
        NX.resolveEnding(st(4, ['dell_last_call']), 'stay'),
        NX.resolveEnding(st(4, ['dell_last_call']), 'cling'),
        NX.resolveEnding(st(4, []), null),
      ]);
      ['tickets', 'distance', 'stay', 'dialtone', 'silence'].forEach(e => ok(E.has(e), 'ending reachable: ' + e));
      // --- chapters ---
      const talks = [];
      for (let n = 1; n <= 9; n++) {
        const ch = NX.CH[n];
        ok(ch && ch.title && ch.events && ch.lines, 'chapter ' + n + ' defined');
        if (!ch) continue;
        const a = NX.toMin(ch.start), b = NX.toMin(ch.end);
        ch.lines.forEach(l => ok(!NX.LINES || NX.LINES[l], 'ch' + n + ' unknown line ' + l));
        ch.events.forEach((e, i) => {
          const t = NX.toMin(e.at);
          ok(t >= a && t <= b, 'ch' + n + ' event ' + (e.id || i) + ' time out of shift');
          if (e.talk) { const def = typeof e.talk === 'string' ? NX.TALKS[e.talk] : e.talk; ok(def, 'ch' + n + ' missing talk ' + e.talk); if (def) talks.push([e.talk, def]); }
          if (e.scene) { const def = typeof e.scene === 'string' ? NX.TALKS[e.scene] : e.scene; ok(def, 'ch' + n + ' missing scene ' + e.scene); if (def) talks.push([e.scene, def]); }
          if (e.call && typeof e.call === 'object') {
            const c = e.call;
            ok(ch.lines.includes(c.from), 'ch' + n + ' ' + (e.id || i) + ' from not on board: ' + c.from);
            ok(ch.lines.includes(c.to), 'ch' + n + ' ' + (e.id || i) + ' to not on board: ' + c.to);
            if (c.ring && NX.LINES) ok(NX.LINES[c.to].party && NX.LINES[c.to].party[c.ring], 'ch' + n + ' bad ring code ' + c.ring);
          }
          if (typeof e.from === 'string') ok(ch.lines.includes(e.from), 'ch' + n + ' talk from not on board: ' + e.from);
        });
        // vignettes under a few different histories
        if (ch.vignette) [0, 1, 2].forEach(k => {
          NX.S = randomState(k * 7 + n);
          const v = typeof ch.vignette === 'function' ? ch.vignette(NX.S) : ch.vignette;
          ok(v && v.talk, 'ch' + n + ' vignette talk');
          if (v && v.talk) talks.push(['vignette' + n + '.' + k, v.talk]);
        });
      }
      Object.keys(NX.TALKS).forEach(k => talks.push([k, NX.TALKS[k]]));
      // --- conversation graphs + random walks ---
      talks.forEach(([name, def]) => {
        NX.checkTalk(name, def).forEach(e => fails.push(e));
        for (let run = 0; run < 12; run++) {
          NX.S = randomState(run * 13 + name.length);
          let err = walk(def, run);
          if (err) { fails.push('walk ' + name + ': ' + err); break; }
        }
      });
    } catch (e) { fails.push('exception: ' + (e && e.stack || e)); }
    finally {
      NX.S = saved.S; NX.Audio = saved.Audio; NX.timeMul = saved.timeMul; NX.textCps = saved.textCps; NX.scanMul = saved.scanMul; NX.listenCps = saved.listenCps;
      NX.Store.mem = saved.mem; NX.Store.ok = saved.ok; NX.SAVE_KEY = saved.key;
    }
    return fails;
  };

  function randomState(seed) {
    const r = NX.rng(seed + 1), s = NX.newState();
    NX.STAT_KEYS.forEach(k => { s.stats[k] = Math.round((r() * 14 - 4) * 2) / 2; });
    ['confessed', 'knows_frank', 'ears_dell', 'dell_told', 'doc_drinks', 'gossip_ruth', 'ruth_caught', 'job_offer', 'dell_stays', 'dell_drives', 'pruitt_lamp',
      'put_frank_through', 'blocked_frank', 'spoke_frank', 'denied_tin', 'ruth_married', 'dell_rescued_sam', 'pruitt_went', 'dell_walked_ice', 'env_took', 'sam_owes',
      'heard_song', 'knows_sick', 'doc_sober', 'job_shaky', 'final_come', 'dell_last_call'].forEach(f => { if (r() < 0.4) s.flags[f] = true; });
    return s;
  }
  // drive a conversation to its end with random taps, listens and silences
  function walk(def, run) {
    let ended = false;
    const host = { show: () => { }, blip: () => { }, canHold: () => run % 4 === 0, onHold: () => { ended = true; }, onEnd: () => { ended = true; }, hint: () => { },
      shift: { visitor: null, hint: () => { }, think: () => { }, line: () => null, panel: { show: () => { } } } };
    try {
      const t = new NX.Talk(def, host);
      for (let step = 0; step < 600 && !ended; step++) {
        if (t.phase === 'lag') t.update(5, false, false);
        else if (t.phase === 'say') t.nextLine();
        else if (t.phase === 'choose') {
          const k = (step * 7 + run * 3) % 5;
          if (k === 0 && t.canListen()) { for (let i = 0; i < 40 && t.canListen(); i++) t.listenTick(2); }
          else if (k === 1 && t.node.silence !== false) t.silence();
          else { if (!t.cards || !t.cards.length) return 'no cards at ' + t.id; t.ci = (step + run) % t.cards.length; t.choose(t.cards[t.ci]); }
        } else if (t.phase === 'done' || t.done) ended = true;
        else if (t.phase === 'said') return 'stuck in said at ' + t.id;
      }
      if (!ended) return 'did not finish (at ' + t.id + ', phase ' + t.phase + ')';
    } catch (e) { return String(e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e); }
    return null;
  }

  if (isNode) {
    const res = NX.runSelfTest();
    console.log(res.length ? 'SELFTEST FAIL (' + res.length + ')\n' + res.join('\n') : 'SELFTEST OK');
    process.exit(res.length ? 1 : 0);
  }
})();
