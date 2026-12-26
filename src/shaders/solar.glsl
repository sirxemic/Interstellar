#define BODY_COUNT 9
#define SATURN_ID 6

uniform vec4 bodies[BODY_COUNT];  // centre relative to the camera, radius
uniform vec3 poles[BODY_COUNT];
uniform float spins[BODY_COUNT];
uniform float simTime;
uniform float pixelAngle;
uniform float starAmount;

// Ring colour (linear) and opacity at a point in the ring plane
vec4 ringSample(vec3 pos) {
  float r1 = length(saturnRings.xyz);
  float v = clamp((length(pos - bodies[SATURN_ID].xyz) - r1) / (saturnRings.w - r1), 0.0, 1.0);
  vec4 color = textureLod(texSaturnRings, vec2(v, 0.5), 0.0);
  return vec4(toLinear(color.rgb) * 0.6, color.a);
}

// Distance along the ray to a sphere. Written so that it stays precise for far away spheres
float sphereHit(vec3 origin, vec3 dir, vec4 sphere) {
  vec3 v = sphere.xyz - origin;
  float along = dot(v, dir);
  vec3 perpendicular = v - along * dir;
  float h = sphere.w * sphere.w - dot(perpendicular, perpendicular);
  return h < 0.0 ? -1.0 : along - sqrt(h);
}

// Surface point in the body's rotating frame
vec3 bodyFrame(int id, vec3 normal) {
  vec3 y = poles[id];
  vec3 x = normalize(cross(y, vec3(0.0, 0.0, 1.0)));
  vec3 z = cross(x, y);
  float c = cos(spins[id]);
  float s = sin(spins[id]);
  vec3 p = vec3(dot(normal, x), dot(normal, y), dot(normal, z));
  return vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z);
}

// Mip level that matches the size of a pixel on the surface
float mapLod(int id, float distanceToCamera) {
  float texels = 2048.0 / (TWOPI * bodies[id].w);
  return max(0.0, log2(texels * pixelAngle * distanceToCamera));
}

vec3 sunSurface(vec3 normal, float mu, float lod) {
  vec3 p = bodyFrame(0, normal);
  float granules = noise(p * 110.0 + simTime * 0.4) * 0.6 + noise(p * 260.0 - simTime * 0.6) * 0.4;
  float detail = 0.45 + 1.5 * mapSample(0.0, p, lod).r + (granules - 0.5) * 0.5;
  // Sunspots cluster within about 35 degrees of the equator
  float spots = smoothstep(0.68, 0.76, fbm(p * 4.0 + 3.0)) * (1.0 - smoothstep(0.45, 0.6, abs(p.y)));

  // Limb darkening: white-hot centre, cooler orange edge
  vec3 color = mix(vec3(0.85, 0.3, 0.05), vec3(1.35, 1.12, 0.72), pow(mu, 0.55));
  // The eye adapts: close up the glare dims enough to show the surface
  float adaptation = mix(1.0, 0.32, smoothstep(0.01, 0.2, bodies[0].w / length(bodies[0].xyz)));
  return color * detail * (1.0 - 0.8 * spots) * adaptation;
}

// Sunlight reaching a body, compressed so the outer planets stay visible
float sunlight(vec3 point) {
  float au = length(point - bodies[0].xyz) / 20551.0;
  return clamp(1.15 / pow(max(au, 0.1), 0.18), 0.75, 1.4);
}

vec3 planetShade(int id, vec3 point, vec3 dir) {
  vec3 normal = normalize(point - bodies[id].xyz);
  vec3 light = normalize(bodies[0].xyz - point);
  float diffuse = max(dot(normal, light), 0.0);
  vec3 local = bodyFrame(id, normal);
  float lod = mapLod(id, length(point));

  vec3 albedo = mapSample(float(id), local, lod);
  vec3 color = albedo * (diffuse * sunlight(point) + 0.004);

  if (id == 3) {
    float clouds = mapSample(MAP_CLOUDS, local, lod).r;
    float day = smoothstep(-0.15, 0.1, dot(normal, light));
    // City lights on the night side, sun glint on the oceans
    color += mapSample(MAP_EARTH_NIGHT, local, lod) * (1.0 - day) * 1.3 * (1.0 - clouds);
    float ocean = step(albedo.r * 1.4, albedo.b);
    color += vec3(pow(max(dot(reflect(-light, normal), -dir), 0.0), 60.0)) * ocean * 0.5 * (1.0 - clouds);
    color = mix(color, vec3(0.8) * (diffuse * sunlight(point) + 0.003), clouds);
  }

  // Ring shadow on Saturn
  if (id == SATURN_ID) {
    float t = ringDistance(point, light, bodies[id].xyz, saturnRings);
    if (t > 0.0) color *= 1.0 - ringSample(point + light * t).a * 0.9;
  }

  float rim = pow(1.0 - max(dot(normal, -dir), 0.0), 3.0);
  return color + atmosphereColor(id) * rim * smoothstep(-0.2, 0.3, dot(normal, light)) * 1.4;
}

