// =====================================================================
//  MAIN: the game loop. Update, draw, repeat forever.
//  This is the heartbeat of every video game.
//  Loaded LAST, so everything it uses already exists.
// =====================================================================

function gameLoop() {
  frameCount += 1;
  update();
  draw();
  clearPressed(); // "just pressed" keys only count for one frame
  requestAnimationFrame(gameLoop); // ask the browser to call us again next frame
}

gameLoop(); // start!
