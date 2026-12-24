// Nusara: Ember Archipelago — main glue: dashboard, game loop, camera,
// interactions, quest progression and the staged screenshot scenes.

import { Renderer, MeshBuilder } from './renderer.js';
import { buildTerrain, heightAt } from './terrain.js';
import { fillStaticWorld, drawCharacter, drawBoat, drawBird, drawRouteOrb, drawCollectible, brazierModel } from './models.js';
import { Player, Boat, makeVillagers, BirdFlock, Particles } from './entities.js';
import { QuestState, routePoints, routeOrbs, nearbyCollectibles, checkDiscoveries, formatClock } from './quests.js';
import { Hud } from './hud.js';
import { Input } from './input.js';
import { GameAudio } from './audio.js';
import { lightingFor } from './lighting.js';
import {
  COURIERS, MODES, DIFFICULTIES, REGIONS, TIMES_OF_DAY, defaultSettings,
} from './config.js';
import { BRAZIERS, LANDMARKS, ISLANDS, SPICE_BUNDLES, SUN_SHELLS } from './world-data.js';
import { applyShotScene } from './shots.js';

const settings = defaultSettings();
try {
  const saved = JSON.parse(localStorage.getItem('nusara-settings') || 'null');
  if (saved) Object.assign(settings, saved);
} catch { /* private mode: defaults are fine */ }

const glCanvas = document.getElementById('gl');
const hudCanvas = document.getElementById('hud');
let renderer;
try {
  renderer = new Renderer(glCanvas);
} catch (err) {
  document.getElementById('fallback').classList.remove('hidden');
  throw err;
}
const hud = new Hud(hudCanvas);
const input = new Input(glCanvas);
const audio = new GameAudio();

let staticQuality = null;
function buildWorld(quality) {
  if (staticQuality === quality) return;
  staticQuality = quality;
  const builder = new MeshBuilder();
  buildTerrain(builder);
  fillStaticWorld(builder, quality);
  renderer.uploadStatic(builder);
}
buildWorld(settings.quality);

const game = {
  screen: 'dashboard', // dashboard | playing | paused | finished
  settings,
  courier: COURIERS[0],
  difficulty: DIFFICULTIES[1],
  player: null,
  boat: new Boat(),
  villagers: makeVillagers(),
  flocks: [
    new BirdFlock(-150, 30, 55, 34, 8),
    new BirdFlock(190, -130, 48, 38, 7),
    new BirdFlock(-40, 190, 52, 32, 7),
  ],
  particles: new Particles(),
  quest: new QuestState(settings.mode),
  cameraYaw: 2.2,
  cameraPitch: 0.34,
  cameraDist: 13.5,
  elapsed: 0,
  rushLeft: 0,
  prompt: null,
  dialogue: null,
  dialogueUntil: 0,
  mapOpen: false,
  journalOpen: false,
  finishShown: false,
  time: 0,
  shotMode: new URLSearchParams(location.search).get('shot'),
};

function currentCourier() {
  return COURIERS.find((c) => c.id === settings.courier) || COURIERS[0];
}
function currentDifficulty() {
  return DIFFICULTIES.find((d) => d.id === settings.difficulty) || DIFFICULTIES[1];
}

function resetRun() {
  game.courier = currentCourier();
  game.difficulty = currentDifficulty();
  game.player = new Player(game.courier, game.difficulty);
  const region = REGIONS.find((r) => r.id === settings.region) || REGIONS[0];
  game.player.placeAt(region.x, region.z, region.yaw);
  game.cameraYaw = region.yaw;
  game.cameraPitch = 0.34;
  game.cameraDist = 13.5;
  game.boat = new Boat();
  game.quest = new QuestState(settings.mode);
  game.elapsed = 0;
  game.rushLeft = game.difficulty.rushSeconds;
  game.mapOpen = false;
  game.journalOpen = false;
  game.dialogue = null;
  game.finishShown = false;
  game.particles = new Particles();
}

resetRun();

// --- dashboard ------------------------------------------------------------

