// Into Gargantua. param: progress from 0 to 1. A dark passage: the shadow
// swallows the sky, gas and wreckage tear past, then silence and one faint light
void main() {
  vec2 p = vRayPos * vec2(length(cameraMatrix[0].xyz), 1.0);

  // The ship is shaken hardest in the middle of the fall
  float rough = smoothstep(0.15, 0.5, param) * (1.0 - smoothstep(0.68, 0.78, param));
  p += vec2(noise(vec3(simTime * 17.0, 1.0, 0.0)), noise(vec3(simTime * 19.0, 5.0, 0.0))) * 0.05 * rough - 0.025 * rough;

  float r = length(p) + 0.001;
  float angle = atan(p.y, p.x);
  vec2 ring = vec2(cos(angle), sin(angle));
  vec3 color = vec3(0.0);

  // The approach: the black disc grows until it is everything
  float shadow = 0.12 + pow(param / 0.36, 3.0) * 1.9;
  float outside = smoothstep(shadow, shadow + 0.02, r);
  float approach = 1.0 - smoothstep(0.3, 0.4, param);
  // Stars drawn out around the edge of the shadow
  float bend = r - shadow * shadow / r;
  float star = pow(noise(vec3(ring * 40.0 / (1.0 + 3.0 * exp(-abs(bend) * 6.0)), bend * 55.0)), 14.0);
  color += vec3(0.55, 0.6, 0.7) * star * 2.0 * outside * approach;
  // A thin, dirty accretion ring, and the disc crossing in front
  float swirl = noise(vec3(ring * 4.0 + simTime * 0.4, r * 18.0 - simTime));
  color += vec3(0.75, 0.28, 0.06) * exp(-abs(r - shadow * 1.08) * 28.0) * (0.3 + swirl) * approach;
  float band = exp(-abs(p.y + p.x * p.x * 0.12) * 26.0) * smoothstep(1.9, 0.2, abs(p.x));
  color += vec3(0.6, 0.2, 0.05) * band * noise(vec3(p.x * 9.0 - simTime * 2.0, p.y * 60.0, 0.0)) * approach;

  // Inside: ribbons of dull red gas winding down
  float inside = smoothstep(0.28, 0.42, param) * (1.0 - smoothstep(0.68, 0.8, param));
  float depth = 0.3 / r + simTime * 1.6;
  float twist = angle + 0.35 / r + param * 5.0;
  vec3 q = vec3(cos(twist) * 3.0, sin(twist) * 3.0, depth);
  float gas = noise(q * 1.3) * 0.65 + noise(q * 3.7) * 0.35;
  color += vec3(0.42, 0.08, 0.02) * pow(gas, 3.0) * 1.6 * inside * smoothstep(0.03, 0.45, r);
  color += vec3(0.9, 0.45, 0.12) * pow(gas, 11.0) * 6.0 * inside * smoothstep(0.05, 0.5, r);
  // Wreckage rushing past as short sparks
  float lane = floor(angle * 38.0);
  float h = hash13(vec3(lane, 3.0, 8.0));
  float travel = fract(h * 7.0 + simTime * (0.7 + h));
  float spark = step(0.78, h) * smoothstep(0.12, 0.0, abs(r - travel * travel * 2.2))
    * smoothstep(0.5, 0.1, abs(fract(angle * 38.0) - 0.5));
  color += vec3(1.0, 0.7, 0.4) * spark * inside * travel * 1.3;
  // Flashes of lightning in the dark
  color += vec3(0.25, 0.1, 0.05) * rough * step(0.93, hash13(vec3(floor(simTime * 9.0), 2.0, 2.0))) * gas;

  // Silence, then far off the first lines of the tesseract
  float after = smoothstep(0.8, 0.9, param);
  float zoom = 1.0 + (param - 0.8) * 9.0;
  vec2 g = p / zoom;
  vec2 cell = abs(fract(g * 14.0) - 0.5);
  float lines = smoothstep(0.06, 0.0, min(cell.x, cell.y)) * exp(-length(g) * 22.0);
  color += vec3(0.85, 0.55, 0.25) * (lines * 1.6 + exp(-r * 30.0 / zoom) * 0.35) * after;

  color *= smoothstep(0.0, 0.06, param);
  output_(color);
}
