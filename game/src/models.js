// Models: every visible thing in Nusara, built from primitives into the
// static world mesh (village, temple, trees, landmarks) or drawn per frame
// (courier, villagers, jukung sailboat, birds, flames, route orbs).

import { heightAt, slopeAt, pathDistance } from './terrain.js';
import { LANDMARKS, DOCKS, seededRandom } from './world-data.js';
import { PALETTE } from './config.js';

const C = PALETTE;
const shade = (c, f) => [c[0] * f, c[1] * f, c[2] * f];

// --- vegetation -----------------------------------------------------------

function palmTree(b, x, z, rng, scale = 1) {
  const y = heightAt(x, z);
  const lean = (rng() - 0.5) * 0.5;
  const h = (5.5 + rng() * 2.5) * scale;
  let px = x, py = y, pz = z;
  const segs = 4;
  for (let i = 0; i < segs; i++) {
    const nx = px + lean * (h / segs) * (i / segs + 0.4);
    const ny = py + h / segs;
    b.beam([px, py, pz], [nx, ny, pz], 0.22 * scale, shade(C.woodLight, 0.9));
    px = nx; py = ny;
  }
  const fronds = 7;
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2 + rng() * 0.4;
    const len = (2.6 + rng() * 1.1) * scale;
    const tip = [px + Math.cos(a) * len, py + 0.7 * scale, pz + Math.sin(a) * len];
    const mid = [px + Math.cos(a) * len * 0.55, py + 1.15 * scale, pz + Math.sin(a) * len * 0.55];
    const w = 0.34 * scale;
    const side = [-Math.sin(a) * w, 0, Math.cos(a) * w];
    const green = shade(C.jungle, 1.05 + rng() * 0.35);
    b.quad([px, py, pz],
      [mid[0] + side[0], mid[1], mid[2] + side[2]],
      tip,
      [mid[0] - side[0], mid[1], mid[2] - side[2]], green);
  }
  for (let i = 0; i < 3; i++) {
    b.sphere(px + (rng() - 0.5) * 0.7, py - 0.35, pz + (rng() - 0.5) * 0.7, 0.24 * scale, shade(C.terracotta, 0.8));
  }
}

function broadleafTree(b, x, z, rng, scale = 1) {
  const y = heightAt(x, z);
  const h = (3.6 + rng() * 2.2) * scale;
  b.beam([x, y, z], [x + (rng() - 0.5), y + h, z + (rng() - 0.5)], 0.3 * scale, C.woodDark);
  const blobs = 3 + Math.floor(rng() * 3);
  for (let i = 0; i < blobs; i++) {
    const bx = x + (rng() - 0.5) * 2.6 * scale;
    const bz = z + (rng() - 0.5) * 2.6 * scale;
    const by = y + h + (rng() - 0.2) * 1.6 * scale;
    const r = (1.25 + rng() * 1.05) * scale;
    b.sphere(bx, by, bz, r, shade(C.jungle, 1.2 + rng() * 0.65), 0, 0.82);
  }
}

function pineTree(b, x, z, rng) {
  const y = heightAt(x, z);
  const h = 4.5 + rng() * 2.5;
  b.beam([x, y, z], [x, y + h * 0.4, z], 0.2, C.woodDark);
  for (let i = 0; i < 3; i++) {
    const t = i / 3;
    b.cone(x, y + h * (0.3 + t * 0.45), z, 1.7 * (1 - t * 0.55), h * 0.42,
      shade([0.14, 0.38, 0.26], 0.9 + rng() * 0.3), 8);
  }
}

function rock(b, x, z, rng, scale = 1) {
  const y = heightAt(x, z);
  const r = (0.7 + rng() * 1.6) * scale;
  b.sphere(x, y + r * 0.25, z, r, shade(C.rock, 0.85 + rng() * 0.35), 0, 0.62);
}

