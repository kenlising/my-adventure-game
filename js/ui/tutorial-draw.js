// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  HOW TO PLAY (drawing): one page of the guide, and the little pictures
//  next to each item. (The pages themselves are in ui/tutorial.js.)
//  Most pictures reuse the game's own drawing code, so they look exactly
//  like the real thing. Each picture is drawn centered on (0, 0).
// =====================================================================

function drawTutorial() {
  darkenScreen(0.94); // ui/screens.js
  const page = tutorialPages[tutorialPage];
  const textOf = value => (typeof value === "function" ? value() : value);

  centerText(inLesson ? "NEW ON THIS STAGE  (the game waits for you)" : "HOW TO PLAY", 40, 16, inLesson ? "#ffd700" : "#aee6ff", true);
  centerText(page.title, 78, 30, "#ffd700", true);

  // The items: a picture on the left, a name and some text on the right.
  const layout = tutorialLayout(page);
  const textX = layout.left + 92;
  for (const row of layout.rows) {
    ctx.save();
    ctx.translate(layout.left + 40, row.y + 30);
    row.item.icon();
    ctx.restore();

    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText(textOf(row.item.name), textX, row.y + 18);
    ctx.font = "16px sans-serif";
    ctx.fillStyle = "#cccccc";
    row.lines.forEach((line, i) => ctx.fillText(line, textX, row.y + 42 + i * 20));
  }

  // Page dots: which page you're on
  const count = tutorialPages.length;
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = i === tutorialPage ? "#ffd700" : "#555555";
    drawEllipse(view.width / 2 + (i - (count - 1) / 2) * 16, view.height - 78, 4, 4);
  }

  // Buttons
  const buttons = tutorialButtonRects();
  const last = tutorialPage === count - 1;
  if (tutorialPage > 0) drawMenuButton(buttons.prev, "< PREV", false);
  drawMenuButton(buttons.close, inLesson ? "SKIP ALL" : "CLOSE", false);
  drawMenuButton(buttons.next, last ? (inLesson ? "GOT IT!" : "DONE") : "NEXT >", true);
  ctx.textAlign = "center";
  if (inLesson) {
    ctx.fillStyle = frameCount % 60 < 40 ? "#ffd700" : "#aa8f20";
    ctx.font = "bold 15px sans-serif";
    ctx.fillText(isTouch ? "Tap anywhere to carry on  ·  SKIP ALL: no more lessons"
                         : "Press any key to carry on  ·  ESC: skip all lessons", view.width / 2, view.height - 6);
  } else if (!isTouch) {
    ctx.fillStyle = "#888888";
    ctx.font = "13px sans-serif";
    ctx.fillText("LEFT / RIGHT: turn the page   ·   ESC: close", view.width / 2, view.height - 6);
  }
}


// Where each item of a page goes: { rows: [{ item, y, lines }], left, bottom }.
// (The text is split into lines that fit; "bottom" is where the last item ends.)
function tutorialLayout(page) {
  const width = Math.min(720, view.width - 60);
  const left = (view.width - width) / 2;
  ctx.font = "16px sans-serif"; // so the text is measured at the size it's drawn
  const rows = [];
  let y = 112;
  for (const item of page.items) {
    const text = typeof item.text === "function" ? item.text() : item.text;
    const lines = wrapText(text, width - 92); // shared/shapes.js
    rows.push({ item, y, lines });
    y += Math.max(70, 42 + lines.length * 20 + 14);
  }
  return { rows, left, bottom: y };
}


// ---------------------------------------------------------------------
// LITTLE PICTURES (each centered on 0, 0)
// ---------------------------------------------------------------------

function drawKeyIcon() {
  ctx.fillStyle = "#ffd700";
  drawEllipse(-6, 0, 7, 7);
  ctx.fillRect(-2, -2, 18, 5);
  ctx.fillRect(10, 3, 3, 5);
  ctx.fillStyle = "#222222";
  drawEllipse(-6, 0, 3, 3);
}

function drawDoorIcon() {
  ctx.fillStyle = "#8b5a2b";
  ctx.fillRect(-12, -16, 24, 32);
  ctx.fillStyle = "#ffd700";
  ctx.fillRect(-2, -2, 4, 7);
}

function drawChestIcon() {
  ctx.fillStyle = "#c0392b";
  ctx.fillRect(-14, -9, 28, 20);
  ctx.fillStyle = "#ffd700";
  ctx.fillRect(-14, -3, 28, 4);
  ctx.fillRect(-2, -3, 4, 8);
}

// An animal, a bit bigger than in the game.
function drawAnimalIcon(id) {
  ctx.scale(1.4, 1.4);
  ANIMALS[id].drawShape(false); // player/animals.js
}

