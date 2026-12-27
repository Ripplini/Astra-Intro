#!/usr/bin/env node
'use strict'
// Node.js installer shared by the PowerShell and Bash entry points.
// Copy only bundled files. Report runtime readiness separately and never auto-download dependencies.
const { spawnSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const SKILL_NAME = 'astra-intro'
const REPO_ROOT = __dirname
const SOURCE_SKILL = path.join(REPO_ROOT, 'skills', SKILL_NAME)

const HELP = `Usage: node install.cjs [options]

Options:
  --target <codex|claude|agents|antigravity>  Target agent skills root (default: codex)
  --dest <dir>                                Custom skills parent directory
  --force                                     Replace a recognized installation without extra files
  --uninstall                                 Remove installed skill
  --purge-prefs                               Also remove the saved preferences file
  --require-ready                             Exit 2 if copied but preflight fails
  -h, --help                                  Show this help
`

const args = process.argv.slice(2)
let target = 'codex'
let dest = ''
let force = false
let uninstall = false
let purgePrefs = false
let requireReady = false

while (args.length) {
  const k = args.shift()
  if (k === '-h' || k === '--help') { console.log(HELP); process.exit(0) }
  if (k === '--require-ready') { requireReady = true; continue }
  if (k === '--force') { force = true; continue }
  if (k === '--uninstall') { uninstall = true; continue }
  if (k === '--purge-prefs') { purgePrefs = true; continue }
  if (k === '--target' && args.length) { target = args.shift(); continue }
  if (k === '--dest' && args.length) { dest = args.shift(); continue }
  console.error('Unknown or incomplete option:', k)
  process.exit(1)
}

if (!dest) {
  const home = os.homedir()
  if (target === 'codex') {
    const codexHome = process.env.CODEX_HOME || path.join(home, '.codex')
    dest = path.join(codexHome, 'skills')
  } else if (target === 'claude') {
    dest = path.join(home, '.claude', 'skills')
  } else if (target === 'agents') {
    dest = path.join(process.cwd(), '.agents', 'skills')
  } else if (target === 'antigravity') {
    dest = path.join(home, '.gemini', 'antigravity', 'skills')
  } else {
    console.error('Invalid --target (expected codex|claude|agents|antigravity):', target)
    process.exit(1)
  }
}

const skillDest = path.resolve(dest, SKILL_NAME)

function fail(msg) {
  console.error(msg)
  process.exit(1)
}

// Ship only the runtime, documented sources and built-in art. Do not copy imported
// avatars, workspace settings, development dependencies or generated videos.
const files = [
  'SKILL.md', 'agents/openai.yaml', 'LICENSE.txt', 'package.json',
  'config/default.json', 'assets/default-preview.png', 'assets/sfx.wav',
  'assets/avatars/README.md', 'assets/avatars/preset-spark.png', 'assets/avatars/.gitkeep',
  'scripts/intro.cjs', 'scripts/generate-assets.cjs', 'scripts/coast.cjs',
  'scripts/generate-sfx.cjs', 'scripts/synthesize.py',
  'references/config-schema.md', 'references/troubleshooting.md'
]

// Uninstall and replacement would remove imported avatars, local outputs or custom files.
// Ignore only the dependency directory and the generated npm lockfile.
function checkLocalFiles(dir, prefix = '') {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix + entry.name
    if (entry.isDirectory() && rel === 'node_modules') continue
    if (entry.isFile() && (files.includes(rel) || rel === 'package-lock.json')) continue
    if (entry.isDirectory() && files.some(file => file.startsWith(rel + '/'))) {
      checkLocalFiles(path.join(dir, entry.name), rel + '/')
      continue
    }
    fail('Local files found. Move imported avatars and other personal files outside the skill before retrying. ' +
      'Nothing was removed. / 检测到额外文件，请先移出自定义头像等资料。未删除任何文件。')
  }
}

