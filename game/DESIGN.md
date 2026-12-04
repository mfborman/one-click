# SLACK — a story told in rope (Builder B, lane: Body & Physics)

## Pitch
Cal put his climbing rope in the attic the year Wren's mother, Isa, fell from Kestrel Ridge.
Wren was three. Then she grew up — and everything she loved pulled upward: kites, trees, walls,
sails, mountains. Over twenty-five years and ten chapters you are Cal, and **Space is your grip
on whatever connects you to her**: a kite line, a belay rope, a hand under her back in the lake,
a mainsheet, the rope in a fight, the rope across a crevasse. The whole game asks one question
with one button: **how much slack do you give someone you're terrified of losing?**

## Core mechanic (one law, every chapter)
- **HOLD Space = the line comes to you / stays.** Reel in, take in, brake, grip, pull, support.
- **RELEASE = the line goes to them.** Pay out, let it run, let her float, ease, give, let go.
- The world is simulated: verlet rope, kite aerodynamics, pendulum falls, buoyancy, boat heel.
  Gameplay is driven by real quantities — slack (rope length − distance), tension, fall distance,
  heel angle, stamina — and the rope you see is the rope you're simulating.
- **Climax inverts the verb.** On Kestrel Ridge, when Wren falls off one side, holding on drags
  you both. The only save is to *let go* — throw yourself off the other side so the rope balances
  over the crest. Forty minutes of "hold" become one release.

## Why presses carry strategy (not "press to advance")
- **Two-sided tension everywhere.** Too tight = she is short-roped, yanked, smothered
  (*Freedom* drops, she says so). Too slack = longer falls, she gets hurt or scared (*Trust* drops).
  Neither "always hold" nor "never hold" works in any chapter.
- **Read-ahead physics.** Gusts are visible as dark ripples crossing water/sky before they hit;
  slips are telegraphed by shaking limbs and chalk puffs. You decide *before* the event.
- **Budgets.** Line strength (snap if over-tensioned), grip stamina/pump, nerve, her patience,
  daylight/storm clock. Resting costs time; pushing costs stamina.
