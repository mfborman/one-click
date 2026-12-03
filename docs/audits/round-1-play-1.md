# Round 1 — Play audit 1: retention in the first 15 minutes

Lens: title appeal, first 60 s, onboarding (hold vs release), press feedback, text readability, quit/confusion points in ch1–3.
Method: Playwright, real time (no `?debug`), `__game.skipTo(n, beat)`, screenshots looked at frame by frame, plus scripted
player archetypes (always-hold, tapper, alternating 1 s/1 s, "reactive" with 400 ms reaction, hint-follower, skilled).
Each fix marked *verified* was patched into a scratch copy of `game/`, re-played, and checked against `node selftest.js` (41/41).

**What already works:** the title is beautiful and fully usable with Space alone. The first press comes about 7 s after New Game, which is fast.
Hint-followers get the kite up in about 22 s. Whispers ("she felt held back") give good, readable feedback on the hidden stats.

---

## Ranked fixes (most impact first)

### 1. [S] Ch1 "give her the spool": holding her can never work (bug), so the fix below is needed — *verified*
`game/js/ch1.js` → `updWren()`, `mode === 'wren'` branch.
Cal chases her with `calX += clamp(gap*2.2, …)` toward `wx - 0.7`. While she runs (about 1.8 m/s at T≈13), the steady gap is
0.7 + 1.8/2.2 ≈ **1.5 m**. But `reach` needs **< 0.9 m**, so `holdHer && reach` is never true.
Measured: holding *before* every gust still gave **5 falls, trust 50→30 and freedom −9 ("squashing me")** in one beat. The hint says "HOLD — hold on to her".
The player does exactly that, and gets punished both ways about 5 minutes into the game. This is the biggest quit risk.
**Change:** `const gap = this.wx - (this.holdHer ? 0.35 : 0.7) - this.calX; this.calX += SL.clamp(gap * (this.holdHer ? 8 : 2.2), -1, this.holdHer ? 6 : 3.4) * dt;`
Result: 0 falls when you hold through gusts. The "squashing" cost still applies when you hold in calm air, so the two-sided tension stays.

### 2. [S] Kite snaps can't be reacted to; give a fixed reaction window — *verified*
`game/js/sim.js` → `SL.Kite.step()`: `this.over += dt * (1 + (this.T - this.Tsnap) / 10)` and `over > 0.5`.
When you hold in a gust, T jumps 12→63 in about 0.3 s, so the line snaps about 0.12 s after the line turns red. The red-line warning in `KiteRig.draw` is useless.
Measured: a reactive player (lets go 400 ms after red) **snapped 6 times in 120 s, trust 50→38, never reached the gull**.
A 1 s hold / 1 s release player snapped 9 times in 150 s (trust 50→32), and heard "I tied a spare. Bring it back, love." 9 times.
**Change:** `if (this.T > this.Tsnap) this.over += dt; else this.over = Math.max(0, this.over - dt * 2); if (this.over > 0.6) …`
Result: the same reactive player had **0 snaps, reached the gull, trust 52**. Selftest still passes ("kite snaps when reeled hard in a 14 m/s gust").
ch8's fragile kite gets the same fair window.

