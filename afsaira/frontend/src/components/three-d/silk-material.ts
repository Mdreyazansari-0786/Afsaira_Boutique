import { Color, NoBlending, PlaneGeometry, ShaderMaterial, Vector2, Vector3 } from "three";
import { palette } from "@/shared/palette";

/**
 * Silk, drawn rather than photographed: a fine mesh that hangs in space and is
 * lifted by slow, broad waves. On top of these run the narrow folds that make
 * cloth look like cloth, and the light finds their edges.
 */
const folds = /* glsl */ `
  uniform float uTime;
  uniform float uStir;
  uniform vec2 uPoint;

  // A fold: a wide, rounded valley that rises to a narrow crest
  float fold(float x) { return 1.0 - sqrt(pow(sin(x), 2.0) + 0.012); }

  float broad(vec2 p) {
    float t = uTime;
    return 0.60 * sin(p.x * 1.05 + p.y * 0.55 + t * 0.22 + 0.9 * sin(p.y * 0.8 - t * 0.13))
         + 0.34 * sin(p.x * 1.9 - p.y * 1.15 - t * 0.17 + 1.1 * sin(p.x * 0.7 + t * 0.09));
  }

  float cloth(vec2 p) {
    float t = uTime;
    // Where the mouse is, the silk gives way a little
    float touch = exp(-dot(p - uPoint, p - uPoint) * 1.1) * uStir;
    vec2 q = p + vec2(0.45 * sin(p.y * 0.9 + t * 0.12), 0.35 * sin(p.x * 0.75 - t * 0.1));
    float along = q.x * 1.15 + q.y * 0.62;
    float h = broad(p);
    // Folds gather in some places and lie flat in others
    float gather = 0.55 + 0.45 * sin(q.x * 0.9 - q.y * 0.5 + t * 0.07);
    h += 0.46 * fold(along * 1.55 + 1.2 * sin(q.y * 0.75 + t * 0.14) + touch * 0.8);
    h += 0.22 * gather * fold(along * 3.3 - q.y * 0.9 + 1.4 * sin(q.x * 0.8 - t * 0.11) + touch * 1.4);
    h += 0.085 * gather * fold(along * 6.4 + q.y * 1.7 + 1.8 * sin(q.x * 1.2 + t * 0.13));
    h += 0.02 * sin(along * 13.0 - q.y * 3.0 + 2.2 * sin(q.x * 1.6 + t * 0.2));
    return h - touch * 0.35;
  }
`;

const vertexShader = /* glsl */ `
  ${folds}
  uniform float uAspect;
  varying vec2 vPlace;

  void main() {
    // The sheet is wider than the screen, so no edge is ever seen
    vec2 place = vec2(position.x * 2.6 * uAspect, position.y * 2.8);
    vPlace = place;
    float z = broad(place) * 0.16;
    // Leaning away at the top, like cloth thrown over a table
    float y = place.y * 0.92;
    z -= (place.y + 0.4) * 0.34;
    float near = 2.6 / (2.6 - z);
    gl_Position = vec4((place.x + uPoint.x * z * 0.05) * near / uAspect, y * near, 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  ${folds}
  uniform vec3 uDeep;
  uniform vec3 uSilk;
  uniform vec3 uShine;
  uniform vec3 uLight;
  varying vec2 vPlace;

  void main() {
    vec2 e = vec2(0.012, 0.0);
    float h = cloth(vPlace);
    vec2 slope = vec2(cloth(vPlace + e.xy) - h, cloth(vPlace + e.yx) - h) / e.x;
    vec3 N = normalize(vec3(-slope * 0.8, 1.0));

    vec3 L = normalize(uLight);
    vec3 V = vec3(0.0, 0.0, 1.0);
    vec3 H = normalize(L + V);
    float light = clamp(dot(N, L) * 0.5 + 0.5, 0.0, 1.0);
    // Threads run one way, so the shine is drawn out across them
    vec3 T = normalize(vec3(0.88, 0.47, 0.0) - N * dot(N, vec3(0.88, 0.47, 0.0)));
    float th = dot(T, H);
    float shine = pow(sqrt(max(0.0, 1.0 - th * th)), 52.0) * smoothstep(0.3, 0.9, light);
    float edge = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.4);

    vec3 colour = mix(uDeep, uSilk, pow(light, 2.1) * 1.25);
    colour *= 0.62 + 0.42 * smoothstep(-0.9, 0.9, h);
    colour += uShine * (shine * 0.42 + edge * 0.05);
    // Deep in a fold the cloth shades itself
    colour *= mix(0.5, 1.0, smoothstep(-0.55, 0.25, h - broad(vPlace) * 0.7));
    // A grain finer than the eye follows, which also keeps the dark tones from banding
    float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    gl_FragColor = vec4(colour + grain * 0.012, 1.0);
  }
`;

/** The numbers go to the screen exactly as they stand in the palette. */
const ink = (hex: string, scale = 1) => new Color().setStyle(hex, "").multiplyScalar(scale);

type Moment = { step: number; stir: number; x: number; y: number; aspect: number };

export function makeSilk() {
  const geometry = new PlaneGeometry(1, 1, 96, 64);
  const uniforms = {
    uTime: { value: 20 }, uStir: { value: 0 }, uPoint: { value: new Vector2() }, uAspect: { value: 1.8 },
    uDeep: { value: ink(palette.wine, 0.42) }, uSilk: { value: ink(palette.wine, 1.75) }, uShine: { value: ink(palette.champagne) }, uLight: { value: new Vector3(0.45, 0.6, 0.75) },
  };
  const material = new ShaderMaterial({ vertexShader, fragmentShader, uniforms, blending: NoBlending, depthTest: false, depthWrite: false });
  return {
    geometry, material,
    draw({ step, stir, x, y, aspect }: Moment) {
      uniforms.uTime.value += step * (1 + stir * 0.9);
      uniforms.uStir.value = stir;
      uniforms.uPoint.value.set(x * aspect, y);
      uniforms.uAspect.value = aspect;
      uniforms.uLight.value.set(0.45 + x * 0.35, 0.6 + y * 0.2, 0.75);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
