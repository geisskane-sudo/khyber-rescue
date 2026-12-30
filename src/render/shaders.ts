// GLSL ES 3.0 shaders — "painterly naturalism" look:
// warm low sun, real-time shadow map (+ baked terrain shadows), hemisphere ambient,
// directional aerial perspective with valley-floor haze, sky dome, lit smoke and a colour-grade pass.

const ATMOS = /* glsl */`
uniform vec3 uSun; uniform vec3 uCam;
uniform vec3 uSunCol; uniform vec3 uSkyCol; uniform vec3 uGndCol;
uniform vec3 uFogSun; uniform vec3 uFogAway; uniform float uFogDen; uniform float uHazeY;
vec3 fogColour(vec3 dir) {
  float s = max(dot(dir, uSun), 0.0);
  float sideways = max(dot(normalize(dir.xz + 1e-4), normalize(uSun.xz)), 0.0);
  return mix(uFogAway, uFogSun, clamp(pow(s, 6.0) * 0.8 + sideways * 0.35, 0.0, 1.0));
}
float fogAmount(vec3 wp) {
  vec3 v = wp - uCam; float d = length(v);
  // base aerial perspective + exponential height haze lying in the valley
  float base = 1.0 - exp(-d * uFogDen);
  float yA = max(uCam.y - uHazeY, 0.0), yB = max(wp.y - uHazeY, 0.0);
  float k = 1.0 / 55.0;
  float dy = yB - yA;
  float integ = abs(dy) < 0.5 ? exp(-yA * k) : (exp(-yA * k) - exp(-yB * k)) / (dy * k);
  float haze = 1.0 - exp(-d * uFogDen * 3.2 * integ);
  return clamp(base + haze * (1.0 - base), 0.0, 0.93);
}
vec3 atmos(vec3 col, vec3 wp) {
  vec3 dir = normalize(wp - uCam);
  return mix(col, fogColour(dir), fogAmount(wp));
}`;

const LIGHT = /* glsl */`
${ATMOS}
uniform mat4 uLightVP, uLightNear; uniform highp sampler2DArrayShadow uShadow; uniform float uTexel; uniform float uShadowOn; // 1: the wide map alone, 2: with the sharp one close to
// lamps, fires and muzzle flashes: place and reach, and strength
uniform vec4 uLamp[6]; uniform float uLampPow[6];
float gSh = 1.0; // the last sun shadow worked out by light(), for highlights
float gLift = 0.0; // more room between a surface and its own shadow (metres), for figures: they cast it as plainer shapes
// one map; the margin against speckling is a few texels, so on the sharp map a shadow begins at the feet. y: how far to trust it
vec2 shadowIn(mat4 m, float layer, vec3 wp, vec3 n) {
  float tx = 2.0 * uTexel / length(vec3(m[0].x, m[1].x, m[2].x)); // metres to a texel
  vec3 c = (m * vec4(wp + n * (tx * 1.6 + 0.015), 1.0)).xyz * 0.5 + 0.5;
  if (c.x < 0.0 || c.y < 0.0 || c.x > 1.0 || c.y > 1.0 || c.z > 1.0) return vec2(1.0, 0.0);
  float s = 0.0, z = c.z - (0.02 + tx * 0.8 + gLift) / 1500.0;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++)
    s += texture(uShadow, vec4(c.xy + vec2(float(i), float(j)) * uTexel * 1.2, layer, z));
  // fade out at the edge of the map
  vec2 e = smoothstep(vec2(0.0), vec2(0.06), c.xy) * smoothstep(vec2(0.0), vec2(0.06), 1.0 - c.xy);
  return vec2(s / 9.0, e.x * e.y);
}
float shadowAt(vec3 wp, vec3 n) {
  if (uShadowOn < 0.5) return 1.0;
  vec2 a = uShadowOn > 1.5 ? shadowIn(uLightNear, 1.0, wp, n) : vec2(1.0, 0.0);
  if (a.y >= 1.0) return a.x;
  vec2 b = shadowIn(uLightVP, 0.0, wp, n);
  return mix(mix(1.0, b.x, b.y), a.x, a.y);
}
vec3 light(vec3 base, vec3 n, vec3 wp, float baked) {
  float nd = dot(n, uSun);
  float sh = min(shadowAt(wp, n), baked); gSh = sh;
  float d = max(nd, 0.0) * sh;
  vec3 hemi = mix(uGndCol, uSkyCol, n.y * 0.5 + 0.5);
  // soft wrap light keeps shadowed faces from going dead
  float wrap = max(nd + 0.35, 0.0) / 1.35 * 0.12;
  vec3 col = base * (hemi * (0.75 + 0.25 * sh) + uSunCol * (d + wrap * sh));
  for (int i = 0; i < 6; i++) {
    if (uLampPow[i] <= 0.0) continue;
    vec3 L = uLamp[i].xyz - wp; float dd = length(L), r = uLamp[i].w; if (dd > r) continue;
    float k = 1.0 - dd / r; col += base * vec3(1.0, 0.66, 0.34) * uLampPow[i] * (0.25 + 0.75 * max(dot(n, L / max(dd, 0.05)), 0.0)) * k * k / (1.0 + 0.04 * dd * dd);
  }
  return atmos(col, wp);
}`;

