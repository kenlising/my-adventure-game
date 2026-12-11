// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  MAP DRAWING: the map itself: floor, special ground, walls, the door,
//  the key, the treasure chest, the stairs, sea urchins, and the special
//  rooms' tiles (nests, cracked walls, bars, gifts). Only the
//  tiles on screen are drawn. The colors come from the stage's theme
//  (world/themes.js).
// =====================================================================

// Is any of the 8 tiles around this one something other than wall?
function touchesFloor(col, row) {
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const tile = map[row + dr] && map[row + dr][col + dc];
      if (tile && tile !== "#" && tile !== "C" && !isHidden(col + dc, row + dr)) return true; // world/rooms.js
    }
  }
  return false;
}

// Soft patches of light drifting slowly over the floor, like sunlight
// shining down through water (in the Volcano: warm glows from the lava).
// They stay put in the world as you walk (only for looks).
const RIPPLE_COUNT = 7;
function drawLightRipples() {
  const warm = theme.ground === "lava";
  const span = 12 * TILE; // the pattern repeats every 12 tiles
  for (let i = 0; i < RIPPLE_COUNT; i++) {
    // Each ripple drifts slowly, and the copy nearest the middle of the screen is drawn.
    const home = { x: tileNoise(i, 60) * span + frameCount * 0.15, y: tileNoise(i, 61) * span + Math.sin(frameCount * 0.004 + i) * 40 };
    const cx = camera.x + camera.w / 2, cy = camera.y + camera.h / 2;
    const x = home.x + span * Math.round((cx - home.x) / span) + (tileNoise(i, 62) - 0.5) * camera.w;
    const y = home.y + span * Math.round((cy - home.y) / span) + (tileNoise(i, 63) - 0.5) * camera.h;
    const r = 60 + tileNoise(i, 64) * 70;
    const glow = 0.05 + 0.035 * Math.sin(frameCount * 0.02 + i * 1.9);
    const light = ctx.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, warm ? "rgba(255, 140, 60, " + glow + ")" : "rgba(220, 245, 255, " + glow + ")");
    light.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = light;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

// Draw the tiles of the map that are on screen. (No point drawing the
// ones the camera can't see!)
function drawMap() {
  // Solid rock everywhere first, so past the map's edge looks like more cave.
  ctx.fillStyle = theme.rock;
  ctx.fillRect(camera.x, camera.y, camera.w, camera.h);
  anyVisibleTile((col, row) => { // core/camera.js
    drawTile(col, row);
    return false; // keep going through every tile
  });
}

// A faint lighter or darker overlay for a tile (n = 0 to 1 from tileNoise),
// so tiles aren't all exactly the same. Only a few different strengths,
// each made once and kept, so drawing stays fast.
const tintCache = new Map();
function tint(n, light, dark) {
  const step = n > 0.5 ? Math.round((n - 0.5) * light * 100) : -Math.round((0.5 - n) * dark * 100);
  if (!tintCache.has(step)) {
    tintCache.set(step, step >= 0 ? "rgba(255, 255, 255, " + step / 100 + ")" : "rgba(0, 0, 0, " + -step / 100 + ")");
  }
  return tintCache.get(step);
}

// The floor: a slight checkerboard (so you can see you're moving), with
// little specks of sand, frost or ash, soft shadows under the walls, and
// the decorations and rubble from world/decor.js (the 3D view has the same).
function drawFloor(col, row) {
  const x = col * TILE, y = row * TILE;
  ctx.fillStyle = theme.floor[(row + col) % 2];
  ctx.fillRect(x, y, TILE, TILE);
  const special = groundAt(col, row); // ice, kelp or lava (world/ground.js)
  if (special) {
    drawGround(special, col, row);
  } else {
    ctx.fillStyle = tint(tileNoise(col, row, 7), 0.08, 0.12); // world/decor.js: some tiles a touch lighter or darker
    ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = theme.speck;      // specks of sand, frost or ash
    for (let i = 0; i < 3; i++) {
      if (tileNoise(col, row, 30 + i) > 0.6) continue;
      ctx.fillRect(x + 3 + tileNoise(col, row, 33 + i) * 25, y + 3 + tileNoise(col, row, 36 + i) * 25, 1.5, 1.5);
    }
  }
  // Soft shadows: under a wall, beside a wall, and in corners.
  if (isWallLike(col, row - 1)) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
    ctx.fillRect(x, y, TILE, 3);
    ctx.fillStyle = "rgba(0, 0, 0, 0.13)";
    ctx.fillRect(x, y + 3, TILE, 4);
  }
  if (isWallLike(col - 1, row)) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
    ctx.fillRect(x, y, 3, TILE);
  }
  if (wallsAround(col, row) >= 5) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.1)";
    ctx.fillRect(x, y, TILE, TILE);
  }
  for (const stone of rubbleAt(col, row)) {     // little stones against the wall
    ctx.fillStyle = theme.wallLine;
    drawEllipse(stone.x * TILE, stone.y * TILE, stone.r, stone.r * 0.8);
    ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
    drawEllipse(stone.x * TILE - stone.r * 0.3, stone.y * TILE - stone.r * 0.3, stone.r * 0.4, stone.r * 0.3);
  }
  const d = decorAt(col, row);
  if (d) drawDecoration(d);
}

