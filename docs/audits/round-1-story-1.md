# Round 1 — Story audit 1: Intrigue & Mystery

Lens: does the story pull the player forward? Covers the central question (Kestrel Ridge and what Cal is hiding), clues, reveals, chapter-end hooks, dramatic irony and the payoff.
Read: DESIGN.md, ch1–ch10, core.js (endings), engine.js (logbook, silences), tug.js. Nothing in `game/` was edited.

## Diagnosis

- **The player is Cal, but Cal's secret is kept from the player until ch9.** Wren's questions (ch1 "...Something like that.", ch2 "Then why did—", ch3 "Sometimes there's nobody on the other end.") read as sad backstory. They don't create suspense, because nothing tells the player that Cal is hiding anything. So there is no dramatic irony for six chapters.
- **One branch never answers the central question.** At the cairn, "keep it to yourself" gives only "The weather turned. That's all." Neither the player nor Wren ever learns what happened. The climax line "Twenty years ago that word came up a rope to you" is never explained on any path.
- **The threads are planted well, but the confession doesn't use them.** These all work: the HERE word (ch2 → ch7 → ch9 → ending lines), the rule (ch7 → ch9 echo → ch10 grip), the shaking hands (ch4, and ch6's "Something older"), and "nobody on the other end" (ch3). The ch9 confession picks up none of them.
- **Some planted objects never pay off.** Isa's harness (ch5) only comes back as a ch8 lantern. The attic rope has no history: where it came from, and why it is in the attic. DESIGN says `sawHarness` feeds ch7 dialogue, but nothing reads it.
- **Flat stretches with no open question:** all of ch4 (Isa is never mentioned), the end of ch6 (Edinburgh), and the ch8 lanterns (a pure recap, with nothing new about Kestrel).
- **Chapter-end hooks today:** ch1 fair · ch2 strong · ch3 strong · **ch4 none** · ch5 only if `sawMap` · **ch6 weak** · ch7 strong · ch8 strong (dread) · ch9 resolves · ch10 closes.

