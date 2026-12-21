(() => {
  "use strict";

  const canvas = document.getElementById("pinball-canvas");
  const ctx = canvas.getContext("2d");
  const W = canvas.width;   // 520
  const H = canvas.height;  // 820

  // UI elements
  const scoreEl = document.getElementById("score-display");
  const highScoreEl = document.getElementById("highscore-display");
  const ballEl = document.getElementById("ball-display");
  const multEl = document.getElementById("mult-display");
  const calloutEl = document.getElementById("callout-text");
  const tiltOverlay = document.getElementById("tilt-overlay");
  const gameOverOverlay = document.getElementById("gameover-overlay");
  const finalScoreEl = document.getElementById("final-score");
  const finalTrophiesEl = document.getElementById("final-trophies");
  const finalBestEl = document.getElementById("final-best");
  const playAgainBtn = document.getElementById("play-again-btn");
  const muteBtn = document.getElementById("btn-mute");
  const newBtn = document.getElementById("btn-new");
  const leftBtn = document.getElementById("btn-left");
  const rightBtn = document.getElementById("btn-right");
  const plungerBtn = document.getElementById("btn-plunger");

  const trophyEls = {
    deer: document.getElementById("trophy-deer"),
    buck: document.getElementById("trophy-buck"),
    duck: document.getElementById("trophy-duck"),
    bear: document.getElementById("trophy-bear"),
    elk: document.getElementById("trophy-elk"),
  };

  const sound = new window.PinballSound();

  // Physics constants
  const GRAVITY = 0.24;
  const BALL_R = 10;
  const SUBSTEPS = 8;
  const MAX_SPEED = 24;
  const SHOOTER_X = 489;

  // Game State
  let score = 0;
  let highScore = Number(localStorage.getItem("bigsky_pinball_highscore") || 0);
  let ballNum = 1;
  let maxBalls = 3;
  let extraBallAwarded = false;
  let multiplier = 1;
  let trophiesBagged = 0;
  let gameOver = false;
  let tilted = false;
  let tiltWarnings = 0;
  let tiltCooldown = 0;
  let shakeTime = 0;
  let shakeX = 0;
  let shakeY = 0;
  let ballSaveTimer = 0;
  let multiballTriggered = false;
  let calloutTimer = 0;
  let frameCount = 0;

  const trophies = {
    deer: false,
    buck: false,
    duck: false,
    bear: false,
    elk: false,
  };

  // Controls state
  const input = {
    left: false,
    right: false,
    plunger: false,
  };

  // Plunger state
  const plunger = {
    charge: 0, // 0..1
    charging: false,
    recoil: 0,
  };

  // Balls array (supports multiball!)
  let balls = [];

  // Visual particles & floating score popups
  const particles = [];
  const popups = [];

  // Playfield Geometry
  // Build top arch smoothly from left wall (16, 155) to right outer wall (504, 155)
  const walls = [];

  function addPolyline(pts, restitution = 0.55, isSlingshot = false, side = null) {
    for (let i = 0; i < pts.length - 1; i++) {
      walls.push({
        x1: pts[i][0],
        y1: pts[i][1],
        x2: pts[i + 1][0],
        y2: pts[i + 1][1],
        restitution,
        isSlingshot,
        side,
        flash: 0,
      });
    }
  }

  // Outer arch (top)
  const archPts = [];
  const archCx = 260;
  const archCy = 165;
  const archRx = 244;
  const archRy = 148;
  const archSteps = 28;
  for (let i = 0; i <= archSteps; i++) {
    const a = Math.PI + (Math.PI * i) / archSteps;
    archPts.push([archCx + Math.cos(a) * archRx, archCy + Math.sin(a) * archRy]);
  }
  addPolyline(archPts, 0.45);

  // Left outer wall down to drain
  addPolyline([
    [16, 165],
    [16, 650],
    [142, 742],
    [142, 830],
  ], 0.5);

  // Right outer wall (shooter lane right boundary)
  addPolyline([
    [504, 165],
    [504, 800],
    [470, 800],
  ], 0.45);

  // Shooter lane inner divider wall (separates playfield from shooter lane)
  addPolyline([
    [470, 800],
    [470, 178],
  ], 0.5);

  // Right lower wall from shooter divider into right drain
  addPolyline([
    [470, 650],
    [340, 742],
    [340, 830],
  ], 0.5);

  // Upper-left guide curve to funnel toward spinner & top lanes
  addPolyline([
    [16, 260],
    [58, 225],
    [58, 175],
  ], 0.5);

  // Left inlane guide (feeds left flipper cleanly)
  addPolyline([
    [56, 560],
    [56, 646],
    [144, 712],
  ], 0.45);

  // Right inlane guide (feeds right flipper cleanly)
  addPolyline([
    [426, 560],
    [426, 646],
    [338, 712],
  ], 0.45);

  // Left slingshot triangle
  const leftSlingPts = [
    [92, 540],
    [154, 642],
    [92, 628],
    [92, 540],
  ];
  // Active kicker face is segment 0: (92,540) -> (154,642)
  walls.push({ x1: 92, y1: 540, x2: 154, y2: 642, restitution: 1.35, isSlingshot: true, side: "left", flash: 0 });
  walls.push({ x1: 154, y1: 642, x2: 92, y2: 628, restitution: 0.6, isSlingshot: false, side: null, flash: 0 });
  walls.push({ x1: 92, y1: 628, x2: 92, y2: 540, restitution: 0.6, isSlingshot: false, side: null, flash: 0 });

  // Right slingshot triangle
  const rightSlingPts = [
    [390, 540],
    [328, 642],
    [390, 628],
    [390, 540],
  ];
  walls.push({ x1: 390, y1: 540, x2: 328, y2: 642, restitution: 1.35, isSlingshot: true, side: "right", flash: 0 });
  walls.push({ x1: 328, y1: 642, x2: 390, y2: 628, restitution: 0.6, isSlingshot: false, side: null, flash: 0 });
  walls.push({ x1: 390, y1: 628, x2: 390, y2: 540, restitution: 0.6, isSlingshot: false, side: null, flash: 0 });

  // Top M-O-N-T rollover divider fins (3 fins making 4 lanes)
  const laneDividersX = [175, 240, 305];
  laneDividersX.forEach((x) => {
    walls.push({ x1: x, y1: 72, x2: x, y2: 132, restitution: 0.55, isSlingshot: false, flash: 0 });
  });

  // One-way gate at top of shooter lane: prevents ball re-entering shooter lane from left
  const oneWayGate = { x: 470, y1: 80, y2: 178 };

  // Rollover lanes (M-O-N-T)
  const rollovers = [
    { x: 142, y: 105, r: 16, label: "M", lit: false, cooldown: 0 },
    { x: 207, y: 105, r: 16, label: "O", lit: false, cooldown: 0 },
    { x: 272, y: 105, r: 16, label: "N", lit: false, cooldown: 0 },
    { x: 337, y: 105, r: 16, label: "T", lit: false, cooldown: 0 },
  ];

  // 3 Classic Pop Bumpers (Deer, Grizzly Bear, Campfire)
  const bumpers = [
    { x: 175, y: 245, r: 28, points: 200, label: "DEER", color: "#e8621c", rim: "#ffd27a", flash: 0, pitch: 0 },
    { x: 308, y: 245, r: 28, points: 250, label: "BEAR", color: "#6b3e1b", rim: "#f2c15a", flash: 0, pitch: 1 },
    { x: 241, y: 342, r: 30, points: 300, label: "CAMP", color: "#b8321a", rim: "#ffdf78", flash: 0, pitch: 2 },
  ];

  // Drop Target Banks
  // Left Bank: Whitetail & Mule Deer (3 targets)
  const deerTargets = [
    { x: 48, y: 330, r: 13, down: false, flash: 0, label: "W" },
    { x: 48, y: 372, r: 13, down: false, flash: 0, label: "T" },
    { x: 48, y: 414, r: 13, down: false, flash: 0, label: "M" },
  ];
  let deerResetTimer = 0;

  // Right Bank: 6x6 Bull Elk (3 targets)
  const elkTargets = [
    { x: 438, y: 330, r: 13, down: false, flash: 0, label: "E" },
    { x: 438, y: 372, r: 13, down: false, flash: 0, label: "L" },
    { x: 438, y: 414, r: 13, down: false, flash: 0, label: "K" },
  ];
  let elkResetTimer = 0;

  // Grizzly Trail Spinner (upper left lane)
  const spinner = {
    x: 92,
    y: 235,
    w: 38,
    angle: 0,
    angVel: 0,
    spins: 0,
  };

  // Montana Log Cabin Kickout Hole (upper right)
  const kickout = {
    x: 396,
    y: 220,
    r: 16,
    holdTimer: 0,
    heldBall: null,
    cooldown: 0,
    flash: 0,
  };

  // Flippers
  const flippers = [
    {
      side: "left",
      x: 146,
      y: 726,
      len: 80,
      radius: 9,
      restAngle: 0.46,
      activeAngle: -0.56,
      angle: 0.46,
      prevAngle: 0.46,
      angVel: 0,
    },
    {
      side: "right",
      x: 336,
      y: 726,
      len: 80,
      radius: 9,
      restAngle: Math.PI - 0.46,
      activeAngle: Math.PI + 0.56,
      angle: Math.PI - 0.46,
      prevAngle: Math.PI - 0.46,
      angVel: 0,
    },
  ];

  // Offscreen static playfield background artwork for crisp 60fps rendering
  const bgCanvas = document.createElement("canvas");
  bgCanvas.width = W;
  bgCanvas.height = H;
  const bgCtx = bgCanvas.getContext("2d");

  function renderStaticPlayfield() {
    const g = bgCtx;

    // Vintage Montana Pine-Green + Warm Amber Sunburst Wood Playfield
    const bgGrad = g.createRadialGradient(242, 410, 35, 242, 420, 480);
    bgGrad.addColorStop(0, "#2f5732");
    bgGrad.addColorStop(0.55, "#1b3821");
    bgGrad.addColorStop(1, "#0f1e13");
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, W, H);

    // Subtle vintage sunburst rays from center
    g.save();
    g.translate(242, 460);
    for (let i = 0; i < 16; i++) {
      g.rotate(Math.PI / 8);
      g.fillStyle = i % 2 === 0 ? "rgba(255, 214, 128, 0.035)" : "rgba(0,0,0,0.03)";
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(-24, -480);
      g.lineTo(24, -480);
      g.closePath();
      g.fill();
    }
    g.restore();

    // Distant Montana Rockies / Bitterroot Mountain Range silhouette
    g.save();
    g.fillStyle = "rgba(18, 34, 24, 0.65)";
    g.beginPath();
    g.moveTo(20, 465);
    g.lineTo(75, 395);
    g.lineTo(125, 435);
    g.lineTo(195, 358);
    g.lineTo(255, 418);
    g.lineTo(318, 366);
    g.lineTo(385, 425);
    g.lineTo(445, 388);
    g.lineTo(468, 465);
    g.closePath();
    g.fill();

    // Snow caps
    g.fillStyle = "rgba(244, 228, 193, 0.22)";
    const peaks = [
      [195, 358, 175, 382, 214, 382],
      [318, 366, 298, 389, 336, 389],
      [75, 395, 62, 412, 88, 412],
    ];
    peaks.forEach(([px, py, lx, ly, rx, ry]) => {
      g.beginPath();
      g.moveTo(px, py);
      g.lineTo(lx, ly);
      g.lineTo(px, ly - 5);
      g.lineTo(rx, ry);
      g.closePath();
      g.fill();
    });
    g.restore();

    // Stylized Montana State Outline in center playfield
    g.save();
    g.translate(152, 462);
    g.scale(1.05, 1.05);
    g.fillStyle = "rgba(212, 166, 74, 0.14)";
    g.strokeStyle = "rgba(240, 200, 110, 0.45)";
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(12, 8);
    g.lineTo(165, 12);
    g.lineTo(162, 92);
    g.lineTo(52, 90);
    g.lineTo(48, 82);
    g.lineTo(36, 86);
    g.lineTo(25, 74);
    g.lineTo(14, 66);
    g.lineTo(18, 52);
    g.lineTo(6, 38);
    g.lineTo(12, 22);
    g.closePath();
    g.fill();
    g.stroke();

    // "MONTANA" & "BIG SKY COUNTRY" vintage badge text inside state
    g.fillStyle = "rgba(248, 225, 170, 0.65)";
    g.font = "bold 17px Georgia, serif";
    g.textAlign = "center";
    g.fillText("MONTANA", 92, 48);
    g.font = "bold 9px 'Trebuchet MS', sans-serif";
    g.fillStyle = "rgba(232, 148, 58, 0.8)";
    g.fillText("★ BIG SKY HUNT '78 ★", 92, 65);
    g.fillStyle = "rgba(214, 232, 200, 0.45)";
    g.font = "bold 8px 'Trebuchet MS', sans-serif";
    g.fillText("TREASURE STATE", 92, 79);
    g.restore();

    // Vintage Wildlife Silhouettes on the Playfield
    // 1) Whitetail Deer Buck silhouette (left mid)
    drawDeerSilhouette(g, 116, 442, 0.72, "rgba(244, 212, 145, 0.28)");
    // 2) Grizzly Bear silhouette (center-upper under bumpers)
    drawBearSilhouette(g, 241, 412, 0.75, "rgba(244, 212, 145, 0.24)");
    // 3) Bull Elk silhouette (right mid)
    drawElkSilhouette(g, 376, 442, 0.72, "rgba(244, 212, 145, 0.28)");

    // Pine trees bordering lower corners
    drawPineTree(g, 36, 515, 1.0);
    drawPineTree(g, 446, 515, 1.0);

    // Painted playfield labels
    g.save();
    g.textAlign = "center";
    g.font = "bold 10px 'Trebuchet MS', sans-serif";
    g.fillStyle = "rgba(255, 222, 150, 0.75)";
    g.fillText("DEER", 48, 308);
    g.fillText("ELK", 438, 308);
    g.fillText("GRIZZLY", 92, 206);
    g.fillText("TRAIL", 92, 217);
    g.fillText("CABIN", 396, 192);
    g.fillText("1500", 396, 250);
    g.restore();

    // Shooter lane wooden plank backing
    g.fillStyle = "#2b190d";
    g.fillRect(470, 165, 34, 635);
    g.strokeStyle = "#8c6623";
    g.lineWidth = 2;
    g.strokeRect(471, 178, 32, 622);

    // Shooter lane distance ticks
    g.strokeStyle = "rgba(212, 166, 74, 0.35)";
    g.lineWidth = 1;
    for (let y = 240; y < 740; y += 35) {
      g.beginPath();
      g.moveTo(476, y);
      g.lineTo(498, y);
      g.stroke();
    }
  }

  function drawDeerSilhouette(g, x, y, scale, color) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.fillStyle = color;
    // Body
    g.beginPath();
    g.ellipse(0, 8, 22, 10, 0, 0, Math.PI * 2);
    g.fill();
    // Neck & head
    g.beginPath();
    g.moveTo(12, 2);
    g.lineTo(22, -16);
    g.lineTo(32, -14);
    g.lineTo(28, -8);
    g.lineTo(20, 6);
    g.closePath();
    g.fill();
    // Legs
    g.fillRect(-16, 14, 4, 18);
    g.fillRect(-8, 14, 4, 18);
    g.fillRect(8, 14, 4, 18);
    g.fillRect(15, 14, 4, 18);
    // Antlers
    g.strokeStyle = color;
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(22, -16);
    g.lineTo(15, -30);
    g.lineTo(22, -36);
    g.moveTo(18, -24);
    g.lineTo(26, -29);
    g.moveTo(24, -16);
    g.lineTo(28, -29);
    g.stroke();
    g.restore();
  }

  function drawBearSilhouette(g, x, y, scale, color) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.fillStyle = color;
    // Grizzly hump & body
    g.beginPath();
    g.ellipse(0, 6, 26, 14, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.arc(-8, -4, 10, 0, Math.PI * 2);
    g.fill();
    // Head & snout
    g.beginPath();
    g.arc(-24, 0, 9, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(-32, 3, 6, 4, 0, 0, Math.PI * 2);
    g.fill();
    // Ears
    g.beginPath();
    g.arc(-21, -8, 3, 0, Math.PI * 2);
    g.fill();
    // Legs
    g.fillRect(-20, 14, 7, 14);
    g.fillRect(-8, 15, 7, 13);
    g.fillRect(8, 14, 7, 14);
    g.fillRect(18, 14, 7, 14);
    g.restore();
  }

  function drawElkSilhouette(g, x, y, scale, color) {
    g.save();
    g.translate(x, y);
    g.scale(-scale, scale); // face left toward center
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(0, 8, 25, 11, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(14, 0);
    g.lineTo(24, -18);
    g.lineTo(35, -15);
    g.lineTo(31, -8);
    g.lineTo(22, 8);
    g.closePath();
    g.fill();
    g.fillRect(-18, 15, 4, 19);
    g.fillRect(-9, 15, 4, 19);
    g.fillRect(9, 15, 4, 19);
    g.fillRect(17, 15, 4, 19);
    // Big 6x6 rack swept back
    g.strokeStyle = color;
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(23, -17);
    g.quadraticCurveTo(10, -34, -8, -32);
    g.moveTo(17, -26);
    g.lineTo(19, -37);
    g.moveTo(10, -30);
    g.lineTo(8, -41);
    g.moveTo(2, -32);
    g.lineTo(-2, -41);
    g.stroke();
    g.restore();
  }

  function drawPineTree(g, x, y, s) {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    g.fillStyle = "rgba(12, 26, 15, 0.85)";
    for (let i = 0; i < 3; i++) {
      const top = -32 + i * 11;
      const w = 9 + i * 5;
      g.beginPath();
      g.moveTo(0, top);
      g.lineTo(-w, top + 16);
      g.lineTo(w, top + 16);
      g.closePath();
      g.fill();
    }
    g.fillStyle = "rgba(72, 42, 20, 0.8)";
    g.fillRect(-2.5, 6, 5, 10);
    g.restore();
  }

  // Helpers
  function setCallout(text, duration = 180) {
    calloutEl.textContent = text;
    calloutTimer = duration;
  }

  function addScore(pts, x, y, color = "#ffd966") {
    const gained = Math.round(pts * multiplier);
    score += gained;
    if (score > highScore) {
      highScore = score;
      localStorage.setItem("bigsky_pinball_highscore", String(highScore));
    }
    if (!extraBallAwarded && score >= 25000) {
      extraBallAwarded = true;
      maxBalls += 1;
      sound.fanfare();
      setCallout("★ 25,000 PTS! EXTRA BALL AWARDED! ★", 260);
      spawnPopup(242, 300, "EXTRA BALL!", "#45e06f");
    }
    if (x !== undefined && y !== undefined) {
      spawnPopup(x, y, "+" + gained, color);
    }
    updateHUD();
  }

  function spawnPopup(x, y, text, color = "#ffe680") {
    popups.push({ x, y, text, color, vy: -1.1, life: 48, maxLife: 48 });
  }

  function spawnSparks(x, y, color = "#ffbe3b", count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1.5 + Math.random() * 4.2;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 16 + Math.random() * 14,
        maxLife: 30,
        color,
        r: 1.5 + Math.random() * 2.2,
      });
    }
  }

  function updateHUD() {
    scoreEl.textContent = String(score).padStart(6, "0");
    highScoreEl.textContent = String(highScore).padStart(6, "0");
    ballEl.textContent = `${Math.min(ballNum, maxBalls)} / ${maxBalls}`;
    multEl.textContent = `${multiplier}X`;

    Object.keys(trophyEls).forEach((k) => {
      if (trophyEls[k]) {
        trophyEls[k].classList.toggle("lit", !!trophies[k]);
      }
    });
  }

  function awardTrophy(key, title) {
    if (!trophies[key]) {
      trophies[key] = true;
      trophiesBagged += 1;
      sound.fanfare();
      setCallout(`★ TROPHY BAGGED: ${title}! ★`, 240);
      updateHUD();
      checkMultiball();
    }
  }

  function checkMultiball() {
    if (multiballTriggered) return;
    const count = ["deer", "buck", "duck", "bear"].filter((k) => trophies[k]).length;
    if (count >= 3) {
      multiballTriggered = true;
      trophies.elk = true;
      trophiesBagged += 1;
      sound.fanfare();
      setCallout("★ BIG SKY MULTIBALL! 2-BALL FRENZY! ★", 300);
      spawnPopup(242, 340, "MULTIBALL!", "#ffae2b");
      // Launch a 2nd ball from the Cabin Kickout Hole
      balls.push({
        x: kickout.x - 14,
        y: kickout.y + 10,
        vx: -5.5 - Math.random() * 2,
        vy: 3.5 + Math.random() * 2,
        inShooter: false,
        launched: true,
        trail: [],
      });
      spawnSparks(kickout.x, kickout.y, "#ffae2b", 22);
      updateHUD();
    }
  }

  function spawnShooterBall() {
    balls.push({
      x: SHOOTER_X,
      y: 748,
      vx: 0,
      vy: 0,
      inShooter: true,
      launched: false,
      trail: [],
    });
    ballSaveTimer = 0;
    tilted = false;
    tiltWarnings = 0;
    tiltOverlay.classList.add("hidden");
    setCallout("HOLD SPACE / ↓ AND RELEASE TO LAUNCH!", 260);
  }

  function resetGame() {
    score = 0;
    ballNum = 1;
    maxBalls = 3;
    extraBallAwarded = false;
    multiplier = 1;
    trophiesBagged = 0;
    gameOver = false;
    tilted = false;
    tiltWarnings = 0;
    multiballTriggered = false;
    balls = [];
    particles.length = 0;
    popups.length = 0;
    Object.keys(trophies).forEach((k) => (trophies[k] = false));
    rollovers.forEach((r) => (r.lit = false));
    deerTargets.forEach((t) => (t.down = false));
    elkTargets.forEach((t) => (t.down = false));
    kickout.heldBall = null;
    kickout.holdTimer = 0;
    gameOverOverlay.classList.add("hidden");
    tiltOverlay.classList.add("hidden");
    spawnShooterBall();
    updateHUD();
  }

  function nudgeTable() {
    if (gameOver || tilted) return;
    if (tiltCooldown > 0) return;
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

    setCallout(`DANGER! CABINET NUDGE (${tiltWarnings}/2)`, 110);
    balls.forEach((b) => {
      if (!b.inShooter) {
        b.vx += (Math.random() - 0.5) * 4.5;
        b.vy -= 2.2;
      }
    });
  }

  // Geometry collision helpers
  function closestPointOnSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return { x: x1, y: y1, t: 0 };
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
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

    // Push ball out of wall
    const overlap = BALL_R - dist;
    ball.x += nx * overlap;
    ball.y += ny * overlap;

    const vn = ball.vx * nx + ball.vy * ny;
    if (vn < 0) {
      ball.vx -= (1 + restitution) * vn * nx;
      ball.vy -= (1 + restitution) * vn * ny;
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

    // Separate ball from flipper
    ball.x += nx * (minDist - dist + 0.5);
    ball.y += ny * (minDist - dist + 0.5);

    // Flipper surface velocity at contact point
    const rx = cp.x - f.x;
    const ry = cp.y - f.y;
    const surfVx = -f.angVel * ry;
    const surfVy = f.angVel * rx;

    const relVx = ball.vx - surfVx;
    const relVy = ball.vy - surfVy;
    const vn = relVx * nx + relVy * ny;

    if (vn < 0) {
      const bounce = 0.55;
      ball.vx -= (1 + bounce) * vn * nx;
      ball.vy -= (1 + bounce) * vn * ny;

      // Extra upward crispness when actively swinging up
      if (Math.abs(f.angVel) > 0.04) {
        const leverage = 0.45 + 0.75 * cp.t;
        ball.vx += surfVx * 0.42 * leverage;
        ball.vy += surfVy * 0.42 * leverage;
      }
    }
  }

  function stepPhysics() {
    frameCount += 1;
    if (tiltCooldown > 0) tiltCooldown -= 1;
    if (ballSaveTimer > 0) ballSaveTimer -= 1;
    if (calloutTimer > 0) {
      calloutTimer -= 1;
      if (calloutTimer === 0 && !gameOver) {
        calloutEl.textContent = "BIG SKY HUNT '78 — SHOOT FOR TROPHIES!";
      }
    }

    // Screen shake decay
    if (shakeTime > 0) {
      shakeTime -= 1;
      shakeX = (Math.random() - 0.5) * 8;
      shakeY = (Math.random() - 0.5) * 6;
    } else {
      shakeX = 0;
      shakeY = 0;
    }

    // Plunger logic
    if (input.plunger && !gameOver) {
      plunger.charging = true;
      plunger.charge = Math.min(1, plunger.charge + 0.025);
    } else if (plunger.charging) {
      // Released! Fire any ball resting in the shooter lane
      const power = 0.35 + plunger.charge * 0.65;
      balls.forEach((b) => {
        if (b.inShooter && b.y > 680) {
          b.vy = -(16.5 + power * 7.8);
          b.vx = (Math.random() - 0.5) * 0.3;
          b.launched = true;
          ballSaveTimer = 600; // 10 seconds Ball Save!
          sound.plunger(power);
          setCallout("BALL LAUNCHED! AIM FOR M-O-N-T LANES!", 150);
        }
      });
      plunger.recoil = plunger.charge;
      plunger.charge = 0;
      plunger.charging = false;
    }
    plunger.recoil *= 0.78;

    // Target reset timers
    if (deerResetTimer > 0) {
      deerResetTimer -= 1;
      if (deerResetTimer === 0) {
        deerTargets.forEach((t) => (t.down = false));
      }
    }
    if (elkResetTimer > 0) {
      elkResetTimer -= 1;
      if (elkResetTimer === 0) {
        elkTargets.forEach((t) => (t.down = false));
      }
    }

    // Spinner physics
    if (Math.abs(spinner.angVel) > 0.02) {
      const prevHalf = Math.floor(spinner.angle / Math.PI);
      spinner.angle += spinner.angVel;
      spinner.angVel *= 0.965;
      const currHalf = Math.floor(spinner.angle / Math.PI);
      if (currHalf !== prevHalf) {
        spinner.spins += 1;
        sound.spinner();
        addScore(150, spinner.x, spinner.y - 14, "#ffd97d");
        if (spinner.spins >= 6) {
          awardTrophy("bear", "BOB MARSHALL GRIZZLY");
        }
      }
    } else {
      spinner.angVel = 0;
    }

    // Cabin Kickout Hole timer
    if (kickout.cooldown > 0) kickout.cooldown -= 1;
    if (kickout.flash > 0) kickout.flash -= 1;
    if (kickout.heldBall) {
      kickout.holdTimer -= 1;
      kickout.heldBall.x = kickout.x;
      kickout.heldBall.y = kickout.y;
      kickout.heldBall.vx = 0;
      kickout.heldBall.vy = 0;
      if (kickout.holdTimer <= 0) {
        const b = kickout.heldBall;
        kickout.heldBall = null;
        kickout.cooldown = 35;
        b.vx = -6.5 - Math.random() * 2.5;
        b.vy = 4.2 + Math.random() * 2.2;
        sound.kickout();
        spawnSparks(kickout.x, kickout.y, "#ffae2b", 18);
      }
    }

    // Visual flash decay
    bumpers.forEach((b) => { if (b.flash > 0) b.flash -= 1; });
    walls.forEach((w) => { if (w.flash > 0) w.flash -= 1; });
    rollovers.forEach((r) => { if (r.cooldown > 0) r.cooldown -= 1; });
    deerTargets.forEach((t) => { if (t.flash > 0) t.flash -= 1; });
    elkTargets.forEach((t) => { if (t.flash > 0) t.flash -= 1; });

    // Sub-stepped ball & flipper simulation
    const dt = 1 / SUBSTEPS;
    for (let s = 0; s < SUBSTEPS; s++) {
      // Update flippers smoothly across substeps
      flippers.forEach((f) => {
        f.prevAngle = f.angle;
        const pressed = !tilted && !gameOver && (f.side === "left" ? input.left : input.right);
        const target = pressed ? f.activeAngle : f.restAngle;
        const diff = target - f.angle;
        const speed = pressed ? 0.36 : 0.22;
        const step = Math.sign(diff) * Math.min(Math.abs(diff), speed * dt * 4.5);
        f.angle += step;
        f.angVel = (f.angle - f.prevAngle) / dt;
      });

      // Update balls
      for (let bi = 0; bi < balls.length; bi++) {
        const ball = balls[bi];
        if (ball === kickout.heldBall) continue;

        ball.vy += GRAVITY * dt;
        // Mild air drag
        ball.vx *= 1 - 0.0012 * dt;
        ball.vy *= 1 - 0.0012 * dt;

        // Clamp speed
        const spd = Math.hypot(ball.vx, ball.vy);
        if (spd > MAX_SPEED) {
          ball.vx = (ball.vx / spd) * MAX_SPEED;
          ball.vy = (ball.vy / spd) * MAX_SPEED;
        }

        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;

        // Keep ball resting cleanly on plunger head when in shooter lane
        if (ball.inShooter) {
          const plungerY = 758 + plunger.charge * 36;
          if (ball.y > plungerY - BALL_R) {
            ball.y = plungerY - BALL_R;
            if (ball.vy > 0) ball.vy = 0;
          }
          if (ball.x < 462) {
            ball.inShooter = false;
          }
        }

        // One-way gate at top of shooter lane: block re-entry from playfield side
        if (!ball.inShooter && ball.y > oneWayGate.y1 && ball.y < oneWayGate.y2) {
          if (ball.x + BALL_R > oneWayGate.x && ball.vx > 0) {
            ball.x = oneWayGate.x - BALL_R;
            ball.vx = -Math.abs(ball.vx) * 0.6;
          }
        }

        // Wall collisions
        for (let wi = 0; wi < walls.length; wi++) {
          const w = walls[wi];
          const hit = collideCircleSegment(
            ball,
            w.x1,
            w.y1,
            w.x2,
            w.y2,
            w.restitution,
            w.isSlingshot ? 4.8 : 0
          );
          if (hit && w.isSlingshot) {
            w.flash = 12;
            sound.slingshot();
            addScore(100, ball.x, ball.y - 12, "#ffae2b");
            spawnSparks(ball.x, ball.y, "#ffae2b", 8);
          }
        }

        // Flipper collisions
        flippers.forEach((f) => collideFlipper(ball, f));

        // Pop bumper collisions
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
            const kickSpeed = 10.2;
            ball.vx = nx * kickSpeed + (Math.random() - 0.5) * 1.2;
            ball.vy = ny * kickSpeed + (Math.random() - 0.5) * 1.2;
            bp.flash = 14;
            sound.bumper(bp.pitch);
            addScore(bp.points, bp.x, bp.y - bp.r - 8, bp.rim);
            spawnSparks(ball.x, ball.y, bp.rim, 12);
          }
        }

        // Left Deer Drop Targets
        deerTargets.forEach((t) => {
          if (t.down) return;
          const dx = ball.x - t.x;
          const dy = ball.y - t.y;
          const dist = Math.hypot(dx, dy);
          const minD = BALL_R + t.r;
          if (dist < minD && dist > 0) {
            const nx = dx / dist;
            const ny = dy / dist;
            ball.x = t.x + nx * (minD + 0.5);
            ball.y = t.y + ny * (minD + 0.5);
            ball.vx = Math.abs(nx) * 7.5 + 2.5;
            ball.vy = ny * 5.5;
            t.down = true;
            t.flash = 16;
            sound.targetHit("buck");
            addScore(500, t.x + 18, t.y, "#ffd27a");
            spawnSparks(t.x, t.y, "#ffae2b", 12);

            if (deerTargets.every((dtItem) => dtItem.down)) {
              addScore(2500, 120, 360, "#45e06f");
              awardTrophy("deer", "WHITETAIL & MULE DEER");
              deerResetTimer = 90;
            }
          }
        });

        // Right Bull Elk Drop Targets
        elkTargets.forEach((t) => {
          if (t.down) return;
          const dx = ball.x - t.x;
          const dy = ball.y - t.y;
          const dist = Math.hypot(dx, dy);
          const minD = BALL_R + t.r;
          if (dist < minD && dist > 0) {
            const nx = dx / dist;
            const ny = dy / dist;
            ball.x = t.x + nx * (minD + 0.5);
            ball.y = t.y + ny * (minD + 0.5);
            ball.vx = -Math.abs(nx) * 7.5 - 2.5;
            ball.vy = ny * 5.5;
            t.down = true;
            t.flash = 16;
            sound.targetHit("buck");
            addScore(500, t.x - 18, t.y, "#ffd27a");
            spawnSparks(t.x, t.y, "#ffae2b", 12);

            if (elkTargets.every((etItem) => etItem.down)) {
              addScore(2500, 360, 360, "#45e06f");
              awardTrophy("buck", "6x6 BULL ELK");
              elkResetTimer = 90;
            }
          }
        });

        // M-O-N-T Top Rollovers
        rollovers.forEach((r, idx) => {
          if (r.cooldown > 0) return;
          const d = Math.hypot(ball.x - r.x, ball.y - r.y);
          if (d < r.r + BALL_R * 0.4) {
            r.cooldown = 35;
            r.lit = true;
            sound.rollover(idx);
            addScore(350, r.x, r.y + 18, "#7ef79d");
            if (rollovers.every((ro) => ro.lit)) {
              multiplier = Math.min(5, multiplier + 1);
              addScore(2000, 240, 145, "#45e06f");
              awardTrophy("duck", "YELLOWSTONE MALLARDS");
              sound.targetHit("duck");
              setCallout(`M-O-N-T COMPLETE! BONUS NOW ${multiplier}X!`, 200);
              rollovers.forEach((ro) => (ro.lit = false));
            }
          }
        });

        // Grizzly Trail Spinner trigger
        if (
          Math.abs(ball.x - spinner.x) < spinner.w * 0.55 &&
          Math.abs(ball.y - spinner.y) < 10 &&
          Math.abs(ball.vy) > 1.5
        ) {
          spinner.angVel = Math.max(Math.abs(spinner.angVel), Math.min(1.1, Math.abs(ball.vy) * 0.085));
        }

        // Montana Log Cabin Kickout Hole
        if (!kickout.heldBall && kickout.cooldown === 0) {
          const d = Math.hypot(ball.x - kickout.x, ball.y - kickout.y);
          if (d < kickout.r) {
            kickout.heldBall = ball;
            kickout.holdTimer = 42;
            kickout.flash = 42;
            sound.fanfare();
            addScore(1500, kickout.x - 10, kickout.y - 22, "#ffdf6b");
            setCallout("MONTANA CABIN BONUS! +1,500 PTS!", 160);
          }
        }

        // Ball-to-ball collision (during Multiball)
        for (let bj = bi + 1; bj < balls.length; bj++) {
          const b2 = balls[bj];
          if (b2 === kickout.heldBall) continue;
          const dx = b2.x - ball.x;
          const dy = b2.y - ball.y;
          const d = Math.hypot(dx, dy);
          if (d < BALL_R * 2 && d > 0) {
            const nx = dx / d;
            const ny = dy / d;
            const overlap = (BALL_R * 2 - d) * 0.5;
            ball.x -= nx * overlap;
            ball.y -= ny * overlap;
            b2.x += nx * overlap;
            b2.y += ny * overlap;
            const dvx = ball.vx - b2.vx;
            const dvy = ball.vy - b2.vy;
            const imp = dvx * nx + dvy * ny;
            if (imp > 0) {
              ball.vx -= imp * nx;
              ball.vy -= imp * ny;
              b2.vx += imp * nx;
              b2.vy += imp * ny;
            }
          }
        }
      }
    }

    // Update trails and check drained balls
    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i];
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 8) b.trail.shift();

      if (b.y > H + 26) {
        balls.splice(i, 1);
        if (balls.length === 0) {
          // Check Ball Save!
          if (ballSaveTimer > 0 && !tilted) {
            sound.kickout();
            setCallout("★ BALL SAVED! SHOOT AGAIN! ★", 200);
            spawnPopup(242, 650, "BALL SAVED!", "#45e06f");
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
              finalTrophiesEl.textContent = String(trophiesBagged);
              finalBestEl.textContent = highScore.toLocaleString();
              gameOverOverlay.classList.remove("hidden");
              setCallout("GAME OVER — PRESS ENTER TO PLAY AGAIN!", 9999);
            }
          }
        }
      }
    }

    // Update particles & floating popups
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.life -= 1;
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.y += pop.vy;
      pop.life -= 1;
      if (pop.life <= 0) popups.splice(i, 1);
    }
  }

  function draw() {
    ctx.save();
    ctx.translate(shakeX, shakeY);

    // Draw cached Montana playfield art
    ctx.drawImage(bgCanvas, 0, 0);

    // Ball Save blinking insert above drain
    const saveLit = ballSaveTimer > 0 && (ballSaveTimer > 150 || Math.floor(frameCount / 8) % 2 === 0);
    ctx.save();
    ctx.beginPath();
    ctx.arc(241, 682, 22, 0, Math.PI * 2);
    ctx.fillStyle = saveLit ? "rgba(255, 190, 40, 0.9)" : "rgba(20, 15, 10, 0.65)";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = saveLit ? "#fff2b3" : "#785a2a";
    ctx.stroke();
    ctx.fillStyle = saveLit ? "#2b1200" : "#8b7550";
    ctx.font = "bold 8px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SHOOT", 241, 680);
    ctx.fillText("AGAIN", 241, 690);
    ctx.restore();

    // Draw Multiplier Lamps in center-lower diamond
    const multCoords = [
      { x: 241, y: 610, label: "2X", active: multiplier >= 2 },
      { x: 205, y: 584, label: "3X", active: multiplier >= 3 },
      { x: 277, y: 584, label: "4X", active: multiplier >= 4 },
      { x: 241, y: 558, label: "5X", active: multiplier >= 5 },
    ];
    multCoords.forEach((m) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(m.x, m.y, 13, 0, Math.PI * 2);
      ctx.fillStyle = m.active ? "#ffae2b" : "#15120d";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = m.active ? "#fff4bd" : "#705327";
      ctx.stroke();
      ctx.fillStyle = m.active ? "#241100" : "#8f754d";
      ctx.font = "bold 10px 'Courier New', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(m.label, m.x, m.y + 1);
      ctx.restore();
    });

    // Draw M-O-N-T Top Rollovers
    rollovers.forEach((r) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(r.x, r.y, 15, 0, Math.PI * 2);
      ctx.fillStyle = r.lit ? "#45e06f" : "#131b14";
      ctx.fill();
      if (r.lit) {
        ctx.shadowColor = "#45e06f";
        ctx.shadowBlur = 14;
      }
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = r.lit ? "#e8ffec" : "#8a6d36";
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = r.lit ? "#0a2410" : "#d8c49a";
      ctx.font = "bold 14px 'Courier New', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(r.label, r.x, r.y + 1);
      ctx.restore();
    });

    // Draw Montana Log Cabin Kickout Hole
    ctx.save();
    ctx.beginPath();
    ctx.arc(kickout.x, kickout.y, kickout.r + 4, 0, Math.PI * 2);
    ctx.fillStyle = kickout.flash > 0 ? "#ffae2b" : "#5e3616";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(kickout.x, kickout.y, kickout.r - 2, 0, Math.PI * 2);
    ctx.fillStyle = "#080604";
    ctx.fill();
    ctx.strokeStyle = "#e3b354";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Draw Grizzly Trail Spinner
    ctx.save();
    ctx.translate(spinner.x, spinner.y);
    const scaleY = Math.max(0.18, Math.abs(Math.cos(spinner.angle)));
    ctx.fillStyle = "#d99d3b";
    ctx.strokeStyle = "#fff1c2";
    ctx.lineWidth = 1.5;
    ctx.fillRect(-spinner.w / 2, -6 * scaleY, spinner.w, 12 * scaleY);
    ctx.strokeRect(-spinner.w / 2, -6 * scaleY, spinner.w, 12 * scaleY);
    // Spinner posts
    ctx.fillStyle = "#c9c9c9";
    ctx.beginPath();
    ctx.arc(-spinner.w / 2 - 3, 0, 4, 0, Math.PI * 2);
    ctx.arc(spinner.w / 2 + 3, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Draw Left (Deer) & Right (Elk) Drop Targets
    const drawTargetBank = (list, activeColor) => {
      list.forEach((t) => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
        if (t.down) {
          ctx.fillStyle = "rgba(18, 14, 10, 0.7)";
          ctx.strokeStyle = "#5c4623";
        } else {
          ctx.fillStyle = t.flash > 0 ? "#fff0a8" : activeColor;
          ctx.strokeStyle = "#ffe6a8";
          ctx.shadowColor = activeColor;
          ctx.shadowBlur = 8;
        }
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = t.down ? "#6b5a3c" : "#1c0d04";
        ctx.font = "bold 11px 'Courier New', monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(t.label, t.x, t.y + 1);
        ctx.restore();
      });
    };
    drawTargetBank(deerTargets, "#e87822");
    drawTargetBank(elkTargets, "#d4a64a");

    // Draw Slingshot bodies (filled vintage rubber triangles)
    const drawSling = (pts, side) => {
      const activeWall = walls.find((w) => w.isSlingshot && w.side === side);
      const lit = activeWall && activeWall.flash > 0;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      ctx.lineTo(pts[1][0], pts[1][1]);
      ctx.lineTo(pts[2][0], pts[2][1]);
      ctx.closePath();
      ctx.fillStyle = lit ? "#ffae2b" : "#3a2210";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = lit ? "#fff5c0" : "#e8621c";
      ctx.stroke();
      ctx.restore();
    };
    drawSling(leftSlingPts, "left");
    drawSling(rightSlingPts, "right");

    // Draw Playfield Brass Rails & Walls
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    walls.forEach((w) => {
      if (w.isSlingshot) return;
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
      ctx.strokeStyle = "#d4a64a";
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = "#fff1c2";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });
    ctx.restore();

    // Draw One-Way Gate wire at top of shooter lane
    ctx.save();
    ctx.strokeStyle = "rgba(255, 220, 140, 0.55)";
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(oneWayGate.x, oneWayGate.y1);
    ctx.lineTo(oneWayGate.x, oneWayGate.y2);
    ctx.stroke();
    ctx.restore();

    // Draw Pop Bumpers (Deer, Grizzly Bear, Campfire)
    bumpers.forEach((bp) => {
      const lit = bp.flash > 0;
      const r = bp.r + (lit ? 3.5 : 0);
      ctx.save();
      if (lit) {
        ctx.shadowColor = "#ffbe3b";
        ctx.shadowBlur = 22;
      }
      // Outer brass ring
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, r, 0, Math.PI * 2);
      ctx.fillStyle = lit ? "#fff0a8" : bp.rim;
      ctx.fill();

      // Inner colored cap
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, r - 5, 0, Math.PI * 2);
      ctx.fillStyle = lit ? "#ff7722" : bp.color;
      ctx.fill();

      // Starburst center emblem
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, r - 13, 0, Math.PI * 2);
      ctx.fillStyle = "#1d120a";
      ctx.fill();
      ctx.strokeStyle = bp.rim;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = "#ffe8b0";
      ctx.font = "bold 9px 'Trebuchet MS', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(bp.label, bp.x, bp.y);
      ctx.restore();
    });

    // Draw Spring Plunger
    const plungerHeadY = 758 + plunger.charge * 36 - plunger.recoil * 12;
    ctx.save();
    // Coiled brass spring
    ctx.strokeStyle = "#c99a3c";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    const coils = 7;
    const springTop = plungerHeadY + 10;
    const springBottom = 798;
    for (let i = 0; i <= coils; i++) {
      const sy = springTop + ((springBottom - springTop) * i) / coils;
      const sx = SHOOTER_X + (i % 2 === 0 ? -7 : 7);
      if (i === 0) ctx.moveTo(SHOOTER_X, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Plunger flat rubber tip
    ctx.fillStyle = "#e8621c";
    ctx.fillRect(SHOOTER_X - 10, plungerHeadY, 20, 10);
    ctx.strokeStyle = "#ffd980";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(SHOOTER_X - 10, plungerHeadY, 20, 10);

    // Power meter bar beside shooter lane when charging
    if (plunger.charge > 0) {
      ctx.fillStyle = "rgba(0,0,0,0.7)";
      ctx.fillRect(455, 670, 9, 95);
      const fillH = plunger.charge * 91;
      const pGrad = ctx.createLinearGradient(0, 761, 0, 672);
      pGrad.addColorStop(0, "#45e06f");
      pGrad.addColorStop(0.5, "#ffae2b");
      pGrad.addColorStop(1, "#ff3b2f");
      ctx.fillStyle = pGrad;
      ctx.fillRect(457, 763 - fillH, 5, fillH);
    }
    ctx.restore();

    // Draw Flippers
    flippers.forEach((f) => {
      const x2 = f.x + Math.cos(f.angle) * f.len;
      const y2 = f.y + Math.sin(f.angle) * f.len;
      ctx.save();
      ctx.lineCap = "round";
      // Shadow
      ctx.beginPath();
      ctx.moveTo(f.x, f.y + 4);
      ctx.lineTo(x2, y2 + 4);
      ctx.strokeStyle = "rgba(0,0,0,0.5)";
      ctx.lineWidth = f.radius * 2 + 2;
      ctx.stroke();

      // Outer blaze orange rubber
      ctx.beginPath();
      ctx.moveTo(f.x, f.y);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = "#e8621c";
      ctx.lineWidth = f.radius * 2;
      ctx.stroke();

      // Inner vintage ivory flipper bat
      ctx.beginPath();
      ctx.moveTo(f.x, f.y);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = "#f5e3ba";
      ctx.lineWidth = f.radius * 1.15;
      ctx.stroke();

      // Brass pivot bolt
      ctx.beginPath();
      ctx.arc(f.x, f.y, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = "#d4a64a";
      ctx.fill();
      ctx.strokeStyle = "#5c3f11";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    });

    // Draw Silver Steel Pinballs + Motion Trails
    balls.forEach((b) => {
      // Trail
      for (let i = 0; i < b.trail.length; i++) {
        const pt = b.trail[i];
        const alpha = ((i + 1) / b.trail.length) * 0.22;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, BALL_R * (0.45 + 0.45 * (i / b.trail.length)), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 240, 200, ${alpha})`;
        ctx.fill();
      }

      // Chrome steel ball
      const grad = ctx.createRadialGradient(
        b.x - 3.5,
        b.y - 3.5,
        1.5,
        b.x,
        b.y,
        BALL_R
      );
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.35, "#e2e6eb");
      grad.addColorStop(0.75, "#8b949e");
      grad.addColorStop(1, "#353b42");

      ctx.beginPath();
      ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.45)";
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Draw Sparks
    particles.forEach((p) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Draw Floating Score Popups
    popups.forEach((pop) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.font = "bold 14px 'Courier New', monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "#000";
      ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    });

    ctx.restore();
  }

  function loop() {
    stepPhysics();
    draw();
    requestAnimationFrame(loop);
  }

  // Keyboard Controls
  window.addEventListener("keydown", (e) => {
    const code = e.code;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(code)) {
      e.preventDefault();
    }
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
      const m = sound.toggleMute();
      muteBtn.textContent = m ? "SOUND: OFF" : "SOUND: ON";
    } else if (code === "KeyR" || (code === "Enter" && gameOver)) {
      resetGame();
    }
  });

  window.addEventListener("keyup", (e) => {
    const code = e.code;
    if (code === "KeyZ" || code === "ArrowLeft" || code === "ShiftLeft") {
      input.left = false;
    } else if (code === "Slash" || code === "ArrowRight" || code === "ShiftRight") {
      input.right = false;
    } else if (code === "Space" || code === "ArrowDown") {
      input.plunger = false;
    }
  });

  // Mouse / Touch Button Controls
  function bindHoldButton(el, onDown, onUp) {
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      onDown();
    });
    const up = (e) => {
      e.preventDefault();
      onUp();
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointerleave", up);
    el.addEventListener("pointercancel", up);
  }

  bindHoldButton(
    leftBtn,
    () => {
      if (!input.left && !tilted && !gameOver) sound.flipper();
      input.left = true;
    },
    () => {
      input.left = false;
    }
  );

  bindHoldButton(
    rightBtn,
    () => {
      if (!input.right && !tilted && !gameOver) sound.flipper();
      input.right = true;
    },
    () => {
      input.right = false;
    }
  );

  bindHoldButton(
    plungerBtn,
    () => {
      input.plunger = true;
    },
    () => {
      input.plunger = false;
    }
  );

  muteBtn.addEventListener("click", () => {
    const m = sound.toggleMute();
    muteBtn.textContent = m ? "SOUND: OFF" : "SOUND: ON";
  });

  newBtn.addEventListener("click", resetGame);
  playAgainBtn.addEventListener("click", resetGame);

  // Initialize
  renderStaticPlayfield();
  resetGame();
  requestAnimationFrame(loop);
})();
