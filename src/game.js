import { rgbCss } from './palettes.js';
import { sfx } from './audio.js';
import { GRID_SIZE, LEVELS, imageToLevel } from './levels.js';
import { getRealLevel, REAL_LEVELS } from './levelsData.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d', { alpha: false });
canvas.width = GRID_SIZE;
canvas.height = GRID_SIZE;

const ovalCanvas = document.getElementById('oval-canvas');
const ovalCtx = ovalCanvas.getContext('2d');
const streamCanvas = document.getElementById('stream-canvas');
const streamCtx = streamCanvas.getContext('2d');

const levelNumEl = document.getElementById('level-num');
const levelTitleEl = document.getElementById('level-title');
const clearedPctEl = document.getElementById('cleared-pct');
const ovalMeterEl = document.getElementById('oval-meter');
const ovalMeterFillEl = document.getElementById('oval-meter-fill');
const beltPctEl = document.getElementById('belt-pct');
const warnBadgeEl = document.getElementById('warn-badge');
const bucketGridEl = document.getElementById('bucket-grid');
const overlayEl = document.getElementById('overlay');
const modalEmojiEl = document.getElementById('modal-emoji');
const modalTitleEl = document.getElementById('modal-title');
const modalMsgEl = document.getElementById('modal-msg');
const modalBtnEl = document.getElementById('btn-modal-action');
const toastEl = document.getElementById('toast');
const boostBrushBtn = document.getElementById('boost-brush');

const N = GRID_SIZE;
const imgData = ctx.createImageData(N, N);

// Fine granular sand grid
const colorGrid = new Uint8Array(N * N);
const stateGrid = new Uint8Array(N * N); // 0=empty, 1=frozen art, 2=loose mixing sand
const shadeGrid = new Int8Array(N * N);

// Balanced oval conveyor ring: 1200 grain capacity, steady metered spout flow
const LOOP_SLOTS = 1200;
const SPOUT_RATE_PER_FRAME = 5;    // smooth, readable pouring stream
const BUCKET_DRAIN_PER_FRAME = 10; // active buckets drain faster than spout pours
let loopRing = new Uint8Array(LOOP_SLOTS);
let loopShade = new Int8Array(LOOP_SLOTS);
let loopHead = 0;
let lastPouredColor = 0;
let pourAnimTimer = 0;

// 4-column stacked bucket queue: each column is an array of { colorId, remaining, active }
let columns = [[], [], [], []];
let levelIdx = 0;
// Start with REAL_LEVELS (extracted from original game), fallback to procedural LEVELS if empty
const activeLevels = LEVELS.length > 0 ? LEVELS : [];
let currentLevel = getRealLevel(0);
let totalGrains = 1;
let clearedGrains = 0;
let brushRadius = 8;
let ended = false;
let won = false;
let scratching = false;
let scratchX = -1;
let scratchY = -1;
// Goal/coverage state from extracted level data:
// - levelTargets: number of bucket fills needed to clear the level (MainTargets in the original game)
// - levelSequences: number of active bucket sequences (SequencesCount)
// - filledBuckets: bucket fills completed so far
let levelTargets = 0;
let levelSequences = 4;
let filledBuckets = 0;

// V-funnel boundary: a smooth converging funnel so sand cascades toward the center spout,
// with the full bottom row open so sand actually reaches the spout instead of piling up.
function isInsideFunnel(x, y) {
  const funnelStart = Math.floor(N * 0.78);
  if (y < funnelStart) return true;
  const t = Math.min(1, (y - funnelStart) / (N * 0.22)); // 0..1
  const halfOpen = Math.max(N * 0.22, Math.floor((N / 2) * (1 - t * 0.62)));
  return Math.abs(x - N / 2) <= halfOpen;
}

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toastEl.classList.add('hidden'), 1100);
}

