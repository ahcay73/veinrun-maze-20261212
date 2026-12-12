// VEINRUN boot: canvas, input, sound, fixed-step loop, screenshot
// scenes (?shot=start|play|boss|end&seed=N) and the status line for
// screen readers.

import { Game } from './engine.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { drawHud } from './hud.js';
import {
  drawTitle, drawHelp, drawPause, drawMutationChoice, drawSummary,
} from './screens.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const sound = new SoundBank();
const game = new Game(sound);
if (game.save.muted) sound.muted = true;
const renderer = new Renderer(canvas);
const input = new Input(canvas);

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  game.setupShot(shot, params.get('seed') || '1');
  sound.muted = true;
}

let last = performance.now();
let accumulator = 0;
const STEP = 1 / 60;
let statusTimer = 0;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  accumulator += dt;
  while (accumulator >= STEP) {
    game.update(STEP, input, renderer.playerScreen);
    accumulator -= STEP;
  }
  input.clearPressed();

  renderer.draw(game);
  const { ctx, width, height } = renderer;
  if (game.mode === 'title') {
    drawTitle(ctx, game, width, height);
  } else if (game.mode === 'summary') {
    drawSummary(ctx, game, width, height);
  } else {
    drawHud(ctx, game, width, height);
    if (game.mode === 'help') drawHelp(ctx, game, width, height);
    if (game.mode === 'pause') drawPause(ctx, game, width, height);
    if (game.mode === 'mutation') drawMutationChoice(ctx, game, width, height);
  }

  statusTimer -= dt;
  if (statusTimer <= 0) {
    statusTimer = 1;
    status.textContent = game.mode === 'play'
      ? `Floor ${game.floor} of 100, ${game.biome.name}, ${game.player.hearts} hearts, ` +
        `${game.dna} DNA, score ${game.score}. Exit ${game.exit.locked ? 'locked by the guardian' : 'open'}.`
      : `VEINRUN, ${game.mode} screen.`;
  }
}

requestAnimationFrame(frame);

// Exposed for local play-testing and screenshot checks.
window.__veinrun = { game, renderer, input, sound };
