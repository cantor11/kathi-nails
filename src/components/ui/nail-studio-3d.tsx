import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createSkinTextures, FINGER_SPECS } from './nail-studio-skin';
import type {
  NailFinishId,
  NailLengthId,
  NailShapeId,
  NailStudio3DProps,
} from './nail-studio-types';

const LENGTH = { short: 0.78, medium: 1, long: 1.24 } as const;
const DEFAULT_ORBIT_X = 0.28;
const DEFAULT_ORBIT_Y = -0.26;
const DEFAULT_TILT_Z = -0.14;
const { clamp, damp, lerp, smoothstep } = THREE.MathUtils;

function surfaceGeometry(
  rows: number,
  cols: number,
  sample: (u: number, v: number) => readonly [number, number, number],
  closedAround: boolean,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const stride = cols + 1;

  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    for (let col = 0; col <= cols; col++) {
      const u = col / cols;
      positions.push(...sample(u, v));
      uvs.push(u, v);

      if (row < rows && col < cols) {
        const a = row * stride + col;
        const b = a + stride;
        if (closedAround) {
          indices.push(a, b, a + 1, a + 1, b, b + 1);
        } else {
          indices.push(a, a + 1, b, a + 1, b + 1, b);
        }
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  if (closedAround) {
    const normals = geometry.getAttribute('normal');
    const first = new THREE.Vector3();
    const last = new THREE.Vector3();

    for (let row = 0; row <= rows; row++) {
      const start = row * stride;
      const end = start + cols;
      first.fromBufferAttribute(normals, start);
      last.fromBufferAttribute(normals, end);
      first.add(last).normalize();
      normals.setXYZ(start, first.x, first.y, first.z);
      normals.setXYZ(end, first.x, first.y, first.z);
    }

    for (const row of [0, rows]) {
      const start = row * stride;
      first.set(0, 0, 0);
      for (let col = 1; col < cols; col++) {
        first.add(last.fromBufferAttribute(normals, start + col));
      }
      first.normalize();
      for (let col = 0; col <= cols; col++) {
        normals.setXYZ(start + col, first.x, first.y, first.z);
      }
    }
  }

  return geometry;
}

function cuticlePoint(u: number): readonly [number, number, number] {
  const edge = u * u;
  return [0.20832 * u, 0.085 * edge, 0.268 - 0.118 * edge];
}

function nailSurface(shape: NailShapeId, length: NailLengthId): THREE.BufferGeometry {
  const tipDepth = { almond: 0.25, coffin: 0.045, square: 0.045, oval: 0.18 }[shape];
  const tipWidth = { almond: 0.67, coffin: 0.71, square: 0.98, oval: 0.89 }[shape];

  return surfaceGeometry(24, 20, (s, v) => {
    const u = 2 * s - 1;
    const edge = u * u;
    const rounded = shape === 'almond' || shape === 'oval';
    const taper = smoothstep(v, 0.23, 1);
    const width = (0.84 + 0.16 * smoothstep(v, 0, 0.23)) * lerp(1, tipWidth, taper);
    const tip = rounded
      ? Math.sqrt(Math.max(0, 1 - edge))
      : Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 12)));

    return [
      0.248 * width * u,
      LENGTH[length] * (v - tipDepth * (1 - tip) * Math.pow(v, 4)) +
        0.085 * edge * Math.pow(1 - v, 4),
      0.268 - 0.118 * edge + 0.055 * Math.sin(Math.PI * v) -
        0.105 * smoothstep(v, 0.5, 1),
    ];
  }, false);
}

type FingerSpec = (typeof FINGER_SPECS)[number];

function fingerFrame(spec: FingerSpec, t: number) {
  const bend = spec.curlX * t;
  const y = spec.length * t * (Math.abs(bend) < 1e-7 ? 1 : Math.sin(bend) / bend);
  const z = spec.length * t * (
    Math.abs(bend) < 1e-7 ? bend / 2 : (2 * Math.pow(Math.sin(bend / 2), 2)) / bend
  );
  return { y, z, bend };
}

