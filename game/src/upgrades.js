// Mirrorfall — tools, the pick-1-of-3 draft between scenes, and the
// permanent workshop where coins buy lasting upgrades.

export const TOOLS = [
  { id: 'hint',    name: 'Hint Lens',    icon: '💡', desc: 'Pulses a ring around one unfound difference' },
  { id: 'freeze',  name: 'Time Freeze',  icon: '⏸️', desc: 'Stops the clock for 10 seconds' },
  { id: 'magnify', name: 'Magnifier',    icon: '🔍', desc: 'Reveals how many differences hide near your click' },
  { id: 'shield',  name: 'Mistake Shield', icon: '🛡️', desc: 'Your next wrong click costs nothing' },
  { id: 'time',    name: 'Hourglass',    icon: '⏳', desc: 'Adds 20 seconds to the clock' },
  { id: 'life',    name: 'Second Heart', icon: '❤️', desc: 'Restores one life' },
];

// The draft: after clearing a scene, choose 1 of 3 tools to carry onward.
export function draftChoices(rng) {
  const pool = [...TOOLS];
  const picks = [];
  while (picks.length < 3) {
    picks.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  }
  return picks;
}

// Permanent workshop upgrades, bought with coins between scenes.
export const WORKSHOP = [
  { id: 'keen-eye',    name: 'Keen Eye',       icon: '👁️', max: 3, cost: [60, 140, 300], desc: 'Difference markers are larger and easier to tap' },
  { id: 'deep-pockets',name: 'Deep Pockets',   icon: '🎒', max: 3, cost: [50, 120, 260], desc: 'Carry +1 drafted tool per level' },
  { id: 'slow-sand',   name: 'Slow Sand',      icon: '⌛', max: 3, cost: [70, 160, 340], desc: 'Every scene timer +10 seconds per level' },
  { id: 'steady-hand', name: 'Steady Hand',    icon: '✋', max: 2, cost: [90, 220],      desc: '+1 life per level, every scene' },
  { id: 'gilded-frame',name: 'Gilded Frame',   icon: '🖼️', max: 3, cost: [80, 180, 380], desc: '+20% score per level' },
  { id: 'relic-magnet',name: 'Relic Magnet',   icon: '🧲', max: 1, cost: [250],          desc: 'Golden relic differences shimmer faintly' },
];
