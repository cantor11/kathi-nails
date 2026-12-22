import { useEffect, useRef, useState, type PropsWithChildren } from 'react';
import * as THREE from 'three';
import { getLenis } from '@/lib/smoothScroll';
import { loadRiggedHand } from './nail-studio-rig';
import type { NailMount, RiggedHand } from './nail-studio-rig';
import { createSkinTextures } from './nail-studio-skin';
import type {
  NailFinishId,
  NailLengthId,
  NailShapeId,
  NailStudio3DProps,
} from './nail-studio-types';

const LENGTH = {
  short: 0.0175,
  medium: 0.0228,
  long: 0.029,
  extralong: 0.0365,
} as const satisfies Record<NailLengthId, number>;
const DEFAULT_ORBIT_X = 0.14;
const DEFAULT_ORBIT_Y = -0.14;
const DEFAULT_TILT_Z = -0.05;
const FLORAL_POSITION = 0.48;
const { clamp, damp, lerp, smoothstep } = THREE.MathUtils;

const PROFILE = {
  almond: { tipWidth: 0.44, exponent: 1.85 },
  oval: { tipWidth: 0.8, exponent: 2.15 },
  coffin: { tipWidth: 0.56, exponent: 6.2 },
  square: { tipWidth: 0.96, exponent: 7 },
} as const;

function crown(x: number, v: number): number {
  return 0.00145 * (1 - (2 * x) ** 2) + 0.00028 * Math.sin(Math.PI * v);
}

