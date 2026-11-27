import * as THREE from './vendor/three.module.js';

const EMAIL = 'yassinbassem1980@gmail.com';

const projects = [
    { num: '01', title: 'Sara American Diploma', kind: 'Educational platform, web design & development', tools: 'React, TypeScript, Node.js, booking system', img: 'assets/photos/saraabdelwahab.net.png', url: 'https://saraabdelwahab.net', org: 'saraabdelwahab.net', desc: 'Educational platform: web design and development, with an integrated booking system.' },
    { num: '02', title: 'Bambino Store', kind: 'E-commerce store with QR ordering, Arabic RTL', tools: 'React, Node.js, Express, MongoDB', img: 'assets/photos/bambinoo.site.png', url: 'https://bambinoo.site', org: 'bambinoo.site', desc: 'E-commerce store with QR-code ordering and a fully Arabic, right-to-left storefront.' },
    { num: '03', title: 'Bubbles Store', kind: 'E-commerce store with QR ordering, Arabic RTL', tools: 'React, Node.js, Express, MongoDB', img: 'assets/photos/bubbless.site.png', url: 'https://bubbless.site', org: 'bubbless.site', desc: 'E-commerce store with QR-code ordering and a fully Arabic, right-to-left storefront.' },
    { num: '04', title: 'Baby Land', kind: 'In-store QR ordering web app, Arabic RTL', tools: 'QR scanning, product-code search, cart & invoicing', img: 'assets/photos/babyland.site.png', url: 'https://babyland.site', org: 'babyland.site', desc: 'In-store ordering web app: scan a product QR code or search by code to build the cart and invoice, fully Arabic RTL.' },
    { num: '05', title: 'Modern Kids', kind: 'In-store QR ordering web app, Arabic RTL', tools: 'QR scanning, search by code or name, cart & invoicing', img: 'assets/photos/modernkids.store.png', url: 'https://modernkids.store', org: 'modernkids.store', desc: 'In-store ordering web app: QR scanning plus product search by code or name, with cart and invoicing, fully Arabic RTL.' },
    { num: '06', title: 'Bee Born', kind: 'In-store QR ordering web app, Arabic RTL', tools: 'QR scanning, product-code search, cart & invoicing', img: 'assets/photos/beeborn.store.png', url: 'https://beeborn.store', org: 'beeborn.store', desc: 'In-store ordering web app: scan a product QR code or search by code to build the cart and invoice, fully Arabic RTL.' },
    { num: '07', title: "DiDutti Kid's", kind: "Children's atelier, in-store QR ordering web app, Arabic RTL", tools: 'QR scanning, product-code search, cart & invoice notes', img: 'assets/photos/didutti.store.png', url: 'https://didutti.store', org: 'didutti.store', desc: "Children's atelier storefront (EST. 2026, Cairo): scan a product QR code or search by code to build the cart, attach notes to the invoice, fully Arabic RTL." },
];

const stack = [
    { name: 'HTML5', logo: 'assets/logos/html5.png', size: 0.95 },
    { name: 'CSS3', logo: 'assets/logos/css3.png', size: 0.85 },
    { name: 'JavaScript', logo: 'assets/logos/javascript.png', size: 1.1 },
    { name: 'TypeScript', logo: 'assets/logos/typescript.png', size: 0.88 },
    { name: 'React', logo: 'assets/logos/react.png', size: 1.2 },
    { name: 'Next.js', logo: 'assets/logos/nextjs.png', size: 0.92 },
    { name: 'Node.js', logo: 'assets/logos/nodejs.png', size: 1.15 },
    { name: 'Express', logo: 'assets/logos/express.png', size: 0.82 },
    { name: 'PHP', logo: 'assets/logos/php.png', size: 1.0 },
    { name: 'Laravel', logo: 'assets/logos/laravel.png', size: 0.9 },
    { name: 'MySQL', logo: 'assets/logos/mysql.png', size: 1.08 },
    { name: 'MongoDB', logo: 'assets/logos/mongodb.png', size: 0.85 },
    { name: 'Tailwind CSS', logo: 'assets/logos/tailwindcss.png', size: 0.97 },
    { name: 'Git', logo: 'assets/logos/git.png', size: 0.8 },
    { name: 'WordPress', logo: 'assets/logos/wordpress.png', size: 1.03 },
    { name: 'Python', logo: 'assets/logos/python.png', size: 0.93 },
];