export const SKY_VS = /* glsl */`#version 300 es
out vec2 vNdc;
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2.0 - 1.0; vNdc = p; gl_Position = vec4(p, 0.9999, 1.0); }`;

export const SKY_FS = /* glsl */`#version 300 es
precision highp float;
in vec2 vNdc; out vec4 o;
uniform mat4 uInvVP; uniform vec3 uZen; uniform float uOvercast; uniform float uCloud; uniform float uStars;
float hs(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
${ATMOS}
void main() {
  vec4 a = uInvVP * vec4(vNdc, -1.0, 1.0), b = uInvVP * vec4(vNdc, 1.0, 1.0);
  vec3 dir = normalize(b.xyz / b.w - a.xyz / a.w);
  vec3 hz = fogColour(dir);
  vec3 zen = uZen;
  float up = clamp(dir.y, 0.0, 1.0);
  vec3 c = mix(hz, zen, pow(up, 0.55));
  float s = max(dot(dir, uSun), 0.0);
  c += uSunCol * (pow(s, 600.0) * 2.0 + pow(s, 24.0) * (uStars > 0.0 ? 0.05 : 0.18));
  if (uStars > 0.0) { // stars, thick in one band, and a hard-edged moon
    vec3 q = dir * 190.0, i = floor(q); float r = hs(i), m = length(fract(q) - 0.5), band = exp(-pow(dot(dir, normalize(vec3(0.5, 0.35, -0.8))), 2.0) * 9.0);
    c += vec3(0.85, 0.9, 1.0) * uStars * step(0.985 - band * 0.016, r) * smoothstep(0.42, 0.0, m) * (0.25 + 0.75 * fract(r * 971.0)) * smoothstep(0.0, 0.2, dir.y) + vec3(0.05, 0.055, 0.07) * band * 0.35 * uStars;
    c = mix(c, vec3(0.95, 0.96, 0.9) * uStars, smoothstep(0.99990, 0.99993, s));
  }
  // a few soft high clouds
  vec2 cp = dir.xz / max(dir.y, 0.05) * 1.3;
  float cl = sin(cp.x * 1.7 + sin(cp.y * 2.3)) * sin(cp.y * 1.1 + cp.x * 0.4);
  c = mix(c, mix(vec3(0.95, 0.9, 0.84) * uCloud, hz, 0.35), smoothstep(0.35, 0.9, cl) * 0.35 * smoothstep(0.02, 0.25, up));
  // overcast (rain, snow): a low grey lid over everything
  c = mix(c, hz * (1.0 + 0.08 * up), uOvercast);
  o = vec4(c, 1.0);
}`;

export const TERRAIN_VS = /* glsl */`#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec3 aCol; layout(location=3) in float aSh;
uniform mat4 uVP; uniform float uLower;
out vec3 vNor; out vec3 vCol; out vec3 vPos; out float vSh;
void main() { vNor = aNor; vCol = aCol; vPos = aPos; vSh = aSh; gl_Position = uVP * vec4(aPos - vec3(0.0, uLower, 0.0), 1.0); }`;

