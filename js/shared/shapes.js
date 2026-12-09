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
