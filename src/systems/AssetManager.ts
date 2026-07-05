/**
 * AssetManager.ts — Loads and caches all pixel sprite images.
 *
 * Preloads all 55 PNG sprites from /public/sprites/ in parallel.
 * Failed loads are logged as warnings but don't block the game.
 * Call load() once and then getRandomSprite() at enemy spawn time.
 */

const TOTAL_SPRITES = 55;

export interface SpriteRef {
  sprite: HTMLImageElement;
  index: number;
}

export class AssetManager {
  private sprites: HTMLImageElement[] = [];
  private _loaded = false;

  /**
   * Asynchronously load all sprites.
   * @param onProgress  Optional callback called after each sprite loads.
   */
  async load(onProgress?: (loaded: number, total: number) => void): Promise<void> {
    let loadedCount = 0;

    const promises = Array.from({ length: TOTAL_SPRITES }, (_, i) => {
      const index = i + 1;
      const padded = String(index).padStart(2, '0');
      const img = new Image();
      img.src = `/sprites/sprite_${padded}.png`;

      return new Promise<HTMLImageElement>((resolve) => {
        img.onload = () => {
          loadedCount++;
          onProgress?.(loadedCount, TOTAL_SPRITES);
          resolve(img);
        };
        img.onerror = () => {
          console.warn(`[AssetManager] Failed to load sprite_${padded}.png`);
          loadedCount++;
          onProgress?.(loadedCount, TOTAL_SPRITES);
          resolve(img); // Resolve anyway — we handle broken sprites at render time.
        };
      });
    });

    this.sprites = await Promise.all(promises);
    this._loaded = true;
    console.log(`[AssetManager] Loaded ${this.sprites.length} sprites.`);
  }

  /** Retrieve a sprite by its 0-based index (wraps around). */
  getSprite(index: number): HTMLImageElement {
    return this.sprites[((index % this.sprites.length) + this.sprites.length) % this.sprites.length];
  }

  /** Pick a random sprite and return it with its index. */
  getRandomSprite(): SpriteRef {
    const index = Math.floor(Math.random() * this.sprites.length);
    return { sprite: this.sprites[index], index };
  }

  get loaded(): boolean {
    return this._loaded;
  }

  get count(): number {
    return this.sprites.length;
  }
}
