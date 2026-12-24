import * as THREE from 'three';

export interface SkinTextureSet {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

export interface FingerSpec {
  id: 'thumb' | 'index' | 'middle' | 'ring' | 'pinky';
  basePos: readonly [number, number, number];
  baseRot: readonly [number, number, number];
  length: number;
  radius: number;
  curlX: number;
  nailWidthScale: number;
  nailLengthScale: number;
  hasFloralAccent: boolean;
}

const TEXTURE_SIZE = 256;
const TAU = 2 * Math.PI;

function hash(x: number, y: number, seed: number): number {
  let value =
    Math.imul(x + 1, 0x9e3779b1) ^
    Math.imul(y + 1, 0x85ebca77) ^
    Math.imul(seed, 0xc2b2ae3d);
  value = Math.imul(value ^ (value >>> 16), 0x7feb352d);
  value = Math.imul(value ^ (value >>> 15), 0x846ca68b);
  return ((value ^ (value >>> 16)) >>> 0) / 0x100000000;
}

function mix(a: number, b: number, amount: number): number {
  return a + (b - a) * amount;
}

function smooth(value: number): number {
  return value * value * (3 - 2 * value);
}

function periodicNoise(
  u: number,
  v: number,
  columns: number,
  rows: number,
  seed: number,
): number {
  const x = u * columns;
  const y = v * rows;
  const column = Math.floor(x);
  const row = Math.floor(y);
  const nextColumn = (column + 1) % columns;
  const horizontal = smooth(x - column);
  const vertical = smooth(y - row);

  return (
    mix(
      mix(hash(column, row, seed), hash(nextColumn, row, seed), horizontal),
      mix(
        hash(column, row + 1, seed),
        hash(nextColumn, row + 1, seed),
        horizontal,
      ),
      vertical,
    ) *
      2 -
    1
  );
}

function band(height: number, center: number, width: number): number {
  const distance = (height - center) / width;
  return Math.exp(-0.5 * distance * distance);
}

function createTextureCanvas(textureSize: number) {
  const canvas = document.createElement('canvas');
  canvas.width = textureSize;
  canvas.height = textureSize;

  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('Skin textures require a 2D canvas context.');
  }

  return {
    canvas,
    context,
    pixels: context.createImageData(textureSize, textureSize),
  };
}

