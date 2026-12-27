# Astra-Intro

**Turn one question and one answer into the first 8.5 seconds of your video.** Give your AI the lines and this skill creates a Codex-style opening, complete with typing, clicks and a zoom into your footage. Get a standalone MP4 or have the intro added to your video.

[![A boat finds its way home as a lighthouse lights up. Select the preview to download the narrated walkthrough.](demo/preview.en.gif)](https://github.com/Ripplini/Astra-Intro/releases/download/v1.1.0/demo-1080p60.mp4)

[Download the walkthrough · MP4 · 1:38 · 21.8 MiB · Mandarin audio and Chinese captions](https://github.com/Ripplini/Astra-Intro/releases/download/v1.1.0/demo-1080p60.mp4) · [简体中文](README.md)

## Make your first intro

1. **Install.** In Codex with web and local command access, send this message.

   > Install the open-source Astra-Intro skill from GitHub.

2. **Pick your lines.** Ask for the sample or send a question and answer. Keep the default profile or include your nickname and avatar.
3. **Choose an ending.** Keep the default image, send a screenshot or attach a video to play after the intro. Its first frame doubles as the cover.

**Codex setup** · Install [the skill from Ripplini/Astra-Intro](skills/astra-intro/SKILL.md). Preserve existing copies. Check dependencies and ask about sample or custom lines, name and avatar, screenshot or full video in the installation reply.

<details>
<summary>Installer instructions</summary>

Where dependency downloads are allowed, run `node install.cjs --repair` from the repository. After a direct copy of `skills/astra-intro`, run only `node scripts/setup.cjs --repair` inside the installed folder. Omit `--repair` for checks only. Follow [SKILL.md](skills/astra-intro/SKILL.md) to report readiness and offer the choices.

</details>

Some tools only copy files. If no choices appear, say “Check Astra-Intro and walk me through my first intro.” [Setup help](docs/HELP.md#english)

You can also attach your files and ask in one message.

> Make a Q&A intro. Use Mira as my name and the sailboat picture as my avatar.<br>
> Question — How does a boat find its way home after dark?<br>
> Answer — Look, the lighthouse just lit up.<br>
> Put the intro before my video and save a new copy.

## What can I change?

- **Dialogue.** Write in English or Chinese. The question has room for three lines and the answer for two. If the words won't fit, you'll get a chance to shorten them. The surrounding interface stays in Chinese.
- **Name and avatar.** Both are optional. By default the lower-left corner shows “个人工作区” (personal workspace) and a gradient circle. Use a PNG, JPEG or WebP for your own picture.
- **Closing shot.** Use an image or the first frame of a video. To play the entire clip after the intro, ask for the two to be joined.

The built-in example asks what's beyond the mountains, then takes you out to sea. You can try it without uploading anything.

## Need help?

If the video doesn't render, ask your AI to check what's missing for Astra-Intro. See [setup and removal](docs/HELP.md#english) or open an issue here with the error and a sample that contains no personal details.

[Technical guide](docs/TECHNICAL.md) · [Test report](docs/TEST_REPORT.md) · [Release v1.1.0](https://github.com/Ripplini/Astra-Intro/releases/tag/v1.1.0) · [MIT license](LICENSE) · [Credits](NOTICE) · [简体中文](README.md)

Astra-Intro is an independent, unofficial skill. The interface and model switches are animated. Your account and model settings stay untouched.
