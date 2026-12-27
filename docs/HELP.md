# Astra-Intro · Help / 使用帮助

[中文首页](../README.zh-CN.md) · [English home](../README.md)

## 中文

**装在哪里？** 用 Codex 打开项目根目录，让它执行这里的安装器。也可以把 `skills/astra-intro` 整个文件夹放到 Codex 的技能目录。通常是 `~/.codex/skills/`。遇到同名目录，先保留旧版，检查里面有没有自己的素材。如果只想试用，让 AI 在临时文件夹里运行示例，无需覆盖现有安装。

**新对话里找不到？** 试试「用 $astra-intro 做一个默认问答片头」。仍找不到，重启 Codex，检查安装位置是否是 `skills/astra-intro/SKILL.md`，以及外面是否多套了一层目录。

**第一次生成失败？** 复制这句给 AI 就可以了。

> 请检查 astra-intro 的运行环境、中文字体和预览图。先试默认示例，把缺少的东西和解决办法告诉我。不要覆盖旧视频。

电脑需要 Node.js、Canvas、FFmpeg 和中文字体。文件复制完成后还有可能缺少依赖。[排障说明](../skills/astra-intro/references/troubleshooting.md)列出了检查方法。

**只看到了第一帧？** 指定「用作封面」只会显示一帧。要把视频放到片头后，请说「接上整段正片」。换头像时可指定「脸的位置偏上，裁切时往上移一点」。想保留下次用，再说「记住这个昵称和头像」。头像原文件要保留在可用的位置。

**怎样卸载？** 在项目里让 AI「卸载这次安装的 astra-intro，保留偏好和成片」。若曾将头像导入技能目录，先备份该副本。手动安装的版本也可以移走对应的 `astra-intro` 文件夹。要清除另存的偏好，请明确说「同时清除 astra-intro 偏好」。偏好文件和视频分开存放。

## English

**Where does it go?** Open the project root in Codex and ask it to run the installer. You can also copy the entire `skills/astra-intro` directory into the Codex skills folder, usually `~/.codex/skills/`. Keep any existing folder of the same name until you've checked it for custom assets. To try a sample first, ask your AI to run it from a temporary folder.

**Can't find the skill?** Try “Use $astra-intro to make the sample intro” in a new chat. If needed, restart Codex. Check that the installed path ends in `skills/astra-intro/SKILL.md` without an extra folder in between.

**No MP4?** Ask your AI to check Node.js, Canvas, FFmpeg, Chinese fonts and the preview image, then try the default sample. Copying the skill alone doesn't install missing tools. See the [troubleshooting guide](../skills/astra-intro/references/troubleshooting.md).

**Only seeing one frame?** A cover image or video preview uses the first frame. Ask to append the full clip if it should play after the intro. You can also ask to move the avatar crop up or down. To reuse a name and picture, ask the AI to remember them and keep the source image available.

**How do I remove it?** Open the project and ask your AI to uninstall the same copy of Astra-Intro. Back up any imported avatars first. For manual installs, move the installed `astra-intro` folder out of the skills directory. Preferences remain unless you explicitly request removal. Keep your exported videos outside that directory.
