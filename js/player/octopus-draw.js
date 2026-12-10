// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  OCTOPUS DRAWING: the octopus, its gobbling tentacle, and what its
//  copied power looks like. (How it works: player/octopus.js.)
// =====================================================================

// The octopus itself, facing right, centered on (0, 0): a real octopus
// shape (not a jellyfish!): a long soft body sac leaning back, a round
// head with a big golden eye on its side, and long curling arms with
// pale suckers.
function drawOctopusShape() {
  const purple = "#b26bd8", light = "#e3c1f5";
  const wave = frameCount * 0.12 + player.walkTime * 0.2;
  // Long arms curling out in front and behind (an outline, then the arm).
  const arms = [[-2, -16, 6], [0, -9, 11], [3, 6, 12], [5, 15, 6]]; // [start x, reach x, drop]
  ctx.lineCap = "round";
  for (const [color, width] of [[INK, 5.4], [purple, 3.6]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    arms.forEach(([x, reach, drop], i) => {
      const sway = Math.sin(wave + i) * 1.5;
      const ex = x + reach, ey = 6 + drop * 0.4 + sway;
      ctx.beginPath();
      ctx.moveTo(x, 4);
      ctx.quadraticCurveTo(x + reach * 0.5, 4 + drop + sway, ex, ey);                     // out along the ground...
      ctx.quadraticCurveTo(ex + Math.sign(reach) * 3, ey - 2, ex + Math.sign(reach) * 1.5, ey - 4.5); // ...curling up at the tip
      ctx.stroke();
    });
  }
  ctx.lineCap = "butt";
  ctx.fillStyle = light;                         // pale suckers under the arms
  arms.forEach(([x, reach, drop], i) => {
    const sway = Math.sin(wave + i) * 1.5;
    for (const t of [0.35, 0.6]) drawEllipse(x + reach * t, 4 + (drop + sway) * (t * 1.3) + 1.6, 0.9, 0.7);
  });
  inkEllipse(-5.5, -8, 6.5, 9, purple, -0.6);    // the mantle (body sac), leaning back
  ctx.fillStyle = light;
  drawEllipse(-8, -11, 1.4, 1.1);                // spots
  drawEllipse(-5, -14, 1, 0.8);
  inkEllipse(3, -1, 7, 6, purple);               // the head
  inkEllipse(5, -4, 3.4, 3.2, purple);           // the eye bump on its side
  octopusEye2D(5.6, -4, 2.2);                    // a golden eye with a bar-shaped pupil
  blush2D(7.2, 1, 1.7);
  inkEllipse(-2.5, 2.2, 1.6, 1, purple, 0.6);    // the siphon (its breathing tube)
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