function buildBucketQueue() {
  const counts = [0, 0, 0, 0, 0];
  for (let i = 0; i < colorGrid.length; i++) if (colorGrid[i]) counts[colorGrid[i]]++;

  // Put each color in its own column so all 4 colors are ALWAYS active in the top row (100% winnable!)
  columns = [[], [], [], []];
  for (let c = 1; c <= currentLevel.colors.length; c++) {
    let rem = counts[c];
    const colIdx = (c - 1) % 4;
    while (rem > 0) {
      const chunk = rem > 520 ? Math.min(rem, 340 + Math.floor(Math.random() * 120)) : rem;
      columns[colIdx].push({ colorId: c, remaining: chunk, totalRemaining: chunk });
      rem -= chunk;
    }
  }
  renderBucketsDOM();
}

function renderBucketsDOM() {
  bucketGridEl.innerHTML = '';
  columns.forEach((col, colIdx) => {
    const colEl = document.createElement('div');
    colEl.className = 'bucket-col';

    // Show top row (interactive) + 2nd row (upcoming preview)
    for (let row = 0; row < 2; row++) {
      const b = col[row];
      const tub = document.createElement('div');
      if (!b) {
        tub.className = 'tub empty' + (row === 1 ? ' upcoming' : '');
      } else {
        const rgb = currentLevel.colors[b.colorId - 1];
        tub.className = 'tub' + (row === 1 ? ' upcoming' : ' active');
        tub.style.background = `linear-gradient(180deg, ${rgbCss(rgb)} 0%, ${rgbCss([
          Math.max(0, rgb[0] - 42),
          Math.max(0, rgb[1] - 42),
          Math.max(0, rgb[2] - 42)
        ])} 100%)`;
        
        // Add fill overlay element for visual feedback
        const fillOverlay = document.createElement('div');
        fillOverlay.className = 'tub-fill';
        fillOverlay.id = `fill-${colIdx}-${row}`;
        tub.appendChild(fillOverlay);

        const cnt = document.createElement('span');
        cnt.className = 'tub-count';
        cnt.id = `tub-${colIdx}-${row}`;
        cnt.textContent = b.remaining;
        tub.appendChild(cnt);
      }
      colEl.appendChild(tub);
    }
    bucketGridEl.appendChild(colEl);
  });
}

function updateBucketCounts() {
  columns.forEach((col, colIdx) => {
    const b = col[0];
    if (!b) return;
    const cntEl = document.getElementById(`tub-${colIdx}-0`);
    if (cntEl) cntEl.textContent = b.remaining;
    
    // Visual fill feedback: update bucket fill overlay
    const tub = cntEl?.closest('.tub');
    if (tub) {
      const fillPct = Math.max(0, Math.min(100, (1 - b.remaining / b.totalRemaining) * 100));
      tub.style.setProperty('--fill-height', `${fillPct}%`);
    }
  });
}

function loadLevel(lvl, displayNum) {
  currentLevel = lvl;
  colorGrid.fill(0);
  stateGrid.fill(0);
  shadeGrid.fill(0);
  loopRing.fill(0);
  loopShade.fill(0);
  ended = false;
  won = false;
  clearedGrains = 0;
  filledBuckets = 0;
  // Goal/coverage data from the original game level object
  levelTargets = Number(lvl.MainTargets) > 0 ? Math.floor(Number(lvl.MainTargets)) : 0;
  levelSequences = Number(lvl.SequencesCount) > 0 ? Math.floor(Number(lvl.SequencesCount)) : 4;
  // Progress toast toward the fill target (only meaningful when MainTargets exists)
  if (levelTargets > 0) {
    showToast(`Goal: fill ${levelTargets} bucket${levelTargets === 1 ? '' : 's'}`);
  }

  lvl.draw(colorGrid, N);
  totalGrains = 0;
  for (let i = 0; i < N * N; i++) {
    if (colorGrid[i] !== 0) {
      stateGrid[i] = 1;
      // Richer per-grain sand texture variation
      shadeGrid[i] = Math.floor((Math.random() - 0.5) * 44);
      totalGrains++;
    }
  }
  totalGrains = Math.max(1, totalGrains);

  levelNumEl.textContent = displayNum;
  levelTitleEl.textContent = lvl.name;
  clearedPctEl.textContent = '0%';
  beltPctEl.textContent = '0%';
  ovalMeterFillEl.style.width = '0%';
  ovalMeterEl.classList.remove('danger');
  warnBadgeEl.classList.add('hidden');
  overlayEl.classList.add('hidden');
  buildBucketQueue();
}

