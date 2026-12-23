import * as T from './vendor/three.module.js';
import {OrbitControls} from './vendor/OrbitControls.js';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const canvas=$('#world'), view=$('#viewport');
const scene=new T.Scene();
scene.background=new T.Color('#adcfe5'); scene.fog=new T.FogExp2('#adcfe5',0.00095);
let renderer;
try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});}catch(e){$('#loading').innerHTML='<p>此设备未能启动 WebGL。请使用支持 WebGL 的浏览器访问。</p>';throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<760?1.15:1.6));renderer.setSize(view.clientWidth,view.clientHeight,false);renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;renderer.outputColorSpace=T.SRGBColorSpace;
const camera=new T.PerspectiveCamera(49,view.clientWidth/view.clientHeight,.15,4000);
camera.position.set(...(innerWidth<760?[184,142,197]:[154,115,166]));
const controls=new OrbitControls(camera,canvas);
controls.target.set(0,1,-4);controls.enableDamping=true;controls.dampingFactor=.075;controls.minDistance=12;controls.maxDistance=440;controls.maxPolarAngle=Math.PI/2-.035;controls.enablePan=true;
const ambient=new T.HemisphereLight(0xc8e7ff,0x8c9a87,1.55);scene.add(ambient);
const sun=new T.DirectionalLight(0xfff0d9,2.5);sun.position.set(-130,180,90);sun.castShadow=true;sun.shadow.mapSize.set(innerWidth<760?1024:2048,innerWidth<760?1024:2048);sun.shadow.camera.left=-132;sun.shadow.camera.right=132;sun.shadow.camera.top=120;sun.shadow.camera.bottom=-120;sun.shadow.camera.near=5;sun.shadow.camera.far=460;sun.shadow.bias=-.0002;sun.shadow.normalBias=.4;scene.add(sun);scene.add(sun.target);
const stadium=new T.Group(), city=new T.Group(), landscape=new T.Group();scene.add(landscape,city,stadium);
const mat=(c,r=.85,metal=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:metal});
const concrete=mat(0x9b9b95), pale=mat(0xc4c2b8), darkConcrete=mat(0x747e82), darkMetal=mat(0x314459,.55,.35), blue=mat(0x164c93), silver=mat(0xa8b7c0,.47,.5), white=mat(0xf7f7ef), grayRoof=mat(0xa6b3bc,.55,.3), darkRoof=mat(0x3c546b,.65,.25), black=mat(0x162a3b), pitchLine=new T.MeshBasicMaterial({color:0xf9fff3}), railMat=mat(0xbdc6ca,.47,.5);
let seed=1907;const rnd=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};const range=(a,b)=>a+(b-a)*rnd();
const unitBox=new T.BoxGeometry(1,1,1), unitCylinder=new T.CylinderGeometry(1,1,1,7);
function mesh(g,m,x=0,y=0,z=0,parent=stadium,shadow=true){let o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o;}
function box(w,h,d,x,y,z,m,parent=stadium,shadow=true){let o=mesh(unitBox,m,x,y,z,parent,shadow);o.scale.set(w,h,d);return o;}
function bar(a,b,width,material,parent=stadium){const av=new T.Vector3(...a),bv=new T.Vector3(...b),delta=bv.clone().sub(av);let o=mesh(unitCylinder,material,...av.clone().add(bv).multiplyScalar(.5).toArray(),parent,false);o.scale.set(width,delta.length(),width);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return o;}
function flat(w,d,x,z,col,y=.035,parent=stadium){return box(w,.027,d,x,y,z,col,parent,false)}
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);return tx;}
function labelTexture(text, bg='#0c3263',fg='#fff',ratio=4){return canvasTex(512,128,(c,w,h)=>{c.fillStyle=bg;c.fillRect(0,0,w,h);c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';c.font='bold 48px Arial';c.fillText(text,w/2,h/2,w*.94);});}
function sign(text,w,h,x,y,z,rotation=0,bg='#124b8d',fg='#fff',parent=stadium){const m=new T.MeshStandardMaterial({map:labelTexture(text,bg,fg),roughness:.6});let a=mesh(new T.PlaneGeometry(w,h),m,x,y,z,parent,false);a.rotation.y=rotation;return a;}
// Procedural alpine sky: subtle clouds, soft horizon and time-of-day lighting.
const skyUniforms={top:{value:new T.Color(0x76b9e6)},horizon:{value:new T.Color(0xd9eaf2)},cloud:{value:new T.Color(0xf4f7fc)},strength:{value:.65},sunDir:{value:new T.Vector3(-.5,.75,.4).normalize()},sunTint:{value:new T.Color(0xffe9b9)}};
const skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:skyUniforms,vertexShader:`varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform vec3 top,horizon,cloud,sunDir,sunTint;uniform float strength;varying vec3 vDir;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=noise(p)*a;p=p*2.06+vec2(13.1,7.2);a*=.5;}return v;}
void main(){vec3 n=normalize(vDir);float h=max(0.,n.y);vec3 col=mix(horizon,top,pow(h,.65));vec2 uv=n.xz/(.35+h)*4.;float c=smoothstep(.49,.79,fbm(uv+vec2(4.7,1.)));col=mix(col,cloud,c*strength*smoothstep(.01,.28,h));float gl=pow(max(dot(n,sunDir),0.),15.);col+=sunTint*gl*.11*strength;gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
const sky=mesh(new T.SphereGeometry(1800,32,16),skyMat,0,0,0,scene,false);sky.renderOrder=-20;sky.frustumCulled=false;
// Gentle masonry mottling.
function grainTexture(base){return canvasTex(192,192,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<17000;i++){g.fillStyle=rnd()>.5?'rgba(255,255,255,.05)':'rgba(40,45,40,.055)';g.fillRect(rnd()*w,rnd()*h,range(.5,3),range(.5,3));}});}
const stoneTex=grainTexture('#bcb6a9');pale.map=stoneTex;
// Lakeshore and city terrain: the pitch is east-west, the lake lies behind Distinti.
const grass=mat(0x7e9971), road=mat(0x919ba2), land=mat(0x9eab92), walkway=mat(0xbfc0b4);
box(1000,.8,540,0,-.75,185,land,landscape,false);
box(370,.2,245,0,-.27,34,mat(0xb4b8a9),landscape,false);
box(210,.15,175,0,-.13,1,concrete,stadium,false);
box(1000,.4,34,10,-.15,-80,walkway,landscape,false);
box(1000,.1,11,10,.06,-69,road,landscape,false);
box(12,.1,340,100,.03,70,road,city,false);
box(13,.1,350,-104,.03,78,road,city,false);
box(800,.1,12,20,.04,105,road,city,false);
const waterGeometry=new T.PlaneGeometry(1550,1000,75,50);waterGeometry.rotateX(-Math.PI/2);
const waterUniforms={time:{value:0},deep:{value:new T.Color(0x3b7c97)},skyColor:{value:new T.Color(0xc0dcec)},sunColor:{value:new T.Color(0xfff0d4)},sunDirection:{value:new T.Vector3(-.6,.7,.2).normalize()},fogColor:{value:scene.fog.color},fogDensity:{value:scene.fog.density},cameraPosition:{value:camera.position}};
const waterMat=new T.ShaderMaterial({uniforms:waterUniforms,vertexShader:`varying vec3 wp;varying float vFogDepth;void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;vec4 mv=viewMatrix*p;vFogDepth=-mv.z;gl_Position=projectionMatrix*mv;}`,fragmentShader:`uniform float time,fogDensity;uniform vec3 deep,skyColor,sunColor,sunDirection,fogColor;varying vec3 wp;varying float vFogDepth;
void main(){vec2 p=wp.xz;float a=sin(p.x*.52+p.y*.23+time*.85);float b=sin(p.x*.14-p.y*.86-time*.72);float c=sin(p.x*1.83+p.y*1.07+time*.92);float d=cos(p.x*.93-p.y*.45+time*.63);
vec3 n=normalize(vec3(.035*a+.022*c,1.,.036*b+.02*d));vec3 eye=normalize(cameraPosition-wp);float fres=pow(1.-max(dot(n,eye),0.),2.3);float sparkle=pow(max(dot(reflect(-sunDirection,n),eye),0.),90.);vec3 col=mix(deep,skyColor,.025+fres*.21);col+=sunColor*sparkle*.12;col+=(a+b+c+d)*.006;float fog=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);col=mix(col,fogColor,fog*.46);gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
let water=mesh(waterGeometry,waterMat,0,-.56,-610,landscape,false);
const shoreMat=mat(0xbabdb7);
box(1000,.65,2.2,0,-.22,-98,shoreMat,landscape); 
// Layered mountainous landscape, with irregular connected ridgelines rather than simple pyramids.
function mountainRange(z,baseHeight,color,width,depth,amp){
 const nx=144,nz=42,geo=new T.PlaneGeometry(width,depth,nx,nz);geo.rotateX(-Math.PI/2);
 const ps=geo.attributes.position, colors=[];const base=new T.Color(color);
 for(let i=0;i<ps.count;i++){const x=ps.getX(i),zz=ps.getZ(i),edge=Math.sin(Math.PI*(zz/depth+.5));const taper=Math.pow(Math.max(0,Math.sin(Math.PI*(x/width+.5))),.6);
 const ridge=baseHeight+amp*(.48*Math.sin(x*.014+2)+.22*Math.cos(x*.031)+.11*Math.sin(x*.063)+.055*Math.cos(x*.11));const form=Math.pow(Math.max(0,edge),1.04)*taper;const corr=.92+.07*Math.sin(zz*.065+x*.024)+.047*Math.cos(x*.093+zz*.08)+.022*Math.sin(x*.19-zz*.14)+.015*Math.cos(x*.3+zz*.21);
 const y=Math.max(0,ridge*form*corr);ps.setY(i,y);const shade=.80+.16*(.5+.5*Math.sin(x*.13+zz*.2))+.11*(.5+.5*Math.sin(x*.47-zz*.38))+.08*Math.sin(zz*.058);let color=base.clone().multiplyScalar(shade);if(y>baseHeight*.8)color.lerp(new T.Color(0x78917f),.12);colors.push(color.r,color.g,color.b);}
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 let o=mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1}),0,-2,z,landscape,false);return o;
}
mountainRange(-700,235,0x53808a,1350,310,130);
mountainRange(-475,142,0x537b77,760,250,95).position.x=-440;
mountainRange(-495,160,0x426e64,720,270,92).position.x=455;
mountainRange(320,105,0x6f926a,1000,260,66);
// marina, waterside park and monument
const dock=mat(0x989a90), boatHull=mat(0xf6f4e9), boatCabin=mat(0x628ba0);
for(let i=0;i<4;i++){let x=-145-i*16;box(2.1,.4,39,x,-.05,-118,dock,city,false);for(let j=0;j<3;j++){for(let s of [-1,1]){let xx=x+s*4.2,zz=-105-j*10;let b=mesh(new T.CapsuleGeometry(1.4,4.8,2,7),boatHull,xx,.1,zz,city,false);b.rotation.x=Math.PI/2;b.scale.set(.83,.8,.9);box(1.7,.55,2.9,xx,.52,zz,boatCabin,city,false);if(rnd()>.5)bar([xx,.4,zz],[xx,6.4,zz],.025,silver,city);}}}
box(22,.3,2.5,-169,.02,-139,dock,city,false);
const monumentMat=mat(0xe0d8bd);box(12,1.2,11,105,.6,-81,monumentMat,city);box(8,4.6,7.6,105,3.3,-81,pale,city);box(5,20,5.5,105,14,-81,monumentMat,city);box(6.5,1.25,6.5,105,24.2,-81,monumentMat,city);box(2.5,2,2.5,105,25.4,-81,pale,city);
// Distinct landscaped waterfront and pedestrian quay.
const parkMat=mat(0x617e58), pathMat=mat(0xc8c8bc), asphaltMat=mat(0x737b7e), roadStripe=mat(0xbcbdb1), hedgeMat=mat(0x466640);
for(let i=0;i<9;i++){let x=-245+i*60;box(46,.16,12,x,-.01,-84,parkMat,city,false);box(2.5,.17,13,x,.02,-84,pathMat,city,false);}
box(500,.07,8,0,.12,82,asphaltMat,city,false);box(500,.09,2,0,.12,88,pathMat,city,false);
for(let i=-240;i<240;i+=13)box(6,.03,.13,i,.18,82,roadStripe,city,false);
for(let i=-62;i<55;i+=17){for(let j=0;j<5;j++)box(.25,.035,3.8,i+j*.7,.19,78.9,roadStripe,city,false);}
for(let x=-225;x<=225;x+=15){box(1.7,.09,1.7,x,.05,-86,pathMat,city,false);box(2.0,.12,.55,x,.52,-91,mat(0x6c5d48),city,false);}
const carMats=[mat(0xa9b7c1,.3,.3),mat(0x283542,.3,.3),mat(0x91554b,.3,.3),mat(0xeae8df,.3,.3)];const rubber=mat(0x21262c), carGlass=mat(0x536d7e,.25,.3);
for(let x=-180;x<-95;x+=10){let z=76;box(4.4,.58,1.85,x,.52,z,carMats[Math.floor(rnd()*4)],city,false);box(2.45,.55,1.66,x+.15,1.05,z,carGlass,city,false);for(let a of [-1.4,1.4])for(let b of [-.93,.93]){let o=mesh(unitCylinder,rubber,x+a,.3,z+b,city,false);o.rotation.x=Math.PI/2;o.scale.set(.35,.20,.35);}}
// Italian lakeside town blocks and pitched terracotta roofs.
const buildingColors=[0xe0d8bd,0xd3bda7,0xe3d0af,0xc6c6bb,0xdfd5c2,0xd0b9a4,0xbac4bf].map(c=>mat(c));
const roofColors=[0x976d54,0xaf7858,0x896b59,0xb8886d].map(c=>{let m=mat(c);m.side=T.DoubleSide;return m;});
const windowMat=mat(0x4e6a7b,.4,.1), shutterMat=mat(0x748978);
function building(x,z,w,d,h){let m=buildingColors[Math.floor(rnd()*buildingColors.length)],r=roofColors[Math.floor(rnd()*roofColors.length)];box(w,h,d,x,h/2,z,m,city,false);const hw=w*.52,hd=d*.53,rh=Math.min(4,d*.20);const roofGeo=new T.BufferGeometry();roofGeo.setAttribute('position',new T.Float32BufferAttribute([-hw,0,-hd,-hw,0,hd,-hw,rh,0,hw,0,hd,hw,0,-hd,hw,rh,0,-hw,0,-hd,-hw,rh,0,hw,rh,0,-hw,0,-hd,hw,rh,0,hw,0,-hd,-hw,0,hd,hw,0,hd,hw,rh,0,-hw,0,hd,hw,rh,0,-hw,rh,0],3));roofGeo.computeVertexNormals();mesh(roofGeo,r,x,h,z,city,false);
 const floors=Math.floor(h/3.5),cols=Math.max(2,Math.floor(w/3.5));for(let j=0;j<floors;j++){for(let i=0;i<cols;i++){const xx=x-w/2+(i+.5)*w/cols,yy=2+j*3.45;for(let s of [-1,1]){box(1.1,1.7,.08,xx,yy,z+s*(d/2+.06),windowMat,city,false);if(rnd()>.35)box(.25,1.65,.1,xx-.7,yy,z+s*(d/2+.07),shutterMat,city,false);}}}
}
for(let row=0;row<4;row++){for(let col=0;col<12;col++){let x=-184+col*34+range(-4,4),z=128+row*34+range(-4,4);building(x,z,range(15,28),range(14,26),range(8,22));}}
for(let side of [-1,1])for(let row=0;row<5;row++)for(let col=0;col<2;col++){building(side*(130+col*31),-37+row*30,range(16,24),range(16,24),range(8,18));}
const treeTrunk=mat(0x796c53), leaf=[mat(0x3c744c),mat(0x527c48),mat(0x668b55),mat(0x41694e)];
const treeGeo=new T.IcosahedronGeometry(1,1);
function tree(x,z,type=0){let h=range(5.2,9),m=leaf[Math.floor(rnd()*4)];bar([x,0,z],[x,h*.67,z],.17,treeTrunk,city);const o=mesh(treeGeo,m,x,h*.7,z,city,false);o.scale.set(type?1.05:h*.32,type?h*.58:h*.34,type?1.1:h*.31);}
for(let i=0;i<35;i++)tree(-240+i*14,-88, i%5===0);for(let i=0;i<18;i++){tree(-94, -55+i*9,1);tree(93,-50+i*9,1);}for(let i=0;i<36;i++)tree(range(-220,230),range(116,230));for(let i=0;i<25;i++)tree(range(-230,240),-105+range(5,9));
// Pitch and true 105 x 68 m lines
const turfTx=canvasTex(1024,768,(c,w,h)=>{c.fillStyle='#4d8241';c.fillRect(0,0,w,h);for(let i=0;i<14;i++){c.fillStyle=i%2===0?'#628f46':'#52813f';c.fillRect(i*w/14,0,w/14,h);}for(let i=0;i<165000;i++){let x=rnd()*w,y=rnd()*h;c.fillStyle=rnd()>.5?'rgba(240,255,212,.10)':'rgba(11,66,19,.09)';c.fillRect(x,y,1,1);}});
const turfMat=new T.MeshStandardMaterial({map:turfTx,color:0xd7e5c9,roughness:.96});const turf=mesh(new T.PlaneGeometry(112,75),turfMat,0,.045,0,stadium,false);turf.rotation.x=-Math.PI/2;box(112,.2,75,0,-.08,0,mat(0x508541),stadium,false);
function line(x1,z1,x2,z2,w=.14){let len=Math.hypot(x2-x1,z2-z1);let o=flat(len,w,(x1+x2)/2,(z1+z2)/2,pitchLine,.074);o.rotation.y=-Math.atan2(z2-z1,x2-x1);return o;}
const L=52.5,W=34;
line(-L,-W,L,-W);line(-L,W,L,W);line(-L,-W,-L,W);line(L,-W,L,W);line(0,-W,0,W);
function ring(r,x,z,start=0,arc=Math.PI*2){let g=new T.RingGeometry(r-.065,r+.065,64,1,start,arc);g.rotateX(-Math.PI/2);return mesh(g,pitchLine,x,.091,z,stadium,false);}
ring(9.15,0,0);mesh(new T.CircleGeometry(.105,16).rotateX(-Math.PI/2),pitchLine,0,.09,0,stadium,false);
for(let s of [-1,1]){const X=s*L;for(let [dep,half] of [[16.5,20.16],[5.5,9.16]]){line(X,-half,X-s*dep,-half);line(X,half,X-s*dep,half);line(X-s*dep,-half,X-s*dep,half);}mesh(new T.CircleGeometry(.12,12).rotateX(-Math.PI/2),pitchLine,X-s*11,.09,0,stadium,false);ring(9.15,X-s*11,0,s===1?Math.PI*.705:-Math.PI*.295,Math.PI*.59);for(let z of [-W,W])ring(1,X,z,(s===1?Math.PI/2:0)+(z===W?Math.PI:0),Math.PI/2);}
const netMat=new T.LineBasicMaterial({color:0xe1e7e6,transparent:true,opacity:.63});
function goal(s){let x=s*L,x2=s*(L+2),z=3.66;bar([x,0,-z],[x,2.44,-z],.075,white);bar([x,0,z],[x,2.44,z],.075,white);bar([x,2.44,-z],[x,2.44,z],.075,white);bar([x2,.0,-z],[x2,1.7,-z],.04,white);bar([x2,0,z],[x2,1.7,z],.04,white);const a=[];function seg(x,y,z,xx,yy,zz){a.push(x,y,z,xx,yy,zz)}
 for(let zz=-z;zz<=z;zz+=.3){seg(x,2.44,zz,x2,1.7,zz);seg(x2,0,zz,x2,1.7,zz);}
 for(let y=0;y<=1.7;y+=.24)seg(x2,y,-z,x2,y,z);
 for(let i=0;i<=8;i++){const t=i/8;seg(x+(x2-x)*t,2.44-.74*t,-z,x+(x2-x)*t,2.44-.74*t,z);}
 for(let zz of [-z,z])for(let y=.15;y<=2.43;y+=.3)seg(x,y,zz,x2,y/2.44*1.7,zz);
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));stadium.add(new T.LineSegments(g,netMat));}
goal(1);goal(-1);
for(let x of [-L,L])for(let z of [-W,W]){bar([x,0,z],[x,1.55,z],.022,white);box(.45,.37,.025,x+.21,1.36,z,mat(0xf9c749),stadium,false);}
// Low pitch-side perimeter, advertising LED boards, bench and technical areas
const ledTex=canvasTex(1024,128,(c,w,h)=>{c.fillStyle='#0c3d88';c.fillRect(0,0,w,h);c.font='bold 64px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#e4f3ff';c.fillText('FORZA COMO',w/2,h/2);});
const ledMat=new T.MeshStandardMaterial({map:ledTex,emissive:0x173f80,emissiveIntensity:.55,emissiveMap:ledTex,roughness:.65,side:T.FrontSide});
function board(w,x,z,rot){let o=mesh(new T.PlaneGeometry(w,1.05),ledMat,x,.64,z,stadium,false);o.rotation.y=rot;let back=mesh(new T.PlaneGeometry(w,1.05),ledMat,x,.64,z,stadium,false);back.rotation.y=rot+Math.PI;}
for(let s of [-1,1])for(let x=-44;x<=44;x+=11)board(10.8,x,s*38.8,s===1?Math.PI:0);
for(let s of [-1,1])for(let z=-28;z<=28;z+=9.3)board(9.15,s*57.1,z,s===1?-Math.PI/2:Math.PI/2);
const glass=new T.MeshStandardMaterial({color:0xa6cddb,transparent:true,opacity:.38,roughness:.15,side:T.DoubleSide});
for(let x of [-17,17]){box(10.5,.17,2.7,x,.14,40.7,darkConcrete);box(10.5,1.9,.1,x,1.13,42,glass);box(10.5,.15,2.8,x,2.15,40.7,silver);for(let i=0;i<11;i++){box(.49,.27,.55,x-4.5+i*.9,.56,41,darkMetal);box(.47,.52,.13,x-4.5+i*.9,.82,41.3,blue);}}
 // Four architecturally distinct grandstands.
