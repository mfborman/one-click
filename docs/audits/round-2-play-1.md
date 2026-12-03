# Round 2 — Play audit 1: retention across a full run

Lens: does a first-time player stay to the credits? I measured time per chapter, failures, stretches with nothing to press,
confusing moments, the intensity curve, and whether each press gets an answer. Round-1 fixes and the round-2 story pass are
taken as given. Overlap with `round-2-play-2.md` is cross-referenced rather than repeated.

## How it was measured
- Playwright 1.63, `game/index.html?debug=1`, Space only, fake clock (`page.clock`). All times below are **game time**.
- **A human-like bot** (scratch `bot.js`). It reads the scene state the way a player reads the screen, and reacts after
  N(250 ms, 60 ms), 1.5× slower for the first 15 s of each new mechanic. It makes one mistake per ~40 s (a 0.5–1.2 s lapse, or
  the wrong key state for 0.3–0.65 s). It reads choices for 1.4–3.2 s and reads each logbook page at ~16 characters/s. It
  follows 65% of Wren's sailing calls and answers rope tugs from the on-screen hint.
- **Runs:**
  - 10 single chapters via `__game.skipTo(n, 0)`, with stats starting at 50/50.
  - 3 full runs from a cleared save, title to credits:
    - **A**: default bot, seed 11.
    - **B**: "first-timer": 330 ms ± 100 ms reactions, a mistake every 20 s, follows half of the calls, 10 s on the title.
    - **C**: "holds on": holds at 30% of choices, refuses the ch9 jump, never sends HERE.
- **Press feedback:** each press was checked for a sound (a one-shot, or a change in a continuous loop's level) or for
  particles/shake within 0.22 s. 13 moments were screenshotted at 1280×720: released, 0.35 s into a hold, and after.
- **ch6 teaching slip:** a separate grid of belay slack × how long the rope is allowed to run after it bites. It was also
  re-run with the slip moved higher by a runtime patch; `game/` was not edited.
- Caveat: the uncommitted round-2 story pass was being written into `game/` while these runs went. It changes dialogue
  only (mechanics are identical), so chapter times can differ by a few seconds from the current files.

{{TIMING}}

## Ranked fixes
{{FIXES}}
