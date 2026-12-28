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
| [`extracted/levels_decoded.json`](extracted/levels_decoded.json:1) | All 909 decoded levels |
| [`src/levelsData.js`](src/levelsData.js:1) | PWA-ready level data (2.4 MB) |
| [`LEVELS_ANALYSIS.md`](LEVELS_ANALYSIS.md:1) | Detailed analysis report |
| [`sample_renders/*.png`](sample_renders/:1) | Sample level renders |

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
- [ ] Screenshot comparison vs original game
- [ ] Deploy to GitHub Pages

## Key Findings
1. **Android build environment**: Gradle requires org.gradle.java.home in android/gradle.properties to point at portable JDK (no admin needed)
2. **SDK license bypass**: Manual licenses file with three hash lines (8933bad1..., d56f5187..., 24333f8a...) bypasses interactive prompt that ignores piped stdin
3. **APK location**: `android/app/build/outputs/apk/debug/app-debug.apk` (debug build, no signing required)

## Next Steps
1. **Compare screenshots** - Capture phone screenshots of the same level and diff against `sample_renders/*.png`
2. **Deploy** - GitHub Pages for phone testing
3. **Optional cleanup** - Delete jdk21.zip and cmdline-tools.zip (~350 MB) if desired

---
**Updated**: 2026-12-28T21:31Z