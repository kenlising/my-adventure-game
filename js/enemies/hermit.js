// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  HERMIT CRAB (from stage 4): hides in a shell. Ice bounces off it, and
//  the shell halves damage from shrimp attacks. Use fire!
//  A buttered hermit crab keeps its tough shell.
// =====================================================================

const SHELL_COLORS = ["#e0b07a", "#a0703a"];         // shell, spiral line
const GOLD_SHELL_COLORS = ["#f7dc6f", "#b7950b"];    // when buttered

defineKind("hermit", {
  firstStage: 4,
  maxCount: 4,
  hp: 4,
  armor: 0.5,
  iceProof: true,
  iceBounceMessage: "Ice bounces off the hermit crab's shell! Try fire breath.",
  colors: kindColors("#d35f4a", "#7b2d1f"),
  minimapColor: "#e0b07a",
  drawBody: (crab, body, outline, walk) => drawHermitCrab(body, outline, walk, crab.state === "buttered"),
  drawCooked: () => {
    // Its empty shell, served on the plate
    ctx.save();
    ctx.translate(6, 0);
    ctx.scale(0.45, 0.45);
    drawHermitShell(...SHELL_COLORS);
    ctx.restore();
  },
});

// A little crab peeking out of a big spiral shell (facing right, centered on (0, 0)).
function drawHermitCrab(body, outline, walk, buttered) {
  // Legs sticking out the front of the shell
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
  for (const ly of [2, 6]) {
    const step = Math.sin(walk * 0.5 + ly) * 1.5;
    ctx.beginPath();
    ctx.moveTo(5, ly);
    ctx.lineTo(11 + step, ly + 4);
    ctx.stroke();
  }
  ctx.fillStyle = body;
  ctx.lineWidth = 1;
  outlinedEllipse(9, 0, 4, 4.5);        // head and body
  outlinedEllipse(13, 3, 3.5, 2.5, 0.4); // claw
  // Eyes on little stalks
  ctx.beginPath();
  ctx.moveTo(9, -4); ctx.lineTo(9, -8);
  ctx.moveTo(11, -3); ctx.lineTo(12, -7);
  ctx.stroke();
  ctx.fillStyle = "#000000";
  drawEllipse(9, -8.5, 1.3, 1.3);
  drawEllipse(12, -7.5, 1.3, 1.3);

  drawHermitShell(...(buttered ? GOLD_SHELL_COLORS : SHELL_COLORS));
}

// A spiral shell, centered a little behind (0, 0).
function drawHermitShell(shellColor, lineColor) {
  ctx.fillStyle = shellColor;
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 1.2;
  outlinedEllipse(-3, 0, 10, 9, -0.2);
  // The spiral: a curve that winds inward
  ctx.beginPath();
  for (let i = 0; i <= 30; i++) {
    const angle = i * 0.4;
    const r = 8 - i * 0.25;
    const x = -3 + Math.cos(angle) * r;
    const y = Math.sin(angle) * r * 0.9;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
  drawEllipse(-6, -4, 3, 1.5, -0.4); // shine
}
