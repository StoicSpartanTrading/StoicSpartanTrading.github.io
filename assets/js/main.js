(function(){
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function hasWebGL(){
    try{
      const c=document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl')||c.getContext('experimental-webgl')||c.getContext('webgl2')));
    }catch(e){ return false; }
  }
  const webglOK = hasWebGL();
  const mobile = () => innerWidth < 860;
  const isTouch = matchMedia('(pointer: coarse)').matches || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
  let lockedW = innerWidth, lockedH = innerHeight;
  const pinH = () => isTouch ? lockedH : innerHeight;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
  const ss=(a,b,x)=>{ const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); };

  // split headings into words
  $$('.split').forEach(h=>{
    const walk=n=>{ [...n.childNodes].forEach(c=>{ if(c.nodeType===3){ const f=document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(w=>{ if(!w) return; if(/^\s+$/.test(w)) f.appendChild(document.createTextNode(w)); else { const s=document.createElement('span'); s.className='w'; s.textContent=w; f.appendChild(s);} }); c.replaceWith(f);} else if(c.nodeType===1 && c.tagName!=='BR') walk(c); }); };
    walk(h);
  });

  let lenis=null;
  if(!reduce && !isTouch){
    lenis=new Lenis({duration:1.15,smoothWheel:true,easing:t=>Math.min(1,1.001-Math.pow(2,-10*t))});
    window.__lenis=lenis;
    lenis.on('scroll',ScrollTrigger.update);
    gsap.ticker.add(t=>lenis.raf(t*1000));
    gsap.ticker.lagSmoothing(0);
  }

  Fx.initStars(); Fx.initFx(); Fx.initDust(); Fx.initCursor();
  Candles.init($('#candles'));
  Neurons.init($('#neurons'));

  /* ---------- psychology choreography ---------- */
  const codeLines=$$('#code p'), codeEl=$('#code');
  const mindIntro=$('#mindIntro'), neurCv=$('#neurons'), brainCv=$('#brain'), flash=$('#mindFlash'), note=$('#mindNote');
  const chapters=$$('#spiral .spiral-ch').map(ch=>({el:ch,head:ch.querySelector('.spiral-head'),lines:[...ch.querySelectorAll('li')]}));
  let mindQ=0;
  /* v16 timeline (7.3vp; v15 was 11vp) (progress 0..1 of the pinned brain section). Pin travel lengthened to ~11 viewports.
     0.00-A_END   approach + fly-in ("The greatest edge is often invisible.") then inside the firing neural pathways
     A_END-C_START 21 thoughts, one at a time, emerging from the distance inside the brain, growing to hero size,
                   then flying past the camera while the next emerges behind it (3D depth-tunnel zoom-through)
     C_START-1.00 The Spartan Code, held to the end */
  const PIN_M=5.9, PIN_D=5.9;   // v18: brisk (v16/v17 were 7.3)
  const A0=0.4775, C0=0.892;                      // v12/v14 approach end / code start (background mapping reference)
  const A_END=2.05/PIN_M, C_START=1-0.65/PIN_M; // v18: approach 2.05vp, thoughts ~3.2vp, Spartan Code 0.65vp
  const chap=q=>q<=A_END?A0*q/A_END:(q>=C_START?C0+(q-C_START)*(1-C0)/(1-C_START):A0+(q-A_END)*(C0-A0)/(C_START-A_END));
  const cl=(a,b,x)=>Math.min(1,Math.max(0,(x-a)/(b-a)));
  const lerp=(a,b,t)=>a+(b-a)*t;

  // flat list of the 21 thoughts in scroll order
  const thoughts=[];
  chapters.forEach((c,k)=>c.lines.forEach((li,i)=>thoughts.push({el:li,k,i,trig:li.classList.contains('trigger')})));
  const NTH=thoughts.length;
  // schedule: each thought starts STEP after the previous; trigger lines get a longer peak dwell + extra gap before the next chapter
  const W_NORM=3.0, W_TRIG=3.1, GAP_TRIG=0; // v18: each life spans ~3 steps -> 3 thoughts active (emerging, peak, dissipating)
  const units=(NTH-1)+thoughts.filter((t,j)=>t.trig&&j<NTH-1).length*GAP_TRIG + W_TRIG; // last trigger fully flies through by C_START
  const T0=A_END-0.008, T1=C_START+0.010;
  const STEP=(T1-T0)/units;
  { let u=0; thoughts.forEach((t,j)=>{ t.s=T0+u*STEP; t.w=(t.trig?W_TRIG:W_NORM)*STEP; u+=1+(t.trig&&j<NTH-1?GAP_TRIG:0); }); }
  // v18: split each thought into word spans (only when motion is allowed) so it can break apart as it dissipates
  if(!reduce){
    thoughts.forEach((t,idx)=>{
      const ln=t.el.querySelector('.ln')||t.el;
      const txt=ln.textContent;
      const parts=txt.split(/(\s+)/);
      ln.textContent='';
      const words=[];
      parts.forEach(part=>{
        if(!part) return;
        if(/^\s+$/.test(part)){ ln.appendChild(document.createTextNode(part)); return; }
        const sp=document.createElement('span'); sp.className='tw'; sp.textContent=part; ln.appendChild(sp); words.push(sp);
      });
      const n=words.length;
      t.words=words.map((sp,j)=>{
        const h=k=>{ const x=Math.sin((idx+1)*127.1+(j+1)*311.7+k*74.7)*43758.5453; return x-Math.floor(x); };
        const side=n>1 ? (j/(n-1))*2-1 : 0;           // left words drift left, right words drift right
        return {sp, dx:(side*0.7+(h(1)-0.5)*0.6)*26, dy:-18+h(2)*28, rot:(h(3)-0.5)*10, ls:0.04+h(4)*0.05,
                ex:(side*0.6+(h(5)-0.5)*0.8)*7, ey:(h(6)-0.5)*8};
      });
    });
  }
  window.__mindThoughts=thoughts.map(t=>({s:+t.s.toFixed(4),w:+t.w.toFixed(4),k:t.k,trig:t.trig,text:t.el.textContent.trim()}));

  // v18 lifecycle: u 0..0.30 emerging out of the pathways, 0.30..0.66 crisp peak, 0.66..1 breaking up & dissipating
  function lifePose(u,trig){
    let op,scale,blur,em=0,dis=0;
    if(u<0.30){
      const e=u/0.30;
      op=0.86*ss(0,0.45,e)+0.14*ss(0.45,1,e); scale=lerp(0.84,0.96,ss(0,1,e)); blur=3.6*(1-ss(0,0.85,e));
      em=1-ss(0,1,e);
    } else if(u<0.66){
      const e=(u-0.30)/0.36;
      op=1; blur=0; scale=lerp(0.96,1.04,e)*(trig?1.03:1);
    } else {
      const e=(u-0.66)/0.34;
      dis=Math.pow(e,1.15);
      op=1-ss(0.30,1,e); blur=6.5*Math.pow(e,1.3); scale=lerp(1.04,1.10,e)*(trig?1.03:1);
    }
    return {op,scale,blur,em,dis};
  }
  const heads=chapters.map(c=>c.head);
  function mindScene(q){
    mindQ=q;
    const bq=chap(q);
    if(window.Brain && Brain.ready) Brain.setProgress(Math.min(1,bq/0.682));
    const intro=ss(0.0,0.034,bq)*(1-ss(0.284,0.375,bq));
    mindIntro.style.opacity=intro; mindIntro.style.transform=`translateY(${-bq/1.1369*80}px)`;
    const bb=Math.min(1,bq/0.682);
    brainCv.style.opacity=1-ss(0.63,0.68,bb);
    neurCv.style.opacity=ss(0.585,0.67,bb)*(1-ss(C_START,C_START+0.045*(1-C_START)/0.095,q)*0.55);
    flash.style.opacity=Math.max(0,1-Math.abs(bb-0.625)/0.035)*0.9;
    const nq=bq; Neurons.setProgress(nq<0.86 ? 0.12+0.5*ss(0.40,0.86,nq) : 0.75+0.25*ss(0.86,1,nq));

    // thoughts: 3 organic pockets (upper / centre / lower), 3-thought staggered lifecycle
    const mob=innerWidth<860, vh=pinH();
    thoughts.forEach((t,idx)=>{
      const u=(q-t.s)/t.w, li=t.el;
      if(u<=0||u>=1){ if(li._off!==1){ li.style.opacity=0; li.style.visibility='hidden'; li._off=1; } return; }
      li._off=0; li.style.visibility='visible';
      const p=lifePose(u,t.trig);
      const pk=idx%3;                                   // 0 upper, 1 centre, 2 lower
      const py=(pk===0?-(mob?0.245:0.24):pk===2?(mob?0.245:0.25):0)*vh;
      const px=mob?0:(pk===0?-0.08:pk===2?0.08:0)*innerWidth;
      const float=Math.sin(u*Math.PI*2+idx*1.7)*(mob?6:8);
      li.style.opacity=p.op.toFixed(3);
      li.style.transform=`translate(-50%,-50%) translate(${px.toFixed(1)}px,${(py+float).toFixed(1)}px) scale(${p.scale.toFixed(4)})`;
      li.style.filter=p.blur>0.05?`blur(${p.blur.toFixed(2)}px)`:'none';
      li.style.zIndex=String(u<0.30?1:u<0.66?3:2);
      li.classList.toggle('emerging',u<0.30); li.classList.toggle('dissolving',u>=0.66);
      li.style.setProperty('--dg',(p.dis*0.9).toFixed(3));
      if(t.words) t.words.forEach(w=>{
        const dx=w.ex*p.em + w.dx*p.dis, dy=w.ey*p.em + w.dy*p.dis, r=w.rot*p.dis;
        w.sp.style.transform=(dx||dy||r)?`translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) rotate(${r.toFixed(2)}deg)`:'';
        w.sp.style.letterSpacing=p.dis>0.001?`${(w.ls*p.dis).toFixed(3)}em`:'';
      });
    });
    // chapter markers: crossfade; chapter k marker appears as its first thought emerges, fades as its trigger flies through
    chapters.forEach((c,k)=>{
      const first=thoughts.find(t=>t.k===k), trig=thoughts.find(t=>t.k===k&&t.trig);
      const inA=ss(first.s, first.s+STEP*0.6, q);
      const outB=k===chapters.length-1 ? ss(trig.s+trig.w*0.80, trig.s+trig.w*1.0, q) : ss(trig.s+trig.w*0.80, trig.s+trig.w*0.97, q);
      const prevTrig=k>0 ? thoughts.find(t=>t.k===k-1&&t.trig) : null;
      const inK=prevTrig ? ss(prevTrig.s+prevTrig.w*0.80, prevTrig.s+prevTrig.w*0.97, q) : inA;
      const v=inK*(1-outB); // chapter marker holds through its trigger, then hands over
      c.head.style.opacity=v.toFixed(3);
      c.head.style.transform=`translateX(-50%) translateY(${((1-inA)*10-outB*10).toFixed(1)}px)`;
      c.el.style.opacity=1; c.el.style.visibility='visible'; c.el.style.transform='none';
    });
    const ck=(1-C_START)/0.108;
    codeLines.forEach((el,i)=>{ const a=ss(C_START-0.004+i*0.0095*ck,C_START+0.012+i*0.0095*ck,q); el.style.opacity=a; el.style.transform=`translateY(${(1-a)*16}px)`; el.style.filter=`blur(${(1-a)*6}px)`; });
    note.style.opacity=ss(0.962,0.990,q);
    codeEl.style.setProperty('--cb',ss(C_START-0.005,C_START+0.03,q));
  }

  function initBrain(){ if(window.Brain && !Brain.ready && !Brain.failed){ Brain.init(brainCv); if(Brain.ready) Brain.setProgress(Math.min(1,chap(mindQ)/0.682)); } }
  const brainFallback=$('#brainFallback');
  function showMindFallback(){
    document.documentElement.classList.add('mind-fallback');
    if(brainFallback){ brainFallback.hidden=false; }
    if(brainCv) brainCv.style.opacity=0;
    if(neurCv) neurCv.style.opacity=0;
    if(window.__mindST){ window.__mindST.kill(); window.__mindST=null; }
    codeLines.forEach(el=>{el.style.opacity=1;el.style.transform='none';el.style.filter='none';});
    if(codeEl) codeEl.style.setProperty('--cb',1);
    if(mindIntro) mindIntro.style.opacity=1;
    if(note) note.style.opacity=1;
    chapters.forEach(c=>{ c.el.style.opacity=1; c.el.style.visibility='visible'; c.el.style.transform='none'; if(c.head){ c.head.style.opacity=1; c.head.style.transform='none'; } c.lines.forEach(li=>{li.style.opacity=1;li.style.visibility='visible';li.style.transform='none';li.style.filter='none';}); });
    ScrollTrigger.refresh();
  }
  function mindNeedsFallback(){ return !webglOK || (window.Brain && (Brain.failed || Brain.supported===false)); }

  if(reduce || !webglOK){
    if(reduce){
      Candles.setStatic(true); Neurons.setStatic(true);
      $$('.flow li').forEach(l=>l.classList.add('on'));
    }
    const go=()=>{
      initBrain();
      if(mindNeedsFallback() || !window.Brain || !Brain.ready){ showMindFallback(); }
      else { Brain.renderStatic(0.3); brainCv.style.opacity=0.6; }
    };
    if(window.Brain) go(); else addEventListener('brain-ready',go,{once:true});
    codeLines.forEach(el=>{el.style.opacity=1;el.style.transform='none';el.style.filter='none';}); codeEl.style.setProperty('--cb',1); mindIntro.style.opacity=1; neurCv.style.opacity=0; note.style.opacity=1;
    chapters.forEach(c=>{ c.el.style.opacity=1; c.el.style.visibility='visible'; c.lines.forEach(li=>{li.style.opacity=1;li.style.transform='none';li.style.filter='none';}); });
    if(!webglOK) showMindFallback();
    if(!reduce){
      ScrollTrigger.create({trigger:'#edge',start:'top top',end:()=>'+='+(mobile()?1700:2600),pin:true,scrub:true,anticipatePin:isTouch?0:1,onUpdate:s=>Candles.setProgress(s.progress)});
      ScrollTrigger.create({trigger:'#edge-wrap',start:'top bottom',end:'bottom top',onToggle:s=>s.isActive?Candles.start():Candles.stop()});
      ScrollTrigger.create({trigger:'#hero',start:'top top',end:'bottom top',onToggle:s=>Fx.setHeroVisible(s.isActive)});
    }
  } else {
    ScrollTrigger.create({trigger:'#edge',start:'top top',end:()=>'+='+(mobile()?1700:2600),pin:true,scrub:true,anticipatePin:isTouch?0:1,onUpdate:s=>Candles.setProgress(s.progress)});
    ScrollTrigger.create({trigger:'#edge-wrap',start:'top bottom',end:'bottom top',onToggle:s=>s.isActive?Candles.start():Candles.stop()});
    window.__mindST=ScrollTrigger.create({trigger:'#mind',start:'top top',end:()=>'+='+Math.round(pinH()*(mobile()?PIN_M:PIN_D)),pin:true,scrub:true,anticipatePin:isTouch?0:1,onUpdate:s=>mindScene(s.progress)});
    ScrollTrigger.create({trigger:'#mind-wrap',start:'top bottom+=600',end:'bottom top',onToggle:s=>{
      if(s.isActive){ const go=()=>{ initBrain(); if(mindNeedsFallback() || !Brain.ready){ showMindFallback(); return; } Brain.start(); }; if(window.Brain) go(); else addEventListener('brain-ready',go,{once:true}); Neurons.start(); }
      else { window.Brain && Brain.stop(); Neurons.stop(); } }});
    ScrollTrigger.create({trigger:'#hero',start:'top top',end:'bottom top',onToggle:s=>Fx.setHeroVisible(s.isActive)});
  }
  if(!reduce && webglOK) mindScene(0);

  /* ---------- reveals ---------- */
  if(!reduce){
    $$('.fc').forEach((el,i)=>{
      const d=+el.dataset.depth||1;
      gsap.to(el,{y:'+='+(7+i*1.5),x:'+='+(i%2?5:-5),rotation:(i%2?1:-1),duration:3.2+i*0.4,ease:'sine.inOut',yoyo:true,repeat:-1});
      gsap.fromTo(el,{yPercent:30*d},{yPercent:-38*d,ease:'none',scrollTrigger:{trigger:'#meet',start:'top bottom',end:'bottom top',scrub:true}});
    });
    gsap.fromTo('.portrait img',{scale:1.12},{scale:1,duration:1.6,ease:'expo.out',scrollTrigger:{trigger:'#meet',start:'top 75%'}});
    $$('.sec:not(.hero) .reveal').forEach(el=>gsap.from(el,{y:24,opacity:0,duration:0.9,ease:'power3.out',scrollTrigger:{trigger:el,start:'top 90%'}}));
    $$('.split').forEach(h=>gsap.from(h.querySelectorAll('.w'),{yPercent:55,opacity:0,filter:'blur(6px)',duration:1.0,ease:'expo.out',stagger:0.028,scrollTrigger:{trigger:h,start:'top 88%'}}));
    $$('.tri, .stages, .res, .principles-grid, .tiers-grid, .doors-grid, .evidence-grid').forEach(g=>gsap.from(g.querySelectorAll('.reveal-card'),{y:44,opacity:0,duration:0.9,ease:'expo.out',stagger:0.09,scrollTrigger:{trigger:g,start:'top 86%'}}));
    gsap.to('#triStage',{yPercent:-10,scale:0.95,ease:'none',scrollTrigger:{trigger:'#hero',start:'top top',end:'bottom top',scrub:true}});
  }

  /* ---------- ribbon + dust ticker ---------- */
  function rebuild(){ Ribbon.resize(); Ribbon.build(); Ribbon.draw(scrollY); }
  if(reduce) Ribbon.setStatic(true);
  let lt=performance.now();
  gsap.ticker.add(()=>{ const t=performance.now(), dt=Math.min(0.05,(t-lt)/1000); lt=t; Ribbon.draw(scrollY); if(!reduce) Fx.drawDust(t,dt); });
  ScrollTrigger.addEventListener('refresh',rebuild);
  let rt; addEventListener('resize',()=>{
    clearTimeout(rt);
    rt=setTimeout(()=>{
      if(isTouch && Math.abs(innerWidth-lockedW)<2) return;
      lockedW=innerWidth; lockedH=innerHeight;
      Candles.resize(); Neurons.resize(); Fx.resize(); Fx.initDust(); window.Brain&&Brain.resize();
      ScrollTrigger.refresh();
    },180);
  });

  /* ---------- immediate opening (headline & Apply visible at t=0) ---------- */
  let opening=null, started=false;
  function begin(){
    if(started) return; started=true;
    ScrollTrigger.refresh();
    if(reduce){ Fx.staticStars(); gsap.set('.rays',{opacity:1}); return; }
    Fx.start();
    opening=Fx.buildOpening(); window.__open=opening;
    const playOnce=()=>{ if(!window.__holdOpening && opening && !opening._started){ opening._started=true; opening.play(); } };
    const triEl=$('#triStage');
    const inView=()=>{ if(!triEl) return true; const r=triEl.getBoundingClientRect(); return r.top<innerHeight*0.95 && r.bottom>40; };
    if(inView()) playOnce();
    else if('IntersectionObserver' in window){
      const io=new IntersectionObserver(es=>{ if(es.some(e=>e.isIntersecting)){ io.disconnect(); playOnce(); } },{threshold:0.25});
      io.observe(triEl);
    } else playOnce();
    const fast=()=>{ if(opening && opening.progress()<1) opening.timeScale(3.0); };
    addEventListener('wheel',fast,{once:true,passive:true}); addEventListener('touchmove',fast,{once:true,passive:true}); addEventListener('keydown',fast,{once:true});
  }
  begin();
  const safeRefresh=()=>{ if(window.scrollY<120) ScrollTrigger.refresh(); };
  addEventListener('load',safeRefresh);
  if(document.fonts) document.fonts.ready.then(safeRefresh);
})();
