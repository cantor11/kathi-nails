import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { getLenis } from '@/lib/smoothScroll';
import { buildSeamlessHandGeometry } from './nail-studio-hand-sdf';
import { createSkinTextures, FINGER_SPECS } from './nail-studio-skin';
import type {
  NailFinishId,
  NailLengthId,
  NailShapeId,
  NailStudio3DProps,
} from './nail-studio-types';

const LENGTH = { short: 0.78, medium: 1, long: 1.24 } as const;
const DEFAULT_ORBIT_X = 0.24;
const DEFAULT_ORBIT_Y = -0.24;
const DEFAULT_TILT_Z = -0.11;
const { clamp, damp, lerp, smoothstep } = THREE.MathUtils;

const PROFILE = {
  almond: { tipWidth: 0.54, exponent: 2 },
  oval: { tipWidth: 0.86, exponent: 2.3 },
  coffin: { tipWidth: 0.66, exponent: 5.5 },
  square: { tipWidth: 0.98, exponent: 6 },
} as const;

function crown(x: number, v: number): number {
  return (
    0.008 +
    0.041 * Math.sin(Math.PI * v) -
    0.074 * (x / 0.23) ** 2 -
    0.035 * smoothstep(v, 0.62, 1)
  );
}

function nailSurface(
  shape: NailShapeId,
  length: NailLengthId,
): THREE.BufferGeometry {
  const rows = 30;
  const cols = 24;
  const stride = cols + 1;
  const faceCount = stride * (rows + 1);
  const span = LENGTH[length];
  const profile = PROFILE[shape];
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  function vertex(
    x: number,
    y: number,
    z: number,
    u: number,
    v: number,
    shade: number,
  ) {
    positions.push(x, y, z);
    uvs.push(u, v);
    colors.push(shade, shade, shade);
    return positions.length / 3 - 1;
  }

  for (const underside of [false, true]) {
    for (let row = 0; row <= rows; row++) {
      const b = (2 * row) / rows - 1;
      for (let col = 0; col <= cols; col++) {
        const a = (2 * col) / cols - 1;
        const dx = a * Math.sqrt(1 - (b * b) / 2);
        const dy = b * Math.sqrt(1 - (a * a) / 2);
        const r = Math.hypot(dx, dy);
        const p = lerp(3, profile.exponent, smoothstep(dy, -0.3, 0.65));
        const norm = (Math.abs(dx) ** p + Math.abs(dy) ** p) ** (1 / p);
        const radial = norm > 0 ? r / norm : 1;
        const v = (dy * radial + 1) / 2;
        const width =
          lerp(0.91, 1, smoothstep(v, 0, 0.28)) *
          lerp(1, profile.tipWidth, smoothstep(v, 0.35, 1));
        const x = 0.23 * dx * radial * width;
        const thickness = lerp(0.008, 0.024, smoothstep(v, 0, 0.55));
        const recess = 0.004 * Math.max(0, 1 - r * r);
        const z = crown(x, v) - (underside ? thickness - recess : 0);
        const u = 0.5 + x / 0.46;
        vertex(x, v * span, z, u, v, underside ? 0.92 : 1);

        if (row < rows && col < cols) {
          const i = row * stride + col + (underside ? faceCount : 0);
          if (underside) {
            indices.push(
              i,
              i + stride,
              i + 1,
              i + 1,
              i + stride,
              i + stride + 1,
            );
          } else {
            indices.push(
              i,
              i + 1,
              i + stride,
              i + 1,
              i + stride + 1,
              i + stride,
            );
          }
        }
      }
    }
  }

  const perimeter: number[] = [];
  for (let col = 0; col < cols; col++) perimeter.push(col);
  for (let row = 0; row < rows; row++) perimeter.push(row * stride + cols);
  for (let col = cols; col > 0; col--) perimeter.push(rows * stride + col);
  for (let row = rows; row > 0; row--) perimeter.push(row * stride);

  let previous = perimeter;
  const bevelSteps = 6;
  for (let step = 1; step <= bevelSteps; step++) {
    const angle = (Math.PI * step) / bevelSteps;
    const ring = perimeter.map((i, k) => {
      if (step === bevelSteps) return i + faceCount;
      const before = perimeter[(k + perimeter.length - 1) % perimeter.length] * 3;
      const after = perimeter[(k + 1) % perimeter.length] * 3;
      const tx = positions[after] - positions[before];
      const ty = positions[after + 1] - positions[before + 1];
      const top = positions[3 * i + 2];
      const bottom = positions[3 * (i + faceCount) + 2];
      const half = (top - bottom) / 2;
      const edgeLen = Math.hypot(tx, ty) || 1;
      const offset = (half * Math.sin(angle)) / edgeLen;
      return vertex(
        positions[3 * i] + ty * offset,
        positions[3 * i + 1] - tx * offset,
        top - half * (1 - Math.cos(angle)),
        uvs[2 * i],
        uvs[2 * i + 1],
        lerp(1, 0.92, step / bevelSteps),
      );
    });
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
  if (finish === 'chrome-oro') base.lerp(new THREE.Color('#eac78e'), 0.58);
  if (finish === 'french') base.lerp(new THREE.Color('#fbecef'), 0.66);
  ctx.fillStyle = base.getStyle();
  ctx.fillRect(0, 0, size, size);

  if (finish === 'cat-eye') {
    const band = ctx.createLinearGradient(20, 48, 236, 208);
    band.addColorStop(0, 'rgba(34,18,42,0.38)');
    band.addColorStop(0.35, 'rgba(69,40,78,0.20)');
    band.addColorStop(0.47, 'rgba(255,218,246,0.28)');
    band.addColorStop(0.52, 'rgba(255,240,253,0.83)');
    band.addColorStop(0.59, 'rgba(255,218,246,0.23)');
    band.addColorStop(1, 'rgba(34,18,42,0.38)');
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, size, size);
  } else if (finish === 'french') {
    ctx.fillStyle = '#fff8f3';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(size, 0);
    ctx.lineTo(size, 82);
    ctx.quadraticCurveTo(size / 2, 8, 0, 82);
    ctx.closePath();
    ctx.fill();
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

function bakeStudio(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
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
    return pmrem.fromScene(studio, 0.04);
  } finally {
    plane.dispose();
    materials.forEach((material) => material.dispose());
    pmrem.dispose();
  }
}

type Point = { x: number; y: number };

function bindOrbit(
  canvas: HTMLCanvasElement,
  rotate: (dx: number, dy: number) => void,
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

  function prevent(event: Event) {
    if (event.cancelable) event.preventDefault();
    event.stopPropagation();
  }

  function pinch(next: number) {
    if (next > 0 && distance > 0) {
      multiplier = clamp((multiplier * next) / distance, 0.78, 1.55);
    }
    distance = next;
  }

  function pointerDistance() {
    const [a, b] = pointers.values();
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }

  canvas.addEventListener(
    'pointerdown',
    (event) => {
      if (event.pointerType !== 'touch' && (!event.isPrimary || event.button !== 0)) {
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
    prevent(event);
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

function mountStudio(
  canvas: HTMLCanvasElement,
  onContextLost: () => void,
): Studio {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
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
  let controls: ReturnType<typeof bindOrbit> | undefined;
  let observer: IntersectionObserver | undefined;
  let resizeObserver: ResizeObserver | undefined;
  const listeners = new AbortController();

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    listeners.abort();
    controls?.dispose();
    observer?.disconnect();
    resizeObserver?.disconnect();
    resources.forEach((resource) => resource.dispose());
    resources.clear();
    texture?.dispose();
    skinTextures?.dispose();
    renderer.dispose();
  }

  try {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    const scene = new THREE.Scene();
    scene.environment = own(bakeStudio(renderer)).texture;
    scene.environmentIntensity = 0.88;
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    const hand = new THREE.Group();
    const anatomy = new THREE.Group();
    hand.add(anatomy);
    scene.add(hand);

    skinTextures = createSkinTextures();
    const skin = own(
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        map: skinTextures.colorMap,
        bumpMap: skinTextures.bumpMap,
        bumpScale: 0.022,
        roughnessMap: skinTextures.roughnessMap,
        roughness: 1,
        metalness: 0.01,
        sheen: 0.5,
        sheenRoughness: 0.62,
        sheenColor: new THREE.Color('#f6d2c6'),
        clearcoat: 0.06,
        clearcoatRoughness: 0.6,
      }),
    );
    const { geometry, anchors } = buildSeamlessHandGeometry(FINGER_SPECS);
    anatomy.add(new THREE.Mesh(own(geometry), skin));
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
    const sphere = own(new THREE.SphereGeometry(1, 20, 14));
    const cache = new Map<string, THREE.BufferGeometry>();

    function plate(shape: NailShapeId, length: NailLengthId) {
      const key = `${shape}-${length}`;
      let result = cache.get(key);
      if (!result) {
        result = own(nailSurface(shape, length));
        cache.set(key, result);
      }
      return result;
    }

    const initialPlate = plate('almond', 'long');
    const nails = FINGER_SPECS.map((spec, i) => {
      const anchor = anchors[i];
      const bed = new THREE.Group();
      bed.position.copy(anchor.position);
      bed.quaternion.copy(anchor.quaternion);
      const widthScale = Math.min(
        spec.nailWidthScale,
        (anchor.radius * 0.94) / 0.23,
      );
      bed.scale.set(widthScale, 0.68 * spec.nailLengthScale, 1);
      anatomy.add(bed);
      const nail = new THREE.Mesh(initialPlate, gel);
      bed.add(nail);

      const flower = new THREE.Group();
      flower.visible = false;
      if (spec.hasFloralAccent) {
        flower.scale.set(1, widthScale / bed.scale.y, widthScale);
        for (let j = 0; j < 5; j++) {
          const angle = j * Math.PI * 0.4;
          const petal = new THREE.Mesh(sphere, petalMaterial);
          petal.position.set(
            0.054 * Math.cos(angle),
            0.054 * Math.sin(angle),
            0.013,
          );
          petal.rotation.set(0, 0.13, angle, 'ZXY');
          petal.scale.set(0.065, 0.035, 0.024);
          flower.add(petal);
        }
        const center = new THREE.Mesh(sphere, gold);
        center.position.z = 0.034;
        center.scale.setScalar(0.024);
        flower.add(center);
        for (let j = 0; j < 3; j++) {
          const bead = new THREE.Mesh(sphere, gold);
          const x = 0.086 + j * 0.018;
          bead.position.set(
            x,
            -0.078 + j * 0.015,
            0.008 - 0.074 * (x / 0.23) ** 2,
          );
          bead.scale.setScalar(0.01 - j * 0.001);
          flower.add(bead);
        }
        bed.add(flower);
      }
      return { nail, flower };
    });

    const key = new THREE.DirectionalLight('#ffe6cf', 2.4);
    const rim = new THREE.DirectionalLight('#f3a7c3', 1.35);
    scene.add(
      key,
      rim,
      key.target,
      rim.target,
      new THREE.HemisphereLight('#fff2ed', '#80576a', 1.2),
    );

    const bounds = new THREE.Box3().setFromObject(anatomy);
    const size = bounds.getSize(new THREE.Vector3());
    bounds.getCenter(anatomy.position).negate();
    const halfFovTangent = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));

    let previous: NailStudio3DProps | undefined;
    let orbitX = DEFAULT_ORBIT_X;
    let orbitY = DEFAULT_ORBIT_Y;
    let targetX = orbitX;
    let targetY = orbitY;
    let zoom = 1;
    let light = 0;
    let elapsed = 0;
    let lastTime = 0;
    let visible = typeof IntersectionObserver === 'undefined';
    let sized = false;

    controls = bindOrbit(canvas, (dx, dy) => {
      targetY += dx * 0.009;
      targetX = clamp(targetX + dy * 0.008, -1.45, 1.45);
    });

    function schedule() {
      if (!disposed && !frame && visible && sized && previous) {
        frame = requestAnimationFrame(render);
      }
    }

    function render(now: number) {
      frame = 0;
      if (!previous || !visible || !sized || disposed) return;
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 1 / 60;
      lastTime = now;
      elapsed += dt;
      orbitX = damp(orbitX, targetX, 13, dt);
      orbitY = damp(orbitY, targetY, 13, dt);
      const sway = Math.sin(elapsed * 1.15) * 0.016;
      hand.rotation.set(orbitX + sway, orbitY, DEFAULT_TILT_Z + sway * 0.5);
      zoom = damp(
        zoom,
        clamp(previous.zoom, 0.78, 1.45) * (controls?.multiplier ?? 1),
        10,
        dt,
      );
      light = damp(
        light,
        clamp(previous.lightAngle, -100, 100) * 0.022,
        9,
        dt,
      );
      key.position.set(
        5 * Math.sin(light - 0.5),
        3.3,
        5 * Math.cos(light - 0.5),
      );
      rim.position.set(
        4 * Math.sin(light + 2.1),
        1.9,
        4 * Math.cos(light + 2.1),
      );

      const fit = Math.max(size.y, (size.x + size.z * 0.3) / camera.aspect);
      camera.position.set(
        0,
        0.12,
        ((fit * 0.56) / halfFovTangent + size.z * 0.45) / zoom,
      );
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
      schedule();
    }

    function resize() {
      const { clientWidth: width, clientHeight: height } = canvas;
      sized = width > 0 && height > 0;
      if (!sized) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      schedule();
    }

    canvas.addEventListener(
      'webglcontextlost',
      (event) => {
        event.preventDefault();
        dispose();
        onContextLost();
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
    resize();

    return {
      dispose,
      update(props) {
        if (disposed) return;
        const { shape, length, finish, colorHex } = props;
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
        if (previous?.shape !== shape || previous.length !== length) {
          const nextPlate = plate(shape, length);
          for (const { nail, flower } of nails) {
            nail.geometry = nextPlate;
            flower.position.set(0, LENGTH[length] * 0.43, crown(0, 0.43));
          }
        }
        if (previous?.finish !== finish || previous.colorHex !== colorHex) {
          const nextTexture = finishTexture(finish, new THREE.Color(colorHex));
          gel.map = nextTexture;
          texture?.dispose();
          texture = nextTexture;
          const chrome = finish === 'chrome-oro';
          const cat = finish === 'cat-eye';
          const mirror = finish === 'vino-espejo';
          gel.metalness = chrome ? 0.88 : cat ? 0.35 : mirror ? 0.16 : 0.02;
          gel.roughness = mirror ? 0.05 : chrome ? 0.12 : cat ? 0.14 : 0.2;
          gel.iridescence = chrome ? 0.9 : cat ? 0.85 : 0;
          gel.clearcoatRoughness = mirror ? 0.02 : 0.04;
          gel.needsUpdate = true;
          for (const { flower } of nails) {
            flower.visible = finish === 'relieve-floral';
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

export function NailStudio3D(props: NailStudio3DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const studioRef = useRef<Studio | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      studioRef.current = mountStudio(canvas, () => setUnavailable(true));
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
        aria-label="Vista 3D de la manicura. Arrastra para girar y usa dos dedos para acercar."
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
