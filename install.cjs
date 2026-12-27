#!/usr/bin/env node
'use strict'
// Cross-platform zero-dependency installer & uninstaller for the astra-intro Agent Skill.
// Works identically on Windows (without PowerShell ExecutionPolicy friction), macOS, and Linux.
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
  --force                                     Replace existing installation
  --uninstall                                 Remove installed skill
  --purge-prefs                               Also remove the saved preferences file
  -h, --help                                  Show this help
`

const args = process.argv.slice(2)
let target = 'codex'
let dest = ''
let force = false
let uninstall = false
let purgePrefs = false

while (args.length) {
  const k = args.shift()
  if (k === '-h' || k === '--help') { console.log(HELP); process.exit(0) }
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
  if (!fs.existsSync(marker) || !/^name: astra-intro\s*$/m.test(fs.readFileSync(marker, 'utf8'))) {
    fail('Destination is not a recognized astra-intro installation. No files were removed.')
  }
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
const stage = fs.mkdtempSync(path.join(path.dirname(skillDest), '.astra-install-'))
try {
  for (const rel of files) {
    const src = path.join(SOURCE_SKILL, rel)
    const dst = path.join(stage, rel)
    if (!inside(real(SOURCE_SKILL), real(src))) throw new Error('Asset outside the skill: ' + rel)
    fs.mkdirSync(path.dirname(dst), { recursive: true })
    fs.copyFileSync(src, dst)
  }
  if (exists) fs.rmSync(skillDest, { recursive: true })
  fs.renameSync(stage, skillDest)
} finally {
  if (fs.existsSync(stage)) fs.rmSync(stage, { recursive: true, force: true })
}
console.log('Installed astra-intro. Open a new chat and ask for a Q&A intro.')