// A wall: a raised block of stone. Its top has the theme's moss, snow or
// dark crust (with the odd patch), and where there's floor below it,
// you see its darker front side. (Like the 3D walls.)
function drawWall(col, row) {
  const x = col * TILE, y = row * TILE;
  const face = isWallLike(col, row + 1) ? 0 : 8; // the front side shows above open floor
  ctx.fillStyle = theme.cap;
  ctx.fillRect(x, y, TILE, TILE - face);
  ctx.fillStyle = tint(tileNoise(col, row, 7), 0.14, 0.16);
  ctx.fillRect(x, y, TILE, TILE - face);
  // Stone seams on top, like a wall of big bricks.
  ctx.strokeStyle = "rgba(0, 0, 0, 0.16)";
  ctx.lineWidth = 1;
  const seam = y + 9 + Math.floor(tileNoise(col, row, 8) * 8);
  const v1 = x + 6 + Math.floor(tileNoise(col, row, 9) * 20);
  const v2 = x + 4 + Math.floor(tileNoise(col, row, 10) * 24);
  ctx.beginPath();
  ctx.moveTo(x, seam + 0.5); ctx.lineTo(x + TILE, seam + 0.5);
  ctx.moveTo(v1 + 0.5, y); ctx.lineTo(v1 + 0.5, seam);
  if (seam < y + TILE - face) { ctx.moveTo(v2 + 0.5, seam); ctx.lineTo(v2 + 0.5, y + TILE - face); }
  ctx.stroke();
  // A patch of moss / snow / glowing embers now and then.
  if (tileNoise(col, row, 21) < 0.45) {
    const glow = theme.ground === "lava";
    ctx.fillStyle = theme.lump;
    if (glow) ctx.globalAlpha = 0.6 + Math.sin(frameCount * 0.08 + col + row) * 0.3;
    drawEllipse(x + 8 + tileNoise(col, row, 22) * 16, y + 7 + tileNoise(col, row, 23) * 10,
                glow ? 1.6 : 3 + tileNoise(col, row, 24) * 3, glow ? 1.6 : 2 + tileNoise(col, row, 25) * 2);
    ctx.globalAlpha = 1;
  }
  // A light edge along the top, a dark one along the bottom.
  ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
  if (!isWallLike(col, row - 1)) ctx.fillRect(x, y, TILE, 2);
  if (face) {
    ctx.fillStyle = theme.wall;                  // the front side
    ctx.fillRect(x, y + TILE - face, TILE, face);
    ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
    ctx.fillRect(x, y + TILE - face, TILE, face);
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.fillRect(x, y + TILE - 1, TILE, 1);
  }
}

