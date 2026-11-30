// =====================================================================
//  ENEMIES: shrimp!
//  Put them on the map with:
//    H = swims horizontally (left/right)
//    V = swims vertically (up/down)
//
//  Every shrimp has a "state" that decides how it behaves:
//    "normal"   - patrols back and forth, pokes the penguin, and
//                 attacks buttered shrimp that come close.
//                 Scatters and hides if the penguin is buttery!
//    "frozen"   - hit by an ice cube. Can't move or poke. Thaws later.
//    "cooked"   - burned to 0 health by fire breath: it's CHILI SHRIMP
//                 now. Walk into it while hurt to eat it and heal.
//    "buttered" - touched by a buttery penguin. Now on YOUR side:
//                 it hunts other shrimp and never hurts you.
//                 It has 3 health, and normal shrimp fight back!
//
//  Normal shrimp also have a "mode":
//    "patrol" - swim back and forth along a line (H or V)
//    "roam"   - swim to a new spot with more room, then patrol there
//               (so they never get stuck in a short corridor)
//
//  Shrimp also have a "kind":
//    "normal" - the regular orange shrimp
//    "mantis" - teal, from stage 2 on. Spots you, winds up, then
//               CHARGES in a straight line for 2 damage. Dazed (and
//               harmless) for a moment if it crashes into a wall.
//               A BUTTERED mantis keeps this skill, and charges at
//               enemy shrimp instead!
//    "pistol" - blue-violet, from stage 3. Its claw glows, then it shoots
//               a fast bubble at you. Buttered, it shoots enemies instead.
//    "hermit" - a crab in a shell, from stage 4. Ice bounces off it, and
//               its shell halves damage from shrimp attacks. Use fire!
//
//  When a shrimp dies, a new one appears somewhere else later.
//
//  Needs map.js, player.js and collision.js to be loaded first.
// =====================================================================

const ENEMY_SIZE = 24;
const ENEMY_SPEED = 1.5;    // normal patrol speed
const FLEE_SPEED = 2;       // speed when scattering from a buttery penguin
const HUNT_SPEED = 2.2;     // speed of a buttered shrimp chasing other shrimp
const SHRIMP_MAX_HP = 3;    // shrimp health
const FREEZE_TIME = 300;    // frames a shrimp stays frozen (60 frames = 1 second)
const FIRE_DAMAGE = 0.1;    // health lost per frame in the fire (3 / 0.1 = 30 frames to cook)
const ATTACK_DELAY = 45;    // frames between a buttered shrimp's hits
const CHILI_SHRIMP_HEAL = 2; // health you get back from eating chili shrimp
const SCATTER_DISTANCE = 6; // scattering shrimp hide at least this many tiles from the penguin
const SCATTER_SPREAD = 4;   // ...and at least this many tiles from each other's hiding spots
const AGGRO_RANGE = 96;     // normal shrimp attack buttered shrimp this close (pixels, 3 tiles)
const RESPAWN_DELAY = 600;  // frames after a shrimp dies until a new one appears (10 seconds)
const RESPAWN_MIN_STEPS = 10; // new shrimp appear at least this many steps from the penguin
const PATROL_MIN_RUN = 4;   // a good patrol spot has at least this many open tiles in a line
const ROAM_RANGE = 15;      // how far (in steps) a shrimp roams to find a new patrol spot
const PATROL_TIME_MIN = 480; // patrol for 8 to 15 seconds,
const PATROL_TIME_MAX = 900; // then roam somewhere new

// MANTIS SHRIMP: a tougher kind of shrimp that shows up from stage 2.
// When it spots you, it winds up... then CHARGES in a straight line!
// If it crashes into a wall, it's dazed for a moment (and harmless).
const MANTIS_SIGHT = 6 * TILE;   // how far it can see you (pixels)
const MANTIS_WINDUP = 35;        // frames of wind-up before charging (your warning!)
const MANTIS_CHARGE_SPEED = 7;   // pixels per frame while charging
const MANTIS_CHARGE_TIME = 45;   // the longest a charge lasts (frames)
const MANTIS_DAZE = 100;         // frames it's dazed after crashing into a wall
const MANTIS_REST = 90;          // frames before it can charge again
const MANTIS_DAMAGE = 2;         // a charge hits hard!

// How many mantis shrimp a stage has: none on stage 1, then one more each stage.
function mantisCountFor(stageNumber) {
  return Math.min(6, stageNumber - 1);
}

// PISTOL SHRIMP: from stage 3. Has one giant claw that SNAPS to shoot a
// fast bubble at you from far away. The claw glows just before it fires.
const PISTOL_RANGE = 7 * TILE;   // how far it can shoot (pixels)
const PISTOL_WINDUP = 35;        // frames the claw glows before the shot (your warning!)
const PISTOL_COOLDOWN = 110;     // frames between shots
const PISTOL_SHOT_SPEED = 4.5;   // the bubble's speed (pixels per frame)

function pistolCountFor(stageNumber) {
  return Math.max(0, Math.min(4, stageNumber - 2));
}

// HERMIT CRAB: from stage 4. Hides in a shell: ice cubes BOUNCE OFF it,
// and its shell halves damage from shrimp attacks. Fire works fine!
const HERMIT_HP = 4;             // a bit tougher than a shrimp

function hermitCountFor(stageNumber) {
  return Math.max(0, Math.min(4, stageNumber - 3));
}

// Give a shrimp its kind, and the health that kind starts with.
function setKind(shrimp, kind) {
  shrimp.kind = kind;
  shrimp.maxHp = kind === "hermit" ? HERMIT_HP : SHRIMP_MAX_HP;
  shrimp.hp = shrimp.maxHp;
}

// The list of all shrimp.
const enemies = [];

// Countdowns until new shrimp appear (one for each shrimp that died).
// Each one is { time, kind } so a mantis comes back as a mantis.
const respawnTimers = [];

