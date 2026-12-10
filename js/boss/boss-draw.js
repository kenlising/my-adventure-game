// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  DRAWING THE BOSSES: the Prawn King, the Jellyfish Queen and the
//  Lobster Emperor, their attack warnings (circles, "!", glows,
//  tentacles, targets), and the health bar at the top of the screen.
//  (How they work: boss/boss.js.)
// =====================================================================

function drawBoss() {
  const c = centerOf(boss);
  drawBossShockwaves(c);
  if (!boss.alive) return;
  drawBossWarnings(c);

  ctx.save();
  ctx.translate(c.x, c.y);
  if (boss.state === "windup" && boss.attack === "charge") {
    ctx.translate((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5); // trembling
  }
  let scale = 2.6;
  if (boss.state === "windup" && boss.attack === "spray") scale *= 1 + (1 - boss.timer / boss.windup) * 0.15; // puffing up
  ctx.scale(boss.facing * scale, scale);

  // Glowing: about to summon (gold), or the Queen about to zap (pink)
  if (boss.state === "windup" && (boss.attack === "summon" || boss.attack === "babies" || boss.attack === "zap")) {
    ctx.fillStyle = boss.attack === "zap" ? "rgba(247, 143, 224, " + (0.3 + Math.sin(frameCount * 0.5) * 0.15) + ")"
                                          : "rgba(255, 215, 0, " + (0.25 + Math.sin(frameCount * 0.4) * 0.15) + ")";
    drawEllipse(0, 0, 20, 20);
  }

  const flash = boss.hitFlash > 0 && boss.hitFlash % 4 < 2;
  const walk = boss.state === "dazed" ? 0 : boss.walkTime;
  if (boss.type === "jelly") drawJellyQueen(flash, walk);
  else if (boss.type === "lobster") drawLobsterEmperor(flash, walk);
  else {
    drawShrimpBody(flash ? "#ffffff" : boss.angry ? "#d63031" : "#e8603c", "#7b241c", walk); // enemies/shrimp-draw.js
    drawCrown();
  }
  ctx.restore();

  if (boss.state === "windup" && boss.attack === "charge") drawWarningMark(c.x, c.y - 48, 32);
  if (boss.state === "dazed") drawDizzyStars(c.x, c.y - 44, 5, 28, 6, 5, 0.1);
}

// The shockwave rings after a slam or zap, and after a claw crush.
function drawBossShockwaves(c) {
  if (boss.slamRing > 0) {
    const spread = 1 - boss.slamRing / 20;
    const radius = boss.type === "jelly" ? ZAP_RADIUS : BOSS_SLAM_RADIUS;
    ctx.strokeStyle = (boss.type === "jelly" ? "rgba(247, 143, 224, " : "rgba(255, 255, 255, ") + (1 - spread) + ")";
    ctx.lineWidth = 4;
    strokeCircle(c.x, c.y, radius * (0.4 + spread * 0.8));
  }
  if (boss.crushRing > 0) {
    const spread = 1 - boss.crushRing / 20;
    ctx.strokeStyle = "rgba(255, 255, 255, " + (1 - spread) + ")";
    ctx.lineWidth = 4;
    strokeCircle(boss.crushX, boss.crushY, CRUSH_RADIUS * (0.6 + spread * 0.6));
  }
}

// The warnings before an attack lands: your cue to move!
function drawBossWarnings(c) {
  const winding = boss.state === "windup";
  const fill = winding ? 1 - boss.timer / boss.windup : 0;

  // Slam / zap: the danger zone around the boss fills up
  if (winding && (boss.attack === "slam" || boss.attack === "zap")) {
    const radius = boss.attack === "zap" ? ZAP_RADIUS : BOSS_SLAM_RADIUS;
    const color = boss.attack === "zap" ? "247, 143, 224" : "255, 50, 50";
    ctx.fillStyle = "rgba(" + color + ", " + (0.1 + fill * 0.25) + ")";
    drawEllipse(c.x, c.y, radius, radius);
    ctx.strokeStyle = "rgba(" + color + ", 0.8)";
    ctx.lineWidth = 2;
    strokeCircle(c.x, c.y, radius);
  }

  // Crush: a red target where you were standing
  if (winding && boss.attack === "crush") {
    ctx.fillStyle = "rgba(255, 40, 40, " + (0.15 + fill * 0.35) + ")";
    drawEllipse(boss.crushX, boss.crushY, CRUSH_RADIUS, CRUSH_RADIUS);
    ctx.strokeStyle = "rgba(255, 80, 80, 0.9)";
    ctx.lineWidth = 3;
    strokeCircle(boss.crushX, boss.crushY, CRUSH_RADIUS);
    ctx.beginPath();
    ctx.moveTo(boss.crushX - 14, boss.crushY); ctx.lineTo(boss.crushX + 14, boss.crushY);
    ctx.moveTo(boss.crushX, boss.crushY - 14); ctx.lineTo(boss.crushX, boss.crushY + 14);
    ctx.stroke();
  }

  // Sweep: faint tentacles first (the warning), then stinging ones
  const sweeping = boss.state === "sweeping";
  if ((winding && boss.attack === "sweep") || sweeping) {
    ctx.lineCap = "round";
    for (const line of sweepLines()) {
      ctx.strokeStyle = sweeping ? "rgba(247, 143, 224, 0.9)" : "rgba(247, 143, 224, " + (0.15 + fill * 0.3) + ")";
      ctx.lineWidth = sweeping ? 10 : 6;
      ctx.beginPath();
      ctx.moveTo(line.x1, line.y1);
      ctx.lineTo(line.x2, line.y2);
      ctx.stroke();
      if (sweeping) { // little stingers along it
        ctx.fillStyle = "#ffffff";
        for (let t = 0.25; t <= 1; t += 0.25) {
          drawEllipse(line.x1 + (line.x2 - line.x1) * t, line.y1 + (line.y2 - line.y1) * t, 3, 3);
        }
      }
    }
    ctx.lineCap = "butt";
  }
}

// A golden crown with red jewels (in the boss's own small coordinates,
// facing right; drawBoss scales it up). x, y = where it sits.
function drawCrown(x = 0, y = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#ffd700";
  ctx.strokeStyle = "#b7950b";
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(3, -8);
  ctx.lineTo(3, -14);
  ctx.lineTo(5.5, -11);
  ctx.lineTo(8, -15);
  ctx.lineTo(10.5, -11);
  ctx.lineTo(13, -14);
  ctx.lineTo(13, -8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#e74c3c";
  drawEllipse(8, -10, 1.2, 1.2);
  drawEllipse(5, -9.5, 0.8, 0.8);
  drawEllipse(11, -9.5, 0.8, 0.8);
  ctx.restore();
}

// The Jellyfish Queen: a see-through pink bell with a frilly edge, wavy
// tentacles hanging below, and a crown.
function drawJellyQueen(flash, walk) {
  // Tentacles
  ctx.strokeStyle = "rgba(247, 143, 224, 0.75)";
  ctx.lineWidth = 1.2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 3, 2);
    for (let t = 1; t <= 4; t++) {
      ctx.lineTo(i * 3 + Math.sin(walk * 0.15 + t + i) * 2, 2 + t * 4);
    }
    ctx.stroke();
  }
  // The bell
  ctx.fillStyle = flash ? "#ffffff" : boss.angry ? "rgba(255, 90, 170, 0.85)" : "rgba(247, 143, 224, 0.8)";
  ctx.beginPath();
  ctx.arc(0, 0, 11, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  // Frilly edge
  ctx.fillStyle = "rgba(255, 200, 240, 0.9)";
  for (let i = -4; i <= 4; i++) drawEllipse(i * 2.4, 0.5, 1.4, 1.4);
  // Shine and eyes
  ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
  drawEllipse(-4, -6, 3, 2);
  // (No eyes: real jellyfish don't have eyes you can see.)
  drawCrown(-8, -2);
}

// The Lobster Emperor: a big red lobster with huge claws held out in
// front, long feelers, a fanned tail, and a crown.
function drawLobsterEmperor(flash, walk) {
  const body = flash ? "#ffffff" : boss.angry ? "#a93226" : "#c0392b";
  const shell = "#641e16";
  const wave = Math.sin(walk * 0.2) * 0.15;
  ctx.strokeStyle = shell;
  ctx.lineWidth = 0.8;

  // Tail fan and tail
  ctx.fillStyle = body;
  outlinedEllipse(-13, 1, 3, 4.5);
  outlinedEllipse(-9, 1, 3.5, 3.5);
  // Body shell, in segments
  outlinedEllipse(-3, 0, 7, 5);
  outlinedEllipse(4, -1, 6, 5.5);
  // Legs
  ctx.beginPath();
  for (const lx of [-4, -1, 2]) {
    ctx.moveTo(lx, 4); ctx.lineTo(lx - 2, 8 + Math.sin(walk * 0.3 + lx) * 1);
  }
  ctx.stroke();
  // Big claws, held out in front (snapping a little)
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(9, side * 4);
    ctx.rotate(side * (0.3 + wave));
    ctx.fillStyle = body;
    outlinedEllipse(4, 0, 4, 2);        // arm
    outlinedEllipse(10, 0, 5, 3.5);     // pincer
    ctx.fillStyle = shell;
    ctx.fillRect(12, -0.4, 4, 0.8);     // the gap between the pincers
    ctx.restore();
  }
  // Eyes on stalks, and long feelers
  shinyEye2D(8, -6, 1.4); // shared/shapes.js
  ctx.strokeStyle = "#641e16";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(9, -5); ctx.quadraticCurveTo(18, -14, 26, -8 + wave * 10);
  ctx.moveTo(9, -4); ctx.quadraticCurveTo(16, -10, 24, -2 + wave * 10);
  ctx.stroke();
  drawCrown(-4, -3);
}

// The boss's (or mini boss's) name and health bar at the top of the screen.
function drawBossBar() {
  let name, fraction, angry;
  if (boss.alive) {
    name = bossType().name + (boss.angry ? "  (ANGRY!)" : "");
    fraction = boss.hp / boss.maxHp;
    angry = boss.angry;
  } else {
    const giant = liveMiniBoss(); // enemies/giants.js
    if (!giant || directionTo(player, giant).distance > 10 * TILE) return; // only when it's nearby
    name = kindOf(giant).label;
    fraction = giant.hp / giant.maxHp;
  }
  const w = 320;
  const x = (view.width - w) / 2;
  const y = 62;
  ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
  ctx.fillRect(x - 10, y - 24, w + 20, 44);
  ctx.fillStyle = angry ? "#ff5555" : "#ffd700";
  ctx.font = "bold 16px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(name, view.width / 2, y - 6);
  ctx.fillStyle = "#300";
  ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = angry ? "#ff3b3b" : "#e8603c";
  ctx.fillRect(x, y, w * clamp(fraction, 0, 1), 10);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 9);
}
