// =====================================================================
//  TITLE SCREEN: pick your animal, then start a new game, or continue
//  your saved game (core/save.js).
//    LEFT / RIGHT  pick an animal       ENTER / SPACE  new game
//    C             continue your saved game
//    H             how to play (ui/tutorial.js)
//  On phones: tap an animal, then tap NEW GAME, CONTINUE or HOW TO PLAY.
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
function titleCardRects() {
  const w = 190;
  const h = 192;
  const gap = 22;
  const count = ANIMAL_ORDER.length;
  const left = (view.width - (count * w + (count - 1) * gap)) / 2;
  return ANIMAL_ORDER.map((id, i) => ({ x: left + i * (w + gap), y: 145, w, h }));
}
function titleButtonRects() {
  const names = savedGame() ? ["newGame", "continue", "howTo"] : ["newGame", "howTo"];
  const gap = 16;
  const h = 48;
  const y = 462;
  const w = Math.min(280, (view.width - 40 - gap * (names.length - 1)) / names.length);
  const left = (view.width - (names.length * w + (names.length - 1) * gap)) / 2;
  const rects = {};
  names.forEach((name, i) => { rects[name] = { x: left + i * (w + gap), y, w, h }; });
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

  const save = savedGame();
  const controls = isTouch ? [
    "Left thumb: move  ·  USE: weapon  ·  SWAP: switch  ·  skill button  ·  flick buttons to aim  ·  II: pause",
    "Tap an animal, then NEW GAME" + (save ? " or CONTINUE" : ""),
  ] : [
    "Arrows/WASD: move  ·  SPACE: weapon  ·  Q: switch  ·  SHIFT: skill (hold to aim)  ·  P: pause  ·  M: sound",
    "LEFT / RIGHT: choose an animal  ·  ENTER: new game" + (save ? "  ·  C: continue" : "") + "  ·  H: how to play",
  ];
  controls.forEach((line, i) => centerText(line, 368 + i * 24, 15, "#ffffff"));

  if (highScore > 0) {
    centerText("High score: " + highScore + "   (best stage: " + bestStage + ")", 432, 17, "#f7dc6f");
  } else if (frameCount % 90 < 70) {
    // A brand-new player: point them to the guide.
    centerText("New here? " + (isTouch ? "Tap HOW TO PLAY" : "Press H") + " to learn the game!", 432, 18, "#aee6ff", true);
  }

  const buttons = titleButtonRects();
  const chosen = ANIMAL_ORDER[titleChoice];
  drawMenuButton(buttons.newGame, isUnlocked(chosen) ? "NEW GAME" : "LOCKED", frameCount % 60 < 40);
  if (buttons.continue) {
    drawMenuButton(buttons.continue, "CONTINUE: Stage " + save.stage + " · " + ANIMALS[save.animal].name, false);
  }
  drawMenuButton(buttons.howTo, "HOW TO PLAY", false);
}

// One animal's card: the animal, its name, its skill and its numbers.
// Locked animals are just a faint outline, with how to unlock them.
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
  ctx.translate(cx, y + 58);
  ctx.scale(2.4, 2.4);
  ctx.rotate(Math.sin(frameCount * 0.08) * a.waddle);
  a.drawShape(false);
  ctx.restore();

  ctx.textAlign = "center";
  if (!unlocked) {
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText("LOCKED", cx, y + 122);
    ctx.fillStyle = "#f7dc6f";
    ctx.font = "15px sans-serif";
    ctx.fillText("Free it from the Prawn", cx, y + 150);
    ctx.fillText("King's cage on stage " + a.cageStage, cx, y + 170);
    return;
  }

  ctx.fillStyle = selected ? "#ffd700" : "#ffffff";
  ctx.font = "bold 22px sans-serif";
  ctx.fillText(a.name, cx, y + 122);
  ctx.fillStyle = "#aee6ff";
  ctx.font = "bold 15px sans-serif";
  ctx.fillText("Skill: " + a.skillName, cx, y + 145);
  ctx.fillStyle = "#cccccc";
  ctx.font = "13px sans-serif";
  ctx.fillText(a.skillText, cx, y + 164);
  const pace = a.speed < 2.9 ? "slow" : a.speed > 3.2 ? "fast" : "normal speed";
  ctx.fillText("Health " + a.maxHp + "  ·  " + pace, cx, y + 182);
}
