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
  const usingSkill = player.skillTime > 0;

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

// A shadow on the ground, for animals in the air (the seal's bounce,
// the puffin's flight). It shrinks the higher up we are.
function drawAirShadow(height) {
  const shrink = 1 - height / 60;
  ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
  drawEllipse(0, 12, 12 * shrink, 4 * shrink);
}
