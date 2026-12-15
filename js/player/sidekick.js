// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  SIDEKICK: an animal you've freed from a cage follows you around (a
//  little smaller than you) and HELPS! Every couple of seconds, it darts
//  at a shrimp near you and gives it a weak hit:
//    seal: slap    puffin: peck (reaches further: it flies)
//    octopus: ink (the shrimp sees stars for a second)
//    turtle: bump (a big push, but slower)    orca: bump (a big push)
//  It can't be hurt, and it never goes far from you.
//  Which one: Settings > Sidekick (core/settings.js "sidekick"): the one
//  you freed last ("auto"), one you pick, or off. Never the animal you're
//  playing as. (3D: view3d/scene3d.js.)
// =====================================================================

const SIDEKICK_SIZE = 16;
const SIDEKICK_SCALE = 0.6;         // drawn this much smaller than you
const SIDEKICK_LAG = 18;            // it walks where you were this many frames ago...
const SIDEKICK_GAP = 24;            // ...but stops this far from you (so it's never hidden under you)
const SIDEKICK_RANGE = 3.5 * TILE;  // it goes for shrimp this close to it...
const SIDEKICK_LEASH = 5 * TILE;    // ...and this close to you
const SIDEKICK_FOLLOW_SPEED = 4;
const SIDEKICK_DASH_SPEED = 4.5;
const SIDEKICK_DASH_TIME = 50;      // frames it tries before giving up on a shrimp
const SIDEKICK_COOLDOWN = 120;      // frames between hits (2 seconds)
const SIDEKICK_DAMAGE = 1;          // a plain shrimp takes 3 hits
const SIDEKICK_TOO_FAR = 6 * TILE;  // left this far behind (a new stage...)? It catches up at once

// What each animal does when it hits. (Any other animal: like the seal.)
const SIDEKICK_MOVES = {
  seal:    { text: "SLAP!", push: 12 },
  puffin:  { text: "PECK!", push: 6, range: 1.3 },
  octopus: { text: "INK!",  push: 4, stun: 60 },
  turtle:  { text: "BUMP!", push: 26, cooldown: 1.4 },
  orca:    { text: "BUMP!", push: 30 },
};

const sidekick = {
  x: 0, y: 0, size: SIDEKICK_SIZE,
  animal: null,       // who it is (null = no sidekick)
  facing: 1, walkTime: 0,
  mode: "follow",     // "follow" (you), "dash" (at a shrimp) or "back" (to you)
  target: null, timer: 0, cooldown: SIDEKICK_COOLDOWN,
  trail: [],          // where you've been lately (it follows your footsteps)
};

// The animals you could have as a sidekick right now (the Settings menu
// cycles through these): "auto", every animal you've freed (not the one
// you're playing as), and "off".
function sidekickChoices() {
  const freed = freedAnimals.filter(id => isUnlocked(id) && id !== player.animal); // core/save.js, player/animals.js
  return ["auto", ...freed, "off"];
}

// Who your sidekick is, from the setting (or null).
function sidekickAnimal() {
  const choice = settings.sidekick; // core/settings.js
  const freed = sidekickChoices().slice(1, -1);
  if (choice === "off" || freed.length === 0) return null;
  if (freed.includes(choice)) return choice;
  return freed[freed.length - 1]; // "auto" (or one you can't have now): the one you freed last
}

// The Settings menu: change to the next (or previous) choice.
function changeSidekick(step) {
  const choices = sidekickChoices();
  if (choices.length <= 2) return beep("bonk"); // nobody freed yet
  const now = Math.max(0, choices.indexOf(settings.sidekick));
  settings.sidekick = choices[(now + step + choices.length) % choices.length];
  saveSettings();
  beep("select");
}

// What the Settings menu shows.
function sidekickChoiceName() {
  if (sidekickChoices().length <= 2) return "none yet";
  if (settings.sidekick === "off") return "OFF";
  const who = sidekickAnimal();
  return (settings.sidekick === "auto" ? "Auto: " : "") + ANIMALS[who].name;
}

// A new stage (world/stage.js): it arrives right next to you.
function placeSidekick() {
  sidekick.trail.length = 0;
  sidekick.mode = "follow";
  sidekick.target = null;
  sidekick.x = player.x + (player.size - SIDEKICK_SIZE) / 2 - player.facing * SIDEKICK_GAP; // just behind you
  sidekick.y = player.y + (player.size - SIDEKICK_SIZE) / 2 + 4;
}

