// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  SHARED: SHAPES - small drawing helpers used everywhere.
//  They use the current fillStyle / strokeStyle / lineWidth.
//    drawEllipse(x, y, rx, ry, rot)      a filled oval
//    outlinedEllipse(x, y, rx, ry, rot)  a filled oval with an outline
//    strokeCircle(x, y, r)               a circle outline
//    drawStar(x, y, r)                   a filled 5-pointed star
//    drawDizzyStars(...)                 stars circling a dazed head
//    drawWarningMark(x, y, size, color)  a "!" warning
//    drawHealthBar(...)                  a health bar
//    wrapText(text, maxWidth)            split text into lines that fit
//    inkEllipse, cuteEye2D, blush2D,     cute cartoon faces (real animal eyes:
//    smile2D, octopusEye2D, shinyEye2D   bead eyes that blink, rosy cheeks, smiles)
// =====================================================================

// A filled oval centered at (x, y). rx = how wide (radius), ry = how
// tall (radius). rotation (optional) tilts it, in radians.
function drawEllipse(x, y, rx, ry, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  ctx.fill();
}

// A filled oval with an outline around it.
function outlinedEllipse(x, y, rx, ry, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

// Just the outline of a circle.
function strokeCircle(x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}

// A 5-pointed star centered at (x, y).
function drawStar(x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 === 0 ? r : r * 0.45; // alternate outer and inner points
    ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  }
  ctx.closePath();
  ctx.fill();
}

// Gold stars circling around (x, y), like a cartoon dizzy head.
// spreadX / spreadY = how wide and tall the circle is; speed = how fast it spins.
function drawDizzyStars(x, y, count, spreadX, spreadY, starSize, speed) {
  ctx.fillStyle = "#ffd700";
  for (let i = 0; i < count; i++) {
    const angle = frameCount * speed + (i * Math.PI * 2) / count;
    drawStar(x + Math.cos(angle) * spreadX, y + Math.sin(angle) * spreadY, starSize);
  }
}

// HIGH CONTRAST (core/settings.js): a bright double ring that stands out
// on any floor (red for enemies, gold for items and friends).
function drawContrastRing(x, y, r, color) {
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#000000";
  strokeCircle(x, y, r + 1.5);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = color;
  strokeCircle(x, y, r);
}

// A bold "!" warning, centered at (x, y).
function drawWarningMark(x, y, size, color = "#ff3b3b") {
  ctx.fillStyle = color;
  ctx.font = "bold " + size + "px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("!", x, y);
}

// A health bar centered at (x, y). amount goes from 0 (empty) to 1 (full).
// The color goes green -> yellow -> red as health drops, unless you give it a color.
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


// ---------------------------------------------------------------------
// CARTOON FACES: cute faces for the animals, to match the 3D ones
// (view3d/kit3d.js), with each animal's REAL kind of eye.
// ---------------------------------------------------------------------

const INK = "#1d1a2b"; // the dark outline color

// An oval with a dark cartoon outline.
function inkEllipse(x, y, rx, ry, fill, rotation = 0) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  outlinedEllipse(x, y, rx, ry, rotation);
}

// A shiny black bead eye with a little white sparkle (r = how big).
// ring (optional) = a colored ring around it (like a puffin's).
// Every few seconds it blinks: a short curved line instead.
function cuteEye2D(x, y, r, ring = null) {
  if (frameCount % 210 < 6) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x, y - r * 0.4, r, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
    return;
  }
  if (ring) {
    ctx.fillStyle = ring;
    drawEllipse(x, y, r * 1.3, r * 1.35);
  }
  ctx.fillStyle = INK;
  drawEllipse(x, y, r * 0.85, r);
  ctx.fillStyle = "#ffffff";
  drawEllipse(x + r * 0.3, y - r * 0.4, r * 0.35, r * 0.35);
  drawEllipse(x - r * 0.25, y + r * 0.42, r * 0.16, r * 0.16);
}

// A real octopus eye: golden, with a sideways bar-shaped pupil.
function octopusEye2D(x, y, r) {
  if (frameCount % 210 < 6) return cuteEye2D(x, y, r); // (blinks like the others)
  ctx.fillStyle = "#e8c547";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.8;
  outlinedEllipse(x, y, r * 0.9, r);
  ctx.fillStyle = INK;
  ctx.fillRect(x - r * 0.7, y - r * 0.18, r * 1.4, r * 0.36);
  ctx.fillStyle = "#ffffff";
  drawEllipse(x + r * 0.3, y - r * 0.5, r * 0.22, r * 0.22);
}

// A shrimp's (or crab's, or lobster's) eye: just a shiny dark dot.
function shinyEye2D(x, y, r, color = "#111111") {
  ctx.fillStyle = color;
  drawEllipse(x, y, r, r);
  ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
  drawEllipse(x + r * 0.35, y - r * 0.35, r * 0.32, r * 0.32);
}

// Rosy cheeks.
function blush2D(x, y, r = 2) {
  ctx.fillStyle = "rgba(255, 143, 171, 0.75)";
  drawEllipse(x, y, r, r * 0.6);
}

// A little smile.
function smile2D(x, y, r = 1.5) {
  ctx.strokeStyle = "#3b1f2b";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y - r * 0.5, r, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}
