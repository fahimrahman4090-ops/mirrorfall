// Mirrorfall — game controller: branching road map, scene play (click either
// picture, markers on found differences, remaining counter, timer, lives,
// combo streaks), pick-1-of-3 tool draft, workshop, relic collection,
// guardian phase shifts, endless mode, save slots in localStorage.

import { REALMS, SCENES_PER_REALM, TOTAL_SCENES, realmOfScene, isGuardianScene, sceneName } from './realms.js';
import { generateScene, makeTwin, paintScene, mulberry32, W, H } from './scenes.js';
import { RELICS, relicForScene } from './relics.js';
import { TOOLS, draftChoices, WORKSHOP } from './upgrades.js';
import { sceneSetup, endlessSetup } from './bosses.js';
import { loadSave, storeSave, freshSave, DIFFICULTIES } from './save.js';
import { sfx, setMuted, isMuted } from './audio.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
let save = shotMode ? freshSave() : loadSave();
if (shotMode) { save.unlocked = 19; save.coins = 420; save.relics = RELICS.slice(0, 7).map((r) => r.id);
  save.stars = { 0: 3, 1: 3, 2: 2, 3: 3, 4: 2, 5: 3, 6: 2, 7: 3, 8: 2, 9: 3, 10: 2, 11: 3, 12: 2 };
  save.tools = { hint: 3, freeze: 1, magnify: 1, shield: 1, time: 1, life: 1 }; }
setMuted(save.muted);

let play = null; // current scene state
let rafId = null;
let lastTick = 0;

