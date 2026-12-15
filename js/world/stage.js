// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  STAGE: the staircase, and going to the next stage
//    - After you take an upgrade from the chest (world/chest.js), a staircase
//      (S) appears next to it.
//    - Walk onto the stairs: a brand-new map, with more shrimp!
//  You keep your health, upgrades and ice cubes between stages.
//  Every new stage also saves your game (core/save.js). On some boss
//  stages, an animal waits in a cage for you to free (boss/cage.js).
//  Needs world/map.js, player/, enemies/, boss/ and world/pickups.js.
// =====================================================================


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


const FINAL_STAGE = 15; // beat the boss here (the Lobster Emperor) and you WIN

// Is this the last stage? (Not in Endless mode: core/endless.js.)
function isFinalStage(stageNumber = stage) {
  return !endlessMode && stageNumber >= FINAL_STAGE;
}

// Called from core/update.js when the penguin steps on the stairs.
function goToNextStage() {
  goalAtStairs(); // world/goals.js: "don't get hurt" and the like are done now
  addScore(500);
  if (twistFor()) {
    addScore(TWIST_BONUS); // core/endless.js: a twist stage is worth more
    stats.twists += 1;
  }
  beep("stairs");
  startStage(stage + 1);
}

// Start a stage on a brand-new map, keeping health, upgrades and ice
// cubes. (The stairs, and "Continue" on the title screen: core/save.js.)
function startStage(stageNumber) {
  stage = stageNumber;
  recordStage(stage);    // core/save.js: your best stage
  recordEndless(stage);  // core/endless.js: your best Endless stage

  buildMap();            // world/map.js: brand-new level (a little bigger each stage)
  applyStageTwist();     // core/endless.js: Endless mode's twist (a dark stage...)
  placePlayerAtStart();  // player/player.js
  spawnShrimpFromMap();  // enemies/shrimp.js: more shrimp this time!
  spawnMiniBoss();       // enemies/giants.js: on stages 8 and 13
  resetPickups();        // world/pickups.js
  iceShots.length = 0;
  waves.length = 0;      // player/orca.js   // player/weapons.js: clear anything still flying
  flames.length = 0;
  clearEffects();        // shared/effects.js
  clearSnacks();         // world/snacks.js
  resetStreak();         // enemies/combat.js
  resetFog();            // world/fog.js: a new map to explore

  // Keep health, upgrades and ice cubes, but start the stage fresh otherwise.
  player.hasKey = false;
  player.butterTime = 0;
  player.spicyTime = 0;
  player.skillTime = 0;
  player.invincibleTime = 0;
  player.hurtThisStage = false; // (the "Untouchable" trophy: ui/achievements.js)
  clearPower();   // player/octopus.js: copied powers don't carry over
  setFireSound(false);
  switchWeapon(); // pick a weapon we still have (or none)
  if (player.stageHeal > 0 && player.hp < player.maxHp) { // Snack Pack (world/chest.js)
    player.hp = Math.min(player.maxHp, player.hp + player.stageHeal);
  }
  setUpCage();      // boss/cage.js: a caged animal to free, on some stages
  saveCheckpoint(); // core/save.js: you can continue from here later

  showStageBanner();
  pickStageGoal();     // world/goals.js: a side goal (its banner comes after the stage's)
  placeSidekick();     // player/sidekick.js: your sidekick comes along
  startStageLessons(); // ui/lessons.js: explain what's new on this stage
  if (isBossStage(stage)) {
    spawnBoss(); // boss/boss.js
    message = (isFinalStage() ? "FINAL BOSS! " : "BOSS STAGE! ") + "The " + titleCase(bossType().name) + // boss/boss.js
      " appears! Watch for the warnings..." +
      (cagedAnimal ? " There's a " + ANIMALS[cagedAnimal].name.toUpperCase() + " locked in a cage!" : ""); // boss/cage.js
  } else {
    clearBoss();
    // List the special kinds on this stage, like "(2 mantis, 1 pistol)".
    const special = [];
    for (const kind of specialKinds()) { // enemies/kinds.js
      const n = enemies.filter(s => s.kind === kind.name).length;
      if (n > 0 && !kind.miniBoss) special.push(n + " " + kind.name);
    }
    const giant = liveMiniBoss(); // enemies/giants.js
    if (giant) special.push("and a " + kindOf(giant).label + "!");
    const champions = enemies.filter(s => s.champion).length; // enemies/champions.js
    if (champions > 0) special.push(champions + " glowing champion" + (champions > 1 ? "s" : ""));
    const urchins = map.flat().filter(tile => tile === "U").length; // world/urchins.js
    if (urchins > 0) special.push(urchins + " sea urchins");
    const twist = twistFor() ? STAGE_TWISTS[twistFor()] : null; // core/endless.js
    message = (twist ? "TWIST: " + twist.name + "! " + twist.text + " " : "") +
      "Stage " + stage + ": " + theme.name + "! " + (theme.intro ? theme.intro + " " : "") + // world/themes.js
      enemies.length + " shrimp lurk here" + (special.length > 0 ? " (" + special.join(", ") + ")" : "") + "...";
  }
}


// The big "STAGE 2" banner, with the theme and how hard it is. (ui/banner.js)
function showStageBanner() {
  const bossStage = isBossStage(stage);
  clearBanners();
  showBanner("STAGE " + stage + (isFinalStage() ? ": FINAL BOSS!" : bossStage ? ": BOSS!" : miniBossFor(stage) ? ": MINI BOSS!" : ""),
             theme.name + "  ·  " + difficultyName() + (twistFor() ? "  ·  " + STAGE_TWISTS[twistFor()].name : ""), // world/themes.js, core/difficulty.js, core/endless.js
             bossStage ? "#ff5555" : "#ffd700", { now: true });
}


// ---------------------------------------------------------------------
// DRAW
// ---------------------------------------------------------------------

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
