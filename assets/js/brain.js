/* Neural brain: gold/electric point cloud with firing pathways (three.js). Lazy-initialised. */
import * as THREE from './three.module.min.js?v=19';

const B={ready:false};
let renderer,scene,camera,points,lines,glow,field,geo,act,hue,nbr,pulses=[],canvas,running=false,q=0,last=0,mobile=false,N=0,inited=false,mx=0,my=0;

function rand(a,b){return a+Math.random()*(b-a);}
function gauss(){let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
function ridge(x,y,z){
  const a=Math.sin(x*9.1+y*3.3+1.7)*Math.sin(y*8.3+z*4.1+0.4);
  const b=Math.sin(z*10.7+x*2.9+2.2)*Math.sin(x*7.7-z*3.1);
  const c=Math.sin(y*15.0+z*6.0+x*4.0);
  return Math.abs(a+0.7*b)*0.6+0.25*Math.abs(c);
}
function genBrain(n){
  const pos=new Float32Array(n*3), bright=new Float32Array(n), rnd=new Float32Array(n), region=new Uint8Array(n);
  for(let i=0;i<n;i++){
    const r=Math.random(); let x,y,z,b;
    if(r<0.80){ // cerebrum hemispheres
      const h=Math.random()<0.5?-1:1;
      let dx=gauss(),dy=gauss(),dz=gauss(); const l=Math.hypot(dx,dy,dz); dx/=l;dy/=l;dz/=l;
      let lx=dx*0.62, ly=dy*0.56, lz=dz*0.88;
      if(dx*h<0) lx*=0.22;                       // flat medial wall
      if(ly<-0.16) ly=-0.16+(ly+0.16)*0.42;      // flattened base
      if(lz>0.3 && ly<0) ly*=0.8;                 // frontal lobe underside
      if(lz<-0.1 && lz>-0.6 && ly<-0.1){ ly-=0.08; } // temporal bulge
      const rg=ridge(lx*2.2,ly*2.2,lz*2.2);
      const d=1+0.075*rg - (Math.random()<0.18?rand(0,0.12):0); // some depth into sulci
      x=h*0.36+lx*d; y=0.08+ly*d; z=lz*d; b=0.35+0.65*Math.min(1,rg*1.3);
      region[i]=0;
    } else if(r<0.93){ // cerebellum
      let dx=gauss(),dy=gauss(),dz=gauss(); const l=Math.hypot(dx,dy,dz); dx/=l;dy/=l;dz/=l;
      x=dx*0.48; y=-0.40+dy*0.22; z=-0.62+dz*0.30;
      b=0.4+0.6*Math.abs(Math.sin(y*70)); region[i]=1;
    } else if(r<0.975){ // brainstem
      const t=Math.random(), a=rand(0,Math.PI*2), rr=0.11*(1-t*0.35);
      x=Math.cos(a)*rr; z=-0.22+Math.sin(a)*rr+t*0.08; y=-0.36-t*0.7; b=0.5; region[i]=2;
    } else { // inner volume glow
      x=rand(-0.6,0.6); y=rand(-0.25,0.5); z=rand(-0.7,0.75); b=0.15; region[i]=3;
    }
    const S=2.2; pos[i*3]=x*S; pos[i*3+1]=y*S; pos[i*3+2]=z*S; bright[i]=b; rnd[i]=Math.random();
  }
  return {pos,bright,rnd,region};
}
function buildGraph(pos,n,K,rad){
  const cell=rad, map=new Map(); const key=(a,b,c)=>a*73856093^b*19349663^c*83492791;
  for(let i=0;i<n;i++){ const k=key(Math.floor(pos[i*3]/cell),Math.floor(pos[i*3+1]/cell),Math.floor(pos[i*3+2]/cell)); let a=map.get(k); if(!a){a=[];map.set(k,a);} a.push(i); }
  const out=new Int32Array(n*K).fill(-1); const r2=rad*rad;
  for(let i=0;i<n;i++){
    const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2]; const cx=Math.floor(x/cell),cy=Math.floor(y/cell),cz=Math.floor(z/cell);
    const best=[]; 
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){ const L=map.get(key(cx+a,cy+b,cz+c)); if(!L) continue;
      for(const j of L){ if(j===i) continue; const dx=pos[j*3]-x,dy=pos[j*3+1]-y,dz=pos[j*3+2]-z; const d=dx*dx+dy*dy+dz*dz; if(d<r2 && d>1e-6){ best.push([d,j]); } } }
    best.sort((p,q)=>p[0]-q[0]);
    for(let k=0;k<Math.min(K,best.length);k++) out[i*K+k]=best[k][1];
  }
  return out;
}
function glowTex(){ const c=document.createElement('canvas'); c.width=c.height=256; const g=c.getContext('2d'); const gr=g.createRadialGradient(128,128,0,128,128,128); gr.addColorStop(0,'rgba(255,214,140,0.55)'); gr.addColorStop(0.35,'rgba(212,168,90,0.18)'); gr.addColorStop(1,'rgba(212,168,90,0)'); g.fillStyle=gr; g.fillRect(0,0,256,256); const t=new THREE.CanvasTexture(c); return t; }

