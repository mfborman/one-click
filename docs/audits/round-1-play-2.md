# Round 1 — Play audit 2: player retention, chapters 4–10

Lens: difficulty spikes, fair and quick failure, soft-locks, reward loops, dominant strategies, tug code, pacing, finale, replay pull.
Method: I played every chapter from 4 to 10 in Chromium through Playwright (`?debug=1`, `skipTo`). A bot pressed real Space keydown/keyup events, at 2x clock, with 4 policies: smart, always-hold, never-press and random. I took about 40 runs plus targeted repros, and looked at the screenshots.

## Fast numbers (game time, near-perfect play)
- Chapter length in minutes: ch4 3.9, ch5 2.3, ch6 about 4.6, ch7 3.9, ch8 4.7, ch9 4.7, ch10 about 5.2. Chapters 4 to 10 take about 30 minutes in total.
- Good play gains about +60 trust over ch4–9 but only about +20 freedom. Trust saturates, so the endings split mostly on freedom. The solo and frayed endings come mostly from *mechanical failure*, not from choices (see fix 3).

## Ranked fixes

### 1. [S] Hard soft-lock in ch6: the game freezes forever after a fall onto the ledge
`game/js/ch6.js` `fallStep` (lines 261–263). When `fallT > 5` the code sets `fallDone = true; catchFx = false`. Line 261 then sees `T > 50 && !catchFx` and calls `SL.hitstop()` again. This repeats every frame, so `SL.dt` stays 0 forever: the scene task never resumes and the body stays frozen on a taut rope (T about 1140, mode `fall`). I reproduced it 3 out of 3 times with random presses on the lead belay (runs c6-random, c6-rand2, repro6). The player's only way out is to reload, and the save then resumes the same beat.
**Change:** in line 263, delete `this.catchFx = false;` (`slip()` at line 222 already resets it before each fall). Also guard line 261 with `&& !this.fallDone`.
**Why:** this is the only true hard-lock I found. A player who hits it mid-climb quits.

### 2. [S] ch7 haul: a death spiral with negative progress
`game/js/ch7.js` `haulStep` (lines 190–193). Each lip collapse sets `wy -= 0.5` with no floor and costs `trust -2` with no cap. The self-kick interval is also longer at low trust (`selfT = 2.4 + rand*(trust>=55 ? 0.6 : 2.2)`, line 181), so a struggling player gets fewer kicks and saws more often. Always-holding gave 80 collapses, trust 60→0, and Wren sank from -2.5 to -6.96. Random presses gave 37 collapses and trust 52→0. A player who doesn't read "pull only on her kick" never gets out.
**Change:** (a) `this.wy = Math.max(this.wy - 0.5, -3.2);`. (b) After `lipFalls >= 2`, stop the saw outside kicks (`if (!this.kicking && this.lipFalls >= 2) { this.saw = 0; }`) and say once: `SL.hint('Pull ONLY when she kicks — feel for it.', 6)`. (c) Use a constant `selfT = 2.4 + Math.random()*0.8`.
**Why:** a failure should teach the rule and then stop. At the moment it digs the hole deeper and costs the ending.

### 3. [S] Unbounded negative stats from repeated dexterity failures decide the ending
`game/js/engine.js` `SL.adj` (line 338). Repeated mechanical slips stack with no limit: the ch4 capsize (`-3` each, 32 times with always-hold), the ch7 lip collapse (`-2`), the ch9 traverse stumble "you nearly went over" (`-3`; 37 stumbles with never-press, trust 56→7), and so on. DESIGN says skill never gates the story, but here a clumsy player is pushed into frayed or solo regardless of their choices.
**Change:** at the top of `SL.adj`:
```js
const N0 = text && SL.ledger().notes[text];
if (N0 && N0.n >= 2 && (d.trust || 0) < 0) d = Object.assign({}, d, { trust: 0 }); // same slip only counts twice per chapter
```
**Why:** endings come back to choices, and players who fail at something no longer get punished for it a second time, at the end.

### 4. [S] ch4: the scripted boom capsizes the boat and the capsize bleeds into the man-overboard scene
`game/js/ch4.js` `beatSquall` (line 225). `this.safe` is false in this beat, so `wind.add(10, 2.5, 1.2)` usually rolls the boat past `phi 0.7`. `update()` (line 49) then runs `capsize()`: `-3 trust`, plus capsize lines that play *over* "Wren is gone over the side" and the overboard view (seen in screenshots even with smart play).
**Change:** set `this.safe = true;` on the line before `this.wind.add(10, 2.5, 1.2);`.
**Why:** the chapter's dramatic peak is currently muddled, and it costs trust for a scripted event the player cannot avoid.

### 5. [S] ch9 climax: the "jump" fires 1.35 s after the fall with no input and no prompt
`game/js/ch9.js` `fallStep` (lines 170–171). `if (!hold && (this.pressedSince || this.fallT > 1.0)) this.upT += dt;` then `upT > 0.35 → jump()`. With never-press, `ridgeJump = true`. The emotional climax of the game resolves while a player is still reading the frame.
**Change:** use `this.fallT > 3.0` (not `1.0`), add `if (this.fallT > 0.6 && !this.pressedSince && !this.hinted) { this.hinted = true; SL.hint('HOLD to dig in — or let go.', 3); }`, and raise the threshold to `this.upT > 0.5`.
**Why:** letting go stays a valid choice, but it becomes a *deliberate* one. A choice made by accident is not a reason to replay.

