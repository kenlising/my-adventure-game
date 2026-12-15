// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  EELS (green, from stage 7): an eel lives in a HOLE in a wall, next to
//  a corridor or a room. It waits in there, and when you're right in
//  front of its hole, it LUNGES out at you! Then it's tired for a moment
//  (dizzy stars: hit it now!), and slowly slides back in.
//    - THE TELL: bubbles rise out of its hole, and its eyes glow in the
//      dark. Just before it lunges, its head pokes out, the bubbles boil
//      and its eyes go red (and a "!").
//    - Don't stand in front of a hole! Walk past quickly, or make it
//      lunge and miss, then get it while it's tired.
//    - Ice and bops can still reach it in its hole, if you aim right at it.
//    - It doesn't chase you, and butter doesn't scare it (it just hides).
//    - An eel with no hole nearby swims around like a shrimp.
//  Its "shoot" goes: "none" (in its hole) -> "aim" (about to lunge) ->
//  "lunge" -> "tired" -> "back" (sliding back in) -> "none".
//  (Its 3D model: view3d/creatures3d.js.)
// =====================================================================

const EEL_LINE = 20;            // you're "in front of" its hole within this many pixels of its line
const EEL_REACH = 3 * TILE;     // the furthest it lunges out (pixels, from the middle of its hole)
const EEL_LUNGE_SPEED = 7;      // pixels per frame, lunging out...
const EEL_BACK_SPEED = 0.8;     // ...and slowly sliding back in
const EEL_TIRED = 100;          // frames it lies there tired after a lunge (your chance!)
const EEL_REST = 120;           // frames before it can lunge again, once it's back in
const EEL_PEEK = 8;             // how far its head pokes out while it gets ready (pixels)
const EEL_HOLE_SEARCH = 12;     // it looks for a hole this many steps from where it was put
const EEL_LUNGE_ROOM = 3;       // a hole needs this many open tiles in front of it

defineKind("eel", {
  label: "EEL",
  firstStage: 7,
  maxCount: 3,
  chases: false,     // it waits in its hole (enemies/notice.js)
  scatters: false,   // butter doesn't make it run: it just stays hidden (enemies/shrimp.js)
  inTraps: false,    // never in a trap room: its hole could be outside the room (world/rooms.js)
  champions: false,  // never a champion (enemies/champions.js)
  colors: kindColors("#7bc96f", "#2e6b3a"),
  minimapColor: "#7bc96f",
  setUp: findEelHole,
  act: updateEel,
  drawSpecial: eel => (eelInHole(eel) ? (drawEelInHole(eel), true) : false),
  drawBody: drawEelBody,
  drawCooked: () => {},
});

// Find a hole for a new eel: a wall next to a floor tile, with room in
// front of it to lunge. (No hole? It stays a swimming eel.)
function findEelHole(eel) {
  eel.hole = null;
  eel.reach = 0;
  if (!map.length || isSolid(tileAt(centerOf(eel).x, centerOf(eel).y))) return; // (the guide's pictures)
  const taken = new Set(enemies.filter(s => s.hole).map(s => s.hole.col + "," + s.hole.row));
  const you = tileOf(player);
  const holes = [];
  for (const spot of findFloorSpots(eel, { maxSteps: EEL_HOLE_SEARCH })) { // shared/grid.js
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const col = spot.col - dx, row = spot.row - dy; // the wall behind this floor tile
      // Never near where you start (like every shrimp: world/map.js), or in the walls of your starting room.
      if (Math.hypot(col - you.col, row - you.row) < SHRIMP_SAFE_RADIUS) continue;
      if (startRoom && col >= startRoom.x - 1 && col <= startRoom.x + startRoom.w && row >= startRoom.y - 1 && row <= startRoom.y + startRoom.h) continue;
      if (!map[row] || map[row][col] !== "#" || isHidden(col, row) || taken.has(col + "," + row)) continue; // world/rooms.js
      const hole = { col, row, dx, dy };
      if (holeRoom(hole) >= EEL_LUNGE_ROOM * TILE) holes.push(hole);
    }
  }
  if (holes.length === 0) return;
  eel.hole = randomItem(holes);
  eel.dx = eel.dy = 0;
  placeEel(eel);
}

// How far out of this hole an eel can lunge (pixels): up to EEL_REACH,
// less if a wall (or a door, or trap bars) is in the way.
function holeRoom(hole) {
  let open = 0;
  while (open < 4) {
    const col = hole.col + hole.dx * (open + 1), row = hole.row + hole.dy * (open + 1);
    if (!map[row] || map[row][col] === undefined || isSolid(map[row][col])) break;
    open++;
  }
  return Math.min(EEL_REACH, open * TILE);
}

