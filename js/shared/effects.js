// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  SHARED: EFFECTS - "game feel": little things that make actions feel good
//    shake(strength, frames)      - wobble the screen
//    freezeFrame(frames)          - "hit-stop": pause the game for a moment
//    burst(x, y, color, count)    - a puff of particles flying outward
//    floatText(x, y, text, color) - a number that floats up and fades,
//                                   like "-1" or "+2"
//    ring(x, y, radius, color)    - a circle that grows out to "radius" and
//                                   fades (a shockwave)
//    celebrate(x, y, { ... })     - several of these at once (see below)
// =====================================================================

const particles = [];
const floatingTexts = [];
const rings = [];
const RING_TIME = 18; // frames a ring takes to grow and fade
let shakeTime = 0;
let shakeStrength = 0;

// HIT-STOP: freeze the whole game for a few frames when something big
// happens. It's tiny (a tenth of a second) but makes hits feel POWERFUL.
let hitStop = 0;
function freezeFrame(frames) {
  hitStop = Math.max(hitStop, frames);
}

function shake(strength, frames) {
  if (!settings.shake) return; // core/settings.js: screen shake switched off
  // A bigger shake replaces a smaller one; a small one doesn't cancel a big one.
  if (strength >= shakeStrength || shakeTime <= 0) {
    shakeStrength = strength;
    shakeTime = frames;
  }
}

function ring(x, y, radius, color) {
  rings.push({ x, y, radius, color, life: RING_TIME });
}

function burst(x, y, color, count = 10, speed = 2.5) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;  // a random direction
    const s = speed * (0.4 + Math.random());    // a random speed
    const life = 20 + Math.floor(Math.random() * 15);
    particles.push({
      x: x, y: y,
      dx: Math.cos(angle) * s,
      dy: Math.sin(angle) * s,
      life: life, maxLife: life,
      size: 2 + Math.random() * 2,
      color: color,
    });
  }
}

function floatText(x, y, text, color, size = 16) {
  floatingTexts.push({ x: x, y: y, text: text, color: color, life: 50, size });
}

// A boss's last hit: a white flash, and a moment of SLOW MOTION.
let flashTime = 0;      // frames left of the white flash
let slowTime = 0;       // frames left of slow motion
const FLASH_TIME = 18;
function flashScreen() {
  if (settings.shake) flashTime = FLASH_TIME; // (flashes are off with screen shake: core/settings.js)
}
function slowMotion(frames) {
  slowTime = Math.max(slowTime, frames);
}
// Called every frame (core/update.js): true = skip this frame (half speed).
function slowMotionStep() {
  if (flashTime > 0) flashTime -= 1;
  if (slowTime <= 0) return false;
  slowTime -= 1;
  return slowTime % 2 === 1;
}
function drawScreenFlash() {
  if (flashTime <= 0) return;
  ctx.fillStyle = "rgba(255, 255, 255, " + (flashTime / FLASH_TIME) * 0.6 + ")";
  ctx.fillRect(0, 0, view.width, view.height);
}

// A big moment, all in one call. Pick any of these:
//   color, particles, speed - a burst of particles
//   text, textColor         - floating text just above (x, y)
//   shake: [strength, frames], freeze: frames
//   beep: "name", sound: ["name", volume], score: points
// Example:
//   celebrate(x, y, { color: "#ff9800", particles: 16, text: "+50", score: 50, beep: "defeat" });
function celebrate(x, y, fx) {
  if (fx.color) burst(x, y, fx.color, fx.particles ?? 10, fx.speed ?? 2.5);
  if (fx.text) floatText(x, y - (fx.textRise ?? 14), fx.text, fx.textColor || fx.color);
  if (fx.shake) shake(fx.shake[0], fx.shake[1]);
  if (fx.freeze) freezeFrame(fx.freeze);
  if (fx.beep) beep(fx.beep);
  if (fx.sound) playSound(fx.sound[0], fx.sound[1]);
  if (fx.score) addScore(fx.score);
}

// Called every frame while playing.
function updateEffects() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.dx;
    p.y += p.dy;
    p.dx *= 0.92; // slow down
    p.dy *= 0.92;
    p.life -= 1;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = rings.length - 1; i >= 0; i--) {
    rings[i].life -= 1;
    if (rings[i].life <= 0) rings.splice(i, 1);
  }
  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const t = floatingTexts[i];
    t.y -= 0.6;   // drift upward
    t.life -= 1;
    if (t.life <= 0) floatingTexts.splice(i, 1);
  }
  if (shakeTime > 0) shakeTime -= 1;
}

// How far to nudge the screen this frame (random wobble that fades out).
function shakeOffset() {
  if (shakeTime <= 0) return { x: 0, y: 0 };
  const s = shakeStrength * Math.min(1, shakeTime / 10);
  return { x: (Math.random() - 0.5) * 2 * s, y: (Math.random() - 0.5) * 2 * s };
}

// Drawn in the world (inside the camera), on top of everything else.
function drawEffects() {
  for (const p of particles) {
    ctx.globalAlpha = p.life / p.maxLife;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;

  ctx.lineWidth = 4;
  for (const r of rings) {
    const grown = 1 - r.life / RING_TIME; // 0 -> 1 as it grows
    ctx.globalAlpha = r.life / RING_TIME;
    ctx.strokeStyle = r.color;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius * grown, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  ctx.textAlign = "center";
  ctx.lineWidth = 3;
  for (const t of floatingTexts) {
    ctx.font = "bold " + (t.size || 16) + "px sans-serif";
    ctx.globalAlpha = Math.min(1, t.life / 20);
    ctx.strokeStyle = "#000";
    ctx.strokeText(t.text, t.x, t.y);   // dark outline so it's readable anywhere
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

// Forget all effects (new stage).
function clearEffects() {
  particles.length = 0;
  floatingTexts.length = 0;
  rings.length = 0;
  shakeTime = 0;
  hitStop = 0;
}
