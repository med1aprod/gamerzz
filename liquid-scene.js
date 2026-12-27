/* Nexus decorative source for Liquid Glass. One static full-hero Canvas2D
 * composite: the exact same pixels are visible on the page and sampled by both
 * optical backends. Native document scrolling moves it without repainting a
 * viewport framebuffer or reading GPU pixels. All artwork is site-owned.
 */
(()=>{"use strict";
  const root=document.documentElement,hero=document.querySelector('body.index .hero'),sky=hero?.querySelector('canvas.ribbons'),rack=hero?.querySelector('.ornaments');
  if(!hero||!sky||!rack)return;
  const contrast=matchMedia('(prefers-contrast: more)'),transparency=matchMedia('(prefers-reduced-transparency: reduce)'),forced=matchMedia('(forced-colors: active)'),accessible=()=>contrast.matches||transparency.matches||forced.matches;
  const canvas=document.createElement('canvas');canvas.className='nx-gpu-scene';canvas.setAttribute('aria-hidden','true');canvas.hidden=true;canvas.dataset.backend='canvas2d-static';
  const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});if(!ctx)return;hero.prepend(canvas);
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n)),all=(s,o=document)=>Array.from(o.querySelectorAll(s)),number=(s,fallback=0)=>Number.parseFloat(s)||fallback;
  let scene=null,version=0,generation=0,pending=null,rebuildTimer=0;
  const cord=document.createElement('canvas');cord.width=2;cord.height=1;const cc=cord.getContext('2d');cc.fillStyle='#66b4ff';cc.fillRect(0,0,1,1);cc.fillStyle='#fff';cc.fillRect(1,0,1,1);
  // Rasterize our own declarative decorative CSS, never the live page.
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
  // The sprite is already padded correctly. Avoid scanning millions of alpha pixels
  // synchronously during initial page load; the transparent padding is harmless.
  function trimStatic(image,w,h){return {image,w,h,offsetX:0,offsetY:0};}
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
  function maskedRibbons(src){const c=document.createElement("canvas");c.width=src.width;c.height=src.height;const q=c.getContext("2d");q.drawImage(src,0,0);q.globalCompositeOperation="destination-in";const g=q.createLinearGradient(0,0,0,c.height);g.addColorStop(0,"#000");g.addColorStop(.82,"#000");g.addColorStop(1,"transparent");q.fillStyle=g;q.fillRect(0,0,c.width,c.height);return c;}
  const maskedForests=new WeakMap();
  function maskedForest(src){if(maskedForests.has(src))return maskedForests.get(src);const c=document.createElement("canvas");c.width=src.width;c.height=src.height;const q=c.getContext("2d");q.drawImage(src,0,0);q.globalCompositeOperation="destination-in";const g=q.createLinearGradient(0,0,c.width,0);g.addColorStop(0,"#000");g.addColorStop(.05,"#000");g.addColorStop(.45,"rgba(0,0,0,.533)");g.addColorStop(1,"transparent");q.fillStyle=g;q.fillRect(0,0,c.width,c.height);maskedForests.set(src,c);return c;}
  function sprite(q,im,x,y,w,h,angle=0,opacity=1,mirror=false){q.save();q.translate(x,y);q.rotate(angle);if(mirror)q.scale(-1,1);q.globalAlpha=opacity;q.drawImage(im,-w/2,-h/2,w,h);q.restore();}
  function validate(im){const c=document.createElement('canvas');c.width=c.height=12;const q=c.getContext('2d');q.drawImage(im,0,0,12,12);if(!q.getImageData(0,0,12,12).data.some((v,i)=>i%4===3&&v>45))throw Error('empty decoration');return im;}
  function present(s){const {w,h}=s,q=Math.max(1,Math.min(devicePixelRatio||1,3,Math.sqrt((w<760?3100000:4500000)/(w*h))));canvas.width=Math.round(w*q);canvas.height=Math.round(h*q);canvas.style.height=h+'px';ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);ctx.fillStyle='#070d1d';ctx.fillRect(0,0,w,h);ctx.drawImage(s.back,0,0,w,h);
    const hr=hero.getBoundingClientRect(),sr=sky.getBoundingClientRect();ctx.globalAlpha=.92;ctx.drawImage(s.ribbons,sr.left-hr.left,sr.top-hr.top,sr.width,sr.height);ctx.globalAlpha=1;ctx.drawImage(s.front,0,0,w,h);
    const rc=getComputedStyle(rack),angle=s.angle,originX=number(rc.left),originY=number(rc.top),c=Math.cos(angle),sn=Math.sin(angle),rotate=(x,y)=>[originX+c*x-sn*y,originY+sn*x+c*y];
    for(const o of s.ornaments){const cs=getComputedStyle(o.el),x=number(cs.left),y=number(cs.top),cordH=Math.max(innerHeight,h),[cx,cy]=rotate(x,y-o.ballH/2-cordH/2);sprite(ctx,cord,cx+.5,cy,1,cordH,angle);const [bx,by]=rotate(x+o.offsetX,y+o.offsetY);sprite(ctx,o.image,bx,by,o.w,o.h,angle);if(o.logoSprite){const v=o.logoSprite,[lx,ly]=rotate(x+v.x,y+v.y);sprite(ctx,v.image,lx,ly,v.w,v.h,angle);}}
    canvas.dataset.theme=s.winter?'winter':'default';canvas.dataset.resolution=canvas.width+'x'+canvas.height;canvas.hidden=false;root.classList.add('nx-gpu-active');root.classList.toggle('nx-gpu-top',scrollY<=30);document.dispatchEvent(new CustomEvent('nx-scene-frame',{detail:{canvas,version:++version,top:scrollY<=30}}));
  }
  // Fixed winter ornaments remain native DOM, above the static backdrop. The
  // lens paints only the portions crossing its viewport box from the same assets.
  canvas.nxPaintFixed=(q,box)=>{if(!scene?.winter)return;const s=scene;
    if(s.forest){const e=document.querySelector('.forest');if(e){const c=getComputedStyle(e,'::before'),w=number(c.width),h=number(c.height,w*.75),op=number(c.opacity,1),y=innerHeight-h;if(y<box.top+box.height&&w&&h){const im=maskedForest(s.forest);if(box.left<w)sprite(q,im,w/2-box.left,y+h/2-box.top,w,h,0,op);if(box.left+box.width>innerWidth-w)sprite(q,im,innerWidth-w/2-box.left,y+h/2-box.top,w,h,0,op,true);}}}
    for(const e of s.bulbs){const r=e.getBoundingClientRect();if(!r.width||r.right+24<box.left||r.left-24>box.left+box.width||r.bottom+30<box.top||r.top-42>box.top+box.height)continue;const cs=getComputedStyle(e),v=s.bulbTextures.get(cs.color);if(v)sprite(q,v.image,r.left+r.width/2-box.left+v.w/2-v.anchorX,r.top+r.height/2-box.top+v.h/2-v.anchorY,v.w,v.h,0,number(cs.opacity,1));}
  };
  function native(){canvas.hidden=true;root.classList.remove('nx-gpu-active','nx-gpu-top');}
  async function prepare(){if(accessible()){generation++;native();return;}const token=++generation,w=hero.clientWidth,h=hero.clientHeight,winter=root.classList.contains('winter');pending=w+'x'+h+'/'+winter;if(!w||!h||!sky.width||!sky.height){rebuildTimer=setTimeout(prepare,80);return;}
    const scale=Math.min(2.5,Math.max(1.5,devicePixelRatio||1));try{const bulbs=winter?all('.festoon span').filter(e=>e.getBoundingClientRect().width>0):[],unique=new Map();for(const e of bulbs){const c=getComputedStyle(e).color;if(!unique.has(c))unique.set(c,e);}
      const [back,front,ornaments,forest,bulbImages]=await Promise.all([backgroundSprite('::before',w,h),backgroundSprite('::after',w,h),Promise.all(all(':scope > *',rack).map(e=>ornamentSprite(e,scale))),winter?getForest():Promise.resolve(null),Promise.all([...unique].map(async([color,el])=>[color,await bulbSprite(el,scale)]))]);
      if(token!==generation)return;scene={w,h,winter,back:validate(back),front,ornaments:ornaments.map(o=>({...o,image:validate(o.image)})),forest,bulbs,bulbTextures:new Map(bulbImages),ribbons:maskedRibbons(sky),angle:number(getComputedStyle(rack).rotate)*Math.PI/180};pending=null;present(scene);
    }catch{if(token===generation){pending=null;native();}}
  }
  function rebuild(){clearTimeout(rebuildTimer);rebuildTimer=setTimeout(prepare,100);}
  new ResizeObserver(()=>{const key=hero.clientWidth+'x'+hero.clientHeight+'/'+root.classList.contains('winter');if((!scene||scene.w!==hero.clientWidth||scene.h!==hero.clientHeight)&&key!==pending)rebuild();}).observe(hero);
  new MutationObserver(()=>{if((scene?.winter??false)!==root.classList.contains('winter')&&pending!==hero.clientWidth+'x'+hero.clientHeight+'/'+root.classList.contains('winter'))rebuild();}).observe(root,{attributes:true,attributeFilter:['class']});
  for(const m of [contrast,transparency,forced])m.addEventListener('change',()=>{if(accessible()){generation++;native();}else rebuild();});addEventListener('resize',rebuild,{passive:true});addEventListener('scroll',()=>root.classList.toggle('nx-gpu-top',!!scene&&!canvas.hidden&&scrollY<=30),{passive:true});
  canvas.addEventListener('contextlost',()=>{generation++;native();});canvas.addEventListener('contextrestored',rebuild);document.fonts?.ready.then(()=>prepare())||prepare();
})();