function scatterVegetation(b, quality) {
  const rng = seededRandom(777);
  const tries = quality === 'high' ? 2600 : 1500;
  for (let i = 0; i < tries; i++) {
    const x = (rng() * 2 - 1) * 345;
    const z = (rng() * 2 - 1) * 345;
    const h = heightAt(x, z);
    if (h < 0.8 || h > 42) continue;
    if (slopeAt(x, z) > 0.85) continue;
    if (pathDistance(x, z) < 4.5) continue;
    // Keep landmark clearings and the Terrace Ridge viewpoint open.
    if (Math.hypot(x + 50, z - 54) < 17) continue;
    let inClearing = false;
    for (const lm of LANDMARKS) {
      if (Math.hypot(x - lm.x, z - lm.z) < 13) { inClearing = true; break; }
    }
    if (inClearing) continue;
    const vd = Math.hypot(x + 188, z + 128);
    const roll = rng();
    if (h < 3.2 && roll < 0.75) palmTree(b, x, z, rng, 0.9 + rng() * 0.5);
    else if (vd < 95 && h > 14) pineTree(b, x, z, rng);
    else if (roll < 0.62) broadleafTree(b, x, z, rng, 0.9 + rng() * 0.7);
    else if (roll < 0.78) palmTree(b, x, z, rng);
    else rock(b, x, z, rng);
  }
  // Flower drifts and grass tufts near the paths for foreground detail.
  for (let i = 0; i < 700; i++) {
    const x = (rng() * 2 - 1) * 320;
    const z = (rng() * 2 - 1) * 320;
    const h = heightAt(x, z);
    if (h < 1.2 || h > 20 || slopeAt(x, z) > 0.7) continue;
    const flowerColors = [[0.95, 0.45, 0.55], [1.0, 0.75, 0.25], [0.95, 0.92, 0.85], [0.85, 0.35, 0.20]];
    const col = rng() < 0.4 ? flowerColors[Math.floor(rng() * 4)] : shade(C.grass, 1.25);
    b.cone(x, h, z, 0.32 + rng() * 0.3, 0.55 + rng() * 0.5, col, 5);
  }
}

// --- buildings ------------------------------------------------------------

function stiltHouse(b, x, z, yaw, rng, wallColor) {
  const ground = heightAt(x, z);
  const floorY = Math.max(ground, 0.4) + 1.7;
  const w = 5.2 + rng() * 1.6, d = 4.2 + rng() * 1.2, wallH = 2.6;
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const local = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
  for (const [lx, lz] of [[-w / 2 + 0.4, -d / 2 + 0.4], [w / 2 - 0.4, -d / 2 + 0.4], [-w / 2 + 0.4, d / 2 - 0.4], [w / 2 - 0.4, d / 2 - 0.4], [0, -d / 2 + 0.4], [0, d / 2 - 0.4]]) {
    const [px, pz] = local(lx, lz);
    b.beam([px, Math.min(ground, 0) - 0.5, pz], [px, floorY, pz], 0.16, C.woodDark);
  }
  b.box(x, floorY, z, w + 0.7, 0.28, d + 0.7, C.woodLight, yaw);
  b.box(x, floorY + wallH / 2 + 0.14, z, w, wallH, d, wallColor, yaw);
  // Steep thatch roof with upturned ridge ends.
  b.prism(x, floorY + wallH + 0.1, z, w + 1.5, 2.3, d + 1.6, shade(C.thatch, 0.92 + rng() * 0.2), yaw);
  const ridgeY = floorY + wallH + 2.45;
  for (const s of [-1, 1]) {
    const [px, pz] = local(s * (w / 2 + 0.7), 0);
    b.cone(px, ridgeY - 0.5, pz, 0.32, 1.1, shade(C.thatch, 1.1), 6);
  }
  // Warm windows and a door, glowing after dark.
  const win = [1.0, 0.72, 0.32];
  for (const lx of [-w / 4, w / 4]) {
    const [px, pz] = local(lx, d / 2 + 0.03);
    b.box(px, floorY + 1.55, pz, 0.85, 0.95, 0.1, win, yaw, 0.85);
  }
  const [dx, dz] = local(0, d / 2 + 0.03);
  b.box(dx, floorY + 1.05, dz, 0.95, 2.0, 0.12, C.woodDark, yaw);
  // Hanging lantern by the door.
  const [lx2, lz2] = local(w / 2 - 0.3, d / 2 + 0.5);
  b.sphere(lx2, floorY + 2.2, lz2, 0.3, [1.0, 0.6, 0.2], 1.4, 1.15);
}

function marketStall(b, x, z, yaw, rng, awning) {
  const y = heightAt(x, z);
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const local = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
  for (const [lx, lz] of [[-1.7, -1.1], [1.7, -1.1], [-1.7, 1.1], [1.7, 1.1]]) {
    const [px, pz] = local(lx, lz);
    b.beam([px, y, pz], [px, y + 2.5, pz], 0.09, C.woodDark);
  }
  b.box(x, y + 1.0, z, 3.6, 0.18, 2.4, C.woodLight, yaw);
  // Striped awning.
  for (let i = 0; i < 5; i++) {
    const [px, pz] = local(-1.6 + i * 0.8, 0);
    b.box(px, y + 2.72, pz, 0.82, 0.1, 3.1, i % 2 ? C.cream : awning, yaw);
  }
  // Spice mounds in dyed baskets.
  const spice = [[0.9, 0.45, 0.1], [0.75, 0.2, 0.12], [0.95, 0.7, 0.2], [0.4, 0.55, 0.2]];
  for (let i = 0; i < 4; i++) {
    const [px, pz] = local(-1.25 + i * 0.83, 0.35);
    b.cylinder(px, y + 1.08, pz, 0.36, 0.3, 0.34, C.thatch, 8);
    b.cone(px, y + 1.4, pz, 0.3, 0.42, spice[i], 8);
  }
  b.box(x, y + 0.45, z, 1.1, 0.9, 1.1, shade(C.woodLight, 0.85), yaw + 0.3);
}

