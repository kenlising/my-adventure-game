// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  SHARED: SOUND - sound effects
//    playSound("ice")  plays one of the sound files in the sounds folder
//    beep("pickup")    plays a little sound made by code (no file needed!)
//    M = mute / unmute (the volumes are in the Settings menu: core/settings.js)
//  (The music is in shared/music.js.)
// =====================================================================

let muted = false;

// The sound files in the "sounds" folder, by nickname.
const SOUND_FILES = {
  fire: "sounds/firey-woosh.mp3",   // fire breath (loops while you breathe fire)
  ice:  "sounds/ice-magic.mp3",     // a shrimp gets frozen
  eat:  "sounds/nomnomnomnom.mp3",  // eating a chili or chili shrimp
  dive: "sounds/whoosh-wind.mp3",   // belly dive
};

// There are two ways we can play sound files:
//  1. Web Audio "buffers": the sound is loaded into memory. Fast, can
//     overlap, and works well on phones. Needs the game to be on a
//     website (http://...), not opened straight from a folder.
//  2. <audio> elements: the fallback when (1) isn't possible.
const sounds = {};        // way 2: <audio> elements
const soundBuffers = {};  // way 1: loaded sound data
if (typeof Audio !== "undefined") {
  for (const name in SOUND_FILES) {
    const audio = new Audio(SOUND_FILES[name]);
    audio.preload = "auto";
    sounds[name] = audio;
  }
}

let audioContext = null;  // the Web Audio "sound engine"

// Browsers (especially phones) only allow sound after you tap or press a
// key. input/keyboard.js and input/touch.js call this on the first press to switch sound on.
let audioUnlocked = false;
function unlockAudio() {
  if (audioUnlocked) return;
  audioUnlocked = true;
  const AudioCtx = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
  if (!AudioCtx) return;
  if (!audioContext) audioContext = new AudioCtx();
  if (audioContext.state === "suspended") audioContext.resume();
  // Load each sound file into memory. (If the game was opened straight
  // from a folder, the browser says no, and we use <audio> instead.)
  for (const name in SOUND_FILES) {
    fetch(SOUND_FILES[name])
      .then(response => response.arrayBuffer())
      .then(data => audioContext.decodeAudioData(data))
      .then(buffer => { soundBuffers[name] = buffer; })
      .catch(() => {});
  }
}

// Play loaded sound data. Returns the playing sound (so it can be stopped).
function playBuffer(name, volume, loop) {
  const source = audioContext.createBufferSource();
  source.buffer = soundBuffers[name];
  source.loop = loop;
  const gain = audioContext.createGain();
  gain.gain.value = volume;
  source.connect(gain);
  gain.connect(audioContext.destination);
  source.start();
  return source;
}

// Play a sound file. Each play is a new copy, so the same sound can
// overlap itself (like two ice cubes hitting at once).
function playSound(name, volume = 0.6) {
  if (muted) return;
  volume *= soundVolume(); // core/settings.js
  if (volume <= 0) return;
  if (soundBuffers[name]) {
    playBuffer(name, volume, false);
  } else if (sounds[name]) {
    const copy = sounds[name].cloneNode();
    copy.volume = volume;
    copy.play().catch(() => {}); // the browser may refuse before the first key press; that's okay
  }
}

// The fire sound is long, so instead of playing it over and over we
// switch it on while breathing fire and off when we stop.
let fireSoundOn = false;
let fireSource = null;
function setFireSound(on) {
  if (on && !muted && !fireSoundOn && soundVolume() > 0) {
    if (soundBuffers.fire) {
      fireSource = playBuffer("fire", 0.45 * soundVolume(), true);
    } else if (sounds.fire) {
      sounds.fire.currentTime = 0;
      sounds.fire.loop = true;
      sounds.fire.volume = 0.45 * soundVolume();
      sounds.fire.play().catch(() => {});
    }
    fireSoundOn = true;
  } else if (!on && fireSoundOn) {
    if (fireSource) {
      fireSource.stop();
      fireSource = null;
    } else if (sounds.fire) {
      sounds.fire.pause();
    }
    fireSoundOn = false;
  }
}

