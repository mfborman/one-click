# Round 2 — Play audit 2: replay value and robustness

Lens: are the four endings reachable by clearly different play styles, does the endings / hint / Chapter select loop pull a
second run, is there a dominant strategy; saves (reload mid-beat, Save & Quit → Continue, blur, held Space across pause,
key-repeat, rapid taps); settings; Space-only menus.

Method: Chromium via Playwright (Firefox and WebKit are not installed, so they were skipped). Every bug below was reproduced in
the real game unless it says "code reading". Four kinds of run:
- reload + Continue at every beat of every chapter (45 beats);
- scripted Space-only menu walks;
- full games ch1 → credits on a virtual clock (about 45x real time), driven by a style bot with smart mechanics and a fixed
  choice policy;
- an offline replay of the logged stat requests under alternative rules (`sim`, which reproduces the real results exactly).

Nothing already fixed in round 1 is repeated here.

**What holds up:**
- Reload + Continue resumes the right chapter and beat in all 45 beats, with no errors and no frozen task.
- Settings persist across reloads, and they can all be changed with Space alone from the title.
- Corrupt-save fallback, key-repeat filtering and same-frame tap/release handling are all correct.

## Full-game results (bot plays ch1 → credits; "clumsy" = random presses, started at ch2 because a random presser can't leave ch1, see fix 5)

| style | choices | trust/freedom at the start of ch 2·4·6·8·10 | ending |
|---|---|---|---|
| protect | always HOLD, fight in ch5, hold on the ridge | 58/44 · 83/46 · 84/22 · 100/24 · 88/17 | Short Rope |
| protect + silent (follows the **Frayed** hint) | as protect, never answers the rope | 58/44 · 76/46 · 77/42 · 90/44 · 90/37 | **Short Rope** |
| free (follows the **Solo** hint) | always WAIT, give in ch5, jump | 46/62 · 71/81 · 91/100 · 100/100 · 100/100 | **Rope Team** |
| balanced | coin-flip | 57/56 · 82/75 · 100/83 · 100/92 · 100/100 | Rope Team |
| protect + clumsy | always HOLD | 50/50 · 55/41 · 61/46 · 34/35 · 25/35 | Frayed |
| clumsy | coin-flip | 50/50 · 41/59 · 42/75 · 3/71 · 8/77 | Free Solo |
| free + clumsy (two runs) | always WAIT | 50/50 · 28/59 · 31/42 · 0/39 · 9/45 — the other run ended 18/87 | Frayed / Free Solo |

How to read the table:
- **Trust reaches 77–100 by ch6, and 86–100 by ch7, for anyone who belays competently.** After that it measures almost nothing.
- So the four endings are a 2×2: *were your choices consistently protective?* × *can you work the rope?* Free Solo and Frayed
  come only from failing the mechanics. For a clumsy player, which of the two you get is partly dexterity: ch4's sailing
  calls cost −2 freedom per miss with no repeat cap (protect run: "she felt ignored" ×11 = −22 freedom in one chapter).
- A competent player gets Rope Team unless *every* choice is protective. Coin-flip choices still end at 100/100. In practice,
  WAITing through choices is the dominant line: each WAIT forgoes at most 3 trust, and trust is capped anyway.
- The hints mislead. Following the Frayed hint gives Short Rope, and following the Solo hint gives Rope Team.

---

## Ranked fixes

### 1. [S] Space-only menus: the release after a hold also counts as "next" — Save & Quit, then hold, wipes the save
`game/js/engine.js` → `SL.Menu` → `m.update`.
`if (!I.down) m.lock = false;` runs before `else if (I.released && !m.lock) m.next();`. So the key-up that ends a hold-select
(or ends the hold that opened this menu) moves the cursor down one row.

**Repro (verified):**
1. Continue a save in ch5 (trust 71, freedom 62, 4 knots). Press Esc, tap, tap, then hold "Save & Quit to title".
2. The title opens with the cursor on **New Game** ("begins again (replaces your save)"), not on Continue.
3. Hold Space, which is the normal "accept the default" reflex. New Game starts, and the ch5 save is overwritten by ch1 beat 0.

The same bug also shows in three other places:
- Chapter select opens on **"II. Belay"**, and an immediate hold starts ch2 (verified).
- Settings opens on **Motion**, and every toggle jumps to the next row.
- Pause → Settings → Back lands on Settings, not Resume.

