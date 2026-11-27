// hud.js -- the HUD and the screens: title, pause, caught and escaped.
// The HUD is drawn on the canvas every frame during play; the screens are
// full-canvas scenes with clickable buttons (hit-tested by main.js).

import { W, H, GROUND_Y, rr, ellipse, circle, drawHeart } from './art.js';
import { drawTurkey, drawFarmer, drawOven, drawBackground } from './art.js';

export const BTN_PAUSE = { x: W - 116, y: 16, w: 44, h: 44 };
export const BTN_MUTE = { x: W - 64, y: 16, w: 44, h: 44 };

function panel(ctx, x, y, w, h, fill = 'rgba(43, 24, 10, 0.72)') {
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 220, 150, 0.45)';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 14);
  ctx.stroke();
}

function titleText(ctx, text, x, y, size, color, outline = '#4a2410') {
  ctx.save();
  ctx.font = `bold ${size}px Trebuchet MS, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = size / 6;
  ctx.strokeStyle = outline;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function bodyText(ctx, text, x, y, size, color, align = 'center') {
  ctx.save();
  ctx.font = `${size}px Trebuchet MS, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function iconButton(ctx, b, label, active) {
  ctx.save();
  ctx.fillStyle = active ? 'rgba(255, 200, 90, 0.9)' : 'rgba(43, 24, 10, 0.72)';
  rr(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 220, 150, 0.6)';
  ctx.lineWidth = 2;
  rr(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.stroke();
  ctx.fillStyle = active ? '#4a2410' : '#ffe9a8';
  ctx.font = 'bold 22px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, b.x + b.w / 2, b.y + b.h / 2 + 1);
  ctx.restore();
}

export function drawHUD(ctx, g) {
  // Top bar: score left, distance centre, hearts + buttons right.
  ctx.save();
  ctx.fillStyle = 'rgba(43, 24, 10, 0.55)';
  rr(ctx, 12, 12, 310, 64, 12);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 26px Trebuchet MS, sans-serif';
  ctx.fillText(`SCORE ${Math.floor(g.score)}`, 26, 34);
  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 16px Trebuchet MS, sans-serif';
  ctx.fillText(`${g.stage.name}  ·  ${g.stage.subtitle}`, 26, 60);

  ctx.fillStyle = 'rgba(43, 24, 10, 0.55)';
  rr(ctx, W / 2 - 110, 12, 220, 44, 12);
  ctx.fill();
  ctx.fillStyle = '#fff2d8';
  ctx.font = 'bold 26px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.floor(g.distanceM)} m`, W / 2, 35);

  // Hearts.
  for (let i = 0; i < 3; i++) {
    drawHeart(ctx, W - 200 + i * 34, 36, 1.5, i < g.lives);
  }
  // Dash cooldown bar under the hearts.
  const dashFrac = 1 - Math.max(0, g.turkey.dashCooldown) / 2.4;
  ctx.fillStyle = 'rgba(43, 24, 10, 0.55)';
  rr(ctx, W - 214, 56, 96, 10, 5);
  ctx.fill();
  ctx.fillStyle = dashFrac >= 1 ? '#7ed957' : '#f2c14e';
  rr(ctx, W - 214, 56, Math.max(10, 96 * dashFrac), 10, 5);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 11px Trebuchet MS, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DASH', W - 214, 78);

  iconButton(ctx, BTN_PAUSE, 'II', false);
  iconButton(ctx, BTN_MUTE, g.muted ? 'X' : '♪', g.muted);

  // Stage banner: big stage name when the stage changes.
  if (g.bannerTimer > 0) {
    const a = Math.min(1, g.bannerTimer);
    ctx.save();
    ctx.globalAlpha = a;
    titleText(ctx, g.stage.name, W / 2, 240, 84, '#ffdf8a');
    bodyText(ctx, g.stage.subtitle, W / 2, 300, 26, '#fff2d8');
    ctx.restore();
  }

  // Red flash when the farmer is about to catch the turkey.
  if (g.dangerFlash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.5, g.dangerFlash);
    ctx.strokeStyle = '#d23b2e';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, W - 14, H - 14);
    ctx.restore();
  }

  // Floating pickup texts.
  for (const f of g.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, f.life * 2);
    ctx.font = 'bold 24px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = f.color;
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#4a2410';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }

  // Hide hint.
  if (g.showHideHint) {
    ctx.save();
    ctx.fillStyle = 'rgba(43, 24, 10, 0.8)';
    rr(ctx, W / 2 - 190, H - 110, 380, 44, 12);
    ctx.fill();
    bodyText(ctx, 'Hold DOWN / S to hide in the haystack!', W / 2, H - 88, 20, '#ffe9a8');
    ctx.restore();
  }
  ctx.restore();
}

