// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  SETTINGS MENU: from the pause menu, or the title screen (O, or the
//  SETTINGS button). (The settings themselves: core/settings.js.)
//    UP / DOWN       choose a setting
//    LEFT / RIGHT    turn it down / up (or switch it off / on)
//    ENTER / SPACE   switch it, or go back on "Back"
//    ESC             go back
//  On phones: tap a setting (tap the left half of a volume bar to turn
//  it down, the right half to turn it up).
// =====================================================================

const onOff = on => (on ? "ON" : "OFF");

// Each row: its name, what it shows, a short note, and what LEFT / RIGHT do.
const SETTING_ROWS = [
  { name: "Sound effects", value: () => volumeBar(settings.sound), change: step => changeVolume("sound", step) },
  { name: "Music", value: () => volumeBar(settings.music), change: step => changeVolume("music", step) },
  { name: "Screen shake & flashes", value: () => onOff(settings.shake), change: () => toggleSetting("shake"),
    note: "Off if big moments make you dizzy" },
  { name: "Gentle mode", value: () => onOff(settings.gentle), change: () => { setGentle(!settings.gentle); beep("select"); },
    note: "+" + GENTLE_HP + " max health, and slower shrimp" },
  { name: "High contrast", value: () => onOff(settings.contrast), change: () => toggleSetting("contrast"),
    note: "Bright rings around shrimp and items" },
  { name: "Vibration", value: () => onOff(settings.vibrate), change: () => { toggleSetting("vibrate"); rumble("chest"); },
    note: () => (canRumble() ? "A buzz when you're hurt, open a chest, beat a boss" : "Phones and game controllers only") }, // shared/rumble.js
  { name: "Low detail 3D", value: () => onOff(settings.lowDetail), change: () => toggleSetting("lowDetail"),
    note: "Smoother 3D on older phones and laptops" },
  { name: "Sidekick", value: () => sidekickChoiceName(), change: step => changeSidekick(step), // player/sidekick.js
    note: () => (sidekickChoices().length > 1 ? "A freed animal follows you and helps" : "Free an animal from a cage first!") },
  { name: "Back", value: () => "", change: () => closeMenu(), back: true },
];

// A note can depend on things (like your device): a function, or plain text.
function rowNote(row) {
  return typeof row.note === "function" ? row.note() : row.note;
}

// "■■■■■■□□□□"
function volumeBar(level) {
  return level === 0 ? "OFF" : "■".repeat(level) + "□".repeat(10 - level);
}

function changeVolume(key, step) {
  settings[key] = clamp(settings[key] + step, 0, 10); // shared/math.js
  saveSettings();
  beep("select"); // (so you can hear how loud the sound effects are now)
}

function toggleSetting(key) {
  settings[key] = !settings[key];
  saveSettings();
  beep("select");
}

function openSettings() {
  openMenu("settings"); // ui/menus.js
}

MENU_SCREENS.settings = {
  update() {
    if (justPressed("escape") || justPressed("backspace") || justPressed("o")) return closeMenu();
    moveMenuChoice(SETTING_ROWS.length);
    const row = SETTING_ROWS[menuChoice];
    if (row.back) {
      if (justPressed("enter") || justPressed(" ")) closeMenu();
      return;
    }
    if (justPressed("arrowleft") || justPressed("a")) row.change(-1);
    else if (justPressed("arrowright") || justPressed("d")) row.change(1);
    else if ((justPressed("enter") || justPressed(" ")) && !row.name.match(/Sound|Music/)) row.change(1);
  },

  draw() {
    darkenScreen(0.85); // ui/screens.js
    centerText("SETTINGS", 62, 36, "#ffffff", true);
    const rects = settingRowRects();
    rects.forEach((rect, i) => {
      const row = SETTING_ROWS[i];
      const selected = i === menuChoice;
      drawMenuButton(rect, "", selected); // ui/screens.js (an empty button: we write on it ourselves)
      ctx.font = "bold 17px sans-serif";
      ctx.fillStyle = selected ? "#ffd700" : "#ffffff";
      if (row.back) {
        ctx.textAlign = "center";
        ctx.fillText("Back", rect.x + rect.w / 2, rect.y + 26);
        return;
      }
      ctx.textAlign = "left";
      const note = rowNote(row);
      ctx.fillText(row.name, rect.x + 16, rect.y + (note ? 18 : 25));
      if (note) {
        ctx.font = "12px sans-serif";
        ctx.fillStyle = "#aaaaaa";
        ctx.fillText(note, rect.x + 16, rect.y + 34);
      }
      ctx.textAlign = "right";
      ctx.font = "bold 17px sans-serif";
      ctx.fillStyle = row.value() === "OFF" ? "#888888" : "#aee6ff";
      ctx.fillText(row.value(), rect.x + rect.w - 16, rect.y + 26);
    });
    const help = isTouch ? "Tap a setting (volume: tap the left half for quieter, the right half for louder)"
                         : "UP / DOWN: choose  ·  LEFT / RIGHT: change  ·  ESC: back";
    centerText(help, rects[rects.length - 1].y + 66, 15, "#cccccc");
  },

  tap(p) {
    const rects = settingRowRects();
    const i = menuRowAt(p, rects); // ui/menus.js
    if (i < 0) return;
    menuChoice = i;
    const row = SETTING_ROWS[i];
    if (row.back) return closeMenu();
    row.change(p.x < rects[i].x + rects[i].w / 2 ? -1 : 1);
  },
};

function settingRowRects() {
  return menuRowRects(SETTING_ROWS.length, 84, 540, 42, 4);
}
