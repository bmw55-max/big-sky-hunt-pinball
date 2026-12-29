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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05080f);
  scene.fog = new THREE.FogExp2(0x05080f, 0.0085);

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.5, 220);

  // Build procedural HDR-like studio reflection environment via PMREMGenerator
  // (gives chrome pinballs, wireform ramps, and lacquered playfield realistic reflections!)
  function createReflectionEnv() {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0c1424);
    const panelGeo = new THREE.PlaneGeometry(14, 14);
    const lightPanels = [
      { pos: [0, 18, 0], rot: [Math.PI / 2, 0, 0], color: 0xfff0d4 },
      { pos: [-16, 10, 6], rot: [0, Math.PI / 2, 0], color: 0x4cc9ff },
      { pos: [16, 10, -4], rot: [0, -Math.PI / 2, 0], color: 0xffa040 },
      { pos: [0, 10, -18], rot: [0, 0, 0], color: 0xff5a36 },
      { pos: [0, 10, 18], rot: [0, Math.PI, 0], color: 0x5878a8 },
    ];
    for (const lp of lightPanels) {
      const m = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: lp.color }));
      m.position.set(...lp.pos);
      m.rotation.set(...lp.rot);
      envScene.add(m);
    }
    const envRT = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return envRT.texture;
  }
  scene.environment = createReflectionEnv();

  // Lighting Rig (Overhead Playfield Spots + Cool Alpine Rim + Dynamic Action Lights)
  const ambientLight = new THREE.HemisphereLight(0x8bb6e8, 0x1b1510, 0.72);
  scene.add(ambientLight);

  const mainSpot = new THREE.DirectionalLight(0xfff4df, 1.35);
  mainSpot.position.set(6, 36, 14);
  mainSpot.castShadow = true;
  mainSpot.shadow.mapSize.width = 1024;
  mainSpot.shadow.mapSize.height = 1024;
  mainSpot.shadow.camera.near = 10;
  mainSpot.shadow.camera.far = 70;
  mainSpot.shadow.camera.left = -16;
  mainSpot.shadow.camera.right = 16;
  mainSpot.shadow.camera.top = 22;
  mainSpot.shadow.camera.bottom = -22;
  mainSpot.shadow.bias = -0.0005;
  scene.add(mainSpot);

  const rimLight = new THREE.DirectionalLight(0x52b8ff, 0.55);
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
    color: 0x26160e,
    roughness: 0.28,
    metalness: 0.08,
    clearcoat: 0.75,
    clearcoatRoughness: 0.18,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0xd93025,
    roughness: 0.42,
    metalness: 0.1,
  });
  const ballMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 1.0,
    roughness: 0.04,
  });

  // =========================================================================
  // HIGH-RES PROCEDURAL 2048px PLAYFIELD ART TEXTURE (Realistic Montana Look)
  // =========================================================================
  function createPlayfieldTexture() {
    const texCanvas = document.createElement("canvas");
    texCanvas.width = W * 2;
    texCanvas.height = H * 2;
    const g = texCanvas.getContext("2d");
    g.scale(2, 2);

    // 1. Deep Alpine Dusk-to-Forest Backdrop
    const skyGrad = g.createLinearGradient(0, 0, 0, H);
    skyGrad.addColorStop(0.00, "#09101c");
    skyGrad.addColorStop(0.18, "#152336");
    skyGrad.addColorStop(0.31, "#383b4c");
    skyGrad.addColorStop(0.39, "#7d5338");
    skyGrad.addColorStop(0.45, "#27352d");
    skyGrad.addColorStop(0.72, "#13201b");
    skyGrad.addColorStop(1.00, "#0a0f14");
    g.fillStyle = skyGrad;
    g.fillRect(0, 0, W, H);

    // Subtle wood/lacquer vignette
    const vig = g.createRadialGradient(254, 340, 40, 254, 420, 480);
    vig.addColorStop(0, "rgba(255, 224, 175, 0.09)");
    vig.addColorStop(1, "rgba(4, 7, 11, 0.46)");
    g.fillStyle = vig;
    g.fillRect(0, 0, W, H);

    // 2. Layered Rocky Mountain Peaks
    g.fillStyle = "#243040";
    g.beginPath();
    g.moveTo(18, 425);
    g.lineTo(58, 338); g.lineTo(86, 355); g.lineTo(132, 304);
    g.lineTo(176, 346); g.lineTo(228, 282); g.lineTo(268, 326);
    g.lineTo(318, 294); g.lineTo(364, 340); g.lineTo(412, 298);
    g.lineTo(458, 345); g.lineTo(490, 368); g.lineTo(490, 435);
    g.closePath();
    g.fill();

    const midMtn = g.createLinearGradient(0, 295, 0, 455);
    midMtn.addColorStop(0, "#364457");
    midMtn.addColorStop(1, "#18222e");
    g.fillStyle = midMtn;
    g.beginPath();
    g.moveTo(18, 455);
    g.lineTo(74, 354); g.lineTo(106, 336); g.lineTo(154, 392);
    g.lineTo(206, 356); g.lineTo(254, 314); g.lineTo(298, 362);
    g.lineTo(346, 384); g.lineTo(412, 326); g.lineTo(456, 378);
    g.lineTo(490, 455);
    g.closePath();
    g.fill();

    const drawPeakSnow = (px, py, w, h) => {
      g.fillStyle = "rgba(235, 226, 212, 0.75)";
      g.beginPath();
      g.moveTo(px, py); g.lineTo(px + w * 0.48, py + h);
      g.lineTo(px + w * 0.14, py + h * 0.76); g.lineTo(px - w * 0.04, py + h * 0.56);
      g.closePath(); g.fill();
      g.fillStyle = "rgba(116, 142, 170, 0.42)";
      g.beginPath();
      g.moveTo(px, py); g.lineTo(px - w * 0.46, py + h * 0.92);
      g.lineTo(px - w * 0.14, py + h * 0.68); g.lineTo(px - w * 0.04, py + h * 0.56);
      g.closePath(); g.fill();
    };
    drawPeakSnow(106, 336, 56, 44);
    drawPeakSnow(254, 314, 74, 52);
    drawPeakSnow(412, 326, 62, 46);

    // 3. Jagged Pine Timberline
    g.fillStyle = "#0d1713";
    g.beginPath();
    g.moveTo(18, 495);
    for (let tx = 18; tx <= 490; tx += 11) {
      const h1 = 18 + Math.sin(tx * 0.17) * 9 + Math.cos(tx * 0.41) * 7;
      g.lineTo(tx + 4, 466 - h1);
      g.lineTo(tx + 8, 466 - h1 * 0.45);
      g.lineTo(tx + 11, 468);
    }
    g.lineTo(490, 515); g.lineTo(18, 515); g.closePath(); g.fill();

    // 4. Natural Glacial-Slate Yellowstone River
    g.save();
    g.beginPath();
    g.moveTo(254, 425);
    g.bezierCurveTo(180, 470, 340, 520, 254, 600);
    g.bezierCurveTo(195, 650, 280, 700, 254, 755);
    g.lineWidth = 54;
    g.strokeStyle = "rgba(115, 102, 84, 0.42)";
    g.stroke();
    g.lineWidth = 42;
    const rGrad = g.createLinearGradient(180, 420, 320, 740);
    rGrad.addColorStop(0, "#24647e");
    rGrad.addColorStop(0.5, "#194c64");
    rGrad.addColorStop(1, "#0f2f42");
    g.strokeStyle = rGrad;
    g.stroke();
    g.lineWidth = 2;
    g.strokeStyle = "rgba(195, 232, 246, 0.3)";
    g.setLineDash([18, 22]);
    g.stroke();
    g.restore();

    // 5. Brushed-Gunmetal & Weathered-Brass Center Plaque
    g.save();
    g.translate(254, 534);
    const bGrad = g.createLinearGradient(-95, -48, 95, 48);
    bGrad.addColorStop(0, "#252d38");
    bGrad.addColorStop(0.5, "#131820");
    bGrad.addColorStop(1, "#261c16");
    g.fillStyle = bGrad;
    g.strokeStyle = "#d4a853";
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(-88, -42); g.lineTo(90, -38); g.lineTo(86, 40);
    g.lineTo(-34, 38); g.lineTo(-56, 46); g.lineTo(-82, 24); g.lineTo(-94, -4);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = "#9fb6c8";
    g.font = "700 9px Georgia, serif";
    g.textAlign = "center";
    g.fillText("EST. 1978  •  TREASURE STATE", 2, -21);
    g.fillStyle = "#ecd6a8";
    g.font = "900 21px Georgia, serif";
    g.fillText("MONTANA", 2, 3);
    g.fillStyle = "#d48a46";
    g.font = "700 10.5px 'Trebuchet MS', sans-serif";
    g.fillText("BIG SKY HUNT & FISH 3D", 2, 21);
    g.restore();

    // 6. Sculpted Bronze Whitetail & Bull Elk Medallions
    const drawMedallion = (x, y, label, isElk) => {
      g.save();
      g.translate(x, y);
      const grad = g.createRadialGradient(-8, -8, 4, 0, 0, 31);
      grad.addColorStop(0, isElk ? "#3b281c" : "#22382b");
      grad.addColorStop(1, "#0d1216");
      g.fillStyle = grad;
      g.beginPath(); g.arc(0, 0, 30, 0, Math.PI * 2); g.fill();
      g.lineWidth = 2.4; g.strokeStyle = "#d4a853"; g.stroke();
      g.strokeStyle = "#e8d29c"; g.lineWidth = 2.1; g.lineCap = "round";
      g.beginPath();
      if (isElk) {
        g.moveTo(-3, -8); g.bezierCurveTo(-16, -12, -24, -18, -20, -25);
        g.moveTo(-10, -12); g.lineTo(-9, -20); g.moveTo(-16, -15); g.lineTo(-14, -23);
        g.moveTo(3, -8); g.bezierCurveTo(16, -12, 24, -18, 20, -25);
        g.moveTo(10, -12); g.lineTo(9, -20); g.moveTo(16, -15); g.lineTo(14, -23);
      } else {
        g.moveTo(-4, -8); g.bezierCurveTo(-17, -11, -21, -19, -13, -24);
        g.moveTo(-11, -13); g.lineTo(-10, -21);
        g.moveTo(4, -8); g.bezierCurveTo(17, -11, 21, -19, 13, -24);
        g.moveTo(11, -13); g.lineTo(10, -21);
      }
      g.stroke();
      const br = g.createLinearGradient(-12, -10, 12, 18);
      br.addColorStop(0, "#dbb97b"); br.addColorStop(0.6, "#8c6533"); br.addColorStop(1, "#4a3015");
      g.fillStyle = br;
      g.beginPath();
      g.moveTo(-12, 18); g.quadraticCurveTo(-10, 5, -7, -2);
      g.lineTo(-12, -6); g.lineTo(-6, -8); g.quadraticCurveTo(0, -11, 6, -8);
      g.lineTo(12, -6); g.lineTo(7, -2); g.quadraticCurveTo(10, 5, 12, 18);
      g.closePath(); g.fill();
      g.fillStyle = "#10151b"; g.fillRect(-26, 17, 52, 12);
      g.strokeStyle = "#d4a853"; g.lineWidth = 1.2; g.strokeRect(-26, 17, 52, 12);
      g.fillStyle = "#ecd6a8"; g.font = "700 7.5px Georgia, serif"; g.textAlign = "center";
      g.fillText(label, 0, 25.5);
      g.restore();
    };
    drawMedallion(134, 468, "WHITETAIL", false);
    drawMedallion(376, 468, "BULL ELK", true);

    // 7. Illuminated Shot Chevrons (Loop, Spiral, Cabin Lock, Grizzly)
    const drawChevrons = (x, y, ang, color) => {
      g.save();
      g.translate(x, y);
      g.rotate(ang);
      for (let i = 0; i < 3; i++) {
        g.strokeStyle = color;
        g.lineWidth = 2.6;
        g.beginPath();
        g.moveTo(-11, i * 11); g.lineTo(0, i * 11 - 9); g.lineTo(11, i * 11);
        g.stroke();
      }
      g.restore();
    };
    drawChevrons(108, 342, -0.05, "#38d9ff");
    drawChevrons(404, 342, 0.05, "#ffae2b");
    drawChevrons(254, 428, 0, "#ff4d3b");

    // 8. Brushed Crimson & Brass Apron Decals
    const apronGrad = g.createLinearGradient(0, 690, 0, H);
    apronGrad.addColorStop(0, "#631914");
    apronGrad.addColorStop(0.5, "#3c0f0c");
    apronGrad.addColorStop(1, "#1a0706");
    g.fillStyle = apronGrad;
    g.beginPath(); g.moveTo(0, 680); g.lineTo(156, 796); g.lineTo(156, H); g.lineTo(0, H); g.closePath(); g.fill();
    g.strokeStyle = "#d4a853"; g.lineWidth = 2.5; g.stroke();
    g.beginPath(); g.moveTo(490, 680); g.lineTo(352, 796); g.lineTo(352, H); g.lineTo(490, H); g.closePath(); g.fill();
    g.stroke();

    g.fillStyle = "#ebd4a2"; g.font = "700 11px Georgia, serif"; g.textAlign = "left";
    g.fillText("BIG SKY 3D", 14, 795);
    g.fillStyle = "#91acc2"; g.font = "700 8.5px 'Trebuchet MS', sans-serif";
    g.fillText("BOZEMAN, MONTANA", 14, 810);

    g.fillStyle = "#ebd4a2"; g.font = "700 11px Georgia, serif"; g.textAlign = "right";
    g.fillText("SPIRAL + LOCK", 476, 795);
    g.fillStyle = "#d9924c"; g.font = "700 8.5px 'Trebuchet MS', sans-serif";
    g.fillText("MULTIBALL EDITION", 476, 810);

    // Shooter lane track
    const laneGrad = g.createLinearGradient(490, 0, 524, 0);
    laneGrad.addColorStop(0, "#0f141c"); laneGrad.addColorStop(0.5, "#222c3b"); laneGrad.addColorStop(1, "#0d1218");
    g.fillStyle = laneGrad;
    g.fillRect(490, 178, 34, 652);
    g.strokeStyle = "rgba(190, 210, 230, 0.28)";
    g.lineWidth = 1;
    for (let y = 225; y < 775; y += 30) {
      g.beginPath(); g.moveTo(495, y); g.lineTo(519, y); g.stroke();
    }

    const tex = new THREE.CanvasTexture(texCanvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return tex;
  }

  // Helper to create crisp label textures for 3D bumper caps / inserts
  function makeCapTexture(text, bgHex, rimHex = "#ffe6a8") {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const g = c.getContext("2d");
    const rad = g.createRadialGradient(100, 90, 18, 128, 128, 126);
    rad.addColorStop(0, "#ffffff");
    rad.addColorStop(0.28, bgHex);
    rad.addColorStop(1, "#090d14");
    g.fillStyle = rad;
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = rimHex;
    g.lineWidth = 14;
    g.beginPath(); g.arc(128, 128, 114, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "rgba(6, 10, 16, 0.72)";
    g.beginPath(); g.arc(128, 128, 86, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#fff6e0";
    g.font = "900 44px 'Trebuchet MS', Impact, sans-serif";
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

  // 1. Lacquered 3D Playfield Board
  const pfGeo = new THREE.BoxGeometry(W * SCALE, 0.5, H * SCALE);
  const pfMat = new THREE.MeshPhysicalMaterial({
    map: createPlayfieldTexture(),
    roughness: 0.16,
    metalness: 0.08,
    clearcoat: 0.92,
    clearcoatRoughness: 0.1,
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
  const lTrim = new THREE.Mesh(trimGeo, chromeMat);
  lTrim.position.set(-W * SCALE / 2 - 0.48, wallH - 0.72, 0);
  tableGroup.add(lTrim);
  const rTrim = new THREE.Mesh(trimGeo, chromeMat);
  rTrim.position.set(W * SCALE / 2 + 0.48, wallH - 0.72, 0);
  tableGroup.add(rTrim);

  // Front Lockbar (Brushed Gunmetal & Brass)
  const lockbar = new THREE.Mesh(new THREE.BoxGeometry(W * SCALE + 2.0, 2.2, 1.3), darkSteelMat);
  lockbar.position.set(0, 0.55, H * SCALE / 2 + 0.65);
  tableGroup.add(lockbar);
  const lockbarTop = new THREE.Mesh(new THREE.BoxGeometry(W * SCALE + 2.0, 0.24, 1.36), brassMat);
  lockbarTop.position.set(0, 1.7, H * SCALE / 2 + 0.65);
  tableGroup.add(lockbarTop);

  // 3. Illuminated 3D Pinball Backbox / Translite (rises majestically at the back!)
  function createBackglassTexture() {
    const c = document.createElement("canvas");
    c.width = 1024; c.height = 420;
    const g = c.getContext("2d");
    const bg = g.createLinearGradient(0, 0, 0, 420);
    bg.addColorStop(0, "#0b1526");
    bg.addColorStop(0.55, "#23364f");
    bg.addColorStop(0.85, "#8a4b26");
    bg.addColorStop(1, "#18120e");
    g.fillStyle = bg;
    g.fillRect(0, 0, 1024, 420);
    // Mountain skyline silhouette
    g.fillStyle = "#121b26";
    g.beginPath();
    g.moveTo(0, 420); g.lineTo(140, 240); g.lineTo(290, 310); g.lineTo(480, 185);
    g.lineTo(660, 290); g.lineTo(840, 210); g.lineTo(1024, 340); g.lineTo(1024, 420);
    g.closePath(); g.fill();
    // Glowing brass frame
    g.strokeStyle = "#e6b85c"; g.lineWidth = 10;
    g.strokeRect(18, 18, 988, 384);
    // Bold illuminated title
    g.fillStyle = "#ffe5a3";
    g.shadowColor = "#ff8c2b";
    g.shadowBlur = 24;
    g.font = "900 84px Georgia, serif";
    g.textAlign = "center";
    g.fillText("BIG SKY HUNT", 512, 175);
    g.shadowBlur = 12;
    g.fillStyle = "#62e6ff";
    g.font = "900 34px 'Trebuchet MS', sans-serif";
    g.fillText("MONTANA 3D  •  SPIRAL RAMP & MULTIBALL", 512, 248);
    g.shadowBlur = 0;
    g.fillStyle = "#e6b85c";
    g.font = "700 22px Georgia, serif";
    g.fillText("GRIZZLY BOSS  ★  TROPHY CABIN LOCK  ★  YELLOWSTONE FLY FISHING", 512, 326);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return t;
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
  for (const w of walls) {
    add3DWallSegment(w.x1, w.y1, w.x2, w.y2, 1.05, chromeMat, 0.24);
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
      color: 0xb82218,
      emissive: 0x330804,
      roughness: 0.25,
      metalness: 0.2,
      clearcoat: 0.8,
    });
    const m = new THREE.Mesh(geom, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.05;
    m.castShadow = true;
    tableGroup.add(m);
    slingMeshes.push(m);

    // Chrome corner posts
    for (const p of tri) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.3, 14), brassMat);
      post.position.set(toWX(p[0]), 0.65, toWZ(p[1]));
      tableGroup.add(post);
    }
    // Rubber face bar
    const s = slingshots[idx];
    add3DWallSegment(s.x1, s.y1, s.x2, s.y2, 0.72, rubberMat, 0.26);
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

    // Chrome base skirt
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 1.06, 0.25, 24), chromeMat);
    skirt.position.y = 0.125;
    g.add(skirt);

    // Translucent glowing LED body
    const bodyMat = new THREE.MeshStandardMaterial({
      color: b.color,
      emissive: b.color,
      emissiveIntensity: 0.55,
      roughness: 0.22,
      metalness: 0.18,
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.88, r * 0.94, 0.68, 24), bodyMat);
    body.position.y = 0.55;
    body.castShadow = true;
    g.add(body);

    // Glowing rim torus
    const rimMat = new THREE.MeshStandardMaterial({
      color: b.rim,
      emissive: b.rim,
      emissiveIntensity: 0.7,
      roughness: 0.2,
    });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.9, 0.08, 10, 28), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.86;
    g.add(rim);

    // Crisp labeled top cap (oriented right-side-up toward the player!)
    const capMat = new THREE.MeshPhysicalMaterial({
      map: makeCapTexture(b.label, b.hex),
      roughness: 0.15,
      clearcoat: 0.9,
    });
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r * 0.92, 0.12, 24), capMat);
    cap.position.y = 0.94;
    cap.rotation.y = Math.PI / 2;
    g.add(cap);

    tableGroup.add(g);
    bumperMeshes.push({ group: g, bodyMat, rimMat });
  }

  // 10. Sculpted 3D Cast-Bronze Grizzly Boss Bash Toy
  const grizzlyGroup = new THREE.Group();
  grizzlyGroup.position.set(toWX(grizzlyBoss.x), 0, toWZ(grizzlyBoss.y));
  const gR = grizzlyBoss.r * SCALE;

  const bossBase = new THREE.Mesh(new THREE.CylinderGeometry(gR, gR * 1.06, 0.45, 32), darkSteelMat);
  bossBase.position.y = 0.22;
  bossBase.castShadow = true;
  grizzlyGroup.add(bossBase);

  const bossBronzeMat = new THREE.MeshStandardMaterial({
    color: 0x6b3e1d,
    emissive: 0x1a0803,
    metalness: 0.58,
    roughness: 0.36,
  });
  // Sculpted angular 3D Grizzly head, snout, ears, fierce brows & glowing eyes!
  const gCranium = new THREE.Mesh(new THREE.DodecahedronGeometry(gR * 0.76, 1), bossBronzeMat);
  gCranium.scale.set(1.06, 0.82, 0.95);
  gCranium.position.set(0, 1.35, -0.05);
  gCranium.castShadow = true;
  grizzlyGroup.add(gCranium);

  const gSnout = new THREE.Mesh(new THREE.BoxGeometry(gR * 0.62, gR * 0.48, gR * 0.68), brassMat);
  gSnout.position.set(0, 1.24, gR * 0.52);
  gSnout.castShadow = true;
  grizzlyGroup.add(gSnout);

  const gNose = new THREE.Mesh(new THREE.BoxGeometry(gR * 0.34, gR * 0.22, gR * 0.24), darkSteelMat);
  gNose.position.set(0, 1.44, gR * 0.82);
  grizzlyGroup.add(gNose);

  const earGeo = new THREE.SphereGeometry(gR * 0.27, 14, 14);
  const gEarL = new THREE.Mesh(earGeo, bossBronzeMat); gEarL.position.set(-gR * 0.64, 1.92, -0.22);
  const gEarR = new THREE.Mesh(earGeo, bossBronzeMat); gEarR.position.set(gR * 0.64, 1.92, -0.22);
  grizzlyGroup.add(gEarL, gEarR);

  const gEyeMat = new THREE.MeshStandardMaterial({ color: 0xffd15c, emissive: 0xff4526, emissiveIntensity: 3.0 });
  const gEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), gEyeMat); gEyeL.position.set(-0.52, 1.72, 0.82);
  const gEyeR = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), gEyeMat); gEyeR.position.set(0.52, 1.72, 0.82);
  const browGeo = new THREE.BoxGeometry(0.55, 0.14, 0.18);
  const gBrowL = new THREE.Mesh(browGeo, darkSteelMat); gBrowL.position.set(-0.5, 1.94, 0.82); gBrowL.rotation.z = -0.28;
  const gBrowR = new THREE.Mesh(browGeo, darkSteelMat); gBrowR.position.set(0.5, 1.94, 0.82); gBrowR.rotation.z = 0.28;
  grizzlyGroup.add(gEyeL, gEyeR, gBrowL, gBrowR);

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
  tableGroup.add(grizzlyGroup);

  // 11. 3D Standup Targets (W-T-M & R-A-M) + M-O-N-T Rollover Inserts
  const targetMeshes = [];
  const buildTargets = (arr, color) => {
    for (const t of arr) {
      const mat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.45,
        metalness: 0.3,
        roughness: 0.25,
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.95, 0.85), mat);
      mesh.position.set(toWX(t.x), 0.48, toWZ(t.y));
      mesh.castShadow = true;
      tableGroup.add(mesh);
      targetMeshes.push({ target: t, mesh, mat, baseColor: color });
    }
  };
  buildTargets(deerTargets, 0x38d970);
  buildTargets(rightTargets, 0xffaa2b);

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
    rolloverMeshes.push({ r, mat });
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
      color: f.upper ? 0x38d9ff : 0xff6b26,
      emissive: f.upper ? 0x0b4c66 : 0x661a08,
      roughness: 0.2,
      metalness: 0.25,
      clearcoat: 0.85,
    });
    const bat = new THREE.Mesh(new THREE.BoxGeometry(lenW, 0.62, radW * 1.65), batMat);
    bat.position.set(lenW / 2, 0, 0);
    bat.castShadow = true;
    pivot.add(bat);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radW * 1.05, radW * 1.05, 0.72, 16), chromeMat);
    pivot.add(hub);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(radW * 0.78, radW * 0.78, 0.65, 16), brassMat);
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
            spawnBall();
            autoLaunchTimer = 50;
            setCallout("★ BALL SAVED! ★");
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
  function updateCamera() {
    const aspect = window.innerWidth / window.innerHeight;
    const isPortrait = aspect < 0.85;
    const isTablet = aspect >= 0.85 && aspect < 1.35;

    // Subtle dynamic ball tracking in 3D Dynamic mode
    let trackX = 0, trackZ = 0;
    if (cameraMode === 0 && balls.length > 0) {
      const b = balls[0];
      trackX = (toWX(b.x)) * 0.08;
      trackZ = (toWZ(b.y)) * 0.05;
    }

    let targetPos, lookTarget;
    if (cameraMode === 0) {
      // 3D Dynamic Modern Pinball View — frames full table from glowing Backglass down to Flippers!
      if (isPortrait) {
        targetPos = new THREE.Vector3(trackX, 46.5, 39.5 + trackZ);
        lookTarget = new THREE.Vector3(trackX * 0.35, -0.5, 1.8);
      } else if (isTablet) {
        targetPos = new THREE.Vector3(trackX, 39.0, 35.5 + trackZ);
        lookTarget = new THREE.Vector3(trackX * 0.35, 0.2, 1.2);
      } else {
        // Modern Laptop Widescreen (dramatic Stern / Pinball FX angle showing Backglass + Full Table + Flippers!)
        targetPos = new THREE.Vector3(trackX, 35.5, 33.5 + trackZ);
        lookTarget = new THREE.Vector3(trackX * 0.35, 0.6, 1.0);
      }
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
    });

    // Sync 3D Grizzly Boss
    const gShake = grizzlyBoss.shake > 0 ? (Math.random() - 0.5) * 0.32 : 0;
    grizzlyGroup.position.set(toWX(grizzlyBoss.x) + gShake, 0, toWZ(grizzlyBoss.y));
    gEyeMat.emissiveIntensity = grizzlyBoss.flash > 0 ? 5.0 : 1.8 + Math.sin(frameCount * 0.08) * 0.4;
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
      slingMeshes[i].material.emissiveIntensity = s.flash > 0 ? 2.2 : 0.35;
    });
    for (const tm of targetMeshes) {
      tm.mat.emissiveIntensity = tm.target.flash > 0 ? 2.8 : (tm.target.hit ? 1.5 : 0.45);
    }
    for (const rm of rolloverMeshes) {
      rm.mat.emissiveIntensity = rm.r.lit ? 2.2 : 0.22;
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
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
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