function dissolveAt(gx, gy) {
  let released = 0;
  const r2 = brushRadius * brushRadius;
  for (let dy = -brushRadius; dy <= brushRadius; dy++) {
    const y = gy + dy;
    if (y < 0 || y >= N) continue;
    for (let dx = -brushRadius; dx <= brushRadius; dx++) {
      if (dx * dx + dy * dy > r2) continue;
      const x = gx + dx;
      if (x < 0 || x >= N) continue;
      const i = y * N + x;
      if (stateGrid[i] === 1) {
        stateGrid[i] = 2;
        released++;
      }
    }
  }
  if (released > 0) sfx.playDrop();
}

function pointerToGrid(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    gx: Math.floor(((e.clientX - rect.left) / rect.width) * N),
    gy: Math.floor(((e.clientY - rect.top) / rect.height) * N)
  };
}

canvas.addEventListener('pointerdown', (e) => {
  if (ended) return;
  e.preventDefault();
  scratching = true;
  const { gx, gy } = pointerToGrid(e);
  scratchX = gx;
  scratchY = gy;
  dissolveAt(gx, gy);
});

canvas.addEventListener('pointermove', (e) => {
  if (!scratching || ended) return;
  e.preventDefault();
  const { gx, gy } = pointerToGrid(e);
  scratchX = gx;
  scratchY = gy;
  dissolveAt(gx, gy);
});

window.addEventListener('pointerup', () => { scratching = false; });
window.addEventListener('pointercancel', () => { scratching = false; });

function pushToLoop(colorId, shadeVal = 0) {
  // Find an empty slot near the top-center entry point of the oval loop
  for (let offset = 0; offset < LOOP_SLOTS; offset++) {
    const idx = (Math.floor(loopHead) + offset) % LOOP_SLOTS;
    if (loopRing[idx] === 0) {
      loopRing[idx] = colorId;
      loopShade[idx] = shadeVal;
      return true;
    }
  }
  return false;
}

