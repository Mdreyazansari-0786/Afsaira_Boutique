import {
  Color,
  DoubleSide,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
  type IUniform,
} from "three";

/**
 * A falling length of silk, generated entirely in code (no model or texture
 * downloads). The cloth is a plane whose vertices follow a curved spine: it is
 * gathered at the top and opens towards an embroidered hem.
 *
 * Plain Three.js on purpose, with no React, so stills can be rendered from
 * exactly the same cloth that animates in the hero.
 */

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uSpread;
  uniform float uFold;
  uniform vec3 uP0;
  uniform vec3 uP1;
  uniform vec3 uP2;
  uniform vec3 uP3;

  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vTangentW;
  varying vec3 vWorld;

  vec3 spine(float t) {
    float s = 1.0 - t;
    return s*s*s*uP0 + 3.0*s*s*t*uP1 + 3.0*s*t*t*uP2 + t*t*t*uP3;
  }

  vec3 spineDir(float t) {
    float s = 1.0 - t;
    return normalize(3.0*s*s*(uP1-uP0) + 6.0*s*t*(uP2-uP1) + 3.0*t*t*(uP3-uP2));
  }

  // u runs down the length, v across the width (both 0..1)
  vec3 cloth(vec2 p) {
    float u = p.x;
    float v = p.y - 0.5;
    float open = smoothstep(0.0, 1.0, u);
    float t = uTime;

    vec3 c = spine(u);
    vec3 dir = spineDir(u);
    // Slow twist, so the light travels across the cloth
    float twist = 0.35 * sin(u * 2.6 - t * 0.35) + 0.25 * u;
    vec3 side = normalize(cross(dir, vec3(sin(twist), 0.0, cos(twist))));
    vec3 face = normalize(cross(side, dir));

    float width = mix(0.6, 3.1, pow(open, 0.8)) * uSpread;

    // Pleats: tight and deep where gathered, loose and shallow at the hem
    float drift = sin(u * 3.1 - t * 0.5) * 0.5 + sin(u * 1.7 + t * 0.23) * 0.6;
    float a = v * 25.0 + drift * 1.4;
    float b = v * 13.0 - drift * 2.1 + u * 2.4;
    float depth = mix(0.12, 0.30, open) * uFold;
    float pleat = sin(a + 0.5 * sin(a)) * 0.5
                + sin(b + 0.8 * sin(a * 0.5)) * 0.8
                + sin(v * 41.0 + drift * 3.0 + u * 5.0) * 0.10;

    // Wind: travels down the cloth and grows towards the free end
    float wind = sin(u * 5.2 - t * 0.9 + v * 2.2) * 0.24
               + sin(u * 9.0 - t * 1.25 - v * 3.5) * 0.08;

    vec3 pos = c + side * (v * width + cos(a) * 0.035 * open);
    pos += face * (pleat * depth + wind * open * uFold);
    pos += dir * sin(v * 8.0 + t * 0.6) * 0.16 * open * open * open;
    return pos;
  }

  void main() {
    vUv = uv;
    vec2 e = vec2(0.0025, 0.0);
    vec3 pos = cloth(uv);
    vec3 du = cloth(uv + e.xy) - cloth(uv - e.xy);
    vec3 dv = cloth(uv + e.yx) - cloth(uv - e.yx);
    vNormalW = normalize(mat3(modelMatrix) * cross(dv, du));
    vTangentW = normalize(mat3(modelMatrix) * du);
    vec4 world = modelMatrix * vec4(pos, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uBase;
  uniform vec3 uDeep;
  uniform vec3 uSheen;
  uniform vec3 uZari;
  uniform float uBorder;
  uniform float uButi;
  uniform float uOpacity;
  uniform float uSpread;

  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vTangentW;
  varying vec3 vWorld;

  // Size of one pixel in pattern units. Set once from continuous coordinates:
  // taking fwidth() of a repeating pattern draws a seam at every repeat.
  float px = 0.01;

  float aa(float d) {
    float w = px * 0.75 + 1e-5;
    return 1.0 - smoothstep(-w, w, d);
  }

  float line(float x, float at, float half_) { return aa(abs(x - at) - half_); }

  // Six-petalled flower, after the one in the AFSAIRA emblem
  float flower(vec2 p, float r) {
    float an = atan(p.y, p.x);
    float len = length(p);
    float petal = r * (0.62 + 0.38 * cos(an * 6.0));
    float f = aa(len - petal);
    f *= 1.0 - aa(abs(len - r * 0.30) - r * 0.05);
    return f;
  }

  float leaf(vec2 p, vec2 s) {
    p /= s;
    if (abs(p.x) > 1.0) return 0.0;
    return aa((abs(p.y) - 0.5 * (1.0 - p.x * p.x)) * s.y);
  }

  // Border strip. d: 0 at the cloth edge, 1 at the inner side. s: along it.
  float border(float d, float s) {
    float m = 0.0;
    m = max(m, line(d, 0.03, 0.028));
    m = max(m, line(d, 0.10, 0.008));
    // running diamonds between two fine lines
    vec2 dm = vec2(fract(s * 5.0) - 0.5, (d - 0.165) * 5.0);
    m = max(m, aa((abs(dm.x) + abs(dm.y) - 0.24) / 5.0));
    m = max(m, line(d, 0.23, 0.008));
    // vine with a flower in every bend
    float wave = 0.47 + 0.10 * sin(s * 6.2832);
    m = max(m, line(d, wave, 0.009));
    vec2 f1 = vec2(fract(s + 0.25) - 0.5, d - 0.40);
    vec2 f2 = vec2(fract(s + 0.75) - 0.5, d - 0.54);
    m = max(m, flower(f1, 0.135));
    m = max(m, flower(f2, 0.135));
    vec2 q = vec2(fract(s * 2.0) - 0.5, d);
    m = max(m, leaf(vec2(q.x * 0.5 + 0.10, q.y - 0.36), vec2(0.075, 0.05)));
    m = max(m, leaf(vec2(q.x * 0.5 - 0.10, q.y - 0.60), vec2(0.075, 0.05)));
    m = max(m, line(d, 0.72, 0.008));
    m = max(m, line(d, 0.76, 0.016));
    // small pointed scallops on the inner edge
    vec2 sc = vec2(abs(fract(s * 4.0) - 0.5), d - 0.80);
    m = max(m, aa(abs(sc.y - 0.13 * (1.0 - 2.0 * sc.x)) - 0.010) * step(0.0, sc.y));
    vec2 dot_ = vec2((fract(s * 4.0) - 0.5) / 4.0, d - 0.97);
    m = max(m, aa(length(dot_) - 0.020));
    return m;
  }

  void main() {
    vec3 N = normalize(vNormalW);
    vec3 V = normalize(cameraPosition - vWorld);
    if (dot(N, V) < 0.0) N = -N;
    vec3 T = normalize(vTangentW - N * dot(vTangentW, N));

    vec3 L1 = normalize(vec3(-0.55, 0.75, 0.75));
    vec3 L2 = normalize(vec3(0.9, 0.15, 0.5));

    float d1 = dot(N, L1) * 0.5 + 0.5;
    float facing = max(dot(N, V), 0.0);

    // Silk catches light in bands along the thread, not in round highlights
    vec3 H1 = normalize(L1 + V);
    vec3 H2 = normalize(L2 + V);
    float th1 = dot(T, H1);
    float th2 = dot(T, H2);
    float nh1 = max(dot(N, H1), 0.0);
    float nh2 = max(dot(N, H2), 0.0);
    float band = pow(max(1.0 - th1*th1, 0.0), 14.0) * pow(nh1, 12.0);
    float tight = pow(nh1, 70.0);
    float fill = pow(max(1.0 - th2*th2, 0.0), 8.0) * pow(nh2, 9.0);
    float rim = pow(1.0 - facing, 3.0);

    // Embroidery coordinates, scaled so motifs stay round
    float len = vUv.x * 7.2;
    float wid = vUv.y * 3.1 * uSpread;
    float bw = 0.46;
    float sideD = min(wid, 3.1 * uSpread - wid) / bw;
    float hemD = (7.2 - len) / (bw * 1.55);

    float z = 0.0;
    float pxWorld = max(length(vec2(dFdx(len), dFdy(len))), length(vec2(dFdx(wid), dFdy(wid))));
    if (hemD < 1.0) {
      px = pxWorld / (bw * 1.55);
      z = border(hemD, wid / (bw * 1.55));
    } else if (sideD < 1.0) {
      px = pxWorld / bw;
      z = border(sideD, len / bw);
    } else {
      px = pxWorld / 0.40;
      vec2 g = vec2(len, wid) / 0.40;
      float row = floor(g.x);
      g.y += mod(row, 2.0) * 0.5;
      vec2 c = fract(g) - 0.5;
      z = max(flower(c, 0.085), aa(length(abs(c) - 0.25) - 0.014)) * uButi;
    }
    z *= uBorder;

    // Fine irregularity of handwoven thread
    float weave = 0.94 + 0.06 * sin(wid * 330.0) * sin(len * 90.0 + sin(wid * 37.0) * 2.0);

    vec3 col = mix(uDeep, uBase, smoothstep(0.30, 0.98, d1));
    col += uSheen * band * 0.30 * weave;
    col += uSheen * fill * 0.12;
    col += uSheen * tight * 0.30 * weave;
    col += uBase * rim * 0.35;
    col *= weave;

    // Zari: metal thread, dull in shadow and bright only where light lands
    float glint = 0.6 + 0.4 * sin(len * 260.0) * sin(wid * 260.0);
    vec3 metal = uZari * (0.10 + 0.42 * d1 * d1 + 0.75 * band + 1.3 * tight * glint + 0.25 * fill);
    col = mix(col, metal, z);

    gl_FragColor = vec4(col, uOpacity);
    #include <colorspace_fragment>
  }
`;

export type SilkOptions = {
  base?: string;
  deep?: string;
  sheen?: string;
  zari?: string;
  /** 0..1 strength of the gold embroidery */
  border?: number;
  /** 0..1 strength of the scattered flowers */
  buti?: number;
  spread?: number;
  fold?: number;
  path?: [number, number, number][];
  /** Segments along the length and across the width */
  segments?: [number, number];
};

/** Shared by the live canvas and the stills, so one can fade into the other. */
export const SILK_CAMERA = { fov: 34, position: [0, 0, 9] as [number, number, number] };
/** The moment in the motion that the still image shows. */
export const SILK_START_TIME = 6;

const HERO_PATH: [number, number, number][] = [
  [3.9, 4.3, -1.4],
  [1.9, 2.0, 0.7],
  [3.9, -0.6, 0.2],
  [0.7, -2.2, 1.0],
];

export type SilkUniforms = Record<
  | "uTime" | "uSpread" | "uFold" | "uP0" | "uP1" | "uP2" | "uP3" | "uBase"
  | "uDeep" | "uSheen" | "uZari" | "uBorder" | "uButi" | "uOpacity",
  IUniform
>;

export function createSilk(options: SilkOptions = {}) {
  const {
    base = "#6e1a37",
    deep = "#1f0610",
    sheen = "#e79a94",
    zari = "#dca95a",
    border = 1,
    buti = 1,
    spread = 1,
    fold = 1,
    path = HERO_PATH,
    segments = [240, 120],
  } = options;

  const geometry = new PlaneGeometry(1, 1, segments[0], segments[1]);
  const [p0, p1, p2, p3] = path.map((p) => new Vector3(...p));

  const uniforms: SilkUniforms = {
    uTime: { value: SILK_START_TIME },
    uSpread: { value: spread },
    uFold: { value: fold },
    uP0: { value: p0 },
    uP1: { value: p1 },
    uP2: { value: p2 },
    uP3: { value: p3 },
    uBase: { value: new Color(base) },
    uDeep: { value: new Color(deep) },
    uSheen: { value: new Color(sheen) },
    uZari: { value: new Color(zari) },
    uBorder: { value: border },
    uButi: { value: buti },
    uOpacity: { value: 1 },
  };

  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    side: DoubleSide,
  });

  return {
    geometry,
    material,
    uniforms,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

/**
 * Where the cloth hangs. Beside the headline on landscape screens; when the
 * hero is stacked (portrait), whole and against the right edge above the text.
 */
export function frameSilk(aspect: number, stacked: boolean) {
  if (stacked) {
    const halfWidth = SILK_CAMERA.position[2] * Math.tan((SILK_CAMERA.fov * Math.PI) / 360) * aspect;
    const scale = 0.94;
    return { scale, x: halfWidth - 3.75 * scale, y: 0.78 };
  }
  const wide = Math.min(Math.max((aspect - 1) / 0.6, 0), 1);
  return { scale: 0.8 + 0.2 * wide, x: -0.5 * (1 - wide), y: 0.45 * (1 - wide) };
}