function detectDeviceTier() {
  if (typeof window === 'undefined') {
    return { lowEnd: false, coarse: false };
  }
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const cores = navigator.hardwareConcurrency ?? 8;
  const memory =
    (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const lowEnd =
    cores <= 4 || memory <= 4 || (coarse && window.innerWidth <= 768);
  return { lowEnd, coarse };
}

function nailSurface(
  shape: NailShapeId,
  length: NailLengthId,
  lowEnd = false,
): THREE.BufferGeometry {
  const rows = lowEnd ? 26 : 36;
  const columns = lowEnd ? 20 : 28;
  const stride = columns + 1;
  const faceVertexCount = (rows + 1) * stride;
  const span = LENGTH[length];
  const profile = PROFILE[shape];
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const outline: { x: number; v: number }[] = [];

  function vertex(x: number, v: number, z: number, shade: number) {
    const index = positions.length / 3;
    positions.push(x, v * span, z);
    uvs.push(x + 0.5, v);
    colors.push(shade, shade, shade);
    return index;
  }

  function bevelVertex(
    point: { x: number; v: number },
    angle: number,
    shade: number,
  ) {
    const halfThickness = lerp(0.00042, 0.00088, point.v) / 2;
    const inset = halfThickness * (1 - Math.sin(angle));
    const x = point.x * (1 - (2 * inset) / 0.012);
    const v = 0.5 + (point.v - 0.5) * (1 - (2 * inset) / span);
    return vertex(
      x,
      v,
      crown(x, v) - halfThickness * (1 - Math.cos(angle)),
      shade,
    );
  }

  for (let row = 0; row <= rows; row++) {
    const b = (2 * row) / rows - 1;
    for (let column = 0; column <= columns; column++) {
      const a = (2 * column) / columns - 1;
      const dx = a * Math.sqrt(1 - b * b * 0.5);
      const dy = b * Math.sqrt(1 - a * a * 0.5);
      const exponent = lerp(2.4, profile.exponent, smoothstep(dy, -0.3, 0.65));
      const norm =
        (Math.abs(dx) ** exponent + Math.abs(dy) ** exponent) ** (1 / exponent);
      const radial = norm > 0 ? Math.hypot(dx, dy) / norm : 1;
      const v = clamp((dy * radial + 1) / 2, 0, 1);
      const width =
        lerp(0.88, 1, smoothstep(v, 0, 0.33)) *
        lerp(1, profile.tipWidth, smoothstep(v, 0.44, 1));
      outline.push({ x: clamp(dx * radial * width * 0.5, -0.5, 0.5), v });
    }
  }

  for (const underside of [false, true]) {
    for (const point of outline) {
      bevelVertex(point, underside ? Math.PI : 0, underside ? 0.92 : 1);
    }
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const i = row * stride + column + (underside ? faceVertexCount : 0);
        const j = i + stride;
        if (underside) indices.push(i, j, i + 1, i + 1, j, j + 1);
        else indices.push(i, i + 1, j, i + 1, j + 1, j);
      }
    }
  }

  const perimeter: number[] = [];
  for (let column = 0; column < columns; column++) perimeter.push(column);
  for (let row = 0; row < rows; row++) perimeter.push(row * stride + columns);
  for (let column = columns; column > 0; column--) {
    perimeter.push(rows * stride + column);
  }
  for (let row = rows; row > 0; row--) perimeter.push(row * stride);

  let previous = perimeter;
  const bevelSteps = lowEnd ? 6 : 8;
  for (let step = 1; step <= bevelSteps; step++) {
    const fraction = step / bevelSteps;
    const ring = perimeter.map((i) =>
      step === bevelSteps
        ? i + faceVertexCount
        : bevelVertex(outline[i], Math.PI * fraction, lerp(1, 0.92, fraction)),
    );
    for (let k = 0; k < perimeter.length; k++) {
      const next = (k + 1) % perimeter.length;
      indices.push(
        previous[k],
        ring[k],
        previous[next],
        previous[next],
        ring[k],
        ring[next],
      );
    }
    previous = ring;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function finishTexture(
  finish: NailFinishId,
  tint: THREE.Color,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  const size = 256;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('A 2D canvas is required for nail finishes.');

  const base = tint.clone();
  if (finish === 'chrome-oro') base.lerp(new THREE.Color('#f0cb88'), 0.42);
  if (finish === 'french') base.lerp(new THREE.Color('#e5a8bc'), 0.45);
  ctx.fillStyle = base.getStyle();
  ctx.fillRect(0, 0, size, size);

  if (finish === 'cat-eye') {
    const band = ctx.createLinearGradient(20, 48, 236, 208);
    band.addColorStop(0, 'rgba(34,18,42,0.42)');
    band.addColorStop(0.35, 'rgba(69,40,78,0.20)');
    band.addColorStop(0.46, 'rgba(255,218,246,0.34)');
    band.addColorStop(0.52, 'rgba(255,244,254,0.92)');
    band.addColorStop(0.59, 'rgba(255,218,246,0.28)');
    band.addColorStop(1, 'rgba(34,18,42,0.42)');
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, size, size);
  } else if (finish === 'chrome-oro') {
    const sheen = ctx.createLinearGradient(0, 24, size, size - 24);
    sheen.addColorStop(0, 'rgba(255,244,218,0.08)');
    sheen.addColorStop(0.42, 'rgba(255,248,228,0.48)');
    sheen.addColorStop(0.56, 'rgba(232,188,118,0.16)');
    sheen.addColorStop(1, 'rgba(255,242,212,0.22)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, size, size);
  } else if (finish === 'french') {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(size, 0);
    ctx.lineTo(size, 96);
    ctx.quadraticCurveTo(size / 2, 28, 0, 96);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, 97);
    ctx.quadraticCurveTo(size / 2, 30, size, 97);
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(155, 78, 108, 0.24)';
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(size / 2, size);
  ctx.scale(size * 0.46, size * 0.105);
  const lunula = ctx.createRadialGradient(0, 0.12, 0, 0, 0.12, 1);
  lunula.addColorStop(0, 'rgba(248,218,209,0.35)');
  lunula.addColorStop(0.64, 'rgba(248,218,209,0.17)');
  lunula.addColorStop(1, 'rgba(248,218,209,0)');
  ctx.fillStyle = lunula;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function bakeStudio(renderer: THREE.WebGLRenderer, size: number): THREE.WebGLRenderTarget {
  const studio = new THREE.Scene();
  studio.background = new THREE.Color('#423039');
  const pmrem = new THREE.PMREMGenerator(renderer);
  const plane = new THREE.PlaneGeometry();
  const materials: THREE.MeshBasicMaterial[] = [];
  const panels = [
    { at: [-3, 2, 4], size: [2.5, 7], color: '#fff1e3', intensity: 5 },
    { at: [3, 1, 3], size: [0.65, 6], color: '#fff7fb', intensity: 4 },
    { at: [0, 5, 0.5], size: [6, 2], color: '#fff4ea', intensity: 3 },
    { at: [2, 2, -4], size: [3, 5], color: '#ef9fb9', intensity: 2 },
  ] as const;

  try {
    for (const { at, size, color, intensity } of panels) {
      const material = new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(intensity),
      });
      materials.push(material);
      const panel = new THREE.Mesh(plane, material);
      panel.position.set(at[0], at[1], at[2]);
      panel.scale.set(size[0], size[1], 1);
      panel.lookAt(0, 0, 0);
      studio.add(panel);
    }
    return pmrem.fromScene(studio, 0.04, 0.1, 100, { size });
  } finally {
    plane.dispose();
    materials.forEach((material) => material.dispose());
    pmrem.dispose();
  }
}

