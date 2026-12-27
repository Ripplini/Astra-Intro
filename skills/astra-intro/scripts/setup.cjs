#!/usr/bin/env node
'use strict'
// Same post-copy check for the repository installer and direct skill installs.
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { spawnSync } = require('node:child_process')
const root = path.resolve(__dirname, '..')
const windows = process.platform === 'win32'
const repair = process.argv.includes('--repair')
if (process.argv.slice(2).some(x => x !== '--repair')) {
  console.error('Usage: node scripts/setup.cjs [--repair]')
  process.exit(1)
}
function run(exe, args, timeout = 30000) {
  return spawnSync(exe, args, { cwd: root, encoding: 'utf8', windowsHide: true, timeout,
    env: { ...process.env, NoDefaultCurrentDirectoryInExePath: '1' } })
}
function installCanvas() {
  const args = ['install', '--ignore-scripts', '--no-fund', '--no-audit', '--no-save']
  // Only fixed arguments are passed to the Windows batch launcher.
  const result = windows
    ? run('cmd.exe', ['/d', '/c', 'npm.cmd', ...args], 150000)
    : run('npm', args, 150000)
  return result.status === 0
}
function installFFmpeg() {
  const bin = path.join(os.homedir(), '.cache', 'astra-intro', 'bin')
  const target = path.join(bin, windows ? 'ffmpeg.exe' : 'ffmpeg')
  if (process.env.FFMPEG_BINARY || fs.existsSync(target)) return false
  // Codex can bundle Python alongside Node. Otherwise try the system Python.
  const bundled = path.resolve(path.dirname(process.execPath), '..', '..', 'python',
    windows ? 'python.exe' : 'bin/python3')
  const python = [bundled, 'python3', 'python'].find(exe =>
    run(exe, ['-I', '-m', 'pip', '--version'], 8000).status === 0)
  if (!python) return false
  fs.mkdirSync(bin, { recursive: true })
  const stage = fs.mkdtempSync(path.join(bin, '.download-'))
  try {
    // Binary wheels only. Never run a source build or install into system Python.
    const result = run(python, ['-I', '-m', 'pip', '--disable-pip-version-check',
      'install', '--no-input', '--no-deps', '--no-compile', '--only-binary=:all:',
      '--target', stage, 'imageio-ffmpeg==0.6.0'], 150000)
    if (result.status !== 0) return false
    const dir = path.join(stage, 'imageio_ffmpeg', 'binaries')
    const binary = fs.readdirSync(dir).find(name => /^ffmpeg-/.test(name))
    if (!binary) return false
    const src = path.join(dir, binary)
    if (!windows) fs.chmodSync(src, 0o755)
    const enc = run(src, ['-hide_banner', '-encoders'])
    if (enc.status !== 0 || !/\blibx264\b/.test(enc.stdout) || !/\baac\b/.test(enc.stdout)) return false
    fs.copyFileSync(src, target, fs.constants.COPYFILE_EXCL)
    return true
  } finally {
    fs.rmSync(stage, { recursive: true, force: true })
  }
}

const attempted = new Set()
function check() {
  if (Number(process.versions.node.split('.')[0]) < 20) return 'Node.js 20+ required. / 请使用 Node.js 20 或更高版本。'
  while (true) {
    const probe = run(process.execPath, ['scripts/intro.cjs', '--no-prefs', '--check'])
    if (probe.status === 0) return ''
    const msg = probe.stderr || ''
    let fix, hint
    if (msg.includes('未找到依赖 @napi-rs/canvas')) {
      fix = installCanvas
      hint = 'Run npm install --ignore-scripts in the installed skill. / 请在已安装的技能目录补装 Canvas。'
    } else if (msg.includes('未检测到 FFmpeg')) {
      fix = installFFmpeg
      hint = 'Check FFmpeg on PATH or FFMPEG_BINARY. / 请检查 FFmpeg 路径或提供可用的 Python 和 pip。'
    } else if (msg.includes('字体')) {
      return 'Provide a Chinese font. / 请提供可用的中文字体。'
    } else {
      return 'Check local errors with node scripts/intro.cjs --no-prefs --check / 请在技能目录运行预检查看报错。'
    }
    if (!repair || attempted.has(fix)) return hint
    attempted.add(fix)
    console.log('Trying local dependency setup / 正在补装依赖 · ' + (fix === installCanvas ? 'Canvas' : 'FFmpeg'))
    try {
      if (!fix()) return hint
    } catch {
      return hint
    }
  }
}

const issue = check()
if (issue) {
  console.error('NOT_READY · ' + issue)
  console.error('Retry in the installed skill / 在已安装的技能目录重试: node scripts/setup.cjs --repair')
  process.exitCode = 2
} else {
  console.log('PREFLIGHT_OK · 环境预检通过。Ready to render.')
}
console.log('想先看默认示例，还是自己写一问一答？要换昵称或头像吗？结尾用默认图、你的截图，还是接上整段正片？发视频即可自动取首帧，也能另配截图。')
console.log('Try the sample or send your question and answer? Change the name or avatar? End on the built-in image, your screenshot, or the full video? The video supplies its first frame unless you send a separate still.')