// Your animal using its skill, with speed lines behind it.
function drawSkillIcon() {
  ctx.strokeStyle = "#aee6ff";
  ctx.lineWidth = 2;
  for (const dy of [-6, 0, 6]) {
    ctx.beginPath();
    ctx.moveTo(-28, dy);
    ctx.lineTo(-16, dy);
    ctx.stroke();
  }
  ctx.scale(1.2, 1.2);
  animal().drawShape(true);
}

// A red heart.
function drawHeartIcon() {
  ctx.fillStyle = "#e74c3c";
  drawEllipse(-6, -4, 8, 8);
  drawEllipse(6, -4, 8, 8);
  ctx.beginPath();
  ctx.moveTo(-13, 0);
  ctx.lineTo(0, 15);
  ctx.lineTo(13, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
  drawEllipse(-7, -6, 3, 2);
}

function drawPauseIcon() {
  ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  outlinedEllipse(0, 0, 16, 16);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(-6, -7, 4, 14);
  ctx.fillRect(2, -7, 4, 14);
}

// A shrimp of some kind, in some state ("normal", "frozen", "buttered"...).
// (A pretend shrimp, drawn by the game's own shrimp drawing.)
const iconShrimp = {};
function drawShrimpIcon(kind, state = "normal") {
  const key = kind + "/" + state;
  if (!iconShrimp[key]) {
    const shrimp = makeShrimp(0, 0, "H", kind); // enemies/shrimp.js
    shrimp.state = state;
    shrimp.frozenTime = 1e9; // (if it's frozen, not about to thaw: that would make the ice blink)
    iconShrimp[key] = shrimp;
  }
  ctx.translate(0, 4);
  ctx.scale(1.4, 1.4);
  drawLiveShrimp(iconShrimp[key]); // enemies/shrimp-draw.js
}

// A frozen shrimp in a puff of fire and steam.
function drawSteamIcon() {
  drawShrimpIcon("normal", "frozen");
  ctx.fillStyle = "rgba(255, 152, 0, 0.8)";
  drawEllipse(-10, 6, 5, 4);
  drawEllipse(9, 8, 4, 3);
  ctx.fillStyle = "rgba(230, 230, 230, 0.8)";
  drawEllipse(-4, -12, 5, 3);
  drawEllipse(5, -14, 4, 3);
}

function drawCrownIcon() {
  ctx.scale(2.4, 2.4);
  ctx.translate(-7, 12);
  drawCrown(); // boss/boss-draw.js
}

// A tile of special ground (world/ground.js), with kelp fronds for kelp.
function drawGroundIcon(type) {
  ctx.translate(-16, -16);
  ctx.fillStyle = theme.floor[0];
  ctx.fillRect(0, 0, TILE, TILE);
  drawGround(type, 0, 0);
  if (type === "kelp") {
    ctx.strokeStyle = "rgba(46, 160, 87, 0.9)";
    ctx.lineWidth = 3;
    for (const x of [7, 16, 25]) {
      ctx.beginPath();
      ctx.moveTo(x, TILE);
      ctx.quadraticCurveTo(x + 3, TILE / 2, x - 2, 2);
      ctx.stroke();
    }
  }
}

// A little cage with a padlock.
function drawCageIcon() {
  ctx.strokeStyle = "#8d6e63";
  ctx.lineWidth = 3;
  ctx.strokeRect(-14, -14, 28, 28);
  ctx.fillStyle = "#a1887f";
  for (let i = 1; i < 5; i++) ctx.fillRect(-14 + i * 5.6 - 1, -14, 2, 28);
  ctx.fillStyle = "#ffd700";
  ctx.fillRect(-4, 2, 8, 7);
}

// Three bars getting taller: easy, medium, hard.
function drawDifficultyIcon() {
  const colors = ["#2ecc71", "#f1c40f", "#e74c3c"];
  colors.forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.fillRect(-15 + i * 11, 10 - (i + 1) * 8, 8, (i + 1) * 8);
  });
}

// Black, with a little circle of light.
function drawDarkIcon() {
  ctx.fillStyle = "#000000";
  ctx.fillRect(-18, -18, 36, 36);
  ctx.fillStyle = "rgba(255, 255, 220, 0.35)";
  drawEllipse(0, 0, 9, 9);
}

// A floppy disk, the old-school "save" picture.
function drawSaveIcon() {
  ctx.fillStyle = "#3a7bd5";
  ctx.fillRect(-14, -14, 28, 28);
  ctx.fillStyle = "#dfe6ee";
  ctx.fillRect(-9, 2, 18, 12);
  ctx.fillStyle = "#1f3f6e";
  ctx.fillRect(-7, -14, 12, 9);
}

// A red cross in a circle.
function drawGameOverIcon() {
  ctx.strokeStyle = "#ff5555";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.moveTo(-7, -7); ctx.lineTo(7, 7);
  ctx.moveTo(7, -7); ctx.lineTo(-7, 7);
  ctx.stroke();
}
