// The night shift: switchboard simulation + rendering. One scanner hand, lamps, cords, listening, talks.
(function (G) {
  const NX = G.NX, W = NX.W, H = NX.H, gfx = NX.gfx, A = NX.Audio;

  NX.LINES = {
    calloway: { label: 'CALLOWAY', voice: 'dell', name: 'the Calloway house' },
    pruitt: { label: 'PRUITT', voice: 'pruitt', name: 'the Pruitt farm' },
    doc: { label: 'DOC', voice: 'doc', name: 'Doc Abernathy' },
    rosie: { label: "ROSIE'S", voice: 'rosie', name: "Rosie's Diner" },
    sheriff: { label: 'SHERIFF', voice: 'sheriff', name: 'the Sheriff' },
    lindqvist: { label: 'LINDQVIST', voice: 'anna', name: 'the Lindqvists' },
    grange: { label: 'GRANGE', voice: 'man', name: 'the Grange hall' },
    hale: { label: 'HALE', voice: 'amos', name: 'the Hale farm' },
    pike: { label: "PIKE'S", voice: 'sam', name: "Pike's Garage" },
    depot: { label: 'DEPOT', voice: 'depot', name: 'the depot' },
    mill: { label: 'MILL', voice: 'ezra', name: 'the mill' },
    greer: { label: 'GREER', voice: 'greer', name: 'Mrs. Greer' },
    wmrc: { label: 'WMRC', voice: 'benny', name: 'WMRC radio' },
    toll: { label: 'TOLL', voice: 'opal', name: 'Calder City toll' },
    church: { label: 'ST. LUKE', voice: 'nurse', name: 'the parsonage' },
    ridge: { label: 'RIDGE ·4', voice: 'greer', name: 'the Ridge party line', party: { greer: 'SL', hale: 'SS', lindqvist: 'LSS' } },
    millrd: { label: 'MILL RD ·6', voice: 'man', name: 'the Mill Road party line', party: { pike: 'LS', pruitt: 'LL', ostrom: 'SLS' } },
  };
  NX.HOUSES = { greer: ['Greer', 'greer'], lindqvist: ['Lindqvist', 'anna'], pruitt: ['Pruitt', 'pruitt'], hale: ['Hale', 'amos'], pike: ['Pike', 'sam'], ostrom: ['Ostrom', 'man'] };
  // layout
  const BX0 = 268, BX1 = 1024, LAMP_Y = 336, PLATE_Y = 372, JACK_Y = 412, SHELF_Y = 520, DESK_Y = 578;
  const RADIO = { x: 1178, y: 640 };
  const CARD_C = { x: 760, y: 640 };
  const RING_C = { x: 700, y: 610 }, RING_LONG = 300;
  NX.BOARD = { BX0, BX1, LAMP_Y, PLATE_Y, JACK_Y, SHELF_Y, DESK_Y, RADIO, CARD_C };
  const CORD_COLS = ['#7a2a22', '#2f5a3a', '#7a5a22', '#2a3d6a', '#5a2a5a', '#6a4a2a'];

  const Shift = NX.Shift = function (n, resume) {
    const ch = this.ch = NX.CH[n]; this.n = n;
    this.pausable = true;
    this.startMin = NX.toMin(ch.start); this.endMin = NX.toMin(ch.end);
    this.clock = resume && resume.clock != null ? resume.clock : this.startMin;
    this.rate = (this.endMin - this.startMin) / (ch.seconds || 300);
    this.done = new Set(resume ? resume.done || [] : []);
    this.events = ch.events.map((e, i) => Object.assign({ _i: i, _at: NX.toMin(e.at) }, e));
    this.fired = new Set();
    // drop ambient events before the resume clock
    if (resume && resume.clock != null) this.events.forEach(e => { if (!e.id && e._at < this.clock - 0.01) this.fired.add(e._i); });
    this.lines = ch.lines.map(id => Object.assign({ id, call: null, callIn: null, dead: false, gone: false, lampA: 0, deadT: 0 }, NX.LINES[id]));
    if (resume && resume.lineState) this.lines.forEach(l => { const st = resume.lineState[l.id]; if (st) { l.dead = !!st.dead; l.gone = !!st.gone; } });
    this.layout();
    this.calls = []; this.cid = 0;
    this.cordsMax = ch.cords || 6;
    this.scan = { mode: 'board', key: null, t: 0, hx: 520, hy: 600, vx: 0, vy: 0 };
    this.panel = new NX.LinePanel();
    this.talk = null; this.listen = null; this.needle = 0; this.pending = null;
    this.report = Object.assign({ connected: 0, missed: 0, wrong: 0, heard: 0, caught: 0, waived: 0, stamped: 0 }, resume && resume.report);
    this.parts = new gfx.Particles(700);
    this.outside = new gfx.Particles(400);
    this.thoughts = []; this.thoughtT = 0;
    this.hintSeen = {}; this.floatHint = null;
    this.phase = 'run'; this.t = 0; this.endT = 0;
    this.visitor = null;
    this.radio = null;
    this.tickets = [];
    this.flash = 0;
    this.lastTick = 0;
    this.warm = 0.5;
    this.room = paintRoom(this);
    this.mech = ch.mech || {};
  };
  const P = Shift.prototype;

  P.layout = function () {
    const n = this.lines.length, span = BX1 - BX0 - 60, sp = Math.min(92, span / Math.max(1, n - 1));
    const total = sp * (n - 1), x0 = (BX0 + BX1) / 2 - total / 2;
    this.lines.forEach((l, i) => { l.x = x0 + i * sp; });
  };
  P.line = function (id) { return this.lines.find(l => l.id === id); };

  // ---------- lifecycle ----------
  P.enter = function () {
    const ch = this.ch, S = NX.S;
    NX.S.chapter = this.n;
    const w = ch.weather || {};
    A.setWeather(w.wind || 0.1, w.rain || 0);
    if (ch.score) A.setScore(ch.score.prog, ch.score.tempo, ch.score);
    if (ch.onStart) ch.onStart(this, S);
    this.saveNow();
  };
  P.exit = function () { A.setHum(0); A.setStatic(0); };
  P.saveNow = function () {
    const snap = this.talkSnap || null;
    const st = snap ? Object.assign({}, NX.S, { stats: snap.stats, flags: snap.flags, log: snap.log }) : NX.S;
    const lineState = {}; this.lines.forEach(l => { if (l.dead || l.gone) lineState[l.id] = { dead: l.dead, gone: l.gone }; });
    NX.writeSave(st, { phase: 'shift', clock: this.clock, done: Array.from(this.done), report: this.report, lineState, recap: this.ch.recap || '' });
  };
  const snapState = () => JSON.parse(JSON.stringify({ stats: NX.S.stats, flags: NX.S.flags, log: NX.S.log }));

  // ---------- thoughts / hints ----------
  P.think = function (text, dur) { this.thoughts.push({ text, dur: dur || (2.2 + text.length / 28) }); };
  P.hint = function (key, text) {
    if (this.hintSeen[key] && key !== 'nocord') return;
    this.hintSeen[key] = true;
    const T = {
      answer: 'TAP when the hand is over a lit lamp — answer',
      route: 'TAP on the jack they asked for — connect',
      listen: 'HOLD to listen',
      cards: 'TAP the card in the hand — say it. Let the fuse burn — say nothing.',
      hold: 'The board is busy. A card can put her on hold.',
      clear: 'Red lamp: the call is over. TAP to pull the cord.',
      nocord: 'No free cords. Pull a finished call (red lamp) first.',
      listenBoard: 'HOLD on a live line to listen in. Watch the needle.',
    };
    this.floatHint = { text: text || T[key] || key, t: 0, dur: 4.5 };
  };

  // ---------- events ----------
  P.fireEvents = function () {
    for (const e of this.events) {
      if (this.fired.has(e._i)) continue;
      if (e._at > this.clock) continue;
      if (e.id && this.done.has(e.id)) { this.fired.add(e._i); continue; }
      if ((e.talk || e.scene) && this.talk) continue; // wait for the current conversation
      if (e.call && e.call.from && this.isBusy(e.call.from)) continue;
      if (e.talk && e.from && this.isBusy(typeof e.from === 'function' ? e.from(NX.S) : e.from)) continue;
      this.fired.add(e._i);
      if (e.if && !e.if(NX.S, this)) { if (e.id) this.done.add(e.id); continue; }
      this.fire(e);
    }
  };
  P.isBusy = function (id) { const l = this.line(id); return !l || !!(l.call || l.callIn); };
  P.resolve = function (e) { if (e && e.id) { this.done.add(e.id); if (e.checkpoint !== false) this.saveNow(); } };
  P.fire = function (e) {
    const S = NX.S;
    if (e.fn) e.fn(S, this);
    if (e.think) this.think(typeof e.think === 'function' ? e.think(S) : e.think, e.dur);
    if (e.call) this.spawn(Object.assign({}, typeof e.call === 'function' ? e.call(S) : e.call), e);
    if (e.talk) this.spawn({ from: typeof e.from === 'function' ? e.from(S) : e.from, kind: 'talk', talk: e.talk, patience: e.patience || 40, urgent: e.urgent, req: e.req, onMiss: e.onMiss, missLine: e.missLine, holdable: e.holdable, backLine: e.backLine, longHold: e.longHold }, e);
    if (e.scene) this.startScene(e.scene, e);
    if (e.ambient) this.ambient(e.ambient);
    if (e.dead) this.killLine(e.dead);
    if (e.gone) this.removeLine(e.gone);
    if (e.visitor !== undefined) this.visitor = e.visitor ? Object.assign({ t: 0 }, e.visitor) : null;
    if (e.radio) this.radio = Object.assign({ k: 0, chars: 0, on: true, heard: false, t: 0 }, e.radio);
    if (!e.call && !e.talk && !e.scene) this.resolve(e);
  };
  P.ambient = function (n) {
    const pool = NX.AMBIENT, S = NX.S;
    S.ambUsed = S.ambUsed || {};
    const avail = this.lines.filter(l => !['toll', 'wmrc', 'calloway'].includes(l.id) && !l.dead && !l.gone && !l.party);
    if (avail.length < 2) return;
    for (let i = 0; i < n; i++) {
      // pick a snippet not used yet (fallback: no script)
      let snip = null;
      for (let tries = 0; tries < 30; tries++) {
        const s = pool[(Math.random() * pool.length) | 0];
        if (!S.ambUsed[s.id] && (!s.ch || s.ch.includes(this.n))) { snip = s; break; }
      }
      if (snip) S.ambUsed[snip.id] = 1;
      let from, to;
      const fromOk = l => l && avail.includes(l);
      if (snip && snip.from && fromOk(this.line(snip.from))) from = snip.from;
      else from = avail[(Math.random() * avail.length) | 0].id;
      if (snip && snip.to && fromOk(this.line(snip.to)) && snip.to !== from) to = snip.to;
      else { const others = avail.filter(l => l.id !== from); to = others[(Math.random() * others.length) | 0].id; }
      const toName = NX.LINES[to].name;
      const reqs = snip && snip.req ? [snip.req] : [`${cap(toName)}, please.`, `Get me ${toName}, would you?`, `${cap(toName)}, Central. Thank you.`, `Ring ${toName} for me?`];
      const ev = { _at: this.clock + i * (0.6 + Math.random() * 2.2) * this.rate * 6 };
      this.deferred = this.deferred || [];
      this.deferred.push({ at: this.clock + (i + Math.random()) * 9 * this.rate, spec: { from, to, req: reqs[(Math.random() * reqs.length) | 0], script: snip ? snip.lines : null, wary: snip ? snip.wary || 0.5 : 0.5, patience: 15, fx: snip && snip.fx }, ev });
    }
  };
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

  // ---------- calls ----------
  P.spawn = function (spec, ev) {
    const line = this.line(spec.from);
    if (!line || line.dead || line.gone) { this.resolve(ev); return null; }
    if (line.call || line.callIn) { // busy: retry shortly
      this.deferred = this.deferred || [];
      this.deferred.push({ at: this.clock + 4 * this.rate, spec, ev });
      return null;
    }
    const c = Object.assign({ id: ++this.cid, kind: 'connect', state: 'ringing', patience: 16, wary: 0.6 }, spec);
    c.patience *= NX.timeMul(); c.pmax = c.patience; c.ev = ev; c.t = 0;
    if (c.script) {
      c.scriptT = c.script.reduce((a, l) => a + (l[1].length + 14) / NX.listenCps(), 0);
      c.heardK = 0;
    }
    line.call = c; c.line = line; this.calls.push(c);
    A.lamp(c.urgent);
    this.parts.burst(line.x, LAMP_Y, 6, '#ffb347', 60, { life: 0.5 });
    if (!this.hintSeen.answer) this.hint('answer');
    return c;
  };
  P.freeCords = function () {
    let used = 0; this.calls.forEach(c => { if (c.cord != null) used++; });
    return this.cordsMax - used;
  };
  P.takeCord = function () {
    const usedSet = new Set(this.calls.filter(c => c.cord != null).map(c => c.cord));
    for (let i = 0; i < this.cordsMax; i++) if (!usedSet.has(i)) return i;
    return null;
  };
  P.answer = function (c) {
    if (c.state === 'held') { this.resume(c); return; }
    const cord = this.takeCord();
    if (cord == null) { A.denied(); this.hint('nocord'); NX.Game.addShake(0.15); this.shelfShake = 1; return; }
    c.cord = cord; A.plug(); NX.Game.addShake(0.06);
    this.parts.burst(c.line.x, JACK_Y, 10, '#ffd27a', 120);
    if (c.kind === 'talk') { this.startTalk(c); return; }
    c.state = 'request'; c.reqT = 0;
    const who = c.who || c.line.voice;
    this.panel.header = '';
    this.panel.show(who, c.req || 'Number, please?', 0);
    this.say = { who, text: c.req || '', chars: 0 };
  };
  P.resume = function (c) {
    c.state = c.kind === 'talk' ? 'talk' : 'routing';
    A.plug();
    if (c.kind === 'talk') {
      this.talk = c.talkObj; this.talkCall = c; this.scan.mode = 'talk';
      if (c.heldFor > 10 && c.longHold) NX.applyFx(NX.S, c.longHold);
      if (c.backLine) this.panel.show(c.line.voice, typeof c.backLine === 'function' ? c.backLine(c.heldFor) : c.backLine);
    } else { this.scan.mode = 'route'; this.routing = c; this.scan.key = null; }
    c.heldFor = 0;
  };
  P.startTalk = function (c) {
    c.state = 'talk'; this.talkCall = c; this.scan.mode = 'talk';
    const def = typeof c.talk === 'string' ? NX.TALKS[c.talk] : c.talk;
    this.talkSnap = snapState();
    this.talk = new NX.Talk(def, this.host(c));
    this.panel.header = '';
    if (!this.hintSeen.cards) setTimeout(() => this.hint('cards'), 2500);
  };
  P.startScene = function (name, ev) {
    const def = typeof name === 'string' ? NX.TALKS[name] : name;
    this.talkSnap = snapState();
    this.sceneEv = ev;
    this.scan.mode = 'talk';
    this.talk = new NX.Talk(def, this.host(null, ev));
  };
  P.host = function (call, ev) {
    const sh = this;
    return {
      show: (who, text, chars, listen, name) => sh.panel.show(who, text, chars, listen, name),
      blip: who => A.blip(NX.voiceOf(who), (Math.random() * 99) | 0),
      canHold: () => !!call && call.holdable !== false && sh.calls.some(o => o !== call && (o.state === 'ringing' || o.state === 'held' || (o.state === 'done' && !sh.ch.autoClear))),
      onHold: () => {
        if (call.line.id === 'calloway' || /dell/.test((sh.talk && sh.talk.def.name) || '')) NX.applyFx(NX.S, { holds: 1 });
        call.state = 'held'; call.talkObj = sh.talk; call.heldFor = 0;
        sh.talk = null; sh.talkCall = null; sh.scan.mode = 'board'; sh.scan.key = null;
        A.unplug();
      },
      onEnd: (res, talk) => {
        sh.talk = null; sh.talkSnap = null;
        if (call && res && res.route) { // the conversation turns into a call Hazel must place
          sh.talkCall = null;
          Object.assign(call, { kind: 'connect', state: 'routing', to: res.route, script: null, wary: 0.6 }, res.spec || {});
          if (call.script) { call.scriptT = call.script.reduce((a, l) => a + (l[1].length + 14) / NX.listenCps(), 0); call.heardK = 0; }
          call.patience = Math.max(call.patience, 20); call.pmax = call.patience;
          sh.routing = call; sh.scan.mode = 'route'; sh.scan.key = null; sh.talk = null; sh.talkSnap = null;
          sh.panel.clear();
          if (talk.def.onEnd) talk.def.onEnd(NX.S, sh, res);
          return;
        }
        if (call) {
          call.state = 'over'; sh.release(call); sh.talkCall = null;
          A.unplug();
          sh.resolve(call.ev);
        } else { sh.resolve(sh.sceneEv || ev); sh.sceneEv = null; }
        sh.scan.mode = 'board'; sh.scan.key = null;
        sh.panel.clear();
        const def = talk.def; if (def.onEnd) def.onEnd(NX.S, sh, res);
      },
      hint: k => sh.hint(k),
      shift: sh,
    };
  };
  P.release = function (c) {
    if (c.line && c.line.call === c) c.line.call = null;
    if (c.dest && c.dest.callIn === c) c.dest.callIn = null;
    c.cord = null; c.state = 'over';
    if (this.listen && this.listen.call === c) this.stopListen();
    const i = this.calls.indexOf(c); if (i >= 0) this.calls.splice(i, 1);
  };
  P.route = function (c, line) {
    if (line === c.line) { // please hold
      c.state = 'held'; c.heldFor = 0; this.routing = null; this.scan.mode = 'board'; this.scan.key = null;
      A.unplug(); this.panel.show('hazel', 'One moment, please hold.'); return;
    }
    if (line.dead) { A.denied(); this.panel.show('hazel', 'That line is down.'); return; }
    if (line.gone) { A.denied(); return; }
    if (line.call || line.callIn) { A.denied(); this.panel.show(line.voice, '[busy signal]'); c.patience -= 2; return; }
    if (line.party && c.ring && line.id === c.to) { this.startRing(c, line); return; }
    A.plug(); NX.Game.addShake(0.05);
    c.dest = line; line.callIn = c; c.state = 'dialing'; c.dialT = 0;
    if (c.relay && line.id === 'toll') this.panel.show('opal', c.relayLine || 'Calder toll, Opal here. Ringing your party — long wire tonight, hold on.');
    this.routing = null; this.scan.mode = 'board'; this.scan.key = null;
    A.ring(1.0);
    this.parts.burst(line.x, JACK_Y, 10, '#ffd27a', 120);
  };
  P.finishDial = function (c) {
    const S = NX.S;
    if (c.dest.id === c.to || (c.accept && c.accept.includes(c.dest.id))) {
      c.state = 'live'; c.t = 0;
      c.live = Math.max(c.dur || 12, (c.scriptT || 0) + 9);
      this.report.connected++;
      A.connect(this.report.connected);
      if (c.fx) NX.applyFx(S, c.fx);
      if (c.onConnect) c.onConnect(S, this, c);
      if (c.connectLine) this.panel.show(c.connectWho || c.dest.voice, c.connectLine);
      if (c.ticket) this.addTicket(typeof c.ticket === 'function' ? c.ticket(S) : c.ticket);
      if (c.script && this.ch.listen && !this.hintSeen.listenBoard) this.hint('listenBoard');
      if (c.dest.id !== c.to && c.accept) { /* alternate */ }
      this.parts.burst(c.dest.x, LAMP_Y, 14, '#c8ffb0', 90);
    } else if (c.misroute && c.misroute[c.dest.id]) {
      const m = c.misroute[c.dest.id];
      if (m.fx) NX.applyFx(S, m.fx);
      if (m.fn) m.fn(S, this, c);
      if (m.lines) { this.say = null; this.queueLines(m.lines); }
      if (m.ends) { c.state = 'live'; c.live = m.dur || 8; c.script = m.script || null; c.scriptT = 0; c.heardK = 0; c.wrongEnd = true; this.resolve(c.ev); }
      else this.wrong(c);
    } else this.wrong(c);
  };
  P.wrong = function (c) {
    A.wrong(); NX.Game.addShake(0.12);
    this.report.wrong++;
    NX.applyFx(NX.S, { town: -0.5 });
    this.panel.show(c.who || c.line.voice, ['That\'s not who I asked for, Central!', 'Wrong party! Try again, please.', 'Central, that\'s the wrong line.'][this.report.wrong % 3]);
    if (c.dest) { c.dest.callIn = null; c.dest = null; }
    c.state = 'routing'; this.routing = c; this.scan.mode = 'route'; this.scan.key = null;
    c.patience = Math.max(c.patience - 3, 2);
  };
  P.miss = function (c) {
    const S = NX.S;
    this.report.missed++;
    A.missed();
    if (c.onMiss) NX.applyFx(S, typeof c.onMiss === 'function' ? c.onMiss(S, this) : c.onMiss);
    else if (!c.ev || !c.ev.id) NX.applyFx(S, { town: -0.5 });
    else NX.applyFx(S, { town: -1 });
    if (c.missLine) this.think(c.missLine);
    if (this.routing === c) { this.routing = null; this.scan.mode = 'board'; this.scan.key = null; }
    if (c.state === 'held' && c.talkObj) { /* talk abandoned */ }
    this.parts.burst(c.line.x, LAMP_Y, 8, '#8a5a3a', 40, { g: 300 });
    this.release(c);
    this.resolve(c.ev);
  };
  P.clear = function (c) {
    A.unplug(); this.release(c);
    this.parts.burst(c.line.x, JACK_Y, 6, '#ffd27a', 70);
    if (!c.wrongEnd) this.resolve(c.ev);
  };
  P.endLive = function (c) {
    if (this.listen && this.listen.call === c) this.stopListen();
    if (c.onEnd) c.onEnd(NX.S, this, c);
    if (this.ch.autoClear) { c.state = 'done'; c.autoT = 1.0; }
    else { c.state = 'done'; if (!this.hintSeen.clear) this.hint('clear'); }
  };
  P.killLine = function (id) {
    const l = this.line(id); if (!l) return;
    l.dead = true; l.deadT = 0;
    A.spark(); NX.Game.addShake(0.3); this.flash = 0.5;
    this.parts.burst(l.x, LAMP_Y, 30, '#9fd8ff', 220);
    if (l.call) this.miss(l.call);
    if (l.callIn) { const c = l.callIn; c.dest = null; l.callIn = null; if (c.state === 'live' || c.state === 'dialing') this.endLive(c); }
  };
  P.reviveLine = function (id) { const l = this.line(id); if (l) { l.dead = false; this.parts.burst(l.x, LAMP_Y, 12, '#ffd27a', 80); } };
  P.removeLine = function (id) {
    const l = this.line(id); if (!l || l.gone) return;
    if ((this.talkCall && this.talkCall.line === l) || (this.ringer && this.ringer.c.dest === l)) { (this.deferGone = this.deferGone || []).push(id); return; } // never cut a conversation mid-sentence
    if (l.call) { if (l.call.state === 'ringing' || l.call.state === 'held') this.miss(l.call); else { if (this.routing === l.call) { this.routing = null; this.scan.mode = 'board'; } this.release(l.call); } }
    if (l.callIn) { const c = l.callIn; l.callIn = null; c.dest = null; if (c.state === 'live' || c.state === 'dialing') this.endLive(c); }
    l.gone = true; l.goneT = 0; A.thunk();
    this.plateFall = this.plateFall || [];
    this.plateFall.push({ x: l.x, y: PLATE_Y, vy: -60, rot: 0, vr: (Math.random() - 0.5) * 4, label: l.label, t: 0 });
  };
  P.queueLines = function (lines) { this.lineQ = (this.lineQ || []).concat(lines); };

  // ---------- listening ----------
  P.canListenTo = function (c) {
    return this.ch.listen && c.state === 'live' && c.script && c.heardK < c.script.length && !c.caughtDone;
  };
  P.startListen = function (c) {
    this.listen = { call: c, chars: 0 };
    this.needle = Math.min(0.99, this.needle + 0.1);
    A.click();
    if (!c.listened) { c.listened = true; NX.applyFx(NX.S, { ears: 1 }); if (c.onListen) NX.applyFx(NX.S, c.onListen); }
    this.panel.header = 'LISTENING  ·  ' + c.line.label + '  ⇄  ' + (c.dest ? c.dest.label : '');
  };
  P.stopListen = function () {
    this.listen = null; A.setHum(0); this.panel.header = '';
  };
  P.updateListen = function (dt) {
    const L = this.listen, c = L.call;
    if (c.state !== 'live' || !c.script || c.heardK >= c.script.length) { this.stopListen(); return; }
    const rate = 0.055 * (NX.settings.patient ? 0.65 : 1);
    this.needle += dt * c.wary * rate;
    A.setHum(0.15 + this.needle * 0.6);
    const [who, text] = c.script[c.heardK];
    const prev = Math.floor(L.chars);
    L.chars += NX.listenCps() * dt;
    if (Math.floor(L.chars) !== prev && Math.floor(L.chars) % 3 === 0 && L.chars < text.length) A.blip(NX.voiceOf(who), prev);
    const generic = who === 'man' || who === 'woman' || who === 'kid';
    this.panel.show(who, text, Math.floor(L.chars), true, generic ? (c.heardK % 2 === 0 ? c.line.label : (c.dest ? c.dest.label : '')) : null);
    if (L.chars >= text.length + 14) {
      c.heardK++; L.chars = 0;
      if (c.heardK >= c.script.length) {
        this.report.heard++;
        if (c.onHeard) NX.applyFx(NX.S, typeof c.onHeard === 'function' ? c.onHeard(NX.S) : c.onHeard);
        if (c.heardThought) this.think(c.heardThought);
        A.chime(true);
        this.stopListen();
      }
    }
    if (this.needle >= 1) this.caught(c);
  };
  P.caught = function (c) {
    this.stopListen();
    this.needle = 1; this.report.caught++;
    A.caught(); NX.Game.addShake(0.45); this.flash = 0.35;
    NX.applyFx(NX.S, Object.assign({ caught: 1, town: -1 }, c.onCaught || {}));
    const who = c.dest ? c.dest.voice : c.line.voice;
    this.panel.show(c.caughtWho || who, c.caughtLine || 'Hello? …Is somebody on this line? Central?');
    if (c.caughtThought) this.think(c.caughtThought);
    c.caughtDone = true;
    c.live = Math.min(c.live, c.t + 2.2);
  };

  // ---------- scanner ----------
  P.targets = function () {
    const out = [], m = this.scan.mode;
    if (m === 'board') {
      for (const l of this.lines) {
        const c = l.call;
        if (!c) continue;
        if (c.state === 'ringing' || c.state === 'held') out.push({ key: 'L' + l.id, x: l.x, y: JACK_Y, act: 'answer', call: c });
        else if (c.state === 'done' && !this.ch.autoClear) out.push({ key: 'L' + l.id, x: l.x, y: JACK_Y, act: 'clear', call: c });
        else if (this.canListenTo(c)) out.push({ key: 'L' + l.id, x: l.x, y: JACK_Y, act: 'listen', call: c });
      }
      if (this.radio && this.radio.on && this.radio.k < this.radio.lines.length) out.push({ key: 'radio', x: RADIO.x, y: RADIO.y - 20, act: 'radio' });
      this.tickets.forEach(tk => { if (!tk.done) out.push({ key: 'T' + tk.id, x: tk.x, y: tk.y, act: 'ticket', tk }); });
    } else if (m === 'route') {
      for (const l of this.lines) if (!l.gone) out.push({ key: 'R' + l.id, x: l.x, y: JACK_Y, act: 'route', line: l, hold: this.routing && l === this.routing.line });
    }
    return out;
  };
  P.updateScan = function (dt) {
    const sc = this.scan;
    if (sc.mode === 'talk' || sc.mode === 'ring') return;
    const list = this.targets();
    this.curTargets = list;
    let cur = list.find(t => t.key === sc.key);
    if (!cur) {
      sc.t = 0;
      if (!list.length) { sc.key = null; return; }
      let fromX = sc.hx - 1;
      if (sc.mode === 'route' && this.routing && !sc.key) fromX = this.routing.line.x + 1;
      const i = NX.nextTarget(list, fromX);
      sc.key = list[i].key; cur = list[i];
      if (sc.mode === 'route' && cur.hold && list.length > 1) { sc.key = list[NX.nextTarget(list, cur.x)].key; }
      return;
    }
    if (this.listen || this.pending) return;
    sc.t += dt;
    const dwell = (sc.mode === 'route' ? 0.66 : 0.9) * NX.scanMul();
    if (sc.t >= dwell && list.length > 1) {
      sc.t = 0;
      const i = NX.nextTarget(list, cur.x);
      sc.key = list[i].key;
      A.tick(i);
    } else if (sc.t >= dwell) sc.t = 0;
  };
  P.curTarget = function () { return (this.curTargets || []).find(t => t.key === this.scan.key) || null; };

  // ---------- input ----------
  P.onDown = function () {
    if (this.phase === 'report') { this.reportHold = 0; return; }
    if (this.phase !== 'run') return;
    if (this.mech.onDown && this.mech.onDown(this)) return;
    if (this.lineQ && this.lineQ.length) { this.lineQ.shift(); return; }
    if (this.scan.mode === 'ring' && this.ringer) { this.ringDown(); return; }
    if (this.scan.mode === 'talk' && this.talk) {
      this.pending = { talk: true, t0: NX.now() };
      if (this.talk.phase === 'say') { this.talk.onTap(); this.pending = null; }
      return;
    }
    if (this.say && this.say.chars < this.say.text.length) { this.say.chars = this.say.text.length; }
    const tg = this.curTarget();
    if (!tg) return;
    if (tg.act === 'listen' || tg.act === 'radio') { this.pending = { tg, t0: NX.now() }; return; }
    this.act(tg);
  };
  P.onUp = function (ms) {
    if (this.phase === 'report') return;
    if (this.mech.onUp && this.mech.onUp(this, ms)) return;
    if (this.ringer && this.scan.mode === 'ring') { this.ringUp(ms); return; }
    const p = this.pending; this.pending = null;
    if (this.listen) { this.stopListen(); return; }
    if (this.radioOn) { this.radioOn = false; A.setStatic(0); this.panel.clear(); return; }
    if (this.talkListening) { this.talkListening = false; this.panel.clear(); return; }
    if (!p) return;
    if (p.talk) { if (this.talk && ms < 450) this.talk.onTap(); else if (this.talk) this.talk.onTap(); return; }
    if (p.tg && p.tg.act === 'listen') { if (!this.hintSeen.listenTap) { this.hintSeen.listenTap = 1; this.hint('listenTap', 'HOLD (don\'t tap) to listen in.'); } }
    if (p.tg && p.tg.act === 'radio') { this.hint('radioTap', 'HOLD to listen to the radio.'); }
  };
  P.onCancel = function () { this.pending = null; if (this.listen) this.stopListen(); this.radioOn = false; this.talkListening = false; };
  P.act = function (tg) {
    if (tg.act === 'answer') this.answer(tg.call);
    else if (tg.act === 'clear') this.clear(tg.call);
    else if (tg.act === 'route') this.route(this.routing, tg.line);
    else if (tg.act === 'ticket') this.stampTicket(tg.tk);
  };

  // ---------- update ----------
  P.frozen = function () { return !!(this.talk && this.talk.def.pause) || this.phase !== 'run' || (this.lineQ && this.lineQ.length > 0 && this.lineQFreeze); };
  P.update = function (dt) {
    this.t += dt;
    const S = NX.S; S.playMs += dt * 1000;
    this.parts.update(dt); this.outside.update(dt);
    this.panel.update(dt);
    this.flash = Math.max(0, this.flash - dt * 1.5);
    this.updateWeather(dt);
    if (this.visitor) this.visitor.t += dt;
    if (this.floatHint) { this.floatHint.t += dt; if (this.floatHint.t > this.floatHint.dur) this.floatHint = null; }
    this.warm = NX.damp(this.warm, NX.clamp(0.5 + S.stats.bond * 0.05, 0, 1), 0.5, dt);
    if (this.phase === 'report') { this.updateReport(dt); return; }
    if (this.phase === 'end') { this.endT += dt; if (this.endT > 1.2) this.phase = 'report'; return; }

    // pending press -> hold detection
    if (this.pending && NX.Input.down && NX.now() - this.pending.t0 >= NX.HOLD_MS) {
      const p = this.pending;
      if (p.talk) {
        if (this.talk && this.talk.canListen()) { this.talkListening = true; this.pending = null; A.click(); }
      } else if (p.tg.act === 'listen') { this.pending = null; this.startListen(p.tg.call); }
      else if (p.tg.act === 'radio') { this.pending = null; this.radioOn = true; this.radio.t = 0; A.click(); if (this.radio.onListen && !this.radio.listened) { this.radio.listened = true; this.radio.onListen(S, this); } }
    }
    if (this.listen) this.updateListen(dt); else { this.needle = Math.max(0, this.needle - dt * 0.06); }
    if (this.radioOn) this.updateRadio(dt);
    if (this.radio && this.radio.on && this.radio.until && this.clock >= NX.toMin(this.radio.until)) {
      const r = this.radio; r.on = false; this.radioOn = false; A.setStatic(0);
      if (!r.heard) { if (r.onMiss) r.onMiss(NX.S, this, r.k); }
    }

    const frozen = this.frozen();
    if (!frozen && !this.listen) { // the clock keeps running even while listening (the board waits)
    }
    if (!frozen) {
      this.clock = Math.min(this.endMin, this.clock + dt * this.rate);
      // wall clock tick sound each game-minute
      if (Math.floor(this.clock) !== this.lastTick) { this.lastTick = Math.floor(this.clock); if (this.lastTick % 3 === 0) A.clockTick(this.lastTick % 6 === 0); }
      this.fireEvents();
      if (this.deferred) {
        for (let i = this.deferred.length - 1; i >= 0; i--) {
          const d = this.deferred[i];
          if (d.at <= this.clock && (this.clock < this.endMin - 2 || (d.ev && d.ev.id))) {
            if (this.isBusy(d.spec.from)) { d.at = this.clock + 3 * this.rate; continue; }
            this.deferred.splice(i, 1); this.spawn(d.spec, d.ev);
          } else if (this.clock >= this.endMin - 2 && !(d.ev && d.ev.id)) this.deferred.splice(i, 1);
        }
      }
    }
    // calls
    for (const c of this.calls.slice()) {
      c.t += dt;
      if (frozen && c.state !== 'dialing' && c.state !== 'done') continue;
      if (c.state === 'ringing') { c.patience -= dt * (this.listen ? 1 : 1); if (c.patience <= 0) this.miss(c); }
      else if (c.state === 'held') { c.heldFor = (c.heldFor || 0) + dt; c.patience -= dt * 0.4; if (c.patience <= 0) this.miss(c); }
      else if (c.state === 'request') {
        c.reqT += dt;
        if (this.say) { this.say.chars = Math.min(this.say.text.length, this.say.chars + NX.textCps() * dt); this.panel.show(this.say.who, this.say.text, Math.floor(this.say.chars)); if (Math.floor(this.say.chars) % 3 === 1) A.blip(NX.voiceOf(this.say.who), c.reqT * 10 | 0); }
        if (c.reqT > 0.5 && (!this.say || this.say.chars >= this.say.text.length) && c.reqT > 0.6 + (c.req || '').length / 70) {
          c.state = 'routing'; this.routing = c; this.scan.mode = 'route'; this.scan.key = null; this.say = null;
          if (!this.hintSeen.route) this.hint('route');
        }
      } else if (c.state === 'routing') { c.patience -= dt * 0.25; if (c.patience <= 0) this.miss(c); }
      else if (c.state === 'dialing') { c.dialT += dt; if (c.relay && c.dest && c.dest.id === 'toll' && Math.random() < dt * 1.2) A.tick(5); if (c.dialT > 1.15 + (c.relay && c.dest && c.dest.id === 'toll' ? c.relay : 0)) this.finishDial(c); }
      else if (c.state === 'live') { if (!this.listen || this.listen.call !== c) { /* time passes */ } c.live -= dt; if (c.live <= 0) this.endLive(c); }
      else if (c.state === 'done' && this.ch.autoClear) { c.autoT -= dt; if (c.autoT <= 0) { this.release(c); A.tick(0); if (!c.wrongEnd) this.resolve(c.ev); } }
    }
    if (this.ringer) this.updateRing(dt, frozen);
    if (this.deferGone && this.deferGone.length && !this.talk) this.removeLine(this.deferGone.shift());
    this.updateTickets(dt, frozen);
    // the plug in hand returns if routing call vanished
    if (this.scan.mode === 'route' && (!this.routing || this.routing.state !== 'routing')) { this.scan.mode = 'board'; this.routing = null; }

    if (this.talk) this.talk.update(dt, this.talkListening, frozen && false);
    if (this.talkListening && this.talk && !this.talk.canListen()) { this.talkListening = false; }
    this.updateScan(dt);
    this.updateHand(dt);
    if (this.mech.update) this.mech.update(this, dt);
    // thoughts
    if (!this.talk && !this.listen && !this.radioOn && this.thoughts.length) {
      const th = this.thoughts[0];
      if (!th.t) th.t = 0;
      th.t += dt;
      const busy = this.calls.some(c => c.state === 'request');
      if (!busy) this.panel.show('thought', th.text, Math.floor(th.t * NX.textCps()));
      if (th.t > th.dur) { this.thoughts.shift(); this.panel.clear(); }
    }
    // end of shift
    if (this.clock >= this.endMin - 0.01) this.overtime = (this.overtime || 0) + dt; // safety: never softlock past dawn
    if (this.clock >= this.endMin - 0.01 && !this.talk && !(this.mech.holdEnd && this.mech.holdEnd(this) && this.overtime < 75) && (this.overtime > 75 || (!this.calls.some(c => c.ev && c.ev.id && c.state !== 'over') && !this.pendingStory()))) {
      this.calls.slice().forEach(c => this.release(c));
      this.phase = 'end'; this.endT = 0; A.setHum(0);
      A.chime(true);
      if (this.ch.onEnd) this.ch.onEnd(NX.S, this);
    }
  };
  P.pendingStory = function () {
    return this.events.some(e => e.id && !this.fired.has(e._i) && !this.done.has(e.id) && (!e.if || e.if(NX.S, this))) ||
      (this.deferred || []).some(d => d.ev && d.ev.id);
  };
  P.updateHand = function (dt) {
    const sc = this.scan;
    let tx = 600, ty = 556;
    if (sc.mode === 'talk' && this.talk && this.talk.phase === 'choose' && this.talk.cards) {
      const r = this.talk.cardRects(CARD_C.x, CARD_C.y)[this.talk.ci];
      if (r) { tx = r.x; ty = r.y - 10; }
    } else if (sc.mode === 'talk') { tx = 420; ty = 600; }
    else if (sc.mode === 'ring') { tx = RING_C.x + 200; ty = RING_C.y + 6 + (NX.Input.down ? 10 : 0); }
    else {
      const tg = this.curTarget();
      if (tg) { tx = tg.x; ty = tg.y - (tg.act === 'answer' || tg.act === 'route' || tg.act === 'clear' || tg.act === 'listen' ? 2 : 0); }
    }
    if (this.mech.handTarget) { const h = this.mech.handTarget(this); if (h) { tx = h.x; ty = h.y; } }
    // spring with lift when moving left
    const k = 160, d = 2 * Math.sqrt(k) * 0.95;
    const lift = (tx < sc.hx - 60) ? -Math.min(70, (sc.hx - tx) * 0.25) : 0;
    sc.vx += (k * (tx - sc.hx) - d * sc.vx) * dt; sc.vy += (k * (ty + lift - sc.hy) - d * sc.vy) * dt;
    sc.hx += sc.vx * dt; sc.hy += sc.vy * dt;
    if (!isFinite(sc.hx) || !isFinite(sc.hy)) { sc.hx = tx; sc.hy = ty; sc.vx = sc.vy = 0; }
  };

  // ---------- radio (Dell sings) ----------
  P.updateRadio = function (dt) {
    const r = this.radio; if (!r || r.k >= r.lines.length) { this.radioOn = false; return; }
    r.t += dt; A.setStatic(0.25);
    const [who, text] = r.lines[r.k];
    r.chars += (who === 'dell' ? 11.5 : NX.listenCps()) * dt;
    this.panel.header = 'WMRC 1340  ·  LIVE FROM THE GRANGE';
    this.panel.show(who, text, Math.floor(r.chars), true);
    r.played = r.played || {};
    if (r.notes && who === 'dell' && !r.played[r.k]) { r.played[r.k] = true; A.sing(r.notes[r.k % r.notes.length], 0.42); }
    if (r.chars >= text.length + (who === 'dell' ? 14 : 18)) {
      r.k++; r.chars = 0;
      if (r.k >= r.lines.length) { r.heard = true; this.radioOn = false; A.setStatic(0); if (r.onHeard) r.onHeard(NX.S, this); A.chime(true); }
    }
  };

  // ---------- party lines: ring codes (TAP = short ring, HOLD = long ring, pause = send) ----------
  P.startRing = function (c, line) {
    c.dest = line; line.callIn = c; c.state = 'ringcode';
    this.routing = null; this.scan.mode = 'ring'; this.scan.key = null;
    this.ringer = { c, seq: '', idle: 0, down: 0, long: false, t: 0, tries: 0, last: NX.now() };
    A.plug(); this.parts.burst(line.x, JACK_Y, 10, '#ffd27a', 120);
    if (!this.hintSeen.ring) this.hint('ring', 'Party line: ring their code.  TAP = short ring · HOLD = long ring · then wait.');
  };
  P.ringDown = function () { const r = this.ringer; r.down = NX.now(); r.long = false; A.ring(0.14); };
  P.ringUp = function (ms) {
    const r = this.ringer; if (!r || !r.down) return;
    r.down = 0; r.seq = (r.seq + (ms >= RING_LONG ? 'L' : 'S')).slice(-4); r.idle = 0; r.last = NX.now();
  };
  P.updateRing = function (dt, frozen) {
    const r = this.ringer, c = r.c; r.t += dt;
    const out = () => { this.ringer = null; if (this.scan.mode === 'ring') { this.scan.mode = 'board'; this.scan.key = null; } };
    if (c.state !== 'ringcode') { out(); return; }
    if (!frozen) { c.patience -= dt * 0.4; if (c.patience <= 0) { out(); this.miss(c); return; } }
    if (r.down) { if (!r.long && NX.now() - r.down >= RING_LONG) { r.long = true; A.ring(0.5); } return; }
    if (!r.seq) { // no ring for a while: park the call and go back to the board
      if (NX.now() - r.last > 7000 * NX.scanMul()) { out(); if (c.dest) { c.dest.callIn = null; c.dest = null; } c.state = 'held'; c.heldFor = 0; A.unplug(); this.panel.show('hazel', 'One moment, please hold.'); }
      return;
    }
    r.idle = (NX.now() - r.last) / 1000; // real time: ring rhythm is a hand thing, not a clock thing
    if (r.idle < 1.0) return;
    const line = c.dest, seq = r.seq, house = Object.keys(line.party).find(h => line.party[h] === seq);
    r.seq = ''; r.idle = 0; r.tries++; r.last = NX.now();
    if (house === c.ring) { out(); c.house = house; c.state = 'dialing'; c.dialT = 0.5; A.ring(0.9); return; }
    if (house) {
      const [nm, voice] = NX.HOUSES[house], wr = c.wrongHouse && c.wrongHouse[house];
      A.wrong(); NX.Game.addShake(0.1); this.report.wrong++;
      if (wr) {
        if (wr.fx) NX.applyFx(NX.S, wr.fx);
        this.panel.show(wr.who || voice, wr.line);
        if (wr.ends) { out(); c.state = 'live'; c.live = 3; c.script = null; c.wrongEnd = true; this.resolve(c.ev); return; }
      } else { NX.applyFx(NX.S, { town: -0.3 }); this.panel.show(voice, ['(sleepy) Hello? The ' + nm + ' place. …Central, that was OUR ring.', 'This is ' + nm + '\'s. Who\'s ringing at this hour?', nm + 's\'. Nobody? Then quit ringing us, Central!'][r.tries % 3]); }
      c.patience = Math.max(2, c.patience - 3);
    } else { A.denied(); this.panel.show('thought', 'Nobody on ' + line.label.split(' ·')[0] + ' answers to that ring.'); }
  };
  P.drawRing = function (c) {
    const r = this.ringer; if (!r) return;
    const call = r.c, line = call.dest; if (!line) return;
    const x = RING_C.x, y = RING_C.y, w = 420, h = 150, t = NX.Game.t;
    c.save(); c.translate(x, y); c.rotate(-0.02);
    c.fillStyle = 'rgba(0,0,0,0.4)'; gfx.rr(c, -w / 2 + 6, -h / 2 + 8, w, h, 6); c.fill();
    c.fillStyle = '#efe4c8'; gfx.rr(c, -w / 2, -h / 2, w, h, 6); c.fill();
    c.fillStyle = '#7a3020'; c.font = 'bold 12px ' + NX.TYPE; c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText(line.label.replace('·', 'PARTY LINE ·') + '  — RING CODES', -w / 2 + 16, -h / 2 + 18);
    const houses = Object.keys(line.party);
    houses.forEach((hs, i) => {
      const yy = -h / 2 + 46 + i * 24, want = hs === call.ring;
      if (want) { c.fillStyle = `rgba(255,190,90,${0.35 + 0.15 * Math.sin(t * 5)})`; c.fillRect(-w / 2 + 8, yy - 11, w - 120, 22); }
      c.fillStyle = '#2a2420'; c.font = (want ? 'bold ' : '') + '14px ' + NX.TYPE; c.fillText(NX.HOUSES[hs][0].toUpperCase(), -w / 2 + 18, yy);
      drawCode(c, line.party[hs], -w / 2 + 150, yy, '#2a2420');
    });
    c.fillStyle = '#5a4a3a'; c.font = 'italic 13px ' + NX.SERIF; c.fillText('ringing for: ' + NX.HOUSES[call.ring][0], -w / 2 + 18, h / 2 - 14);
    // what Hazel has rung so far
    const cur = r.seq + (r.down ? (NX.now() - r.down >= RING_LONG ? 'L' : 'S') : '');
    c.strokeStyle = 'rgba(90,60,40,0.4)'; c.strokeRect(w / 2 - 104, -h / 2 + 34, 92, 62);
    drawCode(c, cur, w / 2 - 96, -h / 2 + 64, r.down ? '#b02a1a' : '#2a2420');
    if (!r.down && r.seq) { const k = NX.clamp(r.idle / 1.0, 0, 1); c.fillStyle = 'rgba(176,42,26,0.6)'; c.fillRect(w / 2 - 104, -h / 2 + 100, 92 * k, 3); }
    c.fillStyle = '#5a4a3a'; c.font = 'italic 11px ' + NX.SERIF; c.textAlign = 'center'; c.fillText('tap ● · hold ━', w / 2 - 58, h / 2 - 14);
    c.restore();
    // brass ringing key
    const kx = x + 200, ky = y + 16, dn = r.down ? 1 : 0;
    c.fillStyle = '#3a2a1a'; gfx.rr(c, kx - 16, ky - 4, 32, 18, 4); c.fill();
    c.strokeStyle = '#d4b060'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(kx, ky); c.lineTo(kx + (dn ? 2 : -6), ky - (dn ? 16 : 30)); c.stroke(); c.lineCap = 'butt';
    c.fillStyle = '#e8c880'; c.beginPath(); c.arc(kx + (dn ? 2 : -6), ky - (dn ? 16 : 30), 7, 0, Math.PI * 2); c.fill();
    if (r.down) gfx.glow(c, line.x, LAMP_Y, 60, '#ffd27a', 0.5 + 0.3 * Math.sin(t * 40));
  };
  function drawCode(c, code, x, y, col) {
    let xx = x; c.fillStyle = col;
    for (const ch of code) { if (ch === 'S') { c.beginPath(); c.arc(xx + 6, y, 6, 0, Math.PI * 2); c.fill(); xx += 20; } else { gfx.rr(c, xx, y - 5, 30, 10, 4); c.fill(); xx += 40; } }
  }

  // ---------- tickets (toll): they slide across the desk; tap to stamp & charge, let them pass to waive ----------
  P.updateTickets = function (dt, frozen) {
    for (const tk of this.tickets) {
      if (tk.gone) continue;
      if (tk.done) { tk.after = (tk.after || 0) + dt; if (tk.waived) tk.x -= dt * 140; if (tk.after > 2.2) tk.gone = true; continue; }
      if (frozen) continue;
      tk.t += dt;
      const dur = (tk.dur || 15) * NX.timeMul();
      tk.x = NX.lerp(1250, 640, NX.clamp(tk.t / dur, 0, 1));
      if (tk.t >= dur) {
        tk.done = true; tk.waived = true; tk.after = 0; this.report.waived++;
        NX.applyFx(NX.S, Object.assign({ waived: 1 }, tk.onWaive || {}));
        A.card();
      }
    }
    if (this.tickets.length > 12) this.tickets = this.tickets.filter(t => !t.gone);
  };

  // ---------- tickets (toll) ----------
  P.addTicket = function (spec) {
    const lane = this.tickets.filter(t => !t.done && !t.gone).length % 2;
    const tk = Object.assign({ id: ++this.cid, x: 1250, y: 606 + lane * 50, t: 0, done: false }, spec);
    this.tickets.push(tk); A.card();
    return tk;
  };
  P.stampTicket = function (tk) {
    tk.done = true; tk.stamped = true; tk.st = 0; tk.after = 0; A.stamp(); NX.Game.addShake(0.12);
    this.report.stamped++;
    if (tk.onStamp) NX.applyFx(NX.S, tk.onStamp);
    this.parts.burst(tk.x, tk.y, 12, '#ff6a50', 90);
  };

  // ---------- weather particles ----------
  P.updateWeather = function (dt) {
    const w = this.ch.weather || {}, win = { x: 26, y: 58, w: 204, h: 318 };
    const snow = w.snow || 0, rain = w.rain || 0;
    if (snow > 0 && Math.random() < snow * dt * 40) this.outside.add({ x: win.x + Math.random() * win.w * 1.3, y: win.y - 5, vx: -10 - (w.wind || 0) * 40, vy: 25 + Math.random() * 30, r: 0.8 + Math.random() * 1.6, color: '#eef4ff', kind: 'dot', life: 9, wob: 2, ph: Math.random() * 6, a: 0.85 });
    if (rain > 0 && Math.random() < rain * dt * 90) this.outside.add({ x: win.x + Math.random() * win.w * 1.4, y: win.y - 5, vx: -60 - (w.wind || 0) * 120, vy: 520, w: 1, color: 'rgba(190,210,235,0.6)', kind: 'line', life: 0.8, a: 0.7 });
    // steam from the mug
    if (Math.random() < dt * 4) this.parts.add({ x: 210 + Math.random() * 10, y: 614, vx: (Math.random() - 0.5) * 4, vy: -14 - Math.random() * 8, r: 3 + Math.random() * 3, color: 'rgba(235,228,220,0.035)', kind: 'dot', life: 2.6, grow: 1.6, wob: 1.6, ph: Math.random() * 6, fade: 'in-out', layer: 'steam' });
    // dust motes in the lamp cone
    if (Math.random() < dt * 3) this.parts.add({ x: 60 + Math.random() * 240, y: 470 + Math.random() * 100, vx: (Math.random() - 0.5) * 5, vy: -3 + Math.random() * 6, r: 1.2, color: '#ffe2b0', kind: 'glow', life: 6, fade: 'in-out', a: 0.4, wob: 1, ph: Math.random() * 6, layer: 'dust' });
    if (w.storm && Math.random() < dt * 0.06) { this.flash = Math.max(this.flash, 0.25); this.bolt = 0.3; A.spark(); }
    this.bolt = Math.max(0, (this.bolt || 0) - dt);
  };

  // ---------- drawing ----------
  P.draw = function (c) {
    const ch = this.ch, w = ch.weather || {};
    const prog = NX.clamp((this.clock - this.startMin) / (this.endMin - this.startMin), 0, 1);
    // window outside
    c.save(); c.beginPath(); c.rect(26, 58, 204, 318); c.clip();
    gfx.valley(c, 26, 58, 204, 318, { kind: w.kind, dawn: Math.max(0, (prog - 0.8) * 2.2) * (w.dawn != null ? w.dawn : 0.6), seed: ch.seed || 3, moonX: 0.7, wiresDown: w.wiresDown, lights: w.lights });
    if (this.bolt > 0) { c.fillStyle = `rgba(160,220,255,${this.bolt})`; c.fillRect(26, 58, 204, 318); }
    this.outside.draw(c);
    if (w.frost) drawFrost(c, 26, 58, 204, 318);
    c.restore();
    c.drawImage(this.room, 0, 0);
    // window glow spill into the room
    gfx.glow(c, 128, 220, 260, w.kind === 'storm' ? '#40608a' : '#3a5a9a', 0.12);
    drawClock(c, 1165, 122, 60, this.clock);
    // desk lamp light cone
    gfx.shaft(c, 128, 468, 380, 150, 0, '#ffcf87', 0.10 + 0.05 * this.warm);
    gfx.glow(c, 190, 600, 260, '#ffc070', 0.22 + 0.12 * this.warm);
    this.parts.draw(c, 'dust');
    this.drawLines(c);
    this.drawCords(c);
    this.drawShelf(c);
    this.drawGauge(c, 990, 494);
    this.drawRadio(c);
    this.drawTickets(c);
    this.drawRing(c);
    this.parts.draw(c, 'steam');
    if (this.visitor) this.drawVisitor(c);
    if (this.mech.draw) this.mech.draw(this, c);
    this.drawHazel(c);
    this.parts.draw(c);
    if (this.talk) { this.talk.drawCards(c, CARD_C.x, CARD_C.y); }
    this.panel.draw(c, 262, 8, 770, 98);
    this.drawHint(c);
    if (this.flash > 0) { c.fillStyle = `rgba(200,230,255,${this.flash * 0.35})`; c.fillRect(0, 0, W, H); }
    gfx.vignette(c, 0.62);
    if (!NX.settings.motion) gfx.grain(c, 0.045);
    if (this.phase === 'report' || this.phase === 'end') this.drawReport(c);
  };

  // lines whose call is due within ~4 real seconds: their lamp filament warms first (read-ahead for triage)
  P.soonLines = function () {
    const s = new Set(), lim = this.clock + 4 * this.rate;
    for (const e of this.events) {
      if (e._at > lim || this.fired.has(e._i) || (e.id && this.done.has(e.id))) continue;
      const from = e.call && typeof e.call === 'object' ? e.call.from : e.talk && e.from ? (typeof e.from === 'function' ? e.from(NX.S) : e.from) : null;
      if (!from) continue;
      try { if (e.if && !e.if(NX.S, this)) continue; } catch (_) { continue; }
      s.add(from);
    }
    return s;
  };
  P.drawLines = function (c) {
    const t = NX.Game.t, sc = this.scan, tg = this.curTarget(), soon = this.soonLines();
    const reqTo = this.routing ? this.routing.to : null;
    for (const l of this.lines) {
      const x = l.x;
      if (l.gone) {
        c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(x - 31, PLATE_Y - 11, 62, 22);
        c.fillStyle = '#060504'; c.beginPath(); c.arc(x, JACK_Y, 9, 0, Math.PI * 2); c.fill();
        continue;
      }
      // plate
      const plateHL = tg && tg.key && tg.key.slice(1) === l.id;
      c.fillStyle = l.dead ? '#5a5a58' : '#c9a24a';
      gfx.rr(c, x - 31, PLATE_Y - 11, 62, 22, 3); c.fill();
      c.fillStyle = l.dead ? '#3a3a38' : '#8a6a2a'; gfx.rr(c, x - 29, PLATE_Y - 9, 58, 18, 2); c.fill();
      c.fillStyle = l.dead ? '#2a2a28' : '#f6e3a8';
      c.font = 'bold ' + (l.label.length > 7 ? 9 : 10.5) + 'px ' + NX.SERIF; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(l.label, x, PLATE_Y + 1);
      if (reqTo === l.id) gfx.glow(c, x, PLATE_Y, 46, '#ffe0a0', 0.18 + 0.1 * Math.sin(t * 5));
      // jack
      c.fillStyle = '#d4b060'; c.beginPath(); c.arc(x, JACK_Y, 11, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#6a4a1a'; c.beginPath(); c.arc(x, JACK_Y, 9, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#050403'; c.beginPath(); c.arc(x, JACK_Y, 6.5, 0, Math.PI * 2); c.fill();
      // lamp
      const call = l.call || null;
      let col = null, a = 0;
      if (l.dead) { l.deadT += 1 / 60; if (l.deadT < 1.5 && Math.random() < 0.3) { col = '#9fd8ff'; a = Math.random(); } }
      else if (call) {
        if (call.state === 'ringing') {
          const p = NX.clamp(call.patience / call.pmax, 0, 1), f = 1.3 + 5 * (1 - p);
          col = call.urgent ? '#ff8a3a' : '#ffb347'; a = (Math.sin(t * f * Math.PI * 2) > -0.2 ? 1 : 0.15);
        } else if (call.state === 'held') { col = '#7fb8ff'; a = 0.45 + 0.4 * Math.sin(t * 2.2); }
        else if (call.state === 'request' || call.state === 'routing' || call.state === 'talk') { col = '#ffb347'; a = 0.9; }
        else if (call.state === 'dialing') { col = '#ffe08a'; a = (Math.sin(t * 20) > 0 ? 0.9 : 0.4); }
        else if (call.state === 'live') { col = '#b8ff9a'; a = 0.35; }
        else if (call.state === 'done') { col = '#ff4a3a'; a = 0.95; }
      } else if (l.callIn && l.callIn.state === 'dialing') { col = '#ffe08a'; a = (Math.sin(t * 20) > 0 ? 0.9 : 0.3); }
      else if (soon.has(l.id)) { col = '#ffb347'; a = 0.16 + 0.12 * Math.max(0, Math.sin(t * 6 + x)); if (!this.hintSeen.warm && !this.talk && (NX.S.chapter === 2 || NX.S.chapter === 3)) this.hint('warm', 'A filament warming: that lamp is about to ring. Keep a cord for it.'); }
      l.lampA = NX.damp(l.lampA, a, 30, 1 / 60);
      // glass cap
      c.fillStyle = '#2a1410'; c.beginPath(); c.arc(x, LAMP_Y, 11, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#c9a24a'; c.lineWidth = 2; c.strokeStyle = '#8a6a2a'; c.beginPath(); c.arc(x, LAMP_Y, 12, 0, Math.PI * 2); c.stroke();
      if (col && l.lampA > 0.05) {
        gfx.glow(c, x, LAMP_Y, 70, col, l.lampA * 0.7);
        c.fillStyle = col; c.globalAlpha = l.lampA; c.beginPath(); c.arc(x, LAMP_Y, 9.5, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
        c.fillStyle = `rgba(255,255,255,${0.6 * l.lampA})`; c.beginPath(); c.arc(x - 3, LAMP_Y - 3, 3, 0, Math.PI * 2); c.fill();
      } else { c.fillStyle = 'rgba(255,200,160,0.12)'; c.beginPath(); c.arc(x - 3, LAMP_Y - 3, 3, 0, Math.PI * 2); c.fill(); }
      if (l.dead) { c.strokeStyle = 'rgba(200,230,255,0.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 8, LAMP_Y - 6); c.lineTo(x + 2, LAMP_Y + 1); c.lineTo(x - 2, LAMP_Y + 4); c.lineTo(x + 7, LAMP_Y + 9); c.stroke(); }
      // patience ring for ringing calls
      if (call && (call.state === 'ringing' || call.state === 'held')) {
        const p = NX.clamp(call.patience / call.pmax, 0, 1);
        c.strokeStyle = p < 0.3 ? 'rgba(255,90,60,0.85)' : 'rgba(255,200,120,0.55)'; c.lineWidth = 2.5;
        c.beginPath(); c.arc(x, LAMP_Y, 17, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); c.stroke();
        if (call.story) { /* marker for story calls */ }
      }
      // highlight from scanner
      if (plateHL && (sc.mode === 'board' || sc.mode === 'route')) {
        const pulse = 0.6 + 0.4 * Math.sin(t * 8);
        c.strokeStyle = tg.hold ? `rgba(127,184,255,${pulse})` : `rgba(255,214,140,${pulse})`; c.lineWidth = 2;
        c.beginPath(); c.arc(x, JACK_Y, 16, 0, Math.PI * 2); c.stroke();
        if (tg.hold) { c.fillStyle = '#9fc8ff'; c.font = 'italic 12px ' + NX.SERIF; c.textAlign = 'center'; c.fillText('please hold', x, JACK_Y + 30); }
        else if (sc.mode === 'route') { /* nothing */ }
        else if (tg.act === 'listen') { c.fillStyle = 'rgba(200,255,180,0.8)'; c.font = 'italic 12px ' + NX.SERIF; c.textAlign = 'center'; c.fillText('hold: listen', x, JACK_Y + 30); }
        else if (tg.act === 'clear') { c.fillStyle = 'rgba(255,150,130,0.9)'; c.font = 'italic 12px ' + NX.SERIF; c.textAlign = 'center'; c.fillText('pull cord', x, JACK_Y + 30); }
      }
    }
    // falling plates (cutover)
    if (this.plateFall) for (const p of this.plateFall) {
      p.t += 1 / 60; p.vy += 600 / 60; p.y += p.vy / 60; p.rot += p.vr / 60;
      if (p.y < H + 40) { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = '#c9a24a'; gfx.rr(c, -31, -11, 62, 22, 3); c.fill(); c.fillStyle = '#5a3a10'; c.font = 'bold 10px ' + NX.SERIF; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.label, 0, 1); c.restore(); }
    }
  };
  P.cordHole = function (i) { return { x: 300 + i * 40 + (i >= 3 ? 20 : 0), y: SHELF_Y }; };
  P.drawCords = function (c) {
    for (const call of this.calls) {
      if (call.cord == null) continue;
      const hole = this.cordHole(call.cord), col = CORD_COLS[call.cord % CORD_COLS.length];
      const ends = [];
      if (call.line && call.state !== 'held') ends.push([call.line.x, hole.x - 6]);
      if (call.dest) ends.push([call.dest.x, hole.x + 6]);
      ends.forEach(([jx, hx]) => cord(c, jx, JACK_Y + 8, hx, hole.y, col));
      ends.forEach(([jx]) => plugAt(c, jx, JACK_Y));
    }
    // cord in hand while routing
    if (this.scan.mode === 'route' && this.routing && this.routing.cord != null) {
      const hole = this.cordHole(this.routing.cord);
      cord(c, this.scan.hx + 6, this.scan.hy + 14, hole.x + 6, hole.y, CORD_COLS[this.routing.cord % CORD_COLS.length]);
    }
  };
  function cord(c, x0, y0, x1, y1, col) {
    const dist = Math.hypot(x1 - x0, y1 - y0), sag = 40 + dist * 0.28, t = NX.Game.t;
    const mx = (x0 + x1) / 2 + Math.sin(t * 0.9 + x0) * 3, my = Math.max(y0, y1) + sag;
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 6;
    c.beginPath(); c.moveTo(x0 + 2, y0 + 3); c.quadraticCurveTo(mx + 2, my + 3, x1 + 2, y1 + 3); c.stroke();
    c.strokeStyle = col; c.lineWidth = 4.5;
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.stroke();
    c.strokeStyle = 'rgba(255,230,190,0.18)'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(x0 - 1, y0); c.quadraticCurveTo(mx - 1, my - 2, x1 - 1, y1); c.stroke();
  }
  function plugAt(c, x, y) {
    c.fillStyle = '#1a1410'; gfx.rr(c, x - 6, y - 2, 12, 22, 3); c.fill();
    c.fillStyle = '#d4b060'; c.fillRect(x - 5, y - 4, 10, 6);
    c.fillStyle = 'rgba(255,240,200,0.5)'; c.fillRect(x - 4, y - 4, 2, 6);
  }
  P.drawShelf = function (c) {
    // available plugs standing on the shelf
    const used = new Set(this.calls.filter(k => k.cord != null).map(k => k.cord));
    const sh = (this.shelfShake = Math.max(0, (this.shelfShake || 0) - 1 / 40));
    for (let i = 0; i < this.cordsMax; i++) {
      const h = this.cordHole(i), ox = sh ? Math.sin(NX.Game.t * 60) * 3 * sh : 0;
      [-6, 6].forEach(dx => {
        if (used.has(i) && (dx < 0 || this.calls.find(k => k.cord === i && k.dest) || (this.routing && this.routing.cord === i))) {
          c.fillStyle = '#080605'; c.beginPath(); c.ellipse(h.x + dx, h.y + 2, 5, 2.5, 0, 0, Math.PI * 2); c.fill(); return;
        }
        c.fillStyle = '#1a1410'; gfx.rr(c, h.x + dx - 5 + ox, h.y - 22, 10, 22, 3); c.fill();
        c.fillStyle = '#d4b060'; c.fillRect(h.x + dx - 2.5 + ox, h.y - 32, 5, 11);
        c.fillStyle = CORD_COLS[i % CORD_COLS.length]; c.fillRect(h.x + dx - 5 + ox, h.y - 8, 10, 3);
      });
    }
    if (this.cordsMax < 6) {
      c.fillStyle = 'rgba(240,220,180,0.55)'; c.font = 'italic 12px ' + NX.SERIF; c.textAlign = 'left';
      c.fillText(this.freeCords() + ' / ' + this.cordsMax + ' cords free', 300, SHELF_Y + 28);
    }
  };
  P.drawGauge = function (c, x, y) {
    if (!this.ch.listen) return;
    c.save();
    c.fillStyle = '#1a1410'; c.beginPath(); c.arc(x, y, 36, Math.PI, 0); c.fill();
    c.fillStyle = '#efe3c4'; c.beginPath(); c.arc(x, y, 31, Math.PI, 0); c.fill();
    const zones = [['#7ab06a', 0, 0.55], ['#e0b040', 0.55, 0.8], ['#d0402a', 0.8, 1]];
    zones.forEach(([col, a0, a1]) => { c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.arc(x, y, 25, Math.PI + a0 * Math.PI, Math.PI + a1 * Math.PI); c.stroke(); });
    const jit = this.listen ? (Math.random() - 0.5) * 0.03 : 0;
    const ang = Math.PI + NX.clamp(this.needle + jit, 0, 1) * Math.PI;
    c.strokeStyle = '#1a1410'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ang) * 28, y + Math.sin(ang) * 28); c.stroke();
    c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(x, y, 3.5, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#c9a24a'; c.font = 'bold 8px ' + NX.SERIF; c.textAlign = 'center'; c.fillText('LINE NOISE', x, y + 12);
    if (this.needle > 0.8) gfx.glow(c, x, y - 15, 50, '#ff4020', (this.needle - 0.8) * 2);
    c.restore();
  };
  P.drawRadio = function (c) {
    const x = RADIO.x, y = RADIO.y, on = this.radio && this.radio.on;
    c.save();
    c.fillStyle = '#3a2214'; gfx.rr(c, x - 78, y - 52, 156, 98, 14); c.fill();
    c.fillStyle = '#5a3420'; gfx.rr(c, x - 74, y - 48, 148, 90, 12); c.fill();
    c.fillStyle = '#2a1a10'; gfx.rr(c, x - 64, y - 38, 76, 66, 8); c.fill();
    c.strokeStyle = 'rgba(200,160,90,0.35)'; c.lineWidth = 1;
    for (let i = -34; i < 26; i += 6) { c.beginPath(); c.moveTo(x - 60, y + i); c.lineTo(x + 8, y + i); c.stroke(); }
    c.fillStyle = on ? '#ffd890' : '#6a5a40'; gfx.rr(c, x + 18, y - 36, 48, 22, 4); c.fill();
    if (on) gfx.glow(c, x + 42, y - 25, 50, '#ffb050', this.radioOn ? 0.7 : 0.35);
    c.fillStyle = '#2a1a10'; c.fillRect(x + 20 + ((NX.Game.t * 3) % 1) * 0 + 26, y - 35, 2, 20);
    c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(x + 30, y + 14, 9, 0, Math.PI * 2); c.arc(x + 56, y + 14, 9, 0, Math.PI * 2); c.fill();
    c.font = 'bold 8px ' + NX.SERIF; c.fillStyle = '#c9a24a'; c.textAlign = 'center'; c.fillText('WMRC 1340', x + 42, y - 6);
    const tg = this.curTarget();
    if (tg && tg.key === 'radio') { c.strokeStyle = `rgba(255,214,140,${0.6 + 0.4 * Math.sin(NX.Game.t * 8)})`; c.lineWidth = 2; gfx.rr(c, x - 82, y - 56, 164, 106, 16); c.stroke(); c.fillStyle = 'rgba(255,220,170,0.9)'; c.font = 'italic 12px ' + NX.SERIF; c.fillText('hold: listen', x, y - 64); }
    if (this.radioOn) { for (let i = 0; i < 3; i++) gfx.glow(c, x - 30, y - 5, 30 + i * 18, '#ffcf87', 0.08); }
    c.restore();
  };
  P.drawTickets = function (c) {
    for (const tk of this.tickets) {
      if (tk.gone) continue;
      c.save(); c.globalAlpha = tk.done ? NX.clamp(2.2 - (tk.after || 0), 0, 1) : 1; c.translate(tk.x, tk.y); c.rotate(-0.05);
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(-58, -30, 120, 64);
      c.fillStyle = '#e8dcc0'; c.fillRect(-62, -34, 120, 64);
      c.fillStyle = '#7a3020'; c.font = 'bold 9px ' + NX.TYPE; c.textAlign = 'left'; c.fillText('TOLL TICKET', -56, -22);
      c.fillStyle = '#2a2420'; c.font = '10px ' + NX.TYPE;
      c.fillText(tk.line1 || '', -56, -8); c.fillText(tk.line2 || '', -56, 6); c.fillText(tk.amount || '', -56, 20);
      if (tk.stamped) { c.save(); c.rotate(-0.25); c.strokeStyle = 'rgba(180,30,20,0.85)'; c.lineWidth = 2; c.strokeRect(-6, -14, 62, 22); c.fillStyle = 'rgba(180,30,20,0.85)'; c.font = 'bold 12px ' + NX.TYPE; c.fillText('CHARGED', -2, 2); c.restore(); }
      else if (tk.done) { c.fillStyle = 'rgba(40,90,40,0.75)'; c.font = 'italic 11px ' + NX.SERIF; c.fillText('no charge', 4, 20); }
      c.restore();
      const tg = this.curTarget();
      if (tg && tg.key === 'T' + tk.id) { c.strokeStyle = `rgba(255,214,140,${0.6 + 0.4 * Math.sin(NX.Game.t * 8)})`; c.lineWidth = 2; c.strokeRect(tk.x - 66, tk.y - 38, 128, 72); c.fillStyle = 'rgba(255,220,170,0.9)'; c.font = 'italic 12px ' + NX.SERIF; c.textAlign = 'center'; c.fillText('tap: stamp & charge', tk.x, tk.y - 44); }
    }
  };
  P.drawVisitor = function (c) {
    const v = this.visitor, a = Math.min(1, v.t * 1.5);
    // the stairwell door swings open behind the board: warm hall light frames whoever came up
    const dx = 1075, dw = 190;
    c.save(); c.globalAlpha = a;
    c.fillStyle = '#0d0a08'; c.fillRect(dx - 12, 130, dw + 24, 600);
    const g = c.createLinearGradient(dx, 0, dx + dw, 0); g.addColorStop(0, '#2a1e14'); g.addColorStop(1, '#5a3e24');
    c.fillStyle = g; c.fillRect(dx, 142, dw, 590);
    c.strokeStyle = 'rgba(20,12,8,0.7)'; c.lineWidth = 7; c.beginPath(); c.moveTo(dx + 10, 640); c.lineTo(dx + dw, 400); c.stroke();
    c.fillStyle = 'rgba(20,12,8,0.7)'; for (let i = 0; i < 6; i++) c.fillRect(dx + 20 + i * 30, 620 - i * 40, 5, 60);
    c.restore();
    gfx.glow(c, dx + dw * 0.7, 300, 280, '#ffcf87', 0.28 * a);
    gfx.figure(c, Object.assign({ pose: 'stand' }, NX.look(v.who), { x: v.x + 10, y: 770, s: 2.9, alpha: a, facing: v.facing || -1, lean: (v.lean || 0) * 0.3, light: [1, -0.35], armF: [-0.25, -0.15], armB: [0.2, 0.1] }));
  };
  P.drawHazel = function (c) {
    const sc = this.scan, t = NX.Game.t;
    const hx = sc.hx, hy = sc.hy;
    const bx = 300 + (hx - 640) * 0.06, by = 720;
    // body/back
    c.save();
    const lean = (hx - 600) * 0.0004;
    c.translate(bx, by); c.rotate(lean);
    // shoulders (cardigan)
    const gcol = c.createLinearGradient(0, -120, 0, 40);
    gcol.addColorStop(0, '#2c3550'); gcol.addColorStop(1, '#141826');
    c.fillStyle = gcol;
    c.beginPath(); c.moveTo(-150, 40); c.quadraticCurveTo(-140, -70, -40, -88); c.lineTo(40, -88); c.quadraticCurveTo(140, -70, 150, 40); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,200,140,0.25)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-140, -20); c.quadraticCurveTo(-130, -72, -40, -88); c.lineTo(40, -88); c.quadraticCurveTo(130, -72, 140, -20); c.stroke();
    // neck
    c.fillStyle = '#b08a6c'; c.fillRect(-16, -112, 32, 30);
    // head
    const tilt = (hx - 600) * 0.0006 + Math.sin(t * 0.7) * 0.01;
    c.translate(0, -150); c.rotate(tilt);
    c.fillStyle = '#4a2a1a';
    c.beginPath(); c.ellipse(0, 0, 50, 56, 0, 0, Math.PI * 2); c.fill();
    // hair rolls / bun
    c.fillStyle = '#5a3420'; c.beginPath(); c.ellipse(0, 26, 34, 20, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 2;
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(i * 9, 26, 4, 15, 0, 0, Math.PI * 2); c.stroke(); }
    c.strokeStyle = 'rgba(255,190,130,0.35)'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, 49, 55, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
    // headset band + earpiece
    c.strokeStyle = '#111'; c.lineWidth = 5; c.beginPath(); c.ellipse(0, 4, 54, 60, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
    c.fillStyle = '#151515'; c.beginPath(); c.ellipse(52, 8, 11, 17, 0.1, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(52, 8, 4, 0, Math.PI * 2); c.fill();
    if (this.listen || this.radioOn || this.talkListening) gfx.glow(c, 52, 8, 30, '#b8ff9a', 0.4 + 0.2 * Math.sin(t * 9));
    c.restore();
    // arm: shoulder -> hand, tapered with foreshortening
    const sx = bx + 120, sy = 690;
    const ex = (sx + hx) / 2 + 60, ey = Math.max(sy, hy) - 10 + (hy < 500 ? 40 : 0);
    const N = 18, left = [], right = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, iu = 1 - u;
      const px = iu * iu * sx + 2 * iu * u * ex + u * u * hx, py = iu * iu * sy + 2 * iu * u * ey + u * u * hy;
      const dx = 2 * iu * (ex - sx) + 2 * u * (hx - ex), dy = 2 * iu * (ey - sy) + 2 * u * (hy - ey), len = Math.hypot(dx, dy) || 1;
      const wdt = NX.lerp(34, 9, Math.pow(u, 0.8));
      left.push([px - dy / len * wdt, py + dx / len * wdt]); right.push([px + dy / len * wdt, py - dx / len * wdt]);
    }
    const ag = c.createLinearGradient(sx, sy, hx, hy); ag.addColorStop(0, '#1c2236'); ag.addColorStop(1, '#2e3a5a');
    c.fillStyle = ag; c.beginPath(); c.moveTo(left[0][0], left[0][1]);
    for (let i = 1; i <= N; i++) c.lineTo(left[i][0], left[i][1]);
    for (let i = N; i >= 0; i--) c.lineTo(right[i][0], right[i][1]);
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,200,140,0.18)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(left[0][0], left[0][1]); for (let i = 1; i <= N; i++) c.lineTo(left[i][0], left[i][1]); c.stroke();
    // cuff + hand + plug
    const ang = Math.atan2(hy - ey, hx - ex);
    c.save(); c.translate(hx, hy); c.rotate(ang + Math.PI / 2);
    const press = NX.Input.down ? 1 : 0;
    c.translate(0, press * -4);
    c.fillStyle = '#e8e0d0'; gfx.rr(c, -10, 4, 20, 8, 3); c.fill();
    c.fillStyle = '#d6ae8e'; c.beginPath(); c.ellipse(0, -2, 10, 12, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#c49a7a'; c.beginPath(); c.ellipse(-8, -6, 4, 7, -0.5, 0, Math.PI * 2); c.fill();
    if (this.scan.mode !== 'talk') {
      c.fillStyle = '#1a1410'; gfx.rr(c, -4, -24, 8, 16, 2); c.fill();
      c.fillStyle = '#d4b060'; c.fillRect(-2.5, -34, 5, 11);
      c.fillStyle = 'rgba(255,240,200,0.7)'; c.fillRect(-2, -34, 1.5, 11);
    } else {
      c.fillStyle = '#d6ae8e'; gfx.rr(c, -3, -24, 6, 16, 3); c.fill();
    }
    c.restore();
    gfx.glow(c, hx, hy, 40, '#ffd9a0', 0.12 + press * 0.2);
  };
  P.drawHint = function (c) {
    const h = this.floatHint; if (!h) return;
    const a = Math.min(1, h.t * 3, (h.dur - h.t) * 2);
    c.save(); c.globalAlpha = a;
    c.font = 'italic 17px ' + NX.SERIF; c.textAlign = 'center'; c.textBaseline = 'middle';
    const w = c.measureText(h.text).width + 40, x = 646, y = 128;
    c.fillStyle = 'rgba(20,14,10,0.85)'; gfx.rr(c, x - w / 2, y - 17, w, 34, 17); c.fill();
    c.strokeStyle = 'rgba(255,190,110,0.6)'; c.lineWidth = 1; gfx.rr(c, x - w / 2, y - 17, w, 34, 17); c.stroke();
    c.fillStyle = '#ffe2b0'; c.fillText(h.text, x, y + 1);
    c.restore();
  };

  // ---------- report (end of shift) ----------
  P.updateReport = function (dt) {
    this.repT = (this.repT || 0) + dt;
    if (NX.Input.down && this.repT > 1.2) { this.reportHold = (this.reportHold || 0) + dt; if (this.reportHold > 0.7 && !this.leaving) { this.leaving = true; A.select(); NX.next(this.n, 'report'); } }
    else this.reportHold = 0;
  };
  P.drawReport = function (c) {
    const k = this.phase === 'end' ? 0 : NX.ease.outCubic(Math.min(1, (this.repT || 0) * 1.4));
    c.fillStyle = `rgba(6,4,3,${0.35 + 0.4 * k})`; c.fillRect(0, 0, W, H);
    if (this.phase === 'end') {
      c.fillStyle = 'rgba(240,225,190,0.9)'; c.font = 'italic 30px ' + NX.SERIF; c.textAlign = 'center';
      c.fillText(NX.fmtClock(this.clock) + ' — the day girl\'s footsteps on the stairs.', W / 2, H / 2);
      return;
    }
    const y0 = H + 40 - k * (H - 40);
    c.save(); c.translate(W / 2, y0); c.rotate(-0.015);
    c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(-306, 14, 620, 600);
    c.fillStyle = '#efe5cc'; c.fillRect(-310, 0, 620, 600);
    c.fillStyle = 'rgba(140,40,30,0.8)'; c.font = 'bold 15px ' + NX.TYPE; c.textAlign = 'center';
    c.fillText('TRI-COUNTY TELEPHONE CO. — HOLLINS GAP EXCHANGE', 0, 38);
    c.fillStyle = '#2a2420'; c.font = '14px ' + NX.TYPE;
    c.fillText('NIGHT OPERATOR\'S SHIFT REPORT · ' + this.ch.date.toUpperCase(), 0, 62);
    c.strokeStyle = 'rgba(40,30,20,0.4)'; c.beginPath(); c.moveTo(-280, 76); c.lineTo(280, 76); c.stroke();
    const R = this.report, rows = [['Calls connected', R.connected], ['Calls abandoned', R.missed], ['Wrong connections', R.wrong]];
    if (this.ch.listen) rows.push(['Lines overheard', R.heard + (R.caught ? '  (noticed: ' + R.caught + ')' : '')]);
    if (this.n === 5) rows.push(['Toll tickets charged', R.stamped + ' · waived ' + R.waived]);
    c.textAlign = 'left'; c.font = '16px ' + NX.TYPE;
    rows.forEach(([a, b], i) => { c.fillText(a, -270, 108 + i * 28); c.textAlign = 'right'; c.fillText(String(b), 270, 108 + i * 28); c.textAlign = 'left'; });
    const y = 120 + rows.length * 28;
    c.strokeStyle = 'rgba(40,30,20,0.3)'; c.beginPath(); c.moveTo(-280, y); c.lineTo(280, y); c.stroke();
    const note = this.ch.note ? this.ch.note(NX.S, R) : '';
    c.fillStyle = '#3a2a6a'; c.font = 'italic 19px ' + NX.SERIF;
    const nl = gfx.textBlock(c, note, -270, y + 34, 540, 26);
    const journal = this.ch.journal ? this.ch.journal(NX.S, R) : '';
    if (journal) { c.fillStyle = '#5a2a1a'; c.font = 'italic 17px ' + NX.SERIF; gfx.textBlock(c, journal, -270, Math.max(y + 190, y + 34 + nl * 26 + 22), 540, 24); }
    c.restore();
    const hk = NX.clamp((this.reportHold || 0) / 0.7, 0, 1);
    c.fillStyle = 'rgba(240,225,190,0.75)'; c.font = 'italic 16px ' + NX.SERIF; c.textAlign = 'center';
    c.fillText('hold Space to walk home', W / 2, H - 22);
    if (hk > 0) { c.strokeStyle = '#ffcf87'; c.lineWidth = 3; c.beginPath(); c.arc(W / 2 + 120, H - 27, 10, -Math.PI / 2, -Math.PI / 2 + hk * Math.PI * 2); c.stroke(); }
  };

  // ---------- static room painter ----------
  function paintRoom(sh) {
    const cv = gfx.mk(W, H), c = cv.getContext('2d'), ch = sh.ch;
    // wallpaper
    const wg = c.createLinearGradient(0, 0, 0, H); wg.addColorStop(0, '#1c1d16'); wg.addColorStop(1, '#2a281d');
    c.fillStyle = wg; c.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 36) {
      c.fillStyle = 'rgba(255,240,200,0.025)'; c.fillRect(x, 0, 14, H);
      for (let y = 20; y < H; y += 60) { c.fillStyle = 'rgba(255,230,180,0.03)'; c.beginPath(); c.ellipse(x + 25, y + (x % 72 ? 30 : 0), 6, 10, 0, 0, Math.PI * 2); c.fill(); }
    }
    // picture rail + wainscot
    c.fillStyle = '#2a1a10'; c.fillRect(0, 44, W, 8);
    c.drawImage(gfx.wood(W, 150, '#2c1a0f', 11), 0, 440);
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(0, 440, W, 4);
    // window frame (outside is drawn live; punch a hole)
    const wx = 26, wy = 58, ww = 204, wh = 318;
    c.fillStyle = '#1a1009'; c.fillRect(wx - 14, wy - 14, ww + 28, wh + 28);
    c.drawImage(gfx.wood(ww + 20, wh + 20, '#3a2414', 5, true), wx - 10, wy - 10);
    c.clearRect(wx, wy, ww, wh);
    c.fillStyle = '#2a1a0e'; c.fillRect(wx + ww / 2 - 4, wy, 8, wh); c.fillRect(wx, wy + wh * 0.45 - 4, ww, 8);
    c.fillStyle = 'rgba(255,220,170,0.08)'; c.fillRect(wx + ww / 2 - 4, wy, 2, wh);
    c.fillStyle = '#24160c'; c.fillRect(wx - 22, wy + wh + 10, ww + 44, 14); // sill
    // curtains
    [[wx - 30, 1], [wx + ww + 30, -1]].forEach(([x, d]) => {
      const g = c.createLinearGradient(x, 0, x + d * 44, 0); g.addColorStop(0, '#3a1814'); g.addColorStop(1, '#5a2620');
      c.fillStyle = g; c.beginPath(); c.moveTo(x, wy - 22);
      c.quadraticCurveTo(x + d * 50, wy + wh * 0.4, x + d * 20, wy + wh + 30); c.lineTo(x - d * 4, wy + wh + 30); c.lineTo(x - d * 4, wy - 22); c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 2; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x + d * i * 9, wy - 20); c.quadraticCurveTo(x + d * (i * 9 + 30), wy + wh * 0.4, x + d * i * 5, wy + wh + 28); c.stroke(); }
    });
    // right wall: calendar
    c.save(); c.translate(1165, 270); c.rotate(0.02);
    c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(-62, -52, 130, 140);
    c.fillStyle = '#e9dfc6'; c.fillRect(-66, -56, 130, 140);
    c.fillStyle = '#8a2a1a'; c.fillRect(-66, -56, 130, 26);
    c.fillStyle = '#f6ead0'; c.font = 'bold 13px ' + NX.SERIF; c.textAlign = 'center'; c.fillText(ch.month || 'DECEMBER 1958', -1, -38);
    c.fillStyle = '#3a3028'; c.font = '9px ' + NX.SERIF;
    for (let i = 0; i < 35; i++) { const d = i - (ch.monthStart || 0) + 1; if (d < 1 || d > (ch.monthDays || 31)) continue; const cx = -54 + (i % 7) * 18, cy = -14 + Math.floor(i / 7) * 18; c.fillText(String(d), cx + 4, cy); if (d === ch.day) { c.strokeStyle = '#b02a1a'; c.lineWidth = 1.5; c.beginPath(); c.arc(cx + 4, cy - 3, 7, 0, Math.PI * 2); c.stroke(); } }
    c.restore();
    // coat hook with red scarf (Dell's)
    c.fillStyle = '#c9a24a'; c.fillRect(1206, 360, 10, 6);
    c.fillStyle = '#1e2638'; c.beginPath(); c.moveTo(1211, 366); c.quadraticCurveTo(1170, 420, 1182, 520); c.lineTo(1250, 520); c.quadraticCurveTo(1256, 420, 1211, 366); c.fill();
    c.fillStyle = '#8a2420'; c.beginPath(); c.moveTo(1205, 372); c.quadraticCurveTo(1196, 420, 1204, 470); c.lineTo(1216, 470); c.quadraticCurveTo(1212, 420, 1218, 372); c.fill();
    // clock face backing
    c.fillStyle = '#2a1a0e'; c.beginPath(); c.arc(1165, 122, 70, 0, Math.PI * 2); c.fill();
    c.drawImage(gfx.wood(140, 140, '#4a2c16', 9), 1095, 52, 140, 140);
    c.globalCompositeOperation = 'destination-in'; c.globalCompositeOperation = 'source-over';
    // board cabinet
    const bx0 = 248, bx1 = 1044, by0 = 112, by1 = 500;
    c.fillStyle = '#120a05'; c.fillRect(bx0 - 6, by0 - 6, bx1 - bx0 + 12, by1 - by0 + 12);
    c.drawImage(gfx.wood(bx1 - bx0, by1 - by0, '#3b2416', 21, true), bx0, by0);
    // crest
    c.fillStyle = '#2e1b0f'; c.beginPath(); c.moveTo(bx0 + 80, by0); c.quadraticCurveTo(646, by0 - 30, bx1 - 80, by0); c.fill();
    // brass header
    c.fillStyle = '#7a5a22'; gfx.rr(c, 430, by0 + 6, 432, 26, 4); c.fill();
    const hg = c.createLinearGradient(0, by0 + 8, 0, by0 + 30); hg.addColorStop(0, '#f1d58a'); hg.addColorStop(1, '#a8802e');
    c.fillStyle = hg; gfx.rr(c, 433, by0 + 9, 426, 20, 3); c.fill();
    c.fillStyle = '#3a2508'; c.font = 'bold 12px ' + NX.SERIF; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('HOLLINS GAP EXCHANGE  ·  TRI-COUNTY TELEPHONE CO.', 646, by0 + 20);
    // inner panel
    const pg = c.createLinearGradient(0, 150, 0, 470); pg.addColorStop(0, '#1d1611'); pg.addColorStop(1, '#0e0a07');
    c.fillStyle = pg; c.fillRect(BX0, 150, BX1 - BX0, 320);
    c.strokeStyle = 'rgba(255,220,170,0.07)'; c.lineWidth = 2; c.strokeRect(BX0 + 1, 151, BX1 - BX0 - 2, 318);
    // decorative multiple jacks
    for (let row = 0; row < 5; row++) {
      const y = 172 + row * 27;
      c.fillStyle = '#d8ccb0'; c.fillRect(BX0 + 14, y - 15, BX1 - BX0 - 28, 6);
      c.fillStyle = '#5a5040'; c.font = '5px ' + NX.SERIF;
      for (let i = 0; i < 29; i++) {
        const x = BX0 + 26 + i * 25.5;
        c.fillText(String(row * 29 + i + 10), x, y - 12);
        c.fillStyle = '#7a6030'; c.beginPath(); c.arc(x, y, 4.6, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#060403'; c.beginPath(); c.arc(x, y, 2.6, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#5a5040';
      }
    }
    // active strip
    c.fillStyle = 'rgba(80,50,25,0.55)'; c.fillRect(BX0 + 6, 312, BX1 - BX0 - 12, 128);
    c.strokeStyle = 'rgba(201,162,74,0.35)'; c.lineWidth = 1; c.strokeRect(BX0 + 6, 312, BX1 - BX0 - 12, 128);
    c.fillStyle = 'rgba(232,211,168,0.35)'; c.font = 'italic 10px ' + NX.SERIF; c.textAlign = 'left'; c.fillText('subscriber lines', BX0 + 12, 436);
    // brass rail
    const rg = c.createLinearGradient(0, 446, 0, 456); rg.addColorStop(0, '#f1d58a'); rg.addColorStop(1, '#7a5a22');
    c.fillStyle = rg; c.fillRect(BX0, 446, BX1 - BX0, 8);
    // keyshelf (slanted)
    c.fillStyle = '#1a0f08'; c.beginPath(); c.moveTo(bx0 - 6, by1); c.lineTo(bx1 + 6, by1); c.lineTo(bx1 + 30, DESK_Y); c.lineTo(bx0 - 30, DESK_Y); c.fill();
    c.save(); c.beginPath(); c.moveTo(bx0, by1 + 2); c.lineTo(bx1, by1 + 2); c.lineTo(bx1 + 24, DESK_Y - 4); c.lineTo(bx0 - 24, DESK_Y - 4); c.clip();
    c.drawImage(gfx.wood(bx1 - bx0 + 60, 80, '#4a2c18', 33), bx0 - 30, by1);
    c.restore();
    // keys row
    for (let i = 0; i < 12; i++) { const x = 560 + i * 36; c.fillStyle = '#0c0805'; c.fillRect(x - 5, 552, 10, 14); c.fillStyle = i % 2 ? '#2a2a2a' : '#7a2020'; gfx.rr(c, x - 4, 543, 8, 14, 3); c.fill(); }
    // desk
    c.drawImage(gfx.wood(W, H - DESK_Y, '#2a180c', 44), 0, DESK_Y);
    const dg = c.createLinearGradient(0, DESK_Y, 0, H); dg.addColorStop(0, 'rgba(0,0,0,0)'); dg.addColorStop(1, 'rgba(0,0,0,0.5)');
    c.fillStyle = dg; c.fillRect(0, DESK_Y, W, H - DESK_Y);
    c.fillStyle = 'rgba(255,220,170,0.1)'; c.fillRect(0, DESK_Y, W, 2);
    // notebook (journal)
    c.save(); c.translate(70, 650); c.rotate(-0.08);
    c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(-56, -36, 130, 86);
    c.fillStyle = '#2a3a2a'; c.fillRect(-62, -42, 128, 84);
    c.fillStyle = '#e8dcc0'; c.fillRect(-58, -40, 122, 78);
    c.strokeStyle = 'rgba(60,80,120,0.3)'; for (let y = -30; y < 36; y += 8) { c.beginPath(); c.moveTo(-54, y); c.lineTo(60, y); c.stroke(); }
    c.strokeStyle = 'rgba(40,30,60,0.6)'; c.lineWidth = 1;
    for (let y = -28; y < 30; y += 8) { c.beginPath(); c.moveTo(-50, y); for (let x = -50; x < 50 - (y * 7) % 30; x += 5) c.lineTo(x, y - 2 + Math.sin(x * 0.7 + y) * 1.5); c.stroke(); }
    c.fillStyle = '#3a2a1a'; c.fillRect(2, -42, 3, 84);
    c.restore();
    // mug
    c.fillStyle = '#d8d0c0'; gfx.rr(c, 200, 618, 30, 34, 4); c.fill();
    c.strokeStyle = '#d8d0c0'; c.lineWidth = 4; c.beginPath(); c.arc(232, 634, 8, -Math.PI / 2, Math.PI / 2); c.stroke();
    c.fillStyle = '#2a1408'; c.beginPath(); c.ellipse(215, 619, 14, 4, 0, 0, Math.PI * 2); c.fill();
    // desk lamp
    c.fillStyle = '#1a2a1a'; c.beginPath(); c.moveTo(70, 470); c.quadraticCurveTo(128, 438, 186, 470); c.lineTo(190, 478); c.lineTo(66, 478); c.fill();
    c.fillStyle = '#2f5a3a'; c.beginPath(); c.moveTo(74, 468); c.quadraticCurveTo(128, 444, 182, 468); c.fill();
    c.fillStyle = '#c9a24a'; c.fillRect(124, 478, 7, 100); c.fillRect(98, 572, 60, 8);
    return cv;
  }
  function drawFrost(c, x, y, w, h) {
    const k = 'frost' + w + h;
    if (!drawFrost[k]) {
      const cv = gfx.mk(w, h), q = cv.getContext('2d'), r = NX.rng(5);
      [[0, 0], [w, 0], [0, h], [w, h]].forEach(([cx, cy]) => {
        const g = q.createRadialGradient(cx, cy, 0, cx, cy, w * 0.5); g.addColorStop(0, 'rgba(230,240,255,0.5)'); g.addColorStop(1, 'rgba(230,240,255,0)');
        q.fillStyle = g; q.fillRect(0, 0, w, h);
        q.strokeStyle = 'rgba(240,248,255,0.35)'; q.lineWidth = 0.7;
        for (let i = 0; i < 40; i++) {
          let px = cx, py = cy, a = Math.atan2(h / 2 - cy, w / 2 - cx) + (r() - 0.5) * 1.6;
          q.beginPath(); q.moveTo(px, py);
          for (let s = 0; s < 6; s++) { px += Math.cos(a) * (6 + r() * 10); py += Math.sin(a) * (6 + r() * 10); a += (r() - 0.5) * 0.9; q.lineTo(px, py); }
          q.stroke();
        }
      });
      drawFrost[k] = cv;
    }
    c.drawImage(drawFrost[k], x, y);
  }
  function drawClock(c, x, y, r, min) {
    c.save();
    c.fillStyle = '#efe6cf'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#c9a24a'; c.lineWidth = 4; c.stroke();
    c.fillStyle = '#2a2420';
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.save(); c.translate(x + Math.sin(a) * (r - 9), y - Math.cos(a) * (r - 9)); c.rotate(a); c.fillRect(-1.5, -4, 3, i % 3 ? 6 : 10); c.restore(); }
    c.font = '9px ' + NX.SERIF; c.textAlign = 'center'; c.fillText('TRI-COUNTY', x, y + 24);
    const hrs = (min / 60) % 12, mins = min % 60;
    const ha = hrs / 12 * Math.PI * 2, ma = mins / 60 * Math.PI * 2;
    c.strokeStyle = '#1a1410'; c.lineCap = 'round';
    c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(ha) * r * 0.5, y - Math.cos(ha) * r * 0.5); c.stroke();
    c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(ma) * r * 0.78, y - Math.cos(ma) * r * 0.78); c.stroke();
    c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(x, y, 4, 0, Math.PI * 2); c.fill();
    const gl = c.createLinearGradient(x - r, y - r, x + r, y + r); gl.addColorStop(0, 'rgba(255,255,255,0.18)'); gl.addColorStop(0.5, 'rgba(255,255,255,0)');
    c.fillStyle = gl; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    c.restore();
  }
})(window);
