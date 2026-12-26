// Real planet maps (Solar System Scope). Layers 0-8 follow the body ids
#define MAP_EARTH_NIGHT 9.0
#define MAP_CLOUDS 10.0

uniform highp sampler2DArray texMaps;

// n: surface normal in the body's rotating frame, y towards the north pole
vec3 mapSample(float layer, vec3 n, float lod) {
  vec2 uv = vec2(
    0.5 + atan(-n.z, n.x) / TWOPI,
    0.5 - asin(clamp(n.y, -1.0, 1.0)) / PI
  );
  return toLinear(textureLod(texMaps, vec3(uv, layer), lod).rgb);
}

vec3 atmosphereColor(int id) {
  if (id == 2) return vec3(0.8, 0.6, 0.3);
  if (id == 3) return vec3(0.15, 0.4, 1.0);
  if (id == 4) return vec3(0.35, 0.18, 0.1);
  if (id == 7) return vec3(0.25, 0.6, 0.7);
  if (id == 8) return vec3(0.15, 0.3, 0.9);
  return vec3(0.0);
}