// Deep rock, inside the walls: rugged, darker rock, with lumps and cracks
// (like the 3D view's rock), so it doesn't look like an empty black hole.
function drawRock(col, row) {
  const x = col * TILE, y = row * TILE;
  ctx.fillStyle = theme.rock;
  ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = theme.wallLine;                // big rounded lumps of rock
  for (let i = 0; i < 2; i++) {
    if (tileNoise(col, row, 44 + i) > 0.7) continue;
    drawEllipse(x + 6 + tileNoise(col, row, 46 + i) * 20, y + 6 + tileNoise(col, row, 48 + i) * 20,
                5 + tileNoise(col, row, 50 + i) * 6, 4 + tileNoise(col, row, 52 + i) * 4);
  }
  ctx.fillStyle = "rgba(255, 255, 255, 0.06)";   // light catching the tops of the lumps
  for (let i = 0; i < 2; i++) {
    if (tileNoise(col, row, 44 + i) > 0.7) continue;
    drawEllipse(x + 5 + tileNoise(col, row, 46 + i) * 20, y + 4 + tileNoise(col, row, 48 + i) * 20, 3, 1.5);
  }
  if (tileNoise(col, row, 54) < 0.25) {          // a crack
    ctx.strokeStyle = "rgba(0, 0, 0, 0.4)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 8 + tileNoise(col, row, 55) * 16);
    ctx.lineTo(x + 16, y + 12 + tileNoise(col, row, 56) * 10);
    ctx.lineTo(x + 28, y + 6 + tileNoise(col, row, 57) * 20);
    ctx.stroke();
  }
}

// A decoration from world/decor.js, drawn flat (the 3D view builds the same ones).
function drawDecoration(d) {
  const x = d.x * TILE, y = d.y * TILE;
  if (d.kind === "starfish") {        // a little five-pointed star
    ctx.fillStyle = d.pick(["#ff8a65", "#ffb74d", "#f06292", "#ffd54f"]);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = d.turn + (i / 10) * Math.PI * 2;
      const r = i % 2 ? 2 : 5.5;
      if (i === 0) ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      else ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else if (d.kind === "shell") {    // a little scallop shell, with ridges
    ctx.fillStyle = d.pick(["#fff3e0", "#ffe0b2", "#f8bbd0"]);
    ctx.beginPath();
    ctx.moveTo(x, y + 2.5);
    ctx.arc(x, y + 2.5, 5, Math.PI * 1.1, Math.PI * 1.9);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(120, 80, 60, 0.35)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (const a of [-0.35, 0, 0.35]) { ctx.moveTo(x, y + 2.5); ctx.lineTo(x + Math.sin(a) * 4.5, y + 2.5 - Math.cos(a) * 4.5); }
    ctx.stroke();
  } else if (d.kind === "pebble") {   // a few round pebbles
    for (let i = 0; i < 3; i++) {
      const r = 1.3 + tileNoise(Math.floor(d.x), Math.floor(d.y), 10 + i) * 1.6;
      const px = x + (tileNoise(Math.floor(d.x), Math.floor(d.y), 20 + i) - 0.5) * 11;
      const py = y + (tileNoise(Math.floor(d.x), Math.floor(d.y), 30 + i) - 0.5) * 11;
      ctx.fillStyle = theme.ground === "lava" ? "#4a3a36" : d.pick(["#9e9e9e", "#b0a597", "#8d8478", "#c2b8aa"]);
      drawEllipse(px, py, r, r * 0.8);
      ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
      drawEllipse(px - r * 0.3, py - r * 0.3, r * 0.35, r * 0.25);
    }
  } else if (d.kind === "coral") {    // a little branchy coral
    ctx.strokeStyle = d.pick(["#ff6f91", "#ff9671", "#c77dff"]);
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = d.turn + (i - 1.5) * 0.5 - Math.PI / 2;
      ctx.moveTo(x, y + 4);
      ctx.lineTo(x + Math.cos(a) * (6 + (i % 2) * 3), y + 4 + Math.sin(a) * (6 + (i % 2) * 3));
    }
    ctx.stroke();
    ctx.lineCap = "butt";
  } else if (d.kind === "crystal") {  // pointy ice crystals
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i - 1) * 0.45;
      const h = 6 + tileNoise(Math.floor(d.x), Math.floor(d.y), 40 + i) * 6;
      ctx.fillStyle = d.pick(["#d6f3ff", "#b3e5fc", "#e1f5fe"]);
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * h, y + 3 + Math.sin(a) * h);
      ctx.lineTo(x + Math.cos(a + 1.6) * 2.2, y + 3 + Math.sin(a + 1.6) * 2.2);
      ctx.lineTo(x + Math.cos(a - 1.6) * 2.2, y + 3 + Math.sin(a - 1.6) * 2.2);
      ctx.closePath();
      ctx.fill();
    }
  } else if (d.kind === "ember") {    // a dark rock with a glowing hot middle
    ctx.fillStyle = "#3e2723";
    drawEllipse(x + 1, y + 1, 4, 3);
    ctx.globalAlpha = 0.65 + Math.sin(frameCount * 0.1 + d.turn * 5) * 0.3;
    ctx.fillStyle = d.pick(["#ff7043", "#ffab40", "#ff5722"]);
    drawEllipse(x, y, 2.4, 1.8);
    ctx.globalAlpha = 1;
  }
}

