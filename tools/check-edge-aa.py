"""Actual WebGL test: AA preserves flat pixels, smooths diagonal edges, resizes."""
import sys
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
root=Path.cwd()
three=Path(sys.argv[1]).resolve()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=sys.argv[2],args=["--no-sandbox","--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader"])
    page=browser.new_page()
    errs=[]
    page.on("pageerror",lambda e: errs.append(str(e)))
    def serve(route):
        u=urlparse(route.request.url)
        if u.path=="/": return route.fulfill(content_type="text/html",body='<script type="importmap">{"imports":{"three":"/three/build/three.module.js"}}</script>')
        f=three/u.path.removeprefix("/three/") if u.path.startswith("/three/") else root/u.path.lstrip("/")
        return route.fulfill(path=f) if f.is_file() else route.abort()
    page.route("**/*",serve)
    page.goto("http://localhost/")
    result=page.evaluate("""async()=>{
      const T=await import('three'),{createEdgeAA}=await import('/src/core/edge-aa.js');
      const r=new T.WebGLRenderer({antialias:false});r.setSize(128,96);
      const s=new T.Scene(),c=new T.Camera();
      const p=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'void main(){float v=step(gl_FragCoord.x*.71+3.,gl_FragCoord.y);gl_FragColor=vec4(vec3(.12+v*.65),1.);}'}));p.frustumCulled=false;s.add(p);
      const pass=createEdgeAA(r);
      const gl=r.getContext();
      function pixels(){const a=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,a);return a;}
      r.render(s,c);const raw=pixels();pass.render();const aa=pixels();
      let changed=0,flatChanged=0,smoothed=0;
      for(let y=0;y<96;y++)for(let x=0;x<128;x++){let q=(y*128+x)*4,d=Math.abs(raw[q]-aa[q]);if(d>2){changed++;if(Math.abs(y-(x*.71+3))>4)flatChanged++;if(aa[q]>34&&aa[q]<193)smoothed++;}}
      r.setSize(160,80);r.render(s,c);pass.render();const resized=pixels();
      const result={changed,flatChanged,smoothed,resize:resized.length,error:gl.getError(),snapshot:pass.snapshot()};
      pass.dispose();r.dispose();return result;
    }""")
    print(result,errs)
    assert result["changed"]>30 and result["smoothed"]>30 and result["flatChanged"]==0,result
    assert result["resize"]==160*80*4 and result["snapshot"]["width"]==160 and result["error"]==0 and not errs,result
    browser.close()
