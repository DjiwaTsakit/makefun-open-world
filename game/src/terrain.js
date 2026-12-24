// Terrain: one analytic heightfield for the whole archipelago, so the
// mesh, the physics, the minimap and the parchment map all agree.

import { ISLANDS, PATHS } from './world-data.js';
import { PALETTE, SEA_LEVEL } from './config.js';

function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// Gentle deterministic rolling so slopes are never billiard-smooth.
function rolling(x, z) {
  return Math.sin(x * 0.045 + z * 0.021) * 0.7
    + Math.sin(x * 0.013 - z * 0.037) * 1.1
    + Math.sin((x + z) * 0.09) * 0.22;
}

// Named rises that give each landmark its own shoulder of land.
const BUMPS = [
  [-74, 40, 48, 7.5], // Terrace Ridge
  [-122, -56, 42, 5], // Split Gate hill
  [-138, 34, 36, 2], // Spice Market knoll
  [-104, -88, 30, 4], // Veil Falls cliff
  [132, 92, 40, 3], // Terrace Isle crown
  [208, -146, 34, 3], // Temple mound
  [-38, 196, 36, 3], // Mother Banyan rise
];

export function heightAt(x, z) {
  let h = -8; // sea floor
  for (const isle of ISLANDS) {
    const dx = x - isle.x;
    const dz = z - isle.z;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d > isle.radius * 1.9) continue;
    let local;
    if (isle.volcano) {
      // Steep cone with a crater dip at the summit.
      const t = Math.max(0, 1 - d / isle.radius);
      local = isle.height * Math.pow(t, 1.35);
      const crater = Math.exp(-(d * d) / (2 * 13 * 13));
      local -= crater * 13;
      local += rolling(x, z) * t * 0.5;
    } else {
      // A soft-shouldered island profile: broad beaches, low interior,
      // so villages sit at the shore and straits stay navigable.
      const t = d / isle.radius;
      const profile = Math.pow(Math.max(0, 1 - t * t), 2.8);
      local = isle.height * profile + rolling(x, z) * Math.min(1, profile * 2.2);
      if (isle.terraced && local > 1.2) {
        // Rice terraces: quantise the slope into flooded steps.
        const step = 1.7;
        const q = Math.floor(local / step) * step;
        local = q + smoothstep(0.82, 1.0, (local - q) / step) * step * 0.92;
      }
    }
    // Islands rise from the sea floor; take the highest contribution.
    const seabed = -8 + 6.5 * smoothstep(isle.radius * 1.5, isle.radius * 0.9, d);
    h = Math.max(h, Math.max(seabed, local - 1.8));
  }
  for (const [bx, bz, br, bh] of BUMPS) {
    const d = Math.hypot(x - bx, z - bz);
    if (d < br && h > -1) h += bh * Math.pow(1 - (d / br) * (d / br), 1.6);
  }
  // Terrace Ridge on Ember Isle: stepped paddies on the east slope.
  const td = Math.hypot(x + 74, z - 40);
  if (td < 62 && h > 1.4 && h < 15) {
    const step = 1.55;
    const q = Math.floor(h / step) * step;
    const stepped = q + smoothstep(0.85, 1.0, (h - q) / step) * step * 0.9;
    h = h + (stepped - h) * smoothstep(62, 34, td);
  }
  return h;
}

export function slopeAt(x, z) {
  const e = 2.2;
  const dx = heightAt(x + e, z) - heightAt(x - e, z);
  const dz = heightAt(x, z + e) - heightAt(x, z - e);
  return Math.sqrt(dx * dx + dz * dz) / (2 * e);
}

function distToSegment(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const t = Math.min(1, Math.max(0, (wx * vx + wz * vz) / (vx * vx + vz * vz || 1)));
  const cx = ax + vx * t;
  const cz = az + vz * t;
  return Math.hypot(px - cx, pz - cz);
}

