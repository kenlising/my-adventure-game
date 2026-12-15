// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  HUD ("heads-up display"): the info panel in the top-left corner,
//  and the message bar along the bottom.
// =====================================================================

// Phones show the game smaller, so the HUD text is drawn bigger there.
const HUD_PHONE_SCALE = 1.25;

// HUD = "heads-up display": the text drawn on top of the game.
// A timer's color, flashing red in its last 3 seconds (player/weapons.js).
function blinkIfRunningOut(framesLeft, color) {
  return runningOut(framesLeft) && frameCount % 20 < 10 ? "#ff4d4d" : color;
}

// DANGER ARROWS (2D view): a shrimp off the screen is winding up to charge
// or shoot at you, or the boss is: a red arrow at the edge of the screen
// points at it, so you're never hit by something you couldn't see coming.
const DANGER_RANGE = 520; // only things this close (map pixels)
function drawDangerArrows() {
  if (using3D() || gameState !== "playing") return; // view3d/view-mode.js
  const dangers = enemies.filter(s => s.state === "normal" && (s.charge === "windup" || s.shoot === "aim"));
  if (bossAlive() && boss.state === "windup") dangers.push(boss);
  const p = centerOf(player);
  for (const thing of dangers) {
    const c = centerOf(thing);
    const sx = (c.x - camera.x) * camera.zoom, sy = (c.y - camera.y) * camera.zoom; // where it is on screen
    if (sx > 0 && sy > 0 && sx < view.width && sy < view.height) continue; // on screen: you can see it
    if (Math.hypot(c.x - p.x, c.y - p.y) > DANGER_RANGE) continue;
    // Slide from the middle of the screen toward it, stopping at the edge.
    const cx = view.width / 2, cy = view.height / 2, margin = 30;
    const dx = sx - cx, dy = sy - cy;
    const scale = Math.min((cx - margin) / Math.abs(dx || 1e-6), (cy - margin) / Math.abs(dy || 1e-6));
    const ax = cx + dx * scale, ay = cy + dy * scale;
    const pulse = 1.35 + Math.sin(frameCount * 0.4) * 0.2;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.scale(pulse, pulse);
    ctx.fillStyle = "rgba(255, 59, 59, 0.9)";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-8, -12);
    ctx.lineTo(-8, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    drawWarningMark(ax - Math.cos(Math.atan2(dy, dx)) * 22, ay - Math.sin(Math.atan2(dy, dx)) * 22 + 7, 20); // shared/shapes.js
  }
}