const sectors={
 distinti:{name:'Tribuna Distinti',rows:15,span:114,side:'north',start:42.2,step:.92,rise:.52,label:[0,11.2,-53]},
 coperta:{name:'Tribuna Coperta',rows:17,span:118,side:'south',start:44,step:.94,rise:.60,label:[0,20,54]},
 ovest:{name:'Curva Como Ovest',rows:29,span:85,side:'west',start:57.9,step:.83,rise:.53,label:[-71,18.1,0],spacing:.49},
 est:{name:'Curva Est',rows:15,span:79,side:'east',start:59.3,step:.92,rise:.52,label:[70,11.5,0]}
};
function rowPos(sector,row,t){let d=sector.start+row*sector.step, along=t*sector.span;const y=.65+row*sector.rise;if(sector.side==='north')return [along,y,-d];if(sector.side==='south')return [along,y,d];if(sector.side==='west')return [-d,y,along];return [d+6.2*(1-(t*2)**2),y,along];}
function rotation(sector,t){return sector.side==='north'?0:sector.side==='south'?Math.PI:sector.side==='west'?Math.PI/2:-Math.PI/2+Math.atan(-12.4*t/sector.span*2);}
const seatColors=[new T.Color('#0b51a2'),new T.Color('#2068b3'),new T.Color('#2779c9'),new T.Color('#124c91')];
const letterMask=document.createElement('canvas');letterMask.width=1000;letterMask.height=140;let lc=letterMask.getContext('2d');lc.fillStyle='#000';lc.fillRect(0,0,1000,140);lc.fillStyle='#fff';lc.font='900 136px Arial';lc.textAlign='center';lc.textBaseline='middle';lc.fillText('C O M O',500,73,950);let mask=lc.getImageData(0,0,1000,140).data;lc.fillStyle='#000';lc.fillRect(0,0,1000,140);lc.fillStyle='#fff';lc.font='900 142px Arial';lc.fillText('1 9 0 7',500,73,955);let westMask=lc.getImageData(0,0,1000,140).data;
let seatBase=[],seatBack=[],crowdPositions=[];
const dummy=new T.Object3D();
function seat(sector,row,t,bright){let p=rowPos(sector,row,t),ang=rotation(sector,t);const c=bright?new T.Color('#f7f7f1'):seatColors[Math.floor(rnd()*seatColors.length)];let fx=Math.sin(ang),fz=Math.cos(ang);seatBase.push({p:[p[0]+fx*.05,p[1]+.19,p[2]+fz*.05],ang,c});seatBack.push({p:[p[0]-fx*.21,p[1]+.43,p[2]-fz*.21],ang,c});if(rnd()<.76)crowdPositions.push({p,ang});}
function buildStand(id,sector){const segs=sector.side==='east'?24:1;
 for(let r=0;r<sector.rows;r++){for(let sg=0;sg<segs;sg++){let t=-.5+(sg+.5)/segs,p=rowPos(sector,r,t),angle=rotation(sector,t);let slab=box(sector.span/segs+.025,.45,sector.step+.025,p[0],p[1]-.23,p[2],id==='ovest'?(r%3===0?pale:concrete):r%3===0?pale:concrete,stadium);slab.rotation.y=angle;}
  // Seat positions separated by gaps for stairs and aisles.
  let count=Math.floor(sector.span/(sector.spacing||.57));for(let i=0;i<count;i++){let t=(i+.5)/count-.5;if((Math.abs((i%38)-19)<1.3)||i<2||i>count-3||((id==='coperta'||id==='distinti')&&Math.abs(t)<.013))continue;
  let bright=id==='distinti'&&r>2&&r<14 && mask[(Math.min(139,Math.max(0,Math.floor((13-r)/11*140)))*1000+Math.floor((t+.5)*999))*4]>200;
  if(id==='ovest'&&r>=8&&r<=24&&westMask[(Math.min(139,Math.max(0,Math.floor((24-r)/16*140)))*1000+Math.floor((t+.5)*999))*4]>180)bright=true;
  seat(sector,r,t,bright);}
 }
 // Back retaining wall, segmented on the curved east end.
 for(let sg=0;sg<segs;sg++){let t=-.5+(sg+.5)/segs,p=rowPos(sector,sector.rows-.1,t),angle=rotation(sector,t);let wall=box(sector.span/segs+.04,p[1]+1,.7,p[0],(p[1]+1)/2,p[2],id==='distinti'?pale:darkConcrete,stadium);wall.rotation.y=angle;let wallcap=box(sector.span/segs+.05,.19,.9,p[0],p[1]+1.08,p[2],silver);wallcap.rotation.y=angle;}
 // Front parapet and guard rails with openings
 for(let sg=0;sg<segs;sg++){let t=-.5+(sg+.5)/segs,p=rowPos(sector,-.45,t),ang=rotation(sector,t);let wall=box(sector.span/segs,.53,.34,p[0],.36,p[2],blue);wall.rotation.y=ang;}
 for(let t=-.46;t<=.47;t+=.13){let p=rowPos(sector,sector.rows-.2,t);bar([p[0],p[1]+.8,p[2]],[p[0],p[1]+1.7,p[2]],.035,railMat);}
 for(let sg=0;sg<24;sg++){let a=rowPos(sector,sector.rows-.2,-.5+sg/24),b=rowPos(sector,sector.rows-.2,-.5+(sg+1)/24);bar([a[0],a[1]+1.6,a[2]],[b[0],b[1]+1.6,b[2]],.035,railMat);}
 // rear vertical structural buttresses
 for(let t=-.47;t<.49;t+=.12){let p=rowPos(sector,sector.rows+.5,t),angle=rotation(sector,t);let support=box(1.05,p[1],.85,p[0],p[1]/2,p[2],pale);support.rotation.y=angle;}
 // stair access rails
 for(let t=-.38;t<.46;t+=.19){for(let r=0;r<sector.rows-1;r+=3){const a=rowPos(sector,r,t),b=rowPos(sector,Math.min(sector.rows-1,r+3),t);bar([a[0],a[1]+.85,a[2]],[b[0],b[1]+.85,b[2]],.024,railMat);bar(a,[a[0],a[1]+.85,a[2]],.026,railMat);}}
}
Object.entries(sectors).forEach(([id,s])=>buildStand(id,s));
// New 2026 west stand: concrete end cheeks, repeated structural columns and darker portal recesses.
const west=sectors.ovest;for(let z=-38;z<40;z+=9.6){box(1.15,14.7,1.15,-82.5,7.35,z,pale);box(.18,3.3,6.0,-83,1.95,z+4.2,darkMetal);box(.2,.35,6.3,-83.05,3.7,z+4.2,pale);box(1.0,12.6,.75,-82.7,8.5,z+4.3,darkConcrete);}
for(let i=0;i<west.rows;i++){let a=rowPos(west,i,-.5),b=rowPos(west,i,.5);for(let p of [a,b])box(west.step+.02,Math.max(.65,p[1]),.48,p[0],p[1]/2,p[2],pale);}
sectors.est.seatRange=[0.04,.43];sectors.ospiti={...sectors.est,name:'Curva Ospiti',label:[68,11.5,-22],seatRange:[-.43,-.04]};
sectors.est.label=[68,11.5,22];

