# Round 1 — Story audit 2: DEPTH

Lens: character arcs, specificity, subtext, stakes, how far flags reach, whether endings are earned and distinct.
Read: DESIGN.md, ch1–ch10, core.js, engine.js (choice, silence ledger, logbook), tug.js, scenes.js (credits).

## Verdict in five lines
- The seeds are excellent: "nobody on the other end" (ch3), "sang when she was scared. Badly." (ch9), Venus (ch1), the crayon spool (ch8), Isa's harness (ch5), and the "Would you? Jump?" (ch7). **Most of them are never harvested.**
- **Wren has a flaw that the story never names.** She hides fear and rushes to prove she doesn't need the rope ("I wasn't scared", "I could've come up myself", "Keep up"). She causes the crevasse fall and never owns it. Her arc is "do what Isa did", never "want something of her own".
- **Cal's change is all mechanical.** The jump does it. His dialogue states the theme outright ("Twenty years I've been holding on to things") where subtext would hit harder.
- **Dead flags:** `toldTruth`, `journal`, `ch6lead`, `caughtJump`, `kiteLost`, `gaveHarness` (only shows up in a lantern). The biggest choice in ch9 (the cairn confession) changes nothing after it.
- **Rope Team and Short Rope play the same ch10**, apart from two narrator lines. One line is also wrong for Short Rope: Wren says she broke a promise that this ending shows she kept.

---

## 1. Make Rope Team and Short Rope two different epilogues (and fix the promise answer)
**File:** `game/js/ch10.js` — `beatArrive` (l.154), `beatWalk` kid branch (l.233–236), `beatLetGo` (l.305–307, 330, 335)

**Current**
```js
// l.154
'Wren lives two streets away. She never went far. Her daughter is six. They named her Isa.'
// l.234 (hold, F.promise)
Wr('Dad. You made me promise that too.') / C('...Did you keep it?') / Wr('No.')
// l.235 (hold, !F.promise)
K('...Promise.') / Wr('(She won\'t.)')
// l.236 (release)
N('You say nothing. She hums a tune you haven\'t heard in fifty years.')
// l.307
SL.say('wren', 'Let her, Dad. I\'ll be right here.')
// l.335 short
'She never went far. You never had to let go of much. You did, today.'
```
In Short Rope, Wren *did* keep "not too high". Her answer "No." is false in this ending.

**Proposed** (`e = this.end`)
```js
// l.154 short — one concrete detail does the work
'Wren lives two streets away. She teaches at the wall. Top-rope only. Her daughter is six. They named her Isa.'

// beatWalk, kid branch, HOLD
yield C('Not too high. Promise me.', 2.6);
if (F.promise) {
  yield Wr('Dad. You made me promise that too.', 2.8); yield C('...Did you keep it?', 2.2);
  if (e === 'team') { yield Wr('No.', 2); yield C('...Good.', 2.4); }          // Cal's growth, one word
  else { yield Wr('Every day.', 2.4); yield Wr('...Don\'t make her.', 2.6); }   // short: she kept it, and it cost her
} else {
  yield K('...Promise.', 2);
  yield Wr(e === 'team' ? '(She won\'t.)' : '(She will. That\'s what worries me.)', 2.6);
}
// beatWalk, kid branch, RELEASE
if (e === 'team') yield N('You say nothing. Neither does Wren. Isa hums. Badly. Every song she knows.', 4);
else { yield Wr('Not too high, Isa.', 2.2); yield N('She sounds exactly like you.', 3); }

// beatLetGo, kid asks for the spool (replaces l.307)
team:  SL.say('wren', 'Let her, Dad. Let her run.')
short: SL.say('wren', 'Both hands, Isa. Don\'t let go.')   // Cal's exact ch1 line, now hers
       then SL.say('cal', 'Wren. Let her run.')              // he teaches the lesson he learned last

// after the release (l.330), add one Wren line
team:  SL.say('wren', 'Higher than the house, Isa!')         // her own ch1 cry, handed down
short: SL.say('wren', 'Not too high, love!')

// fin (l.335) short
'Wren\'s hand hovers by the spool. You know that hand. It used to be yours.'
```
**Why:** The ending is what the player carries out of the game. Right now half the endings are cosmetic. These lines show the cost of Short Rope (she became you) and the gain of Rope Team (she lets go, and you approve), and they need no new systems.

