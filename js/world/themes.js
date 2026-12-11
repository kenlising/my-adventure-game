// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  THEMES: every stage has its own look, and its own special ground
//  (see world/ground.js):
//    Shrimp Caves   (no special ground)
//    Ice Cave       ice: you slide around
//    Kelp Forest    kelp: hide from shrimp
//    Volcano        lava: hot! but chili lasts longer
//  Every game mixes up the order, so no two games are the same:
//    - stage 1 is always the Shrimp Caves (a gentle start)
//    - the themes come in shuffled rounds of 4, so you see them all
//    - never the same theme twice in a row
//    - boss arenas get a random look, but no special ground (a fair fight)
//  Loaded before world/map.js, because building a map picks the theme.
// =====================================================================

// Each theme:
//   name        shown on the "STAGE 2" banner
//   intro       added to the message when the stage starts
//   floor       the two floor colors (a checkerboard)
//   wall, wallLine, rock   wall colors (rock = solid rock nobody sees)
//   cap, lump   the top of the walls, and the patches on it: moss, snow, or a dark crust
//   speck       little specks on the floor: sand, frost, or ash
//   sky         the 3D view's sky: [high up, near the ground], and the light rays' color
//   scenery     what stands around the map in 3D: rock spires, ice spires, kelp, or smoking peaks
//   ground      the special ground in this theme (world/ground.js), or null
//   chiliTimes  how much longer chili fire breath lasts here
const THEMES = {
  caves: {
    name: "Shrimp Caves", intro: "",
    floor: ["#3a5f3a", "#365a36"], wall: "#777777", wallLine: "#555555", rock: "#262626",
    cap: "#8c8c86", lump: "#6f9450", speck: "rgba(235, 220, 170, 0.35)",
    sky: ["#082445", "#2f7896"], rays: "#bfe9ff", scenery: "rocks",
    ground: null, chiliTimes: 1,
  },
  ice: {
    name: "Ice Cave", intro: "Slippery ice! You slide fast, but it's hard to stop.",
    floor: ["#41606f", "#3d5a68"], wall: "#9fc3d6", wallLine: "#6f97ad", rock: "#16222b",
    cap: "#eef8ff", lump: "#ffffff", speck: "rgba(255, 255, 255, 0.4)",
    sky: ["#141f4a", "#86bfe0"], rays: "#e6f7ff", scenery: "ice",
    ground: "ice", chiliTimes: 1,
  },
  kelp: {
    name: "Kelp Forest", intro: "Hide in the kelp: shrimp can't see you there!",
    floor: ["#2f5552", "#2b4f4c"], wall: "#6b7f5a", wallLine: "#4d5f3f", rock: "#132320",
    cap: "#6a8a55", lump: "#5f9a48", speck: "rgba(150, 220, 170, 0.3)",
    sky: ["#03261f", "#2c8a70"], rays: "#d4ffd9", scenery: "kelp",
    ground: "kelp", chiliTimes: 1,
  },
  volcano: {
    name: "Volcano", intro: "Don't step in the lava! Chili lasts twice as long here.",
    floor: ["#4a3530", "#45312c"], wall: "#6b5048", wallLine: "#4a352f", rock: "#1a0f0c",
    cap: "#7a5246", lump: "#ff7a1a", speck: "rgba(255, 140, 60, 0.3)",
    sky: ["#1a0605", "#8c3414"], rays: "#ffb070", scenery: "peaks",
    ground: "lava", chiliTimes: 2,
  },
};
const THEME_NAMES = Object.keys(THEMES);

// A boss arena's look: a theme's colors, but plain floor.
const ARENA_THEMES = {};
for (const id of THEME_NAMES) ARENA_THEMES[id] = { ...THEMES[id], intro: "", ground: null, chiliTimes: 1 };

let theme = THEMES.caves; // the current stage's theme (set by buildMap in world/map.js)
const themePlan = [];     // this game's themes, stage by stage (themePlan[0] is stage 1)
let themeBag = [];        // the rest of this round of themes (shuffled)
let lastThemeId = null;   // the theme of the last normal stage

// Which theme a stage has. (Picked the first time it's asked for, then
// remembered, so it stays the same for the whole game.)
function themeFor(stageNumber) {
  while (themePlan.length < stageNumber) themePlan.push(pickTheme(themePlan.length + 1));
  return themePlan[stageNumber - 1];
}

function pickTheme(stageNumber) {
  if (isBossStage(stageNumber)) { // world/map.js
    lastThemeId = randomItem(THEME_NAMES.filter(id => id !== lastThemeId));
    return ARENA_THEMES[lastThemeId];
  }
  let id = "caves";
  if (stageNumber > 1) {
    // Only the last one left in this round is a repeat? Start the next round too.
    if (themeBag.every(t => t === lastThemeId)) {
      const round = THEME_NAMES.slice();
      shuffle(round); // shared/math.js
      themeBag.push(...round);
    }
    id = themeBag.splice(themeBag.findIndex(t => t !== lastThemeId), 1)[0]; // never the same twice in a row
  }
  lastThemeId = id;
  return THEMES[id];
}