const root = document.getElementById('root');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
document.body.classList.add('pf-js');

/* test hook: ?ff fast-forwards all transitions/animations for screenshots */
const fastForward = new URLSearchParams(location.search).has('ff');
if (fastForward) {
    const st = document.createElement('style');
    st.textContent = `.pf-js [data-reveal]{opacity:1 !important;transform:none !important}
.pf-scene::after{display:none !important}
.pf-intro{display:none !important}
.pf-js .pf-name .pf-ch{opacity:1 !important;transform:none !important}
.pf-player{opacity:1 !important;transform:none !important;pointer-events:auto !important}
.pf-bar{display:none !important}
.pf-js .pf-timeline-line{transform:none !important}`;
    document.head.appendChild(st);
}

/* ---------- dynamic DOM: work cards + filmstrip timeline ---------- */
const workRow = document.getElementById('work-row');
projects.forEach((p, i) => {
    const wrap = document.createElement('div');
    wrap.className = 'pf-work-reveal';
    wrap.setAttribute('data-reveal', '');
    wrap.style.setProperty('--rd', `${(i % 3) * 0.12}s`);
    wrap.innerHTML = `
        <article class="pf-work-card">
            <img class="pf-work-img" src="${p.img}" alt="${p.title} website" loading="lazy">
            <div class="pf-work-meta">
                <span class="pf-work-num">${p.num}</span>
                <div class="pf-work-text">
                    <h3>${p.title}</h3>
                    <p class="pf-work-kind">${p.kind}</p>
                    <p class="pf-work-tools"><span>Tools and features</span>${p.tools}</p>
                    <a href="${p.url}" target="_blank" rel="noopener">Visit the live site</a>
                </div>
            </div>
        </article>`;
    workRow.appendChild(wrap);
});

const timeline = document.querySelector('.pf-timeline');
const careerRows = [
    { role: 'Freelance Full-Stack Developer', org: 'Mostaql & direct clients', desc: 'Building online stores, dashboards and custom web apps for clients, from the first sketch to a deployed link.' },
    ...projects.map((p) => ({ role: p.title, org: p.org, desc: p.desc })),
];
careerRows.forEach((c, i) => {
    const row = document.createElement('div');
    row.className = 'pf-timeline-row';
    row.setAttribute('data-reveal', '');
    row.style.setProperty('--rd', `${0.15 + (i % 4) * 0.12}s`);
    const fr = String(i + 1).padStart(2, '0');
    row.innerHTML = `
        <span class="pf-timeline-frame">REEL A · <b>FR ${fr}</b></span>
        <div class="pf-timeline-role">
            <span class="pf-timeline-job">${c.role}</span>
            <span class="pf-timeline-org">${c.org}</span>
        </div>
        <div class="pf-timeline-node" aria-hidden="true"></div>
        <p class="pf-timeline-desc">${c.desc}</p>`;
    timeline.appendChild(row);
});

/* duplicate the credits roll so it loops seamlessly */
const roll = document.getElementById('credits-roll');
if (roll && !reduceMotion) roll.innerHTML += roll.innerHTML;

/* ---------- intro sequence ---------- */
const intro = document.getElementById('intro');
const introTimers = [];
let introDone = false;

