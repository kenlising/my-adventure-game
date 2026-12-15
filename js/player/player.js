// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  PLAYER: you! Position, health, what you're carrying, walking, using
//  your animal's special skill, and getting hurt.
//  Which animal you are (penguin, seal, puffin...) is in player/animals.js;
//  each animal's skill is in its own file.
//  Needs world/map.js to be loaded first (to find the "P" start tile).
// =====================================================================

const INVINCIBLE_TIME = 60; // frames of safety after getting hurt (1 second)
const KNOCKBACK = 20;       // pixels you get pushed back when poked

const player = {
  x: 0,          // position in pixels (filled in below)
  y: 0,
  size: 24,      // a bit smaller than a tile so it fits through gaps
  hasKey: false,
  hasCageKey: false, // the key to a caged animal's cage (boss/cage.js)
  facing: 1,     // 1 = facing right, -1 = facing left
  walkTime: 0,   // counts up while walking; used for the waddle animation

  // Which animal we are (player/animals.js). becomeAnimal() sets these to
  // that animal's own numbers; these are the penguin's.
  animal: "penguin",
  speed: 3,      // pixels moved per frame
  hp: 5,
  maxHp: 5,      // can go up with a treasure chest upgrade
  invincibleTime: 0, // while above 0, shrimp can't hurt us (we blink)
  shield: 0,         // 1 = a bubble shield: it blocks the next hit (world/pickups.js)
  hurtThisStage: false, // for the "Untouchable" trophy (ui/achievements.js)

  // The animal's special skill (SHIFT)
  skillTime: 0,         // frames left of the skill (0 = not using it)
  skillCooldown: 0,     // frames until it's ready again (0 = ready)
  skillCooldownMax: 300, // how long it takes to recharge (an upgrade can shorten it)
  skillHitBoss: false,  // so one dive only hits the boss once (boss/boss.js)
  skillShrimpHits: new Set(), // ...and each shrimp once (enemies/combat.js)
  aiming: false,        // holding the skill key to aim it (see updateAiming)
  aimMoved: false,      // ...and pointed it somewhere (so it was AIMED, not just tapped)
  skillAimed: false,    // the skill now going was aimed (the octopus grabs that way)
  throwAiming: false,   // a finger on USE with ice cubes: flicking to aim (input/touch.js)

  // Stats that treasure chest upgrades can improve (see world/chest.js)
  chiliDuration: 480,   // frames of fire breath from one chili (8 seconds)
  butterDuration: 600,  // frames of butteriness from one butter (10 seconds)
  icePierce: 0,         // how many shrimp an ice cube flies THROUGH (Piercing Ice)
  freezeBonus: 0,       // extra frames a frozen shrimp stays frozen (Deep Freeze)
  bopDamage: 1,         // how hard a bop hits (Power Bop)
  pickupReach: 0,       // extra pixels you grab items and snacks from (Magnet)
  thorns: 0,            // 1 = shrimp that poke you get hurt too (Spiky Back)
  stageHeal: 0,         // health you get back at the start of every stage (Snack Pack)

  // Aim: the last direction we walked. Weapons fire this way.
  // (aimX: -1 left, 1 right, 0 neither. aimY: -1 up, 1 down, 0 neither.)
  aimX: 1,
  aimY: 0,

  // Weapons (see player/weapons.js)
  weapon: "none", // "none", "ice" or "fire"
  fireCooldown: 0, // frames until the next ice cube can be thrown (or the next bop)
  bopTime: 0,      // frames left of the bop's swoosh picture
  iceCubes: 0,    // how many ice cubes we can throw
  spicyTime: 0,   // frames of fire breath left after eating a chili

  // Butter (see world/pickups.js): frames of butteriness left. 0 = not buttery.
  butterTime: 0,

  // The octopus's copied power (player/octopus.js)
  power: null,          // "speed", "charge", "bubble", "shell", "spiky" or null
  powerTime: 0,         // frames until it wears off
  powerCooldown: 0,     // frames until the next dash / bubble
  dashTime: 0,          // frames left of a mantis-power dash
  dashHits: new Set(),  // shrimp already hit by this dash
  gobble: null,         // what the tentacle is grabbing

  // Sliding on ice (world/ground.js): how fast we're sliding, in pixels per frame
  slideX: 0,
  slideY: 0,
};

// Called every frame from core/update.js: timers, the special skill, and walking.
function updatePlayer() {
  tick(player, "invincibleTime"); // safety time after getting hurt
  tick(player, "skillCooldown");
  updatePower(); // player/octopus.js: a copied power wears off
  if (usingFirstPerson()) aimFirstPerson(); // view3d/first-person.js: in first person, you aim where you look
  if (player.dashTime === 0 && updateAiming()) return; // holding the skill key: standing still, aiming

  // Walking (sliding on ice: world/ground.js), the special skill, or a dash.
  const move = player.dashTime > 0 ? dashStep()
             : player.skillTime > 0 ? skillStep()
             : slideOnIce(walkingKeys());
  const before = { x: player.x, y: player.y };
  // shared/motion.js: slides along walls. Flying goes over sea urchins.
  moveWithWalls(player, move.dx, move.dy, move.flying ? blocksFlying : isSolid);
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
  if (usingFirstPerson()) aimFirstPerson(); // (walking backwards still aims ahead)
  else if (padAiming()) aimWithPad();       // input/gamepad.js: a controller's right stick
  else if (mouseAiming()) aimAtMouse();     // input/mouse.js: computers aim with the mouse
}

