/* eslint-disable */
// @ts-nocheck
// The oasis island's kit: a Bedouin tent on carpets, a pottery market, a palm well, dunes with cacti and a carpet
// seller's rack on its bare cells, and a palm-ringed tiled pool with a tiered fountain in the middle of its square,
// tiled and lit in the team's colour. See ./kits.
import { rgb } from "../palette";
import { ball, box, boxC, cone, cyl, gable, merge, slabShape } from "../kit";
import { colored, STYLES } from "../styles";
import { boulder, mixHex, tree, well } from "../scenery";
import type { Kit } from "./kits";

const FACE = Math.PI / 4;
const sand = { ...STYLES.sand, line: null };
const water = colored("aqua", "bay", { plain: true });
const deepWater = colored("jade", null, { plain: true, line: { width: 0 } });
const tile = colored("#3f8fb5", "ink");
const plaster = colored("#f1e4c8", "kraft");
const disc = (at, ru, rv, n = 20) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2; return at(Math.cos(t) * ru, Math.sin(t) * rv); });
const dunes = (S, at, list) => S.addStatic(merge(list.map(([u, v, r]) => { const [x, z] = at(u, v); return ball(r, { x, y: 0, z, sx: 1.4, sy: 0.22, ry: -FACE + u }, 14, 6); })), sand);
// a rug laid flat, its border and middle in two colours
const rug = (S, x, z, w, d, turn, a, b) => {
  S.addStatic(boxC(w, 0.02, d, { x, y: 0.02, z, ry: FACE + turn }), a);
  S.addStatic(boxC(w * 0.7, 0.02, d * 0.6, { x, y: 0.035, z, ry: FACE + turn }), b);
};
const pot = (S, x, z, s, style) => {
  S.addStatic(merge([ball(0.3 * s, { x, y: 0.3 * s, z, sy: 1.0 }, 10, 7), cyl(0.12 * s, 0.22 * s, { x, y: 0.5 * s, z }, 8, 0.16 * s)]), style);
};
const glow = ({ x, z, scale, lights }, [px, pz], y, d = 1.1) => lights.glows.push([x + (px - x) * scale, y * scale, z + (pz - z) * scale, d * scale, 1]);

