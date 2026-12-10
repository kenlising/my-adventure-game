// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  ORCA DRAWING: the orca and its waves (how it works: player/orca.js)
// =====================================================================

// The orca, facing right, centered on (0, 0): a chubby black-and-white
// cartoon orca with a tall fin, a bead eye, a rosy cheek and a smile.
function drawOrcaShape() {
  const black = "#22263a";
  const swish = Math.sin(frameCount * 0.15 + player.walkTime * 0.3) * 0.25;
  ctx.fillStyle = black;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.save();                                    // tail
  ctx.translate(-13, 0);
  ctx.rotate(swish);
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.quadraticCurveTo(-5, -7, -8, -6);
  ctx.lineTo(-4.5, 0);
  ctx.lineTo(-8, 6);
  ctx.quadraticCurveTo(-5, 7, 2, 0);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();                               // rounded fin on the back
  ctx.moveTo(-5, -6);
  ctx.quadraticCurveTo(-3, -16, 0, -16);
  ctx.quadraticCurveTo(1, -10, 4, -6.5);
  ctx.fill();
  ctx.stroke();
  inkEllipse(0, 0, 15, 8.5, black);              // chubby body
  ctx.fillStyle = "#ffffff";
  drawEllipse(2, 4, 10.5, 3.4);                  // white tummy
  drawEllipse(6.5, -3.6, 3.4, 1.8, -0.2);        // eye patch
  inkEllipse(2, 6.5, 4.5, 2, black, 0.5);        // flipper
  cuteEye2D(10.8, -1.4, 1.4);
  blush2D(11, 2, 1.5);
  smile2D(13.4, 2, 1.2);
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