**Change:**
```js
m.update = function (dt) {
  const fresh = !m.lock;            // the key-up that ends a select, or the hold that opened this menu, is not a "next"
  if (!I.down) m.lock = false;
  if (I.pressed) m.hold = 0;
  if (I.down && !m.lock) { m.hold += dt; if (m.hold >= 0.7) { m.hold = 0; m.lock = true; m.select(); } }
  else if (I.released && fresh) { m.next(); }
  if (!I.down) m.hold = Math.max(0, m.hold - dt * 3);
};
```
**Why:** this is real data loss in the one-button menu, and it happens on the most common path: quit, come back, hold.

### 2. [S] Reload, closing the tab, or Save & Quit mid-beat makes the replayed beat count twice (stats can be farmed)
`game/js/engine.js`. Both `self.onSave = () => SL.store.save(SL.state)` (on `pagehide`) and the Save & Quit item write the
*live* state, while `beat` still points at the start of the beat. Continue then replays the whole beat on top of its own effects.

**Repro (verified):**
1. Open `?debug=1` and run `__game.skipTo(1, 2)`.
2. Let the spool choice time out ("give it to her"). Freedom goes 50 → 58.
3. Reload. The save now holds freedom 58 with beat 2. Continue, and the beat replays: freedom **66**.

The ch1 gull (+2 trust) doubles the same way (verified: trust 52 → reload → 54). So reloading after any good outcome is free stats.
Reloading after a bad one punishes twice for freedom: `capRepeat` only caps trust.

**Change:** resume from the state as it was at the checkpoint.
```js
let beatSave = null;
SL.checkpoint = function (beat) { /* …as now… */ SL.store.save(st); beatSave = JSON.stringify(st); };
SL.saveResume = () => { const s = beatSave ? JSON.parse(beatSave) : SL.state; s.playMs = SL.state.playMs; SL.store.save(s); };
// ChapterScene: self.onSave = SL.saveResume;   Save & Quit: SL.saveResume() instead of SL.store.save(SL.state)
```
Add a browser selftest check: mid-beat `adj`, then `saveResume`, then `load()` should give the stats from the start of the beat.
**Why:** saves must not change outcomes. The `silenceMark` de-dupe ("a replayed beat after a reload") shows replays were
expected, but stat replays were missed.

### 3. [S] Pausing or losing focus with Space held lets go for you: the ch9 climax jumps, and the ch10 last press releases the spool
**Repro (verified):**
- **ch9:** run `skipTo(9, 2)` and lower her until the cornice breaks. Hold Space through the fall ("HOLD to dig in"). Press Esc,
  then Esc again, without releasing Space. Cal **jumps** (`ridgeJump = true`) about 0.5 s later. A window blur does the same.
- **ch10:** run `skipTo(10, 5)`. At "Hold on as long as you like", hold Space, then press Esc, Esc. Isa takes the spool at once.

**Cause:**
- `togglePause()` and `loseFocus()` set `I.down = false` without a keyup.
- Key-repeat keydowns are ignored (`e.repeat`), so a key that is still held is never picked up again.
- ch9 `fallStep` reads `!hold` as letting go, and ch10 `beatLetGo` waits on `!I.down`.

**Change (`engine.js`):**
```js
let heldAtPause = false;
// togglePause — pausing:  heldAtPause = I.down; I.down = false;   resuming:  if (heldAtPause) I.down = true; heldAtPause = false;
// keyup while paused:     if (isSpace(e)) heldAtPause = false;
// keydown:                if (!isSpace(e) || (e.repeat && I.down)) return;   // a repeat while we think the key is up = a hold we lost: take it back
```
**Change (`ch9.js` `fallStep`):** only a real keyup counts as letting go.
```js
if (I.released) this.letGo = true; if (I.pressed) this.letGo = false;
if (!hold && (this.letGo || !this.pressedSince && this.fallT > 3.0)) this.upT += dt; else this.upT = 0;
```
Set `this.letGo = false` in `cornice()` next to `pressedSince`.

**Change (`ch10.js` `beatLetGo`):** use `return I.released;` instead of `return !I.down;`.
**Why:** these are the two presses the whole game builds to. An Alt-Tab, a notification or a pause to breathe must not make them for the player.

### 4. [M] The ending is settled by ch6, two title hints point at the wrong ending, and late Chapter select can't change it
See the table. In three of the four competent runs, nothing after ch6 can cross 55. The exception is protect + silent, at
freedom 42: it could still reach Team from ch7, but only by reversing every later choice. The late levers are small:
- ch9 jump/hold swings trust by 8 and freedom by 10;
- ch9 tell/keep swings trust by 8;
- ch10 has no stat changes at all.

