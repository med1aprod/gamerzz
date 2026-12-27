/* Nexus DOM adapter for the unmodified Bilal Gürşen Liquid Glass WebGL2 engine.
 * Engine MIT, upstream commit 2107a389cc0afecacc98e94c3ebb935123eea4d9.
 * The source is the site's own decorative canvas, not a capture of user/page text.
 */
import {getGlassEngine} from '/vendor/liquid-glass/engine.js';
const root=document.documentElement;
const contra=matchMedia('(prefers-contrast: more)'),trans=matchMedia('(prefers-reduced-transparency: reduce)'),forced=matchMedia('(forced-colors: active)');
if (!contra.matches&&!trans.matches&&!forced.matches) {
  const engine=getGlassEngine();
  if(engine) {
    const views=new Map();let scene=null,top=false,stamp=0,broken=false;
    const selector='.site-header,.hero .lens,.ny-clock,.site-header .nav-links.open,.site-header .nx-droplet,.site-header .winter-switch,.site-header .nav-discord';
    const active=(el)=>{
      if(!root.classList.contains('nx-gpu-active')||!scene||el.hidden||!el.isConnected||(!top&&el.closest('.site-header')))return false;
      const {x,y,width,height}=el.getBoundingClientRect();return width>7&&height>7&&x+width>0&&x<innerWidth&&y+height>0&&y<innerHeight;
    };
    function paint(ctx,box,reach=0){
      const r=scene.getBoundingClientRect();
      ctx.fillStyle='#070d1d';ctx.fillRect(-reach,-reach,box.width+reach*2,box.height+reach*2);
      const x=Math.max(r.left,box.left-reach),y=Math.max(r.top,box.top-reach),right=Math.min(r.right,box.left+box.width+reach),bottom=Math.min(r.bottom,box.top+box.height+reach);
      if(right>x&&bottom>y){const sx=scene.width/r.width,sy=scene.height/r.height;ctx.drawImage(scene,(x-r.left)*sx,(y-r.top)*sy,(right-x)*sx,(bottom-y)*sy,x-box.left,y-box.top,right-x,bottom-y);}
    }
    function add(el){
      const canvas=document.createElement('canvas');canvas.className='nx-bilal-canvas';canvas.setAttribute('aria-hidden','true');canvas.hidden=true;el.prepend(canvas);
      const ctx=canvas.getContext('2d',{alpha:true});if(!ctx){canvas.remove();return;}
      let prev='',paintAt=-1;
      const item={canvas,ctx,dirty:true,visible:true,parts:['bend','lit'],step:()=>false,
        lens:()=>{
          if(!active(el))return null;
          const box=el.getBoundingClientRect(),w=box.width,h=box.height,pad=14,padBottom=20,style=getComputedStyle(el);
          const radius=Math.min(w/2,h/2,parseFloat(style.borderTopLeftRadius)||Math.min(w,h)/2);
          const local={left:box.left-pad,top:box.top-pad,width:w+pad*2,height:h+pad+padBottom};
          const sx=w/Math.max(1,el.offsetWidth),sy=h/Math.max(1,el.offsetHeight);
          if(Math.abs(sx-1)>.003||Math.abs(sy-1)>.003){canvas.style.transformOrigin='0 0';canvas.style.transform=`scale(${1/sx},${1/sy})`;}else canvas.style.transform='none';
          const key=[box.left,box.top,w,h,stamp].map(x=>Math.round(x*20)).join('/');
          const isPill=el.classList.contains('nx-droplet'),held=isPill&&el.parentElement.classList.contains('nx-held');
          // Upstream Glisse-mode clear lens (original shader); small controls and large panels use appropriately scaled bevels.
          const depth=Math.min(isPill?19:24,Math.min(w,h)*(isPill?.38:.30)),unit=h/120;
          return {left:-pad/sx-el.clientLeft,top:-pad/sy-el.clientTop,width:local.width,height:local.height,
            unit,cx:pad+w/2,cy:pad+h/2,hx:w/2,hy:h/2,radius,bodyX:0,bevel:Math.min(50.4,radius/unit*1.2),
            shadow:isPill?.04:.018,shadowSoftness:23,shadowOffset:10,strength:isPill?.65:.12,
            color:[1,1,1],surface:[.05,.10,.20],edgeClear:.2,
            border:[.96,.98,1],borderAlpha:.055,borderWidth:.5,cursorLight:true,pointerLight:true,
            tune:{rim:.75,rimWidth:.8,saturation:1,mirror:0},
            refraction:{front:false,paint:(back)=>{if(prev===key&&paintAt===stamp)return false;paint(back,local);prev=key;paintAt=stamp;return true;},
              refract:44,magnify:0,dispersion:.12,blurCenter:0,blurEdge:.35,frost:isPill?.03:.008,blur:0,
              bezel:{depth,bend:depth*(held?1.32:1.02),zoom:held?1.035:1,split:.055,shine:held?1:.86}},
            screenX:box.left+w/2,screenY:box.top+h/2,scale:1};
        },
        drawn:()=>{if(!active(el))return;canvas.hidden=false;el.classList.add('nx-bilal-ready');},
        lost:()=>{el.classList.remove('nx-bilal-ready');canvas.hidden=true;if(!broken){broken=true;document.dispatchEvent(new Event('nx-lens-unavailable'));}}
      };
      views.set(el,item);engine.add(item);
    }
    function hideHeader(){
      top=false;root.classList.remove('nx-gpu-top');
      for(const [el,item] of views){if(el.closest('.site-header')){el.classList.remove('nx-bilal-ready');item.canvas.hidden=true;item.visible=false;item.dirty=true;}}
    }
    addEventListener('scroll',()=>{if(scrollY>30&&top)hideHeader();},{passive:true});
    function sync(event){
      if(broken)return;
      scene=event.detail.canvas;top=event.detail.top&&scrollY<=30;if(!top)hideHeader();
      // No DOM content is captured. This canvas holds the exact original decorative scene only.
      stamp=event.detail.version??stamp+1;
      requestAnimationFrame(()=>{
        if(!root.classList.contains('nx-gpu-active'))return;
        for(const el of document.querySelectorAll(selector)) if(active(el)&&!views.has(el))add(el);
        for(const [el,item] of views){
          const shown=active(el);if(item.visible!==shown){item.visible=shown;item.dirty=true;if(!shown){el.classList.remove('nx-bilal-ready');item.canvas.hidden=true;}}
          if(shown){const r=el.getBoundingClientRect(),key=[r.left,r.top,r.width,r.height,stamp].map(v=>Math.round(v*20)).join('/');if(item.key!==key){item.key=key;item.repaint=true;item.dirty=true;}}
        }
        engine.wake();
      });
    }
    document.addEventListener('nx-scene-frame',sync);
    const reset=()=>{if(!root.classList.contains('nx-gpu-active')||contra.matches||trans.matches||forced.matches){for(const [el,item] of views){el.classList.remove('nx-bilal-ready');item.canvas.hidden=true;item.visible=false;}engine.wake();}};
    new MutationObserver(reset).observe(root,{attributes:true,attributeFilter:['class']});
    [contra,trans,forced].forEach(m=>m.addEventListener('change',reset));
    const existing=document.querySelector('.nx-gpu-scene');if(existing&&!existing.hidden)sync({detail:{canvas:existing,top:root.classList.contains('nx-gpu-top')}});
  }else document.dispatchEvent(new Event('nx-lens-unavailable'));
}
