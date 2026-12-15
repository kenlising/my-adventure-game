// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  DRAW: paint everything on the screen, ~60 times per second.
//  This file decides the ORDER things are drawn in (later things are
//  drawn on top). Each part is drawn by its own file in this folder.
// =====================================================================

function draw() {
  updateCamera(); // core/camera.js
  // Draw in game pixels; this stretches them to fill the real canvas. (ui/screen-fit.js)
  ctx.setTransform(view.pixelScale, 0, 0, view.pixelScale, 0, 0);
  ctx.globalAlpha = 1;  // (fully see-through settings never carry over from one frame to the next)
  ctx.setLineDash([]);

  if (using3D()) {
    // 3D VIEW (view3d/): the world is drawn in 3D on a canvas behind this
    // one, so this one is cleared to see-through. Then the health bars,
    // "!" marks and numbers go on top, and the HUD and menus as usual.
    ctx.clearRect(0, 0, view.width, view.height);
    draw3DFrame();    // view3d/view-mode.js
    drawOverlay3D();  // view3d/scene3d.js
  } else {
    drawWorld2D();
  }
  drawScreen();
}

// WORLD in 2D: everything that lives on the map, seen from above.
function drawWorld2D() {
  // Clear the screen.
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, view.width, view.height);

  // WORLD: everything that lives on the map. We shift ("translate") the
  // whole drawing by the camera position, so the part of the map the
  // camera is looking at lands on the screen.
  // (shakeOffset adds a little wobble when the screen is shaking.)
  const wobble = shakeOffset(); // shared/effects.js
  ctx.save();
  ctx.scale(camera.zoom, camera.zoom); // phones: draw the world a bit bigger
  ctx.translate(-Math.round(camera.x - wobble.x), -Math.round(camera.y - wobble.y));
  drawMap();      // world/map-draw.js
  drawLightRipples(); // world/map-draw.js (soft light drifting over the floor)
  drawPickups();  // world/pickups.js
  drawSnacks();   // world/snacks.js
  drawEnemies();  // enemies/shrimp-draw.js
  drawSidekick(); // player/sidekick.js
  drawBoss();     // boss/boss-draw.js
  drawBubbles();  // boss/bubbles.js
  drawDarkRooms(); // world/rooms-draw.js (before the player, so you can see yourself)
  drawPlayer();   // player/penguin-draw.js
  drawKelpFronds(); // world/ground.js (on top, so things in the kelp look hidden)
  drawWeapons();  // player/weapons.js (on top, so flames cover the shrimp)
  drawWaves();    // player/orca-draw.js
  drawEffects();  // shared/effects.js (particles and floating numbers on top of everything)
  ctx.restore();
  drawVignette();
}

// A soft darkening around the edges of the screen, so the middle (where
// you are) stands out. (The 3D view's fog does the same job.)
function drawVignette() {
  const cx = view.width / 2, cy = view.height / 2;
  const far = Math.hypot(cx, cy);
  const shade = ctx.createRadialGradient(cx, cy, far * 0.5, cx, cy, far);
  shade.addColorStop(0, "rgba(0, 0, 0, 0)");
  shade.addColorStop(1, "rgba(0, 0, 0, 0.38)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, view.width, view.height);
}

// SCREEN: things stuck to the screen, which don't move with the camera.
function drawScreen() {
  drawScreenFlash(); // shared/effects.js
  if (MENU_SCREENS[gameState]) { // ui/menus.js: settings, trophies, the shop
    MENU_SCREENS[gameState].draw();
    drawTrophyPopup();
    return;
  }
  // (No HUD on the title screen, or the guide opened from it.)
  const onTitle = gameState === "title" || (gameState === "tutorial" && tutorialReturnTo === "title");
  if (onTitle) {
    if (gameState === "title") drawTitleScreen(); // ui/title.js
  } else {
    drawMinimap();     // ui/minimap.js
    drawHUD();         // ui/hud.js
    drawBossBar();     // boss/boss-draw.js
    drawBanner();      // ui/banner.js
    if (gameState === "paused") drawPauseScreen();      // ui/screens.js
    if (gameState === "choosing") drawChestChoice();    // world/chest.js
    if (gameState === "gameover") drawGameOverScreen(); // ui/screens.js
    if (gameState === "won") drawVictoryScreen();       // ui/screens.js
    drawTouchControls(); // ui/touch-draw.js (only shows on phones and tablets)
  }
  if (gameState === "tutorial") drawTutorial(); // ui/tutorial-draw.js
  drawTrophyPopup(); // ui/achievements.js
  if (isPortraitPhone()) drawRotateHint(); // input/touch.js
}
