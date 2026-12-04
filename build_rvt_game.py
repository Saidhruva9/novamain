# -*- coding: utf-8 -*-
"""
Rabbit vs Turtle: The Reverse Fable (Polished Builder)
- Landscape 800x480 coordinate space for widescreen / 16:9 / Fill support
- Enter / Space key handling across all phases (Title -> Select -> Preparation -> Escape -> Result)
- Clear popups between rounds
- Separate P1 Rabbit and P2 Tortoise controls
"""

import os

GAME_CODE = r'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no,viewport-fit=cover">
  <title>Rabbit vs Turtle: The Reverse Fable — NOVA</title>
  <style>
    html, body {
      margin: 0;
      height: 100%;
      padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
      box-sizing: border-box;
      background: #090b10;
      overflow: hidden;
      touch-action: none;
      user-select: none;
      -webkit-user-select: none;
      -webkit-tap-highlight-color: transparent;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    }
    #wrap {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    canvas {
      display: block;
      touch-action: none;
      outline: none;
      image-rendering: auto;
    }
  </style>
</head>
<body>
<div id="wrap"><canvas id="c"></canvas></div>

<script>
"use strict";

/* =========================================================================
   NOVA GAME BRIDGE & CONSTANTS
   ========================================================================= */
const SLUG = 'rabbit-vs-turtle';
const TITLE = 'Rabbit vs Turtle: Reverse Fable';
const W = 800, H = 480; // High-polish 16:9 Landscape virtual space
const cv = document.getElementById('c');
const ctx = cv.getContext('2d', { alpha: false });

let DPR = Math.min(window.devicePixelRatio || 1, 2);
let sc = 1, OXp = 0, OYp = 0;
let TOUCH = false;

// Audio Context & SFX
let AC = null;
function initAudio() {
  if (!AC) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) AC = new Ctx();
  }
  if (AC && AC.state === 'suspended') {
    AC.resume().catch(() => {});
  }
}
window.addEventListener('pointerdown', initAudio, { once: true });
window.addEventListener('keydown', initAudio, { once: true });

function sfx(f, d = 0.1, type = 'sine', vol = 0.1, bend = 0) {
  if (!AC) return;
  try {
    const osc = AC.createOscillator();
    const g = AC.createGain();
    const now = AC.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(f, now);
    if (bend) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f + bend), now + d);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + d);
    osc.connect(g);
    g.connect(AC.destination);
    osc.start(now);
    osc.stop(now + d);
  } catch (e) {}
}

function sfxTrap() { sfx(180, 0.15, 'sawtooth', 0.12, -80); }
function sfxShield() { sfx(480, 0.25, 'triangle', 0.15, 240); }
function sfxWisdom() { sfx(620, 0.35, 'sine', 0.12, 180); }
function sfxFake() { sfx(120, 0.4, 'square', 0.18, -60); }
function sfxWin() { sfx(520, 0.12, 'triangle', 0.15); setTimeout(() => sfx(780, 0.28, 'triangle', 0.15), 110); }

/* NOVA BRIDGE INTEGRATION */
let _novaToken = '';
window.addEventListener('message', (e) => {
  if (e.data && e.data.channel === 'nova:game-bridge') {
    if (e.data.type === 'NOVA_INIT') _novaToken = e.data.sessionToken || '';
    if (e.data.type === 'NOVA_PAUSE') pauseGame();
    if (e.data.type === 'NOVA_RESUME') resumeGame();
    if (e.data.type === 'NOVA_RESTART') resetMatch();
  }
});

function postBridge(type, payload = {}) {
  try {
    if (window.parent !== window) {
      window.parent.postMessage({
        channel: 'nova:game-bridge',
        version: '1.0.0',
        type,
        gameId: SLUG,
        sessionToken: _novaToken,
        timestamp: Date.now(),
        payload
      }, '*');
      if (type === 'SCORE_UPDATED' || type === 'GAME_COMPLETED') {
        window.parent.postMessage({ type: 'nova-score', game: SLUG, score: payload.score || 0 }, '*');
      }
    }
  } catch (e) {}
}

/* =========================================================================
   CANVAS RESIZING & VIEWPORT CALCULATION
   ========================================================================= */
function fit() {
  const pw = window.innerWidth;
  const ph = window.innerHeight;
  const scale = Math.min(pw / W, ph / H);
  const rw = Math.round(W * scale);
  const rh = Math.round(H * scale);

  cv.width = Math.round(rw * DPR);
  cv.height = Math.round(rh * DPR);
  cv.style.width = rw + 'px';
  cv.style.height = rh + 'px';

  sc = scale * DPR;
  OXp = Math.round((pw - rw) / 2 * DPR);
  OYp = Math.round((ph - rh) / 2 * DPR);
}
window.addEventListener('resize', fit);
fit();

/* =========================================================================
   PARTICLE & FLOATING POPUP SYSTEM
   ========================================================================= */
const PMAX = 120;
const PP = Array.from({ length: PMAX }, () => ({ a: 0, x: 0, y: 0, vx: 0, vy: 0, l: 0, ml: 1, c: '#fff', s: 4 }));
let pi = 0;
function burst(x, y, c, n = 16, s = 220) {
  for (let i = 0; i < n; i++) {
    const p = PP[pi]; pi = (pi + 1) % PMAX;
    const a = Math.random() * 6.283;
    const v = Math.random() * s;
    p.a = 1; p.x = x; p.y = y;
    p.vx = Math.cos(a) * v;
    p.vy = Math.sin(a) * v - 30;
    p.l = p.ml = 0.4 + Math.random() * 0.45;
    p.c = c; p.s = 3 + Math.random() * 4;
  }
}

const POPS = Array.from({ length: 25 }, () => ({ a: 0, s: '', x: 0, y: 0, c: '#fff', l: 1, sz: 18 }));
let popi = 0;
function pop(s, x, y, c = '#fff', sz = 18) {
  const p = POPS[popi]; popi = (popi + 1) % POPS.length;
  p.a = 1; p.s = s; p.x = Math.max(90, Math.min(W - 90, x)); p.y = y; p.c = c; p.l = 1; p.sz = sz;
}

let shake = 0, flashA = 0, flashC = '#fff';
function flash(c = '#fff', a = 0.4) { flashC = c; flashA = a; }

/* =========================================================================
   ENVIRONMENTS / COURSES
   ========================================================================= */