// Put the eel where it should be: "reach" pixels out of its hole.
function placeEel(eel) {
  const { col, row, dx, dy } = eel.hole;
  eel.x = (col + 0.5) * TILE + dx * eel.reach - eel.size / 2;
  eel.y = (row + 0.5) * TILE + dy * eel.reach - eel.size / 2;
  eel.facing = dx < 0 ? -1 : 1;
}

// Is it (mostly) hidden in its hole right now? (Drawing, 2D and 3D.)
function eelInHole(eel) {
  return !!eel.hole && eel.reach < TILE / 2;
}

// The middle of its hole's opening (where the bubbles come out).
function holeMouth(eel) {
  const { col, row, dx, dy } = eel.hole;
  return { x: (col + 0.5 + dx * 0.5) * TILE, y: (row + 0.5 + dy * 0.5) * TILE };
}

// Is the target right in front of the hole, close enough to lunge at?
function inFrontOfHole(eel, target) {
  const { col, row, dx, dy } = eel.hole;
  const hole = { x: (col + 0.5) * TILE, y: (row + 0.5) * TILE };
  const c = centerOf(target);
  const along = (c.x - hole.x) * dx + (c.y - hole.y) * dy;          // how far out in front
  const across = Math.abs((c.x - hole.x) * dy - (c.y - hole.y) * dx); // how far to the side
  if (along < TILE / 2 || along > holeRoom(eel.hole) + TILE / 2 || across > EEL_LINE) return false;
  const mouth = holeMouth(eel);
  return canSee({ x: mouth.x + dx * 4, y: mouth.y + dy * 4, size: 0 }, target) && !hiddenInKelp(target); // shared/collision.js, world/ground.js
}

// Every frame. Returns true (busy: it never patrols), unless it has no hole.
function updateEel(eel, target, friendly) {
  if (!eel.hole) return false;
  if (friendly) { // buttered: it leaves its hole for good, and hunts with your other buttered shrimp
    if (eel.reach < TILE) {
      eel.reach = TILE;
      placeEel(eel);
    }
    eel.hole = null;
    eel.charge = "none";
    return false;
  }
  tick(eel, "shootRest");
  if (eel.shoot === "aim") {               // its head pokes out... the bubbles boil...
    eel.shootTimer -= 1;
    eel.reach = Math.min(EEL_PEEK, eel.reach + 0.5);
    if (eel.shootTimer <= 0) {
      eel.shoot = "lunge";
      if (tileOnScreen(eel.hole.col, eel.hole.row)) beep("snap"); // enemies/respawn.js
    }
  } else if (eel.shoot === "lunge") {      // LUNGE!
    const room = holeRoom(eel.hole);
    eel.reach = Math.min(room, eel.reach + EEL_LUNGE_SPEED);
    if (eel.reach >= room) {
      eel.shoot = "tired";
      eel.shootTimer = EEL_TIRED;
    }
  } else if (eel.shoot === "tired") {      // lying there, worn out
    eel.shootTimer -= 1;
    if (eel.shootTimer <= 0) eel.shoot = "back";
  } else if (eel.shoot === "back" || eel.reach > 0) { // sliding back into its hole
    eel.reach = Math.max(0, eel.reach - EEL_BACK_SPEED);
    if (eel.reach === 0) {
      eel.shoot = "none";
      eel.shootRest = EEL_REST;
    }
  } else if (eel.shootRest === 0 && player.butterTime === 0 && inFrontOfHole(eel, target)) {
    eel.shoot = "aim";                     // you're in front of its hole: get ready...
    eel.shootWarning = Math.round(difficulty("pistolWarning")); // core/difficulty.js
    eel.shootTimer = eel.shootWarning;
  }
  eel.charge = eel.shoot === "tired" ? "dazed" : "none"; // tired: it can't bite, and it's seeing stars
  if (eel.shoot === "lunge" || eel.reach >= TILE / 2) eel.walkTime += eel.shoot === "lunge" ? 3 : 1; // wiggling
  placeEel(eel); // (even if something knocked it: it's stuck in its hole)
  return true;
}


// ---------------------------------------------------------------------
// DRAWING (2D)
// ---------------------------------------------------------------------