// Make a new shrimp standing on tile (col, row).
// axis "H" = patrols left/right, "V" = patrols up/down.
// kind "normal", "mantis", "pistol" or "hermit".
function makeShrimp(col, row, axis, kind = "normal") {
  const shrimp = {
    kind: kind,
    shoot: "none",     // (pistol) "none" or "aim" (claw glowing, about to fire)
    shootTimer: 0,     // (pistol) frames until the shot
    shootRest: 0,      // (pistol) frames until it may shoot again
    charge: "none",    // (mantis) "none", "windup", "charging" or "dazed"
    chargeTimer: 0,    // (mantis) frames left in the current charge step
    chargeRest: 0,     // (mantis) frames until it may charge again
    chargeDX: 0,       // (mantis) charge direction
    chargeDY: 0,
    x: col * TILE + (TILE - ENEMY_SIZE) / 2,
    y: row * TILE + (TILE - ENEMY_SIZE) / 2,
    size: ENEMY_SIZE,
    // Patrol direction: dx is left/right, dy is up/down.
    dx: axis === "H" ? ENEMY_SPEED : 0,
    dy: axis === "V" ? ENEMY_SPEED : 0,
    facing: 1,         // 1 = right, -1 = left (for drawing)
    walkTime: 0,
    state: "normal",
    mode: "patrol",    // "patrol" or "roam" (see the top of this file)
    patrolTime: randInt(PATROL_TIME_MIN, PATROL_TIME_MAX), // frames until it roams
    lastBounce: -999,  // the frame it last bumped a wall (to notice when it's stuck)
    frozenTime: 0,     // frames until it thaws
    hp: SHRIMP_MAX_HP, // health
    attackCooldown: 0, // frames until it can hit again
    hitFlash: 0,       // frames to flash white after being hit
    gone: false,       // set to true to remove the shrimp (defeated or eaten)
    // Pathfinding
    path: null,        // list of tiles to walk through
    scatterTarget: null, // the hiding spot it's heading to
    repickTime: 0,     // frames before it may pick a new hiding spot
    repathTime: 0,     // frames before a chasing shrimp re-plans its route
  };
  setKind(shrimp, kind); // sets its health (hermit crabs get more)
  return shrimp;
}

// Find every H and V on the map, create a shrimp there, and turn the
// tile back into floor. (Called again by stage.js on every new stage.)
function spawnShrimpFromMap() {
  enemies.length = 0;
  respawnTimers.length = 0;
  for (let row = 0; row < map.length; row++) {
    for (let col = 0; col < map[row].length; col++) {
      const tile = map[row][col];
      if (tile === "H" || tile === "V") {
        enemies.push(makeShrimp(col, row, tile));
        map[row][col] = ".";
      }
    }
  }
  // Turn some random shrimp into special kinds, depending on the stage.
  const shuffled = enemies.slice();
  shuffle(shuffled); // map.js
  const mantis = mantisCountFor(stage);
  const pistol = pistolCountFor(stage);
  const hermit = hermitCountFor(stage);
  shuffled.forEach((s, i) => {
    if (i < mantis) setKind(s, "mantis");
    else if (i < mantis + pistol) setKind(s, "pistol");
    else if (i < mantis + pistol + hermit) setKind(s, "hermit");
  });
}
spawnShrimpFromMap();

// Which way (H or V) has the most open room at this tile, and how much?
function bestPatrolAxis(col, row) {
  const across = openRun(map, col, row, 1, 0);
  const down = openRun(map, col, row, 0, 1);
  return across >= down ? { axis: "H", run: across } : { axis: "V", run: down };
}

// Can this shrimp still be frozen, burned, or attacked?
function isBadShrimp(shrimp) {
  return shrimp.state === "normal" || shrimp.state === "frozen";
}


