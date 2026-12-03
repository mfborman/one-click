# Round 2 — Story audit 2: Depth through dialogue craft

Lens: voice consistency (Wren at each age, Cal, the logbook), subtext over explanation, the emotional peaks (ch5 argument, ch7 crevasse, ch9 ridge, ch10 endings), recurring motifs (crayon spool, knots, short-short-long, Venus, duck race), distinct last lines for all four endings, and bubble length.
Read: DESIGN.md (including "Round 1 story pass"), both round-1 story audits, the current ch1–ch10, core.js (ENDL, dawnLines), engine.js (SL.say, logbook, calVoice, choice), tug.js. Nothing already applied in round 1 is repeated here. Nothing in `game/` was edited.

**Bubble size:** anchored captions wrap at 380 px of 23 px Georgia, about 33 characters a row. A 70-character line takes 3 rows over a head. Bottom captions (narration, the ch7 tent, the ch8 phone call) wrap at 760 px and can run longer.

## Diagnosis
- **Wren's voice is the strongest thing in the script.** "Me. Just now." (8), "I can hear you breathing, Dad." (10), "Romantic." (19), "There he is." (17). Every age reads true. **Cal is distinct when he's terse** ("...Something like that.", "Next week.", "You were.", "...Yes."). He's weakest when he explains or states the theme.
- **The peaks are undercut by narration that explains them.** ch5's "Some arguments happen on a rope, even when there isn't one." describes the mechanic, and is wrong in the scene: Isa's rope is in her hands. ch9's lower opens with camera language ("The ridge in cross-section:"). The ch10 last press is nudged with the theme said out loud ("You can let go now.").
- **The motifs are planted but not cashed in.** The crayon name on the spool first appears in ch8; ch1 never shows it. ch8's lantern and ch10's granddaughter both quote "I'm FLYING it!", a line Wren never says in ch1. The ch2 knot ritual ("Is it a good knot?" / "Never ever.") never returns. The duck race is never mentioned again. Venus, short-short-long and "Higher than the house" all land.
- **The endings' last lines:** Short and Frayed are strong. Team's ("hands empty and warm") is the only one with no motif, and its "warm" repeats the credits line. Frayed says "nothing on the back but her name" three times in two minutes, and borrows Solo's "very high up".
- **The logbook breaks voice where no page was written for the chapter.** ch2, ch6, ch7 and ch9 fall back to whisper notes. The **ch9 page (the climax)** can come out as "I answered her on the rope. / I nearly went over. Twice." and miss the ridge entirely. ch6 can print "She caught you." in Cal's own hand.

---

## 1. Endings: give Team a last line, and stop Frayed repeating itself
**File:** `ch10.js` `beatLetGo` fin (l.348), plus `beatArrive` frayed (l.158) and `beatWalk` frayed (l.256)

| | Current | Replacement |
|---|---|---|
| team fin | `You stand on the sand between them, hands empty and warm.` | `Nobody tells her "not too high." Not even you.` |
| frayed arrive | `Wren sends a postcard every winter. This year's came from very high up. Nothing on the back but her name.` | `Wren sends a postcard every winter. You keep them in the kite box.` |
| frayed walk | `This winter's postcard is in your pocket. Nothing on the back but her name.` | `This winter's is in your pocket. You have never once written back.` |

Keep `core.js` ENDL.frayed[0] as it is. The selftest requires "postcard" in it, and the "Just her name" image then appears exactly once, at the very end.

**Why:** The new Team line closes the ch1 promise, and it lands right after Wren's "Higher than the house, Isa!". The four endings then end on four different hands and words:
- **Team:** nobody says "not too high".
- **Short:** Wren says "Not too high, love!" and her hand hovers by the spool.
- **Solo:** "you hold her hand".
- **Frayed:** the hands are "still".

"Never once written back" gives the following choice (`write back tonight` / `let it be`) its weight. Dropping "very high up" keeps Frayed from blurring into Solo ("The postcards come from higher every year").

## 2. The first instruction is the last one: "Give it string"
**Files:** `ch1.js` `beatLaunch` (l.296) and `ch10.js` `beatLetGo` 6 s nudge (l.335)

Today, "Let it GO, Dad! Give it string!" only plays if you hold for more than 5 s at the launch.
- **ch1, add** before the hint at l.296 (unconditional): `SL.say('wren', 'Let it GO, Dad! Give it string!', { at: () => this.wrenHead() });`
- **ch10, current:** `this.hasWren ? 'Dad. You can let go now.' : 'You can let go now.'` (narr)
- **ch10, replacement:** `SL.say('wren', this.hasWren ? 'Let it go, Dad. Give it string.' : '(Let it GO, Dad! Give it string!)', { at: () => this.hasWren ? this.wrenHead() : null, small: !this.hasWren })`

