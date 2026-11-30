// =====================================================================
//  DRAW: paint everything on the screen, ~60 times per second
//  Change colors and shapes here to change how the game looks.
// =====================================================================

function draw() {
  updateCamera();

  // Clear the screen.
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // WORLD: everything that lives on the map. We shift ("translate") the
  // whole drawing by the camera position, so the part of the map the
  // camera is looking at lands on the screen.
  // (shakeOffset adds a little wobble when the screen is shaking.)
  const wobble = shakeOffset(); // effects.js
  ctx.save();
  ctx.translate(-Math.round(camera.x - wobble.x), -Math.round(camera.y - wobble.y));
  drawMap();
  drawPickups();  // pickups.js
  drawEnemies();  // enemies.js
  drawBoss();     // boss.js
  drawPlayer();
  drawWeapons();  // weapons.js (on top, so flames cover the shrimp)
  drawEffects();  // effects.js (particles and floating numbers on top of everything)
  ctx.restore();

  // SCREEN: things stuck to the screen, which don't move with the camera.
  if (gameState === "title") {
    drawTitleScreen(); // screens.js (no HUD on the title screen)
  } else {
    drawMinimap();
    drawHUD();
    drawBossBar();     // boss.js
    drawStageBanner(); // stage.js
    if (gameState === "paused") drawPauseScreen();      // screens.js
    if (gameState === "choosing") drawChestChoice();    // stage.js
    if (gameState === "gameover") drawGameOverScreen(); // screens.js
    drawTouchControls(); // touch.js (only shows on phones and tablets)
  }
  if (isPortraitPhone()) drawRotateHint(); // touch.js
}

// Keep the penguin in the middle of the screen, but don't show
// past the edges of the map.
function updateCamera() {
  const mapWidth = map[0].length * TILE;
  const mapHeight = map.length * TILE;
  const c = centerOf(player);
  camera.x = clamp(c.x - canvas.width / 2, 0, mapWidth - canvas.width);
  camera.y = clamp(c.y - canvas.height / 2, 0, mapHeight - canvas.height);
}

// Is any of the 8 tiles around this one something other than wall?
function touchesFloor(col, row) {
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const tile = map[row + dr] && map[row + dr][col + dc];
      if (tile && tile !== "#") return true;
    }
  }
  return false;
}

