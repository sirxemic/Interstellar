// Scripted moments of the flight seen from the cabin. param: progress 0 to 1;
// kind 0 leaves the station, kind 1 descends to the planet Pristan
uniform float kind;

void main() {
  vec2 p = vRayPos * vec2(length(cameraMatrix[0].xyz), 1.0);
  vec3 color;

  if (kind < 0.5) {
    // Down the dock tunnel, lamp rings passing, to the doors opening on stars
    float out_ = smoothstep(0.65, 0.9, param);
    float r = max(abs(p.x), abs(p.y) * 1.5) * 0.5 + length(p) * 0.5 + 0.001;
    float depth = 0.6 / r + param * param * 40.0;
    float angle = atan(p.y, p.x);
    float panel = 0.5 + 0.5 * noise(vec3(floor(angle * 5.0), floor(depth * 2.0), 2.0));
    vec3 tunnel = vec3(0.16, 0.18, 0.2) * panel;
    tunnel += vec3(1.0, 0.75, 0.4) * smoothstep(0.12, 0.0, abs(fract(depth * 0.5) - 0.5)) * step(0.5, fract(angle * 2.55)) * 1.4;
    tunnel *= smoothstep(0.05, 0.6, r);
    float door = smoothstep(0.02, 0.5, param) * 0.14 + pow(smoothstep(0.45, 0.85, param), 2.0) * 3.0;
    vec3 sky = vec3(0.004, 0.006, 0.012) + stars(normalize(vec3(p, -1.6)), pixelAngle) * 1.5;
    color = mix(tunnel, sky, max(smoothstep(door, door * 0.9, r), out_));
  } else {
    // The planet swells, the hull glows in the air, then cloud and ground
    vec3 sky = vec3(0.003, 0.004, 0.01) + stars(normalize(vec3(p, -1.6)), pixelAngle);
    float radius = 0.15 + pow(param / 0.55, 2.5) * 2.2;
    vec2 q = (p - vec2(0.0, -0.1 - param * radius * 0.8)) / radius;
    float d = length(q);
    vec3 n = vec3(q, sqrt(max(0.0, 1.0 - d * d)));
    float land = noise(n * 3.0 + 4.0) * 0.65 + noise(n * 11.0) * 0.35;
    vec3 planet = mix(vec3(0.12, 0.24, 0.3), vec3(0.55, 0.36, 0.24), smoothstep(0.4, 0.55, land));
    planet *= max(0.05, dot(n, normalize(vec3(-0.6, 0.4, 0.7))) * 1.4);
    color = mix(sky, planet, smoothstep(1.0, 0.985, d));
    color += vec3(0.35, 0.6, 0.8) * exp(-abs(d - 1.0) * 22.0) * 0.7;

    float heat = smoothstep(0.4, 0.55, param) * (1.0 - smoothstep(0.68, 0.8, param));
    float flame = noise(vec3(atan(p.y, p.x) * 14.0, length(p) * 3.0 - simTime * 9.0, 0.0));
    color += vec3(1.0, 0.4, 0.1) * heat * smoothstep(0.25, 1.1, length(p)) * (0.4 + flame * 1.6);

    float cloud = smoothstep(0.66, 0.78, param);
    vec3 haze = vec3(0.62, 0.5, 0.45) * (0.8 + 0.35 * noise(vec3(p * 4.0 / (1.0 + param), simTime * 2.5)));
    color = mix(color, haze, cloud);
  }
  output_(color);
}