**Why:** "You can let go now" says the theme out loud at the one moment the game has earned silence. Adult Wren quoting her five-year-old self is subtext: she remembers too. The game's first instruction becomes its last, in the same girl's voice thirty years apart. In Frayed it reuses ch10's own device, "A voice that isn't there anymore. Five years old." Isa's rule at 14 s stays.

## 3. ch5: the argument opens on a gesture, not a caption
**File:** `ch5.js` `beatTalk` (l.288–289)

**Current**
```js
SL.say('wren', 'We need to talk. Properly. Don\'t walk away this time.', ...); yield 3.2;
SL.say('narr', 'Some arguments happen on a rope, even when there isn\'t one.'); yield 3.4;
```
**Replacement**
```js
SL.say('wren', 'Don\'t go to bed. Not this time.', ...); yield 2.4;
SL.say('narr', 'She holds out the ragged end. You take it.'); yield 3;
```
**Why:** "We need to talk. Properly." is TV-drama, not fifteen. "Don't go to bed" is the actual habit she's naming. The narrator line explains the staging and contradicts the scene, because there *is* a rope. The replacement puts the end that parted on Kestrel ("you have never looked at that end") into Cal's hands for the whole fight. It also links to "Ragged end up. She'll ask again." in `beatAfter`, with no explanation needed.

## 4. ch9: the knot ritual before the cornice (and fix "They'll hold." when there is no "they")
**File:** `ch9.js` `beatLower` (l.444–447)

**Current**
```js
SL.say('narr', 'The ridge in cross-section: you braced on the south side, the rope over the crest, Wren going down the north.'); yield 4;
SL.say('wren', gaveHarness ? 'Mum\'s harness. My bar-tacks. Check them?' : 'I took Mum\'s harness from the attic. I didn\'t ask.'); yield 2.8;
SL.say('cal', 'They\'ll hold.'); yield 1.8;
SL.say('wren', 'Lowering! Slowly!'); yield 1.4;
```
**Replacement** (keep the same anchors)
```js
SL.say('narr', 'You, braced on the south side. The rope over the crest. Wren, going down the north.'); yield 4;
SL.say('wren', /* unchanged */); yield 2.8;
SL.say('cal', SL.flag('gaveHarness') ? 'They\'ll hold.' : 'I know. I re-did the stitching before we left.'); yield 2.4;
SL.say('wren', 'Is it a good knot?'); yield 1.8;
SL.say('cal', 'Your mum\'s knot. Never ever.'); yield 2.4;
SL.say('wren', 'Lowering! Slowly!'); yield 1.4;
```
**Why:**
- "In cross-section" is design-doc language leaking into the narration.
- On the not-given path, "They'll hold." answers nothing. The new line is pure Cal: he never said a word about her taking it, he just quietly fixed it.
- ch2's ritual ("Is it a good knot?" / "Figure eight. Your mum's knot. It doesn't come undone." / "Never ever?") comes back as shorthand sixteen years later, two seconds before the snow goes. The knot holds and the cornice doesn't. That is the peak's irony, played through instead of stated.

## 5. ch1: say the line that ch8 and ch10 quote
**File:** `ch1.js` `beatGive` (l.415)
- **Current:** `'I\'M DOING IT!'`
- **Replacement:** `'I\'m flying it, Dad! I\'m FLYING it!'`

**Why:** ch8's spool lantern quotes `"I'm flying it, Dad! I'm FLYING it!"`, which she never says. ch10's granddaughter says `"I'm flying it! Grandad, I'm FLYING it!"` at the handover. One fix makes the lantern true and turns the last spoken line of the Team and Short endings into an inheritance the player hears.

## 6. ch10: Isa is the child's *granny*
**File:** `ch10.js` `beatWalk` kid branch (l.231)
- **Current:** `K('Grandad? Was Great-Granny Isa good at kites?', 3.2)`
- **Replacement:** `K('Grandad? Was Granny Isa good at kites?', 3.2)`

**Why:** The child is Wren's daughter, so Isa is her grandmother. Every Team and Short player hears this line. The fix also makes it an exact echo of ch1's "Dad? Was Mum good at kites?", one generation down.

## 7. ch7: the crevasse ends on the rope, not "a long time"
**File:** `ch7.js` `beatHaul` (l.409) and `beatTent` (l.428)

| Current | Replacement |
|---|---|
| `She crawls to you on her knees. Neither of you says anything for a long time.` | `She crawls to you on her knees. Neither of you lets go of the rope.` |
| `You look at the tent wall for a long time.` | `You look at the tent wall.` |

