// ROLLING BOIL — render.js
// One job: paint everything the player sees on one 1280x800 canvas.
// Paper ephemera — cream ledger panels, almanac notes, ink-navy type.
// Every major shape is a curved bezier silhouette with a gradient and a
// soft shadow; the layer stack is sky -> mountains -> viaduct + train ->
// galley -> chef + passengers -> steam and glow -> vignette + grain.
// This file never changes state; it reads state.js and registers the
// clickable hotspots input.js uses (state.hotspots).

import { LEGS, DISHES, INGREDIENTS, STATIONS, REFITS, FEATS, RUSHES, PASSENGERS, SET_BONUS, TUNE, CREAM, INK, NAVY, RED, GOLD, TEAL, ORANGE } from './config.js';
import { dishById, ingredientName, chopsNeeded, plateSteps, moodWord } from './state.js';

export const W = 1280, H = 800;

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, fill = CREAM, stroke = INK, lw = 3) {
  ctx.save();
  ctx.shadowColor = 'rgba(20,10,40,0.35)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  rr(ctx, x, y, w, h, 10); ctx.fillStyle = fill; ctx.fill();
  ctx.restore();
  rr(ctx, x, y, w, h, 10); ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke();
}

export function text(ctx, s, x, y, size, color = INK, weight = 800, align = 'left', font = 'Arial Black, Arial, sans-serif') {
  ctx.save();
  ctx.font = weight + ' ' + size + 'px ' + font;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
  ctx.restore();
}

export function ledgerText(ctx, s, x, y, size, color = INK, weight = 700, align = 'left') {
  text(ctx, s, x, y, size, color, weight, align, 'Georgia, "Times New Roman", serif');
}

function grain(ctx, w, h, rngSeed) {
  // Procedural paper grain: deterministic speckle from a tiny LCG.
  let s = rngSeed;
  ctx.save();
  ctx.globalAlpha = 0.05;
  for (let i = 0; i < 900; i++) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const x = (s % w), y = ((s >> 7) % h);
    ctx.fillStyle = (i % 2) ? '#000' : '#fff';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.restore();
}

function vignette(ctx, w, h) {
  const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, w * 0.62);
  g.addColorStop(0, 'rgba(30,10,50,0)');
  g.addColorStop(1, 'rgba(30,10,50,0.28)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}

// ---- layered sunset backdrop (shared by title, play and refit) ----
export function drawSunset(ctx, w, h, sunY = 300, golden = false) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#ff9a3d'); sky.addColorStop(0.45, '#f2762e');
  sky.addColorStop(0.7, '#c65a7a'); sky.addColorStop(1, '#5b3a6e');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  // Sun glow + sun disc.
  const glow = ctx.createRadialGradient(w * 0.62, sunY, 10, w * 0.62, sunY, 260);
  glow.addColorStop(0, 'rgba(255,236,170,0.95)'); glow.addColorStop(0.5, 'rgba(255,190,90,0.45)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(w * 0.62, sunY, 260, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(w * 0.62, sunY, 72, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(w * 0.62, sunY, 52, 0, 7); ctx.fill();
  // Far purple mountains — one bezier silhouette.
  ctx.beginPath();
  ctx.moveTo(0, 420);
  ctx.bezierCurveTo(180, 300, 320, 380, 480, 330);
  ctx.bezierCurveTo(640, 280, 760, 390, 940, 340);
  ctx.bezierCurveTo(1080, 300, 1200, 380, w, 350);
  ctx.lineTo(w, 520); ctx.lineTo(0, 520); ctx.closePath();
  const mtn = ctx.createLinearGradient(0, 280, 0, 520);
  mtn.addColorStop(0, '#7a4a86'); mtn.addColorStop(1, '#4a2a5e');
  ctx.fillStyle = mtn; ctx.fill();
  // Near hills, darker.
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.bezierCurveTo(220, 400, 420, 470, 660, 430);
  ctx.bezierCurveTo(900, 395, 1100, 470, w, 440);
  ctx.lineTo(w, 560); ctx.lineTo(0, 560); ctx.closePath();
  ctx.fillStyle = '#3c2350'; ctx.fill();
  if (golden) {
    ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.ellipse(w * 0.62, sunY + 120, 420, 26, 0, 0, 7); ctx.fill(); ctx.restore();
  }
}

export function drawViaductTrain(ctx, y, scale = 1) {
  // Viaduct arches.
  ctx.save();
  ctx.fillStyle = '#5a2d3a';
  for (let i = 0; i < 6; i++) {
    const x = 20 + i * 215;
    ctx.fillRect(x, y + 58, 26, 150);
    ctx.beginPath(); ctx.arc(x + 120, y + 58, 95, 0, Math.PI); ctx.fill();
    ctx.fillRect(x + 214, y + 58, 26, 150);
  }
  ctx.fillStyle = '#6e3546'; ctx.fillRect(0, y + 52, W, 16);
  ctx.restore();
  // Arches hang BELOW the deck: lower half-circles between the pillars.
  // Train: engine + 4 cars, navy with cream windows, gold trim.
  const cars = [
    { x: 60, w: 190, label: 'No. 7', engine: true },
    { x: 262, w: 210, label: 'DINING' }, { x: 484, w: 210, label: 'No. 7' },
    { x: 706, w: 210, label: 'SLEEPER' }, { x: 928, w: 210, label: 'No. 7' },
  ];
  for (const c of cars) {
    const cw = c.w * scale, cx = c.x * scale;
    const g = ctx.createLinearGradient(cx, y - 46, cx, y + 52);
    g.addColorStop(0, '#2c4a7a'); g.addColorStop(0.6, '#22355e'); g.addColorStop(1, '#182744');
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
    rr(ctx, cx, y - 46, cw, 98, 14); ctx.fillStyle = g; ctx.fill();
    ctx.restore();
    rr(ctx, cx, y - 46, cw, 98, 14); ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
    // Windows — warm lit arches.
    for (let i = 0; i < 4; i++) {
      const wx = cx + 18 + i * ((cw - 36) / 4);
      ctx.beginPath();
      ctx.moveTo(wx, y + 8); ctx.lineTo(wx, y - 22);
      ctx.quadraticCurveTo(wx + 12, y - 32, wx + 24, y - 22);
      ctx.lineTo(wx + 24, y + 8); ctx.closePath();
      ctx.fillStyle = '#ffd76a'; ctx.fill();
      ctx.strokeStyle = '#1d2a4a'; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.fillStyle = GOLD; ctx.fillRect(cx, y + 40, cw, 4);
    if (c.engine) {
      ctx.fillStyle = '#1d2a4a';
      ctx.beginPath(); ctx.moveTo(cx + cw - 8, y - 46); ctx.lineTo(cx + cw - 8, y - 78);
      ctx.lineTo(cx + cw - 30, y - 78); ctx.lineTo(cx + cw - 30, y - 46); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f7efdb'; ctx.beginPath(); ctx.arc(cx + cw - 19, y - 82, 6, 0, 7); ctx.fill();
    }
    text(ctx, c.label, cx + cw / 2, y + 24, 13, '#f7efdb', 800, 'center');
  }
}

// ---- characters: curved-silhouette chef and passengers ----
export function drawChef(ctx, x, y, s, dir = 1, ladleUp = false) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(dir * s, s);
  // Contact shadow.
  ctx.fillStyle = 'rgba(20,10,30,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 2, 46, 9, 0, 0, 7); ctx.fill();
  // Body: white coat with green apron, bezier silhouette.
  const coat = ctx.createLinearGradient(0, -96, 0, 0);
  coat.addColorStop(0, '#fff8ea'); coat.addColorStop(1, '#e8dcc2');
  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.bezierCurveTo(-38, -40, -30, -72, -18, -92);
  ctx.bezierCurveTo(-8, -100, 8, -100, 18, -92);
  ctx.bezierCurveTo(30, -72, 38, -40, 30, 0);
  ctx.closePath(); ctx.fillStyle = coat; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
  // Apron.
  ctx.beginPath();
  ctx.moveTo(-20, -58); ctx.bezierCurveTo(-24, -30, -20, -8, -14, 0);
  ctx.lineTo(14, 0); ctx.bezierCurveTo(20, -8, 24, -30, 20, -58);
  ctx.closePath();
  const apr = ctx.createLinearGradient(0, -58, 0, 0);
  apr.addColorStop(0, '#2e8f6e'); apr.addColorStop(1, '#1d6a4e');
  ctx.fillStyle = apr; ctx.fill();
  // Head + toque.
  ctx.beginPath(); ctx.arc(0, -112, 20, 0, 7);
  const skin = ctx.createLinearGradient(-20, -132, 20, -92);
  skin.addColorStop(0, '#ffd9b0'); skin.addColorStop(1, '#f2b98a');
  ctx.fillStyle = skin; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-22, -124);
  ctx.bezierCurveTo(-26, -152, -12, -162, 0, -162);
  ctx.bezierCurveTo(12, -162, 26, -152, 22, -124);
  ctx.bezierCurveTo(12, -130, -12, -130, -22, -124);
  ctx.closePath(); ctx.fillStyle = '#fff8ea'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(-7, -114, 2.4, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(7, -114, 2.4, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -104, 5, 0.15, Math.PI - 0.15); ctx.stroke();
  // Arm + ladle.
  ctx.save();
  ctx.translate(26, -70); ctx.rotate(ladleUp ? -1.1 : -0.35);
  ctx.strokeStyle = '#fff8ea'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(30, -6); ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(30, -6); ctx.stroke();
  // Ladle bowl.
  ctx.beginPath(); ctx.arc(38, -8, 9, 0, 7);
  const lad = ctx.createLinearGradient(29, -17, 47, 1);
  lad.addColorStop(0, '#f2c14e'); lad.addColorStop(1, '#c98f1b');
  ctx.fillStyle = lad; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  ctx.restore();
}

export function drawPassenger(ctx, x, y, s, kind, label) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(20,10,30,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 2, 22, 5, 0, 0, 7); ctx.fill();
  const colors = { COMMUTER: '#3a6ea5', BACKPACKER: '#c96a2e', OFFICIAL: '#22355e', CRITIC: '#5b2a6e', BRIDE: '#d8402b', GROOM: '#14586a', SCHOOLKID: '#2e8f6e', TOURIST: '#e8a13c', MONK: '#8a6d3b', 'OLD CHEF': '#f7efdb', 'TRẦN THỊ MAI': '#1d6a4e' };
  const c = colors[kind] || '#3a6ea5';
  ctx.beginPath();
  ctx.moveTo(-16, 0); ctx.bezierCurveTo(-20, -26, -14, -44, 0, -46);
  ctx.bezierCurveTo(14, -44, 20, -26, 16, 0); ctx.closePath();
  ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -56, 12, 0, 7); ctx.fillStyle = '#ffd9b0'; ctx.fill(); ctx.stroke();
  if (kind === 'BRIDE') { ctx.fillStyle = '#f7efdb'; ctx.beginPath(); ctx.arc(0, -66, 9, Math.PI, 0); ctx.fill(); }
  if (kind === 'OFFICIAL' || kind === 'CRITIC') { ctx.fillStyle = INK; ctx.fillRect(-10, -68, 20, 5); }
  ctx.restore();
  if (label) {
    ctx.save();
    ctx.font = '800 11px Arial Black, Arial, sans-serif'; ctx.textAlign = 'center';
    const w = ctx.measureText(label).width + 12;
    rr(ctx, x - w / 2, y - 92 * s, w, 18, 8); ctx.fillStyle = 'rgba(247,239,219,0.95)'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = INK; ctx.textBaseline = 'middle'; ctx.fillText(label, x, y - 92 * s + 9);
    ctx.restore();
  }
}

