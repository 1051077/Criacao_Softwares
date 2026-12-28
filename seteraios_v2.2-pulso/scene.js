// Sete Raios — WebGL scene: a quartz cluster and seven rays of light that follow the scroll.
// Progressive enhancement: if WebGL is unavailable the page keeps its CSS background and hero logo.
import * as THREE from './assets/vendor/three.module.min.js';

const canvas = document.getElementById('stage');
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const RAY_COLORS = ['#6b91c9', '#e3c070', '#e5a3bd', '#f1ede8', '#7daa88', '#c17c60', '#9775bf'];
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const DEG = Math.PI / 180;

function start() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) { root.classList.add('no-gl'); return; }
  const small = Math.min(innerWidth, innerHeight) < 700;
  const DPR = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
  renderer.setPixelRatio(DPR);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 9);
  scene.add(camera);

  /* ---------- backdrop (fills the view, drawn first) ---------- */
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false,
    uniforms: { uCenter: { value: new THREE.Vector2(0.5, 0.5) }, uAspect: { value: 1 }, uGlow: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec2 vUv; uniform vec2 uCenter; uniform float uAspect; uniform float uGlow;
      void main(){
        vec2 p = (vUv - uCenter) * vec2(uAspect, 1.0);
        float d = length(p);
        vec3 c = mix(vec3(0.030, 0.205, 0.260), vec3(0.008, 0.062, 0.085), smoothstep(0.0, 0.8, d));
        c = mix(c, vec3(0.004, 0.030, 0.042), smoothstep(0.55, 1.5, d));
        c += vec3(0.05, 0.075, 0.07) * uGlow * exp(-d * d * 9.0);
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  backdrop.position.z = -30; backdrop.renderOrder = -3;
  camera.add(backdrop);

  /* ---------- environment for reflections: a dark room lit by the seven colours ---------- */
  {
    const env = new THREE.Scene();
    env.add(new THREE.Mesh(new THREE.SphereGeometry(30, 24, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.02, 0.05, 0.06), side: THREE.BackSide })));
    const panel = (w, h, color, gain, pos) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(gain), side: THREE.DoubleSide }));
      m.position.set(...pos); m.lookAt(0, 0, 0); env.add(m);
    };
    panel(5, 5, '#fff6e6', 6, [0, 10, 2]);
    panel(1.2, 9, '#ffffff', 7, [-9, 2, 5]);
    RAY_COLORS.forEach((c, i) => { const a = (i / 7) * Math.PI * 2; panel(2.4, 7, c, 4.5, [Math.cos(a) * 9, -1 + Math.sin(a * 2) * 2.5, Math.sin(a) * 9]); });
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.03).texture;
    pm.dispose();
  }

  /* ---------- quartz cluster ---------- */
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function crystalGeometry(radius, height, tip) {
    const B = [], T = [], N = 6;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + (rnd() - 0.5) * 0.16, r = radius * (0.86 + rnd() * 0.28);
      B.push(new THREE.Vector3(Math.cos(a) * r * 0.92, 0, Math.sin(a) * r * 0.92));
      T.push(new THREE.Vector3(Math.cos(a) * r, height * (0.9 + rnd() * 0.16), Math.sin(a) * r));
    }
    const apex = new THREE.Vector3((rnd() - 0.5) * radius * 0.5, height + tip, (rnd() - 0.5) * radius * 0.5);
    const base = new THREE.Vector3(0, -radius * 0.35, 0);
    const mid = new THREE.Vector3(0, height * 0.5, 0);
    const tris = [];
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      tris.push([B[i], B[j], T[j]], [B[i], T[j], T[i]], [T[i], T[j], apex], [B[j], B[i], base]);
    }
    const pos = [], n = new THREE.Vector3(), ab = new THREE.Vector3(), ac = new THREE.Vector3(), cen = new THREE.Vector3();
    for (const [a, b, c] of tris) {
      n.crossVectors(ab.subVectors(b, a), ac.subVectors(c, a));
      cen.copy(a).add(b).add(c).divideScalar(3).sub(mid);
      const o = n.dot(cen) < 0 ? [a, c, b] : [a, b, c];
      o.forEach((v) => pos.push(v.x, v.y, v.z));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  }
  const quartz = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.03, metalness: 0, transmission: 1, thickness: 0.9, ior: 1.5, dispersion: 8,
    attenuationColor: new THREE.Color('#bfe9e2'), attenuationDistance: 9, specularIntensity: 1,
    iridescence: 0.25, iridescenceIOR: 1.3, envMapIntensity: 0.55, flatShading: true,
    emissive: new THREE.Color('#bfe9e2'), emissiveIntensity: 0.02,
  });
  const cluster = new THREE.Group(), spin = new THREE.Group();
  cluster.add(spin); scene.add(cluster);
  const add = (r, h, tip, x, z, rx, rz) => { const m = new THREE.Mesh(crystalGeometry(r, h, tip), quartz); m.position.set(x, -1.45, z); m.rotation.set(rx, rnd() * 6, rz); spin.add(m); };
  add(0.52, 2.15, 0.95, 0, 0, 0.03, -0.04);
  add(0.3, 1.25, 0.55, 0.5, 0.18, 0.2, -0.5);
  add(0.26, 1.0, 0.5, -0.48, 0.1, 0.12, 0.55);
  add(0.2, 0.75, 0.4, 0.1, 0.5, 0.62, 0.05);
  add(0.22, 0.85, 0.42, -0.15, -0.5, -0.58, 0.18);
  add(0.15, 0.55, 0.3, 0.42, -0.36, -0.5, -0.62);

  /* ---------- rays: additive, but in the opaque pass so the quartz refracts them ---------- */
  const rayGeo = new THREE.PlaneGeometry(1, 1, 1, 1); rayGeo.translate(0, 0.5, 0);
  const rayGroup = new THREE.Group(); scene.add(rayGroup);
  const rays = RAY_COLORS.map((hex, i) => {
    const mat = new THREE.ShaderMaterial({
      blending: THREE.AdditiveBlending, transparent: false, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uColor: { value: new THREE.Color(hex) }, uTime: { value: 0 }, uOpacity: { value: 1 }, uSeed: { value: i * 1.7 }, uWave: { value: 0 }, uWaveAmp: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        varying vec2 vUv; uniform vec3 uColor; uniform float uTime; uniform float uOpacity; uniform float uSeed; uniform float uWave; uniform float uWaveAmp;
        void main(){
          float y = vUv.y;
          float x = abs(vUv.x - 0.5) * 2.0 / mix(0.1, 1.0, y);
          float core = exp(-x * x * 3.2) + 0.35 * exp(-x * x * 26.0);
          float along = smoothstep(0.0, 0.05, y) * pow(1.0 - y, 1.6);
          float shimmer = 0.8 + 0.2 * sin(y * 15.0 - uTime * 1.1 + uSeed) * sin(uTime * 0.43 + uSeed * 2.0);
          float a = core * along * shimmer * uOpacity;
          // energy wave: a soft band that leaves the crystal and fades as it travels outward
          float band = exp(-pow((y - uWave * 0.75) * 9.0, 2.0)) * (1.0 - uWave) * smoothstep(0.0, 0.08, uWave);
          a += core * band * uWaveAmp * uOpacity;
          gl_FragColor = vec4(uColor * a, 1.0);
        }`,
    });
    const m = new THREE.Mesh(rayGeo, mat); m.renderOrder = -2; rayGroup.add(m); return m;
  });
  const haloTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    r.addColorStop(0, 'rgba(255,246,222,1)'); r.addColorStop(0.25, 'rgba(240,214,150,0.4)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: haloTex, blending: THREE.AdditiveBlending, transparent: false, depthWrite: false, toneMapped: false }));
  halo.renderOrder = -1; scene.add(halo);
  // inner light: sits inside the cluster and is refracted by it, so the crystal seems to breathe
  const core = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: haloTex, blending: THREE.AdditiveBlending, transparent: false, depthWrite: false, toneMapped: false }));
  core.renderOrder = -1; scene.add(core);
  const BREATH = 5.2; // seconds per cycle

  /* ---------- floating dust ---------- */
  const dust = (() => {
    const n = small ? 140 : 300, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { p[i * 3] = (rnd() - 0.5) * 22; p[i * 3 + 1] = (rnd() - 0.5) * 12; p[i * 3 + 2] = (rnd() - 0.5) * 9 - 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: haloTex, size: 0.07, sizeAttenuation: true, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xfff1d0 }));
    scene.add(pts); return pts;
  })();
  scene.add(new THREE.DirectionalLight(0xffffff, 2.2).translateX(-3).translateY(5).translateZ(6));

  /* ---------- poses: where the crystal sits and how the rays fan, per dark section ---------- */
  const fan = (from, to) => RAY_COLORS.map((_, i) => lerp(from, to, i / 6) * DEG);
  const POSES = {
    hero:     { wide: { x: 0.5, y: -0.02, s: 1.0 },  tall: { x: 0.0, y: 0.5, s: 0.5 },  fan: fan(66, -66),  len: 13, op: 0.62, glow: 1.0 },
    messages: { wide: { x: 0.74, y: 0.42, s: 0.5 },  tall: { x: 0.62, y: 0.8, s: 0.26 }, fan: fan(100, 166), len: 15, op: 0.4,  glow: 0.6 },
    booking:  { wide: { x: 0.0, y: 0.0, s: 0.86 },   tall: { x: 0.0, y: 0.0, s: 0.6 },   fan: fan(154, -154.6), len: 12, op: 0.7, glow: 1.3 },
  };
  let anchors = [];
  function measure() {
    anchors = [...document.querySelectorAll('[data-pose]')].map((el) => {
      const r = el.getBoundingClientRect();
      return { y: Math.max(0, r.top + scrollY + r.height / 2 - innerHeight / 2), top: r.top + scrollY, bottom: r.bottom + scrollY, pose: POSES[el.dataset.pose] };
    }).filter((a) => a.pose).sort((a, b) => a.y - b.y);
  }

  let tall = false, halfW = 1, halfH = 1;
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    tall = camera.aspect < 0.85;
    halfH = Math.tan(15 * DEG) * camera.position.z; halfW = halfH * camera.aspect;
    const bh = 2 * Math.tan(15 * DEG) * 30 * 1.12; backdrop.scale.set(bh * camera.aspect, bh, 1);
    backdrop.material.uniforms.uAspect.value = camera.aspect;
    measure(); dirty = true;
  }

  const cur = { x: 0, y: 0, s: 1, len: 12, op: 0, glow: 1, fan: new Array(7).fill(0) };
  function samplePose(y) {
    if (!anchors.length) return;
    let i = 0; while (i < anchors.length - 2 && y > anchors[i + 1].y) i++;
    const a = anchors[i], b = anchors[Math.min(i + 1, anchors.length - 1)];
    const t = a === b ? 0 : smooth((y - a.y) / (b.y - a.y));
    const pa = a.pose, pb = b.pose, fa = tall ? pa.tall : pa.wide, fb = tall ? pb.tall : pb.wide;
    cur.x = lerp(fa.x, fb.x, t); cur.y = lerp(fa.y, fb.y, t); cur.s = lerp(fa.s, fb.s, t);
    cur.len = lerp(pa.len, pb.len, t); cur.op = lerp(pa.op, pb.op, t); cur.glow = lerp(pa.glow, pb.glow, t);
    for (let k = 0; k < 7; k++) cur.fan[k] = lerp(pa.fan[k], pb.fan[k], t);
  }

  /* ---------- loop: only renders while a dark section is on screen ---------- */
  let dirty = true, sy = scrollY, last = performance.now(), time = 0, intro = reduced ? 1 : 0, ready = false;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  if (matchMedia('(pointer: fine)').matches && !reduced) {
    addEventListener('pointermove', (e) => { pointer.tx = (e.clientX / innerWidth - 0.5) * 2; pointer.ty = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
  }
  /* ---------- direct interaction: drag to spin, click to pulse ---------- */
  const user = { rotY: 0, rotX: 0, vel: 0, dragging: false, lastX: 0, lastY: 0, moved: 0, pulse: 0, sx: 0, sy: 0, r: 0 };
  const overCrystal = (e) => Math.hypot(e.clientX - user.sx, e.clientY - user.sy) < user.r;
  const interactive = (t) => t.closest && t.closest('a, button, summary, input, dialog, .booking-card, .message-card');
  addEventListener('pointerdown', (e) => {
    if (!ready || interactive(e.target) || !overCrystal(e) || !darkOnScreen()) return;
    user.dragging = true; user.lastX = e.clientX; user.lastY = e.clientY; user.moved = 0; user.vel = 0;
    root.classList.add('grabbing', 'touched');
  });
  addEventListener('pointermove', (e) => {
    if (user.dragging) {
      const dx = e.clientX - user.lastX, dy = e.clientY - user.lastY;
      user.lastX = e.clientX; user.lastY = e.clientY; user.moved += Math.abs(dx) + Math.abs(dy);
      user.rotY += dx * 0.011; user.vel = dx * 0.011;
      user.rotX = Math.max(-0.5, Math.min(0.5, user.rotX + dy * 0.005));
      dirty = true;
    } else if (ready && e.pointerType === 'mouse') {
      root.classList.toggle('grab', overCrystal(e) && !interactive(e.target));
    }
  }, { passive: true });
  const release = () => {
    if (!user.dragging) return;
    user.dragging = false; root.classList.remove('grabbing');
    if (user.moved < 6) user.pulse = 1;
    dirty = true;
  };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  addEventListener('seteraios:pulse', () => { user.pulse = Math.max(user.pulse, 0.7); dirty = true; });

  const darkOnScreen = () => { const top = scrollY, bot = top + innerHeight; return anchors.some((a) => a.bottom > top && a.top < bot); };

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (document.hidden) return;
    const target = scrollY;
    const moving = Math.abs(target - sy) > 0.5;
    if (!darkOnScreen() && ready) { sy = target; return; }
    const live = user.dragging || Math.abs(user.vel) > 0.0004 || user.pulse > 0.01;
    if (reduced && !dirty && !moving && !live) return;
    sy = reduced ? target : sy + (target - sy) * (1 - Math.exp(-dt * 7));
    if (!reduced) { time += dt; intro = Math.min(1, intro + dt / 2.6); }
    pointer.x += (pointer.tx - pointer.x) * 0.04; pointer.y += (pointer.ty - pointer.y) * 0.04;
    samplePose(sy);
    if (!user.dragging) { user.rotY += user.vel; user.vel *= Math.exp(-dt * 2.4); user.rotX *= Math.exp(-dt * 1.2); }
    user.pulse *= Math.exp(-dt * 2.2);
    const pulse = user.pulse;
    // breath: slow rise and fall; the wave leaves the crystal just after each peak
    const ph = (time / BREATH) % 1, breath = reduced ? 0.5 : 0.5 - 0.5 * Math.cos(ph * Math.PI * 2);
    const wave = clamp01((ph - 0.5) / 0.5);

    const e = smooth(intro);
    const cx = cur.x * halfW, cy = cur.y * halfH + Math.sin(time * 0.6) * 0.06;
    cluster.position.set(cx, cy, 0);
    cluster.scale.setScalar(cur.s * lerp(0.86, 1, e) * (1 + pulse * 0.05));
    spin.rotation.y = time * 0.16 + sy * 0.0016 + user.rotY;
    cluster.rotation.z = Math.sin(time * 0.35) * 0.03;
    cluster.rotation.x = 0.08 + pointer.y * 0.05 + user.rotX;
    user.sx = (0.5 + (cx - camera.position.x) / (2 * halfW)) * innerWidth; user.sy = (0.5 - cy / (2 * halfH)) * innerHeight; user.r = Math.max(70, (1.7 * cur.s / (2 * halfH)) * innerHeight);

    rayGroup.position.set(cx, cy - 0.15 * cur.s, -1.4);
    rayGroup.rotation.z = Math.sin(time * 0.12) * 0.05 - pointer.x * 0.14 + Math.sin(user.rotY) * 0.12;
    rays.forEach((m, k) => {
      const grow = smooth(e * 1.5 - k * 0.07);
      m.rotation.z = cur.fan[k];
      m.scale.set(cur.len * 0.34 * (1 + pulse * 0.5), cur.len * grow, 1);
      m.material.uniforms.uTime.value = time;
      m.material.uniforms.uOpacity.value = cur.op * grow * (1 + pulse * 1.1) * (0.92 + breath * 0.16);
      m.material.uniforms.uWave.value = wave;
      m.material.uniforms.uWaveAmp.value = reduced ? 0 : 0.85 * cur.glow;
    });
    halo.position.set(cx, cy, -1.0); halo.scale.setScalar(9 * cur.s * (1 + Math.sin(time * 0.8) * 0.04));
    halo.material.color.setScalar((0.08 + breath * 0.07 + pulse * 0.35) * cur.glow * e);
    core.position.set(cx, cy - 0.25 * cur.s, -0.35); core.scale.setScalar((2.2 + breath * 0.9) * cur.s);
    core.material.color.setScalar((0.05 + breath * 0.3 + pulse * 0.4) * cur.glow * e);
    quartz.emissiveIntensity = (0.02 + breath * 0.1) * cur.glow;
    dust.rotation.y = time * 0.012; dust.position.y = ((time * 0.05) % 1) * 0.6;
    backdrop.material.uniforms.uCenter.value.set(0.5 + cur.x * 0.5, 0.5 + cur.y * 0.5);
    backdrop.material.uniforms.uGlow.value = cur.glow * e;
    camera.position.x = pointer.x * 0.22; camera.position.y = -pointer.y * 0.14; camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
    dirty = false;
    if (!ready) { ready = true; root.classList.add('gl'); }
  }

  addEventListener('resize', resize);
  addEventListener('seteraios:layout', () => { measure(); dirty = true; });
  addEventListener('load', () => { measure(); dirty = true; });
  if ('ResizeObserver' in window) new ResizeObserver(() => { measure(); dirty = true; }).observe(document.body);
  canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); root.classList.remove('gl'); root.classList.add('no-gl'); });
  resize();
  requestAnimationFrame(frame);
}

start();
