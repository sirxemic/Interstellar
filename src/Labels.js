import { MathUtils, Vector3 } from 'three'

import { formatDistance } from './Navigation.js'

// Clickable name tags over the bodies, so they can be found across real distances
export default class Labels {

  constructor (element, bodies, onSelect) {
    this.element = element
    this.visible = true

    this.tags = bodies.map((body, i) => {
      const tag = document.createElement('button')
      tag.className = 'label'
      tag.addEventListener('click', () => {
        tag.blur()
        onSelect(i)
      })
      element.appendChild(tag)
      return { body, tag }
    })
  }

  // Is another body in the way?
  isBehindAnother (target, camera) {
    const toTarget = target.position.clone().sub(camera)
    const distance = toTarget.length()
    const direction = toTarget.divideScalar(distance)

    return this.tags.some(({ body }) => {
      if (body === target) return false
      const offset = body.position.clone().sub(camera)
      const along = offset.dot(direction)
      return along > 0 && along < distance && offset.addScaledVector(direction, -along).length() < body.radius
    })
  }

  update (player, width, height) {
    this.element.hidden = !this.visible || player.galaxy !== 0 || player.world !== 'space'
    if (this.element.hidden) return

    const camera = player.eyes.getWorldPosition(new Vector3())
    const inverse = player.eyes.quaternion.clone().premultiply(player.object.quaternion).invert()
    const tangent = Math.tan(MathUtils.DEG2RAD * player.eyes.fov / 2)

    for (const { body, tag } of this.tags) {
      const offset = body.position.clone().sub(camera)
      const distance = offset.length()
      offset.applyQuaternion(inverse)

      const x = offset.x / -offset.z / (tangent * player.eyes.aspect)
      const y = offset.y / -offset.z / tangent

      // Hide tags behind the camera, off screen, or over a body that fills the view
      const hidden = this.isBehindAnother(body, camera) || offset.z >= 0 || Math.abs(x) > 1 || Math.abs(y) > 1 || distance < body.radius * 12
      tag.hidden = hidden
      if (!hidden) {
        tag.style.transform = `translate(${(x + 1) / 2 * width}px, ${(1 - y) / 2 * height}px)`
        tag.textContent = `${body.name} · ${formatDistance(distance)}`
      }
    }
  }

}
