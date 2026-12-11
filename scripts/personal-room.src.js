/* Personal: the room at the end of the reel. Source for assets/js/personal-room.js:
 *
 *   npm install && node scripts/build-room.mjs
 *
 * An empty, dark room with a floor of shallow water. One soft light from straight above lights a circle,
 * like daylight through a skylight, and in it lies a pile of gifts. They are real bodies (cannon-es): drag
 * one to move or throw it; click one for a line about it and the year it was given.
 * Gifts and their words come from personal-life.js. */
import {
  WebGLRenderer, Scene, Color, FogExp2, PerspectiveCamera, ACESFilmicToneMapping, SRGBColorSpace, PCFShadowMap,
  SpotLight, HemisphereLight, Mesh, Group, PlaneGeometry, BoxGeometry, SphereGeometry, CylinderGeometry, TorusGeometry,
  ConeGeometry, MeshStandardMaterial, MeshPhysicalMaterial, ShaderMaterial, AdditiveBlending, DoubleSide, BackSide,
  BufferGeometry, Float32BufferAttribute, Points, PointsMaterial, Raycaster, Vector2, Vector3, Vector4, Plane
} from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import * as CANNON from 'cannon-es';

/* The water: the reflection, gently moving, with rings where something lands or is dragged through it. */
const WaterShader = {
  name: 'PersonalWater',
  uniforms: {
    color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null },
    time: { value: 0 }, ripples: { value: Array.from({ length: 8 }, () => new Vector4(0, 0, -99, 0)) }
  },
  vertexShader: /* glsl */`
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    varying vec3 vWorld;
    #include <common>
    #include <logdepthbuf_pars_vertex>
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      #include <logdepthbuf_vertex>
    }`,
  fragmentShader: /* glsl */`
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    uniform float time;
    uniform vec4 ripples[8];
    varying vec4 vUv;
    varying vec3 vWorld;
    #include <logdepthbuf_pars_fragment>
    void main() {
      #include <logdepthbuf_fragment>
      vec2 p = vWorld.xz;
      vec2 d = vec2(sin(p.x * 2.3 + time * 0.7) + 0.6 * sin((p.x + p.y) * 3.7 + time * 1.1),
                    cos(p.y * 2.9 - time * 0.6) + 0.6 * cos((p.x - p.y) * 3.1 - time * 0.9)) * 0.0032;
      for (int i = 0; i < 8; i++) {
        vec4 r = ripples[i];
        float age = time - r.z;
        if (r.w <= 0.0 || age < 0.0 || age > 4.0) continue;
        vec2 q = p - r.xy;
        float dist = length(q) + 1e-4;
        float front = dist - age * 0.85;
        d += q / dist * sin(front * 20.0) * exp(-abs(front) * 5.0) * exp(-age * 1.0) * r.w * 0.03;
      }
      vec4 uv = vUv;
      uv.xy += d * uv.w;
      vec3 refl = texture2DProj(tDiffuse, uv).rgb;
      float lit = exp(-dot(p, p) * 0.07);
      gl_FragColor = vec4(refl * 0.7 + color * (0.3 + 0.7 * lit), mix(0.86, 0.6, lit));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
};

/* A faint shaft of light under the lamp. */
function beam(height, radius) {
  const geo = new ConeGeometry(radius, height, 48, 1, true);
  const mat = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
    uniforms: { h: { value: height } },
    vertexShader: `uniform float h; varying float vy; varying vec3 vN; varying vec3 vV;
      void main(){ vy = (position.y + h * 0.5) / h; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vy; varying vec3 vN; varying vec3 vV;
      void main(){ float f = pow(abs(dot(vN, vV)), 2.0); float a = 0.055 * f * smoothstep(0.0, 0.35, vy) * (0.4 + 0.6 * vy); gl_FragColor = vec4(1.0, 0.93, 0.82, a); }`
  });
  return new Mesh(geo, mat);
}

/* ---------- the gifts, made from simple shapes ---------- */
const plush = c => new MeshPhysicalMaterial({ color: c, roughness: 0.95, sheen: 1, sheenRoughness: 0.7, sheenColor: new Color(c).lerp(new Color('#ffffff'), 0.4) });
const matte = (c, r = 0.75) => new MeshStandardMaterial({ color: c, roughness: r });
function shadowed(o) { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; }

function makeGift(g) {
  const col = new Color(g.colour || '#c9a27a');
  const group = new Group();
  const body = new CANNON.Body({ mass: 0.5, linearDamping: 0.08, angularDamping: 0.12 });
  const add = (geo, mat, x = 0, y = 0, z = 0, s) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); if (s) m.scale.set(...s); group.add(m); return m; };
  if (g.kind === 'bear') {
    const fur = plush(col), dark = matte(new Color(col).multiplyScalar(0.45), 0.9);
    add(new SphereGeometry(0.26, 32, 24), fur, 0, 0, 0, [1, 1.08, 0.92]);
    add(new SphereGeometry(0.19, 32, 24), fur, 0, 0.36, 0.02);
    for (const s of [-1, 1]) {
      add(new SphereGeometry(0.07, 16, 12), fur, s * 0.14, 0.51, 0);
      add(new SphereGeometry(0.035, 12, 10), dark, s * 0.14, 0.51, 0.04);
      add(new SphereGeometry(0.085, 16, 12), fur, s * 0.24, 0.06, 0.06, [1, 1.4, 1]);
      add(new SphereGeometry(0.095, 16, 12), fur, s * 0.14, -0.2, 0.12, [1, 0.9, 1.3]);
    }
    add(new SphereGeometry(0.075, 16, 12), matte(new Color(col).lerp(new Color('#f3e6d2'), 0.5), 1), 0, 0.32, 0.18);
    add(new SphereGeometry(0.025, 10, 8), dark, 0, 0.35, 0.25);
    body.addShape(new CANNON.Sphere(0.26));
    body.addShape(new CANNON.Sphere(0.19), new CANNON.Vec3(0, 0.36, 0.02));
    body.mass = 0.6;
  } else if (g.kind === 'box') {
    const ribbon = matte('#efe3c8', 0.5);
    add(new BoxGeometry(0.5, 0.38, 0.5), matte(col, 0.6));
    add(new BoxGeometry(0.08, 0.385, 0.505), ribbon);
    add(new BoxGeometry(0.505, 0.385, 0.08), ribbon);
    for (const s of [-1, 1]) { const b = add(new TorusGeometry(0.06, 0.018, 10, 24), ribbon, s * 0.05, 0.22, 0); b.rotation.set(Math.PI / 2, 0, s * 0.6); }
    body.addShape(new CANNON.Box(new CANNON.Vec3(0.25, 0.19, 0.25)));
    body.mass = 0.8;
  } else if (g.kind === 'book') {
    const pages = matte('#efe6d2', 0.9), cover = matte(col, 0.7);
    add(new BoxGeometry(0.42, 0.09, 0.3), [pages, cover, cover, cover, pages, pages]);
    body.addShape(new CANNON.Box(new CANNON.Vec3(0.21, 0.045, 0.15)));
    body.mass = 0.5;
  } else if (g.kind === 'mug') {
    const glaze = new MeshPhysicalMaterial({ color: col, roughness: 0.25, clearcoat: 0.6 });
    add(new CylinderGeometry(0.12, 0.11, 0.24, 32, 1, true), glaze);
    add(new CylinderGeometry(0.11, 0.11, 0.01, 32), glaze, 0, -0.115, 0);
    add(new CylinderGeometry(0.112, 0.112, 0.005, 32), matte('#3b2a20', 0.3), 0, 0.08, 0);
    const h = add(new TorusGeometry(0.065, 0.018, 12, 24, Math.PI * 1.2), glaze, 0.13, 0, 0); h.rotation.z = -Math.PI * 0.6;
    body.addShape(new CANNON.Cylinder(0.12, 0.11, 0.24, 12));
    body.mass = 0.35;
  } else if (g.kind === 'card') {
    add(new BoxGeometry(0.36, 0.012, 0.25), matte(col, 0.9));
    const seal = add(new CylinderGeometry(0.03, 0.03, 0.006, 20), matte('#b0532b', 0.5), 0, 0.009, 0.02);
    void seal;
    body.addShape(new CANNON.Box(new CANNON.Vec3(0.18, 0.012, 0.125)));
    body.mass = 0.08;
  } else {
    add(new SphereGeometry(0.17, 32, 24), matte(col, 0.55));
    const band = add(new TorusGeometry(0.171, 0.012, 8, 48), matte('#efe3c8', 0.5)); band.rotation.x = Math.PI / 2;
    body.addShape(new CANNON.Sphere(0.17));
    body.mass = 0.4;
  }
  body.updateMassProperties();
  return { group: shadowed(group), body, data: g };
}

export function mountRoom({ el, gifts, locale: loc }) {
  let locale = loc || 'en';
  const host = el.querySelector('.room-canvas');
  const note = el.querySelector('.room-note'), noteText = el.querySelector('.room-note-text'), noteYear = el.querySelector('.room-note-year'), hint = el.querySelector('.room-hint');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio || 1));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  host.append(renderer.domElement);

  const scene = new Scene();
  scene.background = new Color('#050505');
  scene.fog = new FogExp2('#050505', 0.05);
  const camera = new PerspectiveCamera(36, 1, 0.1, 80);
  const camBase = new Vector3(0, 2.7, 6.6), look = new Vector3(0, 0.45, 0);
  camera.position.copy(camBase);
  camera.lookAt(look);

  /* the room: dim walls far out, the floor that takes the light, the water over it */
  const walls = new Mesh(new BoxGeometry(26, 12, 26), matte('#2b2926', 0.95));
  walls.material.side = BackSide; walls.position.y = 5.99; walls.receiveShadow = true;
  scene.add(walls);
  const floor = new Mesh(new PlaneGeometry(26, 26), matte('#4a443c', 0.5));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  scene.add(floor);
  const water = new Reflector(new PlaneGeometry(26, 26), { shader: WaterShader, color: 0x0c0d0e, textureWidth: 512, textureHeight: 512, clipBias: 0.003 });
  water.rotation.x = -Math.PI / 2; water.position.y = 0.004;
  water.material.transparent = true; water.material.depthWrite = false; water.renderOrder = 1;
  scene.add(water);

  /* one light from above, warm like daylight but not as bright as the sun */
  const lamp = new SpotLight(0xffeedd, 1100, 0, 0.36, 0.55, 2);
  lamp.position.set(0.3, 9, 0.4);
  lamp.target.position.set(0, 0, 0);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048);
  lamp.shadow.camera.near = 3; lamp.shadow.camera.far = 14;
  lamp.shadow.bias = -0.0004;
  lamp.shadow.radius = 5;
  scene.add(lamp, lamp.target);
  scene.add(new HemisphereLight(0x8a93a0, 0x060606, 0.12));
  const shaft = beam(9, 3.4);
  shaft.position.set(0.3, 4.5, 0.4);
  scene.add(shaft);

  /* dust in the light */
  const DUST = 220, dpos = new Float32Array(DUST * 3), dseed = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) { const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 2.4; dpos[i * 3] = Math.cos(a) * r; dpos[i * 3 + 1] = 0.3 + Math.random() * 7; dpos[i * 3 + 2] = Math.sin(a) * r; dseed[i] = Math.random() * 100; }
  const dustGeo = new BufferGeometry(); dustGeo.setAttribute('position', new Float32BufferAttribute(dpos, 3));
  const dust = new Points(dustGeo, new PointsMaterial({ color: 0xffe9cf, size: 0.018, transparent: true, opacity: 0.55, depthWrite: false, blending: AdditiveBlending }));
  scene.add(dust);

  /* physics */
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) });
  world.allowSleep = true;
  world.defaultContactMaterial.friction = 0.45;
  world.defaultContactMaterial.restitution = 0.08;
  world.defaultContactMaterial.friction = 0.6;
  const ground = new CANNON.Body({ mass: 0, shape: new CANNON.Plane() });
  ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(ground);
  /* low invisible walls keep the gifts near the light */
  for (const [x, z, ry] of [[0, -4, 0], [0, 4, Math.PI], [-4.5, 0, Math.PI / 2], [4.5, 0, -Math.PI / 2]]) {
    const w = new CANNON.Body({ mass: 0, shape: new CANNON.Plane() });
    w.position.set(x, 0, z); w.quaternion.setFromEuler(0, ry, 0);
    world.addBody(w);
  }

  const items = gifts.map((g, i) => {
    const it = makeGift(g);
    /* dropped from just above the light's centre, so they land in a pile */
    const a = i * 2.39996, r = 0.08 + (i % 3) * 0.12;
    it.body.position.set(Math.cos(a) * r, 0.7 + i * 0.5, Math.sin(a) * r);
    it.body.quaternion.setFromEuler(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    it.body.allowSleep = true; it.body.sleepSpeedLimit = 0.15; it.body.sleepTimeLimit = 0.6;
    world.addBody(it.body);
    scene.add(it.group);
    it.group.userData.item = it;
    return it;
  });

  /* ripples */
  const rip = water.material.uniforms.ripples.value;
  let ripI = 0, clock = 0;
  const ripple = (x, z, s) => { rip[ripI % 8].set(x, z, clock, Math.min(1, s)); ripI++; };
  for (const it of items) it.body.addEventListener('collide', e => {
    if (e.body !== ground) return;
    const v = Math.abs(e.contact.getImpactVelocityAlongNormal());
    if (v > 0.7) ripple(it.body.position.x, it.body.position.z, v / 4);
  });

  /* ---------- dragging and clicking ---------- */
  const ray = new Raycaster(), ndc = new Vector2(), plane = new Plane(), hitPt = new Vector3();
  const hand = new CANNON.Body({ mass: 0 });
  hand.collisionFilterGroup = 0; hand.collisionFilterMask = 0;
  world.addBody(hand);
  let drag = null, shown = null, lastRipple = 0;
  const pick = (x, y) => {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(items.map(i => i.group), true)[0];
    if (!hit) return null;
    let o = hit.object; while (o && !o.userData.item) o = o.parent;
    return o ? { item: o.userData.item, point: hit.point } : null;
  };
  const cvs = renderer.domElement;
  /* on touch screens a finger on a gift moves the gift; anywhere else it scrolls the page */
  cvs.addEventListener('touchstart', e => { const t = e.touches[0]; if (t && pick(t.clientX, t.clientY)) e.preventDefault(); }, { passive: false });
  cvs.addEventListener('pointerdown', e => {
    const h = pick(e.clientX, e.clientY);
    if (!h) { hideNote(); return; }
    e.preventDefault();
    try { cvs.setPointerCapture(e.pointerId); } catch { /* fine */ }
    const n = camera.getWorldDirection(new Vector3()); n.y = 0; n.normalize();
    plane.setFromNormalAndCoplanarPoint(n, h.point);
    hand.position.set(h.point.x, h.point.y, h.point.z);
    const local = h.item.body.pointToLocalFrame(new CANNON.Vec3(h.point.x, h.point.y, h.point.z));
    const c = new CANNON.PointToPointConstraint(h.item.body, local, hand, new CANNON.Vec3(0, 0, 0), 40);
    world.addConstraint(c);
    h.item.body.wakeUp();
    drag = { item: h.item, c, x: e.clientX, y: e.clientY, t: performance.now(), moved: false, id: e.pointerId };
    cvs.style.cursor = 'grabbing';
    if (hint) hint.style.opacity = '0';
  });
  cvs.addEventListener('pointermove', e => {
    if (!drag) { cvs.style.cursor = pick(e.clientX, e.clientY) ? 'grab' : ''; return; }
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.moved = true;
    const r = cvs.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (ray.ray.intersectPlane(plane, hitPt)) {
      hand.position.set(hitPt.x, Math.max(0.12, Math.min(3.2, hitPt.y)), hitPt.z);
      if (hitPt.y < 0.35 && clock - lastRipple > 0.18) { ripple(hitPt.x, hitPt.z, 0.5); lastRipple = clock; }
    }
  });
  const release = e => {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    world.removeConstraint(drag.c);
    if (!drag.moved && performance.now() - drag.t < 400) showNote(drag.item);
    drag = null;
    cvs.style.cursor = '';
  };
  cvs.addEventListener('pointerup', release);
  cvs.addEventListener('pointercancel', release);

  function showNote(it) {
    shown = it;
    noteText.textContent = it.data.note[locale === 'zh' ? 1 : 0];
    noteYear.textContent = it.data.year;
    note.hidden = false;
    placeNote();
  }
  function hideNote() { shown = null; note.hidden = true; }
  const tmp = new Vector3();
  function placeNote() {
    if (!shown) return;
    tmp.set(shown.body.position.x, shown.body.position.y + 0.32, shown.body.position.z).project(camera);
    const r = cvs.getBoundingClientRect(), er = el.getBoundingClientRect();
    note.style.left = `${(tmp.x * 0.5 + 0.5) * r.width + r.left - er.left}px`;
    note.style.top = `${(-tmp.y * 0.5 + 0.5) * r.height + r.top - er.top}px`;
  }

  /* camera follows the pointer a little */
  let mx = 0, my = 0;
  el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); mx = ((e.clientX - r.left) / r.width - 0.5) * 2; my = ((e.clientY - r.top) / r.height - 0.5) * 2; });

  /* ---------- run only while the room is on screen ---------- */
  function resize() {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 52 : 36;
    camera.updateProjectionMatrix();
    const pr = renderer.getPixelRatio();
    water.getRenderTarget().setSize(Math.round(w * pr * 0.5), Math.round(h * pr * 0.5));
  }
  new ResizeObserver(resize).observe(host);
  resize();

  let running = false, last = 0, acc = 0, raf = 0;
  const STEP = 1 / 60;
  function frame(now) {
    raf = 0;
    if (!running) return;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : STEP;
    last = now;
    clock += dt;
    acc += dt;
    while (acc >= STEP) { world.step(STEP); acc -= STEP; }
    for (const it of items) { it.group.position.copy(it.body.position); it.group.quaternion.copy(it.body.quaternion); }
    water.material.uniforms.time.value = clock;
    if (!reduced) {
      const p = dustGeo.attributes.position.array;
      for (let i = 0; i < DUST; i++) { p[i * 3 + 1] += 0.0016; p[i * 3] += Math.sin(clock * 0.3 + dseed[i]) * 0.0007; if (p[i * 3 + 1] > 7.3) p[i * 3 + 1] = 0.3; }
      dustGeo.attributes.position.needsUpdate = true;
    }
    camera.position.set(camBase.x + mx * 0.35, camBase.y - my * 0.15, camBase.z);
    camera.lookAt(look);
    placeNote();
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  const start = () => { if (running) return; running = true; last = 0; raf = requestAnimationFrame(frame); };
  const stop = () => { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; };
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !document.hidden) start(); else stop(); }, { threshold: 0.02 }).observe(el);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else if (el.getBoundingClientRect().top < innerHeight) start(); });

  return {
    setLocale(l) { locale = l; if (shown) showNote(shown); }
  };
}
