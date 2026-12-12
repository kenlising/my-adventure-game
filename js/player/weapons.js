// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  WEAPONS: ice cubes and chili fire breath
//    They appear randomly on the map (see world/pickups.js)
//    SPACE = use weapon    Q = switch weapon
//  No weapon? SPACE does a BOP: a quick hit right in front of you.
//  Weapons fire in the direction you last walked.
//  Needs the shared/ files and the enemies/ files to be loaded first.
// =====================================================================

// Ice cube settings
const ICE_SIZE = 10;
const ICE_SPEED = 6;
const ICE_COOLDOWN = 20;   // frames between throws
const ICE_PER_PICKUP = 5;

// Chili / fire breath settings
// (How long one chili lasts is player.chiliDuration, in player/player.js.)
const FLAME_SIZE = 8;
const FLAME_SPEED = 4;
const FLAME_LIFE = 20;     // frames each flame puff lasts (sets the range)

// The bop (no weapon needed): a short-range hit
const BOP_REACH = 24;      // how far in front of you it lands (pixels)
const BOP_SIZE = 28;       // how big the hit area is
const BOP_COOLDOWN = 24;   // frames between bops (hold SPACE to keep bopping)
const BOP_DAMAGE = 1;      // a plain shrimp takes 3 bops (player.bopDamage: the Power Bop upgrade doubles it)
const BOP_PUSH = 14;       // pixels it knocks a shrimp back
const BOP_TIME = 10;       // frames the swoosh shows

const iceShots = [];  // ice cubes flying through the air
const flames = [];    // little puffs of fire


// ---------------------------------------------------------------------
// UPDATE: called every frame from update() in core/update.js
// ---------------------------------------------------------------------
function updateWeapons() {
  if (justPressed("q")) switchWeapon();

  tick(player, "fireCooldown");
  tick(player, "bopTime");

  // The chili's spiciness wears off over time.
  warnRunningOut(player.spicyTime);
  if (tick(player, "spicyTime")) {
    message = "The spiciness wore off.";
    switchWeapon();
  }

  const usingPower = powerUsesWeaponButton(); // player/octopus.js: a mantis or pistol power
  const breathingFire = keys[" "] && player.weapon === "fire" && !usingPower;
  if (keys[" "] || justPressed(" ")) { // held, or a quick tap (a flick on phones: input/touch.js)
    if (usingPower) usePower();
    else useWeapon();
  }
  setFireSound(breathingFire); // shared/sound.js: the fire sound plays only while breathing fire

  updateIceShots();
  updateFlames();
}

// Fire breath, butter or a copied power about to run out? A little "tick"
// at 3, 2 and 1 seconds left (and the HUD line blinks: ui/hud.js).
const RUNNING_OUT = 180; // frames left when the warning starts (3 seconds)
function warnRunningOut(framesLeft) {
  if (framesLeft > 0 && framesLeft <= RUNNING_OUT && framesLeft % 60 === 0) beep("tick");
}

// Is a timer running out? (For blinking it on the HUD.)
function runningOut(framesLeft) {
  return framesLeft > 0 && framesLeft <= RUNNING_OUT;
}

// Go to the next weapon we can actually use.
function switchWeapon() {
  const owned = [];
  if (player.iceCubes > 0) owned.push("ice");
  if (player.spicyTime > 0) owned.push("fire");

  if (owned.length === 0) {
    player.weapon = "none";
    return;
  }
  const i = owned.indexOf(player.weapon); // -1 if not found
  player.weapon = owned[(i + 1) % owned.length];
}

// Called from core/update.js when the penguin eats a chili.
function eatChili() {
  player.spicyTime = player.chiliDuration * theme.chiliTimes; // longer in the Volcano (world/themes.js)
  player.weapon = "fire";
  playSound("eat", 0.7);
}

function useWeapon() {
  // Aim direction, made length 1 so diagonal shots aren't faster.
  const len = Math.hypot(player.aimX, player.aimY);
  const ax = player.aimX / len;
  const ay = player.aimY / len;
  const c = centerOf(player);

  if (player.weapon === "none") {
    if (player.fireCooldown === 0) bop(ax, ay, c);
    return;
  }

  if (player.weapon === "ice" && player.fireCooldown === 0) {
    iceShots.push({
      x: c.x - ICE_SIZE / 2,
      y: c.y - ICE_SIZE / 2,
      size: ICE_SIZE,
      dx: ax * ICE_SPEED,
      dy: ay * ICE_SPEED,
      spin: 0,
      pierce: player.icePierce, // shrimp it can still fly through (Piercing Ice: world/chest.js)
      hit: new Set(),           // shrimp it already went through
    });
    player.iceCubes -= 1;
    player.fireCooldown = ICE_COOLDOWN;
    beep("throw");
    if (player.iceCubes === 0) switchWeapon();
  }

  if (player.weapon === "fire") {
    // Breathe 2 puffs per frame from the beak, each a bit randomly spread out.
    for (let i = 0; i < 2; i++) {
      const spread = (Math.random() - 0.5) * 1.2;
      flames.push({
        x: c.x + ax * 12 - FLAME_SIZE / 2,
        y: c.y - 3 + ay * 12 - FLAME_SIZE / 2, // -3: the beak is a bit above the middle
        size: FLAME_SIZE,
        // forward speed + a little sideways wobble
        dx: ax * FLAME_SPEED - ay * spread,
        dy: ay * FLAME_SPEED + ax * spread,
        life: FLAME_LIFE,
        drag: 0.95, // slows down as it goes
      });
    }
  }
}

