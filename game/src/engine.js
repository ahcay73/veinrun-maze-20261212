// VEINRUN engine: run state, floor generation, combat, pickups, traps,
// quests, achievements and the screenshot scenes. Rendering lives in
// render.js / hud.js / screens.js; this file owns the rules.

import {
  BIOMES, ENEMIES, TRAPS, COLLECTIBLES, MUTATIONS, QUESTS, ACHIEVEMENTS,
  DIFFICULTIES, FLOORS_TOTAL, biomeForFloor, guardianForFloor,
} from './data.js';
import { generateMaze, bfsDistances, farthestCell } from './maze.js';
import {
  makePlayer, makeEnemy, makeGuardian, moveActor, randomOpenCell,
  updateEnemies, updateGuardian, updateProjectiles,
} from './entities.js';
import { makeRng } from './random.js';
import { Particles } from './particles.js';
import { loadSave, recordRun, storeSave } from './save.js';

export class Game {
  constructor(sound) {
    this.sound = sound;
    this.save = loadSave();
    this.particles = new Particles();
    this.mode = 'title'; // title | play | mutation | pause | help | summary
    this.difficulty = DIFFICULTIES.find((d) => d.id === this.save.difficulty) || DIFFICULTIES[1];
    this.toasts = [];
    this.banner = null;
    this.time = 0;
    this.shotMode = null;
    this.newRun('veinrun-title');
    this.mode = 'title';
  }

  newRun(seedText) {
    this.seedText = seedText;
    this.rng = makeRng(seedText);
    this.floor = 1;
    this.score = 0;
    this.runTime = 0;
    this.dna = 0;
    this.kills = 0;
    this.floorsCleared = 0;
    this.guardiansDown = 0;
    this.revives = 0;
    this.noDamageFloors = 0;
    this.fastFloor = 0;
    this.plagueFloors = 0;
    this.questsDone = new Set();
    this.achievementsDone = new Set();
    this.mutations = new Map();
    this.biomeStats = {};
    for (const biome of BIOMES) this.biomeStats[biome.id] = { dna: 0, floors: 0, kills: 0 };
    this.player = makePlayer(1.5, 1.5);
    this.player.hearts = this.difficulty.hearts;
    this.player.maxHearts = this.difficulty.hearts;
    this.escaped = false;
    this.dead = false;
    this.loadFloor(1);
  }

  mutationTier(stat) {
    let total = 0;
    for (const mutation of MUTATIONS) {
      if (mutation.stat === stat) total += this.mutations.get(mutation.id) || 0;
    }
    return total;
  }

  mutationTiersTotal() {
    let total = 0;
    for (const tier of this.mutations.values()) total += tier;
    return total;
  }

  loadFloor(floor) {
    this.floor = floor;
    this.biome = biomeForFloor(floor);
    const rng = makeRng(`${this.seedText}-floor-${floor}`);
    const guardianDef = guardianForFloor(floor);
    const cols = guardianDef ? 31 : 25 + Math.min(10, Math.floor(floor / 10) * 2);
    const rows = guardianDef ? 21 : 19 + Math.min(6, Math.floor(floor / 20) * 2);
    this.maze = generateMaze(this.biome.algorithm, cols, rows, rng);
    const { walls, w, h } = this.maze;
    this.explored = Array.from({ length: h }, () => Array(w).fill(false));
    this.floorTime = 0;
    this.floorDamage = 0;
    this.projectiles = [];
    this.particles.clear();

    const dist = bfsDistances(walls, w, h, 1, 1);
    const [exitX, exitY] = farthestCell(dist, w, h);
    this.exit = { x: exitX + 0.5, y: exitY + 0.5, cellX: exitX, cellY: exitY, locked: !!guardianDef };
    this.player.x = 1.5;
    this.player.y = 1.5;
    this.player.invulnerable = 1;

    // Decorations: 18 named kinds per biome scattered on open cells.
    this.decorations = [];
    for (let i = 0; i < 90; i++) {
      const [x, y] = randomOpenCell(this.maze, rng);
      this.decorations.push({
        x: x + rng.range(0.2, 0.8), y: y + rng.range(0.2, 0.8),
        kind: rng.int(0, this.biome.decorations.length - 1),
        size: rng.range(0.5, 1.3), phase: rng.range(0, Math.PI * 2),
      });
    }

    // Collectibles: DNA everywhere, the other three kinds rarer.
    this.pickups = [];
    const dnaCount = 14 + Math.floor(floor / 4);
    for (let i = 0; i < dnaCount; i++) {
      const [x, y] = randomOpenCell(this.maze, rng, [1, 1], 3);
      this.pickups.push({ kind: 'dna', x: x + 0.5, y: y + 0.5, taken: false, phase: rng.range(0, 6) });
    }
    for (const kind of ['organelle', 'vesicle', 'membrane']) {
      const count = kind === 'organelle' ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const [x, y] = randomOpenCell(this.maze, rng, [1, 1], 5);
        this.pickups.push({ kind, x: x + 0.5, y: y + 0.5, taken: false, phase: rng.range(0, 6) });
      }
    }

