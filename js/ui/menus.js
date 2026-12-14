// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  MENU SCREENS: full-screen menus that are their own gameState, like
//  "settings" (ui/settings-menu.js), "trophies" (ui/achievements.js) and
//  "shop" (ui/shop.js). Each one adds itself to MENU_SCREENS with:
//    update()  every frame while it's open (keys)
//    draw()    draw it
//    tap(p)    a finger tapped the screen at p (game pixels)
//  core/update.js, core/draw.js and input/touch.js ask MENU_SCREENS, so a
//  new menu doesn't need changes there.
//
//  A list menu (rows you go up and down) can use the helpers below.
// =====================================================================

const MENU_SCREENS = {};

let menuReturnTo = "title"; // where a menu goes back to when it closes
let menuChoice = 0;         // which row is highlighted

// Open a menu screen, remembering where we came from.
function openMenu(name) {
  menuReturnTo = gameState;
  menuChoice = 0;
  gameState = name;
  setFireSound(false); // shared/sound.js
  beep("select");
}

function closeMenu() {
  gameState = menuReturnTo;
  beep("select");
}

// UP / DOWN through "count" rows.
function moveMenuChoice(count) {
  if (justPressed("arrowup") || justPressed("w")) {
    menuChoice = (menuChoice + count - 1) % count;
    beep("select");
  }
  if (justPressed("arrowdown") || justPressed("s")) {
    menuChoice = (menuChoice + 1) % count;
    beep("select");
  }
}

// Where "count" rows go, top to bottom, starting at y.
function menuRowRects(count, y = 150, w = 520, h = 40, gap = 8) {
  const rows = [];
  for (let i = 0; i < count; i++) rows.push({ x: (view.width - w) / 2, y: y + i * (h + gap), w, h });
  return rows;
}

// Which row (if any) a tap landed on, or -1.
function menuRowAt(p, rects) {
  return rects.findIndex(rect => pointInRect(p, rect)); // shared/collision.js
}
