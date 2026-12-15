/* eslint-disable */
// @ts-nocheck
// Wooden name signs: a post and board drawn like the rest of the garden, with the name painted on in chalk
// (a canvas in the app's own font), so it moves exactly with the view.
import * as THREE from "three";
import { colored, registerStyles } from "./styles";
import { box, cyl, merge } from "./kit";
import { RNG } from "./rng";

registerStyles({
  // no paint marks: their strokes would lie across the name
  signboard: colored('#8a5a38', '#4a2d1c', { plain: true }),
});

/** The names are on a layer of their own, so they can be left out when too small to read. */
const SIGN_LAYER = 2;
const SIGN = { w: 4.4, h: 1.25, y: 0.35 };
const FACE = Math.PI / 4;                 // the board looks toward +x, +z, where the camera is
const OUT = Math.SQRT1_2;

let repaint = () => {};
/** Called when a name has been (re)painted, so a resting garden draws again. */
const onSignPaint = fn => { repaint = fn || (() => {}); };

function buildSignPost(S, x, z) {
  S.addStatic(cyl(0.11, SIGN.y + SIGN.h * 0.8, { x, z }, 7), 'wood');
  S.addStatic(box(SIGN.w, SIGN.h, 0.1, { x: x + 0.1 * OUT, y: SIGN.y, z: z + 0.1 * OUT, ry: FACE }), 'signboard');
  S.addStatic(merge([-1, 1].map(s => cyl(0.06, 0.04, { x: x + (0.2 * OUT) + s * 1.95 * OUT, y: SIGN.y + SIGN.h / 2, z: z + (0.2 * OUT) - s * 1.95 * OUT }, 6))), 'graphite');
}

function paintName(canvas, name, family) {
  const g = canvas.getContext('2d'), w = canvas.width, h = canvas.height, rng = new RNG('sign:' + name);
  g.clearRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
  const max = w - 24;
  let size = h * 0.74, text = name;
  const font = () => { g.font = `700 ${size}px ${family}`; };
  font();
  while (g.measureText(text).width > max && size > h * 0.5) { size -= 4; font(); }
  if (g.measureText(text).width > max) {
    const letters = Array.from(name);
    while (letters.length > 1 && g.measureText(letters.join('') + '…').width > max) letters.pop();
    text = letters.join('').trimEnd() + '…';
  }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fffaea'; g.strokeStyle = '#fffaea'; g.lineJoin = 'round';
  // two passes a hair apart, as if gone over twice
  g.fillText(text, w / 2, h / 2 + 4);
  g.globalAlpha = 0.6; g.lineWidth = 2.5;
  g.strokeText(text, w / 2 + 2, h / 2 + 3);
  g.globalAlpha = 1;
  // the board's grain shows through the chalk
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 420; i++) {
    g.globalAlpha = 0.3 + rng.f() * 0.4;
    g.fillRect(rng.f() * w, rng.f() * h, 1 + rng.f() * 2, 1 + rng.f());
  }
  g.globalAlpha = 1;
}

/** Puts the name on the board of a finished sheet; it appears as the sheet draws itself in. */
function signFontFamily() {
  return getComputedStyle(document.documentElement).getPropertyValue('--font-bricolage-grotesque').trim() || 'sans-serif';
}

function addSignText(sheet, name, x, z) {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = Math.round(512 * SIGN.h / SIGN.w);
  const family = signFontFamily();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  const paint = () => { paintName(canvas, name, family); tex.needsUpdate = true; };
  paint();
  let gone = false;
  // the font may still be on its way: paint again when it is here
  document.fonts.load(`700 80px ${family}`, name).then(() => { if (!gone) { paint(); repaint(); } }, () => {});
  const geo = new THREE.PlaneGeometry(SIGN.w * 0.96, SIGN.h * 0.96);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  const mesh = new THREE.Mesh(geo, mat);
  // just proud of the board's face
  mesh.position.set(x + 0.23 * OUT, SIGN.y + SIGN.h / 2, z + 0.23 * OUT);
  mesh.rotation.y = FACE;
  mesh.layers.set(SIGN_LAYER);
  mesh.renderOrder = 1;
  sheet.group.add(mesh);
  mesh.updateMatrixWorld(true);
  sheet.own.push(geo, mat, tex, { dispose: () => { gone = true; } });
  const reveal = sheet.setReveal.bind(sheet);
  sheet.setReveal = (r, centre) => { reveal(r, centre); mesh.visible = r > 0.6; };
}

export { SIGN, SIGN_LAYER, addSignText, buildSignPost, onSignPaint, signFontFamily };
