// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  HUD ("heads-up display"): the info panel in the top-left corner,
//  and the message bar along the bottom.
// =====================================================================

// Phones show the game smaller, so the HUD text is drawn bigger there.
const HUD_PHONE_SCALE = 1.25;

// HUD = "heads-up display": the text drawn on top of the game.
function drawHUD() {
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
    lines.push({ text: arrow + "Fire breath: " + Math.ceil(player.spicyTime / 60) + "s", color: "#ff9800" });
  }
  if (player.power) { // player/octopus.js
    const name = Object.values(POWERS).find(p => p.id === player.power).name;
    const button = powerUsesWeaponButton() ? (isTouch ? " [USE]" : " [SPACE]") : "";
    lines.push({ text: name + button + " " + Math.ceil(player.powerTime / 60) + "s", color: "#d7bde2" });
  }
  if (player.butterTime > 0) {
    lines.push({ text: "Buttery! " + Math.ceil(player.butterTime / 60) + "s", color: "#f7dc6f" });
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
