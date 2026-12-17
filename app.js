import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { componentCatalog, conceptualRoutes, verifiedPiFacts } from './src/catalog.js';

const host=document.querySelector('#viewer');
const scene=new THREE.Scene();
scene.background=new THREE.Color('#ffffff');
const camera=new THREE.PerspectiveCamera(34,host.clientWidth/host.clientHeight,.1,1600);
camera.position.set(145,125,165);
let renderer;
try {
 renderer=new THREE.WebGLRenderer({antialias:window.devicePixelRatio<1.5,powerPreference:'low-power'});
} catch(error) {
 const errorBox=document.querySelector('#render-error');
 const errorMessage=document.querySelector('#render-error-message');
 errorBox.hidden=false;
 errorMessage.textContent='WebGL could not start. Try a browser with hardware acceleration enabled.';
 throw error;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
renderer.setSize(host.clientWidth,host.clientHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.15;
host.appendChild(renderer.domElement);

const controls=new OrbitControls(camera,renderer.domElement);
controls.enableDamping=true;
controls.dampingFactor=.06;
controls.target.set(0,10,0);
scene.add(new THREE.HemisphereLight(0xffffff,0x35443c,2.1));
const key=new THREE.DirectionalLight(0xffffff,3.2);key.position.set(45,90,55);scene.add(key);
const fill=new THREE.DirectionalLight(0xb9d5ff,1.1);fill.position.set(-70,30,-45);scene.add(fill);

const board=new THREE.Group();scene.add(board);
const material=(color,metalness=0,roughness=.55)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
const green=material(0x087747,.08,.72),dark=material(0x111820,.15,.38),chip=material(0x171b20,.15,.34),metal=material(0x9ba5aa,.82,.28),steel=material(0x69757b,.8,.3),gold=material(0xc89a45,.7,.28),ivory=material(0xe5e6d8,.05,.55),black=material(0x080b0e,.1,.3);
function solidGeometry(w,h,d,radius=.2){
 const limit=Math.min(w,h,d)*.45;
 return new RoundedBoxGeometry(w,h,d,Math.min(radius,limit),2);
}
function box(name,w,h,d,x,y,z,mat,bevel=false){
 const mesh=new THREE.Mesh(solidGeometry(w,h,d),mat);mesh.name=name;mesh.position.set(x,y,z);board.add(mesh);return mesh;
}
function disc(name,r,h,x,y,z,mat){
 const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,32),mat);mesh.name=name;mesh.position.set(x,y,z);board.add(mesh);return mesh;
}
function line(points,color=0x57a77d,r=.11){
 const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
 const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,24,r,5,false),material(color,.35,.45));board.add(mesh);
}
function flatCableGeometry(curve,width,thickness,segments=40){
 const positions=[];
 const indices=[];
 for(let i=0;i<=segments;i++){
  const t=i/segments;
  const center=curve.getPointAt(t);
  const tangent=curve.getTangentAt(t).normalize();
  let across=new THREE.Vector3(1,0,0).addScaledVector(tangent,-tangent.x);
  if(across.lengthSq()<1e-5)across.set(0,0,1).addScaledVector(tangent,-tangent.z);
  across.normalize();
  const normal=new THREE.Vector3().crossVectors(tangent,across).normalize();
  const side=across.multiplyScalar(width*.5);
  const depth=normal.multiplyScalar(thickness*.5);
  positions.push(
   center.x-side.x-depth.x,center.y-side.y-depth.y,center.z-side.z-depth.z,
   center.x+side.x-depth.x,center.y+side.y-depth.y,center.z+side.z-depth.z,
   center.x+side.x+depth.x,center.y+side.y+depth.y,center.z+side.z+depth.z,
   center.x-side.x+depth.x,center.y-side.y+depth.y,center.z-side.z+depth.z
  );
  if(i){
   const base=i*4;
   const previous=base-4;
   for(let sideIndex=0;sideIndex<4;sideIndex++){
    const next=(sideIndex+1)%4;
    indices.push(previous+sideIndex,previous+next,base+next,previous+sideIndex,base+next,base+sideIndex);
   }
  }
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setIndex(indices);
 geometry.computeVertexNormals();
 return geometry;
}
function printedLabel(parent,name,lines,width,depth,x,y,z,color='#18211e'){
 const canvas=document.createElement('canvas');
 canvas.width=512;
 canvas.height=192;
 const context=canvas.getContext('2d');
 context.clearRect(0,0,canvas.width,canvas.height);
 context.fillStyle=color;
 context.font='600 37px ui-monospace, monospace';
 context.fillText(lines[0],20,68);
 context.font='500 23px ui-monospace, monospace';
 if(lines[1])context.fillText(lines[1],20,112);
 const texture=new THREE.CanvasTexture(canvas);
 texture.colorSpace=THREE.SRGBColorSpace;
 texture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4);
 const label=new THREE.Mesh(
  new THREE.PlaneGeometry(width,depth),
  new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,side:THREE.DoubleSide})
 );
 label.name=name;
 label.rotation.x=-Math.PI/2;
 label.position.set(x,y,z);
 parent.add(label);
 return label;
}
// 65 x 30 mm board outline; 1.2 mm thickness is an illustrative geometry value.
box('Raspberry Pi Zero 2 W PCB',65,1.2,30,0,0,0,green);
// Copper annular mounting holes with dark centres
// Official drawing: 65 x 30 mm PCB; hole centres are 3.5 mm from each edge (58 x 23 mm pattern).
for(const x of [-29,29]) for(const z of [-11.5,11.5]){
 disc('Mounting hole copper ring',2.05,.16,x,.68,z,gold);
 disc('Mounting hole',1.45,.19,x,.77,z,black);
}
// Silkscreen and realistic copper routing on the exposed PCB
for(let i=0;i<17;i++){
 const x=-24+i*3;
 line([[x,-.61,-7],[x+1.4,-.61,-4],[x+1.4,-.61,3],[x+3,-.61,6]],i%3===0?0x9b7438:0x2b9b69,.075);
}
for(let i=0;i<8;i++){
 const x=-18+i*5;
 box('Tiny SMD resistor',2.1,.55,1.05,x,.92,8, i%2?dark:steel);
 box('Resistor end cap',.28,.58,1.1,x-1,.94,8,gold);
 box('Resistor end cap',.28,.58,1.1,x+1,.94,8,gold);
}
// First selectable component: RP3A0-AU processor package (CPU + RAM integrated)
const processorMaterial=chip.clone();
processorMaterial.emissive=new THREE.Color(0x000000);
processorMaterial.emissiveIntensity=.75;
const processor=box('RP3A0-AU processor package',12.2,1.65,12.2,-8,1.38,-.1,processorMaterial);
// Internal memory die representation: 512 MB LPDDR2 is integrated within the RP3A0 SiP.
// This is an illustrative internal layer, not a separately mounted RAM component.
const ramDieMaterial=new THREE.MeshStandardMaterial({color:0x343b48,metalness:.28,roughness:.32});
const ramDie=new THREE.Mesh(solidGeometry(5.2,.22,5.2),ramDieMaterial);
ramDie.name='Integrated 512 MB LPDDR2 RAM die (inside RP3A0 SiP)';
ramDie.position.set(-8,2.02,-.1);
board.add(ramDie);
const ramDieEdge=new THREE.LineSegments(
 new THREE.EdgesGeometry(solidGeometry(5.2,.22,5.2)),
 new THREE.LineBasicMaterial({color:0x8bb8d8})
);
ramDieEdge.position.copy(ramDie.position);
board.add(ramDieEdge);
const processorOutline=new THREE.LineSegments(
 new THREE.EdgesGeometry(solidGeometry(12.5,1.9,12.5)),
 new THREE.LineBasicMaterial({color:0xffc85a})
);
processorOutline.position.copy(processor.position);
processorOutline.visible=false;
board.add(processorOutline);
printedLabel(board,'RP3A0-AU top marking',['RP3A0-AU'],8,2.6,-8,2.25,-.3,'#d7dcde');
// Raspberry Pi logo-like red mark on chip
disc('Chip logo detail',.72,.045,-11.7,2.25,-3.8,material(0xb83c38,.05,.55));
// RF shield can, centre-right
box('Wireless RF shield can',13.8,1.35,11.2,9.5,1.22,-.4,metal);
box('RF shield seam',13.2,.12,10.6,9.5,1.95,-.4,steel);
// microSD metal socket on left edge
box('microSD metal socket',15.2,1.6,10.4,-24.2,1.05,1.1,steel);
box('microSD socket opening',.12,.8,8.4,-31.86,1.12,1.1,black);
// Removable microSD storage card, shown partially inserted into the socket.
const sdCard=box('32 GB microSD card (storage)',11,.65,8.2,-30.9,1.18,1.1,black);
box('microSD gold contacts',8.2,.08,2.1,-30.9,1.56,3.65,gold);
box('microSD label surface',7.2,.035,4.2,-30.9,1.53,-.15,material(0x30383d,.02,.8));
// CSI camera FPC connector on right edge
box('CSI camera connector body',10.5,1.35,4.2,25.3,1.05,-4.8,black);
box('CSI connector white latch',10.2,.65,1.05,25.3,2.02,-6.2,ivory);
for(let i=0;i<22;i++)box('CSI gold contact',.22,.08,.65,20.5+i*.46,1.82,-4.1,gold);
// Generic camera module representation (exact sensor/module model not yet confirmed).
const cameraModule=new THREE.Group();
cameraModule.name='Camera module assembly (generic; verify exact model)';
cameraModule.position.set(51,4.5,-4.8);
board.add(cameraModule);
const cameraPcb=new THREE.Mesh(solidGeometry(25,1,24,1.2),material(0x174d3b,.08,.72));
cameraPcb.name='Camera module PCB';
cameraModule.add(cameraPcb);
const sensor=new THREE.Mesh(solidGeometry(7,.7,7,.55),material(0x252a30,.25,.35));
sensor.name='Camera image sensor package';
sensor.position.set(0,.82,0);
cameraModule.add(sensor);
for(let i=0;i<10;i++){
 const contact=new THREE.Mesh(solidGeometry(.42,.12,1.8,.05),gold);
 contact.name='Camera flex contact (illustrative)';
 contact.position.set(-12.15,.58,-4.8+(i-4.5)*.48);
 cameraModule.add(contact);
}
const lensBase=new THREE.Mesh(new THREE.CylinderGeometry(5.1,5.1,2.1,32),black);
lensBase.name='Camera lens housing';
lensBase.position.set(0,2.15,0);
cameraModule.add(lensBase);
const lensBarrel=new THREE.Mesh(new THREE.CylinderGeometry(3.7,4.4,4.2,32),material(0x171b20,.45,.24));
lensBarrel.name='Camera lens barrel';
lensBarrel.position.set(0,5.25,0);
cameraModule.add(lensBarrel);
for(const [radius,y] of [[4.05,3.55],[3.82,4.25],[3.82,5.35],[3.55,6.35]]){
 const ring=new THREE.Mesh(new THREE.TorusGeometry(radius,.22,8,36),material(0x444c53,.76,.26));
 ring.name='Camera lens retaining ring';
 ring.rotation.x=Math.PI/2;
 ring.position.set(0,y,0);
 cameraModule.add(ring);
}
const lensGlass=new THREE.Mesh(new THREE.CircleGeometry(3.2,32),new THREE.MeshPhysicalMaterial({color:0x173b59,metalness:.35,roughness:.08,clearcoat:1}));
lensGlass.name='Camera optical glass';
lensGlass.rotation.x=-Math.PI/2;
lensGlass.position.set(0,7.38,0);
cameraModule.add(lensGlass);
const lensReflection=new THREE.Mesh(new THREE.CircleGeometry(1.05,24),new THREE.MeshBasicMaterial({color:0x8dbbd0,transparent:true,opacity:.35}));
lensReflection.name='Camera lens reflected highlight';
lensReflection.rotation.x=-Math.PI/2;
lensReflection.position.set(-.7,7.405,-.5);
cameraModule.add(lensReflection);
for(let i=0;i<4;i++){
 const cap=new THREE.Mesh(solidGeometry(2.2,.45,1.3,.16),i%2?dark:ivory);
 cap.name='Camera module passive component';
 cap.position.set(-8+i*5,1.05,8.5);
 cameraModule.add(cap);
}
// Illustrative flexible ribbon from the Pi CSI connector to the camera board.
const cameraRibbonCurve=new THREE.CatmullRomCurve3([
 new THREE.Vector3(25.3,1.9,-4.8),
 new THREE.Vector3(32,2.2,-4.8),
 new THREE.Vector3(37.8,4.1,-4.8),
 new THREE.Vector3(39.2,5.08,-4.8)
]);
const cameraRibbon=new THREE.Mesh(flatCableGeometry(cameraRibbonCurve,4.6,.16,40),material(0x222629,.08,.54));
cameraRibbon.name='Flat camera FPC ribbon (connector adapter compatibility must be checked)';
board.add(cameraRibbon);
// Mini HDMI and dual micro USB ports at lower edge
function port(name,x,w,h,z=13.2){
 box(name+' metal shell',w,h,5.4,x,1.45,z,metal);
 box(name+' dark opening',w*.72,h*.48,.16,x,1.45,z+2.75,black);
 box(name+' inner tongue',w*.48,.22,.18,x,1.25,z+2.83,ivory);
}
port('Mini HDMI',-22,9.4,3.5);
port('USB OTG',-8.5,7.4,3.1);
port('PWR IN micro USB',2.3,7.4,3.1);
// Unpopulated 2x20 GPIO footprint: plated through-holes, no installed pins
for(let row=0;row<2;row++)for(let col=0;col<20;col++){
 const x=-24.13+col*2.54,z=-11.1+row*2.54;
 disc('GPIO plated pad',.78,.09,x,.66,z,gold);
 disc('GPIO through hole',.39,.11,x,.72,z,black);
}
// Small ICs, inductors, capacitors and connectors
box('Power management IC',4.1,.9,3.6,18,1.05,7,chip);
box('Power inductor',3.4,1.1,3.2,14,1.15,7,steel);
for(let i=0;i<12;i++){
 const x=13+(i%4)*3.1,z=-8+Math.floor(i/4)*3.4;
 box('Small SMD component',1.25,.55,1.05,x,.93,z,i%2?dark:ivory);
 box('Solder pad',.45,.12,1.1,x-0.82,.66,z,gold);
 box('Solder pad',.45,.12,1.1,x+0.82,.66,z,gold);
}
// Fine white silkscreen marks around the main packages, matched to the reference photo.
const ink=material(0xd7e4d9,.05,.7);
const gpioOutline=material(0xe1e7df,.02,.8);
for(const [w,d,x,z] of [[50.2,.22,0,-12.65],[50.2,.22,0,-6.05],[.22,6.6,-25,-9.35],[.22,6.6,25,-9.35]]){
 box('GPIO header silkscreen border',w,.035,d,x,.64,z,gpioOutline);
}
box('GPIO pin 1 square silkscreen',1.25,.04,1.25,-24.13,.67,-11.1,gpioOutline);
// RF shield folded seam details.
for(const [x,z,w,d] of [[2.7,-6,.18,9.5],[16.3,-.4,.18,10.4],[9.5,-6,12.8,.16],[9.5,5.2,12.8,.16]]){
 box('RF shield folded seam',w,.08,d,x,1.92,z,steel);
}
for(let i=0;i<6;i++)box('Silkscreen marking',1.3,.025,.12,-17+i*2.1, .625,7,ink);
// Board edge copper and subtle PCB outline
const edge=new THREE.LineSegments(new THREE.EdgesGeometry(solidGeometry(65,1.2,30,.8)),new THREE.LineBasicMaterial({color:0x78b997}));
board.add(edge);
board.rotation.y=-.12;
printedLabel(board,'Pi board silkscreen',['Raspberry Pi','ZERO 2 W'],23,4,-15,.64,10,'#d7e4d9');
cameraModule.position.applyAxisAngle(new THREE.Vector3(0,1,0),-.12);
board.remove(cameraModule);
scene.add(cameraModule);
cameraModule.rotation.y=-.12;