function optionButtons(containerId, items, key, render) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';
  for (const item of items) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'option' + (settings[key] === item.id ? ' selected' : '');
    btn.innerHTML = render(item);
    btn.addEventListener('click', () => {
      settings[key] = item.id;
      audio.ensureStarted();
      audio.uiClick();
      optionButtons(containerId, items, key, render);
      if (key === 'courier' || key === 'region') resetRun();
      saveSettings();
    });
    container.appendChild(btn);
  }
}

function rgb(c) {
  return `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`;
}

function buildDashboard() {
  optionButtons('mode-options', MODES, 'mode',
    (m) => `<span class="name">${m.name}</span><span class="blurb">${m.blurb}</span>`);
  optionButtons('courier-options', COURIERS, 'courier',
    (c) => `<span class="name"><span class="swatch" style="background:${rgb(c.tunic)}"></span>${c.name}</span><span class="blurb">${c.role}. ${c.blurb}</span>`);
  optionButtons('region-options', REGIONS, 'region',
    (r) => `<span class="name">${r.name}</span><span class="blurb">${r.blurb}</span>`);
  optionButtons('difficulty-options', DIFFICULTIES, 'difficulty',
    (d) => `<span class="name">${d.name}</span><span class="blurb">${d.blurb}</span>`);
  const timeSelect = document.getElementById('time-select');
  timeSelect.innerHTML = TIMES_OF_DAY.map((t) => `<option value="${t.id}">${t.name}</option>`).join('');
  timeSelect.value = settings.timeOfDay;
  timeSelect.addEventListener('change', () => { settings.timeOfDay = timeSelect.value; saveSettings(); });
  const quality = document.getElementById('quality-select');
  quality.value = settings.quality;
  quality.addEventListener('change', () => {
    settings.quality = quality.value;
    buildWorld(settings.quality);
    saveSettings();
  });
  bindCheck('music-check', 'music');
  bindCheck('sound-check', 'sound');
  bindCheck('route-check', 'showRoute');
  bindCheck('invert-check', 'invertY');
}

function bindCheck(id, key) {
  const el = document.getElementById(id);
  el.checked = settings[key];
  el.addEventListener('change', () => {
    settings[key] = el.checked;
    syncAudioSettings();
    saveSettings();
  });
}

function saveSettings() {
  try { localStorage.setItem('nusara-settings', JSON.stringify(settings)); } catch { /* ignore */ }
}

function syncAudioSettings() {
  audio.musicOn = settings.music;
  audio.soundOn = settings.sound;
  for (const [id, key] of [['music-check', 'music'], ['sound-check', 'sound'], ['route-check', 'showRoute']]) {
    const el = document.getElementById(id);
    if (el) el.checked = settings[key];
  }
  const pm = document.getElementById('pause-music');
  const ps = document.getElementById('pause-sound');
  const pr = document.getElementById('pause-route');
  if (pm) pm.checked = settings.music;
  if (ps) ps.checked = settings.sound;
  if (pr) pr.checked = settings.showRoute;
}

document.getElementById('start-button').addEventListener('click', () => {
  audio.ensureStarted();
  syncAudioSettings();
  resetRun();
  buildWorld(settings.quality);
  game.screen = 'playing';
  document.getElementById('dashboard').classList.add('hidden');
  const objective = game.quest.objective();
  hud.showToast('🏮 The Ember Festival', objective.task, 5.5);
});
document.getElementById('resume-button').addEventListener('click', () => {
  game.screen = 'playing';
  document.getElementById('pause').classList.add('hidden');
});
document.getElementById('restart-button').addEventListener('click', backToDashboard);
document.getElementById('finish-restart').addEventListener('click', backToDashboard);
document.getElementById('finish-roam').addEventListener('click', () => {
  game.screen = 'playing';
  document.getElementById('finish').classList.add('hidden');
});
for (const [id, key] of [['pause-music', 'music'], ['pause-sound', 'sound'], ['pause-route', 'showRoute']]) {
  document.getElementById(id).addEventListener('change', (e) => {
    settings[key] = e.target.checked;
    syncAudioSettings();
    saveSettings();
  });
}

