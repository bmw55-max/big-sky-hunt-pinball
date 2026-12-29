(() => {
  "use strict";

  const canvas = document.getElementById("pinball-canvas");
  const ctx = canvas.getContext("2d");
  const W = canvas.width;   // 540
  const H = canvas.height;  // 860

  // HUD elements
  const scoreEl = document.getElementById("score-display");
  const highScoreEl = document.getElementById("highscore-display");
  const ballEl = document.getElementById("ball-display");
  const multEl = document.getElementById("mult-display");
  const calloutEl = document.getElementById("callout-text");
  const tiltOverlay = document.getElementById("tilt-overlay");
  const gameOverOverlay = document.getElementById("gameover-overlay");
  const finalScoreEl = document.getElementById("final-score");
  const finalTrophiesEl = document.getElementById("final-trophies");
  const finalFishEl = document.getElementById("final-fish");
  const finalLoopsEl = document.getElementById("final-loops");
  const finalBestEl = document.getElementById("final-best");
  const playAgainBtn = document.getElementById("play-again-btn");
  const muteBtn = document.getElementById("btn-mute");
  const newBtn = document.getElementById("btn-new");
  const leftBtn = document.getElementById("btn-left");
  const rightBtn = document.getElementById("btn-right");
  const plungerBtn = document.getElementById("btn-plunger");
  const mLeftBtn = document.getElementById("m-left");
  const mRightBtn = document.getElementById("m-right");
  const mPlungerBtn = document.getElementById("m-plunger");
  const mNudgeBtn = document.getElementById("m-nudge");
  const mMuteBtn = document.getElementById("m-mute");
  const mNewBtn = document.getElementById("m-new");

  // Puzzle HUD elements
  const puzzleEls = {
    deer: { card: document.getElementById("puzzle-deer"), status: document.getElementById("status-deer"), fill: document.getElementById("fill-deer") },
    elk:  { card: document.getElementById("puzzle-elk"),  status: document.getElementById("status-elk"),  fill: document.getElementById("fill-elk") },
    bear: { card: document.getElementById("puzzle-bear"), status: document.getElementById("status-bear"), fill: document.getElementById("fill-bear") },
    fish: { card: document.getElementById("puzzle-fish"), status: document.getElementById("status-fish"), fill: document.getElementById("fill-fish") },
    grand:{ card: document.getElementById("puzzle-grand"),status: document.getElementById("status-grand"),fill: document.getElementById("fill-grand") },
  };

  const sound = new window.PinballSound();

  // Physics constants
  const GRAVITY = 0.235;
  const BALL_R = 10;
  const SUBSTEPS = 8;
  const MAX_SPEED = 24;
  const SHOOTER_X = 508;

  // Game State
  let score = 0;
  let highScore = Number(localStorage.getItem("bigsky_deluxe_highscore") || 0);
  let ballNum = 1;
  let maxBalls = 3;
  let extraBallAwarded = false;
  let multiplier = 1;
  let loopsRidden = 0;
  let fishCaught = 0;
  let gameOver = false;
  let tilted = false;
  let tiltWarnings = 0;
  let tiltCooldown = 0;
  let shakeTime = 0;
  let shakeX = 0;
  let shakeY = 0;
  let ballSaveTimer = 0;
  let calloutTimer = 0;
  let frameCount = 0;

  // 5 Interactive Hunting & Fishing Puzzles State
  const puzzles = {
    deerStep: 0,       // 0 -> W, 1 -> T, 2 -> M, 3 -> beaten!
    deerBeaten: false,
    elkComboTimer: 0,  // frames remaining after riding 360° loop
    elkBeaten: false,
    bearHits: 0,       // 0..5 hits on center Grizzly Boss
    bearBeaten: false,
    fishStep: 0,       // 0 -> Cast, 1 -> Fish On!, 2 -> Landed Trout!
    fishBeaten: false,
    grandActive: false,
    grandTimer: 0,
    grandBeaten: false,
  };

  // Yellowstone River Fly Fishing Hole (rollover zone right on the river!)
  const fishingSpot = {
    x: 254,
    y: 472,
    r: 26,
    cooldown: 0,
    splashTimer: 0,
    jumpTimer: 0,
  };

  const input = { left: false, right: false, plunger: false };
  const plunger = { charge: 0, charging: false, recoil: 0 };

  let balls = [];
  const particles = [];
  const popups = [];

  // Playfield Walls
  const walls = [];
  function addPolyline(pts, restitution = 0.55) {
    for (let i = 0; i < pts.length - 1; i++) {
      walls.push({
        x1: pts[i][0], y1: pts[i][1],
        x2: pts[i + 1][0], y2: pts[i + 1][1],
        restitution, isSlingshot: false, side: null, flash: 0,
      });
    }
  }

  // Smooth Top Arch from (18, 165) to (524, 165)
  const archPts = [];
  const archCx = 271;
  const archCy = 165;
  const archRx = 253;
  const archRy = 148;
  for (let i = 0; i <= 30; i++) {
    const a = Math.PI + (Math.PI * i) / 30;
    archPts.push([archCx + Math.cos(a) * archRx, archCy + Math.sin(a) * archRy]);
  }
  addPolyline(archPts, 0.45);

  // Outer left wall -> lower apron drain (50px clearance below left flipper pivot so outlane NEVER wedges!)
  addPolyline([
    [18, 165],
    [18, 668],
    [156, 796],
    [156, 870],
  ], 0.5);

  // Outer right wall (shooter lane)
  addPolyline([
    [524, 165],
    [524, 830],
    [490, 830],
  ], 0.45);

  // Shooter lane inner wall
  addPolyline([
    [490, 830],
    [490, 178],
  ], 0.5);

  // Right lower apron -> drain (50px clearance below right flipper pivot!)
  addPolyline([
    [490, 668],
    [352, 796],
    [352, 870],
  ], 0.5);

  // Left inlane guide (feeds seamlessly onto top of left flipper)
  addPolyline([
    [60, 585],
    [60, 662],
    [156, 736],
  ], 0.45);

  // Right inlane guide (feeds seamlessly onto top of right flipper)
  addPolyline([
    [448, 585],
    [448, 662],
    [352, 736],
  ], 0.45);

  // Upper-left inward deflector rail (sends fast arch shots straight into the middle!)
  addPolyline([
    [18, 165],
    [68, 215],
  ], 0.85);

  // Lower-side rubber deflectors above outlanes (keeps wall-hugging balls in play!)
  addPolyline([
    [18, 535],
    [48, 565],
  ], 0.8);
  addPolyline([
    [490, 535],
    [460, 565],
  ], 0.8);

  // Left & Right Neon Slingshots
  const leftSlingPts = [[98, 560], [164, 662], [98, 646], [98, 560]];
  walls.push({ x1: 98, y1: 560, x2: 164, y2: 662, restitution: 1.38, isSlingshot: true, side: "left", flash: 0 });
  walls.push({ x1: 164, y1: 662, x2: 98, y2: 646, restitution: 0.6, isSlingshot: false, side: null, flash: 0 });
  walls.push({ x1: 98, y1: 646, x2: 98, y2: 560, restitution: 0.6, isSlingshot: false, side: null, flash: 0 });

  const rightSlingPts = [[410, 560], [344, 662], [410, 646], [410, 560]];
  walls.push({ x1: 410, y1: 560, x2: 344, y2: 662, restitution: 1.38, isSlingshot: true, side: "right", flash: 0 });
  walls.push({ x1: 344, y1: 662, x2: 410, y2: 646, restitution: 0.6, isSlingshot: false, side: null, flash: 0 });
  walls.push({ x1: 410, y1: 646, x2: 410, y2: 560, restitution: 0.6, isSlingshot: false, side: null, flash: 0 });

  // Top M-O-N-T Rollover lane divider fins
  [185, 250, 315].forEach((x) => {
    walls.push({ x1: x, y1: 60, x2: x, y2: 112, restitution: 0.55, isSlingshot: false, flash: 0 });
  });

  // One-way gate at top of shooter lane
  const oneWayGate = { x: 490, y1: 80, y2: 178 };

  // Rollover lanes (M-O-N-T)
  const rollovers = [
    { x: 152, y: 88, r: 15, label: "M", lit: false, cooldown: 0 },
    { x: 217, y: 88, r: 15, label: "O", lit: false, cooldown: 0 },
    { x: 282, y: 88, r: 15, label: "N", lit: false, cooldown: 0 },
    { x: 347, y: 88, r: 15, label: "T", lit: false, cooldown: 0 },
  ];

  // Centerpiece Giant 3D Grizzly Boss Bash Toy!
  const grizzlyBoss = {
    x: 254,
    y: 238,
    r: 44,
    flash: 0,
    shake: 0,
  };

  // 7 High-Energy Montana Pop Bumpers (generous 40px+ clearance, zero stuck-ball risk)
  const bumpers = [
    { x: 196, y: 152, r: 20, points: 300, label: "FISH",  color: "#1a6f8a", rim: "#bcefff", flash: 0, pitch: 0 },
    { x: 312, y: 152, r: 20, points: 300, label: "BASS",  color: "#227866", rim: "#bff5e6", flash: 0, pitch: 1 },
    { x: 155, y: 318, r: 23, points: 250, label: "BUCK",  color: "#c95a1a", rim: "#ffe17d", flash: 0, pitch: 2 },
    { x: 353, y: 318, r: 23, points: 250, label: "ELK",   color: "#1f7db8", rim: "#b5f4ff", flash: 0, pitch: 3 },
    { x: 254, y: 365, r: 25, points: 350, label: "CAMP",  color: "#b82834", rim: "#ffd27d", flash: 0, pitch: 4 },
    { x: 156, y: 406, r: 20, points: 300, label: "MOOSE", color: "#2d7d46", rim: "#c4f5d2", flash: 0, pitch: 5 },
    { x: 352, y: 406, r: 20, points: 300, label: "TROUT", color: "#1c808c", rim: "#bff4fa", flash: 0, pitch: 6 },
  ];

  // Puzzle 1: Left Whitetail Deer Sequence Targets (W -> T -> M) — 30px clear gaps between targets!
  const deerTargets = [
    { x: 74, y: 368, r: 12, label: "W", hit: false, flash: 0 },
    { x: 74, y: 422, r: 12, label: "T", hit: false, flash: 0 },
    { x: 74, y: 476, r: 12, label: "M", hit: false, flash: 0 },
  ];

  // Right Bonus Standup Targets (R-A-M) — 30px clear gaps between targets!
  const rightTargets = [
    { x: 432, y: 368, r: 12, label: "R", flash: 0 },
    { x: 432, y: 422, r: 12, label: "A", flash: 0 },
    { x: 432, y: 476, r: 12, label: "M", flash: 0 },
  ];

  // 360° BIG SKY LOOP-DE-LOOP RAMP (Left Entrance)
  const leftLoopGate = { x: 108, y: 278, r: 24, flash: 0 };
  const loopWireExit = [
    { x: 72, y: 222 },
    { x: 42, y: 262 },
    { x: 30, y: 330 },
    { x: 30, y: 495 },
    { x: 44, y: 552 },
    { x: 64, y: 582 },
  ];

  // Right YELLOWSTONE ELK RAMP (Smooth Sweeping Elevated Chrome Wireform)
  const rightRampGate = { x: 404, y: 278, r: 24, flash: 0 };
  const rightRampPath = [
    { x: 404, y: 278 },
    { x: 416, y: 205 },
    { x: 432, y: 158 },
    { x: 454, y: 144 },
    { x: 472, y: 162 },
    { x: 478, y: 215 },
    { x: 478, y: 495 },
    { x: 464, y: 552 },
    { x: 444, y: 582 },
  ];

  // Flippers
  const flippers = [
    {
      side: "left",
      x: 156,
      y: 746,
      len: 84,
      radius: 9.5,
      restAngle: 0.45,
      activeAngle: -0.58,
      angle: 0.45,
      prevAngle: 0.45,
      angVel: 0,
    },
    {
      side: "right",
      x: 352,
      y: 746,
      len: 84,
      radius: 9.5,
      restAngle: Math.PI - 0.45,
      activeAngle: Math.PI + 0.58,
      angle: Math.PI - 0.45,
      prevAngle: Math.PI - 0.45,
      angVel: 0,
    },
  ];

  // =========================================================================
  // STERN-INSPIRED FULL-COLOR ILLUSTRATED MONTANA PLAYFIELD ARTWORK
  // =========================================================================
  const bgCanvas = document.createElement("canvas");
  bgCanvas.width = W;
  bgCanvas.height = H;
  const bgCtx = bgCanvas.getContext("2d");

  function renderStaticPlayfield() {
    const g = bgCtx;

    // 1. Realistic Montana Dusk-to-Timberline atmospheric backdrop
    const skyGrad = g.createLinearGradient(0, 0, 0, H);
    skyGrad.addColorStop(0.00, "#0b131f"); // Deep alpine twilight
    skyGrad.addColorStop(0.18, "#162436"); // Steel mountain dusk
    skyGrad.addColorStop(0.31, "#3b3e4f"); // Misty ridge haze
    skyGrad.addColorStop(0.39, "#7d553a"); // Natural alpenglow horizon
    skyGrad.addColorStop(0.45, "#2b3830"); // Sub-alpine foothills
    skyGrad.addColorStop(0.72, "#15211c"); // Deep Douglas fir forest
    skyGrad.addColorStop(1.00, "#0b1014"); // Dark gunmetal apron shadow
    g.fillStyle = skyGrad;
    g.fillRect(0, 0, W, H);

    // Subtle brushed playfield grain / spotlight vignette
    const vig = g.createRadialGradient(254, 340, 40, 254, 420, 480);
    vig.addColorStop(0, "rgba(255, 224, 175, 0.08)");
    vig.addColorStop(0.65, "rgba(10, 16, 22, 0.05)");
    vig.addColorStop(1, "rgba(4, 7, 11, 0.42)");
    g.fillStyle = vig;
    g.fillRect(0, 0, W, H);

    // 2. Layered Realistic Rocky Mountain Ridges (3 atmospheric depth planes)
    // Far misty peaks
    g.fillStyle = "#263242";
    g.beginPath();
    g.moveTo(18, 425);
    g.lineTo(58, 338); g.lineTo(86, 355); g.lineTo(132, 304);
    g.lineTo(176, 346); g.lineTo(228, 282); g.lineTo(268, 326);
    g.lineTo(318, 294); g.lineTo(364, 340); g.lineTo(412, 298);
    g.lineTo(458, 345); g.lineTo(490, 368); g.lineTo(490, 435);
    g.closePath();
    g.fill();

    // Mid-range granite peaks with subtle alpenglow ridge lighting
    const midMtn = g.createLinearGradient(0, 295, 0, 455);
    midMtn.addColorStop(0, "#354152");
    midMtn.addColorStop(1, "#1a2430");
    g.fillStyle = midMtn;
    g.beginPath();
    g.moveTo(18, 455);
    g.lineTo(74, 354); g.lineTo(106, 336); g.lineTo(154, 392);
    g.lineTo(206, 356); g.lineTo(254, 314); g.lineTo(298, 362);
    g.lineTo(346, 384); g.lineTo(412, 326); g.lineTo(456, 378);
    g.lineTo(490, 455);
    g.closePath();
    g.fill();

    // Shaded glacial snowfields & rocky ridge facets (muted natural ivory & slate)
    const drawFacetedPeak = (px, py, w, h) => {
      g.fillStyle = "rgba(232, 224, 210, 0.72)";
      g.beginPath();
      g.moveTo(px, py);
      g.lineTo(px + w * 0.48, py + h);
      g.lineTo(px + w * 0.14, py + h * 0.76);
      g.lineTo(px - w * 0.04, py + h * 0.56);
      g.closePath();
      g.fill();
      g.fillStyle = "rgba(116, 140, 166, 0.42)";
      g.beginPath();
      g.moveTo(px, py);
      g.lineTo(px - w * 0.46, py + h * 0.92);
      g.lineTo(px - w * 0.14, py + h * 0.68);
      g.lineTo(px - w * 0.04, py + h * 0.56);
      g.closePath();
      g.fill();
    };
    drawFacetedPeak(106, 336, 56, 44);
    drawFacetedPeak(254, 314, 74, 52);
    drawFacetedPeak(412, 326, 62, 46);

    // 3. Realistic Jagged Spruce/Fir Timberline Silhouette along the foothills
    g.fillStyle = "#0e1915";
    g.beginPath();
    g.moveTo(18, 495);
    for (let tx = 18; tx <= 490; tx += 11) {
      const h1 = 18 + Math.sin(tx * 0.17) * 9 + Math.cos(tx * 0.41) * 7;
      g.lineTo(tx + 4, 466 - h1);
      g.lineTo(tx + 8, 466 - h1 * 0.45);
      g.lineTo(tx + 11, 468);
    }
    g.lineTo(490, 515);
    g.lineTo(18, 515);
    g.closePath();
    g.fill();

    // 4. Natural Glacial-Slate Yellowstone River with stony banks
    g.save();
    g.beginPath();
    g.moveTo(254, 425);
    g.bezierCurveTo(180, 470, 340, 520, 254, 600);
    g.bezierCurveTo(195, 650, 280, 700, 254, 755);
    g.lineWidth = 52;
    g.strokeStyle = "rgba(110, 98, 82, 0.42)"; // Natural river cobble bank
    g.stroke();
    g.lineWidth = 40;
    const riverGrad = g.createLinearGradient(180, 420, 320, 740);
    riverGrad.addColorStop(0, "#245d75");
    riverGrad.addColorStop(0.5, "#1b4a61");
    riverGrad.addColorStop(1, "#103042");
    g.strokeStyle = riverGrad;
    g.stroke();
    // Subtle natural water current sheen
    g.lineWidth = 2;
    g.strokeStyle = "rgba(195, 228, 240, 0.28)";
    g.setLineDash([18, 22]);
    g.stroke();
    g.restore();

    // 5. Brushed-Gunmetal & Weathered-Brass Center Plaque: "MONTANA • BIG SKY HUNT"
    g.save();
    g.translate(254, 530);
    const badgeGrad = g.createLinearGradient(-95, -48, 95, 48);
    badgeGrad.addColorStop(0, "#232a33");
    badgeGrad.addColorStop(0.5, "#141920");
    badgeGrad.addColorStop(1, "#241b16");
    g.fillStyle = badgeGrad;
    g.strokeStyle = "#c8a055";
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(-86, -42);
    g.lineTo(88, -38);
    g.lineTo(84, 40);
    g.lineTo(-34, 38);
    g.lineTo(-56, 46);
    g.lineTo(-80, 24);
    g.lineTo(-92, -4);
    g.closePath();
    g.fill();
    g.stroke();

    // Inner engraved bevel line
    g.strokeStyle = "rgba(218, 182, 108, 0.35)";
    g.lineWidth = 1;
    g.stroke();

    g.fillStyle = "#9fb3c4";
    g.font = "700 9px Georgia, serif";
    g.textAlign = "center";
    g.fillText("EST. 1978  •  TREASURE STATE", 2, -22);
    g.fillStyle = "#e6cfa0";
    g.font = "900 21px Georgia, 'Times New Roman', serif";
    g.fillText("MONTANA", 2, 3);
    g.fillStyle = "#c98344";
    g.font = "700 10.5px 'Trebuchet MS', sans-serif";
    g.fillText("BIG SKY HUNT & FISH", 2, 21);
    g.restore();

    // 6. Sculpted Antique-Brass Wildlife Relief Medallions (Non-Cartoon!)
    drawDeerPortrait(g, 134, 466);
    drawElkPortrait(g, 376, 466);

    // 7. Brushed Crimson-Enamel & Antique-Brass Lower Apron
    g.save();
    const apronGrad = g.createLinearGradient(0, 700, 0, H);
    apronGrad.addColorStop(0, "#5e1914");
    apronGrad.addColorStop(0.5, "#3d100d");
    apronGrad.addColorStop(1, "#1e0807");
    g.fillStyle = apronGrad;
    g.beginPath();
    g.moveTo(0, 680);
    g.lineTo(156, 796);
    g.lineTo(156, H);
    g.lineTo(0, H);
    g.closePath();
    g.fill();
    g.strokeStyle = "#c8a055";
    g.lineWidth = 2.5;
    g.stroke();

    g.beginPath();
    g.moveTo(490, 680);
    g.lineTo(352, 796);
    g.lineTo(352, H);
    g.lineTo(490, H);
    g.closePath();
    g.fill();
    g.stroke();

    g.fillStyle = "#e0c896";
    g.font = "700 10.5px Georgia, serif";
    g.textAlign = "left";
    g.fillText("BIG SKY", 14, 795);
    g.fillStyle = "#8ea3b5";
    g.font = "700 8.5px 'Trebuchet MS', sans-serif";
    g.fillText("BOZEMAN, MT", 14, 809);

    g.fillStyle = "#e0c896";
    g.font = "700 10.5px Georgia, serif";
    g.textAlign = "right";
    g.fillText("COLLECTOR", 476, 795);
    g.fillStyle = "#c98344";
    g.font = "700 8.5px 'Trebuchet MS', sans-serif";
    g.fillText("360° LOOP", 476, 809);
    g.restore();

    // 8. Shooter Lane brushed-steel track
    const laneGrad = g.createLinearGradient(490, 0, 524, 0);
    laneGrad.addColorStop(0, "#10161e");
    laneGrad.addColorStop(0.5, "#1e2733");
    laneGrad.addColorStop(1, "#0d1218");
    g.fillStyle = laneGrad;
    g.fillRect(490, 178, 34, 652);
    g.strokeStyle = "rgba(180, 195, 210, 0.25)";
    g.lineWidth = 1;
    for (let y = 230; y < 770; y += 32) {
      g.beginPath();
      g.moveTo(495, y);
      g.lineTo(519, y);
      g.stroke();
    }
  }

  // Sculpted Antique-Brass Whitetail Buck Relief Medallion
  function drawDeerPortrait(g, x, y) {
    g.save();
    g.translate(x, y);
    const grad = g.createRadialGradient(-8, -8, 4, 0, 0, 32);
    grad.addColorStop(0, "#24382c");
    grad.addColorStop(1, "#0d1712");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, 31, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 2.5;
    g.strokeStyle = "#c8a055";
    g.stroke();
    g.beginPath();
    g.arc(0, 0, 27, 0, Math.PI * 2);
    g.lineWidth = 0.8;
    g.strokeStyle = "rgba(215, 180, 110, 0.45)";
    g.stroke();

    // Realistic bronze-gold Whitetail Buck silhouette & multi-point rack
    g.strokeStyle = "#e3c98d";
    g.lineWidth = 2.2;
    g.lineCap = "round";
    g.beginPath();
    // Left beam & tines
    g.moveTo(-4, -8); g.bezierCurveTo(-18, -11, -22, -20, -13, -25);
    g.moveTo(-11, -13); g.lineTo(-10, -22);
    g.moveTo(-16, -17); g.lineTo(-15, -24);
    // Right beam & tines
    g.moveTo(4, -8); g.bezierCurveTo(18, -11, 22, -20, 13, -25);
    g.moveTo(11, -13); g.lineTo(10, -22);
    g.moveTo(16, -17); g.lineTo(15, -24);
    g.stroke();

    // Sculpted bronze neck & head silhouette
    const bronze = g.createLinearGradient(-12, -10, 12, 18);
    bronze.addColorStop(0, "#d9b778");
    bronze.addColorStop(0.55, "#9c753d");
    bronze.addColorStop(1, "#5c401c");
    g.fillStyle = bronze;
    g.beginPath();
    g.moveTo(-11, 18);
    g.quadraticCurveTo(-9, 6, -7, -2);
    g.lineTo(-13, -6); g.lineTo(-6, -8); // left ear
    g.quadraticCurveTo(0, -11, 6, -8);
    g.lineTo(13, -6); g.lineTo(7, -2);   // right ear
    g.quadraticCurveTo(9, 6, 11, 18);
    g.closePath();
    g.fill();
    // Angular muzzle highlight
    g.fillStyle = "#e8d2a2";
    g.beginPath();
    g.moveTo(-4, 0); g.lineTo(4, 0); g.lineTo(3, 10); g.lineTo(0, 13); g.lineTo(-3, 10);
    g.closePath();
    g.fill();

    // Engraved plate
    g.fillStyle = "#10151b";
    g.fillRect(-26, 18, 52, 12);
    g.strokeStyle = "#c8a055";
    g.lineWidth = 1.2;
    g.strokeRect(-26, 18, 52, 12);
    g.fillStyle = "#e6cfa0";
    g.font = "700 7.5px Georgia, serif";
    g.textAlign = "center";
    g.fillText("WHITETAIL", 0, 26.5);
    g.restore();
  }

  // Sculpted Antique-Brass 6x6 Bull Elk Relief Medallion
  function drawElkPortrait(g, x, y) {
    g.save();
    g.translate(x, y);
    const grad = g.createRadialGradient(-8, -8, 4, 0, 0, 32);
    grad.addColorStop(0, "#3b281c");
    grad.addColorStop(1, "#140e0a");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, 31, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 2.5;
    g.strokeStyle = "#c8a055";
    g.stroke();
    g.beginPath();
    g.arc(0, 0, 27, 0, Math.PI * 2);
    g.lineWidth = 0.8;
    g.strokeStyle = "rgba(215, 180, 110, 0.45)";
    g.stroke();

    // Sweeping 6x6 Bull Elk ivory-bronze rack
    g.strokeStyle = "#e6cfa0";
    g.lineWidth = 2.1;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(-3, -8); g.bezierCurveTo(-16, -12, -25, -18, -21, -26);
    g.moveTo(-10, -12); g.lineTo(-9, -21);
    g.moveTo(-16, -15); g.lineTo(-14, -24);
    g.moveTo(-21, -19); g.lineTo(-17, -26);
    g.moveTo(3, -8); g.bezierCurveTo(16, -12, 25, -18, 21, -26);
    g.moveTo(10, -12); g.lineTo(9, -21);
    g.moveTo(16, -15); g.lineTo(14, -24);
    g.moveTo(21, -19); g.lineTo(17, -26);
    g.stroke();

    // Sculpted shaggy elk bust silhouette
    const bronze = g.createLinearGradient(-14, -10, 14, 18);
    bronze.addColorStop(0, "#d4b072");
    bronze.addColorStop(0.55, "#875f30");
    bronze.addColorStop(1, "#452d14");
    g.fillStyle = bronze;
    g.beginPath();
    g.moveTo(-15, 18);
    g.quadraticCurveTo(-14, 4, -7, -2);
    g.lineTo(-12, -5); g.lineTo(-6, -8);
    g.quadraticCurveTo(0, -10, 6, -8);
    g.lineTo(12, -5); g.lineTo(7, -2);
    g.quadraticCurveTo(14, 4, 15, 18);
    g.closePath();
    g.fill();
    g.fillStyle = "#e3c998";
    g.beginPath();
    g.moveTo(-3.5, -1); g.lineTo(3.5, -1); g.lineTo(2.5, 9); g.lineTo(0, 12); g.lineTo(-2.5, 9);
    g.closePath();
    g.fill();

    g.fillStyle = "#10151b";
    g.fillRect(-26, 18, 52, 12);
    g.strokeStyle = "#c8a055";
    g.lineWidth = 1.2;
    g.strokeRect(-26, 18, 52, 12);
    g.fillStyle = "#e6cfa0";
    g.font = "700 7.5px Georgia, serif";
    g.textAlign = "center";
    g.fillText("BULL ELK", 0, 26.5);
    g.restore();
  }

  // Sculpted Cast-Bronze & Brushed-Steel Grizzly Boss Bash Toy (Realistic, Non-Cartoon!)
  function drawGrizzlyBoss() {
    const b = grizzlyBoss;
    const hitShake = b.shake > 0 ? (Math.random() - 0.5) * 7 : 0;
    const lit = b.flash > 0;
    const defeated = puzzles.bearBeaten;

    ctx.save();
    ctx.translate(b.x + hitShake, b.y);

    // 5-segment recessed LED Boss Hit Ring
    const segs = 5;
    for (let i = 0; i < segs; i++) {
      const a0 = -Math.PI * 0.85 + (i * Math.PI * 1.7) / segs;
      const a1 = a0 + (Math.PI * 1.7) / segs - 0.08;
      ctx.beginPath();
      ctx.arc(0, 0, b.r + 7, a0, a1);
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      if (i < puzzles.bearHits) {
        ctx.strokeStyle = defeated ? "#3df57a" : "#e03e2d";
        ctx.shadowColor = defeated ? "#3df57a" : "#e03e2d";
        ctx.shadowBlur = 9;
      } else {
        ctx.strokeStyle = "rgba(200, 175, 130, 0.22)";
        ctx.shadowBlur = 0;
      }
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    // Deep cast shadow
    ctx.fillStyle = "rgba(0,0,0,0.62)";
    ctx.beginPath();
    ctx.arc(3, 6, b.r, 0, Math.PI * 2);
    ctx.fill();

    // Brushed gunmetal & aged bronze medallion base
    const shieldGrad = ctx.createRadialGradient(-12, -14, 6, 0, 0, b.r);
    shieldGrad.addColorStop(0, lit ? "#8c3b24" : "#3b2c22");
    shieldGrad.addColorStop(0.7, lit ? "#541a10" : "#1f1814");
    shieldGrad.addColorStop(1, "#0d0a09");
    ctx.fillStyle = shieldGrad;
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = lit ? "#ffe0a3" : "#c8a055";
    ctx.stroke();

    // Inner engraved bevel ring
    ctx.beginPath();
    ctx.arc(0, 0, b.r - 5, 0, Math.PI * 2);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(210, 175, 110, 0.35)";
    ctx.stroke();

    // Sculpted Angular Grizzly Head Relief (cast bronze silhouette, not cartoon!)
    const bronzeHead = ctx.createLinearGradient(-22, -26, 22, 22);
    bronzeHead.addColorStop(0, lit ? "#f5c282" : "#cfa86e");
    bronzeHead.addColorStop(0.5, lit ? "#b8612c" : "#805832");
    bronzeHead.addColorStop(1, "#3b2412");
    ctx.fillStyle = bronzeHead;
    ctx.beginPath();
    // Broad realistic grizzly cranium, small tufted ears, angular cheekbones & heavy ruff
    ctx.moveTo(0, -28);
    ctx.lineTo(13, -27);
    ctx.lineTo(20, -31); ctx.lineTo(26, -24); ctx.lineTo(23, -17); // right ear
    ctx.lineTo(31, -4); ctx.lineTo(27, 10); ctx.lineTo(17, 18);
    ctx.lineTo(9, 23); ctx.lineTo(-9, 23);
    ctx.lineTo(-17, 18); ctx.lineTo(-27, 10); ctx.lineTo(-31, -4);
    ctx.lineTo(-23, -17); ctx.lineTo(-26, -24); ctx.lineTo(-20, -31); ctx.lineTo(-13, -27); // left ear
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#241409";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Chiseled brow shadow & bridge of snout
    ctx.fillStyle = "rgba(22, 12, 6, 0.55)";
    ctx.beginPath();
    ctx.moveTo(-20, -13); ctx.lineTo(-6, -8); ctx.lineTo(0, -11);
    ctx.lineTo(6, -8); ctx.lineTo(20, -13);
    ctx.lineTo(16, -4); ctx.lineTo(0, -6); ctx.lineTo(-16, -4);
    ctx.closePath();
    ctx.fill();

    // Sculpted bronze snout ridge
    ctx.fillStyle = lit ? "#f2cfa0" : "#bfa070";
    ctx.beginPath();
    ctx.moveTo(-6, -6); ctx.lineTo(6, -6);
    ctx.lineTo(11, 8); ctx.lineTo(6, 16); ctx.lineTo(-6, 16); ctx.lineTo(-11, 8);
    ctx.closePath();
    ctx.fill();

    // Dark sculpted nose & snarling jaw cleft
    ctx.fillStyle = "#170e09";
    ctx.beginPath();
    ctx.moveTo(-7, 2); ctx.lineTo(7, 2); ctx.lineTo(4, 8); ctx.lineTo(0, 10); ctx.lineTo(-4, 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#170e09";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 10); ctx.lineTo(0, 14);
    ctx.moveTo(-9, 15); ctx.quadraticCurveTo(0, 12, 9, 15);
    ctx.stroke();

    // Deep-set fierce amber/crimson slits (understated, realistic!)
    const eyeColor = lit ? "#ff453a" : (defeated ? "#3df57a" : "#e8a84a");
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.moveTo(-15, -9); ctx.lineTo(-8, -7); ctx.lineTo(-12, -5.5); ctx.closePath();
    ctx.moveTo(15, -9); ctx.lineTo(8, -7); ctx.lineTo(12, -5.5); ctx.closePath();
    ctx.fill();

    // Engraved dark-steel nameplate
    ctx.fillStyle = "#14100e";
    ctx.strokeStyle = "#c8a055";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-34, 24, 68, 15, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e8d2a2";
    ctx.font = "700 8px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(defeated ? "GRIZZLY DOWN" : `GRIZZLY ${puzzles.bearHits}/5`, 0, 34);

    ctx.restore();
  }

  function gRadial(c, x0, y0, r0, x1, y1, r1, c0, c1) {
    const gr = c.createRadialGradient(x0, y0, r0, x1, y1, r1);
    gr.addColorStop(0, c0);
    gr.addColorStop(1, c1);
    return gr;
  }

  // Draw Elevated Chrome Double-Wireform Habitrails & the 360° BIG SKY LOOP-DE-LOOP!
  function drawChromeWireforms() {
    const drawDoubleRail = (pts, glowColor) => {
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Cast drop shadow onto playfield below
      ctx.beginPath();
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x + 8, p.y + 10) : ctx.lineTo(p.x + 8, p.y + 10)));
      ctx.strokeStyle = "rgba(0, 0, 0, 0.45)";
      ctx.lineWidth = 18;
      ctx.stroke();

      // Translucent neon acrylic ramp bed
      ctx.beginPath();
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 16;
      ctx.stroke();

      // Outer chrome steel rails (parallel double-wire look)
      ctx.strokeStyle = "#d9e4f5";
      ctx.lineWidth = 18;
      ctx.stroke();
      ctx.strokeStyle = "#182436";
      ctx.lineWidth = 12;
      ctx.stroke();
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.65)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    };

    // Left Wireform return rail from the 360° Loop-de-Loop
    drawDoubleRail(loopWireExit, "rgba(42, 232, 255, 0.32)");

    // Right Yellowstone Elk Wireform Ramp
    drawDoubleRail(rightRampPath, "rgba(255, 174, 43, 0.34)");

    // THE 360° BIG SKY LOOP-DE-LOOP RING (Upper-Left Centerpiece!)
    const lcx = 106;
    const lcy = 172;
    const lr = 54;
    ctx.save();
    // Cast shadow
    ctx.beginPath();
    ctx.arc(lcx + 8, lcy + 10, lr, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(0, 0, 0, 0.45)";
    ctx.lineWidth = 18;
    ctx.stroke();

    // Glowing cyan corkscrew track ring
    const loopPulse = 0.55 + 0.45 * Math.sin(frameCount * 0.12);
    ctx.beginPath();
    ctx.arc(lcx, lcy, lr, 0, Math.PI * 2);
    ctx.strokeStyle = "#dce8fa";
    ctx.lineWidth = 18;
    ctx.stroke();
    ctx.strokeStyle = `rgba(14, 165, 233, ${0.4 + loopPulse * 0.35})`;
    ctx.lineWidth = 12;
    ctx.stroke();
    // Inner chrome highlight
    ctx.beginPath();
    ctx.arc(lcx, lcy, lr - 7, 0, Math.PI * 2);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(lcx, lcy, lr + 7, 0, Math.PI * 2);
    ctx.strokeStyle = "#b8d4f5";
    ctx.lineWidth = 2;
    ctx.stroke();

    // "360° LOOP" neon badge at center of loop
    ctx.fillStyle = "rgba(8, 18, 34, 0.85)";
    ctx.beginPath();
    ctx.arc(lcx, lcy, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#2ae8ff";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#2ae8ff";
    ctx.font = "900 11px Impact, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("360°", lcx, lcy - 2);
    ctx.fillStyle = "#ffe89e";
    ctx.font = "900 9px 'Trebuchet MS', sans-serif";
    ctx.fillText("BIG SKY", lcx, lcy + 9);
    ctx.fillText("LOOP", lcx, lcy + 19);
    ctx.restore();
  }

  // Draw Blinking Arcade Chevron Shot Arrows on Playfield
  function drawChevronLane(x, y, angle, color, active) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    for (let i = 0; i < 3; i++) {
      const phase = (Math.floor(frameCount / 10) + i) % 3 === 0;
      const lit = active && phase;
      const cy = i * 16 - 16;
      ctx.beginPath();
      ctx.moveTo(0, cy - 8);
      ctx.lineTo(11, cy + 5);
      ctx.lineTo(0, cy + 1);
      ctx.lineTo(-11, cy + 5);
      ctx.closePath();
      ctx.fillStyle = lit ? color : "rgba(15, 25, 40, 0.7)";
      if (lit) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;
      }
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  // =========================================================================
  // GAME LOGIC & PUZZLES
  // =========================================================================
  function setCallout(text, duration = 200) {
    calloutEl.textContent = text;
    calloutTimer = duration;
  }

  function addScore(pts, x, y, color = "#ffe680") {
    const wizardMult = puzzles.grandActive ? 2 : 1;
    const gained = Math.round(pts * multiplier * wizardMult);
    score += gained;
    if (score > highScore) {
      highScore = score;
      localStorage.setItem("bigsky_deluxe_highscore", String(highScore));
    }
    if (!extraBallAwarded && score >= 35000) {
      extraBallAwarded = true;
      maxBalls += 1;
      sound.fanfare();
      setCallout("★ 35,000 PTS! EXTRA BALL AWARDED! ★", 260);
      spawnPopup(254, 340, "EXTRA BALL!", "#3df57a");
    }
    if (x !== undefined && y !== undefined) {
      spawnPopup(x, y, "+" + gained, color);
    }
    updateHUD();
  }

  function spawnPopup(x, y, text, color = "#ffe680") {
    popups.push({ x, y, text, color, vy: -1.15, life: 52, maxLife: 52 });
  }

  function spawnSparks(x, y, color = "#ffbe3b", count = 12) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1.6 + Math.random() * 4.6;
      particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 16 + Math.random() * 14,
        maxLife: 30,
        color,
        r: 1.6 + Math.random() * 2.4,
      });
    }
  }

  function checkGrandSlam() {
    if (puzzles.grandBeaten) return;
    if (puzzles.deerBeaten && puzzles.elkBeaten && puzzles.bearBeaten && puzzles.fishBeaten) {
      puzzles.grandBeaten = true;
      puzzles.grandActive = true;
      puzzles.grandTimer = 1500; // 25 seconds of 2X Wizard Mode!
      sound.fanfare();
      setCallout("★ BIG SKY GRAND SLAM! 2X WIZARD MODE FOR 25s! ★", 360);
      spawnPopup(254, 320, "GRAND SLAM 2X!", "#2ae8ff");
      spawnExtraBall(254, 310);
      updateHUD();
    }
  }

  function spawnExtraBall(x, y) {
    balls.push({
      x, y,
      vx: (Math.random() - 0.5) * 6,
      vy: 4 + Math.random() * 2,
      inShooter: false,
      launched: true,
      mode: "playfield", // "playfield" | "loop" | "rightRamp"
      railT: 0,
      scale: 1,
      trail: [],
    });
  }

  function countPuzzlesBeaten() {
    return [puzzles.deerBeaten, puzzles.elkBeaten, puzzles.bearBeaten, puzzles.fishBeaten, puzzles.grandBeaten].filter(Boolean).length;
  }

  function updateHUD() {
    scoreEl.textContent = String(score).padStart(6, "0");
    highScoreEl.textContent = String(highScore).padStart(6, "0");
    ballEl.textContent = `${Math.min(ballNum, maxBalls)} / ${maxBalls}`;
    multEl.textContent = `${multiplier * (puzzles.grandActive ? 2 : 1)}X`;

    // Puzzle 1: Track the Whitetail
    puzzleEls.deer.card.classList.toggle("beaten", puzzles.deerBeaten);
    puzzleEls.deer.card.classList.toggle("active", !puzzles.deerBeaten);
    puzzleEls.deer.status.textContent = puzzles.deerBeaten ? "BEATEN!" : `${puzzles.deerStep}/3`;
    puzzleEls.deer.fill.style.width = `${(puzzles.deerStep / 3) * 100}%`;

    // Puzzle 2: Elk Bugle Loop Combo
    puzzleEls.elk.card.classList.toggle("beaten", puzzles.elkBeaten);
    puzzleEls.elk.card.classList.toggle("active", !puzzles.elkBeaten && puzzles.elkComboTimer > 0);
    if (puzzles.elkBeaten) {
      puzzleEls.elk.status.textContent = "BEATEN!";
      puzzleEls.elk.fill.style.width = "100%";
    } else if (puzzles.elkComboTimer > 0) {
      const secs = Math.ceil(puzzles.elkComboTimer / 60);
      puzzleEls.elk.status.textContent = `ELK RAMP! ${secs}s`;
      puzzleEls.elk.fill.style.width = "60%";
    } else {
      puzzleEls.elk.status.textContent = "LOOP FIRST";
      puzzleEls.elk.fill.style.width = "0%";
    }

    // Puzzle 3: Grizzly Boss Showdown
    puzzleEls.bear.card.classList.toggle("beaten", puzzles.bearBeaten);
    puzzleEls.bear.card.classList.toggle("active", !puzzles.bearBeaten && puzzles.bearHits > 0);
    puzzleEls.bear.status.textContent = puzzles.bearBeaten ? "BEATEN!" : `${puzzles.bearHits}/5 HITS`;
    puzzleEls.bear.fill.style.width = `${(puzzles.bearHits / 5) * 100}%`;

    // Puzzle 4: Yellowstone Fly Fishing
    if (puzzleEls.fish && puzzleEls.fish.card) {
      puzzleEls.fish.card.classList.toggle("beaten", puzzles.fishBeaten);
      puzzleEls.fish.card.classList.toggle("active", !puzzles.fishBeaten && puzzles.fishStep > 0);
      const fishLabels = ["CAST!", "FISH ON! 1/3", "REEL IT! 2/3"];
      puzzleEls.fish.status.textContent = puzzles.fishBeaten ? `CAUGHT (${fishCaught})` : fishLabels[puzzles.fishStep];
      puzzleEls.fish.fill.style.width = puzzles.fishBeaten ? "100%" : `${(puzzles.fishStep / 3) * 100}%`;
    }

    // Puzzle 5: Big Sky Grand Slam
    const preDone = [puzzles.deerBeaten, puzzles.elkBeaten, puzzles.bearBeaten, puzzles.fishBeaten].filter(Boolean).length;
    puzzleEls.grand.card.classList.toggle("beaten", puzzles.grandBeaten);
    puzzleEls.grand.card.classList.toggle("active", puzzles.grandActive);
    if (puzzles.grandActive) {
      puzzleEls.grand.status.textContent = `2X! ${Math.ceil(puzzles.grandTimer / 60)}s`;
      puzzleEls.grand.fill.style.width = "100%";
    } else if (puzzles.grandBeaten) {
      puzzleEls.grand.status.textContent = "BEATEN!";
      puzzleEls.grand.fill.style.width = "100%";
    } else {
      puzzleEls.grand.status.textContent = `${preDone}/4`;
      puzzleEls.grand.fill.style.width = `${(preDone / 4) * 100}%`;
    }
  }

  function spawnShooterBall() {
    balls.push({
      x: SHOOTER_X,
      y: 778,
      vx: 0,
      vy: 0,
      inShooter: true,
      launched: false,
      mode: "playfield",
      railT: 0,
      scale: 1,
      trail: [],
    });
    ballSaveTimer = 0;
    tilted = false;
    tiltWarnings = 0;
    tiltOverlay.classList.add("hidden");
    setCallout("HOLD SPACE / ↓ & RELEASE — AIM LEFT FOR 360° LOOP-DE-LOOP!", 260);
  }

  function resetGame() {
    score = 0;
    ballNum = 1;
    maxBalls = 3;
    extraBallAwarded = false;
    multiplier = 1;
    loopsRidden = 0;
    fishCaught = 0;
    gameOver = false;
    tilted = false;
    tiltWarnings = 0;
    balls = [];
    particles.length = 0;
    popups.length = 0;

    puzzles.deerStep = 0;
    puzzles.deerBeaten = false;
    puzzles.elkComboTimer = 0;
    puzzles.elkBeaten = false;
    puzzles.bearHits = 0;
    puzzles.bearBeaten = false;
    puzzles.fishStep = 0;
    puzzles.fishBeaten = false;
    fishingSpot.cooldown = 0;
    fishingSpot.splashTimer = 0;
    fishingSpot.jumpTimer = 0;
    puzzles.grandActive = false;
    puzzles.grandTimer = 0;
    puzzles.grandBeaten = false;

    rollovers.forEach((r) => (r.lit = false));
    deerTargets.forEach((t) => (t.hit = false));
    gameOverOverlay.classList.add("hidden");
    tiltOverlay.classList.add("hidden");
    spawnShooterBall();
    updateHUD();
  }

  function nudgeTable() {
    if (gameOver || tilted || tiltCooldown > 0) return;
    tiltCooldown = 18;
    tiltWarnings += 1;
    shakeTime = 12;
    sound.slingshot();
    if (tiltWarnings >= 3) {
      tilted = true;
      sound.tilt();
      tiltOverlay.classList.remove("hidden");
      setCallout("TILT! FLIPPERS LOCKED FOR THIS BALL!", 240);
      return;
    }
    setCallout(`DANGER! TABLE NUDGE (${tiltWarnings}/2)`, 110);
    balls.forEach((b) => {
      if (!b.inShooter && b.mode === "playfield") {
        b.vx += (Math.random() - 0.5) * 4.5;
        b.vy -= 2.3;
      }
    });
  }

  // Geometry Collision Helpers
  function closestPointOnSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return { x: x1, y: y1, t: 0 };
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return { x: x1 + t * dx, y: y1 + t * dy, t };
  }

  function collideCircleSegment(ball, x1, y1, x2, y2, restitution, extraKick = 0) {
    const cp = closestPointOnSegment(ball.x, ball.y, x1, y1, x2, y2);
    const dx = ball.x - cp.x;
    const dy = ball.y - cp.y;
    const distSq = dx * dx + dy * dy;
    if (distSq >= BALL_R * BALL_R || distSq === 0) return false;
    const dist = Math.sqrt(distSq);
    const nx = dx / dist;
    const ny = dy / dist;
    ball.x += nx * (BALL_R - dist);
    ball.y += ny * (BALL_R - dist);
    const vn = ball.vx * nx + ball.vy * ny;
    if (vn < 0) {
      ball.vx -= (1 + restitution) * vn * nx;
      ball.vy -= (1 + restitution) * vn * ny;
      // Never balance dead-center on a vertical rail tip
      if (Math.abs(nx) < 0.12 && ny < -0.9 && Math.abs(ball.vx) < 0.8) {
        ball.vx += (Math.random() < 0.5 ? -1.6 : 1.6);
      }
      if (extraKick > 0) {
        ball.vx += nx * extraKick;
        ball.vy += ny * extraKick;
      }
      return true;
    }
    return false;
  }

  function collideFlipper(ball, f) {
    const x1 = f.x;
    const y1 = f.y;
    const x2 = f.x + Math.cos(f.angle) * f.len;
    const y2 = f.y + Math.sin(f.angle) * f.len;
    const minDist = BALL_R + f.radius;
    const cp = closestPointOnSegment(ball.x, ball.y, x1, y1, x2, y2);
    const dx = ball.x - cp.x;
    const dy = ball.y - cp.y;
    const distSq = dx * dx + dy * dy;
    if (distSq >= minDist * minDist || distSq === 0) return;

    const dist = Math.sqrt(distSq);
    const nx = dx / dist;
    const ny = dy / dist;
    ball.x += nx * (minDist - dist + 0.5);
    ball.y += ny * (minDist - dist + 0.5);

    const rx = cp.x - f.x;
    const ry = cp.y - f.y;
    const surfVx = -f.angVel * ry;
    const surfVy = f.angVel * rx;
    const vn = (ball.vx - surfVx) * nx + (ball.vy - surfVy) * ny;
    if (vn < 0) {
      ball.vx -= 1.55 * vn * nx;
      ball.vy -= 1.55 * vn * ny;
      if (Math.abs(f.angVel) > 0.04) {
        const lev = 0.45 + 0.78 * cp.t;
        ball.vx += surfVx * 0.44 * lev;
        ball.vy += surfVy * 0.44 * lev;
      }
    }
  }

  // Sample a point along a polyline path for wireform rail rides
  function samplePath(pts, t) {
    const clamped = Math.max(0, Math.min(1, t));
    const segCount = pts.length - 1;
    const scaled = clamped * segCount;
    const idx = Math.min(segCount - 1, Math.floor(scaled));
    const localT = scaled - idx;
    const a = pts[idx];
    const b = pts[idx + 1];
    return {
      x: a.x + (b.x - a.x) * localT,
      y: a.y + (b.y - a.y) * localT,
    };
  }

  function stepPhysics() {
    frameCount += 1;
    if (tiltCooldown > 0) tiltCooldown -= 1;
    if (ballSaveTimer > 0) ballSaveTimer -= 1;
    if (grizzlyBoss.flash > 0) grizzlyBoss.flash -= 1;
    if (grizzlyBoss.shake > 0) grizzlyBoss.shake -= 1;
    if (leftLoopGate.flash > 0) leftLoopGate.flash -= 1;
    if (rightRampGate.flash > 0) rightRampGate.flash -= 1;

    if (puzzles.elkComboTimer > 0) {
      puzzles.elkComboTimer -= 1;
      if (puzzles.elkComboTimer % 30 === 0) updateHUD();
    }
    if (puzzles.grandActive) {
      puzzles.grandTimer -= 1;
      if (puzzles.grandTimer % 30 === 0) updateHUD();
      if (puzzles.grandTimer <= 0) {
        puzzles.grandActive = false;
        setCallout("GRAND SLAM COMPLETE! KEEP HUNTING FOR HIGH SCORE!", 180);
        updateHUD();
      }
    }

    if (calloutTimer > 0) {
      calloutTimer -= 1;
      if (calloutTimer === 0 && !gameOver) {
        calloutEl.textContent = "BEAT ALL 4 MONTANA HUNTING PUZZLES FOR GRAND SLAM!";
      }
    }

    if (shakeTime > 0) {
      shakeTime -= 1;
      shakeX = (Math.random() - 0.5) * 8;
      shakeY = (Math.random() - 0.5) * 6;
    } else {
      shakeX = 0;
      shakeY = 0;
    }

    // Plunger
    if (input.plunger && !gameOver) {
      plunger.charging = true;
      plunger.charge = Math.min(1, plunger.charge + 0.028);
    } else if (plunger.charging) {
      const charge = Math.max(0.25, plunger.charge);
      balls.forEach((b) => {
        if (b.inShooter && b.y > 680) {
          b.vy = -(17.6 + charge * 3.6);
          b.vx = (Math.random() - 0.5) * 0.2;
          b.launched = true;
          ballSaveTimer = 600;
          sound.plunger(charge);
          setCallout("BALL IN PLAY! AIM FOR GRIZZLY BOSS & 360° LOOP!", 180);
        }
      });
      plunger.recoil = plunger.charge;
      plunger.charge = 0;
      plunger.charging = false;
    }
    plunger.recoil *= 0.78;

    bumpers.forEach((b) => { if (b.flash > 0) b.flash -= 1; });
    walls.forEach((w) => { if (w.flash > 0) w.flash -= 1; });
    rollovers.forEach((r) => { if (r.cooldown > 0) r.cooldown -= 1; });
    if (fishingSpot.cooldown > 0) fishingSpot.cooldown -= 1;
    if (fishingSpot.splashTimer > 0) fishingSpot.splashTimer -= 1;
    if (fishingSpot.jumpTimer > 0) fishingSpot.jumpTimer -= 1;
    deerTargets.forEach((t) => { if (t.flash > 0) t.flash -= 1; });
    rightTargets.forEach((t) => { if (t.flash > 0) t.flash -= 1; });

    // Update balls currently riding elevated 360° Loop-de-Loop or Right Wireform Ramp
    balls.forEach((ball) => {
      if (ball.mode === "loop") {
        ball.railT += 0.022;
        if (ball.railT < 0.62) {
          // Full 360° loop-de-loop around (106, 172, r=54)
          const lt = ball.railT / 0.62;
          const ang = Math.PI * 0.5 - lt * Math.PI * 2; // goes up right side, over top, down left!
          ball.x = 106 + Math.cos(ang) * 54;
          ball.y = 172 + Math.sin(ang) * 54;
          // 3D height scale peaks at top of loop!
          ball.scale = 1 + 0.45 * Math.sin(lt * Math.PI);
          if (Math.random() < 0.45) spawnSparks(ball.x, ball.y, "#2ae8ff", 2);
        } else if (ball.railT < 1.0) {
          // Zip down the left chrome wireform habitrail to left inlane!
          const wt = (ball.railT - 0.62) / 0.38;
          const pt = samplePath(loopWireExit, wt);
          ball.x = pt.x;
          ball.y = pt.y;
          ball.scale = 1.15 - wt * 0.15;
        } else {
          // Drop cleanly onto left inlane -> left flipper!
          ball.mode = "playfield";
          ball.scale = 1;
          ball.vx = 0.6;
          ball.vy = 4.5;
        }
      } else if (ball.mode === "rightRamp") {
        ball.railT += 0.02;
        if (ball.railT < 1.0) {
          const pt = samplePath(rightRampPath, ball.railT);
          ball.x = pt.x;
          ball.y = pt.y;
          ball.scale = 1 + 0.3 * Math.sin(ball.railT * Math.PI);
          if (Math.random() < 0.35) spawnSparks(ball.x, ball.y, "#ffae2b", 2);
        } else {
          // Drop cleanly onto right inlane -> right flipper!
          ball.mode = "playfield";
          ball.scale = 1;
          ball.vx = -0.6;
          ball.vy = 4.5;
        }
      }
    });

    // Sub-stepped physics for playfield balls & flippers
    const dt = 1 / SUBSTEPS;
    for (let s = 0; s < SUBSTEPS; s++) {
      flippers.forEach((f) => {
        f.prevAngle = f.angle;
        const pressed = !tilted && !gameOver && (f.side === "left" ? input.left : input.right);
        const target = pressed ? f.activeAngle : f.restAngle;
        const diff = target - f.angle;
        const speed = pressed ? 0.16 : 0.14;
        f.angle += Math.sign(diff) * Math.min(Math.abs(diff), speed * dt * 4.5);
        f.angVel = (f.angle - f.prevAngle) / dt;
      });

      for (let bi = 0; bi < balls.length; bi++) {
        const ball = balls[bi];
        if (ball.mode !== "playfield") continue;

        ball.vy += GRAVITY * dt;
        ball.vx *= 1 - 0.0012 * dt;
        ball.vy *= 1 - 0.0012 * dt;

        const spd = Math.hypot(ball.vx, ball.vy);
        if (spd > MAX_SPEED) {
          ball.vx = (ball.vx / spd) * MAX_SPEED;
          ball.vy = (ball.vy / spd) * MAX_SPEED;
        }

        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;

        // Shooter lane plunger rest
        if (ball.inShooter) {
          const plungerY = 788 + plunger.charge * 36;
          if (ball.y > plungerY - BALL_R) {
            ball.y = plungerY - BALL_R;
            if (ball.vy > 0) ball.vy = 0;
          }
          if (ball.x < 480) ball.inShooter = false;
        }

        // One-way gate blocking re-entry into shooter lane
        if (!ball.inShooter && ball.y > oneWayGate.y1 && ball.y < oneWayGate.y2) {
          if (ball.x + BALL_R > oneWayGate.x && ball.vx > 0) {
            ball.x = oneWayGate.x - BALL_R;
            ball.vx = -Math.abs(ball.vx) * 0.6;
          }
        }

        // Walls & Slingshots
        for (let wi = 0; wi < walls.length; wi++) {
          const w = walls[wi];
          const hit = collideCircleSegment(ball, w.x1, w.y1, w.x2, w.y2, w.restitution, w.isSlingshot ? 5.0 : 0);
          if (hit && w.isSlingshot) {
            w.flash = 12;
            sound.slingshot();
            addScore(150, ball.x, ball.y - 12, "#ffae2b");
            spawnSparks(ball.x, ball.y, "#ffae2b", 10);
          }
        }

        // Flippers
        flippers.forEach((f) => collideFlipper(ball, f));

        // 360° BIG SKY LOOP-DE-LOOP ENTRANCE CHECK! (ball moving upward into left cyan gate)
        if (!ball.inShooter && ball.vy < -2.2) {
          const dLoop = Math.hypot(ball.x - leftLoopGate.x, ball.y - leftLoopGate.y);
          if (dLoop < leftLoopGate.r) {
            ball.mode = "loop";
            ball.railT = 0;
            leftLoopGate.flash = 45;
            loopsRidden += 1;
            sound.loopWhoosh();
            addScore(2000, 115, 165, "#2ae8ff");
            spawnPopup(115, 190, "360° LOOP!", "#2ae8ff");
            spawnSparks(leftLoopGate.x, leftLoopGate.y, "#2ae8ff", 20);
            if (!puzzles.elkBeaten) {
              puzzles.elkComboTimer = 720; // 12 seconds to shoot Right Elk Ramp!
              setCallout("★ 360° LOOP! SHOOT RIGHT ELK RAMP WITHIN 12s FOR COMBO! ★", 260);
              updateHUD();
            } else {
              setCallout(`★ 360° BIG SKY LOOP #${loopsRidden}! +2,000 PTS! ★`, 180);
            }
            continue;
          }

          // RIGHT YELLOWSTONE ELK RAMP ENTRANCE CHECK!
          const dRamp = Math.hypot(ball.x - rightRampGate.x, ball.y - rightRampGate.y);
          if (dRamp < rightRampGate.r) {
            ball.mode = "rightRamp";
            ball.railT = 0;
            rightRampGate.flash = 45;
            sound.loopWhoosh();
            addScore(1500, 410, 210, "#ffae2b");
            spawnSparks(rightRampGate.x, rightRampGate.y, "#ffae2b", 18);

            if (!puzzles.elkBeaten && puzzles.elkComboTimer > 0) {
              puzzles.elkBeaten = true;
              puzzles.elkComboTimer = 0;
              sound.fanfare();
              addScore(5000, 360, 280, "#3df57a");
              spawnPopup(254, 300, "ELK PUZZLE BEATEN!", "#3df57a");
              setCallout("★ PUZZLE 2 BEATEN: 6x6 BULL ELK COMBO! +5,000 PTS! ★", 280);
              updateHUD();
              checkGrandSlam();
            } else {
              setCallout("YELLOWSTONE ELK RAMP! +1,500 PTS!", 160);
            }
            continue;
          }
        }

        // Giant Center 3D Grizzly Boss Bash Toy Collision!
        {
          const dx = ball.x - grizzlyBoss.x;
          const dy = ball.y - grizzlyBoss.y;
          const dist = Math.hypot(dx, dy);
          const minD = BALL_R + grizzlyBoss.r;
          if (dist < minD && dist > 0) {
            const nx = dx / dist;
            const ny = dy / dist;
            ball.x = grizzlyBoss.x + nx * (minD + 0.8);
            ball.y = grizzlyBoss.y + ny * (minD + 0.8);
            ball.vx = nx * 10.5 + (Math.random() - 0.5) * 2;
            ball.vy = ny * 10.5 + (Math.random() - 0.5) * 2;

            grizzlyBoss.flash = 18;
            grizzlyBoss.shake = 14;
            shakeTime = 7;
            sound.bearRoar();
            spawnSparks(ball.x, ball.y, "#ff3b30", 16);

            if (!puzzles.bearBeaten) {
              puzzles.bearHits += 1;
              addScore(1000, grizzlyBoss.x, grizzlyBoss.y - 48, "#ff6b1a");
              if (puzzles.bearHits >= 5) {
                puzzles.bearBeaten = true;
                sound.fanfare();
                addScore(10000, 254, 290, "#3df57a");
                spawnPopup(254, 260, "GRIZZLY MULTIBALL!", "#ff3b30");
                setCallout("★ PUZZLE 3 BEATEN: GRIZZLY BOSS! 3-BALL MULTIBALL! ★", 320);
                // Launch 2 extra chrome balls for 3-ball frenzy!
                spawnExtraBall(210, 310);
                spawnExtraBall(298, 310);
                checkGrandSlam();
              } else {
                setCallout(`GRIZZLY BASHED! (${puzzles.bearHits}/5 HITS TO MULTIBALL!)`, 150);
              }
              updateHUD();
            } else {
              addScore(750, grizzlyBoss.x, grizzlyBoss.y - 48, "#ffe17d");
            }
          }
        }

        // Pop Bumpers
        for (let i = 0; i < bumpers.length; i++) {
          const bp = bumpers[i];
          const dx = ball.x - bp.x;
          const dy = ball.y - bp.y;
          const dist = Math.hypot(dx, dy);
          const minD = BALL_R + bp.r;
          if (dist < minD && dist > 0) {
            const nx = dx / dist;
            const ny = dy / dist;
            ball.x = bp.x + nx * (minD + 0.6);
            ball.y = bp.y + ny * (minD + 0.6);
            ball.vx = nx * 10.4 + (Math.random() - 0.5) * 1.4;
            ball.vy = ny * 10.4 + (Math.random() - 0.5) * 1.4;
            bp.flash = 14;
            sound.bumper(bp.pitch);
            addScore(bp.points, bp.x, bp.y - bp.r - 8, bp.rim);
            spawnSparks(ball.x, ball.y, bp.rim, 12);
          }
        }

        // Puzzle 1: Left Whitetail Deer Sequence Targets (W -> T -> M)
        deerTargets.forEach((t, idx) => {
          const dx = ball.x - t.x;
          const dy = ball.y - t.y;
          const dist = Math.hypot(dx, dy);
          const minD = BALL_R + t.r;
          if (dist < minD && dist > 0) {
            const nx = dx / dist;
            const ny = dy / dist;
            ball.x = t.x + nx * (minD + 0.6);
            ball.y = t.y + ny * (minD + 0.6);
            ball.vx = Math.abs(nx) * 8.2 + 2.4;
            ball.vy = ny * 5.8;
            t.flash = 16;
            sound.targetHit();
            spawnSparks(t.x, t.y, "#3df57a", 12);

            if (!puzzles.deerBeaten) {
              if (idx === puzzles.deerStep) {
                t.hit = true;
                puzzles.deerStep += 1;
                addScore(750, t.x + 22, t.y, "#3df57a");
                if (puzzles.deerStep >= 3) {
                  puzzles.deerBeaten = true;
                  sound.fanfare();
                  addScore(5000, 140, 410, "#3df57a");
                  spawnPopup(160, 380, "DEER PUZZLE BEATEN!", "#3df57a");
                  setCallout("★ PUZZLE 1 BEATEN: TROPHY WHITETAIL BUCK! +5,000 PTS! ★", 280);
                  checkGrandSlam();
                } else {
                  setCallout(`WHITETAIL TRACK ${puzzles.deerStep}/3! HIT NEXT GLOWING TARGET!`, 150);
                }
                updateHUD();
              } else {
                addScore(300, t.x + 22, t.y, "#ffe17d");
                setCallout(`HIT THE PULSING "${deerTargets[puzzles.deerStep].label}" TARGET NEXT!`, 110);
              }
            } else {
              addScore(500, t.x + 22, t.y, "#ffe17d");
            }
          }
        });

        // Right Standup Bonus Targets (R-A-M)
        rightTargets.forEach((t) => {
          const dx = ball.x - t.x;
          const dy = ball.y - t.y;
          const dist = Math.hypot(dx, dy);
          const minD = BALL_R + t.r;
          if (dist < minD && dist > 0) {
            const nx = dx / dist;
            const ny = dy / dist;
            ball.x = t.x + nx * (minD + 0.6);
            ball.y = t.y + ny * (minD + 0.6);
            ball.vx = -Math.abs(nx) * 8.2 - 2.4;
            ball.vy = ny * 5.8;
            t.flash = 16;
            sound.targetHit();
            addScore(500, t.x - 22, t.y, "#ffae2b");
            spawnSparks(t.x, t.y, "#ffae2b", 10);
          }
        });

        // M-O-N-T Top Rollovers
        rollovers.forEach((r, idx) => {
          if (r.cooldown > 0) return;
          if (Math.hypot(ball.x - r.x, ball.y - r.y) < r.r + BALL_R * 0.45) {
            r.cooldown = 35;
            r.lit = true;
            sound.rollover(idx);
            addScore(350, r.x, r.y + 18, "#2ae8ff");
            if (rollovers.every((ro) => ro.lit)) {
              multiplier = Math.min(5, multiplier + 1);
              sound.fanfare();
              addScore(2500, 254, 130, "#2ae8ff");
              setCallout(`★ M-O-N-T COMPLETE! BONUS MULTIPLIER NOW ${multiplier}X! ★`, 220);
              rollovers.forEach((ro) => (ro.lit = false));
              updateHUD();
            }
          }
        });

        // Yellowstone River Fly Fishing Hole rollover sensor (zero stuck-ball risk!)
        if (fishingSpot.cooldown === 0 && !ball.inShooter) {
          const fd = Math.hypot(ball.x - fishingSpot.x, ball.y - fishingSpot.y);
          if (fd < fishingSpot.r + BALL_R) {
            fishingSpot.cooldown = 36;
            fishingSpot.splashTimer = 34;
            fishingSpot.jumpTimer = 58;
            spawnSparks(fishingSpot.x, fishingSpot.y, "#2ae8ff", 16);
            spawnSparks(fishingSpot.x, fishingSpot.y, "#ffffff", 10);
            if (puzzles.fishStep === 0) {
              puzzles.fishStep = 1;
              sound.splash();
              addScore(800, fishingSpot.x, fishingSpot.y - 16, "#2ae8ff");
              spawnPopup(fishingSpot.x, fishingSpot.y - 30, "CAST OUT!", "#2ae8ff");
              setCallout("LINE CAST IN YELLOWSTONE RIVER! HIT BOBBER TO HOOK A TROUT!", 200);
            } else if (puzzles.fishStep === 1) {
              puzzles.fishStep = 2;
              sound.fishReel();
              addScore(1500, fishingSpot.x, fishingSpot.y - 16, "#ffe45e");
              spawnPopup(fishingSpot.x, fishingSpot.y - 30, "FISH ON!", "#ffe45e");
              setCallout("FISH ON! CUTTHROAT TROUT HOOKED — HIT RIVER AGAIN TO LAND IT!", 220);
            } else {
              puzzles.fishStep = 0;
              puzzles.fishBeaten = true;
              fishCaught += 1;
              sound.splash();
              sound.fanfare();
              addScore(7500, fishingSpot.x, fishingSpot.y - 18, "#3df57a");
              spawnPopup(fishingSpot.x, fishingSpot.y - 36, "TROPHY TROUT! +7,500", "#3df57a");
              setCallout(`★ TROPHY CUTTHROAT TROUT LANDED (#${fishCaught})! +7,500 BONUS! ★`, 260);
              checkGrandSlam();
            }
            updateHUD();
          }
        }

        // Ball-to-ball collision during Multiball
        for (let bj = bi + 1; bj < balls.length; bj++) {
          const b2 = balls[bj];
          if (b2.mode !== "playfield") continue;
          const dx = b2.x - ball.x;
          const dy = b2.y - ball.y;
          const d = Math.hypot(dx, dy);
          if (d < BALL_R * 2 && d > 0) {
            const nx = dx / d;
            const ny = dy / d;
            const overlap = (BALL_R * 2 - d) * 0.5;
            ball.x -= nx * overlap; ball.y -= ny * overlap;
            b2.x += nx * overlap; b2.y += ny * overlap;
            const imp = (ball.vx - b2.vx) * nx + (ball.vy - b2.vy) * ny;
            if (imp > 0) {
              ball.vx -= imp * nx; ball.vy -= imp * ny;
              b2.vx += imp * nx; b2.vy += imp * ny;
            }
          }
        }
      }
    }

    // Trails, Automatic Ball Search (anti-stuck failsafe), & Drain checks
    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i];
      b.trail.push({ x: b.x, y: b.y, mode: b.mode });
      if (b.trail.length > 9) b.trail.shift();

      // Stern-style automatic Ball Search if a playfield ball stalls for > 2.2s
      if (b.mode === "playfield" && !b.inShooter) {
        const spd = Math.hypot(b.vx, b.vy);
        if (spd < 0.45) {
          b.stuckFrames = (b.stuckFrames || 0) + 1;
          if (b.stuckFrames > 130) {
            b.stuckFrames = 0;
            const towardCenter = b.x < 254 ? 1 : -1;
            b.vx = towardCenter * (4.5 + Math.random() * 2.5);
            b.vy = -(6.5 + Math.random() * 2.5);
            sound.slingshot();
            spawnSparks(b.x, b.y, "#2ae8ff", 12);
            setCallout("BALL SEARCH KICK!", 90);
          }
        } else {
          b.stuckFrames = 0;
        }
      } else {
        b.stuckFrames = 0;
      }

      if (b.y > H + 24) {
        balls.splice(i, 1);
        if (balls.length === 0) {
          if (ballSaveTimer > 0 && !tilted) {
            sound.fanfare();
            setCallout("★ BALL SAVED! SHOOT AGAIN! ★", 200);
            spawnPopup(254, 670, "BALL SAVED!", "#3df57a");
            spawnShooterBall();
          } else {
            sound.drain();
            if (ballNum < maxBalls) {
              ballNum += 1;
              multiplier = 1;
              spawnShooterBall();
              updateHUD();
            } else {
              gameOver = true;
              finalScoreEl.textContent = score.toLocaleString();
              finalTrophiesEl.textContent = `${countPuzzlesBeaten()} / 5`;
              if (finalFishEl) finalFishEl.textContent = String(fishCaught);
              finalLoopsEl.textContent = String(loopsRidden);
              finalBestEl.textContent = highScore.toLocaleString();
              gameOverOverlay.classList.remove("hidden");
              setCallout("GAME OVER — PRESS ENTER TO PLAY AGAIN!", 9999);
            }
          }
        }
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.life -= 1;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.y += pop.vy; pop.life -= 1;
      if (pop.life <= 0) popups.splice(i, 1);
    }
  }

  // =========================================================================
  // RENDER LOOP
  // =========================================================================
  function draw() {
    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 1. Full-color illustrated Montana playfield base
    ctx.drawImage(bgCanvas, 0, 0);

    // Wizard mode rainbow glow wash
    if (puzzles.grandActive) {
      const hue = (frameCount * 4) % 360;
      ctx.fillStyle = `hsla(${hue}, 95%, 55%, 0.14)`;
      ctx.fillRect(0, 0, W, H);
    }

    // 2. Blinking Shot Lane Chevrons guiding the player to active puzzles!
    drawChevronLane(108, 332, -0.22, "#2ae8ff", true); // Left 360° Loop-de-Loop
    drawChevronLane(400, 332, 0.22, "#ffae2b", puzzles.elkComboTimer > 0 || !puzzles.elkBeaten); // Right Elk Ramp
    drawChevronLane(254, 435, 0, "#ff3b30", !puzzles.bearBeaten); // Center Grizzly Boss

    // 3. Ball Save & Multiplier LED Inserts above drain
    const saveLit = ballSaveTimer > 0 && (ballSaveTimer > 150 || Math.floor(frameCount / 8) % 2 === 0);
    ctx.save();
    ctx.beginPath();
    ctx.arc(254, 702, 22, 0, Math.PI * 2);
    ctx.fillStyle = saveLit ? "#ffae2b" : "rgba(10, 18, 30, 0.85)";
    if (saveLit) { ctx.shadowColor = "#ffae2b"; ctx.shadowBlur = 16; }
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = saveLit ? "#fff5c0" : "#5c759e";
    ctx.stroke();
    ctx.fillStyle = saveLit ? "#261100" : "#8da6c7";
    ctx.font = "900 8px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SHOOT", 254, 700);
    ctx.fillText("AGAIN", 254, 710);
    ctx.restore();

    // Multiplier diamond inserts
    [
      { x: 254, y: 636, label: "2X", on: multiplier >= 2 },
      { x: 218, y: 612, label: "3X", on: multiplier >= 3 },
      { x: 290, y: 612, label: "4X", on: multiplier >= 4 },
      { x: 254, y: 588, label: "5X", on: multiplier >= 5 },
    ].forEach((m) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(m.x, m.y, 13, 0, Math.PI * 2);
      ctx.fillStyle = m.on ? "#2ae8ff" : "#0b1422";
      if (m.on) { ctx.shadowColor = "#2ae8ff"; ctx.shadowBlur = 12; }
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 2;
      ctx.strokeStyle = m.on ? "#ffffff" : "#44628c";
      ctx.stroke();
      ctx.fillStyle = m.on ? "#041a26" : "#8aa8cc";
      ctx.font = "900 10px 'Courier New', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(m.label, m.x, m.y + 1);
      ctx.restore();
    });

    // 4. M-O-N-T Top Rollover Lamps
    rollovers.forEach((r) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(r.x, r.y, 15, 0, Math.PI * 2);
      ctx.fillStyle = r.lit ? "#2ae8ff" : "#0b1829";
      if (r.lit) { ctx.shadowColor = "#2ae8ff"; ctx.shadowBlur = 15; }
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = r.lit ? "#ffffff" : "#f5b942";
      ctx.stroke();
      ctx.fillStyle = r.lit ? "#041c2b" : "#ffe6a8";
      ctx.font = "900 14px 'Courier New', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(r.label, r.x, r.y + 1);
      ctx.restore();
    });

    // 4b. Yellowstone River Fly Fishing Hole (Bobber + Leaping Cutthroat Trout!)
    {
      const fx = fishingSpot.x;
      const fy = fishingSpot.y;
      ctx.save();

      // Animated turquoise river ripples
      const ripplePhase = (frameCount % 60) / 60;
      for (let i = 0; i < 2; i++) {
        const p = (ripplePhase + i * 0.5) % 1;
        ctx.beginPath();
        ctx.ellipse(fx, fy, 12 + p * 22, 7 + p * 12, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(180, 250, 255, ${(1 - p) * 0.55})`;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      // Extra splash ring when hit
      if (fishingSpot.splashTimer > 0) {
        const sp = 1 - fishingSpot.splashTimer / 34;
        ctx.beginPath();
        ctx.arc(fx, fy, 14 + sp * 32, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - sp) * 0.9})`;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Natural weathered-cork & crimson fly float (dunks fast when FISH ON!)
      const bobSpeed = puzzles.fishStep === 2 ? 0.45 : 0.1;
      const bobAmp = puzzles.fishStep === 2 ? 4.5 : 2;
      const by = fy - 2 + Math.sin(frameCount * bobSpeed) * bobAmp;
      ctx.beginPath();
      ctx.ellipse(fx - 13, by, 5.5, 6.5, 0, Math.PI, 0);
      ctx.fillStyle = "#a83226";
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(fx - 13, by, 5.5, 6.5, 0, 0, Math.PI);
      ctx.fillStyle = "#d6c39c";
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(fx - 13, by, 5.5, 6.5, 0, 0, Math.PI * 2);
      ctx.strokeStyle = "#1c1915";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Realistic Natural-Shaded Montana Cutthroat Trout
      let tx = fx + 10 + Math.sin(frameCount * 0.06) * 5;
      let ty = fy + Math.cos(frameCount * 0.08) * 2.5;
      let trot = Math.sin(frameCount * 0.08) * 0.15;
      if (fishingSpot.jumpTimer > 0) {
        const jp = 1 - fishingSpot.jumpTimer / 58;
        tx = fx - 14 + jp * 36;
        ty = fy - Math.sin(jp * Math.PI) * 34;
        trot = (jp - 0.5) * 1.6;
      }
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(trot);
      // Forked natural tail fin
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(-20, -6.5);
      ctx.lineTo(-17, 0);
      ctx.lineTo(-20, 6.5);
      ctx.closePath();
      ctx.fillStyle = "#4d5e3a";
      ctx.fill();
      // Dorsal fin
      ctx.beginPath();
      ctx.moveTo(-3, -5); ctx.lineTo(-8, -9); ctx.lineTo(2, -5.5); ctx.closePath();
      ctx.fillStyle = "#3f4f32";
      ctx.fill();
      // Sleek tapered trout body (olive-bronze dorsal, muted silver-gold flank)
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.quadraticCurveTo(6, -6.5, -13, -1.5);
      ctx.lineTo(-13, 1.5);
      ctx.quadraticCurveTo(6, 6.5, 15, 0);
      ctx.closePath();
      const tGrad = ctx.createLinearGradient(0, -6, 0, 6);
      tGrad.addColorStop(0, "#35472a");
      tGrad.addColorStop(0.45, "#7e8f61");
      tGrad.addColorStop(0.8, "#c2ccd1");
      tGrad.addColorStop(1, "#dce3e6");
      ctx.fillStyle = tGrad;
      ctx.fill();
      ctx.strokeStyle = "#1c2618";
      ctx.lineWidth = 1;
      ctx.stroke();
      // Subtle crimson cutthroat jaw slash
      ctx.beginPath();
      ctx.moveTo(5, 2.8);
      ctx.lineTo(10, 3.6);
      ctx.strokeStyle = "#b82e24";
      ctx.lineWidth = 1.8;
      ctx.stroke();
      // Fine natural speckles & dark eye
      ctx.fillStyle = "rgba(20, 26, 18, 0.75)";
      ctx.beginPath(); ctx.arc(-4, -1.8, 0.9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-8, -0.4, 0.85, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-1, -2.1, 0.85, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-6, 1.0, 0.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#101417";
      ctx.beginPath(); ctx.arc(10, -1, 1.3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Engraved brass/slate fishing tag
      const tagText = puzzles.fishStep === 2 ? "FISH ON!" : (puzzles.fishStep === 1 ? "REEL 1/3" : "CAST HERE");
      ctx.fillStyle = "rgba(12, 18, 24, 0.88)";
      ctx.strokeStyle = puzzles.fishStep === 2 ? "#e8b44c" : "#8ab4c9";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(fx - 31, fy + 16, 62, 14, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = puzzles.fishStep === 2 ? "#f5d07a" : "#c7dfe8";
      ctx.font = "700 8px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(tagText, fx, fy + 23.5);

      ctx.restore();
    }

    // 5. Left Deer Sequence Targets (W -> T -> M)
    deerTargets.forEach((t, idx) => {
      const isNext = !puzzles.deerBeaten && idx === puzzles.deerStep;
      const pulse = isNext && Math.floor(frameCount / 10) % 2 === 0;
      ctx.save();
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
      ctx.fillStyle = t.hit ? "#3df57a" : (pulse ? "#ffe45e" : "#1c3324");
      if (isNext || t.hit) {
        ctx.shadowColor = t.hit ? "#3df57a" : "#ffe45e";
        ctx.shadowBlur = 14;
      }
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = t.hit ? "#ffffff" : (isNext ? "#fff7b0" : "#5e9c6b");
      ctx.stroke();
      ctx.fillStyle = t.hit || pulse ? "#082412" : "#cde8d4";
      ctx.font = "900 12px 'Courier New', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(t.label, t.x, t.y + 1);
      ctx.restore();
    });

    // Right R-A-M Targets
    rightTargets.forEach((t) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
      ctx.fillStyle = t.flash > 0 ? "#ffffff" : "#f59e0b";
      ctx.shadowColor = "#f59e0b";
      ctx.shadowBlur = t.flash > 0 ? 16 : 6;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#fff1c2";
      ctx.stroke();
      ctx.fillStyle = "#2b1200";
      ctx.font = "900 11px 'Courier New', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(t.label, t.x, t.y + 1);
      ctx.restore();
    });

    // 6. Slingshots (vivid red/gold arcade rubber triangles)
    const drawSling = (pts, side) => {
      const aw = walls.find((w) => w.isSlingshot && w.side === side);
      const lit = aw && aw.flash > 0;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      ctx.lineTo(pts[1][0], pts[1][1]);
      ctx.lineTo(pts[2][0], pts[2][1]);
      ctx.closePath();
      ctx.fillStyle = lit ? "#fff099" : "#b81d13";
      if (lit) { ctx.shadowColor = "#ffae2b"; ctx.shadowBlur = 18; }
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 4;
      ctx.strokeStyle = lit ? "#ffffff" : "#ffd15c";
      ctx.stroke();
      ctx.restore();
    };
    drawSling(leftSlingPts, "left");
    drawSling(rightSlingPts, "right");

    // 7. Chrome Playfield Rails & Walls
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    walls.forEach((w) => {
      if (w.isSlingshot) return;
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
      ctx.strokeStyle = "#9fb6d4";
      ctx.lineWidth = 5.5;
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.8;
      ctx.stroke();
    });
    ctx.restore();

    // 8. Giant 3D Centerpiece Grizzly Boss Toy!
    drawGrizzlyBoss();

    // 9. Glossy 3D Pop Bumpers
    bumpers.forEach((bp) => {
      const lit = bp.flash > 0;
      const r = bp.r + (lit ? 4 : 0);
      ctx.save();
      if (lit) { ctx.shadowColor = bp.rim; ctx.shadowBlur = 24; }
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, r, 0, Math.PI * 2);
      ctx.fillStyle = lit ? "#ffffff" : bp.rim;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, r - 4.5, 0, Math.PI * 2);
      ctx.fillStyle = lit ? "#ffae2b" : bp.color;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, r - 11, 0, Math.PI * 2);
      ctx.fillStyle = "#101826";
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 8.5px 'Trebuchet MS', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(bp.label, bp.x, bp.y);
      ctx.restore();
    });

    // 10. Playfield-level Balls (balls riding elevated rails draw AFTER wireforms!)
    const drawBall = (b) => {
      // Glowing trail
      for (let i = 0; i < b.trail.length; i++) {
        const pt = b.trail[i];
        const alpha = ((i + 1) / b.trail.length) * (b.mode !== "playfield" ? 0.5 : 0.24);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, BALL_R * b.scale * (0.45 + 0.45 * (i / b.trail.length)), 0, Math.PI * 2);
        ctx.fillStyle = b.mode === "loop"
          ? `rgba(42, 232, 255, ${alpha})`
          : b.mode === "rightRamp"
            ? `rgba(255, 174, 43, ${alpha})`
            : `rgba(255, 245, 210, ${alpha})`;
        ctx.fill();
      }

      const br = BALL_R * b.scale;
      // Drop shadow (bigger offset when high up on the 360° loop!)
      const shOff = b.mode !== "playfield" ? 10 : 3;
      ctx.beginPath();
      ctx.arc(b.x + shOff, b.y + shOff, br, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0,0,0,0.4)";
      ctx.fill();

      const grad = ctx.createRadialGradient(b.x - br * 0.35, b.y - br * 0.35, 1.5, b.x, b.y, br);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.35, "#e6eef8");
      grad.addColorStop(0.75, "#7e8ea3");
      grad.addColorStop(1, "#27303d");
      ctx.beginPath();
      ctx.arc(b.x, b.y, br, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.45)";
      ctx.lineWidth = 1;
      ctx.stroke();
    };

    balls.filter((b) => b.mode === "playfield").forEach(drawBall);

    // 11. Elevated Chrome Wireform Habitrails & 360° LOOP-DE-LOOP (drawn OVER playfield!)
    drawChromeWireforms();

    // 12. Elevated Balls riding the 360° Loop-de-Loop or Yellowstone Ramp (drawn ON TOP of rails!)
    balls.filter((b) => b.mode !== "playfield").forEach(drawBall);

    // 13. Spring Plunger
    const plungerHeadY = 788 + plunger.charge * 36 - plunger.recoil * 12;
    ctx.save();
    ctx.strokeStyle = "#f5b942";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= 7; i++) {
      const sy = plungerHeadY + 10 + ((828 - (plungerHeadY + 10)) * i) / 7;
      const sx = SHOOTER_X + (i % 2 === 0 ? -7 : 7);
      if (i === 0) ctx.moveTo(SHOOTER_X, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.fillStyle = "#e84e1b";
    ctx.fillRect(SHOOTER_X - 10, plungerHeadY, 20, 10);
    ctx.strokeStyle = "#fff1c2";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(SHOOTER_X - 10, plungerHeadY, 20, 10);

    if (plunger.charge > 0) {
      ctx.fillStyle = "rgba(0,0,0,0.75)";
      ctx.fillRect(474, 695, 9, 98);
      const fillH = plunger.charge * 94;
      const pGrad = ctx.createLinearGradient(0, 790, 0, 698);
      pGrad.addColorStop(0, "#3df57a");
      pGrad.addColorStop(0.5, "#ffae2b");
      pGrad.addColorStop(1, "#ff3b30");
      ctx.fillStyle = pGrad;
      ctx.fillRect(476, 791 - fillH, 5, fillH);
    }
    ctx.restore();

    // 14. Glossy Arcade Flippers
    flippers.forEach((f) => {
      const x2 = f.x + Math.cos(f.angle) * f.len;
      const y2 = f.y + Math.sin(f.angle) * f.len;
      ctx.save();
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(f.x, f.y + 4); ctx.lineTo(x2, y2 + 4);
      ctx.strokeStyle = "rgba(0,0,0,0.5)";
      ctx.lineWidth = f.radius * 2 + 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(f.x, f.y); ctx.lineTo(x2, y2);
      ctx.strokeStyle = "#ff4e1a";
      ctx.lineWidth = f.radius * 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(f.x, f.y); ctx.lineTo(x2, y2);
      ctx.strokeStyle = "#fff4cf";
      ctx.lineWidth = f.radius * 1.15;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(f.x, f.y, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = "#f5b942";
      ctx.fill();
      ctx.restore();
    });

    // 15. Sparks & Floating Score Popups
    particles.forEach((p) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    popups.forEach((pop) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.font = "900 15px 'Courier New', monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "#000";
      ctx.fillText(pop.text, pop.x + 1.5, pop.y + 1.5);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    });

    ctx.restore();
  }

  function loop() {
    stepPhysics();
    draw();
    if (mPlungerBtn) {
      const waiting = !gameOver && balls.some((b) => b.inShooter && b.y > 680);
      mPlungerBtn.classList.toggle("hidden-launch", !waiting);
    }
    requestAnimationFrame(loop);
  }

  // Controls
  window.addEventListener("keydown", (e) => {
    const code = e.code;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(code)) e.preventDefault();
    if (code === "KeyZ" || code === "ArrowLeft" || code === "ShiftLeft") {
      if (!input.left && !tilted && !gameOver) sound.flipper();
      input.left = true;
    } else if (code === "Slash" || code === "ArrowRight" || code === "ShiftRight") {
      if (!input.right && !tilted && !gameOver) sound.flipper();
      input.right = true;
    } else if (code === "Space" || code === "ArrowDown") {
      input.plunger = true;
    } else if (code === "KeyX" || code === "ArrowUp") {
      nudgeTable();
    } else if (code === "KeyM") {
      muteBtn.textContent = sound.toggleMute() ? "SOUND: OFF" : "SOUND: ON";
    } else if (code === "KeyF") {
      toggleFullscreen();
    } else if (code === "KeyR" || (code === "Enter" && gameOver)) {
      resetGame();
    }
  });

  window.addEventListener("keyup", (e) => {
    const code = e.code;
    if (code === "KeyZ" || code === "ArrowLeft" || code === "ShiftLeft") input.left = false;
    else if (code === "Slash" || code === "ArrowRight" || code === "ShiftRight") input.right = false;
    else if (code === "Space" || code === "ArrowDown") input.plunger = false;
  });

  function syncMuteLabels(isMuted) {
    muteBtn.textContent = isMuted ? "SOUND: OFF" : "SOUND: ON";
    if (mMuteBtn) mMuteBtn.textContent = isMuted ? "SFX OFF" : "SFX ON";
  }

  function bindHoldButton(el, onDown, onUp) {
    if (!el) return;
    const activeIds = new Set();
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      sound.ensure();
      if (el.setPointerCapture) {
        try { el.setPointerCapture(e.pointerId); } catch (_) {}
      }
      activeIds.add(e.pointerId);
      el.classList.add("pressed");
      onDown();
    });
    const release = (e) => {
      if (!activeIds.has(e.pointerId)) return;
      e.preventDefault();
      activeIds.delete(e.pointerId);
      if (activeIds.size === 0) {
        el.classList.remove("pressed");
        onUp();
      }
    };
    el.addEventListener("pointerup", release);
    el.addEventListener("pointercancel", release);
    el.addEventListener("lostpointercapture", release);
  }

  // Multi-touch direct canvas zones: tap left half = left flipper, right half = right flipper,
  // bottom-right shooter lane = hold & release plunger!
  const canvasTouches = new Map();
  function recomputeCanvasTouches() {
    let hasL = false, hasR = false, hasP = false;
    canvasTouches.forEach((zone) => {
      if (zone === "left") hasL = true;
      else if (zone === "right") hasR = true;
      else if (zone === "plunger") hasP = true;
    });
    if (hasL && !input.left && !tilted && !gameOver) sound.flipper();
    if (hasR && !input.right && !tilted && !gameOver) sound.flipper();
    input.left = hasL;
    input.right = hasR;
    input.plunger = hasP;
  }

  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    sound.ensure();
    const rect = canvas.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;
    const ballWaiting = balls.some((b) => b.inShooter && b.y > 700);
    let zone;
    if (ballWaiting && relX > 0.78 && relY > 0.62) {
      zone = "plunger";
    } else if (relX < 0.5) {
      zone = "left";
    } else {
      zone = "right";
    }
    canvasTouches.set(e.pointerId, zone);
    recomputeCanvasTouches();
  });

  const endCanvasTouch = (e) => {
    if (!canvasTouches.has(e.pointerId)) return;
    e.preventDefault();
    canvasTouches.delete(e.pointerId);
    recomputeCanvasTouches();
  };
  canvas.addEventListener("pointerup", endCanvasTouch);
  canvas.addEventListener("pointercancel", endCanvasTouch);

  const pressLeft = () => { if (!input.left && !tilted && !gameOver) sound.flipper(); input.left = true; };
  const releaseLeft = () => { input.left = false; };
  const pressRight = () => { if (!input.right && !tilted && !gameOver) sound.flipper(); input.right = true; };
  const releaseRight = () => { input.right = false; };
  const pressPlunger = () => {
    input.plunger = true;
    if (!gameOver) {
      plunger.charging = true;
      plunger.charge = Math.max(plunger.charge, 0.25);
    }
  };
  const releasePlunger = () => { input.plunger = false; };

  bindHoldButton(leftBtn, pressLeft, releaseLeft);
  bindHoldButton(rightBtn, pressRight, releaseRight);
  bindHoldButton(plungerBtn, pressPlunger, releasePlunger);
  bindHoldButton(mLeftBtn, pressLeft, releaseLeft);
  bindHoldButton(mRightBtn, pressRight, releaseRight);
  bindHoldButton(mPlungerBtn, pressPlunger, releasePlunger);

  if (mNudgeBtn) mNudgeBtn.addEventListener("click", () => { sound.ensure(); nudgeTable(); });
  if (mMuteBtn) mMuteBtn.addEventListener("click", () => syncMuteLabels(sound.toggleMute()));
  if (mNewBtn) mNewBtn.addEventListener("click", () => { sound.ensure(); resetGame(); });

  muteBtn.addEventListener("click", () => syncMuteLabels(sound.toggleMute()));
  newBtn.addEventListener("click", resetGame);
  playAgainBtn.addEventListener("click", resetGame);

  // Fullscreen & mobile puzzles drawer controls
  const fsBtn = document.getElementById("btn-fullscreen");
  const puzzlesBtn = document.getElementById("btn-puzzles");
  const closePuzzlesBtn = document.getElementById("btn-close-puzzles");
  const sidePanelEl = document.getElementById("side-panel");

  function syncFullscreenLabel() {
    const active = document.body.classList.contains("fs-active") || Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    if (fsBtn) fsBtn.textContent = active ? "EXIT FULL" : "FULL SCREEN";
  }

  function toggleFullscreen() {
    const docEl = document.documentElement;
    const isNativeFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    const isCssFs = document.body.classList.contains("fs-active");

    if (isNativeFs || isCssFs) {
      document.body.classList.remove("fs-active");
      if (isNativeFs) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) Promise.resolve(exit.call(document)).catch(() => {});
      }
      syncFullscreenLabel();
      return;
    }

    document.body.classList.add("fs-active");
    const req = docEl.requestFullscreen || docEl.webkitRequestFullscreen;
    if (req) {
      try {
        Promise.resolve(req.call(docEl)).catch(() => {});
      } catch (_) {}
    }
    syncFullscreenLabel();
  }

  if (fsBtn) fsBtn.addEventListener("click", toggleFullscreen);
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement) document.body.classList.remove("fs-active");
    syncFullscreenLabel();
  });
  document.addEventListener("webkitfullscreenchange", () => {
    if (!document.webkitFullscreenElement) document.body.classList.remove("fs-active");
    syncFullscreenLabel();
  });

  if (puzzlesBtn && sidePanelEl) {
    puzzlesBtn.addEventListener("click", () => sidePanelEl.classList.toggle("drawer-open"));
  }
  if (closePuzzlesBtn && sidePanelEl) {
    closePuzzlesBtn.addEventListener("click", () => sidePanelEl.classList.remove("drawer-open"));
  }

  renderStaticPlayfield();
  resetGame();
  requestAnimationFrame(loop);
})();