// ---------------------------------------------------------------------
// UPDATE: called every frame from update() in update.js
// ---------------------------------------------------------------------
function updateEnemies() {
  updateRespawns();

  for (const shrimp of enemies) {
    if (shrimp.hitFlash > 0) shrimp.hitFlash -= 1;
    if (shrimp.attackCooldown > 0) shrimp.attackCooldown -= 1;

    // Behave according to state.
    if (shrimp.state === "normal") {
      if (player.butterTime > 0) {
        shrimp.charge = "none"; // even a mantis is scared of butter
        shrimp.shoot = "none";
        scatter(shrimp);
      } else if (shrimp.kind === "mantis" && updateMantis(shrimp, player)) {
        // The mantis is busy winding up, charging or dazed.
      } else if (shrimp.kind === "pistol" && updatePistol(shrimp, player, false)) {
        // The pistol shrimp is aiming its claw.
      } else {
        // Is a buttered shrimp close by? Get it!
        const traitor = nearestShrimp(shrimp, other => other.state === "buttered", AGGRO_RANGE);
        if (traitor) {
          chase(shrimp, traitor, ENEMY_SPEED * 1.3, 0);
          tryAttack(shrimp, traitor);
          shrimp.mode = "patrol"; // afterwards, just patrol from wherever we end up
        } else if (shrimp.minion) {
          chase(shrimp, player, ENEMY_SPEED * 1.15, 0); // the boss's minions hunt you down
        } else {
          wander(shrimp);
        }
      }
    } else if (shrimp.state === "frozen") {
      shrimp.frozenTime -= 1;
      if (shrimp.frozenTime <= 0) shrimp.state = "normal"; // thawed out!
    } else if (shrimp.state === "buttered") {
      // A buttered shrimp keeps its special skills! A buttered mantis
      // still winds up and charges, but at enemy shrimp instead of you.
      // (With no enemy shrimp left, it goes for the boss!)
      const target = nearestShrimp(shrimp, isBadShrimp, Infinity) || (bossAlive() ? boss : null);
      if (shrimp.kind === "mantis" && target && updateMantis(shrimp, target)) {
        // busy winding up, charging or dazed
      } else if (shrimp.kind === "pistol" && target && updatePistol(shrimp, target, true)) {
        // busy aiming a friendly bubble at an enemy
      } else {
        huntOtherShrimp(shrimp);
      }
    }
    // "cooked" chili shrimp just sits there smelling delicious.

    // Is the shrimp touching the penguin?
    if (touching(player, shrimp)) {
      if (player.butterTime > 0 && isBadShrimp(shrimp)) {
        shrimp.state = "buttered";
        shrimp.hp = shrimp.maxHp; // fresh and ready to fight for you
        shrimp.path = null;
        shrimp.charge = "none";
        shrimp.shoot = "none";
        const c = centerOf(shrimp);
        burst(c.x, c.y, "#f7dc6f", 14);
        floatText(c.x, c.y - 14, "+30", "#f7dc6f");
        addScore(30);
        stats.buttered += 1;
        beep("buttered");
        message = "You buttered a shrimp! It's on your side now.";
      } else if (shrimp.state === "frozen" && player.diveTime > 0) {
        shatterShrimp(shrimp); // COMBO: dive into a frozen shrimp!
      } else if (shrimp.state === "normal" && player.invincibleTime === 0 &&
                 player.diveTime === 0 && shrimp.charge !== "dazed") {
        if (shrimp.charge === "charging") {
          hurtPlayer(shrimp, MANTIS_DAMAGE);
          shrimp.charge = "none";
          shrimp.chargeRest = MANTIS_REST;
        } else {
          hurtPlayer(shrimp, 1);
        }
      } else if (shrimp.state === "cooked") {
        if (player.hp < player.maxHp) {
          healPlayer(CHILI_SHRIMP_HEAL);
          shrimp.gone = true;
          stats.eaten += 1;
          playSound("eat", 0.7);
          message = "Yum! Chili shrimp! +" + CHILI_SHRIMP_HEAL + " health.";
        } else {
          message = "You're full! Save the chili shrimp for later.";
        }
      }
    }
  }

  // Remove shrimp that are gone. We go through the list backwards
  // so removing one doesn't make us skip the next.
  for (let i = enemies.length - 1; i >= 0; i--) {
    if (enemies[i].gone) enemies.splice(i, 1);
  }
}

// MANTIS SHRIMP behavior. "target" is who it wants to charge at: the
// penguin for an enemy mantis, or an enemy shrimp for a buttered one.
// Returns true if the mantis is busy (so it shouldn't do its normal
// patrolling or hunting this frame).
function updateMantis(m, target) {
  if (m.charge === "windup") {
    m.chargeTimer -= 1;
    if (m.chargeTimer <= 0) {
      m.charge = "charging";
      m.chargeTimer = MANTIS_CHARGE_TIME;
    }
    return true;
  }

  if (m.charge === "charging") {
    m.chargeTimer -= 1;
    const nextX = m.x + m.chargeDX;
    const nextY = m.y + m.chargeDY;
    if (hitsWall(nextX, nextY, m.size)) {
      // CRASH! Dazed.
      m.charge = "dazed";
      m.chargeTimer = MANTIS_DAZE;
      const c = centerOf(m);
      burst(c.x + Math.sign(m.chargeDX) * 12, c.y + Math.sign(m.chargeDY) * 12, "#bbbbbb", 10);
      if (tileOnScreen(tileOf(m).col, tileOf(m).row)) {
        shake(4, 10);
        beep("bonk");
      }
      return true;
    }
    m.x = nextX;
    m.y = nextY;
    m.walkTime += 2;

    // A buttered mantis smashes the first enemy shrimp it charges into.
    // (An enemy mantis hitting the penguin is handled in updateEnemies.)
    if (m.state === "buttered") {
      // Charging into the boss? Smash him!
      if (bossAlive() && touching(m, boss)) {
        damageBoss(MANTIS_DAMAGE);
        shake(4, 8);
        freezeFrame(4);
        m.charge = "none";
        m.chargeRest = MANTIS_REST;
        return true;
      }
      const victim = enemies.find(other => other !== m && !other.gone && isBadShrimp(other) && touching(m, other));
      if (victim) {
        // COMBO: the charge knocks the victim flying backwards (until it hits a wall).
        const len = Math.hypot(m.chargeDX, m.chargeDY) || 1;
        for (let i = 0; i < 40; i++) {
          if (!hitsWall(victim.x + m.chargeDX / len, victim.y, victim.size)) victim.x += m.chargeDX / len;
          if (!hitsWall(victim.x, victim.y + m.chargeDY / len, victim.size)) victim.y += m.chargeDY / len;
        }
        freezeFrame(4);
        damageShrimp(victim, MANTIS_DAMAGE);
        shake(3, 8);
        m.charge = "none";
        m.chargeRest = MANTIS_REST;
        return true;
      }
    }

    if (m.chargeTimer <= 0) {
      m.charge = "none"; // ran out of steam without hitting anything
      m.chargeRest = MANTIS_REST;
    }
    return true;
  }

  if (m.charge === "dazed") {
    m.chargeTimer -= 1;
    if (m.chargeTimer <= 0) {
      m.charge = "none";
      m.chargeRest = MANTIS_REST;
    }
    return true;
  }

  // Resting after a charge: behave like a normal shrimp for now.
  if (m.chargeRest > 0) {
    m.chargeRest -= 1;
    return false;
  }

  // Can we see the target? Then wind up, aiming at where it is RIGHT NOW.
  // (It doesn't re-aim later, so you can dodge out of the way!)
  const dir = directionTo(m, target);
  if (dir.distance < MANTIS_SIGHT && canSee(m, target)) {
    m.charge = "windup";
    m.chargeTimer = MANTIS_WINDUP;
    m.chargeDX = dir.x * MANTIS_CHARGE_SPEED;
    m.chargeDY = dir.y * MANTIS_CHARGE_SPEED;
    if (Math.abs(dir.x) > 0.1) m.facing = Math.sign(dir.x);
    beep("charge");
    return true;
  }
  return false;
}