function bannerPole(b, x, z, color, rng) {
  const y = heightAt(x, z);
  const h = 6.5 + rng() * 1.5;
  b.beam([x, y, z], [x, y + h, z], 0.11, C.woodDark);
  // Long festival pennant (umbul-umbul) rippling in two segments.
  const sway = rng() * Math.PI * 2;
  for (let i = 0; i < 4; i++) {
    const t0 = i / 4, t1 = (i + 1) / 4;
    const y0 = y + h - t0 * (h - 1.2);
    const y1 = y + h - t1 * (h - 1.2);
    const w0 = 0.85 * (1 - t0 * 0.75), w1 = 0.85 * (1 - t1 * 0.75);
    const o0 = Math.sin(sway + t0 * 3.2) * 0.4;
    const o1 = Math.sin(sway + t1 * 3.2) * 0.4;
    b.quad([x, y0, z], [x + w0, y0, z + o0], [x + w1, y1, z + o1], [x, y1, z],
      i % 2 ? C.cream : color);
  }
  b.sphere(x, y + h + 0.25, z, 0.2, C.gold, 0.7);
}

function splitGate(b, x, z, yaw) {
  // Candi bentar: two mirrored stepped towers split down the middle.
  const y = heightAt(x, z);
  const stone = [0.55, 0.38, 0.30];
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const local = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
  for (const side of [-1, 1]) {
    let w = 4.6, d = 5.2, cy = y;
    for (let level = 0; level < 7; level++) {
      const h = 1.75;
      const [px, pz] = local(side * (2.1 + w / 2 - level * 0.16), 0);
      b.box(px, cy + h / 2, pz, w, h, d, shade(stone, 0.9 + level * 0.045), yaw);
      // Carved step lip on the split face.
      const [lx2, lz2] = local(side * 2.05, 0);
      b.box(lx2, cy + h - 0.18, lz2, 0.5, 0.36, d + 0.3, shade(stone, 1.12), yaw);
      cy += h;
      w *= 0.86;
      d *= 0.9;
    }
    const [tx, tz] = local(side * 3.4, 0);
    b.cone(tx, cy, tz, 1.1, 2.2, shade(stone, 1.15), 6);
  }
  // Guardian statues flanking the passage.
  for (const side of [-1, 1]) {
    const [px, pz] = local(side * 5.4, 3.6);
    const gy = heightAt(px, pz);
    b.box(px, gy + 0.7, pz, 1.7, 1.4, 1.7, shade(stone, 0.95), yaw);
    b.sphere(px, gy + 2.1, pz, 0.95, shade(stone, 1.02), 0, 1.1);
    b.cone(px, gy + 2.9, pz, 0.62, 1.0, shade(stone, 1.1), 7);
    for (const e of [-1, 1]) {
      const [ex, ez] = local(side * 5.4 + e * 0.34, 4.45);
      b.sphere(ex, gy + 2.3, ez, 0.13, C.ember, 1.6);
    }
  }
}

function templeStatue(b, x, z, yaw) {
  // The Ember Bearer: a seated giant holding the festival bowl.
  const y = heightAt(x, z);
  const stone = [0.48, 0.44, 0.42];
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const local = (lx, ly, lz) => [x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs];
  // Stepped pyramid base.
  for (let i = 0; i < 4; i++) {
    const s = 17 - i * 3.2;
    b.box(x, y + 0.9 + i * 1.8, z, s, 1.8, s, shade(stone, 0.88 + i * 0.06), yaw);
  }
  const baseY = 7.2;
  // Crossed legs, torso, arms cradling the bowl.
  b.box(...local(0, baseY + 1.1, 0.6), 7.6, 2.2, 4.6, shade(stone, 0.98), yaw);
  b.box(...local(0, baseY + 4.6, 0), 4.4, 5.2, 3.2, shade(stone, 1.04), yaw);
  b.box(...local(0, baseY + 6.4, 0.4), 4.9, 1.1, 3.5, shade(C.terracotta, 0.9), yaw); // sash
  for (const side of [-1, 1]) {
    b.beam(local(side * 2.5, baseY + 6.6, 0.2), local(side * 3.4, baseY + 3.4, 1.6), 0.85, shade(stone, 1.0));
    b.beam(local(side * 3.4, baseY + 3.4, 1.6), local(side * 1.5, baseY + 2.9, 3.1), 0.7, shade(stone, 1.03));
  }
  // Head with tiered crown and calm ember eyes.
  b.sphere(...local(0, baseY + 8.6, 0), 1.85, shade(stone, 1.08), 0, 1.12);
  for (let i = 0; i < 3; i++) {
    b.cylinder(...local(0, baseY + 10.1 + i * 0.95, 0), 1.45 - i * 0.36, 1.2 - i * 0.36, 0.95,
      shade(C.gold, 0.85 + i * 0.1), 9);
  }
  for (const side of [-1, 1]) {
    b.sphere(...local(side * 0.68, baseY + 8.85, 1.68), 0.2, C.ember, 1.8);
    b.beam(local(side * 1.8, baseY + 8.4, 0), local(side * 2.0, baseY + 6.9, 0), 0.34, shade(stone, 1.0));
  }
  // The great bowl, rim glowing.
  b.cylinder(...local(0, baseY + 2.4, 3.4), 1.5, 2.3, 1.15, shade(stone, 1.1), 12);
  b.disc(...local(0, baseY + 3.58, 3.4), 2.15, C.ember, 14, 1.5);
}

