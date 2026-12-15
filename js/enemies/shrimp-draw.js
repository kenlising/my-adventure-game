// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  DRAWING SHRIMP: bodies, and how frozen / buttered / cooked / scared
//  shrimp look. Each kind's colors and extra parts come from its own file
//  (see enemies/kinds.js).
// =====================================================================

function drawEnemies() {
  for (const shrimp of enemies) {
    if (kindOf(shrimp).drawSpecial && kindOf(shrimp).drawSpecial(shrimp)) continue; // (an eel in its hole: enemies/eel.js)
    if (shrimp.champion) drawChampionGlow(shrimp); // enemies/champions.js
    if (settings.contrast) { // core/settings.js: a bright ring (red = danger, gold = friend or food)
      const c = centerOf(shrimp);
      drawContrastRing(c.x, c.y, shrimp.size * 0.5 * (kindOf(shrimp).drawScale || 1) + 4, isBadShrimp(shrimp) ? "#ff2d2d" : "#ffe600");
    }
    ctx.save();
    ctx.translate(shrimp.x + shrimp.size / 2, shrimp.y + shrimp.size / 2);
    const scale = shrimpDrawScale(shrimp); // enemies/champions.js: mini bosses are drawn bigger, split shrimp smaller
    ctx.scale(scale, scale);
    if (shrimp.state === "cooked") {
      drawChiliShrimp();
      if (kindOf(shrimp).drawCooked) kindOf(shrimp).drawCooked(shrimp);
    } else {
      drawLiveShrimp(shrimp);
    }
    ctx.restore();
  }
}

// The shrimp's body, facing right, centered on (0, 0).
// It's a curled "C" shape made of overlapping ovals (the segments).
// eyeColor = the eye's color (a mantis shrimp's are green).
function drawShrimpBody(body, outline, swim, eyeColor = "#111111") {
  ctx.fillStyle = body;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1;

  // Tail fan, flapping back and forth while swimming
  ctx.save();
  ctx.translate(-5, 9);
  ctx.rotate(Math.sin(swim * 0.4) * 0.3);
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.lineTo(-6, 3);
  ctx.lineTo(-1, 2);
  ctx.lineTo(1, 6);
  ctx.lineTo(3, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Little legs under the body, paddling
  ctx.lineWidth = 1.5;
  for (const [lx, ly] of [[-4, 3], [0, 1], [4, 1]]) {
    const paddle = Math.sin(swim * 0.5 + lx) * 1.5;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + 1 + paddle, ly + 5);
    ctx.stroke();
  }

  // Body segments, from the tail up to the head
  ctx.lineWidth = 1;
  for (const [sx, sy, r] of [[-6, 6, 3.5], [-6, 1, 4], [-3, -3, 4.5], [2, -4, 5], [7, -2, 5.5]]) {
    outlinedEllipse(sx, sy, r, r);
  }

  // Long antennae, curving up and forward
  ctx.beginPath();
  ctx.moveTo(11, -4);
  ctx.quadraticCurveTo(16, -8, 17, -15);
  ctx.moveTo(10, -6);
  ctx.quadraticCurveTo(13, -12, 12, -17);
  ctx.stroke();

  // A shiny eye on a short stalk, like a real shrimp's (shared/shapes.js)
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(8, -5);
  ctx.lineTo(10, -7.5);
  ctx.stroke();
  shinyEye2D(10.5, -8, 1.7, eyeColor);
}