// PISTOL SHRIMP behavior. "target" is who it shoots at: the penguin for an
// enemy, or an enemy shrimp / the boss for a buttered one (then the bubble
// is "friendly" and only hurts enemies). Returns true while it's aiming.
function updatePistol(p, target, friendly) {
  if (p.shootRest > 0) p.shootRest -= 1;

  if (p.shoot === "aim") {
    p.shootTimer -= 1;
    const dir = directionTo(p, target);
    if (Math.abs(dir.x) > 0.1) p.facing = Math.sign(dir.x);
    if (p.shootTimer <= 0) {
      // SNAP! Fire a bubble at where the target is right now.
      const c = centerOf(p);
      bubbles.push({ // boss.js moves and draws all bubbles
        x: c.x - 5, y: c.y - 5, size: 10,
        dx: dir.x * PISTOL_SHOT_SPEED, dy: dir.y * PISTOL_SHOT_SPEED,
        life: 120, friendly: friendly,
      });
      burst(c.x + p.facing * 12, c.y, "#ffffff", 5, 1.5);
      if (tileOnScreen(tileOf(p).col, tileOf(p).row)) beep("snap");
      p.shoot = "none";
      p.shootRest = PISTOL_COOLDOWN;
    }
    return true;
  }

  // Ready, and can see the target? Start aiming (the claw glows: your warning).
  if (p.shootRest === 0) {
    const dir = directionTo(p, target);
    if (dir.distance < PISTOL_RANGE && canSee(p, target)) {
      p.shoot = "aim";
      p.shootTimer = PISTOL_WINDUP;
      return true;
    }
  }
  return false;
}

// Is there a clear straight line (no walls or doors) between two things?
// We check points every 8 pixels along the line.
function canSee(from, to) {
  const a = centerOf(from);
  const b = centerOf(to);
  const distance = Math.hypot(b.x - a.x, b.y - a.y);
  const steps = Math.ceil(distance / 8);
  for (let i = 1; i < steps; i++) {
    const x = a.x + ((b.x - a.x) * i) / steps;
    const y = a.y + ((b.y - a.y) * i) / steps;
    if (isSolid(tileAt(x, y))) return false;
  }
  return true;
}

// Normal shrimp, when nothing exciting is happening:
// patrol for a while, then roam to a new spot, then patrol again.
function wander(shrimp) {
  if (shrimp.mode === "roam") {
    followPath(shrimp, ENEMY_SPEED);
    if (!shrimp.path || shrimp.path.length === 0) {
      // Arrived! Patrol along whichever line has the most room here.
      const t = tileOf(shrimp);
      const best = bestPatrolAxis(t.col, t.row);
      const sign = Math.random() < 0.5 ? 1 : -1;
      shrimp.dx = best.axis === "H" ? ENEMY_SPEED * sign : 0;
      shrimp.dy = best.axis === "V" ? ENEMY_SPEED * sign : 0;
      shrimp.mode = "patrol";
      shrimp.patrolTime = randInt(PATROL_TIME_MIN, PATROL_TIME_MAX);
      shrimp.lastBounce = -999;
    }
  } else {
    patrol(shrimp);
    shrimp.patrolTime -= 1;
    if (shrimp.patrolTime <= 0) startRoaming(shrimp); // time for a change of scenery
  }
}

// Pick a spot with plenty of room nearby and plan a route there.
function startRoaming(shrimp) {
  const me = tileOf(shrimp);
  const reachable = [...floodFill(me.col, me.row).values()];
  let options = reachable.filter(spot =>
    spot.steps >= 3 && spot.steps <= ROAM_RANGE &&
    bestPatrolAxis(spot.col, spot.row).run >= PATROL_MIN_RUN
  );
  if (options.length === 0) options = reachable.filter(spot => spot.steps >= 1);
  if (options.length === 0) return; // completely boxed in; nothing to do

  const goal = options[Math.floor(Math.random() * options.length)];
  shrimp.path = pathTo(goal);
  shrimp.mode = "roam";
}

// Swim back and forth, turning around at walls.
function patrol(shrimp) {
  shrimp.path = null;           // forget any hiding plans
  shrimp.scatterTarget = null;
  const nextX = shrimp.x + shrimp.dx;
  const nextY = shrimp.y + shrimp.dy;
  if (hitsWall(nextX, nextY, shrimp.size)) {
    shrimp.dx = -shrimp.dx; // Bump! Turn around.
    shrimp.dy = -shrimp.dy;
    // Bumping walls twice in a row, really fast? We're stuck in a tight
    // spot (like across a narrow corridor). Go find somewhere roomier.
    if (frameCount - shrimp.lastBounce < 20) startRoaming(shrimp);
    shrimp.lastBounce = frameCount;
  } else {
    shrimp.x = nextX;
    shrimp.y = nextY;
    shrimp.walkTime += 1;
    if (shrimp.dx !== 0) shrimp.facing = Math.sign(shrimp.dx);
  }
}

// Move a shrimp freely, sliding along walls (same trick as the penguin).
function moveShrimp(shrimp, moveX, moveY) {
  if (!hitsWall(shrimp.x + moveX, shrimp.y, shrimp.size)) shrimp.x += moveX;
  if (!hitsWall(shrimp.x, shrimp.y + moveY, shrimp.size)) shrimp.y += moveY;
  if (Math.abs(moveX) > 0.3) shrimp.facing = Math.sign(moveX);
  shrimp.walkTime += 1;
}