function splitName() {
    const name = document.querySelector('.pf-name');
    if (!name) return;
    const lines = name.innerHTML.split('<br>');
    name.innerHTML = lines.map((line) =>
        line.split('').map((ch, ci) =>
            `<span class="pf-ch" style="--cd:${(ci * 0.055).toFixed(3)}s">${ch}</span>`
        ).join('')
    ).join('<br>');
    // stagger the second line after the first
    const perLine = lines[0].length;
    name.querySelectorAll('.pf-ch').forEach((el, i) => {
        const line = i >= perLine ? 1 : 0;
        const idx = line ? i - perLine : i;
        el.style.setProperty('--cd', `${(line * 0.34 + idx * 0.055).toFixed(3)}s`);
    });
}

function endIntro() {
    if (introDone) return;
    introDone = true;
    introTimers.forEach(clearTimeout);
    intro.classList.add('pf-intro-out');
    document.body.classList.add('pf-play');
    setTimeout(() => { intro.style.display = 'none'; }, 1000);
}

function startIntro() {
    splitName();
    if (reduceMotion || fastForward) {
        intro.style.display = 'none';
        document.body.classList.add('pf-play');
        introDone = true;
        return;
    }
    document.body.classList.add('pf-letterbox');
    const c1 = intro.querySelector('.pf-intro-1');
    const c2 = intro.querySelector('.pf-intro-2');
    introTimers.push(setTimeout(() => c1.classList.add('pf-show'), 250));
    introTimers.push(setTimeout(() => c2.classList.add('pf-show'), 1750));
    introTimers.push(setTimeout(endIntro, 3350));
    ['click', 'wheel', 'touchstart', 'keydown'].forEach((ev) =>
        window.addEventListener(ev, endIntro, { once: true, passive: true })
    );
}
startIntro();

/* ---------- scroll reveals ---------- */
const els = document.querySelectorAll('[data-reveal]');
if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
            if (en.isIntersecting) { en.target.classList.add('pf-in'); io.unobserve(en.target); }
        });
    }, { threshold: 0.12 });
    els.forEach((el) => io.observe(el));
} else {
    els.forEach((el) => el.classList.add('pf-in'));
}

/* scene fade-from-black veils */
const scenes = document.querySelectorAll('.pf-scene');
if ('IntersectionObserver' in window && !reduceMotion) {
    const sio = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
            if (en.isIntersecting) { en.target.classList.add('pf-scene-in'); sio.unobserve(en.target); }
        });
    }, { threshold: 0.04 });
    scenes.forEach((s) => sio.observe(s));
} else {
    scenes.forEach((s) => s.classList.add('pf-scene-in'));
}

/* ---------- playback bar: progress, timecode, chapter ticks ---------- */
const fill = document.getElementById('player-fill');
const tc = document.getElementById('timecode');
const bar = document.getElementById('player-bar');
const RUNTIME = 180; // fake 3-minute runtime
const chapters = [];
scenes.forEach((s) => {
    if (s.dataset.chapter) chapters.push({ el: s, label: s.dataset.chapter });
});
const ticks = chapters.map((c) => {
    const t = document.createElement('span');
    t.className = 'pf-tick';
    t.innerHTML = `<i>${c.label}</i>`;
    bar.appendChild(t);
    return t;
});

/* ---------- pinned horizontal work reel ---------- */
const workSection = document.querySelector('.pf-work');
const workPin = document.getElementById('work-pin');
let pinMax = 0;
let pinEnabled = false;

function layoutPin() {
    pinEnabled = window.innerWidth >= 1024 && !reduceMotion;
    if (!pinEnabled) {
        workSection.classList.add('pf-pin-off');
        workSection.style.height = '';
        workRow.style.transform = '';
        return;
    }
    workSection.classList.remove('pf-pin-off');
    workRow.style.transform = '';
    const overflow = workRow.scrollWidth - workRow.parentElement.clientWidth;
    pinMax = Math.max(overflow, 0);
    workSection.style.height = `${workPin.offsetHeight + pinMax}px`;
}

