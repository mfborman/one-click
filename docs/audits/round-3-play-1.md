# Round 3 — Play audit 1: first-time player feel

**Lens:** a cautious newcomer. They react in about 350 ms, sometimes hold too long, sometimes miss a window, and pause mid-word to check the card.

**Method:**
- Chromium via Playwright, `game/index.html`, Space only, using `__game.skipTo(n, beat)`.
- Real time for ch2. Fake clock (`page.clock`) for ch4, ch6, ch7 and ch9.
- Hooks logged every `SL.hint`, `SL.say`, `SL.tug.say`, `SL.whisper`, `SL.silenceMark` and `SL.adj`.
- I took screenshots at the key moments and looked at them. I sampled pixels to measure contrast.
- `game/` was not edited. Nothing already fixed in rounds 1–2 is repeated here.

**What holds up:**
- The codebook card is legible: parchment, 20 px glyphs.
- The hint pill and captions read well on every sky.
- Hint density is fine. Each chapter has about 6 hints, all one line and ≤ 112 characters.
- Reduced motion damps shake and particles as intended.
- No page errors.

## Ranked fixes

### 1. [S] ch4: an obeyed "Trim!" call is scored as ignored — verified
`game/js/ch4.js` → `callLoop`.
- **The problem:** the call is judged over a fixed 1.6 s window that starts when the caption *starts* typing (`while (tt < 1.6)`). "Trim" needs `held / tt > 0.55`, which is 0.88 s of holding.
- **Why a newcomer can't make it:** the line takes about 0.5 s to type, plus a 350 ms reaction. That leaves 0.75 s of hold, a ratio of 0.47, so it fails.
- **Measured:** a bot that obeyed every call 350 ms after the line finished typing got "Dad, I SAID trim!" and −2 freedom ("she felt ignored") on **every** trim call (5 of 5 across two runs). Ease calls passed only because releasing was already the default. Assist made no difference, because the window isn't scaled.
- **Change:** skip a reaction lag, then measure:
  ```js
  const lag = 0.6 * SL.assistK(); let held = 0, tt = 0;
  while (tt < lag + 1.6) { yield 0; tt += SL.dt; if (tt > lag && I.down) held += SL.dt; }
  const followed = kind === 'trim' ? held / 1.6 > 0.55 : held / 1.6 < 0.45;
  ```
- **Why:** right now the failure feedback contradicts what the player actually did.

### 2. [S] Fumbling an answer on the rope is scored as moral silence — verified
`game/js/tug.js` → `T.ask` / `word()` / `up()`, plus `game/js/ch2.js` → `teach`.
- **The problem:** an unknown code, a pulse eaten by the wind, or an over-long hold never sets `a.result`. At timeout the answer becomes `'silence'`, which brings:
  - `−SL.PRESENCE` (−7 trust);
  - a ledger gap ("She asked OK? on the rope. I let it hang there."), quoted back in ch5, ch8 and ch10.
- **Repro (ch2):** I sent four garbled words in the SAFE window and got "Dad? Did you fall asleep?" (log at 19.2–27.2 s).
- **Change:**
  - In `word()`, on the unknown and lost branches, and in `up()` on `s === 'hold'`, add `if (T.asking) T.asking.tried = true;`.
  - In `T.ask`'s `!o.quiet` block, skip the PRESENCE loss and the `silenceMark` when `a.tried`. The result stays `'silence'`, so callers are unchanged.
  - In `teach()`, use `a.tried ? 'Huh? That was gobbledygook!' : ['Dad? Did you fall asleep?', …]`.
- **Why:** trying and failing should be fixed with feedback, not recorded as Cal choosing to stay quiet.

### 3. [S] Say *why* a tug wasn't a word, and say it everywhere it matters — verified
`game/js/tug.js` → `word()` and `up()`.
- **Gap 1, no note at all outside an ask:** the "isn't a word in the book" note only shows while `T.asking`. In ch7's first window ("Ask with the rope", which uses `onWord` and has no ask), I sent four garbled words and got zero notes (Assist on).
- **Gap 2, the note doesn't diagnose:** a split word just reads "·  isn't a word in the book" three times.
- **Gap 3, over-long holds are silent:** a hold over 1.5 s returns `'hold'` and clears without any feedback. Cal's line makes this likely: "Hold each one till the rope creaks", but the creak only *stops* at 1.5 s. Two 1.7–1.8 s holds led straight to "Did you fall asleep?".
- **Change:**
  - Show the note when `T.asking || T.onWord`.
  - If `w.code.length === 1`, say `'the pause ended the word — tug it all in one go'`.
  - In `up()`, take `const h = clock - parser.t0` before `parser.up`. If `s === 'hold' && h < 3.5 && (T.asking || T.onWord)`, say `T.say("too long — that's just holding the rope. Let go once it creaks")`.

