import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { bannerHref, type GardenBannerData } from "../../garden2d/data";
import { fitBannerText } from "./banner-text";
import { cyl } from "./kit";
import type { Mood } from "./moods";
import { PAL } from "./palette";
import { hashStr, RNG } from "./rng";
import { signFontFamily } from "./signs";

const WIDTH = 22;
const HEIGHT = 7.2;
const RAIL_Y = 8.7;
const CLOTH_PIXELS = 320;
const WOOD_TOP = 352;
const COLORS = {
  info: [PAL.card, PAL.rust],
  success: ["#ecebd2", PAL.moss],
  warning: ["#ffe6ad", PAL.rust],
} satisfies Record<GardenBannerData["tone"], [string, string]>;

function paint(
  canvas: HTMLCanvasElement,
  banner: GardenBannerData,
  family: string,
) {
  const g = canvas.getContext("2d")!;
  const w = canvas.width;
  const [cloth, ink] = COLORS[banner.tone];
  const rng = new RNG(hashStr("garden banner"));

  g.fillStyle = cloth;
  g.fillRect(0, 0, w, WOOD_TOP);
  g.fillStyle = ink;
  g.fillRect(0, 0, w, 19);
  g.fillRect(0, CLOTH_PIXELS - 15, w, 15);
  g.globalAlpha = 0.17;
  for (let i = 0; i < 3600; i++) {
    g.fillStyle = rng.chance(0.5) ? ink : PAL.chalk;
    g.fillRect(
      rng.f() * w,
      rng.f() * CLOTH_PIXELS,
      rng.range(1, 19),
      rng.range(1, 4),
    );
  }
  g.globalAlpha = 1;
  g.strokeStyle = ink;
  g.lineWidth = 3;
  g.setLineDash([7, 6]);
  g.strokeRect(19, 30, w - 38, CLOTH_PIXELS - 58);
  g.setLineDash([]);

  const lineHeight = 1.07;
  const { size, lines } = fitBannerText(banner.message, {
    width: w - 140,
    height: CLOTH_PIXELS - 84,
    lineHeight,
    minSize: 29,
    maxSize: 95,
    measure(text, size) {
      g.font = `700 ${size}px ${family}`;
      return g.measureText(text).width;
    },
  });
  g.font = `700 ${size}px ${family}`;
  g.fillStyle = PAL.graphite;
  g.textAlign = "center";
  g.textBaseline = "middle";
  lines.forEach((line, row) => {
    g.fillText(
      line,
      w / 2,
      CLOTH_PIXELS / 2 + (row - (lines.length - 1) / 2) * size * lineHeight,
    );
  });

  if (bannerHref(banner.link_url)) {
    g.strokeStyle = ink;
    g.lineWidth = 5;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(w - 71, 281);
    g.lineTo(w - 47, 257);
    g.moveTo(w - 65, 257);
    g.lineTo(w - 47, 257);
    g.lineTo(w - 47, 275);
    g.stroke();
  }

  const wood = g.createLinearGradient(0, 0, w, 0);
  wood.addColorStop(0, PAL.skinD);
  wood.addColorStop(0.42, PAL.wood);
  wood.addColorStop(1, PAL.skinD);
  g.fillStyle = wood;
  g.fillRect(0, WOOD_TOP, w, canvas.height - WOOD_TOP);
  g.globalAlpha = 0.2;
  for (let i = 0; i < 360; i++) {
    g.fillStyle = rng.chance(0.5) ? PAL.graphite : PAL.oat;
    g.fillRect(
      rng.f() * w,
      rng.range(WOOD_TOP, canvas.height),
      rng.range(1, 6),
      rng.range(6, 50),
    );
  }
  g.globalAlpha = 1;
}

export function createBanner(banner: GardenBannerData, invalidate: () => void) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const texture = new THREE.CanvasTexture(canvas);
  // Like the plot signs, the garden renderer uses display values for paint.
  texture.colorSpace = THREE.NoColorSpace;
  texture.anisotropy = 4;
  const family = signFontFamily();
  function repaint() {
    paint(canvas, banner, family);
    texture.needsUpdate = true;
  }
  repaint();
  let disposed = false;
  document.fonts.load(`700 80px ${family}`, banner.message).then(
    () => {
      if (disposed) return;
      repaint();
      invalidate();
    },
    () => {},
  );

  const cloth = new THREE.PlaneGeometry(WIDTH, HEIGHT, 16, 3);
  const clothUv = cloth.getAttribute("uv");
  const clothPosition = cloth.getAttribute("position");
  for (let i = 0; i < clothPosition.count; i++) {
    const u = clothUv.getX(i);
    const v = clothUv.getY(i);
    // Keep the top stitched to the rail and leave a slightly uneven hem.
    clothPosition.setY(
      i,
      RAIL_Y - (1 - v) * (HEIGHT + 0.16 * Math.sin(u * 18)),
    );
    clothUv.setY(i, 1 - ((1 - v) * CLOTH_PIXELS) / canvas.height);
  }
  const postX = WIDTH / 2 + 0.32;
  const wood: THREE.BufferGeometry[] = [
    cyl(0.37, RAIL_Y + 0.65, { x: -postX, z: -0.21 }, 7, 0.27),
    cyl(0.34, RAIL_Y + 0.57, { x: postX, z: -0.21 }, 7, 0.25),
    cyl(
      0.18,
      postX * 2,
      { x: -postX, y: RAIL_Y, z: -0.08, rz: -Math.PI / 2 },
      7,
    ),
  ];
  for (const piece of wood) {
    const uv = piece.getAttribute("uv");
    for (let i = 0; i < uv.count; i++)
      uv.setY(i, uv.getY(i) * (1 - WOOD_TOP / canvas.height));
  }
  const geometry = mergeGeometries([cloth, ...wood]);
  const clothVertices = clothPosition.count;
  for (const part of [cloth, ...wood]) part.dispose();
  const positions = geometry.getAttribute("position") as THREE.BufferAttribute;
  positions.setUsage(THREE.DynamicDrawUsage);
  geometry.computeBoundingBox();
  const swayClearance = 0.5;
  geometry.boundingBox!.min.z -= swayClearance;
  geometry.boundingBox!.max.z += swayClearance;
  geometry.computeBoundingSphere();
  geometry.boundingSphere!.radius += swayClearance;
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.y = Math.PI / 4;
  mesh.visible = false;

  let lastWind = 0;
  return {
    mesh,
    href: bannerHref(banner.link_url),
    place(x: number, z: number, half: number) {
      const scale = Math.min(1.5, 1 + (half - 35) * 0.008);
      const inset = 10.7 * scale;
      mesh.scale.setScalar(scale);
      mesh.position.set(x + half - inset, 0, z + half - inset);
      mesh.visible = true;
      mesh.updateMatrixWorld(true);
    },
    light(mood: Mood) {
      material.color
        .setRGB(...mood.tint)
        .multiplyScalar(Math.max(0.92, mood.ambient));
    },
    sway(time: number, wind: number) {
      if (!wind && !lastWind) return;
      lastWind = wind;
      for (let i = 0; i < clothVertices; i++) {
        const x = positions.getX(i);
        const drop = (RAIL_Y - positions.getY(i)) / HEIGHT;
        positions.setZ(
          i,
          0.34 * drop * drop * wind * Math.sin(time * 1.55 - x * 0.31),
        );
      }
      positions.needsUpdate = true;
    },
    dispose() {
      disposed = true;
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}
