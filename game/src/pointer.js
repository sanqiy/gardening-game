// Sunpatch Garden — mouse and keyboard.
// Clicking a bed applies the current tool; clicking a shop row buys a seed
// and arms it; the toolbar buttons switch tools and end the day.

import { CROPS } from './crops.js';
import {
  buyPacket, closeDay, pickCrop, sellBasket, sowSeed, sprinkle,
  startNewYear, yankWeed,
} from './garden.js';
import { plotAt } from './paint.js';

/** The player's current tool: 'seed:<id>', 'water', 'harvest' or 'weed'. */
export function freshUi() {
  return {
    tool: 'seed:carrot',
    hoverPlot: -1,
    mouse: { x: 640, y: 360 },
    drops: 0,
    lastAction: '',
  };
}

function shopRowAt(x, y) {
  // Mirrors the shop layout in paint.js: rows start at y=76+44, 34px apart.
  if (x < 812 || x > 1264) return -1;
  const rel = y - (76 + 44);
  if (rel < -15 || rel > CROPS.length * 34 - 15) return -1;
  const k = Math.floor((rel + 15) / 34);
  return k >= 0 && k < CROPS.length ? k : -1;
}

function toolbarHit(x, y) {
  if (y < 598 || y > 638) return null;
  if (x >= 32 && x < 182) return 'water';
  if (x >= 194 && x < 344) return 'harvest';
  if (x >= 356 && x < 506) return 'weed';
  if (x >= 530 && x < 680) return 'endday';
  return null;
}

function sellButtonHit(x, y) {
  return x >= 530 && x < 680 && y >= 648 && y < 688;
}

/** Apply the current tool to a plot; returns a short sound name or ''. */
export function useToolOnPlot(state, ui, i) {
  if (i < 0) return '';
  if (ui.tool.startsWith('seed:')) {
    const ok = sowSeed(state, i, ui.tool.slice(5));
    return ok ? 'plant' : 'error';
  }
  if (ui.tool === 'water') {
    const ok = sprinkle(state, i);
    if (ok) ui.drops = 30;
    return ok ? 'water' : 'error';
  }
  if (ui.tool === 'harvest') {
    const got = pickCrop(state, i);
    return got ? 'pick' : 'error';
  }
  if (ui.tool === 'weed') {
    const ok = yankWeed(state, i);
    return ok ? 'weed' : 'error';
  }
  return '';
}

/** Wire mouse + keyboard to the canvas. `sfx` plays a named sound. */
export function attachControls(canvas, state, ui, sfx) {
  const toLocal = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  canvas.addEventListener('mousemove', (e) => {
    const p = toLocal(e);
    ui.mouse = p;
    ui.hoverPlot = plotAt(p.x, p.y);
  });

  canvas.addEventListener('click', (e) => {
    const p = toLocal(e);
    ui.mouse = p;
    sfx.ensure();
    // Shop first: buy a seed and arm it.
    const row = shopRowAt(p.x, p.y);
    if (row >= 0) {
      const crop = CROPS[row];
      if (buyPacket(state, crop.id)) {
        ui.tool = `seed:${crop.id}`;
        sfx.play('coin');
      } else {
        sfx.play('error');
      }
      return;
    }
    const hit = toolbarHit(p.x, p.y);
    if (hit === 'endday') {
      if (closeDay(state)) sfx.play('day');
      return;
    }
    if (hit) {
      ui.tool = hit;
      sfx.play('click');
      return;
    }
    if (sellButtonHit(p.x, p.y)) {
      if (sellBasket(state) > 0) sfx.play('coin');
      else sfx.play('error');
      return;
    }
    const plot = plotAt(p.x, p.y);
    if (plot >= 0) {
      const sound = useToolOnPlot(state, ui, plot);
      if (sound) sfx.play(sound);
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k >= '1' && k <= '5') {
      const crop = CROPS[Number(k) - 1];
      if (crop) {
        ui.tool = `seed:${crop.id}`;
        state.message = `${crop.name} seeds ready — click a bed to sow.`;
        sfx.ensure();
        sfx.play('click');
      }
      return;
    }
    if (k === 'c') { ui.tool = 'water'; sfx.play('click'); }
    else if (k === 'h') { ui.tool = 'harvest'; sfx.play('click'); }
    else if (k === 'x') { ui.tool = 'weed'; sfx.play('click'); }
    else if (k === ' ') {
      e.preventDefault();
      if (closeDay(state)) sfx.play('day');
    } else if (k === 's') {
      if (sellBasket(state) > 0) sfx.play('coin');
      else sfx.play('error');
    } else if (k === 'n') {
      if (startNewYear(state)) sfx.play('day');
    } else if (k === 'm') {
      state.muted = !state.muted;
      state.message = state.muted ? 'Sound off (M to turn back on).' : 'Sound on.';
    }
  });
}