// Generic illustrative 3.5-inch HDMI touchscreen; no exact display SKU is verified.
// The 93.44 x 60.00 mm board outline is a visual reference, not a confirmed product dimension.
const display=new THREE.Group();
scene.add(display);
display.position.set(0,22,0);
const displayPcb=material(0x202a30,.12,.65);
const bezel=material(0x080b10,.12,.28);
const glass=new THREE.MeshPhysicalMaterial({color:0x101a28,metalness:.12,roughness:.1,clearcoat:1,clearcoatRoughness:.06});
function makeDisplayTexture(){
 const canvas=document.createElement('canvas');
 canvas.width=1024;
 canvas.height=680;
 const ctx=canvas.getContext('2d');
 const background=ctx.createLinearGradient(0,0,1024,680);
 background.addColorStop(0,'#142d39');
 background.addColorStop(.55,'#1b4754');
 background.addColorStop(1,'#172a43');
 ctx.fillStyle=background;
 ctx.fillRect(0,0,1024,680);
 ctx.fillStyle='rgba(255,255,255,.92)';
 ctx.font='600 35px sans-serif';
 ctx.fillText('09:41',52,69);
 ctx.font='22px sans-serif';
 ctx.fillStyle='rgba(255,255,255,.72)';
 ctx.textAlign='right';
 ctx.fillText('Wi-Fi   100%',972,65);
 ctx.textAlign='left';
 ctx.fillStyle='rgba(211,240,234,.62)';
 ctx.font='500 24px sans-serif';
 ctx.fillText('MODULAR PHONE LAB',54,142);
 ctx.fillStyle='#f0f7f5';
 ctx.font='600 48px sans-serif';
 ctx.fillText('Assembly status',54,208);
 ctx.fillStyle='rgba(255,255,255,.68)';
 ctx.font='26px sans-serif';
 ctx.fillText('Pi Zero 2 W  ·  Concept build',54,254);
 const cards=[
  {label:'POWER',value:'UNVERIFIED',color:'#e4ae54'},
  {label:'DISPLAY',value:'HDMI LINK',color:'#74c8ad'},
  {label:'CAMERA',value:'CSI MODULE',color:'#8db8e8'}
 ];
 cards.forEach((card,index)=>{
  const y=314+index*102;
  ctx.fillStyle='rgba(8,20,29,.46)';
  ctx.beginPath();
  ctx.roundRect(48,y,928,80,16);
  ctx.fill();
  ctx.fillStyle=card.color;
  ctx.beginPath();
  ctx.arc(82,y+40,11,0,Math.PI*2);
  ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.56)';
  ctx.font='500 20px sans-serif';
  ctx.fillText(card.label,118,y+34);
  ctx.fillStyle='#f1f5f4';
  ctx.font='600 22px sans-serif';
  ctx.textAlign='right';
  ctx.fillText(card.value,944,y+46);
  ctx.textAlign='left';
 });
 const texture=new THREE.CanvasTexture(canvas);
 texture.colorSpace=THREE.SRGBColorSpace;
 texture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4);
 return texture;
}
const lcd=new THREE.MeshStandardMaterial({map:makeDisplayTexture(),roughness:.32,metalness:.04,emissive:0x142331,emissiveIntensity:.13});
function displayBox(name,w,h,d,x,y,z,mat){
 const m=new THREE.Mesh(solidGeometry(w,h,d),mat);m.name=name;m.position.set(x,y,z);display.add(m);return m;
}
// Module body and black front bezel
displayBox('3.5 inch touchscreen PCB',93.44,2.0,60,0,0,0,displayPcb);
displayBox('Touchscreen front bezel',93.44,.8,60,0,1.4,0,bezel);
// The panel surface is a visual mock-up, not a verified display SKU or measured active area.
displayBox('Capacitive touch glass (illustrative)',73.44,.28,48.96,0,1.96,0,glass);
displayBox('LCD interface mock-up (not a product screen)',70.8,.06,46.3,0,2.14,0,lcd);
// Thin glass rim highlights
const rimMat=material(0x59616a,.35,.22);
displayBox('Display top rim',75,.12,.35,0,2.18,-24.55,rimMat);
displayBox('Display bottom rim',75,.12,.35,0,2.18,24.55,rimMat);
// HDMI and USB touch connector housings on the edge (connector orientation is illustrative).
displayBox('Touchscreen micro HDMI connector',8,3.2,6,37,1.2,-22,metal);
displayBox('Touchscreen USB touch connector (exact socket TBD)',9,3.2,5,37,1.2,18,steel);
for(let i=0;i<5;i++){
 displayBox('Display side key',2.2,1.1,1.25,45.1,1.05,-10+i*5,steel);
}
// HDMI video link: Pi Zero 2 W mini-HDMI (Type C) to display full-size HDMI (Type A).
// Exploded-view cable is schematic; exact display connector must be checked on the purchased module.
const piHdmiStart=new THREE.Vector3(-22,1.55,15.9).applyAxisAngle(new THREE.Vector3(0,1,0),-.12);
const displayHdmiEnd=new THREE.Vector3(37,23.2,-22);
const hdmiCurve=new THREE.CatmullRomCurve3([
 piHdmiStart,
 new THREE.Vector3(-30,9,24),
 new THREE.Vector3(-12,28,35),
 new THREE.Vector3(18,30,15),
 new THREE.Vector3(32,26,-8),
 displayHdmiEnd
]);
const hdmiCable=new THREE.Mesh(new THREE.TubeGeometry(hdmiCurve,80,.72,10,false),material(0x17191c,.12,.42));
hdmiCable.name='Mini HDMI to full-size HDMI video cable';scene.add(hdmiCable);
function cablePlug(name,pos,rotY,length,mat){
 const g=new THREE.Group();g.name=name;g.position.copy(pos);g.rotation.y=rotY;scene.add(g);
 const shell=new THREE.Mesh(solidGeometry(length,2.5,5.5,.7),mat);g.add(shell);
 const tip=new THREE.Mesh(solidGeometry(2.2,1.6,4.2,.35),steel);tip.position.x=length/2+1;g.add(tip);
}
cablePlug('Mini HDMI Type C plug at Raspberry Pi',piHdmiStart,.0,7,black);
cablePlug('HDMI Type A plug at display',displayHdmiEnd,Math.PI,10,black);
// USB touch-data cable from Pi Zero 2 W USB OTG port to display touch input.
// Display-side connector type remains generic until exact display model is confirmed.
const piUsbStart=new THREE.Vector3(-8.5,1.45,15.9).applyAxisAngle(new THREE.Vector3(0,1,0),-.12);
const touchUsbEnd=new THREE.Vector3(37,23.2,18);
const touchUsbCurve=new THREE.CatmullRomCurve3([piUsbStart,new THREE.Vector3(7,8,25),new THREE.Vector3(18,26,35),new THREE.Vector3(31,28,31),touchUsbEnd]);
const touchUsbCable=new THREE.Mesh(new THREE.TubeGeometry(touchUsbCurve,72,.48,8,false),material(0x24272b,.1,.48));
touchUsbCable.name='USB touch data cable (connector type to verify)';scene.add(touchUsbCable);
// Four corner mounting holes in the display carrier (visual placeholders only).
for(const x of [-43,43])for(const z of [-26,26]){
 const ring=new THREE.Mesh(new THREE.CylinderGeometry(1.55,1.55,.22,24),gold);
 ring.position.set(x,1.12,z);display.add(ring);
 const hole=new THREE.Mesh(new THREE.CylinderGeometry(.85,.85,.24,24),black);
 hole.position.set(x,1.15,z);display.add(hole);
}


