// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  ORCA DRAWING: the orca and its waves (how it works: player/orca.js)
// =====================================================================

// The orca, facing right, centered on (0, 0): black and white, with a
// tall fin on its back.
function drawOrcaShape() {
  const swish = Math.sin(frameCount * 0.15 + player.walkTime * 0.3) * 0.25;
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 1;
  // Tail
  ctx.fillStyle = "#1c1c24";
  ctx.save();
  ctx.translate(-14, 0);
  ctx.rotate(swish);
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.lineTo(-7, -6);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-7, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Fin on the back
  ctx.beginPath();
  ctx.moveTo(-4, -7);
  ctx.lineTo(-1, -17);
  ctx.lineTo(4, -7);
  ctx.closePath();
  ctx.fill();
  // Body, and the white belly
  outlinedEllipse(0, 0, 16, 8.5);
  ctx.fillStyle = "#ffffff";
  drawEllipse(2, 4, 11, 3.5);
  // Flipper
  ctx.fillStyle = "#1c1c24";
  drawEllipse(2, 6, 5, 2, 0.5);
  // The white patch behind the eye, and the eye
  ctx.fillStyle = "#ffffff";
  drawEllipse(7, -3, 3.5, 1.8, -0.2);
  ctx.fillStyle = "#000000";
  drawEllipse(10.5, -1.5, 1, 1);
}

// Slapping its tail: a quick tilt.
function drawTailSlapPose() {
  const t = player.skillTime / TAIL_SLAP_TIME; // 1 -> 0
  ctx.rotate(Math.sin(t * Math.PI) * -0.35);
}

// The waves: a curved wall of water, fading as it runs out.
function drawWaves() {
  for (const w of waves) {
    ctx.save();
    ctx.translate(w.x, w.y);
    ctx.rotate(Math.atan2(w.dy, w.dx));
    ctx.globalAlpha = Math.min(1, w.life / 12);
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(90, 170, 230, 0.8)";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(-WAVE_RADIUS, 0, WAVE_RADIUS, -0.9, 0.9);
    ctx.stroke();
    ctx.strokeStyle = "#ffffff"; // foam on top
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-WAVE_RADIUS + 5, 0, WAVE_RADIUS, -0.8, 0.8);
    ctx.stroke();
    ctx.restore();
  }
}
