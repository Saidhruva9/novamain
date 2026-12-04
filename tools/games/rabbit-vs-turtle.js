// META|Rabbit vs Turtle: Reverse Fable|Aesop lied! Rabbit plants fake finish lines & traps! Tortoise shields & seeks the REAL goal.|2-Player Duel or 1P Solo mode. Choose your side!|#7be04a
"use strict";

/* =========================================================================
   RABBIT VS TURTLE: THE REVERSE FABLE (2-PLAYER & SOLO MODE)
   Opposite of the classic tale:
   The Rabbit is a frantic saboteur placing Fake Finish Lines, Mud, Spikes & Boulders.
   The Tortoise must survive, weave lanes, use Shell Shield & Wisdom Sense to win!
   ========================================================================= */

const LANES = [520, 605, 690]; // 3 Lanes: Top, Middle, Bottom
const TRACK_TOP = 460, TRACK_BOT = 740;

// Game Modes: '2p' (Duel), '1p_turtle' (Solo Tortoise), '1p_rabbit' (Solo Rabbit)
let gameMode = '2p'; 
let p1Role = 'turtle'; // 'turtle' or 'rabbit'
let round = 1;
let roundDist = 1800;

// Tortoise State
let Tu = {
  x: 0,
  lane: 1,
  y: LANES[1],
  targetY: LANES[1],
  v: 180,
  baseV: 180,
  hearts: 3,
  maxHearts: 3,
  shieldT: 0,
  shieldCd: 0,
  wisdomT: 0,
  wisdomCd: 0,
  mudT: 0,
  stunT: 0,
  hop: 0,
  f: 0,
  sq: 0
};

// Rabbit State (The Trapper)
let R = {
  x: 350,
  lane: 1,
  y: LANES[1],
  targetY: LANES[1],
  v: 190,
  energy: 100,
  maxEnergy: 100,
  tauntT: 0,
  tauntMsg: '',
  sweatT: 0,
  hop: 0,
  f: 0,
  sq: 0
};

// Hazards / Objects
let hazards = [];
let particles = [];
let camX = 0;
let matchWinner = null;
let roundTime = 60;
let timeRemaining = 60;
let aiTimer = 0;
let nextFakeDist = 500;

// Sound effects wrapper
function sfxFanfare() {
  sfx(440, .1, 'triangle', .08);
  setTimeout(() => sfx(554, .1, 'triangle', .08), 90);
  setTimeout(() => sfx(659, .12, 'triangle', .09), 180);
  setTimeout(() => sfx(880, .3, 'triangle', .1), 270);
}
function sfxBamboozle() {
  sfx(380, .15, 'sawtooth', .09, 120);
  setTimeout(() => sfx(280, .18, 'sawtooth', .1, 90), 120);
  setTimeout(() => sfx(180, .35, 'sawtooth', .12, 50), 260);
}
function sfxShield() {
  sfx(600, .06, 'sine', .07, 1200);
  setTimeout(() => sfx(900, .12, 'triangle', .08), 50);
}
function sfxWisdom() {
  sfx(880, .08, 'sine', .06, 1760);
  setTimeout(() => sfx(1320, .15, 'sine', .06), 70);
}
function sfxTrap() {
  sfx(160, .12, 'square', .09, 60);
}
function sfxMud() {
  sfx(220, .1, 'sine', .07, 140);
  setTimeout(() => sfx(180, .12, 'sine', .08, 90), 60);
}
function sfxDrop() {
  sfx(480, .06, 'triangle', .06, 240);
}

// Background Caches
const SKY = () => bake('rvt2-sky', (x) => {
  const g = x.createLinearGradient(0, 0, 0, 480);
  g.addColorStop(0, '#2d7df8');
  g.addColorStop(0.5, '#7ec6ff');
  g.addColorStop(1, '#c9ecff');
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  glow(350, 100, 130, '#fff4b8', 0.85);
  x.fillStyle = '#fff9d4';
  x.beginPath();
  x.arc(350, 100, 32, 0, 7);
  x.fill();
});

const MOUNTAINS = () => cache('rvt2-mtn', 900, 200, (x) => {
  x.fillStyle = '#78a2d4';
  x.beginPath();
  x.moveTo(0, 200);
  for (let i = 0; i <= 9; i++) {
    x.lineTo(i * 100 + 50, 40 + (i * 47 % 70));
    x.lineTo(i * 100 + 100, 200);
  }
  x.fill();
  x.fillStyle = '#ebf5ff';
  for (let i = 0; i < 9; i++) {
    const px = i * 100 + 50, py = 40 + (i * 47 % 70);
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px - 16, py + 24);
    x.lineTo(px + 16, py + 24);
    x.fill();
  }
});

const HILLS = () => cache('rvt2-hills', 900, 180, (x) => {
  const g = x.createLinearGradient(0, 0, 0, 180);
  g.addColorStop(0, '#66c944');
  g.addColorStop(1, '#2f8228');
  x.fillStyle = g;
  x.beginPath();
  x.moveTo(0, 180);
  for (let i = 0; i <= 900; i += 12) {
    x.lineTo(i, 50 + Math.sin(i / 900 * 6.283 * 3) * 26 + Math.sin(i / 900 * 6.283 * 7) * 9);
  }
  x.lineTo(900, 180);
  x.fill();
  for (let i = 0; i < 15; i++) {
    const tx = i * 60 + 20, ty = 50 + Math.sin(tx / 900 * 6.283 * 3) * 26;
    x.fillStyle = '#256c20';
    x.beginPath();
    x.arc(tx, ty - 14, 15, 0, 7);
    x.arc(tx + 12, ty - 20, 13, 0, 7);
    x.fill();
    x.fillStyle = '#44aa32';
    x.beginPath();
    x.arc(tx + 6, ty - 20, 7, 0, 7);
    x.fill();
  }
});

const DIRT_TRACK = () => cache('rvt2-track', 600, 310, (x) => {
  const g = x.createLinearGradient(0, 0, 0, 310);
  g.addColorStop(0, '#d9a35e');
  g.addColorStop(0.5, '#c58d4a');
  g.addColorStop(1, '#a87132');
  x.fillStyle = g;
  x.fillRect(0, 0, 600, 310);
  
  // Track Borders & Fences
  x.fillStyle = '#8f5c22';
  x.fillRect(0, 0, 600, 8);
  x.fillRect(0, 302, 600, 8);
  
  // Lane Dividers (Dashed)
  x.fillStyle = 'rgba(255,255,255,0.45)';
  for (let i = 0; i < 600; i += 50) {
    x.fillRect(i, 80, 26, 4);  // Divider 1
    x.fillRect(i, 170, 26, 4); // Divider 2
  }
  
  // Dirt pebbles
  x.fillStyle = 'rgba(90,50,20,0.2)';
  for (let i = 0; i < 90; i++) {
    x.beginPath();
    x.ellipse((i * 89) % 600, 10 + (i * 53) % 290, 3 + (i % 3), 2, 0, 0, 7);
    x.fill();
  }
});