function motherBanyan(b, x, z, rng) {
  const y = heightAt(x, z);
  // Braided trunk of fused aerial roots.
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const bx = x + Math.cos(a) * 2.6;
    const bz = z + Math.sin(a) * 2.6;
    b.beam([bx, y - 0.5, bz], [x + Math.cos(a) * 1.1, y + 11, z + Math.sin(a) * 1.1], 0.85,
      shade(C.woodDark, 0.9 + rng() * 0.25));
  }
  // Vast canopy.
  for (let i = 0; i < 9; i++) {
    const a = rng() * Math.PI * 2;
    const r = rng() * 9;
    b.sphere(x + Math.cos(a) * r, y + 13.5 + rng() * 3.4, z + Math.sin(a) * r,
      5.2 + rng() * 3.2, shade(C.jungle, 0.95 + rng() * 0.45), 0, 0.62);
  }
  // Hanging roots with lanterns.
  for (let i = 0; i < 14; i++) {
    const a = rng() * Math.PI * 2;
    const r = 5 + rng() * 8;
    const rx = x + Math.cos(a) * r;
    const rz = z + Math.sin(a) * r;
    const top = y + 12.5;
    const bottom = Math.max(heightAt(rx, rz) + 0.4, top - 6 - rng() * 4);
    b.beam([rx, top, rz], [rx + (rng() - 0.5), bottom, rz + (rng() - 0.5)], 0.13, shade(C.woodDark, 1.1));
    if (i % 2 === 0) b.sphere(rx, bottom + 1.4, rz, 0.34, [1.0, 0.62, 0.22], 1.5, 1.2);
  }
}

function stoneHeads(b, x, z, rng) {
  const stone = [0.52, 0.48, 0.44];
  const spots = [[-6, -3, 0.6], [4, -7, -0.4], [7, 4, 2.4], [-4, 7, 1.2]];
  for (const [ox, oz, yaw] of spots) {
    const px = x + ox, pz = z + oz;
    const y = heightAt(px, pz);
    const s = 2.6 + rng() * 1.2;
    b.box(px, y + s * 0.42, pz, s * 0.82, s * 0.95, s * 0.9, shade(stone, 0.95 + rng() * 0.15), yaw);
    b.box(px, y + s * 0.98, pz, s * 0.9, s * 0.22, s * 0.98, shade(stone, 1.08), yaw); // brow slab
    const cs = Math.cos(yaw), sn = Math.sin(yaw);
    for (const side of [-1, 1]) {
      const ex = px + (side * s * 0.2) * cs + (s * 0.47) * sn;
      const ez = pz - (side * s * 0.2) * sn + (s * 0.47) * cs;
      b.sphere(ex, y + s * 0.62, ez, 0.17, C.ember, 1.3);
    }
    const nx = px + (s * 0.52) * sn, nz = pz + (s * 0.52) * cs;
    b.box(nx, y + s * 0.38, nz, 0.4, s * 0.4, 0.35, shade(stone, 1.05), yaw); // nose
  }
}

function dock(b, dockDef) {
  const { x, z, yaw } = dockDef;
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const local = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
  for (let i = 0; i < 9; i++) {
    const [px, pz] = local(-8 + i * 2, 0);
    b.box(px, 1.05, pz, 1.9, 0.22, 3.4, shade(C.woodLight, 0.9 + (i % 3) * 0.07), yaw);
  }
  for (const lx of [-8, -4, 0, 4, 8]) {
    for (const lz of [-1.5, 1.5]) {
      const [px, pz] = local(lx, lz);
      b.beam([px, -1.6, pz], [px, 1.9, pz], 0.17, C.woodDark);
    }
  }
  const [lx2, lz2] = local(8.4, 0);
  b.beam([lx2, 1.1, lz2], [lx2, 4.4, lz2], 0.12, C.woodDark);
  b.sphere(lx2, 4.7, lz2, 0.42, [1.0, 0.62, 0.22], 1.6, 1.2);
  // Crates and coiled rope at the shore end.
  const [cx, cz] = local(-7, 2.6);
  b.box(cx, 1.7, cz, 1.3, 1.3, 1.3, shade(C.woodLight, 0.85), yaw + 0.4);
  b.box(cx, 2.9, cz, 1.0, 1.0, 1.0, shade(C.woodLight, 0.95), yaw - 0.2);
}