// Exploded-view rechargeable Li-Po battery pack; dimensions are illustrative until a specific cell is selected.
const batteryGroup=new THREE.Group();
batteryGroup.name='3.7V Li-Po battery pack (illustrative size; verify selected cell)';
batteryGroup.position.set(-5,8,-52);
scene.add(batteryGroup);
const pouchMat=material(0x9da5aa,.62,.38);
const pouch=new THREE.Mesh(solidGeometry(48,5,32,1.8),pouchMat);
pouch.name='Li-Po foil pouch cell';
batteryGroup.add(pouch);
const pouchSeam=new THREE.Mesh(solidGeometry(49,.35,2,.15),material(0x737d84,.45,.4));
pouchSeam.name='Battery pouch sealed edge';
pouchSeam.position.set(0,2.55,14.5);
batteryGroup.add(pouchSeam);
const batteryLabel=new THREE.Mesh(solidGeometry(24,.08,13,.035),material(0x252a2d,.05,.8));
batteryLabel.name='Battery label area (3.7V nominal)';
batteryLabel.position.set(0,2.57,0);
batteryGroup.add(batteryLabel);
printedLabel(batteryGroup,'Battery identification label',['1S Li-Po','VERIFY CELL'],23,8,0,2.63,0,'#e3e5e3');
const batteryLead=new THREE.Mesh(solidGeometry(10,.8,2,.3),material(0x25282a,.05,.7));
batteryLead.name='Battery lead cable';
batteryLead.position.set(28,1.7,-10);
batteryGroup.add(batteryLead);
const redWire=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
 new THREE.Vector3(28,1.7,-10),new THREE.Vector3(34,2,-10),new THREE.Vector3(39,2,-7)
]),16,.42,8,false),material(0xb83232,.05,.55));
redWire.name='Battery positive lead (illustrative)';
batteryGroup.add(redWire);
const blackWire=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
 new THREE.Vector3(28,1.7,-12),new THREE.Vector3(34,1.8,-13),new THREE.Vector3(39,1.8,-15)
]),16,.42,8,false),black);
blackWire.name='Battery negative lead (illustrative)';
batteryGroup.add(blackWire);

