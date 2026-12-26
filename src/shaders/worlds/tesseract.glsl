// One bedroom, seen from behind its bookshelves, at every moment of its life.
// The rooms form a lattice; between them each thing in a room is drawn out
// into unbroken strands, its path through time
uniform float signal;     // flash of the message being sent
uniform float bookTime;   // seconds since a book was pushed, negative if none
uniform vec3 bookCell;    // the room it was pushed in
uniform float collapse;   // the way out, from 0 to 1

const float CELL = 8.0;
const float ROOM = 1.8;   // half size of a room
const float BEAM = 1.3;   // half width of the strands leaving it

float prism(vec2 p) {
  vec2 q = abs(p) - BEAM;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}

float boxDistance(vec3 p, float size) {
  vec3 q = abs(p) - size;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}

// How late in the day, and in her life, it is in a given room
float momentOf(vec3 cell) {
  return fract(hash13(cell + 3.7) * 0.35 + (cell.x + cell.y * 0.4 + cell.z) * 0.13);
}

vec3 spineColor(float h) {
  vec3 color = 0.5 + 0.5 * cos(6.28318 * (vec3(0.02, 0.12, 0.24) + h * 0.93));
  return mix(color * vec3(0.55, 0.34, 0.22), vec3(0.62, 0.5, 0.34), step(0.8, h));
}