const scenes = {
  tent(ctx) {
    const { S, at, block, rng } = ctx;
    S.addStatic(slabShape(disc(at, 2.5, 2.0), 0.005, 0.03), sand, { order: [0.1, 0.4] });
    // a long low tent of striped cloth on poles, open at the front over a rug and cushions
    const [tx, tz] = at(0, -0.7);
    S.addStatic(gable(0, 0, 2.6, 1.6, 1.0, 0.7, "x", 0.15).rotateY(FACE).translate(tx, 0, tz), "kraft");
    const back = [];
    { const [x, z] = at(0, -1.45); back.push(boxC(2.6, 1.0, 0.04, { x, y: 0.5, z, ry: FACE })); }
    S.addStatic(merge(back), "bark");
    S.addStatic(merge([[-1.3, -1.5], [1.3, -1.5], [-1.3, 0.1], [1.3, 0.1]].map(([u, v]) => { const [x, z] = at(u, v); return cyl(0.05, 1.05, { x, z }, 5); })), "wood");
    const [rx, rz] = at(0, 0.6); rug(S, rx, rz, 2.0, 1.4, 0, "red", "mustard");
    const cushions = [];
    for (const [u, v, c] of [[-0.6, 0.2, 0], [0.6, 0.2, 1], [0, -0.5, 2]]) { const [x, z] = at(u, v); cushions.push([ball(0.22, { x, y: 0.15, z, sy: 0.55 }, 8, 6), c]); }
    for (const [geo, c] of cushions) S.addStatic(geo, ["fig", "jade", "mustard"][c]);
    // a brass teapot on a tray, a lantern on a post
    const [px, pz] = at(0, 0.7);
    S.addStatic(cyl(0.3, 0.04, { x: px, y: 0.25, z: pz }, 10), "mustard");
    S.addStatic(merge([ball(0.12, { x: px, y: 0.38, z: pz, sy: 0.9 }, 8, 6), cone(0.06, 0.12, { x: px, y: 0.48, z: pz }, 6), cyl(0.02, 0.2, { x: px + 0.12, y: 0.35, z: pz - 0.12, rz: -0.8, ry: FACE }, 4)]), "mustard");
    const [lx, lz] = at(1.7, 0.6);
    S.addStatic(cyl(0.04, 1.4, { x: lx, z: lz }, 5), "graphite");
    S.addStatic(merge([cyl(0.12, 0.25, { x: lx, y: 1.4, z: lz }, 6), cone(0.13, 0.15, { x: lx, y: 1.65, z: lz }, 6)]), "mustard");
    glow(ctx, [lx, lz], 1.5);
    block(0, -0.7, 1.4); block(1.7, 0.6, 0.2);
    for (const [u, v] of [[-2.0, 1.0], [2.0, -1.2]]) { const [x, z] = at(u, v); boulder(S, x, z, 0.3, rng); }
  },
  pottery({ S, at, block, rng }) {
    S.addStatic(slabShape(disc(at, 2.4, 2.0), 0.005, 0.03), sand, { order: [0.1, 0.4] });
    // an awning on four poles over a market of clay jars, bowls and tall amphorae
    const [ax, az] = at(-0.3, -0.5);
    S.addStatic(merge([[-1.2, -1.2], [0.6, -1.2], [-1.2, 0.2], [0.6, 0.2]].map(([u, v]) => { const [x, z] = at(u, v); return cyl(0.05, 1.8, { x, z }, 5); })), "wood");
    S.addStatic(boxC(2.0, 0.05, 1.6, { x: ax, y: 1.82, z: az, ry: FACE, rx: 0.08 }), plaster);
    const [rx, rz] = at(-0.3, -0.5); rug(S, rx, rz, 1.8, 1.4, 0, "brick", "butter");
    for (const [u, v, s, c] of [[-0.9, -0.9, 1.4, "clay"], [-0.3, -1.0, 1.1, "brick"], [0.2, -0.8, 0.9, "clay"], [-0.8, -0.2, 0.8, "kraft"], [-0.2, -0.3, 0.7, tile], [0.3, -0.1, 0.6, "clay"]]) { const [x, z] = at(u, v); pot(S, x, z, s, c); }
    const bowls = [];
    for (const [u, v] of [[0.9, 0.8], [1.2, 0.5], [1.05, 0.65]]) { const [x, z] = at(u, v); bowls.push(cyl(0.25, 0.14, { x, y: bowls.length * 0.12, z }, 10, 0.32)); }
    S.addStatic(merge(bowls), "clay");
    block(-0.3, -0.5, 1.2); block(1.05, 0.65, 0.4);
    // a tall amphora fallen on its side
    const [fx, fz] = at(-1.5, 1.0);
    S.addStatic(ball(0.28, { x: fx, y: 0.26, z: fz, sx: 1.8, ry: FACE }, 10, 7), "clay"); block(-1.5, 1.0, 0.5);
    const [bx, bz] = at(1.8, -1.0); boulder(S, bx, bz, 0.32, rng);
  },
  palmWell({ S, Tr, at, block, rng }) {
    S.addStatic(slabShape(disc(at, 2.2, 1.9), 0.005, 0.03), sand, { order: [0.1, 0.4] });
    const [wx, wz] = at(0.2, 0.2);
    well(S, wx, wz); block(0.2, 0.2, 1.0);
    for (const [u, v, s] of [[-1.2, -0.7, 0.6], [1.0, -1.2, 0.5]]) { const [x, z] = at(u, v); tree(Tr, "palm", x, z, s, rng); block(u, v, 0.3); }
    // water jars waiting by the well, and a trough
    for (const [u, v] of [[-0.9, 0.8], [-0.6, 1.1]]) { const [x, z] = at(u, v); pot(S, x, z, 0.9, "clay"); }
    const [tx, tz] = at(1.4, 1.1);
    S.addStatic(box(1.1, 0.35, 0.45, { x: tx, z: tz, ry: FACE }), "stone");
    S.addStatic(boxC(0.95, 0.02, 0.3, { x: tx, y: 0.33, z: tz, ry: FACE }), water);
    block(1.4, 1.1, 0.6); block(-0.75, 0.95, 0.5);
  },
  cacti({ S, Tr, at, block, rng }) {
    dunes(S, at, [[-0.5, -0.5, 2.2], [1.1, 0.9, 1.4]]);
    for (const [u, v, s] of [[-0.9, -0.6, 1.1], [0.6, -0.9, 0.8], [0.3, 0.6, 0.6], [-1.3, 0.8, 0.5]]) { const [x, z] = at(u, v); tree(Tr, "cactus", x, z, s, rng); block(u, v, 0.4 * s); }
    // barrel cacti with flowers, a skull of a rock or two
    const barrels = [], blooms = [];
    for (const [u, v] of [[1.4, 0.0], [-0.2, -1.5], [1.6, 1.4]]) { const [x, z] = at(u, v); barrels.push(ball(0.25, { x, y: 0.18, z, sy: 0.9 }, 10, 7)); blooms.push(ball(0.08, { x, y: 0.42, z }, 6, 4)); block(u, v, 0.25); }
    S.addStatic(merge(barrels), "jade"); S.addStatic(merge(blooms), "fig");
    for (const [u, v, r] of [[-1.8, -0.4, 0.4], [1.0, -1.7, 0.3]]) { const [x, z] = at(u, v); boulder(S, x, z, r, rng); block(u, v, r); }
  },
  carpets({ S, at, block, rng }) {
    S.addStatic(slabShape(disc(at, 2.3, 1.9), 0.005, 0.03), sand, { order: [0.1, 0.4] });
    // a carpet seller's rack: rugs hung over a pole between two posts, more rolled up beneath
    const posts = [];
    for (const d of [-1.4, 1.4]) { const [x, z] = at(d, -0.6); posts.push(cyl(0.06, 1.9, { x, z }, 6)); }
    { const [x, z] = at(1.5, -0.6); posts.push(cyl(0.04, 3.0, { x, y: 1.85, z, rz: Math.PI / 2, ry: FACE }, 6)); }
    S.addStatic(merge(posts), "wood");
    [["red", "mustard"], [tile, "card"], ["fig", "butter"]].forEach(([a, b], i) => {
      const [x, z] = at(-0.9 + i * 0.9, -0.6);
      S.addStatic(boxC(0.8, 1.3, 0.04, { x, y: 1.2, z, ry: FACE }), a);
      S.addStatic(boxC(0.5, 0.8, 0.05, { x, y: 1.2, z, ry: FACE }), b);
    });
    block(0, -0.6, 1.5);
    const rolls = [];
    for (const [u, v] of [[-0.6, 0.6], [0.1, 0.65], [-0.25, 0.6]]) { const [x, z] = at(u, v); rolls.push(cyl(0.16, 1.2, { x: x + 0.6, y: 0.16 + (rolls.length === 2 ? 0.27 : 0), z, rz: Math.PI / 2 }, 9)); }
    rolls.forEach((r, i) => S.addStatic(r, ["brick", "jade", "mustard"][i]));
    block(-0.3, 0.6, 0.7);
    const [rx, rz] = at(1.2, 1.0); rug(S, rx, rz, 1.2, 0.8, 0.3, "heather", "brick");
    const [bx, bz] = at(-1.9, 1.2); boulder(S, bx, bz, 0.3, rng);
  },
  dunes({ S, Tr, at, block, rng }) {
    dunes(S, at, [[-0.5, 0.1, 1.6], [0.6, -0.6, 1.2], [0.8, 0.8, .8]]);
    for (const [u,v,s] of [[-1,-.4,.5],[.3,-.8,.4],[.8,.5,.4]]) { const [x,z]=at(u,v); tree(Tr,"cactus",x,z,s,rng); block(u,v,.3); }
    const [x,z]=at(0,.9); S.addStatic(merge([boxC(.7,.06,.35,{x,y:.08,z,ry:FACE}),boxC(.06,.3,.35,{x,y:.26,z,ry:FACE})]),"wood"); block(0,.9,.4);
  },
  caravansary({ S, Tr, at, block, rng }) {
    const [x,z]=at(0,-.4); S.addStatic(gable(0,0,2.4,1.5,.9,.6,"x",.1).rotateY(FACE).translate(x,0,z),"kraft");
    S.addStatic(boxC(1.2,.05,.8,{x,y:1.5,z,ry:FACE}),"red");
    for(const [u,v] of [[-1.4,.7],[1.4,.7]]) { const [px,pz]=at(u,v); tree(Tr,"palm",px,pz,.55,rng); block(u,v,.3); }
    rug(S,...at(0,.9),1.6,1,.2,"mustard","brick");
    for(const [u,v] of [[-.8,1.1],[.8,1.1],[0,1.5]]) { const [px,pz]=at(u,v); pot(S,px,pz,.7,"clay"); }
    block(0,-.4,1.2);
  },
  dateGrove({ S, Tr, at, block, rng }) {
    for(const [u,v,s] of [[-1,-.8,.9],[.9,-1,.85],[-.3,.8,.7],[1.2,.7,.65]]) { const [x,z]=at(u,v); tree(Tr,"palm",x,z,s,rng); block(u,v,.35); }
    const [x,z]=at(0,0); S.addStatic(box(1.5,.3,.8,{x,y:.15,z,ry:FACE}),"wood");
    for(let i=0;i<4;i++) { const [px,pz]=at(-.45+i*.3,.1); S.addStatic(ball(.12,{x:px,y:.42,z:pz},8,6),"mustard"); }
    block(0,0,.7);
  },
  saltGarden({ S, Tr, at, block, rng }) {
    S.addStatic(slabShape(disc(at,2.2,1.7),.005,.03),{...STYLES.sand,solid:{...STYLES.sand.solid,color:"#eee2cb"},line:null});
    for(const [u,v] of [[-1,-.8],[0,-1],[1,-.7],[-.5,.7],[.7,.8]]) { const [x,z]=at(u,v); S.addStatic(merge([cyl(.05,.6,{x,y:.3,z},5),ball(.18,{x,y:.65,z},8,6)]),"jade"); block(u,v,.3); }
    const [x,z]=at(0,.1); S.addStatic(cyl(.7,.08,{x,y:.08,z},8),"tile"); S.addStatic(cyl(.55,.03,{x,y:.14,z},8),water); block(0,.1,.6);
  },
  moonPool({ S, at, block, rng }) {
    const [x,z]=at(0,0); S.addStatic(cyl(1.35,.25,{x,y:.13,z},8),"plaster"); S.addStatic(cyl(1.15,.03,{x,y:.28,z},8),deepWater);
    for(let i=0;i<8;i++){ const a=i*Math.PI/4,px=x+Math.cos(a)*1.5,pz=z+Math.sin(a)*1.5; S.addStatic(cyl(.08,.55,{x:px,y:.27,z:pz},6),"wood"); }
    block(0,0,1);
  },
};

