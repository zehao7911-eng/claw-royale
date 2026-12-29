import * as THREE from '../vendor/three.module.min.js';
import { createArcadeTextures } from './textures.js';
import { ArcadeAudio } from './audio.js';
import { ClawCabinetScene, TOY_SPECS } from './cabinet.js';

const IS_MOBILE = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth <= 520;
const MAX_DPR = IS_MOBILE ? 1.3 : 1.6;

const stageEl = document.getElementById('portrait-stage');
const webglCanvas = document.getElementById('webgl-canvas');
const fxCanvas = document.getElementById('fx-canvas');
const fxCtx = fxCanvas.getContext('2d');

const pillP1El = document.getElementById('pill-p1');
const pillP2El = document.getElementById('pill-p2');
const scoreP1El = document.getElementById('score-p1');
const scoreP2El = document.getElementById('score-p2');
const labelP2El = document.getElementById('label-p2');
const hudClockPillEl = document.getElementById('hud-clock-pill');
const hudClockEl = document.getElementById('hud-clock');
const btnSoundEl = document.getElementById('btn-sound');
const iconSoundOn = document.getElementById('icon-sound-on');
const iconSoundOff = document.getElementById('icon-sound-off');
const eventBadgeEl = document.getElementById('event-badge');

const modeBtns = Array.from(document.querySelectorAll('.mode-btn'));
const btnStartEl = document.getElementById('btn-start');

const winnerBadgeEl = document.getElementById('winner-badge');
const winnerTitleEl = document.getElementById('winner-title');
const finishScoresEl = document.getElementById('finish-scores');
const btnReplayEl = document.getElementById('btn-replay');
const btnSwitchModeEl = document.getElementById('btn-switch-mode');

const renderer = new THREE.WebGLRenderer({
  canvas: webglCanvas,
  antialias: !IS_MOBILE,
  powerPreference: 'high-performance',
  alpha: false,
});
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.96;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const textures = createArcadeTextures(renderer);
const audio = new ArcadeAudio();
const cabinet = new ClawCabinetScene(renderer, textures);

let stageW = 390;
let stageH = 844;
let adaptiveReduced = false;

