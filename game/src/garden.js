// Sunpatch Garden — the garden itself: state, weather and every rule.
// A plot holds one crop (or nothing), how far it has grown, whether it was
// watered today and whether a weed has moved in. Days roll forward with
// closeDay(); the year ends after day 28 and startNewYear() begins again.

import {
  CROPS, PLOT_COUNT, YEAR_DAYS, cropById, dailyGrowth, growsToday,
  sellPrice,
} from './crops.js';

export const ENERGY_MAX = 12;
export const START_COINS = 30;
export const WEED_CHANCE = 0.12;

/** A small deterministic hash: same day, same weather, every playthrough. */
export function hashDay(day, salt) {
  let h = (day * 2654435761 + salt * 40503) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519) >>> 0;
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/** The weather on a day: 'sun', 'cloud' or 'rain'. Rain waters every plot. */
export function weatherFor(day) {
  const r = hashDay(day, 7);
  if (r < 0.24) return 'rain';
  if (r < 0.40) return 'cloud';
  return 'sun';
}

function emptyPlot() {
  return { crop: null, growth: 0, watered: false, weed: false, ripeDays: 0 };
}

/** A brand-new garden: day 1 of spring, a few carrot seeds in the pocket. */
export function freshPatch() {
  const seeds = {};
  const basket = {};
  for (const c of CROPS) {
    seeds[c.id] = 0;
    basket[c.id] = 0;
  }
  seeds.carrot = 4;
  return {
    year: 1,
    day: 1,
    coins: START_COINS,
    energy: ENERGY_MAX,
    seeds,
    basket,
    plots: Array.from({ length: PLOT_COUNT }, emptyPlot),
    weather: weatherFor(1),
    message: 'Welcome to Sunpatch Garden! Pick a seed packet, then click a bed to sow.',
    muted: false,
    over: false,
    planted: 0,
    picked: 0,
    earned: 0,
    spent: 0,
    sold: 0,
  };
}

/** Growth stage of a plot: 0 empty, 1 seed, 2 sprout, 3 leafy, 4 budding, 5 ripe. */
export function stageOf(plot) {
  if (!plot.crop) return 0;
  const crop = cropById(plot.crop);
  if (!crop) return 0;
  if (plot.growth >= crop.days) return 5;
  const frac = plot.growth / crop.days;
  if (frac <= 0) return 1;
  if (frac < 0.45) return 2;
  if (frac < 0.8) return 3;
  return 4;
}

export function isRipe(plot) {
  return stageOf(plot) === 5;
}

/** What the basket is worth if sold today. */
export function basketWorth(state) {
  let total = 0;
  for (const c of CROPS) total += state.basket[c.id] * sellPrice(c, state.day);
  return total;
}

export function basketCount(state) {
  return CROPS.reduce((n, c) => n + state.basket[c.id], 0);
}

export function seedCount(state) {
  return CROPS.reduce((n, c) => n + state.seeds[c.id], 0);
}

/** A loose end-of-year score: coins, harvest value and everything picked. */
export function gardenScore(state) {
  return state.coins + basketWorth(state) + state.picked * 2 + state.planted;
}

function spendEnergy(state, n, what) {
  if (state.energy < n) {
    state.message = `Too tired to ${what} — end the day to rest (Space).`;
    return false;
  }
  state.energy -= n;
  return true;
}

/** Sow one seed of `cropId` in plot `i`. Returns true when something changed. */
export function sowSeed(state, i, cropId) {
  const plot = state.plots[i];
  const crop = cropById(cropId);
  if (!crop || !plot) return false;
  if (state.over) return false;
  if (plot.crop) {
    state.message = 'That bed is already planted.';
    return false;
  }
  if (plot.weed) {
    state.message = 'Pull the weed first (X tool, then click the bed).';
    return false;
  }
  if (state.seeds[cropId] <= 0) {
    state.message = `No ${crop.name} seeds left — buy more in the shop.`;
    return false;
  }
  if (!spendEnergy(state, 1, 'plant')) return false;
  state.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.growth = 0;
  plot.watered = false;
  plot.ripeDays = 0;
  state.planted += 1;
  state.message = `${crop.name} sown. Water it so it grows!`;
  return true;
}

/** Water plot `i`. Returns true when something changed. */
export function sprinkle(state, i) {
  const plot = state.plots[i];
  if (!plot || state.over) return false;
  if (!plot.crop) {
    state.message = 'Nothing to water in an empty bed.';
    return false;
  }
  if (plot.watered) {
    state.message = 'Already watered today.';
    return false;
  }
  if (!spendEnergy(state, 1, 'water')) return false;
  plot.watered = true;
  state.message = 'Splish! Watered.';
  return true;
}