// One tile, top-left corner at (col * TILE, row * TILE).
function drawTile(col, row) {
  const tile = map[row][col];
  const x = col * TILE;
  const y = row * TILE;

  // A secret room nobody has found yet looks like solid rock. (world/rooms.js)
  if (isHidden(col, row)) {
    drawRock(col, row);
    return;
  }

  if (tile === "#") {
    if (touchesFloor(col, row)) drawWall(col, row); // wall next to a room or corridor
    else drawRock(col, row);                       // deep rock (solid inside, nobody sees it)
    return;
  }
  drawFloor(col, row); // floor goes under everything else

  if (tile === "D") {
    ctx.fillStyle = "#8b5a2b";           // wooden door
    ctx.fillRect(x + 2, y, TILE - 4, TILE);
    ctx.fillStyle = "#ffd700";           // keyhole
    ctx.fillRect(x + TILE / 2 - 2, y + TILE / 2 - 2, 4, 6);
  } else if (tile === "K") {
    ctx.fillStyle = "#ffd700";           // golden key
    drawEllipse(x + 12, y + 16, 6, 6);
    ctx.fillRect(x + 16, y + 14, 12, 4);
  } else if (tile === "T") {
    ctx.fillStyle = "#c0392b";           // treasure chest
    ctx.fillRect(x + 4, y + 8, TILE - 8, TILE - 12);
    ctx.fillStyle = "#ffd700";
    ctx.fillRect(x + 4, y + 14, TILE - 8, 3);
  } else if (tile === "O") {
    drawOpenChest(x, y);                 // world/chest.js
  } else if (tile === "S") {
    drawStairs(x, y);                    // world/stage.js
  } else if (tile === "U") {
    drawUrchin(x, y);                    // world/urchins.js
  } else if (tile === "N") {
    drawNest(x, y, col, row);            // world/rooms-draw.js
  } else if (tile === "C") {
    drawCrack(x, y);                     // world/rooms-draw.js
  } else if (tile === "B") {
    drawBars(x, y);                      // world/rooms-draw.js
  } else if (tile === "G") {
    drawGift(x, y);                      // world/rooms-draw.js
  } else if (tile === "Z") {
    drawCage(x, y);                      // boss/cage-draw.js
  } else if (tile === "J") {
    drawCageKey(x, y);                   // boss/cage-draw.js
  }
}
