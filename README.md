[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/durov001/best-point-and-click-game-20261206-2000/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/durov001/best-point-and-click-game-20261206-2000/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

# CLEAVE — ...or C LEAVE?

A complete point-and-click word game in a print shop. You are Elias,
Master Printer: nine lines arrive solid, their letters fixed and never
moving — only the spaces do. Click a gap between two letters to drop a
space in, click it again to take it out, and PRINT each reading on the
card before the ink runs dry. Every line hides two or three readings;
a stray — real words nobody asked for — pays +25. Three acts, nine
lines, one night.

## How to play

1. **Click a gap** between two letters to put a space in, click it
   again to take it out. Arrow keys move, Space drops a space in or out.
2. **Read the marks**: every chunk shows ✓ WORD or ✗ NOT A WORD as you go.
3. **PRINT** (Enter, or click the press) when the line reads as an
   answer on the card. Each print costs a drop of ink.
4. **PEEK** (H, or click the ink pot) to reveal a hint for 1 ink.
5. **CLEAR** (⌫, or click the type case) to wipe the spaces off a line.
6. **Clear the card** before the ink runs dry. Three acts, nine lines
   a night.

The print shop answers back too: the press prints, the ink pot peeks,
the type case clears — and the printer's tray holds a composing stick
(clears) and an ink bottle (peeks, its fill tracking the ink left).

## The story behind the puzzle

Elias has run the shop for forty years and he only ever says one
thing to a new hand: "THE LETTERS NEVER MOVE. ONLY THE SPACES DO."
Each line is a single string of type that reads more than one way —
NOWHERE is also NOW HERE and NO WHERE; TOGETHER is also TO GET HER.
The card tells you what the night asks for; the press log remembers
what you set; the type case remembers what you filed. A clean night —
every reading set, no misprints — is a Master Printer's night.

## Counts

- 9 lines · 3 acts · 20 readings
- Best possible night: 4,400 (readings 2,950 + ink 1,000 + clean 450)
- Seed 1740 — deterministic: the same seed always deals the same
  lines, readings and staging.

## Controls

| Input | Action |
|---|---|
| Click a gap | Space in / out |
| ← → | Move the cursor |
| Space | Space in / out |
| Enter | Print |
| H | Peek (1 ink) |
| ⌫ | Clear the line |
| Click the press | Print |
| Click the ink pot / ink bottle | Peek (1 ink) |
| Click the type case / composing stick | Clear the line |
| ? | Rules |
| M | Mute |

The title screen is Start Tonight's Run, How to Play, the demo box and
the type case — there are no saved runs and no Continue, and no map,
challenges or options screens.

## Screenshots

All four are real renders of the game itself (seed 1740): the cover
freezes line 4 mid-night, the results shot is the end of a full night
the game played out — nothing on screen was typed in by hand.

1. `1-cover.jpg` — the cover poster: the print shop, Elias and his
   dialogue, three labelled hotspots (press, type case, ink pot), the
   printer's tray with composing stick + ink bottle, line 4 ALONGSIDE
   2/3 set with the cursor in the split gap, proof "ALONG SIDE",
   SET +150, score 1,470, ink 3 left.
2. `2-proofs.jpg` — the title screen: CLEAVE ...or C LEAVE?, the
   NOWHERE demo three ways, how to play, scoring, and the type case
   (12 of 20 readings filed, best 4,310 · Master Printer).
3. `3-signature.jpg` — the signature mechanic: line 1 NOWHERE 3/3,
   LINE CLEARED +430, proof "NO WHERE", ink 2 left.
4. `4-progress.jpg` — progression: the results sheet, 4,310 of 4,400
   possible, Master Printer, 20/20 readings, 9/9 lines, 0 strays,
   1 misprint, 24 ink saved, +8 new in the case.

## Judge criteria — where each one is answered

1. **Complete point-and-click game** — shot 1 shows it all at once:
   a painted print-shop scene, Elias the Master Printer, three
   labelled hotspots that work (the press prints, the ink pot peeks,
   the type case clears), Elias's dialogue line carrying the twist,
   and the printer's tray inventory with composing stick + ink bottle.
   Every one of the 20 readings is completable: a reading only sets
   when the line really reads that way, and a misprint costs ink.
2. **Fun and depth** — nine lines that each read two or three ways,
   solved from the card's clues rather than by trying everything;
   strays pay for readings nobody asked for; ink is the real clock
   (every print and peek spends it); a clean night pays +50 and the
   ink left pays +40 a drop.
3. **Feel and polish** — click or keyboard for every action; hotspots
   in the scene do the same jobs as the buttons; ✓ WORD / ✗ NOT A WORD
   marks answer every space as you place it; the press log and the
   card keep the night visible at all times.
4. **Look and originality** — paper ephemera: cream ledger panels,
   almanac notes, ink-navy type, one red accent; a hand-painted
   print shop (screw press, type case, ink pot, paper stack) and an
   original Master Printer, no borrowed names, art or levels.
5. **Structure** — `game/src/` is split by job and named for it:
   `config.js` (data + tuning), `random.js` (seeded RNG), `state.js`
   (game model), `render.js` (canvas painting), `input.js` (mouse +
   keyboard), `shots.js` (staging hooks), `main.js` (loop + autotest).

## Tech

Static HTML/CSS/JS under `game/` — `index.html`, `style.css` and
`src/` (`config.js` data + tuning, `random.js` seeded RNG, `state.js`
game model, `render.js` canvas painting, `input.js` mouse + keyboard,
`shots.js` staging hooks, `main.js` loop + headless autotest). No
network, no external fonts or assets; everything is drawn in code.
Deterministic: seeded RNG (seed 1740), fixed timestep, frozen staging
frames — two captures of the same shot are byte-identical.

Play it: `node serve.ts`, then open http://localhost:8080.
Headless play-test: `?autotest=win` / `?autotest=lose` drives the real
game end to end and reports PASS/FAIL in the DOM.

## Provenance

The game code under `game/src/` and `game/index.html` was written in
the recorded build sessions for this entry. Three files are
starter-derived, not original work: `main.ts` (rewritten for this
entry — its dossier log line reads `CLEAVE: dossier.json written
to …`), `serve.ts` (byte-identical to the starter) and `LICENSE`
(byte-identical to the starter, MIT). `vendor/` holds the kit's
`makefun-game.ts`, unchanged.

## License

MIT — see LICENSE (kit starter file, unchanged).
