/* Nexus optical surfaces. The backdrop is refracted; interface text is not. */
(() => {
  "use strict";
  const all = (s, root = document) => Array.from(root.querySelectorAll(s));
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const contrast = matchMedia("(prefers-contrast: more)");
  const nav = document.querySelector(".site-header .nav-links");
  const links = nav ? all('a[href]', nav).filter(a => !a.target && a.origin === location.origin) : [];
  const active = links.find(a => a.getAttribute("aria-current") === "page");
  // The selector belongs to the navigation rail, not the pointer. The rubber
  // spring follows segment geometry even when the pointer leaves its track.
  if (!document.body.hasAttribute("data-nx-rail") && active && window.PointerEvent && window.ResizeObserver) {
    const pill = document.createElement("span");
    pill.className = "nx-droplet";
    pill.setAttribute("aria-hidden", "true");
    nav.prepend(pill);
    nav.classList.add("nx-draggable");
    const area = () => nav.getBoundingClientRect();
    function anchor(a) {
      const n = area(), b = a.getBoundingClientRect();
      return {x: b.left - n.left - nav.clientLeft + b.width/2,
              y: b.top - n.top - nav.clientTop + b.height/2,
              w: b.width, h: b.height, a};
    }
    let drag, frame=0, lastTime=0, suppress=false, choice, baseW=1,baseH=1, limits;
    let state = {x:0,y:0,w:1,h:1}, goal={...state}, velocity={x:0,y:0,w:0,h:0};
    function paint() {
      if(limits){
        const minX=Math.max(limits.left,state.w/2),maxX=Math.min(limits.right,nav.clientWidth-state.w/2);
        const minY=Math.max(limits.top,state.h/2),maxY=Math.min(limits.bottom,nav.clientHeight-state.h/2);
        state.x=minX>maxX?(minX+maxX)/2:Math.max(minX,Math.min(maxX,state.x));
        state.y=minY>maxY?(minY+maxY)/2:Math.max(minY,Math.min(maxY,state.y));
      }
      pill.style.transform = "translate3d("+(state.x-baseW/2)+"px,"+(state.y-baseH/2)+"px,0) scale("+state.w/baseW+","+state.h/baseH+")";
    }
    function spring(time) {
      frame=0; const dt=lastTime?Math.min(2.3,Math.max(.5,(time-lastTime)/16.67)):1;
      lastTime=time;
      let moving=false;
      // Damped, critically near-settling rubber; width and height are allowed
      // to flex independently but the center can only travel within the rail.
      for (const k of ["x","y","w","h"]) {
        const diff=goal[k]-state[k];
        velocity[k]=(velocity[k]+diff*.22*dt)*Math.pow(.62,dt);
        state[k]+=velocity[k]*dt;
        if(Math.abs(diff)+Math.abs(velocity[k])>.12)moving=true;
        else {state[k]=goal[k];velocity[k]=0;}
      }
      paint();
      if(moving && !motion.matches)frame=requestAnimationFrame(spring);
      else {state={...goal};paint();lastTime=0;}
    }
    function aim(next) {
      goal={x:next.x,y:next.y,w:next.w,h:next.h};
      if(limits){
        const minX=Math.max(limits.left,goal.w/2),maxX=Math.min(limits.right,nav.clientWidth-goal.w/2);
        const minY=Math.max(limits.top,goal.h/2),maxY=Math.min(limits.bottom,nav.clientHeight-goal.h/2);
        goal.x=minX>maxX?(minX+maxX)/2:Math.max(minX,Math.min(maxX,goal.x));
        goal.y=minY>maxY?(minY+maxY)/2:Math.max(minY,Math.min(maxY,goal.y));
      }
      if(motion.matches){state={...goal};paint();return;}
      if(!frame){lastTime=0;frame=requestAnimationFrame(spring);}
    }
    function home() {
      if(drag || choice) return;
      const b=anchor(active); if(!b.w||!b.h)return;
      if(frame)cancelAnimationFrame(frame);
      const anchors=links.map(anchor).filter(a=>a.w&&a.h);
      limits={left:Math.min(...anchors.map(a=>a.x)),right:Math.max(...anchors.map(a=>a.x)),
        top:Math.min(...anchors.map(a=>a.y)),bottom:Math.max(...anchors.map(a=>a.y))};
      baseW=b.w;baseH=b.h;pill.style.width=baseW+"px";pill.style.height=baseH+"px";
      state={x:b.x,y:b.y,w:b.w,h:b.h};goal={...state};
      velocity={x:0,y:0,w:0,h:0};frame=0;paint();
    }
    const watch=new ResizeObserver(home);
    watch.observe(nav);links.forEach(a=>watch.observe(a));
    document.fonts?.ready.then(home);addEventListener("pageshow",home);home();
    active.draggable=false;
    function rail(x,y,strict=false) {
      const n=area(), px=x-n.left-nav.clientLeft,py=y-n.top-nav.clientTop;
      const tolerance=strict?0:10;
      if(x<n.left-tolerance||x>n.right+tolerance||y<n.top-tolerance||y>n.bottom+tolerance)return null;
      const slots=links.map(anchor).filter(s=>s.w&&s.h);
      if(!slots.length)return null;
      // A mobile grid is treated as discrete horizontal rows, never free XY.
      const rowY=slots.reduce((prev,s)=>Math.abs(s.y-py)<Math.abs(prev-py)?s.y:prev,slots[0].y);
      const row=slots.filter(s=>Math.abs(s.y-rowY)<4).sort((a,b)=>a.x-b.x);
      const pos=Math.max(row[0].x,Math.min(row[row.length-1].x,px));
      let l=row[0],r=l;
      for(let i=0;i<row.length;i++){if(row[i].x<=pos)l=row[i];if(row[i].x>=pos){r=row[i];break;}r=row[i];}
      const mix=l===r?0:(pos-l.x)/(r.x-l.x);
      return {x:pos,y:rowY,w:l.w+(r.w-l.w)*mix,h:l.h+(r.h-l.h)*mix,a:mix<.5?l.a:r.a};
    }
    active.addEventListener("pointerdown", e => {
      if(drag || choice || !e.isPrimary || e.button!==0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)return;
      const b=anchor(active);drag={id:e.pointerId,x:e.clientX,y:e.clientY,prev:e.clientX,b,moved:false};
      nav.classList.add("nx-held");active.setPointerCapture(e.pointerId);
      aim({...b,w:b.w*(motion.matches?1:.96),h:b.h*(motion.matches?1:1.10)});
    });
    active.addEventListener("pointermove",e=>{
      if(!drag||e.pointerId!==drag.id)return;
      const d=drag;d.moved ||= Math.hypot(e.clientX-d.x,e.clientY-d.y)>6;
      if(!d.moved)return;
      const b=rail(e.clientX,e.clientY);
      links.forEach(a=>a.classList.toggle("nx-preview",a===b?.a));
      if(!b){aim(d.b);return;}
      const speed=Math.min(.10,Math.abs(e.clientX-d.prev)*.003);
      d.prev=e.clientX;
      aim({...b,w:b.w*(motion.matches?1:1.04+speed),h:b.h*(motion.matches?1:1.02-speed*.35)});
    });
    function finish(e,cancelled=false){
      if(!drag||e.pointerId!==drag.id)return;
      const d=drag,selected=!cancelled&&d.moved&&rail(e.clientX,e.clientY,true)?.a;
      drag=null;nav.classList.remove("nx-held");links.forEach(a=>a.classList.remove("nx-preview"));
      if(active.hasPointerCapture(e.pointerId))active.releasePointerCapture(e.pointerId);
      if(d.moved||cancelled){suppress=true;setTimeout(()=>suppress=false,0);}
      if(selected&&selected!==active){
        choice=selected;aim(anchor(selected));
        setTimeout(()=>location.assign(selected.href),motion.matches?0:110);
      }else aim(d.b);
    }
    active.addEventListener("click",e=>{if(suppress){e.preventDefault();e.stopImmediatePropagation();}},true);
    active.addEventListener("pointerup",e=>finish(e));
    ["pointercancel","lostpointercapture"].forEach(k=>active.addEventListener(k,e=>finish(e,true)));
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&drag)finish({pointerId:drag.id},true);});
  }

  const ns="http://www.w3.org/2000/svg";
  // WebKit bug 245510: reference SVG backdrop filters are still unsupported
  // in released Safari versions. Use a sharp native backdrop and the same
  // directional rim there; never duplicate scenery or emulate displacement
  // with expensive per-frame canvas readback.
  const nativeMaps=!document.body.classList.contains("index")&&/(?:Chrome|Chromium|Edg)\//.test(navigator.userAgent)&&
    !/iP(?:hone|ad|od)/.test(navigator.userAgent)&&
    window.SVGFEDisplacementMapElement&&CSS.supports("backdrop-filter","url(#nx-optics-probe)");
  const optical=".site-header,.lens,.nx-glass,.glass,.ny-clock,.nai-composer,.nx-droplet,.elite";
  const reactive=optical+",.card,.feat,.faq-item,.winter-switch,.nav-discord";
  const cache=new Map(),records=new WeakMap();
  let defs, serial=0;
  function node(tag,attrs,parent) {
    const n=document.createElementNS(ns,tag);
    for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));
    parent.append(n);return n;
  }
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const ease=t=>t*t*(3-2*t);
  // Surface slope along the rounded rectangle's signed-distance field. A flat
  // center transitions smoothly into a curved bevel. Trace a normal-incidence
  // ray into a dielectric with Snell's law; the three IORs differ only slightly.
  function makeField(W,H,R,bevel,np,quality) {
    const key=[W,H,R,bevel,np,quality].join("/");
    if(cache.has(key))return cache.get(key);
    const w=Math.ceil(W*quality),h=Math.ceil(H*quality);
    const c=document.createElement("canvas");c.width=w;c.height=h;
    const ctx=c.getContext("2d");if(!ctx)return;
    const data=ctx.createImageData(w,h);

    const scale=bevel*2.5, travel=bevel*.82;
    const slope=new Float32Array(2049);
    for(let j=0;j<slope.length;j++){
      const t=j/(slope.length-1);
      const theta=ease(t)*Math.PI*.39;
      const refracted=Math.asin(Math.sin(theta)/1.519);
      slope[j]=Math.tan(theta-refracted)*travel;
    }
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
      const X=(x+.5)*W/w-W*.5,Y=(y+.5)*H/h-H*.5;
      const qx=Math.abs(X)-(W*.5-R),qy=Math.abs(Y)-(H*.5-R);
      const ex=Math.max(qx,0),ey=Math.max(qy,0),n=Math.hypot(ex,ey);
      const depth=R-n-Math.min(Math.max(qx,qy),0);
      const t=clamp(1-depth/bevel,0,1);
      const j=t*(slope.length-1),k=Math.floor(j);
      const d=(slope[k]+(slope[Math.min(k+1,slope.length-1)]-slope[k])*(j-k))/scale;
      // Inward normal everywhere, including outside the rounded corner. Unlike
      // the old thresholded mask there is no discontinuity at either bevel end.
      const nx=-(n>0?ex/n:qx>qy?1:0)*Math.sign(X);
      const ny=-(n>0?ey/n:qy>=qx?1:0)*Math.sign(Y);
      data.data[i]=Math.round(255*(.5+nx*d));
      data.data[i+1]=Math.round(255*(.5+ny*d));
      data.data[i+2]=128;data.data[i+3]=255;

    }
    ctx.putImageData(data,0,0);
    const value={key,url:c.toDataURL("image/png"),scale};
    if(cache.size>=24)cache.delete(cache.keys().next().value);
    cache.set(key,value);return value;
  }
  function build(el) {
    if(!nativeMaps||contrast.matches) return;
    const W=el.offsetWidth,H=el.offsetHeight;
    if(!W||!H||W*H>300000||el.closest(".popup"))return;
    const R=Math.min(W/2,H/2,parseFloat(getComputedStyle(el).borderTopLeftRadius)||0);
    if(R<5)return;
    // Choose quality in physical screen pixels with a strict allocation budget.
    // Full-size maps on wide headers preserve the edge normal (no stretched 460px texture).
    const bevel=Math.round(Math.min(R*.82,H*.31,24));
    if(bevel<3)return;
    const quality=Math.max(1,Math.min(2.5,Math.max(1.5,devicePixelRatio||1),Math.sqrt(1400000/(W*H))));
    const spectrum=el.matches(".nx-droplet,.button.lens")&&W*H<24000;
    const field=makeField(W,H,R,bevel,spectrum,quality);if(!field)return;
    let rec=records.get(el);if(rec?.key===field.key)return;
    if(!defs){const svg=node("svg",{width:0,height:0,"aria-hidden":"true",class:"nx-defs"},document.body);defs=node("defs",{},svg);}
    if(!rec){
      const id="nx-optics-"+(++serial);
      const f=node("filter",{id,x:0,y:0,width:"100%",height:"100%",filterUnits:"objectBoundingBox",primitiveUnits:"userSpaceOnUse","color-interpolation-filters":"sRGB"},defs);
      const image=node("feImage",{result:"normal",x:0,y:0,preserveAspectRatio:"none"},f);
      const paths=[];
      // Minor spectral separation (~1% of displacement), never a painted
      // rainbow. Large surfaces use the single green reference wavelength.
      if(spectrum){
        for(let i=0;i<3;i++){
          const d=node("feDisplacementMap",{in:"SourceGraphic",in2:"normal",xChannelSelector:"R",yChannelSelector:"G",result:"d"+i},f);paths.push(d);
          const matrix=[0,1,2].map(j=>i===j?["1 0 0 0 0","0 1 0 0 0","0 0 1 0 0"][i]:"0 0 0 0 0").join(" ");
          node("feColorMatrix",{in:"d"+i,values:matrix+" 0 0 0 1 0",result:"c"+i},f);
        }
        node("feComposite",{in:"c0",in2:"c1",operator:"arithmetic",k2:1,k3:1,result:"rg"},f);
        node("feComposite",{in:"rg",in2:"c2",operator:"arithmetic",k2:1,k3:1},f);
      }else paths.push(node("feDisplacementMap",{in:"SourceGraphic",in2:"normal",xChannelSelector:"R",yChannelSelector:"G"},f));
      rec={f,image,paths,id};records.set(el,rec);
    }
    rec.key=field.key;rec.image.setAttribute("width",W);rec.image.setAttribute("height",H);
    rec.image.setAttribute("href",field.url);
    rec.paths.forEach((d,i)=>d.setAttribute("scale",field.scale*(rec.paths.length===3?[.989,1,1.018][i]:1)));
    // One full optical layer; no CSS ring mask, no second duplicate backdrop.
    el.style.setProperty("--nx-optics","url(#"+rec.id+") saturate(104%)");
    el.classList.add("nx-mapped");
  }
  if(nativeMaps&&window.ResizeObserver&&!document.body.hasAttribute('data-nx-rail')) {
    const watched=new WeakSet();
    const ro=new ResizeObserver(entries=>entries.forEach(({target})=>build(target)));
    const io=window.IntersectionObserver&&new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
      if(isIntersecting){ro.observe(target);build(target);}else ro.unobserve(target);
    }),{rootMargin:"100px"});
    const bind=el=>{if((document.body.hasAttribute('data-nx-rail')&&el.closest('.site-header'))||watched.has(el)||el.closest(".nx-glass .nx-glass,.glass .glass"))return;watched.add(el);if(io)io.observe(el);else ro.observe(el);};
    all(optical).forEach(bind);
    const roster=document.querySelector(".nx-team-grid");
    if(roster)new MutationObserver(changes=>{
      for(const change of changes)for(const removed of change.removedNodes){
        if(removed.nodeType!==1)continue;
        for(const el of [removed,...all(optical,removed)]){
          if(el.isConnected||!watched.has(el))continue;
          ro.unobserve(el);io?.unobserve(el);records.get(el)?.f.remove();records.delete(el);watched.delete(el);
        }
      }
      all(optical,roster).forEach(bind);
    }).observe(roster,{childList:true});
    contrast.addEventListener?.("change",()=>all(optical).forEach(el=>{
      if(contrast.matches){el.style.removeProperty("--nx-optics");el.classList.remove("nx-mapped");}else{const old=records.get(el);if(old)old.key="";build(el);}
    }));
  }
  let last, hoverFrame=0;
  document.addEventListener("pointermove",e=>{
    if(motion.matches||(e.pointerType!=="mouse"&&!e.buttons)||e.target.closest?.('.nx-milk-surface,.nx-rail-frame'))return;
    const el=e.target.closest?.(reactive);
    if(el!==last&&last){last.style.removeProperty("--shine-x");last.style.removeProperty("--shine-y");}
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
      const v=String(n).padStart(2,"0"),el=values[i],previous=el.textContent;
      if(previous===v)return;
      const animate=previous!=="––"&&!motion.matches&&!celebrating&&typeof el.animate==="function";
      if(el.children.length!==v.length){
        el.replaceChildren(...Array.from(v,digit=>{
          const col=document.createElement("span");col.className="ny-column";
          const glyph=document.createElement("span");glyph.textContent=digit;col.append(glyph);return col;
        }));
        return;
      }
      Array.from(v).forEach((digit,j)=>{
        const col=el.children[j],glyph=col.firstElementChild,old=glyph.textContent;
        if(old===digit)return;
        glyph.getAnimations?.().forEach(a=>a.cancel());
        col.classList.remove("ny-changing");glyph.textContent=digit;
        if(animate){
          col.dataset.previous=old;
          col.classList.add("ny-changing");
          glyph.animate([{transform:"translateY(-48%)",opacity:.15},{transform:"translateY(0)",opacity:1}],
            {duration:290,easing:"cubic-bezier(.22,.72,.27,1)",fill:"both"});
          setTimeout(()=>col.classList.remove("ny-changing"),310);
        }
      });
    });
    if(clock.hidden)clock.classList.add("ny-ready");
    clock.hidden=false;timer=setTimeout(tick,1005-(now%1000));
  }
  document.addEventListener("visibilitychange",tick);addEventListener("pageshow",tick);tick();
})();
