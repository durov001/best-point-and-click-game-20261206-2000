// ROLLING BOIL — state.js
// One job: the whole game model — run, legs, orders, the cooking pipeline,
// combo, mood, scoring, refits, feats and the conductor's memory. No
// drawing here, no input here: pure state that render.js paints and
// input.js drives. Every number the HUD shows comes from this file.

import { LEGS, DISHES, REFITS, FEATS, RUSHES, PASSENGERS, TUNE, SET_BONUS } from './config.js';
import { makeRng, pickFrom, shuffleWith, intBetween } from './random.js';

export function dishById(id) { return DISHES.find((d) => d.id === id); }
export function ingredientName(id) {
  const names = { pho: 'PHỞ', bun: 'BÚN', bread: 'BREAD', paper: 'RICE PAPER', beef: 'BEEF', pork: 'PORK', shrimp: 'SHRIMP', herbs: 'HERBS', pickle: 'PICKLE', sprout: 'SPROUT', noodle: 'EGG NOODLE', egg: 'EGG', chicken: 'CHICKEN', fish: 'FISH', lime: 'LIME', chilli: 'CHILLI', peanut: 'PEANUT', coffee: 'COFFEE', milk: 'MILK', sugar: 'SUGAR' };
  return names[id] || id.toUpperCase();
}

// Effective chop count after the Sharper Knife refit.
export function chopsNeeded(state, dish) {
  return Math.max(dish.chops - (state.mods.chopLess || 0), dish.chops === 0 ? 0 : 1);
}

// Effective plate length after the Enamel Plates refit.
export function plateSteps(state, dish) {
  const n = dish.plate.length - (state.mods.plateLess || 0);
  return Math.max(n, 2);
}

export function createRun(seed) {
  const rng = makeRng(seed);
  const state = {
    seed, rng,
    screen: 'title', // title | play | refit | results | book | howto | map | stats
    overlay: null,   // 'book' | 'howto' | null — overlays over play/title
    leg: 1, legTime: TUNE.legSeconds.value, legElapsed: 0,
    score: 0, best: 121271, tips: 0, plates: 0, perfectPlates: 0,
    streak: 0, bestStreak: 0, combo: 1, walkouts: 0, onTime: 0, served: 0,
    mood: TUNE.moodStart.value, timePlayed: 0,
    orders: [], selectedOrder: null, activeDish: null,
    chopDone: 0, cookDone: 0, cookTotal: 0, cooking: null, plateDone: 0,
    gathered: [], inventory: ['ladle', 'ticket'],
    refitsOwned: [], rerollsLeft: 0, refitChoices: [],
    feats: [], dishesServed: [], stationsUsed: [],
    rushDone: [], rushActive: null, legScores: [],
    dialogue: [], dialogueIndex: 0, dialogueMemory: { walkouts: 0, perfects: 0, criticServed: false },
    paused: false, muted: false, gameOver: null, // 'win' | 'lose-mood' | 'lose-walkouts'
    chefX: 520, chefTargetX: 520, chefDir: 1,
    banner: null, bannerT: 0, popups: [],
    boarding: [], nextStopIn: 12,
    ingPage: 0, // ingredient bowls page: 0 = bowls 1-10, 1 = bowls 11-20
    legServed: 0, legWalkouts: 0, legRushServed: 0, // per-leg counters (reset in startLeg)
    lastServed: null, lastTipPaid: false,
    mods: {},
    log: [],
  };
  say(state, 'open');
  return state;
}

export function say(state, key) {
  // Queue the opening conductor lines for a fresh run.
  if (key === 'open') {
    conductorSay(state, 'Welcome aboard car No. 7, chef. Seven legs to Sài Gòn — and a dining car that never stands still.');
    conductorSay(state, 'Tickets on the board, bowls below. Chop, cook, plate, serve. The pass is where the money is.');
  }
}

// Queue a conductor line (Mai remembers: walkouts and perfects change lines).
export function conductorSay(state, line) {
  state.dialogue.push(line);
  if (state.dialogue.length > 40) state.dialogue.shift();
  state.dialogueIndex = state.dialogue.length - 1;
}

export function currentDialogue(state) {
  if (!state.dialogue.length) return 'Welcome aboard car No. 7, chef.';
  return state.dialogue[state.dialogueIndex];
}

export function advanceDialogue(state) {
  if (state.dialogueIndex < state.dialogue.length - 1) state.dialogueIndex++;
}