// BOP! A quick hit right in front of you (ax, ay = which way; c = your middle).
function bop(ax, ay, c) {
  player.fireCooldown = BOP_COOLDOWN;
  player.bopTime = BOP_TIME;
  const hx = c.x + ax * BOP_REACH, hy = c.y + ay * BOP_REACH;
  const area = { x: hx - BOP_SIZE / 2, y: hy - BOP_SIZE / 2, size: BOP_SIZE };
  let landed = false;
  for (const shrimp of touchingBadShrimp(area, 0)) { // enemies/combat.js
    hitShrimp(shrimp, player.bopDamage, ax, ay, BOP_PUSH); // (Power Bop: double)
    landed = true;
  }
  if (bossAlive() && touching(area, boss, 0)) {
    damageBoss(player.bopDamage); // boss/boss.js
    landed = true;
  }
  burst(hx, hy, landed ? "#ffffff" : "#d6eaf8", landed ? 8 : 3, landed ? 2 : 1);
  beep(landed ? "bonk" : "throw");
  if (landed) shake(2, 4);
}

// Ice cubes fly until they hit a wall, the boss, or a shrimp.
// (Moving them is shared/projectiles.js.)
function updateIceShots() {
  updateProjectiles(iceShots,
    shot => {
      const c = centerOf(shot);
      burst(c.x, c.y, "#aee6ff", 6, 1.5); // smashed on a wall: little ice shards
      hitNestWith(shot, NEST_ICE_DAMAGE);  // world/rooms.js: chips a shrimp nest
    },
    shot => {
      shot.spin += 0.3;
      const c = centerOf(shot);
      if (bossAlive() && touching(shot, boss, 0)) {
        // The boss is too big to freeze, but it hurts!
        celebrate(c.x, c.y, { color: "#aee6ff", particles: 8, speed: 2, sound: ["ice", 0.4] });
        damageBoss(1);
        return true;
      }
      const shrimp = touchingBadShrimp(shot, 0).find(s => !shot.hit.has(s));
      if (!shrimp) return false;
      const kind = kindOf(shrimp);
      if (kind.iceProof) {
        // CLINK! Ice bounces off.
        celebrate(c.x, c.y, { color: "#ffffff", particles: 6, speed: 2, beep: "clink" });
        message = kind.iceBounceMessage;
        return true; // (it can't fly through a shell)
      }
      freezeShrimp(shrimp);
      if (shot.pierce > 0) { // Piercing Ice: keep going!
        shot.pierce -= 1;
        shot.hit.add(shrimp);
        return false;
      }
      return true;
    });
}

// Flame puffs burn every enemy they touch. Each shrimp burns once per
// frame, no matter how many puffs hit it.
function updateFlames() {
  const hotShrimp = new Set(); // a Set is a list with no duplicates
  let bossIsHot = false;
  let nestIsHot = null;
  // Flames that reach a wall stop there: if it's a shrimp nest, it burns. (world/rooms.js)
  updateProjectiles(flames, f => { nestIsHot = nestIsHot || f; }, f => {
    for (const shrimp of touchingBadShrimp(f, 0)) hotShrimp.add(shrimp);
    if (bossAlive() && touching(f, boss, 0)) bossIsHot = true;
    return false; // flames keep going through things
  });
  for (const shrimp of hotShrimp) burnShrimp(shrimp);
  if (bossIsHot) damageBoss(BOSS_FIRE_DAMAGE);
  if (nestIsHot) hitNestWith(nestIsHot, NEST_FIRE_DAMAGE);
}


// ---------------------------------------------------------------------
// DRAW: called from draw() in core/draw.js
// ---------------------------------------------------------------------
function drawWeapons() {
  // The bop: a little white swoosh in front of you
  if (player.bopTime > 0) {
    const c = centerOf(player);
    const angle = Math.atan2(player.aimY, player.aimX);
    const t = player.bopTime / BOP_TIME; // 1 = just bopped, 0 = gone
    ctx.strokeStyle = "rgba(255, 255, 255, " + (t * 0.9) + ")";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c.x, c.y, BOP_REACH - 4 + (1 - t) * 8, angle - 0.8 + (1 - t) * 0.6, angle + 0.8 + (1 - t) * 0.6);
    ctx.stroke();
  }

  // Ice cubes: spinning light-blue squares
  for (const shot of iceShots) {
    const c = centerOf(shot);
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(shot.spin);
    ctx.fillStyle = "#aee6ff";
    ctx.fillRect(-5, -5, 10, 10);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1;
    ctx.strokeRect(-5, -5, 10, 10);
    ctx.restore();
  }

  // Flames: yellow when fresh, then orange, then red as they fade and grow
  for (const f of flames) {
    const t = f.life / FLAME_LIFE; // 1 = brand new, 0 = about to vanish
    const c = centerOf(f);
    if (t > 0.66) ctx.fillStyle = "#fff176";
    else if (t > 0.33) ctx.fillStyle = "#ff9800";
    else ctx.fillStyle = "#e53935";
    ctx.globalAlpha = t;           // see-through as it fades
    drawEllipse(c.x, c.y, 4 + (1 - t) * 6, 4 + (1 - t) * 6);
    ctx.globalAlpha = 1;
  }
}
