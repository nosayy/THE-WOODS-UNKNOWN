import * as T from "three";

// Both roof planes share their upper edge. Pitch is measured up from the eaves.
export function roofProfile(halfSpan, eave, pitch) {
  const rise = halfSpan * Math.tan(pitch);
  return { ridge: eave + rise, center: eave + rise / 2, length: Math.hypot(halfSpan, rise) };
}

export function grainTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const g = c.getContext("2d"),
    im = g.createImageData(c.width, c.height);
  let seed = 781;
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 512; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const u = (x * Math.PI) / 256,
        v = (y * Math.PI) / 64;
      const warp =
        2 * Math.sin(u + v) +
        Math.sin(3 * u - v) +
        4 * Math.exp(-((x - 169) ** 2 / 2400 + (y - 55) ** 2 / 180));
      const a =
        201 +
        18 * Math.sin(v * 17 + warp) +
        11 * Math.cos(v * 37 + warp * 2) +
        (seed / 4294967296 - 0.5) * 53;
      im.data.set([a, a, a, 255], (y * 512 + x) * 4);
    }
  g.putImageData(im, 0, 0);
  const texture = new T.CanvasTexture(c);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  return texture;
}

export function buildHouse(part, x, z, kind) {
  const story = kind === "story",
    fisher = kind === "fishers-camp" || kind === "hut201";
  const variant = Math.abs(Math.round(x * 11)) % 3;
  const timber = story ? 0x825c40 : fisher ? 0x536960 : [0x71503d, 0x645649, 0x635042][variant];
  const trim = 0x392922,
    metal = 0x383c3e;
  const half = story ? 2.7 : 3.52,
    depth = story ? 2.5 : 3.125,
    top = story ? 3.2 : 2.9;
  const opening = story ? 0.65 : 1.5;
  const span = half + 0.53,
    pitch = story ? 0.5 : 0.43;
  const { ridge, center, length } = roofProfile(span, top - 0.24, pitch);
  const beam = (u, y, v, w, h, d, color = timber, yaw = 0, tilt = 0) =>
    part("plank", x + u, y, z + v, w, h, d, color, yaw, tilt);
  const roof = fisher ? 0x653f33 : 0x394244;
  for (const s of [-1, 1]) {
    beam((s * span) / 2, center, 0, length + 0.05, 0.18, 2 * depth + 1.15, roof, 0, -s * pitch);
    // Standing seams and exposed rafters on both gables.
    for (let i = -6; i <= 6; i++)
      beam((s * span) / 2, center + 0.1, (i * (depth + 0.53)) / 6, length, 0.07, 0.058, metal, 0, -s * pitch);
    for (const end of [-1, 1]) {
      beam((s * span) / 2, center, end * (depth + 0.59), length + 0.08, 0.22, 0.11, trim, 0, -s * pitch);
      beam(s * (half - 0.1), top / 2, end * depth, 0.22, top, 0.24, trim);
    }
    beam(s * span, top - 0.24, 0, 0.16, 0.22, depth * 2 + 1.22, trim);
    for (let i = 0; i < 14; i++) {
      const y = ((i + 0.5) * top) / 14;
      const tint = i % 3 === 0 ? timber : timber + 0x090704;
      beam(s * half, y, 0, depth * 2, top / 14 - 0.012, 0.065, tint, Math.PI / 2);
      beam((s * (half + opening)) / 2, y, depth, half - opening, top / 14 - 0.012, 0.07, tint);
      if (s > 0) beam(0, y, -depth, 2 * half, top / 14 - 0.012, 0.07, tint);
    }
    const wx = s * (story ? 1.65 : 2.5),
      wy = story ? 1.95 : 1.65,
      w = story ? 0.86 : 1.18;
    const face = depth + 0.085;
    part("lamp", x + wx, wy, z + face, w - 0.08, 0.7, 0.035, fisher ? 0x8caa9e : 0xd08a43);
    for (const j of [-1, 1]) {
      beam(wx + (j * w) / 2, wy, face + 0.05, 0.09, 0.91, 0.12, trim);
      beam(wx, wy + j * 0.405, face + 0.05, w + 0.2, 0.105, 0.17, trim);
    }
    beam(wx, wy, face + 0.06, 0.05, 0.79, 0.07, metal);
    beam(wx, wy, face + 0.06, w, 0.05, 0.07, metal);
    if ((s === 1) !== fisher) beam(wx, wy - 0.08, face + 0.17, w + 0.3, 0.15, 0.06, 0x655445, 0, s * 0.24);
    beam(s * (opening + 0.07), 1.18, depth + 0.07, 0.14, 2.36, 0.16, trim);
    for (let j = 0; j < 12; j++)
      beam(
        s * (half - 0.35) * 0.5,
        0.025,
        ((j - 5.5) * depth) / 6,
        half - 0.1,
        0.04,
        depth / 6 - 0.012,
        0x544235,
      );
  }
  for (const end of [-1, 1]) {
    const rise = ridge - top;
    for (let j = 0; j < 10; j++)
      beam(
        0,
        top + ((j + 0.5) * rise) / 10,
        end * depth,
        2 * (rise / Math.tan(pitch)) * (1 - j / 10),
        rise / 10 + 0.01,
        0.17,
        timber,
      );
    beam(0, top + rise * 0.45, end * (depth + 0.115), 0.15, rise * 0.92, 0.17, trim);
    beam(0, top - 0.07, end * (depth + 0.09), half * 2, 0.18, 0.18, trim);
  }
  beam(0, ridge + 0.08, 0, 0.26, 0.23, depth * 2 + 1.35, metal);
  beam(0, 2.38, depth, opening * 2 + 0.32, 0.16, 0.22, trim);
  if (!story) {
    beam(0, 2.68, depth, 3, 0.46, 0.18, timber);
    beam(-2, ridge - 0.55, -1, 0.6, 2.35, 0.67, 0x59534b);
    beam(-2, ridge + 0.65, -1, 0.79, 0.18, 0.82, trim);
    for (let j = 0; j < 6; j++) beam(0, top - 0.17, j - 2.5, 6.6, 0.19, 0.16, trim);
    // Different interiors for the boat sheds, logging huts and village houses.
    for (let j = 0; j < 4; j++) beam(-2, 0.97 + j * 0.36, -2.62, 2.15, 0.075, 0.48, trim);
    for (const s of [-1, 1]) beam(-2 + s, 1.4, -2.65, 0.095, 2.3, 0.16, trim);
    for (let j = 0; j < 8; j++) {
      const u = -2.83 + (j % 4) * 0.43;
      beam(u, 1.11 + Math.floor(j / 4) * 0.36, -2.6, 0.25, 0.23, 0.27, j % 2 ? 0x69543e : 0x384843);
    }
    if (fisher) {
      for (const s of [-1, 1]) {
        beam(1.7, 1.57, -2.75, 0.087, 3.15, 0.08, 0x997356, 0, s * 0.73);
        beam(1.7 + s * 0.79, 0.67, -2.75, 0.26, 0.8, 0.085, 0x967353, 0, s * 0.73);
      }
    } else
      for (let j = 0; j < 4; j++) {
        beam(1.4 + j * 0.38, 1.74, -2.8, 0.34, 1.05, 0.08, j % 2 ? timber : trim, 0, (j - 2) * 0.07);
      }
  }
}

