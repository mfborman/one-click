# Round 2 — Story audit 1: intrigue at the seams

Lens: the opening minutes, chapter cards and transitions, the "Previously…" note on Continue, Isa as a mystery, the climax and dawn, and holes left by the round 1 edits.
Read: DESIGN.md (including "Round 1 story pass"), both round-1 story audits, the current ch1–ch10, core.js, engine.js (card, runner, recap, logbook), tug.js and scenes.js. Nothing in `game/` was edited.
Timings below come from the code (`SL.say` hold = 1.1 + len/17 s, 34 cps typing, card on screen 0–4.6 s). I did not play them in a browser.

## Diagnosis
- **The opening hook plays under the chapter card.** Beats start 1.2 s into the 4.6 s card. In ch1 the Kestrel line is fully typed for about 1.5 s, while the player is reading "Line / Wren is five", and then the next line replaces it. The same happens to every chapter's first line. ch10's first line repeats the card word for word.
- **Round 1's reveal ladder works, but it uses up the surprise.** By the ch9 cairn the player knows everything the confession says. After ch9 nothing new is learned about Isa. The ch6 hook ("Every page after it is blank") is never paid off.
- **Chapter closes are strong** (every chapter ends on an open question). **Openings are weaker:** ch4 and ch8 open flat, and ch8 and ch10 repeat their own card.
- **Holes:**
  - Cal lowers Wren down the north side seconds after saying "She went through the cornice. North side."
  - On the keep path, Wren's "Who was?" gets no reaction.
  - "They'll hold." has no antecedent on the put-it-back harness path.
  - Wren plans "Kestrel Ridge. July." at 22 but climbs it at 24.

---

## 1. Give every chapter's first line its own screen (engine.js, chapter runner)
**Current** (`ChapterScene` runner, l.368):
```js
if (beat === 0) { SL.card('Chapter ' + SL.ROMAN[n], def.title, def.sub); yield 1.2; }
```
**Proposed:**
```js
if (beat === 0) { SL.card('Chapter ' + SL.ROMAN[n], def.title, def.sub); yield 3.4; } // the opening line gets its own screen, not the card's
```
**Why:** the card fades from about 3.8 s. Every opening tension line currently types while the player reads the title: ch1 "Two years since Kestrel Ridge…", ch9 "Kestrel Ridge. Three kilometres…", ch4, ch8. The ch1 hook is killed at 4.4 s by the next narrator line, so it is readable for about 1.5 s. During the extra wait the player only sees scenery; ch3's float physics start in the beat, not in setup. The first press in ch1 moves from about 7 s to about 10 s.

## 2. ch1: turn the 30-second hook into an image
**File:** `js/ch1.js` `beatLaunch()` (l.289–292)
**Current:**
```js
SL.say('narr', 'Two years since Kestrel Ridge. You haven\'t held a rope since.');
yield 3.2;
SL.say('narr', 'Spring. The first windy Saturday. You promised.');
yield 2.5;
```
**Proposed:**
```js
SL.say('narr', 'Two years since Kestrel Ridge. You came down with half a rope.');
yield 4.2;
SL.say('narr', 'You haven\'t held one since. Spring. The first windy Saturday. You promised.');
yield 3.4;
```
**Why:** "Kestrel Ridge" is a name, not a question. "Half a rope" is a picture that asks one: where is the other half, and who was on it?
- Round 1's ladder answers it piece by piece. In ch5 the player recognises the ragged end before Wren says "Like something sawed through it". ch9's "half cut through" and "went light" close it.
- The kite string is still "the first rope since", so the core verb carries weight from the first press.
- "You promised." stays, because item 3 cashes it in.

## 3. Isa's final revelation: her last page (ch7 plant, ch10 question, ch10 reveal)
ch6 ends on *"Mum's book stops at Kestrel. Every page after it is blank."* Nothing ever reads that last page, and nothing new is learned about Isa after the cairn. The fix: the last page is the kite. "You promised." in ch1 was a promise to *Isa*.

**a) ch7 `beatTent()`**, after the journal choice (after l.448), add:
```js
SL.say('narr', SL.flag('journal') === 'wren' ? 'She falls asleep with the torch on, the book open at the last page before the blank ones.' : 'You lie awake with it on your chest. You don\'t turn to the last page.'); yield 3.6;
```
**b) ch10 `beatArrive()` l.151.** The current line repeats the card:
`'Thirty years after the kite. The same beach, in winter.'`
Proposed: `'The same beach, in winter. The kite was never your idea.'`

