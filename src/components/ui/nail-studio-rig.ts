import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { loadHandModel } from '@/lib/pageMedia';

export type HandPoseId = 'showcase' | 'straight' | 'claw';

export interface NailMount {
  id: 'thumb' | 'index' | 'middle' | 'ring' | 'pinky';
  group: THREE.Group;
  widthMeters: number;
  lengthScale: number;
  hasFloralAccent: boolean;
}

export interface RiggedHand {
  root: THREE.Group;
  nails: readonly NailMount[];
  updatePose: (targetPose: HandPoseId, dt: number) => void;
  dispose: () => void;
}

type FingerId = NailMount['id'];

type JointAngles = [
  mcpFlex: number,
  pipFlex: number,
  dipFlex: number,
  spreadY: number,
  rollZ: number,
];

interface PoseDefinition {
  pitchX: number;
  yawY: number;
  fingers: Record<FingerId, Readonly<JointAngles>>;
}

interface FingerDefinition {
  id: FingerId;
  bonePrefix: string;
  cuticleZ: number;
  dorsalY: number;
  offsetX: number;
  widthMeters: number;
  lengthScale: number;
  hasFloralAccent: boolean;
}

interface RestBone {
  bone: THREE.Bone;
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
}

interface ChainJoint {
  rest: RestBone;
  localPosition: THREE.Vector3;
  localQuaternion: THREE.Quaternion;
}

interface FingerRig {
  definition: FingerDefinition;
  chain: readonly ChainJoint[];
  angles: JointAngles;
  thumbRollCorrection: number;
}

const HAND_SCALE = 14.5;

const POSE_DAMPING = 9;
const PRESENTATION_DAMPING = 8;

const THUMB_ROLL_MULTIPLIER = 0.38;
const THUMB_ROLL_LIMIT = 0.55;

const WRIST_Y = 0.0558;
const FINGERTIP_Y = -0.122;
const HAND_CENTER_Y = (WRIST_Y + FINGERTIP_Y) * 0.5;

// Measurements are expressed in meters in distal-bone local space.
// -Z follows the fingertip, +Y points dorsally, and X spans the nail bed.
const FINGERS: readonly FingerDefinition[] = [
  {
    id: 'thumb',
    bonePrefix: 'thumb',
    cuticleZ: -0.0082,
    dorsalY: 0.0049,
    offsetX: -0.0004,
    widthMeters: 0.014,
    lengthScale: 0.92,
    hasFloralAccent: false,
  },
  {
    id: 'index',
    bonePrefix: 'index-finger',
    cuticleZ: -0.0068,
    dorsalY: 0.0051,
    offsetX: 0.0002,
    widthMeters: 0.011,
    lengthScale: 0.98,
    hasFloralAccent: false,
  },
  {
    id: 'middle',
    bonePrefix: 'middle-finger',
    cuticleZ: -0.0076,
    dorsalY: 0.0054,
    offsetX: 0,
    widthMeters: 0.0116,
    lengthScale: 1.04,
    hasFloralAccent: true,
  },
  {
    id: 'ring',
    bonePrefix: 'ring-finger',
    cuticleZ: -0.0072,
    dorsalY: 0.0054,
    offsetX: 0.0001,
    widthMeters: 0.0106,
    lengthScale: 0.99,
    hasFloralAccent: true,
  },
  {
    id: 'pinky',
    bonePrefix: 'pinky-finger',
    cuticleZ: -0.0064,
    dorsalY: 0.005,
    offsetX: 0,
    widthMeters: 0.009,
    lengthScale: 0.84,
    hasFloralAccent: false,
  },
];

// Joint angles and presentation rotations are expressed in radians.
// Finger tuples contain [MCP, PIP, DIP, spreadY, rollZ].
// The thumb uses its metacarpal, proximal, and distal joints.
const POSES: Record<HandPoseId, PoseDefinition> = {
  showcase: {
    pitchX: 0.22,
    yawY: -0.14,
    fingers: {
      thumb: [-0.14, -0.22, -0.12, 0.14, 0],
      index: [-0.26, -0.32, -0.14, 0.032, 0],
      middle: [-0.34, -0.4, -0.16, 0.004, 0],
      ring: [-0.44, -0.48, -0.2, -0.024, 0],
      pinky: [-0.54, -0.56, -0.22, -0.056, 0],
    },
  },
  straight: {
    pitchX: 0,
    yawY: 0,
    fingers: {
      thumb: [-0.02, -0.03, -0.02, 0.14, 0],
      index: [-0.02, -0.02, -0.01, 0.08, 0],
      middle: [-0.01, -0.01, 0, 0.015, 0],
      ring: [-0.02, -0.02, -0.01, -0.045, 0],
      pinky: [-0.03, -0.03, -0.02, -0.105, 0],
    },
  },
  claw: {
    pitchX: 0.66,
    yawY: 0.05,
    fingers: {
      thumb: [-0.18, -0.36, -0.24, 0.26, 0],
      index: [-0.5, -0.78, -0.3, 0.12, 0],
      middle: [-0.55, -0.84, -0.32, 0.03, 0],
      ring: [-0.6, -0.88, -0.34, -0.055, 0],
      pinky: [-0.66, -0.92, -0.36, -0.145, 0],
    },
  },
};

