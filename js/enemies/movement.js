// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  ENEMY MOVEMENT: how shrimp get around
//    patrol  - swim back and forth along a line (H or V)
//    roam    - walk to a roomier spot (so they never get stuck), then patrol
//    chase   - follow a target around walls (buttered shrimp, minions)
//    scatter - run and hide when the penguin is buttery
//  Uses shared/motion.js for moving and shared/collision.js for paths.
// =====================================================================

const FLEE_SPEED = 2;        // speed when scattering from a buttery penguin
const SCATTER_DISTANCE = 6;  // scattering shrimp hide at least this many tiles from the penguin
const SCATTER_SPREAD = 4;    // ...and at least this many tiles from each other's hiding spots
const PATROL_MIN_RUN = 4;    // a good patrol spot has at least this many open tiles in a line
const ROAM_RANGE = 15;       // how far (in steps) a shrimp roams to find a new patrol spot
const PATROL_TIME_MIN = 480; // patrol for 8 to 15 seconds,
const PATROL_TIME_MAX = 900; // then roam somewhere new

// Normal shrimp, when nothing exciting is happening:
// patrol for a while, then roam to a new spot, then patrol again.
function wander(shrimp) {
  if (shrimp.mode === "roam") {
    followPath(shrimp, shrimpSpeedOf(shrimp));
    if (!shrimp.path || shrimp.path.length === 0) startPatrolHere(shrimp);
  } else {
    patrol(shrimp);
    shrimp.patrolTime -= 1;
    if (shrimp.patrolTime <= 0) startRoaming(shrimp); // time for a change of scenery
  }
}

// Arrived somewhere: patrol along whichever line has the most room here.
function startPatrolHere(shrimp) {
  const t = tileOf(shrimp);
  const best = bestPatrolAxis(t.col, t.row);
  const sign = Math.random() < 0.5 ? 1 : -1;
  shrimp.dx = best.axis === "H" ? shrimpSpeedOf(shrimp) * sign : 0; // enemies/shrimp.js (a speedy champion: faster)
  shrimp.dy = best.axis === "V" ? shrimpSpeedOf(shrimp) * sign : 0;
  shrimp.mode = "patrol";
  shrimp.patrolTime = randInt(PATROL_TIME_MIN, PATROL_TIME_MAX);
  shrimp.lastBounce = -999;
}

// Pick a spot with plenty of room nearby and plan a route there.
function startRoaming(shrimp) {
  let options = findFloorSpots(shrimp, {
    onlyFloor: false, minSteps: 3, maxSteps: ROAM_RANGE,
    test: spot => bestPatrolAxis(spot.col, spot.row).run >= PATROL_MIN_RUN,
  });
  if (options.length === 0) options = findFloorSpots(shrimp, { onlyFloor: false, minSteps: 1 });
  if (options.length === 0) return; // completely boxed in; nothing to do

  shrimp.path = pathTo(randomItem(options));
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

// Walk along shrimp.path, one tile center at a time.
function followPath(shrimp, speed) {
  if (!shrimp.path || shrimp.path.length === 0) return;
  const target = tileCenter(shrimp.path[0].col, shrimp.path[0].row);
  const c = centerOf(shrimp);
  const dx = target.x - c.x;
  const dy = target.y - c.y;
  const dist = Math.hypot(dx, dy);

  if (dist <= speed) {
    // Arrived at this tile: snap to its center and go on to the next one.
    shrimp.x = target.x - shrimp.size / 2;
    shrimp.y = target.y - shrimp.size / 2;
    shrimp.path.shift();
  } else {
    shrimp.x += (dx / dist) * speed;
    shrimp.y += (dy / dist) * speed;
  }
  faceToward(shrimp, dx, 0.5);
  shrimp.walkTime += 1;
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
    walk(shrimp, dir.x * speed, dir.y * speed); // right next to it: go straight for it
  } else {
    followPath(shrimp, speed);
  }
}

// Called from world/pickups.js when the penguin grabs butter:
// everyone forgets their old hiding spot so they all pick fresh ones.
function scatterShrimp() {
  for (const shrimp of enemies) {
    shrimp.path = null;
    shrimp.scatterTarget = null;
    shrimp.repickTime = 0;
  }
}

function scatter(shrimp) {
  tick(shrimp, "repickTime");
  const penguinClose = directionTo(shrimp, player).distance < 72;

  // Pick a new hiding spot if we don't have one, already got there,
  // or the penguin is sneaking up on us.
  const noPlan = !shrimp.path || shrimp.path.length === 0;
  if (noPlan || (penguinClose && shrimp.repickTime === 0)) pickHidingSpot(shrimp);
  followPath(shrimp, FLEE_SPEED);
}

function pickHidingSpot(shrimp) {
  const p = tileOf(player);
  const fromPenguin = floodFill(p.col, p.row); // how far each tile is from the penguin
  const penguinSteps = spot => {
    const s = fromPenguin.get(spot.row + "," + spot.col);
    return s ? s.steps : 999; // 999 = penguin can't get there at all
  };

  // Hiding spots other shrimp have already chosen.
  const taken = enemies
    .filter(other => other !== shrimp && other.scatterTarget)
    .map(other => other.scatterTarget);

  const allSpots = findFloorSpots(shrimp, { onlyFloor: false }); // every tile this shrimp can reach

  // Good spots: far from the penguin, and we can get there before the penguin can.
  const safe = allSpots.filter(spot =>
    penguinSteps(spot) >= SCATTER_DISTANCE &&
    penguinSteps(spot) > spot.steps + 2
  );

  // Even better: also far from where the other shrimp are hiding.
  const spreadOut = safe.filter(spot =>
    taken.every(t => manhattan(t.col, t.row, spot.col, spot.row) >= SCATTER_SPREAD)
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

  const goal = randomItem(options);
  shrimp.scatterTarget = { col: goal.col, row: goal.row };
  shrimp.path = pathTo(goal);
  shrimp.repickTime = 45; // don't change our mind again for a moment
}