- **Calls.** Wren shouts "Slack!" / "Take!" / "Ease!" — sometimes *wrong* (she's learning).
  Obey (trust her) or override (keep her safe). Both have costs.
- **Not pressing is a choice.** Every gesture moment (take the spool, catch her jump, interrupt
  her in the fight) has a visible window and a written silence/no-press outcome.
- **Mastery layer.** Soft catches (release a hair at impact), feathered lowers, gust-surfing,
  dyno timing on climbs — skilled play earns extra lines and better outcomes, never gates the story.

## Characters
- **Cal** (you) — ex-climber, single father, careful to the point of fear. Ochre coat.
  Leitmotif: falling 5-3-2-1.
- **Wren** — 5 → 30 across the game. Red coat like her kite. Leitmotif: rising 1-2-3-5.
- **Isa** — her mother, present only as memory: pale gold silhouette, her journal, her knot.
  Her journal line (found in ch7) is the climax hint: *"When one falls, the other jumps."*

## Hidden state (shown through the world, never as numbers)
- `trust` (0–100): does she believe you'll be there? Up: good catches, answering her calls,
  being there when it counts. Down: she gets hurt by slack, you miss the catch, you snap the line.
- `freedom` (0–100): does she feel you let her rise? Up: giving the line, letting her float,
  "one more climb", following her calls. Down: short-roping, over-catching, winning arguments.
- Visible proxies: palette warmth, the gap between the two figures, her posture, whether the
  two leitmotifs harmonise, and the **knot cord** (one knot per chapter, its type/colour from the
  outcome) shown on the title, pause and in the finale.
- Flags (callbacks): `gaveSpool`, `oneMore`, `caughtJump`, `heardTruth`, `followedCalls`,
  `readJournal`, memories kept in ch8, `ridgeJump`, etc. — quoted back 2–6 chapters later.

## Chapters (as built; first-time estimate, interactive majority)
| # | Title | Age | Tether / verb twist (as implemented) | Min |
|---|-------|-----|----------------------|-----|
| 1 | **Line** | 5 | Kite: HOLD reels in (it comes in and dips; keeps it up in a lull), RELEASE pays out and it climbs; gusts lift it; gusts/lulls telegraphed as dark/glassy patches on the sea; snap & crash. Fly to her three wishes: gull (let it out), cloud (pull it down into it), moon (ride a gust up). Twist: give her the spool — then HOLD *her* as the kite drags her down the sand. Walk home: "hold her tighter / let her dream". | 5 |
| 2 | **Belay** | 8 | Top-rope: HOLD takes in slack, slips are telegraphed (shake + chalk), fall distance = slack (ledge/deck if too much); answer "Slack!"/"Take!"; hauling her up nags. Twist: lowering (release runs, hold brakes, ledge bump). Choice: one more route at dusk. | 6 |
| 3 | **Deep End** | 10 | Lake cutaway: HOLD = hand under her back, RELEASE = she floats; panic vs confidence; boat wakes on the swim to the buoy; raft (alone or beside, invisible tether with a cramp rescue); she jumps — catch or let her surface. | 5 |
| 4 | **Mainsheet** | 12 | Stern view dinghy: HOLD sheets in, RELEASE eases; heel/capsize physics; gust patches; Wren's calls (every third is wrong) — follow or override. Squall. Twist: man overboard (side view) — charge-throw the line, haul only while the swell lifts her. | 6 |
| 5 | **Tug** | 15 | The fight over Isa's things, staged as a tug-of-war on Isa's old rope. HOLD pulls back, RELEASE gives; both pulling frays the rope (fibres, creak) and it can snap; her quiet moments reveal subtext only if you aren't pulling; she quotes how many times you held her back. Outcome: Chamonix yes / no / next year / she storms out. After: give her Isa's harness or put it back. | 4.5 |
| 6 | **Second** | 17 | Sea cliff lead belay: RELEASE feeds rope, HOLD takes in; "Clipping!" needs an armful fast; soft catch = let it run as the rope bites, then HOLD. Twist: Cal seconds on her rope — HOLD coils, RELEASE reaches (hold glows when it fits), tap shakes out pump; "Take!" or climb on; the crux flake breaks and she catches you. Cliff-top: who leads next. | 6.5 |
| 7 | **Crevasse** | 19 | Glacier rope team: RELEASE walks, HOLD braces; rope dragging in the snow = deep fall, tight = yanked; jumps over cracks need slack. She breaks a hidden bridge: self-arrest (HOLD on her swing, rest between, grip budget, metres to the lip). Haul: tap to call "Kick!", HOLD while she kicks; her answer lag scales with trust; hauling dead weight saws the lip. Tent: Isa's journal. | 6 |
| 8 | **Slack** | 22 | Alone at dusk with the old kite. Eight callback memories (built from flags) drift past as paper lanterns; fly the kite into the ones you want — the line holds three. Phone call: "Don't go" / "I'll come". | 3.5 |
| 9 | **Kestrel Ridge** | 23 | Knife-edge traverse: RELEASE moves, HOLD braces; spindrift plumes telegraph gusts; storm clock punishes over-bracing. Isa's cairn: keep it or tell her what happened (Cal held on; Isa died). Cross-section: lower her down the north side — the cornice breaks. Holding drags you to the edge (the rope saws); **letting go = jumping off the south side**. Counterweight climb out: her turn HOLD, your turn RELEASE. Dawn. | 7 |
| 10 | **Let Go** | 35 | Old Cal on the chapter-one beach, winter. HOLD reels in the knot cord (each chapter's knot and label). Then the last press: hold the spool as long as you like; releasing gives it to Wren / her daughter Isa, or lets the kite go free (Frayed). | 3.5 |
| | | | **Total** | **~53** |

Each chapter is kishotenketsu: a safe teach beat → pressured beat → twist that changes what
the button means → quiet conclusion + a knot. Intensity alternates (5 and 8 are rests after 4 and 7).

## Branching & endings
Endings are decided by `trust` × `freedom` (the ridge jump/hold is worth ±6 on both):
- **Rope Team** (trust ≥ 55, freedom ≥ 55): she guides big ridges; you give the spool to her daughter Isa.
- **Short Rope** (trust ≥ 55, freedom < 55): she stayed close and safe — never higher than you could reach.
- **Free Solo** (trust < 55, freedom ≥ 55): home for one day between expeditions; she takes the spool.
- **Frayed** (both < 55): a postcard a year; nobody to give it to — you let the kite go.
- Callbacks: `heldBack` count (ch5), `alps` (ch6 opening line, ch8 memory), `sawMap`/`sawHarness`
  (ch7 dialogue), `readJournal` (ch9 echo at the fall), `kept` memories (ch8 → ch10), `ridgeJump`
  (ch9 dawn), knots for every chapter (pause, title, ceremony, credits). Credits list endings found
  and one hint toward an unfound one.

## Saves & tech
- Autosave (localStorage, primary + backup slot, try/catch, in-memory fallback + notice) at every
  chapter start and beat boundary; title offers **Continue** (with "Previously…" line) / New / Settings.
- Title & pause: tap = next option, hold = confirm (fill ring). Esc = pause (Resume / Settings / Save & Quit).
  Settings: Assist (wider windows, slower events), Reduced motion, Text speed, Volume.
- Pause on blur; lost-keyup safe. 1280×720 logical canvas, letterboxed, HiDPI.
- `window.__game` {state, chapter, beat, skipTo(n, beat)}; `?debug=1` (digits 1-9/0 jump to chapters, overlay, fast text).
- `node variants/b/selftest.js` — save/load round trip, corrupt-save recovery, ending table,
  rope/kite/boat/fall simulations stay stable and behave (no NaN, snap, capsize, catch distance).
- Files: `index.html`, `js/core.js` (pure logic, node-testable), `js/sim.js` (pure physics),
  `js/audio.js`, `js/engine.js`, `js/art.js`, `js/scenes.js` (title/credits), `js/climb.js` (wall, climber poses, belay rope), `js/ch1.js`…`js/ch10.js`.
- `selftest.js`: 21 node checks (+1 in the browser: all ten chapters registered).

## Merged additions (final build)
- **Isa's tug code** (from *Harrow Light*'s flash code): short tug = tap, long tug = hold, pause ends a word.
  SAFE, OK?, TAKE, SLACK, COMING, HERE. Taught in ch2; spoken out of sight in ch6, ch7, ch9. Tugging competes with
  belaying (a tug on a hard move can pull her off), unanswered questions are silence and get quoted back. `js/tug.js`.
- **Cal's logbook** (from *Night Exchange*'s shift report): after each knot, a handwritten page sums up what your
  choices did, with a "something will remember this" line when a callback was set.