function createFlower(
  geometry: THREE.BufferGeometry,
  petalMaterial: THREE.Material,
  gold: THREE.Material,
) {
  const flower = new THREE.Group();
  flower.visible = false;

  for (let j = 0; j < 5; j++) {
    const angle = (j * Math.PI * 2) / 5;
    const petal = new THREE.Mesh(geometry, petalMaterial);
    petal.position.set(
      0.0013 * Math.cos(angle),
      0.0013 * Math.sin(angle),
      0.0001,
    );
    petal.rotation.z = angle;
    petal.scale.set(0.00112, 0.00060, 0.00030);
    flower.add(petal);
  }

  const center = new THREE.Mesh(geometry, gold);
  center.position.z = 0.00027;
  center.scale.set(0.00042, 0.00042, 0.00027);
  flower.add(center);

  for (let j = 0; j < 3; j++) {
    const bead = new THREE.Mesh(geometry, gold);
    bead.position.set(0.0008 + j * 0.00048, -0.0018 - j * 0.00035, 0.00008);
    bead.scale.setScalar(0.00018 - j * 0.000025);
    flower.add(bead);
  }

  return flower;
}

type Point = { x: number; y: number };

function bindOrbit(
  canvas: HTMLCanvasElement,
  rotate: (dx: number, dy: number) => void,
  onInteract: () => void,
) {
  const listeners = new AbortController();
  const options = { passive: false, signal: listeners.signal };
  const pointers = new Map<number, Point>();
  let touchCount = 0;
  let touchPoint: Point | undefined;
  let touchId: number | undefined;
  let distance = 0;
  let multiplier = 1;
  let locked = false;

  function syncLock() {
    const active = pointers.size > 0 || touchCount > 0;
    if (active === locked) return;
    locked = active;
    if (active) getLenis()?.stop();
    else getLenis()?.start();
  }

  function pinch(next: number) {
    if (next > 0 && distance > 0) {
      multiplier = clamp((multiplier * next) / distance, 0.72, 1.85);
      onInteract();
    }
    distance = next;
  }

  function handleWheel(event: WheelEvent) {
    if (event.cancelable) event.preventDefault();
    event.stopPropagation();
    const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
    const step = clamp(-delta * 0.0014, -0.18, 0.18);
    multiplier = clamp(multiplier * (1 + step), 0.72, 1.85);
    onInteract();
  }

  canvas.addEventListener('wheel', handleWheel, options);

  function pointerDistance() {
    const [a, b] = pointers.values();
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }

  canvas.addEventListener(
    'pointerdown',
    (event) => {
      if (
        event.pointerType !== 'touch' &&
        (!event.isPrimary || event.button !== 0)
      ) {
        return;
      }
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      syncLock();
      canvas.setPointerCapture(event.pointerId);
      if (!touchCount) distance = pointerDistance();
    },
    options,
  );

  canvas.addEventListener(
    'pointermove',
    (event) => {
      const point = pointers.get(event.pointerId);
      if (!point) return;
      const dx = event.clientX - point.x;
      const dy = event.clientY - point.y;
      point.x = event.clientX;
      point.y = event.clientY;
      if (touchCount) return;
      if (pointers.size === 1) rotate(dx, dy);
      else if (pointers.size === 2) pinch(pointerDistance());
    },
    options,
  );

  function endPointer(event: PointerEvent) {
    if (!pointers.delete(event.pointerId)) return;
    if (!touchCount) distance = pointerDistance();
    syncLock();
  }

  canvas.addEventListener('pointerup', endPointer, options);
  canvas.addEventListener('pointercancel', endPointer, options);
  canvas.addEventListener('lostpointercapture', endPointer, options);

  function trackTouches(event: TouchEvent) {
    const touches = event.targetTouches;
    const moving = event.type === 'touchmove';
    if (moving && !touchCount && !touches.length) return;
    if (event.cancelable) event.preventDefault();
    event.stopPropagation();
    touchCount = touches.length;
    syncLock();

    const a = touches.item(0);
    const b = touches.item(1);
    if (a && b && touchCount === 2) {
      const next = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (moving) pinch(next);
      else distance = next;
    } else {
      distance = 0;
    }

    if (a && touchCount === 1) {
      if (moving && touchPoint && touchId === a.identifier) {
        rotate(a.clientX - touchPoint.x, a.clientY - touchPoint.y);
      }
      touchPoint = { x: a.clientX, y: a.clientY };
      touchId = a.identifier;
    } else {
      touchPoint = undefined;
      touchId = undefined;
    }
  }

  canvas.addEventListener('touchstart', trackTouches, options);
  canvas.addEventListener('touchmove', trackTouches, options);
  canvas.addEventListener('touchend', trackTouches, options);
  canvas.addEventListener('touchcancel', trackTouches, options);

  function release() {
    for (const id of pointers.keys()) {
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    }
    pointers.clear();
    touchCount = 0;
    touchPoint = undefined;
    touchId = undefined;
    distance = 0;
    syncLock();
  }

  window.addEventListener('blur', release, options);

  return {
    get multiplier() {
      return multiplier;
    },
    reset() {
      multiplier = 1;
      distance = 0;
    },
    dispose() {
      listeners.abort();
      release();
    },
  };
}

