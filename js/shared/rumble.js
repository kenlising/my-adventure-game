// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  RUMBLE: a little buzz you can FEEL on big moments, on phones that can
//  vibrate (most Android phones; iPhones can't) and game controllers
//  that can rumble.
//    rumble("hurt")   when a shrimp gets you
//    rumble("chest")  opening a treasure chest
//    rumble("boss")   beating a boss (a long happy buzz)
//  Switch it off in Settings (core/settings.js: vibrate).
//  Nothing is sent anywhere: it only asks this device to buzz.
// =====================================================================

// Each buzz: how it feels on a phone (milliseconds: buzz, pause, buzz...)
// and on a controller (how long, and how strong: 0 to 1).
const RUMBLES = {
  hurt:  { phone: [45],             pad: { duration: 120, strong: 0.6, weak: 0.4 } },
  chest: { phone: [25],             pad: { duration: 80,  strong: 0.2, weak: 0.5 } },
  boss:  { phone: [90, 50, 160],    pad: { duration: 400, strong: 0.8, weak: 0.6 } },
};

// Can this device buzz at all? (For the Settings menu note.)
function canRumble() {
  return typeof navigator !== "undefined" &&
         (typeof navigator.vibrate === "function" || !!rumblingPad());
}

// The first plugged-in controller that can rumble, or null.
function rumblingPad() {
  if (typeof navigator === "undefined" || typeof navigator.getGamepads !== "function") return null;
  try {
    return [...navigator.getGamepads()].find(pad => pad && pad.connected && pad.vibrationActuator) || null;
  } catch (e) {
    return null;
  }
}

function rumble(name) {
  const buzz = RUMBLES[name];
  if (!buzz || !settings.vibrate || typeof navigator === "undefined") return; // core/settings.js
  // (Each one is tried on its own: a browser can say no, and the game carries on.)
  try {
    if (typeof navigator.vibrate === "function") navigator.vibrate(buzz.phone);
  } catch (e) {}
  try {
    const pad = rumblingPad();
    if (pad) {
      const effect = pad.vibrationActuator.playEffect("dual-rumble", {
        duration: buzz.pad.duration, strongMagnitude: buzz.pad.strong, weakMagnitude: buzz.pad.weak,
      });
      if (effect && effect.catch) effect.catch(() => {});
    }
  } catch (e) {}
}