function handleResize() {
  const rect = stageEl.getBoundingClientRect();
  stageW = Math.max(280, Math.floor(rect.width));
  stageH = Math.max(440, Math.floor(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, adaptiveReduced ? 1.15 : MAX_DPR);

  renderer.setPixelRatio(dpr);
  renderer.setSize(stageW, stageH, false);
  cabinet.updateCameraAspect(stageW / stageH);

  fxCanvas.width = Math.floor(stageW * dpr);
  fxCanvas.height = Math.floor(stageH * dpr);
  fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener('resize', handleResize);
handleResize();

// =========================================================================
// GAME STATE: DUAL ARTICULATED 3D CLAWS, PLUSH PIT PHYSICS & PARTY EVENTS
// =========================================================================
const MATCH_DURATION = 35.0;
const CLAW_HIGH_Y = 5.55;
const CLAW_LOW_Y = 1.68;
const CHUTE_POS = [
  { x: -3.25, z: 2.05 }, // P1 Left Gold Chute!
  { x:  3.25, z: 2.05 }, // P2/AI Right Pink Chute!
];

let state = 'ready'; // 'ready' | 'play' | 'finish'
let playMode = '1p'; // '1p' | '2p'
let timeLeft = MATCH_DURATION;
let lastWholeSec = 35;
let tutorialDone = false;
let hitstopTimer = 0;
let eventBadgeTimer = 0;
let flashAlpha = 0;
let flashRgb = '255, 246, 198';
let finishRainTimer = 0;
let finalRushTriggered = false;
let mysteryTimer = 8.5;

const toys = [];
const floatingPops = [];
const clashRings2D = [];
const activePointers = new Map(); // pointerId -> { clawIdx, startX, startY, moved }

function makeClawState(idx) {
  return {
    id: idx,
    isHuman: idx === 0,
    x: idx === 0 ? -1.4 : 1.4,
    z: 0.0,
    y: CLAW_HIGH_Y,
    targetX: idx === 0 ? -1.4 : 1.4,
    targetZ: 0.0,
    vx: 0, vz: 0,
    swingX: 0, swingZ: 0,
    prongOpen: 0.25, // 0.14 = closed tight | 0.72 = wide open
    phase: 'idle',   // 'idle' | 'aimDrop' | 'dropping' | 'closing' | 'lifting' | 'carrying' | 'releasing' | 'returning'
    phaseTimer: 0,
    heldToys: [],    // Supports 1 normal toy OR up to 3 toys during Super Magnet Fever!
    score: 0,
    steals: 0,
    magnetTimer: 0,
    stunTimer: 0,
    // AI Brain
    aiTimer: 0.9 + idx * 0.4,
  };
}

const claws = [makeClawState(0), makeClawState(1)];

function setBodyClasses() {
  document.body.className = `state-${state} mode-${playMode}`;
  labelP2El.textContent = playMode === '2p' ? 'P2' : 'AI';
  btnSwitchModeEl.textContent = playMode === '1p' ? '2P DUEL' : '1P VS AI';
}

function showEventBadge(text, bg = 'rgba(255, 76, 120, 0.96)', dur = 1.6) {
  eventBadgeEl.textContent = text;
  eventBadgeEl.style.background = bg;
  eventBadgeEl.classList.add('show');
  eventBadgeTimer = dur;
}

function spawnPop(worldPos, text, color = '#fff8a4', scale = 1.0) {
  const p = cabinet.projectToScreen(worldPos);
  const px = THREE.MathUtils.clamp(p.nx * stageW, 78, stageW - 78);
  const py = THREE.MathUtils.clamp(p.ny * stageH, 86, stageH - 94);
  floatingPops.push({ x: px, y: py, text, color, life: 1.0, age: 0, scale });
}

function spawnClashRing(worldPos, color = '#ffffff') {
  const p = cabinet.projectToScreen(worldPos);
  clashRings2D.push({ x: p.nx * stageW, y: p.ny * stageH, color, life: 1.0 });
}

function updateHUD(popIdx = -1) {
  scoreP1El.textContent = String(claws[0].score);
  scoreP2El.textContent = String(claws[1].score);
  if (popIdx === 0) {
    pillP1El.classList.add('pop');
    setTimeout(() => pillP1El.classList.remove('pop'), 150);
  } else if (popIdx === 1) {
    pillP2El.classList.add('pop');
    setTimeout(() => pillP2El.classList.remove('pop'), 150);
  }
  const sec = Math.max(0, Math.ceil(timeLeft));
  hudClockEl.textContent = `00:${String(sec).padStart(2, '0')}`;
  hudClockPillEl.classList.toggle('fever', state === 'play' && sec <= 10 && sec > 0);
}

// =========================================================================
// TOY PIT SPAWNING & 3D BOUNCING PLUSHIE PHYSICS
// =========================================================================
function clearAllToys() {
  while (toys.length > 0) {
    const t = toys.pop();
    cabinet.removeToyVisual(t.vis);
  }
}

function spawnToy(kind, x = null, y = null, z = null) {
  const spec = TOY_SPECS[kind] || TOY_SPECS.shiba;
  const tx = x ?? (Math.random() - 0.5) * 5.2;
  const tz = z ?? (-2.1 + Math.random() * 3.1); // Keep cleanly behind front drop chutes!
  const ty = y ?? (4.5 + Math.random() * 2.2);
  const vis = cabinet.createToyVisual(spec);
  vis.root.position.set(tx, ty, tz);

  const toy = {
    id: Math.random().toString(36).slice(2),
    kind: spec.kind,
    spec,
    vis,
    x: tx, y: ty, z: tz,
    vx: (Math.random() - 0.5) * 1.4,
    vy: -0.5,
    vz: (Math.random() - 0.5) * 1.4,
    rotY: (Math.random() - 0.5) * 0.7,
    heldBy: -1,
    holdOffX: 0, holdOffZ: 0,
    scoring: false,
    scoreClaw: -1,
    bombPrimed: false,
    bombTimer: 0,
    squash: 0,
    phase: Math.random() * 6.28,
  };
  toys.push(toy);
  return toy;
}

function populateToyPit() {
  clearAllToys();
  const basePool = ['shiba', 'cat', 'bunny', 'bear', 'shiba', 'cat', 'bunny', 'bear', 'shiba', 'bunny', 'bear'];
  basePool.forEach((k, i) => {
    const col = (i % 4) - 1.5;
    const row = Math.floor(i / 4) - 1.0;
    spawnToy(k, col * 1.48 + (Math.random() - 0.5) * 0.35, 0.72 + (i % 2) * 0.35, row * 1.25 - 0.45);
  });
  // Centerpiece Golden Crown Bear + 1 Rainbow "?" Mystery Capsule + 1 Cheeky Cartoon Bomb neatly nestled in pit!
  spawnToy('goldbear', 0.0, 1.35, -0.35);
  spawnToy('mystery', -1.85, 1.15, -1.25);
  spawnToy('bomb', 1.95, 1.15, -1.15);
}

function triggerToyRain(count = 6) {
  const kinds = ['goldbear', 'bear', 'bunny', 'shiba', 'cat', 'mystery'];
  for (let i = 0; i < count; i++) {
    spawnToy(
      kinds[i % kinds.length],
      (Math.random() - 0.5) * 4.8,
      4.5 + (i % 3) * 0.45,
      -1.8 + Math.random() * 2.3
    );
  }
  cabinet.spawnConfettiBurst(0, 4.6, -0.4, 34, 5.0);
}

function explodeBombToy(bomb) {
  const idx = toys.indexOf(bomb);
  if (idx !== -1) toys.splice(idx, 1);
  cabinet.removeToyVisual(bomb.vis);

  audio.playBombBoom();
  cabinet.spawnSparkBurst(bomb.x, bomb.y, bomb.z, '#ff5244', 44, 7.6);
  cabinet.spawnConfettiBurst(bomb.x, bomb.y, bomb.z, 26, 6.0);
  cabinet.triggerShake(0.38, 0.36);
  cabinet.triggerFovPunch(3.5);
  spawnClashRing(new THREE.Vector3(bomb.x, bomb.y, bomb.z), '#ff6848');
  spawnPop(new THREE.Vector3(bomb.x, bomb.y + 0.6, bomb.z), '💥!', '#ffea58', 1.45);
  flashRgb = '255, 190, 120';
  flashAlpha = Math.max(flashAlpha, 0.24);

  // Blast every nearby plushie flying wildly around the glass tank!
  for (let i = 0; i < toys.length; i++) {
    const t = toys[i];
    if (t.heldBy !== -1 || t.scoring) continue;
    const dx = t.x - bomb.x;
    const dz = t.z - bomb.z;
    const dist = Math.max(0.4, Math.hypot(dx, dz));
    if (dist < 4.5) {
      const f = (4.5 - dist) * 2.2;
      t.vx += (dx / dist) * f;
      t.vz += (dz / dist) * f;
      t.vy += 4.5 + Math.random() * 3.0;
    }
  }
}

function setMode(nextMode) {
  playMode = nextMode;
  modeBtns.forEach((b) => b.classList.toggle('active', b.dataset.mode === playMode));
  claws[1].isHuman = playMode === '2p';
  setBodyClasses();
}

function startMatch() {
  timeLeft = MATCH_DURATION;
  lastWholeSec = Math.ceil(MATCH_DURATION);
  tutorialDone = false;
  finalRushTriggered = false;
  mysteryTimer = 8.5;
  activePointers.clear();
  floatingPops.length = 0;
  clashRings2D.length = 0;
  cabinet.clearEffects();

  claws.forEach((c, idx) => {
    c.isHuman = idx === 0 || playMode === '2p';
    c.x = idx === 0 ? -1.4 : 1.4;
    c.z = 0.0;
    c.y = CLAW_HIGH_Y;
    c.targetX = c.x;
    c.targetZ = c.z;
    c.vx = 0; c.vz = 0;
    c.swingX = 0; c.swingZ = 0;
    c.prongOpen = 0.25;
    c.phase = 'idle';
    c.phaseTimer = 0;
    c.heldToys = [];
    c.score = 0;
    c.steals = 0;
    c.magnetTimer = 0;
    c.stunTimer = 0;
    c.aiTimer = 0.75;
  });

  populateToyPit();
  audio.startMusic();
  state = 'play';
  setBodyClasses();
  updateHUD();
}

function triggerFinish() {
  audio.stopMusic();
  activePointers.clear();
  claws.forEach((c) => {
    c.heldToys.forEach((t) => { t.heldBy = -1; });
    c.heldToys = [];
    c.phase = 'idle';
    c.y = CLAW_HIGH_Y;
    c.magnetTimer = 0;
  });

  const s0 = claws[0].score;
  const s1 = claws[1].score;
  const p1Won = s0 >= s1;

  if (playMode === '1p') {
    winnerBadgeEl.textContent = p1Won ? '🏆' : '🩷';
    winnerTitleEl.textContent = s0 === s1 ? 'TIE GAME!' : (p1Won ? 'YOU WIN!' : 'AI WINS!');
  } else {
    winnerBadgeEl.textContent = p1Won ? '💛' : '🩷';
    winnerTitleEl.textContent = s0 === s1 ? 'TIE DUEL!' : (p1Won ? 'P1 GOLD WINS!' : 'P2 PINK WINS!');
  }

  finishScoresEl.innerHTML = `
    <span class="f-chip gold">P1 · ${s0}</span>
    <span class="f-chip pink">${playMode === '2p' ? 'P2' : 'AI'} · ${s1}</span>
  `;

  audio.playVictoryFanfare(p1Won || playMode === '2p');
  cabinet.spawnConfettiBurst(0, 4.2, 0.2, 72, 6.2);
  triggerToyRain(5);
  finishRainTimer = 1.4;

  state = 'finish';
  setBodyClasses();
}

// =========================================================================
// ARTICULATED CLAW STATE MACHINE, MID-AIR STEAL BASH & AI BRAIN
// =========================================================================
function triggerClawDrop(c) {
  if (c.stunTimer > 0) return;
  if (c.phase !== 'idle' && c.phase !== 'aimDrop') return;
  c.phase = 'dropping';
  c.phaseTimer = 0;
  audio.playClawDrop();
}

function checkClawClashSteal(attacker, victim) {
  if (attacker.id === victim.id || attacker.stunTimer > 0) return;
  if (victim.heldToys.length === 0) return;
  const dist3 = Math.hypot(attacker.x - victim.x, (attacker.y - victim.y) * 0.85, attacker.z - victim.z);
  if (dist3 < 1.38) {
    // MID-AIR CLAW CLASH & PRIZE STEAL!!
    const stolen = victim.heldToys.pop();
    victim.stunTimer = 0.90;
    victim.swingX += (victim.x - attacker.x) * 0.55;
    victim.swingZ += (victim.z - attacker.z) * 0.55;
    attacker.swingX += (attacker.x - victim.x) * 0.35;

    const mid = new THREE.Vector3((attacker.x + victim.x) * 0.5, (attacker.y + victim.y) * 0.5, (attacker.z + victim.z) * 0.5);
    audio.playClawSteal();
    cabinet.spawnSparkBurst(mid.x, mid.y, mid.z, '#fff278', 32, 6.4);
    cabinet.spawnConfettiBurst(mid.x, mid.y, mid.z, 24, 5.2);
    cabinet.triggerShake(0.28, 0.24);
    cabinet.triggerFovPunch(3.2);
    spawnClashRing(mid, '#ffea54');
    hitstopTimer = Math.max(hitstopTimer, 0.040);

    if (attacker.heldToys.length === 0 && (attacker.phase === 'dropping' || attacker.phase === 'closing' || attacker.phase === 'lifting')) {
      // Direct mid-air steal straight into attacker's jaws!!
      stolen.heldBy = attacker.id;
      stolen.holdOffX = 0; stolen.holdOffZ = 0;
      attacker.heldToys.push(stolen);
      attacker.steals++;
      attacker.phase = 'lifting';
      spawnPop(mid, '⚡ STEAL!', attacker.id === 0 ? '#ffdf44' : '#ff68a4', 1.35);
    } else {
      // Knock loose into high parabolic rebound!
      stolen.heldBy = -1;
      stolen.vx = (victim.x - attacker.x) * 2.5;
      stolen.vy = 4.2;
      stolen.vz = (victim.z - attacker.z) * 2.5;
      spawnPop(mid, '💥 DROP!', '#ffffff', 1.25);
    }
  }
}

function updateAIForClaw(c, dt) {
  if (c.isHuman || c.stunTimer > 0) return;
  if (c.phase !== 'idle') return;

  c.aiTimer -= dt;
  if (c.aiTimer > 0) return;

  // Smart & Competitive AI Target Selection!
  const rival = claws[0];
  let pick = null;

  // 1. Cheeky 42% chance to try an exciting Mid-Air Steal Bash if Player is lifting a Gold Bear!
  if (rival.heldToys.length > 0 && rival.heldToys.some((t) => t.kind === 'goldbear') && Math.random() < 0.45) {
    c.targetX = THREE.MathUtils.clamp(rival.x, -3.4, 3.4);
    c.targetZ = THREE.MathUtils.clamp(rival.z, -2.2, 2.0);
    c.phase = 'aimDrop';
    c.aiTimer = 0.65;
    return;
  }

  // 2. Otherwise pick highest-value non-bomb toy in the pit!
  let bestScore = -999;
  for (let i = 0; i < toys.length; i++) {
    const t = toys[i];
    if (t.heldBy !== -1 || t.scoring || t.kind === 'bomb') continue;
    const val = (t.kind === 'goldbear' ? 950 : (t.kind === 'mystery' ? 680 : t.spec.pts)) - Math.hypot(t.x - c.x, t.z - c.z) * 30 + Math.random() * 140;
    if (val > bestScore) { bestScore = val; pick = t; }
  }

  if (pick) {
    c.targetX = THREE.MathUtils.clamp(pick.x + (Math.random() - 0.5) * 0.34, -3.4, 3.4);
    c.targetZ = THREE.MathUtils.clamp(pick.z + (Math.random() - 0.5) * 0.34, -2.2, 2.0);
    c.phase = 'aimDrop';
    c.aiTimer = timeLeft <= 10 ? 0.92 : 1.45;
  }
}

function updateClaw(c, dt, elapsedSec) {
  const turbo = timeLeft <= 10 ? 1.35 : 1.0;
  if (c.magnetTimer > 0) c.magnetTimer = Math.max(0, c.magnetTimer - dt);

  if (c.stunTimer > 0) {
    c.stunTimer = Math.max(0, c.stunTimer - dt);
    c.swingX = Math.sin(elapsedSec * 28) * 0.32 * c.stunTimer;
    c.swingZ = Math.cos(elapsedSec * 24) * 0.25 * c.stunTimer;
    c.y = THREE.MathUtils.lerp(c.y, CLAW_HIGH_Y, Math.min(1, dt * 5));
    if (c.stunTimer <= 0 && c.phase !== 'idle') {
      c.phase = 'idle';
    }
    return;
  }

  const prevX = c.x;
  const prevZ = c.z;
  const moveSpd = (c.phase === 'carrying' ? 6.8 : 7.6) * turbo;

  if (c.phase === 'idle' || c.phase === 'aimDrop') {
    c.y = THREE.MathUtils.lerp(c.y, CLAW_HIGH_Y, Math.min(1, dt * 9));
    c.prongOpen = THREE.MathUtils.lerp(c.prongOpen, 0.34, Math.min(1, dt * 8));
    const dx = c.targetX - c.x;
    const dz = c.targetZ - c.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.04) {
      const step = Math.min(dist, moveSpd * dt);
      c.x += (dx / dist) * step;
      c.z += (dz / dist) * step;
    } else if (c.phase === 'aimDrop') {
      triggerClawDrop(c);
    }
    updateAIForClaw(c, dt);
  } else if (c.phase === 'dropping') {
    c.prongOpen = THREE.MathUtils.lerp(c.prongOpen, 0.72, Math.min(1, dt * 14));
    c.y -= 9.6 * turbo * dt;

    // Check Mid-Air Clash Steal while dropping!
    checkClawClashSteal(c, claws[1 - c.id]);

    // Check if we touched any toy directly on the way down OR hit floor depth!
    let hitFloor = c.y <= CLAW_LOW_Y;
    let touchedToy = false;
    for (let i = 0; i < toys.length; i++) {
      const t = toys[i];
      if (t.heldBy !== -1 || t.scoring) continue;
      if (Math.hypot(t.x - c.x, t.z - c.z) < t.spec.radius + 0.52 && c.y - 0.92 <= t.y + t.spec.radius) {
        touchedToy = true;
        break;
      }
    }
    if (hitFloor || touchedToy) {
      c.phase = 'closing';
      c.phaseTimer = 0.16;
    }
  } else if (c.phase === 'closing') {
    c.prongOpen = THREE.MathUtils.lerp(c.prongOpen, 0.12, Math.min(1, dt * 22));
    c.phaseTimer -= dt;
    if (c.phaseTimer <= 0) {
      // Grab toy(s) inside claw radius (up to 3 if Super Magnet Fever is active!)
      const maxHold = c.magnetTimer > 0 ? 3 : 1;
      const grabR = c.magnetTimer > 0 ? 2.15 : 1.12;
      const candidates = toys
        .filter((t) => t.heldBy === -1 && !t.scoring && Math.hypot(t.x - c.x, t.z - c.z) <= grabR + t.spec.radius * 0.45)
        .sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z));

      for (let i = 0; i < Math.min(maxHold, candidates.length); i++) {
        const picked = candidates[i];
        if (picked.kind === 'bomb') {
          // OOPS! Grabbed a Cartoon Bomb -> Primed to KABOOM!
          picked.bombPrimed = true;
          picked.bombTimer = 0.34;
          c.stunTimer = 0.95;
          c.heldToys.forEach((h) => { h.heldBy = -1; });
          c.heldToys = [];
          c.phase = 'lifting';
          return;
        }
        picked.heldBy = c.id;
        picked.holdOffX = i === 0 ? 0 : (i === 1 ? -0.45 : 0.45);
        picked.holdOffZ = i === 0 ? 0 : 0.28;
        picked.squash = 1.0;
        c.heldToys.push(picked);
      }

      if (c.heldToys.length > 0) {
        const isJackpot = c.heldToys.some((t) => t.kind === 'goldbear' || t.kind === 'mystery');
        audio.playGrab(isJackpot);
        cabinet.spawnSparkBurst(c.x, c.y - 0.85, c.z, c.id === 0 ? '#ffdf44' : '#ff68a4', isJackpot ? 24 : 14);
      } else {
        audio.playEmptySnap();
      }
      c.phase = 'lifting';
    }
  } else if (c.phase === 'lifting') {
    c.y += 7.2 * turbo * dt;
    checkClawClashSteal(c, claws[1 - c.id]);
    if (c.y >= CLAW_HIGH_Y) {
      c.y = CLAW_HIGH_Y;
      if (c.heldToys.length > 0) {
        c.phase = 'carrying';
      } else {
        c.phase = 'idle';
      }
    }
  } else if (c.phase === 'carrying') {
    const ch = CHUTE_POS[c.id];
    const dx = ch.x - c.x;
    const dz = ch.z - c.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.14) {
      const step = Math.min(dist, moveSpd * dt);
      c.x += (dx / dist) * step;
      c.z += (dz / dist) * step;
    } else {
      c.phase = 'releasing';
      c.phaseTimer = 0.20;
      c.heldToys.forEach((t) => {
        t.heldBy = -1;
        t.scoring = true;
        t.scoreClaw = c.id;
        t.x = ch.x + (Math.random() - 0.5) * 0.3;
        t.z = ch.z + (Math.random() - 0.5) * 0.3;
        t.vx = 0; t.vy = -2.2; t.vz = 0;
      });
      c.heldToys = [];
    }
  } else if (c.phase === 'releasing') {
    c.prongOpen = THREE.MathUtils.lerp(c.prongOpen, 0.72, Math.min(1, dt * 16));
    c.phaseTimer -= dt;
    if (c.phaseTimer <= 0) {
      c.phase = 'returning';
      c.targetX = c.id === 0 ? -1.4 : 1.4;
      c.targetZ = -0.2;
    }
  } else if (c.phase === 'returning') {
    c.prongOpen = THREE.MathUtils.lerp(c.prongOpen, 0.30, Math.min(1, dt * 10));
    const dx = c.targetX - c.x;
    const dz = c.targetZ - c.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.18) {
      const step = Math.min(dist, moveSpd * 1.15 * dt);
      c.x += (dx / dist) * step;
      c.z += (dz / dist) * step;
    } else {
      c.phase = 'idle';
    }
  }

  // Realistic Pendulum Swing Inertia reacting to horizontal claw acceleration!
  c.vx = (c.x - prevX) / Math.max(0.001, dt);
  c.vz = (c.z - prevZ) / Math.max(0.001, dt);
  c.swingZ = THREE.MathUtils.lerp(c.swingZ, THREE.MathUtils.clamp(-c.vx * 0.035, -0.35, 0.35), Math.min(1, dt * 9));
  c.swingX = THREE.MathUtils.lerp(c.swingX, THREE.MathUtils.clamp(c.vz * 0.035, -0.35, 0.35), Math.min(1, dt * 9));
}