// Generic single-cell Li-Po charger/protection module; exact board layout and pinout depend on the purchased module.
const chargeBoard=new THREE.Group();
chargeBoard.name='1S Li-Po charger and protection board (generic; verify exact module)';
chargeBoard.position.set(56,7,-47);
scene.add(chargeBoard);
const chargePcb=new THREE.Mesh(solidGeometry(30,1.2,19,1),material(0x087747,.08,.72));
chargePcb.name='Charger module PCB';
chargeBoard.add(chargePcb);
printedLabel(chargeBoard,'Generic charger silkscreen',['CHARGER','PART TBD'],16,3,0,.62,7,'#d7e4d9');
function chargePart(name,w,h,d,x,y,z,mat){
 const m=new THREE.Mesh(solidGeometry(w,h,d),mat);
 m.name=name;m.position.set(x,y,z);chargeBoard.add(m);return m;
}
chargePart('Li-Po charger IC package',5,.9,5,-4,1.05,-2,chip);
chargePart('Battery protection controller',3.5,.8,3.5,5,1.05,-2,chip);
chargePart('Protection MOSFET pair',6,.8,3,5,1.05,3,dark);
chargePart('USB-C charging input socket (illustrative)',8,3.2,5,-12,1.5,0,metal);
chargePart('Charge status LED',1,.5,1,-8,1.2,-6,material(0x38d66b,.1,.3));
chargePart('Current sense resistor',3,.6,2,0,1.05,5,steel);
for(let i=0;i<4;i++){
 const pad=chargePart('Module connection pad',2,.18,3,10.5,0,-6+i*4,gold);
}
// 1-cell Li-Po to regulated 5V boost converter; select a module rated for the Pi's peak current.
const boostBoard=new THREE.Group();
boostBoard.name='1S Li-Po to 5V boost converter (current rating must be verified)';
boostBoard.position.set(57,7,-12);
scene.add(boostBoard);
const boostPcb=new THREE.Mesh(solidGeometry(31,1.2,21,1),material(0x126343,.08,.72));
boostPcb.name='5V boost converter PCB';
boostBoard.add(boostPcb);
printedLabel(boostBoard,'Generic boost silkscreen',['5V REGULATOR','RATING TBD'],20,3,-1,.62,7.8,'#d7e4d9');
function boostPart(name,w,h,d,x,y,z,mat){
 const m=new THREE.Mesh(solidGeometry(w,h,d),mat);
 m.name=name;m.position.set(x,y,z);boostBoard.add(m);return m;
}
boostPart('Boost converter inductor',7,4,7,-5,2.6,-2,steel);
boostPart('Boost converter IC',5,.9,4,4,1.1,-3,chip);
boostPart('Input capacitor',3,2.2,3,-11,2,-5,ivory);
boostPart('Output capacitor',3,2.2,3,10,2,-5,ivory);
boostPart('5V output connector (illustrative)',6,3.2,5,12,1.7,7,metal);
boostPart('Battery input connector (illustrative)',6,3.2,5,-12,1.7,7,metal);
// Main battery power switch (generic SPST slide switch; verify the purchased switch rating and pinout).
const powerSwitch=new THREE.Group();
powerSwitch.name='Main power ON/OFF switch (generic SPST)';
powerSwitch.position.set(56,8,22);
scene.add(powerSwitch);
const switchBase=new THREE.Mesh(solidGeometry(22,2.5,12,1),material(0x242a30,.2,.65));
switchBase.name='Power switch housing';powerSwitch.add(switchBase);
const switchSlider=new THREE.Mesh(solidGeometry(9,3,8,1.2),material(0x9ba4ad,.25,.4));
switchSlider.name='ON/OFF slider';switchSlider.position.set(-2,2.4,0);powerSwitch.add(switchSlider);
const switchTermMat=material(0xb88a3b,.35,.35);
for(const x of [-7,0,7]){
 const terminal=new THREE.Mesh(solidGeometry(2.2,1,3,.25),switchTermMat);
 terminal.name='Switch solder terminal';terminal.position.set(x,-1.2,0);powerSwitch.add(terminal);
}
// Generic miniature phone speaker assembly; dimensions and connector are illustrative until the exact speaker is confirmed.
const speakerGroup=new THREE.Group();
speakerGroup.name='Miniature phone loudspeaker assembly (generic; verify impedance and power rating)';
speakerGroup.position.set(-57,8,25);
scene.add(speakerGroup);
const speakerFrameMat=material(0x333b40,.48,.42);
const speakerConeMat=material(0x171d22,.12,.68);
const speakerFrame=new THREE.Mesh(solidGeometry(30,3.2,20,1),speakerFrameMat);
speakerFrame.name='Speaker metal frame';
speakerGroup.add(speakerFrame);
const speakerMagnet=new THREE.Mesh(new THREE.CylinderGeometry(6.2,6.2,5,32),material(0x252a30,.22,.5));
speakerMagnet.name='Speaker magnet';
speakerMagnet.position.set(0,-4,0);
speakerGroup.add(speakerMagnet);
const speakerCone=new THREE.Mesh(new THREE.CylinderGeometry(2.2,8.2,2.4,40,1,true),speakerConeMat);
speakerCone.name='Speaker cone';
speakerCone.position.set(0,2.7,0);
speakerGroup.add(speakerCone);
const speakerDustCap=new THREE.Mesh(new THREE.SphereGeometry(2.5,24,12),black);
speakerDustCap.name='Speaker dust cap';
speakerDustCap.scale.y=.35;
speakerDustCap.position.set(0,3.9,0);
speakerGroup.add(speakerDustCap);
for(const x of [-11,11]){
 const terminal=new THREE.Mesh(solidGeometry(3,1.2,2.5,.25),gold);
 terminal.name='Speaker electrical terminal';
 terminal.position.set(x,2.2,0);
 speakerGroup.add(terminal);
}
// Generic mono audio power-amplifier module; exact IC, gain, supply range and speaker impedance must match the selected board.
const ampGroup=new THREE.Group();
ampGroup.name='Mono audio amplifier module (generic; verify exact board and speaker match)';
ampGroup.position.set(-56,8,-12);
scene.add(ampGroup);
const ampPcb=new THREE.Mesh(solidGeometry(28,1.2,19,1),material(0x087747,.08,.72));
ampPcb.name='Audio amplifier PCB';
ampGroup.add(ampPcb);
printedLabel(ampGroup,'Generic audio silkscreen',['AUDIO AMP','PART TBD'],17,3,-1,.62,7.7,'#d7e4d9');
function ampPart(name,w,h,d,x,y,z,mat){
 const m=new THREE.Mesh(solidGeometry(w,h,d),mat);
 m.name=name;m.position.set(x,y,z);ampGroup.add(m);return m;
}
ampPart('Audio amplifier IC package',7,1.6,7,-2,1.4,-1,chip);
ampPart('Audio input capacitor',3,2.1,3,-10,1.8,-5,ivory);
ampPart('Audio output capacitor',4,2.4,4,8,1.9,-5,ivory);
ampPart('Speaker output connector (illustrative)',6,3.2,5,10,1.8,6,metal);
ampPart('Power input connector (illustrative)',6,3.2,5,-11,1.8,6,metal);
ampPart('Audio input connector (illustrative)',5,2.8,4,0,1.6,7,steel);
for(let i=0;i<3;i++){
 ampPart('Amplifier passive component',2,.65,1.4,-7+i*5,.98,1,i%2?dark:gold);
}
// Generic MEMS microphone breakout representation; exact microphone interface and pinout depend on selected part.
const micGroup=new THREE.Group();
micGroup.name='MEMS microphone module (generic; verify interface and pinout)';
micGroup.position.set(-56,8,58);
scene.add(micGroup);
const micPcb=new THREE.Mesh(solidGeometry(19,1.2,15,1),material(0x087747,.08,.72));
micPcb.name='Microphone breakout PCB';
micGroup.add(micPcb);
printedLabel(micGroup,'Generic microphone silkscreen',['MIC MODULE','INTERFACE TBD'],17,3,0,.62,6,'#d7e4d9');
const micCan=new THREE.Mesh(solidGeometry(5.2,2.4,5.2,.8),metal);
micCan.name='MEMS microphone package';
micCan.position.set(0,1.8,0);
micGroup.add(micCan);
const micPort=new THREE.Mesh(new THREE.CylinderGeometry(1.1,.8,.18,24),black);
micPort.name='Microphone acoustic port';
micPort.position.set(0,3.05,0);
micGroup.add(micPort);
for(let i=0;i<4;i++){
 const pad=new THREE.Mesh(solidGeometry(2.2,.18,3,.08),gold);
 pad.name='Microphone module connection pad';
 pad.position.set(7.5,0,-5.2+i*3.45);
 micGroup.add(pad);
}
// External 2.4 GHz antenna representation; Pi Zero 2 W already has onboard wireless circuitry and a PCB antenna.
const antennaGroup=new THREE.Group();
antennaGroup.name='External Wi-Fi/Bluetooth antenna (optional; RF compatibility must be verified)';
antennaGroup.position.set(58,8,58);
scene.add(antennaGroup);
const antennaPcb=new THREE.Mesh(solidGeometry(25,1.1,12,1),material(0x087747,.08,.72));
antennaPcb.name='Antenna carrier PCB';
antennaGroup.add(antennaPcb);
const antennaElement=new THREE.Mesh(solidGeometry(18,.35,2.2,.1),gold);
antennaElement.name='Printed antenna trace (illustrative)';
antennaElement.position.set(-1,.8,0);
antennaGroup.add(antennaElement);
const antennaFeed=new THREE.Mesh(new THREE.CylinderGeometry(.65,.65,7,16),metal);
antennaFeed.name='Antenna feed connector (illustrative)';
antennaFeed.rotation.z=Math.PI/2;
antennaFeed.position.set(12,1.2,0);
antennaGroup.add(antennaFeed);
const antennaCableCurve=new THREE.CatmullRomCurve3([
 new THREE.Vector3(12,1.2,0),new THREE.Vector3(17,2.4,0),new THREE.Vector3(21,2.2,1)
]);
const antennaCable=new THREE.Mesh(new THREE.TubeGeometry(antennaCableCurve,20,.42,8,false),black);
antennaCable.name='RF coax pigtail (connector compatibility must be verified)';
antennaGroup.add(antennaCable);
// Cellular expansion: generic LTE modem plus nano-SIM socket. Pi Zero 2 W has no native SIM/cellular radio.
const cellularGroup=new THREE.Group();
cellularGroup.name='LTE cellular modem and nano-SIM reader (generic; verify modem bands, carrier and pinout)';
cellularGroup.position.set(58,8,88);
scene.add(cellularGroup);
const cellularPcb=new THREE.Mesh(solidGeometry(34,1.2,25,1),material(0x087747,.08,.72));
cellularPcb.name='LTE modem breakout PCB';
cellularGroup.add(cellularPcb);
printedLabel(cellularGroup,'Generic modem silkscreen',['LTE MODEM','BANDS TBD'],18,3,-12,.62,-8,'#d7e4d9');
const modemShield=new THREE.Mesh(solidGeometry(17,3.2,14,1.2),metal);
modemShield.name='LTE modem RF shield';
modemShield.position.set(-4,2.1,-1);
cellularGroup.add(modemShield);
const simSocket=new THREE.Mesh(solidGeometry(15,1.6,12,.8),steel);
simSocket.name='Nano-SIM card socket';
simSocket.position.set(10,1.5,2);
cellularGroup.add(simSocket);
const simCard=new THREE.Mesh(solidGeometry(11,.45,8,.35),gold);
simCard.name='Nano-SIM card (removable)';
simCard.position.set(10,2.5,2);
cellularGroup.add(simCard);
const modemConnector=new THREE.Mesh(solidGeometry(6,3,5,.65),black);
modemConnector.name='Modem host interface connector (USB/UART depends on module)';
modemConnector.position.set(-15,1.8,7);
cellularGroup.add(modemConnector);
const rfPort=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,4,20),metal);
rfPort.name='LTE antenna RF connector';
rfPort.rotation.z=Math.PI/2;
rfPort.position.set(-4,2,13);
cellularGroup.add(rfPort);

