// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  SCREENS: the score, starting and ending a game, and the game-over
//  screen. (The title screen is ui/title.js, the pause menu ui/pause.js,
//  and saving records and games is core/save.js.)
//
//  Points:  butter a shrimp +30   cook a shrimp +50
//           buttered shrimp defeats one +40
//           COMBOS: shatter (dive into frozen) +60, steamed (fire on frozen) +80
//           open a chest +200     take the stairs +500
//           defeat a boss +1000     a mini boss +500
// =====================================================================

let score = 0;
const stats = { cooked: 0, buttered: 0, eaten: 0, combos: 0, bosses: 0, frames: 0, bestStreak: 0,
                beaten: 0, snacks: 0, twists: 0, bought: 0, champions: 0, goals: 0 };

function addScore(points) {
  earnPearls(points); // ui/shop.js: pearls, in Endless mode
  score += points;
}

// Start a new game as this animal (from the title screen).
function startNewGame(animalId) {
  becomeAnimal(animalId);  // player/animals.js
  rememberAnimal(animalId); // core/save.js: "play again" keeps it
  gameState = "playing";
  showStageBanner();       // world/stage.js
  startStageLessons();     // ui/lessons.js
  beep("select");
}

// Out of health (called from player/player.js).
function endGame() {
  gameState = "gameover";
  saveHighScore(); // core/save.js
  deleteSave();    // core/save.js: this run is over
  setFireSound(false);
  shake(10, 25);
  beep("gameover");
  message = "";
}

// You beat the final boss! (boss/boss.js)
let wonAnimal = null; // the animal you just unlocked by winning (player/orca.js), or null

function winGame() {
  gameState = "won";
  // Beating the final boss unlocks the champion: the orca.
  wonAnimal = ANIMAL_ORDER.find(id => ANIMALS[id].winReward && !isUnlocked(id)) || null; // player/animals.js
  if (wonAnimal) freeAnimal(wonAnimal); // core/save.js
  rememberWin();   // core/endless.js: Endless mode is unlocked
  playVictoryTune(); // shared/music.js
  saveHighScore(); // core/save.js
  deleteSave();    // this run is complete
  setFireSound(false);
  beep("upgrade");
  message = "";
}

// Start over: reload the page (which builds a fresh stage 1),
// with "?play" added so we skip the title screen.
function restartGame() {
  reloadPage(endlessMode ? "?play&endless" : "?play"); // (an Endless game stays Endless: core/endless.js)
}

