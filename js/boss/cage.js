// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  THE CAGE: an animal is locked in a cage (tile "Z"), guarded by a boss:
//    Stage 5  - the SEAL     (the Prawn King, in the corner of his arena)
//    Stage 8  - the PUFFIN   (the Giant Mantis Shrimp, in its room)
//    Stage 10 - the OCTOPUS  (the Jellyfish Queen, in her arena)
//    Stage 13 - the TURTLE   (the Giant Pistol Shrimp, in its room)
//  (The ORCA has no cage: beating the final boss unlocks it.)
//  (each animal's cageStage, player/animals.js). Beat the guard and it
//  drops the CAGE KEY (tile "J"). Pick it up, walk to the cage, and the
//  animal is free: you can play as it from then on (core/save.js remembers).
//  Already freed? Then there's no cage.
// =====================================================================

const CAGE_SPOT = { col: 3, row: 2 }; // the top-left corner of the arena

let cagedAnimal = null; // the animal in this stage's cage (its id), or null

// Which animal is waiting in a cage on this stage? (null = none)
function cagedAnimalFor(stageNumber) {
  const id = ANIMAL_ORDER.find(a => ANIMALS[a].cageStage === stageNumber);
  return id && !isUnlocked(id) ? id : null;   // player/animals.js
}

// Called at the start of every stage (world/stage.js).
function setUpCage() {
  cagedAnimal = cagedAnimalFor(stage);
  player.hasCageKey = false;
  if (!cagedAnimal) return;
  const spot = isBossStage(stage) ? CAGE_SPOT
             : cageSpotIn(miniBossRoom) || clearUrchinsAround(cageSpotIn(miniBossRoom, true)); // world/map.js
  if (spot) map[spot.row][spot.col] = "Z";
  else cagedAnimal = null; // (no room for a cage: it'll be on a later run)
}

// A spot for the cage in the mini boss's room: open floor all around it
// (so it never blocks the way), as far from the middle as possible.
// urchinsOk = sea urchins may be in the way (then clearUrchinsAround moves
// them: in a small room, an urchin can sit in the only good spot).
function cageSpotIn(room, urchinsOk = false) {
  if (!room) return null;
  const open = (col, row) => map[row] && (map[row][col] === "." || (urchinsOk && map[row][col] === "U"));
  let best = null;
  for (let row = room.y + 1; row < room.y + room.h - 1; row++) {
    for (let col = room.x + 1; col < room.x + room.w - 1; col++) {
      let roomy = true;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (!open(col + dc, row + dr)) roomy = false;
      if (!roomy) continue; // open floor all around
      // (not under the giant: it covers the tiles right around the middle)
      if (Math.abs(col - room.cx) < 2 && Math.abs(row - room.cy) < 2) continue;
      const far = manhattan(col, row, room.cx, room.cy);
      if (!best || far > best.far) best = { col, row, far };
    }
  }
  return best;
}

// Take away any sea urchins on and around this spot (so the cage has room).
function clearUrchinsAround(spot) {
  if (!spot) return null;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (map[spot.row + dr][spot.col + dc] === "U") map[spot.row + dr][spot.col + dc] = ".";
    }
  }
  return spot;
}

// The guard was beaten (a boss, or a mini boss): it drops the cage key
// near where it fell. Returns true if it did.
function dropCageKey(guard) {
  if (!cagedAnimal) return false;
  const spot = findFloorSpots(guard)[1] || findFloorSpots(guard)[0] || findFloorSpots(player)[0];
  if (!spot) return false;
  map[spot.row][spot.col] = "J";
  return true;
}

// Walked onto the cage key (called from core/update.js).
function pickUpCageKey(col, row) {
  map[row][col] = ".";
  player.hasCageKey = true;
  const c = tileCenter(col, row);
  celebrate(c.x, c.y, { color: "#cfd8dc", particles: 16, beep: "key" });
  message = "You got the CAGE KEY! Go free the " + ANIMALS[cagedAnimal].name + "!";
}

// Standing next to the cage (called from core/update.js every frame).
function checkCage(col, row) {
  for (const [dc, dr] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    if (!map[row + dr] || map[row + dr][col + dc] !== "Z") continue;
    if (player.hasCageKey) freeCagedAnimal(col + dc, row + dr);
    else notice("cage", "The " + ANIMALS[cagedAnimal].name + " is locked in a cage! Beat the boss to get the key."); // core/config.js
  }
}

function freeCagedAnimal(col, row) {
  const name = ANIMALS[cagedAnimal].name;
  freeAnimal(cagedAnimal); // core/save.js: yours to play as, from now on
  map[row][col] = ".";
  player.hasCageKey = false;
  cagedAnimal = null;
  const c = tileCenter(col, row);
  celebrate(c.x, c.y, { color: "#ffd700", particles: 40, speed: 5, text: "FREE!", textColor: "#ffd700",
                        textRise: 30, shake: [6, 14], beep: "upgrade" });
  burst(c.x, c.y, "#ff6fb5", 16, 3); // little pink hearts... well, sparkles
  message = "You freed the " + name.toUpperCase() + "! Pick it on the title screen to play as it.";
}