**Why:** "...for a long time" closes ch3's raft, this haul, the tent, and a ch9 beat, so the phrase has gone numb. The new line ends the game's most physical peak on the motif itself. It is both the reason they're alive and the problem between them, and it sets up the tent's "I wanted you to see me not need the rope." The tent non-answer reads harder bare; the 3 s yield already holds the silence.

## 8. Logbook: the climax page currently misses the climax
**Files:** `ch9.js` and `ch7.js` (add `logbook()`, which neither has); `engine.js` `calVoice` (l.412)

Without a `logbook()`, ch9 prints the most frequent whisper notes. The ridge, the cairn and the dawn may not appear at all.
```js
// ch9.js
logbook() { const F = SL.state.flags; return { lines: [
  F.ridgeJump ? 'Kestrel. She went through the cornice. I jumped. Twenty years late.' : 'Kestrel. She went through the cornice. I held on. Again.',
  F.toldTruth ? 'Told her at the cairn. All of it. The rope going light.' : 'Kept it at the cairn. She had it out of me by morning.',
  F.tugHere ? 'Her word came over the crest. I sent it back.' : 'Venus over the col at dawn. She found it for me.',
], remember: F.ridgeJump ? 'Both hanging. Both held.' : 'She climbed out alone.' }; },
// ch7.js
logbook() { const F = SL.state.flags; return { lines: [
  F.ch7arrest === 'lip' ? 'Snow bridge went under her. Stopped her at the lip. Only just.' : 'Snow bridge went under her. The axe held. So did I.',
  F.tugDrop ? 'Hauled her out. Kick, pull. I owe her an ice axe.' : 'Hauled her out. Kick, pull. Kick, pull.',
  F.jumpAnswer === 'hold' ? 'She asked if I\'d jump for her. I said I\'d hold on.' : 'She says the bridge was her fault. Going too fast. She was.',
], remember: 'When one falls, the other jumps.' }; },
```
**engine.js `calVoice`:**
- **Current:** `s.replace(/^you were\b/, 'I was').replace(/^you\b/, 'I')`
- **Replacement:** `s.replace(/\byou were\b/g, 'I was').replace(/^you\b/, 'I').replace(/\byou\b/g, 'me')`

This fixes ch6's "She caught you." becoming "She caught me." and "I told her you were climbing" becoming "I told her I was climbing".

**Why:** The page should sound like a man writing in a notebook: clipped, factual, with one feeling at the end of the line ("Again.", "Only just.", "So did I.").
- The ink never repeats a silence: the pencil "unsaid" line already carries those, so the quiet tent answer and an unsent HERE appear in pencil only.
- "Twenty years" matches ch9's "Twenty years ago that word came up a rope to you".

## 9. ch1: plant the crayon name, and let Cal stop explaining
**File:** `ch1.js` `beatGive` (l.405, l.455)

| Current | Replacement |
|---|---|
| `Can I hold it? By myself? Pleeease?` | `Can I hold it? By myself? It's got my NAME on!` |
| `Your mum would have let you hold a lot of things.` | `...She would.` |

**Why:**
- The spool "with her name on it, in crayon" is the game's best object, but it first appears in ch8. A five-year-old's argument ("it's MINE") plants it in the scene where the spool is first given or withheld. Then:
  - ch8's "MY kite? With my name on the spool?" lands as memory;
  - ch10's "WREN in crayon. Under it, newer: ISA." lands as a payoff.
- "By myself?" is kept for ch10's echo.
- Cal's line is the theme stated as a speech. "...She would." is his real register: agreement that hurts, and no more.

## 10. The silence ledger quoted back: bubbles that are too big, and a "memory" from five minutes ago
**Files:** `ch10.js` `beatLetGo` (l.312, l.323), the source `w` strings in `ch1.js` l.407 and l.477 and `ch5.js` l.335, and `engine.js` `drawLines` (l.174)

- **ch10, current:** `last = sil[sil.length - 1]` … `'You know what I remember? ' + last.w`
- **ch10, replacement:** `last = sil.filter(s => s.ch < 10).pop()` … `last.w`

Without the filter, a player who stayed quiet on the walk hears Wren "remember" it at the handover: "You know what I remember? She told you she'd go higher than the moon, and you let her." In Frayed, the narrator does the same: "You remember: another postcard."

**Shorten the longest source quotes**, which are also quoted in ch5 with "Where did that dad go?" appended (up to 112 chars, 4 rows over her head at the peak of the fight):

| Source | Current | Replacement |
|---|---|---|
| `ch1.js` l.477 | `When I said I'd go higher than the moon, you didn't say a word. I thought that meant yes.` | `Higher than the moon, I said. You didn't say no. I took that as yes.` |
| `ch1.js` l.407 | `When I asked to hold the kite, you didn't say anything. You just let me.` | `I asked to hold the kite. You didn't say a word. You just let me.` |
| `ch5.js` l.335 | `In the kitchen I asked you to say something. You just held the rope. Like I was holding it.` | `In the kitchen I said "Say something." You just held the rope.` |