// Keep a number between min and max.
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// Draw the tiles of the map that are on screen. (No point drawing the
// ones the camera can't see!)
function drawMap() {
  const firstCol = Math.max(0, Math.floor(camera.x / TILE));
  const lastCol = Math.min(map[0].length - 1, Math.floor((camera.x + canvas.width) / TILE));
  const firstRow = Math.max(0, Math.floor(camera.y / TILE));
  const lastRow = Math.min(map.length - 1, Math.floor((camera.y + canvas.height) / TILE));

  for (let row = firstRow; row <= lastRow; row++) {
    for (let col = firstCol; col <= lastCol; col++) {
      const tile = map[row][col];
      const x = col * TILE;
      const y = row * TILE;

      // Floor goes under everything. A slight checkerboard makes it
      // easier to see that you're moving.
      ctx.fillStyle = (row + col) % 2 === 0 ? "#3a5f3a" : "#365a36";
      ctx.fillRect(x, y, TILE, TILE);

      if (tile === "#") {
        if (touchesFloor(col, row)) {
          ctx.fillStyle = "#777";        // stone wall (next to a room or corridor)
          ctx.fillRect(x, y, TILE, TILE);
          ctx.strokeStyle = "#555";
          ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
        } else {
          ctx.fillStyle = "#262626";     // deep rock (solid inside, nobody sees it)
          ctx.fillRect(x, y, TILE, TILE);
        }
      } else if (tile === "D") {
        ctx.fillStyle = "#8b5a2b";       // wooden door
        ctx.fillRect(x + 2, y, TILE - 4, TILE);
        ctx.fillStyle = "#ffd700";       // keyhole
        ctx.fillRect(x + TILE / 2 - 2, y + TILE / 2 - 2, 4, 6);
      } else if (tile === "K") {
        ctx.fillStyle = "#ffd700";       // golden key
        ctx.beginPath();
        ctx.arc(x + 12, y + 16, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(x + 16, y + 14, 12, 4);
      } else if (tile === "T") {
        ctx.fillStyle = "#c0392b";       // treasure chest
        ctx.fillRect(x + 4, y + 8, TILE - 8, TILE - 12);
        ctx.fillStyle = "#ffd700";
        ctx.fillRect(x + 4, y + 14, TILE - 8, 3);
      } else if (tile === "O") {
        drawOpenChest(x, y);             // stage.js
      } else if (tile === "S") {
        drawStairs(x, y);                // stage.js
      }
    }
  }
}

// Draw the player as a penguin.
// We draw it as if it faces RIGHT, centered on (0, 0). Then we:
//   - move (translate) the drawing to the player's position,
//   - flip it (scale -1) when facing left,
//   - tilt it a little side to side (rotate) to make it waddle,
//     OR tip it all the way over onto its belly when diving.
function drawPlayer() {
  const diving = player.diveTime > 0;

  // Blink after getting hurt: skip drawing on some frames.
  if (player.invincibleTime > 0 && !diving && frameCount % 8 < 4) return;

  const centerX = player.x + player.size / 2;
  const centerY = player.y + player.size / 2;

  ctx.save();                        // remember the normal drawing settings
  ctx.translate(centerX, centerY);   // (0, 0) is now the penguin's middle
  ctx.scale(player.facing, 1);       // flip horizontally when facing left

  if (diving) {
    // Tip over so the head points the way we're sliding.
    // Math.atan2 turns a direction (x, y) into an angle. Since the penguin's
    // head normally points UP, we add a quarter turn (Math.PI / 2).
    const angle = Math.atan2(player.aimY, player.aimX * player.facing) + Math.PI / 2;
    ctx.rotate(angle);

    // Speed streaks trailing behind the feet
    ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
    ctx.lineWidth = 2;
    for (const sx of [-6, 0, 6]) {
      const len = 8 + Math.random() * 8;
      ctx.beginPath();
      ctx.moveTo(sx, 14);
      ctx.lineTo(sx, 14 + len);
      ctx.stroke();
    }
  } else {
    // Waddle: a gentle back-and-forth tilt using a sine wave.
    // Math.sin goes smoothly between -1 and 1; 0.15 keeps the tilt small.
    const waddle = Math.sin(player.walkTime * 0.3) * 0.15;
    ctx.rotate(waddle);
  }

  // Buttery glow! It blinks during the last 2 seconds as a warning.
  if (player.butterTime > 0 && (player.butterTime > 120 || frameCount % 10 < 5)) {
    ctx.fillStyle = "rgba(247, 220, 111, 0.55)";
    drawEllipse(0, 1, 15, 16);
  }

  drawPenguinShape();

  // Spicy! Red cheek and little puffs of smoke from the beak.
  if (player.spicyTime > 0) {
    ctx.fillStyle = "rgba(231, 76, 60, 0.8)";
    drawEllipse(5, -2, 2.5, 1.5);
    const puff = (frameCount % 30) / 30; // goes 0 -> 1 over and over
    ctx.fillStyle = "rgba(200, 200, 200, " + (1 - puff) * 0.7 + ")";
    drawEllipse(13 + puff * 6, -6 - puff * 8, 2 + puff * 2, 2 + puff * 2);
  }

  ctx.restore();                     // put the drawing settings back to normal

  // Health bar above the penguin (drawn after restore so it doesn't flip or tilt).
  drawHealthBar(centerX, player.y - 6, 24, player.hp / player.maxHp);
}

// The penguin itself, facing right, centered on (0, 0).
// (Its own function so the title screen can draw a big one too.)
function drawPenguinShape() {
  // Feet (orange)
  ctx.fillStyle = "#f39c12";
  drawEllipse(-5, 11, 4, 2);
  drawEllipse(5, 11, 4, 2);

  // Body (black)
  ctx.fillStyle = "#1a1a1a";
  drawEllipse(0, 0, 10, 12);

  // Flipper (black, sticking out the back side)
  drawEllipse(-9, 2, 3, 6);

  // Belly and face (white)
  ctx.fillStyle = "#ffffff";
  drawEllipse(2, 3, 6, 8);   // belly
  drawEllipse(3, -5, 5, 4);  // face patch

  // Eye (black dot, on the side we're facing)
  ctx.fillStyle = "#000000";
  drawEllipse(4, -6, 1.5, 1.5);

  // Beak (orange triangle pointing forward)
  ctx.fillStyle = "#f39c12";
  ctx.beginPath();
  ctx.moveTo(7, -5);
  ctx.lineTo(13, -3);
  ctx.lineTo(7, -1);
  ctx.closePath();
  ctx.fill();
}

// Small helper: draw a filled oval centered at (x, y)
// rx = how wide (radius), ry = how tall (radius)
// rotation (optional) tilts it, in radians
function drawEllipse(x, y, rx, ry, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  ctx.fill();
}

// Small helper: a health bar centered at (x, y).
// amount goes from 0 (empty) to 1 (full). The color goes
// green -> yellow -> red as health drops, unless you give it a color.
function drawHealthBar(x, y, width, amount, color) {
  const height = 4;
  const left = x - width / 2;
  ctx.fillStyle = "#000000";
  ctx.fillRect(left - 1, y - 1, width + 2, height + 2); // dark outline
  if (color) ctx.fillStyle = color;
  else if (amount > 0.6) ctx.fillStyle = "#2ecc71";
  else if (amount > 0.3) ctx.fillStyle = "#f1c40f";
  else ctx.fillStyle = "#e74c3c";
  ctx.fillRect(left, y, width * Math.max(0, amount), height);
}

// MINIMAP: a tiny version of the whole map in the top-right corner.
// Each tile becomes a 3x3 pixel square.
const MINI = 3;

function drawMinimap() {
  const w = map[0].length * MINI;
  const h = map.length * MINI;
  const left = canvas.width - w - 8;
  const top = 8;

  // Background
  ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
  ctx.fillRect(left - 3, top - 3, w + 6, h + 6);

  // Floor, door, key, treasure (only places you've explored: see fog.js)
  for (let row = 0; row < map.length; row++) {
    for (let col = 0; col < map[row].length; col++) {
      const tile = map[row][col];
      if (tile === "#" || !isExplored(col, row)) continue;
      if (tile === "D") ctx.fillStyle = "#8b5a2b";
      else if (tile === "K") ctx.fillStyle = "#ffd700";
      else if (tile === "T" || tile === "O") ctx.fillStyle = "#ff4d4d";
      else if (tile === "S") ctx.fillStyle = frameCount % 30 < 15 ? "#ffffff" : "#ffd700";
      else ctx.fillStyle = "#4f7a4f";
      ctx.fillRect(left + col * MINI, top + row * MINI, MINI, MINI);
    }
  }

  // A dot for a thing at its tile (if that spot has been explored).
  const dot = (thing, color, size = 3) => {
    const t = tileOf(thing);
    if (!isExplored(t.col, t.row)) return;
    ctx.fillStyle = color;
    ctx.fillRect(left + t.col * MINI + (MINI - size) / 2, top + t.row * MINI + (MINI - size) / 2, size, size);
  };

  // Pickups
  for (const item of pickups) {
    if (item.onMap) dot(item, ITEM_COLORS[item.type]); // pickups.js
  }

  // Shrimp
  for (const shrimp of enemies) {
    if (shrimp.state === "buttered") dot(shrimp, "#f4d03f");
    else if (shrimp.state === "cooked") dot(shrimp, "#d35400");
    else if (shrimp.state === "frozen") dot(shrimp, "#aee6ff");
    else if (shrimp.kind === "mantis") dot(shrimp, "#26c6a6");
    else if (shrimp.kind === "pistol") dot(shrimp, "#7f8cff");
    else if (shrimp.kind === "hermit") dot(shrimp, "#e0b07a");
    else dot(shrimp, "#ff8f70");
  }

  // The boss: a big red dot
  if (bossAlive()) dot(boss, "#ff3b3b", 7);

  // The penguin: a blinking white dot, a bit bigger
  if (frameCount % 30 < 20) dot(player, "#ffffff", 5);

  // A box showing what part of the map is on screen
  ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
  ctx.lineWidth = 1;
  ctx.strokeRect(
    left + (camera.x / TILE) * MINI + 0.5,
    top + (camera.y / TILE) * MINI + 0.5,
    (canvas.width / TILE) * MINI,
    (canvas.height / TILE) * MINI
  );
}

// Split text into lines that each fit in maxWidth pixels (using the
// current font), breaking between words.
function wrapText(text, maxWidth) {
  const words = text.split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// HUD = "heads-up display": the text drawn on top of the game.
function drawHUD() {
  // Message bar along the bottom. On touch screens it only uses the
  // middle, between the joystick and the buttons, so it wraps onto
  // more lines if it's too long.
  if (message) {
    ctx.font = "18px sans-serif";
    ctx.textAlign = "center";
    const left = isTouch ? 180 : 0;
    const right = isTouch ? canvas.width - 260 : canvas.width;
    const lines = wrapText(message, right - left - 20);
    const height = lines.length * 22 + 14;
    ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
    ctx.fillRect(left, canvas.height - height, right - left, height);
    ctx.fillStyle = "#fff";
    lines.forEach((line, i) => {
      ctx.fillText(line, (left + right) / 2, canvas.height - height + 26 + i * 22);
    });
  }

  // Inventory panel (top-left corner). We build a list of lines,
  // then draw them all inside one dark box.
  const lines = [];
  lines.push({ text: "Stage " + stage + "   Score " + score, color: "#ffd700" });
  lines.push({ text: "Health: " + player.hp + " / " + player.maxHp, color: "#2ecc71", bar: player.hp / player.maxHp });
  const diveName = isTouch ? "Dive" : "Dive [Shift]";
  if (player.diveCooldown === 0) {
    lines.push({ text: diveName + ": ready!", color: "#ffffff" });
  } else {
    // Recharge bar fills up as the cooldown runs out.
    lines.push({ text: diveName, color: "#999999",
                 bar: 1 - player.diveCooldown / player.diveCooldownMax, barColor: "#aee6ff" });
  }
  if (player.hasKey) {
    lines.push({ text: "Key", color: "#ffd700" });
  }
  if (player.iceCubes > 0) {
    const arrow = player.weapon === "ice" ? "> " : "   ";
    lines.push({ text: arrow + "Ice cubes: " + player.iceCubes, color: "#aee6ff" });
  }
  if (player.spicyTime > 0) {
    const arrow = player.weapon === "fire" ? "> " : "   ";
    lines.push({ text: arrow + "Fire breath: " + Math.ceil(player.spicyTime / 60) + "s", color: "#ff9800" });
  }
  if (player.butterTime > 0) {
    lines.push({ text: "Buttery! " + Math.ceil(player.butterTime / 60) + "s", color: "#f7dc6f" });
  }
  if (muted) {
    lines.push({ text: "Sound off [M]", color: "#888888" });
  }

  if (lines.length > 0) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
    ctx.fillRect(4, 4, 200, lines.length * 20 + 8);
    ctx.font = "16px sans-serif";
    ctx.textAlign = "left";
    lines.forEach((line, i) => {
      ctx.fillStyle = line.color;
      ctx.fillText(line.text, 12, 24 + i * 20);
      // Lines with a "bar" also get a bar next to the text.
      if (line.bar !== undefined) drawHealthBar(155, 14 + i * 20, 70, line.bar, line.barColor);
    });
  }
}
