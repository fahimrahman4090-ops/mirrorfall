// Mirrorfall — guardian (boss) scenes and endless mode. Guardians are
// phased: when half the differences are found, the guardian "shifts the
// mirror" — the clock tightens and a fresh pair of differences appears.

import { REALMS } from './realms.js';

export function guardianSetup(realmIndex, difficulty) {
  const realm = REALMS[realmIndex];
  return {
    name: realm.guardian,
    title: realm.guardianTitle,
    differences: 12 + realmIndex * 2 + difficulty.diffDelta, // 12..22+
    phaseTwoAt: 0.5,          // fraction found that triggers the shift
    phaseTwoExtra: 2,         // fresh differences added in phase two
    time: Math.round((150 + realmIndex * 18) * difficulty.timeMul),
    intro: `${realm.guardian}, ${realm.guardianTitle}, guards the ${realm.relic}. ` +
           `Find every difference before the mirror closes — and beware the shift at half-way.`,
  };
}

export function sceneSetup(sceneIndex, difficulty) {
  const realmIndex = Math.floor(sceneIndex / 6);
  const slot = sceneIndex % 6;
  if (slot === 5) return { boss: true, ...guardianSetup(realmIndex, difficulty) };
  return {
    boss: false,
    differences: Math.max(4, 5 + slot + realmIndex + difficulty.diffDelta),
    time: Math.round((95 + slot * 12 + realmIndex * 8) * difficulty.timeMul),
  };
}

// Endless mode: procedurally varied scenes, escalating forever. Unlocked
// after the first guardian falls (or early with the Twin Star relic).
export function endlessSetup(round, difficulty) {
  return {
    boss: round % 5 === 4,
    realmIndex: round % REALMS.length,
    differences: Math.min(24, 6 + Math.floor(round * 0.9) + difficulty.diffDelta),
    time: Math.max(45, Math.round((110 - round * 2) * difficulty.timeMul)),
    seed: 900000 + round * 137,
  };
}