const K=6;
function webglAvailable(){
  try{
    const c=document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl')||c.getContext('experimental-webgl')||c.getContext('webgl2')));
  }catch(e){ return false; }
}
B.supported=webglAvailable();
B.failed=false;
B.init=function(cv){
  if(inited) return; inited=true; canvas=cv; mobile=innerWidth<860;
  if(!B.supported){ B.failed=true; B.ready=false; window.dispatchEvent(new Event('brain-ready')); return; }
  try{
    renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:true,powerPreference:'high-performance'});
    if(!renderer || !renderer.getContext()) throw new Error('WebGL context unavailable');
  }catch(e){
    B.failed=true; B.ready=false; renderer=null;
    window.dispatchEvent(new Event('brain-ready'));
    return;
  }
  try{
    renderer.setPixelRatio(Math.min(devicePixelRatio||1, mobile?1.25:1.5));
    renderer.setClearColor(0x000000,0);
    scene=new THREE.Scene(); camera=new THREE.PerspectiveCamera(42,1,0.02,300);
    N=mobile?7000:16000;
    const g=genBrain(N); nbr=buildGraph(g.pos,N,K,mobile?0.16:0.12);
    geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(g.pos,3));
    geo.setAttribute('aB',new THREE.BufferAttribute(g.bright,1));
    geo.setAttribute('aRnd',new THREE.BufferAttribute(g.rnd,1));
    act=new Float32Array(N); hue=new Float32Array(N);
    geo.setAttribute('aAct',new THREE.BufferAttribute(act,1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aHue',new THREE.BufferAttribute(hue,1).setUsage(THREE.DynamicDrawUsage));
    const mat=new THREE.ShaderMaterial({
      uniforms:{uTime:{value:0},uPix:{value:renderer.getPixelRatio()},uSize:{value:mobile?46:40},uFade:{value:1}},
      vertexShader:`attribute float aB,aRnd,aAct,aHue; uniform float uTime,uPix,uSize; varying float vB,vAct,vHue,vNear;
        void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); float tw=0.72+0.28*sin(uTime*1.6+aRnd*40.);
          vB=aB*tw; vAct=aAct; vHue=aHue; float d=-mv.z; vNear=smoothstep(0.15,1.4,d);
          gl_PointSize=uSize*uPix*(0.45+aB*0.55+aAct*1.5)/max(d,0.2); gl_Position=projectionMatrix*mv; }`,
      fragmentShader:`uniform float uFade; varying float vB,vAct,vHue,vNear;
        void main(){ vec2 c=gl_PointCoord-0.5; float d=length(c); float a=smoothstep(0.5,0.0,d); a*=a;
          vec3 gold=vec3(0.83,0.64,0.32); vec3 hot=mix(vec3(1.0,0.9,0.62),vec3(0.5,0.78,1.0),vHue);
          float k=clamp(vAct,0.,1.); vec3 col=mix(gold*(0.45+0.75*vB),hot*1.25,k);
          float al=a*(0.16+0.55*vB+k*0.85)*uFade*vNear; gl_FragColor=vec4(col,al); }`,
      transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
    points=new THREE.Points(geo,mat);
    // filaments
    const segs=[]; for(let i=0;i<N;i+=mobile?3:2){ const j=nbr[i*K+1+(i%3)]; if(j>=0){ segs.push(g.pos[i*3],g.pos[i*3+1],g.pos[i*3+2],g.pos[j*3],g.pos[j*3+1],g.pos[j*3+2]); } }
    const lg=new THREE.BufferGeometry(); lg.setAttribute('position',new THREE.Float32BufferAttribute(segs,3));
    lines=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0xC8933F,transparent:true,opacity:0.10,blending:THREE.AdditiveBlending,depthWrite:false}));
    const brain=new THREE.Group(); brain.add(points); brain.add(lines); brain.name='brain';
    glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0.9}));
    glow.scale.set(9,9,1); brain.add(glow);
    scene.add(brain);
    // deep-space field
    const FN=mobile?900:2200, fp=new Float32Array(FN*3); for(let i=0;i<FN;i++){ fp[i*3]=rand(-30,30); fp[i*3+1]=rand(-20,20); fp[i*3+2]=rand(-60,45); }
    const fg=new THREE.BufferGeometry(); fg.setAttribute('position',new THREE.BufferAttribute(fp,3));
    field=new THREE.Points(fg,new THREE.PointsMaterial({color:0xE6C88E,size:mobile?0.09:0.07,transparent:true,opacity:0.55,blending:THREE.AdditiveBlending,depthWrite:false}));
    scene.add(field);
    addEventListener('pointermove',e=>{ mx=e.clientX/innerWidth-0.5; my=e.clientY/innerHeight-0.5; },{passive:true});
    B.resize(); B.ready=true;
  }catch(e){
    B.failed=true; B.ready=false; renderer=null;
    window.dispatchEvent(new Event('brain-ready'));
  }
};
B.resize=function(){ if(!renderer) return; const w=canvas.clientWidth||innerWidth, h=canvas.clientHeight||innerHeight; renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); };
B.setProgress=function(v){ if(!B.ready) return; q=v; };
const ss=(a,b,x)=>{ const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); };
const lerp=(a,b,t)=>a+(b-a)*t;
function step(dt,t){
  const a=ss(0.0,0.5,q), b=ss(0.5,0.645,q);
  const brain=scene.getObjectByName('brain');
  const ease=a<0.5?4*a*a*a:1-Math.pow(-2*a+2,3)/2;
  const zA=lerp(46,mobile?6.4:5.0,ease);
  camera.position.set(mx*0.4*(1-b), -my*0.3*(1-b), lerp(zA,-0.6,b));
  camera.fov=lerp(42,mobile?96:86,b); camera.updateProjectionMatrix();
  camera.lookAt(0,0,lerp(0,-4,b));
  brain.rotation.y=-1.25+a*0.7+Math.sin(t*0.00025)*0.06;
  brain.rotation.x=0.1+Math.sin(t*0.0002)*0.03;
  points.material.uniforms.uTime.value=t*0.001;
  points.material.uniforms.uFade.value=1-ss(0.62,1,b)*0.9;
  lines.material.opacity=(0.06+0.12*a)*(1-b);
  glow.material.opacity=(0.35+0.65*a)*(1-b);
  field.material.opacity=0.55*(1-ss(0.7,1,b));
  // pulses
  const inten=ss(0.04,0.55,q)+b;
  const rate=(mobile?4:6)+(mobile?40:85)*inten, cap=(mobile?50:90)+(mobile?60:170)*inten;
  let spawn=rate*dt; while(spawn>0 && pulses.length<cap){ if(Math.random()<spawn){ let i; do{ i=(Math.random()*N)|0; }while(i>=N*0.975 && Math.random()<0.9); pulses.push({i,prev:-1,len:20+(Math.random()*40|0),acc:0,h:Math.random()<0.3?1:0,sp:28+Math.random()*30}); } spawn-=1; }
  const decay=Math.exp(-dt*2.4); for(let i=0;i<N;i++) act[i]*=decay;
  const keep=[];
  for(const p of pulses){
    p.acc+=dt*p.sp;
    while(p.acc>=1 && p.len>0){ p.acc-=1; p.len--;
      let best=-1,bd=-9; const i=p.i;
      for(let k=0;k<K;k++){ const j=nbr[i*K+k]; if(j<0||j===p.prev) continue; let sc=Math.random();
        if(p.prev>=0){ const P=geo.attributes.position.array; const ax=P[i*3]-P[p.prev*3],ay=P[i*3+1]-P[p.prev*3+1],az=P[i*3+2]-P[p.prev*3+2]; const bx=P[j*3]-P[i*3],by=P[j*3+1]-P[i*3+1],bz=P[j*3+2]-P[i*3+2]; sc+=1.4*(ax*bx+ay*by+az*bz)/(Math.hypot(ax,ay,az)*Math.hypot(bx,by,bz)+1e-6); }
        if(sc>bd){bd=sc;best=j;} }
      if(best<0){ p.len=0; break; }
      p.prev=i; p.i=best; act[best]=1; hue[best]=p.h;
    }
    if(p.len>0) keep.push(p);
  }
  pulses=keep;
  geo.attributes.aAct.needsUpdate=true; geo.attributes.aHue.needsUpdate=true;
}
function loop(t){ if(!running||!renderer) return; const dt=Math.min(0.05,(t-last)/1000||0.016); last=t; step(dt,t); renderer.render(scene,camera); requestAnimationFrame(loop); }
B.start=function(){ if(running||!inited||!B.ready) return; running=true; last=performance.now(); requestAnimationFrame(loop); };
B.stop=function(){ running=false; };
B.renderStatic=function(v){ if(!renderer||!B.ready) return; q=v; for(let i=0;i<40;i++) step(0.03,i*30); renderer.render(scene,camera); };
window.Brain=B;
window.dispatchEvent(new Event('brain-ready'));
