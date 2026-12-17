import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { STLExporter } from 'three/addons/exporters/STLExporter.js';

const host = document.querySelector('#viewer');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#0e1729');
const camera = new THREE.PerspectiveCamera(38, host.clientWidth / host.clientHeight, 0.1, 1000);
camera.position.set(175, 145, 205);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(host.clientWidth, host.clientHeight);
host.appendChild(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 0, 0);

scene.add(new THREE.HemisphereLight(0xffffff, 0x53617d, 2));
const keyLight = new THREE.DirectionalLight(0xffffff, 2);
keyLight.position.set(100, 160, 120);
scene.add(keyLight);
const grid = new THREE.GridHelper(260, 26, 0x34445f, 0x233149);
grid.position.y = -82;
scene.add(grid);

const root = new THREE.Group();
scene.add(root);
const phone = { height: 150, width: 72, thickness: 12 };
const enabled = { display: true, board: true, battery: true, camera: true, speaker: true };
const materials = {
 body: new THREE.MeshStandardMaterial({ color: 0x27364d, metalness: .55, roughness: .35 }),
 display: new THREE.MeshStandardMaterial({ color: 0x172d42, metalness: .25, roughness: .2 }),
 board: new THREE.MeshStandardMaterial({ color: 0x167b65, roughness: .7 }),
 battery: new THREE.MeshStandardMaterial({ color: 0xb7c4d4, metalness: .25, roughness: .45 }),
 camera: new THREE.MeshStandardMaterial({ color: 0x17202d, metalness: .8, roughness: .2 }),
 speaker: new THREE.MeshStandardMaterial({ color: 0x9ba9bc, metalness: .7, roughness: .35 })
};
const parts = {};
function addPart(name, geometry, material, position) {
 const mesh = new THREE.Mesh(geometry, material);
 mesh.name = name;
 mesh.userData.label = name;
 mesh.position.set(...position);
 root.add(mesh);
 parts[name] = mesh;
 return mesh;
}
function rebuild() {
 root.clear();
 Object.keys(parts).forEach(k => delete parts[k]);
 const { height: h, width: w, thickness: t } = phone;
 const body = addPart('Phone body', new THREE.BoxGeometry(w, t, h), materials.body, [0, 0, 0]);
 if (enabled.display) addPart('Display', new THREE.BoxGeometry(w - 7, .8, h - 16), materials.display, [0, t / 2 + .45, 0]);
 if (enabled.board) addPart('Main board', new THREE.BoxGeometry(w * .76, 2, h * .25), materials.board, [0, -t / 2 - 1, -h * .31]);
 if (enabled.battery) addPart('Battery', new THREE.BoxGeometry(w * .72, 4, h * .43), materials.battery, [0, -t / 2 - 2, 0]);
 if (enabled.camera) {
  addPart('Camera module', new THREE.CylinderGeometry(6, 6, 4, 32), materials.camera, [w * .31, t / 2 + 2, h * .39]);
  addPart('Camera lens', new THREE.CylinderGeometry(3, 3, 1, 32), materials.display, [w * .31, t / 2 + 4, h * .39]);
 }
 if (enabled.speaker) addPart('Speaker', new THREE.BoxGeometry(w * .55, 2, 5), materials.speaker, [0, -t / 2 - 1, h * .43]);
 const outline = new THREE.LineSegments(new THREE.EdgesGeometry(body.geometry), new THREE.LineBasicMaterial({ color: 0x8ba4c9 }));
 body.add(outline);
}
rebuild();

const labels = { display: 'Display', board: 'Main board', battery: 'Battery', camera: 'Camera module', speaker: 'Speaker' };
const list = document.querySelector('#moduleList');
list.innerHTML = Object.entries(labels).map(([key, name]) =>
 '<div class="module-row"><input type="checkbox" data-key="' + key + '" checked><span>' + name + '</span><button type="button" data-select="' + name + '">Select</button></div>'
).join('');
list.addEventListener('change', event => {
 const key = event.target.dataset.key;
 if (key) { enabled[key] = event.target.checked; rebuild(); }
});
list.addEventListener('click', event => {
 const name = event.target.dataset.select;
 if (name) selectPart(name);
});
function selectPart(name) {
 document.querySelector('#selectionName').textContent = name;
 const descriptions = {
  'Phone body': 'Main enclosure; adjust its dimensions with the sliders.',
  'Display': 'Front display placeholder.',
  'Main board': 'Generic controller board placeholder.',
  'Battery': 'Generic battery pack placeholder.',
  'Camera module': 'Camera and lens placeholder.',
  'Camera lens': 'Camera lens placeholder.',
  'Speaker': 'Small speaker placeholder.'
 };
 document.querySelector('#selectionInfo').textContent = descriptions[name] || 'Component placeholder.';
}
selectPart('Phone body');

const sliders = [
 ['height', 'height', 'heightOut'],
 ['width', 'width', 'widthOut'],
 ['thickness', 'thickness', 'thicknessOut']
];
sliders.forEach(([id, property, output]) => {
 document.getElementById(id).addEventListener('input', event => {
  phone[property] = Number(event.target.value);
  document.getElementById(output).value = event.target.value;
  rebuild();
 });
});
document.querySelector('#resetView').addEventListener('click', () => {
 camera.position.set(175, 145, 205);
 controls.target.set(0, 0, 0);
 controls.update();
});
document.querySelector('#exportStl').addEventListener('click', () => {
 const exporter = new STLExporter();
 const data = exporter.parse(root, { binary: true });
 const blob = new Blob([data], { type: 'model/stl' });
 const url = URL.createObjectURL(blob);
 const link = document.createElement('a');
 link.href = url;
 link.download = 'modular-phone-concept.stl';
 link.click();
 URL.revokeObjectURL(url);
 document.querySelector('#status').textContent = 'STL export created';
});

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
renderer.domElement.addEventListener('click', event => {
 const rect = renderer.domElement.getBoundingClientRect();
 pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
 pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
 raycaster.setFromCamera(pointer, camera);
 const hit = raycaster.intersectObjects(root.children, true).find(item => {
  let node = item.object;
  while (node && !node.userData.label) node = node.parent;
  return Boolean(node);
 });
 if (hit) {
  let node = hit.object;
  while (node && !node.userData.label) node = node.parent;
  if (node) selectPart(node.userData.label);
 }
});
function resize() {
 const width = host.clientWidth;
 const height = host.clientHeight;
 camera.aspect = width / height;
 camera.updateProjectionMatrix();
 renderer.setSize(width, height);
}
new ResizeObserver(resize).observe(host);
function animate() {
 requestAnimationFrame(animate);
 controls.update();
 renderer.render(scene, camera);
}
animate();