---

## 2. Cash in the ch3 lie at the cairn, then make the confession matter at dawn
**Files:** `game/js/ch9.js` `beatCairn` (l.409, the keep branch), `beatDawn` (l.448–455). Setup is `ch3.js` l.333: *"Sometimes there's nobody on the other end."* Cal was on the other end. It is the best unexploded line in the game.

**Current (told)**
```js
SL.say('cal', 'Twenty years I\'ve been holding on to things.')   // states the theme outright
```
**Proposed (told)**
```js
C('On the raft I told you nobody was on the other end.', 3)
C('I was. I was on the other end.', 2.8)
W(F.otherEnd ? 'I\'m on the other end now. Don\'t do it twice.' : 'Then don\'t do it twice.', 3)
```
**Current (kept)**
```js
W('That\'s never all. You never tell me anything about that day.')
```
**Proposed (kept)**
```js
W('On the raft you said nobody was on her other end.', 3)
W('Who was?', 1.6)
N('You look at the stones for a long time.', 3)
```
**Dawn: replace the whole `if (jumped) {...} else {...}` block** (drops the on-the-nose *"For twenty years you never let go of anything. And then you just... let go."*)
```js
const told = SL.flag('toldTruth');
if (jumped) {
  W('You jumped.'); C('You fell. That\'s the rule.');
  if (told) { W('You didn\'t do it twice.'); C('No.'); }
  else      { W('You knew the rule. You knew it with Mum, too.'); C('...I held on. That time, I held on.'); }
} else {
  W('You held on.'); C('I couldn\'t do anything else. I\'m sorry.');
  if (told) { W('You did it twice.'); C('I know.'); }
  else      { W('That\'s what happened to Mum. Isn\'t it.'); C('...Yes.'); }
  W('I climbed out myself. I always knew I\'d have to.');
}
```
**Why:** `toldTruth` is set and never read. The cairn choice is the emotional hinge of the game, so it has to change the dawn. "Don't do it twice" turns the cornice into a test the player was warned about, which earns both the jump and the hold.

---

## 3. "Would you? Jump?": let the player answer, and make the answer haunt the ridge
**Files:** `game/js/ch7.js` `beatTent` (l.420–421); `game/js/ch9.js` `echo()` (l.155) and `beatDawn`; `engine.js` CALLBACK list (add `'jumpAnswer'`)

**Current**
```js
SL.say('wren', 'Would you? Jump?'); yield 2;
SL.say('narr', 'The wind fills the silence before you can.'); yield 3;   // the game answers for you
```
**Proposed**
```js
SL.say('wren', 'Would you? Jump?'); yield 1;
const jq = SL.choice({ hold: '"I\'d hold on."', release: 'say nothing', at: () => [0.3, 2.2], win: 7,
  silent: { c: 'In the tent she asked if I would jump. I let the wind answer.',
            w: 'In the tent I asked if you\'d jump. You let the wind answer.' } });
yield jq; SL.flag('jumpAnswer', jq.result === 'hold' ? 'hold' : 'quiet');
if (jq.result === 'hold') { C('I\'d hold on. I always hold on.', 2.6); W('...That\'s not what I asked.', 2.4); }
else N('The wind fills the silence. She doesn\'t ask again.', 3);
```
**ch9 `echo()`**: after Isa's *"When one falls, the other jumps."*, wait 2.2 s, then, while still `mode === 'fall'`:
- `hold` → `SL.say('cal', '(I\'d hold on. I always hold on.)', { small: true })`: your own promise, heard while you decide.
- `quiet` → `SL.say('wren', '(Would you? Jump?)', { small: true })`

