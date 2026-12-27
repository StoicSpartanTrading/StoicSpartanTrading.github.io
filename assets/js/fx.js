/* Hero opening: deep-space starfield + 4-stage Trifecta fly-in & smash (Psych -> Tech -> Risk -> Full Logo behind). Plus gold dust + cursor glow. */
(function(){
  const Fx={};
  const mobile=()=>innerWidth<=960;
  const rnd=(a,b)=>a+Math.random()*(b-a);

  /* ---------- deep-space starfield (BOTH desktop and phone) ---------- */
  const sc=document.getElementById('stars'), sx=sc.getContext('2d');
  let SW=0,SH=0,sdpr=1,stars=[],warp=0.55,focus={x:0.7,y:0.5};
  function initStars(){
    const r=sc.getBoundingClientRect();
    sdpr=Math.min(devicePixelRatio||1,mobile()?1.5:1.75);
    SW=Math.max(1,r.width); SH=Math.max(1,r.height);
    sc.width=SW*sdpr; sc.height=SH*sdpr;
    const n=mobile()?260:480; stars=[];
    for(let i=0;i<n;i++) stars.push(newStar(true));
    const t=document.getElementById('triStage').getBoundingClientRect();
    const h=document.getElementById('hero').getBoundingClientRect();
    focus={x:(t.left+t.width/2-h.left)/SW, y:(t.top+t.height/2-h.top)/SH};
  }
  function newStar(any){
    return {x:rnd(-1.05,1.05),y:rnd(-1.05,1.05),z:any?rnd(0.06,1):1,pz:1,g:Math.random()<0.32,sz:rnd(0.7,1.45)};
  }
  function drawStars(dt){
    sx.setTransform(sdpr,0,0,sdpr,0,0);
    sx.clearRect(0,0,SW,SH);
    const cx=SW*focus.x, cy=SH*focus.y, f=Math.max(SW,SH)*0.55;
    // Subtle deep-space cosmic depth vignette centred on the Trifecta vanishing point
    const ng=sx.createRadialGradient(cx,cy,0,cx,cy,Math.max(SW,SH)*0.65);
    ng.addColorStop(0,'rgba(28,22,15,0.28)');
    ng.addColorStop(0.45,'rgba(12,11,15,0.14)');
    ng.addColorStop(1,'rgba(5,5,7,0)');
    sx.fillStyle=ng; sx.fillRect(0,0,SW,SH);

    sx.lineCap='round';
    for(const s of stars){
      s.pz=s.z;
      s.z-=dt*(0.05+warp*1.55);
      if(s.z<=0.025){ Object.assign(s,newStar(false)); s.pz=s.z; continue; }
      const x=cx+s.x/s.z*f, y=cy+s.y/s.z*f;
      const px=cx+s.x/s.pz*f, py=cy+s.y/s.pz*f;
      if(x<-60||x>SW+60||y<-60||y>SH+60){ Object.assign(s,newStar(false)); continue; }
      const b=Math.min(1,(1-s.z)*1.35);
      const w=Math.max(0.55,(1-s.z)*2.4*s.sz);
      sx.strokeStyle=s.g?`rgba(244,209,138,${b})`:`rgba(235,238,248,${b*0.9})`;
      sx.lineWidth=w;
      sx.beginPath(); sx.moveTo(px,py); sx.lineTo(x,y); sx.stroke();
    }
  }

  /* ---------- impact fx canvas ---------- */
  const fc=document.getElementById('fx'), fxx=fc.getContext('2d');
  let FW=0,FH=0,fdpr=1,parts=[],rings=[],flashes=[],fxDirty=false;
  function initFx(){
    const r=fc.getBoundingClientRect();
    fdpr=Math.min(devicePixelRatio||1,mobile()?1.5:2);
    FW=Math.max(1,r.width); FH=Math.max(1,r.height);
    fc.width=FW*fdpr; fc.height=FH*fdpr;
  }
  function toFx(cx,cy){ return [(0.4+cx/100)/1.8*FW,(0.4+cy/100)/1.8*FH]; }
  Fx.burst=function(cx,cy,power){
    fc.style.visibility='visible'; fxDirty=true;
    const [x,y]=toFx(cx,cy); const S=FW/1.8;
    flashes.push({x,y,r:S*(0.22+0.28*power),life:1});
    rings.push({x,y,r:S*0.04,vr:S*(0.95+power*0.95),life:1,w:2.2+power*3.2});
    if(power>0.75) rings.push({x,y,r:S*0.02,vr:S*1.65,life:1,w:1.5});
    const n=Math.round((mobile()?34:68)*power);
    for(let i=0;i<n;i++){
      const a=rnd(0,Math.PI*2), v=S*rnd(0.28,1.35)*power;
      parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-S*0.1,life:1,dec:rnd(0.65,1.5),s:rnd(0.9,2.5),deb:false});
    }
    const nd=Math.round((mobile()?8:16)*power);
    for(let i=0;i<nd;i++){
      const a=rnd(0,Math.PI*2), v=S*rnd(0.18,0.65)*power;
      parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:1,dec:rnd(0.5,0.9),s:rnd(3,7),deb:true,rot:rnd(0,6),vr:rnd(-12,12)});
    }
  };
  function drawFx(dt){
    fxx.setTransform(fdpr,0,0,fdpr,0,0); fxx.clearRect(0,0,FW,FH);
    fxx.globalCompositeOperation='lighter';
    for(const f of flashes){
      const g=fxx.createRadialGradient(f.x,f.y,0,f.x,f.y,f.r*(1.6-f.life*0.6));
      g.addColorStop(0,`rgba(255,248,225,${0.95*f.life})`);
      g.addColorStop(0.28,`rgba(255,214,140,${0.6*f.life})`);
      g.addColorStop(1,'rgba(255,200,120,0)');
      fxx.fillStyle=g; fxx.fillRect(f.x-f.r*2,f.y-f.r*2,f.r*4,f.r*4);
      f.life-=dt*2.4;
    }
    flashes=flashes.filter(f=>f.life>0);
    for(const r of rings){
      r.r+=r.vr*dt; r.vr*=Math.pow(0.12,dt);
      fxx.strokeStyle=`rgba(255,224,165,${0.78*r.life})`;
      fxx.lineWidth=r.w*r.life+0.6;
      fxx.beginPath(); fxx.ellipse(r.x,r.y,r.r,r.r*0.92,0,0,7); fxx.stroke();
      r.life-=dt*1.4;
    }
    rings=rings.filter(r=>r.life>0);
    for(const p of parts){
      p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=FW*0.32*dt; p.vx*=Math.pow(0.4,dt); p.life-=dt*p.dec;
      if(p.deb){
        p.rot+=p.vr*dt; fxx.save(); fxx.translate(p.x,p.y); fxx.rotate(p.rot);
        fxx.fillStyle=`rgba(212,168,90,${p.life})`;
        fxx.beginPath(); fxx.moveTo(-p.s,0); fxx.lineTo(0,-p.s*0.5); fxx.lineTo(p.s*0.7,p.s*0.4); fxx.closePath(); fxx.fill();
        fxx.restore();
      } else {
        fxx.strokeStyle=`rgba(255,${200+Math.round(40*p.life)},${120+Math.round(80*p.life)},${p.life})`;
        fxx.lineWidth=p.s;
        fxx.beginPath(); fxx.moveTo(p.x,p.y); fxx.lineTo(p.x-p.vx*0.035,p.y-p.vy*0.035); fxx.stroke();
      }
    }
    parts=parts.filter(p=>p.life>0);
    fxx.globalCompositeOperation='source-over';
  }

  let heroVisible=true, last=performance.now(), running=false;
  function loop(t){
    if(!running) return;
    const dt=Math.min(0.25,(t-last)/1000)*Fx.ts; last=t;
    if(heroVisible){
      drawStars(dt);
      if(parts.length||rings.length||flashes.length) drawFx(dt);
      else if(fxDirty){ fxx.clearRect(0,0,fc.width,fc.height); fxDirty=false; fc.style.visibility='hidden'; }
    }
    requestAnimationFrame(loop);
  }
  Fx.start=()=>{ if(running) return; running=true; last=performance.now(); requestAnimationFrame(loop); };
  Fx.stop=()=>{ running=false; };
  Fx.setHeroVisible=v=>{ heroVisible=v; };
  Fx.resize=()=>{ initStars(); initFx(); };
  Fx.staticStars=()=>{ warp=0; for(let i=0;i<3;i++) drawStars(0.016); };

  /* ---------- 4-stage deep-space opening sequence ---------- */
  function shake(el,amp,dur){
    const tl=gsap.timeline(); const n=Math.max(4,Math.round(dur/0.038));
    for(let i=0;i<n;i++){ const k=1-i/n; tl.to(el,{x:rnd(-amp,amp)*k,y:rnd(-amp,amp)*k,duration:0.038,ease:'none'}); }
    tl.to(el,{x:0,y:0,duration:0.06}); return tl;
  }
  Fx.ts=1;
  Fx.buildOpening=function(){
    const stage=document.getElementById('heroStage');
    const triEl=document.getElementById('triStage');
    const tri3d=document.getElementById('tri3d');
    const base=document.getElementById('triBase');
    const halo=document.querySelector('.tri-halo');
    const sweep=document.querySelector('.tri-sweep');
    const meds=[...document.querySelectorAll('.tp.med')];
    const words=[...document.querySelectorAll('.tp.word')];
    const isMob=mobile();

    // Long, unmistakable deep-space flight vectors for the 3 medallions
    const from=isMob
      ? {
          brain:  {x:0,    y:-190, rx:55, ry:-22, rz:-20},
          chart:  {x:-210, y:140,  rx:-34, ry:46, rz:26},
          shield: {x:210,  y:140,  rx:-34, ry:-46, rz:-26}
        }
      : {
          brain:  {x:0,    y:-420, rx:65, ry:-28, rz:-24},
          chart:  {x:-640, y:340,  rx:-42, ry:56, rz:30},
          shield: {x:640,  y:340,  rx:-42, ry:-56, rz:-30}
        };

    const centre={brain:[50,18.1],chart:[21.3,58.9],shield:[77.9,58.9],psy:[50,29.9],tech:[22.7,73.1],risk:[77.2,73.1],forged:[51.1,74.7]};
    const ghosts=[];
    meds.forEach(m=>{
      for(const op of [0.42,0.20]){
        const g=m.cloneNode(); g.classList.add('ghost'); g.style.opacity=0; m.after(g); ghosts.push({g,m,op});
      }
    });

    const tl=gsap.timeline({paused:true});

    // t = 0: COMPLETELY EMPTY DEEP SPACE in #triStage (NO ghosted/dimmed logo sitting there!)
    tri3d.classList.remove('landed');
    gsap.set(base,{opacity:0,scale:0.08,z:-2200,filter:'brightness(1.9) blur(7px)'});
    gsap.set(halo,{opacity:0,scale:0.4});
    gsap.set(meds,{opacity:0});
    gsap.set(words,{opacity:0});
    gsap.set('.rays',{opacity:0});

    // Deep-space starfield warp ramps up immediately
    tl.to({},{duration:0.01,onStart:()=>{warp=0.55;}},0)
      .to({w:0.55},{w:1.15,duration:0.55,ease:'power2.in',onUpdate:function(){warp=this.targets()[0].w;}},0.05);

    // Stages 1, 2, 3: Psychology (top) -> Technical Analysis (bottom-left) -> Risk Management (bottom-right)
    const T={brain:0.45, chart:1.15, shield:1.85};
    const dur=0.62;
    const zStart=isMob ? -1400 : -2400;
    const shakeTarget=isMob ? triEl : stage;

    meds.forEach(m=>{
      const k=m.dataset.k, f=from[k], t0=T[k];
      const startVars={x:f.x,y:f.y,z:zStart,scale:0.06,rotationX:f.rx,rotationY:f.ry,rotationZ:f.rz,opacity:0,filter:'blur(5px) brightness(2.0)'};
      tl.fromTo(m,startVars,{
        x:0,y:0,z:0,scale:1,rotationX:0,rotationY:0,rotationZ:0,filter:'blur(0px) brightness(1)',
        duration:dur,ease:'power3.in',
        onComplete:()=>{
          const c=centre[k];
          Fx.burst(c[0],c[1],isMob?0.95:1.15);
          shake(shakeTarget,isMob?6:13,0.34);
        }
      },t0);
      tl.to(m,{opacity:1,duration:0.14,ease:'power1.out'},t0);
      ghosts.filter(o=>o.m===m).forEach((o,j)=>{
        tl.fromTo(o.g,{...startVars,opacity:0},{
          x:0,y:0,z:0,scale:1,rotationX:0,rotationY:0,rotationZ:0,filter:'blur(9px) brightness(1.5)',
          duration:dur,ease:'power3.in'
        },Math.max(0,t0-0.045*(j+1)));
        tl.to(o.g,{opacity:o.op,duration:0.16},t0);
        tl.to(o.g,{opacity:0,duration:0.10},t0+dur);
      });
      tl.fromTo(m,{scale:1.14},{scale:1,duration:0.38,ease:'elastic.out(1,0.45)',immediateRender:false},t0+dur);
    });

    // Stage 4: Rest of the full Trifecta logo flies in from deep space BEHIND the 3 locked corners and SMASHES into place!
    const s4Start=2.60, s4Dur=0.68, s4Hit=s4Start+s4Dur; // impact at 3.28s
    tl.to(base,{opacity:1,duration:0.22,ease:'power1.out'},s4Start)
      .to(base,{
        scale:1,z:0,filter:'brightness(1) blur(0px)',
        duration:s4Dur,ease:'power3.in',
        onComplete:()=>{
          tri3d.classList.add('landed');
          Fx.burst(50,50,isMob?1.35:1.75);
          Fx.burst(50,18.1,0.45);
          Fx.burst(21.3,58.9,0.45);
          Fx.burst(77.9,58.9,0.45);
          shake(shakeTarget,isMob?8:16,0.45);
        }
      },s4Start)
      .fromTo(tri3d,{scale:1.06},{scale:1,duration:0.46,ease:'elastic.out(1,0.45)',immediateRender:false},s4Hit)
      .to(halo,{opacity:1,scale:1,duration:0.9,ease:'power2.out'},s4Hit)
      .fromTo(sweep,{opacity:1,backgroundPosition:'120% 0'},{backgroundPosition:'-40% 0',duration:1.15,ease:'power2.inOut'},s4Hit+0.08)
      .to(sweep,{opacity:0,duration:0.25},s4Hit+1.25)
      .to('.rays',{opacity:isMob?0.65:1,duration:1.1},s4Hit+0.12)
      .to({w:1.15},{w:0.06,duration:1.3,ease:'power3.out',onUpdate:function(){warp=this.targets()[0].w;}},s4Hit);

    // Wording plaques lock into the complete logo right after the Stage 4 smash
    const WT={psy:3.32,tech:3.46,risk:3.60,forged:3.75};
    words.forEach(w=>{
      const k=w.dataset.k, t0=WT[k];
      tl.fromTo(w,{opacity:0,scale:isMob?1.7:2.4,z:isMob?140:320,filter:'blur(8px) brightness(1.8)'},{
        opacity:1,scale:1,z:0,filter:'blur(0px) brightness(1)',duration:0.32,ease:'power3.in',
        onComplete:()=>{ const c=centre[k]; Fx.burst(c[0],c[1],k==='forged'?0.65:0.4); }
      },t0);
      tl.fromTo(w,{scale:1.06},{scale:1,duration:0.3,ease:'back.out(3)',immediateRender:false},t0+0.32);
    });

    return tl;
  };

  /* ---------- gold dust ---------- */
  const dc=document.getElementById('dust'), dx=dc.getContext('2d');
  let DW=0,DH=0,ddpr=1,dust=[],sprite=null;
  function initDust(){
    ddpr=Math.min(devicePixelRatio||1,1.5); DW=innerWidth; DH=innerHeight;
    dc.width=DW*ddpr; dc.height=DH*ddpr;
    const n=mobile()?26:70; dust=[];
    for(let i=0;i<n;i++) dust.push({x:Math.random()*DW,y:Math.random()*DH,z:rnd(0.3,1),s:rnd(0.6,2.2),ph:rnd(0,7),vy:rnd(4,14)});
    sprite=document.createElement('canvas'); sprite.width=sprite.height=32;
    const c=sprite.getContext('2d');
    const g=c.createRadialGradient(16,16,0,16,16,16);
    g.addColorStop(0,'rgba(255,236,190,1)'); g.addColorStop(0.3,'rgba(232,190,110,.5)'); g.addColorStop(1,'rgba(212,168,90,0)');
    c.fillStyle=g; c.fillRect(0,0,32,32);
  }
  let lastSY=scrollY;
  Fx.drawDust=function(t,dt){
    if(!sprite) return; const dsy=scrollY-lastSY; lastSY=scrollY;
    dx.setTransform(ddpr,0,0,ddpr,0,0); dx.clearRect(0,0,DW,DH); dx.globalCompositeOperation='lighter';
    for(const p of dust){
      p.y-=(p.vy*dt+dsy*0.25*p.z); p.x+=Math.sin(t*0.0004+p.ph)*0.15;
      if(p.y<-10){p.y=DH+10;p.x=Math.random()*DW;} if(p.y>DH+10){p.y=-10;p.x=Math.random()*DW;}
      const a=(0.35+0.65*Math.max(0,Math.sin(t*0.0012+p.ph)))*p.z*0.75; const s=p.s*6*p.z;
      dx.globalAlpha=a; dx.drawImage(sprite,p.x-s/2,p.y-s/2,s,s);
    }
    dx.globalAlpha=1; dx.globalCompositeOperation='source-over';
  };
  Fx.initDust=initDust;

  /* ---------- cursor glow + magnetic buttons ---------- */
  Fx.initCursor=function(){
    if(!matchMedia('(pointer:fine)').matches) return;
    const g=document.getElementById('cglow'); let mx=-999,my=-999,gx=-999,gy=-999;
    addEventListener('pointermove',e=>{ mx=e.clientX; my=e.clientY; g.classList.add('on'); },{passive:true});
    gsap.ticker.add(()=>{ gx+=(mx-gx)*0.14; gy+=(my-gy)*0.14; g.style.transform=`translate(${gx}px,${gy}px)`; });
    document.querySelectorAll('.mag').forEach(b=>{
      b.addEventListener('pointermove',e=>{ const r=b.getBoundingClientRect(); const x=e.clientX-r.left-r.width/2, y=e.clientY-r.top-r.height/2; gsap.to(b,{x:x*0.22,y:y*0.3,duration:0.4,ease:'power3.out'}); });
      b.addEventListener('pointerleave',()=>gsap.to(b,{x:0,y:0,duration:0.7,ease:'elastic.out(1,0.4)'}));
    });
  };

  Fx.initStars=initStars; Fx.initFx=initFx;
  window.Fx=Fx;
})();