export function pathDistance(x, z) {
  let best = Infinity;
  for (const path of PATHS) {
    for (let i = 0; i < path.length - 1; i++) {
      const d = distToSegment(x, z, path[i][0], path[i][1], path[i + 1][0], path[i + 1][1]);
      if (d < best) best = d;
    }
  }
  return best;
}

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// Vertex colour by height, slope, biome and path proximity.
export function terrainColor(x, z, h, slope) {
  let c;
  if (h < SEA_LEVEL - 1.6) c = mix(PALETTE.seaDeep, PALETTE.seaShallow, smoothstep(-7, -1.6, h));
  else if (h < 0.9) c = mix(PALETTE.seaShallow, PALETTE.sand, smoothstep(-1.6, 0.9, h));
  else if (h < 2.0) c = PALETTE.sand;
  else {
    const dry = 0.5 + 0.5 * Math.sin(x * 0.05 - z * 0.033);
    c = mix(PALETTE.grass, PALETTE.grassDry, dry * 0.55);
    c = mix(c, PALETTE.jungle, smoothstep(7, 15, h) * 0.65);
  }
  // Flooded terrace paddies read as sky-mirror bands.
  const terraceZone = Math.hypot(x + 74, z - 40) < 58 || Math.hypot(x - 132, z - 98) < 66;
  if (terraceZone && h > 1.6 && h < 16 && slope < 0.55) {
    const band = Math.floor((h + 0.8) / 1.6) % 2 === 0;
    c = mix(c, band ? PALETTE.terraceWet : PALETTE.terraceGreen, 0.6);
  }
  // Volcano ash and the glowing crater throat.
  const vd = Math.hypot(x + 188, z + 128);
  if (vd < 96) {
    c = mix(c, PALETTE.ash, smoothstep(96, 42, vd) * smoothstep(10, 26, h));
    if (vd < 17) c = mix(c, PALETTE.lava, smoothstep(17, 5, vd));
  }
  // Bare rock on steep faces.
  c = mix(c, PALETTE.rock, smoothstep(0.55, 1.15, slope));
  // Worn dirt paths.
  if (h > 0.7) {
    const pd = pathDistance(x, z);
    if (pd < 3.4) c = mix(c, [0.76, 0.62, 0.42], smoothstep(3.4, 1.1, pd) * 0.9);
  }
  // Slight per-vertex variation so flat facets still read as ground.
  const v = 0.94 + 0.10 * (0.5 + 0.5 * Math.sin(x * 1.7 + z * 2.3));
  return [c[0] * v, c[1] * v, c[2] * v];
}

// Build the terrain mesh into a MeshBuilder (flat-shaded facets).
export function buildTerrain(builder, extent = 380, cells = 248) {
  const step = (extent * 2) / cells;
  const heights = new Float32Array((cells + 1) * (cells + 1));
  for (let j = 0; j <= cells; j++) {
    for (let i = 0; i <= cells; i++) {
      heights[j * (cells + 1) + i] = heightAt(-extent + i * step, -extent + j * step);
    }
  }
  const at = (i, j) => heights[j * (cells + 1) + i];
  for (let j = 0; j < cells; j++) {
    for (let i = 0; i < cells; i++) {
      const x0 = -extent + i * step;
      const z0 = -extent + j * step;
      const x1 = x0 + step;
      const z1 = z0 + step;
      const a = [x0, at(i, j), z0];
      const b = [x1, at(i + 1, j), z0];
      const c = [x1, at(i + 1, j + 1), z1];
      const d = [x0, at(i, j + 1), z1];
      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;
      const ch = (a[1] + b[1] + c[1] + d[1]) / 4;
      const slope = slopeAt(cx, cz);
      const col = terrainColor(cx, cz, ch, slope);
      // Alternate the diagonal so the facets do not stripe.
      if ((i + j) % 2 === 0) {
        builder.tri(a, d, b, col);
        builder.tri(b, d, c, col);
      } else {
        builder.tri(a, d, c, col);
        builder.tri(a, c, b, col);
      }
    }
  }
}

export function isWalkable(x, z) {
  return heightAt(x, z) > -0.4;
}
