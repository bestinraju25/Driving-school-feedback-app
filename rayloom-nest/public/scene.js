// The 3D cloth and scroll depth. startScene(slides) gets one slide per print: {cloth, img, rgb}; slide 0 is the opening view.
window.startScene=slides=>{
const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const story=$('story'),stage=$('stage'),panels=[...document.querySelectorAll('.panel')],bar=document.querySelector('#bar i'),cards=[...document.querySelectorAll('.card')];
const COL=slides.map(s=>s.rgb),N=slides.length-1,DRAWN={stripe:0,berry:1,forest:2};
// --- 3D cloth
let gl=null;
function motif(c,k,s){ // drawn around 0,0 at size s
 c.save();c.scale(s,s);c.lineCap=c.lineJoin='round';c.fillStyle=c.strokeStyle={heart:'#a3202e',berry:'#a3172a',tree:'#1f5a3a',deer:'#b8242b',flake:'#c4585c',gflake:'#4f8266',leaf:'#c6c9ca'}[k];
 if(k=='heart'){c.beginPath();c.moveTo(0,.45);c.bezierCurveTo(-.85,-.1,-.4,-.65,0,-.25);c.bezierCurveTo(.4,-.65,.85,-.1,0,.45);c.fill()}
 if(k=='berry'){c.beginPath();c.arc(0,0,.4,0,7);c.fill();c.fillStyle='#e0808a';c.beginPath();c.arc(-.12,-.13,.1,0,7);c.fill()}
 if(k=='tree'){for(let i=0;i<4;i++){const w=.2+i*.11,y=-.5+i*.23;c.beginPath();c.moveTo(0,y-.12);c.lineTo(w,y+.24);c.lineTo(-w,y+.24);c.fill()}c.fillRect(-.06,.4,.12,.18)}
 if(k.endsWith('flake')){c.lineWidth=.08;for(let i=0;i<6;i++){c.rotate(Math.PI/3);c.beginPath();c.moveTo(0,0);c.lineTo(0,.46);c.moveTo(-.13,.4);c.lineTo(0,.26);c.lineTo(.13,.4);c.stroke()}}
 if(k=='deer'){c.beginPath();c.ellipse(-.02,.05,.3,.14,-.18,0,7);c.fill();c.lineWidth=.13;c.beginPath();c.moveTo(.2,0);c.lineTo(.33,-.24);c.stroke();c.beginPath();c.ellipse(.41,-.27,.13,.07,.3,0,7);c.fill();c.lineWidth=.055;c.beginPath();
  for(const l of [[.18,.1,.38,.2,.3,.36],[.12,.12,.27,.3,.16,.42],[-.24,.12,-.38,.26,-.52,.3],[-.18,.14,-.26,.34,-.42,.42],[-.3,.04,-.38,-.04,-.36,-.08]]){c.moveTo(l[0],l[1]);c.lineTo(l[2],l[3]);c.lineTo(l[4],l[5])}c.stroke();
  c.lineWidth=.035;c.beginPath();for(const l of [[.33,-.3,.26,-.46,.32,-.6],[.29,-.42,.17,-.46,.14,-.56],[.36,-.31,.42,-.46,.5,-.54],[.4,-.43,.36,-.52,.4,-.6]]){c.moveTo(l[0],l[1]);c.lineTo(l[2],l[3]);c.lineTo(l[4],l[5])}c.stroke()}
 if(k=='leaf'){c.beginPath();c.moveTo(0,-.55);for(const p of [[.02,-.4,.2,-.42],[.1,-.26,.4,-.2],[.16,-.08,.42,.08],[.14,.1,.28,.32],[.1,.26,0,.42],[-.1,.26,-.28,.32],[-.14,.1,-.42,.08],[-.16,-.08,-.4,-.2],[-.1,-.26,-.2,-.42],[-.02,-.4,0,-.55]])c.quadraticCurveTo(p[0],p[1],p[2],p[3]);c.fill();c.lineWidth=.018;c.strokeStyle='#eceeee';c.beginPath();c.moveTo(0,-.42);c.lineTo(0,.4);for(const y of[-.2,.05,.25]){c.moveTo(-.2,y-.06);c.lineTo(0,y+.08);c.lineTo(.2,y-.06)}c.stroke()}
 c.restore()}
function canvas(w,h,f){const e=document.createElement('canvas');e.width=w;e.height=h;f(e.getContext('2d'));const t=new THREE.CanvasTexture(e);t.anisotropy=4;return t}
const at=(c,k,x,y,s,r=0)=>{c.save();c.translate(x,y);c.rotate(r);motif(c,k,s);c.restore()};
function prints(){return [
 canvas(1024,1280,c=>{c.fillStyle='#f7f4f1';c.fillRect(0,0,1024,1280);for(let x=0;x<1024;x+=128){c.fillStyle='#d9929c';c.fillRect(x+6,0,44,1280);c.fillStyle='#a83545';for(const d of[6,24,44])c.fillRect(x+d,0,5,1280);c.fillStyle='#d5cfd0';for(let y=0;y<1280;y+=16)c.fillRect(x+88,y,3,7);for(let y=0;y<1280;y+=128)at(c,'heart',x+89,y+(x/128%2?96:32),36)}}),
 canvas(1024,1280,c=>{c.fillStyle='#eff0f0';c.fillRect(0,0,1024,1280);let n=0;for(let y=0;y<1400;y+=140)for(let x=0;x<1150;x+=170){n++;c.globalAlpha=.5+n%3*.2;at(c,'leaf',x+(y/140%2)*85,y,205,n*2.4)}c.globalAlpha=1;for(let y=90,r=0;y<1280;y+=165,r++)for(let x=80;x<1024;x+=240)at(c,'berry',x+(r%2)*120,y+x%37,44)}),
 canvas(1024,1280,c=>{c.fillStyle='#faf6ee';c.fillRect(0,0,1024,1280);for(let r=0;r<7;r++)for(let i=0;i<6;i++){const x=i*205+(r%2)*102,y=95+r*183,k=(i+r*2)%2?'tree':'deer';at(c,k,x,y,k=='tree'?165:185);at(c,(i+r)%2?'flake':'gflake',x+102,y+(r%2?14:-14),62)}})]}
function setup(){
 const r=new THREE.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(Math.min(devicePixelRatio||1,1.75));$('still').replaceWith(r.domElement);
 const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(35,1,.1,50);cam.position.z=9;
 const P=prints(),photo=src=>{const t=canvas(1024,1280,c=>{c.fillStyle='#e9e6df';c.fillRect(0,0,1024,1280)}),im=new Image;im.onload=()=>{const k=Math.max(1024/im.width,1280/im.height),w=im.width*k,h=im.height*k;t.image.getContext('2d').drawImage(im,(1024-w)/2,(1280-h)/2,w,h);t.needsUpdate=true};im.src=src;return t},maps=slides.map(s=>P[DRAWN[s.cloth]]||photo(s.img)),u={t:{value:0},amp:{value:1},map:{value:maps[0]}};
 const cloth=new THREE.Mesh(new THREE.PlaneGeometry(3.4,4.25,80,100),new THREE.ShaderMaterial({uniforms:u,side:THREE.DoubleSide,
 vertexShader:`uniform float t,amp;varying vec2 q;varying vec3 n;varying float h;
 vec3 f(vec2 p){float e=smoothstep(2.3,-2.3,p.y);float z=sin(p.x*2.3+p.y*.7+t)*.17*(.35+e)+sin(p.x*5.1-p.y*1.3-t*.8)*.05*(.3+e)+sin(p.y*2.-t*1.2+p.x)*.11*e;
 float c=max(0.,(p.x-p.y)*.7071-1.75);z=z*amp+c*c*.95;return vec3(p.x-c*c*.3+sin(p.y*1.5+t*.7)*.05*amp,p.y+c*c*.3,z);}
 void main(){q=uv;vec2 p=position.xy;vec3 a=f(p),b=f(p+vec2(.02,0.)),c=f(p+vec2(0.,.02));n=normalMatrix*normalize(cross(b-a,c-a));h=a.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(a,1.);}`,
 fragmentShader:`uniform sampler2D map;varying vec2 q;varying vec3 n;varying float h;
 void main(){vec3 m=normalize(n);bool fr=gl_FrontFacing;if(!fr)m=-m;vec3 c=fr?texture2D(map,q).rgb:vec3(.66,.09,.12);
 vec2 e=min(q,1.-q);if(fr&&min(e.x*3.4,e.y*4.25)<.055)c=vec3(.62,.09,.12);
 float d=max(0.,dot(m,normalize(vec3(-.55,.6,.75))));float w=.985+.015*sin(q.x*900.)*sin(q.y*1100.);
 c*=(.42+.66*d+h*.1)*w;c+=pow(1.-max(0.,m.z),3.)*.12;gl_FragColor=vec4(c,1.);}`}));
 const rig=new THREE.Group();rig.add(cloth);sc.add(rig);
 const kinds=slides.map(s=>({stripe:'heart',berry:'berry',forest:'flake'})[s.cloth]||'leaf'),groups=kinds.map((k,g)=>{const mat=new THREE.MeshBasicMaterial({map:canvas(128,128,c=>{at(c,k,64,64,118);if(k!='berry'){c.globalCompositeOperation='source-in';c.fillStyle=({heart:'#ffb9bf',leaf:'#dfe6cf'})[k]||'#fff';c.fillRect(0,0,128,128)}}),transparent:true,side:THREE.DoubleSide,depthWrite:false}),G=new THREE.Group();
  for(let i=0;i<22;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),mat),a=i*2.4+g,z=-4+(i*37%22)/22*8.5;m.userData={x:Math.cos(a)*(1.6+i%5*.55),y:((i*53%22)/22-.5)*9,z,s:.13+i%4*.05,k:i};G.add(m)}sc.add(G);return G});
 let W=0,H=0,px=0,py=0,tx=0,ty=0;addEventListener('pointermove',e=>{tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5},{passive:true});
 const size=()=>{W=stage.clientWidth;H=stage.clientHeight;r.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix()};size();const ro=new ResizeObserver(size);ro.observe(stage);
 gl=(q,time)=>{px+=(tx-px)*.06;py+=(ty-py)*.06;const i=Math.min(N,Math.floor(q)),f=i>=N?0:ss(.18,.82,q-i),slim=W/H<.95,turn=Math.sin(f*Math.PI);
  u.t.value=calm?1:time*.0011+q*2;u.amp.value=1+turn*.9;u.map.value=maps[f>.5?i+1:i];
  const vw=2*9*Math.tan(17.5*Math.PI/180)*W/H;
  rig.position.set(slim?0:vw*.23,(slim?.88:-.22)+turn*.15,-turn*1.3);rig.scale.setScalar(slim?Math.min(.8,vw*.8/3.4):Math.min(1,vw*.39/3.4));
  rig.rotation.set(-.16+py*.25,(slim?-.22:-.42)+px*.5+f*Math.PI*2,.1+turn*.16);
  cam.position.x=px*.5;cam.position.y=-py*.4;
  groups.forEach((G,g)=>{const w=ss(.62,.25,Math.abs(q-g));G.visible=w>.01;if(G.visible)G.children.forEach(m=>{const d=m.userData;let y=d.y+q*3.2-g*3.2+(calm?0:time*.00012);y=((y+4.5)%9+9)%9-4.5;m.position.set(d.x*(slim?.55:1.25)+(slim?0:vw*.12),y,d.z);m.scale.setScalar(d.s*w);m.rotation.set(d.k+(calm?0:time*.0004),d.k*2+q*2,d.k)})});
  r.render(sc,cam)}
}
try{setup()}catch(e){gl=null}
// --- scroll depth
let rise=[];const deep=[...document.querySelectorAll('[data-s]')];let tops=new Map(),vh=innerHeight,run=1,ly=-1;
const top=e=>{let y=0;while(e){y+=e.offsetTop;e=e.offsetParent}return y};
function measure(){vh=innerHeight;run=Math.max(1,story.offsetHeight-stage.offsetHeight);rise=[...document.querySelectorAll('.rise')];ly=-1;for(const e of[...rise,...deep])tops.set(e,[top(e),e.offsetHeight])}
addEventListener('items',measure);const mo=new ResizeObserver(measure);mo.observe(document.body);measure();
let q=clamp(scrollY/run)*N,last=-1;
function frame(time){requestAnimationFrame(frame);const y=scrollY,goal=clamp((y/run-.04)/.9)*N;q+=(goal-q)*(calm?1:.13);if(Math.abs(goal-q)<.0005)q=goal;
 if(y<story.offsetHeight){
  if(gl&&!(calm&&q===last&&time>3000))gl(q,time);
  if(q!==last){const i=Math.max(0,Math.min(N-1,Math.floor(q))),k=ss(.25,.75,q-i);stage.style.background=`rgb(${COL[i].map((c,j)=>Math.round(c+((COL[i+1]||COL[i])[j]-c)*k))})`;bar.style.transform=`scaleY(${N?q/N:0})`;
   panels.forEach((p,j)=>{const d=q-j,o=clamp(1-(Math.abs(d)-.18)/.2);p.style.visibility=o>.02?'visible':'hidden';p.style.opacity=o;p.style.transform=calm?'none':`translate3d(0,${-d*46}vh,${-Math.abs(d)*320}px) rotateX(${d*55}deg)`})}
  last=q}
 if(y!==ly&&!calm){ly=y;
  for(const e of rise){const[t]=tops.get(e);e.style.setProperty('--p',clamp((t-y-vh*.5)/(vh*.55)).toFixed(3))}
  for(const e of[...deep,...rise]){const[t,h]=tops.get(e);e.style.setProperty('--s',clamp((t+h/2-y-vh/2)/vh,-1,1).toFixed(3))}
  cards.forEach((c,i)=>{const n=cards[i+1];if(n)c.style.setProperty('--o',clamp(1-(n.getBoundingClientRect().top-c.getBoundingClientRect().top)/c.offsetHeight).toFixed(3))})}
}
requestAnimationFrame(frame);
if(!calm&&matchMedia('(hover:hover)').matches)for(const t of document.querySelectorAll('.tile')){t.onpointermove=e=>{const b=t.getBoundingClientRect();t.style.setProperty('--ry',((e.clientX-b.left)/b.width-.5)*18+'deg');t.style.setProperty('--rx',(.5-(e.clientY-b.top)/b.height)*18+'deg')};t.onpointerleave=()=>{t.style.setProperty('--rx','0deg');t.style.setProperty('--ry','0deg')}}
};
