// CLEAVE — shots.js
// One job: staging hooks for the four screenshots. ?shot=cover|proofs|
// signature|progress&seed=1740 puts the game into a real, frozen state
// and renders one deterministic frame. The totals on screen are DERIVED,
// never assigned: staging plays the real game loop headlessly (real
// toggleGap/light calls, real ink, real scoring) and freezes mid-night.
// Two capture passes of the same shot are byte-identical because time is
// frozen (t = 0) and the lines are fixed.

import { createRun, beginNight, setGapsFor, light } from './state.js';
import { CASE_DEFAULT } from './config.js';

export function applyShot(state, shot, seed) {
  // Reset to a fresh seeded run, then drive it to the staged state with
  // the game's own actions — never by painting a fake scene. The type
  // case is pinned to its deterministic defaults so a stray localStorage
  // (e.g. from an autotest run in the same profile) can never leak into
  // a screenshot.
  const fresh = createRun(seed);
  Object.assign(state, fresh);
  state.caseStats = { nights: CASE_DEFAULT.nights, best: CASE_DEFAULT.best, filed: new Set(CASE_DEFAULT.filed) };
  state.muted = true;
  state.coverMode = shot === 'cover';
  state.signatureMode = shot === 'signature';

  if (shot === 'cover') {
    // The poster frame: line 4 (ALONGSIDE, act II, 150 each) with two of
    // three readings already SET, the cursor sitting in the live split
    // gap, proof showing ALONG SIDE, card 2/3 set. Lines 1-3 were really
    // played and cleared first, so the score, log and earlier-tonight
    // list are the run's own: score 1,470, ink 3 left.
    beginNight(state);
    playLine(state, 0);
    playLine(state, 1);
    playLine(state, 2);
    const line = state.lines[3];
    setGapsFor(state, line.readings[0]); light(state); // ALONGSIDE +150
    setGapsFor(state, line.readings[1]); light(state); // ALONG SIDE +150
    state.cursorGap = 4; // in the split gap, between G and S
    return;
  }
  if (shot === 'signature') {
    // One line, three readings: NOWHERE cleared 3/3 and held on screen
    // (holdAfterClear stops the auto-advance) so the judge sees the whole
    // trick in one frame: three SET stamps, +430, ink 2 left.
    state.holdAfterClear = true;
    beginNight(state);
    playLine(state, 0);
    return;
  }
  if (shot === 'progress') {
    // The full night, really played: all 9 lines, all 20 readings, one
    // deliberate short on the last line. The results screen shows the
    // run's own totals: 4,310 of 4,400, 20/20 readings, 9/9 lines,
    // 1 short, 24 ink saved, Master Printer.
    beginNight(state);
    for (let i = 0; i < 9; i++) playLine(state, i, i === 8 ? 'one-short' : 'perfect');
    return;
  }
  // proofs (and default): the title screen — the rules, the demo box,
  // the scoring table, the type case. All of it real and readable.
  state.screen = 'title';
}

// Play one line through the real actions. 'perfect' sets every card
// reading; 'one-short' opens with a deliberate short first.
function playLine(state, idx, mode = 'perfect') {
  const line = state.lines[idx];
  if (mode === 'one-short') {
    state.gaps = new Array(line.str.length - 1).fill(false);
    state.gaps[2] = true; // EVE | RYTHING — not words
    light(state);
  }
  for (const r of line.readings) {
    setGapsFor(state, r);
    light(state);
  }
}
