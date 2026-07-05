/**
 * main.ts — Application entry point.
 *
 * Sets up the RAF game loop and hands control to the Game class.
 * Delta time is capped at 50 ms (20 fps floor) to prevent simulation
 * explosions if the tab is backgrounded or the browser pauses.
 */

import { Game } from './Game';

const MAX_DT = 0.05; // 50 ms cap

let game: Game;
let lastTimestamp = 0;

function loop(timestamp: number): void {
  const dt = Math.min((timestamp - lastTimestamp) / 1000, MAX_DT);
  lastTimestamp = timestamp;

  game.update(dt);
  game.render();

  requestAnimationFrame(loop);
}

async function main(): Promise<void> {
  game = new Game();
  await game.init();

  lastTimestamp = performance.now();
  requestAnimationFrame(loop);
}

main().catch((err) => {
  console.error('[TypeSurvive] Fatal error during initialization:', err);
});