type Studio = {
  update: (props: NailStudio3DProps) => void;
  dispose: () => void;
};

type StudioNail = {
  mount: NailMount;
  nail: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;
  flower?: THREE.Group;
};

function mountStudio(
  canvas: HTMLCanvasElement,
  onContextLost: () => void,
  onFirstRender: () => void,
): Studio {
  const { lowEnd, coarse } = detectDeviceTier();
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: lowEnd ? 'default' : 'high-performance',
  });
  const resources = new Set<
    THREE.BufferGeometry | THREE.Material | THREE.WebGLRenderTarget
  >();
  function own<
    T extends THREE.BufferGeometry | THREE.Material | THREE.WebGLRenderTarget,
  >(value: T): T {
    resources.add(value);
    return value;
  }

  let disposed = false;
  let frame = 0;
  let texture: THREE.CanvasTexture | undefined;
  let skinTextures: ReturnType<typeof createSkinTextures> | undefined;
  let riggedHand: RiggedHand | undefined;
  let controls: ReturnType<typeof bindOrbit> | undefined;
  let observer: IntersectionObserver | undefined;
  let resizeObserver: ResizeObserver | undefined;
  const nails: StudioNail[] = [];
  const listeners = new AbortController();

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    listeners.abort();
    controls?.dispose();
    observer?.disconnect();
    resizeObserver?.disconnect();
    for (const { nail, flower } of nails) {
      nail.removeFromParent();
      flower?.removeFromParent();
    }
    nails.length = 0;
    riggedHand?.root.removeFromParent();
    riggedHand?.dispose();
    riggedHand = undefined;
    resources.forEach((resource) => resource.dispose());
    resources.clear();
    texture?.dispose();
    skinTextures?.dispose();
    renderer.dispose();
  }

  function fail() {
    if (disposed) return;
    dispose();
    onContextLost();
  }

  try {
    const maxDpr = lowEnd ? 1.25 : coarse ? 1.5 : 1.75;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    const scene = new THREE.Scene();
    scene.environment = own(bakeStudio(renderer, lowEnd ? 128 : 256)).texture;
    scene.environmentIntensity = 0.94;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 40);
    const orbit = new THREE.Group();
    const centeredHand = new THREE.Group();
    orbit.add(centeredHand);
    scene.add(orbit);

    skinTextures = createSkinTextures(lowEnd ? 192 : 256);
    const skin = own(
      new THREE.MeshPhysicalMaterial({
        color: '#f6ddd2',
        map: skinTextures.colorMap,
        bumpMap: skinTextures.bumpMap,
        bumpScale: 0.0013,
        roughnessMap: skinTextures.roughnessMap,
        roughness: 1,
        metalness: 0.01,
        sheen: 0.58,
        sheenRoughness: 0.58,
        sheenColor: new THREE.Color('#f4b9a8'),
        clearcoat: 0.06,
        clearcoatRoughness: 0.58,
      }),
    );
    const gel = own(
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
      }),
    );
    const petalMaterial = own(
      new THREE.MeshPhysicalMaterial({
        color: '#ffe2ed',
        roughness: 0.24,
        clearcoat: 0.85,
      }),
    );
    const gold = own(
      new THREE.MeshStandardMaterial({
        color: '#e9bd66',
        metalness: 0.84,
        roughness: 0.16,
      }),
    );
    const sphere = own(new THREE.SphereGeometry(1, lowEnd ? 14 : 20, lowEnd ? 10 : 14));
    const cache = new Map<string, THREE.BufferGeometry>();

    function plate(shape: NailShapeId, length: NailLengthId) {
      const key = `${shape}-${length}`;
      let geometry = cache.get(key);
      if (!geometry) {
        geometry = own(nailSurface(shape, length, lowEnd));
        cache.set(key, geometry);
      }
      return geometry;
    }

    function updateNailGeometry(shape: NailShapeId, length: NailLengthId) {
      const geometry = plate(shape, length);
      for (const { mount, nail, flower } of nails) {
        nail.geometry = geometry;
        if (!flower) continue;

        const nailLength = LENGTH[length] * mount.lengthScale;
        flower.position.y = nailLength * FLORAL_POSITION;
        for (const detail of flower.children) {
          const v = clamp(FLORAL_POSITION + detail.position.y / nailLength, 0, 1);
          const x = detail.position.x / mount.widthMeters;
          const relief =
            detail === flower.children[5]
              ? 0.00027
              : detail.scale.x < 0.0002
                ? 0.00008
                : 0.0001;
          detail.position.z = crown(x, v) + relief;
        }
      }
    }

    const key = new THREE.DirectionalLight('#ffe8d4', 2.65);
    const rim = new THREE.DirectionalLight('#f4a3c2', 1.6);
    scene.add(
      key,
      rim,
      key.target,
      rim.target,
      new THREE.HemisphereLight('#fff0e8', '#5c3547', 1.12),
    );

    const size = new THREE.Vector3();
    const halfFovTangent = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));

    let previous: NailStudio3DProps | undefined;
    let orbitX = DEFAULT_ORBIT_X;
    let orbitY = DEFAULT_ORBIT_Y;
    let targetX = orbitX;
    let targetY = orbitY;
    let zoom = 1;
    let light = 0;
    let poseTimeRemaining = 0;
    let lastTime = 0;
    let compiled = false;
    let firstRender = true;
    let visible = typeof IntersectionObserver === 'undefined';
    let pageVisible =
      typeof document === 'undefined' || document.visibilityState === 'visible';
    let sized = false;

    controls = bindOrbit(
      canvas,
      (dx, dy) => {
        targetY += dx * 0.009;
        targetX = clamp(targetX + dy * 0.008, -1.45, 1.45);
        schedule();
      },
      schedule,
    );

    function schedule() {
      if (
        !disposed &&
        !frame &&
        (visible || firstRender) &&
        pageVisible &&
        sized &&
        previous &&
        compiled
      ) {
        frame = requestAnimationFrame(render);
      }
    }

    function render(now: number) {
      frame = 0;
      if (
        disposed ||
        (!visible && !firstRender) ||
        !pageVisible ||
        !sized ||
        !previous ||
        !riggedHand
      ) {
        return;
      }

      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.1) : 1 / 60;
      lastTime = now;
      if (poseTimeRemaining > 0) {
        riggedHand.updatePose(previous.pose, dt);
        poseTimeRemaining -= dt;
      }

      orbitX = damp(orbitX, targetX, 13, dt);
      orbitY = damp(orbitY, targetY, 13, dt);
      orbit.rotation.set(orbitX, orbitY, DEFAULT_TILT_Z);

      const targetZoom = clamp(previous.zoom, 0.78, 1.45) * (controls?.multiplier ?? 1);
      const targetLight = clamp(previous.lightAngle, -100, 100) * 0.028;
      zoom = damp(zoom, targetZoom, 10, dt);
      light = damp(light, targetLight, 9, dt);
      key.position.set(5.2 * Math.sin(light - 0.5), 3.4, 5.2 * Math.cos(light - 0.5));
      rim.position.set(4.2 * Math.sin(light + 2.1), 2.0, 4.2 * Math.cos(light + 2.1));

      const fit = Math.max(size.y, Math.hypot(size.x, size.z) / camera.aspect);
      const aimY = size.y * 0.05;
      camera.position.set(
        0,
        aimY + size.y * 0.03,
        Math.max(0.65, ((fit * 0.44) / halfFovTangent + size.z * 0.42) / zoom),
      );
      camera.lookAt(0, aimY, 0);
      renderer.render(scene, camera);
      if (firstRender) {
        firstRender = false;
        onFirstRender();
      }

      const movement = Math.max(
        Math.abs(orbitX - targetX),
        Math.abs(orbitY - targetY),
        Math.abs(zoom - targetZoom),
        Math.abs(light - targetLight),
      );
      if (movement > 0.0005 || poseTimeRemaining > 0) schedule();
      else lastTime = 0;
    }

    function resize() {
      const { clientWidth: width, clientHeight: height } = canvas;
      sized = width > 0 && height > 0;
      if (!sized) {
        lastTime = 0;
        return;
      }
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      schedule();
    }

    canvas.addEventListener(
      'webglcontextlost',
      (event) => {
        event.preventDefault();
        fail();
      },
      { signal: listeners.signal },
    );

    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(canvas);
    } else {
      window.addEventListener('resize', resize, { signal: listeners.signal });
    }
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        if (!visible) {
          cancelAnimationFrame(frame);
          frame = 0;
          lastTime = 0;
        }
        schedule();
      });
      observer.observe(canvas);
    }

    document.addEventListener(
      'visibilitychange',
      () => {
        pageVisible = document.visibilityState === 'visible';
        if (!pageVisible) {
          cancelAnimationFrame(frame);
          frame = 0;
          lastTime = 0;
        } else {
          schedule();
        }
      },
      { signal: listeners.signal },
    );
    resize();

    async function attachHand() {
      try {
        const loadedHand = await loadRiggedHand(skin);
        if (disposed) {
          loadedHand.dispose();
          return;
        }

        riggedHand = loadedHand;
        const shape = previous?.shape ?? 'almond';
        const length = previous?.length ?? 'medium';
        const geometry = plate(shape, length);
        for (const mount of loadedHand.nails) {
          const nail = new THREE.Mesh(geometry, gel);
          nail.scale.set(mount.widthMeters, mount.lengthScale, 1);
          mount.group.add(nail);

          const entry: StudioNail = { mount, nail };
          nails.push(entry);
          if (mount.hasFloralAccent) {
            const flower = createFlower(sphere, petalMaterial, gold);
            flower.visible = previous?.finish === 'relieve-floral';
            mount.group.add(flower);
            entry.flower = flower;
          }
        }
        updateNailGeometry(shape, length);

        const bounds = new THREE.Box3().setFromObject(loadedHand.root);
        if (bounds.isEmpty()) {
          throw new Error('The hand rig has no renderable bounds.');
        }
        bounds.getSize(size);
        bounds.getCenter(centeredHand.position).negate();
        centeredHand.position.y -= size.y * 0.21;
        centeredHand.add(loadedHand.root);
        if (typeof renderer.compileAsync === 'function') {
          await renderer.compileAsync(scene, camera).catch(() => {});
          if (disposed) return;
        }
        compiled = true;
        schedule();
      } catch {
        fail();
      }
    }

    void attachHand();

    return {
      dispose,
      update(props) {
        if (disposed) return;
        const { shape, length, finish, colorHex } = props;
        if (props.pose !== (previous?.pose ?? 'showcase')) {
          // At the slowest joint damping rate, one second leaves <0.04% of the motion.
          poseTimeRemaining = 1;
        }
        if (previous && props.resetSignal !== previous.resetSignal) {
          targetX = DEFAULT_ORBIT_X;
          orbitY =
            DEFAULT_ORBIT_Y +
            Math.atan2(
              Math.sin(orbitY - DEFAULT_ORBIT_Y),
              Math.cos(orbitY - DEFAULT_ORBIT_Y),
            );
          targetY = DEFAULT_ORBIT_Y;
          controls?.reset();
        }

        if (riggedHand && (previous?.shape !== shape || previous?.length !== length)) {
          updateNailGeometry(shape, length);
        }

        if (previous?.finish !== finish || previous?.colorHex !== colorHex) {
          const hadMap = Boolean(gel.map);
          const nextTexture = finishTexture(finish, new THREE.Color(colorHex));
          gel.map = nextTexture;
          texture?.dispose();
          texture = nextTexture;

          if (!hadMap || previous?.finish !== finish) {
            const chrome = finish === 'chrome-oro';
            const cat = finish === 'cat-eye';
            const mirror = finish === 'vino-espejo';
            gel.metalness = chrome ? 0.88 : cat ? 0.36 : mirror ? 0.16 : 0.02;
            gel.roughness = mirror ? 0.03 : chrome ? 0.1 : cat ? 0.13 : 0.18;
            gel.iridescence = chrome ? 0.92 : cat ? 0.9 : mirror ? 0.14 : 0;
            gel.clearcoatRoughness = mirror ? 0.015 : 0.04;
            gel.needsUpdate = true;
          }

          for (const { flower } of nails) {
            if (flower) flower.visible = finish === 'relieve-floral';
          }
        }

        previous = props;
        schedule();
      },
    };
  } catch (error) {
    dispose();
    throw error;
  }
}

