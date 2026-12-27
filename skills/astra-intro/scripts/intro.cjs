'use strict'
const path = require('node:path')
const os = require('node:os')
const fs = require('node:fs')
const child = require('node:child_process')
const { createRequire } = require('node:module')

function getCanvas() {
  try {
    return require('@napi-rs/canvas')
  } catch (primaryErr) {
    try {
      return createRequire(path.resolve(path.dirname(process.execPath), '..', 'package.json'))('@napi-rs/canvas')
    } catch (fallbackErr) {
      throw new Error(
        '未找到依赖 @napi-rs/canvas。请在技能目录运行 `npm install`，或在工作区安装 `@napi-rs/canvas@0.1.100` 并将对应 node_modules 路径加入 NODE_PATH。'
      )
    }
  }
}

const HELP_TEXT = `astra-intro — Codex-style Q&A video intro · 8.5 s · 1080p60

Usage:
  node scripts/intro.cjs [options]

Content & Output:
  --question <text>         Prompt text shown in composer & sent bubble (max 3 lines)
  --answer <text>           Reply text shown above preview card (max 2 lines)
  --preview <path>          Custom preview image or video (extracts frame 0)
  --duration <M:SS>         Preview duration badge (empty string "" hides badge)
  --append-video <path>     Seamlessly append user's main video after the 8.5s intro
  --out <file.mp4>          Output MP4 path (refuses overwrite unless --overwrite)
  --overwrite               Allow overwriting an existing --out file

Profile (Bottom-Left Simulated Workspace):
  --workspace-name <name>   Display name (alias: --workspace)
  --avatar <path|default>   PNG/JPG/WebP path (relative or absolute), or "default"
  --avatar-focus <fx,fy>    Proportional crop focus in 0..1 (default: 0.5,0.5)
  --import-avatar <path>    Validate & copy avatar into assets/avatars/ as relative asset
  --avatar-name <slug>      Target filename stem when using --import-avatar

Model, Thinking & UI Customization:
  --model <name>            Target model selected during animation
  --initial-model <name>    Initial model shown before switching
  --model-options <a,b,c>   Comma-separated 3 model choices in dropdown
  --levels <l1,l2,...>      Comma-separated 2-6 thinking levels
  --target-level <name>     Target thinking level name from --levels
  --no-boost                Keep purple lightning toggle off
  --app-name <name>         Sidebar brand title (default from config/default.json)
  --headline <text>         Center stage headline text

Config, Preferences & Fonts:
  --config <file.json>      Load unified UTF-8 JSON config (alias: --json)
  --show-prefs              Print saved user preferences and first-time status
  --save-prefs              Save current profile/model/thinking/ui settings for reuse
  --reset-prefs             Clear saved user preferences
  --no-prefs                Ignore saved preferences for this run
  --prefs-file <path>       Custom preference file path (or env ASTRA_INTRO_PREFS)
  --font-cjk <path|family>  Custom CJK font file (.ttf/.otf) or installed family name
  --font-sans <path|family> Custom Latin font file (.ttf/.otf) or installed family name
  --check                   Validate dependencies, fonts, layout, avatar & video only
  -h, --help                Show this help text
`

const rawArgs = process.argv.slice(2)
if (rawArgs.includes('--help') || rawArgs.includes('-h')) {
  console.log(HELP_TEXT)
  process.exit(0)
}

const skillRoot = path.resolve(__dirname, '..')
const assetsRoot = path.join(skillRoot, 'assets')
const asset = (s) => path.join(assetsRoot, s)
const defaultConfigPath = path.join(skillRoot, 'config', 'default.json')
const AVATAR_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp'])
const DEFAULT_PREFS_PATH = process.env.ASTRA_INTRO_PREFS
  ? path.resolve(process.env.ASTRA_INTRO_PREFS)
  : path.join(os.homedir(), '.astra-intro', 'preferences.json')

function findFfmpeg() {
  if (process.env.FFMPEG_BINARY) return process.env.FFMPEG_BINARY
  const exeName = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg'
  const cachedBin = path.join(os.homedir(), '.cache', 'astra-intro', 'bin', exeName)
  if (fs.existsSync(cachedBin)) return cachedBin
  return 'ffmpeg'
}

const ff = findFfmpeg()

const booleanFlags = new Set(['--check', '--show-prefs', '--save-prefs', '--reset-prefs', '--no-prefs', '--no-boost', '--overwrite'])
const valueFlags = new Set([
  '--question', '--answer', '--out', '--preview', '--duration', '--append-video',
  '--json', '--config', '--prefs-file',
  '--workspace-name', '--workspace', '--avatar', '--avatar-focus', '--import-avatar', '--avatar-name',
  '--model', '--initial-model', '--model-options', '--levels', '--target-level',
  '--app-name', '--headline', '--font-cjk', '--font-sans'
])

const opts = {}
const args = rawArgs.slice()
while (args.length) {
  const k = args.shift()
  if (booleanFlags.has(k)) {
    opts[k.slice(2)] = true
    continue
  }
  if (!valueFlags.has(k) || !args.length) {
    throw new Error('参数不完整或未知: ' + k + '（可运行 --help 查看全部参数）')
  }
  opts[k.slice(2)] = args.shift()
}

if (opts.config && opts.json) throw new Error('不能同时指定 --config 和 --json')
if (opts['workspace-name'] != null && opts.workspace != null) throw new Error('不能同时指定 --workspace-name 和 --workspace')
if (opts.avatar != null && opts['import-avatar'] != null) throw new Error('不能同时指定 --avatar 和 --import-avatar')

const prefsPath = opts['prefs-file'] ? path.resolve(opts['prefs-file']) : DEFAULT_PREFS_PATH

if (opts['reset-prefs']) {
  const existed = fs.existsSync(prefsPath)
  if (existed) fs.rmSync(prefsPath, { force: true })
  console.log(JSON.stringify({ mode: 'reset-prefs', prefsPath, removed: existed }))
  process.exit(0)
}

function readJsonFile(filePath, label) {
  if (!fs.existsSync(filePath)) throw new Error(label + '不存在: ' + filePath)
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, ''))
  } catch (e) {
    throw new Error(label + '不是合法的 UTF-8 JSON (' + filePath + '): ' + e.message)
  }
}

const defaults = readJsonFile(defaultConfigPath, '默认配置')
const savedPrefs = (!opts['no-prefs'] && fs.existsSync(prefsPath)) ? readJsonFile(prefsPath, '已保存偏好配置') : null

if (opts['show-prefs']) {
  console.log(JSON.stringify({
    mode: 'show-prefs',
    prefsPath,
    initialized: Boolean(savedPrefs),
    saved: savedPrefs,
    defaults: {
      question: defaults.question,
      answer: defaults.answer,
      duration: defaults.duration,
      profile: defaults.profile,
      ui: { appName: defaults.ui?.appName, headline: defaults.ui?.headline },
      model: defaults.model,
      thinking: defaults.thinking
    }
  }, null, 2))
  process.exit(0)
}

const { createCanvas, loadImage, Path2D, GlobalFonts } = getCanvas()

const configPath = opts.config || opts.json
const configDir = configPath ? path.dirname(path.resolve(configPath)) : null
const fileCfg = configPath ? readJsonFile(configPath, '配置文件') : {}
const prefsDir = savedPrefs ? path.dirname(prefsPath) : null

const fileProfile = (fileCfg.profile && typeof fileCfg.profile === 'object') ? fileCfg.profile : {}
const savedProfile = (savedPrefs?.profile && typeof savedPrefs.profile === 'object') ? savedPrefs.profile : {}
const defProfile = (defaults.profile && typeof defaults.profile === 'object') ? defaults.profile : {}

const fileUi = (fileCfg.ui && typeof fileCfg.ui === 'object') ? fileCfg.ui : {}
const savedUi = (savedPrefs?.ui && typeof savedPrefs.ui === 'object') ? savedPrefs.ui : {}
const defUi = (defaults.ui && typeof defaults.ui === 'object') ? defaults.ui : {}

const fileModel = (fileCfg.model && typeof fileCfg.model === 'object') ? fileCfg.model : {}
const savedModel = (savedPrefs?.model && typeof savedPrefs.model === 'object') ? savedPrefs.model : {}
const defModel = (defaults.model && typeof defaults.model === 'object') ? defaults.model : {}

const fileThinking = (fileCfg.thinking && typeof fileCfg.thinking === 'object') ? fileCfg.thinking : {}
const savedThinking = (savedPrefs?.thinking && typeof savedPrefs.thinking === 'object') ? savedPrefs.thinking : {}
const defThinking = (defaults.thinking && typeof defaults.thinking === 'object') ? defaults.thinking : {}

const pick = (...vals) => vals.find((v) => v !== undefined && v !== null)
const pickStr = (...vals) => vals.find((v) => typeof v === 'string' && v.trim() !== '')

