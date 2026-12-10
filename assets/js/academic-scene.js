import * as THREE from '../vendor/three.module.min.js';

// One painted texture and one quad: wet edges without a continuous fluid simulation.
export async function mountAcademicScene(container, reducedMotion) {
  const art = container.closest('.hero-art');
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'low-power' });
  if (!context) { container.dataset.renderer = 'fallback'; return; }
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setClearColor(0x000000, 0);
  let texture;
  try {
    texture = await new THREE.TextureLoader().loadAsync(new URL('../images/watercolor-landscape.webp', import.meta.url).href);
  } catch {
    renderer.dispose();
    container.dataset.renderer = 'fallback';
    return;
  }
  // The custom shader works in the image's encoded color space, matching the <img> fallback.
  texture.colorSpace = THREE.NoColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  camera.position.z = 1;
  const touches = Array.from({ length: 8 }, () => new THREE.Vector3(-10, -10, -100));
  const uniforms = {
    uPaper: { value: texture }, uAspect: { value: 1.5 },
    uTime: { value: 0 }, uReveal: { value: reducedMotion.matches ? 1 : 0 },
    uTouches: { value: touches }
  };
  const material = new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: `varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `precision highp float;
      varying vec2 vUv;
      uniform sampler2D uPaper;
      uniform float uAspect, uTime, uReveal;
      uniform vec3 uTouches[8];
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1.,0.)),f.x),
                   mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
      }
      float fbm(vec2 p) { return noise(p)*.57 + noise(p*2.03)*.28 + noise(p*4.07)*.15; }
      void main() {
        vec2 uv = vUv;
        vec2 cover = uAspect > 1.5 ? vec2(1.,1.5/uAspect) : vec2(uAspect/1.5,1.);
        vec2 imageUv = (uv-.5)*cover+.5;
        float fiber = fbm(imageUv*74.);
        vec2 displacement = vec2(0.);
        float wet = 0., sediment = 0.;
        for(int i=0; i<8; i++) {
          float age = uTime-uTouches[i].z;
          if(age>=0. && age<3.2) {
            vec2 delta = (uv-uTouches[i].xy)*vec2(uAspect,1.);
            float radius = .025 + .048*sqrt(age);
            float dist = length(delta) + (fbm(uv*43.)-.5)*.025;
            float fade = (1.-smoothstep(.8,3.2,age))*smoothstep(0.,.16,age);
            float bloom = (1.-smoothstep(radius*.15,radius,dist))*fade;
            float edge = exp(-pow((dist-radius*.81)/.011,2.))*fade;
            displacement += normalize(delta+vec2(.00001))*bloom*.005;
            wet = max(wet,bloom);
            sediment = max(sediment,edge);
          }
        }
        vec3 paper = vec3(.94902,.94118,.90980);
        vec3 paint = texture2D(uPaper,clamp(imageUv+displacement,0.,1.)).rgb;
        paint *= paper;
        float pigment = 1.-dot(paint,vec3(.2126,.7152,.0722));
        paint = mix(paint,paper,wet*.15);
        paint *= 1.-sediment*pigment*.16*(.7+fiber*.6);
        vec2 spread = (uv-vec2(.55,.49))*vec2(uAspect*.82,1.);
        float boundary = length(spread)+(fbm(uv*12.)-.5)*.22;
        float reveal = 1.-smoothstep(uReveal*1.35-.13,uReveal*1.35+.02,boundary);
        if(uReveal>=.999) reveal=1.;
        gl_FragColor = vec4(mix(paper,paint,reveal),1.);
      }`
  });
  const geometry = new THREE.PlaneGeometry(2, 2);
  scene.add(new THREE.Mesh(geometry, material));
  container.append(canvas);

  let inView = true, disposed = false, contextLost = false, frame = 0;
  let reveal = reducedMotion.matches ? 1 : 0;
  let lastFrame = 0, lastTouch = -100, touchIndex = 0;
  const finePointer = window.matchMedia('(pointer: fine)');
  function render(time = performance.now()) {
    frame = 0;
    if (disposed || contextLost || !inView || document.hidden) { lastFrame = 0; return; }
    const seconds = time / 1000;
    const delta = lastFrame ? Math.min((time - lastFrame) / 1000, .05) : 0;
    lastFrame = time;
    reveal = reducedMotion.matches ? 1 : Math.min(1, reveal + delta / 2.5);
    uniforms.uReveal.value = reveal;
    uniforms.uTime.value = seconds;
    renderer.render(scene, camera);
    if (!reducedMotion.matches && (reveal < 1 || seconds - lastTouch < 3.3)) frame = requestAnimationFrame(render);
    else lastFrame = 0;
  }
  function schedule() {
    if (!disposed && !contextLost && inView && !document.hidden && !frame) frame = requestAnimationFrame(render);
  }
  function pauseOrResume() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0; lastFrame = 0;
    if (reducedMotion.matches) {
      reveal = 1; lastTouch = -100;
      touches.forEach(touch => touch.set(-10, -10, -100));
    }
    schedule();
  }
  function resize() {
    if (disposed) return;
    const { width, height } = container.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    uniforms.uAspect.value = width / height;
    schedule();
  }
  function onPointerMove(event) {
    if (!finePointer.matches || reducedMotion.matches || event.pointerType === 'touch') return;
    const seconds = performance.now() / 1000;
    if (seconds - lastTouch < .07) return;
    const bounds = container.getBoundingClientRect();
    touches[touchIndex].set((event.clientX - bounds.left) / bounds.width, 1 - (event.clientY - bounds.top) / bounds.height, seconds);
    touchIndex = (touchIndex + 1) % touches.length;
    lastTouch = seconds;
    schedule();
  }
  function fallback() {
    container.classList.remove('is-ready');
    art.classList.remove('has-webgl');
    container.dataset.renderer = 'fallback';
  }
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault(); contextLost = true;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    fallback();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    container.classList.add('is-ready'); art.classList.add('has-webgl');
    container.dataset.renderer = 'webgl'; schedule();
  });
  art.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('visibilitychange', pauseOrResume);
  reducedMotion.addEventListener('change', pauseOrResume);
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  const intersectionObserver = new IntersectionObserver(entries => {
    inView = entries[0].isIntersecting;
    pauseOrResume();
  }, { rootMargin: '60px' });
  intersectionObserver.observe(container);
  resize();
  container.classList.add('is-ready'); art.classList.add('has-webgl');
  container.dataset.renderer = 'webgl';
  schedule();

  window.addEventListener('pagehide', event => {
    if (event.persisted) return;
    disposed = true;
    if (frame) cancelAnimationFrame(frame);
    resizeObserver.disconnect(); intersectionObserver.disconnect();
    art.removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('visibilitychange', pauseOrResume);
    reducedMotion.removeEventListener('change', pauseOrResume);
    geometry.dispose(); material.dispose(); texture.dispose(); renderer.dispose();
  });
}
