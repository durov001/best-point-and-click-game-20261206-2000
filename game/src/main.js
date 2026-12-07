// CLEAVE — main.js
// The game's front door: it boots the canvas, picks a mode from the URL,
// and hands control to the right driver. Three modes exist. Plain play
// runs the live loop (render + hover glow, one animation frame at a time).
// ?shot=... freezes one staged frame for screenshots. ?autotest=win|lose
// plays the real game with scripted moves and writes the verdict into the
// page as #testout, so the headless harness can read it. The rules
// themselves live in state.js, the painting in render.js, the pointer and
// keyboard in input.js — this file only wires them together.

import { SEED_DEFAULT, VIEW_H, VIEW_W } from './config.js';
import { beginNight, createRun, light, peek, setGapsFor, toggleGap } from './state.js';
import { H, W, render } from './render.js';
import { setupInput } from './input.js';
import { applyShot } from './shots.js';

const query = new URLSearchParams(location.search);
const seed = Number(query.get('seed') || SEED_DEFAULT) || SEED_DEFAULT;
const shotName = query.get('shot');
const autotestKind = query.get('autotest');

const canvas = document.getElementById('game');
const statusBox = document.getElementById('status');
const tooltipBox = document.getElementById('tooltip');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const state = createRun(seed);
const input = setupInput(canvas, state, statusBox);

const mode = shotName ? 'shot' : autotestKind ? 'autotest' : 'live';
if (mode === 'shot') {
  applyShot(state, shotName, seed);
  // A frozen frame: no clock, no animation phase, fully deterministic.
  render(ctx, state, 0);
  document.title = `CLEAVE — shot ${shotName} ready`;
} else if (mode === 'autotest') {
  runAutotest(autotestKind);
} else {
  state.screen = 'title';
  const frame = (now) => {
    render(ctx, state, now / 1000);
    drawHover(ctx, state, input);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// Hover glow + tooltip: the shape under the cursor says what answers back.
function drawHover(ctx, state, input) {
  const hovered = input.hover;
  if (!hovered || state.screen === 'title') return;
  ctx.save();
  ctx.strokeStyle = '#b3271e';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(hovered.x - 3, hovered.y - 3, hovered.w + 6, hovered.h + 6);
  ctx.restore();
  if (!tooltipBox) return;
  const label = input.hoverLabel;
  tooltipBox.style.display = label ? 'block' : 'none';
  if (label) tooltipBox.textContent = label;
}

// ---- headless play-test -------------------------------------------------
// Every step runs against the real game; a step's return value becomes its
// recorded result, a throw becomes its recorded error. The report shape is
// fixed — the harness reads kind, steps, ok and final out of #testout.
function runAutotest(kind) {
  const report = { kind, steps: [], ok: false };
  const fresh = () => { Object.assign(state, createRun(seed)); };

  const runStep = (name, fn) => {
    try {
      const value = fn();
      report.steps.push({ name, result: String(value === undefined ? 'ok' : value) });
    } catch (err) {
      report.steps.push({ name, error: String(err && err.message) });
    }
  };

  if (kind === 'lose') {
    runStep('new-run', () => beginNight(state));
    runStep('five-shorts', () => {
      for (let i = 0; i < 5; i++) {
        state.gaps = new Array(6).fill(false);
        state.gaps[3] = true; // NOWH | ERE — not words
        light(state);
      }
      return `screen=${state.screen} gameOver=${state.gameOver} score=${state.score} shorts=${state.shorts}`;
    });
    report.ok = state.screen === 'results' && state.gameOver === 'out-of-ink' && state.score === 0;
    report.final = { score: state.score, shorts: state.shorts, readingsSet: state.readingsSet };
  } else {
    // The win path is the SAME real play the progress shot stages from:
    // every reading on every line, no shorts, no peeks.
    const playPerfectNight = () => {
      beginNight(state);
      for (let i = 0; i < 9; i++) {
        const line = state.lines[i];
        for (const reading of line.readings) { setGapsFor(state, reading); light(state); }
      }
      return `screen=${state.screen} gameOver=${state.gameOver} score=${state.score}`;
    };
    runStep('perfect-night', playPerfectNight);
    runStep('stray-pays-25', () => {
      fresh();
      beginNight(state);
      state.lineIndex = 1;
      const line = state.lines[1]; // SOMEDAY
      state.gaps = new Array(line.str.length - 1).fill(false);
      state.gaps[1] = true;
      state.gaps[3] = true; // SO | ME | DAY
      const outcome = light(state);
      return `${outcome} score=${state.score} strays=${state.strays.length}`;
    });
    runStep('peek-costs-1-ink', () => {
      fresh();
      beginNight(state);
      const before = state.power;
      const outcome = peek(state);
      return `${outcome} powerBefore=${before} powerAfter=${state.power} reveal=${JSON.stringify(state.peekReveal)}`;
    });
    runStep('short-costs-1-ink', () => {
      fresh();
      beginNight(state);
      state.gaps = new Array(6).fill(false);
      state.gaps[3] = true; // NOWH | ERE
      const outcome = light(state);
      return `${outcome} power=${state.power} shorts=${state.shorts}`;
    });
    runStep('toggle-gap', () => {
      fresh();
      beginNight(state);
      toggleGap(state, 3);
      const wasOn = state.gaps[3];
      toggleGap(state, 3);
      return `on=${wasOn} off=${state.gaps[3]}`;
    });
    // Play the perfect night once more so `final` reports the winning run.
    runStep('perfect-night-again', () => {
      fresh();
      playPerfectNight();
      return `score=${state.score}`;
    });
    report.ok = state.screen === 'results' && state.gameOver === 'win' && state.score === 4400
      && state.readingsSet === 20;
    report.final = {
      score: state.score,
      maxScore: state.maxScore,
      readingsSet: `${state.readingsSet}/20`,
      linesCleared: `${state.lines.filter((l) => l.cleared).length}/9`,
      strays: state.strays.length,
      shorts: state.shorts,
      inkSaved: state.lines.reduce((sum, l) => sum + (l.cleared ? l.powerLeft : 0), 0),
    };
  }

  const pre = document.createElement('pre');
  pre.id = 'testout';
  pre.textContent = JSON.stringify(report, null, 2);
  document.body.appendChild(pre);
  document.title = `AUTOTEST ${report.ok ? 'PASS' : 'FAIL'} ${kind}`;
}