function fingerGeometry(spec: FingerSpec): THREE.BufferGeometry {
  const domeStart = 1 - Math.min(0.24, (0.93 * spec.radius) / spec.length);

  return surfaceGeometry(32, 22, (u, v) => {
    const t = lerp(-0.24, 1, v);
    const { y, z, bend } = fingerFrame(spec, t);
    const angle = 2 * Math.PI * u;
    const proximal = Math.sqrt(Math.max(0, 1 - Math.pow(Math.min(0, t) / 0.24, 2)));
    const distal = Math.sqrt(
      Math.max(0, 1 - Math.pow(Math.max(0, (t - domeStart) / (1 - domeStart)), 2)),
    );
    const baseFlare = 1 + 0.14 * Math.exp(-Math.pow((t + 0.06) / 0.14, 2));
    const pip = Math.exp(-Math.pow((t - 0.43) / 0.095, 2));
    const dip = Math.exp(-Math.pow((t - 0.69) / 0.085, 2));
    const pad = Math.exp(-Math.pow((t - 0.83) / 0.13, 2));
    const radius = spec.radius * proximal * distal * baseFlare *
      (1.04 - 0.27 * Math.max(0, t) + 0.067 * pip + 0.047 * dip + 0.075 * pad);
    const dorsal = Math.sin(angle);
    const depth = radius * dorsal * (0.83 - 0.12 * dorsal);

    return [
      radius * Math.cos(angle),
      y - depth * Math.sin(bend),
      z + depth * Math.cos(bend),
    ];
  }, true);
}

function palmGeometry(centerX: number, top: number, centerZ: number, halfWidth: number) {
  return surfaceGeometry(28, 24, (u, v) => {
    const angle = 2 * Math.PI * u;
    const across = Math.cos(angle);
    const dorsal = Math.sin(angle);
    const wristToPalm = smoothstep(v, 0.18, 0.72);
    const baseCap = Math.sqrt(Math.max(0, 1 - Math.pow(1 - Math.min(1, v / 0.12), 2)));
    const topCap = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.76) / 0.24), 2)));
    const cap = baseCap * topCap;
    const archHeight = 0.22 * (1 - across * across) * smoothstep(v, 0.55, 1);
    const width = halfWidth * lerp(0.56, 1.04, wristToPalm) * cap;
    const depth = lerp(0.26, 0.38, wristToPalm) * cap;
    const thenar = 0.22 * Math.exp(
      -Math.pow((v - 0.52) / 0.24, 2) - Math.pow((across + 0.72) / 0.44, 2),
    );

    return [
      centerX + width * across - 0.08 * (1 - v) - thenar * 0.45 * cap,
      top - 2.2 + 2.42 * v + archHeight - 0.14 * across * wristToPalm * cap,
      centerZ + depth * dorsal + 0.1 * Math.sin(Math.PI * v) +
        thenar * (0.35 + 0.45 * smoothstep(-dorsal, -0.3, 0.8)) * cap,
    ];
  }, true);
}

function finishTexture(finish: 'cat-eye' | 'french', tint: THREE.Color) {
  const canvas = document.createElement('canvas');
  const size = 256;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  if (finish === 'cat-eye') {
    const band = ctx.createLinearGradient(18, 42, 237, 211);
    band.addColorStop(0, '#65616d');
    band.addColorStop(0.31, '#817a8c');
    band.addColorStop(0.45, '#b6a7bb');
    band.addColorStop(0.51, '#fff2ff');
    band.addColorStop(0.56, '#d6c4dc');
    band.addColorStop(0.72, '#857a8d');
    band.addColorStop(1, '#625c69');
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, size, size);
  } else {
    ctx.fillStyle = tint.clone().lerp(new THREE.Color('#fbecef'), 0.66).getStyle();
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#fff8f3';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(size, 0);
    ctx.lineTo(size, 48);
    ctx.quadraticCurveTo(size / 2, 118, 0, 48);
    ctx.closePath();
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function bakeStudio(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const studio = new THREE.Scene();
  studio.background = new THREE.Color('#423039');
  const pmrem = new THREE.PMREMGenerator(renderer);
  const plane = new THREE.PlaneGeometry(1, 1);
  const panels = [
    { at: [-3, 2, 4], size: [2.5, 7], color: '#fff1e3', intensity: 5 },
    { at: [3, 1, 3], size: [0.65, 6], color: '#fff7fb', intensity: 4 },
    { at: [0, 5, 0.5], size: [6, 2], color: '#fff4ea', intensity: 3 },
    { at: [2, 2, -4], size: [3, 5], color: '#ef9fb9', intensity: 2 },
  ] as const;
  const materials: THREE.MeshBasicMaterial[] = [];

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
    pmrem.dispose();
    plane.dispose();
    materials.forEach((material) => material.dispose());
  }
}

