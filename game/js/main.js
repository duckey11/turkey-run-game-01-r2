// main.js -- bootstrap and the game loop. Owns the game state, the state
// machine (title / playing / paused / caught / escaped), the score and
// distance, collisions, particles, screen shake and the ?scene= parameter
// used for deterministic screenshots.

import { W, H, GROUND_Y, drawBackground, drawHaystack } from './art.js';
import { SoundEngine } from './audio.js';
import { Input } from './input.js';
import { Turkey } from './turkey.js';
import { Farmer } from './farmer.js';
import { ObstacleManager, PICKUP_DEFS } from './obstacles.js';
import { STAGES, stageFor, scrollSpeedFor, PX_PER_M, RUN_LENGTH_M } from './stages.js';
import { drawHUD, drawTitle, drawPaused, drawCaught, drawEscaped, BTN_PAUSE, BTN_MUTE } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const sceneParam = params.get('scene');
const seedParam = Number(params.get('seed')) || 1337;

const sound = new SoundEngine();
const input = new Input(canvas);
const turkey = new Turkey();
const farmer = new Farmer();
const obstacles = new ObstacleManager(seedParam);

function loadBest() {
  try {
    return Number(window.localStorage.getItem('lastGobbleBest')) || 0;
  } catch {
    return 0;
  }
}

function saveBest(v) {
  try {
    window.localStorage.setItem('lastGobbleBest', String(v));
  } catch {
    // Storage may be unavailable; the game plays on regardless.
  }
}

// ---------- game state ----------

const g = {
  state: 'title',
  score: 0,
  distanceM: 0,
  lives: 3,
  stage: STAGES[0],
  bannerTimer: 0,
  dangerFlash: 0,
  shake: 0,
  time: 0,
  scrollX: 0,
  muted: false,
  best: loadBest(),
  floaters: [],
  leaves: [],
  dust: [],
  showHideHint: false,
  turkey,
  farmer,
  obstacles,
  runId: 0,
};

function addFloater(x, y, text, color = '#ffdf8a') {
  g.floaters.push({ x, y, text, color, life: 1.1 });
}

function spawnLeaf() {
  g.leaves.push({
    x: Math.random() * W,
    y: -20,
    vy: 40 + Math.random() * 50,
    sway: Math.random() * 2 * Math.PI,
    rot: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 3,
    size: 5 + Math.random() * 7,
    color: ['#e8862e', '#f2c14e', '#c96a2e', '#d23b2e'][Math.floor(Math.random() * 4)],
  });
}

function spawnDust(x, y) {
  g.dust.push({ x, y, life: 0.5, r: 4 + Math.random() * 4 });
}

// ---------- the world callbacks the player and farmer use ----------

const world = {
  nearestHaystack(x) {
    return obstacles.nearestHaystack(x);
  },
  onJump() {
    sound.ensure();
    sound.gobble();
  },
  onDash() {
    sound.dashWhoosh();
  },
  onLand(vy) {
    sound.thud();
    turkey.landSquash(vy);
    spawnDust(turkey.x - 10, GROUND_Y);
    spawnDust(turkey.x + 12, GROUND_Y);
  },
  onHide() {
    addFloater(turkey.x, turkey.y - 120, 'HIDDEN!', '#bfe3ff');
  },
  onUnhide() {},
  onSpotted() {
    sound.spot();
    g.dangerFlash = 0.6;
  },
  onLunge() {
    g.dangerFlash = 0.8;
  },
  onGaveUp() {
    addFloater(farmer.x + 20, farmer.y - 190, 'He gave up!', '#bfe3ff');
  },
};

// ---------- run control ----------

function resetRun() {
  g.runId++;
  g.score = 0;
  g.distanceM = 0;
  g.lives = 3;
  g.stage = STAGES[0];
  g.bannerTimer = 2.2;
  g.dangerFlash = 0;
  g.shake = 0;
  g.floaters = [];
  g.leaves = [];
  g.dust = [];
  g.showHideHint = false;
  turkey.reset();
  farmer.reset();
  obstacles.reset(seedParam + g.runId);
}

function startGame() {
  resetRun();
  g.state = 'playing';
  sound.ensure();
  if (!sound.muted) sound.startMusic();
}

function endRun(escaped) {
  g.state = escaped ? 'escaped' : 'caught';
  g.score = Math.floor(g.score);
  sound.stopMusic();
  if (escaped) sound.fanfare();
  else sound.sting();
  if (g.score > g.best) {
    g.best = g.score;
    saveBest(g.score);
  }
}

function toggleMute() {
  sound.ensure();
  g.muted = sound.toggleMute();
}

function togglePause() {
  if (g.state === 'playing') {
    g.state = 'paused';
    sound.stopMusic();
  } else if (g.state === 'paused') {
    g.state = 'playing';
    sound.ensure();
    if (!sound.muted) sound.startMusic();
  }
}

