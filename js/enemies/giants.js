// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  MINI BOSSES: GIANT shrimp that guard a big room on some stages
//    Stage 8  - the GIANT MANTIS SHRIMP: charges faster and harder (and
//               it's dazed if it hits a wall). It guards the puffin's cage.
//    Stage 13 - the GIANT PISTOL SHRIMP: fires 3 bubbles at once.
//  They're too big to fit down the corridors, so they stay in their room.
//  They can't be frozen, cooked or buttered: ice chips them, fire burns
//  them slowly, and the belly dive and the seal's shockwave hit hard.
//  Beat one for +500 points (and, on stage 8, the puffin's cage key).
//  They use the normal mantis / pistol skills (enemies/mantis.js and
//  enemies/pistol.js), just bigger and stronger.
// =====================================================================

// (Which stages have one: MINI_BOSS_STAGES in world/map.js.)
const MINI_BOSS_SIZE = 44;        // pixels (a normal shrimp is 24)
const MINI_BOSS_FIRE_DAMAGE = 0.05; // per frame of fire breath
const MINI_BOSS_ICE_DAMAGE = 1;
const MINI_BOSS_SKILL_DAMAGE = 3;   // a belly dive

defineKind("giantMantis", {
  label: "GIANT MANTIS SHRIMP",
  miniBoss: true,
  firstStage: 999,           // never placed like a normal shrimp: see spawnMiniBoss
  hp: 24,
  iceProof: true,
  colors: kindColors("#138d75", "#0b5345"),
  minimapColor: "#ff3b3b",
  drawScale: 1.8,
  chargeBoost: 1.4,          // charges 40% faster than a mantis
  chargeDamage: 3,
  act: updateMantis,         // enemies/mantis.js
  drawExtras: drawMantisExtras,
});

defineKind("giantPistol", {
  label: "GIANT PISTOL SHRIMP",
  miniBoss: true,
  firstStage: 999,
  hp: 30,
  iceProof: true,
  colors: kindColors("#5b4fcf", "#2e2580"),
  minimapColor: "#ff3b3b",
  drawScale: 1.8,
  spread: 3,                 // bubbles per shot
  act: updatePistol,         // enemies/pistol.js
  drawExtras: s => drawPistolClaw(s.shoot === "aim" ? 1 - s.shootTimer / s.shootWarning : 0),
});

// Is this shrimp a mini boss?
function isMiniBoss(shrimp) {
  return !!kindOf(shrimp).miniBoss;
}

// The mini boss on this stage, if it's still around (or null).
function liveMiniBoss() {
  return enemies.find(s => isMiniBoss(s) && !s.gone) || null;
}

// Put this stage's mini boss in the middle of its room (world/map.js picked
// the room). Called at the start of every stage (world/stage.js).
function spawnMiniBoss() {
  const kind = miniBossFor(stage); // world/map.js
  if (!kind || !miniBossRoom) return;
  // Clear any sea urchins where it stands: it's big (and they'd pop its bubbles).
  for (let row = miniBossRoom.cy - 1; row <= miniBossRoom.cy + 2; row++) {
    for (let col = miniBossRoom.cx - 1; col <= miniBossRoom.cx + 2; col++) {
      if (map[row] && map[row][col] === "U") map[row][col] = ".";
    }
  }
  const giant = makeShrimp(miniBossRoom.cx, miniBossRoom.cy, "H", kind); // enemies/shrimp.js
  giant.size = MINI_BOSS_SIZE;
  placeOnTile(giant, miniBossRoom.cx, miniBossRoom.cy);
  giant.extra = true; // no respawning (enemies/respawn.js)
  enemies.push(giant);
}

// Hit by something: ice, fire, a dive or a shockwave. (enemies/combat.js)
function hurtMiniBoss(giant, amount) {
  damageShrimp(giant, amount);
  if (!giant.gone && amount >= 1) {
    const c = centerOf(giant);
    floatText(c.x, c.y - 30, "-" + Math.round(amount), "#ffd700");
  }
}

// Beaten! (Called by damageShrimp in enemies/combat.js.)
function defeatMiniBoss(giant) {
  const c = centerOf(giant);
  celebrate(c.x, c.y, { color: "#ffd700", particles: 40, speed: 5, text: "+500", textRise: 30,
                        shake: [10, 25], freeze: 10, beep: "bossDown", score: 500 });
  rumble("boss"); // shared/rumble.js
  if (dropCageKey(giant)) { // boss/cage.js: stage 8's puffin cage
    showBanner("MINI BOSS DEFEATED!", "It dropped the CAGE KEY: free the " + ANIMALS[cagedAnimal].name + "!", "#2ecc71", { now: true });
    message = "You beat the " + kindOf(giant).label + "! Grab the cage key and free the " + ANIMALS[cagedAnimal].name + "!";
  } else {
    player.hp = player.maxHp;
    showBanner("MINI BOSS DEFEATED!", "+500 points  ·  full health", "#2ecc71", { now: true });
    message = "You beat the " + kindOf(giant).label + "! Full health!";
  }
}
