// art.js -- drawing helpers and all sprites, drawn with canvas paths only.
// Every picture in the game is made here: the turkey, the farmer, the farm,
// the barn, the kitchen, the oven, the knives and the pickups.

export const W = 1280;
export const H = 800;
export const GROUND_Y = 700;

// ---------- small helpers ----------

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

export function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

// ---------- background ----------

function drawSky(ctx, top, mid, bot) {
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, top);
  g.addColorStop(0.6, mid);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, GROUND_Y);
}

function drawSun(ctx, x, y, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  circle(ctx, x, y, r);
  ctx.fill();
  ctx.globalAlpha = 0.25;
  circle(ctx, x, y, r * 1.7);
  ctx.fill();
  ctx.restore();
}

function drawCloud(ctx, x, y, s, color) {
  ctx.save();
  ctx.fillStyle = color;
  ellipse(ctx, x, y, 46 * s, 20 * s);
  ellipse(ctx, x - 34 * s, y + 8 * s, 30 * s, 15 * s);
  ellipse(ctx, x + 36 * s, y + 8 * s, 32 * s, 16 * s);
  ctx.restore();
}

function drawHills(ctx, scrollX, color1, color2) {
  ctx.fillStyle = color1;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= W; x += 20) {
    const wx = x + scrollX * 0.15;
    ctx.lineTo(x, 610 - Math.sin(wx * 0.004) * 42 - Math.sin(wx * 0.0013) * 26);
  }
  ctx.lineTo(W, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = color2;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= W; x += 20) {
    const wx = x + scrollX * 0.3;
    ctx.lineTo(x, 650 - Math.sin(wx * 0.005 + 2) * 30);
  }
  ctx.lineTo(W, GROUND_Y);
  ctx.closePath();
  ctx.fill();
}

function drawBarnSilhouette(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.fillRect(-90, -110, 180, 110);
  ctx.beginPath();
  ctx.moveTo(-104, -110);
  ctx.lineTo(0, -170);
  ctx.lineTo(104, -110);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 220, 140, 0.85)';
  ctx.fillRect(-18, -52, 36, 52);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-18, -52);
  ctx.lineTo(18, -52);
  ctx.lineTo(0, -78);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFenceLine(ctx, scrollX, y, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.fillStyle = color;
  const spacing = 120;
  const off = -(scrollX * 0.6 % spacing);
  for (let x = off; x < W + spacing; x += spacing) {
    ctx.fillRect(x, y - 52, 10, 52);
  }
  ctx.beginPath();
  ctx.moveTo(0, y - 44);
  ctx.lineTo(W, y - 44);
  ctx.moveTo(0, y - 22);
  ctx.lineTo(W, y - 22);
  ctx.stroke();
  ctx.restore();
}

function drawGround(ctx, stage, scrollX, time) {
  if (stage === 3) {
    // Kitchen checkerboard floor.
    const s = 64;
    for (let row = 0; row < 2; row++) {
      for (let col = -1; col < W / s + 1; col++) {
        const wx = col * s - (scrollX % s);
        ctx.fillStyle = (col + row) % 2 === 0 ? '#7a4a30' : '#5e3622';
        ctx.fillRect(wx, GROUND_Y + row * 50, s, 50);
      }
    }
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(0, GROUND_Y, W, 6);
    return;
  }
  const base = stage === 2 ? '#6b4a26' : '#8a5a28';
  const dark = stage === 2 ? '#54371c' : '#71461d';
  ctx.fillStyle = base;
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.fillStyle = dark;
  ctx.fillRect(0, GROUND_Y, W, 8);
  // Grass tufts / straw, scrolling.
  ctx.strokeStyle = stage === 2 ? '#c9a35a' : '#5d8a3c';
  ctx.lineWidth = 3;
  const spacing = 90;
  const off = -(scrollX % spacing);
  for (let x = off; x < W + spacing; x += spacing) {
    const gx = x + ((x * 7) % 40);
    const sway = Math.sin(time * 2 + x) * 3;
    ctx.beginPath();
    ctx.moveTo(gx, GROUND_Y + 96);
    ctx.lineTo(gx - 6 + sway, GROUND_Y + 76);
    ctx.moveTo(gx + 6, GROUND_Y + 96);
    ctx.lineTo(gx + 10 + sway, GROUND_Y + 78);
    ctx.moveTo(gx, GROUND_Y + 96);
    ctx.lineTo(gx + 2 + sway, GROUND_Y + 72);
    ctx.stroke();
  }
  // Pebbles.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let x = off; x < W + spacing; x += spacing) {
    ellipse(ctx, x + 30, GROUND_Y + 60 + ((x * 13) % 30), 7, 4);
    ctx.fill();
  }
}