// Steam curls above a pot — bezier wisps.
export function drawSteam(ctx, x, y, t, n = 3) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,248,234,0.85)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const ox = (i - 1) * 18, ph = t * 1.4 + i * 2.1;
    ctx.beginPath();
    ctx.moveTo(x + ox, y);
    ctx.bezierCurveTo(x + ox - 10 + Math.sin(ph) * 6, y - 22, x + ox + 10 + Math.cos(ph) * 6, y - 44, x + ox - 4 + Math.sin(ph + 1) * 5, y - 66);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawDishIcon(ctx, dishId, x, y, s) {
  const dish = dishById(dishId) || DISHES[0];
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // Bowl: bezier silhouette with gradient.
  ctx.beginPath();
  ctx.moveTo(-34, -6); ctx.bezierCurveTo(-34, 16, -18, 26, 0, 26);
  ctx.bezierCurveTo(18, 26, 34, 16, 34, -6); ctx.closePath();
  const bg = ctx.createLinearGradient(0, -8, 0, 26);
  bg.addColorStop(0, '#2e8f6e'); bg.addColorStop(1, '#1d6a4e');
  ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, -6, 34, 9, 0, 0, 7);
  ctx.fillStyle = '#f7efdb'; ctx.fill(); ctx.stroke();
  // Contents: noodle swirls + meat + herbs.
  ctx.strokeStyle = '#e8a13c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(-8, -6, 7, 0.5, 5); ctx.stroke();
  ctx.beginPath(); ctx.arc(10, -6, 6, 1, 5.5); ctx.stroke();
  ctx.fillStyle = '#d8402b';
  ctx.beginPath(); ctx.ellipse(0, -8, 9, 5, 0.3, 0, 7); ctx.fill();
  ctx.fillStyle = '#2e8f6e';
  ctx.beginPath(); ctx.ellipse(-18, -10, 6, 3, -0.4, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(20, -10, 6, 3, 0.4, 0, 7); ctx.fill();
  ctx.restore();
  void dish;
}

// ---- shared HUD pieces ----
export function drawTopBar(ctx, state) {
  const leg = LEGS[state.leg - 1];
  ctx.fillStyle = NAVY; ctx.fillRect(0, 0, W, 58);
  ctx.fillStyle = GOLD; ctx.fillRect(0, 58, W, 4);
  text(ctx, 'ROLLING BOIL', 18, 22, 22, '#f7efdb');
  text(ctx, 'LEG ' + state.leg + '/7' + (state.coverMode ? ' — IN PROGRESS' : '') + '  ·  ' + leg.name.toUpperCase(), 18, 46, 13, GOLD);
  text(ctx, 'NEXT STOP ' + leg.to, 300, 22, 15, '#f7efdb');
  text(ctx, leg.from + ' → ' + leg.to, 300, 44, 12, '#bcd0e8');
  // Timer.
  const mm = Math.floor(state.legTime / 60), ss = Math.floor(state.legTime % 60);
  text(ctx, 'TIMER', 560, 18, 11, '#bcd0e8', 800, 'center');
  text(ctx, mm + ':' + String(ss).padStart(2, '0'), 560, 42, 26, state.legTime < 20 ? '#ff6a4d' : '#f7efdb', 800, 'center');
  // Mood meter.
  text(ctx, 'CAR MOOD · ' + moodWord(state.mood), 700, 18, 11, '#bcd0e8', 800, 'center');
  rr(ctx, 640, 28, 160, 14, 7); ctx.fillStyle = '#0f1c33'; ctx.fill();
  const mg = ctx.createLinearGradient(640, 0, 800, 0);
  mg.addColorStop(0, '#d8402b'); mg.addColorStop(0.5, '#f2a81d'); mg.addColorStop(1, '#2e8f6e');
  rr(ctx, 640, 28, 160 * (state.mood / 100), 14, 7); ctx.fillStyle = mg; ctx.fill();
  text(ctx, state.mood + '/100', 880, 36, 13, '#f7efdb');
  // Score.
  text(ctx, 'SCORE', 1000, 18, 11, '#bcd0e8', 800, 'center');
  text(ctx, state.score.toLocaleString('en-US'), 1000, 42, 24, GOLD, 800, 'center');
  text(ctx, 'BEST ' + state.best.toLocaleString('en-US'), 1180, 30, 12, '#bcd0e8', 800, 'right');
  text(ctx, 'SEED ' + state.seed, 1180, 48, 11, GOLD, 800, 'right');
}

