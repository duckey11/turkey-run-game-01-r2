// turkey.js -- the player: a turkey that runs, jumps twice, dashes and hides.
// Owns the turkey's position, physics and state; drawing lives in art.js.

import { GROUND_Y } from './art.js';
import { drawTurkey } from './art.js';

const GRAVITY = 2300;
const JUMP_VEL = 800;
const DOUBLE_JUMP_VEL = 720;
const MOVE_SPEED = 270;
const AUTO_RUN = 90;
const DASH_SPEED = 420;
const DASH_TIME = 0.26;
const DASH_COOLDOWN = 2.4;

export class Turkey {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 260;
    this.y = GROUND_Y;
    this.vy = 0;
    this.w = 56;
    this.h = 86;
    this.onGround = true;
    this.jumps = 0;
    this.runPhase = 0;
    this.flap = 0;
    this.squash = 1;
    this.squashVel = 0;
    this.dashTime = 0;
    this.dashCooldown = 0;
    this.sprintBonus = 0;
    this.hidden = false;
    this.invuln = 0;
    this.shield = false;
    this.blinkTimer = 0;
    this.blink = false;
    this.facing = 1;
  }

  get feetY() {
    return this.y;
  }

  get topY() {
    return this.y - this.h;
  }

  // Axis-aligned box used for collisions.
  get box() {
    return { x: this.x - this.w / 2, y: this.topY, w: this.w, h: this.h };
  }

  update(dt, input, world) {
    // Dash cooldown ticks down always.
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.invuln > 0) this.invuln -= dt;
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.blink = !this.blink;
      this.blinkTimer = this.blink ? 0.12 : 2.4 + Math.random() * 2;
    }

    const wasHidden = this.hidden;

    // Dash: a short burst, Shift.
    if (input.wasPressed('ShiftLeft', 'ShiftRight') && this.dashCooldown <= 0 && !this.hidden) {
      this.dashTime = DASH_TIME;
      this.dashCooldown = DASH_COOLDOWN;
      world.onDash();
    }
    const dashing = this.dashTime > 0;
    if (this.dashTime > 0) this.dashTime -= dt;

    // Horizontal movement: auto-run forward plus player steering.
    let move = AUTO_RUN;
    if (input.down('ArrowLeft', 'KeyA')) move -= MOVE_SPEED;
    if (input.down('ArrowRight', 'KeyD')) move += MOVE_SPEED;
    if (dashing) move += DASH_SPEED;
    if (this.hidden) move = 0;
    // The right edge is a soft cap: running against it sprints the world
    // forward instead, so holding Right keeps the farmer behind you.
    const newX = this.x + move * dt;
    if (newX > 780) {
      this.sprintBonus = Math.min(280, (newX - 780) / dt);
      this.x = 780;
    } else {
      this.sprintBonus = 0;
      this.x = Math.max(58, newX);
    }

    // Jump and double jump: Space / Up / W.
    if (input.wasPressed('Space', 'ArrowUp', 'KeyW')) {
      if (this.hidden) {
        this.hidden = false;
      } else if (this.onGround) {
        this.vy = -JUMP_VEL;
        this.onGround = false;
        this.jumps = 1;
        this.flap = 0;
        world.onJump();
      } else if (this.jumps < 2) {
        this.vy = -DOUBLE_JUMP_VEL;
        this.jumps = 2;
        this.flap = 0;
        world.onJump();
      }
    }

    // Hiding: Down / S next to a haystack. Moving or jumping breaks cover.
    const nearHay = world.nearestHaystack(this.x) !== null;
    if (input.down('ArrowDown', 'KeyS') && this.onGround && nearHay && !dashing) {
      if (!this.hidden) world.onHide();
      this.hidden = true;
    } else if (this.hidden && (!nearHay || input.down('ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD'))) {
      this.hidden = false;
    }
    if (wasHidden && !this.hidden) world.onUnhide();

    // Gravity.
    const wasAirborne = !this.onGround;
    this.vy += GRAVITY * dt;
    this.y += this.vy * dt;
    if (this.y >= GROUND_Y) {
      if (wasAirborne && this.vy > 500) world.onLand(this.vy);
      this.y = GROUND_Y;
      this.vy = 0;
      this.onGround = true;
      this.jumps = 0;
    } else {
      this.onGround = false;
    }

    // Animation clocks.
    const speedFactor = this.onGround ? Math.abs(move) / 240 : 0;
    this.runPhase += dt * (6 + speedFactor * 8);
    this.flap += dt * (this.onGround ? 4 : 14);

    // Squash and stretch: spring back to 1 after landing.
    const target = 1;
    this.squashVel += (target - this.squash) * 90 * dt;
    this.squashVel *= Math.max(0, 1 - 12 * dt);
    this.squash += this.squashVel * dt;
    this.squash = Math.max(0.7, Math.min(1.3, this.squash));
  }

  // Called by the world when the turkey lands hard.
  landSquash(strength) {
    this.squash = Math.max(0.72, 1 - Math.min(0.28, strength * 0.00018));
    this.squashVel = 0;
  }

  draw(ctx, time) {
    if (this.hidden) {
      // Crouched low behind the haystack, mostly out of sight.
      ctx.save();
      ctx.globalAlpha = 0.55;
      drawTurkey(ctx, this.x, this.y + 16, {
        runPhase: this.runPhase, airborne: false, flap: this.flap,
        squash: 1.25, hidden: true, blink: this.blink,
      });
      ctx.restore();
      return;
    }
    // Blink while invulnerable after a hit.
    if (this.invuln > 0 && Math.floor(time * 14) % 2 === 0) return;
    drawTurkey(ctx, this.x, this.y, {
      runPhase: this.runPhase,
      airborne: !this.onGround,
      flap: this.flap,
      squash: this.squash,
      hidden: false,
      blink: this.blink,
    });
    // Shield bubble.
    if (this.shield) {
      ctx.save();
      ctx.strokeStyle = 'rgba(120, 200, 255, 0.85)';
      ctx.lineWidth = 3;
      ctx.fillStyle = 'rgba(120, 200, 255, 0.12)';
      ctx.beginPath();
      ctx.arc(this.x, this.y - 44, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
}
