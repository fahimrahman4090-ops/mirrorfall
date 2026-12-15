// Mirrorfall — procedural scene painter. Every scene is generated in code
// from a seed: layered sky, far hills, ground, and a cast of hand-drawn
// canvas props (trees, cottages, balloons, lanterns, crystals...). The twin
// picture is the same scene with a set of mutations applied — removed,
// recoloured, resized, moved, added or variant-swapped props.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const W = 560, H = 560;
const PROP_COLORS = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#9b5de5', '#f15bb5', '#00bbf9', '#fee440', '#e07a5f', '#81b29a'];
const SKY_TYPES = ['cloud', 'bird', 'balloon', 'star', 'kite'];
const GROUND_TYPES = ['flower', 'rock', 'mushroom', 'lantern', 'flag', 'bush', 'signpost'];

export function generateScene(realm, seed, density = 1) {
  const rng = mulberry32(seed);
  const objects = [];
  const placed = [];
  const tryPlace = (obj, minDist) => {
    for (const p of placed) {
      if (Math.hypot(p.x - obj.x, p.y - obj.y) < minDist) return false;
    }
    placed.push(obj); objects.push(obj); return true;
  };
  // Buildings along the horizon
  const buildings = 3 + Math.floor(rng() * 2);
  for (let i = 0; i < buildings; i++) {
    tryPlace({
      type: realm.building, x: 70 + i * (420 / buildings) + rng() * 40,
      y: 330 + rng() * 26, s: 0.9 + rng() * 0.5,
      c: PROP_COLORS[Math.floor(rng() * PROP_COLORS.length)], v: Math.floor(rng() * 3),
    }, 95);
  }
  // Realm props (trees / palms / cacti / pines / lamps / crystals)
  const props = Math.round((7 + Math.floor(rng() * 4)) * density);
  for (let i = 0; i < props; i++) {
    tryPlace({
      type: realm.prop, x: 36 + rng() * (W - 72), y: 350 + rng() * 150,
      s: 0.7 + rng() * 0.8, c: PROP_COLORS[Math.floor(rng() * PROP_COLORS.length)],
      v: Math.floor(rng() * 3),
    }, 62);
  }
  // Sky cast
  const sky = Math.round((6 + Math.floor(rng() * 4)) * density);
  for (let i = 0; i < sky; i++) {
    tryPlace({
      type: SKY_TYPES[Math.floor(rng() * SKY_TYPES.length)],
      x: 40 + rng() * (W - 80), y: 36 + rng() * 190,
      s: 0.7 + rng() * 0.9, c: PROP_COLORS[Math.floor(rng() * PROP_COLORS.length)],
      v: Math.floor(rng() * 3),
    }, 66);
  }
  // Ground details
  const ground = Math.round((9 + Math.floor(rng() * 5)) * density);
  for (let i = 0; i < ground; i++) {
    tryPlace({
      type: GROUND_TYPES[Math.floor(rng() * GROUND_TYPES.length)],
      x: 30 + rng() * (W - 60), y: 400 + rng() * 130,
      s: 0.6 + rng() * 0.8, c: PROP_COLORS[Math.floor(rng() * PROP_COLORS.length)],
      v: Math.floor(rng() * 3),
    }, 48);
  }
  return { realm, seed, objects, hillsSeed: Math.floor(rng() * 1e9) };
}

const DIFF_KINDS = ['remove', 'recolor', 'resize', 'move', 'add', 'variant'];