function waterfall(b) {
  // Veil Falls: a cliff lip, falling sheet and plunge pool rocks.
  const x = -104, z = -88;
  const topY = heightAt(x, z - 6);
  const botY = Math.max(heightAt(x, z + 7), 0.6);
  for (let i = 0; i < 5; i++) {
    const fx = x - 3 + i * 1.5;
    b.quad([fx, topY, z - 4], [fx + 1.5, topY, z - 4],
      [fx + 1.7, botY, z + 5], [fx - 0.2, botY, z + 5],
      i % 2 ? [0.62, 0.88, 0.92] : [0.82, 0.96, 0.97], 0.25);
  }
  const rng = seededRandom(4242);
  for (let i = 0; i < 8; i++) rock(b, x + (rng() - 0.5) * 13, z + 6 + rng() * 5, rng, 1.2);
  b.disc(x, botY + 0.12, z + 7, 6.5, [0.45, 0.85, 0.85], 16, 0.15);
}

function craterShrine(b, x, z) {
  const y = heightAt(x, z);
  const stone = [0.4, 0.36, 0.36];
  for (let i = 0; i < 3; i++) {
    b.box(x, y + 0.5 + i * 1.0, z, 9 - i * 2.4, 1.0, 9 - i * 2.4, shade(stone, 0.9 + i * 0.08), 0.4);
  }
  for (const [ox, oz] of [[-3.4, -3.4], [3.4, -3.4], [-3.4, 3.4], [3.4, 3.4]]) {
    b.cylinder(x + ox, y + 2.6, z + oz, 0.42, 0.36, 4.6, shade(stone, 1.05), 8);
    b.sphere(x + ox, y + 7.6, z + oz, 0.5, C.ember, 1.7);
  }
  b.prism(x, y + 7.2, z, 9.6, 2.6, 9.6, shade(C.terracotta, 0.9), 0.4);
}

export function brazierModel(b, x, z, lit, time) {
  const y = heightAt(x, z);
  const stone = [0.46, 0.4, 0.38];
  b.cylinder(x, y, z, 1.5, 1.05, 1.5, shade(stone, 0.95), 10);
  b.cylinder(x, y + 1.5, z, 1.05, 1.65, 0.95, shade(stone, 1.08), 12);
  b.disc(x, y + 2.48, z, 1.5, lit ? C.ember : [0.16, 0.14, 0.14], 14, lit ? 1.6 : 0);
  if (lit) {
    const flicker = 1 + Math.sin(time * 9 + x) * 0.16;
    b.cone(x, y + 2.5, z, 1.05 * flicker, 2.6 * flicker, [1.0, 0.5, 0.1], 9, 1.8);
    b.cone(x, y + 2.6, z, 0.62 * flicker, 1.9 * flicker, [1.0, 0.8, 0.3], 8, 2.1);
  }
  return y + 2.6;
}

