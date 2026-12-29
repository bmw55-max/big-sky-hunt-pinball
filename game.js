/* ==========================================================================
   BIG SKY HUNT 3D — Modern Three.js WebGL Montana Pinball Machine
   True 3D PBR Cabinet, Backbox, Corkscrew Spiral Ramp, 360° Vertical Loop,
   2 Mechanical Spinning Flappers (Spinners), Trophy Cabin Multiball Lock,
   Upper 3rd Flipper, 7 3D Pop Bumpers (PIKE/BASS/BUCK/ELK/CAMP/MOOSE/TROUT),
   3D Grizzly Boss Bash Toy & 3D Yellowstone Fly Fishing!
   ========================================================================== */

(() => {
  "use strict";

  const canvas = document.getElementById("pinball-canvas");
  const sound = new window.PinballSound();

  // DOM HUD elements
  const scoreEl = document.getElementById("score-display");
  const highScoreEl = document.getElementById("highscore-display");
  const ballEl = document.getElementById("ball-display");
  const multEl = document.getElementById("mult-display");
  const lockEl = document.getElementById("lock-display");
  const calloutEl = document.getElementById("callout-text");
  const drainBannerEl = document.getElementById("drain-banner");
  const tiltOverlay = document.getElementById("tilt-overlay");
  const gameoverOverlay = document.getElementById("gameover-overlay");
  const finalScoreEl = document.getElementById("final-score");
  const finalTrophiesEl = document.getElementById("final-trophies");
  const finalFishEl = document.getElementById("final-fish");
  const finalLoopsEl = document.getElementById("final-loops");
  const finalBestEl = document.getElementById("final-best");

  // Puzzle HUD elements
  const pDeerItem = document.getElementById("puzzle-deer");
  const pElkItem = document.getElementById("puzzle-elk");
  const pBearItem = document.getElementById("puzzle-bear");
  const pFishItem = document.getElementById("puzzle-fish");
  const pGrandItem = document.getElementById("puzzle-grand");
  const sDeer = document.getElementById("status-deer");
  const sElk = document.getElementById("status-elk");
  const sBear = document.getElementById("status-bear");
  const sFish = document.getElementById("status-fish");
  const sGrand = document.getElementById("status-grand");
  const fDeer = document.getElementById("fill-deer");
  const fElk = document.getElementById("fill-elk");
  const fBear = document.getElementById("fill-bear");
  const fFish = document.getElementById("fill-fish");
  const fGrand = document.getElementById("fill-grand");

  // Logical Playfield Coordinates (mapped to 3D World Space)
  const W = 540;
  const H = 860;
  const BALL_R = 10;
  const SCALE = 0.04; // 540 -> 21.6 world units wide, 860 -> 34.4 world units long
  const toWX = (x) => (x - W / 2) * SCALE;
  const toWZ = (y) => (y - H / 2) * SCALE;
  const toWY = (h) => h * SCALE;

  const GRAVITY = 0.275;
  const SUBSTEPS = 6;
  const MAX_SPEED = 21.5;

  // Game State
  let score = 0;
  let highScore = Number(localStorage.getItem("bigsky_pinball_hi_v3") || 0);
  let ballNum = 1;
  const TOTAL_BALLS = 3;
  let multiplier = 1;
  let loopsRidden = 0;
  let fishCaught = 0;
  let cabinLocks = 0;
  let gameOver = false;
  let tilted = false;
  let tiltWarnings = 0;
  let tiltDecayTimer = 0;
  let ballSaveTimer = 0;
  let ballSaveArmed = true;
  let autoLaunchTimer = 0;
  let drainBannerTimeout = 0;
  let frameCount = 0;
  let strobeTimer = 0;
  let shakeTimer = 0;
  let cameraMode = 0; // 0 = 3D Dynamic, 1 = 3D Low Action, 2 = Overhead Pro

  // Interactive Puzzles
  const puzzles = {
    deerStep: 0,
    deerBeaten: false,
    elkComboTimer: 0,
    elkBeaten: false,
    bearHits: 0,
    bearBeaten: false,
    fishStep: 0,
    fishBeaten: false,
    grandActive: false,
    grandTimer: 0,
    grandBeaten: false,
  };

  // Inputs
  const keys = { left: false, right: false, plunger: false };
  let plungerCharge = 0;
  let plungerCharging = false;
  const FIXED_STEP_MS = 1000 / 60;
  const MAX_FRAME_STEPS = 4;

  // =========================================================================
  // PLAYFIELD GEOMETRY & MECHANISMS (Clean Clearances, Zero Stuck-Ball Traps)
  // =========================================================================
  const walls = [];
  function addPolyWalls(pts, restitution = 0.55) {
    for (let i = 0; i < pts.length - 1; i++) {
      walls.push({
        x1: pts[i][0], y1: pts[i][1],
        x2: pts[i + 1][0], y2: pts[i + 1][1],
        restitution,
      });
    }
  }

  // Outer perimeter & top arch
  const outerArch = [];
  const archCx = 270, archCy = 178, archRx = 252, archRy = 158;
  for (let i = 0; i <= 32; i++) {
    const a = Math.PI + (Math.PI * i) / 32;
    outerArch.push([archCx + Math.cos(a) * archRx, archCy + Math.sin(a) * archRy]);
  }
  addPolyWalls(outerArch, 0.52);

  // Left & Right outer walls + shooter lane
  addPolyWalls([[18, 178], [18, 678], [156, 796]], 0.52);
  addPolyWalls([[522, 178], [522, 830], [490, 830], [490, 198]], 0.5);
  addPolyWalls([[490, 198], [490, 678], [352, 796]], 0.52);

  // Upper-left inward deflector + lower drain bounce deflectors
  addPolyWalls([[18, 225], [34, 248], [18, 272]], 0.75);
  addPolyWalls([[18, 520], [46, 558], [18, 588]], 0.85);
  addPolyWalls([[490, 520], [462, 558], [490, 588]], 0.85);

  // Shooter one-way exit guide
  addPolyWalls([[490, 198], [472, 152]], 0.5);

  // Left & Right Inlane guides feeding cleanly onto the flippers
  addPolyWalls([[58, 586], [58, 670], [156, 738]], 0.45);
  addPolyWalls([[450, 586], [450, 670], [352, 738]], 0.45);

  // Top M-O-N-T rollover lane dividers
  addPolyWalls([[184, 58], [184, 108]], 0.6);
  addPolyWalls([[250, 58], [250, 108]], 0.6);
  addPolyWalls([[316, 58], [316, 108]], 0.6);

  // Slingshots
  const slingshots = [
    { x1: 98, y1: 564, x2: 162, y2: 662, nx: 0.84, ny: -0.54, flash: 0 },
    { x1: 410, y1: 564, x2: 346, y2: 662, nx: -0.84, ny: -0.54, flash: 0 },
  ];
  addPolyWalls([[98, 564], [98, 646], [162, 662]], 0.5);
  addPolyWalls([[410, 564], [410, 646], [346, 662]], 0.5);

  // Top M-O-N-T Rollovers
  const rollovers = [
    { x: 152, y: 88, r: 15, label: "M", lit: false, cooldown: 0 },
    { x: 217, y: 88, r: 15, label: "O", lit: false, cooldown: 0 },
    { x: 282, y: 88, r: 15, label: "N", lit: false, cooldown: 0 },
    { x: 347, y: 88, r: 15, label: "T", lit: false, cooldown: 0 },
  ];

  // Centerpiece 3D Grizzly Boss Bash Toy
  const grizzlyBoss = { x: 254, y: 238, r: 42, flash: 0, shake: 0 };

  // 7 3D Illuminated Montana Pop Bumpers
  const bumpers = [
    { x: 196, y: 152, r: 20, points: 300, label: "PIKE",  color: 0x1a7fa0, hex: "#1a7fa0", rim: 0xbcefff, flash: 0, pitch: 0 },
    { x: 312, y: 152, r: 20, points: 300, label: "BASS",  color: 0x228c6e, hex: "#228c6e", rim: 0xbff5e6, flash: 0, pitch: 1 },
    { x: 155, y: 318, r: 23, points: 250, label: "BUCK",  color: 0xd9641e, hex: "#d9641e", rim: 0xffe17d, flash: 0, pitch: 2 },
    { x: 353, y: 318, r: 23, points: 250, label: "ELK",   color: 0x2088cc, hex: "#2088cc", rim: 0xb5f4ff, flash: 0, pitch: 3 },
    { x: 254, y: 365, r: 25, points: 350, label: "CAMP",  color: 0xd42c3c, hex: "#d42c3c", rim: 0xffd27d, flash: 0, pitch: 4 },
    { x: 156, y: 406, r: 20, points: 300, label: "MOOSE", color: 0x2e944e, hex: "#2e944e", rim: 0xc4f5d2, flash: 0, pitch: 5 },
    { x: 352, y: 406, r: 20, points: 300, label: "TROUT", color: 0x1c94a3, hex: "#1c94a3", rim: 0xbff4fa, flash: 0, pitch: 6 },
  ];

  // Whitetail Deer Standup Targets (W -> T -> M)
  const deerTargets = [
    { x: 74, y: 368, r: 12, label: "W", hit: false, flash: 0 },
    { x: 74, y: 422, r: 12, label: "T", hit: false, flash: 0 },
    { x: 74, y: 476, r: 12, label: "M", hit: false, flash: 0 },
  ];

  // Right Bonus Standup Targets (R-A-M)
  const rightTargets = [
    { x: 432, y: 368, r: 12, label: "R", flash: 0 },
    { x: 432, y: 422, r: 12, label: "A", flash: 0 },
    { x: 432, y: 476, r: 12, label: "M", flash: 0 },
  ];

  // 2 Mechanical Spinning Flappers (Spinners!)
  const spinners = [
    { x: 108, y: 312, w: 34, angle: 0, angVel: 0, spinAccum: 0, cooldown: 0, label: "GRIZZLY SPINNER", color: 0x38d9ff },
    { x: 404, y: 312, w: 34, angle: 0, angVel: 0, spinAccum: 0, cooldown: 0, label: "RAPIDS SPINNER",  color: 0xffb338 },
  ];

  // Trophy Cabin Multiball Lock Scoop (Dedicated Multiball Zone!)
  const cabinLock = {
    x: 372,
    y: 214,
    r: 22,
    cooldown: 0,
    flash: 0,
    holdBall: null,
    holdTimer: 0,
  };

  // Yellowstone River Fly-Fishing Hole (Rollover Sensor)
  const fishingSpot = {
    x: 254,
    y: 472,
    r: 26,
    cooldown: 0,
    splashTimer: 0,
    jumpTimer: 0,
  };

  // 3D Vertical 360° Big Sky Loop-de-Loop Ramp (Left Entrance)
  const leftLoopGate = { x: 108, y: 274, r: 22, flash: 0 };
  // 3D path for the vertical 360° loop + elevated chrome return wireform
  function buildLeftLoopCurve() {
    const pts = [];
    // Entry climbing into vertical 3D loop centered near (95, 195)
    pts.push(new THREE.Vector3(toWX(108), toWY(10), toWZ(274)));
    pts.push(new THREE.Vector3(toWX(104), toWY(22), toWZ(232)));
    // True 3D vertical loop-de-loop rising up to height 130!
    const lCx = 96, lCz = 185, lR = 52;
    for (let i = 0; i <= 20; i++) {
      const a = -Math.PI / 2 + (Math.PI * 2 * i) / 20;
      const yH = 68 + Math.sin(a) * lR;
      const zOff = Math.cos(a) * lR * 0.65;
      const xShift = lCx - (i / 20) * 32;
      pts.push(new THREE.Vector3(toWX(xShift), toWY(Math.max(16, yH)), toWZ(lCz + zOff)));
    }
    // Elevated chrome habitrail sweeping smoothly down left side to left inlane
    pts.push(new THREE.Vector3(toWX(54), toWY(46), toWZ(255)));
    pts.push(new THREE.Vector3(toWX(34), toWY(40), toWZ(350)));
    pts.push(new THREE.Vector3(toWX(34), toWY(32), toWZ(475)));
    pts.push(new THREE.Vector3(toWX(48), toWY(20), toWZ(548)));
    pts.push(new THREE.Vector3(toWX(64), toWY(10), toWZ(585)));
    return new THREE.CatmullRomCurve3(pts);
  }
  const leftLoopCurve = buildLeftLoopCurve();

  // 3D Spinning Corkscrew Spiral Ramp (Right Entrance — 2 Full 3D Spiral Turns!)
  const rightRampGate = { x: 404, y: 274, r: 22, flash: 0 };
  function buildRightSpiralCurve() {
    const pts = [];
    // Climb up from right ramp gate into the spiral tower at (445, 195)
    pts.push(new THREE.Vector3(toWX(404), toWY(10), toWZ(274)));
    pts.push(new THREE.Vector3(toWX(418), toWY(42), toWZ(222)));
    pts.push(new THREE.Vector3(toWX(446), toWY(82), toWZ(180)));
    // 2 full corkscrew spiral revolutions spinning downward around tower (448, 198)!
    const sCx = 446, sCz = 198, sR = 38;
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const angle = t * Math.PI * 4; // 2 full 360° spins!
      const h = 92 - t * 50; // Descends from height 92 to 42 while spinning
      pts.push(new THREE.Vector3(
        toWX(sCx + Math.cos(angle) * sR),
        toWY(h),
        toWZ(sCz + Math.sin(angle) * sR)
      ));
    }
    // Sweeping elevated chrome wireform habitrail down right side to right inlane
    pts.push(new THREE.Vector3(toWX(476), toWY(36), toWZ(310)));
    pts.push(new THREE.Vector3(toWX(476), toWY(28), toWZ(470)));
    pts.push(new THREE.Vector3(toWX(462), toWY(18), toWZ(545)));
    pts.push(new THREE.Vector3(toWX(444), toWY(10), toWZ(585)));
    return new THREE.CatmullRomCurve3(pts);
  }
  const rightSpiralCurve = buildRightSpiralCurve();

  // Flippers (2 Main Lower Flippers + 1 Upper-Right 3rd Mini-Flipper for cross-table shots!)
  const flippers = [
    {
      side: "left",
      x: 156, y: 746, len: 84, radius: 9.5,
      restAngle: 0.45, activeAngle: -0.58,
      angle: 0.45, prevAngle: 0.45, angVel: 0,
    },
    {
      side: "right",
      x: 352, y: 746, len: 84, radius: 9.5,
      restAngle: Math.PI - 0.45, activeAngle: Math.PI + 0.58,
      angle: Math.PI - 0.45, prevAngle: Math.PI - 0.45, angVel: 0,
    },
    {
      side: "right",
      upper: true,
      x: 444, y: 520, len: 46, radius: 7.5,
      restAngle: Math.PI - 0.5, activeAngle: Math.PI + 0.5,
      angle: Math.PI - 0.5, prevAngle: Math.PI - 0.5, angVel: 0,
    },
  ];

  // =========================================================================
  // THREE.JS MODERN 3D WEBGL SCENE, PBR MATERIALS, ENVIRONMENT & LIGHTING
  // =========================================================================
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  const isPhoneViewport = () => Math.min(window.innerWidth, window.innerHeight) < 600;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isPhoneViewport() ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.8;
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x21160e);

  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.5, 220);

  const photoSources = {
    grizzly: "grizzly.jpg",
    elk: "elk.jpg",
    whitetail: "whitetail.jpg",
    moose: "moose.jpg",
    cutthroat: "cutthroat.jpg",
    river: "river.jpg",
    pike: "pike.jpg",
    stmary: "stmary.jpg",
  };
  const photos = {};
  const photosReady = Promise.all(Object.entries(photoSources).map(([key, filename]) => new Promise((resolve) => {
    const image = new Image();
    photos[key] = image;
    image.onload = resolve;
    image.onerror = resolve;
    image.src = `assets/${filename}`;
  })));

  const textureLoader = new THREE.TextureLoader();
  const loadTiledTexture = (filename, repeatX, repeatY, colorMap = false) => {
    const texture = textureLoader.load(`assets/${filename}`);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (colorMap) texture.encoding = THREE.sRGBEncoding;
    return texture;
  };

  textureLoader.load("assets/env_bar.jpg", (texture) => {
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.encoding = THREE.sRGBEncoding;
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    scene.environment = pmrem.fromEquirectangular(texture).texture;
    texture.dispose();
    pmrem.dispose();
  });
  textureLoader.load("assets/env_bar_bg.jpg", (texture) => {
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.encoding = THREE.sRGBEncoding;
    scene.background = texture;
  });

  // Lighting Rig (Warm Bar Pools + Dynamic Action Lights)
  const ambientLight = new THREE.HemisphereLight(0xffe4c1, 0x24150c, 0.42);
  scene.add(ambientLight);

  const mainSpot = new THREE.SpotLight(0xffe7c7, 1.45, 100, Math.PI / 4.6, 0.68, 1.5);
  mainSpot.position.set(-3, 30, 20);
  mainSpot.target.position.set(0, 0, -3);
  mainSpot.castShadow = true;
  mainSpot.shadow.mapSize.width = isPhoneViewport() ? 1024 : 2048;
  mainSpot.shadow.mapSize.height = isPhoneViewport() ? 1024 : 2048;
  mainSpot.shadow.camera.near = 10;
  mainSpot.shadow.camera.far = 100;
  mainSpot.shadow.bias = -0.0005;
  scene.add(mainSpot, mainSpot.target);

  const rimLight = new THREE.DirectionalLight(0xd9a66d, 0.25);
  rimLight.position.set(-18, 22, -16);
  scene.add(rimLight);

  // Dynamic action point lights (flash bright on bumper/boss/spiral/multiball hits!)
  const bossLight = new THREE.PointLight(0xff6b2b, 1.6, 14);
  bossLight.position.set(toWX(grizzlyBoss.x), 3.4, toWZ(grizzlyBoss.y));
  scene.add(bossLight);

  const spiralLight = new THREE.PointLight(0xffae2b, 1.4, 14);
  spiralLight.position.set(toWX(446), 4.2, toWZ(198));
  scene.add(spiralLight);

  const loopLight = new THREE.PointLight(0x2ae8ff, 1.4, 14);
  loopLight.position.set(toWX(96), 4.4, toWZ(185));
  scene.add(loopLight);

  const actionFlashLight = new THREE.PointLight(0xffffff, 0, 16);
  actionFlashLight.position.set(0, 4, 0);
  scene.add(actionFlashLight);

  // Reusable PBR Materials
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xeaf2fa,
    metalness: 0.96,
    roughness: 0.1,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a853,
    metalness: 0.88,
    roughness: 0.24,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1b232e,
    metalness: 0.82,
    roughness: 0.32,
  });
  const walnutMat = new THREE.MeshPhysicalMaterial({
    map: loadTiledTexture("walnut_diff.jpg", 2, 8, true),
    normalMap: loadTiledTexture("walnut_nor.jpg", 2, 8),
    roughnessMap: loadTiledTexture("walnut_rough.jpg", 2, 8),
    color: 0xd7c3a1,
    roughness: 0.34,
    metalness: 0.08,
    clearcoat: 0.75,
    clearcoatRoughness: 0.18,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    map: loadTiledTexture("metal_diff.jpg", 2, 2, true),
    normalMap: loadTiledTexture("metal_nor.jpg", 2, 2),
    roughnessMap: loadTiledTexture("metal_rough.jpg", 2, 2),
    color: 0xf0e7d7,
    metalness: 0.96,
    roughness: 0.3,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0xd93025,
    roughness: 0.42,
    metalness: 0.1,
  });
  const whiteRubberMat = new THREE.MeshStandardMaterial({
    color: 0xe9e4d6,
    roughness: 0.68,
  });
  const whitePlasticMat = new THREE.MeshPhysicalMaterial({
    color: 0xf0ece1,
    roughness: 0.22,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
  });
  const ballMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 1.0,
    roughness: 0.04,
  });
  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = glowCanvas.height = 128;
  const glowContext = glowCanvas.getContext("2d");
  const glowGradient = glowContext.createRadialGradient(64, 64, 0, 64, 64, 64);
  glowGradient.addColorStop(0, "rgba(255,255,255,0.9)");
  glowGradient.addColorStop(0.25, "rgba(255,255,255,0.42)");
  glowGradient.addColorStop(1, "rgba(255,255,255,0)");
  glowContext.fillStyle = glowGradient;
  glowContext.fillRect(0, 0, 128, 128);
  const glowTexture = new THREE.CanvasTexture(glowCanvas);
  const makeGlowSprite = (color, size, opacity = 0.26) => {
    const material = new THREE.SpriteMaterial({
      map: glowTexture,
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(size, size, 1);
    return { sprite, material, baseOpacity: opacity };
  };

  function traceRoundedRect(context, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    context.beginPath();
    context.moveTo(x + r, y);
    context.lineTo(x + width - r, y);
    context.quadraticCurveTo(x + width, y, x + width, y + r);
    context.lineTo(x + width, y + height - r);
    context.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    context.lineTo(x + r, y + height);
    context.quadraticCurveTo(x, y + height, x, y + height - r);
    context.lineTo(x, y + r);
    context.quadraticCurveTo(x, y, x + r, y);
    context.closePath();
  }

  function drawCover(context, image, x, y, width, height) {
    if (!image || !image.complete || !image.naturalWidth) return;
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const sourceWidth = width / scale;
    const sourceHeight = height / scale;
    const sourceX = (image.naturalWidth - sourceWidth) / 2;
    const sourceY = (image.naturalHeight - sourceHeight) / 2;
    context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, x, y, width, height);
  }

  function drawPhotoInsert(context, image, x, y, width, height, label) {
    const labelHeight = 13;
    const frame = 3;
    const photoY = y - height / 2;
    const photoHeight = height - labelHeight;
    const glow = context.createRadialGradient(x, y, 1, x, y, width * 0.86);
    glow.addColorStop(0, "rgba(238, 199, 126, 0.19)");
    glow.addColorStop(1, "rgba(238, 199, 126, 0)");
    context.fillStyle = glow;
    context.fillRect(x - width, y - height, width * 2, height * 2);
    context.save();
    context.shadowColor = "rgba(236, 186, 103, 0.42)";
    context.shadowBlur = 10;
    traceRoundedRect(context, x - width / 2, photoY, width, height, 5);
    context.fillStyle = "#171a17";
    context.fill();
    context.restore();
    context.save();
    traceRoundedRect(context, x - width / 2 + frame, photoY + frame, width - frame * 2, photoHeight - frame, 3);
    context.clip();
    drawCover(context, image, x - width / 2 + frame, photoY + frame, width - frame * 2, photoHeight - frame);
    const shade = context.createLinearGradient(0, photoY + photoHeight * 0.4, 0, photoY + photoHeight);
    shade.addColorStop(0, "rgba(8, 11, 12, 0)");
    shade.addColorStop(1, "rgba(8, 11, 12, 0.34)");
    context.fillStyle = shade;
    context.fillRect(x - width / 2, photoY, width, photoHeight);
    context.restore();
    context.fillStyle = "#171a17";
    context.fillRect(x - width / 2 + 1, y - labelHeight, width - 2, labelHeight - 1);
    context.strokeStyle = "rgba(221, 184, 116, 0.95)";
    context.lineWidth = 1.35;
    traceRoundedRect(context, x - width / 2, photoY, width, height, 5);
    context.stroke();
    context.fillStyle = "#f5ead2";
    context.font = "700 7px Georgia, serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(label, x, y - labelHeight / 2);
    context.textBaseline = "alphabetic";
  }

  function createPlayfieldTexture() {
    const texCanvas = document.createElement("canvas");
    const textureHeight = isPhoneViewport() ? 1536 : 2048;
    const textureScale = textureHeight / H;
    texCanvas.width = Math.round(W * textureScale);
    texCanvas.height = textureHeight;
    const g = texCanvas.getContext("2d");
    g.scale(textureScale, textureScale);

    const draw = () => {
      g.fillStyle = "#121610";
      g.fillRect(0, 0, W, H);
      drawCover(g, photos.stmary, 0, 0, W, H * 0.57);

      const fade = g.createLinearGradient(0, H * 0.32, 0, H * 0.67);
      fade.addColorStop(0, "rgba(13, 19, 17, 0)");
      fade.addColorStop(0.55, "rgba(13, 19, 17, 0.5)");
      fade.addColorStop(1, "rgba(13, 19, 17, 0.72)");
      g.fillStyle = fade;
      g.fillRect(0, H * 0.32, W, H * 0.35);
      drawCover(g, photos.moose, 0, H * 0.67, W, H * 0.33);
      const lowerShade = g.createLinearGradient(0, H * 0.62, 0, H);
      lowerShade.addColorStop(0, "rgba(13, 19, 17, 0.72)");
      lowerShade.addColorStop(0.18, "rgba(13, 19, 17, 0.5)");
      lowerShade.addColorStop(1, "rgba(8, 10, 9, 0.62)");
      g.fillStyle = lowerShade;
      g.fillRect(0, H * 0.62, W, H * 0.38);

      const vignette = g.createRadialGradient(W * 0.5, H * 0.38, 90, W * 0.5, H * 0.48, 420);
      vignette.addColorStop(0, "rgba(10, 14, 12, 0)");
      vignette.addColorStop(1, "rgba(5, 8, 7, 0.42)");
      g.fillStyle = vignette;
      g.fillRect(0, 0, W, H);

      g.save();
      g.lineCap = "round";
      g.lineJoin = "round";
      g.beginPath();
      g.moveTo(254, 425);
      g.bezierCurveTo(180, 470, 340, 520, 254, 600);
      g.bezierCurveTo(195, 650, 280, 700, 254, 755);
      g.lineWidth = 48;
      g.strokeStyle = "rgba(3, 8, 9, 0.88)";
      g.stroke();
      g.lineWidth = 40;
      g.strokeStyle = photos.river && photos.river.complete && photos.river.naturalWidth
        ? g.createPattern(photos.river, "repeat")
        : "#235369";
      g.stroke();
      g.lineWidth = 40;
      g.strokeStyle = "rgba(18, 62, 74, 0.45)";
      g.stroke();
      g.lineWidth = 1.5;
      g.strokeStyle = "rgba(228, 232, 220, 0.22)";
      g.stroke();
      g.restore();

      g.save();
      g.shadowColor = "rgba(0, 0, 0, 0.62)";
      g.shadowBlur = 8;
      traceRoundedRect(g, 178, 500, 152, 68, 12);
      g.fillStyle = "rgba(21, 25, 21, 0.88)";
      g.fill();
      g.strokeStyle = "rgba(195, 164, 108, 0.9)";
      g.lineWidth = 2;
      g.stroke();
      g.restore();
      g.fillStyle = "#c5a876";
      g.font = "700 8px Georgia, serif";
      g.textAlign = "center";
      g.fillText("THE TREASURE STATE", 254, 520);
      g.fillStyle = "#f1e4c7";
      g.font = "700 20px Georgia, serif";
      g.fillText("MONTANA", 254, 545);
      g.fillStyle = "#d7c6a6";
      g.font = "600 8px Arial, sans-serif";
      g.fillText("BIG SKY HUNT  •  EST. 1978", 254, 559);

      const drawShotInsert = (x, y, angle, color, label) => {
        g.save();
        g.translate(x, y);
        g.rotate(angle);
        const arrow = g.createLinearGradient(-28, 0, 28, 0);
        arrow.addColorStop(0, `${color}00`);
        arrow.addColorStop(0.5, `${color}4d`);
        arrow.addColorStop(1, `${color}00`);
        g.shadowColor = color;
        g.shadowBlur = 12;
        g.fillStyle = arrow;
        g.beginPath();
        g.moveTo(-25, 4); g.lineTo(-7, -12); g.lineTo(-7, -4); g.lineTo(19, -4);
        g.lineTo(19, 4); g.lineTo(-7, 4); g.lineTo(-7, 12);
        g.closePath();
        g.fill();
        g.shadowBlur = 0;
        g.strokeStyle = color;
        g.lineWidth = 1.3;
        g.stroke();
        g.fillStyle = "#f1e8d6";
        g.font = "700 6px Arial, sans-serif";
        g.textAlign = "center";
        g.fillText(label, 0, 23);
        g.restore();
      };
      drawShotInsert(108, 350, -0.18, "#8fc5a3", "LEFT LOOP");
      drawShotInsert(404, 350, 0.18, "#d7b16d", "RIGHT SPIRAL");
      drawShotInsert(254, 438, Math.PI / 2, "#dcae68", "TROPHY CABIN");

      for (const rollover of rollovers) {
        g.save();
        g.shadowColor = "rgba(234, 197, 128, 0.72)";
        g.shadowBlur = rollover.lit ? 12 : 4;
        g.beginPath();
        g.arc(rollover.x, rollover.y, 15, 0, Math.PI * 2);
        g.fillStyle = rollover.lit ? "rgba(236, 193, 112, 0.9)" : "rgba(22, 27, 22, 0.88)";
        g.fill();
        g.strokeStyle = rollover.lit ? "#fff0c7" : "rgba(199, 166, 111, 0.9)";
        g.lineWidth = 1.4;
        g.stroke();
        g.fillStyle = rollover.lit ? "#292017" : "#efe2c5";
        g.font = "700 12px Georgia, serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(rollover.label, rollover.x, rollover.y + 0.5);
        g.restore();
      }

      drawPhotoInsert(g, photos.grizzly, grizzlyBoss.x, grizzlyBoss.y, 74, 52, "GRIZZLY");
      drawPhotoInsert(g, photos.moose, 254, 298, 68, 48, "MOOSE COUNTRY");
      drawPhotoInsert(g, photos.whitetail, 132, 468, 66, 46, "WHITETAIL");
      drawPhotoInsert(g, photos.elk, 378, 468, 66, 46, "BULL ELK");
      drawPhotoInsert(g, photos.pike, 202, 622, 60, 44, "NORTHERN PIKE");
      drawPhotoInsert(g, photos.cutthroat, 306, 622, 60, 44, "CUTTHROAT");

      const apron = g.createLinearGradient(0, 690, 0, H);
      apron.addColorStop(0, "rgba(41, 35, 24, 0.48)");
      apron.addColorStop(1, "rgba(9, 11, 9, 0.92)");
      g.fillStyle = apron;
      g.beginPath();
      g.moveTo(0, 680); g.lineTo(156, 796); g.lineTo(156, H); g.lineTo(0, H);
      g.moveTo(490, 680); g.lineTo(352, 796); g.lineTo(352, H); g.lineTo(490, H);
      g.closePath();
      g.fill();
      g.strokeStyle = "rgba(198, 168, 109, 0.7)";
      g.lineWidth = 1.4;
      g.stroke();
      g.fillStyle = "#e4d2aa";
      g.font = "700 10px Georgia, serif";
      g.textAlign = "left";
      g.fillText("BIG SKY HUNT", 14, 795);
      g.fillStyle = "#c3b493";
      g.font = "600 7px Arial, sans-serif";
      g.fillText("BOZEMAN, MONTANA", 14, 810);
      g.textAlign = "right";
      g.fillStyle = "#e4d2aa";
      g.font = "700 9px Georgia, serif";
      g.fillText("RIVER  •  RIDGE  •  WILD", 476, 795);

      const lane = g.createLinearGradient(490, 0, 524, 0);
      lane.addColorStop(0, "#111511");
      lane.addColorStop(0.45, "#393a30");
      lane.addColorStop(1, "#111511");
      g.fillStyle = lane;
      g.fillRect(490, 178, 34, 652);
      g.strokeStyle = "rgba(218, 207, 178, 0.35)";
      g.lineWidth = 1;
      for (let y = 225; y < 775; y += 30) {
        g.beginPath();
        g.moveTo(495, y);
        g.lineTo(519, y);
        g.stroke();
      }
      g.fillStyle = "rgba(224, 207, 169, 0.66)";
      g.font = "600 6px Arial, sans-serif";
      g.textAlign = "center";
      g.fillText("SHOOTER", 507, 196);
    };

    draw();
    const tex = new THREE.CanvasTexture(texCanvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    photosReady.then(() => {
      draw();
      tex.needsUpdate = true;
    });
    return tex;
  }

  // Helper to create crisp label textures for 3D bumper caps / inserts
  function makeCapTexture(text, bgHex, rimHex = "#ffe6a8") {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#171b18";
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "rgba(233, 220, 188, 0.45)";
    g.lineWidth = 4;
    g.beginPath(); g.arc(128, 128, 119, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = bgHex;
    g.lineWidth = 8;
    g.beginPath(); g.arc(128, 128, 104, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = rimHex;
    g.lineWidth = 2;
    g.beginPath(); g.arc(128, 128, 91, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "#eee4ce";
    g.font = "700 34px Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 128, 130);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return t;
  }

  // =========================================================================
  // BUILD 3D CABINET, BACKBOX, RAILS, SPIRAL RAMP, SPINNERS & TOYS
  // =========================================================================
  const tableGroup = new THREE.Group();
  scene.add(tableGroup);
  const actionGlow = makeGlowSprite(0xffd4a0, 4.5, 0);
  actionGlow.sprite.position.copy(actionFlashLight.position);
  tableGroup.add(actionGlow.sprite);

  // 1. Lacquered 3D Playfield Board
  const pfGeo = new THREE.BoxGeometry(W * SCALE, 0.5, H * SCALE);
  const pfMat = new THREE.MeshPhysicalMaterial({
    map: createPlayfieldTexture(),
    roughness: 0.55,
    metalness: 0.02,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  });
  const playfieldMesh = new THREE.Mesh(pfGeo, pfMat);
  playfieldMesh.position.set(0, -0.25, 0);
  playfieldMesh.receiveShadow = true;
  tableGroup.add(playfieldMesh);

  // 2. Collector Walnut & Brushed-Steel 3D Cabinet Sidewalls + Lockbar
  const wallH = 3.2;
  const sideWallGeo = new THREE.BoxGeometry(0.95, wallH, H * SCALE + 1.6);
  const leftCabWall = new THREE.Mesh(sideWallGeo, walnutMat);
  leftCabWall.position.set(-W * SCALE / 2 - 0.48, wallH / 2 - 0.8, 0);
  leftCabWall.castShadow = true;
  tableGroup.add(leftCabWall);

  const rightCabWall = new THREE.Mesh(sideWallGeo, walnutMat);
  rightCabWall.position.set(W * SCALE / 2 + 0.48, wallH / 2 - 0.8, 0);
  rightCabWall.castShadow = true;
  tableGroup.add(rightCabWall);

  // Chrome side armor trim strips on top of cabinet walls
  const trimGeo = new THREE.BoxGeometry(1.06, 0.22, H * SCALE + 1.6);
  const lTrim = new THREE.Mesh(trimGeo, metalMat);
  lTrim.position.set(-W * SCALE / 2 - 0.48, wallH - 0.72, 0);
  tableGroup.add(lTrim);
  const rTrim = new THREE.Mesh(trimGeo, metalMat);
  rTrim.position.set(W * SCALE / 2 + 0.48, wallH - 0.72, 0);
  tableGroup.add(rTrim);

  const frontApron = new THREE.Mesh(new THREE.BoxGeometry(W * SCALE + 1.1, 1.7, 0.72), walnutMat);
  frontApron.position.set(0, -1.05, H * SCALE / 2 + 0.72);
  frontApron.castShadow = true;
  tableGroup.add(frontApron);

  // Brushed lockdown bar and four adjustable cabinet legs
  const lockbar = new THREE.Mesh(new THREE.BoxGeometry(W * SCALE + 2.0, 1.55, 1.3), metalMat);
  lockbar.position.set(0, 0.15, H * SCALE / 2 + 0.65);
  tableGroup.add(lockbar);
  const lockbarLip = new THREE.Mesh(new THREE.BoxGeometry(W * SCALE + 1.7, 0.16, 0.12), chromeMat);
  lockbarLip.position.set(0, 0.94, H * SCALE / 2 + 1.28);
  tableGroup.add(lockbarLip);
  const legPositions = [
    [-W * SCALE / 2 - 0.55, -H * SCALE / 2 - 0.35],
    [W * SCALE / 2 + 0.55, -H * SCALE / 2 - 0.35],
    [-W * SCALE / 2 - 0.55, H * SCALE / 2 + 0.35],
    [W * SCALE / 2 + 0.55, H * SCALE / 2 + 0.35],
  ];
  for (const [x, z] of legPositions) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 4.6, 16), metalMat);
    leg.position.set(x, -3.25, z);
    leg.castShadow = true;
    tableGroup.add(leg);
    const leveler = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.42, 0.32, 16), darkSteelMat);
    leveler.position.set(x, -5.68, z);
    tableGroup.add(leveler);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.24, 16), chromeMat);
    foot.position.set(x, -5.95, z);
    tableGroup.add(foot);
  }

  // 3. Walnut backbox and photo-backed translite
  function createBackglassTexture() {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 420;
    const g = c.getContext("2d");
    const drawFramedPhoto = (image, x, y, width, height) => {
      g.save();
      traceRoundedRect(g, x - 5, y - 5, width + 10, height + 10, 12);
      g.fillStyle = "#1c1914";
      g.fill();
      g.strokeStyle = "#d8bd83";
      g.lineWidth = 3;
      g.stroke();
      g.save();
      traceRoundedRect(g, x, y, width, height, 8);
      g.clip();
      drawCover(g, image, x, y, width, height);
      g.fillStyle = "rgba(8, 10, 9, 0.12)";
      g.fillRect(x, y, width, height);
      g.restore();
      g.restore();
    };
    const draw = () => {
      drawCover(g, photos.stmary, 0, 0, c.width, c.height);
      const shade = g.createLinearGradient(0, 0, 0, c.height);
      shade.addColorStop(0, "rgba(12, 15, 16, 0.28)");
      shade.addColorStop(0.48, "rgba(12, 15, 16, 0.54)");
      shade.addColorStop(1, "rgba(10, 12, 10, 0.82)");
      g.fillStyle = shade;
      g.fillRect(0, 0, c.width, c.height);
      g.strokeStyle = "rgba(221, 187, 123, 0.95)";
      g.lineWidth = 5;
      g.strokeRect(12, 12, c.width - 24, c.height - 24);
      drawFramedPhoto(photos.elk, 58, 220, 186, 142);
      drawFramedPhoto(photos.grizzly, 780, 220, 186, 142);
      g.save();
      g.textAlign = "center";
      g.shadowColor = "rgba(0, 0, 0, 0.9)";
      g.shadowBlur = 12;
      g.shadowOffsetY = 5;
      const title = g.createLinearGradient(0, 78, 0, 183);
      title.addColorStop(0, "#fff0c6");
      title.addColorStop(0.52, "#dfbd79");
      title.addColorStop(1, "#9c7540");
      g.fillStyle = title;
      g.strokeStyle = "#24190f";
      g.lineWidth = 4;
      g.font = "700 79px Georgia, serif";
      g.strokeText("BIG SKY HUNT", 512, 164);
      g.fillText("BIG SKY HUNT", 512, 164);
      g.shadowBlur = 4;
      g.shadowOffsetY = 2;
      g.fillStyle = "#fff0d1";
      g.font = "700 26px Georgia, serif";
      g.fillText("MONTANA", 512, 205);
      g.restore();
    };
    draw();
    const texture = new THREE.CanvasTexture(c);
    texture.encoding = THREE.sRGBEncoding;
    photosReady.then(() => {
      draw();
      texture.needsUpdate = true;
    });
    return texture;
  }
  const backboxBody = new THREE.Mesh(new THREE.BoxGeometry(W * SCALE + 2.0, 11.2, 2.6), walnutMat);
  backboxBody.position.set(0, 5.2, -H * SCALE / 2 - 1.3);
  tableGroup.add(backboxBody);
  const backglassMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(W * SCALE + 0.6, 9.4),
    new THREE.MeshBasicMaterial({ map: createBackglassTexture() })
  );
  backglassMesh.position.set(0, 5.4, -H * SCALE / 2 + 0.04);
  tableGroup.add(backglassMesh);
  const backboxTrim = new THREE.Mesh(new THREE.BoxGeometry(W * SCALE + 1.65, 0.2, 0.2), metalMat);
  backboxTrim.position.set(0, 10.72, -H * SCALE / 2 - 0.05);
  tableGroup.add(backboxTrim);

  // 4. Extruded 3D Chrome Playfield Walls & Guides
  function add3DWallSegment(x1, y1, x2, y2, height = 1.05, mat = chromeMat, thick = 0.22) {
    const dx = toWX(x2) - toWX(x1);
    const dz = toWZ(y2) - toWZ(y1);
    const len = Math.hypot(dx, dz);
    if (len < 0.01) return;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(len + thick * 0.5, height, thick), mat);
    mesh.position.set((toWX(x1) + toWX(x2)) / 2, height / 2, (toWZ(y1) + toWZ(y2)) / 2);
    mesh.rotation.y = -Math.atan2(dz, dx);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    tableGroup.add(mesh);
  }
  const guideMat = new THREE.MeshStandardMaterial({
    color: 0x1b1d21,
    metalness: 0.7,
    roughness: 0.38,
    envMapIntensity: 0.55,
  });
  for (const w of walls) {
    add3DWallSegment(w.x1, w.y1, w.x2, w.y2, 1.05, guideMat, 0.24);
  }

  // 5. 3D Slingshot Triangular Assemblies (with glowing rubber bumpers!)
  const slingMeshes = [];
  const slingTris = [
    [[98, 564], [98, 646], [162, 662]],
    [[410, 564], [410, 646], [346, 662]],
  ];
  slingTris.forEach((tri, idx) => {
    const shape = new THREE.Shape();
    shape.moveTo(toWX(tri[0][0]), -toWZ(tri[0][1]));
    shape.lineTo(toWX(tri[1][0]), -toWZ(tri[1][1]));
    shape.lineTo(toWX(tri[2][0]), -toWZ(tri[2][1]));
    shape.closePath();
    const geom = new THREE.ExtrudeGeometry(shape, { depth: 1.05, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 2 });
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0x9b1420,
      emissive: 0x270509,
      emissiveIntensity: 0.28,
      transparent: true,
      opacity: 0.8,
      roughness: 0.18,
      metalness: 0.08,
      clearcoat: 1,
    });
    const m = new THREE.Mesh(geom, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.05;
    m.castShadow = true;
    tableGroup.add(m);
    const slingGlow = makeGlowSprite(idx === 0 ? 0xe24d3a : 0xe2a44d, 3.6, 0.08);
    slingGlow.sprite.position.set(toWX((tri[0][0] + tri[2][0]) / 2), 1.2, toWZ((tri[0][1] + tri[2][1]) / 2));
    tableGroup.add(slingGlow.sprite);
    slingMeshes.push({ mesh: m, glow: slingGlow });

    // Chrome corner posts
    for (const p of tri) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.3, 14), chromeMat);
      post.position.set(toWX(p[0]), 0.65, toWZ(p[1]));
      tableGroup.add(post);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.07, 8, 20), whiteRubberMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(toWX(p[0]), 0.2, toWZ(p[1]));
      tableGroup.add(ring);
    }
    // Rubber face bar
    const s = slingshots[idx];
    add3DWallSegment(s.x1, s.y1, s.x2, s.y2, 0.72, whiteRubberMat, 0.26);
  });

  // 6. Elevated 3D Chrome Twin-Rail Wireform Ramps (Vertical 360° Loop + Spinning Corkscrew Spiral!)
  function addTwinWireform(curve, railMat, ledColor, segments = 96) {
    // Twin parallel chrome rails + cross-ties + glowing underside LED ribbon
    const pts = curve.getPoints(segments);
    const leftPts = [], rightPts = [];
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < pts.length; i++) {
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      const tan = new THREE.Vector3().subVectors(next, prev).normalize();
      let side = new THREE.Vector3().crossVectors(tan, up);
      if (side.lengthSq() < 0.01) side.set(1, 0, 0);
      side.normalize().multiplyScalar(0.38);
      leftPts.push(pts[i].clone().add(side).add(new THREE.Vector3(0, -0.15, 0)));
      rightPts.push(pts[i].clone().sub(side).add(new THREE.Vector3(0, -0.15, 0)));
    }
    const lTube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(leftPts), segments, 0.095, 8, false), railMat);
    const rTube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rightPts), segments, 0.095, 8, false), railMat);
    lTube.castShadow = true;
    rTube.castShadow = true;
    tableGroup.add(lTube, rTube);

    // Glowing neon guide rail underneath
    const ledMat = new THREE.MeshStandardMaterial({
      color: ledColor,
      emissive: ledColor,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    const ledTube = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, 0.055, 6, false), ledMat);
    ledTube.position.y = -0.34;
    tableGroup.add(ledTube);

    // Vertical support pillars along ramp
    for (let i = 6; i < pts.length - 4; i += 14) {
      const p = pts[i];
      if (p.y > 0.7) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, p.y, 8), darkSteelMat);
        pillar.position.set(p.x, p.y / 2, p.z);
        tableGroup.add(pillar);
      }
    }
    return ledMat;
  }

  const leftLoopLedMat = addTwinWireform(leftLoopCurve, chromeMat, 0x2ae8ff, 96);
  const rightSpiralLedMat = addTwinWireform(rightSpiralCurve, brassMat, 0xffaa2b, 120);

  // Rotating 3D Spiral Tower Core inside the Right Corkscrew Ramp ("cool ramps that spin around"!)
  const spiralTowerGroup = new THREE.Group();
  spiralTowerGroup.position.set(toWX(446), 2.1, toWZ(198));
  const spiralCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.75, 4.4, 16),
    new THREE.MeshStandardMaterial({ color: 0x232d3b, metalness: 0.85, roughness: 0.25 })
  );
  spiralTowerGroup.add(spiralCore);
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.82, 0.09, 10, 24),
      new THREE.MeshStandardMaterial({ color: 0xffb338, emissive: 0xff7b1a, emissiveIntensity: 1.2, metalness: 0.7, roughness: 0.2 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -1.4 + i * 0.95;
    spiralTowerGroup.add(ring);
  }
  // Spinning vane blades on top of the spiral tower!
  const spiralTopVane = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 0.35), brassMat);
  spiralTopVane.position.y = 2.3;
  spiralTowerGroup.add(spiralTopVane);
  const spiralTopVane2 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.16, 2.2), chromeMat);
  spiralTopVane2.position.y = 2.3;
  spiralTowerGroup.add(spiralTopVane2);
  tableGroup.add(spiralTowerGroup);

  // 7. 2 Physical 3D Mechanical Spinning Flappers (Spinners!)
  const spinnerMeshes = [];
  for (const sp of spinners) {
    const group = new THREE.Group();
    group.position.set(toWX(sp.x), 0, toWZ(sp.y));
    const halfW = (sp.w * SCALE) / 2;
    // Left & right chrome support posts + top wire axle
    const postGeo = new THREE.CylinderGeometry(0.08, 0.1, 1.85, 10);
    const lp = new THREE.Mesh(postGeo, chromeMat); lp.position.set(-halfW, 0.92, 0);
    const rp = new THREE.Mesh(postGeo, chromeMat); rp.position.set(halfW, 0.92, 0);
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, halfW * 2 + 0.2, 10), chromeMat);
    axle.rotation.z = Math.PI / 2;
    axle.position.set(0, 1.65, 0);
    group.add(lp, rp, axle);

    // Hinged spinning metal flapper plate!
    const flapperPivot = new THREE.Group();
    flapperPivot.position.set(0, 1.65, 0);
    const plateMat = new THREE.MeshPhysicalMaterial({
      color: sp.color,
      emissive: sp.color,
      emissiveIntensity: 0.35,
      metalness: 0.85,
      roughness: 0.18,
      clearcoat: 0.9,
    });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(halfW * 1.75, 1.15, 0.12), plateMat);
    plate.position.set(0, -0.58, 0);
    plate.castShadow = true;
    flapperPivot.add(plate);
    group.add(flapperPivot);

    tableGroup.add(group);
    spinnerMeshes.push({ pivot: flapperPivot, mat: plateMat });
  }

  // 8. Dedicated Multiball Zone — 3D Montana "TROPHY CABIN BALL LOCK" Scoop!
  const cabinGroup = new THREE.Group();
  cabinGroup.position.set(toWX(cabinLock.x), 0, toWZ(cabinLock.y));
  // Recessed dark scoop pit
  const scoopRim = new THREE.Mesh(
    new THREE.TorusGeometry(cabinLock.r * SCALE, 0.14, 12, 28),
    new THREE.MeshStandardMaterial({ color: 0xffc857, emissive: 0xd97a16, emissiveIntensity: 0.9, metalness: 0.8, roughness: 0.2 })
  );
  scoopRim.rotation.x = Math.PI / 2;
  scoopRim.position.y = 0.08;
  cabinGroup.add(scoopRim);
  const scoopHole = new THREE.Mesh(
    new THREE.CircleGeometry(cabinLock.r * SCALE * 0.9, 24),
    new THREE.MeshBasicMaterial({ color: 0x05070c })
  );
  scoopHole.rotation.x = -Math.PI / 2;
  scoopHole.position.y = 0.03;
  cabinGroup.add(scoopHole);

  // Miniature 3D Timber Cabin Roof Arch over the Lock Scoop!
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x5c341a, roughness: 0.55, metalness: 0.15 });
  const roofL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 1.6), roofMat);
  roofL.position.set(-0.52, 1.55, -0.25); roofL.rotation.z = 0.55;
  const roofR = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 1.6), roofMat);
  roofR.position.set(0.52, 1.55, -0.25); roofR.rotation.z = -0.55;
  const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.35, 10), roofMat);
  pL.position.set(-0.98, 0.68, -0.25);
  const pR = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.35, 10), roofMat);
  pR.position.set(0.98, 0.68, -0.25);
  cabinGroup.add(roofL, roofR, pL, pR);

  // 3 Glowing LOCK LED Beacons on front of the Cabin
  const lockLedMeshes = [];
  for (let i = 0; i < 3; i++) {
    const ledMat = new THREE.MeshStandardMaterial({
      color: 0x332211,
      emissive: 0xffae2b,
      emissiveIntensity: 0.15,
    });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), ledMat);
    led.position.set(-0.52 + i * 0.52, 1.95, 0.45);
    cabinGroup.add(led);
    lockLedMeshes.push(ledMat);
  }
  tableGroup.add(cabinGroup);

  // 9. 7 Detailed 3D Illuminated Pop Bumpers (PIKE, BASS, BUCK, ELK, CAMP, MOOSE, TROUT)
  const bumperMeshes = [];
  for (const b of bumpers) {
    const g = new THREE.Group();
    g.position.set(toWX(b.x), 0, toWZ(b.y));
    const r = b.r * SCALE;

    // White skirt, chrome ring, and translucent labeled cap
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 1.06, 0.25, 24), whitePlasticMat);
    skirt.position.y = 0.125;
    g.add(skirt);

    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: 0xf0ece1,
      emissive: b.color,
      emissiveIntensity: 0.1,
      roughness: 0.25,
      clearcoat: 0.95,
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.88, r * 0.94, 0.52, 24), bodyMat);
    body.position.y = 0.55;
    body.castShadow = true;
    g.add(body);

    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xd8d4cb,
      emissive: b.rim,
      emissiveIntensity: 0.18,
      metalness: 0.96,
      roughness: 0.14,
    });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.9, 0.08, 10, 28), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.86;
    g.add(rim);

    // Crisp labeled top cap (oriented right-side-up toward the player!)
    const capMat = new THREE.MeshPhysicalMaterial({
      map: makeCapTexture(b.label, b.hex),
      color: b.color,
      emissive: b.color,
      emissiveIntensity: 0.18,
      transparent: true,
      opacity: 0.78,
      roughness: 0.16,
      clearcoat: 1,
    });
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r * 0.92, 0.12, 24), capMat);
    cap.position.y = 0.94;
    cap.rotation.y = Math.PI / 2;
    g.add(cap);
    const glow = makeGlowSprite(b.color, r * 4.8, 0.18);
    glow.sprite.position.set(0, 1.02, 0.12);
    g.add(glow.sprite);

    tableGroup.add(g);
    bumperMeshes.push({ group: g, bodyMat, rimMat, capMat, glow });
  }

  // 10. Backlit grizzly photo standee and illuminated hit ring
  const grizzlyGroup = new THREE.Group();
  grizzlyGroup.position.set(toWX(grizzlyBoss.x), 0, toWZ(grizzlyBoss.y));
  const gR = grizzlyBoss.r * SCALE;
  const bossBase = new THREE.Mesh(new THREE.CylinderGeometry(gR, gR * 1.06, 0.45, 32), darkSteelMat);
  bossBase.position.y = 0.22;
  bossBase.castShadow = true;
  grizzlyGroup.add(bossBase);
  const bossPlate = new THREE.Mesh(new THREE.BoxGeometry(3.58, 2.62, 0.18), metalMat);
  bossPlate.position.set(0, 1.68, 0.08);
  grizzlyGroup.add(bossPlate);
  const bossPhotoCanvas = document.createElement("canvas");
  bossPhotoCanvas.width = 768;
  bossPhotoCanvas.height = 512;
  const bossPhotoContext = bossPhotoCanvas.getContext("2d");
  const drawBossPhoto = () => {
    bossPhotoContext.fillStyle = "#171a16";
    bossPhotoContext.fillRect(0, 0, bossPhotoCanvas.width, bossPhotoCanvas.height);
    bossPhotoContext.save();
    traceRoundedRect(bossPhotoContext, 8, 8, 752, 496, 22);
    bossPhotoContext.clip();
    drawCover(bossPhotoContext, photos.grizzly, 8, 8, 752, 496);
    const shade = bossPhotoContext.createLinearGradient(0, 310, 0, 512);
    shade.addColorStop(0, "rgba(0, 0, 0, 0)");
    shade.addColorStop(1, "rgba(0, 0, 0, 0.24)");
    bossPhotoContext.fillStyle = shade;
    bossPhotoContext.fillRect(0, 0, 768, 512);
    bossPhotoContext.restore();
  };
  drawBossPhoto();
  const bossPhotoTexture = new THREE.CanvasTexture(bossPhotoCanvas);
  bossPhotoTexture.encoding = THREE.sRGBEncoding;
  photosReady.then(() => {
    drawBossPhoto();
    bossPhotoTexture.needsUpdate = true;
  });
  const bossPhoto = new THREE.Mesh(
    new THREE.PlaneGeometry(3.34, 2.38),
    new THREE.MeshBasicMaterial({ map: bossPhotoTexture })
  );
  bossPhoto.position.set(0, 1.68, 0.19);
  grizzlyGroup.add(bossPhoto);

  // 5-segment glowing LED boss health ring around base
  const bossSegMats = [];
  for (let i = 0; i < 5; i++) {
    const segMat = new THREE.MeshStandardMaterial({ color: 0x33221a, emissive: 0xff3b30, emissiveIntensity: 0.1 });
    const a = -Math.PI * 0.35 + (i / 4) * Math.PI * 0.7;
    const seg = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), segMat);
    seg.position.set(Math.sin(a) * (gR + 0.24), 0.34, Math.cos(a) * (gR + 0.24));
    grizzlyGroup.add(seg);
    bossSegMats.push(segMat);
  }
  const bossRingMat = new THREE.MeshStandardMaterial({
    color: 0xd9b36f,
    emissive: 0xf1a84e,
    emissiveIntensity: 0.55,
    metalness: 0.9,
    roughness: 0.22,
  });
  const bossRing = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.075, 12, 48), bossRingMat);
  bossRing.scale.set(1.5, 1.08, 1);
  bossRing.position.set(0, 1.68, 0.28);
  grizzlyGroup.add(bossRing);
  tableGroup.add(grizzlyGroup);

  // 11. 3D Standup Targets (W-T-M & R-A-M) + M-O-N-T Rollover Inserts
  const targetMeshes = [];
  const makeTargetTexture = (label) => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 512;
    const g = c.getContext("2d");
    g.fillStyle = "#20221e";
    g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = "#c6a66a";
    g.lineWidth = 12;
    g.strokeRect(12, 12, c.width - 24, c.height - 24);
    g.fillStyle = "#efe5cc";
    g.font = "700 190px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(label, 128, 252);
    const texture = new THREE.CanvasTexture(c);
    texture.encoding = THREE.sRGBEncoding;
    return texture;
  };
  const buildTargets = (arr, color) => {
    for (const t of arr) {
      const mat = new THREE.MeshPhysicalMaterial({
        color: 0xd8d0bd,
        emissive: color,
        emissiveIntensity: 0.08,
        metalness: 0.42,
        roughness: 0.28,
        clearcoat: 0.72,
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.95, 0.85), mat);
      mesh.position.set(toWX(t.x), 0.48, toWZ(t.y));
      mesh.castShadow = true;
      tableGroup.add(mesh);
      const decal = new THREE.Mesh(
        new THREE.PlaneGeometry(0.24, 0.67),
        new THREE.MeshBasicMaterial({ map: makeTargetTexture(t.label) })
      );
      decal.position.set(toWX(t.x), 0.48, toWZ(t.y) + 0.428);
      tableGroup.add(decal);
      targetMeshes.push({ target: t, mesh, mat, baseColor: color });
    }
  };
  buildTargets(deerTargets, 0xb18b56);
  buildTargets(rightTargets, 0x9d8356);

  const rolloverMeshes = [];
  for (const r of rollovers) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffd15c,
      emissive: 0xffa82b,
      emissiveIntensity: 0.25,
      roughness: 0.2,
    });
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r.r * SCALE, r.r * SCALE, 0.08, 20), mat);
    m.position.set(toWX(r.x), 0.04, toWZ(r.y));
    tableGroup.add(m);
    const glow = makeGlowSprite(0xffbe5e, 0.72, 0.08);
    glow.sprite.position.set(toWX(r.x), 0.18, toWZ(r.y));
    tableGroup.add(glow.sprite);
    rolloverMeshes.push({ r, mat, glow });
  }

  // 12. 3D Yellowstone River Fly-Fishing Hole (Bobbing Float + Leaping 3D Cutthroat Trout!)
  const fishGroup = new THREE.Group();
  fishGroup.position.set(toWX(fishingSpot.x), 0, toWZ(fishingSpot.y));
  const waterRingMat = new THREE.MeshBasicMaterial({ color: 0x6ce8ff, transparent: true, opacity: 0.45, side: THREE.DoubleSide });
  const waterRing = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.88, 28), waterRingMat);
  waterRing.rotation.x = -Math.PI / 2;
  waterRing.position.y = 0.05;
  fishGroup.add(waterRing);

  // 3D Weathered Cork & Crimson Float
  const bobberGroup = new THREE.Group();
  const bobTop = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb83024, roughness: 0.35 }));
  const bobBot = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd9c69e, roughness: 0.6 }));
  bobberGroup.add(bobTop, bobBot);
  bobberGroup.position.set(-0.48, 0.22, 0);
  fishGroup.add(bobberGroup);

  // 3D Cutthroat Trout Sculpture (leaps into the air when hooked/landed!)
  const troutGroup = new THREE.Group();
  const troutBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 16, 12),
    new THREE.MeshPhysicalMaterial({ color: 0x6c8754, metalness: 0.45, roughness: 0.22, clearcoat: 0.9 })
  );
  troutBody.scale.set(1.8, 0.62, 0.55);
  const troutTail = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.42, 4),
    new THREE.MeshStandardMaterial({ color: 0x455936, roughness: 0.4 })
  );
  troutTail.rotation.z = -Math.PI / 2;
  troutTail.position.x = -0.62;
  troutGroup.add(troutBody, troutTail);
  troutGroup.position.set(0.38, 0.24, 0);
  fishGroup.add(troutGroup);
  tableGroup.add(fishGroup);

  // 13. 3D Illuminated Flippers (2 Main + 1 Upper 3rd Flipper!)
  const flipperMeshes = [];
  for (const f of flippers) {
    const pivot = new THREE.Group();
    pivot.position.set(toWX(f.x), 0.42, toWZ(f.y));
    const lenW = f.len * SCALE;
    const radW = f.radius * SCALE;

    const batMat = new THREE.MeshPhysicalMaterial({
      color: 0xf0ece1,
      roughness: 0.22,
      metalness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    });
    const bat = new THREE.Mesh(new THREE.BoxGeometry(lenW, 0.62, radW * 1.65), batMat);
    bat.position.set(lenW / 2, 0, 0);
    bat.castShadow = true;
    pivot.add(bat);
    const batRubber = new THREE.Mesh(new THREE.BoxGeometry(lenW * 0.94, 0.16, radW * 1.72), rubberMat);
    batRubber.position.set(lenW / 2, 0.31, 0);
    pivot.add(batRubber);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radW * 1.05, radW * 1.05, 0.72, 16), chromeMat);
    pivot.add(hub);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(radW * 0.78, radW * 0.78, 0.65, 16), chromeMat);
    tip.position.set(lenW, 0, 0);
    pivot.add(tip);

    tableGroup.add(pivot);
    flipperMeshes.push(pivot);
  }

  // 14. 3D Steel Plunger Rod & Spring
  const plungerMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 2.2, 14), brassMat);
  plungerMesh.rotation.x = Math.PI / 2;
  plungerMesh.position.set(toWX(506), 0.42, toWZ(805));
  tableGroup.add(plungerMesh);

  // =========================================================================
  // DYNAMIC 3D PINBALLS & 3D SPARK PARTICLES
  // =========================================================================
  const balls = [];
  const ballGeo = new THREE.SphereGeometry(BALL_R * SCALE, 24, 24);
  const sparks = [];
  const sparkGeo = new THREE.SphereGeometry(0.11, 6, 6);

  function spawnBall(x = 506, y = 768, vx = 0, vy = 0, inShooter = true) {
    plungerCharging = false;
    plungerCharge = 0;
    const mesh = new THREE.Mesh(ballGeo, ballMat);
    mesh.castShadow = true;
    mesh.position.set(toWX(x), BALL_R * SCALE, toWZ(y));
    tableGroup.add(mesh);
    const b = {
      x, y, vx, vy, z: BALL_R,
      inShooter,
      leftLane: false,
      gateBounces: 0,
      rampMode: null, // "leftLoop" | "rightSpiral"
      rampT: 0,
      stallFrames: 0,
      mesh,
    };
    balls.push(b);
    return b;
  }

  function reseatShooterBall(ball) {
    if (cabinLock.holdBall === ball) {
      cabinLock.holdBall = null;
      cabinLock.holdTimer = 0;
    }
    ball.inShooter = true;
    ball.leftLane = false;
    ball.rampMode = null;
    ball.rampT = 0;
    ball.x = 506;
    ball.y = 768;
    ball.vx = 0;
    ball.vy = 0;
    ball.z = BALL_R;
    ball.stallFrames = 0;
    setCallout("RE-LAUNCH!");
  }

  function removeBallAt(idx) {
    const b = balls[idx];
    if (b && b.mesh) tableGroup.remove(b.mesh);
    balls.splice(idx, 1);
  }

  function spawnSparks(x, y, colorHex, count = 12, height = 14) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 0.08 + Math.random() * 0.22;
      const m = new THREE.Mesh(sparkGeo, mat);
      m.position.set(toWX(x), toWY(height), toWZ(y));
      tableGroup.add(m);
      sparks.push({
        mesh: m,
        vx: Math.cos(a) * spd,
        vy: 0.14 + Math.random() * 0.22,
        vz: Math.sin(a) * spd,
        life: 18 + Math.floor(Math.random() * 14),
      });
    }
    actionFlashLight.color.setHex(colorHex);
    actionFlashLight.position.set(toWX(x), 3.6, toWZ(y));
    actionFlashLight.intensity = 2.8;
  }

  // =========================================================================
  // SCORING, PUZZLES & MULTIBALL LOGIC
  // =========================================================================
  function setCallout(msg) {
    if (calloutEl) calloutEl.textContent = msg;
  }

  function showDrainBanner(message) {
    if (!drainBannerEl) return;
    window.clearTimeout(drainBannerTimeout);
    drainBannerEl.textContent = message;
    drainBannerEl.classList.remove("hidden");
    drainBannerEl.classList.add("visible");
    drainBannerTimeout = window.setTimeout(() => {
      drainBannerEl.classList.remove("visible");
      drainBannerEl.classList.add("hidden");
      drainBannerTimeout = 0;
    }, 2200);
  }

  function hideDrainBanner() {
    window.clearTimeout(drainBannerTimeout);
    drainBannerTimeout = 0;
    if (drainBannerEl) {
      drainBannerEl.classList.remove("visible");
      drainBannerEl.classList.add("hidden");
    }
  }

  function addScore(pts, msg = null) {
    const wizardMult = puzzles.grandActive ? 2 : 1;
    score += Math.round(pts * multiplier * wizardMult);
    if (score > highScore) {
      highScore = score;
      localStorage.setItem("bigsky_pinball_hi_v3", String(highScore));
    }
    if (msg) setCallout(msg);
    updateHUD();
  }

  function triggerMultiball(title) {
    strobeTimer = 180;
    shakeTimer = 18;
    sound.fanfare();
    setCallout(title);
    const toSpawn = Math.max(0, Math.min(2, 4 - balls.length));
    for (let i = 0; i < toSpawn; i++) {
      spawnBall(254 + (i === 0 ? -42 : 42), 145, (i === 0 ? -3.4 : 3.4), 2.5, false);
      spawnSparks(254, 145, 0xffd15c, 18, 22);
    }
    updateHUD();
  }

  function checkGrandSlam() {
    if (!puzzles.grandBeaten && puzzles.deerBeaten && puzzles.elkBeaten && puzzles.bearBeaten && puzzles.fishBeaten) {
      puzzles.grandBeaten = true;
      puzzles.grandActive = true;
      puzzles.grandTimer = 60 * 25;
      addScore(25000, "★ BIG SKY GRAND SLAM! 2X WIZARD MODE FRENZY! ★");
      triggerMultiball("★ GRAND SLAM 3D MULTIBALL! ★");
    }
    updateHUD();
  }

  function updateHUD() {
    if (scoreEl) scoreEl.textContent = String(score).padStart(6, "0");
    if (highScoreEl) highScoreEl.textContent = String(highScore).padStart(6, "0");
    if (ballEl) ballEl.textContent = `${Math.min(ballNum, TOTAL_BALLS)} / ${TOTAL_BALLS}`;
    if (multEl) multEl.textContent = `${multiplier * (puzzles.grandActive ? 2 : 1)}X`;
    if (lockEl) lockEl.textContent = `LOCK ${cabinLocks}/3`;

    // Puzzle Drawer bars
    if (pDeerItem) {
      pDeerItem.classList.toggle("beaten", puzzles.deerBeaten);
      sDeer.textContent = puzzles.deerBeaten ? "BEATEN ✓" : `${puzzles.deerStep}/3`;
      fDeer.style.width = `${(puzzles.deerStep / 3) * 100}%`;
    }
    if (pElkItem) {
      pElkItem.classList.toggle("beaten", puzzles.elkBeaten);
      sElk.textContent = puzzles.elkBeaten ? "BEATEN ✓" : (puzzles.elkComboTimer > 0 ? "HIT SPIRAL!" : "LOOP FIRST");
      fElk.style.width = puzzles.elkBeaten ? "100%" : (puzzles.elkComboTimer > 0 ? "50%" : "0%");
    }
    if (pBearItem) {
      pBearItem.classList.toggle("beaten", puzzles.bearBeaten);
      sBear.textContent = puzzles.bearBeaten ? "BEATEN ✓" : `${puzzles.bearHits}/5 HITS`;
      fBear.style.width = `${(puzzles.bearHits / 5) * 100}%`;
    }
    if (pFishItem) {
      pFishItem.classList.toggle("beaten", puzzles.fishBeaten);
      sFish.textContent = puzzles.fishBeaten ? `CAUGHT ${fishCaught}` : (puzzles.fishStep === 2 ? "FISH ON!" : `${puzzles.fishStep}/3`);
      fFish.style.width = puzzles.fishBeaten ? "100%" : `${(puzzles.fishStep / 3) * 100}%`;
    }
    if (pGrandItem) {
      pGrandItem.classList.toggle("beaten", puzzles.grandBeaten);
      const doneCount = [puzzles.deerBeaten, puzzles.elkBeaten, puzzles.bearBeaten, puzzles.fishBeaten].filter(Boolean).length;
      sGrand.textContent = puzzles.grandBeaten ? "WIZARD ✓" : `${doneCount}/4 READY`;
      fGrand.style.width = `${(doneCount / 4) * 100}%`;
    }
  }

  // =========================================================================
  // PHYSICS ENGINE (Sub-stepped 2D + 3D Elevated Ramps, Spinners & Lock Scoop)
  // =========================================================================
  function collideSegment(ball, x1, y1, x2, y2, restitution, extraBoost = 0) {
    const dx = x2 - x1, dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return false;
    let t = ((ball.x - x1) * dx + (ball.y - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const cx = x1 + t * dx, cy = y1 + t * dy;
    const distX = ball.x - cx, distY = ball.y - cy;
    const dist = Math.hypot(distX, distY);
    if (dist < BALL_R && dist > 0.0001) {
      const nx = distX / dist, ny = distY / dist;
      ball.x += nx * (BALL_R - dist + 0.05);
      ball.y += ny * (BALL_R - dist + 0.05);
      const vn = ball.vx * nx + ball.vy * ny;
      if (vn < 0) {
        ball.vx -= (1 + restitution) * vn * nx;
        ball.vy -= (1 + restitution) * vn * ny;
      }
      if (extraBoost > 0) {
        ball.vx += nx * extraBoost;
        ball.vy += ny * extraBoost;
      }
      // Prevent vertical rail-tip balancing
      if (Math.abs(nx) < 0.15 && Math.abs(ball.vx) < 0.8) {
        ball.vx += (ball.x < W / 2 ? 1.5 : -1.5);
      }
      return true;
    }
    return false;
  }

  function collideCircle(ball, cx, cy, cr, restitution, kick = 0) {
    const dx = ball.x - cx, dy = ball.y - cy;
    const dist = Math.hypot(dx, dy);
    const minDist = BALL_R + cr;
    if (dist < minDist && dist > 0.0001) {
      const nx = dx / dist, ny = dy / dist;
      ball.x = cx + nx * (minDist + 0.25);
      ball.y = cy + ny * (minDist + 0.25);
      const vn = ball.vx * nx + ball.vy * ny;
      if (vn < 0) {
        ball.vx -= (1 + restitution) * vn * nx;
        ball.vy -= (1 + restitution) * vn * ny;
      }
      if (kick > 0) {
        const curOut = ball.vx * nx + ball.vy * ny;
        if (curOut < kick) {
          ball.vx += nx * (kick - curOut);
          ball.vy += ny * (kick - curOut);
        }
      }
      return true;
    }
    return false;
  }

  function collideFlipper(ball, f) {
    const ex = f.x + Math.cos(f.angle) * f.len;
    const ey = f.y + Math.sin(f.angle) * f.len;
    const dx = ex - f.x, dy = ey - f.y;
    const lenSq = dx * dx + dy * dy;
    let t = ((ball.x - f.x) * dx + (ball.y - f.y) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const cx = f.x + t * dx, cy = f.y + t * dy;
    const distX = ball.x - cx, distY = ball.y - cy;
    const dist = Math.hypot(distX, distY);
    const minDist = BALL_R + f.radius;
    if (dist < minDist && dist > 0.0001) {
      const nx = distX / dist, ny = distY / dist;
      ball.x = cx + nx * (minDist + 0.2);
      ball.y = cy + ny * (minDist + 0.2);
      // Surface velocity of rotating flipper at contact point
      const rDist = t * f.len;
      const surfVx = -Math.sin(f.angle) * f.angVel * rDist;
      const surfVy = Math.cos(f.angle) * f.angVel * rDist;
      const relVx = ball.vx - surfVx;
      const relVy = ball.vy - surfVy;
      const vn = relVx * nx + relVy * ny;
      if (vn < 0) {
        const rest = Math.abs(f.angVel) > 0.04 ? 0.65 : 0.42;
        ball.vx -= (1 + rest) * vn * nx;
        ball.vy -= (1 + rest) * vn * ny;
        if (Math.abs(f.angVel) > 0.05) {
          const boost = f.upper ? 1.15 : 1.38;
          ball.vx += surfVx * boost * 0.42;
          ball.vy += surfVy * boost * 0.42;
        }
      }
      return true;
    }
    return false;
  }

  function stepPhysics() {
    if (gameOver) return;

    // Timers
    if (ballSaveTimer > 0) ballSaveTimer--;
    if (autoLaunchTimer > 0) {
      autoLaunchTimer--;
      if (autoLaunchTimer === 0 && balls.some((ball) => ball.inShooter)) {
        plungerCharge = 0.6;
        releasePlunger();
      }
    }
    if (strobeTimer > 0) strobeTimer--;
    if (shakeTimer > 0) shakeTimer--;
    if (puzzles.elkComboTimer > 0) puzzles.elkComboTimer--;
    if (puzzles.grandActive && puzzles.grandTimer > 0) {
      puzzles.grandTimer--;
      if (puzzles.grandTimer === 0) {
        puzzles.grandActive = false;
        setCallout("WIZARD MODE COMPLETE!");
        updateHUD();
      }
    }
    if (tiltDecayTimer > 0) {
      tiltDecayTimer--;
      if (tiltDecayTimer === 0 && tiltWarnings > 0) tiltWarnings--;
    }

    // Update Flippers
    for (const f of flippers) {
      f.prevAngle = f.angle;
      const pressed = !tilted && (f.side === "left" ? keys.left : keys.right);
      const target = pressed ? f.activeAngle : f.restAngle;
      const speed = pressed ? 0.25 : 0.16;
      const diff = target - f.angle;
      if (Math.abs(diff) <= speed) f.angle = target;
      else f.angle += Math.sign(diff) * speed;
      f.angVel = f.angle - f.prevAngle;
    }

    // Plunger charging
    const shooterBall = balls.find((b) => b.inShooter);
    if (plungerCharging && shooterBall) {
      plungerCharge = Math.min(1, plungerCharge + 0.028);
    }

    // Update Spinners (mechanical spinning flappers!)
    for (const sp of spinners) {
      if (sp.cooldown > 0) sp.cooldown--;
      if (Math.abs(sp.angVel) > 0.01) {
        sp.angle += sp.angVel;
        sp.spinAccum += Math.abs(sp.angVel);
        sp.angVel *= 0.972;
        if (sp.spinAccum >= Math.PI) {
          sp.spinAccum -= Math.PI;
          sound.spinnerClick();
          addScore(150);
        }
      } else {
        sp.angVel = 0;
        // Gently settle back to hanging vertical
        sp.angle += (0 - Math.sin(sp.angle)) * 0.08;
      }
    }

    // Trophy Cabin Lock Scoop Hold & Kickout
    if (cabinLock.cooldown > 0) cabinLock.cooldown--;
    if (cabinLock.flash > 0) cabinLock.flash--;
    if (cabinLock.holdBall) {
      cabinLock.holdTimer--;
      cabinLock.holdBall.x = cabinLock.x;
      cabinLock.holdBall.y = cabinLock.y;
      cabinLock.holdBall.vx = 0;
      cabinLock.holdBall.vy = 0;
      if (cabinLock.holdTimer <= 0) {
        const hb = cabinLock.holdBall;
        cabinLock.holdBall = null;
        cabinLock.cooldown = 55;
        hb.vx = -6.2 - Math.random() * 2.0;
        hb.vy = 5.4 + Math.random() * 1.5;
        sound.kickout();
        spawnSparks(cabinLock.x, cabinLock.y, 0xffd15c, 16, 16);
        if (cabinLocks >= 3) {
          cabinLocks = 0;
          triggerMultiball("★ TROPHY CABIN 3-BALL STAMPEDE MULTIBALL! ★");
        }
      }
    }

    // Fishing timers
    if (fishingSpot.cooldown > 0) fishingSpot.cooldown--;
    if (fishingSpot.splashTimer > 0) fishingSpot.splashTimer--;
    if (fishingSpot.jumpTimer > 0) fishingSpot.jumpTimer--;

    // Flash decay
    if (grizzlyBoss.flash > 0) grizzlyBoss.flash--;
    if (grizzlyBoss.shake > 0) grizzlyBoss.shake--;
    for (const b of bumpers) if (b.flash > 0) b.flash--;
    for (const s of slingshots) if (s.flash > 0) s.flash--;
    for (const t of deerTargets) if (t.flash > 0) t.flash--;
    for (const t of rightTargets) if (t.flash > 0) t.flash--;
    for (const r of rollovers) if (r.cooldown > 0) r.cooldown--;
    if (leftLoopGate.flash > 0) leftLoopGate.flash--;
    if (rightRampGate.flash > 0) rightRampGate.flash--;

    // Step each ball
    for (let bi = balls.length - 1; bi >= 0; bi--) {
      const ball = balls[bi];
      if (
        !Number.isFinite(ball.x) || !Number.isFinite(ball.y) ||
        !Number.isFinite(ball.vx) || !Number.isFinite(ball.vy) ||
        ball.x < -30 || ball.x > W + 30 || ball.y < -60
      ) {
        reseatShooterBall(ball);
      }
      if (ball === cabinLock.holdBall) continue;

      // 3D Elevated Ramp Riding (Vertical 360° Loop OR Spinning Corkscrew Spiral!)
      if (ball.rampMode) {
        const speed = ball.rampMode === "leftLoop" ? 0.0155 : 0.0135;
        ball.rampT += speed;
        const curve = ball.rampMode === "leftLoop" ? leftLoopCurve : rightSpiralCurve;
        if (ball.rampT >= 1) {
          const wasLeft = ball.rampMode === "leftLoop";
          ball.rampMode = null;
          ball.rampT = 0;
          ball.z = BALL_R;
          if (wasLeft) {
            ball.x = 64; ball.y = 588; ball.vx = 0.8; ball.vy = 5.4;
          } else {
            ball.x = 444; ball.y = 588; ball.vx = -0.8; ball.vy = 5.4;
          }
          spawnSparks(ball.x, ball.y, wasLeft ? 0x2ae8ff : 0xffae2b, 12, 14);
        } else {
          const p = curve.getPointAt(ball.rampT);
          ball.mesh.position.copy(p);
          ball.x = p.x / SCALE + W / 2;
          ball.y = p.z / SCALE + H / 2;
          ball.z = p.y / SCALE;
        }
        continue;
      }

      // Shooter lane resting
      if (ball.inShooter) {
        const restY = 768 + plungerCharge * 26;
        ball.x = 506;
        ball.y = restY;
        ball.vx = 0;
        ball.vy = 0;
        ball.z = BALL_R;
        continue;
      }

      if (Math.hypot(ball.vx, ball.vy) < 1 && ball.x > 490 && ball.y > 700) {
        reseatShooterBall(ball);
        continue;
      }

      // Sub-stepped regular playfield physics
      const dt = 1 / SUBSTEPS;
      for (let s = 0; s < SUBSTEPS; s++) {
        ball.vy += GRAVITY * dt;
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;

        // Walls
        for (const w of walls) {
          collideSegment(ball, w.x1, w.y1, w.x2, w.y2, w.restitution);
        }

        // Slingshots
        for (const sl of slingshots) {
          if (collideSegment(ball, sl.x1, sl.y1, sl.x2, sl.y2, 0.9, 6.2)) {
            if (sl.flash === 0) {
              sl.flash = 14;
              sound.slingshot();
              addScore(150);
              spawnSparks((sl.x1 + sl.x2) / 2, (sl.y1 + sl.y2) / 2, 0xff5a36, 8);
            }
          }
        }

        // Flippers (2 main + upper 3rd mini-flipper)
        for (const f of flippers) {
          collideFlipper(ball, f);
        }

        // 7 Pop Bumpers
        for (const b of bumpers) {
          if (collideCircle(ball, b.x, b.y, b.r, 1.05, 8.2)) {
            if (b.flash < 8) {
              b.flash = 15;
              sound.bumper(b.pitch);
              addScore(b.points, `${b.label} BUMPER +${b.points * multiplier}!`);
              spawnSparks(b.x, b.y, b.color, 10, 18);
            }
          }
        }

        // Centerpiece 3D Grizzly Boss
        if (collideCircle(ball, grizzlyBoss.x, grizzlyBoss.y, grizzlyBoss.r, 1.05, 9.2)) {
          if (grizzlyBoss.flash < 10) {
            grizzlyBoss.flash = 20;
            grizzlyBoss.shake = 18;
            shakeTimer = 10;
            sound.bearRoar();
            spawnSparks(grizzlyBoss.x, grizzlyBoss.y, 0xff5a2b, 18, 28);
            if (!puzzles.bearBeaten) {
              puzzles.bearHits++;
              if (puzzles.bearHits >= 5) {
                puzzles.bearBeaten = true;
                addScore(10000, "★ GRIZZLY BOSS DEFEATED! 3-BALL MULTIBALL! ★");
                triggerMultiball("★ GRIZZLY 3-BALL MULTIBALL! ★");
                checkGrandSlam();
              } else {
                addScore(1000, `GRIZZLY BASH! ${puzzles.bearHits}/5 HITS!`);
              }
            } else {
              addScore(1500, "GRIZZLY JACKPOT +1,500!");
            }
          }
        }

        // Standup Targets (W-T-M Whitetail Sequence)
        deerTargets.forEach((t, idx) => {
          if (collideCircle(ball, t.x, t.y, t.r, 0.85, 4.8)) {
            if (t.flash === 0) {
              t.flash = 16;
              sound.targetHit();
              spawnSparks(t.x, t.y, 0x3df57a, 10);
              if (!puzzles.deerBeaten && idx === puzzles.deerStep) {
                t.hit = true;
                puzzles.deerStep++;
                if (puzzles.deerStep >= 3) {
                  puzzles.deerBeaten = true;
                  addScore(5000, "★ WHITETAIL TRACKED! PUZZLE 1 BEATEN (+5,000)! ★");
                  sound.fanfare();
                  checkGrandSlam();
                } else {
                  addScore(750, `WHITETAIL TARGET ${t.label} HIT! (${puzzles.deerStep}/3)`);
                }
              } else {
                addScore(350, `DEER TARGET ${t.label} +350!`);
              }
            }
          }
        });

        // Right Targets (R-A-M)
        for (const t of rightTargets) {
          if (collideCircle(ball, t.x, t.y, t.r, 0.85, 4.8)) {
            if (t.flash === 0) {
              t.flash = 16;
              sound.targetHit();
              addScore(400, `BIGHORN RAM TARGET ${t.label} +400!`);
              spawnSparks(t.x, t.y, 0xffae2b, 10);
            }
          }
        }

        // Speed clamp
        const spd = Math.hypot(ball.vx, ball.vy);
        if (spd > MAX_SPEED) {
          ball.vx = (ball.vx / spd) * MAX_SPEED;
          ball.vy = (ball.vy / spd) * MAX_SPEED;
        }
      } // end substeps

      if (ball.x < 470) ball.leftLane = true;
      if (ball.leftLane && ball.x > 476 && ball.y > 140 && ball.y < 205 && ball.vy > 0) {
        ball.vy = -(Math.abs(ball.vy) * 0.4 + 1.2);
        ball.vx = -(Math.abs(ball.vx) + 2.6);
        ball.y = Math.min(ball.y, 160);
        ball.gateBounces++;
      }

      // --- Sensors & Special Mechanisms (once per frame) ---

      // 1. M-O-N-T Top Rollovers
      rollovers.forEach((r, idx) => {
        if (r.cooldown === 0 && Math.hypot(ball.x - r.x, ball.y - r.y) < r.r + BALL_R) {
          r.cooldown = 28;
          r.lit = true;
          sound.rollover(idx);
          addScore(300, `M-O-N-T LANE ${r.label}!`);
          if (rollovers.every((x) => x.lit)) {
            multiplier = Math.min(5, multiplier + 1);
            rollovers.forEach((x) => (x.lit = false));
            sound.fanfare();
            addScore(1500, `★ MONTANA MULTIPLIER NOW ${multiplier}X! ★`);
          }
        }
      });

      // 2. Mechanical Spinning Flappers (Spinners!)
      for (const sp of spinners) {
        if (sp.cooldown === 0 && Math.abs(ball.x - sp.x) < sp.w * 0.55 && Math.abs(ball.y - sp.y) < 16) {
          const vSpd = Math.hypot(ball.vx, ball.vy);
          if (vSpd > 2.2) {
            sp.cooldown = 16;
            sp.angVel += (ball.vy < 0 ? -1 : 1) * Math.min(1.4, 0.45 + vSpd * 0.08);
            sound.spinnerClick();
            spawnSparks(sp.x, sp.y, sp.color, 8, 20);
            setCallout(`${sp.label} RIPPING! +150 / SPIN!`);
          }
        }
      }

      // 3. Left 360° Vertical Loop-de-Loop Entrance
      if (ball.vy < -2.2 && Math.hypot(ball.x - leftLoopGate.x, ball.y - leftLoopGate.y) < leftLoopGate.r) {
        ball.rampMode = "leftLoop";
        ball.rampT = 0;
        leftLoopGate.flash = 28;
        loopsRidden++;
        puzzles.elkComboTimer = 60 * 14;
        sound.loopWhoosh();
        addScore(2500, "★ 360° BIG SKY LOOP-DE-LOOP! SHOOT RIGHT SPIRAL RAMP! ★");
        spawnSparks(leftLoopGate.x, leftLoopGate.y, 0x2ae8ff, 18, 22);
        updateHUD();
        continue;
      }

      // 4. Right 3D Spinning Corkscrew Spiral Ramp Entrance
      if (ball.vy < -2.2 && Math.hypot(ball.x - rightRampGate.x, ball.y - rightRampGate.y) < rightRampGate.r) {
        ball.rampMode = "rightSpiral";
        ball.rampT = 0;
        rightRampGate.flash = 28;
        sound.spiralWhoosh();
        spawnSparks(rightRampGate.x, rightRampGate.y, 0xffae2b, 20, 24);
        if (puzzles.elkComboTimer > 0 && !puzzles.elkBeaten) {
          puzzles.elkBeaten = true;
          puzzles.elkComboTimer = 0;
          sound.elkBugle();
          addScore(7500, "★ ELK SPIRAL COMBO COMPLETE! PUZZLE 2 BEATEN (+7,500)! ★");
          checkGrandSlam();
        } else {
          addScore(3000, "★ YELLOWSTONE 3D SPIRAL CORKSCREW RAMP (+3,000)! ★");
        }
        continue;
      }

      // 5. Trophy Cabin Multiball Lock Scoop!
      if (!cabinLock.holdBall && cabinLock.cooldown === 0 && Math.hypot(ball.x - cabinLock.x, ball.y - cabinLock.y) < cabinLock.r) {
        cabinLock.holdBall = ball;
        cabinLock.holdTimer = 46;
        cabinLock.flash = 46;
        cabinLocks = Math.min(3, cabinLocks + 1);
        sound.lockChime(cabinLocks);
        spawnSparks(cabinLock.x, cabinLock.y, 0xffd15c, 18, 18);
        if (cabinLocks >= 3) {
          addScore(5000, "★ CABIN LOCK 3/3 — STAMPEDE MULTIBALL INCOMING! ★");
        } else {
          addScore(2000, `★ TROPHY CABIN BALL LOCKED (${cabinLocks}/3)! ★`);
        }
        continue;
      }

      // 6. Yellowstone River Fly-Fishing Hole
      if (fishingSpot.cooldown === 0 && Math.hypot(ball.x - fishingSpot.x, ball.y - fishingSpot.y) < fishingSpot.r + BALL_R) {
        fishingSpot.cooldown = 36;
        fishingSpot.splashTimer = 34;
        fishingSpot.jumpTimer = 58;
        spawnSparks(fishingSpot.x, fishingSpot.y, 0x38e4ff, 14, 14);
        if (puzzles.fishStep === 0) {
          puzzles.fishStep = 1;
          sound.splash();
          addScore(800, "YELLOWSTONE RIVER CAST! HIT BOBBER AGAIN TO HOOK!");
        } else if (puzzles.fishStep === 1) {
          puzzles.fishStep = 2;
          sound.fishReel();
          addScore(1500, "FISH ON! HIT BOBBER ONE MORE TIME TO LAND TROUT!");
        } else {
          fishCaught++;
          puzzles.fishStep = 0;
          sound.fanfare();
          sound.splash();
          if (!puzzles.fishBeaten) {
            puzzles.fishBeaten = true;
            addScore(7500, "★ TROPHY CUTTHROAT TROUT LANDED! PUZZLE 4 BEATEN! ★");
            checkGrandSlam();
          } else {
            addScore(5000, `★ TROPHY TROUT #${fishCaught} LANDED (+5,000)! ★`);
          }
        }
      }

      // 7. Automatic Ball Search (zero stuck-ball guarantee!)
      const spdNow = Math.hypot(ball.vx, ball.vy);
      const cradledOnHeldFlipper = (keys.left || keys.right) && ball.y > 680;
      if (
        spdNow < 0.35 &&
        !ball.inShooter &&
        !ball.rampMode &&
        ball !== cabinLock.holdBall &&
        !cradledOnHeldFlipper
      ) {
        ball.stallFrames++;
        if (ball.stallFrames > 130) {
          ball.stallFrames = 0;
          ball.vx = (ball.x < W / 2 ? 4.8 : -4.8);
          ball.vy = -5.5;
          setCallout("BALL SEARCH — BACK IN ACTION!");
        }
      } else {
        ball.stallFrames = 0;
      }

      // 8. Drain Check
      if (ball.y > H + 28) {
        removeBallAt(bi);
        if (balls.length === 0) {
          if (ballSaveTimer > 0 && !tilted) {
            sound.fanfare();
            ballSaveTimer = 0;
            const savedBall = spawnBall(
              cabinLock.x,
              cabinLock.y,
              -6.2 - Math.random() * 2,
              5.4 + Math.random() * 1.5,
              false,
            );
            savedBall.leftLane = true;
            cabinLock.cooldown = 55;
            spawnSparks(cabinLock.x, cabinLock.y, 0xffd15c, 16, 16);
            setCallout("★ BALL SAVED! ★");
            showDrainBanner("BALL SAVED!");
          } else {
            sound.drain();
            tilted = false;
            tiltWarnings = 0;
            tiltOverlay.classList.add("hidden");
            multiplier = 1;
            ballNum++;
            ballSaveArmed = true;
            autoLaunchTimer = 0;
            if (ballNum > TOTAL_BALLS) {
              gameOver = true;
              const beaten = [puzzles.deerBeaten, puzzles.elkBeaten, puzzles.bearBeaten, puzzles.fishBeaten, puzzles.grandBeaten].filter(Boolean).length;
              finalScoreEl.textContent = score.toLocaleString();
              finalTrophiesEl.textContent = `${beaten} / 5`;
              finalFishEl.textContent = String(fishCaught);
              finalLoopsEl.textContent = String(loopsRidden);
              finalBestEl.textContent = highScore.toLocaleString();
              gameoverOverlay.classList.remove("hidden");
            } else {
              spawnBall();
              setCallout(`BALL ${ballNum} READY — HOLD TO LAUNCH!`);
              showDrainBanner(`BALL LOST — BALL ${ballNum} OF ${TOTAL_BALLS}`);
            }
            updateHUD();
          }
        }
      }
    }
  }

  // =========================================================================
  // 3D VISUAL SYNC, ANIMATIONS & RESPONSIVE CAMERA (LAPTOP + IPAD + MOBILE)
  // =========================================================================
  let playerFitCache = null;
  function getPlayerViewFit() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const key = vw + "x" + vh;
    if (playerFitCache && playerFitCache.key === key) return playerFitCache;
    const aspect = vw / vh;
    const elev = aspect < 0.85 ? 0.86 : 0.7;
    const hx = W * SCALE / 2 + 1.0;
    const pts = [
      [-hx, 0.9, H * SCALE / 2 + 1.3], [hx, 0.9, H * SCALE / 2 + 1.3],
      [-hx, 0.4, -H * SCALE / 2], [hx, 0.4, -H * SCALE / 2],
      [-hx, 10.8, -H * SCALE / 2 - 0.1], [hx, 10.8, -H * SCALE / 2 - 0.1],
    ].map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const topLimit = 0.9;
    const bottomLimit = aspect < 0.85 ? -0.84 : -0.86;
    const sideLimit = 0.97;
    const look = new THREE.Vector3(0, 2.0, 0);
    const probe = camera.clone();
    probe.aspect = aspect;
    probe.clearViewOffset();
    probe.updateProjectionMatrix();
    const measure = (dist, lookZ) => {
      look.z = lookZ;
      probe.position.set(0, look.y + Math.sin(elev) * dist, look.z + Math.cos(elev) * dist);
      probe.lookAt(look);
      probe.updateMatrixWorld(true);
      let xMax = 0, yMin = Infinity, yMax = -Infinity;
      for (const p of pts) {
        const v = p.clone().project(probe);
        xMax = Math.max(xMax, Math.abs(v.x));
        yMin = Math.min(yMin, v.y);
        yMax = Math.max(yMax, v.y);
      }
      return { xMax, yMin, yMax };
    };
    let lookZ = 0, dist = 40;
    for (let pass = 0; pass < 4; pass++) {
      let lo = 8, hi = 160;
      for (let i = 0; i < 40; i++) {
        const mid = (lo + hi) / 2;
        const m = measure(mid, lookZ);
        const fits = m.xMax <= sideLimit && (m.yMax - m.yMin) <= (topLimit - bottomLimit);
        if (fits) hi = mid; else lo = mid;
      }
      dist = hi;
      const m = measure(dist, lookZ);
      const centerErr = (m.yMax + m.yMin) / 2 - (topLimit + bottomLimit) / 2;
      lookZ -= centerErr * 14;
    }
    measure(dist, lookZ);
    playerFitCache = { key, pos: probe.position.clone(), look: look.clone() };
    return playerFitCache;
  }

  function updateCamera() {
    const aspect = window.innerWidth / window.innerHeight;
    const isPortrait = aspect < 0.85;

    // Player-standing view; fit the backbox and playfield across portrait and landscape.
    let trackX = 0, trackZ = 0;
    if (cameraMode === 0 && balls.length > 0) {
      const b = balls[0];
      trackX = toWX(b.x) * 0.035;
      trackZ = toWZ(b.y) * 0.02;
    }

    let targetPos, lookTarget;
    if (cameraMode === 0) {
      const fit = getPlayerViewFit();
      lookTarget = fit.look.clone();
      targetPos = fit.pos.clone();
    } else if (cameraMode === 1) {
      // 3D Low Action Angle (closer, steeper perspective!)
      const distBoost = isPortrait ? 1.35 : 1.05;
      targetPos = new THREE.Vector3(trackX * 1.4, 24.0 * distBoost, 34.5 * distBoost);
      lookTarget = new THREE.Vector3(trackX * 0.5, 1.2, -1.0);
    } else {
      // Overhead Pro View
      const h = isPortrait ? 58 : 48;
      targetPos = new THREE.Vector3(0, h, 5.0);
      lookTarget = new THREE.Vector3(0, 0, 0.6);
    }

    // Subtle cabinet shake on Grizzly hits / Multiball
    if (shakeTimer > 0) {
      targetPos.x += (Math.random() - 0.5) * 0.45;
      targetPos.y += (Math.random() - 0.5) * 0.35;
    }

    if (frameCount <= 2) camera.position.copy(targetPos);
    else camera.position.lerp(targetPos, 0.14);
    camera.lookAt(lookTarget);
  }

  function sync3DScene() {
    frameCount++;

    // Sync Balls
    for (const b of balls) {
      if (!b.rampMode) {
        b.mesh.position.set(toWX(b.x), toWY(b.z), toWZ(b.y));
      }
    }

    // Sync Flippers
    flippers.forEach((f, i) => {
      flipperMeshes[i].rotation.y = -f.angle;
    });

    // Sync Plunger
    plungerMesh.position.z = toWZ(806 + plungerCharge * 24);

    // Sync 3D Pop Bumpers (glow pulse + physical bounce!)
    bumpers.forEach((b, i) => {
      const bm = bumperMeshes[i];
      const hit = b.flash > 0;
      bm.group.position.y = hit ? -0.18 * (b.flash / 15) : 0;
      bm.bodyMat.emissiveIntensity = hit ? 2.6 : 0.55 + Math.sin(frameCount * 0.05 + i) * 0.12;
      bm.rimMat.emissiveIntensity = hit ? 3.0 : 0.7;
      bm.capMat.emissiveIntensity = hit ? 1.1 : 0.18;
      bm.glow.material.opacity = hit ? 0.92 : bm.glow.baseOpacity + Math.sin(frameCount * 0.07 + i) * 0.035;
    });

    // Sync 3D Grizzly Boss
    const gShake = grizzlyBoss.shake > 0 ? (Math.random() - 0.5) * 0.32 : 0;
    grizzlyGroup.position.set(toWX(grizzlyBoss.x) + gShake, 0, toWZ(grizzlyBoss.y));
    bossRingMat.emissiveIntensity = grizzlyBoss.flash > 0 ? 4.8 : 0.55 + Math.sin(frameCount * 0.08) * 0.18;
    bossRing.scale.set(1.5 + (grizzlyBoss.flash > 0 ? 0.08 : 0), 1.08 + (grizzlyBoss.flash > 0 ? 0.04 : 0), 1);
    bossLight.intensity = grizzlyBoss.flash > 0 ? 4.5 : 1.4;
    bossSegMats.forEach((m, i) => {
      const lit = i < puzzles.bearHits || puzzles.bearBeaten;
      m.emissive.setHex(puzzles.bearBeaten ? 0x3df57a : 0xff3b30);
      m.emissiveIntensity = lit ? 2.4 : 0.1;
    });

    // Sync Mechanical Spinners
    spinners.forEach((sp, i) => {
      spinnerMeshes[i].pivot.rotation.x = sp.angle;
      spinnerMeshes[i].mat.emissiveIntensity = Math.abs(sp.angVel) > 0.08 ? 1.8 : 0.32;
    });

    // Rotate the 3D Corkscrew Spiral Tower Vanes!
    spiralTopVane.rotation.y += 0.035 + (rightRampGate.flash > 0 ? 0.18 : 0);
    spiralTopVane2.rotation.y += 0.035 + (rightRampGate.flash > 0 ? 0.18 : 0);
    rightSpiralLedMat.emissiveIntensity = rightRampGate.flash > 0 ? 3.5 : 1.15 + Math.sin(frameCount * 0.07) * 0.35;
    leftLoopLedMat.emissiveIntensity = leftLoopGate.flash > 0 ? 3.5 : 1.15 + Math.cos(frameCount * 0.07) * 0.35;

    // Sync Trophy Cabin Lock LEDs
    lockLedMeshes.forEach((m, i) => {
      const lit = i < cabinLocks || strobeTimer > 0;
      m.emissiveIntensity = lit ? (2.5 + Math.sin(frameCount * 0.2 + i) * 0.8) : 0.12;
    });

    // Sync Slingshots, Targets, Rollovers
    slingshots.forEach((s, i) => {
      slingMeshes[i].mesh.material.emissiveIntensity = s.flash > 0 ? 2.2 : 0.35;
      slingMeshes[i].glow.material.opacity = s.flash > 0 ? 0.8 : 0.08;
    });
    for (const tm of targetMeshes) {
      tm.mat.emissiveIntensity = tm.target.flash > 0 ? 2.8 : (tm.target.hit ? 1.5 : 0.45);
    }
    for (const rm of rolloverMeshes) {
      rm.mat.emissiveIntensity = rm.r.lit ? 2.2 : 0.22;
      rm.glow.material.opacity = rm.r.lit ? 0.8 : 0.08;
    }

    // Sync 3D Yellowstone Fly Fishing (bobbing float & leaping 3D trout!)
    const bobSpeed = puzzles.fishStep === 2 ? 0.38 : 0.09;
    bobberGroup.position.y = 0.22 + Math.sin(frameCount * bobSpeed) * (puzzles.fishStep === 2 ? 0.16 : 0.06);
    const rippleScale = 1 + ((frameCount % 60) / 60) * 0.5;
    waterRing.scale.set(rippleScale, rippleScale, 1);
    waterRingMat.opacity = (1 - (frameCount % 60) / 60) * 0.5;
    if (fishingSpot.jumpTimer > 0) {
      const jp = 1 - fishingSpot.jumpTimer / 58;
      troutGroup.position.set(-0.6 + jp * 1.4, 0.24 + Math.sin(jp * Math.PI) * 2.1, 0);
      troutGroup.rotation.z = (0.5 - jp) * 1.5;
    } else {
      troutGroup.position.set(0.35 + Math.sin(frameCount * 0.05) * 0.2, 0.22, Math.cos(frameCount * 0.05) * 0.12);
      troutGroup.rotation.z = Math.sin(frameCount * 0.07) * 0.12;
    }

    // Sync 3D Sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.vy -= 0.015;
      sp.mesh.position.x += sp.vx;
      sp.mesh.position.y = Math.max(0.05, sp.mesh.position.y + sp.vy);
      sp.mesh.position.z += sp.vz;
      sp.life--;
      sp.mesh.scale.setScalar(Math.max(0.01, sp.life / 26));
      if (sp.life <= 0) {
        tableGroup.remove(sp.mesh);
        sparks.splice(i, 1);
      }
    }

    // Dynamic Action Flash & Multiball Strobe
    if (actionFlashLight.intensity > 0.05) actionFlashLight.intensity *= 0.86;
    else actionFlashLight.intensity = 0;
    actionGlow.sprite.position.copy(actionFlashLight.position);
    actionGlow.material.opacity = Math.min(0.35, actionFlashLight.intensity * 0.09);

    if (strobeTimer > 0) {
      spiralLight.intensity = 2.6 + Math.sin(frameCount * 0.45) * 1.4;
      loopLight.intensity = 2.6 + Math.cos(frameCount * 0.45) * 1.4;
    } else {
      spiralLight.intensity = 1.4;
      loopLight.intensity = 1.4;
    }

    // Show/hide floating Launch button automatically
    const launchBtn = document.getElementById("m-plunger");
    if (launchBtn) {
      const hasShooter = balls.some((b) => b.inShooter) && !gameOver;
      launchBtn.classList.toggle("hidden-launch", !hasShooter || autoLaunchTimer > 0);
    }

    updateCamera();
  }

  // =========================================================================
  // LAUNCH, NUDGE, CONTROLS & RESIZE
  // =========================================================================
  function releasePlunger() {
    plungerCharging = false;
    const sb = balls.find((b) => b.inShooter);
    if (!sb) {
      plungerCharge = 0;
      return;
    }
    const power = Math.max(0.32, plungerCharge);
    sb.inShooter = false;
    // Tuned launch velocity so ball clears top arch cleanly and drops right into center M-O-N-T, PIKE/BASS, & Grizzly!
    sb.vy = -(19.6 + power * 1.9);
    sb.vx = -0.35 - Math.random() * 0.3;
    if (ballSaveArmed) {
      ballSaveTimer = 60 * 10;
      ballSaveArmed = false;
    }
    sound.plunger(power);
    plungerCharge = 0;
    setCallout("BALL IN PLAY — AIM FOR SPIRAL RAMP, SPINNERS & CABIN LOCK!");
  }

  function nudgeTable() {
    if (gameOver || tilted) return;
    shakeTimer = 10;
    tiltWarnings++;
    tiltDecayTimer = 240;
    sound.slingshot();
    for (const b of balls) {
      if (!b.inShooter && !b.rampMode) {
        b.vx += (Math.random() - 0.5) * 3.8;
        b.vy -= 2.2;
      }
    }
    if (tiltWarnings >= 3) {
      tilted = true;
      keys.left = false;
      keys.right = false;
      sound.tilt();
      tiltOverlay.classList.remove("hidden");
    } else {
      setCallout(`NUDGE WARNING (${tiltWarnings}/2) — EASY ON THE CABINET!`);
    }
  }

  function resetGame() {
    while (balls.length > 0) removeBallAt(0);
    plungerCharging = false;
    plungerCharge = 0;
    ballSaveTimer = 0;
    ballSaveArmed = true;
    autoLaunchTimer = 0;
    score = 0;
    ballNum = 1;
    multiplier = 1;
    loopsRidden = 0;
    fishCaught = 0;
    cabinLocks = 0;
    cabinLock.holdBall = null;
    cabinLock.holdTimer = 0;
    gameOver = false;
    tilted = false;
    tiltWarnings = 0;
    strobeTimer = 0;
    puzzles.deerStep = 0; puzzles.deerBeaten = false;
    puzzles.elkComboTimer = 0; puzzles.elkBeaten = false;
    puzzles.bearHits = 0; puzzles.bearBeaten = false;
    puzzles.fishStep = 0; puzzles.fishBeaten = false;
    puzzles.grandActive = false; puzzles.grandTimer = 0; puzzles.grandBeaten = false;
    deerTargets.forEach((t) => (t.hit = false));
    rollovers.forEach((r) => (r.lit = false));
    gameoverOverlay.classList.add("hidden");
    tiltOverlay.classList.add("hidden");
    hideDrainBanner();
    spawnBall();
    setCallout("HOLD LAUNCH — TAP LEFT / RIGHT HALF FOR FLIPPERS (C = CAMERA)");
    updateHUD();
  }

  function cycleCamera() {
    cameraMode = (cameraMode + 1) % 3;
    const names = ["3D CAM", "LOW 3D", "TOP CAM"];
    const btn = document.getElementById("m-cam");
    if (btn) btn.textContent = names[cameraMode];
    setCallout(`CAMERA: ${names[cameraMode]}`);
  }

  function handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, Math.min(w, h) < 600 ? 1.5 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const shadowSize = Math.min(w, h) < 600 ? 1024 : 2048;
    if (mainSpot.shadow.mapSize.width !== shadowSize) {
      mainSpot.shadow.mapSize.set(shadowSize, shadowSize);
      if (mainSpot.shadow.map) {
        mainSpot.shadow.map.dispose();
        mainSpot.shadow.map = null;
      }
    }
  }
  window.addEventListener("resize", handleResize);
  handleResize();

  // Keyboard controls (Modern Laptop)
  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === "z" || k === "arrowleft" || e.code === "ShiftLeft") {
      if (!keys.left) sound.flipper();
      keys.left = true;
    } else if (k === "/" || k === "arrowright" || e.code === "ShiftRight") {
      if (!keys.right) sound.flipper();
      keys.right = true;
    } else if (e.code === "Space" || k === "arrowdown") {
      e.preventDefault();
      plungerCharging = true;
    } else if (k === "x" || k === "arrowup") {
      nudgeTable();
    } else if (k === "c") {
      cycleCamera();
    } else if (k === "m") {
      sound.toggleMute();
    } else if (k === "r") {
      resetGame();
    }
  });

  window.addEventListener("keyup", (e) => {
    const k = e.key.toLowerCase();
    if (k === "z" || k === "arrowleft" || e.code === "ShiftLeft") keys.left = false;
    else if (k === "/" || k === "arrowright" || e.code === "ShiftRight") keys.right = false;
    else if (e.code === "Space" || k === "arrowdown") releasePlunger();
  });

  // Multi-Touch & Pointer Controls (iPad + iPhone + Laptop Click!)
  const activeTouches = new Map();
  function recomputeTouchFlippers() {
    let l = false, r = false;
    for (const side of activeTouches.values()) {
      if (side === "left") l = true;
      if (side === "right") r = true;
    }
    if (l && !keys.left) sound.flipper();
    if (r && !keys.right) sound.flipper();
    keys.left = l;
    keys.right = r;
  }

  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const side = (e.clientX - rect.left) < rect.width / 2 ? "left" : "right";
    activeTouches.set(e.pointerId, side);
    recomputeTouchFlippers();
  });
  const endPointer = (e) => {
    if (activeTouches.delete(e.pointerId)) recomputeTouchFlippers();
  };
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);
  canvas.addEventListener("pointerleave", endPointer);

  // Floating Launch Button
  const launchBtn = document.getElementById("m-plunger");
  if (launchBtn) {
    launchBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      plungerCharging = true;
    });
    const endLaunch = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (plungerCharging) releasePlunger();
    };
    launchBtn.addEventListener("pointerup", endLaunch);
    launchBtn.addEventListener("pointercancel", endLaunch);
    launchBtn.addEventListener("pointerleave", endLaunch);
  }

  // HUD Buttons
  const camBtn = document.getElementById("m-cam");
  if (camBtn) camBtn.addEventListener("click", cycleCamera);

  const nudgeBtn = document.getElementById("m-nudge");
  if (nudgeBtn) nudgeBtn.addEventListener("click", nudgeTable);

  const muteBtn = document.getElementById("m-mute");
  const muteBtn2 = document.getElementById("btn-mute");
  const toggleMuteUI = () => {
    const muted = sound.toggleMute();
    if (muteBtn) muteBtn.textContent = muted ? "MUTE" : "SFX";
    if (muteBtn2) muteBtn2.textContent = muted ? "SOUND: OFF" : "SOUND: ON";
  };
  if (muteBtn) muteBtn.addEventListener("click", toggleMuteUI);
  if (muteBtn2) muteBtn2.addEventListener("click", toggleMuteUI);

  const newBtn = document.getElementById("m-new");
  const newBtn2 = document.getElementById("btn-new");
  const playAgainBtn = document.getElementById("play-again-btn");
  if (newBtn) newBtn.addEventListener("click", resetGame);
  if (newBtn2) newBtn2.addEventListener("click", resetGame);
  if (playAgainBtn) playAgainBtn.addEventListener("click", resetGame);

  // Puzzle Drawer Toggle
  const sidePanel = document.getElementById("side-panel");
  const pBtn = document.getElementById("btn-puzzles");
  const closePBtn = document.getElementById("btn-close-puzzles");
  if (pBtn && sidePanel) pBtn.addEventListener("click", () => sidePanel.classList.toggle("open"));
  if (closePBtn && sidePanel) closePBtn.addEventListener("click", () => sidePanel.classList.remove("open"));

  // =========================================================================
  // MAIN 60FPS ANIMATION LOOP
  // =========================================================================
  window.__bigSky = {
    get balls() { return balls; },
    get ballNum() { return ballNum; },
    get ballSaveArmed() { return ballSaveArmed; },
    get ballSaveTimer() { return ballSaveTimer; },
    get autoLaunchTimer() { return autoLaunchTimer; },
    stepPhysics,
    releasePlunger,
    setCharge(v) { plungerCharge = v; },
    flippers,
  };

  resetGame();

  let lastFrameTime = performance.now();
  let accumulator = 0;

  function animate() {
    requestAnimationFrame(animate);
    const now = performance.now();
    const elapsed = Math.min(
      Math.max(now - lastFrameTime, 0),
      FIXED_STEP_MS * MAX_FRAME_STEPS,
    );
    lastFrameTime = now;
    accumulator += elapsed;
    let steps = 0;
    while (accumulator >= FIXED_STEP_MS && steps < MAX_FRAME_STEPS) {
      stepPhysics();
      accumulator -= FIXED_STEP_MS;
      steps++;
    }
    if (steps === MAX_FRAME_STEPS && accumulator >= FIXED_STEP_MS) accumulator = 0;
    sync3DScene();
    renderer.render(scene, camera);
  }
  animate();
})();
