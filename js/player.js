// =====================================================================
//  PLAYER: position, size, speed, health, and what they're carrying
//  Needs map.js to be loaded first (to find the "P" start tile).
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

  // Stats that treasure chest upgrades can improve (see stage.js)
  diveCooldownMax: DIVE_COOLDOWN, // frames for the dive to recharge
  chiliDuration: 480,             // frames of fire breath from one chili (8 seconds)
  butterDuration: 600,            // frames of butteriness from one butter (10 seconds)

  // Aim: the last direction we walked. Weapons fire this way.
  // (aimX: -1 left, 1 right, 0 neither. aimY: -1 up, 1 down, 0 neither.)
  aimX: 1,
  aimY: 0,

  // Weapons (see weapons.js)
  weapon: "none", // "none", "ice" or "fire"
  iceCubes: 0,    // how many ice cubes we can throw
  spicyTime: 0,   // frames of fire breath left after eating a chili

  // Butter (see pickups.js): frames of butteriness left. 0 = not buttery.
  butterTime: 0,

  // Belly dive
  diveTime: 0,      // frames of sliding left (0 = not diving)
  diveCooldown: 0,  // frames until the dive is ready again (0 = ready)
  diveHitBoss: false, // so one dive only hits the boss once (boss.js)
};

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
// (Called again by stage.js on every new stage.)
function placePlayerAtStart() {
  for (let row = 0; row < map.length; row++) {
    for (let col = 0; col < map[row].length; col++) {
      if (map[row][col] === "P") {
        player.x = col * TILE + (TILE - player.size) / 2;
        player.y = row * TILE + (TILE - player.size) / 2;
        map[row][col] = ".";
      }
    }
  }
}
placePlayerAtStart();

// Called when a shrimp hits us. damage = how much health we lose.
function hurtPlayer(attacker, damage = 1) {
  player.hp -= damage;
  player.invincibleTime = INVINCIBLE_TIME;

  const c = centerOf(player);
  floatText(c.x, c.y - 16, "-" + damage, "#ff5555");
  burst(c.x, c.y, "#ffffff", 8);
  shake(damage > 1 ? 9 : 5, 15);
  if (damage > 1) freezeFrame(6); // a big hit freezes the moment
  beep("hurt");

  // Knockback: get pushed away from the shrimp, one pixel at a time,
  // stopping if we'd go into a wall.
  const dir = directionTo(attacker, player); // from the shrimp toward us
  for (let i = 0; i < KNOCKBACK; i++) {
    if (!hitsWall(player.x + dir.x, player.y)) player.x += dir.x;
    if (!hitsWall(player.x, player.y + dir.y)) player.y += dir.y;
  }

  if (player.hp <= 0) {
    player.hp = 0;
    endGame(); // screens.js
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
  floatText(c.x, c.y - 16, "+" + amount, "#2ecc71");
  burst(c.x, c.y, "#2ecc71", 10);
}
