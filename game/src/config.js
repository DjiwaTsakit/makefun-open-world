// Nusara: Ember Archipelago — shared configuration: palette, couriers,
// modes, difficulties and start regions for the pre-game dashboard.

export const GAME_TITLE = 'Nusara';
export const GAME_SUBTITLE = 'Ember Archipelago';
export const WORLD_RADIUS = 370;
export const SEA_LEVEL = 0;

export const PALETTE = {
  seaDeep: [0.035, 0.32, 0.42],
  seaShallow: [0.16, 0.68, 0.66],
  sand: [0.93, 0.82, 0.58],
  grass: [0.32, 0.62, 0.28],
  grassDry: [0.55, 0.68, 0.30],
  jungle: [0.13, 0.42, 0.22],
  terraceWet: [0.52, 0.76, 0.60],
  terraceGreen: [0.42, 0.78, 0.30],
  rock: [0.42, 0.38, 0.36],
  ash: [0.30, 0.27, 0.28],
  lava: [1.0, 0.38, 0.08],
  thatch: [0.62, 0.44, 0.24],
  woodDark: [0.36, 0.23, 0.13],
  woodLight: [0.58, 0.40, 0.22],
  terracotta: [0.78, 0.36, 0.20],
  cream: [0.96, 0.89, 0.74],
  indigo: [0.16, 0.20, 0.42],
  ember: [1.0, 0.55, 0.14],
  gold: [1.0, 0.78, 0.28],
};

export const COURIERS = [
  {
    id: 'sari', name: 'Sari', role: 'Lantern courier of Ember Isle',
    tunic: [0.85, 0.30, 0.18], sash: [1.0, 0.78, 0.28],
    skin: [0.62, 0.42, 0.28], hat: [0.85, 0.70, 0.42], scarf: [0.95, 0.85, 0.60],
    speed: 1.0, stamina: 1.0, blurb: 'Balanced feet, steady lantern hand.',
  },
  {
    id: 'bima', name: 'Bima', role: 'Spice runner, fastest on the terraces',
    tunic: [0.10, 0.48, 0.48], sash: [0.95, 0.45, 0.16],
    skin: [0.52, 0.34, 0.22], hat: [0.30, 0.55, 0.35], scarf: [0.90, 0.35, 0.22],
    speed: 1.14, stamina: 0.85, blurb: 'Quicker stride, shorter breath.',
  },
  {
    id: 'laras', name: 'Laras', role: 'Tide reader, born on a jukung deck',
    tunic: [0.22, 0.28, 0.62], sash: [0.55, 0.85, 0.80],
    skin: [0.70, 0.48, 0.32], hat: [0.92, 0.82, 0.55], scarf: [0.40, 0.75, 0.85],
    speed: 0.94, stamina: 1.25, sail: 1.18, blurb: 'Slow ashore, swift under sail.',
  },
];

export const MODES = [
  {
    id: 'story', name: 'Ember Festival',
    blurb: 'Relight the five braziers before the festival drums. The full quest chain, side errands and discoveries.',
  },
  {
    id: 'roam', name: 'Free Roam',
    blurb: 'No timer, no chain. Sail, climb and collect at your own pace; braziers still light when you reach them.',
  },
  {
    id: 'rush', name: 'Festival Rush',
    blurb: 'A timed run: light all five braziers against the clock. Route choice is everything.',
  },
];

export const DIFFICULTIES = [
  { id: 'relaxed', name: 'Relaxed', staminaDrain: 0.55, gust: 0.4, rushSeconds: 1500, blurb: 'Gentle winds, generous breath.' },
  { id: 'standard', name: 'Standard', staminaDrain: 1.0, gust: 1.0, rushSeconds: 1080, blurb: 'The archipelago as it is.' },
  { id: 'storm', name: 'Storm Season', staminaDrain: 1.45, gust: 1.9, rushSeconds: 840, blurb: 'Crosswinds shove the sail; climbs bite.' },
];

export const REGIONS = [
  { id: 'harbor', name: 'Ember Harbor', x: -158, z: 58, yaw: 2.2, blurb: 'Stilt village, market smoke, your jukung at the dock.' },
  { id: 'terraces', name: 'Terrace Ridge', x: -72, z: 42, yaw: -1.9, blurb: 'Flooded paddies stepping down to the sea.' },
  { id: 'temple', name: 'Temple Isle', x: 196, z: -128, yaw: 2.8, blurb: 'The Ember Bearer statue watches the strait.' },
];

export const TIMES_OF_DAY = [
  { id: 'dawn', name: 'Dawn', sunAngle: 0.32 },
  { id: 'day', name: 'Midday', sunAngle: 1.15 },
  { id: 'dusk', name: 'Dusk', sunAngle: 2.75 },
  { id: 'night', name: 'Festival Night', sunAngle: 3.6 },
];

export const defaultSettings = () => ({
  mode: 'story',
  courier: 'sari',
  region: 'harbor',
  difficulty: 'standard',
  timeOfDay: 'dawn',
  music: true,
  sound: true,
  quality: 'high',
  invertY: false,
  showRoute: true,
});
