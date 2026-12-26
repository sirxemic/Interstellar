import { Vector2 } from 'three'

// Light shafts: smear the brightest parts of the picture away from the sun
export default {

  uniforms: {
    tDiffuse: { value: null },
    sun: { value: new Vector2(0.5, 0.5) },
    strength: { value: 0 }
  },

  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,

  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 sun;
    uniform float strength;
    varying vec2 vUv;
    void main() {
      vec4 color = texture2D(tDiffuse, vUv);
      vec2 step_ = (sun - vUv) / 48.0;
      vec2 uv = vUv;
      vec3 rays = vec3(0.0);
      float weight = 1.0;
      for (int i = 0; i < 48; i++) {
        uv += step_;
        rays += max(texture2D(tDiffuse, uv).rgb - 1.0, 0.0) * weight;
        weight *= 0.95;
      }
      float vignette = 1.0 - 0.35 * pow(length(vUv - 0.5) * 1.35, 2.5);
      gl_FragColor = vec4((color.rgb + rays / 24.0 * strength) * vignette, color.a);
    }`

}