// ---------- starfield backdrop ----------
(function starfield() {
  const c = $('stars-bg'), ctx = c.getContext('2d');
  const draw = () => {
    c.width = innerWidth; c.height = innerHeight;
    const rng = mulberry32(4242);
    for (let i = 0; i < 190; i++) {
      ctx.globalAlpha = 0.25 + rng() * 0.75;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(rng() * c.width, rng() * c.height, rng() * 1.7 + 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
  draw(); addEventListener('resize', draw);
})();

// ---------- header / tabs ----------
function refreshHeader() {
  $('pill-coins').textContent = `🪙 ${save.coins}`;
  const stars = Object.values(save.stars).reduce((a, b) => a + b, 0);
  $('pill-stars').textContent = `⭐ ${stars}/${TOTAL_SCENES * 3}`;
  $('pill-relics').textContent = `🔮 ${save.relics.length}/18 relics`;
  $('btn-mute').textContent = save.muted ? '🔇' : '🔊';
  const endlessOpen = save.unlocked > SCENES_PER_REALM || save.relics.includes('starlens');
  $('btn-endless').disabled = !endlessOpen;
  $('btn-endless').title = endlessOpen
    ? `Endless mode — best round ${save.endlessBest}`
    : 'Beat the first guardian to unlock endless mode';
}
function showScreen(name) {
  for (const s of ['map', 'play', 'workshop', 'collection', 'howto']) {
    $(`screen-${s}`).classList.toggle('on', s === name);
  }
  document.querySelectorAll('nav.tabs button[data-tab]').forEach((b) =>
    b.classList.toggle('active', b.dataset.tab === name));
  if (name === 'map') renderMap();
  if (name === 'workshop') renderWorkshop();
  if (name === 'collection') renderCollection();
  refreshHeader();
}
document.querySelectorAll('nav.tabs button[data-tab]').forEach((b) => {
  b.addEventListener('click', () => { sfx.click(); showScreen(b.dataset.tab); });
});
$('btn-mute').addEventListener('click', () => {
  save.muted = !save.muted; setMuted(save.muted); storeSave(save); refreshHeader();
});
$('btn-endless').addEventListener('click', () => { sfx.click(); startEndless(0); });

let toastTimer = null;
function toast(msg, ms = 3200) {
  const t = $('toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), ms);
}

// ---------- branching road map ----------
function renderMap() {
  const diffRow = $('diff-row');
  diffRow.innerHTML = '<span class="pill">Difficulty:</span>';
  for (const [id, d] of Object.entries(DIFFICULTIES)) {
    const b = document.createElement('button');
    b.textContent = `${d.icon} ${d.name}`;
    b.title = d.desc;
    b.classList.toggle('active', save.difficulty === id);
    b.addEventListener('click', () => {
      save.difficulty = id; storeSave(save); sfx.click(); renderMap();
      toast(`${d.icon} ${d.name} — ${d.desc}`);
    });
    diffRow.appendChild(b);
  }
  const list = $('realm-list');
  list.innerHTML = '';
  REALMS.forEach((realm, ri) => {
    const row = document.createElement('div');
    row.className = 'realm-row';
    const relicCount = RELICS.filter((r) => r.realm === ri && save.relics.includes(r.id)).length;
    row.innerHTML = `<div>
        <div class="realm-name">${realm.icon} ${realm.name}</div>
        <div class="realm-blurb">${realm.blurb}<br>Guardian: <b>${realm.guardian}</b> · Relics ${relicCount}/3</div>
      </div>`;
    const road = document.createElement('div');
    road.className = 'road';
    for (let slot = 0; slot < SCENES_PER_REALM; slot++) {
      const idx = ri * SCENES_PER_REALM + slot;
      if (slot > 0) {
        const link = document.createElement('div');
        link.className = 'link';
        link.style.transform = `translateY(${slot % 2 ? -14 : 14}px) rotate(${slot % 2 ? 7 : -7}deg)`;
        road.appendChild(link);
      }
      const node = document.createElement('button');
      const guardian = slot === SCENES_PER_REALM - 1;
      const locked = idx >= save.unlocked;
      const stars = save.stars[idx] || 0;
      node.className = 'node' + (guardian ? ' guardian' : '') + (locked ? ' locked' : '')
        + (stars ? ' done' : '') + (idx === save.unlocked - 1 && !stars ? ' next' : '');
      node.style.transform = `translateY(${slot % 2 ? -14 : 14}px)`;
      node.innerHTML = `${locked ? '🔒' : guardian ? '👑' : idx + 1}
        <span class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>`;
      node.title = locked ? 'Locked — clear the previous scene' : sceneName(idx);
      node.disabled = locked;
      node.addEventListener('click', () => { sfx.click(); startScene(idx); });
      road.appendChild(node);
    }
    row.appendChild(road);
    list.appendChild(row);
  });
}

// ---------- workshop & collection ----------
function renderWorkshop() {
  const grid = $('workshop-grid');
  grid.innerHTML = '';
  for (const up of WORKSHOP) {
    const level = save.workshop[up.id] || 0;
    const maxed = level >= up.max;
    const cost = maxed ? null : Math.round(up.cost[level] * (save.relics.includes('key') ? 0.8 : 1));
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `<div class="icon">${up.icon}</div><h3>${up.name}</h3>
      <p>${up.desc}</p><p style="margin:10px 0">Level ${'●'.repeat(level)}${'○'.repeat(up.max - level)}</p>`;
    const b = document.createElement('button');
    b.className = maxed ? '' : 'gold';
    b.textContent = maxed ? 'MAXED' : `Buy — 🪙 ${cost}`;
    b.disabled = maxed || save.coins < cost;
    b.addEventListener('click', () => {
      save.coins -= cost;
      save.workshop[up.id] = level + 1;
      storeSave(save); sfx.draft(); renderWorkshop(); refreshHeader();
      toast(`${up.icon} ${up.name} level ${level + 1}!`);
    });
    card.appendChild(b);
    grid.appendChild(card);
  }
}
function renderCollection() {
  const grid = $('relic-grid');
  grid.innerHTML = '';
  for (const relic of RELICS) {
    const owned = save.relics.includes(relic.id);
    const card = document.createElement('div');
    card.className = 'card' + (owned ? '' : ' locked');
    card.innerHTML = `<div class="icon">${owned ? relic.icon : '❔'}</div>
      <h3>${owned ? relic.name : 'Undiscovered relic'}</h3>
      <p>${REALMS[relic.realm].icon} ${REALMS[relic.realm].name}</p>
      <p style="margin-top:6px">${owned ? '✨ ' + relic.bonus : 'Hidden as a golden difference…'}</p>`;
    grid.appendChild(card);
  }
}

// ---------- scene play ----------
function workshopLevel(id) { return save.workshop[id] || 0; }

function startScene(sceneIndex) {
  const difficulty = DIFFICULTIES[save.difficulty];
  const setup = sceneSetup(sceneIndex, difficulty);
  const realm = realmOfScene(sceneIndex);
  const relic = relicForScene(sceneIndex);
  beginPlay({
    mode: 'campaign', sceneIndex, realm, setup,
    seed: 1000 + sceneIndex * 131,
    title: `${realm.icon} ${sceneName(sceneIndex)}`,
    sub: setup.boss ? setup.intro
      : `${realm.blurb} Find all ${setup.differences} differences${relic ? ' — one glitters gold…' : ''}`,
    relic: relic && !save.relics.includes(relic.id) ? relic : null,
  });
}
function startEndless(round) {
  const difficulty = DIFFICULTIES[save.difficulty];
  const setup = endlessSetup(round, difficulty);
  const realm = REALMS[setup.realmIndex];
  beginPlay({
    mode: 'endless', sceneIndex: -1, endlessRound: round, realm, setup,
    seed: setup.seed,
    title: `♾️ Endless Round ${round + 1} — ${realm.icon} ${realm.name}`,
    sub: setup.boss ? `Guardian round! ${realm.guardian} stirs the mirror…`
      : `Round ${round + 1} of endless. Best: round ${save.endlessBest}. How deep can you go?`,
    relic: null,
  });
}

function beginPlay(cfg) {
  const difficulty = DIFFICULTIES[save.difficulty];
  const density = cfg.setup.boss ? 1.35 : 1 + Math.floor(cfg.sceneIndex / 6) * 0.07;
  const scene = generateScene(cfg.realm, cfg.seed, density);
  const { twinObjects, differences } = makeTwin(
    scene, cfg.setup.differences, cfg.seed, Boolean(cfg.relic));
  play = {
    ...cfg, scene, twinObjects,
    differences: differences.map((d) => ({ ...d, found: false })),
    timeLeft: cfg.setup.time + workshopLevel('slow-sand') * 10
      + (save.relics.includes('acorn') ? 10 : 0)
      + (cfg.setup.boss && save.relics.includes('bell') ? 15 : 0),
    timeTotal: cfg.setup.time,
    lives: difficulty.lives + workshopLevel('steady-hand')
      + (save.relics.includes('shell') ? 1 : 0),
    score: 0, combo: 0, comboTimer: 0, mistakes: 0,
    frozen: 0, shielded: false, magnifyArmed: false,
    hintPulse: null, wrongMarks: [], paused: false, over: false,
    phaseTwoDone: false, firstMistakeFree: save.relics.includes('compass'),
    startedAt: performance.now(),
  };
  $('tab-play').disabled = false;
  $('scene-title').textContent = cfg.title;
  $('scene-sub').textContent = cfg.sub;
  showScreen('play');
  renderTools();
  drawPanels();
  updateHud();
  if (cfg.setup.boss) sfx.boss();
  cancelAnimationFrame(rafId);
  lastTick = performance.now();
  rafId = requestAnimationFrame(tick);
}

function remaining() { return play.differences.filter((d) => !d.found).length; }
function foundCount() { return play.differences.filter((d) => d.found).length; }

function updateHud() {
  if (!play) return;
  $('hud-remaining').textContent = remaining();
  const t = Math.max(0, Math.ceil(play.timeLeft));
  $('hud-time').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  $('hud-lives').textContent = '❤️'.repeat(Math.max(0, play.lives)) || '💔';
  $('hud-score').textContent = play.score;
  $('hud-combo').textContent = `×${1 + Math.min(4, Math.floor(play.combo / 2))}${play.combo > 1 ? ` (${play.combo} streak)` : ''}`;
  $('hud-found').textContent = `${foundCount()}/${play.differences.length}`;
  const pct = Math.max(0, Math.min(100, (play.timeLeft / play.timeTotal) * 100));
  $('timerfill').style.width = pct + '%';
  $('timerbar').classList.toggle('low', pct < 25);
}

function drawPanels() {
  if (!play) return;
  for (const [id, objects] of [['canvas-left', play.scene.objects], ['canvas-right', play.twinObjects]]) {
    const ctx = $(id).getContext('2d');
    paintScene(ctx, play.scene, objects);
    // markers on found differences
    for (const d of play.differences) {
      if (!d.found) continue;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.strokeStyle = d.golden ? '#ffd60a' : '#ff2e88';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r + 5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = 'bold 20px sans-serif';
      ctx.fillStyle = d.golden ? '#ffd60a' : '#ff2e88';
      ctx.fillText(d.golden ? '🔮' : '✓', d.x + d.r - 6, d.y - d.r + 4);
    }
    // golden relic shimmer (Relic Magnet workshop upgrade)
    if (workshopLevel('relic-magnet')) {
      for (const d of play.differences) {
        if (d.golden && !d.found) {
          ctx.beginPath();
          ctx.arc(d.x, d.y, 16 + Math.sin(performance.now() / 280) * 5, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(255,214,10,0.55)';
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      }
    }
    // hint pulse
    if (play.hintPulse) {
      const age = (performance.now() - play.hintPulse.at) / 1000;
      if (age < 2.2) {
        const r = 26 + Math.sin(age * 7) * 12 + age * 14;
        ctx.beginPath();
        ctx.arc(play.hintPulse.x, play.hintPulse.y, r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(46,230,200,${1 - age / 2.2})`;
        ctx.lineWidth = 5;
        ctx.stroke();
      }
    }
    // wrong-click marks
    for (const m of play.wrongMarks) {
      const age = (performance.now() - m.at) / 1000;
      if (age > 0.9) continue;
      ctx.strokeStyle = `rgba(255,89,100,${1 - age / 0.9})`;
      ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (const [dx, dy] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) {
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x + dx * 15, m.y + dy * 15);
        ctx.stroke();
      }
    }
    if (play.frozen > 0) {
      ctx.fillStyle = 'rgba(140,220,255,0.16)';
      ctx.fillRect(0, 0, W, H);
      ctx.font = 'bold 30px sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fillText(`⏸️ FROZEN ${Math.ceil(play.frozen)}s`, 22, 44);
    }
  }
}

function tick(now) {
  if (!play || play.over) return;
  const dt = Math.min(0.1, (now - lastTick) / 1000);
  lastTick = now;
  if (!play.paused) {
    if (play.frozen > 0) play.frozen -= dt;
    else play.timeLeft -= dt;
    if (play.comboTimer > 0) {
      play.comboTimer -= dt;
      if (play.comboTimer <= 0) play.combo = 0;
    }
    if (play.timeLeft <= 0) { play.timeLeft = 0; updateHud(); return loseScene('⏰ The mirror closed — time ran out!'); }
    updateHud();
    drawPanels();
  }
  rafId = requestAnimationFrame(tick);
}

function canvasPos(evt, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((evt.clientX - rect.left) / rect.width) * W,
    y: ((evt.clientY - rect.top) / rect.height) * H,
  };
}

function handleClick(evt) {
  if (!play || play.over || play.paused) return;
  const { x, y } = canvasPos(evt, evt.currentTarget);
  if (play.magnifyArmed) {
    play.magnifyArmed = false;
    const radius = 130 * (save.relics.includes('lens') ? 1.4 : 1);
    const near = play.differences.filter((d) => !d.found && Math.hypot(d.x - x, d.y - y) < radius).length;
    toast(`🔍 Magnifier: ${near} unfound difference${near === 1 ? '' : 's'} near that spot`);
    sfx.hint(); renderTools(); drawPanels();
    return;
  }
  const tapBonus = workshopLevel('keen-eye') * 7;
  const hit = play.differences.find((d) => !d.found
    && Math.hypot(d.x - x, d.y - y) <= d.r + tapBonus);
  if (hit) {
    hit.found = true;
    play.combo += 1;
    play.comboTimer = 6 + (save.relics.includes('feather') ? 2 : 0);
    const mult = 1 + Math.min(4, Math.floor(play.combo / 2));
    const pts = Math.round(100 * mult * (save.relics.includes('skate') && play.combo > 2 ? 1.5 : 1));
    play.score += pts;
    if (hit.golden && play.relic) {
      sfx.golden();
      toast(`🔮 Golden difference! You claimed the ${play.relic.icon} ${play.relic.name}!`, 4200);
    } else {
      sfx.found(play.combo);
      toast(`✓ Found! +${pts} · ${remaining()} left`);
    }
    updateHud(); drawPanels();
    maybePhaseTwo();
    if (remaining() === 0) winScene();
  } else {
    play.wrongMarks.push({ x, y, at: performance.now() });
    play.combo = 0;
    if (play.shielded) {
      play.shielded = false;
      toast('🛡️ Mistake Shield absorbed that wrong click!');
      sfx.hint();
    } else if (play.firstMistakeFree) {
      play.firstMistakeFree = false;
      toast('🧭 Compass of Still Snow: first mistake is free!');
      sfx.hint();
    } else {
      play.mistakes += 1;
      play.lives -= 1;
      play.timeLeft -= save.relics.includes('pearl') ? 2.5 : 5;
      sfx.wrong();
      for (const id of ['canvas-left', 'canvas-right']) {
        const c = $(id);
        c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake');
      }
      toast(`✗ Not a difference! −1 ❤️, −5s · ${remaining()} still hidden`);
      if (play.lives <= 0) { updateHud(); drawPanels(); return loseScene('💔 Out of hearts — the twin keeps its secrets… this time.'); }
    }
    updateHud(); drawPanels();
  }
}
$('canvas-left').addEventListener('click', handleClick);
$('canvas-right').addEventListener('click', handleClick);

function maybePhaseTwo() {
  if (!play.setup.boss || play.phaseTwoDone) return;
  if (foundCount() / play.differences.length < play.setup.phaseTwoAt) return;
  play.phaseTwoDone = true;
  // The guardian shifts the mirror: fresh differences appear in the twin.
  const extra = makeTwin(
    { realm: play.realm, objects: play.twinObjects },
    play.setup.phaseTwoExtra, play.seed + 555, false);
  play.twinObjects = extra.twinObjects;
  play.differences.push(...extra.differences.map((d) => ({ ...d, found: false })));
  sfx.boss();
  toast(`👑 ${play.setup.name} shifts the mirror! ${play.setup.phaseTwoExtra} fresh differences appear!`, 4600);
  updateHud(); drawPanels();
}

// ---------- tools ----------
function renderTools() {
  const wrap = $('tools');
  wrap.innerHTML = '';
  for (const tool of TOOLS) {
    const count = save.tools[tool.id] || 0;
    const b = document.createElement('button');
    b.className = 'tool' + (tool.id === 'magnify' && play?.magnifyArmed ? ' armed' : '');
    b.innerHTML = `${tool.icon} ${tool.name} <span class="count">${count}</span>`;
    b.title = tool.desc;
    b.disabled = !play || play.over || count <= 0;
    b.addEventListener('click', () => useTool(tool.id));
    wrap.appendChild(b);
  }
}
function useTool(id) {
  if (!play || play.over || play.paused || (save.tools[id] || 0) <= 0) return;
  if (id === 'hint') {
    const unfound = play.differences.filter((d) => !d.found);
    if (!unfound.length) return;
    const d = unfound[Math.floor(Math.random() * unfound.length)];
    play.hintPulse = { x: d.x, y: d.y, at: performance.now() };
    sfx.hint();
    toast('💡 Hint Lens pulses around a hidden difference…');
  } else if (id === 'freeze') {
    play.frozen = 10 + (save.relics.includes('anchor') ? 5 : 0);
    sfx.freeze();
    toast(`⏸️ Time frozen for ${Math.round(play.frozen)} seconds!`);
  } else if (id === 'magnify') {
    play.magnifyArmed = true;
    toast('🔍 Magnifier armed — click a picture to scan that area');
    renderTools();
    return; // consumed on the scan click, below via armed flag check
  } else if (id === 'shield') {
    play.shielded = true;
    sfx.hint();
    toast('🛡️ Mistake Shield up — next wrong click is free');
  } else if (id === 'time') {
    play.timeLeft += 20;
    play.timeTotal += 20;
    sfx.draft();
    toast('⏳ +20 seconds!');
  } else if (id === 'life') {
    play.lives += 1;
    sfx.draft();
    toast('❤️ Second Heart — one life restored!');
  }
  if (id !== 'magnify') {
    save.tools[id] -= 1;
    storeSave(save);
  } else {
    save.tools[id] -= 1;
    storeSave(save);
  }
  renderTools(); updateHud(); drawPanels();
}

// ---------- win / lose / draft ----------
function showModal(html) {
  $('modal').innerHTML = html;
  $('overlay').classList.add('on');
}
function hideModal() { $('overlay').classList.remove('on'); }

function winScene() {
  play.over = true;
  cancelAnimationFrame(rafId);
  const difficulty = DIFFICULTIES[save.difficulty];
  const timeBonus = Math.round(play.timeLeft) * 5;
  const gilded = 1 + workshopLevel('gilded-frame') * 0.2;
  const crown = save.relics.includes('crown') ? 1.25 : 1;
  const total = Math.round((play.score + timeBonus) * difficulty.scoreMul * gilded * crown);
  const frac = play.timeLeft / play.timeTotal;
  const stars = play.mistakes === 0 && frac > 0.35 ? 3 : frac > 0.15 && play.mistakes <= 2 ? 2 : 1;
  let coins = Math.round((18 + stars * 12 + (play.setup.boss ? 40 : 0))
    * (save.relics.includes('coin') ? 1.25 : 1));
  save.coins += coins;
  sfx.win();

  let relicLine = '';
  if (play.relic && play.differences.some((d) => d.golden && d.found)) {
    save.relics.push(play.relic.id);
    relicLine = `<br>🔮 Relic claimed: <b>${play.relic.icon} ${play.relic.name}</b> — ${play.relic.bonus}`;
  }
  let progressLine = '';
  if (play.mode === 'campaign') {
    const prev = save.stars[play.sceneIndex] || 0;
    save.stars[play.sceneIndex] = Math.max(prev, stars);
    if (play.sceneIndex + 2 > save.unlocked && play.sceneIndex + 1 < TOTAL_SCENES) {
      save.unlocked = play.sceneIndex + 2;
      progressLine = `<br>🗺️ New stretch of road unlocked: <b>${sceneName(play.sceneIndex + 1)}</b>`;
    }
    if (play.sceneIndex === TOTAL_SCENES - 1) {
      save.victories += 1;
      progressLine += '<br>👑 <b>You restored the Twin World!</b> Endless mode awaits, champion.';
    }
  } else {
    save.endlessBest = Math.max(save.endlessBest, play.endlessRound + 1);
    progressLine = `<br>♾️ Endless round ${play.endlessRound + 1} cleared — best round ${save.endlessBest}`;
  }
  storeSave(save);
  refreshHeader();

  const rng = mulberry32(Date.now() % 100000);
  const picks = draftChoices(rng);
  showModal(`
    <div class="result-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
    <h2>${play.setup.boss ? '👑 Guardian Defeated!' : '🎉 Scene Cleared!'}</h2>
    <div class="result-lines">
      Score <b>${total}</b> (time bonus +${timeBonus}) · Coins <b>+🪙 ${coins}</b><br>
      Mistakes ${play.mistakes} · Time left ${Math.ceil(play.timeLeft)}s${relicLine}${progressLine}
    </div>
    <p class="sub">🃏 <b>Draft 1 of 3 tools</b> to carry onward:</p>
    <div class="draft-row">
      ${picks.map((t) => `<button class="draft-card" data-tool="${t.id}">
        <span class="icon">${t.icon}</span><b>${t.name}</b><span>${t.desc}</span></button>`).join('')}
    </div>
    <div class="btn-row"><button id="draft-skip">Skip draft</button></div>`);
  const finish = (toolId) => {
    if (toolId) {
      save.tools[toolId] = (save.tools[toolId] || 0) + 1;
      storeSave(save);
      sfx.draft();
    }
    hideModal();
    if (play.mode === 'endless') startEndless(play.endlessRound + 1);
    else if (play.sceneIndex + 1 < TOTAL_SCENES) startScene(play.sceneIndex + 1);
    else showScreen('map');
  };
  document.querySelectorAll('.draft-card').forEach((b) =>
    b.addEventListener('click', () => finish(b.dataset.tool)));
  $('draft-skip').addEventListener('click', () => finish(null));
}

function loseScene(reason) {
  if (play.over) return;
  play.over = true;
  cancelAnimationFrame(rafId);
  sfx.lose();
  if (play.mode === 'endless') {
    save.endlessBest = Math.max(save.endlessBest, play.endlessRound);
    storeSave(save);
  }
  showModal(`
    <h2>🪞 The Mirror Wins…</h2>
    <p class="sub">${reason}<br>
    You found <b>${foundCount()} of ${play.differences.length}</b> differences ·
    Score ${play.score}${play.mode === 'endless' ? ` · Endless best: round ${save.endlessBest}` : ''}</p>
    <div class="btn-row">
      <button class="primary" id="lose-retry">↻ Try again</button>
      <button id="lose-map">🗺️ Back to road</button>
    </div>`);
  $('lose-retry').addEventListener('click', () => {
    hideModal();
    if (play.mode === 'endless') startEndless(play.endlessRound);
    else startScene(play.sceneIndex);
  });
  $('lose-map').addEventListener('click', () => { hideModal(); showScreen('map'); });
}

$('btn-pause').addEventListener('click', togglePause);
function togglePause() {
  if (!play || play.over) return;
  play.paused = !play.paused;
  if (play.paused) {
    showModal(`<h2>⏸️ Paused</h2><p class="sub">${play.title}<br>
      ${remaining()} differences left · ${Math.ceil(play.timeLeft)}s on the clock</p>
      <div class="btn-row"><button class="primary" id="resume">▶️ Resume</button>
      <button id="pause-map">🗺️ Back to road</button></div>`);
    $('resume').addEventListener('click', togglePause);
    $('pause-map').addEventListener('click', () => {
      play.paused = false; hideModal(); showScreen('map');
    });
  } else {
    hideModal();
    lastTick = performance.now();
  }
}
$('btn-restart').addEventListener('click', () => {
  if (!play) return;
  hideModal();
  if (play.mode === 'endless') startEndless(play.endlessRound);
  else startScene(play.sceneIndex);
});
$('btn-quit').addEventListener('click', () => { hideModal(); showScreen('map'); });

addEventListener('keydown', (e) => {
  if (!play || play.over) return;
  const k = e.key.toLowerCase();
  if (k === 'h') useTool('hint');
  else if (k === 'f') useTool('freeze');
  else if (k === 'p') togglePause();
  else if (k === 'escape') { hideModal(); showScreen('map'); }
});

// ---------- screenshot staging + self-test ----------
function stageShot() {
  if (shotMode === 'map') { showScreen('map'); return; }
  if (shotMode === 'collection') { showScreen('collection'); return; }
  if (shotMode === 'workshop') { showScreen('workshop'); return; }
  if (shotMode === 'boss') {
    startScene(17); // Frostfall guardian
    // mid-boss: several found with markers, several still hidden
    play.differences.slice(0, 6).forEach((d) => { d.found = true; });
    play.score = 1450; play.combo = 4; play.timeLeft = 74;
    cancelAnimationFrame(rafId);
    updateHud(); drawPanels(); renderTools();
    return;
  }
  // default 'play': hero scene mid-progress
  startScene(7); // Coral Coast scene with a golden relic
  play.differences.slice(0, 4).forEach((d) => { d.found = true; });
  play.score = 780; play.combo = 3; play.timeLeft = 58;
  cancelAnimationFrame(rafId);
  updateHud(); drawPanels(); renderTools();
}

function selfTest() {
  const results = [];
  const check = (name, ok) => results.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  try {
    check('36 campaign scenes', TOTAL_SCENES === 36);
    check('18 relics', RELICS.length === 18);
    check('6 guardians', REALMS.every((r) => r.guardian && r.relic));
    const scene = generateScene(REALMS[0], 1234, 1);
    check('scene has props', scene.objects.length >= 18);
    const { twinObjects, differences } = makeTwin(scene, 8, 1234, true);
    check('twin has 8 differences', differences.length === 8);
    check('golden relic difference', differences.some((d) => d.golden));
    check('twin differs from original', JSON.stringify(twinObjects) !== JSON.stringify(scene.objects));
    startScene(0);
    check('play state started', Boolean(play) && remaining() === play.differences.length);
    const d0 = play.differences[0];
    const rect = $('canvas-left').getBoundingClientRect();
    handleClick({
      currentTarget: $('canvas-left'),
      clientX: rect.left + (d0.x / W) * rect.width,
      clientY: rect.top + (d0.y / H) * rect.height,
    });
    check('click finds difference', d0.found && remaining() === play.differences.length - 1);
    const livesBefore = play.lives;
    handleClick({
      currentTarget: $('canvas-left'),
      clientX: rect.left + 2, clientY: rect.top + 2,
    });
    check('wrong click costs life or shield', play.lives === livesBefore - 1 || play.mistakes === 0);
    const hintsBefore = save.tools.hint;
    useTool('hint');
    check('hint tool consumed + pulse', save.tools.hint === hintsBefore - 1 && Boolean(play.hintPulse));
    play.differences.forEach((d) => { d.found = true; });
    winScene();
    check('win shows draft', $('overlay').classList.contains('on')
      && document.querySelectorAll('.draft-card').length === 3);
    document.querySelector('.draft-card').click();
    check('draft advances to next scene', play.sceneIndex === 1);
    startScene(5); // guardian
    check('guardian setup', play.setup.boss && play.differences.length >= 12);
    const before = play.differences.length;
    play.differences.slice(0, Math.ceil(before / 2)).forEach((d) => { d.found = true; });
    maybePhaseTwo();
    check('guardian phase two adds differences', play.differences.length === before + 2);
    startEndless(0);
    check('endless starts', play.mode === 'endless' && remaining() > 0);
    cancelAnimationFrame(rafId);
  } catch (err) {
    results.push(`FAIL exception: ${err.message}`);
  }
  const el = $('selftest');
  el.style.display = 'block';
  el.textContent = results.join('\n');
  document.title = results.some((r) => r.startsWith('FAIL')) ? 'SELFTEST FAIL' : 'SELFTEST PASS';
}

refreshHeader();
if (params.get('selftest')) selfTest();
else if (shotMode) stageShot();
else showScreen('map');
