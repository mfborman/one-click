# Round 3 — Play audit 2: moment-to-moment fun and juice

Lens: does each press *feel* like something, does a chapter escalate, is skill rewarded, and where does play go flat.
Read-only; `game/` was not edited. Prior fixes (round 1–2 play + story) are not repeated.

## How it was measured
- Playwright Chromium, `index.html?debug=1`, fake clock, frames at 33 ms (game dt 0.033, under the 0.05 cap), Space driven
  through `SL.input`. A semi-random bot: it follows the latest hint 75% of the time, otherwise alternates holds of 0.3–2.5 s.
  At choices it picks hold or wait at random. This is a clumsy-to-average human, not a perfect bot.
- Instrumented `SL.audio.*` (one-shots, plus loop levels when they change), `hitstop`, `slowmo`, `cam.shake`, `burst`/`emit`,
  `say`, `hint`, `whisper`, `adj`, `choice`. **Press feedback** means any sound, loop-level change, particle or shake within 0.25 s of
  a press or release.
- Targeted runs of 60–110 s each via `skipTo(n, beat)`: 1.1 wishes, 4.1 race, 5.1 tug, 6.1 lead, 7.4 tent, 8.0 fly, 9.2 lower→climax,
  10.5 let go. Runs 2.3, 3.2 and 9.0 did not finish in the time box, so those rows are from reading the code.
  Screenshots every ~8 s. A few frames are black: that is a capture artifact from resizing the viewport, and the debug overlay is missing too.

| run | presses | with feedback ≤ 0.25 s |
|---|---|---|
| 1.1 wishes | 35 | 35 |
| 4.1 race | 53 | 53 (all from loops: creak/lean/wind; 1 thump in 83 s) |
| 5.1 tug | 48 | **22** |
| 6.1 lead | 63 | 60 |
| 7.4 tent | 50 | **4** (77 s, 2 choices) |
| 8.0 lanterns | 42 | 41 |
| 9.2 lower→climb | 64 | 29 (most misses are the locked lines before the cornice) |
| 10.5 let go | 35 | **5** |

## Per chapter: best moment / dullest 60 seconds

| # | Best moment | Dullest 60 s |
|---|---|---|
| 1 Line | The snap: slowmo 0.35 + shake + "NO! Dad, it's getting away!", and the kite dragging her down the sand. | **The snap→relaunch loop.** A clumsy player snapped 5 times in 71 s without reaching the gull. Each snap costs ~12–15 s of the same script ("I tied a spare. Bring it back, love." ×5, "Again! I'll throw it!" ×5). The 6-snap giveaway "Closer! That's close enough!" fired 0.03 s after "Touch the bird!". |
| 2 Belay | First real fall: hit-stop on the catch, the rope stretching. | (code) The tug-code lesson in `beatCode` is mostly taps against captions, with no rope stakes. |
| 3 Deep End | The dragonfly: the press is *not* pressing, and the reward is visible on her nose. | (code) The `beatSunset` close: lines with nothing to hold. |
| 4 Mainsheet | Capsize-saving in the squall: heel, creak and lean all answer the hand. | Mid-race: every press is answered by a loop only. **A gust arriving has no punch** (1 thump and 0 shakes in 83 s of gust racing), so a well-read gust and a missed one feel the same until the boat heels over. |
| 5 Tug | Fibres popping as you both pull; the wrap, drum, yank telegraph. | Her quiet lines. **22 of 48 presses got no response.** While she is slack, Cal's own pull is silent (creak only uses `min(Fc, Fw)`). |
| 6 Second | The lead fall: slowmo 0.45, bite thump, hit-stop scaled by tension. | The roof wait for tugs after "Over the roof. Gone." Feedback is otherwise excellent (60/63). |
| 7 Crevasse | Self-arrest on her swing (grip budget, metres to the lip). | **The tent: 77 s, 4/50 presses answered, 40 s of reading before the first choice** (measured, game time). The screenshot shows two static silhouettes in a triangle. It is the game's own rope-code payoff ("short, short, long"), and it is told, not played. |
| 8 Slack | Catching a lantern: knot sound, then the motif of whose memory it is. | The phone call (code): 4 s windows of static with nothing to steer. Feedback in the fly beat is 41/42. |
| 9 Kestrel Ridge | The fall decision: rising creak, heartbeat 120, Isa's echo, then whoosh, hit-stop, landing thump. **The best moment in the game.** | **The counterweight climb.** 10 identical turns (hold 1.3 s / release 1.3 s, each waiting ~2 s for her tug), with no escalation. The only feedback is a rising note and "Hold still! I'm sliding!" (×5 in one run). The emotional peak flattens into a metronome. |
| 10 Let Go | The release: the kite goes "up and up, line and all". | **The final hold is inert.** After "You hold on." nothing changes while Space is down (5/35 presses answered in the beat). There is no creak, no pull and no camera move, so "hold as long as you like" has nothing to feel. The release gets only `motif('isa')` + `bell(7)`, less than a ch1 snap. |

