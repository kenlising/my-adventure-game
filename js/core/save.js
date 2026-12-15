// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  SAVE: everything the game keeps in the browser between visits
//  ("localStorage"):
//    penguinHighScore, penguinBestStage - your records (the best stage
//                                         also unlocks new animals)
//    penguinAnimal                      - the animal you picked last time
//    penguinFreed                       - the animals you've freed from cages
//    penguinLessons                     - the first-time lessons you've seen
//    penguinSave                        - your saved game, to continue later
//
//  HOW SAVING WORKS: at the start of every stage (from stage 2), the game
//  saves a CHECKPOINT: your animal, stage, score, health, upgrades and
//  ice cubes. "Continue" on the title screen starts that stage again on
//  a fresh map. (Not mid-stage: then you could open the same chest, save,
//  load, and open it again forever.) Game over deletes the save.
//
//  PRIVACY: all of it stays on this device. Nothing is ever sent anywhere.
//  SECURITY: anyone using the browser can change saved data, so
//  everything we load is checked, and anything odd is thrown away.
// =====================================================================

const SAVE_KEY = "penguinSave";

// Reading and writing can fail (private browsing, storage full, turned
// off), so we try, and carry on without saving if it doesn't work.
function readStorage(key) {
  try { return localStorage.getItem(key); } catch (e) { return null; }
}
function writeStorage(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch (e) {}
}

// Only accept a sensible whole number (anything else counts as 0).
function safeWholeNumber(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > 1e9) return 0;
  return Math.floor(n);
}

// Only accept a number between min and max (anything else: the fallback).
function safeNumber(value, min, max, fallback) {
  const n = Number(value);
  return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
}


// ---------------------------------------------------------------------
// RECORDS: high score and best stage
// ---------------------------------------------------------------------

let highScore = safeWholeNumber(readStorage("penguinHighScore"));
let bestStage = safeWholeNumber(readStorage("penguinBestStage"));
let newRecord = false; // did this game beat the high score?

// Called at game over (ui/screens.js).
function saveHighScore() {
  newRecord = score > highScore;
  highScore = Math.max(highScore, score);
  recordStage(stage);
  writeStorage("penguinHighScore", highScore);
}

// Reaching a stage counts toward your best stage straight away (that's
// what unlocks animals), not just at game over.
function recordStage(stageNumber) {
  if (stageNumber <= bestStage) return;
  bestStage = stageNumber;
  writeStorage("penguinBestStage", bestStage);
}


// ---------------------------------------------------------------------
// FREED ANIMALS: the ones you've set free from the Prawn King's cages
// (boss/cage.js), as a list of ids like "seal,puffin".
// ---------------------------------------------------------------------

let freedAnimals = readFreedAnimals();

function readFreedAnimals() {
  const saved = readStorage("penguinFreed");
  if (saved === null) {
    // The first time with cages: before them, reaching stage 5 or 10 was
    // enough, so anyone who already had an animal that way keeps it.
    const kept = [];
    if (bestStage >= 5) kept.push("seal");
    if (bestStage >= 10) kept.push("puffin");
    writeStorage("penguinFreed", kept.join(","));
    return kept;
  }
  // Only short, plain names (player/animals.js checks they're real animals).
  return saved.split(",").filter(id => /^[a-z]{1,20}$/.test(id)).slice(0, 20);
}

function freeAnimal(id) {
  if (freedAnimals.includes(id)) return;
  freedAnimals.push(id);
  writeStorage("penguinFreed", freedAnimals.join(","));
}


// ---------------------------------------------------------------------
// LESSONS: the quick how-to-play pages shown the first time something
// happens (ui/tutorial.js). Remembered, so each one only shows once.
// ---------------------------------------------------------------------

let seenLessons = (readStorage("penguinLessons") || "").split(",")
  .filter(id => /^[a-z]{1,20}$/.test(id)).slice(0, 50); // only short, plain names

function markLessonSeen(id) {
  if (seenLessons.includes(id)) return;
  seenLessons.push(id);
  writeStorage("penguinLessons", seenLessons.join(","));
}


// ---------------------------------------------------------------------
// WHICH ANIMAL YOU PICKED (so "play again" keeps it)
// ---------------------------------------------------------------------

function rememberedAnimal() {
  const id = readStorage("penguinAnimal");
  return isUnlocked(id) ? id : ANIMAL_ORDER[0]; // player/animals.js
}
function rememberAnimal(id) {
  writeStorage("penguinAnimal", id);
}


// ---------------------------------------------------------------------
// THE SAVED GAME (a checkpoint at the start of a stage)
// ---------------------------------------------------------------------

let saveIsFromThisGame = false; // only delete the save at game over if it's ours

