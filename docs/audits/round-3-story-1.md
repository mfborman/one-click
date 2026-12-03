# Round 3 — Story audit 1: do the four endings land?

Lens: for each style ending, the full ch9 dawn → ch10 → credits text, checked against the choices a player of that style makes.
Read: DESIGN.md (all Round sections, including the Round 3 story pass already applied from `round-3-story-2.md`), the round 1–3 story audits,
the current `ch9.js`, `ch10.js`, `core.js` (ENDL, dawnLines), `scenes.js` (credits) and `engine.js` (runner, logbook). Nothing in `game/` was edited.

**How it was traced:** Playwright on `?debug=1`. A state was set per style (trust/freedom, `ridgeJump`, `toldTruth`, `jumpAnswer`, `tugHere`,
`tugSilence`, `kept`, silences), then `skipTo(9, 4)` (dawn), the logbook was closed, then `skipTo(10, 2)` through to the credits, with
`SL.say` and `SL.choice` logged. Profiles: Short (held, kept, said "hold on" in the tent, sent HERE), Team (jumped, told, quiet tent, sent HERE),
Frayed (held, kept, silent ×4), Solo (jumped, told, silent ×4). All four reached their credits with no errors. There are no stat changes in
ch10 and no drift after ch IX, so the ending is already fixed when the ch9 dawn starts.

## Verdict per ending
- **Short Rope lands best.** "Every day. ...Don't make her." → "Both hands, Isa." / "Wren. Let her run." → "It used to be yours." This mirrors
  the hold style without stats. The ch9 dawn still ends "She's already looking at the next ridge", which points away from "Top-rope only".
- **Rope Team** escalates well ("Higher than the house" → squeeze → "Here."), but the Isa-laughing coda follows the final line, and the run
  ends on a logbook page whose pencil line is the walk's regret.
- **Frayed** has the strongest final image (the kite gone, hands "still"), but a hold player who picks "write back tonight" never hears about
  it again, and the credits then say "You never answered."
- **Free Solo** reflects the silence well (dawn count, handover quote, credits). Its final caption covers the two figures it describes (screenshot).
- **The spool release is the right last act for all four, but it isn't the last press.** A knot ceremony and a logbook page that needs a
  Space press come after it. How long you held the spool, the last measure of play style in the game, is never read (`gripT` is only in `dbg`).

## Edits, ranked

### 1. Let the release be the last press: the ch10 logbook page closes itself
**File:** `engine.js` `SL.logbook` (the `while (true)` loop) and `drawLogbook` (the prompt pill), plus `ch10.js` `logbook()` l.377
**Current:** after the release, the knot ceremony, then a page that waits for "Space — finish the page" / "Space — close the logbook".
Traced last pages: Team ends on the pencil line *"The little one said she'd go higher than the moon. I said nothing. Again."*, Solo on
*"She said eight thousand metres. I said nothing. I took her arm."* One silence gives *"Said nothing once… Every one of them came back today."*
**Replace:**
- loop, before the press check: `if (n === 10) { if (logShow.w >= logShow.total && (logShow.idle = (logShow.idle || 0) + SL.rdt) > 4) break; continue; } // the last page closes itself: the spool release stays the last press`
- pencil line: `if (L.silent.length && n < 10)` (then the mood line "That's the last of the rope." always closes the page)
- pill: `if (!L.closing && L.t > 0.8 && L.n !== 10)`
- ch10 l.377: `sil === 1 ? 'Said nothing once, when it counted. It came back today.' : sil ? …`

**Why:** The game's thesis is "forty minutes of hold become one release". At present the last thing the player does is tap to dismiss
bookkeeping, and two endings close on a regret written in pencil. With this edit the page still writes itself and ends on "That's the last of the rope.".

### 2. ch9 dawn: the last line points at the ending the player has earned
**File:** `ch9.js` `beatDawn` l.494
**Current:** `'Below you, the whole range. She\'s already looking at the next ridge.'` (all four endings)
**Replace:**
```js
SL.say('narr', { team: 'Below you, the whole range. She\'s already looking at the next ridge.', short: 'Below you, the whole range. She looks at it a long time. Then at you.', solo: 'Below you, the whole range. She\'s already picked the next ridge. She doesn\'t ask.', frayed: 'Below you, the whole range. She coils the rope before you\'re up. Her end, then yours.' }[SL.ending(SL.state)]); yield 3.6;
```
**Why:** This is the seam into ch10, and the ending is already decided here. Short's "Then at you" plants "Top-rope only". In Solo,
"She doesn't ask" follows directly from "I counted. Four times." In Frayed, the coiled rope is the image the credits name ("The rope wore through").

