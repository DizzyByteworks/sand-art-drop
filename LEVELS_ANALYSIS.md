# Sand Art Drop - Level Analysis & PWA Integration Plan

## Source Data (Decoded)
- **Total levels decoded:** 909
- **All levels:** 160×160 pixels
- **Themes:** 1 (342), 2 (197), 3 (123), 4 (139), 5 (108)
- **Difficulties:** 0 (767), 1 (108), 2 (34)

## PWA Current State
- **Currently in PWA:** ~30 representative levels (src/levelsData.js)
- **Game grid size:** 144×144 pixels (scaled from 160×160)
- **Engine:** Custom sand physics + color grid

## Recommended PWA Integration Strategy

### Phase 1: Quick Win - Add 20 More Levels
**Goal:** Reach 50 total playable levels
**Approach:**
- Select 20 diverse levels (mix of themes 1-5, difficulties 0-2)
- Add to `src/levelsData.js` following existing format
- Update level select screen to show all 50

**Selection Criteria:**
- 4 levels from Theme 1 (easiest, most common)
- 4 levels from Theme 2
- 4 levels from Theme 3
- 4 levels from Theme 4
- 4 levels from Theme 5
- 2 hard levels (Difficulty 2) for challenge

### Phase 2: Medium - Add 50 More Levels  
**Goal:** Reach 100 levels (classic mobile game target)
**Approach:**
- Extract additional levels from decoded JSON
- Create level pack structure (Beginner, Intermediate, Advanced)
- Add level thumbnails for visual browsing
- Implement level progression system

### Phase 3: Long-term - Full 909 Levels
**Goal:** Complete level library
**Approach:**
- Lazy-load level data (split into chunks)
- Implement level download/cache system
- Add level search/filtering
- Cloud save for progress sync

## File Structure Needed

```
src/
  levelsData.js          # Current ~30 levels (existing)
  levelsPack1.js         # New: 50 levels (themes 1-2, diff 0)
  levelsPack2.js         # New: 50 levels (themes 3-5, diff 1)
  levelsPack3.js         # New: 50 levels (all themes, diff 2)
  levelLoader.js         # Level loading/caching system
```

## Level Metadata Format

```javascript
{
  name: 'Level_19_h',           // Unique identifier
  colors: [[r,g,b], ...],       // Palette colors
  width: 160,                    // Original size
  height: 160,
  theme: 1,                      // Color theme (1-5)
  difficulty: 0,                 // 0=easy, 1=medium, 2=hard
  pixels: [colorIdx, ...],       // 160×160 grid flattened
  pack: 1,                       // Which pack this belongs to
  order: 1                       // Order within pack
}
```

## Implementation Steps

1. **Update `generate_levels.py`** to:
   - Accept level ranges/IDs
   - Output to specific pack files
   - Generate thumbnail data URLs

2. **Create level loader** (`src/levelLoader.js`):
   - Lazy load packs on demand
   - Cache loaded levels
   - Provide level list with metadata

3. **Enhance level select screen**:
   - Show all levels with thumbnails
   - Filter by theme/difficulty
   - Search functionality
   - Progress tracking

4. **Add level progression**:
   - Unlock next level on completion
   - Stars based on efficiency
   - Level categories/packs

## Estimated File Sizes
- Current levelsData.js: ~50KB (30 levels)
- Per level: ~1-2KB (160×160 pixels)
- 100 levels: ~150-200KB
- 909 levels: ~1.5MB (needs chunking)

## Next Actions
1. Select 20 diverse levels from decoded data
2. Update levelsData.js with new levels
3. Test level loading in PWA
4. Update level select UI
5. Verify gameplay works for all levels