export function startLeg(state, legNo) {
  const leg = LEGS[legNo - 1];
  state.leg = legNo;
  state.legTime = TUNE.legSeconds.value;
  state.legElapsed = 0;
  state.orders = [];
  state.selectedOrder = null;
  state.activeDish = null;
  state.chopDone = 0; state.cookDone = 0; state.cooking = null; state.plateDone = 0;
  state.gathered = [];
  state.boarding = [];
  state.legServed = 0; state.legWalkouts = 0; state.legRushServed = 0;
  state.rushActive = null;
  const rush = RUSHES.find((r) => r.leg === legNo);
  if (rush) {
    state.rushActive = rush.id;
    conductorSay(state, rush.line);
  } else {
    conductorSay(state, legNo === 7
      ? 'Last leg, chef — Golden Hour over the coast. Sài Gòn is waiting. Make it first class.'
      : 'Next stop ' + leg.to + '. The board is filling up — keep the pot rolling.');
  }
  if (state.mods.moodStart) state.mood = Math.min(100, state.mood + state.mods.moodStart);
  spawnOrders(state, leg.orders);
  state.nextStopIn = 12;
}

export function spawnOrders(state, count) {
  const pool = shuffleWith(state.rng, DISHES);
  const rush = RUSHES.find((r) => r.id === state.rushActive);
  for (let i = 0; i < count; i++) {
    const passenger = pickFrom(state.rng, PASSENGERS);
    // Rush enforcement: the rush dish is really on the board — the first
    // order of a rush leg (first three on the wedding leg) IS the rush
    // dish, so a rush can actually be cleared in play. Otherwise the
    // passenger's favourite dish drives the order half the time: likes
    // are data that shapes the board, not decoration.
    let dish;
    if (rush && i < (rush.id === 'wedding' ? 3 : 1)) dish = dishById(rush.dish);
    else if (state.rng() < 0.5) dish = dishById(passenger.likes);
    else dish = pool[i % pool.length];
    // NIGHT LAMP (tunnelWait) is consumed here: leg 4 is the tunnel leg.
    const wait = TUNE.orderWaitSeconds.value * (1 + (state.mods.waitBonus || 0) + (state.mods.rushWait && state.rushActive ? state.mods.rushWait : 0) + (state.leg === 4 ? (state.mods.tunnelWait || 0) : 0));
    state.orders.push({
      id: 'o' + state.leg + '-' + i + '-' + Math.floor(state.rng() * 1e6),
      dishId: dish.id, passenger: passenger.name, car: 'CAR ' + (1 + intBetween(state.rng, 1, 6)) + '-' + String.fromCharCode(65 + intBetween(state.rng, 0, 3)),
      wait, waitMax: wait, progress: 0, vip: state.rushActive === 'critic' && i === 0,
      note: dish.spicy ? 'EXTRA SPICY' : (state.rng() > 0.8 ? 'NO HERBS' : ''),
      stage: 'new', // new | chopping | cooking | plating | ready
      chopDone: 0, cookDone: 0, cookTotal: 0, cooking: null, plateDone: 0, gathered: [],
    });
  }
}

export function selectOrder(state, orderId) {
  // Progress lives on the ticket: switching tickets saves the current
  // order's chop/cook/plate progress and restores the new one's, so
  // half-cooked work is never lost by looking at another ticket.
  const prev = currentOrder(state);
  if (prev) {
    prev.chopDone = state.chopDone; prev.cookDone = state.cookDone;
    prev.cookTotal = state.cookTotal; prev.cooking = state.cooking;
    prev.plateDone = state.plateDone; prev.gathered = state.gathered.slice();
  }
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) return;
  state.selectedOrder = orderId;
  state.activeDish = dishById(order.dishId);
  state.chopDone = order.chopDone || 0; state.cookDone = order.cookDone || 0;
  state.cookTotal = order.cookTotal || 0; state.cooking = order.cooking || null;
  state.plateDone = order.plateDone || 0; state.gathered = (order.gathered || []).slice();
  order.stage = order.stage === 'new' ? 'chopping' : order.stage;
}

