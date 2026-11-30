// =====================================================================
//  WEAPONS: ice cubes and chili fire breath
//    They appear randomly on the map (see pickups.js)
//    SPACE = use weapon    Q = switch weapon
//  Weapons fire in the direction you last walked.
//  Needs collision.js and enemies.js to be loaded first.
// =====================================================================

// Ice cube settings
const ICE_SIZE = 10;
const ICE_SPEED = 6;
const ICE_COOLDOWN = 20;   // frames between throws
const ICE_PER_PICKUP = 5;

// Chili / fire breath settings
// (How long one chili lasts is player.chiliDuration, in player.js.)
const FLAME_SIZE = 8;
const FLAME_SPEED = 4;
const FLAME_LIFE = 20;     // frames each flame puff lasts (sets the range)

const iceShots = [];  // ice cubes flying through the air
const flames = [];    // little puffs of fire
let fireCooldown = 0;


// ---------------------------------------------------------------------
// UPDATE: called every frame from update() in update.js
// ---------------------------------------------------------------------
function updateWeapons() {
  if (justPressed("q")) switchWeapon();

  if (fireCooldown > 0) fireCooldown -= 1;

  // The chili's spiciness wears off over time.
  if (player.spicyTime > 0) {
    player.spicyTime -= 1;
    if (player.spicyTime === 0) {
      message = "The spiciness wore off.";
      switchWeapon();
    }
  }

  const breathingFire = keys[" "] && player.weapon === "fire";
  if (keys[" "]) {
    useWeapon();
  }
  setFireSound(breathingFire); // sound.js: the fire sound plays only while breathing fire

  updateIceShots();
  updateFlames();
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

// Called from update.js when the penguin eats a chili.
function eatChili() {
  player.spicyTime = player.chiliDuration;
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
    if (justPressed(" ")) message = "You don't have a weapon yet. Look around!";
    return;
  }

  if (player.weapon === "ice" && fireCooldown === 0) {
    iceShots.push({
      x: c.x - ICE_SIZE / 2,
      y: c.y - ICE_SIZE / 2,
      size: ICE_SIZE,
      dx: ax * ICE_SPEED,
      dy: ay * ICE_SPEED,
      spin: 0,
    });
    player.iceCubes -= 1;
    fireCooldown = ICE_COOLDOWN;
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
      });
    }
  }
}

function updateIceShots() {
  // Backwards loop, because we remove shots as we go.
  for (let i = iceShots.length - 1; i >= 0; i--) {
    const shot = iceShots[i];
    shot.x += shot.dx;
    shot.y += shot.dy;
    shot.spin += 0.3;

    if (hitsWall(shot.x, shot.y, shot.size)) {
      const c = centerOf(shot);
      burst(c.x, c.y, "#aee6ff", 6, 1.5); // little ice shards
      iceShots.splice(i, 1); // smashed on a wall
      continue;              // skip to the next shot
    }

    // Hit the boss? (Too big to freeze, but it hurts!)
    if (bossAlive() && touching(shot, boss, 0)) {
      const c = centerOf(shot);
      burst(c.x, c.y, "#aee6ff", 8, 2);
      playSound("ice", 0.4);
      damageBoss(1);
      iceShots.splice(i, 1);
      continue;
    }

    for (const shrimp of enemies) {
      if (isBadShrimp(shrimp) && touching(shot, shrimp, 0)) {
        if (shrimp.kind === "hermit") {
          // CLINK! Ice bounces off a hermit crab's shell.
          const c = centerOf(shot);
          burst(c.x, c.y, "#ffffff", 6, 2);
          beep("clink");
          message = "Ice bounces off the hermit crab's shell! Try fire breath.";
        } else {
          freezeShrimp(shrimp);
        }
        iceShots.splice(i, 1);
        break; // this shot is used up; stop checking shrimp
      }
    }
  }
}

function updateFlames() {
  const hotShrimp = new Set(); // a Set is a list with no duplicates
  let bossIsHot = false;

  for (let i = flames.length - 1; i >= 0; i--) {
    const f = flames[i];
    f.x += f.dx;
    f.y += f.dy;
    f.dx *= 0.95; // slow down a little each frame
    f.dy *= 0.95;
    f.life -= 1;

    if (f.life <= 0 || hitsWall(f.x, f.y, f.size)) {
      flames.splice(i, 1);
      continue;
    }

    for (const shrimp of enemies) {
      if (isBadShrimp(shrimp) && touching(f, shrimp, 0)) hotShrimp.add(shrimp);
    }
    if (bossAlive() && touching(f, boss, 0)) bossIsHot = true;
  }

  // Each shrimp burns once per frame, no matter how many puffs hit it.
  for (const shrimp of hotShrimp) burnShrimp(shrimp);
  if (bossIsHot) damageBoss(BOSS_FIRE_DAMAGE); // boss.js
}


// ---------------------------------------------------------------------
// DRAW: called from draw() in draw.js
// ---------------------------------------------------------------------
function drawWeapons() {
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