function parseFocus(val) {
  if (val === undefined || val === null || val === '') return null
  let pair = val
  if (typeof val === 'string') pair = val.split(',').map((s) => Number(s.trim()))
  if (!Array.isArray(pair) || pair.length !== 2 || pair.some((v) => typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 1)) {
    throw new Error('avatarFocus 应为 0 到 1 之间的两个数字，例如 0.5,0.5 或 [0.5, 0.35]')
  }
  return [pair[0], pair[1]]
}

function parseList(val) {
  if (val === undefined || val === null || val === '') return null
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean)
  if (typeof val === 'string') return val.split(',').map((v) => v.trim()).filter(Boolean)
  return null
}

function resolveExistingFile(raw, dirs, label) {
  if (path.isAbsolute(raw)) {
    if (fs.existsSync(raw) && fs.statSync(raw).isFile()) return raw
    throw new Error(label + '文件不存在: ' + raw)
  }
  const tried = []
  for (const d of dirs) {
    if (!d) continue
    const candidate = path.resolve(d, raw)
    if (tried.includes(candidate)) continue
    tried.push(candidate)
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate
  }
  throw new Error(label + '文件不存在（已按相对路径查找）: ' + raw)
}

function validateAvatarExt(filePath) {
  const ext = path.extname(filePath).toLowerCase()
  if (!AVATAR_EXTS.has(ext)) {
    throw new Error('头像格式仅支持 PNG、JPG、JPEG、WebP，当前为: ' + (ext || '无扩展名'))
  }
  return ext
}

function toPortablePath(absPath) {
  const rel = path.relative(skillRoot, absPath)
  if (rel && !rel.startsWith('..') && !path.isAbsolute(rel)) return rel.split(path.sep).join('/')
  return absPath
}