function backToDashboard() {
  game.screen = 'dashboard';
  document.getElementById('pause').classList.add('hidden');
  document.getElementById('finish').classList.add('hidden');
  document.getElementById('dashboard').classList.remove('hidden');
  resetRun();
}

buildDashboard();
syncAudioSettings();

// --- helpers --------------------------------------------------------------

function focusPoint() {
  return game.player.sailing
    ? { x: game.boat.x, z: game.boat.z, yaw: game.boat.yaw, y: 1.2 }
    : { x: game.player.x, z: game.player.z, yaw: game.player.yaw, y: game.player.y };
}

function regionName() {
  const f = focusPoint();
  let best = null;
  let bestDist = Infinity;
  for (const lm of LANDMARKS) {
    const d = Math.hypot(lm.x - f.x, lm.z - f.z);
    if (d < bestDist) { bestDist = d; best = lm; }
  }
  if (best && bestDist < 78) return best.name;
  for (const isle of ISLANDS) {
    if (Math.hypot(isle.x - f.x, isle.z - f.z) < isle.radius) return isle.name;
  }
  return heightAt(f.x, f.z) < -1 ? 'The Ember Strait' : 'Nusara';
}

function nearestInteraction() {
  const p = game.player;
  if (p.sailing) {
    const shoreH = heightAt(game.boat.x + Math.sin(game.boat.yaw) * 6, game.boat.z + Math.cos(game.boat.yaw) * 6);
    const nearLand = heightAt(game.boat.x, game.boat.z) > -1.25 || shoreH > -0.6;
    return nearLand
      ? { kind: 'disembark', prompt: 'E — Step ashore' }
      : { kind: null, prompt: 'Sail closer to shore to step ashore' };
  }
  for (const b of BRAZIERS) {
    if (!game.quest.lit.has(b.id) && Math.hypot(b.x - p.x, b.z - p.z) < 5.2) {
      return { kind: 'brazier', brazier: b, prompt: `E — Light the ${b.name} 🔥` };
    }
  }
  if (Math.hypot(game.boat.x - p.x, game.boat.z - p.z) < 8.5) {
    return { kind: 'board', prompt: 'E — Board the jukung ⛵' };
  }
  for (const v of game.villagers) {
    if (Math.hypot(v.x - p.x, v.z - p.z) < 4.6) {
      return { kind: 'talk', villager: v, prompt: `E — Talk to ${v.def.name}` };
    }
  }
  return { kind: null, prompt: null };
}

function doInteraction(interaction) {
  const p = game.player;
  if (interaction.kind === 'brazier') {
    const b = interaction.brazier;
    if (game.quest.lightBrazier(b.id, game.elapsed)) {
      audio.brazierLit();
      const y = heightAt(b.x, b.z) + 3;
      game.particles.burst(b.x, y, b.z, 46, [1.0, 0.62, 0.2], 2.6, 1.5, 4.2);
      game.particles.burst(b.x, y, b.z, 24, [1.0, 0.85, 0.4], 1.6, 1.9, 5.2);
      const next = game.quest.objective();
      hud.showToast(`🔥 ${b.name} lit — ${game.quest.lit.size} of 5`,
        game.quest.allLit ? 'Every brazier burns. The drums begin!' : `Next: ${next.task}`, 5.5);
      if (game.quest.allLit && !game.finishShown) {
        game.finishShown = true;
        setTimeout(showFinish, 1600);
      }
    }
  } else if (interaction.kind === 'board') {
    p.sailing = true;
    p.x = game.boat.x;
    p.z = game.boat.z;
    game.cameraYaw = game.boat.yaw;
    audio.splash();
    hud.showToast('⛵ Under sail', 'W to raise sail · A/D steer · follow the golden route', 4);
  } else if (interaction.kind === 'disembark') {
    // Step ashore toward the nearest land.
    let best = null;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      for (const r of [5, 8, 12]) {
        const x = game.boat.x + Math.sin(a) * r;
        const z = game.boat.z + Math.cos(a) * r;
        const h = heightAt(x, z);
        if (h > 0.4 && (!best || r < best.r)) best = { x, z, r };
      }
    }
    p.sailing = false;
    if (best) p.placeAt(best.x, best.z, Math.atan2(best.x - game.boat.x, best.z - game.boat.z));
    else p.placeAt(game.boat.x, game.boat.z, game.boat.yaw);
    game.cameraYaw = p.yaw;
    audio.splash();
  } else if (interaction.kind === 'talk') {
    const v = interaction.villager;
    game.dialogue = v.def;
    game.dialogueUntil = game.time + 6.5;
    if (!game.quest.talked.has(v.def.name)) {
      game.quest.talked.add(v.def.name);
      game.quest.tokens += 5;
    }
    audio.talk();
  }
}

