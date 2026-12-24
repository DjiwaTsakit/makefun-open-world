// Quests: the five-brazier festival chain, side errands, discoveries,
// route guidance (golden orbs + map dashes) and completion scoring.

import { BRAZIERS, DOCKS, SPICE_BUNDLES, SUN_SHELLS, LANDMARKS } from './world-data.js';
import { heightAt } from './terrain.js';

export class QuestState {
  constructor(mode) {
    this.mode = mode;
    this.lit = new Set();
    this.spice = new Set();
    this.shells = new Set();
    this.discovered = new Set();
    this.talked = new Set();
    this.startedAt = null;
    this.finishedAt = null;
    this.tokens = 0;
  }

  get currentBrazier() {
    return BRAZIERS.find((b) => !this.lit.has(b.id)) || null;
  }

  get allLit() {
    return this.lit.size === BRAZIERS.length;
  }

  objective() {
    const b = this.currentBrazier;
    if (!b) {
      return {
        title: 'The Ember Festival',
        task: 'All five braziers burn. Return to Ember Harbor for the drums',
        x: -156, z: 50, place: 'Ember Harbor',
      };
    }
    return { title: b.name, task: b.task, x: b.x, z: b.z, place: b.place, hint: b.hint, travel: b.travel };
  }

  lightBrazier(id, now) {
    if (this.lit.has(id)) return false;
    this.lit.add(id);
    this.tokens += 25;
    if (this.allLit && !this.finishedAt) this.finishedAt = now;
    return true;
  }

  score(elapsedSeconds) {
    let score = this.lit.size * 1000 + this.spice.size * 150 + this.shells.size * 60
      + this.discovered.size * 80 + this.tokens;
    if (this.allLit && this.mode === 'rush') {
      score += Math.max(0, 1800 - Math.floor(elapsedSeconds)) * 2;
    }
    return score;
  }
}

// Route guidance: if the objective is across water, guide via the nearest
// docks so the golden orbs never lead the courier into the sea on foot.
export function routePoints(from, objective, sailing) {
  const points = [{ x: from.x, z: from.z }];
  const objectiveOnLand = heightAt(objective.x, objective.z) > 0.4;
  const fromOnLand = heightAt(from.x, from.z) > 0.4;
  const straight = Math.hypot(objective.x - from.x, objective.z - from.z);
  const crossesWater = (() => {
    for (let i = 1; i < 10; i++) {
      const t = i / 10;
      if (heightAt(from.x + (objective.x - from.x) * t, from.z + (objective.z - from.z) * t) < -1.2) return true;
    }
    return false;
  })();
  if (!sailing && objectiveOnLand && fromOnLand && crossesWater && straight > 90) {
    const nearDock = nearestDock(from);
    const farDock = nearestDock(objective);
    if (nearDock && farDock && nearDock.id !== farDock.id) {
      points.push({ x: nearDock.x, z: nearDock.z });
      points.push({ x: farDock.x, z: farDock.z });
    }
  }
  if (sailing && objectiveOnLand && straight > 90) {
    // Under sail, guide via a sea channel to the objective's dock so
    // the route orbs never lead the jukung across an island.
    const farDock = nearestDock(objective);
    const legCrossesLand = (a, b) => {
      for (let i = 1; i < 14; i++) {
        const t = i / 14;
        if (heightAt(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t) > 0.2) return true;
      }
      return false;
    };
    if (farDock && legCrossesLand(from, farDock)) {
      const channels = [
        { x: -238, z: 10 }, { x: -150, z: 196 }, { x: 30, z: 204 },
        { x: 150, z: 196 }, { x: 232, z: 122 }, { x: 288, z: 6 },
        { x: 128, z: -204 }, { x: -70, z: -216 }, { x: 96, z: -96 },
      ];
      let best = null;
      let bestCost = Infinity;
      for (const wp of channels) {
        if (legCrossesLand(from, wp) || legCrossesLand(wp, farDock)) continue;
        const cost = Math.hypot(wp.x - from.x, wp.z - from.z)
          + Math.hypot(farDock.x - wp.x, farDock.z - wp.z);
        if (cost < bestCost) { bestCost = cost; best = wp; }
      }
      if (best) points.push(best);
      points.push({ x: farDock.x, z: farDock.z });
    } else if (farDock) {
      points.push({ x: farDock.x, z: farDock.z });
    }
  }
  points.push({ x: objective.x, z: objective.z });
  return points;
}

export function nearestDock(point) {
  let best = null;
  let bestDist = Infinity;
  for (const dock of DOCKS) {
    const d = Math.hypot(dock.x - point.x, dock.z - point.z);
    if (d < bestDist) { bestDist = d; best = dock; }
  }
  return best;
}

// Sample points along the route polyline for the floating golden orbs.
export function routeOrbs(points, spacing = 9, maxOrbs = 26) {
  const orbs = [];
  let carry = spacing * 0.7;
  for (let i = 0; i < points.length - 1 && orbs.length < maxOrbs; i++) {
    const a = points[i];
    const b = points[i + 1];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    let d = carry;
    while (d < len && orbs.length < maxOrbs) {
      const t = d / len;
      const x = a.x + (b.x - a.x) * t;
      const z = a.z + (b.z - a.z) * t;
      orbs.push({ x, z, y: Math.max(heightAt(x, z), 0) + 1.7 });
      d += spacing;
    }
    carry = d - len;
  }
  return orbs;
}

export function nearbyCollectibles(state, player, radius = 3.2) {
  const found = [];
  SPICE_BUNDLES.forEach((bundle, i) => {
    if (!state.spice.has(i) && Math.hypot(bundle.x - player.x, bundle.z - player.z) < radius) {
      found.push({ kind: 'spice', index: i, ...bundle });
    }
  });
  SUN_SHELLS.forEach((shell, i) => {
    if (!state.shells.has(i) && Math.hypot(shell.x - player.x, shell.z - player.z) < radius) {
      found.push({ kind: 'shell', index: i, ...shell });
    }
  });
  return found;
}

export function checkDiscoveries(state, player) {
  const newly = [];
  for (const lm of LANDMARKS) {
    if (state.discovered.has(lm.id)) continue;
    if (Math.hypot(lm.x - player.x, lm.z - player.z) < 42) {
      state.discovered.add(lm.id);
      state.tokens += 10;
      newly.push(lm);
    }
  }
  return newly;
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}