// Build the twin: returns { twinObjects, differences:[{x,y,r,kind,golden}] }
export function makeTwin(scene, diffCount, seed, goldenRelic = false) {
  const rng = mulberry32(seed * 7919 + 13);
  const twin = scene.objects.map((o) => ({ ...o }));
  const differences = [];
  const used = new Set();
  let guard = 0;
  while (differences.length < diffCount && guard++ < 400) {
    const kind = DIFF_KINDS[Math.floor(rng() * DIFF_KINDS.length)];
    if (kind === 'add') {
      const types = [...SKY_TYPES, ...GROUND_TYPES, scene.realm.prop];
      const inSky = rng() < 0.4;
      const obj = {
        type: types[Math.floor(rng() * types.length)],
        x: 44 + rng() * (W - 88), y: inSky ? 44 + rng() * 180 : 380 + rng() * 140,
        s: 0.7 + rng() * 0.7, c: PROP_COLORS[Math.floor(rng() * PROP_COLORS.length)],
        v: Math.floor(rng() * 3),
      };
      if (differences.some((d) => Math.hypot(d.x - obj.x, d.y - obj.y) < 70)) continue;
      twin.push(obj);
      differences.push({ x: obj.x, y: obj.y, r: 34 * obj.s + 12, kind });
      continue;
    }
    const idx = Math.floor(rng() * twin.length);
    if (used.has(idx)) continue;
    const obj = twin[idx];
    if (differences.some((d) => Math.hypot(d.x - obj.x, d.y - obj.y) < 66)) continue;
    used.add(idx);
    if (kind === 'remove') {
      differences.push({ x: obj.x, y: obj.y, r: 36 * obj.s + 12, kind });
      twin.splice(idx, 1);
    } else if (kind === 'recolor') {
      let c = obj.c;
      while (c === obj.c) c = PROP_COLORS[Math.floor(rng() * PROP_COLORS.length)];
      obj.c = c;
      differences.push({ x: obj.x, y: obj.y, r: 36 * obj.s + 12, kind });
    } else if (kind === 'resize') {
      obj.s = obj.s > 1 ? obj.s * 0.55 : obj.s * 1.7;
      differences.push({ x: obj.x, y: obj.y, r: 40 * Math.max(obj.s, 0.8) + 10, kind });
    } else if (kind === 'move') {
      const dx = (rng() < 0.5 ? -1 : 1) * (46 + rng() * 30);
      differences.push({ x: obj.x + dx / 2, y: obj.y, r: Math.abs(dx) / 2 + 30, kind });
      obj.x = Math.max(30, Math.min(W - 30, obj.x + dx));
    } else { // variant
      obj.v = (obj.v + 1 + Math.floor(rng() * 2)) % 3;
      differences.push({ x: obj.x, y: obj.y, r: 36 * obj.s + 12, kind });
    }
  }
  if (goldenRelic && differences.length) {
    differences[0].golden = true; // one difference carries the realm relic
  }
  return { twinObjects: twin, differences };
}

// ---------- painting ----------
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
}
function tri(ctx, x, y, w, h, fill) {
  ctx.beginPath();
  ctx.moveTo(x, y - h); ctx.lineTo(x - w / 2, y); ctx.lineTo(x + w / 2, y);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}