type Studio = {
  update: (props: NailStudio3DProps) => void;
  dispose: () => void;
};

function mountStudio(canvas: HTMLCanvasElement, onContextLost: () => void): Studio {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  const resources = new Set<THREE.BufferGeometry | THREE.Material>();
  const own = <T extends THREE.BufferGeometry | THREE.Material>(resource: T): T => {
    resources.add(resource);
    return resource;
  };
  let environment: THREE.WebGLRenderTarget | undefined;
  let skinTextures: ReturnType<typeof createSkinTextures> | undefined;
  let texture: THREE.CanvasTexture | null = null;
  let stop = () => {};
  let disposed = false;

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    stop();
    texture?.dispose();
    resources.forEach((resource) => resource.dispose());
    skinTextures?.dispose();
    environment?.dispose();
    renderer.dispose();
  };

  try {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    const scene = new THREE.Scene();
    environment = bakeStudio(renderer);
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.88;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    const hand = new THREE.Group();
    const anatomy = new THREE.Group();
    hand.add(anatomy);
    scene.add(hand);

    skinTextures = createSkinTextures();
    const skin = own(new THREE.MeshPhysicalMaterial({
      map: skinTextures.colorMap,
      bumpMap: skinTextures.bumpMap,
      bumpScale: 0.028,
      roughnessMap: skinTextures.roughnessMap,
      roughness: 1,
      metalness: 0.01,
      sheen: 0.45,
      sheenRoughness: 0.65,
      sheenColor: new THREE.Color('#f6d2c6'),
      clearcoat: 0.08,
      clearcoatRoughness: 0.55,
    }));
    const cuticleMaterial = own(new THREE.MeshPhysicalMaterial({
      color: '#dba294',
      roughness: 0.74,
      sheen: 0.18,
      sheenColor: new THREE.Color('#f6d2c6'),
    }));
    const gel = own(new THREE.MeshPhysicalMaterial({
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      side: THREE.DoubleSide,
    }));
    const petalMaterial = own(new THREE.MeshPhysicalMaterial({
      color: '#ffe2ed',
      roughness: 0.24,
      clearcoat: 0.85,
    }));
    const beadMaterial = own(new THREE.MeshStandardMaterial({
      color: '#e9bd66',
      metalness: 0.84,
      roughness: 0.16,
    }));

    const sphere = own(new THREE.SphereGeometry(1, 16, 12));
    const knuckles = FINGER_SPECS.filter((spec) => spec.id !== 'thumb');
    const minX = Math.min(...knuckles.map((spec) => spec.basePos[0] - spec.radius));
    const maxX = Math.max(...knuckles.map((spec) => spec.basePos[0] + spec.radius));
    const palmY = knuckles.reduce((sum, spec) => sum + spec.basePos[1], 0) / knuckles.length;
    const palmZ = knuckles.reduce((sum, spec) => sum + spec.basePos[2], 0) / knuckles.length;
    anatomy.add(new THREE.Mesh(
      own(palmGeometry((minX + maxX) / 2, palmY + 0.08, palmZ - 0.05, (maxX - minX) / 2 + 0.06)),
      skin,
    ));

    // Smooth rounded thenar eminence organically bridging the thumb into the palm
    const thumbBridge = new THREE.Mesh(sphere, skin);
    thumbBridge.position.set(-0.62, -1.04, 0.12);
    thumbBridge.rotation.set(-0.14, 0.22, 0.44);
    thumbBridge.scale.set(0.42, 0.68, 0.34);
    anatomy.add(thumbBridge);

    const key = new THREE.DirectionalLight('#ffe6cf', 2.4);
    const rim = new THREE.DirectionalLight('#f3a7c3', 1.35);
    const fill = new THREE.HemisphereLight('#fff2ed', '#80576a', 1.2);
    scene.add(key, rim, fill, key.target, rim.target);

    const cuticlePoints = Array.from({ length: 25 }, (_, i) => {
      const u = i / 12 - 1;
      const [x, y, z] = cuticlePoint(u);
      return new THREE.Vector3(x, y - 0.012, z - 0.005);
    });
    const cuticleGeometry = own(new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(cuticlePoints), 18, 0.011, 6, false,
    ));
    const cache = new Map<`${NailShapeId}-${NailLengthId}`, THREE.BufferGeometry>();
    const initialGeometry = own(nailSurface('almond', 'long'));
    cache.set('almond-long', initialGeometry);

    const nails = FINGER_SPECS.map((spec) => {
      const finger = new THREE.Group();
      finger.position.set(...spec.basePos);
      finger.rotation.set(...spec.baseRot);
      anatomy.add(finger);
      finger.add(new THREE.Mesh(own(fingerGeometry(spec)), skin));

      const nailBed = new THREE.Group();
      const nailLength = 0.68 * spec.nailLengthScale;
      const seat = clamp(1 - (0.8 * nailLength) / spec.length, 0.57, 0.87);
      const { y, z, bend } = fingerFrame(spec, seat);
      nailBed.position.set(0, y, z);
      nailBed.rotation.x = bend;
      nailBed.scale.set(
        Math.min(spec.nailWidthScale, (spec.radius * 0.92) / 0.248),
        nailLength,
        (spec.radius * 0.65) / 0.268,
      );
      finger.add(nailBed);

      const nail = new THREE.Mesh(initialGeometry, gel);
      const cuticle = new THREE.Mesh(cuticleGeometry, cuticleMaterial);
      nailBed.add(nail, cuticle);

      const flower = new THREE.Group();
      const flowerLengthScale = (0.248 * nailBed.scale.x) / nailBed.scale.y;
      if (spec.hasFloralAccent) {
        flower.scale.set(1, flowerLengthScale * 4, 1);
        for (let i = 0; i < 5; i++) {
          const angle = i * Math.PI * 0.4;
          const petal = new THREE.Mesh(sphere, petalMaterial);
          petal.position.set(0.065 * Math.cos(angle), 0.065 * Math.sin(angle), 0.013);
          petal.rotation.z = angle;
          petal.scale.set(0.078, 0.044, 0.034);
          flower.add(petal);
        }

        const center = new THREE.Mesh(sphere, beadMaterial);
        center.position.z = 0.044;
        center.scale.setScalar(0.027);
        flower.add(center);

        for (let i = 0; i < 3; i++) {
          const bead = new THREE.Mesh(sphere, beadMaterial);
          bead.position.set(0.125 + i * 0.025, -0.105 + i * 0.017, 0.006);
          bead.scale.setScalar(0.012);
          flower.add(bead);
        }
        nailBed.add(flower);
      }

      return { nail, flower };
    });

    const bounds = new THREE.Box3().setFromObject(anatomy);
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    anatomy.position.copy(center).negate();
    const halfFovTangent = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));

    let previous: NailStudio3DProps | undefined;
    let zoom = 1;
    let light = 0;
    let orbitX = DEFAULT_ORBIT_X;
    let orbitY = DEFAULT_ORBIT_Y;
    let targetX = DEFAULT_ORBIT_X;
    let targetY = DEFAULT_ORBIT_Y;
    let aspect = 1;
    let visible = typeof IntersectionObserver === 'undefined';
    let sized = false;
    let frame = 0;
    let lastTime = 0;
    let elapsed = 0;
    let pointer: { id: number; x: number; y: number } | undefined;

    const schedule = () => {
      if (!disposed && !frame && visible && sized && previous) {
        frame = requestAnimationFrame(render);
      }
    };

    function render(now: number) {
      frame = 0;
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 1 / 60;
      lastTime = now;
      elapsed += dt;

      orbitX = damp(orbitX, targetX, 13, dt);
      orbitY = damp(orbitY, targetY, 13, dt);
      const sway = Math.sin(elapsed * 1.15) * 0.016;
      hand.rotation.set(orbitX + sway, orbitY, DEFAULT_TILT_Z + sway * 0.5);

      zoom = damp(zoom, clamp(previous?.zoom ?? 1, 0.78, 1.45), 10, dt);
      light = damp(light, clamp(previous?.lightAngle ?? 0, -100, 100) * 0.022, 9, dt);

      key.position.set(5 * Math.sin(light - 0.5), 3.3, 5 * Math.cos(light - 0.5));
      rim.position.set(4 * Math.sin(light + 2.1), 1.9, 4 * Math.cos(light + 2.1));
      const fit = Math.max(size.y, (size.x + size.z * 0.3) / aspect);
      camera.position.set(0, 0.12, ((fit * 0.56) / halfFovTangent + size.z * 0.45) / zoom);
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
      schedule();
    }

    const resize = () => {
      const { clientWidth: width, clientHeight: height } = canvas;
      sized = width > 0 && height > 0;
      if (!sized) return;
      aspect = width / height;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      schedule();
    };

    const down = (event: PointerEvent) => {
      if (pointer || event.button !== 0 || !event.isPrimary) return;
      canvas.setPointerCapture(event.pointerId);
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    };
    const move = (event: PointerEvent) => {
      if (pointer?.id !== event.pointerId) return;
      targetY = clamp(targetY + (event.clientX - pointer.x) * 0.009, -1.1, 1.1);
      targetX = clamp(targetX + (event.clientY - pointer.y) * 0.008, -0.45, 0.55);
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    };
    const end = (event: PointerEvent) => {
      if (pointer?.id === event.pointerId) pointer = undefined;
    };
    const lost = (event: Event) => {
      event.preventDefault();
      dispose();
      onContextLost();
    };

    let resizeObserver: ResizeObserver | undefined;
    let intersectionObserver: IntersectionObserver | undefined;
    stop = () => {
      cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', end);
      canvas.removeEventListener('pointercancel', end);
      canvas.removeEventListener('lostpointercapture', end);
      canvas.removeEventListener('webglcontextlost', lost);
      if (pointer && canvas.hasPointerCapture(pointer.id)) {
        canvas.releasePointerCapture(pointer.id);
      }
      pointer = undefined;
    };

    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('lostpointercapture', end);
    canvas.addEventListener('webglcontextlost', lost);

    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    if (typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver(([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        if (!visible) {
          cancelAnimationFrame(frame);
          frame = 0;
          lastTime = 0;
        }
        schedule();
      });
      intersectionObserver.observe(canvas);
    }
    resize();

    const updateFinish = (finish: NailFinishId, colorHex: string) => {
      const tint = new THREE.Color(colorHex);
      const cat = finish === 'cat-eye';
      const french = finish === 'french';
      const chrome = finish === 'chrome-oro';
      const mirror = finish === 'vino-espejo';

      texture?.dispose();
      texture = finish === 'cat-eye' || finish === 'french' ? finishTexture(finish, tint) : null;
      gel.map = texture;
      gel.color.copy(tint);
      if (french && texture) gel.color.set('#ffffff');
      if (chrome) gel.color.lerp(new THREE.Color('#eac78e'), 0.58);
      gel.metalness = chrome ? 0.88 : cat ? 0.35 : mirror ? 0.16 : 0.02;
      gel.roughness = mirror ? 0.05 : chrome ? 0.12 : cat ? 0.14 : 0.2;
      gel.iridescence = chrome ? 0.9 : cat ? 0.85 : 0;
      gel.clearcoatRoughness = mirror ? 0.02 : 0.04;
      gel.needsUpdate = true;
    };

    return {
      dispose,
      update(props) {
        if (disposed) return;
        const { shape, length, finish, colorHex, resetSignal } = props;
        if (previous && previous.resetSignal !== resetSignal) {
          targetX = DEFAULT_ORBIT_X;
          targetY = DEFAULT_ORBIT_Y;
        }

        if (previous?.shape !== shape || previous.length !== length) {
          const id = `${shape}-${length}` as const;
          let geometry = cache.get(id);
          if (!geometry) {
            geometry = own(nailSurface(shape, length));
            cache.set(id, geometry);
          }
          for (const { nail, flower } of nails) {
            nail.geometry = geometry;
            flower.position.set(0.01, LENGTH[length] * 0.43, 0.318);
          }
        }

        if (previous?.finish !== finish) {
          for (const { flower } of nails) flower.visible = finish === 'relieve-floral';
        }
        if (previous?.finish !== finish || previous.colorHex !== colorHex) {
          updateFinish(finish, colorHex);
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
    <div className={props.className} style={{ position: 'relative' }}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Vista 3D interactiva de la manicura seleccionada"
        hidden={unavailable}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          touchAction: 'pan-y',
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