function sanitizeStem(name) {
  return String(name || '')
    .trim()
    .replace(/[\\/:*?"<>|\s]+/g, '-')
    .replace(/^[.-]+|[.-]+$/g, '')
    .slice(0, 64) || 'avatar'
}

function formatDuration(sec) {
  const total = Math.max(0, Math.round(sec))
  const m = Math.floor(total / 60)
  const s = total % 60
  return m + ':' + String(s).padStart(2, '0')
}

function probeMedia(filePath) {
  const res = child.spawnSync(ff, ['-hide_banner', '-i', filePath], { windowsHide: true, encoding: 'utf8' })
  const info = (res.stderr || '') + '\n' + (res.stdout || '')
  const hasVideo = /Stream #\d+:\d+[^:\n]*:\s*Video:/i.test(info)
  const hasAudio = /Stream #\d+:\d+[^:\n]*:\s*Audio:/i.test(info)
  const durMatch = info.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/)
  const durationSec = durMatch
    ? Number(durMatch[1]) * 3600 + Number(durMatch[2]) * 60 + Number(durMatch[3])
    : null
  return { hasVideo, hasAudio, durationSec, raw: info }
}

// Resolve fonts with cross-platform fallback + optional custom font file registration
function resolveFont(overrideVal, envVal, candidates, label) {
  const explicit = pickStr(overrideVal, envVal)
  if (explicit) {
    if (fs.existsSync(explicit) && fs.statSync(explicit).isFile()) {
      const regName = 'AstraCustom_' + label
      if (!GlobalFonts.registerFromPath(explicit, regName)) throw new Error('字体文件无法加载: ' + explicit)
      return { family: regName, available: true, source: explicit }
    }
    if (GlobalFonts.has(explicit)) return { family: explicit, available: true, source: 'system' }
    throw new Error('指定的' + label + '字体未找到: ' + explicit + '（请传入已安装字体名或 .ttf/.otf 路径）')
  }
  for (const family of candidates) {
    if (GlobalFonts.has(family)) return { family, available: true, source: 'system' }
  }
  return { family: candidates[0], available: false, source: 'fallback-missing' }
}

const cjkFontInfo = resolveFont(
  opts['font-cjk'],
  process.env.ASTRA_CJK_FONT,
  ['Microsoft YaHei', 'PingFang SC', 'Noto Sans CJK SC', 'Noto Sans SC', 'Source Han Sans SC', 'WenQuanYi Micro Hei', 'SimHei', 'Heiti SC'],
  '中文字体'
)
const sansFontInfo = resolveFont(
  opts['font-sans'],
  process.env.ASTRA_SANS_FONT,
  ['Arial', 'Helvetica Neue', 'Inter', 'Segoe UI', 'Noto Sans', 'DejaVu Sans', 'Liberation Sans', cjkFontInfo.family],
  '西文字体'
)

// Resolve Q&A, preview, append video & duration
if (!cjkFontInfo.available) throw new Error('界面需要中文字体，请用 --font-cjk 指定已安装的中文字体或字体文件。')
const q = pick(opts.question, fileCfg.question, defaults.question)
const a = pick(opts.answer, fileCfg.answer, defaults.answer)
if ([q, a].some((v) => typeof v !== 'string' || !v.trim())) throw new Error('请提供非空问题和回答')

const out = opts.out && path.resolve(opts.out)

const appendFromCli = typeof opts['append-video'] === 'string' && opts['append-video'].trim() !== '' ? opts['append-video'].trim() : null
const appendFromCfg = typeof fileCfg.appendVideo === 'string' && fileCfg.appendVideo.trim() !== '' ? fileCfg.appendVideo.trim() : null
const rawAppendVideo = appendFromCli || appendFromCfg
const appendVideoPath = rawAppendVideo
  ? resolveExistingFile(rawAppendVideo, appendFromCli ? [process.cwd(), skillRoot] : [configDir, skillRoot, process.cwd()], '待衔接正片视频')
  : null

const previewFromCli = typeof opts.preview === 'string' && opts.preview.trim() !== '' ? opts.preview.trim() : null
const previewFromCfg = typeof fileCfg.preview === 'string' && fileCfg.preview.trim() !== '' ? fileCfg.preview.trim() : null
const customPreviewInput = previewFromCli || previewFromCfg
const defaultPreviewPath = asset('default-preview.png')
const sourcePreview = customPreviewInput
  ? resolveExistingFile(customPreviewInput, previewFromCli ? [process.cwd(), skillRoot] : [configDir, skillRoot, process.cwd()], '预览图')
  : (appendVideoPath || defaultPreviewPath)
const needsPreviewExtract = Boolean(customPreviewInput || appendVideoPath)

const explicitDuration = pick(opts.duration, fileCfg.duration)
let durationLabel = explicitDuration !== undefined
  ? String(explicitDuration)
  : (customPreviewInput ? '' : (appendVideoPath ? '' : (defaults.duration ?? '0:32')))
if (durationLabel && !/^\d{1,3}:[0-5]\d$/.test(durationLabel)) {
  throw new Error('时长格式应为 分:秒（例如 0:39），或传空字符串 "" 隐藏时长标签')
}

// Resolve profile settings (workspace name + circular avatar)
const cliWorkspaceName = pick(opts['workspace-name'], opts.workspace)
const cfgWorkspaceName = pick(fileProfile.workspaceName, fileCfg.workspaceName)
const savedWorkspaceName = pick(savedProfile.workspaceName, savedPrefs?.workspaceName)
const customWorkspaceName = pickStr(cliWorkspaceName, cfgWorkspaceName, savedWorkspaceName)
const defaultWorkspaceName = pickStr(defProfile.workspaceName)
if (!defaultWorkspaceName) throw new Error('默认配置缺少 profile.workspaceName: ' + defaultConfigPath)
const workspaceName = (customWorkspaceName ?? defaultWorkspaceName).trim()
const isDefaultWorkspaceName = workspaceName === defaultWorkspaceName

const forceDefaultAvatar = (v) => typeof v === 'string' && ['default', 'none', 'gradient'].includes(v.trim().toLowerCase())
const importAvatarInput = typeof opts['import-avatar'] === 'string' && opts['import-avatar'].trim() !== '' ? opts['import-avatar'].trim() : null
let avatarSource = null
let avatarSearchDirs = [process.cwd(), skillRoot]
if (!importAvatarInput) {
  if (opts.avatar !== undefined) {
    if (!forceDefaultAvatar(opts.avatar) && opts.avatar.trim() !== '') {
      avatarSource = opts.avatar.trim()
      avatarSearchDirs = [process.cwd(), skillRoot]
    }
  } else if (fileProfile.avatar !== undefined || fileCfg.avatar !== undefined) {
    const v = pick(fileProfile.avatar, fileCfg.avatar)
    if (typeof v === 'string' && v.trim() !== '' && !forceDefaultAvatar(v)) {
      avatarSource = v.trim()
      avatarSearchDirs = [configDir, skillRoot, process.cwd()]
    }
  } else if (savedProfile.avatar !== undefined || savedPrefs?.avatar !== undefined) {
    const v = pick(savedProfile.avatar, savedPrefs?.avatar)
    if (typeof v === 'string' && v.trim() !== '' && !forceDefaultAvatar(v)) {
      avatarSource = v.trim()
      avatarSearchDirs = [skillRoot, prefsDir, process.cwd()]
    }
  } else if (typeof defProfile.avatar === 'string' && defProfile.avatar.trim() !== '') {
    avatarSource = defProfile.avatar.trim()
    avatarSearchDirs = [skillRoot]
  }
}

const avatarFocus =
  parseFocus(opts['avatar-focus']) ??
  parseFocus(fileProfile.avatarFocus) ??
  parseFocus(fileCfg.avatarFocus) ??
  parseFocus(savedProfile.avatarFocus) ??
  parseFocus(defProfile.avatarFocus) ??
  [0.5, 0.5]

let resolvedAvatar = null
if (avatarSource) {
  resolvedAvatar = resolveExistingFile(avatarSource, avatarSearchDirs, '头像')
  validateAvatarExt(resolvedAvatar)
}

// Resolve UI settings
const appName = pickStr(opts['app-name'], fileUi.appName, fileCfg.appName, savedUi.appName, defUi.appName) || 'Codex'
const headline = pickStr(opts.headline, fileUi.headline, fileCfg.headline, savedUi.headline, defUi.headline) || '我们要构建什么？'
const recentItems = (
  Array.isArray(fileUi.recentItems) && fileUi.recentItems.length
    ? fileUi.recentItems
    : (Array.isArray(savedUi.recentItems) && savedUi.recentItems.length ? savedUi.recentItems : defUi.recentItems)
) || []
const activeRecentIndex = Number.isInteger(fileUi.activeRecentIndex)
  ? fileUi.activeRecentIndex
  : (Number.isInteger(savedUi.activeRecentIndex) ? savedUi.activeRecentIndex : (defUi.activeRecentIndex ?? 1))

// Resolve model options (3 choices: index 0 = target, index 2 = initial)
const baseOptions =
  parseList(opts['model-options']) ??
  parseList(fileModel.options) ??
  parseList(savedModel.options) ??
  parseList(defModel.options) ??
  ['GPT-6.3 Astra', 'GPT-6.2 Astra', 'GPT-6.1 Sol']

if (baseOptions.length !== 3 || new Set(baseOptions).size !== 3) {
  throw new Error('模型下拉列表（model.options / --model-options）需要 3 个不同的模型名称，用英文逗号分隔。')
}
const modelOptions = baseOptions.slice(0, 3)

const explicitTargetModel = pickStr(opts.model, fileModel.target, typeof fileCfg.model === 'string' ? fileCfg.model : null, savedModel.target)
const explicitInitialModel = pickStr(opts['initial-model'], fileModel.initial, savedModel.initial)

if (explicitTargetModel) {
  const existingIdx = modelOptions.indexOf(explicitTargetModel)
  if (existingIdx > 0) {
    modelOptions.splice(existingIdx, 1)
    modelOptions.unshift(explicitTargetModel)
  } else {
    modelOptions[0] = explicitTargetModel
  }
}
if (explicitInitialModel) {
  const existingIdx = modelOptions.indexOf(explicitInitialModel)
  if (existingIdx === 1) {
    modelOptions[1] = modelOptions[2]
    modelOptions[2] = explicitInitialModel
  } else if (existingIdx !== 0) {
    modelOptions[2] = explicitInitialModel
  }
}

const targetModel = modelOptions[0]
const initialModel = modelOptions[2]

// Resolve thinking levels (2..6 items)
const levels =
  parseList(opts.levels) ??
  parseList(fileThinking.levels) ??
  parseList(savedThinking.levels) ??
  parseList(defThinking.levels) ??
  ['轻度', '中等', '高', '超高', 'Ultra', 'Persistent']

if (levels.length < 2 || levels.length > 6) {
  throw new Error('思考档位数量（thinking.levels / --levels）应为 2 到 6 个，当前为 ' + levels.length + ' 个。')
}

const explicitTargetLevelName = pickStr(opts['target-level'], fileThinking.targetLevel, savedThinking.targetLevel)
let targetLevelIndex = levels.length - 1
if (explicitTargetLevelName) {
  const found = levels.indexOf(explicitTargetLevelName)
  if (found === -1) {
    throw new Error('目标档位 "' + explicitTargetLevelName + '" 不在档位列表中: ' + levels.join(', '))
  }
  targetLevelIndex = found
} else {
  const cfgIdx = pick(fileThinking.targetIndex, savedThinking.targetIndex, defThinking.targetIndex)
  if (Number.isInteger(cfgIdx)) targetLevelIndex = Math.max(0, Math.min(levels.length - 1, cfgIdx))
}

const cfgInitIdx = pick(fileThinking.initialIndex, savedThinking.initialIndex, defThinking.initialIndex)
const initialLevelIndex = Number.isInteger(cfgInitIdx)
  ? Math.max(0, Math.min(levels.length - 1, cfgInitIdx))
  : Math.min(4, levels.length - 1)

const boostEnabled = opts['no-boost']
  ? false
  : (pick(fileThinking.boost, savedThinking.boost, defThinking.boost) ?? true)

// Build frame ticks across 120..170 for smooth gear stepping (exact [120,130,140,150,160,170] for 6 levels -> index 5)
const maxStep = Math.max(1, levels.length - 1)
const ticks = []
for (let i = 0; i <= targetLevelIndex; i++) {
  ticks.push(targetLevelIndex === 0 ? 120 : Math.round(120 + (50 * i) / targetLevelIndex))
}
const sliderSeq = [[95, 0], ...ticks.map((frameNo, idx) => [frameNo, idx])]

// Canvas & rendering primitives (preserving exact original visual layout, curves, lighting & pacing)
const S = 1.5
const W = 1280
const H = 720
const TAU = Math.PI * 2
const PI = Math.PI
const randGen = (seed = 45) => () => (((seed = Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
const { ceil, floor, round, sqrt, min, max, sin, cos, exp, abs, pow } = Math
const clamp = (u, l = 0, h = 1) => max(l, min(h, u))
const mix = (aVal, bVal, p) => aVal + (bVal - aVal) * p
const norm = (u, aVal, bVal) => (bVal === aVal ? (u >= bVal ? 1 : 0) : clamp((u - aVal) / (bVal - aVal)))
const sm = (u) => u * u * (3 - 2 * u)
const smooth = (u, aVal, bVal) => sm(norm(u, aVal, bVal))
const easeOut = (u) => 1 - pow(1 - u, 3)
const ease = (u, aVal, bVal) => easeOut(norm(u, aVal, bVal))
const expo = (u, aVal, bVal) => 1 - pow(1 - norm(u, aVal, bVal), 4)
const easeio = (u) => (u < 0.5 ? 4 * u * u * u : 1 - pow(-2 * u + 2, 3) / 2)
const shift = (u, aVal, bVal) => easeio(norm(u, aVal, bVal))
const seq = (val, ar, fn = smooth) => {
  let i = 1
  while (i < ar.length - 1 && val > ar[i][0]) i++
  return mix(ar[i - 1][1], ar[i][1], fn(val, ar[i - 1][0], ar[i][0]))
}

const canvas = createCanvas(round(W * S), round(H * S))
let g = canvas.getContext('2d')
let assets = {}
let f = 0
let t = 0
let n = 0

const begin = () => g.save()
const end = () => g.restore()
const move = (x, y) => g.translate(x, y)
const scale = (x, y = x) => g.scale(x, y)
const tr = (x, y, s = 1, ang = 0) => { g.translate(x, y); if (ang) g.rotate(ang); g.scale(s, s) }
const zoom = (s, x = 640, y = 360) => { move(x, y); scale(s); move(-x, -y) }
const alpha = (v) => { g.globalAlpha *= clamp(v) }
const withAlpha = (v, fn) => { if (v > 0) { begin(); alpha(v); fn(); end() } }
const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h) }
const bg = (c) => box(-1, -1, W + 2, H + 2, c)
function paint(c, s, lw = 1) { if (c) { g.fillStyle = c; g.fill() } if (s) { g.strokeStyle = s; g.lineWidth = lw; g.stroke() } }
function rect(x, y, w, h, r = 0, c = '#fff', stroke = null, lw = 1) { g.beginPath(); g.roundRect(x, y, w, h, r); paint(c, stroke, lw) }
const mask = (x, y, w, h, r = 0) => { g.beginPath(); if (r === 0) g.rect(x, y, w, h); else g.roundRect(x, y, w, h, r); g.clip() }
const dot = (x, y, r, c = null, s = null, lw = 1) => { if (r < 0) return; g.beginPath(); g.arc(x, y, r, 0, TAU); paint(c, s, lw) }
function poly(ar, c = null, s = null, lw = 1, close = true) {
  g.beginPath(); g.moveTo(ar[0], ar[1])
  for (let i = 2; i < ar.length; i += 2) g.lineTo(ar[i], ar[i + 1])
  if (close) g.closePath()
  paint(c, s, lw)
}
function line(x1, y1, x2, y2, s, lw = 1) { g.strokeStyle = s; g.lineWidth = lw; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke() }
function stops(gr, cs) { cs.forEach((v, i) => (Array.isArray(v) ? gr.addColorStop(...v) : gr.addColorStop(i / (cs.length - 1), v))); return gr }
const lin = (x, y, u, v, ...cs) => stops(g.createLinearGradient(x, y, u, v), cs)
const shadow = (col = '#07180c35', r = 12, x = 0, y = 6) => { g.shadowColor = col; g.shadowBlur = r * S; g.shadowOffsetX = x * S; g.shadowOffsetY = y * S }
const unshade = () => { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetX = 0; g.shadowOffsetY = 0 }

const sans = sansFontInfo.family
const cn = cjkFontInfo.family
const dark = '#0e1916'
const purple = '#8046ef'
const cli = '#17171c'
const dim = '#6d6d75'
const soft = '#909097'
const timing = [[0, 0], [510, 510]]
const hasNonAscii = (str) => /[^\x00-\x7F]/.test(str)

function font(size = 26, weight = 400, family = sans, ls = 0) {
  g.font = weight + ' ' + size + 'px "' + family + '"'
  g.letterSpacing = ls + 'px'
  g.textBaseline = 'alphabetic'
}
function txt(str, x, y, size = 26, color = dark, weight = 400, align = 'left', family = sans, ls = 0) {
  font(size, weight, family, ls); g.textAlign = align; g.fillStyle = color; g.fillText(str, x, y)
}
const title = (str, x, y, size = 36, color = dark, align = 'left', ls = -0.045, family = sans) =>
  txt(str, x, y, size, color, 700, align, family, ls * size)
function tw(str, size, weight = 400, family = sans, ls = 0) { font(size, weight, family, ls); return g.measureText(str).width }
const T = (s, x, y, z = 15, c = cli, b = 400, align = 'left') => txt(s, x, y, z, c, b, align, cn)
function arrow(x, y, ang, s, c, lw = 2) {
  begin(); tr(x, y, 1, ang); line(0, 0, s, 0, c, lw); poly([s * 0.59, -s * 0.41, s, 0, s * 0.59, s * 0.41], null, c, lw, false); end()
}
function check(x, y, s, c, lw = 2) { poly([x - s / 2, y - s * 0.05, x - s * 0.09, y + s * 0.31, x + s / 2, y - s * 0.4], null, c, lw, false) }
function glass(x, y, r, c, lw = 3) { dot(x, y, r, null, c, lw); line(x + r * 0.67, y + r * 0.67, x + r * 1.55, y + r * 1.55, c, lw) }
const vectorPath = (s, c, b = null, z = 1.5) => {
  const p = new Path2D(s)
  if (b) { g.fillStyle = b; g.fill(p) }
  if (c) { g.strokeStyle = c; g.lineWidth = z; g.stroke(p) }
}
const pencil = (x, y) => {
  begin(); move(x, y)
  vectorPath('M11 8L11 12Q11 15 8 15H2Q-1 15 -1 12V5Q-1 2 2 2H6M4 10L4.8 7.6L11 1.4L13 3.4L6.8 9.6Z', cli, null, 1.2)
  end()
}
function studioMark(x, y, s, col) {
  begin(); tr(x, y, s / 48)
  vectorPath('M-16-14 C-12-23 -2-25 5-20 C14-22 22-14 20-6 C27 1 23 12 15 14 C10 24 0 26 -7 20 C-16 21 -23 14 -21 6 C-27-2 -24-11 -16-14Z', col, null, 2.6)
  vectorPath('M-11 -6 L-7 0 L-11 6 M1 7 L10 7', col, null, 2.7)
  end()
}
function folder(x, y, c) {
  begin(); move(x, y); vectorPath('M0 0V-7Q0-9 2-9H5L7-7H12Q14-7 14-5V0Q14 2 12 2H2Q0 2 0 0ZM0-4H14', c, null, 1.15); end()
}
function bolt(x, y, s, active) {
  begin(); tr(x, y, s); g.lineJoin = 'round'
  vectorPath('M1.4 -8L-6.5 1Q-7.3 2.2 -5.6 2.2H-.7L-1.6 7.4Q-1.6 8.6 -.4 7.6L6.7-1Q7.5-2.2 5.9-2.2H1L2.4-7.1Q2.9-8.8 1.4-8Z', active ? purple : '#8b8b91', active ? purple : null, 1.5)
  end()
}

// Text layout & validation
const segmenter = new Intl.Segmenter('zh', { granularity: 'grapheme' })
const symbols = (s) => Array.from(segmenter.segment(s), (e) => e.segment)

function layout(str, width, sz, least, lines, weight, tag) {
  const parts = str.replace(/\r\n?/g, '\n').split('\n').map(symbols)
  for (let size = sz; size >= least; size -= 0.5) {
    const rows = []
    for (const part of parts) {
      let row = []
      for (const ch of part) {
        if (row.length && tw(row.join('') + ch, size, weight, cn) > width) {
          const carry = []
          if (row.length > 1 && /^[，。！？、；：”）》,.!?;:]/u.test(ch)) carry.push(row.pop())
          rows.push(row); row = carry
        }
        row.push(ch)
        if (rows.length > lines) break
      }
      rows.push(row)
      if (rows.length > lines) break
    }
    if (rows.length <= lines && rows.every((r) => tw(r.join(''), size, weight, cn) <= width)) {
      return { rows, size, length: rows.flat().length }
    }
  }
  throw new Error(tag + '超出 8.5 秒版文字区，请精简文字或减少强制换行。没有截断文字。')
}

function layoutSingleLine(str, maxWidth, maxSize, minSize, weight, family, lsRatio, tag) {
  if (/[\r\n]/.test(str)) throw new Error(tag + '必须为单行文字，不支持换行。')
  for (let size = maxSize; size >= minSize; size -= 0.5) {
    const w = tw(str, size, weight, family, lsRatio * size)
    if (w <= maxWidth) return { text: str, size, width: w, family }
  }
  throw new Error(tag + '超出可用显示宽度，请精简名称。没有截断文字。')
}

function modelRun(model, size, weight, tracking) {
  const family = hasNonAscii(model) ? cn : sans
  if (model.startsWith('GPT-')) {
    const prefix = 'GPT-'
    const suffix = model.slice(prefix.length)
    const advance = tw(prefix, size, weight, sans, tracking) + size * 0.105
    const width = advance + tw(suffix, size, weight, family, tracking)
    return {
      width,
      draw(x, y, col = cli, center = false) {
        const left = x - (center ? width / 2 : 0)
        txt(prefix, left, y, size, col, weight, 'left', sans, tracking)
        txt(suffix, left + advance, y, size, col, weight, 'left', family, tracking)
      }
    }
  }
  const width = tw(model, size, weight, family, tracking)
  return {
    width,
    draw(x, y, col = cli, center = false) {
      const left = x - (center ? width / 2 : 0)
      txt(model, left, y, size, col, weight, 'left', family, tracking)
    }
  }
}

const profileLayoutBase = layoutSingleLine(workspaceName, 176, 14, 11, 400, cn, 0, '工作区显示名称')
const profileLayout = { ...profileLayoutBase, y: 682 + 5 * (profileLayoutBase.size / 14) }
const appNameFamily = hasNonAscii(appName) ? cn : sans
const appNameLayout = layoutSingleLine(appName, 170, 21, 15, 700, appNameFamily, hasNonAscii(appName) ? 0 : -0.045, '侧栏应用标题')
const headlineLayout = layoutSingleLine(headline, 720, 30, 20, 400, cn, 0, '中央主标题')
const question = layout(q, 566, 21, 15, 3, 400, '问题')
const answer = layout(a, 656, 24, 16, 2, 500, '回答')

// Validate model & level widths against dropdown popup and composer pill bounds
const maxModelDropdownW = max(...modelOptions.map((m) => modelRun(m, 14.5, 700, -0.3).width))
const dropdownW = max(201, ceil(maxModelDropdownW + 56))
if (dropdownW > 320) throw new Error('模型名称过长，超出下拉菜单宽度，请精简模型名称。')
for (const m of modelOptions) {
  for (const lv of levels) {
    const ww = modelRun(m, 14, 700, -0.32).width
    const lw = tw(lv, 14, 700, cn)
    if (1085 - ww - lw - 49 < 540) {
      throw new Error('模型名称 "' + m + '" 与档位 "' + lv + '" 组合过长，超出输入栏胶囊宽度，请精简。')
    }
  }
}
const levelLayouts = levels.map((lv, idx) => {
  const isAccent = idx >= max(0, levels.length - 2)
  const isAscii = !hasNonAscii(lv)
  const family = isAscii ? sans : cn
  const baseSize = isAscii ? 16.3 : 15.5
  const ls = isAscii ? -0.38 : 0
  const fit = layoutSingleLine(lv, 168, baseSize, 11.5, 700, family, 0, '思考档位名称')
  return { text: lv, size: fit.size, family, ls: fit.size === baseSize ? ls : 0, color: isAccent ? purple : '#3c3c46' }
})

function sentLayout(ql) {
  const rows = ql.rows.map((row) => row.join(''))
  const size = min(ql.size, rows.length > 2 ? 16 : 21)
  font(size, 400, cn)
  const metrics = rows.map((row) => g.measureText(row))
  const lineHeight = size * 1.48
  const pad = size * 0.91
  const width = ceil(max(...metrics.map((m) => m.width)) + 2 * pad)
  const height = ceil(size * 2.62 + lineHeight * (rows.length - 1))
  const up = metrics[0].actualBoundingBoxAscent
  const down = metrics[metrics.length - 1].actualBoundingBoxDescent
  const baseline = (height - (rows.length - 1) * lineHeight + up - down) / 2
  return { rows, size, width, height, pad, lineHeight, baseline, radius: min(22, size * 1.04) }
}
const sent = sentLayout(question)

function prepareAvatar(img, fx = 0.5, fy = 0.5, targetSize = 128) {
  const sideLen = min(img.width, img.height)
  const sx = (img.width - sideLen) * clamp(fx)
  const sy = (img.height - sideLen) * clamp(fy)
  let curSize = min(sideLen, 2048)
  let cur = createCanvas(curSize, curSize)
  let ctx = cur.getContext('2d')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, sx, sy, sideLen, sideLen, 0, 0, curSize, curSize)
  while (curSize > targetSize * 2) {
    const nextSize = max(targetSize, round(curSize / 2))
    const next = createCanvas(nextSize, nextSize)
    const nctx = next.getContext('2d')
    nctx.imageSmoothingEnabled = true
    nctx.imageSmoothingQuality = 'high'
    nctx.drawImage(cur, 0, 0, curSize, curSize, 0, 0, nextSize, nextSize)
    cur = next
    curSize = nextSize
  }
  if (curSize > targetSize) {
    const outCan = createCanvas(targetSize, targetSize)
    const octx = outCan.getContext('2d')
    octx.imageSmoothingEnabled = true
    octx.imageSmoothingQuality = 'high'
    octx.drawImage(cur, 0, 0, curSize, curSize, 0, 0, targetSize, targetSize)
    return outCan
  }
  return cur
}

function sidebarProfile() {
  const cx = 30, cy = 682, r = 13
  if (assets.avatar) {
    begin()
    g.beginPath()
    g.arc(cx, cy, r, 0, TAU)
    g.clip()
    g.imageSmoothingEnabled = true
    g.imageSmoothingQuality = 'high'
    g.drawImage(assets.avatar, cx - r, cy - r, r * 2, r * 2)
    end()
    dot(cx, cy, r - 0.3, null, '#17171c18', 0.65)
  } else {
    dot(cx, cy, r, lin(15, 679, 37, 685, '#60aee3', '#8a90e4'))
  }
  T(profileLayout.text, 51, profileLayout.y, profileLayout.size)
}

function side() {
  box(0, 0, 281, 720, lin(0, 0, 170, 720, '#f6f6f9', '#f2f4f9', '#eff0f5'))
  line(280, 0, 280, 720, '#00000009')
  for (let i = 0; i < 3; i++) dot(29 + 24 * i, 32, 7.1, ['#fc605c', '#ffbd44', '#27c840'][i])
  rect(108, 26, 13, 12, 2, null, '#8b8c92', 1.3); line(113, 26, 113, 38, '#8b8c92', 1.1)
  vectorPath('M221 27L216 32L221 37M254 27L259 32L254 37', '#95959d', null, 1.3)
  title(appNameLayout.text, 22, 89, appNameLayout.size, cli, 'left', hasNonAscii(appNameLayout.text) ? 0 : -0.045, appNameLayout.family)
  const chevX = appName === 'Codex' ? 90 : min(200, round(22 + appNameLayout.width + 7))
  vectorPath(`M${chevX} 78L${chevX + 4} 82L${chevX + 8} 78M213 76H225M215 80H223M217 84H221`, dim, null, 1.2)
  glass(255, 79, 5.4, dim, 1.3)
  pencil(25, 121); T('新聊天', 47, 135); studioMark(30, 163, 14, dim); txt('Studio', 47, 168, 15)
  dot(252, 163, 10, '#e7dffd'); title('2', 252, 168, 13, '#694aba', 'center')
  T('项目  ›', 21, 219, 15, dim); T('最近', 21, 268, 15, dim)
  recentItems.slice(0, 10).forEach((s, i) => {
    const isAct = i === activeRecentIndex
    if (isAct) rect(13, 282 + 33 * i, 254, 33, 8, '#e5e7ed')
    T(String(s), 22, 304 + 33 * i, 14, isAct ? cli : '#737780', isAct ? 700 : 400)
  })
  dot(252, 299, 4, '#9d79ec')
  sidebarProfile()
  dot(247, 682, 10, null, dim, 1.4); dot(247, 682, 3, null, dim, 1.4)
}

function gear() {
  const chosen = n >= 95
  const boost = boostEnabled && n >= 205
  let index = chosen ? max(0, ticks.findLastIndex((v) => v <= n)) : initialLevelIndex
  let u = chosen ? seq(n, sliderSeq) : maxStep
  return {
    model: chosen ? targetModel : initialModel,
    level: levels[index],
    levelStyle: levelLayouts[index],
    knob: 871 + clamp(u, 0, maxStep) * (185.5 / maxStep),
    boost,
    chosen,
    index
  }
}

function textrun(x, y, size, start = 246, finish = 328) {
  const rows = question.rows
  size = min(size, question.size, rows.length > 2 ? 16 : 21)
  const k = floor(norm(n, start, finish) * (question.length + 0.01))
  let p = 0
  const step = size * (rows.length > 2 ? 1.31 : 1.56)
  if (rows.length > 2) y -= 8
  for (let j = 0; j < rows.length; j++) {
    const s = rows[j].slice(0, max(0, k - p)).join('')
    T(s, x, y + j * step, size)
    if (n < 347 && k >= p && k < p + rows[j].length + (j === rows.length - 1 ? 1 : 0)) {
      box(x + tw(s, size, 400, cn) + 1.2, y + j * step - size * 0.91, 1.3, size * 1.15, '#337df2')
    }
    p += rows[j].length
  }
}

function composer() {
  const { model, level, boost } = gear()
  const typed = n > 246
  const send = smooth(n, 347, 350)
  const top = 591 - (question.rows.length > 2 ? 26 : 11) * (smooth(n, 236, 248) - send)
  begin()
  shadow('#2a273416', 12, 0, 4); rect(402, top - 42, 753, 99, 16, '#f3f3f5'); unshade()
  vectorPath('M420 ' + (top - 19) + 'v-8h12v8m-13 0h14l1 2h-16z', '#424248', null, 1.1)
  T('此计算机', 441, top - 16, 14); folder(526, top - 17, soft); T('选择项目', 549, top - 16, 14, soft)
  shadow('#322c4418', 18, 0, 5); rect(388, top, 781, 697 - top, 23, '#fff', '#e5e5ea', 0.8); unshade()
  if (!typed || n > 354) T('随心输入', 403, top + 33, 15, '#a7a7ad')
  else withAlpha(1 - send, () => textrun(409, top + 28, 20.5))
  vectorPath('M405 673H417M411 667V679', cli, null, 1.55); T('帮我批准', 434, 678, 14, dim)
  const run = modelRun(model, 14, 700, -0.32)
  const ww = run.width
  const l = tw(level, 14, 700, cn)
  const x0 = 1085 - ww - l - (boost ? 49 : 30)
  rect(x0, 658, 1085 - x0, 30, 15, '#f4f4f6')
  let tx = x0 + 12
  if (boost) { bolt(tx + 5, 673, 0.85, true); tx += 19 }
  run.draw(tx, 678); T(level, tx + ww + 5, 678, 14, purple, 700)
  rect(1104, 665, 6, 10, 3, null, cli, 1.3); vectorPath('M1101 672C1101 680 1113 680 1113 672M1107 678V681', cli, null, 1.3)
  dot(1146, 673, 15.5 - 2 * sin(norm(n, 346, 352) * PI), purple)
  if (typed && n < 352) arrow(1146, 680, -PI / 2, 14, '#fff', 1.45)
  else [3, 7, 4, 2].forEach((v, j) => line(1140 + j * 4, 673 - v, 1140 + j * 4, 673 + v, '#fff', 1.5))
  end()
}

function selector() {
  const { model, levelStyle, knob, boost, index, chosen } = gear()
  const close = shift(n, 225, 239)
  if (close === 1) return
  begin(); alpha(1 - close); zoom(1 - 0.14 * close, 959, 673)
  shadow('#28203820', 13, 0, 5); rect(812, 546, 272, 104, 17, '#fdfdfe', '#dcdce1', 0.7); unshade()
  if (n > 190) withAlpha(ease(n, 191, 202), () => rect(818, 555, 28, 28, 9, boost ? '#efe6ff' : '#efeff4'))
  bolt(832, 569, 1 + (boostEnabled ? sin(PI * norm(n, 204, 216)) * 0.22 : 0), boost)
  if (boost) {
    const u = norm(n, 205, 224)
    withAlpha(1 - u, () => {
      dot(832, 569, 10 + u * 20, null, '#9451ff9a', 1.2)
      for (let j = 0; j < 8; j++) {
        const ang = (TAU * j) / 8
        line(832 + cos(ang) * (14 + u * 14), 569 + sin(ang) * (14 + u * 14), 832 + cos(ang) * (16 + u * 19), 569 + sin(ang) * (16 + u * 19), '#a16afe', 0.8)
      }
    })
  }
  vectorPath('M1057 564L1057 568L1061 568M1057 568 A6 6 0 1 1 1057 571', '#85858a', null, 1.15)
  const tickFrame = ticks[min(index, ticks.length - 1)]
  const pulseF = chosen ? sin(PI * norm(n, tickFrame, tickFrame + 8)) : 0
  begin(); zoom(1 + 0.055 * pulseF, 948, 569)
  txt(levelStyle.text, 948, 574, levelStyle.size, levelStyle.color, 700, 'center', levelStyle.family, levelStyle.ls)
  end()
  const run = modelRun(model, 13.8, 400, -0.17)
  const pillW = max(138, ceil(run.width + 36))
  if (n > 44 && n < 109) rect(948 - pillW / 2, 578, pillW, 21, 6, '#f1f1f4')
  run.draw(944, 593, '#595960', true)
  const ex = 949 + run.width / 2
  poly([ex, 585, ex + 3, 588.5, ex, 592], null, '#797981', 0.85, false)
  rect(825, 611, 244, 26, 13, '#ececf0')
  begin(); mask(825, 611, 244, 26, 13); box(825, 609, knob - 825, 30, lin(825, 0, 1060, 0, '#1434cf', '#5964fd', '#ad76fa', '#c58bff', '#7440e4'))
  const rng = randGen(1503)
  for (let j = 0; j < 67; j++) {
    const x = 825 + ((rng() * 260 + n * 0.128) % 260)
    const y = 612 + rng() * 24
    const s = rng()
    withAlpha((0.48 + 0.34 * sin(n * 0.11 + j)) * (x > knob ? 0.53 : 1), () => dot(x, y, 0.4 + 0.84 * s, '#fff'))
  }
  if (chosen) {
    for (let i = 1; i < maxStep; i++) {
      dot(871 + (185.5 * i) / maxStep, 624, 1.25, i > index ? '#cccad9' : '#ffffffa1')
    }
  }
  if (n >= 170) {
    const X = mix(772, 1133, norm(n, 170, 198))
    box(820, 610, 270, 30, lin(X - 30, 0, X + 30, 0, '#ffffff00', '#ffffff5c', '#ffffff00'))
  }
  end()
  shadow('#2a1a4b2d', 4, 0, 1.6)
  dot(knob, 624, 17.4 - (n > 118 && n < 170 ? 1 : 0), '#fff', '#d3d2d7', 0.6); unshade()
  if (n >= 59 && n < 103) {
    const p = expo(n, 59, 70) * (1 - smooth(n, 95, 103))
    const dropX = round(955.5 - dropdownW / 2)
    begin(); alpha(p); zoom(0.95 + 0.05 * p, 954, 576)
    shadow('#1a15211f', 15, 0, 6); rect(dropX, 434, dropdownW, 146, 15, '#fdfdfe', '#d9d9df', 0.7); unshade()
    T('模型', dropX + 15, 456, 12, '#84848b', 700)
    modelOptions.forEach((m, j) => {
      const yy = 486 + j * 34
      if (n > 68 && j === (n < 75 ? 2 : n < 82 ? 1 : 0)) rect(dropX + 6, yy - 22, dropdownW - 12, 33, 8, '#eeeef2')
      if (j === (chosen ? 0 : 2)) check(dropX + 22, yy - 5, 11, '#15151b', 1.7)
      modelRun(m, 14.5, 700, -0.3).draw(dropX + 38, yy)
    })
    end()
  }
  end()
}

function pointer(x, y) {
  const presses = boostEnabled ? [59, 95, 120, 205, 235, 347] : [59, 95, 120, 235, 347]
  begin(); tr(x, y, 1 - 0.15 * max(...presses.map((p) => sin(PI * norm(n, p - 1, p + 6)))))
  for (const p of presses) {
    const qVal = norm(n, p, p + 13)
    if (qVal > 0 && qVal < 1) withAlpha(1 - qVal, () => dot(0, 0, 4 + 19 * qVal, '#9265ed21', '#8752ff9c', 1))
  }
  if (n >= 120 && n <= 170) {
    const tf = ticks[min(gear().index, ticks.length - 1)]
    const qVal = norm(n, tf, tf + 10)
    withAlpha(1 - qVal, () => dot(0, 0, 15 + qVal * 8, null, '#7842ff8f', 1))
  }
  shadow('#00000023', 2.4, 0.5, 1.6)
  poly([0, 0, 0, 20, 5.2, 15.6, 9.3, 23.5, 13.8, 21.3, 9.5, 13.8, 16.3, 13.5], '#0d0d10', '#ffffff', 1.15)
  end()
}

function response() {
  const post = smooth(n, 348, 368)
  const padding = mix(403, 0, post)
  begin(); move(0, padding)
  const bx = 1159 - sent.width, by = 185 - sent.height
  withAlpha(smooth(n, 349, 354), () => {
    rect(bx, by, sent.width, sent.height, sent.radius, '#f2f2f2')
    sent.rows.forEach((row, i) => T(row, bx + sent.pad, by + sent.baseline + i * sent.lineHeight, sent.size))
  })
  const state = ease(n, 365, 374)
  withAlpha(state, () => {
    studioMark(433, 250, 31, '#777781')
    if (n < 372) { for (let i = 0; i < 3; i++) dot(479 + i * 9, 250 + sin(n * 0.55 + i) * 2, 2.2, '#756b92') }
    let count = round(norm(n, 370, 394) * answer.length)
    const size = answer.rows.length > 1 ? min(answer.size, 21) : answer.size
    answer.rows.forEach((row, i) => {
      T(row.slice(0, max(0, count)).join(''), 466, answer.rows.length > 1 ? 239 + i * 27 : 258, size, cli, 500)
      count -= row.length
    })
  })
  end()
}

function preview() {
  const p = ease(n, 393, 411)
  const v = shift(n, 456, 509)
  if (p === 0) return
  const w = 480 * (0.972 + 0.028 * p), x = 466, y = 284 + 14 * (1 - p), h = (w * 9) / 16
  begin(); alpha(p)
  shadow('#0f12382e', 12, 0, 3)
  rect(x, y, w, h, 13, '#15171b')
  unshade(); mask(x, y, w, h, 13 * (1 - v)); g.drawImage(assets.cut, x, y, w, h)
  withAlpha((1 - smooth(n, 434, 454)) * 0.92, () => {
    dot(x + w / 2, y + h / 2, 23, '#101323a1', '#ffffff50', 0.6)
    poly([x + w / 2 - 5, y + h / 2 - 9, x + w / 2 + 9, y + h / 2, x + w / 2 - 5, y + h / 2 + 9], '#fff')
    if (durationLabel) {
      const badgeW = max(44, ceil(tw(durationLabel, 12, 700, sans) + 18))
      rect(x + w - badgeW - 10, y + h - 27, badgeW, 19, 5, '#161619b8')
      txt(durationLabel, x + w - badgeW / 2 - 10, y + h - 13, 12, '#fff', 700, 'center')
    }
  })
  end()
}

function mouse() {
  const qState = gear()
  const endKnob = 871 + (targetLevelIndex / maxStep) * 185.5
  const pts = [
    [0, 555, 403], [12, 568, 410], [39, 892, 530], [53, 971, 589], [62, 970, 589],
    [74, 977, 550], [88, 982, 481], [96, 982, 481], [107, 927, 550], [116, 871, 623],
    [120, 871, 624], [170, endKnob, 624], [175, targetLevelIndex === maxStep ? 1056 : endKnob, 624], [193, 879, 569],
    [201, 832, 569], [206, 832, 569], [218, 869, 596], [236, 562, 612],
    [246, 562, 613], [321, 561, 613], [341, 1145, 673], [350, 1146, 673], [372, 1175, 691]
  ]
  let aX = seq(n, pts.map((p) => p.slice(0, 2)))
  let bY = seq(n, pts.map((p) => [p[0], p[2]]))
  if (n >= 120 && n <= 170) { aX = qState.knob; bY = 624 }
  if (n >= 246 && n < 342) {
    const k = ease(n, 318, 342)
    aX = mix(562, 1146, k); bY = mix(612, 673, k)
  }
  const fade = (1 - smooth(n, 237, 244) + smooth(n, 319, 329)) * (1 - smooth(n, 349, 361))
  withAlpha(fade, () => pointer(aX, bY))
}

function introduction() {
  n = seq(f, timing, norm)
  let z = seq(n, [[0, 1], [12, 1.02], [49, 2.43], [60, 2.52], [96, 2.57], [121, 2.88], [167, 2.9], [207, 2.89], [219, 2.89], [246, 1.46], [307, 1.53], [332, 1.47], [347, 1.47], [377, 1.33], [431, 1.31], [456, 1.31]])
  let ax = seq(n, [[0, 640], [12, 649], [49, 940], [60, 947], [94, 951], [123, 948], [168, 948], [203, 952], [219, 952], [246, 775], [325, 776], [345, 778], [375, 775], [456, 775]])
  let ay = seq(n, [[0, 360], [12, 362], [49, 548], [60, 552], [93, 552], [119, 590], [165, 594], [205, 594], [219, 594], [246, 464], [314, 479], [345, 467], [378, 315], [406, 315], [456, 315]])
  const m = shift(n, 455, 509)
  const finalX = 706, finalY = 419
  z = mix(z, 1280 / 480, m); ax = mix(ax, finalX, m); ay = mix(ay, finalY, m)
  bg('#fcfcfd'); begin()
  move(640, 360); scale(z); move(-ax, -ay)
  g.lineCap = 'round'; g.lineJoin = 'round'
  if (n < 30) {
    box(-400, -400, 2000, 1500, '#e1e1e5'); mask(5, 7, 1270, 706, 18)
  }
  box(-100, -100, 1700, 1100, '#fdfdfe')
  if (n < 48) { side(); rect(1243, 26, 13, 11, 2, null, dim, 1.3); line(1252, 27, 1252, 36, dim, 1) }
  const send = smooth(n, 347, 353)
  withAlpha(1 - send, () => {
    studioMark(778, 255, 47, '#b3b3b6'); T(headlineLayout.text, 778, 340, headlineLayout.size, '#101014', 400, 'center')
  })
  if (n < 508) { begin(); move(0, 53 * smooth(n, 347, 371)); composer(); end() }
  if (n < 242) selector()
  if (n >= 347) response()
  if (n >= 393) preview()
  if (n < 362) mouse()
  end()
  withAlpha(0.84 * (1 - smooth(n, 349, 387)), () => bg(lin(0, 0, 0, 720, [0, '#392a2c31'], [0.22, '#92848f00'], [0.71, '#92848f00'], [1, '#43323e31'])))
  if (n >= 509) g.drawImage(assets.cut, 0, 0, W, H)
}

function draw(frameIndex) {
  f = frameIndex
  t = frameIndex / 60
  g.resetTransform()
  g.globalAlpha = 1
  g.globalCompositeOperation = 'source-over'
  unshade()
  g.imageSmoothingQuality = 'high'
  scale(S)
  begin()
  introduction()
  end()
}

async function encode(aFrame, bFrame, dest, sfxPath) {
  const ffArgs = [
    '-y', '-v', 'error',
    '-f', 'rawvideo', '-pixel_format', 'rgba', '-video_size', canvas.width + 'x' + canvas.height, '-framerate', '60', '-i', 'pipe:0',
    '-i', sfxPath,
    '-filter:v', 'scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p,setsar=1,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709',
    '-af', 'volume=1.18',
    '-c:a', 'aac', '-b:a', '256k',
    '-vcodec', 'libx264', '-preset', process.env.PRESET || 'fast', '-threads', '6',
    '-x264-params', 'keyint=120:min-keyint=5:scenecut=32:aq-mode=3:aq-strength=0.8',
    '-crf', process.env.CRF || '15',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-movflags', '+faststart',
    dest
  ]
  const pr = child.spawn(ff, ffArgs, { stdio: ['pipe', 'ignore', 'inherit'], windowsHide: true })
  const done = new Promise((res, rej) => pr.on('error', rej).on('close', (c) => (c ? rej(new Error('FFmpeg 编码退出码 ' + c)) : res())))
  pr.stdin.on('error', () => {})
  done.catch(() => {})
  const start = Date.now()
  for (let i = aFrame; i < bFrame; i++) {
    draw(i)
    const data = canvas.data()
    await new Promise((resolve, reject) => pr.stdin.write(data, (err) => (err ? reject(err) : resolve())))
    if ((i - aFrame + 1) % 100 === 0) console.log(i, Math.round((Date.now() - start) / 1000) + 's')
  }
  pr.stdin.end()
  await done
  console.log('Encoded', bFrame - aFrame, 'frames', ((Date.now() - start) / 1000).toFixed(2) + 's')
}

function concatIntroAndVideo(introMp4, mainVideoPath, mainInfo, destMp4) {
  const ffArgs = ['-y', '-v', 'error', '-i', introMp4, '-i', mainVideoPath]
  let filterComplex
  if (mainInfo.hasAudio) {
    filterComplex =
      '[0:v]fps=60,scale=1920:1080,setsar=1,format=yuv420p,setpts=PTS-STARTPTS[v0];' +
      '[1:v]fps=60,scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:black,setsar=1,format=yuv420p,setpts=PTS-STARTPTS[v1];' +
      '[0:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=end_sample=374850,asetpts=PTS-STARTPTS[a0];' +
      '[1:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,asetpts=PTS-STARTPTS[a1];' +
      '[v0][a0][v1][a1]concat=n=2:v=1:a=1[joined][a];[joined]setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709[v]'
  } else {
    const dur = mainInfo.durationSec != null ? mainInfo.durationSec.toFixed(3) : '1'
    ffArgs.push('-f', 'lavfi', '-t', dur, '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100')
    filterComplex =
      '[0:v]fps=60,scale=1920:1080,setsar=1,format=yuv420p,setpts=PTS-STARTPTS[v0];' +
      '[1:v]fps=60,scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:black,setsar=1,format=yuv420p,setpts=PTS-STARTPTS[v1];' +
      '[0:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,atrim=end_sample=374850,asetpts=PTS-STARTPTS[a0];' +
      '[2:a]aformat=sample_fmts=fltp:channel_layouts=stereo,asetpts=PTS-STARTPTS[a1];' +
      '[v0][a0][v1][a1]concat=n=2:v=1:a=1[joined][a];[joined]setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709[v]'
  }
  ffArgs.push(
    '-filter_complex', filterComplex,
    '-map', '[v]', '-map', '[a]', '-map_metadata', '-1', '-map_chapters', '-1', '-r', '60', '-fps_mode', 'cfr',
    '-c:v', 'libx264', '-preset', process.env.PRESET || 'fast', '-crf', process.env.CRF || '15',
    '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:a', 'aac', '-b:a', '256k',
    '-movflags', '+faststart',
    destMp4
  )
  const r = child.spawnSync(ff, ffArgs, { windowsHide: true, encoding: 'utf8' })
  if (r.status !== 0) {
    throw new Error('合并片头与正片失败: ' + (r.stderr || ('退出码 ' + r.status)))
  }
}

async function loadValidatedAvatar(filePath) {
  validateAvatarExt(filePath)
  const img = await loadImage(filePath)
  if (!img || !img.width || !img.height) throw new Error('无法解析头像图片: ' + filePath)
  return img
}

async function importAvatarAsset(sourceInput, customName) {
  const srcPath = resolveExistingFile(sourceInput, [process.cwd(), skillRoot], '待导入头像')
  const ext = validateAvatarExt(srcPath)
  const img = await loadValidatedAvatar(srcPath)
  const avatarsDir = path.join(assetsRoot, 'avatars')
  fs.mkdirSync(avatarsDir, { recursive: true })
  const stem = sanitizeStem(customName || path.basename(srcPath, path.extname(srcPath)))
  const destPath = path.join(avatarsDir, stem + ext)
  if (path.basename(destPath).toLowerCase() === 'preset-spark.png') throw new Error('内置头像名已保留，请更换 --avatar-name。')
  if (path.resolve(srcPath).toLowerCase() !== path.resolve(destPath).toLowerCase()) {
    if (fs.existsSync(destPath)) {
      if (!fs.readFileSync(srcPath).equals(fs.readFileSync(destPath))) throw new Error('同名头像已存在，请更换 --avatar-name。')
    } else fs.copyFileSync(srcPath, destPath, fs.constants.COPYFILE_EXCL)
  }
  return { resolvedPath: destPath, portablePath: 'assets/avatars/' + stem + ext, img }
}

function saveUserPreferences(avatarPortable) {
  const payload = {
    profile: {
      workspaceName,
      avatar: avatarPortable || '',
      avatarFocus
    },
    ui: {
      appName,
      headline
    },
    model: {
      initial: initialModel,
      target: targetModel,
      options: modelOptions
    },
    thinking: {
      levels,
      initialIndex: initialLevelIndex,
      targetIndex: targetLevelIndex,
      boost: boostEnabled
    }
  }
  fs.mkdirSync(path.dirname(prefsPath), { recursive: true })
  fs.writeFileSync(prefsPath, JSON.stringify(payload, null, 2) + '\n', 'utf8')
  return payload
}

async function main() {
  let avatarImg = null
  let importedInfo = null
  if (importAvatarInput) {
    importedInfo = await importAvatarAsset(importAvatarInput, opts['avatar-name'])
    resolvedAvatar = importedInfo.resolvedPath
    avatarImg = importedInfo.img
  } else if (resolvedAvatar) {
    avatarImg = await loadValidatedAvatar(resolvedAvatar)
  }

  const avatarPortable = resolvedAvatar ? toPortablePath(resolvedAvatar) : ''
  let savedPrefsPayload = null
  if (opts['save-prefs'] && !opts.check && !out) {
    savedPrefsPayload = saveUserPreferences(avatarPortable)
  }

  if (importedInfo && !opts.check && !out) {
    console.log(JSON.stringify({
      mode: 'import-avatar',
      avatar: importedInfo.portablePath,
      resolvedPath: importedInfo.resolvedPath,
      dimensions: [avatarImg.width, avatarImg.height],
      prefsSaved: Boolean(savedPrefsPayload),
      prefsPath: savedPrefsPayload ? prefsPath : null
    }))
    return
  }

  if (savedPrefsPayload && !opts.check && !out) {
    console.log(JSON.stringify({ mode: 'save-prefs', prefsPath, saved: savedPrefsPayload }))
    return
  }

  const ffCheck = child.spawnSync(ff, ['-version'], { windowsHide: true, encoding: 'utf8' })
  if (ffCheck.status !== 0) {
    throw new Error('未检测到 FFmpeg。请安装 FFmpeg 并加入 PATH，或设置环境变量 FFMPEG_BINARY 指向 ffmpeg 可执行文件。')
  }

  const sfxPath = asset('sfx.wav')
  for (const input of [sfxPath, sourcePreview]) {
    if (!fs.existsSync(input) || !fs.statSync(input).isFile()) {
      throw new Error('素材文件不可用: ' + input)
    }
  }

  // This fixed track is a canonical PCM WAV with 735 stereo samples per video frame.
  const wav = fs.readFileSync(sfxPath)
  if (wav.length !== 44 + 510 * 735 * 4 || wav.toString('ascii', 0, 4) !== 'RIFF' ||
      wav.toString('ascii', 8, 12) !== 'WAVE' || wav.toString('ascii', 36, 40) !== 'data' ||
      wav.readUInt16LE(20) !== 1 || wav.readUInt16LE(22) !== 2 || wav.readUInt32LE(24) !== 44100 ||
      wav.readUInt16LE(34) !== 16 || !wav.subarray(44).some(sample => sample !== 0)) {
    throw new Error('内置音效无效，请恢复发行包中的 assets/sfx.wav。')
  }
  let appendInfo = null
  if (appendVideoPath) {
    appendInfo = probeMedia(appendVideoPath)
    if (!appendInfo.hasVideo) {
      throw new Error('待衔接文件不含可解码视频轨: ' + appendVideoPath)
    }
    if (explicitDuration === undefined && appendInfo.durationSec != null) {
      durationLabel = formatDuration(appendInfo.durationSec)
    }
  }

  if (opts.check) {
    for (const file of new Set([sourcePreview, appendVideoPath].filter(Boolean))) {
      const first = child.spawnSync(ff, ['-nostdin', '-v', 'error', '-xerror', '-i', file, '-map', '0:v:0', '-frames:v', '1', '-vf', 'scale=2:2', '-pix_fmt', 'rgba', '-f', 'rawvideo', 'pipe:1'], { windowsHide: true })
      if (first.status !== 0 || first.stdout?.length !== 16) throw new Error('无法解码预览图或视频首帧: ' + file)
    }
    if (opts['save-prefs']) savedPrefsPayload = saveUserPreferences(avatarPortable)
    console.log(JSON.stringify({
      mode: 'check',
      framesRendered: 0,
      effects: { hasAudio: true, sampleRate: 44100, channels: 2, samplesPerChannel: 374850 },
      question: question.rows.map((r) => r.join('')),
      answer: answer.rows.map((r) => r.join('')),
      sizes: [question.size, answer.size],
      bubble: [sent.width, sent.height],
      profile: {
        workspaceName: profileLayout.text,
        workspaceNameSize: profileLayout.size,
        isDefaultName: isDefaultWorkspaceName,
        avatarMode: avatarImg ? 'image' : 'default-gradient',
        avatar: avatarPortable || null,
        avatarFocus,
        avatarDimensions: avatarImg ? [avatarImg.width, avatarImg.height] : null,
        imported: Boolean(importedInfo)
      },
      ui: {
        appName: appNameLayout.text,
        headline: headlineLayout.text
      },
      model: {
        initial: initialModel,
        target: targetModel,
        options: modelOptions
      },
      thinking: {
        levels,
        initialIndex: initialLevelIndex,
        targetIndex: targetLevelIndex,
        targetLevel: levels[targetLevelIndex],
        boost: boostEnabled
      },
      preview: {
        source: toPortablePath(sourcePreview),
        durationLabel: durationLabel || null
      },
      appendVideo: appendInfo
        ? {
            path: appendVideoPath,
            hasAudio: appendInfo.hasAudio,
            durationSec: appendInfo.durationSec
          }
        : null,
      preferences: {
        path: prefsPath,
        loaded: Boolean(savedPrefs),
        saved: Boolean(savedPrefsPayload)
      },
      fonts: {
        cjk: cjkFontInfo,
        sans: sansFontInfo
      },
      ffmpeg: ffCheck.stdout.split('\n')[0].trim()
    }))
    return
  }

  if (!out || path.extname(out).toLowerCase() !== '.mp4') {
    throw new Error('请使用 --out 指定 .mp4 输出路径（或使用 --check / --show-prefs / --import-avatar）')
  }
  if (fs.existsSync(out)) {
    const dest = fs.statSync(out)
    for (const input of [sourcePreview, appendVideoPath, resolvedAvatar, configPath, sfxPath].filter(Boolean)) {
      const source = fs.statSync(input)
      if (dest.dev === source.dev && dest.ino === source.ino) throw new Error('不能用输出视频覆盖输入文件。')
    }
  }
  if (!opts.overwrite && fs.existsSync(out)) {
    throw new Error('输出文件已存在，请选择新文件名或添加 --overwrite: ' + out)
  }

  fs.mkdirSync(path.dirname(out), { recursive: true })
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'astra-intro-'))
  try {
    let cut = sourcePreview
    if (needsPreviewExtract) {
      cut = path.join(temp, 'preview-frame.png')
      child.execFileSync(
        ff,
        [
          '-v', 'error', '-nostdin', '-i', sourcePreview,
          '-map', '0:v:0', '-frames:v', '1',
          '-vf', 'scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:black,setsar=1',
          cut
        ],
        { windowsHide: true }
      )
    }
    assets.cut = await loadImage(cut)
    if (avatarImg) assets.avatar = prepareAvatar(avatarImg, avatarFocus[0], avatarFocus[1])

    const introDest = path.join(temp, 'intro.mp4')
    await encode(0, 510, introDest, sfxPath)

    let finalTemp = introDest
    if (appendVideoPath) {
      finalTemp = path.join(temp, 'combined.mp4')
      concatIntroAndVideo(introDest, appendVideoPath, appendInfo, finalTemp)
    }

    if (opts.overwrite) fs.copyFileSync(finalTemp, out)
    else fs.copyFileSync(finalTemp, out, fs.constants.COPYFILE_EXCL)
    if (opts['save-prefs']) saveUserPreferences(avatarPortable)
    console.log(out)
  } finally {
    fs.rmSync(temp, { recursive: true, force: true })
  }
}

main().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
