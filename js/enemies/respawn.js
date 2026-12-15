// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  RESPAWNING: every time a shrimp dies, a new one of the same kind
//  shows up later, far from the penguin and off-screen.
// =====================================================================

// (How long until a new one appears depends on how hard the stage is:
// core/difficulty.js.)
const RESPAWN_MIN_STEPS = 10; // new shrimp appear at least this many steps from the penguin

// Countdowns until new shrimp appear (one for each shrimp that died).
// Each one is { time, kind } so a mantis comes back as a mantis.
const respawnTimers = [];

// (Not "extra" shrimp from nests and trap rooms: world/rooms.js.)
function shrimpDied(shrimp) {
  if (shrimp.extra) return;
  respawnTimers.push({ time: Math.round(difficulty("respawnWait")), kind: shrimp.kind });
}

function updateRespawns() {
  // No respawning in the boss arena: the boss summons his own minions.
  if (isBossStage(stage)) {
    respawnTimers.length = 0;
    return;
  }
  for (let i = respawnTimers.length - 1; i >= 0; i--) {
    const timer = respawnTimers[i];
    timer.time -= 1;
    if (timer.time > 0) continue;
    if (respawnShrimp(timer.kind)) respawnTimers.splice(i, 1); // done!
    else timer.time = 60; // no good spot right now; try again in a second
  }
}

// Put a new shrimp somewhere far from the penguin and off-screen
// (so it doesn't pop up right in front of you).
function respawnShrimp(kind) {
  const spots = findFloorSpots(player, {
    minSteps: RESPAWN_MIN_STEPS,
    test: spot => !tileOnScreen(spot.col, spot.row) && !shrimpOnTile(spot.col, spot.row),
  });
  if (spots.length === 0) return false;
  const spot = randomItem(spots);
  const shrimp = makeShrimp(spot.col, spot.row, bestPatrolAxis(spot.col, spot.row).axis, kind);
  maybeCrownRespawn(shrimp); // enemies/champions.js: sometimes a champion
  enemies.push(shrimp);
  return true;
}

// Can the camera see this tile right now (with a little extra margin)?
function tileOnScreen(col, row) {
  const x = col * TILE;
  const y = row * TILE;
  return x > camera.x - 2 * TILE && x < camera.x + camera.w + TILE &&
         y > camera.y - 2 * TILE && y < camera.y + camera.h + TILE;
}
