// =====================================================================
//  PLAYER: position, size, speed, health, and what they're carrying
//  Needs world/map.js to be loaded first (to find the "P" start tile).
// =====================================================================

const PLAYER_MAX_HP = 5;
const INVINCIBLE_TIME = 60; // frames of safety after getting hurt (1 second)
const KNOCKBACK = 20;       // pixels you get pushed back when poked

// PENGUIN SKILL: Belly Dive! Only penguins can do this.
// Flop onto your belly and slide super fast. Nothing can hurt you mid-slide.
const DIVE_SPEED = 8;       // pixels per frame while sliding (walking is 3)
const DIVE_TIME = 16;       // frames the slide lasts (16 x 8 = 128 pixels = 4 tiles)
const DIVE_COOLDOWN = 300;  // frames until you can dive again (5 seconds)

const player = {
  x: 0,          // position in pixels (filled in below)
  y: 0,
  size: 24,      // a bit smaller than a tile so it fits through gaps
  speed: 3,      // pixels moved per frame
  hasKey: false,
  facing: 1,     // 1 = facing right, -1 = facing left
  walkTime: 0,   // counts up while walking; used for the waddle animation

  // Health
  hp: PLAYER_MAX_HP,
  maxHp: PLAYER_MAX_HP, // can go up with a treasure chest upgrade
  invincibleTime: 0, // while above 0, shrimp can't hurt us (we blink)

  // Stats that treasure chest upgrades can improve (see world/chest.js)
  diveCooldownMax: DIVE_COOLDOWN, // frames for the dive to recharge
  chiliDuration: 480,             // frames of fire breath from one chili (8 seconds)
  butterDuration: 600,            // frames of butteriness from one butter (10 seconds)

  // Aim: the last direction we walked. Weapons fire this way.
  // (aimX: -1 left, 1 right, 0 neither. aimY: -1 up, 1 down, 0 neither.)
  aimX: 1,
  aimY: 0,

  // Weapons (see player/weapons.js)
  weapon: "none", // "none", "ice" or "fire"
  fireCooldown: 0, // frames until the next ice cube can be thrown
  iceCubes: 0,    // how many ice cubes we can throw
  spicyTime: 0,   // frames of fire breath left after eating a chili

  // Butter (see world/pickups.js): frames of butteriness left. 0 = not buttery.
  butterTime: 0,

  // Belly dive
  diveTime: 0,      // frames of sliding left (0 = not diving)
  diveCooldown: 0,  // frames until the dive is ready again (0 = ready)
  diveHitBoss: false, // so one dive only hits the boss once (boss/boss.js)

  // Sliding on ice (world/ground.js): how fast we're sliding, in pixels per frame
  slideX: 0,
  slideY: 0,
};

// Called every frame from core/update.js: timers, the belly dive, and walking.
function updatePlayer() {
  tick(player, "invincibleTime"); // safety time after getting hurt
  tick(player, "diveCooldown");
  if (justPressed("shift")) startDive();

  // Walking (sliding on ice: world/ground.js), or mid-dive.
  const move = player.diveTime > 0 ? diveStep() : slideOnIce(walkingKeys());
  const before = { x: player.x, y: player.y };
  moveWithWalls(player, move.dx, move.dy); // shared/motion.js: slides along walls
  if (player.x === before.x) player.slideX = 0; // bumped into a wall: stop sliding that way
  if (player.y === before.y) player.slideY = 0;

  if (move.dx !== 0 || move.dy !== 0) {
    // Remember which way we're going (weapons fire that way), and waddle.
    player.aimX = Math.sign(move.dx);
    player.aimY = Math.sign(move.dy);
    player.walkTime += 1;
  } else {
    player.walkTime = 0;
  }
  if (move.dx !== 0) player.facing = Math.sign(move.dx); // only left/right turns us
}

// Which way the arrow keys / WASD (or the phone joystick) want to go.
function walkingKeys() {
  let dx = 0;
  let dy = 0;
  if (keys["arrowleft"]  || keys["a"]) dx -= player.speed;
  if (keys["arrowright"] || keys["d"]) dx += player.speed;
  if (keys["arrowup"]    || keys["w"]) dy -= player.speed;
  if (keys["arrowdown"]  || keys["s"]) dy += player.speed;
  return { dx, dy };
}

// Mid-dive: slide fast in the direction we're aiming. No steering!
function diveStep() {
  player.diveTime -= 1;
  if (frameCount % 2 === 0) {
    const c = centerOf(player);
    burst(c.x, c.y + 6, "#e8e8e8", 2, 0.8); // a trail of little snow puffs
  }
  const len = Math.hypot(player.aimX, player.aimY);
  return { dx: (player.aimX / len) * DIVE_SPEED, dy: (player.aimY / len) * DIVE_SPEED };
}

// Start a belly dive, if it's recharged.
function startDive() {
  if (player.diveCooldown > 0 || player.diveTime > 0) return;
  player.diveTime = DIVE_TIME;
  player.diveCooldown = player.diveCooldownMax;
  player.diveHitBoss = false;
  playSound("dive", 0.6);
  const c = centerOf(player);
  burst(c.x, c.y + 8, "#dddddd", 8, 2); // a puff of dust as we flop down
}

// Find the "P" on the map, put the player there, then turn it into floor.
// (Called again by world/stage.js on every new stage.)
function placePlayerAtStart() {
  forEachTile((tile, col, row) => {
    if (tile === "P") {
      placeOnTile(player, col, row);
      map[row][col] = ".";
    }
  });
}
placePlayerAtStart();

// Called when something hits us. damage = how much health we lose.
// "ouch" (optional) is the message to show, like "Ouch! Sea urchins are spiky!"
function hurtPlayer(attacker, damage = 1, ouch = null) {
  player.hp -= damage;
  player.invincibleTime = INVINCIBLE_TIME;

  const c = centerOf(player);
  burst(c.x, c.y, "#ffffff", 8);
  celebrate(c.x, c.y, { text: "-" + damage, textColor: "#ff5555", textRise: 16,
                        shake: [damage > 1 ? 9 : 5, 15], freeze: damage > 1 ? 6 : 0, beep: "hurt" });

  // Knockback: get pushed away from whatever hit us (stopping at walls).
  const dir = directionTo(attacker, player);
  pushAway(player, dir.x, dir.y, KNOCKBACK);

  if (player.hp <= 0) {
    player.hp = 0;
    endGame(); // ui/screens.js
  } else if (ouch) {
    message = ouch;
  } else if (damage > 1) {
    message = "WHAM! A mantis shrimp hit you for " + damage + "!";
  } else {
    message = "Ouch! A shrimp poked you!";
  }
}

// Called when we eat a chili shrimp.
function healPlayer(amount) {
  player.hp = Math.min(player.maxHp, player.hp + amount);
  const c = centerOf(player);
  celebrate(c.x, c.y, { color: "#2ecc71", text: "+" + amount, textRise: 16 });
}