export function drawKeyHints(ctx, y) {
  ctx.fillStyle = TEAL; ctx.fillRect(0, y, W, 34);
  ctx.fillStyle = GOLD; ctx.fillRect(0, y, W, 2);
  const hints = ['A D  WALK', 'W S  TICKETS', '1-0  BOWLS', 'V  BOWL PAGE', 'SPACE  CHOP', 'E  NEXT BOWL', 'ENTER  SERVE', 'TAB  ROUTE', 'P  PAUSE', 'CLICK  GO + USE'];
  let x = 16;
  ctx.font = '800 12px Arial Black, Arial, sans-serif'; ctx.textBaseline = 'middle';
  for (const h of hints) {
    const parts = h.split('  ');
    rr(ctx, x, y + 7, ctx.measureText(parts[0]).width + 12, 20, 5); ctx.fillStyle = CREAM; ctx.fill();
    ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.fillText(parts[0], x + 6, y + 18);
    ctx.fillStyle = '#f7efdb'; ctx.fillText(parts[1], x + ctx.measureText(parts[0]).width + 20, y + 18);
    x += ctx.measureText(parts[0]).width + ctx.measureText(parts[1]).width + 44;
  }
  text(ctx, 'SEED 1740', W - 16, y + 17, 12, GOLD, 800, 'right');
}

export function drawInventory(ctx, state, x, y, w, compact = false) {
  const h = compact ? 40 : 64;
  const sy = compact ? y + 3 : y + 24; // slot top
  const cy = sy + 17; // slot centre
  panel(ctx, x, y, w, h);
  if (!compact) text(ctx, 'INVENTORY', x + 12, y + 14, 11, TEAL);
  // Ladle slot.
  rr(ctx, x + 12, sy, 96, 34, 8); ctx.fillStyle = '#e8dcc2'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(x + 32, cy, 8, 0, 7); ctx.fillStyle = GOLD; ctx.fill(); ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 40, cy); ctx.lineTo(x + 62, cy); ctx.stroke();
  text(ctx, 'LADLE', x + 68, cy, 12, INK);
  state.hotspots.push({ x: x + 12, y: sy, w: 96, h: 34, action: 'use-ladle', label: 'LADLE — serves soup from the stock pot' });
  // Golden ticket slot.
  rr(ctx, x + 120, sy, 150, 34, 8); ctx.fillStyle = '#ffe9a8'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = GOLD; ctx.fillRect(x + 126, sy + 6, 22, 22);
  text(ctx, '★', x + 137, cy, 14, INK, 800, 'center');
  text(ctx, 'GOLDEN TICKET', x + 154, cy, 12, INK);
  state.hotspots.push({ x: x + 120, y: sy, w: 150, h: 34, action: 'use-ticket', label: 'GOLDEN TICKET — unlocks the VIP table, critic pays ×3' });
  if (!compact) text(ctx, 'CLICK AN OBJECT, THEN A HOTSPOT', x + w - 12, cy, 11, '#6a5a44', 700, 'right');
}

export function drawDialogue(ctx, state, x, y, w) {
  panel(ctx, x, y, w, 74);
  // Conductor portrait: curved silhouette bust.
  ctx.save();
  ctx.beginPath(); ctx.arc(x + 34, y + 37, 24, 0, 7); ctx.fillStyle = '#2e8f6e'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.beginPath(); ctx.arc(x + 34, y + 30, 11, 0, 7); ctx.fillStyle = '#ffd9b0'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK; ctx.fillRect(x + 20, y + 16, 28, 5);
  ctx.restore();
  text(ctx, 'TRẦN THỊ MAI · CONDUCTOR — CLICK TO HEAR MORE', x + 66, y + 15, 11, TEAL);
  const line = currentDialogue(state);
  ctx.save();
  ctx.font = '700 15px Georgia, "Times New Roman", serif'; ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  wrapText(ctx, line, x + 66, y + 24, w - 80, 19);
  ctx.restore();
  state.hotspots.push({ x, y, w, h: 74, action: 'dialogue', label: 'Conductor Mai — click to advance her line' });
}

export function wrapText(ctx, s, x, y, maxW, lh) {
  const words = s.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, yy); line = word; yy += lh; }
    else line = test;
  }
  ctx.fillText(line, x, yy);
}

export function currentDialogue(state) {
  if (!state.dialogue.length) return 'Welcome aboard car No. 7, chef.';
  return state.dialogue[state.dialogueIndex];
}

export function countsStrip(ctx, state, y, label) {
  const c = [
    ['7', 'LEGS'], ['16', 'DISHES'], ['20', 'INGREDIENTS'], ['8', 'STATIONS'],
    ['5', 'RUSHES'], ['11', 'PASSENGERS'], ['18', 'REFITS'], ['20', 'FEATS'],
  ];
  const w = 152, gap = 8, total = c.length * w + (c.length - 1) * gap;
  let x = (W - total) / 2;
  for (const [num, name] of c) {
    panel(ctx, x, y, w, 62, TEAL, GOLD, 2);
    text(ctx, num, x + w / 2, y + 24, 28, GOLD, 800, 'center');
    text(ctx, name, x + w / 2, y + 48, 12, '#f7efdb', 800, 'center');
    x += w + gap;
  }
  if (label) text(ctx, label, W / 2, y - 14, 12, '#f7efdb', 800, 'center');
}

// ---- screens (appended): title, play, refit, results, cover poster ----

export function drawTitle(ctx, state, t) {
  drawSunset(ctx, W, H, 260, true);
  drawViaductTrain(ctx, 230);
  // Foreground plate of phở — the dish that anchors the poster.
  ctx.save();
  ctx.fillStyle = 'rgba(20,10,30,0.35)';
  ctx.beginPath(); ctx.ellipse(660, 640, 210, 26, 0, 0, 7); ctx.fill();
  drawDishIcon(ctx, 'pho-bo', 660, 590, 3.2);
  drawSteam(ctx, 660, 520, t, 4);
  ctx.restore();
  text(ctx, 'A DINING-CAR KITCHEN THAT NEVER STANDS STILL', 60, 96, 15, '#fff3c4', 800, 'left');
  // Title, huge, with outline shadow.
  ctx.save();
  ctx.font = '900 118px Arial Black, Arial, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 10; ctx.strokeStyle = '#1d2a4a'; ctx.strokeText('ROLLING', 52, 190);
  ctx.fillStyle = '#f7efdb'; ctx.fillText('ROLLING', 52, 190);
  ctx.strokeText('BOIL', 52, 300);
  ctx.fillStyle = GOLD; ctx.fillText('BOIL', 52, 300);
  ctx.restore();
  text(ctx, 'HÀ NỘI → SÀI GÒN · 7 LEGS ON THE SUNSET LINE', 56, 372, 16, '#fff3c4');
  // Menu, left — only screens that really exist. There is no Continue
  // (no saved runs) and no map / challenges / guest-book / stats /
  // options screens; each button below opens a real screen or overlay.
  const menu = [
    ['NEW RUN', 'N', 'new-run'], ['RECIPE BOOK', 'R', 'book'], ['HOW TO PLAY', 'H', 'howto'],
  ];
  let my = 400;
  menu.forEach(([label, key, action], i) => {
    const sel = i === 0;
    panel(ctx, 52, my, 330, 30, sel ? RED : NAVY, sel ? GOLD : '#f7efdb', 2);
    text(ctx, '▸ ' + label, 66, my + 16, 14, '#f7efdb');
    rr(ctx, 346, my + 6, 24, 18, 4); ctx.fillStyle = CREAM; ctx.fill();
    text(ctx, key, 358, my + 16, 11, INK, 800, 'center');
    state.hotspots.push({ x: 52, y: my, w: 330, h: 30, action, label: label + ' — click or press ' + key });
    my += 34;
  });
  // The Sunset Line, right — a real route map from the game's own legs.
  panel(ctx, 880, 120, 348, 250);
  ctx.fillStyle = TEAL; ctx.fillRect(880, 120, 348, 30);
  text(ctx, 'SUNSET LINE — 7 LEGS', 896, 136, 14, '#f7efdb');
  text(ctx, 'HÀ NỘI → SÀI GÒN', 1212, 136, 11, GOLD, 800, 'right');
  LEGS.forEach((leg, i) => {
    const y = 158 + i * 30;
    rr(ctx, 892, y, 324, 24, 6); ctx.fillStyle = i % 2 ? '#efe6cc' : '#fff8ea'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, 'LEG ' + leg.n, 902, y + 13, 11, TEAL, 800, 'left');
    text(ctx, leg.from + ' → ' + leg.to, 960, y + 13, 11, INK, 800, 'left');
    text(ctx, leg.minutes + ' MIN', 1206, y + 13, 10, '#6a5a44', 800, 'right');
  });
  // Bottom counts strip + volume strip.
  countsStrip(ctx, state, 700, null);
  text(ctx, 'BEST 121,271 · 7 LEGS · 16 DISHES · 20 INGREDIENTS · 8 STATIONS · 5 RUSHES · 11 PASSENGERS · 18 REFITS · 20 FEATS', W - 16, 690, 13, '#fff3c4', 800, 'right');
  drawKeyHints(ctx, 766);
  grain(ctx, W, H, 1740);
  vignette(ctx, W, H);
}

