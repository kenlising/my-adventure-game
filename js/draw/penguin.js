// =====================================================================
//  PENGUIN: drawing the player. It's drawn facing RIGHT, centered on
//  (0, 0), then moved, flipped (to face left), and tilted (to waddle, or
//  to lie on its belly when diving).
// =====================================================================

// Draw the player as a penguin.
// We draw it as if it faces RIGHT, centered on (0, 0). Then we:
//   - move (translate) the drawing to the player's position,
//   - flip it (scale -1) when facing left,
//   - tilt it a little side to side (rotate) to make it waddle,
//     OR tip it all the way over onto its belly when diving.
function drawPlayer() {
  const diving = player.diveTime > 0;

  // Blink after getting hurt: skip drawing on some frames.
  if (player.invincibleTime > 0 && !diving && frameCount % 8 < 4) return;

  const centerX = player.x + player.size / 2;
  const centerY = player.y + player.size / 2;

  ctx.save();                        // remember the normal drawing settings
  ctx.translate(centerX, centerY);   // (0, 0) is now the penguin's middle
  ctx.scale(player.facing, 1);       // flip horizontally when facing left

  if (diving) {
    // Tip over so the head points the way we're sliding.
    // Math.atan2 turns a direction (x, y) into an angle. Since the penguin's
    // head normally points UP, we add a quarter turn (Math.PI / 2).
    const angle = Math.atan2(player.aimY, player.aimX * player.facing) + Math.PI / 2;
    ctx.rotate(angle);

    // Speed streaks trailing behind the feet
    ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
    ctx.lineWidth = 2;
    for (const sx of [-6, 0, 6]) {
      const len = 8 + Math.random() * 8;
      ctx.beginPath();
      ctx.moveTo(sx, 14);
      ctx.lineTo(sx, 14 + len);
      ctx.stroke();
    }
  } else {
    // Waddle: a gentle back-and-forth tilt using a sine wave.
    // Math.sin goes smoothly between -1 and 1; 0.15 keeps the tilt small.
    const waddle = Math.sin(player.walkTime * 0.3) * 0.15;
    ctx.rotate(waddle);
  }

  // Buttery glow! It blinks during the last 2 seconds as a warning.
  if (player.butterTime > 0 && (player.butterTime > 120 || frameCount % 10 < 5)) {
    ctx.fillStyle = "rgba(247, 220, 111, 0.55)";
    drawEllipse(0, 1, 15, 16);
  }

  drawPenguinShape();

  // Spicy! Red cheek and little puffs of smoke from the beak.
  if (player.spicyTime > 0) {
    ctx.fillStyle = "rgba(231, 76, 60, 0.8)";
    drawEllipse(5, -2, 2.5, 1.5);
    const puff = (frameCount % 30) / 30; // goes 0 -> 1 over and over
    ctx.fillStyle = "rgba(200, 200, 200, " + (1 - puff) * 0.7 + ")";
    drawEllipse(13 + puff * 6, -6 - puff * 8, 2 + puff * 2, 2 + puff * 2);
  }

  ctx.restore();                     // put the drawing settings back to normal

  // Health bar above the penguin (drawn after restore so it doesn't flip or tilt).
  drawHealthBar(centerX, player.y - 6, 24, player.hp / player.maxHp);
}

// The penguin itself, facing right, centered on (0, 0).
// (Its own function so the title screen can draw a big one too.)
function drawPenguinShape() {
  // Feet (orange)
  ctx.fillStyle = "#f39c12";
  drawEllipse(-5, 11, 4, 2);
  drawEllipse(5, 11, 4, 2);

  // Body (black)
  ctx.fillStyle = "#1a1a1a";
  drawEllipse(0, 0, 10, 12);

  // Flipper (black, sticking out the back side)
  drawEllipse(-9, 2, 3, 6);

  // Belly and face (white)
  ctx.fillStyle = "#ffffff";
  drawEllipse(2, 3, 6, 8);   // belly
  drawEllipse(3, -5, 5, 4);  // face patch

  // Eye (black dot, on the side we're facing)
  ctx.fillStyle = "#000000";
  drawEllipse(4, -6, 1.5, 1.5);

  // Beak (orange triangle pointing forward)
  ctx.fillStyle = "#f39c12";
  ctx.beginPath();
  ctx.moveTo(7, -5);
  ctx.lineTo(13, -3);
  ctx.lineTo(7, -1);
  ctx.closePath();
  ctx.fill();
}