/* ---------- unified scroll handler ---------- */
let ticking = false;
function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
        ticking = false;
        const doc = document.documentElement;
        const max = Math.max(doc.scrollHeight - window.innerHeight, 1);
        const p = Math.min(Math.max(window.scrollY / max, 0), 1);
        fill.style.transform = `scaleX(${p.toFixed(4)})`;

        const secs = Math.round(p * RUNTIME);
        const mm = String(Math.floor(secs / 60)).padStart(2, '0');
        const ss = String(secs % 60).padStart(2, '0');
        tc.textContent = `${mm}:${ss} / 03:00`;

        const vhMid = window.scrollY + window.innerHeight * 0.5;
        chapters.forEach((c, i) => {
            const top = c.el.offsetTop;
            ticks[i].style.left = `${(top / doc.scrollHeight) * 100}%`;
            ticks[i].classList.toggle('pf-tick-on', vhMid >= top);
        });

        if (pinEnabled && pinMax > 0) {
            const start = workSection.offsetTop;
            const range = workSection.offsetHeight - window.innerHeight;
            const wp = Math.min(Math.max((window.scrollY - start) / Math.max(range, 1), 0), 1);
            workRow.style.transform = `translateX(${(-wp * pinMax).toFixed(1)}px)`;
        }
    });
}
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', () => { layoutPin(); onScroll(); }, { passive: true });
layoutPin();
onScroll();
// images change scrollWidth once loaded
window.addEventListener('load', () => { layoutPin(); onScroll(); });

/* ---------- ambience (WebAudio pad, user toggled) ---------- */
const ambBtn = document.getElementById('ambience');
let actx = null, ambMaster = null, ambNodes = null, ambOn = false;

function buildPad() {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const master = actx.createGain();
    master.gain.value = 0;
    const filter = actx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.7;
    filter.connect(master);
    master.connect(actx.destination);

    const o1 = actx.createOscillator(); o1.type = 'sine'; o1.frequency.value = 110;
    const o2 = actx.createOscillator(); o2.type = 'sine'; o2.frequency.value = 164.81; o2.detune.value = 5;
    const o3 = actx.createOscillator(); o3.type = 'triangle'; o3.frequency.value = 55;
    const g3 = actx.createGain(); g3.gain.value = 0.4;
    o1.connect(filter); o2.connect(filter); o3.connect(g3); g3.connect(filter);

    const lfo = actx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.07;
    const lfoGain = actx.createGain(); lfoGain.gain.value = 160;
    lfo.connect(lfoGain); lfoGain.connect(filter.frequency);

    [o1, o2, o3, lfo].forEach((o) => o.start());
    return { master, oscs: [o1, o2, o3, lfo] };
}

ambBtn.addEventListener('click', async () => {
    if (!ambNodes) { ambNodes = buildPad(); ambMaster = ambNodes.master; }
    await actx.resume();
    const t = actx.currentTime;
    ambMaster.gain.cancelScheduledValues(t);
    if (ambOn) {
        ambMaster.gain.setValueAtTime(ambMaster.gain.value, t);
        ambMaster.gain.linearRampToValueAtTime(0, t + 0.8);
    } else {
        ambMaster.gain.setValueAtTime(ambMaster.gain.value, t);
        ambMaster.gain.linearRampToValueAtTime(0.055, t + 1.6);
    }
    ambOn = !ambOn;
    ambBtn.textContent = ambOn ? 'AMBIENCE ON' : 'AMBIENCE OFF';
    ambBtn.setAttribute('aria-pressed', String(ambOn));
});

/* ---------- mouse parallax + card tilt ---------- */
let tx = 0, ty = 0, mx = 0, my = 0;
window.addEventListener('mousemove', (e) => {
    tx = (e.clientX / window.innerWidth) * 2 - 1;
    ty = (e.clientY / window.innerHeight) * 2 - 1;
}, { passive: true });