// The bedroom itself, seen through a gap between books: the ray is followed
// to the floor, ceiling or a wall and what stands there is painted
vec3 bedroom(vec3 p, vec3 rd, vec3 cell) {
  const float S = 1.6;
  vec3 toWall = (sign(rd) * S - p) / rd;
  float t = min(toWall.x, min(toWall.y, toWall.z));
  vec3 h = p + rd * t;

  float moment = momentOf(cell);
  float day = 0.5 + 0.5 * cos(moment * 6.28318);
  vec3 daylight = mix(vec3(0.07, 0.11, 0.22), vec3(1.25, 1.05, 0.75), day);
  vec3 lamp = vec3(1.0, 0.62, 0.3) * (1.1 - day * 0.7);
  vec3 color;

  if (t == toWall.y && rd.y < 0.0) {
    // Floorboards, a rug, and at some moments the lines in the dust
    color = vec3(0.3, 0.17, 0.08) * (0.75 + 0.4 * hash13(vec3(floor(h.x * 5.0), cell.xz)));
    color *= smoothstep(0.0, 0.06, fract(h.x * 5.0));
    if (moment > 0.55 && abs(h.z) < 0.7 && abs(h.x) < 0.9) {
      float bar = hash13(vec3(floor(h.x * 11.0), 4.0, 9.0));
      color += vec3(0.3, 0.23, 0.13) * step(fract(h.x * 11.0), bar > 0.5 ? 0.75 : 0.25);
    }
  } else if (t == toWall.y) {
    color = vec3(0.25, 0.2, 0.15);
  } else {
    vec2 w = t == toWall.x ? h.zy : h.xy;
    float face = t == toWall.x ? sign(rd.x) : sign(rd.z) * 2.0;
    color = vec3(0.42, 0.33, 0.23) * (0.9 + 0.1 * step(0.5, fract(w.x * 7.0)));

    if (face > 0.0 && face < 1.5) {
      // The window, with the fields outside
      vec2 q = abs(w - vec2(0.0, 0.25)) - vec2(0.62, 0.55);
      if (max(q.x, q.y) < 0.08) color = vec3(0.85, 0.82, 0.74);
      if (max(q.x, q.y) < 0.0) {
        float corn = step(w.y, -0.02 + 0.09 * noise(vec3(w.x * 14.0, cell.x, 0.0)));
        color = mix(daylight, vec3(0.45, 0.33, 0.08) * (0.25 + day), corn);
        if (abs(w.x) < 0.025 || abs(w.y - 0.25) < 0.025) color = vec3(0.85, 0.82, 0.74);
      }
    } else if (face < 0.0 && face > -1.5) {
      // The bed against this wall
      if (w.y < -0.85 && abs(w.x) < 1.0) color = vec3(0.45, 0.52, 0.58) * (0.85 + 0.15 * noise(vec3(w * 7.0, cell.y)));
      if (w.y < -0.85 && w.x > 0.62 && w.x < 0.95 && w.y > -1.08) color = vec3(0.8, 0.77, 0.68);
      if (abs(abs(w.x) - 1.02) < 0.05 && w.y < -0.45) color = vec3(0.16, 0.1, 0.06);
    } else {
      // Desk and drawings; at some moments she stands here, small or grown
      if (abs(w.x - 0.55) < 0.6 && abs(w.y + 0.75) < 0.05) color = vec3(0.2, 0.11, 0.05);
      if (abs(abs(w.x - 0.55) - 0.55) < 0.04 && w.y < -0.75) color = vec3(0.2, 0.11, 0.05);
      if (max(abs(w.x - 0.3) - 0.18, abs(w.y - 0.3) - 0.24) < 0.0) color = vec3(0.75, 0.7, 0.58);
      float present = step(0.5, hash13(cell + 11.0));
      float tall = moment < 0.5 ? 0.75 : 1.15;
      vec2 g = w - vec2(-0.65, -S);
      float body = length((g - vec2(0.0, clamp(g.y, 0.2, tall))) * vec2(1.0, 0.8)) - 0.17;
      float head = length(g - vec2(0.0, tall + 0.3)) - 0.15;
      if (present > 0.5 && min(body, head) < 0.0) color = head < 0.0 ? vec3(0.45, 0.2, 0.08) : vec3(0.2, 0.12, 0.1);
    }
  }

  // The pushed book tumbling to the floor
  if (bookTime >= 0.0 && cell == bookCell) {
    float fall = max(1.45 - 2.4 * bookTime * bookTime - 0.0, -1.5);
    for (int i = 0; i < 2; i++) {
      float along = i == 0 ? (1.0 - p.z) / rd.z : (-1.0 - p.x) / rd.x;
      vec3 b = p + rd * along;
      vec2 at = i == 0 ? b.xy : b.zy;
      if (along > 0.0 && along < t && abs(at.x - 0.2) < 0.22 && abs(at.y - fall) < 0.08) color = vec3(0.6, 0.12, 0.08);
    }
  }

  float falloff = 1.0 / (1.0 + 0.12 * dot(h - vec3(0.7, 0.6, 0.3), h - vec3(0.7, 0.6, 0.3)));
  return color * (daylight * 0.55 + lamp) * falloff * 1.25;
}

// A face of a room: the backs of the shelves, with gaps to look through
vec3 shelf(vec3 q, vec3 rd, vec3 cell, out float open) {
  vec3 a = abs(q);
  vec2 uv = a.x > a.y && a.x > a.z ? q.zy : (a.y > a.z ? q.xz : q.xy);
  vec3 normal = step(vec3(max(a.x, max(a.y, a.z))), a) * sign(q);

  float row = floor(uv.y * 2.4);
  float x = uv.x * 9.0 + hash13(vec3(row, cell.xy)) * 7.0;
  x += noise(vec3(uv.x * 7.0, row, cell.z)) * 1.3;
  float book = floor(x);
  float h = hash13(vec3(book, row, cell.x + cell.z * 13.0 + cell.y * 7.0));
  float up = fract(uv.y * 2.4);
  float height = 0.55 + 0.4 * fract(h * 7.0);

  open = 0.0;
  bool frame = max(abs(uv.x), abs(uv.y)) > ROOM - 0.12;
  if (frame || up < 0.11) return vec3(0.17, 0.09, 0.035) * (0.8 + 0.3 * noise(vec3(uv * 30.0, 1.0)));

  // Missing books and the space above short ones open onto the room
  // and a whole stretch of one shelf has been cleared: the way to see her
  bool cleared = abs(uv.x) < 0.95 && uv.y > -0.42 && uv.y < 0.42 && fract(h * 29.0) > 0.12;
  if (h < 0.13 || up > 0.11 + height || cleared) {
    open = 1.0;
    return bedroom(clamp(q, -1.59, 1.59) - normal * 0.02, rd, cell);
  }
  float edge = smoothstep(0.0, 0.12, fract(x)) * smoothstep(1.0, 0.88, fract(x));
  // Seen from behind: page edges between the boards
  float pages = step(0.2, fract(x)) * step(fract(x), 0.8) * step(0.5, fract(h * 13.0));
  vec3 color = mix(spineColor(h), vec3(0.55, 0.47, 0.33) * (0.8 + 0.2 * sin(uv.y * 400.0)), pages);
  return color * (0.3 + 0.7 * edge);
}

