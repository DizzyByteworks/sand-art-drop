// Higher-resolution granular sand-art levels (144x144) + custom image converter
export const GRID_SIZE = 144;

export const LEVELS = [
  {
    name: 'Sunset Pyramid',
    colors: [
      [255, 99, 114],  // 1: Coral Sky
      [255, 206, 84],  // 2: Sun / Pyramid Gold
      [20, 212, 168],  // 3: Oasis Teal
      [74, 163, 240]   // 4: Sky Blue
    ],
    draw(grid, n) {
      for (let y = 6; y < n - 24; y++) {
        for (let x = 6; x < n - 6; x++) {
          const dx = x - n / 2;
          const sunDist = Math.hypot(x - n * 0.68, y - n * 0.24);
          let c = 4;
          if (y > n * 0.58) c = 3;
          else if (y > n * 0.28 && Math.abs(dx) < (y - n * 0.24) * 0.92) c = 2;
          else if (sunDist < n * 0.11) c = 2;
          else if (y > n * 0.30) c = 1;
          grid[y * n + x] = c;
        }
      }
    }
  },
  {
    name: 'Prism Heart',
    colors: [
      [255, 46, 151],  // 1: Hot Pink
      [254, 224, 64],  // 2: Gold
      [0, 235, 205],   // 3: Cyan
      [155, 93, 229]   // 4: Violet
    ],
    draw(grid, n) {
      for (let y = 6; y < n - 22; y++) {
        for (let x = 6; x < n - 6; x++) {
          const nx = (x - n / 2) / (n * 0.36);
          const ny = -(y - n * 0.42) / (n * 0.36);
          const eq = Math.pow(nx * nx + ny * ny - 1, 3) - nx * nx * ny * ny * ny;
          if (eq <= 0) {
            if (ny > 0.35) grid[y * n + x] = 1;
            else if (ny > -0.1) grid[y * n + x] = 2;
            else if (ny > -0.55) grid[y * n + x] = 3;
            else grid[y * n + x] = 4;
          }
        }
      }
    }
  },
  {
    name: 'Retro Rocket',
    colors: [
      [239, 71, 111],  // 1: Rocket Red
      [255, 209, 102], // 2: Flame Gold
      [26, 148, 196],  // 3: Space Blue
      [240, 244, 255]  // 4: Hull White
    ],
    draw(grid, n) {
      for (let y = 6; y < n - 24; y++) {
        for (let x = 16; x < n - 16; x++) {
          const dx = Math.abs(x - n / 2);
          let c = 3;
          if (y >= 18 && y < 92 && dx < Math.min(20, (y - 12) * 0.65)) c = 4;
          if (Math.hypot(x - n / 2, y - 50) < 9) c = 3;
          if (y >= 68 && y < 98 && dx >= 20 && dx < 20 + (y - 68) * 0.6) c = 1;
          if (y >= 18 && y < 34 && dx < (y - 12) * 0.65) c = 1;
          if (y >= 92 && y < 116 && dx < Math.max(0, 18 - (y - 92) * 0.65)) c = 2;
          grid[y * n + x] = c;
        }
      }
    }
  }
];

export function imageToLevel(img, paletteColors) {
  const n = GRID_SIZE;
  const off = document.createElement('canvas');
  off.width = n;
  off.height = n - 24;
  const ctx = off.getContext('2d');
  ctx.drawImage(img, 0, 0, n, n - 24);
  const data = ctx.getImageData(0, 0, n, n - 24).data;

  const pixels = new Uint8Array(n * n);
  for (let y = 0; y < n - 24; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const a = data[i * 4 + 3];
      if (a < 60) continue;
      const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
      let bestIdx = 1, bestDist = Infinity;
      for (let c = 0; c < paletteColors.length; c++) {
        const [pr, pg, pb] = paletteColors[c];
        const d = (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2;
        if (d < bestDist) { bestDist = d; bestIdx = c + 1; }
      }
      pixels[i] = bestIdx;
    }
  }
  return { name: 'Custom Sand Art', colors: paletteColors, draw(grid) { grid.set(pixels); } };
}
