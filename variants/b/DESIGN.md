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

## Chapters (first-time estimate, interactive majority)
| # | Title | Age | Tether / verb twist | Min |
|---|-------|-----|----------------------|-----|
| 1 | **Line** | 5 | Kite on the beach. Hold reel/release pay out; read gusts; snap risk. Twist: she asks for the spool — give it and *hold her* instead as the kite drags her down the sand. | 5 |
| 2 | **Belay** | 8 | Top-rope at the crag. Take in her slack as she climbs, lock for slips, answer "Slack!/Take!". Twist: lower her (feathering). Choice: "one more" hard route at dusk. | 6 |
| 3 | **Deep End** | 10 | The lake. Hand under her back: hold = support, release = she floats alone; panic vs confidence; boat wakes. Twist: she jumps from the raft — "catch me?" (catch or let her surface). | 5 |
| 4 | **Mainsheet** | 12 | Sailing dinghy. Trim/ease against gusts; heel & capsize physics; her calls can be wrong. Twist: man overboard — charge-throw the line, haul in time with the swell. | 6 |
| 5 | **Tug** | 15 | The fight about Isa's gear, staged as tug-of-war. Pull when she slackens, give when she pulls; both pulling frays the rope; her quiet moments are only heard if you aren't pulling. | 4.5 |
| 6 | **Second** | 17 | Sea cliffs. Lead-belay her (big slack for clips, soft catches). Twist: Cal climbs for the first time in 14 years — hold to coil/reach, release to latch, pump & nerve. | 6.5 |
| 7 | **Crevasse** | 19 | Glacier: keep the rope right between you; she breaks a snow bridge — self-arrest (hold!), dig in on her swing, haul in rhythm with her kicks. Isa's journal. | 6 |
| 8 | **Slack** | 22 | Alone with the old kite (ch1 repeated with variation). Memories ride the wind; you can only reel in three. Rest chapter. | 3.5 |
| 9 | **Kestrel Ridge** | 24 | Simul-climb in wind, brace gusts against the storm clock, the step. She falls north — **let go** and jump south. Counterweight climb back up together. Isa's cairn. | 7 |
| 10 | **Let Go** | 30+ | Old Cal, the beach, shaking hands on the spool, the knot cord as memory reel. Final release. | 3.5 |
| | | | **Total** | **~53** |

Each chapter is kishotenketsu: a safe teach beat → pressured beat → twist that changes what
the button means → quiet conclusion + a knot. Intensity alternates (5 and 8 are rests after 4 and 7).

## Branching & endings
Endings are decided by `trust` × `freedom` plus the ridge outcome (jumped / held on):
- **Rope Team** (trust ≥ 55, freedom ≥ 55): she leads, you follow; the kite is flown by both hands and let go together.
- **Short Rope** (trust ≥ 55, freedom < 55): she stayed close and safe — never higher than you could reach.
- **Free Solo** (trust < 55, freedom ≥ 55): she climbs alone now; postcards from summits; the kite flies with no one holding it.
- **Frayed** (both < 55): the rope wore through; one phone call a year.
- Ridge modifier: if you held on instead of jumping, she climbs out alone with torn hands — the
  epilogue remembers it either way. Many lines in ch6–10 are conditional callbacks.

## Saves & tech
- Autosave (localStorage, primary + backup slot, try/catch, in-memory fallback + notice) at every
  chapter start and beat boundary; title offers **Continue** (with "Previously…" line) / New / Settings.
- Title & pause: tap = next option, hold = confirm (fill ring). Esc = pause (Resume / Settings / Save & Quit).
  Settings: Assist (wider windows, slower events), Reduced motion, Text speed, Volume.
- Pause on blur; lost-keyup safe. 1280×720 logical canvas, letterboxed, HiDPI.
- `window.__game` {state, chapter, skipTo(n)}; `?debug=1` (chapter select + overlay + fast text).
- `node variants/b/selftest.js` — save/load round trip, corrupt-save recovery, ending table,
  rope/kite/boat/fall simulations stay stable and behave (no NaN, snap, capsize, catch distance).
- Files: `index.html`, `js/core.js` (pure logic, node-testable), `js/sim.js` (pure physics),
  `js/audio.js`, `js/engine.js`, `js/art.js`, `js/ch*.js`.
