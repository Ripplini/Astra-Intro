# Astra-Intro

**把一问一答，做成视频的前 8.5 秒。** 给 AI 两句台词，Astra-Intro 就会做出带打字声、点击声和推镜的 Codex 风格片头。你可以单独拿走 MP4，也可以让它直接接上正片。

[![画面先出现“天黑了，小船怎么回家？”，接着回答“看，灯塔亮了。”，最后推入灯塔短片。](demo/preview.gif)](https://github.com/Ripplini/Astra-Intro/releases/download/v1.1.0/demo-1080p60.mp4)

[观看完整演示 · 1 分 38 秒 · 中文配音和字幕](https://github.com/Ripplini/Astra-Intro/releases/download/v1.1.0/demo-1080p60.mp4) · [English](README.en.md)

## 做一个自己的片头

1. **安装一次。** 打开 Codex，告诉它「帮我安装 GitHub 上的 Astra-Intro 开源 Skill」。如果有同名项目，请确认是本仓库的 [astra-intro 技能](skills/astra-intro/SKILL.md)。
2. **开个新对话。** 说「帮我做个问答片头，第一次用，带我选一下」。AI 会问你想用示例还是换成自己的问答，也可以选昵称和头像。想先看效果，就回「先看示例」。
3. **给出两句台词。** 想用自己的昵称、头像或正片，就在同一条消息里一起发。AI 会生成视频，做好后打开 MP4 看效果。

也可以一次说完。比如，附上头像和视频，再发这段话。

> 帮我做个问答片头。昵称用阿屿，头像用我发的帆船图。<br>
> 问「天黑了，小船怎么回家？」<br>
> 答「看，灯塔亮了。」<br>
> 把片头接到我发的视频前面，另存一份。

## 哪些地方可以换？

- **问答**可以用中文或英文。问题最多三行，回答最多两行。字太多会提示你精简。
- **左下角的昵称和头像**都可选。没填时显示「个人工作区」和一枚渐变圆。头像可以发 PNG、JPG 或 WebP。
- **结尾画面**可以放一张图，或从视频开头取一帧。想播放整段视频，记得说「接上正片」。

第一次试用无需准备素材。默认片头从「山的那边是什么？」开始，最后画面推向海上的帆船。

## 需要帮忙？

没有生成视频？先让 AI「检查 astra-intro 的运行环境，告诉我缺什么」。找不到技能、换电脑或想卸载，请看[使用帮助](docs/HELP.md#中文)。你也可以把报错和去掉私人信息的示例发到本项目的 Issues。

[技术说明](docs/TECHNICAL.md) · [实测报告](docs/TEST_REPORT.md) · [发布版本 v1.1.0](https://github.com/Ripplini/Astra-Intro/releases/tag/v1.1.0) · [MIT 许可](LICENSE) · [素材说明](NOTICE) · [English](README.en.md)

这是独立制作的非官方 Skill。画面中的 Codex 界面和模型切换都是动画，不会更改你的账号或模型设置。