export function drawPlay(ctx, state, t) {
  drawTopBar(ctx, state);
  // Window view: sunset + train through the galley window.
  ctx.save();
  rr(ctx, 16, 70, 1248, 150, 12); ctx.clip();
  drawSunset(ctx, W, 320, 150, state.leg === 7);
  drawViaductTrain(ctx, 130, 0.55);
  ctx.restore();
  rr(ctx, 16, 70, 1248, 150, 12); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'GALLEY KITCHEN · DINING CAR No. 7 · ' + LEGS[state.leg - 1].from + ' → ' + LEGS[state.leg - 1].to, 30, 84, 12, '#fff3c4', 800, 'left');
  text(ctx, Math.round(100 * state.legElapsed / TUNE.legSeconds.value) + '% OF LEG', 1240, 84, 11, '#fff3c4', 800, 'right');
  // Rush banner sits at the bottom of the window, over the viaduct deck —
  // never over the train cars.
  const rush = RUSHES.find((r) => r.id === state.rushActive);
  if (rush) {
    panel(ctx, 330, 184, 620, 32, RED, GOLD, 2);
    text(ctx, '★ ' + rush.name + ' · COURSE ' + (state.leg === 7 ? Math.min(state.legRushServed + 1, 3) + '/3' : '1/1') + ' · ' + rush.guests + ' GUESTS', 640, 201, 15, '#f7efdb', 800, 'center');
  }
  // Order board: ticket row.
  panel(ctx, 16, 228, 1248, 92, CREAM);
  text(ctx, 'ORDER BOARD', 30, 244, 13, TEAL);
  text(ctx, state.orders.length + '/6 TICKETS', 30, 264, 11, '#6a5a44');
  const counts = {};
  for (const o of state.orders) counts[o.dishId] = (counts[o.dishId] || 0) + 1;
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  if (top) text(ctx, '★ ' + dishById(top[0]).name + ' ×' + top[1], 30, 282, 11, RED);
  state.orders.slice(0, 6).forEach((order, i) => {
    const dish = dishById(order.dishId);
    const x = 150 + i * 180, y = 236, w = 170, h = 76;
    const sel = state.selectedOrder === order.id;
    rr(ctx, x, y, w, h, 8);
    ctx.fillStyle = sel ? '#ffe9a8' : '#fff8ea'; ctx.fill();
    ctx.strokeStyle = sel ? RED : INK; ctx.lineWidth = sel ? 3 : 2; ctx.stroke();
    if (order.vip) { ctx.fillStyle = GOLD; ctx.fillRect(x, y, w, 16); text(ctx, '★ VIP — CRITIC', x + w / 2, y + 8, 9, INK, 800, 'center'); }
    text(ctx, dish.name, x + 8, y + (order.vip ? 28 : 16), 13, INK);
    text(ctx, order.passenger + ' · ' + order.car, x + 8, y + (order.vip ? 42 : 32), 10, '#6a5a44');
    drawDishIcon(ctx, dish.id, x + 138, y + 30, 0.55);
    // Progress dots.
    const total = chopsNeeded(state, dish) + 1 + plateSteps(state, dish);
    let done = 0;
    if (order.stage !== 'new') done = 1;
    if (order.stage === 'cooking' || order.stage === 'plating' || order.stage === 'ready') done = 2;
    if (order.stage === 'ready') done = total;
    for (let d = 0; d < 5; d++) {
      ctx.beginPath(); ctx.arc(x + 14 + d * 16, y + 52, 5, 0, 7);
      ctx.fillStyle = d < Math.min(done, 5) ? '#2e8f6e' : '#d8cdb2'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
    }
    text(ctx, done + '/' + total, x + 100, y + 52, 10, INK, 800, 'left');
    // Wait timer bar.
    rr(ctx, x + 8, y + 64, w - 16, 7, 3); ctx.fillStyle = '#d8cdb2'; ctx.fill();
    rr(ctx, x + 8, y + 64, (w - 16) * Math.max(order.wait / order.waitMax, 0), 7, 3);
    ctx.fillStyle = order.wait < 20 ? RED : '#2e8f6e'; ctx.fill();
    text(ctx, Math.ceil(order.wait) + 's' + (order.note ? ' · ' + order.note : ''), x + w - 8, y + (order.vip ? 28 : 16), 9, order.wait < 20 ? RED : '#6a5a44', 800, 'right');
    state.hotspots.push({ x, y, w, h, action: 'select-order:' + order.id, label: 'Ticket: ' + dish.name + ' for ' + order.passenger + ' — click to cook it' });
  });
  // Left column: recipe book + goals.
  panel(ctx, 16, 328, 190, 150);
  text(ctx, 'RECIPE BOOK', 28, 344, 12, TEAL);
  text(ctx, state.dishesServed.length + '/16', 194, 344, 12, RED, 800, 'right');
  DISHES.slice(0, 8).forEach((d, i) => {
    const x = 30 + (i % 4) * 44, y = 360 + Math.floor(i / 4) * 52;
    drawDishIcon(ctx, d.id, x + 16, y + 20, 0.5);
    text(ctx, d.name.split(' ')[0], x + 16, y + 44, 8, state.dishesServed.includes(d.id) ? INK : '#9a8a6a', 800, 'center');
  });
  state.hotspots.push({ x: 16, y: 328, w: 190, h: 150, action: 'book', label: 'Recipe book — all 16 dishes, click to open' });
  panel(ctx, 16, 486, 190, 96);
  const goals = [
    ['Feed THE WEDDING PARTY', state.rushActive === 'wedding'],
    ['Reach ROLLING BOIL! ×8', state.combo >= 8 || state.bestStreak > 0],
    ['6 perfect plates', state.perfectPlates >= 6],
    ['No walkouts', state.walkouts === 0],
  ];
  text(ctx, 'GOALS', 28, 502, 12, TEAL);
  text(ctx, goals.filter((g) => g[1]).length + '/4', 194, 502, 12, RED, 800, 'right');
  goals.forEach(([g, done], i) => {
    const y = 518 + i * 15;
    rr(ctx, 28, y - 6, 12, 12, 3); ctx.fillStyle = done ? '#2e8f6e' : '#fff8ea'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
    if (done) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(30, y); ctx.lineTo(33, y + 3); ctx.lineTo(38, y - 4); ctx.stroke(); }
    text(ctx, g, 46, y, 10, done ? INK : '#6a5a44', 700, 'left');
  });
  // Center: the galley counter with the five cooking hotspots.
  panel(ctx, 214, 328, 700, 254, '#8a5a3c', INK, 3);
  ctx.fillStyle = '#6e452c'; ctx.fillRect(214, 328, 700, 20);
  text(ctx, 'GALLEY COUNTER — CLICK A STATION TO WORK IT', 564, 338, 11, '#f7efdb', 800, 'center');
  // Stock pot (big, left) with steam.
  const potX = 300, potY = 470;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(potX, potY + 52, 70, 12, 0, 0, 7); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(potX - 62, potY - 10);
  ctx.bezierCurveTo(potX - 66, potY + 40, potX - 30, potY + 52, potX, potY + 52);
  ctx.bezierCurveTo(potX + 30, potY + 52, potX + 66, potY + 40, potX + 62, potY - 10);
  ctx.closePath();
  const potG = ctx.createLinearGradient(potX - 60, potY - 10, potX + 60, potY + 52);
  potG.addColorStop(0, '#5a6a7a'); potG.addColorStop(0.5, '#3a4a5e'); potG.addColorStop(1, '#22303f');
  ctx.fillStyle = potG; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(potX, potY - 10, 62, 12, 0, 0, 7); ctx.fillStyle = '#f2762e'; ctx.fill(); ctx.stroke();
  ctx.restore();
  drawSteam(ctx, potX, potY - 22, t, 4);
  text(ctx, 'STOCK POT', potX, potY + 72, 12, '#f7efdb', 800, 'center');
  state.hotspots.push({ x: potX - 70, y: potY - 30, w: 140, h: 110, action: 'station:POT', label: 'STOCK POT — ladle the broth (click, or Space)' });
  // Chopping board.
  const bdX = 470, bdY = 470;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(bdX, bdY + 52, 66, 11, 0, 0, 7); ctx.fill();
  rr(ctx, bdX - 62, bdY - 18, 124, 66, 10); ctx.fillStyle = '#e8c98a'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#f2762e'; rr(ctx, bdX - 40, bdY + 2, 56, 16, 6); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#2e8f6e'; ctx.beginPath(); ctx.ellipse(bdX + 30, bdY - 6, 12, 5, 0.4, 0, 7); ctx.fill();
  text(ctx, 'CHOP!', bdX, bdY - 34, 14, '#f7efdb', 800, 'center');
  const dish = state.activeDish;
  text(ctx, dish ? state.chopDone + '/' + chopsNeeded(state, dish) : '—/—', bdX, bdY + 66, 12, GOLD, 800, 'center');
  ctx.restore();
  state.hotspots.push({ x: bdX - 62, y: bdY - 44, w: 124, h: 110, action: 'chop', label: 'CHOPPING BOARD — click to chop (Space works too)' });
  // Grill + wok.
  const grX = 640, grY = 470;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(grX, grY + 52, 60, 11, 0, 0, 7); ctx.fill();
  rr(ctx, grX - 56, grY - 6, 112, 44, 8); ctx.fillStyle = '#2b2b33'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = '#f2762e'; ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(grX - 46, grY + 8 + i * 8); ctx.lineTo(grX + 46, grY + 8 + i * 8); ctx.stroke(); }
  text(ctx, 'GRILL', grX, grY + 66, 12, '#f7efdb', 800, 'center');
  ctx.restore();
  state.hotspots.push({ x: grX - 56, y: grY - 20, w: 112, h: 100, action: 'station:GRILL', label: 'GRILL — sear it hot' });
  const wkX = 790, wkY = 470;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(wkX, wkY + 52, 58, 11, 0, 0, 7); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(wkX - 52, wkY - 6); ctx.bezierCurveTo(wkX - 50, wkY + 34, wkX - 20, wkY + 46, wkX, wkY + 46);
  ctx.bezierCurveTo(wkX + 20, wkY + 46, wkX + 50, wkY + 34, wkX + 52, wkY - 6); ctx.closePath();
  const wkG = ctx.createLinearGradient(wkX, wkY - 6, wkX, wkY + 46);
  wkG.addColorStop(0, '#3a3a44'); wkG.addColorStop(1, '#1d1d24');
  ctx.fillStyle = wkG; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#f2a81d'; ctx.beginPath(); ctx.ellipse(wkX, wkY - 6, 52, 8, 0, 0, 7); ctx.fill(); ctx.stroke();
  text(ctx, 'WOK', wkX, wkY + 66, 12, '#f7efdb', 800, 'center');
  ctx.restore();
  state.hotspots.push({ x: wkX - 56, y: wkY - 20, w: 112, h: 100, action: 'station:WOK', label: 'WOK — toss it fast' });
  // Coffee drip, right end.
  const cfX = 880, cfY = 470;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(cfX, cfY + 52, 30, 8, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cfX - 16, cfY - 30); ctx.lineTo(cfX + 16, cfY - 30); ctx.lineTo(cfX + 10, cfY + 46); ctx.lineTo(cfX - 10, cfY + 46); ctx.closePath();
  ctx.fillStyle = '#f7efdb'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#3a2418'; ctx.fillRect(cfX - 8, cfY + 18, 16, 24);
  text(ctx, 'COFFEE DRIP', cfX, cfY + 66, 11, '#f7efdb', 800, 'center');
  ctx.restore();
  state.hotspots.push({ x: cfX - 24, y: cfY - 34, w: 48, h: 100, action: 'station:DRIP', label: 'COFFEE DRIP — slow drip, sweet payoff' });
  // Chef stands at the counter.
  drawChef(ctx, state.chefX, 540, 0.9, state.chefDir, !!state.cooking);
  text(ctx, 'CHEF BẢO · YOU', state.chefX, 566, 11, '#f7efdb', 800, 'center');
  // Combo banner (suppressed on the cover — the poster thesis says ×8).
  if (state.combo >= 2 && !state.coverMode) {
    panel(ctx, 380, 356, 368, 44, state.combo >= 8 ? RED : GOLD, INK, 3);
    text(ctx, 'ROLLING BOIL! ×' + state.combo, 564, 379, 26, state.combo >= 8 ? '#f7efdb' : INK, 800, 'center');
  }
  // Route plan dots (suppressed on the cover and signature shots — the
  // poster thesis sits there instead).
  if (!state.coverMode && !state.signatureMode) {
    text(ctx, 'ROUTE PLAN · 3 STOPS · 0.9s', 515, 412, 10, '#f7efdb', 800, 'center');
    ctx.fillStyle = GOLD;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(500 + i * 64, 436, 7, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); }
  }
  // Right column: boarding next + refits mini.
  panel(ctx, 922, 328, 342, 150);
  text(ctx, 'BOARDING NEXT', 936, 344, 12, TEAL);
  text(ctx, String(state.boarding.length), 1250, 344, 12, RED, 800, 'right');
  const board = state.boarding.length ? state.boarding : [{ name: 'COMMUTER', likes: 'pho-bo', in: 5 }, { name: 'BACKPACKER', likes: 'banh-mi', in: 12 }, { name: 'COMMUTER', likes: 'banh-mi', in: 19 }];
  board.slice(0, 3).forEach((b, i) => {
    const y = 360 + i * 38;
    drawPassenger(ctx, 958, y + 22, 0.55, b.name, null);
    text(ctx, b.name, 984, y + 12, 12, INK);
    text(ctx, 'WANTS ' + dishById(b.likes).name, 984, y + 28, 10, '#6a5a44');
    text(ctx, Math.max(Math.ceil(b.in), 1) + 's', 1248, y + 20, 13, RED, 800, 'right');
  });
  panel(ctx, 922, 486, 342, 96);
  text(ctx, 'REFITS', 936, 502, 12, TEAL);
  text(ctx, state.refitsOwned.length + '/18', 1250, 502, 12, RED, 800, 'right');
  ['COPPER 2/6', 'ENAMEL 2/6', 'EXPRESS 2/6'].forEach((s, i) => {
    rr(ctx, 936 + i * 110, 516, 100, 52, 8);
    ctx.fillStyle = ['#2e8f6e', '#3a6ea5', '#5b2a6e'][i]; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, s.split(' ')[0], 986 + i * 110, 532, 11, '#f7efdb', 800, 'center');
    text(ctx, s.split(' ')[1], 986 + i * 110, 552, 13, GOLD, 800, 'center');
  });
  // Dialogue.
  drawDialogue(ctx, state, 214, 590, 700);
  // Bottom row: ingredients, plating, the pass. All 20 bowls are
  // reachable on two pages of 10 — every recipe is completable.
  panel(ctx, 16, 590, 190, 110);
  text(ctx, 'INGREDIENTS · ' + (state.ingPage + 1) + '/2', 28, 606, 11, TEAL);
  rr(ctx, 148, 594, 22, 20, 5); ctx.fillStyle = '#e8dcc2'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, '◀', 159, 605, 11, INK, 800, 'center');
  state.hotspots.push({ x: 148, y: 594, w: 22, h: 20, action: 'bowls-prev', label: 'Previous bowls page' });
  rr(ctx, 174, 594, 22, 20, 5); ctx.fillStyle = '#e8dcc2'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, '▶', 185, 605, 11, INK, 800, 'center');
  state.hotspots.push({ x: 174, y: 594, w: 22, h: 20, action: 'bowls-next', label: 'Next bowls page — bowls 11-20' });
  INGREDIENTS.slice(state.ingPage * 10, state.ingPage * 10 + 10).forEach((ing, i) => {
    const x = 30 + (i % 5) * 36, y = 620 + Math.floor(i / 5) * 38;
    ctx.beginPath(); ctx.arc(x + 12, y + 12, 13, 0, 7); ctx.fillStyle = '#fff8ea'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = ['#e8a13c', '#f2d8a0', '#d8402b', '#2e8f6e', '#8a5a3c'][i % 5];
    ctx.beginPath(); ctx.arc(x + 12, y + 12, 7, 0, 7); ctx.fill();
    text(ctx, ing.code, x + 12, y - 8, 9, INK, 800, 'center');
    const bowlLabel = ing.id === 'noodle' ? 'NOODLE' : ing.id === 'paper' ? 'PAPER' : ing.name.split(' ')[0];
    text(ctx, bowlLabel, x + 12, y + 30, 7, INK, 700, 'center');
    state.hotspots.push({ x: x - 1, y: y - 1, w: 26, h: 26, action: 'gather:' + ing.id, label: ing.name + ' — click to add to the plate' });
  });
  panel(ctx, 214, 672, 340, 28, state.plateDone > 0 ? '#ffe9a8' : CREAM);
  text(ctx, 'PLATING · MID-ASSEMBLY ' + state.plateDone + '/' + (state.activeDish ? plateSteps(state, state.activeDish) : 5), 228, 686, 12, INK);
  if (state.activeDish) {
    const steps = state.activeDish.plate.slice(0, plateSteps(state, state.activeDish));
    const want = steps[state.plateDone];
    if (want) text(ctx, 'NEXT: ' + ingredientName(want), 546, 686, 12, RED, 800, 'right');
    else text(ctx, 'READY — SERVE!', 546, 686, 12, '#2e8f6e', 800, 'right');
  }
  panel(ctx, 922, 590, 342, 110, '#ffe9a8');
  text(ctx, 'THE PASS · READY TO SERVE ' + (state.orders.filter((o) => o.stage === 'ready').length), 936, 606, 12, TEAL);
  text(ctx, 'ORDER UP!', 1093, 646, 30, RED, 800, 'center');
  text(ctx, state.popups.length ? state.popups[state.popups.length - 1].text : 'LAST: ' + (state.lastServed || '—') + (state.lastTipPaid ? ' · TIP PAID' : ''), 1093, 676, 13, INK, 800, 'center');
  state.hotspots.push({ x: 922, y: 590, w: 342, h: 110, action: 'serve', label: 'THE PASS — click to serve the ready plate (Enter)' });
  if (!state.coverMode) drawInventory(ctx, state, 16, 706, 500);
  if (!state.signatureMode) text(ctx, 'CHOP ' + (state.activeDish ? state.chopDone + '/' + chopsNeeded(state, state.activeDish) : '—') + ' · PLATE ' + state.plateDone + '/' + (state.activeDish ? plateSteps(state, state.activeDish) : 5) + ' · COMBO ×' + state.combo + (state.combo >= 8 ? ' (MAX)' : ''), 540, 738, 13, '#f7efdb');
  // Popups are shown where they belong: as the "+points" line inside THE
  // PASS panel (drawn above), not floating over the tickets.
  drawKeyHints(ctx, 766);
  grain(ctx, W, H, 1740 + state.leg);
  vignette(ctx, W, H);
}