### 3. [S] The first story choice is unreadable: choice UI is drawn on top of the caption — *verified*
`game/js/engine.js` → `drawGesture()` places the ring at the world anchor (`[calX, 2.4]`, `[calX, 3.2]`). The caption sits at the same anchor (`wrenHead`).
In ch1 "Can I hold it? By myself? Pleeease?" + "HOLD · keep the line / give it to her · WAIT", the words overprint each other.
The same happens with "When I'm big… Higher than the moon." + "hold her tighter / let her dream".
**Change:** draw every choice at a fixed spot (top centre) on a dark backing pill:
`const x = W / 2, y = 96;` followed by `rr(c, x - 330, y - 44, 660, 88, 44)` filled `rgba(10,12,20,0.8)`, before the arcs. Players learn "choices live here".
In `drawLines`, also add that rect to `placed` (see #4) while `SL.gestureActive()`.

### 4. [S] Two speakers' captions overlap each other — *verified*
`game/js/engine.js` → `drawLines()`. Anchored captions have no collision check.
Seen at the start of ch1 wishes (Cal "Watch the water…" over Wren "Touch the bird!"), the ch2 tie-in, and the ch2 code ("Rope telephone!" over "SAFE is three short tugs…" just as the first answer timer starts).
**Change:** keep `const placed = []`. After computing an anchored `x, y`:
`for (const r of placed) if (x < r.x + r.w && x + bw > r.x && y < r.y + r.h + 6 && y + bh + 6 > r.y) y = r.y - bh - 8 >= 14 ? r.y - bh - 8 : r.y + r.h + 8;`
Then push `{x, y, w: bw, h: bh}`. Both lines are readable afterwards.

### 5. [S] Ch3 opens with a near-drowning the player can't prevent, then penalises doing what the hint says — *verified*
`game/js/ch3.js` → `beatFloat()` / `swim()`.
`this.active = true` starts the float physics during 7 s of intro lines. Cal starts out of reach: `|cx - wx - 0.3| = 1.4 > 1.2`.
So Wren goes under at about 4 s ("DAD—" / "I swallowed the lake…", **trust −4**) **even if Space is held from frame 1**, before any instruction appears.
Then holding as the hint says ("HOLD Space — your hand under her back") fires 4 `overCheck` nags in 5 s (**freedom −8**).
"I had it, Dad!" even fires *during* the rescue (`forceHold`).
**Change:**
- In `beatFloat` start, add `this.cx = this.wx - 0.3; this.forceHold = true;`.
- Set `this.forceHold = false;` right after the HOLD hint.
- In `swim()`, change the overCheck condition to `sup && !this.forceHold && …`.
- Make the first nag wait 3 s instead of 1.4 s.
- Label the unexplained blue ring: in `drawBreath`, add `fillText('breath', p[0] + 36, p[1] + 28)` while `showPanic`.
Result: a hint-follower has 0 forced rescues.

### 6. [M] Gust warnings are invisible at the zoom the wish targets force
`game/js/ch1.js` → `SL.Beach.drawBack()`, wind-event loop.
Gusts only show as darker patches on the sea. Once the camera pulls back for the cloud/moon (ppm 13–20), the sea is a 55–70 px strip under the dune-grass foreground, about 600 px below the kite the player is watching.
Screenshot taken 1.9 s before a gust: no visible cue at all. "Read the gusts" is ch1's core skill.
**Change:** for **approaching** gusts only (`x1 < calX`), also draw a full-height soft vertical band in the sky over `[x0, x1]`. Ramp its alpha from 0.10 to 0.25 as `wind.ahead(0).d` falls below 2 s, and add 10–16 white streaks moving with it.
Also flutter the kite tail about 1 s before arrival (the audio `pre` swell already exists). I prototyped streaks alone and they were too subtle, and they also lit gusts that had already passed; you need the band and the approaching-only filter.
In `drawFront`, lower the grass height (`h = 40 + …`) when `cam.ppm < 25` so the water band stays visible.

### 7. [S] Soft-locks for "hold forever" players
- **Ch1 `beatLaunch`:** `yield () => this.rig.kite.len > 9`. Measured: a player who keeps holding sits at len 4 **forever**, because the "Let go…" hint lasts only 7 s and nothing repeats.
  **Change:** replace it with a loop. If `I.down` has been continuous for more than 5 s, have Wren say "Let it GO, Dad! Give it string!" and re-show the hint.
- **Ch3 `beatFloat`** has the same pattern: `conf` grows only while unsupported, and after 4 nags there is silence.
  **Change:** re-hint "Let go — she floats alone. Hold again if her breath ring turns red" after more than 8 s of continuous holding.

### 8. [S] Ch1 scripted moments snap the kite unfairly
`game/js/ch1.js`:
- **(a) Relaunch:** `launchSeq` tells you "HOLD Space — pull the line as she throws". A relaunch into a live gust snapped 0.3 s later ("Not again!").
  **Change:** after `this.rig.launch(...)`, add `this.graceT = SL.time + 2.5`. In `update()`, use `if (this.safe || SL.time < (this.graceT || 0)) k.Tsnap = 999;`.
- **(b) Star:** the kite snapped during the post-moon dialogue. The optional star then played "Dad! A STAR!… Touch it before it goes!" and 0.4 s later "It went away…", so the mastery beat is wasted.
  **Change:**
  - Set `this.safe = true` before "The moon. Not bad for a Saturday."
  - At the top of `beatStar`, add `if (this.rig.kite.snapped || this.rig.down) yield* this.fetchRelaunch();`.
  - Set `this.safe = false` right after its hint.

### 9. [S] Repeated-failure loops shame the player and lock in the ending
`game/js/ch1.js`:
- Every snap costs trust −2 with no cap (`onSnap`), and every spool fall costs −4.
- Each snap replays an identical ~13 s fetch-and-relaunch cutscene.
- No wish target ever times out.
A struggling first-timer can leave ch1 at trust 15–30. That all but locks them into Frayed/Free Solo by minute 6 for a skill problem, not a choice, and the logbook then says "Snapped the line 9 times."
**Change:**
- `if (this.snaps <= 2) this.adjSoft({ trust: -2 });`
- Make spool falls cost `this.falls <= 2 ? -4 : -1`.
- From the 2nd snap on, put the spare kite at Wren's feet (`this.rig.gx = this.wx + 0.5`) so the fetch walk is skipped.
- After 40 s on one wish, grow `t.r` by up to 60% (the dashed ring visibly widens) and have Wren say "Closer! That's close enough!".
- After the 3rd snap, have Cal hint once: "Esc → Settings → Assist widens every timing window." Assist currently exists but is never offered to someone who is struggling.

### 10. [S] Pause screen: captions, hint and help text show through (the known "progress is saved" overlap)
`game/js/engine.js` → `step()` / `drawPause()`.
Pause only dims with 0.72 alpha over everything else, so:
- "Chapter I · progress is saved at every checkpoint" (H−30) prints on top of the hint pill;
- the knot cord (H−80) runs through the dimmed bottom caption;
- "tap Space: next · hold Space: choose" prints over Wren's anchored caption.
**Change:** in `step()`, use `if (!paused) { drawLines(ctx); drawGesture(ctx); }`, and in `drawOverlay` draw the hint only when `!paused`. Optionally raise the pause dim to 0.85.

### 11. [S] Title: the kite (the game's emblem) is off-screen 79% of the time — *verified*
`game/js/scenes.js` → `TitleScene`. With `len` up to 26 and the elevation reaching 1.3 rad, the kite sits above the top edge in 79% of frames over 30 s. Only the line and tail bows show.
**Change:**
- Use `const kite = new SL.Kite(0, 1.1); kite.maxLen = 24; kite.len = 22; …`.
- After `kite.step(...)`, add `if (kite.th > 0.7) { kite.th = 0.7; kite.place(); }`.
Result: 0% off-screen. The kite rides just right of the "K" (x 875–921, y 133–210), and the line runs from Cal's hands up through the menu, so the title composition tells the whole premise.
(Capping `maxLen` to 18 instead lands the kite on the logo; don't.)

### 12. [S] First-minute hook: give the opening line some stakes
`game/js/ch1.js` → `beatLaunch`: `'Spring. The first windy Saturday. You promised.'`
For the first ~5 minutes the only sign that Isa is missing is an optional star line. Seed the absence in the first 3 s without spoiling the ch3 "she fell" reveal:
`'Spring. Two years of just the two of you. The first windy Saturday — and you promised.'`
Also give the logbook prompt (`'Space — close the logbook'`, alpha 0.3–0.8 on dark grass) a backing pill like the hints, so players don't sit wondering how to continue.

---

### Notes
- Order to apply: 1, 2, 3+4 (both in engine.js), then 5. Those five remove every *unavoidable* penalty and every illegible screen in the first 15 minutes. #6 is the only [M].
- `core.js` and `tug.js` were edited by another agent during this audit. Every reference above is a function name plus a quoted code string (all confirmed present at the time of writing), not a line number.
- Not checked: Firefox/Safari, audio by ear, ch2 beats 3–5 and ch3 beats 1–4 beyond spot screenshots, and timing with Assist on.
