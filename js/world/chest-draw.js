// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  TREASURE CHEST (drawing): the HEAL / UPGRADE choice, the three
//  upgrade cards, and the opened chest on the map.
//  (How they work: world/chest.js.)
// =====================================================================

function drawChestChoice() {
  ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
  ctx.fillRect(0, 0, view.width, view.height);
  if (chest.phase === "pick") drawPickCards();
  else drawUpgradeCards();
}

// One card: a dark box that pops up a little when it's selected.
// Returns the y it was drawn at.
function drawCard(rect, selected, color = "#ffd700") {
  const y = selected ? rect.y - 8 : rect.y;
  ctx.fillStyle = selected ? "#3d3420" : "#222222";
  ctx.fillRect(rect.x, y, rect.w, rect.h);
  ctx.strokeStyle = selected ? color : "#555555";
  ctx.lineWidth = selected ? 3 : 1;
  ctx.strokeRect(rect.x, y, rect.w, rect.h);
  return y;
}

// HEAL or UPGRADE: two big cards.
function drawPickCards() {
  centerText("Treasure! Choose your reward", 140, 32, "#ffd700", true); // ui/screens.js

  chestCardRects().forEach((rect, i) => {
    const choice = CHEST_CHOICES[i];
    const selected = i === chest.selected;
    const y = drawCard(rect, selected);

    // A picture: a heart, or a little fan of upgrade cards
    ctx.save();
    ctx.translate(rect.x + rect.w / 2, y + 62);
    if (i === 0) {
      ctx.scale(1.4, 1.4);
      drawHeartIcon(); // ui/tutorial-draw.js
    } else {
      drawCardFan();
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

// The upgrades on offer: pick one!
function drawUpgradeCards() {
  centerText("Pick an upgrade", 140, 32, "#ffd700", true);

  upgradeCardRects().forEach((rect, i) => {
    const upgrade = chest.options[i];
    const selected = i === chest.choice;
    const y = drawCard(rect, selected, upgrade.color);

    // A band of the upgrade's color, with a big star badge
    ctx.fillStyle = upgrade.color;
    ctx.fillRect(rect.x + 1, y + 30, rect.w - 2, 50);
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    drawStar(rect.x + rect.w / 2, y + 55, 16); // shared/shapes.js

    ctx.textAlign = "center";
    ctx.fillStyle = "#888888";
    ctx.font = "14px sans-serif";
    ctx.fillText("[" + (i + 1) + "]", rect.x + rect.w / 2, y + 22);
    ctx.fillStyle = selected ? "#ffd700" : "#ffffff";
    ctx.font = "bold 21px sans-serif";
    ctx.fillText(upgrade.name, rect.x + rect.w / 2, y + 110);
    ctx.fillStyle = "#cccccc";
    ctx.font = "14px sans-serif";
    wrapText(upgrade.text, rect.w - 24).forEach((line, n) => ctx.fillText(line, rect.x + rect.w / 2, y + 136 + n * 18));
  });

  const help = isTouch ? "Tap the one you want"
                       : "LEFT / RIGHT to choose, ENTER to take it (or press 1, 2, 3)   ·   ESC: back";
  centerText(help, 420, 16, "#aaaaaa");
}

// Where the upgrade cards are. (Also used by input/touch.js.)
function upgradeCardRects() {
  const count = chest.options.length;
  const w = 220;
  const h = 185;
  const gap = 26;
  const left = (view.width - (count * w + (count - 1) * gap)) / 2;
  return chest.options.map((_, i) => ({ x: left + i * (w + gap), y: 195, w, h }));
}

// Three little upgrade cards, fanned out (for the UPGRADE card).
function drawCardFan() {
  const colors = ["#c0392b", "#27ae60", "#2980b9"];
  const sway = Math.sin(frameCount * 0.05) * 0.05;
  colors.forEach((color, i) => {
    ctx.save();
    ctx.rotate((i - 1) * 0.35 + sway);
    ctx.translate(0, -6);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-13, -22, 26, 38);
    ctx.fillStyle = color;
    ctx.fillRect(-11, -20, 22, 34);
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    drawStar(0, -3, 7);
    ctx.restore();
  });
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