// Fill a supplied MeshBuilder with the whole static world, so models.js
// stays renderer-agnostic and main owns the GPU upload.
export function fillStaticWorld(b, quality = 'high') {
  const rng = seededRandom(20261224);
  scatterVegetation(b, quality);

  // Ember Harbor stilt village along the west shore.
  const wallColors = [[0.92, 0.80, 0.60], [0.85, 0.62, 0.42], [0.70, 0.78, 0.70], [0.88, 0.70, 0.55]];
  const village = [
    [-168, 44, 1.35], [-172, 58, 1.5], [-166, 72, 1.25], [-156, 40, 1.1],
    [-152, 66, 1.45], [-146, 78, 1.2], [-176, 84, 1.55], [-158, 88, 1.3],
    [-140, 56, 1.0], [-148, 26, 1.15],
  ];
  village.forEach(([x, z, yaw], i) => stiltHouse(b, x, z, yaw, rng, wallColors[i % wallColors.length]));
  // Terrace Isle and Banyan hamlets.
  [[104, 122, 0.7], [118, 128, 0.5], [160, 70, -0.8], [172, 84, -1.0]].forEach(([x, z, yaw], i) =>
    stiltHouse(b, x, z, yaw, rng, wallColors[(i + 1) % wallColors.length]));
  [[-58, 186, 0.9], [-20, 182, -0.7], [-16, 226, 2.6]].forEach(([x, z, yaw], i) =>
    stiltHouse(b, x, z, yaw, rng, wallColors[(i + 2) % wallColors.length]));

  // Spice market.
  const awnings = [[0.85, 0.3, 0.18], [0.1, 0.5, 0.5], [0.9, 0.6, 0.15], [0.5, 0.25, 0.55], [0.3, 0.6, 0.3]];
  [[-142, 30, 0.4], [-136, 38, -0.5], [-132, 29, 0.9], [-144, 40, 1.8], [-130, 40, 2.6]]
    .forEach(([x, z, yaw], i) => marketStall(b, x, z, yaw, rng, awnings[i]));

  // Festival banner poles along the main paths and docks.
  const bannerSpots = [
    [-158, 52], [-140, 36], [-120, 38], [-96, 44], [-74, 34], [-126, -20],
    [-122, -48], [-146, -92], [108, 112], [132, 86], [196, -134], [-40, 188],
    [-196, 66], [48, -38],
  ];
  bannerSpots.forEach(([x, z], i) => bannerPole(b, x, z, awnings[i % awnings.length], rng));

  // Landmarks.
  splitGate(b, -122, -56, 0.12);
  templeStatue(b, 208, -156, 2.55);
  motherBanyan(b, -38, 196, rng);
  stoneHeads(b, 48, -48, rng);
  waterfall(b);
  craterShrine(b, -176, -112);
  for (const d of DOCKS) dock(b, d);

  // Moored spare jukungs and fishing boats near the harbor.
  for (const [x, z, yaw] of [[-206, 58, 0.8], [-198, 88, 2.2], [74, 140, 1.1], [168, -104, 0.4]]) {
    drawBoat(b, { x, z, yaw, bob: 0, sailUp: 0.25, time: 0 });
  }

  // Volcano smoke column: stacked soft spheres drifting east.
  const smokeRng = seededRandom(99);
  for (let i = 0; i < 16; i++) {
    const t = i / 16;
    const sx = -188 + t * 46 + (smokeRng() - 0.5) * 8;
    const sy = 58 + t * 44;
    const sz = -128 + t * 10 + (smokeRng() - 0.5) * 8;
    b.sphere(sx, sy, sz, 4.5 + t * 9, shade([0.92, 0.88, 0.86], 1 - t * 0.12), 0, 0.72);
  }
  // Lava rivulet down the crater flank.
  for (let i = 0; i < 9; i++) {
    const t = i / 9;
    const lx = -188 + 14 + t * 30;
    const lz = -128 + 6 + t * 16;
    b.disc(lx, heightAt(lx, lz) + 0.35, lz, 2.6 - t * 1.2, C.lava, 9, 1.7);
  }

  // Landmark name stones: small carved markers the map mirrors.
  for (const lm of LANDMARKS) {
    if (lm.kind === 'volcano') continue;
    const y = heightAt(lm.x + 4, lm.z + 4);
    if (y < 0.5) continue;
    b.box(lm.x + 4, y + 0.9, lm.z + 4, 0.9, 1.8, 0.5, shade([0.55, 0.48, 0.42], 1.05), rng() * 3);
    b.sphere(lm.x + 4, y + 2.05, lm.z + 4, 0.3, C.gold, 0.9);
  }
}

// --- dynamic actors -------------------------------------------------------

