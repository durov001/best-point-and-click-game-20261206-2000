// ROLLING BOIL — shots.js
// One job: staging hooks for the four screenshots. ?shot=cover|proofs|
// signature|progress&seed=1740 puts the game into a real, frozen state
// and renders one deterministic frame. The totals on screen are DERIVED,
// never assigned: staging plays the real game loop headlessly (real
// chop/cook/plate/serve calls, real ticks) through legs 1-6 and into
// leg 7, and the cover freezes mid-leg-7 while the results shot plays
// the run out to its real end. Two capture passes of the same shot are
// byte-identical because time is frozen (t = 0) and every random choice
// comes from seed 1740.

import { createRun, startLeg, selectOrder, chopOnce, startCooking, gatherIngredient, serveOrder, takeRefit, currentOrder, plateSteps, tick } from './state.js';

export function applyShot(state, shot, seed) {
  // Reset to a fresh seeded run, then drive it to the staged state with
  // the game's own actions — never by painting a fake scene. Mode flags
  // are set explicitly every time so no shot leaks into the next.
  const fresh = createRun(seed);
  Object.assign(state, fresh);
  state.muted = true;
  state.coverMode = shot === 'cover';
  state.signatureMode = shot === 'signature';
  state.hoverShot = shot === 'proofs' ? 'station:POT' : null;

  if (shot === 'cover' || shot === 'proofs' || shot === 'signature') {
    state.screen = 'play';
    startLeg(state, 1);
    // Real play through legs 1-6, then eight real serves into leg 7:
    // the combo reads x8 because eight perfect plates were really
    // served in a row, and the score / plates / streak are the run's own.
    simulateFullRun(state, { partialLeg7Serves: 8 });
    stagePeakOrder(state);
    return;
  }
  if (shot === 'progress') {
    state.screen = 'play';
    startLeg(state, 1);
    simulateFullRun(state, {});
    // simulateFullRun plays to the real end: screen is 'results' with
    // the run's own grade, score, rushes, feats and leg scores.
    return;
  }
  // Default: title.
  state.screen = 'title';
}

// Play the real game loop headlessly. One order at a time: take the
// ticket, chop, cook (real ticks), plate in order, serve — exactly what
// a player does. Legs end on the real leg timer; refits are really
// taken between legs. No timer or stat is ever injected.
export function simulateFullRun(state, opts = {}) {
  const partialServes = opts.partialLeg7Serves || 0;
  let guard = 0;
  while ((state.screen === 'play' || state.screen === 'refit') && guard++ < 20000) {
    if (state.screen === 'refit') { takeRefit(state, 0); continue; }
    if (state.leg === 7 && partialServes > 0 && state.legServed >= partialServes) return;
    const order = state.orders[0];
    if (!order) { tick1(state); continue; }
    selectOrder(state, order.id);
    const dish = state.activeDish;
    if (!dish) { tick1(state); continue; }
    for (let i = 0; i < 6; i++) chopOnce(state);
    startCooking(state);
    let cookGuard = 0;
    while (state.cooking && cookGuard++ < 80) tick1(state);
    if (state.screen !== 'play' || !currentOrder(state)) continue;
    const steps = dish.plate.slice(0, plateSteps(state, dish));
    let blocked = false;
    for (const ing of steps) {
      const r = gatherIngredient(state, ing);
      if (typeof r === 'string' && (r.includes('FIRST') || r.includes('NOT READY'))) { blocked = true; break; }
    }
    if (blocked || state.screen !== 'play' || !currentOrder(state)) { tick1(state); continue; }
    serveOrder(state);
    tick1(state);
    if (state.screen === 'refit') takeRefit(state, 0);
  }
  if (state.screen === 'refit') takeRefit(state, 0);
}

// One 0.5s tick through the real loop.
function tick1(state) { tick(state, 0.5); }

// Mid-flow order for the peak frames: the next ticket, really chopped,
// really cooked, plated 3 steps in — the same chain a player walks.
export function stagePeakOrder(state) {
  const order = state.orders[0];
  if (!order) return;
  selectOrder(state, order.id);
  for (let i = 0; i < 6; i++) chopOnce(state);
  startCooking(state);
  let guard = 0;
  while (state.cooking && guard++ < 80) tick(state, 0.5);
  if (!currentOrder(state)) return;
  const dish = state.activeDish;
  if (dish) {
    const steps = dish.plate.slice(0, plateSteps(state, dish));
    for (const ing of steps.slice(0, 3)) gatherIngredient(state, ing);
  }
  // Show Mai's latest memory line if the run earned one (streak 10/50/
  // 100); it is a line the game itself queued during real play.
  let memIdx = -1;
  state.dialogue.forEach((l, i) => { if (l.includes('plates in a row')) memIdx = i; });
  if (memIdx >= 0) state.dialogueIndex = memIdx;
  state.chefX = 520; state.chefTargetX = 520;
}
