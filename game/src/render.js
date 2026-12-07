// CLEAVE — render.js
// Every screen the player sees is painted here, on a single 1280x800
// canvas: the title, the play table, and the night's results. The look is
// bright paper — cream sheets, black letter tiles, a single red accent.
// The art rule throughout: nothing flat. Tiles get a vertical gradient plus
// a soft drop shadow, panels get ruled lines and bezier flourishes, stamps
// sit rotated inside a double rule. Numbers live everywhere on purpose.

import {
  ACT_NAMES,
  LINES,
  MAX_SCORE,
  POINTS_BY_ACT,
  POWER_MAX,
  READINGS_TOTAL,
  TWIST,
  VIEW_H,
  VIEW_W,
  WORDS,
} from './config.js';
import {
  actOf,
  chunksOf,
  copyResultText,
  currentLine,
  gapsForReading,
  linesCleared,
  lineValue,
  newInCase,
  powerSaved,
  rank,
  romanAct,
} from './state.js';

export const W = VIEW_W;
export const H = VIEW_H;

// One palette table, destructured into the short names the painters use.
// The values are the look of the game — cream paper, near-black ink and
// tiles, a single printer's red — so they live in exactly one place.
const {
  paper: PAPER,
  paperDark: PAPER_DK,
  panel: PANEL,
  ink: INK,
  tileTop: TILE_TOP,
  tileBottom: TILE_BOT,
  red: RED,
  green: GREEN,
  muted: MUTED,
  rule: RULE,
  cream: CREAM,
} = {
  paper: '#f6f1e3',
  paperDark: '#ece1bd',
  panel: '#fbf7ea',
  ink: '#17150f',
  tileTop: '#2b251b',
  tileBottom: '#14110c',
  red: '#b3271e',
  green: '#2e7d32',
  muted: '#6b6252',
  rule: '#d8cdae',
  cream: '#f6f1e3',
};

const SERIF = 'Georgia, "Times New Roman", serif';

// Rounded rectangle path (no fill/stroke — the caller picks those).
// The four corners are walked in order, each arcTo turning one of them.
function rr(ctx, x, y, w, h, r) {
  const turns = [
    [x + w, y, x + w, y + h],
    [x + w, y + h, x, y + h],
    [x, y + h, x, y],
    [x, y, x + w, y],
  ];
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  for (const [ax, ay, bx, by] of turns) ctx.arcTo(ax, ay, bx, by, r);
  ctx.closePath();
}

// One line of text with its style set in full, so no caller leaks state.
function text(ctx, s, x, y, font, color, align, baseline) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align ?? 'left';
  ctx.textBaseline = baseline ?? 'alphabetic';
  ctx.fillText(s, x, y);
}

// Thousands-separated integer, US style: 4310 -> "4,310".
function num(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

// Cream backdrop: faint ruled lines down the sheet, plus a thin red
// bezier curl in the top-left and bottom-right corners.
function drawPaper(ctx) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  // The ruling: one path, one stroke — every line the same faint ink.
  ctx.strokeStyle = 'rgba(23,21,15,0.05)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let y = 120; y < H; y += 96) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
  ctx.stroke();
  // The corner curls, drawn as a mirrored pair.
  const curl = (flip) => {
    const sx = flip ? -1 : 1;
    const sy = flip ? -1 : 1;
    const ox = flip ? W : 0;
    const oy = flip ? H : 0;
    ctx.beginPath();
    ctx.moveTo(ox + sx * 14, oy + sy * 44);
    ctx.bezierCurveTo(ox + sx * 40, oy + sy * 14, ox + sx * 90, oy + sy * 22, ox + sx * 118, oy + sy * 10);
    ctx.stroke();
  };
  ctx.strokeStyle = 'rgba(179,39,30,0.35)';
  ctx.lineWidth = 2;
  curl(false);
  curl(true);
}

// The black top bar: CLEAVE logo, night + act, line pill, score.
function drawHeader(ctx, state) {
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, W, 54);
  const act = actOf(state.lineIndex);
  const numerals = 'I II III'.split(' ');
  // Logo, laid out left to right with a running cursor.
  const logoFont = `900 34px ${SERIF}`;
  let cursor = 28;
  text(ctx, 'C', cursor, 40, logoFont, RED);
  cursor += ctx.measureText('C').width;
  text(ctx, 'LEAVE', cursor, 40, logoFont, CREAM);
  cursor += ctx.measureText('LEAVE').width + 36;
  const nightLabel = `NIGHT No. ${state.nightNo}`;
  text(ctx, nightLabel, cursor, 36, `700 17px ${SERIF}`, CREAM);
  cursor += ctx.measureText(nightLabel).width + 26;
  text(ctx, `ACT ${numerals[act - 1]} \u00B7 ${ACT_NAMES[act - 1]}`, cursor, 36, `700 17px ${SERIF}`, RULE);
  // Line pill, pinned 300px from the right edge.
  const pill = `LINE ${state.lineIndex + 1} / 9`;
  ctx.font = `700 16px ${SERIF}`;
  const pillW = ctx.measureText(pill).width + 28;
  const pillX = W - 300;
  rr(ctx, pillX, 12, pillW, 30, 6);
  ctx.fillStyle = PAPER;
  ctx.fill();
  text(ctx, pill, pillX + pillW / 2, 33, `700 16px ${SERIF}`, INK, 'center', 'middle');
  text(ctx, 'SCORE', W - 168, 36, `700 15px ${SERIF}`, RULE);
  text(ctx, num(state.score), W - 108, 37, `900 24px ${SERIF}`, CREAM);
}

// ---- letter tiles -------------------------------------------------------

function tileLayout(str, n, cx, tileW, gapW, spaceW) {
  // Widths: each gap is gapW, or spaceW when a space is set there.
  return { tileW, gapW, spaceW };
}

// Draw one row of letter tiles for `str` with `gaps` (boolean per gap).
// Returns {tiles:[{x,w}], spans:[{x0,x1,chunk}]} for marks + hotspots.
function drawTiles(ctx, state, str, gaps, x0, y, tileW, tileH, fontPx, opts = {}) {
  const gapW = opts.gapW ?? 12;
  const spaceW = opts.spaceW ?? 30;
  const cursorGap = opts.cursorGap ?? -1;
  const peekGaps = opts.peekGaps ?? [];
  const showCursor = opts.showCursor ?? false;
  const small = opts.small ?? false;

  let total = str.length * tileW;
  for (let i = 0; i < gaps.length; i++) total += gaps[i] ? spaceW : gapW;
  let x = x0 - total / 2;
  const tiles = [];
  for (let i = 0; i < str.length; i++) {
    const grad = ctx.createLinearGradient(0, y, 0, y + tileH);
    grad.addColorStop(0, TILE_TOP);
    grad.addColorStop(1, TILE_BOT);
    ctx.save();
    ctx.shadowColor = 'rgba(23,21,15,0.35)';
    ctx.shadowBlur = small ? 3 : 7;
    ctx.shadowOffsetY = small ? 2 : 4;
    rr(ctx, x, y, tileW, tileH, small ? 4 : 7);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(246,241,227,0.25)';
    ctx.lineWidth = 1;
    rr(ctx, x + 0.5, y + 0.5, tileW - 1, tileH - 1, small ? 4 : 7);
    ctx.stroke();
    // Top highlight: a soft curved sheen, not a flat bar.
    ctx.strokeStyle = 'rgba(246,241,227,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 4);
    ctx.quadraticCurveTo(x + tileW / 2, y + 1, x + tileW - 8, y + 4);
    ctx.stroke();
    text(ctx, str[i], x + tileW / 2, y + tileH / 2 + 1, `900 ${fontPx}px ${SERIF}`, CREAM, 'center', 'middle');
    tiles.push({ x, w: tileW });
    if (i < gaps.length) {
      const gw = gaps[i] ? spaceW : gapW;
      // Cursor: red bar in the gap (insertion point).
      if (showCursor && i === cursorGap) {
        ctx.fillStyle = RED;
        rr(ctx, x + tileW + gw / 2 - 3, y - 6, 6, tileH + 12, 3);
        ctx.fill();
      }
      // Peek ghost: dashed red ticks in the peeked gaps.
      if (peekGaps.includes(i)) {
        ctx.save();
        ctx.strokeStyle = RED;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(x + tileW + gw / 2, y - 4);
        ctx.lineTo(x + tileW + gw / 2, y + tileH + 4);
        ctx.stroke();
        ctx.restore();
      }
      x += tileW + gw;
    }
  }
  // Chunk spans for the word marks: one span per space-separated chunk.
  const spans = [];
  let start = 0;
  const closeSpan = (end) => {
    spans.push({ chunk: str.slice(start, end + 1), x0: tiles[start].x, x1: tiles[end].x + tiles[end].w });
    start = end + 1;
  };
  for (let i = 0; i < gaps.length; i++) if (gaps[i]) closeSpan(i);
  closeSpan(tiles.length - 1);
  return { tiles, spans, total };
}