export const TERRAIN_FS = /* glsl */`#version 300 es
precision highp float;
in vec3 vNor; in vec3 vCol; in vec3 vPos; in float vSh; out vec4 o;
${LIGHT}
uniform vec4 uBounds; // minX, minZ, maxX, maxZ
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
// ground textures (owner's choice, Poly Haven CC0, 2026-12-08): dusty loess everywhere, stony gravel on scree,
// stream beds, nullahs and steep slopes. Each is divided by its mean colour, so it adds grain and a little hue
// to the painted ground colours rather than replacing them; mipmaps take it back to the plain colour far off.
uniform sampler2D uDust; uniform sampler2D uGravel; uniform sampler2D uMask;
uniform vec3 uDustMean; uniform vec3 uGravelMean; uniform float uTex;
// rock faces (owner's photo, 2026-12-08) on cliffs and steep slopes
uniform sampler2D uRock; uniform vec3 uRockMean; uniform float uRockOn;
// ground the player's men cannot see lies in shade (sim/sight.ts, a realism setting)
uniform sampler2D uSeen; uniform vec3 uSeenK; // on (0..1), grid size over field size in x and z
void main() {
  vec3 n = normalize(vNor);
  // broad painterly mottling + fine grit; steep faces get vertical streaks
  float broad = vn(vPos.xz * 0.045) * 0.6 + vn(vPos.xz * 0.11) * 0.4;
  float grit = vn(vPos.xz * 0.9) * 0.55 + vn(vPos.xz * 3.1) * 0.45;
  float steep = 1.0 - n.y;
  float streak = vn(vec2(vPos.x * 0.25 + vPos.z * 0.25, vPos.y * 0.04)) * steep;
  float pebble = smoothstep(0.82, 0.9, vn(vPos.xz * 1.7 + 13.0)) * 0.12;
  float proc = 1.0 - uTex;
  vec3 c = vCol * (0.8 + 0.22 * broad + (0.2 * grit - pebble) * proc + 0.11 * uTex - 0.12 * streak);
  c = mix(c, c * vec3(1.06, 0.97, 0.88), smoothstep(0.45, 0.75, broad) * 0.5);
  if (uTex > 0.0) {
    vec2 mUV = (vPos.xz - uBounds.xy) / (uBounds.zw - uBounds.xy);
    float rock = max(texture(uMask, mUV).r, smoothstep(0.3, 0.65, steep));
    vec3 dust = mix(texture(uDust, vPos.xz / 5.0).rgb, texture(uDust, vPos.xz / 29.0 + 0.37).rgb, 0.45) / uDustMean;
    // on steep faces the gravel is also laid along the slope so it is not smeared into streaks
    vec2 side = vec2(vPos.x + vPos.z, vPos.y * 1.4);
    vec3 gFlat = mix(texture(uGravel, vPos.xz / 3.5).rgb, texture(uGravel, vPos.xz / 17.0 + 0.61).rgb, 0.4);
    vec3 gSide = mix(texture(uGravel, side / 3.5).rgb, texture(uGravel, side / 17.0 + 0.61).rgb, 0.4);
    vec3 grav = mix(gFlat, gSide, smoothstep(0.35, 0.7, steep)) / uGravelMean;
    // the dust photo is soft, so its grain is drawn out; the gravel a little
    dust = 1.0 + (dust - 1.0) * 2.2; grav = 1.0 + (grav - 1.0) * 1.25;
    vec3 det = mix(dust, grav, clamp(rock, 0.0, 1.0));
    if (uRockOn > 0.5) {
      // laid along the slope (both horizontal axes) and blended by the face's direction, at two scales
      vec2 sa = vec2(vPos.x, vPos.y * 1.2), sb = vec2(vPos.z, vPos.y * 1.2);
      float wx = abs(n.x) / (abs(n.x) + abs(n.z) + 1e-4);
      vec3 rA = mix(texture(uRock, sb / 9.0).rgb, texture(uRock, sb / 37.0 + 0.23).rgb, 0.4);
      vec3 rB = mix(texture(uRock, sa / 9.0).rgb, texture(uRock, sa / 37.0 + 0.23).rgb, 0.4);
      vec3 rk = mix(rB, rA, wx) / uRockMean;
      rk = 1.0 + (rk - 1.0) * 1.7;
      det = mix(det, rk, smoothstep(0.12, 0.3, steep)); // about 28° to 46°
    }
    float d = length(uCam - vPos);
    c *= mix(vec3(1.0), det, uTex * mix(1.0, 0.6, smoothstep(150.0, 900.0, d)));
  }
  vec3 col = light(c, n, vPos, vSh);
  if (uSeenK.x > 0.0) {
    vec2 sUV = (vPos.xz - uBounds.xy) / (uBounds.zw - uBounds.xy);
    if (min(sUV.x, sUV.y) > 0.0 && max(sUV.x, sUV.y) < 1.0) {
      float hid = (1.0 - smoothstep(0.15, 0.85, texture(uSeen, sUV * uSeenK.yz).r)) * uSeenK.x;
      col = mix(col, mix(vec3(dot(col, vec3(0.3, 0.59, 0.11))), col, 0.6) * vec3(0.66, 0.68, 0.74), hid);
    }
  }
  // beyond the field the light cools a little, by degrees (a hard step at the edge drew the map as a slab, 2026-12-22)
  vec2 outside = max(max(uBounds.xy - vPos.xz, vPos.xz - uBounds.zw), vec2(0.0));
  col = mix(col, col * vec3(0.86, 0.85, 0.9), 0.6 * smoothstep(0.0, 420.0, length(outside)));
  o = vec4(col, 1.0);
}`;

export const PROP_VS = /* glsl */`#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec3 aCol;
layout(location=4) in vec3 iPos; layout(location=5) in float iYaw; layout(location=6) in vec3 iScale; layout(location=7) in vec3 iTint;
uniform mat4 uVP;
out vec3 vNor; out vec3 vCol; out vec3 vPos; out float vY;
void main() {
  float c = cos(iYaw), s = sin(iYaw);
  vec3 p = aPos * iScale;
  vec3 wp = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c) + iPos;
  vNor = normalize(vec3(aNor.x * c + aNor.z * s, aNor.y, -aNor.x * s + aNor.z * c));
  vCol = aCol * iTint; vPos = wp; vY = aPos.y;
  gl_Position = uVP * vec4(wp, 1.0);
}`;

export const PROP_FS = /* glsl */`#version 300 es
precision highp float;
in vec3 vNor; in vec3 vCol; in vec3 vPos; in float vY; out vec4 o;
uniform float uAlpha;
// optional photographic detail (mud plaster on houses and walls, rock on boulders), projected from the three
// axes by the surface normal and divided by its mean colour, so it adds grain to the prop's own colour
uniform sampler2D uDet; uniform vec3 uDetMean; uniform float uDetOn; uniform float uDetScale; uniform float uDetGain;
${LIGHT}
void main() {
  // contact darkening near the ground (cheap ambient occlusion)
  float ao = mix(0.72, 1.0, clamp(vY * 2.5, 0.0, 1.0));
  vec3 n0 = normalize(vNor);
  vec3 base = vCol * ao;
  if (uDetOn > 0.5) {
    vec3 wt = pow(abs(n0), vec3(4.0)); wt /= (wt.x + wt.y + wt.z);
    vec3 p = vPos / uDetScale;
    vec3 t = texture(uDet, p.zy).rgb * wt.x + texture(uDet, p.xz + 0.31).rgb * wt.y + texture(uDet, p.xy + 0.57).rgb * wt.z;
    vec3 det = 1.0 + (t / uDetMean - 1.0) * uDetGain;
    float d = length(uCam - vPos);
    base *= mix(det, vec3(1.0), smoothstep(120.0, 700.0, d) * 0.6);
  }
  vec3 c = light(base, n0, vPos, 1.0);
  if (uAlpha < 0.99) {
    // water: sky reflection tint and a slow ripple
    vec3 v = normalize(uCam - vPos);
    float fres = pow(1.0 - max(v.y, 0.0), 2.0);
    float rip = sin(vPos.x * 0.8 + vPos.z * 0.5) * sin(vPos.z * 0.9 - vPos.x * 0.3) * 0.04;
    c = mix(c, fogColour(reflect(-v, vec3(0.0, 1.0, 0.0))), 0.35 + fres * 0.45) + rip;
  }
  o = vec4(c, uAlpha);
}`;

