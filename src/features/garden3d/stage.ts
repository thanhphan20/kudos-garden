/**
 * The plain-three side of the component: renderer, camera, render loop, framing
 * and pointing. Ported from the prototype's 60-app.js and the pointing and
 * framing parts of 62-ui.js. The drawing itself lives in ./engine.
 */
import * as THREE from "three";
import { createBanner } from "./engine/banner";
import { LIGHT, U, VIEW_F, loadTextureAsync, setLighting } from "./engine/shared";
import { MOODS, blendMoods, clock, type Mood, type MoodName } from "./engine/moods";
import { createNight } from "./engine/night";
import { createSky } from "./engine/sky";
import type { NightLights } from "./engine/light-layout";
import { FLAT_BIAS } from "./engine/strokes";
import { Sun, seesStrokes } from "./engine/look";
import { state, narrowScreen } from "./engine/kit";
import { pokePlant } from "./engine/sheet";
import { View } from "./engine/view";
import { Garden } from "./engine/world";
import { GardenAnimals } from "./engine/animals";
import type { Nav, Scenery } from "./engine/animals/habitats";
import type { Point } from "./engine/animals/placement";
import { SIGN_LAYER, onSignPaint } from "./engine/signs";
import { flowerCount, type GardenBannerData } from "../garden2d/data";
import type { buildModel } from "./model";
import type { RiverPlan } from "./river";
import type { Animal } from "./unlocks";
import { useGarden3DStore, type ScreenPoint } from "./store";

// What we use of the ported classes (they are not type-checked themselves).
type Points = number[][];
type Head = { id: string; pid: string; p: [number, number, number] };
type ViewHandle = {
  camera: THREE.OrthographicCamera;
  target: THREE.Vector3;
  vel: THREE.Vector3;
  ppm: number;
  fitPpm: number;
  minPpm: number;
  maxPpm: number;
  w: number;
  h: number;
  pic: unknown;
  fitCenter: { x: number; z: number };
  fly: unknown;
  zoomGoal: unknown;
  dragging: boolean;
  touched: boolean;
  pointers: Map<number, unknown>;
  onUserMove: (() => void) | null;
  onTap: ((x: number, y: number, type: string) => void) | null;
  onHover: ((x: number, y: number) => void) | null;
  onLeave: (() => void) | null;
  apply(): void;
  resize(w: number, h: number, dpr: number): void;
  setFit(points: Points, pad: { padTop: number; padBottom: number }): void;
  setBounds(b: { minX: number; maxX: number; minZ: number; maxZ: number }, pad: number): void;
  flyTo(x: number, z: number, ppm: number, seconds: number): void;
  update(dt: number): boolean;
  screen(p: THREE.Vector3, out: { x: number; y: number }): { x: number; y: number };
};
type GardenHandle = {
  root: THREE.Group;
  lostIslets?: { dispose(): void } | null;
  islands: Map<string, {
    ox: number; oz: number; oy: number;
    lift: THREE.Group;
    scenery: Scenery & { motion: { dispose(): void }; river: RiverPlan };
    nav: Nav; centre?: { group: THREE.Group; solidMesh?: THREE.Mesh; setHoverOpacity?: (alpha: number) => void } | null;
  }>;
  life: { headsByPlot: Map<string, Point[]> };
  plots: Map<string, { heads: Omit<Head, "pid">[] }>;
  open: string | null;
  hover: string | null;
  ringed: string | null;
  intro: { t: number } | null;
  sliding: boolean;
  sync(model: ReturnType<typeof buildModel>, now: number): void;
  update(dt: number, t: number, now: number, view: ViewHandle): void;
  busy(): boolean;
  bounds(): { minX: number; maxX: number; minZ: number; maxZ: number };
  fitPoints(tid: string): Points;
  wildlifePoints(tid: string): Points | null;
  plotPoints(pid: string): Points | null;
  tagAnchor(pid: string): THREE.Vector3 | null;
  pickFlower(view: ViewHandle, x: number, y: number): Head | null;
  pickPlot(view: ViewHandle, x: number, y: number): string | null;
  pulseLanterns(): void;
  lights(): NightLights;
};
const uniforms = U as unknown as Record<
  "uTime" | "uBoil" | "uWind" | "uHideMarks" | "uTooth" | "uCloud",
  { value: unknown }
