// Sunpatch Garden — demo scenes for screenshots.
// ?shot=1..4 drops the player into a fixed, hand-arranged garden so each
// screenshot shows the game at a different moment of the year. Nothing here
// is random: the same shot always shows the same garden.

import { CROPS } from './crops.js';

/** Put one plot into a scene: [index, cropId, growth, watered, weed]. */
function layOut(state, rows) {
  for (const [i, crop, growth, watered, weed] of rows) {
    const plot = state.plots[i];
    plot.crop = crop;
    plot.growth = growth;
    plot.watered = !!watered;
    plot.weed = !!weed;
  }
}

function stockSeeds(state, seeds) {
  for (const c of CROPS) state.seeds[c.id] = seeds[c.id] ?? 0;
}

function stockBasket(state, basket) {
  for (const c of CROPS) state.basket[c.id] = basket[c.id] ?? 0;
}

const SCENES = {
  1: (state, ui) => {
    state.day = 3;
    state.weather = 'sun';
    state.coins = 47;
    state.energy = 9;
    stockSeeds(state, { carrot: 2, strawberry: 3, tomato: 1, sunflower: 2, pumpkin: 1 });
    stockBasket(state, { carrot: 2, strawberry: 1 });
    layOut(state, [
      [0, 'carrot', 2, true, false],
      [1, 'strawberry', 1, true, false],
      [2, 'tomato', 2, true, false],
      [3, 'pumpkin', 4, true, false],
      [4, 'carrot', 0, false, false],
      [5, 'sunflower', 2, true, false],
      [6, 'strawberry', 3, false, false],
      [7, 'carrot', 1, true, false],
      [9, 'sunflower', 3, false, false],
      [10, 'pumpkin', 2, true, false],
      [11, 'tomato', 3, true, false],
      [12, 'carrot', 2, false, false],
      [13, 'strawberry', 2, true, false],
      [14, 'sunflower', 0, false, false],
      [15, 'pumpkin', 5, false, false],
      [16, 'carrot', 1, false, false],
      [17, 'tomato', 4, false, false],
      [18, 'strawberry', 0, false, false],
      [19, 'sunflower', 1, true, false],
      [20, 'pumpkin', 3, true, false],
      [21, 'carrot', 2, false, false],
      [22, 'tomato', 1, true, false],
      [23, 'strawberry', 3, false, false],
    ]);
    state.plots[8].weed = true;
    state.planted = 21;
    state.picked = 3;
    ui.tool = 'water';
    ui.mouse = { x: 200, y: 260 };
    state.message = 'Day 3 — the first carrots are ripe! Water the thirsty beds.';
  },
  2: (state, ui) => {
    state.day = 10;
    state.weather = 'cloud';
    state.coins = 86;
    state.energy = 7;
    stockSeeds(state, { carrot: 5, strawberry: 2, tomato: 4, sunflower: 3, pumpkin: 2 });
    stockBasket(state, { carrot: 4, strawberry: 3, tomato: 2 });
    layOut(state, [
      [0, 'strawberry', 3, true, false],
      [1, 'tomato', 4, true, false],
      [2, 'strawberry', 2, true, false],
      [3, 'tomato', 3, false, false],
      [4, 'sunflower', 3, false, false],
      [5, 'strawberry', 1, true, false],
      [6, 'tomato', 2, true, false],
      [7, 'sunflower', 2, true, false],
      [8, 'carrot', 2, false, false],
      [9, 'tomato', 4, false, false],
      [10, 'strawberry', 3, true, false],
      [11, 'sunflower', 1, true, false],
      [12, 'carrot', 1, true, false],
      [13, 'tomato', 1, false, false],
      [14, 'strawberry', 0, false, false],
      [15, 'sunflower', 3, false, false],
      [16, 'tomato', 4, true, false],
      [17, 'carrot', 2, false, false],
      [18, 'strawberry', 2, true, false],
      [19, 'tomato', 3, true, false],
      [20, 'sunflower', 0, false, false],
      [21, 'strawberry', 3, false, false],
      [22, 'tomato', 2, true, false],
      [23, 'carrot', 0, false, false],
    ]);
    state.planted = 38;
    state.picked = 9;
    state.earned = 41;
    ui.tool = 'harvest';
    ui.mouse = { x: 420, y: 200 };
    state.message = 'Day 10 — summer berries everywhere. Pick the ripe ones!';
  },
  3: (state, ui) => {
    state.day = 18;
    state.weather = 'rain';
    state.coins = 132;
    state.energy = 11;
    stockSeeds(state, { carrot: 3, strawberry: 1, tomato: 2, sunflower: 4, pumpkin: 3 });
    stockBasket(state, { pumpkin: 2, sunflower: 4, tomato: 3, carrot: 2 });
    layOut(state, [
      [0, 'pumpkin', 5, false, false],
      [1, 'sunflower', 3, false, false],
      [2, 'pumpkin', 4, false, false],
      [3, 'tomato', 4, false, false],
      [4, 'pumpkin', 3, false, false],
      [5, 'sunflower', 2, false, false],
      [6, 'pumpkin', 5, false, false],
      [7, 'tomato', 2, false, false],
      [8, 'sunflower', 3, false, false],
      [9, 'pumpkin', 2, false, false],
      [10, 'tomato', 4, false, false],
      [11, 'sunflower', 1, false, false],
      [12, 'pumpkin', 4, false, false],
      [13, 'carrot', 2, false, false],
      [14, 'pumpkin', 5, false, false],
      [15, 'sunflower', 3, false, false],
      [16, 'tomato', 3, false, false],
      [17, 'pumpkin', 1, false, false],
      [18, 'sunflower', 2, false, false],
      [19, 'carrot', 1, false, false],
      [20, 'pumpkin', 5, false, false],
      [21, 'sunflower', 3, false, false],
      [22, 'tomato', 4, false, false],
      [23, 'pumpkin', 3, false, false],
    ]);
    state.plots[5].weed = true;
    state.planted = 61;
    state.picked = 22;
    state.earned = 96;
    ui.tool = 'water';
    ui.mouse = { x: 640, y: 300 };
    ui.drops = 30;
    state.message = 'Day 18 — autumn rain! The beds water themselves today.';
  },
  4: (state, ui) => {
    state.day = 21;
    state.weather = 'sun';
    state.coins = 168;
    state.energy = 12;
    stockSeeds(state, { carrot: 6, strawberry: 4, tomato: 3, sunflower: 5, pumpkin: 4 });
    stockBasket(state, { pumpkin: 4, sunflower: 5, tomato: 4, strawberry: 3, carrot: 6 });
    layOut(state, [
      [0, 'pumpkin', 5, true, false],
      [1, 'pumpkin', 5, true, false],
      [2, 'sunflower', 3, true, false],
      [3, 'pumpkin', 4, true, false],
      [4, 'sunflower', 3, true, false],
      [5, 'tomato', 4, true, false],
      [6, 'pumpkin', 5, true, false],
      [7, 'strawberry', 3, true, false],
      [8, 'sunflower', 3, true, false],
      [9, 'pumpkin', 3, true, false],
      [10, 'tomato', 4, true, false],
      [11, 'strawberry', 2, true, false],
      [12, 'pumpkin', 5, true, false],
      [13, 'carrot', 2, true, false],
      [14, 'sunflower', 3, true, false],
      [15, 'pumpkin', 4, true, false],
      [16, 'tomato', 3, true, false],
      [17, 'strawberry', 3, true, false],
      [18, 'pumpkin', 5, true, false],
      [19, 'carrot', 1, true, false],
      [20, 'sunflower', 2, true, false],
      [21, 'pumpkin', 5, true, false],
      [22, 'tomato', 4, true, false],
      [23, 'strawberry', 3, true, false],
    ]);
    state.planted = 84;
    state.picked = 31;
    state.earned = 154;
    state.sold = 12;
    ui.tool = 'seed:pumpkin';
    ui.mouse = { x: 90, y: 500 };
    state.message = 'Day 21 — the autumn harvest is in! Sell the basket before winter.';
  },
};

/** Apply demo scene `n` (1..4) to a fresh state. Returns true when applied. */
export function applyScene(state, ui, n) {
  const scene = SCENES[n];
  if (!scene) return false;
  scene(state, ui);
  return true;
}
