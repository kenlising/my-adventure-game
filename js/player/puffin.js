// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  PUFFIN (free it from the Giant Mantis Shrimp's cage, stage 8): fast, but not much health.
//  SKILL - FLUTTER: fly for a moment, steering wherever you like (or
//  gliding the way you aimed). Nothing
//  can hurt you up there, and you fly right over shrimp, sea urchins and
//  lava. (You can't fly through walls or locked doors, though.)
// =====================================================================

const FLUTTER_TIME = 45;     // frames in the air (3/4 of a second)
const FLUTTER_SPEED = 4.5;   // pixels per frame while flying (steering)
const FLUTTER_GLIDE = 2.5;   // pixels per frame when you don't steer: it glides the way you aimed
const FLUTTER_HEIGHT = 14;   // how high it flies (pixels, just for drawing)

defineAnimal("puffin", {
  name: "Puffin",
  cageStage: 8,         // the Giant Mantis Shrimp guards its cage (boss/cage.js)
  maxHp: 4,
  speed: 3.4,
  skillName: "Flutter",
  skillButton: "FLY",
  skillText: "Fly over shrimp, urchins, lava!",
  skillTime: FLUTTER_TIME,
  skillCooldown: 240,    // 4 seconds
  breaksWalls: true,     // flying into a cracked wall breaks it (world/rooms.js)
  waddle: 0.12,
  aimReach: FLUTTER_GLIDE * FLUTTER_TIME, // how far it glides if you don't steer
  mouth: [15, -5],
  startSkill: startFlutter,
  skillStep: flutterStep,
  drawShape: drawPuffinShape, // player/puffin-draw.js
  skillPose: drawFlutterPose,
});

function startFlutter() {
  playSound("dive", 0.4);
  const c = centerOf(player);
  burst(c.x, c.y, "#ffffff", 6, 1.5); // a few feathers
}

// Flying: steer with the arrow keys / joystick, at flying speed. Not
// steering? It glides the way you aimed.
function flutterStep() {
  // Can't land ON a sea urchin: keep flying until we're clear of it.
  if (player.skillTime <= 1 && urchinTouching(player.x, player.y, player.size)) { // world/urchins.js
    player.skillTime += 1;
  }
  const keysWant = walkingKeys(); // player/player.js
  const len = Math.hypot(keysWant.dx, keysWant.dy);
  if (len === 0) {
    const aim = Math.hypot(player.aimX, player.aimY) || 1;
    return { dx: (player.aimX / aim) * FLUTTER_GLIDE, dy: (player.aimY / aim) * FLUTTER_GLIDE, flying: true };
  }
  return { dx: (keysWant.dx / len) * FLUTTER_SPEED, dy: (keysWant.dy / len) * FLUTTER_SPEED, flying: true };
}
