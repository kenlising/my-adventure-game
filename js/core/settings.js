// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  SETTINGS: how YOU like the game (the Settings menu: ui/settings-menu.js).
//    sound     sound effects volume, 0 (off) to 10
//    music     music volume, 0 (off) to 10 (shared/music.js)
//    shake     screen shake and flashes on big moments (some people get
//              dizzy from them)
//    gentle    GENTLE MODE: +2 max health and slower shrimp (younger players)
//    contrast  HIGH CONTRAST: bright rings around shrimp and items, so
//              they're easy to tell apart from the floor
//    vibrate   a little buzz on phones (and game controllers) when you're
//              hurt, open a chest or beat a boss (shared/rumble.js)
//    lowDetail LOW DETAIL 3D: no outlines, floating bubbles, light rays or
//              scenery, and fewer pixels, so 3D runs smoothly on older
//              phones and laptops (view3d/)
//    sidekick  which freed animal follows you and helps (player/sidekick.js):
//              "auto" (the one you freed last), "off", or an animal's id
//  Remembered in the browser (penguinSettings), and checked when loaded,
//  so a strange saved value can't break anything.
//  Loaded early (after core/save.js), because other files ask for these.
// =====================================================================

const SETTINGS_KEY = "penguinSettings";
const GENTLE_HP = 2;       // gentle mode: this much more max health...
const GENTLE_SPEED = 0.8;  // ...and shrimp swim 20% slower

const settings = { sound: 10, music: 6, shake: true, gentle: false, contrast: false,
                   vibrate: true, lowDetail: false, sidekick: "auto" };

// Read the saved settings (anything odd is ignored).
function loadSettings() {
  let data;
  try { data = JSON.parse(readStorage(SETTINGS_KEY)); } catch (e) { return; } // core/save.js
  if (!data || typeof data !== "object") return;
  const level = value => (Number.isInteger(value) && value >= 0 && value <= 10 ? value : null);
  if (level(data.sound) !== null) settings.sound = data.sound;
  if (level(data.music) !== null) settings.music = data.music;
  for (const key of ["shake", "gentle", "contrast", "vibrate", "lowDetail"]) {
    if (typeof data[key] === "boolean") settings[key] = data[key];
  }
  // Only a short, plain name (player/sidekick.js checks it's an animal you've freed).
  if (typeof data.sidekick === "string" && /^[a-z]{1,20}$/.test(data.sidekick)) settings.sidekick = data.sidekick;
}
loadSettings();

function saveSettings() {
  writeStorage(SETTINGS_KEY, JSON.stringify(settings)); // core/save.js
}

// 0 to 1, for the sound code (shared/sound.js, shared/music.js).
function soundVolume() { return settings.sound / 10; }
function musicVolume() { return settings.music / 10; }

// Gentle mode's extra health (player/animals.js adds it to every animal).
function gentleHp() {
  return settings.gentle ? GENTLE_HP : 0;
}

// Gentle mode's slower shrimp (enemies/shrimp.js).
function gentleSpeed() {
  return settings.gentle ? GENTLE_SPEED : 1;
}

// Switch gentle mode on or off. Mid-game, your health changes right away.
function setGentle(on) {
  if (on === settings.gentle) return;
  settings.gentle = on;
  const change = on ? GENTLE_HP : -GENTLE_HP;
  player.maxHp = Math.max(1, player.maxHp + change);
  player.hp = clamp(player.hp + change, 1, player.maxHp);
  saveSettings();
}