const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Y = new THREE.Vector3(0, 1, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);

// Nail geometry grows along local +Y, with its convex surface facing +Z.
// Rotate those axes onto distal-bone -Z and +Y respectively.
const NAIL_ORIENTATION = new THREE.Quaternion().setFromAxisAngle(
  AXIS_X,
  -Math.PI / 2,
);

const HAND_ORIENTATION = new THREE.Quaternion().setFromRotationMatrix(
  new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(0, -1, 0),
    new THREE.Vector3(1, 0, 0),
  ),
);

function getRestBone(
  bones: ReadonlyMap<string, RestBone>,
  name: string,
): RestBone {
  const rest = bones.get(name);

  if (!rest) {
    throw new Error(`Missing WebXR hand bone "${name}".`);
  }

  return rest;
}

function createFingerChain(
  definition: FingerDefinition,
  bones: ReadonlyMap<string, RestBone>,
): ChainJoint[] {
  const prefix = definition.bonePrefix;

  const names = [
    `${prefix}-metacarpal`,
    `${prefix}-phalanx-proximal`,
    ...(definition.id === 'thumb'
      ? []
      : [`${prefix}-phalanx-intermediate`]),
    `${prefix}-phalanx-distal`,
    `${prefix}-tip`,
  ];

  const chain: ChainJoint[] = [];
  let parent: RestBone | undefined;

  // The WebXR armature stores sibling bones in a shared coordinate space.
  // Recover parent-relative rest transforms for forward kinematics.
  for (const name of names) {
    const rest = getRestBone(bones, name);

    const localPosition = rest.position.clone();
    const localQuaternion = rest.quaternion.clone();

    if (parent) {
      const inverseParent = parent.quaternion.clone().invert();

      localPosition.sub(parent.position).applyQuaternion(inverseParent);
      localQuaternion.premultiply(inverseParent).normalize();
    }

    chain.push({
      rest,
      localPosition,
      localQuaternion,
    });

    parent = rest;
  }

  return chain;
}

function calculateThumbRoll(distal: RestBone): number {
  const viewer = AXIS_X.clone().applyQuaternion(
    distal.quaternion.clone().invert(),
  );

  const projectedLengthSq =
    viewer.x * viewer.x + viewer.y * viewer.y;

  if (projectedLengthSq < 1e-8) {
    return 0;
  }

  const correction = Math.atan2(-viewer.x, viewer.y);

  return THREE.MathUtils.clamp(
    correction * THUMB_ROLL_MULTIPLIER,
    -THUMB_ROLL_LIMIT,
    THUMB_ROLL_LIMIT,
  );
}

function createNailMount(
  definition: FingerDefinition,
  distal: THREE.Bone,
): NailMount {
  const group = new THREE.Group();

  group.name = `NailMount-${definition.id}`;

  // Anchor the geometry origin at the measured cuticle line.
  // Parenting directly to the distal bone preserves this registration
  // throughout flexion, presentation changes, and external orbit rotation.
  group.position.set(
    definition.offsetX,
    definition.dorsalY,
    definition.cuticleZ,
  );

  group.quaternion.copy(NAIL_ORIENTATION);
  group.updateMatrix();

  distal.add(group);

  return {
    id: definition.id,
    group,
    widthMeters: definition.widthMeters,
    lengthScale: definition.lengthScale,
    hasFloralAccent: definition.hasFloralAccent,
  };
}

function dampJointAngles(
  current: JointAngles,
  target: Readonly<JointAngles>,
  delta: number,
): void {
  current[0] = THREE.MathUtils.damp(
    current[0],
    target[0],
    POSE_DAMPING,
    delta,
  );

  current[1] = THREE.MathUtils.damp(
    current[1],
    target[1],
    POSE_DAMPING,
    delta,
  );

  current[2] = THREE.MathUtils.damp(
    current[2],
    target[2],
    POSE_DAMPING,
    delta,
  );

  current[3] = THREE.MathUtils.damp(
    current[3],
    target[3],
    POSE_DAMPING,
    delta,
  );

  current[4] = THREE.MathUtils.damp(
    current[4],
    target[4],
    POSE_DAMPING,
    delta,
  );
}