// Walk along shrimp.path, one tile center at a time.
function followPath(shrimp, speed) {
  if (!shrimp.path || shrimp.path.length === 0) return;
  const next = shrimp.path[0];
  const targetX = next.col * TILE + TILE / 2;
  const targetY = next.row * TILE + TILE / 2;
  const c = centerOf(shrimp);
  const dx = targetX - c.x;
  const dy = targetY - c.y;
  const dist = Math.hypot(dx, dy);

  if (dist <= speed) {
    // Arrived at this tile: snap to its center and go on to the next one.
    shrimp.x = targetX - shrimp.size / 2;
    shrimp.y = targetY - shrimp.size / 2;
    shrimp.path.shift();
  } else {
    shrimp.x += (dx / dist) * speed;
    shrimp.y += (dy / dist) * speed;
  }
  if (Math.abs(dx) > 0.5) shrimp.facing = Math.sign(dx);
  shrimp.walkTime += 1;
}


// ---------------------------------------------------------------------
// SCATTERING: when the penguin is buttery, each shrimp picks its OWN
// hiding spot and runs there through the corridors.
// ---------------------------------------------------------------------

// Called from pickups.js when the penguin grabs butter:
// everyone forgets their old hiding spot so they all pick fresh ones.
function scatterShrimp() {
  for (const shrimp of enemies) {
    shrimp.path = null;
    shrimp.scatterTarget = null;
    shrimp.repickTime = 0;
  }
}

function scatter(shrimp) {
  if (shrimp.repickTime > 0) shrimp.repickTime -= 1;
  const penguinClose = directionTo(shrimp, player).distance < 72;

  // Pick a new hiding spot if we don't have one, already got there,
  // or the penguin is sneaking up on us.
  const noPlan = !shrimp.path || shrimp.path.length === 0;
  if (noPlan || (penguinClose && shrimp.repickTime === 0)) {
    pickHidingSpot(shrimp);
  }
  followPath(shrimp, FLEE_SPEED);
}

function pickHidingSpot(shrimp) {
  const p = tileOf(player);
  const me = tileOf(shrimp);
  const fromPenguin = floodFill(p.col, p.row); // how far each tile is from the penguin
  const fromMe = floodFill(me.col, me.row);    // every tile this shrimp can reach

  const penguinSteps = spot => {
    const s = fromPenguin.get(spot.row + "," + spot.col);
    return s ? s.steps : 999; // 999 = penguin can't get there at all
  };

  // Hiding spots other shrimp have already chosen.
  const taken = enemies
    .filter(other => other !== shrimp && other.scatterTarget)
    .map(other => other.scatterTarget);

  const allSpots = [...fromMe.values()];

  // Good spots: far from the penguin, and we can get there before the penguin can.
  const safe = allSpots.filter(spot =>
    penguinSteps(spot) >= SCATTER_DISTANCE &&
    penguinSteps(spot) > spot.steps + 2
  );

  // Even better: also far from where the other shrimp are hiding.
  const spreadOut = safe.filter(spot =>
    taken.every(t => Math.abs(t.col - spot.col) + Math.abs(t.row - spot.row) >= SCATTER_SPREAD)
  );

  let options = spreadOut.length > 0 ? spreadOut : safe;
  if (options.length === 0) {
    // Cornered! Just head for whatever spot is farthest from the penguin.
    let farthest = allSpots[0];
    for (const spot of allSpots) {
      if (penguinSteps(spot) > penguinSteps(farthest)) farthest = spot;
    }
    options = [farthest];
  }

  const goal = options[Math.floor(Math.random() * options.length)];
  shrimp.scatterTarget = { col: goal.col, row: goal.row };
  shrimp.path = pathTo(goal);
  shrimp.repickTime = 45; // don't change our mind again for a moment
}


// ---------------------------------------------------------------------
// BUTTERED SHRIMP: chase the nearest bad shrimp and hit it.
// If there are none left, follow the penguin around like a pet.
// ---------------------------------------------------------------------
function huntOtherShrimp(shrimp) {
  const target = nearestShrimp(shrimp, isBadShrimp, Infinity);
  if (target) {
    chase(shrimp, target, HUNT_SPEED, 0);
    tryAttack(shrimp, target);
  } else if (bossAlive()) {
    // No enemy shrimp left: go nibble the boss!
    chase(shrimp, boss, HUNT_SPEED, 0);
    if (touching(shrimp, boss) && shrimp.attackCooldown === 0) {
      shrimp.attackCooldown = ATTACK_DELAY;
      damageBoss(1);
    }
  } else {
    chase(shrimp, player, ENEMY_SPEED, 48);
  }
}

// The closest other shrimp that passes the "wanted" test, within maxDistance
// pixels. Returns null if there isn't one.
function nearestShrimp(shrimp, wanted, maxDistance) {
  let best = null;
  let closest = maxDistance;
  for (const other of enemies) {
    if (other !== shrimp && !other.gone && wanted(other)) {
      const d = directionTo(shrimp, other).distance;
      if (d < closest) {
        closest = d;
        best = other;
      }
    }
  }
  return best;
}

// If the attacker is touching the target and ready, hit it for 1 health.
function tryAttack(attacker, target) {
  if (!touching(attacker, target) || attacker.attackCooldown > 0) return;
  attacker.attackCooldown = ATTACK_DELAY;
  damageShrimp(target, 1);
}

// Take health away from a shrimp, and handle it being defeated.
function damageShrimp(target, amount) {
  if (target.gone) return; // already defeated this frame
  if (target.kind === "hermit") amount /= 2; // its shell soaks up half the hit
  target.hp -= amount;
  target.hitFlash = 12;
  if (target.hp <= 0) {
    target.gone = true;
    shrimpDied(target.kind);
    const c = centerOf(target);
    burst(c.x, c.y, target.state === "buttered" ? "#f4d03f" : "#ff8f70", 14);
    beep("defeat");
    if (target.state === "buttered") {
      message = "Oh no! One of your buttered shrimp was defeated!";
    } else {
      addScore(40);
      floatText(c.x, c.y - 14, "+40", "#f7dc6f");
      message = "A buttered shrimp defeated another shrimp!";
    }
  }
}