const PAINTERS = {
  cloud(ctx, o) {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    for (const [dx, dy, r] of [[-26, 4, 18], [0, -6, 24], [26, 4, 18], [0, 8, 20]]) {
      ctx.beginPath(); ctx.arc(o.x + dx * o.s, o.y + dy * o.s, r * o.s, 0, Math.PI * 2); ctx.fill();
    }
    if (o.v === 2) circle(ctx, o.x, o.y + 2 * o.s, 6 * o.s, o.c);
  },
  bird(ctx, o) {
    ctx.strokeStyle = '#264653'; ctx.lineWidth = 3.4 * o.s; ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(o.x + dir * 13 * o.s, o.y + 4 * o.s, 13 * o.s, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    if (o.v === 1) circle(ctx, o.x, o.y + 8 * o.s, 4.5 * o.s, o.c);
  },
  balloon(ctx, o) {
    ctx.beginPath();
    ctx.ellipse(o.x, o.y - 16 * o.s, 20 * o.s, 25 * o.s, 0, 0, Math.PI * 2);
    ctx.fillStyle = o.c; ctx.fill();
    ctx.beginPath();
    ctx.ellipse(o.x - 7 * o.s, o.y - 24 * o.s, 6 * o.s, 10 * o.s, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fill();
    ctx.strokeStyle = '#6d4c41'; ctx.lineWidth = 2 * o.s;
    ctx.beginPath();
    ctx.moveTo(o.x - 8 * o.s, o.y + 6 * o.s); ctx.lineTo(o.x - 6 * o.s, o.y + 20 * o.s);
    ctx.moveTo(o.x + 8 * o.s, o.y + 6 * o.s); ctx.lineTo(o.x + 6 * o.s, o.y + 20 * o.s);
    ctx.stroke();
    ctx.fillStyle = '#8d6e63';
    ctx.fillRect(o.x - 8 * o.s, o.y + 20 * o.s, 16 * o.s, 11 * o.s);
    if (o.v === 2) { ctx.fillStyle = '#fff'; ctx.fillRect(o.x - 20 * o.s, o.y - 20 * o.s, 40 * o.s, 7 * o.s); }
  },
  star(ctx, o) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = (i % 2 ? 8 : 19) * o.s, a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const px = o.x + Math.cos(a) * r, py = o.y + Math.sin(a) * r;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath(); ctx.fillStyle = o.c; ctx.fill();
    circle(ctx, o.x, o.y, 4 * o.s, '#fff8e1');
  },
  kite(ctx, o) {
    ctx.beginPath();
    ctx.moveTo(o.x, o.y - 26 * o.s); ctx.lineTo(o.x + 18 * o.s, o.y);
    ctx.lineTo(o.x, o.y + 30 * o.s); ctx.lineTo(o.x - 18 * o.s, o.y);
    ctx.closePath(); ctx.fillStyle = o.c; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(o.x, o.y - 26 * o.s); ctx.lineTo(o.x, o.y + 30 * o.s);
    ctx.moveTo(o.x - 18 * o.s, o.y); ctx.lineTo(o.x + 18 * o.s, o.y);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2 * o.s; ctx.stroke();
    ctx.strokeStyle = '#546e7a'; ctx.lineWidth = 1.8 * o.s;
    ctx.beginPath(); ctx.moveTo(o.x, o.y + 30 * o.s);
    ctx.quadraticCurveTo(o.x + 14 * o.s, o.y + 48 * o.s, o.x + 4 * o.s, o.y + 64 * o.s); ctx.stroke();
  },
  tree(ctx, o) {
    ctx.fillStyle = '#6d4c41';
    ctx.fillRect(o.x - 5 * o.s, o.y - 34 * o.s, 10 * o.s, 36 * o.s);
    circle(ctx, o.x, o.y - 62 * o.s, 30 * o.s, o.v === 1 ? o.c : '#2e7d32');
    circle(ctx, o.x - 22 * o.s, o.y - 44 * o.s, 20 * o.s, o.v === 1 ? o.c : '#43a047');
    circle(ctx, o.x + 22 * o.y * 0 + 22 * o.s, o.y - 44 * o.s, 20 * o.s, o.v === 1 ? o.c : '#388e3c');
    if (o.v !== 1) for (const [dx, dy] of [[-14, -66], [10, -78], [18, -48], [-4, -52]]) circle(ctx, o.x + dx * o.s, o.y + dy * o.s, 4.6 * o.s, o.c);
  },
  pine(ctx, o) {
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(o.x - 4 * o.s, o.y - 16 * o.s, 8 * o.s, 18 * o.s);
    tri(ctx, o.x, o.y - 14 * o.s, 54 * o.s, 44 * o.s, '#1b5e20');
    tri(ctx, o.x, o.y - 44 * o.s, 42 * o.s, 40 * o.s, '#2e7d32');
    tri(ctx, o.x, o.y - 72 * o.s, 30 * o.s, 36 * o.s, o.v === 2 ? o.c : '#43a047');
    if (o.v === 1) circle(ctx, o.x, o.y - 104 * o.s, 6 * o.s, o.c);
  },
  palm(ctx, o) {
    ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 7 * o.s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(o.x, o.y);
    ctx.quadraticCurveTo(o.x + 8 * o.s, o.y - 40 * o.s, o.x + 20 * o.s, o.y - 68 * o.s); ctx.stroke();
    ctx.strokeStyle = o.v === 1 ? o.c : '#2e9e5b'; ctx.lineWidth = 5 * o.s;
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * (0.05 + i * 0.18);
      ctx.beginPath(); ctx.moveTo(o.x + 20 * o.s, o.y - 68 * o.s);
      ctx.quadraticCurveTo(
        o.x + 20 * o.s + Math.cos(a) * 30 * o.s, o.y - 68 * o.s - Math.sin(a) * 26 * o.s,
        o.x + 20 * o.s + Math.cos(a) * 46 * o.s, o.y - 60 * o.s - Math.sin(a) * 12 * o.s);
      ctx.stroke();
    }
    circle(ctx, o.x + 14 * o.s, o.y - 62 * o.s, 5.5 * o.s, '#6d4c41');
    circle(ctx, o.x + 26 * o.s, o.y - 60 * o.s, 5.5 * o.s, o.c);
  },
  cactus(ctx, o) {
    ctx.fillStyle = o.v === 1 ? o.c : '#2e7d5b';
    rr(ctx, o.x - 10 * o.s, o.y - 74 * o.s, 20 * o.s, 76 * o.s, 10 * o.s); ctx.fill();
    rr(ctx, o.x - 30 * o.s, o.y - 52 * o.s, 12 * o.s, 30 * o.s, 6 * o.s); ctx.fill();
    rr(ctx, o.x - 30 * o.s, o.y - 30 * o.s, 22 * o.s, 11 * o.s, 5 * o.s); ctx.fill();
    rr(ctx, o.x + 18 * o.s, o.y - 62 * o.s, 12 * o.s, 34 * o.s, 6 * o.s); ctx.fill();
    rr(ctx, o.x + 8 * o.s, o.y - 38 * o.s, 22 * o.s, 11 * o.s, 5 * o.s); ctx.fill();
    if (o.v === 2) circle(ctx, o.x, o.y - 80 * o.s, 7 * o.s, o.c);
  },
  lamp(ctx, o) {
    ctx.fillStyle = '#37474f';
    ctx.fillRect(o.x - 3 * o.s, o.y - 78 * o.s, 6 * o.s, 80 * o.s);
    const glow = ctx.createRadialGradient(o.x, o.y - 88 * o.s, 2, o.x, o.y - 88 * o.s, 34 * o.s);
    glow.addColorStop(0, 'rgba(255,236,170,0.85)'); glow.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(o.x, o.y - 88 * o.s, 34 * o.s, 0, Math.PI * 2); ctx.fill();
    circle(ctx, o.x, o.y - 88 * o.s, 11 * o.s, o.v === 1 ? o.c : '#ffe082');
    tri(ctx, o.x, o.y - 96 * o.s, 30 * o.s, 14 * o.s, '#263238');
  },
  crystal(ctx, o) {
    const shard = (dx, h, w, fill) => {
      ctx.beginPath();
      ctx.moveTo(o.x + dx * o.s, o.y - h * o.s);
      ctx.lineTo(o.x + (dx + w) * o.s, o.y);
      ctx.lineTo(o.x + (dx - w) * o.s, o.y);
      ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    };
    shard(0, 84, 17, o.c);
    shard(-20, 52, 12, 'rgba(255,255,255,0.55)');
    shard(20, 62, 13, o.v === 1 ? '#ffffff' : o.c);
    circle(ctx, o.x, o.y - 92 * o.s, 5 * o.s, '#fff');
  },
  cottage(ctx, o) { building(ctx, o, '#fff3e0', '#b5654d'); },
  hut(ctx, o) { building(ctx, o, '#fdf0d5', '#8d6e63'); },
  dome(ctx, o) {
    ctx.fillStyle = '#fff8ec';
    ctx.fillRect(o.x - 38 * o.s, o.y - 46 * o.s, 76 * o.s, 48 * o.s);
    ctx.beginPath(); ctx.arc(o.x, o.y - 46 * o.s, 38 * o.s, Math.PI, 0);
    ctx.fillStyle = o.c; ctx.fill();
    doorWindow(ctx, o);
  },
  cabin(ctx, o) { building(ctx, o, '#a1887f', '#5d4037'); },
  tower(ctx, o) {
    ctx.fillStyle = '#2b2d5c';
    ctx.fillRect(o.x - 30 * o.s, o.y - 150 * o.s, 60 * o.s, 152 * o.s);
    for (let r = 0; r < 5; r++) for (let cIdx = 0; cIdx < 3; cIdx++) {
      const lit = (r * 3 + cIdx + o.v) % 3 !== 0;
      ctx.fillStyle = lit ? (cIdx === o.v ? o.c : '#ffe082') : '#3a3d75';
      ctx.fillRect(o.x + (-22 + cIdx * 17) * o.s, o.y + (-138 + r * 27) * o.s, 11 * o.s, 15 * o.s);
    }
    ctx.fillStyle = o.c;
    ctx.fillRect(o.x - 30 * o.s, o.y - 158 * o.s, 60 * o.s, 7 * o.s);
  },
  shrine(ctx, o) {
    ctx.fillStyle = '#4a3577';
    ctx.fillRect(o.x - 42 * o.s, o.y - 58 * o.s, 84 * o.s, 60 * o.s);
    tri(ctx, o.x, o.y - 56 * o.s, 104 * o.s, 40 * o.s, o.c);
    circle(ctx, o.x, o.y - 104 * o.s, 9 * o.s, '#ffd60a');
    doorWindow(ctx, o);
  },
  flower(ctx, o) {
    ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = 3 * o.s;
    ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(o.x, o.y - 22 * o.s); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      circle(ctx, o.x + Math.cos(a) * 9 * o.s, o.y - 28 * o.s + Math.sin(a) * 9 * o.s, 7 * o.s, o.c);
    }
    circle(ctx, o.x, o.y - 28 * o.s, 5.5 * o.s, o.v === 1 ? '#ffffff' : '#ffd166');
  },
  rock(ctx, o) {
    ctx.beginPath();
    ctx.moveTo(o.x - 24 * o.s, o.y);
    ctx.lineTo(o.x - 14 * o.s, o.y - 20 * o.s);
    ctx.lineTo(o.x + 4 * o.s, o.y - 28 * o.s);
    ctx.lineTo(o.x + 22 * o.s, o.y - 14 * o.s);
    ctx.lineTo(o.x + 26 * o.s, o.y);
    ctx.closePath(); ctx.fillStyle = o.v === 1 ? o.c : '#90a4ae'; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(o.x - 14 * o.s, o.y - 20 * o.s);
    ctx.lineTo(o.x + 4 * o.s, o.y - 28 * o.s);
    ctx.lineTo(o.x + 2 * o.s, o.y);
    ctx.lineTo(o.x - 10 * o.s, o.y);
    ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fill();
  },
  mushroom(ctx, o) {
    ctx.fillStyle = '#fff3e0';
    rr(ctx, o.x - 7 * o.s, o.y - 24 * o.s, 14 * o.s, 26 * o.s, 6 * o.s); ctx.fill();
    ctx.beginPath(); ctx.arc(o.x, o.y - 22 * o.s, 24 * o.s, Math.PI, 0);
    ctx.fillStyle = o.c; ctx.fill();
    for (const [dx, dy, r] of [[-12, -34, 4], [2, -42, 5], [13, -32, 3.6]]) {
      circle(ctx, o.x + dx * o.s, o.y + dy * o.s, r * o.s, '#ffffff');
    }
  },
  lantern(ctx, o) {
    ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 3 * o.s;
    ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(o.x, o.y - 44 * o.s); ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(o.x, o.y - 58 * o.s, 15 * o.s, 19 * o.s, 0, 0, Math.PI * 2);
    ctx.fillStyle = o.c; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.6 * o.s;
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.ellipse(o.x + dx * o.s, o.y - 58 * o.s, 6 * o.s, 19 * o.s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    circle(ctx, o.x, o.y - 58 * o.s, 5 * o.s, '#fff8e1');
  },
  flag(ctx, o) {
    ctx.strokeStyle = '#6d4c41'; ctx.lineWidth = 3.4 * o.s;
    ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(o.x, o.y - 66 * o.s); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(o.x, o.y - 66 * o.s);
    ctx.quadraticCurveTo(o.x + 20 * o.s, o.y - 60 * o.s, o.x + 38 * o.s, o.y - 64 * o.s);
    ctx.quadraticCurveTo(o.x + 20 * o.s, o.y - 52 * o.s, o.x, o.y - 46 * o.s);
    ctx.closePath(); ctx.fillStyle = o.c; ctx.fill();
    if (o.v === 1) circle(ctx, o.x + 14 * o.s, o.y - 56 * o.s, 5 * o.s, '#fff');
  },
  bush(ctx, o) {
    circle(ctx, o.x - 18 * o.s, o.y - 12 * o.s, 17 * o.s, o.v === 1 ? o.c : '#388e3c');
    circle(ctx, o.x + 16 * o.s, o.y - 12 * o.s, 18 * o.s, o.v === 1 ? o.c : '#43a047');
    circle(ctx, o.x, o.y - 24 * o.s, 20 * o.s, o.v === 1 ? o.c : '#2e7d32');
    for (const [dx, dy] of [[-12, -26], [8, -34], [16, -14]]) circle(ctx, o.x + dx * o.s, o.y + dy * o.s, 4 * o.s, o.c);
  },
  signpost(ctx, o) {
    ctx.fillStyle = '#6d4c41';
    ctx.fillRect(o.x - 3.4 * o.s, o.y - 58 * o.s, 7 * o.s, 60 * o.s);
    ctx.fillStyle = o.c;
    rr(ctx, o.x - 4 * o.s, o.y - 66 * o.s, 44 * o.s, 15 * o.s, 4 * o.s); ctx.fill();
    rr(ctx, o.x - 40 * o.s, o.y - 48 * o.s, 40 * o.s, 14 * o.s, 4 * o.s); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(o.x + 4 * o.s, o.y - 61 * o.s, 26 * o.s, 4.6 * o.s);
    ctx.fillRect(o.x - 32 * o.s, o.y - 43 * o.s, 22 * o.s, 4.4 * o.s);
  },
};