export function chopOnce(state) {
  const dish = state.activeDish;
  if (!dish || !state.selectedOrder) return 'NO ORDER — CLICK A TICKET FIRST';
  if (dish.chops === 0) return 'NO CHOPPING — GO TO THE ' + dish.station;
  if (state.chopDone >= chopsNeeded(state, dish)) return 'ALREADY CHOPPED — TO THE ' + dish.station + '!';
  state.chopDone++;
  markStation(state, 'BOARD');
  const order0 = currentOrder(state);
  if (order0) order0.chopDone = state.chopDone;
  if (state.chopDone >= chopsNeeded(state, dish)) {
    const order = currentOrder(state);
    if (order) order.stage = 'cooking';
    return 'CHOPPED ' + state.chopDone + '/' + chopsNeeded(state, dish) + ' — TO THE ' + dish.station + '!';
  }
  return 'CHOP ' + state.chopDone + '/' + chopsNeeded(state, dish);
}

export function startCooking(state) {
  const dish = state.activeDish;
  if (!dish || !state.selectedOrder) return 'NO ORDER — CLICK A TICKET FIRST';
  if (dish.chops > 0 && state.chopDone < chopsNeeded(state, dish)) return 'CHOP FIRST — ' + (chopsNeeded(state, dish) - state.chopDone) + ' CUTS LEFT';
  // COPPER KITCHEN set bonuses are consumed here: GRILL WINDOW (2-piece)
  // speeds GRILL dishes, WOK JOBS (3-piece) speeds WOK dishes.
  const speed = dish.station === 'POT' ? (state.mods.potSpeed || 1) : dish.station === 'DRIP' ? (state.mods.dripSpeed || 1) : dish.station === 'GRILL' ? (state.mods.grillWindow || 1) : dish.station === 'WOK' ? (state.mods.wokSpeed || 1) : 1;
  state.cookTotal = dish.cook / speed;
  state.cookDone = 0;
  state.cooking = dish.station;
  markStation(state, dish.station);
  const order = currentOrder(state);
  if (order) { order.stage = 'cooking'; order.cookTotal = state.cookTotal; order.cooking = state.cooking; order.cookDone = 0; }
  return 'ON THE ' + dish.station + ' — ' + state.cookTotal.toFixed(0) + 's';
}

export function gatherIngredient(state, ingId) {
  const dish = state.activeDish;
  if (!dish || !state.selectedOrder) return 'NO ORDER — CLICK A TICKET FIRST';
  // Prerequisites are enforced, not assumed: no bowl lands on the plate
  // until the chopping is done AND the cooking has finished. A plate can
  // only become ready by walking the whole chain.
  if (dish.chops > 0 && state.chopDone < chopsNeeded(state, dish)) return 'CHOP FIRST — ' + (chopsNeeded(state, dish) - state.chopDone) + ' CUTS LEFT';
  if (state.cooking || state.cookTotal <= 0 || state.cookDone < state.cookTotal) return 'COOK FIRST — THIS DISH IS NOT OFF THE ' + dish.station + ' YET';
  const order0 = currentOrder(state);
  if (order0 && order0.stage !== 'plating') return 'COOK FIRST — THIS DISH IS NOT OFF THE ' + dish.station + ' YET';
  const steps = dish.plate.slice(0, plateSteps(state, dish));
  if (state.plateDone >= steps.length) return 'PLATE IS FULL — SERVE AT THE PASS';
  const want = steps[state.plateDone];
  if (ingId !== want) {
    state.combo = 1;
    return 'WRONG BOWL — THE PASS WANTS ' + ingredientName(want).toUpperCase();
  }
  state.plateDone++;
  state.gathered.push(ingId);
  markStation(state, 'PANTRY');
  if (ingId === 'chilli' || ingId === 'lime') markStation(state, 'SPICE');
  const order = currentOrder(state);
  if (order) { order.stage = 'plating'; order.plateDone = state.plateDone; order.gathered = state.gathered.slice(); }
  if (state.plateDone >= steps.length) {
    if (order) order.stage = 'ready';
    return 'PLATE READY — TO THE PASS! (ENTER)';
  }
  return ingredientName(ingId) + ' ON THE PLATE ' + state.plateDone + '/' + steps.length;
}

