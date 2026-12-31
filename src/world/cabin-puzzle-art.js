import * as T from "three";
import {addServiceTool} from "./hero-props.js";
import {heroAtlasMaterial,remapHeroUV} from "./hero-prop-materials.js";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";

function mapTexture(){
  const c=document.createElement("canvas");c.width=512;c.height=320;const g=c.getContext("2d");
  g.fillStyle="#c1b18c";g.fillRect(0,0,512,320);
  let seed=3391;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<1400;i++){g.fillStyle=i%3?"#473c2920":"#e9dfbc33";g.fillRect(rand()*512,rand()*320,1+rand()*5,1+rand()*3);}
  g.strokeStyle="#43584f";g.lineWidth=2;
  for(let y=44;y<310;y+=22){g.beginPath();for(let x=10;x<502;x+=12){const f=y+9*Math.sin(x*.025+y*.08);if(x===10)g.moveTo(x,f);else g.lineTo(x,f);}g.stroke();}
  g.strokeStyle="#69818b";g.lineWidth=12;g.beginPath();g.moveTo(276,15);g.bezierCurveTo(330,107,225,172,278,320);g.stroke();
  g.strokeStyle="#873e31";g.lineWidth=6;g.setLineDash([12,6]);g.beginPath();g.moveTo(426,65);g.lineTo(367,130);g.lineTo(258,181);g.lineTo(147,232);g.lineTo(77,260);g.stroke();g.setLineDash([]);
  g.fillStyle="#322d24";g.font="bold 20px sans-serif";g.fillText("PODHORIE",352,55);g.fillText("ZÁP. MOST",214,164);g.fillText("JASKYŇA TIEŇOV",14,286);
  g.font="16px monospace";g.fillText("N ↑  /  SPRÁVCA",20,26);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;return texture;
}
export function createCabinPuzzleArt(village){
  const root=new T.Group();root.position.set(village.x,0,village.z);
  const metal='enamel',worn='steel',wood='nylon',dark='rubber',mat=heroAtlasMaterial();
  function box(parent,w,h,d,x,y,z,kind){
    const geometry=Math.min(w,h,d)>.035?new RoundedBoxGeometry(w,h,d,1,.010):new T.BoxGeometry(w,h,d);
    remapHeroUV(geometry,kind);const m=new T.Mesh(geometry,mat);m.position.set(x,y,z);parent.add(m);return m;
  }
  function screw(parent,x,y,z){
    const g=new T.CylinderGeometry(.008,.008,.004,8);remapHeroUV(g,'steel');const m=new T.Mesh(g,mat);m.position.set(x,y,z);parent.add(m);
  }
  function batch(parent){
    const meshes=parent.children.filter(o=>o.isMesh&&o.material===mat);
    if(meshes.length<2)return;
    const geos=meshes.map(o=>{o.updateMatrix();let g=o.geometry.clone();if(g.index){const n=g.toNonIndexed();g.dispose();g=n;}return g.applyMatrix4(o.matrix);});
    const geo=mergeGeometries(geos,false);if(!geo)return;
    geos.forEach(g=>g.dispose());for(const o of meshes){o.removeFromParent();o.geometry.dispose();}
    parent.add(new T.Mesh(geo,mat));
  }
  // Old wall-mounted flat service screwdriver, retained by a bent metal hook.
  box(root,.035,.43,.20,-2.445,1.30,.75,wood);
  box(root,.10,.055,.12,-2.392,1.48,.75,worn);
  const tool=new T.Group();tool.position.set(-2.39,1.27,.75);root.add(tool);
  addServiceTool(tool);
  // Hollow case sits entirely on the existing desk, not in the walkway.
  const boxRoot=new T.Group();boxRoot.position.set(2.03,.88,1.76);root.add(boxRoot);
  box(boxRoot,.62,.045,.46,0,.023,0,metal);
  for(const z of [-.224,.224])box(boxRoot,.62,.20,.025,0,.123,z,metal);
  for(const x of [-.298,.298])box(boxRoot,.025,.20,.46,x,.123,0,metal);
  box(boxRoot,.55,.018,.39,0,.052,0,dark);
  for(const z of [-.217,.217])for(const x of [-.282,.282]){
    box(boxRoot,.038,.16,.029,x,.13,z,worn);
    box(boxRoot,.052,.025,.042,x,.224,z,worn);
  }
  for(const z of [-.17,.17]){box(boxRoot,.055,.04,.12,.294,.2,z,worn);}
  for(const x of [-.22,.22])box(boxRoot,.035,.018,.35,x,.056,0,dark);
  const lid=new T.Group();lid.position.set(.298,.223,0);boxRoot.add(lid);
  box(lid,.625,.04,.47,-.298,.01,0,metal);
  box(lid,.38,.013,.21,-.30,.036,0,worn);
  for(const x of [-.54,-.055])for(const z of [-.18,.18])screw(lid,x,.034,z);
  box(lid,.22,.006,.12,-.30,.043,.01,metal);
  for(const z of [-.17,.17])box(boxRoot,.06,.065,.09,.29,.221,z,worn);
  const latch=new T.Group();latch.position.set(-.315,.17,0);boxRoot.add(latch);
  box(latch,.04,.145,.12,-.012,0,0,worn);
  box(latch,.048,.045,.18,-.038,.052,0,dark);
  box(latch,.035,.032,.115,-.04,-.033,0,metal);
  box(latch,.032,.025,.023,-.059,.01,0,dark);
  const insertedTool=new T.Group();insertedTool.position.set(-.32,.16,.0);boxRoot.add(insertedTool);
  addServiceTool(insertedTool,true);
  const route=new T.Mesh(new T.PlaneGeometry(.54,.24),new T.MeshStandardMaterial({map:mapTexture(),roughness:.96,side:T.DoubleSide}));
  route.rotation.x=-Math.PI/2;route.position.set(-1.65,1.103,-1.43);root.add(route);
  for(const g of [root,boxRoot,lid,latch])batch(g);
  let latchAngle=0,lidAngle=0;
  function update(state,delta,{snap=false,visible=true}={}){
    const approach=(current,target,speed)=>snap?target:current+Math.sign(target-current)*Math.min(Math.abs(target-current),speed*Math.min(.1,Math.max(0,delta)));
    latchAngle=approach(latchAngle,state.caseUnlatched?1.10:0,4.2);
    lidAngle=approach(lidAngle,state.caseOpen?-1.42:0,3.8);
    latch.rotation.z=latchAngle;
    lid.rotation.z=lidAngle;
    tool.visible=!state.toolFound;insertedTool.visible=state.caseUnlatched&&!state.caseOpen;
    route.visible=!state.routeRead;root.visible=visible;
  }
  return {root,update,lidReady:()=>lidAngle<=-1.10,angles:()=>({latch:latchAngle,lid:lidAngle}),tool,route,lid,latch};
}
