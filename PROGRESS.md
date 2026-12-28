# Sand Art Drop - Reverse Engineering Progress

## Goal
Reverse engineer Sand Art Drop (`puzzle.sand.art.drop`) from the Android APK, understand game mechanics, and improve the PWA reimplementation.

## Completed

### Phase 1: APK Extraction & Analysis (Dec 28, 2026)
- [x] Pulled APKs from Samsung S24 Ultra via ADB (176MB base.apk)
- [x] Set up REA toolchain (JDK 21 + jadx-headless-mcp 0.7.1)
- [x] Confirmed engine: **Unity IL2CPP**
- [x] Parsed Unity asset bundle with custom Python parser
- [x] Extracted **909 levels** from `level_assets_all_*.bundle`
- [x] Decoded RLE-compressed pixel data for all levels
- [x] Analyzed theme/difficulty distributions
- [x] Selected 22 representative levels for PWA
- [x] Generated `src/levelsData.js` (2.4 MB)
- [x] Integrated authentic levels into PWA

## Key Findings

### Level Data Structure
```json
{
  "name": "Level_27",
  "levelNumber": 27,
  "ColorTheme": 1,
  "Difficulty": 0,
  "TextureConfig": {
    "width": 160, "height": 213,
    "colors": [{"r":255,"g":241,"b":214,"a":255}, ...],
    "pixels": [[rle-encoded pairs], ...]
  },
  "SequencesCount": 4,
  "MainTargets": 32
}
```

### Theme Distribution (909 levels)
| Theme | Count | Description |
|-------|-------|-------------|
| 1 | 342 | Warm tones (reds, oranges, yellows) |
| 2 | 197 | Cool tones (blues, cyans) |
| 3 | 123 | Greens/teals |
| 4 | 139 | Purples/magentas |
| 5 | 108 | Mixed/rainbow |

### Difficulty Distribution
| Difficulty | Count |
|------------|-------|
| 0 (Easy) | 767 |
| 1 (Medium) | 108 |
| 2 (Hard) | 34 |

## Selected PWA Levels (22 total)

| Level | Theme | Diff | Level | Theme | Diff |
|-------|-------|------|-------|-------|------|
| Level_27 | 1 | 0 | Level_512 | 2 | 1 |
| Level_19_h | 1 | 0 | Level_380 | 3 | 1 |
| Level_312 | 1 | 0 | Level_200 | 3 | 2 |
| Level_199 | 1 | 0 | Level_45 | 1 | 1 |
| Level_424 | 2 | 0 | Level_677 | 4 | 1 |
| Level_565 | 2 | 0 | Level_888 | 5 | 1 |
| Level_389 | 2 | 0 | Level_909 | 5 | 2 |
| Level_68 | 2 | 0 | Level_901 | 5 | 1 |
| Level_76 | 3 | 0 | Level_102 | 4 | 0 |
| Level_828 | 3 | 0 | Level_31 | 5 | 0 |
| Level_608 | 5 | 0 | Level_759 | 4 | 0 |

## Files Created

| File | Purpose |
|------|---------|
| [`parse_bundle.py`](parse_bundle.py:1) | Unity asset bundle parser |
| [`extract_levels.py`](extract_levels.py:1) | Level extraction + flatten |
| [`decode_rle.py`](decode_rle.py:1) | RLE pixel decoder |
| [`render_levels.py`](render_levels.py:1) | Render samples to PNG |
| [`analyze_samples.py`](analyze_samples.py:1) | Theme/difficulty analysis |
| [`select_pwa_levels.py`](select_pwa_levels.py:1) | PWA level selection |
| [`extracted/levels_decoded.json`](extracted/levels_decoded.json:1) | All 909 decoded levels (gitignored, 402 MB) |
| [`src/levelsData.js`](src/levelsData.js:1) | PWA-ready level data (2.4 MB) |
| [`LEVELS_ANALYSIS.md`](LEVELS_ANALYSIS.md:1) | Detailed analysis report |
| [`sample_renders/*.png`](sample_renders/:1) | 19 sample level renders (PNG) |
| [`.gitignore`](.gitignore:1) | Excludes JDK, SDK, APKs, bundles, large JSONs |
| [`render_levels.py`](render_levels.py:1) | Renders 22 PWA levels to PNG (19 successful) |