**ch9 dawn**, one extra line after item 2's block:
- `hold` and jumped: W `'In the tent you said you\'d hold on.'` / C `'I was wrong about me.'`
- `hold` and held: W `'You said you\'d hold on. You did.'`
- `quiet`: W `'So that was your answer.'` This works in both branches and lands differently in each.

**Why:** This is the only place the game asks the climax question outright, and right now it takes the answer away from the player. The answer then becomes a voice in the player's head at the exact moment of the inverted press.

---

## 4. Ch5: make her count specific, and replace the stock teen line
**File:** `game/js/ch5.js` `script()` (l.10–13, 18)

**Current**
```js
`${Word} times. You've held me back ${word} times. I counted.`    // heldBack ticks on every −freedom nudge, so this reads "Nineteen times": an abstract number
{ w: 'You never let me do anything that matters!', P: 'I let you do everything. On a rope.', G: '...Is that what it feels like?' }
```
**Proposed**
```js
const F = SL.state.flags, it = [];
if (F.gaveSpool === false) it.push('The kite.');
if (F.oneMore === false)   it.push('"Not today."');
if (F.raftAlone === false) it.push('The raft.');
if (F.promise)             it.push('"Not too high."');
const list = it.slice(0, 3).join(' ');
const counted = n >= 3 ? `${Word} times. I counted. ${list || 'Little ones. They add up.'}`
  : n >= 1 ? `${Word} time${n > 1 ? 's' : ''}. I counted. ${list || 'I remember all of them.'}`
  : 'You never held me back. Not once. So why now?';
// e.g. "Nineteen times. I counted. The kite. "Not today." The raft."