function stepToysPhysics(dt, elapsedSec) {
  const isFever = timeLeft <= 10.0;

  for (let i = toys.length - 1; i >= 0; i--) {
    const t = toys[i];

    // Bomb Countdown Inflate & KABOOM!
    if (t.bombPrimed) {
      t.bombTimer -= dt;
      const puff = 1 + (0.34 - Math.max(0, t.bombTimer)) * 1.8;
      t.vis.body.scale.setScalar(puff);
      t.vis.root.position.set(t.x, t.y, t.z);
      if (t.bombTimer <= 0) {
        explodeBombToy(t);
      }
      continue;
    }

    if (t.heldBy !== -1) {
      // Squishy Wiggling Plushie dangling inside the 3 metal prongs!
      const c = claws[t.heldBy];
      t.x = c.x + t.holdOffX;
      t.y = c.y - 0.98;
      t.z = c.z + t.holdOffZ;
      t.squash = Math.max(0, t.squash - dt * 3);
      const wig = Math.sin(elapsedSec * 22 + t.phase) * 0.14;
      t.vis.root.position.set(t.x, t.y, t.z);
      t.vis.body.rotation.set(c.swingX, t.rotY + wig, c.swingZ + wig);
      t.vis.body.scale.set(0.88 - t.squash * 0.1, 1.15 + t.squash * 0.15, 0.88 - t.squash * 0.1);
      continue;
    }

    // Gravity & Glass Tank Bounds!
    t.vy -= 18 * dt;
    t.x += t.vx * dt;
    t.y += t.vy * dt;
    t.z += t.vz * dt;

    if (t.scoring) {
      t.vis.root.position.set(t.x, t.y, t.z);
      t.vis.body.rotation.y += dt * 10;
      if (t.y <= 0.45) {
        // SCORED IN PRIZE CHUTE!!
        const scorer = claws[t.scoreClaw];
        const mult = isFever ? 2 : 1;
        const pts = t.spec.pts * mult;
        scorer.score += pts;
        audio.playScoreChute(pts);
        cabinet.flashChute(scorer.id);
        cabinet.spawnSparkBurst(t.x, 1.0, t.z, scorer.id === 0 ? '#ffdf44' : '#ff5898', 24, 5.8);
        cabinet.spawnConfettiBurst(t.x, 1.4, t.z, pts >= 500 ? 40 : 20, 4.8);
        spawnPop(new THREE.Vector3(t.x, 1.5, t.z), `${t.spec.emoji} +${pts}`, scorer.id === 0 ? '#fff282' : '#ffb8d8', pts >= 500 ? 1.38 : 1.12);

        // Mystery Capsule Surprise Power-Up!
        if (t.kind === 'mystery') {
          audio.playMagnetPower();
          if (Math.random() < 0.62) {
            scorer.magnetTimer = 6.5;
            showEventBadge('🧲 MAGNET!', scorer.id === 0 ? 'rgba(244, 168, 18, 0.96)' : 'rgba(244, 62, 130, 0.96)', 1.5);
          } else {
            triggerToyRain(6);
            showEventBadge('🌧️ TOY RAIN!', 'rgba(42, 168, 244, 0.96)', 1.5);
          }
        }

        cabinet.removeToyVisual(t.vis);
        toys.splice(i, 1);
        updateHUD(scorer.id);

        // Replenish pit so toys stay lush & piled high!
        if (toys.length < 11) {
          const pool = ['shiba', 'cat', 'bunny', 'bear', 'goldbear'];
          spawnToy(pool[Math.floor(Math.random() * pool.length)], null, 5.0, null);
        }
      }
      continue;
    }

    // Floor bounce
    const r = t.spec.radius;
    if (t.y < r) {
      t.y = r;
      if (Math.abs(t.vy) > 1.6) t.vy = -t.vy * 0.42;
      else t.vy = 0;
      t.vx *= 0.88;
      t.vz *= 0.88;
    }

    // Keep toys cleanly inside glass walls & behind front drop chutes!
    if (t.x < -3.6 + r) { t.x = -3.6 + r; t.vx = Math.abs(t.vx) * 0.6; }
    if (t.x >  3.6 - r) { t.x =  3.6 - r; t.vx = -Math.abs(t.vx) * 0.6; }
    if (t.z < -2.6 + r) { t.z = -2.6 + r; t.vz = Math.abs(t.vz) * 0.6; }
    if (t.z >  1.15)    { t.z =  1.15;    t.vz = -Math.abs(t.vz) * 0.6; }

    t.vis.root.position.set(t.x, t.y, t.z);
    if (t.kind === 'mystery' || t.kind === 'goldbear') {
      t.vis.body.rotation.y = elapsedSec * 1.6 + t.phase;
    } else {
      t.vis.body.rotation.set(0, t.rotY + Math.sin(elapsedSec * 2 + t.phase) * 0.14, 0);
    }
    const idleBob = Math.sin(elapsedSec * 3.2 + t.phase) * 0.04;
    t.vis.body.scale.set(1 + idleBob, 1 - idleBob, 1 + idleBob);
    if (t.vis.fuseTip) {
      t.vis.fuseTip.scale.setScalar(0.85 + Math.sin(elapsedSec * 28) * 0.35);
    }
  }

  // Toy-vs-Toy Soft Elastic Separation so plushies pile & bounce naturally!
  for (let i = 0; i < toys.length; i++) {
    const a = toys[i];
    if (a.heldBy !== -1 || a.scoring) continue;
    for (let j = i + 1; j < toys.length; j++) {
      const b = toys[j];
      if (b.heldBy !== -1 || b.scoring) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dz = b.z - a.z;
      const dist = Math.hypot(dx, dy, dz);
      const minD = a.spec.radius + b.spec.radius;
      if (dist > 0.001 && dist < minD) {
        const push = (minD - dist) * 0.45;
        const nx = dx / dist; const ny = dy / dist; const nz = dz / dist;
        a.x -= nx * push; a.y = Math.max(a.spec.radius, a.y - ny * push * 0.5); a.z -= nz * push;
        b.x += nx * push; b.y = Math.max(b.spec.radius, b.y + ny * push * 0.5); b.z += nz * push;
      }
    }
  }
}