export function serveOrder(state) {
  const order = currentOrder(state);
  const dish = state.activeDish;
  if (!order || !dish) return 'NO ORDER — CLICK A TICKET FIRST';
  // Full-stage verification: a serve only counts when every step of the
  // chain is really done — chops, cooking and the whole plate. Skipping
  // straight to the pass can never score, let alone score PERFECT.
  if (dish.chops > 0 && state.chopDone < chopsNeeded(state, dish)) return 'NOT READY — CHOP FIRST';
  if (state.cooking || state.cookTotal <= 0 || state.cookDone < state.cookTotal) return 'NOT READY — COOK FIRST';
  if (state.plateDone < plateSteps(state, dish)) return 'NOT READY — PLATE FIRST';
  if (order.stage !== 'ready') return 'NOT READY — ' + order.stage.toUpperCase() + ' FIRST';
  const perfect = order.wait > TUNE.perfectWindowSeconds.value;
  const vip = order.vip && state.inventory.includes('ticket');
  // HEAVY POT LID (potBonus) and SERVING TRAY (serveBonus) pay here.
  let points = dish.points + (state.mods.ladleBonus || 0) + (dish.station === 'DRIP' ? (state.mods.dripBonus || 0) : 0) + (dish.station === 'POT' ? (state.mods.potBonus || 0) : 0) + (state.mods.serveBonus || 0);
  if (perfect) points = Math.round(points * 1.5);
  // GOLDEN TICKET refit (vipTriple) lifts the VIP payout from x3 to x4.
  if (vip) points *= (state.mods.vipTriple ? 4 : 3);
  points = Math.round(points * state.combo);
  if (state.mods.nightPoints && state.leg >= 4) points = Math.round(points * (1 + state.mods.nightPoints));
  const tip = Math.round((TUNE.tipBase.value + (perfect ? 40 : 0)) * (1 + (state.mods.tipBonus || 0)) * (state.combo / 4));
  state.score += points + tip;
  state.tips += tip;
  state.plates++;
  state.served++;
  state.legServed++;
  state.lastServed = dish.name;
  state.lastTipPaid = tip > 0;
  const rush = RUSHES.find((r) => r.id === state.rushActive);
  if (rush && dish.id === rush.dish) state.legRushServed++;
  if (perfect) {
    state.perfectPlates++;
    state.mood = Math.min(100, state.mood + TUNE.moodPerfectGain.value);
    state.dialogueMemory.perfects++;
    if (state.dialogueMemory.perfects % 5 === 0) conductorSay(state, 'Perfect plate! The whole car is smiling. Keep the pot rolling!');
  }
  state.streak++;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  if (state.streak === 10 || state.streak === 50 || state.streak === 100) {
    conductorSay(state, 'Mai remembers: ' + state.streak + ' plates in a row, chef' + (state.dialogueMemory.criticServed ? ' — the critic still talks about your bún bò Huế.' : '.'));
  }
  state.combo = Math.min(state.combo + 1, TUNE.comboMax.value);
  if (state.combo === TUNE.comboMax.value) {
    state.banner = 'ROLLING BOIL! ×8';
    state.bannerT = 3;
    awardFeat(state, 'boil-8');
  } else if (state.combo === 4) awardFeat(state, 'boil-4');
  state.orders = state.orders.filter((o) => o.id !== order.id);
  if (!state.dishesServed.includes(dish.id)) state.dishesServed.push(dish.id);
  markStation(state, 'PASS');
  if (vip) {
    state.dialogueMemory.criticServed = true;
    conductorSay(state, 'The critic is writing. Slowly. That is a good sign, chef. A very good sign.');
    // FIVE STARS is earned only by a PERFECT critic plate, as its text says.
    if (perfect) awardFeat(state, 'rush-critic');
  }
  if (state.plates === 1) awardFeat(state, 'first-plate');
  if (state.perfectPlates === 10) awardFeat(state, 'perfect-10');
  if (state.streak === 50) awardFeat(state, 'streak-50');
  if (state.streak === 100) awardFeat(state, 'streak-100');
  if (state.tips >= 5000) awardFeat(state, 'tips-5000');
  if (state.dishesServed.length === 16) awardFeat(state, 'all-dishes');
  if (state.stationsUsed.length === 8) awardFeat(state, 'all-stations');
  state.popups.push({ text: (perfect ? 'PERFECT +' : 'ORDER UP! +') + (points + tip), t: 2.5 });
  state.selectedOrder = null; state.activeDish = null;
  state.chopDone = 0; state.cookDone = 0; state.cooking = null; state.plateDone = 0; state.gathered = [];
  if (state.orders.length < 3) spawnOrders(state, 2);
  return (perfect ? 'PERFECT! +' : 'ORDER UP! +') + (points + tip) + (vip ? ' — VIP ×3!' : '');
}