// In its hole: a dark hole in the wall, two glowing eyes, and bubbles.
function drawEelInHole(eel) {
  const { dx, dy } = eel.hole;
  const mouth = holeMouth(eel);
  const ready = eel.shoot === "aim";
  const kind = kindOf(eel);
  ctx.save();
  ctx.translate(mouth.x, mouth.y);
  ctx.rotate(Math.atan2(dy, dx)); // now +x points out of the hole
  ctx.fillStyle = "#0b0f14";
  drawEllipse(-3, 0, 6, 10);      // the hole
  if (eel.reach > 1) {            // its head, poking out
    ctx.fillStyle = kind.colors.normal[0];
    ctx.strokeStyle = kind.colors.normal[1];
    ctx.lineWidth = 1;
    outlinedEllipse(-6 + eel.reach, 0, 7, 5);
  }
  if (frameCount % 160 > 8 || ready) {  // glowing eyes (blinking now and then); red when it's about to lunge
    ctx.fillStyle = ready ? "#ff5252" : "#f4d03f";
    drawEllipse(-2 + eel.reach, -3.5, 1.6, 1.6);
    drawEllipse(-2 + eel.reach, 3.5, 1.6, 1.6);
  }
  if (eel.state === "frozen") {
    ctx.fillStyle = "rgba(170, 220, 255, 0.6)";
    ctx.fillRect(-8, -11, 12, 22);
  }
  ctx.restore();
  // Bubbles drifting up out of the hole (lots, quickly, when it's about to lunge).
  if (eel.state !== "frozen") {
    const count = ready ? 6 : 2, speed = ready ? 0.045 : 0.012;
    ctx.strokeStyle = "rgba(230, 248, 255, 0.85)";
    ctx.lineWidth = 1;
    for (let i = 0; i < count; i++) {
      const t = (frameCount * speed + i / count + eel.hole.col * 0.37) % 1; // 0 -> 1, over and over
      const bx = mouth.x + dx * 5 + Math.sin(t * 7 + i) * 3;
      const by = mouth.y + dy * 5 - t * 24;
      ctx.globalAlpha = 1 - t;
      strokeCircle(bx, by, 1.4 + t * 1.6);
    }
    ctx.globalAlpha = 1;
  }
  if (ready) drawWarningMark(mouth.x, mouth.y - 26, 18);
  if (settings.contrast) drawContrastRing(mouth.x, mouth.y, 14, "#ff2d2d"); // core/settings.js
}

// Out of its hole: a long wiggly body (its tail still in the hole),
// facing right, centered on (0, 0). (Turned up or down for holes in the
// walls above or below.)
function drawEelBody(eel, body, outline, swim) {
  if (eel.hole && eel.hole.dx === 0) ctx.rotate(Math.atan2(eel.hole.dy, 0));
  const head = 10;
  const tail = eel.hole ? Math.min(-14, 16 - eel.reach) : -24; // (back to the wall)
  const pieces = Math.max(4, Math.round((head - tail) / 5));
  const at = i => {
    const x = tail + (head - tail) * (i / pieces);
    return { x, y: Math.sin(swim * 0.3 + x * 0.25) * 2.5 * (1 - i / pieces), r: 3.5 + (i / pieces) * 2.5 };
  };
  ctx.fillStyle = outline;                // the outline, then the body on top: one smooth tube
  for (let i = 0; i <= pieces; i++) { const p = at(i); drawEllipse(p.x, p.y, p.r + 1, p.r + 1); }
  ctx.fillStyle = body;
  for (let i = 0; i <= pieces; i++) { const p = at(i); drawEllipse(p.x, p.y, p.r, p.r); }
  ctx.fillStyle = "rgba(255, 255, 255, 0.25)"; // a lighter stripe along its back
  for (let i = 0; i < pieces; i += 2) { const p = at(i); drawEllipse(p.x, p.y - p.r * 0.4, p.r * 0.6, p.r * 0.3); }
  // The head: a pale chin, a mouth (wide open when it lunges), and a yellow eye
  ctx.fillStyle = body;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1;
  outlinedEllipse(head + 2, 0, 7, 5.5);
  ctx.fillStyle = "#e8f5d0";
  drawEllipse(head + 3, 2.5, 4.5, 2);
  if (eel.shoot === "lunge" || eel.shoot === "aim") {
    ctx.fillStyle = "#5a1f1f";
    ctx.beginPath();
    ctx.moveTo(head + 2, 1);
    ctx.lineTo(head + 10, -2.5);
    ctx.lineTo(head + 10, 4.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#f4d03f";
  drawEllipse(head + 4, -2, 2.1, 2.1);
  shinyEye2D(head + 4.4, -2, 1.1, "#111111"); // shared/shapes.js
}
