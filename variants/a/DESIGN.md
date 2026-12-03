# HARROW LIGHT — Builder A (Signal & Navigation)

## Pitch
Harrow Rock, a lighthouse on a reef off the fishing village of Saltmouth. One autumn to one
spring. You are **Maren Strand**, 32, keeper of the light her father kept. Fifteen years ago, on
the night their father drowned on the Teeth, the light went dark — and her younger brother
**Tobi** left the coast and never came back. Until tonight, when a boat with no name anchors off
the point and flashes the family's private signal: *short, short, long — I'm here.*

In spring the Board will automate the light. Nine nights to decide what to say, who to guide,
and whether to tell Tobi what really happened when the light went out.

**Space is the light.** Hold it and the shutter opens; the beam sweeps the water and finds whoever
it finds. Everything — guiding the fleet, speaking in Father's flash code, the foghorn, the
memory of that night — is one verb: *where do you put your light, and for how long?*

## Core mechanic
- **HOLD = shutter open** (the beam shines). **RELEASE = dark.** The lens rotates; a boat is
  only helped if the beam is *on it* while open. Oil burns while open (persistent oil store
  across the whole game; resupply depends on how the village fares).
- **Flash code.** A tap is a short flash (·), a hold past 0.3 s is a long one (—), a pause ends
  the word. Father's codebook teaches ~8 words over the game (YES ·, NO —, HERE ··—, WAIT —·,
  GOODNIGHT ——, HELP ···, SORRY ·—·, HOME ·——). A word only reaches someone if the beam is on
  them when you send it — so speaking competes with guiding.
- **Silence is an answer.** Every question has a visible window (his lamp slowly dimming). Not
  answering is recorded in a hidden ledger and quoted back later ("I waited three passes").
- Each chapter re-skins the light (crank, mirror, horn, pendulum, path, darkness) — one new twist
  per chapter, never a second button.

## Why presses carry strategy
1. **Precision vs oil**: tap exactly as the beam crosses a boat (cheap, risky) or hold through
   the sweep (safe, expensive). Oil carries across nights; waste early, starve late.
2. **Who gets the light**: boats drift toward the reef in darkness (sight decays faster in
   weather). You cannot light everyone — the gale and the rescue force triage between people.
3. **Talk vs duty**: Tobi's questions arrive while the fleet still needs the beam; every word
   costs oil and beam time.
4. **Opportunity order** (Gale): the lens only cranks clockwise — choosing the order of boats is
   choosing who waits through the dark sector.
5. **Budget of daylight** (Mirror): you can only teach Pip ~3 of 5 words before the clouds close;
   her vocabulary is what she can flash to you when she is lost in chapter 8.
6. **Push-your-luck honesty** (Ice): hold to tell the truth line by line; release to stop.
   How much you say, and his trust when you say it, decide what it does to him.
7. **Inversion** (Two Lights): to *see* a child's tiny lamp you must stay dark; to show her to
   her father you must light her. The memory chapter's tug-of-war, again — now winnable.

## Characters
- **Maren Strand** (you) — the keeper. Careful, counts the oil. Leitmotif: 5-3-2 falling.
- **Tobi Strand** — her brother, 29, fisherman on the *Linnet*, widower. Leitmotif: 1-2-5 rising.
- **Pip** — Tobi's daughter, 9. Has never met her aunt. Learns the code from a mirror.
- **Ida Pell** — runs the supply launch; brings oil, news and the Board's letter.
- **Ned Pell** — her grandson, 19, skipper of the *Kittiwake*.
- **Abel Strand** — their father, the old keeper. Present only in the memory and his codebook.

Hidden state (shown as world, never numbers): `trust` (Tobi), `pip` (bond), `village` (boats
safe), `oil` (store), `silences` ledger, `truth` (0/partial/full), flags (answered the stranger,
who you saved in the gale, words taught, oil given, Pip found). Warmth of the palette and the
gap between figures follow trust.

