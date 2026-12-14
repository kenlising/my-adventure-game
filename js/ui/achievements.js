// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  ACHIEVEMENTS (trophies): goals to aim for beyond your score.
//    - Earn one, and a badge pops up at the top of the screen.
//    - See them all on the TROPHIES page (title screen: T, or the button).
//    - Remembered in the browser (penguinTrophies), forever.
//  Each one: id, name, text, and check() (is it earned yet?). Some are
//  earned by something happening instead (earnTrophy("flawless")), and
//  their check() is just "false".
// =====================================================================

const TROPHIES_KEY = "penguinTrophies";
const TROPHY_POPUP_TIME = 200; // frames a badge shows (about 3 seconds)

const TROPHIES = [
  { id: "firstbite", name: "First Bite",      text: "Beat your first shrimp",                    check: () => stats.beaten >= 1 },
  { id: "chef",      name: "Chili Chef",      text: "Cook 10 shrimp in one game",                check: () => stats.cooked >= 10 },
  { id: "combo",     name: "Combo Master",    text: "Pull off 10 combos in one game",            check: () => stats.combos >= 10 },
  { id: "streak",    name: "On a Roll",       text: "Reach a x4 streak",                         check: () => stats.bestStreak >= 10 },
  { id: "buddies",   name: "Butter Buddies",  text: "Have 3 buttered shrimp on your side at once",
    check: () => enemies.filter(s => s.state === "buttered" && !s.gone).length >= 3 },
  { id: "snacks",    name: "Snack Time",      text: "Eat 5 fish snacks in one game",             check: () => stats.snacks >= 5 },
  { id: "flawless",  name: "Untouchable",     text: "Beat a boss without getting hurt on its stage", check: () => false },
  { id: "puffer",    name: "Pop!",            text: "Beat a pufferfish",                          check: () => false },
  { id: "explorer",  name: "Explorer",        text: "Reach stage 10",                             check: () => bestStage >= 10 },
  { id: "champion",  name: "Champion",        text: "Beat the Lobster Emperor",                   check: () => hasWon() },
  { id: "zoo",       name: "Zookeeper",       text: "Free every animal",                          check: () => ANIMAL_ORDER.every(id => isUnlocked(id)) },
  { id: "twists",    name: "Twist and Shout", text: "Clear 5 Endless twist stages in one game",   check: () => stats.twists >= 5 },
  { id: "deep",      name: "Deep Diver",      text: "Reach Endless stage 30",                     check: () => bestEndless >= 30 },
  { id: "shopper",   name: "Big Spender",     text: "Buy something in the Endless shop",          check: () => false },
];

// The trophies you've earned (their ids). Only real trophy ids are kept.
const earnedTrophies = new Set(
  String(readStorage(TROPHIES_KEY) || "").split(",").filter(id => TROPHIES.some(t => t.id === id)) // core/save.js
);
const trophyPopups = []; // badges waiting to show: { trophy, time }

function hasTrophy(id) {
  return earnedTrophies.has(id);
}

// Earn a trophy (once): remember it, and pop up its badge.
function earnTrophy(id) {
  const trophy = TROPHIES.find(t => t.id === id);
  if (!trophy || earnedTrophies.has(id)) return;
  earnedTrophies.add(id);
  writeStorage(TROPHIES_KEY, [...earnedTrophies].join(","));
  trophyPopups.push({ trophy, time: TROPHY_POPUP_TIME });
  beep("chest");
}

// Called every frame (core/update.js): anything newly earned?
function checkTrophies() {
  for (const trophy of TROPHIES) {
    if (!earnedTrophies.has(trophy.id) && trophy.check()) earnTrophy(trophy.id);
  }
  if (trophyPopups.length > 0 && --trophyPopups[0].time <= 0) trophyPopups.shift();
}

