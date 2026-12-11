// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  FIRST PERSON: see the game through your animal's eyes.
//  "Up" now means "the way you're looking", so the controls change:
//    UP / DOWN, W / S (or the joystick)   walk forward / back
//    LEFT / RIGHT (A / D too)             turn: a tap turns a little,
//                                         holding turns faster
//  On phones (like most phone shooting games):
//    LEFT THUMB only MOVES: the joystick walks (up / down) and steps
//      sideways. It never turns you, so a thumb drifting a little to the
//      side while you walk can't spoil your aim.
//    RIGHT THUMB does all the LOOKING: drag on the right half, or slide
//      your finger while holding USE or SKILL (aim and shoot with one
//      thumb). The buttons shoot where you look.
//  With a mouse: click the game to look around with the mouse.
//    Then A / D step sideways, left-click shoots, right-click is your
//    skill, the wheel switches weapon. (ESC lets go of the mouse.)
//
//  AIM HELP: ice cubes, fire breath and skills go where you look, and if
//  a shrimp or the boss is NEAR where you look (and you can see it),
//  they go straight at it. A red target shows what you'll hit.
//
//  The rules still don't know about 3D: player/player.js just asks this
//  file which way the keys go on the map (firstPersonWalk), and which
//  way you're aiming (aimFirstPerson). view3d/scene3d.js puts the camera
//  at your eyes (updateFirstPersonCamera).
// =====================================================================

const FP_TURN_SLOW = 0.02;    // turning: a quick tap turns this much (radians per frame)...
const FP_TURN_FAST = 0.065;   // ...holding speeds up to this (a full turn in about 1.6 seconds)
const FP_TURN_GROW = 0.003;   // how quickly it speeds up
const FP_MOUSE_TURN = 0.0028; // mouse look: radians per pixel the mouse moves
const FP_DRAG_TURN = 0.006;   // phones: radians per game pixel a finger drags (a third of a turn across the right half)
const FP_STICK_DEADZONE = 0.18; // phones: ignore a tiny push on the joystick
const FP_BACK_SPEED = 0.7;    // walking backwards (and sideways) is a bit slower
const FP_ASSIST_ANGLE = 0.32; // aim help: grabs targets this close to where you look (radians, about 18 degrees)
const FP_ASSIST_RANGE = 320;  // ...and this close to you (pixels, 10 tiles)
const FP_EYE_HEIGHT = 20;     // how high your eyes are (pixels; walls are WALL_HEIGHT)
const FP_LOOK_DOWN = 12;      // look a little down at the floor ahead (pixels, 100 ahead)
const FP_FOV = 72;            // a wider view than the 3D camera (degrees, top to bottom)

const firstPerson = {
  heading: 0,      // which way you look on the map: 0 = right, PI/2 = down (like Math.atan2(dy, dx))
  turnHeld: 0,     // frames a turn key has been held (turning speeds up)
  target: null,    // what the aim help is locked onto (a shrimp or the boss), or null
  targetFrame: -1, // the frame "target" was worked out on
};

// Switching to first person: keep looking the way you were facing.
function startFirstPerson() {
  firstPerson.heading = scene3D.heading;
}

// Is the mouse turning you? (After you click the game: the browser's "pointer lock".)
function mouseLooking() {
  return typeof document !== "undefined" && !!canvas && document.pointerLockElement === canvas;
}

// Which way the keys want to go, on the map (player/player.js walkingKeys).
function firstPersonWalk(speed) {
  if (joystick.touchId !== null) return firstPersonStick(speed); // a phone's joystick (input/touch.js)
  const sideways = mouseLooking(); // with mouse look, A / D step sideways instead of turning
  let turn = 0;
  if (keys["arrowleft"] || (!sideways && keys["a"])) turn -= 1;
  if (keys["arrowright"] || (!sideways && keys["d"])) turn += 1;
  firstPerson.turnHeld = turn ? firstPerson.turnHeld + 1 : 0;
  firstPerson.heading += turn * Math.min(FP_TURN_FAST, FP_TURN_SLOW + firstPerson.turnHeld * FP_TURN_GROW);

  let forward = 0, side = 0;
  if (keys["arrowup"] || keys["w"]) forward += 1;
  if (keys["arrowdown"] || keys["s"]) forward -= FP_BACK_SPEED;
  if (sideways && keys["a"]) side -= FP_BACK_SPEED;
  if (sideways && keys["d"]) side += FP_BACK_SPEED;
  const length = Math.hypot(forward, side);
  if (length > 1) { forward /= length; side /= length; } // diagonals aren't faster
  const h = firstPerson.heading;
  return {
    dx: (Math.cos(h) * forward - Math.sin(h) * side) * speed,
    dy: (Math.sin(h) * forward + Math.cos(h) * side) * speed,
  };
}