export function currentOrder(state) {
  return state.orders.find((o) => o.id === state.selectedOrder) || null;
}

export function markStation(state, stationId) {
  if (!state.stationsUsed.includes(stationId)) state.stationsUsed.push(stationId);
}

export function awardFeat(state, featId) {
  if (!state.feats.includes(featId)) {
    state.feats.push(featId);
    const feat = FEATS.find((f) => f.id === featId);
    if (feat) state.popups.push({ text: 'FEAT: ' + feat.name, t: 3 });
  }
}

export function useLadle(state) {
  const dish = state.activeDish;
  if (!dish) return 'LADLE NEEDS AN ORDER — CLICK A TICKET FIRST';
  if (dish.station !== 'POT') return 'THE LADLE IS FOR THE STOCK POT — THIS DISH NEEDS THE ' + dish.station;
  return startCooking(state);
}

export function useTicket(state) {
  const order = currentOrder(state);
  if (!order) return 'GOLDEN TICKET NEEDS AN ORDER — CLICK A TICKET FIRST';
  if (!order.vip) {
    order.vip = true;
    return 'GOLDEN TICKET — VIP TABLE UNLOCKED FOR THIS GUEST (PAYS ×3)';
  }
  return 'VIP TABLE ALREADY UNLOCKED — SERVE THE CRITIC PERFECTLY';
}

export function tick(state, dt) {
  if (state.screen !== 'play' || state.paused) return;
  state.legElapsed += dt;
  state.timePlayed += dt;
  state.legTime = Math.max(0, TUNE.legSeconds.value - state.legElapsed);
  if (state.bannerT > 0) { state.bannerT -= dt; if (state.bannerT <= 0) state.banner = null; }
  state.popups = state.popups.filter((p) => (p.t -= dt) > 0);
  if (state.cooking && state.activeDish) {
    state.cookDone += dt;
    if (state.cookDone >= state.cookTotal) {
      state.cooking = null;
      const order = currentOrder(state);
      if (order) { order.stage = 'plating'; order.cooking = null; order.cookDone = state.cookDone; }
    }
  }
  // Orders count down; a timed-out order walks out.
  for (const order of state.orders.slice()) {
    order.wait -= dt;
    if (order.wait <= 0) {
      state.orders = state.orders.filter((o) => o.id !== order.id);
      state.walkouts++;
      state.legWalkouts++;
      state.streak = 0;
      state.combo = 1;
      state.mood = Math.max(0, state.mood - TUNE.moodWalkoutCost.value * (1 - (state.mods.moodShield || 0)));
      state.dialogueMemory.walkouts++;
      conductorSay(state, 'That guest left hungry, chef. The car felt it. Win them back with a perfect plate.');
      if (state.selectedOrder === order.id) { state.selectedOrder = null; state.activeDish = null; }
    }
  }
  state.nextStopIn -= dt;
  if (state.nextStopIn <= 0) {
    state.nextStopIn = 12;
    const p = pickFrom(state.rng, PASSENGERS);
    state.boarding.push({ name: p.name, likes: p.likes, in: 5 + Math.floor(state.rng() * 15) });
    if (state.boarding.length > 3) state.boarding.shift();
  }
  for (const b of state.boarding) b.in -= dt;
  state.boarding = state.boarding.filter((b) => b.in > 0);
  // Chef walks toward the target station.
  const dx = state.chefTargetX - state.chefX;
  if (Math.abs(dx) > 2) { state.chefX += Math.sign(dx) * 140 * dt * (state.mods.walkSpeed || 1); state.chefDir = Math.sign(dx); }
  // End conditions.
  if (state.mood <= 0) { endRun(state, 'lose-mood'); return; }
  if (state.walkouts >= TUNE.walkoutsToLose.value) { endRun(state, 'lose-walkouts'); return; }
  if (state.legTime <= 0) endLeg(state);
}

