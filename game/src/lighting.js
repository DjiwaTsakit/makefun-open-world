// Lighting: sun position and palette for each time of day, blended as
// the festival day slowly turns. Dawn gold, midday teal, dusk ember,
// festival night indigo with lantern glow.

const PRESETS = {
  dawn: {
    sunDir: [-0.72, 0.30, 0.42],
    sunColor: [1.05, 0.72, 0.42],
    ambient: [0.42, 0.46, 0.52],
    horizon: [0.99, 0.72, 0.48],
    zenith: [0.30, 0.52, 0.78],
    seaDeep: [0.05, 0.34, 0.46],
    seaShallow: [0.24, 0.72, 0.68],
    fogNear: 200, fogFar: 840, stars: 0,
  },
  day: {
    sunDir: [-0.35, 0.92, 0.28],
    sunColor: [1.08, 1.02, 0.9],
    ambient: [0.5, 0.55, 0.58],
    horizon: [0.72, 0.86, 0.94],
    zenith: [0.22, 0.5, 0.86],
    seaDeep: [0.04, 0.36, 0.52],
    seaShallow: [0.2, 0.74, 0.72],
    fogNear: 240, fogFar: 900, stars: 0,
  },
  dusk: {
    sunDir: [0.78, 0.20, 0.35],
    sunColor: [1.1, 0.52, 0.3],
    ambient: [0.36, 0.34, 0.48],
    horizon: [0.98, 0.55, 0.38],
    zenith: [0.24, 0.28, 0.58],
    seaDeep: [0.06, 0.26, 0.44],
    seaShallow: [0.3, 0.55, 0.62],
    fogNear: 170, fogFar: 700, stars: 0.25,
  },
  night: {
    sunDir: [0.4, 0.55, -0.6],
    sunColor: [0.35, 0.42, 0.62],
    ambient: [0.2, 0.24, 0.36],
    horizon: [0.16, 0.2, 0.38],
    zenith: [0.04, 0.06, 0.2],
    seaDeep: [0.02, 0.14, 0.3],
    seaShallow: [0.1, 0.34, 0.48],
    fogNear: 130, fogFar: 560, stars: 1,
  },
};

export function lightingFor(timeOfDay) {
  return PRESETS[timeOfDay] || PRESETS.dawn;
}

export function timeOfDayNames() {
  return Object.keys(PRESETS);
}
