import { DoubleSide, LinearFilter, LinearMipmapLinearFilter, NoBlending, NoColorSpace, PlaneGeometry, ShaderMaterial, Texture, Vector2 } from "three";

/**
 * Where the cloth hangs in a photograph, as nine heights from the left edge to
 * the right. 0 is the top of the picture and 1 the bottom.
 */
export type ClothShape = { top: number[]; hem: number[] };

/**
 * A real photograph whose cloth moves. The picture is laid over a fine 3D mesh:
 * between `top`, where the cloth is held, and `hem`, where it hangs free, folds
 * travel through the mesh and the light follows them. Everything else, the
 * person above all, stays exactly as photographed. With uAmount at 0 the result
 * is the photograph itself, so it can take the place of the still unnoticed.
 */
const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uAmount;
  uniform float uGust;
  uniform float uAspect;
  uniform vec2 uLook;
  uniform float uTop[9];
  uniform float uHem[9];

  varying vec2 vUv;
  varying vec3 vNormalW;
  varying float vHang;

  float along(float line[9], float u) {
    float x = clamp(u, 0.0, 1.0) * 8.0;
    int i = int(min(floor(x), 7.0));
    float t = x - float(i);
    float a = line[max(i - 1, 0)], b = line[i], c = line[i + 1], d = line[min(i + 2, 8)];
    return b + 0.5 * t * (c - a + t * (2.0*a - 5.0*b + 4.0*c - d + t * (3.0*(b - c) + d - a)));
  }

  // 0 where the cloth is held, 1 at the hem
  float hang(vec2 p) {
    float top = along(uTop, p.x);
    return clamp((p.y - top) / (along(uHem, p.x) - top), 0.0, 1.08);
  }

  // Photograph position (0..1, y down) to a place in space, one unit wide
  vec3 cloth(vec2 p) {
    float h = hang(p);
    float free = h * h * (2.2 - 1.2 * h);
    // Two people hold the ends, so the middle moves most
    float held = mix(0.3, 1.0, smoothstep(0.0, 0.22, p.x) * smoothstep(1.0, 0.8, p.x));
    float amount = uAmount * free * held * (1.0 + uGust);
    float t = uTime;

    float billow = sin(p.x * 5.4 - t * 0.62 + h * 1.3) + 0.45 * sin(p.x * 9.1 + t * 0.41 - h * 0.8);
    float bend = 1.1 * sin(p.x * 4.3 + t * 0.33) + 0.55 * h * sin(t * 0.47 + p.x * 7.0);
    float fold = sin(p.x * 24.0 - t * 0.95 + bend * 1.6);
    fold += 0.5 * sin(p.x * 41.0 - t * 1.25 - bend * 2.1 + h * 1.4);

    vec3 pos = vec3(p.x - 0.5, (0.5 - p.y) * uAspect, 0.0);
    pos.z = amount * (0.036 * (billow + 1.2) + 0.0085 * fold);
    pos.x += amount * (0.0065 * sin(t * 0.52 + p.x * 3.0 + h) + 0.0022 * cos(p.x * 24.0 - t * 0.95 + bend * 1.6));
    pos.y += amount * 0.0085 * (billow + 0.4 * sin(p.x * 13.0 - t * 0.9));
    return pos;
  }

  void main() {
    vUv = uv;
    vec2 p = vec2(uv.x, 1.0 - uv.y);
    vec3 pos = cloth(p);
    vec2 e = vec2(0.003, 0.0);
    vec3 du = cloth(p + e.xy) - cloth(p - e.xy);
    vec3 dv = cloth(p + e.yx) - cloth(p - e.yx);
    vNormalW = normalize(cross(dv, du));
    vHang = hang(p);
    // Looking straight on from 2.6 picture widths away. uLook moves the eye.
    float near = 2.6 / (2.6 - pos.z);
    vec2 seen = pos.xy * near - uLook * pos.z;
    gl_Position = vec4(seen.x * 2.0, seen.y * 2.0 / uAspect, 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uPhoto;
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vNormalW;
  varying float vHang;

  void main() {
    vec4 photo = texture2D(uPhoto, vUv);
    vec3 N = normalize(vNormalW);
    vec3 colour = photo.rgb;

    // The studio light stands high on the right, as in the photograph
    vec3 L = normalize(vec3(0.62, 0.42, 0.66));
    vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
    float cloth = smoothstep(0.02, 0.3, vHang);
    float light = max(dot(N, L), 0.0) / L.z;
    colour *= mix(1.0, clamp(pow(light, 1.7), 0.35, 1.9), cloth);

    // Silk shines along the crest of a fold, in its own colour
    float shine = pow(max(dot(N, H), 0.0), 22.0) - pow(H.z, 22.0);
    colour += vec3(0.46, 0.10, 0.20) * max(shine, 0.0) * cloth * photo.a * 0.5;

    // Sequins catch the light one after another as the cloth turns
    float bright = smoothstep(0.42, 0.75, max(photo.r, photo.b)) * cloth;
    vec2 cell = floor(vUv * vec2(150.0, 156.0));
    float phase = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453) * 6.2832;
    colour *= 1.0 + bright * 1.3 * pow(0.5 + 0.5 * sin(uTime * 1.6 + phase + N.x * 14.0), 5.0) * min(length(N.xy) * 9.0, 1.0);

    gl_FragColor = vec4(min(colour, vec3(photo.a)), photo.a);
  }
`;

export function drapePhoto(image: HTMLImageElement, shape: ClothShape, segments: [number, number]) {
  const photo = new Texture(image);
  // The numbers go to the screen as they are in the file, like an ordinary picture
  photo.colorSpace = NoColorSpace;
  photo.premultiplyAlpha = true;
  photo.minFilter = LinearMipmapLinearFilter;
  photo.magFilter = LinearFilter;
  photo.anisotropy = 4;
  photo.needsUpdate = true;

  const geometry = new PlaneGeometry(1, 1, ...segments);
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uPhoto: { value: photo },
      uTime: { value: 0 },
      uAmount: { value: 0 },
      uGust: { value: 0 },
      uLook: { value: new Vector2() },
      uAspect: { value: image.naturalHeight / image.naturalWidth },
      uTop: { value: shape.top },
      uHem: { value: shape.hem },
    },
    side: DoubleSide,
    blending: NoBlending,
    depthTest: false,
    depthWrite: false,
  });

  return {
    geometry,
    material,
    dispose() {
      photo.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}