function stepSand() {
  // Metered bottom spout: wide opening so sand actually reaches the spout instead of stacking up outside it.
  // Drains up to SPOUT_RATE_PER_FRAME grains per frame so it never floods instantly.
  const spoutHalf = Math.floor(N * 0.22);
  let poured = 0;
  for (let x = Math.floor(N / 2) - spoutHalf; x <= Math.floor(N / 2) + spoutHalf && poured < SPOUT_RATE_PER_FRAME; x++) {
    const i = (N - 1) * N + x;
    if (stateGrid[i] === 2) {
      if (pushToLoop(colorGrid[i], shadeGrid[i])) {
        lastPouredColor = colorGrid[i];
        pourAnimTimer = 10;
        colorGrid[i] = 0;
        stateGrid[i] = 0;
        poured++;
      }
    }
  }

  // Enhanced granular physics: gravity + angle of repose + pile formation + funnel wall slide
  // Angle of repose ~45° means grains can't stack steeper than one cell horizontal per one cell vertical
  for (let y = N - 2; y >= 0; y--) {
    const ltr = (y & 1) === 0;
    for (let k = 0; k < N; k++) {
      const x = ltr ? k : N - 1 - k;
      const i = y * N + x;
      if (stateGrid[i] !== 2) continue;

      const below = i + N;

      // Priority 1: Fall straight down if possible
      if (isInsideFunnel(x, y + 1) && stateGrid[below] === 0) {
        colorGrid[below] = colorGrid[i];
        stateGrid[below] = 2;
        shadeGrid[below] = shadeGrid[i];
        colorGrid[i] = 0;
        stateGrid[i] = 0;
        continue;
      }

      // Priority 2: Diagonal slide with anti-jam logic
      // Grains slide toward center when hitting funnel wall, otherwise prefer downhill with determinism
      const towardCenter = x < N / 2 ? 1 : -1;
      const atFunnelWall = !isInsideFunnel(x, y + 1);
      
      // Anti-jam: if both diagonals would be blocked, try sliding along wall instead
      let dir;
      if (atFunnelWall) {
        // At funnel wall: slide toward center (smooth pile)
        dir = towardCenter;
        const x1 = x + dir;
        if (x1 >= 0 && x1 < N && isInsideFunnel(x1, y + 1) && stateGrid[below + dir] === 0) {
          // Can move toward center
        } else {
          // Wall jam: try horizontal slide along wall toward spout opening
          const xAlt = x + (x < N/2 ? 1 : -1);
          if (xAlt >= 0 && xAlt < N && stateGrid[y*N + xAlt] === 0) {
            colorGrid[y*N + xAlt] = colorGrid[i];
            stateGrid[y*N + xAlt] = 2;
            shadeGrid[y*N + xAlt] = shadeGrid[i];
            colorGrid[i] = 0;
            stateGrid[i] = 0;
            continue;
          }
        }
      } else {
        // Angle of repose: evaluate both diagonal drops, prefer steeper side
        const leftDir = -1, rightDir = 1;
        const leftX = x + leftDir;
        const rightX = x + rightDir;
        const leftTargetIdx = below + leftDir;
        const rightTargetIdx = below + rightDir;
        
        let leftFree = false, rightFree = false;
        if (leftX >= 0 && leftX < N && isInsideFunnel(leftX, y + 1) && stateGrid[leftTargetIdx] === 0) {
          leftFree = true;
        }
        if (rightX >= 0 && rightX < N && isInsideFunnel(rightX, y + 1) && stateGrid[rightTargetIdx] === 0) {
          rightFree = true;
        }
        
        // Prefer side with free target; break ties with slight randomness toward center
        if (leftFree && rightFree) {
          // Both available: slight bias toward center for natural flow
          dir = Math.random() < 0.75 ? towardCenter : -towardCenter;
        } else if (leftFree) {
          dir = leftDir;
        } else if (rightFree) {
          dir = rightDir;
        } else {
          // Both blocked — pile up here
          continue;
        }
      }

      const x1 = x + dir;
      const x2 = x - dir;
      const x1Idx = below + dir;

      // Execute diagonal move in chosen direction
      if (x1 >= 0 && x1 < N && isInsideFunnel(x1, y + 1) && stateGrid[x1Idx] === 0) {
        colorGrid[x1Idx] = colorGrid[i];
        stateGrid[x1Idx] = 2;
        shadeGrid[x1Idx] = shadeGrid[i];
        colorGrid[i] = 0;
        stateGrid[i] = 0;
      } else if (x2 >= 0 && x2 < N && isInsideFunnel(x2, y + 1) && stateGrid[below - dir] === 0) {
        // Fallback to opposite diagonal if primary blocked
        colorGrid[below - dir] = colorGrid[i];
        stateGrid[below - dir] = 2;
        shadeGrid[below - dir] = shadeGrid[i];
        colorGrid[i] = 0;
        stateGrid[i] = 0;
      }
      // If both diagonals blocked, grain stays put (forms pile)
    }
  }
}

