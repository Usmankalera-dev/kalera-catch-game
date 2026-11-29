/* Kalera Catch — pure game rules.
 * Plain module, no Phaser import: this file runs under node --test as well
 * as in the browser. (phaser-core workflow step 2: keep rules out of scenes.)
 */
(function (root) {
  'use strict';

  var POINTS = { star: 10, gem: 25, bomb: 0 };
  var GEM_CHANCE = 0.14;

  function createRun() {
    return { score: 0, lives: 3, level: 1, caught: 0, best: 0 };
  }

  // Fall speed (px/s) of items at a given level.
  function fallSpeed(level) {
    return Math.min(560, 200 + (level - 1) * 45);
  }

  // Base ms between spawns at a given level.
  function spawnDelay(level) {
    return Math.max(300, 850 - (level - 1) * 80);
  }

  // Chance a spawned item is a bomb.
  function bombChance(level) {
    return Math.min(0.34, 0.12 + (level - 1) * 0.04);
  }

  // Level rises every 10 catches.
  function levelFor(caught) {
    return 1 + Math.floor(caught / 10);
  }

  function pointsFor(kind) {
    return POINTS[kind] || 0;
  }

  // Pick an item kind from a 0..1 random value.
  function pickKind(rand) {
    if (rand < bombChance(1)) { return 'bomb'; }
    if (rand < bombChance(1) + GEM_CHANCE) { return 'gem'; }
    return 'star';
  }

  // Full pick used by the game (level-aware bomb chance).
  function pickKindForLevel(rand, level) {
    if (rand < bombChance(level)) { return 'bomb'; }
    if (rand < bombChance(level) + GEM_CHANCE) { return 'gem'; }
    return 'star';
  }

  root.KaleraRules = {
    createRun: createRun,
    fallSpeed: fallSpeed,
    spawnDelay: spawnDelay,
    bombChance: bombChance,
    levelFor: levelFor,
    pointsFor: pointsFor,
    pickKind: pickKind,
    pickKindForLevel: pickKindForLevel
  };
})(typeof window !== 'undefined' ? window : globalThis);
