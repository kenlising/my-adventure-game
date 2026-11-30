// =====================================================================
//  SCREENS: score, high score, and the title / pause / game-over screens
//
//  Points:  butter a shrimp +30   cook a shrimp +50
//           buttered shrimp defeats one +40
//           COMBOS: shatter (dive into frozen) +60, steamed (fire on frozen) +80
//           open a chest +200     take the stairs +500
//           defeat the Prawn King +1000
//
//  The high score is saved in the browser ("localStorage"), so it's
//  still there next time you play.
// =====================================================================

let score = 0;
const stats = { cooked: 0, buttered: 0, eaten: 0, combos: 0, bosses: 0, frames: 0 };

let highScore = 0;
let bestStage = 0;
let newRecord = false;

// Load the saved high score. (try/catch: if the browser doesn't allow
// saving, we just carry on without it.)
try {
  highScore = safeWholeNumber(localStorage.getItem("penguinHighScore"));
  bestStage = safeWholeNumber(localStorage.getItem("penguinBestStage"));
} catch (e) {}

// Saved data could have been changed by anyone using the browser, so we
// only accept a sensible whole number (anything else counts as 0).
function safeWholeNumber(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > 1e9) return 0;
  return Math.floor(n);
}

function addScore(points) {
  score += points;
}

function saveHighScore() {
  newRecord = score > highScore;
  highScore = Math.max(highScore, score);
  bestStage = Math.max(bestStage, stage);
  try {
    localStorage.setItem("penguinHighScore", highScore);
    localStorage.setItem("penguinBestStage", bestStage);
  } catch (e) {}
}

// Start playing (from the title screen).
function startGame() {
  gameState = "playing";
  stageBannerTime = STAGE_BANNER_TIME;
  beep("select");
}

// The penguin ran out of health (called from player.js).
function endGame() {
  gameState = "gameover";
  saveHighScore();
  setFireSound(false);
  shake(10, 25);
  beep("gameover");
  message = "";
}

// Start over: reload the page (which builds a fresh stage 1),
// with "?play" added so we skip the title screen.
function restartGame() {
  location.replace(location.pathname + "?play");
}

// Turn a number of frames into "m:ss".
function formatTime(frames) {
  const seconds = Math.floor(frames / 60);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}


// ---------------------------------------------------------------------
// DRAW: the screens, drawn on top of the game
// ---------------------------------------------------------------------

// A dark see-through layer over the whole screen.
function darkenScreen(alpha) {
  ctx.fillStyle = "rgba(0, 0, 0, " + alpha + ")";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

// Write centered text.
function centerText(text, y, size, color, bold = false) {
  ctx.fillStyle = color;
  ctx.font = (bold ? "bold " : "") + size + "px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(text, canvas.width / 2, y);
}

function drawTitleScreen() {
  darkenScreen(0.75);
  const mid = canvas.width / 2;

  centerText(GAME_TITLE, 120, 52, "#ffd700", true);
  centerText("A penguin's quest through the shrimp caves", 160, 18, "#cccccc");

  // A big penguin facing a big shrimp, using the same drawing code as the game
  ctx.save();
  ctx.translate(mid - 70, 230);
  ctx.scale(3, 3);
  drawPenguinShape();
  ctx.restore();
  ctx.save();
  ctx.translate(mid + 70, 230);
  ctx.scale(-3, 3);
  drawShrimpBody("#ff8f70", "#c4502f", frameCount);
  ctx.restore();

  const controls = isTouch ? [
    "Left thumb: drag anywhere on the left to move",
    "USE - use weapon      SWAP - switch weapon",
    "DIVE - belly dive (can't be hurt mid-dive!)",
    "II - pause      SND - sound on/off",
  ] : [
    "Arrow keys / WASD - move",
    "SPACE - use weapon      Q - switch weapon",
    "SHIFT - belly dive (can't be hurt mid-dive!)",
    "P - pause      M - sound on/off",
  ];
  controls.forEach((line, i) => centerText(line, 330 + i * 26, 17, "#ffffff"));

  if (highScore > 0) {
    centerText("High score: " + highScore + "   (best stage: " + bestStage + ")", 460, 18, "#f7dc6f");
  }
  // Blink the "press start" line
  const start = isTouch ? "Tap to start" : "Press ENTER to start";
  if (frameCount % 60 < 40) centerText(start, 510, 26, "#ffd700", true);
}

function drawPauseScreen() {
  darkenScreen(0.6);
  centerText("PAUSED", canvas.height / 2 - 20, 48, "#ffffff", true);
  const help = isTouch ? "Tap anywhere to keep playing"
                       : "P to keep playing   ·   R to start over   ·   M sound on/off";
  centerText(help, canvas.height / 2 + 25, 18, "#cccccc");
}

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
    "Reached stage " + stage + (stats.bosses > 0 ? "      Prawn Kings defeated: " + stats.bosses : ""),
    "Shrimp cooked: " + stats.cooked,
    "Shrimp buttered: " + stats.buttered,
    "Chili shrimp eaten: " + stats.eaten + "      Combos: " + stats.combos,
    "Time: " + formatTime(stats.frames),
  ];
  lines.forEach((line, i) => centerText(line, 300 + i * 28, 19, "#dddddd"));

  const again = isTouch ? "Tap to play again" : "Press ENTER to play again";
  if (frameCount % 60 < 40) centerText(again, 480, 24, "#ffd700", true);
}
