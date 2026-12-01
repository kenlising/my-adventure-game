// =====================================================================
//  DRAW: paint everything on the screen, ~60 times per second.
//  This file decides the ORDER things are drawn in (later things are
//  drawn on top). Each part is drawn by its own file in this folder.
// =====================================================================

function draw() {
  updateCamera(); // draw/camera.js
  // Draw in game pixels; this stretches them to fill the real canvas. (screen-fit.js)
  ctx.setTransform(view.pixelScale, 0, 0, view.pixelScale, 0, 0);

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
  drawMap();      // draw/tiles.js
  drawPickups();  // pickups.js
  drawEnemies();  // enemies/draw-shrimp.js
  drawBoss();     // boss/boss-draw.js
  drawBubbles();  // boss/bubbles.js
  drawPlayer();   // draw/penguin.js
  drawWeapons();  // weapons.js (on top, so flames cover the shrimp)
  drawEffects();  // shared/effects.js (particles and floating numbers on top of everything)
  ctx.restore();

  // SCREEN: things stuck to the screen, which don't move with the camera.
  if (gameState === "title") {
    drawTitleScreen(); // screens.js (no HUD on the title screen)
  } else {
    drawMinimap();     // draw/minimap.js
    drawHUD();         // draw/hud.js
    drawBossBar();     // boss/boss-draw.js
    drawStageBanner(); // stage.js
    if (gameState === "paused") drawPauseScreen();      // screens.js
    if (gameState === "choosing") drawChestChoice();    // stage.js
    if (gameState === "gameover") drawGameOverScreen(); // screens.js
    drawTouchControls(); // touch.js (only shows on phones and tablets)
  }
  if (isPortraitPhone()) drawRotateHint(); // touch.js
}
