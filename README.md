# TypeSurvive

![TypeSurvive](public/favicon.png)

A fast-paced, retro-styled infinite typing survival game built with **TypeScript**, **HTML5 Canvas**, and **Vite**. Defend your base by typing words correctly before the pixel-art enemies reach the center!

---

## 🎮 How to Play

*   **Type to survive:** Enemy characters will spawn from the edges of the screen and move towards the center input field.
*   **Target lock:** Type the first few letters of an enemy's word to lock onto them. A green neon glow will highlight the targeted enemy.
*   **Fire:** Complete the word to fire a laser and destroy the enemy.
*   **Game Over:** If an enemy reaches the center and touches your input box, the game ends.
*   **Combos:** Build your kill streak to increase your combo multiplier and earn more points.
*   **Infinite Waves:** Survive as many waves as possible. The game gets progressively faster, and words get longer every 4 waves.

## 🚀 Technologies Used

*   **TypeScript:** Strict typing for robust game logic and a maintainable architecture.
*   **HTML5 Canvas (`CanvasRenderingContext2D`):** High-performance rendering engine with dynamic glows, shadows, and particle effects.
*   **Native HTML `<input>`:** Real-time text input processing using browser-native keyboard handling for maximum compatibility and typing accuracy.
*   **Vite:** Lightning-fast local development server and bundler.

## 🛠️ Installation & Setup

1.  **Install dependencies:**
    ```bash
    npm install
    ```

2.  **Start the development server:**
    ```bash
    npm run dev
    ```

3.  **Open the game:**
    Navigate to [http://localhost:5173/](http://localhost:5173/) in your web browser.

4.  **Build for production:**
    ```bash
    npm run build
    ```
    The compiled bundle will be available in the `dist/` folder.

## 🧩 Architecture Overview

The codebase is organized into modular systems:

*   **`src/Game.ts`:** The main state machine. Manages transitions between screens (start, playing, game over) and handles the core typing logic.
*   **`src/systems/WaveManager.ts`:** Controls enemy spawn rates, speed ramping, and wave transitions.
*   **`src/systems/ParticleSystem.ts`:** A highly optimized pool-based particle engine (1,000 pre-allocated particles) that ensures zero garbage collection pauses during intense gameplay.
*   **`src/renderer/GameRenderer.ts`:** The master renderer orchestrating layered visual effects like the animated starfield, lasers, and screen shake.
*   **`src/words.ts`:** A custom dictionary categorizing 300+ words into different difficulty brackets (scaling from 4-character words up to 20-character words).

## 🔧 Game Balancing

You can tweak the game's difficulty and balance directly by editing the `src/constants.ts` file.

```typescript
// Examples of adjustable parameters:
export const SPEED_CONFIG = {
  BASE_WAVE1: 38,
  WAVE_INCREMENT: 9,
  MAX_MULTIPLIER: 1.65,
  RAMP_FRACTION: 0.60
};
```
