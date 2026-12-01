// =====================================================================
//  PUFFIN (free it from the Prawn King's cage on stage 10): fast, but not much health.
//  SKILL - FLUTTER: fly for a moment, steering wherever you like. Nothing
//  can hurt you up there, and you fly right over shrimp, sea urchins and
//  lava. (You can't fly through walls or locked doors, though.)
// =====================================================================

const FLUTTER_TIME = 45;     // frames in the air (3/4 of a second)
const FLUTTER_SPEED = 4.5;   // pixels per frame while flying
const FLUTTER_HEIGHT = 14;   // how high it flies (pixels, just for drawing)

defineAnimal("puffin", {
  name: "Puffin",
  cageStage: 10,        // the second Prawn King keeps it in a cage (boss/cage.js)
  maxHp: 4,
  speed: 3.4,
  skillName: "Flutter",
  skillButton: "FLY",
  skillText: "Fly over shrimp, urchins, lava!",
  skillTime: FLUTTER_TIME,
  skillCooldown: 240,    // 4 seconds
  breaksWalls: true,     // flying into a cracked wall breaks it (world/rooms.js)
  waddle: 0.12,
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

// Flying: steer with the arrow keys / joystick, at flying speed.
function flutterStep() {
  // Can't land ON a sea urchin: keep flying until we're clear of it.
  if (player.skillTime <= 1 && urchinTouching(player.x, player.y, player.size)) { // world/urchins.js
    player.skillTime += 1;
  }
  const keysWant = walkingKeys(); // player/player.js
  const len = Math.hypot(keysWant.dx, keysWant.dy);
  if (len === 0) return { dx: 0, dy: 0, flying: true }; // hover in place
  return { dx: (keysWant.dx / len) * FLUTTER_SPEED, dy: (keysWant.dy / len) * FLUTTER_SPEED, flying: true };
}