The edits below build a reveal ladder. **Ch1:** Kestrel is named. **Ch3:** Cal was on the other end (the player learns it, Wren doesn't). **Ch4:** Wren asks "Were you there?". **Ch5:** the rope came home sawn. **Ch7:** the rule, and "Did you jump?". **Ch8:** "the rope going light". **Ch9:** the full truth, including her word coming up the rope. **Ch10:** Cal says "Here."
Speaker anchors (`{ at: ... }`) should copy the neighbouring lines in each beat.

---

## 1. ch3 — Cal's logbook admits the lie (start the dramatic irony)
**File:** `js/ch3.js` `logbook()` (~l.343). The raft line at l.333 stays as it is.

Current (third ink line; the logbook shows at most 3 ink lines because of `slice(0,3)`):
```js
F.caughtJump ? 'Caught her off the raft. She says she could have come up herself.' : 'Didn\'t catch her off the raft. She came up on her own.',
```
Proposed (replace that third line):
```js
'Told her there was nobody on the other end of the rope. I was the other end.',
```
**Why:** This is the hinge. In Cal's own hand, the page tells the player what Cal won't tell his daughter. Wren's sweet "I'll always be on the other end" (the `remember` line) now sits right under it. From here on, every Isa question in ch4–ch8 is something the player knows more about than Wren. The question changes from "what happened?" to "what did Cal do?" The caught-jump fact is still in the whispers and the knot label.

## 2. ch9 — The cairn confession pays off every thread
**File:** `js/ch9.js` `beatCairn()`, the `release` branch (l.405–409).

Current:
```js
SL.say('cal', 'She went through the cornice. On the north side.'); yield 3.2;
SL.say('cal', 'I was supposed to jump. Off the other side. I knew the rule.'); yield 3.6;
SL.say('cal', 'I held on instead. I couldn\'t let go. The rope ran over the edge of the cornice and...'); yield 4.4;
SL.say('wren', 'Dad.'); yield 1.8;
SL.say('cal', 'Twenty years I\'ve been holding on to things.'); yield 3;
```
Proposed:
```js
SL.say('cal', 'She went through the cornice. North side.'); yield 3;
SL.say('cal', 'I told you nobody was on the other end. I was the other end.'); yield 3.6;
SL.say('cal', 'I knew the rule. I didn\'t jump. My hands wouldn\'t open.'); yield 3.6;
SL.say('cal', 'She sent her word up the rope. Short, short, long.'); yield 3.4;
SL.say('cal', 'Then the rope ran over the edge. And went light.'); yield 3.4;
SL.say('wren', 'Dad.'); yield 1.8;
SL.say('cal', 'Twenty years I\'ve been holding on to things.'); yield 3;
```
**Why:** In one breath the confession closes four things:
- the ch3 lie
- the hands that "wouldn't open" (ch4, ch6 "Something older")
- the sawn rope (edit 6)
- Isa's word, which Cal deflected in ch2 and "explained" in ch7

The new HERE detail is the one piece the player could not fully guess. It also changes the climax: when Wren tugs short-short-long over the crest ten minutes later, the player knows the last time that word came up a rope, Cal's hands stayed shut. It also gives "Twenty years ago that word came up a rope to you" (l.242) its meaning.

## 3. ch9 — The "keep it" path still gives the player the truth, and Wren gets it at dawn
**File:** `js/ch9.js` `beatCairn()` else-branch (l.413–415) and `beatDawn()` (l.449–455).

Current (cairn, keep):
```js
SL.say('cal', 'The weather turned. That\'s all.'); yield 2.6;
SL.say('wren', 'That\'s never all. You never tell me anything about that day.'); yield 3.4;
```
Add after them:
```js
SL.say('narr', 'Not all. Her word came up the rope. Your hands wouldn\'t open. Then the rope went light.'); yield 4.4;
```
Then Wren's existing line ("North side's quickest. Lower me down the first bit?") lands as pure dread: the player knows which side the cornice is on, and she doesn't.

Current (dawn): the `jumped` branch ends on Wren's "...And then you just... let go." The `held` branch ends on "I always knew I'd have to."
Add at the end of each branch:
```js
// jumped && !SL.flag('toldTruth')
SL.say('cal', 'Last time, I didn\'t. Right here. I held on.'); yield 3;
SL.say('wren', '...So that\'s what you couldn\'t tell me.'); yield 2.8;
// !jumped && !SL.flag('toldTruth')
SL.say('wren', 'That\'s what happened to Mum. Isn\'t it.'); yield 2.6;
SL.say('cal', 'Yes.'); yield 2.4;
```
**Why:** Right now the game's central question can stay unanswered for a whole playthrough. With this edit, keeping the secret only *delays* it. The player knows it during the climax (irony), and Wren hears it afterwards, once Cal has either redeemed it or repeated it. The keep choice still costs something (the trust hit, the late timing), but the payoff is never lost.

## 4. ch7 — The rule turns into an accusation (the "aha")
**File:** `js/ch7.js` `beatTent()` (l.419–421).

Current:
```js
SL.say('cal', 'She wrote it about me. I fell, the first year. She jumped.'); yield 4;
SL.say('wren', 'Would you? Jump?'); yield 2;
SL.say('narr', 'The wind fills the silence before you can.'); yield 3;
```
Proposed:
```js
SL.say('cal', 'She wrote it about me. Kestrel, the first year. I fell. She jumped.'); yield 4;
SL.say('wren', 'And when she fell? Did you jump?'); yield 2.6;
SL.say('narr', 'You look at the tent wall for a long time.'); yield 3;
SL.say('wren', 'Would you? For me?'); yield 2;
SL.say('narr', 'The wind fills the silence before you can.'); yield 3;
```
**Why:** The journal currently reads as a tutorial for the climax. Putting the first save on the *same ridge* and having Wren ask the past-tense question lets the player put it together: same ridge, same rule, and he didn't jump. That happens two chapters before Wren learns it. The chapter then ends on two unanswered questions, one about the past and one about the future, which is the strongest pull in the game into ch8 and ch9.

## 5. ch4 — Fill the flattest chapter: the hands, and the first direct question
**File:** `js/ch4.js`. Man overboard (l.260) and the harbour (l.359–360).

Current (rescue):
```js
SL.say('narr', 'You get a hand on her life jacket and haul her over the side.'); yield 2.8;
```
Add after:
```js
SL.say('narr', 'She\'s aboard. Your hands won\'t open. You have to watch them let go of the rope.'); yield 3.4;
```
Current (harbour end):
```js
SL.say('wren', 'Can we still sail next week?'); yield 2.6;
SL.say('cal', 'Next week.'); yield 2.4;
```
Proposed:
```js
SL.say('wren', 'Dad? Were you there? When Mum fell?'); yield 2.8;
SL.say('narr', 'You look at your hands. She waits. Then she doesn\'t.'); yield 3.4;
SL.say('wren', 'Can we still sail next week?'); yield 2.6;
SL.say('cal', 'Next week.'); yield 2.4;
```
**Why:** Isa never appears in ch4, and it ends on no question at all. These lines plant the physical clue (hands that can't let go) that ch9 cashes in, and they have Wren ask the central question out loud for the first time. "Next week." becomes a dodge, and the player knows the answer is yes (edit 1). With this, every chapter ends on an open question.

## 6. ch5 — The attic rope came home sawn
**File:** `js/ch5.js` intro (l.281) and the fray narration (l.100).

Current:
```js
SL.say('narr', 'Isa\'s rope. Forty metres, eleven millimetres, faded orange. She coiled it the morning she left.'); yield 4.4;
```
Proposed:
```js
SL.say('narr', 'Isa\'s rope. Faded orange. She coiled it the morning she left. You coiled it the night you came home.'); yield 4.4;
SL.say('wren', 'One end\'s all ragged. Like something sawed through it.'); yield 2.8;
SL.say('narr', 'Twelve years, and you have never looked at that end.'); yield 3;
```
Current (l.100): `'The rope is old. It was Isa\'s.'`
Proposed: `'The rope is old. It has parted once already.'`

**Why:** This gives the player hard evidence of *how* she died (the rope cut, it didn't fail) and *who* brought it home (Cal was there). Both later turn out true at the cornice edge in ch9, on the hold path and in the confession. It also gives the tug-of-war's fray-and-snap mechanic a terrible second meaning: if they both pull, Isa's rope breaks again.

## 7. ch1 — Name the mystery in the first ten seconds
**File:** `js/ch1.js` `beatLaunch()` (l.283).

Current:
```js
SL.say('narr', 'Spring. The first windy Saturday. You promised.');
yield 2.5;
```
Proposed:
```js
SL.say('narr', 'Two years since Kestrel Ridge. You haven\'t held a rope since.');
yield 3.2;
SL.say('narr', 'Spring. The first windy Saturday. You promised.');
yield 2.5;
```
**Why:** The central question ("what happened on Kestrel Ridge?") is posed before the first press. The kite string becomes the first line Cal has held since, so the core verb is loaded from minute one. "Is that why she went up the mountain?" / "...Something like that." now lands as an evasion, not small talk.

## 8. ch8 — A new "unsaid" lantern: the one memory Cal can't stop seeing
**File:** `js/ch8.js` `memories()`, wave 2 (l.27–29), plus `NAME` (l.8).

Current:
```js
m.push({ id: 'journal', text: '"When one falls, the other jumps."' });
```
Proposed:
```js
m.push({ id: 'journal', text: '"When one falls, the other jumps."' });
m.push({ id: 'cornice', text: 'Kestrel. The rope going light in your hands.', quiet: true });
```
Add to `NAME`: `cornice: 'the cornice'`.

**Why:** Ch8 is a rest chapter of recap lanterns with nothing new about Kestrel. A pale "unsaid" lantern that only shows while you don't press puts the biggest thing Cal never said into his own memory, as a fragment. The cairn line "And went light" (edit 2) then explains it. Players who wind it onto the spool carry it into the "July." ending line.

## 9. The harness: fix the ambiguous clue and pay it off on the ridge
**File:** `js/ch5.js` `beatAfter()` (l.405) and `js/ch9.js` `beatLower()` (before l.427) and `beatDawn()`.

Current (ch5):
```js
SL.say('narr', 'Isa\'s harness. The strap she sewed, badly, with dental floss.' + (SL.flag('sawHarness') ? ' Wren has been fixing it.' : ''));
```
Proposed:
```js
SL.say('narr', SL.flag('sawHarness') ? 'Isa\'s harness. Wren has been re-stitching the strap. Badly. With dental floss.' : 'Isa\'s harness. Someone has been at the strap with dental floss.');
```
Add (ch9, just before `'Lowering! Slowly!'`):
```js
if (SL.flag('gaveHarness')) { SL.say('wren', 'Mum\'s harness. Your bar-tacks. Check them?'); yield 2.6; SL.say('cal', 'They\'ll hold.'); yield 1.8; }
else { SL.say('wren', 'I brought Mum\'s harness down from the attic. I didn\'t ask.'); yield 3; }
```
Add (ch9 dawn, `jumped` branch, if `gaveHarness`): `SL.say('wren', 'Your stitches held.'); yield 2.4;`

**Why:** Right now "the strap she sewed" reads as if *Isa* sewed it badly, which is an accidental red herring ("did her harness fail?") that is never resolved. The harness is the most physical object in the story and it never reaches the ridge. "They'll hold." spoken two seconds before the cornice breaks is dramatic irony you can actually play through.

## 10. ch6 — End on Kestrel, not Edinburgh
**File:** `js/ch6.js` `beatTop()`, after the lead choice resolves (after l.604, before the knot).

Add:
```js
SL.say('wren', 'Mum\'s book stops at Kestrel. Every page after it is blank.'); yield 3.4;
SL.say('narr', 'She says it like a plan.'); yield 2.6;
```
**Why:** Today ch6 ends on a university offer. Kestrel as Wren's goal only appears in ch5 if you happened to listen during the quiet (`sawMap`). This gives every player a dread-hook into ch7, where "Kestrel Ridge. Next summer." then pays it off.

## 11. ch2 — A quiet plant under Isa's word
**File:** `js/ch2.js` `beatCode()` (after l.370).

Current:
```js
SL.say('cal', 'That one was just hers. Hers and mine.'); yield 2.4;
SL.say('wren', 'What did it mean?'); yield 1.4;
```
Proposed:
```js
SL.say('cal', 'That one was just hers. Hers and mine.'); yield 2.4;
SL.say('narr', 'You haven\'t felt it come up a rope in five years.'); yield 3;
SL.say('wren', 'What did it mean?'); yield 1.4;
```
**Why:** It is a fair-play clue: five years is exactly how long Isa has been dead. Attentive players can work out at age 8 that her word was the last thing up the rope, and ch9 confirms it (edit 2). It costs one line and makes "Ask me when you're older" a held-back secret instead of a cute deflection.

## 12. ch10 — Close the HERE thread in Cal's own voice, and fix the hands
**File:** `js/ch10.js` `beatArrive()` (l.157) and `beatLetGo()` (l.330–331).

Current: `SL.say('narr', 'Your hands shake now. They never used to.');`
Proposed: `SL.say('narr', 'Your hands shake now. Not fear, these days. Just years.');`

Add after the kid/Wren takes the spool (l.330/331), `if (F.tugHere && (this.hasKid || this.hasWren))`:
```js
SL.say('narr', 'Down the line, a small tug. Short, short, long.'); yield 3;
SL.say('cal', 'Here.'); yield 2.4;
```
**Why:** "They never used to" contradicts ch4 ("Your hands are still shaking") and ch6 ("Something older"). The fix turns the hands motif into a resolution: the fear has gone and only age remains. The man who could never say anything finally says Isa's word *out loud*, after the spool has left his hands. That gives the climax's two-way "here" one last answer on screen, not only in the credits line.

---

### Outside this lens, noticed in passing
- `ch10.js` l.236 and l.246 say "fifty years" (the tune, and carrying her along the tide line), but the chapter card says "Thirty years after the kite."
- `ch8.js` l.223: Wren says "I've been reading Mum's journal again", even when Cal kept the journal in ch7 (`F.journal === 'cal'`). Suggest for that case: `'...I know the ridge pages by heart. I copied them before you took it.'`
