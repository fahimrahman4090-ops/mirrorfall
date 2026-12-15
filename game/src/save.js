// Mirrorfall — campaign save in localStorage: unlocked scenes, stars,
// coins, relics, workshop levels, carried tools, difficulty, endless best.

const KEY = 'mirrorfall-save-v1';

export function freshSave() {
  return {
    unlocked: 1,          // scenes unlocked (branching road progress)
    stars: {},            // sceneIndex -> 1..3
    coins: 40,
    relics: [],           // relic ids collected
    workshop: {},         // workshop id -> level
    tools: { hint: 2, freeze: 0, magnify: 0, shield: 0, time: 0, life: 0 },
    difficulty: 'normal', // casual | normal | expert
    endlessBest: 0,
    victories: 0,
    muted: false,
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return freshSave();
    return { ...freshSave(), ...JSON.parse(raw) };
  } catch {
    return freshSave();
  }
}

export function storeSave(save) {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode */ }
}

export const DIFFICULTIES = {
  casual: { name: 'Casual', icon: '🌸', timeMul: 1.6, lives: 6, diffDelta: -2, scoreMul: 0.8,
            desc: 'More time, fewer differences, six lives' },
  normal: { name: 'Normal', icon: '⚖️', timeMul: 1.0, lives: 4, diffDelta: 0, scoreMul: 1.0,
            desc: 'The intended Twin World journey' },
  expert: { name: 'Expert', icon: '🔥', timeMul: 0.72, lives: 3, diffDelta: 3, scoreMul: 1.6,
            desc: 'Tight clock, extra differences, three lives' },
};
