// Furnishing of the farmhouse: kitchen and living room below, the child's room
// with its wall of books upstairs
import { BoxGeometry, CanvasTexture, PointLight, SRGBColorSpace } from 'three'

import { box, cylinder, paint } from './parts.js'
import { random } from './layout.js'

const FLOOR = 0.4
const UPSTAIRS = FLOOR + 3

// A small painted picture: a horizon, or a family standing together
function picture (seed, people) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const context = canvas.getContext('2d')
  const next = random(seed)
  context.fillStyle = '#c7b08a'
  context.fillRect(0, 0, 128, 128)
  context.fillStyle = '#7d6a48'
  context.fillRect(0, 78, 128, 50)
  context.fillStyle = '#4a3a2a'
  for (let i = 0; i < people; i++) {
    const x = 30 + i * 70 / Math.max(1, people - 1) + next() * 6
    const h = 34 + next() * 26
    context.fillRect(x - 8, 104 - h, 16, h)
    context.beginPath()
    context.arc(x, 96 - h, 8, 0, 7)
    context.fill()
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

export function furnish (house, walls, m) {
  const white = paint(0xe9e5d8, { roughness: 0.35 })
  const steel = paint(0xb9bec2, { metalness: 0.85, roughness: 0.3 })
  const china = paint(0xf4f0e6, { roughness: 0.2 })
  const colors = [0x7b2d26, 0x24456b, 0x8a6a2f, 0x2f5a3c, 0xc9bda0, 0x54305a, 0x9a5b2a].map(c => paint(c))
  const next = random(23)

  const frame = (x, y, z, turn, seed, people, size = 0.5) => {
    const art = box(house, [size, size * 0.8, 0.02], [x, y, z], paint(0xffffff, { map: picture(seed, people) }))
    const border = box(house, [size + 0.09, size * 0.8 + 0.09, 0.015], [x, y - 0.045, z], m.dark)
    art.rotation.y = border.rotation.y = turn
    // The whole picture once, not measured in metres like boards and bricks
    art.geometry = new BoxGeometry(size, size * 0.8, 0.02)
  }

  // Kitchen, to the right of the partition
  box(house, [0.65, 0.86, 3], [5.4, FLOOR, -1.1], m.panelling)
  box(house, [0.72, 0.06, 3.1], [5.37, FLOOR + 0.86, -1.1], m.dark)
  for (let z = -2.3; z < 0.3; z += 0.62) box(house, [0.03, 0.06, 0.22], [5.06, FLOOR + 0.66, z], steel)
  box(house, [0.5, 0.04, 0.7], [5.4, FLOOR + 0.915, -0.4], steel)
  cylinder(house, [0.02, 0.02, 0.3], [5.62, FLOOR + 0.93, -0.4], steel, 8)
  box(house, [0.24, 0.03, 0.03], [5.51, FLOOR + 1.22, -0.4], steel)
  // Stove and kettle
  box(house, [0.7, 0.9, 0.75], [5.37, FLOOR, 0.85], white)
  for (const dz of [-0.17, 0.17]) {
    for (const dx of [-0.16, 0.16]) cylinder(house, [0.09, 0.09, 0.02], [5.37 + dx, FLOOR + 0.9, 0.85 + dz], m.dark)
  }
  cylinder(house, [0.1, 0.13, 0.17], [5.22, FLOOR + 0.92, 1.02], steel)
  // Fridge
  box(house, [0.75, 1.75, 0.75], [5.33, FLOOR, -3.1], white)
  box(house, [0.04, 0.5, 0.04], [4.93, FLOOR + 1, -2.85], steel)
  // Shelves with plates and jars
  for (const y of [1.55, 2]) {
    box(house, [0.28, 0.04, 2], [5.6, FLOOR + y, -1.4], m.planks)
    for (let z = -2.3; z < -0.5; z += 0.3) {
      if (next() > 0.5) cylinder(house, [0.12, 0.08, 0.04], [5.6, FLOOR + y + 0.04, z], china, 18)
      else cylinder(house, [0.07, 0.07, 0.2], [5.6, FLOOR + y + 0.04, z], colors[Math.floor(next() * 7)], 14)
    }
  }
  walls.push([5.05, 5.75, -3.5, 1.25, 0, 3])

  // Living room: fireplace, rug, pictures
  box(house, [2, 1.3, 0.55], [-3.5, FLOOR, 2.82], m.brick)
  box(house, [2.3, 0.12, 0.7], [-3.5, FLOOR + 1.3, 2.8], m.dark)
  box(house, [1.1, 0.75, 0.06], [-3.5, FLOOR + 0.05, 2.53], paint(0x120804))
  for (let i = 0; i < 7; i++) {
    cylinder(house, [0.005, 0.06, 0.18 + next() * 0.22], [-3.9 + i * 0.13, FLOOR + 0.16, 2.48],
      paint(0x220800, { emissive: 0xff6a14, emissiveIntensity: 2.6 }), 6)
  }
  for (const y of [0.08, 0.15]) cylinder(house, [0.05, 0.05, 0.8], [-3.5, FLOOR + y - 0.4, 2.47], m.dark, 8).rotation.z = Math.PI / 2
  box(house, [3.2, 0.015, 2.2], [-3, FLOOR + 0.02, 0.9], paint(0x6e2a26, { roughness: 1 }))
  box(house, [2.8, 0.018, 1.8], [-3, FLOOR + 0.02, 0.9], paint(0x9a7a52, { roughness: 1 }))
  frame(-3.9, FLOOR + 1.43, 2.75, Math.PI, 3, 3, 0.34)
  frame(-3.1, FLOOR + 1.43, 2.75, Math.PI, 4, 2, 0.28)
  frame(-5.72, FLOOR + 1.7, 0, Math.PI / 2, 8, 0, 0.8)
  walls.push([-4.65, -2.35, 2.5, 3.15, 0, 3])
  // Grandfather clock
  box(house, [0.45, 2, 0.3], [1.72, FLOOR, -2.4], m.dark)
  cylinder(house, [0.15, 0.15, 0.03], [1.48, FLOOR + 1.45, -2.4], china, 24).rotation.z = Math.PI / 2
  walls.push([1.5, 2, -2.6, -2.2, 0, 3])

  murphsRoom(house, walls, m, { colors, next, steel })

  // The other bedroom upstairs
  box(house, [1.7, 0.45, 2.1], [-4.6, UPSTAIRS, -2.9], m.dark)
  box(house, [1.6, 0.2, 2], [-4.6, UPSTAIRS + 0.45, -2.9], paint(0x8c9a86, { roughness: 1 }))
  for (const x of [-5, -4.2]) box(house, [0.6, 0.13, 0.4], [x, UPSTAIRS + 0.65, -3.65], china)
  box(house, [1.3, 2, 0.55], [-1, UPSTAIRS, -3.9], m.planks)
  box(house, [0.02, 1.8, 0.03], [-1, UPSTAIRS + 0.1, -3.61], m.dark)
  frame(-5.72, UPSTAIRS + 1.5, 0, Math.PI / 2, 12, 4, 0.6)
  walls.push([-5.5, -3.7, -4, -1.8, UPSTAIRS - 0.2, 7], [-1.7, -0.3, -4.2, -3.6, UPSTAIRS - 0.2, 7])

  // Wall between the upstairs rooms, with a doorway and the way up from the stairs
  for (const [z0, z1] of [[-4.25, -0.3], [1.1, 3]]) {
    box(house, [0.15, 2.4, z1 - z0], [2, UPSTAIRS, (z0 + z1) / 2], m.panelling)
    walls.push([1.92, 2.08, z0, z1, UPSTAIRS - 0.2, 7])
  }
  walls.push([-0.8, 0.8, -4.5, -4.25, UPSTAIRS - 0.2, 7])

  for (const [x, y, z, power] of [[-2.5, FLOOR, 0.5, 6], [4, FLOOR, -0.5, 4], [-2.5, UPSTAIRS, -0.5, 3], [4, UPSTAIRS, 0, 3]]) {
    const light = new PointLight(0xffb066, power, 8, 1.6)
    light.position.set(x, y + 2.1, z)
    house.add(light)
  }
}

// Books with gaps between them, fallen ones, and lines in the dust on the floor
function murphsRoom (house, walls, m, { colors, next, steel }) {
  box(house, [3.5, 2.3, 0.06], [4, UPSTAIRS, 4.2], m.dark)
  for (const x of [2.25, 3.4, 4.6, 5.72]) box(house, [0.06, 2.3, 0.36], [x, UPSTAIRS, 4.06], m.planks)
  for (let row = 0; row < 6; row++) {
    const y = UPSTAIRS + 0.06 + row * 0.38
    box(house, [3.5, 0.04, 0.34], [4, y, 4.06], m.planks)
    for (let x = 2.3; x < 5.66;) {
      const width = 0.03 + next() * 0.055
      const height = 0.2 + next() * 0.12
      // The gaps are the message
      if (next() > 0.12) {
        const lean = next() > 0.93 ? 0.22 : 0
        const spine = box(house, [width * 0.9, height, 0.22 + next() * 0.04], [x + width / 2, y + 0.04, 4.04], colors[Math.floor(next() * 7)])
        spine.rotation.z = lean
        box(house, [width * 0.7, 0.02, 0.005], [x + width / 2, y + 0.04 + height * 0.75, 3.91], m.trim)
      }
      x += width
    }
  }
  walls.push([2.2, 5.75, 3.85, 4.25, UPSTAIRS - 0.2, 7])

  // Books that have been pushed off the shelf
  for (let i = 0; i < 7; i++) {
    const book = box(house, [0.2, 0.05, 0.27], [3 + next() * 2, UPSTAIRS + 0.005 + (i % 2) * 0.05, 3.3 + next() * 0.4], colors[i])
    book.rotation.y = next() * 3
  }
  // Binary lines drawn by gravity in the dust: wide and narrow bars
  const dust = paint(0xd9c49a, { roughness: 1, transparent: true, opacity: 0.55 })
  const code = '1011001110100101101'
  for (let i = 0, x = 2.6; i < code.length; i++) {
    const width = code[i] === '1' ? 0.09 : 0.03
    box(house, [width, 0.004, 1.5], [x + width / 2, UPSTAIRS + 0.001, 2], dust).castShadow = false
    x += width + 0.06
  }

  // Desk by the window, with the watch, the model lander and drawings
  box(house, [0.7, 0.06, 1.4], [5.3, UPSTAIRS + 0.75, -0.1], m.planks)
  for (const z of [-0.75, 0.55]) box(house, [0.6, 0.75, 0.08], [5.3, UPSTAIRS, z], m.dark)
  cylinder(house, [0.07, 0.07, 0.025], [5.15, UPSTAIRS + 0.81, -0.1], steel, 20)
  cylinder(house, [0.052, 0.052, 0.03], [5.15, UPSTAIRS + 0.81, -0.1], paint(0x15110c, { roughness: 0.1 }), 20)
  box(house, [0.02, 0.012, 0.3], [5.15, UPSTAIRS + 0.81, -0.1], m.dark)
  cylinder(house, [0.05, 0.13, 0.22], [5.35, UPSTAIRS + 0.9, 0.3], steel)
  for (const [dx, dz] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]]) {
    cylinder(house, [0.008, 0.008, 0.13], [5.35 + dx, UPSTAIRS + 0.81, 0.3 + dz], steel, 6)
  }
  for (const [z, turn] of [[-0.5, 0.2], [0.55, -0.35]]) {
    box(house, [0.22, 0.004, 0.3], [5.15, UPSTAIRS + 0.812, z], paint(0xf1ead8)).rotation.y = turn
  }
  walls.push([4.95, 5.75, -0.8, 0.6, UPSTAIRS - 0.2, 7])

  // Mattress and pillow on the iron bed (a scanned model)
  box(house, [0.82, 0.14, 1.8], [5.15, UPSTAIRS + 0.42, -2.8], paint(0xb9c4cf, { roughness: 1 }))
  box(house, [0.6, 0.1, 0.4], [5.15, UPSTAIRS + 0.56, -3.4], paint(0xf1ede2, { roughness: 1 }))
}