export function drawTitle(ctx, g, time) {
  drawBackground(ctx, 1, g.scrollX, time);
  // Glowing oven in the background, far to the right.
  drawOven(ctx, 1060, GROUND_Y, time, 150, 150);
  // The turkey, big front and centre, with the farmer sneaking behind.
  ctx.save();
  ctx.translate(640, 560);
  ctx.scale(2.6, 2.6);
  drawTurkey(ctx, 0, 0, {
    runPhase: Math.sin(time * 2) * 0.4, airborne: false,
    flap: time * 2, squash: 1, hidden: false,
    blink: Math.floor(time * 1.4) % 4 === 0,
  });
  ctx.restore();
  ctx.save();
  ctx.translate(400, GROUND_Y);
  ctx.scale(0.9, 0.9);
  drawFarmer(ctx, 0, 0, { runPhase: time * 3, state: 'PATROL', lookDir: 1, stunned: false, lunge: false });
  ctx.restore();

  // Title.
  titleText(ctx, 'THE LAST GOBBLE', W / 2, 130, 76, '#ffdf8a');
  titleText(ctx, "Turkey's Great Escape", W / 2, 196, 40, '#fff2d8');
  bodyText(ctx, 'Thanksgiving is coming. The farmer is hungry. Run for the wild.', W / 2, 250, 22, '#fff2d8');

  const pulse = 0.65 + Math.sin(time * 3) * 0.35;
  ctx.save();
  ctx.globalAlpha = pulse;
  panel(ctx, W / 2 - 220, 620, 440, 56, 'rgba(178, 48, 42, 0.9)');
  bodyText(ctx, 'Click or press Enter to play', W / 2, 649, 24, '#fff2d8');
  ctx.restore();

  // Controls.
  panel(ctx, W / 2 - 330, 688, 660, 72, 'rgba(43, 24, 10, 0.72)');
  bodyText(ctx, 'Move: A / D or Arrow keys    Jump: Space / W (double jump!)    Dash: Shift', W / 2, 708, 19, '#ffe9a8');
  bodyText(ctx, 'Hide in hay: hold S / Down    Pause: P    Mute: M    Restart: R', W / 2, 736, 19, '#ffe9a8');

  if (g.best > 0) {
    bodyText(ctx, `Best score: ${g.best}`, W / 2, 300, 22, '#f2c14e');
  }
  bodyText(ctx, 'Corn +100   Pie slice +250 and +1 life   Chili stuns the farmer   Gravy shields one hit', W / 2, 340, 18, '#fff2d8');
}

export function drawPaused(ctx, g) {
  ctx.save();
  ctx.fillStyle = 'rgba(30, 16, 6, 0.62)';
  ctx.fillRect(0, 0, W, H);
  titleText(ctx, 'PAUSED', W / 2, 330, 72, '#ffdf8a');
  bodyText(ctx, 'Press P or click Resume to keep running.', W / 2, 400, 22, '#fff2d8');
  panel(ctx, W / 2 - 110, 450, 220, 56, 'rgba(178, 48, 42, 0.9)');
  bodyText(ctx, 'Resume', W / 2, 479, 26, '#fff2d8');
  ctx.restore();
}