// Green rule + "✓ WORD" under each real word; red "✗ NOT A WORD" under the rest.
function drawWordMarks(ctx, spans, y) {
  for (const s of spans) {
    const middle = (s.x0 + s.x1) / 2;
    const labelY = y + 22;
    if (!WORDS.has(s.chunk)) {
      text(ctx, '\u2717 NOT A WORD', middle, labelY, `700 12px ${SERIF}`, RED, 'center');
      continue;
    }
    ctx.strokeStyle = GREEN;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s.x0 + 4, y);
    ctx.lineTo(s.x1 - 4, y);
    ctx.stroke();
    text(ctx, '\u2713 WORD', middle, labelY, `700 14px ${SERIF}`, GREEN, 'center');
  }
}

// A rotated rubber stamp: double red rule, bold red capitals.
function drawStamp(ctx, x, y, label, angle = -6) {
  const stampFont = `900 22px ${SERIF}`;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((angle * Math.PI) / 180);
  ctx.font = stampFont;
  const halfW = (ctx.measureText(label).width + 28) / 2;
  const outer = { x: -halfW, y: -19, w: halfW * 2, h: 38, r: 6 };
  const inner = { x: -halfW + 4, y: -15, w: halfW * 2 - 8, h: 30, r: 4 };
  ctx.strokeStyle = RED;
  ctx.lineWidth = 3;
  rr(ctx, outer.x, outer.y, outer.w, outer.h, outer.r);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(179,39,30,0.5)';
  ctx.lineWidth = 1;
  rr(ctx, inner.x, inner.y, inner.w, inner.h, inner.r);
  ctx.stroke();
  text(ctx, label, 0, 7, stampFont, RED, 'center', 'middle');
  ctx.restore();
}

// A labelled button with an optional keyboard chip at its right end.
// 'light' is the red PRINT button (greyed when the ink is gone); every
// other kind is a cream panel button with an ink outline.
function drawButton(ctx, state, x, y, w, h, label, kind, kbd) {
  const isLight = kind === 'light';
  const outOfInk = isLight && state.power <= 0;
  const labelFont = isLight ? `900 20px ${SERIF}` : (kind === 'copy' ? `900 16px ${SERIF}` : `900 18px ${SERIF}`);
  const labelX = x + (isLight ? 18 : 16);
  if (isLight) {
    ctx.save();
    ctx.shadowColor = 'rgba(179,39,30,0.4)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    rr(ctx, x, y, w, h, 8);
    ctx.fillStyle = outOfInk ? '#9a938a' : RED;
    ctx.fill();
    ctx.restore();
  } else {
    rr(ctx, x, y, w, h, 8);
    ctx.fillStyle = PANEL;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  text(ctx, label, labelX, y + h / 2 + 1, labelFont, isLight ? CREAM : INK, 'left', 'middle');
  if (!kbd) return { x, y, w, h };
  ctx.font = `700 12px ${SERIF}`;
  const chipW = ctx.measureText(kbd).width + 12;
  const chipX = x + w - chipW - 10;
  rr(ctx, chipX, y + h / 2 - 10, chipW, 20, 4);
  ctx.fillStyle = isLight ? 'rgba(246,241,227,0.25)' : '#e9dfbe';
  ctx.fill();
  text(ctx, kbd, chipX + chipW / 2, y + h / 2 + 1, `700 12px ${SERIF}`, isLight ? CREAM : MUTED, 'center', 'middle');
  return { x, y, w, h };
}

const WOOD_DK = '#5d3d22';
const WOOD = '#7a5230';
const WOOD_LT = '#9a744a';
const SKIN_DK = '#c98f57';
const BEARD = '#8a7a68';

function woodGrad(ctx, x0, y0, x1, y1) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, WOOD_LT);
  g.addColorStop(0.5, WOOD);
  g.addColorStop(1, WOOD_DK);
  return g;
}

