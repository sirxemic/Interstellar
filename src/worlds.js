import { Vector3 } from 'three'

import common from './shaders/worlds/common.glsl?raw'
import noise from './shaders/noise.glsl?raw'
import galaxy from './shaders/worlds/galaxy.glsl?raw'
import fall from './shaders/worlds/fall.glsl?raw'
import tesseract from './shaders/worlds/tesseract.glsl?raw'
import passage from './shaders/worlds/passage.glsl?raw'

export const SHADERS = {
  galaxy: common + noise + galaxy,
  fall: common + noise + fall,
  tesseract: common + noise + tesseract,
  passage: common + noise + passage
}

// Scripted flights: how long, what the shader shows and where they end
const passage_ = kind => ({
  shader: 'passage',
  timed: true,
  kind,
  start: new Vector3(),
  lookAt: new Vector3(0, 0, -1),
  speed: 0,
  info: ''
})
export const PASSAGE_SECONDS = 11

export const FALL_SECONDS = 14
// From the last letter of the message to the station
export const ESCAPE_SECONDS = 9

const galaxyView = (param, info) => ({
  shader: 'galaxy',
  param,
  start: new Vector3(0, 8, 18),
  lookAt: new Vector3(0, 0, 0),
  speed: 4,
  info
})

export const WORLDS = {
  launch: passage_(0),
  landing: passage_(1),
  // Not ray traced: see journey/PlanetWorld.js
  planet: {
    start: new Vector3(),
    lookAt: new Vector3(0, 0, -1),
    info: ''
  },
  andromeda: galaxyView(0, 'Андромеда (M31)\n2,5 млн световых лет · диаметр ~220 000 св. лет\nИдёт на сближение с Млечным Путём, 110 км/с'),
  whirlpool: galaxyView(1, 'Водоворот (M51)\n~28 млн световых лет · диаметр ~80 000 св. лет\nЯркие спиральные рукава с областями звездообразования'),
  sombrero: galaxyView(2, 'Сомбреро (M104)\n~31 млн световых лет · диаметр ~50 000 св. лет\nОгромное ядро и плотное пылевое кольцо'),
  fall: {
    shader: 'fall',
    start: new Vector3(),
    lookAt: new Vector3(0, 0, -1),
    speed: 0,
    info: 'Горизонт событий…'
  },
  tesseract: {
    shader: 'tesseract',
    start: new Vector3(4, 3.2, 11),
    lookAt: new Vector3(0, 0, 0),
    speed: 2,
    info: ''
  },
  // Not ray traced: see station/StationWorld.js
  station: {
    start: new Vector3(),
    lookAt: new Vector3(0, 0, -1),
    info: 'Станция у Сатурна · WASD — идти, мышь — смотреть\nShift — бег · Space — прыжок · G — полёт (R/F — высота) · E — удар по мячу'
  }
}