function instancedSeats(data,geom){let m=new T.MeshStandardMaterial({color:0xffffff,roughness:.72});let inst=new T.InstancedMesh(geom,m,data.length);for(let i=0;i<data.length;i++){const s=data[i];dummy.position.set(...s.p);dummy.rotation.set(0,s.ang,0);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix);inst.setColorAt(i,s.c);}inst.instanceMatrix.needsUpdate=true;inst.instanceColor.needsUpdate=true;inst.receiveShadow=true;inst.castShadow=false;stadium.add(inst);}
instancedSeats(seatBase,new T.BoxGeometry(.46,.10,.47));instancedSeats(seatBack,new T.BoxGeometry(.45,.42,.09));
// Historical Modernist facade, marble center, tiled glass panels and dark red plaster wings.
const redPlaster=mat(0x914b46);redPlaster.map=grainTexture('#aa645a');
const marble=mat(0xdad7cd);marble.map=grainTexture('#c7c4b9');
const stoneTrim=mat(0xc3beb4), glassBlocks=mat(0x9bb5b5,.32,.15), blackLetter=mat(0x1c2634), entryDoor=mat(0x39484e,.5);
box(122,8.1,5.4,0,4.05,62.2,redPlaster);
box(122,.25,5.7,0,8.2,62.2,stoneTrim);
box(122,.65,5.6,0,.38,62.2,stoneTrim);
for(let side of [-1,1]){for(let i=0;i<6;i++){let x=side*(25+i*6.15);for(let y of [2.2,5.65]){box(4.5,1.6,.22,x,y,64.97,stoneTrim);box(4.15,1.27,.24,x,y,65.10,windowMat);for(let k=-1;k<=1;k++)box(.075,1.27,.055,x+k*1.26,y,65.25,stoneTrim);}}}
box(42,12.3,6.7,0,6.15,64,marble);
box(42.8,.45,7.0,0,12.3,64,stoneTrim);box(42.8,.42,7.0,0,.22,64,stoneTrim);
for(let i=-2;i<=2;i++){let x=i*7.1;box(5.9,6.0,.13,x,7.0,67.4,glassBlocks);for(let k=-3;k<=3;k++)box(.045,5.85,.03,x+k*.79,7.0,67.49,stoneTrim);for(let k=-4;k<=4;k++)box(5.8,.055,.03,x,7+k*.62,67.5,stoneTrim);}
for(let x of [-11,-3.7,3.7,11]){box(1.10,10.9,1.03,x,5.45,67.6,marble);box(1.43,.45,1.4,x,10.75,67.66,stoneTrim);box(1.45,.45,1.5,x,.4,67.65,stoneTrim);}
for(let x of [-7.4,0,7.4]){box(5,3.6,.18,x,1.95,67.48,entryDoor);box(5.6,.35,1.2,x,3.87,67.7,marble);for(let j of [-1,1])box(.32,3.8,.65,x+j*2.72,1.98,67.62,marble);box(.07,3.6,.12,x,1.95,67.63,stoneTrim);}
sign('STADIO G. SINIGAGLIA',32,1.35,0,11.3,67.43,0,'#d2d0c3','#222c31');
for(let x=-18;x<=18;x+=6)box(.04,12.0,.03,x,6.15,67.38,stoneTrim);
for(let y=1;y<12;y+=1.6)box(41.8,.035,.03,0,y,67.38,stoneTrim);
// The eastern wing has its own monumental portal.
box(9.2,6.0,.8,48,3.0,65.37,marble);box(4.6,4.22,.17,48,2.45,65.84,entryDoor);box(5.9,.6,.8,48,5.35,65.82,stoneTrim);for(let dx of [-3.1,3.1])box(.8,5.7,1.0,48+dx,3,65.72,stoneTrim);
let canopy=box(121,.72,20.5,0,15.5,53.6,grayRoof);canopy.rotation.x=-.055;
for(let x=-59;x<=60;x+=4.2){let b=box(.075,.10,20.55,x,15.92,53.6,darkRoof);b.rotation.x=-.055;}
box(121,.65,.42,0,14.82,43.4,darkRoof);box(121,.35,.4,0,16.2,63.8,darkMetal);
for(let x=-55;x<=56;x+=13.9){bar([x,7,61.5],[x,15.5,61.5],.19,darkMetal);bar([x,15.4,61.5],[x,14.88,44],.13,darkMetal);bar([x,10.7,61.5],[x,14.88,44],.08,darkMetal);}
sign('COMO 1907',20,1.15,0,14.64,43.14,Math.PI,'#0f4691','#fff');
for(let xx of [-36,36])sign('SINIGAGLIA',16,1.1,xx,14.63,43.13,Math.PI);
// Distinti lower metal bleacher supports and lakeside façade
for(let x=-55;x<57;x+=5.5){bar([x,.15,-57],[x,7.8,-56],.085,silver);bar([x,.2,-56],[x+4.8,7.7,-56],.055,silver);}
box(112,1.25,.32,0,3.25,-47.1,darkMetal);for(let x=-54;x<=54;x+=9)box(.25,2.1,.27,x,1,-41.7,silver);
sign('TRIBUNA DISTINTI',23,.95,0,9.45,-56.9,Math.PI,'#22568c');
sign('CURVA COMO',20,1.0,-83.45,14.1,0,-Math.PI/2,'#124b8d');
sign('COMO 1907',18,1.0,80.2,10.1,0,Math.PI/2,'#124b8d');
// scoreboard
box(.6,6,13.4,84.5,14,-31,black);sign('COMO  0 : 0  OSPITI',12,3.4,84.12,14,-31,-Math.PI/2,'#122638','#e2f3fd');
bar([84.5,0,-35],[84.5,11,-35],.28,darkMetal);bar([84.5,0,-27],[84.5,11,-27],.28,darkMetal);
// Four distinctive floodlight towers; west side red/white, east silver.
let lamps=[],floods=[];
const lampGlow=new T.MeshStandardMaterial({color:0xe8f4ff,emissive:0xd4ebff,emissiveIntensity:.05,roughness:.2});
function tower(x,z,striped){const top=34.5,leg=1.3;for(let y=0;y<top;y+=3.45){const t=y/top,t2=Math.min(1,(y+3.45)/top),a=leg*(1-.55*t),b=leg*(1-.55*t2),m=striped?(Math.floor(y/3.45)%2===0?mat(0xc34039):white):silver;for(let sx of [-1,1])for(let sz of [-1,1])bar([x+sx*a,y,z+sz*a],[x+sx*b,Math.min(top,y+3.45),z+sz*b],.11,m);for(let s of [-1,1]){bar([x+s*a,y,z-a],[x+s*b,Math.min(top,y+3.45),z+b],.053,m);bar([x-a,y,z+s*a],[x+b,Math.min(top,y+3.45),z+s*b],.053,m);bar([x-a,y,z+s*a],[x+a,y,z+s*a],.06,silver);}}
let rig=new T.Group();stadium.add(rig);rig.position.set(x,top+1,z);rig.rotation.y=Math.atan2(-x,-z);box(9.0,5,.48,0,0,0,darkMetal,rig);for(let j=0;j<5;j++)for(let i=0;i<9;i++){box(.82,.68,.26,-3.9+i*.97,-2+j*.97,.4,lampGlow,rig,false);}
let spot=new T.SpotLight(0xc8e1ff,0,220,Math.PI/4,.75,2);spot.position.set(x,top,z);spot.target.position.set(x*.12,0,z*.1);scene.add(spot,spot.target);floods.push(spot);}
for(let x of [-87,87])for(let z of [-66,66])tower(x,z,x<0);
 // Street lamps and front bollards