// Elias's head: flat cap, beard, moustache. Center (cx, cy), scale s.
function drawEliasHead(ctx, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  // Face.
  const hg = ctx.createLinearGradient(-20, -26, 20, 26);
  hg.addColorStop(0, '#eec193');
  hg.addColorStop(1, SKIN_DK);
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.moveTo(-21, -6);
  ctx.bezierCurveTo(-21, -20, -10, -27, 0, -27);
  ctx.bezierCurveTo(12, -27, 22, -19, 22, -4);
  ctx.bezierCurveTo(22, 10, 12, 24, 0, 26);
  ctx.bezierCurveTo(-12, 26, -22, 12, -21, -6);
  ctx.closePath();
  ctx.fill();
  // Beard: grey-brown jaw and chin.
  ctx.fillStyle = BEARD;
  ctx.beginPath();
  ctx.moveTo(-20, 6);
  ctx.bezierCurveTo(-18, 20, -8, 26, 0, 26);
  ctx.bezierCurveTo(10, 26, 20, 20, 20, 6);
  ctx.bezierCurveTo(16, 16, 8, 18, 0, 18);
  ctx.bezierCurveTo(-8, 18, -16, 16, -20, 6);
  ctx.closePath();
  ctx.fill();
  // Moustache.
  ctx.strokeStyle = BEARD;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-9, 10);
  ctx.quadraticCurveTo(0, 7, 9, 10);
  ctx.stroke();
  // Nose.
  ctx.strokeStyle = SKIN_DK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.quadraticCurveTo(4, 0, 0, 4);
  ctx.stroke();
  // Eyes.
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(-10, -8, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(10, -8, 2.2, 0, Math.PI * 2); ctx.fill();
  // Flat cap.
  ctx.fillStyle = '#2b251b';
  ctx.beginPath();
  ctx.moveTo(-25, -8);
  ctx.bezierCurveTo(-23, -24, -8, -30, 0, -30);
  ctx.bezierCurveTo(14, -30, 24, -22, 24, -10);
  ctx.bezierCurveTo(12, -18, -14, -18, -25, -8);
  ctx.closePath();
  ctx.fill();
  // Cap brim, pointing left.
  ctx.beginPath();
  ctx.moveTo(-23, -10);
  ctx.quadraticCurveTo(-35, -10, -38, -4);
  ctx.quadraticCurveTo(-30, -1, -21, -4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Elias as a bust (head + shoulders) for the title screen demo box.
function drawEliasBust(ctx, cx, topY) {
  text(ctx, 'ELIAS', cx, topY - 8, `900 11px ${SERIF}`, RED, 'center');
  const ag = ctx.createLinearGradient(cx - 48, topY + 62, cx + 48, topY + 100);
  ag.addColorStop(0, '#fbf7ea');
  ag.addColorStop(1, '#e7d9b4');
  ctx.fillStyle = ag;
  ctx.beginPath();
  ctx.moveTo(cx - 48, topY + 100);
  ctx.bezierCurveTo(cx - 46, topY + 70, cx - 24, topY + 62, cx, topY + 62);
  ctx.bezierCurveTo(cx + 24, topY + 62, cx + 46, topY + 70, cx + 48, topY + 100);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(23,21,15,0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  drawEliasHead(ctx, cx, topY + 30, 1.05);
}

// The wooden screw press. Hotspot 1: click it and the line PRINTs.
function drawPress(ctx) {
  ctx.fillStyle = 'rgba(23,21,15,0.14)';
  ctx.beginPath(); ctx.ellipse(144, 197, 104, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Base.
  ctx.fillStyle = woodGrad(ctx, 48, 176, 240, 196);
  rr(ctx, 48, 176, 192, 20, 4);
  ctx.fill();
  // Posts.
  ctx.fillStyle = woodGrad(ctx, 64, 84, 84, 180);
  rr(ctx, 64, 84, 20, 96, 5);
  ctx.fill();
  ctx.fillStyle = woodGrad(ctx, 204, 84, 224, 180);
  rr(ctx, 204, 84, 20, 96, 5);
  ctx.fill();
  // Crossbeam.
  ctx.fillStyle = woodGrad(ctx, 56, 66, 232, 88);
  rr(ctx, 56, 66, 176, 22, 6);
  ctx.fill();
  // Screw wheel: ring + spokes + red hub.
  ctx.save();
  ctx.translate(144, 100);
  const wg = ctx.createRadialGradient(-8, -10, 4, 0, 0, 32);
  wg.addColorStop(0, WOOD_LT);
  wg.addColorStop(1, WOOD_DK);
  ctx.fillStyle = wg;
  ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = WOOD_DK;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(93,61,34,0.7)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 29, Math.sin(a) * 29);
    ctx.stroke();
  }
  ctx.fillStyle = RED;
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Screw + platen.
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(139, 130, 11, 24);
  ctx.strokeStyle = 'rgba(246,241,227,0.4)';
  ctx.lineWidth = 1;
  [136, 142, 148].forEach((y) => {
    ctx.beginPath(); ctx.moveTo(139, y); ctx.lineTo(150, y); ctx.stroke();
  });
  ctx.fillStyle = woodGrad(ctx, 116, 152, 172, 166);
  rr(ctx, 116, 152, 56, 14, 3);
  ctx.fill();
  // Fresh sheet under the platen, red C already printed.
  ctx.fillStyle = '#fbf7ea';
  rr(ctx, 108, 166, 72, 12, 2);
  ctx.fill();
  text(ctx, 'C', 144, 176, `900 10px ${SERIF}`, RED, 'center');
}

// The type case, compartments full of loose type. Hotspot 3: CLEAR.
function drawTypeCase(ctx) {
  ctx.fillStyle = 'rgba(23,21,15,0.14)';
  ctx.beginPath(); ctx.ellipse(375, 197, 92, 5, 0, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createLinearGradient(288, 128, 462, 192);
  g.addColorStop(0, WOOD_LT);
  g.addColorStop(1, WOOD_DK);
  ctx.fillStyle = g;
  rr(ctx, 288, 128, 174, 64, 6);
  ctx.fill();
  ctx.strokeStyle = WOOD_DK;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Compartments: 6 columns x 2 rows.
  ctx.strokeStyle = 'rgba(23,21,15,0.55)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(288 + i * 29, 128); ctx.lineTo(288 + i * 29, 192); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(288, 160); ctx.lineTo(462, 160); ctx.stroke();
  // Loose type in a few cells.
  const letters = [[0, 0, 'A'], [2, 0, 'E'], [4, 0, 'M'], [1, 1, 'N'], [3, 1, 'R'], [5, 1, 'T']];
  letters.forEach(([c, r, ch]) => {
    text(ctx, ch, 288 + c * 29 + 14.5, 128 + r * 32 + 22, `900 13px ${SERIF}`, '#f6f1e3', 'center');
  });
  // Curved front lip highlight.
  ctx.strokeStyle = 'rgba(246,241,227,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(296, 186);
  ctx.quadraticCurveTo(375, 180, 454, 186);
  ctx.stroke();
}

// The ink pot with its brush. Hotspot 2: PEEK at the card.
function drawInkPot(ctx) {
  ctx.fillStyle = 'rgba(23,21,15,0.14)';
  ctx.beginPath(); ctx.ellipse(539, 197, 40, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Brush leaning on the pot.
  ctx.strokeStyle = '#3a2a18';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(566, 152);
  ctx.quadraticCurveTo(578, 134, 584, 116);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(584, 116);
  ctx.quadraticCurveTo(590, 106, 592, 112);
  ctx.quadraticCurveTo(588, 118, 584, 118);
  ctx.closePath();
  ctx.fill();
  // Pot: bezier body.
  const g = ctx.createLinearGradient(512, 148, 566, 192);
  g.addColorStop(0, '#4a3a28');
  g.addColorStop(1, '#241a10');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(514, 158);
  ctx.bezierCurveTo(510, 176, 516, 190, 528, 192);
  ctx.lineTo(550, 192);
  ctx.bezierCurveTo(562, 190, 568, 176, 564, 158);
  ctx.bezierCurveTo(556, 150, 522, 150, 514, 158);
  ctx.closePath();
  ctx.fill();
  // Ink surface with a sheen.
  ctx.fillStyle = '#0c0a08';
  ctx.beginPath(); ctx.ellipse(539, 157, 24, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(246,241,227,0.35)';
  ctx.beginPath(); ctx.ellipse(532, 155, 8, 2.5, 0, 0, Math.PI * 2); ctx.fill();
  // Red label band.
  ctx.fillStyle = RED;
  ctx.fillRect(520, 172, 38, 12);
  text(ctx, 'INK', 539, 181, `900 8px ${SERIF}`, CREAM, 'center');
}

// A stack of fresh sheets, top one already mastheaded. Decoration only.
function drawPaperStack(ctx) {
  ctx.fillStyle = 'rgba(23,21,15,0.14)';
  ctx.beginPath(); ctx.ellipse(654, 197, 46, 5, 0, 0, Math.PI * 2); ctx.fill();
  const sheets = [
    { x: 610, y: 170, w: 88, h: 22, c: '#efe4c2' },
    { x: 614, y: 156, w: 86, h: 20, c: '#f3ead0' },
    { x: 610, y: 142, w: 88, h: 20, c: '#f7efdb' },
    { x: 616, y: 124, w: 84, h: 24, c: '#fffdf4' },
  ];
  sheets.forEach((s) => {
    ctx.fillStyle = s.c;
    rr(ctx, s.x, s.y, s.w, s.h, 3);
    ctx.fill();
    ctx.strokeStyle = 'rgba(23,21,15,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
  });
  text(ctx, 'CLEAVE', 658, 139, `900 11px ${SERIF}`, RED, 'center');
  ctx.strokeStyle = 'rgba(23,21,15,0.35)';
  [143, 147].forEach((y) => {
    ctx.beginPath(); ctx.moveTo(622, y); ctx.lineTo(694, y); ctx.stroke();
  });
}

// The dialogue bubble: Elias speaks the twist himself.
function drawDialogue(ctx) {
  const bx = 716, by = 60, bw = 336, bh = 94;
  // Tail toward Elias (two outer edges only; the bubble stroke closes it).
  ctx.fillStyle = PANEL;
  ctx.beginPath();
  ctx.moveTo(1040, 92);
  ctx.lineTo(1084, 100);
  ctx.lineTo(1044, 122);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(1040, 92); ctx.lineTo(1084, 100); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1084, 100); ctx.lineTo(1044, 122); ctx.stroke();
  rr(ctx, bx, by, bw, bh, 12);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'ELIAS \u00B7 MASTER PRINTER', bx + 16, by + 22, `900 11px ${SERIF}`, RED);
  text(ctx, 'THE TYPE IS SET \u2014', bx + 16, by + 44, `900 16px ${SERIF}`, RED);
  text(ctx, 'ONLY THE SPACES MOVE.', bx + 16, by + 63, `900 16px ${SERIF}`, RED);
  text(ctx, 'Mind the ink \u2014 every print costs a drop.', bx + 16, by + 84, `italic 400 12px ${SERIF}`, MUTED);
}

// Elias, Master Printer, standing at his press and pointing at the work.
function drawPrinter(ctx) {
  // Bust, enlarged ~1.35x: the waist is anchored at the scene floor
  // (y 204) and the legs are cropped by the frame edge — the same bust
  // convention as the title screen. The cap stays inside the band.
  ctx.save();
  ctx.translate(1150, 204);
  ctx.scale(1.35, 1.35);
  ctx.translate(-1150, -166);
  // Pointing arm (viewer left): shoulder to the press.
  ctx.strokeStyle = '#2b251b';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(1112, 122);
  ctx.quadraticCurveTo(1092, 126, 1076, 134);
  ctx.stroke();
  ctx.fillStyle = '#e0aa72';
  ctx.beginPath(); ctx.arc(1072, 135, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e0aa72';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(1066, 134); ctx.lineTo(1056, 132); ctx.stroke();
  // Other arm down at his side (hand kept inside the band).
  ctx.strokeStyle = '#2b251b';
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(1194, 122);
  ctx.quadraticCurveTo(1206, 136, 1204, 150);
  ctx.stroke();
  ctx.fillStyle = '#e0aa72';
  ctx.beginPath(); ctx.arc(1204, 154, 8, 0, Math.PI * 2); ctx.fill();
  // Torso: shirt + apron, bezier sides.
  const ag = ctx.createLinearGradient(1100, 106, 1200, 168);
  ag.addColorStop(0, '#fbf7ea');
  ag.addColorStop(1, '#e7d9b4');
  ctx.fillStyle = ag;
  ctx.beginPath();
  ctx.moveTo(1104, 110);
  ctx.bezierCurveTo(1120, 104, 1180, 104, 1196, 110);
  ctx.bezierCurveTo(1202, 132, 1200, 150, 1196, 166);
  ctx.lineTo(1104, 166);
  ctx.bezierCurveTo(1100, 150, 1098, 132, 1104, 110);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(23,21,15,0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Apron straps + pocket.
  ctx.strokeStyle = '#8a7a68';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(1124, 110); ctx.lineTo(1120, 132); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1176, 110); ctx.lineTo(1180, 132); ctx.stroke();
  ctx.strokeStyle = 'rgba(23,21,15,0.35)';
  ctx.lineWidth = 1;
  rr(ctx, 1178, 140, 16, 14, 2);
  ctx.stroke();
  // Collar.
  ctx.fillStyle = '#fbf7ea';
  ctx.beginPath();
  ctx.moveTo(1140, 106);
  ctx.lineTo(1150, 116);
  ctx.lineTo(1160, 106);
  ctx.closePath();
  ctx.fill();
  drawEliasHead(ctx, 1154, 86, 1);
  ctx.restore();
}

// A tiny mouse-pointer cursor, drawn in vector so it renders identically
// everywhere. Tip at (x, y), body extends down-right from the tip.
function drawCursor(ctx, x, y) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + 11);
  ctx.lineTo(x + 3.2, y + 8.2);
  ctx.lineTo(x + 5, y + 12.3);
  ctx.lineTo(x + 7.3, y + 11.4);
  ctx.lineTo(x + 5.5, y + 7.8);
  ctx.lineTo(x + 8.7, y + 7.8);
  ctx.closePath();
  ctx.fillStyle = '#fffdf4';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

// The print-shop scene strip across the top of the play screen.
function drawScene(ctx, state) {
  // Wall + floor.
  ctx.fillStyle = '#e9ddbd';
  ctx.fillRect(0, 54, W, 122);
  const fl = ctx.createLinearGradient(0, 176, 0, 204);
  fl.addColorStop(0, '#d3bd8d');
  fl.addColorStop(1, '#b3945f');
  ctx.fillStyle = fl;
  ctx.fillRect(0, 176, W, 28);
  ctx.strokeStyle = 'rgba(93,61,34,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, 176.5); ctx.lineTo(W, 176.5); ctx.stroke();
  // Floor plank seams.
  ctx.strokeStyle = 'rgba(93,61,34,0.18)';
  for (let x = 90; x < W; x += 130) {
    ctx.beginPath(); ctx.moveTo(x, 178); ctx.lineTo(x + 14, 204); ctx.stroke();
  }
  // Soft light wash from the left.
  const wash = ctx.createLinearGradient(0, 54, 420, 54);
  wash.addColorStop(0, 'rgba(255,250,230,0.55)');
  wash.addColorStop(1, 'rgba(255,250,230,0)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 54, 420, 122);

  drawPress(ctx);
  drawTypeCase(ctx);
  drawInkPot(ctx);
  drawPaperStack(ctx);
  drawDialogue(ctx);
  drawPrinter(ctx);
  // Hotspot nameplates on the floor band — built to read as buttons:
  // solid fill, a 2px red border and a soft drop shadow. The press pill
  // also carries a tiny click cursor inside it.
  [['THE PRESS \u00B7 PRINT', 144], ['TYPE CASE \u00B7 CLEAR', 375], ['INK POT \u00B7 PEEK', 539]].forEach(([label, cx], i) => {
    ctx.font = `900 11px ${SERIF}`;
    const tw = ctx.measureText(label).width;
    const glyph = i === 0 ? 20 : 0; // room for the click cursor on the press pill
    const w = tw + 16 + glyph;
    const px = cx - w / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(23,21,15,0.35)';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 2;
    rr(ctx, px, 190, w, 17, 8);
    ctx.fillStyle = '#fdf9ec';
    ctx.fill();
    ctx.restore();
    rr(ctx, px, 190, w, 17, 8);
    ctx.strokeStyle = RED;
    ctx.lineWidth = 2;
    ctx.stroke();
    if (i === 0) {
      drawCursor(ctx, px + 7, 192);
      text(ctx, label, cx + 10, 202, `900 11px ${SERIF}`, RED, 'center');
    } else {
      text(ctx, label, cx, 202, `900 11px ${SERIF}`, RED, 'center');
    }
  });
  // Scene hotspots — real actions, the same as the buttons below.
  state.hotspots.push({ x: 36, y: 64, w: 216, h: 132, action: 'light', label: 'the press — PRINT (Enter)' });
  state.hotspots.push({ x: 282, y: 116, w: 186, h: 80, action: 'clear', label: 'type case — CLEAR' });
  state.hotspots.push({ x: 500, y: 136, w: 78, h: 60, action: 'peek', label: 'ink pot — PEEK (H)' });
}

// Composing stick holding the word CLEAVE in loose type (inventory).
function drawStick(ctx, x, y) {
  const g = ctx.createLinearGradient(x, y, x, y + 24);
  g.addColorStop(0, '#4a4034');
  g.addColorStop(1, '#17150f');
  ctx.fillStyle = g;
  rr(ctx, x, y, 236, 24, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(246,241,227,0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();
  'CLEAVE'.split('').forEach((ch, i) => {
    const tx = x + 10 + i * 30;
    ctx.fillStyle = '#f6f1e3';
    rr(ctx, tx, y + 3, 26, 18, 2);
    ctx.fill();
    text(ctx, ch, tx + 13, y + 17, `900 13px ${SERIF}`, INK, 'center');
  });
}

// Ink bottle for the tray; its fill shows the ink left on this line.
function drawTrayBottle(ctx, x, y, power) {
  const g = ctx.createLinearGradient(x, y, x + 44, y + 32);
  g.addColorStop(0, '#4a3a28');
  g.addColorStop(1, '#241a10');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x + 4, y + 8);
  ctx.bezierCurveTo(x, y + 20, x + 4, y + 30, x + 12, y + 32);
  ctx.lineTo(x + 32, y + 32);
  ctx.bezierCurveTo(x + 40, y + 30, x + 44, y + 20, x + 40, y + 8);
  ctx.bezierCurveTo(x + 34, y + 2, x + 10, y + 2, x + 4, y + 8);
  ctx.closePath();
  ctx.fill();
  // Ink level inside the bottle.
  const level = 6 + (power / POWER_MAX) * 20;
  ctx.fillStyle = '#0c0a08';
  ctx.beginPath();
  ctx.ellipse(x + 22, y + 32 - level / 2 + 2, 15, level / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = RED;
  ctx.fillRect(x + 10, y + 16, 24, 9);
  text(ctx, 'INK', x + 22, y + 23, `900 7px ${SERIF}`, CREAM, 'center');
}

// ---- PLAY ---------------------------------------------------------------

function drawPlay(ctx, state) {
  drawPaper(ctx);
  drawHeader(ctx, state);
  state.hotspots = [];
  drawScene(ctx, state);

  const line = currentLine(state);
  const act = actOf(state.lineIndex);
  const value = lineValue(state.lineIndex);

  // Board panel.
  const bx = 24, by = 220, bw = 812, bh = 170;
  rr(ctx, bx, by, bw, bh, 10);
  ctx.fillStyle = PAPER_DK;
  ctx.fill();
  ctx.strokeStyle = RULE;
  ctx.lineWidth = 1;
  ctx.stroke();
  // Bezier flourishes along the panel's top edge.
  ctx.strokeStyle = 'rgba(179,39,30,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bx + 18, by + 14);
  ctx.bezierCurveTo(bx + 120, by + 4, bx + 220, by + 22, bx + 330, by + 10);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx + bw - 18, by + 14);
  ctx.bezierCurveTo(bx + bw - 120, by + 4, bx + bw - 220, by + 22, bx + bw - 330, by + 10);
  ctx.stroke();

  // Tiles — big, ~100px tall, so they dominate the frame.
  const n = line.str.length;
  const tileW = n <= 7 ? 76 : n === 8 ? 72 : n === 9 ? 70 : 68;
  const tileH = 100;
  const tileY = by + 24;
  const boardCx = bx + bw / 2;
  const peekGaps = state.peekReveal ? state.peekReveal.gaps : [];
  const laid = drawTiles(ctx, state, line.str, state.gaps, boardCx, tileY, tileW, tileH, 62, {
    cursorGap: state.cursorGap, peekGaps, showCursor: !line.cleared,
  });
  drawWordMarks(ctx, laid.spans, tileY + tileH + 12);

  // Gap hotspots (click a gap to put a space in or take it out).
  for (let i = 0; i < line.str.length - 1; i++) {
    const t = laid.tiles[i];
    const gw = state.gaps[i] ? 30 : 12;
    state.hotspots.push({
      x: t.x + t.w - 2, y: tileY - 6, w: gw + 4, h: tileH + 12,
      action: 'gap', arg: i, label: 'gap ' + (i + 1),
    });
  }

  // Proof panel. The LINE CLEARED stamp lives here now (right end) so it
  // never covers the word marks; the SET/MISPRINT stamp takes its place.
  const px = 24, py = 406, pw = 812, ph = 64;
  rr(ctx, px, py, pw, ph, 10);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = RULE;
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, 'PROOF \u00B7 prints as', px + 20, py + 22, `700 13px ${SERIF}`, MUTED);
  const proofText = chunksOf(state).join(' ');
  text(ctx, proofText, px + 20, py + 54, `900 30px ${SERIF}`, INK);
  if (state.clearedBanner) {
    drawStamp(ctx, px + pw - 150, py + ph / 2 + 4, `${state.clearedBanner.text} +${state.clearedBanner.pts}`, -2);
  } else if (state.stamp) {
    drawStamp(ctx, px + pw - 130, py + ph / 2 + 4, state.stamp.text);
  }

  // Buttons + ink.
  const btnY = 486;
  const b1 = drawButton(ctx, state, 24, btnY, 180, 48, 'PRINT', 'light', 'Enter');
  state.hotspots.push({ ...b1, action: 'light', label: 'light' });
  const b2 = drawButton(ctx, state, 216, btnY, 130, 48, 'PEEK', 'peek', 'H');
  state.hotspots.push({ ...b2, action: 'peek', label: 'peek' });
  const b3 = drawButton(ctx, state, 358, btnY, 140, 48, 'CLEAR', 'clear', '\u232B');
  state.hotspots.push({ ...b3, action: 'clear', label: 'clear' });
  // Ink dots.
  const inkX = 560;
  text(ctx, 'INK', inkX, btnY + 29, `900 16px ${SERIF}`, INK);
  for (let i = 0; i < POWER_MAX; i++) {
    const cx = inkX + 52 + i * 30;
    const cy = btnY + 24;
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    if (i < state.power) { ctx.fillStyle = INK; ctx.fill(); }
    else { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); }
  }
  text(ctx, `${state.power} left`, inkX + 52 + POWER_MAX * 30 + 8, btnY + 29, `700 16px ${SERIF}`, MUTED);

  // Hint line.
  text(ctx, 'Click a gap to move a space \u00B7 Enter prints \u00B7 H peeks \u00B7 the press, ink pot & type case work too',
    24, 548, `400 14px ${SERIF}`, MUTED);
  state.hotspots.push({ x: 700, y: 536, w: 116, h: 22, action: 'rules', label: '? rules' });
  text(ctx, '? rules', 700, 548, `700 14px ${SERIF}`, RED);


  // Tonight chips.
  text(ctx, 'TONIGHT \u00B7 NINE LINES IN THREE ACTS', 24, 570, `900 14px ${SERIF}`, INK);
  const chipW = 83, chipGap = 7.5, chipY = 578, chipH = 54;
  for (let i = 0; i < 9; i++) {
    const cx0 = 24 + i * (chipW + chipGap);
    const l = state.lines[i];
    const isCurrent = i === state.lineIndex;
    rr(ctx, cx0, chipY, chipW, chipH, 6);
    if (l.cleared) { ctx.fillStyle = '#e3ecd9'; ctx.fill(); ctx.strokeStyle = GREEN; }
    else if (isCurrent) { ctx.fillStyle = PANEL; ctx.fill(); ctx.strokeStyle = RED; }
    else { ctx.fillStyle = PANEL; ctx.fill(); ctx.strokeStyle = RULE; }
    ctx.lineWidth = isCurrent || l.cleared ? 2 : 1;
    ctx.stroke();
    const roman = ['I', 'II', 'III'][Math.floor(i / 3)];
    text(ctx, `${roman} \u00B7 ${i + 1}`, cx0 + chipW / 2, chipY + 16, `700 12px ${SERIF}`, MUTED, 'center');
    if (l.cleared) {
      text(ctx, `\u2713 ${l.set.filter(Boolean).length}/${l.readings.length}`, cx0 + chipW / 2, chipY + 33, `700 14px ${SERIF}`, GREEN, 'center');
      text(ctx, `+${l.score}`, cx0 + chipW / 2, chipY + 49, `700 13px ${SERIF}`, GREEN, 'center');
    } else if (isCurrent) {
      text(ctx, 'ON THE RAIL', cx0 + chipW / 2, chipY + 33, `900 11px ${SERIF}`, RED, 'center');
      text(ctx, `${l.readings.length} readings`, cx0 + chipW / 2, chipY + 49, `400 11px ${SERIF}`, MUTED, 'center');
    } else {
      text(ctx, `${l.str.length} letters`, cx0 + chipW / 2, chipY + 33, `400 12px ${SERIF}`, MUTED, 'center');
      text(ctx, `${l.readings.length} readings`, cx0 + chipW / 2, chipY + 49, `400 11px ${SERIF}`, MUTED, 'center');
    }
  }
  const footer = `CLEAVE \u00B7 a word game of moving spaces \u00B7 NIGHT No. ${state.nightNo} \u00B7 replay with ?seed=${state.seed}` + (state.muted ? ' \u00B7 MUTED' : '');
  text(ctx, footer, 24, 646, `400 13px ${SERIF}`, MUTED);

  // Printer's tray — the inventory strip (two usable objects).
  const ix = 24, iy = 660, iw = 812, ih = 76;
  const tg = ctx.createLinearGradient(0, iy, 0, iy + ih);
  tg.addColorStop(0, '#8a6238');
  tg.addColorStop(1, '#5d3d22');
  rr(ctx, ix, iy, iw, ih, 10);
  ctx.fillStyle = tg;
  ctx.fill();
  ctx.strokeStyle = WOOD_DK;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, "PRINTER'S TRAY", ix + 16, iy + 20, `900 12px ${SERIF}`, '#f6f1e3');
  drawStick(ctx, 44, iy + 26);
  text(ctx, 'COMPOSING STICK \u00B7 CLEAR', 44, iy + 70, `900 11px ${SERIF}`, '#f6f1e3');
  state.hotspots.push({ x: 44, y: iy + 22, w: 236, h: 34, action: 'clear', label: 'composing stick — clear the spaces' });
  drawTrayBottle(ctx, 330, iy + 20, state.power);
  text(ctx, `INK BOTTLE \u00B7 PEEK \u00B7 ${state.power}/5 LEFT`, 330, iy + 70, `900 11px ${SERIF}`, '#f6f1e3');
  state.hotspots.push({ x: 330, y: iy + 16, w: 120, h: 40, action: 'peek', label: 'ink bottle — peek at the card (1 ink)' });
  text(ctx, 'Click an object to use it \u2014', 560, iy + 36, `italic 400 13px ${SERIF}`, '#f6f1e3');
  text(ctx, 'the stick clears \u00B7 the bottle peeks.', 560, iy + 56, `italic 400 13px ${SERIF}`, '#f6f1e3');

  // Right column: THE CARD.
  const rx = 860, rw = 396;
  const cy0 = 220, ch = 212;
  rr(ctx, rx, cy0, rw, ch, 10);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = RULE;
  ctx.lineWidth = 1;
  ctx.stroke();
  const setCount = line.set.filter(Boolean).length;
  text(ctx, 'THE CARD', rx + 18, cy0 + 28, `900 16px ${SERIF}`, INK);
  text(ctx, `${setCount} / ${line.readings.length} set \u00B7 ${value} each`, rx + rw - 18, cy0 + 28, `700 14px ${SERIF}`, RED, 'right');
  line.readings.forEach((r, i) => {
    const ry = cy0 + 46 + i * 58;
    ctx.beginPath();
    ctx.arc(rx + 34, ry + 12, 13, 0, Math.PI * 2);
    ctx.fillStyle = line.set[i] ? RED : INK;
    ctx.fill();
    text(ctx, String(i + 1), rx + 34, ry + 17, `900 14px ${SERIF}`, CREAM, 'center');
    text(ctx, `\u201C${r.clue}\u201D`, rx + 56, ry + 8, `italic 400 17px ${SERIF}`, INK);
    if (line.set[i]) {
      text(ctx, `${r.chunks.length} WORD${r.chunks.length > 1 ? 'S' : ''}   ${r.chunks.join(' ')}`,
        rx + 56, ry + 32, `700 13px ${SERIF}`, MUTED);
      drawStamp(ctx, rx + rw - 52, ry + 16, 'SET', -8);
    } else if (state.peekReveal && state.peekReveal.readingIdx === i) {
      text(ctx, `${r.chunks.length} WORD${r.chunks.length > 1 ? 'S' : ''}   ${r.chunks.join(' ')}`,
        rx + 56, ry + 32, `700 13px ${SERIF}`, RED);
    } else {
      text(ctx, `${r.chunks.length} WORD${r.chunks.length > 1 ? 'S' : ''}   \u00B7 \u00B7 \u00B7`,
        rx + 56, ry + 32, `700 13px ${SERIF}`, MUTED);
    }
    if (i < line.readings.length - 1) {
      ctx.strokeStyle = RULE;
      ctx.beginPath(); ctx.moveTo(rx + 18, ry + 46); ctx.lineTo(rx + rw - 18, ry + 46); ctx.stroke();
    }
  });

  // PRESS LOG.
  const ly = 446, lh = 120;
  rr(ctx, rx, ly, rw, lh, 10);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = RULE;
  ctx.stroke();
  text(ctx, 'PRESS LOG', rx + 18, ly + 28, `900 16px ${SERIF}`, INK);
  if (state.log.length === 0) {
    text(ctx, 'Nothing pressed yet tonight.', rx + 18, ly + 60, `italic 400 14px ${SERIF}`, MUTED);
  } else {
    state.log.slice(0, 3).forEach((e, i) => {
      const ey = ly + 52 + i * 30;
      const col = e.kind === 'set' || e.kind === 'stray' ? GREEN : e.kind === 'short' ? RED : MUTED;
      text(ctx, e.text, rx + 18, ey, `400 14px ${SERIF}`, INK);
      text(ctx, e.pts, rx + rw - 18, ey, `700 14px ${SERIF}`, col, 'right');
      if (i < 2) {
        ctx.strokeStyle = RULE;
        ctx.beginPath(); ctx.moveTo(rx + 18, ey + 8); ctx.lineTo(rx + rw - 18, ey + 8); ctx.stroke();
      }
    });
  }

  // EARLIER TONIGHT.
  const ey0 = 580, eh = 122;
  rr(ctx, rx, ey0, rw, eh, 10);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = RULE;
  ctx.stroke();
  text(ctx, 'EARLIER TONIGHT', rx + 18, ey0 + 28, `900 16px ${SERIF}`, INK);
  const done = state.lines.map((l, i) => ({ l, i })).filter((o) => o.l.cleared).reverse();
  if (done.length === 0) {
    text(ctx, 'No line cleared yet.', rx + 18, ey0 + 60, `italic 400 14px ${SERIF}`, MUTED);
  } else {
    done.slice(0, 4).forEach((o, k) => {
      const yy = ey0 + 52 + k * 22;
      text(ctx, `${romanAct(o.i)}-${o.i % 3 + 1}`, rx + 18, yy, `700 13px ${SERIF}`, MUTED);
      text(ctx, o.l.str, rx + 62, yy, `900 15px ${SERIF}`, INK);
      const sw = ctx.measureText(o.l.str).width;
      text(ctx, o.l.readings[1].chunks.join(' '), rx + 62 + sw + 12, yy, `400 13px ${SERIF}`, MUTED);
      text(ctx, `+${o.l.score}`, rx + rw - 18, yy, `700 14px ${SERIF}`, GREEN, 'right');
    });
  }

  if (state.showRules) drawRulesOverlay(ctx, state);
}

function drawRulesOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(23,21,15,0.45)';
  ctx.fillRect(0, 0, W, H);
  const x = 340, y = 90, w = 600, h = 560;
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'HOW TO PLAY', x + 28, y + 44, `900 24px ${SERIF}`, INK);
  const steps = [
    '1. Each line arrives solid, its letters set in place for good.',
    '2. Work the gaps: click between two letters to slip a space in,',
    '    click again to pull it back out.',
    '3. Watch the marks: each chunk is flagged \u2713 word or not a word.',
    '4. PRINT once the line spells an answer on the card. One print',
    '    costs one drop of ink.',
    '5. Finish the card before the ink runs dry. Three acts, nine lines.',
  ];
  steps.forEach((s, i) => text(ctx, s, x + 28, y + 84 + i * 24, `400 15px ${SERIF}`, INK));
  text(ctx, 'CONTROLS', x + 28, y + 268, `900 15px ${SERIF}`, RED);
  text(ctx, 'click a gap \u00B7 \u2190 \u2192 move \u00B7 Space space in / out \u00B7 Enter print', x + 28, y + 294, `400 15px ${SERIF}`, INK);
  text(ctx, 'H peek \u00B7 \u232B clear \u00B7 ? rules \u00B7 M mute \u00B7 or click the press, ink pot & type case', x + 28, y + 318, `400 15px ${SERIF}`, INK);
  text(ctx, 'SCORING', x + 28, y + 356, `900 15px ${SERIF}`, RED);
  const rows = [
    ['A reading set on the card', '+100 / 150 / 200 by act'],
    ['A stray reading, off the card', '+25'],
    ['Ink left in the pot', '+40'],
    ['A clean night: card cleared, no misprint', '+50'],
    ['Misprint: a chunk that is no word', '\u22121 ink'],
  ];
  rows.forEach((r, i) => {
    text(ctx, r[0], x + 28, y + 384 + i * 26, `400 15px ${SERIF}`, INK);
    text(ctx, r[1], x + w - 28, y + 384 + i * 26, `700 15px ${SERIF}`, INK, 'right');
  });
  text(ctx, 'Press ? or Esc to close', x + w / 2, y + h - 24, `italic 400 14px ${SERIF}`, MUTED, 'center');
  state.hotspots.push({ x, y, w, h, action: 'close-rules', label: 'close rules' });
}

