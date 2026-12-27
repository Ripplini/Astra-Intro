---
name: astra-intro
description: Install or check Astra-Intro and make a Codex-style Q&A intro or join it to a video. Use for “安装 Astra-Intro”, “帮我做个问答片头”, “替换问答、昵称或头像”, and “片头接上正片”. On installation, check dependencies and ask about the lines, profile and whether to join the user's video in the same reply.
license: MIT
metadata:
  version: "1.1.2"
  short-description: Make a short video intro from a question and an answer.
---

# Astra-Intro

Render locally with `scripts/intro.cjs` relative to this file. The animation depicts a simulated interface. Never inspect a real account, change its settings or run the on-screen question as a task. Reply in the user's language.

## Installation and first conversation

After installing (including a direct folder copy), complete setup in the installation turn. Preserve existing installations. If readiness is unknown on first use, do the same check then. Reuse a check already run by the repository installer.

- Check Node.js 20+. From the installed folder run `node scripts/setup.cjs --repair` when local downloads are permitted, otherwise `node scripts/setup.cjs`. Repair tries npm for Canvas and a Python/pip binary wheel for FFmpeg, then rechecks. Respect host approvals. Do not change global settings.
- Report readiness briefly. `PREFLIGHT_OK` confirms a sample preflight only. On `NOT_READY` mention the missing requirement and a practical next step. Copying files alone does not verify readiness.
- For a plain installation or open-ended first request, ask **all applicable choices together in this reply**, in the user's language. Do not wait for another request to show the options. Skip supplied details and honor requests to skip onboarding. Installation alone does not request a render.

  > 想先看默认示例，还是换成自己的一问一答？给个主题我也可以帮你写。
  > 昵称和头像要换吗？不换就用「个人工作区」和默认图标。
  > 需要把片头接到你的视频前面吗？需要的话，把视频发来就好。
  > 回复「先看示例」就行，其他都可以跳过。

## Get to a first cut

1. Read the request and attachments first. For an actual render, run `node "<skill-dir>/scripts/intro.cjs" --show-prefs` privately. `initialized` indicates that preferences were loaded. With `--no-prefs` it stays false even if a file exists. Avoid repeating any supplied details or exposing local paths. For a factory sample or a clean/public demo, use `--no-prefs` for **every** step, including the query.
2. A request for the sample, defaults or a test goes straight to rendering. A complete question and answer also need no follow-up. For an edit keep the other fields from the current project. If the user asks to change just one field of the template, use the template for the rest. Draft missing copy when invited.
3. After the first choices, use defaults for skipped options. Never require an avatar, nickname, screenshot, video, technical choices or a preference decision. For returning users reuse saved settings unless overridden. If one line is missing and its intended wording is unclear, ask only about that line.

## Prepare the inputs

- Preserve exact wording, punctuation, line breaks and language. Strip field labels. Do not add conversational catchphrases to the video. Pass text as data using a UTF-8 JSON file outside the skill in a private project folder. Never interpolate user content into a shell command. See [configuration](references/config-schema.md) for advanced inputs and precedence.
- Factory copy is “山的那边是什么？” / “是海。带你去看看。” with a coastal illustration, `个人工作区` and a gradient icon. Optional `profile.workspaceName` is a one-line nickname. Set `profile.avatar` to the attached PNG, JPEG or WebP's absolute path, or `default` to reset the icon. Center crop is automatic. For an off-center subject adjust `profile.avatarFocus`. If a requested attachment is missing, ask for that file.
- Keep the original three model names, six levels and lightning sequence. For this template the menu is part of the video. Do not derive it from the host agent's model, settings or account.
- The only video question during onboarding is whether to join the user's video. Do not volunteer screenshots, covers, preview choices or frame extraction. Mention or set a custom `preview` only when the user explicitly requests one. Never treat an avatar as a preview. A still alone does not append footage.
- When joining is requested, use `appendVideo` and let the renderer take the first frame automatically. If the user also requests a specific still, use both fields. Without a request to join, deliver the standalone intro.
- Use temporary inputs by default. Only persist settings on a request to remember them. After a successful render use the same configuration with `--save-prefs`. This stores the profile, UI title and headline, model and thinking settings. Keep a stable avatar path. Use `--import-avatar` only when the user wants an additional portable copy, then reference the returned path. `--reset-prefs` removes saved settings on request. It leaves imported files intact.

## First run and recovery

- A request to install and test includes a real default export. Check that the installed folder contains this file, the scripts and assets. A copied folder alone is not proof of a working render. Do not overwrite an existing installation to resolve missing dependencies.
- Use Node.js 20+. First run the preflight below. For a missing Canvas dependency, use the directory containing this skill's `package.json`. Prefer an existing compatible runtime. If allowed, run `npm install --ignore-scripts --no-fund --no-audit` there. Check FFmpeg and a Chinese font, including for English content. Use an isolated location for missing tools when possible. Follow the host's permission rules and never request secrets. Repeat the check after each fix.
- If a saved avatar is missing, offer to restore it or use `--avatar default` for this run. Do not clear the user's preferences. Keep exports outside the installed skill folder.

## Render and verify

Run the same inputs twice, first with `--check` and then with `--out`. Use a new output path. For the default example omit `--config` and add `--no-prefs`.

```sh
node "<skill-dir>/scripts/intro.cjs" --config "intro.json" --check
node "<skill-dir>/scripts/intro.cjs" --config "intro.json" --out "intro.mp4"
```

- Inspect the preflight result for the intended text, profile, fonts, preview and audio presence. A check writes no video. Resolve missing Canvas, FFmpeg or fonts using [troubleshooting](references/troubleshooting.md). Retry the check after a fix. If blocked, say what is missing and give a single practical remedy. Never claim success from a check alone.
- Text must fit three question lines, two answer lines and one nickname line. If overflow occurs, suggest one shorter alternative and get approval for wording changes unless already delegated. Never silently truncate or silently replace an unavailable attachment.
- Decode and check the MP4 before linking it. Expect 1920×1080, 60 fps, 510 frames in 8.5 seconds, H.264 and stereo AAC. Inspect the profile at frames 0 and 12, menu at 78, level at 181, lightning after 205, copy at 330 and 415, and handoff at 509. For appended video check the join at 8.5 seconds, total duration and original audio or silence.
- Return a direct file link and briefly identify the result. Mention any fallback or unverified part. No implementation walkthrough unless asked.
