// Retain every edge vertex so an adjacent full-resolution patch never cracks.
export function distantIndices(size = 48, step = 4) {
  const indices = [];
  const id = (x, z) => z * (size + 1) + x;
  for (let z = 0; z < size; z += step)
    for (let x = 0; x < size; x += step) {
      const mid = id(x + step / 2, z + step / 2);
      const corners = [
        [x, z],
        [x, z + step],
        [x + step, z + step],
        [x + step, z],
        [x, z],
      ];
      for (let i = 0; i < 4; i++) {
        const [a, b] = corners[i],
          [c, d] = corners[i + 1];
        const edge = (a === c && (a === 0 || a === size)) || (b === d && (b === 0 || b === size));
        const count = edge ? step : 1;
        const delta = (id(c, d) - id(a, b)) / count;
        for (let j = 0; j < count; j++) indices.push(mid, id(a, b) + j * delta, id(a, b) + (j + 1) * delta);
      }
    }
  return indices;
}

export function soilCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d"),
    im = ctx.createImageData(256, 256);
  let seed = 395;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 65536; i++) {
    const u = ((i % 256) * Math.PI) / 128,
      v = ((i >> 8) * Math.PI) / 128;
    const patch =
      Math.sin(u * 3 + Math.cos(v * 4) * 2) +
      0.55 * Math.cos(v * 7 + u * 5) +
      0.37 * Math.sin(13 * u + 21 * v);
    const value = 48 + patch * 9 + rand() * 30 - 15;
    im.data.set([value * 1.02 - patch * 4, value * .91, value * 0.75, 255], i * 4);
  }
  ctx.putImageData(im, 0, 0);
  // Needles and leaf litter are baked once, without transparent meshes.
  for (let j = 0; j < 1750; j++) {
    const x = rand() * 256,
      y = rand() * 256,
      a = rand() * 6.28,
      len = rand() * 5 + 1;
    ctx.strokeStyle = j % 3 ? "#221c179c" : "#a28a5d9c";
    ctx.lineWidth = j % 7 ? 0.54 : 1.55;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len * Math.cos(a), y + len * Math.sin(a));
    ctx.stroke();
  }
  // Small patches of moss, stone and decaying leaves.
  for(let i=0;i<720;i++){
    const x=rand()*256,y=rand()*256,r=.6+rand()*2.2;
    ctx.fillStyle=i%4===0?"#69745b88":i%3===0?"#8e806f55":"#29272088";
    ctx.beginPath();ctx.ellipse(x,y,r,r*(.3+rand()*.65),rand()*6.28,0,Math.PI*2);ctx.fill();
  }
  return canvas;
}