const SHELL = () => cache('rvt2-shell', 72, 34, (x) => {
  const g = x.createLinearGradient(0, 0, 0, 34);
  g.addColorStop(0, '#d9944a');
  g.addColorStop(0.6, '#9b5d25');
  g.addColorStop(1, '#663914');
  x.fillStyle = g;
  x.strokeStyle = '#1b3414';
  x.lineWidth = 3;
  x.beginPath();
  x.ellipse(36, 32, 34, 28, 0, Math.PI, 0);
  x.closePath();
  x.fill();
  x.stroke();
  x.fillStyle = '#f2bc6a';
  for (const [px, py] of [[20, 20], [36, 12], [52, 20]]) {
    x.beginPath();
    x.arc(px, py, 6.5, 0, 7);
    x.fill();
    x.strokeStyle = '#663914';
    x.lineWidth = 1.5;
    x.stroke();
  }
  x.fillStyle = '#aa7134';
  x.fillRect(3, 29, 66, 5);
});

const GRASS = () => cache('rvt2-grass', 600, 60, (x) => {
  for (let i = 0; i < 600; i += 7) {
    x.fillStyle = i % 14 ? '#3f9a34' : '#58b844';
    x.beginPath();
    x.moveTo(i, 60);
    x.quadraticCurveTo(i + 3, 30 - (i * 13 % 22), i + 6 + (i % 5), 18 + (i * 7 % 20));
    x.lineTo(i + 8, 60);
    x.fill();
  }
  for (let i = 0; i < 10; i++) {
    x.fillStyle = ['#ffd23b', '#fff', '#ff7aa8'][i % 3];
    x.beginPath();
    x.arc(i * 61 + 15, 34 + (i * 17 % 12), 4, 0, 7);
    x.fill();
  }
});

// Reset Function
function resetRound() {
  roundDist = 1600 + (round - 1) * 600;
  timeRemaining = 60 + (round - 1) * 10;
  
  Tu.x = 80;
  Tu.lane = 1;
  Tu.targetY = LANES[1];
  Tu.y = LANES[1];
  Tu.v = Tu.baseV;
  Tu.hearts = 3;
  Tu.shieldT = 0;
  Tu.shieldCd = 0;
  Tu.wisdomT = 0;
  Tu.wisdomCd = 0;
  Tu.mudT = 0;
  Tu.stunT = 0;
  Tu.hop = 0;
  Tu.sq = 0;
  
  R.x = 420;
  R.lane = 1;
  R.targetY = LANES[1];
  R.y = LANES[1];
  R.energy = 100;
  R.tauntT = 0;
  R.tauntMsg = '';
  R.sweatT = 0;
  R.hop = 0;
  R.sq = 0;

  hazards = [];
  camX = 0;
  matchWinner = null;
  aiTimer = 0;
  nextFakeDist = 450 + rnd(50, 150);

  // Pre-seed a few natural road obstacles/clovers
  for (let d = 300; d < roundDist - 250; d += rnd(280, 420)) {
    const l = Math.floor(rnd(0, 3));
    if (Math.random() < 0.35) {
      hazards.push({ type: 'clover', x: d, lane: l });
    }
  }
}

// Rabbit Trap Placement Helper
function rabbitDropTrap(type) {
  let cost = 20;
  if (type === 'spike') cost = 35;
  if (type === 'fake') cost = 50;
  if (type === 'boulder') cost = 40;

  if (R.energy < cost) {
    sfx(150, 0.08, 'sawtooth', 0.05);
    pop('NEED ENERGY! ⚡', R.x - camX, R.y - 50, '#ffcc00', 16);
    return false;
  }

  R.energy -= cost;
  R.hop = 12;
  sfxDrop();

  const spawnX = R.x;
  const lane = R.lane;

  if (type === 'mud') {
    hazards.push({ type: 'mud', x: spawnX, lane });
    R.tauntMsg = 'SLIPPERY! 🟤';
    R.tauntT = 1.6;
    burst(spawnX - camX, LANES[lane] + 10, '#8b5a2b', 12, 120);
    pop('MUD DROPPED!', spawnX - camX, LANES[lane] - 30, '#d2a679', 18);
  } else if (type === 'spike') {
    hazards.push({ type: 'spike', x: spawnX, lane });
    R.tauntMsg = 'WATCH OUT! 🪤';
    R.tauntT = 1.6;
    burst(spawnX - camX, LANES[lane] + 10, '#a6a6a6', 10, 140);
    pop('SPIKES SET!', spawnX - camX, LANES[lane] - 30, '#ff6666', 18);
  } else if (type === 'fake') {
    hazards.push({ type: 'fake', x: spawnX + 80, lane: -1 }); // Spans arch
    R.tauntMsg = 'HEHE FAKE GOAL! 🏁';
    R.tauntT = 2.2;
    burst(spawnX + 80 - camX, LANES[1], '#ffd23b', 18, 160);
    pop('FAKE FINISH PLACED! 🏁❌', spawnX + 80 - camX, LANES[1] - 80, '#ff4444', 20);
  } else if (type === 'boulder') {
    hazards.push({ type: 'boulder', x: spawnX, lane, vx: -130 });
    R.tauntMsg = 'HEADS UP! 🪨';
    R.tauntT = 1.6;
    burst(spawnX - camX, LANES[lane], '#888', 12, 140);
    pop('BOULDER ROLLING! 🪨', spawnX - camX, LANES[lane] - 30, '#cccccc', 18);
  }

  return true;
}

// Tortoise Abilities
function tortoiseUseShield() {
  if (Tu.shieldCd > 0) return;
  Tu.shieldT = 1.5;
  Tu.shieldCd = 3.8;
  sfxShield();
  pop('SHELL SHIELD! 🛡️', Tu.x - camX, Tu.y - 50, '#4da6ff', 22);
  burst(Tu.x - camX, Tu.y, '#66ccff', 20, 180);
}

function tortoiseUseWisdom() {
  if (Tu.wisdomCd > 0) return;
  Tu.wisdomT = 3.5;
  Tu.wisdomCd = 6.5;
  sfxWisdom();
  flash('#fffae6', 0.25);
  pop('WISDOM SENSE! 👁️', Tu.x - camX, Tu.y - 50, '#ffd700', 22);
}