function showFinish() {
  if (game.screen !== 'playing') return;
  game.screen = 'finished';
  const score = game.quest.score(game.elapsed);
  document.getElementById('finish-summary').innerHTML =
    `All five braziers burn across Nusara in <b>${formatClock(game.elapsed)}</b>.<br>` +
    `🌶 Spice ${game.quest.spice.size}/6 · 🐚 Shells ${game.quest.shells.size}/12 · ` +
    `✦ Landmarks ${game.quest.discovered.size}/${LANDMARKS.length}<br>` +
    `Festival score <b>${score.toLocaleString()}</b> · 🪙 ${game.quest.tokens} tokens`;
  document.getElementById('finish').classList.remove('hidden');
}

// --- per-frame update -----------------------------------------------------

function update(dt) {
  game.time += dt;
  const time = game.time;
  for (const v of game.villagers) v.update(dt, time);
  game.particles.update(dt);

  if (game.screen === 'dashboard') {
    // Slow vista orbit behind the dashboard card.
    const a = time * 0.045 + 2.4;
    game.cameraYaw = a + Math.PI;
    game.dashboardCamera = {
      pos: [-118 + Math.sin(a) * 132, 48 + Math.sin(time * 0.1) * 6, 52 + Math.cos(a) * 132],
      target: [-142, 10, -18],
    };
    return;
  }
  if (game.screen !== 'playing') return;

  game.elapsed += dt;
  if (game.quest.mode === 'rush' && !game.quest.allLit) {
    game.rushLeft -= dt;
    if (game.rushLeft <= 0) {
      game.rushLeft = 0;
      hud.showToast('⏳ The drums started without you', 'Keep going — finish the route for honour.', 5);
      game.quest.mode = 'roam';
    }
  }

  // Camera orbit.
  game.cameraYaw -= input.orbitDX * 0.0052;
  const pitchDelta = input.orbitDY * 0.0042 * (settings.invertY ? -1 : 1);
  game.cameraPitch = Math.max(0.06, Math.min(1.15, game.cameraPitch + pitchDelta));
  game.cameraDist = Math.max(7, Math.min(30, game.cameraDist + input.zoomDelta * 2.2));
  if (input.consumePress('m')) { game.mapOpen = !game.mapOpen; game.journalOpen = false; audio.uiClick(); }
  if (input.consumePress('j')) { game.journalOpen = !game.journalOpen; game.mapOpen = false; audio.uiClick(); }
  if (input.consumePress('escape')) {
    if (game.mapOpen || game.journalOpen) { game.mapOpen = false; game.journalOpen = false; }
    else {
      game.screen = 'paused';
      document.getElementById('pause-summary').textContent =
        `${game.quest.objective().task} · ${game.quest.lit.size} of 5 braziers lit · ${formatClock(game.elapsed)} on the route.`;
      document.getElementById('pause').classList.remove('hidden');
    }
  }

  const frozen = game.mapOpen || game.journalOpen;
  if (!frozen) {
    if (game.player.sailing) {
      game.boat.update(dt, input, time, game.difficulty.gust, game.courier.sail || 1, game.particles);
      game.player.x = game.boat.x;
      game.player.z = game.boat.z;
      game.player.y = 1.15 + game.boat.bob;
      game.player.yaw = game.boat.yaw;
      // Camera eases in behind the sail.
      let dy = game.boat.yaw - game.cameraYaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      if (input.forward) game.cameraYaw += dy * Math.min(1, dt * 0.7);
    } else {
      game.player.update(dt, input, game.cameraYaw, game.particles, audio);
    }
  }

  const interaction = nearestInteraction();
  game.prompt = frozen ? null : interaction.prompt;
  if (interaction.kind && input.consumePress('e')) doInteraction(interaction);
  if (game.dialogue && time > game.dialogueUntil) game.dialogue = null;

  // Pickups and discoveries.
  if (!game.player.sailing) {
    for (const found of nearbyCollectibles(game.quest, game.player)) {
      if (found.kind === 'spice') {
        game.quest.spice.add(found.index);
        game.quest.tokens += 15;
        hud.showToast('🌶 Spice bundle recovered', `${found.place} · ${game.quest.spice.size} of 6 for Pak Darto`, 4);
      } else {
        game.quest.shells.add(found.index);
        game.quest.tokens += 8;
        hud.showToast('🐚 Sun shell', `${game.quest.shells.size} of 12 gathered for the Mother Banyan`, 3.6);
      }
      audio.collect();
      game.particles.burst(found.x, heightAt(found.x, found.z) + 1.2, found.z, 18, [1, 0.8, 0.35], 1.6, 1.1, 3);
    }
  }
  for (const lm of checkDiscoveries(game.quest, focusPoint())) {
    hud.showToast(`✦ ${lm.name}`, 'Landmark discovered · +10 festival tokens', 4);
    audio.discover();
  }

  audio.update(game.player.sailing);
}