// Trees (foliage.ts). aLeaf = (corner x, corner y, code, extra): code >= 0 is a card of leaves, layer * 4 + corner,
// turned to face the view; -1 bark, -2 a plain crown, -3 the core behind the cards. uWind = direction, strength, time.
export const LEAF_VS = /* glsl */`#version 300 es
precision highp float;
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec3 aCol; layout(location=3) in vec4 aLeaf;
layout(location=4) in vec3 iPos; layout(location=5) in float iYaw; layout(location=6) in vec3 iScale; layout(location=7) in vec3 iTint;
uniform mat4 uVP; uniform vec4 uWind; uniform vec4 uEye; // uEye: the eye, and the size in pixels of a metre a metre off
uniform float uNear; // height in pixels at which a tree gains its leaves
out vec3 vNor; out vec3 vCol; out vec3 vPos; out vec3 vUV; flat out int vKind;
void main() {
  float c = cos(iYaw), s = sin(iYaw);
  // just inside the change from the plain crown the cards are small and the core full, so the one grows into the other
  float full = smoothstep(uNear, uNear * 1.7, iScale.y * uEye.w / max(length(iPos - uEye.xyz), 1.0));
  int code = int(floor(aLeaf.z + 0.5));
  vec3 p = aPos, col = aCol;
  if (code == -3) { p += aNor * vec3(aLeaf.x, aLeaf.y, aLeaf.x) * (1.0 - full); col *= mix(1.1, 0.66, full); }
  p *= iScale;
  vec3 wp = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c) + iPos;
  // gusts cross the field with the wind; a tree gives more towards its top, and a slender one more than a stout one
  float t = uWind.w, along = dot(iPos.xz, uWind.xy), up = max(aPos.y, 0.0), slim = clamp(iScale.y / iScale.x * 0.4, 0.4, 1.4);
  float gust = 0.55 + 0.45 * sin(along * 0.045 - t * 0.9 + sin(iPos.x * 0.02 + iPos.z * 0.031) * 2.0);
  float sway = up * up * iScale.y * 0.034 * slim * uWind.z;
  wp.xz += uWind.xy * sway * (gust * 1.3 + 0.35 * sin(t * 1.7 + iPos.x + iPos.z)) + vec2(-uWind.y, uWind.x) * sway * 0.5 * sin(t * 1.25 + iPos.x * 0.7);
  vKind = code < 0 ? code : 0; vUV = vec3(aPos.y * 2.0, 0.0, aLeaf.w);
  if (code >= 0) {
    int k = code & 3;
    vUV = vec3(k == 1 || k == 2 ? 1.0 : 0.0, k >= 2 ? 0.0 : 1.0, float(code >> 2));
    // across and up the view (the sun's, for shadows); each spray flutters on its own
    vec3 right = normalize(vec3(uVP[0][0], uVP[1][0], uVP[2][0])), over = normalize(vec3(uVP[0][1], uVP[1][1], uVP[2][1]));
    float fl = sin(t * (3.1 + aLeaf.w * 2.0) + aLeaf.w * 40.0 + along * 0.3) * uWind.z * gust;
    vec2 o = aLeaf.xy * iScale.x * mix(0.5, 1.0, full); o = vec2(o.x - o.y * fl * 0.17, o.y + o.x * fl * 0.17);
    wp += right * o.x + over * o.y;
  }
  // newly shown leaves start in the darker tone of the plain crown they replace
  if (code >= 0) col *= mix(vec3(0.6, 0.57, 0.68), vec3(1.0), smoothstep(uNear, uNear * 5.0, iScale.y * uEye.w / max(length(iPos - uEye.xyz), 1.0)));
  vNor = normalize(vec3(aNor.x * c + aNor.z * s, aNor.y, -aNor.x * s + aNor.z * c));
  vCol = col * iTint; vPos = wp;
  gl_Position = uVP * vec4(wp, 1.0);
}`;
const LEAF_CUT = /* glsl */`
uniform highp sampler2DArray uLeaf; uniform float uCover; // uCover: 1 when the edges are softened by multisampling
float cut(float a) {
  if (uCover < 0.5) { if (a < 0.5) discard; return 1.0; }
  a = clamp((a - 0.5) / max(fwidth(a), 0.0001) + 0.5, 0.0, 1.0); if (a < 0.02) discard; return a;
}`;
export const LEAF_FS = /* glsl */`#version 300 es
precision highp float;
in vec3 vNor; in vec3 vCol; in vec3 vPos; in vec3 vUV; flat in int vKind; out vec4 o;
${LIGHT}
${LEAF_CUT}
void main() {
  vec3 base = vCol, n = normalize(vNor); float a = 1.0, thin = 0.0;
  if (vKind == 0) {
    vec4 t = texture(uLeaf, vUV); a = cut(t.a);
    base *= (0.2 + t.r * 1.95) * vec3(1.0 + (t.g - 0.5) * 0.5, 1.0, 1.0 - (t.g - 0.5) * 0.6); thin = 0.55;
  } else if (vKind == -1) {
    // bark: furrows up the stem, darker near the ground
    base *= 1.0 + 0.35 * texture(uLeaf, vec3(vec2(vPos.x + vPos.z, vPos.y * 0.12) * 0.9, 2.0)).a;
    base *= mix(0.75, 1.0, clamp(vUV.x * 3.0, 0.0, 1.0));
  } else {
    // a crown without cards: leaves and gaps painted on, fading out with distance as the texture's small copies do
    vec4 t = texture(uLeaf, vec3(vec2(vPos.x + vPos.z * 0.6, vPos.y + vPos.z * 0.35) * 0.55, vUV.z));
    base *= mix(0.72, 0.92 + t.r * 0.62, t.a); thin = 0.4;
  }
  vec3 c = light(base, n, vPos, 1.0);
  // sunlight through the leaves, seen from the shaded side
  float back = pow(max(dot(normalize(vPos - uCam), uSun), 0.0), 3.0);
  c += base * (vec3(1.1, 1.08, 0.55) * uSunCol * (back * 0.65 + 0.05) * mix(0.35, 1.0, gSh) + uSkyCol * 0.42) * thin * (1.0 - fogAmount(vPos));
  o = vec4(c, a);
}`;
export const LEAF_DEPTH_FS = /* glsl */`#version 300 es
precision highp float;
in vec3 vUV; flat in int vKind;
uniform highp sampler2DArray uLeaf;
void main() { if (vKind == 0 && texture(uLeaf, vUV).a < 0.5) discard; }`;

