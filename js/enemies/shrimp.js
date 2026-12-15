// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  SHRIMP: making shrimp, and the main update that runs every shrimp.
//  Put them on the map with:  H = swims left/right,  V = swims up/down
//
//  Every shrimp has a "state" that decides how it behaves:
//    "normal"   - patrols, pokes the penguin, attacks buttered shrimp nearby.
//                 Scatters and hides if the penguin is buttery!
//                 Spots you if you get close, then chases you (enemies/notice.js)!
//    "frozen"   - hit by an ice cube. Can't move or poke. Thaws later.
//    "cooked"   - burned by fire breath: CHILI SHRIMP. Eat it to heal.
//    "buttered" - on YOUR side: hunts other shrimp, never hurts you,
//                 and keeps its kind's special skill.
//  ...and a "kind" (see enemies/kinds.js): "normal", "mantis", "pistol", "hermit",
//  "puffer", "eel". A few are glowing CHAMPIONS, too (enemies/champions.js).
//
//  This file is loaded AFTER the other enemy files, because it fills the
//  first stage with shrimp straight away (at the bottom).
// =====================================================================

const ENEMY_SIZE = 24;
const ENEMY_SPEED = 1.5;    // normal patrol speed (slower on easy stages, faster on hard: shrimpSpeed())
const HUNT_SPEED = 2.2;     // speed of a buttered shrimp chasing other shrimp
const AGGRO_RANGE = 96;     // normal shrimp attack buttered shrimp this close (pixels, 3 tiles)

// The list of all shrimp.
const enemies = [];

// Give a shrimp its kind, and the health that kind starts with.
function setKind(shrimp, kind) {
  shrimp.kind = kind;
  shrimp.maxHp = ENEMY_KINDS[kind].hp + twistExtraHp(); // core/endless.js: the ARMORED twist
  shrimp.hp = shrimp.maxHp;
  if (ENEMY_KINDS[kind].setUp) ENEMY_KINDS[kind].setUp(shrimp); // (an eel finds its hole: enemies/eel.js)
}

// Make a new shrimp standing on tile (col, row).
// axis "H" = patrols left/right, "V" = patrols up/down.
// How fast enemy shrimp swim on this stage (core/difficulty.js).
function shrimpSpeed() {
  return ENEMY_SPEED * difficulty("shrimpSpeed") * twistShrimpSpeed() * gentleSpeed(); // core/endless.js: FRENZY; core/settings.js: gentle mode
}

// How fast THIS shrimp swims (a speedy champion is faster: enemies/champions.js).
function shrimpSpeedOf(shrimp) {
  return shrimpSpeed() * (shrimp && shrimp.champion === "speedy" ? CHAMPION_SPEED : 1);
}

function makeShrimp(col, row, axis, kind = "normal") {
  const shrimp = {
    x: 0, y: 0,
    size: ENEMY_SIZE,
    // Patrol direction: dx is left/right, dy is up/down.
    dx: axis === "H" ? shrimpSpeed() : 0,
    dy: axis === "V" ? shrimpSpeed() : 0,
    facing: 1,         // 1 = right, -1 = left (for drawing)
    walkTime: 0,
    state: "normal",
    mode: "patrol",    // "patrol" or "roam" (see enemies/movement.js)
    patrolTime: randInt(PATROL_TIME_MIN, PATROL_TIME_MAX), // frames until it roams
    lastBounce: -999,  // the frame it last bumped a wall (to notice when it's stuck)
    frozenTime: 0,     // frames until it thaws
    attackCooldown: 0, // frames until it can hit again
    hitFlash: 0,       // frames to flash white after being hit
    gone: false,       // set to true to remove the shrimp (defeated or eaten)
    // Special skills (only some kinds use these)
    charge: "none",    // (mantis) "none", "windup", "charging" or "dazed"
    chargeTimer: 0, chargeRest: 0, chargeDX: 0, chargeDY: 0,
    shoot: "none",     // (pistol) "none" or "aim" (claw glowing, about to fire)
    shootTimer: 0, shootRest: 0,
    // Pathfinding
    path: null,        // list of tiles to walk through
    scatterTarget: null, // the hiding spot it's heading to
    repickTime: 0,     // frames before it may pick a new hiding spot
    repathTime: 0,     // frames before a chasing shrimp re-plans its route
    // Noticing you (enemies/notice.js)
    noticeTime: 0,     // frames left of its "!" before it chases you
    chaseTime: 0,      // frames left of chasing you
    lostTime: 0,       // frames since it last saw you, mid-chase
    noticeRest: 0,     // frames before it can notice you again
  };
  placeOnTile(shrimp, col, row);
  setKind(shrimp, kind); // sets its health
  return shrimp;
}

