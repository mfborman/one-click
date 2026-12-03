# Round 2 — Play audit 1: retention across a full run

Lens: does a first-time player stay to the credits? I measured:
- time per chapter;
- failures;
- stretches with nothing to press;
- confusing moments;
- the intensity curve;
- whether each press gets an answer.

Round-1 fixes and the round-2 story pass are taken as given. Overlap with `round-2-play-2.md` is cross-referenced, not repeated.

## How it was measured
- **Setup:** Playwright 1.63, `game/index.html?debug=1`, Space only, fake clock (`page.clock`). All times are **game time**.
- **Bot (human-like):**
  - It reads the scene state the way a player reads the screen.
  - It reacts after N(250 ms, 60 ms), 1.5× slower for the first 15 s of each new mechanic.
  - About once every 40 s it makes a mistake: a 0.5–1.2 s lapse, or the wrong key state for 0.3–0.65 s.
  - It spends 1.4–3.2 s on each choice and reads each logbook page at about 16 characters/s.
  - It follows 65% of Wren's sailing calls and answers rope tugs from the on-screen hint.
- **Runs:** 10 single chapters via `__game.skipTo(n, 0)` (stats start at 50/50), plus 3 full runs from a cleared save, title to credits:
  - **A**: default bot.
  - **B**: "first-timer": 330 ± 100 ms reactions, a mistake every 20 s, follows half the calls, 10 s on the title.
  - **C**: "holds on": holds at 30% of choices, refuses the ch9 jump, never sends HERE.
