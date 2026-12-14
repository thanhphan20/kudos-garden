import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Facet normals for the paint, smooth normals for the chalk around the silhouette. */
function facet(geometry: THREE.BufferGeometry, paint = 1, round = true) {
  const faces = geometry.index ? geometry.toNonIndexed() : geometry;
  if (faces !== geometry) geometry.dispose();
  faces.deleteAttribute("uv");
  const normals = faces.getAttribute("normal").clone();
  const tones = new Float32Array(normals.count).fill(paint);
  faces.computeVertexNormals();
  faces.setAttribute("aRound", round ? normals : faces.getAttribute("normal"));
  faces.setAttribute("aPaint", new THREE.BufferAttribute(tones, 1));
  faces.setAttribute(
    "aTrail",
    new THREE.BufferAttribute(new Float32Array(normals.count).fill(1), 1),
  );
  return faces;
}

function merge(parts: THREE.BufferGeometry[]) {
  const geometry = mergeGeometries(parts)!;
  parts.forEach((part) => part.dispose());
  return geometry;
}

export function cloudShape() {
  const puffs = [
    [-1.18, -0.06, 0.03, 0.66, 0.53, 0.63, 0.93],
    [-0.65, 0.07, -0.09, 0.75, 0.67, 0.66, 0.98],
    [-0.19, 0.42, 0.02, 0.77, 0.82, 0.7, 1],
    [0.48, 0.34, -0.08, 0.68, 0.68, 0.72, 0.98],
    [1.08, -0.04, 0.04, 0.74, 0.54, 0.63, 0.95],
    [0.03, -0.19, 0.34, 1.04, 0.49, 0.61, 0.96],
  ];
  return merge(
    puffs.map(([x, y, z, sx, sy, sz, shade]) => {
      const part = new THREE.IcosahedronGeometry(1, 3).scale(sx, sy, sz);
      return facet(part, shade).translate(x, y, z);
    }),
  );
}

export function sunShape() {
  return facet(new THREE.IcosahedronGeometry(1, 2));
}

export function rayShape() {
  return merge(
    Array.from({ length: 13 }, (_, i) => {
      const length = i % 2 === 0 ? 0.52 : 0.34;
      const ray = new THREE.ConeGeometry(0.105, length, 4)
        .scale(1, 1, 0.65)
        .translate(0, 1.11 + length / 2, 0)
        .rotateZ((i * Math.PI * 2) / 13);
      return facet(ray, 0.96, false);
    }),
  );
}

export function moonShape() {
  const moon = facet(new THREE.IcosahedronGeometry(1, 12));
  const craters = [
    [-0.39, 0.33, 0.858, 0.26, 0.1],
    [0.27, -0.32, 0.908, 0.21, 0.08],
    [-0.35, -0.33, 0.877, 0.14, 0.06],
    [0.43, 0.35, 0.831, 0.14, 0.07],
    [0.04, 0.56, 0.827, 0.11, 0.05],
  ];
  const vertices = moon.getAttribute("position"),
    paint = moon.getAttribute("aPaint");
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      y = vertices.getY(i),
      z = vertices.getZ(i);
    let altitude = 1,
      tone = 1;
    for (const [cx, cy, cz, width, depth] of craters) {
      const radius = Math.hypot(x - cx, y - cy, z - cz) / width;
      const bowl = Math.max(0, 1 - radius * radius);
      altitude +=
        0.024 * Math.max(0, 1 - Math.abs(radius - 0.89) / 0.23) - depth * bowl;
      tone -= 0.28 * bowl;
    }
    paint.setX(i, tone);
    vertices.setXYZ(i, x * altitude, y * altitude, z * altitude);
  }
  moon.computeVertexNormals();
  return moon;
}

/** Two pyramids joined at a four-pointed equator. */
export function starShape() {
  const outline = Array.from({ length: 8 }, (_, i) => {
    const angle = (i * Math.PI) / 4,
      radius = i % 2 === 0 ? 1 : 0.27;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius, 0];
  });
  const faces: number[] = [];
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i],
      b = outline[(i + 1) % outline.length];
    faces.push(0, 0, 0.34, ...a, ...b, 0, 0, -0.34, ...b, ...a);
  }
  const star = new THREE.BufferGeometry();
  star.setAttribute("position", new THREE.Float32BufferAttribute(faces, 3));
  star.computeVertexNormals();
  return facet(star, 1, false);
}

export function meteorShape() {
  const trail = facet(
    new THREE.ConeGeometry(0.42, 15, 5)
      .rotateZ(Math.PI / 2)
      .translate(-7.5, 0, 0),
    0.88,
    false,
  );
  const position = trail.getAttribute("position"),
    opacity = trail.getAttribute("aTrail");
  for (let i = 0; i < position.count; i++) {
    opacity.setX(i, THREE.MathUtils.smoothstep(position.getX(i), -15, 0));
  }
  return merge([starShape(), trail]);
}