if (requireReady && uninstall) fail('--require-ready cannot be used with --uninstall')
if (!uninstall && Number(process.versions.node.split('.')[0]) < 20) fail('Astra-Intro requires Node.js 20+.')
if (purgePrefs && !uninstall) fail('--purge-prefs requires --uninstall')
const exists = fs.existsSync(skillDest)
const real = p => fs.realpathSync.native(p)
const inside = (a, b) => {
  const rel = path.relative(a, b)
  return rel === '' || (!path.isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + path.sep))
}
if (exists && (fs.lstatSync(skillDest).isSymbolicLink() ||
    inside(real(skillDest), real(SOURCE_SKILL)) || inside(real(SOURCE_SKILL), real(skillDest)))) {
  fail('Choose a separate installation directory outside the source skill.')
}
if (exists && (force || uninstall)) {
  const marker = path.join(skillDest, 'SKILL.md')
  if (!fs.existsSync(marker) || !fs.lstatSync(marker).isFile() || !/^name: astra-intro\s*$/m.test(fs.readFileSync(marker, 'utf8'))) {
    fail('Destination is not a recognized astra-intro installation. No files were removed.')
  }
  checkLocalFiles(skillDest)
}
if (uninstall) {
  if (exists) fs.rmSync(skillDest, { recursive: true })
  console.log(exists ? 'Removed skill:' : 'Skill not installed at:', skillDest)
  if (purgePrefs) {
    const prefs = path.resolve(process.env.ASTRA_INTRO_PREFS || path.join(os.homedir(), '.astra-intro', 'preferences.json'))
    fs.rmSync(prefs, { force: true })
    console.log('Removed saved preferences file:', prefs)
  }
  process.exit(0)
}
if (exists && !force) fail('Destination already exists. Back it up or choose another --dest: ' + skillDest)
fs.mkdirSync(path.dirname(skillDest), { recursive: true })
if (inside(real(SOURCE_SKILL), real(path.dirname(skillDest)))) fail('Install outside the source skill.')

const stage = fs.mkdtempSync(path.join(path.dirname(skillDest), '.astra-install-'))
try {
  for (const rel of files) {
    const src = path.join(SOURCE_SKILL, rel)
    const dst = path.join(stage, rel)
    if (!inside(real(SOURCE_SKILL), real(src))) throw new Error('Asset outside the skill: ' + rel)
    fs.mkdirSync(path.dirname(dst), { recursive: true })
    fs.copyFileSync(src, dst)
  }
  // Retain the previous installation until the staged copy is in place.
  const previous = stage + '-previous'
  if (exists) fs.renameSync(skillDest, previous)
  try {
    fs.renameSync(stage, skillDest)
  } catch (err) {
    if (exists) fs.renameSync(previous, skillDest)
    throw err
  }
  if (exists) fs.rmSync(previous, { recursive: true })
} finally {
  if (fs.existsSync(stage)) fs.rmSync(stage, { recursive: true, force: true })
}
console.log('Astra-Intro files installed. / 技能文件已安装。')
const probe = spawnSync(process.execPath, ['scripts/intro.cjs', '--no-prefs', '--check'], {
  cwd: skillDest, encoding: 'utf8', windowsHide: true, timeout: 30000
})
if (probe.status !== 0) {
  const err = probe.stderr || ''
  const hint = err.includes('@napi-rs/canvas')
    ? 'Run npm install in the installed skill directory. / 在安装后的技能目录运行 npm install。'
    : err.includes('FFmpeg')
      ? 'Check FFmpeg on PATH or set FFMPEG_BINARY. / 请检查 FFmpeg 路径。'
      : err.includes('字体')
        ? 'Provide a Chinese font. / 请检查中文字体。'
        : 'Check the local error with the command below. / 请用下面的命令查看本机报错。'
  console.error('NOT_READY · 运行环境预检未通过。' + hint)
  console.error('In the installed skill directory / 在安装后的技能目录重试: node scripts/intro.cjs --no-prefs --check')
  if (requireReady) process.exitCode = 2
} else {
  console.log('PREFLIGHT_OK · 预检通过。Ask for a sample MP4 to verify rendering. / 请让 AI 生成示例视频验证出片。')
}
