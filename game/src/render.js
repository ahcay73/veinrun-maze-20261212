// Canvas renderer: living-organ maze. Walls are membrane blocks with a
// lit top edge, floors carry the biome's 18 decoration kinds, enemies
// are drawn by type, the player is a flagellated microbe, and the exit
// is a glowing pore. Camera follows the player; the whole maze fits on
// wide screens.

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 1280;
    this.height = 720;
    this.resize();
    addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.width = innerWidth;
    this.height = innerHeight;
    this.canvas.width = Math.floor(innerWidth * dpr);
    this.canvas.height = Math.floor(innerHeight * dpr);
    this.canvas.style.width = innerWidth + 'px';
    this.canvas.style.height = innerHeight + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // World (cell) -> screen transform for this frame.
  view(game) {
    const { maze, player } = game;
    const tile = Math.max(26, Math.min(44,
      Math.min(this.width / 30, this.height / 20)));
    const viewW = this.width / tile;
    const viewH = this.height / tile;
    let camX = player.x - viewW / 2;
    let camY = player.y - viewH / 2;
    camX = Math.max(-1, Math.min(maze.w - viewW + 1, camX));
    camY = Math.max(-1, Math.min(maze.h - viewH + 1, camY));
    if (maze.w <= viewW) camX = (maze.w - viewW) / 2;
    if (maze.h <= viewH) camY = (maze.h - viewH) / 2;
    return { tile, camX, camY };
  }

  draw(game) {
    const ctx = this.ctx;
    const biome = game.biome;
    const { tile, camX, camY } = this.view(game);
    const toScreen = (x, y) => [(x - camX) * tile, (y - camY) * tile, tile];
    this.toScreen = toScreen;
    this.tile = tile;

    ctx.fillStyle = biome.floor;
    ctx.fillRect(0, 0, this.width, this.height);

    const x0 = Math.max(0, Math.floor(camX) - 1);
    const y0 = Math.max(0, Math.floor(camY) - 1);
    const x1 = Math.min(game.maze.w - 1, Math.ceil(camX + this.width / tile) + 1);
    const y1 = Math.min(game.maze.h - 1, Math.ceil(camY + this.height / tile) + 1);

    // Floor cells with checker tint and a soft pulse.
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (game.maze.walls[y][x]) continue;
        const [sx, sy] = toScreen(x, y);
        ctx.fillStyle = (x + y) % 2 === 0 ? biome.floor : biome.floorAlt;
        ctx.fillRect(sx, sy, tile + 1, tile + 1);
      }
    }

    this.drawDecorations(game, toScreen);
    this.drawTraps(game, toScreen);
    this.drawExit(game, toScreen);
    this.drawPickups(game, toScreen);

    // Walls: membrane block, lit top, darker base, rounded corners.
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (!game.maze.walls[y][x]) continue;
        const [sx, sy] = toScreen(x, y);
        const pulse = 0.92 + 0.08 * Math.sin(game.time * 1.6 + (x + y) * 0.35);
        ctx.globalAlpha = pulse;
        ctx.fillStyle = biome.wall;
        roundRect(ctx, sx + 1, sy + 3, tile - 2, tile - 2, 7);
        ctx.fill();
        ctx.fillStyle = biome.wallTop;
        roundRect(ctx, sx + 1, sy + 1, tile - 2, tile * 0.42, 7);
        ctx.fill();
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = biome.glow;
        ctx.beginPath();
        ctx.arc(sx + tile * (0.3 + ((x * 7 + y * 13) % 40) / 100),
          sy + tile * 0.24, tile * 0.055, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    for (const enemy of game.enemies) this.drawEnemy(game, enemy, toScreen);
    if (game.guardian) this.drawGuardian(game, game.guardian, toScreen);
    this.drawProjectiles(game, toScreen);
    this.drawPlayer(game, toScreen);
    game.particles.draw(ctx, toScreen);

    // Living fog vignette.
    const gradient = ctx.createRadialGradient(
      this.width / 2, this.height / 2, Math.min(this.width, this.height) * 0.42,
      this.width / 2, this.height / 2, Math.max(this.width, this.height) * 0.75);
    gradient.addColorStop(0, 'rgba(0,0,0,0)');
    gradient.addColorStop(1, biome.fog);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  drawDecorations(game, toScreen) {
    const ctx = this.ctx;
    for (const deco of game.decorations) {
      const [sx, sy, tile] = toScreen(deco.x, deco.y);
      if (sx < -tile || sy < -tile || sx > this.width + tile || sy > this.height + tile) continue;
      const r = tile * 0.13 * deco.size * (1 + 0.12 * Math.sin(game.time * 2 + deco.phase));
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = game.biome.glow;
      ctx.strokeStyle = game.biome.accent;
      const shape = deco.kind % 6;
      if (shape === 0) {
        ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
      } else if (shape === 1) {
        ctx.beginPath(); ctx.arc(sx, sy, r * 1.3, 0, Math.PI * 2);
        ctx.lineWidth = 1.6; ctx.stroke();
      } else if (shape === 2) {
        ctx.save(); ctx.translate(sx, sy); ctx.rotate(deco.phase);
        ctx.fillRect(-r, -r * 0.35, r * 2, r * 0.7); ctx.restore();
      } else if (shape === 3) {
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(sx + Math.cos(i * 2.1 + deco.phase) * r, sy + Math.sin(i * 2.1 + deco.phase) * r,
            r * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (shape === 4) {
        ctx.beginPath();
        ctx.moveTo(sx, sy - r * 1.4);
        ctx.lineTo(sx + r, sy + r);
        ctx.lineTo(sx - r, sy + r);
        ctx.closePath(); ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(sx - r * 1.4, sy + Math.sin(game.time * 3 + deco.phase) * r * 0.4);
        ctx.quadraticCurveTo(sx, sy - r, sx + r * 1.4, sy);
        ctx.lineWidth = 2; ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }

  drawTraps(game, toScreen) {
    const ctx = this.ctx;
    for (const trap of game.traps) {
      const [sx, sy, tile] = toScreen(trap.x, trap.y);
      const armed = trap.type.trigger !== 'pulse' ||
        Math.sin(game.time * 2.4 + trap.cellX) >= 0.2;
      ctx.globalAlpha = armed ? 0.85 : 0.3;
      ctx.fillStyle = trap.type.color;
      ctx.strokeStyle = trap.type.color;
      const r = tile * 0.34;
      if (trap.type.id === 'acid-pool' || trap.type.id === 'blood-flow') {
        ctx.beginPath();
        ctx.ellipse(sx, sy, r * 1.15, r * 0.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${Math.round(tile * 0.34)}px system-ui`;
        ctx.textAlign = 'center';
        ctx.fillText(trap.type.id === 'blood-flow' ? '>>' : '~', sx, sy + tile * 0.12);
      } else if (trap.type.id === 'bone-spur') {
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(sx + i * r * 0.7 - r * 0.3, sy + r * 0.8);
          ctx.lineTo(sx + i * r * 0.7, sy - r * 0.9);
          ctx.lineTo(sx + i * r * 0.7 + r * 0.3, sy + r * 0.8);
          ctx.closePath(); ctx.fill();
        }
      } else if (trap.type.id === 'electric-membrane') {
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(sx - r, sy);
        ctx.lineTo(sx - r * 0.3, sy - r * 0.7);
        ctx.lineTo(sx + r * 0.2, sy + r * 0.5);
        ctx.lineTo(sx + r, sy - r * 0.4);
        ctx.stroke();
      } else if (trap.type.id === 'virus-spore') {
        ctx.beginPath(); ctx.arc(sx, sy, r * 0.55, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 2;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + game.time;
          ctx.beginPath();
          ctx.moveTo(sx + Math.cos(a) * r * 0.55, sy + Math.sin(a) * r * 0.55);
          ctx.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
          ctx.stroke();
        }
      } else { // pressure valve
        ctx.beginPath(); ctx.arc(sx, sy, r * 0.8, 0, Math.PI * 2);
        ctx.lineWidth = 3; ctx.stroke();
        ctx.beginPath(); ctx.arc(sx, sy, r * 0.3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  drawExit(game, toScreen) {
    const ctx = this.ctx;
    const [sx, sy, tile] = toScreen(game.exit.x, game.exit.y);
    const locked = game.exit.locked;
    const color = locked ? '#8a8a9a' : game.biome.accent;
    const pulse = 1 + 0.14 * Math.sin(game.time * 4);
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = locked ? 4 : 26;
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, sy, tile * 0.4 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx, sy, tile * 0.24 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(sx, sy, tile * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.round(tile * 0.36)}px system-ui`;
    ctx.textAlign = 'center';
    ctx.fillText(locked ? 'LOCKED' : 'EXIT', sx, sy - tile * 0.58);
    // Direction arrow when the exit is off-screen.
    if (sx < 0 || sy < 0 || sx > this.width || sy > this.height) {
      const cx = Math.max(46, Math.min(this.width - 46, sx));
      const cy = Math.max(90, Math.min(this.height - 46, sy));
      ctx.fillStyle = color;
      ctx.font = 'bold 15px system-ui';
      ctx.fillText('EXIT >', cx, cy);
    }
  }

  drawPickups(game, toScreen) {
    const ctx = this.ctx;
    const colors = { dna: '#7dffce', organelle: '#ff7d9a', vesicle: '#5dc8ff', membrane: '#ffe95d' };
    for (const pickup of game.pickups) {
      if (pickup.taken) continue;
      const [sx, sy, tile] = toScreen(pickup.x, pickup.y);
      if (sx < -tile || sy < -tile || sx > this.width + tile || sy > this.height + tile) continue;
      const bob = Math.sin(game.time * 3.4 + pickup.phase) * tile * 0.06;
      ctx.save();
      ctx.translate(sx, sy + bob);
      ctx.shadowColor = colors[pickup.kind];
      ctx.shadowBlur = 12;
      ctx.fillStyle = colors[pickup.kind];
      ctx.strokeStyle = colors[pickup.kind];
      if (pickup.kind === 'dna') {
        ctx.lineWidth = 2.4;
        for (const sign of [-1, 1]) {
          ctx.beginPath();
          for (let i = 0; i <= 8; i++) {
            const t = i / 8;
            const px = Math.sin(t * Math.PI * 2 + game.time * 2) * tile * 0.13 * sign;
            const py = (t - 0.5) * tile * 0.52;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
      } else if (pickup.kind === 'organelle') {
        ctx.beginPath();
        ctx.moveTo(0, tile * 0.22);
        ctx.bezierCurveTo(-tile * 0.34, -tile * 0.05, -tile * 0.16, -tile * 0.34, 0, -tile * 0.12);
        ctx.bezierCurveTo(tile * 0.16, -tile * 0.34, tile * 0.34, -tile * 0.05, 0, tile * 0.22);
        ctx.fill();
      } else if (pickup.kind === 'vesicle') {
        ctx.beginPath();
        ctx.moveTo(tile * 0.24, 0);
        ctx.lineTo(-tile * 0.2, -tile * 0.2);
        ctx.lineTo(-tile * 0.08, 0);
        ctx.lineTo(-tile * 0.2, tile * 0.2);
        ctx.closePath(); ctx.fill();
      } else {
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, tile * 0.24, -0.6, Math.PI + 0.6);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, tile * 0.13, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawEnemy(game, enemy, toScreen) {
    const ctx = this.ctx;
    const [sx, sy, tile] = toScreen(enemy.x, enemy.y);
    if (sx < -tile * 2 || sy < -tile * 2 || sx > this.width + tile * 2 || sy > this.height + tile * 2) return;
    const r = enemy.radius * tile * (1 + 0.08 * Math.sin(enemy.wobble));
    ctx.save();
    ctx.translate(sx, sy);
    ctx.shadowColor = enemy.type.color;
    ctx.shadowBlur = 10;
    ctx.fillStyle = enemy.flash > 0.4 ? '#ffffff' : enemy.type.color;
    const telegraphing = enemy.state === 'telegraph';
    if (telegraphing) {
      ctx.strokeStyle = '#ff3d5d';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.5, 0, Math.PI * 2); ctx.stroke();
    }
    // Spiky immune-cell body; spike count varies by type.
    const spikes = 5 + (enemy.type.name.length % 5);
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2 + enemy.wobble * 0.3;
      const rr = i % 2 === 0 ? r * 1.18 : r * 0.82;
      const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    // Nucleus and eyes looking at the player.
    ctx.fillStyle = 'rgba(20,10,30,0.55)';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2); ctx.fill();
    const look = Math.atan2(game.player.y - enemy.y, game.player.x - enemy.x);
    ctx.fillStyle = '#ffffff';
    for (const side of [-0.35, 0.35]) {
      ctx.beginPath();
      ctx.arc(Math.cos(look + side) * r * 0.45, Math.sin(look + side) * r * 0.45,
        r * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#140a1e';
    for (const side of [-0.35, 0.35]) {
      ctx.beginPath();
      ctx.arc(Math.cos(look + side) * r * 0.52, Math.sin(look + side) * r * 0.52,
        r * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    if (enemy.hp < enemy.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(sx - r, sy - r - 9, r * 2, 5);
      ctx.fillStyle = '#ff5d73';
      ctx.fillRect(sx - r, sy - r - 9, r * 2 * (enemy.hp / enemy.maxHp), 5);
    }
  }

  drawGuardian(game, guardian, toScreen) {
    const ctx = this.ctx;
    const [sx, sy, tile] = toScreen(guardian.x, guardian.y);
    const r = guardian.radius * tile * (1 + 0.06 * Math.sin(guardian.wobble * 2));
    ctx.save();
    ctx.translate(sx, sy);
    ctx.shadowColor = guardian.def.color;
    ctx.shadowBlur = 34;
    // Rotating membrane rings, one per phase.
    for (let ring = 0; ring < guardian.phase; ring++) {
      ctx.strokeStyle = guardian.def.color;
      ctx.globalAlpha = 0.75 - ring * 0.18;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, r * (1.25 + ring * 0.28), game.time * (0.8 + ring * 0.4),
        game.time * (0.8 + ring * 0.4) + Math.PI * 1.5);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = guardian.flash > 0.4 ? '#ffffff' : guardian.def.color;
    ctx.beginPath();
    const spikes = 12;
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2 + guardian.wobble * 0.22;
      const rr = i % 2 === 0 ? r * 1.14 : r * 0.84;
      const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(16,6,28,0.72)';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2); ctx.fill();
    const look = Math.atan2(game.player.y - guardian.y, game.player.x - guardian.x);
    ctx.fillStyle = '#ffffff';
    for (const side of [-0.4, 0, 0.4]) {
      ctx.beginPath();
      ctx.arc(Math.cos(look + side) * r * 0.34, Math.sin(look + side) * r * 0.34,
        r * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#140a1e';
    for (const side of [-0.4, 0, 0.4]) {
      ctx.beginPath();
      ctx.arc(Math.cos(look + side) * r * 0.42, Math.sin(look + side) * r * 0.42,
        r * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawProjectiles(game, toScreen) {
    const ctx = this.ctx;
    for (const p of game.projectiles) {
      const [sx, sy, tile] = toScreen(p.x, p.y);
      ctx.save();
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 12;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sx, sy, p.radius * tile, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawPlayer(game, toScreen) {
    const ctx = this.ctx;
    const player = game.player;
    const [sx, sy, tile] = toScreen(player.x, player.y);
    this.playerScreen = [sx, sy];
    if (player.invulnerable > 0 && Math.floor(game.time * 14) % 2 === 0 &&
        game.mode === 'play' && !game.shotMode) {
      ctx.globalAlpha = 0.45;
    }
    const r = player.radius * tile;
    ctx.save();
    ctx.translate(sx, sy);
    // Flagella tails trailing behind the facing direction.
    const facingAngle = Math.atan2(player.facing[1], player.facing[0]);
    ctx.strokeStyle = '#7dffce';
    ctx.lineWidth = 2.6;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(Math.cos(facingAngle + Math.PI + i * 0.5) * r * 0.7,
        Math.sin(facingAngle + Math.PI + i * 0.5) * r * 0.7);
      const wave = Math.sin(game.time * 12 + i * 2) * r * 0.35;
      ctx.quadraticCurveTo(
        Math.cos(facingAngle + Math.PI + i * 0.6) * r * 1.5,
        Math.sin(facingAngle + Math.PI + i * 0.6) * r * 1.5 + wave,
        Math.cos(facingAngle + Math.PI + i * 0.75) * r * 2.1,
        Math.sin(facingAngle + Math.PI + i * 0.75) * r * 2.1 + wave * 1.4);
      ctx.stroke();
    }
    ctx.shadowColor = '#7dffce';
    ctx.shadowBlur = 18;
    const body = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.2, 0, 0, r * 1.15);
    body.addColorStop(0, '#d8fff0');
    body.addColorStop(0.55, '#3ddc97');
    body.addColorStop(1, '#14805c');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(10,60,40,0.65)';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (const side of [-0.38, 0.38]) {
      ctx.beginPath();
      ctx.arc(Math.cos(facingAngle + side) * r * 0.52,
        Math.sin(facingAngle + side) * r * 0.52, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#0a2e20';
    for (const side of [-0.38, 0.38]) {
      ctx.beginPath();
      ctx.arc(Math.cos(facingAngle + side) * r * 0.62,
        Math.sin(facingAngle + side) * r * 0.62, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    if (player.shield > 0) {
      ctx.strokeStyle = '#ffe95d';
      ctx.globalAlpha = 0.8;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.45, game.time * 2, game.time * 2 + Math.PI * 1.6);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
