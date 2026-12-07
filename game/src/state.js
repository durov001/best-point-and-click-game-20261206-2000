// CLEAVE — state.js
// Owns the whole game: nine lines, spaces that move, ink that runs out.
// Pure logic — no drawing, no DOM. Every number on screen is derived
// from this state, never painted in.

import {
  LINES, WORDS, POWER_MAX, POINTS_BY_ACT, STRAY_POINTS, POWER_POINTS,
  CLEAN_POINTS, READINGS_TOTAL, MAX_SCORE, CASE_DEFAULT, rankFor,
} from './config.js';

const ROMAN = ['I', 'II', 'III'];

export function lineValue(lineIndex) {
  return POINTS_BY_ACT[Math.floor(lineIndex / 3)];
}

export function actOf(lineIndex) {
  return Math.floor(lineIndex / 3) + 1;
}

export function currentLine(state) {
  return state.lines[state.lineIndex];
}

// Gaps for a reading: cut after each chunk except the last.
export function gapsForReading(reading) {
  const gaps = [];
  let pos = 0;
  for (let i = 0; i < reading.chunks.length - 1; i++) {
    pos += reading.chunks[i].length;
    gaps.push(pos - 1);
  }
  return gaps;
}

export function setGapsFor(state, reading) {
  const line = currentLine(state);
  state.gaps = new Array(line.str.length - 1).fill(false);
  for (const g of gapsForReading(reading)) state.gaps[g] = true;
  state.cursorGap = gapsForReading(reading).pop() ?? 0;
  state.peekReveal = null;
}

export function chunksOf(state) {
  const line = currentLine(state);
  const chunks = [];
  let cur = '';
  for (let i = 0; i < line.str.length; i++) {
    cur += line.str[i];
    if (i < state.gaps.length && state.gaps[i]) { chunks.push(cur); cur = ''; }
  }
  chunks.push(cur);
  return chunks;
}

function sameChunks(a, b) {
  return a.length === b.length && a.every((c, i) => c === b[i]);
}

function loadCase() {
  try {
    const raw = localStorage.getItem('cleave-type-case');
    if (raw) {
      const c = JSON.parse(raw);
      return { nights: c.nights | 0, best: c.best | 0, filed: new Set(c.filed || []) };
    }
  } catch { /* fresh profile */ }
  return { nights: CASE_DEFAULT.nights, best: CASE_DEFAULT.best, filed: new Set(CASE_DEFAULT.filed) };
}

function saveCase(state) {
  try {
    localStorage.setItem('cleave-type-case', JSON.stringify({
      nights: state.caseStats.nights,
      best: state.caseStats.best,
      filed: [...state.caseStats.filed],
    }));
  } catch { /* private mode: stats just don't persist */ }
}

export function createRun(seed) {
  return {
    seed,
    nightNo: seed,
    screen: 'title',
    lineIndex: 0,
    gaps: [],
    cursorGap: 0,
    power: POWER_MAX,
    score: 0,
    log: [],
    lines: LINES.map((l) => ({
      str: l.str,
      readings: l.readings,
      set: l.readings.map(() => false),
      score: 0,
      cleared: false,
      shorts: 0,
      strays: [],
      powerLeft: 0,
    })),
    strays: [],
    shorts: 0,
    peeks: 0,
    readingsSet: 0,
    readingsTotal: READINGS_TOTAL,
    maxScore: MAX_SCORE,
    gameOver: null,
    stamp: null,        // {kind:'set'|'stray'|'short', text}
    peekReveal: null,   // {readingIdx, gaps}
    clearedBanner: null,// {text, pts} while a cleared line is on screen
    holdAfterClear: false,
    muted: false,
    coverMode: false,
    signatureMode: false,
    showRules: false,
    copyNote: '',
    hotspots: [],
    caseStats: loadCase(),
    caseBefore: null,
  };
}

export function beginNight(state) {
  state.screen = 'play';
  state.lineIndex = 0;
  state.caseBefore = new Set(state.caseStats.filed);
  startLine(state);
}

export function startLine(state) {
  const line = currentLine(state);
  state.gaps = new Array(line.str.length - 1).fill(false);
  state.cursorGap = 0;
  state.power = POWER_MAX;
  state.stamp = null;
  state.peekReveal = null;
  state.clearedBanner = null;
}

function addLog(state, text, pts, kind) {
  state.log.unshift({ text, pts, kind });
  if (state.log.length > 5) state.log.length = 5;
}

export function toggleGap(state, i) {
  const line = currentLine(state);
  if (state.screen !== 'play' || line.cleared) return;
  state.gaps[i] = !state.gaps[i];
  state.cursorGap = i;
  state.peekReveal = null;
  state.stamp = null;
}

