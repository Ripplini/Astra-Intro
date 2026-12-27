'use strict'
// Generates 100% original open-source visual assets for the astra-intro skill:
// 1. assets/default-preview.png (1920x1080 coastal illustration — zero third-party footage/logos)
// 2. assets/avatars/preset-spark.png (512x512 built-in optional avatar preset)
const fs = require('node:fs')
const path = require('node:path')
const { createRequire } = require('node:module')

function getCanvas() {
  try {
    return require('@napi-rs/canvas')
  } catch (e) {
    return createRequire(path.resolve(path.dirname(process.execPath), '..', 'package.json'))('@napi-rs/canvas')
  }
}

const { createCanvas } = getCanvas()

function generateDefaultPreview(destPath) {
  const scene = require('./coast.cjs').newScene()
  fs.mkdirSync(path.dirname(destPath), { recursive: true })
  fs.writeFileSync(destPath, scene(0).toBuffer('image/png'))
  return { destPath, width: 1920, height: 1080 }
}

function generatePresetAvatar(destPath) {
  const S = 512
  const canvas = createCanvas(S, S)
  const g = canvas.getContext('2d')

  // Luminous sky-to-violet gradient sphere backdrop
  const bg = g.createLinearGradient(0, 0, S, S)
  bg.addColorStop(0, '#4f9be8')
  bg.addColorStop(0.52, '#7b6cf0')
  bg.addColorStop(1, '#9d62f5')
  g.fillStyle = bg
  g.fillRect(0, 0, S, S)

  // Soft upper specular highlight
  const hi = g.createRadialGradient(S * 0.34, S * 0.28, 10, S * 0.34, S * 0.28, S * 0.62)
  hi.addColorStop(0, 'rgba(255, 255, 255, 0.42)')
  hi.addColorStop(0.5, 'rgba(255, 255, 255, 0.08)')
  hi.addColorStop(1, 'rgba(255, 255, 255, 0)')
  g.fillStyle = hi
  g.fillRect(0, 0, S, S)

  // Crisp 4-point spark icon centered
  g.save()
  g.translate(S / 2, S / 2)
  g.shadowColor = 'rgba(38, 22, 92, 0.28)'
  g.shadowBlur = 24
  g.fillStyle = '#ffffff'
  g.beginPath()
  g.moveTo(0, -132)
  g.quadraticCurveTo(18, -18, 132, 0)
  g.quadraticCurveTo(18, 18, 0, 132)
  g.quadraticCurveTo(-18, 18, -132, 0)
  g.quadraticCurveTo(-18, -18, 0, -132)
  g.closePath()
  g.fill()

  // Small companion star
  g.shadowBlur = 0
  g.beginPath()
  g.arc(92, -88, 18, 0, Math.PI * 2)
  g.fillStyle = 'rgba(255, 255, 255, 0.88)'
  g.fill()
  g.restore()

  fs.mkdirSync(path.dirname(destPath), { recursive: true })
  fs.writeFileSync(destPath, canvas.toBuffer('image/png'))
  return { destPath, width: S, height: S }
}

if (require.main === module) {
  const assetsDir = path.resolve(__dirname, '../assets')
  const preview = generateDefaultPreview(path.join(assetsDir, 'default-preview.png'))
  const avatar = generatePresetAvatar(path.join(assetsDir, 'avatars', 'preset-spark.png'))
  console.log(JSON.stringify({ mode: 'generate-assets', preview, avatar }))
}

module.exports = { generateDefaultPreview, generatePresetAvatar }