// Corona, glare and the faint glow of planets too small to cover a pixel
vec3 skyGlow(vec3 origin, vec3 dir, float tMax) {
  vec3 glow = vec3(0.0);

  vec3 toSun = bodies[0].xyz - origin;
  float along = dot(toSun, dir);
  if (along > 0.0 && along < tMax) {
    float distanceToSun = length(toSun);
    float angle = length(cross(toSun / distanceToSun, dir));
    float radius = bodies[0].w / distanceToSun;
    float r = max(angle / radius, 1.0);

    float phi = atan(dir.y, dir.x);
    float streamers = 0.7 + 0.6 * fbm(vec3(cos(phi), sin(phi), simTime * 0.02) * 5.0 + dir * 30.0);
    glow += vec3(1.0, 0.72, 0.38) * exp(-(r - 1.0) * 2.0) * streamers * step(radius, 1.0) * 0.2;

    // Glare belongs to the eye, so it matters for a small, distant Sun
    float small = 1.0 - smoothstep(0.004, 0.08, radius);
    float au = distanceToSun / 20551.0;
    float strength = clamp(3.0 / pow(au, 0.3), 1.0, 3.0);
    float core = max(radius, pixelAngle * 2.5);
    glow += vec3(1.0, 0.95, 0.86) * (core * core / (angle * angle + core * core)) * strength * mix(0.025, 1.0, small);
    glow += vec3(1.0, 0.85, 0.62) * exp(-angle * 14.0) * 0.3 * small;

    vec3 side = normalize(cross(toSun, vec3(0.0, 1.0, 0.0)));
    vec3 up = normalize(cross(side, toSun));
    float x = dot(dir, side);
    float y = dot(dir, up);
    float thin = pixelAngle * 1.5;
    float spikes = exp(-abs(x + y) / thin) * exp(-abs(x - y) * 18.0) + exp(-abs(x - y) / thin) * exp(-abs(x + y) * 18.0);
    glow += vec3(1.0, 0.9, 0.75) * spikes * 0.7 * small;
  }

  for (int i = 1; i < BODY_COUNT; i++) {
    vec3 v = bodies[i].xyz - origin;
    float d = length(v);
    float radius = bodies[i].w / d;
    float depth = dot(v, dir);
    if (radius > pixelAngle || depth <= 0.0 || depth > tMax) continue;
    float angle = length(cross(v / d, dir)) / (pixelAngle * 0.9);
    glow += vec3(0.9, 0.88, 0.82) * exp(-angle * angle) * 0.35;
  }

  return glow;
}

// Draws the solar system along a straight piece of a ray, adding to color.
// color.a is the remaining transparency. Returns true if the ray was stopped.
bool traceSolar(vec3 origin, vec3 dir, float tMax, inout vec4 color) {
  float nearest = tMax;
  int hit = -1;

  for (int i = 0; i < BODY_COUNT; i++) {
    float t = sphereHit(origin, dir, bodies[i]);
    if (t > EPSILON && t < nearest) {
      nearest = t;
      hit = i;
    }
  }

  color.rgb += skyGlow(origin, dir, nearest) * color.a;

  float ringT = ringDistance(origin, dir, bodies[SATURN_ID].xyz, saturnRings);
  if (ringT > 0.0 && ringT < nearest) {
    vec3 point = origin + dir * ringT;
    vec4 ring = ringSample(point);
    vec3 light = normalize(bodies[0].xyz - point);
    float lit = sphereHit(point, light, bodies[SATURN_ID]) > 0.0 ? 0.02 : 1.0;
    color.rgb += ring.rgb * ring.a * lit * color.a;
    color.a *= 1.0 - ring.a;
  }

  if (hit < 0) return false;

  vec3 point = origin + dir * nearest;
  if (hit == 0) {
    vec3 normal = normalize(point - bodies[0].xyz);
    color.rgb += sunSurface(normal, max(dot(normal, -dir), 0.0), mapLod(0, nearest)) * color.a;
  }
  else {
    color.rgb += planetShade(hit, point, dir) * color.a;
  }
  return true;
}
