// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  TOUCH CONTROLS (drawing): the joystick and the buttons on phones and
//  tablets, and the "please turn your phone sideways" screen.
//  How they WORK (fingers, joystick, buttons) is in input/touch.js.
// =====================================================================

function drawTouchControls() {
  if (!isTouch) return;

  if (gameState === "playing") {
    // Joystick: where your thumb is, or a faint hint where to put it.
    const active = joystick.touchId !== null;
    const baseX = active ? joystick.baseX : 150;
    const baseY = active ? joystick.baseY : view.height - 150;
    ctx.fillStyle = active ? "rgba(255, 255, 255, 0.15)" : "rgba(255, 255, 255, 0.07)";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
    ctx.lineWidth = 2;
    outlinedEllipse(baseX, baseY, JOYSTICK_RADIUS, JOYSTICK_RADIUS);
    ctx.fillStyle = active ? "rgba(255, 255, 255, 0.5)" : "rgba(255, 255, 255, 0.2)";
    drawEllipse(active ? joystick.knobX : baseX, active ? joystick.knobY : baseY, JOYSTICK_KNOB, JOYSTICK_KNOB);
  }

  for (const button of TOUCH_BUTTONS) {
    // While paused, only show pause and sound.
    if (gameState !== "playing" && !(gameState === "paused" && (button.key === "p" || button.key === "m"))) continue;
    drawTouchButton(button);
  }
}

function drawTouchButton(button) {
  const c = button.pos();
  const held = keys[button.key];

  // Is the button useful right now? (Greyed out if not.)
  let ready = true;
  if (button.key === " ") ready = player.weapon !== "none" || powerUsesWeaponButton() || player.fireCooldown === 0; // (no weapon: a bop)
  if (button.key === "shift") ready = player.skillCooldown === 0;
  if (button.key === "q") ready = (player.iceCubes > 0) && (player.spicyTime > 0);

  ctx.fillStyle = held ? "rgba(255, 255, 255, 0.45)" : ready ? "rgba(0, 0, 0, 0.45)" : "rgba(0, 0, 0, 0.25)";
  ctx.strokeStyle = ready ? "rgba(255, 255, 255, 0.75)" : "rgba(255, 255, 255, 0.25)";
  ctx.lineWidth = 2;
  outlinedEllipse(c.x, c.y, button.r, button.r);

  // The skill button fills up like a clock while it recharges.
  if (button.key === "shift" && player.skillCooldown > 0) {
    const done = 1 - player.skillCooldown / player.skillCooldownMax;
    ctx.strokeStyle = "#aee6ff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(c.x, c.y, button.r - 3, -Math.PI / 2, -Math.PI / 2 + done * Math.PI * 2);
    ctx.stroke();
  }

  // The USE button shows what weapon you'll use (drawn a bit bigger).
  if (button.key === " " && player.weapon !== "none") {
    ctx.save();
    ctx.translate(c.x, c.y - 12);
    ctx.scale(1.9, 1.9);
    if (player.weapon === "ice") drawIcePickup(1, 2);   // world/pickups.js
    else drawChiliPickup(0, 0);                         // world/pickups.js
    ctx.restore();
  }

  // Label (bigger buttons get bigger letters)
  ctx.fillStyle = ready ? "#ffffff" : "rgba(255, 255, 255, 0.4)";
  ctx.font = "bold " + (button.r >= 80 ? 22 : button.r >= 60 ? 19 : button.r >= 45 ? 17 : 15) + "px sans-serif";
  ctx.textAlign = "center";
  let label = button.label;
  if (button.key === "m") label = muted ? "OFF" : "SND";
  if (button.key === "shift") label = animal().skillButton; // player/animals.js
  if (button.key === " " && player.weapon === "none") label = "BOP";
  if (button.key === " " && powerUsesWeaponButton()) label = { charge: "DASH", bubble: "SHOOT", sting: "ZAP" }[player.power]; // player/octopus.js
  const labelY = button.key === " " && player.weapon !== "none" ? c.y + 46 : c.y + 7;
  ctx.fillText(label, c.x, labelY);
}

// Shown when a phone is held upright.
function drawRotateHint() {
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, view.width, view.height);
  ctx.fillStyle = "#ffd700";
  ctx.font = "bold 44px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Please turn your phone sideways", view.width / 2, view.height / 2);
  ctx.fillStyle = "#cccccc";
  ctx.font = "28px sans-serif";
  ctx.fillText("This game is played in landscape", view.width / 2, view.height / 2 + 50);
}
