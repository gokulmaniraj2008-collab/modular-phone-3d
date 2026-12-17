import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const host=document.querySelector('#viewer');
const scene=new THREE.Scene();scene.background=new THREE.Color('#0e1729');
const camera=new THREE.PerspectiveCamera(38,host.clientWidth/host.clientHeight,.1,1000);camera.position.set(75,65,90);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(host.clientWidth,host.clientHeight);host.appendChild(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.target.set(0,0,0);
scene.add(new THREE.HemisphereLight(0xffffff,0x53617d,2));const light=new THREE.DirectionalLight(0xffffff,2.3);light.position.set(80,100,90);scene.add(light);
const grid=new THREE.GridHelper(130,26,0x34445f,0x233149);grid.position.y=-8;scene.add(grid);
const board=new THREE.Group();scene.add(board);
const mat=(color,metalness=0,roughness=.6)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
const pcb=mat(0x167b58,.15,.65),black=mat(0x151b25,.25,.4),silver=mat(0x9ba8b8,.7,.3),gold=mat(0xc49a45,.65,.35),white=mat(0xdce5e8,.1,.5);
function box(name,w,h,d,x,y,z,material){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.name=name;m.position.set(x,y,z);board.add(m);return m;}
function cylinder(name,r,h,x,y,z,material){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,24),material);m.name=name;m.position.set(x,y,z);board.add(m);return m;}
// Approximate Zero 2 W PCB outline and mounting holes
box('Green PCB',65,1.2,30,0,0,0,pcb);
const holeMat=mat(0x0e1729);for(const x of [-29,29])for(const z of [-12,12])cylinder('Mounting hole',1.5,1.4,x,.1,z,holeMat);
// Main processor and RAM packages
box('BCM2710A1 processor',10,1.6,10,-7,.95,-2,black);
box('LPDDR2 RAM',8,1.4,8,7,.9,-2,black);
box('Power management IC',5,1.1,5,20,.85,-7,black);
box('Wireless module',9,1.1,7,20,.85,4,black);
// Mini HDMI and micro USB connector housings along board edge
box('Mini HDMI connector',9,3.4,5,-27,1.3,-10,silver);
box('USB power connector',7,3.2,5,-13,1.2,-10,silver);
box('USB OTG connector',7,3.2,5,-3,1.2,-10,silver);
// Camera ribbon connector
box('CSI camera connector',17,2,4,19,1.2,-11,black);
box('CSI latch',16,.8,1,19,2.4,-11,white);
// GPIO through-hole header representation
for(let i=0;i<20;i++){const x=-22+(i%2)*2.54;const z=10-Math.floor(i/2)*1.0;box('GPIO pin',.7,3,.7,x,1.8,z,gold);}
box('GPIO header base',4,1.2,22,-21,.8,0,black);
// microSD slot on underside hint, positioned as visible side detail
box('microSD card slot',16,1.4,11,15,-1.2,0,silver);
for(let i=0;i<14;i++)box('Small component',1.2,.7,1.1,-20+(i%7)*5,.9,5+Math.floor(i/7)*3,black);
const outline=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(65,1.2,30)),new THREE.LineBasicMaterial({color:0x8be0c0}));board.add(outline);
const reset=()=>{camera.position.set(75,65,90);controls.target.set(0,0,0);controls.update();};document.querySelector('#resetView').addEventListener('click',reset);
function resize(){const w=host.clientWidth,h=host.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);}new ResizeObserver(resize).observe(host);
function animate(){requestAnimationFrame(animate);controls.update();renderer.render(scene,camera);}animate();