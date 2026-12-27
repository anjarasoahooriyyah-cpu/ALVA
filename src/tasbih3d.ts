import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface Look { beads: string; cord: string; separators: string; shine: number; glow: number }

const BEADS = 33;
const SLOTS = 36; // 33 perles + 2 séparateurs + la place de la tête

/** Tasbih en 3D. Le rendu n'a lieu que quand quelque chose change. */
export function createTasbih(host: HTMLElement, onBead: () => void) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  host.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', 'Tasbih en trois dimensions');
  renderer.domElement.setAttribute('role', 'img');

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0, 11.5);
  const key = new THREE.DirectionalLight('#ffd9a0', 1.6);
  key.position.set(4, 5, 6);
  scene.add(key);

  const ring = new THREE.Group();
  ring.rotation.x = -0.7;
  ring.position.y = 0.45;
  scene.add(ring);

  const material = () => new THREE.MeshPhysicalMaterial({ clearcoat: 1, metalness: 0.15 });
  const beadMat = material(), sepMat = material(), cordMat = material();
  const at = (slot: number) => {
    const a = (slot / SLOTS) * Math.PI * 2 - Math.PI / 2;
    return new THREE.Vector3(Math.cos(a) * 3, Math.sin(a) * 3, 0);
  };
  ring.add(new THREE.Mesh(new THREE.TorusGeometry(3, 0.035, 8, 144), cordMat));

  const bead = new THREE.SphereGeometry(0.245, 32, 20);
  const beads = new THREE.Group();
  ring.add(beads);
  const meshes = Array.from({ length: BEADS }, () => {
    const m = new THREE.Mesh(bead, beadMat);
    beads.add(m);
    return m;
  });
  const sep = new THREE.CylinderGeometry(0.17, 0.17, 0.2, 24);
  // La tête occupe l'emplacement 0, les séparateurs les emplacements 12 et 24.
  const separatorSlots = [12, 24];
  const free = Array.from({ length: SLOTS }, (_, i) => i).filter((i) => i !== 0 && !separatorSlots.includes(i));
  for (const slot of separatorSlots) {
    const m = new THREE.Mesh(sep, sepMat);
    m.position.copy(at(slot));
    m.rotation.z = (slot / SLOTS) * Math.PI * 2 - Math.PI / 2;
    ring.add(m);
  }
  const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.55, 8, 20), sepMat);
  head.position.copy(at(0)).add(new THREE.Vector3(0, -0.28, 0));
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.9, 24, 1, true), cordMat);
  tassel.position.copy(at(0)).add(new THREE.Vector3(0, -1.15, 0));
  ring.add(head, tassel);

  let position = 0, target = 0, frame = 0, disposed = false;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  function place() {
    // chaque perle glisse d'un emplacement libre au suivant
    meshes.forEach((m, i) => {
      const p = ((i + position) % BEADS + BEADS) % BEADS;
      const from = free[Math.floor(p)], to = free[(Math.floor(p) + 1) % BEADS];
      const span = (to - from + SLOTS) % SLOTS;
      const k = p - Math.floor(p);
      m.position.copy(at(from + span * k));
      m.position.z = span > 1 ? Math.sin(k * Math.PI) * 0.7 : 0; // passe devant les séparateurs
    });
  }
  function draw() {
    if (frame || disposed) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      position += (target - position) * 0.22;
      if ((still.matches || document.body.classList.contains('calm')) || Math.abs(target - position) < 0.005) position = target;
      place();
      renderer.render(scene, camera);
      if (position !== target) draw();
    });
  }

  const resize = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = host;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.position.z = Math.max(11.5, 10.5 / camera.aspect);
    camera.updateProjectionMatrix();
    draw();
  });
  resize.observe(host);

  let start: { x: number; y: number; lastX: number; lastY: number } | null = null;
  const canvas = renderer.domElement;
  const ray = new THREE.Raycaster();
  canvas.addEventListener('pointerdown', (e) => { start = { x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY }; });
  canvas.addEventListener('pointermove', (e) => {
    if (!start) return;
    ring.rotation.y += (e.clientX - start.lastX) * 0.01;
    ring.rotation.x += (e.clientY - start.lastY) * 0.01;
    start.lastX = e.clientX; start.lastY = e.clientY;
    draw();
  });
  canvas.addEventListener('pointercancel', () => { start = null; });
  canvas.addEventListener('pointerup', (e) => {
    const s = start; start = null;
    if (!s || Math.hypot(e.clientX - s.x, e.clientY - s.y) > 8) return;
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, -((e.clientY - box.top) / box.height) * 2 + 1), camera);
    if (ray.intersectObjects(meshes).length) onBead();
  });

  return {
    step(n: number) { target = n; draw(); },
    look(l: Look) {
      beadMat.color.set(l.beads); sepMat.color.set(l.separators); cordMat.color.set(l.cord);
      for (const m of [beadMat, sepMat]) { m.roughness = 1 - l.shine; m.clearcoatRoughness = 1 - l.shine; m.envMapIntensity = l.glow; }
      cordMat.roughness = 0.6;
      draw();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      ring.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
      [beadMat, sepMat, cordMat].forEach((m) => m.dispose());
      scene.environment?.dispose(); pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