// Stop whatever special skill a shrimp was in the middle of.
function resetSkills(shrimp) {
  shrimp.charge = "none";
  shrimp.shoot = "none";
  forgetPlayer(shrimp); // enemies/notice.js: stop chasing you, too
}

// Find every H and V on the map, create a shrimp there, and turn the
// tile back into floor. (Called again by world/stage.js on every new stage.)
function spawnShrimpFromMap() {
  enemies.length = 0;
  respawnTimers.length = 0;
  forEachTile((tile, col, row) => {
    if (tile === "H" || tile === "V") {
      enemies.push(makeShrimp(col, row, tile));
      map[row][col] = ".";
    }
  });
  // Turn some random shrimp into special kinds, depending on the stage.
  const shuffled = enemies.slice();
  shuffle(shuffled);
  let next = 0;
  for (const kind of specialKinds()) {
    const count = stageCount(stage, kind.firstStage, kind.maxCount);
    for (const shrimp of shuffled.slice(next, next + count)) setKind(shrimp, kind.name);
    next += count;
  }
  crownChampions(); // enemies/champions.js: a few glowing champions, from stage 4
}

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

// Is any shrimp standing on this tile?
function shrimpOnTile(col, row) {
  return enemies.some(e => {
    const t = tileOf(e);
    return t.col === col && t.row === row;
  });
}


// ---------------------------------------------------------------------
// UPDATE: called every frame from core/update.js
// ---------------------------------------------------------------------
function updateEnemies() {
  updateRespawns();
  updateStreak(); // enemies/combat.js

  for (const shrimp of enemies) {
    tick(shrimp, "hitFlash");
    tick(shrimp, "attackCooldown");

    if (shrimp.state === "normal") updateEnemyShrimp(shrimp);
    else if (shrimp.state === "frozen") updateFrozenShrimp(shrimp);
    else if (shrimp.state === "buttered") updateButteredShrimp(shrimp);
    // "cooked" chili shrimp just sits there smelling delicious.

    if (touching(player, shrimp)) penguinTouches(shrimp);
  }

  // Remove shrimp that are gone (backwards, so removing one doesn't skip the next).
  for (let i = enemies.length - 1; i >= 0; i--) {
    if (enemies[i].gone) enemies.splice(i, 1);
  }
}

function updateEnemyShrimp(shrimp) {
  const kind = kindOf(shrimp);
  if (shrimp.stunTime > 0) { // player/orca.js: hit by a wave, seeing stars
    shrimp.stunTime -= 1;
    return;
  }
  if (player.butterTime > 0 && kind.scatters !== false) {
    resetSkills(shrimp); // even a mantis is scared of butter
    scatter(shrimp);
    return;
  }
  if (kind.act && kind.act(shrimp, player, false)) return; // busy with its special skill

  // Is a buttered shrimp close by? Get it!
  const traitor = nearestShrimp(shrimp, other => other.state === "buttered", AGGRO_RANGE);
  if (traitor) {
    chase(shrimp, traitor, shrimpSpeedOf(shrimp) * 1.3, 0);
    tryAttack(shrimp, traitor);
    shrimp.mode = "patrol"; // afterwards, just patrol from wherever we end up
  } else if (shrimp.minion) {
    chase(shrimp, player, shrimpSpeedOf(shrimp) * 1.15, 0); // the boss's minions hunt you down
  } else if (!noticeAndChase(shrimp)) { // enemies/notice.js: spotted you? "!", then chase!
    wander(shrimp);
  }
}