document.querySelectorAll('.pf-work-card').forEach((card) => {
    card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(900px) rotateY(${(px * 8).toFixed(2)}deg) rotateX(${(-py * 8).toFixed(2)}deg) translateY(-5px)`;
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
});

/* ---------- three.js tech stack: floating physics balls ---------- */
const canvas = document.getElementById('stack-canvas');
let renderer = null;
try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
} catch (e) {
    document.body.classList.add('pf-no-webgl');
}

if (renderer) {
    const wrap = canvas.parentElement;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 2, 0.1, 100);
    camera.position.set(0, 0, 13);

    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(4, 6, 8);
    const rim = new THREE.DirectionalLight(0xc084fc, 0.9);
    rim.position.set(-6, -3, 4);
    scene.add(ambient, key, rim);

    const group = new THREE.Group();
    scene.add(group);

    const loader = new THREE.TextureLoader();
    const balls = [];
    const cols = 8;
    stack.forEach((t, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const r = t.size * (0.55 + (i % 3) * 0.12);
        const geo = new THREE.SphereGeometry(r, 48, 48);
        const mat = new THREE.MeshStandardMaterial({
            color: 0xf3f4f6, roughness: 0.28, metalness: 0.05,
        });
        const mesh = new THREE.Mesh(geo, mat);
        const spread = 7.0;
        const bx = -spread / 2 + (spread / (cols - 1)) * col + (Math.random() - 0.5) * 0.9;
        const by = (row === 0 ? 1 : -1) * (0.9 + Math.random() * 0.35) + (Math.random() - 0.5) * 0.5;
        const bz = (Math.random() - 0.5) * 1.8;
        mesh.position.set(bx, by, bz);
        group.add(mesh);

        // logo decal: sprite always facing camera, depthTest off so it draws on the ball
        const tex = loader.load(t.logo);
        tex.colorSpace = THREE.SRGBColorSpace;
        const smat = new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true });
        const sprite = new THREE.Sprite(smat);
        sprite.scale.set(r * 0.95, r * 0.95, 1);
        sprite.renderOrder = 10;
        mesh.add(sprite);

        balls.push({
            mesh, r,
            base: new THREE.Vector3(bx, by, bz),
            vel: new THREE.Vector3(),
            phase: Math.random() * Math.PI * 2,
            speed: 0.7 + Math.random() * 0.7,
            amp: 0.34 + Math.random() * 0.3,
            spin: (Math.random() - 0.5) * 0.5,
        });
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-10, -10);
    const mouseWorld = new THREE.Vector3(999, 999, 0);
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    let hover = false;

    const setPointer = (cx, cy) => {
        const rect = canvas.getBoundingClientRect();
        pointer.x = ((cx - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((cy - rect.top) / rect.height) * 2 + 1;
        hover = true;
    };
    canvas.addEventListener('mousemove', (e) => setPointer(e.clientX, e.clientY), { passive: true });
    canvas.addEventListener('touchmove', (e) => {
        if (e.touches[0]) setPointer(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    canvas.addEventListener('mouseleave', () => { hover = false; });
    canvas.addEventListener('click', () => {
        balls.forEach((b) => {
            const d = b.mesh.position.distanceTo(mouseWorld);
            if (d < 4) {
                const dir = b.mesh.position.clone().sub(mouseWorld).normalize();
                b.vel.addScaledVector(dir, (4 - d) * 0.9);
                b.vel.y += 0.6;
            }
        });
    });

    const resize = () => {
        const w = wrap.clientWidth;
        const h = wrap.clientHeight || 360;
        renderer.setSize(w, h, false);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        camera.aspect = w / h;
        // shrink the spread on narrow screens by pulling the camera back
        camera.position.z = w < 640 ? 14.5 : w < 900 ? 13 : 11;
        camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', resize, { passive: true });
    resize();

    const clock = new THREE.Clock();
    let visible = true;
    if ('IntersectionObserver' in window) {
        new IntersectionObserver((en) => { visible = en[0].isIntersecting; }, { threshold: 0.02 }).observe(canvas);
    }

    const animate = () => {
        requestAnimationFrame(animate);
        const dt = Math.min(clock.getDelta(), 0.05);
        const t = clock.elapsedTime;

        mx += (tx - mx) * 0.075;
        my += (ty - my) * 0.075;
        root.style.setProperty('--mx', mx.toFixed(4));
        root.style.setProperty('--my', my.toFixed(4));

        if (!visible) return;

        if (hover) {
            raycaster.setFromCamera(pointer, camera);
            raycaster.ray.intersectPlane(plane, mouseWorld);
        }

        group.rotation.y += ((hover ? pointer.x * 0.22 : mx * 0.14) - group.rotation.y) * 0.05;
        group.rotation.x += ((hover ? -pointer.y * 0.1 : -my * 0.06) - group.rotation.x) * 0.05;

        balls.forEach((b) => {
            // buoyant float
            const fy = Math.sin(t * b.speed + b.phase) * b.amp;
            const fx = Math.cos(t * b.speed * 0.6 + b.phase * 1.3) * b.amp * 0.4;
            const target = new THREE.Vector3(b.base.x + fx, b.base.y + fy, b.base.z);
            // spring back to float position
            b.vel.addScaledVector(target.clone().sub(b.mesh.position), 2.2 * dt);
            // mouse repulsion
            if (hover) {
                const d = b.mesh.position.distanceTo(mouseWorld);
                if (d < 2.6) {
                    const dir = b.mesh.position.clone().sub(mouseWorld).normalize();
                    b.vel.addScaledVector(dir, (2.6 - d) * 6.5 * dt);
                }
            }
            b.vel.multiplyScalar(0.92);
            b.mesh.position.addScaledVector(b.vel, dt * 8);
            b.mesh.rotation.y += b.spin * dt;
            b.mesh.rotation.z += b.spin * 0.6 * dt;
        });

        renderer.render(scene, camera);
    };
    animate();
} else {
    // CSS fallback balls
    const fb = document.getElementById('balls-fallback');
    stack.forEach((t, i) => {
        const par = document.createElement('div');
        par.className = 'pf-ball-par';
        par.innerHTML = `<div class="pf-ball" style="width:${60 + (i % 5) * 8}px;height:${60 + (i % 5) * 8}px;animation-delay:${(i % 7) * 0.45}s"><img src="${t.logo}" alt="${t.name}"></div>`;
        fb.appendChild(par);
    });
    // keep mouse-parallax vars alive without WebGL
    const tick = () => {
        mx += (tx - mx) * 0.075;
        my += (ty - my) * 0.075;
        root.style.setProperty('--mx', mx.toFixed(4));
        root.style.setProperty('--my', my.toFixed(4));
        requestAnimationFrame(tick);
    };
    tick();
}

/* test hook: ?ff&to=<sel>&dx=<screens> scrolls instantly for screenshots */
if (fastForward) {
    const q = new URLSearchParams(location.search);
    const to = q.get('to');
    if (to) {
        setTimeout(() => {
            const el = document.querySelector(to);
            if (!el) return;
            const dx = parseFloat(q.get('dx') || '0');
            window.scrollTo({ top: el.offsetTop + dx * window.innerHeight, behavior: 'auto' });
        }, 60);
    }
}

/* test hook: ?ff&only=<sel> isolates one scene at the top for screenshots */
if (fastForward) {
    const q2 = new URLSearchParams(location.search);
    const only = q2.get('only');
    if (only) {
        setTimeout(() => {
            document.querySelectorAll('.pf-root > *').forEach((el) => {
                if (!el.matches(only)) el.style.display = 'none';
            });
            const t = document.querySelector(only);
            if (t && t.classList.contains('pf-work')) {
                t.classList.add('pf-pin-off');
                t.style.height = 'auto';
                const st2 = document.createElement('style');
                st2.textContent = '.pf-work-row{flex-wrap:wrap !important;justify-content:center}';
                document.head.appendChild(st2);
            }
        }, 80);
    }
}
