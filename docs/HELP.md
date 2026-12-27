# Astra-Intro · 使用帮助 / Help

[中文首页](../README.md) · [English home](../README.en.md)

## 中文

**只说名字找不到项目？** 复制这句话给能联网、能执行本地命令的 Codex。

> 请从 GitHub 的 Ripplini/Astra-Intro 安装 skills/astra-intro。保留已有版本。检查并在允许时补齐依赖，安装后直接问我用什么问答、是否换昵称和头像、是否接上自己的视频。

**安装后没看到选项？** 说「检查 Astra-Intro 并带我做第一个片头」。允许下载时，AI 可以在已装好的技能目录运行 `node scripts/setup.cjs --repair`。它会尝试用 npm 补装 Canvas，用 Python 和 pip 下载 FFmpeg 到个人缓存。你也可以跳过所有选项，直接说「先看示例」。

**安装完成却没有视频？** 安装只说明技能文件已复制。仓库安装器会再做一次预检。看到 `NOT_READY`，按提示补齐工具后重试预检，不需要覆盖安装。看到 `PREFLIGHT_OK` 后，请让 AI 真正生成一个 MP4。其他安装工具可能只复制文件。机器上需要 Node.js 20 或更高版本、Canvas、FFmpeg 和中文字体。下载依赖时可能需要联网和你的授权。

**不同系统怎么选？** Windows 可以让 AI 直接运行 Node 安装器，或在允许脚本执行时使用 PowerShell。macOS 和 Linux 可用 Node 或 Bash。中文字体可分别尝试微软雅黑、苹方或 Noto Sans CJK SC。本项目在 Windows 上做了渲染实测。

**装在哪里？** 用 Codex 打开项目根目录，让它执行这里的安装器。也可以把 `skills/astra-intro` 整个文件夹放到 Codex 的技能目录。通常是 `~/.codex/skills/`。遇到同名目录，先保留旧版，检查里面有没有自己的素材。如果只想试用，让 AI 在临时文件夹里运行示例，无需覆盖现有安装。

**新对话里找不到？** 试试「用 $astra-intro 做一个默认问答片头」。仍找不到，重启 Codex，检查安装位置是否是 `skills/astra-intro/SKILL.md`，以及外面是否多套了一层目录。

**第一次生成失败？** 复制这句给 AI 就可以了。

> 请检查 astra-intro 的运行环境、中文字体和预览图。先试默认示例，把缺少的东西和解决办法告诉我。不要覆盖旧视频。

[排障说明](../skills/astra-intro/references/troubleshooting.md)列出了检查方法。

**只看到了第一帧？** 指定「用作封面」只会显示一帧。要把视频放到片头后，请说「接上整段正片」。换头像时可指定「脸的位置偏上，裁切时往上移一点」。想保留下次用，再说「记住这个昵称和头像」。头像原文件要保留在可用的位置。

**准备升级或卸载？** 先备份整个技能目录，尤其是导入的头像。新版仓库安装器发现额外文件会停止，移出这些文件后再试。它无法识别你对内置文件的就地修改。旧版本安装器可能会直接删除整个目录。重装后，把头像放回原位置或让 AI 改用新图。若要跨重装保留导入的头像，可提前把它移到偏好文件旁的同名相对子目录，例如 `~/.astra-intro/assets/avatars/`。保留原文件名。旧头像丢失时说「这次用默认头像，保留其他偏好」。

**怎样卸载？** 在项目里让 AI「卸载这次安装的 astra-intro，保留偏好和成片」。若曾将头像导入技能目录，先备份该副本。手动安装的版本也可以移走对应的 `astra-intro` 文件夹。要清除另存的偏好，请明确说「同时清除 astra-intro 偏好」。偏好文件和视频分开存放。

## English

**Can't locate it by name?** Ask Codex with web and local command access.

> Install skills/astra-intro from Ripplini/Astra-Intro on GitHub. Keep existing copies intact. Check dependencies, repair them where allowed and ask about my Q&A, name, avatar and whether to add the intro to my video.

**No choices appeared?** Ask “Check Astra-Intro and walk me through my first intro.” With permission, Codex can run `node scripts/setup.cjs --repair` in the installed skill to add Canvas with npm or fetch FFmpeg to your personal cache using Python and pip. Ask for the sample to skip all choices.

**Installed but no video?** The repository installer copies the files and checks the runtime. If it prints `NOT_READY`, resolve the missing tools and repeat the check without reinstalling. After `PREFLIGHT_OK`, ask for a real sample export. Other installers may just copy files. Rendering needs Node.js 20+, Canvas, FFmpeg and a Chinese font. Downloading tools may require internet access and your permission.

**Which platform?** On Windows use Node, or PowerShell if scripts are allowed. On macOS and Linux use Node or Bash. Try Microsoft YaHei, PingFang SC or Noto Sans CJK SC respectively. Rendering was tested on Windows.

**Where does it go?** Open the project root in Codex and ask it to run the installer. You can also copy the entire `skills/astra-intro` directory into the Codex skills folder, usually `~/.codex/skills/`. Keep any existing folder of the same name until you've checked it for custom assets. To try a sample first, ask your AI to run it from a temporary folder.

**Can't find the skill?** Try “Use $astra-intro to make the sample intro” in a new chat. If needed, restart Codex. Check that the installed path ends in `skills/astra-intro/SKILL.md` without an extra folder in between.

**No MP4?** Ask your AI to check Node.js, Canvas, FFmpeg, Chinese fonts and the preview image, then try the default sample. Copying the skill alone doesn't install missing tools. See the [troubleshooting guide](../skills/astra-intro/references/troubleshooting.md).

**Only seeing one frame?** A cover image or video preview uses the first frame. Ask to append the full clip if it should play after the intro. You can also ask to move the avatar crop up or down. To reuse a name and picture, ask the AI to remember them and keep the source image available.

**Upgrading or removing?** Back up the whole skill folder first. The new repository installer stops if it finds extra files, such as imported pictures. Move them out before retrying. Edits to bundled files are not detected. Older installers may remove the entire directory. For imported avatars, moving the file to the same relative path beside the preferences file (normally `~/.astra-intro/assets/avatars/`) lets a reinstall find it again. Keep the original filename or supply a new picture. If the saved picture is missing, ask for the default avatar for this run without resetting other preferences.

**How do I remove it?** Open the project and ask your AI to uninstall the same copy of Astra-Intro. Back up any imported avatars first. For manual installs, move the installed `astra-intro` folder out of the skills directory. Preferences remain unless you explicitly request removal. Keep your exported videos outside that directory.