export function NailStudio3D(props: PropsWithChildren<NailStudio3DProps & { onPrepared: () => void }>) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const studioRef = useRef<Studio | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [ready, setReady] = useState(false);
  const { onPrepared } = props;

  useEffect(() => {
    if (ready || unavailable) onPrepared();
  }, [ready, unavailable, onPrepared]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      studioRef.current = mountStudio(canvas, () => setUnavailable(true), () => setReady(true));
      setUnavailable(false);
    } catch {
      setUnavailable(true);
    }
    return () => {
      studioRef.current?.dispose();
      studioRef.current = null;
    };
  }, []);

  useEffect(() => {
    studioRef.current?.update(props);
  }, [props]);

  return (
    <div
      className={props.className}
      data-lenis-prevent=""
      data-lenis-prevent-touch=""
      style={{ position: 'relative', touchAction: 'none' }}
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Vista 3D de la manicura. Arrastra para girar y usa la rueda del mouse o dos dedos para acercar."
        data-lenis-prevent=""
        data-lenis-prevent-touch=""
        hidden={unavailable}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          touchAction: 'none',
          cursor: 'grab',
          display: unavailable ? 'none' : 'block',
        }}
      />
      {!ready && !unavailable && props.children}
      {unavailable && (
        <div
          role="status"
          className="absolute inset-0 grid place-content-center p-4 text-center text-sm text-[#FAE5ED]"
        >
          La vista 3D no está disponible en este dispositivo.
        </div>
      )}
    </div>
  );
}

export default NailStudio3D;
