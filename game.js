import * as THREE from 'three';

const $=s=>document.querySelector(s), game=$('#game'), scene=new THREE.Scene();
scene.background=new THREE.Color(0x9a8f82); scene.fog=new THREE.FogExp2(0x9b8a78,.0019);
const camera=new THREE.PerspectiveCamera(54,innerWidth/innerHeight,.1,1500);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;game.appendChild(renderer.domElement);
const hemi=new THREE.HemisphereLight(0xc3d9ee,0x423b32,2.1);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffd5a0,3.2);sun.position.set(-110,170,75);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-230;sun.shadow.camera.right=230;sun.shadow.camera.top=230;sun.shadow.camera.bottom=-230;sun.shadow.bias=-.0003;scene.add(sun);
const fill=new THREE.DirectionalLight(0x9dbbd1,.8);fill.position.set(100,50,-100);scene.add(fill);
const mat=(color,rough=.8,metal=0)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
const asphalt=mat(0x252b2e,.92), concrete=mat(0xaaa79c,.95), curbmat=mat(0x766f64), grassmat=mat(0x627254), glass=mat(0x52717b,.22,.52), darkglass=mat(0x283b45,.18,.4), gold=mat(0xd0ad66,.42,.55);
const world=new THREE.Group();scene.add(world);const colliders=[];const vehicles=[], people=[], props=[];
function box(parent,w,h,d,m,x,y,z,opts={}){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=opts.cast!==false;o.receiveShadow=true;parent.add(o);return o}
function sphere(parent,r,m,x,y,z,sx=1,sy=1,sz=1){const o=new THREE.Mesh(new THREE.SphereGeometry(r,16,12),m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
function cylinder(parent,r1,r2,h,m,x,y,z,seg=12){const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,seg),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
function plane(parent,w,d,m,x,y,z){const o=new THREE.Mesh(new THREE.PlaneGeometry(w,d),m);o.rotation.x=-Math.PI/2;o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);return o}
// Soft asphalt grain and lane paint texture
function asphaltTexture(){const c=document.createElement('canvas');c.width=512;c.height=512;const x=c.getContext('2d');x.fillStyle='#252a2d';x.fillRect(0,0,512,512);for(let i=0;i<6800;i++){const a=Math.random()*.16;x.fillStyle=`rgba(${Math.random()<.6?180:15},${Math.random()<.6?180:18},${Math.random()<.6?180:20},${a})`;x.fillRect(Math.random()*512,Math.random()*512,Math.random()*2+1,Math.random()*2+1)}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3);t.colorSpace=THREE.SRGBColorSpace;return t}
asphalt.map=asphaltTexture(); asphalt.needsUpdate=true;
plane(world,1100,1100,mat(0x4c554b),0,-.24,0);
// Coastal water and pale sand: western boardwalk
const water=plane(world,230,1100,new THREE.MeshPhysicalMaterial({color:0x256579,roughness:.22,metalness:.18,clearcoat:.65,clearcoatRoughness:.2}),-425,-.15,0);water.material.side=THREE.DoubleSide;
plane(world,105,1100,mat(0xc6aa7f),-257,-.13,0);plane(world,14,1100,mat(0xd2c5a6),-198,-.11,0);
// Streets on a city grid, with painted edges and broken center dashes
const roadXs=[],roadZs=[];for(let i=-3;i<=3;i++){roadXs.push(i*78);roadZs.push(i*78)}
for(const x of roadXs){plane(world,17,620,asphalt,x,-.1,0);plane(world,1,620,curbmat,x-9,-.03,0);plane(world,1,620,curbmat,x+9,-.03,0);for(let z=-300;z<300;z+=13)box(world,.13,.025,5,mat(0xc7b99b),x,.015,z,{cast:false});}
for(const z of roadZs){plane(world,620,17,asphalt,0,-.095,z);plane(world,620,1,curbmat,0,-.02,z-9);plane(world,620,1,curbmat,0,-.02,z+9);for(let x=-300;x<300;x+=13)box(world,5,.026,.13,mat(0xc7b99b),x,.016,z,{cast:false});}
// Sidewalks and generous planted medians at select avenues
for(const x of roadXs)for(const z of roadZs){plane(world,6,6,mat(0x98958b),x,-.06,z);}
// Beveled, layered architecture with illuminated glazing, roof details and varied silhouettes
const buildingMats=[0x938e82,0x777d7e,0xb4a68f,0x656e70,0xc0b29b,0x79695d,0x8e9996,0xaca99f].map(c=>mat(c,.75));
const winCanvas=document.createElement('canvas');winCanvas.width=128;winCanvas.height=128;const wctx=winCanvas.getContext('2d');wctx.fillStyle='rgba(0,0,0,0)';wctx.fillRect(0,0,128,128);wctx.fillStyle='#283c45';wctx.fillRect(12,9,104,110);wctx.fillStyle='#78909a';wctx.fillRect(17,14,94,100);wctx.fillStyle='#263b44';wctx.fillRect(21,18,86,92);wctx.fillStyle='rgba(226,194,128,.72)';for(let i=0;i<5;i++)if(rand()<.18)wctx.fillRect(22+i*17,20,11,88);wctx.fillStyle='#929792';wctx.fillRect(0,120,128,8);const winTexture=new THREE.CanvasTexture(winCanvas);winTexture.wrapS=winTexture.wrapT=THREE.RepeatWrapping;winTexture.colorSpace=THREE.SRGBColorSpace;
const facadeMat=new THREE.MeshStandardMaterial({map:winTexture,transparent:true,roughness:.27,metalness:.28,side:THREE.DoubleSide,emissive:0x26373e,emissiveIntensity:.13});
function facade(parent,width,height,x,y,z,rotationY=0){const geo=new THREE.PlaneGeometry(width,height);const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++){uv.setXY(i,uv.getX(i)*width/4.5,uv.getY(i)*height/3.5)}uv.needsUpdate=true;const m=new THREE.Mesh(geo,facadeMat);m.position.set(x,y,z);m.rotation.y=rotationY;m.receiveShadow=true;parent.add(m)}
function building(x,z,w,d,h,kind='mid'){const g=new THREE.Group();g.position.set(x,0,z);world.add(g);const color=buildingMats[Math.floor(Math.random()*buildingMats.length)];const shape=new THREE.Shape();const r=.65;shape.moveTo(-w/2+r,-d/2);shape.lineTo(w/2-r,-d/2);shape.lineTo(w/2,-d/2+r);shape.lineTo(w/2,d/2-r);shape.lineTo(w/2-r,d/2);shape.lineTo(-w/2+r,d/2);shape.lineTo(-w/2,d/2-r);shape.lineTo(-w/2,-d/2+r);shape.closePath();const geom=new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.28,bevelThickness:.24});geom.rotateX(-Math.PI/2);const shell=new THREE.Mesh(geom,color);shell.position.y=0;shell.castShadow=true;shell.receiveShadow=true;g.add(shell);
const floors=Math.max(2,Math.floor(h/3.5)), cols=Math.max(2,Math.floor(w/3.4)), winMat=new THREE.MeshStandardMaterial({color:kind==='tower'?0x66808a:0x526d75,roughness:.25,metalness:.32,emissive:0x172b32,emissiveIntensity:.13});
for(let f=0;f<floors;f++){const yy=2.1+f*3.35;for(let c=0;c<cols;c++){const xx=-w/2+1.5+c*(w-2.7)/Math.max(cols-1,1);const lit=Math.random()<.14;const wm=lit?new THREE.MeshStandardMaterial({color:0xe6c98a,roughness:.25,emissive:0xb58238,emissiveIntensity:.38}):winMat;box(g,Math.min(1.65,w/cols*.62),1.55,.09,wm,xx,yy,-d/2-.16,{cast:false});box(g,Math.min(1.65,w/cols*.62),1.55,.09,winMat,xx,yy,d/2+.16,{cast:false});}
if(f%3===0){box(g,w-.7,.16,.28,mat(0xc1b8a4),0,yy-1.05,-d/2-.15,{cast:false});box(g,w-.7,.16,.28,mat(0xc1b8a4),0,yy-1.05,d/2+.15,{cast:false});}}
// Rooftop parapet and mechanical plant
box(g,w-.35,.55,.42,mat(0x666a68),0,h+.64,-d/2);box(g,w-.35,.55,.42,mat(0x666a68),0,h+.64,d/2);box(g,.4,.5,d,mat(0x666a68),-w/2,h+.64,0);box(g,.4,.5,d,mat(0x666a68),w/2,h+.64,0);
if(h>18){for(let i=0;i<2;i++){const ac=box(g,2,.8,1.4,mat(0x777d7d),-w*.2+i*3,h+1.1,0);ac.castShadow=true;}}
// Ground-floor storefront, metal canopy, inset entrance
box(g,w*.68,2.6,.12,darkglass,0,1.55,-d/2-.25,{cast:false});box(g,w*.75,.25,.9,gold,0,3,-d/2-.4,{cast:false});
colliders.push({x,z,w:w+1,d:d+1});return g;}
let seed=217;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
// District-specific blocks and tower clusters
for(let bx=-3;bx<3;bx++)for(let bz=-3;bz<3;bz++){const cx=bx*78+39,cz=bz*78+39;for(let row=0;row<2;row++)for(let col=0;col<2;col++){
let x=cx+(col?17:-17)+(rand()-.5)*8,z=cz+(row?17:-17)+(rand()-.5)*8;let w=18+rand()*12,d=18+rand()*12,h=10+rand()*22;let downtown=Math.abs(bx)<=1&&Math.abs(bz)<=1;if(downtown){h=22+rand()*58;w=18+rand()*12;d=18+rand()*12}if(bz===-2&&Math.abs(bx)<=1)h=8+rand()*15;if(bz===2)h=12+rand()*24;if(bx===-2)h=9+rand()*17;
building(x,z,w,d,h,downtown&&h>45?'tower':'mid');}}
// Signature downtown towers, glass fins and illuminated rooftop crowns
for(const [x,z,h,w,c] of [[-25,-18,86,24,0x78949a],[34,-25,70,21,0x597781],[4,43,98,25,0x718992],[-42,49,61,19,0x9a8c7a]]){const g=building(x,z,w,w*.82,h,'tower');box(g,w+1,.32,w*.82+1,gold,0,h+1.1,0,{cast:false});for(let i=-1;i<=1;i++)box(g,.16,h*.7,.2,mat(0xb9c9c4,.3,.55),i*w*.22,h*.62,-w*.42,{cast:false});}
// Vinewood hill, the HOLLYWOOD-like hillside sign and radio tower silhouette
const hillmat=mat(0x555f4a);for(let i=0;i<9;i++){const x=-30+i*18,z=-260-Math.sin(i*.65)*16;const m=new THREE.Mesh(new THREE.SphereGeometry(32,18,14),hillmat);m.position.set(x,3,z);m.scale.set(1.65,.48,1);m.receiveShadow=true;world.add(m)}
for(let i=0;i<9;i++){let p=box(world,3.4,6.4,.65,mat(0xe5e2d6),-67+i*8,9,-277,{cast:false});p.rotation.y=-.12;box(world,2.7,.3,.72,mat(0xffedc4, .4,0),-67+i*8,12.4,-276.8,{cast:false});}
cylinder(world,.32,.55,36,mat(0x858985),34,18,-265,10);for(let y=10;y<36;y+=5){const rr=(36-y)*.015+.35;const ring=new THREE.Mesh(new THREE.TorusGeometry(rr,.08,6,16),gold);ring.rotation.x=Math.PI/2;ring.position.set(34,y,-265);world.add(ring)}
// Palm trees with curved trunks, layered fronds
const palmTrunk=mat(0x776044),leafMats=[mat(0x435f48),mat(0x59734e),mat(0x748454)];
function palm(x,z,s=1){const trunk=cylinder(world,.38*s,.58*s,7*s,palmTrunk,x,3.5*s,z,10);trunk.rotation.z=(rand()-.5)*.12;const crown=new THREE.Group();crown.position.set(x,7*s,z);world.add(crown);for(let i=0;i<9;i++){const a=i*Math.PI*2/9;const frond=new THREE.Mesh(new THREE.ConeGeometry(.65*s,5.7*s,7),leafMats[i%3]);frond.position.set(Math.cos(a)*1.3*s,-.65*s,Math.sin(a)*1.3*s);frond.rotation.z=-Math.cos(a)*.95;frond.rotation.x=Math.sin(a)*.95;frond.castShadow=true;crown.add(frond)}}
for(let i=0;i<24;i++){palm(-190+(rand()-.5)*10,-290+i*25,.8+rand()*.45);palm(-252+(rand()-.5)*15,-290+i*25,.8+rand()*.5);}
// Urban palms and warm modern street lamps
for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){if(rand()<.56)palm(i*78+12+(rand()-.5)*4,j*78+12+(rand()-.5)*4,.65+rand()*.32)}
const lampMat=mat(0x4b5555,.38,.72), lampGlow=new THREE.MeshStandardMaterial({color:0xffe0a1,emissive:0xffc46a,emissiveIntensity:1.6});
function streetlamp(x,z){cylinder(world,.11,.15,7,lampMat,x,3.5,z,10);const arm=box(world,.12,.12,2.1,lampMat,x,6.8,z-1);arm.rotation.x=-.1;const l=sphere(world,.22,lampGlow,x,6.55,z-2,1.3,.35,.55);}
for(let i=-3;i<=3;i++)for(let z=-275;z<=275;z+=48){streetlamp(i*78+11,z);streetlamp(z,i*78+11)}
// Detailed sports cars: sculpted fenders, panoramic glass, alloy wheels and lighting
const tireMat=mat(0x171b1c,.94), rimMat=mat(0x929a9c,.27,.85), headlamp=mat(0xffe6af,.2,.1), tailLamp=new THREE.MeshStandardMaterial({color:0xb12c22,roughness:.22,emissive:0x9c160e,emissiveIntensity:1});
function makeCar(x,z,color=0x34565a,heading=0,model='VAPID DOMINATOR'){
 const car=new THREE.Group();car.position.set(x,0,z);car.rotation.y=heading;world.add(car);const paint=new THREE.MeshStandardMaterial({color,roughness:.24,metalness:.75,clearcoat:.9,clearcoatRoughness:.12});
 const bodyShape=new THREE.Shape();bodyShape.moveTo(-1.05,-2.35);bodyShape.quadraticCurveTo(-1.35,-2.35,-1.38,-1.8);bodyShape.lineTo(-1.3,1.8);bodyShape.quadraticCurveTo(-1.22,2.4,-.78,2.43);bodyShape.lineTo(.78,2.43);bodyShape.quadraticCurveTo(1.22,2.4,1.3,1.8);bodyShape.lineTo(1.38,-1.8);bodyShape.quadraticCurveTo(1.35,-2.35,1.05,-2.35);bodyShape.closePath();
 const bodyGeom=new THREE.ExtrudeGeometry(bodyShape,{depth:.8,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.16,bevelThickness:.14});bodyGeom.rotateX(-Math.PI/2);const shell=new THREE.Mesh(bodyGeom,paint);shell.position.y=.35;shell.castShadow=true;shell.receiveShadow=true;car.add(shell);
 const cabin=box(car,1.75,.72,2.12,darkglass,0,1.36,-.03);cabin.rotation.x=-.04;const roof=box(car,1.65,.17,1.53,paint,0,1.88,-.08);roof.rotation.x=-.03;
 // Sloped windshields and side glazing
 const windshield=box(car,1.58,.65,.08,glass,0,1.39,-1.03);windshield.rotation.x=-.3;const rearwin=box(car,1.52,.62,.08,glass,0,1.39,1.01);rearwin.rotation.x=.32;
 for(const side of [-1,1]){for(const zz of [-.57,.48]){const win=box(car,.08,.51,.83,glass,side*.91,1.4,zz);win.rotation.y=0;}box(car,.12,.1,2.1,paint,side*1.1,1.05,0);}
 box(car,2.32,.22,.12,paint,0,.8,-2.22);box(car,2.28,.2,.12,paint,0,.78,2.22);box(car,2.03,.22,.08,headlamp,0,.85,-2.3,{cast:false});box(car,2.06,.22,.08,tailLamp,0,.82,2.3,{cast:false});
 const wheels=[];for(const sx of [-1,1])for(const sz of [-1,1]){const wg=new THREE.Group();wg.position.set(sx*1.22,.55,sz*1.45);car.add(wg);const tire=new THREE.Mesh(new THREE.CylinderGeometry(.53,.53,.3,24),tireMat);tire.rotation.z=Math.PI/2;tire.castShadow=true;wg.add(tire);const rim=new THREE.Mesh(new THREE.CylinderGeometry(.31,.31,.32,16),rimMat);rim.rotation.z=Math.PI/2;wg.add(rim);for(let n=0;n<8;n++){const spoke=box(wg,.045,.49,.07,mat(0xc4c8c4,.2,.9),sx*.18,0,0,{cast:false});spoke.rotation.x=n*Math.PI/4}wheels.push(wg)}
 const grille=box(car,.84,.27,.1,mat(0x172123,.35,.3),0,.57,-2.32);for(let y=0;y<3;y++)box(car,.72,.025,.02,rimMat,0,.48+y*.07,-2.39,{cast:false});
 const obj={group:car,wheels,vel:0,heading,model,driver:false,paint};vehicles.push(obj);return obj;
}
const mainCar=makeCar(7,18,0x315563,.1);makeCar(56,-28,0x8e473a,.9,'KARIN SULTAN');makeCar(-84,65,0xa6a292,-1.4,'BRAVADO GAUNTLET');makeCar(-168,33,0x294e53,Math.PI/2,'DINKA SUGOI');makeCar(155,190,0x777e81,0,'POLICE CRUISER');
// Smooth articulated protagonists; different silhouettes, skin, hair and tailored streetwear
const skinMats=[mat(0x8e5940,.72),mat(0xb77b5d,.72)], clothMats=[mat(0x25353b,.65),mat(0x766044,.72)], pantMats=[mat(0x263039,.8),mat(0x323d38,.85)];
function makePerson(x,z,id,npc=false){const root=new THREE.Group();root.position.set(x,0,z);world.add(root);const cloth=clothMats[id%2],pants=pantMats[id%2],skin=skinMats[id%2],hair=mat(id%2?0x171918:0x211c19,.9);const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.43,.58,5,12),cloth);torso.position.y=1.27;torso.castShadow=true;root.add(torso);const neck=cylinder(root,.14,.17,.22,skin,0,1.78,0,12);const head=sphere(root,.29,skin,0,2.02,-.015, .88,1.08,.91);const haircap=sphere(root,.29,hair,0,2.19,-.015,.97,.56,.98);const legPivots=[],armPivots=[];
 for(const side of [-1,1]){const leg=new THREE.Group();leg.position.set(side*.2,.88,0);root.add(leg);const thigh=new THREE.Mesh(new THREE.CapsuleGeometry(.16,.42,4,10),pants);thigh.position.y=-.34;leg.add(thigh);const knee=sphere(leg,.155,pants,0,-.57,0);const shin=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.38,4,10),pants);shin.position.set(0,-.84,-.015);leg.add(shin);const shoe=box(leg,.25,.13,.39,mat(0x171b1d),0,-1.08,-.08);legPivots.push(leg);
 const arm=new THREE.Group();arm.position.set(side*.48,1.51,0);root.add(arm);const sleeve=new THREE.Mesh(new THREE.CapsuleGeometry(.135,.43,4,10),cloth);sleeve.position.y=-.3;arm.add(sleeve);const hand=sphere(arm,.115,skin,0,-.62,-.015);armPivots.push(arm);}
 const chain=new THREE.Mesh(new THREE.TorusGeometry(.23,.025,5,20),gold);chain.position.set(0,1.55,-.37);root.add(chain);
 const data={root,legs:legPivots,arms:armPivots,id,npc,phase:rand()*8,target:null,state:'walk',speed:0,health:100};people.push(data);return data;}
