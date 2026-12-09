// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  MAIN: the game loop. Update, draw, repeat forever.
//  This is the heartbeat of every video game. It never stops: even if a
//  frame hits a problem, the next one still comes.
//  Loaded LAST, so everything it uses already exists.
// =====================================================================

function gameLoop() {
  // Ask for the next frame FIRST: then even if something goes wrong in
  // this one, the game keeps going instead of freezing on the screen.
  requestAnimationFrame(gameLoop);
  try {
    frameCount += 1;
    update();
    draw();
  } catch (error) {
    recoverFromError(error);
  }
  clearPressed(); // "just pressed" keys only count for one frame
}

// Something went wrong mid-frame (a bug!). Say so in the browser's console
// (once per kind of problem), and reset the drawing settings: a frame that
// stopped halfway could leave the screen see-through, dark, or cut off.
const errorsSeen = new Set();
function recoverFromError(error) {
  const text = String(error && error.stack || error);
  if (!errorsSeen.has(text)) {
    errorsSeen.add(text);
    console.error("The game hit a problem (it keeps running):", error);
  }
  canvas.width = canvas.width; // this resets every drawing setting
}

gameLoop(); // start!