export function endLeg(state) {
  const legScore = state.score - state.legScores.reduce((a, b) => a + b, 0);
  state.legScores.push(legScore);
  // Rushes are completed by real play: the rush dish served during its
  // leg (3 plates of pho-bo for the wedding). The critic feat stays tied
  // to a perfect VIP serve and is not handed out here.
  const rush = RUSHES.find((r) => r.id === state.rushActive);
  if (rush) {
    const need = rush.id === 'wedding' ? 3 : 1;
    if (state.legRushServed >= need) {
      if (!state.rushDone.includes(rush.id)) state.rushDone.push(rush.id);
      if (rush.id !== 'critic') awardFeat(state, 'rush-' + rush.id);
      if (rush.id === 'wedding') conductorSay(state, 'The wedding party is fed, the Main Table is happy — and Sài Gòn is next stop!');
    }
  }
  if (state.legWalkouts === 0) awardFeat(state, 'no-walkout-leg');
  const legTotal = state.legServed + state.legWalkouts;
  if (legTotal > 0 && state.legServed / legTotal >= 0.95) awardFeat(state, 'on-time');
  if (state.leg === 7) { endRun(state, 'win'); return; }
  if (state.leg === 6) awardFeat(state, 'golden-hour');
  state.refitChoices = drawRefits(state);
  state.screen = 'refit';
  conductorSay(state, 'Leg done. The depot is ahead — pick a refit, chef, the line only gets busier.');
}

export function drawRefits(state) {
  const owned = new Set(state.refitsOwned);
  const pool = shuffleWith(state.rng, REFITS.filter((r) => !owned.has(r.id)));
  return pool.slice(0, 3);
}

export function takeRefit(state, index) {
  const refit = state.refitChoices[index];
  if (!refit) return;
  state.refitsOwned.push(refit.id);
  Object.assign(state.mods, refit.effect);
  if (refit.effect.freeReroll) state.rerollsLeft += refit.effect.freeReroll;
  // Set bonuses: 2 pieces and 3 pieces of one set.
  for (const setName of Object.keys(SET_BONUS)) {
    const count = state.refitsOwned.filter((id) => REFITS.find((r) => r.id === id).set === setName).length;
    if (count === 2) {
      if (setName === 'BLUE ENAMEL SERVICE') state.mods.tipBonus = (state.mods.tipBonus || 0) + 0.15;
      if (setName === 'NIGHT EXPRESS') state.mods.walkSpeed = (state.mods.walkSpeed || 1) * 1.1;
      if (setName === 'COPPER KITCHEN') state.mods.grillWindow = 1.2;
    }
    if (count === 3) {
      awardFeat(state, 'refit-set');
      if (setName === 'COPPER KITCHEN') state.mods.wokSpeed = (state.mods.wokSpeed || 1) * 1.15;
      if (setName === 'NIGHT EXPRESS') state.mods.nightPoints = (state.mods.nightPoints || 0) + 0.10;
      if (setName === 'BLUE ENAMEL SERVICE') state.mods.waitBonus = (state.mods.waitBonus || 0) + 0.10;
    }
  }
  if (state.refitsOwned.length >= 6) awardFeat(state, 'refit-6');
  state.screen = 'play';
  startLeg(state, state.leg + 1);
}

export function rerollRefits(state) {
  if (state.rerollsLeft > 0) { state.rerollsLeft--; state.refitChoices = drawRefits(state); return 'FREE REROLL — NEW CARDS'; }
  if (state.tips >= TUNE.rerollCost.value) { state.tips -= TUNE.rerollCost.value; state.refitChoices = drawRefits(state); return 'REROLLED — 150 TIPS'; }
  return 'NOT ENOUGH TIPS — REROLL COSTS 150';
}

export function endRun(state, kind) {
  state.gameOver = kind;
  state.screen = 'results';
  const total = state.legScores.reduce((a, b) => a + b, 0);
  state.finalScore = state.score;
  state.grade = kind === 'win'
    ? (state.walkouts <= 2 && state.perfectPlates >= state.plates * 0.7 ? 'S' : state.walkouts <= 4 ? 'A' : 'B')
    : 'F';
  if (state.grade === 'S') awardFeat(state, 'first-class');
  if (state.finalScore > state.best) { state.best = state.finalScore; state.newBest = true; }
  state.onTimePct = state.served + state.walkouts === 0 ? 100 : Math.round(100 * state.served / (state.served + state.walkouts));
  void total;
}

export function moodWord(mood) {
  if (mood >= 85) return 'DELIGHTED';
  if (mood >= 65) return 'HAPPY';
  if (mood >= 45) return 'CALM';
  if (mood >= 25) return 'WORRIED';
  return 'ANGRY';
}

export function setCounts(state) {
  return {
    legs: 7, dishes: 16, ingredients: 20, stations: 8, rushes: 5, passengers: 11, refits: 18, feats: 20,
    served: state.plates, perfect: state.perfectPlates, streak: state.bestStreak,
  };
}
