// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  SCREEN FIT: make the game fit whatever screen it's on, from a small
//  phone to a big monitor, and re-fit when the window changes size or
//  the phone is turned.
//
//  Two kinds of "pixels":
//    game pixels   - what the game code draws in. The game screen is
//                    always 576 tall (so menus always fit); its width
//                    follows the screen's shape (wider screens see more).
//                    Its size is in "view" (core/config.js).
//    screen pixels - the real dots on the screen. The canvas has as many
//                    as the screen shows, so it's sharp, not blurry.
//  core/draw.js turns game pixels into screen pixels (view.pixelScale).
//
//  Needs core/config.js, shared/math.js and input/touch.js to be loaded first.
// =====================================================================

const GAME_HEIGHT = 576;         // game pixels tall, on every screen
const MIN_GAME_WIDTH = 800;      // narrower screens get black bars instead
const MIN_TILE_ON_SCREEN = 28;   // small screens zoom in until a tile is at least this many screen pixels
const MAX_ZOOM = 1.6;
const EXTRA_ZOOM = 1.32;         // then 32% closer still, so you get a good look at the player
const MAX_CANVAS_PIXELS = 4000000; // don't make huge monitors draw more than this (it'd get slow)
const PAGE_EDGE = 12;            // computers: the page margin (8) + the canvas border (4), see index.html

function fitScreen() {
  if (typeof document === "undefined" || !document.body) return;
  if (isTouch) document.body.classList.add("touch"); // index.html hides the text above the game

  // The game screen's shape follows the space we have.
  const space = freeSpace();
  view.height = GAME_HEIGHT;
  view.width = Math.round(Math.max(MIN_GAME_WIDTH, GAME_HEIGHT * (space.width / space.height)));

  // How big it is on the page: as big as fits.
  const scale = Math.min(space.width / view.width, space.height / view.height); // page pixels per game pixel
  canvas.style.width = Math.floor(view.width * scale) + "px";
  canvas.style.height = Math.floor(view.height * scale) + "px";

  // Sharp drawing: one canvas pixel for every real screen dot (phones
  // have 2-3 dots per page pixel), but not too many on huge screens.
  const dots = Math.min((typeof window !== "undefined" && window.devicePixelRatio) || 1, 2);
  const maxScale = Math.sqrt(MAX_CANVAS_PIXELS / (view.width * view.height));
  view.pixelScale = Math.min(scale * dots, maxScale);
  canvas.width = Math.round(view.width * view.pixelScale);
  canvas.height = Math.round(view.height * view.pixelScale);

  // Small screens: zoom the world in, so the penguin and shrimp aren't
  // tiny. Then every screen zooms in a bit more (EXTRA_ZOOM). The camera
  // keeps the player in the middle (core/camera.js). (Menus, buttons and
  // text don't zoom.)
  camera.zoom = clamp(MIN_TILE_ON_SCREEN / (TILE * scale), 1, MAX_ZOOM) * EXTRA_ZOOM;
}

// How much room the game can use, in page pixels.
function freeSpace() {
  if (isTouch) {
    // Phones and tablets: the whole screen, minus the notch / home bar.
    const safe = safeAreaPadding();
    return {
      width: Math.max(1, window.innerWidth - safe.left - safe.right),
      height: Math.max(1, window.innerHeight - safe.top - safe.bottom),
    };
  }
  // Computers: the window below the title and instructions.
  const top = canvas.getBoundingClientRect().top + (window.scrollY || 0);
  return {
    width: Math.max(1, window.innerWidth - 2 * PAGE_EDGE),
    height: Math.max(300, window.innerHeight - top - PAGE_EDGE), // very short windows scroll
  };
}

// How much room the notch and home bar take (the padding index.html adds).
function safeAreaPadding() {
  if (typeof getComputedStyle === "undefined") return { top: 0, right: 0, bottom: 0, left: 0 };
  const style = getComputedStyle(document.body);
  const px = side => parseFloat(style["padding" + side]) || 0;
  return { top: px("Top"), right: px("Right"), bottom: px("Bottom"), left: px("Left") };
}

if (typeof window !== "undefined" && window.addEventListener) {
  window.addEventListener("resize", fitScreen);
  // Some phones report the new size a moment after turning, so check again.
  window.addEventListener("orientationchange", () => setTimeout(fitScreen, 300));
}
fitScreen();
