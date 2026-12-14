// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  PAUSE MENU: P, Esc, or the II button on phones.
//    UP / DOWN to choose, ENTER to pick. P or Esc keeps playing.
//    On phones: tap a button.
//  "Change animal": pick any animal you've freed, and carry on as it
//  (player/animals.js switchAnimal: you keep your upgrades).
//  "Save & quit": the game saves a checkpoint at the start of every
//  stage (core/save.js), so you can continue from the title screen.
// =====================================================================

// The buttons, top to bottom. label() so it can change (like "Sound: ON").
// pick() is "() => ..." so it only looks up what to do when it's picked:
// some of these live in files loaded AFTER this one (like ui/tutorial.js).
const PAUSE_OPTIONS = [
  { label: () => "Keep playing", pick: () => resumeGame() },
  { label: () => "Change animal", pick: () => openAnimalPicker() },
  { label: () => "How to play", pick: () => openTutorial() },                                // ui/tutorial.js
  { label: () => (stage >= 2 ? "Save & quit" : "Quit to title"), pick: () => saveAndQuit() }, // core/save.js
  { label: () => "Start over", pick: () => restartGame() },                                  // ui/screens.js
  { label: () => "Settings", pick: () => openSettings() },                                    // ui/settings-menu.js (sound, music...)
  { label: () => "View: " + viewName(), pick: () => toggleView() },                         // view3d/view-mode.js
];

let pauseChoice = 0; // which button is highlighted
let pickingAnimal = false; // showing the "Change animal" cards
let animalChoice = 0;      // which card is highlighted (a number into ANIMAL_ORDER)

function pauseGame(quietly = false) {
  gameState = "paused";
  pauseChoice = 0;
  pickingAnimal = false;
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
  if (pickingAnimal) {
    updateAnimalPicker();
    return;
  }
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
  const h = 34;
  const gap = 7;
  return PAUSE_OPTIONS.map((_, i) => ({ x: (view.width - w) / 2, y: 170 + i * (h + gap), w, h }));
}

function drawPauseScreen() {
  if (pickingAnimal) {
    drawAnimalPicker();
    return;
  }
  darkenScreen(0.65); // ui/screens.js
  centerText("PAUSED", 150, 48, "#ffffff", true);
  pauseButtonRects().forEach((rect, i) => drawMenuButton(rect, PAUSE_OPTIONS[i].label(), i === pauseChoice));

  const note = stage >= 2
    ? "Your game is saved at the start of each stage. Continue it from the title screen."
    : "Your game starts saving once you reach stage 2.";
  centerText(note, 480, 16, "#aee6ff");
  const help = isTouch ? "Tap a button, or anywhere else to keep playing" : "UP / DOWN to choose  ·  ENTER to pick  ·  P to keep playing";
  centerText(help, 504, 16, "#cccccc");
}


// ---------------------------------------------------------------------
// CHANGE ANIMAL
// ---------------------------------------------------------------------

function openAnimalPicker() {
  pickingAnimal = true;
  animalChoice = ANIMAL_ORDER.indexOf(player.animal);
  beep("select");
}

function updateAnimalPicker() {
  if (justPressed("escape") || justPressed("p") || justPressed("backspace")) { // back to the pause menu
    pickingAnimal = false;
    beep("select");
    return;
  }
  const count = ANIMAL_ORDER.length;
  if (justPressed("arrowleft") || justPressed("a")) {
    animalChoice = (animalChoice + count - 1) % count;
    beep("select");
  }
  if (justPressed("arrowright") || justPressed("d")) {
    animalChoice = (animalChoice + 1) % count;
    beep("select");
  }
  if (justPressed("enter") || justPressed(" ")) pickAnimal(animalChoice);
}

// Pick a card (also from a tap: input/touch.js). Locked? Nothing happens.
function pickAnimal(index) {
  animalChoice = index;
  const id = ANIMAL_ORDER[index];
  if (!isUnlocked(id)) {
    beep("bonk");
    return;
  }
  pickingAnimal = false;
  if (switchAnimal(id)) { // player/animals.js
    const c = centerOf(player);
    burst(c.x, c.y, "#ffffff", 20, 3);
    message = "You're the " + ANIMALS[id].name.toUpperCase() + " now! Your upgrades came with you.";
  }
  resumeGame();
}

function drawAnimalPicker() {
  darkenScreen(0.8); // ui/screens.js
  centerText("Change animal", 105, 36, "#ffffff", true);
  titleCardRects().forEach((rect, i) => {
    drawAnimalCard(ANIMAL_ORDER[i], rect, i === animalChoice); // ui/title.js
    if (ANIMAL_ORDER[i] !== player.animal) return;
    ctx.fillStyle = "#2ecc71"; // a little label under the animal you are now
    ctx.font = "bold 14px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("YOU", rect.x + rect.w / 2, rect.y + rect.h + 18);
  });
  drawAnimalDetails(ANIMAL_ORDER[animalChoice], ANIMAL_DETAILS_Y);
  centerText("You keep your upgrades, and the same share of your health.", 370, 16, "#aee6ff");
  const help = isTouch ? "Tap an animal to switch  ·  tap anywhere else to go back"
                       : "LEFT / RIGHT to choose  ·  ENTER to switch  ·  ESC to go back";
  centerText(help, 400, 16, "#cccccc");
}