function toggleMute() {
  muted = !muted;
  if (muted) setFireSound(false);
  message = muted ? "Sound off (M to turn it back on)" : "Sound on";
}


// ---------------------------------------------------------------------
// BEEPS: tiny sounds made from code with the Web Audio API.
// Each recipe is a list of notes:
//   [start pitch, end pitch, length in seconds, wave shape, delay before it starts]
// Pitch is in Hz: higher number = higher note. The wave shape changes the
// "flavor": "sine" is soft, "square" is retro-gamey, "sawtooth" is buzzy.
// ---------------------------------------------------------------------
const BEEPS = {
  pickup:   [[600, 900, 0.08, "triangle", 0], [900, 1200, 0.08, "triangle", 0.07]],
  key:      [[523, 523, 0.08, "square", 0], [659, 659, 0.08, "square", 0.08], [784, 784, 0.15, "square", 0.16]],
  door:     [[140, 90, 0.2, "square", 0]],
  chest:    [[523, 523, 0.1, "triangle", 0], [659, 659, 0.1, "triangle", 0.1],
             [784, 784, 0.1, "triangle", 0.2], [1047, 1047, 0.3, "triangle", 0.3]],
  stairs:   [[800, 200, 0.5, "sine", 0]],
  hurt:     [[300, 120, 0.2, "square", 0]],
  buttered: [[1200, 1600, 0.1, "sine", 0], [1600, 2000, 0.1, "sine", 0.08]],
  defeat:   [[400, 80, 0.15, "square", 0]],
  throw:    [[500, 300, 0.06, "triangle", 0]],
  charge:   [[200, 600, 0.35, "sawtooth", 0]],
  bonk:     [[120, 60, 0.15, "square", 0]],
  tick:     [[1100, 1100, 0.04, "square", 0]],                  // something's about to run out
  select:   [[700, 700, 0.06, "square", 0]],
  upgrade:  [[440, 880, 0.25, "triangle", 0]],
  gameover: [[392, 392, 0.25, "triangle", 0], [330, 330, 0.25, "triangle", 0.25], [262, 200, 0.6, "triangle", 0.5]],
  snap:     [[1800, 400, 0.08, "square", 0]],                 // pistol shrimp fires
  clink:    [[2000, 1600, 0.06, "triangle", 0], [2400, 2000, 0.05, "triangle", 0.05]], // ice bounces off a shell
  // Boss sounds
  roar:     [[90, 60, 0.6, "sawtooth", 0], [120, 70, 0.5, "square", 0.05]],
  bubble:   [[300, 900, 0.12, "sine", 0], [400, 1000, 0.1, "sine", 0.08]],
  summon:   [[200, 400, 0.15, "triangle", 0], [300, 600, 0.15, "triangle", 0.12]],
  bossDown: [[523, 523, 0.12, "square", 0], [659, 659, 0.12, "square", 0.12], [784, 784, 0.12, "square", 0.24],
             [1047, 1047, 0.5, "square", 0.36]],
};

function beep(name) {
  if (muted || !BEEPS[name] || !audioContext || soundVolume() === 0) return; // no sound until the first key press / tap
  const now = audioContext.currentTime;
  for (const [from, to, length, wave, delay] of BEEPS[name]) {
    const osc = audioContext.createOscillator();  // makes the tone
    const volume = audioContext.createGain();     // controls how loud it is
    osc.type = wave;
    osc.frequency.setValueAtTime(from, now + delay);
    osc.frequency.linearRampToValueAtTime(to, now + delay + length);
    volume.gain.setValueAtTime(0.08 * soundVolume(), now + delay); // core/settings.js
    volume.gain.linearRampToValueAtTime(0, now + delay + length); // fade out
    osc.connect(volume);
    volume.connect(audioContext.destination);     // send it to the speakers
    osc.start(now + delay);
    osc.stop(now + delay + length);
  }
}
