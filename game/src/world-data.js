// Nusara world data: islands, landmarks, paths, quest braziers, villagers
// and collectibles. Coordinates are metres; x east, z south, sea level 0.

export const ISLANDS = [
  { id: 'ember', name: 'Ember Isle', x: -85, z: 0, radius: 145, height: 11 },
  { id: 'volcano', name: 'Mount Laras', x: -188, z: -128, radius: 118, height: 64, volcano: true },
  { id: 'terrace', name: 'Terrace Isle', x: 132, z: 98, radius: 88, height: 13, terraced: true },
  { id: 'temple', name: 'Temple Isle', x: 208, z: -152, radius: 66, height: 12 },
  { id: 'banyan', name: 'Banyan Isle', x: -38, z: 208, radius: 68, height: 10 },
  { id: 'spice', name: 'Spice Islet', x: 48, z: -48, radius: 42, height: 6 },
  { id: 'shell', name: 'Shell Islet', x: -222, z: 152, radius: 38, height: 5 },
  { id: 'gull', name: 'Gull Rock', x: 88, z: -168, radius: 30, height: 8 },
  { id: 'turtle', name: 'Turtle Cay', x: 238, z: 42, radius: 34, height: 5 },
];

export const LANDMARKS = [
  { id: 'volcano', name: 'Mount Laras', x: -188, z: -128, kind: 'volcano' },
  { id: 'harbor', name: 'Ember Harbor', x: -162, z: 56, kind: 'village' },
  { id: 'market', name: 'Spice Market', x: -138, z: 34, kind: 'market' },
  { id: 'terraces', name: 'Terrace Ridge', x: -74, z: 40, kind: 'terraces' },
  { id: 'gate', name: 'Split Gate of Candi Laras', x: -122, z: -56, kind: 'gate' },
  { id: 'waterfall', name: 'Veil Falls', x: -104, z: -88, kind: 'falls' },
  { id: 'banyan', name: 'The Mother Banyan', x: -38, z: 196, kind: 'banyan' },
  { id: 'temple', name: 'Ember Bearer Temple', x: 208, z: -152, kind: 'temple' },
  { id: 'heads', name: 'Stone Heads of Spice Islet', x: 48, z: -48, kind: 'heads' },
  { id: 'terrace-isle', name: 'Terrace Isle Paddies', x: 132, z: 98, kind: 'terraces' },
  { id: 'shrine', name: 'Crater Shrine', x: -176, z: -112, kind: 'shrine' },
];

// Walkable paths, drawn into the terrain colour and followed by villagers.
export const PATHS = [
  [[-196, 70], [-172, 60], [-158, 56], [-146, 44], [-138, 34], [-118, 38], [-96, 40], [-74, 40], [-52, 30], [-30, 18]],
  [[-138, 34], [-132, 8], [-126, -24], [-122, -56], [-128, -80], [-146, -96], [-164, -106], [-176, -112]],
  [[-122, -56], [-110, -74], [-104, -88]],
  [[-74, 40], [-66, 70], [-58, 104], [-48, 142], [-40, 176], [-38, 196]],
  [[86, 128], [108, 112], [132, 98], [156, 84], [178, 78]],
  [[178, -118], [196, -134], [208, -152], [222, -168]],
  [[-38, 196], [-30, 222], [-18, 244]],
];

// The five festival braziers, in quest order: foot, foot, sail, sail, climb.
export const BRAZIERS = [
  {
    id: 'harbor', name: 'Harbor Brazier', x: -156, z: 50, place: 'Ember Harbor',
    task: 'Light the Harbor Brazier above the stilt village',
    hint: 'The village elder waits by the market smoke. Follow the golden route orbs.',
    travel: 'On foot through Ember Harbor',
  },
  {
    id: 'gate', name: 'Split Gate Brazier', x: -122, z: -50, place: 'Split Gate of Candi Laras',
    task: 'Carry the flame north to the Split Gate Brazier',
    hint: 'Take the market path north. Veil Falls marks the turning.',
    travel: 'On foot, the north path',
  },
  {
    id: 'terrace', name: 'Terrace Brazier', x: 132, z: 92, place: 'Terrace Isle',
    task: 'Sail east and light the Terrace Brazier',
    hint: 'Your jukung waits at the harbor dock. Mind the gusts in the strait.',
    travel: 'By jukung across the strait',
  },
  {
    id: 'temple', name: 'Temple Brazier', x: 208, z: -146, place: 'Ember Bearer Temple',
    task: 'Sail north-east to the Temple Brazier',
    hint: 'The Ember Bearer statue is your compass. Spice Islet makes a fine rest.',
    travel: 'By jukung, past Spice Islet',
  },
  {
    id: 'crater', name: 'Crater Brazier', x: -176, z: -112, place: 'Crater Shrine, Mount Laras',
    task: 'Climb Mount Laras and light the Crater Brazier',
    hint: 'Ash paths, pine shade, then the shrine above the smoke. Save your breath.',
    travel: 'On foot up the ash path',
  },
];

