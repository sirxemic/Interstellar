import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'

import {
  BASEBALL, CANALS, CANAL_WIDTH, CIRCUMFERENCE, CORN_FIELDS, HANGAR, HOSPITAL, LENGTH, ROADS, random
} from './layout.js'

function canvasTexture (width, height, draw, repeat) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'), width, height)

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  if (repeat) {
    texture.wrapS = texture.wrapT = RepeatWrapping
    texture.repeat.set(...repeat)
  }
  return texture
}

// Small strokes of varying shade give surfaces their grain
function speckle (context, width, height, colors, count, size, seed) {
  const next = random(seed)
  for (let i = 0; i < count; i++) {
    context.fillStyle = colors[Math.floor(next() * colors.length)]
    context.fillRect(next() * width, next() * height, size * (0.3 + next()), size * (0.3 + next() * 2))
  }
}

export const groundTexture = () => canvasTexture(3072, 4096, (context, width, height) => {
  const sx = width / CIRCUMFERENCE
  const sz = height / LENGTH
  const rect = ([x, z, w, d], color) => {
    context.fillStyle = color
    context.fillRect((x + CIRCUMFERENCE / 2) * sx, (z + LENGTH / 2) * sz, w * sx, d * sz)
  }

  context.fillStyle = '#6a7e36'
  context.fillRect(0, 0, width, height)
  // Patchwork of meadows and crops over the far side
  const next = random(5)
  for (let i = 0; i < 3200; i++) {
    const colors = ['#728a38', '#57702c', '#9a8842', '#ac9a4e', '#5e8038', '#8a7444']
    rect([(next() - 0.5) * CIRCUMFERENCE, (next() - 0.5) * LENGTH, 15 + next() * 35, 15 + next() * 40], colors[i % colors.length])
  }
  rect([-22, -12, 60, 45], '#738538')
  CORN_FIELDS.forEach(field => rect(field, '#6e5332'))
  CANALS.forEach(x => rect([x - CANAL_WIDTH / 2 - 4, -LENGTH / 2, CANAL_WIDTH + 8, LENGTH], '#8d8468'))
  rect(BASEBALL, '#64903a')
  rect(HOSPITAL, '#9a958a')
  rect(HANGAR, '#77746e')
  ROADS.forEach(road => rect(road, '#a88a60'))
  speckle(context, width, height, ['#00000030', '#ffffff14', '#2a200a40', '#9aa04a28'], 260000, 3, 11)
})

export function leafTexture () {
  const texture = canvasTexture(256, 256, (context) => {
    const next = random(19)
    for (let i = 0; i < 110; i++) {
      const angle = next() * 6.28
      const out = Math.sqrt(next()) * 108
      context.save()
      context.translate(128 + Math.cos(angle) * out, 128 + Math.sin(angle) * out)
      context.rotate(next() * 6.28)
      context.fillStyle = `hsl(${78 + next() * 34}, ${42 + next() * 25}%, ${20 + next() * 24}%)`
      context.beginPath()
      context.ellipse(0, 0, 8 + next() * 8, 4 + next() * 3, 0, 0, 6.29)
      context.fill()
      context.fillStyle = '#ffffff30'
      context.fillRect(-9, -0.6, 18, 1.2)
      context.restore()
    }
  })
  return texture
}
