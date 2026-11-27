import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function makeRenderer(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.05;
  const pm = new THREE.PMREMGenerator(r);
  const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  return { r, env };
}
function fit(r, cam, canvas) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  if (canvas.width !== Math.floor(w * r.getPixelRatio()) || canvas.height !== Math.floor(h * r.getPixelRatio())) {
    r.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
  }
}
function visible(el) {
  const s = { on: true };
  new IntersectionObserver(e => { s.on = e[0].isIntersecting; }, { rootMargin: '100px' }).observe(el);
  return s;
}

/* ---------------- Falcon ---------------- */
(function falcon() {
  const canvas = document.getElementById('falcon');
  const { r } = makeRenderer(canvas);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  cam.position.set(0, 0, 11);
  const vis = visible(canvas);

  const group = new THREE.Group(); scene.add(group);
  const pivot = new THREE.Group(); group.add(pivot);

  const tex = new THREE.TextureLoader().load('img/falcon.png', t => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const aspect = t.image.width / t.image.height;
    const H = 5.2, W = H * aspect;
    const geo = new THREE.PlaneGeometry(W, H);
    const N = 12, depth = 0.6;
    for (let i = 0; i < N; i++) {
      const z = -depth / 2 + depth * i / (N - 1);
      const front = i === N - 1, back = i === 0;
      const k = back ? 0.15 : 0.18 + 0.25 * (i / N);
      const m = new THREE.ShaderMaterial({
        transparent: !(!front), alphaTest: front ? 0.0 : 0.5,
        side: THREE.DoubleSide,
        uniforms: { map: { value: t }, k: { value: front ? 1 : k }, t: { value: 0 }, front: { value: front ? 1 : 0 } },
        vertexShader: 'varying vec2 vUv; varying vec3 vP; void main(){vUv=uv;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `uniform sampler2D map; uniform float k,t,front; varying vec2 vUv; varying vec3 vP;
          void main(){
            vec4 c=texture2D(map,vUv);
            if(c.a<0.5 && front<0.5) discard;
            vec3 col=c.rgb*k;
            if(front>0.5){
              float d=vUv.x*0.9+vUv.y*0.6;
              float band=exp(-pow((mod(d-t*0.55,2.4)-0.9)*5.0,2.0));
              col+=vec3(1.0,0.78,0.45)*band*0.45*step(0.2,c.a)*(1.0-smoothstep(0.55,1.0,length(c.rgb)));
              col+=vec3(1.0,0.9,0.7)*band*0.25*step(0.2,c.a);
            }
            col=pow(col,vec3(1.0));
            gl_FragColor=vec4(col,front>0.5?c.a:1.0);
          }`
      });
      const mesh = new THREE.Mesh(geo, m); mesh.position.z = z; mesh.userData.front = front;
      pivot.add(mesh);
      if (front) pivot.userData.front = m;
    }
    pivot.userData.mats = pivot.children.map(c => c.material);
    // glowing ring under the bust
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.7, 1.78, 96), new THREE.MeshBasicMaterial({ color: 0xe0242d, transparent: true, opacity: 0.9 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = -H / 2 - 0.05; group.add(ring);
    const ring2 = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.23, 96), new THREE.MeshBasicMaterial({ color: 0xf2a93b, transparent: true, opacity: 0.45 }));
    ring2.rotation.x = -Math.PI / 2; ring2.position.y = -H / 2 - 0.05; group.add(ring2);
    group.userData.rings = [ring, ring2];
    const glow = new THREE.Mesh(new THREE.CircleGeometry(2.6, 64), new THREE.MeshBasicMaterial({ color: 0xb3121a, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.rotation.x = -Math.PI / 2; glow.position.y = -H / 2 - 0.06; group.add(glow);
  });

  // embers
  const n = 160, pos = new Float32Array(n * 3), spd = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - .5) * 9; pos[i * 3 + 1] = (Math.random() - .5) * 8; pos[i * 3 + 2] = (Math.random() - .5) * 4; spd[i] = .2 + Math.random() * .6; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const sprite = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(.3, '#ffb347'); gr.addColorStop(1, '#0000'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: .09, map: sprite, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xffa040 }));
  scene.add(pts);

  const p = { x: 0, y: 0, tx: 0, ty: 0, drag: false, rx: 0, ry: 0, vx: 0 };
  const setP = e => { const b = canvas.getBoundingClientRect(); p.tx = ((e.clientX - b.left) / b.width - .5) * 2; p.ty = ((e.clientY - b.top) / b.height - .5) * 2; };
  addEventListener('pointermove', e => { setP(e); if (p.drag) { p.ry += e.movementX * .01; p.rx += e.movementY * .006; } });
  canvas.addEventListener('pointerdown', () => { p.drag = true; canvas.style.cursor = 'grabbing'; });
  addEventListener('pointerup', () => { p.drag = false; canvas.style.cursor = 'grab'; });

  const clock = new THREE.Clock();
  r.setAnimationLoop(() => {
    if (!vis.on) return;
    fit(r, cam, canvas);
    const t = reduce ? 1.5 : clock.getElapsedTime();
    const narrow = innerWidth < 860;
    group.position.x = narrow ? 0 : -(cam.aspect * 1.25);
    group.position.y = narrow ? 0.1 : 0;
    const sc = narrow ? .62 : Math.min(1, cam.aspect / 1.6) * 1.0 + .0;
    group.scale.setScalar(narrow ? .62 : .72);
    p.x += (p.tx - p.x) * .06; p.y += (p.ty - p.y) * .06;
    p.ry *= .96; p.rx *= .96;
    pivot.rotation.y = p.x * .45 + Math.sin(t * .7) * .28 + p.ry;
    pivot.rotation.x = p.y * .15 + p.rx;
    pivot.rotation.z = Math.sin(t * .5) * .02;
    pivot.position.y = Math.sin(t * 1.1) * .12;
    const s = 1 + Math.sin(t * 1.6) * .008; pivot.scale.setScalar(s);
    (pivot.userData.mats || []).forEach(m => m.uniforms.t.value = t);
    if (group.userData.rings) { group.userData.rings[0].scale.setScalar(1 + Math.sin(t * 2) * .03); group.userData.rings[1].rotation.z = t * .3; }
    const a = pg.attributes.position;
    for (let i = 0; i < n; i++) { let y = a.getY(i) + spd[i] * .01; if (y > 4.5) y = -4.5; a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(t + i) * .002); }
    a.needsUpdate = true;
    r.render(scene, cam);
  });
  window.__falcon = { pivot, group, p };
})();

/* ---------------- Procedural fasteners ---------------- */
const FIN = {
  zinc: { color: 0xc9d2da, metalness: 1, roughness: .28 },
  black: { color: 0x17191c, metalness: .75, roughness: .42 },
  gold: { color: 0xd9a441, metalness: 1, roughness: .26 },
};
function threadGeo({ len, r, depth, pitch, tip, start = 0, taper = 0.65, nz = 700, nt = 36 }) {
  // axis Y; y from 0 (tip) to len
  const pos = [], idx = [];
  for (let i = 0; i <= nz; i++) {
    const y = len * i / nz;
    for (let j = 0; j <= nt; j++) {
      const th = j / nt * Math.PI * 2;
      let ph = (y / pitch - th / (Math.PI * 2)) % 1; if (ph < 0) ph += 1;
      const tri = 1 - Math.abs(ph * 2 - 1);
      let rr = r + (y >= start ? depth * Math.min(1, tri * 2.4) : 0);
      if (y < tip) { const f = y / tip; rr *= Math.pow(Math.max(f, 0.02), taper); }
      pos.push(Math.cos(th) * rr, y, Math.sin(th) * rr);
    }
  }
  for (let i = 0; i < nz; i++) for (let j = 0; j < nt; j++) {
    const a = i * (nt + 1) + j, b = a + nt + 1;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function makeFastener(type, lenMM, fin) {
  const L = lenMM / 10; // world units
  const mat = new THREE.MeshStandardMaterial({ ...FIN[fin], envMapIntensity: 1.3 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x0c0d0f, roughness: .7, metalness: .1 });
  const g = new THREE.Group();
  const add = (geo, m = mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  const R = .38;
  if (type === 'drywall') {
    add(threadGeo({ len: L, r: R * .62, depth: R * .5, pitch: .22, tip: .9, taper: .9 }));
    const cone = add(new THREE.CylinderGeometry(R * 2.1, R * .65, .42, 48), mat, 0, L + .21);
    add(new THREE.CylinderGeometry(R * 2.1, R * 2.1, .04, 48), mat, 0, L + .44);
    add(new THREE.BoxGeometry(R * 2.2, .05, .16), dark, 0, L + .47);
    add(new THREE.BoxGeometry(.16, .05, R * 2.2), dark, 0, L + .47);
  } else if (type === 'roof') {
    add(threadGeo({ len: L, r: R * .8, depth: R * .38, pitch: .3, tip: .6, taper: .5 }));
    add(new THREE.CylinderGeometry(R * 1.55, R * 1.55, .38, 6), mat, 0, L + .19).rotation.y = .3;
    add(new THREE.CylinderGeometry(R * 2.6, R * 2.6, .07, 64), mat, 0, L - .04);
    add(new THREE.CylinderGeometry(R * 2.4, R * 2.4, .1, 64), dark, 0, L - .13);
  } else if (type === 'drill') {
    add(threadGeo({ len: L, r: R * .75, depth: R * .36, pitch: .34, tip: 1.1, taper: 1, start: 1.35 }));
    add(new THREE.CylinderGeometry(R * 1.5, R * 1.5, .42, 6), mat, 0, L + .21).rotation.y = .3;
    add(new THREE.CylinderGeometry(R * 1.9, R * 1.9, .06, 56), mat, 0, L - .02);
    add(new THREE.BoxGeometry(.05, .85, R * 1.1), mat, 0, .55, 0);
  } else { // anchor
    const sh = new THREE.CylinderGeometry(R * .9, R * .9, L, 40); add(sh, mat, 0, L / 2);
    const th = threadGeo({ len: Math.min(L * .45, 2.8), r: R * .9, depth: R * .22, pitch: .26, tip: 0.01, taper: 0 });
    add(th, mat, 0, L - Math.min(L * .45, 2.8));
    const cone = new THREE.CylinderGeometry(R * 1.05, R * .95, .55, 40); add(cone, mat, 0, .38);
    const clip = new THREE.CylinderGeometry(R * 1.18, R * 1.18, Math.min(L * .3, 1.6), 40, 1, true);
    const co = add(clip, mat, 0, Math.min(L * .3, 1.6) / 2 + .55); co.material = mat.clone(); co.material.side = THREE.DoubleSide;
    add(new THREE.BoxGeometry(.07, Math.min(L * .3, 1.6) + .05, R * 2.6), dark, 0, Math.min(L * .3, 1.6) / 2 + .55);
    add(new THREE.CylinderGeometry(R * 2.2, R * 2.2, .08, 56), mat, 0, L - .5);
    add(new THREE.CylinderGeometry(R * 1.6, R * 1.6, .55, 6), mat, 0, L - .15).rotation.y = .3;
    add(new THREE.SphereGeometry(R * .9, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat, 0, L + .12);
  }
  // center on origin
  g.children.forEach(c => c.position.y -= L / 2);
  g.userData.L = L; g.userData.pitch = { drywall: .22, roof: .3, drill: .34, anchor: .26 }[type];
  return g;
}

/* ---------------- Scroll-driven drive-in ---------------- */
(function drive() {
  const canvas = document.getElementById('driveCanvas');
  const sec = document.getElementById('drive');
  const { r, env } = makeRenderer(canvas);
  const scene = new THREE.Scene(); scene.environment = env;
  const cam = new THREE.PerspectiveCamera(34, 1, .1, 100);
  const vis = visible(canvas);
  scene.add(new THREE.DirectionalLight(0xffffff, 1.6).translateX(4).translateY(8).translateZ(6));
  const rim = new THREE.PointLight(0xe0242d, 60, 20); rim.position.set(-4, 2, 3); scene.add(rim);

  const block = new THREE.Mesh(new THREE.BoxGeometry(7, 5, 5),
    new THREE.MeshPhysicalMaterial({ color: 0x8a8f96, roughness: .9, transparent: true, opacity: .32, transmission: 0, depthWrite: false }));
  block.position.y = -2.5; scene.add(block);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(block.geometry), new THREE.LineBasicMaterial({ color: 0xf2a93b, transparent: true, opacity: .7 }));
  edges.position.copy(block.position); scene.add(edges);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(7, 5), new THREE.MeshBasicMaterial({ color: 0x1b1e23, transparent: true, opacity: .9 }));
  top.rotation.x = -Math.PI / 2; top.position.y = .001; scene.add(top);
  const grid = new THREE.GridHelper(7, 14, 0x555a62, 0x2c3036); grid.position.y = .003; grid.scale.z = 5 / 7; scene.add(grid);

  const screw = makeFastener('roof', 45, 'zinc');
  const hold = new THREE.Group(); hold.add(screw); scene.add(hold);
  const L = screw.userData.L, pitch = screw.userData.pitch;

  // sparks
  const n = 80, sp = new Float32Array(n * 3), sv = [];
  for (let i = 0; i < n; i++) sv.push(new THREE.Vector3());
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const sprite = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(.4, '#ffb347'); gr.addColorStop(1, '#0000'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const sparks = new THREE.Points(sg, new THREE.PointsMaterial({ size: .12, map: sprite, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(sparks);

  const steps = [...document.querySelectorAll('.step')], fill = document.getElementById('meterFill');
  let prog = 0, sm = 0, last = performance.now(), t0 = performance.now();
  const prog_ = () => { const b = sec.getBoundingClientRect(); return clamp(-b.top / (b.height - innerHeight), 0, 1); };
  let force = null; window.__setDrive = v => { force = v; };

  r.setAnimationLoop(() => {
    if (!vis.on) return;
    fit(r, cam, canvas);
    const narrow = innerWidth < 860;
    prog = force ?? prog_();
    const nowT = performance.now(), dt = Math.min((nowT - last) / 1000, 1); last = nowT;
    sm += (prog - sm) * (1 - Math.exp(-dt * 7));
    const e = sm;
    // screw: hovers high, descends until head sits on surface
    const yTop = L / 2 + 2.2, yEnd = -L / 2 + .02;
    const travel = clamp((e - .08) / .8, 0, 1);
    hold.position.y = yTop - (yTop - yEnd) * travel;
    hold.rotation.y = (yTop - yEnd) * travel / pitch * Math.PI * 2 * .35 + (reduce || e >= .08 ? 0 : (performance.now() - t0) * .0006);
    // camera
    const a = .5 + e * .5 - .2;
    cam.position.set(Math.sin(a) * (narrow ? 26 : 20), 3.5 + (1 - e) * 1.5, Math.cos(a) * (narrow ? 26 : 20));
    cam.lookAt(narrow ? 0 : 2.8, narrow ? 1.5 : .6, 0);
    // sparks
    const driving = travel > 0 && travel < 1;
    const a2 = sg.attributes.position;
    for (let i = 0; i < n; i++) {
      const v = sv[i];
      if (driving && Math.random() < .08 && v.lengthSq() < .0001) { a2.setXYZ(i, (Math.random() - .5) * .5, .05, (Math.random() - .5) * .5); v.set((Math.random() - .5) * .08, .05 + Math.random() * .08, (Math.random() - .5) * .08); }
      if (v.lengthSq() > .0001) { a2.setXYZ(i, a2.getX(i) + v.x, a2.getY(i) + v.y, a2.getZ(i) + v.z); v.y -= .004; if (a2.getY(i) < 0) v.set(0, 0, 0), a2.setXYZ(i, 0, -50, 0); }
      else a2.setY(i, -50);
    }
    a2.needsUpdate = true;
    steps.forEach(s => s.classList.toggle('on', prog >= +s.dataset.at && (!s.nextElementSibling || prog < +s.nextElementSibling.dataset.at)));
    fill.style.height = (prog * 100) + '%';
    r.render(scene, cam);
  });
})();

/* ---------------- Lab / configurator ---------------- */
(function lab() {
  const canvas = document.getElementById('labCanvas');
  const { r, env } = makeRenderer(canvas);
  const scene = new THREE.Scene(); scene.environment = env;
  const cam = new THREE.PerspectiveCamera(32, 1, .1, 100);
  const vis = visible(canvas);
  const dl = new THREE.DirectionalLight(0xffffff, 1.4); dl.position.set(3, 6, 5); scene.add(dl);
  const rim = new THREE.PointLight(0xe0242d, 40, 20); rim.position.set(-4, 1, -3); scene.add(rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(3.6, 64), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .35 }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const pivot = new THREE.Group(); scene.add(pivot);
  const st = { type: 'drywall', fin: 'zinc', len: 60, auto: true, ry: 0, rx: -.18, drag: false };
  let cur = null;
  const names = { drywall: 'مسمار أسود', roof: 'صاج بغسالة', drill: 'سلف دريل', anchor: 'وتد تثبيت' };
  const fins = { zinc: 'جلفنة', black: 'أسود', gold: 'ذهبي' };
  function rebuild() {
    if (cur) { pivot.remove(cur); cur.traverse(o => { o.geometry?.dispose(); }); }
    cur = makeFastener(st.type, st.len, st.fin); pivot.add(cur);
    const L = cur.userData.L;
    floor.position.y = -L / 2 - .1;
    cam.userData.d = Math.max(12, L * 2.3 + 4);
    document.getElementById('lenOut').textContent = st.len;
    document.getElementById('specTag').textContent = `${names[st.type]} · ${st.len} مم · ${fins[st.fin]}`;
    const msg = encodeURIComponent(`مرحبا صقر السلام، عايز عرض سعر على: ${names[st.type]}، الطول ${st.len} مم، تشطيب ${fins[st.fin]}`);
    document.getElementById('quote').href = `https://wa.me/201144504505?text=${msg}`;
  }
  const bind = (id, key) => document.getElementById(id).addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    [...e.currentTarget.children].forEach(c => c.classList.toggle('on', c === b)); st[key] = b.dataset.v; rebuild();
  });
  bind('typeOpts', 'type'); bind('finOpts', 'fin');
  document.getElementById('len').addEventListener('input', e => { st.len = +e.target.value; rebuild(); });
  document.getElementById('auto').addEventListener('change', e => st.auto = e.target.checked);
  canvas.addEventListener('pointerdown', e => { st.drag = true; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointerup', () => st.drag = false);
  canvas.addEventListener('pointermove', e => { if (st.drag) { st.ry += e.movementX * .012; st.rx = clamp(st.rx + e.movementY * .008, -1.2, 1.2); } });
  rebuild();
  r.setAnimationLoop(() => {
    if (!vis.on) return;
    fit(r, cam, canvas);
    if (st.auto && !st.drag && !reduce) st.ry += .008;
    pivot.rotation.y = st.ry; pivot.rotation.x = st.rx; pivot.rotation.z = .35;
    const d = cam.userData.d || 10;
    cam.position.set(0, 0, d); cam.lookAt(0, 0, 0);
    r.render(scene, cam);
  });
  window.__lab = st;
})();

/* ---------------- Card tilt ---------------- */
document.querySelectorAll('.tilt').forEach(c => {
  c.addEventListener('pointermove', e => { const b = c.getBoundingClientRect(); const x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5; c.style.transform = `perspective(700px) rotateY(${x * 14}deg) rotateX(${-y * 14}deg) translateZ(8px)`; });
  c.addEventListener('pointerleave', () => c.style.transform = '');
});
