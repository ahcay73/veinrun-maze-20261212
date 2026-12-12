// Title, help, pause, mutation-choice and run-summary screens. The
// title screen is screenshot 1, so it carries the whole pitch: name,
// goal, 5 biome cards, 4 difficulties, controls and best-run stats.

import { BIOMES, DIFFICULTIES, MUTATIONS, ACHIEVEMENTS } from './data.js';
import { formatTime } from './engine.js';
import { roundRect } from './render.js';

function dim(ctx, width, height, alpha = 0.62) {
  ctx.fillStyle = `rgba(4,6,14,${alpha})`;
  ctx.fillRect(0, 0, width, height);
}

function panel(ctx, x, y, w, h, fill = 'rgba(10,14,28,0.88)', stroke = 'rgba(255,255,255,0.25)') {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.4;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
}

export function drawTitle(ctx, game, width, height) {
  dim(ctx, width, height, 0.55);
  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = '#ff5d73';
  ctx.shadowBlur = 34;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 96px system-ui';
  ctx.fillText('VEINRUN', width / 2, height * 0.2);
  ctx.restore();
  ctx.fillStyle = '#ffb3ba';
  ctx.font = 'bold 21px system-ui';
  ctx.fillText('You are a rogue microbe inside a sleeping giant. Descend 100 floors, ' +
    'steal its DNA, wake it up.', width / 2, height * 0.2 + 40);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '16px system-ui';
  ctx.fillText('100 floors - 5 organ biomes - 4 maze algorithms - 8 immune enemies - ' +
    '5 guardians - 6 traps', width / 2, height * 0.2 + 68);
  ctx.fillText('12 mutations - 14 quests - 28 achievements - 90 decorations - ' +
    '24 synth sounds - 16 particles', width / 2, height * 0.2 + 92);

  // Five biome cards.
  const cardW = Math.min(218, (width - 140) / 5);
  const cardsX = width / 2 - (cardW * 5 + 16 * 4) / 2;
  const cardsY = height * 0.42;
  BIOMES.forEach((biome, i) => {
    const x = cardsX + i * (cardW + 16);
    panel(ctx, x, cardsY, cardW, 128, 'rgba(10,14,28,0.82)', biome.glow);
    ctx.fillStyle = biome.glow;
    ctx.beginPath();
    ctx.arc(x + cardW / 2, cardsY + 36, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(10,14,28,0.8)';
    ctx.beginPath();
    ctx.arc(x + cardW / 2, cardsY + 36, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px system-ui';
    ctx.fillText(biome.name, x + cardW / 2, cardsY + 76);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '13px system-ui';
    ctx.fillText(`floors ${i * 20 + 1}-${(i + 1) * 20}`, x + cardW / 2, cardsY + 96);
    ctx.fillText(biome.algorithm + ' maze', x + cardW / 2, cardsY + 114);
  });

  // Difficulty pills, keys 1-4.
  const pillW = 168;
  const pillsX = width / 2 - (pillW * 4 + 12 * 3) / 2;
  const pillsY = cardsY + 152;
  DIFFICULTIES.forEach((difficulty, i) => {
    const x = pillsX + i * (pillW + 12);
    const active = game.difficulty.id === difficulty.id;
    panel(ctx, x, pillsY, pillW, 46,
      active ? 'rgba(61,220,151,0.32)' : 'rgba(10,14,28,0.82)',
      active ? '#3ddc97' : 'rgba(255,255,255,0.3)');
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px system-ui';
    ctx.fillText(`${i + 1}  ${difficulty.name}`, x + pillW / 2, pillsY + 29);
  });

  const pulse = 0.72 + 0.28 * Math.sin(game.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#7dffce';
  ctx.font = 'bold 27px system-ui';
  ctx.fillText('PRESS ENTER OR CLICK TO DESCEND', width / 2, pillsY + 96);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.font = '15px system-ui';
  ctx.fillText('WASD / arrows / hold mouse / swipe / gamepad to swim - SPACE enzyme pulse - ' +
    'P pause - H help - M mute', width / 2, pillsY + 128);
  const save = game.save;
  ctx.fillStyle = 'rgba(255,255,255,0.66)';
  ctx.fillText(
    `best score ${save.bestScore.toLocaleString('en-US')} - deepest floor ${save.bestFloor} - ` +
    `runs ${save.runs} - escapes ${save.escapes} - achievements ${save.achievements.length}/28`,
    width / 2, pillsY + 156);
}

export function drawHelp(ctx, game, width, height) {
  dim(ctx, width, height, 0.78);
  const boxW = Math.min(760, width - 80);
  const boxH = Math.min(560, height - 80);
  const x = width / 2 - boxW / 2, y = height / 2 - boxH / 2;
  panel(ctx, x, y, boxW, boxH);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7dffce';
  ctx.font = 'bold 30px system-ui';
  ctx.fillText('HOW TO ESCAPE THE GIANT', x + 36, y + 52);
  const lines = [
    'Swim each maze to the glowing EXIT pore. The minimap fills as you',
    'explore; red dots are immune enemies, the bright dot is you.',
    '',
    'SPACE / click: enzyme pulse. It damages nearby enemies and',
    'guardians and clears antibody spit. Guardians on floors 20, 40,',
    '60, 80 and 100 lock the exit until defeated; they gain phases',
    'as their health falls.',
    '',
    'Collect DNA for score, hearts to heal, vesicles for speed and',
    'membranes for shields. Every 5 floors choose 1 of 3 mutations',
    'from 12 kinds. Finish 14 quests and 28 achievements on the way.',
    '',
    'Traps: acid pools, electric membranes, pressure valves, virus',
    'spores, bone spurs and blood-flow currents. Watch the timer,',
    'steps and score: the run is counted, and faster floors pay more.',
    '',
    'Controls: WASD/arrows, hold mouse, swipe, or gamepad stick.',
    'P pause, H help, M mute, 1-4 difficulty on the title screen.',
  ];
  ctx.fillStyle = '#ffffff';
  ctx.font = '17px system-ui';
  lines.forEach((line, i) => ctx.fillText(line, x + 36, y + 96 + i * 25));
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb3ba';
  ctx.font = 'bold 16px system-ui';
  ctx.fillText('ESC / H to return', width / 2, y + boxH - 26);
}

export function drawPause(ctx, game, width, height) {
  dim(ctx, width, height, 0.66);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px system-ui';
  ctx.fillText('PAUSED', width / 2, height * 0.42);
  ctx.font = '18px system-ui';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(`Floor ${game.floor} - ${game.biome.name} - time ${formatTime(game.runTime)} - ` +
    `score ${game.score.toLocaleString('en-US')}`, width / 2, height * 0.42 + 42);
  ctx.fillText('P / ESC resume - Q quit to title', width / 2, height * 0.42 + 76);
}

export function drawMutationChoice(ctx, game, width, height) {
  dim(ctx, width, height, 0.72);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#c6ff7d';
  ctx.font = 'bold 42px system-ui';
  ctx.fillText('MUTATE', width / 2, height * 0.24);
  ctx.fillStyle = '#ffffff';
  ctx.font = '18px system-ui';
  ctx.fillText(`Floor ${game.floorsCleared} cleared. Choose one mutation (keys 1-3) ` +
    'before descending deeper.', width / 2, height * 0.24 + 36);
  const cardW = Math.min(300, (width - 160) / 3);
  const cardsX = width / 2 - (cardW * 3 + 20 * 2) / 2;
  const cardsY = height * 0.36;
  game.mutationChoices.forEach((mutation, i) => {
    const x = cardsX + i * (cardW + 20);
    const tier = (game.mutations.get(mutation.id) || 0) + 1;
    panel(ctx, x, cardsY, cardW, 220, 'rgba(10,20,14,0.92)', '#3ddc97');
    ctx.fillStyle = '#3ddc97';
    ctx.beginPath();
    ctx.arc(x + cardW / 2, cardsY + 58, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#06281a';
    ctx.font = 'bold 24px system-ui';
    ctx.fillText(mutation.name.split(' ').map((word) => word[0]).join(''),
      x + cardW / 2, cardsY + 67);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px system-ui';
    ctx.fillText(mutation.name, x + cardW / 2, cardsY + 122);
    ctx.fillStyle = '#c6ff7d';
    ctx.font = 'bold 15px system-ui';
    ctx.fillText(`tier ${tier} / ${mutation.tiers}`, x + cardW / 2, cardsY + 148);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '15px system-ui';
    wrapText(ctx, mutation.text, x + cardW / 2, cardsY + 178, cardW - 36, 21);
    ctx.fillStyle = '#ffe95d';
    ctx.font = 'bold 17px system-ui';
    ctx.fillText(`press ${i + 1}`, x + cardW / 2, cardsY + 204);
  });
  const owned = MUTATIONS.filter((m) => (game.mutations.get(m.id) || 0) > 0)
    .map((m) => `${m.name} ${game.mutations.get(m.id)}`).join(' - ');
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.font = '14px system-ui';
  ctx.fillText(owned ? 'current: ' + owned : 'no mutations yet', width / 2, cardsY + 262);
}

export function drawSummary(ctx, game, width, height) {
  dim(ctx, width, height, 0.7);
  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = game.escaped ? '#7dffce' : '#ff5d73';
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 58px system-ui';
  ctx.fillText(game.escaped ? 'THE GIANT WAKES' : 'DIGESTED', width / 2, height * 0.16);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '18px system-ui';
  ctx.fillText(game.escaped
    ? 'You escaped through the Brain Core. Somewhere, a giant opens its eyes.'
    : `The immune system caught you on floor ${game.floor} (${game.deathSource || 'the giant'}).`,
    width / 2, height * 0.16 + 36);

  // Per-biome bars.
  const boxW = Math.min(880, width - 100);
  const x0 = width / 2 - boxW / 2;
  let y = height * 0.16 + 74;
  panel(ctx, x0, y, boxW, 196);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px system-ui';
  ctx.fillText('BIOME PROGRESS', x0 + 24, y + 32);
  BIOMES.forEach((biome, i) => {
    const stats = game.biomeStats[biome.id];
    const rowY = y + 58 + i * 27;
    ctx.fillStyle = biome.accent;
    ctx.font = 'bold 14px system-ui';
    ctx.fillText(biome.name, x0 + 24, rowY);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    roundRect(ctx, x0 + 190, rowY - 12, boxW - 430, 14, 7);
    ctx.fill();
    ctx.fillStyle = biome.glow;
    roundRect(ctx, x0 + 190, rowY - 12, (boxW - 430) * Math.min(1, stats.floors / 20), 14, 7);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '14px system-ui';
    ctx.fillText(`${stats.floors}/20 floors - ${stats.dna} DNA - ${stats.kills} kills`,
      x0 + boxW - 228, rowY);
  });

  y += 216;
  panel(ctx, x0, y, boxW, 150);
  const stats = [
    ['SCORE', game.score.toLocaleString('en-US')],
    ['TIME', formatTime(game.runTime)],
    ['STEPS', String(game.player.steps)],
    ['DNA', String(game.dna)],
    ['KILLS', String(game.kills)],
    ['GUARDIANS', `${game.guardiansDown} / 5`],
    ['QUESTS', `${game.questsDone.size} / 14`],
    ['ACHIEVEMENTS', `${game.achievementsDone.size} / 28`],
  ];
  stats.forEach(([label, value], i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = x0 + 30 + col * (boxW / 4);
    const rowY = y + 44 + row * 62;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    ctx.font = 'bold 12px system-ui';
    ctx.fillText(label, x, rowY);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui';
    ctx.fillText(value, x, rowY + 32);
  });

  y += 170;
  ctx.textAlign = 'center';
  const unlocked = ACHIEVEMENTS.filter((a) => game.achievementsDone.has(a.id))
    .slice(0, 8).map((a) => a.name).join(' - ');
  ctx.fillStyle = '#b98cff';
  ctx.font = '15px system-ui';
  if (unlocked) ctx.fillText('unlocked: ' + unlocked, width / 2, y);
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.fillText(`best score ${game.save.bestScore.toLocaleString('en-US')} - ` +
    `deepest floor ${game.save.bestFloor} - escapes ${game.save.escapes}`,
    width / 2, y + 28);
  const pulse = 0.72 + 0.28 * Math.sin(game.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#7dffce';
  ctx.font = 'bold 24px system-ui';
  ctx.fillText('ENTER / CLICK: DESCEND AGAIN - ESC: TITLE', width / 2, y + 68);
  ctx.globalAlpha = 1;
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let lineY = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, lineY);
      line = word;
      lineY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, lineY);
}
