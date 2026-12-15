// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  SIDE GOALS: from stage 2, every stage (not the boss stages) has one
//  extra thing to try, shown at the top left. Do it, and you get
//  +300 points and +1 health. It's never needed to finish the stage.
//  Some are done the moment you do them ("beat 6 shrimp"); others are
//  checked when you take the stairs ("don't get hurt").
//  To add one: a line in GOALS, with:
//    id         a name
//    text(g)    what to do (g = this stage's goal, with its numbers)
//    canPick()  (optional) only picked when this says true
//    setUp(g)   (optional) work out its numbers when the stage starts
//    progress(g) and target   done when progress reaches target...
//    failed(g)                ...or missed when this says true...
//    atStairs                 ...done when you take the stairs, if not missed
// =====================================================================

const GOAL_FIRST_STAGE = 2;
const GOAL_POINTS = 300;
const GOAL_HEAL = 1;

const GOALS = [
  { id: "nohurt", text: () => "Don't get hurt", atStairs: true,
    failed: () => player.hurtThisStage },
  { id: "beat", text: g => "Beat " + g.target + " shrimp",
    setUp: g => { g.start = stats.beaten; g.target = Math.min(12, 4 + Math.floor(stage / 3)); },
    progress: g => stats.beaten - g.start },
  { id: "combo", text: g => "Pull off " + g.target + " combos", canPick: () => stage >= 3,
    setUp: g => { g.start = stats.combos; g.target = 2; },
    progress: g => stats.combos - g.start },
  { id: "streak", text: () => "Reach a x2 streak", target: 1,
    progress: () => (streakMultiplier() >= 2 ? 1 : 0) }, // enemies/combat.js
  { id: "noheal", text: () => "Pick UPGRADE at the chest, not HEAL", atStairs: true,
    failed: g => g.healed },
  { id: "secret", text: () => "Find the secret room", target: 1, canPick: () => hiddenTiles.size > 0, // world/rooms.js
    progress: () => (hiddenTiles.size === 0 ? 1 : 0) },
  { id: "fast", text: g => "Take the stairs within " + formatTime(g.limit), atStairs: true, // ui/screens.js
    setUp: g => { g.startFrame = stats.frames; g.limit = Math.min(240, 150 + stage * 5) * 60; },
    failed: g => stats.frames - g.startFrame > g.limit },
];

let stageGoal = null; // this stage's goal: { def, state: "on" / "done" / "missed", ...its numbers }, or null

// A new stage (world/stage.js): pick a goal.
function pickStageGoal() {
  stageGoal = null;
  if (stage < GOAL_FIRST_STAGE || isBossStage(stage)) return; // world/map.js
  const def = randomItem(GOALS.filter(g => !g.canPick || g.canPick()));
  stageGoal = { def, state: "on", target: def.target || 0 };
  if (def.setUp) def.setUp(stageGoal);
  showBanner("SIDE GOAL", def.text(stageGoal) + "  ·  +" + GOAL_POINTS + " points, +" + GOAL_HEAL + " health", "#81ecec"); // ui/banner.js
}

// Every frame (core/update.js): done it? Missed it?
function updateGoal() {
  const g = stageGoal;
  if (!g || g.state !== "on") return;
  if (g.def.failed && g.def.failed(g)) {
    g.state = "missed";
    const c = centerOf(player);
    floatText(c.x, c.y - 40, "GOAL MISSED", "#b2bec3");
  } else if (g.def.progress && g.def.progress(g) >= g.target) {
    completeGoal();
  }
}

// Taking the stairs (world/stage.js, ui/shop.js): the "until the end" goals are done now.
function goalAtStairs() {
  const g = stageGoal;
  if (g && g.state === "on" && g.def.atStairs && !(g.def.failed && g.def.failed(g))) completeGoal();
}

// Picking HEAL at the chest (world/chest.js).
function goalChestHealed() {
  if (stageGoal) stageGoal.healed = true;
}

function completeGoal() {
  stageGoal.state = "done";
  stats.goals += 1;
  const c = centerOf(player);
  celebrate(c.x, c.y, { color: "#81ecec", particles: 22, speed: 3.5, text: "GOAL! +" + GOAL_POINTS, textRise: 30,
                        beep: "upgrade", score: GOAL_POINTS }); // shared/effects.js
  if (player.hp < player.maxHp) healPlayer(GOAL_HEAL); // player/player.js
  message = "SIDE GOAL done: " + stageGoal.def.text(stageGoal) + "! +" + GOAL_POINTS + " points and +" + GOAL_HEAL + " health.";
}

// The goal's line in the HUD (ui/hud.js), or null.
function goalHudLine() {
  const g = stageGoal;
  if (!g) return null;
  let text = "Goal: " + g.def.text(g);
  if (g.state === "done") return { text: "Goal done! +" + GOAL_POINTS, color: "#2ecc71" };
  if (g.state === "missed") return { text: "Goal missed: " + g.def.text(g), color: "#888888" };
  if (g.def.progress && g.target > 1) text += " (" + Math.min(g.target, g.def.progress(g)) + "/" + g.target + ")";
  if (g.def.id === "fast") text += " (" + formatTime(Math.max(0, g.limit - (stats.frames - g.startFrame))) + " left)";
  return { text, color: "#81ecec" };
}
