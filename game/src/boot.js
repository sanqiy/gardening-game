// Sunpatch Garden — boot and game loop.
// Starts a fresh garden (or a demo scene from ?shot=1..4), wires the controls
// and draws every frame. The test hook `window.__sunpatch` exposes the live
// state so an automated playtest can read it without touching the internals.

import { freshPatch } from './garden.js';
import { drawGame, VIEW_H, VIEW_W } from './paint.js';
import { attachControls, freshUi } from './pointer.js';
import { applyScene } from './scenes.js';
import { freshSfx } from './tunes.js';

const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');

const state = freshPatch();
const ui = freshUi();
const sfx = freshSfx();

// A demo scene (?shot=1..4) replaces the fresh garden for screenshots.
const params = new URLSearchParams(window.location.search);
const shot = Number(params.get('shot') || 0);
if (shot >= 1 && shot <= 4) applyScene(state, ui, shot);

attachControls(canvas, state, ui, sfx);

// For the automated playtest: read-only-ish access to the live game.
window.__sunpatch = { state, ui, shot };

let last = performance.now();
function frame(now) {
  const t = now / 1000;
  if (ui.drops > 0) ui.drops -= 1;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawGame(ctx, state, ui, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Keep the canvas crisp on wide screens without changing its 1280x720 grid.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H, 1.4);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();
