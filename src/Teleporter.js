export default class Teleporter {

  constructor (player, wormholePosition) {
    this.player = player
    this.wormholePosition = wormholePosition
    this.targets = []
  }

  addTarget ({ position, lookAt, galaxy }) {
    this.targets.push({ position, lookAt, galaxy })
  }

  getClosestTeleportIndex () {
    let minDistance = Infinity
    let result = null

    this.targets.forEach((target, i) => {
      // Targets in the other galaxy are only reachable through the wormhole
      const distance = target.galaxy !== this.player.galaxy
        ? this.player.object.position.distanceTo(this.wormholePosition) +
          target.position.distanceTo(this.wormholePosition)
        : this.player.object.position.distanceTo(target.position)

      if (distance < minDistance) {
        minDistance = distance
        result = i
      }
    })

    return result
  }

  teleportNext () {
    const nextIndex = (this.getClosestTeleportIndex() + 1) % this.targets.length

    this.teleportTo(this.targets[nextIndex])
  }

  teleportTo (target) {
    this.player.world = 'space'
    this.player.object.position.copy(target.position)
    this.player.galaxy = target.galaxy

    this.player.lookAt(target.lookAt)
  }

}