### 4. [S] Failure whispers are unreadable on snow and sky — measured
`game/js/engine.js` → `drawOverlay`, whisper loop.
- **The problem:** loss whispers (`#a9c6ff`, from `SL.adj`) are bare italic text with a 1 px shadow. These are the game's main "why" feedback: "you held her back", "yanked mid-jump", "you nearly went over", "she couldn't clip".
- **Measured contrast:**

  | Where | Contrast |
  |---|---|
  | ch9 ridge snow | **1.05 : 1** |
  | ch7 sky | 2.06 : 1 |
  | ch6 sky | ≈2 : 1 |
  | warm whispers on snow | 1.36 : 1 |

  In the ch6 screenshot, the whisper also sits on Wren's body.
- **Change:** draw a pill like the hint's before `fillText`:
  ```js
  const tw = c.measureText(w.text).width; c.fillStyle = 'rgba(10,12,20,0.55)'; rr(c, wx - 8, wy - 13, tw + 16, 26, 13); c.fill();
  ```
- **Same problem in `tug.js` → `hud()`:** the tug note is drawn at `y + 122`, below the 104 px box, straight onto the sky. Grow the box when a note is live: `T.on ? (T.note && T.noteT < T.noteDur ? 132 : 104) : 62`.

### 5. [S] The tug HUD shows stale words while you start a new one — verified (screenshot)
`game/js/tug.js` → `down()` and `T.ask`.
- **YOU row:** while you hold the first tug of TAKE, it still reads "· · · → SAFE" at full opacity, because `code = parser.code || T.out` and `outA = 1` while `t0 != null`. It looks like you're sending SAFE.
- **WREN row:** it keeps her old "→ SAFE" next to a live "answer her" bar, while the hint asks for TAKE.
- **Change:**
  - In `down()`, add `if (!parser.code) { T.out = ''; T.outWord = null; }`.
  - In `T.ask`, when `!o.q`, add `T.in = ''; T.inWord = null;`.

### 6. [S] Assist doesn't touch the tug-code timing
`game/js/tug.js` → `T.begin`.
- **The problem:** `SL.TUG` (dash 0.35 s, gap 0.8 s, max 1.5 s) is fixed. The commonest newcomer error is pausing more than 0.8 s to check the card mid-word, which splits the word. That happened in both ch2 and ch7 with Assist on.
- **Change:**
  - Replace `parser.reset()` in `T.begin` with `parser = SL.TugParser(SL.settings.assist ? { gap: 1.3, max: 2.2 } : null);`.
  - In `hud()`, read the meter's `D` and `M` from `parser.o` instead of `SL.TUG`.
- **Why:** Assist promises "wider windows". The code is the one skill it currently leaves untouched.

### 7. [S] ch9 storm: an answer from the card is silently dropped, then scored as silence (code reading)
`game/js/tug.js` → `word()`, and `game/js/ch9.js` → `stormAsk`.
- **The problem:** `accept: ['SAFE','OK?','HERE','COMING']` drops TAKE and SLACK. ch9's `T.begin` has no `onWord`, so nothing happens on screen. Then the timeout costs −7 −2 and logs "I kept walking".
- **Change:** in `word()`, before the `onWord` fallback, add:
  ```js
  if (T.asking && T.asking.accept && !T.asking.accept.includes(known)) T.say(known + ' doesn\'t answer ' + (T.asking.q || 'her') + ' — SAFE does');
  ```
- **Why:** the player answered with a word from the card, and the only response is a later penalty.

### 8. [S] ch2: the rule hint is replaced after 3.4 s
`game/js/ch2.js` → `beatCode`.
- **The problem:** "Space is the rope now… Pause = end of a word." (7 s) is replaced 3.4 s later by "Send SAFE…". During those 3.4 s Cal is also talking. The pause rule, which is the one newcomers break (see 3 and 6), is on screen for barely 3 s.
- **Change:** append `then wait` to the teach hint, giving `'Send ' + wd + ':   ' + glyphs + '   (tap ·  hold —  then wait)'`. Or `yield 2` after the rule hint before Cal's SAFE line.

## Notes
- **Codebook card:** the "COMING" label touches its gloss (`x + 84` vs `x + 150` at 600 14 px). The HERE gloss runs to the card edge. Cosmetic.
- **HUD meter labels** ("tap · / hold — / holding") are 11 px at 60% alpha. Legible only up close. Raise them to 13 px / 80% if touching `hud()` anyway.
- **Assist** also leaves ch7 walk yanks and ch4 heel/capsize unscaled. Fix 1 covers the ch4 calls. The rest is not measured here.
- **Not checked:** Firefox/WebKit, audio (headless), and full-run endings.