// Conceptual interconnect harness: lines indicate subsystem relationships, not validated pin-to-pin wiring.
const harnessMat=(color)=>new THREE.MeshStandardMaterial({color,metalness:.12,roughness:.55});
function harness(name,points,color,radius=.42){
 const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
 const cable=new THREE.Mesh(new THREE.TubeGeometry(curve,36,radius,8,false),harnessMat(color));
 cable.name=name+' (conceptual route; verify exact pinout before assembly)';
 scene.add(cable);
 return cable;
}
// Battery -> charger -> 5V boost -> master switch -> Pi power input.
harness('Battery positive lead to charger B+',[[ -5,9,-52],[18,13,-48],[40,12,-47],[56,9,-47]],0xc83232);
harness('Battery negative lead to charger B-',[[ -5,7,-54],[18,7,-55],[40,7,-53],[56,7,-50]],0x202428);
harness('Charger protected output to boost input',[[56,8,-40],[57,8,-30],[57,8,-22]],0xc83232);
harness('Regulated 5V path through power switch to Pi PWR IN',[[57,8,-1],[56,9,8],[56,9,22],[32,10,26],[10,5,22],[2.3,2,14]],0xe0b23d);
harness('Common ground return to Pi',[[56,6,-4],[56,5,10],[56,6,22],[30,5,29],[8,4,20]],0x30363b);
// Audio, microphone, cellular and RF subsystem links.
harness('Audio amplifier output to speaker',[[ -42,10,-12],[-48,11,-2],[-48,11,12],[-56,10,25]],0x4a9bd4);
harness('Microphone signal link to Pi audio interface',[[ -56,9,58],[-45,10,48],[-32,8,30],[-18,4,14]],0x66b77a,.32);
harness('LTE modem host data link to Pi (USB/UART choice depends on modem)',[[58,9,88],[44,10,72],[30,8,50],[18,5,26],[2,3,16]],0x9b79d0,.5);
harness('LTE modem RF coax to external antenna',[[54,10,101],[62,12,88],[68,12,72],[68,11,58]],0x262b30,.32);
// USB-C charging/data receptacle representation; exact footprint and pinout depend on selected connector board.
const usbCGroup=new THREE.Group();
usbCGroup.name='USB-C receptacle module (generic; verify footprint, CC wiring and power design)';
usbCGroup.position.set(58,8,122);
scene.add(usbCGroup);
const usbPcb=new THREE.Mesh(solidGeometry(24,1.2,18,1),material(0x087747,.08,.72));
usbPcb.name='USB-C breakout PCB';
usbCGroup.add(usbPcb);
printedLabel(usbCGroup,'Generic USB-C silkscreen',['USB-C','POWER DESIGN TBD'],19,3,0,.62,6.8,'#d7e4d9');
const usbShell=new THREE.Mesh(solidGeometry(10,4.2,5.5,1.8),metal);
usbShell.name='USB-C metal receptacle shell';
usbShell.position.set(0,2.4,-7);
usbCGroup.add(usbShell);
const usbOpening=new THREE.Mesh(solidGeometry(6.8,1.8,.18,.08),black);
usbOpening.name='USB-C receptacle opening';
usbOpening.position.set(0,2.45,-4.18);
usbCGroup.add(usbOpening);
const usbTongue=new THREE.Mesh(solidGeometry(5.2,.45,.5,.18),ivory);
usbTongue.name='USB-C connector tongue (illustrative)';
usbTongue.position.set(0,2.2,-3.9);
usbCGroup.add(usbTongue);
for(let i=0;i<6;i++){
 const pad=new THREE.Mesh(solidGeometry(1.25,.16,2.2,.07),gold);
 pad.name='USB-C breakout connection pad';
 pad.position.set(-7+i*2.8,.72,5);
 usbCGroup.add(pad);
}
// Generic coin-type ERM vibration motor assembly; voltage, size and drive circuit must match the selected motor.
const vibrationGroup=new THREE.Group();
vibrationGroup.name='ERM vibration motor module (generic; verify rated voltage and driver)';
vibrationGroup.position.set(-58,8,122);
scene.add(vibrationGroup);
const motorCan=new THREE.Mesh(new THREE.CylinderGeometry(9,9,4.5,40),steel);
motorCan.name='Coin vibration motor metal can';
motorCan.rotation.x=Math.PI/2;
vibrationGroup.add(motorCan);
const motorCap=new THREE.Mesh(new THREE.CylinderGeometry(8.2,8.2,.8,40),material(0x9da7ad,.7,.3));
motorCap.name='Vibration motor cover';
motorCap.rotation.x=Math.PI/2;
motorCap.position.z=2.4;
vibrationGroup.add(motorCap);
const eccentricWeight=new THREE.Mesh(solidGeometry(7,3,3,.7),dark);
eccentricWeight.name='Eccentric rotating mass (internal illustrative detail)';
eccentricWeight.position.set(2,1,0);
vibrationGroup.add(eccentricWeight);
for(const x of [-3,3]){
 const pad=new THREE.Mesh(solidGeometry(2,.5,4,.2),gold);
 pad.name='Vibration motor electrical terminal';
 pad.position.set(x,-9,0);
 vibrationGroup.add(pad);
}
function resize(){
 const w=host.clientWidth,h=host.clientHeight;
 if(!w||!h)return;
 camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);
}
new ResizeObserver(resize).observe(host);
function animate(){requestAnimationFrame(animate);controls.update();renderer.render(scene,camera);}