/** Pick a ripe crop from plot `i` into the basket. */
export function pickCrop(state, i) {
  const plot = state.plots[i];
  if (!plot || state.over) return false;
  if (!plot.crop) {
    state.message = 'Nothing to pick here.';
    return false;
  }
  if (!isRipe(plot)) {
    const crop = cropById(plot.crop);
    state.message = `${crop.name} is not ripe yet — give it ${crop.days - plot.growth} more day(s).`;
    return false;
  }
  if (!spendEnergy(state, 1, 'harvest')) return false;
  const crop = cropById(plot.crop);
  state.basket[plot.crop] += 1;
  state.picked += 1;
  const id = plot.crop;
  state.plots[i] = emptyPlot();
  state.message = `Picked a ripe ${crop.name}! Press S to sell the basket.`;
  return id;
}

/** Yank the weed out of plot `i` (or clear a withered crop). */
export function yankWeed(state, i) {
  const plot = state.plots[i];
  if (!plot || state.over) return false;
  if (!plot.weed) {
    state.message = 'No weed here.';
    return false;
  }
  if (!spendEnergy(state, 1, 'pull weeds')) return false;
  plot.weed = false;
  state.message = 'Weed pulled. The bed breathes again.';
  return true;
}

/** Buy one seed packet of `cropId`. */
export function buyPacket(state, cropId) {
  const crop = cropById(cropId);
  if (!crop || state.over) return false;
  if (state.coins < crop.seed) {
    state.message = `A ${crop.name} seed costs ${crop.seed} coins — you have ${state.coins}.`;
    return false;
  }
  state.coins -= crop.seed;
  state.spent += crop.seed;
  state.seeds[cropId] += 1;
  state.message = `Bought 1 ${crop.name} seed for ${crop.seed} coins.`;
  return true;
}

/** Sell the whole basket at today's prices. */
export function sellBasket(state) {
  if (state.over) return 0;
  const worth = basketWorth(state);
  if (worth <= 0) {
    state.message = 'Basket is empty — pick something ripe first.';
    return 0;
  }
  const count = basketCount(state);
  for (const c of CROPS) state.basket[c.id] = 0;
  state.coins += worth;
  state.earned += worth;
  state.sold += count;
  state.message = `Sold ${count} harvest for ${worth} coins!`;
  return worth;
}

/** Roll one weed into a random plot (used at dawn). */
function sproutWeed(state) {
  const open = state.plots
    .map((p, i) => i)
    .filter((i) => !state.plots[i].weed);
  if (open.length === 0) return;
  const pick = open[Math.floor(hashDay(state.day, 31) * open.length)];
  state.plots[pick].weed = true;
}

/**
 * End the day: watered crops grow (twice as fast in their favourite season),
 * rain waters everything for free, weeds may sprout, energy refills, and the
 * calendar turns. After day 28 the year is over.
 */
export function closeDay(state) {
  if (state.over) return false;
  const rain = state.weather === 'rain';
  for (const plot of state.plots) {
    if (!plot.crop) continue;
    if (plot.watered || rain) {
      if (growsToday(state.day)) {
        plot.growth = Math.min(
          cropById(plot.crop).days,
          plot.growth + dailyGrowth(cropById(plot.crop), state.day),
        );
      }
    }
    plot.watered = false;
    if (isRipe(plot)) plot.ripeDays += 1;
  }
  if (state.day < YEAR_DAYS) {
    state.day += 1;
    state.weather = weatherFor(state.day);
    if (hashDay(state.day, 17) < WEED_CHANCE * PLOT_COUNT / 4) sproutWeed(state);
    if (hashDay(state.day, 23) < WEED_CHANCE * PLOT_COUNT / 4) sproutWeed(state);
    state.energy = ENERGY_MAX;
    const rainNote = state.weather === 'rain' ? ' Rain is coming — the beds will water themselves.' : '';
    state.message = `Day ${state.day}. ${rainNote}`.trim();
  } else {
    state.over = true;
    state.message = `Year ${state.year} complete! Score ${gardenScore(state)} — press N for a new year.`;
  }
  return true;
}

/** Begin a new year: fresh beds and a fresh calendar, coins and seeds kept. */
export function startNewYear(state) {
  if (!state.over) return false;
  state.year += 1;
  state.day = 1;
  state.weather = weatherFor(1);
  state.plots = Array.from({ length: PLOT_COUNT }, emptyPlot);
  state.energy = ENERGY_MAX;
  state.over = false;
  state.message = `Year ${state.year} — spring again! The soil is fresh and waiting.`;
  return true;
}