**Safety net for every composed line** (`ch5` sil + suffix, the `ch10` walk `sils[0].w`, the `ch9` tug count): in `drawLines`, change `wrap(c, l.text, a ? 380 : 760)` to `wrap(c, l.text, a ? (l.text.length > 70 ? 560 : 380) : 760)`.

**Why:** The quote-backs are the ledger's whole payoff. They have to read as memories, from the past, in a bubble you can take in at a glance.

## 11. The duck race comes back once, as a joke
**Files:** `ch3.js` `beatDock` (l.248) and `ch10.js` `beatArrive` kid branch (before the run loop at l.163)
- **ch3, add:** `SL.flag('duck', won);` next to `this.duckWon = !won;`
- **ch10, add**, before the kid runs to the throw spot:
```js
SL.say('isa', 'Race you, gull!', { at: () => this.kidHead() });
// after the 1.6 s run:
SL.say('wren', SL.flag('duck') === false ? '(The duck won, though.)' : '(I beat a duck once.)', { at: () => this.wrenHead(), small: true }); yield 1.8;
```
**Why:** "Race you, duck!" is the most ten-year-old line in the game, and nothing refers to it again. The granddaughter racing a winter gull is inheritance without comment. Wren's dry aside at 35 is her adult voice, and it's the last laugh before the ending's weight.

## 12. Anchored lines over 70 characters: trim them, and sharpen them while at it

| File / beat | Current (chars) | Replacement (chars) |
|---|---|---|
| ch1 `beatStar` | `You touched a STAR. I'm telling Mum tonight. She's up there, isn't she?` (71) | `You touched a STAR! I'm telling Mum. She's up there, right?` (59) |
| ch2 `beatCode` (Cal) | `Your mum's. Rope tugs. For when the wind eats your voice and you can't see each other.` (86) | `Your mum's. Rope tugs. For when the wind eats your voice.` (57) |
| ch6 `beatLedge` | `Soft catches, okay? If I come off, don't lock up. Let it run, then catch.` (73) | `Soft catches. If I come off, let it run, then catch.` (52) |
| ch6 `beatLedge` | `There are two more in her book. SLACK, short-long. COMING, long-short. Send me SLACK.` (85) | `Two more in her book. SLACK and COMING. Send me SLACK.` (54), since the card shows the codes |
| ch9 traverse ev x:10 | `See the plumes coming off the crest? That's the wind before it hits you.` (72) | `See the plumes off the crest? That's the wind, before it hits.` (62) |
| ch9 traverse ev x:36 (Cal) | `She sang when she was scared. Badly. Every song she knew, all at once.` (70) | `She sang when she was scared. Badly. Every song at once.` (56) |
| ch9 `beatCairn` | `We need to get off this ridge. North side's quickest. Lower me down the first bit?` (82) | `North side's quickest off. Lower me down the first bit?` (55) |
| ch9 `beatDawn` | `All the times I tugged a question up a rope and it just hung there. I counted. ` + n (79+) | `My questions on the rope just hung there. I counted. ` + n (≈65) |
| ch8 `beatCall` (bottom caption) | `I'm going, Dad. I told you I'm scared. I'm going anyway. I'd just rather you were on the other end of the rope.` (111) | `I'm going, Dad. Scared and all. I'd rather you were on the other end.` (69) |

**Why:**
- Each line drops to two rows.
- The ch2 cut keeps "can't see each other" for ch7, where Cal says it in his own explanation of HERE.
- The cairn trim removes the logistics that undercut "Don't do it twice.".
- The ch8 line keeps "I told you I'm scared" as subtext: "Scared and all."

---

### Also seen (not ranked)
- **ch2:** l.291 "You haven't been back in five years." takes the punch from l.371 "You haven't felt it come up a rope in five years." Cut l.291 to `Summer. The sea crag your wife loved.`
- **ch10 Solo wishes:** `And the moon. You owe me a moon.` doesn't fit, because the moon is a required wish in ch1. Use `F.star ? 'And the moon. You\'ve done harder.' : 'And the moon. You still owe me a star.'`
- **ch9 dawn:** `I know. Now I do.` can read as "now I know". Use `I know. My turn.`
- **ch8 join with fewer than 2 quiets heard:** `Dad. Thank you.` is the one generic line left in the call.
- **Timeline:** ch6 says Cal is "Fifty-three" when Wren is 17. That makes him about 71 in ch10 ("Thirty years after the kite"), which matches "Grandad", "old man" and "Just years". The brief's "54-year-old Cal" (the DESIGN table's ch10 "54") doesn't match the game text. Check the doc, not the game.
