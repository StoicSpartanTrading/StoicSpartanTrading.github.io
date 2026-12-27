/* Neural pathways: branching dendrites, axons between somas, impulses that cascade.
   Additive blending; intensity rises with scroll. Electric blue early, gold as discipline takes over. */
(function(){
  const NN={};
  let cv,ctx,W=0,H=0,dpr=1,mobile=false,running=false,staticMode=false,prog=0,last=0;
  let nodes=[],edges=[],imps=[],sparks=[],layer=null,spriteB=null,spriteG=null,spriteW=null,spawnAcc=0,waveT=0;
  function rng(seed){ return function(){ seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
  function sprite(r,g,b){ const s=document.createElement('canvas'); s.width=s.height=128; const c=s.getContext('2d');
    const gr=c.createRadialGradient(64,64,0,64,64,64); gr.addColorStop(0,`rgba(255,255,255,1)`); gr.addColorStop(0.12,`rgba(${r},${g},${b},0.9)`); gr.addColorStop(0.4,`rgba(${r},${g},${b},0.22)`); gr.addColorStop(1,`rgba(${r},${g},${b},0)`);
    c.fillStyle=gr; c.fillRect(0,0,128,128); return s; }
  NN.init=function(canvas){ cv=canvas; ctx=cv.getContext('2d'); spriteB=sprite(90,170,255); spriteG=sprite(255,198,105); spriteW=sprite(220,235,255); NN.resize(); };
  NN.resize=function(){
    if(!cv) return; const r=cv.getBoundingClientRect(); mobile=innerWidth<860;
    dpr=Math.min(window.devicePixelRatio||1, mobile?1.25:1.6);
    W=r.width; H=r.height; cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr);
    build(); if(staticMode){ seedStatic(); frame(0); }
  };
  function curve(ax,ay,bx,by,bend,r,n){
    const mx=(ax+bx)/2, my=(ay+by)/2, dx=bx-ax, dy=by-ay, L=Math.hypot(dx,dy)||1;
    const c1x=ax+dx*0.33+(-dy/L)*bend*(r()-0.3), c1y=ay+dy*0.33+(dx/L)*bend*(r()-0.3);
    const c2x=ax+dx*0.66+(-dy/L)*bend*(r()-0.7), c2y=ay+dy*0.66+(dx/L)*bend*(r()-0.7);
    const pts=[];
    for(let i=0;i<=n;i++){ const t=i/n, u=1-t;
      pts.push([u*u*u*ax+3*u*u*t*c1x+3*u*t*t*c2x+t*t*t*bx, u*u*u*ay+3*u*u*t*c1y+3*u*t*t*c2y+t*t*t*by]); }
    return pts;
  }
  function build(){
    const r=rng(11);
    const count = mobile?30:58;
    nodes=[]; edges=[];
    // poisson-ish placement
    let tries=0; const minD=Math.sqrt(W*H/count)*0.62;
    while(nodes.length<count && tries<5000){ tries++;
      const x=W*(-0.04+r()*1.08), y=H*(-0.04+r()*1.08);
      if(nodes.every(n=>Math.hypot(n.x-x,n.y-y)>minD)){
        const z=0.45+r()*0.55; nodes.push({x,y,z,flash:0,out:[],dend:[],gold:0});
      }
    }
    // dendrites
    for(const n of nodes){
      const br=(mobile?4:5)+Math.floor(r()*3);
      const grow=(x,y,a,len,depth)=>{
        const ex=x+Math.cos(a)*len, ey=y+Math.sin(a)*len;
        n.dend.push(curve(x,y,ex,ey,len*0.5,r,8));
        if(depth<3){ const k=1+(r()<0.6?1:0); for(let j=0;j<k;j++) grow(ex,ey,a+(r()-0.5)*1.4,len*(0.55+r()*0.2),depth+1); }
      };
      for(let b=0;b<br;b++) grow(n.x,n.y,r()*Math.PI*2,(18+r()*30)*n.z*(mobile?0.8:1),0);
    }
    // axons: connect to nearest neighbours
    nodes.forEach((n,i)=>{
      const near=nodes.map((m,j)=>({j,d:Math.hypot(m.x-n.x,m.y-n.y)})).filter(o=>o.j!==i).sort((a,b)=>a.d-b.d).slice(0,3);
      for(const o of near){
        if(edges.some(e=>(e.a===o.j&&e.b===i))) continue;
        const m=nodes[o.j]; const pts=curve(n.x,n.y,m.x,m.y,o.d*0.45,r,28);
        let len=0; const cum=[0]; for(let k=1;k<pts.length;k++){ len+=Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]); cum.push(len); }
        const e={a:i,b:o.j,pts,cum,len,z:(n.z+m.z)/2};
        const id=edges.push(e)-1; n.out.push({e:id,fwd:true}); m.out.push({e:id,fwd:false});
      }
    });
    // static layer
    layer=document.createElement('canvas'); layer.width=cv.width; layer.height=cv.height;
    const lc=layer.getContext('2d'); lc.setTransform(dpr,0,0,dpr,0,0); lc.lineCap='round';
    lc.globalCompositeOperation='lighter';
    for(const e of edges){ lc.strokeStyle=`rgba(212,168,90,${0.13*e.z})`; lc.lineWidth=1.6*e.z; poly(lc,e.pts); }
    for(const n of nodes){ for(const d of n.dend){ lc.strokeStyle=`rgba(200,150,80,${0.11*n.z})`; lc.lineWidth=0.9*n.z; poly(lc,d); } }
    for(const n of nodes){ const s=26*n.z; lc.globalAlpha=0.35*n.z; lc.drawImage(spriteG,n.x-s,n.y-s,s*2,s*2); lc.globalAlpha=1;
      lc.fillStyle=`rgba(255,230,180,${0.55*n.z})`; lc.beginPath(); lc.arc(n.x,n.y,2.2*n.z,0,7); lc.fill(); }
  }
  function poly(c,p){ c.beginPath(); c.moveTo(p[0][0],p[0][1]); for(let i=1;i<p.length;i++) c.lineTo(p[i][0],p[i][1]); c.stroke(); }
  function at(e,s){ // position at arc length s
    const cum=e.cum; let lo=0,hi=cum.length-1; while(hi-lo>1){ const m=(lo+hi)>>1; if(cum[m]<s) lo=m; else hi=m; }
    const t=(s-cum[lo])/((cum[hi]-cum[lo])||1); const a=e.pts[lo], b=e.pts[hi]; return [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t];
  }
  function fire(ni,gen,gold){
    const n=nodes[ni]; if(!n) return; n.flash=1; n.gold=gold;
    const cap=mobile?70:160; if(imps.length>cap) return;
    for(const o of n.out){
      const pr = gen===0?1:(0.32+0.55*prog)*Math.pow(0.86,gen);
      if(Math.random()<pr) imps.push({e:o.e,fwd:o.fwd,s:0,spd:(260+Math.random()*260)*(0.7+prog*0.8),gen:gen+1,gold:gold||Math.random()<prog*0.9-0.1});
    }
    const ns=mobile?3:6; for(let k=0;k<ns;k++){ const a=Math.random()*7, v=40+Math.random()*90; sparks.push({x:n.x,y:n.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:1,gold}); }
  }
  NN.setProgress=p=>{ prog=p; };
  NN.start=()=>{ if(running||staticMode) return; running=true; requestAnimationFrame(loop); };
  NN.stop=()=>{ running=false; };
  NN.setStatic=v=>{ staticMode=v; prog=0.8; seedStatic(); frame(0); };
  function seedStatic(){ imps=[]; for(let i=0;i<edges.length;i+=2){ imps.push({e:i,fwd:true,s:edges[i].len*Math.random(),spd:0,gen:1,gold:i%3===0}); } nodes.forEach((n,i)=>{ n.flash=i%4===0?0.8:0; n.gold=i%8===0; }); }
  function loop(t){ if(!running) return; frame(t); requestAnimationFrame(loop); }
  function frame(t){
    const dt=Math.min(0.05,(t-last)/1000||0.016); last=t;
    // spontaneous firing
    if(!staticMode){
      spawnAcc+=dt*(0.9+prog*9); while(spawnAcc>1){ spawnAcc-=1; fire(Math.floor(Math.random()*nodes.length),0,Math.random()<prog-0.2); }
      if(prog>0.72){ waveT+=dt; if(waveT>1.6){ waveT=0; // coherent gold wave left to right
        const order=nodes.map((n,i)=>[n.x,i]).sort((a,b)=>a[0]-b[0]);
        order.forEach(([x,i],k)=>setTimeout(()=>{ if(running) fire(i,3,true); }, k*14)); } }
    }
    ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,W,H);
    const sc=1+prog*0.06; ctx.translate(W/2,H/2); ctx.scale(sc,sc); ctx.translate(-W/2,-H/2);
    ctx.globalAlpha=0.55+prog*0.45; ctx.drawImage(layer,0,0,W,H); ctx.globalAlpha=1;
    ctx.globalCompositeOperation='lighter'; ctx.lineCap='round';
    // flashing nodes light their dendrites
    for(const n of nodes){
      if(n.flash<=0.02) continue;
      const col=n.gold?'255,200,110':'110,180,255';
      ctx.strokeStyle=`rgba(${col},${0.55*n.flash})`; ctx.lineWidth=1.3*n.z;
      for(const d of n.dend) poly(ctx,d);
      const s=(50+40*prog)*n.z*n.flash+10; ctx.globalAlpha=Math.min(1,n.flash*1.1);
      ctx.drawImage(n.gold?spriteG:spriteB,n.x-s,n.y-s,s*2,s*2); ctx.globalAlpha=1;
      if(!staticMode) n.flash*=Math.pow(0.04,dt);
    }
    // impulses
    const nxt=[];
    for(const im of imps){
      const e=edges[im.e]; if(!staticMode) im.s+=im.spd*dt;
      if(im.s>=e.len){ fire(im.fwd?e.b:e.a, im.gen, im.gold); continue; }
      nxt.push(im);
      const col=im.gold?'255,205,120':'100,185,255';
      const trail=Math.min(im.s, 90+prog*80);
      const segs=7;
      for(let k=0;k<segs;k++){
        const s0=im.s-trail*(k+1)/segs, s1=im.s-trail*k/segs; if(s1<=0) break;
        const p0=at(e,im.fwd?Math.max(0,s0):e.len-Math.max(0,s0)), p1=at(e,im.fwd?s1:e.len-s1);
        ctx.strokeStyle=`rgba(${col},${0.75*(1-k/segs)})`; ctx.lineWidth=(2.6-k*0.3)*e.z;
        ctx.beginPath(); ctx.moveTo(p0[0],p0[1]); ctx.lineTo(p1[0],p1[1]); ctx.stroke();
      }
      const h=at(e,im.fwd?im.s:e.len-im.s); const s=(14+prog*8)*e.z;
      ctx.drawImage(im.gold?spriteG:spriteW,h[0]-s,h[1]-s,s*2,s*2);
    }
    imps=nxt;
    // sparks
    const sn=[];
    for(const p of sparks){ if(!staticMode){ p.x+=p.vx*dt; p.y+=p.vy*dt; p.vx*=0.95; p.vy*=0.95; p.life-=dt*1.6; } if(p.life<=0) continue; sn.push(p);
      const s=5*p.life+1; ctx.globalAlpha=p.life; ctx.drawImage(p.gold?spriteG:spriteB,p.x-s,p.y-s,s*2,s*2); }
    ctx.globalAlpha=1; sparks=sn.length>400?sn.slice(-400):sn;
    ctx.globalCompositeOperation='source-over';
  }
  window.Neurons=NN;
})();
