/* Nexus adapter for the original Bilal Gürşen WebGL2 engine and DOM painter (MIT).
 * All pixels stay local. The only DOM sources are the public homepage's visible
 * sections and the project's own decorative scene. No screenshot API, form
 * fields, chat prompts, private data, dialogs, external images or network upload.
 */
import {getGlassEngine} from '/vendor/liquid-glass/engine.js';
import {drawDom} from '/vendor/liquid-glass/dom-snapshot.js';
const root=document.documentElement,hero=document.querySelector('body.index .hero'),header=document.querySelector('.site-header');
const contra=matchMedia('(prefers-contrast: more)'),trans=matchMedia('(prefers-reduced-transparency: reduce)'),forced=matchMedia('(forced-colors: active)'),motion=matchMedia('(prefers-reduced-motion: reduce)');
const accessible=()=>contra.matches||trans.matches||forced.matches;
if(hero&&header&&!accessible()) {
  // Start with the fast real edge sampler, then promote capable hardware to
  // the approved upstream GPU material after first optical paint. Software
  // implementations do not get two expensive contexts forced upon them.
  let engine=null,cpu=true,engineTried=false;
  function capableGPU(){try{const c=document.createElement('canvas'),mobile=matchMedia('(pointer:coarse)').matches||innerWidth<=760,g=c.getContext('webgl2',{failIfMajorPerformanceCaveat:!mobile});if(!g)return false;const ext=g.getExtension('WEBGL_debug_renderer_info'),renderer=ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):'';const software=/swiftshader|llvmpipe|software raster|softpipe/i.test(renderer);g.getExtension('WEBGL_lose_context')?.loseContext();return !software;}catch{return false;}}
  function promote(){if(engineTried||accessible())return;engineTried=true;if(!capableGPU())return;try{engine=getGlassEngine();}catch{}if(engine){cpuQuality=Math.min(devicePixelRatio||1,1.5);cpu=false;root.dataset.nxGlassBackend='webgl2';refreshAll=true;stamp++;schedule();}}
  const railOnly=document.body.hasAttribute('data-nx-rail');
  const views=new Map(),tiles=new Map(),TILE=460,selector=railOnly?'.hero .lens,.ny-clock':'.site-header,.hero .lens,.ny-clock,.site-header .nav-links.open,.site-header .nx-droplet,.site-header .winter-switch,.site-header .nav-discord';
  const sourceRoots=[hero.querySelector('.shell'),document.querySelector('main > .below'),document.querySelector('body.index > footer')].filter(Boolean);
  let scene=null,sceneStamp=0,tileIdle=0,tileVersion=0,sceneLayout='',stamp=0,strip=null,stripKey='',stripVersion=0,frame=0,settleTimer=0,interactiveUntil=0,scrollAt=0,lastCpu=0,slow=0,dynamicUntil=0,lastDynamic=0,cpuQuality=Math.min(devicePixelRatio||1,1.25),refreshAll=true;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const active=el=>{
    if(accessible()||!root.classList.contains('nx-gpu-active')||!scene||scene.hidden||el.hidden||!el.isConnected)return false;
    const r=el.getBoundingClientRect();return r.width>7&&r.height>7&&r.right>0&&r.left<innerWidth&&r.bottom>0&&r.top<innerHeight;
  };
  const inHeader=el=>!!el.closest('.site-header');
  function copyBase(ctx,box,reach=0){
    const hr=hero.getBoundingClientRect(),r=scene?.getBoundingClientRect();
    ctx.fillStyle='#070d1d';ctx.fillRect(-reach,-reach,box.width+reach*2,box.height+reach*2);
    if(!r||scene.hidden){return;}
    const x=Math.max(r.left,hr.left,box.left-reach),y=Math.max(r.top,hr.top,box.top-reach),right=Math.min(r.right,hr.right,box.left+box.width+reach),bottom=Math.min(r.bottom,hr.bottom,box.top+box.height+reach);
    if(right>x&&bottom>y){const sx=scene.width/r.width,sy=scene.height/r.height;ctx.drawImage(scene,(x-r.left)*sx,(y-r.top)*sy,(right-x)*sx,(bottom-y)*sy,x-box.left,y-box.top,right-x,bottom-y);}scene.nxPaintFixed?.(ctx,box);
  }
  function skip(el){
    if(el.matches('input,textarea,select,iframe,video,audio,dialog,[role=dialog],[contenteditable],.nx-gpu-scene,.ribbons,.ornaments,.nx-bilal-canvas,script,style,[data-glass-skip]'))return true;
    if(el instanceof HTMLImageElement){try{const u=new URL(el.currentSrc||el.src,location.href);return u.origin!==location.origin&&u.protocol!=='data:';}catch{return true;}}
    return false;
  }
  const dynamicNodes=[document.querySelector('.ny-digits'),document.querySelector('.slogans')].filter(Boolean);
  function cachedSkip(el){return skip(el)||dynamicNodes.includes(el);}
  function buildTile(i){if(tiles.has(i)||i<0)return;const w=innerWidth,y=i*TILE,h=Math.min(TILE,document.documentElement.scrollHeight-y);if(h<=0)return;
    const q=Math.min(devicePixelRatio||1,innerWidth<=760?1.25:1),c=document.createElement('canvas');c.width=Math.round(w*q);c.height=Math.round(h*q);const ctx=c.getContext('2d',{alpha:true,willReadFrequently:true});ctx.setTransform(c.width/w,0,0,c.height/h,0,0);
    const top=y-scrollY,region={left:0,top,right:w,bottom:top+h},seen=new Map();for(const node of sourceRoots){const r=node.getBoundingClientRect();if(r.bottom<=top||r.top>=top+h)continue;drawDom(ctx,node,{origin:{left:0,top},region,skip:cachedSkip,onStale:()=>{tiles.delete(i);tileVersion++;queueTiles();},seen});}
    // These are public, known contour lines whose original visual canvas is
    // deliberately not read back from another GPU context.
    for(const el of hero.querySelectorAll('.lens.nx-bilal-ready,.ny-clock.nx-bilal-ready')){const r=el.getBoundingClientRect();if(r.bottom<=top||r.top>=top+h)continue;const rad=Math.min(r.width/2,r.height/2,parseFloat(getComputedStyle(el).borderTopLeftRadius)||0);ctx.beginPath();ctx.roundRect(r.left+.5,r.top-top+.5,r.width-1,r.height-1,rad);ctx.strokeStyle='rgba(198,230,252,.40)';ctx.lineWidth=1;ctx.stroke();}
    tiles.set(i,{canvas:c,y,w,h});tileVersion++;stripKey='';schedule();
  }
  function queueTiles(){if(railOnly||tileIdle||!scene||document.hidden)return;const work=()=>{tileIdle=0;if(performance.now()-scrollAt<180){tileIdle=setTimeout(()=>{tileIdle=0;queueTiles();},180);return;}const i=Math.max(0,Math.floor(scrollY/TILE)),count=Math.ceil(document.documentElement.scrollHeight/TILE),order=[i,i+1,i+2,i-1,...Array.from({length:count},(_,j)=>j)];const missing=order.find(j=>j>=0&&j<count&&!tiles.has(j));if(missing!==undefined){buildTile(missing);queueTiles();}};tileIdle=window.requestIdleCallback?requestIdleCallback(work,{timeout:250}):setTimeout(work,60);}
  // One optical strip over the fixed header. Static public contents are tiled in
  // document coordinates during idle time, so scrolling requires no DOM walk.
  function refreshStrip(){if(railOnly)return;if(scrollY<=1){strip=null;stripKey='';return;}
    const r=header.getBoundingClientRect(),menu=header.querySelector('.nav-links.open'),m=menu?.getBoundingClientRect();const left=Math.max(0,Math.floor(Math.min(r.left,m?.left??r.left)-20)),top=Math.max(0,Math.floor(Math.min(r.top,m?.top??r.top)-20)),right=Math.min(innerWidth,Math.ceil(Math.max(r.right,m?.right??r.right)+20)),bottom=Math.min(innerHeight,Math.ceil(Math.max(r.bottom,m?.bottom??r.bottom)+22));const width=right-left,height=bottom-top;if(width<2||height<2)return;
    const q=Math.min(devicePixelRatio||1,cpuQuality),key=[left,top,width,height,Math.round(scrollY*2),sceneStamp,tileVersion,Math.round(q*100)].join('/');if(strip&&stripKey===key)return;
    if(!strip){const c=document.createElement('canvas');strip={canvas:c,ctx:c.getContext('2d',{alpha:false,willReadFrequently:true}),layer:document.createElement('canvas')};}
    const canvas=strip.canvas,ctx=strip.ctx,w=Math.round(width*q),h=Math.round(height*q);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}Object.assign(strip,{left,top,width,height});ctx.setTransform(w/width,0,0,h/height,0,0);copyBase(ctx,strip);
    const layer=strip.layer;if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h;}const fg=layer.getContext('2d',{willReadFrequently:true});fg.setTransform(w/width,0,0,h/height,0,0);fg.clearRect(0,0,width,height);
    const y0=scrollY+top,y1=y0+height,lo=Math.floor(y0/TILE),hi=Math.floor((y1-.01)/TILE);let complete=true;
    for(let i=lo;i<=hi;i++){const tile=tiles.get(i);if(!tile){complete=false;continue;}const a=Math.max(y0,tile.y),b=Math.min(y1,tile.y+tile.h);if(b<=a)continue;const qx=tile.canvas.width/tile.w,qy=tile.canvas.height/tile.h;fg.drawImage(tile.canvas,left*qx,(a-tile.y)*qy,width*qx,(b-a)*qy,0,a-y0,width,b-a);}
    // Only animated public digits and slogans are read live, when they actually
    // pass through the strip. Never repaint the entire document during scrolling.
    const region={left,top,right,bottom};for(const node of dynamicNodes){const a=node.getBoundingClientRect();if(a.bottom>top&&a.top<bottom&&a.right>left&&a.left<right)drawDom(fg,node,{origin:{left,top},region,skip});}
    ctx.save();ctx.globalAlpha=.48;ctx.drawImage(layer,0,0,layer.width,layer.height,0,0,width,height);ctx.restore();strip.complete=complete;stripKey=key;stripVersion++;if(!complete)queueTiles();
  }
  function paint(ctx,box,el){
    if(!inHeader(el)||scrollY<=1||!strip){copyBase(ctx,box);return;}
    ctx.fillStyle='#070d1d';ctx.fillRect(0,0,box.width,box.height);
    const s=strip,c=s.canvas,x=Math.max(s.left,box.left),y=Math.max(s.top,box.top),right=Math.min(s.left+s.width,box.left+box.width),bottom=Math.min(s.top+s.height,box.top+box.height);
    if(right>x&&bottom>y){const qx=c.width/s.width,qy=c.height/s.height;ctx.drawImage(c,(x-s.left)*qx,(y-s.top)*qy,(right-x)*qx,(bottom-y)*qy,x-box.left,y-box.top,right-x,bottom-y);}
  }
  function geometry(el){
    const r=el.getBoundingClientRect(),w=r.width,h=r.height,style=getComputedStyle(el),radius=Math.min(w/2,h/2,parseFloat(style.borderTopLeftRadius)||Math.min(w,h)/2);
    const pill=el.classList.contains('nx-droplet'),held=pill&&el.parentElement.classList.contains('nx-held'),depth=Math.min(pill?19:24,Math.min(w,h)*(pill?.38:.30));
    return {r,w,h,radius,pill,held,depth,sx:w/Math.max(1,el.offsetWidth),sy:h/Math.max(1,el.offsetHeight)};
  }
  function transformCanvas(canvas,g){if(Math.abs(g.sx-1)>.003||Math.abs(g.sy-1)>.003){canvas.style.transformOrigin='0 0';canvas.style.transform=`scale(${1/g.sx},${1/g.sy})`;}else canvas.style.transform='none';}
  function add(el){
    const canvas=document.createElement('canvas');canvas.className='nx-bilal-canvas';canvas.setAttribute('aria-hidden','true');canvas.hidden=true;el.prepend(canvas);
    const ctx=canvas.getContext('2d',{alpha:true,willReadFrequently:cpu});if(!ctx){canvas.remove();return;}
    let prev='';const item={canvas,ctx,el,dirty:true,visible:true,parts:['bend','lit'],step:()=>false,
      lens:()=>{
        if(item.mode!=='gpu'||!active(el))return null;
        const g=geometry(el),{r,w,h,radius,pill,held,depth,sx,sy}=g,pad=14,padBottom=20,local={left:r.left-pad,top:r.top-pad,width:w+pad*2,height:h+pad+padBottom};
        canvas.style.clipPath='none';transformCanvas(canvas,g);const key=item.key+':'+(inHeader(el)?stripVersion:0),unit=h/120;
        return {left:-pad/sx-el.clientLeft,top:-pad/sy-el.clientTop,width:local.width,height:local.height,unit,cx:pad+w/2,cy:pad+h/2,hx:w/2,hy:h/2,radius,bodyX:0,bevel:Math.min(50.4,radius/unit*1.2),
          shadow:pill?.04:.018,shadowSoftness:23,shadowOffset:10,strength:pill?.65:.12,color:[1,1,1],surface:[.05,.10,.20],edgeClear:.2,border:[.96,.98,1],borderAlpha:.055,borderWidth:.5,cursorLight:true,pointerLight:true,tune:{rim:.75,rimWidth:.8,saturation:1,mirror:0},
          refraction:{front:false,paint:(back)=>{if(prev===key)return false;paint(back,local,el);prev=key;return true;},refract:44,magnify:0,dispersion:.12,blurCenter:0,blurEdge:.35,frost:pill?.03:.008,blur:0,bezel:{depth,bend:depth*(held?1.32:1.02),zoom:held?1.035:1,split:.055,shine:held?1:.86}},screenX:r.left+w/2,screenY:r.top+h/2,scale:1};
      },drawn:()=>{if(item.mode==='gpu'&&active(el)){canvas.hidden=false;el.classList.add('nx-bilal-ready');el.classList.remove('nx-cpu-ready');el.dataset.nxLens='webgl2';}},
      lost:()=>{if(!cpu){cpu=true;root.dataset.nxGlassBackend='canvas2d';refreshAll=true;for(const it of views.values()){it.key='';it.mode='cpu';}schedule();}}
    };
    views.set(el,item);item.mode='cpu';
  }
  // For Chrome installations with WebGL2 disabled: genuine smooth edge-only
  // optical resampling at device resolution, not the old 8-bit SVG map. The
  // centre is transparent (original DOM pixels), and the edge takes a continuous
  // rounded-box normal and the same convex bevel curve as the upstream engine.
  const scratch=document.createElement('canvas'),sctx=scratch.getContext('2d',{willReadFrequently:true});
  function cpuDraw(item){
    const el=item.el,g=geometry(el),{r,w,h,radius,depth,pill,held,sx,sy}=g,q=Math.max(1,cpuQuality),W=Math.round(w*q),H=Math.round(h*q);
    if(!sctx||W<2||H<2||W*H>1400000)return;
    const c=item.canvas,ctx=item.ctx;c.style.left=(-el.clientLeft)+'px';c.style.top=(-el.clientTop)+'px';c.style.width=w+'px';c.style.height=h+'px';c.style.clipPath=`inset(0 round ${radius}px)`;transformCanvas(c,g);
    if(c.width!==W||c.height!==H){c.width=W;c.height=H;}if(scratch.width!==W||scratch.height!==H){scratch.width=W;scratch.height=H;}
    sctx.setTransform(W/w,0,0,H/h,0,0);paint(sctx,{left:r.left,top:r.top,width:w,height:h},el);
    let input;try{input=sctx.getImageData(0,0,W,H).data;}catch{return;}
    if(!item.output||item.output.width!==W||item.output.height!==H)item.output=ctx.createImageData(W,H);const img=item.output,out=img.data,rx=W/w,ry=H/h;
    function sample(x,y,ch){x=clamp(x,0,W-1);y=clamp(y,0,H-1);const ix=x|0,iy=y|0,nx=Math.min(ix+1,W-1),ny=Math.min(iy+1,H-1),a=x-ix,b=y-iy;const i=(iy*W+ix)*4+ch,j=(iy*W+nx)*4+ch,k=(ny*W+ix)*4+ch,l=(ny*W+nx)*4+ch;return (input[i]*(1-a)+input[j]*a)*(1-b)+(input[k]*(1-a)+input[l]*a)*b;}
    const through=(el===header||el.matches('.nav-links.open'))&&scrollY>1&&strip?.complete,cacheKey=[W,H,w,h,radius,depth,held].map(x=>typeof x==='number'?Math.round(x*20):x).join('/');
    if(item.mapKey!==cacheKey){const indices=[],positions=[],outside=[],halfW=w/2,halfH=h/2,limit=Math.ceil((depth+radius+2)*rx),vlim=Math.ceil((depth+radius+2)*ry);
      function make(x,y){const X=(x+.5)/rx-halfW,Y=(y+.5)/ry-halfH,qx=Math.abs(X)-(halfW-radius),qy=Math.abs(Y)-(halfH-radius),ex=Math.max(qx,0),ey=Math.max(qy,0),len=Math.hypot(ex,ey),d=radius-len-Math.min(Math.max(qx,qy),0),i=(y*W+x)*4;if(d<-.5/q){outside.push(i+3);return;}if(d>depth)return;
        const nx=(len>1e-5?ex/len:qx>qy?1:0)*Math.sign(X),ny=(len>1e-5?ey/len:qy>=qx?1:0)*Math.sign(Y),t=clamp(d/depth,0,1),bend=depth*(held?1.32:1.02)*(1-Math.sqrt(Math.max(0,(2-t)*t))),coverage=clamp(d*q+.5,0,1),fade=1-clamp((t-.85)/.15,0,1),shine=coverage*Math.exp(-Math.pow((d-1.6)/1.7,2))*(.035+.08*Math.max(0,-nx*.55-ny*.83));indices.push(i);positions.push(x,y,nx*bend*rx,ny*bend*ry,shine,coverage,fade);}
      for(let y=0;y<H;y++){if(y<vlim||y>=H-vlim){for(let x=0;x<W;x++)make(x,y);}else{for(let x=0;x<Math.min(limit,W);x++)make(x,y);for(let x=Math.max(limit,W-limit);x<W;x++)make(x,y);}}
      item.map={indices:Uint32Array.from(indices),positions:Float32Array.from(positions),outside:Uint32Array.from(outside)};item.mapKey=cacheKey;
    }
    if(through)out.set(input);else out.fill(0);const {indices,positions,outside}=item.map;
    for(let k=0;k<indices.length;k++){const i=indices[k],o=k*7,x=positions[o],y=positions[o+1],dx=positions[o+2],dy=positions[o+3],shine=positions[o+4],coverage=positions[o+5],fade=through?1:positions[o+6];for(let ch=0;ch<3;ch++){const sep=ch===0?1.035:ch===2?.965:1,v=sample(x-dx*sep,y-dy*sep,ch);out[i+ch]=Math.round(v*(1-shine)+255*shine);}out[i+3]=Math.round(255*coverage*fade);}
    if(through)for(const i of outside)out[i]=0;
    ctx.putImageData(img,0,0);c.hidden=false;el.classList.add('nx-bilal-ready','nx-cpu-ready');el.dataset.nxLens='canvas2d';
  }
  function hide(item){if(item.mode==='gpu'){engine?.remove(item);item.mode='frozen';}item.visible=false;item.canvas.hidden=true;item.el.classList.remove('nx-bilal-ready','nx-cpu-ready');delete item.el.dataset.nxLens;}
  function setMode(item,desired){if(item.mode===desired)return;if(item.mode==='gpu')engine?.remove(item);item.mode=desired;item.key='';item.dirty=true;if(desired==='gpu')engine.add(item);}
  function render(now){frame=0;if(!scene||scene.hidden||!root.classList.contains('nx-gpu-active')||accessible()||document.hidden){for(const i of views.values())hide(i);return;}
    const scrolling=now-scrollAt<100,start=performance.now();
    if(!scrolling||now-lastCpu>=32){if(now<dynamicUntil&&now-lastDynamic>42){stripKey='';lastDynamic=now;}refreshStrip();let added=0,more=false;for(const el of document.querySelectorAll(selector)){if(active(el)&&!views.has(el)){if(added<1){add(el);added++;}else more=true;}}if(more)schedule();
      for(const [el,item] of views){const shown=active(el);if(!shown){if(item.visible)hide(item);continue;}
        if(scrolling&&!inHeader(el)&&item.mode==='gpu'){engine.remove(item);item.mode='frozen';item.key='';continue;}
        if(scrolling&&!inHeader(el)&&item.mode==='frozen'&&!item.canvas.hidden)continue;
        const desired=cpu||(inHeader(el)&&scrollY>1)?'cpu':'gpu';setMode(item,desired);const r=el.getBoundingClientRect(),key=[r.left,inHeader(el)?r.top:r.top+scrollY,r.width,r.height,inHeader(el)?stripVersion+sceneStamp:sceneLayout,stamp,desired].map(x=>typeof x==='number'?Math.round(x*20):x).join('/');
        if(!item.visible||item.key!==key){item.visible=true;item.key=key;item.repaint=true;item.dirty=true;if(desired==='cpu'&&(!scrolling||el===header||el.matches('.nav-links.open')||item.canvas.hidden||now<interactiveUntil||now-lastCpu>=65))cpuDraw(item);}
      }
      if(!cpu)engine.wake();lastCpu=now;const elapsed=performance.now()-start;slow=elapsed>26?slow+1:Math.max(0,slow-1);if(slow>=4&&cpuQuality>1){cpuQuality=Math.max(1,cpuQuality-.25);slow=0;stripKey='';stamp++;}refreshAll=false;
      if(!engineTried){setTimeout(promote,180);}
    }
    if(now<interactiveUntil||now<dynamicUntil||scrolling)schedule();
  }
  function schedule(){if(!frame&&!document.hidden)frame=requestAnimationFrame(render);}
  function updateSource(event){scene=event.detail.canvas;sceneStamp=event.detail.version??sceneStamp+1;const next=[scene.dataset.theme,scene.dataset.resolution,scene.dataset.backend,hero.clientWidth,hero.clientHeight].join('/');if(next!==sceneLayout){sceneLayout=next;refreshAll=true;stamp++;tiles.clear();tileVersion++;stripKey="";}queueTiles();schedule();}
  document.addEventListener('nx-scene-frame',updateSource);
  function scroll(){scrollAt=performance.now();queueTiles();schedule();clearTimeout(settleTimer);settleTimer=setTimeout(()=>{refreshAll=true;stamp++;stripKey='';schedule();},120);}
  addEventListener('scroll',scroll,{passive:true});addEventListener('resize',()=>{refreshAll=true;stamp++;stripKey='';schedule();},{passive:true});
  const interact=()=>{if(railOnly)return;interactiveUntil=performance.now()+700;schedule();};for(const e of ['pointerdown','pointermove','pointerup','pointercancel','click'])header.addEventListener(e,interact,{passive:true});
  function animateBehind(target){if(railOnly||scrollY<=1||motion.matches||!target)return;const a=target.getBoundingClientRect(),b=header.getBoundingClientRect();if(a.bottom>b.top&&a.top<b.bottom&&a.right>b.left&&a.left<b.right){dynamicUntil=performance.now()+650;stripKey='';schedule();}}
  const clock=document.querySelector('.ny-clock');if(clock)new MutationObserver(()=>animateBehind(clock)).observe(clock,{subtree:true,characterData:true,childList:true});
  hero.addEventListener('animationiteration',e=>animateBehind(e.target));hero.addEventListener('animationstart',e=>animateBehind(e.target));
  const below=document.querySelector('main > .below');if(below)new MutationObserver(()=>{tiles.clear();tileVersion++;stripKey='';queueTiles();}).observe(below,{childList:true,subtree:true});
  document.addEventListener('visibilitychange',schedule);new MutationObserver(()=>{if(!root.classList.contains('nx-gpu-active')||accessible())for(const item of views.values())hide(item);else schedule();}).observe(root,{attributes:true,attributeFilter:['class']});
  [contra,trans,forced].forEach(m=>m.addEventListener('change',()=>{refreshAll=true;schedule();}));root.dataset.nxGlassBackend=cpu?'canvas2d':'webgl2';
  const existing=document.querySelector('.nx-gpu-scene');if(existing&&!existing.hidden)updateSource({detail:{canvas:existing,version:1}});
}
