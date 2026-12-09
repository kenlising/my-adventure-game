// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  FIRST PERSON: see the game through your animal's eyes.
//  "Up" now means "the way you're looking", so the controls change:
//    UP / DOWN (or the joystick)   walk forward / back
//    LEFT / RIGHT                  turn
//  Ice cubes, fire breath and skills go straight ahead, where you look.
//
//  The rules still don't know about 3D: player/player.js just asks this
//  file which way the keys go on the map (firstPersonWalk), and which
//  way you're aiming (aimFirstPerson). view3d/scene3d.js puts the camera
//  at your eyes (updateFirstPersonCamera).
// =====================================================================

const FP_TURN_SPEED = 0.05;   // how fast you turn (radians per frame: a full turn in about 2 seconds)
const FP_BACK_SPEED = 0.7;    // walking backwards is a bit slower
const FP_EYE_HEIGHT = 20;     // how high your eyes are (pixels; walls are WALL_HEIGHT)
const FP_LOOK_DOWN = 12;      // look a little down at the floor ahead (pixels, 100 ahead)
const FP_FOV = 72;            // a wider view than the 3D camera (degrees, top to bottom)

const firstPerson = {
  heading: 0, // which way you look on the map: 0 = right, PI/2 = down (like Math.atan2(dy, dx))
};

// Switching to first person: keep looking the way you were facing.
function startFirstPerson() {
  firstPerson.heading = scene3D.heading;
}

// Which way the keys want to go, on the map (player/player.js walkingKeys).
// LEFT / RIGHT turn you; UP / DOWN walk the way you're looking.
function firstPersonWalk(speed) {
  if (keys["arrowleft"] || keys["a"]) firstPerson.heading -= FP_TURN_SPEED;
  if (keys["arrowright"] || keys["d"]) firstPerson.heading += FP_TURN_SPEED;
  let step = 0;
  if (keys["arrowup"] || keys["w"]) step += speed;
  if (keys["arrowdown"] || keys["s"]) step -= speed * FP_BACK_SPEED;
  return { dx: Math.cos(firstPerson.heading) * step, dy: Math.sin(firstPerson.heading) * step };
}

// Aim where you're looking (weapons and skills use player.aimX / aimY).
function aimFirstPerson() {
  player.aimX = Math.cos(firstPerson.heading);
  player.aimY = Math.sin(firstPerson.heading);
  if (Math.abs(player.aimX) > 0.01) player.facing = Math.sign(player.aimX);
}

// The camera at your eyes (from view3d/scene3d.js). "height" = how high
// your animal is off the ground right now (hops and flying lift you up).
function updateFirstPersonCamera(camera, height) {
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

// A small cross in the middle of the screen: where things go.
function drawCrosshair() {
  const x = view.width / 2, y = view.height / 2;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 9, y); ctx.lineTo(x - 3, y);
  ctx.moveTo(x + 3, y); ctx.lineTo(x + 9, y);
  ctx.moveTo(x, y - 9); ctx.lineTo(x, y - 3);
  ctx.moveTo(x, y + 3); ctx.lineTo(x, y + 9);
  ctx.stroke();
}
