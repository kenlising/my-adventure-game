// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  TREASURE CHEST (drawing): the HEAL / UPGRADE choice, the spinning
//  wheel, and the opened chest on the map. (How they work: world/chest.js.)
// =====================================================================

const WHEEL_RADIUS = 145;

function drawChestChoice() {
  ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
  ctx.fillRect(0, 0, view.width, view.height);
  if (chest.phase === "pick") drawPickCards();
  else drawWheelScreen();
}

// HEAL or UPGRADE: two big cards.
function drawPickCards() {
  centerText("Treasure! Choose your reward", 140, 32, "#ffd700", true); // ui/screens.js

  chestCardRects().forEach((rect, i) => {
    const choice = CHEST_CHOICES[i];
    const selected = i === chest.selected;
    const y = selected ? rect.y - 8 : rect.y; // the selected card pops up a little
    ctx.fillStyle = selected ? "#3d3420" : "#222222";
    ctx.fillRect(rect.x, y, rect.w, rect.h);
    ctx.strokeStyle = selected ? "#ffd700" : "#555555";
    ctx.lineWidth = selected ? 3 : 1;
    ctx.strokeRect(rect.x, y, rect.w, rect.h);

    // A picture: a heart, or a little wheel
    ctx.save();
    ctx.translate(rect.x + rect.w / 2, y + 62);
    if (i === 0) {
      ctx.scale(1.4, 1.4);
      drawHeartIcon(); // ui/tutorial-draw.js
    } else {
      drawMiniWheel();
    }
    ctx.restore();

    ctx.textAlign = "center";
    ctx.fillStyle = "#888888";
    ctx.font = "14px sans-serif";
    ctx.fillText("[" + (i + 1) + "]", rect.x + rect.w / 2, y + 22);
    ctx.fillStyle = selected ? "#ffd700" : "#ffffff";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText(choice.name, rect.x + rect.w / 2, y + 112);
    ctx.fillStyle = "#cccccc";
    ctx.font = "14px sans-serif";
    wrapText(choice.text(), rect.w - 24).forEach((line, n) => ctx.fillText(line, rect.x + rect.w / 2, y + 138 + n * 18));
  });

  const help = isTouch ? "Tap a card" : "LEFT / RIGHT to choose, ENTER to take it (or press 1, 2)";
  centerText(help, 420, 16, "#aaaaaa");
}

// Where the two cards are: [HEAL, UPGRADE]. (Also used by input/touch.js.)
function chestCardRects() {
  const w = 250;
  const h = 185;
  const gap = 40;
  const left = (view.width - (2 * w + gap)) / 2;
  return [0, 1].map(i => ({ x: left + i * (w + gap), y: 195, w, h }));
}

// The wheel: slices with the upgrades' names, and a pointer at the top.
function drawWheelScreen() {
  const won = chest.phase === "won";
  centerText(won ? "You won!" : "Spinning...", 100, 32, "#ffd700", true);

  const cx = view.width / 2;
  const cy = 300;
  const count = chest.slices.length;
  const slice = (Math.PI * 2) / count;

  chest.slices.forEach((upgrade, i) => {
    const start = chest.angle + i * slice;
    // The slice
    ctx.fillStyle = upgrade.color;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, WHEEL_RADIUS, start, start + slice);
    ctx.closePath();
    ctx.fill();
    // The winner glows once it has stopped
    if (won && i === chest.winner && frameCount % 30 < 20) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
      ctx.fill();
    }
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();
    // Its name, along the middle of the slice
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(start + slice / 2);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 15px sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(upgrade.name, WHEEL_RADIUS - 12, 5);
    ctx.restore();
  });

  // The middle and the rim
  ctx.fillStyle = "#222222";
  drawEllipse(cx, cy, 18, 18);
  ctx.strokeStyle = "#ffd700";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, WHEEL_RADIUS, 0, Math.PI * 2);
  ctx.stroke();

  // The pointer at the top
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 14, cy - WHEEL_RADIUS - 20);
  ctx.lineTo(cx + 14, cy - WHEEL_RADIUS - 20);
  ctx.lineTo(cx, cy - WHEEL_RADIUS + 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (won) {
    const prize = chest.slices[chest.winner];
    centerText(prize.name + ": " + prize.text, 488, 22, "#ffffff", true);
    if (frameCount % 60 < 40) centerText(isTouch ? "Tap to carry on" : "Press ENTER to carry on", 525, 18, "#ffd700");
  }
}

// A tiny wheel for the UPGRADE card.
function drawMiniWheel() {
  const colors = UPGRADES.map(up => up.color);
  const slice = (Math.PI * 2) / colors.length;
  const turn = frameCount * 0.02;
  colors.forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 26, turn + i * slice, turn + (i + 1) * slice);
    ctx.closePath();
    ctx.fill();
  });
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(-6, -34);
  ctx.lineTo(6, -34);
  ctx.lineTo(0, -22);
  ctx.closePath();
  ctx.fill();
}

// An opened treasure chest (tile "O"), at the tile's top-left corner (x, y).
function drawOpenChest(x, y) {
  // Lid, flipped open behind the box
  ctx.fillStyle = "#922b21";
  ctx.fillRect(x + 4, y + 4, TILE - 8, 6);
  // Box
  ctx.fillStyle = "#c0392b";
  ctx.fillRect(x + 4, y + 12, TILE - 8, TILE - 16);
  // Dark inside, with a few leftover gold coins
  ctx.fillStyle = "#4a1410";
  ctx.fillRect(x + 6, y + 12, TILE - 12, 4);
  ctx.fillStyle = "#ffd700";
  drawEllipse(x + 11, y + 13, 2, 1.5);
  drawEllipse(x + 17, y + 14, 2, 1.5);
  drawEllipse(x + 22, y + 13, 2, 1.5);
  // Gold band
  ctx.fillRect(x + 4, y + 18, TILE - 8, 3);
}
