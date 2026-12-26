import { Matrix4, ShaderMaterial, Vector2 } from 'three'
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js'

// Ambient occlusion worked out from the depth buffer alone, so the scene is
// not drawn a second time: corners, eaves and the foot of walls get darker
export default class AOPass extends Pass {

  constructor () {
    super()
    this.material = new ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
        tDepth: { value: null },
        projection: { value: new Matrix4() },
        inverseProjection: { value: new Matrix4() },
        resolution: { value: new Vector2(1, 1) }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }`,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform sampler2D tDepth;
        uniform mat4 projection;
        uniform mat4 inverseProjection;
        uniform vec2 resolution;
        varying vec2 vUv;

        const float RADIUS = 0.8; // metres

        vec3 viewPosition(vec2 uv) {
          vec4 p = inverseProjection * vec4(vec3(uv, texture2D(tDepth, uv).x) * 2.0 - 1.0, 1.0);
          return p.xyz / p.w;
        }

        void main() {
          vec4 color = texture2D(tDiffuse, vUv);
          vec3 p = viewPosition(vUv);
          float distance_ = -p.z;
          float occlusion = 0.0;

          if (distance_ < 70.0) {
            vec3 normal = normalize(cross(dFdx(p), dFdy(p)));
            vec2 reach = 0.5 * RADIUS * vec2(projection[0][0], projection[1][1]) / distance_;
            reach = min(reach, vec2(0.12));
            float angle = 6.2831 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.0058))));

            for (int i = 0; i < 14; i++) {
              angle += 2.39996;
              float r = sqrt((float(i) + 0.5) / 14.0);
              vec3 v = viewPosition(vUv + vec2(cos(angle), sin(angle)) * r * reach) - p;
              float len = length(v);
              occlusion += max(dot(normal, v) / (len + 1e-4) - 0.08, 0.0) * (1.0 - smoothstep(RADIUS * 0.6, RADIUS * 1.6, len));
            }
            occlusion = clamp(occlusion / 14.0 * 2.4, 0.0, 0.8) * (1.0 - smoothstep(40.0, 70.0, distance_));
          }

          gl_FragColor = vec4(color.rgb * (1.0 - occlusion), color.a);
        }`,
      depthTest: false,
      depthWrite: false
    })
    this.quad = new FullScreenQuad(this.material)
  }

  setCamera (camera) {
    this.material.uniforms.projection.value.copy(camera.projectionMatrix)
    this.material.uniforms.inverseProjection.value.copy(camera.projectionMatrixInverse)
  }

  render (renderer, writeBuffer, readBuffer) {
    this.material.uniforms.tDiffuse.value = readBuffer.texture
    this.material.uniforms.tDepth.value = readBuffer.depthTexture
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer)
    this.quad.render(renderer)
  }

}