- **Silence ledger**: every no-press window is recorded as "unsaid" and quoted in ch5, ch8 (lanterns) and ch10.
- **Pacing**: ch1 optional daytime-star challenge; ch3 tightened (fish scare, dragonfly, duck race); ch8 rebuilt
  (~7 min: lanterns, squall, phone call, tide); ch10 rebuilt (wishes, tide-line walk, memories that play only while
  you don't press, final spool release). Title shows endings found + hint.
- **Art**: full procedural characters per age, animated; new title and per-ending credits scenes.
- Bot playtime is now ~47 min (near-perfect play); a first-time human is estimated at 55–65 min.

## Round 1 story pass
Merged from `docs/audits/round-1-story-1.md` (intrigue) and `round-1-story-2.md` (depth).
- **Reveal ladder / dramatic irony.** ch1 opens on "Two years since Kestrel Ridge" and Cal's logbook admits "I didn't tell her I went too";
  ch2 "You haven't felt it come up a rope in five years"; ch3 logbook: "I was the other end"; ch4 his hands won't open after the rescue and
  Wren asks "Were you there?"; ch5 Isa's rope came home sawn ("It has parted once already"); ch7 "Kestrel, the first year... Did you jump?";
  ch8 an *unsaid* lantern: "Kestrel. The rope going light in your hands."
- **Cairn (ch9).** Told: the confession uses the raft lie, the hands, her word coming up the rope, the rope going light; Wren: "Don't do it twice."
  Kept: Wren asks "Who was?" and the narrator gives the player the truth anyway. Whoever kept the journal reads Isa's own Kestrel line first.
- **Dawn (ch9)** is `SL.dawnLines(flags)` in core.js: jump × told × tent answer, 12 distinct paths; every kept-secret path ends with Wren learning it
  ("...I held on. That time, I held on." / "Yes."). Then Venus (she finds it for him now) and a hook: "She's already looking at the next ridge."
- **"Would you? Jump?" is a choice (ch7):** HOLD `"I'd hold on."` / WAIT `let the wind answer` → flag `jumpAnswer` (hold | quiet). Echoed at the fall
  (after Isa's rule: your own "(I'd hold on.)" or her "(Would you? Jump?)") and at dawn.
- **Wren's flaw:** ch7 tent, she owns the snow bridge ("I wanted you to see me not need the rope"); ch9 "Checking the snow. Not rushing it." — the cornice
  breaks anyway. ch5 she names what she counted (the kite, "Not today", the raft, "Not too high").
- **Payoffs:** ch9 harness before the lower ("They'll hold."), singing badly on both ridge branches, ch8 call uses the raft promise (`otherEnd`),
  ch6 Cal's own want ("I didn't let myself") + Kestrel hook, ch5 closes on the ragged end ("Not yet.").
- **Endings (ch10)** clearly distinct: Rope Team ("No." / "...Good.", "Let her run", "Higher than the house, Isa!") vs Short Rope (teaches top-rope,
  "Every day. ...Don't make her.", "Both hands, Isa. Don't let go." / "Wren. Let her run.", hand hovering by the spool). Cal says "Here." after the
  handover if he answered Isa's word on the ridge. The cairn choice reaches the quiet memories.
- **Silence ledger:** unanswered questions are marked `gap` (tug asks, raft, harbour "No.", kitchen, tent); ch5 and ch10 answer gaps with
  "You do that." / "I never knew what to say back." instead of praising them.
- **Continuity fixes:** ch10 "fifty years" → thirty (×2); Frayed ending line: postcards, not phone calls; ch8 journal line when Cal kept it;
  `kiteLost` now read (ch10 new red kite); ch10 hands "Not fear, these days. Just years."; ch5 "With you. Before me."; ch5 harness strap no longer
  reads as Isa's bad sewing; ch10 kid remembers the star.
- selftest: +7 checks (frayed postcard, distinct ending lines, dawn paths: coverage, distinctness, truth on every kept path, "twice", tent echo).

## Round 1 playability pass
Merged from `docs/audits/round-1-play-2.md` (ch4–10 retention) and `round-1-play-1.md` (first 15 minutes). Rule: failures are fair,
telegraphed and quick to retry; no state can stall; every press gets feedback. Each bug was reproduced in Playwright before the fix.
- **Soft-locks:** ch6 lead fall no longer re-arms the catch hit-stop (a 5 s fall on a taut rope froze the game forever); Cal's seconding fall
  has a 5 s timeout; tug asks time out at window + 3 s even while Space is held; ch6 `atTop` resets for the second (the crux and the top
  fired at the foot of the cliff); ch7 walk yank no longer flickers at the 0.05 m threshold (holding stalled the beat with no feedback).
- **Fair failure:** a repeated slip (same ledger note) costs trust only twice per chapter (`SL.capRepeat`, core.js), so clumsy hands never
  decide the ending. ch7 haul: lip collapses can't sink her below 3.2 m, the saw stops after two and the rule is hinted, kicks keep one rhythm
  at any trust. ch4: the scripted boom can't capsize the boat. ch6 roof: the hard move comes before her OK?, so a prompt answer is safe.
  ch9: letting go after the cornice needs 3 s (or a press first) and 0.5 s of release, with a "HOLD to dig in — or let go" prompt.
  ch1: holding her during the spool run actually reaches her; the kite gets a fixed 0.6 s to react once the line goes red; relaunches have
  2.5 s grace; snaps stop costing trust after two, the spare lands at her feet, wish rings widen after 40 s, Assist is offered after 3 snaps.
  ch3: Cal holds her through the intro (no near-drowning before the hint). ch4 throw: tolerance widens per miss, a landing tick while charging.
- **Readability:** choices sit on a pill at top centre; anchored captions avoid each other and the pill; nothing draws through the pause menu;
  the logbook prompt and the breath ring are labelled; approaching ch1 gusts also show as a band in the sky (readable at any zoom); the title kite
  stays in frame. ch5 chalk lines sit where the outcome flips. ch8: a full line asks (HOLD 1 s to swap the oldest, release to let it pass),
  and the kept memories are named under the slots.
- **Pacing / hints:** ch10 reel faster, quiet list ≤ 10 at 5 s, wishes time out at 30 s with a wider ring at 15 s. Repeating hints for
  hold-forever / never-press players: ch1 launch, ch3 float, ch4 rig, ch7 walk, ch9 counterweight.
- **Replay:** every chapter start saves a snapshot (`snapN`); once an ending is found, the title offers **Chapter select** (tap = next,
  hold = choose; long lists scroll) and replays from that snapshot with the choices made before it.
- selftest: +4 checks (trust cap; ch6 hit-stop soft-lock, ch7 always-hold haul, ch9 deliberate jump — chapter code run in node on stubs).

## Round 2 story pass
Merged from `docs/audits/round-2-story-1.md` (hook, seams, Isa's mystery) and `round-2-story-2.md` (dialogue craft). Rule: subtext over
explanation; every motif planted early is cashed in later; anchored bubbles stay at or under 70 characters (two rows).
- **Hook:** chapter opening lines start after the title card (runner waits 3.4 s, not 1.2 s). ch1 opens on "You came down with half a rope.";
  Wren says "Let it GO, Dad! Give it string!" at every launch, and adult Wren says it again as ch10's 6 s nudge (no more "You can let go now").
- **Isa's last page:** ch7 tent ends on the journal's last page (read or not); ch10 opener "The kite was never your idea."; before the final
  press, Isa's voice reads "After Kestrel: a kite for Wren. A red one." and Cal: "Hers. I promised her. It took me two years." ch1 recap matches.
- **Plants and payoffs:** ch1 Wren says "I'm flying it, Dad! I'm FLYING it!" (quoted in ch8 and ch10) and "It's got my NAME on!" (the crayon
  spool); ch2's knot ritual returns at the ch9 lower ("Is it a good knot?" / "Your mum's knot. Never ever."), with the cairn sling tied in a
  figure eight; ch3's duck race (`duck` flag) returns as the granddaughter's "Race you, gull!" and Wren's aside; ch5 opens on the ragged end.
- **Holes fixed:** ch9 told path: Cal says "North side." before lowering her; keep path: "Fine. Tell me at the bottom." and the wind cuts Cal
  off; put-back harness: Cal "re-did the stitching" (no orphan "They'll hold."); Wren is 23 in ch9 (Isa died twenty years ago, July was
  announced at 22); ch10 child says "Granny Isa"; ch10's handover quotes only silences from ch1–9; ch9 fall echoes "(Don't do it twice.)"
  on the told path. Ages: Wren 35 and Cal ~71 in ch10 (Cal is 53 in ch6).
- **Endings:** Team ends "Nobody tells her ‘not too high.’ Not even you."; Frayed says "her name" once (postcards in the kite box, "never once
  written back"); Solo's moon wish follows the ch1 star.
- **Logbook:** ch7 and ch9 have hand-written pages (the ridge, the cairn, the dawn); `calVoice` turns every "you" into I/me ("She caught me.").
- **Bubbles:** lines over 70 characters trimmed (ch1 star, ch2 code, ch6 ledge, ch8 call, ch9 traverse/cairn/dawn, silence quote-backs);
  composed lines over 70 characters wrap at 560 px instead of 380. Seam lines added at ch4 and ch8 openers; recaps name the open question.

## Round 2 playability pass
Merged from `docs/audits/round-2-play-2.md` (replay and robustness) and `round-2-play-1.md` (full-run pacing). Each must-fix was
reproduced in Playwright on the pre-pass tree and re-checked after.
- **Menus (data loss):** the key-up that ends a hold-select (or the hold that opened a menu) no longer also moves the cursor, so
  Save & Quit → hold lands on Continue, not New Game. New Game and Chapter select over an existing save are `confirm` items: the first
  hold only arms them ("Hold again to overwrite your save · tap to keep it"), a tap disarms. Enter ignores key-repeat.
- **Saves:** `SL.checkpoint` keeps the state as of the beat start; `pagehide` and Save & Quit write that (`SL.saveResume`, live play time
  only), so a resumed beat replays once and its stats can't be farmed.
- **Pause mid-hold:** Esc or blur with Space down freezes the hold. After resume it stays held until a real key-up, or until a fresh press
  takes it over; the key-up of the menu hold that chose Resume is swallowed. ch9 no longer jumps and ch10 no longer lets go by itself.
- **Stalls:** ch1 launch re-hints every 12 s and gives the line after 40 s; the lift waits 45 s at most; each ch1 wish keeps its clock
  across snaps and completes itself after 90 s or 6 snaps ("That's close enough, Dad!"); ch10's launch re-hints and resolves after 40 s.
  ch5's "take the ragged end" tap moves on after 15 s.
- **Captions:** a same-speaker line is never cut before it has been readable as long as it would be at Normal (min 1.2 s), divided by the
  text speed, so Slow always reads longer than Normal (measured: unreadable lines at Slow 10 → 5, Normal 7).
- **Endings follow a style, not the hands.** Two axes, both chosen by the player:
  - freedom: HOLD (hold on, fight, take the sharp end) vs WAIT / let go at the choices and on the rope;
  - trust: answering her questions on the rope vs leaving them hanging (`SL.PRESENCE` = ±7 per question in `tug.ask`, on top of each scene).
  - Stats drift a quarter of the way back to 50 at the start of ch II–IX (`SL.drift`, once per chapter), so recent chapters count most and
    the ridge still matters. `capRepeat` now zeroes a repeated outcome (same note) after two per chapter, gains as well as losses:
    intended, so catch quality and sailing reflexes can't pin trust or freedom at 0/100.
  - Style bots, full runs ch1 → credits: hold + answer → **Short Rope**; let go + answer → **Rope Team**; hold + silent → **Frayed**;
    let go + silent → **Free Solo**; coin-flip choices + answer → Rope Team. Title and credits hints (`SL.HINTS`) name the style that
    reaches the next unfound ending. selftest replays the recorded per-chapter rows of these runs.
- **Pacing (play-1):** ch6 teaching slip moved to y 7.0 (following the hint now gives a soft catch); ch2 lowering warns "Ledge! Slow!" and
  bumps only above 2 m/s (capped note); ch1 gull and moon moved out of the launch path (the moon asks for line); ch4 calls every 5–9 s;
  ch3 cramp rescue gets 4 s of grace and no second rescue; ch5 opens with the player taking the ragged end; ch9 traverse holds gusts until
  the rule is read, lowering is under the player's hand while the knot ritual is said, and on the held-on path she climbs only while you
  keep still. Press feedback added for the ch6 coil, ch9 brace/steps and ch3 hand. No content was trimmed (full bot runs 44.5–46.7 min).
- Also: ch9 lightning flash off under Reduced motion; ch1 Assist hint names Settings for Space-only players; the title knot cord hides
  under sub-menus; Chapter select shows last run's knot labels.
- selftest: +9 checks (menu release, New Game confirm, mid-beat resume, pause/blur mid-hold ×2, ending table by style, hints, drift, repeat cap).

## Round 3 story pass

From `docs/audits/round-3-story-2.md` (continuity), all ten fixes plus two of the unranked notes:
- **ch10 handover:** Wren no longer "always thought the kite was yours". She read the last page at 17 (ch6): "I know. I read it at
  seventeen. I never said." Her one kind silence: she kept his secret the way he kept hers.
- **ch10 Rope Team:** holding at the walk choice sets `oldPromise`; the last caption then reads "You told her "not too high" today.
  Watching her run, you take it back." instead of "Nobody tells her… Not even you."
- **ch3 raft:** "Did Mum drown?" (she knew at 5 and 8) → "When Mum fell, was it like going under?" / "It was quick. On a ridge called
  Kestrel." (Cal's second lie: ch9 shows Isa's word coming up the rope first.)
- **ch9 held path:** Wren's last line is "I'm up. ...I'm still here, Dad." (the realisation is left to dawn, where it is answered). Dawn
  and logbook say Cal sent Isa's word *first* on that path ("You sent it first." / "I sent Isa's word over the crest. She sent it back.").
- **ch5:** quiet line names the ridge ("Kestrel. She climbed it with you. Before me."); on the defied path the rope is "Two pieces now".
- **ch7 tent:** if Cal said "Ask me when you're older" in ch2 (`ch2here === false`): "Short, short, long. You said ask when I'm older.
  I'm nineteen."
- **Silence quote-backs** are quoted as Cal's own words: ch5 "You think about the quiet times. "…"", ch10 "In pencil, in the logbook's
  margin: "…"" (no more you/I switch mid-caption).
- **Doubles cut:** ch10 Free Solo narrator no longer says "Tomorrow, the Karakoram" before Wren does; ch9 narrator no longer says
  "Badly" before Cal's "(Badly.)".
- **Objects:** ch2's rope-bag notebook is Isa's journal ("At the back: dots and dashes"), so "Mum's book" is one object from ch2 to ch10;
  ch10 told-path memory is "You told her, finally. "Don't do it twice."" (she placed the stone before he told).
- `readJournal` is always true since round 1 (ch7); the live journal flag is `journal` (cal | wren). Left in place, harmless.
- No selftest string changed. Touched beats played in Playwright (`?debug=1`, skipTo ch2.2, 3.4, 5.2 defied, 7.4, 9.3/9.4 held, 10.0/10.5
  team and solo): lines appear, no console errors.

From `docs/audits/round-3-story-1.md` (do the four endings land), items 1–8:
- **The release is the last press.** The ch10 logbook page writes itself, waits 4 s and closes (no "Space —" pill, no pencil regret line;
  it ends on "That's the last of the rope."), then credits. One silence reads "Said nothing once, when it counted. It came back today."
- **ch9 dawn closes per ending** (`SL.ending` is fixed by then): Team "already looking at the next ridge", Short "She looks at it a long
  time. Then at you.", Solo "already picked the next ridge. She doesn't ask.", Frayed "She coils the rope before you're up."
- **The last knot reads the grip:** > 14 s "held to the last, then let go", < 3 s "let go when asked", else "let go".
- **Frayed:** the kite goes "toward her mountains"; `wroteBack` (hold "write back tonight") is paid off in the last caption.
- **Each ending's `fin` is the last caption:** the Isa-laughing coda moved before it, after the squeeze.
- **Camera** lifts the ground in the grip/let-go phases so the last caption sits under the figures, not over them (kite still in frame).
- **No double quote:** the walk reads `SL.silences(0, 9)`, so it never quotes the same silence as the handover. ch10 reel: "Not all of it.
  The parts that mattered." (ch8 kept three).
- Not done: Solo's "you hold her hand" still isn't drawn (Wren stands ~1.4 m from Cal; Cal's hand hangs). Played all four endings from
  ch9 dawn to credits in Playwright with no press after the release: credits reached, no console errors.

## Round 3 playability pass

From `docs/audits/round-3-play-1.md` (first-time feel) and `round-3-play-2.md` (moment-to-moment fun):
- **ch4 calls:** a call is judged over 1.6 s *after* a 0.6 s reaction lag (× Assist). Obeying "Trim!" 350 ms after the line types
  now counts (Playwright: 0 of 4 obeyed trims scored "I SAID trim!", was 2 of 3).
- **A fumbled rope answer is a try, not a silence.** A tug that isn't a word, a pulse the wind ate, a hold of 1.5–3.5 s (not a
  brace in a gust) and a card word the question doesn't accept all say why in the tug HUD, mark the ask `tried` and give it up to
  +4 s to try again. An ask that times out after a try stays `'silence'` for callers but costs no presence and writes no ledger
  gap; ch2/ch6/ch7/ch9 skip their own "left her question hanging" penalty when `a.tried` (ch2: "Huh? That was gobbledygook!").
- **Notes everywhere they matter:** `coach: true` (ch2 rope telephone, ch7's first "Ask with the rope") explains fumbles with no
  question open; a one-tug word reads "the pause ended the word — tug it all in one go". The HUD box grows to hold the note.
- **Stale HUD:** pressing a new word clears your last one; a question with no word of hers clears her old row.
- **Assist** widens the code itself: pause 1.3 s, hold-limit 2.2 s (the meter follows the live parser). Meter labels 13 px / 80%.
- **Whispers** sit on a dark pill (readable on ch9 snow and every sky), spaced so stacked pills don't overlap.
- **ch7 tent:** Wren taps HERE on a rope drawn between the sleeping bags (quiet ask, 9 s); tapping it back sets `ch7here`, +1 trust.
  All story lines kept.
- **ch10 last hold strains:** while held, tremor, creak, heartbeat and wind rise over 12 s, the kite pulls harder and the camera
  pushes in; at 3 s Isa/Wren react ("It's pulling, Grandad!"). The release cuts creak and heart, whooshes, slow-mo 0.5, a burst.
- **ch9 counterweight:** the climb ends at ~8 turns, so turns 7–8 are the hard ones (1.9 s, slip at 0.3 s); every turn throws
  spindrift and a growing shake; a gust line at turn 4, "Last bit! Don't you dare let go!" at turn 7; creak rises with her weight;
  three slip lines rotate; at the top slow-mo and Wren's and Cal's motifs meet.
- **ch6 soft catch** has its own signature (slow-mo float, two bright notes, warm motes) instead of a smaller hit-stop.
- **ch5:** Cal's own pull creaks even when she goes slack. **ch4:** an arriving gust shakes, whooshes and throws bow spray.
- **ch1:** from the third snap the relaunch is quick (0.5 s, rotating Wren lines, no trailing wait); the 6-snap give-away waits 3 s
  after the wish line. **Free Solo** last caption now matches the drawing: "…she holds the line, and you watch her hold it."
- Not done: ch2 rule-hint timing (the teach hint already says "then pause"); ch2 catch has no soft/hard split, so it is unchanged.
- selftest: +6 checks (tug.js against stubs: real silence, garbled answer, over-long hold, retry after a late fumble, stale HUD,
  Assist timing); each fails on the pre-pass code.

## Try-it tutorials (user playtest: "let me try before it punishes")

Every chapter now teaches each new move as an interactive step before anything can fail or count.
- **Engine:** `yield* SL.practice({text, nudge, done, need, max, fail})` shows a top-centre panel (live SPACE keycap, the
  instruction, a progress bar when `need` > 0). The step ends when `done()` has held for `need` s; after 12 s the text swaps to
  the plainer `nudge` and the border pulses; after `max` s (× Assist) it moves on anyway, so a panel is never a wall. `fail()`
  ends it early (returns false) so a chapter can say why and offer the step again. `SL.go` clears the panel.
- **Rule:** while a step is up the move can't hurt: no snap, fall, sink, capsize or score. Mistakes are explained and retried
  (2–3 tries), then the real section starts from scratch, so practice never uses up the scene's progress.
- **ch1:** throw (hold), let go (line runs out), hold (reel in, the kite comes down), let go (it climbs); a practice gust with
  no snap (3 tries, "See the line go red? Hold through a gust and it snaps"); the Wren twist practises hand-on-shoulder, let go,
  and holding her just before a gust reaches her (2 tries, she can't fall).
- **ch2:** take in the slack, let go once it's snug, a practice slip (brake hand stops falls at 1 m, 3 tries); lowering and
  a free ledge pass; SAFE/TAKE taught on the panel; first Slack and Take calls each get a panel.
- **ch3:** hold to support her, let go so she floats, hold again as the breath ring goes red (she can't go under; ring turns
  red at 40%); dock-wake practice; raft hang back / swim to her. After a cramp, panic built while held can't fire a second rescue.
- **ch4:** rigging, a no-capsize gust, Trim!/Ease! calls, overboard (3 free throws, bright marker, haul practice).
- **ch5:** take the rope; pull, give, and quiet on a rope that can't snap.
- **ch6:** lead belay feed / take in / clip / a slow-motion test fall; seconding coil and reach (window 1.3 s, ±0.2 × Assist)
  and shake-out.
- **ch7:** walk, brace, a practice jump; arrest and haul practice.
- **ch8:** dip and climb, first lantern and the pale lantern with retries, the full-line panel, a practice gust before the squall.
- **ch9:** walk/brace with a practice gust (no stumble, storm clock paused); spindrift telegraphs upwind; lowering practice;
  the counterweight's first two turns can't slip.
- **ch10:** launch, let go, dive and climb, knot the cord, the moon-gust hint. The last press is untouched.
- Side effects: a slow first-timer in ch4 now usually earns "You got me" (+6 trust) since practice throws add no cold.
- Not verified: Assist mode with the new steps; real human feel (bots follow the panel at 400 ms).

## Chapters menu
The title menu always has **Chapters** (between New Game and Settings): pick any chapter and play it from its start. A
chapter you have reached replays from its stored snapshot (your choices before it are kept); one never reached starts from a
fresh state. Over a save it asks for a second hold, like New Game. `SL.ALL_CHAPTERS_OPEN` (top of `scenes.js`) is `true` for
testing, so every chapter is listed; set it `false` and only reached chapters are listed (the item hides until chapter I starts).

## ch4 pacing and Wren's calls (user playtest: "takes way too long", "takes the next key input")
- **Weather** (`weather(gap, k)` replaces `gustLoop`): a quiet stretch (rig 8–12 s, race 6–10 s, squall 4–7 s), then one of
  a puff (faint water, sail through it), a gust (ease), a long hard gust (stay eased till it's gone) or a double (trim in the
  gap, ease again). Strength ×0.85 rig, ×1 race, ×1.1 squall.
- **Shorter legs:** rig free sail 60 m (was 95), race 160 m with marks at 55/110 (was 330), squall 130 m to the boom at 65%
  (was 200). Rivals 2.25 / 2.6 m/s (×~0.91 noise). Sim and browser bot: rig ~53 s, race ~80 s, squall ~32 s with intros
  (was ~90 s, ~300 s, longer). Easing for all dark water places second; reading it well wins; a capsize usually costs a place.
- **Calls come off the water:** "Ease!" ~2.2 s before a real gust (amp > 4), "Trim!" once it has passed and the sail is
  still out, or after 14 s of nothing; at least 4 s apart; every third call is wrong, as before.
- **Judged over 2 s (× Assist):** whichever she sees more of, pulling or letting out, from the moment she calls. A panel
  under the sky shows the word, a bar filling with what you did (gold = pulled, blue = let out), a mid-line, then ✓ or ✗.

## ch7: the ridge rule, made plain
In the tent Wren reads Isa's rule and says what a first-time player thinks ("That sounds like falling together"). Cal
explains the counterweight in five short lines while Isa's journal page fills in above the tent, one pencil panel per line:
tied together on the crest → one falls, the other can't hold → the other jumps off the far side → the rope over the top
holds them both. Then: "Everything in you screams hold on. That's what drags you both off." / "So the jump is the rescue."
The page fades after the "Would you? Jump?" choice. Adds ~30 s to the tent. (`drawSketch`, `sketchPanel` in ch7.js.)