function building(ctx, o, wall, roof) {
  ctx.fillStyle = wall;
  ctx.fillRect(o.x - 40 * o.s, o.y - 62 * o.s, 80 * o.s, 64 * o.s);
  tri(ctx, o.x, o.y - 60 * o.s, 98 * o.s, 42 * o.s, o.v === 1 ? o.c : roof);
  doorWindow(ctx, o);
}
function doorWindow(ctx, o) {
  ctx.fillStyle = '#6d4c41';
  rr(ctx, o.x - 11 * o.s, o.y - 38 * o.s, 22 * o.s, 40 * o.s, 8 * o.s); ctx.fill();
  circle(ctx, o.x + 6 * o.s, o.y - 18 * o.s, 2.6 * o.s, '#ffd166');
  for (const dx of [-27, 17]) {
    ctx.fillStyle = o.v === 2 ? o.c : '#b3e5fc';
    ctx.fillRect(o.x + dx * o.s, o.y - 48 * o.s, 17 * o.s, 17 * o.s);
    ctx.strokeStyle = '#6d4c41'; ctx.lineWidth = 2 * o.s;
    ctx.strokeRect(o.x + dx * o.s, o.y - 48 * o.s, 17 * o.s, 17 * o.s);
    ctx.beginPath();
    ctx.moveTo(o.x + (dx + 8.5) * o.s, o.y - 48 * o.s);
    ctx.lineTo(o.x + (dx + 8.5) * o.s, o.y - 31 * o.s);
    ctx.stroke();
  }
}

