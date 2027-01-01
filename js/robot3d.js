// Korosuke — procedural 3D robot (three.js).
// Design: soft matte-white rounded body, a big round head with a glossy black
// screen for a face (eyes and mouth are drawn live, so he can make any
// expression), glowing cyan rings at the ears and wrists, a glowing collar,
// mitten hands, stubby legs, and a hatch on his back where his gadgets live.
// Every action returns a promise so scenes can be sequenced with await.
import * as THREE from 'three';
const { RoomEnvironment } = THREE;

const gsap = window.gsap;
const TAU = Math.PI * 2;
const CYAN = new THREE.Color(0x4fe9ff);
const REST = 0.32;           // arms hang a little out from the round body

/* ---------------- face screen colours ---------------- */
const FACE_COL = {
  normal: ['#b468ff', '#3fb2ff'], happy: ['#cf7bff', '#4fc4ff'], star: ['#ffe58a', '#ffb454'],
  angry: ['#ff8a3d', '#ff4d3d'], surprised: ['#5ff3ff', '#5ff3ff'], sleepy: ['#4fb8d8', '#4fb8d8'],
  dizzy: ['#a7f3ff', '#c48bff'], xx: ['#ff6b6b', '#ff6b6b'], sad: ['#7cc8ff', '#7cc8ff'],
  strain: ['#5ff3ff', '#ffb454'], listen: ['#a98bff', '#4fd2ff'],
};

