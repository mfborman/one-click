# Builder Brief — One-Click Game Competition

Three builders (A, B, C) each build a complete, original game in their own folder
(`variants/a`, `variants/b`, `variants/c`). The main agent will pick the best, or merge
the best ideas. You are competing on: **fun, meaningful presses, emotional story,
visual/audio polish, length, stability.**

## Hard rules
1. **Only Space is used in gameplay.** keydown/keyup on Space; tap, hold duration, release
   timing, rhythm and multi-tap are all allowed. Ignore `e.repeat`. `preventDefault` on Space.
   Mouse/other keys do nothing in gameplay.
   Esc opens a pause menu (Resume / Settings / Save & Quit to title). Inside that menu only,
   Space/Enter/arrows may navigate. The title screen must be fully usable with Space alone
   (e.g. tap = cycle option, hold = confirm — or similar).
2. **Visuals, not text-only.** Canvas 2D, procedural art, animation, particles, parallax, juice.
   Text is fine for dialogue/captions, but the world must be drawn.
3. **Interpersonal storyline** at the core: at least two characters whose relationship changes
   based on what the player does with the button. Branching consequences + 2+ endings.
4. **Presses must carry strategy/meaning** — budgets, risk/reward, timing tradeoffs,
   "not pressing" as a choice, delayed consequences. No linear "press to advance" slog.
   One button is a *challenge*, not a limitation: the mechanic should embody the story.
5. **45+ minutes** for a first-time player, start to finish (target 8–10 chapters of ~5–6 min,
   each adding a twist). Write per-chapter time estimates in DESIGN.md.
6. **Savable state**: autosave to `localStorage` at checkpoints/chapter starts; title screen
   offers Continue. Wrap localStorage in try/catch (fall back to in-memory).
7. **Runs on Windows and Mac**: plain `index.html` (+ optional local .js files in your folder),
   opens by double-click in Chrome/Edge/Firefox/Safari. **No network, no CDN, no external
   fonts/assets, no build step.** WebAudio procedural sound; resume AudioContext on first key.
   Pause on window blur. Scale canvas to window (keep aspect), crisp on HiDPI.
8. **Original work.** Borrow mechanics freely, never recreate a specific existing game's
   name/characters/art/levels/look.
9. **Testability**: expose `window.__game` (state, current chapter, `skipTo(chapter)`),
   and support `?debug=1` (shows chapter skip, faster text). Put a tiny assert-based
   self-check for your core logic (e.g. save/load round trip, choice resolution) in
   `selftest.js` runnable with `node variants/<x>/selftest.js` OR in-page under `?selftest=1`.
10. **Do not run any git commands.** The main agent commits. Stay inside your folder,
    except appending to `variants/IDEAS.md`.

## Cross-referencing (required)
At three milestones — (1) after your DESIGN.md is written, (2) mid-build with a playable
first chapters, (3) before finishing — do this:
- Read `variants/IDEAS.md` and the other builders' `DESIGN.md` (skim their code if useful).
- Append to `variants/IDEAS.md` under a `## <Builder> — milestone N` heading: 3–6 ideas you
  think are strong (yours or ones you'd suggest to others), and what you borrowed.
- You may adopt others' ideas, but keep your own core concept distinct.

## Deliverables in your folder
- `index.html` — the game (entry point)
- `DESIGN.md` — pitch, core mechanic, how presses carry strategy, characters, chapter list with
  minutes, branching/endings, save system
- `selftest.js` (or `?selftest=1`)
- Smoke test: `node tools/smoke.js variants/<x>` must pass (no console errors, Space works,
  save written). Fix anything it reports.

## Reference
- Research: `research/RESEARCH-1.md`, `research/RESEARCH-2.md` (read both first).
- Playwright + Chromium are pre-installed: `require('playwright')` works, `chromium.launch()`.

## Lanes (keep these distinct — the competition is between genres, not skins)
- **Builder A — Signal & Navigation.** Seed premise: lighthouse keeper + estranged sibling
  (RESEARCH-2 premise 1 "The Shutter"). Space = lamp shutter / beam. Mix of skill (guiding boats
  through weather by beam timing) and strategy (oil budget, who to guide, what to signal).
- **Builder B — Body & Physics.** Seed premises: "Slack" (kite string + fading memory), "Belay"
  (rope between climbers) or "Deep End" (holding a child up across years) — pick one or blend.
  Space = a continuous physical connection (hold/release). Juicy physics action, stamina/tension
  budgets, the climax inverts the verb.
- **Builder C — Strategy & Scanner.** Seed premises: "Switchboard" (1950s operator + sister) or
  "Dead Air" (late-night radio host + caller). Space = choosing from diegetic cycling options
  (lamps, dial, cue cards) under time pressure, juggling multiple lines/needs, push-your-luck,
  hidden stats, heavy branching.
You may change names/setting details, but stay in your lane and keep it original.