function drawHUD() {
  drawDangerArrows();
  // Message bar along the bottom. On touch screens it only uses the
  // middle, between the joystick and the buttons, so it wraps onto
  // more lines if it's too long. (Narrow touch screens: near the top.)
  if (message) {
    const size = isTouch ? 22 : 18;
    const lineHeight = size + 4;
    ctx.font = size + "px sans-serif";
    ctx.textAlign = "center";
    let left = isTouch ? 250 : 0;
    let right = isTouch ? view.width - 375 : view.width;
    let atTop = false;
    if (right - left < 320) {
      // Not enough room between them (a narrow screen, like a 4:3 tablet):
      // near the top instead, under the pause buttons and right of the
      // stats panel, so it never covers you in the middle.
      left = 270;
      right = view.width - 10;
      atTop = true;
    }
    const lines = wrapText(message, right - left - 20);
    const height = lines.length * lineHeight + 14;
    const top = atTop ? 112 : view.height - height;
    ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
    ctx.fillRect(left, top, right - left, height);
    ctx.fillStyle = "#fff";
    lines.forEach((line, i) => {
      ctx.fillText(line, (left + right) / 2, top + size + 8 + i * lineHeight);
    });
  }

  // Inventory panel (top-left corner). We build a list of lines,
  // then draw them all inside one dark box.
  const lines = [];
  lines.push({ text: "Stage " + stage + (endlessMode ? " (Endless)" : "") + "   Score " + score, color: "#ffd700" });
  lines.push({ text: "Health: " + player.hp + " / " + player.maxHp, color: "#2ecc71", bar: player.hp / player.maxHp });
  const skill = animal().skillName + (isTouch ? "" : " [Shift]"); // player/animals.js
  if (player.aiming) {
    lines.push({ text: animal().skillName + ": aim, let go!", color: "#aee6ff" });
  } else if (player.skillCooldown === 0) {
    lines.push({ text: skill + ": ready!", color: "#ffffff" });
  } else {
    // Recharge bar fills up as the cooldown runs out.
    lines.push({ text: skill, color: "#999999",
                 bar: 1 - player.skillCooldown / player.skillCooldownMax, barColor: "#aee6ff" });
  }
  if (player.hasKey) {
    lines.push({ text: "Key", color: "#ffd700" });
  }
  if (player.iceCubes > 0) {
    const arrow = player.weapon === "ice" ? "> " : "   ";
    lines.push({ text: arrow + "Ice cubes: " + player.iceCubes, color: "#aee6ff" });
  }
  if (player.spicyTime > 0) {
    const arrow = player.weapon === "fire" ? "> " : "   ";
    lines.push({ text: arrow + "Fire breath: " + Math.ceil(player.spicyTime / 60) + "s", color: blinkIfRunningOut(player.spicyTime, "#ff9800") });
  }
  if (player.power) { // player/octopus.js
    const name = Object.values(POWERS).find(p => p.id === player.power).name;
    const button = powerUsesWeaponButton() ? (isTouch ? " [USE]" : " [SPACE]") : "";
    lines.push({ text: name + button + " " + Math.ceil(player.powerTime / 60) + "s", color: blinkIfRunningOut(player.powerTime, "#d7bde2") });
  }
  if (player.butterTime > 0) {
    lines.push({ text: "Buttery! " + Math.ceil(player.butterTime / 60) + "s", color: blinkIfRunningOut(player.butterTime, "#f7dc6f") });
  }
  if (streakMultiplier() > 1) { // enemies/combat.js: the bar shows how long you have to beat the next one
    lines.push({ text: "Streak " + streak.count + "  x" + streakMultiplier(), color: "#ff9ff3",
                 bar: streak.timer / STREAK_TIME, barColor: "#ff9ff3" });
  }
  if (player.shield > 0) lines.push({ text: "Bubble shield", color: "#9be7ff" }); // world/pickups.js
  const goal = goalHudLine(); // world/goals.js
  if (goal) lines.push(goal);
  if (endlessMode) lines.push({ text: "Pearls: " + pearls, color: "#aee6ff" });     // ui/shop.js
  if (twistFor()) { // core/endless.js
    const twist = STAGE_TWISTS[twistFor()];
    lines.push({ text: "Twist: " + twist.name, color: twist.color });
  }
  if (muted) {
    lines.push({ text: "Sound off [M]", color: "#888888" });
  }

  if (lines.length > 0) {
    ctx.save();
    if (isTouch) ctx.scale(HUD_PHONE_SCALE, HUD_PHONE_SCALE); // grows from the top-left corner
    ctx.font = "16px sans-serif";
    ctx.textAlign = "left";
    // Lines with a "bar" get a bar after the text (never on top of a long name),
    // and the panel grows to fit the widest line.
    const barX = line => Math.max(120, 12 + ctx.measureText(line.text).width + 10);
    let width = 200;
    for (const line of lines) {
      const end = line.bar !== undefined ? barX(line) + 70 : 12 + ctx.measureText(line.text).width;
      width = Math.max(width, end + 10 - 4); // (the panel starts at x = 4)
    }
    ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
    ctx.fillRect(4, 4, width, lines.length * 20 + 8);
    lines.forEach((line, i) => {
      ctx.fillStyle = line.color;
      ctx.fillText(line.text, 12, 24 + i * 20);
      if (line.bar !== undefined) drawHealthBar(barX(line) + 35, 14 + i * 20, 70, line.bar, line.barColor);
    });
    ctx.restore();
  }
}
