// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  SEAL (free it from the Prawn King's cage, stage 5): lots of health, but slower.
//  SKILL - BOUNCE: a big hop forward. Nothing can hurt you in the air,
//  and when you land, a SHOCKWAVE hits every enemy shrimp nearby:
//    - knocks them back and hurts them (and can throw them into urchins!)
//    - SHATTERS frozen shrimp (a combo)
//    - hurts the Prawn King, if he's close
//    - breaks cracked walls and hits shrimp nests (world/rooms.js)
// =====================================================================

const BOUNCE_TIME = 30;        // frames in the air
const BOUNCE_SPEED = 3.2;      // pixels per frame forward while in the air
const BOUNCE_HEIGHT = 18;      // how high the hop goes (pixels, just for drawing)
const SHOCKWAVE_RADIUS = 80;   // how far the landing reaches (pixels, 2.5 tiles)
const SHOCKWAVE_PUSH = 40;     // how far shrimp get knocked back (pixels)
const SHOCKWAVE_DAMAGE = 1;
const SHOCKWAVE_BOSS_DAMAGE = 2;

defineAnimal("seal", {
  name: "Seal",
  cageStage: 5,         // the Prawn King keeps it in a cage (boss/cage.js)
  maxHp: 7,
  speed: 2.6,
  skillName: "Bounce",
  skillButton: "BOUNCE",
  skillText: "Hop, then a shockwave!",
  skillTime: BOUNCE_TIME,
  skillCooldown: 270,    // 4.5 seconds
  waddle: 0.08,          // seals wobble more than they waddle
  aimReach: BOUNCE_SPEED * BOUNCE_TIME, // the hop goes this far
  mouth: [17, -4],
  startSkill: startBounce,
  skillStep: bounceStep,
  endSkill: landBounce,
  drawShape: drawSealShape,  // player/seal-draw.js
  skillPose: drawBouncePose,
});

function startBounce() {
  playSound("dive", 0.4);
  const c = centerOf(player);
  burst(c.x, c.y + 10, "#dddddd", 8, 1.5); // a puff of dust as we push off
}

// In the air: drift forward the way we're aiming.
function bounceStep() {
  const len = Math.hypot(player.aimX, player.aimY) || 1;
  return { dx: (player.aimX / len) * BOUNCE_SPEED, dy: (player.aimY / len) * BOUNCE_SPEED };
}

// How high up we are right now (0 on the ground, BOUNCE_HEIGHT at the top).
function bounceHeight() {
  const done = 1 - player.skillTime / BOUNCE_TIME; // 0 -> 1 through the hop
  return Math.sin(done * Math.PI) * BOUNCE_HEIGHT;
}

// THUD! The shockwave.
function landBounce() {
  const c = centerOf(player);
  ring(c.x, c.y, SHOCKWAVE_RADIUS, "#ffffff"); // shared/effects.js
  celebrate(c.x, c.y + 8, { color: "#c8b08a", particles: 18, speed: 4, shake: [6, 12], beep: "bonk" });

  for (const shrimp of enemies) {
    if (shrimp.gone || !isBadShrimp(shrimp)) continue; // enemies/shrimp.js
    const dir = directionTo(player, shrimp);
    if (dir.distance > SHOCKWAVE_RADIUS) continue;

    if (shrimp.state === "frozen") {
      shatterShrimp(shrimp); // enemies/combat.js: COMBO!
      continue;
    }
    resetSkills(shrimp);                          // knocks a mantis out of its charge
    pushAway(shrimp, dir.x, dir.y, SHOCKWAVE_PUSH);
    if (urchinTouching(shrimp.x, shrimp.y, shrimp.size, 1)) spikeShrimp(shrimp); // world/urchins.js: COMBO!
    damageShrimp(shrimp, SHOCKWAVE_DAMAGE);       // enemies/combat.js
    if (shrimp.gone) message = "Your shockwave knocked out a shrimp!";
  }

  shockwaveRooms(c.x, c.y, SHOCKWAVE_RADIUS); // world/rooms.js: cracked walls and nests

  if (bossAlive() && directionTo(player, boss).distance < SHOCKWAVE_RADIUS + boss.size / 2) {
    damageBoss(SHOCKWAVE_BOSS_DAMAGE); // boss/boss.js (double if he's dazed!)
  }
}