// Which way the arrow keys / WASD (or the phone joystick) want to go.
function walkingKeys() {
  let dx = 0;
  let dy = 0;
  const speed = player.speed * powerSpeed(); // player/octopus.js: the speed power
  if (usingFirstPerson()) return firstPersonWalk(speed); // view3d/first-person.js: up = forward, left/right = turn
  if (keys["arrowleft"]  || keys["a"]) dx -= speed;
  if (keys["arrowright"] || keys["d"]) dx += speed;
  if (keys["arrowup"]    || keys["w"]) dy -= speed;
  if (keys["arrowdown"]  || keys["s"]) dy += speed;
  return { dx, dy };
}


// ---------------------------------------------------------------------
// THE SPECIAL SKILL: each animal's own (see player/animals.js)
// ---------------------------------------------------------------------

// AIMING: HOLD the skill key (SHIFT, or the skill button on phones) and you
// stand still while the arrow keys (or the joystick) point an arrow
// showing where the skill will go. LET GO, and off it goes that way.
// (A quick tap works too: it goes the way you're facing.)
// Returns true while aiming (so you don't walk).
function updateAiming() {
  if (!player.aiming) {
    const ready = player.skillCooldown === 0 && player.skillTime === 0;
    if (!justPressed("shift") || !ready) return false;
    player.aiming = true;
    player.aimMoved = false;
  }
  if (!keys["shift"]) { // let go: launch!
    player.aiming = false;
    startSkill(player.aimMoved);
    return false;
  }
  const point = walkingKeys();
  if (usingFirstPerson()) { // first person: turn to aim, it goes where you look
    aimFirstPerson();
    player.aimMoved = true;
  } else if (padAiming()) { // input/gamepad.js: point the right stick
    aimWithPad();
    player.aimMoved = true;
  } else if (mouseAiming()) { // input/mouse.js: point the mouse where it should go
    aimAtMouse();
    player.aimMoved = true;
  } else if (point.dx !== 0 || point.dy !== 0) {
    player.aimX = Math.sign(point.dx);
    player.aimY = Math.sign(point.dy);
    player.aimMoved = true;
    if (point.dx !== 0) player.facing = Math.sign(point.dx);
  }
  player.walkTime = 0;
  return true;
}

// Use the skill, if it's recharged. (aimed = you pointed it somewhere.)
function startSkill(aimed = false) {
  if (player.skillCooldown > 0 || player.skillTime > 0) return;
  player.skillAimed = aimed;
  const a = animal();
  player.skillTime = a.skillTime;
  player.skillCooldown = player.skillCooldownMax;
  player.skillHitBoss = false;
  player.skillShrimpHits.clear();
  if (a.startSkill) a.startSkill();
}

// One frame of the skill: the animal says where to move.
function skillStep() {
  const a = animal();
  const move = a.skillStep();
  player.skillTime -= 1;
  if (player.skillTime === 0 && a.endSkill) a.endSkill();
  return move;
}

// Can anything hurt us right now? Not just after being hurt (we blink),
// and not while using a skill (diving, mid-bounce, flying).
function playerIsSafe() {
  return player.invincibleTime > 0 || player.skillTime > 0 || player.dashTime > 0;
}

// Is our skill hitting whatever we bump into? (The penguin's belly dive.)
function skillHitsOnContact() {
  return player.skillTime > 0 && animal().contactHits;
}


// ---------------------------------------------------------------------
// STARTING, GETTING HURT, HEALING
// ---------------------------------------------------------------------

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
  if (gameState !== "playing") return; // already knocked out this frame: one game over is enough
  damage = powerDamage(damage); // player/octopus.js: the shell and spiky powers
  if (damage > 0 && player.shield > 0) { // a bubble shield: POP! It takes the hit for you.
    player.shield = 0;
    player.invincibleTime = INVINCIBLE_TIME;
    const sc = centerOf(player);
    celebrate(sc.x, sc.y, { color: "#bde8ff", particles: 16, speed: 3, text: "POP!", textColor: "#bde8ff", beep: "bubble" });
    const away = directionTo(attacker, player);
    pushAway(player, away.x, away.y, KNOCKBACK);
    message = "Your bubble shield popped! It saved you.";
    return;
  }
  if (damage <= 0) {
    player.invincibleTime = 30; // blocked! (a short moment so it doesn't happen every frame)
    const c = centerOf(player);
    floatText(c.x, c.y - 20, "BLOCKED", "#d7bde2");
    return;
  }
  player.hp -= damage;
  player.invincibleTime = INVINCIBLE_TIME;
  player.hurtThisStage = true;
  rumble("hurt"); // shared/rumble.js: phones and controllers buzz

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