## Chapters (first-time estimates)
| # | Title | When | New twist on the button | Min |
|---|-------|------|-------------------------|-----|
| 1 | **The Watch** | October | HOLD = shutter on the rotating beam; light boats past the Teeth; oil burns. A nameless boat flashes ··— : answer or stay dark. | 6 |
| 2 | **Father's Codebook** | October | Flashes become words (drill with Ida by day). At night the lens *stops on his boat* while you talk — every sentence holds the beam away from the fleet. | 7 |
| 3 | **Gale** | November | The clockwork seizes: TAP/HOLD cranks the lens yourself (clockwise only), lamp burns constantly. Tobi's *Linnet* and Ned's *Kittiwake* drift for the rocks on opposite sides. | 5.5 |
| 4 | **Mirror** | December, day | Heliograph between clouds. Echo Pip's patterns, then teach her words — sunlight is the budget. The Board's letter. | 6 |
| 5 | **Fog** | January | Light is useless. HOLD = foghorn: length = reach, pressure budget, heard by everyone. Tobi talks out of the fog and you answer in horn Morse (he counted your silences). A blind mail steamer needs long blasts. | 5.5 |
| 6 | **The Teeth** | 15 years ago | Memory. The lamp on a pivot: HOLD swings the light onto Tobi in the water, RELEASE lets it fall back to Father's channel. Arms tire. Oil runs out. | 4 |
| 7 | **Ice** | February | HOLD walks a pool of light across the floes, RELEASE stops him (~1 s stopping distance); leads breathe open and shut, thin ice shows only under the light; his hesitation scales with distrust. Then the lantern room: HOLD to tell the truth, one line per held beat. Then: give Pip's family your oil reserve, or keep it. | 5 |
| 8 | **Two Lights** | March | Pip is lost in a dinghy among searching boats. "Night eyes" drain while the shutter is open: stay dark to see her lamp (recognisable only if you taught her words), open to show Tobi where she is. | 4 |
| 9 | **The Last Lit Night** | March 31 | Ida brings every drum. The fleet (size = how the village fared) salutes — light each boat while it flashes. Tobi's last question in the parked-beam conversation; then burn it all. | 5 |
| E | **Let Go** | April | Inversion: the memory reel plays only while you *don't* press. | 3.5 |
| | | | **Total** (bot-timed per chapter at normal text speed, adjusted for a first-time player) | **≈ 51** |

Intensity: 1 med-low, 2 med, 3 HIGH, 4 rest (day), 5 med, 6 HIGH (memory), 7 med/emotional peak,
8 HIGH, 9 release, E still. Every chapter is kishotenketsu: safe teach → pressure → twist → quiet
dawn with a tally.

## Branching & endings
Delayed consequences: ch1 silence quoted in ch5; gale outcome changes Ida's deliveries, Tobi's arm
(ch5/7) and his opinion; words taught in ch4 are what Pip can flash in ch8; oil given in ch7
shrinks the ch8 reserve; truth told in ch7 changes ch8–9 dialogue and the ending.
- If trust < 3 Tobi never asks the last question → **Automatic** (she leaves alone; the light turns by itself).
- Otherwise he flashes HOME? (·——):
  - YES/HOME → **Two Lights** (she comes ashore; Pip's window answers the automatic light each night).
  - HERE → **Keeper** (she stays on as caretaker; the family rows out on Sundays).
  - WAIT → **Spring Tide** (she asks for one more season; the Linnet waits at the rock at dawn).
  - NO / silence → **Open Water** (she takes the steamer south; he flashes goodnight).
- Secret: **Short, Short, Long** — answered the stranger, both boats saved, Pip taught HERE,
  full truth, Pip found, village high, YES → the whole harbour flashes ··— at the rock.
- The ending card lists endings found (kept across New Game, in the settings key) and a plain hint
  toward one not yet found.

## Save system
`localStorage` key `harrowlight.v1` (+ `.bak`), probed at boot, try/catch, in-memory fallback
with a notice. Autosave at every chapter start and story beat (stats, flags, oil, beat index).
Title (Space only: tap = next option, hold = confirm ring): Continue (with "Previously…"),
New, Chapters (reached), Settings. Esc = pause (Resume / Settings / Save & Quit).
Settings: Patient mode (wider windows, slower beam, longer dash threshold), Text speed,
Reduced motion, Volume.

## Tech
`index.html` + `js/*.js` plain scripts (file:// safe). Canvas 2D 1280×720 logical, letterboxed,
HiDPI. Perspective sea (horizon, projected boats/rocks/beam), volumetric beam, additive glow
sprites, rain/snow/fog/spray particles, lightning, sepia memory pass, vignette, grain.
WebAudio: sea/wind/rain beds, generative pad per chapter, motifs, shutter clack, crank ratchet,
foghorn, bells, thunder, ice. `window.__game` {state, chapter, skipTo(n)}; `?debug=1`;
`node variants/a/selftest.js` (morse decoding, save round trip, endings, boat sim stability).