// The strands leaving a face. Their colours are those of the shelves, carried
// along the axis; across them some are missing, so one can see between
vec3 strands(vec3 p, vec3 q, out float solid) {
  vec3 a = abs(q);
  // The long axis is the one on which we are outside the room
  int axis = a.x > ROOM - 0.001 && a.x >= a.y && a.x >= a.z ? 0 : (a.y >= a.z ? 1 : 2);
  vec3 cell = floor(p / CELL + 0.5);
  vec2 cross_ = axis == 0 ? q.yz : (axis == 1 ? q.xz : q.xy);
  vec2 lane = axis == 0 ? cell.yz : (axis == 1 ? cell.xz : cell.xy);
  float along = axis == 0 ? p.x : (axis == 1 ? p.y : p.z);

  float across = abs(cross_.x) > abs(cross_.y) ? cross_.y + sign(cross_.x) * 4.0 : cross_.x + sign(cross_.y) * 12.0;
  float x = across * 17.0 + noise(vec3(across * 9.0, lane)) * 2.0;
  float id = floor(x);
  float h = hash13(vec3(id, lane + float(axis) * 17.0));

  solid = step(0.34, h);
  float edge = smoothstep(0.0, 0.2, fract(x)) * smoothstep(1.0, 0.8, fract(x));
  // Moments flow along each strand
  float change = noise(vec3(along * 0.45 - simTime * 0.12 * (h - 0.6), id, lane.x));
  float spark = pow(max(0.0, sin(along * 0.9 - simTime * (0.6 + h * 1.4) + h * 40.0)), 40.0);
  vec3 color = spineColor(fract(h * 5.3 + floor(change * 3.0) * 0.07)) * (0.35 + 1.1 * change);
  color = mix(color, vec3(0.95, 0.72, 0.42), step(0.9, h));
  return color * (0.18 + 0.55 * edge) + vec3(1.0, 0.8, 0.5) * spark * 0.7 + vec3(1.0, 0.85, 0.6) * signal * step(0.82, h) * 0.45;
}

