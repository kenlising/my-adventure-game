// =====================================================================
//  CONFIG: basic setup and shared game state
//  Loaded FIRST, because every other file uses these.
// =====================================================================

// Grab the canvas so we can draw on it.
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d"); // "ctx" is our paintbrush

const TILE = 32; // each square on the map is 32 x 32 pixels

// Game state: things that change while you play.
let message = "";   // text shown at the bottom of the screen
let stage = 1;      // which stage (level) we're on; the stairs take you to the next one
// What the game is doing right now:
//   "title"    - the title screen
//   "playing"  - the actual game
//   "paused"   - paused with P or Escape
//   "choosing" - picking a reward from the treasure chest
//   "gameover" - out of health
// (When you restart with R, the address ends in "?play" so we skip the title.)
const skipTitle = typeof location !== "undefined" && String(location.search).includes("play");
let gameState = skipTitle ? "playing" : "title";

const GAME_TITLE = "My Adventure Game"; // shown on the title screen
let frameCount = 0; // goes up by 1 every frame (about 60 per second); handy for animations

// The camera: which part of the (big) map is on screen.
// x, y = the map position (in pixels) shown at the top-left of the screen.
const camera = { x: 0, y: 0 };
