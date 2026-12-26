import { Vector3, Vector4 } from 'three'

export const config = {
  wormhole: {
    position: new Vector3(24, -5, 8),
    radius: 0.8,
    gravityRatio: 0.25
  },

  blackhole: {
    position: new Vector3(0.0, -250.0, 250.0),
    radius: 12.5,

    // Ring definition - xyz is normal going through ring. Its magnitude determines inner radius.
    // w component determines outer radius
    disk: new Vector4(-12, 12, 6, 150.0),
    diskTexture: 'assets/accretion_disk.png'
  },

  saturn: {
    // Real C ring inner edge (74 500 km) and A ring outer edge (136 775 km), in scene units
    rings: [10.23, 18.8],
    ringsTexture: 'assets/textures/2k_saturn_ring_alpha.png'
  },

  planet: {
    position: new Vector3(7.6, -188.0, 200),
    radius: 0.08,
    diffuse: new Vector3(0.58, 0.85, 0.96),
    specular: new Vector3(0.1, 0.1, 0.1)
  },

  galaxy1: { texture: 'assets/textures/8k_stars_milky_way.jpg' },

  // Layer order of the planet maps used by the shader
  maps: [
    'sun', 'mercury', 'venus_atmosphere', 'earth_daymap', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune',
    'earth_nightmap', 'earth_clouds'
  ].map(name => `assets/textures/2k_${name}.jpg`),
  galaxy2: { texture: 'assets/galaxy2.png' }
}

export const teleportTargets = [
  { position: new Vector3(10, -307, 454), lookAt: config.blackhole.position, galaxy: 1 },
  { position: new Vector3(7.2, -188, 199.6), lookAt: config.planet.position, galaxy: 1 },
  { position: new Vector3(26.4, -1.7, 4.9), lookAt: config.wormhole.position, galaxy: 1 },
  { position: new Vector3(23.8, -9.6, 36.9), lookAt: config.wormhole.position, galaxy: 0 }
]
