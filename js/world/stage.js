// =====================================================================
//  STAGE: the staircase, and going to the next stage
//    - After you take an upgrade from the chest (world/chest.js), a staircase
//      (S) appears next to it.
//    - Walk onto the stairs: a brand-new map, with more shrimp!
//  You keep your health, upgrades and ice cubes between stages.
//  Every new stage also saves your game (core/save.js), and reaching a
//  new best stage can unlock a new animal (player/animals.js).
//  Needs world/map.js, player/, enemies/, boss/ and world/pickups.js.
// =====================================================================

const STAGE_BANNER_TIME = 150; // frames the big "STAGE 2" title shows (2.5 seconds)
let stageBannerTime = STAGE_BANNER_TIME; // show "STAGE 1" when the game starts, too

// Put the stairs on a free floor tile right next to the chest.
function placeStairs() {
  const { col, row } = chestSpot;
  const options = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (map[row + dr] && map[row + dr][col + dc] === ".") options.push([row + dr, col + dc]);
    }
  }
  if (options.length > 0) {
    const [r, c] = randomItem(options);
    map[r][c] = "S";
  } else {
    map[row][col] = "S"; // no room? the stairs replace the chest
  }
}


// Called from core/update.js when the penguin steps on the stairs.
function goToNextStage() {
  addScore(500);
  beep("stairs");
  startStage(stage + 1);
}

// Start a stage on a brand-new map, keeping health, upgrades and ice
// cubes. (The stairs, and "Continue" on the title screen: core/save.js.)
function startStage(stageNumber) {
  stage = stageNumber;
  const bestBefore = bestStage;
  recordStage(stage);    // core/save.js: your best stage (unlocks animals)

  buildMap();            // world/map.js: brand-new level (a little bigger each stage)
  placePlayerAtStart();  // player/player.js
  spawnShrimpFromMap();  // enemies/shrimp.js: more shrimp this time!
  resetPickups();        // world/pickups.js
  iceShots.length = 0;   // player/weapons.js: clear anything still flying
  flames.length = 0;
  clearEffects();        // shared/effects.js
  resetFog();            // world/fog.js: a new map to explore

  // Keep health, upgrades and ice cubes, but start the stage fresh otherwise.
  player.hasKey = false;
  player.butterTime = 0;
  player.spicyTime = 0;
  player.skillTime = 0;
  player.invincibleTime = 0;
  setFireSound(false);
  switchWeapon(); // pick a weapon we still have (or none)
  saveCheckpoint(); // core/save.js: you can continue from here later

  stageBannerTime = STAGE_BANNER_TIME;
  if (isBossStage(stage)) {
    spawnBoss(); // boss/boss.js
    message = "BOSS STAGE! The Prawn King appears! Watch for his warnings...";
  } else {
    clearBoss();
    // List the special kinds on this stage, like "(2 mantis, 1 pistol)".
    const special = [];
    for (const kind of specialKinds()) { // enemies/kinds.js
      const n = enemies.filter(s => s.kind === kind.name).length;
      if (n > 0) special.push(n + " " + kind.name);
    }
    const urchins = map.flat().filter(tile => tile === "U").length; // world/urchins.js
    if (urchins > 0) special.push(urchins + " sea urchins");
    message = "Stage " + stage + ": " + theme.name + "! " + (theme.intro ? theme.intro + " " : "") + // world/themes.js
      enemies.length + " shrimp lurk here" + (special.length > 0 ? " (" + special.join(", ") + ")" : "") + "...";
  }

  // A new animal to play as? (player/animals.js)
  for (const id of animalsUnlockedBetween(bestBefore, bestStage)) {
    message = "NEW ANIMAL UNLOCKED: the " + ANIMALS[id].name + "! Pick it on the title screen next game.";
    const c = centerOf(player);
    celebrate(c.x, c.y, { color: "#ffd700", particles: 30, speed: 4, text: "NEW ANIMAL!", textColor: "#ffd700", beep: "upgrade" });
  }
}


// Called every frame from core/update.js.
function updateStage() {
  if (stageBannerTime > 0) stageBannerTime -= 1;
}


// ---------------------------------------------------------------------
// DRAW
// ---------------------------------------------------------------------

// The big "STAGE 2" title across the middle of the screen. Fades out at the end.
function drawStageBanner() {
  if (stageBannerTime <= 0 || gameState !== "playing") return;
  ctx.globalAlpha = Math.min(1, stageBannerTime / 30);
  ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
  ctx.fillRect(0, view.height / 2 - 45, view.width, 100);
  const bossStage = isBossStage(stage);
  ctx.fillStyle = bossStage ? "#ff5555" : "#ffd700";
  ctx.font = "bold 48px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("STAGE " + stage + (bossStage ? ": BOSS!" : ""), view.width / 2, view.height / 2 + 12);
  ctx.fillStyle = "#ffffff";
  ctx.font = "22px sans-serif";
  ctx.fillText(theme.name, view.width / 2, view.height / 2 + 44); // world/themes.js
  ctx.globalAlpha = 1;
}

// A staircase going down (tile "S"), with a glow so you notice it.
function drawStairs(x, y) {
  const glow = 0.3 + Math.sin(frameCount * 0.1) * 0.15;
  ctx.fillStyle = "rgba(255, 215, 0, " + glow + ")";
  ctx.fillRect(x, y, TILE, TILE);
  // Steps: each one a bit darker, like they go down into the dark
  const shades = ["#bdc3c7", "#95a5a6", "#707b7c", "#4d5656", "#2c3333"];
  shades.forEach((shade, i) => {
    ctx.fillStyle = shade;
    ctx.fillRect(x + 4 + i * 2, y + 4 + i * 5, TILE - 8 - i * 4, 5);
  });
}
