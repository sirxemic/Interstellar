// A spiral galaxy seen from outside. param: 0 Andromeda, 1 Whirlpool, 2 Sombrero
void main() {
  vec3 ro = cameraMatrix[3].xyz;
  vec3 rd = rayDirection();

  float arms = param < 0.5 ? 2.0 : (param < 1.5 ? 2.0 : 6.0);
  float twist = param < 0.5 ? 5.0 : (param < 1.5 ? 3.2 : 9.0);
  float contrast = param < 0.5 ? 3.0 : (param < 1.5 ? 6.0 : 1.0);
  float bulge = param < 1.5 ? (param < 0.5 ? 1.5 : 0.9) : 3.2;
  float thickness = 0.35;

  vec3 color = stars(rd, pixelAngle) * 0.5;

  // March through the slab that holds the disk
  float t0 = (-thickness * 3.0 - ro.y) / rd.y;
  float t1 = (thickness * 3.0 - ro.y) / rd.y;
  float near = max(min(t0, t1), 0.0);
  float far = min(max(t0, t1), near + 45.0);

  vec3 light = vec3(0.0);
  float transmission = 1.0;
  if (far > near) {
    float dt = (far - near) / 64.0;
    float t = near + dt * hash13(vec3(gl_FragCoord.xy, 1.0));
    for (int i = 0; i < 64; i++) {
      vec3 p = ro + rd * t;
      t += dt;
      float r = length(p.xz);
      if (r > 14.0) continue;

      float phase = arms * (atan(p.z, p.x) - twist * log(r + 0.3));
      vec3 q = vec3(cos(phase), sin(phase), r);
      float arm = pow(0.5 + 0.5 * cos(phase + 2.0 * fbm(p * 0.9)), contrast);
      float height = exp(-abs(p.y) / thickness);
      float disk = exp(-r / 4.0) * height * smoothstep(14.0, 9.0, r);
      float clumps = fbm(p * 2.2 + q * 0.3);

      vec3 young = vec3(0.45, 0.62, 1.0) * arm * clumps * 2.2;
      vec3 old = vec3(1.0, 0.78, 0.55) * 0.3;
      vec3 nebulae = vec3(1.0, 0.25, 0.4) * smoothstep(0.68, 0.8, noise(p * 3.5)) * arm * 2.0;
      light += (young + old + nebulae) * disk * dt * transmission * 0.55;

      // Dust: along the inner edge of the arms, or a ring for the Sombrero
      float lane = param < 1.5
        ? pow(0.5 + 0.5 * cos(phase + 1.3), 6.0) * smoothstep(0.5, 2.0, r)
        : exp(-pow((r - 8.0) / 1.0, 2.0)) * 3.0;
      transmission *= exp(-lane * smoothstep(0.35, 0.7, fbm(p * 3.0)) * exp(-abs(p.y) / 0.12) * dt * 3.0);
    }
  }

  // Central bulge: closest approach of the ray to the centre
  float along = max(-dot(ro, rd), 0.0);
  float miss = length((ro + rd * along) * vec3(1.0, 1.7, 1.0));
  vec3 core = vec3(1.0, 0.85, 0.62) * (exp(-miss * miss / (bulge * bulge)) * 0.8 + exp(-miss * 6.0 / bulge) * 1.2);

  output_(color * transmission + light + core * mix(1.0, transmission, 0.7));
}