export function paintScene(ctx, scene, objects) {
  const { realm } = scene;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, realm.sky[0]); sky.addColorStop(1, realm.sky[1]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

  // Celestial body (same in both pictures)
  const rng = mulberry32(scene.hillsSeed);
  if (realm.celestial === 'sun') {
    const g = ctx.createRadialGradient(472, 84, 6, 472, 84, 90);
    g.addColorStop(0, 'rgba(255,240,170,0.95)'); g.addColorStop(1, 'rgba(255,240,170,0)');
    ctx.fillStyle = g; ctx.fillRect(360, 0, 200, 200);
    circle(ctx, 472, 84, 34, '#ffd93d');
    circle(ctx, 472, 84, 27, '#ffe66d');
  } else if (realm.celestial === 'moon') {
    circle(ctx, 472, 84, 30, '#f4f6fb');
    circle(ctx, 458, 74, 26, realm.sky[0]);
    for (let i = 0; i < 42; i++) circle(ctx, rng() * W, rng() * 240, 1.4 + rng() * 1.6, 'rgba(255,255,255,0.8)');
  } else {
    circle(ctx, 466, 92, 36, '#c77dff');
    ctx.strokeStyle = 'rgba(255,214,10,0.85)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(466, 92, 62, 17, -0.35, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 56; i++) circle(ctx, rng() * W, rng() * 280, 1.3 + rng() * 1.8, 'rgba(255,255,255,0.85)');
  }

  // Far hills
  ctx.fillStyle = realm.far;
  ctx.beginPath(); ctx.moveTo(0, 360);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, 322 + Math.sin(x / 74 + scene.hillsSeed % 7) * 30 + rng() * 8);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

  // Ground with a winding path
  const ground = ctx.createLinearGradient(0, 380, 0, H);
  ground.addColorStop(0, realm.ground); ground.addColorStop(1, realm.ground2);
  ctx.fillStyle = ground;
  ctx.beginPath(); ctx.moveTo(0, 398);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, 392 + Math.sin(x / 90 + 2) * 10);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 26; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(250, H);
  ctx.bezierCurveTo(300, 480, 220, 450, 280, 398); ctx.stroke();

  // Props back-to-front
  const sorted = [...objects].sort((a, b) => a.y - b.y);
  for (const obj of sorted) {
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.beginPath();
    ctx.ellipse(obj.x, obj.y + 3, 26 * obj.s, 6 * obj.s, 0, 0, Math.PI * 2);
    ctx.fill();
    (PAINTERS[obj.type] || PAINTERS.flower)(ctx, obj);
  }
}
