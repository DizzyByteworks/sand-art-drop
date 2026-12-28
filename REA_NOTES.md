# REA Reverse Engineering Notes — Sand Art Drop

> Purpose: persistent notes so context can be compacted safely. Keep this updated as work proceeds.

## Goal
- Reverse engineer the game `puzzle.sand.art.drop` (Sand Art Drop) from Samsung Galaxy S24 Ultra (serial `R5CY71MZK4E`, model SM-S938U) using REA CLI.
- Then build/improve my own PWA version in this workspace.

## Environment Setup (done)
- REA CLI: `npx -y rea-agents <command>` (v6.7.0). Run `npx -y rea-agents --help` for full list.
- ADB: `C:\platform-tools\adb.exe` → set env `REA_ADB_PATH=C:\platform-tools\adb.exe` for REA adb commands.
- jadx-headless-mcp JAR: `tools\jadx-headless-mcp-0.7.1-all.jar` (42.6 MB) from repo `1013503897/jadx-headless-mcp` tag v0.7.1. Env: `REA_JADX_MCP_JAR=<absolute path to jar>`.
  - NOTE: wrong repo `sanex2367/jadx-headless-mcp` gave a 9-byte "Not Found" file — use `1013503897`.
- Java: machine had only Java 8 JRE. Downloaded Temurin JDK 21 → `tools\jdk21\jdk-21.0.13.1+2` (from `adoptium/temurin21-binaries` release `jdk-21.0.13.1+2`). jadx needs Java 11+ (probes via `--list-modules`).
- apktool: NOT yet installed. Needed for `decode-android-resources` (set `REA_APKTOOL_COMMAND` to absolute launcher path when installed).
- Windows env-var gotcha: use quoted form `set "VAR=value"` — unquoted `set VAR=value && cmd` captures a trailing space → ENOENT.
- Ghidra/IDA/Hopper/Kuna NOT available on this machine (`rea analyze` can't take APK archive anyway).

## Working command pattern
```cmd
set "REA_JADX_MCP_JAR=c:\Users\xXolG\Desktop\Projects\Sand Art Game\tools\jadx-headless-mcp-0.7.1-all.jar" && set "JAVA_HOME=c:\Users\xXolG\Desktop\Projects\Sand Art Game\tools\jdk21\jdk-21.0.13.1+2" && set "PATH=%JAVA_HOME%\bin;%PATH%" && npx -y rea-agents inspect-android-package "apk/puzzle.sand.art.drop/base.apk"
```

## APK Facts (observed 2026-12-28)
- Package: `puzzle.sand.art.drop`, versionName `1.1.9`, versionCode 19, minSdk 32, targetSdk 36.
- base.apk = 176,429,731 bytes (huge — likely hybrid/webview app with embedded web assets, relevant to my PWA port!). split_config.arm64_v8a.apk = 40,945,636 bytes.
- jadx load: 56,653 classes, 2,379 resources, load 12.8 s, single thread.
- Permissions include INTERNET, AD_ID, VIBRATE, BILLING, POST_NOTIFICATIONS, FCM/C2DM, WAKE_LOCK, Samsung/Huawei app-market perms, AdServices → monetized Unity-like or hybrid app.
- Manifest shows: mbridge (MBridge ads SDK), pubnative (ad SDK), pairip license check, Google Play splits stamp.
- Evidence persisted by REA: `ev_b89bf37d...` (cmd-1798486195929.txt artifact).

## REA Android Commands (what exists)
- `decode-android-resources` — needs apktool (PENDING).
- `inspect-android-package`, `inspect-android-class`, `inspect-android-method`, `inspect-android-package`, `search-android-classes`, `trace-android-references`, `project-android-application-graph` — all work via REA_JADX_MCP_JAR (verified inspect-android-package works).

## Progress Log
- [x] Pulled APK from phone (`rea pull-adb-package` → `apk/puzzle.sand.art.drop/`).
- [x] Installed JDK 21 + jadx-headless-mcp; `inspect-android-package` succeeded.
- [ ] Search classes for game logic (`search-android-classes`), find engine (Unity? Cocos? WebView?).
- [ ] Decode resources if useful (assets: levels, images, sounds).
- [ ] Map game mechanics → compare with my PWA (`DESIGN_SPEC.md`, `src/`).
- [ ] Improve PWA based on findings.

## Next Steps (plan)
1. `search-android-classes` for keywords: `sand`, `puzzle`, `level`, `game` (case-insensitive) to find the game's own classes and engine.
2. `inspect-android-class` on the main game classes.
3. Check for WebView assets (huge base.apk suggests embedded web content — maybe the game itself is HTML5!).
4. Write findings here; update DESIGN_SPEC.md / src files as needed.