{ w: 'Every climb I\'ve ever done, you were on the other end.', P: 'That\'s what the rope is for.', G: '...Is that what it feels like?' }
//   P echoes ch2: "Everyone falls. That's what the rope is for."
```
**Why:** The kitchen fight is the central confrontation, and its sharpest line is a number. Naming the moments proves she was keeping score of real things, and it ties ch1–3 straight into ch5.

---

## 5. Give Wren a flaw she owns: she rushes to prove she doesn't need the rope
**Files:** `game/js/ch7.js` `beatTent` (insert before l.415, "I brought Mum's journal"); `game/js/ch9.js` l.136
Setup already exists: ch7 `'I know which ridge it is. Keep up.'` (a sprint), then `'This is training, Dad.'`, then she breaks the bridge. Nobody ever mentions it.

**Proposed: tent, before the journal**
```js
W('The bridge was my fault. I was going too fast.', 2.8)
C('You were.', 1.6)
W('I wanted you to see me not need the rope.', 3)
C(SL.flag('ch7arrest') === 'lip' ? 'I was watching. I nearly went in after you.' : 'I was watching.', 2.6)
```
**ch9 l.136, current:** `'STOP! Hold me here — I\'m checking the snow.'`
**Proposed:** `'STOP! Hold me. Checking the snow. Not rushing it.'`

**Why:** Until now Wren is only ever right and Cal only ever wrong. This gives her a want ("see me not need you"), a cost (the crevasse) and growth (ch9 she checks). The cornice then breaks *even though she did it right*, so the climax is about Cal's choice, not her mistake.

---

## 6. Venus at dawn: Wren finds the star for him
**Files:** `game/js/ch9.js` `beatDawn` (after the tugHere lines, before the knot); `game/js/ch10.js` `beatWishes` kid `ask[2]`
Setup is ch1: *"That's Venus. Your mum used to find it for me."* Venus is the morning star, and ch9 ends at dawn.

**Proposed: ch9 dawn**
```js
W('Look. Over the col. Venus.', 2.4)
W(SL.flag('star') ? 'You touched it once. With my kite.' : 'We never did get it, with the kite.', 2.6)
C('Your mum used to find it for me.', 2.6)
W('I know. Now I do.', 2.4)
```
**ch10 kid ask[2]**, current: `'Now the moon! Mummy says you touched the moon once.'`
Proposed: `F.star ? 'Mummy says you touched a STAR once. Now the moon!' : <current>`

**Why:** It is Wren's growth in one gesture: she takes Isa's place as the one who looks after Cal. It pays off the optional mastery star from 30 minutes earlier, so the skill play gets remembered.

---

## 7. "Sang when she was scared. Badly." Pay off the in-joke on the ridge
**File:** `game/js/ch9.js` `afterJump` (before l.224), `aloneSeq` (after l.261). Setup is the ch9 traverse: *"I sing when I'm scared." / "I know. Badly."*

**Proposed: jump branch**, before "Two hands come over the crest…"
```js
N('In a lull, from the far side of the crest: singing. Badly. Every song she knows.', 3.4)
SL.say('cal', '(Badly.)', { small: true }); yield 1.6;
```
**Proposed: held branch**, after "She climbs out alone, one prusik at a time…"
```js
N('You hear her the whole way up. Singing. Badly.', 3.2)
```
(ch10's version is in item 1: the granddaughter hums "badly, every song she knows".)

**Why:** It is the game's warmest specific detail, and it is set up and dropped ten seconds later. On the ridge you can't see her, and the song is how you know she's alive. In the held branch it is also how you know how scared she is.

---

## 8. Continuity: the years, the lost kite, the crayon spool, the frayed postcards
**Files:** `game/js/ch10.js` l.236, l.246, `beatArrive`; `game/js/core.js` l.52

- l.236 `'...a tune you haven't heard in fifty years.'` → `thirty`. l.246 `'Fifty years ago you carried her...'` → `'Thirty years ago...'` (the subtitle says *"Thirty years after the kite."*)
- ch8 sets `kiteLost` when the line snaps on the call ("Your kite. The line went.") and nothing reads it, yet ch10 flies "the kite". After the ending narration in `beatArrive`, add:
```js
if (F.kiteLost) N('A new kite. Red, like hers. The old one went out to sea the night she called.', 3.6);
N({ team: 'The old spool. Her name in crayon, and under it, newer: ISA.',
    short: 'The old spool. Her name in crayon, and under it, newer: ISA.',
    solo: 'The old spool. Her name in crayon, nearly worn off.',
    frayed: 'The old spool. Her name in crayon. You never sanded it off.' }[e], 3.4);
```
- core.js frayed[0] `'The rope wore through somewhere. One phone call a year.'` contradicts ch10 frayed ("a postcard every winter"). Proposed: `'The rope wore through somewhere. A postcard every winter. Just her name.'` This also sets it apart from Free Solo, whose postcards are signed `· · —`.

**Why:** The crayon spool (ch8) is the game's best object. Writing the next generation's name on it makes the handover physical. The year errors break immersion in the very last chapter.

---

## 9. Isa's harness: let the ch5 gift be worn
**Files:** `game/js/ch6.js` `beatLedge` (after l.475 "I'm keeping up."); `game/js/ch9.js` `beatCairn` (after l.397 "Hi, Mum.")

**Proposed: ch6**
```js
if (F.gaveHarness) { W('Mum\'s harness. I re-did the bar-tacks. Check them?', 2.8); C('...They\'ll hold.', 2); }
else if (F.sawHarness) W('New harness. Since hers is in the attic.', 2.6);
```
**Proposed: ch9 cairn**
```js
if (F.gaveHarness) N('She\'s wearing Isa\'s harness. The stitching is hers now.', 3.4);
```
**Why:** The ch5 note reads *"Re-do the stitching. Bar-tack. Ask me how."* It is one of the best gestures in the game, and later it shows up only as a lantern. Seen on her body at the cliff and at the cairn, the gift gets weight. The `!gaveHarness` barb makes "put it back" cost something.

---

## 10. The silence ledger treats neglect as tenderness: give silences a sign
**Files:** `game/js/tug.js` `T.ask` (silenceMark call), the `silent:` objects in ch3 l.334 and l.299, ch4 l.355, the ch5 l.330 silenceMark; `game/js/ch5.js` l.21; `game/js/ch10.js` l.257–258

