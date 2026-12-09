// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  SHARED: MOTION - moving things around the map.
//  Used by the penguin, shrimp and the boss alike.
//    moveWithWalls(thing, dx, dy)   move, sliding along walls
//    walk(thing, dx, dy)            move + face that way + animate
//    pushAway(thing, dx, dy, px)    knockback, a pixel at a time
//    faceToward(thing, dx)          turn left or right
//    aimCharge(thing, target, spd)  aim a straight-line charge at a target
//    stepCharge(thing)              move one frame of a charge
// =====================================================================

// Move left/right and up/down separately, so a thing slides along a wall
// instead of getting stuck on it. ("solid": which tiles block it, see hitsWall.)
function moveWithWalls(thing, dx, dy, solid = isSolid) {
  if (!hitsWall(thing.x + dx, thing.y, thing.size, solid)) thing.x += dx;
  if (!hitsWall(thing.x, thing.y + dy, thing.size, solid)) thing.y += dy;
}

// Turn to face left or right (ignoring tiny sideways wiggles).
function faceToward(thing, dx, threshold = 0.1) {
  if (Math.abs(dx) > threshold) thing.facing = Math.sign(dx);
}

// Walk: move with wall sliding, face the way we're going, and animate.
function walk(thing, dx, dy, faceThreshold = 0.3) {
  moveWithWalls(thing, dx, dy);
  faceToward(thing, dx, faceThreshold);
  thing.walkTime += 1;
}

// Knockback: shove a thing up to "pixels" along a direction (length 1),
// one pixel at a time, stopping at walls.
function pushAway(thing, dirX, dirY, pixels) {
  for (let i = 0; i < pixels; i++) moveWithWalls(thing, dirX, dirY);
}

// CHARGES (mantis shrimp and the Prawn King): aim at where the target is
// right NOW. The charge doesn't re-aim later, which is what lets you dodge.
function aimCharge(thing, target, speed) {
  const dir = directionTo(thing, target);
  thing.chargeDX = dir.x * speed;
  thing.chargeDY = dir.y * speed;
  faceToward(thing, dir.x);
}

// Move one frame of a charge. Returns true if it CRASHED into a wall
// (and didn't move).
function stepCharge(thing) {
  const nextX = thing.x + thing.chargeDX;
  const nextY = thing.y + thing.chargeDY;
  if (hitsWall(nextX, nextY, thing.size)) return true;
  thing.x = nextX;
  thing.y = nextY;
  thing.walkTime += 2;
  return false;
}
