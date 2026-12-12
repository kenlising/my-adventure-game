// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  PISTOL SHRIMP (blue-violet, from stage 3): its giant claw glows, then
//  SNAPS to shoot a fast bubble. A buttered one shoots enemies instead.
//  (The bubbles themselves live in boss/bubbles.js.)
// =====================================================================

const PISTOL_RANGE = 7 * TILE;   // how far it can shoot (pixels)
// (How long the claw glows before the shot depends on how hard the stage
// is: core/difficulty.js.)
const PISTOL_COOLDOWN = 110;     // frames between shots
const PISTOL_SHOT_SPEED = 4.5;   // the bubble's speed (pixels per frame)

defineKind("pistol", {
  firstStage: 3,
  maxCount: 4,
  chases: false,             // it shoots from a distance instead (enemies/notice.js)
  colors: kindColors("#7f8cff", "#3b3f9e"),
  minimapColor: "#7f8cff",
  act: updatePistol,
  drawExtras: p => drawPistolClaw(p.shoot === "aim" ? 1 - p.shootTimer / p.shootWarning : 0),
});

// Aim (claw glowing), then shoot. "friendly" bubbles (from a buttered
// pistol shrimp) only hurt enemies. Returns true while aiming.
function updatePistol(p, target, friendly) {
  tick(p, "shootRest");

  if (p.shoot === "aim") {
    p.shootTimer -= 1;
    const dir = directionTo(p, target);
    faceToward(p, dir.x);
    if (p.shootTimer <= 0) {
      // SNAP! Fire a bubble at where the target is right now.
      const c = centerOf(p);
      const shots = kindOf(p).spread || 1; // a giant pistol shrimp fires 3, fanned out
      for (let i = 0; i < shots; i++) {
        const angle = Math.atan2(dir.y, dir.x) + (i - (shots - 1) / 2) * 0.3;
        bubbles.push({
          x: c.x - 5, y: c.y - 5, size: 10,
          dx: Math.cos(angle) * PISTOL_SHOT_SPEED, dy: Math.sin(angle) * PISTOL_SHOT_SPEED,
          life: 120, friendly: friendly,
        });
      }
      burst(c.x + p.facing * 12, c.y, "#ffffff", 5, 1.5);
      if (tileOnScreen(tileOf(p).col, tileOf(p).row)) beep("snap");
      p.shoot = "none";
      p.shootRest = PISTOL_COOLDOWN;
    }
    return true;
  }

  // Ready, and can see the target? Start aiming (the claw glows: your warning).
  if (p.shootRest === 0) {
    const dir = directionTo(p, target);
    if (dir.distance < PISTOL_RANGE && canSee(p, target) && !hiddenInKelp(target)) { // world/ground.js
      p.shoot = "aim";
      p.shootWarning = Math.round(difficulty("pistolWarning")); // core/difficulty.js
      p.shootTimer = p.shootWarning;
      return true;
    }
  }
  return false;
}

// The giant snapping claw in front of its head. "glow" goes from 0 to 1
// while it aims: brighter and brighter until it SNAPS. That's your warning!
function drawPistolClaw(glow) {
  if (glow > 0) {
    ctx.fillStyle = "rgba(255, 255, 255, " + (0.25 + glow * 0.5) + ")";
    drawEllipse(15, 1, 6 + glow * 4, 6 + glow * 4);
  }
  ctx.fillStyle = glow > 0.6 ? "#ffffff" : "#a8b2ff";
  ctx.strokeStyle = "#3b3f9e";
  ctx.lineWidth = 1;
  outlinedEllipse(14, 1, 6, 4, 0.2);     // big claw
  outlinedEllipse(19, -1, 3, 1.6, -0.4); // the snapping pincer
}
