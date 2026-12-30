// Deterministic SVG preview renderer for IluMap-compatible map-layout.json.
// Usage: node docs/world-design/render-map.mjs [input.json] [output.svg]
import fs from 'node:fs';
const input=process.argv[2]||'docs/world-design/map-layout.json';
const output=process.argv[3]||'docs/world-design/map-preview.svg';
const doc=JSON.parse(fs.readFileSync(input,'utf8'));
const W=1000,H=1000,pad=60,scale=(W-2*pad)/600;
const xy=([x,y])=>[pad+(x+300)*scale,pad+(y+300)*scale];
const d=(pts,close=false)=>pts.map((p,i)=>{const [x,y]=xy(p);return (i?'L':'M')+x.toFixed(1)+','+y.toFixed(1)}).join(' ')+(close?' Z':'');
const colors={mountains:'#3e4a46',forest:'#233a30',clearing:'#4b5140',swamp:'#3f514b',industrial:'#4c4840'};
let s='<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000"><rect width="100%" height="100%" fill="#101714"/><rect x="60" y="60" width="880" height="880" fill="#19231e" stroke="#829087" stroke-width="2"/>';
for(const z of doc.layers.zones||[]){s+=`<path d="${d(z.points,true)}" fill="${colors[z.type]||'#304036'}" fill-opacity=".72" stroke="#829087" stroke-opacity=".42"/><text x="${xy(z.points.reduce((a,p)=>[a[0]+p[0]/z.points.length,a[1]+p[1]/z.points.length],[0,0]))[0]}" y="${xy(z.points.reduce((a,p)=>[a[0]+p[0]/z.points.length,a[1]+p[1]/z.points.length],[0,0]))[1]}" fill="#c0c9c1" font-family="sans-serif" font-size="16" text-anchor="middle">${z.name.toUpperCase()}</text>`}
for(const w of doc.layers.water||[])s+=`<path d="${d(w.points,true)}" fill="#284c56" stroke="#6b9da2" stroke-width="3"/>`;
for(const r of doc.layers.rivers||[])s+=`<path d="${d(r.points)}" fill="none" stroke="#5d929a" stroke-width="${r.width||3}" stroke-linecap="round"/>`;
for(const r of doc.layers.roads||[])s+=`<path d="${d(r.points)}" fill="none" stroke="${r.type==='road_dirt'?'#b69c70':'#b9b08d'}" stroke-width="${r.width||2}" stroke-dasharray="${r.type==='path'?'7 7':'none'}" stroke-linecap="round"/>`;
for(const p of doc.pois||[]){const [x,y]=xy([p.x,p.y]);s+=`<circle cx="${x}" cy="${y}" r="${p.status==='slice'?8:6}" fill="${p.status==='slice'?'#e6c47b':'#d18b65'}" stroke="#101714" stroke-width="3"/><text x="${x+11}" y="${y-9}" fill="#e2d5bd" font-family="sans-serif" font-size="12">${p.name}</text>`}
s+='<text x="60" y="32" fill="#c6cec6" font-size="23" font-family="sans-serif">THE WOODS: UNKNOWN</text><text x="940" y="32" text-anchor="end" fill="#c6cec6" font-size="14">600 × 600 m · CONCEPT 01</text></svg>';
fs.writeFileSync(output,s); console.log(output);
