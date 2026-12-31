import * as T from 'three';

// Compact wall-mounted notes. Dark, weathered card stock and a dark printed
// frame keep the evidence recognisable even in the close-range flashlight.
const TEXT=Object.freeze({
 'investigation-roster':['SEKTOR 04','SLUŽOBNÝ ROZPIS',['M. Hrivnáková — MH-06','J. Varga — 04-17','M. Bielik / sprievod','núdzová trasa: západ']],
 'investigation-cave-tag':['04-17','IDENTIFIKAČNÁ ZNÁMKA',['J. Varga','02:14 / rozdelenie','Marta — servisný výstup']],
 'investigation-lumen-trace':['LUMEN / VÝSTUP','MECHANICKÝ ZÁZNAM',['02:19 / MH-06','prechod: jedna osoba','02:21 / signál v podzemí']],
 'investigation-tower-log':['KNIHA ODCHODOV','STRÁŽNA VEŽA',['02:37 / M. Hrivnáková','východný chodník','neveriť hlasu']],
});
function evidenceMaterial([title,subtitle,lines]){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
 const g=canvas.getContext('2d');
 g.fillStyle='#82765c';g.fillRect(0,0,512,256);
 g.fillStyle='#31291e';g.fillRect(0,0,512,11);g.fillRect(0,245,512,11);g.fillRect(0,0,11,256);g.fillRect(501,0,11,256);
 g.fillStyle='#1f1810';g.font='bold 43px monospace';g.fillText(title,25,55,462);
 g.font='bold 24px monospace';g.fillText(subtitle,25,88,462);
 g.strokeStyle='#352b1e';g.lineWidth=4;g.beginPath();g.moveTo(25,102);g.lineTo(487,102);g.stroke();
 g.font='italic 22px serif';lines.forEach((v,i)=>g.fillText(v,29,133+i*27,454));
 for(let base=0;base<156;base++){const x=(base*137.1)%512,y=(base*83.7)%256;g.fillStyle=base%3?'#3b3025a0':'#b0a08345';g.fillRect(x,y,1+base%5,1+base%4);}
 for(const x of [18,494]){g.fillStyle='#1e1d18';g.beginPath();g.arc(x,18,8,0,Math.PI*2);g.fill();g.fillStyle='#6b6045';g.fillRect(x-2,14,4,4);}
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
 // Matte and deliberately low reflectance, not emissive: the flashlight still
 // controls whether the paper can be found; full-size readable text is in journal.
 return new T.MeshStandardMaterial({map,roughness:1,color:0x75634a});
}
export function createInvestigationArt(sites){
 const art=new Map();
 const paperGeometry=new T.PlaneGeometry(.48,.27);
 for(const site of sites){
  const root=new T.Group();root.name=site.id;
  root.position.set(site.position.x,site.position.y,site.position.z);
  root.rotation.y=site.yaw;
  const paper=new T.Mesh(paperGeometry,evidenceMaterial(TEXT[site.id]));
  root.add(paper); // one draw call, zero physics footprints or extra lights
  art.set(site.id,root);
 }
 return art;
}