export function drawBackground(ctx, stage, scrollX, time) {
  if (stage === 1) {
    drawSky(ctx, '#f7c873', '#f2a65e', '#e88a4a');
    drawSun(ctx, 1080, 120, 52, '#ffe9a8');
    drawCloud(ctx, 220 - (scrollX * 0.08 % 1400), 110, 1.1, 'rgba(255,244,214,0.9)');
    drawCloud(ctx, 700 - (scrollX * 0.12 % 1400), 170, 0.8, 'rgba(255,244,214,0.75)');
    drawCloud(ctx, 1150 - (scrollX * 0.05 % 1400), 80, 1.3, 'rgba(255,244,214,0.8)');
    drawHills(ctx, scrollX, '#b5773a', '#96602c');
    drawBarnSilhouette(ctx, 980 - (scrollX * 0.4 % 1600), 640, 1.0, '#7c3f21');
    drawBarnSilhouette(ctx, 240 - (scrollX * 0.4 % 1600) + 1600, 648, 0.7, '#8a4a26');
    drawFenceLine(ctx, scrollX, GROUND_Y, '#6e4423');
  } else if (stage === 2) {
    // Barn interior: dark wooden walls, beams, lantern glow.
    ctx.fillStyle = '#4a2e18';
    ctx.fillRect(0, 0, W, GROUND_Y);
    ctx.fillStyle = '#54371d';
    for (let y = 0; y < GROUND_Y; y += 86) ctx.fillRect(0, y, W, 5);
    ctx.fillStyle = '#3a2110';
    for (let x = 0; x < W; x += 170) ctx.fillRect(x, 0, 14, GROUND_Y);
    ctx.fillStyle = '#2e1a0c';
    ctx.fillRect(0, 120, W, 26);
    ctx.fillRect(0, 330, W, 26);
    // Hanging lanterns.
    for (const lx of [260, 760, 1180]) {
      const sway = Math.sin(time * 1.2 + lx) * 6;
      ctx.strokeStyle = '#2e1a0c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(lx + sway, 146);
      ctx.lineTo(lx + sway, 190);
      ctx.stroke();
      const glow = ctx.createRadialGradient(lx + sway, 210, 4, lx + sway, 210, 90);
      glow.addColorStop(0, 'rgba(255, 200, 90, 0.55)');
      glow.addColorStop(1, 'rgba(255, 200, 90, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx + sway - 90, 120, 180, 180);
      ctx.fillStyle = '#ffb347';
      rr(ctx, lx + sway - 14, 190, 28, 34, 6);
      ctx.fill();
      ctx.fillStyle = '#fff2c0';
      rr(ctx, lx + sway - 8, 197, 16, 20, 4);
      ctx.fill();
    }
    // Hay piles in the back.
    ctx.fillStyle = '#7d5a26';
    ellipse(ctx, 180, 660, 150, 46);
    ctx.fill();
    ellipse(ctx, 1120, 664, 170, 42);
    ctx.fill();
    ctx.fillStyle = '#8f6a2f';
    ellipse(ctx, 180, 652, 120, 30);
    ctx.fill();
    ellipse(ctx, 1120, 656, 140, 28);
    ctx.fill();
  } else {
    // Kitchen: warm tiled wall, window, hanging pans.
    ctx.fillStyle = '#b4632e';
    ctx.fillRect(0, 0, W, GROUND_Y);
    ctx.fillStyle = '#c97a3f';
    for (let y = 0; y < 420; y += 56) {
      for (let x = 0; x < W; x += 56) {
        ctx.fillRect(x + 2, y + 2, 52, 52);
      }
    }
    ctx.fillStyle = '#8a4a26';
    ctx.fillRect(0, 420, W, 10);
    // Window with evening sky.
    ctx.fillStyle = '#5e3622';
    rr(ctx, 120, 90, 220, 220, 10);
    ctx.fill();
    const wg = ctx.createLinearGradient(0, 100, 0, 300);
    wg.addColorStop(0, '#f2a65e');
    wg.addColorStop(1, '#7c4a8a');
    ctx.fillStyle = wg;
    ctx.fillRect(132, 102, 196, 196);
    ctx.fillStyle = '#ffe9a8';
    circle(ctx, 290, 150, 22);
    ctx.fill();
    ctx.fillStyle = '#5e3622';
    ctx.fillRect(224, 102, 10, 196);
    ctx.fillRect(132, 194, 196, 10);
    // Hanging pans.
    for (const px of [520, 640, 760, 900]) {
      ctx.strokeStyle = '#3a2110';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(px, 430);
      ctx.lineTo(px, 470);
      ctx.stroke();
      ctx.fillStyle = '#4a4a52';
      circle(ctx, px, 500, 30);
      ctx.fill();
      ctx.fillStyle = '#6a6a72';
      circle(ctx, px, 500, 20);
      ctx.fill();
    }
    // Counter along the bottom.
    ctx.fillStyle = '#6e4423';
    ctx.fillRect(0, 600, W, 100);
    ctx.fillStyle = '#8a5a35';
    ctx.fillRect(0, 600, W, 12);
  }
  drawGround(ctx, stage, scrollX, time);
}

// ---------- the turkey ----------

export function drawTurkey(ctx, x, y, opts) {
  // x,y = feet position. opts: runPhase, airborne, flap, squash, hidden, facing (1).
  const {
    runPhase = 0, airborne = false, flap = 0,
    squash = 1, hidden = false, blink = false,
  } = opts || {};
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1 / Math.sqrt(squash), squash);
  if (hidden) ctx.globalAlpha = 0.92;
  const legSwing = airborne ? 0.5 : Math.sin(runPhase) * 0.9;
  const bodyBob = airborne ? -4 : Math.abs(Math.sin(runPhase)) * -3;

  // Legs (skinny, animated).
  ctx.strokeStyle = '#e8862e';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const hipY = -26;
  ctx.beginPath();
  ctx.moveTo(-8, hipY);
  ctx.lineTo(-8 + Math.sin(legSwing) * 14, 0);
  ctx.moveTo(8, hipY);
  ctx.lineTo(8 + Math.sin(legSwing + Math.PI) * 14, 0);
  ctx.stroke();
  // Feet.
  ctx.fillStyle = '#e8862e';
  for (const fx of [-8 + Math.sin(legSwing) * 14, 8 + Math.sin(legSwing + Math.PI) * 14]) {
    ctx.beginPath();
    ctx.moveTo(fx - 8, 0);
    ctx.lineTo(fx + 9, 0);
    ctx.lineTo(fx + 2, -5);
    ctx.closePath();
    ctx.fill();
  }

  // Tail feathers, fanned.
  ctx.save();
  ctx.translate(-26, -34 + bodyBob);
  const featherColors = ['#a8622c', '#c07a35', '#8a4e22', '#d99a4a', '#a8622c'];
  for (let i = 0; i < 5; i++) {
    const ang = (-0.9 + i * 0.45) - Math.PI / 2;
    ctx.save();
    ctx.rotate(ang + Math.PI / 2);
    ctx.fillStyle = featherColors[i];
    ellipse(ctx, 0, -34, 11, 34);
    ctx.fill();
    ctx.fillStyle = '#f2c14e';
    ellipse(ctx, 0, -56, 5, 12);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Body: round and brown.
  ctx.fillStyle = '#8a5a28';
  ellipse(ctx, 0, -38 + bodyBob, 34, 30);
  ctx.fill();
  ctx.fillStyle = '#a9743a';
  ellipse(ctx, 6, -32 + bodyBob, 22, 20);
  ctx.fill();

  // Wing, flaps when jumping.
  const wingAng = airborne ? -0.9 + Math.sin(flap) * 0.55 : Math.sin(runPhase) * 0.08;
  ctx.save();
  ctx.translate(-4, -42 + bodyBob);
  ctx.rotate(wingAng);
  ctx.fillStyle = '#6e4423';
  ellipse(ctx, -6, 0, 20, 11);
  ctx.fill();
  ctx.fillStyle = '#8a5a28';
  ellipse(ctx, -8, 2, 14, 7);
  ctx.fill();
  ctx.restore();

  // Neck and head.
  ctx.fillStyle = '#a9743a';
  rr(ctx, 22, -78 + bodyBob, 14, 30, 7);
  ctx.fill();
  ctx.fillStyle = '#c98d4b';
  circle(ctx, 30, -84 + bodyBob, 15);
  ctx.fill();
  // Red wattle.
  ctx.fillStyle = '#d23b2e';
  ctx.beginPath();
  ctx.moveTo(38, -76 + bodyBob);
  ctx.quadraticCurveTo(46, -66 + bodyBob, 40, -60 + bodyBob);
  ctx.quadraticCurveTo(34, -66 + bodyBob, 38, -76 + bodyBob);
  ctx.fill();
  // Beak.
  ctx.fillStyle = '#f28c1e';
  ctx.beginPath();
  ctx.moveTo(42, -88 + bodyBob);
  ctx.lineTo(58, -82 + bodyBob);
  ctx.lineTo(42, -77 + bodyBob);
  ctx.closePath();
  ctx.fill();
  // Eye.
  if (!blink) {
    ctx.fillStyle = '#1d1206';
    circle(ctx, 33, -88 + bodyBob, 3.4);
    ctx.fill();
    ctx.fillStyle = '#fff';
    circle(ctx, 34.4, -89.4 + bodyBob, 1.2);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#1d1206';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(29, -88 + bodyBob);
    ctx.lineTo(37, -88 + bodyBob);
    ctx.stroke();
  }
  // Snood.
  ctx.fillStyle = '#d23b2e';
  ctx.beginPath();
  ctx.moveTo(36, -96 + bodyBob);
  ctx.lineTo(42, -84 + bodyBob);
  ctx.lineTo(34, -86 + bodyBob);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ---------- the farmer ----------

export function drawFarmer(ctx, x, y, opts) {
  // x,y = feet position, facing right. opts: runPhase, state, lookDir, stunned, lunge.
  const { runPhase = 0, state = 'PATROL', lookDir = 1, stunned = false, lunge = false } = opts || {};
  ctx.save();
  ctx.translate(x, y);
  const swing = Math.sin(runPhase) * (state === 'CHASE' || lunge ? 1.1 : 0.55);
  const bob = Math.abs(Math.sin(runPhase)) * -3;

  // Legs: dark trousers.
  ctx.strokeStyle = '#3a2c22';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -52);
  ctx.lineTo(-8 + swing * 16, 0);
  ctx.moveTo(8, -52);
  ctx.lineTo(8 - swing * 16, 0);
  ctx.stroke();
  // Boots.
  ctx.fillStyle = '#241a12';
  rr(ctx, -16 + swing * 16, -8, 20, 9, 3);
  ctx.fill();
  rr(ctx, 0 - swing * 16, -8, 20, 9, 3);
  ctx.fill();

  // Body: red plaid shirt.
  ctx.fillStyle = '#b8302a';
  rr(ctx, -24, -108 + bob, 52, 60, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3;
  for (const px of [-10, 6, 22]) {
    ctx.beginPath();
    ctx.moveTo(px, -106 + bob);
    ctx.lineTo(px, -50 + bob);
    ctx.stroke();
  }
  for (const py of [-92, -74]) {
    ctx.beginPath();
    ctx.moveTo(-24, py + bob);
    ctx.lineTo(28, py + bob);
    ctx.stroke();
  }
  // Apron.
  ctx.fillStyle = '#f2e3c2';
  rr(ctx, -16, -100 + bob, 36, 52, 6);
  ctx.fill();
  ctx.fillStyle = '#d9c49a';
  ctx.fillRect(-16, -100 + bob, 36, 6);

  // Arms.
  ctx.strokeStyle = '#b8302a';
  ctx.lineWidth = 10;
  const reach = state === 'CHASE' || lunge ? 1 : 0;
  ctx.beginPath();
  ctx.moveTo(20, -96 + bob);
  ctx.lineTo(34 + reach * 14, -72 + bob - swing * 8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-20, -96 + bob);
  ctx.lineTo(-32, -70 + bob + swing * 8);
  ctx.stroke();
  // Hands.
  ctx.fillStyle = '#e8b98a';
  circle(ctx, 34 + reach * 14, -72 + bob - swing * 8, 6);
  ctx.fill();
  circle(ctx, -32, -70 + bob + swing * 8, 6);
  ctx.fill();

  // Head.
  ctx.fillStyle = '#e8b98a';
  circle(ctx, 4, -126 + bob, 17);
  ctx.fill();
  // Straw hat.
  ctx.fillStyle = '#e3b94e';
  ellipse(ctx, 4, -138 + bob, 30, 7);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-12, -138 + bob);
  ctx.quadraticCurveTo(4, -168 + bob, 20, -138 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b8302a';
  ctx.fillRect(-12, -142 + bob, 32, 5);
  // Face: eyes look in lookDir, angry brows when chasing.
  ctx.fillStyle = '#1d1206';
  const ex = 4 + lookDir * 3;
  circle(ctx, ex - 2, -128 + bob, 2.6);
  ctx.fill();
  circle(ctx, ex + 8, -128 + bob, 2.6);
  ctx.fill();
  if (state === 'CHASE' || lunge) {
    ctx.strokeStyle = '#1d1206';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(ex - 5, -136 + bob);
    ctx.lineTo(ex + 1, -133 + bob);
    ctx.moveTo(ex + 11, -136 + bob);
    ctx.lineTo(ex + 5, -133 + bob);
    ctx.stroke();
  }
  // Moustache.
  ctx.fillStyle = '#6e4423';
  ellipse(ctx, 8, -116 + bob, 9, 3.4);
  ctx.fill();

  // Stun stars circling the head.
  if (stunned) {
    ctx.fillStyle = '#ffd94a';
    for (let i = 0; i < 3; i++) {
      const a = Date.now() / 300 + (i * Math.PI * 2) / 3;
      const sx = 4 + Math.cos(a) * 26;
      const sy = -152 + bob + Math.sin(a) * 8;
      drawStar(ctx, sx, sy, 6);
    }
  }
  ctx.restore();
}

export function drawStar(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ---------- obstacles ----------

export function drawFence(ctx, x, y, w) {
  ctx.save();
  ctx.fillStyle = '#7a4a26';
  ctx.strokeStyle = '#7a4a26';
  ctx.lineWidth = 7;
  for (const px of [x + 4, x + w - 12]) ctx.fillRect(px, y - 64, 10, 64);
  ctx.beginPath();
  ctx.moveTo(x, y - 52);
  ctx.lineTo(x + w, y - 52);
  ctx.moveTo(x, y - 28);
  ctx.lineTo(x + w, y - 28);
  ctx.stroke();
  ctx.fillStyle = '#96602c';
  ctx.fillRect(x, y - 56, w, 5);
  ctx.restore();
}

export function drawHayBale(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = '#d9a83c';
  rr(ctx, x, y - h, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#b8862a';
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    const yy = y - h + 10 + i * ((h - 16) / 4);
    ctx.beginPath();
    ctx.moveTo(x + 8, yy);
    ctx.lineTo(x + w - 8, yy + 4);
    ctx.stroke();
  }
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const xx = x + 10 + i * ((w - 20) / 5);
    ctx.beginPath();
    ctx.moveTo(xx, y - h + 6);
    ctx.lineTo(xx + 4, y - 12);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawHaystack(ctx, x, y, s) {
  // Big rounded haystack you can hide behind.
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#d9a83c';
  ctx.beginPath();
  ctx.moveTo(-70, 0);
  ctx.quadraticCurveTo(-70, -90, 0, -96);
  ctx.quadraticCurveTo(70, -90, 70, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b8862a';
  ctx.lineWidth = 3;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 16, -88 + Math.abs(i) * 8);
    ctx.lineTo(i * 20, -8);
    ctx.stroke();
  }
  ctx.fillStyle = '#f2c14e';
  for (let i = 0; i < 8; i++) {
    const hx = -56 + i * 16;
    ctx.beginPath();
    ctx.moveTo(hx, -40 - (i % 3) * 10);
    ctx.lineTo(hx + 5, -24);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCrate(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#a9743a';
  ctx.fillRect(-34, -68, 68, 68);
  ctx.strokeStyle = '#6e4423';
  ctx.lineWidth = 4;
  ctx.strokeRect(-34, -68, 68, 68);
  ctx.beginPath();
  ctx.moveTo(-34, -68);
  ctx.lineTo(34, 0);
  ctx.moveTo(34, -68);
  ctx.lineTo(-34, 0);
  ctx.stroke();
  ctx.fillStyle = '#8a5a28';
  ctx.fillRect(-34, -68, 68, 8);
  ctx.restore();
}

export function drawPitchfork(ctx, x, y, lean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);
  ctx.strokeStyle = '#8a5a28';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -96);
  ctx.stroke();
  ctx.strokeStyle = '#c9c9cf';
  ctx.lineWidth = 4;
  for (const tx of [-12, 0, 12]) {
    ctx.beginPath();
    ctx.moveTo(tx, -96);
    ctx.lineTo(tx, -128);
    ctx.stroke();
  }
  ctx.strokeStyle = '#c9c9cf';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-14, -96);
  ctx.lineTo(14, -96);
  ctx.stroke();
  ctx.restore();
}

export function drawKnife(ctx, x, y, glint) {
  ctx.save();
  ctx.translate(x, y);
  // Blade sliding flat along the floor, tip forward.
  ctx.fillStyle = '#dfe3e8';
  ctx.beginPath();
  ctx.moveTo(-52, -8);
  ctx.lineTo(28, -8);
  ctx.lineTo(52, 0);
  ctx.lineTo(28, 6);
  ctx.lineTo(-52, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b9bec6';
  ctx.beginPath();
  ctx.moveTo(-52, 2);
  ctx.lineTo(28, 2);
  ctx.lineTo(52, 0);
  ctx.lineTo(28, 6);
  ctx.lineTo(-52, 6);
  ctx.closePath();
  ctx.fill();
  // Handle.
  ctx.fillStyle = '#3a2c22';
  rr(ctx, -78, -9, 28, 18, 5);
  ctx.fill();
  // Glint.
  if (glint) {
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-30, -5);
    ctx.lineTo(10, -5);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawRollingPin(ctx, x, y, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = '#c98d4b';
  rr(ctx, -44, -13, 88, 26, 13);
  ctx.fill();
  ctx.fillStyle = '#a9743a';
  ctx.fillRect(-44, -13, 10, 26);
  ctx.fillRect(34, -13, 10, 26);
  ctx.fillStyle = '#e8b98a';
  ctx.fillRect(-58, -5, 16, 10);
  ctx.fillRect(42, -5, 16, 10);
  ctx.restore();
}

export function drawStoveGrate(ctx, x, y, w, time) {
  ctx.save();
  // Hot grate on the floor with glowing bars.
  ctx.fillStyle = '#2e2e34';
  rr(ctx, x, y - 16, w, 16, 4);
  ctx.fill();
  const flick = 0.6 + Math.sin(time * 9 + x) * 0.4;
  ctx.fillStyle = `rgba(255, ${Math.floor(90 + flick * 80)}, 20, ${0.55 + flick * 0.4})`;
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(x + 8 + i * ((w - 16) / 4), y - 13, 8, 10);
  }
  // Heat shimmer.
  ctx.strokeStyle = 'rgba(255, 160, 60, 0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const hx = x + 14 + i * ((w - 28) / 2);
    ctx.beginPath();
    ctx.moveTo(hx, y - 20);
    ctx.quadraticCurveTo(hx + 6, y - 34, hx, y - 46 - Math.sin(time * 6 + i) * 4);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawOven(ctx, x, y, time, w = 150, h = 150) {
  ctx.save();
  // Glow behind the oven.
  const glow = ctx.createRadialGradient(x + w / 2, y - h / 2, 10, x + w / 2, y - h / 2, 190);
  glow.addColorStop(0, 'rgba(255, 140, 40, 0.35)');
  glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 60, y - h - 130, w + 120, h + 260);
  // Body.
  ctx.fillStyle = '#3a3a42';
  rr(ctx, x, y - h, w, h, 12);
  ctx.fill();
  ctx.fillStyle = '#4a4a54';
  rr(ctx, x + 6, y - h + 6, w - 12, 34, 8);
  ctx.fill();
  // Dials.
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = '#dfe3e8';
    circle(ctx, x + 26 + i * 24, y - h + 23, 7);
    ctx.fill();
    ctx.strokeStyle = '#b8302a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 26 + i * 24, y - h + 23);
    ctx.lineTo(x + 26 + i * 24 + 5, y - h + 19);
    ctx.stroke();
  }
  // Glowing door window with flames.
  const fg = ctx.createLinearGradient(0, y - h + 52, 0, y - 12);
  fg.addColorStop(0, '#ffb347');
  fg.addColorStop(0.5, '#ff7a1e');
  fg.addColorStop(1, '#d23b2e');
  ctx.fillStyle = fg;
  rr(ctx, x + 14, y - h + 52, w - 28, h - 66, 8);
  ctx.fill();
  // Flame tongues inside the window.
  ctx.fillStyle = 'rgba(255, 240, 170, 0.9)';
  for (let i = 0; i < 4; i++) {
    const fx = x + 30 + i * 30;
    const fh = 26 + Math.sin(time * 8 + i * 1.7) * 10;
    ctx.beginPath();
    ctx.moveTo(fx - 9, y - 16);
    ctx.quadraticCurveTo(fx - 4, y - 16 - fh, fx, y - 16 - fh - 8);
    ctx.quadraticCurveTo(fx + 4, y - 16 - fh, fx + 9, y - 16);
    ctx.closePath();
    ctx.fill();
  }
  // Handle bar.
  ctx.fillStyle = '#c9c9cf';
  rr(ctx, x + 10, y - h + 44, w - 20, 8, 4);
  ctx.fill();
  // Feet.
  ctx.fillStyle = '#2e2e34';
  ctx.fillRect(x + 8, y - 6, 14, 6);
  ctx.fillRect(x + w - 22, y - 6, 14, 6);
  ctx.restore();
}

// ---------- pickups ----------

export function drawCorn(ctx, x, y, bob) {
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = '#f2c14e';
  ellipse(ctx, 0, 0, 11, 20);
  ctx.fill();
  ctx.fillStyle = '#d9a83c';
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 6 - 2, -16);
    ctx.lineTo(i * 6 + 2, 16);
    ctx.stroke();
  }
  ctx.fillStyle = '#5d8a3c';
  ctx.beginPath();
  ctx.moveTo(-8, 4);
  ctx.quadraticCurveTo(-20, 16, -14, 24);
  ctx.quadraticCurveTo(-4, 18, -2, 8);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(8, 4);
  ctx.quadraticCurveTo(20, 16, 14, 24);
  ctx.quadraticCurveTo(4, 18, 2, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawPie(ctx, x, y, bob) {
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = '#e8b04a';
  ctx.beginPath();
  ctx.moveTo(-18, 10);
  ctx.lineTo(18, 10);
  ctx.lineTo(0, -18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c96a2e';
  ctx.beginPath();
  ctx.moveTo(-13, 8);
  ctx.lineTo(13, 8);
  ctx.lineTo(0, -13);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff2d8';
  circle(ctx, 0, -2, 5);
  ctx.fill();
  ctx.restore();
}

export function drawChili(ctx, x, y, bob) {
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(0.5);
  ctx.fillStyle = '#d23b2e';
  ctx.beginPath();
  ctx.moveTo(-6, -18);
  ctx.quadraticCurveTo(16, -12, 12, 8);
  ctx.quadraticCurveTo(10, 20, 0, 20);
  ctx.quadraticCurveTo(-8, 16, -8, 2);
  ctx.quadraticCurveTo(-8, -10, -6, -18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d8a3c';
  ctx.fillRect(-8, -24, 6, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ellipse(ctx, 2, -6, 2.5, 8);
  ctx.fill();
  ctx.restore();
}

export function drawGravy(ctx, x, y, bob) {
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = '#f2ead8';
  ctx.beginPath();
  ctx.moveTo(-20, -8);
  ctx.quadraticCurveTo(-20, 12, 0, 12);
  ctx.quadraticCurveTo(20, 12, 20, -8);
  ctx.quadraticCurveTo(10, -2, 0, -2);
  ctx.quadraticCurveTo(-10, -2, -20, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a9743a';
  ellipse(ctx, 0, -4, 14, 4);
  ctx.fill();
  ctx.strokeStyle = '#f2ead8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(20, -4);
  ctx.quadraticCurveTo(30, -12, 26, -20);
  ctx.stroke();
  ctx.restore();
}

// ---------- HUD bits ----------

export function drawHeart(ctx, x, y, s, full) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = full ? '#d23b2e' : 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-12, -2, -9, -12, 0, -5);
  ctx.bezierCurveTo(9, -12, 12, -2, 0, 8);
  ctx.closePath();
  ctx.fill();
  if (full) {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    circle(ctx, -4, -5, 2.4);
    ctx.fill();
  }
  ctx.restore();
}

export function drawSpeechBubble(ctx, x, y, mark, color) {
  ctx.save();
  ctx.fillStyle = '#fffdf4';
  ctx.strokeStyle = '#3a2c22';
  ctx.lineWidth = 3;
  circle(ctx, x, y, 20);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 16);
  ctx.lineTo(x - 16, y + 30);
  ctx.lineTo(x + 2, y + 18);
  ctx.closePath();
  ctx.fillStyle = '#fffdf4';
  ctx.fill();
  ctx.fillStyle = color;
  ctx.font = 'bold 26px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(mark, x, y + 1);
  ctx.restore();
}
