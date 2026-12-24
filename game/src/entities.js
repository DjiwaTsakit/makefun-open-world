// Entities: player movement with weight, jukung sailing physics,
// wandering villagers, bird flocks and the particle pool.

import { heightAt } from './terrain.js';
import { VILLAGERS } from './world-data.js';

export class Player {
  constructor(courier, difficulty) {
    this.courier = courier;
    this.difficulty = difficulty;
    this.x = -158; this.z = 58; this.y = heightAt(this.x, this.z);
    this.yaw = 2.2;
    this.vx = 0; this.vz = 0; this.vy = 0;
    this.grounded = true;
    this.walkPhase = 0;
    this.speed = 0;
    this.stamina = 1;
    this.swimming = false;
    this.sailing = false;
  }

  placeAt(x, z, yaw) {
    this.x = x; this.z = z; this.yaw = yaw;
    this.y = Math.max(heightAt(x, z), 0);
    this.vx = 0; this.vz = 0; this.vy = 0;
  }

  update(dt, input, cameraYaw, particles, audio) {
    if (this.sailing) return;
    const groundH = heightAt(this.x, this.z);
    this.swimming = groundH < -0.9;
    let ix = 0, iz = 0;
    if (input.forward) iz += 1;
    if (input.back) iz -= 1;
    if (input.left) ix -= 1;
    if (input.right) ix += 1;
    const moving = ix !== 0 || iz !== 0;
    const sprinting = input.sprint && moving && this.stamina > 0.02 && !this.swimming;
    const baseSpeed = (this.swimming ? 3.4 : sprinting ? 11.5 : 6.8) * (this.courier.speed || 1);
    if (sprinting) {
      this.stamina = Math.max(0, this.stamina - dt * 0.16 * this.difficulty.staminaDrain / (this.courier.stamina || 1));
    } else {
      this.stamina = Math.min(1, this.stamina + dt * (moving ? 0.07 : 0.16));
    }
    if (moving) {
      const len = Math.hypot(ix, iz);
      const sin = Math.sin(cameraYaw), cos = Math.cos(cameraYaw);
      // Camera-relative: forward on screen is away from the camera.
      const wx = (iz * sin + ix * cos) / len;
      const wz = (iz * cos - ix * sin) / len;
      const accel = this.grounded ? 26 : 8;
      this.vx += wx * accel * dt;
      this.vz += wz * accel * dt;
      const targetYaw = Math.atan2(wx, wz);
      let dy = targetYaw - this.yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      this.yaw += dy * Math.min(1, dt * 11);
    }
    // Friction gives the stride its weight; slopes bleed speed uphill.
    const friction = this.grounded ? Math.exp(-dt * 7.5) : Math.exp(-dt * 0.6);
    if (!moving) { this.vx *= friction; this.vz *= friction; }
    const speedNow = Math.hypot(this.vx, this.vz);
    if (speedNow > baseSpeed) {
      const s = baseSpeed / speedNow;
      this.vx *= s; this.vz *= s;
    }
    const nx = this.x + this.vx * dt;
    const nz = this.z + this.vz * dt;
    const aheadH = heightAt(nx, nz);
    // Steep faces block; gentle slopes climb.
    if (this.grounded && aheadH - groundH > 1.5 && !this.swimming) {
      this.vx *= 0.4; this.vz *= 0.4;
    } else {
      this.x = Math.max(-355, Math.min(355, nx));
      this.z = Math.max(-355, Math.min(355, nz));
    }
    this.speed = Math.hypot(this.vx, this.vz);
    this.walkPhase += dt * this.speed * 1.55;

    if (input.jump && this.grounded && !this.swimming) {
      this.vy = 7.6;
      this.grounded = false;
      audio?.jump();
    }
    const floorY = Math.max(heightAt(this.x, this.z), this.swimming ? -0.55 : -10);
    if (!this.grounded || this.y > floorY + 0.02) {
      this.vy -= 21 * dt;
      this.y += this.vy * dt;
      if (this.y <= floorY) {
        this.y = floorY;
        this.vy = 0;
        this.grounded = true;
        particles?.burst(this.x, this.y + 0.15, this.z, 7, [0.8, 0.72, 0.55], 1.6, 0.5);
      }
    } else {
      this.y = floorY;
      this.grounded = true;
    }
    if (this.swimming && this.speed > 1 && Math.random() < dt * 9) {
      particles?.burst(this.x, 0.25, this.z, 3, [0.75, 0.95, 0.95], 1.1, 0.7);
    } else if (this.grounded && this.speed > 7 && Math.random() < dt * 7) {
      particles?.burst(this.x, this.y + 0.12, this.z, 2, [0.82, 0.74, 0.58], 0.9, 0.55);
    }
  }
}

export class Boat {
  constructor() {
    this.x = -214; this.z = 78; this.yaw = -1.35;
    this.speed = 0;
    this.heel = 0;
    this.bob = 0;
    this.sailUp = 0.3;
  }

