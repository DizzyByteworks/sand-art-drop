"""Compare phone screenshots against sample_renders/*.png for visual fidelity analysis."""
import os
import sys
from pathlib import Path
from PIL import Image
import numpy as np

SAMPLE_DIR = Path("sample_renders")
PHONE_DIR = Path("phone_screenshots")
PLAYSTORE_DIR = Path("play_store_screenshots")

def find_matching_screenshot(dirpath, level_name):
    """Find a screenshot matching the level name (e.g., Level_27 -> Level_27.png or similar).
    Also accepts prefixed variants like 'Level_27_original.png' or 'Level_27_playstore.png'."""
    if not dirpath.exists():
        return None
    candidate = dirpath / f"{level_name}.png"
    if candidate.exists():
        return candidate
    target = level_name.lower()
    for f in sorted(dirpath.iterdir()):
        if f.suffix.lower() != ".png":
            continue
        stem = f.stem.lower()
        if stem == target or stem.startswith(target + "_") or stem.startswith(target + "-"):
            return f
    return None

def find_artwork_region(img):
    """Detect the artwork region inside a gameplay screenshot.
    Gameplay frames contain UI chrome (funnel, bucket loop, progress bar);
    the artwork grid is a light-bordered rectangle in the upper-middle area.
    Returns (x, y, w, h) of the artwork content box, or None if not found."""
    w, h = img.size
    # Search band: top 8%-72% of the frame, horizontally centered region
    y0, y1 = int(h * 0.08), int(h * 0.72)
    x0, x1 = int(w * 0.08), int(w * 0.92)
    arr = np.array(img.convert("RGB"))[y0:y1, x0:x1].astype(int)

    # Light border detection: bright pixels (frame border around artwork)
    brightness = arr.mean(axis=2)
    light = brightness > 225
    if not light.any():
        return None

    rows = np.where(light.any(axis=1))[0]
    cols = np.where(light.any(axis=0))[0]
    if len(rows) < 2 or len(cols) < 2:
        return None

    # Take the largest contiguous block of light rows/cols (the frame)
    def largest_run(idxs):
        best_s, best_e, s = idxs[0], idxs[0], idxs[0]
        for i in idxs[1:]:
            if i == best_e + 1:
                best_e = i
            else:
                if best_e - best_s > best_e - best_s:
                    pass
                best_s = i
        return best_s, best_e

    r0, r1 = largest_run(rows)
    c0, c1 = largest_run(cols)
    # Convert back to full-image coords and inset to skip the border line
    top = y0 + r0 + 3
    bottom = y0 + r1 - 3
    left = x0 + c0 + 3
    right = x0 + c1 - 3
    if bottom - top < 20 or right - left < 20:
        return None
    return (left, top, right - left, bottom - top)

def compute_pixel_difference(img1, img2):
    """Compute mean absolute difference and max difference between two images.
    If img1 (sample render) is smaller than img2 (screenshot), try to crop the
    artwork region from img2 before comparing."""
    arr1 = np.array(img1.convert("RGB"))
    arr2 = np.array(img2.convert("RGB"))
    if arr1.shape != arr2.shape:
        # Screenshot is larger than sample render; try cropping artwork region
        region = find_artwork_region(img2)
        if region:
            x, y, rw, rh = region
            cropped = img2.convert("RGB").crop((x, y, x + rw, y + rh))
            arr2 = np.array(cropped)
        if arr1.shape != arr2.shape:
            img2 = Image.fromarray(arr2).resize(img1.size, Image.Resampling.LANCZOS)
            arr2 = np.array(img2)
    diff = np.abs(arr1.astype(int) - arr2.astype(int))
    return {
        "mean_diff": diff.mean(),
        "max_diff": diff.max(),
        "pct_pixels_differ": (diff.max(axis=2) > 20).mean() * 100
    }

def analyze_color_distribution(img):
    """Analyze color distribution of an image."""
    arr = np.array(img.convert("RGB"))
    flat = arr.reshape(-1, 3)
    unique_colors, counts = np.unique(flat, axis=0, return_counts=True)
    total = len(flat)
    top_indices = np.argsort(counts)[::-1][:5]
    top_colors = [(tuple(unique_colors[i]), counts[i] / total * 100) for i in top_indices]
    return top_colors

def compare_against(source_name, source_dir, results_key):
    """Compare all sample renders against a directory of screenshots and print a summary."""
    results = []
    sample_files = sorted(SAMPLE_DIR.glob("*.png"))
    if not sample_files:
        return results
    print(f"\n--- Comparing sample renders vs {source_name} screenshots ({source_dir}) ---")
    for sample_path in sample_files:
        level_name = sample_path.stem
        shot_path = find_matching_screenshot(source_dir, level_name)
        if not shot_path:
            continue
        sample_img = Image.open(sample_path)
        shot_img = Image.open(shot_path)
        diff_stats = compute_pixel_difference(sample_img, shot_img)
        sample_colors = analyze_color_distribution(sample_img)
        shot_colors = analyze_color_distribution(shot_img)
        results.append({
            "level": level_name,
            "shot_path": str(shot_path),
            "mean_diff": diff_stats["mean_diff"], "max_diff": diff_stats["max_diff"],
            "pct_pixels_differ": diff_stats["pct_pixels_differ"],
            "sample_top_colors": sample_colors, "shot_top_colors": shot_colors
        })
        print(f"  {level_name}: mean_diff={diff_stats['mean_diff']:.2f}, "
              f"max_diff={diff_stats['max_diff']}, pixels_differing={diff_stats['pct_pixels_differ']:.1f}%")
    if results:
        print(f"\n  [{source_name}] sorted worst-first:")
        for r in sorted(results, key=lambda x: x["mean_diff"], reverse=True):
            print(f"    {r['level']}: mean_diff={r['mean_diff']:.2f}, "
                  f"max_diff={r['max_diff']}, pixels_differing={r['pct_pixels_differ']:.1f}%")
        worst = max(results, key=lambda x: x["mean_diff"])
        print(f"  [{source_name}] Worst match: {worst['level']} (mean_diff={worst['mean_diff']:.2f})")
        print(f"    Sample top colors: {worst['sample_top_colors'][:3]}")
        print(f"    {source_name} top colors: {worst['shot_top_colors'][:3]}")
    else:
        print(f"  No matching {source_name} screenshots found in {source_dir}.")
    return results

def main():
    if not SAMPLE_DIR.exists():
        print(f"ERROR: {SAMPLE_DIR} not found")
        sys.exit(1)
    sample_files = sorted(SAMPLE_DIR.glob("*.png"))
    if not sample_files:
        print(f"ERROR: No PNG files found in {SAMPLE_DIR}")
        sys.exit(1)
    print(f"Found {len(sample_files)} sample renders.\n")
    phone_results = compare_against("phone", PHONE_DIR, "phone")
    playstore_results = compare_against("play_store", PLAYSTORE_DIR, "playstore")
    print("\n" + "="*60)
    print("OVERALL SUMMARY")
    print("="*60)
    print(f"Phone screenshots compared: {len(phone_results)}")
    print(f"Play Store screenshots compared: {len(playstore_results)}")
    if phone_results or playstore_results:
        all_results = phone_results + playstore_results
        best = min(all_results, key=lambda x: x["mean_diff"])
        worst = max(all_results, key=lambda x: x["mean_diff"])
        print(f"\nBest fidelity match: {best['level']} (mean_diff={best['mean_diff']:.2f})")
        print(f"Worst fidelity match: {worst['level']} (mean_diff={worst['mean_diff']:.2f})")

if __name__ == "__main__":
    main()