// ---------------------------------------------------------------------
// RESPAWNING: every time a shrimp dies, a new one shows up later.
// ---------------------------------------------------------------------
function shrimpDied(kind) {
  respawnTimers.push({ time: RESPAWN_DELAY, kind: kind });
}

function updateRespawns() {
  // No respawning in the boss arena: the boss summons his own minions.
  if (isBossStage(stage)) {
    respawnTimers.length = 0;
    return;
  }
  for (let i = respawnTimers.length - 1; i >= 0; i--) {
    const timer = respawnTimers[i];
    timer.time -= 1;
    if (timer.time <= 0) {
      if (respawnShrimp(timer.kind)) {
        respawnTimers.splice(i, 1);  // done!
      } else {
        timer.time = 60;             // no good spot right now; try again in a second
      }
    }
  }
}

// Put a new shrimp somewhere far from the penguin and off-screen
// (so it doesn't pop up right in front of you).
function respawnShrimp(kind) {
  const p = tileOf(player);
  const spots = [...floodFill(p.col, p.row).values()].filter(spot =>
    spot.steps >= RESPAWN_MIN_STEPS &&
    map[spot.row][spot.col] === "." &&
    !tileOnScreen(spot.col, spot.row) &&
    !enemies.some(e => { const t = tileOf(e); return t.col === spot.col && t.row === spot.row; })
  );
  if (spots.length === 0) return false;

  const spot = spots[Math.floor(Math.random() * spots.length)];
  enemies.push(makeShrimp(spot.col, spot.row, bestPatrolAxis(spot.col, spot.row).axis, kind));
  return true;
}

// Can the camera see this tile right now (with one tile of extra margin)?
function tileOnScreen(col, row) {
  const x = col * TILE;
  const y = row * TILE;
  return x > camera.x - 2 * TILE && x < camera.x + canvas.width + TILE &&
         y > camera.y - 2 * TILE && y < camera.y + canvas.height + TILE;
}

// Go after something, finding a way around walls.
// stopDistance: stop when this close (in pixels).
function chase(shrimp, goal, speed, stopDistance) {
  // Re-plan the route a few times a second, since the goal moves.
  shrimp.repathTime -= 1;
  if (shrimp.repathTime <= 0) {
    const a = tileOf(shrimp);
    const b = tileOf(goal);
    shrimp.path = findPath(a.col, a.row, b.col, b.row);
    shrimp.repathTime = 20;
  }

  const dir = directionTo(shrimp, goal);
  if (dir.distance <= stopDistance) return;

  if (!shrimp.path || shrimp.path.length <= 1) {
    // Right next to it: go straight for it.
    moveShrimp(shrimp, dir.x * speed, dir.y * speed);
  } else {
    followPath(shrimp, speed);
  }
}


// Called by weapons.js when an ice cube hits a shrimp.
function freezeShrimp(shrimp) {
  if (!isBadShrimp(shrimp) || shrimp.kind === "hermit") return; // ice can't get through a shell
  shrimp.state = "frozen";
  shrimp.frozenTime = FREEZE_TIME;
  shrimp.charge = "none"; // a frozen mantis forgets its charge
  shrimp.shoot = "none";  // a frozen pistol shrimp can't shoot
  const c = centerOf(shrimp);
  burst(c.x, c.y, "#aee6ff", 12);
  playSound("ice", 0.5);
  message = "Frozen solid!";
}

// Called by weapons.js every frame a shrimp is in the fire breath.
function burnShrimp(shrimp) {
  if (!isBadShrimp(shrimp)) return;

  // COMBO: fire on a FROZEN shrimp makes a burst of steam that cooks it
  // instantly! (Ice first, then fire.)
  const steamed = shrimp.state === "frozen";
  if (steamed) {
    shrimp.hp = 0;
  } else {
    shrimp.hp -= FIRE_DAMAGE;
  }

  if (shrimp.hp <= 0) {
    shrimp.hp = 0;
    shrimp.state = "cooked";
    shrimp.charge = "none";
    shrimpDied(shrimp.kind); // a new shrimp will show up somewhere later
    const c = centerOf(shrimp);
    shake(3, 8);
    beep("defeat");
    stats.cooked += 1;
    if (steamed) {
      burst(c.x, c.y, "#ffffff", 26, 3.5); // a big puff of steam
      floatText(c.x, c.y - 14, "+80 STEAMED!", "#ffffff");
      freezeFrame(5);
      addScore(80);
      stats.combos += 1;
      message = "COMBO! Ice + fire = instant steamed shrimp!";
    } else {
      burst(c.x, c.y, "#ff9800", 16, 3);
      floatText(c.x, c.y - 14, "+50", "#ff9800");
      addScore(50);
      message = "You made chili shrimp! Eat it when you're hurt.";
    }
  }
}

// COMBO: belly-diving into a frozen shrimp smashes it to pieces!
function shatterShrimp(shrimp) {
  shrimp.gone = true;
  shrimpDied(shrimp.kind);
  const c = centerOf(shrimp);
  burst(c.x, c.y, "#aee6ff", 30, 4.5); // ice shards everywhere
  burst(c.x, c.y, "#ffffff", 10, 2);
  floatText(c.x, c.y - 14, "+60 SHATTER!", "#aee6ff");
  shake(6, 12);
  freezeFrame(6);
  playSound("ice", 0.7);
  beep("defeat");
  addScore(60);
  stats.combos += 1;
  message = "COMBO! You shattered a frozen shrimp!";
}


// ---------------------------------------------------------------------
// DRAW: called from draw() in draw.js
// Each shrimp is drawn centered on (0, 0), then moved into place.
// ---------------------------------------------------------------------
const SHRIMP_COLORS = {
  //         body       outline
  normal:   ["#ff8f70", "#c4502f"],
  frozen:   ["#ff8f70", "#c4502f"],
  buttered: ["#f4d03f", "#b7950b"],
  cooked:   ["#e8452c", "#962d1c"],
};

