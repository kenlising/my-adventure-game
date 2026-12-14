// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  GAME CONTROLLERS (Xbox, PlayStation, Switch... any the browser knows,
//  using its built-in Gamepad API: nothing to install).
//    Left stick / D-pad   move (and choose in menus)
//    Right stick          aim (first person: look left / right)
//    A (cross)            weapon / bop, and OK in menus
//    B (circle)           special skill; back in menus
//    X (square)           switch weapon
//    Y (triangle)         3D view
//    LB / LT              special skill        RB / RT   weapon
//    Start (options)      pause; OK on the title screen
//  The controller simply presses the same keys the keyboard does
//  (input/keyboard.js), so everything that works with keys works with it.
// =====================================================================

const PAD_DEADZONE = 0.35;   // the stick has to move this far (out of 1) to count
const PAD_LOOK_SPEED = 0.06; // first person: how fast the right stick turns you (radians per frame)
const PAD_AIM_TIME = 30;     // frames the right stick keeps aiming after you let go of it

const pad = {
  held: new Set(),        // the keys the controller is holding down right now
  aimX: 0, aimY: 0,       // where the right stick points
  lastAim: -99999,        // the frame the right stick was last pushed
  connected: false,
};

// The first connected controller, or null.
function findGamepad() {
  if (typeof navigator === "undefined" || !navigator.getGamepads) return null;
  for (const gp of navigator.getGamepads() || []) if (gp && gp.connected !== false) return gp;
  return null;
}

// Which keys the controller wants held down this frame.
function gamepadKeys(gp) {
  const keys = new Set();
  const down = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5));
  const x = gp.axes[0] || 0, y = gp.axes[1] || 0;
  if (x < -PAD_DEADZONE || down(14)) keys.add("arrowleft");
  if (x > PAD_DEADZONE || down(15)) keys.add("arrowright");
  if (y < -PAD_DEADZONE || down(12)) keys.add("arrowup");
  if (y > PAD_DEADZONE || down(13)) keys.add("arrowdown");
  const playing = gameState === "playing";
  if (down(0) || down(5) || down(7)) keys.add(" ");                  // A, RB, RT: weapon / OK
  if (down(1)) keys.add(playing ? "shift" : "escape");               // B: skill, or back
  if (down(4) || down(6)) keys.add("shift");                         // LB, LT: skill
  if (down(2)) keys.add("q");                                        // X: switch weapon
  if (down(3)) keys.add("v");                                        // Y: 3D view
  if (down(9)) keys.add(playing || gameState === "paused" ? "p" : "enter"); // Start: pause, or OK
  return keys;
}

// Called at the start of every frame (core/update.js).
function pollGamepad() {
  const gp = findGamepad();
  if (!gp) {
    if (pad.connected) { for (const key of pad.held) releaseKey(key); pad.held.clear(); }
    pad.connected = false;
    return;
  }
  if (!pad.connected) {
    pad.connected = true;
    message = "Controller connected! Left stick: move. Right stick: aim. A: weapon. B: skill. X: switch. Start: pause.";
    unlockAudio(); // shared/sound.js
  }
  // Press what's newly held, let go of what isn't any more.
  const wanted = gamepadKeys(gp);
  for (const key of wanted) if (!pad.held.has(key)) pressKey(key); // input/keyboard.js
  for (const key of pad.held) if (!wanted.has(key)) releaseKey(key);
  pad.held = wanted;

  // The right stick: aim (or look around, in first person).
  const ax = gp.axes[2] || 0, ay = gp.axes[3] || 0;
  if (Math.hypot(ax, ay) > PAD_DEADZONE && gameState === "playing") {
    if (usingFirstPerson()) {
      firstPerson.heading += ax * PAD_LOOK_SPEED; // view3d/first-person.js
    } else {
      const length = Math.hypot(ax, ay);
      pad.aimX = ax / length;
      pad.aimY = ay / length;
      pad.lastAim = frameCount;
    }
  }
}

// Is the right stick aiming for you? (player/player.js)
function padAiming() {
  return !usingFirstPerson() && frameCount - pad.lastAim < PAD_AIM_TIME;
}

function aimWithPad() {
  player.aimX = pad.aimX;
  player.aimY = pad.aimY;
  if (Math.abs(pad.aimX) > 0.05) player.facing = Math.sign(pad.aimX);
}
