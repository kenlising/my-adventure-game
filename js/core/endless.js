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
//    - every other stage has a random TWIST (STAGE_TWISTS below), never
//      the same one twice in a row, and taking its stairs is worth a bonus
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

// ---------------------------------------------------------------------
// TWISTS: each Endless stage (not the boss ones) changes one rule.
// ---------------------------------------------------------------------
const STAGE_TWISTS = {
  dark:    { name: "DARK WATERS",  color: "#aee6ff", text: "The whole stage is dark! Shrimp could be anywhere..." },
  frenzy:  { name: "FRENZY",       color: "#ff7675", text: "Shrimp swim faster, but items come back twice as fast!" },
  armored: { name: "ARMORED",      color: "#c8d6e5", text: "Every shrimp takes one extra hit!" },
  lucky:   { name: "LUCKY WATERS", color: "#55efc4", text: "More fish snacks, and items come back sooner!" },
};
const TWIST_BONUS = 250;    // extra points for taking the stairs on a twist stage
const FRENZY_SPEED = 1.25;  // shrimp swim 25% faster
const stageTwists = {};     // stage -> twist id (remembered, so a stage keeps its twist)

// This stage's twist (an id like "dark"), or null: only in Endless mode,
// past stage 15, and never on a boss stage.
function twistFor(stageNumber = stage) {
  if (!endlessMode || stageNumber <= FINAL_STAGE || isBossStage(stageNumber)) return null; // world/stage.js, world/map.js
  if (!stageTwists[stageNumber]) {
    const last = stageTwists[stageNumber - 1];
    stageTwists[stageNumber] = randomItem(Object.keys(STAGE_TWISTS).filter(id => id !== last));
  }
  return stageTwists[stageNumber];
}

function hasTwist(id) {
  return twistFor() === id;
}

// The new map is built: put this stage's twist in place (world/stage.js).
function applyStageTwist() {
  if (hasTwist("dark")) {
    // The whole map is one big dark room (world/rooms.js), announced by the twist instead.
    // (a bit past the edges, so the rock around the map is dark too)
    const edge = 20;
    darkRooms.push({ x: -edge, y: -edge, w: map[0].length + edge * 2, h: map.length + edge * 2, announced: true });
  }
}

// How the twists change the rules (asked by the code that uses them).
function twistShrimpSpeed() { return hasTwist("frenzy") ? FRENZY_SPEED : 1; }               // enemies/shrimp.js
function twistExtraHp()     { return hasTwist("armored") ? 1 : 0; }                         // enemies/shrimp.js
function twistItemWait()    { return hasTwist("frenzy") ? 0.5 : hasTwist("lucky") ? 0.6 : 1; } // world/pickups.js
function twistSnackChance() { return hasTwist("lucky") ? 2 : 1; }                           // world/snacks.js

// "Play again" after an Endless game over keeps it Endless (ui/screens.js).
if (typeof location !== "undefined" && /[?&]endless(&|$)/.test(String(location.search)) && readStorage(WON_KEY) === "1") {
  endlessMode = true;
}