function disposeOriginalMaterials(
  materials: ReadonlySet<THREE.Material>,
  skinMaterial: THREE.Material,
): void {
  const textures = new Set<THREE.Texture>();
  const retainedTextures = new Set<THREE.Texture>();

  for (const value of Object.values(skinMaterial)) {
    if (value instanceof THREE.Texture) {
      retainedTextures.add(value);
    }
  }

  for (const material of materials) {
    if (material === skinMaterial) {
      continue;
    }

    for (const value of Object.values(material)) {
      if (value instanceof THREE.Texture && !retainedTextures.has(value)) {
        textures.add(value);
      }
    }

    material.dispose();
  }

  for (const texture of textures) {
    texture.dispose();
  }
}

export async function loadRiggedHand(
  skinMaterial: THREE.Material,
): Promise<RiggedHand> {
  const loader = new GLTFLoader();
  const gltf = await loader.parseAsync(await loadHandModel(), '/models/');

  // External positioning and unrestricted user orbit belong to root.
  // Pose-specific presentation is isolated on the nested pivot.
  const root = new THREE.Group();
  root.name = 'NailStudioHand';

  const posePivot = new THREE.Group();
  posePivot.name = 'HandPosePivot';

  posePivot.rotation.set(
    POSES.showcase.pitchX,
    POSES.showcase.yawY,
    0,
    'YXZ',
  );

  const orientationGroup = new THREE.Group();
  orientationGroup.name = 'HandOrientation';
  orientationGroup.quaternion.copy(HAND_ORIENTATION);
  orientationGroup.scale.setScalar(HAND_SCALE);
  orientationGroup.position.y = HAND_CENTER_Y * HAND_SCALE;

  root.add(posePivot);
  posePivot.add(orientationGroup);
  orientationGroup.add(gltf.scene);

  const restBones = new Map<string, RestBone>();
  const geometries = new Set<THREE.BufferGeometry>();
  const originalMaterials = new Set<THREE.Material>();
  const skeletons = new Set<THREE.Skeleton>();
  const skinnedMeshes: THREE.SkinnedMesh[] = [];
  const fingers: FingerRig[] = [];
  const nails: NailMount[] = [];

  let disposed = false;

  const dispose = (): void => {
    if (disposed) {
      return;
    }

    disposed = true;

    // Nail geometry and materials remain owned by the studio renderer.
    for (const mount of nails) {
      mount.group.removeFromParent();
    }

    for (const geometry of geometries) {
      geometry.dispose();
    }

    for (const skeleton of skeletons) {
      skeleton.dispose();
    }

    disposeOriginalMaterials(originalMaterials, skinMaterial);

    root.removeFromParent();
    orientationGroup.remove(gltf.scene);
    posePivot.clear();
    root.clear();

    restBones.clear();
    geometries.clear();
    originalMaterials.clear();
    skeletons.clear();

    skinnedMeshes.length = 0;
    fingers.length = 0;
    nails.length = 0;
  };

  try {
    root.updateMatrixWorld(true);

    gltf.scene.traverse((object) => {
      if (object instanceof THREE.Bone) {
        restBones.set(object.name, {
          bone: object,
          position: object.position.clone(),
          quaternion: object.quaternion.clone(),
        });
      }

      if (object instanceof THREE.Mesh) {
        geometries.add(object.geometry);

        const materials = Array.isArray(object.material)
          ? object.material
          : [object.material];

        for (const material of materials) {
          originalMaterials.add(material);
        }
      }

      if (object instanceof THREE.SkinnedMesh) {
        skinnedMeshes.push(object);
        skeletons.add(object.skeleton);

        object.material = skinMaterial;
        object.frustumCulled = false;
        object.geometry.computeVertexNormals();
      }
    });

    if (skinnedMeshes.length === 0) {
      throw new Error('The WebXR hand model contains no SkinnedMesh.');
    }

    const wrist = getRestBone(restBones, 'wrist');
    const armature = wrist.bone.parent;

    if (!armature) {
      throw new Error('The WebXR hand is missing its armature.');
    }

    for (const rest of restBones.values()) {
      if (rest.bone.parent !== armature) {
        throw new Error(
          `Expected a flat WebXR armature at bone "${rest.bone.name}".`,
        );
      }
    }

    for (const definition of FINGERS) {
      const chain = createFingerChain(definition, restBones);

      const distalRest = getRestBone(
        restBones,
        `${definition.bonePrefix}-phalanx-distal`,
      );

      const mount = createNailMount(definition, distalRest.bone);
      const initialAngles = POSES.showcase.fingers[definition.id];

      const finger: FingerRig = {
        definition,
        chain,
        angles: [
          initialAngles[0],
          initialAngles[1],
          initialAngles[2],
          initialAngles[3],
          initialAngles[4],
        ],
        thumbRollCorrection:
          definition.id === 'thumb' ? calculateThumbRoll(distalRest) : 0,
      };

      fingers.push(finger);
      nails.push(mount);
    }

    // Reuse rotation objects throughout the animation loop.
    const flexRotation = new THREE.Quaternion();
    const spreadRotation = new THREE.Quaternion();
    const rollRotation = new THREE.Quaternion();

    const applyFingerPose = (finger: FingerRig): void => {
      const { definition, chain, angles, thumbRollCorrection } = finger;

      const [mcpFlex, pipFlex, dipFlex, spreadY, rollZ] = angles;
      const isThumb = definition.id === 'thumb';

      let parent: THREE.Bone | undefined;

      for (let index = 0; index < chain.length; index += 1) {
        const joint = chain[index];

        if (!joint) {
          continue;
        }

        const { rest, localPosition, localQuaternion } = joint;
        const { bone } = rest;

        // Reconstruct each joint from its immutable rest transform.
        // This prevents cumulative drift during repeated pose changes.
        if (parent) {
          bone.position
            .copy(localPosition)
            .applyQuaternion(parent.quaternion)
            .add(parent.position);

          bone.quaternion.copy(parent.quaternion).multiply(localQuaternion);
        } else {
          bone.position.copy(rest.position);
          bone.quaternion.copy(rest.quaternion);
        }

        let flex = 0;
        let spread = 0;
        let roll = 0;

        if (isThumb) {
          // Distribute axial correction across the thumb chain to keep
          // the distal nail visible while limiting local skin torsion.
          switch (index) {
            case 0:
              flex = mcpFlex;
              spread = spreadY;
              roll = thumbRollCorrection * 0.45 + rollZ;
              break;

            case 1:
              flex = pipFlex;
              roll = thumbRollCorrection * 0.35;
              break;

            case 2:
              flex = dipFlex;
              roll = thumbRollCorrection * 0.2;
              break;
          }
        } else {
          switch (index) {
            case 1:
              flex = mcpFlex;
              spread = spreadY;
              roll = rollZ;
              break;

            case 2:
              flex = pipFlex;
              break;

            case 3:
              flex = dipFlex;
              break;
          }
        }

        // Apply lateral separation before flexion so curled fingers
        // retain their individual radial trajectories.
        if (spread !== 0) {
          spreadRotation.setFromAxisAngle(AXIS_Y, spread);
          bone.quaternion.multiply(spreadRotation);
        }

        if (flex !== 0) {
          flexRotation.setFromAxisAngle(AXIS_X, flex);
          bone.quaternion.multiply(flexRotation);
        }

        if (roll !== 0) {
          rollRotation.setFromAxisAngle(AXIS_Z, roll);
          bone.quaternion.multiply(rollRotation);
        }

        bone.quaternion.normalize();
        bone.updateMatrix();

        parent = bone;
      }
    };

    const updatePose = (targetPose: HandPoseId, dt: number): void => {
      if (disposed) {
        return;
      }

      const delta = Number.isFinite(dt) ? Math.max(0, dt) : 0;
      const pose = POSES[targetPose];

      // Preserve the caller's root transform and independent 360° orbit.
      posePivot.rotation.x = THREE.MathUtils.damp(
        posePivot.rotation.x,
        pose.pitchX,
        PRESENTATION_DAMPING,
        delta,
      );

      posePivot.rotation.y = THREE.MathUtils.damp(
        posePivot.rotation.y,
        pose.yawY,
        PRESENTATION_DAMPING,
        delta,
      );

      for (const finger of fingers) {
        const target = pose.fingers[finger.definition.id];

        dampJointAngles(finger.angles, target, delta);
        applyFingerPose(finger);
      }

      // Refresh attached skin bind matrices before skeleton evaluation.
      // Distal-bone nail mounts inherit the updated transforms here.
      root.updateMatrixWorld(true);

      for (const mesh of skinnedMeshes) {
        mesh.skeleton.update();
      }
    };

    // Initialize directly in the showcase pose before the first render.
    updatePose('showcase', 0);

    root.updateMatrixWorld(true);

    for (const mesh of skinnedMeshes) {
      mesh.skeleton.update();
      mesh.computeBoundingBox();
      mesh.computeBoundingSphere();
    }

    return {
      root,
      nails,
      updatePose,
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