// Mantis shrimp are a bright teal, so you can tell them apart.
const MANTIS_COLORS = {
  normal:   ["#26c6a6", "#0e6655"],
  frozen:   ["#26c6a6", "#0e6655"],
  buttered: ["#f4d03f", "#b7950b"],
  cooked:   ["#e8452c", "#962d1c"],
};

// Pistol shrimp are blue-violet.
const PISTOL_COLORS = {
  normal:   ["#7f8cff", "#3b3f9e"],
  frozen:   ["#7f8cff", "#3b3f9e"],
  buttered: ["#f4d03f", "#b7950b"],
  cooked:   ["#e8452c", "#962d1c"],
};

// Hermit crabs: a reddish crab (the shell has its own colors).
const HERMIT_COLORS = {
  normal:   ["#d35f4a", "#7b2d1f"],
  frozen:   ["#d35f4a", "#7b2d1f"],
  buttered: ["#f4d03f", "#b7950b"],
  cooked:   ["#e8452c", "#962d1c"],
};

const KIND_COLORS = { normal: SHRIMP_COLORS, mantis: MANTIS_COLORS, pistol: PISTOL_COLORS, hermit: HERMIT_COLORS };

function drawEnemies() {
  for (const shrimp of enemies) {
    ctx.save();
    ctx.translate(shrimp.x + shrimp.size / 2, shrimp.y + shrimp.size / 2);

    if (shrimp.state === "cooked") {
      drawChiliShrimp();
      if (shrimp.kind === "hermit") {
        ctx.save();
        ctx.translate(6, 0);
        ctx.scale(0.45, 0.45);
        drawHermitShell("#e0b07a", "#a0703a"); // its empty shell on the plate
        ctx.restore();
      }
    } else {
      drawLiveShrimp(shrimp);
    }

    ctx.restore();
  }
}

