// Player, the 8 immune enemy types and the 5 guardians. Movement is
// smooth in cell space with circle-vs-wall collision; chasers steer by
// BFS distance field, patrollers walk waypoints, dashers telegraph then
// lunge, antibodies spit projectiles down corridors.

import { bfsDistances } from './maze.js';

export function collides(walls, w, h, x, y, radius) {
  const minX = Math.floor(x - radius), maxX = Math.floor(x + radius);
  const minY = Math.floor(y - radius), maxY = Math.floor(y + radius);
  for (let cy = minY; cy <= maxY; cy++) {
    for (let cx = minX; cx <= maxX; cx++) {
      if (cx < 0 || cy < 0 || cx >= w || cy >= h || walls[cy][cx]) {
        const nearX = Math.max(cx, Math.min(x, cx + 1));
        const nearY = Math.max(cy, Math.min(y, cy + 1));
        if (Math.hypot(x - nearX, y - nearY) < radius) return true;
      }
    }
  }
  return false;
}

export function moveActor(actor, walls, w, h, dx, dy) {
  if (!collides(walls, w, h, actor.x + dx, actor.y, actor.radius)) actor.x += dx;
  if (!collides(walls, w, h, actor.x, actor.y + dy, actor.radius)) actor.y += dy;
}

export function makePlayer(x, y) {
  return {
    x, y, radius: 0.3, hearts: 5, maxHearts: 5, shield: 0,
    speedBoost: 0, invulnerable: 0, pulseCooldown: 0, facing: [1, 0],
    steps: 0, stepAccumulator: 0,
  };
}

export function makeEnemy(type, x, y, rng) {
  return {
    type, x, y, radius: type.radius, hp: type.hp, maxHp: type.hp,
    vx: 0, vy: 0, state: 'roam', stateTime: rng.range(0, 2),
    targetX: x, targetY: y, shootCooldown: rng.range(1, 2.5),
    dashVx: 0, dashVy: 0, flash: 0, wobble: rng.range(0, Math.PI * 2),
  };
}

export function makeGuardian(def, x, y) {
  return {
    def, x, y, radius: 0.85, hp: def.hp, maxHp: def.hp, phase: 1,
    vx: 0, vy: 0, state: 'chase', stateTime: 0, shootCooldown: 2,
    flash: 0, wobble: 0, isGuardian: true,
  };
}

function steerToward(actor, tx, ty, speed, dt, walls, w, h) {
  const dx = tx - actor.x, dy = ty - actor.y;
  const len = Math.hypot(dx, dy);
  if (len < 0.05) return;
  moveActor(actor, walls, w, h, (dx / len) * speed * dt, (dy / len) * speed * dt);
}

// One BFS field from the player, shared by every chaser this tick.
export function updateEnemies(enemies, player, maze, dt, rng, opts) {
  const { walls, w, h } = maze;
  const dist = bfsDistances(walls, w, h, Math.floor(player.x), Math.floor(player.y));
  const projectiles = [];
  for (const e of enemies) {
    e.flash = Math.max(0, e.flash - dt * 6);
    e.wobble += dt * 5;
    e.stateTime -= dt;
    const cellDist = dist[Math.floor(e.y)]?.[Math.floor(e.x)] ?? -1;
    const seesPlayer = cellDist !== -1 && cellDist <= opts.senseRange;
    const speed = e.type.speed * opts.speedMult;

    if (e.type.behavior === 'chase' && seesPlayer) {
      // Walk downhill on the BFS field toward the player.
      let best = [Math.floor(e.x), Math.floor(e.y)], bestD = cellDist;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = Math.floor(e.x) + dx, ny = Math.floor(e.y) + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const d = dist[ny][nx];
        if (d !== -1 && d < bestD) { bestD = d; best = [nx, ny]; }
      }
      steerToward(e, best[0] + 0.5, best[1] + 0.5, speed, dt, walls, w, h);
      if (cellDist <= 1) steerToward(e, player.x, player.y, speed, dt, walls, w, h);
    } else if (e.type.behavior === 'dash') {
      if (e.state === 'roam') {
        wander(e, maze, dt, rng, speed * 0.55);
        if (seesPlayer && cellDist <= 5 && e.stateTime <= 0) {
          e.state = 'telegraph';
          e.stateTime = 0.45;
        }
      } else if (e.state === 'telegraph') {
        const dx = player.x - e.x, dy = player.y - e.y;
        const len = Math.hypot(dx, dy) || 1;
        e.dashVx = (dx / len) * speed * 3.1;
        e.dashVy = (dy / len) * speed * 3.1;
        if (e.stateTime <= 0) { e.state = 'dash'; e.stateTime = 0.42; }
      } else if (e.state === 'dash') {
        moveActor(e, walls, w, h, e.dashVx * dt, e.dashVy * dt);
        if (e.stateTime <= 0) { e.state = 'roam'; e.stateTime = rng.range(1.2, 2.4); }
      }
    } else if (e.type.behavior === 'shoot') {
      if (seesPlayer && cellDist >= 3) {
        steerToward(e, player.x, player.y, speed * 0.7, dt, walls, w, h);
      } else {
        wander(e, maze, dt, rng, speed * 0.5);
      }
      e.shootCooldown -= dt;
      if (seesPlayer && cellDist <= 7 && e.shootCooldown <= 0) {
        e.shootCooldown = rng.range(1.8, 2.8);
        const dx = player.x - e.x, dy = player.y - e.y;
        const len = Math.hypot(dx, dy) || 1;
        projectiles.push({
          x: e.x, y: e.y, vx: (dx / len) * 5.2, vy: (dy / len) * 5.2,
          radius: 0.14, damage: 1, color: e.type.color, life: 2.2,
        });
      }
    } else if (e.type.behavior === 'patrol') {
      if (Math.hypot(e.targetX - e.x, e.targetY - e.y) < 0.3 || e.stateTime <= 0) {
        const open = randomOpenCell(maze, rng);
        e.targetX = open[0] + 0.5;
        e.targetY = open[1] + 0.5;
        e.stateTime = rng.range(3, 6);
      }
      steerToward(e, e.targetX, e.targetY, speed, dt, walls, w, h);
    } else {
      wander(e, maze, dt, rng, speed * 0.8);
    }
  }
  return projectiles;
}

