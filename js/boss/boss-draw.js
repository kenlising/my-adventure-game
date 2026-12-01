// =====================================================================
//  DRAWING THE BOSS: the Prawn King, his warnings (slam circle, "!",
//  glow), his crown, and his health bar at the top of the screen.
// =====================================================================

function drawBoss() {
  const c = centerOf(boss);

  // Slam shockwave: a white ring spreading out
  if (boss.slamRing > 0) {
    const spread = 1 - boss.slamRing / 20;
    ctx.strokeStyle = "rgba(255, 255, 255, " + (1 - spread) + ")";
    ctx.lineWidth = 4;
    strokeCircle(c.x, c.y, BOSS_SLAM_RADIUS * (0.4 + spread * 0.8));
  }

  if (!boss.alive) return;

  // Slam warning: the danger zone fills up red
  if (boss.state === "windup" && boss.attack === "slam") {
    const fill = 1 - boss.timer / BOSS_SLAM_WINDUP;
    ctx.fillStyle = "rgba(255, 50, 50, " + (0.1 + fill * 0.25) + ")";
    drawEllipse(c.x, c.y, BOSS_SLAM_RADIUS, BOSS_SLAM_RADIUS);
    ctx.strokeStyle = "rgba(255, 80, 80, 0.8)";
    ctx.lineWidth = 2;
    strokeCircle(c.x, c.y, BOSS_SLAM_RADIUS);
  }

  ctx.save();
  ctx.translate(c.x, c.y);
  if (boss.state === "windup" && boss.attack === "charge") {
    ctx.translate((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5); // trembling
  }
  let scale = 2.6;
  if (boss.state === "windup" && boss.attack === "spray") scale *= 1 + (1 - boss.timer / BOSS_SPRAY_WINDUP) * 0.15; // puffing up
  ctx.scale(boss.facing * scale, scale);

  // Summon warning: a golden glow
  if (boss.state === "windup" && boss.attack === "summon") {
    ctx.fillStyle = "rgba(255, 215, 0, " + (0.25 + Math.sin(frameCount * 0.4) * 0.15) + ")";
    drawEllipse(0, 0, 20, 20);
  }

  // Body: royal red-orange, or deep red when angry, white when hit
  let body = boss.angry ? "#d63031" : "#e8603c";
  if (boss.hitFlash > 0 && boss.hitFlash % 4 < 2) body = "#ffffff";
  drawShrimpBody(body, "#7b241c", boss.state === "dazed" ? 0 : boss.walkTime);
  drawCrown();
  ctx.restore();

  if (boss.state === "windup" && boss.attack === "charge") drawWarningMark(c.x, c.y - 48, 32);
  if (boss.state === "dazed") drawDizzyStars(c.x, c.y - 44, 5, 28, 6, 5, 0.1);
}

// A golden crown with red jewels, on the shrimp's head (drawn facing right,
// in the shrimp's own small coordinates; drawBoss scales it up).
function drawCrown() {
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
}

// The boss's name and health bar at the top of the screen.
function drawBossBar() {
  if (!boss.alive) return;
  const w = 320;
  const x = (view.width - w) / 2;
  const y = 62;
  ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
  ctx.fillRect(x - 10, y - 24, w + 20, 44);
  ctx.fillStyle = boss.angry ? "#ff5555" : "#ffd700";
  ctx.font = "bold 16px sans-serif";
  ctx.textAlign = "center";
  const title = "PRAWN KING" + (boss.level > 1 ? " " + toRoman(boss.level) : "") + (boss.angry ? "  (ANGRY!)" : "");
  ctx.fillText(title, view.width / 2, y - 6);
  ctx.fillStyle = "#300";
  ctx.fillRect(x, y, w, 10);
  ctx.fillStyle = boss.angry ? "#ff3b3b" : "#e8603c";
  ctx.fillRect(x, y, w * Math.max(0, boss.hp / boss.maxHp), 10);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 9);
}

// 2 -> "II", 3 -> "III" (kings have Roman numerals!)
function toRoman(n) {
  const parts = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let out = "";
  for (const [value, letters] of parts) {
    while (n >= value) { out += letters; n -= value; }
  }
  return out;
}