function cameraForFrame() {
  if (game.screen === 'dashboard' && game.dashboardCamera) return game.dashboardCamera;
  const f = focusPoint();
  const dist = game.cameraDist;
  const pitch = game.cameraPitch;
  const backX = Math.sin(game.cameraYaw) * Math.cos(pitch);
  const backZ = Math.cos(game.cameraYaw) * Math.cos(pitch);
  const pos = [
    f.x - backX * dist,
    f.y + 2.1 + Math.sin(pitch) * dist,
    f.z - backZ * dist,
  ];
  const floorY = Math.max(heightAt(pos[0], pos[2]), 0) + 1.4;
  if (pos[1] < floorY) pos[1] = floorY;
  return {
    pos,
    target: [f.x + Math.sin(game.cameraYaw) * 6, f.y + 2.3, f.z + Math.cos(game.cameraYaw) * 6],
  };
}

function drawDynamic(time) {
  const b = new MeshBuilder();
  const f = focusPoint();
  // Braziers with flames, plus a beacon pillar over the current objective.
  for (const brazier of BRAZIERS) {
    brazierModel(b, brazier.x, brazier.z, game.quest.lit.has(brazier.id), time);
  }
  const objective = game.quest.objective();
  if (game.screen === 'playing') {
    const oy = Math.max(heightAt(objective.x, objective.z), 0);
    b.cylinder(objective.x, oy + 2.5, objective.z, 0.16, 0.3, 24, [1.0, 0.62, 0.18], 10, 0.7);
    b.sphere(objective.x, oy + 5.4 + Math.sin(time * 2.4) * 0.5, objective.z, 0.85, [1, 0.8, 0.35], 2.0);
  }
  // Collectibles.
  SPICE_BUNDLES.forEach((bundle, i) => {
    if (game.quest.spice.has(i)) return;
    if (Math.hypot(bundle.x - f.x, bundle.z - f.z) > 260) return;
    drawCollectible(b, bundle.x, Math.max(heightAt(bundle.x, bundle.z), 0.3), bundle.z, 'spice', time);
  });
  SUN_SHELLS.forEach((shell, i) => {
    if (game.quest.shells.has(i)) return;
    if (Math.hypot(shell.x - f.x, shell.z - f.z) > 260) return;
    drawCollectible(b, shell.x, Math.max(heightAt(shell.x, shell.z), 0.25), shell.z, 'shell', time);
  });
  // Villagers.
  for (const v of game.villagers) {
    if (Math.hypot(v.x - f.x, v.z - f.z) > 300 && game.screen !== 'dashboard') continue;
    drawCharacter(b, {
      x: v.x, y: v.y + (v.idleBob || 0), z: v.z, yaw: v.yaw,
      walkPhase: v.walkPhase, speed: Math.min(v.speed, 3),
      courier: v.courier, lantern: false, time,
    });
  }
  // Birds.
  for (const flock of game.flocks) {
    for (const bird of flock.update(time)) {
      drawBird(b, bird.x, bird.y, bird.z, bird.yaw, bird.flap);
    }
  }
  // The jukung and the courier.
  drawBoat(b, {
    x: game.boat.x, z: game.boat.z, yaw: game.boat.yaw,
    bob: game.boat.bob, sailUp: game.boat.sailUp, time, heel: game.boat.heel,
  });
  drawCharacter(b, {
    x: game.player.x, y: game.player.y, z: game.player.z, yaw: game.player.yaw,
    walkPhase: game.player.walkPhase,
    speed: game.player.sailing ? 0 : game.player.speed,
    courier: game.courier, lantern: true, sitting: game.player.sailing, time,
  });
  // Golden route orbs.
  if (settings.showRoute && game.screen === 'playing' && !game.mapOpen) {
    const route = routePoints(f, objective, game.player.sailing);
    const orbs = routeOrbs(route, 9, 24);
    orbs.forEach((orb, i) => {
      const pulse = 0.5 + 0.5 * Math.sin(time * 3.4 - i * 0.85);
      drawRouteOrb(b, orb.x, orb.y + Math.sin(time * 2.2 - i * 0.7) * 0.22, orb.z, pulse);
    });
  }
  // Fireflies at dusk and night.
  if (settings.timeOfDay === 'dusk' || settings.timeOfDay === 'night') {
    for (let i = 0; i < 42; i++) {
      const a = i * 2.399 + time * 0.14;
      const r = 6 + (i % 9) * 3.4;
      const x = f.x + Math.cos(a) * r;
      const z = f.z + Math.sin(a) * r;
      const y = Math.max(heightAt(x, z), 0) + 1.2 + Math.sin(time * 1.7 + i * 1.9) * 0.7;
      const twinkle = 0.5 + 0.5 * Math.sin(time * 3.1 + i * 2.7);
      if (twinkle > 0.35) b.sphere(x, y, z, 0.11, [1, 0.85, 0.4], 2.1 * twinkle);
    }
  }
  game.particles.draw(b);
  return b;
}

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000 || 0.016));
  last = now;
  update(game.shotMode ? Math.min(dt, 1 / 60) : dt);
  const camera = cameraForFrame();
  const dynamic = drawDynamic(game.time);
  renderer.drawScene({
    camera,
    lighting: lightingFor(settings.timeOfDay),
    dynamic,
    time: game.time,
  });
  const objective = game.quest.objective();
  const route = routePoints(focusPoint(), objective, game.player.sailing);
  const projected = game.screen === 'playing'
    ? renderer.project(
      [objective.x, Math.max(heightAt(objective.x, objective.z), 0) + 6.5, objective.z],
      camera, hudCanvas.clientWidth, hudCanvas.clientHeight)
    : null;
  hud.draw({
    screen: game.screen === 'paused' || game.screen === 'finished' ? 'playing' : game.screen,
    focus: focusPoint(),
    objective,
    route,
    quest: game.quest,
    regionName: regionName(),
    cameraYaw: game.cameraYaw,
    courierName: game.courier.name,
    stamina: game.player.stamina,
    sailing: game.player.sailing,
    boatSpeed: game.boat.speed,
    mode: game.quest.mode,
    rushLeft: game.rushLeft,
    elapsed: game.elapsed,
    prompt: game.prompt,
    dialogue: game.dialogue,
    mapOpen: game.mapOpen,
    journalOpen: game.journalOpen,
    projectObjective: projected,
  });
  input.endFrame();
}

if (game.shotMode) {
  applyShotScene(game, settings, hud, resetRun);
}
requestAnimationFrame(frame);