export function drawRefit(ctx, state, t) {
  drawSunset(ctx, W, H, 280, false);
  ctx.fillStyle = 'rgba(20,10,40,0.55)'; ctx.fillRect(0, 0, W, 120);
  text(ctx, 'DEPOT REFIT', W / 2, 48, 54, '#f7efdb', 800, 'center');
  panel(ctx, 500, 82, 280, 34, RED, GOLD, 2);
  text(ctx, 'PICK 1 OF 3', 640, 100, 20, '#f7efdb', 800, 'center');
  const nextLeg = LEGS[state.leg]; // state.leg is 1-based; LEGS[state.leg] is the next leg
  const depot = LEGS[state.leg - 1].to;
  text(ctx, depot + ' DEPOT · ' + (nextLeg ? 'NEXT: LEG ' + (state.leg + 1) + '/7 ' + nextLeg.from + ' → ' + nextLeg.to : 'FINAL LEG DONE — SÀI GÒN') + ' · TIPS IN THE TIN ' + state.tips.toLocaleString('en-US') + ' · REROLL [X] 150', W / 2, 132, 13, '#fff3c4', 800, 'center');
  const choices = state.refitChoices.length ? state.refitChoices : [REFITS[0], REFITS[1], REFITS[12]];
  choices.forEach((refit, i) => {
    const x = 130 + i * 360, y = 160, w = 320, h = 380;
    panel(ctx, x, y, w, h);
    ctx.fillStyle = refit.rarity === 'RARE' ? '#5b2a6e' : '#2e8f6e'; ctx.fillRect(x, y, w, 30);
    text(ctx, refit.rarity, x + w / 2, y + 16, 13, '#f7efdb', 800, 'center');
    ctx.fillStyle = refit.set === 'COPPER KITCHEN' ? '#c96a2e' : refit.set === 'BLUE ENAMEL SERVICE' ? '#3a6ea5' : '#5b2a6e';
    ctx.fillRect(x, y + 30, w, 26);
    text(ctx, refit.set, x + w / 2, y + 44, 12, '#f7efdb', 800, 'center');
    ctx.beginPath(); ctx.arc(x + w / 2, y + 130, 52, 0, 7);
    ctx.fillStyle = '#2e8f6e'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, refit.name.split(' ')[0][0], x + w / 2, y + 132, 40, '#f7efdb', 800, 'center');
    text(ctx, refit.name, x + w / 2, y + 210, 22, INK, 800, 'center');
    ctx.save();
    ctx.font = '700 15px Georgia, serif'; ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    wrapText(ctx, refit.text, x + 24, y + 240, w - 48, 20);
    ctx.restore();
    if (refit.set === 'NIGHT EXPRESS') {
      panel(ctx, x + 24, y + 300, w - 48, 26, '#ffe9a8', RED, 2);
      text(ctx, 'SET BONUS: ALL POINTS +10%', x + w / 2, y + 314, 11, RED, 800, 'center');
    }
    panel(ctx, x + 70, y + 336, 180, 32, RED, GOLD, 2);
    text(ctx, 'TAKE IT', x + 160, y + 353, 16, '#f7efdb', 800, 'center');
    text(ctx, String(i + 1), x + 236, y + 353, 14, INK, 800, 'center');
    state.hotspots.push({ x: x + 70, y: y + 336, w: 180, h: 32, action: 'refit:' + i, label: refit.name + ' — ' + refit.text });
  });
  // Owned refits strip.
  panel(ctx, 130, 556, 1020, 60, NAVY, GOLD, 2);
  text(ctx, 'REFITS ' + state.refitsOwned.length + '/18', 146, 578, 14, '#f7efdb');
  state.refitsOwned.slice(0, 12).forEach((id, i) => {
    ctx.beginPath(); ctx.arc(300 + i * 56, 586, 20, 0, 7); ctx.fillStyle = '#2e8f6e'; ctx.fill(); ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, REFITS.find((r) => r.id === id).name[0], 300 + i * 56, 587, 14, '#f7efdb', 800, 'center');
  });
  // Set bonus bars.
  const sets = [['COPPER KITCHEN', '2 PIECES · GRILL WINDOW +20%', '3 PIECES · WOK JOBS 15% FASTER', '#c96a2e'], ['BLUE ENAMEL SERVICE', '2 PIECES · TIPS +15%', '3 PIECES · EVERYONE WAITS 10% LONGER', '#3a6ea5'], ['NIGHT EXPRESS', '2 PIECES · WALK 10% FASTER', '3 PIECES · ALL POINTS +10%', '#5b2a6e']];
  const setCount = (name) => state.refitsOwned.filter((id) => REFITS.find((r) => r.id === id).set === name).length;
  sets.forEach(([name, two, three, color], i) => {
    const x = 130 + i * 346;
    panel(ctx, x, 628, 330, 66, NAVY, color, 2);
    text(ctx, name + ' ' + setCount(name) + '/6', x + 12, 644, 12, '#f7efdb');
    text(ctx, two, x + 12, 662, 10, GOLD);
    text(ctx, three, x + 12, 680, 10, '#bcd0e8');
  });
  panel(ctx, 1080, 160, 70, 34, RED, GOLD, 2);
  text(ctx, 'REROLL', 1115, 178, 11, '#f7efdb', 800, 'center');
  state.hotspots.push({ x: 1080, y: 160, w: 70, h: 34, action: 'reroll', label: 'Reroll the three cards — 150 tips, or free with Map of the Line' });
  drawKeyHints(ctx, 766);
  grain(ctx, W, H, 1740);
  vignette(ctx, W, H);
  void t;
}

