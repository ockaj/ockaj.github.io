import { DEFAULT_COLOR_STOPS, INTRO_SECONDS } from "./auroraUtils";

// ============================================================================
// AURORA TUNABLES: Edit visual, motion, and responsive settings here
// ============================================================================
export const AURORA_CONFIG = {
  colorStops: DEFAULT_COLOR_STOPS,
  speed: 3.2,
  blend: 0.65,
  glow: 0.5,
  brightness: 1.0,
  opacity: 1.0,
  mouseInteraction: true,
  intro: true,
  introSeconds: INTRO_SECONDS, // 2.4s

  desktop: {
    height: 0.52,
    scale: 1.0,
    amplitude: 1.5,
    layers: 2,
    maxDpr: 1.5,
    targetFps: 0,
  },

  mobile: {
    height: 0.62,
    scale: 1.35,
    amplitude: 1.35,
    layers: 1,
    maxDpr: 1.0,
    targetFps: 30,
  },
} as const;

const VERTEX_SHADER = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
precision highp int;

#define MAX_STOPS 5
#define MAX_LAYERS 3

uniform vec2 uResolution;
uniform float uTime;
uniform vec3 uStops[MAX_STOPS];
uniform int uStopCount;
uniform float uAmplitude;
uniform float uBlend;
uniform float uHeight;
uniform float uScale;
uniform float uGlow;
uniform float uBrightness;
uniform int uLayers;
uniform vec3 uPointer;
uniform float uReveal;
uniform float uOpacity;

out vec4 fragColor;

vec3 permute(vec3 x) {
  return mod(((x * 34.0) + 1.0) * x, 289.0);
}

