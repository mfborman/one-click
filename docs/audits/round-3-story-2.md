# Round 3 — Story audit 2: Continuity and depth after two rounds of edits

Lens: the timeline, who knows what when, objects, and flag-dependent lines that could contradict each other on some path, plus duplicated beats and Wren's arc. Read: DESIGN.md (all "Round" sections), the round-2 story audits, the current ch1–ch10, core.js (ENDL, dawnLines), engine.js (silence ledger, logbook), tug.js, scenes.js. Nothing in `game/` was edited. No fix below touches a string that selftest.js checks.

## Timeline (as the current text has it)

| When | Wren / Cal | What happens, and what is known |
|---|---|---|
| Before Wren | — | Kestrel "the first year": Cal fell, Isa jumped, they laughed (ch7 tent, ch8 gold lantern, ch9 cairn journal). Isa climbs the ch6 cliff in 1998. |
| −20 y | 3 / ~39 | Kestrel: Isa through the north cornice, Cal on her rope, holds, doesn't jump. Her short-short-long comes up the rope, then it goes light. He comes down with half a rope (ch1), coils it (ch5). Journal's last page: "After Kestrel: a kite for Wren." |
| ch1, spring | 5 | "Two years since." The kite is Isa's plan and Cal's promise (said in ch10). Crayon spool, Venus. Wren knows "the mountain". Logbook: "I didn't tell her I went too." |
| ch2, summer | 8 | Isa's crag. Figure eight, "Never ever." Code notebook in the rope bag. Short-short-long has "no word": Cal sends it, or says "Ask me when you're older." "Five years." Wren: "Then why did—" (she knows Isa fell). |
| ch3, August | 10 | The raft. Wren hears the name "Kestrel" here. Cal lies: "nobody on the other end." `otherEnd`. |
| ch4 | 12 | "Were you there? When Mum fell?" No answer. |
| ch5 | 15 | Attic, ragged end, "twelve years", "parted once already". Harness, guidebook (Kestrel circled), Chamonix in July. "(Not yet.)" |
| ch6 | 17 / 53 | She leads. "Mum's journal stops at Kestrel. Every page after it is blank." So **she has read to the last page**. Edinburgh. |
| ch7 | 19 | Tent: the rule. Cal admits the first year. "Did you jump?" gets no answer. `jumpAnswer`. HERE explained. Journal goes to Cal or Wren. "Kestrel next summer." (It slips to 23. ch8's "hasn't said Kestrel since the glacier" covers this.) |
| ch8 | 22 | Lanterns (unsaid: "the rope going light"). Call: "Kestrel Ridge. July." |
| ch9, July | 23 | "Twenty years." Cairn: told or kept. Cornice: jump or hold. Every dawn path ends with Wren knowing (dawnLines). |
| ch10, winter | 35 / ~71 | "Thirty years after the kite." Isa's last page read aloud. Four endings. |

All the ages and gaps add up (2, 5, 12, 20, 30 years, and "two years" for the kite). Wren's knowledge climbs cleanly: she asks (5, 8, 10, 12), acts (15 attic, 17 journal, 19 rule), then asks straight out on the ridge. `readJournal` is now always true (ch7 l.429 sets it unconditionally), so no line can assume a journal that wasn't read. The live journal flag is `journal` (cal | wren). ch8 and ch9 handle it; ch10 does not (fix 1).

## Fixes, ranked

### 1. ch10 handover: Wren "never knew" a page she has read since seventeen. Every Wren path.
**File:** `ch10.js` `beatLetGo` l.341
**Current:** `'I always thought the kite was yours.'`
**Replace:** `'I know. I read it at seventeen. I never said.'` (keep Cal's reply `'Hers. I promised her. It took me two years.'`)
**Why:** In ch6 she says the journal "stops at Kestrel. Every page after it is blank", so she has read it to the end. On the `journal: 'wren'` path, ch7 shows her asleep "open at the last page before the blank ones". As written, the climactic reveal contradicts both. The new line also gives Wren the one kind silence in the game: she kept his secret the way he kept hers.

### 2. ch10 Rope Team last line contradicts the walk, where Cal can say exactly that
**File:** `ch10.js` `beatArrive` l.250 and `beatLetGo` l.366
**Current:** l.250 `yield C('Not too high. Promise me.', 2.6);` … fin team `'Nobody tells her "not too high." Not even you.'`
**Replace:** l.250 `yield C('Not too high. Promise me.', 2.6); SL.flag('oldPromise', true);` and fin team `SL.flag('oldPromise') ? 'You told her "not too high" today. Watching her run, you take it back.' : 'Nobody tells her "not too high." Not even you.'`
**Why:** On a Team run, holding at the walk choice makes Cal say "Not too high. Promise me." to little Isa. About three minutes later the final caption says nobody tells her that, "not even you". This came in with round 2. The variant turns it into Cal's last bit of arc instead of an error.

### 3. ch3 raft: "Did Mum drown?" undoes ch1 and ch2
**File:** `ch3.js` sunset beat l.336–337
**Current:** `'Dad? Did Mum drown?'` / `'No. She fell. On a mountain called Kestrel.'`
**Replace:** `'Dad? When Mum fell, was it like going under?'` / `'It was quick. On a ridge called Kestrel.'`
**Why:** At 5 she knows Isa "went up the mountain". At 8 she asks "Did she ever fall?" and "Then why did—". At 10, asking whether Isa drowned reads like an amnesia bug. The new line ties her question to her own near-drowning. "It was quick" is something only a witness could say, and it is a second lie: ch9 shows Isa's word coming up the rope first. The next line, "Why didn't the rope catch her?", still finishes ch2's "Then why did—".

### 4. ch9 held path: "Mum fell here. Didn't she." repeats on every branch
**File:** `ch9.js` `aloneSeq` l.284
**Current:** `'Mum fell here. Didn\'t she. Right here.'`
**Replace:** `'I\'m up. ...I\'m still here, Dad.'`
**Why:** On the told path Cal has already said "North side." twice, so she is asking something she knows. On the kept path, dawnLines asks it again about a minute later ("That's what happened to Mum. Isn't it." / "...Yes."). The new line leaves the realisation to dawn, where it is answered, and puts Isa's word (HERE) in Wren's mouth whether or not Cal sent it.

### 5. ch5: "She climbed there" has no "there" unless you were listening
**File:** `ch5.js` `script()` l.25, quiet entry `w`
**Current:** `'She climbed there. With you. Before me.'`
**Replace:** `'Kestrel. She climbed it with you. Before me.'`
**Why:** The referent (the guidebook with Kestrel circled) only shows as `sub` if the player stops pulling. A player who pulls hears "there" about nothing. Naming the ridge also plants ch7's "Kestrel, the first year" on every path.

### 6. ch5 aftermath: on the snapped path the rope is still in one piece
**File:** `ch5.js` `beatAfter` l.431
**Current:** `'Isa\'s rope is still on the kitchen floor. Ragged end up. She\'ll ask again.'`
**Replace:** `res === 'defied' ? 'Isa\'s rope on the kitchen floor. Two pieces now. She\'ll ask again.' : 'Isa\'s rope is still on the kitchen floor. Ragged end up. She\'ll ask again.'`
**Why:** On the defied path the knot says "snapped", the logbook says "Isa's rope snapped in my kitchen" and the ch8 lantern says "the rope in two pieces on the floor". The scene itself says it is whole. The fix also cashes in "It has parted once already."

### 7. ch9 held path: "You sent it back" when Cal sent it first
**File:** `ch9.js` `beatDawn` l.488 and `logbook` l.501
**Current:** `'Short, short, long. You sent it back.'` / `'Her word came over the crest. I sent it back.'`
**Replace:** `SL.flag('ridgeJump') ? 'Short, short, long. You sent it back.' : 'Short, short, long. You sent it first.'` and `F.ridgeJump ? 'Her word came over the crest. I sent it back.' : 'I sent Isa\'s word over the crest. She sent it back.'`
**Why:** In `aloneSeq` she tugs SAFE, Cal answers HERE, and she answers with short, short, long. The dawn line and the logbook have the order backwards there. "You sent it first" is also the bigger moment for the man who held on.

### 8. ch7 tent: "Ask me when you're older" (ch2) never pays off
**File:** `ch7.js` `beatTent` l.437
**Current:** `'Her rope code\'s at the back. And the one with no meaning. Short, short, long.'`
**Replace:** `SL.flag('ch2here') ? 'Her rope code\'s at the back. And the one with no meaning. Short, short, long.' : 'Short, short, long. You said ask when I\'m older. I\'m nineteen.'`
**Why:** ch2's "Ask me when you're older." / "I AM older. I'm eight." is one of Wren's best plants, and nothing returns to it. The ch2here path already gets its own callback ("Behind a rock. I was eight."). Cal's "It meant 'I'm here.'" and her "That's all it meant?" follow unchanged.

### 9. Silence quote-backs switch from "you" to "I" mid-caption
**File:** `ch5.js` `beatAfter` l.417, `ch10.js` `beatLetGo` l.337
**Current:** `'You think about the times you said nothing. ' + sils[1].c` / `'You remember: ' + last.c.charAt(0).toLowerCase() + last.c.slice(1)`
**Replace:** `'You think about the quiet times. "' + sils[1].c + '"'` / `'In pencil, in the logbook\'s margin: "' + last.c + '"'`
**Why:** The `c` lines are in Cal's first person, so these come out as "You think about the times you said nothing. She asked to hold the spool. I said nothing…" ("said nothing" twice, you then I) and "You remember: she asked about Isa. I looked at the water." Quoting them as his own words fixes the voice. The ch10 version matches how the logbook draws silences (in pencil, in the margin), and it differs from the frayed walk's "In the logbook, in your own hand" (l.280). ch5's version avoids "logbook" because `sils[1]` can be this chapter's kitchen silence, which hasn't been written yet.

### 10. Two lines that now say the same thing twice
**File:** `ch10.js` `beatArrive` l.157 (solo), and `ch9.js` `afterJump` l.233
**Current:** `'Wren is home for one day between expeditions. Tomorrow, the Karakoram.'`, then Wren's `'Tomorrow, the Karakoram. Eight thousand metres. Nearly the moon.'` about 15 s later / `'In a lull, from the far side of the crest: singing. Badly. Every song she knows.'`, then Cal's `'(Badly.)'`
**Replace:** `'Wren is home for one day between expeditions.'` / `'In a lull, from the far side of the crest: singing. Every song she knows.'`
**Why:** The narrator uses up the line Wren is about to say, and the punchline Cal is about to whisper. Cutting the narrator lets the characters deliver both.

---
Not ranked:
- ch10 `quietMems` told: "She put a stone on it for you." In ch9 she places the stone *before* he tells (l.423). Better: `'Isa\'s cairn. You told her, finally. "Don\'t do it twice."'`
- "Mum's book" means three objects: the ch2 code notebook, the ch5 guidebook and the ch6–7 journal. ch7's "rope code's at the back" makes the notebook the journal. If wanted, ch2 l.331 could read `'In the rope bag she finds Isa\'s journal. At the back: dots and dashes, and words.'`
- `readJournal` is dead: always true since round 1. Harmless, but DESIGN still lists it as a choice.
