// Sunpatch Garden — crop and season tables.
// Every number here is this game's own tuning: how long each crop takes,
// which season it loves, what its seeds cost and what its harvest sells for.

export const YEAR_DAYS = 28;
export const DAYS_PER_SEASON = 7;
export const PLOT_COLS = 6;
export const PLOT_ROWS = 4;
export const PLOT_COUNT = PLOT_COLS * PLOT_ROWS;

export const SEASONS = [
  { id: 'spring', name: 'Spring', short: 'SPR', tint: '#8fce6e', sky: '#bfe8a8' },
  { id: 'summer', name: 'Summer', short: 'SUM', tint: '#f2c94c', sky: '#ffe9a8' },
  { id: 'autumn', name: 'Autumn', short: 'AUT', tint: '#e07840', sky: '#f6c89a' },
  { id: 'winter', name: 'Winter', short: 'WIN', tint: '#7fb2d9', sky: '#d7e8f5' },
];

/** The season a day (1..28) belongs to. */
export function seasonOfDay(day) {
  const idx = Math.min(SEASONS.length - 1, Math.max(0, Math.floor((day - 1) / DAYS_PER_SEASON)));
  return SEASONS[idx];
}

/** Day number inside its season, 1..7. */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export const CROPS = [
  {
    id: 'carrot', name: 'Carrot', days: 2, fav: 'spring',
    seed: 3, sell: 6, body: '#e8734a', leaf: '#4d9b47', accent: '#ffb37a',
    blurb: 'Quick and hardy. Loves spring rain.',
  },
  {
    id: 'strawberry', name: 'Strawberry', days: 3, fav: 'summer',
    seed: 5, sell: 12, body: '#e84a5f', leaf: '#3f8f3a', accent: '#ff8fa0',
    blurb: 'Sweet summer berries, three days to blush.',
  },
  {
    id: 'tomato', name: 'Tomato', days: 4, fav: 'summer',
    seed: 6, sell: 14, body: '#d9382b', leaf: '#2f7d32', accent: '#ff7a5c',
    blurb: 'Slow vines, heavy fruit. Summer gold.',
  },
  {
    id: 'sunflower', name: 'Sunflower', days: 3, fav: 'autumn',
    seed: 4, sell: 10, body: '#f2b705', leaf: '#4a7c2f', accent: '#7a4a21',
    blurb: 'Turns its face to the low autumn sun.',
  },
  {
    id: 'pumpkin', name: 'Pumpkin', days: 5, fav: 'autumn',
    seed: 8, sell: 20, body: '#e07b28', leaf: '#3c6e2e', accent: '#f6a860',
    blurb: 'Five patient days for the biggest prize.',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) ?? null;
}

/** What one harvested unit sells for on a given day (favourite season pays half again). */
export function sellPrice(crop, day) {
  if (!crop) return 0;
  const fav = seasonOfDay(day).id === crop.fav;
  return fav ? Math.round(crop.sell * 1.5) : crop.sell;
}

/** Growth per watered day: a favourite-season crop grows twice as fast. */
export function dailyGrowth(crop, day) {
  if (!crop) return 0;
  return seasonOfDay(day).id === crop.fav ? 2 : 1;
}

/** Winter is a resting season: nothing grows, whatever you do. */
export function growsToday(day) {
  return seasonOfDay(day).id !== 'winter';
}