// Reload this same page, with "query" on the end of the address.
// SECURITY: we use the page's own full address (minus any old "?..." or
// "#..."), never just its path: an address like "//other-site.com" would
// be read as a link to ANOTHER website.
function reloadPage(query = "") {
  location.replace(location.href.split(/[?#]/)[0] + query);
}

// Turn a number of frames into "m:ss".
function formatTime(frames) {
  const seconds = Math.floor(frames / 60);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}


// ---------------------------------------------------------------------
// DRAWING HELPERS for the screens and menus
// ---------------------------------------------------------------------

// A dark see-through layer over the whole screen.
function darkenScreen(alpha) {
  ctx.fillStyle = "rgba(0, 0, 0, " + alpha + ")";
  ctx.fillRect(0, 0, view.width, view.height);
}

// Write centered text.
function centerText(text, y, size, color, bold = false) {
  ctx.fillStyle = color;
  ctx.font = (bold ? "bold " : "") + size + "px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(text, view.width / 2, y);
}

// A menu button: a box with a label. The selected one glows gold.
// rect = { x, y, w, h }
function drawMenuButton(rect, label, selected) {
  ctx.fillStyle = selected ? "#3d3420" : "rgba(30, 30, 30, 0.9)";
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.strokeStyle = selected ? "#ffd700" : "#666666";
  ctx.lineWidth = selected ? 3 : 1;
  ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
  ctx.fillStyle = selected ? "#ffd700" : "#ffffff";
  ctx.textAlign = "center";
  // Shrink the text until it fits inside the button.
  let size = 20;
  do {
    ctx.font = "bold " + size + "px sans-serif";
    size -= 1;
  } while (size > 10 && ctx.measureText(label).width > rect.w - 16);
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 7);
}


// ---------------------------------------------------------------------
// YOU WIN!
// ---------------------------------------------------------------------

function drawVictoryScreen() {
  darkenScreen(0.8);
  centerText("YOU WIN!", 110, 60, "#ffd700", true);
  centerText("The Lobster Emperor is beaten, and the shrimp caves are safe!", 155, 20, "#ffffff");
  ctx.save();
  ctx.translate(view.width / 2, 215);
  ctx.scale(2.4, 2.4);
  ctx.rotate(Math.sin(frameCount * 0.15) * 0.15); // a happy little dance
  animal().drawShape(false); // player/animals.js
  ctx.restore();
  centerText("Score: " + score + (newRecord ? "   NEW HIGH SCORE!" : ""), 290, 30, "#ffffff", true);
  const lines = [
    "All 15 stages, as the " + animal().name + "      Bosses defeated: " + stats.bosses,
    "Shrimp cooked: " + stats.cooked + "      Shrimp buttered: " + stats.buttered,
    "Chili shrimp eaten: " + stats.eaten + "      Combos: " + stats.combos + "      Best streak: " + stats.bestStreak,
    "Time: " + formatTime(stats.frames) + "      Side goals: " + stats.goals + "      Champions beaten: " + stats.champions,
  ];
  lines.forEach((line, i) => centerText(line, 335 + i * 28, 19, "#dddddd"));
  if (wonAnimal) {
    centerText("You unlocked the " + ANIMALS[wonAnimal].name.toUpperCase() + "! Pick it on the title screen.", 455, 20, "#aee6ff", true);
  }
  const buttons = victoryButtonRects();
  drawMenuButton(buttons.endless, "KEEP GOING: ENDLESS", frameCount % 60 < 40);
  drawMenuButton(buttons.title, "TITLE SCREEN", false);
  if (!isTouch) centerText("ENTER: keep going in Endless mode  ·  ESC: back to the title screen", 545, 16, "#cccccc");
}

// The victory screen's two buttons (also for input/touch.js).
function victoryButtonRects() {
  const w = 280, h = 46, gap = 24, y = 478;
  const left = (view.width - (w * 2 + gap)) / 2;
  return { endless: { x: left, y, w, h }, title: { x: left + w + gap, y, w, h } };
}


// ---------------------------------------------------------------------
// GAME OVER
// ---------------------------------------------------------------------

function drawGameOverScreen() {
  darkenScreen(0.75);
  centerText("GAME OVER", 130, 56, "#ff5555", true);

  centerText("Score: " + score, 200, 32, "#ffffff", true);
  if (newRecord) {
    if (frameCount % 40 < 28) centerText("NEW HIGH SCORE!", 240, 24, "#ffd700", true);
  } else {
    centerText("High score: " + highScore, 240, 20, "#f7dc6f");
  }

  const lines = [
    (endlessMode ? "Endless mode: reached stage " + stage + " (your best: " + bestEndless + ") as the " : "Reached stage " + stage + " as the ") + animal().name +
      (stats.bosses > 0 ? "      Bosses defeated: " + stats.bosses : ""),
    "Shrimp cooked: " + stats.cooked,
    "Shrimp buttered: " + stats.buttered,
    "Chili shrimp eaten: " + stats.eaten + "      Combos: " + stats.combos + "      Best streak: " + stats.bestStreak,
    "Time: " + formatTime(stats.frames) + "      Side goals: " + stats.goals + "      Champions beaten: " + stats.champions,
  ];
  lines.forEach((line, i) => centerText(line, 300 + i * 28, 19, "#dddddd"));

  const again = isTouch ? "Tap to play again" : "Press ENTER to play again";
  if (frameCount % 60 < 40) centerText(again, 480, 24, "#ffd700", true);
}