// Phones: the joystick only MOVES you (the right thumb does the looking,
// so the two never fight). Up / down walks, sideways steps sideways;
// the further you push, the faster you go.
function firstPersonStick(speed) {
  const soft = v => Math.sign(v) * Math.max(0, (Math.abs(v) - FP_STICK_DEADZONE) / (1 - FP_STICK_DEADZONE));
  let forward = clamp(-soft(joystick.ny) * 1.25, -1, 1);
  if (forward < 0) forward *= FP_BACK_SPEED;
  let side = clamp(soft(joystick.nx) * 1.25, -1, 1) * FP_BACK_SPEED;
  const length = Math.hypot(forward, side);
  if (length > 1) { forward /= length; side /= length; } // diagonals aren't faster
  const h = firstPerson.heading;
  return {
    dx: (Math.cos(h) * forward - Math.sin(h) * side) * speed,
    dy: (Math.sin(h) * forward + Math.cos(h) * side) * speed,
  };
}

// Phones: a finger dragging on the right half of the screen (or sliding
// while it holds USE or SKILL) turns you (from input/touch.js).
// dx = how far it moved sideways (game pixels).
function lookByDrag(dx) {
  if (gameState === "playing") firstPerson.heading += dx * FP_DRAG_TURN;
}

// How far apart two angles are (0 to PI).
function angleApart(a, b) {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

// AIM HELP: the shrimp (or boss) nearest to where you're looking, if one
// is close enough to it, and you can see it. (Worked out once a frame.)
function firstPersonTarget() {
  if (firstPerson.targetFrame === frameCount) return firstPerson.target;
  const c = centerOf(player);
  let best = null, bestScore = Infinity;
  const consider = thing => {
    const t = centerOf(thing);
    const distance = Math.hypot(t.x - c.x, t.y - c.y);
    if (distance < 1 || distance > FP_ASSIST_RANGE) return;
    const off = angleApart(Math.atan2(t.y - c.y, t.x - c.x), firstPerson.heading);
    if (off > FP_ASSIST_ANGLE || !canSee(player, thing)) return; // shared/collision.js: not through walls
    const score = off * 300 + distance; // nearest to the middle of the screen first, then nearest to you
    if (score < bestScore) { best = thing; bestScore = score; }
  };
  for (const shrimp of enemies) if (isBadShrimp(shrimp)) consider(shrimp); // enemies/shrimp.js
  if (bossAlive()) consider(boss);
  firstPerson.target = best;
  firstPerson.targetFrame = frameCount;
  return best;
}

// Aim where you're looking, or right at the target (weapons and skills
// use player.aimX / aimY).
function aimFirstPerson() {
  const target = firstPersonTarget();
  let angle = firstPerson.heading;
  if (target) {
    const c = centerOf(player), t = centerOf(target);
    angle = Math.atan2(t.y - c.y, t.x - c.x);
  }
  player.aimX = Math.cos(angle);
  player.aimY = Math.sin(angle);
  if (Math.abs(player.aimX) > 0.01) player.facing = Math.sign(player.aimX);
}

// The camera at your eyes (from view3d/scene3d.js). "height" = how high
// your animal is off the ground right now (hops and flying lift you up).
function updateFirstPersonCamera(camera, height) {
  if (mouseLooking() && gameState !== "playing") document.exitPointerLock(); // menus: give the mouse back
  const c = centerOf(player);
  const dx = Math.cos(firstPerson.heading), dy = Math.sin(firstPerson.heading);
  const bob = player.walkTime ? Math.abs(Math.sin(player.walkTime * 0.3)) * 1.2 : 0; // a little bounce as you walk
  const diving = player.skillTime > 0 && player.animal === "penguin"; // belly dive: down low
  const eye = (diving ? 8 : FP_EYE_HEIGHT) + height + bob;
  const wobble = shakeOffset(); // shared/effects.js
  const x = c.x - dx * 3 + wobble.x, y = c.y - dy * 3 + wobble.y; // just behind your middle
  camera.position.set(x * PX, eye * PX, y * PX);
  camera.lookAt((x + dx * 100) * PX, (eye - FP_LOOK_DOWN) * PX, (y + dy * 100) * PX);
}

// The cross in the middle of the screen, and a red target around what
// the aim help has locked onto (from view3d/scene3d.js drawOverlay3D).
function drawFirstPersonAim() {
  const target = firstPersonTarget();
  const x = view.width / 2, y = view.height / 2;
  ctx.strokeStyle = target ? "rgba(255, 90, 90, 0.95)" : "rgba(255, 255, 255, 0.8)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 9, y); ctx.lineTo(x - 3, y);
  ctx.moveTo(x + 3, y); ctx.lineTo(x + 9, y);
  ctx.moveTo(x, y - 9); ctx.lineTo(x, y - 3);
  ctx.moveTo(x, y + 3); ctx.lineTo(x, y + 9);
  ctx.stroke();
  if (!target) return;
  const t = centerOf(target);
  const big = target === boss ? 2.6 : (kindOf(target).drawScale || 1);
  const spot = screenSpot3D(t.x, t.y, 10 * big); // view3d/scene3d.js
  if (!spot) return;
  const r = 16 + Math.sin(frameCount * 0.2) * 2; // a pulsing ring of four corners
  ctx.strokeStyle = "rgba(255, 70, 70, 0.95)";
  ctx.lineWidth = 3;
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    ctx.beginPath();
    ctx.moveTo(spot.x + sx * r, spot.y + sy * (r - 7));
    ctx.lineTo(spot.x + sx * r, spot.y + sy * r);
    ctx.lineTo(spot.x + sx * (r - 7), spot.y + sy * r);
    ctx.stroke();
  }
}