const smallProps = [
  (c) => { const [x,z]=c.at(0,0); pot(c.S,x,z,.65,"clay"); },
  (c) => { const [x,z]=c.at(0,0); well(c.S,x,z); },
  (c) => { const [x,z]=c.at(0,0); rug(c.S,x,z,.8,.55,0,"red","mustard"); },
  (c) => { const [x,z]=c.at(0,0); c.S.addStatic(merge([cyl(.04,.8,{x,z},5),cyl(.13,.22,{x,y:.5,z},6),cone(.13,.15,{x,y:.68,z},6)]),"mustard"); c.lights.glows.push([x,.6*c.scale,z,.6*c.scale]); },
  (c) => { const [x,z]=c.at(0,0); c.S.addStatic(box(1,.3,.4,{x,y:.15,z,ry:FACE}),"wood"); },
  (c) => { const [x,z]=c.at(0,0); c.S.addStatic(merge([ball(.12,{x,y:.35,z},8,6),cone(.15,.2,{x,y:.52,z},6)]),"clay"); },
  (c) => { const [x,z]=c.at(0,0); c.S.addStatic(cyl(.3,.08,{x,y:.08,z},8),"tile"); c.S.addStatic(cyl(.22,.03,{x,y:.14,z},8),water); },
  (c) => { const [x,z]=c.at(0,0); tree(c.Tr,"palm",x,z,.4,c.rng); },
];
const features = {
  dateOasis: ({ S, Tr, at, block, rng }) => {
    for(const [u,v,s] of [[-1.4,-1.1,.9],[1.3,-1.1,.9],[-1.4,1,.8],[1.3,1,.8]]) { const [x,z]=at(u,v); tree(Tr,"palm",x,z,s,rng); block(u,v,.35); }
    const [x,z]=at(0,0); S.addStatic(box(1.1,.3,.6,{x,y:.15,z,ry:FACE}),"wood");
    for(let i=0;i<5;i++){ const [px,pz]=at(-.45+i*.22,.1); S.addStatic(ball(.12,{x:px,y:.42,z:pz},8,6),"mustard"); }
    block(0,0,.7);
  },
  caravanCamp: ({ S, Tr, at, block, rng, lights, x, z, scale }) => {
    S.addStatic(slabShape(disc(at, 3.5, 3.0), 0.005, 0.03), sand, { order: [0.1, 0.4] });
    // Two shelters and a shared carpeted court make this a campsite, not another market stall.
    for (const [u, v, turn, cloth] of [[-1.5, -1.0, -0.2, "red"], [1.5, 0.8, 0.25, "jade"]]) {
      const [tx, tz] = at(u, v);
      S.addStatic(gable(0, 0, 1.7, 1.3, 0.9, 0.6, "x", 0.12).rotateY(FACE + turn).translate(tx, 0, tz), "kraft");
      S.addStatic(boxC(1.5, 0.04, 0.75, { x: tx, y: 1.35, z: tz, ry: FACE + turn }), cloth);
      block(u, v, 1.1);
    }
    const [cx, cz] = at(0, 0);
    rug(S, cx, cz, 1.7, 1.3, 0.2, "mustard", "brick");
    for (const [u, v] of [[-0.7, 0.15], [0.75, -0.15], [0.05, 0.7]]) {
      const [px, pz] = at(u, v);
      pot(S, px, pz, 0.7, "clay");
    }
    for (const [u, v] of [[-2.4, 1.2], [2.4, -1.3]]) {
      const [px, pz] = at(u, v);
      tree(Tr, "palm", px, pz, 0.55, rng);
      block(u, v, 0.35);
    }
    const [lx, lz] = at(0, -1.45);
    S.addStatic(merge([cyl(0.05, 1.1, { x: lx, z: lz }, 6), ball(0.16, { x: lx, y: 1.2, z: lz }, 8, 6)]), "mustard");
    glow({ x, z, scale, lights }, [lx, lz], 1.2);
    block(0, 0, 1.1);
  },
  saltLagoon: ({ S, Tr, at, block, rng }) => {
    const [x,z]=at(0,0); S.addStatic(cyl(1.1,.12,{x,y:.12,z},8),"tile"); S.addStatic(cyl(.9,.03,{x,y:.2,z},8),water);
    for(const [u,v] of [[-2,-1],[2,-1],[-2,1],[2,1]]) { const [px,pz]=at(u,v); tree(Tr,"palm",px,pz,.65,rng); block(u,v,.3); }
    for(const [u,v] of [[-1.6,0],[1.6,0]]) { const [px,pz]=at(u,v); S.addStatic(box(.55,.3,.35,{x:px,y:.15,z:pz,ry:FACE}),"plaster"); }
    block(0,0,.8);
  },
  duneSea: ({ S, Tr, at, block, rng }) => {
    dunes(S, at, [[-1.7, -0.8, 1.7], [1.6, -0.7, 1.5], [0.3, 1.7, 1.4]]);
    for (const [u, v, s] of [[-2.2, 1.1, 0.75], [2.0, 1.3, 0.6], [0.2, -1.8, 0.7]]) {
      const [px, pz] = at(u, v);
      tree(Tr, "cactus", px, pz, s, rng);
      block(u, v, 0.4);
    }
    const stones = [];
    for (const [u, v, size] of [[-0.8, 1.4, 0.38], [1.5, -1.8, 0.42], [-1.5, -1.7, 0.32]]) {
      const [px, pz] = at(u, v);
      stones.push(ball(size, { x: px, y: size * 0.35, z: pz, sy: 0.55 }, 9, 6));
      block(u, v, size);
    }
    S.addStatic(merge(stones), "stone");
  },
};

