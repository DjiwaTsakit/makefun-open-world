// Staged screenshot scenes (?shot=cover|dashboard|map|boat). Each one
// poses the real game — same world, HUD and quest state a player reaches —
// so the entry screenshots are honest renders of the game's own code.

export function applyShotScene(game, settings, hud, resetRun) {
  const shot = game.shotMode;
  settings.timeOfDay = 'dawn';
  settings.mode = 'story';
  settings.courier = 'sari';
  settings.showRoute = true;

  if (shot === 'dashboard') {
    game.screen = 'dashboard';
    game.time = 26;
    return;
  }

  resetRun();
  game.screen = 'playing';
  document.getElementById('dashboard').classList.add('hidden');
  game.time = 18.5;
  game.elapsed = 754;

  if (shot === 'cover') {
    // Terrace Ridge at dawn: courier foreground, golden route descending
    // past the stilt village, volcano smoking over the strait.
    game.quest.lit.add('harbor');
    game.quest.tokens = 65;
    game.quest.spice.add(0);
    game.quest.shells.add(0);
    game.quest.shells.add(1);
    game.quest.shells.add(2);
    game.quest.discovered.add('terraces');
    game.quest.discovered.add('harbor');
    game.quest.discovered.add('market');
    game.player.placeAt(-60, 42, -2.12);
    game.player.walkPhase = 2.4;
    game.player.speed = 5.2;
    game.cameraYaw = -2.12;
    game.cameraPitch = 0.3;
    game.cameraDist = 14;
  } else if (shot === 'map') {
    game.quest.lit.add('harbor');
    game.quest.lit.add('gate');
    game.quest.tokens = 120;
    game.quest.spice.add(0);
    game.quest.spice.add(1);
    game.quest.shells.add(0);
    game.quest.shells.add(1);
    game.quest.shells.add(2);
    game.quest.shells.add(3);
    for (const id of ['harbor', 'market', 'terraces', 'gate', 'waterfall', 'heads']) {
      game.quest.discovered.add(id);
    }
    game.player.placeAt(-158, 58, 2.2);
    game.cameraYaw = 2.2;
    game.mapOpen = true;
  } else if (shot === 'boat') {
    game.quest.lit.add('harbor');
    game.quest.lit.add('gate');
    game.quest.lit.add('terrace');
    game.quest.tokens = 165;
    game.quest.spice.add(0);
    game.quest.spice.add(1);
    game.quest.spice.add(3);
    game.quest.shells.add(0);
    game.quest.shells.add(1);
    game.quest.shells.add(2);
    game.quest.shells.add(3);
    game.boat.x = 96;
    game.boat.z = -52;
    game.boat.yaw = 2.32;
    game.boat.speed = 11.5;
    game.boat.sailUp = 1;
    game.boat.heel = 0.045;
    game.player.sailing = true;
    game.player.x = game.boat.x;
    game.player.z = game.boat.z;
    game.player.yaw = game.boat.yaw;
    // Offset the camera so the woven sail reads broadside, not edge-on.
    game.cameraYaw = 1.78;
    game.cameraPitch = 0.24;
    game.cameraDist = 18.5;
    for (let i = 0; i < 5; i++) {
      game.particles.burst(
        game.boat.x - Math.sin(game.boat.yaw) * (3 + i * 2.2), 0.35,
        game.boat.z - Math.cos(game.boat.yaw) * (3 + i * 2.2),
        7, [0.92, 0.98, 0.98], 1.1 + i * 0.35, 1.6, 0.7);
    }
  }
}