// The shrimp's body, facing right, centered on (0, 0).
// It's a curled "C" shape made of overlapping ovals (the segments).
function drawShrimpBody(body, outline, swim) {
  // Tail fan, flapping back and forth while swimming
  ctx.save();
  ctx.translate(-5, 9);
  ctx.rotate(Math.sin(swim * 0.4) * 0.3);
  ctx.fillStyle = body;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.lineTo(-6, 3);
  ctx.lineTo(-1, 2);
  ctx.lineTo(1, 6);
  ctx.lineTo(3, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Little legs under the body, paddling
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
  for (const [lx, ly] of [[-4, 3], [0, 1], [4, 1]]) {
    const paddle = Math.sin(swim * 0.5 + lx) * 1.5;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + 1 + paddle, ly + 5);
    ctx.stroke();
  }

  // Body segments, from the tail up to the head
  const segments = [
    [-6, 6, 3.5],
    [-6, 1, 4],
    [-3, -3, 4.5],
    [2, -4, 5],
    [7, -2, 5.5], // head
  ];
  ctx.fillStyle = body;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1;
  for (const [sx, sy, r] of segments) {
    ctx.beginPath();
    ctx.ellipse(sx, sy, r, r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Long antennae, curving up and forward
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(11, -4);
  ctx.quadraticCurveTo(16, -8, 17, -15);
  ctx.moveTo(10, -6);
  ctx.quadraticCurveTo(13, -12, 12, -17);
  ctx.stroke();

  // Eye
  ctx.fillStyle = "#000000";
  drawEllipse(9, -4, 1.5, 1.5);
}

function drawLiveShrimp(shrimp) {
  const isMantis = shrimp.kind === "mantis";
  let [body, outline] = KIND_COLORS[shrimp.kind][shrimp.state];
  // Flash white when hit.
  if (shrimp.hitFlash > 0 && shrimp.hitFlash % 4 < 2) body = "#ffffff";

  // Frozen shrimp don't swim.
  const swim = shrimp.state === "frozen" ? 0 : shrimp.walkTime;

  ctx.save();
  // A winding-up mantis trembles with excitement.
  if (shrimp.charge === "windup") ctx.translate((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3);
  ctx.scale(shrimp.facing, 1); // flip to face left when needed

  // Speed streaks behind a charging mantis
  if (shrimp.charge === "charging") {
    ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
    ctx.lineWidth = 2;
    for (const sy of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.moveTo(-12, sy);
      ctx.lineTo(-22 - Math.random() * 8, sy);
      ctx.stroke();
    }
  }

  if (shrimp.kind === "hermit") {
    drawHermitCrab(body, outline, swim, shrimp.state === "buttered");
  } else {
    drawShrimpBody(body, outline, swim);
  }
  if (isMantis) drawMantisExtras();
  if (shrimp.kind === "pistol") drawPistolClaw(shrimp.shoot === "aim" ? 1 - shrimp.shootTimer / PISTOL_WINDUP : 0);
  if (shrimp.state === "buttered") {
    // Shiny highlight
    ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
    drawEllipse(2, -6, 3, 1.5);
  }
  ctx.restore();

  // Warning "!" over a winding-up mantis
  if (shrimp.charge === "windup") {
    ctx.fillStyle = "#ff3b3b";
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("!", 0, -22);
  }

  // Dizzy stars circling a dazed mantis
  if (shrimp.charge === "dazed") {
    ctx.fillStyle = "#ffd700";
    for (let i = 0; i < 3; i++) {
      const angle = frameCount * 0.12 + (i * Math.PI * 2) / 3;
      drawStar(Math.cos(angle) * 10, -16 + Math.sin(angle) * 3, 3);
    }
  }

  if (shrimp.state === "frozen") {
    // Ice block around the shrimp. It blinks in the last second before thawing.
    if (shrimp.frozenTime > 60 || frameCount % 10 < 5) {
      ctx.fillStyle = "rgba(170, 220, 255, 0.55)";
      ctx.fillRect(-13, -13, 26, 26);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1;
      ctx.strokeRect(-12.5, -12.5, 25, 25);
    }
  }

  if (shrimp.state === "normal" && player.butterTime > 0) {
    // Scared! Show a "!" next to its head.
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 14px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("!", -shrimp.facing * 11, -8);
  }

  // Health bar above the shrimp (gold for your buttered shrimp).
  const barColor = shrimp.state === "buttered" ? "#f4d03f" : undefined;
  drawHealthBar(0, -18, 20, shrimp.hp / shrimp.maxHp, barColor);
}

// The mantis shrimp's special parts: a big folded punching claw in front,
// and two big round eyes on stalks. (Drawn facing right, like the body.)
function drawMantisExtras() {
  // Punching claw (pink with a white tip)
  ctx.fillStyle = "#e84393";
  ctx.strokeStyle = "#8e1d5a";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(11, 3, 5, 3, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  drawEllipse(14, 5, 1.8, 1.8);

  // Eye stalks with big striped eyes
  ctx.strokeStyle = "#0e6655";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(8, -6); ctx.lineTo(7, -10);
  ctx.moveTo(10, -6); ctx.lineTo(12, -10);
  ctx.stroke();
  for (const ex of [7, 12]) {
    ctx.fillStyle = "#f1c40f";
    drawEllipse(ex, -11, 2.5, 2.5);
    ctx.fillStyle = "#000000";
    ctx.fillRect(ex - 2.5, -11.5, 5, 1);
  }
}

// The pistol shrimp's giant snapping claw, in front of its head.
// "glow" goes from 0 to 1 while it aims: the claw glows brighter and
// brighter until it SNAPS. That's your warning!
function drawPistolClaw(glow) {
  if (glow > 0) {
    ctx.fillStyle = "rgba(255, 255, 255, " + (0.25 + glow * 0.5) + ")";
    drawEllipse(15, 1, 6 + glow * 4, 6 + glow * 4);
  }
  ctx.fillStyle = glow > 0.6 ? "#ffffff" : "#a8b2ff";
  ctx.strokeStyle = "#3b3f9e";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(14, 1, 6, 4, 0.2, 0, Math.PI * 2); // big claw
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(19, -1, 3, 1.6, -0.4, 0, Math.PI * 2); // the snapping pincer
  ctx.fill();
  ctx.stroke();
}

// A hermit crab: a little crab peeking out of a big spiral shell.
// (Drawn facing right, centered on (0, 0).)
function drawHermitCrab(body, outline, walk, buttered) {
  // Legs and claw sticking out the front of the shell
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
  for (const ly of [2, 6]) {
    const step = Math.sin(walk * 0.5 + ly) * 1.5;
    ctx.beginPath();
    ctx.moveTo(5, ly);
    ctx.lineTo(11 + step, ly + 4);
    ctx.stroke();
  }
  ctx.fillStyle = body;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(9, 0, 4, 4.5, 0, 0, Math.PI * 2); // head and body
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(13, 3, 3.5, 2.5, 0.4, 0, Math.PI * 2); // claw
  ctx.fill();
  ctx.stroke();
  // Eyes on little stalks
  ctx.strokeStyle = outline;
  ctx.beginPath();
  ctx.moveTo(9, -4); ctx.lineTo(9, -8);
  ctx.moveTo(11, -3); ctx.lineTo(12, -7);
  ctx.stroke();
  ctx.fillStyle = "#000000";
  drawEllipse(9, -8.5, 1.3, 1.3);
  drawEllipse(12, -7.5, 1.3, 1.3);

  // The shell (gold if buttered)
  drawHermitShell(buttered ? "#f7dc6f" : "#e0b07a", buttered ? "#b7950b" : "#a0703a");
}

// A spiral shell, centered a little behind (0, 0).
function drawHermitShell(shellColor, lineColor) {
  ctx.fillStyle = shellColor;
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(-3, 0, 10, 9, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // The spiral: a curve that winds inward
  ctx.beginPath();
  for (let i = 0; i <= 30; i++) {
    const angle = i * 0.4;
    const r = 8 - i * 0.25;
    const x = -3 + Math.cos(angle) * r;
    const y = Math.sin(angle) * r * 0.9;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
  drawEllipse(-6, -4, 3, 1.5, -0.4); // shine
}

// A little 5-pointed star centered at (x, y).
function drawStar(x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 === 0 ? r : r * 0.45; // alternate outer and inner points
    ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  }
  ctx.closePath();
  ctx.fill();
}

// A cooked shrimp, served on a plate in chili sauce.
function drawChiliShrimp() {
  // Plate
  ctx.fillStyle = "#ecf0f1";
  drawEllipse(0, 4, 14, 9);
  ctx.fillStyle = "#d5dbdb";
  drawEllipse(0, 4, 11, 6.5);

  // Chili sauce puddle
  ctx.fillStyle = "#d35400";
  drawEllipse(0, 4, 10, 5.5);

  // The shrimp itself, shrunk down to fit on the plate
  ctx.save();
  ctx.translate(0, 3);
  ctx.scale(0.65, 0.65);
  const [body, outline] = SHRIMP_COLORS.cooked;
  drawShrimpBody(body, outline, 0);
  ctx.restore();

  // Sauce drips and green onion bits on top
  ctx.fillStyle = "#e67e22";
  drawEllipse(-2, 2, 2, 1.2);
  ctx.fillStyle = "#58d68d";
  ctx.fillRect(-6, 6, 2, 2);
  ctx.fillRect(2, 0, 2, 2);
  ctx.fillRect(5, 6, 2, 2);

  // Steam rising (wavy lines that move with frameCount)
  ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
  ctx.lineWidth = 1.5;
  for (const sx of [-5, 0, 5]) {
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) {
      const y = -6 - i;
      const x = sx + Math.sin((frameCount + i * 6 + sx * 10) * 0.15) * 1.5;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}
