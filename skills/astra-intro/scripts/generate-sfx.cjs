'use strict'
// Development helper only. Keep NumPy's exact sample sequence and FFT lengths.
const { spawnSync } = require('node:child_process')
const path = require('node:path')
const fs = require('node:fs')
const crypto = require('node:crypto')
function synthesize(destPath) {
  const proc = spawnSync(process.env.PYTHON || 'python', [path.join(__dirname, 'synthesize.py'), destPath], { windowsHide: true, stdio: 'inherit' })
  if (proc.error || proc.status !== 0) throw new Error('Rebuilding the sound asset requires Python and NumPy. Set PYTHON to the interpreter path.')
  const wav = fs.readFileSync(destPath)
  const sha256 = crypto.createHash('sha256').update(wav).digest('hex')
  if (sha256 !== 'a74368a1aac1a9f47ecbe510f3c6cfe6f7ce316fd78432dc4f60d6c30235eae6') throw new Error('Unexpected waveform. Check the Python and NumPy versions.')
  return { destPath, durationSec: 8.5, bytes: wav.length, sha256 }
}
if (require.main === module) console.log(JSON.stringify(synthesize(process.argv[2] || path.resolve(__dirname, '../assets/sfx.wav'))))
module.exports = { synthesize }
