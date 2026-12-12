// Heads-up display: the counted run (timer, steps, DNA, score, hearts),
// the minimap that fills as you explore, quest tracker, mutation icons,
// guardian health bar, toasts and banners.

import { MUTATIONS } from './data.js';
import { formatTime } from './engine.js';
import { roundRect } from './render.js';

function panel(ctx, x, y, w, h, fill = 'rgba(8,10,20,0.72)') {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();
}

export function drawHud(ctx, game, width, height) {
  const biome = game.biome;
  // Top-left: where and how deep.
  panel(ctx, 14, 12, 300, 74);
  ctx.textAlign = 'left';
  ctx.fillStyle = biome.accent;
  ctx.font = 'bold 21px system-ui';
  ctx.fillText(`FLOOR ${game.floor} / 100`, 28, 40);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px system-ui';
  ctx.fillText(`${biome.name} - ${biome.organ}`, 28, 62);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '12px system-ui';
  ctx.fillText(`maze: ${biome.algorithm} - ${game.difficulty.name}`, 28, 79);

  // Top-center: the counted run.
  const stats = [
    ['TIME', formatTime(game.runTime)],
    ['STEPS', String(game.player.steps)],
    ['DNA', String(game.dna)],
    ['KILLS', String(game.kills)],
    ['SCORE', game.score.toLocaleString('en-US')],
  ];
  const statW = 104;
  const statsX = width / 2 - (stats.length * statW) / 2;
  panel(ctx, statsX - 8, 12, stats.length * statW + 16, 58);
  stats.forEach(([label, value], i) => {
    const x = statsX + i * statW + statW / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = 'bold 11px system-ui';
    ctx.fillText(label, x, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px system-ui';
    ctx.fillText(value, x, 60);
  });

  // Hearts and shield under the stats.
  ctx.textAlign = 'center';
  let hearts = '';
  for (let i = 0; i < game.player.maxHearts; i++) {
    hearts += i < game.player.hearts ? '\u2665' : '\u2661';
  }
  ctx.font = '24px system-ui';
  ctx.fillStyle = '#ff5d73';
  ctx.fillText(hearts + (game.player.shield > 0 ? '  ' + '\u2b22'.repeat(game.player.shield) : ''),
    width / 2, 102);

  drawMinimap(ctx, game, width);
  drawQuestTracker(ctx, game, height);
  drawMutations(ctx, game, width, height);

  if (game.guardian) {
    const barW = Math.min(620, width - 120);
    const barX = width / 2 - barW / 2;
    panel(ctx, barX - 10, 116, barW + 20, 52);
    ctx.textAlign = 'center';
    ctx.fillStyle = game.guardian.def.color;
    ctx.font = 'bold 17px system-ui';
    ctx.fillText(`${game.guardian.def.name} - PHASE ${game.guardian.phase} / 3`, width / 2, 140);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, barX, 148, barW, 12, 6);
    ctx.fill();
    ctx.fillStyle = game.guardian.def.color;
    roundRect(ctx, barX, 148, barW * Math.max(0, game.guardian.hp / game.guardian.maxHp), 12, 6);
    ctx.fill();
  }

  // Toasts, bottom-center.
  ctx.textAlign = 'center';
  game.toasts.forEach((toast, i) => {
    const y = height - 92 - i * 30;
    ctx.globalAlpha = Math.min(1, toast.time);
    ctx.font = 'bold 16px system-ui';
    const w = ctx.measureText(toast.text).width + 36;
    panel(ctx, width / 2 - w / 2, y - 22, w, 30, 'rgba(8,10,20,0.8)');
    ctx.fillStyle = toast.color;
    ctx.fillText(toast.text, width / 2, y);
    ctx.globalAlpha = 1;
  });

  if (game.banner) {
    ctx.textAlign = 'center';
    ctx.save();
    ctx.shadowColor = biome.glow;
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px system-ui';
    ctx.fillText(game.banner.text, width / 2, height * 0.3);
    ctx.shadowBlur = 0;
    ctx.fillStyle = biome.accent;
    ctx.font = 'bold 19px system-ui';
    ctx.fillText(game.banner.sub, width / 2, height * 0.3 + 36);
    ctx.restore();
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.66)';
  ctx.font = '13px system-ui';
  ctx.fillText('WASD swim - SPACE pulse - P pause - H help - M mute', width - 16, height - 14);
}

