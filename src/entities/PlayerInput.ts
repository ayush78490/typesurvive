/**
 * PlayerInput.ts — Represents the center input field as a game entity.
 *
 * Wraps the HTML <input> element and exposes position + radius info
 * that other systems (collision, rendering) can reference without
 * knowing about DOM internals.
 */

import { Vector2D } from '../utils/Vector';
import { INPUT_CONFIG } from '../constants';

export class PlayerInput {
  private readonly el: HTMLInputElement;

  /** World-space center of the input field (= canvas center). */
  center: Vector2D;

  /** Collision radius for game-over detection. */
  readonly radius: number = INPUT_CONFIG.RADIUS;

  constructor(elementId: string, canvasWidth: number, canvasHeight: number) {
    const el = document.getElementById(elementId) as HTMLInputElement | null;
    if (!el) throw new Error(`PlayerInput: element #${elementId} not found`);
    this.el = el;

    this.center = new Vector2D(canvasWidth / 2, canvasHeight / 2);
    this.positionElement();
  }

  // ── DOM helpers ────────────────────────────────────────────────────

  /** Reposition the HTML element to sit on the canvas center. */
  positionElement(): void {
    this.el.style.left = `${this.center.x}px`;
    this.el.style.top  = `${this.center.y}px`;
  }

  /** Focus the input (called after game state changes). */
  focus(): void {
    this.el.focus();
  }

  /** Returns the current value of the input in lowercase. */
  getValue(): string {
    return this.el.value.toLowerCase();
  }

  /** Clears the input field and removes visual state classes. */
  clear(): void {
    this.el.value = '';
    this.el.classList.remove('targeted');
  }

  /** Apply the "targeted" visual state (green glow). */
  setTargeted(active: boolean): void {
    if (active) {
      this.el.classList.add('targeted');
    } else {
      this.el.classList.remove('targeted');
    }
  }

  /** Disable the input and play the destruction animation. */
  destroy(): void {
    this.el.disabled = true;
    this.el.classList.add('destroyed');
  }

  /** Re-enable and reset the input for a new game session. */
  reset(): void {
    this.el.disabled = false;
    this.el.value = '';
    this.el.classList.remove('destroyed', 'targeted');
    this.el.style.display = '';
  }

  /** Register an 'input' event listener. */
  onInput(handler: () => void): void {
    this.el.addEventListener('input', handler);
  }

  /** Register a 'keydown' event listener. */
  onKeyDown(handler: (e: KeyboardEvent) => void): void {
    this.el.addEventListener('keydown', handler);
  }

  /** Register a 'blur' event listener. */
  onBlur(handler: () => void): void {
    this.el.addEventListener('blur', handler);
  }

  // ── Resize support ─────────────────────────────────────────────────

  /** Update canvas center reference after a resize event. */
  resize(canvasWidth: number, canvasHeight: number): void {
    this.center = new Vector2D(canvasWidth / 2, canvasHeight / 2);
    this.positionElement();
  }
}
