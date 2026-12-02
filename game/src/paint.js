// Sunpatch Garden — everything the player sees, drawn on one canvas.
// Layout: a header, a 6x4 bed of garden plots on the left, and a sidebar on
// the right with the seed shop, the harvest basket and the season calendar.
// The watering can rides along with the mouse while the water tool is out.

import {
  CROPS, PLOT_COLS, PLOT_ROWS, YEAR_DAYS, cropById, dayInSeason,
  seasonOfDay, sellPrice,
} from './crops.js';
import {
  ENERGY_MAX, basketCount, basketWorth, isRipe, stageOf,
} from './garden.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

const PLOT_X = 24;
const PLOT_Y = 84;
const PLOT_W = 122;
const PLOT_H = 112;
const GAP_X = 8;
const GAP_Y = 10;

const SIDE_X = 812;
const SIDE_W = 452;

const SOIL = '#7a5230';
const SOIL_WET = '#5d3c22';
const SOIL_EDGE = '#4a2f1c';
const GRASS = '#69a84f';

/** Where plot `i` sits on the canvas. */
export function plotRect(i) {
  const col = i % PLOT_COLS;
  const row = Math.floor(i / PLOT_COLS);
  return {
    x: PLOT_X + col * (PLOT_W + GAP_X),
    y: PLOT_Y + row * (PLOT_H + GAP_Y),
    w: PLOT_W,
    h: PLOT_H,
  };
}