### 6. [S] ch6 seconding: `atTop` is never reset, so the crux and the chapter end fire at ground level
`game/js/ch6.js` `beatSecond` (line 525). `atTop` was already set to true during the lead (line 131), so `return this.gi >= CRUX || this.atTop` (line 542) and `yield () => this.atTop` (line 571) pass at once. The crux talk plays at the bottom, and the chapter ends mid-cliff after the flake breaks (screenshots c6-crux-*).
**Change:** add `this.atTop = false;` to the first line of `beatSecond`. Optional: trim `GAPS` from 22 to about 14 moves with `CRUX = 9`. Cal's second climb is the longest stretch of input in the game.
**Why:** it fixes a broken payoff and shortens the longest single climb.

### 7. [S] ch6 roof: answering the OK? tug promptly yanks her off the wall
`game/js/ch6.js` `roofAsk` (line 189). `this.hardT = 3.0` is set as soon as the ask appears, so `tug.risky()` is true exactly when a player answers. The answer's tug mid-move causes a `yank`, a fall and trust loss. In the norisk run, answering immediately yanked her off. The game punishes the very behaviour the tug tutorial rewards.
**Change:** move the hard move *before* the question (set `this.hardT = 3.0; yield 3.2;` before `SL.tug.ask`). Alternatively keep the order but skip the yank check while `a.t < 2.5`.
**Why:** a fair and readable rule ("answer when she's not on a hard move") instead of a gotcha.

### 8. [S] tug.js: holding Space stalls a tug ask forever
`game/js/tug.js` `T.ask` (line 95). The timeout requires `parser.t0 == null`. A player who belays by holding Space (natural in ch6 after holding to take in) never lets the ask time out. I had to patch my bot to escape the top-of-route SAFE ask in ch6. Belay presses in the blind section are also parsed as tug code.
**Change:** `if (!a.result && (a.t >= a.win && parser.t0 == null && !parser.code || a.t >= a.win + 3)) a.result = 'silence';`. Optionally auto-answer the top-of-route SAFE ask in ch6, which is the fifth rote OK?→SAFE of the chapter.
**Why:** it removes an invisible stall. The tug code itself is fun the first 2–3 times; after that it is rote, so fewer and more meaningful asks retain better.

### 9. [S] ch4 throw: a guess-and-retry loop with no feedback on distance
`game/js/ch4.js` `beatOverboard` (line 245) plus the charge render. Wren drifts while the throw charges, and the only feedback is "Short!" or "Too far!". The random run was stuck re-throwing (38 of 60 throws), and each miss costs about 2.8 s plus re-charging.
**Change:** grow the tolerance with each miss, `Math.abs(miss) < (1.1 + 0.4 * (tries - 1)) * SL.assistK()`, and draw a faint landing tick at the projected `land` x while `charging`.
**Why:** this is the first fail-and-retry wall after ch3. It should take a few throws, not two dozen.

### 10. [M] Replay pull: finding another ending costs about 50 minutes, and the save is deleted
`game/js/scenes.js` credits (line 133: `SL.store.clear()`; line 183: "Another way it could go: …" hint). The game teases other endings and then wipes progress. Chapter select exists only in debug.
**Change:** in `ChapterScene` setup at beat 0, write `SL.store.set('snap' + n, JSON.stringify(SL.state))`. In credits, keep the snaps and set `endingsSeen`. On the title screen, if `endingsSeen` exists, add "Return to a chapter" (a hold-to-cycle list) that loads the snap.
**Why:** the credits hint creates the urge to replay, and this lets a player act on it.

### 11. [S] ch10 pacing: about 33 s of reeling, then a quiet list up to 93 s, then wishes that can idle 55 s each
`game/js/ch10.js` `beatReel` (line 53: `reel + dt * 0.3`), `beatQuiet` (line 287: `per: 6.2`, list up to 14), `beatWishes` (line 206: `> 55`).
**Change:** `reel + dt * 0.5`; `per: 5.0` and `list.slice(-10)`; wish timeout `55 → 30`, and after 15 s grow `tg.r *= 1.4` once (Wren: "Bit lower — there!").
**Why:** the finale is the right place to be slow, but about 3 minutes of low-input waiting right before the payoff is where tired players skip or quit. With good steering the wishes take about 19 s, so the timeout only hurts players who are struggling.

### 12. [M] ch8 memories: first-in-first-out drops what the player wanted, and the HUD is unreadable
`game/js/ch8.js` `keep()` (line 110: `this.kept.shift()`). Catching a 4th lantern silently drops the oldest, so what you keep is whatever came last, not what you chose. The 3 slot circles have no labels and the lantern captions overlap. The smart bot ended with only 2 memories. The always-hold policy caught none and still got a neutral "held" knot, so the mechanic has no weight either way.
**Change:** when `kept.length === 3`, catching a new one shows "line full — hold 1 s to swap for '<oldest>'". Releasing leaves it uncaught. Label the slots with `NAME[id]`, and stagger caption y by `i * 18px`.
**Why:** this turns a lottery into a choice, and the kept memories are what ch10 reads back.

## Minor (not ranked)
- `ch5.js`: the chalk lines are drawn at ±1.25 m (m = ±1), but the outcome flips at m = ±0.3. Draw them at ±0.375 m so the "win zone" is honest.
- `ch4.js` `callLoop`: always following Wren's calls is close to a dominant strategy for freedom. Every 3rd call is wrong, but following still pays +1 to +2.
- ch7 walk: if Space is held, Wren nags 5 times and then goes silent, and the beat waits forever. Repeat a hint every 10 s after that.
- ch4 beat 0 and the ch9 hang counterweight wait forever with no press. That is acceptable, but a hint that repeats every 15 s would help.