export function drawCharacter(b, opts) {
  const {
    x, y, z, yaw, walkPhase = 0, speed = 0, courier, scale = 1,
    lantern = true, sitting = false, time = 0,
  } = opts;
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const local = (lx, ly, lz) => [
    x + (lx * cs + lz * sn) * scale,
    y + ly * scale,
    z + (-lx * sn + lz * cs) * scale,
  ];
  const swing = Math.sin(walkPhase) * Math.min(1, speed / 6) * 0.62;
  const bob = Math.abs(Math.sin(walkPhase)) * 0.09 * Math.min(1, speed / 6);
  const hipY = sitting ? 0.62 : 0.95 + bob;
  // Legs (sarong trousers) and sandals.
  for (const side of [-1, 1]) {
    const phase = side * swing;
    const knee = local(side * 0.17, hipY - 0.42, Math.sin(phase) * 0.34);
    const foot = local(side * 0.18, Math.max(0.06, hipY - 0.92 + Math.max(0, Math.cos(phase)) * 0.16 * Math.min(1, speed / 6)), Math.sin(phase) * 0.52);
    b.beam(local(side * 0.17, hipY, 0), knee, 0.13 * scale, shade(courier.tunic, 0.62));
    b.beam(knee, foot, 0.105 * scale, courier.skin);
    b.box(...foot, 0.17 * scale, 0.07 * scale, 0.34 * scale, C.woodDark, yaw);
  }
  // Torso tunic, sash, backpack basket.
  b.box(...local(0, hipY + 0.42, 0), 0.62 * scale, 0.86 * scale, 0.4 * scale, courier.tunic, yaw);
  b.box(...local(0, hipY + 0.18, 0), 0.66 * scale, 0.2 * scale, 0.44 * scale, courier.sash, yaw);
  b.cylinder(...local(0, hipY + 0.28, -0.42), 0.3 * scale, 0.36 * scale, 0.62 * scale, shade(C.thatch, 1.05), 8);
  b.sphere(...local(0, hipY + 0.98, -0.42), 0.3 * scale, shade(C.terracotta, 1.05), 0, 0.7);
  // Arms; right hand carries the lantern forward.
  for (const side of [-1, 1]) {
    const phase = -side * swing;
    const shoulder = local(side * 0.4, hipY + 0.78, 0);
    const hand = side > 0 && lantern
      ? local(side * 0.48, hipY + 0.34, 0.42)
      : local(side * 0.46, hipY + 0.22, Math.sin(phase) * 0.4);
    b.beam(shoulder, hand, 0.11 * scale, courier.skin);
    b.sphere(...hand, 0.12 * scale, courier.skin);
  }
  if (lantern) {
    const lp = local(0.48, hipY + 0.02, 0.5);
    b.beam(local(0.48, hipY + 0.34, 0.42), lp, 0.035 * scale, C.woodDark);
    b.sphere(lp[0], lp[1] - 0.22 * scale, lp[2], 0.24 * scale, [1.0, 0.62, 0.2], 1.9, 1.18);
    b.cone(lp[0], lp[1] + 0.02 * scale, lp[2], 0.3 * scale, 0.2 * scale, C.woodDark, 8);
  }
  // Head, woven hat, flowing scarf.
  const headY = hipY + 1.12;
  b.sphere(...local(0, headY, 0), 0.3 * scale, courier.skin, 0, 1.08);
  b.cone(...local(0, headY + 0.16, 0), 0.62 * scale, 0.34 * scale, courier.hat, 10);
  b.cylinder(...local(0, headY + 0.13, 0), 0.31 * scale, 0.31 * scale, 0.1 * scale, courier.sash, 10);
  const scarfWave = Math.sin(time * 6 + walkPhase * 0.5) * 0.12;
  b.quad(local(-0.16, headY - 0.28, -0.2), local(0.16, headY - 0.28, -0.2),
    local(0.24 + scarfWave, headY - 0.95, -0.72 - speed * 0.05),
    local(-0.24 + scarfWave, headY - 0.95, -0.72 - speed * 0.05), courier.scarf);
  // Soft blob shadow.
  b.disc(x, y + 0.06, z, 0.62 * scale, [0.08, 0.12, 0.08], 12);
}