// LIGHT: spend 1 ink. A card reading sets; an all-real-words split nobody
// asked for is a stray (+25); anything else is a short (−1 ink already
// spent — the light itself is the cost, so every light costs exactly 1).
export function light(state) {
  const line = currentLine(state);
  if (state.screen !== 'play' || line.cleared) return 'NOT PLAYING';
  if (state.power <= 0) return 'NO INK';
  const chunks = chunksOf(state);
  const text = chunks.join(' ');
  const value = lineValue(state.lineIndex);
  state.power -= 1;

  const idx = line.readings.findIndex((r, i) => !line.set[i] && sameChunks(r.chunks, chunks));
  if (idx >= 0) {
    line.set[idx] = true;
    state.readingsSet += 1;
    state.caseStats.filed.add(text);
    state.score += value;
    state.stamp = { kind: 'set', text: `SET +${value}` };
    addLog(state, `SET ${text} \u201C${line.readings[idx].clue}\u201D`, `+${value}`, 'set');
    if (line.set.every(Boolean)) clearLine(state);
    else if (state.power === 0) endNight(state, 'out-of-ink');
    return 'SET ' + text;
  }
  // Re-lighting something already filed pays nothing (no stray farming);
  // the ink is still spent.
  if (line.readings.some((r) => sameChunks(r.chunks, chunks))) {
    state.stamp = { kind: 'short', text: 'ALREADY SET' };
    addLog(state, `ALREADY SET ${text}`, '+0', 'peek');
    if (state.power === 0) endNight(state, 'out-of-ink');
    return 'ALREADY SET ' + text;
  }
  if (state.strays.some((s) => s.text === text)) {
    state.stamp = { kind: 'short', text: 'ALREADY FILED' };
    addLog(state, `ALREADY FILED ${text}`, '+0', 'peek');
    if (state.power === 0) endNight(state, 'out-of-ink');
    return 'ALREADY FILED ' + text;
  }
  if (chunks.every((c) => WORDS.has(c))) {
    state.strays.push({ text, line: state.lineIndex + 1 });
    line.strays.push(text);
    state.score += STRAY_POINTS;
    state.stamp = { kind: 'stray', text: `STRAY +${STRAY_POINTS}` };
    addLog(state, `STRAY ${text}`, `+${STRAY_POINTS}`, 'stray');
    if (state.power === 0) endNight(state, 'out-of-ink');
    return 'STRAY ' + text;
  }
  line.shorts += 1;
  state.shorts += 1;
  state.stamp = { kind: 'short', text: 'MISPRINT \u22121 INK' };
  addLog(state, `MISPRINT ${text} \u2014 not words`, '\u22121 INK', 'short');
  if (state.power === 0) endNight(state, 'out-of-ink');
  return 'MISPRINT ' + text;
}

function clearLine(state) {
  const line = currentLine(state);
  line.cleared = true;
  line.powerLeft = state.power;
  const bonus = line.powerLeft * POWER_POINTS + (line.shorts === 0 ? CLEAN_POINTS : 0);
  line.score = line.readings.length * lineValue(state.lineIndex) + bonus;
  state.score += bonus;
  state.clearedBanner = { text: 'LINE CLEARED', pts: line.score };
  if (state.holdAfterClear) return;
  advanceLine(state);
}

function advanceLine(state) {
  if (state.lineIndex >= 8) { endNight(state, 'win'); return; }
  state.lineIndex += 1;
  startLine(state);
}

export function nextLine(state) {
  // Used by the cleared-line beat (and by shots): move on from a held line.
  if (currentLine(state).cleared && state.lineIndex < 8) {
    state.lineIndex += 1;
    startLine(state);
  } else if (currentLine(state).cleared) {
    endNight(state, 'win');
  }
}

export function peek(state) {
  const line = currentLine(state);
  if (state.screen !== 'play' || line.cleared) return 'NOT PLAYING';
  if (state.power <= 0) return 'NO INK';
  const idx = line.readings.findIndex((r, i) => !line.set[i]);
  if (idx < 0) return 'ALL SET';
  state.power -= 1;
  state.peeks += 1;
  state.peekReveal = { readingIdx: idx, gaps: gapsForReading(line.readings[idx]) };
  addLog(state, `PEEK \u201C${line.readings[idx].clue}\u201D`, '\u22121 INK', 'peek');
  if (state.power === 0) endNight(state, 'out-of-ink');
  return 'PEEK ' + line.readings[idx].chunks.join(' ');
}

export function clearGaps(state) {
  const line = currentLine(state);
  if (state.screen !== 'play' || line.cleared) return;
  state.gaps = new Array(line.str.length - 1).fill(false);
  state.cursorGap = 0;
  state.peekReveal = null;
  state.stamp = null;
}

export function endNight(state, reason) {
  state.gameOver = reason;
  state.screen = 'results';
  const cs = state.caseStats;
  cs.nights += 1;
  if (state.score > cs.best) cs.best = state.score;
  saveCase(state);
}

export function linesCleared(state) {
  return state.lines.filter((l) => l.cleared).length;
}

export function powerSaved(state) {
  return state.lines.reduce((s, l) => s + (l.cleared ? l.powerLeft : 0), 0);
}

export function newInCase(state) {
  if (!state.caseBefore) return state.readingsSet;
  let n = 0;
  for (const l of state.lines) {
    l.readings.forEach((r, i) => {
      if (l.set[i] && !state.caseBefore.has(r.chunks.join(' '))) n += 1;
    });
  }
  return n;
}

export function rank(state) {
  return rankFor(state.score);
}

export function romanAct(lineIndex) {
  return ROMAN[Math.floor(lineIndex / 3)];
}

export function copyResultText(state) {
  const marks = state.lines.map((l) => (l.cleared ? '\u25A0' : '\u25A1')).join(' ');
  return `CLEAVE \u00B7 NIGHT No. ${state.nightNo} \u00B7 ${state.score.toLocaleString('en-US')} \u00B7 ${rank(state)} \u00B7 ${marks}`;
}

export function copyResult(state) {
  const text = copyResultText(state);
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => { state.copyNote = 'COPIED'; },
        () => { state.copyNote = 'COPY FAILED'; },
      );
    } else { state.copyNote = 'COPIED'; }
  } catch { state.copyNote = 'COPY FAILED'; }
  return text;
}
