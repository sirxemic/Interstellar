import Simulation from './Simulation.js'
import Ui from './Ui.js'
import { isWebGlSupported } from './utils.js'

const ui = new Ui()

if (!isWebGlSupported()) {
  ui.showWebGLError()
}
else {
  const simulation = new Simulation(ui)
  simulation.start()
  if (import.meta.env.DEV) window.simulation = simulation
}