So Chapter select of ch6–X can never give these players a new ending, though the credits invite exactly that.

**(a) [S] Make the hints true.** In `engine.js` `HINTS` and `scenes.js` `HINTS`:
- solo: `'give her all the slack she asks for — even when she falls.'`
- frayed: `'hold her back — and don't be there when she falls.'`

Team and Short are accurate as they are.

**(b) Stop the stats pinning.** In `engine.js` `ChapterScene`, in the beat-0 branch for n = 2…9 (not 10), before the snapshot:
```js
for (const k of SL.STAT_KEYS) SL.state[k] = 50 + (SL.state[k] - 50) * 0.75;
```
Every chapter still counts, but recent ones count most.

Replaying the logged runs under (b), every style keeps its ending, but nothing sits on the rails any more:

| style | ending | trust/freedom (was) | start of ch9 |
|---|---|---|---|
| protect | Short Rope | 58/38 (88/17) | 70/42 |
| protect + silent | Short Rope | 58/43 (90/37) | 64/47 |
| free | Rope Team | 90/76 (100/100) | 75/68 |
| balanced | Rope Team | 92/71 (100/100) | 77/63 |

Every run now reaches the ridge 8–22 points from a threshold, against 40–45 today. Example: replay the balanced run from ch9
with every ridge choice reversed (keep, hold, silence). Under (b) it ends at 70/59, 4 points from Short Rope. Today it ends
at 93/91. A stronger ridge weight would finish the job; that is a design call. Also extend
`SL.capRepeat` (`core.js`) to freedom losses (`(d.freedom || 0) < 0` → 0 after two). This keeps ch4's reflex task from
deciding the freedom axis; the endings are unchanged in the simulation. Update the selftest "freedom and gains untouched" to match.

Re-tune 0.75 with the style bots before shipping.

**Why:** today the replay loop sends players back to the end of the game, and nothing there can change the outcome.

### 5. [S] Loops an imprecise player can't leave: the ch1 and ch10 launches (tappers), and the ch1 wishes (frequent snaps)
`game/js/ch1.js`, `game/js/ch10.js`.

**Launch (`beatLaunch`).** The re-hint only fires after 5 s of *continuous* holding. A steady tapper (hold 0.5 s / release 1 s,
or 1 s / 1 s) stays at a 4 m line **forever**. It had been 80 s with one hint, shown at 16 s, when the test stopped.
Change the wait to:
```js
let heldT = 0, waitT = 0;
yield () => {
  heldT = I.down ? heldT + SL.dt : 0;
  waitT += SL.dt;
  if (heldT > 5 || waitT > 12) {
    heldT = -3; waitT = 0;
    SL.say('wren', 'Let it GO, Dad! Give it string!', { at: () => this.wrenHead() });
    SL.hint('Let go of Space — and keep it let go while the kite pulls', 7);
  }
  return this.rig.kite.len > 9;
};
```

The same stall recurs in **`ch10.js` `beatArrive`**: `yield () => this.rig.kite.len > 10 && this.rig.kite.alt > 6 || this.rig.down`
has no re-hint at all. Verified: the random-press player sat at 4 m for 100 s, after one 6 s hint. Give it the same timed re-hint
(in Wren's or Isa's voice). After 40 s, raise `len` to 10 yourself — this is the epilogue, not a test.

**Wishes (`beatWishes`).** `const tw0 = SL.time` is reset every time the kite snaps and is relaunched. A player who snaps every
15 s (the random-press bot: 5 snaps in 100 s, 0 wishes) never reaches the 40 s ring-widening, so ch1 never ends.
- Use `const tw0 = t.t0 = t.t0 || SL.time;` so the clock survives relaunches.
- After 90 s on a wish, or 6 snaps, auto-complete it ("That's close enough, Dad!").

**Why:** the ch1 loops sit in the game's first two minutes, and the wishes loop defeats the round-1 fix for exactly the players
it was meant for. The ch10 loop sits right before the payoff.

### 6. [S] Chapter select: show what happened last time, and don't silently replace the current save
`game/js/scenes.js` → `mainMenu`, Chapter select item. `game/js/scenes.js` → `CreditsScene`.

