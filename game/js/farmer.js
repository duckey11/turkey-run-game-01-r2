// farmer.js -- the farmer's AI: PATROL, CHASE, SEARCH and CORNER.
// He walks, spots the turkey and runs at it, loses it and looks around,
// lunges when the turkey is backed against the left edge, and gives up
// and walks away when the turkey hides while he is searching.

import { GROUND_Y } from './art.js';
import { drawFarmer, drawSpeechBubble } from './art.js';

const SEARCH_TIME = 2.0;
const LUNGE_TIME = 0.75;
const STUN_TIME = 3.0;

export class Farmer {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 60;
    this.y = GROUND_Y;
    this.w = 56;
    this.h = 140;
    this.state = 'PATROL';
    this.stateTimer = 0;
    this.lostTimer = 0;
    this.lungeTimer = 0;
    this.stunTimer = 0;
    this.retreatTimer = 0;
    this.runPhase = 0;
    this.lookDir = 1;
    this.lookTimer = 0;
    this.spotted = false;
  }

  get box() {
    return { x: this.x - this.w / 2, y: this.y - this.h, w: this.w, h: this.h };
  }

  stun(seconds = STUN_TIME) {
    this.stunTimer = seconds;
    this.state = 'STUNNED';
    this.stateTimer = 0;
  }

  get stunned() {
    return this.stunTimer > 0;
  }

  // Can the farmer see the turkey right now?
  sees(turkey, stage) {
    if (turkey.hidden) return false;
    const dx = turkey.x - this.x;
    return dx > -20 && dx < stage.farmerSight;
  }

  update(dt, turkey, stage, world) {
    // Stun freezes him, stars circling his head.
    if (this.stunTimer > 0) {
      this.stunTimer -= dt;
      this.runPhase += dt * 2;
      if (this.stunTimer <= 0) {
        this.state = 'SEARCH';
        this.stateTimer = 0;
      }
      return;
    }

    const sees = this.sees(turkey, stage);
    const prevState = this.state;
    // Speeds are world-relative: the farmer's screen speed is his world
    // speed minus the scrolling world, so a sprinting turkey (whose run
    // pushes the world faster at the right edge) pulls away from him.
    const sprint = turkey.sprintBonus || 0;

    switch (this.state) {
      case 'PATROL': {
        // After giving up he walks away to the left for a while; otherwise
        // he steadily advances, so parking at the right edge is not safe.
        if (this.retreatTimer > 0) {
          this.retreatTimer -= dt;
          this.x -= 100 * dt;
        } else {
          this.x += (stage.farmerPatrol - sprint) * dt;
        }
        this.runPhase += dt * 7;
        if (sees) {
          this.state = 'CHASE';
          this.stateTimer = 0;
          this.lostTimer = 0;
          world.onSpotted();
        }
        break;
      }
      case 'CHASE': {
        if (sees) {
          this.lostTimer = 0;
        } else {
          this.lostTimer += dt;
          if (this.lostTimer >= 2) {
            this.state = 'SEARCH';
            this.stateTimer = 0;
          }
        }
        // CORNER: turkey backed near the left edge, lunge with a speed boost.
        if (turkey.x < 150 && this.lungeTimer <= 0) {
          this.lungeTimer = LUNGE_TIME;
          world.onLunge();
        }
        let speed = stage.farmerChase - sprint;
        if (this.lungeTimer > 0) {
          this.lungeTimer -= dt;
          speed += 190;
        }
        this.x += speed * dt;
        this.runPhase += dt * 13;
        break;
      }
      case 'SEARCH': {
        // Stop, look left and right, show "?".
        this.stateTimer += dt;
        this.lookTimer -= dt;
        if (this.lookTimer <= 0) {
          this.lookDir *= -1;
          this.lookTimer = 0.55;
        }
        this.runPhase += dt * 2;
        if (sees) {
          this.state = 'CHASE';
          this.stateTimer = 0;
          this.lostTimer = 0;
          world.onSpotted();
        } else if (this.stateTimer >= SEARCH_TIME) {
          // Gives up: walks away for a bit, then patrols again.
          this.state = 'PATROL';
          this.stateTimer = 0;
          this.retreatTimer = 1.8;
          world.onGaveUp();
        }
        break;
      }
      default:
        this.state = 'PATROL';
    }

    if (prevState !== this.state) this.stateTimer = 0;
    this.x = Math.max(20, this.x);
  }

  draw(ctx) {
    const lunging = this.state === 'CHASE' && this.lungeTimer > 0;
    drawFarmer(ctx, this.x, this.y, {
      runPhase: this.runPhase,
      state: this.stunned ? 'PATROL' : this.state,
      lookDir: this.lookDir,
      stunned: this.stunned,
      lunge: lunging,
    });
    // State bubbles: "!" when chasing, "?" when searching.
    if (this.state === 'CHASE' && !this.stunned) {
      drawSpeechBubble(ctx, this.x + 6, this.y - 178, '!', '#d23b2e');
    } else if (this.state === 'SEARCH' && !this.stunned) {
      drawSpeechBubble(ctx, this.x + 6, this.y - 178, '?', '#b8862a');
    }
  }
}