// The way out: a tunnel of rushing light with Saturn waiting at its end
vec3 passage(vec2 p, float progress) {
  float r = length(p) + 0.001;
  float angle = atan(p.y, p.x) + progress * 4.0 + 0.25 / r;
  vec2 ring = vec2(cos(angle), sin(angle));
  float depth = 0.45 / r + progress * progress * 30.0;
  float streak = pow(noise(vec3(ring * 11.0, depth * 0.8)), 5.0) * 2.4;
  float fine = pow(noise(vec3(ring * 34.0, depth * 2.5)), 9.0) * 3.0;
  vec3 color = vec3(0.3, 0.5, 0.85) * streak + vec3(1.0, 0.78, 0.45) * fine;
  color *= smoothstep(0.03, 0.5, r);

  // The mouth of the tunnel opens wider as we near it
  float mouth = 0.03 + pow(smoothstep(0.35, 1.0, progress), 2.0) * 0.75;
  float view = smoothstep(mouth, mouth * 0.93, r);
  vec2 s = p / mouth;
  vec3 sky = vec3(0.01, 0.012, 0.02) + vec3(0.9) * pow(noise(vec3(s * 45.0, 1.0)), 14.0) * 2.0;
  float planet = length(s - vec2(0.12, -0.05));
  if (planet < 0.3) sky = vec3(0.82, 0.68, 0.45) * (0.5 + 0.5 * noise(vec3(s.y * 30.0, 0.0, 0.0))) * (1.0 - planet * 1.6);
  float tilt = length((s - vec2(0.12, -0.05)) * mat2(0.92, -0.39, 0.39, 0.92) * vec2(1.0, 3.6));
  if (tilt > 0.42 && tilt < 0.68 && (planet > 0.3 || s.y < -0.05)) sky = vec3(0.75, 0.65, 0.48) * (0.6 + 0.4 * sin(tilt * 90.0));
  color = mix(color, sky, view);
  return color + vec3(0.7, 0.8, 1.0) * exp(-abs(r - mouth) * 40.0) * 0.8;
}

void main() {
  vec3 ro = cameraMatrix[3].xyz;
  vec3 rd = rayDirection();
  vec2 screen = vRayPos * vec2(length(cameraMatrix[0].xyz), 1.0);

  if (collapse > 0.0) {
    // The lattice winds round the line of sight and we are flung through it
    vec3 forward = -normalize(cameraMatrix[2].xyz);
    float turn = collapse * collapse * 7.0 * (1.2 - min(length(screen), 1.2));
    rd = rd * cos(turn) + cross(forward, rd) * sin(turn) + forward * dot(forward, rd) * (1.0 - cos(turn));
    ro += forward * pow(collapse, 3.0) * 140.0;
  }

  vec3 color = vec3(0.0);
  float left = 1.0;
  float t = 0.03;
  vec3 haze = vec3(0.045, 0.026, 0.014);

  for (int i = 0; i < 150; i++) {
    vec3 p = ro + rd * t;
    vec3 cell = floor(p / CELL + 0.5);
    vec3 q = p - cell * CELL;

    float room = boxDistance(q, ROOM);
    float beams = min(prism(q.yz), min(prism(q.xz), prism(q.xy)));
    float d = min(abs(room), abs(beams));
    // Inside a room the strands do not continue
    if (room < -0.002) d = abs(room);

    float tolerance = 0.0015 + t * 0.0009;
    if (d < tolerance) {
      float fade = exp(-t * 0.032);
      bool isRoom = abs(room) < tolerance;
      float solid = 1.0;
      vec3 surface;
      if (isRoom) surface = shelf(q, rd, cell, solid);
      else if (room > 0.0) surface = strands(p, q, solid);
      else solid = 0.0;

      if (isRoom) {
        color += left * mix(haze, surface * (1.0 + signal * 0.3), fade);
        left = 0.0;
        break;
      }
      if (solid > 0.5) {
        float alpha = 0.88;
        color += left * alpha * mix(haze, surface, fade);
        left *= 1.0 - alpha;
        if (left < 0.05) break;
      }
      t += 0.04 + t * 0.003;
      continue;
    }
    t += max(d * 0.9, tolerance * 0.6);
    if (t > 75.0) break;
  }

  color += left * haze;
  // Warm light drifting in the space between
  color += vec3(0.05, 0.032, 0.016) * (0.6 + 0.4 * noise(rd * 3.0 + ro * 0.05));
  if (collapse > 0.0) {
    color *= 1.0 + 2.5 * smoothstep(0.1, 0.45, collapse);
    color += vec3(1.0, 0.8, 0.5) * exp(-length(screen) * 5.0) * collapse * 1.5;
    color = mix(color, passage(screen, collapse), smoothstep(0.38, 0.6, collapse));
  }
  output_(color);
}
