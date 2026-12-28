import * as THREE from 'three';

export type HoloShaderMode = 'rainbow' | 'shattered' | 'starlight' | 'foil';

const VERTEX_SHADER = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FRAGMENT_SHADER = `
uniform float uTime;
uniform vec2 uTilt;
uniform float uIntensity;
uniform float uMode; // 0 = rainbow, 1 = shattered, 2 = starlight, 3 = foil
uniform vec3 uFoilColor;
varying vec2 vUv;

vec3 spectrum(float t) {
  vec3 a = vec3(0.5, 0.5, 0.5);
  vec3 b = vec3(0.5, 0.5, 0.5);
  vec3 c = vec3(1.0, 1.0, 1.0);
  vec3 d = vec3(0.0, 0.33, 0.67);
  return a + b * cos(6.28318 * (c * t + d));
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec2 uv = vUv;
  float tiltPhase = uTilt.x * 1.85 + uTilt.y * 1.45;
  vec3 col = vec3(0.0);
  float alpha = 0.0;

  if (uMode < 0.5) {
    // 0: Flowing Rainbow Holographic Film
    float wave = sin(uv.x * 9.0 + uv.y * 7.0 + tiltPhase * 3.0) * 0.5 + 0.5;
    float band = smoothstep(0.15, 0.85, wave);
    float sheen = exp(-pow((uv.x * 0.7 + uv.y * 0.6 - 0.65 - uTilt.x * 0.45), 2.0) * 18.0);
    col = spectrum(uv.x * 0.9 + uv.y * 0.7 + tiltPhase) * (0.28 + 0.52 * band) + vec3(sheen * 0.7);
    alpha = (0.22 + 0.36 * sheen) * uIntensity;
  } else if (uMode < 1.5) {
    // 1: Shattered Glass Crystal Mosaic
    vec2 cell = floor(uv * 11.0);
    vec2 f = fract(uv * 11.0);
    float rnd = hash21(cell);
    float rnd2 = hash21(cell + 17.3);
    float facetAngle = (rnd - 0.5) * 6.283;
    float hit = max(0.0, cos(facetAngle - tiltPhase * 2.5));
    float sparkle = pow(hit, 4.0);
    float edge = smoothstep(0.0, 0.06, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)));
    col = spectrum(rnd2 + tiltPhase * 0.6) * sparkle * (0.65 + 0.35 * (1.0 - edge));
    alpha = sparkle * 0.68 * uIntensity;
  } else if (uMode < 2.5) {
    // 2: Starlight Glitter Micro-Sparkles
    vec2 grid = uv * 28.0;
    vec2 id = floor(grid);
    vec2 gv = fract(grid) - 0.5;
    float n = hash21(id);
    float d = length(gv);
    float star = smoothstep(0.32, 0.02, d);
    float blink = pow(0.5 + 0.5 * sin(n * 24.0 + tiltPhase * 4.5 + uTime * 1.8), 5.0);
    float sweep = exp(-pow((uv.x + uv.y - 1.0 - uTilt.x * 0.7), 2.0) * 10.0);
    col = mix(spectrum(n + tiltPhase), vec3(1.0), 0.5) * star * blink + vec3(sweep * 0.35);
    alpha = (star * blink * 0.85 + sweep * 0.22) * uIntensity;
  } else {
    // 3: Metallic Foil Edge + Diagonal Sweep Glint
    float diag = uv.x * 0.8 + uv.y * 0.6 - 0.7 - uTilt.x * 0.55 - uTilt.y * 0.25;
    float sweep = exp(-diag * diag * 26.0);
    float borderX = smoothstep(0.075, 0.045, min(uv.x, 1.0 - uv.x));
    float borderY = smoothstep(0.065, 0.038, min(uv.y, 1.0 - uv.y));
    float frame = max(borderX, borderY) * smoothstep(0.015, 0.025, min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y)));
    float shimmer = 0.55 + 0.45 * sin(tiltPhase * 3.5 + uv.x * 8.0 + uv.y * 6.0);
    col = uFoilColor * (frame * shimmer * 1.15 + sweep * 0.85);
    alpha = clamp((frame * 0.72 + sweep * 0.55) * uIntensity, 0.0, 0.92);
  }

  gl_FragColor = vec4(col, alpha);
}
`;

export function createHoloOverlayMaterial(
  mode: HoloShaderMode,
  foilTint: 'gold' | 'silver' = 'gold'
): THREE.ShaderMaterial {
  const modeNum =
    mode === 'rainbow' ? 0 : mode === 'shattered' ? 1 : mode === 'starlight' ? 2 : 3;
  const foilColor =
    foilTint === 'silver'
      ? new THREE.Color('#E8F1FF')
      : new THREE.Color('#FFD97D');

  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTilt: { value: new THREE.Vector2(0, 0) },
      uIntensity: { value: 1.0 },
      uMode: { value: modeNum },
      uFoilColor: { value: foilColor },
    },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}