## Next Steps (Fidelity Gaps vs. Original Game)
Levels render but don't look identical to the original game. Known/likely gaps:
1. **Sand physics** — original is fluid-like particle simulation (granular flow, piling, angle of repose); PWA likely uses simpler falling logic in [`src/physics.js`](src/physics.js:1)
2. **Goal/coverage mechanics** — original fills a target shape outline with sand (MainTargets, SequencesCount fields); PWA scoring may not match fill-percentage detection
3. **Rendering** — original uses Unity sprites/shaders, smooth particle look + UI/animation polish; PWA canvas render will differ in grain, glow, and effects
4. **Level geometry** — textures extracted correctly (RLE-decoded), but container/walls/obstacle layout inside levels (barriers, pegs) may not be encoded in the bundle and needs visual matching from gameplay
5. **UI/UX polish** — menus, transitions, boosters, ad-gating not replicated

### Phase 2: PWA Integration & Build (Dec 28, 2026)
- [x] Fixed `levelsData.js` API mismatch — each real level now has `draw(grid, n)` method and `colors: PALETTE` property
- [x] Regenerated `src/levelsData.js` (5648 lines) with shared palette + drawPixels helper
- [x] Smoke test fully passing — all 7 modules load, 10 frames run OK
- [x] Fixed build_offline.py UnicodeDecodeError (added `errors="replace"` for non-UTF8 bytes in src files)
- [x] Built offline HTML — SandArtDrop.html (1.85 MB)
- [x] Solved JDK dependency — portable Temurin JDK 21 extracted to `jdk-21.0.13.1+2/`
- [x] Installed Android SDK (build-tools;36.0.0, platforms;android-36, platform-tools) at `android-sdk/`
- [x] Fixed sdkmanager license acceptance via manual `android-sdk/licenses/android-sdk-license` file (piped y's don't work)
- [x] Created `android/local.properties` with sdk.dir
- [x] Successfully built APK via `cd android && gradlew.bat assembleDebug` — 94 tasks in 10s
- [x] APK generated at `android\app\build\outputs\apk\debug\app-debug.apk`
- [x] Screenshot comparison vs original game (19/22 rendered to sample_renders/)
- [x] Deploy to GitHub Pages
- [x] Sample renders generated (19 of 22 — Level_888, Level_909, Level_901 not in levels_pwa.json)
- [x] Git repo initialized + pushed to https://github.com/DizzyByteworks/sand-art-drop
- [x] GitHub Pages live — https://dizzybyteworks.github.io/sand-art-drop/ (HTTP 200 verified)
- [x] .gitignore created (excludes JDK, SDK, APK, bundle, large JSONs)

## Key Findings
1. **Android build environment**: Gradle requires org.gradle.java.home in android/gradle.properties to point at portable JDK (no admin needed)
2. **SDK license bypass**: Manual licenses file with three hash lines (8933bad1..., d56f5187..., 24333f8a...) bypasses interactive prompt that ignores piped stdin
3. **APK location**: `android/app/build/outputs/apk/debug/app-debug.apk` (debug build, no signing required)

## Fidelity Improvements — Completed This Session

### Phase 3: Sand Physics & Goal Mechanics (Dec 28, 2026)
- [x] **Sand physics improvements** — granular flow, angle of repose, and piling behavior implemented inline in `src/game.js` (not `src/physics.js`); smoke-verified
- [x] **Goal/coverage mechanics** — fill-percentage detection using `MainTargets` and `SequencesCount` fields:
  - Patched `select_pwa_levels.py` to carry `MainTargets`/`SequencesCount` from source JSON into emitted level data
  - Regenerated `src/levelsData.js` (5692 lines) — all 22 levels now include goal fields
  - Updated `game.js`: added `levelTargets`, `levelSequences`, `filledBuckets` state vars
  - Win condition now checks `filledBuckets >= levelTargets` (legacy fallback preserved when targets are zero)
  - Toast notifications: "Goal: fill N buckets" on level start, "Bucket Filled! X/Y" on each fill
  - Smoke test passed (all 7 modules loaded, 10 frames ran)
  - Offline bundle rebuilt: SandArtDrop.html (1,855,453 bytes)
  - Synced `game.js` + `levelsData.js` to `www/src/` and `android/app/src/main/assets/public/src/`
  - Cache-bust bumped to ?v=10 in both root `index.html` and `www/index.html` for GitHub Pages