Escalation within chapters: ch1, ch6, ch8 and the ch9 traverse escalate well. ch4 is flat in feel, though not in difficulty. ch9's climb and ch10's grip
de-escalate at the exact moment they should peak. Mastery: ch6 soft catches earn lines and a whisper, but they **feel smaller** than a hard catch (fix 4).
The ch1 star and ch8 full-line swaps are fine.

## Ranked fixes

### 1. [M] ch7 tent: play Isa's "short, short, long" instead of reading it
`game/js/ch7.js`, `beatTent`. Replace the four lines from `'Her rope code's at the back…'` through `'That was everything.'` with a tug exchange that uses
the ch9 `aloneSeq` idiom. Wren taps HERE on the rope between their sleeping bags, and the player may answer:
```js
SL.say('wren', 'Her code\'s at the back. And one with no meaning. Listen.'); yield 2.4;
SL.tug.learn('SAFE', 'OK?', 'TAKE', 'SLACK', 'COMING', 'HERE');
SL.tug.begin({ path: () => [[0.05, 0.35], [0.3, 0.3], [0.55, 0.35]] }); // between the two silhouettes
const a = SL.tug.ask({ q: 'HERE', win: 9, silence: { id: 'tug:7:tent', c: 'In the tent she tapped Isa\'s word on the rope. I didn\'t tap back.', w: 'In the tent I tapped Mum\'s word. You didn\'t tap back.', gap: true } });
yield a; SL.tug.end();
if (a.result === 'HERE') { SL.flag('ch7here', true); SL.say('cal', 'It meant "I\'m here."'); yield 2.4; SL.say('wren', 'I know. I felt it.'); yield 2.4; }
else { SL.say('cal', 'It meant "I\'m here." For when we couldn\'t see each other.'); yield 3.4; }
SL.flag('tugHereMeant', true);
```
Also move the `SL.choice` "Would you? Jump?" up to straight after `'You knew it.'`, and play the "She wrote it about me…" line after the answer,
so the first press comes at ~26 s, not 40 s.
**Why:** this is the longest dead stretch left after round 2 (77 s, 4/50 presses answered). The rope code is the motif the ch9 climax
cashes in, so playing it here makes the ch9 `isaWord` exchange a callback the player has *felt*.

### 2. [S] ch10 last hold: make holding feel like holding, and make letting go land
`game/js/ch10.js`, `beatLetGo`, inside the `yield () => { this.gripT += SL.dt; … return !I.down; }` loop, add:
```js
SL.audio && (SL.audio.creak(0.3 + Math.min(0.5, this.gripT * 0.04)), SL.audio.heart(Math.max(0, 66 - this.gripT * 2)));
cam.target(cam.tx, cam.ty, cam.tppm * (1 + SL.dt * 0.02)); // a slow push-in the longer he holds
```
After it returns, before the motif: `SL.audio && (SL.audio.creak(0), SL.audio.heart(0), SL.audio.whoosh(0.6)); SL.slowmo(0.5, 1.6); cam.shake(0.15);`
**Why:** the whole game is built toward this one release, and measured feedback in this beat is 5/35. The line under the hand should strain
while he holds (as it does in ch1), and go quiet on release, so the release *is* the payoff.

### 3. [S] ch9 counterweight: escalate the last turns and mark each turn
`game/js/ch9.js`, `hangStep`, `if (this.cw)` block:
- On turn complete (`if (c.p >= 1)`), add `cam.shake(0.1); SL.burst(0, 0.12, 8, { color: '#f2f7fb', speed: 1.4, life: 0.7, size: 0.05, g: 3 });`
  (the rope running over the crest throws spindrift).
