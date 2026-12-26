float hash13(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}

float noise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash13(i), hash13(i + vec3(1, 0, 0)), f.x),
        mix(hash13(i + vec3(0, 1, 0)), hash13(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash13(i + vec3(0, 0, 1)), hash13(i + vec3(1, 0, 1)), f.x),
        mix(hash13(i + vec3(0, 1, 1)), hash13(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}

float fbm(vec3 p) {
  float sum = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 5; i++) {
    sum += amplitude * noise(p);
    p = p * 2.03 + 11.7;
    amplitude *= 0.5;
  }
  return sum;
}

// Point stars with blackbody-like colours. pixel is the angle covered by one pixel
vec3 starLayer(vec3 dir, float cells, float density, float pixel) {
  vec3 p = dir * cells;
  vec3 cell = floor(p);
  if (hash13(cell) > density) return vec3(0.0);

  vec3 offset = vec3(hash13(cell + 1.7), hash13(cell + 5.3), hash13(cell + 9.1)) * 0.6 + 0.2;
  vec3 star = normalize(cell + offset);
  float size = max(pixel * 0.8, 0.00025);
  float d = length(dir - star) / size;

  float t = hash13(cell + 3.9);
  vec3 tint = t < 0.5
    ? mix(vec3(1.0, 0.62, 0.38), vec3(1.0, 0.95, 0.9), t * 2.0)
    : mix(vec3(1.0, 0.95, 0.9), vec3(0.6, 0.72, 1.0), t * 2.0 - 1.0);
  float brightness = pow(hash13(cell + 7.7), 8.0) * 2.2 + 0.05;

  return tint * brightness * exp(-d * d);
}

vec3 stars(vec3 dir, float pixel) {
  return starLayer(dir, 90.0, 0.03, pixel) * 0.8 + starLayer(dir, 260.0, 0.012, pixel) * 0.35;
}
