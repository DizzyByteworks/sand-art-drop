export const BLOCK_GRAINS = 8; // Each mini-square = 8x8 sand grains

export const BASE_SHAPES = [
  [[1, 1], [1, 1]],                   // O
  [[1, 1, 1, 1]],                     // I
  [[0, 1, 0], [1, 1, 1]],             // T
  [[1, 0], [1, 0], [1, 1]],           // L
  [[0, 1], [0, 1], [1, 1]],           // J
  [[0, 1, 1], [1, 1, 0]],             // S
  [[1, 1, 0], [0, 1, 1]],             // Z
  [[1, 1, 1]],                        // 3-bar
  [[1, 1], [1, 0]]                    // Small corner
];

export function rotateMatrix(mat) {
  const rows = mat.length;
  const cols = mat[0].length;
  const out = Array.from({ length: cols }, () => Array(rows).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      out[c][rows - 1 - r] = mat[r][c];
    }
  }
  return out;
}

export function randomPiece(colorCount) {
  let matrix = BASE_SHAPES[Math.floor(Math.random() * BASE_SHAPES.length)].map((r) => [...r]);
  const rots = Math.floor(Math.random() * 4);
  for (let i = 0; i < rots; i++) matrix = rotateMatrix(matrix);
  const colorId = 1 + Math.floor(Math.random() * colorCount);
  return { matrix, colorId };
}
