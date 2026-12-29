import { AdditiveBlending, CircleGeometry, Color, InstancedBufferAttribute, InstancedBufferGeometry, ShaderMaterial, Vector2 } from "three";
import { palette } from "@/shared/palette";

/** Loose sequins drifting through the evening light. Each is a small disc that turns, and flashes when it catches the light. */
const vertexShader = /* glsl */ `
  attribute vec3 aPlace;
  attribute vec4 aSeed;
  uniform float uTime;
  uniform float uAspect;
  uniform vec2 uPoint;
  varying vec3 vNormal;
  varying vec2 vDisc;
  varying float vNear;

  mat3 turn(float a, float b) {
    float ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b);
    return mat3(cb, 0.0, -sb, sa * sb, ca, sa * cb, ca * sb, -sa, ca * cb);
  }

  void main() {
    float depth = aPlace.z;
    float t = uTime * (0.35 + aSeed.x * 0.65);
    vec2 place = aPlace.xy;
    place.y = 1.15 - mod(1.15 - place.y + t * 0.055 * (0.5 + depth), 2.3);
    place.x += 0.05 * sin(t * 0.7 + aSeed.y * 6.28);
    // Near ones answer the mouse more than far ones
    place += uPoint * depth * 0.07;
    mat3 m = turn(t * (0.8 + aSeed.z) + aSeed.y * 6.28, t * (0.5 + aSeed.w) + aSeed.x * 6.28);
    vec3 corner = m * position;
    vNormal = m * vec3(0.0, 0.0, 1.0);
    vDisc = position.xy;
    vNear = depth;
    float size = mix(0.0035, 0.0125, depth * depth) * (0.7 + aSeed.w * 0.6);
    gl_Position = vec4(place.x + corner.x * size / uAspect, place.y + corner.y * size, 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uGold;
  uniform vec3 uLight;
  varying vec3 vNormal;
  varying vec2 vDisc;
  varying float vNear;

  void main() {
    float edge = length(vDisc);
    // A sequin has a hole for the thread
    float hole = smoothstep(0.16, 0.24, edge);
    float shine = abs(dot(normalize(vNormal), normalize(vec3(0.35, 0.5, 0.8))));
    float flash = pow(shine, 9.0);
    vec3 colour = uGold * (0.3 + 0.7 * shine) + uLight * flash * 1.3;
    float alpha = hole * (0.3 + 0.7 * flash) * mix(0.55, 1.0, vNear);
    gl_FragColor = vec4(colour, alpha);
    #include <colorspace_fragment>
  }
`;

export function makeSequins(count: number) {
  const disc = new CircleGeometry(1, 14);
  const geometry = new InstancedBufferGeometry();
  geometry.index = disc.index;
  geometry.setAttribute("position", disc.getAttribute("position"));
  const random = Math.random;
  geometry.setAttribute("aPlace", new InstancedBufferAttribute(Float32Array.from({ length: count * 3 }, (_, i) => (i % 3 === 2 ? random() : random() * 2.3 - 1.15)), 3));
  geometry.setAttribute("aSeed", new InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, random), 4));
  geometry.instanceCount = count;
  const uniforms = { uTime: { value: random() * 60 }, uAspect: { value: 1 }, uPoint: { value: new Vector2() }, uGold: { value: new Color(palette.champagne) }, uLight: { value: new Color(palette.ivory) } };
  const material = new ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending, side: 2 });
  return {
    geometry, material,
    draw(step: number, x: number, y: number, aspect: number) {
      uniforms.uTime.value += step;
      uniforms.uPoint.value.set(x, y);
      uniforms.uAspect.value = aspect;
    },
    dispose() {
      disc.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}