// The minimap: an arrow showing which way you're looking (ui/minimap.js).
function drawFacingArrow(x, y, length) {
  const dx = Math.cos(firstPerson.heading), dy = Math.sin(firstPerson.heading);
  ctx.fillStyle = "#ffd700";
  ctx.beginPath();
  ctx.moveTo(x + dx * length, y + dy * length);
  ctx.lineTo(x - dy * length * 0.5, y + dx * length * 0.5);
  ctx.lineTo(x + dy * length * 0.5, y - dx * length * 0.5);
  ctx.closePath();
  ctx.fill();
}


// ---------------------------------------------------------------------
// MOUSE LOOK (computers): click the game, then the mouse turns you.
// ---------------------------------------------------------------------

function setUpMouseLook() {
  if (typeof document === "undefined" || !canvas || !canvas.addEventListener || !document.addEventListener) return;
  const buttonKey = e => (e.button === 2 ? "shift" : " "); // right: skill, left: weapon
  canvas.addEventListener("mousedown", e => {
    if (!usingFirstPerson() || gameState !== "playing" || isTouch) return;
    e.preventDefault();
    if (!mouseLooking()) {
      if (canvas.requestPointerLock) canvas.requestPointerLock();
      return;
    }
    pressKey(buttonKey(e)); // input/keyboard.js
  });
  window.addEventListener("mouseup", e => { if (mouseLooking()) releaseKey(buttonKey(e)); });
  document.addEventListener("mousemove", e => {
    if (mouseLooking() && gameState === "playing") firstPerson.heading += (e.movementX || 0) * FP_MOUSE_TURN;
  });
  canvas.addEventListener("wheel", e => {
    if (!mouseLooking()) return;
    e.preventDefault();
    tapKey("q"); // switch weapon
  }, { passive: false });
  canvas.addEventListener("contextmenu", e => { if (usingFirstPerson()) e.preventDefault(); });
  document.addEventListener("pointerlockchange", () => {
    if (mouseLooking()) {
      message = "Mouse look! W / S: walk.  A / D: step sideways.  Click: shoot.  Right-click: skill.  ESC: let go.";
    } else {
      releaseKey(" "); releaseKey("shift"); // (don't keep shooting)
      if (usingFirstPerson() && gameState === "playing") message = "Click the game to look around with the mouse again.";
    }
  });
}
setUpMouseLook();
