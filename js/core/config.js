// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  CONFIG: basic setup and shared game state
//  Loaded FIRST, because every other file uses these.
// =====================================================================

// Grab the canvas so we can draw on it.
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d"); // "ctx" is our paintbrush

const TILE = 32; // each square on the map is 32 x 32 pixels

// The game screen, in "game pixels": what all the drawing code uses.
// ui/screen-fit.js sets it to fit the real screen; pixelScale = how many
// real canvas pixels one game pixel takes up.
const view = { width: 800, height: 576, pixelScale: 1 };

// Game state: things that change while you play.
let message = "";   // text shown at the bottom of the screen
let stage = 1;      // which stage (level) we're on; the stairs take you to the next one
// What the game is doing right now:
//   "title"    - the title screen (ui/title.js)
//   "playing"  - the actual game
//   "paused"   - the pause menu, with P or Escape (ui/pause.js)
//   "tutorial" - the "how to play" guide (ui/tutorial.js)
//   "choosing" - picking a reward from the treasure chest
//   "gameover" - out of health
//   "won"      - you beat the final boss! (ui/screens.js)
// (When you restart with R, the address ends in "?play" so we skip the title.)
const skipTitle = typeof location !== "undefined" && String(location.search).includes("play");
let gameState = skipTitle ? "playing" : "title";

const GAME_TITLE = "My Adventure Game"; // shown on the title screen
const GAME_AUTHOR = "kenlising";         // who made it (see LICENSE)
let frameCount = 0; // goes up by 1 every frame (about 60 per second); handy for animations

// The camera: which part of the (big) map is on screen.
//   x, y  = the map position (in pixels) shown at the top-left of the screen
//   zoom  = how big the world is drawn (phones zoom in a bit: see input/touch.js)
//   w, h  = how much of the map fits on screen (in map pixels)
const camera = { x: 0, y: 0, zoom: 1, w: view.width, h: view.height };

// Messages about something that KEEPS happening (standing at a locked
// door, touching a chili shrimp while full) should show once when it
// starts, not every single frame. notice() remembers what was said
// last frame; core/update.js calls startNoticeFrame() once per frame.
let noticesBefore = new Set();
let noticesNow = new Set();
function notice(id, text) {
  if (!noticesBefore.has(id)) message = text;
  noticesNow.add(id);
}
function startNoticeFrame() {
  noticesBefore = noticesNow;
  noticesNow = new Set();
}