export function drawResults(ctx, state) {
  ctx.fillStyle = '#2b2350'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#3c2350'; ctx.fillRect(0, 0, 60, H);
  ctx.fillStyle = '#3c2350'; ctx.fillRect(W - 60, 0, 60, H);
  // A loss gets a loss heading, never a first-class one.
  const heading = state.gameOver === 'win' ? 'LAST STOP, FIRST CLASS' : state.gameOver === 'lose-mood' ? 'THE CAR WENT QUIET' : 'TOO MANY WALKOUTS';
  text(ctx, heading, W / 2, 56, 58, GOLD, 800, 'center');
  text(ctx, state.gameOver === 'win' ? 'SÀI GÒN · 7/7 LEGS · FINAL · SEED 1740' : 'RUN ENDED · LEG ' + state.leg + '/7 · FINAL · SEED 1740', W / 2, 96, 14, '#f7efdb', 800, 'center');
  // Paper sheet.
  panel(ctx, 70, 116, 1140, 560, CREAM);
  // Grade stamp.
  ctx.save();
  ctx.translate(150, 210); ctx.rotate(-0.06);
  rr(ctx, -58, -58, 116, 116, 12); ctx.fillStyle = RED; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, state.grade || 'S', 0, 4, 84, '#f7efdb', 800, 'center');
  ctx.restore();
  text(ctx, 'GRADE', 150, 286, 12, INK, 800, 'center');
  text(ctx, 'FINAL SCORE', 300, 170, 14, INK);
  text(ctx, (state.finalScore ?? state.score).toLocaleString('en-US'), 300, 214, 52, RED, 800, 'left');
  if (state.newBest) {
    ctx.save(); ctx.translate(560, 282); ctx.rotate(-0.12);
    rr(ctx, -90, -20, 180, 40, 6); ctx.fillStyle = 'rgba(247,239,219,0.9)'; ctx.fill();
    ctx.strokeStyle = RED; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, 'NEW BEST!', 0, 2, 22, RED, 800, 'center');
    ctx.restore();
  }
  const stats = [
    ['LEGS', state.leg + '/7'], ['PLATES SERVED', String(state.plates)], ['BEST STREAK · PLATES', String(state.bestStreak)], ['PERFECT PLATES', String(state.perfectPlates)],
    ['ON TIME', (state.onTimePct ?? 0) + '%'], ['WALKOUTS', String(state.walkouts)], ['TIME', fmtTime(state.timePlayed)], ['TIPS', '+' + state.tips.toLocaleString('en-US')],
  ];
  stats.forEach(([label, val], i) => {
    const x = 640 + (i % 4) * 140, y = 140 + Math.floor(i / 4) * 64;
    panel(ctx, x, y, 128, 54, TEAL, GOLD, 2);
    text(ctx, label, x + 64, y + 14, 9, '#bcd0e8', 800, 'center');
    text(ctx, val, x + 64, y + 36, 20, GOLD, 800, 'center');
  });
  // Score by leg chart — the run's own leg scores, nothing invented.
  text(ctx, 'SCORE BY LEG', 300, 300, 14, INK);
  const bars = state.legScores.length ? state.legScores : [0];
  const max = Math.max(...bars, 1);
  bars.forEach((v, i) => {
    const x = 300 + i * 78, h = 90 * (v / max), y = 400 - h;
    ctx.fillStyle = i === 6 ? RED : GOLD; ctx.fillRect(x, y, 56, h);
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(x, y, 56, h);
    text(ctx, String(i + 1), x + 28, 414, 12, INK, 800, 'center');
  });
  text(ctx, Math.max(...bars).toLocaleString('en-US'), 860, 316, 11, INK, 800, 'right');
  // Rushes — FED only when that rush was actually completed in the run.
  text(ctx, 'RUSHES ' + state.rushDone.length + '/5', 90, 466, 14, INK);
  RUSHES.forEach((r, i) => {
    const x = 90 + i * 130;
    const done = state.rushDone.includes(r.id);
    drawPassenger(ctx, x + 40, 532, 0.8, r.id === 'critic' ? 'CRITIC' : r.id === 'wedding' ? 'BRIDE' : 'TOURIST', null);
    panel(ctx, x + 8, 534, 64, 20, done ? '#2e8f6e' : '#8a7a5a', INK, 2);
    text(ctx, done ? 'FED' : 'MISSED', x + 40, 545, 10, '#f7efdb', 800, 'center');
    text(ctx, r.name, x + 40, 566, 10, INK, 800, 'center');
  });
  // Feats + dishes.
  text(ctx, 'FEATS THIS RUN ' + state.feats.length + '/20', 90, 600, 14, INK);
  for (let i = 0; i < 20; i++) {
    const x = 300 + i * 36;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 - Math.PI / 2;
      const px = x + Math.cos(a) * 13, py = 612 + Math.sin(a) * 13;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = i < state.feats.length ? RED : '#d8cdb2'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, '★', x, 613, 11, '#f7efdb', 800, 'center');
  }
  text(ctx, 'DISHES SERVED ' + state.dishesServed.length + '/16', 90, 646, 14, INK);
  DISHES.forEach((d, i) => {
    drawDishIcon(ctx, d.id, 320 + i * 52, 646, 0.55);
  });
  // Buttons.
  [['RUN AGAIN', 'R', 'new-run'], ['SAME SEED', 'S', 'same-seed'], ['MENU', 'ESC', 'menu']].forEach(([label, key, action], i) => {
    const x = 420 + i * 180, y = 700;
    panel(ctx, x, y, 160, 44, i === 0 ? RED : TEAL, GOLD, 2);
    text(ctx, '▸ ' + label, x + 80, y + 23, 15, '#f7efdb', 800, 'center');
    state.hotspots.push({ x, y, w: 160, h: 44, action, label });
  });
  grain(ctx, W, H, 1740);
  vignette(ctx, W, H);
}