- Make the last two turns harder: `const need = c.n >= 8 ? 1.9 : 1.3;` and use `dt / need` in both `c.p +=` lines. Use slip threshold
  `c.slip > (c.n >= 8 ? 0.3 : 0.5)`. At `c.n === 8` add one line: `SL.say('wren', 'Last bit! Don\'t you dare let go!', { at: () => this.wrenHead() })`.
- In `afterJump` on `cwDone`: `SL.slowmo(0.5, 1.4); SL.audio && (SL.audio.motif('wren'), SL.audio.motif('cal', 1));` before the
  "Two hands come over the crest" line, so the two leitmotifs meet as the hands do.
**Why:** 10 identical metronome turns follow the best moment in the game. A climax should get harder and louder toward the top, not flatter.

### 4. [S] ch6 (and ch2) soft catch: the better catch should feel *better*, not just quieter
`game/js/ch6.js`, `fallStep`, in the `if (T > 50 && !this.catchFx …)` block: when `this.caught === 'soft'`, skip `SL.hitstop` and the big shake.
Use `SL.slowmo(0.6, 0.45); SL.audio && SL.audio.note(7, 0.06, 1.2); SL.burst(b.x, b.y + 0.9, 8, { color: '#ffe6a8', speed: 0.6, life: 0.8, size: 0.04, a: 0.8 });`.
Keep hit-stop + shake for hard and late catches. Apply the same split to the ch2 catch (`ch2.js`, its one `SL.hitstop` call).
**Why:** today juice scales with tension, so the soft catch (the mastery skill DESIGN names first) gets *less* feedback than the punished hard catch.
Skilled play should have its own signature sound and float.

### 5. [S] ch5: let Cal's own pull be heard when she goes slack
`game/js/ch5.js`, `update`: change `SL.audio.creak(both * 0.9 + this.fray * 0.2)` to
`SL.audio.creak(Math.max(both * 0.9, this.Fc * 0.35) + this.fray * 0.2)`.
**Why:** 22/48 presses got no response. During her quiet lines a press "takes the quiet" (−3 trust) in total silence, so the player can't
feel that they did it. A creak of the rope in his fists makes the choice audible without adding a caption.

### 6. [S] ch1 snap loop: shorten the repeat relaunch
`game/js/ch1.js`, `fetchRelaunch`. When `this.snaps >= 2`, use `yield 0.5` instead of `yield 1.6`. Replace Cal's fixed line with
`SL.say('wren', ['Again!', 'Pull when I throw!', 'One more go!'][this.snaps % 3], { at: () => this.wrenHead() })`, and drop the `yield 2` at the end
(the 2.5 s relaunch grace already protects the kite).
**Why:** measured 5 snaps in 71 s with the same two lines each time. A snap is a great moment once. The ~12 s of fixed script after it turns
failure into waiting, in the first 3 minutes of the game.

### 7. [S] ch4: give an arriving gust a hit
`game/js/ch4.js`, `update`: when `this.wind.at(0)` first exceeds `this.wind.base + 3` (keep a `this.gustOn` latch, cleared below base + 1), add
`cam.shake(0.12); SL.audio && SL.audio.whoosh(0.5);` and a spray burst at the bow (`SL.burst(boatX + 1, 0.2, 10, { color: '#e8f4f8', speed: 2, life: 0.6, size: 0.04, g: 6 })`).
**Why:** in 83 s of racing there was 1 thump and 0 shakes. Reading a gust right and wrong currently feel identical until the heel builds,
so the gust-reading skill gets no moment of "got it".

### 8. [S] ch1: the 6-snap giveaway talks over the wish
`game/js/ch1.js`, `beatWishes`: make the give-away completion wait until the relaunched kite is up, e.g.
`yield () => !this.rig.down && this.rig.kite.len > 8` before `'Closer! That\'s close enough!'`.
**Why:** it fired 0.03 s after "Touch the bird!", so the two captions stack and the mercy reads as a glitch.

## Notes
- Feedback is strong in ch1, ch6 and ch8 (≥ 97% of presses answered), and the ch9 fall/jump has the best juice in the game. Leave those alone.
- No page errors in any run.
- Not checked: audio by ear (levels inferred from calls), Assist on, ch2/ch3/ch9-traverse measured runs (they ran out of time; those rows are from the code).
