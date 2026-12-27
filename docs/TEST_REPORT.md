# Astra-Intro 1.1.0 · Local test report / 本机实测报告

2026-12-27 · Windows x64 · Local validation before publication.

**结论**　独立安装后的六组视频全部完成渲染与解码。相同输入下，原版和发行版的 510 帧原始画面逐像素一致，重新合成的 WAV 与原版逐字节一致。另用独立对话测试首次引导。测试范围为本机 Windows 环境。

旧标签的 [README.md](https://github.com/Ripplini/Astra-Intro/blob/v1.1.0/README.md) 为中文首页，英文入口是 `README.en.md`。完整视频在 [Release](https://github.com/Ripplini/Astra-Intro/releases/tag/v1.1.0) 的附件中。下方六组数据来自发布前的测试，不代表后续版本自动通过。

## Environment and isolation / 测试条件

- Windows build 26300, Node.js 24.22.3, npm 11.4.2, `@napi-rs/canvas` 0.1.100, FFmpeg 9.0.2 essentials, Microsoft YaHei and Arial. Python 3.12 and NumPy 2.3.5 were used for verification and rebuilding the sound asset.
- The test used a separate copy of the available Node executable away from its bundled dependencies. New home, skills, preferences and temporary directories were used. `NODE_PATH` and inherited font and encoder overrides were cleared. The first check failed as expected without Canvas. Installing dependencies with `npm install --ignore-scripts --no-fund --no-audit` inside the installed skill enabled rendering. The FFmpeg executable and system fonts came from the host.
- This is an isolated local install on the same OS. A fresh OS or independently downloaded Node distribution was outside the test. Two six-case runs completed. The figures below are from the second run after adding explicit color signaling and audio preflight.
- `quick_validate.py` passed on the source and installed skill. Node installation, duplicate refusal, source protection, PowerShell and Git for Windows shell wrappers, removal and preference cleanup were exercised in isolated destinations. Removing a test installation preserved outside exports and preferences. Explicit preference removal preserved a neighboring test file.

## Render matrix / 成片检查

All six exports were decoded to the end. Video was H.264, 1920 × 1080, progressive 60 fps, YUV 4:2:0, BT.709. Audio was AAC stereo at 44.1 kHz. Decoded timestamps advanced one frame at a time. No adjacent frames were identical in these six outputs.

| Case | Input actually used | Frames | Duration | Result |
| --- | --- | ---: | ---: | --- |
| A | Only `--out`, default Chinese dialogue, gradient and sailboat illustration | 510 | 8.50 s | Pass |
| B | 阿屿, square PNG, lighthouse dialogue, movie as preview only | 510 | 8.50 s | Pass |
| C | Mira Coast, landscape JPEG, English question and answer | 510 | 8.50 s | Pass |
| D | 南岸影像手记, portrait WebP, crop focus (0.5, 0.27), three question lines and two answer lines | 510 | 8.50 s | Pass |
| E1 | B's profile plus a 2 s, 720p30 clip with 48 kHz mono test tone | 630 | 10.50 s | Pass |
| E2 | B's profile plus the 3 s, 1080p60 silent lighthouse film | 690 | 11.50 s | Pass |

- Checked default and custom profiles, the menu, level, flash, typed and sent dialogue, and the last frame. In the original camera move, the avatar starts to leave the left edge by frame 12. Frame 0 shows the whole circle. Preview-only and appended exports had different lengths as requested.
- E1's resampled audio matched the source test region at correlation 0.999999. The dominant frequency measured 439.79 Hz for a 440 Hz tone. E2 decoded to digital silence after the AAC boundary. The original 8.5-second section retained its effects.
- Additional checks passed for the built-in star avatar, custom font files, one-off gradient reset, preview badge suppression, avatar import and moving the skill with a relative avatar. Preference reuse, exclusion of dialogue, command-line precedence, config overrides, bypass and reset were verified.
- Rejected cases included blank copy, excess lines, oversized text or nickname, missing or unsupported avatar, out-of-range crop, a protected preset name, a broken preview, audio-only main input, malformed duration, missing font or FFmpeg, four menu entries, an all-zero effect track, and attempts to overwrite a source or existing output. A failed preview check left preferences untouched.

## Original comparison / 原版对照

1. Checked the original animation source, its rendered baseline and key shots of the earlier full-length movie. The comparison used a temporary in-memory copy of the original renderer. Both routines received the same fictional sidebar list, question, answer, image and duration setting. The originals stayed read-only. Comparing the RGBA buffers at every frame gave **510 matches, 0 differences**. This is a like-for-like comparison. The distributed sample deliberately uses different content from the private movie.
2. Restored the original sidebar chevron, intermediate slider ticks and pointer position at frame 175. At frames 78, 95, 120–170, 175, 205, 330, 415 and 509 the same comparison also passed. The three display names match the original and correspond to locally listed model identifiers. The six displayed levels follow the original animation. They are not a live list of all available settings. See [timing](TECHNICAL.md).
3. The previous public synthesis differed from the reference. Regenerating the original seeded procedural sound produced a byte-identical WAV, SHA-256 `a74368a1aac1a9f47ecbe510f3c6cfe6f7ce316fd78432dc4f60d6c30235eae6`. The default MP4 and original baseline also had identical decoded stereo 16-bit PCM hashes. This comparison concerns the intro, not any soundtrack of the longer private film.
4. Before and after digests of 48 private source, backup and reference files matched. No original installation was replaced.

## First use / 独立对话

An independent agent received the installed skill and only “帮我做个问答片头。” It asked for the lines once, offered the sample and made the profile optional. A second message supplied the lighthouse exchange, 阿屿, a sailboat PNG and a request to skip saving. It exported and decoded a standalone 510-frame MP4 and inspected key frames. No preferences file was created. This trial surfaced the missing sound status in preflight. The subsequent check reports the effect track and rejected a silent replacement. A separate English render supplied the English README preview.

## Demonstration and privacy / 演示与隐私

- A new three-turn trial used a clean local install with preferences disabled. The tester asked for help choosing the dialogue, nickname and avatar, requested the default sample, then supplied new lines, the name 阿屿, a fictional sailboat PNG and a silent lighthouse clip. The two resulting MP4s matched cases A and E2 byte for byte. No saved profile was created.
- The narrated walkthrough runs for 98.31 seconds. The distribution copy decodes fully with 5,898 frames at 1920 × 1080 and 60 fps. The video was converted to H.264 and the AAC audio stream was copied unchanged. The audio packet hashes match the supplied edit. Editor and device metadata were removed.
- The chat graphics illustrate the installation request. The actual installation and preflight ran locally from the release files. A separate render of the default example matched the demonstration source byte for byte.
- Both README previews are short animated GIFs. The walkthrough has its own Chinese captions.
- The v1.1.0 tag contains 31 tracked files. Its Release has one separately uploaded file, `demo-1080p60.mp4`. The 32-item prepublication checklist included both. GitHub-generated source archives are excluded. Checks cover document links, credentials, personal paths, media tags and fictional sample data.

## First-run checks on 1.1.2 / 首次使用复验

Windows x64, Node.js 24.22.3, npm 11.4.2, Python 3.12 with pip and an installed Chinese font. The isolated skill started without Canvas or FFmpeg.

- Strict preflight returned 2. Running `node scripts/setup.cjs --repair` in the installed copy added Canvas and cached FFmpeg. The default MP4 decoded without errors, 510 frames in 8.5 seconds.
- PowerShell `-Repair -RequireReady` passed with cached FFmpeg and a fresh skill directory. Repeat setup reused the dependencies. Duplicate installation was refused. An invalid explicit FFmpeg path returned 2.
- The setup script prints the choices. A client that only copies the folder can skip setup. These command tests do not guarantee a conversational response from every client.

## Follow-up checks on the 1.1.1 working copy / 后续复验

2026-12-28 · Windows x64 · The checks here are separate from the original six-case matrix.

- A clean Node.js 24.22.3 runtime without Canvas reported `NOT_READY`. With Canvas installed but FFmpeg missing, the PowerShell wrapper correctly returned exit 2 in strict mode. Node, PowerShell 7.6.9 and the Git for Windows shell passed preflight with the dependencies present. The repository installer does not fetch dependencies.
- A test avatar prevented replacement, uninstall and preference purge. Moving it outside the installation let uninstall proceed. Reinstalling with a recoverable avatar and retained preferences passed the check.
- Both the default 510-frame export and a 600-frame export with a custom profile, different dialogue and a 1.5-second test clip matched the corresponding v1.1.0 outputs byte for byte on the same machine and decoded without errors.
- Windows 隔离环境已验证预检提示、额外文件保护及两种导出。通过 Codex 自带安装工具直接复制技能子目录时，不会触发仓库安装器的预检。需要单独试生成 MP4。

## Limits / 未实测范围

These tests cover Windows. They do not guarantee automatic discovery in every client. Native macOS and Linux rendering and playback on external platforms were not tested.
