"use client";

import { OrbitControls, PerspectiveCamera, useFBO } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import {
  Color,
  DoubleSide,
  LinearSRGBColorSpace,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene as ThreeScene,
  ShaderMaterial,
  UnsignedByteType,
  Vector2,
  type WebGLRenderTarget,
  type WebGLRenderer,
} from "three";
import { paintFragment, paintVertex, paperFragment, paperVertex } from "../../../shaders/gouache";
import { FLOWER_SCALE, INK, buildFlower, type FlowerSpec, type Part } from "./flower";
import { SOIL_Y, buildIsland } from "./island";

const FLOWER: FlowerSpec = {
  species: "daisy",
  petals: 12,
  petalShape: "round",
  colors: ["#f2c14e", "#d9623b"],
  height: 0.8,
  center: "dotted",
  seed: 48213,
};

// Uniforms every paint material shares; mutated once per frame.
const shared = { uTime: { value: 0 }, uWind: { value: 1 }, uDpr: { value: 1 } };

// Raw sRGB: the shaders write straight to the screen with no conversion.
const rgb = (hex: string) => new Color().setStyle(hex, LinearSRGBColorSpace);

type Sway = { base: number; height: number; amount: number };
const STILL: Sway = { base: 0, height: 1, amount: 0 };

function paint({ geometry, color, halftone = 0 }: Part, sway = STILL, dotsOnly = false) {
  const material = new ShaderMaterial({
    vertexShader: paintVertex,
    fragmentShader: paintFragment,
    side: DoubleSide,
    uniforms: {
      ...shared,
      uColor: { value: rgb(color) },
      uShade: { value: rgb(color).lerp(rgb(INK), 0.34) },
      uHalftone: { value: halftone },
      uDotsOnly: { value: dotsOnly ? 1 : 0 },
      uSway: { value: sway.amount },
      uBaseY: { value: sway.base },
      uHeight: { value: sway.height },
    },
  });
  return { geometry, material };
}

function buildMeshes() {
  const island = buildIsland();
  const flowerSway = { base: SOIL_Y, height: FLOWER.height * FLOWER_SCALE, amount: 0.07 };
  return [
    ...island.parts.map((part) => paint(part)),
    paint(island.tufts, { base: 0.07, height: 0.24, amount: 0.028 }),
    paint({ geometry: island.dropShadow, color: "#c4bdb0", halftone: 1 }, STILL, true),
    ...buildFlower(FLOWER).map((part) => {
      part.geometry.translate(0, SOIL_Y, 0);
      return paint(part, flowerSway);
    }),
  ];
}

function buildPaper() {
  const material = new ShaderMaterial({
    vertexShader: paperVertex,
    fragmentShader: paperFragment,
    depthTest: false,
    depthWrite: false,
    uniforms: { uScene: { value: null }, uSize: { value: new Vector2() } },
  });
  const scene = new ThreeScene().add(new Mesh(new PlaneGeometry(2, 2), material));
  const camera = new OrthographicCamera();
  return (gl: WebGLRenderer, target: WebGLRenderTarget, width: number, height: number) => {
    material.uniforms.uScene.value = target.texture;
    material.uniforms.uSize.value.set(width, height);
    gl.setRenderTarget(null);
    gl.render(scene, camera);
  };
}

type Props = {
  animate: boolean;
  reducedMotion: boolean;
  fpsRef: RefObject<HTMLElement | null>;
};

export default function Scene({ animate, reducedMotion, fpsRef }: Props) {
  const meshes = useMemo(() => buildMeshes(), []);
  const paper = useMemo(() => buildPaper(), []);
  const size = useThree((state) => state.size);
  const target = useFBO({ samples: 4, type: UnsignedByteType });
  const meter = useRef({ frames: 0, since: 0 });

  // Priority 1: we take over rendering to run the paper pass.
  useFrame(({ gl, scene, camera }, delta) => {
    shared.uWind.value = reducedMotion ? 0 : 1;
    shared.uDpr.value = gl.getPixelRatio();
    if (animate) shared.uTime.value += Math.min(delta, 0.05);

    gl.setRenderTarget(target);
    gl.render(scene, camera);
    paper(gl, target, size.width, size.height);

    const m = meter.current;
    const now = performance.now();
    m.frames++;
    if (animate && now - m.since >= 500) {
      // A gap over 2s means we were idle or hidden: that window is not a rate.
      if (fpsRef.current && now - m.since < 2000) {
        fpsRef.current.textContent = `${Math.round((m.frames * 1000) / (now - m.since))} fps`;
      }
      m.frames = 0;
      m.since = now;
    }
  }, 1);

  return (
    <>
      <color attach="background" args={["#ffffff"]} />
      {/* zoom out on narrow screens so the whole island fits */}
      <PerspectiveCamera
        makeDefault
        fov={35}
        position={[0, 2.7, 9.6]}
        zoom={Math.min(1, (size.width / size.height) * 1.1)}
      />
      <OrbitControls
        makeDefault
        target={[0, -0.35, 0]}
        enablePan={false}
        enableDamping={!reducedMotion}
        minDistance={6}
        maxDistance={12}
        minPolarAngle={0.85}
        maxPolarAngle={1.55}
        minAzimuthAngle={-0.9}
        maxAzimuthAngle={0.9}
      />
      {meshes.map(({ geometry, material }) => (
        <mesh key={material.uuid} geometry={geometry} material={material} />
      ))}
    </>
  );
}