// A little gold cup, centered at (x, y).
function drawTrophyIcon(x, y, size = 1, earned = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.fillStyle = earned ? "#ffd700" : "#555555";
  ctx.beginPath();                       // the cup
  ctx.moveTo(-8, -9);
  ctx.lineTo(8, -9);
  ctx.quadraticCurveTo(8, 3, 0, 4);
  ctx.quadraticCurveTo(-8, 3, -8, -9);
  ctx.fill();
  ctx.fillRect(-2, 3, 4, 5);             // the stem
  ctx.fillRect(-6, 8, 12, 3);            // the base
  ctx.strokeStyle = earned ? "#ffd700" : "#555555";
  ctx.lineWidth = 2;
  ctx.beginPath();                       // the handles
  ctx.arc(-9, -5, 3.5, Math.PI * 0.5, Math.PI * 1.5);
  ctx.moveTo(9, -8.5);
  ctx.arc(9, -5, 3.5, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.stroke();
  if (earned) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
    ctx.fillRect(-5, -7, 2, 6);          // shine
  }
  ctx.restore();
}

// The badge at the top of the screen (core/draw.js, on top of everything).
function drawTrophyPopup() {
  const popup = trophyPopups[0];
  if (!popup) return;
  const slide = Math.min(1, (TROPHY_POPUP_TIME - popup.time) / 12, popup.time / 12); // slides in, and out
  const w = 360, h = 58;
  const x = (view.width - w) / 2, y = -h + slide * (h + 12);
  ctx.fillStyle = "rgba(20, 20, 30, 0.92)";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#ffd700";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  drawTrophyIcon(x + 32, y + h / 2, 1.4);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd700";
  ctx.font = "bold 17px sans-serif";
  ctx.fillText("TROPHY: " + popup.trophy.name, x + 60, y + 24);
  ctx.fillStyle = "#dddddd";
  ctx.font = "14px sans-serif";
  ctx.fillText(popup.trophy.text, x + 60, y + 44);
}


// ---------------------------------------------------------------------
// THE TROPHIES PAGE (title screen: T, or the TROPHIES button)
// ---------------------------------------------------------------------

function openTrophies() {
  openMenu("trophies"); // ui/menus.js
}

MENU_SCREENS.trophies = {
  update() {
    if (justPressed("escape") || justPressed("backspace") || justPressed("enter") || justPressed(" ") || justPressed("t")) closeMenu();
  },
  draw() {
    darkenScreen(0.9); // ui/screens.js
    centerText("TROPHIES", 62, 36, "#ffd700", true);
    centerText(earnedTrophies.size + " of " + TROPHIES.length + " earned", 90, 16, "#cccccc");
    trophyCardRects().forEach((rect, i) => {
      const trophy = TROPHIES[i];
      const earned = earnedTrophies.has(trophy.id);
      ctx.fillStyle = earned ? "#2d2a1a" : "#1a1a1a";
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      ctx.strokeStyle = earned ? "#ffd700" : "#444444";
      ctx.lineWidth = 1;
      ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
      drawTrophyIcon(rect.x + 24, rect.y + rect.h / 2, 1, earned);
      ctx.textAlign = "left";
      ctx.fillStyle = earned ? "#ffd700" : "#999999";
      ctx.font = "bold 15px sans-serif";
      ctx.fillText(trophy.name, rect.x + 46, rect.y + 20);
      ctx.fillStyle = earned ? "#dddddd" : "#777777";
      ctx.font = "12px sans-serif";
      ctx.fillText(trophy.text, rect.x + 46, rect.y + 38);
    });
    centerText(isTouch ? "Tap anywhere to go back" : "ESC or ENTER: back", view.height - 22, 15, "#cccccc");
  },
  tap() {
    closeMenu();
  },
};

// Two columns of trophy cards.
function trophyCardRects() {
  const w = 350, h = 48, gap = 8, colGap = 16;
  const left = (view.width - (2 * w + colGap)) / 2;
  const rows = Math.ceil(TROPHIES.length / 2);
  return TROPHIES.map((_, i) => ({ x: left + (i >= rows ? w + colGap : 0), y: 110 + (i % rows) * (h + gap), w, h }));
}
