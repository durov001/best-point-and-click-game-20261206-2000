// CLEAVE — input.js
// Mouse + keyboard. Click a gap to put a space in or take it out;
// arrows move the cursor, Space toggles, Enter lights, H peeks.

import {
  toggleGap, light, peek, clearGaps, beginNight, copyResult, createRun,
} from './state.js';
import { hotspotAt } from './render.js';

export function setupInput(canvas, state, statusEl) {
  const input = { hover: null, hoverLabel: '' };

  function canvasPos(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = canvasPos(e);
    const h = hotspotAt(state, p.x, p.y);
    input.hover = h;
    input.hoverLabel = h ? h.label : '';
  });
  canvas.addEventListener('mouseleave', () => { input.hover = null; input.hoverLabel = ''; });
  canvas.addEventListener('click', (e) => {
    const p = canvasPos(e);
    const h = hotspotAt(state, p.x, p.y);
    if (h) doAction(state, h.action, h.arg);
  });

  window.addEventListener('keydown', (e) => {
    if (state.showRules) {
      if (e.key === '?' || e.key === 'Escape') state.showRules = false;
      return;
    }
    const k = e.key;
    if (state.screen === 'title') {
      if (k === 'Enter' || k === ' ') { e.preventDefault(); beginNight(state); }
      return;
    }
    if (state.screen === 'results') {
      if (k === 'Enter' || k === 'n' || k === 'N') doAction(state, 'new-night');
      else if (k === 't' || k === 'T') doAction(state, 'title');
      else if (k === 'c' || k === 'C') copyResult(state);
      return;
    }
    // Play screen.
    if (k === 'ArrowLeft') { state.cursorGap = Math.max(0, state.cursorGap - 1); state.peekReveal = null; e.preventDefault(); }
    else if (k === 'ArrowRight') {
      state.cursorGap = Math.min(state.gaps.length - 1, state.cursorGap + 1);
      state.peekReveal = null; e.preventDefault();
    }
    else if (k === ' ') { toggleGap(state, state.cursorGap); e.preventDefault(); }
    else if (k === 'Enter') light(state);
    else if (k === 'h' || k === 'H') peek(state);
    else if (k === 'x' || k === 'X' || k === 'Backspace') clearGaps(state);
    else if (k === '?') state.showRules = true;
    else if (k === 'm' || k === 'M') state.muted = !state.muted;
    if (statusEl) {
      statusEl.textContent = `Line ${state.lineIndex + 1} of 9, score ${state.score}, ink ${state.power} left.`;
    }
  });

  return input;
}

export function doAction(state, action, arg) {
  switch (action) {
    case 'gap': toggleGap(state, arg); break;
    case 'light': light(state); break;
    case 'peek': peek(state); break;
    case 'clear': clearGaps(state); break;
    case 'start': beginNight(state); break;
    case 'new-night': {
      const fresh = createRun(state.seed + 1);
      Object.assign(state, fresh);
      beginNight(state);
      break;
    }
    case 'title': {
      const fresh = createRun(state.seed);
      Object.assign(state, fresh);
      state.screen = 'title';
      break;
    }
    case 'copy': copyResult(state); break;
    case 'rules': state.showRules = true; break;
    case 'close-rules': state.showRules = false; break;
    default: break;
  }
}
