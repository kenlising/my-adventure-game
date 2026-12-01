// =====================================================================
//  DIFFICULTY: the game gets harder slowly, stage by stage.
//    Stages 1-4   EASY    (stage 1 is the easiest of all)
//    Stages 5-9   MEDIUM
//    Stage 10+    HARD
//  Every setting below has three numbers: [easy, medium, hard]. Stage 1
//  uses the easy number, stage 5 the medium one, stage 10 (and later)
//  the hard one. The stages in between get a number part-way between,
//  so the game ramps up smoothly instead of suddenly jumping.
//  To make the game easier or harder, change the numbers here.
// =====================================================================

const MEDIUM_STAGE = 5;
const HARD_STAGE = 10;

const DIFFICULTY = {
  shrimpCount:   [8, 18, 28],      // shrimp on the map when the stage starts
  shrimpSpeed:   [0.75, 1, 1.25],  // how fast shrimp swim (1 = normal)
  mantisWarning: [55, 35, 25],     // frames a mantis winds up before it charges (your warning!)
  mantisSpeed:   [6, 7, 8],        // how fast a mantis charges (pixels per frame)
  pistolWarning: [55, 35, 25],     // frames a pistol shrimp's claw glows before it shoots
  respawnWait:   [900, 600, 420],  // frames before a beaten shrimp comes back (15s, 10s, 7s)
  itemWait:      [0.75, 1, 1.3],   // how long items take to come back (1 = normal)
};

// How far along we are: 0 = easy (stage 1), 1 = medium (stage 5),
// 2 = hard (stage 10 and later). Stage 3, say, is 0.5: halfway to medium.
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
  return medium + (hard - medium) * (level - 1);
}

// "Easy", "Medium" or "Hard" (for the stage banner).
function difficultyName(stageNumber = stage) {
  if (stageNumber >= HARD_STAGE) return "Hard";
  if (stageNumber >= MEDIUM_STAGE) return "Medium";
  return "Easy";
}
