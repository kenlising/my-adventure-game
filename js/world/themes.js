// =====================================================================
//  THEMES: every stage has its own look, and its own special ground
//  (see world/ground.js):
//    Shrimp Caves - stages 1, 9, ...   (no special ground)
//    Ice Cave     - stages 2, 6, ...   ice: you slide around
//    Kelp Forest  - stages 3, 7, ...   kelp: hide from shrimp
//    Volcano      - stages 4, 8, ...   lava: hot! but chili lasts longer
//  Boss stages are always the Shrimp Caves.
//  Loaded before world/map.js, because building a map picks the theme.
// =====================================================================

// Each theme:
//   name        shown on the "STAGE 2" banner
//   intro       added to the message when the stage starts
//   floor       the two floor colors (a checkerboard)
//   wall, wallLine, rock   wall colors (rock = solid rock nobody sees)
//   ground      the special ground in this theme (world/ground.js), or null
//   chiliTimes  how much longer chili fire breath lasts here
const THEMES = {
  caves: {
    name: "Shrimp Caves", intro: "",
    floor: ["#3a5f3a", "#365a36"], wall: "#777777", wallLine: "#555555", rock: "#262626",
    ground: null, chiliTimes: 1,
  },
  ice: {
    name: "Ice Cave", intro: "Slippery ice! You slide fast, but it's hard to stop.",
    floor: ["#41606f", "#3d5a68"], wall: "#9fc3d6", wallLine: "#6f97ad", rock: "#16222b",
    ground: "ice", chiliTimes: 1,
  },
  kelp: {
    name: "Kelp Forest", intro: "Hide in the kelp: shrimp can't see you there!",
    floor: ["#2f5552", "#2b4f4c"], wall: "#6b7f5a", wallLine: "#4d5f3f", rock: "#132320",
    ground: "kelp", chiliTimes: 1,
  },
  volcano: {
    name: "Volcano", intro: "Don't step in the lava! Chili lasts twice as long here.",
    floor: ["#4a3530", "#45312c"], wall: "#6b5048", wallLine: "#4a352f", rock: "#1a0f0c",
    ground: "lava", chiliTimes: 2,
  },
};
const THEME_ORDER = ["caves", "ice", "kelp", "volcano"]; // repeats: stage 5 would be caves, 6 ice...

let theme = THEMES.caves; // the current stage's theme (set by buildMap in world/map.js)

// Which theme a stage has.
function themeFor(stageNumber) {
  if (isBossStage(stageNumber)) return THEMES.caves; // world/map.js
  return THEMES[THEME_ORDER[(stageNumber - 1) % THEME_ORDER.length]];
}