function syncClawsVisual(elapsedSec) {
  for (let i = 0; i < claws.length; i++) {
    const c = claws[i];
    const vis = cabinet.claws[i];
    vis.gantry.position.set(c.x, 0, c.z);
    vis.headGroup.position.y = c.y;
    vis.headGroup.rotation.set(c.swingX, 0, c.swingZ);

    // Stretch chrome cable seamlessly from overhead carriage down to claw hub!
    const cableLen = Math.max(0.2, vis.ceilingY - c.y);
    vis.cable.scale.y = cableLen;
    vis.cable.position.y = c.y + cableLen * 0.5;

    // Articulated 3-Prong Hinges!
    for (let p = 0; p < vis.prongs.length; p++) {
      vis.prongs[p].rotation.z = c.prongOpen;
    }

    // Super Magnet Aura!
    vis.magnetAura.visible = c.magnetTimer > 0;
    if (vis.magnetAura.visible) {
      vis.magnetAura.rotation.z = elapsedSec * 8;
      vis.magnetAura.scale.setScalar(0.95 + Math.sin(elapsedSec * 14) * 0.12);
    }

    // Show crisp 3D Vertical Drop Sightline & Floor Target Ring while aiming!
    const aiming = state === 'play' && (c.phase === 'idle' || c.phase === 'aimDrop') && c.stunTimer <= 0;
    vis.dropBeam.visible = aiming;
    vis.targetRing.visible = aiming;
    if (aiming) {
      // Turn target ring bright incandescent gold when locked right over a plush toy!
      const locked = toys.some((t) => t.heldBy === -1 && !t.scoring && t.kind !== 'bomb' && Math.hypot(t.x - c.x, t.z - c.z) <= 1.18);
      vis.targetRing.scale.setScalar(locked ? (1.15 + Math.sin(elapsedSec * 14) * 0.08) : 0.92);
      vis.targetRingMat.opacity = locked ? 0.98 : 0.55;
    }
  }
}

