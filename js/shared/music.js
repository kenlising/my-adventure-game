// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  MUSIC: little tunes made by code (Web Audio, like the beeps in
//  shared/sound.js), so there are no music files at all.
//    calm  - a gentle, bubbly tune while you explore (and on the title)
//    boss  - faster and more tense while a boss is around
//    a short fanfare when you win
//  The music volume is in the Settings menu (core/settings.js); M (mute)
//  stops it too. Pausing makes it quieter.
//
//  How a tune is written: a list of notes, one per "step" (an eighth
//  note). A number is how many semitones (piano keys) above the note A
//  (220 Hz) it is: 12 is the A an octave higher, -12 an octave lower.
//  null = a rest (silence). The bass plays one note every "bassEvery" steps.
// =====================================================================

const MUSIC_TRACKS = {
  calm: {
    bpm: 92, lead: "triangle", bass: "sine", leadVolume: 0.05, bassVolume: 0.07, bassEvery: 4,
    melody: [12, null, 15, null, 17, 15, 12, null,   10, null, 12, null, 7, null, null, null,
             12, null, 15, null, 19, 17, 15, null,   17, null, 15, 12, 10, null, null, null,
             19, null, 17, null, 15, null, 12, null,  10, 12, 15, null, 12, null, null, null,
             7, null, 10, null, 12, 15, 17, null,     15, null, 12, 10, 12, null, null, null],
    bassline: [-12, -16, -9, -14, -12, -16, -9, -14,  -16, -9, -14, -12, -16, -9, -14, -12],
  },
  boss: {
    bpm: 140, lead: "square", bass: "sawtooth", leadVolume: 0.025, bassVolume: 0.04, bassEvery: 2,
    melody: [0, null, 3, 0, 7, null, 6, null,   0, null, 3, 0, 8, 7, null, null,
             12, null, 10, 8, 7, null, 3, null,  5, null, 6, 7, null, null, null, null],
    bassline: [-12, -12, -12, -12, -16, -16, -14, -14,  -12, -12, -12, -12, -11, -11, -10, -10],
  },
};
const VICTORY_TUNE = [[12, 0], [16, 0.15], [19, 0.3], [24, 0.45], [19, 0.7], [24, 0.85]]; // [note, start time in seconds]

const music = {
  track: null,     // which tune is playing ("calm", "boss" or null)
  step: 0,         // which step comes next
  nextTime: 0,     // when it should play (audio clock seconds)
  gain: null,      // the music's own volume knob (Web Audio)
};

// A note number -> its pitch in Hz.
function noteFrequency(note) {
  return 220 * Math.pow(2, note / 12);
}

// Play one note at an exact time (audio clock), fading out over its length.
function playNote(note, time, length, wave, volume) {
  const osc = audioContext.createOscillator();
  const level = audioContext.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(noteFrequency(note), time);
  level.gain.setValueAtTime(0.0001, time);
  level.gain.linearRampToValueAtTime(volume, time + 0.015); // a soft start (no clicks)
  level.gain.exponentialRampToValueAtTime(0.0001, time + length);
  osc.connect(level);
  level.connect(music.gain);
  osc.start(time);
  osc.stop(time + length + 0.02);
}

// Which tune should be playing right now?
function wantedTrack() {
  if (muted || settings.music === 0) return null;
  if (gameState === "gameover") return null;
  if (bossAlive() && (gameState === "playing" || gameState === "paused")) return "boss"; // boss/boss.js
  return "calm";
}

// Called every frame (core/update.js). It plans the notes a little ahead
// of time, so they play exactly on the beat even if a frame is late.
function updateMusic() {
  if (!audioContext) return; // no sound until the first key press / tap (shared/sound.js)
  if (!music.gain) {
    music.gain = audioContext.createGain();
    music.gain.connect(audioContext.destination);
  }
  const loudness = musicVolume() * (gameState === "paused" ? 0.45 : 1); // core/settings.js
  music.gain.gain.setTargetAtTime(loudness, audioContext.currentTime, 0.1);

  const wanted = wantedTrack();
  if (wanted !== music.track) { // a new tune: start it from the top
    music.track = wanted;
    music.step = 0;
    music.nextTime = audioContext.currentTime + 0.1;
  }
  if (!music.track) return;
  const tune = MUSIC_TRACKS[music.track];
  const stepLength = 60 / tune.bpm / 2; // eighth notes
  if (music.nextTime < audioContext.currentTime - 1) music.nextTime = audioContext.currentTime + 0.05; // (the tab was asleep)
  while (music.nextTime < audioContext.currentTime + 0.3) {
    const step = music.step % tune.melody.length;
    const note = tune.melody[step];
    if (note !== null) playNote(note, music.nextTime, stepLength * 1.8, tune.lead, tune.leadVolume);
    if (step % tune.bassEvery === 0) {
      const bass = tune.bassline[(step / tune.bassEvery) % tune.bassline.length];
      playNote(bass, music.nextTime, stepLength * tune.bassEvery * 0.95, tune.bass, tune.bassVolume);
    }
    music.step += 1;
    music.nextTime += stepLength;
  }
}

// A short happy fanfare (you beat the final boss!).
function playVictoryTune() {
  if (!audioContext || muted || settings.music === 0 || !music.gain) return;
  const now = audioContext.currentTime + 0.05;
  for (const [note, start] of VICTORY_TUNE) playNote(note, now + start, 0.4, "triangle", 0.08);
}