function wander(e, maze, dt, rng, speed) {
  if (e.stateTime <= 0 || Math.hypot(e.targetX - e.x, e.targetY - e.y) < 0.25) {
    const cx = Math.floor(e.x), cy = Math.floor(e.y);
    const options = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([dx, dy]) => [cx + dx, cy + dy])
      .filter(([x, y]) => x > 0 && y > 0 && x < maze.w - 1 && y < maze.h - 1 && !maze.walls[y][x]);
    if (options.length) {
      const [tx, ty] = rng.pick(options);
      e.targetX = tx + 0.5;
      e.targetY = ty + 0.5;
    }
    e.stateTime = rng.range(0.8, 2);
  }
  steerToward(e, e.targetX, e.targetY, speed, dt, maze.walls, maze.w, maze.h);
}

export function randomOpenCell(maze, rng, minDistFrom = null, minDist = 0) {
  for (let tries = 0; tries < 200; tries++) {
    const x = rng.int(1, maze.w - 2);
    const y = rng.int(1, maze.h - 2);
    if (maze.walls[y][x]) continue;
    if (minDistFrom && Math.hypot(x - minDistFrom[0], y - minDistFrom[1]) < minDist) continue;
    return [x, y];
  }
  return [1, 1];
}

export function updateGuardian(guardian, player, maze, dt, rng, opts) {
  const projectiles = [];
  guardian.flash = Math.max(0, guardian.flash - dt * 6);
  guardian.wobble += dt * 3;
  guardian.stateTime -= dt;
  const hpFraction = guardian.hp / guardian.maxHp;
  const phase = hpFraction > 0.66 ? 1 : hpFraction > 0.33 ? 2 : 3;
  const phaseChanged = phase !== guardian.phase;
  guardian.phase = phase;
  const speed = (1.15 + phase * 0.35) * opts.speedMult;
  steerToward(guardian, player.x, player.y, speed, dt, maze.walls, maze.w, maze.h);
  guardian.shootCooldown -= dt;
  if (guardian.shootCooldown <= 0) {
    guardian.shootCooldown = Math.max(0.9, 2.4 - phase * 0.45);
    const shots = phase + 1;
    for (let i = 0; i < shots; i++) {
      const base = Math.atan2(player.y - guardian.y, player.x - guardian.x);
      const angle = base + (i - (shots - 1) / 2) * 0.32;
      projectiles.push({
        x: guardian.x, y: guardian.y,
        vx: Math.cos(angle) * 4.4, vy: Math.sin(angle) * 4.4,
        radius: 0.18, damage: 1, color: guardian.def.color, life: 3,
      });
    }
  }
  if (phaseChanged) guardian.stateTime = 1.2;
  return { projectiles, phaseChanged };
}

export function updateProjectiles(projectiles, maze, dt) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const cx = Math.floor(p.x), cy = Math.floor(p.y);
    if (p.life <= 0 || cx < 0 || cy < 0 || cx >= maze.w || cy >= maze.h || maze.walls[cy][cx]) {
      projectiles.splice(i, 1);
    }
  }
}