// =========================================================================
// MULTI-TOUCH INPUT (DRAG TO GLIDE + RELEASE TO DROP, OR TAP TO SNATCH!)
// =========================================================================
function stageCoords(e) {
  const rect = stageEl.getBoundingClientRect();
  return {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
    nx: THREE.MathUtils.clamp((e.clientX - rect.left) / rect.width, 0.04, 0.96),
    ny: THREE.MathUtils.clamp((e.clientY - rect.top) / rect.height, 0.06, 0.92),
  };
}

webglCanvas.addEventListener('pointerdown', (e) => {
  const pt = stageCoords(e);
  if (state === 'ready') startMatch();
  if (state !== 'play') return;

  const clawIdx = (playMode === '2p' && pt.ny < 0.46) ? 1 : 0;
  const c = claws[clawIdx];
  if (!c.isHuman) return;

  activePointers.set(e.pointerId, { clawIdx, startX: pt.x, startY: pt.y, moved: false });
  try { webglCanvas.setPointerCapture(e.pointerId); } catch {}
  audio.ensureContext();

  // Immediately steer claw toward touched pit spot if idle!
  if (c.phase === 'idle' || c.phase === 'aimDrop') {
    const pitPt = cabinet.screenToPitPoint(pt.nx, pt.ny);
    c.targetX = pitPt.x;
    c.targetZ = pitPt.z;
    c.phase = 'idle';
  }
});