const playerA=makePerson(-5,17,0),playerB=makePerson(-12,23,1);playerB.root.visible=false;
for(let i=0;i<38;i++){const x=-175+rand()*380,z=-180+rand()*370;if(Math.abs(x%78)<12||Math.abs(z%78)<12)continue;const p=makePerson(x,z,i%2,true);p.state=['walk','phone','jog','idle','workout'][i%5];p.target=new THREE.Vector3(x+(rand()-.5)*35,0,z+(rand()-.5)*35)}
// Café tables, benches, street fixtures and small decorative set dressing
const wood=mat(0x70553e),metal=mat(0x434d4d,.55,.65);function bench(x,z){box(world,2.2,.18,.55,wood,x,.65,z);box(world,2.2,.16,.12,wood,x,1.12,z+.2);for(const dx of [-.8,.8]){box(world,.13,.63,.13,metal,x+dx,.32,z);box(world,.13,.13,.55,metal,x+dx,.65,z)}}
for(const [x,z] of [[-45,-48],[46,58],[112,61],[-126,115],[-171,-108],[99,-111]])bench(x,z);
// Industrial waterfront, cranes and stacked freight
for(let i=0;i<10;i++){const x=120+(i%5)*14,z=247+Math.floor(i/5)*17;const cont=box(world,12,3,7,mat([0x9a5743,0x4f6970,0x9b8054,0x6a7771][i%4]),x,1.5,z);for(let k=-4;k<=4;k++)box(world,.035,2.6,.035,mat(0xd0b890),x+k,z?1.5:1,z,{cast:false});}
for(const x of [126,205,272]){cylinder(world,.32,.5,34,metal,x,17,248,10);box(world,.38,.38,34,metal,x+16,33,248);box(world,18,.3,.3,metal,x+7,32,248);}
// Dark wet-road sheen and shallow puddles catch the warm sunset
const puddleMat=new THREE.MeshPhysicalMaterial({color:0x26373a,roughness:.13,metalness:.45,clearcoat:1,transparent:true,opacity:.66});
for(let i=0;i<95;i++){let x,z;if(rand()<.5){x=(Math.floor(rand()*7)-3)*78+(rand()-.5)*8;z=(rand()-.5)*575}else{x=(rand()-.5)*570;z=(Math.floor(rand()*7)-3)*78+(rand()-.5)*8}const p=new THREE.Mesh(new THREE.CircleGeometry(1,20),puddleMat);p.rotation.x=-Math.PI/2;p.rotation.z=rand()*Math.PI;p.position.set(x,.012,z);p.scale.set(.7+rand()*2.8,.35+rand()*.65,1);world.add(p)}
// Controls and state
const keys={},clock=new THREE.Clock(),minimap=$('#minimap'),ctx=minimap.getContext('2d');let active=playerA,activeIndex=0,driving=null,buddyCalled=false,yaw=0,camYaw=0,camPitch=.22,velocityY=0,onGround=true,health=100,wanted=0,cash=24850,dayTime=18.7,toastTimer=0,fireCooldown=0,mission=null,missionRing=null,dayNight=0,mouseDown=false;
const checkpointPositions=[new THREE.Vector3(0,0,-94),new THREE.Vector3(95,0,-156),new THREE.Vector3(156,0,-78),new THREE.Vector3(83,0,81),new THREE.Vector3(-3,0,156),new THREE.Vector3(-82,0,84)];
function toast(text){const t=$('#toast');t.textContent=text;t.classList.add('show');toastTimer=2.3}
function setObjective(title,hint){$('#objective').textContent=title;$('#objectiveHint').textContent=hint}
function switchCharacter(){if(driving){toast('EXIT YOUR VEHICLE TO SWITCH');return}activeIndex=1-activeIndex;active=activeIndex?playerB:playerA;playerA.root.visible=activeIndex===0;playerB.root.visible=activeIndex===1;$('#characterName').textContent=activeIndex?'JULES CARTER':'MARCUS REED';$('#avatar').textContent=activeIndex?'J':'M';toast(activeIndex?'JULES CARTER · VESPUCCI BEACH':'MARCUS REED · DOWNTOWN');}
function callBuddy(){buddyCalled=!buddyCalled;$('#buddyBtn').textContent=buddyCalled?'SEND AWAY':'CALL IN';$('#buddyChip').querySelector('small').textContent=buddyCalled?'ON YOUR WAY':'OUT IN THE CITY';toast(buddyCalled?'JULES IS HEADING YOUR WAY':'JULES WILL CATCH UP LATER')}
function enterVehicle(){if(driving){const side=new THREE.Vector3(2,0,0).applyAxisAngle(new THREE.Vector3(0,1,0),driving.group.rotation.y);active.root.visible=true;active.root.position.copy(driving.group.position).add(side);active.root.position.y=0;driving.driver=false;driving.vel*=.3;driving=null;$('#speedometer').classList.remove('active');$('#vehicleLabel').style.display='none';toast('ON FOOT');return}
let closest=null,dist=5;for(const v of vehicles){const d=v.group.position.distanceTo(active.root.position);if(d<dist){dist=d;closest=v}}if(closest){driving=closest;driving.driver=true;active.root.visible=false;driving.vel=0;$('#speedometer').classList.add('active');$('#vehicleLabel').style.display='block';$('#vehicleLabel').innerHTML=`${driving.model} <small>SPORT · V8</small>`;toast('VEHICLE ENTERED · E TO EXIT')}else toast('NO VEHICLE NEARBY')}
function startRace(){if(mission){toast('RACE ALREADY IN PROGRESS');return}mission={index:0,time:0};setObjective('STREET RACE · 1/6','Hit every checkpoint before the clock runs out.');toast('RACE STARTED · GET TO THE FIRST GATE');showCheckpoint()}
function showCheckpoint(){if(missionRing)world.remove(missionRing);if(!mission)return;const pos=checkpointPositions[mission.index];missionRing=new THREE.Mesh(new THREE.TorusGeometry(5,.22,10,32),new THREE.MeshStandardMaterial({color:0xe9ca7e,emissive:0xb58238,emissiveIntensity:1.6,roughness:.3}));missionRing.position.set(pos.x,2.8,pos.z);missionRing.rotation.x=Math.PI/2;world.add(missionRing)}
function raiseWanted(n=1){wanted=Math.min(5,wanted+n);$('#stars').textContent=Array.from({length:5},(_,i)=>i<wanted?'★':'☆').join(' ');if(wanted)toast(`WANTED LEVEL ${wanted} · POLICE RESPONDING`)}
addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys[k]=true;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();if(e.repeat)return;if(k==='q')switchCharacter();if(k==='e')enterVehicle();if(k==='b')callBuddy();if(k==='h')startRace();if(k===' '&&!driving&&onGround){velocityY=7.1;onGround=false}if(k==='f'||k==='mouse0')fire();if(k==='1'){$('#weaponName').textContent='UNARMED';toast('BARE HANDS') }if(k==='2'){$('#weaponName').textContent='9MM PISTOL';toast('9MM · AMMO 12 / 48')}});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
function fire(){if(fireCooldown>0)return;fireCooldown=.32;const origin=active.root.position.clone();origin.y+=1.55;const dir=new THREE.Vector3(Math.sin(camYaw),0,-Math.cos(camYaw));const orb=new THREE.Mesh(new THREE.SphereGeometry(.11,10,8),new THREE.MeshBasicMaterial({color:0xffd48d}));orb.position.copy(origin).addScaledVector(dir,1.4);world.add(orb);const light=new THREE.PointLight(0xff9d55,3,8);light.position.copy(orb.position);world.add(light);setTimeout(()=>{world.remove(orb);world.remove(light)},130);raiseWanted(wanted?0:1);for(const p of people){if(p.npc&&p.root.position.distanceTo(active.root.position)<42){p.state='flee';p.target=active.root.position.clone().add(new THREE.Vector3((rand()-.5)*90,0,(rand()-.5)*90))}}}
// Drag-look camera plus wheel zoom. Touch controls share the same movement keys.
renderer.domElement.addEventListener('pointerdown',e=>{if(e.button===2||e.pointerType==='touch'){mouseDown=true;renderer.domElement.setPointerCapture(e.pointerId);}});renderer.domElement.addEventListener('pointerup',()=>mouseDown=false);renderer.domElement.addEventListener('pointermove',e=>{if(mouseDown){camYaw-=e.movementX*.004;camPitch=THREE.MathUtils.clamp(camPitch+e.movementY*.002,-.02,.58)}});renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
let touchTimer;document.querySelectorAll('[data-key]').forEach(b=>{const k=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();keys[k]=true});['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>keys[k]=false))});document.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('pointerdown',()=>{if(b.dataset.action==='switch')switchCharacter();if(b.dataset.action==='enter')enterVehicle();if(b.dataset.action==='jump'&&onGround){velocityY=7;onGround=false}}));
$('#buddyBtn').addEventListener('click',callBuddy);$('#startBtn').addEventListener('click',()=>{$('#startScreen').classList.add('hidden');toast('WELCOME TO LOS SANTOS · MAKE YOUR MOVE')});
// Pier, boardwalk buildings, ferris-wheel landmark, public court
plane(world,36,260,mat(0x8e7250),-175,.03,0);for(let z=-115;z<120;z+=9)box(world,36,.12,.13,mat(0xb69b70),-175,.12,z,{cast:false});
for(let i=0;i<8;i++){const x=-184+(i%4)*8,z=-58+Math.floor(i/4)*112;building(x,z,7,10,5+rand()*2,'low')}
const wheel=new THREE.Group();wheel.position.set(-164,13,-82);world.add(wheel);const tor=new THREE.Mesh(new THREE.TorusGeometry(12,.42,8,48),mat(0xc9d2cd,.35,.55));wheel.add(tor);for(let i=0;i<16;i++){const a=i*Math.PI/8;const spoke=box(wheel,.14,24,.14,mat(0xb9c4bf,.35,.55),0,0,0,{cast:false});spoke.rotation.z=a;}for(let i=0;i<12;i++){const a=i*Math.PI/6;const pod=sphere(wheel,.85,mat([0xbf715c,0x547b83,0xd1ae67][i%3]),Math.cos(a)*12,Math.sin(a)*12,0,1.3,.7,.8)}cylinder(world,.5,.8,14,mat(0x626e70),-164,6,-82,10);wheel.rotation.z=-.12;
// Outdoor basketball half-court
plane(world,21,31,mat(0x6d776e),122,-.04,124);for(const x of [112,132]){box(world,.12,.04,24,mat(0xd8d0bb),x,.01,124,{cast:false})}for(const z of [112,136])box(world,20,.04,.12,mat(0xd8d0bb),122,.01,z,{cast:false});for(const x of [112,132]){box(world,.15,3,.15,mat(0x788281),x,1.5,110);box(world,2.1,1.2,.15,glass,x,3,111);const hoop=new THREE.Mesh(new THREE.TorusGeometry(.48,.07,6,16),gold);hoop.position.set(x,2.7,112);hoop.rotation.x=Math.PI/2;world.add(hoop)}

// -----------------------------------------------------------------------------
// Runtime update loop
// -----------------------------------------------------------------------------
const police=[];
for(let i=0;i<3;i++){
  const cruiser=makeCar(-240+i*28, 220-i*16, 0x39485a, Math.PI/2, 'POLICE CRUISER');
  cruiser.police=true;
  police.push(cruiser);
}

function blocked(x,z,r=.7){
  if(x < -290 || x > 290 || z < -290 || z > 290) return true;
  for(const c of colliders){
    if(Math.abs(x-c.x)<c.w/2+r && Math.abs(z-c.z)<c.d/2+r) return true;
  }
  return false;
}

function animatePerson(p,dt,moving=false){
  p.phase+=(moving?dt*9:dt*2);
  const swing=moving?Math.sin(p.phase)*.62:.06;
  p.legs[0].rotation.x=swing;
  p.legs[1].rotation.x=-swing;
  p.arms[0].rotation.x=moving?-swing*.55:.06;
  p.arms[1].rotation.x=moving?swing*.55:-.06;
}

function districtName(p){
  const x=p.x,z=p.z;
  if(x<-200) return 'VESPUCCI BEACH';
  if(z<-220) return 'VINEWOOD HILLS';
  if(z>210) return 'PORT LOS SANTOS';
  if(x>150) return 'EAST LOS SANTOS';
  if(Math.abs(x)<85&&Math.abs(z)<85) return 'DOWNTOWN';
  if(z<0) return 'ROCKFORD PLAZA';
  return 'SOUTH LOS SANTOS';
}

function updateMinimap(){
  const c=ctx,w=c.canvas.width,h=c.canvas.height,follow=active.root.position;
  c.clearRect(0,0,w,h);
  c.fillStyle='#182225';c.fillRect(0,0,w,h);
  c.save();c.translate(w/2,h/2);c.rotate(-camYaw);
  c.scale(.42,.42);c.translate(-follow.x,-follow.z);
  c.strokeStyle='rgba(197,202,190,.28)';c.lineWidth=18;
  for(const x of roadXs){c.beginPath();c.moveTo(x,-300);c.lineTo(x,300);c.stroke()}
  for(const z of roadZs){c.beginPath();c.moveTo(-300,z);c.lineTo(300,z);c.stroke()}
  c.fillStyle='rgba(238,202,125,.8)';
  if(missionRing){const p=checkpointPositions[mission.index];c.beginPath();c.arc(p.x,p.z,5,0,Math.PI*2);c.fill()}
  c.restore();
  c.fillStyle='#e6c27a';c.beginPath();c.moveTo(w/2,h/2-7);c.lineTo(w/2-5,h/2+6);c.lineTo(w/2+5,h/2+6);c.closePath();c.fill();
}

function updateClock(dt){
  dayTime=(dayTime+dt*.012)%24;
  const h=Math.floor(dayTime),m=Math.floor((dayTime-h)*60);
  $('#clock').textContent=`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
  const isNight=dayTime<6||dayTime>20;
  dayNight=THREE.MathUtils.lerp(dayNight,isNight?1:0,dt*.12);
  hemi.intensity=THREE.MathUtils.lerp(2.1,.48,dayNight);
  sun.intensity=THREE.MathUtils.lerp(3.2,.18,dayNight);
  sun.color.set(isNight?0x91a8c3:0xffd5a0);
  scene.fog.color.set(isNight?0x101923:0x9b8a78);
  renderer.toneMappingExposure=THREE.MathUtils.lerp(1.12,.72,dayNight);
}

function updateOnFoot(dt){
  const forward=(keys.w?1:0)-(keys.s?1:0);
  const strafe=(keys.d?1:0)-(keys.a?1:0);
  let moving=false;
  if(forward||strafe){
    const angle=camYaw+Math.atan2(strafe,forward);
    const sprint=keys.shift?1.75:1;
    const speed=3.8*sprint;
    const nx=active.root.position.x-Math.sin(angle)*speed*dt;
    const nz=active.root.position.z-Math.cos(angle)*speed*dt;
    if(!blocked(nx,active.root.position.z)) active.root.position.x=nx;
    if(!blocked(active.root.position.x,nz)) active.root.position.z=nz;
    active.root.rotation.y=angle;
    moving=true;
  }
  animatePerson(active,dt,moving);

  velocityY-=18*dt;
  active.root.position.y+=velocityY*dt;
  if(active.root.position.y<=0){active.root.position.y=0;velocityY=0;onGround=true}

  if(buddyCalled){
    const buddy=activeIndex?playerA:playerB;
    buddy.root.visible=true;
    const dx=active.root.position.x-buddy.root.position.x,dz=active.root.position.z-buddy.root.position.z;
    const dist=Math.hypot(dx,dz);
    if(dist>3){
      const step=Math.min(dist,4.6*dt);
      buddy.root.position.x+=dx/dist*step;buddy.root.position.z+=dz/dist*step;
      buddy.root.rotation.y=Math.atan2(dx,dz);
      animatePerson(buddy,dt,true);
    }else animatePerson(buddy,dt,false);
  }
}

function updateVehicle(dt){
  const throttle=(keys.w?1:0)-(keys.s?1:0);
  if(throttle){
    driving.vel+=throttle*(throttle>0?13:-9)*dt;
  }else driving.vel*=Math.pow(.985,dt*60);
  driving.vel=THREE.MathUtils.clamp(driving.vel,-9,31);
  const steer=(keys.d?1:0)-(keys.a?1:0);
  if(Math.abs(driving.vel)>1) driving.group.rotation.y-=steer*dt*1.15*(driving.vel/18);
  const heading=driving.group.rotation.y;
  const nx=driving.group.position.x-Math.sin(heading)*driving.vel*dt;
  const nz=driving.group.position.z-Math.cos(heading)*driving.vel*dt;
  if(!blocked(nx,nz,1.5)){driving.group.position.set(nx,0,nz)}else{driving.vel*=-.18}
  active.root.position.copy(driving.group.position);
  for(const wheel of driving.wheels){wheel.rotation.x+=driving.vel*dt*.8}
  $('#speed').textContent=String(Math.round(Math.abs(driving.vel)*3.6)).padStart(3,'0');
}

function updateTraffic(dt){
  for(const v of vehicles){
    if(v===driving||v.police||v===mainCar) continue;
    v.vel=THREE.MathUtils.lerp(v.vel,5.2,dt*.2);
    v.group.position.z+=v.vel*dt*Math.cos(v.heading);
    v.group.position.x-=v.vel*dt*Math.sin(v.heading);
    if(Math.abs(v.group.position.z)>300) v.group.position.z=-300;
  }
}

function updatePolice(dt){
  if(wanted<=0)return;
  for(const cop of police){
    const pos=cop.group.position,target=driving?driving.group.position:active.root.position;
    const dx=target.x-pos.x,dz=target.z-pos.z,dist=Math.hypot(dx,dz);
    const desired=Math.atan2(-dx,-dz);
    let diff=((desired-cop.group.rotation.y+Math.PI)%(Math.PI*2))-Math.PI;
    cop.group.rotation.y+=diff*Math.min(1,dt*1.6);
    if(dist>3){const speed=THREE.MathUtils.clamp(6+wanted*2.5,8,18);pos.x+=-Math.sin(cop.group.rotation.y)*speed*dt;pos.z+=-Math.cos(cop.group.rotation.y)*speed*dt}
  }
}

function updateNPCs(dt){
  for(const p of people){
    if(!p.npc||p===active) continue;
    if(p.state==='flee'&&p.target){
      const dx=p.target.x-p.root.position.x,dz=p.target.z-p.root.position.z;const d=Math.hypot(dx,dz);
      if(d>2){p.root.position.x+=dx/d*dt*6;p.root.position.z+=dz/d*dt*6;p.root.rotation.y=Math.atan2(dx,dz);animatePerson(p,dt,true)}else p.state='walk';
      continue;
    }
    if(p.state==='walk'||p.state==='jog'){
      if(!p.target)p.target=new THREE.Vector3(p.root.position.x+(rand()-.5)*20,0,p.root.position.z+(rand()-.5)*20);
      const dx=p.target.x-p.root.position.x,dz=p.target.z-p.root.position.z,d=Math.hypot(dx,dz);
      if(d<1)p.target=null;else{const speed=p.state==='jog'?4.2:1.7;p.root.position.x+=dx/d*speed*dt;p.root.position.z+=dz/d*speed*dt;p.root.rotation.y=Math.atan2(dx,dz);animatePerson(p,dt,true)}
    }else animatePerson(p,dt,false);
  }
}

function updateMission(dt){
  if(!mission)return;
  mission.time+=dt;
  if(missionRing){missionRing.rotation.z+=dt*.8;missionRing.position.y=2.8+Math.sin(performance.now()*.003)*.35}
  const pos=checkpointPositions[mission.index];
  const origin=driving?driving.group.position:active.root.position;
  if(origin.distanceTo(pos)<6){
    mission.index++;
    if(mission.index>=checkpointPositions.length){
      cash+=2500;$('#cash').textContent=cash.toLocaleString('en-US');
      setObjective('RACE WON','You collected $2,500. Head back to the streets.');
      toast('RACE COMPLETE · +$2,500');world.remove(missionRing);missionRing=null;mission=null;
    }else{
      setObjective(`STREET RACE · ${mission.index+1}/${checkpointPositions.length}`,`Checkpoint ${mission.index+1} marked. Keep moving.`);
      toast(`CHECKPOINT ${mission.index}/${checkpointPositions.length}`);showCheckpoint();
    }
  }
}

function updateCamera(dt){
  const focus=driving?driving.group.position:active.root.position;
  const distance=driving?9.5:7.2;
  const target=new THREE.Vector3(focus.x,focus.y+(driving?1.2:1.55),focus.z);
  const desired=new THREE.Vector3(
    focus.x-Math.sin(camYaw)*distance*Math.cos(camPitch),
    focus.y+3.2+distance*Math.sin(camPitch),
    focus.z-Math.cos(camYaw)*distance*Math.cos(camPitch)
  );
  camera.position.lerp(desired,1-Math.pow(.001,dt));camera.lookAt(target);
}

let previousWantedTimer=0;
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.05);
  fireCooldown=Math.max(0,fireCooldown-dt);previousWantedTimer+=dt;
  if(previousWantedTimer>12&&wanted>0){wanted--;previousWantedTimer=0;$('#stars').textContent=Array.from({length:5},(_,i)=>i<wanted?'★':'☆').join(' ')}
  updateClock(dt);wheel.rotation.z+=dt*.12;
  if(driving)updateVehicle(dt);else updateOnFoot(dt);
  updateTraffic(dt);updatePolice(dt);updateNPCs(dt);updateMission(dt);updateCamera(dt);updateMinimap();
  const pos=driving?driving.group.position:active.root.position;
  const name=districtName(pos);$('#districtLabel').textContent=name;$('#mapRegion').textContent=name;
  if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$('#toast').classList.remove('show')}
  renderer.render(scene,camera);
}

addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
});

$('#startBtn').addEventListener('click',()=>{toast('WELCOME TO LOS SANTOS · MAKE YOUR MOVE')});
animate();