// Standing crops (crops.ts). aTex = along the plot, across it (or 0–1 up a card), height above the ground, what it is:
// 0 the top of the block, 1 its side, 2 stalks cut out of a sheet; +10 for green crops. uNearR: how far tufts reach.
export const CROP_VS = /* glsl */`#version 300 es
precision highp float;
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec4 aTex; layout(location=3) in vec3 aCol;
layout(location=4) in vec4 iPos; layout(location=5) in vec4 iShape; layout(location=6) in vec3 iTint;
uniform mat4 uVP; uniform vec4 uWind; uniform vec3 uEye; uniform float uNearR;
out vec3 vNor; out vec3 vCol; out vec3 vPos; out vec4 vTex; flat out int vKind; out float vGust; out float vTuft;
void main() {
  bool tuft = iShape.x > 0.0;
  float c = cos(iPos.w), s = sin(iPos.w), h = tuft ? iShape.x : 1.0;
  vec3 p = aPos; if (tuft) p.y *= h;
  vec2 q = tuft ? vec2(p.x * c + p.z * s, -p.x * s + p.z * c) : p.xz;
  vec3 wp = vec3(q.x, p.y, q.y) + iPos.xyz;
  vec2 mid = tuft ? iPos.xz : wp.xz;
  float near = uNearR > 0.0 ? 1.0 - smoothstep(uNearR * 0.6, uNearR * 0.95, distance(mid, uEye.xz)) : 0.0;
  float up = tuft ? aPos.y * h : aTex.z;
  if (tuft) { wp.y += dot(q, iShape.yz); wp.y -= up * (1.0 - near) * 0.35; } // the tufts grow out of the block as it sinks
  else if (mod(aTex.w, 10.0) < 1.5) wp.y -= up * near * (aTex.w > 9.5 ? 0.35 : 0.5);
  // gusts cross the field: the crop bows and its colour changes with them
  float along = dot(wp.xz, uWind.xy), side = dot(wp.xz, vec2(-uWind.y, uWind.x));
  float g = sin(along * 0.16 - uWind.w * 1.5 + sin(side * 0.06 + uWind.w * 0.2) * 1.8) * (0.6 + 0.4 * sin(along * 0.031 - uWind.w * 0.4 + side * 0.02));
  wp.xz += uWind.xy * up * up * 0.11 * uWind.z * (0.6 + 0.7 * g + (tuft ? 0.25 * sin(uWind.w * 4.0 + aPos.x * 5.0 + iPos.x) : 0.0));
  vGust = g * min(uWind.z, 1.0); vTuft = tuft ? 1.0 : 0.0;
  vKind = int(aTex.w + (tuft ? iShape.w * 10.0 : 0.0) + 0.5); vTex = aTex; vNor = aNor; vCol = aCol * iTint; vPos = wp;
  gl_Position = uVP * vec4(wp, 1.0);
}`;
export const CROP_FS = /* glsl */`#version 300 es
precision highp float;
in vec3 vNor; in vec3 vCol; in vec3 vPos; in vec4 vTex; flat in int vKind; in float vGust; in float vTuft; out vec4 o;
${LIGHT}
uniform highp sampler2DArray uLeaf; uniform float uCover;
float cut(float a) {
  if (uCover < 0.5) { if (a < 0.5) discard; return 1.0; }
  a = clamp((a - 0.5) / max(fwidth(a), 0.0001) + 0.5, 0.0, 1.0); if (a < 0.02) discard; return a;
}
void main() {
  bool green = vKind >= 10; int part = vKind % 10;
  vec3 base = vCol, n = normalize(vNor), v = normalize(uCam - vPos); float a = 1.0;
  // thick and thin, ripe and still green: broad patches across the plot
  float broad = mix(texture(uLeaf, vec3(vPos.xz * 0.0113, 2.0)).g, texture(uLeaf, vec3(mat2(0.8, 0.6, -0.6, 0.8) * vPos.xz * 0.0247, 2.0)).g, 0.45), mid = texture(uLeaf, vec3(vPos.zx * 0.071, 2.0)).g;
  float patchy = clamp((broad - 0.5) * 1.5 + (mid - 0.5) * 0.3, -0.6, 0.6);
  base *= green ? mix(vec3(0.82, 0.88, 0.8), vec3(1.2, 1.12, 1.0), patchy + 0.5) : mix(vec3(0.88, 0.91, 0.84), vec3(1.12, 1.07, 1.05), patchy + 0.5);
  if (part == 0) {
    float ears = texture(uLeaf, vec3(vPos.xz * 0.42, 2.0)).r * 1.275, d = length(uCam - vPos);
    // watered in beds, with a low ridge between each and the next, where the crop is thin
    vec2 bed = vec2(vTex.x / 9.0, vTex.y / 5.0) + (mid - 0.5) * 0.12, e = abs(fract(bed) - 0.5), w = fwidth(bed) * 0.7;
    vec2 ridge = smoothstep(vec2(0.462, 0.435) - w, vec2(0.482, 0.468) + w, e) * clamp(vec2(0.03, 0.05) / max(w, vec2(0.001)), 0.0, 1.0);
    float r = max(ridge.x, ridge.y);
    base = mix(base, green ? vec3(0.4, 0.37, 0.23) : vec3(0.55, 0.45, 0.27), r * 0.42 * smoothstep(-0.35, 0.3, patchy + (mid - 0.5)));
    base *= 1.0 + (mid - 0.5) * 0.12;
    // looked down on, the shade between the stalks shows; along it, only ears
    base *= mix(0.55 + 0.75 * ears, 1.0, smoothstep(60.0, 260.0, d)) * mix(1.04, 0.86, max(v.y, 0.0));
    base *= 1.0 + vGust * (green ? 0.13 : 0.09);
  } else {
    vec4 t = texture(uLeaf, vec3(vTex.x / 1.5, clamp(vTex.y, 0.01, 0.985), green ? 1.0 : 0.0));
    if (part == 2) a = cut(t.a); else if (t.a < 0.5) t.r = 0.35;
    base *= 0.3 + t.r * 1.0;
    base *= mix(green ? 0.7 : 0.62, 1.0, smoothstep(0.0, 0.7, vTex.y)); // darker down among the stalks
    if (!green) base = mix(base * vec3(0.95, 0.95, 0.88), base * 1.05, smoothstep(0.5, 0.85, vTex.y));
    base *= 1.0 + vGust * 0.06;
  }
  vec3 c = light(base, n, vPos, 1.0);
  // the low sun shining through it
  c += base * uSunCol * pow(max(dot(-v, uSun), 0.0), 3.0) * (part == 0 ? 0.3 : 0.55) * gSh * (1.0 - fogAmount(vPos));
  o = vec4(c, a);
}`;