function updateFrozenShrimp(shrimp) {
  shrimp.frozenTime -= 1;
  if (shrimp.frozenTime <= 0) shrimp.state = "normal"; // thawed out!
}

// A buttered shrimp keeps its special skill, used on enemy shrimp (or the
// boss, once no enemy shrimp are left) instead of on you.
function updateButteredShrimp(shrimp) {
  const kind = kindOf(shrimp);
  const target = nearestShrimp(shrimp, isBadShrimp, Infinity) || (bossAlive() ? boss : null);
  if (target && kind.act && kind.act(shrimp, target, true)) return;
  huntOtherShrimp(shrimp);
}

// The penguin bumped into a shrimp: what happens depends on the situation.
function penguinTouches(shrimp) {
  if (player.skillTime > 0 && animal().touchEnemy && animal().touchEnemy(shrimp)) return; // player/turtle.js: the spin
  if (isBadShrimp(shrimp) && powerTouchesShrimp(shrimp)) return; // player/octopus.js: dashing or spiky
  if (isMiniBoss(shrimp)) return penguinTouchesGiant(shrimp);
  if (player.butterTime > 0 && isBadShrimp(shrimp)) {
    butterShrimp(shrimp);
  } else if (shrimp.state === "frozen" && skillHitsOnContact()) {
    shatterShrimp(shrimp); // COMBO: dive into a frozen shrimp!
  } else if (shrimp.state === "normal" && skillHitsOnContact()) {
    diveIntoShrimp(shrimp); // enemies/combat.js: the belly dive knocks it flying
  } else if (shrimp.state === "normal" && !playerIsSafe() && shrimp.charge !== "dazed" && !(shrimp.stunTime > 0)) {
    if (shrimp.charge === "charging") {
      hurtPlayer(shrimp, MANTIS_DAMAGE);
      endMantisCharge(shrimp);
    } else {
      hurtPlayer(shrimp, 1);
    }
    calmDown(shrimp); // enemies/notice.js: got you! It backs off for a bit
    if (player.thorns > 0) { // Spiky Back (world/chest.js): ouch, for the shrimp too!
      const dir = directionTo(player, shrimp);
      hitShrimp(shrimp, player.thorns, dir.x, dir.y, 10); // enemies/combat.js
    }
  } else if (shrimp.state === "cooked") {
    eatChiliShrimp(shrimp);
  }
}

// Bumping into a mini boss (enemies/giants.js): it can't be buttered,
// but a belly dive hits it hard (once per dive).
function penguinTouchesGiant(giant) {
  if (skillHitsOnContact()) {
    if (!player.skillHitBoss) {
      player.skillHitBoss = true;
      hurtMiniBoss(giant, MINI_BOSS_SKILL_DAMAGE);
    }
  } else if (!playerIsSafe() && giant.charge !== "dazed") {
    if (giant.charge === "charging") {
      hurtPlayer(giant, kindOf(giant).chargeDamage || MANTIS_DAMAGE);
      endMantisCharge(giant);
    } else {
      hurtPlayer(giant, 1);
    }
  }
}

function butterShrimp(shrimp) {
  shrimp.state = "buttered";
  shrimp.hp = shrimp.maxHp; // fresh and ready to fight for you
  shrimp.path = null;
  resetSkills(shrimp);
  const c = centerOf(shrimp);
  celebrate(c.x, c.y, { color: "#f7dc6f", particles: 14, text: "+30", score: 30, beep: "buttered" });
  stats.buttered += 1;
  message = "You buttered a shrimp! It's on your side now.";
}

function eatChiliShrimp(shrimp) {
  if (player.hp >= player.maxHp) {
    notice("full", "You're full! Save the chili shrimp for later.");
    return;
  }
  healPlayer(CHILI_SHRIMP_HEAL);
  shrimp.gone = true;
  stats.eaten += 1;
  playSound("eat", 0.7);
  message = "Yum! Chili shrimp! +" + CHILI_SHRIMP_HEAL + " health.";
}

// Fill the first stage with shrimp.
spawnShrimpFromMap();
