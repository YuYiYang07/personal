import * as THREE from '../vendor/three.module.min.js';

/** Three stones placed in sequence. Rendering runs only during a placement or resize. */
export function mountGoScene(container, reducedMotion) {
  const button = container.closest('button');
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!context) { container.dataset.renderer = 'fallback'; return; }
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;
  container.append(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-3.2, 3.2, 2.7, -2.7, .1, 30);
  camera.position.set(3.1, 7, 5.8);
  camera.lookAt(0, 0, 0);
  scene.add(new THREE.HemisphereLight(0xfffae8, 0x53634c, 2.8));
  const key = new THREE.DirectionalLight(0xfff7e4, 3.2);
  key.position.set(-4, 8, 5);
  scene.add(key);
  const board = new THREE.Group();
  board.rotation.y = -.17;
  scene.add(board);
  const backing = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), new THREE.MeshBasicMaterial({ color: 0xc7c6a8, opacity: .15, transparent: true, depthWrite: false }));
  backing.rotation.x = -Math.PI / 2;
  backing.position.y = -.025;
  board.add(backing);
  const points = [];
  for (let i = 0; i < 7; i++) {
    const p = (i - 3) * .58;
    points.push(new THREE.Vector3(p, 0, -1.74), new THREE.Vector3(p, 0, 1.74));
    points.push(new THREE.Vector3(-1.74, 0, p), new THREE.Vector3(1.74, 0, p));
  }
  board.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: 0x79836a, opacity: .36, transparent: true })));
  const starGeometry = new THREE.CircleGeometry(.035, 12);
  const starMaterial = new THREE.MeshBasicMaterial({ color: 0x68765f, opacity: .5, transparent: true });
  for (const [x, z] of [[-1.16, -1.16], [1.16, -1.16], [0, 0], [-1.16, 1.16], [1.16, 1.16]]) {
    const star = new THREE.Mesh(starGeometry, starMaterial);
    star.rotation.x = -Math.PI / 2; star.position.set(x, .005, z); board.add(star);
  }
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowCanvas.height = 64;
  const ctx = shadowCanvas.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 6, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(34,44,29,.48)');
  gradient.addColorStop(.5, 'rgba(34,44,29,.2)');
  gradient.addColorStop(1, 'rgba(34,44,29,0)');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 64, 64);
  const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
  const stoneGeometry = new THREE.SphereGeometry(1, 36, 24);
  const stones = [[-.58, 0, false], [0, .58, true], [.58, -.58, false]].map(([x, z, white]) => {
    const material = new THREE.MeshStandardMaterial({ color: white ? 0xf3efda : 0x23372c, roughness: white ? .38 : .48, metalness: 0 });
    const stone = new THREE.Mesh(stoneGeometry, material);
    stone.scale.set(.275, .125, .275); stone.position.set(x, .125, z); board.add(stone);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(.9, .9), new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false, opacity: .75 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.set(x + .055, .009, z + .025); board.add(shadow);
    return { stone, shadow };
  });
  let frame = 0, disposed = false, lost = false, timeline, inView = false, started = false;
  function render() {
    frame = 0;
    if (!disposed && !lost && !document.hidden) renderer.render(scene, camera);
  }
  function schedule() { if (!frame && !disposed && !lost) frame = requestAnimationFrame(render); }
  function settle() {
    timeline?.kill();
    stones.forEach(({ stone, shadow }) => {
      stone.visible = true; stone.position.y = .125; stone.rotation.set(0, 0, 0);
      shadow.material.opacity = .75; shadow.scale.set(1, 1, 1);
    });
    container.dataset.state = 'settled'; schedule();
  }
  function play() {
    started = true;
    if (reducedMotion.matches || !window.gsap) { settle(); return; }
    timeline?.kill();
    container.dataset.state = 'playing';
    stones.forEach(({ stone, shadow }) => {
      stone.visible = false; stone.position.y = 1.6; stone.rotation.z = .18;
      shadow.material.opacity = 0; shadow.scale.set(1.5, 1.5, 1.5);
    });
    timeline = window.gsap.timeline({ onUpdate: schedule, onComplete: () => { container.dataset.state = 'settled'; } });
    stones.forEach(({ stone, shadow }, index) => {
      const start = index * .46;
      timeline.set(stone, { visible: true }, start);
      timeline.to(stone.position, { y: .125, duration: .85, ease: 'bounce.out' }, start);
      timeline.to(stone.rotation, { z: 0, duration: .8, ease: 'power2.out' }, start);
      timeline.to(shadow.material, { opacity: .75, duration: .75, ease: 'power2.in' }, start);
      timeline.to(shadow.scale, { x: 1, y: 1, z: 1, duration: .75 }, start);
    });
  }
  function visibility() {
    if (document.hidden || !inView) timeline?.pause();
    else if (!started) play();
    else { timeline?.resume(); schedule(); }
  }
  function motionChanged() { if (reducedMotion.matches) settle(); }
  function resize() {
    const { width, height } = container.getBoundingClientRect();
    if (!width || !height || disposed) return;
    renderer.setSize(width, height, false);
    camera.left = -2.7 * width / height; camera.right = 2.7 * width / height;
    camera.updateProjectionMatrix(); schedule();
  }
  button.addEventListener('click', play);
  document.addEventListener('visibilitychange', visibility);
  reducedMotion.addEventListener('change', motionChanged);
  const observer = new IntersectionObserver(entries => { inView = entries[0].isIntersecting; visibility(); }, { threshold: .3 });
  observer.observe(container);
  const resizeObserver = new ResizeObserver(resize); resizeObserver.observe(container);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault(); lost = true; timeline?.pause();
    button.classList.remove('has-webgl'); container.dataset.renderer = 'fallback';
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false; button.classList.add('has-webgl'); container.dataset.renderer = 'webgl'; visibility(); schedule();
  });
  resize();
  stones.forEach(({ stone, shadow }) => { stone.visible = false; shadow.material.opacity = 0; });
  if (reducedMotion.matches) settle();
  container.dataset.renderer = 'webgl'; button.classList.add('has-webgl'); schedule();
  window.addEventListener('pagehide', event => {
    if (event.persisted) return;
    disposed = true; cancelAnimationFrame(frame); timeline?.kill();
    observer.disconnect(); resizeObserver.disconnect();
    button.removeEventListener('click', play);
    document.removeEventListener('visibilitychange', visibility);
    reducedMotion.removeEventListener('change', motionChanged);
    const geometries = new Set(), materials = new Set();
    scene.traverse(object => { if (object.geometry) geometries.add(object.geometry); if (object.material) materials.add(object.material); });
    geometries.forEach(geometry => geometry.dispose()); materials.forEach(material => material.dispose());
    shadowTexture.dispose(); renderer.dispose();
  });
}
