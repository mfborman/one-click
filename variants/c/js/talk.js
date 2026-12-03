// Conversation engine: typed lines, fanned cue cards swept by the scanner, HOLD = listen (subtext),
// a burning fuse = silence. Used on the board (calls) and in vignettes.
(function (G) {
  const NX = G.NX, W = NX.W, H = NX.H, gfx = NX.gfx;
  const NAMES = {
    dell: 'DELL', hazel: 'HAZEL', pruitt: 'MR. PRUITT', doc: 'DOC ABERNATHY', rosie: 'ROSIE', odell: 'MRS. ODELL',
    opal: 'OPAL · CALDER TOLL', frank: 'FRANK', ruth: 'RUTH HALE', sam: 'SAM PIKE', amos: 'AMOS HALE', greer: 'MRS. GREER',
    benny: 'BENNY SHAW · WMRC', sheriff: 'SHERIFF DUNMORE', voss: 'MR. VOSS', anna: 'ANNA LINDQVIST', man: 'CALLER', woman: 'CALLER',
    kid: 'CALLER', radio: 'WMRC', thought: '', depot: 'STATION MASTER', ezra: 'EZRA (MILL)', nurse: 'NURSE WHITLOCK', wclr: 'WCLR · CALDER CITY',
  };
  const COLORS = {
    dell: '#ff9a7a', hazel: '#f4dca8', pruitt: '#c9b38a', doc: '#a9c1d6', rosie: '#f0b36a', odell: '#d8c7e6', opal: '#9fd6c9',
    frank: '#b7a6d9', ruth: '#e7a9c4', sam: '#9fc98a', amos: '#d98a6a', greer: '#d4d48a', benny: '#e0c070', sheriff: '#b0b8c0',
    voss: '#c0c8d0', anna: '#e8c8a0', man: '#c8c0b0', woman: '#d8c8b8', kid: '#f0d0a0', radio: '#e0c070', depot: '#c0b8a0', ezra: '#b8a888', nurse: '#e0d0e8',
  };
  NX.NAMES = NAMES; NX.COLORS = COLORS;
  NX.voiceOf = who => ({ ezra: 'man', depot: 'man', nurse: 'woman', wclr: 'radio' }[who] || who);

  // normalise a node's say into [[who,text],...]
  function lines(node) {
    let s = node.say; if (!s) return [];
    if (typeof s === 'function') s = s(NX.S);
    if (!Array.isArray(s)) s = [s];
    return s.map(x => typeof x === 'function' ? x(NX.S) : x).filter(x => x != null && x !== '').map(x => Array.isArray(x) ? x : [node.who || 'thought', x]);
  }
  NX.parseLines = lines;

  const T = NX.Talk = function (def, host) {
    this.def = def; this.host = host; this.heard = {}; this.done = false; this.t = 0;
    this.cardA = 0; this.result = null;
    this.goto(def.start);
  };
  T.prototype = {
    goto(id) {
      const n = this.def.nodes[id];
      if (!n) { console.warn('talk: missing node', id); this.finish('missing'); return; }
      this.id = id; this.node = n;
      if (n.fx) NX.applyFx(NX.S, typeof n.fx === 'function' ? n.fx(NX.S) : n.fx);
      if (n.fn) n.fn(NX.S, this.host, this);
      if (n.go) { const nx = n.go(NX.S, this); if (nx) { this.goto(nx); return; } }
      this.lines = lines(n); this.li = 0; this.chars = 0; this.lineHold = 0;
      this.phase = 'say'; this.cards = null; this.listenK = 0; this.listenChars = 0;
      if (n.lag && this.lines.length) { this.phase = 'lag'; this.lagT = n.lag * (NX.DEBUG ? 0.3 : 1); NX.Audio.setStatic(0.5); this.host.show('thought', '· · ·  the line hisses across two hundred miles  · · ·'); return; }
      if (!this.lines.length) this.afterSay();
      else this.host.show(this.lines[0][0], this.lines[0][1]);
    },
    afterSay() {
      const n = this.node;
      if (n.opts && n.opts.length) {
        const S = NX.S;
        let cards = n.opts.filter(o => !o.if || o.if(S, this)).map(o => Object.assign({}, o, { t: typeof o.t === 'function' ? o.t(S) : o.t }));
        if (this.host.canHold && this.host.canHold() && n.hold !== false && this.def.hold !== false)
          cards.push({ t: '[Hold the line — the board]', hold: true });
        if (NX.settings.patient && n.silence) cards.push({ t: '[Say nothing]', silent: true });
        this.cards = cards; this.ci = 0; this.scanT = 0; this.phase = 'choose';
        this.fuseMax = this.fuse = (n.wait || 11) * NX.timeMul() * (NX.settings.patient && n.silence ? 3 : 1);
        this.cardA = 0;
        if (n.listen && !this.heard[this.id]) this.host.hint && this.host.hint('listen');
        NX.Audio.card();
      } else if (n.next) this.goto(n.next);
      else this.finish(n.end || true);
    },
    finish(res) { this.done = true; this.phase = 'done'; this.result = res; this.host.onEnd && this.host.onEnd(res, this); },
    choose(card) {
      NX.Audio.say();
      if (card.hold) { this.host.onHold && this.host.onHold(); return; }
      if (card.silent) { this.silence(); return; }
      const fx = typeof card.fx === 'function' ? card.fx(NX.S) : card.fx;
      if (fx) NX.applyFx(NX.S, fx);
      if (card.fn) card.fn(NX.S, this.host, this);
      this.lastChoice = card;
      const said = card.say === undefined ? (card.t.charAt(0) === '[' ? null : card.t) : card.say;
      const nx = card.next || this.node.next;
      this.phase = 'said'; this.cards = null;
      if (said) { this.lines = [['hazel', said]]; this.li = 0; this.chars = 0; this.lineHold = 0; this.phase = 'say'; this.pendingNext = nx || '__end'; this.host.show('hazel', said); }
      else this.advanceTo(nx);
    },
    advanceTo(nx) { if (!nx || nx === '__end') this.finish(this.node.end || true); else this.goto(nx); },
    silence() {
      const s = this.node.silence || {};
      if (s.fx) NX.applyFx(NX.S, s.fx);
      NX.S.flags['silent_' + this.id] = true;
      this.lastChoice = { silent: true };
      this.cards = null;
      this.lines = [['hazel', '…']]; this.li = 0; this.chars = 0; this.lineHold = 0; this.phase = 'say';
      this.pendingNext = s.next || this.node.next || '__end';
      this.host.show('hazel', '…');
    },
    canListen() { return this.phase === 'choose' && this.node.listen && !this.heard[this.id]; },
    listenTick(dt) {
      // reveal the subtext while held
      const L = this.node.listen; if (!L) return;
      const arr = Array.isArray(L) ? L : [L];
      const cur = arr[this.listenK]; if (!cur) return;
      this.listenChars += NX.textCps() * 0.8 * dt;
      const text = typeof cur === 'string' ? cur : cur[1];
      const who = typeof cur === 'string' ? (this.node.who || 'dell') : cur[0];
      this.host.show(who, text, Math.floor(this.listenChars), true);
      if (Math.floor(this.listenChars) % 3 === 0) this.host.blip && this.host.blip(who);
      if (this.listenChars >= text.length + 18) {
        this.listenK++; this.listenChars = 0;
        if (this.listenK >= arr.length) {
          this.heard[this.id] = true;
          NX.applyFx(NX.S, this.node.listenFx || { bond: 1 });
          NX.S.flags['heard_' + (this.def.name || '') + '_' + this.id] = true;
          NX.Audio.chime(true);
          // re-filter cards: some options appear only after listening
          const S = NX.S;
          const base = this.node.opts.filter(o => !o.if || o.if(S, this)).map(o => Object.assign({}, o, { t: typeof o.t === 'function' ? o.t(S) : o.t }));
          const extra = (this.cards || []).filter(c => c.hold || c.silent);
          this.cards = base.concat(extra); this.ci = Math.min(this.ci, this.cards.length - 1);
          this.fuse = Math.max(this.fuse, this.fuseMax * 0.6);
        }
      }
    },
    tapDuringSay() {
      const [, txt] = this.lines[this.li];
      if (this.chars < txt.length) this.chars = txt.length;
      else this.nextLine();
    },
    nextLine() {
      this.li++; this.chars = 0; this.lineHold = 0;
      if (this.li < this.lines.length) { this.host.show(this.lines[this.li][0], this.lines[this.li][1]); return; }
      if (this.pendingNext) { const nx = this.pendingNext; this.pendingNext = null; this.advanceTo(nx); return; }
      this.afterSay();
    },
    update(dt, listening, frozen) {
      this.t += dt;
      if (this.phase === 'lag') { this.lagT -= dt; if (this.lagT <= 0) { NX.Audio.setStatic(0); this.phase = 'say'; this.host.show(this.lines[0][0], this.lines[0][1], 0); } return; }
      if (this.phase === 'say') {
        const [who, txt] = this.lines[this.li];
        const before = Math.floor(this.chars);
        this.chars = Math.min(txt.length, this.chars + NX.textCps() * dt);
        if (Math.floor(this.chars) !== before && Math.floor(this.chars) % 3 === 1 && who !== 'thought') this.host.blip && this.host.blip(who);
        this.host.show(who, txt, Math.floor(this.chars));
        if (this.chars >= txt.length) {
          this.lineHold += dt;
          const need = (who === 'hazel' ? 0.45 : 0.9) + txt.length / 60;
          if (this.lineHold >= need / (NX.DEBUG ? 3 : 1)) this.nextLine();
        }
      } else if (this.phase === 'choose') {
        this.cardA = Math.min(1, this.cardA + dt * 3);
        if (listening && this.canListen()) { this.listenTick(dt); return; }
        if (listening) return;
        this.scanT += dt;
        const dwell = 1.3 * NX.scanMul();
        if (this.scanT >= dwell) { this.scanT = 0; this.ci = (this.ci + 1) % this.cards.length; NX.Audio.cardTick(this.ci); }
        if (!frozen && this.node.silence !== false) {
          this.fuse -= dt;
          if (this.fuse <= 0) this.silence();
        }
      }
    },
    onTap() {
      if (this.phase === 'say') { this.tapDuringSay(); return; }
      if (this.phase === 'choose' && this.cards && this.cards.length) this.choose(this.cards[this.ci]);
    },
    // geometry for cards
    cardRects(cx, cy) {
      const n = this.cards ? this.cards.length : 0, out = [];
      const spread = Math.min(205, 760 / Math.max(1, n));
      for (let i = 0; i < n; i++) {
        const k = n === 1 ? 0 : i / (n - 1) - 0.5;
        out.push({ x: cx + (i - (n - 1) / 2) * spread, y: cy + Math.abs(k) * 16, rot: k * 0.12 });
      }
      return out;
    },
    drawCards(c, cx, cy) {
      if (this.phase !== 'choose' || !this.cards) return null;
      const rects = this.cardRects(cx, cy), a = NX.ease.outBack(this.cardA);
      let hl = null;
      rects.forEach((r, i) => {
        const card = this.cards[i], sel = i === this.ci;
        const lift = sel ? 22 : 0;
        c.save(); c.translate(r.x, r.y + (1 - a) * 160 - lift); c.rotate(r.rot);
        const w = 196, h = 104;
        c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 0;
        c.fillStyle = 'rgba(0,0,0,0.35)'; gfx.rr(c, -w / 2 + 4, -h / 2 + 6, w, h, 5); c.fill();
        const paper = card.hold ? '#e9dcc0' : card.silent ? '#d6d0c4' : '#f3e9d2';
        c.fillStyle = paper; gfx.rr(c, -w / 2, -h / 2, w, h, 5); c.fill();
        // ruled lines
        c.strokeStyle = 'rgba(90,120,170,0.25)'; c.lineWidth = 1;
        for (let y = -h / 2 + 30; y < h / 2 - 6; y += 18) { c.beginPath(); c.moveTo(-w / 2 + 8, y); c.lineTo(w / 2 - 8, y); c.stroke(); }
        c.strokeStyle = 'rgba(200,80,80,0.35)'; c.beginPath(); c.moveTo(-w / 2 + 18, -h / 2 + 4); c.lineTo(-w / 2 + 18, h / 2 - 4); c.stroke();
        if (sel) { c.strokeStyle = 'rgba(255,190,90,0.95)'; c.lineWidth = 2.5; gfx.rr(c, -w / 2 - 2, -h / 2 - 2, w + 4, h + 4, 6); c.stroke(); }
        c.fillStyle = card.hold ? '#8a2a1a' : '#2a2420';
        c.font = (card.t.length > 70 ? 'italic 14px ' : 'italic 16px ') + NX.SERIF; c.textAlign = 'left'; c.textBaseline = 'top';
        const lines = gfx.wrap(c, card.t, w - 34);
        const lh = card.t.length > 70 ? 16 : 18, ty = -((Math.min(5, lines.length) * lh) / 2);
        lines.slice(0, 5).forEach((ln, k) => c.fillText(ln, -w / 2 + 24, ty + k * lh));
        c.restore();
        if (sel) { hl = { x: r.x, y: r.y - lift }; gfx.glow(c, r.x, r.y - lift, 150, '#ffb060', 0.12); }
      });
      // fuse (silence)
      if (this.node.silence !== false) {
        const k = NX.clamp(this.fuse / this.fuseMax, 0, 1), x0 = cx - 330, x1 = cx + 330, y = cy + 78;
        c.strokeStyle = 'rgba(60,40,30,0.8)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
        const fx = x0 + (x1 - x0) * k;
        c.strokeStyle = 'rgba(230,200,150,0.75)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y); c.lineTo(fx, y); c.stroke();
        gfx.glow(c, fx, y, 18 + Math.random() * 6, '#ff9a40', 0.9);
        c.fillStyle = 'rgba(230,210,170,0.55)'; c.font = 'italic 12px ' + NX.SERIF; c.textAlign = 'right';
        c.fillText('silence', x0 - 8, y + 4);
      }
      return hl;
    },
  };

  // ---------- the line panel (top) ----------
  NX.LinePanel = function () { this.who = null; this.text = ''; this.chars = 0; this.a = 0; this.listen = false; this.header = ''; this.wave = 0; };
  NX.LinePanel.prototype = {
    show(who, text, chars, listen, name) {
      if (who !== this.who || text !== this.text) { this.who = who; this.text = text; this.t0 = NX.Game.t; }
      this.name = name || null;
      this.chars = chars == null ? text.length : chars; this.listen = !!listen; this.a = 1; this.idle = 0;
    },
    clear() { this.idleOut = true; },
    update(dt) { this.idle = (this.idle || 0) + dt; if (this.idleOut && this.idle > 0.2) { this.a = Math.max(0, this.a - dt * 2); if (this.a === 0) { this.who = null; this.idleOut = false; } } },
    draw(c, x, y, w, h) {
      if (!this.who || this.a <= 0) return;
      c.save(); c.globalAlpha = this.a;
      const g = c.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, 'rgba(14,11,9,0.92)'); g.addColorStop(1, 'rgba(22,17,13,0.88)');
      c.fillStyle = g; gfx.rr(c, x, y, w, h, 8); c.fill();
      c.strokeStyle = 'rgba(201,162,74,0.55)'; c.lineWidth = 1.2; gfx.rr(c, x + 0.5, y + 0.5, w - 1, h - 1, 8); c.stroke();
      const who = this.who, thought = who === 'thought';
      const col = COLORS[who] || '#e8d8b8';
      // waveform
      if (!thought) {
        const talking = this.chars < this.text.length;
        c.strokeStyle = col; c.globalAlpha = this.a * 0.8; c.lineWidth = 1.5; c.beginPath();
        for (let i = 0; i <= 60; i++) {
          const xx = x + 18 + i, amp = talking ? 7 * Math.sin(i * 0.5 + NX.Game.t * 22) * Math.sin(i * 0.11 + NX.Game.t * 3) : 0.6;
          i ? c.lineTo(xx, y + 48 + amp) : c.moveTo(xx, y + 48 + amp);
        }
        c.stroke(); c.globalAlpha = this.a;
        c.font = 'bold 12px ' + NX.SERIF; c.fillStyle = col; c.textAlign = 'left'; c.textBaseline = 'top';
        c.fillText((this.listen ? '◦ ' : '') + (this.name || NAMES[who] || who.toUpperCase()), x + 18, y + 14);
        if (this.header) { c.fillStyle = 'rgba(232,211,168,0.5)'; c.font = '11px ' + NX.SERIF; c.fillText(this.header, x + 18, y + 72); }
      }
      c.font = (thought ? 'italic 21px ' : (this.listen ? 'italic 20px ' : '20px ')) + NX.SERIF;
      c.fillStyle = thought ? 'rgba(232,220,195,0.92)' : '#f2e6cc'; c.textAlign = 'left'; c.textBaseline = 'top';
      const tx = thought ? x + 28 : x + 96, tw = w - (thought ? 56 : 120);
      const lines = gfx.wrap(c, this.text, tw);
      const lh = 25, ty = y + Math.max(10, (h - lines.length * lh) / 2);
      gfx.textBlock(c, this.text, tx, ty, tw, lh, this.chars);
      c.restore();
    },
  };
})(window);
