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
  drawPickups();  // world/pickups.js
  drawEnemies();  // enemies/shrimp-draw.js
  drawBoss();     // boss/boss-draw.js
  drawBubbles();  // boss/bubbles.js
  drawDarkRooms(); // world/rooms-draw.js (before the player, so you can see yourself)
  drawPlayer();   // player/penguin-draw.js
  drawKelpFronds(); // world/ground.js (on top, so things in the kelp look hidden)
  drawWeapons();  // player/weapons.js (on top, so flames cover the shrimp)
  drawWaves();    // player/orca-draw.js
  drawEffects();  // shared/effects.js (particles and floating numbers on top of everything)
  ctx.restore();

  // SCREEN: things stuck to the screen, which don't move with the camera.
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
  if (isPortraitPhone()) drawRotateHint(); // input/touch.js
}