**c) ch10 `beatLetGo()`**, just before the spool line (l.325), add:
```js
SL.say('narr', 'Isa\'s last page, before the blank ones:'); yield 2;
SL.say('isa', '"After Kestrel: a kite for Wren. A red one."', { at: () => [this.calX - 1.2, 3.2 * (this.fs || 1)] }); yield 3.6;
if (this.hasWren) { SL.say('wren', 'I always thought the kite was yours.', { at: () => this.wrenHead() }); yield 2.4; SL.say('cal', 'Hers. I promised her. It took me two years.', { at: () => this.calHead() }); yield 3; }
else { SL.say('cal', '(Hers. I promised her. It took me two years.)', { at: () => this.calHead(), small: true }); yield 3; }
```
**d) ch1 `recap[0]`:** `'Wren is five. You promised her the kite.'` → `'Wren is five. Two years since Kestrel. You promised.'` Otherwise the Continue note contradicts the reveal.

**Why:**
- **It is earned.** Plants already in the game set it up: ch1 "You promised." and "Two years since Kestrel", the red kite and Wren's red coat, ch6 "blank pages", ch7 "the last page", and the ch10 opener. The kite really is red (`#e2574c` in art.js).
- **It is surprising.** It flips the first scene: the whole game began as Cal keeping Isa's last plan.
- **It lands at the right moment.** It comes two lines before "WREN in crayon. Under it, newer: ISA." and the final press, so the kite Isa wanted for Wren passes to the next Isa.
- **It works on every ending.** The man who kept everything tells one more thing out loud.

## 4. ch9: Cal lowers her down the side Isa fell from without a word
**File:** `js/ch9.js` `beatCairn()` (l.428–436)
**Current:** the keep branch ends on the narrator's *"You look at the stones. Her word came up the rope…"* Then both branches go straight to:
```js
SL.say('wren', 'We need to get off this ridge. North side\'s quickest. Lower me down the first bit?', { at: () => this.wrenHead() }); yield 3.6;
```
**Proposed.** In the keep branch, after the narrator line (l.432), add:
```js
SL.say('wren', 'Fine. Tell me at the bottom.', { at: () => this.wrenHead() }); yield 2.4;
```
After the shared "North side's quickest" line, add:
```js
if (SL.flag('toldTruth')) { SL.say('cal', 'North side.', { at: () => this.calHead() }); yield 1.8; SL.say('wren', 'I know. I\'ll test every step.', { at: () => this.wrenHead() }); yield 2.6; }
else { SL.say('narr', 'North side. You open your mouth. The wind gets there first.'); yield 3.4; }
```
**Why:** today, on the told path, Cal has *just* said "She went through the cornice. North side." and agrees without a flicker. On the keep path, Wren asks "Who was?" and moves straight on to logistics. The edit fixes both:
- **Told path:** she is warned and tests the snow (l.136 "Checking the snow. Not rushing it." now pays off), and the cornice goes anyway. The climax is about his choice, not her mistake.
- **Keep path:** he lets her go down the side that killed her mother, in silence, echoing ch7's "The wind fills the silence". "Tell me at the bottom" is a promise that the dawn keeps (`SL.dawnLines` "...Yes."). The next minute plays as dread, so the keep path lands as a choice with weight.