function stepLoopAndBuckets() {
  loopHead = (loopHead + 2.2) % LOOP_SLOTS;

  let domDirty = false;
  let filledSlots = 0;

  // All 4 top-row buckets automatically catch matching sand from the oval loop
  const activeBuckets = columns.map((col, idx) => ({ b: col[0], colIdx: idx, drained: 0 })).filter((x) => x.b);

  for (let i = 0; i < LOOP_SLOTS; i++) {
    const c = loopRing[i];
    if (c === 0) continue;

    let caught = false;
    for (const entry of activeBuckets) {
      if (entry.b.colorId === c && entry.b.remaining > 0 && entry.drained < BUCKET_DRAIN_PER_FRAME) {
        entry.b.remaining--;
        entry.drained++;
        clearedGrains++;
        loopRing[i] = 0;
        caught = true;
        if (entry.b.remaining <= 0) {
          columns[entry.colIdx].shift();
          sfx.playClear(2);
          filledBuckets++;
          if (levelTargets > 0) {
            showToast(`Bucket Filled! ${Math.min(filledBuckets, levelTargets)}/${levelTargets}`);
          } else {
            showToast('Bucket Filled!');
          }
          domDirty = true;
        }
        break;
      }
    }
    if (!caught) filledSlots++;
  }

  if (domDirty) renderBucketsDOM();
  else updateBucketCounts();

  const beltPct = Math.round((filledSlots / LOOP_SLOTS) * 100);
  beltPctEl.textContent = `${beltPct}%`;
  ovalMeterFillEl.style.width = `${beltPct}%`;
  if (beltPct >= 80) {
    ovalMeterFillEl.style.background = 'linear-gradient(90deg, #ef4444, #ff2e4d)';
    ovalMeterEl.classList.add('danger');
    warnBadgeEl.classList.remove('hidden');
  } else if (beltPct >= 55) {
    ovalMeterFillEl.style.background = 'linear-gradient(90deg, #f59e0b, #fb923c)';
    ovalMeterEl.classList.remove('danger');
    warnBadgeEl.classList.add('hidden');
  } else {
    ovalMeterFillEl.style.background = 'linear-gradient(90deg, #06c795, #38bdf8)';
    ovalMeterEl.classList.remove('danger');
    warnBadgeEl.classList.add('hidden');
  }

  const clearedPct = Math.min(100, Math.round((clearedGrains / totalGrains) * 100));
  clearedPctEl.textContent = `${clearedPct}%`;

  if (!ended) {
    const anyBucketsLeft = columns.some((c) => c.length > 0);
    const loopClogged = filledSlots >= LOOP_SLOTS * 0.92;
    // Original game win: fill all MainTargets bucket sequences (SequencesCount buckets cycle).
    // If a level has no MainTargets data, fall back to clearing all sand/buckets.
    const targetReached = levelTargets > 0 && filledBuckets >= levelTargets;
    const clearedAll = !anyBucketsLeft || clearedPct >= 100;
    if (targetReached || clearedAll) {
      ended = true;
      won = true;
      sfx.playClear(4);
      modalEmojiEl.textContent = '🎉';
      modalTitleEl.textContent = 'Level Complete!';
      modalMsgEl.textContent = levelTargets > 0
        ? `You filled all ${levelTargets} buckets in "${currentLevel.name}"!`
        : `You cleared "${currentLevel.name}"!`;
      modalBtnEl.textContent = 'Next Level';
      overlayEl.classList.remove('hidden');
      
      // Confetti celebration
      const burst = document.createElement('div');
      burst.className = 'confetti-burst';
      const emojis = ['🎉', '✨', '🌟', '🎊', '💫', '⭐', '🎈', '🎁', '🏆', '🎯', '🎪', '🎭'];
      for (let i = 0; i < 12; i++) {
        const span = document.createElement('span');
        span.textContent = emojis[i % emojis.length];
        burst.appendChild(span);
      }
      document.body.appendChild(burst);
      setTimeout(() => burst.remove(), 3000);
    } else if (loopClogged) {
      ended = true;
      won = false;
      sfx.playGameOver();
      modalEmojiEl.textContent = '😅';
      modalTitleEl.textContent = 'Loop Overflow!';
      modalMsgEl.textContent = 'Tap matching buckets earlier or use Magnet!';
      modalBtnEl.textContent = 'Try Again';
      overlayEl.classList.remove('hidden');
    }
  }
}

// Precompute per-pixel grain noise for granular sand texture
const grainNoiseGrid = new Uint8Array(N * N);
function initGrainNoise() {
  for (let i = 0; i < N * N; i++) {
    // Deterministic hash-based noise for sand grain appearance
    const h1 = Math.sin(i * 12.9898) * 43758.5453;
    const h2 = Math.sin(i * 78.233) * 26791.3451;
    grainNoiseGrid[i] = Math.floor(((h1 + h2) % 1) * 20) - 10; // Range: -10 to +9
  }
}
initGrainNoise();

