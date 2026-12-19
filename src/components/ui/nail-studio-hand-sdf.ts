import * as THREE from 'three';
import type { FingerSpec } from './nail-studio-skin';

export interface NailAnchor {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  radius: number;
}

export interface SeamlessHandResult {
  geometry: THREE.BufferGeometry;
  anchors: readonly NailAnchor[];
}

interface Segment {
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
  invLengthSq: number;
  radius: number;
  deltaRadius: number;
}

interface FingerField {
  spec: FingerSpec;
  rotation: THREE.Quaternion;
  lateral: THREE.Vector3;
  points: THREE.Vector3[];
  segments: Segment[];
  min: THREE.Vector3;
  max: THREE.Vector3;
  distalRadius: number;
}

const NX = 46;
const NY = 56;
const NZ = 26;
const EPSILON = 0.004;

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function smoothstep(a: number, b: number, value: number): number {
  const t = clamp01((value - a) / (b - a));
  return t * t * (3 - 2 * t);
}

function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0);
  return Math.min(a, b) - (h * h) / (4 * k);
}

function ellipsoid(
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number,
): number {
  const ax = x / rx;
  const ay = y / ry;
  const az = z / rz;
  const bx = ax / rx;
  const by = ay / ry;
  const bz = az / rz;
  const k0 = Math.sqrt(ax * ax + ay * ay + az * az);
  const k1 = Math.sqrt(bx * bx + by * by + bz * bz);

  return k1 > 1e-10 ? (k0 * (k0 - 1)) / k1 : -Math.min(rx, ry, rz);
}

function makeSegment(
  a: THREE.Vector3,
  b: THREE.Vector3,
  radiusA: number,
  radiusB: number,
): Segment {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;

  return {
    x: a.x,
    y: a.y,
    z: a.z,
    dx,
    dy,
    dz,
    invLengthSq: 1 / Math.max(dx * dx + dy * dy + dz * dz, 1e-12),
    radius: radiusA,
    deltaRadius: radiusB - radiusA,
  };
}

function capsule(
  x: number,
  y: number,
  z: number,
  segment: Segment,
): number {
  const px = x - segment.x;
  const py = y - segment.y;
  const pz = z - segment.z;
  const t = clamp01(
    (px * segment.dx + py * segment.dy + pz * segment.dz) *
      segment.invLengthSq,
  );

  const dx = px - segment.dx * t;
  const dy = py - segment.dy * t;
  const dz = pz - segment.dz * t;

  return (
    Math.sqrt(dx * dx + dy * dy + dz * dz) -
    segment.radius -
    segment.deltaRadius * t
  );
}

function arcPoint(
  spec: FingerSpec,
  rotation: THREE.Quaternion,
  t: number,
): THREE.Vector3 {
  const bend = spec.curlX * t;
  const distance = spec.length * t;
  const y =
    Math.abs(bend) < 1e-7 ? distance : (distance * Math.sin(bend)) / bend;
  const halfSin = Math.sin(bend * 0.5);
  const z =
    Math.abs(bend) < 1e-7
      ? distance * bend * 0.5
      : (distance * 2 * halfSin * halfSin) / bend;

  return new THREE.Vector3(0, y, z)
    .applyQuaternion(rotation)
    .add(new THREE.Vector3(spec.basePos[0], spec.basePos[1], spec.basePos[2]));
}

function createFinger(spec: FingerSpec): FingerField {
  const rotation = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(spec.baseRot[0], spec.baseRot[1], spec.baseRot[2], 'XYZ'),
  );
  const lateral = new THREE.Vector3(1, 0, 0).applyQuaternion(rotation);
  const thumb = spec.id === 'thumb';
  const distalRadius = spec.radius * (thumb ? 0.79 : 0.74);
  const tip = 1 - distalRadius / spec.length;

  const points = [
    arcPoint(spec, rotation, 0),
    arcPoint(spec, rotation, tip * 0.43),
    arcPoint(spec, rotation, tip * 0.74),
    arcPoint(spec, rotation, tip),
  ];

  const radii = [
    spec.radius * 0.98,
    spec.radius * 0.88,
    spec.radius * 0.78,
    distalRadius,
  ];

  const segments = [
    makeSegment(points[0], points[1], radii[0], radii[1]),
    makeSegment(points[1], points[2], radii[1], radii[2]),
    makeSegment(points[2], points[3], radii[2], radii[3]),
  ];

  const bounds = new THREE.Box3().setFromPoints(points);
  bounds.expandByScalar(spec.radius + (thumb ? 0.26 : 0.16));

  return {
    spec,
    rotation,
    lateral,
    points,
    segments,
    min: bounds.min,
    max: bounds.max,
    distalRadius,
  };
}