### 3. The last knot remembers how long you held on
**File:** `ch10.js` `beatLetGo` l.369
**Current:** `e === 'frayed' ? 'No knot — the line ran out' : 'Slipped knot — let go'`
**Replace:** `e === 'frayed' ? 'No knot — the line ran out' : this.gripT > 14 ? 'Slipped knot — held to the last, then let go' : this.gripT < 3 ? 'Slipped knot — let go when asked' : 'Slipped knot — let go'`
**Why:** The final press measures style. Hold players hear Wren's nudge and Isa's rule, and let-go players release at once. Nothing records
it. The label shows in the knot ceremony, as the last row of the credits list, and in Chapter select. This adds no extra time after the release.

### 4. Frayed: the kite goes to her, and "write back tonight" is paid off
**File:** `ch10.js` `beatLetGo` l.361 and fin l.366
**Current:** `'The kite goes up and up, line and all, until it is just a mark on the sky. Then not even that.'` /
`frayed: 'Your hands are empty. For the first time in a long time, they\'re still.'`
**Replace:** `'The kite goes up and up, line and all, toward her mountains. Then not even that.'` /
`frayed: SL.flag('wroteBack') ? 'Your hands are empty. Still, for once. Tonight they\'ll write to her.' : 'Your hands are empty. For the first time in a long time, they\'re still.'`
**Why:** RELEASE means "the line goes to them" everywhere else, and here it was only a loss. `wroteBack` is set and never read. The hold
style is exactly the player who HOLDs "write back tonight", so the last caption has to remember it, especially before a credits line that says "You never answered."

### 5. The ending's last line has to be last: move the Isa-laughing coda before it
**File:** `ch10.js` `beatLetGo` l.367–368
**Current (Team trace):** `"Here."` → `Nobody tells her "not too high." Not even you.` → `Somewhere up there, Isa is laughing into the wind.`
**Replace:** move `if (SL.flag('kept') && SL.flag('kept').includes('laugh')) { … yield 3.6; }` above `SL.state.flags.ending = e;`
(after the squeeze), so the per-ending `fin` is the last caption on every path.
**Why:** Each ending has one written last line ("It used to be yours.", "they're still."). A coda after it turns the strongest line
into the second-to-last one. After the squeeze, Isa laughing follows Isa's own word, "Here."

### 6. The final caption covers the final image
**File:** `ch10.js` `update` l.77
**Current:** `cam.target((minX + maxX) / 2, Math.max(H / 2 / ppm - 1.6, ty / 2 + 1), ppm);`
**Replace:** `cam.target((minX + maxX) / 2, Math.max(H / 2 / ppm - (this.phase === 'letgo' || this.phase === 'grip' ? 4.5 : 1.6), ty / 2 + 1), ppm);`
**Why:** Screenshot, Solo, 4.5 s after the release: the narr bar ("…and you hold her hand.") sits right over both figures at y≈600–650.
The squeeze, the hovering hand and the empty hands are all bottom-of-frame images under bottom-of-frame captions. In this beat the `ty/2+1`
floor (which keeps the kite in frame) wins, so the ground lifts by about 50 px. Check in Playwright that the kite stays in frame.

### 7. The same silence is quoted twice, on the walk and at the handover
**File:** `ch10.js` `beatWalk` l.276
**Current:** `const sils = SL.silences();`
**Replace:** `const sils = SL.silences(0, 9);`
**Why:** Team trace, with one silence in ch1–9 and a WAIT on the walk: Wren says "When I wanted the spool, you just looked at the sea."
on the walk and again about 90 s later at the handover (`last = SL.silences(0, 9).pop()` is the same entry). With the filter, the walk
quotes the first silence only when there are at least two, so the handover always gets a different one.

### 8. "I kept all of it" contradicts the ch8 rule that the line holds three
**File:** `ch10.js` `beatReel` l.294
**Current:** `'All of it. I kept all of it.'`
**Replace:** `'Not all of it. The parts that mattered.'`
**Why:** In ch8 the player chose which three memories to keep and watched the rest drift off. Frayed trace (one kept): "All of it" erases
that choice, just before the quiet beat plays back the kept ones.

## Not ranked
- **Free Solo, the hand:** the fin says "you hold her hand", but in `draw` `holder === 'wren'` takes Wren's right hand for the spool before
  `wrenHand` is checked, and Cal's hand hangs at his side. Either give Wren `hL: [this.calX - 0.1 * f, 1.0 * f]` and stand her about 0.6 m
  from Cal in this beat, or change the text to match the picture. The caption currently covers it anyway (#6).
- Checked and fine: all 12 dawn paths agree with the ch10 lines. `oldPromise` now fixes the Team contradiction. `last` is filtered to ch1–9.
  Credits lines differ per `tugHere`/`tugSilence`. The 14 s nudge (Isa's rule) reads as a reproach on held paths and as an echo on jumped
  ones, and both work.