// Global Game Object for Engine Loop
const G = {
  init() {
    round = 1;
    resetRound();
  },

  idle(dt) {
    camX += 45 * dt;
    Tu.f += dt * 3;
    R.f += dt * 6;
  },

  update(dt) {
    if (matchWinner) return;

    timeRemaining -= dt;
    if (timeRemaining <= 0) {
      over('TIME EXPIRED! RABBIT WINS!');
      return;
    }

    // Cooldowns & Timers
    if (Tu.shieldT > 0) Tu.shieldT = Math.max(0, Tu.shieldT - dt);
    if (Tu.shieldCd > 0) Tu.shieldCd = Math.max(0, Tu.shieldCd - dt);
    if (Tu.wisdomT > 0) Tu.wisdomT = Math.max(0, Tu.wisdomT - dt);
    if (Tu.wisdomCd > 0) Tu.wisdomCd = Math.max(0, Tu.wisdomCd - dt);
    if (Tu.mudT > 0) Tu.mudT = Math.max(0, Tu.mudT - dt);
    if (Tu.stunT > 0) Tu.stunT = Math.max(0, Tu.stunT - dt);
    if (R.tauntT > 0) R.tauntT = Math.max(0, R.tauntT - dt);
    if (R.sweatT > 0) R.sweatT = Math.max(0, R.sweatT - dt);

    // Rabbit Energy Regen
    R.energy = Math.min(R.maxEnergy, R.energy + 16 * dt);

    // -------------------------------------------------------------
    // INPUT HANDLING
    // -------------------------------------------------------------
    
    // Tortoise Controls (P1 in 2P, or Player in 1P Tortoise)
    if (gameMode === '2p' || gameMode === '1p_turtle') {
      if (Tu.stunT <= 0) {
        if (keyHit.KeyW || (gameMode === '1p_turtle' && keyHit.ArrowUp)) {
          if (Tu.lane > 0) { Tu.lane--; Tu.hop = 8; sfx(350, .04, 'sine'); }
        }
        if (keyHit.KeyS || (gameMode === '1p_turtle' && keyHit.ArrowDown)) {
          if (Tu.lane < 2) { Tu.lane++; Tu.hop = 8; sfx(320, .04, 'sine'); }
        }

        // Speed adjustment
        let targetSpeed = Tu.baseV;
        if (K.KeyD || (gameMode === '1p_turtle' && K.ArrowRight)) targetSpeed = 250;
        if (K.KeyA || (gameMode === '1p_turtle' && K.ArrowLeft)) targetSpeed = 100;
        if (Tu.mudT > 0) targetSpeed *= 0.35; // Mud slow
        Tu.v += (targetSpeed - Tu.v) * Math.min(1, dt * 7);

        // Abilities
        if (keyHit.Space || keyHit.KeyQ) tortoiseUseShield();
        if (keyHit.KeyE || keyHit.KeyF) tortoiseUseWisdom();
      }
    }

    // Rabbit Controls (P2 in 2P, or Player in 1P Rabbit)
    if (gameMode === '2p' || gameMode === '1p_rabbit') {
      // Lane Movement
      if (keyHit.ArrowUp || (gameMode === '1p_rabbit' && keyHit.KeyW)) {
        if (R.lane > 0) { R.lane--; R.hop = 10; sfx(480, .04, 'triangle'); }
      }
      if (keyHit.ArrowDown || (gameMode === '1p_rabbit' && keyHit.KeyS)) {
        if (R.lane < 2) { R.lane++; R.hop = 10; sfx(440, .04, 'triangle'); }
      }

      // Distance adjustment relative to turtle
      if (K.ArrowRight || (gameMode === '1p_rabbit' && K.KeyD)) R.x += 180 * dt;
      if (K.ArrowLeft || (gameMode === '1p_rabbit' && K.KeyA)) R.x -= 120 * dt;

      // Trap Hotkeys
      if (keyHit.Digit1 || keyHit.KeyJ || keyHit.KeyU) rabbitDropTrap('mud');
      if (keyHit.Digit2 || keyHit.KeyK || keyHit.KeyI) rabbitDropTrap('spike');
      if (keyHit.Digit3 || keyHit.KeyL || keyHit.KeyO) rabbitDropTrap('fake');
      if (keyHit.Digit4 || keyHit.Semicolon || keyHit.KeyP || keyHit.Enter) rabbitDropTrap('boulder');
    }

    // -------------------------------------------------------------
    // AI BEHAVIORS
    // -------------------------------------------------------------
    
    // AI Rabbit (when Solo as Tortoise)
    if (gameMode === '1p_turtle') {
      aiTimer += dt;
      // Stay ahead of tortoise
      const desiredX = Tu.x + 240 + Math.sin(T * 1.5) * 60;
      R.x += (desiredX - R.x) * Math.min(1, dt * 4);

      // AI Lane tracking: match tortoise lane or cut off
      if (aiTimer > 1.2) {
        aiTimer = 0;
        if (Math.random() < 0.65) R.lane = Tu.lane;
        else R.lane = Math.floor(rnd(0, 3));

        // Periodic Fake Finish Line ambush
        if (Tu.x >= nextFakeDist && R.energy >= 50) {
          rabbitDropTrap('fake');
          nextFakeDist += rnd(450, 650);
        } else if (R.energy >= 35 && Math.random() < 0.5) {
          rabbitDropTrap(Math.random() < 0.5 ? 'spike' : 'mud');
        } else if (R.energy >= 40 && Math.random() < 0.25) {
          rabbitDropTrap('boulder');
        }
      }
    }

    // AI Tortoise (when Solo as Rabbit)
    if (gameMode === '1p_rabbit') {
      Tu.v = Tu.baseV * (Tu.mudT > 0 ? 0.35 : 1);
      
      // AI Tortoise lane dodging
      for (const h of hazards) {
        if (h.x > Tu.x && h.x - Tu.x < 150 && h.lane === Tu.lane) {
          // Hazard in path! Try to dodge
          if (Tu.lane === 1) Tu.lane = Math.random() < 0.5 ? 0 : 2;
          else Tu.lane = 1;

          // Or use shield if close
          if (h.x - Tu.x < 70 && Math.random() < 0.7) {
            tortoiseUseShield();
          }
          break;
        }
      }
    }

    // -------------------------------------------------------------
    // PHYSICS & MOVEMENT
    // -------------------------------------------------------------
    
    // Tortoise Movement
    if (Tu.stunT <= 0) {
      Tu.x += Tu.v * dt;
      Tu.f += Tu.v * dt * 0.04;
    } else {
      Tu.x += Tu.v * 0.2 * dt;
      Tu.f += dt * 10;
    }
    Tu.targetY = LANES[Tu.lane];
    Tu.y += (Tu.targetY - Tu.y) * Math.min(1, dt * 14);
    Tu.hop = Math.max(0, Tu.hop - dt * 25);

    // Rabbit Movement
    // Keep rabbit in bounds ahead of turtle
    R.x = clamp(R.x, Tu.x + 110, Tu.x + 360);
    R.targetY = LANES[R.lane];
    R.y += (R.targetY - R.y) * Math.min(1, dt * 14);
    R.hop = Math.max(0, R.hop - dt * 25);
    R.f += dt * 12;

    // Camera tracks between Tortoise and Rabbit smoothly
    const targetCam = Tu.x - 90;
    camX += (targetCam - camX) * Math.min(1, dt * 6);

    // -------------------------------------------------------------
    // HAZARD INTERACTIONS & COLLISIONS
    // -------------------------------------------------------------
    for (let i = hazards.length - 1; i >= 0; i--) {
      const h = hazards[i];

      // Move dynamic hazards (like rolling boulders)
      if (h.vx) {
        h.x += h.vx * dt;
      }

      // Check collision with Tortoise
      const dx = Math.abs(h.x - Tu.x);
      const sameLane = (h.lane === -1) || (h.lane === Tu.lane);

      if (dx < 42 && sameLane) {
        // --- 1. CLOVER (POWERUP) ---
        if (h.type === 'clover') {
          hazards.splice(i, 1);
          Tu.hearts = Math.min(Tu.maxHearts, Tu.hearts + 1);
          score += 100;
          sfx(880, .15, 'triangle');
          pop('+1 HEART! ❤️', Tu.x - camX, Tu.y - 50, '#ff4d6d', 20);
          burst(Tu.x - camX, Tu.y, '#33ff77', 16, 160);
          continue;
        }

        // --- 2. MUD PIT ---
        if (h.type === 'mud') {
          if (Tu.shieldT > 0) {
            pop('MUD CLEARED! 🛡️', Tu.x - camX, Tu.y - 40, '#66ccff', 16);
          } else {
            Tu.mudT = 2.4;
            sfxMud();
            burst(Tu.x - camX, Tu.y + 10, '#734d26', 10, 100);
            pop('SQUELCH! MUD! 🐌', Tu.x - camX, Tu.y - 45, '#d9a066', 18);
          }
          hazards.splice(i, 1);
          continue;
        }

        // --- 3. SPIKE TRAP ---
        if (h.type === 'spike') {
          hazards.splice(i, 1);
          if (Tu.shieldT > 0) {
            sfxShield();
            score += 75;
            pop('DEFLECTED! 🛡️ +75', Tu.x - camX, Tu.y - 45, '#4da6ff', 20);
            burst(Tu.x - camX, Tu.y, '#fff', 14, 180);
          } else {
            sfxTrap();
            Tu.hearts--;
            Tu.stunT = 0.8;
            shake = 10;
            flash('#ff2b44', 0.35);
            pop('OUCH! -1 ❤️', Tu.x - camX, Tu.y - 45, '#ff3344', 22);
            burst(Tu.x - camX, Tu.y, '#ff4444', 16, 190);
            if (Tu.hearts <= 0) {
              over('TORTOISE OUT OF HEARTS! RABBIT WINS!');
              return;
            }
          }
          continue;
        }

        // --- 4. ROLLING BOULDER ---
        if (h.type === 'boulder') {
          hazards.splice(i, 1);
          if (Tu.shieldT > 0) {
            sfxShield();
            pop('BOULDER SMASHED! 🛡️', Tu.x - camX, Tu.y - 45, '#4da6ff', 20);
            burst(Tu.x - camX, Tu.y, '#bbb', 16, 200);
          } else {
            sfxTrap();
            Tu.hearts--;
            Tu.stunT = 0.9;
            Tu.x = Math.max(0, Tu.x - 60);
            shake = 12;
            flash('#ff2b44', 0.4);
            pop('SMASHED! -1 ❤️', Tu.x - camX, Tu.y - 45, '#ff3344', 22);
            if (Tu.hearts <= 0) {
              over('TORTOISE CRUSHED! RABBIT WINS!');
              return;
            }
          }
          continue;
        }

        // --- 5. FAKE FINISH LINE (THE SIGNATURE REVERSE FABLE MECHANIC!) ---
        if (h.type === 'fake') {
          hazards.splice(i, 1);
          if (Tu.shieldT > 0) {
            // Smashed through with shield!
            sfxFanfare();
            score += 250;
            R.sweatT = 3.0;
            R.tauntMsg = 'NOOO MY TRAP! 😱';
            R.tauntT = 2.5;
            pop('FAKE SMASHED! +250 PTS! 🛡️💥', Tu.x - camX, LANES[1] - 80, '#33ff77', 24);
            burst(Tu.x - camX, LANES[1], '#ffd700', 30, 260);
          } else {
            // BAMBOOZLED! Prank horn and huge knockback!
            sfxBamboozle();
            shake = 14;
            flash('#ff66cc', 0.4);
            Tu.stunT = 1.4;
            Tu.x = Math.max(0, Tu.x - 220); // Knocked back!
            R.tauntMsg = 'BAMBOOZLED!! 🐰😂';
            R.tauntT = 3.0;
            pop('FOOLED YA! BAMBOOZLED! 😂', Tu.x - camX + 100, LANES[1] - 80, '#ff3366', 26);
            burst(Tu.x - camX + 100, LANES[1], '#ff4081', 35, 300);
          }
          continue;
        }
      }

      // Cleanup hazards far behind
      if (h.x < camX - 100) {
        hazards.splice(i, 1);
      }
    }

    // -------------------------------------------------------------
    // REAL FINISH LINE WIN CHECK
    // -------------------------------------------------------------
    score = Math.floor(Tu.x);

    if (Tu.x >= roundDist) {
      // Tortoise reached true finish!
      sfxFanfare();
      const heartBonus = Tu.hearts * 300;
      const timeBonus = Math.floor(timeRemaining) * 20;
      const roundBonus = 1000 * round;
      const totalRoundPts = roundBonus + heartBonus + timeBonus;
      score += totalRoundPts;
      
      flash('#fff6c0', 0.6);
      burst(W / 2, 400, '#ffd23b', 40, 340);
      pop('★ TRUE FINISH REACHED! ★', W / 2, 320, '#33ff77', 28);
      pop('+' + totalRoundPts + ' BONUS PTS!', W / 2, 370, '#ffd23b', 24);
      
      round++;
      resetRound();
    }
  },

  draw() {
    // 1. Sky & Sun
    blit(SKY(), 0, 0);

    // 2. Parallax Mountains & Hills
    para(MOUNTAINS(), camX * 0.15, 290);
    para(HILLS(), camX * 0.4, 330);

    // 3. Dirt Track
    para(DIRT_TRACK(), camX, TRACK_TOP);

    // 4. Distance markers on track fence
    for (let d = 200; d <= roundDist; d += 200) {
      const sx = d - camX;
      if (sx > -60 && sx < W + 60) {
        ctx.fillStyle = '#6e451b';
        ctx.fillRect(sx - 3, TRACK_TOP - 16, 6, 20);
        ctx.fillStyle = '#fff';
        ctx.fillRect(sx - 18, TRACK_TOP - 30, 36, 16);
        ctx.strokeStyle = '#6e451b';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(sx - 18, TRACK_TOP - 30, 36, 16);
        txt(d + 'm', sx, TRACK_TOP - 22, 10, '#333', 'center', 700);
      }
    }

    // 5. Draw Hazards
    for (const h of hazards) {
      const hx = h.x - camX;
      if (hx < -80 || hx > W + 80) continue;

      if (h.type === 'mud') {
        const hy = LANES[h.lane] + 16;
        ctx.fillStyle = 'rgba(77, 44, 18, 0.85)';
        ctx.beginPath();
        ctx.ellipse(hx, hy, 36, 14, 0, 0, 7);
        ctx.fill();
        ctx.fillStyle = '#3a200a';
        ctx.beginPath();
        ctx.ellipse(hx - 8, hy + 2, 22, 9, 0, 0, 7);
        ctx.fill();
        // Mud bubbles
        ctx.fillStyle = '#a67242';
        ctx.beginPath();
        ctx.arc(hx + 10, hy - 4, 3.5, 0, 7);
        ctx.arc(hx - 14, hy + 2, 2.5, 0, 7);
        ctx.fill();
        otxt('MUD', hx, hy - 16, 10, '#d9a066');
      } else if (h.type === 'spike') {
        const hy = LANES[h.lane] + 14;
        ctx.fillStyle = '#444';
        ctx.fillRect(hx - 22, hy - 2, 44, 6);
        // Spikes
        ctx.fillStyle = '#e6e6e6';
        ctx.strokeStyle = '#222';
        ctx.lineWidth = 1.5;
        for (let sp = -18; sp <= 18; sp += 9) {
          ctx.beginPath();
          ctx.moveTo(hx + sp - 4, hy);
          ctx.lineTo(hx + sp, hy - 16);
          ctx.lineTo(hx + sp + 4, hy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        otxt('TRAP', hx, hy - 22, 10, '#ff5555');
      } else if (h.type === 'boulder') {
        const hy = LANES[h.lane];
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(-T * 8);
        ctx.fillStyle = '#7a7a85';
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, 7);
        ctx.fill();
        ctx.stroke();
        // Cracks
        ctx.strokeStyle = '#444';
        ctx.beginPath();
        ctx.moveTo(-8, -8); ctx.lineTo(4, 2); ctx.lineTo(10, -6);
        ctx.stroke();
        ctx.restore();
      } else if (h.type === 'clover') {
        const hy = LANES[h.lane] + 8;
        glow(hx, hy, 28, '#33ff77', 0.6);
        txt('🍀', hx, hy - 10, 24);
      } else if (h.type === 'fake') {
        // FAKE FINISH LINE ARCH!
        const fx = h.x - camX;
        drawFinishBanner(fx, true, Tu.wisdomT > 0);
      }
    }

    // 6. Draw TRUE Finish Line at roundDist
    const realFx = roundDist - camX;
    if (realFx > -100 && realFx < W + 100) {
      drawFinishBanner(realFx, false, false);
    }

    // 7. Draw Characters
    // Tortoise
    drawTortoise(Tu.x - camX, Tu.y - Tu.hop);
    // Rabbit
    drawRabbit(R.x - camX, R.y - R.hop);

    // 8. Foreground Grass
    para(GRASS(), camX * 1.25, H - 55);
  },

  hud() {
    // -------------------------------------------------------------
    // HUD: Hearts, Progress, Energy & Ability Status
    // -------------------------------------------------------------
    
    // Top Bar Container
    ctx.fillStyle = 'rgba(12, 8, 30, 0.7)';
    rr(14, 12, W - 28, 64, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Tortoise Hearts (P1)
    txt('TORTOISE', 26, 26, 10, '#7be04a', 'left', 700);
    for (let i = 0; i < Tu.maxHearts; i++) {
      txt(i < Tu.hearts ? '❤️' : '🖤', 26 + i * 22, 48, 16, '#fff', 'left');
    }

    // Tortoise Ability Badges
    const shieldReady = Tu.shieldCd <= 0;
    ctx.fillStyle = Tu.shieldT > 0 ? '#4da6ff' : shieldReady ? '#2266aa' : '#333';
    rr(96, 36, 44, 22, 6);
    ctx.fill();
    txt('🛡️ ' + (Tu.shieldT > 0 ? Tu.shieldT.toFixed(1) : shieldReady ? 'RDY' : Math.ceil(Tu.shieldCd)), 118, 47, 9, '#fff', 'center', 700);

    const wisdomReady = Tu.wisdomCd <= 0;
    ctx.fillStyle = Tu.wisdomT > 0 ? '#ffd700' : wisdomReady ? '#b8860b' : '#333';
    rr(146, 36, 44, 22, 6);
    ctx.fill();
    txt('👁️ ' + (Tu.wisdomT > 0 ? Tu.wisdomT.toFixed(1) : wisdomReady ? 'RDY' : Math.ceil(Tu.wisdomCd)), 168, 47, 9, '#fff', 'center', 700);

    // Rabbit Energy Bar (P2)
    txt('RABBIT ENERGY', W - 26, 26, 10, '#ff9966', 'right', 700);
    const egW = 90;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    rr(W - 26 - egW, 40, egW, 14, 7);
    ctx.fill();
    const curEgW = (R.energy / R.maxEnergy) * (egW - 4);
    const egGrad = ctx.createLinearGradient(W - 24 - egW, 0, W - 24, 0);
    egGrad.addColorStop(0, '#ffcc00');
    egGrad.addColorStop(1, '#ff5500');
    ctx.fillStyle = egGrad;
    rr(W - 24 - egW, 42, curEgW, 10, 5);
    ctx.fill();
    txt('⚡ ' + Math.floor(R.energy), W - 26, 47, 9, '#fff', 'right', 700);

    // Center Timer & Round
    otxt(Math.ceil(timeRemaining) + 's', W / 2, 34, 20, timeRemaining < 10 ? '#ff3344' : '#fff');
    txt('R' + round + ' • ' + (roundDist - Math.floor(Tu.x)) + 'm left', W / 2, 54, 11, '#ffd23b', 'center', 700);

    // Bottom Track Minimap / Progress Bar
    const pbY = H - 32;
    ctx.fillStyle = 'rgba(10, 6, 28, 0.8)';
    rr(20, pbY - 10, W - 40, 22, 11);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const trackMinX = 35;
    const trackMaxX = W - 35;
    const trackLen = trackMaxX - trackMinX;

    // Show hazards on minimap
    for (const h of hazards) {
      if (h.type === 'fake') {
        const mx = trackMinX + (h.x / roundDist) * trackLen;
        ctx.fillStyle = Tu.wisdomT > 0 ? '#ff0033' : '#ffaa00';
        ctx.fillRect(mx - 2, pbY - 5, 4, 10);
      }
    }

    // Tortoise minimap icon
    const tMapX = clamp(trackMinX + (Tu.x / roundDist) * trackLen, trackMinX, trackMaxX);
    ctx.fillStyle = '#7be04a';
    ctx.beginPath();
    ctx.arc(tMapX, pbY, 6, 0, 7);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Rabbit minimap icon
    const rMapX = clamp(trackMinX + (R.x / roundDist) * trackLen, trackMinX, trackMaxX);
    ctx.fillStyle = '#ff8c00';
    ctx.beginPath();
    ctx.arc(rMapX, pbY, 5, 0, 7);
    ctx.fill();

    // Goal Flag on minimap
    txt('🏁', trackMaxX + 2, pbY, 12, '#fff', 'center');

    // On-screen Touch / Action Bar (Especially for mobile / touch players!)
    if (TOUCH || true) {
      drawTouchControls();
    }
  }
};

// -------------------------------------------------------------
// DRAW CHARACTERS & GRAPHICS
// -------------------------------------------------------------

function drawTortoise(x, y) {
  shadow(x, y + 24, 38, 0.25);
  const b = Math.sin(Tu.f) * 2;
  const inShield = Tu.shieldT > 0;

  ctx.save();
  ctx.translate(x, y);

  // If shielded, render glowing forcefield
  if (inShield) {
    const pulse = 1 + 0.08 * Math.sin(T * 15);
    glow(0, 0, 65 * pulse, '#4da6ff', 0.8);
    ctx.strokeStyle = 'rgba(100, 200, 255, 0.8)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 48 * pulse, 0, 7);
    ctx.stroke();
    // Orbiting sparks
    for (let i = 0; i < 4; i++) {
      const a = T * 6 + (i * Math.PI / 2);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 48, Math.sin(a) * 48, 3.5, 0, 7);
      ctx.fill();
    }
  }

  // If Wisdom active, render golden eye shimmer
  if (Tu.wisdomT > 0) {
    glow(25, -12, 35, '#ffd700', 0.7);
  }

  ctx.lineWidth = 3;
  ctx.strokeStyle = '#1d3a1a';
  ctx.fillStyle = '#7ed957';

  // Feet / Legs (hide if in shell!)
  if (!inShield) {
    for (const [lx, ph] of [[-20, 0], [18, Math.PI]]) {
      ctx.beginPath();
      ctx.ellipse(lx, 12 + Math.sin(Tu.f + ph) * 3, 9, 10, 0, 0, 7);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Shell
  ctx.drawImage(SHELL(), -36, -30, 72, 34);

  // Head and Face (retracts slightly if shielded)
  if (!inShield) {
    ctx.fillStyle = '#7ed957';
    ctx.beginPath();
    ctx.moveTo(26, -4);
    ctx.quadraticCurveTo(36, -6 + b, 40, -10 + b);
    ctx.lineTo(42, 4);
    ctx.quadraticCurveTo(32, 6, 24, 4);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(46, -12 + b, 15, 13, 0, 0, 7);
    ctx.fill();
    ctx.stroke();

    const mood = Tu.stunT > 0 ? 'scared' : Tu.mudT > 0 ? 'ooh' : 'happy';
    face(48, -14 + b, 0.75, mood, 1, 1.3);
  } else {
    // Cute peek from inside shell
    ctx.fillStyle = '#7ed957';
    ctx.beginPath();
    ctx.arc(26, 0, 8, 0, 7);
    ctx.fill();
    ctx.stroke();
    face(28, -2, 0.5, 'happy', 1);
  }

  ctx.restore();
}

function drawRabbit(x, y) {
  shadow(x, y + 24, 34, 0.22);
  const hp = Math.abs(Math.sin(R.f));
  const air = hp * 14;
  const ry = y - air;

  ctx.save();
  ctx.translate(x, ry);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#2a1a40';
  ctx.fillStyle = '#ffffff';

  // Tail
  ctx.beginPath();
  ctx.arc(-34, 0, 8, 0, 7);
  ctx.fill();
  ctx.stroke();

  // Body
  ctx.beginPath();
  ctx.ellipse(-6, 4, 28, 20, 0, 0, 7);
  ctx.fill();
  ctx.stroke();

  // Ears
  for (const [ex, er] of [[10, -0.35], [22, 0.15]]) {
    ctx.save();
    ctx.translate(ex, -30);
    ctx.rotate(er + Math.sin(T * 8) * 0.08);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, -14, 7, 20, 0, 0, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffb3c6';
    ctx.beginPath();
    ctx.ellipse(0, -14, 3.5, 14, 0, 0, 7);
    ctx.fill();
    ctx.restore();
  }

  // Head
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(20, -14, 17, 0, 7);
  ctx.fill();
  ctx.stroke();

  // Cheek & Nose
  ctx.fillStyle = '#ff7aa0';
  ctx.beginPath();
  ctx.arc(36, -14, 3, 0, 7);
  ctx.fill();

  // Face
  const mood = R.sweatT > 0 ? 'scared' : 'happy';
  face(22, -14, 0.9, mood, 1);

  // Legs
  const legA = Math.sin(R.f * 2) * 0.6;
  ctx.fillStyle = '#ffffff';
  ctx.save();
  ctx.translate(-14, 18);
  ctx.rotate(legA);
  ctx.beginPath();
  ctx.ellipse(0, 6, 8, 6, 0, 0, 7);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(10, 18);
  ctx.rotate(-legA);
  ctx.beginPath();
  ctx.ellipse(0, 6, 7, 5, 0, 0, 7);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Sweat Drops
  if (R.sweatT > 0) {
    ctx.fillStyle = '#66ccff';
    ctx.beginPath();
    ctx.arc(10, -42 + Math.sin(T * 12) * 4, 4, 0, 7);
    ctx.fill();
  }

  ctx.restore();

  // Taunt Speech Bubble
  if (R.tauntT > 0 && R.tauntMsg) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    rr(x - 30, ry - 75, 110, 32, 10);
    ctx.fill();
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Bubble triangle
    ctx.beginPath();
    ctx.moveTo(x + 10, ry - 43);
    ctx.lineTo(x + 15, ry - 33);
    ctx.lineTo(x + 25, ry - 43);
    ctx.fill();
    ctx.stroke();
    txt(R.tauntMsg, x + 25, ry - 59, 11, '#111', 'center', 800);
    ctx.restore();
  }
}

function drawFinishBanner(fx, isFake, isRevealedFake) {
  // Posts
  const pTop = TRACK_TOP - 75;
  const pBot = TRACK_BOT + 10;
  
  ctx.fillStyle = isFake ? '#8a5a2a' : '#d4af37';
  ctx.fillRect(fx - 6, pTop, 8, pBot - pTop);
  ctx.fillRect(fx + 30, pTop, 8, pBot - pTop);

  // Checkered Ribbon between posts across all lanes
  for (let y = pTop + 45; y < pBot - 10; y += 24) {
    for (let c = 0; c < 2; c++) {
      ctx.fillStyle = ((y / 24 | 0) + c) % 2 ? '#1a1030' : (isFake ? '#ffffff' : '#ffd700');
      ctx.fillRect((fx + c * 16) | 0, y, 16, 24);
    }
  }

  // Top Arch Header Banner
  const bw = 120;
  ctx.save();
  ctx.translate(fx + 16, pTop + 20);

  if (isRevealedFake) {
    // GLOWING WARNING RED HOLOGRAPHIC BANNER!
    glow(0, 0, 70, '#ff0033', 0.9);
    ctx.fillStyle = '#ff0033';
    rr(-bw / 2, -22, bw, 44, 10);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
    otxt('❌ FAKE LINE! ❌', 0, -2, 12, '#ffffff', '#660000');
    otxt('RABBIT TRAP!', 0, 12, 10, '#ffd23b', '#660000');
  } else if (isFake) {
    // Clever Fake Banner (Looks like the real deal!)
    ctx.fillStyle = '#ff3b5c';
    rr(-bw / 2, -18, bw, 36, 8);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    otxt('★ FINISH ★', 0, 0, 15, '#ffffff', '#440011');
    // Subtle mischievous rabbit ear watermark on fake post
    txt('🐰', 0, -26, 14);
  } else {
    // REAL GLORIOUS FINISH LINE
    glow(0, 0, 110, '#ffd700', 0.9);
    const g = ctx.createLinearGradient(-bw / 2, 0, bw / 2, 0);
    g.addColorStop(0, '#ffd700');
    g.addColorStop(0.5, '#fff6a3');
    g.addColorStop(1, '#ffaa00');
    ctx.fillStyle = g;
    rr(-bw / 2 - 10, -24, bw + 20, 48, 12);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
    otxt('🏆 REAL FINISH 🏆', 0, 0, 15, '#1a1030', '#ffffff');
    txt('🎉 CHEERING CROWD! 🎉', 0, 34, 10, '#ffd700');
  }

  ctx.restore();
}

// -------------------------------------------------------------
// ON-SCREEN TOUCH & QUICK ACTION BUTTONS
// -------------------------------------------------------------
function drawTouchControls() {
  const btnY = H - 90;

  // If in Tortoise mode
  if (gameMode === '2p' || gameMode === '1p_turtle') {
    // Up / Down lane tap pads on left
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    rr(18, btnY - 30, 48, 38, 10);
    ctx.fill();
    txt('▲', 42, btnY - 11, 20, '#fff');

    rr(18, btnY + 14, 48, 38, 10);
    ctx.fill();
    txt('▼', 42, btnY + 33, 20, '#fff');

    // Abilities on right
    // Shield
    const sReady = Tu.shieldCd <= 0;
    ctx.fillStyle = Tu.shieldT > 0 ? 'rgba(77,166,255,0.8)' : sReady ? 'rgba(34,102,170,0.7)' : 'rgba(50,50,50,0.5)';
    rr(74, btnY - 10, 56, 50, 12);
    ctx.fill();
    ctx.strokeStyle = '#66ccff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    txt('🛡️', 102, btnY + 10, 20);
    txt('SHIELD', 102, btnY + 28, 8, '#fff', 'center', 700);

    // Wisdom
    const wReady = Tu.wisdomCd <= 0;
    ctx.fillStyle = Tu.wisdomT > 0 ? 'rgba(255,215,0,0.85)' : wReady ? 'rgba(184,134,11,0.7)' : 'rgba(50,50,50,0.5)';
    rr(136, btnY - 10, 56, 50, 12);
    ctx.fill();
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    txt('👁️', 164, btnY + 10, 20);
    txt('WISDOM', 164, btnY + 28, 8, '#fff', 'center', 700);
  }

  // Rabbit Trap Buttons on the Right
  if (gameMode === '2p' || gameMode === '1p_rabbit') {
    const rx = W - 230;
    const traps = [
      { name: 'MUD', icon: '🟤', cost: 20, type: 'mud' },
      { name: 'SPIKE', icon: '🪤', cost: 35, type: 'spike' },
      { name: 'FAKE', icon: '🏁', cost: 50, type: 'fake' },
      { name: 'ROCK', icon: '🪨', cost: 40, type: 'boulder' }
    ];

    traps.forEach((tr, idx) => {
      const bx = rx + idx * 54;
      const canAfford = R.energy >= tr.cost;
      ctx.fillStyle = canAfford ? 'rgba(255, 140, 0, 0.75)' : 'rgba(40, 40, 40, 0.6)';
      rr(bx, btnY - 10, 48, 50, 10);
      ctx.fill();
      ctx.strokeStyle = canAfford ? '#ffcc00' : '#666';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      txt(tr.icon, bx + 24, btnY + 8, 16);
      txt(tr.cost + '⚡', bx + 24, btnY + 28, 9, canAfford ? '#fff' : '#aaa', 'center', 700);
    });
  }
}

// Handle Touch / Click Input for Virtual Buttons
cv.addEventListener('pointerdown', (e) => {
  if (state !== 'play') return;
  pp(e);
  const py = P.y;
  const px = P.x;

  // Lane movement buttons
  if (px >= 18 && px <= 66) {
    if (py >= H - 120 && py <= H - 82) {
      if (Tu.lane > 0) { Tu.lane--; Tu.hop = 8; sfx(350, .04, 'sine'); }
    } else if (py >= H - 76 && py <= H - 38) {
      if (Tu.lane < 2) { Tu.lane++; Tu.hop = 8; sfx(320, .04, 'sine'); }
    }
  }

  // Tortoise Abilities
  if (px >= 74 && px <= 130 && py >= H - 100 && py <= H - 40) {
    tortoiseUseShield();
  }
  if (px >= 136 && px <= 192 && py >= H - 100 && py <= H - 40) {
    tortoiseUseWisdom();
  }

  // Rabbit Traps
  const rx = W - 230;
  const trapTypes = ['mud', 'spike', 'fake', 'boulder'];
  for (let idx = 0; idx < 4; idx++) {
    const bx = rx + idx * 54;
    if (px >= bx && px <= bx + 48 && py >= H - 100 && py <= H - 40) {
      rabbitDropTrap(trapTypes[idx]);
    }
  }
});

// -------------------------------------------------------------
// OVERRIDE OVERLAY FOR TITLE & MODE SELECTION
// -------------------------------------------------------------
overlay = function() {
  if (state === 'title') {
    ctx.fillStyle = 'rgba(6, 4, 20, 0.78)';
    ctx.fillRect(-4 * W, -2 * H, 9 * W, 5 * H);

    // Title Badge
    const by = 135 + Math.sin(T * 2.2) * 6;
    ctx.save();
    ctx.translate(W / 2, by);
    glow(0, 0, 160, ACCENT, 0.5);
    fitTxt('RABBIT vs TURTLE', 0, -22, 36, '#ffffff');
    fitTxt('THE REVERSE FABLE', 0, 14, 24, '#ffd23b');
    ctx.restore();

    // Story Subtitle
    txt('Forget the nap! The Rabbit is planting FAKE FINISH LINES,', W / 2, 195, 12, '#e0d8ff', 'center', 500);
    txt('mud pits & spike traps to stop the Tortoise!', W / 2, 212, 12, '#e0d8ff', 'center', 500);

    // Character preview avatars
    ctx.save();
    ctx.translate(W / 2 - 80, 275);
    drawTortoise(0, 0);
    ctx.restore();
    ctx.save();
    ctx.translate(W / 2 + 80, 275);
    drawRabbit(0, 0);
    ctx.restore();

    // Mode Selection Header
    txt('— SELECT GAME MODE —', W / 2, 345, 13, '#ffd23b', 'center', 800);

    // Button 1: 2-PLAYER DUEL
    const b1Y = 405;
    const isHover1 = P.down && Math.abs(P.y - b1Y) < 28;
    drawModeButton('👥 2-PLAYER LOCAL DUEL', 'P1 Tortoise vs P2 Rabbit Trapper', b1Y, '#311b92', '#512da8');

    // Button 2: 1P AS TORTOISE
    const b2Y = 480;
    drawModeButton('🐢 1P: PLAY AS TORTOISE', 'Dodge, shield & find the true goal', b2Y, '#1b5e20', '#2e7d32');

    // Button 3: 1P AS RABBIT
    const b3Y = 555;
    drawModeButton('🐰 1P: PLAY AS RABBIT', 'Lay fake finish lines & sabotage!', b3Y, '#e65100', '#f57c00');

    // Check click on mode buttons
    if (tap && tt > 0.4) {
      if (Math.abs(P.y - b1Y) < 30) {
        gameMode = '2p';
        start();
      } else if (Math.abs(P.y - b2Y) < 30) {
        gameMode = '1p_turtle';
        start();
      } else if (Math.abs(P.y - b3Y) < 30) {
        gameMode = '1p_rabbit';
        start();
      }
    }

    // Keyboard mode shortcuts
    if (keyHit.Digit1 || keyHit.Numpad1) { gameMode = '2p'; start(); }
    if (keyHit.Digit2 || keyHit.Numpad2) { gameMode = '1p_turtle'; start(); }
    if (keyHit.Digit3 || keyHit.Numpad3) { gameMode = '1p_rabbit'; start(); }

    // Controls Legend
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    rr(20, 615, W - 40, 155, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.stroke();

    txt('KEYBOARD CONTROLS GUIDE', W / 2, 632, 11, '#ffd23b', 'center', 700);
    txt('🐢 Tortoise (P1): W/S = Lanes | A/D = Speed', W / 2, 656, 11, '#7be04a');
    txt('SPACE = 🛡️ Shell Shield  |  E = 👁️ Wisdom Sense', W / 2, 674, 11, '#7be04a');
    txt('🐰 Rabbit (P2): ARROWS = Move | 1 = 🟤 Mud (20⚡)', W / 2, 702, 11, '#ff9966');
    txt('2 = 🪤 Spikes (35⚡) | 3 = 🏁 FAKE GOAL! (50⚡) | 4 = 🪨', W / 2, 720, 11, '#ff9966');
    txt('📱 Touch buttons supported for mobile / tablet!', W / 2, 746, 10, '#ffffffaa');
  } else {
    // Game Over Overlay
    const k = easeOutBack(Math.min(1, tt * 2.2));
    ctx.fillStyle = 'rgba(8, 4, 26, ' + (0.75 * Math.min(1, tt * 3)) + ')';
    ctx.fillRect(-4 * W, -2 * H, 9 * W, 5 * H);
    
    ctx.save();
    ctx.translate(W / 2, (1 - k) * -500);
    blit(panelC(), -190, 160);

    fitTxt(overMsg, 0, 220, 28, '#ff4d6d');
    txt('FINAL DISTANCE / SCORE', 0, 280, 13, '#ffffffaa', 'center', 600);
    otxt('' + Math.floor(score), 0, 325, 52, '#ffd23b');

    if (newBest) {
      glow(0, 385, 80, '#ffd23b', 0.6);
      otxt('★ NEW RECORD! ★', 0, 385, 20, '#ffd23b');
    } else {
      txt('Personal Best: ' + best, 0, 385, 16, '#ffffffaa', 'center', 600);
    }
    ctx.restore();

    if (tt > 0.5) {
      button('PLAY AGAIN', 570, ACCENT, '#5a2bd8');
      txt('Tap or press Space / R to restart', W / 2, 630, 13, '#ffffff88', 'center', 500);
    }
  }
};

function drawModeButton(title, sub, y, c1, c2) {
  const w = 340, h = 58;
  const x = W / 2 - w / 2;
  const isHover = P.down && Math.abs(P.y - y) < h / 2;
  const s = isHover ? 0.98 : 1.0;

  ctx.save();
  ctx.translate(W / 2, y);
  ctx.scale(s, s);
  ctx.translate(-W / 2, -y);

  const g = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);

  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rr(x, y - h / 2 + 5, w, h, 16);
  ctx.fill();

  ctx.fillStyle = g;
  rr(x, y - h / 2, w, h, 16);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  otxt(title, W / 2, y - 8, 17, '#ffffff', 'rgba(0,0,0,0.5)');
  txt(sub, W / 2, y + 14, 11, 'rgba(255,255,255,0.85)', 'center', 500);

  ctx.restore();
}