    // Traps: every biome draws from all 6 kinds, denser deeper down.
    this.traps = [];
    const trapCount = 5 + Math.floor(floor / 3);
    for (let i = 0; i < trapCount; i++) {
      const [x, y] = randomOpenCell(this.maze, rng, [1, 1], 4);
      this.traps.push({ type: rng.pick(TRAPS), x: x + 0.5, y: y + 0.5, cellX: x, cellY: y, cooldown: 0 });
    }

    // Enemies: roster unlocks across biomes, count scales with floor.
    this.enemies = [];
    const biomeIndex = BIOMES.indexOf(this.biome);
    const roster = ENEMIES.slice(0, 3 + biomeIndex + 1);
    const enemyCount = Math.round((4 + floor * 0.22) * this.difficulty.enemyCount);
    for (let i = 0; i < enemyCount; i++) {
      const [x, y] = randomOpenCell(this.maze, rng, [1, 1], 7);
      this.enemies.push(makeEnemy(rng.pick(roster), x + 0.5, y + 0.5, rng));
    }

    this.guardian = guardianDef
      ? makeGuardian(guardianDef, this.exit.x, this.exit.y)
      : null;
    if (this.guardian) {
      this.banner = { text: guardianDef.name, sub: 'Defeat the guardian to open the exit pore', time: 3 };
      this.sound.play('guardian-roar');
    } else if (floor > 1 && (floor - 1) % 20 === 0) {
      this.banner = { text: this.biome.name, sub: `You enter ${this.biome.organ}`, time: 3 };
    }
    this.revealAroundPlayer();
  }

  revealAroundPlayer() {
    const range = 4 + this.mutationTier('mapRange') * 2;
    const cx = Math.floor(this.player.x), cy = Math.floor(this.player.y);
    for (let y = cy - range; y <= cy + range; y++) {
      for (let x = cx - range; x <= cx + range; x++) {
        if (x < 0 || y < 0 || x >= this.maze.w || y >= this.maze.h) continue;
        if (Math.hypot(x - cx, y - cy) <= range) this.explored[y][x] = true;
      }
    }
  }

  mapPercent() {
    let seen = 0, total = 0;
    for (let y = 0; y < this.maze.h; y++) {
      for (let x = 0; x < this.maze.w; x++) {
        if (!this.maze.walls[y][x]) {
          total++;
          if (this.explored[y][x]) seen++;
        }
      }
    }
    return total ? Math.round((seen / total) * 100) : 0;
  }

  toast(text, color = '#ffffff') {
    this.toasts.push({ text, color, time: 3.2 });
    if (this.toasts.length > 4) this.toasts.shift();
  }

  addScore(base) {
    const mult = this.difficulty.scoreMult * (1 + this.mutationTier('scoreMult') * 0.25);
    this.score += Math.round(base * mult);
  }

  startRun() {
    const seed = 'run-' + Math.floor(Math.random() * 1e9);
    this.newRun(seed);
    this.mode = 'play';
    this.banner = { text: 'INTESTINE', sub: 'Find the glowing exit pore. Space = enzyme pulse', time: 3 };
    this.sound.ensure();
    this.sound.play('heartbeat');
  }

  update(dt, input, playerScreen) {
    this.time += dt;
    for (const toast of this.toasts) toast.time -= dt;
    this.toasts = this.toasts.filter((t) => t.time > 0);
    if (this.banner) {
      this.banner.time -= dt;
      if (this.banner.time <= 0) this.banner = null;
    }
    this.particles.update(dt);

    if (this.mode === 'title') {
      this.updateAmbient(dt);
      if (input.takePressed('enter') || input.takePressed(' ') || input.takePressed('mouse')) {
        input.clearPressed();
        this.startRun();
      }
      if (input.takePressed('h')) this.mode = 'help';
      if (input.takePressed('1')) this.setDifficulty(0);
      if (input.takePressed('2')) this.setDifficulty(1);
      if (input.takePressed('3')) this.setDifficulty(2);
      if (input.takePressed('4')) this.setDifficulty(3);
      return;
    }
    if (this.mode === 'help') {
      if (input.takePressed('escape') || input.takePressed('h') || input.takePressed('enter') || input.takePressed('mouse')) {
        input.clearPressed();
        this.mode = this.dead || this.escaped ? 'summary' : 'title';
        if (!this.dead && !this.escaped && this.floorsCleared > 0) this.mode = 'play';
      }
      return;
    }
    if (this.mode === 'pause') {
      if (input.takePressed('p') || input.takePressed('escape') || input.takePressed('enter')) this.mode = 'play';
      if (input.takePressed('q')) { this.mode = 'title'; this.newRun('veinrun-title'); this.mode = 'title'; }
      return;
    }
    if (this.mode === 'mutation') {
      for (let i = 0; i < 3; i++) {
        if (input.takePressed(String(i + 1))) this.chooseMutation(i);
      }
      return;
    }
    if (this.mode === 'summary') {
      if (input.takePressed('enter') || input.takePressed(' ') || input.takePressed('mouse')) {
        input.clearPressed();
        this.startRun();
      }
      if (input.takePressed('escape')) { this.mode = 'title'; this.newRun('veinrun-title'); this.mode = 'title'; }
      return;
    }
    if (this.mode !== 'play') return;

    if (input.takePressed('p') || input.takePressed('escape')) { this.mode = 'pause'; return; }
    if (input.takePressed('h')) { this.mode = 'help'; return; }
    if (input.takePressed('m')) {
      const muted = this.sound.toggleMute();
      this.save.muted = muted;
      storeSave(this.save);
      this.toast(muted ? 'Sound off' : 'Sound on');
    }

    this.runTime += dt;
    this.floorTime += dt;
    const player = this.player;
    player.invulnerable = Math.max(0, player.invulnerable - dt);
    player.pulseCooldown = Math.max(0, player.pulseCooldown - dt);
    player.speedBoost = Math.max(0, player.speedBoost - dt);

    // Regen mutation.
    const regenTier = this.mutationTier('regen');
    if (regenTier > 0) {
      this.regenTimer = (this.regenTimer || 0) + dt;
      if (this.regenTimer > 60 - regenTier * 15 && player.hearts < player.maxHearts) {
        this.regenTimer = 0;
        player.hearts += 1;
        this.toast('Regen Cytoplasm: +1 heart', '#ff7d9a');
        this.sound.play('heal');
      }
    }

    const [dx, dy] = input.direction(playerScreen);
    if (dx !== 0 || dy !== 0) {
      player.facing = [dx, dy];
      const speed = 4.6 * (1 + this.mutationTier('speed') * 0.12) * (player.speedBoost > 0 ? 1.45 : 1);
      const beforeX = player.x, beforeY = player.y;
      moveActor(player, this.maze.walls, this.maze.w, this.maze.h, dx * speed * dt, dy * speed * dt);
      const moved = Math.hypot(player.x - beforeX, player.y - beforeY);
      player.stepAccumulator += moved;
      if (player.stepAccumulator >= 1) {
        player.stepAccumulator -= 1;
        player.steps += 1;
        this.sound.play('step');
        this.particles.emit('mucus-drift', player.x, player.y, 1, this.biome.glow, 0.5);
      }
      if (moved < speed * dt * 0.25) this.sound.play('bump');
    }
    this.revealAroundPlayer();

    if (input.takePulse()) this.pulse();

    const enemyOpts = {
      senseRange: 9 - this.mutationTier('stealth'),
      speedMult: this.difficulty.enemySpeed * (1 - this.mutationTier('slowEnemies') * 0.08),
    };
    const spawned = updateEnemies(this.enemies, player, this.maze, dt, this.rng, enemyOpts);
    this.projectiles.push(...spawned);
    if (spawned.length) this.sound.play('spit');
    if (this.guardian) {
      const result = updateGuardian(this.guardian, player, this.maze, dt, this.rng, enemyOpts);
      this.projectiles.push(...result.projectiles);
      if (result.phaseChanged) {
        this.banner = { text: `PHASE ${this.guardian.phase}`, sub: this.guardian.def.name, time: 1.6 };
        this.sound.play('guardian-phase');
        this.particles.emit('guardian-ember', this.guardian.x, this.guardian.y, 40, this.guardian.def.color, 4);
      }
    }
    updateProjectiles(this.projectiles, this.maze, dt);

    this.checkPickups();
    this.checkTraps(dt);
    this.checkContacts();
    this.checkQuestsAndAchievements();

    // Exit pore.
    if (!this.exit.locked && Math.hypot(player.x - this.exit.x, player.y - this.exit.y) < 0.55) {
      this.clearFloor();
    }
    if (Math.random() < dt * 6) {
      this.particles.emit('exit-glow', this.exit.x, this.exit.y, 1, this.biome.accent, 0.7);
    }
  }

  updateAmbient(dt) {
    // Title screen: enemies drift so the backdrop maze feels alive.
    updateEnemies(this.enemies, this.player, this.maze, dt, this.rng,
      { senseRange: 0, speedMult: 0.5 });
    if (Math.random() < dt * 10) {
      const [x, y] = randomOpenCell(this.maze, this.rng);
      this.particles.emit('mucus-drift', x + 0.5, y + 0.5, 1, this.biome.glow, 0.4);
    }
  }

  setDifficulty(index) {
    this.difficulty = DIFFICULTIES[index];
    this.save.difficulty = this.difficulty.id;
    storeSave(this.save);
    this.toast(`Difficulty: ${this.difficulty.name}`);
    this.newRun('veinrun-title');
    this.mode = 'title';
  }

  pulse() {
    const player = this.player;
    if (player.pulseCooldown > 0) return;
    player.pulseCooldown = 0.55;
    this.sound.play('pulse');
    this.particles.emit('pulse-ring', player.x, player.y, 14, this.biome.accent, 3.2);
    const damage = 1 + this.mutationTier('pulse');
    const radius = 1.7;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (Math.hypot(e.x - player.x, e.y - player.y) <= radius + e.radius) {
        e.hp -= damage;
        e.flash = 1;
        this.particles.emit('blood-spray', e.x, e.y, 8, e.type.color, 2.6);
        if (e.hp <= 0) this.killEnemy(i);
        else this.sound.play('hit-enemy');
      }
    }
    if (this.guardian && Math.hypot(this.guardian.x - player.x, this.guardian.y - player.y) <= radius + this.guardian.radius) {
      const bossDamage = damage + this.mutationTier('bossDamage');
      this.guardian.hp -= bossDamage;
      this.guardian.flash = 1;
      this.particles.emit('guardian-ember', this.guardian.x, this.guardian.y, 16, this.guardian.def.color, 3.4);
      this.sound.play('hit-enemy');
      if (this.guardian.hp <= 0) this.killGuardian();
    }
    // Pulse also clears incoming projectiles.
    this.projectiles = this.projectiles.filter(
      (p) => Math.hypot(p.x - player.x, p.y - player.y) > radius);
  }

  killEnemy(index) {
    const e = this.enemies[index];
    this.enemies.splice(index, 1);
    this.kills += 1;
    this.biomeStats[this.biome.id].kills += 1;
    this.addScore(e.type.score);
    this.sound.play('kill-enemy');
    this.particles.emit('blood-spray', e.x, e.y, 22, e.type.color, 3.4);
    if (this.rng.chance(0.3)) {
      this.pickups.push({ kind: 'dna', x: e.x, y: e.y, taken: false, phase: 0 });
    }
  }

  killGuardian() {
    const guardian = this.guardian;
    this.guardian = null;
    this.guardiansDown += 1;
    this.exit.locked = false;
    this.addScore(1000);
    this.sound.play('guardian-down');
    this.sound.play('exit-open');
    this.banner = { text: `${guardian.def.name} DOWN`, sub: 'The exit pore is open', time: 2.6 };
    this.particles.emit('guardian-ember', guardian.x, guardian.y, 90, guardian.def.color, 5);
    this.checkQuestsAndAchievements();
  }

  checkPickups() {
    const player = this.player;
    const magnet = 0.55 + this.mutationTier('magnet') * 0.8;
    for (const pickup of this.pickups) {
      if (pickup.taken) continue;
      const dist = Math.hypot(pickup.x - player.x, pickup.y - player.y);
      if (pickup.kind === 'dna' && dist < magnet && dist > 0.4) {
        pickup.x += (player.x - pickup.x) * 0.12;
        pickup.y += (player.y - pickup.y) * 0.12;
      }
      if (dist >= 0.5) continue;
      pickup.taken = true;
      const def = COLLECTIBLES.find((c) => c.id === pickup.kind);
      this.addScore(def.score);
      if (pickup.kind === 'dna') {
        this.dna += 1;
        this.biomeStats[this.biome.id].dna += 1;
        this.sound.play(this.dna % 10 === 0 ? 'dna-big' : 'dna');
        this.particles.emit('dna-helix', pickup.x, pickup.y, 8, def.color, 1.8);
      } else if (pickup.kind === 'organelle') {
        player.hearts = Math.min(player.maxHearts, player.hearts + 1);
        this.toast('Health Organelle: +1 heart', def.color);
        this.sound.play('heal');
        this.particles.emit('heal-mote', pickup.x, pickup.y, 14, def.color, 1.6);
      } else if (pickup.kind === 'vesicle') {
        player.speedBoost = 6;
        this.toast('Speed Vesicle: swift swimming', def.color);
        this.sound.play('speed');
        this.particles.emit('speed-streak', pickup.x, pickup.y, 14, def.color, 2.4);
      } else if (pickup.kind === 'membrane') {
        player.shield = Math.min(3, player.shield + 1);
        this.toast('Shield Membrane: +1 shield', def.color);
        this.sound.play('shield');
        this.particles.emit('shield-shimmer', pickup.x, pickup.y, 14, def.color, 1.8);
      }
    }
  }

  checkTraps(dt) {
    const player = this.player;
    for (const trap of this.traps) {
      trap.cooldown = Math.max(0, trap.cooldown - dt);
      const onTrap = Math.floor(player.x) === trap.cellX && Math.floor(player.y) === trap.cellY;
      if (!onTrap || trap.cooldown > 0) continue;
      if (trap.type.trigger === 'push') {
        // Blood flow shoves the player downstream.
        moveActor(player, this.maze.walls, this.maze.w, this.maze.h, dt * 2.4, 0);
        this.particles.emit('blood-spray', player.x, player.y, 2, trap.type.color, 1.4);
        continue;
      }
      if (trap.type.trigger === 'pulse' && Math.sin(this.time * 2.4 + trap.cellX) < 0.2) continue;
      trap.cooldown = 1.1;
      const damage = Math.max(0, trap.type.damage - this.mutationTier('trapResist'));
      this.sound.play(trap.type.id === 'electric-membrane' ? 'zap' : 'trap');
      this.particles.emit(
        trap.type.id === 'acid-pool' ? 'acid-bubble'
          : trap.type.id === 'virus-spore' ? 'spore-cloud' : 'electric-arc',
        player.x, player.y, 10, trap.type.color, 2);
      if (damage > 0) this.hurtPlayer(damage, trap.type.name);
      else this.toast(`${trap.type.name} cannot pierce your Trap Skin`);
    }
  }

  checkContacts() {
    const player = this.player;
    for (const e of this.enemies) {
      if (Math.hypot(e.x - player.x, e.y - player.y) < e.radius + player.radius) {
        this.hurtPlayer(e.type.damage, e.type.name);
      }
    }
    if (this.guardian &&
        Math.hypot(this.guardian.x - player.x, this.guardian.y - player.y) < this.guardian.radius + player.radius) {
      this.hurtPlayer(1, this.guardian.def.name);
    }
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (Math.hypot(p.x - player.x, p.y - player.y) < p.radius + player.radius) {
        this.projectiles.splice(i, 1);
        this.hurtPlayer(p.damage, 'Antibody spit');
      }
    }
  }

  hurtPlayer(damage, source) {
    const player = this.player;
    if (player.invulnerable > 0 || this.dead) return;
    if (player.shield > 0) {
      player.shield -= 1;
      player.invulnerable = 1;
      this.toast(`Shield Membrane absorbed ${source}`, '#ffe95d');
      this.sound.play('shield');
      this.particles.emit('shield-shimmer', player.x, player.y, 16, '#ffe95d', 2.2);
      return;
    }
    player.hearts -= damage;
    player.invulnerable = 1.1;
    this.floorDamage += damage;
    this.sound.play('hurt');
    this.particles.emit('blood-spray', player.x, player.y, 18, '#ff5d73', 3);
    if (player.hearts <= 0) {
      const reviveTier = this.mutationTier('revive');
      if (reviveTier > this.revives) {
        this.revives += 1;
        player.hearts = Math.ceil(player.maxHearts / 2);
        player.invulnerable = 2.5;
        this.banner = { text: 'SECOND HEART', sub: 'You refuse to be digested', time: 2.2 };
        this.sound.play('heal');
        this.particles.emit('heal-mote', player.x, player.y, 40, '#ff7d9a', 3.4);
      } else {
        this.die(source);
      }
    }
  }

  die(source) {
    this.dead = true;
    this.mode = 'summary';
    this.deathSource = source;
    this.sound.play('game-over');
    this.finishRun();
  }

  clearFloor() {
    this.floorsCleared += 1;
    this.biomeStats[this.biome.id].floors += 1;
    if (this.floorDamage === 0) this.noDamageFloors += 1;
    if (this.floorTime < 20) this.fastFloor = 1;
    if (this.difficulty.id === 'plague') this.plagueFloors += 1;
    const timeBonus = Math.max(0, Math.round(300 - this.floorTime * 2));
    this.addScore(200 + this.floor * 10 + timeBonus);
    this.sound.play('floor-clear');
    this.particles.emit('exit-glow', this.exit.x, this.exit.y, 50, this.biome.accent, 4);
    this.checkQuestsAndAchievements();
    if (this.floor >= FLOORS_TOTAL) {
      this.escaped = true;
      this.mode = 'summary';
      this.finishRun();
      return;
    }
    const nextFloor = this.floor + 1;
    if (nextFloor % 5 === 1 && nextFloor > 1) {
      this.pendingFloor = nextFloor;
      this.mutationChoices = this.rollMutationChoices();
      this.mode = 'mutation';
      this.sound.play('mutation');
    } else {
      this.loadFloor(nextFloor);
      this.banner = {
        text: `FLOOR ${nextFloor}`,
        sub: `${this.biome.name} - ${this.biome.organ}`,
        time: 1.8,
      };
    }
  }

  rollMutationChoices() {
    const available = MUTATIONS.filter(
      (m) => (this.mutations.get(m.id) || 0) < m.tiers);
    return this.rng.shuffle(available).slice(0, 3);
  }

  chooseMutation(index) {
    const choice = this.mutationChoices[index];
    if (!choice) return;
    const tier = (this.mutations.get(choice.id) || 0) + 1;
    this.mutations.set(choice.id, tier);
    if (choice.stat === 'hearts') {
      this.player.maxHearts += 1;
      this.player.hearts += 1;
    }
    this.toast(`Mutation: ${choice.name} tier ${tier}`, '#c6ff7d');
    this.sound.play('mutation');
    this.loadFloor(this.pendingFloor);
    this.mode = 'play';
    this.banner = {
      text: `FLOOR ${this.floor}`,
      sub: `${this.biome.name} - ${choice.name} tier ${tier}`,
      time: 2,
    };
    this.checkQuestsAndAchievements();
  }

  questProgress(quest) {
    const stats = this.biomeStats[quest.biome];
    if (quest.metric === 'dnaBiome') return stats.dna;
    if (quest.metric === 'floorsBiome') return stats.floors;
    if (quest.metric === 'killsBiome') return stats.kills;
    if (quest.metric === 'floor') return this.floor;
    return 0;
  }

  achievementValue(metric) {
    const values = {
      floors: this.floorsCleared,
      dna: this.dna,
      kills: this.kills,
      steps: this.player.steps,
      fastFloor: this.fastFloor,
      noDamageFloors: this.noDamageFloors,
      mutationTiers: this.mutationTiersTotal(),
      quests: this.questsDone.size,
      guardians: this.guardiansDown,
      score: this.score,
      mapPercent: this.mapPercent(),
      revives: this.revives,
      plagueFloors: this.plagueFloors,
    };
    return values[metric] ?? 0;
  }

  checkQuestsAndAchievements() {
    for (const quest of QUESTS) {
      if (this.questsDone.has(quest.id)) continue;
      if (this.questProgress(quest) >= quest.target) {
        this.questsDone.add(quest.id);
        this.addScore(300);
        this.toast(`Quest complete: ${quest.name} (+300)`, '#ffe95d');
        this.sound.play('quest');
      }
    }
    for (const achievement of ACHIEVEMENTS) {
      if (this.achievementsDone.has(achievement.id)) continue;
      if (this.achievementValue(achievement.metric) >= achievement.target) {
        this.achievementsDone.add(achievement.id);
        this.toast(`Achievement: ${achievement.name}`, '#b98cff');
        this.sound.play('achievement');
      }
    }
  }

  finishRun() {
    recordRun(this.save, {
      escaped: this.escaped,
      score: this.score,
      floor: this.floor,
      time: this.runTime,
      achievements: [...this.achievementsDone],
    });
  }

  activeQuest() {
    for (const quest of QUESTS) {
      if (!this.questsDone.has(quest.id) && quest.biome === this.biome.id) return quest;
    }
    for (const quest of QUESTS) {
      if (!this.questsDone.has(quest.id)) return quest;
    }
    return null;
  }

  // Deterministic screenshot scenes: ?shot=start|play|boss|end&seed=N
  setupShot(shot, seed) {
    this.shotMode = shot;
    this.difficulty = DIFFICULTIES[1];
    if (shot === 'start') {
      this.newRun('shot-' + seed);
      this.mode = 'title';
      this.revealAll();
    } else if (shot === 'play') {
      this.newRun('shot-' + seed);
      this.mode = 'play';
      this.loadFloor(27); // Bloodstream
      this.dna = 43; this.kills = 9; this.score = 6840;
      this.runTime = 754; this.player.steps = 612;
      this.player.hearts = 4; this.player.shield = 1;
      this.mutations.set('swift-flagella', 2);
      this.mutations.set('dna-magnet', 1);
      this.mutations.set('wide-senses', 1);
      this.movePlayerToCenter();
      this.revealMost(0.75);
      this.banner = null;
      this.player.invulnerable = 999;
      for (const achievement of ACHIEVEMENTS) this.achievementsDone.add(achievement.id);
      this.toasts = [];
    } else if (shot === 'boss') {
      this.newRun('shot-' + seed);
      this.mode = 'play';
      this.loadFloor(100); // Brain Core guardian
      this.dna = 187; this.kills = 54; this.score = 31240;
      this.runTime = 2612; this.player.steps = 1980;
      this.player.hearts = 4; this.player.maxHearts = 7; this.player.shield = 2;
      this.mutations.set('pulse-gland', 3);
      this.mutations.set('guardian-bane', 2);
      this.mutations.set('thick-wall', 2);
      if (this.guardian) {
        this.guardian.hp = Math.floor(this.guardian.maxHp * 0.52);
        this.guardian.phase = 2;
        // Stage the guardian near the maze centre so the shot frames it.
        const cx = Math.floor(this.maze.w / 2), cy = Math.floor(this.maze.h / 2);
        outer: for (let r = 0; r < 9; r++) {
          for (let y = cy - r; y <= cy + r; y++) {
            for (let x = cx - r; x <= cx + r; x++) {
              if (x > 1 && y > 1 && x < this.maze.w - 2 && y < this.maze.h - 2 &&
                  !this.maze.walls[y][x]) {
                this.guardian.x = x + 0.5;
                this.guardian.y = y + 0.5;
                break outer;
              }
            }
          }
        }
        // Stand a few cells from the guardian, on an open cell.
        let placed = false;
        for (let r = 3; r <= 7 && !placed; r++) {
          for (let dy = -r; dy <= r && !placed; dy++) {
            for (let dx = -r; dx <= r && !placed; dx++) {
              if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
              const cx = Math.floor(this.guardian.x) + dx;
              const cy = Math.floor(this.guardian.y) + dy;
              if (cx > 0 && cy > 0 && cx < this.maze.w - 1 && cy < this.maze.h - 1 &&
                  !this.maze.walls[cy][cx]) {
                this.player.x = cx + 0.5;
                this.player.y = cy + 0.5;
                placed = true;
              }
            }
          }
        }
        if (!placed) { this.player.x = 1.5; this.player.y = 1.5; }
      }
      this.revealMost(0.85);
      this.banner = { text: 'PHASE 2', sub: 'THE DREAMING CORE', time: 99 };
      this.player.invulnerable = 999;
      for (const achievement of ACHIEVEMENTS) this.achievementsDone.add(achievement.id);
      this.toasts = [];
      for (let i = 0; i < 60; i++) {
        this.particles.emit('neural-spark',
          this.guardian.x + (Math.random() - 0.5) * 7,
          this.guardian.y + (Math.random() - 0.5) * 5,
          1, this.biome.glow, 1.6);
      }
    } else if (shot === 'end') {
      this.newRun('shot-' + seed);
      this.mode = 'summary';
      this.escaped = true;
      this.floor = 100;
      this.floorsCleared = 100;
      this.dna = 214; this.kills = 67; this.score = 38950;
      this.runTime = 2847; this.player.steps = 2314;
      this.guardiansDown = 5;
      for (const biome of BIOMES) {
        this.biomeStats[biome.id] = { dna: 42, floors: 20, kills: 13 };
      }
      for (const quest of QUESTS.slice(0, 11)) this.questsDone.add(quest.id);
      for (const achievement of ACHIEVEMENTS.slice(0, 14)) this.achievementsDone.add(achievement.id);
      this.mutations.set('swift-flagella', 3);
      this.mutations.set('pulse-gland', 2);
      this.mutations.set('thick-wall', 2);
      this.mutations.set('greedy-genome', 1);
      this.loadFloor(100);
      this.mode = 'summary';
      this.escaped = true;
      this.guardian = null;
      this.banner = null;
      this.toasts = [];
      this.revealAll();
    }
  }

  movePlayerToCenter() {
    const cx = Math.floor(this.maze.w / 2), cy = Math.floor(this.maze.h / 2);
    outer: for (let r = 0; r < 8; r++) {
      for (let y = cy - r; y <= cy + r; y++) {
        for (let x = cx - r; x <= cx + r; x++) {
          if (x > 0 && y > 0 && x < this.maze.w - 1 && y < this.maze.h - 1 && !this.maze.walls[y][x]) {
            this.player.x = x + 0.5;
            this.player.y = y + 0.5;
            break outer;
          }
        }
      }
    }
    this.revealAroundPlayer();
  }

  revealAll() {
    for (let y = 0; y < this.maze.h; y++) {
      for (let x = 0; x < this.maze.w; x++) this.explored[y][x] = true;
    }
  }

  revealMost(fraction) {
    const rng = makeRng('reveal-' + this.floor);
    for (let y = 0; y < this.maze.h; y++) {
      for (let x = 0; x < this.maze.w; x++) {
        if (rng.chance(fraction)) this.explored[y][x] = true;
      }
    }
    this.revealAroundPlayer();
  }
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