>;
const PUBLISH_MS = 50;
// Below this many pixels per metre a painted name is too small to read.
const SIGN_MIN_PPM = 7.5;
const FADE_SECONDS = 2;

export type Stage = {
  setData(model: ReturnType<typeof buildModel>): void;
  setBanner(data: GardenBannerData | null): void;
  select(memberId: string | null): void;
  /** Highlights a plot, as the pointer would (keyboard focus on its button). */
  highlight(memberId: string | null): void;
  setCalm(calm: boolean): void;
  /** Fades over to a mood; at once before the first picture, or with motion off. */
  setMood(name: MoodName): void;
  dispose(): void;
};
export type AnimalPreview = { focus?: Animal | "island"; wildlife?: string };

export function createStage(
  host: HTMLElement,
  /** The one HTML name tag, moved here with a transform each frame. */
  tag: HTMLElement,
  events: {
    onSelectPlot(memberId: string): void;
    onHoverFlower(kudosId: string | null): void;
  },
): Stage {
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "display:block;width:100%;height:100%;outline-offset:-2px";
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "application");
  canvas.setAttribute("aria-label", "The garden. Arrow keys move the view, plus and minus zoom.");

  // Throws without WebGL2; the component shows the fallback.
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
    stencil: false,
  });
  host.append(canvas);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const gl = renderer.getContext();
  if (gl.getParameter(gl.DEPTH_BITS) < 24) (FLAT_BIAS as { value: number }).value = 0.012;
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());

  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const scene = new THREE.Scene();
  scene.matrixWorldAutoUpdate = false;
  const view = new (View as unknown as new (c: HTMLCanvasElement) => ViewHandle)(canvas);
  seesStrokes(view.camera);
  const sun = new (Sun as unknown as new (r: THREE.WebGLRenderer) => { render(s: THREE.Scene, c: THREE.Camera, v: ViewHandle, redraw: boolean, sky: THREE.Scene): void; rt: THREE.WebGLRenderTarget })(renderer);
  const garden = new (Garden as unknown as new (s: THREE.Scene) => GardenHandle)(scene);
  const animals = new GardenAnimals(garden.root);
  const night = createNight(scene);
  const sky = createSky(scene);
  let banner: ReturnType<typeof createBanner> | null = null;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let mood: MoodName | null = null;
  let shown: Mood = MOODS.day;
  let fade: { from: Mood; k: number } | null = null;

  let disposed = false;
  let ready = false;
  let frame = 0;
  let last = 0;
  let quality = 1;
  let late = 0;
  let onTime = 0;
  let model: ReturnType<typeof buildModel> | null = null;
  let synced: ReturnType<typeof buildModel> | null = null;
  let selected: string | null = null;
  let version = 0;
  const hover = { x: 0, y: 0, inside: false, flower: null as Head | null };
  let treeOpacity = 1;
  let treeTarget = 1;
  const published = { key: "", at: 0, timer: 0 };
  const shadow = { key: "", at: 0 };

  const invalidate = () => {
    if (!frame && !disposed) frame = requestAnimationFrame(loop);
  };

  const viewApply = view.apply.bind(view);
  view.apply = () => {
    viewApply();
    invalidate();
  };
  view.onUserMove = invalidate;

  function show(next: Mood) {
    shown = next;
    setLighting(next);
    renderer.setClearColor(new THREE.Color(...next.paper), 1);
    night.show();
  }
  show(shown);

  function frameAll(seconds: number, onlyIfUntouched = false) {
    if (!synced || (onlyIfUntouched && view.touched)) return;
    const narrow = narrowScreen();
    view.setFit(garden.fitPoints("main"), { padTop: narrow ? 64 : 40, padBottom: narrow ? 80 : 40 });
    const ppm = view.fitPpm;
    const { x, z } = view.fitCenter;
    sky.frame(view.fitCenter, ppm);
    if (seconds <= 0) {
      view.target.set(x, 0, z);
      view.ppm = ppm;
      view.apply();
    } else view.flyTo(x, z, ppm, seconds);
    invalidate();
  }

  function frameOn(points: Points | null) {
    if (!points) return;
    const narrow = narrowScreen();
    const { pic, fitCenter, fitPpm } = view;
    view.setFit(points, { padTop: narrow ? 60 : 92, padBottom: narrow ? view.h * 0.2 : 110 });
    const { x, z } = view.fitCenter;
    const ppm = Math.min(140, view.fitPpm * (narrow ? 0.92 : 0.86));
    Object.assign(view, { pic, fitCenter, fitPpm, touched: true });
    view.flyTo(x, z, ppm, 1);
    invalidate();
  }

  function sync() {
    if (!ready || !model || model === synced || !view.w || view.w < 2) return;
    const first = !synced;
    const ringChanged = synced?.islands[0]!.ring !== model.islands[0]!.ring;
    synced = model;
    garden.sync(model, Date.now());
    placeBanner();
    sky.place(Array.from(garden.islands, ([tid, { ox, oz, oy, scenery }]) => ({
      ox, oz, oy, half: scenery.river.half, exit: scenery.river.exit, hub: tid === "main",
    })));
    syncAnimals();
    const bounds = garden.bounds();
    view.setBounds({ minX: bounds.minX - 20, maxX: bounds.maxX + 20, minZ: bounds.minZ - 20, maxZ: bounds.maxZ + 20 }, 0);
    view.maxPpm = 260;
    view.minPpm = Math.min(view.minPpm, 2);
    if (first) {
      frameAll(0);
      if (selected) frameOn(garden.plotPoints(selected));
    } else if (ringChanged && !selected) frameAll(0.9, true);
    night.place(garden.lights());
    version++;
    setHovered(null);
    invalidate();
  }

  function placeBanner() {
    const island = garden.islands.get("main");
    if (banner && island) banner.place(island.ox, island.oz, island.scenery.river.half);
  }

  function syncAnimals() {
    if (!synced) return;
    animals.sync(synced, garden.islands, garden.life.headsByPlot);
  }

  // /dev/garden3d: "Find animal" and "Whole island"
  if (process.env.NODE_ENV === "development") {
    // for checking each island by eye: canvas.__dev.garden.islands has each island's ox/oz, view.flyTo moves the camera
    Object.assign(canvas, { __dev: { garden, view, renderer } });
    canvas.addEventListener("garden-animal-preview", (event) => {
      const { focus, wildlife } = (event as CustomEvent<AnimalPreview>).detail;
      if (wildlife) frameOn(garden.wildlifePoints(wildlife));
      else if (focus === "island") frameAll(state.calm ? 0 : 0.7);
      else if (focus) {
        const subject = animals.subject(focus);
        if (subject) {
          const x = subject.x - subject.y * VIEW_F.x / VIEW_F.y;
          const z = subject.z - subject.y * VIEW_F.z / VIEW_F.y;
          // the eagle covers ground quickly: stand further back
          view.flyTo(x, z, focus === "eagle" ? 70 : view.maxPpm, state.calm ? 0 : 0.55);
        }
      }
      invalidate();
    });
  }

  function resize() {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (w < 2 || h < 2) return;
    const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2) * quality);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    view.resize(w, h, dpr);
    if (synced) frameAll(0, true);
    else sync();
    invalidate();
  }

  // Drop resolution if frames keep arriving late.
  function govern(gap: number) {
    if (gap <= 0 || gap > 250) return;
    if (gap > 30) {
      late += gap;
      onTime = 0;
    } else if (++onTime > 20) late = Math.max(0, late - 40);
    if (late < 1600) return;
    late = 0;
    if (quality > 0.62) {
      quality = Math.max(0.6, quality - 0.14);
      resize();
    }
  }

  function publish() {
    const flower = hover.flower;
    const key = [view.target.x, view.target.z, view.ppm, view.w, view.h].map((n) => n.toFixed(2)).join() +
      `|${version}|${flower?.id ?? ""}`;
    if (key === published.key) return;
    const now = performance.now();
    if (now - published.at < PUBLISH_MS) {
      // Come back later so the resting position is not lost.
      window.clearTimeout(published.timer);
      published.timer = window.setTimeout(invalidate, PUBLISH_MS);
      return;
    }
    published.key = key;
    published.at = now;

    const toScreen = (p: THREE.Vector3): ScreenPoint => {
      const { x, y } = view.screen(p, { x: 0, y: 0 });
      return { x, y, visible: x >= 0 && x <= view.w && y >= 0 && y <= view.h };
    };
    useGarden3DStore.setState({
      hovered: flower && { kudosId: flower.id, ...toScreen(new THREE.Vector3(...flower.p)) },
    });
  }

  // The hovered or selected person's name and count, under their sign. Set
  // straight on the element: no React work per frame.
  function placeTag() {
    const id = garden.hover ?? selected;
    const plot = id ? synced?.plots.find((p) => p.pid === id) : undefined;
    const anchor = plot && garden.tagAnchor(plot.pid);
    tag.hidden = !anchor;
    if (!plot || !anchor) return;
    const text = `${plot.name} · ${flowerCount(plot.count)}`;
    if (tag.textContent !== text) tag.textContent = text;
    const { x, y } = view.screen(anchor, { x: 0, y: 0 });
    tag.style.transform = `translate(${x}px, ${y + 8}px) translateX(-50%)`;
  }

  function setHovered(flower: Head | null) {
    if (flower?.id === hover.flower?.id) return;
    hover.flower = flower;
    events.onHoverFlower(flower?.id ?? null);
  }

  function bannerLinkAt(x: number, y: number) {
    if (!banner?.href || !banner.mesh.visible) return null;
    pointer.set(x / view.w * 2 - 1, 1 - y / view.h * 2);
    raycaster.setFromCamera(pointer, view.camera);
    return raycaster.intersectObject(banner.pick, false).length ? banner.href : null;
  }

  function setTreeHover(over: boolean) {
    const target = over ? 0.16 : 1;
    if (target === treeTarget) return;
    treeTarget = target;
    invalidate();
  }

  function overWorldTree(x: number, y: number) {
    const tree = garden.islands.get("main")?.centre;
    if (!tree?.group.visible || !tree.solidMesh?.visible) return false;
    pointer.set(x / view.w * 2 - 1, 1 - y / view.h * 2);
    raycaster.setFromCamera(pointer, view.camera);
    return raycaster.intersectObject(tree.solidMesh, false).length > 0;
  }

  function point(checkBanner = false) {
    if (checkBanner && bannerLinkAt(hover.x, hover.y)) {
      setTreeHover(false);
      garden.hover = null;
      setHovered(null);
      canvas.style.cursor = "pointer";
      invalidate();
      return;
    }
    setTreeHover(overWorldTree(hover.x, hover.y));
    const flower = garden.pickFlower(view, hover.x, hover.y);
    const plot = flower?.pid ?? garden.pickPlot(view, hover.x, hover.y);
    // The plant under the pointer gives a little shiver as it arrives.
    if (flower && flower.id !== hover.flower?.id) pokePlant(flower.p, 0.8);
    garden.hover = plot;
    canvas.style.cursor = plot ? "pointer" : "grab";
    setHovered(flower);
    invalidate();
  }

  view.onHover = (x, y) => {
    Object.assign(hover, { x, y, inside: true });
    if (synced && !view.dragging) point(true);
    else if (view.dragging) setTreeHover(false);
  };
  view.onLeave = () => {
    hover.inside = false;
    setTreeHover(false);
    garden.hover = null;
    setHovered(null);
    invalidate();
  };
  view.onTap = (x, y, type) => {
    if (!synced) return;
    const href = bannerLinkAt(x, y);
    if (href) {
      window.open(href, "_blank", "noopener");
      return;
    }
    const flower = garden.pickFlower(view, x, y);
    const plot = flower?.pid ?? garden.pickPlot(view, x, y);
    if (flower) pokePlant(flower.p, 1.4);
    // Touch has no hover: a tap on a flower also shows it.
    if (type !== "mouse") setHovered(flower);
    if (plot) events.onSelectPlot(plot);
    invalidate();
  };

  function loop(now: number) {
    frame = 0;
    if (disposed || !ready || !synced) return;
    const gap = last ? now - last : 16;
    last = now;
    govern(gap);
    const dt = Math.min(0.05, gap / 1000);
    state.time += dt;
    uniforms.uTime.value = state.time;
    uniforms.uBoil.value = state.calm ? 0 : Math.floor(state.time * 7);
    // The wind dies down when motion is paused, and picks up again after.
    const want = state.calm ? 0 : 1;
    let wind = uniforms.uWind.value as number;
    wind += (want - wind) * Math.min(1, dt * 2.5);
    uniforms.uWind.value = Math.abs(want - wind) < 0.004 ? want : wind;
    if (fade && mood) {
      fade.k = state.calm ? 1 : Math.min(1, fade.k + dt / FADE_SECONDS);
      show(blendMoods(fade.from, MOODS[mood], fade.k));
      if (fade.k === 1) fade = null;
    }
    night.drift(state.time, state.calm);

    const moving = view.update(dt);
    garden.update(dt, state.time, Date.now(), view);
    if (treeOpacity !== treeTarget) {
      treeOpacity += (treeTarget - treeOpacity) * (state.calm ? 1 : Math.min(1, gap / 160));
      if (Math.abs(treeTarget - treeOpacity) < 0.01) treeOpacity = treeTarget;
    }
    garden.islands.get("main")?.centre?.setHoverOpacity?.(treeOpacity);
    animals.update(dt, view, !state.calm, !garden.intro || garden.intro.t > 1);
    uniforms.uHideMarks.value = view.ppm < 6 ? 1 : 0;
    if (view.ppm < SIGN_MIN_PPM) view.camera.layers.disable(SIGN_LAYER);
    else view.camera.layers.enable(SIGN_LAYER);
    // Shadows only move with the view, the garden and the mood's sun; otherwise
    // (animals, growth) the drawing's own 15-a-second beat is enough.
    const shadowKey = `${view.target.x},${view.target.z},${view.ppm},${view.w},${view.h},${version},${LIGHT.x}`;
    const redraw = state.calm || shadowKey !== shadow.key || now - shadow.at >= 1000 / 15;
    if (redraw) Object.assign(shadow, { key: shadowKey, at: now });
    sky.update(view, dt, wind, state.calm);
    // The shadow and color passes share the same scene transforms.
    scene.updateMatrixWorld();
    sun.render(scene, view.camera, view, redraw, sky.scene);
    // The view slid under a still pointer: what it points at may have changed.
    if (moving && hover.inside && !view.dragging) point();
    publish();
    placeTag();

    // Render on demand: keep going only while something is still changing.
    const busy = !state.calm || !!fade || uniforms.uWind.value !== want || moving || !!view.fly || !!view.zoomGoal ||
      (!view.dragging && view.vel.lengthSq() > 1e-5) || garden.busy() || garden.sliding || treeOpacity !== treeTarget;
    // view.apply() may already have asked for the next frame: never queue two.
    if (!frame) {
      if (busy) frame = requestAnimationFrame(loop);
      else last = 0;
    }
  }

  onSignPaint(invalidate);
  useGarden3DStore.setState({
    pulseLanterns: () => {
      garden.pulseLanterns();
      invalidate();
    },
  });

  const observer = new ResizeObserver(resize);
  observer.observe(host);
  Promise.all([
    loadTextureAsync(new URL("./engine/tooth.png", import.meta.url).href, {}),
    loadTextureAsync(new URL("./engine/cloud.png", import.meta.url).href, {}),
  ]).then(([tooth, cloud]) => {
    if (disposed) return;
    uniforms.uTooth.value = tooth;
    uniforms.uCloud.value = cloud;
    ready = true;
    resize();
  });

  return {
    setData(next) {
      model = next;
      sync();
    },
    setBanner(data) {
      banner?.dispose();
      banner = data ? createBanner(data, () => {
        version++;
        invalidate();
      }) : null;
      if (banner) {
        garden.root.add(banner.mesh);
        placeBanner();
      }
      version++;
      invalidate();
    },
    select(memberId) {
      if (memberId === selected) return;
      const before = selected;
      selected = memberId;
      garden.open = memberId;
      if (synced) {
        if (memberId) frameOn(garden.plotPoints(memberId));
        else if (before) frameAll(1.2);
      }
      invalidate();
    },
    highlight(memberId) {
      garden.hover = memberId;
      invalidate();
    },
    setCalm(calm) {
      state.calm = calm;
      // Reduced motion and pause both stop the wind at once.
      if (calm) uniforms.uWind.value = 0;
      invalidate();
    },
    setMood(name) {
      if (name === mood) return;
      const first = mood === null || !synced;
      mood = name;
      clock.night = name === "night";
      if (first || state.calm) {
        fade = null;
        show(MOODS[name]);
      } else fade = { from: shown, k: 0 };
      invalidate();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(published.timer);
      observer.disconnect();
      banner?.dispose();
      animals.dispose();
      night.dispose();
      sky.dispose();
      garden.lostIslets?.dispose();
      for (const { scenery } of garden.islands.values()) scenery.motion.dispose();
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        mesh.geometry?.dispose();
      });
      sun.rt.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      onSignPaint(null);
      useGarden3DStore.setState({ hovered: null, pulseLanterns: () => {} });
    },
  };
}
