import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { bannerMaterial, type BannerMaterial } from "../../garden2d/banner";
import { bannerHref, type GardenBannerData } from "../../garden2d/data";
import { bannerLawn } from "../banner-lawn";
import { bannerLetters, BANNER_FONT_SIZE, sampleBanner } from "./banner-text";
import { ball, box, cyl } from "./kit";
import {
  GOUACHE_FRAG,
  GOUACHE_VERT,
  gouacheUniforms,
  STROKE_LAYER,
} from "./look";
import { PAL, rgb } from "./palette";
import { hashStr, RNG } from "./rng";
import { signFontFamily } from "./signs";
import { hullMaterial } from "./solid";

function letterPiece(material: BannerMaterial) {
  const parts: THREE.BufferGeometry[] = [];
  function add(geometry: THREE.BufferGeometry, color: string) {
    const [r, g, b] = rgb(color);
    const colors = new Float32Array(
      geometry.getAttribute("position").count * 3,
    );
    for (let i = 0; i < colors.length; i += 3) {
      colors[i] = r;
      colors[i + 1] = g;
      colors[i + 2] = b;
    }
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    parts.push(geometry);
  }

  switch (material) {
    case "straw": {
      add(box(0.94, 0.28, 0.94, {}), PAL.mustard);
      add(box(0.87, 0.09, 0.86, { x: 0.02, y: 0.25 }), PAL.butter);
      for (const x of [-0.26, 0.25]) {
        add(box(0.042, 0.35, 0.96, { x }), PAL.skinC);
      }
      const fibers = new RNG(hashStr("straw fibers"));
      for (let i = 0; i < 8; i++) {
        add(
          box(0.027, 0.018, fibers.range(0.19, 0.55), {
            x: fibers.range(-0.39, 0.39),
            y: 0.34,
            z: fibers.range(-0.15, 0.15),
            ry: fibers.range(-0.2, 0.2),
          }),
          i % 2 ? PAL.oat : PAL.wood,
        );
      }
      break;
    }
    case "wood":
      for (const [x, d, color] of [
        [-0.32, 0.9, PAL.skinC],
        [0, 1, PAL.wood],
        [0.32, 0.84, PAL.kraft],
      ] as const) {
        add(box(0.31, 0.24, d, { x }), color);
        add(
          box(0.025, 0.015, d * 0.68, { x: x + 0.05, y: 0.24, z: 0.04 }),
          PAL.skinD,
        );
        add(
          box(0.02, 0.014, d * 0.39, { x: x - 0.08, y: 0.24, z: -0.09 }),
          PAL.oat,
        );
      }
      break;
    case "hedge":
      add(ball(0.53, { y: 0.22, sy: 0.52 }, 8, 5), PAL.moss);
      for (const [x, z, y, color] of [
        [-0.23, -0.22, 0.33, "#486336"],
        [0.22, -0.24, 0.31, PAL.olive],
        [0.22, 0.22, 0.32, "#3e5b33"],
        [-0.22, 0.22, 0.34, PAL.moss],
        [0, 0, 0.43, "#698747"],
      ] as const) {
        add(ball(0.28, { x, y, z, sy: 0.58 }, 7, 4), color);
      }
      break;
    case "flowers":
      add(ball(0.52, { y: 0.15, sy: 0.39 }, 8, 5), PAL.moss);
      for (const [x, z, y, color] of [
        [-0.25, -0.16, 0.32, PAL.blush],
        [0.22, -0.23, 0.36, PAL.fig],
        [0.24, 0.24, 0.29, PAL.heather],
        [-0.21, 0.23, 0.31, PAL.butter],
        [0, 0.02, 0.41, PAL.card],
      ] as const) {
        add(cyl(0.035, y, { x, z }, 5), PAL.olive);
        for (let i = 0; i < 5; i++) {
          const angle = i * Math.PI * 0.4;
          add(
            ball(
              0.096,
              {
                x: x + Math.cos(angle) * 0.105,
                y,
                z: z + Math.sin(angle) * 0.105,
                sy: 0.52,
              },
              6,
              4,
            ),
            color,
          );
        }
        add(ball(0.065, { x, y: y + 0.03, z, sy: 0.64 }, 6, 4), PAL.mustard);
      }
      break;
  }
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return geometry;
}