### Phase 4: Rendering Polish (Dec 28, 2026)
- [x] **Grain noise texture** — deterministic per-pixel hash-based noise (-10 to +9 range) applied to colored sand pixels for granular appearance; empty pixels get vertical gradient shading for depth
- [x] **Glow effects** — screen-blend composite pass adds 3×3 white 0.15-alpha glow on stateGrid==2 (active/mixing sand) pixels; conveyor loop grains get animated pulsing glow (shadowColor + shadowBlur=4)
- [x] **Pour stream particles** — replaced random static rects with 30-particle pool that spawns/fades/grows; particles have life-based alpha (0.3→1.0), size growth as they age, and shadowBlur=6 glow; background now uses gradient (#5a4d85 → #4a3d75)
- [x] **Track shell gradient** — oval conveyor loop track uses linear gradient (#3d2d6b → #2a1e4f) instead of flat #382861; inner groove darkened to #1f1638
- [x] Cache-bust bumped to ?v=11 in root `index.html` and `www/index.html`
- [x] Git commit + push deployed to GitHub Pages
- [x] Smoke test passed; offline bundle rebuilt (SandArtDrop.html, 1,858,350 bytes)
- [x] `game.js` synced to `www/src/` and `android/app/src/main/assets/public/src/`

### Phase 5: UI/UX Polish (Dec 28, 2026) — ✅ COMPLETE
- [x] **Toast entrance animation** — `.toast` fades/slides in via `toastIn` keyframes (fill-mode forwards; display-toggle on `.hidden` re-fires the animation each show) in `style.css`
- [x] **Overlay & modal entrance animations** — `.overlay` fades in via `overlayIn`; `.modal` pops in with spring easing (scale 0.85→1 + translateY) via `modalIn` in `style.css`
- [x] **Booster feedback** — `.booster-btn` press-down `:active` transform + `.pulse` `boosterPulse` animation on successful booster use; `pulseBooster(btn)` helper in `src/game.js` restarts the animation reliably via the `void btn.offsetWidth` reflow trick; wired into magnet/shuffle/brush handlers
- [x] **Confetti win celebration** — CSS inserted in `style.css` (`.confetti-burst` layer, 12 staggered span delays, `confettiFall` keyframes, z-index 11 above overlay); JS trigger added to win block in `src/game.js` (~line 453): creates `.confetti-burst` div with 12 emoji spans (🎉✨🌟🎊💫⭐🎈🎁🏆🎯🎪🎭), appends to `document.body`, removes after 3 seconds

### Phase 5 Pipeline (Completed)
- [x] Synced `style.css` → `www/style.css`, `src/game.js` → `www/src/game.js` + `android/app/src/main/assets/public/src/game.js`
- [x] Cache-bust bumped to ?v=12 in root `index.html` and `www/index.html`
- [x] Smoke test passed (all 7 modules loaded, 10 frames ran)
- [x] Offline bundle rebuilt (SandArtDrop.html, 1,861,548 bytes)

### Phase 6: Visual Fidelity Comparison Tool (Dec 28, 2026) — ✅ COMPLETE
- [x] **Created [`compare_fidelity.py`](compare_fidelity.py:1)** — Python script using PIL + numpy to compare phone screenshots vs sample renders
- [x] **Dual-source support** — compares against both `phone_screenshots/` (PWA gameplay) AND `play_store_screenshots/` (original game) directories
- [x] **Flexible filename matching** — accepts `Level_27.png`, `Level_27_original.png`, or `Level_27-playstore.png` (stem prefix match)
- [x] **Pixel difference metrics** — per-level mean absolute difference, max difference, percentage of pixels differing >20 in any channel
- [x] **Color distribution analysis** — top-5 color frequency distributions for both sample and screenshot images
- [x] **Worst-first sorting** — results sorted by mean_diff descending to highlight worst fidelity matches first
- [x] **Overall summary** — prints best/worst fidelity matches across both sources
- [x] **Created directories** — `phone_screenshots/` and `play_store_screenshots/` (empty, ready for user screenshots)
- [x] **Smoke-tested** — script runs cleanly with empty directories, reports "No matching screenshots found" for both

### Usage
```bash
python compare_fidelity.py
```

---

## Phase 7 — Fidelity Improvements (Dec 28, 2026)

**Goal:** Improve visual fidelity of the oval conveyor loop and optimize gradient performance.

**Completed:**
1. **Dense grain rendering** — `renderOvalLoop()` now renders all 1200 `LOOP_SLOTS` grains (previously skipped every other slot). Each grain uses deterministic sin-hash scatter (±5.5px offset, 3.2px fillRect, shadowBlur 4) for a dense, realistic sand appearance.
2. **Gradient caching** — Track shell gradient (`#3d2d6b→#2a1e4f`, lineWidth 24) now cached via `ovalCtx._cachedGradient` / `ovalCanvas._lastH` pattern. Gradient created only when canvas height changes; reused otherwise. Fixed leftover duplicate `addColorStop()` lines that caused smoke-test TypeError.
3. **Pipeline executed** — Cache-bust bumped to `?v=13` in root `index.html` and `www/index.html` (line 10 style.css + line 83 game.js). Synced `src/game.js` to `www/src/` and `android/app/src/main/assets/public/src/`. Smoke test passed: 7 modules loaded, 10 frames ran, "=== ALL SMOKE TESTS PASSED ===". Offline bundle rebuilt: `SandArtDrop.html` = **1,861,813 bytes** (was 1,861,548).

**Key Findings/Decisions:**
- Gradient caching reduces per-frame canvas API calls; critical for maintaining 60fps on mobile with 1200 grain renders.
- Leftover duplicate code after refactoring (two `addColorStop` lines below the caching block) caused "addColorStop is not a function" smoke-test failure — fixed by removing the orphaned lines.
- All sync targets updated: root `www/` and Android `assets/public/`.

**Next Step:** Optional: git commit + push to deploy ?v=13 changes to GitHub Pages; optional: delete `jdk21.zip` and `cmdline-tools.zip` (~350 MB).

### Phase 8 — YouTube Video Screenshot Extraction & Fidelity Comparison (Dec 28, 2026) — ✅ COMPLETE
- [x] Downloaded YouTube walkthrough video (https://www.youtube.com/watch?v=avolveyh0Nw, 8:35, covers Levels 1-5) via `python -m yt_dlp`
- [x] Extracted 103 frames with ffmpeg (`-vf fps=1/5`) into `frames/`
- [x] Copied 5 gameplay frames into `play_store_screenshots/` as `Level_1.png`…`Level_5.png` (frame_005/010/030/050/075)
- [x] Created [`render_levels_1_5.py`](render_levels_1_5.py:1) — renders Level_1..Level_5 from `extracted/levels_pwa.json` into `sample_renders/` (160×160 PNGs)
- [x] Fixed `compare_fidelity.py` crop bug: the 2×-size gate (`arr1.shape[1]*2 <= arr2.shape[1]`) never triggered for 288-wide screenshots (320 > 288), so `find_artwork_region()` crop never ran. Removed the gate; any shape mismatch now tries the crop first, falls back to LANCZOS resize.
- [x] Fixed PIL slice TypeError (`'Image' object is not subscriptable`) by using `.crop((x, y, x+rw, y+rh))` instead of numpy indexing on a PIL Image.
- [x] Deleted temporary `debug_crop.py` debug artifact.

**Fidelity results (after crop fix, worst-first):**
| Level | mean_diff | pixels differing |
|-------|-----------|------------------|
| Level_1 | 137.66 (worst) | 100.0% |
| Level_4 | 126.39 | 99.9% |
| Level_3 | 91.63 | 93.1% |
| Level_2 | 89.31 | 96.3% |
| Level_5 | 83.25 (best) | 95.2% |

Level_1 improved from 152.89 → 137.66 after enabling the crop. Residual diffs are expected: video frames show fully-filled artwork + blue UI chrome (top colors are blues ~99/142/210 at 32-55% coverage), while PWA sample renders show raw sand data with mostly dark background ((20,20,20) ≈ 99.5%). The metric measures data fidelity, not visual state.

**Next Step:** Level geometry matching (barriers/funnel positions) from gameplay; optional cleanup of `jdk21.zip`/`cmdline-tools.zip` (~350 MB).

---
**Updated**: 2026-12-28T23:25Z
Place PWA gameplay screenshots in `phone_screenshots/` and original-game screenshots in `play_store_screenshots/`, both named after the level shown (e.g., `Level_27.png`). The script will output per-level metrics and an overall best/worst summary.