**Problem:** ch5 appends *"Where did that dad go?"* to whatever the first silence was. If it was `tug:2:first` ("I asked you OK? on the rope, and you didn't answer"), the line praises the neglect. ch10 then answers every ledger with *"I was listening. I was always listening."*, which whitewashes unanswered rope questions.

**Proposed:** add `gap: true` to silences that were neglect: every unanswered tug question (in `T.ask`), the raft "look at the water", the raft jump, the harbour "No.", and the kitchen "Say something". Then:
```js
// ch5 l.21
sil.gap ? { w: sil.w + ' You do that.', P: 'I didn\'t know what to say.', G: '...I\'m listening now.' }
        : { w: sil.w + ' Where did that dad go?', P: 'He got scared.', G: '...He\'s still here.' }
// ch10 l.257 (has Wren)
yield C(sils[0].gap ? 'I felt every one. I never knew what to send back.' : 'I was listening. I was always listening.', 3);
// ch10 l.258 (alone)
yield N(sils[0].gap ? 'You felt every one. You never knew what to send back.' : 'You were listening. You were always listening.', 3);
```
**Why:** The ledger is the game's most original system, and it is currently morally flat. Gift and gap need different replies, or the quote-backs ring false.

---

## 11. Ch8 phone call: use the raft promise, and replace the generic thank-you
**File:** `game/js/ch8.js` l.251, l.256

**Current**
```js
'I\'m going, Dad. I\'d just rather you were on the other end of the rope.'
'Dad. ...Thank you. For listening. For all of it.'
```
**Proposed**
```js
// plead, F.otherEnd
W('I\'m going. On the raft I said I\'d always be on the other end.'); W('Now I need you on mine.');
// plead, !otherEnd: keep current
// join, heard >= 2
W('You let me be scared. Nobody lets me be scared.')
// join, both: one more line, banter on "carry the stove"
W('Bring the big stove. Not the rubbish one.')
```
**Why:** `otherEnd` is read only by a ch10 lantern. This is the moment it was written for. The thank-you line names the thing she just did (the quiet), not "all of it".

---

## 12. Give Cal a want of his own, and let the journal holder read Isa's words at her cairn
**Files:** `game/js/ch6.js` `beatTop` (after l.590); `game/js/ch9.js` `beatCairn` (after "Hi, Mum." / item 9)

**Cal: ch6 cliff-top**, after *"Neither of you wants to coil the rope."*
```js
C('I\'d forgotten. The top. What it\'s like.', 2.8)
W('You never said you missed it.', 2.4)
C('I didn\'t let myself.', 2.2)
```
**Journal (`journal` flag, set in ch7 and never read):** whoever kept it reads one line at the cairn. It is not the rule. It is Isa herself (ch9 traverse: *"Not the accident. Her."*)
```js
const reader = SL.flag('journal') === 'cal' ? 'cal' : 'wren';
SL.say(reader, '"Top of Kestrel. Cal fell. I jumped. We laughed all the way down."'); yield 3.6;
```
**Why:** So far Cal only ever wants her safe. One line of lost joy makes his letting go a gain for him too, not only a loss ("Still got it" in ch10 then lands). The journal line ties ch7 ("I fell, the first year. She jumped") to the ch8 gold lantern ("laughing into the wind"). It lands seconds before Cal tells how she died, and the contrast does the work.

---

### Also seen (not ranked)
- `caughtJump`, `cramp`, `ch6lead`, `racePlace` (outside ch10), `followed`, `throwTries` and `ch6catch` are logbook-only or unread. Fine for the logbook, but `ch6lead` could open ch9: `'My lead today. You had the last one.'`
- ch5 `'She climbed there. Before you. Before me.'` clashes with ch7 (they climbed Kestrel together "the first year"). Proposed: `'She climbed there. With you. Before me.'`
