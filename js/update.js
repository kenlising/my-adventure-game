// =====================================================================
//  UPDATE: game logic, runs about 60 times per second
//  Moves the player, then lets weapons, pickups and shrimp do their thing,
//  then handles the key, doors, the treasure chest and the stairs.
// =====================================================================

function update() {
  // A phone held upright: wait until it's turned sideways. (touch.js)
  if (isPortraitPhone()) return;

  // M = sound on/off, any time.
  if (justPressed("m")) toggleMute();

  // What happens depends on which screen we're on (see config.js).
  if (gameState === "title") {
    if (justPressed("enter") || justPressed(" ")) startGame();
    return;
  }
  if (gameState === "gameover") {
    if (justPressed("enter") || justPressed("r")) restartGame();
    return;
  }
  if (gameState === "choosing") {
    updateChestChoice(); // stage.js
    return;
  }
  if (justPressed("p") || justPressed("escape")) {
    gameState = gameState === "paused" ? "playing" : "paused";
    setFireSound(false);
    beep("select");
    return;
  }
  if (gameState === "paused") {
    if (justPressed("r")) restartGame();
    return;
  }

  // Hit-stop: a big moment just happened, so freeze for a few frames. (effects.js)
  if (hitStop > 0) {
    hitStop -= 1;
    return;
  }

  // ---- From here on, we're playing! ----
  stats.frames += 1;
  updateEffects(); // effects.js
  updateStage();   // stage.js (the "STAGE 2" title countdown)

  // Count down our safety time after getting hurt.
  if (player.invincibleTime > 0) player.invincibleTime -= 1;

  // PENGUIN SKILL: belly dive on SHIFT (see player.js).
  if (player.diveCooldown > 0) player.diveCooldown -= 1;
  if (justPressed("shift")) startDive();

  let dx = 0;
  let dy = 0;
  if (player.diveTime > 0) {
    // Mid-dive: slide fast in the direction we're aiming. No steering!
    player.diveTime -= 1;
    const len = Math.hypot(player.aimX, player.aimY);
    dx = (player.aimX / len) * DIVE_SPEED;
    dy = (player.aimY / len) * DIVE_SPEED;
    // A trail of little snow puffs behind us
    if (frameCount % 2 === 0) {
      const c = centerOf(player);
      burst(c.x, c.y + 6, "#e8e8e8", 2, 0.8);
    }
  } else {
    // Normal walking: work out which direction the player wants to go.
    if (keys["arrowleft"]  || keys["a"]) dx -= player.speed;
    if (keys["arrowright"] || keys["d"]) dx += player.speed;
    if (keys["arrowup"]    || keys["w"]) dy -= player.speed;
    if (keys["arrowdown"]  || keys["s"]) dy += player.speed;
  }

  // Move left/right and up/down separately. This lets you "slide"
  // along a wall instead of getting stuck on it.
  if (!hitsWall(player.x + dx, player.y)) player.x += dx;
  if (!hitsWall(player.x, player.y + dy)) player.y += dy;

  if (dx !== 0 || dy !== 0) {
    // Remember which way we're walking, so weapons fire that way.
    player.aimX = Math.sign(dx);
    player.aimY = Math.sign(dy);
    // Count up while moving so the penguin waddles.
    player.walkTime += 1;
  } else {
    player.walkTime = 0;
  }

  // Turn to face the way we're walking (only changes on left/right).
  if (dx < 0) player.facing = -1;
  if (dx > 0) player.facing = 1;

  // Let everything else take its turn.
  updateWeapons();  // weapons.js
  updatePickups();  // pickups.js
  updateEnemies();  // enemies.js
  updateBoss();     // boss.js (only does something on boss stages)
  if (gameState !== "playing") return; // a shrimp or the boss just knocked us out
  updateFog();      // fog.js: reveal the minimap around us
  checkHints();     // hints.js: one-time tips

  // What tile is the CENTER of the player standing on?
  const c = centerOf(player);
  const col = Math.floor(c.x / TILE);
  const row = Math.floor(c.y / TILE);
  const here = map[row][col];

  // Pick up the key.
  if (here === "K") {
    player.hasKey = true;
    map[row][col] = ".";
    burst(c.x, c.y, "#ffd700", 14);
    beep("key");
    message = "You found a key! Now find the vault door.";
  }

  // Open the treasure chest: choose an upgrade, then a staircase appears! (stage.js)
  if (here === "T") {
    openChest(col, row);
    return; // the game pauses while you choose
  }

  // Take the stairs down to the next stage. (stage.js)
  if (here === "S") {
    goToNextStage();
    return; // the whole map just changed, so stop here for this frame
  }

  // Doors: if we're right next to a door, open it if we have the key.
  const neighbors = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  for (const [ox, oy] of neighbors) {
    const r = row + oy;
    const c2 = col + ox;
    if (map[r] && map[r][c2] === "D") {
      if (player.hasKey) {
        map[r][c2] = ".";
        player.hasKey = false;
        burst(c2 * TILE + TILE / 2, r * TILE + TILE / 2, "#8b5a2b", 16);
        shake(3, 8);
        beep("door");
        message = "The door unlocks!";
      } else {
        message = "The door is locked. Maybe there's a key somewhere...";
      }
    }
  }
}