float snoise(vec2 v) {
  const vec4 C = vec4(
    0.211324865405187, 0.366025403784439,
    -0.577350269189626, 0.024390243902439
  );
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

float smootherstep(float edge0, float edge1, float x) {
  float t = clamp((x - edge0) / (edge1 - edge0), 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

vec3 oklabToLinear(vec3 c) {
  float l = c.x + 0.3963377774 * c.y + 0.2158037573 * c.z;
  float m = c.x - 0.1055613458 * c.y - 0.0638541728 * c.z;
  float s = c.x - 0.0894841775 * c.y - 1.2914855480 * c.z;
  l = l * l * l;
  m = m * m * m;
  s = s * s * s;
  return vec3(
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
  );
}

vec3 toSrgb(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

vec3 ramp(float t) {
  float x = clamp(t, 0.0, 1.0) * float(uStopCount - 1);
  int i = int(min(floor(x), float(uStopCount - 2)));
  float f = x - float(i);
  f = f * f * (3.0 - 2.0 * f);
  vec3 lch = mix(uStops[i], uStops[i + 1], f);
  return toSrgb(oklabToLinear(vec3(lch.x, lch.y * cos(lch.z), lch.y * sin(lch.z))));
}

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  float y = 1.0 - frag.y / uResolution.y;
  float u = frag.x / uResolution.x;
  float X = (frag.x - uResolution.x * 0.5) / uResolution.y;
  float t = uTime;
  float delta = X - uPointer.x;
  float reach = uPointer.z * exp(-pow(delta / 0.45, 2.0));
  float lateral = delta * reach * 0.15;
  float Xw = X + lateral;

  vec3 glow = vec3(0.0);
  float cover = 0.0;
  for (int k = 0; k < MAX_LAYERS; k++) {
    if (k >= uLayers) break;
    float layer = float(k);
    float seed = layer * 13.7;
    float pace = t * (1.0 - layer * 0.18);
    float warp = snoise(vec2(Xw * 0.45 * uScale + pace * 0.02 + seed, pace * 0.05 + seed));
    float wave = snoise(vec2(Xw * 0.75 * uScale + warp * 0.35 - pace * 0.03 + seed, pace * 0.07 - seed)) * 0.72
      + snoise(vec2(Xw * 1.6 * uScale + warp * 0.5 + pace * 0.04 - seed, pace * 0.1 + seed * 0.5)) * 0.28;
    float hem = uHeight + layer * 0.07 + wave * 0.15 * uAmplitude;
    hem += reach * 0.045 * (layer < 0.5 ? 1.0 : 0.4);
    hem = mix(-0.25, hem, uReveal);

    float soft = (0.04 + uBlend * 0.16) * (1.0 + layer * 0.9);
    float rise = hem - y;
    float low = -soft - uGlow * 0.14;
    float high = 0.26 + soft * 0.6;
    float body = pow(smootherstep(low, high, rise), 1.5 + uGlow * 0.6);
    float lobes = 0.86 + 0.14 * snoise(vec2(Xw * 0.9 * uScale - pace * 0.025 + seed, y * 0.3 + pace * 0.04));
    float alpha = body * lobes * (layer < 0.5 ? 1.0 : 0.32 / layer);
    alpha = clamp(alpha * (1.0 + reach * 0.12 * smootherstep(0.85, 0.0, abs(y - hem))), 0.0, 1.0);

    vec3 tint = ramp(u + 0.05 * sin(pace * 0.08 + layer * 2.3) + layer * 0.1 + max(rise, 0.0) * 0.05);
    glow = 1.0 - (1.0 - glow) * (1.0 - tint * alpha);
    cover = 1.0 - (1.0 - cover) * (1.0 - alpha);
  }

  float fade = smootherstep(0.0, 0.7, uReveal) * uOpacity;
  float strength = clamp(uBrightness, 0.0, 2.0);
  glow *= fade * min(strength, 1.0);
  cover *= fade * min(strength, 1.0);
  glow = 1.0 - pow(clamp(1.0 - glow, 0.0, 1.0), vec3(max(strength, 1.0)));
  float dither = (hash(frag) - 0.5) / 255.0;

  fragColor = vec4(clamp(glow + dither, 0.0, 1.0), clamp(cover + dither, 0.0, 1.0));
}
`;

interface UniformLocations {
  uResolution: WebGLUniformLocation | null;
  uTime: WebGLUniformLocation | null;
  uStops: WebGLUniformLocation | null;
  uStopCount: WebGLUniformLocation | null;
  uAmplitude: WebGLUniformLocation | null;
  uBlend: WebGLUniformLocation | null;
  uHeight: WebGLUniformLocation | null;
  uScale: WebGLUniformLocation | null;
  uGlow: WebGLUniformLocation | null;
  uBrightness: WebGLUniformLocation | null;
  uLayers: WebGLUniformLocation | null;
  uPointer: WebGLUniformLocation | null;
  uReveal: WebGLUniformLocation | null;
  uOpacity: WebGLUniformLocation | null;
}

export interface AuroraProgram {
  program: WebGLProgram;
  uniforms: UniformLocations;
}

// Bracket lookup prevents react-hooks/rules-of-hooks false positive on WebGL's `useProgram` method.
const USE_PROGRAM_PROP = "useProgram" as const;
export function activateProgram(
  gl: WebGL2RenderingContext,
  program: WebGLProgram,
): void {
  gl[USE_PROGRAM_PROP](program);
}

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

function logProgramLinkFailure(
  gl: WebGL2RenderingContext,
  vertex: WebGLShader,
  fragment: WebGLShader,
  program: WebGLProgram,
): void {
  if (!import.meta.env.DEV) return;
  if (!gl.getShaderParameter(vertex, gl.COMPILE_STATUS)) {
    console.error(
      "Aurora vertex shader compile error:",
      gl.getShaderInfoLog(vertex),
    );
  }
  if (!gl.getShaderParameter(fragment, gl.COMPILE_STATUS)) {
    console.error(
      "Aurora fragment shader compile error:",
      gl.getShaderInfoLog(fragment),
    );
  }
  console.error(
    "Aurora shader program link failed:",
    gl.getProgramInfoLog(program),
  );
}

export function createAuroraProgram(
  gl: WebGL2RenderingContext,
): AuroraProgram | null {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) {
    if (vertex) gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
    if (program) gl.deleteProgram(program);
    return null;
  }

  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.bindAttribLocation(program, 0, "aPosition");
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    logProgramLinkFailure(gl, vertex, fragment, program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    gl.deleteProgram(program);
    return null;
  }

  gl.deleteShader(vertex);
  gl.deleteShader(fragment);

  const uniforms: UniformLocations = {
    uResolution: gl.getUniformLocation(program, "uResolution"),
    uTime: gl.getUniformLocation(program, "uTime"),
    uStops: gl.getUniformLocation(program, "uStops"),
    uStopCount: gl.getUniformLocation(program, "uStopCount"),
    uAmplitude: gl.getUniformLocation(program, "uAmplitude"),
    uBlend: gl.getUniformLocation(program, "uBlend"),
    uHeight: gl.getUniformLocation(program, "uHeight"),
    uScale: gl.getUniformLocation(program, "uScale"),
    uGlow: gl.getUniformLocation(program, "uGlow"),
    uBrightness: gl.getUniformLocation(program, "uBrightness"),
    uLayers: gl.getUniformLocation(program, "uLayers"),
    uPointer: gl.getUniformLocation(program, "uPointer"),
    uReveal: gl.getUniformLocation(program, "uReveal"),
    uOpacity: gl.getUniformLocation(program, "uOpacity"),
  };

  return { program, uniforms };
}

export function createQuadBuffers(gl: WebGL2RenderingContext): {
  vao: WebGLVertexArrayObject | null;
  buffer: WebGLBuffer | null;
} {
  const buffer = gl.createBuffer();
  const vao = gl.createVertexArray();
  if (!buffer || !vao) {
    if (vao) gl.deleteVertexArray(vao);
    if (buffer) gl.deleteBuffer(buffer);
    return { vao: null, buffer: null };
  }
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  return { vao, buffer };
}

export function createAuroraResources(gl: WebGL2RenderingContext): {
  program: AuroraProgram;
  quad: { vao: WebGLVertexArrayObject; buffer: WebGLBuffer };
} | null {
  const program = createAuroraProgram(gl);
  const quad = createQuadBuffers(gl);
  if (!program || !quad.vao || !quad.buffer) {
    if (quad.vao) gl.deleteVertexArray(quad.vao);
    if (quad.buffer) gl.deleteBuffer(quad.buffer);
    if (program) gl.deleteProgram(program.program);
    return null;
  }
  return { program, quad: { vao: quad.vao, buffer: quad.buffer } };
}