function renderSandCanvas() {
  const data = imgData.data;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      const p = i * 4;
      const c = colorGrid[i];
      if (c === 0) {
        // Deep purple funnel cavity background with subtle gradient
        const gradient = Math.floor((y / N) * 30) - 15;
        data[p] = 108 + Math.floor(gradient * 0.5);
        data[p + 1] = 91 + gradient;
        data[p + 2] = 158 + Math.floor(gradient * 0.7);
        data[p + 3] = 255;
      } else {
        const rgb = currentLevel.colors[c - 1] || currentLevel.colors[0] || [255, 255, 255];
        const sh = shadeGrid[i] + (stateGrid[i] === 2 ? 10 : 0);
        
        // Add grain noise texture to simulate sand grains
        const grainOffset = grainNoiseGrid[i];
        
        data[p] = Math.max(0, Math.min(255, rgb[0] + sh + grainOffset));
        data[p + 1] = Math.max(0, Math.min(255, rgb[1] + sh + grainOffset));
        data[p + 2] = Math.max(0, Math.min(255, rgb[2] + sh + grainOffset));
        data[p + 3] = 255;
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);

  // Add glow effect for active sand regions (stateGrid === 2, loose mixing sand)
  ctx.globalCompositeOperation = 'screen';
  for (let y = 1; y < N - 1; y++) {
    for (let x = 1; x < N - 1; x++) {
      const i = y * N + x;
      if (stateGrid[i] === 2 && colorGrid[i] !== 0) {
        // Glow around active sand
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.fillRect(x, y, 3, 3);
      }
    }
  }
  ctx.globalCompositeOperation = 'source-over';

  if (scratching) {
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(scratchX, scratchY, brushRadius, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// Render continuous stadium/oval conveyor loop with packed granular sand
function getStadiumPoint(t, w, h, pad) {
  // t in [0, 1) around stadium perimeter
  const r = (h - pad * 2) / 2;
  const straight = Math.max(10, w - pad * 2 - r * 2);
  const perim = 2 * straight + 2 * Math.PI * r;
  let d = (t % 1) * perim;
  const cxLeft = pad + r;
  const cxRight = w - pad - r;
  const cy = h / 2;

  if (d < straight) return { x: cxLeft + d, y: cy - r };
  d -= straight;
  if (d < Math.PI * r) {
    const a = -Math.PI / 2 + d / r;
    return { x: cxRight + Math.cos(a) * r, y: cy + Math.sin(a) * r };
  }
  d -= Math.PI * r;
  if (d < straight) return { x: cxRight - d, y: cy + r };
  d -= straight;
  const a = Math.PI / 2 + d / r;
  return { x: cxLeft + Math.cos(a) * r, y: cy + Math.sin(a) * r };
}

function renderOvalLoop() {
  const w = ovalCanvas.clientWidth || 320;
  const h = ovalCanvas.clientHeight || 76;
  if (ovalCanvas.width !== w || ovalCanvas.height !== h) {
    ovalCanvas.width = w;
    ovalCanvas.height = h;
  }
  ovalCtx.clearRect(0, 0, w, h);

  const pad = 15;
  const r = (h - pad * 2) / 2;

  // Track shell gradient (cached to avoid per-frame creation)
  let trackGradient;
  if (!ovalCtx._cachedGradient || ovalCanvas._lastH !== h) {
    trackGradient = ovalCtx.createLinearGradient(0, pad, 0, h - pad);
    trackGradient.addColorStop(0, '#3d2d6b');
    trackGradient.addColorStop(1, '#2a1e4f');
    ovalCtx._cachedGradient = trackGradient;
    ovalCanvas._lastH = h;
  } else {
    trackGradient = ovalCtx._cachedGradient;
  }

  // Outer stadium track shell with gradient
  ovalCtx.lineWidth = 24;
  ovalCtx.lineCap = 'round';
  ovalCtx.strokeStyle = trackGradient;
  ovalCtx.beginPath();
  ovalCtx.roundRect(pad, pad, w - pad * 2, h - pad * 2, r);
  ovalCtx.stroke();

  // Inner track groove with darker shade
  ovalCtx.lineWidth = 18;
  ovalCtx.strokeStyle = '#1f1638';
  ovalCtx.beginPath();
  ovalCtx.roundRect(pad, pad, w - pad * 2, h - pad * 2, r);
  ovalCtx.stroke();

  // Packed granular sand riding around the entire stadium perimeter with visible individual shaded grains
  for (let i = 0; i < LOOP_SLOTS; i++) {
    const c = loopRing[i];
    if (c === 0) continue;
    const t = ((i + loopHead) % LOOP_SLOTS) / LOOP_SLOTS;
    const pt = getStadiumPoint(t, w, h, pad);
    const rgb = currentLevel.colors[c - 1];
    const sh = loopShade[i];
    
    // Organic deterministic per-slot grain scatter (no stripe pattern, zero flicker)
    const h1 = Math.sin(i * 12.9898) * 43758.5453;
    const h2 = Math.sin(i * 78.233) * 43758.5453;
    const ox = ((h1 - Math.floor(h1)) - 0.5) * 11;
    const oy = ((h2 - Math.floor(h2)) - 0.5) * 11;
    
    // Add glow effect for loop grains
    const glowIntensity = 0.3 + Math.sin(Date.now() * 0.001 + i * 0.1) * 0.15;
    
    ovalCtx.shadowColor = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${glowIntensity})`;
    ovalCtx.shadowBlur = 4;
    ovalCtx.fillStyle = rgbCss([
      Math.max(0, Math.min(255, rgb[0] + sh)),
      Math.max(0, Math.min(255, rgb[1] + sh)),
      Math.max(0, Math.min(255, rgb[2] + sh))
    ]);
    ovalCtx.fillRect(pt.x + ox - 1.5, pt.y + oy - 1.5, 3.2, 3.2);
    ovalCtx.shadowBlur = 0;
  }
}

// Particle pool for pour stream effects
const pourParticles = [];
function initPourParticles() {
  for (let i = 0; i < 30; i++) {
    pourParticles.push({ x: 0, y: 0, life: 0, maxLife: 0 });
  }
}
initPourParticles();

function renderPourStream() {
  const w = streamCanvas.clientWidth || 26;
  const h = streamCanvas.clientHeight || 22;
  if (streamCanvas.width !== w || streamCanvas.height !== h) {
    streamCanvas.width = w;
    streamCanvas.height = h;
  }
  
  // Gradient background for depth
  const bgGradient = streamCtx.createLinearGradient(0, 0, 0, h);
  bgGradient.addColorStop(0, '#5a4d85');
  bgGradient.addColorStop(1, '#4a3d75');
  streamCtx.fillStyle = bgGradient;
  streamCtx.fillRect(0, 0, w, h);

  if (pourAnimTimer > 0 && lastPouredColor > 0) {
    pourAnimTimer--;
    const rgb = currentLevel.colors[lastPouredColor - 1];
    
    // Spawn new particles
    for (let k = 0; k < 8; k++) {
      const p = pourParticles.find(p => p.life <= 0);
      if (p) {
        p.x = 5 + Math.random() * (w - 10);
        p.y = Math.random() * h;
        p.life = 20 + Math.random() * 15;
        p.maxLife = p.life;
      }
    }
    
    // Update and draw particles
    for (const p of pourParticles) {
      if (p.life <= 0) continue;
      p.life--;
      
      const lifeRatio = p.life / p.maxLife;
      const alpha = 0.3 + lifeRatio * 0.7;
      
      // Glow effect
      streamCtx.shadowColor = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
      streamCtx.shadowBlur = 6;
      streamCtx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
      
      // Draw grain with size variation
      const size = 2.5 + (1 - lifeRatio) * 2;
      streamCtx.fillRect(p.x, p.y, size, size * 1.2);
      streamCtx.shadowBlur = 0;
    }
  }
}

function tick() {
  if (!ended) {
    stepSand();
    stepSand();
    stepLoopAndBuckets();
  }
  renderSandCanvas();
  renderOvalLoop();
  renderPourStream();
  requestAnimationFrame(tick);
}

// === BOOSTERS ===
// Booster helper: add pulse animation to booster button
function pulseBooster(btn) {
  btn.classList.remove('pulse');
  void btn.offsetWidth; // trigger reflow
  btn.classList.add('pulse');
  setTimeout(() => btn.classList.remove('pulse'), 500);
}

document.getElementById('boost-magnet').addEventListener('click', () => {
  if (ended) return;
  const btn = document.getElementById('boost-magnet');
  const counts = [0, 0, 0, 0, 0];
  for (let i = 0; i < LOOP_SLOTS; i++) if (loopRing[i]) counts[loopRing[i]]++;
  let topColor = 1;
  for (let c = 2; c <= 4; c++) if (counts[c] > counts[topColor]) topColor = c;
  let removed = 0;
  for (let i = 0; i < LOOP_SLOTS; i++) {
    if (loopRing[i] === topColor) { loopRing[i] = 0; removed++; }
  }
  if (removed > 0) {
    clearedGrains += removed;
    sfx.playClear(3);
    showToast(`Magnet cleared ${removed} grains!`);
    pulseBooster(btn);
  }
});

document.getElementById('boost-shuffle').addEventListener('click', () => {
  if (ended) return;
  const btn = document.getElementById('boost-shuffle');
  // Rotate each column's queue so a needed color from the belt moves to the top
  const counts = [0, 0, 0, 0, 0];
  for (let i = 0; i < LOOP_SLOTS; i++) if (loopRing[i]) counts[loopRing[i]]++;
  columns.forEach((col) => {
    if (col.length < 2) return;
    const bestIdx = col.findIndex((b) => counts[b.colorId] > 0);
    if (bestIdx > 0) {
      const [picked] = col.splice(bestIdx, 1);
      col.unshift(picked);
    }
  });
  renderBucketsDOM();
  sfx.playRotate();
  showToast('Buckets Matched!');
  pulseBooster(btn);
});

boostBrushBtn.addEventListener('click', () => {
  if (ended) return;
  boostBrushBtn._originalRadius = brushRadius;
  brushRadius = 20;
  boostBrushBtn.classList.add('active');
  sfx.playRotate();
  showToast('2x Big Brush (6s)!');
  pulseBooster(boostBrushBtn);
  clearTimeout(boostBrushBtn._t);
  boostBrushBtn._t = setTimeout(() => {
    brushRadius = boostBrushBtn._originalRadius || 8;
    boostBrushBtn.classList.remove('active');
  }, 6000);
});

// === HUD ===
document.getElementById('btn-sound').addEventListener('click', (e) => {
  sfx.enabled = !sfx.enabled;
  e.currentTarget.textContent = sfx.enabled ? '🔊' : '🔇';
});

document.getElementById('btn-restart').addEventListener('click', () => {
  loadLevel(currentLevel, levelIdx + 1);
});

modalBtnEl.addEventListener('click', () => {
  if (won) {
    levelIdx = (levelIdx + 1) % (REAL_LEVELS.length || LEVELS.length);
    const nextLvl = REAL_LEVELS.length > 0 ? getRealLevel(levelIdx) : LEVELS[levelIdx];
    loadLevel(nextLvl, levelIdx + 1);
  } else {
    loadLevel(currentLevel, levelIdx + 1);
  }
});

document.getElementById('img-input').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const img = new Image();
  img.onload = () => {
    const custom = imageToLevel(img, LEVELS[0].colors);
    loadLevel(custom, '★');
    showToast('Custom Art Loaded!');
  };
  img.src = URL.createObjectURL(file);
});

loadLevel(getRealLevel(0), 1);
requestAnimationFrame(tick);