export function fmtTime(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return m + ':' + String(s).padStart(2, '0');
}

// ---- cover poster: a peak-action gameplay frame staged as a poster ----
export function drawCover(ctx, state, t) {
  state.hotspots = [];
  drawPlay(ctx, state, t);
  // Poster overlay: ONE thesis block — the headline plus a single subline
  // merged into the same ribbon ("4 CLICKS = 1 PERFECT PLATE"). It sits
  // over the galley counter's empty top band (y 352-424), clear of the
  // order tickets above it and of every station below it.
  panel(ctx, 360, 336, 560, 64, 'rgba(29,42,74,0.94)', GOLD, 3);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  ctx.font = '900 46px Arial Black, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 12; ctx.strokeStyle = '#1d2a4a';
  ctx.strokeText('ROLLING BOIL! ×8', W / 2, 362);
  ctx.fillStyle = GOLD; ctx.fillText('ROLLING BOIL! ×8', W / 2, 362);
  ctx.restore();
  text(ctx, '4 CLICKS = 1 PERFECT PLATE', W / 2, 390, 12, '#f7efdb', 800, 'center');
  // Bottom poster band: the volume strip (no seed — the seed lives in
  // the hints bar below it) plus the inventory strip and four stat
  // panels fed by the run's own totals, not by invented numbers.
  ctx.fillStyle = NAVY; ctx.fillRect(0, 694, W, 72);
  ctx.fillStyle = GOLD; ctx.fillRect(0, 694, W, 3);
  text(ctx, '7 LEGS · 16 DISHES · 20 INGREDIENTS · 8 STATIONS · 5 RUSHES · 11 PASSENGERS · 18 REFITS · 20 FEATS', W / 2, 710, 13, GOLD, 800, 'center');
  drawInventory(ctx, state, 16, 720, 380, true);
  const stats = [['SCORE', state.score.toLocaleString('en-US')], ['PLATES SERVED', String(state.plates)], ['STREAK · PLATES', String(state.bestStreak)], ['PERFECT PLATES', String(state.perfectPlates)]];
  stats.forEach(([label, val], i) => {
    const x = 412 + i * 213;
    panel(ctx, x, 720, 205, 40, TEAL, GOLD, 2);
    text(ctx, label, x + 102, 731, 10, '#bcd0e8', 800, 'center');
    text(ctx, val, x + 102, 750, 19, GOLD, 800, 'center');
  });
}

