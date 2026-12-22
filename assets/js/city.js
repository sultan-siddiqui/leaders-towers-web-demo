/* The logo as a city. The Kufic mark is a floor plan; every cell of it becomes a tower. */
import * as THREE from '../vendor/three.module.min.js';

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const C = { paper: 0xf1eee8, brass: 0xbb9a49, brown: 0x4a2d1d, horizon: 0x5a3216, zenith: 0x0f0704, ground: 0x0d0603 };

/* camera path: progress, polar, azimuth, radius, target x/y/z */
const KEYS = [
  [0.00, 0.03, 0.00, 66, 0, 0, 0],
  [0.30, 0.72, -0.55, 70, 0, 4, 0],
  [0.58, 1.18, -1.05, 60, 0, 8, 0],
  [0.82, 1.44, -1.50, 40, 2, 7, 0],
  [1.00, 1.555, -Math.PI / 2, 15.5, 1, 4.2, 0],
];
function cameraAt(p) {
  let i = 0; while (i < KEYS.length - 2 && p > KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = clamp((p - a[0]) / (b[0] - a[0])), pr = KEYS[Math.max(0, i - 1)], nx = KEYS[Math.min(KEYS.length - 1, i + 2)];
  return a.map((_, k) => { /* monotone-ish hermite keeps the flight continuous through the keys */
    const dt = b[0] - a[0], m0 = i === 0 ? 0 : (b[k] - pr[k]) / (b[0] - pr[0]) * dt, m1 = i === KEYS.length - 2 ? 0 : (nx[k] - a[k]) / (nx[0] - a[0]) * dt;
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * b[k] + (t3 - t2) * m1;
  });
}

export function createCity(canvas, boxes, { rtl = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.5, 700);
  const paper = new THREE.Color(C.paper), horizon = new THREE.Color(C.horizon), clear = new THREE.Color();
  scene.fog = new THREE.Fog(paper.clone(), 90, 260);
  const U = { uNight: { value: 0 }, uTime: { value: 0 } };

  const hemi = new THREE.HemisphereLight(0xffffff, 0xd9cdb8, 2.1);
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.2);
  sun.position.set(-26, 44, -20); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 5, far: 120 });
  scene.add(hemi, sun);

  /* ---- facade: floors, mullions and lit rooms, computed in the shader ---- */
  const facade = strength => {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, metalness: 0.05 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, { uRooms: { value: strength } });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute float aSeed; varying vec3 vL; varying vec3 vD; varying vec3 vNo; varying float vS;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        vD = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vL = position * vD; vNo = normal; vS = aSeed;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform float uNight, uTime, uRooms; varying vec3 vL; varying vec3 vD; varying vec3 vNo; varying float vS;
        float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float gWin; float gLit; float gSide; float gTrim;`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        gSide = 1.0 - step(0.5, abs(vNo.y));
        float u = abs(vNo.x) > 0.5 ? vL.z + vD.z * 0.5 : vL.x + vD.x * 0.5;
        vec2 q = vec2(u / 0.25, vL.y / 0.46), f = fract(q), aa = fwidth(q) + 1e-4;
        float wx = smoothstep(0.10 - aa.x, 0.10 + aa.x, f.x) * (1.0 - smoothstep(0.90 - aa.x, 0.90 + aa.x, f.x));
        float wy = smoothstep(0.28 - aa.y, 0.28 + aa.y, f.y) * (1.0 - smoothstep(0.96 - aa.y, 0.96 + aa.y, f.y));
        float detail = 1.0 - smoothstep(0.35, 1.1, max(aa.x, aa.y));
        gWin = mix(0.5, wx * wy, detail) * gSide * step(0.4, vD.y - vL.y);
        vec2 id = floor(q) + vec2(vS * 91.0, vS * 37.0);
        float r = h21(id), fl = h21(vec2(id.y, vS));
        float suite = h21(vec2(floor(id.x / 3.0), id.y) + 11.0);              /* rooms light up in runs, like real suites */
        gLit = step(0.62 - fl * 0.22, suite) * step(0.12, r) * (0.18 + 0.82 * pow(h21(id + 7.0), 1.6));
        gLit *= 0.45 + 0.75 * smoothstep(0.28, 0.96, f.y);                    /* brighter towards the ceiling */
        gLit = mix(0.16, gLit, detail);
        gLit *= 0.9 + 0.1 * sin(uTime * (0.4 + r) + r * 40.0);
        gTrim = gSide * smoothstep(vD.y - 0.075, vD.y - 0.05, vL.y) * step(1.2, vD.y);
        vec3 base = diffuseColor.rgb;
        vec3 day = mix(base, base * 0.66, gWin * 0.85);
        vec3 night = mix(base * 0.16, vec3(0.010, 0.007, 0.006), gWin) * mix(0.35, 1.0, uRooms);
        diffuseColor.rgb = mix(day, night, uNight);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec3 warm = mix(vec3(1.0, 0.50, 0.15), vec3(1.0, 0.74, 0.40), h21(id + 3.0));
        float fres = pow(1.0 - abs(dot(normalize(vViewPosition), normalize(vNormal))), 3.0);
        totalEmissiveRadiance += vec3(0.30, 0.15, 0.06) * fres * gWin * uNight * 0.6;
        totalEmissiveRadiance += warm * gWin * gLit * uNight * uRooms;
        totalEmissiveRadiance += vec3(0.95, 0.66, 0.24) * gTrim * uNight * uRooms * 0.65;`);
    };
    return m;
  };
  const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);

  /* ---- the mark ---- */
  const N = boxes.length, geo = unit.clone(), seeds = new Float32Array(N), info = [];
  const mark = new THREE.InstancedMesh(geo, facade(1.15), N);
  mark.castShadow = mark.receiveShadow = true; mark.frustumCulled = false;
  const brass = new THREE.Color(C.brass), brown = new THREE.Color(C.brown);
  const cellH = new Map(), heightOf = (x, y) => {
    const c = Math.round(x / 3.5), r = Math.round(y / 3.5), k = c + ',' + r;
    if (!cellH.has(k)) {
      const e = hash(c * 7.3 + r * 13.7);
      let h = 5 + e * 8;
      if (r === 3 && [0, 1, 5, 6].includes(c)) h = 3.2 + e * 2;   /* the dots stay low */
      if (c === 7) h = [15, 21, 30, 30, 22, 14][r];               /* the lam is the landmark at the end of the street */
      if (c === 8) h = [13, 17, 24, 23, 18, 12][r];
      cellH.set(k, h);
    }
    return cellH.get(k);
  };
  boxes.forEach(([x, y, w, d, tone, joint], i) => {
    seeds[i] = hash(i + 3);
    const cx = x + w / 2 - 15.25, cz = y + d / 2 - 10;
    let h = heightOf(x, y);
    if (joint) { const b = w < d || w === 1 ? heightOf(x + 1, y) : heightOf(x, y + 1); h = Math.min(heightOf(w === 1 ? x - 2.5 : x, w === 1 ? y : y - 2.5), b) * 0.82; }
    if (joint && Math.round(x / 3.5) === 7) h = Math.max(h, 12);
    info.push({ cx, cz, w, d, h, delay: (15.25 - cx) / 30.5 * 0.62 + hash(i) * 0.08, far: Math.hypot(cx, cz) / 18 * 0.35 });
    mark.setColorAt(i, tone ? brass : brown);
  });
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
  scene.add(mark);

  /* ---- the rest of town: plain massing blocks that only appear once we leave the plan ---- */
  const ctx = [];
  for (let gx = -30; gx <= 30; gx++) for (let gz = -30; gz <= 30; gz++) {
    const n = gx * 61 + gz, x = gx * 7 + (hash(n) - .5) * 1.2, z = gz * 7 + (hash(n + 9) - .5) * 1.2;
    if (Math.abs(x) < 21 && Math.abs(z) < 15) continue;
    if (Math.abs(z) < 3.4) continue;
    const dist = Math.hypot(x, z); if (dist > 200 || hash(n + 2) < .16) continue;
    ctx.push({ x, z, w: 3 + hash(n + 4) * 2.4, d: 3 + hash(n + 5) * 2.4, h: 1.6 + hash(n + 6) ** 3 * 13, dist });
  }
  const cg = unit.clone(); cg.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(ctx.map((_, i) => hash(i + 50))), 1));
  const town = new THREE.InstancedMesh(cg, facade(0.30), ctx.length);
  town.frustumCulled = false; const stone = new THREE.Color(0xc9c0b0);
  ctx.forEach((_, i) => town.setColorAt(i, stone)); scene.add(town);

  /* ---- ground: only shadows by day, a dark street with light spill by night ---- */
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: 0x4a2d1d, opacity: 0.26, fog: false }));
  shadow.receiveShadow = true; shadow.position.y = 0.01; scene.add(shadow);
  const street = new THREE.Mesh(new THREE.PlaneGeometry(520, 520).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...U, uC: { value: new THREE.Color(C.ground) }, uH: { value: horizon } },
    vertexShader: 'varying vec3 w; void main(){ w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform float uNight,uTime; uniform vec3 uC,uH; varying vec3 w;
      void main(){ vec2 d = max(abs(w.xz) - vec2(15.25,10.), 0.); float e = exp(-length(d) * .28);
        float lane = exp(-abs(w.z) * 3.) * step(-60., w.x);
        vec3 c = uC + vec3(.42,.24,.09) * e * .55 + vec3(.9,.55,.2) * lane * .10;
        float far = smoothstep(60., 230., length(w.xz)); c = mix(c, uH * .8, far);
        gl_FragColor = vec4(c, uNight); #include <colorspace_fragment>
      }`.replace('; #include', ';\n#include') }));
  street.position.y = 0.0; scene.add(street);

  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, uniforms: { ...U, a: { value: horizon }, b: { value: new THREE.Color(C.zenith) } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform vec3 a,b; uniform float uNight; varying vec3 d;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){ vec3 n = normalize(d); float t = clamp(n.y, 0., 1.);
        vec3 c = mix(a * 1.15, b, pow(t, .42)); c += vec3(.75,.42,.14) * exp(-t * 9.) * .5 * (0.6 + 0.4 * max(0., n.x));
        c += (h(gl_FragCoord.xy) - .5) * .006;
        gl_FragColor = vec4(c, uNight);
        #include <colorspace_fragment>
      }` }));
  sky.renderOrder = -2; scene.add(sky);

  /* ---- traffic ---- */
  const cars = Array.from({ length: 90 }, (_, i) => { const along = hash(i) > .45; return { along, lane: along ? [-14.6, -13.4, 13.4, 14.6, 0.16, -0.16][i % 6] : [-20.4, -19.4, 19.4, 20.4][i % 4], s: (3 + hash(i + 1) * 5) * (i % 2 ? 1 : -1), o: hash(i + 2) * 160 }; });
  const traffic = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, fog: true }), cars.length);
  traffic.frustumCulled = false;
  cars.forEach((c, i) => traffic.setColorAt(i, new THREE.Color(c.s > 0 ? 0xffe2ad : 0xd8662a))); scene.add(traffic);

  const M = new THREE.Matrix4(), state = { p: 0, intro: 0, mx: 0, my: 0, sx: 0, sy: 0 };
  let W = 1, H = 1, lastGrow = -1, lastIntro = -1, lastTown = -1, first = performance.now();

  function layout(grow, intro) {
    if (Math.abs(grow - lastGrow) < 1e-4 && Math.abs(intro - lastIntro) < 1e-4) return;
    lastGrow = grow; lastIntro = intro;
    info.forEach((b, i) => {
      const k = smooth(b.delay, b.delay + 0.3, intro), g = smooth(b.far, b.far + 0.65, grow);
      const s = Math.max(k, 0.0001), h = Math.max(lerp(0.55 * k, b.h, g), 0.001);
      M.makeScale(b.w * s, h, b.d * s); M.setPosition(b.cx, (1 - k) * 9, b.cz); mark.setMatrixAt(i, M);
    });
    mark.instanceMatrix.needsUpdate = true;
  }
  function raiseTown(g) {
    if (Math.abs(g - lastTown) < 1e-4) return; lastTown = g; town.visible = g > 0.001;
    ctx.forEach((b, i) => { const k = smooth(b.dist / 420, b.dist / 420 + 0.5, g); M.makeScale(b.w, Math.max(b.h * k, 0.0001), b.d); M.setPosition(b.x, -0.02, b.z); town.setMatrixAt(i, M); });
    town.instanceMatrix.needsUpdate = true;
  }
  function resize() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, W < 800 ? 1.75 : 1.6)); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
  }
  function render() {
    const t = (performance.now() - first) / 1000, p = state.p;
    state.sx += (state.mx - state.sx) * 0.05; state.sy += (state.my - state.sy) * 0.05;
    const night = smooth(0.38, 0.62, p);
    U.uTime.value = t; U.uNight.value = night;
    layout(smooth(0.03, 0.46, p) , state.intro); raiseTown(smooth(0.33, 0.62, p));
    clear.copy(paper).lerp(horizon, 1 - (1 - night) ** 4); renderer.setClearColor(clear, 1); scene.fog.color.copy(clear);
    
    hemi.intensity = lerp(2.1, 0.35, night); sun.intensity = lerp(2.2, 0.25, night); shadow.material.opacity = 0.26 * (1 - night);
    sky.visible = street.visible = traffic.visible = night > 0.002;
    if (night > 0.002) {
      traffic.material.opacity = night;
      cars.forEach((c, i) => { const d = ((c.o + t * c.s) % 160 + 160) % 160 - 80, L = 1.5; c.along ? M.makeScale(L, 0.07, 0.09) : M.makeScale(0.09, 0.07, L); M.setPosition(c.along ? d : c.lane, 0.12, c.along ? c.lane : d); traffic.setMatrixAt(i, M); });
      traffic.instanceMatrix.needsUpdate = true;
    }
    const k = cameraAt(p), asp = W / H, portrait = clamp((1.25 - asp) / 0.6), wide = lerp(1, 0.42, smooth(0.05, 0.3, p)) * (1 - smooth(0.7, 0.9, p));
    const fov = lerp(11, 30, smooth(0.02, 0.62, p)), lens = Math.tan(14 * Math.PI / 180) / Math.tan(fov * Math.PI / 360), fit = lerp(1.3 * 1.6 / Math.max(asp, 1.2), 1, smooth(0.05, 0.4, p));
    const phi = clamp(k[1] + state.sy * 0.07 * (1 - p) + 0.02, 0.012, 1.56), th = k[2] + state.sx * 0.09 * (1 - p * 0.85);
    /* on tall screens the plan fills whatever room the headline leaves under the header */
    const slot = state.slot || { cy: H * 0.3, h: H * 0.34 }, ppu = Math.min(slot.h * 0.84 / 20, W * 0.84 / 30.5), slotFit = H / (32.91 * ppu);
    const rad = k[3] * lens * lerp(fit, lerp(slotFit / 1.25, 1.06, smooth(0.3, 1, p)) * lerp(1, 1.25, 1 - smooth(0.7, 1, p)), portrait);
    camera.fov = fov; scene.fog.near = rad + lerp(40, -12, night); scene.fog.far = rad + lerp(150, 120, night);
    camera.position.set(k[4] + rad * Math.sin(phi) * Math.sin(th), Math.max(k[5] + rad * Math.cos(phi), 1.1), k[6] + rad * Math.sin(phi) * Math.cos(th));
    camera.lookAt(k[4], k[5], k[6]);
    /* the plan shares the opening screen with the headline, then takes the whole stage */
    const ox = (rtl ? 1 : -1) * W * 0.232 * wide * (1 - portrait), oy = lerp(H / 2 - slot.cy, H * 0.08, smooth(0.05, 0.3, p)) * (1 - smooth(0.7, 0.9, p)) * portrait;
    camera.setViewOffset(W, H, ox, oy, W, H);
    renderer.render(scene, camera);
  }
  resize(); raiseTown(0);
  return { state, render, resize, renderer };
}