webglCanvas.addEventListener('pointermove', (e) => {
  const rec = activePointers.get(e.pointerId);
  if (!rec || state !== 'play') return;
  const pt = stageCoords(e);
  if (Math.hypot(pt.x - rec.startX, pt.y - rec.startY) > 10) rec.moved = true;

  const c = claws[rec.clawIdx];
  if (c.phase === 'idle' || c.phase === 'aimDrop') {
    const pitPt = cabinet.screenToPitPoint(pt.nx, pt.ny);
    c.targetX = pitPt.x;
    c.targetZ = pitPt.z;
  }
});

function releasePointer(e) {
  const rec = activePointers.get(e.pointerId);
  if (!rec) return;
  activePointers.delete(e.pointerId);
  if (state !== 'play') return;

  const c = claws[rec.clawIdx];
  if (c.phase === 'idle' || c.phase === 'aimDrop') {
    tutorialDone = true;
    const distToTarget = Math.hypot(c.targetX - c.x, c.targetZ - c.z);
    if (distToTarget < 0.35) {
      triggerClawDrop(c);
    } else {
      // Smoothly zip right over the tapped toy and immediately drop to snatch it!
      c.phase = 'aimDrop';
    }
  }
}

webglCanvas.addEventListener('pointerup', releasePointer);
webglCanvas.addEventListener('pointercancel', releasePointer);