// ---------- deterministic scenes for screenshots ----------

function applyScene(scene) {
  if (scene === 'title') {
    g.state = 'title';
    return;
  }
  if (scene === 'end') {
    g.state = 'escaped';
    g.score = 12450;
    g.distanceM = RUN_LENGTH_M;
    g.lives = 2;
    g.best = 12450;
    g.stage = STAGES[2];
    return;
  }
  // farm: mid-run stage 1, farmer chasing. kitchen: stage 3 with oven + knife.
  startGame();
  if (scene === 'farm') {
    g.distanceM = 120;
    g.score = 1230;
    turkey.x = 380;
    farmer.x = 90;
    farmer.state = 'CHASE';
    farmer.lostTimer = 0;
    obstacles.seedLayout([
      { kind: 'fence', x: 900 },
      { kind: 'corn', x: 700, y: GROUND_Y - 42 },
      { kind: 'haystack', x: 1050 },
      { kind: 'haybale', x: 1200 },
    ]);
  } else if (scene === 'kitchen') {
    g.distanceM = 780;
    g.score = 8150;
    g.stage = STAGES[2];
    g.bannerTimer = 0;
    farmer.x = turkey.x - 320;
    farmer.state = 'CHASE';
    farmer.lostTimer = 0;
    obstacles.seedLayout([
      { kind: 'oven', x: 820 },
      { kind: 'corn', x: 700, y: GROUND_Y - 160 },
      { kind: 'knife', x: 1040 },
      { kind: 'grate', x: 1200 },
    ]);
  }
}

if (sceneParam) applyScene(sceneParam);

// ---------- update ----------

function updatePlaying(dt) {
  // The turkey moves first: running against the right edge sprints the
  // world forward, and everything else scrolls at that effective speed.
  turkey.update(dt, input, world);
  const baseSpeed = scrollSpeedFor(g.distanceM);
  const speed = baseSpeed + turkey.sprintBonus;
  g.scrollX += speed * dt;
  g.distanceM += (speed * dt) / PX_PER_M;
  g.score += (speed * dt) / PX_PER_M * 10;

  // Stage changes.
  const next = stageFor(g.distanceM);
  if (next.id !== g.stage.id) {
    g.stage = next;
    g.bannerTimer = 2.4;
    addFloater(W / 2, 360, next.name, '#ffdf8a');
  }
  if (g.bannerTimer > 0) g.bannerTimer -= dt;

  farmer.update(dt, turkey, g.stage, world);
  obstacles.update(dt, g.stage, speed);

  // Hide hint when a haystack is near.
  const hay = obstacles.nearestHaystack(turkey.x);
  g.showHideHint = !!hay && !turkey.hidden && farmer.state !== 'PATROL';

  // Caught by the farmer: he touches a low turkey.
  const caughtByFarmer = farmer.x + 30 >= turkey.x - 22 && turkey.y > GROUND_Y - 110;
  if (caughtByFarmer) {
    endRun(false);
    return;
  }

  // Danger flash when the farmer is closing in.
  const gap = turkey.x - farmer.x;
  if (farmer.state === 'CHASE' && gap < 150) g.dangerFlash = Math.max(g.dangerFlash, 0.35);

  // Obstacle and pickup events.
  for (const ev of obstacles.checkCollisions(turkey)) {
    if (ev.type === 'cleared') {
      g.score += ev.score;
      addFloater(ev.x, ev.y - 20, `+${ev.score}`, '#fff2d8');
    } else if (ev.type === 'hit') {
      if (turkey.invuln > 0) continue;
      if (turkey.shield) {
        turkey.shield = false;
        turkey.invuln = 1.2;
        addFloater(turkey.x, turkey.y - 130, 'SHIELD!', '#8fd0ff');
        sound.hurt();
        continue;
      }
      g.lives -= 1;
      turkey.invuln = 1.6;
      turkey.x = Math.max(58, turkey.x - 70);
      g.shake = 14;
      sound.hurt();
      addFloater(turkey.x, turkey.y - 130, '-1 LIFE', '#ff6b5e');
      if (g.lives <= 0) {
        endRun(false);
        return;
      }
    } else if (ev.type === 'pickup') {
      const def = PICKUP_DEFS[ev.kind];
      g.score += def.score;
      addFloater(ev.x, ev.y - 30, def.label, '#ffdf8a');
      if (ev.kind === 'corn') {
        sound.chime();
      } else if (ev.kind === 'pie') {
        sound.pieChime();
        if (g.lives < 3) g.lives += 1;
      } else if (ev.kind === 'chili') {
        sound.chime();
        farmer.stun(3);
        turkey.dashCooldown = 0;
        turkey.dashTime = 0.26;
        addFloater(farmer.x + 20, farmer.y - 190, 'STUNNED!', '#ffd94a');
      } else if (ev.kind === 'gravy') {
        sound.pieChime();
        turkey.shield = true;
      }
    }
  }

  // Escaped: 1000 metres reached.
  if (g.distanceM >= RUN_LENGTH_M) {
    g.distanceM = RUN_LENGTH_M;
    endRun(true);
    return;
  }

  // Running dust.
  if (turkey.onGround && !turkey.hidden && Math.random() < dt * 8) {
    spawnDust(turkey.x - 18, GROUND_Y);
  }
}