function drawMinimap(ctx, game, width) {
  const { maze, explored, player, exit, biome } = game;
  const cell = Math.max(4, Math.min(9, Math.floor(190 / maze.w)));
  const mapW = maze.w * cell;
  const mapH = maze.h * cell;
  const x0 = width - mapW - 24;
  const y0 = 12;
  panel(ctx, x0 - 10, y0 - 6, mapW + 20, mapH + 40);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui';
  ctx.fillText(`MAP ${game.mapPercent()}% revealed`, x0, y0 + 12);
  const my = y0 + 20;
  for (let y = 0; y < maze.h; y++) {
    for (let x = 0; x < maze.w; x++) {
      if (!explored[y][x]) continue;
      ctx.fillStyle = maze.walls[y][x] ? biome.wallTop : 'rgba(255,255,255,0.28)';
      ctx.fillRect(x0 + x * cell, my + y * cell, cell - 0.5, cell - 0.5);
    }
  }
  // Exit, guardian, enemies near the player, player.
  if (explored[exit.cellY][exit.cellX]) {
    ctx.fillStyle = exit.locked ? '#9a9aaa' : biome.accent;
    ctx.beginPath();
    ctx.arc(x0 + exit.x * cell, my + exit.y * cell, cell * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }
  if (game.guardian) {
    ctx.fillStyle = game.guardian.def.color;
    ctx.beginPath();
    ctx.arc(x0 + game.guardian.x * cell, my + game.guardian.y * cell, cell * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ff5d73';
  for (const enemy of game.enemies) {
    const ex = Math.floor(enemy.x), ey = Math.floor(enemy.y);
    if (!explored[ey]?.[ex]) continue;
    ctx.fillRect(x0 + enemy.x * cell - 2, my + enemy.y * cell - 2, 4, 4);
  }
  ctx.fillStyle = '#3ddc97';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(x0 + player.x * cell, my + player.y * cell, cell * 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawQuestTracker(ctx, game, height) {
  const quest = game.activeQuest();
  if (!quest) return;
  const progress = Math.min(quest.target, game.questProgress(quest));
  panel(ctx, 14, height - 96, 360, 58);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe95d';
  ctx.font = 'bold 12px system-ui';
  ctx.fillText(`QUEST ${game.questsDone.size} / 14 done`, 28, height - 72);
  ctx.fillStyle = '#ffffff';
  ctx.font = '14px system-ui';
  const text = quest.name.length > 46 ? quest.name.slice(0, 45) + '...' : quest.name;
  ctx.fillText(`${text}  (${progress}/${quest.target})`, 28, height - 50);
}

function drawMutations(ctx, game, width, height) {
  const owned = MUTATIONS.filter((m) => (game.mutations.get(m.id) || 0) > 0);
  if (!owned.length) return;
  const boxW = 54;
  const totalW = owned.length * boxW + 16;
  const x0 = width - totalW - 14;
  const y0 = height - 84;
  panel(ctx, x0, y0, totalW, 64);
  ctx.textAlign = 'center';
  owned.forEach((mutation, i) => {
    const x = x0 + 8 + i * boxW + boxW / 2;
    ctx.fillStyle = '#c6ff7d';
    ctx.font = 'bold 19px system-ui';
    ctx.fillText(mutation.name.split(' ').map((word) => word[0]).join(''), x, y0 + 28);
    ctx.fillStyle = '#ffffff';
    ctx.font = '12px system-ui';
    ctx.fillText('tier ' + game.mutations.get(mutation.id), x, y0 + 48);
  });
}
