uniform mat4 cameraMatrix;
uniform float simTime;
uniform float pixelAngle;
uniform float exposure;
uniform float param;

varying vec2 vRayPos;

vec3 rayDirection() {
  return normalize((cameraMatrix * vec4(vRayPos, -1.0, 0.0)).xyz);
}

void output_(vec3 color) {
  gl_FragColor = vec4(pow(max(color * exposure, 0.0), vec3(1.0 / 2.2)), 1.0);
}