function updateAmbient(dt) {
  // Leaves drift down in every scene.
  if (Math.random() < dt * 6) spawnLeaf();
  for (const l of g.leaves) {
    l.y += l.vy * dt;
    l.sway += dt * 2;
    l.x += Math.sin(l.sway) * 30 * dt;
    l.rot += l.vr * dt;
  }
  g.leaves = g.leaves.filter((l) => l.y < H + 30);
  for (const d of g.dust) {
    d.life -= dt;
    d.r += dt * 14;
  }
  g.dust = g.dust.filter((d) => d.life > 0);
  for (const f of g.floaters) {
    f.life -= dt;
    f.y -= 34 * dt;
  }
  g.floaters = g.floaters.filter((f) => f.life > 0);
  if (g.dangerFlash > 0) g.dangerFlash -= dt * 1.4;
  if (g.shake > 0) g.shake = Math.max(0, g.shake - dt * 30);
}

// ---------- draw ----------

function drawLeaves(ctx) {
  for (const l of g.leaves) {
    ctx.save();
    ctx.translate(l.x, l.y);
    ctx.rotate(l.rot);
    ctx.fillStyle = l.color;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(0, 0, l.size, l.size * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawDust(ctx) {
  for (const d of g.dust) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, d.life) * 0.5;
    ctx.fillStyle = '#d9c49a';
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function draw() {
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  if (g.shake > 0) {
    ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
  }

  if (g.state === 'title') {
    g.scrollX += 0.4;
    drawTitle(ctx, g, g.time);
  } else if (g.state === 'caught') {
    drawCaught(ctx, g);
  } else if (g.state === 'escaped') {
    drawEscaped(ctx, g, g.time);
  } else {
    // playing or paused: the world.
    drawBackground(ctx, g.stage.id, g.scrollX, g.time);
    obstacles.draw(ctx, g.time);
    farmer.draw(ctx);
    turkey.draw(ctx, g.time);
    // When hidden, the haystack covers the turkey.
    if (turkey.hidden) {
      const hay = obstacles.nearestHaystack(turkey.x);
      if (hay) drawHaystack(ctx, hay.x, GROUND_Y, 1);
    }
    drawDust(ctx);
    drawLeaves(ctx);
    drawHUD(ctx, g);
    if (g.state === 'paused') drawPaused(ctx, g);
  }

  if (g.state === 'title') drawLeaves(ctx);
  ctx.restore();
}

// ---------- main loop ----------

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000));
  last = now;
  g.time += dt;
  input.beginFrame();

  // Global keys.
  if (input.wasPressed('KeyM')) toggleMute();
  if (input.wasPressed('KeyR') && g.state !== 'title') startGame();
  if (input.wasPressed('KeyP') && (g.state === 'playing' || g.state === 'paused')) togglePause();

  if (g.state === 'title') {
    if (input.wasPressed('Enter', 'Space') || input.clicked) {
      startGame();
    }
  } else if (g.state === 'playing') {
    if (input.clickedIn(BTN_PAUSE.x, BTN_PAUSE.y, BTN_PAUSE.w, BTN_PAUSE.h)) {
      togglePause();
    } else if (input.clickedIn(BTN_MUTE.x, BTN_MUTE.y, BTN_MUTE.w, BTN_MUTE.h)) {
      toggleMute();
    } else {
      updatePlaying(dt);
    }
  } else if (g.state === 'paused') {
    if (input.clickedIn(W / 2 - 110, 450, 220, 56) || input.wasPressed('Enter')) togglePause();
    if (input.clickedIn(BTN_MUTE.x, BTN_MUTE.y, BTN_MUTE.w, BTN_MUTE.h)) toggleMute();
  } else if (g.state === 'caught' || g.state === 'escaped') {
    const btnY = g.state === 'caught' ? 430 : 440;
    if (input.wasPressed('Enter', 'Space') || input.clickedIn(W / 2 - 130, btnY, 260, 60)) {
      startGame();
    }
  }

  updateAmbient(dt);
  draw();
  input.endFrame();
  requestAnimationFrame(frame);
}

// Debug handle for automated play-testing (read-only state inspection).
window.__game = g;

requestAnimationFrame(frame);
