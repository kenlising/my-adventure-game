// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  TITLE SCREEN: pick your animal, then start a new game, or continue
//  your saved game (core/save.js).
//    LEFT / RIGHT  pick an animal       ENTER / SPACE  new game
//    C             continue your saved game
//    H             how to play (ui/tutorial.js)
//    E             Endless mode, once you've won (core/endless.js)
//    V             2D or 3D view (view3d/view-mode.js; V works any time)
//    O             settings (ui/settings-menu.js)
//    T             trophies (ui/achievements.js)
//  On phones: tap an animal, then tap NEW GAME, CONTINUE, HOW TO PLAY or VIEW.
//  Locked animals show how to unlock them (player/animals.js).
// =====================================================================

let titleChoice = 0; // which animal card is highlighted (a number into ANIMAL_ORDER)

// At the start, be the animal you picked last time. (This matters when
// "play again" skips the title screen.)
becomeAnimal(rememberedAnimal()); // core/save.js
titleChoice = ANIMAL_ORDER.indexOf(player.animal);
if (gameState === "playing") showStageBanner(); // "play again" skipped this screen: show "STAGE 1"

// Called every frame while on the title screen (from core/update.js).
function updateTitle() {
  if (justPressed("arrowleft") || justPressed("a")) moveTitleChoice(-1);
  if (justPressed("arrowright") || justPressed("d")) moveTitleChoice(1);
  if (justPressed("h")) {
    openTutorial(); // ui/tutorial.js
    return;
  }
  if (justPressed("o")) return openSettings(); // ui/settings-menu.js
  if (justPressed("t")) return openTrophies(); // ui/achievements.js
  if (justPressed("e") && hasWon()) {
    startEndless(ANIMAL_ORDER[titleChoice]); // core/endless.js
    return;
  }
  if (justPressed("c") && savedGame()) {
    continueSavedGame(); // core/save.js
    return;
  }
  if (justPressed("enter") || justPressed(" ")) {
    const id = ANIMAL_ORDER[titleChoice];
    if (isUnlocked(id)) startNewGame(id); // ui/screens.js
    else beep("bonk");                   // locked!
  }
}

function moveTitleChoice(step) {
  const count = ANIMAL_ORDER.length;
  titleChoice = (titleChoice + step + count) % count;
  beep("select");
}

// Where things are on the title screen (used to draw them, and by
// input/touch.js to know what you tapped).
// (The pause menu's "Change animal" uses the same cards: ui/pause.js.)
function titleCardRects() {
  const count = ANIMAL_ORDER.length;
  const gap = 12;
  const w = Math.min(124, (view.width - 30 - gap * (count - 1)) / count); // narrower if the screen is
  const h = 116;
  const left = (view.width - (count * w + (count - 1) * gap)) / 2;
  return ANIMAL_ORDER.map((id, i) => ({ x: left + i * (w + gap), y: 142, w, h }));
}
const ANIMAL_DETAILS_Y = 302; // where the chosen animal's details go, under the cards
function titleButtonRects() {
  const names = ["newGame"];
  if (savedGame()) names.push("continue");
  if (hasWon()) names.push("endless"); // core/endless.js: unlocked by winning
  names.push("howTo", "view");
  const gap = 16;
  const h = 48;
  const y = 462;
  const w = Math.min(280, (view.width - 40 - gap * (names.length - 1)) / names.length);
  const left = (view.width - (names.length * w + (names.length - 1) * gap)) / 2;
  const rects = {};
  names.forEach((name, i) => { rects[name] = { x: left + i * (w + gap), y, w, h }; });
  // A second, smaller row underneath.
  const small = 170;
  rects.settings = { x: view.width / 2 - small - gap / 2, y: y + h + 10, w: small, h: 32 };
  rects.trophies = { x: view.width / 2 + gap / 2, y: y + h + 10, w: small, h: 32 };
  return rects;
}


// ---------------------------------------------------------------------
// DRAW
// ---------------------------------------------------------------------

