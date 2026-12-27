import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// Verre légèrement évasé : rayon à la base et au bord, hauteur.
const R0 = 1.05, R1 = 1.45, H = 3.6, Y0 = -H / 2;
const radius = (y: number) => R0 + (R1 - R0) * ((y - Y0) / H);

export interface GlassColors { violet: string; accent: string }

/** Verre d'eau en 3D. L'image n'est recalculée que tant que quelque chose bouge. */
export function createGlass(host: HTMLElement) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 1.9, 9.6);
  camera.lookAt(0, -0.1, 0);
  const sun = new THREE.DirectionalLight('#fff1d8', 1.8);
  sun.position.set(-4, 5, 5);
  scene.add(sun);

  // Un fond coloré derrière le verre : c'est lui que l'eau déforme (réfraction).
  const paint = document.createElement('canvas');
  paint.width = paint.height = 256;
  const texture = new THREE.CanvasTexture(paint);
  texture.colorSpace = THREE.SRGBColorSpace;
  const backdrop = new THREE.Mesh(new THREE.CircleGeometry(2.7, 64), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  backdrop.position.z = -2.6;
  scene.add(backdrop);
  function colors(c: GlassColors) {
    const g = paint.getContext('2d')!;
    g.clearRect(0, 0, 256, 256);
    const fill = g.createLinearGradient(0, 0, 256, 256);
    fill.addColorStop(0, c.violet); fill.addColorStop(1, c.accent);
    g.fillStyle = fill; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 9;
    for (let x = -256; x < 256; x += 42) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 256, 256); g.stroke(); }
    const fade = g.createRadialGradient(128, 128, 60, 128, 128, 128);
    fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-in'; g.fillStyle = fade; g.fillRect(0, 0, 256, 256);
    g.globalCompositeOperation = 'source-over';
    texture.needsUpdate = true;
    draw();
  }
  (backdrop.material as THREE.MeshBasicMaterial).transparent = false;
  (backdrop.material as THREE.MeshBasicMaterial).alphaTest = 0.08;

  const glass = new THREE.Group();
  scene.add(glass);
  const shell = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, roughness: 0.02, metalness: 0, clearcoat: 1, envMapIntensity: 2.2, side: THREE.DoubleSide, depthWrite: false });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R1, R0, H, 64, 1, true), shell);
  wall.renderOrder = 2;
  const rimMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, roughness: 0.05, envMapIntensity: 2 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R1, 0.04, 12, 96), rimMat);
  rim.rotation.x = Math.PI / 2; rim.position.y = H / 2;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(R0, R0 * 0.96, 0.22, 64), rimMat.clone());
  (foot.material as THREE.MeshPhysicalMaterial).opacity = 0.35;
  foot.position.y = Y0 - 0.11;
  glass.add(wall, rim, foot);

  const liquid = new THREE.MeshPhysicalMaterial({ color: '#cfefff', transmission: 0.95, ior: 1.33, thickness: 1.6, roughness: 0.04, attenuationColor: new THREE.Color('#5ab8ff'), attenuationDistance: 3.5, side: THREE.FrontSide });
  const side = new THREE.Mesh(new THREE.BufferGeometry(), liquid);
  const surface = new THREE.Mesh(new THREE.BufferGeometry(), liquid);
  glass.add(side, surface);

  const ice = new THREE.MeshPhysicalMaterial({ color: '#eaf8ff', roughness: 0.12, metalness: 0.05, clearcoat: 1, envMapIntensity: 1.4 });
  const cubes = [[-0.42, 0.2, 0.5], [0.45, -0.25, 1.9]].map(([x, z, turn]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), ice);
    m.position.set(x, 0, z); m.rotation.set(0.3, turn, 0.2);
    glass.add(m);
    return m;
  });

  // Gouttelettes de condensation, seulement à hauteur de l'eau.
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.028, 8, 6), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, roughness: 0.05, envMapIntensity: 2 }), 140);
  const dummy = new THREE.Object3D();
  const rand = (i: number, k: number) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const heights = Array.from({ length: 140 }, (_, i) => rand(i, 1)).sort((a, b) => a - b);
  heights.forEach((h, i) => {
    const y = Y0 + 0.15 + h * (H - 0.45), a = rand(i, 2) * Math.PI * 2, r = radius(y) + 0.008;
    dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    dummy.scale.setScalar(0.45 + rand(i, 3));
    dummy.updateMatrix();
    drops.setMatrixAt(i, dummy.matrix);
  });
  glass.add(drops);

  let level = 0, goal = 0, wave = 0, time = 0, frame = 0, disposed = false, withIce = true;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const lift = (x: number, z: number) => wave * (Math.sin(x * 2.6 + time * 7) * 0.6 + Math.cos(z * 3.1 - time * 5.3) * 0.4);

  function shape() {
    const h = level * (H - 0.3), top = Y0 + h, r = radius(top) - 0.05;
    side.visible = surface.visible = h > 0.01;
    cubes.forEach((c, i) => { c.visible = withIce && level > 0.22; c.position.y = top - 0.12 + lift(c.position.x, c.position.z) + (wave ? Math.sin(time * 3 + i * 2) * 0.015 : 0); });
    drops.count = heights.filter((v) => v * (H - 0.45) + 0.15 <= h).length;
    if (!surface.visible) return;
    side.geometry.dispose(); surface.geometry.dispose();
    const body = new THREE.CylinderGeometry(r, R0 - 0.05, h, 64, 1, true);
    body.translate(0, Y0 + h / 2, 0);
    const p = body.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > top - 0.001) p.setY(i, top + lift(p.getX(i), p.getZ(i)));
    side.geometry = body;
    const cap = new THREE.RingGeometry(0.001, r, 64, 10);
    cap.rotateX(-Math.PI / 2); cap.translate(0, top, 0);
    const q = cap.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < q.count; i++) q.setY(i, top + lift(q.getX(i), q.getZ(i)));
    cap.computeVertexNormals();
    surface.geometry = cap;
  }
  let last = 0;
  function draw() {
    if (frame || disposed) return;
    frame = requestAnimationFrame((now) => {
      frame = 0;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now; time += dt;
      level += (goal - level) * Math.min(1, dt * 4);
      wave *= Math.exp(-dt * 1.3);
      if ((still.matches || document.body.classList.contains('calm'))) { level = goal; wave = 0; }
      if (Math.abs(goal - level) < 0.002) level = goal;
      if (wave < 0.003) wave = 0;
      shape();
      renderer.render(scene, camera);
      if (wave || level !== goal) draw(); else last = 0;
    });
  }
  const stir = (amount: number) => { if (!(still.matches || document.body.classList.contains('calm'))) wave = Math.min(0.14, wave + amount); draw(); };

  const resize = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    // Dans un widget étroit, reculer pour voir le verre en entier.
    camera.position.set(0, 1.9, 9.6).multiplyScalar(Math.max(1, 0.96 / camera.aspect));
    camera.lookAt(0, -0.1, 0);
    camera.updateProjectionMatrix();
    draw();
  });
  resize.observe(host);

  let drag: { x: number; y: number } | null = null;
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    glass.rotation.y += (e.clientX - drag.x) * 0.012;
    glass.rotation.x = Math.max(-0.3, Math.min(0.5, glass.rotation.x + (e.clientY - drag.y) * 0.006));
    stir(Math.min(0.02, Math.abs(e.clientX - drag.x) * 0.0015));
    drag = { x: e.clientX, y: e.clientY };
  });
  const release = () => { drag = null; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  return {
    colors,
    set(next: number, iceOn: boolean, label: string) {
      canvas.setAttribute('aria-label', label);
      const value = Math.max(0, Math.min(1, next));
      const changed = value !== goal;
      goal = value; withIce = iceOn;
      if (changed) stir(0.1); else draw();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      scene.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
      texture.dispose(); scene.environment?.dispose(); pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
