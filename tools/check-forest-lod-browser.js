window.checkForestLod=async()=>{
  const {createForest}=await import("./world-v2/forest-lod.js");
  const results=[];
  for(const [mobile,dead] of [[true,false],[true,true],[false,false]]){
  const testScene=new THREE.Scene();
  testScene.background=new THREE.Color(0x9b9b9b);
  testScene.add(new THREE.AmbientLight(0xffffff,2));
  const sun=new THREE.DirectionalLight(0xffffff,2);sun.position.set(1,8,7);testScene.add(sun);
  const cam=new THREE.PerspectiveCamera(54,renderer.domElement.width/renderer.domElement.height,.1,160);
  const update=createForest(testScene,[{x:0,y:0,z:0,h:8,dark:false,dead}],mobile);
  const range=mobile?72:102;
  const ctx=document.createElement("canvas").getContext("2d",{willReadFrequently:true});
  ctx.canvas.width=renderer.domElement.width;ctx.canvas.height=renderer.domElement.height;
  const sample=(distance,refresh)=>{
    cam.position.set(0,3.8,distance);cam.lookAt(0,3.8,0);
    update(0,distance,refresh,range);renderer.render(testScene,cam);
    ctx.drawImage(renderer.domElement,0,0);
    return {pixels:ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height).data.slice(),triangles:renderer.info.render.triangles};
  };
  const diff=(a,b)=>{
    let changed=0,visible=0;
    for(let i=0;i<a.pixels.length;i+=4){
      if(Math.max(...[0,1,2].map(j=>Math.abs(a.pixels[i+j]-b.pixels[i+j])))>24)changed++;
      // The untouched background is identical; normalize by the union of foreground pixels.
      if(a.pixels[i]!==155||a.pixels[i+1]!==155||a.pixels[i+2]!==155||b.pixels[i]!==155||b.pixels[i+1]!==155||b.pixels[i+2]!==155)visible++;
    }
    return {changed,ratio:changed/Math.max(1,visible),triangles:[a.triangles,b.triangles]};
  };
  for(const d of mobile?[13,29,72]:[24,55,102]){
    results.push({mobile,dead,distance:d,...diff(sample(d-.025,false),sample(d+.025,true))});
  }
  }
  return results;
};