const ENVIRONMENTS = [
  {
    id: 'forest',
    name: 'Green Forest Trail',
    sub: 'Winding woodland path with ancient roots and sneaky berry bushes.',
    bgTop: '#1b4332', bgBot: '#081c15',
    trackColor: '#2d6a4f', trackBorder: '#52b788',
    laneLines: '#74c69d',
    trackLength: 2600,
    prepTime: 25,
    budget: 180,
    obstacles: [
      { x: 480, lane: 0, type: 'bush' },
      { x: 860, lane: 2, type: 'rock' },
      { x: 1350, lane: 1, type: 'log' },
      { x: 1850, lane: 0, type: 'rock' },
      { x: 2200, lane: 2, type: 'bush' }
    ]
  },
  {
    id: 'jungle',
    name: 'Dangerous Jungle',
    sub: 'Humid, overgrown swamp where thick mud and vines conceal traps.',
    bgTop: '#132a13', bgBot: '#061006',
    trackColor: '#31572c', trackBorder: '#4f772d',
    laneLines: '#90a955',
    trackLength: 3000,
    prepTime: 28,
    budget: 210,
    obstacles: [
      { x: 420, lane: 1, type: 'vine' },
      { x: 920, lane: 0, type: 'swamp' },
      { x: 1400, lane: 2, type: 'swamp' },
      { x: 1950, lane: 1, type: 'rock' },
      { x: 2450, lane: 0, type: 'vine' }
    ]
  },
  {
    id: 'mountain',
    name: 'Rocky Mountain Path',
    sub: 'Steep gravel ridges with bouncing boulders and sheer dropoffs.',
    bgTop: '#2b2d42', bgBot: '#14141e',
    trackColor: '#4a4e69', trackBorder: '#9a8c98',
    laneLines: '#c9ada7',
    trackLength: 3200,
    prepTime: 30,
    budget: 230,
    obstacles: [
      { x: 500, lane: 2, type: 'rock' },
      { x: 1100, lane: 0, type: 'chasm' },
      { x: 1650, lane: 1, type: 'rock' },
      { x: 2150, lane: 2, type: 'rock' },
      { x: 2700, lane: 0, type: 'chasm' }
    ]
  },
  {
    id: 'maze',
    name: "Rabbit's Secret Maze",
    sub: 'The mastermind’s home turf: countless split pathways and tricky signs.',
    bgTop: '#3c096c', bgBot: '#10002b',
    trackColor: '#5a189a', trackBorder: '#9d4edd',
    laneLines: '#e0aaff',
    trackLength: 3400,
    prepTime: 32,
    budget: 260,
    obstacles: [
      { x: 550, lane: 1, type: 'sign' },
      { x: 1050, lane: 0, type: 'sign' },
      { x: 1550, lane: 2, type: 'sign' },
      { x: 2100, lane: 1, type: 'sign' },
      { x: 2750, lane: 0, type: 'sign' }
    ]
  }
];

/* =========================================================================
   TRAP CATALOG
   ========================================================================= */
const TRAPS_DEF = [
  { id: 'banana', name: 'Banana Peel', icon: '🍌', cost: 15, desc: 'Slips Tortoise for 1.6s', color: '#ffdd00' },
  { id: 'mud', name: 'Sticky Mud', icon: '🟤', cost: 25, desc: 'Slows down Tortoise by 65%', color: '#7f4f24' },
  { id: 'pitfall', name: 'Pitfall Hole', icon: '🕳️', cost: 35, desc: 'Traps inside & -1 Heart', color: '#1a1a1a' },
  { id: 'spring', name: 'Spring Trap', icon: '🌀', cost: 30, desc: 'Launches Tortoise backward 180m', color: '#00b4d8' },
  { id: 'boulder', name: 'Rolling Boulder', icon: '🪨', cost: 45, desc: 'Moving obstacle, deals 1 Heart damage', color: '#6c757d' },
  { id: 'fake_finish', name: 'Fake Finish Line', icon: '🏁❌', cost: 60, limit: 2, desc: 'Fools Tortoise into false victory', color: '#e63946' },
  { id: 'carrot_bomb', name: 'Decoy Carrot Bomb', icon: '🥕💥', cost: 40, desc: 'Inverts steering controls for 2.5s', color: '#fb8500' }
];

/* =========================================================================
   TRACK LANES & GEOMETRY (LANDSCAPE 800x480)
   ========================================================================= */
const LANES = [220, 280, 340]; // 3 Lanes: 0=Top, 1=Center, 2=Bottom
const TRACK_TOP = 180, TRACK_BOT = 380;

/* =========================================================================
   GAME STATE & VARIABLES
   ========================================================================= */
let gameState = 'TITLE';
let gameMode = '2P'; // '2P', '1P_TORTOISE', '1P_RABBIT'
let currentEnvIdx = 0;
let seriesScore = { rabbit: 0, tortoise: 0 };
let roundNum = 1;

let prepTimeRemaining = 25;
let prepCursorX = 400;
let prepSelectedTrapIdx = 0;
let rabbitBudget = 180;
let placedTraps = [];

// Tortoise State
let Tu = {
  x: 80, lane: 1, y: LANES[1], targetY: LANES[1],
  baseSpeed: 210, speed: 210, hearts: 3, maxHearts: 3,
  shieldActive: false, shieldTimer: 0, shieldCooldown: 0,
  wisdomActive: false, wisdomTimer: 0, wisdomCooldown: 0,
  dashActive: false, dashTimer: 0, dashCooldown: 0,
  slipTimer: 0, mudTimer: 0, stunTimer: 0, confuseTimer: 0,
  hop: 0, trapsAvoided: 0, trapsHit: 0, fakeGoalsExposed: 0,
  isJumping: false, jumpZ: 0, jumpV: 0
};

// Rabbit State
let R = {
  x: 420, lane: 1, y: LANES[1], targetY: LANES[1],
  energy: 100, maxEnergy: 100,
  liveBoulders: []
};

let camX = 0;
let courseFinishX = 2600;
let matchResult = null;
let runStartTime = 0;
let runDuration = 0;

/* =========================================================================
   KEYBOARD & POINTER INPUT
   ========================================================================= */
const keys = {};
const keyHit = {};
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  keys[e.code] = true;
  keyHit[e.code] = true;
});
window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

