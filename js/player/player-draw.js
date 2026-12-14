// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  PLAYER DRAWING: draws you, whichever animal you are.
//  Each animal draws ITSELF facing right, centered on (0, 0) (see
//  penguin-draw.js, seal-draw.js, puffin-draw.js). This file moves that
//  drawing to the right place, flips it to face left, makes it waddle,
//  and adds the extras every animal gets: blinking after being hurt,
//  the buttery glow, spicy smoke, and the health bar.
// =====================================================================

function drawPlayer() {
  const a = animal(); // player/animals.js
  if (player.shield > 0) { // a bubble shield around you (world/pickups.js)
    const c = centerOf(player);
    const wobble = Math.sin(frameCount * 0.12) * 1.2;
    ctx.fillStyle = "rgba(155, 231, 255, 0.18)";
    drawEllipse(c.x, c.y, 19 + wobble, 19 - wobble);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
    ctx.lineWidth = 1.5;
    strokeCircle(c.x, c.y, 19);
    ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
    drawEllipse(c.x - 9, c.y - 11, 3.5, 2, -0.7); // shine
  }
  const usingSkill = player.skillTime > 0;
  if (player.aiming) drawAimArrow(a.aimReach);
  else if (player.throwAiming) drawAimArrow(ICE_AIM_REACH);

  // Blink after getting hurt: skip drawing on some frames.
  if (player.invincibleTime > 0 && !usingSkill && frameCount % 8 < 4) return;

  const centerX = player.x + player.size / 2;
  const centerY = player.y + player.size / 2;

  ctx.save();                        // remember the normal drawing settings
  ctx.translate(centerX, centerY);   // (0, 0) is now our middle
  ctx.scale(player.facing, 1);       // flip horizontally when facing left

  if (usingSkill && a.skillPose) {
    a.skillPose();                   // tip over (dive), hop up (bounce), fly (flutter)
  } else {
    // Waddle: a gentle back-and-forth tilt using a sine wave.
    // Math.sin goes smoothly between -1 and 1; "waddle" keeps the tilt small.
    ctx.rotate(Math.sin(player.walkTime * 0.3) * a.waddle);
  }

  // Buttery glow! It blinks during the last 2 seconds as a warning.
  if (player.butterTime > 0 && (player.butterTime > 120 || frameCount % 10 < 5)) {
    ctx.fillStyle = "rgba(247, 220, 111, 0.55)";
    drawEllipse(0, 1, 16, 16);
  }

  a.drawShape(usingSkill);

  // Spicy! Little puffs of smoke from the mouth.
  if (player.spicyTime > 0) {
    const [mx, my] = a.mouth;
    const puff = (frameCount % 30) / 30; // goes 0 -> 1 over and over
    ctx.fillStyle = "rgba(200, 200, 200, " + (1 - puff) * 0.7 + ")";
    drawEllipse(mx + puff * 6, my - puff * 8, 2 + puff * 2, 2 + puff * 2);
  }

  ctx.restore();                     // put the drawing settings back to normal

  // Health bar above us (drawn after restore so it doesn't flip or tilt).
  drawHealthBar(centerX, player.y - 6, 24, player.hp / player.maxHp);
}

const ICE_AIM_REACH = 140; // the arrow while flicking an ice cube (phones)

// Aiming a skill (or an ice cube): a dashed arrow from you, the way it
// will go. (player/player.js: updateAiming; input/touch.js: flicking)
function drawAimArrow(reach) {
  const c = centerOf(player);
  const len = Math.hypot(player.aimX, player.aimY) || 1;
  const dx = player.aimX / len;
  const dy = player.aimY / len;
  const endX = c.x + dx * reach;
  const endY = c.y + dy * reach;
  const glow = 0.6 + Math.sin(frameCount * 0.25) * 0.3;

  ctx.strokeStyle = "rgba(174, 230, 255, " + glow + ")";
  ctx.lineWidth = 4;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(c.x + dx * 16, c.y + dy * 16);
  ctx.lineTo(endX, endY);
  ctx.stroke();
  ctx.setLineDash([]);

  // The arrowhead
  ctx.fillStyle = "rgba(174, 230, 255, " + glow + ")";
  ctx.beginPath();
  ctx.moveTo(endX + dx * 12, endY + dy * 12);
  ctx.lineTo(endX - dy * 9, endY + dx * 9);
  ctx.lineTo(endX + dy * 9, endY - dx * 9);
  ctx.closePath();
  ctx.fill();
}

// A shadow on the ground, for animals in the air (the seal's bounce,
// the puffin's flight). It shrinks the higher up we are.
function drawAirShadow(height) {
  const shrink = 1 - height / 60;
  ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
  drawEllipse(0, 12, 12 * shrink, 4 * shrink);
}