export function drawBoat(b, opts) {
  const { x, z, yaw, bob = 0, sailUp = 1, time = 0, heel = 0 } = opts;
  const y = 0.25 + bob;
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const local = (lx, ly, lz) => [
    x + lx * cs + lz * sn,
    y + ly + lx * heel,
    z - lx * sn + lz * cs,
  ];
  // Hull: tapered dugout with raised carved prow and stern.
  const hull = shade(C.woodDark, 1.05);
  const sections = [
    [-3.4, 0.55, 0.34], [-2.2, 0.18, 0.62], [0, 0.05, 0.72], [2.2, 0.18, 0.62], [3.6, 0.95, 0.3],
  ];
  for (let i = 0; i < sections.length - 1; i++) {
    const [z0, y0, w0] = sections[i];
    const [z1, y1, w1] = sections[i + 1];
    b.quad(local(-w0, y0 + 0.55, z0), local(w0, y0 + 0.55, z0), local(w1, y1 + 0.55, z1), local(-w1, y1 + 0.55, z1), shade(hull, 1.12));
    b.quad(local(-w0, y0 + 0.55, z0), local(-w1, y1 + 0.55, z1), local(0, y1 - 0.35, z1), local(0, y0 - 0.35, z0), hull);
    b.quad(local(w1, y1 + 0.55, z1), local(w0, y0 + 0.55, z0), local(0, y0 - 0.35, z0), local(0, y1 - 0.35, z1), shade(hull, 0.88));
  }
  // Painted stripe and prow curl.
  b.box(...local(0, 0.78, 3.45), 0.34, 0.5, 0.9, C.terracotta, yaw);
  b.sphere(...local(0, 1.55, 3.75), 0.3, C.gold, 0.5);
  // Outrigger floats on bamboo spars.
  for (const side of [-1, 1]) {
    for (const lz of [-1.5, 1.4]) {
      b.beam(local(0, 0.85, lz), local(side * 2.5, 0.62, lz), 0.09, C.woodLight);
    }
    b.beam(local(side * 2.5, 0.28, -2.5), local(side * 2.5, 0.34, 2.5), 0.21, shade(C.woodLight, 0.95));
    b.cone(...local(side * 2.5, 0.3, 2.5), 0.21, 0.8, shade(C.woodLight, 1.05), 7);
  }
  // Mast, boom and the woven tanja sail with a sun emblem.
  const mastTop = local(0, 6.4, 0.3);
  b.beam(local(0, 0.6, 0.3), mastTop, 0.11, C.woodDark);
  const sailH = 4.6 * sailUp;
  if (sailUp > 0.05) {
    const billow = 0.55 + Math.sin(time * 1.7) * 0.08;
    const a = local(0, 6.25, 0.3);
    const c = local(0, 6.25 - sailH, 0.3);
    const d = local(0, 6.25 - sailH * 0.92, -3.6);
    const e = local(0, 6.25 - sailH * 0.18, -3.9);
    const mid = local(billow, 6.25 - sailH * 0.55, -1.8);
    const sailCol = [0.98, 0.88, 0.68];
    b.tri(a, e, mid, sailCol, 0.32);
    b.tri(e, d, mid, shade(sailCol, 0.96), 0.32);
    b.tri(d, c, mid, shade(sailCol, 0.92), 0.32);
    b.tri(c, a, mid, shade(sailCol, 0.99), 0.32);
    // Woven stripes and a small sun emblem on the sail.
    for (const t of [0.3, 0.55, 0.8]) {
      const y0 = 6.25 - sailH * t;
      b.beam(local(billow * 0.55, y0, -0.4), local(billow * 0.55, y0 - sailH * 0.06, -3.4), 0.07, C.terracotta);
    }
    const sunP = local(billow + 0.04, 6.25 - sailH * 0.52, -1.8);
    b.sphere(sunP[0], sunP[1], sunP[2], 0.42, C.ember, 0.35, 1);
    b.beam(a, e, 0.06, C.woodDark);
    b.beam(c, d, 0.06, C.woodDark);
  }
  // Cargo baskets and a stern lantern.
  b.cylinder(...local(-0.3, 0.75, -2.2), 0.34, 0.4, 0.55, shade(C.thatch, 1.05), 8);
  b.cylinder(...local(0.32, 0.75, -1.5), 0.3, 0.36, 0.5, shade(C.thatch, 0.95), 8);
  const lp = local(0, 1.7, -3.3);
  b.beam(local(0, 0.8, -3.3), lp, 0.06, C.woodDark);
  b.sphere(lp[0], lp[1] + 0.25, lp[2], 0.3, [1.0, 0.62, 0.2], 1.7, 1.18);
}

export function drawBird(b, x, y, z, yaw, flap) {
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const local = (lx, ly, lz) => [x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs];
  const body = [0.95, 0.94, 0.9];
  b.sphere(x, y, z, 0.32, body, 0, 0.8);
  b.sphere(...local(0, 0.12, 0.42), 0.2, body);
  b.cone(...local(0, 0.05, 0.62), 0.09, 0.34, [0.95, 0.6, 0.15], 6);
  for (const side of [-1, 1]) {
    const tip = local(side * 1.5, Math.sin(flap) * 0.75, -0.25);
    b.tri(local(0, 0.1, 0.3), local(0, 0.1, -0.45), tip, shade(body, 0.92));
    b.tri(local(side * 0.15, 0.08, -0.4), local(side * 0.5, 0.05, -0.95), local(-side * 0.15, 0.08, -0.4), shade(body, 0.85));
  }
}

export function drawRouteOrb(b, x, y, z, pulse) {
  const r = 0.27 + pulse * 0.08;
  b.sphere(x, y, z, r, [1.0, 0.62, 0.14], 1.15, 1);
  b.sphere(x, y, z, r * 0.52, [1, 0.9, 0.62], 1.4, 1);
}

export function drawCollectible(b, x, y, z, kind, time) {
  if (kind === 'spice') {
    b.cylinder(x, y, z, 0.42, 0.34, 0.55, shade(C.thatch, 1.05), 8);
    b.cone(x, y + 0.55, z, 0.34, 0.5, [0.9, 0.45, 0.1], 8, 0.35);
    b.sphere(x, y + 1.35 + Math.sin(time * 3 + x) * 0.12, z, 0.17, C.gold, 1.8);
  } else {
    // Sun shell: a glowing spiral disc half-buried in the sand.
    b.sphere(x, y + 0.22, z, 0.42, [1.0, 0.82, 0.55], 0.8, 0.55);
    b.sphere(x, y + 0.34, z, 0.24, [0.95, 0.55, 0.3], 1.0, 0.55);
    b.sphere(x, y + 1.0 + Math.sin(time * 2.6 + z) * 0.1, z, 0.13, C.gold, 1.8);
  }
}