let pointerPos = { x: 0, y: 0, isDown: false, tapped: false };
function updatePointer(e) {
  const rect = cv.getBoundingClientRect();
  const clientX = e.clientX ?? (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
  const clientY = e.clientY ?? (e.touches && e.touches[0] ? e.touches[0].clientY : 0);
  pointerPos.x = (clientX - rect.left) * DPR / sc;
  pointerPos.y = (clientY - rect.top) * DPR / sc;
}
cv.addEventListener('pointerdown', (e) => {
  TOUCH = e.pointerType === 'touch';
  pointerPos.isDown = true;
  pointerPos.tapped = true;
  updatePointer(e);
  initAudio();
});
cv.addEventListener('pointermove', updatePointer);
window.addEventListener('pointerup', () => { pointerPos.isDown = false; });

/* =========================================================================
   MATCH INITIALIZATION & RESET
   ========================================================================= */
function startNewMatch(envIdx = 0) {
  currentEnvIdx = envIdx % ENVIRONMENTS.length;
  const env = ENVIRONMENTS[currentEnvIdx];
  courseFinishX = env.trackLength;
  rabbitBudget = env.budget;
  prepTimeRemaining = env.prepTime;
  prepCursorX = 400;
  placedTraps = [];
  POPS.forEach(p => p.a = 0);

  // Innate course obstacles
  env.obstacles.forEach((ob, idx) => {
    placedTraps.push({
      id: 'env_ob_' + idx,
      type: ob.type,
      x: ob.x,
      lane: ob.lane,
      isEnv: true,
      triggered: false
    });
  });

  // Reset Tortoise
  Tu.x = 80; Tu.lane = 1; Tu.y = LANES[1]; Tu.targetY = LANES[1];
  Tu.hearts = 3; Tu.speed = Tu.baseSpeed;
  Tu.shieldActive = false; Tu.shieldTimer = 0; Tu.shieldCooldown = 0;
  Tu.wisdomActive = false; Tu.wisdomTimer = 0; Tu.wisdomCooldown = 0;
  Tu.dashActive = false; Tu.dashTimer = 0; Tu.dashCooldown = 0;
  Tu.slipTimer = 0; Tu.mudTimer = 0; Tu.stunTimer = 0; Tu.confuseTimer = 0;
  Tu.hop = 0; Tu.jumpZ = 0; Tu.jumpV = 0; Tu.isJumping = false;
  Tu.trapsAvoided = 0; Tu.trapsHit = 0; Tu.fakeGoalsExposed = 0;

  // Reset Rabbit
  R.x = 420; R.lane = 1; R.y = LANES[1]; R.targetY = LANES[1];
  R.energy = 100; R.liveBoulders = [];

  camX = 0;
  matchResult = null;

  if (gameMode === '1P_TORTOISE') {
    generateRabbitAiTraps();
    gameState = 'ESCAPE_RUN';
    runStartTime = Date.now();
    postBridge('GAME_STARTED', { mode: gameMode, round: roundNum });
  } else {
    gameState = 'PREPARATION';
    postBridge('GAME_STARTED', { mode: gameMode, round: roundNum, phase: 'PREPARATION' });
  }
}

function generateRabbitAiTraps() {
  const env = ENVIRONMENTS[currentEnvIdx];
  let budget = env.budget;
  let nextX = 350;

  const fakeX1 = Math.floor(env.trackLength * 0.45);
  const fakeX2 = Math.floor(env.trackLength * 0.78);
  placedTraps.push({ id: 'trap_fake_1', type: 'fake_finish', x: fakeX1, lane: -1, cost: 60, triggered: false });
  budget -= 60;

  if (budget >= 60) {
    placedTraps.push({ id: 'trap_fake_2', type: 'fake_finish', x: fakeX2, lane: -1, cost: 60, triggered: false });
    budget -= 60;
  }

  while (budget >= 20 && nextX < env.trackLength - 200) {
    nextX += Math.floor(180 + Math.random() * 220);
    const eligible = TRAPS_DEF.filter(t => t.id !== 'fake_finish' && t.cost <= budget);
    if (!eligible.length) break;
    const choice = eligible[Math.floor(Math.random() * eligible.length)];
    const lane = Math.floor(Math.random() * 3);
    placedTraps.push({
      id: 'trap_ai_' + placedTraps.length,
      type: choice.id,
      x: nextX,
      lane: lane,
      cost: choice.cost,
      triggered: false
    });
    budget -= choice.cost;
  }
}

function finishPreparationPhase() {
  gameState = 'ESCAPE_RUN';
  runStartTime = Date.now();
  flash('#fffae6', 0.4);
  sfx(440, 0.1, 'triangle');
  setTimeout(() => sfx(660, 0.2, 'triangle'), 80);
  pop('RACE STARTED! SURVIVE THE TRAPS! 🏁', W / 2, 140, '#74c69d', 20);
}

function pauseGame() {
  if (gameState === 'ESCAPE_RUN' || gameState === 'PREPARATION') {
    gameState = 'PAUSED';
    postBridge('GAME_PAUSED');
  }
}

function resumeGame() {
  if (gameState === 'PAUSED') {
    gameState = 'ESCAPE_RUN';
    postBridge('GAME_RESUMED');
  }
}

function resetMatch() {
  startNewMatch(currentEnvIdx);
}

/* =========================================================================
   UPDATE LOGIC
   ========================================================================= */
let T = 0;
let lastTime = 0;

function update(dt) {
  T += dt;

  if (shake > 0) shake = Math.max(0, shake - dt * 25);
  if (flashA > 0) flashA = Math.max(0, flashA - dt * 2.0);

  // TITLE SCREEN
  if (gameState === 'TITLE') {
    if (keyHit.Space || keyHit.Enter || pointerPos.tapped) {
      gameState = 'SELECT';
      keyHit.Space = false; keyHit.Enter = false; pointerPos.tapped = false;
      sfx(520, 0.1, 'triangle');
    }
    return;
  }

  // SELECT MODE
  if (gameState === 'SELECT') {
    if (keyHit.Digit1 || keyHit.Numpad1) { gameMode = '2P'; startNewMatch(0); }
    else if (keyHit.Digit2 || keyHit.Numpad2) { gameMode = '1P_TORTOISE'; startNewMatch(0); }
    else if (keyHit.Digit3 || keyHit.Numpad3) { gameMode = '1P_RABBIT'; startNewMatch(0); }
    else if (pointerPos.tapped) {
      if (pointerPos.y > 150 && pointerPos.y < 230) { gameMode = '2P'; startNewMatch(0); }
      else if (pointerPos.y >= 240 && pointerPos.y < 320) { gameMode = '1P_TORTOISE'; startNewMatch(0); }
      else if (pointerPos.y >= 330 && pointerPos.y < 410) { gameMode = '1P_RABBIT'; startNewMatch(0); }
      pointerPos.tapped = false;
    }
    return;
  }

  // PREPARATION PHASE (RABBIT ARCHITECT)
  if (gameState === 'PREPARATION') {
    prepTimeRemaining -= dt;
    if (prepTimeRemaining <= 0 || keyHit.Enter || keyHit.NumpadEnter) {
      finishPreparationPhase();
      return;
    }

    if (keys.ArrowRight || keys.KeyD) prepCursorX = Math.min(courseFinishX - 100, prepCursorX + 600 * dt);
    if (keys.ArrowLeft || keys.KeyA) prepCursorX = Math.max(200, prepCursorX - 600 * dt);

    if (keyHit.Digit1) prepSelectedTrapIdx = 0;
    if (keyHit.Digit2) prepSelectedTrapIdx = 1;
    if (keyHit.Digit3) prepSelectedTrapIdx = 2;
    if (keyHit.Digit4) prepSelectedTrapIdx = 3;
    if (keyHit.Digit5) prepSelectedTrapIdx = 4;
    if (keyHit.Digit6) prepSelectedTrapIdx = 5;
    if (keyHit.Digit7) prepSelectedTrapIdx = 6;
    if (keyHit.KeyQ) prepSelectedTrapIdx = (prepSelectedTrapIdx - 1 + TRAPS_DEF.length) % TRAPS_DEF.length;
    if (keyHit.KeyE) prepSelectedTrapIdx = (prepSelectedTrapIdx + 1) % TRAPS_DEF.length;

    const selTrap = TRAPS_DEF[prepSelectedTrapIdx];
    const tryPlace = (lane) => {
      if (rabbitBudget < selTrap.cost) {
        pop('NOT ENOUGH BUDGET! ⚡', W / 2, 140, '#ff4d4d', 16);
        sfx(160, 0.1, 'sawtooth');
        return;
      }
      if (selTrap.limit) {
        const existing = placedTraps.filter(t => t.type === selTrap.id).length;
        if (existing >= selTrap.limit) {
          pop('LIMIT REACHED FOR THIS TRAP! 🚫', W / 2, 140, '#ff9900', 16);
          return;
        }
      }

      rabbitBudget -= selTrap.cost;
      placedTraps.push({
        id: 'trap_' + Date.now() + '_' + Math.random(),
        type: selTrap.id,
        x: Math.round(prepCursorX),
        lane: selTrap.id === 'fake_finish' ? -1 : lane,
        cost: selTrap.cost,
        triggered: false
      });

      sfxTrap();
      pop(selTrap.name + ' PLACED! ' + selTrap.icon, W / 2, 160, selTrap.color, 18);
      burst(W / 2, 170, selTrap.color, 12, 140);
    };

    if (keyHit.KeyJ) tryPlace(0);
    if (keyHit.KeyK) tryPlace(1);
    if (keyHit.KeyL) tryPlace(2);
    if (keyHit.Space) tryPlace(1);

    if (pointerPos.tapped) {
      if (pointerPos.y > 410) {
        // Bottom trap picker
        const slotW = W / TRAPS_DEF.length;
        const clickedIdx = Math.floor(pointerPos.x / slotW);
        if (clickedIdx >= 0 && clickedIdx < TRAPS_DEF.length) {
          prepSelectedTrapIdx = clickedIdx;
          sfx(400, 0.05, 'triangle');
        }
      } else if (pointerPos.y > TRACK_TOP && pointerPos.y < TRACK_BOT) {
        const lane = pointerPos.y < LANES[0] + 30 ? 0 : (pointerPos.y < LANES[1] + 30 ? 1 : 2);
        tryPlace(lane);
      } else if (pointerPos.y < 60 && pointerPos.x > W - 150) {
        finishPreparationPhase();
      }
      pointerPos.tapped = false;
    }

    camX = prepCursorX - W / 2;
    return;
  }

  // ESCAPE RUN PHASE
  if (gameState === 'ESCAPE_RUN') {
    runDuration = (Date.now() - runStartTime) / 1000;

    // Cooldown timers
    if (Tu.shieldCooldown > 0) Tu.shieldCooldown = Math.max(0, Tu.shieldCooldown - dt);
    if (Tu.wisdomCooldown > 0) Tu.wisdomCooldown = Math.max(0, Tu.wisdomCooldown - dt);
    if (Tu.dashCooldown > 0) Tu.dashCooldown = Math.max(0, Tu.dashCooldown - dt);

    if (Tu.shieldTimer > 0) {
      Tu.shieldTimer = Math.max(0, Tu.shieldTimer - dt);
      if (Tu.shieldTimer === 0) Tu.shieldActive = false;
    }
    if (Tu.wisdomTimer > 0) {
      Tu.wisdomTimer = Math.max(0, Tu.wisdomTimer - dt);
      if (Tu.wisdomTimer === 0) Tu.wisdomActive = false;
    }
    if (Tu.dashTimer > 0) {
      Tu.dashTimer = Math.max(0, Tu.dashTimer - dt);
      if (Tu.dashTimer === 0) Tu.dashActive = false;
    }

    if (Tu.slipTimer > 0) Tu.slipTimer = Math.max(0, Tu.slipTimer - dt);
    if (Tu.mudTimer > 0) Tu.mudTimer = Math.max(0, Tu.mudTimer - dt);
    if (Tu.stunTimer > 0) Tu.stunTimer = Math.max(0, Tu.stunTimer - dt);
    if (Tu.confuseTimer > 0) Tu.confuseTimer = Math.max(0, Tu.confuseTimer - dt);

    // Jump Physics
    if (Tu.isJumping) {
      Tu.jumpZ += Tu.jumpV * dt;
      Tu.jumpV -= 1100 * dt;
      if (Tu.jumpZ <= 0) {
        Tu.jumpZ = 0;
        Tu.jumpV = 0;
        Tu.isJumping = false;
      }
    }

    // Tortoise Controls
    let moveUp = keyHit.KeyW || (gameMode === '1P_TORTOISE' && keyHit.ArrowUp);
    let moveDown = keyHit.KeyS || (gameMode === '1P_TORTOISE' && keyHit.ArrowDown);
    let moveRight = keys.KeyD || (gameMode === '1P_TORTOISE' && keys.ArrowRight);
    let moveLeft = keys.KeyA || (gameMode === '1P_TORTOISE' && keys.ArrowLeft);

    if (Tu.confuseTimer > 0) {
      const tmp = moveUp; moveUp = moveDown; moveDown = tmp;
    }

    if (Tu.stunTimer <= 0) {
      if (moveUp && Tu.lane > 0) { Tu.lane--; sfx(340, 0.05, 'sine'); }
      if (moveDown && Tu.lane < 2) { Tu.lane++; sfx(290, 0.05, 'sine'); }

      if ((keyHit.Space || keyHit.KeyV) && !Tu.isJumping) {
        Tu.isJumping = true;
        Tu.jumpV = 360;
        sfx(480, 0.08, 'triangle');
      }

      if ((keyHit.ShiftLeft || keyHit.ShiftRight || keyHit.KeyQ) && Tu.shieldCooldown <= 0) {
        Tu.shieldActive = true;
        Tu.shieldTimer = 1.6;
        Tu.shieldCooldown = 4.0;
        sfxShield();
        pop('SHELL SHIELD! 🛡️', Tu.x - camX, Tu.y - 30, '#00b4d8', 18);
        burst(Tu.x - camX, Tu.y, '#00b4d8', 14, 120);
      }

      if ((keyHit.KeyE || keyHit.KeyC) && Tu.wisdomCooldown <= 0) {
        Tu.wisdomActive = true;
        Tu.wisdomTimer = 3.2;
        Tu.wisdomCooldown = 6.0;
        sfxWisdom();
        flash('#fffae6', 0.25);
        pop('WISDOM SENSE! 👁️✨', Tu.x - camX, Tu.y - 30, '#ffd166', 18);
      }

      if (keyHit.KeyF && Tu.dashCooldown <= 0) {
        Tu.dashActive = true;
        Tu.dashTimer = 0.6;
        Tu.dashCooldown = 3.5;
        sfx(600, 0.18, 'sawtooth', 0.15, 200);
        pop('NITRO DASH! 🚀', Tu.x - camX, Tu.y - 30, '#06d6a0', 18);
        burst(Tu.x - camX, Tu.y, '#06d6a0', 16, 180);
      }
    }

    let targetSpeed = Tu.baseSpeed;
    if (moveRight) targetSpeed += 60;
    if (moveLeft) targetSpeed -= 70;
    if (Tu.dashActive) targetSpeed += 240;
    if (Tu.mudTimer > 0) targetSpeed *= 0.35;
    if (Tu.slipTimer > 0) targetSpeed *= 0.55;
    if (Tu.stunTimer > 0) targetSpeed = 0;

    Tu.speed += (targetSpeed - Tu.speed) * Math.min(1, dt * 6);
    Tu.x += Tu.speed * dt;

    Tu.targetY = LANES[Tu.lane];
    Tu.y += (Tu.targetY - Tu.y) * Math.min(1, dt * 14);

    // Rabbit Live Harasser
    if (gameMode === '2P' || gameMode === '1P_RABBIT') {
      if (keyHit.KeyI && R.lane > 0) R.lane--;
      if (keyHit.KeyK && R.lane < 2) R.lane++;
      if (keys.KeyL) R.x += 220 * dt;
      if (keys.KeyJ) R.x -= 160 * dt;

      if (keyHit.KeyU && R.energy >= 40) {
        R.energy -= 40;
        R.liveBoulders.push({ x: R.x, lane: R.lane, speed: 280 });
        sfx(140, 0.3, 'sawtooth');
        pop('BOULDER RELEASED! 🪨', R.x - camX, LANES[R.lane] - 25, '#cccccc', 16);
      }
    } else {
      const desiredX = Tu.x + 320 + Math.sin(T * 2) * 60;
      R.x += (desiredX - R.x) * Math.min(1, dt * 5);
      R.lane = Tu.lane;
      if (Tu.x > courseFinishX * 0.4 && R.liveBoulders.length === 0 && Math.random() < dt * 0.4) {
        R.liveBoulders.push({ x: R.x, lane: R.lane, speed: 260 });
        sfx(140, 0.3, 'sawtooth');
        pop('BOULDER INCOMING! 🪨', R.x - camX, LANES[R.lane] - 25, '#ff4d4d', 16);
      }
    }

    R.targetY = LANES[R.lane];
    R.y += (R.targetY - R.y) * Math.min(1, dt * 12);
    R.energy = Math.min(R.maxEnergy, R.energy + dt * 8);

    // Rolling boulders collision
    for (let i = R.liveBoulders.length - 1; i >= 0; i--) {
      const b = R.liveBoulders[i];
      b.x -= b.speed * dt;
      if (Math.abs(b.x - Tu.x) < 45 && b.lane === Tu.lane && Tu.jumpZ < 20) {
        if (Tu.shieldActive) {
          pop('SHIELD DEFLECTED! 🛡️', Tu.x - camX, Tu.y - 30, '#00b4d8', 18);
          sfxShield();
          burst(Tu.x - camX, Tu.y, '#00b4d8', 16, 140);
        } else {
          Tu.hearts--;
          Tu.stunTimer = 1.0;
          shake = 16;
          flash('#e63946', 0.5);
          sfx(100, 0.4, 'sawtooth');
          pop('CRUSHED BY BOULDER! -1 ❤️', Tu.x - camX, Tu.y - 30, '#e63946', 20);
        }
        R.liveBoulders.splice(i, 1);
        continue;
      }
      if (b.x < Tu.x - 300) {
        R.liveBoulders.splice(i, 1);
        Tu.trapsAvoided++;
      }
    }

    // Trap collision
    for (const tr of placedTraps) {
      if (tr.triggered) continue;
      const dx = tr.x - Tu.x;
      if (Math.abs(dx) < 40) {
        if (tr.lane === -1 || tr.lane === Tu.lane) {
          if (Tu.jumpZ > 24 && (tr.type === 'banana' || tr.type === 'mud' || tr.type === 'pitfall')) {
            pop('JUMPED OVER! 🦘', Tu.x - camX, Tu.y - 40, '#06d6a0', 16);
            Tu.trapsAvoided++;
            tr.triggered = true;
            continue;
          }

          if (Tu.shieldActive && tr.type !== 'fake_finish') {
            pop('SHIELD BLOCKED TRAP! 🛡️', Tu.x - camX, Tu.y - 30, '#00b4d8', 18);
            burst(Tu.x - camX, Tu.y, '#00b4d8', 14, 110);
            sfxShield();
            Tu.trapsAvoided++;
            tr.triggered = true;
            continue;
          }

          tr.triggered = true;
          Tu.trapsHit++;

          if (tr.type === 'banana') {
            Tu.slipTimer = 1.6;
            sfx(360, 0.25, 'sine', 0.1, -180);
            pop('WHOOPS! SLIPPED! 🍌', Tu.x - camX, Tu.y - 30, '#ffdd00', 18);
            burst(Tu.x - camX, Tu.y, '#ffdd00', 12, 100);
          } else if (tr.type === 'mud') {
            Tu.mudTimer = 2.4;
            sfx(120, 0.3, 'sawtooth');
            pop('STUCK IN MUD! 🟤', Tu.x - camX, Tu.y - 30, '#7f4f24', 18);
            burst(Tu.x - camX, Tu.y, '#7f4f24', 14, 100);
          } else if (tr.type === 'pitfall') {
            Tu.stunTimer = 1.8;
            Tu.hearts--;
            shake = 14;
            flash('#e63946', 0.4);
            sfx(90, 0.4, 'square');
            pop('FELL IN PIT! -1 ❤️', Tu.x - camX, Tu.y - 30, '#e63946', 20);
          } else if (tr.type === 'spring') {
            Tu.x = Math.max(50, Tu.x - 200);
            Tu.stunTimer = 0.8;
            shake = 12;
            sfx(400, 0.25, 'sine', 0.15, 300);
            pop('BOING! LAUNCHED BACK! 🌀', Tu.x - camX, Tu.y - 30, '#00b4d8', 18);
          } else if (tr.type === 'carrot_bomb') {
            Tu.confuseTimer = 2.5;
            sfx(200, 0.3, 'sawtooth');
            pop('CONTROLS INVERTED! 🥕💥', Tu.x - camX, Tu.y - 40, '#fb8500', 18);
            burst(Tu.x - camX, Tu.y, '#fb8500', 16, 160);
          } else if (tr.type === 'fake_finish') {
            if (Tu.wisdomActive) {
              Tu.fakeGoalsExposed++;
              Tu.trapsAvoided++;
              sfxWin();
              pop('DECEPTION EXPOSED! 🏁❌', Tu.x - camX, Tu.y - 45, '#ffd166', 22);
              burst(Tu.x - camX, LANES[1], '#ffd166', 20, 180);
            } else {
              Tu.stunTimer = 2.6;
              Tu.hearts--;
              shake = 20;
              flash('#e63946', 0.6);
              sfxFake();
              pop('HA! FAKE FINISH LINE! 🏁❌😂', Tu.x - camX, LANES[1] - 60, '#e63946', 24);
              burst(Tu.x - camX, LANES[1], '#e63946', 26, 220);
            }
          }
        }
      }
    }

    // Win / Loss checking
    if (Tu.hearts <= 0) {
      seriesScore.rabbit++;
      matchResult = {
        winner: 'rabbit',
        title: 'RABBIT MASTERMIND WINS! 🐇👑',
        desc: 'The Tortoise succumbed to the traps, pits, and devious trickery!',
        stats: {
          distance: Math.floor(Tu.x) + 'm',
          trapsTriggered: Tu.trapsHit,
          time: runDuration.toFixed(1) + 's'
        }
      };
      gameState = 'RESULT';
      postBridge('GAME_COMPLETED', { winner: 'rabbit', score: seriesScore.rabbit });
      sfx(160, 0.5, 'sawtooth');
    } else if (Tu.x >= courseFinishX) {
      seriesScore.tortoise++;
      const finalScore = Math.floor(Tu.hearts * 1000 + Tu.trapsAvoided * 250 - runDuration * 10);
      matchResult = {
        winner: 'tortoise',
        title: 'TORTOISE SURVIVOR WINS! 🐢🏆',
        desc: 'Outsmarted the Rabbit, dodged fake finish lines and reached the REAL goal!',
        stats: {
          finalScore: Math.max(100, finalScore),
          trapsAvoided: Tu.trapsAvoided,
          fakeGoalsExposed: Tu.fakeGoalsExposed,
          heartsLeft: Tu.hearts,
          time: runDuration.toFixed(1) + 's'
        }
      };
      gameState = 'RESULT';
      postBridge('SCORE_UPDATED', { score: finalScore });
      postBridge('GAME_COMPLETED', { winner: 'tortoise', score: finalScore });
      sfxWin();
    }

    camX = Tu.x - 220;
    return;
  }

  // RESULT SCREEN
  if (gameState === 'RESULT') {
    if (keyHit.Space || keyHit.Enter || keyHit.KeyR || pointerPos.tapped) {
      keyHit.Space = false; keyHit.Enter = false; keyHit.KeyR = false; pointerPos.tapped = false;
      startNewMatch(currentEnvIdx + 1);
    }
  }
}

/* =========================================================================
   RENDERING
   ========================================================================= */
function draw() {
  const env = ENVIRONMENTS[currentEnvIdx];

  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, env.bgTop);
  bgGrad.addColorStop(1, env.bgBot);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Background scenic hills
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let i = 0; i < 7; i++) {
    const hx = ((i * 240 - camX * 0.2) % (W + 400)) - 120;
    ctx.beginPath();
    ctx.arc(hx, 180, 140, 0, Math.PI, true);
    ctx.fill();
  }

  // Track & Lanes
  ctx.fillStyle = env.trackColor;
  ctx.fillRect(0, TRACK_TOP, W, TRACK_BOT - TRACK_TOP);

  ctx.strokeStyle = env.trackBorder;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, TRACK_TOP); ctx.lineTo(W, TRACK_TOP);
  ctx.moveTo(0, TRACK_BOT); ctx.lineTo(W, TRACK_BOT);
  ctx.stroke();

  ctx.strokeStyle = env.laneLines;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([16, 16]);
  ctx.lineDashOffset = -camX;
  ctx.beginPath();
  ctx.moveTo(0, 250); ctx.lineTo(W, 250);
  ctx.moveTo(0, 310); ctx.lineTo(W, 310);
  ctx.stroke();
  ctx.setLineDash([]);

  // Traps
  for (const tr of placedTraps) {
    const sx = tr.x - camX;
    if (sx < -100 || sx > W + 100) continue;

    if (tr.type === 'fake_finish') {
      ctx.save();
      ctx.translate(sx, TRACK_TOP - 30);
      ctx.fillStyle = '#ff3333';
      ctx.fillRect(-8, 0, 14, TRACK_BOT - TRACK_TOP + 30);
      ctx.fillRect(8, 0, 14, TRACK_BOT - TRACK_TOP + 30);

      ctx.fillStyle = '#111';
      ctx.fillRect(-28, 0, 70, 42);
      ctx.fillStyle = '#fff';
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 4; c++) {
          if ((r + c) % 2 === 0) ctx.fillRect(-28 + c * 17.5, r * 21, 17.5, 21);
        }
      }

      if (Tu.wisdomActive) {
        ctx.fillStyle = '#ff0000';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⚠️ FAKE GOAL! ⚠️', 7, -8);
      } else {
        ctx.fillStyle = '#ffbb00';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('FINISH (?)', 7, -6);
      }
      ctx.restore();
    } else {
      const sy = LANES[tr.lane];
      ctx.save();
      ctx.translate(sx, sy);
      if (tr.triggered) ctx.globalAlpha = 0.35;

      const tDef = TRAPS_DEF.find(t => t.id === tr.type);
      ctx.font = '24px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tDef ? tDef.icon : '⚠️', 0, 0);

      if (Tu.wisdomActive) {
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Rolling Boulders
  for (const b of R.liveBoulders) {
    const sx = b.x - camX;
    const sy = LANES[b.lane];
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-T * 8);
    ctx.fillStyle = '#6c757d';
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#495057';
    ctx.fillRect(-8, -8, 16, 16);
    ctx.restore();
  }

  // REAL FINISH LINE
  const realGoalSx = courseFinishX - camX;
  if (realGoalSx > -150 && realGoalSx < W + 150) {
    ctx.save();
    ctx.translate(realGoalSx, TRACK_TOP - 40);
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(-10, 0, 20, TRACK_BOT - TRACK_TOP + 40);

    ctx.fillStyle = '#222';
    ctx.fillRect(-35, 0, 90, 48);
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🏆 REAL FINISH 🏆', 10, 30);
    for (let c = 0; c < 5; c++) {
      ctx.fillStyle = c % 2 === 0 ? '#ffd700' : '#ffffff';
      ctx.fillRect(-35 + c * 18, 40, 18, 12);
    }
    ctx.restore();
  }

  // Tortoise Character
  if (gameState === 'ESCAPE_RUN' || gameState === 'RESULT') {
    const sx = Tu.x - camX;
    const sy = Tu.y - Tu.jumpZ;

    ctx.save();
    ctx.translate(sx, sy);

    if (Tu.shieldActive) {
      ctx.fillStyle = 'rgba(0, 180, 216, 0.35)';
      ctx.strokeStyle = '#00b4d8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (Tu.wisdomActive) {
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 36 + Math.sin(T * 8) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, Tu.jumpZ + 10, 18, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2a9d8f';
    ctx.beginPath();
    ctx.arc(14, -2, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#264653';
    ctx.fillRect(-12, 6, 7, 7);
    ctx.fillRect(6, 6, 7, 7);

    ctx.fillStyle = '#e76f51';
    ctx.beginPath();
    ctx.arc(0, 0, 15, Math.PI, 0, false);
    ctx.fill();
    ctx.strokeStyle = '#f4a261';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.restore();
  }

  // Rabbit Character
  if (gameState === 'ESCAPE_RUN' || gameState === 'PREPARATION') {
    const rx = (gameState === 'PREPARATION' ? prepCursorX : R.x) - camX;
    const ry = (gameState === 'PREPARATION' ? LANES[1] : R.y);

    ctx.save();
    ctx.translate(rx, ry);

    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8f9fa';
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(-5, -20 + Math.sin(T * 6) * 2, 3.5, 12, -0.2, 0, Math.PI * 2);
    ctx.ellipse(5, -20 - Math.sin(T * 6) * 2, 3.5, 12, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffb3c1';
    ctx.beginPath();
    ctx.ellipse(-5, -20, 2, 8, -0.2, 0, Math.PI * 2);
    ctx.ellipse(5, -20, 2, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '14px sans-serif';
    ctx.fillText('🪤', -14, -4);

    ctx.restore();
  }

  // Floating Particles
  for (let i = 0; i < PMAX; i++) {
    const p = PP[i];
    if (!p.a) continue;
    ctx.globalAlpha = p.l / p.ml;
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Floating Popups
  for (const p of POPS) {
    if (!p.a) continue;
    ctx.globalAlpha = p.l;
    ctx.font = 'bold ' + p.sz + 'px sans-serif';
    ctx.fillStyle = p.c;
    ctx.textAlign = 'center';
    ctx.fillText(p.s, p.x, p.y);
  }
  ctx.globalAlpha = 1;

  if (flashA > 0) {
    ctx.fillStyle = flashC;
    ctx.globalAlpha = flashA;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }

  drawHud();
}

/* =========================================================================
   HUD DRAWING
   ========================================================================= */
function drawHud() {
  const env = ENVIRONMENTS[currentEnvIdx];

  // TITLE SCREEN
  if (gameState === 'TITLE') {
    ctx.fillStyle = 'rgba(9, 11, 16, 0.88)';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RABBIT vs TURTLE', W / 2, 130);

    ctx.fillStyle = '#06d6a0';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('THE REVERSE FABLE 🏁🔄', W / 2, 168);

    ctx.fillStyle = '#e0e1dd';
    ctx.font = '14px sans-serif';
    ctx.fillText('Aesop lied! Rabbit plants fake goals & traps.', W / 2, 210);
    ctx.fillText('Tortoise must survive, dodge, and reach the REAL finish line!', W / 2, 234);

    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(W / 2 - 130, 280, 260, 52, 14) : ctx.rect(W / 2 - 130, 280, 260, 52);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('CHOOSE GAME MODE [SPACE]', W / 2, 312);

    ctx.fillStyle = '#8d99ae';
    ctx.font = '12px sans-serif';
    ctx.fillText('2-Player Local Asymmetric Battle + Solo Practice Modes', W / 2, 365);
    return;
  }

  // MODE SELECT SCREEN
  if (gameState === 'SELECT') {
    ctx.fillStyle = 'rgba(9, 11, 16, 0.92)';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SELECT GAMEPLAY MODE', W / 2, 80);

    const drawCard = (y, num, title, sub, color) => {
      ctx.fillStyle = '#1b263b';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(80, y, W - 160, 68, 12) : ctx.rect(80, y, W - 160, 68);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(num + '. ' + title, 105, y + 28);

      ctx.fillStyle = '#ced4da';
      ctx.font = '12px sans-serif';
      ctx.fillText(sub, 105, y + 50);
    };

    drawCard(130, '1', '2-PLAYER ASYMMETRIC DUEL', 'P1 Rabbit Trapper vs P2 Tortoise Survivor', '#ffd166');
    drawCard(220, '2', 'SOLO: PLAY AS TORTOISE', 'Survive against an AI Rabbit Mastermind', '#06d6a0');
    drawCard(310, '3', 'SOLO: PLAY AS RABBIT', 'Lay devious traps and stop an AI Tortoise', '#e63946');

    ctx.fillStyle = '#8d99ae';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Press [1], [2], [3] or tap a card to start', W / 2, 420);
    return;
  }

  // PREPARATION PHASE
  if (gameState === 'PREPARATION') {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(0, 0, W, 70);

    ctx.fillStyle = '#e63946';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('PHASE 1: RABBIT TRAP PREPARATION', 20, 26);

    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('BUDGET: ' + rabbitBudget + ' ⚡', 20, 52);

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('TIME: ' + Math.ceil(prepTimeRemaining) + 's ⏱️', W - 160, 42);

    ctx.fillStyle = '#06d6a0';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(W - 145, 14, 125, 42, 8) : ctx.rect(W - 145, 14, 125, 42);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('READY [ENTER]', W - 82, 39);

    // Bottom Trap Picker
    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.fillRect(0, 400, W, 80);

    const slotW = W / TRAPS_DEF.length;
    TRAPS_DEF.forEach((tr, idx) => {
      const isSel = idx === prepSelectedTrapIdx;
      const x = idx * slotW;
      if (isSel) {
        ctx.fillStyle = 'rgba(230, 57, 70, 0.35)';
        ctx.fillRect(x, 400, slotW, 80);
        ctx.strokeStyle = '#e63946';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(x, 400, slotW, 80);
      }
      ctx.font = '20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(tr.icon, x + slotW / 2, 428);
      ctx.fillStyle = isSel ? '#ffd166' : '#ced4da';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(tr.cost + '⚡ [' + (idx + 1) + ']', x + slotW / 2, 455);
    });

    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 72, W, 28);
    ctx.fillStyle = '#fff';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Scroll: [A]/[D] | Place: [J]=Top, [K]=Mid, [L]=Bot Lane | Or Click Track!', W / 2, 90);
    return;
  }

  // ESCAPE RUN HUD
  if (gameState === 'ESCAPE_RUN') {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(0, 0, W, 65);

    ctx.fillStyle = '#e63946';
    ctx.font = '18px sans-serif';
    ctx.textAlign = 'left';
    let heartStr = '';
    for (let i = 0; i < Tu.maxHearts; i++) heartStr += (i < Tu.hearts ? '❤️ ' : '🖤 ');
    ctx.fillText(heartStr, 20, 26);

    const progress = Math.min(1, Tu.x / courseFinishX);
    ctx.fillStyle = '#333';
    ctx.fillRect(20, 36, 360, 10);
    ctx.fillStyle = '#06d6a0';
    ctx.fillRect(20, 36, 360 * progress, 10);

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(Math.floor(Tu.x) + 'm / ' + courseFinishX + 'm', 22, 58);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('DUEL: 🐇 ' + seriesScore.rabbit + ' - ' + seriesScore.tortoise + ' 🐢', W - 20, 28);

    // Ability cooldown badges at bottom left
    const drawAbility = (x, icon, key, cd, active) => {
      ctx.fillStyle = active ? '#06d6a0' : (cd > 0 ? '#495057' : '#1b263b');
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(x, H - 54, 46, 46, 8) : ctx.rect(x, H - 54, 46, 46);
      ctx.fill();
      ctx.strokeStyle = active ? '#fff' : '#6c757d';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = '18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(icon, x + 23, H - 28);
      ctx.font = 'bold 9px sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText(cd > 0 ? Math.ceil(cd) + 's' : key, x + 23, H - 14);
    };

    drawAbility(16, '🛡️', 'SHIFT', Tu.shieldCooldown, Tu.shieldActive);
    drawAbility(68, '👁️', 'E', Tu.wisdomCooldown, Tu.wisdomActive);
    drawAbility(120, '🚀', 'F', Tu.dashCooldown, Tu.dashActive);

    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('[P] Pause | [R] Restart', W - 16, H - 20);
  }

  // RESULT SCREEN
  if (gameState === 'RESULT' && matchResult) {
    ctx.fillStyle = 'rgba(9, 11, 16, 0.94)';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = matchResult.winner === 'tortoise' ? '#06d6a0' : '#e63946';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(matchResult.title, W / 2, 110);

    ctx.fillStyle = '#e0e1dd';
    ctx.font = '14px sans-serif';
    ctx.fillText(matchResult.desc, W / 2, 142);

    ctx.fillStyle = '#1b263b';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(W / 2 - 180, 165, 360, 140, 10) : ctx.rect(W / 2 - 180, 165, 360, 140);
    ctx.fill();

    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('MATCH STATISTICS', W / 2, 192);

    ctx.fillStyle = '#ced4da';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    let sy = 222;
    for (const [k, v] of Object.entries(matchResult.stats)) {
      ctx.fillText(k.toUpperCase() + ':', W / 2 - 140, sy);
      ctx.fillText('' + v, W / 2 + 70, sy);
      sy += 22;
    }

    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(W / 2 - 120, 335, 240, 48, 12) : ctx.rect(W / 2 - 120, 335, 240, 48);
    ctx.fill();

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NEXT ROUND / REMATCH', W / 2, 365);

    ctx.fillStyle = '#8d99ae';
    ctx.font = '12px sans-serif';
    ctx.fillText('Press [SPACE], [R] or Tap to continue', W / 2, 410);
  }
}

/* =========================================================================
   MAIN LOOP
   ========================================================================= */
function frame(now) {
  if (!lastTime) lastTime = now;
  const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;

  update(dt);
  draw();

  pointerPos.tapped = false;
  for (const k in keyHit) keyHit[k] = false;

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__nova = {
  resetMatch, pauseGame, resumeGame,
  get state() { return gameState; },
  get mode() { return gameMode; }
};
postBridge('GAME_READY');
</script>
</body>
</html>
'''

target_paths = [
    r'c:\Users\SAI DHRUVA\Downloads\mobgame\nova-portal\public\games\rabbit-vs-turtle\index.html',
    r'c:\Users\SAI DHRUVA\Downloads\mobgame\nova-portal\src\games\rabbit-vs-turtle\index.html'
]

for p in target_paths:
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8') as f:
        f.write(GAME_CODE.strip())
    print(f"Successfully generated: {p} ({len(GAME_CODE)} bytes)")