## 5. ch9: "They'll hold." has nothing to hold on the put-it-back path (round 1 regression)
**File:** `js/ch9.js` `beatLower()` (l.445–446)
**Current:**
```js
SL.say('wren', SL.flag('gaveHarness') ? 'Mum\'s harness. My bar-tacks. Check them?' : 'I took Mum\'s harness from the attic. I didn\'t ask.', { at: () => this.wrenHead() }); yield 2.8;
SL.say('cal', 'They\'ll hold.', { at: () => this.calHead() }); yield 1.8;
```
**Proposed** (else text only; Cal's line stays):
```js
'Mum\'s harness. From the attic. I learned bar-tacks off a video.'
```
**Why:**
- In the else branch "They" refers to nothing.
- The harness Cal shut in the attic still has the dental-floss strap from ch5, so "They'll hold." reads as Cal not looking.
- With the edit, both branches keep the irony two seconds before the cornice.
- The put-it-back path gets its sting: the note would have said "Ask me how", and she learned from a video instead.

## 6. ch8/ch9 timeline, and a fresh opening for ch8
**Current:**
- ch7 (Wren 19): "Kestrel Ridge. Next summer."
- ch8 (Wren 22): the call says "Kestrel Ridge. July.", and the logbook remembers "Kestrel Ridge. July."
- ch9 sub: `'Wren is twenty-four. Her mother\'s ridge.'`; recap[0]: `'Wren is twenty-four. Kestrel Ridge, a storm coming.'`
- ch8 `beatFly` l.199: `'Wren is twenty-two. Edinburgh, then the Highlands, then everywhere.'` This repeats the card.

**Proposed:**
- ch9 sub → `'Wren is twenty-three. Her mother\'s ridge.'`
- ch9 recap[0] → `'Wren is twenty-three. Kestrel Ridge. She doesn\'t know.'`
- DESIGN.md table: 24 → 23.
- ch8 l.199 → `'Edinburgh, then the Highlands, then everywhere. She hasn\'t said "Kestrel" since the glacier.'`

**Why:**
- A "July" announced at 22 can't be climbed at 24. At 23, Isa's death (Wren was 3) is exactly twenty years back, so l.253 "Twenty years ago that word came up a rope to you" becomes literal.
- The new ch8 opener drops the age the card just showed. It opens on a silence that explains why "next summer" never happened. The call then breaks the silence ("I'm doing it. Kestrel Ridge. July."), so ch8 opens on a held breath and closes on "July."

## 7. ch9 fall: let the cairn choice speak at the moment of the press
**File:** `js/ch9.js` `echo()` (l.155–162). Today Isa's rule plays at 1.6 s and the ch7 tent answer at 3.8 s.
**Add at the end of `echo()`:**
```js
yield 2.2; if (this.mode !== 'fall' || !SL.flag('toldTruth')) return;
SL.say('wren', '(Don\'t do it twice.)', { small: true });
```
**Why:**
- The confession is the game's biggest story choice, but the decision window only quotes the ch7 tent choice.
- Wren's request from ten minutes ago lands at about 6 s. That is inside the window: holding drags at 0.09/s, so `heldOn` needs about 11 s.
- Told players hear three voices build: Isa, their own tent answer, then their daughter. Keep players hear only the past, and that absence is the cost.

## 8. ch4 opens flat after ch3's biggest hook
**File:** `js/ch4.js` `beatRig()` (l.185)
**Current:**
```js
SL.say('narr', 'Saturday. The sailing club. Wren has been on the tiller all summer.'); yield 3;
```
**Add after it:**
```js
SL.say('narr', 'Since the raft she hasn\'t asked about her mum. Not once. You keep waiting.'); yield 3.4;
```
**Why:** ch3 closes on "I was the other end". ch4 then runs six minutes of racing with no Isa thread until the harbour. This one line keeps the question alive across the seam. The chapter now opens on Cal waiting and closes when she finally asks "Were you there? When Mum fell?"

## 9. The "Previously…" note on Continue: name the open question, not the place
`scenes.js` shows `'Chapter N — ' + recap[beat]`. A returning player reads this one line before anything else. Replace these entries in each chapter's `recap:` array:
- ch2[2] `'Rope telephone: her mother\'s code.'` → `'Rope telephone: her mother\'s code. One word has no meaning.'`
- ch3[4] `'Sunset on the raft.'` → `'Sunset on the raft. She has a question about her mum.'`
- ch4[4] `'Back at the harbour, in towels.'` → `'Back at the harbour. Your hands won\'t stop shaking.'`
- ch5[2] `'After the argument.'` → `'After the argument. Isa\'s rope on the floor, ragged end up.'`
- ch7[4] `'Night in the tent. Isa\'s journal.'` → `'Night in the tent. Isa\'s journal, and her rule.'`
- ch8[3] `'The tide coming in.'` → `'The tide coming in. Kestrel Ridge. July.'`
- ch9[1] `'Isa\'s cairn.'` → `'Isa\'s cairn. Wren wants to know what happened here.'`
- ch9[2] `'Descending the north side. Lowering Wren.'` → `'Lowering Wren down the north side. Where Isa fell.'`

(ch1[0] and ch9[0] are covered in items 3 and 6.) **Why:** the current notes restate places; the new ones hand back the tension the player left with. Only new checkpoints pick these up, because the recap is stored in the save.

## 10. ch9 cairn: pay off Isa's knot
**File:** `js/ch9.js` `beatCairn()` (l.408–409)
**Current:**
```js
SL.say('narr', 'A small stack of stones. A faded orange sling, still knotted.'); yield 3.6;
SL.say('wren', 'Hi, Mum.', { at: () => this.wrenHead() }); yield 2.4;
```
**Proposed:**
```js
SL.say('narr', 'A small stack of stones. A faded orange sling, tied in a figure eight.'); yield 3.6;
SL.say('wren', 'Mum\'s knot. Never ever. ...Hi, Mum.', { at: () => this.wrenHead() }); yield 3.2;
```
**Why:** DESIGN names three things that keep Isa present: her silhouette, her journal and her knot. Ch2 sets up the knot: "Figure eight. Your mum's knot. It doesn't come undone." / "Never ever?" / "Never ever." It is never named again. At the cairn it says that the knot held for twenty years: what failed was the rope, and the holding. Seconds later the confession (or the narrator) says the same about Cal's hands.

---

### Checked and fine
- Ages and years: ch1 "Two years", ch2 "five years", ch5 "Twelve years", and ch10 "thirty" (×3) are all consistent.
- The raft lie, `otherEnd`, all 12 dawn paths and the ch5 line "With you. Before me." agree with the ch7 "first year" story.
- The journal is the ch2 rope-bag notebook ("rope code's at the back"), and the cairn entry matches ch7.

### Optional, minor
In ch6, "Mum's book" (l.542, the crux beta) and ch5's "Isa's guidebook" read as two different books. To make the ch6 hook point clearly at the journal, change l.610 to `'Mum\'s journal stops at Kestrel. Every page after it is blank.'`