// Standards: a cloth quad hung from the top of a pole, textured from the flag atlas, waving gently.
// iPos = top of the pole; iSize = (width, height); iRect = atlas rect (u0, v0, u1, v1); iHoist = +1 cloth to the
// right of the pole, -1 to the left; iPhase = wave offset.

// Animated figures. iAnim = (step phase, pose, t, scale). Animals and guns (uHold 0) use poses 0 stand, 9 horse,
// 10 horse dead, 11 gun; men use the table in poses.ts (uPose), blending from the last pose (iMan.y) by iMan.z.
// t is the time since death (pose 6), since the shot (3, 5), or a running clock.

// Cloth, skin, leather, steel and so on. vMat: 0 cloth, 1 kilt, 2 skin, 3 turban, 4 helmet, 5 leather, 6 metal, 7 hair,
// 8 fleece and felt, 9 horse, 10 plain, 11 wood, 12 belts and canvas. The patterns lie on the figure as he stands at
// rest, so they move with him. uCloth (cloth.ts): rg slope of the creases, b fibre, a blotches. All of it fades out
// before the change to the middle mesh, so far-off men cost nothing more.

/** the soft dark patch under a man, horse or gun, laid on the slope: position, turn, half-width, half-length, slope, depth (over 1: a blood stain) */

/** depth-only fragment shader for the shadow pass */
export const DEPTH_FS = /* glsl */`#version 300 es
precision mediump float;
out vec4 o;
void main() { o = vec4(1.0); }`;

export const POINT_VS = /* glsl */`#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in float aSize; layout(location=2) in vec4 aCol;
uniform mat4 uVP; uniform float uScale;
${ATMOS}
out vec4 vCol; flat out float vSeed;
void main() {
  gl_Position = uVP * vec4(aPos, 1.0);
  gl_PointSize = clamp(aSize * uScale / max(gl_Position.w, 0.1), 1.0, 640.0);
  vSeed = fract(floor(aCol.r / 4.0) * 0.6180339);
  bool emissive = aCol.a > 1.5;
  vec3 c = vec3(mod(aCol.r, 4.0), aCol.gb);
  if (!emissive) {
    // smoke and dust are lit by the low sun and sit in the same haze as everything else
    c = c * (uSkyCol * 0.55 + uSunCol * 0.6);
    c = atmos(c, aPos);
  }
  vCol = vec4(c, emissive ? aCol.a - 2.0 : aCol.a);
}`;