/** Which plot (if any) a point is over. */
export function plotAt(x, y) {
  for (let i = 0; i < PLOT_COLS * PLOT_ROWS; i++) {
    const r = plotRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = '600', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function cloudPuff(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, s, 0, Math.PI * 2);
  ctx.arc(x + s * 0.9, y - s * 0.35, s * 0.75, 0, Math.PI * 2);
  ctx.arc(x + s * 1.8, y, s * 0.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawSky(ctx, state, t) {
  const season = seasonOfDay(state.day);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, season.sky);
  grad.addColorStop(1, '#e8f3d8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Drifting clouds.
  const drift = (t * 6) % (VIEW_W + 240);
  cloudPuff(ctx, VIEW_W - drift, 34, 16, 'rgba(255,255,255,0.85)');
  cloudPuff(ctx, 300 - drift * 0.6, 52, 12, 'rgba(255,255,255,0.6)');
  // Rain streaks on a rainy day.
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(90,140,200,0.55)';
    ctx.lineWidth = 2;
    for (let k = 0; k < 26; k++) {
      const rx = (k * 53 + t * 90) % VIEW_W;
      const ry = (k * 97 + t * 260) % VIEW_H;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
      ctx.stroke();
    }
  }
}

function drawHeader(ctx, state) {
  ctx.fillStyle = 'rgba(46,74,32,0.92)';
  ctx.fillRect(0, 0, VIEW_W, 64);
  text(ctx, '🌻 Sunpatch Garden', 20, 33, 26, '#fff8e1', '800');
  const season = seasonOfDay(state.day);
  text(ctx, `Year ${state.year} · Day ${state.day} of ${YEAR_DAYS}`, 330, 26, 17, '#ffe9a8');
  text(ctx, `${season.name} · day ${dayInSeason(state.day)} of 7`, 330, 46, 14, '#cfe8b0');
  const weatherLabel = { sun: '☀ Sunny', cloud: '☁ Cloudy', rain: '🌧 Rainy' }[state.weather];
  text(ctx, weatherLabel, 620, 33, 17, '#ffffff');
  text(ctx, `🪙 ${state.coins} coins`, 800, 33, 18, '#ffd94d', '800');
  text(ctx, `⚡ ${state.energy}/${ENERGY_MAX} energy`, 960, 33, 18, '#bfe8ff', '800');
  text(ctx, `Score ${state.coins + state.picked * 2 + state.planted}`, 1120, 33, 15, '#ffffff');
  // A small sun (a pale disc in winter) at the far right of the header.
  ctx.fillStyle = season.id === 'winter' ? '#e8eef2' : '#ffd94d';
  ctx.beginPath();
  ctx.arc(1252, 32, 12, 0, Math.PI * 2);
  ctx.fill();
}

function drawSprout(ctx, cx, baseY, crop, stage, t) {
  const sway = Math.sin(t * 2 + cx * 0.05) * 1.5;
  if (stage === 1) {
    ctx.fillStyle = crop.leaf;
    for (const dx of [-7, 7]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, baseY - 6, 6, 3, dx > 0 ? 0.5 : -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.arc(cx - 9, baseY - 2, 2.5, 0, Math.PI * 2);
    ctx.arc(cx + 9, baseY - 2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const height = stage === 2 ? 16 : stage === 3 ? 26 : stage === 4 ? 34 : 40;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway, baseY - height * 0.6, cx + sway * 1.4, baseY - height);
  ctx.stroke();
  const leaves = stage >= 3 ? 4 : 2;
  ctx.fillStyle = crop.leaf;
  for (let k = 0; k < leaves; k++) {
    const ang = (k / leaves) * Math.PI * 2 + 0.6;
    const lx = cx + Math.cos(ang) * 14;
    const ly = baseY - height * 0.55 + Math.sin(ang) * 8;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 11, 5, ang, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 4) {
    ctx.fillStyle = crop.accent;
    for (const dx of [-10, 10]) {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY - height - 4, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (stage === 5) drawFruit(ctx, crop, cx, baseY, height, t);
}

function drawFruit(ctx, crop, cx, baseY, height, t) {
  const bob = Math.sin(t * 3 + cx) * 1.2;
  ctx.fillStyle = crop.body;
  if (crop.id === 'carrot') {
    ctx.beginPath();
    ctx.moveTo(cx - 9, baseY - 14);
    ctx.lineTo(cx + 9, baseY - 14);
    ctx.lineTo(cx, baseY + 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 5, baseY - 6);
    ctx.lineTo(cx + 5, baseY - 6);
    ctx.moveTo(cx - 3, baseY + 1);
    ctx.lineTo(cx + 3, baseY + 1);
    ctx.stroke();
  } else if (crop.id === 'sunflower') {
    ctx.beginPath();
    ctx.arc(cx, baseY - height - 8 + bob, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.accent;
    ctx.beginPath();
    ctx.arc(cx, baseY - height - 8 + bob, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(
        cx + Math.cos(a) * 20, baseY - height - 8 + bob + Math.sin(a) * 20,
        6, 3, a, 0, Math.PI * 2,
      );
      ctx.fill();
    }
  } else if (crop.id === 'pumpkin') {
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 2 + bob, 20, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 15 + bob);
    ctx.quadraticCurveTo(cx - 4, baseY - 2 + bob, cx, baseY + 11 + bob);
    ctx.stroke();
  } else {
    // Strawberry and tomato: round fruit hanging in a cluster.
    const spots = crop.id === 'strawberry'
      ? [[-12, -8], [8, -12], [0, 2]]
      : [[-11, -6], [10, -10], [2, 4]];
    for (const [dx, dy] of spots) {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY - height * 0.4 + dy + bob, crop.id === 'strawberry' ? 7 : 8, 0, Math.PI * 2);
      ctx.fill();
    }
    if (crop.id === 'strawberry') {
      ctx.fillStyle = '#fff';
      for (const [dx, dy] of spots) {
        ctx.fillRect(cx + dx - 1, baseY - height * 0.4 + dy - 1 + bob, 2, 2);
      }
    }
  }
}

function drawWeedTuft(ctx, cx, baseY, t) {
  ctx.strokeStyle = '#2e6b1e';
  ctx.lineWidth = 3;
  const sway = Math.sin(t * 2.4 + cx) * 2;
  for (const dx of [-12, -4, 4, 12]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, baseY);
    ctx.quadraticCurveTo(cx + dx + sway, baseY - 14, cx + dx * 1.6 + sway * 2, baseY - 24);
    ctx.stroke();
  }
  ctx.fillStyle = '#2e6b1e';
  ctx.beginPath();
  ctx.arc(cx, baseY - 26, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlot(ctx, state, i, ui, t) {
  const r = plotRect(i);
  const plot = state.plots[i];
  const hovered = ui.hoverPlot === i;
  const stage = stageOf(plot);
  // Soil.
  ctx.fillStyle = plot.watered ? SOIL_WET : SOIL;
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.strokeStyle = hovered ? '#ffd94d' : SOIL_EDGE;
  ctx.lineWidth = hovered ? 4 : 2;
  ctx.stroke();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (const fy of [r.y + 30, r.y + 60, r.y + 90]) {
    ctx.beginPath();
    ctx.moveTo(r.x + 10, fy);
    ctx.lineTo(r.x + r.w - 10, fy);
    ctx.stroke();
  }
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 18;
  if (plot.crop) {
    const crop = cropById(plot.crop);
    if (isRipe(plot)) {
      const pulse = 0.5 + Math.sin(t * 3) * 0.2;
      ctx.fillStyle = `rgba(255,217,77,${pulse * 0.45})`;
      roundRect(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 10);
      ctx.fill();
    }
    drawSprout(ctx, cx, baseY, crop, stage, t);
    text(ctx, crop.name, cx, r.y + 16, 13, '#fff8e1', '700', 'center');
    if (isRipe(plot)) {
      text(ctx, 'RIPE!', cx, r.y + 34, 12, '#ffd94d', '800', 'center');
    } else {
      const dots = '●'.repeat(plot.growth) + '○'.repeat(crop.days - plot.growth);
      text(ctx, dots, cx, r.y + 34, 11, '#ffe9a8', '600', 'center');
    }
  } else {
    text(ctx, 'empty bed', cx, r.y + r.h / 2 - 6, 13, 'rgba(255,248,225,0.55)', '600', 'center');
  }
  if (plot.weed) {
    drawWeedTuft(ctx, cx - 34, baseY, t);
    text(ctx, 'WEED!', r.x + 8, r.y + 16, 11, '#c8f0a0', '800');
  }
  if (plot.watered) {
    text(ctx, '💧', r.x + r.w - 16, r.y + 16, 14, '#fff', '600', 'center');
  }
}

function drawShop(ctx, state, ui) {
  const x = SIDE_X;
  const y = 76;
  const w = SIDE_W;
  const h = 220;
  ctx.fillStyle = 'rgba(255,251,240,0.94)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '🌱 Seed Shop — click a packet to buy (1–5)', x + 16, y + 20, 15, '#5a3d1e', '800');
  CROPS.forEach((crop, k) => {
    const rowY = y + 44 + k * 34;
    const selected = ui.tool === `seed:${crop.id}`;
    if (selected) {
      ctx.fillStyle = '#ffe9a8';
      roundRect(ctx, x + 8, rowY - 15, w - 16, 30, 8);
      ctx.fill();
    }
    ctx.fillStyle = crop.body;
    ctx.beginPath();
    ctx.arc(x + 28, rowY, 9, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, x + 46, rowY, 15, '#3a2a12', '700');
    text(ctx, `${crop.days}d · fav ${crop.fav}`, x + 150, rowY, 13, '#7a5a34');
    text(ctx, `seed ${crop.seed}🪙 · sells ${crop.sell}🪙`, x + 268, rowY, 13, '#7a5a34');
    text(ctx, `x${state.seeds[crop.id]}`, x + w - 26, rowY, 15, '#3a2a12', '800', 'right');
  });
  text(ctx, 'Favourite season: grows 2× and sells for 1.5×.', x + 16, y + h - 12, 12, '#8a6a42');
}

function drawBasket(ctx, state) {
  const x = SIDE_X;
  const y = 308;
  const w = SIDE_W;
  const h = 116;
  ctx.fillStyle = 'rgba(255,251,240,0.94)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '🧺 Harvest Basket', x + 16, y + 20, 15, '#5a3d1e', '800');
  const items = CROPS.filter((c) => state.basket[c.id] > 0);
  if (items.length === 0) {
    text(ctx, 'Empty — pick ripe crops to fill it, then press S to sell.', x + 16, y + 52, 13, '#8a6a42');
  } else {
    // Lay the basket out left to right, wrapping onto a second row so a
    // full harvest never runs off the panel's edge.
    let bx = x + 16;
    let rowY = y + 50;
    for (const crop of items) {
      const label = `${crop.name} x${state.basket[crop.id]}`;
      const width = 24 + ctx.measureText(label).width + 18;
      if (bx + width > x + w - 16 && bx > x + 16) {
        bx = x + 16;
        rowY += 24;
      }
      ctx.fillStyle = crop.body;
      ctx.beginPath();
      ctx.arc(bx + 10, rowY, 9, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, label, bx + 24, rowY, 14, '#3a2a12', '700');
      bx += width;
    }
    text(ctx, `Worth ${basketWorth(state)} coins — press S to sell`, x + 16, rowY + 30, 13, '#2f7d32', '700');
  }
  text(ctx, `${basketCount(state)} picked · ${state.sold} sold · ${state.earned} coins earned`, x + w - 16, y + 20, 12, '#8a6a42', '600', 'right');
}

function drawCalendar(ctx, state) {
  const x = SIDE_X;
  const y = 436;
  const w = SIDE_W;
  const h = 268;
  ctx.fillStyle = 'rgba(255,251,240,0.94)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '📅 Season Calendar — 28 days, 4 seasons', x + 16, y + 20, 15, '#5a3d1e', '800');
  const cellW = 58;
  const cellH = 44;
  const ox = x + 16;
  const oy = y + 44;
  for (let d = 1; d <= YEAR_DAYS; d++) {
    const season = seasonOfDay(d);
    const col = (d - 1) % 7;
    const row = Math.floor((d - 1) / 7);
    const cx = ox + col * (cellW + 4);
    const cy = oy + row * (cellH + 6);
    ctx.fillStyle = season.tint;
    roundRect(ctx, cx, cy, cellW, cellH, 8);
    ctx.fill();
    if (d < state.day || state.over) {
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      roundRect(ctx, cx, cy, cellW, cellH, 8);
      ctx.fill();
    }
    if (d === state.day && !state.over) {
      ctx.strokeStyle = '#d9382b';
      ctx.lineWidth = 3;
      roundRect(ctx, cx, cy, cellW, cellH, 8);
      ctx.stroke();
    }
    text(ctx, `${d}`, cx + cellW / 2, cy + 15, 14, '#2c1e0e', '800', 'center');
    text(ctx, season.short, cx + cellW / 2, cy + 31, 10, '#2c1e0e', '600', 'center');
    if (season.id === 'winter') {
      text(ctx, '❄', cx + cellW - 12, cy + 12, 11, '#fff', '600', 'center');
    }
  }
  // Rain forecast dots.
  for (let d = 1; d <= YEAR_DAYS; d++) {
    if (d < state.day) continue;
    const col = (d - 1) % 7;
    const row = Math.floor((d - 1) / 7);
    const cx = ox + col * 62;
    const cy = oy + row * 50;
    if (state.weather === 'rain' && d === state.day) {
      text(ctx, '🌧', cx + 46, cy + 12, 11, '#fff', '600', 'center');
    }
  }
  text(ctx, 'Winter: nothing grows. Rain waters beds for free.', x + 16, y + h - 12, 12, '#8a6a42');
}

function drawToolbar(ctx, state, ui) {
  const y = 584;
  ctx.fillStyle = 'rgba(46,74,32,0.92)';
  roundRect(ctx, 16, y, 780, 120, 14);
  ctx.fill();
  const tools = [
    { id: 'water', label: '💧 Water (C)', hint: 'water a bed' },
    { id: 'harvest', label: '🧺 Harvest (H)', hint: 'pick ripe crops' },
    { id: 'weed', label: '🌿 Weed (X)', hint: 'pull a weed' },
  ];
  let bx = 32;
  for (const tool of tools) {
    const selected = ui.tool === tool.id;
    ctx.fillStyle = selected ? '#ffd94d' : 'rgba(255,255,255,0.14)';
    roundRect(ctx, bx, y + 14, 150, 40, 10);
    ctx.fill();
    text(ctx, tool.label, bx + 75, y + 34, 15, selected ? '#3a2a12' : '#fff8e1', '800', 'center');
    bx += 162;
  }
  // End day button.
  ctx.fillStyle = '#e07840';
  roundRect(ctx, 530, y + 14, 150, 40, 10);
  ctx.fill();
  text(ctx, '🌙 End Day (Space)', 605, y + 34, 15, '#fff', '800', 'center');
  // Sell button.
  ctx.fillStyle = '#2f7d32';
  roundRect(ctx, 530, y + 64, 150, 40, 10);
  ctx.fill();
  text(ctx, `💰 Sell Basket (S)`, 605, y + 84, 15, '#fff', '800', 'center');
  text(ctx, 'Keys: 1–5 seeds · C water · H harvest · X weed · Space end day · S sell · N new year', 32, y + 92, 13, '#d8e8c0');
  // Message line.
  text(ctx, state.message, 32, y + 108, 13, '#ffe9a8');
  // Watering can in hand, resting on the toolbar when the water tool is out.
  if (ui.tool === 'water') drawCan(ctx, 730, y + 40, 1, 0);
}

/** A little watering can, drawn in code. */
export function drawCan(ctx, x, y, scale, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#4a90c2';
  roundRect(ctx, -22, -14, 44, 28, 8);
  ctx.fill();
  ctx.strokeStyle = '#2f6b96';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Spout.
  ctx.strokeStyle = '#4a90c2';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(20, -6);
  ctx.lineTo(38, -22);
  ctx.stroke();
  ctx.fillStyle = '#7fb2d9';
  ctx.beginPath();
  ctx.arc(40, -24, 6, 0, Math.PI * 2);
  ctx.fill();
  // Handle.
  ctx.strokeStyle = '#2f6b96';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-24, 0, 12, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

function drawOverlay(ctx, state) {
  if (!state.over) return;
  ctx.fillStyle = 'rgba(30,40,20,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fffbe8';
  roundRect(ctx, 340, 150, 600, 380, 20);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, '🎉 Year Complete!', 640, 210, 34, '#5a3d1e', '800', 'center');
  text(ctx, `Year ${state.year} · ${YEAR_DAYS} days of sun, rain and mud`, 640, 256, 16, '#7a5a34', '600', 'center');
  const rows = [
    ['Coins in pocket', `${state.coins}`],
    ['Crops planted', `${state.planted}`],
    ['Crops picked', `${state.picked}`],
    ['Harvest sold', `${state.sold} for ${state.earned} coins`],
    ['Final score', `${state.coins + state.picked * 2 + state.planted}`],
  ];
  rows.forEach(([label, value], k) => {
    const ry = 300 + k * 34;
    text(ctx, label, 420, ry, 16, '#3a2a12', '600');
    text(ctx, value, 860, ry, 16, '#2f7d32', '800', 'right');
  });
  text(ctx, 'Press N to start a new year', 640, 490, 16, '#d9382b', '800', 'center');
}

/** Draw the whole game. `ui` carries the tool, hover and mouse for the cursor. */
export function drawGame(ctx, state, ui, t) {
  drawSky(ctx, state, t);
  // Grass strip behind the beds.
  ctx.fillStyle = GRASS;
  roundRect(ctx, 12, 72, 788, 504, 16);
  ctx.fill();
  drawHeader(ctx, state);
  for (let i = 0; i < PLOT_COLS * PLOT_ROWS; i++) drawPlot(ctx, state, i, ui, t);
  drawShop(ctx, state, ui);
  drawBasket(ctx, state);
  drawCalendar(ctx, state);
  drawToolbar(ctx, state, ui);
  // The watering can follows the mouse while the water tool is out.
  if (ui.tool === 'water' && ui.mouse) {
    drawCan(ctx, ui.mouse.x, ui.mouse.y - 8, 1, -0.25);
    if (ui.drops > 0) {
      ctx.fillStyle = '#7fb2d9';
      for (let k = 0; k < 5; k++) {
        const dx = 34 + k * 4;
        const dy = -18 + ((t * 60 + k * 13) % 40);
        ctx.beginPath();
        ctx.arc(ui.mouse.x + dx, ui.mouse.y + dy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  drawOverlay(ctx, state);
}
