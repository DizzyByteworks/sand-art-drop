// Node smoke test for Sand Art Drop game logic
// Mocks DOM/canvas, loads game modules, runs a few frames

const errors = [];

function makeCtx() {
  return new Proxy({}, {
    get(target, prop) {
      if (prop === 'canvas') return { width: 144, height: 144 };
      if (prop === 'createImageData') return (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
      if (prop === 'getImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
      if (prop === 'measureText') return () => ({ width: 10 });
      if (prop === 'createLinearGradient') return () => ({ addColorStop: () => {} });
      // Functions
      return typeof prop === 'string' ? function(...args) {
        // return something reasonable for common calls
        if (prop === 'createImageData') return { data: new Uint8ClampedArray(144*144*4) };
        return undefined;
      } : undefined;
    },
    set() { return true; }
  });
}

const elements = {};
function makeElement(id) {
  const el = {
    id,
    style: { setProperty: () => {} },
    classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false },
    textContent: '',
    innerHTML: '',
    value: '',
    addEventListener: () => {},
    appendChild: () => {},
    setAttribute: () => {},
    getContext: () => makeCtx(),
    width: 144,
    height: 144,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 144, height: 144 }),
    querySelector: () => makeElement(id + '-child'),
    querySelectorAll: () => [],
    closest: (sel) => sel === '.tub' ? makeElement(id + '-tub') : null,
  };
  return el;
}

globalThis.document = {
  getElementById: (id) => {
    if (!elements[id]) elements[id] = makeElement(id);
    return elements[id];
  },
  createElement: (tag) => makeElement('created-' + tag),
  querySelector: () => makeElement('qs'),
  querySelectorAll: () => [],
  body: makeElement('body'),
  addEventListener: () => {},
};

globalThis.window = globalThis;
globalThis.addEventListener = () => {};
globalThis.removeEventListener = () => {};
globalThis.dispatchEvent = () => {};
globalThis.devicePixelRatio = 1;
globalThis.AudioContext = class {
  constructor() { this.state = 'running'; this.currentTime = 0; this.destination = {}; }
  createOscillator() { return { connect: () => {}, start: () => {}, stop: () => {}, frequency: { value: 0, setValueAtTime: () => {}, linearRampToValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, type: '' }; }
  createGain() { return { connect: () => {}, gain: { value: 0, setValueAtTime: () => {}, linearRampToValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} } }; }
  createBufferSource() { return { connect: () => {}, start: () => {}, buffer: null, loop: false }; }
  createBuffer(ch, len, rate) { return { getChannelData: () => new Float32Array(len) }; }
  resume() { return Promise.resolve(); }
};
globalThis.webkitAudioContext = globalThis.AudioContext;

let rafCallbacks = [];
globalThis.requestAnimationFrame = (cb) => { rafCallbacks.push(cb); return rafCallbacks.length; };

// PointerEvent may not exist in Node
globalThis.PointerEvent = globalThis.MouseEvent || class {};
globalThis.MouseEvent = globalThis.MouseEvent || class {};
globalThis.TouchEvent = class {};
globalThis.Image = class { constructor() { this.onload = null; this.src = ''; } };
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };

// Load game modules in order
const files = ['palettes.js', 'audio.js', 'shapes.js', 'physics.js', 'levels.js', 'levelsData.js', 'game.js'];

for (const file of files) {
  try {
    await import(`./src/${file}`);
    console.log(`OK: loaded ${file}`);
  } catch (e) {
    console.log(`ERROR loading ${file}: ${e.message}`);
    errors.push(`${file}: ${e.message}`);
  }
}

// Run a few frames
try {
  let frames = 0;
  while (rafCallbacks.length > 0 && frames < 10) {
    const cbs = rafCallbacks.splice(0);
    for (const cb of cbs) cb(performance.now());
    frames++;
  }
  console.log(`OK: ran ${frames} frames`);
} catch (e) {
  console.log(`ERROR in frame loop: ${e.message}\n${e.stack}`);
  errors.push(`frames: ${e.message}`);
}

if (errors.length === 0) {
  console.log('\n=== ALL SMOKE TESTS PASSED ===');
} else {
  console.log('\n=== ERRORS ===');
  errors.forEach(e => console.log(' - ' + e));
  process.exitCode = 1;
}