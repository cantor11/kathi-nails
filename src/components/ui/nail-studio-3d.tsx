import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type {
  NailLengthId,
  NailShapeId,
  NailStudio3DProps,
} from './nail-studio-types';

const LENGTH = { short: 0.78, medium: 1.0, long: 1.24 } as const;
const TARGET_Y = 1.28;
const DEFAULT_ORBIT_X = 0.14;
const DEFAULT_ORBIT_Y = -0.14;
const clamp = THREE.MathUtils.clamp;

function nailSurface(
  shape: NailShapeId,
  length: NailLengthId,
): THREE.BufferGeometry {
  const cols = 22;
  const rows = 26;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    const cuticle = 0.84 + 0.16 * THREE.MathUtils.smoothstep(v, 0, 0.24);
    const taper = THREE.MathUtils.smoothstep(v, 0.32, 1);
    const width =
      cuticle *
      {
        almond: Math.sqrt(Math.max(0.06, 1 - 0.88 * Math.pow(taper, 2.1))),
        coffin: 1 - 0.3 * v,
        square: 1 - 0.02 * v,
        oval: Math.sqrt(Math.max(0.14, 1 - 0.72 * Math.pow(taper, 2.2))),
      }[shape];
    const tipRound = { almond: 0.08, coffin: 0.025, square: 0.012, oval: 0.11 }[
      shape
    ];

    for (let i = 0; i <= cols; i++) {
      const u = (2 * i) / cols - 1;
      const edge = u * u;
      positions.push(
        0.248 * width * u,
        LENGTH[length] *
          (v +
            0.14 * edge * Math.pow(1 - v, 4) -
            tipRound * edge * Math.pow(v, 3)),
        0.268 - 0.118 * edge + 0.055 * Math.sin(v * Math.PI),
      );
      uvs.push(i / cols, v);
      if (i < cols && j < rows) {
        const a = j * (cols + 1) + i;
        const b = a + cols + 1;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function finishTexture(
  finish: 'cat-eye' | 'french',
  tint: THREE.Color,
): THREE.CanvasTexture | null {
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
    ctx.fillStyle = tint
      .clone()
      .lerp(new THREE.Color('#FBECEF'), 0.66)
      .getStyle();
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
    { at: [-3, 2, 4] as const, size: [2.5, 7] as const, color: '#fff1e3', intensity: 5 },
    { at: [3, 1, 3] as const, size: [0.65, 6] as const, color: '#fff7fb', intensity: 4 },
    { at: [0, 5, 0.5] as const, size: [6, 2] as const, color: '#fff4ea', intensity: 3 },
    { at: [2, 2, -4] as const, size: [3, 5] as const, color: '#ef9fb9', intensity: 2 },
  ];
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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  let environment: THREE.WebGLRenderTarget | undefined;
  const resources = new Set<THREE.BufferGeometry | THREE.Material>();
  const own = <T extends THREE.BufferGeometry | THREE.Material>(resource: T): T => {
    resources.add(resource);
    return resource;
  };
  let texture: THREE.CanvasTexture | null = null;
  let stop = () => {};

  const dispose = () => {
    stop();
    texture?.dispose();
    resources.forEach((resource) => resource.dispose());
    environment?.dispose();
    renderer.dispose();
  };

  try {
    environment = bakeStudio(renderer);
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.88;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    const hand = new THREE.Group();
    hand.position.y = TARGET_Y;
    const anatomy = new THREE.Group();
    anatomy.position.y = -TARGET_Y;
    hand.add(anatomy);
    scene.add(hand);

    const skin = own(
      new THREE.MeshStandardMaterial({
        color: '#DFB09C',
        roughness: 0.6,
        metalness: 0.02,
      }),
    );
    const gel = own(
      new THREE.MeshPhysicalMaterial({
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        side: THREE.DoubleSide,
      }),
    );
    const sphere = own(new THREE.SphereGeometry(1, 32, 24));
    const palm = new THREE.Mesh(sphere, skin);
    palm.scale.set(1.24, 1.42, 0.42);
    palm.position.set(0, -0.78, -0.14);
    anatomy.add(palm);

    const key = new THREE.DirectionalLight('#ffe6cf', 2.4);
    const rim = new THREE.DirectionalLight('#f3a7c3', 1.35);
    const fill = new THREE.HemisphereLight('#fff2ed', '#80576a', 1.2);
    key.target.position.y = TARGET_Y;
    rim.target.position.y = TARGET_Y;
    scene.add(key, rim, fill, key.target, rim.target);

    const petalMaterial = own(
      new THREE.MeshPhysicalMaterial({
        color: '#ffe2ed',
        roughness: 0.24,
        clearcoat: 0.85,
      }),
    );
    const beadMaterial = own(
      new THREE.MeshStandardMaterial({
        color: '#e9bd66',
        metalness: 0.84,
        roughness: 0.16,
      }),
    );

    const cache = new Map<`${NailShapeId}-${NailLengthId}`, THREE.BufferGeometry>();
    const fingers = [
      [-0.88, 0.01, 2.28, 0.18, 1.0],
      [-0.29, 0.17, 2.59, 0.06, 1.04],
      [0.33, 0.13, 2.43, -0.07, 0.96],
      [0.91, -0.04, 1.96, -0.23, 0.79],
    ] as const;

    const nails = fingers.map(([x, y, height, fan, width], index) => {
      const finger = new THREE.Group();
      finger.position.set(x, y, -0.01 - Math.abs(x) * 0.055);
      finger.rotation.z = fan;
      finger.scale.x = width;
      anatomy.add(finger);

      const profile = new THREE.SplineCurve(
        [
          [0, -0.43],
          [0.27, -0.34],
          [0.32, -0.1],
          [0.292, height * 0.25],
          [0.307, height * 0.45],
          [0.268, height * 0.65],
          [0.28, height - 0.48],
          [0.257, height - 0.23],
          [0.199, height - 0.07],
          [0.105, height - 0.015],
          [0, height],
        ].map(([radius, axis]) => new THREE.Vector2(radius, axis)),
      );
      finger.add(
        new THREE.Mesh(
          own(new THREE.LatheGeometry(profile.getPoints(56), 36)),
          skin,
        ),
      );

      const nail = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>(
        sphere,
        gel,
      );
      nail.position.y = height - 0.67;
      finger.add(nail);

      const flower = new THREE.Group();
      if (index === 1 || index === 2) {
        for (let i = 0; i < 5; i++) {
          const angle = i * Math.PI * 0.4;
          const petal = new THREE.Mesh(sphere, petalMaterial);
          petal.position.set(
            Math.cos(angle) * 0.072,
            Math.sin(angle) * 0.072,
            0.018,
          );
          petal.rotation.z = angle;
          petal.scale.set(0.088, 0.048, 0.036);
          flower.add(petal);
        }
        const bead = new THREE.Mesh(sphere, beadMaterial);
        bead.position.z = 0.044;
        bead.scale.setScalar(0.042);
        flower.add(bead);
        nail.add(flower);
      }

      return { nail, flower };
    });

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
    let pointer: { id: number; x: number; y: number } | undefined;

    const schedule = () => {
      if (!frame && visible && sized && previous) {
        frame = requestAnimationFrame(render);
      }
    };

    function render(now: number) {
      frame = 0;
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 1 / 60;
      lastTime = now;

      orbitX = THREE.MathUtils.damp(orbitX, targetX, 13, dt);
      orbitY = THREE.MathUtils.damp(orbitY, targetY, 13, dt);
      hand.rotation.set(orbitX, orbitY, 0);

      zoom = THREE.MathUtils.damp(
        zoom,
        clamp(previous?.zoom ?? 1, 0.78, 1.45),
        10,
        dt,
      );
      light = THREE.MathUtils.damp(
        light,
        clamp(previous?.lightAngle ?? 0, -100, 100) * 0.022,
        9,
        dt,
      );

      key.position.set(5 * Math.sin(light - 0.5), 4.5, 5 * Math.cos(light - 0.5));
      rim.position.set(4 * Math.sin(light + 2.1), 3.1, 4 * Math.cos(light + 2.1));
      camera.position.set(
        0,
        TARGET_Y + 0.12,
        (7.0 * Math.max(1, 0.72 / aspect)) / zoom,
      );
      camera.lookAt(0, TARGET_Y, 0);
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

    const resizeObserver = new ResizeObserver(resize);
    const intersectionObserver =
      typeof IntersectionObserver === 'undefined'
        ? undefined
        : new IntersectionObserver(([entry]) => {
            visible = Boolean(entry?.isIntersecting);
            if (!visible) {
              cancelAnimationFrame(frame);
              frame = 0;
              lastTime = 0;
            }
            schedule();
          });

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
      visible = false;
      cancelAnimationFrame(frame);
      frame = 0;
      onContextLost();
    };

    const bindings = [
      {
        add: () => canvas.addEventListener('pointerdown', down),
        remove: () => canvas.removeEventListener('pointerdown', down),
      },
      {
        add: () => canvas.addEventListener('pointermove', move),
        remove: () => canvas.removeEventListener('pointermove', move),
      },
      {
        add: () => canvas.addEventListener('pointerup', end),
        remove: () => canvas.removeEventListener('pointerup', end),
      },
      {
        add: () => canvas.addEventListener('pointercancel', end),
        remove: () => canvas.removeEventListener('pointercancel', end),
      },
      {
        add: () => canvas.addEventListener('lostpointercapture', end),
        remove: () => canvas.removeEventListener('lostpointercapture', end),
      },
      {
        add: () => canvas.addEventListener('webglcontextlost', lost),
        remove: () => canvas.removeEventListener('webglcontextlost', lost),
      },
    ];

    stop = () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver?.disconnect();
      bindings.forEach(({ remove }) => remove());
    };

    bindings.forEach(({ add }) => add());
    resizeObserver.observe(canvas);
    intersectionObserver?.observe(canvas);
    resize();

    return {
      dispose,
      update(props) {
        const { shape, length, finish, colorHex, resetSignal } = props;
        if (previous && previous.resetSignal !== resetSignal) {
          targetX = DEFAULT_ORBIT_X;
          targetY = DEFAULT_ORBIT_Y;
        }

        const id = `${shape}-${length}` as const;
        let geometry = cache.get(id);
        if (!geometry) {
          geometry = own(nailSurface(shape, length));
          cache.set(id, geometry);
        }

        for (const { nail, flower } of nails) {
          nail.geometry = geometry;
          flower.visible = finish === 'relieve-floral';
          flower.position.set(0.025, LENGTH[length] * 0.45, 0.37);
        }

        if (previous?.finish !== finish || previous.colorHex !== colorHex) {
          const tint = new THREE.Color(colorHex);
          const cat = finish === 'cat-eye';
          const french = finish === 'french';
          const chrome = finish === 'chrome-oro';
          const mirror = finish === 'vino-espejo';

          texture?.dispose();
          texture = cat || french ? finishTexture(finish, tint) : null;
          gel.map = texture;
          gel.color.copy(tint);
          if (french && texture) gel.color.set('#ffffff');
          if (chrome) gel.color.lerp(new THREE.Color('#EAC78E'), 0.58);
          gel.metalness = chrome ? 0.88 : cat ? 0.35 : mirror ? 0.16 : 0.02;
          gel.roughness = mirror ? 0.05 : chrome ? 0.12 : cat ? 0.14 : 0.2;
          gel.iridescence = chrome ? 0.9 : cat ? 0.85 : 0;
          gel.clearcoatRoughness = mirror ? 0.02 : 0.04;
          gel.needsUpdate = true;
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