export const POINT_FS = /* glsl */`#version 300 es
precision mediump float;
in vec4 vCol; flat in float vSeed; out vec4 o;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec2 d = gl_PointCoord - 0.5;
  float r = length(d) * 2.0;
  // billowing edge: radius modulated by noise seeded per particle
  float edge = 0.78 + 0.22 * vn(d * 4.0 + vSeed * 37.0);
  if (r > edge) discard;
  float a = smoothstep(edge, edge * 0.3, r);
  // lighter tops, shaded undersides
  float shade = 1.08 - 0.28 * gl_PointCoord.y;
  o = vec4(vCol.rgb * shade, vCol.a * a);
}`;

export const LINE_VS = /* glsl */`#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec4 aCol;
uniform mat4 uVP; out vec4 vCol;
void main() { vCol = aCol; gl_Position = uVP * vec4(aPos, 1.0); }`;

export const LINE_FS = /* glsl */`#version 300 es
precision mediump float;
in vec4 vCol; out vec4 o;
void main() { o = vCol; }`;

/** final colour grade: gentle filmic contrast, warm highlights / cool shadows, vignette, canvas grain */

// Running water (2026-12-22, owner's photos of the Panjshir and Kabul rivers): blue-green where it is deep, the bed
// showing through where it is shallow, white broken water in the riffles, over bars and along the stones. All the
// ripples are worked out in the stream's own coordinates (s along it, n across) and carried down it with time.


