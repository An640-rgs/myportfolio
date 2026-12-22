// 3D space scene: flying starfield, nebula, shooting stars and a ringed planet (Three.js)
import * as THREE from "./vendor/three.min.js";

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const pointer = { x: 0, y: 0 };
window.addEventListener("pointermove", e => {
  pointer.x = e.clientX / window.innerWidth - 0.5;
  pointer.y = e.clientY / window.innerHeight - 0.5;
}, { passive: true });

const noise = `
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p*=2.02;a*=.5;}return v;}`;

const THREE_HALF_FOV = 35 * Math.PI / 180;

function createRenderer(canvas, alpha) {
  try {
    const renderer = new THREE.WebGLRenderer({ canvas, alpha, antialias: alpha });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    return renderer;
  } catch {
    return null; // no WebGL: the CSS background stays
  }
}

/* ---------- Full-page starfield ---------- */
function starfield() {
  const canvas = document.getElementById("space");
  const renderer = createRenderer(canvas, false);
  if (!renderer) return;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 500);
  const DEPTH = 400;

  // Nebula clouds drawn behind everything
  const nebula = new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false,
    uniforms: { time: { value: 0 }, scroll: { value: 0 }, aspect: { value: 1 } },
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `varying vec2 v;uniform float time,scroll,aspect;${noise}
    void main(){
      vec2 p=(v-.5)*vec2(aspect,1.)*2.2+vec2(0.,-scroll*1.4);
      float a=fbm(vec3(p,time*.02)),b=fbm(vec3(p*1.7+4.,time*.015));
      vec3 c=vec3(.008,.008,.035);
      c+=vec3(.22,.09,.42)*smoothstep(.48,.85,a)*.75;
      c+=vec3(.02,.22,.36)*smoothstep(.52,.88,b)*.65;
      c+=vec3(.42,.08,.28)*smoothstep(.62,.95,a*b*2.)*.4;
      gl_FragColor=vec4(c,1.);
    }`
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), nebula);
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  scene.add(sky);

  const count = window.innerWidth < 700 ? 1400 : 3500;
  const position = new Float32Array(count * 3), seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    position.set([(Math.random() - 0.5) * 360, (Math.random() - 0.5) * 240, Math.random() * DEPTH], i * 3);
    seed[i] = Math.random();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
  const stars = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { travel: { value: 0 }, time: { value: 0 }, warp: { value: 0 }, ratio: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float seed;uniform float travel,time,warp,ratio;varying float a,s,w;varying vec2 dir;
    void main(){
      vec3 p=position;p.z=mod(p.z+travel,${DEPTH}.)-${DEPTH}.;
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      s=seed;w=warp;dir=normalize(gl_Position.xy/gl_Position.w+.0001);
      a=smoothstep(-${DEPTH}.,-${DEPTH}.*.6,p.z)*(.6+.4*sin(time*(1.+seed*3.)+seed*40.));
      gl_PointSize=ratio*clamp((1.+seed*2.2)*90./-mv.z,1.,7.)*(1.+warp*5.);
    }`,
    fragmentShader: `varying float a,s,w;varying vec2 dir;
    void main(){
      vec2 p=gl_PointCoord-.5;p.y=-p.y;
      float along=dot(p,dir),across=dot(p,vec2(-dir.y,dir.x));
      float d=length(vec2(along,across*(1.+w*8.)));
      float glow=smoothstep(.5,0.,d);
      vec3 c=s<.15?vec3(.6,.85,1.):s>.88?vec3(1.,.78,.62):vec3(.95,.94,1.);
      gl_FragColor=vec4(c,glow*a);
    }`
  });
  const points = new THREE.Points(geometry, stars);
  points.frustumCulled = false;
  scene.add(points);

  const animateActors = reduced ? null : actors(scene, camera, renderer.getPixelRatio());

  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    nebula.uniforms.aspect.value = camera.aspect;
    if (reduced) renderer.render(scene, camera);
  }
  window.addEventListener("resize", resize);
  resize();
  if (reduced) return;

  let travel = 0, last = performance.now(), lastScroll = window.scrollY, warp = 0;
  const start = last;
  renderer.setAnimationLoop(now => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    // Scrolling fires the thrusters: stars stretch into streaks
    const speed = Math.abs(window.scrollY - lastScroll);
    lastScroll = window.scrollY;
    // Hyperspace jump for the first moments after the page opens
    const intro = Math.max(1 - (now - start) / 2200, 0);
    warp += (Math.max(Math.min(speed / 40, 1), intro) - warp) * Math.min(dt * 4, 1);
    travel += dt * (26 + warp * 260);
    animateActors(dt, now / 1000, warp);
    stars.uniforms.travel.value = travel;
    stars.uniforms.warp.value = Math.min(warp, 1);
    stars.uniforms.time.value = nebula.uniforms.time.value = now / 1000;
    nebula.uniforms.scroll.value = window.scrollY / Math.max(document.body.scrollHeight, 1);
    camera.rotation.y += (-pointer.x * 0.12 - camera.rotation.y) * 0.04;
    camera.rotation.x += (-pointer.y * 0.08 - camera.rotation.x) * 0.04;
    renderer.render(scene, camera);
  });
}

/* ---------- Moving objects: galaxy, asteroids and a rocket that follows your scroll ---------- */
function actors(scene, camera, ratio) {
  const small = window.innerWidth < 700;
  const sun = new THREE.DirectionalLight(0xfff0e0, 2.6);
  sun.position.set(-4, 5, 6);
  const rim = new THREE.DirectionalLight(0x7c5cff, 2.2);
  rim.position.set(5, -2, -2);
  scene.add(sun, rim, new THREE.AmbientLight(0x8890ff, 0.5));
  // Half the visible width and height at a given distance from the camera
  const halfH = d => Math.tan(THREE_HALF_FOV) * d;
  const halfW = d => halfH(d) * camera.aspect;

  /* Spiral galaxy */
  const n = small ? 5000 : 14000;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const r = Math.pow(Math.random(), 1.6) * 46;
    const a = (i % 4) * Math.PI / 2 + r * 0.14 + (Math.random() - 0.5) * 0.55;
    const spread = (Math.random() - 0.5) * (2 + r * 0.08);
    pos.set([Math.cos(a) * r + spread, (Math.random() - 0.5) * 2.2, Math.sin(a) * r + spread], i * 3);
    const t = r / 46;
    col.set([1 - t * 0.55, 0.72 - t * 0.32, 0.6 + t * 0.4], i * 3);
  }
  const galaxyGeometry = new THREE.BufferGeometry();
  galaxyGeometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  galaxyGeometry.setAttribute("tint", new THREE.BufferAttribute(col, 3));
  const galaxy = new THREE.Points(galaxyGeometry, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { ratio: { value: ratio } },
    vertexShader: "attribute vec3 tint;uniform float ratio;varying vec3 c;void main(){c=tint;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=ratio*clamp(170./-mv.z,1.,3.);}",
    fragmentShader: "varying vec3 c;void main(){gl_FragColor=vec4(c,smoothstep(.5,0.,length(gl_PointCoord-.5))*.5);}"
  }));
  const tilt = new THREE.Group();
  tilt.rotation.set(0.75, 0, -0.35);
  tilt.add(galaxy);
  scene.add(tilt);

  /* Asteroids tumbling towards you */
  const rockMaterial = new THREE.MeshStandardMaterial({ color: 0x8d83b5, roughness: 0.9, flatShading: true });
  const shapes = [0, 1, 2].map(seed => {
    const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 0.75 + 0.5 * Math.abs(Math.sin(x * 12.9 + y * 78.2 + z * 37.7 + seed * 5));
      p.setXYZ(i, x * k, y * k, z * k);
    }
    return g;
  });
  function place(rock, z) {
    const side = Math.random() < 0.5 ? -1 : 1;
    // Stay near the edges so the text stays readable
    rock.position.set(side * halfW(-z) * (0.55 + Math.random() * 0.7), (Math.random() - 0.5) * halfH(-z) * 2, z);
  }
  const rocks = Array.from({ length: small ? 9 : 22 }, (_, i) => {
    const rock = new THREE.Mesh(shapes[i % 3], rockMaterial);
    rock.scale.setScalar(0.35 + Math.random() * 1.3);
    place(rock, -15 - Math.random() * 130);
    rock.userData = { spin: (Math.random() - 0.5) * 1.6, speed: 4 + Math.random() * 9 };
    scene.add(rock);
    return rock;
  });

  /* Rocket */
  const paint = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.25, ...extra });
  const white = paint(0xf4f1fa), pink = paint(0xf0abfc), glass = paint(0x7dd3fc, { emissive: 0x1d6f99 });
  const model = new THREE.Group();
  const add = (geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    model.add(mesh);
    return mesh;
  };
  add(new THREE.CylinderGeometry(0.62, 0.72, 2.3, 24), white, 0, 0, 0);
  add(new THREE.ConeGeometry(0.62, 1.2, 24), pink, 0, 1.75, 0);
  add(new THREE.TorusGeometry(0.27, 0.07, 10, 24), pink, 0, 0.45, 0.66);
  add(new THREE.SphereGeometry(0.25, 20, 20), glass, 0, 0.45, 0.56);
  add(new THREE.CylinderGeometry(0.4, 0.55, 0.35, 20), paint(0x453a6b), 0, -1.3, 0);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + Math.PI / 2;
    add(new THREE.ConeGeometry(0.34, 1.15, 4), pink, Math.cos(a) * 0.75, -0.9, Math.sin(a) * 0.75);
  }
  const rocket = new THREE.Group();
  rocket.add(model);
  rocket.scale.setScalar(small ? 0.55 : 1);
  scene.add(rocket);

  /* Exhaust flame */
  const m = 260, flame = new Float32Array(m * 3), life = new Float32Array(m), drift = [];
  const flameGeometry = new THREE.BufferGeometry();
  flameGeometry.setAttribute("position", new THREE.BufferAttribute(flame, 3));
  flameGeometry.setAttribute("life", new THREE.BufferAttribute(life, 1));
  const exhaust = new THREE.Points(flameGeometry, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { ratio: { value: ratio } },
    vertexShader: "attribute float life;uniform float ratio;varying float l;void main(){l=life;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=ratio*life*520./-mv.z;}",
    fragmentShader: "varying float l;void main(){float g=smoothstep(.5,0.,length(gl_PointCoord-.5));vec3 c=mix(vec3(.55,.2,1.),vec3(1.,.82,.4),smoothstep(.35,.95,l));gl_FragColor=vec4(c,g*l);}"
  }));
  exhaust.frustumCulled = false;
  scene.add(exhaust);

  let next = 0, previous = null;
  const DIST = 32;
  return (dt, time, warp) => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? window.scrollY / max : 0;

    galaxy.rotation.y += dt * (0.09 + warp * 0.3);
    tilt.position.set(halfW(95) * (0.55 - progress * 1.1), halfH(95) * (0.35 - progress * 0.5), -95);

    rocks.forEach(rock => {
      rock.rotation.x += rock.userData.spin * dt;
      rock.rotation.y += rock.userData.spin * dt * 0.7;
      rock.position.z += (rock.userData.speed + warp * 70) * dt;
      if (rock.position.z > -6) place(rock, -130 - Math.random() * 30);
    });

    // Weave from side to side down the page, nose pointing where it flies
    const x = Math.cos(progress * Math.PI * 5) * halfW(DIST) * 0.72 + Math.sin(time * 0.9) * 0.6;
    const y = -halfH(DIST) * 0.45 + Math.sin(progress * Math.PI * 9) * halfH(DIST) * 0.3 + Math.sin(time * 1.7) * 0.7;
    if (!previous) previous = { x, y };
    const vx = (x - rocket.position.x) * 3, vy = (y - rocket.position.y) * 3 + 7;
    rocket.position.x += (x - rocket.position.x) * Math.min(dt * 3, 1);
    rocket.position.y += (y - rocket.position.y) * Math.min(dt * 3, 1);
    rocket.position.z = -DIST;
    const heading = Math.atan2(vy, vx) - Math.PI / 2;
    rocket.rotation.z += Math.atan2(Math.sin(heading - rocket.rotation.z), Math.cos(heading - rocket.rotation.z)) * Math.min(dt * 4, 1);
    model.rotation.y = Math.sin(time * 1.3) * 0.5;

    const back = { x: Math.sin(rocket.rotation.z), y: -Math.cos(rocket.rotation.z) };
    const s = rocket.scale.x;
    for (let k = 0; k < 4; k++) {
      const i = next++ % m;
      flame.set([rocket.position.x + back.x * 1.6 * s + (Math.random() - 0.5) * 0.4, rocket.position.y + back.y * 1.6 * s + (Math.random() - 0.5) * 0.4, -DIST], i * 3);
      drift[i] = [back.x * (7 + Math.random() * 5) + (Math.random() - 0.5) * 2, back.y * (7 + Math.random() * 5) + (Math.random() - 0.5) * 2];
      life[i] = 1;
    }
    for (let i = 0; i < m; i++) {
      if (!drift[i]) continue;
      flame[i * 3] += drift[i][0] * dt;
      flame[i * 3 + 1] += drift[i][1] * dt;
      life[i] = Math.max(life[i] - dt * 1.5, 0);
    }
    flameGeometry.attributes.position.needsUpdate = flameGeometry.attributes.life.needsUpdate = true;
  };
}

/* ---------- Hero planet ---------- */
function planet() {
  const canvas = document.getElementById("planet");
  if (!canvas) return;
  const renderer = createRenderer(canvas, true);
  if (!renderer) return;
  canvas.parentElement.classList.add("webgl");
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.z = 9;
  const world = new THREE.Group();
  world.rotation.set(0.35, 0, -0.3);
  scene.add(world);

  const surface = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: "varying vec3 p,n;void main(){p=position;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 p,n;uniform float time;${noise}
    void main(){
      float c=cos(time*.12),s=sin(time*.12);
      vec3 q=vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x);
      float band=fbm(q*1.3+fbm(q*2.4)*1.6);
      vec3 col=mix(vec3(.09,.05,.28),vec3(.45,.27,.85),smoothstep(.3,.55,band));
      col=mix(col,vec3(.97,.62,.9),smoothstep(.55,.72,band));
      col=mix(col,vec3(.5,.9,1.),smoothstep(.7,.85,band));
      float light=max(dot(n,normalize(vec3(-.7,.5,.6))),0.);
      col*=.12+light*1.15;
      col+=vec3(.45,.35,1.)*pow(1.-max(n.z,0.),2.5)*.8;
      gl_FragColor=vec4(col,1.);
    }`
  });
  world.add(new THREE.Mesh(new THREE.SphereGeometry(1.7, 64, 64), surface));

  const atmosphere = new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec3 n;void main(){float g=pow(max(-n.z,0.)*1.9,3.);gl_FragColor=vec4(.5,.4,1.,clamp(g,0.,.75));}"
  });
  world.add(new THREE.Mesh(new THREE.SphereGeometry(2.0, 48, 48), atmosphere));

  // Ring made of thousands of tiny rocks
  const n = 4500, ring = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 2.25 + Math.random() * 0.95 + (Math.random() < 0.35 ? 0.15 : 0);
    ring.set([Math.cos(angle) * radius, (Math.random() - 0.5) * 0.07, Math.sin(angle) * radius], i * 3);
  }
  const ringGeometry = new THREE.BufferGeometry();
  ringGeometry.setAttribute("position", new THREE.BufferAttribute(ring, 3));
  const dust = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { ratio: { value: renderer.getPixelRatio() } },
    vertexShader: "uniform float ratio;void main(){gl_PointSize=1.7*ratio;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "void main(){gl_FragColor=vec4(.85,.76,1.,.7);}"
  });
  const rocks = new THREE.Points(ringGeometry, dust);
  world.add(rocks);

  const moons = [[3.4, 0.22, 0.55, 0x7dd3fc], [3.9, 0.13, -0.35, 0xf0abfc]].map(([orbit, size, speed, color], i) => {
    const c = new THREE.Color(color);
    const moon = new THREE.Mesh(new THREE.SphereGeometry(size, 24, 24), new THREE.ShaderMaterial({
      uniforms: { color: { value: new THREE.Vector3(c.r, c.g, c.b) } },
      vertexShader: "varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "varying vec3 n;uniform vec3 color;void main(){float l=max(dot(n,normalize(vec3(-.7,.5,.6))),0.);gl_FragColor=vec4(sqrt(color)*(.25+l),1.);}"
    }));
    world.add(moon);
    return { moon, orbit, speed, phase: i * 2.6 };
  });

  function render(time) {
    surface.uniforms.time.value = time;
    rocks.rotation.y = time * 0.08;
    moons.forEach(m => {
      const a = time * m.speed + m.phase;
      m.moon.position.set(Math.cos(a) * m.orbit, Math.sin(a) * 0.7, Math.sin(a) * m.orbit * 0.7);
    });
    world.rotation.y += (pointer.x * 0.7 - world.rotation.y) * 0.05;
    world.rotation.x += (0.35 + pointer.y * 0.5 - world.rotation.x) * 0.05;
    renderer.render(scene, camera);
  }
  let visible = true;
  new ResizeObserver(() => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Keep the whole system in view on narrow screens
    camera.position.z = 9.4 / Math.min(camera.aspect, 1);
    camera.updateProjectionMatrix();
    render(performance.now() / 1000);
  }).observe(canvas);
  if (reduced) return;
  new IntersectionObserver(([entry]) => visible = entry.isIntersecting).observe(canvas);
  renderer.setAnimationLoop(now => visible && render(now / 1000));
}

starfield();
planet();
