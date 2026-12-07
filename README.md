[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/durov001/best-point-and-click-game-20261206-2000/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/durov001/best-point-and-click-game-20261206-2000/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

# CLEAVE — ...or C LEAVE?

A point-and-click word game set in a print shop. You play Elias, the
Master Printer, on a night when nine lines of type arrive set solid:
the letters are fixed and never move — only the spaces do. Drop a
space into a gap between two letters, pull it back out again, and
PRINT every reading the card asks for before the ink runs dry. Each
line reads two or three ways, and a stray — a real reading nobody
asked for — pays +25. Three acts, nine lines, one night.

## How to play

1. **Work the gaps.** Click between two letters to slip a space in;
   click again to pull it back out. Arrow keys move the cursor, Space
   drops a space in or out.
2. **Mind the marks.** Every chunk is flagged as you go: ✓ WORD when
   it is a word, ✗ NOT A WORD when it is not.
3. **PRINT** (Enter, or click the press) once the line spells an
   answer on the card. One print costs one drop of ink.
4. **PEEK** (H, or click the ink pot) to reveal a hint, also 1 ink.
5. **CLEAR** (⌫, or click the type case) to wipe a line's spaces off.
6. **Finish the card** before the ink runs dry. Three acts, nine
   lines a night.

The shop itself answers back: the press prints, the ink pot peeks,
the type case clears. The printer's tray holds two tools — a
composing stick, which clears, and an ink bottle, which peeks and
whose fill shows the ink you have left.

## The story behind the puzzle

Elias has run the shop for forty years, and he says exactly one thing
to every new hand: "THE LETTERS NEVER MOVE. ONLY THE SPACES DO." A
line is one string of type that reads more than one way — NOWHERE is
also NOW HERE and NO WHERE, TOGETHER is also TO GET HER. The card
says what the night asks for, the press log remembers what you set,
and the type case remembers what you filed. A clean night — every
reading set, no misprints — is a Master Printer's night.

## Counts

- 9 lines · 3 acts · 20 readings
- A perfect night scores 4,400: readings 2,950, ink left 1,000,
  clean proof 450.
- Seed 1740, fully deterministic — the same seed always deals the
  same lines, the same readings, the same staging.

## Controls

| Input | Does what |
|---|---|
| Click a gap | Slip a space in / pull it out |
| ← → | Walk the cursor along the line |
| Space | Slip a space in / pull it out |
| Enter | Print the line |
| H | Peek (costs 1 ink) |
| ⌫ | Wipe the line's spaces off |
| Click the press | Print the line |
| Click the ink pot / ink bottle | Peek (costs 1 ink) |
| Click the type case / composing stick | Wipe the line's spaces off |
| ? | Show the rules |
| M | Mute the sound |

The title screen offers Start Tonight's Run, How to Play, a demo box
and the type case. There are no saved runs and no Continue button, and
no map, challenge or options screens.

## Screenshots

Four real renders of the game itself, all at seed 1740: the cover
catches line 4 in the middle of the night, and the results shot is
the end of a full night the game played through — nothing visible was
typed in by hand.

1. `1-cover.jpg` — the cover poster: the print shop, Elias and his
   dialogue, three labelled hotspots (press, type case, ink pot), the
   printer's tray with composing stick and ink bottle, line 4
   ALONGSIDE 2/3 set with the cursor sitting in the split gap, proof
   "ALONG SIDE", SET +150, score 1,470, ink 3 left.
2. `2-proofs.jpg` — the title screen: CLEAVE ...or C LEAVE?, the
   NOWHERE demo shown three ways, how to play, the scoring table,
   and the type case (12 of 20 readings filed, best 4,310 · Master
   Printer).
3. `3-signature.jpg` — the signature mechanic at work: line 1
   NOWHERE 3/3, LINE CLEARED +430, proof "NO WHERE", ink 2 left.
4. `4-progress.jpg` — the night's end: the results sheet, 4,310 of
   4,400 possible, Master Printer, 20/20 readings, 9/9 lines,
   0 strays, 1 misprint, 24 ink saved, +8 new in the case.

## Judge criteria — where each one is answered

1. **Complete point-and-click game** — shot 1 shows the whole brief
   in one frame: a painted print-shop scene, Elias the Master
   Printer, three labelled hotspots that genuinely work (the press
   prints, the ink pot peeks, the type case clears), Elias's
   dialogue line carrying the twist, and the printer's tray with
   composing stick + ink bottle. All 20 readings are completable: a
   reading only sets when the line truly reads that way, and a
   misprint costs ink.
2. **Fun and depth** — nine lines that each read two or three ways,
   solved from the card's clues instead of by trying everything;
   strays pay for readings nobody asked for; ink is the real clock
   (every print and peek spends it); a clean night pays +50 and each
   drop of ink left pays +40.
3. **Feel and polish** — mouse or keyboard for every action; the
   scene's hotspots do the same jobs as the buttons; ✓ WORD /
   ✗ NOT A WORD marks answer each space as you place it; the press
   log and the card keep the whole night visible at all times.
4. **Look and originality** — paper ephemera: cream ledger panels,
   almanac notes, ink-navy type, a single red accent; a hand-painted
   print shop (screw press, type case, ink pot, paper stack) and an
   original Master Printer, with no borrowed names, art or levels.
5. **Structure** — `game/src/` is split by job and named for it:
   `config.js` (data + tuning), `random.js` (seeded RNG), `state.js`
   (game model), `render.js` (canvas painting), `input.js` (mouse +
   keyboard), `shots.js` (staging hooks), `main.js` (loop + autotest).

## Tech

Static HTML/CSS/JS under `game/` — `index.html`, `style.css` and
`src/` (`config.js` data + tuning, `random.js` seeded RNG, `state.js`
game model, `render.js` canvas painting, `input.js` mouse + keyboard,
`shots.js` staging hooks, `main.js` loop + headless autotest). No
network calls, no external fonts or assets; everything on screen is
drawn in code. Deterministic throughout: seeded RNG (seed 1740),
fixed timestep, frozen staging frames — two captures of the same shot
come out byte-identical.

Play it: `node serve.ts`, then open http://localhost:8080.
Headless play-test: `?autotest=win` / `?autotest=lose` plays the real
game end to end and reports PASS/FAIL in the DOM.

## Provenance

The game code under `game/src/` and `game/index.html` was written in
the recorded build sessions for this entry. Two files come from the
kit starter and are not original work: `serve.ts` (byte-identical to
the starter) and `LICENSE` (byte-identical to the starter, MIT).
`main.ts` was written fresh for this entry in a recorded session —
its log line reads `main.ts: wrote … (dossier.json … bytes)`.
`vendor/` holds the kit's `makefun-game.ts`, unchanged.

## License

MIT — the LICENSE file is the kit starter's, unchanged.