/** a piece of a man or his gear: a unit shape placed by a 3 x 4 matrix. aTint and iCol: see shapes.ts */
export const LIMB_VS = /* glsl */`#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec4 aTint;
layout(location=4) in vec4 iA; layout(location=5) in vec4 iB; layout(location=6) in vec4 iC; layout(location=7) in vec4 iCol;
uniform mat4 uVP; out vec3 vNor; out vec4 vCol; out vec3 vPos; out vec3 vAt;
void main() {
  vec3 x = vec3(iA.x, iB.x, iC.x), y = vec3(iA.y, iB.y, iC.y), z = vec3(iA.z, iB.z, iC.z), o = vec3(iA.w, iB.w, iC.w);
  vec3 wp = o + x * aPos.x + y * aPos.y + z * aPos.z;
  vNor = normalize(x * aNor.x / dot(x, x) + y * aNor.y / dot(y, y) + z * aNor.z / dot(z, z));
  vCol = aTint.w < 0.0 ? vec4(iCol.rgb * aTint.rgb, floor(iCol.w + 0.01)) : aTint; vPos = wp; vAt = vec3(aPos.x * length(x), aPos.y * length(y), aPos.z * length(z)) + fract(iCol.w + 0.01) * 7.0; gl_Position = uVP * vec4(wp, 1.0);
}`;
export const LIMB_FS = /* glsl */`#version 300 es
precision highp float;
in vec3 vNor; in vec4 vCol; in vec3 vPos; in vec3 vAt; out vec4 o;
${LIGHT}
float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main() {
  if (vCol.w > 1.5 && vCol.w < 2.5) { o = vec4(vCol.rgb, 1.0); return; }
  vec3 n = normalize(vNor), c = vCol.rgb;
  float m = floor(vCol.w + 0.5), px = length(fwidth(vAt)); bool soft = m < 1.5; // cloth, plain or patterned
  if (m == 1.0) { // small broken shapes of olive, brown and pale sand over the cloth's own colour
    float a = vn(vAt * vec3(22.0, 20.0, 22.0) + 3.0), b = vn(vAt * vec3(30.0, 26.0, 30.0) + 19.0), d = vn(vAt * vec3(60.0, 52.0, 60.0) + 41.0);
    c = mix(c, vec3(0.33, 0.35, 0.22), smoothstep(0.5, 0.58, a)); c = mix(c, vec3(0.3, 0.23, 0.155), smoothstep(0.62, 0.68, b)); c = mix(c, vec3(0.57, 0.52, 0.39), smoothstep(0.74, 0.79, d));
  }
  if (px < 0.012) { // close enough to see the stuff itself: folds and weave in cloth, a little unevenness in the rest
    float k = 1.0 - smoothstep(0.006, 0.012, px), f = vn(vAt * (soft ? vec3(26.0, 40.0, 26.0) : m == 4.0 ? vec3(120.0) : vec3(90.0)));
    c *= 1.0 + k * (f - 0.5) * (soft ? 0.3 : m == 4.0 ? 0.12 : 0.16);
    if (soft) { float w = 1.0 - smoothstep(0.0006, 0.0018, px); c *= 1.0 + w * 0.09 * sin(vAt.x * 2400.0 + vAt.z * 2400.0) * sin(vAt.y * 2400.0); }
  }
  vec3 l = light(c, n, vPos, 1.0);
  if (m > 2.5) { // what shines, and how much: steel, skin, plastic and paint, glass
    vec3 v = normalize(uCam - vPos); float s = max(dot(reflect(-v, n), uSun), 0.0), r = pow(1.0 - max(dot(v, n), 0.0), 3.0);
    if (m == 3.0) l += uSunCol * pow(s, 34.0) * 0.42 + uSkyCol * r * 0.4; else if (m == 4.0) l += uSunCol * pow(s, 9.0) * 0.045 + vec3(0.5, 0.18, 0.1) * uSkyCol * r * 0.18; else if (m == 5.0) l += uSunCol * pow(s, 14.0) * 0.1 + uSkyCol * r * 0.18; else l += uSunCol * pow(s, 120.0) * 1.2 + mix(uGndCol, uSkyCol, reflect(-v, n).y * 0.5 + 0.5) * (0.12 + r * 0.7);
  }
  o = vec4(l, 1.0);
}`;
/** dry grass: blades that lean and shiver with the wind, so it can be read there */
export const GRASS_VS = /* glsl */`#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aTip;
layout(location=4) in vec4 iPos; layout(location=5) in vec4 iSize;
uniform mat4 uVP; uniform vec4 uWind; uniform vec3 uCam; uniform float uReach; out vec3 vPos; out float vTip; out float vTone;
void main() {
  float d = distance(uCam.xz, iPos.xz), r = uReach * iSize.w, grow = 1.0 - smoothstep(r * 0.6, r, d); if (grow <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float c = cos(iPos.w), s = sin(iPos.w); vec3 p = aPos * vec3(iSize.y, iSize.x * grow, iSize.y) * vec3(1.0 + d * 0.012, 1.0, 1.0 + d * 0.012);
  vec3 wp = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c) + iPos.xyz;
  float along = dot(iPos.xz, uWind.xy), t = uWind.w, g = 0.55 + 0.45 * sin(along * 0.35 - t * 2.6 + sin(iPos.x * 0.2) * 2.0), b = aTip.x * aTip.x * iSize.x * grow * uWind.z;
  wp.xz += uWind.xy * b * (0.55 * g + 0.12 * sin(t * 9.0 + iSize.z * 40.0 + aTip.y * 20.0)); wp.y -= b * 0.18 * g;
  vPos = wp; vTip = aTip.x; vTone = iSize.z; gl_Position = uVP * vec4(wp, 1.0);
}`;
export const GRASS_FS = /* glsl */`#version 300 es
precision highp float;
in vec3 vPos; in float vTip; in float vTone; out vec4 o;
${LIGHT}
void main() {
  o = vec4(light(mix(vec3(0.4, 0.33, 0.2), mix(vec3(0.72, 0.6, 0.36), vec3(0.56, 0.55, 0.3), vTone), vTip) , vec3(0.0, 1.0, 0.0), vPos, 1.0), 1.0);
}`;
/** the finished picture: grading for the bare eye, or an image tube's green phosphor, sparkle and halo */
export const POST_FS = /* glsl */`#version 300 es
precision highp float;
in vec2 vNdc; out vec4 o;
uniform sampler2D uTex; uniform vec2 uRes; uniform float uNV, uTime, uHurt, uScoped, uDead;
float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime * 7.13) * 43758.5453); }
void main() {
  vec2 uv = vNdc * 0.5 + 0.5; vec3 c = texture(uTex, uv).rgb; vec2 fc = gl_FragCoord.xy;
  if (uNV > 0.5) {
    float l = dot(c, vec3(0.45, 0.45, 0.1)), halo = 0.0;
    for (int i = 0; i < 16; i++) { float a = float(i) * 2.39996, r = sqrt(float(i) + 0.5) * 0.0065; vec3 q = texture(uTex, uv + vec2(cos(a), sin(a) * uRes.x / uRes.y) * r).rgb; halo += max(max(q.r, q.g) - 0.62, 0.0); }
    l = l * 1.12 + halo * 0.16; float g = h(floor(fc / 1.6)) - 0.5; l += g * (0.055 + 0.05 * (1.0 - l)); l += step(0.9993, h(floor(fc / 2.2) + 9.0)) * 0.35; l = clamp(l, 0.0, 1.0); l = mix(l, l * l * (3.0 - 2.0 * l), 0.35);
    c = mix(vec3(0.015, 0.05, 0.03), vec3(0.62, 1.0, 0.74), l) * (0.25 + 0.75 * l);
    if (uScoped < 0.5) { vec2 q = vec2(vNdc.x * uRes.x / uRes.y, vNdc.y); float r = length(vec2(max(abs(q.x) - 0.55, 0.0), q.y)); c *= 1.0 - smoothstep(0.86, 1.04, r) * 0.97; }
  } else {
    c = mix(c, c * c * (3.0 - 2.0 * c), 0.22); float l = dot(c, vec3(0.299, 0.587, 0.114)); c += mix(vec3(-0.008, -0.002, 0.012), vec3(0.02, 0.008, -0.014), smoothstep(0.15, 0.8, l));
    vec2 q = uv - 0.5; c *= 1.0 - dot(q, q) * 0.55; c += (h(fc) - 0.5) * 0.016;
  }
  float e = dot(vNdc, vNdc); c = mix(c, vec3(0.32, 0.02, 0.01), clamp(uHurt * smoothstep(0.35, 1.7, e), 0.0, 0.85)); c = mix(c, vec3(dot(c, vec3(0.33))) * 0.35, uDead);
  o = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;