// ---- TITLE --------------------------------------------------------------

function drawTitle(ctx, state) {
  drawPaper(ctx);
  state.hotspots = [];
  const cs = state.caseStats;
  const filedCount = cs.filed.size;

  // Left column.
  text(ctx, 'A WORD GAME OF MOVING SPACES', 28, 66, `900 19px ${SERIF}`, RED);
  text(ctx, 'CLEAVE', 24, 196, `900 118px ${SERIF}`, INK);
  text(ctx, '...it splits apart \u2014 and holds together.', 28, 236, `italic 900 36px ${SERIF}`, RED);
  text(ctx, 'The type is set and never moves. Only the spaces do. Every line', 28, 276, `400 20px ${SERIF}`, INK);
  text(ctx, 'hides more than one meaning.', 28, 302, `400 20px ${SERIF}`, INK);

  // Demo box: ONE LINE, THREE READINGS (NOWHERE).
  const dx = 28, dy = 322, dw = 620, dh = 206;
  rr(ctx, dx, dy, dw, dh, 10);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'ONE LINE, THREE READINGS', dx + 18, dy + 28, `900 14px ${SERIF}`, MUTED);
  const demo = [
    { gaps: [], quote: '\u201CNo place at all\u201D' },
    { gaps: [2], quote: '\u201CRight here, right now\u201D' },
    { gaps: [1], quote: '\u201CNot in any place\u201D' },
  ];
  demo.forEach((row, i) => {
    const ry = dy + 52 + i * 52;
    const gaps = new Array(6).fill(false);
    row.gaps.forEach((g) => { gaps[g] = true; });
    // Mini tiles, left-aligned inside the box.
    let total = 7 * 30 + row.gaps.length * 12 + (6 - row.gaps.length) * 5;
    let x = dx + 18;
    for (let j = 0; j < 7; j++) {
      const grad = ctx.createLinearGradient(0, ry, 0, ry + 34);
      grad.addColorStop(0, TILE_TOP);
      grad.addColorStop(1, TILE_BOT);
      rr(ctx, x, ry, 30, 34, 4);
      ctx.fillStyle = grad;
      ctx.fill();
      text(ctx, 'NOWHERE'[j], x + 15, ry + 24, `900 19px ${SERIF}`, CREAM, 'center');
      x += 30 + (gaps[j] ? 12 : 5);
      if (j === 2 && row.gaps.includes(2) || j === 1 && row.gaps.includes(1)) {
        // red cursor tick in the spaced gap
        ctx.fillStyle = RED;
        ctx.fillRect(x - 12 + 3, ry - 2, 3, 38);
      }
    }
    text(ctx, row.quote, dx + 18 + total + 22, ry + 24, `italic 400 17px ${SERIF}`, INK);
  });

  // Elias peeks in from the corner of the demo box — the Master Printer
  // himself, checking the night's first line.
  drawEliasBust(ctx, 594, 428);

  // START + night.
  const sy = 548;
  const sb = drawButton(ctx, state, 28, sy, 330, 58, "START TONIGHT'S RUN", 'light', 'Enter');
  state.hotspots.push({ ...sb, action: 'start', label: 'start' });
  text(ctx, `NIGHT No. ${state.nightNo}`, 380, sy + 24, `900 18px ${SERIF}`, INK);
  text(ctx, `replay it any time with ?seed=${state.seed}`, 380, sy + 48, `400 14px ${SERIF}`, MUTED);
  text(ctx, 'in the address', 380, sy + 68, `400 14px ${SERIF}`, MUTED);

  // Type case.
  const tx0 = 28, ty0 = 630, tw = 620, th = 96;
  ctx.save();
  ctx.setLineDash([6, 5]);
  rr(ctx, tx0, ty0, tw, th, 8);
  ctx.strokeStyle = '#a08c5a';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
  text(ctx, 'YOUR TYPE CASE', tx0 + 16, ty0 + 26, `900 13px ${SERIF}`, '#a08c5a');
  const bestRank = (() => {
    const s = cs.best;
    if (s >= 3800) return 'Master Printer';
    if (s >= 3000) return 'Senior Printer';
    if (s >= 2200) return 'Journeyman Printer';
    if (s >= 1400) return 'Apprentice Printer';
    return 'Novice Printer';
  })();
  text(ctx, `${filedCount} of ${READINGS_TOTAL} readings filed`, tx0 + 16, ty0 + 56, `900 20px ${SERIF}`, INK);
  const fw = ctx.measureText(`${filedCount} of ${READINGS_TOTAL} readings filed`).width;
  text(ctx, `${cs.nights} nights   best ${num(cs.best)} \u00B7 ${bestRank}`, tx0 + 16 + fw + 22, ty0 + 56, `400 16px ${SERIF}`, MUTED);
  const examples = [...cs.filed].slice(0, 4).join('  \u00B7  ');
  text(ctx, `\u00B7 ${examples}`, tx0 + 16, ty0 + 82, `400 14px ${SERIF}`, MUTED);

  // Right column: HOW TO PLAY.
  const hx = 692, hy = 40, hw = 564, hh = 720;
  rr(ctx, hx, hy, hw, hh, 12);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'HOW TO PLAY', hx + 26, hy + 46, `900 26px ${SERIF}`, INK);
  const steps = [
    ['1.', 'Each line arrives solid, its letters set in place for good.'],
    ['2.', 'Work the gaps: click between two letters to slip a space in,'],
    ['', 'click again to pull it back out.'],
    ['3.', 'Watch the marks: each chunk is flagged \u2713 word or not a word'],
    ['', 'as you go.'],
    ['4.', 'PRINT once the line spells an answer on the card. One print'],
    ['', 'costs one drop of ink.'],
    ['5.', 'Finish the card before the ink runs dry. Three acts, nine'],
    ['', 'lines a night.'],
  ];
  steps.forEach((s, i) => {
    text(ctx, s[0], hx + 26, hy + 84 + i * 26, `900 16px ${SERIF}`, RED);
    text(ctx, s[1], hx + 52, hy + 84 + i * 26, `400 16px ${SERIF}`, INK);
  });
  const cy = hy + 84 + steps.length * 26 + 18;
  text(ctx, 'CONTROLS', hx + 26, cy, `900 16px ${SERIF}`, RED);
  const controls = [
    ['click a gap', '\u2190 \u2192 move', 'Space space in / out'],
    ['Enter print', 'H peek', '\u232B clear', '? rules', 'M mute'],
  ];
  controls.forEach((row, i) => {
    let x = hx + 26;
    row.forEach((c) => {
      ctx.font = `700 13px ${SERIF}`;
      const w = ctx.measureText(c).width + 16;
      rr(ctx, x, cy + 12 + i * 30, w, 22, 4);
      ctx.fillStyle = '#e9dfbe';
      ctx.fill();
      text(ctx, c, x + 8, cy + 28 + i * 30, `700 13px ${SERIF}`, INK);
      x += w + 8;
    });
  });
  const sy2 = cy + 12 + controls.length * 30 + 22;
  text(ctx, 'SCORING', hx + 26, sy2, `900 16px ${SERIF}`, RED);
  const rows = [
    ['A reading set on the card', '+100 / 150 / 200 by act'],
    ['A stray reading, off the card', '+25'],
    ['Ink left in the pot', '+40'],
    ['A clean night: card cleared, no misprint', '+50'],
    ['Misprint: a chunk that is no word', '\u22121 ink'],
  ];
  rows.forEach((r, i) => {
    const yy = sy2 + 30 + i * 30;
    text(ctx, r[0], hx + 26, yy, `400 16px ${SERIF}`, INK);
    text(ctx, r[1], hx + hw - 26, yy, `700 16px ${SERIF}`, INK, 'right');
    if (i < rows.length - 1) {
      ctx.strokeStyle = RULE;
      ctx.beginPath(); ctx.moveTo(hx + 26, yy + 10); ctx.lineTo(hx + hw - 26, yy + 10); ctx.stroke();
    }
  });
  const fy = sy2 + 30 + rows.length * 30 + 14;
  text(ctx, 'Nine lines. Three acts. One night.', hx + 26, fy, `italic 400 16px ${SERIF}`, MUTED);
  text(ctx, `Best possible night: ${num(MAX_SCORE)}.`, hx + 26, fy + 26, `italic 400 16px ${SERIF}`, MUTED);
}

