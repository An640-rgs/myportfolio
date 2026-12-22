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

  let travel = 0, last = performance.now(), lastScroll = window.scrollY, warp = 1.4;
  renderer.setAnimationLoop(now => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    // Scrolling fires the thrusters: stars stretch into streaks
    const speed = Math.abs(window.scrollY - lastScroll);
    lastScroll = window.scrollY;
    warp += (Math.min(speed / 60, 1) - warp) * Math.min(dt * 3, 1);
    travel += dt * (6 + warp * 190);
    stars.uniforms.travel.value = travel;
    stars.uniforms.warp.value = Math.min(warp, 1);
    stars.uniforms.time.value = nebula.uniforms.time.value = now / 1000;
    nebula.uniforms.scroll.value = window.scrollY / Math.max(document.body.scrollHeight, 1);
    camera.rotation.y += (-pointer.x * 0.12 - camera.rotation.y) * 0.04;
    camera.rotation.x += (-pointer.y * 0.08 - camera.rotation.x) * 0.04;
    renderer.render(scene, camera);
  });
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
