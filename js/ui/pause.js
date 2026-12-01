// =====================================================================
//  PAUSE MENU: P, Esc, or the II button on phones.
//    UP / DOWN to choose, ENTER to pick. P or Esc keeps playing.
//    On phones: tap a button.
//  "Save & quit": the game saves a checkpoint at the start of every
//  stage (core/save.js), so you can continue from the title screen.
// =====================================================================

// The buttons, top to bottom. label() so it can change (like "Sound: ON").
// pick() is "() => ..." so it only looks up what to do when it's picked:
// some of these live in files loaded AFTER this one (like ui/tutorial.js).
const PAUSE_OPTIONS = [
  { label: () => "Keep playing", pick: () => resumeGame() },
  { label: () => "How to play", pick: () => openTutorial() },                                // ui/tutorial.js
  { label: () => (stage >= 2 ? "Save & quit" : "Quit to title"), pick: () => saveAndQuit() }, // core/save.js
  { label: () => "Start over", pick: () => restartGame() },                                  // ui/screens.js
  { label: () => "Sound: " + (muted ? "OFF" : "ON"), pick: () => toggleMute() },              // shared/sound.js
];

let pauseChoice = 0; // which button is highlighted

function pauseGame(quietly = false) {
  gameState = "paused";
  pauseChoice = 0;
  setFireSound(false);
  if (!quietly) beep("select");
}

// Switched to another tab or app (or the phone went to sleep)? Pause, so
// nothing happens to you while you're away.
function pauseWhileAway() {
  if (gameState === "playing") pauseGame(true);
}
if (typeof window !== "undefined" && window.addEventListener) window.addEventListener("blur", pauseWhileAway);
if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("visibilitychange", () => { if (document.hidden) pauseWhileAway(); });
}

function resumeGame() {
  gameState = "playing";
  beep("select");
}

// Called every frame while paused (from core/update.js).
function updatePause() {
  if (justPressed("p") || justPressed("escape")) {
    resumeGame();
    return;
  }
  const count = PAUSE_OPTIONS.length;
  if (justPressed("arrowup") || justPressed("w")) {
    pauseChoice = (pauseChoice + count - 1) % count;
    beep("select");
  }
  if (justPressed("arrowdown") || justPressed("s")) {
    pauseChoice = (pauseChoice + 1) % count;
    beep("select");
  }
  if (justPressed("enter") || justPressed(" ")) PAUSE_OPTIONS[pauseChoice].pick();
}

// Where each button is (to draw them, and for input/touch.js to know
// which one you tapped).
function pauseButtonRects() {
  const w = 300;
  const h = 42;
  const gap = 10;
  return PAUSE_OPTIONS.map((_, i) => ({ x: (view.width - w) / 2, y: 175 + i * (h + gap), w, h }));
}

function drawPauseScreen() {
  darkenScreen(0.65); // ui/screens.js
  centerText("PAUSED", 150, 48, "#ffffff", true);
  pauseButtonRects().forEach((rect, i) => drawMenuButton(rect, PAUSE_OPTIONS[i].label(), i === pauseChoice));

  const note = stage >= 2
    ? "Your game is saved at the start of each stage. Continue it from the title screen."
    : "Your game starts saving once you reach stage 2.";
  centerText(note, 465, 16, "#aee6ff");
  const help = isTouch ? "Tap a button, or anywhere else to keep playing" : "UP / DOWN to choose  ·  ENTER to pick  ·  P to keep playing";
  centerText(help, 492, 16, "#cccccc");
}