for(let x=-83;x<=85;x+=8){bar([x,0,79],[x,1.01,79],.07,silver,city);}
for(let x=-90;x<=90;x+=23){bar([x,0,-91],[x,5,-91],.065,darkMetal,city);box(.7,.16,.27,x,5,-91,white,city,false);}
// Optional simulated matchday, kept separate from the surveyed stadium geometry.
const fans=new T.Group();fans.visible=false;stadium.add(fans);
const fanPalette=[0x174f92,0x2578c6,0xf0f0e9,0x17354d,0x72a6d0,0x225b9e,0x1e2935].map(c=>new T.Color(c));
const skinPalette=[0xd6a783,0xb77e5c,0xe6bd9a,0x9b654c,0xe7c4aa].map(c=>new T.Color(c));
const torsoGeo=new T.CapsuleGeometry(.17,.27,2,6), headGeo=new T.IcosahedronGeometry(.123,1);
const fanBody=new T.InstancedMesh(torsoGeo,new T.MeshStandardMaterial({color:0xffffff,roughness:.9}),crowdPositions.length);
const fanHead=new T.InstancedMesh(headGeo,new T.MeshStandardMaterial({color:0xffffff,roughness:.85}),crowdPositions.length);
for(let i=0;i<crowdPositions.length;i++){let {p,ang}=crowdPositions[i],height=range(.87,1.21),fx=Math.sin(ang),fz=Math.cos(ang);dummy.position.set(p[0]+fx*.09,p[1]+.65*height,p[2]+fz*.09);dummy.rotation.set(0,ang,0);dummy.scale.set(range(.83,1.08),height,1);dummy.updateMatrix();fanBody.setMatrixAt(i,dummy.matrix);fanBody.setColorAt(i,fanPalette[Math.floor(rnd()*fanPalette.length)]);dummy.position.y=p[1]+1.05*height;dummy.scale.set(1,1,1);dummy.updateMatrix();fanHead.setMatrixAt(i,dummy.matrix);fanHead.setColorAt(i,skinPalette[Math.floor(rnd()*skinPalette.length)]);}
fanBody.instanceMatrix.needsUpdate=true;fanHead.instanceMatrix.needsUpdate=true;fanBody.instanceColor.needsUpdate=true;fanHead.instanceColor.needsUpdate=true;fans.add(fanBody,fanHead);
let bannerTheme='blue',matchMode=false,bannerTime=0;
const bannerTx=canvasTex(1024,256,(c,w,h)=>{c.fillStyle='#124a97';c.fillRect(0,0,w,h);});
const bannerMat=new T.MeshStandardMaterial({map:bannerTx,roughness:.9,side:T.DoubleSide});
const bannerGeo=new T.PlaneGeometry(23,4.4,36,8);
const banner=mesh(bannerGeo,bannerMat,-66.2,8.2,0,fans,false);banner.rotation.y=Math.PI/2;
const flagGeo=new T.PlaneGeometry(2.2,1.42,12,6),flagTex=canvasTex(256,160,(c,w,h)=>{c.fillStyle='#12529e';c.fillRect(0,0,w,h);c.fillStyle='#f4faff';c.fillRect(0,h*.42,w,h*.19);c.fillRect(w*.42,0,w*.19,h);});
const flagMat=new T.MeshStandardMaterial({map:flagTex,side:T.DoubleSide,roughness:.92});
const flags=[];for(let i=0;i<9;i++){let z=-34+i*8.5,xx=-63-rnd()*13,r=Math.round((-xx-west.start)/west.step),yy=.65+r*west.rise;bar([xx,yy+.3,z],[xx,yy+3.45,z],.035,silver,fans);let m=mesh(flagGeo.clone(),flagMat,xx,yy+2.7,z-1.1,fans,false);m.rotation.y=Math.PI/2;flags.push(m);}
function paintBanner(){const c=bannerTx.image.getContext('2d'),w=1024,h=256,theme={blue:['#114789','#f4fbff'],white:['#eef6fc','#174e90'],light:['#73b5db','#103e77']}[bannerTheme];c.fillStyle=theme[0];c.fillRect(0,0,w,h);c.fillStyle=theme[1];c.fillRect(0,8,w,9);c.fillRect(0,h-17,w,9);c.textAlign='center';c.textBaseline='middle';c.font='900 98px Arial';c.fillText($('#bannerText').value.trim()||'FORZA COMO 1907',w/2,h/2,966);bannerTx.needsUpdate=true;}
function waveFlags(dt){if(!matchMode)return;bannerTime+=dt;const pos=bannerGeo.attributes.position;for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i);pos.setZ(i,.24*Math.sin(x*.8+bannerTime*2.4)+.08*Math.sin(y*1.9+x*.7+bannerTime*1.6));}pos.needsUpdate=true;for(let k=0;k<flags.length;k++){const g=flags[k].geometry.attributes.position;for(let i=0;i<g.count;i++){let x=g.getX(i),y=g.getY(i);g.setZ(i,(x+1.1)*.15*Math.sin(x*5+y*2+bannerTime*4+k));}g.needsUpdate=true;}}
// Batch repeated architectural elements to keep browser and mobile performance manageable.
function batch(root){for(const child of [...root.children])if(child.isGroup)batch(child);const groups=new Map();for(const o of root.children){if(!o.isMesh||o.isInstancedMesh||!o.geometry||o.material.transparent||Array.isArray(o.material))continue;if(![unitBox,unitCylinder,treeGeo].includes(o.geometry))continue;const key=o.geometry.uuid+'|'+o.material.uuid+'|'+o.castShadow;const list=groups.get(key)||[];list.push(o);groups.set(key,list);}
 for(const list of groups.values()){if(list.length<3)continue;let first=list[0],im=new T.InstancedMesh(first.geometry,first.material,list.length);im.castShadow=first.castShadow;im.receiveShadow=first.receiveShadow;for(let i=0;i<list.length;i++){list[i].updateMatrix();im.setMatrixAt(i,list[i].matrix);}im.instanceMatrix.needsUpdate=true;root.add(im);list.forEach(o=>root.remove(o));}}
