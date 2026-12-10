// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  PUFFIN DRAWING: the puffin, and its flying pose.
//  (Where and which way it's drawn: player/player-draw.js.)
// =====================================================================

// The puffin itself, facing right, centered on (0, 0): a round cartoon
// puffin with a white face, a big colorful beak, a ringed eye and
// rosy cheeks. flying = true spreads its wings and flaps them.
function drawPuffinShape(flying = false) {
  const black = "#2b2b33", orange = "#ff8a3d";
  if (!flying) {                                 // feet (tucked up when flying)
    inkEllipse(-4, 11, 3.3, 2, orange);
    inkEllipse(4, 11, 3.3, 2, orange);
  }
  inkEllipse(0, 3, 9, 9.5, black);               // round body
  ctx.fillStyle = "#ffffff";
  drawEllipse(2.5, 5, 5.8, 6.6);                 // tummy
  if (flying) {                                  // wing: spread and flapping...
    const flap = Math.sin(frameCount * 0.6) * 0.9;
    ctx.save();
    ctx.translate(-2, 0);
    ctx.rotate(-0.4 + flap);
    inkEllipse(-9, 0, 10, 3.5, black);
    ctx.restore();
  } else {
    inkEllipse(-6.5, 3, 3, 6.5, black);          // ...or folded at the side
  }
  inkEllipse(2.5, -7, 7.5, 7, black);            // big round head
  ctx.fillStyle = "#fbfbfb";
  drawEllipse(4.6, -6, 5, 5);                    // white face
  // Big rounded beak: red-orange, with a yellow band near the face
  ctx.fillStyle = "#ff5a36";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(8.5, -9.5);
  ctx.quadraticCurveTo(16, -6, 8.5, -1.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffd23f";
  ctx.fillRect(8.4, -8.6, 1.8, 6.2);
  cuteEye2D(6.2, -7.6, 1.6, "#ff7043"); // a dark eye with a red-orange ring
  blush2D(6.2, -3.6, 1.6);
}

// Flying: a shadow on the ground, and the puffin bobbing up above it.
function drawFlutterPose() {
  const height = FLUTTER_HEIGHT + Math.sin(frameCount * 0.3) * 2; // player/puffin.js
  drawAirShadow(height); // player/player-draw.js
  ctx.translate(0, -height);
}