function drawLiveShrimp(shrimp) {
  const kind = kindOf(shrimp);
  let [body, outline] = kind.colors[shrimp.state];
  if (shrimp.hitFlash > 0 && shrimp.hitFlash % 4 < 2) body = "#ffffff"; // flash white when hit
  const swim = shrimp.state === "frozen" ? 0 : shrimp.walkTime;       // frozen shrimp don't swim

  ctx.save();
  // Winding up a charge: trembling with excitement
  if (shrimp.charge === "windup") ctx.translate((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3);
  ctx.scale(shrimp.facing, 1); // flip to face left when needed
  if (shrimp.charge === "charging") drawSpeedStreaks();

  const eyeColor = /mantis/i.test(shrimp.kind) && shrimp.state !== "buttered" ? "#2f6f4f" : "#111111"; // a mantis shrimp's green eyes
  if (kind.drawBody) kind.drawBody(shrimp, body, outline, swim);
  else drawShrimpBody(body, outline, swim, eyeColor);
  if (kind.drawExtras) kind.drawExtras(shrimp);
  if (shrimp.state === "buttered") {
    ctx.fillStyle = "rgba(255, 255, 255, 0.7)"; // shiny highlight
    drawEllipse(2, -6, 3, 1.5);
  }
  ctx.restore();

  if (shrimp.charge === "windup") drawWarningMark(0, -22, 18);
  if (shrimp.kind === "puffer" && shrimp.shoot === "aim") drawWarningMark(0, -26, 18); // enemies/puffer.js: about to shoot spikes!
  if (isNoticing(shrimp)) drawWarningMark(0, -22 - Math.sin(shrimp.noticeTime * 0.3) * 2, 18, "#ffd700"); // enemies/notice.js: spotted you!
  if (shrimp.charge === "dazed" || shrimp.stunTime > 0) drawDizzyStars(0, -16, 3, 10, 3, 3, 0.12);
  if (shrimp.state === "frozen") drawIceBlock(shrimp);
  if (shrimp.state === "normal" && player.butterTime > 0) {
    drawWarningMark(-shrimp.facing * 11, -8, 14, "#ffffff"); // scared!
  }

  // Health bar above the shrimp (gold for your buttered shrimp).
  drawHealthBar(0, -18, 20, shrimp.hp / shrimp.maxHp, shrimp.state === "buttered" ? "#f4d03f" : undefined);
}

// White streaks trailing behind something charging (drawn facing right).
function drawSpeedStreaks() {
  ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
  ctx.lineWidth = 2;
  for (const sy of [-6, 0, 6]) {
    ctx.beginPath();
    ctx.moveTo(-12, sy);
    ctx.lineTo(-22 - Math.random() * 8, sy);
    ctx.stroke();
  }
}

// An ice block around a frozen shrimp. It blinks in the last second before thawing.
function drawIceBlock(shrimp) {
  if (shrimp.frozenTime <= 60 && frameCount % 10 >= 5) return;
  ctx.fillStyle = "rgba(170, 220, 255, 0.55)";
  ctx.fillRect(-13, -13, 26, 26);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1;
  ctx.strokeRect(-12.5, -12.5, 25, 25);
}

// A cooked shrimp, served on a plate in chili sauce.
function drawChiliShrimp() {
  // Plate and chili sauce puddle
  ctx.fillStyle = "#ecf0f1";
  drawEllipse(0, 4, 14, 9);
  ctx.fillStyle = "#d5dbdb";
  drawEllipse(0, 4, 11, 6.5);
  ctx.fillStyle = "#d35400";
  drawEllipse(0, 4, 10, 5.5);

  // The shrimp itself, shrunk down to fit on the plate
  ctx.save();
  ctx.translate(0, 3);
  ctx.scale(0.65, 0.65);
  drawShrimpBody(...COOKED_COLORS, 0);
  ctx.restore();

  // Sauce drips and green onion bits on top
  ctx.fillStyle = "#e67e22";
  drawEllipse(-2, 2, 2, 1.2);
  ctx.fillStyle = "#58d68d";
  ctx.fillRect(-6, 6, 2, 2);
  ctx.fillRect(2, 0, 2, 2);
  ctx.fillRect(5, 6, 2, 2);

  // Steam rising (wavy lines that move with frameCount)
  ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
  ctx.lineWidth = 1.5;
  for (const sx of [-5, 0, 5]) {
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) {
      const y = -6 - i;
      const x = sx + Math.sin((frameCount + i * 6 + sx * 10) * 0.15) * 1.5;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}
