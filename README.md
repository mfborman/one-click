# SLACK — a one-button story

A father, a daughter, and the rope between them, across 25 years. You play the whole game with the **Space bar** alone:
hold it to keep the line, let go of it to give her the line.

## Play
- **Windows / Mac:** open `game/index.html` in Chrome, Edge or Firefox (double-click it, or drag it into a browser window).
  Nothing to install, and it works offline.
- Safari can block saving for local files, so use Chrome, Edge or Firefox if you want Continue to work there.
- **Controls:** Space only. On menus, tap to move to the next option and hold to choose it. Esc pauses (Resume / Settings / Save & Quit).
- The game autosaves at every checkpoint, and **Continue** on the title screen picks up where you left off.
- Length: about 50–60 minutes, 10 chapters, 4 endings.

## Repository
- `game/` — the final game (Builder B's *Slack*, merged with the best ideas from the other two builds).
- `variants/a` *Harrow Light* (lighthouse) and `variants/c` *Night Exchange* (1958 switchboard): the competing builds, still fully playable.
- `research/` — the 10 research passes. `docs/` — the brief, the selection decision, and the audits.
- `node tools/smoke.js game` runs a browser smoke test; `node game/selftest.js` runs the logic self-test.
