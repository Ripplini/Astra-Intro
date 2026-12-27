# Rendering problems

Start with `node scripts/intro.cjs --no-prefs --check` from the installed skill directory. The sample isolates the renderer from any saved settings. If it passes, check the actual request with its own preferences and inputs. Keep the full error private if it contains user paths or dialogue.

## Missing tools

- **Node.js**. Locate a host-provided runtime or use Node.js 20 or later. Run `node --version` to identify it. Use an absolute executable path if it isn't on PATH.
- **Canvas**. If the host cannot resolve `@napi-rs/canvas`, run `npm install --ignore-scripts --no-fund --no-audit` in the installed directory containing `package.json`. Keep the platform-specific optional package. If that directory is read-only, install `@napi-rs/canvas@0.1.100` in an isolated writable folder and add its `node_modules` directory to `NODE_PATH`. Avoid copying native binaries from a different platform.
- **FFmpeg**. Try `ffmpeg -version`. The lookup order is `FFMPEG_BINARY`, `~/.cache/astra-intro/bin/ffmpeg` (with `.exe` on Windows), then PATH. Point `FFMPEG_BINARY` at the executable, not its directory. If it is missing, use the host's package manager or a trusted FFmpeg distribution with libx264, PNG and AAC.
- **Fonts**. The simulated UI uses Chinese even with English dialogue. Check `fonts.cjk` and `fonts.sans`. Try Microsoft YaHei, PingFang SC or Noto Sans CJK SC where installed. Supply a licensed font with `--font-cjk` or `--font-sans` using a family name or file path. Environment fallbacks are `ASTRA_CJK_FONT` and `ASTRA_SANS_FONT`. Inspect the rendered glyphs after a change.
- **Missing or invalid built-in assets**. Restore the shipped assets from a clean copy. Rendering uses the bundled reference sound. Do not ask a viewer to install Python or rebuild sound.

## Input problems

- **Question or answer won't fit**. Remove unnecessary hard breaks or suggest a shorter line with the same meaning. Get approval for copy changes unless the user delegated writing. The line limits are three and two, respectively.
- **Name won't fit**. Offer a shorter single-line nickname. The renderer fits a 176-unit slot and never silently truncates.
- **Missing saved image**. Restore the imported image to its original location under `assets/avatars/`, or use `--avatar default` for this run without changing saved preferences.
- **Avatar looks off-center**. Try `--avatar-focus 0.5,0.3` for a tall portrait with the subject near the top. Use a local PNG, JPEG or WebP. A missing saved file can be replaced with an explicit path, or use `--avatar default` for a one-off reset.
- **Preferences won't load**. Retry with `--no-prefs`. Preserve the old file unless the user explicitly asks to reset it.
- **No playable video**. Check for a decodable first video frame. `--preview` uses a single still. `--append-video` includes the actual clip. Inspect its first frame, final frame and sound after encoding.
- **Output already exists**. Pick a fresh filename in a writable directory. Never point the output at an input. If FFmpeg exits early, inspect its first error, available disk space and the requested codecs before retrying.
