/*
 * Nexus RP: decorative GPU backdrop for the upstream Liquid Glass lens.
 * One decorative scene is rendered into an RGBA framebuffer; the visible
 * background and Bilal lens use that exact image. Never capture live DOM,
 * user input, or page text. Only the site's own decorative assets are used.
 * References: WebGL 1.0 specification (framebuffer textures); WebKit/Safari
 * issue 245510 (SVG reference backdrop filters); Apple WWDC25 Liquid Glass.
 */
(() => {
  "use strict";
  const root=document.documentElement;
  const hero=document.querySelector("body.index .hero");
  const sky=hero?.querySelector("canvas.ribbons");
  const rack=hero?.querySelector(".ornaments");
  if(!hero||!sky||!rack||!window.WebGL2RenderingContext)return;
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const contrast=matchMedia("(prefers-contrast: more)");
  const transparency=matchMedia("(prefers-reduced-transparency: reduce)");
  const forced=matchMedia("(forced-colors: active)");
  if(contrast.matches||transparency.matches||forced.matches)return;
  const canvas=document.createElement("canvas");
  canvas.className="nx-gpu-scene";
  canvas.setAttribute("aria-hidden","true");canvas.hidden=true;
  const gl=canvas.getContext("webgl",{alpha:false,antialias:false,depth:false,stencil:false,
    preserveDrawingBuffer:true,powerPreference:"low-power",failIfMajorPerformanceCaveat:true});
  if(!gl)return;

  const vertex=`
attribute vec2 aQuad;
uniform vec2 uView,uCenter,uSize;
uniform float uAngle;
varying vec2 vUV;
void main(){
  vec2 p=(aQuad-0.5)*uSize;
  float c=cos(uAngle),s=sin(uAngle);
  p=uCenter+vec2(c*p.x-s*p.y,s*p.x+c*p.y);
  gl_Position=vec4(p.x/uView.x*2.0-1.0,1.0-p.y/uView.y*2.0,0.0,1.0);
  vUV=aQuad;
}`;
  const baseFragment=`
precision highp float;
varying vec2 vUV;
uniform sampler2D uBack,uSky,uFront;
uniform vec2 uView,uHero;
uniform vec4 uSkyRect;
uniform float uOffset;
void main(){
  vec2 p=vUV*uView+vec2(0.0,uOffset);
  vec2 uv=clamp(p/uHero,0.0,1.0);
  vec4 background=texture2D(uBack,uv);
  vec3 c=background.rgb+vec3(0.027,0.051,0.114)*(1.0-background.a);
  vec2 su=(p-uSkyRect.xy)/max(uSkyRect.zw,vec2(1.0));
  if(all(greaterThanEqual(su,vec2(0.0)))&&all(lessThanEqual(su,vec2(1.0)))){
    vec4 ribbons=texture2D(uSky,su)*(.92*(1.0-smoothstep(.82,1.0,su.y)));
    c=ribbons.rgb+c*(1.0-ribbons.a);
  }
  vec4 veil=texture2D(uFront,uv);
  c=veil.rgb+c*(1.0-veil.a);
  gl_FragColor=vec4(c,1.0);
}`;
  const spriteFragment=`
precision mediump float;
varying vec2 vUV;
uniform sampler2D uSprite;
uniform float uOpacity,uMirror,uForestMask;
void main(){
  vec2 uv=vec2(mix(vUV.x,1.0-vUV.x,uMirror),vUV.y);
  float mask=1.0;
  if(uForestMask>0.5){
    mask=uv.x<.45?mix(1.0,.533,clamp((uv.x-.05)/.40,0.0,1.0)):.533*(1.0-clamp((uv.x-.45)/.55,0.0,1.0));
  }
  gl_FragColor=texture2D(uSprite,uv)*uOpacity*mask;
}`;
  const blitFragment=`
precision highp float;
varying vec2 vUV;
uniform sampler2D uScene;
void main(){gl_FragColor=texture2D(uScene,vec2(vUV.x,1.0-vUV.y));}`;
  function program(fragment){
    const p=gl.createProgram();
    function shader(type,source){const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh);return sh;}
    const v=shader(gl.VERTEX_SHADER,vertex),f=shader(gl.FRAGMENT_SHADER,fragment);
    gl.linkProgram(p);gl.deleteShader(v);gl.deleteShader(f);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n);}
    return {p,u,a:gl.getAttribLocation(p,"aQuad")};
  }
  let base,sprite,lens,quad,fbo,target,cordTexture;
  try{
    base=program(baseFragment);sprite=program(spriteFragment);lens=program(blitFragment);
    quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);
    fbo=gl.createFramebuffer();target=gl.createTexture();
    cordTexture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,cordTexture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,2,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([102,180,255,255,255,255,255,255]));
    textureParameters();
  }catch{return;}
  hero.prepend(canvas);
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const maxTex=gl.getParameter(gl.MAX_TEXTURE_SIZE);
  let frame=0,generation=0,scene=null,preparing=false,disabled=false,viewW=0,viewH=0,sceneW=0,sceneH=0,qualityLimit=3,sceneLimit=2.75;
  let lastFrame=0,interactiveUntil=0,resizeTimer=0,wasVisible=false,dirty=true,pendingWinter=null,lastSceneAt=0,lastSceneKey="",validatedScene=null,sceneVersion=0;
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  const all=(selector,scope=document)=>Array.from(scope.querySelectorAll(selector));
  const number=(s,fallback=0)=>Number.parseFloat(s)||fallback;
  function textureParameters(){
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  }
  function upload(image,owned,validate=false){
    if(image.width>maxTex||image.height>maxTex)throw Error("texture size");
    if(validate){
      // A tiny one-time check of our static decorative image (not page
      // pixels). Some older WebKit builds load a blank foreignObject.
      const probe=document.createElement("canvas");probe.width=probe.height=12;
      const ctx=probe.getContext("2d");ctx.drawImage(image,0,0,12,12);
      const data=ctx.getImageData(0,0,12,12).data;
      if(!data.some((v,i)=>i%4===3&&v>45))throw Error("empty decorative texture");
    }
    const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
    textureParameters();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    if(gl.getError()!==gl.NO_ERROR){gl.deleteTexture(texture);throw Error("decorative texture upload");}
    owned.push(texture);return texture;
  }
  function bind(p){
    gl.useProgram(p.p);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(p.a);gl.vertexAttribPointer(p.a,2,gl.FLOAT,false,0,0);
    gl.uniform2f(p.u.uView,viewW,viewH);
  }
  function shape(p,x,y,w,h,angle=0){gl.uniform2f(p.u.uCenter,x,y);gl.uniform2f(p.u.uSize,w,h);gl.uniform1f(p.u.uAngle,angle);}
  function tex(p,name,t,unit){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(p.u[name],unit);}
  const draw=()=>gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  function resizeBuffer(w,h){
    const q=Math.max(1,Math.min(devicePixelRatio||1,qualityLimit,Math.sqrt(3800000/(w*h)),maxTex/w,maxTex/h));
    const dw=Math.max(1,Math.round(w*q)),dh=Math.max(1,Math.round(h*q));
    viewW=w;viewH=h;canvas.style.height=h+"px";
    const sq=Math.min(q,sceneLimit),sw=Math.max(1,Math.round(w*sq)),sh=Math.max(1,Math.round(h*sq));
    if(canvas.width===dw&&canvas.height===dh&&sceneW===sw&&sceneH===sh&&canvas.dataset.ready)return;
    canvas.width=dw;canvas.height=dh;sceneW=sw;sceneH=sh;canvas.dataset.ready="1";
    gl.bindTexture(gl.TEXTURE_2D,target);textureParameters();
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,sw,sh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,target,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("framebuffer");
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    canvas.dataset.resolution=dw+"x"+dh;canvas.dataset.sceneResolution=sw+"x"+sh;
  }

  // Static texture generation, only at setup/resize/theme changes. We use
  // declarative snippets of our decorative CSS, not DOM screenshots.
  const escapeXML=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));
  function css(c,keys){return keys.map(k=>[k,c.getPropertyValue(k)]).filter(x=>x[1]).map(([k,v])=>k+":"+v).join(";");}
  const look=["background","border-top","border-right","border-bottom","border-left","border-radius","box-shadow","filter","clip-path","box-sizing"];
  const position=["position","left","top","width","height"];
  function element(tag,style,inner="",extra=""){return "<"+tag+' style="'+escapeXML(style)+'"'+extra+">"+inner+"</"+tag+">";}
  function renderSVG(w,h,html,scale=1){
    const px=Math.max(1,Math.ceil(w*scale)),py=Math.max(1,Math.ceil(h*scale));
    // Explicit CSS scaling inside a physical-size foreignObject avoids the
    // WebKit rasterizer's inconsistent SVG viewBox scaling of HTML children.
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+px+'" height="'+py+'"><foreignObject width="'+px+'" height="'+py+'"><div xmlns="http://www.w3.org/1999/xhtml" style="position:relative;width:'+px+'px;height:'+py+'px;margin:0;padding:0;overflow:hidden;"><div style="position:relative;width:'+w+'px;height:'+h+'px;margin:0;padding:0;overflow:hidden;transform:scale('+scale+');transform-origin:0 0;font:16px/1.55 Arial,sans-serif;">'+html+'</div></div></foreignObject></svg>';
    return image("data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg));
  }
  function image(src){
    return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error("decorative image"));im.src=src;});
  }
  let logoImage,forestSource;
  function getLogo(){return logoImage||(logoImage=image("/logo.png"));}
  async function getForest(){
    if(!forestSource)forestSource=(async()=>{
      const r=await fetch("/forest.svg");if(!r.ok)throw Error("forest");
      // The project's SVG has a viewBox but no physical size. WebKit otherwise
      // chooses a tiny fallback raster size for texture upload.
      const svg=(await r.text()).replace(/<svg\b/, '<svg width="960" height="720"');
      return image("data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg));
    })();
    return forestSource;
  }
  async function createLogoSprite(el,ballW,ballH,scale){
    const src=await getLogo(),c=getComputedStyle(el),w=number(c.width),h=number(c.height,w),pad=24;
    if(!w||!h)throw Error("logo layout");
    const W=w+pad*2,H=h+pad*2;
    const c2=document.createElement("canvas");c2.width=Math.ceil(W*scale);c2.height=Math.ceil(H*scale);
    const ctx=c2.getContext("2d");ctx.scale(scale,scale);
    // Same white artwork; match the original two CSS drop-shadow layers.
    ctx.shadowColor="rgba(188,255,255,.42)";ctx.shadowBlur=16*scale;
    ctx.drawImage(src,pad,pad,w,h);
    ctx.shadowColor="rgba(0,24,89,.64)";ctx.shadowBlur=4*scale;ctx.shadowOffsetY=4*scale;
    ctx.drawImage(src,pad,pad,w,h);
    ctx.shadowColor="transparent";ctx.shadowBlur=0;ctx.shadowOffsetY=0;
    ctx.drawImage(src,pad,pad,w,h);
    return {image:c2,w:W,h:H,x:el.offsetLeft+w/2-ballW/2,y:el.offsetTop+h/2-ballH/2};
  }
  function pseudoLayer(el,pseudo){
    const c=getComputedStyle(el,pseudo);
    return element("div",css(c,[...position,...look]),"");
  }
  function trimStatic(image,w,h){
    // One-time alpha-bound trim of our static sprite, not framebuffer
    // readback. Avoid drawing large transparent shadow padding every frame.
    const c=document.createElement("canvas");c.width=image.width;c.height=image.height;
    const ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(image,0,0);
    const data=ctx.getImageData(0,0,c.width,c.height).data;
    let x0=c.width,y0=c.height,x1=0,y1=0;
    for(let y=0,i=3;y<c.height;y++)for(let x=0;x<c.width;x++,i+=4)if(data[i]>1){
      x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
    }
    if(x1<x0||y1<y0)throw Error("empty ornament");
    x0=Math.max(0,x0-2);y0=Math.max(0,y0-2);x1=Math.min(c.width-1,x1+2);y1=Math.min(c.height-1,y1+2);
    const cw=x1-x0+1,ch=y1-y0+1;
    const out=document.createElement("canvas");out.width=cw;out.height=ch;
    out.getContext("2d").drawImage(c,x0,y0,cw,ch,0,0,cw,ch);
    return {image:out,w:w*cw/c.width,h:h*ch/c.height,
      offsetX:w*((x0+cw/2)/c.width-.5),offsetY:h*((y0+ch/2)/c.height-.5)};
  }
  async function ornamentSprite(el,scale){
    const c=getComputedStyle(el),w=number(c.width),h=number(c.height,w),pad=126;
    if(w<2||h<2)throw Error("ornament layout");
    let inner="";
    const cap=el.querySelector("b"),logo=el.querySelector("img");
    if(cap)inner+=element("div",css(getComputedStyle(cap),[...position,...look]),
      pseudoLayer(cap,"::before")+pseudoLayer(cap,"::after"));
    // The logo is its own texture, avoiding nested foreignObject image decode
    // races and preserving the project's original artwork at physical DPR.
    const logoSprite=logo?await createLogoSprite(logo,w,h,Math.min(3,Math.max(scale,devicePixelRatio||1))):null;
    const ball=element("div","position:absolute;left:"+pad+"px;top:"+pad+"px;width:"+w+"px;height:"+h+"px;"+css(c,look),inner);
    const W=w+2*pad,H=h+2*pad;
    return {...trimStatic(await renderSVG(W,H,ball,scale),W,H),ballW:w,ballH:h,el,logoSprite};
  }
  async function bulbSprite(el,scale){
    const c=getComputedStyle(el),w=number(c.width,7),h=number(c.height,10),px=23,py=42,bottom=23;
    const W=w+2*px,H=h+py+bottom;
    const bulb=element("div","position:absolute;left:"+px+"px;top:"+py+"px;width:"+w+"px;height:"+h+"px;"+css(c,look),pseudoLayer(el,"::before"));
    return {image:await renderSVG(W,H,bulb,scale),w:W,h:H,anchorX:px+w/2,anchorY:py+h/2};
  }
  function backgroundSprite(pseudo,w,h){
    const c=getComputedStyle(hero,pseudo);
    return renderSVG(w,h,element("div","position:absolute;inset:0;width:"+w+"px;height:"+h+"px;"+css(c,["background","filter"])));
  }
  function destroyScene(s){if(s)for(const t of s.owned)gl.deleteTexture(t);}
  function showDOM(){
    root.classList.remove("nx-gpu-active","nx-gpu-top");
    root.style.removeProperty("--nx-gpu-visible-bottom");canvas.hidden=true;
  }
  function stop(){
    disabled=true;generation++;if(frame)cancelAnimationFrame(frame);frame=0;clearTimeout(resizeTimer);
    showDOM();destroyScene(scene);scene=null;
  }
  async function prepare(){
    if(disabled)return;
    if(contrast.matches||transparency.matches||forced.matches){generation++;preparing=false;showDOM();return;}
    const token=++generation;preparing=true;showDOM();
    const w=hero.clientWidth,h=hero.clientHeight,winter=root.classList.contains("winter");pendingWinter=winter;
    if(!w||!h||!sky.width||!sky.height){preparing=false;resizeTimer=setTimeout(prepare,100);return;}
    const scale=Math.min(2.5,Math.max(1.5,devicePixelRatio||1));
    let owned=[];
    try{
      const bulbs=winter?all(".festoon span").filter(e=>e.getBoundingClientRect().width>0):[];
      const unique=new Map();
      for(const b of bulbs){const color=getComputedStyle(b).color;if(!unique.has(color))unique.set(color,b);}
      const [backImg,frontImg,balls,forestImg,bulbImages]=await Promise.all([
        backgroundSprite("::before",w,h),backgroundSprite("::after",w,h),
        Promise.all(all(":scope > *",rack).map(e=>ornamentSprite(e,scale))),
        winter?getForest():Promise.resolve(null),
        Promise.all([...unique].map(async([color,el])=>[color,await bulbSprite(el,scale)]))
      ]);
      if(token!==generation||disabled)return;
      const back=upload(backImg,owned,true),front=upload(frontImg,owned),ribbons=upload(sky,owned);
      const ornaments=balls.map(({image:im,logoSprite,...o})=>{
        let logo=null;if(logoSprite){const {image:li,...info}=logoSprite;logo={...info,texture:upload(li,owned,true)};}
        return {...o,texture:upload(im,owned,true),logoSprite:logo};
      });
      const forest=forestImg?upload(forestImg,owned,true):null;
      const bulbTextures=new Map(bulbImages.map(([color,{image:im,...o}])=>[color,{...o,texture:upload(im,owned,true)}]));
      const next={owned,back,front,ribbons,ornaments,forest,bulbs,bulbTextures,w,h,winter,angle:number(getComputedStyle(rack).rotate)*Math.PI/180};
      destroyScene(scene);scene=next;preparing=false;pendingWinter=null;dirty=true;lastSceneKey="";lastSceneAt=0;validatedScene=null;canvas.dataset.theme=winter?"winter":"default";
      interactiveUntil=performance.now()+850;render(true);
      schedule();
    }catch{for(const t of owned)gl.deleteTexture(t);if(token===generation){preparing=false;stop();}}
  }

  function drawSprite(texture,x,y,w,h,a=0,opacity=1,mirror=0,forestMask=0){
    bind(sprite);shape(sprite,x,y,w,h,a);tex(sprite,"uSprite",texture,0);
    gl.uniform1f(sprite.u.uOpacity,opacity);gl.uniform1f(sprite.u.uMirror,mirror);gl.uniform1f(sprite.u.uForestMask,forestMask);draw();
  }
  function renderScene(s,hr,screen,offset,top){
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,sceneW,sceneH);gl.disable(gl.BLEND);
    bind(base);shape(base,viewW/2,viewH/2,viewW,viewH);
    tex(base,"uBack",s.back,0);tex(base,"uSky",s.ribbons,1);tex(base,"uFront",s.front,2);
    gl.uniform2f(base.u.uHero,s.w,s.h);gl.uniform1f(base.u.uOffset,offset);
    const sr=sky.getBoundingClientRect();
    gl.uniform4f(base.u.uSkyRect,sr.left-hr.left,sr.top-hr.top,sr.width,sr.height);draw();
    gl.enable(gl.BLEND);
    const rc=getComputedStyle(rack),angle=s.angle;
    const originX=number(rc.left),originY=number(rc.top)-offset,c=Math.cos(angle),sn=Math.sin(angle);
    const rotate=(x,y)=>[originX+c*x-sn*y,originY+sn*x+c*y];
    for(const o of s.ornaments){
      const cs=getComputedStyle(o.el),x=number(cs.left),y=number(cs.top),cordH=innerHeight;
      const cordY=y-o.ballH/2-cordH/2;
      const [cx,cy]=rotate(x,cordY);
      drawSprite(cordTexture,cx+.5,cy,1,cordH,angle);
      const [bx,by]=rotate(x+o.offsetX,y+o.offsetY);
      drawSprite(o.texture,bx,by,o.w,o.h,angle);
      if(o.logoSprite){const q=o.logoSprite,[lx,ly]=rotate(x+q.x,y+q.y);drawSprite(q.texture,lx,ly,q.w,q.h,angle);}
    }
    if(s.winter&&s.forest){
      const forest=document.querySelector(".forest");
      if(forest){
        const c=getComputedStyle(forest,"::before"),w=number(c.width),h=number(c.height,w*.75),op=number(c.opacity,1);
        if(w&&h){
          const y=innerHeight-h/2-screen.top;
          drawSprite(s.forest,w/2-screen.left,y,w,h,0,op,0,1);
          drawSprite(s.forest,innerWidth-w/2-screen.left,y,w,h,0,op,1,1);
        }
      }
    }
    if(s.winter&&top){
      for(const bulb of s.bulbs){
        const r=bulb.getBoundingClientRect();if(!r.width)continue;
        const cs=getComputedStyle(bulb),sprite=s.bulbTextures.get(cs.color);
        if(!sprite)continue;
        drawSprite(sprite.texture,r.left+r.width/2-screen.left+sprite.w/2-sprite.anchorX,
          r.top+r.height/2-screen.top+sprite.h/2-sprite.anchorY,sprite.w,sprite.h,0,number(cs.opacity,1));
      }
    }
    gl.disable(gl.BLEND);
  }
  function presentScene(){
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);
    gl.disable(gl.BLEND);gl.disable(gl.SCISSOR_TEST);bind(lens);
    shape(lens,viewW/2,viewH/2,viewW,viewH);tex(lens,"uScene",target,0);
    draw();
  }
  function render(force=false){
    if(disabled||preparing||!scene||document.hidden||contrast.matches||transparency.matches||forced.matches)return;
    const hr=hero.getBoundingClientRect();
    if(hr.bottom<=0||hr.top>=innerHeight){wasVisible=false;root.classList.remove("nx-gpu-top");root.style.setProperty("--nx-gpu-visible-bottom","0px");return;}
    wasVisible=true;
    const offset=Math.max(0,-hr.top);
    const top=scrollY<=30&&hr.bottom>=Math.min(innerHeight,80);
    // Keep framebuffer size fixed through scrolling; hero overflow clips its
    // bottom, and the original winter forest is shown outside the hero.
    canvas.hidden=false;canvas.style.transform="translate3d(0,"+offset+"px,0)";
    try{
      resizeBuffer(hero.clientWidth,innerHeight);
      const screen=canvas.getBoundingClientRect();
      const now=performance.now(),key=[canvas.width,canvas.height,sceneW,sceneH,screen.left.toFixed(2),screen.top.toFixed(2),offset.toFixed(2),top,innerWidth,innerHeight].join("/");
      // The glass engine gets the identical, retained decorative frame. At
      // rest neither renderer works. Repaint background only on actual layout,
      // viewport or theme change; the original UI springs animate independently.
      if(force||key!==lastSceneKey||!lastSceneAt){
        renderScene(scene,hr,screen,offset,top);
        lastSceneAt=now;lastSceneKey=key;sceneVersion++;
        if(validatedScene!==scene){
          const sample=new Uint8Array(4);gl.readPixels(Math.floor(sceneW/2),Math.floor(sceneH/2),1,1,gl.RGBA,gl.UNSIGNED_BYTE,sample);
          if(gl.getError()!==gl.NO_ERROR||sample[3]!==255||sample[0]+sample[1]+sample[2]<5)throw Error("scene frame");
          validatedScene=scene;
        }
        presentScene();
      }
      root.style.setProperty("--nx-gpu-visible-bottom",clamp(hr.bottom,0,innerHeight)+"px");
      root.classList.toggle("nx-gpu-top",top);
      root.classList.add("nx-gpu-active");dirty=false;
      document.dispatchEvent(new CustomEvent("nx-scene-frame",{detail:{canvas,screen,top,version:sceneVersion}}));
    }catch{stop();}
  }
  function loop(now){
    frame=0;
    if(disabled||preparing||!scene||document.hidden)return;
    if(contrast.matches||transparency.matches||forced.matches){showDOM();return;}
    const hr=hero.getBoundingClientRect(),visible=hr.bottom>0&&hr.top<innerHeight;
    if(!visible){if(wasVisible)render();return;}
    const interactive=now<interactiveUntil;
    if(dirty||interactive){lastFrame=now;render();}
    if(interactive||dirty)schedule();
  }
  function schedule(){if(!frame&&!disabled&&!preparing&&scene&&!document.hidden)frame=requestAnimationFrame(loop);}
  function update(){dirty=true;schedule();}
  function interaction(){interactiveUntil=performance.now()+700;update();}
  function rebuild(){clearTimeout(resizeTimer);resizeTimer=setTimeout(prepare,110);}
  function layoutChanged(){
    // Safari's URL-bar height changes frequently on scroll. If the hero's
    // CSS size is unchanged, only resize/repaint the output buffer, not the
    // static source textures.
    if(!scene||hero.clientWidth!==scene.w||hero.clientHeight!==scene.h)rebuild();
    else update();
  }
  const observer=new ResizeObserver(layoutChanged);
  observer.observe(hero);
  addEventListener("resize",layoutChanged);addEventListener("scroll",update,{passive:true});
  document.addEventListener("visibilitychange",()=>{lastFrame=0;update();});
  const header=document.querySelector(".site-header");
  header?.addEventListener("pointerdown",interaction,{passive:true});
  header?.addEventListener("pointermove",e=>{if(e.buttons||e.pointerType!=="mouse")interaction();},{passive:true});
  header?.addEventListener("pointerup",interaction,{passive:true});
  header?.addEventListener("click",interaction,{passive:true});
  new MutationObserver(()=>{const winter=root.classList.contains("winter");if(scene&&winter!==scene.winter&&pendingWinter!==winter){pendingWinter=winter;prepare();}})
    .observe(root,{attributes:true,attributeFilter:["class"]});
  for(const q of [contrast,transparency,forced])q.addEventListener?.("change",()=>{if(q.matches)showDOM();else prepare();});
  motion.addEventListener?.("change",update);
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();stop();});
  document.addEventListener("nx-lens-unavailable",stop,{once:true});
  addEventListener("pageshow",()=>{lastFrame=0;update();});
  document.fonts?.ready.then(()=>prepare())||prepare();
})();
