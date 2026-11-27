// obstacles.js -- everything the turkey must jump over or dodge, and every
// pickup it can grab: fences, hay bales and haystacks, crates, pitchforks,
// sliding knives, rolling pins, hot stove grates, the glowing oven, plus
// corn, pie, chili peppers and gravy boats.

import { GROUND_Y } from './art.js';
import {
  drawFence, drawHayBale, drawHaystack, drawCrate, drawPitchfork,
  drawKnife, drawRollingPin, drawStoveGrate, drawOven,
  drawCorn, drawPie, drawChili, drawGravy,
} from './art.js';

// Small seeded RNG so the ?scene= screenshots render the same layout.
export function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Height of each obstacle's top above the ground, for jump checks.
const OBSTACLE_DEFS = {
  fence: { w: 84, h: 64, damage: true },
  haybale: { w: 92, h: 56, damage: true },
  haystack: { w: 150, h: 96, damage: false, hide: true },
  crate: { w: 76, h: 76, damage: true },
  pitchfork: { w: 46, h: 128, damage: true },
  knife: { w: 130, h: 18, damage: true, slide: true },
  rollingpin: { w: 116, h: 30, damage: true, slide: true },
  grate: { w: 120, h: 16, damage: true, flat: true },
  oven: { w: 150, h: 150, damage: true },
};

const PICKUP_DEFS = {
  corn: { score: 100, label: '+100' },
  pie: { score: 250, label: '+250' },
  chili: { score: 50, label: 'SPICY!' },
  gravy: { score: 50, label: 'SHIELD!' },
};

export class ObstacleManager {
  constructor(seed) {
    this.rng = makeRng(seed || (Date.now() % 2147483647));
    this.obstacles = [];
    this.pickups = [];
    this.spawnTimer = 1.2;
    this.pickupTimer = 2.0;
    this.time = 0;
  }

  reset(seed) {
    this.rng = makeRng(seed || (Date.now() % 2147483647));
    this.obstacles = [];
    this.pickups = [];
    this.spawnTimer = 1.2;
    this.pickupTimer = 2.0;
    this.time = 0;
  }

  pick(arr) {
    return arr[Math.floor(this.rng() * arr.length)];
  }

  spawnObstacle(stage) {
    const kind = this.pick(stage.obstacles);
    const def = OBSTACLE_DEFS[kind];
    this.obstacles.push({
      kind,
      x: 1340,
      w: def.w,
      h: def.h,
      damage: def.damage,
      hide: !!def.hide,
      slide: !!def.slide,
      flat: !!def.flat,
      rot: 0,
      passed: false,
    });
  }

  spawnPickup(stage) {
    const kind = this.pick(stage.pickups);
    const high = this.rng() < 0.45;
    this.pickups.push({
      kind,
      x: 1340,
      y: high ? GROUND_Y - 150 - this.rng() * 60 : GROUND_Y - 42,
      r: 26,
      taken: false,
    });
  }

  // A fixed opening layout for deterministic screenshots.
  seedLayout(items) {
    for (const it of items) {
      if (it.kind in OBSTACLE_DEFS) {
        const def = OBSTACLE_DEFS[it.kind];
        this.obstacles.push({
          kind: it.kind, x: it.x, w: def.w, h: def.h,
          damage: def.damage, hide: !!def.hide, slide: !!def.slide,
          flat: !!def.flat, rot: 0, passed: false,
        });
      } else {
        this.pickups.push({
          kind: it.kind, x: it.x, y: it.y, r: 26, taken: false,
        });
      }
    }
    this.spawnTimer = 3.5;
    this.pickupTimer = 3.0;
  }

  nearestHaystack(x) {
    let best = null;
    let bestD = 90;
    for (const o of this.obstacles) {
      if (!o.hide) continue;
      const d = Math.abs(o.x - x);
      if (d < bestD) {
        bestD = d;
        best = o;
      }
    }
    return best;
  }

  update(dt, stage, scrollSpeed) {
    this.time += dt;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnObstacle(stage);
      const [lo, hi] = stage.spawnEvery;
      this.spawnTimer = lo + this.rng() * (hi - lo);
    }
    this.pickupTimer -= dt;
    if (this.pickupTimer <= 0) {
      this.spawnPickup(stage);
      this.pickupTimer = 2.2 + this.rng() * 2.4;
    }