  update(dt, input, time, gustStrength, sailBonus = 1, particles) {
    const wind = Math.sin(time * 0.23) * 0.5 + Math.sin(time * 0.071 + 2) * 0.5;
    const gust = Math.max(0, wind) * gustStrength;
    let target = 0;
    if (input.forward) target = 13.5 * sailBonus;
    if (input.back) target = -3.2;
    target += gust * 2.4 * (input.forward ? 1 : 0.25);
    this.speed += (target - this.speed) * Math.min(1, dt * 0.55);
    const turnRate = 0.62 * Math.min(1, Math.abs(this.speed) / 6 + 0.25);
    if (input.left) this.yaw += turnRate * dt;
    if (input.right) this.yaw -= turnRate * dt;
    // Gusts shove the bow sideways in Storm Season.
    this.yaw += gust * 0.05 * dt * Math.sin(time * 0.9);
    const nx = this.x + Math.sin(this.yaw) * this.speed * dt;
    const nz = this.z + Math.cos(this.yaw) * this.speed * dt;
    const depthAhead = heightAt(nx, nz);
    if (depthAhead < -0.35) {
      this.x = Math.max(-360, Math.min(360, nx));
      this.z = Math.max(-360, Math.min(360, nz));
      if (depthAhead > -1.6) this.speed *= Math.exp(-dt * 0.9); // keel drags in the shallows
    } else {
      this.speed *= Math.exp(-dt * 2.4); // beached: reverse or steer off
    }
    this.heel += ((input.left ? 0.05 : input.right ? -0.05 : 0) + gust * 0.028 - this.heel) * Math.min(1, dt * 2);
    this.bob = Math.sin(time * 1.35 + this.x * 0.05) * 0.13 + Math.cos(time * 1.05 + this.z * 0.04) * 0.1;
    this.sailUp += ((input.forward || Math.abs(this.speed) > 2 ? 1 : 0.45) - this.sailUp) * Math.min(1, dt * 1.4);
    if (Math.abs(this.speed) > 4 && particles && Math.random() < dt * 22) {
      const sternX = this.x - Math.sin(this.yaw) * 3.4;
      const sternZ = this.z - Math.cos(this.yaw) * 3.4;
      particles.burst(sternX, 0.3, sternZ, 2, [0.9, 0.98, 0.98], 1.5, 0.9);
    }
  }
}

export class Villager {
  constructor(def, index) {
    this.def = def;
    this.x = def.x; this.z = def.z;
    this.yaw = index * 1.3;
    this.walkPhase = index * 2.1;
    this.speed = 0;
    this.t = index * 0.37;
    this.courier = {
      tunic: def.color, sash: [0.95, 0.85, 0.6], skin: [0.6, 0.42, 0.28],
      hat: [0.85, 0.7, 0.42], scarf: def.color,
    };
  }

  update(dt, time) {
    this.t += dt * 0.045;
    const path = this.def.path;
    const seg = ((Math.floor(this.t) % (path.length - 1)) + path.length - 1) % (path.length - 1);
    const f = this.t - Math.floor(this.t);
    const [ax, az] = path[seg];
    const [bx, bz] = path[seg + 1];
    const nx = ax + (bx - ax) * f;
    const nz = az + (bz - az) * f;
    const dx = nx - this.x, dz = nz - this.z;
    const dist = Math.hypot(dx, dz);
    this.speed = dist / Math.max(dt, 0.001);
    if (dist > 0.01) this.yaw = Math.atan2(dx, dz);
    this.x = nx; this.z = nz;
    this.y = Math.max(heightAt(this.x, this.z), 0.2);
    this.walkPhase += dt * Math.min(this.speed, 3) * 2.2;
    this.idleBob = Math.sin(time * 2 + this.walkPhase) * 0.02;
  }
}

export function makeVillagers() {
  return VILLAGERS.map((def, i) => new Villager(def, i));
}

export class BirdFlock {
  constructor(cx, cz, radius, height, count = 7) {
    this.cx = cx; this.cz = cz; this.radius = radius; this.height = height;
    this.birds = Array.from({ length: count }, (_, i) => ({
      offset: (i / count) * Math.PI * 2,
      r: radius * (0.75 + (i % 3) * 0.22),
      h: height + (i % 4) * 2.2,
      flap: i * 1.7,
    }));
  }

  update(time) {
    return this.birds.map((bird) => {
      const a = time * 0.11 + bird.offset;
      const x = this.cx + Math.cos(a) * bird.r;
      const z = this.cz + Math.sin(a) * bird.r;
      const y = bird.h + Math.sin(time * 0.7 + bird.offset) * 1.6;
      return { x, y, z, yaw: Math.atan2(-Math.sin(a), Math.cos(a)) + Math.PI, flap: time * 9 + bird.flap };
    });
  }
}

export class Particles {
  constructor(cap = 900) {
    this.cap = cap;
    this.items = [];
  }

  burst(x, y, z, count, color, spread = 1.5, life = 0.8, rise = 1.6) {
    for (let i = 0; i < count && this.items.length < this.cap; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * spread;
      this.items.push({
        x, y, z,
        vx: Math.cos(a) * r, vy: Math.random() * rise, vz: Math.sin(a) * r,
        life: life * (0.6 + Math.random() * 0.7), age: 0,
        color, size: 0.1 + Math.random() * 0.16,
      });
    }
  }

  update(dt) {
    for (const p of this.items) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vy -= 2.6 * dt;
      p.vx *= Math.exp(-dt * 1.6);
      p.vz *= Math.exp(-dt * 1.6);
    }
    this.items = this.items.filter((p) => p.age < p.life);
  }

  draw(b) {
    for (const p of this.items) {
      const fade = 1 - p.age / p.life;
      b.sphere(p.x, p.y, p.z, p.size * fade + 0.03, p.color, 0.7 * fade, 1);
    }
  }
}
