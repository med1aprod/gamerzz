/* Nexus crystal optics. Refract the backdrop rather than the foreground lettering. */
(() => {
  "use strict";
  const all = (s, root = document) => [...root.querySelectorAll(s)];
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const nav = document.querySelector(".site-header .nav-links");
  const links = nav ? all('a[href]', nav).filter(a => !a.target && a.origin === location.origin) : [];
  const active = links.find(a => a.getAttribute("aria-current") === "page");
  let pill, updateSky = () => {};
  if (active && window.PointerEvent && window.ResizeObserver) {
    pill = document.createElement("i");
    pill.className = "nx-droplet"; pill.setAttribute("aria-hidden", "true");
    nav.prepend(pill); nav.classList.add("nx-draggable");
    let drag, frame = 0, suppress = false;
    const area = () => nav.getBoundingClientRect();
    function place(x, y, w, h, stretch = 0) {
      pill.style.width = w + "px"; pill.style.height = h + "px";
      pill.style.transform = "translate3d(" + x + "px," + y + "px,0) scale(" + (1+stretch) + "," + (1+stretch*.45) + ")";
      updateSky();
    }
    function anchor(a) {
      const n = area(), b = a.getBoundingClientRect();
      return {x:b.left-n.left-nav.clientLeft+nav.scrollLeft, y:b.top-n.top-nav.clientTop+nav.scrollTop,w:b.width,h:b.height};
    }
    function home() {if (!drag) {const b=anchor(active);place(b.x,b.y,b.w,b.h);}}
    const watch = new ResizeObserver(home); watch.observe(nav); links.forEach(a => watch.observe(a));
    document.fonts?.ready.then(home); addEventListener("pageshow",home); home();
    // Only the active pill is a drag handle; other tabs/links keep native semantics.
    active.draggable = false;
    active.addEventListener("pointerdown", e => {
      if (drag || !e.isPrimary || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const b = anchor(active), a = active.getBoundingClientRect();
      drag = {id:e.pointerId,x:e.clientX,y:e.clientY,fx:(e.clientX-a.left)/b.w,fy:(e.clientY-a.top)/b.h,b,moved:false};
      nav.classList.add("nx-held"); active.setPointerCapture(e.pointerId);
      place(b.x,b.y,b.w,b.h,motion.matches?0:.07);
    });
    function target(x,y) {
      return links.find(a => {const b=a.getBoundingClientRect();return x>=b.left && x<=b.right && y>=b.top && y<=b.bottom;});
    }
    active.addEventListener("pointermove", e => {
      if (!drag || e.pointerId !== drag.id) return;
      const d=drag,n=area(),x=e.clientX,y=e.clientY;
      d.moved ||= Math.hypot(x-d.x,y-d.y)>6;
      if (!d.moved) return;
      const t=target(x,y), b=t ? anchor(t) : d.b;
      links.forEach(a=>a.classList.toggle("nx-preview",a===t));
      cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{
        if(drag!==d)return;
        const left=Math.max(0,Math.min(nav.scrollWidth-b.w,x-n.left-nav.clientLeft+nav.scrollLeft-b.w*d.fx));
        const top=Math.max(0,Math.min(nav.scrollHeight-b.h,y-n.top-nav.clientTop+nav.scrollTop-b.h*d.fy));
        place(left,top,b.w,b.h,motion.matches?0:.075);
      });
    });
    function finish(e,cancelled=false) {
      if(!drag || e.pointerId!==drag.id)return;
      const moved=drag.moved, chosen=!cancelled && moved && target(e.clientX,e.clientY);
      drag=null; cancelAnimationFrame(frame); nav.classList.remove("nx-held");
      links.forEach(a=>a.classList.remove("nx-preview"));
      if(active.hasPointerCapture(e.pointerId)) active.releasePointerCapture(e.pointerId);
      if(moved || cancelled) {suppress=true;setTimeout(()=>suppress=false,0);}
      home(); if(chosen && chosen!==active) location.assign(chosen.href);
    }
    active.addEventListener("click",e=>{if(suppress){e.preventDefault();e.stopImmediatePropagation();}},true);
    active.addEventListener("pointerup",e=>finish(e));
    ["pointercancel","lostpointercapture"].forEach(k=>active.addEventListener(k,e=>finish(e,true)));
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&drag)finish({pointerId:drag.id},true);});
  }
  const selector = ".site-header,.lens,.nx-glass,.glass,.card,.feat,.faq-item,.nai-composer,.elite,.nx-droplet,.ny-clock";
  const ns = "http://www.w3.org/2000/svg";
  const nativeMaps = /(?:Chrome|Chromium|Edg)\//.test(navigator.userAgent) && !/iP(?:hone|ad|od)/.test(navigator.userAgent) &&
    window.SVGFEDisplacementMapElement && CSS.supports("backdrop-filter","url(#nx-probe)");
  const cache=new Map(), filters=new WeakMap(), skyRecords=new Set();
  let count=0, skyFrame=0;
  let defs;
  function node(tag,attrs,parent) {
    const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);parent.append(n);return n;
  }
  // Signed-distance gradient in CSS pixels: no displacement in the middle, even on wide panels.
  function normals(el) {
    const W=el.offsetWidth,H=el.offsetHeight;if(!W||!H)return;
    const R=Math.min(W/2,H/2,parseFloat(getComputedStyle(el).borderTopLeftRadius)||0);
    const bevel=Math.max(5,Math.min(16,H*.21,R || 9));
    const down=Math.min(1,460/W,300/H);
    const w=Math.max(1,Math.round(W*down)),h=Math.max(1,Math.round(H*down));
    const key=[W,H,R,w,h].join("/");if(cache.has(key))return cache.get(key);
    const c=document.createElement("canvas");c.width=w;c.height=h;
    const ctx=c.getContext("2d");if(!ctx)return;
    const im=ctx.createImageData(w,h), pixels=[];
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4) {
      const X=(x+.5)*W/w-W/2,Y=(y+.5)*H/h-H/2;
      const qx=Math.abs(X)-(W/2-R),qy=Math.abs(Y)-(H/2-R);
      const ex=Math.max(qx,0),ey=Math.max(qy,0),n=Math.hypot(ex,ey);
      const depth=R-n-Math.min(Math.max(qx,qy),0);
      let vx=0,vy=0;
      if(depth>=-.8 && depth<bevel) {
        const t=1-Math.max(0,depth)/bevel;
        // Convex ramp, rolling off smoothly at the outermost pixel.
        const bend=t*t*(3-2*t)*Math.min(1,(Math.max(0,depth)+.9)/2.3);
        vx=-(n?ex/n:qx>qy?1:0)*Math.sign(X)*bend;
        vy=-(n?ey/n:qy>=qx?1:0)*Math.sign(Y)*bend;
        if(!nativeMaps && bend>.015)pixels.push(i,x,y,vx,vy,bend);
      }
      im.data[i]=128+vx*125;im.data[i+1]=128+vy*125;im.data[i+3]=255;
    }
    ctx.putImageData(im,0,0);
    const value={key,w,h,W,H,bevel,pixels,url:nativeMaps?c.toDataURL():null};
    if(cache.size>=32)cache.delete(cache.keys().next().value);
    cache.set(key,value);return value;
  }
  function update(el) {
    if(!nativeMaps && !el.matches(".site-header,.dock,.ny-clock,.nx-droplet,.nai-composer,.button.lens"))return;
    const m=normals(el);if(!m || filters.get(el)?.key===m.key)return;
    let rec=filters.get(el);
    if(nativeMaps) {
      if(!defs){const svg=node("svg",{width:0,height:0,"aria-hidden":"true",class:"nx-defs"},document.body);defs=node("defs",{},svg);}
      if(!rec){
        const id="nx-optics-"+(++count),f=node("filter",{id,x:"0%",y:"0%",width:"100%",height:"100%","color-interpolation-filters":"sRGB"},defs);
        const image=node("feImage",{result:"normal",x:0,y:0,preserveAspectRatio:"none"},f);
        const paths=[0,1,2].map(i=>{
          const d=node("feDisplacementMap",{in:"SourceGraphic",in2:"normal",xChannelSelector:"R",yChannelSelector:"G"},f);
          const matrix=[0,1,2].map(j=>i===j?["1 0 0 0 0","0 1 0 0 0","0 0 1 0 0"][i]:"0 0 0 0 0").join(" ");
          node("feColorMatrix",{values:matrix+" 0 0 0 1 0",result:"c"+i},f);return d;
        });
        node("feBlend",{in:"c0",in2:"c1",mode:"screen",result:"rg"},f);
        node("feBlend",{in:"rg",in2:"c2",mode:"screen"},f);
        const plate=document.createElement("i");plate.className="nx-optic-plate";plate.setAttribute("aria-hidden","true");
        el.prepend(plate);el.classList.add("nx-mapped");
        rec={filter:f,image,paths,id,plate};filters.set(el,rec);
      }
      rec.key=m.key;rec.image.setAttribute("width",m.W);rec.image.setAttribute("height",m.H);
      rec.plate.style.setProperty("--bevel",m.bevel+"px");rec.image.setAttribute("href",m.url);
      rec.paths.forEach((d,i)=>d.setAttribute("scale",m.bevel*(1.6+i*.19)));
      el.style.setProperty("--nx-optics","url(#"+rec.id+") blur(.35px) saturate(116%)");
    } else if(el.matches(".site-header,.dock,.ny-clock,.nx-droplet,.nai-composer,.button.lens")) {
      // WebKit cannot feed a DOM backdrop into an SVG filter. Sample only our own
      // decorative sky canvas, at its live page coordinates; don't clone text or UI.
      if(!rec){
        const c=document.createElement("canvas");c.className="nx-sky-rim";c.setAttribute("aria-hidden","true");el.prepend(c);
        rec={el,c};filters.set(el,rec);skyRecords.add(rec);
      }
      rec.key=m.key;rec.m=m;rec.c.width=m.w;rec.c.height=m.h;updateSky();
    }
  }
  let skyImage, skySignature="";
  updateSky = () => { if(!skyFrame && skyRecords.size&&!document.hidden) skyFrame=requestAnimationFrame(()=>{
    skyFrame=0;const sky=document.querySelector("canvas.ribbons");if(!sky||!sky.width)return;
    const sr=sky.getBoundingClientRect();if(!sr.width||!sr.height)return;
    const sig=sky.width+"/"+sky.height;
    if(sig!==skySignature){
      const c=document.createElement("canvas");c.width=Math.min(720,sky.width);c.height=Math.max(1,Math.round(c.width*sky.height/sky.width));
      const ctx=c.getContext("2d",{willReadFrequently:true});if(!ctx)return;
      ctx.drawImage(sky,0,0,c.width,c.height);skyImage=ctx.getImageData(0,0,c.width,c.height);skySignature=sig;
    }
    const {data,width,height}=skyImage;
    for(const {el,c,m} of skyRecords) {
      if(!m)continue;
      const r=el.getBoundingClientRect();if(!r.width||r.bottom<0||r.top>innerHeight)continue;
      const ctx=c.getContext("2d");if(!ctx)continue;const out=ctx.createImageData(m.w,m.h);
      const p=m.pixels;for(let j=0;j<p.length;j+=6) {
        const [i,x,y,nx,ny,b]=[p[j],p[j+1],p[j+2],p[j+3],p[j+4],p[j+5]];
        const ax=r.left+(x+.5)*r.width/m.w,ay=r.top+(y+.5)*r.height/m.h;
        for(let k=0;k<3;k++) {
          const v=m.bevel*(.9+k*.16),sx=Math.floor((ax+nx*v-sr.left)*width/sr.width),sy=Math.floor((ay+ny*v-sr.top)*height/sr.height);
          if(sx<0||sx>=width||sy<0||sy>=height)continue;
          const q=4*(sy*width+sx);out.data[i+k]=data[q+k];out.data[i+3]=Math.max(out.data[i+3],data[q+3]*b*.92);
        }
      }ctx.putImageData(out,0,0);
    }
  });};
  if(!nativeMaps){addEventListener("scroll",updateSky,{passive:true});addEventListener("resize",updateSky);}
  let watched=new WeakSet();
  if(window.ResizeObserver){
    const ro=new ResizeObserver(entries=>entries.forEach(({target})=>update(target)));
    const io=window.IntersectionObserver&&new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
      if(isIntersecting){ro.observe(target);update(target);}else ro.unobserve(target);
    }),{rootMargin:"64px"});
    const bind=el=>{if(watched.has(el))return;watched.add(el);if(io)io.observe(el);else ro.observe(el);};
    all(selector).forEach(bind);
    const roster=document.querySelector(".nx-team-grid");
    if(roster)new MutationObserver(changes=>{
      for(const change of changes)for(const removed of change.removedNodes){
        if(removed.nodeType!==1)continue;
        for(const el of [removed,...all(selector,removed)]){
          if(el.isConnected||!watched.has(el))continue;
          ro.unobserve(el);io?.unobserve(el);filters.get(el)?.filter?.remove();
          filters.delete(el);watched.delete(el);
        }
      }
      all(selector,roster).forEach(bind);
    }).observe(roster,{childList:true});
  }
  let last, hoverFrame=0;
  document.addEventListener("pointermove",e=>{
    if(motion.matches || (e.pointerType!=="mouse" && !e.buttons))return;
    const el=e.target.closest?.(selector);if(el!==last && last){last.style.removeProperty("--shine-x");last.style.removeProperty("--shine-y");}
    last=el;cancelAnimationFrame(hoverFrame);
    if(el)hoverFrame=requestAnimationFrame(()=>{const r=el.getBoundingClientRect();el.style.setProperty("--shine-x",(e.clientX-r.left)+"px");el.style.setProperty("--shine-y",(e.clientY-r.top)+"px");});
  },{passive:true});
  const clock=document.querySelector(".ny-clock");if(!clock)return;
  const values=all("[data-unit]",clock),year=clock.querySelector("[data-ny-year]"),title=clock.querySelector("h2");
  let timer;
  function tick() {
    clearTimeout(timer);if(document.hidden)return;
    const now=Date.now(),msk=new Date(now+3*3600000),y=msk.getUTCFullYear();
    const celebrating=msk.getUTCMonth()===0 && msk.getUTCDate()<8;
    const targetYear=celebrating?y:y+1;
    const remaining=Math.max(0,Math.ceil((Date.UTC(targetYear,0,1)-3*3600000-now)/1000));
    year.textContent=targetYear;clock.classList.toggle("ny-arrived",celebrating);
    title.textContent=celebrating?"С Новым годом!":"До Нового года";
    [Math.floor(remaining/86400),Math.floor(remaining/3600)%24,Math.floor(remaining/60)%60,remaining%60].forEach((n,i)=>{
      const v=String(n).padStart(2,"0"),el=values[i];if(el.textContent===v)return;
      const initial=el.textContent==="––";el.textContent=v;
      if(!initial&&!motion.matches)el.animate?.([{transform:"translateY(-18%)",opacity:.65},{transform:"translateY(0)",opacity:1}],{duration:290,easing:"cubic-bezier(.16,1,.3,1)"});
    });
    clock.hidden=false;timer=setTimeout(tick,1005-(now%1000));
  }
  document.addEventListener("visibilitychange",tick);addEventListener("pageshow",tick);tick();
})();
