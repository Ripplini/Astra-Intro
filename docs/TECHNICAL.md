# Astra-Intro · Technical guide / 技术说明

[中文使用帮助](HELP.md#中文) · [English help](HELP.md#english) · [参数与配置 / Reference](../skills/astra-intro/references/config-schema.md) · [排障 / Troubleshooting](../skills/astra-intro/references/troubleshooting.md) · [验证范围 / Test scope](TEST_REPORT.md)

## Installation / 安装

Install from the repository root. The installer copies the skill files. It does not install Node, Canvas, fonts or FFmpeg. Use one entry point. The PowerShell and Bash wrappers delegate to Node.

在仓库根目录任选一种方式。默认目标是 `$CODEX_HOME/skills/astra-intro`，未设置时为 `~/.codex/skills/astra-intro`。只想试用可指定全新的临时目录。原目录中有同名技能时，默认拒绝覆盖。

```sh
node install.cjs
node install.cjs --dest "./trial/skills"
```

| Entry point | Example |
| --- | --- |
| Node.js | `node install.cjs --help` |
| PowerShell | `.\install.ps1 -Dest "./trial/skills"` |
| Bash | `bash install.sh --dest "./trial/skills"` |
| Check a trial copy | `node "./trial/skills/astra-intro/scripts/intro.cjs" --no-prefs --check` |

`--target codex` is the default. `claude`, `agents` and `antigravity` select `~/.claude/skills`, `./.agents/skills` and `~/.gemini/antigravity/skills` respectively. These are copy destinations. Automatic discovery by each host is a separate question. `--dest` takes precedence and points to the parent of `astra-intro`.

To remove an installation, run the same installer with the **same destination** and `--uninstall`. Preferences survive unless you add `--purge-prefs`. `--force` replaces the installation, including files you imported or added to that directory. Back it up first. Keep exports outside the skill.

卸载时指定相同的安装位置并加 `--uninstall`。加 `--purge-prefs` 才会清除偏好文件。`--force` 会替换整个安装目录。升级或卸载前应另存已导入的头像。安装清单只包含内置文件。

## Runtime / 运行环境

- Node.js 20+ as declared in the package. The tested version is in the report. The Canvas package is pinned to `@napi-rs/canvas@0.1.100`. The renderer first looks for the package locally, then alongside the Node executable's parent directory. If absent, run `npm install` **inside the installed skill**, not the repository root.
- FFmpeg needs H.264 via libx264, AAC, PNG and the standard audio/video filters. Set `FFMPEG_BINARY` to its full executable path, put it in `~/.cache/astra-intro/bin/`, or put it on `PATH`. No ffprobe requirement.
- Provide a Chinese font even for English dialogue since the interface contains Chinese. Microsoft YaHei and Arial were used for the reference. Other fonts can change wrapping. The renderer checks font availability. Check the actual frames for glyph coverage.

本机已有依赖就可直接渲染。缺少 Canvas 时在安装后的技能目录运行 `npm install`。中文界面仍需中文字体。只有重新合成开发素材才需要 Python 和 NumPy。

## Render / 渲染

Run from the skill directory with an unused output path. For the example below, change into `trial/skills/astra-intro` after the trial install. Replace the example filenames with local files you can use.

```sh
node scripts/intro.cjs --no-prefs --check
node scripts/intro.cjs --no-prefs --out "./outputs/sample.mp4"
```

Save this as `intro.json` alongside the supplied files. Omit the avatar or `appendVideo` field if the file isn't available.

```json
{
  "question": "天黑了，小船怎么回家？",
  "answer": "看，灯塔亮了。",
  "profile": { "workspaceName": "阿屿", "avatar": "sail.png" },
  "appendVideo": "lighthouse.mp4"
}
```

```sh
node scripts/intro.cjs --no-prefs --config intro.json --check
node scripts/intro.cjs --no-prefs --config intro.json --out "./outputs/with-intro.mp4"
```

`--check` decodes the avatar and first video frame, measures text and checks the effect track. It renders zero animation frames. A successful check is separate from a full encode and decode. Use `--preview` for a still or frame zero, `--append-video` for the entire main video. When both are set, the explicit preview wins.

`--preview` 只取首帧。`--append-video` 才拼接整段正片。默认用正片首帧作预览，另传预览图可以覆盖。时长角标由视频时长四舍五入得到，纯图片默认隐藏。

## Output and timing / 输出与时间轴

The renderer redraws each frame in Canvas at 1920 × 1080, then pipes RGBA to FFmpeg. The intro has 510 frames at 60 fps and 374,850 stereo samples per channel at 44.1 kHz. Color output is SDR BT.709, 8-bit YUV 4:2:0, H.264 with AAC. The appended clip is decoded and re-encoded to match, preserving aspect ratio with black padding as needed. A silent source gets a silent stereo track. A lower frame rate main clip remains limited by its original motion samples.

| Zero-based frame | Visible action |
| --- | --- |
| 0, 12 | Sidebar, nickname and optional circular avatar |
| 59–102 | Dropdown with GPT-6.3 Astra, GPT-6.2 Astra and GPT-6.1 Sol in that order |
| 95 | GPT-6.1 Sol changes to GPT-6.3 Astra |
| 120, 130, 140, 150, 160, 170 | 轻度 → 中等 → 高 → 超高 → Ultra → Persistent |
| 205 | Lightning turns on |
| 246–328, 347 | Typing and send |
| 370–394, 415 | Answer and preview |
| 509, 510 | Full-screen preview followed by the first main frame if appended |

模型和档位是原版动画的固定展示内容。初始档位为 Ultra。切换模型后从轻度逐级升至 Persistent。这些标签不代表用户当下可选的模型清单。`modelRun` 保留 `GPT-` 后 0.105 em 间距。默认菜单坐标为 (855, 434)，尺寸为 201 × 146。原版鼠标在第 175 帧停于 (1056, 624)。

## Maintainers / 开发者

- [Execution instructions](../skills/astra-intro/SKILL.md) belong to the agent. Update the two READMEs when the user workflow changes. Include runtime additions in the installer allowlist.
- `node scripts/generate-assets.cjs` redraws the daytime illustration and the optional star avatar. `scripts/coast.cjs` also contains the original evening scene and example sailboat avatar. No external footage or fonts are embedded in the skill.
- `node scripts/generate-sfx.cjs` rebuilds the packaged effects using the original NumPy seed, event schedule and transform lengths. This is optional. Set `PYTHON` to a Python interpreter with NumPy. The wrapper verifies the reference WAV digest. Rebuild only in a working copy.
- Verify an export with `ffmpeg -v error -xerror -i intro.mp4 -f null -` and inspect the frames above. For exact frame and audio checks see the [test report](TEST_REPORT.md).
- The 79-second demo starts with an excerpt, then shows a guided first conversation. The dialogue is condensed from a trial with fictional inputs. It illustrates the choices rather than a fixed client interface. The full sample starts at 29.00 seconds. The full custom intro and three-second main clip start at 61.50 seconds. Only the original effect track is present.