const components=[
 {id:'pi-board',root:board},
 {id:'display',root:display},
 {id:'camera',root:cameraModule},
 {id:'battery',root:batteryGroup},
 {id:'charger',root:chargeBoard},
 {id:'boost',root:boostBoard},
 {id:'switch',root:powerSwitch},
 {id:'speaker',root:speakerGroup},
 {id:'amplifier',root:ampGroup},
 {id:'microphone',root:micGroup},
 {id:'wifi-antenna',root:antennaGroup},
 {id:'lte',root:cellularGroup},
 {id:'usb-c',root:usbCGroup},
 {id:'vibration',root:vibrationGroup}
].map(item=>({...item,...componentCatalog.find(entry=>entry.id===item.id)}));
const rootToComponent=new Map(components.map(component=>[component.root,component]));
const homePositions=new Map(components.map(component=>[component.id,component.root.position.clone()]));
const listElement=document.querySelector('#component-list');
const detailsPanel=document.querySelector('#details-panel');
const detailsEmpty=document.querySelector('#details-empty');
const detailsContent=document.querySelector('#details-content');
const wiringPanel=document.querySelector('#wiring-panel');
const raycaster=new THREE.Raycaster();
const pointer=new THREE.Vector2();
const dragPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
const dragOffset=new THREE.Vector3();
const dragPoint=new THREE.Vector3();
const pointerDown=new THREE.Vector2();
const selectionBox=new THREE.BoxHelper(board,0x1b8a6d);
selectionBox.visible=false;
scene.add(selectionBox);
let selectedComponent=null;
let selectedPart='';
let moving=false;
let pointerMoved=false;
let dragged=false;
let toastTimer;
const routeObjects=[];
scene.traverse(object=>{
 if(object.isMesh&&(/conceptual route|HDMI to full-size HDMI|USB touch data cable|Camera FPC ribbon/.test(object.name)))routeObjects.push(object);
});