export function createBanner(banner: GardenBannerData, invalidate: () => void) {
  const mesh = new THREE.Group();
  mesh.matrixAutoUpdate = false;
  mesh.visible = false;
  const kind = bannerMaterial(banner.material);
  const geometry = letterPiece(kind);
  const material = new THREE.ShaderMaterial({
    vertexShader: GOUACHE_VERT,
    fragmentShader: GOUACHE_FRAG,
    vertexColors: true,
    uniforms: gouacheUniforms({
      uFlat: { value: kind === "straw" || kind === "wood" ? 1 : 0.35 },
      uDeep: { value: 0.16 },
      uLit: { value: 0.9 },
    }),
  });
  const outline = hullMaterial({ color: "skinD", width: 0.016 });
  const pick = new THREE.Mesh(
    new THREE.BoxGeometry(),
    new THREE.MeshBasicMaterial(),
  );
  pick.visible = false;
  mesh.add(pick);
  const letters = bannerLetters(banner.message);
  const family = signFontFamily();
  let grid = sampleBanner(letters, family);
  let batches: THREE.InstancedMesh[] = [];
  let position: [number, number, number] | undefined;
  let disposed = false;

  function rebuild() {
    for (const batch of batches) {
      batch.removeFromParent();
      batch.dispose();
    }
    const fill = new THREE.InstancedMesh(geometry, material, grid.cells.length);
    const edges = new THREE.InstancedMesh(geometry, outline, grid.cells.length);
    edges.instanceMatrix = fill.instanceMatrix;
    edges.layers.set(STROKE_LAYER);
    const rng = new RNG(hashStr(`banner:${banner.id}`));
    const piece = new THREE.Object3D();
    const tint = new THREE.Color();
    grid.cells.forEach(([column, row], i) => {
      piece.position.set(
        column + rng.range(-0.035, 0.035),
        0,
        row + rng.range(-0.035, 0.035),
      );
      piece.rotation.y = rng.range(-0.19, 0.19);
      piece.scale.set(
        rng.range(0.94, 1.08),
        rng.range(0.88, 1.14),
        rng.range(0.94, 1.08),
      );
      piece.updateMatrix();
      fill.setMatrixAt(i, piece.matrix);
      const shade = rng.range(0.85, 1.1);
      fill.setColorAt(i, tint.setRGB(shade, shade, shade));
    });
    batches = [fill, edges];
    mesh.add(...batches);
    pick.position.set((grid.width - 1) / 2, 0.27, (grid.height - 1) / 2);
    pick.scale.set(grid.width, 0.65, grid.height);
    if (position) place(...position);
  }

  function place(x: number, z: number, half: number) {
    position = [x, z, half];
    const { left, right, back, front } = bannerLawn(half);
    // Shear the ground grid so its columns stay vertical in the isometric view.
    const depth = front - back;
    const row = Math.min(0.9, (depth - 0.45) / grid.height);
    const column = Math.min(row * 1.09, (right - left - depth) / grid.width);
    const width = (grid.width - 1) * column;
    const height = (grid.height - 1) * row;
    mesh.matrix.set(
      column,
      0,
      row,
      x + (left + right - width - height) / 2,
      0,
      Math.min(column, row) * 0.82,
      0,
      0.015,
      0,
      0,
      row,
      z + (back + front - height) / 2,
      0,
      0,
      0,
      1,
    );
    mesh.visible = grid.cells.length > 0;
    mesh.updateMatrixWorld(true);
  }

  rebuild();
  document.fonts
    .load(`700 ${BANNER_FONT_SIZE}px ${family}`, letters.join(""))
    .then(
      () => {
        if (disposed) return;
        grid = sampleBanner(letters, family);
        rebuild();
        invalidate();
      },
      () => {},
    );

  return {
    mesh,
    pick,
    href: bannerHref(banner.link_url),
    place,
    dispose() {
      disposed = true;
      mesh.removeFromParent();
      for (const batch of batches) batch.dispose();
      geometry.dispose();
      material.dispose();
      outline.dispose();
      pick.geometry.dispose();
      pick.material.dispose();
    },
  };
}
