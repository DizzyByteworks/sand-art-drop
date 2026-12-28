import { BLOCK_GRAINS } from './shapes.js';

export const GRID_W = 120;
export const GRID_H = 180;
export const DANGER_ROW = 26;

export class SandWorld {
  constructor() {
    this.w = GRID_W;
    this.h = GRID_H;
    this.grid = new Uint8Array(this.w * this.h);   // 0 = empty, 1..4 = colorId
    this.shade = new Int8Array(this.w * this.h);   // subtle per-grain brightness offset
    this.visited = new Uint8Array(this.w * this.h);
    this.queue = new Int32Array(this.w * this.h);
    this.particles = [];
    this.clearingCells = null;
    this.clearTimer = 0;
  }

  reset() {
    this.grid.fill(0);
    this.shade.fill(0);
    this.particles = [];
    this.clearingCells = null;
    this.clearTimer = 0;
  }

  idx(x, y) {
    return y * this.w + x;
  }

  canPlace(piece, gx, gy) {
    const rows = piece.matrix.length;
    const cols = piece.matrix[0].length;
    const pw = cols * BLOCK_GRAINS;
    const ph = rows * BLOCK_GRAINS;
    if (gx < 0 || gy < 0 || gx + pw > this.w || gy + ph > this.h) return false;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!piece.matrix[r][c]) continue;
        const x0 = gx + c * BLOCK_GRAINS;
        const y0 = gy + r * BLOCK_GRAINS;
        for (let dy = 0; dy < BLOCK_GRAINS; dy++) {
          const rowOff = (y0 + dy) * this.w + x0;
          for (let dx = 0; dx < BLOCK_GRAINS; dx++) {
            if (this.grid[rowOff + dx] !== 0) return false;
          }
        }
      }
    }
    return true;
  }

  placePiece(piece, gx, gy) {
    const rows = piece.matrix.length;
    const cols = piece.matrix[0].length;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!piece.matrix[r][c]) continue;
        const x0 = gx + c * BLOCK_GRAINS;
        const y0 = gy + r * BLOCK_GRAINS;
        for (let dy = 0; dy < BLOCK_GRAINS; dy++) {
          for (let dx = 0; dx < BLOCK_GRAINS; dx++) {
            const i = (y0 + dy) * this.w + (x0 + dx);
            this.grid[i] = piece.colorId;
            this.shade[i] = Math.floor((Math.random() - 0.5) * 34);
          }
        }
      }
    }
  }

  stepPhysics() {
    let moved = false;
    const w = this.w;
    const h = this.h;
    const g = this.grid;
    const s = this.shade;

    // Sweep bottom-up; alternate horizontal scan direction to avoid bias
    for (let y = h - 2; y >= 0; y--) {
      const leftToRight = (y & 1) === 0;
      const startX = leftToRight ? 0 : w - 1;
      const endX = leftToRight ? w : -1;
      const stepX = leftToRight ? 1 : -1;

      for (let x = startX; x !== endX; x += stepX) {
        const i = y * w + x;
        const val = g[i];
        if (val === 0) continue;

        const below = i + w;
        if (g[below] === 0) {
          g[below] = val;
          s[below] = s[i];
          g[i] = 0;
          moved = true;
          continue;
        }

        const dir = Math.random() < 0.5 ? -1 : 1;
        const x1 = x + dir;
        const x2 = x - dir;
        if (x1 >= 0 && x1 < w && g[below + dir] === 0) {
          g[below + dir] = val;
          s[below + dir] = s[i];
          g[i] = 0;
          moved = true;
        } else if (x2 >= 0 && x2 < w && g[below - dir] === 0) {
          g[below - dir] = val;
          s[below - dir] = s[i];
          g[i] = 0;
          moved = true;
        }
      }
    }
    return moved;
  }

  findSpanningClears() {
    const w = this.w;
    const h = this.h;
    const g = this.grid;
    const vis = this.visited;
    const q = this.queue;
    vis.fill(0);

    const toClear = [];

    for (let y = 0; y < h; y++) {
      const start = y * w;
      const color = g[start];
      if (color === 0 || vis[start]) continue;

      let head = 0;
      let tail = 0;
      q[tail++] = start;
      vis[start] = 1;
      let touchesRight = false;

      while (head < tail) {
        const curr = q[head++];
        const cx = curr % w;
        const cy = (curr - cx) / w;
        if (cx === w - 1) touchesRight = true;

        // 4-connected neighbors
        if (cx > 0) {
          const n = curr - 1;
          if (!vis[n] && g[n] === color) { vis[n] = 1; q[tail++] = n; }
        }
        if (cx < w - 1) {
          const n = curr + 1;
          if (!vis[n] && g[n] === color) { vis[n] = 1; q[tail++] = n; }
        }
        if (cy > 0) {
          const n = curr - w;
          if (!vis[n] && g[n] === color) { vis[n] = 1; q[tail++] = n; }
        }
        if (cy < h - 1) {
          const n = curr + w;
          if (!vis[n] && g[n] === color) { vis[n] = 1; q[tail++] = n; }
        }
      }

      if (touchesRight) {
        for (let k = 0; k < tail; k++) toClear.push(q[k]);
      }
    }

    return toClear;
  }

  spawnClearParticles(cells, palette) {
    const stride = Math.max(1, Math.floor(cells.length / 90));
    for (let i = 0; i < cells.length; i += stride) {
      const idx = cells[i];
      const colorId = this.grid[idx];
      if (!colorId) continue;
      const x = idx % this.w;
      const y = (idx - x) / this.w;
      const rgb = palette.colors[colorId - 1];
      this.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 2.2,
        vy: -Math.random() * 2.4 - 0.4,
        life: 1,
        rgb
      });
    }
  }

  updateParticles() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.life -= 0.035;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  isOverflowing() {
    for (let x = 0; x < this.w; x++) {
      if (this.grid[DANGER_ROW * this.w + x] !== 0) return true;
    }
    return false;
  }
}
