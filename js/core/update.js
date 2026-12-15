// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  UPDATE: game logic, runs about 60 times per second.
//  This file decides the ORDER things happen in each frame; each part
//  does its own work in its own file.
// =====================================================================

function update() {
  pollGamepad();                          // input/gamepad.js: a game controller presses keys too
  updateMusic();                          // shared/music.js
  checkTrophies();                        // ui/achievements.js
  if (isPortraitPhone()) return;          // input/touch.js: wait until the phone is turned sideways
  if (justPressed("m")) toggleMute();     // M = sound on/off, any time
  if (justPressed("v")) toggleView();     // V = 3D view on/off, any time (view3d/view-mode.js)
  if (!updateScreens()) return;           // menus and pause (below)

  // Hit-stop: a big moment just happened, so freeze for a few frames. (shared/effects.js)
  if (hitStop > 0) {
    hitStop -= 1;
    return;
  }
  if (slowMotionStep()) return; // shared/effects.js: a boss's last moment, in slow motion

  stats.frames += 1;
  startNoticeFrame(); // core/config.js
  updateEffects();  // shared/effects.js
  updateBanner();   // ui/banner.js (the "STAGE 2" or "TRAP ROOM!!!" banner fading out)
  updatePlayer();   // player/player.js
  updateUrchins();  // world/urchins.js: did we bump into a spiky urchin?
  updateGround();   // world/ground.js: are we standing in lava?
  updateRooms();    // world/rooms.js: nests, trap rooms, breaking cracked walls
  updateWeapons();  // player/weapons.js
  updateWaves();    // player/orca.js: the orca's tidal waves
  updatePickups();  // world/pickups.js
  updateSnacks();   // world/snacks.js: fish snacks from beaten shrimp
  updateEnemies();  // enemies/shrimp.js
  updateSidekick(); // player/sidekick.js: your freed animal friend helps
  updateGoal();     // world/goals.js: the side goal
  updateBoss();     // boss/boss.js (only does something on boss stages)
  if (gameState !== "playing") return; // a shrimp or the boss just knocked us out
  updateFog();      // world/fog.js: reveal the minimap around us
  checkLessons();   // ui/lessons.js: pause for a first-time lesson
  checkHints();     // ui/hints.js: one-time tips
  checkTileUnderPlayer();
}

// The title screen, the how-to-play guide, game over, the chest choice and
// pause (see core/config.js).
// Returns true when the game itself should run this frame.
function updateScreens() {
  if (gameState !== "playing") player.aiming = false; // player/player.js: no surprise skill afterwards
  if (MENU_SCREENS[gameState]) {  // ui/menus.js: settings, trophies, the shop
    MENU_SCREENS[gameState].update();
    return false;
  }
  if (gameState === "tutorial") {
    updateTutorial(); // ui/tutorial.js: the "how to play" guide
    return false;
  }
  if (gameState === "title") {
    updateTitle(); // ui/title.js
    return false;
  }
  if (gameState === "won") {
    if (justPressed("enter") || justPressed(" ")) keepGoingEndless(); // core/endless.js: on to stage 16!
    else if (justPressed("escape") || justPressed("backspace")) reloadPage(); // ui/screens.js: back to the title screen
    return false;
  }
  if (gameState === "gameover") {
    if (justPressed("enter") || justPressed("r")) restartGame();
    return false;
  }
  if (gameState === "choosing") {
    updateChestChoice(); // world/chest.js
    return false;
  }
  if (gameState === "paused") {
    updatePause(); // ui/pause.js
    return false;
  }
  if (justPressed("p") || justPressed("escape")) {
    pauseGame(); // ui/pause.js
    return false;
  }
  return true;
}

// The key, the treasure chest, the stairs, and doors next to the penguin.
function checkTileUnderPlayer() {
  const c = centerOf(player);
  const { col, row } = tileOf(player);
  const here = map[row][col];

  if (here === "K") {
    player.hasKey = true;
    map[row][col] = ".";
    celebrate(c.x, c.y, { color: "#ffd700", particles: 14, beep: "key" });
    message = "You found a key! Now find the vault door.";
  } else if (here === "T") {
    openChest(col, row); // world/chest.js: the game pauses while you choose an upgrade
    return;
  } else if (here === "S") {
    takeStairs();        // ui/shop.js: the next stage (in Endless mode, the shop first)
    return;
  } else if (here === "G") {
    openGift(col, row);  // world/rooms.js: a secret room's gift
  } else if (here === "J") {
    pickUpCageKey(col, row); // boss/cage.js
  }
  openNearbyDoors(col, row);
  checkCage(col, row);   // boss/cage.js: free the caged animal (with the key)
}

// If we're right next to a door, open it (if we have the key).
function openNearbyDoors(col, row) {
  for (const [dc, dr] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    const r = row + dr;
    const c = col + dc;
    if (!map[r] || map[r][c] !== "D") continue;
    if (!player.hasKey) {
      notice("locked door", "The door is locked. Maybe there's a key somewhere...");
      continue;
    }
    map[r][c] = ".";
    player.hasKey = false;
    const door = tileCenter(c, r);
    celebrate(door.x, door.y, { color: "#8b5a2b", particles: 16, shake: [3, 8], beep: "door" });
    message = "The door unlocks!";
  }
}