// ---- RESULTS ------------------------------------------------------------

function drawResults(ctx, state) {
  drawPaper(ctx);
  state.hotspots = [];
  const cleared = linesCleared(state);
  const saved = powerSaved(state);
  const fresh = newInCase(state);

  text(ctx, "THE NIGHT'S PRINT RUN", 28, 62, `900 19px ${SERIF}`, RED);
  text(ctx, `NIGHT No. ${state.nightNo}`, 28, 90, `400 16px ${SERIF}`, MUTED);
  text(ctx, num(state.score), 24, 216, `900 116px ${SERIF}`, INK);
  text(ctx, rank(state), 28, 262, `italic 900 40px ${SERIF}`, RED);
  text(ctx, `of ${num(state.maxScore)} possible`, 28, 292, `400 18px ${SERIF}`, MUTED);
  if (state.gameOver === 'out-of-ink') {
    text(ctx, 'The ink ran dry \u2014 the night ends here.', 28, 320, `italic 400 16px ${SERIF}`, RED);
  }

  // Six stat boxes.
  const stats = [
    [`${state.readingsSet} / ${state.readingsTotal}`, 'READINGS SET'],
    [`${cleared} / 9`, 'LINES CLEARED'],
    [`${state.strays.length}`, 'STRAYS FOUND'],
    [`${state.shorts}`, 'MISPRINTS'],
    [`${saved}`, 'INK SAVED'],
    [`+${fresh}`, 'NEW IN YOUR CASE'],
  ];
  const bx0 = 28, by0 = 340, bw2 = 186, bh2 = 78, bgap = 12;
  stats.forEach((s, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = bx0 + col * (bw2 + bgap);
    const y = by0 + row * (bh2 + bgap);
    rr(ctx, x, y, bw2, bh2, 8);
    ctx.fillStyle = PANEL;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, s[0], x + 16, y + 36, `900 26px ${SERIF}`, INK);
    text(ctx, s[1], x + 16, y + 60, `700 12px ${SERIF}`, MUTED);
  });

  // Strays box.
  const sx = 28, sy = 528, sw = 582, sh = 74;
  ctx.save();
  ctx.setLineDash([6, 5]);
  rr(ctx, sx, sy, sw, sh, 8);
  ctx.strokeStyle = '#a08c5a';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
  text(ctx, 'STRAYS: READINGS NOBODY ASKED FOR', sx + 16, sy + 26, `900 13px ${SERIF}`, '#a08c5a');
  text(ctx, state.strays.length ? state.strays.map((s) => s.text).join('  \u00B7  ') : '\u2014 none tonight \u2014',
    sx + 16, sy + 54, `900 17px ${SERIF}`, INK);

  // Copy result.
  const cx0 = 28, cy0 = 622, cw = 440, ch = 44;
  rr(ctx, cx0, cy0, cw, ch, 6);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = RULE;
  ctx.stroke();
  text(ctx, copyResultText(state), cx0 + 12, cy0 + 27, `400 13px ${SERIF}`, INK);
  const cb = drawButton(ctx, state, 470, cy0, 140, 44, 'COPY RESULT', 'copy', null);
  state.hotspots.push({ ...cb, action: 'copy', label: 'copy result' });
  if (state.copyNote) text(ctx, state.copyNote, 470, cy0 + 64, `700 13px ${SERIF}`, GREEN);

  // New night / title.
  const ny = 690;
  const nb = drawButton(ctx, state, 28, ny, 190, 52, 'NEW NIGHT', 'light', 'Enter');
  state.hotspots.push({ ...nb, action: 'new-night', label: 'new night' });
  const tb = drawButton(ctx, state, 230, ny, 130, 52, 'TITLE', 'peek', 'T');
  state.hotspots.push({ ...tb, action: 'title', label: 'title' });

  // Elias signs off the night.
  const signoff = state.gameOver === 'out-of-ink'
    ? 'ELIAS: The ink ran dry \u2014 tomorrow we print again.'
    : 'ELIAS: A clean night\u2019s work \u2014 every space in its place.';
  text(ctx, signoff, 28, 772, `italic 400 15px ${SERIF}`, MUTED);

  // Right: EVERY LINE OF THE NIGHT.
  const rx = 656, ry = 40, rw = 600, rh = 720;
  rr(ctx, rx, ry, rw, rh, 12);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'EVERY LINE OF THE NIGHT', rx + 24, ry + 40, `900 20px ${SERIF}`, INK);
  let y = ry + 66;
  const clueX = rx + 290; // fixed clue column: splits vary in width
  state.lines.forEach((l, i) => {
    const value = POINTS_BY_ACT[Math.floor(i / 3)];
    const got = l.set.filter(Boolean).length;
    // First row: roman + whole string + clue of reading 1.
    text(ctx, romanAct(i), rx + 24, y + 6, `900 15px ${SERIF}`, MUTED);
    text(ctx, l.str, rx + 56, y + 6, `900 17px ${SERIF}`, INK);
    text(ctx, l.readings[0].clue, clueX, y + 6, `italic 400 14px ${SERIF}`, MUTED);
    text(ctx, `${got}/${l.readings.length}`, rx + rw - 90, y + 6, `700 15px ${SERIF}`, INK, 'right');
    text(ctx, `+${l.score}`, rx + rw - 24, y + 6, `700 15px ${SERIF}`, GREEN, 'right');
    y += 24;
    l.readings.slice(1).forEach((r, j) => {
      const idx = j + 1;
      const isSet = l.set[idx];
      const split = r.chunks.join(' ');
      if (isSet) {
        text(ctx, split, rx + 56, y + 6, `900 17px ${SERIF}`, INK);
      } else {
        text(ctx, split, rx + 56, y + 6, `900 17px ${SERIF}`, RED);
        const w = ctx.measureText(split).width;
        ctx.strokeStyle = RED;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(rx + 56, y + 1); ctx.lineTo(rx + 56 + w, y + 1); ctx.stroke();
      }
      text(ctx, r.clue, clueX, y + 6, `italic 400 14px ${SERIF}`, MUTED);
      y += 24;
    });
    y += 10;
    if (i < 8) {
      ctx.strokeStyle = RULE;
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(rx + 24, y - 18); ctx.lineTo(rx + rw - 24, y - 18); ctx.stroke();
      ctx.setLineDash([]);
    }
  });
}

export function render(ctx, state, t) {
  ctx.save();
  if (state.screen === 'title') drawTitle(ctx, state);
  else if (state.screen === 'results') drawResults(ctx, state);
  else drawPlay(ctx, state);
  ctx.restore();
}

export function hotspotAt(state, x, y) {
  for (let i = state.hotspots.length - 1; i >= 0; i--) {
    const h = state.hotspots[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}
