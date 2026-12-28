export const PALETTES = [
  {
    name: 'Sunset Dune',
    colors: [
      [255, 107, 107], // Coral Red
      [255, 209, 102], // Warm Sand Gold
      [6, 214, 160],   // Oasis Teal
      [78, 168, 222]   // Twilight Blue
    ]
  },
  {
    name: 'Neon Arcade',
    colors: [
      [255, 46, 151],  // Hot Pink
      [0, 245, 212],   // Electric Cyan
      [254, 228, 64],  // Acid Yellow
      [155, 93, 229]   // Neon Violet
    ]
  },
  {
    name: 'Ocean Glass',
    colors: [
      [56, 189, 248],  // Sky
      [52, 211, 153],  // Seafoam
      [251, 146, 60],  // Sunset Coral
      [192, 132, 252]  // Sea Lavender
    ]
  },
  {
    name: 'Pastel Desert',
    colors: [
      [244, 162, 97],  // Terracotta
      [233, 196, 106], // Ochre
      [114, 196, 178], // Sage
      [231, 111, 81]   // Clay
    ]
  }
];

export function rgbCss([r, g, b], alpha = 1) {
  return alpha === 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha})`;
}