export function dressTower(part, x, z) {
  const rust = 0x884a2e,
    steel = 0x404c4d;
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const y = 2 + j * 4;
      part("beam", x, y, z + side * 2.15, 5.7, 0.17, 0.17, steel, 0, -side * 0.78);
      part("beam", x + side * 2.15, y, z, 5.7, 0.17, 0.17, steel, Math.PI / 2, side * 0.78);
      for (const dir of [-1, 1]) {
        part("beam", x + side * 2, y + 1.82, z + dir * 2, 0.56, 0.43, 0.56, rust);
        part("beam", x + side * 2, y + 1.82, z + dir * 2.3, 0.12, 0.12, 0.08, steel);
      }
    }
    part("beam", x + side * 0.49, 12.85, z + 3.06, 0.124, 0.85, 0.155, 0xc48933);
    for (let j = 0; j < 8; j++)
      part("beam", x + side * 2.91, 0.83, z - 2.5 + j * 0.7, 0.135, 1.8, 0.11, rust);
    part("beam", x + side * 2.7, 13.97, z - 2.74, 0.8, 0.12, 0.12, steel, 0, side * 0.6);
    part("lamp", x + side * 2.7, 14.18, z - 2.73, 0.11, 0.24, 0.14, 0xc66c2b);
  }
  part("beam", x - 2.56, 16.3, z - 2.58, 0.08, 4.7, 0.08, steel);
  for (let j = 0; j < 4; j++)
    part("beam", x - 2.56, 17.5 + j * 0.3, z - 2.58, 1.4 - j * 0.22, 0.038, 0.045, steel);
  part("lamp", x - 2.56, 18.75, z - 2.58, 0.115, 0.22, 0.115, 0xe94427);
}

export function dressFacility(part, x, z) {
  const steel = 0x445456,
    oxide = 0x804124;
  for (const s of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      part("beam", x + s * (1.9 + j * 0.95), 1.47, z + 5.33, 0.08, 2.87, 0.11, steel);
      part("beam", x + s * 9.24, 2.4, z + j * 1.35 - 4.8, 0.17, 4.8, 0.15, steel);
    }
    for (let j = 0; j < 4; j++) {
      const u = x + s * (2.5 + j * 1.7);
      part("beam", u, 3.4, z + 5.31, 0.069, 0.94, 0.06, steel);
      part("beam", u, 2.92, z + 5.33, 1.59, 0.12, 0.24, steel);
    }
    for (let j = 0; j < 5; j++) part("beam", x + s * 6, 5.7 + j * 0.97, z - 2, 1.75, 0.135, 1.75, oxide);
    for (let j = 0; j < 10; j++)
      part("beam", x + s * 8.15, 0.65 + j * 0.12, z + 5.36, 1.32, 0.07, 0.2, 0x1e292a);
    for (let j = 0; j < 3; j++)
      part("beam", x + s * 8.52, 3.9 - j * 0.24, z, 9.7, 0.12, 0.14, j ? steel : oxide, Math.PI / 2);
    part("beam", x + s * 5.2, 4.33, z + 5.32, 7.7, 0.16, 0.16, oxide);
    part("beam", x + s * 1.75, 4.55, z + 6, 0.16, 0.16, 2.52, steel);
  }
  part("beam", x, 4.6, z + 6.25, 4.4, 0.15, 2.5, steel);
  part("lamp", x, 4.48, z + 7.25, 3.8, 0.06, 0.12, 0xff7840);
  for (let j = -5; j <= 5; j++) part("beam", x + j * 1.6, 5.78, z + 4.9, 0.06, 1.25, 0.06, steel);
  part("beam", x, 6.36, z + 4.9, 16.1, 0.07, 0.07, steel);
}