batch(stadium);batch(city);batch(landscape);
let mode='orbit',currentSector='distinti',selectedTime='day',yaw=0,pitch=0,isDragging=false,lastX=0,lastY=0,keys=new Set(),floodOn=false;
const clock=new T.Clock();
const screenLabels={};
const allModes=$$('[data-mode]'),hint=$('#hint'),seatControls=$('#seatControls'),positionBadge=$('#positionBadge');
for(const [id,s] of Object.entries(sectors)){let el=document.createElement('button');el.className='stand-label';el.textContent=s.name.toUpperCase();el.addEventListener('click',()=>chooseSector(id));$('#labelsLayer').appendChild(el);screenLabels[id]=el;}
function setPositionBadge(str){positionBadge.textContent=str;positionBadge.hidden=!str;}
function selectMode(next){mode=next;$('#experience').classList.toggle('walking',next==='walk');if(next==='walk'&&innerWidth<760){$('#panelContent').hidden=true;$('#panelToggle').textContent='+';}allModes.forEach(b=>b.classList.toggle('active',b.dataset.mode===next));controls.enabled=next==='orbit';$('#walkControls').hidden=next!=='walk';seatControls.hidden=next!=='seat';$('#labelsLayer').style.display=next==='orbit'&&$('#labels').checked?'block':'none';if(next==='orbit'){hint.textContent='拖拽旋转 · 双指 / 滚轮缩放';setPositionBadge('');camera.fov=view.clientWidth/view.clientHeight<.9?73:49;camera.updateProjectionMatrix();}else if(next==='seat'){hint.textContent='拖拽环顾 · 选择看台及座位';camera.fov=view.clientWidth/view.clientHeight<.9?87:75;camera.updateProjectionMatrix();}else{hint.textContent='WASD / 方向键 · 拖拽环顾';camera.fov=78;camera.updateProjectionMatrix();}}
function placeCamera(p,target){camera.position.set(...p);const a=new T.Vector3(...target).sub(camera.position);yaw=Math.atan2(-a.x,-a.z);pitch=Math.atan2(a.y,Math.hypot(a.x,a.z));camera.rotation.set(pitch,yaw,0,'YXZ');}
const presets={aerial:{p:innerWidth<760?[184,142,197]:[154,115,166],t:[0,1,-5]},pitch:{p:[-15,10,22],t:[0,2,-8]},lake:{p:[103,69,-156],t:[0,3,-4]},entrance:{p:[36,9,105],t:[0,6,65]}};
let transition=null;
function goView(view){selectMode('orbit');$$('[data-view]').forEach(b=>b.classList.toggle('selected',b.dataset.view===view));const p=presets[view];transition={from:camera.position.clone(),to:new T.Vector3(...p.p),tf:controls.target.clone(),tt:new T.Vector3(...p.t),start:performance.now(),duration:700};controls.enabled=false;$$('.zone').forEach(e=>e.classList.remove('current'));}
function updateSeat(){let s=sectors[currentSector];let r=Number($('#row').value)-1, f=Number($('#seat').value)/100,t=s.seatRange?T.MathUtils.lerp(s.seatRange[0],s.seatRange[1],f):(f-.5)*.86;const p=rowPos(s,r,t),ang=rotation(s,t);placeCamera([p[0]+Math.sin(ang)*.16,p[1]+1.48,p[2]+Math.cos(ang)*.16],[0,.9,0]);$('#rowValue').textContent=r+1;let n=+$('#seat').value;$('#seatValue').textContent=n<34?'左侧':n>66?'右侧':'中部';setPositionBadge(s.name+' · 第 '+(r+1)+' 排 · '+$('#seatValue').textContent);}
function chooseSector(id){currentSector=id;transition=null;selectMode('seat');let s=sectors[id];$('#mapBody').hidden=false;$('#mapToggle').textContent='−';$('#sectorName').textContent=s.name;$('#sectorDetail').textContent={distinti:'临湖侧 · 无顶棚',coperta:'南侧历史主看台 · 有顶棚',ovest:'2026 年重建 · 约 16 米高',est:'东侧弧形看台',ospiti:'东侧北部 · 客队区域'}[id];$('#row').max=s.rows;$('#row').value=Math.min(+$('#row').value,s.rows);$$('.zone').forEach(b=>b.classList.toggle('current',b.dataset.sector===id));updateSeat();}
function enterWalk(){transition=null;selectMode('walk');placeCamera([0,1.78,10],[-40,1.75,-10]);setPositionBadge('自由漫游 · 场内');$$('.zone').forEach(e=>e.classList.remove('current'));}
allModes.forEach(b=>b.addEventListener('click',()=>{if(b.dataset.mode==='orbit')goView('aerial');else if(b.dataset.mode==='seat')chooseSector(currentSector);else enterWalk();}));
$$('[data-view]').forEach(b=>b.addEventListener('click',()=>goView(b.dataset.view)));
$$('[data-sector]').forEach(b=>b.addEventListener('click',()=>chooseSector(b.dataset.sector)));
$('#row').addEventListener('input',updateSeat);$('#seat').addEventListener('input',updateSeat);
canvas.addEventListener('pointerdown',e=>{if(mode==='orbit')return;isDragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(mode==='orbit'||!isDragging)return;yaw-=(e.clientX-lastX)*.0045;pitch-= (e.clientY-lastY)*.0045;pitch=T.MathUtils.clamp(pitch,-1.35,1.35);camera.rotation.set(pitch,yaw,0,'YXZ');lastX=e.clientX;lastY=e.clientY;});
canvas.addEventListener('pointerup',()=>isDragging=false);canvas.addEventListener('pointercancel',()=>isDragging=false);
const keyMap={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'};
window.addEventListener('keydown',e=>{if(mode!=='walk'||['INPUT','TEXTAREA'].includes(document.activeElement.tagName))return;const k=keyMap[e.key.toLowerCase()]||e.key.toLowerCase();if(['w','a','s','d'].includes(k)){e.preventDefault();keys.add(k);}});
window.addEventListener('keyup',e=>keys.delete(keyMap[e.key.toLowerCase()]||e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());
$$('[data-key]').forEach(b=>{const k=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(k);});['pointerup','pointercancel','lostpointercapture'].forEach(t=>b.addEventListener(t,()=>keys.delete(k)));});
function updateWalk(dt){if(mode!=='walk')return;const direction=new T.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),right=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw));const delta=new T.Vector3();if(keys.has('w'))delta.add(direction);if(keys.has('s'))delta.sub(direction);if(keys.has('d'))delta.add(right);if(keys.has('a'))delta.sub(right);if(delta.lengthSq()>0){delta.normalize().multiplyScalar(dt*9.5);camera.position.add(delta);camera.position.x=T.MathUtils.clamp(camera.position.x,-55.5,55.5);camera.position.z=T.MathUtils.clamp(camera.position.z,-37.5,37.5);}}
function setFlood(on){floodOn=on;$('#lights').checked=on;lampGlow.emissiveIntensity=on?2.8:.04;floods.forEach(s=>s.intensity=on?17000:0);}
function setSky(top,horizon,cloud,strength,deep,reflection,sunColor){skyUniforms.top.value.set(top);skyUniforms.horizon.value.set(horizon);skyUniforms.cloud.value.set(cloud);skyUniforms.strength.value=strength;skyUniforms.sunDir.value.copy(sun.position).normalize();waterUniforms.deep.value.set(deep);waterUniforms.skyColor.value.set(reflection);waterUniforms.sunColor.value.set(sunColor);waterUniforms.sunDirection.value.copy(sun.position).normalize();renderer.shadowMap.needsUpdate=true;}
function timeOfDay(t){selectedTime=t;$$('[data-time]').forEach(b=>b.classList.toggle('selected',b.dataset.time===t));if(t==='day'){scene.background.set(0xadd0e5);scene.fog.color.set(0xadd0e5);ambient.color.set(0xc8e7ff);ambient.groundColor.set(0x8c9a87);ambient.intensity=1.55;sun.color.set(0xfff0d9);sun.intensity=2.5;sun.position.set(-130,180,90);renderer.toneMappingExposure=1.2;setSky(0x76b9e6,0xd9eaf2,0xf4f7fc,.65,0x236987,0x8fbcd3,0xfff0d4);setFlood(false);}else if(t==='sunset'){scene.background.set(0xf4b68c);scene.fog.color.set(0xf1bf99);ambient.color.set(0xe8c8d5);ambient.groundColor.set(0x716267);ambient.intensity=1.45;sun.color.set(0xffb477);sun.intensity=2.9;sun.position.set(-185,48,-125);renderer.toneMappingExposure=1.15;setSky(0x5b7baf,0xf4ba9c,0xffd7c2,.47,0x426b89,0xf0b9a1,0xffb477);setFlood(true);}else{scene.background.set(0x18354e);scene.fog.color.set(0x18354e);ambient.color.set(0x8baecc);ambient.groundColor.set(0x435568);ambient.intensity=.75;sun.color.set(0x789cd3);sun.intensity=.30;sun.position.set(-90,130,40);renderer.toneMappingExposure=1.05;setSky(0x081c35,0x233e56,0x4e6887,.12,0x17394d,0x314e65,0x91bbe0);setFlood(true);}}
$$('[data-time]').forEach(b=>b.addEventListener('click',()=>timeOfDay(b.dataset.time)));
$('#lights').addEventListener('change',e=>setFlood(e.target.checked));$('#labels').addEventListener('change',e=>$('#labelsLayer').style.display=e.target.checked&&mode==='orbit'?'block':'none');$('#city').addEventListener('change',e=>city.visible=e.target.checked);
function applyLed(){let text=$('#ledText').value.trim()||'FORZA COMO';let c=ledTex.image.getContext('2d');c.fillStyle='#0c3d88';c.fillRect(0,0,1024,128);c.fillStyle='#e4f3ff';c.textAlign='center';c.textBaseline='middle';c.font='bold 64px Arial';c.fillText(text,512,64,980);ledTex.needsUpdate=true;}
$('#applyLed').addEventListener('click',applyLed);$('#ledText').addEventListener('keydown',e=>{if(e.key==='Enter')applyLed();});
function toggleMatch(){matchMode=!matchMode;fans.visible=matchMode;$('#matchday').classList.toggle('active',matchMode);$('#matchday').setAttribute('aria-pressed',String(matchMode));$('#matchBadge').hidden=!matchMode;$('#matchSettings').hidden=!matchMode;banner.visible=$('#showBanner').checked;if(matchMode){paintBanner();$('#fanBody').hidden=false;$('#fanToggle').textContent='−';}}
$('#matchday').addEventListener('click',toggleMatch);$('#fanToggle').addEventListener('click',()=>{let el=$('#fanBody');el.hidden=!el.hidden;$('#fanToggle').textContent=el.hidden?'+':'−';});
$('#showBanner').addEventListener('change',e=>banner.visible=e.target.checked);$('#applyBanner').addEventListener('click',paintBanner);$('#bannerText').addEventListener('keydown',e=>{if(e.key==='Enter')paintBanner();});$$('[data-banner-color]').forEach(btn=>btn.addEventListener('click',()=>{bannerTheme=btn.dataset.bannerColor;$$('[data-banner-color]').forEach(b=>b.classList.toggle('selected',b===btn));paintBanner();}));
function notifyToast(text){const el=$('#toast');el.hidden=false;el.textContent=text;clearTimeout(notifyToast.timeout);notifyToast.timeout=setTimeout(()=>el.hidden=true,2600);}
$('#capture').addEventListener('click',()=>{renderer.render(scene,camera);canvas.toBlob(blob=>{if(!blob){notifyToast('当前设备无法保存图像');return;}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Sinigaglia-'+selectedTime+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);notifyToast('已生成当前视角图片');},'image/png');});
function zoom(f){if(mode==='orbit'){transition=null;controls.enabled=true;const d=camera.position.clone().sub(controls.target);d.setLength(T.MathUtils.clamp(d.length()*f,12,440));camera.position.copy(controls.target).add(d);}else{camera.fov=T.MathUtils.clamp(camera.fov*f,40,95);camera.updateProjectionMatrix();}}
$('#zoomIn').addEventListener('click',()=>zoom(.83));$('#zoomOut').addEventListener('click',()=>zoom(1.2));$('#reset').addEventListener('click',()=>goView('aerial'));
$('#panelToggle').addEventListener('click',()=>{let c=$('#panelContent');c.hidden=!c.hidden;$('#panelToggle').textContent=c.hidden?'+':'−';});
if(innerWidth<=760){$('#panelContent').hidden=true;$('#panelToggle').textContent='+';}
$('#mapToggle').addEventListener('click',()=>{let el=$('#mapBody');el.hidden=!el.hidden;$('#mapToggle').textContent=el.hidden?'+':'−';});
$('#fullscreen').addEventListener('click',async()=>{try{if(!document.fullscreenElement){await $('#experience').requestFullscreen();}else await document.exitFullscreen();}catch{}});$('#about').addEventListener('click',()=>$('#aboutDialog').showModal());$('#closeAbout').addEventListener('click',()=>$('#aboutDialog').close());$('#aboutDialog').addEventListener('click',e=>{if(e.target===$('#aboutDialog'))$('#aboutDialog').close();});
function resize(){const w=view.clientWidth,h=view.clientHeight;camera.aspect=w/h;camera.fov=mode==='orbit'?(camera.aspect<.9?73:49):(camera.aspect<.9?87:75);camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
new ResizeObserver(resize).observe(view);
function updateLabels(){
 if(mode!=='orbit'||!$('#labels').checked)return;for(let [id,s] of Object.entries(sectors)){const v=new T.Vector3(...s.label).project(camera), el=screenLabels[id];const visible=v.z>-1&&v.z<1&&Math.abs(v.x)<.95&&Math.abs(v.y)<.92;el.style.display=visible?'block':'none';if(visible){el.style.left=(v.x*.5+.5)*view.clientWidth+'px';el.style.top=(-v.y*.5+.5)*view.clientHeight+'px';}}
}
function updateMap(){const x=T.MathUtils.clamp(camera.position.x,-91,91),z=T.MathUtils.clamp(camera.position.z,-75,75);let d=$('#mapDot');d.style.left=(50+x/200*84)+'%';d.style.top=(55+z/155*73)+'%';}
let lastDraw=0;function animate(now=0){requestAnimationFrame(animate);if(now-lastDraw<(innerWidth<760?32:22))return;lastDraw=now;const dt=Math.min(clock.getDelta(),.075);waterUniforms.time.value+=dt;waveFlags(dt);if(transition){let p=Math.min((performance.now()-transition.start)/transition.duration,1),e=p*p*(3-2*p);camera.position.lerpVectors(transition.from,transition.to,e);controls.target.lerpVectors(transition.tf,transition.tt,e);camera.lookAt(controls.target);if(p===1){transition=null;controls.enabled=true;controls.update();}}else if(mode==='orbit')controls.update();updateWalk(dt);updateLabels();updateMap();renderer.render(scene,camera);}
setSky(0x76b9e6,0xd9eaf2,0xf4f7fc,.65,0x236987,0x8fbcd3,0xfff0d4);resize();controls.update();setTimeout(()=>{$('#loading').style.display='none';},300);animate();