- **Press feedback:** each press (~1,400 in the full runs) was checked for a sound (a one-shot, or a change in a loop's level) or particles/shake within 0.22 s. I also took 13 screenshot triplets at 1280×720: released, 0.35 s into a hold, and after.
- **Experiments:** two fixes were tried with runtime patches; `game/` was not edited.
  - ch6 teaching slip: a grid of belay slack × how long the rope runs after it bites.
  - ch1 wish targets: where the kite is when each wish is asked.
- **Caveat:** the uncommitted round-2 story pass was being written into `game/` during these runs. It changes dialogue only (mechanics are identical), so times can be a few seconds off. The round-2 playability fixes (stat drift, the wider `capRepeat`) landed after the runs, so the stats and endings below are from the older code. Every line cited in the fixes was re-checked against the current tree.
- **Totals:** 13 runs, about 3 hours of game time, 0 page errors, 0 stalls.

## Measured timing

| Ch | DESIGN min | single run | full A | full B (first-timer) | full C (holds on) | no-input share* | longest no-input | failures seen (A / B / C) |
|---|---|---|---|---|---|---|---|---|
| 1 | 5 | 3.38 | 3.06 | 2.35 | 2.40 | 25–32% | 17 s | 1 snap in the single run only |
| 2 | 6 | 6.03 | 4.75 | 6.04 | 6.04 | 23–30% | 26 s | ledge bump on **11 of 11** lowers; hard landings 1/1/2; one knee-on-ledge fall (B) |
| 3 | 5 | 2.44 | 2.42 | 2.45 | 2.49 | 13–14% | 21 s | cramp catch followed by a "watched" nag 3 of 4 runs |
| 4 | 6 | 5.18 | 5.61 | 6.00 | 5.46 | 10–11% | 21 s | capsizes 3/5/2; "she felt ignored" 4/7/6 |
| 5 | 4.5 | 2.67 | 2.74 | 2.72 | 2.84 | 46–48% | **36 s** | — |
| 6 | 6.5 | 5.57 | 5.52 | 6.01 | 5.80 | 22–23% | 25 s | **teaching slip hits the ledge in 4 of 4 runs** |
| 7 | 6 | 5.19 | 4.48 | 4.84 | 4.67 | 26–29% | **45 s** | lip breaks 1/2/0 |
| 8 | 3.5 | 4.81 | 6.02 | 6.05 | 6.56 | 5–6% | 22 s | — |
| 9 | 7 | 5.27 | 5.31 | 5.45 | 4.96 | 36–41% | **47–60 s** | ridge stumbles 4/2/2 (capped after 2) |
| 10 | 3.5 | 2.90† | 4.48 | 4.54 | 4.27 | 25–26% | 30 s | — |
| **Σ** | **~53** | **43.4** | **44.4** | **46.4** | **45.5** | | | |
| title → credits | | | **44.5** | **46.7** | **45.6** | | | endings: Team / Team / Team |

\* Share of the chapter spent in stretches over 12 s with nothing meaningful to press (logbook pages count as reading, not idle).
† Started via `skipTo`, so ch10 had no memories or knots to play.

- **Mistakes** per run: A 35, B 77, C 48.
- **Logbook reading:** 8–21 s per page, about 2.7 min per run.
- **Failures:** the game has no retry. A failure costs stats and the story moves on, so time lost to failure is small (capsize 4.2 s, snap and relaunch about 15 s). Its cost is felt in the stats, the whispers, and the knot cord replayed in ch10. ch6's "Clove hitch, scuffed — she hit the ledge" reached the ch10 knot recital in all 3 full runs (see fix 1). The only other failure label to get there was B's "Prusik, rough — the lip kept breaking".
- **Pacing is mostly set by the script, not the player.** The three bots differ by less than 1 min per chapter except ch1 and ch2. So a human will be slower only where they fail or loop.

### Idle stretches over 30 s (identical in A, B and C)
1. **ch5 opening, 36 s** (10 lines). It comes straight after the ch4 harbour scene, knot and logbook: about 60 s since the last real press.
2. **ch7, end of haul → "Would you jump?", 45 s** (14 lines).
3. **ch9, cairn confession → lowering, 37–46 s** (11–15 lines). About 16 s of it is the lowering beat with the controls locked.
4. **ch9, cornice → dawn, 47–60 s** (13–14 lines). The held-on path (C) is the longest stretch in the game.

There are none in ch1–4, ch6, ch8 or ch10. Three of the four land after minute 28; two are in the climax.

### Is a first-time human ≥ 45 min? Yes, with a margin of about 4–7 min
- Measured title → credits: **44.5 / 46.7 / 45.6 min**. The first-timer bot B already includes logbook reading, choice reading, slow reactions and a mistake every 20 s.
- Not modelled, so added on top:
  - title and one look at Settings: +0.5 min;
  - logbook read at 12 instead of 16 characters/s: +0.7 min;
  - longer failure loops than the bot (ch1 relaunches, the ch4 throw, the ch7 haul; see `round-2-play-2.md` #5): +1–3 min;
  - one pause: +0.5 min.
- **Estimate: about 49–52 min, plus about 1 min of credits.**
- The floor is a skilled player who skims the logbook: about 43–44 min.
- The DESIGN table (about 53 min) is stale:
  - ch3 (2.4 min) and ch5 (2.7) are half their listed length;
  - ch8 (6.0–6.6) and ch10 (4.3–4.5) run longer than listed.
- No padding is needed. Fixes 3 and 7 shorten idle time, not play time.

### Intensity rhythm
DESIGN's rule: "intensity alternates (5 and 8 are rests after 4 and 7)". Measured, using no-input share as the inverse of intensity:

```
ch      1    2    3    4    5    6    7    8    9    10
idle   29%  26%  14%  11%  47%  22%  27%   6%  39%  26%
bpm    72   76   64  96/100 54   72   60   58   66   60    (+ heartbeat layer in 5, 7, 9)
```
- **4 → 5 works:** the busiest chapter (11% idle, the fastest music, up to 5 capsizes) is followed by the quietest.
- **7 → 8 → 9 is inverted:**
  - ch8, the designed rest, has the most input of the game (6% idle: steering the kite into lanterns, no failures).
  - ch9, the climax, has the second-most idle time and the two longest idle stretches, at minutes 37–42 of a ~46-minute run. That is where fatigue is highest.
  - The emotional peak is mostly read, not played. Fix 3 moves about 25 s of it back under the player's hand.
- The ~25 s seam between chapters (4.2 s knot, 15–21 s logbook, 3.4 s card) adds up to about 4 min per run with one press each. That is fine as a breather, but it is why the ch5 opening (fix 7) feels like a full minute.

### Confusing moments (timestamped in the runs)
- **ch1, wishes start:** "Touch the bird!", "It said hello!", Cal's gust line and the gust hint all appear in the same frame.
- **ch2:** "Ow! The ledge!" on every lower. The hint only says "Hold — brake".
- **ch3, raft:**
  - "DAD—" (rescue) and "Got you" (cramp caught) fire 0.1 s apart.
  - "It's gone. I can do the rest." and "I've got you. Breathe." land on the same frame.
  - 3.4 s later comes "I said ON MY OWN."
- **ch4:** a caption every 3.2–3.8 s for 3 minutes, and every third call is deliberately wrong.
- **ch6:** the hint says "let the rope RUN as it bites — then HOLD"; doing that drops her on the ledge.
- **ch9:** a player who reads the opening without pressing walks into 2–3 gusts before the hint and the plume explanation.

## Ranked fixes

### 1. [S] ch6: the teaching slip punishes doing what it teaches
`game/js/ch6.js`, `beatLead`, the event `{ y: 5.4, type: 'slip', text: 'Greasy— FALLING!', teach: true }`.

**Measured:**
- In 4 of 4 runs she decked onto the ledge 3.4 s after "Greasy— FALLING!" (−6 trust).
- `beatTop` then forces the chapter knot to "Clove hitch, scuffed — she hit the ledge". That line comes back in the ch10 knot recital in every full run.
- Grid of belay slack × time the rope runs after the bite, at y 5.4:

| slack \ run | 0 s | 0.15 s | 0.3 s | 0.45 s |
|---|---|---|---|---|
| 0.3 m | soft | soft | **ledge** | **ledge** |
| 0.6 m | soft | soft | **ledge** | **ledge** |

The safe window is under 0.3 s, which is shorter than a human reaction after seeing the bite.

**Change:** `y: 5.4` → `y: 7.0`, so she is just above bolt 3 (6.5) instead of 1 m above bolt 2.

**Verified with a runtime patch:** at y 7.0, every run of 0.3 s or 0.45 s gives a soft catch at both slacks. Only a 0.6 s run with 0.6 m slack still hits the ledge. (y 7.4 is worse: 1.8 m of free fall.)

**Why:** the first lesson of the chapter is followed, then punished, and it scars the finale's knot cord. Players lose faith in hints, at minute 20.

### 2. [S] ch2: the lowering ledge bump hits every lower
`game/js/ch2.js`, `lowerStep` and `lowerSeq`.

**Measured:**
- 11 of 11 lowers hit "Ow! The ledge!" (−2 trust each, no note text, so the round-1 repeat cap never applies).
- That is true even though the bot brakes at 1.0 m/s, and at 0.7 m/s near the ledge. With a 250–375 ms reaction, release-then-brake overshoots `lv > 1.4`.

**Change:**
- In `lowerStep`, change `this.lv > 1.4` → `this.lv > 2.0`.
- Change `this.adjSoft({ trust: -2 })` → `this.adjSoft({ trust: -2 }, 'she hit the ledge')`.
- Add a one-time warning just above the ledge:
  `if (!this.warned && this.wy < 6.0 && this.wy > 5.3 && this.lv > 1.0) { this.warned = true; SL.say('wren', 'Ledge! Slow!', { at: () => this.wrenHead() }); }`
- In `lowerSeq`, reset it with `this.warned = false` next to `this.bumped = false`.

A player who lets go fully still reaches about 2.8 m/s at the ledge, so the bump still teaches.

**Why:** an unexplained penalty three times in a row in chapter 2 reads as "the game is unfair", right after the first-fall lesson.

### 3. [M] ch9: the climax is mostly read. Put two of its idle stretches back under the player's hand
`game/js/ch9.js`, `beatLower` and `aloneSeq`.

**Measured:** ch9 is 36–41% idle, with the game's two longest idle stretches (37–46 s and 47–60 s). It is less active than the "rest" chapter 8 (6%).

**(a) Lowering.** `beatLower` keeps `this.lock = true` through about 16 s of fade and lines.
- Unlock after the first narration: `this.lock = false; SL.hint('RELEASE lets her down. HOLD brakes.', 6);`
- Run the harness, knot and "Lowering! Slowly!" lines inside `SL.run((function* () { …; this.ritualDone = true; }).call(this), this)`.
- In `lowerStep`, gate the break on the ritual: `if (this.ld >= this.breakAt && this.ritualDone && !this.stopCall)`.
- The knot ritual still comes before the cornice, but it plays while the player works the rope instead of while they wait.

**(b) Held-on path.** "Don't move. Don't pull." is followed by 6 s of animation and 3 lines (60 s idle in run C). Make her climb only while Space is released, using the same idiom as ch10's memories. In the `for (let t = 0; t < 6; …)` loop:
```js
if (I.down) {
  if (!this.pullSaid) { this.pullSaid = true; SL.say('wren', 'Don\'t pull! I\'ve got it!', { at: () => this.wrenHead() }); }
  t -= SL.dt; yield 0; continue;
}
```
Holding still becomes the act.

**Why:** retention risk peaks in the last 10 minutes. The ending's weight should come from the player's hands, as the rest of the game does.

The ch7 tent (45 s before "Would you jump?") has the same shape. It is a chapter conclusion, so I left it.

### 4. [S] ch1: three of the four wishes complete themselves
`game/js/ch1.js`, `beatWishes`.

**Measured:**
- When "Touch the bird!" is said, the launch has left the kite at (10, 13.9) in 3 of 3 probe runs. That is inside the gull ring (12.5±3, 13±1.2, r 3.3), so "It said hello!" fires on the same frame. Full runs: 2 of 3 the same. In run A the launch left the kite low, and the gull took 30 s with an "Up! Pull it up!" nag. So the first wish is either free or a wait, depending on where the launch happens to end.
- The moon took **0.1–1.1 s** in the full runs: the kite keeps climbing from the cloud during the 2.2 s celebration, straight into it.
- The "optional, very high, won't stay" star took 2.2–4.6 s in every run.
- Only the cloud asks for skill (11–12 s).

**Change:**
- Gull: `x: 12.5, y: 13` → `x: 14, y: 19` in the target, and in the bob line `t.x = 14 + Math.sin(SL.time * 0.4) * 3; t.y = 19 + Math.sin(SL.time * 0.7) * 1.2;`.
- Moon: `x: 17, y: 31` → `x: 26, y: 27`.

**Verified for the moon** with a runtime patch: 16.4 s, and it asks for RELEASE (pay out line), which no wish tests today. The star still follows in 4.6 s.

**Why:** the first goal of the game is won before it is read, and the "three wishes" teach only HOLD. The game's own verb, letting go, is never practised before ch1's twist.

### 5. [S] ch4: Wren's calls are a caption flood
`game/js/ch4.js`, `callLoop`: `yield 2.5 + Math.random() * 3`.

**Measured:**
- 22–28 calls per run. With her replies, that is one caption every **3.2–3.8 s for about 3 minutes** (45–62 lines).
- This competes with the gust telegraph that the same button must answer. Runs had 2–5 capsizes.
- `caps >= 2` drew the ch4 knot frayed in all 3 full runs, while its label says "she called it, you followed".

**Change:** `yield 5 + Math.random() * 4` (about 12 calls). The repeat cap on "she felt ignored" (`round-2-play-2.md` #4b) is now in `core.js` `capRepeat`, but that only limits the stat damage. It does not thin the captions.

**Why:** fewer calls make each one a decision (follow or override), instead of noise to tune out.

### 6. [S] ch3 raft: the cramp rescue is followed by a scolding
`game/js/ch3.js`, `swim()` and `beatRaft`.

**Measured:**
- In 3 of 4 runs, 3.4–3.8 s after "It's gone. I can do the rest." comes "I said ON MY OWN." (−2 freedom). The cramp code parks Cal 0.5 m from her, and `nearT` keeps counting.
- In 1 of 4 runs the generic panic rescue also fired during the cramp. Both outcomes played (+5 "you were there", −4 "she got scared"), and two lines landed on the same frame.

**Change:**
- In `swim()`, change `if (this.panic >= 1 && !this.flail)` → `if (this.panic >= 1 && !this.flail && !this.cramp)`. The cramp already has its own fail branch (`'late'`).
- In `beatRaft`, after `this.cramp = false; this.tired = 0; this.conf = 0.55;`, add `nearT = -4;` (about 6 s of grace to drop back).

**Why:** the player did the right thing at the chapter's scariest moment and is told off for it.

### 7. [S] ch5: the 36 s opening. Let the player take the ragged end
`game/js/ch5.js`, beat 0. Replace:
```js
SL.say('narr', 'She holds out the ragged end. You take it.'); yield 3;
```
with:
```js
SL.say('narr', 'She holds out the ragged end.');
SL.hint('Tap Space to take it.', 8);
yield () => I.down; yield () => !I.down;
SL.clearHint();
SL.say('narr', 'You take it.'); yield 1.2;
```
**Measured:** 36 s with no input in all runs, after about 25 s of ch4 knot, logbook and card.

**Why:** it splits the longest idle stretch of the first half. The story pass's best new gesture becomes the player's own. Waiting for the release first means no one walks into the tug already "pulling back".

### 8. [S] Three mechanics answer a press with silence
Round-1 rule: "every press gets feedback". Presses in the full runs with no sound, particles or shake:
- ch6 coil: **80**;
- ch3 hand under her back: **48 of 48** (the water loop only dips 0.15);
- ch9 traverse brace: **43**.

The screenshots show a clear pose change for the ch9 crouch and the ch3 hand. For the ch6 coil, 0.35 s into a hold only a faint glow changes.

**Change:**
- **ch6 `secondUpdate`, coil:**
  - in the hold branch, `if (!this.wasHeld) SL.audio && SL.audio.step(0.6);` (before `this.wasHeld = true`);
  - one tick on the first frame the reach fits: `if (Math.abs(0.3 + this.coil * 0.95 - g) <= 0.15 * SL.assistK() && !this.fitT) { this.fitT = true; SL.audio && SL.audio.tick(); }`;
  - reset `this.fitT = false` on release.
  - This makes the release timing, the chapter's one skill, audible.
- **ch9 `traverseStep`:**
  - a crunch on brace: `if (hold && !this.braceSnd) { this.braceSnd = true; SL.audio && SL.audio.step(0.9); } if (!hold) this.braceSnd = false;`;
  - footsteps while walking, copied from ch7 `walkStep`'s `cph` step line, so stopping is heard too.
- **ch3 `swim()`:** `SL.audio && SL.audio.splash(0.15)` on the rising edge of `sup`.

### 9. [S] ch9 traverse: gusts arrive before the lesson
`game/js/ch9.js`, `beatTraverse`.

`traverseStep` runs during the chapter card and the opening lines. Releasing means walking, and `gustT = 4`, so a player who reads before pressing walks into gusts:
- the screenshot run, which pressed nothing for 12 s, had 3 stumbles ("Dad— please—", −6 trust after the cap) on screen as "See the plumes off the crest?" was still appearing;
- in the bot runs, the first stumble came 0.4 s and 4 s after the plume line (2 of 4 runs).

**Change:**
- First line of `beatTraverse`: `this.event = true;`. This stops walking, gusts and events.
- After the hint: `this.event = false; this.gustT = 3;`.
- Move the plume line from `x: 10` to `x: 1`.

**Why:** the climax chapter should open on a rule the player can read, not on −6 trust they don't understand.

## Also seen (not ranked)
- ch4's knot is drawn frayed (`caps >= 2`) while its label still reads "she called it, you followed" (3 of 3 runs). Give the frayed case its own label.
- ch3: the "she got scared" whisper is drawn across the "I swallowed the lake..." bubble (`fb-3.0-b`).
- Music: ch4's cue (96–100 bpm, density 0.42) is the fastest of the game. ch7 (60) and ch9 (66) rely on the heartbeat layer for stakes. Not checked by ear.
- ch9 dawn after a jump: 47–50 s of dialogue. It is the conclusion and reads well, so I left it.

## Checked and fine
- **No stalls, soft-locks or page errors** in 13 runs (about 3 h of game time), including hold-heavy and silent-tug bots.
- **Rope code:** 17–18 exchanges per full run. Every ask was answerable from the hint; no stray words, no stuck asks.
- **Press feedback** is strong where it matters most: ch4 sailing 96% of presses with sound, ch8 kite 97%, the ch5 tug lean, and the ch9 counterweight tug bar.
- **Choices:** the pill at top centre, window timeouts and the logbook prompt all read cleanly in the screenshots.
- **Not checked:** audio by ear (headless); Assist mode; Firefox/WebKit; real human reading speed (estimated above).