// ---- dispatcher ----
export function render(ctx, state, t) {
  state.hotspots = [];
  ctx.clearRect(0, 0, W, H);
  if (state.screen === 'title') drawTitle(ctx, state, t);
  else if (state.screen === 'play') drawPlay(ctx, state, t);
  else if (state.screen === 'refit') drawRefit(ctx, state, t);
  else if (state.screen === 'results') drawResults(ctx, state);
  else drawTitle(ctx, state, t);
  if (state.overlay === 'book') drawBookOverlay(ctx, state);
  if (state.overlay === 'howto') drawHowtoOverlay(ctx, state);
}

export function drawBookOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(20,10,40,0.6)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 190, 80, 900, 640);
  text(ctx, 'RECIPE BOOK — ALL 16 DISHES', 640, 116, 26, INK, 800, 'center');
  DISHES.forEach((d, i) => {
    const x = 220 + (i % 4) * 220, y = 140 + Math.floor(i / 4) * 140;
    rr(ctx, x, y, 200, 132, 10); ctx.fillStyle = '#fff8ea'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    drawDishIcon(ctx, d.id, x + 100, y + 42, 0.9);
    text(ctx, d.name, x + 100, y + 80, 13, INK, 800, 'center');
    text(ctx, d.station + ' · ' + d.chops + ' CHOPS · ' + d.cook + 's · ' + d.points + ' PTS', x + 100, y + 98, 10, '#6a5a44', 800, 'center');
    // Short names, narrow Georgia, split over two lines so the whole
    // plate order fits inside the card.
    const shortName = (ing) => (ing === 'paper' ? 'PAPER' : ing === 'noodle' ? 'NOODLE' : ingredientName(ing));
    const seq = d.plate.map(shortName);
    ctx.save();
    ctx.font = '700 9px Georgia, "Times New Roman", serif'; ctx.fillStyle = RED; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('PLATE: ' + seq.slice(0, 3).join(' → '), x + 100, y + 112);
    if (seq.length > 3) ctx.fillText(seq.slice(3).join(' → '), x + 100, y + 124);
    ctx.restore();
  });
  text(ctx, 'CLICK ANYWHERE TO CLOSE · ' + state.dishesServed.length + '/16 SERVED', 640, 700, 13, INK, 800, 'center');
  state.hotspots.push({ x: 0, y: 0, w: W, h: H, action: 'close-overlay', label: 'Close the recipe book' });
}

export function drawHowtoOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(20,10,40,0.6)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 120, 700, 560);
  text(ctx, 'HOW TO PLAY', 640, 160, 30, INK, 800, 'center');
  const lines = [
    '1. CLICK A TICKET on the order board to take an order.',
    '2. CHOP on the chopping board (click, or Space).',
    '3. COOK at the right station: POT, GRILL, WOK or DRIP.',
    '4. PLATE by clicking the ingredient bowls IN ORDER.',
    '5. SERVE at the pass (click, or Enter) before the timer runs out.',
    '',
    'Perfect plates raise the car mood and your combo.',
    'Consecutive perfect serves raise ROLLING BOIL ×1 → ×8.',
    'A walkout resets the combo and drops the mood.',
    'The LADLE serves soup. The GOLDEN TICKET unlocks the VIP table —',
    'the critic pays triple. Lose if mood hits 0 or 6 guests walk out.',
    '',
    'Win: reach Sài Gòn after leg 7 with the car still smiling.',
  ];
  ctx.save();
  ctx.font = '700 16px Georgia, serif'; ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  lines.forEach((l, i) => ctx.fillText(l, 320, 196 + i * 30));
  ctx.restore();
  text(ctx, 'CLICK ANYWHERE TO CLOSE', 640, 650, 13, INK, 800, 'center');
  state.hotspots.push({ x: 0, y: 0, w: W, h: H, action: 'close-overlay', label: 'Close How to Play' });
}

// ---- signature overlay: the ROLLING BOIL mechanic, isolated mid-flow ----
export function drawSignatureOverlay(ctx, state) {
  // Everything lives where nothing it must not cover sits: the state
  // panel across the window sky, the click chain + headline over the
  // counter's empty top band, the ladder in the gap right of the
  // inventory. The dialogue strip, the plating strip and the inventory
  // strip stay uncovered.
  // Mai remembers — as a 2-row state panel, from the run's own numbers.
  panel(ctx, 16, 74, 700, 56, CREAM, RED, 3);
  text(ctx, 'MAI REMEMBERS', 36, 90, 11, RED);
  text(ctx, 'STREAK ' + state.bestStreak + ' PLATES · CRITIC VERDICT ' + (state.dialogueMemory.criticServed ? '★★★' : '—'), 36, 108, 14, INK, 800, 'left');
  text(ctx, 'LAST SERVED: ' + (state.lastServed || '—') + ' · TIP PAID: ' + (state.lastTipPaid ? 'YES' : 'NO'), 36, 126, 12, '#6a5a44', 800, 'left');
  // The click chain, named with its numbers — the point-and-click thesis.
  panel(ctx, 240, 322, 800, 34, NAVY, GOLD, 3);
  text(ctx, 'CLICK: CHOP ×3 → LADLE → PLATE ×5 → SERVE', 640, 340, 19, '#f7efdb', 800, 'center');
  // Giant combo meter in the middle of the scene, above the stations.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 6;
  ctx.font = '900 56px Arial Black, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 12; ctx.strokeStyle = '#1d2a4a';
  ctx.strokeText('ROLLING BOIL! ×8', W / 2, 388);
  ctx.fillStyle = GOLD; ctx.fillText('ROLLING BOIL! ×8', W / 2, 388);
  ctx.restore();
  text(ctx, 'COMBO ×8 (MAX) — 8 PERFECT PLATES IN A ROW, EVERY PLATE AFTER PAYS ×8', W / 2, 420, 13, '#fff3c4', 800, 'center');
  // Combo ladder: ×1 to ×8 with the current rung lit, in the gap right
  // of the inventory strip (the play frame's own status line is hidden
  // in signature mode so the ladder owns that row).
  for (let i = 1; i <= 8; i++) {
    const x = 560 + (i - 1) * 68;
    rr(ctx, x, 704, 62, 36, 8);
    ctx.fillStyle = i <= state.combo ? (i === 8 ? RED : GOLD) : '#d8cdb2'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, '×' + i, x + 31, 723, 16, i <= state.combo ? (i === 8 ? '#f7efdb' : INK) : '#6a5a44', 800, 'center');
  }
}
