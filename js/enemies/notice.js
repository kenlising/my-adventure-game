// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  NOTICING: shrimp keep an eye out for you!
//    1. A shrimp that SEES you (close enough, nothing in the way, and
//       you're not hiding in kelp) stops and shows a yellow "!". That's
//       your warning: get ready, or get away!
//    2. Then it CHASES you (on harder stages, a bit faster than it patrols) for a few
//       seconds. Lose it (walls, kelp, or just running) and it gives up.
//    3. After a chase (or after poking you) it calms down and goes back
//       to patrolling for a while before it can notice you again.
//  GENTLE AT FIRST: on easy stages shrimp only notice you up close, give
//  you a long warning, chase for a short while (no faster than they
//  patrol) and then calm down for a good while. Stage by stage, they
//  notice you from further away, warn you less, chase longer and faster,
//  and calm down quicker (core/difficulty.js: noticeRange, noticeWarning,
//  chaseTime, chaseBoost and noticeRest).
//  Pistol shrimp shoot from a distance instead, and mini bosses stay in
//  their room, so they don't chase (kinds can say chases: false).
// =====================================================================

// (How long the warning, chase and calm-down last: core/difficulty.js.)
const CHASE_LOSE_TIME = 90;   // a chase ends early if it can't see you for this long (1.5 seconds)
const CHASE_SPEED_MAX = 2.3;  // never so fast the slowest animal (the turtle) can't get away

// How fast this shrimp chases you on this stage (a speedy champion: faster, but never past the limit).
function chaseSpeed(shrimp) {
  return Math.min(CHASE_SPEED_MAX, shrimpSpeedOf(shrimp) * difficulty("chaseBoost")); // enemies/shrimp.js
}

// Can this shrimp chase you at all?
function canChase(shrimp) {
  return kindOf(shrimp).chases !== false && !isMiniBoss(shrimp) && !shrimp.minion; // (minions always chase)
}

// Can this shrimp see you from here?
function seesPlayer(shrimp) {
  return directionTo(shrimp, player).distance < difficulty("noticeRange") && // core/difficulty.js
         canSee(shrimp, player) && !hiddenInKelp(player);                     // shared/collision.js, world/ground.js
}

// Called every frame for an enemy shrimp (from enemies/shrimp.js), when
// it isn't busy with its special skill. Returns true while it's busy
// noticing or chasing you (so it doesn't patrol).
function noticeAndChase(shrimp) {
  if (!canChase(shrimp)) return false;
  tick(shrimp, "noticeRest");

  // 1. Just spotted you: "!" (standing still, facing you).
  if (shrimp.noticeTime > 0) {
    shrimp.noticeTime -= 1;
    faceToward(shrimp, player.x - shrimp.x); // shared/motion.js
    if (shrimp.noticeTime === 0) {
      shrimp.chaseTime = Math.round(difficulty("chaseTime"));
      shrimp.lostTime = 0;
      shrimp.repathTime = 0; // plan a route straight away
    }
    return true;
  }

  // 2. Chasing you.
  if (shrimp.chaseTime > 0) {
    shrimp.chaseTime -= 1;
    shrimp.lostTime = seesPlayer(shrimp) ? 0 : (shrimp.lostTime || 0) + 1;
    if (shrimp.chaseTime === 0 || shrimp.lostTime >= CHASE_LOSE_TIME) {
      calmDown(shrimp);
      return false;
    }
    chase(shrimp, player, chaseSpeed(shrimp), 0); // enemies/movement.js
    return true;
  }

  // 3. Keeping an eye out.
  if (shrimp.noticeRest === 0 && seesPlayer(shrimp)) {
    shrimp.noticeTime = Math.round(difficulty("noticeWarning"));
    return true;
  }
  return false;
}

// Stop chasing and go back to patrolling (for a while, it won't notice you).
function calmDown(shrimp) {
  const wasChasing = shrimp.chaseTime > 0 || shrimp.noticeTime > 0;
  shrimp.noticeTime = 0;
  shrimp.chaseTime = 0;
  shrimp.noticeRest = Math.round(difficulty("noticeRest"));
  if (wasChasing && shrimp.state === "normal") startPatrolHere(shrimp); // enemies/movement.js
}

// Forget about you completely (frozen, buttered, cooked...): no rest needed.
function forgetPlayer(shrimp) {
  shrimp.noticeTime = 0;
  shrimp.chaseTime = 0;
}

// Is this shrimp showing its "!" right now? (For drawing, 2D and 3D.)
function isNoticing(shrimp) {
  return shrimp.noticeTime > 0 && shrimp.state === "normal";
}