export function drawCaught(ctx, g) {
  drawBackground(ctx, g.stage.id, g.scrollX, 0);
  // The farmer holding the turkey.
  ctx.save();
  ctx.translate(640, GROUND_Y);
  ctx.scale(1.4, 1.4);
  drawFarmer(ctx, -40, 0, { runPhase: 0, state: 'PATROL', lookDir: 1, stunned: false, lunge: false });
  ctx.restore();
  ctx.save();
  ctx.translate(700, 540);
  ctx.scale(1.5, 1.5);
  ctx.rotate(0.5);
  drawTurkey(ctx, 0, 0, { runPhase: 0, airborne: false, flap: 0, squash: 1, hidden: false, blink: true });
  ctx.restore();

  ctx.save();
  ctx.fillStyle = 'rgba(30, 16, 6, 0.55)';
  ctx.fillRect(0, 0, W, H);
  titleText(ctx, 'CAUGHT!', W / 2, 150, 88, '#ff6b5e');
  bodyText(ctx, 'Dinner is served... and it is you.', W / 2, 220, 26, '#fff2d8');
  bodyText(ctx, `Final score: ${Math.floor(g.score)}`, W / 2, 300, 30, '#ffdf8a');
  bodyText(ctx, `Distance: ${Math.floor(g.distanceM)} m of 1000 m`, W / 2, 340, 24, '#fff2d8');
  if (g.score >= g.best && g.score > 0) {
    bodyText(ctx, 'New best score!', W / 2, 380, 24, '#7ed957');
  }
  panel(ctx, W / 2 - 130, 430, 260, 60, 'rgba(178, 48, 42, 0.9)');
  bodyText(ctx, 'Run again (R)', W / 2, 461, 26, '#fff2d8');
  bodyText(ctx, 'Press Enter or click the button to try again.', W / 2, 540, 20, '#ffe9a8');
  ctx.restore();
}

export function drawEscaped(ctx, g, time) {
  // The wild: green hills, trees, free sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#ffe9a8');
  sky.addColorStop(0.6, '#a8d8a0');
  sky.addColorStop(1, '#7cb87a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GROUND_Y);
  ctx.fillStyle = '#ffe9a8';
  circle(ctx, 1080, 120, 52);
  ctx.fill();
  ctx.fillStyle = '#5d8a3c';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 640 - Math.sin(x * 0.004) * 30);
  ctx.lineTo(W, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  // Trees.
  for (const tx of [120, 300, 980, 1160]) {
    ctx.fillStyle = '#6e4423';
    ctx.fillRect(tx - 10, 520, 20, 140);
    ctx.fillStyle = '#3f7a34';
    circle(ctx, tx, 480, 62);
    ctx.fill();
    circle(ctx, tx - 40, 510, 40);
    ctx.fill();
    circle(ctx, tx + 40, 510, 40);
    ctx.fill();
  }
  ctx.fillStyle = '#5d8a3c';
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);

  // The turkey, free and happy among the trees, wings up.
  ctx.save();
  ctx.translate(1060, 690);
  ctx.scale(1.8, 1.8);
  drawTurkey(ctx, 0, 0, {
    runPhase: Math.sin(time * 3) * 0.5, airborne: false,
    flap: time * 6, squash: 1, hidden: false, blink: false,
  });
  ctx.restore();

  titleText(ctx, 'ESCAPED!', W / 2, 130, 88, '#7ed957');
  bodyText(ctx, 'You made it to the wild!', W / 2, 200, 30, '#fff2d8');
  bodyText(ctx, 'The farmer can keep the recipe. The wild is all yours now.', W / 2, 244, 22, '#fff2d8');
  bodyText(ctx, `Final score: ${Math.floor(g.score)}`, W / 2, 310, 30, '#ffdf8a');
  bodyText(ctx, `Distance: 1000 m  ·  Lives left: ${g.lives}`, W / 2, 350, 24, '#fff2d8');
  if (g.score >= g.best && g.score > 0) {
    bodyText(ctx, 'New best score!', W / 2, 390, 24, '#7ed957');
  }
  panel(ctx, W / 2 - 130, 440, 260, 60, 'rgba(63, 122, 52, 0.95)');
  bodyText(ctx, 'Run again (R)', W / 2, 471, 26, '#fff2d8');
  bodyText(ctx, 'Press Enter or click the button to run again.', W / 2, 550, 20, '#ffe9a8');
}
