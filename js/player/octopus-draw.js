// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  OCTOPUS DRAWING: the octopus, its gobbling tentacle, and what its
//  copied power looks like. (How it works: player/octopus.js.)
// =====================================================================

// The octopus itself, facing right, centered on (0, 0): a round purple
// head with big eyes, and wavy legs underneath.
function drawOctopusShape() {
  const wave = frameCount * 0.15 + player.walkTime * 0.2;
  // Legs
  ctx.strokeStyle = "#8e44ad";
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    const x = -8 + i * 3.2;
    ctx.beginPath();
    ctx.moveTo(x, 4);
    ctx.quadraticCurveTo(x + Math.sin(wave + i) * 3, 9, x + Math.sin(wave + i + 1) * 4, 13);
    ctx.stroke();
  }
  ctx.lineCap = "butt";
  // Head
  ctx.fillStyle = "#a569bd";
  ctx.strokeStyle = "#6c3483";
  ctx.lineWidth = 1.2;
  outlinedEllipse(0, -2, 10, 9);
  // Spots
  ctx.fillStyle = "#d2b4de";
  drawEllipse(-5, -6, 1.6, 1.6);
  drawEllipse(-2, -9, 1.2, 1.2);
  // Big eyes, looking forward
  ctx.fillStyle = "#ffffff";
  drawEllipse(3, -2, 3, 3);
  drawEllipse(8, -2, 2.4, 2.8);
  ctx.fillStyle = "#000000";
  drawEllipse(4, -2, 1.4, 1.6);
  drawEllipse(8.6, -2, 1.2, 1.5);
  drawPowerLook();
}

// What the copied power looks like on the octopus.
function drawPowerLook() {
  if (player.animal !== "octopus" || !player.power) return;
  const blink = player.powerTime < 120 && frameCount % 10 < 5; // about to wear off
  if (blink) return;
  if (player.power === "shell") {
    ctx.save();
    ctx.translate(-8, -6);
    ctx.scale(0.8, 0.8);
    drawHermitShell(SHELL_COLORS[0], SHELL_COLORS[1]); // enemies/hermit.js
    ctx.restore();
  } else if (player.power === "spiky") {
    ctx.strokeStyle = "#2c0b3f";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.moveTo(Math.cos(a) * 9, -2 + Math.sin(a) * 8);
      ctx.lineTo(Math.cos(a) * 14, -2 + Math.sin(a) * 13);
    }
    ctx.stroke();
  } else if (player.power === "charge") {
    ctx.fillStyle = "#e84393";
    drawEllipse(11, 3, 4, 2.5, 0.5); // a mantis punching claw
  } else if (player.power === "bubble") {
    ctx.fillStyle = "rgba(170, 220, 255, 0.7)";
    drawEllipse(13, -6, 3, 3);
  } else if (player.power === "sting") {
    ctx.strokeStyle = "#ff5fd2"; // glowing pink stinging tentacles
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (const x of [-7, 0, 7]) { ctx.moveTo(x, 6); ctx.quadraticCurveTo(x + 4, 13, x, 18); }
    ctx.stroke();
    ctx.lineCap = "butt";
    ctx.fillStyle = "#ff5fd2";
    drawEllipse(0, -13, 3, 3); // a pink glow on top
  } else if (player.power === "speed") {
    ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const y of [-5, 0, 5]) { ctx.moveTo(-14, y); ctx.lineTo(-20, y); }
    ctx.stroke();
  }
}

// Mid-gobble: the tentacle shoots out to the target and back.
// (Drawn in the player's own coordinates: player/player-draw.js.)
function drawGobblePose() {
  const g = player.gobble;
  if (!g) return;
  const c = centerOf(player);
  const half = GOBBLE_TIME / 2;
  const reach = player.skillTime > half ? (GOBBLE_TIME - player.skillTime) / half : player.skillTime / half; // out, then back
  // The drawing is flipped when facing left, so flip the target too.
  const tx = (g.x - c.x) * player.facing * reach;
  const ty = (g.y - c.y) * reach;
  ctx.strokeStyle = "#8e44ad";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(4, 2);
  ctx.quadraticCurveTo(tx / 2 + ty * 0.15, ty / 2 - tx * 0.15, tx, ty);
  ctx.stroke();
  ctx.lineCap = "butt";
  ctx.fillStyle = "#d2b4de";
  drawEllipse(tx, ty, 3.5, 3.5); // the sucker at the tip
}