// A palm-ringed pool tiled in blue, with a three-tier fountain in its middle crowned by a dome in the team's colour,
// and a lantern in the team's colour on the rim for every few thanks.
function centre(T, { colour, thanks, g, rng }) {
  const glows = T.glows, team = colored(colour, "graphite");
  // the octagonal basin: a tiled rim, water, a team-coloured band of tiles round its face
  T.addStatic(cyl(2.7, 0.45, {}, 8), plaster);
  T.addStatic(cyl(2.72, 0.1, { y: 0.22 }, 8), team);
  T.addStatic(cyl(2.45, 0.05, { y: 0.42 }, 8), water);
  T.addStatic(cyl(1.5, 0.02, { y: 0.45 }, 8), deepWater);
  // the fountain: a column and three bowls, getting smaller, under a little onion dome
  const parts = [cyl(0.22, 2.9 * g, { y: 0.4 }, 10)], bowls = [];
  for (const [y, r] of [[1.2, 1.2], [2.1, 0.8], [2.8, 0.5]]) bowls.push(cyl(r * g, 0.22, { y: y * g }, 12, r * g * 1.15));
  T.addStatic(merge(parts), plaster);
  T.addStatic(merge(bowls), tile);
  const top = 3.3 * g;
  T.addStatic(merge([ball(0.42 * g, { y: top + 0.25 * g, sy: 1.1 }, 12, 8), cone(0.2 * g, 0.55 * g, { y: top + 0.55 * g }, 10)]), team);
  T.addStatic(ball(0.08, { y: top + 1.15 * g }, 6, 4), "mustard");
  // water spilling from each bowl's lip
  for (const [y, r, k] of [[1.42, 1.38, 14], [2.32, 0.92, 10], [3.02, 0.58, 8]]) for (let i = 0; i < k; i++) {
    const a = i / k * Math.PI * 2, x0 = Math.cos(a) * r * g, z0 = Math.sin(a) * r * g, drop = y * g - (y === 1.42 ? 0.45 : (y === 2.32 ? 1.42 : 2.32) * g);
    T.stroke("crayon", [x0, y * g, z0, x0 * 1.08, y * g - drop * 0.5, z0 * 1.08, x0 * 1.12, y * g - drop, z0 * 1.12], { width: 0.06, color: rgb("#e8f4fb"), pressure: 0.9, seed: i + y * 10, taper: 0.5, order0: 0.6, order1: 0.9 });
  }
  // date palms round the pool, round the back so the fountain shows
  for (let i = 0; i < 5; i++) { const a = Math.PI + FACE - 1.4 + i * 0.7; tree(T, "palm", Math.cos(a) * 3.3, Math.sin(a) * 3.3, 0.8 + rng.f() * 0.15, rng); }
  // lanterns in the team's colour on the rim's corners, then between them
  const n = Math.min(16, 4 + Math.floor(thanks / 4)), lamp = { solid: { color: colour, shade: 0, fill: 0.96, lit: 0.95, deep: 0.1, flat: 0 }, fill: null, line: { color: "graphite", width: 0.05, pressure: 0.9, over: 0, overSd: 0.01, again: 0 } };
  const stands = [], lamps = [], caps = [];
  for (let i = 0; i < n; i++) {
    const a = (i < 8 ? i : i - 7.5) / 8 * Math.PI * 2 + Math.PI / 8, r = i < 8 ? 2.6 : 2.45, x = Math.cos(a) * r, z = Math.sin(a) * r;
    stands.push(cyl(0.04, 0.35, { x, y: 0.45, z }, 5));
    lamps.push(ball(0.13, { x, y: 0.92, z, sy: 1.3 }, 8, 6));
    caps.push(cone(0.12, 0.16, { x, y: 1.06, z }, 6));
    glows.push([x, 0.92, z, 0.9]);
  }
  T.addStatic(merge(stands), "graphite"); T.addStatic(merge(lamps), lamp); T.addStatic(merge(caps), "mustard");
  glows.push([0, top + 0.3, 0, 1.6]);
  const light = rgb(mixHex(colour, "#ffffff", 0.5));
  for (let i = 0; i < Math.min(60, thanks); i++) {
    const a = rng.f() * Math.PI * 2, d = 2.0 + rng.f() * 0.35, px = Math.cos(a) * d, pz = Math.sin(a) * d;
    T.stroke("crayon", [px - 0.05, 0.48, pz, px + 0.05, 0.48, pz], { width: 0.14, color: light, pressure: 1, seed: i, taper: 0.4, order0: 0.6, order1: 0.95 });
  }
}

export const OASIS_KIT: Kit = { scenes, centre, props: smallProps, features, dressing: false };