export const DOCKS = [
  { id: 'harbor-dock', name: 'Harbor Dock', x: -212, z: 76, yaw: -1.2 },
  { id: 'terrace-dock', name: 'Terrace Dock', x: 70, z: 140, yaw: 0.8 },
  { id: 'temple-dock', name: 'Temple Dock', x: 168, z: -108, yaw: 2.4 },
  { id: 'banyan-dock', name: 'Banyan Dock', x: -80, z: 164, yaw: -0.6 },
  { id: 'spice-dock', name: 'Spice Dock', x: 12, z: -16, yaw: 1.9 },
];

export const VILLAGERS = [
  { name: 'Elder Wulan', role: 'Festival elder', x: -150, z: 44, color: [0.55, 0.22, 0.45], path: [[-150, 44], [-144, 38], [-150, 44]], line: 'Five braziers, one dusk. The drums only start when the crater answers, courier.' },
  { name: 'Pak Darto', role: 'Spice merchant', x: -136, z: 32, color: [0.85, 0.55, 0.15], path: [[-136, 32], [-140, 36], [-136, 32]], line: 'Nutmeg, clove, ember-pepper! If you find my lost spice bundles, I will pay in festival tokens.' },
  { name: 'Nia', role: 'Net mender', x: -170, z: 62, color: [0.15, 0.55, 0.55], path: [[-170, 62], [-182, 66], [-170, 62]], line: 'Sail with the gust, not against it. The strait rewards a patient hand.' },
  { name: 'Tomo', role: 'Terrace keeper', x: 124, z: 100, color: [0.35, 0.65, 0.25], path: [[124, 100], [138, 94], [124, 100]], line: 'The paddies hold the sky at dawn. Walk the bunds, mind the eels.' },
  { name: 'Sinta', role: 'Temple sweeper', x: 202, z: -142, color: [0.75, 0.35, 0.55], path: [[202, -142], [212, -150], [202, -142]], line: 'The Bearer has held that bowl for three hundred festivals. Do not keep him waiting.' },
  { name: 'Jaka', role: 'Goat herder', x: -96, z: 44, color: [0.45, 0.35, 0.20], path: [[-96, 44], [-84, 38], [-96, 44]], line: 'My goats know every shortcut on Ember Isle. Sadly, they charge in bananas.' },
  { name: 'Rani', role: 'Lantern maker', x: -146, z: 52, color: [0.90, 0.40, 0.25], path: [[-146, 52], [-152, 56], [-146, 52]], line: 'Paper, bamboo, patience. Your lantern is the sixth flame, you know.' },
  { name: 'Bayu', role: 'Banyan watcher', x: -44, z: 202, color: [0.25, 0.45, 0.30], path: [[-44, 202], [-34, 210], [-44, 202]], line: 'The Mother Banyan drops a sun shell for every honest traveller. Look along the beaches.' },
];

export const SPICE_BUNDLES = [
  { x: -104, z: -84, place: 'below Veil Falls' },
  { x: 52, z: -40, place: 'by the Stone Heads' },
  { x: -216, z: 146, place: 'on Shell Islet' },
  { x: 150, z: 76, place: 'above the Terrace paddies' },
  { x: -30, z: 232, place: 'under the Mother Banyan' },
  { x: 92, z: -160, place: 'on Gull Rock' },
];

export const SUN_SHELLS = [
  [-196, 84], [-150, 96], [-60, 118], [20, 150], [96, 142], [196, 96],
  [244, 30], [232, -108], [150, -196], [60, -96], [-96, -168], [-248, 96],
].map(([x, z]) => ({ x, z }));

// Deterministic scatter seed so every run grows the same archipelago.
export const WORLD_SEED = 20261224;
export function seededRandom(seed = WORLD_SEED) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
