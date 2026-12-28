/* Price-action candles: trend -> pullback -> setup -> breakout -> confirmation.
   Illustrative, generated structure. Scroll sets how many candles have formed; the newest one ticks live. */
(function(){
  const C={};
  function rng(seed){ return function(){ seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
  const N=104;
  const PH=[ // [start, label]
    [0,'Trend'],[28,'Pullback'],[41,'Setup'],[61,'Breakout'],[70,'Confirmation']
  ];
  function gen(){
    const r=rng(11); const out=[]; let p=100; let level=0, lvlIdx=0;
    const g=()=>{ let s=0; for(let i=0;i<4;i++) s+=r(); return (s-2)/1.15; };
    for(let i=0;i<N;i++){
      let drift, vol;
      if(i<28){ drift=0.46+0.25*Math.sin(i*0.65); vol=0.95; if(i%7===5) drift=-0.75; }
      else if(i<41){ drift=-0.56; vol=0.85; if(i%4===2) drift=0.3; }
      else if(i<61){
        // Setup: tightening higher-low coil right under prior high
        const progress=(i-41)/20;
        const tgt=level - 3.6*(1-progress*0.55) + Math.sin(i*0.75)*(1.3-progress*0.65);
        drift=(tgt-p)*0.48; vol=0.62*(1-progress*0.3);
      }
      else if(i<69){
        // Breakout: decisive displacement above prior high
        drift=(i<65)?2.4:1.1; vol=0.75;
      }
      else if(i<74){
        // Confirmation retest: orderly retest holding above reclaimed prior high
        const tgt=level+1.4;
        drift=(tgt-p)*0.42; vol=0.55;
      }
      else {
        // Confirmation continuation: sustained expansion higher
        drift=0.65; vol=0.95; if(i%6===3) drift=-0.95; if(i%6===4) drift=-0.35;
      }
      const o=p; let c=o+drift+g()*vol*0.72;
      if(i>=41 && i<61){ c=Math.min(c, level-0.35); } // stay coiled below resistance during Setup
      if(i>=61 && i<65){ c=Math.max(c, o+1.7); }       // crisp bullish breakout bars
      if(i>=69 && i<74){ c=Math.max(c, level+0.55); }  // hold reclaimed level during Confirmation retest
      if(i>=74 && i<77){ c=Math.max(c, o+1.15); }      // confirmed push away from level
      const hi=Math.max(o,c)+Math.abs(g())*vol*0.65+0.12;
      const lo=Math.min(o,c)-Math.abs(g())*vol*0.65-0.12;
      const clampedLo=(i>=69 && i<75) ? Math.max(lo, level-0.15) : lo;
      const clampedHi=(i>=41 && i<61) ? Math.min(hi, level-0.08) : hi;
      out.push({o,c,h:Math.max(o,c,clampedHi),l:Math.min(o,c,clampedLo),v:0.35+Math.abs(c-o)*0.55+r()*0.45});
      p=c;
      if(i<28 && out[i].h>level){ level=out[i].h; lvlIdx=i; }
    }
    let e=out[0].c; const k=2/(9+1); out.forEach(d=>{ e=d.c*k+e*(1-k); d.e=e; });
    return {d:out, level, lvlIdx};
  }
  const DATA=gen();

  let cv,ctx,W=0,H=0,dpr=1,mobile=false,prog=0,count=6,yMin=95,yMax=110,camX=0,running=false,staticMode=false,last=0,flash=0,flowEls=[];
  C.init=function(canvas){ cv=canvas; ctx=cv.getContext('2d'); flowEls=[...document.querySelectorAll('#flow li')]; C.resize(); };
  C.resize=function(){
    if(!cv) return;
    const r=cv.getBoundingClientRect(); mobile=innerWidth<=960; // v14: phones + tablets use the stacked chart frame
    dpr=Math.min(window.devicePixelRatio||1, mobile?1.5:2);
    W=r.width; H=r.height; cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr);
    if(staticMode) drawFrame(performance.now());
  };
  C.setProgress=function(p){ prog=p; };
  C.setStatic=function(v){ staticMode=v; prog=1; drawFrame(0); };
  C.start=function(){ if(running||staticMode) return; running=true; requestAnimationFrame(loop); };
  C.stop=function(){ running=false; };
  function loop(t){ if(!running) return; drawFrame(t); requestAnimationFrame(loop); }

  function area(){
    const gutter = mobile ? 56 : 66;
    if(mobile){
      const x=W*0.05;
      // v14: on phones the canvas is a dedicated chart frame below the copy and pills,
      // so draw across the whole frame: room above for phase labels, room below for volume bars.
      const top=Math.max(30,Math.min(40,H*0.15));
      const bot=58; // volume bars end at A.y+A.h+52
      return {x,y:top,w:Math.max(90,W-x-gutter-8),h:Math.max(40,H-top-bot),gutter};
    }
    // v14 desktop: keep the plot strictly to the right of the copy column (headline, pills, caption)
    let x=W*0.38;
    const copy=document.querySelector('#edge .edge-copy');
    if(copy){
      const cr=copy.getBoundingClientRect(), vr=cv.getBoundingClientRect();
      let right=cr.right;
      copy.querySelectorAll('*').forEach(el=>{ const r=el.getBoundingClientRect(); if(r.width) right=Math.max(right,r.right); });
      x=Math.max(x, right-vr.left+28);
    }
    return {x,y:H*0.16,w:Math.max(220,W-x-gutter-16),h:H*0.66,gutter};
  }
  function boxesOverlap(a,b){ return a.l<b.r && b.l<a.r && a.t<b.b && b.t<a.b; }
  function resolveLabels(labs, top, bot){
    const padX=8, padY=4;
    const box=l=>({l:l.x-padX, r:l.x+l.w+padX, t:l.y-l.h-padY, b:l.y+(l.kind==='phase'?12:padY), obj:l});
    for(let pass=0; pass<12; pass++){
      let moved=false;
      const B=labs.map(box);
      for(let i=0;i<B.length;i++){
        for(let j=i+1;j<B.length;j++){
          if(!boxesOverlap(B[i],B[j])) continue;
          const A=B[i].obj, C=B[j].obj;
          const phase = (l)=>l.kind!=='level';
          const step=16;
          if(!phase(A) && phase(C)) C.y -= step;
          else if(!phase(C) && phase(A)) A.y -= step;
          else if(A.y<=C.y) A.y -= step;
          else C.y -= step;
          moved=true;
        }
      }
      for(const l of labs){
        if(l.y-l.h<top) l.y=top+l.h;
        if(l.y>bot) l.y=bot;
      }
      if(!moved) break;
    }
    const B=labs.map(box);
    for(let i=0;i<labs.length;i++){
      if(labs[i].kind!=='level') continue;
      for(let j=0;j<labs.length;j++){
        if(i===j) continue;
        if(boxesOverlap(B[i], box(labs[j]))){
          labs[i].y = labs[i].lineY + labs[i].h + 4;
          labs[i].below=true;
        }
      }
    }
    for(let pass=0; pass<6; pass++){
      let moved=false;
      const B2=labs.map(box);
      for(let i=0;i<B2.length;i++){
        for(let j=i+1;j<B2.length;j++){
          if(!boxesOverlap(B2[i],B2[j])) continue;
          const A=B2[i].obj, C=B2[j].obj;
          if(A.kind==='level') C.y = (C.y<=A.y) ? A.y-A.h-10 : A.y+A.h+10;
          else if(C.kind==='level') A.y = (A.y<=C.y) ? C.y-C.h-10 : C.y+C.h+10;
          else if(A.y<=C.y) A.y -= 12;
          else C.y -= 12;
          moved=true;
        }
      }
      for(const l of labs){
        if(l.y-l.h<top) l.y=top+l.h;
        if(l.y>bot) l.y=bot;
      }
      if(!moved) break;
    }
  }
  function drawFrame(t){
    const dt=Math.min(50,t-last||16); last=t;
    const A=area();
    const target=6+prog*(N-6);
    count += (target-count)*(staticMode?1:Math.min(1,dt*0.012));
    const full=Math.floor(count), frac=count-full;
    const sp = mobile? Math.max(7,A.w/30) : Math.max(10,Math.min(22,A.w/42));
    const bw = sp*0.62;
    const vis=[];
    for(let i=0;i<Math.min(N,full+1);i++){
      const d=DATA.d[i];
      if(i<full) vis.push({i,...d,f:1});
      else {
        const tick = staticMode?0: Math.sin(t*0.006)*0.22+Math.sin(t*0.0131)*0.16;
        const f=Math.max(0.08,frac);
        const c=d.o+(d.c-d.o)*f+tick*(1-f*0.6);
        vis.push({i,o:d.o,c,h:Math.max(d.o,c,d.o+(d.h-d.o)*f),l:Math.min(d.o,c,d.o+(d.l-d.o)*f),v:d.v*f,e:d.e,f});
      }
    }
    const n=vis.length;
    const wantCam=Math.max(0,(n-1)*sp - A.w*0.86);
    camX += (wantCam-camX)*(staticMode?1:Math.min(1,dt*0.01));
    const xOf=i=>A.x+i*sp-camX+sp*0.5;
    let lo=1e9,hi=-1e9;
    for(const d of vis){ const x=xOf(d.i); if(x<A.x-sp||x>A.x+A.w+sp) continue; lo=Math.min(lo,d.l); hi=Math.max(hi,d.h); }
    if(count>38){ hi=Math.max(hi,DATA.level+1); }
    const pad=(hi-lo)*0.14+0.5; const tMin=lo-pad, tMax=hi+pad;
    const k=staticMode?1:Math.min(1,dt*0.005);
    yMin+=(tMin-yMin)*k; yMax+=(tMax-yMax)*k;
    const yOf=v=>A.y+A.h-(v-yMin)/(yMax-yMin)*A.h;

    let liveTag=null;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,W,H);
    // grid
    ctx.lineWidth=1;
    for(let g=0;g<=6;g++){ const y=A.y+A.h*g/6; ctx.strokeStyle='rgba(243,237,226,0.055)'; ctx.beginPath(); ctx.moveTo(A.x-20,y+.5); ctx.lineTo(A.x+A.w+20,y+.5); ctx.stroke(); }
    for(let g=0;g<=8;g++){ const x=A.x+A.w*g/8; ctx.strokeStyle='rgba(243,237,226,0.04)'; ctx.beginPath(); ctx.moveTo(x+.5,A.y-10); ctx.lineTo(x+.5,A.y+A.h+10); ctx.stroke(); }
    ctx.save(); ctx.beginPath(); ctx.rect(A.x-10,A.y-60,A.w+A.gutter+16,A.h+120); ctx.clip();

    // volume
    for(const d of vis){ const x=xOf(d.i); if(x<A.x-sp||x>A.x+A.w+sp) continue; const vh=Math.min(1,d.v/2.6)*A.h*0.13;
      ctx.fillStyle=d.c>=d.o?'rgba(95,211,160,0.14)':'rgba(240,96,90,0.14)'; ctx.fillRect(x-bw/2,A.y+A.h+52-vh,bw,vh); }

    // level (prior high) + setup coil box
    if(count>38){
      const a=Math.min(1,(count-38)/6);
      const y=yOf(DATA.level); const x0=xOf(DATA.lvlIdx);
      ctx.setLineDash([6,6]); ctx.lineWidth=1.2;
      ctx.strokeStyle=`rgba(212,168,90,${0.7*a})`;
      ctx.beginPath(); ctx.moveTo(x0,y); ctx.lineTo(A.x+A.w+8,y); ctx.stroke(); ctx.setLineDash([]);
      if(count>41 && count<63){ // Setup box
        const xs=xOf(41)-sp*0.5, xe=xOf(Math.min(count,60.5))+sp*0.5;
        ctx.fillStyle=`rgba(212,168,90,${0.06*a})`; ctx.fillRect(xs,y,xe-xs,yOf(DATA.level-5.6)-y);
      }
    }
    // EMA
    ctx.save(); ctx.globalCompositeOperation='lighter';
    for(const [lw,al] of [[7,0.07],[2,0.85]]){
      ctx.lineWidth=lw; ctx.strokeStyle=`rgba(230,190,110,${al})`; ctx.beginPath();
      vis.forEach((d,j)=>{ const x=xOf(d.i), y=yOf(d.e); j?ctx.lineTo(x,y):ctx.moveTo(x,y); }); ctx.stroke();
    }
    ctx.restore();

    // candles
    for(const d of vis){
      const x=xOf(d.i); if(x<A.x-sp*2||x>A.x+A.w+sp*2) continue;
      const up=d.c>=d.o; const col=up?'95,211,160':'240,96,90';
      const yo=yOf(d.o), yc=yOf(d.c), yh=yOf(d.h), yl=yOf(d.l);
      const edgeFade=Math.min(1,(x-A.x+sp)/(sp*4));
      ctx.globalAlpha=Math.max(0,edgeFade);
      ctx.save(); ctx.globalCompositeOperation='lighter';
      ctx.strokeStyle='rgba(246,226,180,0.16)'; ctx.lineWidth=4; ctx.beginPath(); ctx.moveTo(x,yh); ctx.lineTo(x,yl); ctx.stroke();
      ctx.restore();
      ctx.strokeStyle='rgba(246,232,200,0.92)'; ctx.lineWidth=1.3; ctx.beginPath(); ctx.moveTo(x,yh); ctx.lineTo(x,yl); ctx.stroke();
      const top=Math.min(yo,yc), h=Math.max(1.5,Math.abs(yc-yo));
      if(!mobile){ ctx.shadowColor=`rgba(${col},0.75)`; ctx.shadowBlur=d.f<1?26:14; }
      const gr=ctx.createLinearGradient(0,top,0,top+h);
      gr.addColorStop(0,`rgba(${col},1)`); gr.addColorStop(1,up?'rgba(46,150,110,1)':'rgba(180,58,58,1)');
      ctx.fillStyle=gr; roundRect(x-bw/2,top,bw,h,Math.min(2,bw/4)); ctx.fill();
      ctx.shadowBlur=0;
      if(d.f<1 && !staticMode){
        ctx.save(); ctx.globalCompositeOperation='lighter';
        const g=ctx.createRadialGradient(x,yc,0,x,yc,40); g.addColorStop(0,`rgba(${col},0.45)`); g.addColorStop(1,`rgba(${col},0)`);
        ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,yc,40,0,7); ctx.fill(); ctx.restore();
        ctx.globalAlpha=1;
        ctx.strokeStyle=`rgba(${col},0.4)`; ctx.setLineDash([2,4]); ctx.beginPath(); ctx.moveTo(x+bw,yc); ctx.lineTo(A.x+A.w+8,yc); ctx.stroke(); ctx.setLineDash([]);
        liveTag={x:A.x+A.w+8,y:yc,col};
      }
    }
    ctx.globalAlpha=1;
    // breakout flash
    if(count>61.5 && count<68){ flash=Math.min(1,flash+0.05); } else flash=Math.max(0,flash-0.02);
    if(flash>0){
      const x=xOf(62), y=yOf(DATA.level);
      ctx.save(); ctx.globalCompositeOperation='lighter';
      const g=ctx.createRadialGradient(x,y,0,x,y,A.h*0.6); g.addColorStop(0,`rgba(255,220,150,${0.28*flash})`); g.addColorStop(1,'rgba(255,220,150,0)');
      ctx.fillStyle=g; ctx.fillRect(A.x-40,A.y-60,A.w+80,A.h+120); ctx.restore();
    }
    // collect labels, then release the candle clip so tags/labels are never cropped
    const labs=[];
    ctx.font='500 10.5px "IBM Plex Mono", monospace';
    if(count>38){
      const a=Math.min(1,(count-38)/6);
      const ly=yOf(DATA.level);
      const broke=count>63;
      const confirmed=count>72;
      const txt = mobile
        ? (confirmed?'RECLAIMED':(broke?'BROKEN':'PRIOR HIGH'))
        : (confirmed?'PRIOR HIGH · RECLAIMED':(broke?'PRIOR HIGH · BREAKOUT':'PRIOR HIGH'));
      const tw=ctx.measureText(txt).width;
      let lx=A.x+A.w-tw-6;
      if(lx<A.x+4) lx=A.x+4;
      labs.push({kind:'level',text:txt,x:lx,y:ly-8,w:tw,h:12,a,lineY:ly,x1:xOf(DATA.lvlIdx),x2:A.x+A.w+8});
    }
    for(let p=0;p<PH.length;p++){
      const s0=PH[p][0], e=(PH[p+1]?PH[p+1][0]:N)-1;
      if(count<s0+2) continue;
      const a=Math.min(1,(count-s0-2)/4);
      const ee=Math.min(e,Math.floor(count)); let mx=-1e9;
      for(let i=s0;i<=ee;i++) mx=Math.max(mx,DATA.d[i].h);
      const x1=xOf(s0)-bw/2, x2=xOf(ee)+bw/2;
      if(x2<A.x) continue;
      if(x1<A.x-8) continue;
      const txt=PH[p][1].toUpperCase();
      const tw=ctx.measureText(txt).width;
      let lx=Math.max(x1,A.x);
      if(lx+tw>A.x+A.w-2) lx=Math.max(A.x, A.x+A.w-2-tw);
      labs.push({kind:'phase',text:txt,x:lx,y:yOf(mx)-16,w:tw,h:12,a,x1,x2});
    }
    const labTop = mobile ? A.y-18 : A.y-36;
    const labBot = A.y+A.h-2;
    resolveLabels(labs, labTop, labBot);
    ctx.restore();

    ctx.font='500 10.5px "IBM Plex Mono", monospace';
    ctx.textBaseline='alphabetic';
    const plotL=A.x, plotR=A.x+A.w;
    for(const l of labs){
      if(l.kind==='phase'){
        const by=l.y+6;
        let segs=[[Math.max(l.x1,plotL), Math.min(l.x2,plotR)]];
        for(const o of labs){
          if(o===l) continue;
          const ot=o.y-o.h-2, ob=o.y+4;
          if(by<ot || by>ob) continue;
          const gapL=o.x-8, gapR=o.x+o.w+8;
          const nxt=[];
          for(const [a,b] of segs){
            if(b<=gapL || a>=gapR) nxt.push([a,b]);
            else {
              if(a<gapL) nxt.push([a,gapL]);
              if(b>gapR) nxt.push([gapR,b]);
            }
          }
          segs=nxt;
        }
        ctx.strokeStyle=`rgba(212,168,90,${0.55*l.a})`; ctx.lineWidth=1;
        for(const [a,b] of segs){
          if(b-a<4) continue;
          ctx.beginPath(); ctx.moveTo(a,by+6); ctx.lineTo(a,by); ctx.lineTo(b,by); ctx.lineTo(b,by+6); ctx.stroke();
        }
      }
      ctx.fillStyle=`rgba(234,206,150,${Math.min(1,0.98*l.a)})`;
      ctx.fillText(l.text, l.x, l.y);
    }
    if(liveTag){
      ctx.font='600 10px "IBM Plex Mono", monospace';
      const tw=ctx.measureText('DEMO').width;
      const tagW=Math.ceil(tw+14), tagH=18;
      let tx=liveTag.x, ty=liveTag.y-tagH/2;
      if(tx+tagW>W-8) tx=W-8-tagW;
      if(tx<2) tx=2;
      if(ty<2) ty=2;
      if(ty+tagH>H-2) ty=H-2-tagH;
      ctx.fillStyle='rgba(212,168,90,0.96)';
      roundRect(tx,ty,tagW,tagH,4); ctx.fill();
      ctx.fillStyle='#090806';
      ctx.fillText('DEMO', tx+(tagW-tw)/2, ty+tagH/2+3.5);
    }
    // flow chips synced with progress
    const stepIdx = Math.min(flowEls.length, Math.floor(prog*flowEls.length*1.08+0.35));
    flowEls.forEach((el,i)=>el.classList.toggle('on', i<stepIdx));
  }
  function roundRect(x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
  window.Candles=C;
})();
