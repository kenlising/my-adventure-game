// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  MOUSE AIMING (computers, in the 2D and 3D views; first person has its
//  own mouse look: view3d/first-person.js)
//    Move the mouse - your weapon and skill aim at it (and you face it)
//    Left click     - use your weapon (like SPACE; hold it to breathe fire)
//    Right click    - your special skill (like SHIFT)
//  Mouse aiming switches itself off if you leave the mouse alone for a
//  few seconds, so keyboard players still aim the way they walk.
// =====================================================================

const MOUSE_AIM_TIME = 180; // frames the mouse keeps aiming after you last moved or clicked it (3 seconds)

const mouse = {
  x: 0, y: 0,          // where it is, in game pixels on the screen
  inside: false,       // over the game?
  lastUsed: -99999,    // the frame it last moved or clicked
  held: new Set(),     // the keys our clicks are holding down
};

// Where the mouse is on the game screen (game pixels), and is it over it?
function mouseToGame(e) {
  const box = canvas.getBoundingClientRect();
  mouse.x = ((e.clientX - box.left) / box.width) * view.width;
  mouse.y = ((e.clientY - box.top) / box.height) * view.height;
  mouse.inside = mouse.x >= 0 && mouse.y >= 0 && mouse.x <= view.width && mouse.y <= view.height;
}

// Is the mouse aiming for you right now?
function mouseAiming() {
  return !isTouch && !usingFirstPerson() && mouse.inside && frameCount - mouse.lastUsed < MOUSE_AIM_TIME;
}

// Where the mouse points on the MAP (in map pixels). In 3D the camera
// looks down at an angle, so it asks the 3D view (view3d/scene3d.js).
function mouseOnMap() {
  if (using3D()) return mapSpotUnderScreen3D(mouse.x, mouse.y);
  return { x: camera.x + mouse.x / camera.zoom, y: camera.y + mouse.y / camera.zoom }; // core/camera.js
}

// Point your aim at the mouse (from player/player.js, every frame).
function aimAtMouse() {
  const spot = mouseOnMap();
  if (!spot) return;
  const c = centerOf(player);
  const dx = spot.x - c.x, dy = spot.y - c.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 4) return; // right on top of you: keep the old aim
  player.aimX = dx / distance;
  player.aimY = dy / distance;
  if (Math.abs(player.aimX) > 0.05) player.facing = Math.sign(player.aimX);
}

// Which key a mouse button stands for: right = the skill, left = the weapon.
function mouseButtonKey(e) {
  return e.button === 2 ? "shift" : " ";
}

function handleMouseMove(e) {
  if (isTouch) return; // (phones pretend to move a mouse after a tap)
  mouseToGame(e);
  mouse.lastUsed = frameCount;
  if (canvas.style) canvas.style.cursor = gameState === "playing" && !usingFirstPerson() ? "crosshair" : "";
}

function handleMouseDown(e) {
  if (isTouch || usingFirstPerson() || gameState !== "playing") return; // (first person: view3d/first-person.js)
  if (e.button !== 0 && e.button !== 2) return;
  if (e.preventDefault) e.preventDefault();
  mouseToGame(e);
  mouse.lastUsed = frameCount;
  aimAtMouse(); // aim first, so a click shoots exactly where you clicked
  const key = mouseButtonKey(e);
  mouse.held.add(key);
  pressKey(key); // input/keyboard.js
  unlockAudio(); // shared/sound.js
}

function handleMouseUp(e) {
  const key = mouseButtonKey(e);
  if (!mouse.held.has(key)) return; // not one of our clicks
  mouse.held.delete(key);
  releaseKey(key);
}

if (typeof window !== "undefined" && window.addEventListener && canvas && canvas.addEventListener) {
  window.addEventListener("mousemove", handleMouseMove);
  canvas.addEventListener("mousedown", handleMouseDown);
  window.addEventListener("mouseup", handleMouseUp);
  canvas.addEventListener("contextmenu", e => { if (gameState === "playing") e.preventDefault(); }); // right click = skill, not a menu
}