function showToast(message){
 const toast=document.querySelector('#toast');
 toast.textContent=message;
 toast.classList.add('visible');
 clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>toast.classList.remove('visible'),2200);
}
function findComponent(object){
 for(let node=object;node;node=node.parent){
  const found=rootToComponent.get(node);
  if(found)return found;
 }
 return null;
}
function setSelected(component,part=''){
 selectedComponent=component;
 selectedPart=part;
 selectionBox.visible=Boolean(component);
 if(component){
  selectionBox.setFromObject(component.root);
  document.querySelectorAll('.component-row').forEach(row=>row.classList.toggle('selected',row.dataset.component===component.id));
  document.querySelector('#detail-name').textContent=component.name;
  document.querySelector('#detail-kind').textContent=part&&part!==component.name?`${component.kind} · ${part}`:component.kind;
  document.querySelector('#detail-dimensions').textContent=component.dimensions;
  document.querySelector('#detail-description').textContent=component.detail;
  const confidence=document.querySelector('#detail-confidence');
  confidence.textContent=component.confidence;
  confidence.classList.toggle('verified',component.confidence==='Verified outline');
  const source=document.querySelector('#detail-source');
  if(component.source){
   source.href=component.source;
   source.textContent=`${component.sourceLabel} ↗`;
   source.hidden=false;
  }else source.hidden=true;
  detailsEmpty.hidden=true;
  detailsContent.hidden=false;
  detailsPanel.hidden=false;
  selectionBox.setFromObject(component.root);
 }else{
  document.querySelectorAll('.component-row').forEach(row=>row.classList.remove('selected'));
  detailsContent.hidden=true;
  detailsEmpty.hidden=false;
  detailsPanel.hidden=false;
  document.querySelector('#move-component').setAttribute('aria-pressed','false');
  document.querySelector('#toggle-move').setAttribute('aria-pressed','false');
  moving=false;
 }
}
function updateComponentCount(){
 const visible=components.filter(component=>component.root.visible).length;
 document.querySelector('#component-count').textContent=`${visible}/${components.length}`;
}
function buildComponentList(){
 listElement.replaceChildren();
 for(const component of components){
  const row=document.createElement('div');
  row.className='component-row';
  row.dataset.component=component.id;
  const select=document.createElement('button');
  select.type='button';
  select.className='component-select';
  select.setAttribute('aria-label',`Inspect ${component.name}`);
  const name=document.createElement('span');
  name.className='component-name';
  name.textContent=component.name;
  const meta=document.createElement('span');
  meta.className='component-meta';
  meta.textContent=component.kind;
  if(component.confidence!=='Verified outline'){
   const tag=document.createElement('span');
   tag.className='confidence-mini';
   tag.textContent='ILLUSTRATIVE';
   meta.append(tag);
  }
  select.append(name,meta);
  select.addEventListener('click',()=>setSelected(component,component.name));
  const visibility=document.createElement('button');
  visibility.type='button';
  visibility.className='visibility-button';
  visibility.setAttribute('aria-label',`${component.root.visible?'Remove':'Add'} ${component.name} ${component.root.visible?'from':'to'} view`);
  visibility.setAttribute('aria-pressed',String(component.root.visible));
  visibility.textContent=component.root.visible?'◉':'○';
  visibility.addEventListener('click',()=>{
   component.root.visible=!component.root.visible;
   visibility.textContent=component.root.visible?'◉':'○';
   visibility.setAttribute('aria-pressed',String(component.root.visible));
   visibility.setAttribute('aria-label',`${component.root.visible?'Remove':'Add'} ${component.name} ${component.root.visible?'from':'to'} view`);
   if(!component.root.visible&&selectedComponent===component)setSelected(null);
   updateComponentCount();
  });
  row.append(select,visibility);
  listElement.append(row);
 }
 updateComponentCount();
}
function populateWiringReference(){
 const facts=document.querySelector('#verified-facts');
 const routes=document.querySelector('#route-list');
 for(const fact of verifiedPiFacts){
  const row=document.createElement('article');
  row.className='reference-row';
  const title=document.createElement('strong');
  title.textContent=fact.subject;
  const copy=document.createElement('p');
  copy.textContent=fact.value;
  const link=document.createElement('a');
  link.href=fact.source;
  link.target='_blank';
  link.rel='noreferrer';
  link.textContent=`${fact.sourceLabel} ↗`;
  row.append(title,copy,link);
  facts.append(row);
 }
 for(const route of conceptualRoutes){
  const row=document.createElement('article');
  row.className='route-row';
  const title=document.createElement('strong');
  title.textContent=route.name;
  const copy=document.createElement('p');
  copy.textContent=route.signal;
  const status=document.createElement('span');
  status.textContent=route.status;
  row.append(title,copy,status);
  routes.append(row);
 }
}
function componentForIntersection(event){
 const rect=renderer.domElement.getBoundingClientRect();
 pointer.set(((event.clientX-rect.left)/rect.width)*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
 raycaster.setFromCamera(pointer,camera);
 const hits=raycaster.intersectObjects(components.map(component=>component.root),true);
 return hits.length?{component:findComponent(hits[0].object),object:hits[0].object,point:hits[0].point}:null;
}
function focusObject(object){
 scene.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(object);
 if(bounds.isEmpty())return;
 const sphere=bounds.getBoundingSphere(new THREE.Sphere());
 const direction=camera.position.clone().sub(controls.target).normalize();
 const distance=Math.max(sphere.radius*2.7,sphere.radius/Math.sin(THREE.MathUtils.degToRad(camera.fov/2))*1.12,35);
 controls.target.copy(sphere.center);
 camera.position.copy(sphere.center).addScaledVector(direction,distance);
 camera.near=Math.max(.1,distance/1500);
 camera.far=Math.max(1600,distance*6);
 camera.updateProjectionMatrix();
 controls.update();
}
function fitAssembly(){
 scene.updateMatrixWorld(true);
 const bounds=new THREE.Box3();
 for(const component of components)if(component.root.visible)bounds.expandByObject(component.root);
 if(bounds.isEmpty())return;
 const sphere=bounds.getBoundingSphere(new THREE.Sphere());
 const direction=camera.position.clone().sub(controls.target).normalize();
 const distance=Math.max(sphere.radius/Math.sin(THREE.MathUtils.degToRad(camera.fov/2))*1.1,80);
 controls.target.copy(sphere.center);
 camera.position.copy(sphere.center).addScaledVector(direction,distance);
 camera.near=Math.max(.1,distance/1500);
 camera.far=Math.max(1800,distance*5);
 camera.updateProjectionMatrix();
 controls.update();
}
function setMoveMode(enabled){
 moving=Boolean(enabled&&selectedComponent);
 document.querySelector('#toggle-move').setAttribute('aria-pressed',String(moving));
 document.querySelector('#move-component').setAttribute('aria-pressed',String(moving));
 renderer.domElement.style.cursor=moving?'grab':'';
 if(moving)showToast('Move mode: drag the selected component');
}
function savedAssembly(){
 return {
  version:1,
  components:Object.fromEntries(components.map(component=>[component.id,{
   visible:component.root.visible,
   position:component.root.position.toArray()
  }]))
 };
}
function restoreAssembly(data){
 if(!data||data.version!==1||!data.components||typeof data.components!=='object')throw new Error('Saved assembly has an unsupported format.');
 for(const component of components){
  const state=data.components[component.id];
  if(!state)continue;
  if(typeof state.visible==='boolean')component.root.visible=state.visible;
  if(Array.isArray(state.position)&&state.position.length===3&&state.position.every(Number.isFinite))component.root.position.fromArray(state.position);
 }
 buildComponentList();
 setSelected(null);
}
function saveAssembly(){
 try{
  localStorage.setItem('modular-phone-assembly-v1',JSON.stringify(savedAssembly()));
  document.querySelector('#save-status').textContent='SAVED LOCALLY';
  showToast('Assembly saved on this device');
 }catch(error){
  showToast(`Could not save assembly: ${error.message}`);
 }
}
function resetAssembly(){
 for(const component of components){
  component.root.position.copy(homePositions.get(component.id));
  component.root.visible=true;
 }
 buildComponentList();
 setSelected(null);
 document.querySelector('#save-status').textContent='LOCAL ONLY';
 fitAssembly();
 showToast('Default assembly restored');
}
function openWiring(){
 wiringPanel.hidden=false;
 detailsPanel.hidden=true;
}
function closeWiring(){
 wiringPanel.hidden=true;
 detailsPanel.hidden=!selectedComponent;
}

buildComponentList();
populateWiringReference();
try{
 const saved=localStorage.getItem('modular-phone-assembly-v1');
 if(saved){
  restoreAssembly(JSON.parse(saved));
  document.querySelector('#save-status').textContent='SAVED LOCALLY';
 }
}catch(error){
 showToast(`Could not restore saved assembly: ${error.message}`);
}
fitAssembly();

document.querySelector('#save-assembly').addEventListener('click',saveAssembly);
document.querySelector('#reset-assembly').addEventListener('click',resetAssembly);
document.querySelector('#home-view').addEventListener('click',fitAssembly);
document.querySelector('#focus-selected').addEventListener('click',()=>selectedComponent?focusObject(selectedComponent.root):fitAssembly());
document.querySelector('#open-wiring').addEventListener('click',openWiring);
document.querySelector('#close-wiring').addEventListener('click',closeWiring);
document.querySelector('#toggle-wiring').addEventListener('click',event=>{
 const enabled=event.currentTarget.getAttribute('aria-pressed')!=='true';
 event.currentTarget.setAttribute('aria-pressed',String(enabled));
 routeObjects.forEach(route=>route.visible=enabled);
 document.querySelector('#view-caption').textContent=enabled?'Exploded concept · units in mm where verified':'Exploded concept · routes hidden';
});
document.querySelector('#close-details').addEventListener('click',()=>setSelected(null));
document.querySelector('#toggle-move').addEventListener('click',event=>setMoveMode(event.currentTarget.getAttribute('aria-pressed')!=='true'));
document.querySelector('#move-component').addEventListener('click',()=>setMoveMode(!moving));
document.querySelector('#show-all').addEventListener('click',()=>{
 components.forEach(component=>component.root.visible=true);
 buildComponentList();
});
document.querySelector('#hide-all').addEventListener('click',()=>{
 for(const component of components)if(component.id!=='pi-board')component.root.visible=false;
 setSelected(null);
 buildComponentList();
});
document.querySelector('#collapse-components').addEventListener('click',event=>{
 const collapsed=document.querySelector('.component-panel').classList.toggle('collapsed');
 document.querySelector('#component-panel-body').hidden=collapsed;
 event.currentTarget.setAttribute('aria-expanded',String(!collapsed));
 event.currentTarget.setAttribute('aria-label',collapsed?'Expand components':'Collapse components');
 event.currentTarget.textContent=collapsed?'›':'‹';
});

renderer.domElement.addEventListener('pointerdown',event=>{
 pointerDown.set(event.clientX,event.clientY);
 pointerMoved=false;
 dragged=false;
 if(!moving||!selectedComponent||event.button!==0)return;
 const hit=componentForIntersection(event);
 if(!hit||hit.component!==selectedComponent)return;
 scene.updateMatrixWorld(true);
 const worldPosition=selectedComponent.root.getWorldPosition(new THREE.Vector3());
 dragPlane.constant=-worldPosition.y;
 if(raycaster.ray.intersectPlane(dragPlane,dragPoint)){
  dragOffset.copy(worldPosition).sub(dragPoint);
  renderer.domElement.setPointerCapture(event.pointerId);
  controls.enabled=false;
  renderer.domElement.style.cursor='grabbing';
  dragged=true;
 }
});
renderer.domElement.addEventListener('pointermove',event=>{
 if(!dragged){
  if(Math.hypot(event.clientX-pointerDown.x,event.clientY-pointerDown.y)>4)pointerMoved=true;
  return;
 }
 const rect=renderer.domElement.getBoundingClientRect();
 pointer.set(((event.clientX-rect.left)/rect.width)*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
 raycaster.setFromCamera(pointer,camera);
 if(!raycaster.ray.intersectPlane(dragPlane,dragPoint))return;
 const desiredWorld=dragPoint.clone().add(dragOffset);
 selectedComponent.root.parent.worldToLocal(desiredWorld);
 selectedComponent.root.position.copy(desiredWorld);
 selectionBox.setFromObject(selectedComponent.root);
});
function finishPointer(event){
 if(dragged){
  dragged=false;
  controls.enabled=true;
  renderer.domElement.style.cursor=moving?'grab':'';
  if(renderer.domElement.hasPointerCapture(event.pointerId))renderer.domElement.releasePointerCapture(event.pointerId);
  return;
 }
 if(pointerMoved)return;
 const hit=componentForIntersection(event);
 if(hit?.component)setSelected(hit.component,hit.object.name);
 else setSelected(null);
}
renderer.domElement.addEventListener('pointerup',finishPointer);
renderer.domElement.addEventListener('pointercancel',event=>{
 dragged=false;
 controls.enabled=true;
 renderer.domElement.style.cursor=moving?'grab':'';
 if(renderer.domElement.hasPointerCapture(event.pointerId))renderer.domElement.releasePointerCapture(event.pointerId);
});
window.addEventListener('keydown',event=>{
 if(event.key==='Escape'){
  if(!wiringPanel.hidden)closeWiring();
  else setMoveMode(false);
 }
});
window.addEventListener('storage',event=>{
 if(event.key!=='modular-phone-assembly-v1'||!event.newValue)return;
 try{restoreAssembly(JSON.parse(event.newValue));}
 catch(error){showToast(`Could not restore assembly: ${error.message}`);}
});
animate();

