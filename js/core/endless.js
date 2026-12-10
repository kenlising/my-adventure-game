// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  ENDLESS MODE: once you've won (beaten the Lobster Emperor on stage
//  15), the adventure can go on forever. How far can you get?
//    - On the victory screen: KEEP GOING carries on to stage 16 with
//      your animal, upgrades and score.
//    - On the title screen: ENDLESS (or E) starts a new run where stage
//      15 isn't the end.
//  Past stage 15:
//    - every stage is a little harder (core/difficulty.js: ENDLESS_RAMP)
//    - every 5th stage, a boss picked at random (never the same one twice
//      in a row), a bit tougher each time (boss/boss.js)
//    - stages ending in 3 and 8 have a giant mini boss (world/map.js)
//  Your best Endless stage is remembered (penguinBestEndless), and a
//  saved game remembers that it's an Endless run (core/save.js).
//  Loaded early (right after core/save.js), because the stage banner
//  needs endlessMode while the page is still loading.
// =====================================================================

const WON_KEY = "penguinWon";
const ENDLESS_TOUGHER = 0.2; // each time a boss comes back, it has 20% more health

let endlessMode = false; // is this run an Endless one?
let bestEndless = safeWholeNumber(readStorage("penguinBestEndless")); // core/save.js

// Have you ever beaten the game? (Endless mode unlocks then.) Players who
// won before Endless mode existed have the orca, the winner's prize.
function hasWon() {
  return readStorage(WON_KEY) === "1" || ANIMAL_ORDER.some(id => ANIMALS[id].winReward && isUnlocked(id));
}

// Remember that you've won (ui/screens.js winGame).
function rememberWin() {
  writeStorage(WON_KEY, "1");
}

// Your best stage in Endless mode (from world/stage.js, every stage).
function recordEndless(stageNumber) {
  if (!endlessMode || stageNumber <= bestEndless) return;
  bestEndless = stageNumber;
  writeStorage("penguinBestEndless", bestEndless);
}

// The title screen: start a new Endless run (E, or the ENDLESS button).
function startEndless(animalId) {
  if (!hasWon() || !isUnlocked(animalId)) {
    beep("bonk");
    return;
  }
  endlessMode = true;
  rememberWin(); // (for players who won before Endless mode existed)
  startNewGame(animalId); // ui/screens.js
  message = "ENDLESS MODE! Stage 15 isn't the end this time... how far can you go?";
}

// The victory screen: KEEP GOING, on to stage 16.
function keepGoingEndless() {
  endlessMode = true;
  gameState = "playing";
  goToNextStage(); // world/stage.js
  message = "ENDLESS MODE! The stages never end, and they keep getting harder. A boss every 5 stages!";
}

// How much tougher bosses are on this stage: 1 = normal. Stage 20's boss
// is 20% tougher, stage 25's 40%, and so on.
function bossToughness(stageNumber) {
  if (stageNumber <= FINAL_STAGE) return 1; // world/stage.js
  return 1 + ENDLESS_TOUGHER * Math.floor((stageNumber - FINAL_STAGE) / BOSS_EVERY); // world/map.js
}

// "Play again" after an Endless game over keeps it Endless (ui/screens.js).
if (typeof location !== "undefined" && /[?&]endless(&|$)/.test(String(location.search)) && readStorage(WON_KEY) === "1") {
  endlessMode = true;
}
