// Mirrorfall — 18 collectible relics. One golden relic difference hides in
// every realm's guardian scene and in scattered campaign scenes; finding it
// adds the relic to the collection album. Relics grant permanent bonuses.

export const RELICS = [
  { id: 'seed',    name: 'Seed of Echoes',          icon: '🌱', bonus: '+1 hint every scene',        realm: 0 },
  { id: 'acorn',   name: 'Twin Acorn',              icon: '🌰', bonus: '+10 seconds every scene',    realm: 0 },
  { id: 'feather', name: 'Mirrorjay Feather',       icon: '🪶', bonus: 'Combo lasts 2s longer',      realm: 0 },
  { id: 'pearl',   name: 'Pearl of Two Tides',      icon: '🦪', bonus: 'Mistakes cost half time',    realm: 1 },
  { id: 'shell',   name: 'Conch of Returning',      icon: '🐚', bonus: '+1 life every scene',        realm: 1 },
  { id: 'anchor',  name: 'Pocket Anchor',           icon: '⚓', bonus: 'Freeze lasts 5s longer',     realm: 1 },
  { id: 'heart',   name: 'Heart of the Mirage',     icon: '🔶', bonus: 'Hints recharge faster',      realm: 2 },
  { id: 'lens',    name: 'Dune Lens',               icon: '🔍', bonus: 'Magnifier radius +40%',      realm: 2 },
  { id: 'coin',    name: 'Caravan Coin',            icon: '🪙', bonus: '+25% coins from scenes',     realm: 2 },
  { id: 'compass', name: 'Compass of Still Snow',   icon: '🧭', bonus: 'First mistake is free',      realm: 3 },
  { id: 'bell',    name: 'Frostbell',               icon: '🔔', bonus: '+15 seconds on guardians',   realm: 3 },
  { id: 'skate',   name: 'Silver Skate',            icon: '⛸️', bonus: 'Streak score +50%',          realm: 3 },
  { id: 'filament',name: 'Filament of Second Light',icon: '💡', bonus: 'Neon scenes: +1 hint',       realm: 4 },
  { id: 'ticket',  name: 'Midnight Tram Ticket',    icon: '🎟️', bonus: 'Skip a scene once per realm',realm: 4 },
  { id: 'key',     name: 'Harbor Key',              icon: '🗝️', bonus: 'Workshop prices -20%',       realm: 4 },
  { id: 'starlens',name: 'Lens of the Twin Star',   icon: '🔭', bonus: 'Endless mode unlocked early',realm: 5 },
  { id: 'orb',     name: 'Orb of Both Skies',       icon: '🔮', bonus: '+2 hints on guardians',      realm: 5 },
  { id: 'crown',   name: 'Crown of the Twin World', icon: '👑', bonus: 'All score +25%',             realm: 5 },
];

// Which relic (if any) hides in a campaign scene: guardians always carry
// their realm relic; two earlier scenes per realm carry the others.
export function relicForScene(sceneIndex) {
  const realm = Math.floor(sceneIndex / 6);
  const slot = sceneIndex % 6;
  const inRealm = RELICS.filter((r) => r.realm === realm);
  if (slot === 5) return inRealm[0];
  if (slot === 2) return inRealm[1];
  if (slot === 4) return inRealm[2];
  return null;
}
