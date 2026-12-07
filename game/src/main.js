// CLEAVE — main.js
// One job: boot the game, run the render loop, and wire the modules
// together. Shot mode (?shot=...) renders one frozen frame for
// screenshots; autotest mode (?autotest=win|lose) drives the real game
// with scripted actions and reports the result into the DOM for the
// headless play-test. No game logic lives here — state.js owns it,
// render.js paints it, input.js drives it.

import { SEED_DEFAULT, VIEW_W, VIEW_H } from './config.js';
import { createRun, beginNight, setGapsFor, light, peek, toggleGap } from './state.js';
import { render, W, H } from './render.js';
import { setupInput } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const tooltipEl = document.getElementById('tooltip');
canvas.width = VIEW_W; canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || SEED_DEFAULT) || SEED_DEFAULT;
const shot = params.get('shot');
const autotest = params.get('autotest');

const state = createRun(seed);
const input = setupInput(canvas, state, statusEl);

if (shot) {
  applyShot(state, shot, seed);
  // Frozen frame: deterministic — no clock, no animation phase.
  render(ctx, state, 0);
  document.title = 'CLEAVE — shot ' + shot + ' ready';
} else if (autotest) {
  runAutotest(autotest);
} else {
  state.screen = 'title';
  function frame(now) {
    render(ctx, state, now / 1000);
    drawHover(ctx, state, input);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Hover glow + tooltip: the cursor says what answers back.
function drawHover(ctx, state, input) {
  const h = input.hover;
  if (!h || state.screen === 'title') return;
  ctx.save();
  ctx.strokeStyle = '#b3271e'; ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(h.x - 3, h.y - 3, h.w + 6, h.h + 6);
  ctx.restore();
  if (input.hoverLabel && tooltipEl) {
    tooltipEl.style.display = 'block';
    tooltipEl.textContent = input.hoverLabel;
  } else if (tooltipEl) tooltipEl.style.display = 'none';
}

// ---- headless play-test: drive the real game with scripted actions ----
function runAutotest(kind) {
  const out = { kind, steps: [], ok: false };
  const step = (name, fn) => {
    try { const r = fn(); out.steps.push({ name, result: String(r === undefined ? 'ok' : r) }); }
    catch (e) { out.steps.push({ name, error: String(e && e.message) }); }
  };
  if (kind === 'lose') {
    step('new-run', () => { beginNight(state); });
    step('five-shorts', () => {
      for (let i = 0; i < 5; i++) {
        state.gaps = new Array(6).fill(false);
        state.gaps[3] = true; // NOWH | ERE — not words
        light(state);
      }
      return 'screen=' + state.screen + ' gameOver=' + state.gameOver + ' score=' + state.score + ' shorts=' + state.shorts;
    });
    out.ok = state.screen === 'results' && state.gameOver === 'out-of-ink' && state.score === 0;
    out.final = { score: state.score, shorts: state.shorts, readingsSet: state.readingsSet };
  } else {
    // Win path: the SAME real play the progress shot is staged from —
    // every reading on every line, no shorts, no peeks.
    step('perfect-night', () => {
      beginNight(state);
      for (let i = 0; i < 9; i++) {
        const line = state.lines[i];
        for (const r of line.readings) { setGapsFor(state, r); light(state); }
      }
      return 'screen=' + state.screen + ' gameOver=' + state.gameOver + ' score=' + state.score;
    });
    step('stray-pays-25', () => {
      const run = createRun(seed);
      Object.assign(state, run);
      beginNight(state);
      state.lineIndex = 1;
      const line = state.lines[1]; // SOMEDAY
      state.gaps = new Array(line.str.length - 1).fill(false);
      state.gaps[1] = true; state.gaps[3] = true; // SO | ME | DAY
      const r = light(state);
      return r + ' score=' + state.score + ' strays=' + state.strays.length;
    });
    step('peek-costs-1-ink', () => {
      const run = createRun(seed);
      Object.assign(state, run);
      beginNight(state);
      const before = state.power;
      const r = peek(state);
      return r + ' powerBefore=' + before + ' powerAfter=' + state.power + ' reveal=' + JSON.stringify(state.peekReveal);
    });
    step('short-costs-1-ink', () => {
      const run = createRun(seed);
      Object.assign(state, run);
      beginNight(state);
      state.gaps = new Array(6).fill(false);
      state.gaps[3] = true; // NOWH | ERE
      const r = light(state);
      return r + ' power=' + state.power + ' shorts=' + state.shorts;
    });
    step('toggle-gap', () => {
      const run = createRun(seed);
      Object.assign(state, run);
      beginNight(state);
      toggleGap(state, 3);
      const on = state.gaps[3];
      toggleGap(state, 3);
      return 'on=' + on + ' off=' + state.gaps[3];
    });
    // Re-run the perfect night so `final` reports the winning run.
    step('perfect-night-again', () => {
      const run = createRun(seed);
      Object.assign(state, run);
      beginNight(state);
      for (let i = 0; i < 9; i++) {
        const line = state.lines[i];
        for (const r of line.readings) { setGapsFor(state, r); light(state); }
      }
      return 'score=' + state.score;
    });
    out.ok = state.screen === 'results' && state.gameOver === 'win' && state.score === 4400
      && state.readingsSet === 20;
    out.final = {
      score: state.score, maxScore: state.maxScore, readingsSet: state.readingsSet + '/20',
      linesCleared: state.lines.filter((l) => l.cleared).length + '/9',
      strays: state.strays.length, shorts: state.shorts,
      inkSaved: state.lines.reduce((s, l) => s + (l.cleared ? l.powerLeft : 0), 0),
    };
  }
  const pre = document.createElement('pre');
  pre.id = 'testout';
  pre.textContent = JSON.stringify(out, null, 2);
  document.body.appendChild(pre);
  document.title = 'AUTOTEST ' + (out.ok ? 'PASS' : 'FAIL') + ' ' + kind;
}
