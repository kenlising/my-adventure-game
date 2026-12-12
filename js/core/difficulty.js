// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  DIFFICULTY: the game gets harder slowly, stage by stage.
//    Stages 1-5   EASY    (stage 1 is the easiest of all)
//    Stages 6-10  MEDIUM  (after you beat the first boss, on stage 5)
//    Stages 11-15 HARD    (after you beat the second boss, on stage 10)
//    Stage 16+    ENDLESS (core/endless.js): a little harder every stage,
//                 up to a limit (ENDLESS_RAMP)
//  Every setting below has three numbers: [easy, medium, hard]. Stage 1
//  uses the easy number, stage 6 the medium one, stage 11 (and later)
//  the hard one. The stages in between get a number part-way between,
//  so the game ramps up smoothly instead of suddenly jumping.
//  To make the game easier or harder, change the numbers here.
// =====================================================================

const MEDIUM_STAGE = 6;  // right after the first boss
const HARD_STAGE = 11;   // right after the second boss

const DIFFICULTY = {
  shrimpCount:   [8, 18, 28],      // shrimp on the map when the stage starts
  shrimpSpeed:   [0.75, 1, 1.25],  // how fast shrimp swim (1 = normal)
  mantisWarning: [55, 35, 25],     // frames a mantis winds up before it charges (your warning!)
  mantisSpeed:   [6, 7, 8],        // how fast a mantis charges (pixels per frame)
  pistolWarning: [55, 35, 25],     // frames a pistol shrimp's claw glows before it shoots
  respawnWait:   [900, 600, 420],  // frames before a beaten shrimp comes back (15s, 10s, 7s)
  itemWait:      [0.75, 1, 1.3],   // how long items take to come back (1 = normal)
  // Shrimp noticing and chasing you (enemies/notice.js): gentle at first.
  noticeRange:   [80, 112, 150],   // how close you can get before a shrimp notices you (pixels: 2.5, 3.5, almost 5 tiles)
  noticeWarning: [50, 38, 28],     // frames its "!" shows before it chases (your warning)
  chaseTime:     [120, 210, 300],  // the longest a chase lasts (2s, 3.5s, 5s)
  chaseBoost:    [1, 1.1, 1.2],    // how much faster than patrolling it chases (easy: no faster)
  noticeRest:    [360, 240, 150],  // frames of calm after a chase before it can notice you again (6s, 4s, 2.5s)
};

// ENDLESS (past stage 15): each stage adds "step" to the hard number,
// but never past "limit". [step, limit] for each setting.
const ENDLESS_AFTER = 15;
const ENDLESS_RAMP = {
  shrimpCount:   [1, 30],      // one more shrimp each stage (world/map.js allows 30 at most)
  shrimpSpeed:   [0.03, 1.6],
  mantisWarning: [-1, 15],     // shorter warnings...
  mantisSpeed:   [0.15, 10],
  pistolWarning: [-1, 15],
  respawnWait:   [-15, 240],   // ...and shrimp come back sooner
  itemWait:      [0.03, 1.7],
  noticeRange:   [2, 192],     // shrimp notice you from further away,
  noticeWarning: [-0.5, 20],   // warn you a little quicker,
  chaseTime:     [6, 420],     // chase you for longer,
  chaseBoost:    [0.01, 1.35], // a little faster (never faster than CHASE_SPEED_MAX, though),
  noticeRest:    [-5, 90],     // and calm down for less time
};

// How far along we are: 0 = easy (stage 1), 1 = medium (stage 6),
// 2 = hard (stage 11 and later). Stage 3, say, is 0.4: part-way to medium.
function difficultyLevel(stageNumber = stage) {
  if (stageNumber >= HARD_STAGE) return 2;
  if (stageNumber >= MEDIUM_STAGE) return 1 + (stageNumber - MEDIUM_STAGE) / (HARD_STAGE - MEDIUM_STAGE);
  return Math.max(0, (stageNumber - 1) / (MEDIUM_STAGE - 1));
}

// This stage's number for one setting, like difficulty("shrimpSpeed").
function difficulty(name, stageNumber = stage) {
  const [easy, medium, hard] = DIFFICULTY[name];
  const level = difficultyLevel(stageNumber);
  if (level <= 1) return easy + (medium - easy) * level;
  if (stageNumber <= ENDLESS_AFTER) return medium + (hard - medium) * (level - 1);
  const [step, limit] = ENDLESS_RAMP[name];
  const value = hard + step * (stageNumber - ENDLESS_AFTER);
  return step > 0 ? Math.min(limit, value) : Math.max(limit, value);
}

// "Easy", "Medium" or "Hard" (for the stage banner).
function difficultyName(stageNumber = stage) {
  if (stageNumber > ENDLESS_AFTER) return "Endless";
  if (stageNumber >= HARD_STAGE) return "Hard";
  if (stageNumber >= MEDIUM_STAGE) return "Medium";
  return "Easy";
}