// Move toward a spot (its middle), at most "speed" pixels. True = arrived.
function sidekickMoveTo(spot, speed) {
  const c = centerOf(sidekick);
  const dx = spot.x - c.x, dy = spot.y - c.y;
  const distance = Math.hypot(dx, dy);
  if (distance > 0.5) {
    const step = Math.min(speed, distance);
    sidekick.x += (dx / distance) * step;
    sidekick.y += (dy / distance) * step;
    faceToward(sidekick, dx, 0.2); // shared/motion.js
    sidekick.walkTime += 1;
  }
  return distance <= speed;
}

// The shrimp it goes for: the nearest one it can see, near it and near you.
function sidekickTarget(move) {
  let best = null, closest = SIDEKICK_RANGE * (move.range || 1);
  for (const s of enemies) {
    if (s.gone || !isBadShrimp(s) || isSolid(tileAt(centerOf(s).x, centerOf(s).y))) continue; // (not an eel in its hole)
    const d = directionTo(sidekick, s).distance;
    if (d < closest && directionTo(player, s).distance < SIDEKICK_LEASH && canSee(sidekick, s)) {
      closest = d;
      best = s;
    }
  }
  return best;
}

// Every frame (core/update.js).
function updateSidekick() {
  sidekick.animal = sidekickAnimal();
  if (!sidekick.animal) return;
  const move = SIDEKICK_MOVES[sidekick.animal] || SIDEKICK_MOVES.seal;
  const you = centerOf(player);
  sidekick.trail.push({ x: you.x, y: you.y });
  if (sidekick.trail.length > SIDEKICK_LAG) sidekick.trail.shift();
  const home = sidekick.trail[0];
  if (directionTo(sidekick, player).distance > SIDEKICK_TOO_FAR) placeSidekick(); // left behind: catch up
  tick(sidekick, "cooldown"); // shared/math.js

  if (sidekick.mode === "dash") {
    const t = sidekick.target;
    sidekick.timer -= 1;
    if (!t || t.gone || !isBadShrimp(t) || sidekick.timer <= 0) {
      sidekick.mode = "back";
    } else {
      sidekickMoveTo(centerOf(t), SIDEKICK_DASH_SPEED);
      if (touching(sidekick, t, 2)) { // shared/collision.js
        sidekickHits(t, move);
        sidekick.mode = "back";
      }
    }
  } else if (sidekick.mode === "back") {
    if (sidekickMoveTo(home, SIDEKICK_DASH_SPEED) || directionTo(sidekick, player).distance <= SIDEKICK_GAP) sidekick.mode = "follow";
  } else {
    if (directionTo(sidekick, player).distance > SIDEKICK_GAP) sidekickMoveTo(home, SIDEKICK_FOLLOW_SPEED);
    if (sidekick.cooldown === 0 && gameState === "playing") {
      const target = sidekickTarget(move);
      if (target) {
        sidekick.mode = "dash";
        sidekick.target = target;
        sidekick.timer = SIDEKICK_DASH_TIME;
      }
    }
  }
}

// Gotcha! A weak hit, a push, and (the octopus) some ink in its eyes.
function sidekickHits(target, move) {
  const dir = directionTo(sidekick, target);
  const c = centerOf(target);
  floatText(c.x, c.y - 16, move.text, "#ffffff"); // shared/effects.js
  burst(c.x, c.y, sidekick.animal === "octopus" ? "#3d3d5c" : "#ffffff", 6, 2);
  beep("bonk");
  sidekick.cooldown = Math.round(SIDEKICK_COOLDOWN * (move.cooldown || 1));
  sidekick.target = null;
  if (move.stun && !isMiniBoss(target)) target.stunTime = move.stun; // (orca.js's waves use this too)
  hitShrimp(target, SIDEKICK_DAMAGE, dir.x, dir.y, move.push); // enemies/combat.js
}

// Draw it (2D, from core/draw.js): the animal's own drawing, smaller.
function drawSidekick() {
  if (!sidekick.animal) return;
  const a = ANIMALS[sidekick.animal];
  const c = centerOf(sidekick);
  ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
  drawEllipse(c.x, c.y + 8, 8, 3); // a little shadow
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.scale(sidekick.facing * SIDEKICK_SCALE, SIDEKICK_SCALE);
  ctx.rotate(Math.sin(sidekick.walkTime * 0.3) * a.waddle);
  if (sidekick.mode === "dash") ctx.rotate(0.25); // leaning in
  a.drawShape(false);
  ctx.restore();
}