function toTexture(
  surface: ReturnType<typeof createTextureCanvas>,
  colorSpace: THREE.ColorSpace,
): THREE.CanvasTexture {
  surface.context.putImageData(surface.pixels, 0, 0);

  const texture = new THREE.CanvasTexture(surface.canvas);
  texture.colorSpace = colorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

function writeGray(
  data: Uint8ClampedArray,
  offset: number,
  value: number,
): void {
  data[offset] = value;
  data[offset + 1] = value;
  data[offset + 2] = value;
  data[offset + 3] = 255;
}

export function createSkinTextures(textureSize = TEXTURE_SIZE): SkinTextureSet {
  const color = createTextureCanvas(textureSize);
  const bump = createTextureCanvas(textureSize);
  const roughness = createTextureCanvas(textureSize);

  // These terms depend only on the column, not on the height of the finger.
  const columns = Array.from({ length: textureSize }, (_, x) => {
    const u = (x + 0.5) / textureSize;
    const angle = TAU * u;
    return {
      u,
      creaseWarp: 0.006 * Math.sin(angle) + 0.004 * Math.sin(2 * angle + 0.8),
      tipOffset: 0.008 * Math.cos(angle),
      creaseBase: 0.74 + 0.22 * Math.cos(angle - 0.35),
    };
  });

  for (let y = 0; y < textureSize; y += 1) {
    const v = 1 - (y + 0.5) / textureSize;
    const baseShadow = band(v, 0.02, 0.11);

    for (let x = 0; x < textureSize; x += 1) {
      const { u, creaseWarp, tipOffset, creaseBase } = columns[x];
      const offset = (y * textureSize + x) * 4;
      const mottling = periodicNoise(u, v, 7, 10, 11);
      const warmth = periodicNoise(u, v, 15, 19, 23);
      const grain = periodicNoise(u, v, 101, 157, 41);
      const pixelGrain = hash(x, y, 53) * 2 - 1;
      const pores = Math.max(0, -grain - 0.35) ** 2;

      const pipHeight = v + creaseWarp;
      const dipHeight = v - creaseWarp * 0.75;
      const pip = band(pipHeight, 0.38, 0.052);
      const dip = band(dipHeight, 0.68, 0.041);
      const tip = band(v + tipOffset, 0.92, 0.075);
      const blush =
        (0.68 * pip + 0.54 * dip + 1.05 * tip) * (1 + 0.22 * mottling);
      const luminance = 3.4 * mottling + 1.2 * grain + 0.55 * pixelGrain;

      color.pixels.data[offset] =
        226 + luminance + 4.2 * warmth + 7 * blush - 7 * baseShadow;
      color.pixels.data[offset + 1] =
        179 + luminance - 2.1 * warmth - 8.5 * blush - 11 * baseShadow;
      color.pixels.data[offset + 2] =
        158 + luminance - 2.8 * warmth - 3 * blush - 12 * baseShadow;
      color.pixels.data[offset + 3] = 255;

      const creaseStrength = creaseBase + 0.08 * mottling;
      const creases =
        12 * band(pipHeight, 0.38, 0.005) +
        5 * band(pipHeight, 0.396, 0.0055) +
        9 * band(dipHeight, 0.68, 0.0045) +
        4 * band(dipHeight, 0.694, 0.005);
      const poreRelief =
        (1 - 0.25 * tip) * (4.2 * grain + 1.4 * pixelGrain - 18 * pores);
      writeGray(
        bump.pixels.data,
        offset,
        128 + poreRelief - creaseStrength * creases,
      );

      const roughnessValue =
        148 +
        9 * pip +
        7 * dip -
        13 * tip +
        9 * mottling +
        5 * warmth +
        2 * grain;
      writeGray(
        roughness.pixels.data,
        offset,
        Math.max(125, Math.min(175, roughnessValue)),
      );
    }
  }

  const colorMap = toTexture(color, THREE.SRGBColorSpace);
  const bumpMap = toTexture(bump, THREE.NoColorSpace);
  const roughnessMap = toTexture(roughness, THREE.NoColorSpace);

  return {
    colorMap,
    bumpMap,
    roughnessMap,
    dispose: () => {
      colorMap.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

export const FINGER_SPECS: readonly FingerSpec[] = [
  {
    id: 'thumb',
    basePos: [-0.92, -0.8, 0.24],
    baseRot: [-0.22, 0.54, 0.38],
    length: 1.46,
    radius: 0.3,
    curlX: 0.3,
    nailWidthScale: 1.22,
    nailLengthScale: 0.86,
    hasFloralAccent: false,
  },
  {
    id: 'index',
    basePos: [-0.58, -0.06, 0.08],
    baseRot: [-0.14, 0.08, -0.055],
    length: 2.08,
    radius: 0.244,
    curlX: 0.38,
    nailWidthScale: 0.94,
    nailLengthScale: 0.96,
    hasFloralAccent: false,
  },
  {
    id: 'middle',
    basePos: [-0.04, 0.04, 0.04],
    baseRot: [-0.1, 0.02, -0.01],
    length: 2.34,
    radius: 0.254,
    curlX: 0.34,
    nailWidthScale: 1.04,
    nailLengthScale: 1.04,
    hasFloralAccent: true,
  },
  {
    id: 'ring',
    basePos: [0.5, -0.08, -0.01],
    baseRot: [-0.16, -0.07, 0.05],
    length: 2.16,
    radius: 0.236,
    curlX: 0.44,
    nailWidthScale: 0.92,
    nailLengthScale: 0.98,
    hasFloralAccent: true,
  },
  {
    id: 'pinky',
    basePos: [0.98, -0.32, -0.08],
    baseRot: [-0.24, -0.15, 0.11],
    length: 1.72,
    radius: 0.204,
    curlX: 0.54,
    nailWidthScale: 0.74,
    nailLengthScale: 0.78,
    hasFloralAccent: false,
  },
];
