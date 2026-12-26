export const MIN_ZOOM = 0.5
export const MAX_ZOOM = 8

export function clampZoom (zoom) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom))
}

export function isWebGlSupported () {
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  }
  catch {
    return false
  }
}
