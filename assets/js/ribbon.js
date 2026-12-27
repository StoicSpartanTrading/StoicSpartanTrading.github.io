/* Stoic Spartan ribbon: molten gold broad-nib stroke drawn along a scroll-scrubbed path.
   Terminates cleanly BEFORE the footer so the footer emblem and wordmark are 100% unobstructed. */
(function(){
  const R = {};
  const cv = document.getElementById('ribbon');
  const ctx = cv.getContext('2d');
  let W=0,H=0,dpr=1,mobile=false;
  let pts=[];       // {x,y,l, ox,oy, col, z, spec}
  let keys=[];      // {y,l}
  let chunks=[];
  let total=0, drawnL=0, introL=0, introTarget=0, staticAll=false;
  const NIB = -0.72;
  const GOLD=[[78,52,16],[212,162,74],[255,242,200]];

  function docRect(el){ const r=el.getBoundingClientRect(); return {x:r.left+scrollX,y:r.top+scrollY,w:r.width,h:r.height}; }
  function q(s){ return document.querySelector(s); }

  function spec(){
    const m = mobile;
    return [
      ['#hero', m?1.2:0.30, 0.995],
      ['#meet', m?1.16:0.06, m?0.02:0.06],
      ['#meet', m?1.12:0.20, m?0.30:0.14],
      {loop:'#portrait', r:m?0.42:0.15, a0:m?-40:250, dir:1, sq:m?1.05:1.25},
      ['#meet', m?0.96:0.42, m?0.99:0.96],
      ['#how-mark-works', m?1.16:0.94, 0.14],
      ['#how-mark-works', m?1.18:0.96, 0.86],
      ['#trifecta', m?1.14:0.86, m?0.00:0.10],
      {loop:['#trifecta', m?1.08:0.84, m?0.18:0.22], r:m?0.08:0.06, a0:m?200:-60, dir:1},
      ['#trifecta', m?1.16:0.70, m?0.40:0.45],
      m?['#trifecta', 1.10, 0.62]:['#trifecta', 0.10, 0.64],
      ['#trifecta', m?1.16:0.55, m?0.82:0.90],
      ['#trifecta', m?1.20:0.95, 0.985],
      ['#edge-wrap', 1.25, 0.03],
      ['#edge-wrap', 1.25, 0.5],
      ['#mind-wrap', 1.25, 0.5],
      ['#mind-wrap', 1.2, 0.97],
      ['#path', m?1.16:1.1, m?0.02:0.04],
      {loop:['#path', m?1.08:0.84, m?0.08:0.14], r:m?0.08:0.06, a0:-30, dir:-1},
      m?['#path', 1.14, 0.22]:['#path', 0.55, 0.38],
      {at:'#st1 .node', dx:0, dy:0},
      {at:'#st2 .node', dx:0, dy:0},
      {at:'#st3 .node', dx:0, dy:0},
      {at:'#st4 .node', dx:0, dy:0},
      ['#path', m?1.12:0.96, m?0.90:0.80],
      ['#evidence', m?1.18:0.95, 0.15],
      ['#evidence', m?1.18:0.05, 0.85],
      ['#ways', m?1.18:0.04, 0.18],
      ['#ways', m?1.18:0.96, 0.85],
      ['#academy', m?1.18:0.94, 0.14],
      ['#academy', m?1.18:0.96, 0.72],
      ['#faq', m?1.18:0.94, 0.22],
      ['#faq', m?1.18:0.95, 0.80],
      ['#next-stage', m?1.18:0.94, 0.16],
      // Exit cleanly off-screen BEFORE #next-stage finishes — never crosses CTA text or enters #foot
      ['#next-stage', m?1.24:1.18, 0.62]
    ];
  }

  function resolve(){
    const vw = document.documentElement.clientWidth;
    const out=[];
    for(const s of spec().filter(Boolean)){
      if(Array.isArray(s)){
        const el=q(s[0]); if(!el) continue; const r=docRect(el);
        out.push({x:s[1]*vw, y:r.y+s[2]*r.h, key:true});
      } else if(s.at){
        const el=q(s.at); if(!el) continue; const r=docRect(el);
        out.push({x:r.x+r.w/2+(s.dx||0)*vw, y:r.y+r.h/2+(s.dy||0)*vw, key:true});
      } else if(s.loop){
        let cx,cy;
        if(Array.isArray(s.loop)){ const el=q(s.loop[0]); if(!el) continue; const r=docRect(el); cx=s.loop[1]*vw; cy=r.y+s.loop[2]*r.h; }
        else { const el=q(s.loop); if(!el) continue; const r=docRect(el); cx=r.x+r.w/2; cy=r.y+r.h/2; }
        const rad=s.r*vw, sq=s.sq||1, n=10;
        for(let k=0;k<=n;k++){
          const a=(s.a0 + s.dir*360*k/n)*Math.PI/180;
          out.push({x:cx+Math.cos(a)*rad, y:cy+Math.sin(a)*rad*sq, key:false});
        }
      }
    }
    return out;
  }

  function crSample(P, step){
    const res=[];
    const ext=[P[0],...P,P[P.length-1]];
    for(let i=1;i<ext.length-2;i++){
      const p0=ext[i-1],p1=ext[i],p2=ext[i+1],p3=ext[i+2];
      const d=(a,b)=>Math.pow(Math.hypot(b.x-a.x,b.y-a.y)||1e-3,0.5);
      const t0=0,t1=t0+d(p0,p1),t2=t1+d(p1,p2),t3=t2+d(p2,p3);
      const seg=Math.hypot(p2.x-p1.x,p2.y-p1.y);
      const n=Math.max(4,Math.ceil(seg/step*1.6));
      for(let j=0;j<n;j++){
        const t=t1+(t2-t1)*j/n;
        const A1x=(t1-t)/(t1-t0)*p0.x+(t-t0)/(t1-t0)*p1.x, A1y=(t1-t)/(t1-t0)*p0.y+(t-t0)/(t1-t0)*p1.y;
        const A2x=(t2-t)/(t2-t1)*p1.x+(t-t1)/(t2-t1)*p2.x, A2y=(t2-t)/(t2-t1)*p1.y+(t-t1)/(t2-t1)*p2.y;
        const A3x=(t3-t)/(t3-t2)*p2.x+(t-t2)/(t3-t2)*p3.x, A3y=(t3-t)/(t3-t2)*p2.y+(t-t2)/(t3-t2)*p3.y;
        const B1x=(t2-t)/(t2-t0)*A1x+(t-t0)/(t2-t0)*A2x, B1y=(t2-t)/(t2-t0)*A1y+(t-t0)/(t2-t0)*A2y;
        const B2x=(t3-t)/(t3-t1)*A2x+(t-t1)/(t3-t1)*A3x, B2y=(t3-t)/(t3-t1)*A2y+(t-t1)/(t3-t1)*A3y;
        res.push({x:(t2-t)/(t2-t1)*B1x+(t-t1)/(t2-t1)*B2x, y:(t2-t)/(t2-t1)*B1y+(t-t1)/(t2-t1)*B2y, src:j===0?i-1:-1});
      }
    }
    const L=P[P.length-1]; res.push({x:L.x,y:L.y,src:P.length-1});
    return res;
  }

  const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
  const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);

  R.build = function(){
    mobile = innerWidth<860;
    const P = resolve();
    if(P.length<2){ pts=[]; keys=[]; chunks=[]; total=0; return; }
    const raw = crSample(P, 6);
    const step = mobile?3:4;
    pts=[]; let prev=raw[0]; pts.push({x:prev.x,y:prev.y,l:0}); let carry=0;
    const srcL = new Array(P.length).fill(0);
    for(let i=1;i<raw.length;i++){
      const a=raw[i-1], b=raw[i]; const d=Math.hypot(b.x-a.x,b.y-a.y);
      let pos=step-carry;
      while(pos<=d){ const t=pos/d; pts.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,l:pts.length*step}); pos+=step; }
      carry=d-(pos-step);
      if(b.src>=0) srcL[b.src]=pts.length*step;
    }
    total=pts.length*step;
    keys=[]; let lastY=-1e9;
    P.forEach((p,i)=>{ if(p.key && p.y>lastY+4){ keys.push({y:p.y,l:srcL[i]}); lastY=p.y; } });
    if(keys.length) keys[0].l=0;
    const Wd = mobile?24:Math.min(50, innerWidth*0.032);
    const nx=Math.cos(NIB), ny=Math.sin(NIB);
    for(let i=0;i<pts.length;i++){
      const a=pts[Math.max(0,i-2)], b=pts[Math.min(pts.length-1,i+2)];
      const tx=b.x-a.x, ty=b.y-a.y, tl=Math.hypot(tx,ty)||1;
      const ux=tx/tl, uy=ty/tl;
      const c = ux*ny - uy*nx;
      const ac=Math.abs(c);
      const px=-uy, py=ux;
      const p=pts[i];
      p.ox = nx*Wd*0.5 + px*Wd*0.06*(c>=0?1:-1);
      p.oy = ny*Wd*0.5 + py*Wd*0.06*(c>=0?1:-1);
      p.z=1;
      const tone = Math.pow(ac,0.7)*(c>=0?1:0.62);
      const col = tone<0.6 ? mix(GOLD[0],GOLD[1],tone/0.6) : mix(GOLD[1],GOLD[2],(tone-0.6)/0.4*0.75);
      p.col=`rgb(${col[0]|0},${col[1]|0},${col[2]|0})`;
      p.spec = (c>0 && ac>0.45) ? (ac-0.45)/0.55 : 0;
    }
    chunks=[]; const CS=24;
    for(let i=0;i<pts.length-1;i+=CS){
      let y0=1e9,y1=-1e9; const e=Math.min(pts.length-1,i+CS);
      for(let j=i;j<=e;j++){ y0=Math.min(y0,pts[j].y); y1=Math.max(y1,pts[j].y); }
      chunks.push({s:i,e,y0:y0-Wd*2,y1:y1+Wd*2});
    }
    introTarget = 0;
    R.Wd=Wd;
  };

  R.resize = function(){
    dpr=Math.min(window.devicePixelRatio||1, innerWidth<860?1.6:2);
    W=innerWidth; H=innerHeight;
    cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr);
    cv.style.width=W+'px'; cv.style.height=H+'px';
  };

  function mapScroll(sy){
    const head = sy + H*0.62;
    if(!keys.length) return 0;
    if(head<=keys[0].y) return 0;
    for(let i=1;i<keys.length;i++){
      if(head<keys[i].y){ const a=keys[i-1],b=keys[i]; const t=(head-a.y)/(b.y-a.y); return a.l+(b.l-a.l)*t; }
    }
    return total;
  }

  R.setIntro = v => { introL = v*introTarget; };
  R.setStatic = v => { staticAll=v; };

  let lastVis=null;
  R.draw = function(sy){
    const target = staticAll ? total : Math.max(mapScroll(sy), introL);
    drawnL = target;
    ctx.setTransform(1,0,0,1,0,0);
    ctx.globalCompositeOperation='source-over';
    ctx.clearRect(0,0,cv.width,cv.height);
    ctx.fillStyle='rgba(0,0,0,0.01)'; ctx.fillRect(cv.width-1,cv.height-1,1,1);

    const navEl=document.getElementById('nav');
    const navH=(navEl?navEl.offsetHeight:72)+1;
    const footEl=document.getElementById('foot');
    const footTop=footEl ? (footEl.getBoundingClientRect().top + sy) : 1e9;
    const clipTop = sy + navH;
    const clipBot = Math.min(sy + H, footTop - 16);
    const clipH = clipBot - clipTop;

    const headIdx = Math.min(pts.length-1, Math.floor(drawnL/(mobile?3:4)));
    let vis=false;
    if(clipH > 4 && headIdx >= 1){
      const _v0=clipTop-R.Wd*3, _v1=clipBot+R.Wd*3;
      for(const c of chunks){
        if(c.s>headIdx) break;
        if(c.y1>=_v0 && c.y0<=_v1){
          for(let i=c.s;i<=Math.min(c.e,headIdx);i++){
            const p=pts[i];
            if(p.x>-R.Wd*3 && p.x<W+R.Wd*3 && p.y < footTop - 12){ vis=true; break; }
          }
          if(vis) break;
        }
      }
    }
    if(vis!==lastVis){ cv.style.visibility=vis?'visible':'hidden'; lastVis=vis; }
    if(!vis) return;

    ctx.setTransform(dpr,0,0,dpr,0,-sy*dpr);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, clipTop, W, clipH);
    ctx.clip();
    const vy0=clipTop, vy1=clipBot;

    // glow pass
    ctx.globalCompositeOperation='lighter';
    ctx.lineCap='round'; ctx.lineJoin='round';
    for(const [wm,al] of [[3.4,0.042],[1.8,0.07]]){
      ctx.lineWidth=R.Wd*wm; ctx.strokeStyle=`rgba(232,180,90,${al})`;
      ctx.beginPath(); let on=false;
      for(const c of chunks){
        if(c.s>headIdx) break; if(c.y1<vy0||c.y0>vy1){on=false;continue;}
        const e=Math.min(c.e,headIdx);
        for(let i=c.s;i<=e;i++){ const p=pts[i]; if(!on){ctx.moveTo(p.x,p.y);on=true;} else ctx.lineTo(p.x,p.y); }
      }
      ctx.stroke();
    }
    ctx.globalCompositeOperation='source-over';
    // ink pass
    ctx.lineWidth=1;
    for(const c of chunks){
      if(c.s>headIdx) break; if(c.y1<vy0||c.y0>vy1) continue;
      const e=Math.min(c.e,headIdx);
      for(let i=c.s;i<e;i++){
        const a=pts[i], b=pts[i+1];
        ctx.beginPath();
        ctx.moveTo(a.x+a.ox,a.y+a.oy); ctx.lineTo(b.x+b.ox,b.y+b.oy);
        ctx.lineTo(b.x-b.ox,b.y-b.oy); ctx.lineTo(a.x-a.ox,a.y-a.oy); ctx.closePath();
        ctx.fillStyle=a.col; ctx.strokeStyle=a.col; ctx.fill(); ctx.stroke();
      }
    }
    // specular sheen
    ctx.lineWidth=Math.max(1.2,R.Wd*0.07);
    ctx.strokeStyle='rgba(255,252,240,0.55)';
    ctx.beginPath(); let on=false;
    for(const c of chunks){
      if(c.s>headIdx) break; if(c.y1<vy0||c.y0>vy1){on=false;continue;}
      const e=Math.min(c.e,headIdx);
      for(let i=c.s;i<=e;i++){ const p=pts[i]; if(p.spec>0.25){ const x=p.x+p.ox*0.55, y=p.y+p.oy*0.55; if(!on){ctx.moveTo(x,y);on=true;} else ctx.lineTo(x,y);} else on=false; }
    }
    ctx.stroke();
    // molten shimmer
    if(!staticAll){
      const tt=performance.now()*0.0011;
      ctx.globalCompositeOperation='lighter';
      ctx.lineWidth=R.Wd*0.5;
      for(const c of chunks){
        if(c.s>headIdx) break; if(c.y1<vy0||c.y0>vy1) continue;
        const e=Math.min(c.e,headIdx);
        for(let i=c.s;i<e;i+=2){
          const p=pts[i], q=pts[Math.min(e,i+2)];
          const band=Math.sin(p.l*0.006 - tt*4.0);
          if(band<0.82) continue;
          const al=(band-0.82)/0.18*0.35;
          ctx.strokeStyle=`rgba(255,232,170,${al})`;
          ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(q.x,q.y); ctx.stroke();
        }
      }
      ctx.globalCompositeOperation='source-over';
    }
    // pen head glint
    if(!staticAll && headIdx<pts.length-2){
      const h=pts[headIdx];
      if(h.y>vy0-50 && h.y<vy1+50){
        const g=ctx.createRadialGradient(h.x,h.y,0,h.x,h.y,R.Wd*1.4);
        g.addColorStop(0,'rgba(255,236,180,0.85)');
        g.addColorStop(1,'rgba(255,236,180,0)');
        ctx.globalCompositeOperation='lighter'; ctx.fillStyle=g;
        ctx.beginPath(); ctx.arc(h.x,h.y,R.Wd*1.4,0,7); ctx.fill();
        ctx.globalCompositeOperation='source-over';
      }
    }
    ctx.restore();
  };
  R.total=()=>total; R.drawn=()=>drawnL; R._pts=()=>pts; R._keys=()=>keys;
  window.Ribbon=R;
})();
