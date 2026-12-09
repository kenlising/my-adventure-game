// Copyright (c) 2026 kenlising. All rights reserved. See LICENSE.
// =====================================================================
//  SHARED: MATH - small number and list helpers used all over the game.
//    randInt(min, max)    a random whole number from min to max
//    randomItem(list)     a random thing from a list
//    shuffle(list)        mix a list into random order
//    clamp(v, min, max)   keep a number between min and max
//    manhattan(...)       tile distance, counting steps across + down
//    tick(obj, "timer")   count a timer down by 1 (see below)
//    stageCount(...)      how many of something a stage gets
// =====================================================================

function randInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function randomItem(list) {
  return list[Math.floor(Math.random() * list.length)];
}

// The "Fisher-Yates shuffle": swap each item with a random earlier one.
function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// "Manhattan" distance between two tiles: steps across + steps down
// (like walking city blocks, no diagonals).
function manhattan(x1, y1, x2, y2) {
  return Math.abs(x1 - x2) + Math.abs(y1 - y2);
}

// Count a timer down by 1 frame (it never goes below 0).
// Returns true on the one frame it reaches 0, so you can write:
//   if (tick(player, "butterTime")) message = "The butter wore off.";
function tick(obj, key) {
  if (obj[key] <= 0) return false;
  obj[key] -= 1;
  return obj[key] === 0;
}

// How many of something a stage gets: none before firstStage, then one
// more each stage, up to max. Example: stageCount(stage, 3, 4) gives
// 0 on stages 1-2, then 1, 2, 3, 4, 4, 4...
function stageCount(stageNumber, firstStage, max) {
  return clamp(stageNumber - firstStage + 1, 0, max);
}
