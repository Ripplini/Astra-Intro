# Configuration Schema & CLI Reference

## Precedence Order

Settings resolve in this deterministic order (highest to lowest):

1. Explicit CLI flags (`--question`, `--workspace-name`, `--avatar`, `--model`, etc.)
2. Config file passed via `--config <file.json>` (alias: `--json`)
3. Saved user preferences (`~/.astra-intro/preferences.json`, or `ASTRA_INTRO_PREFS` / `--prefs-file`), skipped when `--no-prefs` is set
4. Built-in factory defaults in `config/default.json`

## Unified JSON Config Schema

Omit a field to use defaults. The example shows an optional star avatar and two fictional sidebar items. With no configuration the icon is a gradient and there are ten fictional items. Use an absolute path for a one-off attachment.

The first and last menu slots represent the target and initial models. Keep the three original names and six levels for the reference animation. Configuration fields for template maintainers affect only the simulated display. The packaged sound timeline is fixed.

The optional preview duration is a label. Omit it to infer a duration when joining a main video. An explicit empty string hides the badge. No key changes the 8.5-second intro length.


```json
{
  "question": "山的那边是什么？",
  "answer": "是海。带你去看看。",
  "preview": "",
  "duration": "",
  "profile": {
    "workspaceName": "个人工作区",
    "avatar": "assets/avatars/preset-spark.png",
    "avatarFocus": [
      0.5,
      0.5
    ]
  },
  "ui": {
    "appName": "Codex",
    "headline": "我们要构建什么？",
    "recentItems": [
      "海岸线手记",
      "山的那边"
    ],
    "activeRecentIndex": 1
  },
  "model": {
    "initial": "GPT-6.1 Sol",
    "target": "GPT-6.3 Astra",
    "options": [
      "GPT-6.3 Astra",
      "GPT-6.2 Astra",
      "GPT-6.1 Sol"
    ]
  },
  "thinking": {
    "levels": [
      "轻度",
      "中等",
      "高",
      "超高",
      "Ultra",
      "Persistent"
    ],
    "initialIndex": 4,
    "targetIndex": 5,
    "boost": true
  },
  "appendVideo": ""
}
```

### Relative Path Resolution

- Relative `avatar`, `preview`, and `appendVideo` paths inside `--config` resolve in order:
  1. Directory containing the config file
  2. Skill root directory (`<skill-dir>/`)
  3. Current working directory
- Relative paths passed directly on CLI resolve in order:
  1. Current working directory
  2. Skill root directory (`<skill-dir>/`)

3. A saved relative avatar is looked up under the skill root, then the preferences folder, then the working directory.

Saving preferences persists the profile, application name, headline, model and thinking settings. It leaves out the question, answer, recent items, media, fonts and output path. For an avatar outside the skill the stored path can be absolute. Use a stable path when saving. Importing a portable copy into the skill is a separate action. Resetting preferences does not delete that copy.

## Full CLI Reference

| Flag | Description |
| --- | --- |
| `--question <text>` | Prompt shown in composer and sent bubble (max 3 lines) |
| `--answer <text>` | Reply shown above preview card (max 2 lines) |
| `--preview <path>` | Custom preview image or video (extracts frame 0) |
| `--duration <M:SS>` | Duration badge on preview card; pass `""` to hide |
| `--append-video <path>` | Append user's main video after the 8.5s intro |
| `--workspace-name <name>` | Bottom-left workspace display name (alias: `--workspace`) |
| `--avatar <path\|default>` | PNG/JPG/JPEG/WebP avatar path, or `default` for gradient circle |
| `--avatar-focus <fx,fy>` | Proportional crop focus in `0..1` (default `0.5,0.5`) |
| `--import-avatar <path>` | Validate and copy the image into `assets/avatars/` as portable relative asset |
| `--avatar-name <slug>` | Filename stem when using `--import-avatar` |
| `--model <name>` | Target model selected at frame 95 |
| `--initial-model <name>` | Initial model displayed before switching |
| `--model-options <a,b,c>` | Three distinct comma-separated models shown in dropdown menu |
| `--levels <l1,l2,...>` | Comma-separated 2–6 thinking level labels |
| `--target-level <name>` | Target thinking level from `--levels` (defaults to last item) |
| `--no-boost` | Disable purple lightning activation |
| `--app-name <name>` | Sidebar brand heading |
| `--headline <text>` | Center stage prompt heading |
| `--config <path>` | Load unified UTF-8 JSON config (alias: `--json`) |
| `--show-prefs` | Show loaded preferences. With `--no-prefs`, `initialized` is false even if a file exists |
| `--save-prefs` | Save profile, title, headline, model and thinking settings |
| `--reset-prefs` | Delete saved user preferences |
| `--no-prefs` | Ignore saved preferences for a single run |
| `--prefs-file <path>` | Override preferences path (or set `ASTRA_INTRO_PREFS`) |
| `--font-cjk <path\|name>` | Custom CJK `.ttf`/`.otf` path or installed font family |
| `--font-sans <path\|name>` | Custom Latin `.ttf`/`.otf` path or installed font family |
| `--check` | Validate dependencies, fonts, layout, avatar, built-in sound and first frame without rendering animation |
| `--out <file.mp4>` | Output MP4 path |
| `--overwrite` | Allow replacing an existing output, never an input |
| `-h`, `--help` | Show CLI usage |