export function buildSeamlessHandGeometry(
  specs: readonly FingerSpec[],
): SeamlessHandResult {
  const fingers = specs.map(createFinger);
  const thumb = fingers.find((finger) => finger.spec.id === 'thumb');
  const digits = fingers
    .filter((finger) => finger.spec.id !== 'thumb')
    .sort((a, b) => a.spec.basePos[0] - b.spec.basePos[0]);

  let left = Infinity;
  let right = -Infinity;
  let top = 0;
  let centerZ = 0;

  for (const finger of digits) {
    const { basePos, radius } = finger.spec;
    left = Math.min(left, basePos[0] - radius);
    right = Math.max(right, basePos[0] + radius);
    top += basePos[1];
    centerZ += basePos[2];
  }

  if (digits.length > 0) {
    top /= digits.length;
    centerZ /= digits.length;
  } else {
    left = -0.82;
    right = 1.18;
    top = -0.105;
  }

  const centerX = (left + right) * 0.5;
  const halfWidth = Math.max(0.85, (right - left) * 0.5);
  const palmY = top - 0.83;
  const palmZ = centerZ - 0.035;
  const wristX = centerX + 0.035;
  const wristY = top - 2.04;
  const wristZ = palmZ - 0.055;

  const thumbBase = thumb
    ? thumb.points[0]
    : new THREE.Vector3(centerX - halfWidth, top - 0.72, palmZ + 0.2);

  const thenarX = centerX - halfWidth * 0.62;
  const thenarY = top - 0.91;
  const thenarZ = palmZ + 0.095;

  const metacarpal = makeSegment(
    new THREE.Vector3(
      centerX - halfWidth * 0.35,
      top - 1.38,
      palmZ + 0.035,
    ),
    thumbBase,
    0.345,
    thumb ? thumb.spec.radius * 0.96 : 0.275,
  );

  const min = new THREE.Vector3(
    centerX - halfWidth * 1.14,
    wristY - 0.48,
    palmZ - 0.58,
  );
  const max = new THREE.Vector3(
    centerX + halfWidth * 1.14,
    top + 0.38,
    palmZ + 0.61,
  );

  for (const finger of fingers) {
    const padding = finger.spec.radius + 0.085;

    for (const point of finger.points) {
      min.x = Math.min(min.x, point.x - padding);
      min.y = Math.min(min.y, point.y - padding);
      min.z = Math.min(min.z, point.z - padding);
      max.x = Math.max(max.x, point.x + padding);
      max.y = Math.max(max.y, point.y + padding);
      max.z = Math.max(max.z, point.z + padding);
    }
  }

  min.addScalar(-0.075);
  max.addScalar(0.075);

  const stepX = (max.x - min.x) / NX;
  const stepY = (max.y - min.y) / NY;
  const stepZ = (max.z - min.z) / NZ;

  function fingerSdf(
    x: number,
    y: number,
    z: number,
    finger: FingerField,
  ): number {
    const segments = finger.segments;
    const k = finger.spec.radius * 0.135;

    return smin(
      smin(
        capsule(x, y, z, segments[0]),
        capsule(x, y, z, segments[1]),
        k,
      ),
      capsule(x, y, z, segments[2]),
      k * 0.85,
    );
  }

  function handSdf(x: number, y: number, z: number): number {
    const px = x - centerX;
    const py = y - palmY;
    const across = px / halfWidth;
    const acrossSq = across * across;

    const arch =
      0.072 * (1 - Math.min(1.4, acrossSq)) -
      0.032 * across -
      0.023 * py * py;

    const hollow =
      0.078 * Math.max(0, 1 - acrossSq * 1.55 - py * py * 1.85);

    const pz = z - palmZ - arch;
    const palmar = smoothstep(0.015, 0.27, -pz);
    const depth = 0.355 - 0.035 * Math.min(1, acrossSq);
    const width = halfWidth * (0.965 + 0.075 * smoothstep(-0.8, 0.5, py));

    let body = ellipsoid(px, py, pz - hollow * palmar, width, 1.055, depth);

    const knuckleBody = ellipsoid(
      px,
      y - top + 0.32 + 0.095 * acrossSq,
      z - palmZ - 0.045 + 0.052 * acrossSq,
      halfWidth * 1.01,
      0.43,
      0.279,
    );

    body = smin(body, knuckleBody, 0.17);

    const wristT = clamp01((y - wristY) / 0.94);
    const wristRadius = halfWidth * (0.535 + 0.115 * wristT);
    const wristDepth = 0.238 + 0.048 * wristT;
    const wristCenterY = Math.max(wristY, Math.min(wristY + 0.91, y));

    const wrist = ellipsoid(
      x - wristX + 0.025 * wristT,
      y - wristCenterY,
      z - wristZ - 0.045 * wristT,
      wristRadius,
      0.32,
      wristDepth,
    );

    body = smin(body, wrist, 0.28);

    if (thumb) {
      const tx = x - thenarX;
      const ty = y - thenarY;

      const thenar = ellipsoid(
        tx * 0.921061 + ty * 0.389418,
        -tx * 0.389418 + ty * 0.921061,
        z - thenarZ,
        0.405,
        0.651,
        0.352,
      );

      body = smin(body, thenar, 0.22);
      body = smin(body, capsule(x, y, z, metacarpal), 0.22);

      if (
        x >= thumb.min.x &&
        x <= thumb.max.x &&
        y >= thumb.min.y &&
        y <= thumb.max.y &&
        z >= thumb.min.z &&
        z <= thumb.max.z
      ) {
        body = smin(body, fingerSdf(x, y, z, thumb), 0.22);
      }
    }

    let nearest = Infinity;
    let second = Infinity;

    for (let i = 0; i < digits.length; i++) {
      const finger = digits[i];

      if (
        x < finger.min.x ||
        x > finger.max.x ||
        y < finger.min.y ||
        y > finger.max.y ||
        z < finger.min.z ||
        z > finger.max.z
      ) {
        continue;
      }

      const distance = fingerSdf(x, y, z, finger);

      if (distance < nearest) {
        second = nearest;
        nearest = distance;
      } else if (distance < second) {
        second = distance;
      }
    }

    if (nearest !== Infinity) {
      const web = smoothstep(top + 0.035, top + 0.32, y);

      if (second !== Infinity && web > 0) {
        const clearance = Math.max(0.041, stepX * 0.64);
        const separation = clearance - (second - nearest) * 0.5;
        const separated = -smin(-nearest, -separation, 0.031);

        nearest += (separated - nearest) * web;
      }

      body = smin(body, nearest, 0.13);
    }

    return body;
  }

  function gradient(
    x: number,
    y: number,
    z: number,
    target: THREE.Vector3,
  ): THREE.Vector3 {
    return target
      .set(
        handSdf(x + EPSILON, y, z) - handSdf(x - EPSILON, y, z),
        handSdf(x, y + EPSILON, z) - handSdf(x, y - EPSILON, z),
        handSdf(x, y, z + EPSILON) - handSdf(x, y, z - EPSILON),
      )
      .normalize();
  }

  const gx = NX + 1;
  const gy = NY + 1;
  const gridPlane = gx * gy;
  const cellPlane = NX * NY;

  const field = new Float32Array(gridPlane * (NZ + 1));
  const cells = new Int32Array(cellPlane * NZ);
  cells.fill(-1);

  for (let k = 0; k <= NZ; k++) {
    const z = min.z + k * stepZ;

    for (let j = 0; j <= NY; j++) {
      const y = min.y + j * stepY;
      const row = k * gridPlane + j * gx;

      for (let i = 0; i <= NX; i++) {
        field[row + i] = handSdf(min.x + i * stepX, y, z);
      }
    }
  }

  const positions: number[] = [];
  const indices: number[] = [];

  const cornerOffsets = [
    0,
    1,
    gx,
    gx + 1,
    gridPlane,
    gridPlane + 1,
    gridPlane + gx,
    gridPlane + gx + 1,
  ];

  const edgeStarts = [0, 2, 4, 6, 0, 1, 4, 5, 0, 1, 2, 3];
  const edgeEnds = [1, 3, 5, 7, 2, 3, 6, 7, 4, 5, 6, 7];
  const corners = new Float32Array(8);

  for (let k = 0; k < NZ; k++) {
    for (let j = 0; j < NY; j++) {
      const gridRow = k * gridPlane + j * gx;
      const cellRow = k * cellPlane + j * NX;

      for (let i = 0; i < NX; i++) {
        const origin = gridRow + i;
        let mask = 0;

        for (let c = 0; c < 8; c++) {
          const distance = field[origin + cornerOffsets[c]];
          corners[c] = distance;

          if (distance < 0) {
            mask |= 1 << c;
          }
        }

        if (mask === 0 || mask === 255) {
          continue;
        }

        let sx = 0;
        let sy = 0;
        let sz = 0;
        let count = 0;

        for (let e = 0; e < 12; e++) {
          const a = edgeStarts[e];
          const b = edgeEnds[e];
          const da = corners[a];
          const db = corners[b];

          if ((da < 0) === (db < 0)) {
            continue;
          }

          const t = da / (da - db);

          sx += (a & 1) + (e < 4 ? t : 0);
          sy += ((a >> 1) & 1) + (e >= 4 && e < 8 ? t : 0);
          sz += ((a >> 2) & 1) + (e >= 8 ? t : 0);
          count++;
        }

        if (count === 0) {
          continue;
        }

        cells[cellRow + i] = positions.length / 3;

        positions.push(
          min.x + (i + sx / count) * stepX,
          min.y + (j + sy / count) * stepY,
          min.z + (k + sz / count) * stepZ,
        );
      }
    }
  }

  const vertexCount = positions.length / 3;
  const sums = new Float64Array(positions.length);
  const degrees = new Uint16Array(vertexCount);

  function connect(a: number, b: number): void {
    const ia = a * 3;
    const ib = b * 3;

    sums[ia] += positions[ib];
    sums[ia + 1] += positions[ib + 1];
    sums[ia + 2] += positions[ib + 2];

    sums[ib] += positions[ia];
    sums[ib + 1] += positions[ia + 1];
    sums[ib + 2] += positions[ia + 2];

    degrees[a]++;
    degrees[b]++;
  }

  function distanceSq(a: number, b: number): number {
    const ia = a * 3;
    const ib = b * 3;
    const dx = positions[ia] - positions[ib];
    const dy = positions[ia + 1] - positions[ib + 1];
    const dz = positions[ia + 2] - positions[ib + 2];

    return dx * dx + dy * dy + dz * dz;
  }

  function emitQuad(
    a: number,
    b: number,
    c: number,
    d: number,
    outward: boolean,
  ): void {
    if (a < 0 || b < 0 || c < 0 || d < 0) {
      return;
    }

    connect(a, b);
    connect(b, c);
    connect(c, d);
    connect(d, a);

    if (distanceSq(a, c) <= distanceSq(b, d)) {
      if (outward) {
        indices.push(a, b, c, a, c, d);
      } else {
        indices.push(a, c, b, a, d, c);
      }
    } else if (outward) {
      indices.push(a, b, d, b, c, d);
    } else {
      indices.push(a, d, b, b, d, c);
    }
  }

  for (let k = 0; k < NZ; k++) {
    for (let j = 0; j < NY; j++) {
      const gridRow = k * gridPlane + j * gx;
      const cellRow = k * cellPlane + j * NX;

      for (let i = 0; i < NX; i++) {
        const gridIndex = gridRow + i;
        const cellIndex = cellRow + i;
        const a = cells[cellIndex];

        if (a < 0) {
          continue;
        }

        const inside = field[gridIndex] < 0;

        if (j > 0 && k > 0 && inside !== (field[gridIndex + 1] < 0)) {
          emitQuad(
            a,
            cells[cellIndex - NX],
            cells[cellIndex - NX - cellPlane],
            cells[cellIndex - cellPlane],
            inside,
          );
        }

        if (i > 0 && k > 0 && inside !== (field[gridIndex + gx] < 0)) {
          emitQuad(
            a,
            cells[cellIndex - cellPlane],
            cells[cellIndex - cellPlane - 1],
            cells[cellIndex - 1],
            inside,
          );
        }

        if (i > 0 && j > 0 && inside !== (field[gridIndex + gridPlane] < 0)) {
          emitQuad(
            a,
            cells[cellIndex - 1],
            cells[cellIndex - 1 - NX],
            cells[cellIndex - NX],
            inside,
          );
        }
      }
    }
  }

  const vertices = new Float32Array(positions.length);
  const normals = new Float32Array(positions.length);
  const colors = new Float32Array(positions.length);
  const uvs = new Float32Array(vertexCount * 2);

  const normal = new THREE.Vector3();
  const invWidth = 1 / (max.x - min.x);
  const invHeight = 1 / (max.y - min.y);

  for (let i = 0; i < vertexCount; i++) {
    const offset = i * 3;
    const degree = degrees[i];
    const weight = degree > 0 ? 0.35 / degree : 0;
    const retain = degree > 0 ? 0.65 : 1;

    let x = positions[offset] * retain + sums[offset] * weight;
    let y = positions[offset + 1] * retain + sums[offset + 1] * weight;
    let z = positions[offset + 2] * retain + sums[offset + 2] * weight;

    const distance = handSdf(x, y, z);
    gradient(x, y, z, normal);

    x -= distance * normal.x;
    y -= distance * normal.y;
    z -= distance * normal.z;

    gradient(x, y, z, normal);

    vertices[offset] = x;
    vertices[offset + 1] = y;
    vertices[offset + 2] = z;

    normals[offset] = normal.x;
    normals[offset + 1] = normal.y;
    normals[offset + 2] = normal.z;

    uvs[i * 2] = (x - min.x) * invWidth;
    uvs[i * 2 + 1] = (y - min.y) * invHeight;

    let blush = 0;
    let webOcclusion = 0;

    for (let f = 0; f < fingers.length; f++) {
      const finger = fingers[f];
      const radius = finger.spec.radius;
      const invRadiusSq = 1 / (radius * radius);
      const points = finger.points;

      const tip = points[3];
      const tx = x - tip.x;
      const ty = y - tip.y;
      const tz = z - tip.z;
      const tipDistance = (tx * tx + ty * ty + tz * tz) * invRadiusSq;

      blush = Math.max(
        blush,
        0.72 * (1 - smoothstep(0.42, 3.25, tipDistance)),
      );

      for (let p = 0; p < 3; p++) {
        const joint = points[p];
        const dx = x - joint.x;
        const dy = y - joint.y;
        const dz = z - joint.z;
        const jointDistance = (dx * dx + dy * dy + dz * dz) * invRadiusSq;

        blush = Math.max(
          blush,
          (p === 0 ? 0.37 : 0.28) *
            (1 - smoothstep(0.65, 2.35, jointDistance)),
        );
      }
    }

    for (let f = 1; f < digits.length; f++) {
      const a = digits[f - 1].points[0];
      const b = digits[f].points[0];

      const dx = (x - (a.x + b.x) * 0.5) / 0.155;
      const dy = (y - (a.y + b.y) * 0.5 - 0.045) / 0.24;
      const dz = (z - (a.z + b.z) * 0.5) / 0.31;

      webOcclusion = Math.max(
        webOcclusion,
        0.51 * (1 - smoothstep(0.12, 1.45, dx * dx + dy * dy + dz * dz)),
      );
    }

    const palmX = (x - centerX) / halfWidth;
    const palmVertical = (y - palmY) / 0.94;
    const palmMask =
      1 - smoothstep(0.08, 1.15, palmX * palmX + palmVertical * palmVertical);

    const palmOcclusion =
      palmMask * (0.055 + 0.23 * smoothstep(0.1, 0.95, -normal.z));

    const occlusion = clamp01(Math.max(webOcclusion, palmOcclusion));
    const red = 0.99 + (1.04 - 0.99) * blush;
    const green = 0.97 + (0.91 - 0.97) * blush;
    const blue = 0.96 + (0.9 - 0.96) * blush;

    colors[offset] = red + (0.89 - red) * occlusion;
    colors[offset + 1] = green + (0.81 - green) * occlusion;
    colors[offset + 2] = blue + (0.79 - blue) * occlusion;
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const anchors: NailAnchor[] = fingers.map((finger) => {
    const { spec, rotation, distalRadius } = finger;
    const nailLength = 0.68 * spec.nailLengthScale;
    const seat = Math.max(
      0.57,
      Math.min(0.87, 1 - (0.8 * nailLength) / spec.length),
    );

    const center = arcPoint(spec, rotation, seat);
    const bend = spec.curlX * seat;

    const tangent = new THREE.Vector3(0, Math.cos(bend), Math.sin(bend))
      .applyQuaternion(rotation)
      .normalize();

    const dorsal = new THREE.Vector3(0, -Math.sin(bend), Math.cos(bend))
      .applyQuaternion(rotation)
      .normalize();

    let low = 0;
    let high = spec.radius * 1.6;

    for (let iteration = 0; iteration < 22; iteration++) {
      const mid = (low + high) * 0.5;
      const distance = handSdf(
        center.x + dorsal.x * mid,
        center.y + dorsal.y * mid,
        center.z + dorsal.z * mid,
      );

      if (distance < 0) {
        low = mid;
      } else {
        high = mid;
      }
    }

    const position = center.clone().addScaledVector(dorsal, (low + high) * 0.5);

    const ray = new THREE.Ray(center, dorsal);
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const c = new THREE.Vector3();
    const hit = new THREE.Vector3();
    const searchRadius = spec.radius * 1.8;
    let closest = Infinity;

    for (let i = 0; i < indices.length; i += 3) {
      const ia = indices[i] * 3;
      const ib = indices[i + 1] * 3;
      const ic = indices[i + 2] * 3;

      if (
        Math.abs(vertices[ia] - center.x) > searchRadius ||
        Math.abs(vertices[ia + 1] - center.y) > searchRadius ||
        Math.abs(vertices[ia + 2] - center.z) > searchRadius
      ) {
        continue;
      }

      a.fromArray(vertices, ia);
      b.fromArray(vertices, ib);
      c.fromArray(vertices, ic);

      if (ray.intersectTriangle(a, b, c, false, hit) !== null) {
        const distance = center.distanceToSquared(hit);

        if (distance < closest && distance <= searchRadius * searchRadius) {
          closest = distance;
          position.copy(hit);
        }
      }
    }

    const axisZ = gradient(
      position.x,
      position.y,
      position.z,
      new THREE.Vector3(),
    );

    if (axisZ.dot(dorsal) < 0) {
      axisZ.negate();
    }

    if (axisZ.lengthSq() < 1e-10) {
      axisZ.copy(dorsal);
    }

    const axisX = new THREE.Vector3().crossVectors(tangent, axisZ);

    if (axisX.lengthSq() < 1e-10) {
      axisX
        .copy(finger.lateral)
        .addScaledVector(axisZ, -finger.lateral.dot(axisZ));
    }

    axisX.normalize();

    if (axisX.dot(finger.lateral) < 0) {
      axisX.negate();
    }

    const axisY = new THREE.Vector3().crossVectors(axisZ, axisX).normalize();

    const quaternion = new THREE.Quaternion()
      .setFromRotationMatrix(new THREE.Matrix4().makeBasis(axisX, axisY, axisZ))
      .normalize();

    return {
      position,
      quaternion,
      radius: distalRadius,
    };
  });

  return { geometry, anchors };
}
