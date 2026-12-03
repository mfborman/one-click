# NIGHT EXCHANGE — Builder C (Strategy & Scanner)

## Pitch
Hollins Gap, a mountain valley town, winter 1958–59. You are **Hazel Calloway**, 26, the night
operator at the town's manual telephone exchange. Every voice in the valley passes through your
board. Your sister **Dell** (18, a singer who wants out) calls you at night, and she is also
secretly placing long-distance calls through *your own board* to the father who left them ten
years ago — the father whose letters Hazel has been hiding in a biscuit tin since she was sixteen.
In spring the exchange goes automatic. Nine night shifts until the board goes dark.

The operator who never listens misses what is under her nose. The operator who listens learns
everything — and everyone can hear the click.

## The one button (grammar kept all game)
- **TAP = act/speak**: plug into the lamp your hand is over (answer), plug the call into a
  destination jack (connect), pull a finished cord, say the cue card in focus.
- **HOLD = listen**: on a live line you eavesdrop (transcript reveals line by line, a "click"
  needle rises — push your luck); on your sister's line you let her keep talking (subtext);
  on the radio you hear her sing. While you hold, the scanner stops and the board waits.
- **WAIT = silence / let it pass**: let a lamp time out, let a cue-card fuse burn down (silence is
  a recorded answer with its own consequences), let the hand drift past.
- The **scanner is diegetic**: Hazel's hand (holding a brass plug) sweeps across the lamps that
  need her, left to right; for destinations it sweeps the full jack field; in conversation it
  sweeps the fanned cue cards. One button, one moving hand.

## Why presses are strategic
1. **Triage** — several lamps lit, each with patience (blink speed), urgency and a person behind
   it. The sweep order means choosing *when* is choosing *who*.
2. **Attention vs. family** — Dell's calls happen while the board keeps lighting. A
   "[Hold the line]" card parks her (her patience and trust drain) so you can serve the town.
3. **Eavesdrop push-your-luck** — the juicy line is always last; the click needle is near red.
   Secrets unlock options chapters later (stall the angry father, route around the drunk doctor,
   know who the silent caller is). Getting caught costs standing, and Dell can *hear the click*.
4. **Budgets** — cord pairs (ch3+), toll tickets you may waive (ch5, auditor risk), goodbye calls
   against cut-over deadlines (ch8).
5. **Routing as morality** — connect, stall ("please hold") or deliberately misroute.
6. **Delayed consequences** — answering lonely Mr. Pruitt every night makes him the one who sees
   Dell's headlights go off the ridge in the ice storm; helping Ruth & Sam means Sam is free to
   tow her out; not listening to Dell makes her trust you enough to tell you herself.

Hidden stats: `bond` (Dell), `honest`, `town`, `ears` (listens), `caught`, `pruitt`, `waived`,
plus ~40 story flags. Never shown as numbers — shown as the warmth of the room light, Dell's
posture/distance in vignettes, the town's goodbyes, and the shift report written by Mrs. Odell.

## Characters
Hazel (you) · Dell (sister) · Frank (father, Calder City, silent caller) · Opal (city toll
operator, a friend made of wire) · Mr. Pruitt (widower, asks the time every night) · Doc
Abernathy (drinks) · Ruth Hale & Sam Pike (feuding families, eloping) · Amos Hale · Mrs. Greer
(party-line gossip) · Benny Shaw (WMRC late-night radio) · Mrs. Odell (chief operator) ·
Mr. Voss (the phone company).

## Chapters (one new twist each) — est. minutes for a first-time player
| # | Night | New twist on the button | min |
|---|-------|-------------------------|-----|
| 1 | Number, Please (Dec 1) | TAP: answer lamps, connect; cue cards; Dell's call vs. the board; dawn envelope choice | 6 |
| 2 | The Click (Dec 4) | HOLD to listen in; click needle; Dell's secret long-distance call | 6 |
| 3 | Saturday Rush (Dec 6) | Cord pairs budget + clearing; hold the radio to hear Dell sing while lamps pile up | 6 |
| 4 | Party Line (Dec 20) | Ring codes (short/long taps); gossip spreads; stall Mrs. Greer | 5 |
| 5 | Long Distance (Dec 24) | Toll board via Opal, relay delay; waive/charge tickets; the father calls; the tin | 6 |
| 6 | Ice (Jan 9) | Dead lines, rerouting, triage; find Dell on the ridge using who you befriended | 6 |
| 7 | Thaw (Jan 20) | Quiet board, deep listening; long-distance lag with Frank | 5 |
| 8 | Cutover (Feb 27) | The board shrinks; goodbye calls vs. deadlines; Dell on the radio | 5 |
| 9 | The Last Night (Mar 1) | Inversion: HOLD becomes clinging; RELEASE is the gift. Let go of Dell or of the board | 5 |
| E | Dial Tone | Rotary dial callback (scanner made effortless), memory reel | 2 |
Total ≈ 52 min (plus vignettes between nights).

## Endings (5)
- **Two Tickets** — confessed, bond high, spoke to Frank: you leave the board and board the train with Dell.
- **Long Distance** — you let her go with your blessing; letters and radio.
- **Stay** — you asked her to stay and she did.
- **Dial Tone** — you held on until the machine cut the line, or never earned the goodbye.
- **Silence** — she never calls on the last night.
Epilogue text also varies by town standing, Pruitt, Ruth & Sam, the doctor, the waived tickets.

## Save system
`localStorage` key `nightexchange.v1` (+ `.bak`), wrapped in try/catch with in-memory fallback.
Autosave at every chapter start, at every story-beat checkpoint inside a shift (clock time +
stats + fired events), and on pagehide. Title offers Continue (with a "Previously…" line) and a
chapter list of nights reached.

## Tech
`index.html` + `js/*.js` (plain scripts). Canvas 2D at 1280×720 logical, letterboxed, DPR-crisp.
WebAudio: telephone-band voice blips per character, relay clicks, bells, generative piano/pad
per night, Dell's 4-note motif, weather beds. `?debug=1` (number keys skip nights, F = fast
clock), `?selftest=1` / `node variants/c/selftest.js`, `window.__game`.