modeBtns.forEach((btn) => {
  btn.addEventListener('click', (e) => { e.stopPropagation(); setMode(btn.dataset.mode); });
});
btnStartEl.addEventListener('click', (e) => { e.stopPropagation(); startMatch(); });
btnReplayEl.addEventListener('click', (e) => { e.stopPropagation(); startMatch(); });
btnSwitchModeEl.addEventListener('click', (e) => {
  e.stopPropagation();
  setMode(playMode === '1p' ? '2p' : '1p');
  startMatch();
});
btnSoundEl.addEventListener('click', (e) => {
  e.stopPropagation();
  const muted = audio.toggleMute();
  iconSoundOn.style.display = muted ? 'none' : 'block';
  iconSoundOff.style.display = muted ? 'block' : 'none';
});

// =========================================================================
// 2D RETINA OVERLAYS: ZERO-TEXT GESTURE GUIDE, 2P SPLIT & MICRO POPS
// =========================================================================
function draw2DFX(dt, elapsedSec) {
  fxCtx.clearRect(0, 0, stageW, stageH);

  if (flashAlpha > 0.005) {
    fxCtx.fillStyle = `rgba(${flashRgb}, ${flashAlpha})`;
    fxCtx.fillRect(0, 0, stageW, stageH);
    flashAlpha = Math.max(0, flashAlpha - dt * 1.7);
  }

  // Subtle 2P Split Divider
  if (state === 'play' && playMode === '2p') {
    fxCtx.save();
    fxCtx.strokeStyle = 'rgba(44, 18, 56, 0.38)';
    fxCtx.lineWidth = 4;
    fxCtx.setLineDash([10, 10]);
    fxCtx.beginPath();
    fxCtx.moveTo(14, stageH * 0.46);
    fxCtx.lineTo(stageW - 14, stageH * 0.46);
    fxCtx.stroke();
    fxCtx.strokeStyle = 'rgba(255, 250, 224, 0.85)';
    fxCtx.lineWidth = 2;
    fxCtx.stroke();
    fxCtx.restore();
  }

  // Zero-Text Animated Drag-to-Golden-Bear Visual Cursor (first 4s of 1P!)
  if (state === 'play' && playMode === '1p' && !tutorialDone && timeLeft > MATCH_DURATION - 4.5 && activePointers.size === 0) {
    const gold = toys.find((t) => t.kind === 'goldbear' && t.heldBy === -1);
    if (gold) {
      const p0 = cabinet.projectToScreen(new THREE.Vector3(claws[0].x, 0.8, claws[0].z));
      const p1 = cabinet.projectToScreen(new THREE.Vector3(gold.x, gold.y, gold.z));
      const x0 = p0.nx * stageW; const y0 = p0.ny * stageH;
      const x1 = p1.nx * stageW; const y1 = p1.ny * stageH;
      const u = (elapsedSec * 0.85) % 1;
      const cx = THREE.MathUtils.lerp(x0, x1, Math.min(1, u * 1.3));
      const cy = THREE.MathUtils.lerp(y0, y1, Math.min(1, u * 1.3));

      fxCtx.save();
      fxCtx.strokeStyle = 'rgba(255, 232, 108, 0.85)';
      fxCtx.lineWidth = 3.5;
      fxCtx.setLineDash([7, 7]);
      fxCtx.lineDashOffset = -elapsedSec * 55;
      fxCtx.beginPath();
      fxCtx.moveTo(x0, y0);
      fxCtx.lineTo(x1, y1);
      fxCtx.stroke();
      fxCtx.setLineDash([]);

      fxCtx.fillStyle = '#fff9c4';
      fxCtx.strokeStyle = '#ff9818';
      fxCtx.lineWidth = 3;
      fxCtx.beginPath();
      fxCtx.arc(cx, cy, u > 0.78 ? 14 : 9, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.stroke();
      fxCtx.restore();
    }
  }

  // Clash / Bomb Rings
  for (let i = clashRings2D.length - 1; i >= 0; i--) {
    const r = clashRings2D[i];
    r.life -= dt * 3.2;
    if (r.life <= 0) { clashRings2D.splice(i, 1); continue; }
    fxCtx.save();
    fxCtx.globalAlpha = r.life;
    fxCtx.strokeStyle = r.color;
    fxCtx.lineWidth = 4.5 * r.life;
    fxCtx.beginPath();
    fxCtx.arc(r.x, r.y, 12 + (1 - r.life) * 52, 0, Math.PI * 2);
    fxCtx.stroke();
    fxCtx.restore();
  }

  // Snappy Micro Score & Steal Pops
  for (let i = floatingPops.length - 1; i >= 0; i--) {
    const f = floatingPops[i];
    f.age += dt;
    f.life -= dt * 1.25;
    if (f.life <= 0) { floatingPops.splice(i, 1); continue; }
    f.y -= dt * 46;
    const pop = f.age < 0.12 ? 0.55 + (f.age / 0.12) * 0.65 : Math.max(1.0, 1.2 - (f.age - 0.12) * 1.4);
    fxCtx.save();
    fxCtx.translate(f.x, f.y);
    fxCtx.scale(pop * f.scale, pop * f.scale);
    fxCtx.globalAlpha = Math.min(1, f.life * 1.6);
    fxCtx.textAlign = 'center';
    fxCtx.textBaseline = 'middle';
    fxCtx.font = '900 18px "Segoe UI", system-ui, sans-serif';
    fxCtx.strokeStyle = 'rgba(44, 18, 56, 0.94)';
    fxCtx.lineWidth = 5;
    fxCtx.strokeText(f.text, 0, 0);
    fxCtx.fillStyle = f.color;
    fxCtx.fillText(f.text, 0, 0);
    fxCtx.restore();
  }

  // Final 5s Watermark
  if (state === 'play' && timeLeft > 0 && timeLeft <= 5.05) {
    const sec = Math.ceil(timeLeft);
    const frac = timeLeft - Math.floor(timeLeft);
    fxCtx.save();
    fxCtx.translate(stageW * 0.5, stageH * 0.44);
    fxCtx.scale(1 + frac * 0.28, 1 + frac * 0.28);
    fxCtx.globalAlpha = 0.28 + frac * 0.26;
    fxCtx.font = '900 94px "Segoe UI", system-ui, sans-serif';
    fxCtx.textAlign = 'center';
    fxCtx.textBaseline = 'middle';
    fxCtx.fillStyle = '#fff8b4';
    fxCtx.fillText(String(sec), 0, 0);
    fxCtx.restore();
  }
}

// =========================================================================
// MAIN ANIMATION LOOP
// =========================================================================
populateToyPit();

let prevNow = performance.now();
let slowFrames = 0;

function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, (now - prevNow) / 1000);
  prevNow = now;
  const elapsedSec = now / 1000;

  if (dt > 0.036) {
    slowFrames++;
    if (slowFrames > 24 && !adaptiveReduced) { adaptiveReduced = true; handleResize(); }
  } else if (slowFrames > 0) {
    slowFrames--;
  }

  if (eventBadgeTimer > 0) {
    eventBadgeTimer -= dt;
    if (eventBadgeTimer <= 0) eventBadgeEl.classList.remove('show');
  }

  let visualDt = dt;
  if (hitstopTimer > 0) {
    hitstopTimer -= dt;
    visualDt = dt * 0.14;
  }

  if (state === 'ready') {
    // Lively playful idle sway of BOTH 3D Claws over the plush mountain!
    claws[0].x = -1.6 + Math.sin(elapsedSec * 1.1) * 0.85;
    claws[0].z = Math.cos(elapsedSec * 0.9) * 0.7;
    claws[0].y = CLAW_HIGH_Y;
    claws[0].prongOpen = 0.35 + Math.sin(elapsedSec * 3.0) * 0.12;
    claws[1].x = 1.6 + Math.cos(elapsedSec * 1.2) * 0.85;
    claws[1].z = Math.sin(elapsedSec * 0.8) * 0.7;
    claws[1].y = CLAW_HIGH_Y;
    claws[1].prongOpen = 0.35 + Math.cos(elapsedSec * 3.0) * 0.12;
    stepToysPhysics(visualDt, elapsedSec);
  } else if (state === 'play') {
    timeLeft = Math.max(0, timeLeft - dt);
    const wholeSec = Math.ceil(timeLeft);
    audio.updateMusic(dt, timeLeft <= 10);

    if (wholeSec < lastWholeSec) {
      lastWholeSec = wholeSec;
      updateHUD();
      if (wholeSec === 10 && !finalRushTriggered) {
        finalRushTriggered = true;
        spawnToy('goldbear', 0, 5.1, -0.35);
        cabinet.spawnConfettiBurst(0, 4.6, -0.35, 34, 5.0);
        audio.playMagnetPower();
        showEventBadge('👑 2× RUSH!', 'rgba(232, 34, 72, 0.96)', 1.7);
      }
      if (wholeSec <= 5 && wholeSec >= 1) audio.playCountdownTick(wholeSec);
    }

    mysteryTimer -= dt;
    if (mysteryTimer <= 0) {
      mysteryTimer = 10.5;
      if (!toys.some((t) => t.kind === 'mystery')) {
        spawnToy('mystery', (Math.random() - 0.5) * 4.0, 5.0, -0.8);
      }
    }

    updateClaw(claws[0], visualDt, elapsedSec);
    updateClaw(claws[1], visualDt, elapsedSec);
    stepToysPhysics(visualDt, elapsedSec);

    if (timeLeft <= 0) {
      triggerFinish();
    }
  } else if (state === 'finish') {
    stepToysPhysics(visualDt, elapsedSec);
    finishRainTimer -= dt;
    if (finishRainTimer <= 0) {
      finishRainTimer = 1.6;
      cabinet.spawnConfettiBurst((Math.random() - 0.5) * 3.6, 4.8, 0.2, 32, 5.4);
    }
  }

  syncClawsVisual(elapsedSec);
  cabinet.update(visualDt, elapsedSec, {
    isFever: state === 'play' && timeLeft <= 10,
    isFinish: state === 'finish',
  });

  renderer.render(cabinet.scene, cabinet.camera);
  draw2DFX(dt, elapsedSec);
}

requestAnimationFrame(tick);

window.__CLAW_ROYALE__ = {
  getState: () => ({
    state,
    playMode,
    timeLeft: Number(timeLeft.toFixed(1)),
    p1Score: claws[0].score,
    p2Score: claws[1].score,
    p1Phase: claws[0].phase,
    p2Phase: claws[1].phase,
    toyCount: toys.length,
    stageW,
    stageH,
  }),
};