    for (const o of this.obstacles) {
      o.x -= scrollSpeed * dt;
      if (o.kind === 'rollingpin') o.rot += dt * 7;
      if (o.kind === 'knife') o.x -= 60 * dt; // knives slide toward the turkey
    }
    for (const p of this.pickups) {
      p.x -= scrollSpeed * dt;
    }
    this.obstacles = this.obstacles.filter((o) => o.x + o.w / 2 > -160);
    this.pickups = this.pickups.filter((p) => p.x > -60 && !p.taken);
  }

  // Returns events for main.js: hits, pickups, cleared obstacles.
  checkCollisions(turkey) {
    const events = [];
    const tb = turkey.box;
    for (const o of this.obstacles) {
      const ob = { x: o.x - o.w / 2, y: GROUND_Y - o.h, w: o.w, h: o.h };
      const overlapX = tb.x < ob.x + ob.w && tb.x + tb.w > ob.x;
      const overlapY = tb.y < ob.y + ob.h && tb.y + tb.h > ob.y;
      if (overlapX && overlapY) {
        // Landing on top of it counts as clearing it, not a hit.
        const feetAboveTop = turkey.y <= ob.y + 14;
        if (feetAboveTop && turkey.vy >= 0 && !o.flat && !o.slide) {
          turkey.y = ob.y;
          turkey.vy = 0;
          turkey.onGround = true;
          turkey.jumps = 0;
          if (!o.passed) {
            o.passed = true;
            events.push({ type: 'cleared', score: 25, x: o.x, y: ob.y });
          }
          continue;
        }
        if (o.damage) {
          // One event per overlap; the turkey's invulnerability window
          // (set by main.js) stops the same obstacle hitting twice in a row.
          events.push({ type: 'hit', obstacle: o, x: o.x, y: ob.y });
        }
      } else if (!o.passed && o.x + o.w / 2 < tb.x) {
        o.passed = true;
        events.push({ type: 'cleared', score: 25, x: o.x, y: GROUND_Y - o.h });
      }
    }
    for (const p of this.pickups) {
      const dx = p.x - (tb.x + tb.w / 2);
      const dy = p.y - (tb.y + tb.h / 2);
      if (Math.abs(dx) < 46 && Math.abs(dy) < 52) {
        p.taken = true;
        events.push({ type: 'pickup', kind: p.kind, x: p.x, y: p.y });
      }
    }
    this.pickups = this.pickups.filter((p) => !p.taken);
    return events;
  }

  draw(ctx, time) {
    for (const o of this.obstacles) {
      const y = GROUND_Y;
      switch (o.kind) {
        case 'fence': drawFence(ctx, o.x - o.w / 2, y, o.w); break;
        case 'haybale': drawHayBale(ctx, o.x - o.w / 2, y, o.w, o.h); break;
        case 'haystack': drawHaystack(ctx, o.x, y, 1); break;
        case 'crate': drawCrate(ctx, o.x, y, 1); break;
        case 'pitchfork': drawPitchfork(ctx, o.x, y, 0.12); break;
        case 'knife': drawKnife(ctx, o.x, y - 4, Math.floor(time * 6) % 2 === 0); break;
        case 'rollingpin': drawRollingPin(ctx, o.x, y - 14, o.rot); break;
        case 'grate': drawStoveGrate(ctx, o.x - o.w / 2, y, o.w, time); break;
        case 'oven': drawOven(ctx, o.x - o.w / 2, y, time, o.w, o.h); break;
        default: break;
      }
    }
    for (const p of this.pickups) {
      const bob = Math.sin(time * 3 + p.x * 0.05) * 6;
      // Soft glow so pickups read at a glance.
      ctx.save();
      ctx.fillStyle = 'rgba(255, 220, 110, 0.25)';
      ctx.beginPath();
      ctx.arc(p.x, p.y + bob, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (p.kind === 'corn') drawCorn(ctx, p.x, p.y, bob);
      else if (p.kind === 'pie') drawPie(ctx, p.x, p.y, bob);
      else if (p.kind === 'chili') drawChili(ctx, p.x, p.y, bob);
      else drawGravy(ctx, p.x, p.y, bob);
    }
  }
}

export { PICKUP_DEFS };
