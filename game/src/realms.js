// Mirrorfall — the six realms of the Twin World, their palettes, scene
// props, guardian bosses and relics. Every realm is a district of five
// scenes plus a guardian (boss) scene: 36 scenes in the campaign.

export const REALMS = [
  {
    id: 'verdant', name: 'Verdant Vale', icon: '🌿',
    sky: ['#8fd8ff', '#dff6ff'], far: '#7fb069', ground: '#4c956c', ground2: '#2c6e49',
    accent: '#ffb703', prop: 'tree', building: 'cottage', celestial: 'sun',
    guardian: 'Old Man Willow', guardianTitle: 'Guardian of the First Mirror',
    relic: 'Seed of Echoes', blurb: 'Meadows where every leaf remembers its twin.',
  },
  {
    id: 'coral', name: 'Coral Coast', icon: '🐚',
    sky: ['#7fe7dc', '#e0fff8'], far: '#48cae4', ground: '#f4e1a6', ground2: '#e9c46a',
    accent: '#ef476f', prop: 'palm', building: 'hut', celestial: 'sun',
    guardian: 'Captain Brinebeard', guardianTitle: 'Guardian of the Tide Mirror',
    relic: 'Pearl of Two Tides', blurb: 'A harbour town reflected in a restless sea.',
  },
  {
    id: 'ember', name: 'Ember Dunes', icon: '🏜️',
    sky: ['#ffd29d', '#fff3e0'], far: '#e07a5f', ground: '#f2cc8f', ground2: '#dd9b5f',
    accent: '#bc4749', prop: 'cactus', building: 'dome', celestial: 'sun',
    guardian: 'The Mirage Queen', guardianTitle: 'Guardian of the Heat Mirror',
    relic: 'Heart of the Mirage', blurb: 'Caravans chase reflections that are not there.',
  },
  {
    id: 'frost', name: 'Frostfall Peaks', icon: '❄️',
    sky: ['#b8d8ff', '#f4faff'], far: '#8fb8dd', ground: '#eef6fb', ground2: '#c9dfee',
    accent: '#4361ee', prop: 'pine', building: 'cabin', celestial: 'moon',
    guardian: 'The Pale Cartographer', guardianTitle: 'Guardian of the Ice Mirror',
    relic: 'Compass of Still Snow', blurb: 'Maps drawn twice, once in snow, once in ice.',
  },
  {
    id: 'neon', name: 'Neon Harbor', icon: '🌃',
    sky: ['#1b1f4b', '#3a2a6d'], far: '#2a2a72', ground: '#232946', ground2: '#161a33',
    accent: '#ff2e88', prop: 'lamp', building: 'tower', celestial: 'moon',
    guardian: 'Madame Voltage', guardianTitle: 'Guardian of the Neon Mirror',
    relic: 'Filament of Second Light', blurb: 'Every sign glows twice in the wet streets.',
  },
  {
    id: 'astral', name: 'Astral Garden', icon: '✨',
    sky: ['#2b1055', '#7597de'], far: '#5a3d99', ground: '#3d2b63', ground2: '#2a1c47',
    accent: '#ffd60a', prop: 'crystal', building: 'shrine', celestial: 'planet',
    guardian: 'The Twin Astronomer', guardianTitle: 'Guardian of the Last Mirror',
    relic: 'Lens of the Twin Star', blurb: 'Where the two worlds finally look at each other.',
  },
];

export const SCENES_PER_REALM = 6; // five scenes + one guardian boss scene
export const TOTAL_SCENES = REALMS.length * SCENES_PER_REALM; // 36

export function realmOfScene(sceneIndex) {
  return REALMS[Math.floor(sceneIndex / SCENES_PER_REALM)];
}
export function isGuardianScene(sceneIndex) {
  return sceneIndex % SCENES_PER_REALM === SCENES_PER_REALM - 1;
}
export function sceneName(sceneIndex) {
  const realm = realmOfScene(sceneIndex);
  const n = (sceneIndex % SCENES_PER_REALM) + 1;
  const names = ['First Glance', 'Twin Paths', 'The Doubling', 'Mirror Market', 'Deep Reflection'];
  return isGuardianScene(sceneIndex)
    ? `${realm.guardian} — ${realm.guardianTitle}`
    : `${realm.name} ${n}: ${names[n - 1]}`;
}