// Called at the start of every stage (world/stage.js).
function saveCheckpoint() {
  if (stage < 2) return; // nothing worth continuing on stage 1
  const checkpoint = {
    stage, score, animal: player.animal,
    hp: player.hp, maxHp: player.maxHp, speed: player.speed,
    skillCooldownMax: player.skillCooldownMax,
    chiliDuration: player.chiliDuration, butterDuration: player.butterDuration,
    iceCubes: player.iceCubes,
    icePierce: player.icePierce, freezeBonus: player.freezeBonus, bopDamage: player.bopDamage,
    pickupReach: player.pickupReach, thorns: player.thorns, stageHeal: player.stageHeal,
    shield: player.shield, pearls, pearlProgress,
    stats: { ...stats },
    endless: endlessMode, // core/endless.js
  };
  writeStorage(SAVE_KEY, JSON.stringify(checkpoint));
  saveIsFromThisGame = true;
  savedGameCache = undefined; // read it fresh next time
}

// Game over: this game's save is finished with.
function deleteSave() {
  if (!saveIsFromThisGame) return; // a new game that never got to stage 2 keeps the old save
  writeStorage(SAVE_KEY, null);
  savedGameCache = undefined;
}

// The saved game, checked and cleaned up, or null if there isn't a good one.
// (Remembered after the first look, so the title screen can ask every frame.)
let savedGameCache;
function savedGame() {
  if (savedGameCache === undefined) savedGameCache = readSavedGame();
  return savedGameCache;
}

function readSavedGame() {
  let data;
  try { data = JSON.parse(readStorage(SAVE_KEY)); } catch (e) { return null; }
  if (!data || typeof data !== "object") return null;

  // Only a real animal you've unlocked (player/animals.js), checked BEFORE
  // we look it up, so a strange name can't reach anything else.
  if (!isUnlocked(data.animal)) return null;
  const a = ANIMALS[data.animal];
  const savedStage = safeWholeNumber(data.stage);
  if (savedStage < 2 || savedStage > 999) return null;

  const maxHp = Math.floor(safeNumber(data.maxHp, 1, 20, a.maxHp));
  const stats = {};
  for (const key of ["cooked", "buttered", "eaten", "combos", "bosses", "frames", "bestStreak", "beaten", "snacks", "twists", "bought", "champions", "goals"]) {
    stats[key] = safeWholeNumber(data.stats && data.stats[key]);
  }
  return {
    stage: savedStage,
    score: safeWholeNumber(data.score),
    animal: data.animal,
    maxHp,
    hp: clamp(Math.floor(safeNumber(data.hp, 1, maxHp, maxHp)), 1, maxHp),
    speed: safeNumber(data.speed, 1, 6, a.speed),
    skillCooldownMax: safeNumber(data.skillCooldownMax, 60, 900, a.skillCooldown),
    chiliDuration: safeNumber(data.chiliDuration, 60, 6000, 480),
    butterDuration: safeNumber(data.butterDuration, 60, 6000, 600),
    iceCubes: Math.min(999, safeWholeNumber(data.iceCubes)),
    // The newer upgrades (world/chest.js), each within its limit.
    icePierce: Math.floor(safeNumber(data.icePierce, 0, 2, 0)),
    freezeBonus: safeNumber(data.freezeBonus, 0, 240, 0),
    bopDamage: Math.floor(safeNumber(data.bopDamage, 1, 2, 1)),
    pickupReach: safeNumber(data.pickupReach, 0, 32, 0),
    thorns: Math.floor(safeNumber(data.thorns, 0, 1, 0)),
    stageHeal: Math.floor(safeNumber(data.stageHeal, 0, 2, 0)),
    shield: Math.floor(safeNumber(data.shield, 0, 1, 0)),
    pearls: Math.min(9999, safeWholeNumber(data.pearls)),
    pearlProgress: Math.min(PEARL_POINTS - 1, safeWholeNumber(data.pearlProgress)),
    stats,
    endless: data.endless === true,
  };
}

// "Continue" on the title screen: become the saved animal with everything
// it had, and start the saved stage on a fresh map.
function continueSavedGame() {
  const save = savedGame();
  if (!save) return;
  becomeAnimal(save.animal); // player/animals.js
  for (const key of ["hp", "maxHp", "speed", "skillCooldownMax", "chiliDuration", "butterDuration", "iceCubes",
                     "icePierce", "freezeBonus", "bopDamage", "pickupReach", "thorns", "stageHeal", "shield"]) {
    player[key] = save[key];
  }
  score = save.score;
  pearls = save.pearls;               // ui/shop.js
  pearlProgress = save.pearlProgress;
  Object.assign(stats, save.stats);
  endlessMode = save.endless; // core/endless.js
  saveIsFromThisGame = true;
  startStage(save.stage); // world/stage.js
  gameState = "playing";
  beep("select");
}

// "Save & quit" in the pause menu: the checkpoint is already saved (from
// the start of this stage), so just go back to the title screen.
function saveAndQuit() {
  reloadPage(); // ui/screens.js: reload the page, without "?play"
}