function drawTitleScreen() {
  darkenScreen(0.75); // ui/screens.js
  centerText(GAME_TITLE, 78, 48, "#ffd700", true);
  centerText("Choose your animal", 122, 18, "#cccccc");

  titleCardRects().forEach((rect, i) => drawAnimalCard(ANIMAL_ORDER[i], rect, i === titleChoice));
  drawAnimalDetails(ANIMAL_ORDER[titleChoice], ANIMAL_DETAILS_Y);

  const save = savedGame();
  const controls = isTouch ? [
    "Left thumb: move  ·  USE: weapon / bop  ·  SWAP: switch  ·  skill button  ·  flick buttons to aim  ·  II: pause",
    "Tap an animal, then NEW GAME" + (save ? " or CONTINUE" : ""),
  ] : [
    "Arrows/WASD: move  ·  Mouse: aim  ·  SPACE / click: weapon / bop  ·  Q: switch  ·  SHIFT: skill (hold to aim)  ·  P: pause  ·  M: sound",
    "LEFT / RIGHT: choose an animal  ·  ENTER: new game" + (save ? "  ·  C: continue" : "") + (hasWon() ? "  ·  E: endless" : "") + "  ·  H: guide  ·  V: 3D  ·  O: settings  ·  T: trophies",
  ];
  controls.forEach((line, i) => centerText(line, 368 + i * 24, 15, "#ffffff"));

  if (highScore > 0) {
    centerText("High score: " + highScore + "   (best stage: " + bestStage + ")" +
               (bestEndless > 0 ? "   ·   Endless best: stage " + bestEndless : ""), 432, 17, "#f7dc6f");
  } else if (frameCount % 90 < 70) {
    // A brand-new player: point them to the guide.
    centerText("New here? " + (isTouch ? "Tap HOW TO PLAY" : "Press H") + " to learn the game!", 432, 18, "#aee6ff", true);
  }

  const buttons = titleButtonRects();
  const chosen = ANIMAL_ORDER[titleChoice];
  drawMenuButton(buttons.newGame, isUnlocked(chosen) ? "NEW GAME" : "LOCKED", frameCount % 60 < 40);
  if (buttons.continue) {
    drawMenuButton(buttons.continue, "CONTINUE: Stage " + save.stage + (save.endless ? " Endless" : "") + " · " + ANIMALS[save.animal].name, false);
  }
  if (buttons.endless) drawMenuButton(buttons.endless, "ENDLESS", false);
  drawMenuButton(buttons.howTo, "HOW TO PLAY", false);
  drawMenuButton(buttons.view, viewButtonLabel(), false);
  drawMenuButton(buttons.settings, "SETTINGS", false);
  drawMenuButton(buttons.trophies, "TROPHIES " + earnedTrophies.size + "/" + TROPHIES.length, false); // ui/achievements.js
  centerText("© 2026 " + GAME_AUTHOR + "  ·  All rights reserved", view.height - 6, 11, "#888888");
}

// One animal's card: the animal and its name. Locked animals are just a
// faint outline. (The chosen one's details go underneath: drawAnimalDetails.)
function drawAnimalCard(id, rect, selected) {
  const a = ANIMALS[id];
  const unlocked = isUnlocked(id);
  const cx = rect.x + rect.w / 2;
  const y = selected ? rect.y - 6 : rect.y; // the selected card pops up a little

  ctx.fillStyle = selected ? "#3d3420" : unlocked ? "#222222" : "#151515";
  ctx.fillRect(rect.x, y, rect.w, rect.h);
  ctx.strokeStyle = selected ? "#ffd700" : "#555555";
  ctx.lineWidth = selected ? 3 : 1;
  ctx.strokeRect(rect.x, y, rect.w, rect.h);

  // The animal, big, rocking gently (faint if it's locked)
  ctx.save();
  ctx.globalAlpha = unlocked ? 1 : 0.18;
  ctx.translate(cx, y + 50);
  const size = 2 * Math.min(1, rect.w / 110);
  ctx.scale(size, size);
  ctx.rotate(Math.sin(frameCount * 0.08) * a.waddle);
  a.drawShape(false);
  ctx.restore();

  ctx.textAlign = "center";
  ctx.fillStyle = !unlocked ? "#888888" : selected ? "#ffd700" : "#ffffff";
  ctx.font = "bold " + Math.round(Math.min(17, rect.w / 6.5)) + "px sans-serif";
  ctx.fillText(unlocked ? a.name : "LOCKED", cx, y + 100);
}

// The chosen animal's skill and numbers, or how to unlock it.
function drawAnimalDetails(id, y) {
  const a = ANIMALS[id];
  if (!isUnlocked(id)) {
    centerText(a.name + ": LOCKED", y, 19, "#ffffff", true);
    centerText(a.winReward ? "Beat the final boss on stage 15 to unlock it!"
                           : "Free it from its cage on stage " + a.cageStage + "!", y + 26, 16, "#f7dc6f");
    return;
  }
  const pace = a.speed < 2.9 ? "slow" : a.speed > 3.2 ? "fast" : "normal speed";
  centerText(a.name + "  ·  Skill: " + a.skillName + "  ·  Health " + a.maxHp + "  ·  " + pace, y, 19, "#aee6ff", true);
  centerText(a.skillText, y + 26, 16, "#cccccc");
}

// The view button: which view you have, or that 3D is on its way.
function viewButtonLabel() {
  return "VIEW: " + viewName(); // view3d/view-mode.js
}