export class Korosuke {
  constructor(container) {
    this.container = container;
    this.canvas = container.querySelector('canvas');
    this.ready = false;
    this.talkLevel = 0; this.talkTarget = 0; this.talking = false; this.wordKick = 0;
    this.look = { x: 0, y: 0, tx: 0, ty: 0, follow: true };
    this.face = { expr: 'normal', sx: 1, sy: 1, on: 1, chew: 0 };
    this.idle = true;
    this.lastPointer = 0; this.nextGlance = 0; this.nextTap = 6;
    this.clock = new THREE.Clock();
    try { this.#init(); this.ready = true; } catch (err) { console.warn('Korosuke 3D unavailable, using image fallback', err); }
  }

  /* ---------------- setup ---------------- */
  #init() {
    const renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    this.renderer = renderer;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene = scene;

    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    scene.add(new THREE.HemisphereLight(0xf4f2ff, 0x8a86c8, 0.85));
    const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(2.5, 4, 5); scene.add(key);
    const fill = new THREE.DirectionalLight(0xe8e4ff, 0.5); fill.position.set(-3, 1.5, 4); scene.add(fill);
    const rim = new THREE.DirectionalLight(0x4fe9ff, 1.1); rim.position.set(-4, 2, -3); scene.add(rim);
    const rim2 = new THREE.DirectionalLight(0x9b8cff, 0.8); rim2.position.set(4, 1, -3); scene.add(rim2);

    this.#build();
    this.resize();
    new ResizeObserver(() => this.resize()).observe(this.container);
    addEventListener('pointermove', (e) => this.#onPointer(e), { passive: true });
    this.#scheduleBlink();
    renderer.setAnimationLoop(() => this.#tick());
  }

  resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // keep the whole robot in frame for any aspect
    const fitH = 3.35, fov = 30 * Math.PI / 180;
    let dist = (fitH / 2) / Math.tan(fov / 2);
    const fitW = 2.9; const distW = (fitW / 2) / (Math.tan(fov / 2) * this.camera.aspect);
    dist = Math.max(dist, distW);
    this.camera.position.set(0, 1.62, dist);
    this.camera.lookAt(0, 1.55, 0);
    this.camera.updateProjectionMatrix();
    // resizing wipes the canvas; draw again straight away so he never flashes blank
    if (this.scene) this.renderer.render(this.scene, this.camera);
  }

  #mat() {
    const white = new THREE.MeshPhysicalMaterial({ color: 0xf4f4f8, roughness: 0.55, metalness: 0, clearcoat: 0.12, clearcoatRoughness: 0.5, envMapIntensity: 0.55, sheen: 0.6, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xe6e0ff) });
    const grey = new THREE.MeshPhysicalMaterial({ color: 0xd9dce6, roughness: 0.5, envMapIntensity: 0.5 });
    const dark = new THREE.MeshPhysicalMaterial({ color: 0x0b0d14, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.25, envMapIntensity: 0.35 });
    const glow = new THREE.MeshBasicMaterial({ color: CYAN.clone(), toneMapped: false });
    const spriteTex = (stops) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([o, col]) => r.addColorStop(o, col)); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); };
    const halo = new THREE.SpriteMaterial({ map: spriteTex([[0, 'rgba(120,240,255,.4)'], [0.4, 'rgba(79,233,255,.12)'], [1, 'rgba(79,233,255,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const flame = new THREE.SpriteMaterial({ map: spriteTex([[0, 'rgba(255,255,235,1)'], [0.25, 'rgba(160,240,255,.9)'], [0.6, 'rgba(79,233,255,.35)'], [1, 'rgba(79,233,255,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const sparkle = new THREE.SpriteMaterial({ map: spriteTex([[0, 'rgba(255,255,255,1)'], [0.2, 'rgba(255,230,160,.9)'], [1, 'rgba(255,190,90,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const croquette = new THREE.MeshPhysicalMaterial({ color: 0xc8812e, roughness: 0.85, clearcoat: 0.2 });
    // the model's own painted colours, with a glossy toy finish
    const skin = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.38, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.3, envMapIntensity: 0.45 });
    return { white, grey, dark, glow, halo, flame, sparkle, croquette, skin };
  }

  /** Rounded-rectangle patch wrapped on a sphere of radius r (angles in radians), with UVs. */
  #capGeo(lonW, latH, latOff, n, r, segR = 24, segA = 112) {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= segR; i++) {
      const rr = i / segR;
      for (let j = 0; j < segA; j++) {
        const a = (j / segA) * TAU, c = Math.cos(a), sn = Math.sin(a);
        const R = Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(sn), n), -1 / n);
        const lon = rr * R * c * lonW, lat = latOff + rr * R * sn * latH;
        pos.push(Math.sin(lon) * Math.cos(lat) * r, Math.sin(lat) * r, Math.cos(lon) * Math.cos(lat) * r);
        uv.push(0.5 + rr * R * c * 0.5, 0.5 + rr * R * sn * 0.5);
      }
    }
    for (let i = 0; i < segR; i++) for (let j = 0; j < segA; j++) {
      const a = i * segA + j, b = i * segA + ((j + 1) % segA), c = (i + 1) * segA + j, d = (i + 1) * segA + ((j + 1) % segA);
      idx.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  #build() {
    const M = this.M = this.#mat();
    const mesh = (geo, mat, parent, pos = [0, 0, 0], scale) => { const m = new THREE.Mesh(geo, mat); m.position.set(...pos); if (scale) m.scale.set(...scale); parent.add(m); return m; };
    const ring = (parent, r, tube, pos, rot = [0, 0, 0]) => { const m = mesh(new THREE.TorusGeometry(r, tube, 12, 48), M.glow, parent, pos); m.rotation.set(...rot); return m; };

    const root = this.root = new THREE.Group(); this.scene.add(root);
    const body = this.body = new THREE.Group(); root.add(body);       // turns around (rotation.y)

    // --- the body is made from the 3D model of the reference robot (assets/robot), cut into
    // moving pieces. The joints (groups) exist right away; the pieces load into them.
    const torso = this.torso = new THREE.Group(); body.add(torso);
    this.collar = new THREE.Object3D(); torso.add(this.collar);

    // --- back hatch (his gadgets live in here); placed on his back once the model loads ---
    const hatch = this.hatch = new THREE.Group(); hatch.position.set(0, 1.2, -0.44); hatch.rotation.y = Math.PI; hatch.scale.setScalar(0.72); torso.add(hatch);
    mesh(new THREE.CircleGeometry(0.2, 40), M.dark, hatch, [0, 0, 0.002]);                                    // the opening
    this.hatchRing = ring(hatch, 0.205, 0.018, [0, 0, 0.006]);
    const lid = this.hatchLid = new THREE.Group(); lid.position.set(0, 0.205, 0.012); hatch.add(lid);       // hinged at the top
    const lidDisc = mesh(new THREE.CylinderGeometry(0.198, 0.198, 0.035, 40), M.white, lid, [0, -0.205, 0.014]); lidDisc.rotation.x = Math.PI / 2;
    mesh(new THREE.TorusGeometry(0.11, 0.009, 8, 32), M.grey, lid, [0, -0.205, 0.034]);
    this.hatchGlow = new THREE.Sprite(M.sparkle); this.hatchGlow.scale.set(0.001, 0.001, 1); this.hatchGlow.position.z = 0.08; hatch.add(this.hatchGlow);
    this.hatchMouth = new THREE.Object3D(); this.hatchMouth.position.z = 0.1; hatch.add(this.hatchMouth);

    // --- head (turns about its middle) with the live face screen on the visor ---
    const head = this.head = new THREE.Group(); head.position.set(0, 2.28, -0.075); body.add(head);
    const fc = this.faceCanvas = document.createElement('canvas'); fc.width = 512; fc.height = 320;
    this.faceCtx = fc.getContext('2d');
    this.faceTex = new THREE.CanvasTexture(fc); this.faceTex.colorSpace = THREE.SRGBColorSpace;
    this.screenMat = new THREE.MeshPhysicalMaterial({ color: 0x020204, roughness: 0.22, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.6, emissive: 0xffffff, emissiveMap: this.faceTex, emissiveIntensity: 1.25, toneMapped: false });
    this.eyeLight = new THREE.PointLight(0x8f9cff, 0.35, 2.4); this.eyeLight.position.set(0, 0, 1.2); head.add(this.eyeLight);
    // the headphones: invisible anchors (the model has them); the soft halo stays off
    this.ears = [-1, 1].map((s) => {
      const ear = new THREE.Group(); ear.position.set(s * 0.84, -0.04, 0); head.add(ear);
      const h = new THREE.Sprite(M.halo); h.visible = false; ear.add(h); ear.userData.halo = h;
      return ear;
    });
    this.antennae = [];

    // --- arms: shoulder joint > elbow joint > claw. The model's arms already hang out a little,
    // so an inner group undoes the resting angle the animations use. ---
    this.arms = [-1, 1].map((s) => {
      const arm = new THREE.Group(); arm.position.set(s * 0.52, 1.43, -0.03); body.add(arm);
      const inner = new THREE.Group(); inner.rotation.z = -s * REST; arm.add(inner);
      const fore = new THREE.Group(); fore.position.set(s * 0.1, -0.25, 0); inner.add(fore);
      const hand = new THREE.Group(); hand.position.set(s * 0.13, -0.55, 0.07); fore.add(hand);
      arm.rotation.z = s * REST;
      return { arm, inner, fore, hand, s };
    });

    // --- legs ---
    this.legs = []; this.jets = [];
    [-1, 1].forEach((s) => {
      const leg = new THREE.Group(); leg.position.set(s * 0.3, 0.75, 0); body.add(leg); this.legs.push(leg);
      const jet = new THREE.Sprite(M.flame); jet.position.set(0, -0.8, 0.02); jet.scale.set(0.001, 0.001, 1); leg.add(jet); this.jets.push(jet);
    });

    this.#loadModel().catch((err) => { console.warn('Korosuke model failed to load', err); this.container.classList.add('robot-failed'); });
    this.#buildProps();
  }

  /** Load the robot model (assets/robot/korosuke.glb) and hang each part on the joint it moves with. */
  async #loadModel() {
    const gltf = await new THREE.GLTFLoader().loadAsync(new URL('../assets/robot/korosuke.glb', import.meta.url).href);
    const src = gltf.scene; src.updateMatrixWorld(true);
    const SC = 3.5;                                               // model is 0.86 tall; the scene expects ~3
    const W = (o) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).multiplyScalar(SC);
    const nm = (n) => n.replace(/\./g, '');                     // the loader drops the dots from part names
    const bone = (n) => src.getObjectByName(nm(n));
    const box = (n) => { const b = new THREE.Box3().setFromObject(src.getObjectByName(nm(n))); b.min.multiplyScalar(SC); b.max.multiplyScalar(SC); return b; };
    const toLocal = (g, w) => g.position.copy(w);
    // joint positions (scene units, relative to the body)
    const headC = box('Head.Shell').getCenter(new THREE.Vector3());
    toLocal(this.head, headC);
    const side = { L: 1, R: 0 };                                  // the model's left arm is on screen-right
    for (const k of ['L', 'R']) {
      const a = this.arms[side[k]];
      const sh = W(bone('Shoulder.' + k)), el = W(bone('Elbow.' + k)), wr = W(bone('Wrist.' + k));
      toLocal(a.arm, sh); a.fore.position.copy(el.clone().sub(sh)); a.hand.position.copy(wr.clone().sub(el)).add(new THREE.Vector3(0, -0.12, 0.05));
      a.pivots = { sh, el };
      const leg = this.legs[side[k]], hip = W(bone('Hip.' + k)); toLocal(leg, hip); leg.userData.pivot = hip;
      this.jets[side[k]].position.set(0, 0.03 - hip.y, 0.02);
      const ear = this.ears[side[k]], hp = box('Headphone.' + k).getCenter(new THREE.Vector3()); ear.position.copy(hp.sub(headC));
    }
    // move every part out of the skin and into the group of the joint it is fixed to
    const parts = [];
    src.traverse((o) => { if (o.isSkinnedMesh) parts.push(o); });
    for (const m of parts) {
      const sk = m.geometry.getAttribute('skinIndex'), sw = m.geometry.getAttribute('skinWeight');
      let j = sk.getX(0); if (sw && sw.getY(0) > sw.getX(0)) j = sk.getY(0);
      const b = m.skeleton.bones[j], bn = b.name;
      const g = m.geometry.clone();
      g.applyMatrix4(m.bindMatrix); g.applyMatrix4(m.skeleton.boneInverses[j]); g.applyMatrix4(b.matrixWorld);   // rest pose, world space
      g.scale(SC, SC, SC);
      ['skinIndex', 'skinWeight'].forEach((n) => g.deleteAttribute(n));
      const k = /L$/.test(bn) ? 'L' : 'R', a = this.arms[side[k]];
      let parent = this.torso, pivot = new THREE.Vector3();
      if (bn === 'Head' || /^(Visor|HeadShell|Crown|Headphone|Antenna)/.test(m.name)) { parent = this.head; pivot = headC; }
      else if (/^Shoulder[LR]$/.test(bn)) { parent = a.inner; pivot = a.pivots.sh; }
      else if (/^(Elbow|Wrist|Thumb|Finger)/.test(bn)) { parent = a.fore; pivot = a.pivots.el; }
      else if (/^(Hip|Knee|Ankle)[LR]$/.test(bn)) { const leg = this.legs[side[k]]; parent = leg; pivot = leg.userData.pivot; }
      g.translate(-pivot.x, -pivot.y, -pivot.z);
      let mat = m.material;
      if (m.name === 'VisorScreen') {
        // live face: map the screen flat onto the face canvas
        g.computeBoundingBox(); const bb = g.boundingBox, pos = g.getAttribute('position'), uv = [];
        for (let i = 0; i < pos.count; i++) uv.push((pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (pos.getY(i) - bb.min.y) / (bb.max.y - bb.min.y));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        mat = this.screenMat;
      }
      const mesh = new THREE.Mesh(g, mat); mesh.name = m.name;
      if (m.name === 'VisorScreen') this.screen = mesh;
      parent.add(mesh);
    }
    // the back hatch sits over the slot on his back
    const chest = box('Torso.Chest');
    this.hatch.position.set(0, chest.min.y + (chest.max.y - chest.min.y) * 0.42, chest.min.z - 0.02);
    this.modelReady = true;
    this.container.classList.add('robot-loaded');
  }

  #buildProps() {
    const M = this.M;
    // korokke (croquette) snack, held in the left mitten
    const kk = this.croquette = new THREE.Group(); kk.visible = false; kk.scale.setScalar(0.001); this.arms[0].hand.add(kk);
    kk.position.set(0, -0.06, 0.08);
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), M.croquette); bun.scale.set(1.35, 0.75, 0.95); kk.add(bun);
    this.bite = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), new THREE.MeshBasicMaterial({ color: 0xf3d9a0 })); this.bite.position.set(0.11, 0.02, 0); this.bite.scale.setScalar(0.001); kk.add(this.bite);
    // sparkle on the right mitten when he pulls something out
    this.sparkle = new THREE.Sprite(M.sparkle); this.sparkle.scale.set(0.001, 0.001, 1); this.arms[1].hand.add(this.sparkle); this.sparkle.position.set(0, -0.02, 0.1);
    this.propArm = 0;
  }

  /** Which hand holds props: the one facing the page (0 = screen-left, 1 = screen-right). */
  setPropArm(i) { if (this.ready) this.propArm = i; }
  get propSide() { return this.arms[this.propArm].s; }

  /* ---------------- the face screen ---------------- */
  #drawFace(t) {
    const g = this.faceCtx, W = 512, H = 320, F = this.face;
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    if (F.on <= 0) { this.faceTex.needsUpdate = true; return; }
    const [c1, c2] = FACE_COL[F.expr] || FACE_COL.normal;
    const grad = g.createLinearGradient(W * 0.2, 0, W * 0.8, 0);
    grad.addColorStop(0, c1); grad.addColorStop(0.32, c2); grad.addColorStop(0.5, c1); grad.addColorStop(0.82, c2);
    g.save();
    g.globalAlpha = F.on;
    g.fillStyle = grad; g.strokeStyle = grad; g.lineCap = 'round'; g.lineJoin = 'round';
    g.shadowColor = c2; g.shadowBlur = 30;
    // the eyes follow where he's looking
    const lx = this.look.x * 34, ly = this.look.y * 20 + (F.expr === 'listen' ? -14 : 0);
    const ey = H * 0.5 + ly, ex = [W * 0.31 + lx, W * 0.69 + lx];
    const e = F.expr;
    ex.forEach((x, i) => {
      const side = i ? 1 : -1;
      g.save(); g.translate(x, ey);
      if (e === 'normal' || e === 'happy') {                 // the happy arcs (squash vertically to blink)
        const big = e === 'happy' ? 1.12 : 1;
        g.scale(F.sx * big, Math.max(0.12, F.sy) * big);
        g.lineWidth = 27; g.beginPath(); g.arc(0, 30, 58, Math.PI * 1.14, Math.PI * 1.86); g.stroke();
        g.save(); g.shadowBlur = 0; g.strokeStyle = 'rgba(235,225,255,.4)'; g.lineWidth = 8; g.stroke(); g.restore();
      }
      else if (e === 'sleepy') { g.lineWidth = 11; g.beginPath(); g.arc(0, -10, 30, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); }
      else if (e === 'star') { star(g, 0, 0, 42, 16, t * 2 * side); }
      else if (e === 'xx') { g.lineWidth = 13; g.beginPath(); g.moveTo(-24, -24); g.lineTo(24, 24); g.moveTo(24, -24); g.lineTo(-24, 24); g.stroke(); }
      else if (e === 'strain') { g.lineWidth = 13; g.beginPath(); g.moveTo(-22 * side, -22); g.lineTo(18 * side, 0); g.lineTo(-22 * side, 22); g.stroke(); }
      else if (e === 'dizzy') { g.lineWidth = 7; g.beginPath(); for (let a = 0; a < 14; a += 0.2) { const r = a * 2.6, aa = a + t * 6 * side; a ? g.lineTo(Math.cos(aa) * r, Math.sin(aa) * r) : g.moveTo(0, 0); } g.stroke(); }
      else {
        const big = e === 'surprised' ? 1.3 : 1;
        const rx = 33 * F.sx * big, ry = 45 * F.sy * big;
        g.beginPath(); g.ellipse(0, 0, Math.max(2, rx), Math.max(2, ry), 0, 0, TAU); g.fill();
        if (e === 'angry' || e === 'sad') {                    // cut the top of the eye with a slanted lid
          g.shadowBlur = 0; g.fillStyle = '#000'; g.beginPath();
          const tilt = e === 'angry' ? side * 26 : -side * 20;
          g.moveTo(-60, -60); g.lineTo(60, -60); g.lineTo(60, -6 + tilt); g.lineTo(-60, -6 - tilt); g.closePath(); g.fill();
          g.fillStyle = grad; g.shadowBlur = 22;
        }
        if (e === 'sad') { const ty = ((t * 60) % 90); g.beginPath(); g.ellipse(side * 12, 40 + ty, 7, 10, 0, 0, TAU); g.fill(); }
      }
      g.restore();
    });
    // the mouth: a small glowing pixel mouth that moves with his voice
    const k = this.mouthK || 0, my = H * 0.76 + ly * 0.5, mx = W / 2 + lx * 0.6;
    if (F.chew > 0) { g.beginPath(); g.ellipse(mx, my, 24, 4 + F.chew * 18, 0, 0, TAU); g.fill(); }
    else if (k > 0.05) { roundRect(g, mx - (16 + k * 10), my - (3 + k * 13), (16 + k * 10) * 2, (3 + k * 13) * 2, 9); g.fill(); }
    else if (e === 'surprised') { g.lineWidth = 7; g.beginPath(); g.ellipse(mx, my, 12, 15, 0, 0, TAU); g.stroke(); }
    else if (e === 'angry' || e === 'sad') { g.lineWidth = 7; g.beginPath(); g.arc(mx, my + 18, 22, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); }
    else if (e === 'star') { g.lineWidth = 7; g.beginPath(); g.arc(mx, my - 16, 22, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); }
    g.restore();
    // soft sheen across the top of the glass
    const sh = g.createLinearGradient(0, 0, 0, H * 0.32); sh.addColorStop(0, 'rgba(255,255,255,.10)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sh; g.beginPath(); g.ellipse(W / 2, H * 0.02, W * 0.46, H * 0.3, 0, 0, Math.PI); g.fill();
    // LED dot-grid look
    g.globalAlpha = 0.22; g.fillStyle = '#000';
    for (let x = 0; x < W; x += 4) g.fillRect(x, 0, 1, H);
    for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1);
    g.globalAlpha = 1;
    this.faceTex.needsUpdate = true;
  }

  /** Change his face. ms = go back to normal afterwards. */
  setFace(expr = 'normal', ms = 0) {
    this.face.expr = expr; clearTimeout(this.faceT);
    const c = new THREE.Color((FACE_COL[expr] || FACE_COL.normal)[0]);
    this.#glowTo(expr === 'angry' ? new THREE.Color(0xff7a3d) : expr === 'happy' || expr === 'star' ? c : CYAN);
    if (ms) this.faceT = setTimeout(() => this.setFace('normal'), ms);
  }
  #glowTo(col) { gsap.to(this.M.glow.color, { r: col.r, g: col.g, b: col.b, duration: 0.35 }); }

  /* ---------------- loop ---------------- */
  #tick() {
    const dt = Math.min(0.05, this.clock.getDelta()), t = this.clock.elapsedTime;
    if (!this.ready || document.hidden) return;
    // idle bob & breathing
    if (this.idle) {
      this.root.position.y = Math.sin(t * 2.1) * 0.03;
      this.torso.scale.y = 1 + Math.sin(t * 2.1 + 0.6) * 0.008;
    }
    // look-at (head follows target)
    const L = this.look;
    L.x += (L.tx - L.x) * 0.08; L.y += (L.ty - L.y) * 0.08;
    if (!this.headBusy) { this.head.rotation.y = L.x * 0.45; this.head.rotation.x = -L.y * 0.25; }
    // talking: mouth follows the recorded voice (or a syllable wobble while typing silently)
    this.talkLevel += (this.talkTarget - this.talkLevel) * 0.35;
    this.wordKick *= 0.9;
    const syll = this.audioLevel != null ? this.audioLevel : Math.abs(Math.sin(t * 10.5)) * (0.55 + 0.45 * Math.abs(Math.sin(t * 3.7 + 1)));
    const k = this.talking ? Math.min(1, (0.25 + 0.75 * syll + this.wordKick * 0.4) * this.talkLevel) : 0;
    this.mouthK = k;
    // rings breathe gently, and pulse brighter with his voice
    const pulse = 0.85 + Math.sin(t * 2.4) * 0.08 + k * 0.35;
    this.ears.forEach((e) => e.userData.halo.scale.setScalar(0.42 * pulse));
    this.eyeLight.intensity = 0.25 + k * 0.3;
    // redraw the face screen only when something on it changed (the glow is costly to paint);
    // star, dizzy and sad faces keep moving, so those redraw every frame
    const F = this.face, r2 = (v) => Math.round(v * 100);
    const faceKey = [F.expr, r2(F.sx), r2(F.sy), r2(F.on), r2(F.chew), r2(k), r2(L.x), r2(L.y)].join('|');
    if (faceKey !== this.faceKey || F.expr === 'star' || F.expr === 'dizzy' || F.expr === 'sad') { this.faceKey = faceKey; this.#drawFace(t); }
    if (!this.armsBusy) this.#gesture(t);
    // head bobs on words, body sways a little while talking
    if (!this.headBusy && this.talking) { this.head.rotation.x += this.wordKick * 0.05; this.head.rotation.z = Math.sin(t * 1.7) * 0.05 + (this.gMode === 'shrug' || this.gMode === 'chin' ? 0.12 : 0); }
    else if (!this.headBusy) this.head.rotation.z *= 0.9;
    if (!this.flying) this.body.rotation.z += ((this.talking ? Math.sin(t * 1.3) * 0.03 : 0) - this.body.rotation.z) * 0.08;
    // idle life: glance around when the pointer is still, tap a foot now and then
    if (this.idle && !this.talking && !this.armsBusy) {
      if (this.look.follow && performance.now() - this.lastPointer > 5000 && t > this.nextGlance) {
        this.nextGlance = t + 2.5 + Math.random() * 3;
        this.look.tx = (Math.random() - 0.5) * 1.4; this.look.ty = (Math.random() - 0.6) * 0.6;
      }
      if (t > this.nextTap) { this.nextTap = t + 7 + Math.random() * 8; this.tapFoot(); }
    }
    // thruster flicker while flying
    if (this.flying) this.jets.forEach((j, i) => { const f = 0.34 + Math.sin(t * 40 + i) * 0.06 + Math.random() * 0.05; j.scale.set(f * 0.8, f * 1.4, 1); });
    this.renderer.render(this.scene, this.camera);
  }

  /** Talking gestures: a new gesture every couple of seconds, eased in smoothly. */
  #gesture(t) {
    const [L, R] = this.arms, ps = this.propSide || -1; // arm that faces the page points
    let T;
    if (this.talking && !this.lockGesture) {
      if (!this.gMode || t > (this.gNext || 0)) {
        const modes = ['beat', 'open', 'point', 'beat', 'shrug', 'chin', 'hips', 'open'];
        let m; do { m = modes[(Math.random() * modes.length) | 0]; } while (m === this.gMode);
        this.gMode = m; this.gNext = t + 1.6 + Math.random() * 1.8;
      }
      const g = Math.max(0, Math.sin(t * 2.8)), w = Math.sin(t * 5) * 0.08;
      T = {
        beat: [-0.15, 0, -0.2, 0.35 + g * 0.35, -0.35, -0.85 - g * 0.45],
        open: [-0.8 + w, -0.35, -0.55, 0.8 - w, -0.35, -0.55],
        point: ps < 0 ? [-1.25, -0.35, -0.15, 0.15, 0, -0.2] : [-0.15, 0, -0.2, 1.25, -0.35, -0.15],
        shrug: [-0.55, -0.2, -1.35, 0.55, -0.2, -1.35],
        chin: [-0.15, 0, -0.2, -0.25, -0.75, -2.05],
        hips: [-0.6, 0.3, -1.55, 0.6, 0.3, -1.55],
      }[this.gMode];
    } else {
      this.gMode = null;
      T = [-REST, Math.sin(t * 2.1) * 0.05, -0.12, REST, Math.sin(t * 2.1 + Math.PI) * 0.05, -0.12];
    }
    const k = 0.08;
    L.arm.rotation.z += (T[0] - L.arm.rotation.z) * k; L.arm.rotation.x += (T[1] - L.arm.rotation.x) * k; L.fore.rotation.x += (T[2] - L.fore.rotation.x) * k;
    R.arm.rotation.z += (T[3] - R.arm.rotation.z) * k; R.arm.rotation.x += (T[4] - R.arm.rotation.x) * k; R.fore.rotation.x += (T[5] - R.fore.rotation.x) * k;
    L.fore.rotation.z *= 0.9; R.fore.rotation.z *= 0.9;
  }

  #onPointer(e) {
    this.lastPointer = performance.now();
    if (!this.look.follow) return;
    const r = this.container.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height * 0.3;
    this.look.tx = Math.max(-1, Math.min(1, (e.clientX - cx) / (innerWidth * 0.5)));
    this.look.ty = Math.max(-1, Math.min(1, (e.clientY - cy) / (innerHeight * 0.5)));
  }
  lookAtPoint(x, y) { const r = this.container.getBoundingClientRect(); this.look.follow = false; this.look.tx = Math.max(-1, Math.min(1, (x - (r.left + r.width / 2)) / (innerWidth * 0.4))); this.look.ty = Math.max(-1, Math.min(1, (y - (r.top + r.height * 0.3)) / (innerHeight * 0.4))); }
  followPointer() { this.look.follow = true; }
  lookForward() { this.look.follow = false; this.look.tx = 0; this.look.ty = 0; }

  #scheduleBlink() {
    const next = 2500 + Math.random() * 3500;
    setTimeout(() => { this.blink(); this.#scheduleBlink(); }, next);
  }

  /* ---------------- face actions ---------------- */
  #eyesTo(sy, sx = 1, d = 0.08) { return gsap.to(this.face, { sy, sx, duration: d, ease: 'power2.out' }); }
  blink() { if (!this.ready || this.eyesBusy || this.face.expr !== 'normal') return; gsap.timeline().add(this.#eyesTo(0.08)).add(this.#eyesTo(1, 1, 0.12), '+=0.06'); }
  squint(on) { this.eyesBusy = on; return this.#eyesTo(on ? 0.4 : 1, on ? 1.1 : 1, 0.2); }
  happyEyes(on) { this.eyesBusy = on; this.setFace(on ? 'happy' : 'normal'); return Promise.resolve(); }

  setTalking(on) { this.talking = on; this.talkTarget = on ? 1 : 0; if (!on) this.audioLevel = null; }
  /** 0..1 loudness of the recorded voice right now (null = no audio). */
  setAudioLevel(v) { this.audioLevel = v; }
  pulseWord() { this.talkTarget = 1; this.wordKick = 1; }

  /** Boot-up: the screen flickers on. */
  boot() {
    if (!this.ready) return Promise.resolve();
    this.face.on = 0;
    return gsap.timeline()
      .to(this.face, { on: 1, duration: 0.06, repeat: 5, yoyo: true, ease: 'steps(1)' })
      .to(this.face, { on: 1, duration: 0.25 })
      .from(this.head.rotation, { x: 0.5, duration: 0.7, ease: 'back.out(2)' }, 0.2)
      .then();
  }

  /* ---------------- body actions ---------------- */
  /** Turn round to show his back. full = all the way (the hatch faces you). Unhurried, with a little step. */
  turnAway(full = false) {
    this.headBusy = true;
    const tl = gsap.timeline()
      .to(this.root.position, { y: -0.03, duration: 0.15, ease: 'sine.out' })
      .to(this.body.rotation, { y: Math.PI * (full ? 1 : 0.85), duration: 0.85, ease: 'power2.inOut' }, 0.05)
      .to(this.root.position, { y: 0, duration: 0.3, ease: 'sine.inOut' }, 0.45)
      .to(this.head.rotation, { y: full ? 0 : 0.25, x: -0.05, duration: 0.5 }, 0.25);
    this.legs.forEach((l, i) => tl.to(l.rotation, { x: -0.3, duration: 0.18, yoyo: true, repeat: 1 }, 0.1 + i * 0.3));
    return tl.then();
  }
  turnBack() {
    const tl = gsap.timeline({ onComplete: () => (this.headBusy = false) })
      .to(this.body.rotation, { y: 0, duration: 0.85, ease: 'power2.inOut' })
      .to(this.head.rotation, { y: 0, x: 0, duration: 0.45 }, 0.3);
    this.legs.forEach((l, i) => tl.to(l.rotation, { x: -0.3, duration: 0.18, yoyo: true, repeat: 1 }, 0.05 + i * 0.3));
    return tl.then();
  }

  /** Hand-over-hand pull on the page (facing away): reach up high, then haul down slowly.
   *  Returns { reach, haul } promises so the page can move only while the hand hauls. */
  pullPage(side = 1, dur = 1.1) {
    const { arm, fore } = this.arms[side], s = side === 1 ? 1 : -1; this.armsBusy = true;
    const tl = gsap.timeline({ onComplete: () => (this.armsBusy = false) })
      .to(arm.rotation, { z: s * 2.5, x: -0.25, duration: dur * 0.38, ease: 'sine.inOut' })
      .to(fore.rotation, { x: -0.1, duration: dur * 0.3 }, '<')
      .to(this.root.position, { y: 0.05, duration: dur * 0.38, ease: 'sine.inOut' }, '<')
      .addLabel('haul')
      .to(arm.rotation, { z: s * 0.4, x: 0.45, duration: dur * 0.62, ease: 'sine.inOut' })
      .to(fore.rotation, { x: -0.85, duration: dur * 0.55 }, '<')
      .to(this.root.position, { y: -0.05, duration: dur * 0.62, ease: 'sine.inOut' }, '<');
    return tl.then();
  }
  /** Arms back to rest after pulling. */
  restArms() { gsap.to(this.root.position, { y: 0, duration: 0.3 }); return this.relaxArms(); }

  /** Downward hand-swipe (pushing a slide along). */
  swipe(n = 1) {
    const { arm, fore } = this.arms[this.propArm], s = arm.position.x > 0 ? 1 : -1; this.armsBusy = true;
    const tl = gsap.timeline({ onComplete: () => (this.armsBusy = false) });
    for (let i = 0; i < n; i++) {
      tl.to(arm.rotation, { z: s * 1.5, x: -0.7, duration: 0.35, ease: 'sine.out' })
        .to(fore.rotation, { x: -0.6, duration: 0.3 }, '<')
        .to(arm.rotation, { z: s * 0.9, x: -0.2, duration: 0.4, ease: 'power2.in' })
        .to(fore.rotation, { x: -0.1, duration: 0.35 }, '<')
        .to(this.body.rotation, { y: -s * 0.18, duration: 0.4, ease: 'power2.in' }, '<');
    }
    tl.to(arm.rotation, { z: s * REST, x: 0, duration: 0.45, ease: 'sine.inOut' }).to(fore.rotation, { x: -0.12, duration: 0.45 }, '<').to(this.body.rotation, { y: 0, duration: 0.45 }, '<');
    return tl.then();
  }

  wave(n = 3) {
    const { arm, fore } = this.arms[1]; this.armsBusy = true;
    this.setFace('happy', 400 + n * 300);
    const tl = gsap.timeline({ onComplete: () => (this.armsBusy = false) });
    tl.to(arm.rotation, { z: 2.45, x: -0.15, duration: 0.35, ease: 'back.out(1.6)' }).to(fore.rotation, { x: 0, duration: 0.25 }, '<');
    for (let i = 0; i < n; i++) tl.to(fore.rotation, { z: 0.5, duration: 0.16 }).to(fore.rotation, { z: -0.4, duration: 0.16 });
    tl.to(fore.rotation, { z: 0, duration: 0.12 }).to(arm.rotation, { z: REST, duration: 0.4, ease: 'power2.inOut' });
    return tl.then();
  }

  /** Reach out with the screen-left claw and press a button beside him. Resolves at the moment of the press. */
  pressButton() {
    if (!this.ready) return Promise.resolve();
    const { arm, fore } = this.arms[0]; this.armsBusy = true; this.lockGesture = true;
    return gsap.timeline()
      .to(arm.rotation, { z: -1.3, x: -0.3, duration: 0.4, ease: 'power2.out' })
      .to(fore.rotation, { x: -0.25, z: 0, duration: 0.4, ease: 'power2.out' }, '<')
      .to(arm.rotation, { z: -1.48, duration: 0.12, ease: 'power2.in' })                // the poke
      .then();
  }
  releaseButton() { this.lockGesture = false; if (!this.ready) return Promise.resolve(); return gsap.to(this.arms[0].arm.rotation, { z: -1.3, duration: 0.12 }).then(() => this.relaxArms()); }

  /** Point toward a side of the screen (1 = right, -1 = left). */
  point(dir = 1) {
    const a = this.arms[dir > 0 ? 1 : 0]; this.armsBusy = true;
    return gsap.timeline().to(a.arm.rotation, { z: dir * 1.45, x: -0.25, duration: 0.4, ease: 'back.out(1.6)' }).to(a.fore.rotation, { x: -0.1, duration: 0.3 }, '<').then();
  }
  relaxArms() {
    return gsap.timeline({ onComplete: () => (this.armsBusy = false) })
      .to(this.arms[0].arm.rotation, { z: -REST, x: 0, duration: 0.45 }).to(this.arms[1].arm.rotation, { z: REST, x: 0, duration: 0.45 }, '<')
      .to([this.arms[0].fore.rotation, this.arms[1].fore.rotation], { x: -0.12, z: 0, duration: 0.45 }, '<').then();
  }

  /** A real jump: crouch (wind-up), spring up, hang a moment, land softly. */
  jump(height = 0.45) {
    this.idle = false;
    const air = 0.3 + height * 0.25;
    return gsap.timeline({ onComplete: () => (this.idle = true) })
      .to(this.root.scale, { y: 0.86, x: 1.08, duration: 0.18, ease: 'power2.out' })
      .to(this.root.position, { y: -0.04, duration: 0.18 }, '<')
      .to(this.root.scale, { y: 1.07, x: 0.95, duration: 0.14 })
      .to(this.root.position, { y: height, duration: air, ease: 'power2.out' }, '<')
      .to(this.root.scale, { y: 1, x: 1, duration: 0.2 }, '<0.1')
      .to(this.root.position, { y: 0, duration: air * 0.9, ease: 'power2.in' })
      .to(this.root.scale, { y: 0.88, x: 1.07, duration: 0.1 })
      .to(this.root.scale, { y: 1, x: 1, duration: 0.4, ease: 'elastic.out(1, .45)' }).then();
  }

  /** Reach up for something too high. */
  reachUp() {
    this.armsBusy = true;
    const [L, R] = this.arms;
    return gsap.timeline()
      .to([L.arm.rotation, R.arm.rotation], { z: (i) => (i ? 2.55 : -2.55), x: 0, duration: 0.4, ease: 'power2.out' })
      .to([L.fore.rotation, R.fore.rotation], { x: 0, duration: 0.3 }, '<').then();
  }

  coverEyes(on) {
    this.armsBusy = on; this.lockGesture = on;
    const tl = gsap.timeline();
    this.arms.forEach(({ arm, fore, s }) => {
      tl.to(arm.rotation, { z: on ? s * 0.6 : s * REST, x: on ? -2.0 : 0, duration: 0.4, ease: 'back.out(1.4)' }, 0)
        .to(fore.rotation, { x: on ? -1.5 : -0.12, z: on ? -s * 0.75 : 0, duration: 0.4 }, 0);
    });
    tl.to(this.head.rotation, { x: on ? 0.18 : 0, duration: 0.35 }, 0);
    return tl.then();
  }

  nod(n = 2) { this.headBusy = true; return gsap.timeline({ onComplete: () => (this.headBusy = false) }).to(this.head.rotation, { x: 0.2, duration: 0.18, yoyo: true, repeat: n * 2 - 1, ease: 'sine.inOut' }).then(); }
  shakeHead(n = 3) { this.headBusy = true; return gsap.timeline({ onComplete: () => (this.headBusy = false) }).to(this.head.rotation, { y: 0.3, duration: 0.14 }).to(this.head.rotation, { y: -0.3, duration: 0.2, yoyo: true, repeat: n, ease: 'sine.inOut' }).to(this.head.rotation, { y: 0, duration: 0.18 }).then(); }
  tilt(on) { this.headBusy = on; return gsap.to(this.head.rotation, { z: on ? 0.22 : 0, x: on ? 0.08 : 0, duration: 0.35 }).then(); }

  sigh() {
    this.setFace('sleepy', 1300);
    return gsap.timeline().to(this.head.rotation, { x: 0.3, duration: 0.6, ease: 'power2.inOut' })
      .to(this.torso.scale, { y: 0.95, duration: 0.6 }, '<').to(this.head.rotation, { x: 0, duration: 0.6 }).to(this.torso.scale, { y: 1, duration: 0.6 }, '<').then();
  }

  /** Happy dance for the easter egg. */
  async celebrate() {
    this.setFace('star');
    await Promise.all([this.jump(0.6), gsap.to(this.body.rotation, { y: `+=${TAU}`, duration: 1, ease: 'power2.inOut' }).then()]);
    this.body.rotation.y = 0;
    await this.wave(4);
    this.setFace('normal');
  }

  dustHands() {
    this.armsBusy = true;
    const [l, r] = this.arms;
    return gsap.timeline({ onComplete: () => (this.armsBusy = false) })
      .to([l.arm.rotation, r.arm.rotation], { z: (i) => (i ? 0.7 : -0.7), x: -0.8, duration: 0.3 })
      .to([l.fore.rotation, r.fore.rotation], { x: -1.3, duration: 0.3 }, '<')
      .to(l.fore.rotation, { z: 0.4, duration: 0.09, yoyo: true, repeat: 5 })
      .to([l.arm.rotation, r.arm.rotation], { z: (i) => (i ? REST : -REST), x: 0, duration: 0.4 })
      .to([l.fore.rotation, r.fore.rotation], { x: -0.12, z: 0, duration: 0.4 }, '<').then();
  }

  /* ---------------- props (the croquette is 3D; stick + vacuum are drawn on the page) ---------------- */
  showProp(name) {
    const p = this.croquette, on = name === 'croquette';
    if (on) p.visible = true;
    return gsap.to(p.scale, { x: on ? 1 : 0.001, y: on ? 1 : 0.001, z: on ? 1 : 0.001, duration: on ? 0.45 : 0.25, ease: on ? 'back.out(2.2)' : 'back.in(2)', onComplete: () => { if (!on) p.visible = false; } }).then();
  }
  async putAway() { this.lockGesture = false; await this.showProp(null); await this.relaxArms(); }

  /* ---------------- the back hatch ---------------- */
  openHatch() {
    gsap.to(this.hatchGlow.scale, { x: 0.5, y: 0.5, duration: 0.3 });
    return gsap.to(this.hatchLid.rotation, { x: -1.9, duration: 0.35, ease: 'back.out(2)' }).then();
  }
  closeHatch() {
    gsap.to(this.hatchGlow.scale, { x: 0.001, y: 0.001, duration: 0.2 });
    return gsap.timeline().to(this.hatchLid.rotation, { x: 0, duration: 0.25, ease: 'power2.in' }).to(this.hatchLid.rotation, { x: -0.15, duration: 0.06, yoyo: true, repeat: 1 }).then();
  }
  /** Reach back over his shoulder into the hatch (he should be turned away). deep = rummage in deep. */
  reachPouch(deep = false) {
    const { arm, fore } = this.arms[1]; this.armsBusy = true; this.lockGesture = true; this.headBusy = true;
    if (this.hatchLid.rotation.x > -1) this.openHatch();
    return gsap.timeline()
      .to(arm.rotation, { z: 2.2, x: 1.1, duration: deep ? 0.35 : 0.2, ease: 'power2.out' })
      .to(fore.rotation, { x: -1.5, z: -0.3, duration: deep ? 0.3 : 0.18 }, '<')
      .to(this.head.rotation, { y: 0.4, x: 0.15, duration: 0.25 }, '<')
      .to(this.root.rotation, { x: deep ? -0.1 : -0.04, duration: 0.25 }, '<')
      .then(() => { if (deep) return gsap.to(fore.rotation, { z: 0.2, duration: 0.12, yoyo: true, repeat: 5 }).then(); });
  }
  /** Pull it out and up over his shoulder. */
  pullOut(fast = false) {
    const { arm, fore } = this.arms[1], d = fast ? 0.14 : 0.3;
    return gsap.timeline()
      .to(arm.rotation, { x: 0, z: 2.55, duration: d, ease: 'back.out(1.6)' })
      .to(fore.rotation, { x: 0, z: 0, duration: d }, '<')
      .to(this.root.rotation, { x: 0, duration: d }, '<')
      .to(this.head.rotation, { x: -0.25, y: 0.2, duration: d }, '<')
      .fromTo(this.sparkle.scale, { x: 0.05, y: 0.05 }, { x: 0.6, y: 0.6, duration: d * 0.6, yoyo: true, repeat: 1 }, '<+0.05').then();
  }
  /** Back to normal after the hatch show. */
  pouchDone() {
    this.lockGesture = false;
    this.closeHatch();
    return gsap.timeline({ onComplete: () => { this.headBusy = false; } })
      .to(this.root.rotation, { x: 0, duration: 0.3 })
      .to(this.head.rotation, { x: 0, y: 0, duration: 0.3 }, '<').then(() => this.relaxArms());
  }
  /** Fling the held item up (small follow-through). */
  toss() {
    const { arm } = this.arms[1];
    return gsap.timeline().to(arm.rotation, { z: 2.0, x: -0.6, duration: 0.1 }).to(arm.rotation, { z: 2.6, x: 0, duration: 0.2 }).then();
  }
  /** The big reveal: arm straight up, gadget held high, star eyes. (Facing the viewer.) */
  holdUp() {
    const { arm, fore } = this.arms[1]; this.armsBusy = true; this.lockGesture = true; this.headBusy = true;
    this.setFace('star');
    return gsap.timeline()
      .to(this.root.scale, { y: 0.9, x: 1.05, duration: 0.15 })
      .to(arm.rotation, { z: 2.6, x: -0.1, duration: 0.3, ease: 'back.out(2)' })
      .to(fore.rotation, { x: 0, z: 0, duration: 0.25 }, '<')
      .to(this.root.scale, { y: 1.04, x: 0.98, duration: 0.2 }, '<')
      .to(this.root.position, { y: 0.12, duration: 0.25, ease: 'power2.out' }, '<')
      .to(this.head.rotation, { x: -0.2, duration: 0.3 }, '<')
      .fromTo(this.sparkle.scale, { x: 0.1, y: 0.1 }, { x: 1.1, y: 1.1, duration: 0.3, yoyo: true, repeat: 1 }, '<')
      .to(this.root.scale, { y: 1, x: 1, duration: 0.3 })
      .to(this.root.position, { y: 0, duration: 0.4, ease: 'sine.inOut' }, '<').then();
  }
  /** After a reveal: let go of the pose. */
  async endHoldUp() { this.lockGesture = false; this.headBusy = false; this.setFace('normal'); await this.relaxArms(); }

  /* ---------------- flying ---------------- */
  flyStart(dir = 0) {
    if (!this.ready) return Promise.resolve();
    this.idle = false; this.flying = true;
    gsap.to(this.body.rotation, { z: -dir * 0.28, duration: 0.4, ease: 'power2.out' });
    this.legs.forEach((l, i) => gsap.to(l.rotation, { x: 0.25 + i * 0.1, duration: 0.35 }));
    return gsap.timeline().to(this.root.scale, { y: 0.86, x: 1.07, duration: 0.15 }).to(this.root.scale, { y: 1.04, x: 0.97, duration: 0.18 }).to(this.root.position, { y: 0.25, duration: 0.25 }, '<').then();
  }
  flyEnd() {
    if (!this.ready) return Promise.resolve();
    this.flying = false;
    this.jets.forEach((j) => gsap.to(j.scale, { x: 0.001, y: 0.001, duration: 0.2 }));
    this.legs.forEach((l) => gsap.to(l.rotation, { x: 0, duration: 0.3 }));
    gsap.to(this.body.rotation, { z: 0, duration: 0.45, ease: 'back.out(2)' });
    return gsap.timeline({ onComplete: () => (this.idle = true) })
      .to(this.root.position, { y: 0, duration: 0.22, ease: 'power2.in' })
      .to(this.root.scale, { y: 0.84, x: 1.09, duration: 0.1 })
      .to(this.root.scale, { y: 1, x: 1, duration: 0.5, ease: 'elastic.out(1, .4)' }).then();
  }

  /* ---------------- moods ---------------- */
  tapFoot() {
    if (!this.ready || this.flying) return;
    const leg = this.legs[(Math.random() * 2) | 0];
    gsap.timeline().to(leg.rotation, { x: -0.25, duration: 0.14 }).to(leg.rotation, { x: 0, duration: 0.12, ease: 'power2.in' }).to(leg.rotation, { x: -0.2, duration: 0.14 }).to(leg.rotation, { x: 0, duration: 0.12, ease: 'power2.in' });
  }
  /** Hands on hips, chest out. */
  proud() {
    if (!this.ready) return Promise.resolve();
    this.armsBusy = true; this.headBusy = true; this.setFace('happy');
    const [L, R] = this.arms;
    return gsap.timeline({ onComplete: () => { this.setFace('normal'); this.relaxArms(); this.headBusy = false; } })
      .to([L.arm.rotation, R.arm.rotation], { z: (i) => (i ? 0.6 : -0.6), x: 0.3, duration: 0.35, ease: 'back.out(1.6)' })
      .to([L.fore.rotation, R.fore.rotation], { x: -1.55, duration: 0.35 }, '<')
      .to(this.head.rotation, { x: -0.22, duration: 0.35 }, '<')
      .to(this.torso.scale, { x: 1.05, z: 1.05, duration: 0.35 }, '<')
      .to({}, { duration: 1.1 })
      .to(this.torso.scale, { x: 1, z: 1, duration: 0.35 })
      .to(this.head.rotation, { x: 0, duration: 0.35 }, '<').then();
  }
  /** Shiver with big eyes, hands up near the face. */
  scared(ms = 1400) {
    if (!this.ready) return Promise.resolve();
    this.armsBusy = true; this.eyesBusy = true; this.setFace('surprised');
    const [L, R] = this.arms;
    return gsap.timeline({ onComplete: () => { this.eyesBusy = false; this.setFace('normal'); this.relaxArms(); } })
      .to([L.arm.rotation, R.arm.rotation], { z: (i) => (i ? 0.45 : -0.45), x: -1.1, duration: 0.2 })
      .to([L.fore.rotation, R.fore.rotation], { x: -1.5, duration: 0.2 }, '<')
      .to(this.root.position, { x: 0.025, duration: 0.04, yoyo: true, repeat: Math.round(ms / 80) }, '<')
      .set(this.root.position, { x: 0 }).then();
  }
  /** Sad face with falling tears on the screen, head down. */
  cry() {
    if (!this.ready) return Promise.resolve();
    this.headBusy = true; this.eyesBusy = true; this.setFace('sad');
    return gsap.timeline({ onComplete: () => { this.headBusy = false; this.eyesBusy = false; this.setFace('normal'); } })
      .to(this.head.rotation, { x: 0.3, duration: 0.4 }).to({}, { duration: 1.6 }).to(this.head.rotation, { x: 0, duration: 0.4 }).then();
  }
  /** Cross! Angry eyes, hot rings, a stamp of the foot. */
  stomp() {
    if (!this.ready) return Promise.resolve();
    this.eyesBusy = true; this.setFace('angry');
    const tl = gsap.timeline({ onComplete: () => { this.eyesBusy = false; } });
    this.legs.forEach((l, i) => tl.to(l.rotation, { x: -0.5, duration: 0.14 }, i * 0.35).to(l.rotation, { x: 0, duration: 0.08, ease: 'power3.in' }, i * 0.35 + 0.14).to(this.root.position, { y: -0.03, duration: 0.06, yoyo: true, repeat: 1 }, i * 0.35 + 0.22));
    tl.to(this.torso.scale, { x: 1.05, y: 0.97, duration: 0.15, yoyo: true, repeat: 1 }, 0.2);
    return tl.then();
  }
  angry() { return this.stomp(); }
  /** Wiggle — someone is poking him. */
  tickled() {
    if (!this.ready) return Promise.resolve();
    this.setFace('happy');
    return gsap.timeline({ onComplete: () => this.setFace('normal') }).to(this.body.rotation, { z: 0.12, duration: 0.08, yoyo: true, repeat: 5 }).to(this.body.rotation, { z: 0, duration: 0.1 }).then();
  }
  /** Munch a korokke. */
  async snack() {
    if (!this.ready || this.armsBusy) return;
    const a = this.arms[0], s = a.s;
    this.armsBusy = true; this.lockGesture = true;
    await this.showProp('croquette');
    await gsap.timeline().to(a.arm.rotation, { z: s * 0.35, x: -0.9, duration: 0.35 }).to(a.fore.rotation, { x: -1.75, z: -s * 0.5, duration: 0.35 }, '<').then();
    this.setFace('happy');
    for (let i = 0; i < 3; i++) {
      await gsap.to(this.face, { chew: 1, duration: 0.14, yoyo: true, repeat: 1 }).then();
      await gsap.to(this.head.rotation, { x: 0.12, duration: 0.12, yoyo: true, repeat: 1 }).then();
      gsap.to(this.bite.scale, { x: 0.6 + i * 0.4, y: 0.6 + i * 0.4, z: 0.6 + i * 0.4, duration: 0.1 });
    }
    this.face.chew = 0;
    await this.showProp(null);
    this.bite.scale.setScalar(0.001);
    this.setFace('normal'); this.lockGesture = false;
    window.dispatchEvent(new CustomEvent('korosuke:snacked'));
    await this.relaxArms();
  }

  /** Screen (page) coordinates of a 3D object. */
  screenOf(obj) {
    const v = new THREE.Vector3(); obj.getWorldPosition(v); v.project(this.camera);
    const r = this.canvas.getBoundingClientRect();
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
  }
  pouchScreen() { return this.screenOf(this.hatchMouth); }
  handScreen() { return this.screenOf(this.sparkle); }
  nozzleScreen() { return this.handScreen(); }
  stickTipScreen() { return this.handScreen(); }
}

/** Revolve a profile [[radius, y], …] (top to bottom or bottom to top) round the y axis. */
function lathe(pts, seg = 56) {
  const pos = [], idx = [], uv = [];
  pts.forEach(([r, y], i) => { for (let j = 0; j < seg; j++) { const a = (j / seg) * TAU; pos.push(Math.sin(a) * r, y, Math.cos(a) * r); uv.push(j / seg, i / (pts.length - 1)); } });
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * seg + j, b = i * seg + ((j + 1) % seg), c = (i + 1) * seg + j, d = (i + 1) * seg + ((j + 1) % seg);
    if (pts[i][1] < pts[i + 1][1]) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function star(g, x, y, R, r, rot) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = rot + (i * Math.PI) / 4, rr = i % 2 ? r : R; g.lineTo(x + Math.cos(a - Math.PI / 2) * rr, y + Math.sin(a - Math.PI / 2) * rr); } g.closePath(); g.fill(); }