**Show the last run.** The list shows only each chapter's subtitle. The credits already summarise every chapter as a knot label
("Sheet bend — she swam to the raft alone"). That is the best replay hook in the game, and it disappears.
- In `CreditsScene`: `SL.store.set('lastRun', { knots: st.knots, end })`.
- In each Chapter select row: `note: ((SL.store.get('lastRun', {}).knots || []).find(k => k.ch === n) || {}).label || SL.chapters[n].sub`.

**Show where each start leads.** Under the list, add a line saying which ending that snapshot was heading for:
`SL.ENDINGS[SL.ending(snap)].name`. Players can then see how far back they need to go (today: ch5 or earlier).

**Warn before replacing a save.** Choosing a chapter overwrites a run in progress without warning. Verified: a run-2 save at
ch VII was replaced by ch II, with no prompt. When `save` exists, set the item note to
`'replaces your save (Chapter ' + SL.ROMAN[save.chapter] + ')'`, matching New Game.

### 7. [S] "Text speed: Slow" gives *less* reading time
`game/js/engine.js` → `SL.say`. Scripts wait fixed times (`yield 2.6`), and a new line from the same speaker kills the old one.
Slower typing therefore eats the reading time.

Measured over 10 dialogue beats (ch1·3·4·5·6·7·8·9·10, about 100 lines), counting lines replaced within about 1 s of finishing typing:
- **Slow:** 11 of 101.
- **Normal:** 4 of 97.
- **Fast:** 2 of 98.

Examples cut at Slow: "I knew the rule. I didn't jump. My hands wouldn't open." (1.3 s) and "...I'm scared, Dad. I don't tell
anyone that. I'm telling you."

**Change:** in `SL.say`, don't kill a same-speaker line until it has been readable for 1.2 s.
```js
for (const l of lines) if (l.who === who && !l.dead) { const minT = l.text.length / l.cps + 1.2; if (l.t >= minT) l.dead = true; else l.expire = minT; }
// updLines:  if (l.expire && l.t > l.expire) l.dead = true;
```
Both lines show for a moment; the existing `placed` logic already stacks anchored captions.

### 8. [S] Reduced motion still flashes the whole screen in the ch9 storm, and ignores a later OS setting (code reading)
- `game/js/ch9.js` `draw`: the random full-screen lightning flash (`rgba(230,235,255, flash*0.35)`) ignores the setting. It is
  the only full-screen flash in the game. Use `if (this.flash > 0 && !SL.settings.reduced)`, and keep the thunder.
  Shake and particles are already reduced, to 25% and 50%.
- `engine.js`: `prefers-reduced-motion` is only read when no settings are stored, and `SL.saveSettings()` stores them on the
  first boot. A player who turns the OS setting on later never gets it. Store a `reducedSet` flag that only the menu toggle
  writes, and while it is unset, take `reduced` from the media query on every boot.

### 9. [S] Enter in the pause menu fires on key-repeat; Space-only players can't reach Settings mid-game
- `engine.js` `m.key`: `else if (e.key === 'Enter') m.select();` has no `!e.repeat` check (found by reading the code).
  Holding Enter in Settings toggles Assist (or Motion) on and off about 30 times a second, and the final state is random.
  Use `else if (e.key === 'Enter' && !e.repeat)`.
- The ch1 struggle hint says "Esc → Settings → Assist". A Space-only (one-switch) player has no Esc. Change it to
  `'Struggling? Assist (Settings — title or Esc) widens every timing window.'`.

### 10. [S] Title, Chapter select: the knot cord draws over the menu help line
`game/js/scenes.js` `TitleScene.draw`. With a save and a 5-row Chapter select, the help text ("tap Space: next · hold Space:
choose", y ≈ 654) and the ▼ arrow sit on the knot cord at `H - 78`. Skip the cord while `menu.title` is set:
`if (save && save.knots && save.knots.length && !menu.title)`.

---

### Notes
- Order to apply: 1 and 2 (data integrity), then 3, 5, 6. Item 4 is the only design change. Re-run the style bots after it.
- **Checked and fine:**
  - blur/visibility pause;
  - audio resume on the next key;
  - settings persistence (Assist ×1.6 windows, text, volume, motion);
  - corrupt save → backup;
  - storage-off notice;
  - rapid taps on menus (25 taps in 1 s, no errors);
  - key-repeat ignored in game and menus;
  - reload during credits (ending recorded, save cleared).
- **Not checked:** Firefox/WebKit (not installed); audio by ear; touch input (the game has none); Assist-on full runs.
