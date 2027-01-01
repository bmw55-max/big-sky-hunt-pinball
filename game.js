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
  const slowMotionVignetteEl = document.getElementById("slow-motion-vignette");
  const drainBannerEl = document.getElementById("drain-banner");
  const awardStackEl = document.getElementById("award-stack");
  const goalStripEl = document.getElementById("goal-strip");
  const goalPrimaryEl = document.getElementById("goal-primary");
  const goalSecondaryEl = document.getElementById("goal-secondary");
  const challengeHudEl = document.getElementById("challenge-hud");
  const bankProgressEl = document.getElementById("bank-progress");
  const missionProgressListEl = document.getElementById("mission-progress-list");
  const howToOverlayEl = document.getElementById("howto-overlay");
  const howToThemeEl = document.getElementById("howto-theme");
  const howToPadsEl = document.getElementById("howto-pads");
  const howToMissionsIntroEl = document.getElementById("howto-missions-intro");
  const howToMissionListEl = document.getElementById("howto-mission-list");
  const howToExtrasEl = document.getElementById("howto-extras");
  const themePickerEl = document.getElementById("theme-picker");
  const playFriendButtonEl = document.getElementById("play-friend-choice");
  const matchSetupHintEl = document.getElementById("match-setup-hint");
  const matchSetupCancelEl = document.getElementById("match-setup-cancel");
  const myGamesButtonEl = document.getElementById("my-games-choice");
  const myGamesListEl = document.getElementById("my-games-list");
  const matchLobbyEl = document.getElementById("match-lobby");
  const matchLobbyTitleEl = document.getElementById("match-lobby-title");
  const matchLobbySummaryEl = document.getElementById("match-lobby-summary");
  const matchLobbyRoundsEl = document.getElementById("match-lobby-rounds");
  const matchLobbySeatClaimEl = document.getElementById("match-lobby-seat-claim");
  const matchLobbySeatButtonsEl = document.getElementById("match-lobby-seat-buttons");
  const matchLobbyOwnGameEl = document.getElementById("match-lobby-own-game");
  const matchLobbyLinkBoxEl = document.getElementById("match-link-box");
  const matchLobbySmsButtonEl = document.getElementById("match-lobby-sms-button");
  const matchResendButtonEl = document.getElementById("match-resend-button");
  const passwordGateEl = document.getElementById("password-gate");
  const passwordGateFormEl = document.getElementById("password-gate-form");
  const passwordGateInputEl = document.getElementById("password-gate-input");
  const passwordGateErrorEl = document.getElementById("password-gate-error");
  const passwordGateCardEl = document.querySelector(".password-gate-card");
  let passwordGateActive = Boolean(passwordGateEl) && localStorage.getItem("bsh-unlocked") !== "1";
  if (passwordGateEl && !passwordGateActive) passwordGateEl.classList.add("hidden");
  const tiltOverlay = document.getElementById("tilt-overlay");
  const gameoverOverlay = document.getElementById("gameover-overlay");
  const gameoverTitleEl = document.getElementById("gameover-title");
  const gameoverBadgeEl = document.getElementById("gameover-badge");
  const challengeResultEl = document.getElementById("challenge-result");
  const challengeLinkBox = document.getElementById("challenge-link-box");
  const matchSmsButtonEl = document.getElementById("match-sms-button");
  const dailyResultCardEl = document.getElementById("daily-result-card");
  const dailyResultTitleEl = document.getElementById("daily-result-title");
  const dailyResultCopyEl = document.getElementById("daily-result-copy");
  const dailyLinkBox = document.getElementById("daily-link-box");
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

  const THEMES = {
    hunting: {
      title: "BIG SKY HUNT",
      subtitle: "MONTANA",
      gameOverTitle: "GAME OVER",
      finalModeName: "LEGEND OF THE BIG SKY",
      backglassTitle: "BIG SKY HUNT",
      backglassSubtitle: "MONTANA",
      palette: [0xd7ab5e, 0x68b8a7, 0xb56c4c, 0x9aad72, 0x7c9bb7],
      art: { backdrop: "stmary", secondary: "moose", left: "elk", right: "grizzly", preview: "stmary.jpg" },
      bumperLabels: ["PIKE", "BASS", "BUCK", "ELK", "CAMP", "MOOSE", "TROUT"],
      targetLabels: { left: ["W", "T", "M"], right: ["R", "A", "M"] },
      bankNames: { left: "WHITETAIL", right: "RAM" },
      bossName: "GRIZZLY",
      spinnerNames: ["GRIZZLY SPINNER", "RAPIDS SPINNER"],
      shotLabels: { leftLoop: "LEFT LOOP", rightSpiral: "RIGHT SPIRAL", cabin: "TROPHY CABIN" },
      rolloverLetters: ["E", "L", "K", "S"],
      rolloverGoalHint: "ELKS · Tap a flipper to move the lit lanes.",
      rolloverHowTo: "ELKS: 30s 2X scoring. Tap a flipper to move the lit lanes.",
      puzzleHeading: "HUNTING PUZZLES & GUIDE",
      callouts: {
        newGame: "HOLD LAUNCH — TAP LEFT / RIGHT HALF FOR FLIPPERS (C = CAMERA)",
        leftLoop: "BIG SKY LOOP — SHOOT THE RIGHT SPIRAL!",
        rightSpiral: "MONTANA SPIRAL RAMP!",
        cabin: "TROPHY CABIN LOCK",
      },
      puzzles: [
        ["1. WHITETAIL BANK", "Light all three Whitetail targets in any order."],
        ["2. ELK BUGLE LOOP COMBO", "Ride the left loop, then shoot the right spiral."],
        ["3. GRIZZLY BOSS SHOWDOWN", "Hit the Grizzly 5 times for multiball."],
        ["4. SQUIRREL SCRAMBLE", "Hit the squirrel three times."],
        ["5. GRAND SLAM", "Complete all four hunting puzzles for multiball."],
      ],
      missions: [
        { id: "whitetail", title: "Whitetail Hunt", track: "leftTarget", required: 3, trackText: "Hit left targets {n}/3", guideTrack: "3 left pads", shot: "leftLoop", shotText: "Shoot the LEFT LOOP!", banner: "BUCK BAGGED!", bonus: 50000 },
        { id: "elk", title: "Bull Elk Bugle", track: "spin", required: 20, trackText: "Spin the spinners {n}/20", guideTrack: "20 spins", shot: "rightSpiral", shotText: "Shoot the RIGHT SPIRAL!", banner: "BULL ELK BAGGED!", bonus: 75000 },
        { id: "grizzly", title: "Grizzly Encounter", track: "boss", required: 4, trackText: "Hit the Grizzly {n}/4", guideTrack: "4 Grizzly hits", shot: "cabin", shotText: "Shoot the TROPHY CABIN!", banner: "GRIZZLY TAMED!", bonus: 100000 },
        { id: "trout", title: "Squirrel Hunt", track: "bobber", required: 2, trackText: "Hit the squirrel {n}/2", guideTrack: "2 squirrel hits", shot: "leftLoop", shotText: "Shoot the LEFT LOOP!", banner: "SQUIRREL BAGGED!", bonus: 60000 },
      ],
    },
    space: {
      title: "STAR RAIDERS",
      subtitle: "THE EMBER REBELLION",
      gameOverTitle: "THE REBELLION LIVES",
      finalModeName: "ECLIPSE FINAL ASSAULT",
      backglassTitle: "STAR RAIDERS",
      backglassSubtitle: "THE EMBER REBELLION",
      lore: {
        heroes: "Raider Squadron",
        villain: "Warlord Kael Varrox",
        faction: "the Iron Dominion",
        fortress: "the Eclipse Fortress",
        energy: "the Lumen",
      },
      palette: [0xf2a33a, 0x48a9ee, 0x36e08c, 0xf04d4a, 0x9c8af2],
      art: { backdrop: "spaceNebula", secondary: "spacePlanet", left: "spacePlanet", right: "spaceNebula", preview: "space_nebula.jpg" },
      bumperLabels: ["LASER", "ION", "PLASMA", "NOVA", "PULSAR", "COMET", "HYPER"],
      targetLabels: { left: ["R", "D", "R"], right: ["L", "M", "N"] },
      bankNames: { left: "RAIDER", right: "LUMEN" },
      bossName: "ECLIPSE FORTRESS",
      spinnerNames: ["LASER SPINNER", "ENGINE SPINNER"],
      shotLabels: { leftLoop: "HYPERSPACE LOOP", rightSpiral: "ION SPIRAL", cabin: "HANGAR BAY" },
      rolloverLetters: ["W", "A", "R", "P"],
      rolloverGoalHint: "WARP · Tap a flipper to move the lit lanes.",
      rolloverHowTo: "WARP adds an extra ball. Tap a flipper to move the lit lanes.",
      puzzleHeading: "RAIDER SQUADRON FLIGHT LOG",
      callouts: {
        newGame: "RAIDER SQUADRON, LAUNCH!",
        leftLoop: "HYPERSPACE LOOP — POWER THROUGH!",
        rightSpiral: "ION SPIRAL — ENGINES HOT!",
        cabin: "HANGAR BAY LOCK",
      },
      puzzles: [
        ["1. RAIDER BANK", "Light all three RAIDER targets to charge the Lumen."],
        ["2. ASTEROID FIELD ESCAPE", "Ride the hyperspace loop, then clear the ion spiral."],
        ["3. ECLIPSE FORTRESS CORE", "Strike the fortress core five times."],
        ["4. BEACON RESCUE", "Hit the beacon three times to guide the squadron."],
        ["5. FINAL ASSAULT", "Complete all four objectives to destroy the Eclipse Fortress."],
      ],
      missions: [
        { id: "shieldGenerator", title: "Shield Generator Strike", track: "leftTarget", required: 3, trackText: "Hit RAIDER targets {n}/3", guideTrack: "3 RAIDER targets", shot: "leftLoop", shotText: "Shoot the HYPERSPACE LOOP!", banner: "SHIELDS DOWN!", bonus: 80000 },
        { id: "asteroidField", title: "Asteroid Field Escape", track: "spin", required: 20, trackText: "Spin the engines {n}/20", guideTrack: "20 spins", shot: "rightSpiral", shotText: "Shoot the ION SPIRAL!", banner: "ESCAPED THE ASTEROIDS!", bonus: 65000 },
        { id: "warlord", title: "Duel the Warlord", track: "boss", required: 4, trackText: "Hit the ECLIPSE FORTRESS {n}/4", guideTrack: "4 fortress hits", shot: "cabin", shotText: "Shoot the HANGAR BAY!", banner: "VARROX DEFEATED!", bonus: 90000 },
        { id: "fortressCore", title: "Fortress Core Run", track: "bobber", required: 2, trackText: "Hit the beacon {n}/2", guideTrack: "2 beacon hits", shot: "leftLoop", shotText: "Shoot the HYPERSPACE LOOP!", banner: "NOVA TORPEDO AWAY!", bonus: 60000 },
      ],
    },
    fishing: {
      title: "TROPHY WATERS",
      subtitle: "MONTANA FISHING",
      gameOverTitle: "TIGHT LINES",
      finalModeName: "TROPHY WATERS LEGEND",
      backglassTitle: "TROPHY WATERS",
      backglassSubtitle: "MONTANA FISHING",
      grandSlamText: "TROPHY WATERS CHAMPION!",
      palette: [0x2f7fa8, 0x3f9b7a, 0xc9a24a, 0x6fb3c9, 0x4a6b3a],
      art: { backdrop: "angler", secondary: "cutthroat", left: "bass", right: "walleye", preview: "angler.jpg" },
      bumperLabels: ["TROUT", "BASS", "PIKE", "WALLEYE", "PERCH", "SALMON", "CATFISH"],
      targetLabels: { left: ["C", "S", "T"], right: ["R", "E", "L"] },
      bankNames: { left: "CAST", right: "REEL" },
      bossName: "LEGEND LUNKER",
      spinnerNames: ["RAPIDS SPINNER", "REEL SPINNER"],
      shotLabels: { leftLoop: "RIVER LOOP", rightSpiral: "WHIRLPOOL", cabin: "BOAT DOCK" },
      rolloverLetters: ["F", "I", "S", "H"],
      rolloverGoalHint: "FISH · Tap a flipper to move the lit lanes.",
      rolloverHowTo: "FISH earns LIMIT OUT +25K. Tap a flipper to move the lit lanes.",
      puzzleHeading: "TROPHY WATERS TACKLE BOX",
      callouts: {
        newGame: "TIGHT LINES — LAUNCH TO START FISHING",
        leftLoop: "RIVER LOOP — HIT THE WHIRLPOOL!",
        rightSpiral: "WHIRLPOOL RUN!",
        cabin: "BOAT DOCK",
      },
      puzzles: [
        ["1. CAST & REEL", "Hit all 3 CAST or all 3 REEL pads in any order."],
        ["2. RIVER RUN", "Shoot the RIVER LOOP, then the WHIRLPOOL."],
        ["3. LEGEND LUNKER", "Hit the lunker five times."],
        ["4. BOBBER BITE", "Hit the bobber three times."],
        ["5. TROPHY GRAND SLAM", "Complete all four fishing challenges."],
      ],
      missions: [
        { id: "troutStream", title: "Trout Stream", track: "leftTarget", required: 3, trackText: "Hit CAST pads {n}/3", guideTrack: "3 CAST pads", shot: "leftLoop", shotText: "Shoot the RIVER LOOP!", banner: "LIMIT OF TROUT!", bonus: 70000 },
        { id: "bassTournament", title: "Bass Tournament", track: "spin", required: 20, trackText: "Spin the reels {n}/20", guideTrack: "20 reel spins", shot: "rightSpiral", shotText: "Shoot the WHIRLPOOL!", banner: "TOURNAMENT WINNER!", bonus: 65000 },
        { id: "legendLunker", title: "Battle the Lunker", track: "boss", required: 4, trackText: "Hook the lunker {n}/4", guideTrack: "4 lunker hits", shot: "cabin", shotText: "Shoot the BOAT DOCK!", banner: "LUNKER LANDED!", bonus: 90000 },
        { id: "trophyPike", title: "Trophy Pike", track: "bobber", required: 2, trackText: "Hit the bobber {n}/2", guideTrack: "2 bobber hits", shot: "leftLoop", shotText: "Shoot the RIVER LOOP!", banner: "TROPHY PIKE!", bonus: 60000 },
      ],
    },
    wizard: {
      title: "WIZARD ACADEMY",
      subtitle: "STARFALL CONSERVATORY",
      story: "At Starfall Conservatory, apprentices must restore the Moon-lantern before dawn: distill aurora glass, align the star orrery, wake a clockwork familiar, and guide the light home.",
      gameOverTitle: "DAWN RESTORED",
      finalModeName: "GRAND ARCANE TRIAL",
      backglassTitle: "WIZARD ACADEMY",
      backglassSubtitle: "STARFALL CONSERVATORY",
      palette: [0x9c63e7, 0x57d1c3, 0xf2c55a, 0x83a8ff, 0xe184f0],
      art: { backdrop: "wizardCastle", secondary: "wizardCastle", left: "wizardCastle", right: "wizardCastle", preview: "wizard_castle.jpg" },
      bumperLabels: ["EMBER", "GLASS", "GALE", "SIGIL", "OWL", "MOON", "STAR"],
      targetLabels: { left: ["S", "I", "G"], right: ["L", "U", "N"] },
      bankNames: { left: "SIGIL", right: "LANTERN" },
      bossName: "CLOCKWORK FAMILIAR",
      spinnerNames: ["ARCANE GEAR", "STAR ORRERY"],
      shotLabels: { leftLoop: "AURORA LOOP", rightSpiral: "STAR ORRERY", cabin: "LANTERN TOWER" },
      rolloverLetters: ["L", "U", "N", "A"],
      rolloverGoalHint: "LUNA · Tap a flipper to move the lit lanes.",
      rolloverHowTo: "LUNA earns 30s 2X Full Moon. Tap a flipper to move the lit lanes.",
      puzzleHeading: "STARFALL CONSERVATORY",
      callouts: {
        newGame: "STARFALL CONSERVATORY — LANTERN RITE AWAITS",
        leftLoop: "AURORA LOOP — GUIDE THE GLASS LIGHT!",
        rightSpiral: "STAR ORRERY — ALIGN THE CONSTELLATION!",
        cabin: "LANTERN TOWER LOCK",
      },
      puzzles: [
        ["1. SIGIL CHARGERS", "Light all three crystal sigils in any order."],
        ["2. ORRERY ALIGNMENT", "Ride the AURORA LOOP, then clear the STAR ORRERY."],
        ["3. CLOCKWORK FAMILIAR", "Strike the familiar five times."],
        ["4. MOONLANTERN BREW", "Hit the Moon-lantern vessel three times."],
        ["5. RITE OF FIRST LIGHT", "Complete all four Starfall Conservatory lessons."],
      ],
      missions: [
        { id: "auroraDistillation", title: "Aurora Distillation", track: "leftTarget", required: 3, trackText: "Charge the crystal sigils {n}/3", guideTrack: "3 crystal sigils", shot: "leftLoop", shotText: "Shoot the AURORA LOOP!", banner: "AURORA DISTILLED!", bonus: 70000 },
        { id: "orreryAlignment", title: "Orrery Alignment", track: "spin", required: 20, trackText: "Turn the star orrery {n}/20", guideTrack: "20 orrery rotations", shot: "rightSpiral", shotText: "Shoot the STAR ORRERY!", banner: "ORRERY ALIGNED!", bonus: 90000 },
        { id: "clockworkFamiliar", title: "Clockwork Familiar", track: "boss", required: 4, trackText: "Wake the owl familiar {n}/4", guideTrack: "4 familiar strikes", shot: "cabin", shotText: "Shoot the LANTERN TOWER!", banner: "FAMILIAR AWAKENED!", bonus: 110000 },
        { id: "moonLantern", title: "Moon-lantern Rescue", track: "bobber", required: 2, trackText: "Charge the Moon-lantern {n}/2", guideTrack: "2 Moon-lantern hits", shot: "leftLoop", shotText: "Shoot the AURORA LOOP!", banner: "FIRST LIGHT RETURNED!", bonus: 80000 },
      ],
    },
  };
  const urlParams = new URLSearchParams(window.location.search);
  const validThemeId = (id) => Object.prototype.hasOwnProperty.call(THEMES, id);
  const parseChallengeScore = (raw) => {
    const value = String(raw ?? "");
    if (!/^\d+$/.test(value)) return null;
    const scoreValue = Number(value);
    return Number.isSafeInteger(scoreValue) && scoreValue >= 1 && scoreValue <= 1_000_000_000 ? scoreValue : null;
  };
  const safeChallengeName = (raw) => String(raw ?? "FRIEND").trim().slice(0, 16) || "FRIEND";
  const getLocalDateSeed = (date = new Date()) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const dailyGoals = [
    { id: "waters-score", themeId: "fishing", kind: "score", target: 500000, hud: "TROPHY WATERS · SCORE", title: "Score 500,000 on Trophy Waters" },
    { id: "hunt-missions", themeId: "hunting", kind: "missions", target: 2, hud: "BIG SKY HUNT · MISSIONS", title: "Finish 2 missions on one ball in Big Sky Hunt" },
    { id: "hunt-frenzy", themeId: "hunting", kind: "frenzy", target: 2, hud: "BIG SKY HUNT · FRENZIES", title: "Start FRENZY twice in Big Sky Hunt" },
    { id: "raiders-score", themeId: "space", kind: "score", target: 450000, hud: "STAR RAIDERS · SCORE", title: "Score 450,000 in Star Raiders" },
    { id: "academy-frenzy", themeId: "wizard", kind: "frenzy", target: 2, hud: "STARFALL · FRENZIES", title: "Start FRENZY twice at Starfall Conservatory" },
    { id: "academy-lessons", themeId: "wizard", kind: "missions", target: 2, hud: "STARFALL · LESSONS", title: "Complete 2 Conservatory lessons on one ball" },
  ];
  const validDailySeed = (value) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value ?? ""))) return null;
    const [year, month, day] = String(value).split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
      ? String(value)
      : null;
  };
  const getDailyChallenge = (seed = getLocalDateSeed()) => {
    const safeSeed = validDailySeed(seed) || getLocalDateSeed();
    let hash = 2166136261;
    for (const character of safeSeed) {
      hash ^= character.charCodeAt(0);
      hash = Math.imul(hash, 16777619);
    }
    return { ...dailyGoals[(hash >>> 0) % dailyGoals.length], seed: safeSeed };
  };
  function readDailyBest(seed) {
    try {
      const record = JSON.parse(localStorage.getItem(`bsh-daily-best-${seed}`) || "null");
      return {
        score: Math.max(0, Number(record?.score) || 0),
        progress: Math.max(0, Number(record?.progress) || 0),
        completed: Boolean(record?.completed),
      };
    } catch {
      return { score: 0, progress: 0, completed: false };
    }
  }
  const incomingChallenge = parseChallengeScore(urlParams.get("challenge"));
  const challengerName = safeChallengeName(urlParams.get("from"));
  const decodedMatchState = window.BigSkyMatch?.fromSearch() || null;
  const incomingMatchState = decodedMatchState?.g === "pinball" && validThemeId(decodedMatchState.t)
    ? decodedMatchState
    : null;
  let activeMatchState = incomingMatchState;
  let matchPlaying = false;
  let matchGameRecorded = false;
  let matchSetupMode = false;
  const dailySeedParam = urlParams.get("daily");
  const dailyChallenge = dailySeedParam ? getDailyChallenge(validDailySeed(dailySeedParam) || undefined) : null;
  const dailyMode = dailyChallenge !== null;
  const queryThemeId = urlParams.get("theme");
  const storedThemeId = localStorage.getItem("bsh-theme");
  const activeThemeId = incomingMatchState
    ? incomingMatchState.t
    : dailyMode
      ? dailyChallenge.themeId
      : validThemeId(queryThemeId)
        ? queryThemeId
        : (validThemeId(storedThemeId) ? storedThemeId : "hunting");
  const activeTheme = THEMES[activeThemeId];
  const isFishingTable = activeThemeId === "hunting" || activeThemeId === "fishing";
  sound.setTheme(activeThemeId);
  const showThemePickerOnLoad = incomingMatchState === null && incomingChallenge === null && !dailyMode && urlParams.get("play") !== "1";
  if (urlParams.get("play") === "1") {
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete("play");
    window.history.replaceState(null, "", cleanUrl.toString());
  }

  // Game State
  let score = 0;
  let dailyBestRecord = dailyMode ? readDailyBest(dailyChallenge.seed) : null;
  let dailyResultShown = false;
  let highScore = Number(localStorage.getItem(`bigsky_pinball_hi_v3_${activeThemeId}`) || 0);
  let highScoreFlashUntil = 0;
  let ballNum = 1;
  const TOTAL_BALLS = 3;
  let extraBalls = 0;
  const totalBallCount = () => TOTAL_BALLS + extraBalls;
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
  const awardQueue = [];
  const activeAwardToasts = new Set();
  const awardToastTimers = new Set();
  let activeAwardRecord = null;
  let frameCount = 0;
  let strobeTimer = 0;
  let shakeTimer = 0;
  let shakeDuration = 1;
  let shakeStrength = 0;
  let slowMotionRemainingMs = 0;
  let slowMotionDurationMs = 900;
  let slowMotionFlashRemainingMs = 0;
  const prefersReducedMotion = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
    : false;
  let cameraMode = 0; // 0 = 3D Dynamic, 1 = 3D Low Action, 2 = Overhead Pro
  let cameraTestView = null;
  const bankLevels = { left: 1, right: 1 };
  const LEVEL_COLOR_LADDER = [
    { name: "BLUE", color: 0x2f7bff },
    { name: "RED", color: 0xff3b30 },
    { name: "GREEN", color: 0x34d058 },
    { name: "PURPLE", color: 0xa259ff },
    { name: "ORANGE", color: 0xff9500 },
    { name: "GOLD", color: 0xffd60a },
  ];
  const progressionColor = (level, baseColor) => level <= 0
    ? baseColor
    : LEVEL_COLOR_LADDER[(Math.floor(level) - 1) % LEVEL_COLOR_LADDER.length].color;
  const progressionColorName = (level) => level <= 0
    ? "BASIC"
    : LEVEL_COLOR_LADDER[(Math.floor(level) - 1) % LEVEL_COLOR_LADDER.length].name;
  const colorHex = (color) => `#${color.toString(16).padStart(6, "0")}`;
  const bankProgressionLevel = (side) => bankLevels[side] - 1;
  let bumperLevel = 0;
  let bumperHits = 0;
  let spinnerLevel = 0;
  let spinnerTotal = 0;
  let missionReady = false;
  let missionCursor = 0;
  let activeMission = null;
  let missionRemaining = 0;
  let lastGoalState = "";
  let goalPulseTimeout = 0;
  const completedMissions = new Set();
  let finalModeActive = false;
  let finalModeTriggered = false;
  let finalModeRemaining = 0;
  let finalModeShotIndex = 0;
  let finalModeJackpot = 250000;
  const finalModeShots = ["leftLoop", "rightSpiral", "cabin", "center"];
  let frenzyRemaining = 0;
  let frenzyLabel = "FRENZY";
  let frenzyStartsTotal = 0;
  let rolloverSetsCompleted = 0;
  const rolloverHitCounts = [0, 0, 0, 0];
  let hyperspaceFlashFrames = 0;
  let ballSerial = 0;
  const centerHitCounts = new Map();
  const frenzyTriggeredBallIds = new Set();
  const extraBallAwardedBallIds = new Set();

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

  // Outer side walls and shooter lane
  addPolyWalls([[18, 178], [18, 520]], 0.52);
  addPolyWalls([[522, 178], [522, 830], [490, 830], [490, 198]], 0.5);
  addPolyWalls([[490, 198], [490, 520]], 0.52);

  // Upper-left inward deflector + lower outlane seals funneling to the inlanes
  addPolyWalls([[18, 225], [34, 248], [18, 272]], 0.75);
  addPolyWalls([[18, 520], [58, 586]], 0.6);
  addPolyWalls([[490, 520], [450, 586]], 0.6);

  // Shooter one-way exit guide
  addPolyWalls([[490, 198], [472, 152]], 0.5);

  // Left & Right Inlane guides feeding cleanly onto the flippers
  addPolyWalls([[58, 586], [58, 670], [156, 738]], 0.45);
  addPolyWalls([[450, 586], [450, 670], [352, 738]], 0.45);

  // Themed top-lane rollover inserts and dividers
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

  // Themed top-lane rollover inserts
  const rollovers = [
    { x: 152, y: 88, r: 15, label: "M", lit: false, cooldown: 0 },
    { x: 217, y: 88, r: 15, label: "O", lit: false, cooldown: 0 },
    { x: 282, y: 88, r: 15, label: "N", lit: false, cooldown: 0 },
    { x: 347, y: 88, r: 15, label: "T", lit: false, cooldown: 0 },
  ];
  rollovers.forEach((rollover, index) => {
    rollover.label = activeTheme.rolloverLetters[index];
  });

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
  bumpers.forEach((bumper, index) => {
    bumper.label = activeTheme.bumperLabels[index];
    bumper.color = activeTheme.palette[index % activeTheme.palette.length];
    bumper.baseColor = bumper.color;
    bumper.hex = `#${bumper.color.toString(16).padStart(6, "0")}`;
  });

  // Whitetail Deer Standup Targets (W -> T -> M)
  const deerTargets = [
    { x: 74, y: 368, r: 12, label: "W", hit: false, flash: 0 },
    { x: 74, y: 422, r: 12, label: "T", hit: false, flash: 0 },
    { x: 74, y: 476, r: 12, label: "M", hit: false, flash: 0 },
  ];
  deerTargets.forEach((target, index) => {
    target.label = activeTheme.targetLabels.left[index];
  });

  // Right Bonus Standup Targets (R-A-M)
  const rightTargets = [
    { x: 432, y: 368, r: 12, label: "R", hit: false, flash: 0 },
    { x: 432, y: 422, r: 12, label: "A", hit: false, flash: 0 },
    { x: 432, y: 476, r: 12, label: "M", hit: false, flash: 0 },
  ];
  rightTargets.forEach((target, index) => {
    target.label = activeTheme.targetLabels.right[index];
  });

  // 2 Mechanical Spinning Flappers (Spinners!)
  const spinners = [
    { x: 108, y: 312, w: 34, angle: 0, angVel: 0, spinAccum: 0, cooldown: 0, label: "GRIZZLY SPINNER", color: 0x38d9ff },
    { x: 404, y: 312, w: 34, angle: 0, angVel: 0, spinAccum: 0, cooldown: 0, label: "RAPIDS SPINNER",  color: 0xffb338 },
  ];
  spinners.forEach((spinner, index) => {
    spinner.label = activeTheme.spinnerNames[index];
    spinner.color = activeTheme.palette[(index + 1) % activeTheme.palette.length];
    spinner.baseColor = spinner.color;
  });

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
  const centerAccent = {
    hunting: 0x38e4ff,
    space: 0x48a9ee,
    fishing: 0x2f7fa8,
    wizard: 0x9c63e7,
  }[activeThemeId] || 0x38e4ff;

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
    muleDeer: "muledeer.jpg",
    whitetailBuck: "whitetail_buck.jpg",
    spaceNebula: "space_nebula.jpg",
    spacePlanet: "space_planet.jpg",
    angler: "angler.jpg",
    bass: "bass.jpg",
    walleye: "walleye.jpg",
    wizardCastle: "wizard_castle.jpg",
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
    emissive: activeThemeId === "space" ? 0x073e84 : 0x000000,
    emissiveIntensity: activeThemeId === "space" ? 0.12 : 0,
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

  function drawDeerArt(context, image, x, y, width, topFade = 0.12, sideFade = 0.1) {
    if (!image || !image.complete || !image.naturalWidth) return;
    const height = width * image.naturalHeight / image.naturalWidth;
    const scale = 4;
    const layer = document.createElement("canvas");
    layer.width = Math.round(width * scale);
    layer.height = Math.round(height * scale);
    const lg = layer.getContext("2d");
    lg.scale(scale, scale);
    lg.drawImage(image, 0, 0, width, height);
    lg.globalCompositeOperation = "destination-in";
    const fadeX = lg.createLinearGradient(0, 0, width, 0);
    fadeX.addColorStop(0, "rgba(0, 0, 0, 0)");
    fadeX.addColorStop(sideFade, "rgba(0, 0, 0, 1)");
    fadeX.addColorStop(1 - sideFade * 1.2, "rgba(0, 0, 0, 1)");
    fadeX.addColorStop(1, "rgba(0, 0, 0, 0)");
    lg.fillStyle = fadeX;
    lg.fillRect(0, 0, width, height);
    const fadeY = lg.createLinearGradient(0, 0, 0, height);
    fadeY.addColorStop(0, "rgba(0, 0, 0, 0)");
    fadeY.addColorStop(topFade, "rgba(0, 0, 0, 1)");
    fadeY.addColorStop(0.86, "rgba(0, 0, 0, 1)");
    fadeY.addColorStop(1, "rgba(0, 0, 0, 0)");
    lg.fillStyle = fadeY;
    lg.fillRect(0, 0, width, height);
    context.save();
    context.globalAlpha = 0.95;
    context.drawImage(layer, x, y, width, height);
    context.restore();
  }

  function drawPhotoInsert(context, image, x, y, width, height, label, fontSize = 7) {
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
    context.font = `700 ${fontSize}px Georgia, serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(label, x, y - labelHeight / 2);
    context.textBaseline = "alphabetic";
  }

  function drawSpaceStarfield(g, x, y, width, height, count = 90) {
    const randomAt = (seed) => {
      const value = Math.sin(seed * 127.1 + x * 0.013 + y * 0.021) * 43758.5453;
      return value - Math.floor(value);
    };
    g.save();
    for (let i = 0; i < count; i++) {
      const sx = x + randomAt(i * 3 + 1) * width;
      const sy = y + randomAt(i * 3 + 2) * height;
      const radius = 0.45 + randomAt(i * 3 + 3) * 1.15;
      g.globalAlpha = 0.28 + randomAt(i * 7 + 4) * 0.65;
      g.fillStyle = i % 7 === 0 ? "#9edfff" : "#fff4d4";
      g.beginPath();
      g.arc(sx, sy, radius, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

  function drawSpaceLaser(g, x1, y1, x2, y2, color, width = 2) {
    g.save();
    g.lineCap = "round";
    g.strokeStyle = color;
    g.shadowColor = color;
    g.shadowBlur = width * 5;
    g.globalAlpha = 0.48;
    g.lineWidth = width * 3;
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
    g.globalAlpha = 0.96;
    g.shadowBlur = width * 2;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
    g.restore();
  }

  function drawSpaceFighter(g, x, y, scale, angle = 0, dominion = false) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(scale, scale);
    g.shadowColor = dominion ? "#ff4848" : "#53baff";
    g.shadowBlur = 9;
    g.fillStyle = dominion ? "#202431" : "#243544";
    g.strokeStyle = dominion ? "#d45c5b" : "#8cbbcf";
    g.lineWidth = 1.4;
    g.beginPath();
    if (dominion) {
      g.moveTo(21, 0);
      g.lineTo(7, -5);
      g.lineTo(2, -20);
      g.lineTo(-16, -23);
      g.lineTo(-11, -7);
      g.lineTo(-22, 0);
      g.lineTo(-11, 7);
      g.lineTo(-16, 23);
      g.lineTo(2, 20);
      g.lineTo(7, 5);
    } else {
      g.moveTo(23, 0);
      g.lineTo(7, -5);
      g.lineTo(-9, -17);
      g.lineTo(-5, -5);
      g.lineTo(-21, -9);
      g.lineTo(-15, 0);
      g.lineTo(-21, 9);
      g.lineTo(-5, 5);
      g.lineTo(-9, 17);
      g.lineTo(7, 5);
    }
    g.closePath();
    g.fill();
    g.stroke();
    g.shadowBlur = 12;
    g.fillStyle = dominion ? "#ff4347" : "#5fc5ff";
    g.beginPath();
    g.ellipse(-12, -5, 4, 2.3, 0, 0, Math.PI * 2);
    g.ellipse(-12, 5, 4, 2.3, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  function drawWarlordEmblem(g, x, y, radius) {
    g.save();
    g.translate(x, y);
    g.scale(radius / 100, radius / 100);
    g.fillStyle = "#171d28";
    g.beginPath();
    g.moveTo(-78, 72);
    g.lineTo(-65, 36);
    g.lineTo(-35, 17);
    g.lineTo(35, 17);
    g.lineTo(65, 36);
    g.lineTo(78, 72);
    g.closePath();
    g.fill();
    g.fillStyle = "#353544";
    g.strokeStyle = "#b98e4e";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-55, -32);
    g.lineTo(-35, -61);
    g.lineTo(-12, -49);
    g.lineTo(0, -75);
    g.lineTo(15, -48);
    g.lineTo(38, -64);
    g.lineTo(56, -31);
    g.lineTo(48, 39);
    g.lineTo(26, 58);
    g.lineTo(-26, 58);
    g.lineTo(-48, 39);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = "#222533";
    g.beginPath();
    g.moveTo(-39, -17);
    g.lineTo(39, -17);
    g.lineTo(32, 34);
    g.lineTo(0, 47);
    g.lineTo(-32, 34);
    g.closePath();
    g.fill();
    const visor = g.createLinearGradient(-34, 0, 34, 0);
    visor.addColorStop(0, "#8e5b22");
    visor.addColorStop(0.5, "#ffe29a");
    visor.addColorStop(1, "#8e5b22");
    g.shadowColor = "#ffbd4a";
    g.shadowBlur = 16;
    g.fillStyle = visor;
    g.fillRect(-34, -7, 68, 7);
    g.restore();
  }

  function drawEclipseFortress(g, x, y, radius, beamLength = 70) {
    g.save();
    g.translate(x, y);
    g.scale(radius / 100, radius / 100);
    const beam = g.createLinearGradient(0, 23, 0, 23 + beamLength);
    beam.addColorStop(0, "rgba(255, 190, 62, 0.72)");
    beam.addColorStop(0.4, "rgba(255, 153, 39, 0.22)");
    beam.addColorStop(1, "rgba(255, 151, 36, 0)");
    g.fillStyle = beam;
    g.beginPath();
    g.moveTo(-8, 22);
    g.lineTo(8, 22);
    g.lineTo(31, 23 + beamLength);
    g.lineTo(-31, 23 + beamLength);
    g.closePath();
    g.fill();
    g.fillStyle = "#202b37";
    g.strokeStyle = "#6c8290";
    g.lineWidth = 4;
    g.beginPath();
    g.arc(0, 0, 72, 0, Math.PI * 2);
    g.arc(0, 0, 48, 0, Math.PI * 2, true);
    g.fill("evenodd");
    g.stroke();
    g.strokeStyle = "#d79842";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(0, 0, 59, -2.55, -0.55);
    g.stroke();
    g.beginPath();
    g.arc(0, 0, 59, 0.7, 2.35);
    g.stroke();
    g.strokeStyle = "#8492a0";
    g.lineWidth = 5;
    for (const angle of [-2.15, -0.92, 0.92, 2.15]) {
      g.beginPath();
      g.moveTo(Math.cos(angle) * 46, Math.sin(angle) * 46);
      g.lineTo(Math.cos(angle) * 70, Math.sin(angle) * 70);
      g.stroke();
    }
    g.fillStyle = "#161e29";
    g.beginPath();
    g.moveTo(-68, -23);
    g.lineTo(-47, -42);
    g.lineTo(-32, -28);
    g.lineTo(-47, -13);
    g.lineTo(-63, -8);
    g.closePath();
    g.fill();
    const core = g.createRadialGradient(-5, -5, 3, 0, 0, 32);
    core.addColorStop(0, "#fff5ba");
    core.addColorStop(0.26, "#ffd16a");
    core.addColorStop(0.65, "#e57c25");
    core.addColorStop(1, "rgba(190, 66, 30, 0.1)");
    g.shadowColor = "#ffad37";
    g.shadowBlur = 24;
    g.fillStyle = core;
    g.beginPath();
    g.arc(0, 0, 29, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  function drawSpaceMissionIcon(g, x, y, radius, kind) {
    if (kind === "helm") {
      drawWarlordEmblem(g, x, y, radius);
      return;
    }
    if (kind === "fortress") {
      drawEclipseFortress(g, x, y, radius, radius * 0.8);
      return;
    }
    g.save();
    g.translate(x, y);
    g.scale(radius / 50, radius / 50);
    g.strokeStyle = "#9edbff";
    g.fillStyle = "#243747";
    g.lineWidth = 4;
    g.shadowColor = kind === "torpedo" ? "#ffad45" : "#54baff";
    g.shadowBlur = 13;
    if (kind === "generator") {
      g.beginPath();
      g.moveTo(0, -39); g.lineTo(34, -20); g.lineTo(34, 20);
      g.lineTo(0, 39); g.lineTo(-34, 20); g.lineTo(-34, -20);
      g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = "#f6b84e";
      g.beginPath(); g.moveTo(0, -27); g.lineTo(0, 27); g.moveTo(-22, 0); g.lineTo(22, 0); g.stroke();
      g.fillStyle = "#fff1a5";
      g.beginPath(); g.arc(0, 0, 11, 0, Math.PI * 2); g.fill();
    } else if (kind === "asteroid") {
      g.beginPath();
      g.moveTo(-8, -41); g.lineTo(19, -34); g.lineTo(38, -13); g.lineTo(31, 23);
      g.lineTo(8, 39); g.lineTo(-28, 32); g.lineTo(-40, 4); g.lineTo(-30, -24);
      g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = "#e2b26a";
      g.beginPath(); g.moveTo(-20, -12); g.lineTo(-2, -19); g.lineTo(12, -8); g.moveTo(7, 13); g.lineTo(22, 5); g.stroke();
    } else if (kind === "torpedo") {
      g.fillStyle = "#aebfca";
      g.beginPath();
      g.moveTo(44, 0); g.lineTo(13, -10); g.lineTo(-23, -10);
      g.lineTo(-40, -23); g.lineTo(-34, -4); g.lineTo(-34, 4);
      g.lineTo(-40, 23); g.lineTo(-23, 10); g.lineTo(13, 10);
      g.closePath(); g.fill(); g.stroke();
      g.fillStyle = "#ffad45";
      g.beginPath(); g.moveTo(-35, -5); g.lineTo(-51, 0); g.lineTo(-35, 5); g.closePath(); g.fill();
    } else if (kind === "raider") {
      g.restore();
      drawSpaceFighter(g, x, y, radius / 44);
      return;
    } else {
      g.beginPath(); g.arc(0, 0, 37, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(-38, 0); g.lineTo(38, 0); g.moveTo(0, -38); g.lineTo(0, 38); g.stroke();
    }
    g.restore();
  }

  function drawSpaceInsert(g, x, y, width, height, kind, label) {
    const glow = g.createRadialGradient(x, y, 2, x, y, width * 0.9);
    glow.addColorStop(0, "rgba(59, 167, 255, 0.2)");
    glow.addColorStop(1, "rgba(59, 167, 255, 0)");
    g.fillStyle = glow;
    g.fillRect(x - width, y - height, width * 2, height * 2);
    g.save();
    traceRoundedRect(g, x - width / 2, y - height / 2, width, height, 6);
    g.fillStyle = "rgba(8, 18, 31, 0.91)";
    g.fill();
    g.strokeStyle = "rgba(210, 170, 92, 0.96)";
    g.lineWidth = 1.5;
    g.stroke();
    drawSpaceMissionIcon(g, x, y - 4, Math.min(width, height) * 0.27, kind);
    g.fillStyle = "#e7f3ff";
    g.font = "700 6.5px Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(label, x, y + height * 0.34);
    g.restore();
  }

  function createSpaceMissionEmblem(index) {
    const canvas = document.createElement("canvas");
    canvas.width = 180;
    canvas.height = 180;
    const g = canvas.getContext("2d");
    const bg = g.createRadialGradient(90, 76, 6, 90, 90, 100);
    bg.addColorStop(0, "#233b52");
    bg.addColorStop(1, "#08111f");
    g.fillStyle = bg;
    g.fillRect(0, 0, 180, 180);
    drawSpaceStarfield(g, 0, 0, 180, 180, 34);
    g.strokeStyle = "#d3a04c";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(90, 90, 80, 0, Math.PI * 2);
    g.stroke();
    const icons = ["generator", "asteroid", "helm", "torpedo"];
    drawSpaceMissionIcon(g, 90, 84, 58, icons[index] || "fortress");
    return canvas.toDataURL("image/png");
  }

  function drawSpacePlayfieldBase(g) {
    g.fillStyle = "#07111d";
    g.fillRect(0, 0, W, H);
    drawCover(g, photos.spaceNebula, 0, 0, W, H * 0.66);
    drawCover(g, photos.spacePlanet, 0, H * 0.48, W, H * 0.52);
    const fade = g.createLinearGradient(0, H * 0.35, 0, H * 0.78);
    fade.addColorStop(0, "rgba(6, 13, 26, 0.08)");
    fade.addColorStop(0.45, "rgba(6, 13, 26, 0.62)");
    fade.addColorStop(1, "rgba(4, 9, 18, 0.88)");
    g.fillStyle = fade;
    g.fillRect(0, H * 0.35, W, H * 0.65);
    drawSpaceStarfield(g, 0, 0, W, H, 100);
    const vignette = g.createRadialGradient(W * 0.5, H * 0.44, 110, W * 0.5, H * 0.48, 470);
    vignette.addColorStop(0, "rgba(3, 9, 17, 0)");
    vignette.addColorStop(1, "rgba(2, 5, 13, 0.62)");
    g.fillStyle = vignette;
    g.fillRect(0, 0, W, H);
  }

  function drawSpaceEnergyChannel(g) {
    g.save();
    g.lineCap = "round";
    g.lineJoin = "round";
    g.beginPath();
    g.moveTo(254, 425);
    g.bezierCurveTo(180, 470, 340, 520, 254, 600);
    g.bezierCurveTo(195, 650, 280, 700, 254, 755);
    g.lineWidth = 53;
    g.strokeStyle = "rgba(2, 9, 20, 0.96)";
    g.stroke();
    g.shadowColor = "#159dff";
    g.shadowBlur = 22;
    g.lineWidth = 43;
    g.strokeStyle = "rgba(20, 101, 174, 0.88)";
    g.stroke();
    g.shadowBlur = 12;
    g.lineWidth = 31;
    g.strokeStyle = "rgba(38, 174, 255, 0.78)";
    g.stroke();
    g.shadowBlur = 0;
    g.lineWidth = 2;
    g.strokeStyle = "rgba(197, 238, 255, 0.76)";
    g.stroke();
    g.restore();
  }

  function drawSpacePlayfieldDetails(g) {
    g.save();
    g.strokeStyle = "rgba(62, 171, 231, 0.16)";
    g.lineWidth = 1;
    for (let y = 620; y <= H; y += 28) {
      g.beginPath();
      g.moveTo(12, y);
      g.lineTo(W - 12, y);
      g.stroke();
    }
    for (let x = -180; x <= W + 180; x += 42) {
      g.beginPath();
      g.moveTo(W / 2, 615);
      g.lineTo(x, H);
      g.stroke();
    }
    g.restore();

    const loopX = 108;
    const loopY = 350;
    g.save();
    g.strokeStyle = "rgba(94, 194, 255, 0.3)";
    g.lineWidth = 1.2;
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      g.beginPath();
      g.moveTo(loopX + Math.cos(angle) * 32, loopY + Math.sin(angle) * 32);
      g.lineTo(loopX + Math.cos(angle) * 56, loopY + Math.sin(angle) * 56);
      g.stroke();
    }
    g.restore();

    g.save();
    g.strokeStyle = "rgba(63, 192, 255, 0.72)";
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(grizzlyBoss.x, grizzlyBoss.y, grizzlyBoss.r + 23, 0.15, Math.PI * 1.85);
    g.stroke();
    g.beginPath();
    g.arc(grizzlyBoss.x, grizzlyBoss.y, grizzlyBoss.r + 31, -0.32, Math.PI * 0.32);
    g.stroke();
    const rx = grizzlyBoss.x;
    const ry = grizzlyBoss.y;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      g.beginPath();
      g.moveTo(rx + sx * 37, ry + sy * 27);
      g.lineTo(rx + sx * 25, ry + sy * 27);
      g.lineTo(rx + sx * 25, ry + sy * 16);
      g.stroke();
    }
    g.restore();

    drawSpaceFighter(g, 67, 285, 0.78, -0.16);
    drawSpaceFighter(g, 456, 397, 0.62, Math.PI + 0.22, true);
    drawSpaceLaser(g, 65, 313, 118, 295, "#4aff9d", 1.5);
    drawSpaceLaser(g, 470, 442, 406, 422, "#ff554d", 1.5);
  }

  function drawStarfallSigil(g, x, y, radius, opacity = 1) {
    g.save();
    g.globalAlpha *= opacity;
    g.translate(x, y);
    g.strokeStyle = "#9e72ef";
    g.fillStyle = "#d9c4ff";
    g.lineWidth = Math.max(1, radius * 0.012);
    g.shadowColor = "#7c58d8";
    g.shadowBlur = radius * 0.14;
    g.beginPath();
    g.arc(0, 0, radius, 0, Math.PI * 2);
    g.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = "#62d7cb";
    g.beginPath();
    g.ellipse(0, 0, radius * 0.84, radius * 0.34, -Math.PI / 5, 0, Math.PI * 2);
    g.ellipse(0, 0, radius * 0.84, radius * 0.34, Math.PI / 5, 0, Math.PI * 2);
    g.stroke();
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const inner = radius * 0.72;
      const outer = radius * (i % 2 ? 0.9 : 1);
      g.beginPath();
      g.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
      g.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
      g.stroke();
      g.beginPath();
      g.arc(Math.cos(angle) * outer, Math.sin(angle) * outer, Math.max(1.5, radius * 0.025), 0, Math.PI * 2);
      g.fill();
    }
    g.rotate(Math.PI / 4);
    g.beginPath();
    g.moveTo(0, -radius * 0.38);
    g.lineTo(radius * 0.12, 0);
    g.lineTo(0, radius * 0.38);
    g.lineTo(-radius * 0.12, 0);
    g.closePath();
    g.fill();
    g.restore();
  }

  function drawStarfallBackglassMagic(g) {
    const veil = g.createRadialGradient(512, 150, 12, 512, 150, 360);
    veil.addColorStop(0, "rgba(157, 104, 235, 0.38)");
    veil.addColorStop(0.48, "rgba(87, 209, 195, 0.12)");
    veil.addColorStop(1, "rgba(24, 16, 54, 0)");
    g.fillStyle = veil;
    g.fillRect(138, 20, 748, 246);
    drawStarfallSigil(g, 512, 140, 126, 0.42);
    const stars = [[302, 86], [342, 126], [378, 72], [656, 84], [686, 132], [722, 76], [441, 74], [586, 68]];
    g.strokeStyle = "rgba(193, 231, 227, 0.44)";
    g.lineWidth = 1.5;
    g.beginPath();
    for (let i = 0; i < stars.length - 1; i++) {
      g.moveTo(stars[i][0], stars[i][1]);
      g.lineTo(stars[i + 1][0], stars[i + 1][1]);
    }
    g.stroke();
    for (const [sx, sy] of stars) {
      g.fillStyle = "#dbfff1";
      g.shadowColor = "#62d7cb";
      g.shadowBlur = 12;
      g.beginPath();
      g.arc(sx, sy, 3.5, 0, Math.PI * 2);
      g.fill();
    }
    g.shadowBlur = 0;
  }

  function drawRolloverInsert(g, x, y, index, lit, radius = 15) {
    const color = colorHex(activeTheme.palette[index % activeTheme.palette.length]);
    const scale = radius / 15;
    const face = lit ? color : "#0b1518";
    const ink = lit ? "#fff4cf" : "#82909a";
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.shadowColor = color;
    g.shadowBlur = lit ? 15 : 2;
    g.beginPath();
    g.arc(0, 0, 15, 0, Math.PI * 2);
    g.fillStyle = face;
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = lit ? "#fff0c5" : `${color}99`;
    g.lineWidth = 1.4;
    g.stroke();

    g.save();
    g.translate(0, -3.5);
    g.fillStyle = ink;
    g.strokeStyle = ink;
    g.lineWidth = 1.5;
    if (activeThemeId === "hunting") {
      g.beginPath();
      g.ellipse(-3.1, -0.8, 2.1, 3.7, -0.2, 0, Math.PI * 2);
      g.ellipse(3.1, -0.8, 2.1, 3.7, 0.2, 0, Math.PI * 2);
      g.ellipse(0, 4.5, 2.3, 1.5, 0, 0, Math.PI * 2);
      g.fill();
    } else if (activeThemeId === "fishing") {
      g.beginPath();
      if (index === 0) {
        g.moveTo(-1, -5); g.lineTo(2, 1); g.ellipse(4, -2, 2.1, 3.2, 0.55, 0, Math.PI * 2); g.moveTo(2, 1); g.lineTo(3, 5);
      } else if (index === 1) {
        g.moveTo(0, -5); g.lineTo(0, 2); g.moveTo(-4, -4); g.lineTo(0, -1); g.lineTo(4, -4); g.moveTo(-4, 1); g.lineTo(0, 3); g.lineTo(4, 1);
      } else if (index === 2) {
        g.moveTo(0, -5); g.lineTo(0, 1); g.arc(0, 3, 2.3, Math.PI, Math.PI * 0.05, true); g.arc(2.5, 1.7, 1.8, Math.PI * 0.1, Math.PI * 0.85);
        g.arc(0, -1, 2.1, 0, Math.PI * 2); g.fill();
      } else {
        g.ellipse(0, -1.4, 3.2, 4.5, 0.25, 0, Math.PI * 2); g.moveTo(0, 2); g.lineTo(0, 5);
      }
      g.stroke();
      if (index === 0 || index === 1 || index === 3) g.fill();
    } else if (activeThemeId === "space") {
      const rays = 6 + (index % 3);
      for (let ray = 0; ray < rays; ray++) {
        const angle = (Math.PI * 2 * ray) / rays;
        g.beginPath();
        g.moveTo(Math.cos(angle) * 2.2, Math.sin(angle) * 2.2);
        g.lineTo(Math.cos(angle) * (ray % 2 ? 5 : 6.5), Math.sin(angle) * (ray % 2 ? 5 : 6.5));
        g.stroke();
      }
      g.beginPath(); g.arc(0, 0, 2.8, 0, Math.PI * 2); g.fill();
    } else {
      const phase = index;
      g.beginPath(); g.arc(0, 0, 5.7, 0, Math.PI * 2); g.fill();
      g.save();
      g.beginPath(); g.arc(0, 0, 5.7, 0, Math.PI * 2); g.clip();
      g.fillStyle = face;
      if (phase === 0) {
        g.beginPath(); g.arc(-2.7, 0, 4.9, 0, Math.PI * 2); g.fill();
      } else if (phase === 1) {
        g.fillRect(-6, -6, 6, 12);
      } else if (phase === 2) {
        g.beginPath(); g.arc(-4.6, 0, 4.9, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    }
    g.restore();

    g.fillStyle = lit ? "#18130a" : "#f0e7d6";
    g.font = "700 7px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(activeTheme.rolloverLetters[index], 0, 9.3);
    g.restore();
  }

  function makeRolloverTexture(index, lit) {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    drawRolloverInsert(canvas.getContext("2d"), 64, 64, index, lit, 56);
    const texture = new THREE.CanvasTexture(canvas);
    texture.encoding = THREE.sRGBEncoding;
    return texture;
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
      if (activeThemeId === "space") {
        drawSpacePlayfieldBase(g);
        drawSpaceEnergyChannel(g);
        drawSpacePlayfieldDetails(g);
      } else {
        g.fillStyle = "#121610";
        g.fillRect(0, 0, W, H);
        drawCover(g, photos[activeTheme.art.backdrop], 0, 0, W, H * 0.57);

        const fade = g.createLinearGradient(0, H * 0.32, 0, H * 0.67);
        fade.addColorStop(0, "rgba(13, 19, 17, 0)");
        fade.addColorStop(0.55, "rgba(13, 19, 17, 0.5)");
        fade.addColorStop(1, "rgba(13, 19, 17, 0.72)");
        g.fillStyle = fade;
        g.fillRect(0, H * 0.32, W, H * 0.35);
        drawCover(g, photos[activeTheme.art.secondary], 0, H * 0.67, W, H * 0.33);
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
        if (activeThemeId === "wizard") {
          drawStarfallSigil(g, 254, 312, 105, 0.2);
          drawStarfallSigil(g, 254, 472, 62, 0.13);
        }
        if (activeThemeId === "hunting") {
          drawDeerArt(g, photos.muleDeer, 30, 440, 180);
          drawDeerArt(g, photos.whitetailBuck, 330, 492, 68, 0.01, 0.06);
        }

        g.save();
        g.lineCap = "round";
        g.lineJoin = "round";
        g.beginPath();
        g.moveTo(254, 425);
        g.bezierCurveTo(180, 470, 340, 520, 254, 600);
        g.bezierCurveTo(195, 650, 280, 700, 254, 755);
        if (isFishingTable) {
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
        } else {
          g.lineWidth = 48;
          g.strokeStyle = "rgba(3, 8, 9, 0.88)";
          g.stroke();
          g.lineWidth = 32;
          g.strokeStyle = "rgba(65, 43, 93, 0.82)";
          g.stroke();
          g.lineWidth = 1.5;
          g.strokeStyle = "rgba(190, 151, 247, 0.5)";
          g.stroke();
        }
        g.restore();
      }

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
      g.fillText(activeTheme.subtitle.toUpperCase(), 254, 520);
      g.fillStyle = "#f1e4c7";
      g.font = "700 20px Georgia, serif";
      g.fillText(activeTheme.title, 254, 545);
      g.fillStyle = "#d7c6a6";
      g.font = "600 8px Arial, sans-serif";
      g.fillText(activeTheme.backglassTitle, 254, 559);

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
      drawShotInsert(108, 350, -0.18, colorHex(progressionColor(bankProgressionLevel("left"), activeTheme.palette[0])), activeTheme.shotLabels.leftLoop);
      drawShotInsert(404, 350, 0.18, colorHex(progressionColor(bankProgressionLevel("right"), activeTheme.palette[0])), activeTheme.shotLabels.rightSpiral);
      drawShotInsert(254, 438, Math.PI / 2, missionReady ? colorHex(progressionColor(spinnerLevel, activeTheme.palette[0])) : "#dcae68", activeTheme.shotLabels.cabin);

      rollovers.forEach((rollover, index) => {
        drawRolloverInsert(g, rollover.x, rollover.y, index, rollover.lit);
      });

      if (activeThemeId === "space") {
        drawSpaceInsert(g, grizzlyBoss.x, grizzlyBoss.y, 74, 52, "fortress", "FORTRESS");
        drawSpaceInsert(g, 254, 298, 68, 48, "generator", "SHIELD");
        drawSpaceInsert(g, 132, 468, 66, 46, "raider", "RAIDER");
        drawSpaceInsert(g, 378, 468, 66, 46, "lumen", "LUMEN");
        drawSpaceInsert(g, 202, 622, 60, 44, "asteroid", "LASER");
        drawSpaceInsert(g, 306, 622, 60, 44, "torpedo", "ENGINE");
        drawSpaceInsert(g, 254, 472, 56, 38, "beacon", "BEACON");
      } else {
        drawPhotoInsert(g, photos[activeTheme.art.left], grizzlyBoss.x, grizzlyBoss.y, 74, 52, activeTheme.missions[2].title);
        drawPhotoInsert(g, photos[activeTheme.art.secondary], 254, 298, 68, 48, activeTheme.bankNames.right);
        drawPhotoInsert(g, photos[activeTheme.art.left], 132, 468, 66, 46, activeTheme.bankNames.left);
        drawPhotoInsert(g, photos[activeTheme.art.right], 378, 468, 66, 46, activeTheme.bankNames.right);
        drawPhotoInsert(g, photos[activeTheme.art.secondary], 202, 622, 60, 44, activeTheme.spinnerNames[0]);
        drawPhotoInsert(g, photos[activeTheme.art.left], 306, 622, 60, 44, activeTheme.spinnerNames[1]);
        drawPhotoInsert(
          g,
          activeThemeId === "hunting" ? null : photos[activeThemeId === "fishing" ? "river" : activeTheme.art.secondary],
          254,
          472,
          56,
          38,
          activeThemeId === "hunting" ? "SQUIRREL" : activeThemeId === "fishing" ? "RAINBOW TROUT" : "MOON BREW",
          activeThemeId === "fishing" ? 6 : 7,
        );
      }

      const apron = g.createLinearGradient(0, 690, 0, H);
      apron.addColorStop(0, activeThemeId === "space" ? "rgba(9, 24, 40, 0.68)" : "rgba(41, 35, 24, 0.48)");
      apron.addColorStop(1, activeThemeId === "space" ? "rgba(3, 8, 18, 0.96)" : "rgba(9, 11, 9, 0.92)");
      g.fillStyle = apron;
      g.beginPath();
      g.moveTo(0, 680); g.lineTo(156, 796); g.lineTo(156, H); g.lineTo(0, H);
      g.moveTo(490, 680); g.lineTo(352, 796); g.lineTo(352, H); g.lineTo(490, H);
      g.closePath();
      g.fill();
      g.strokeStyle = activeThemeId === "space" ? "rgba(77, 174, 231, 0.78)" : "rgba(198, 168, 109, 0.7)";
      g.lineWidth = 1.4;
      g.stroke();
      g.fillStyle = "#e4d2aa";
      g.font = "700 10px Georgia, serif";
      g.textAlign = "left";
      g.fillText(activeTheme.title, 14, 795);
      g.fillStyle = "#c3b493";
      g.font = "600 7px Arial, sans-serif";
      g.fillText(activeTheme.subtitle, 14, 810);
      g.textAlign = "right";
      g.fillStyle = "#e4d2aa";
      g.font = "700 9px Georgia, serif";
      g.fillText(activeTheme.shotLabels.leftLoop + " • " + activeTheme.shotLabels.rightSpiral, 476, 795);

      const lane = g.createLinearGradient(490, 0, 524, 0);
      lane.addColorStop(0, activeThemeId === "space" ? "#08111d" : "#111511");
      lane.addColorStop(0.45, activeThemeId === "space" ? "#26415b" : "#393a30");
      lane.addColorStop(1, activeThemeId === "space" ? "#08111d" : "#111511");
      g.fillStyle = lane;
      g.fillRect(490, 178, 34, 652);
      g.strokeStyle = activeThemeId === "space" ? "rgba(95, 177, 230, 0.42)" : "rgba(218, 207, 178, 0.35)";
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
    tex.userData.redraw = draw;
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
  const playfieldTexture = createPlayfieldTexture();
  const pfMat = new THREE.MeshPhysicalMaterial({
    map: playfieldTexture,
    roughness: 0.42,
    metalness: 0.02,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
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
      if (activeThemeId === "space") {
        drawCover(g, photos.spaceNebula, 0, 0, c.width, c.height);
        const spaceShade = g.createLinearGradient(0, 0, 0, c.height);
        spaceShade.addColorStop(0, "rgba(6, 13, 27, 0.48)");
        spaceShade.addColorStop(0.55, "rgba(5, 11, 23, 0.34)");
        spaceShade.addColorStop(1, "rgba(3, 8, 18, 0.82)");
        g.fillStyle = spaceShade;
        g.fillRect(0, 0, c.width, c.height);
        drawSpaceStarfield(g, 0, 0, c.width, c.height, 190);
        const planet = g.createRadialGradient(817, 322, 8, 817, 322, 142);
        planet.addColorStop(0, "rgba(76, 129, 173, 0.54)");
        planet.addColorStop(0.7, "rgba(22, 58, 91, 0.36)");
        planet.addColorStop(1, "rgba(9, 21, 39, 0)");
        g.fillStyle = planet;
        g.beginPath();
        g.arc(817, 322, 142, 0, Math.PI * 2);
        g.fill();
        drawEclipseFortress(g, 535, 250, 164, 72);
        drawSpaceFighter(g, 334, 259, 2.2, -0.12);
        drawSpaceFighter(g, 390, 315, 1.25, 0.14);
        drawSpaceFighter(g, 708, 192, 1.75, Math.PI + 0.18, true);
        drawSpaceFighter(g, 736, 300, 1.05, Math.PI - 0.12, true);
        drawSpaceLaser(g, 306, 292, 718, 206, "#43ff9a", 3);
        drawSpaceLaser(g, 742, 264, 351, 326, "#ff4b4e", 3);
        drawSpaceInsert(g, 151, 292, 188, 142, "raider", activeTheme.lore.heroes.toUpperCase());
        drawSpaceInsert(g, 873, 292, 188, 142, "helm", activeTheme.lore.villain.toUpperCase());
        g.save();
        g.textAlign = "center";
        g.fillStyle = "rgba(236, 190, 104, 0.92)";
        g.font = "700 11px Georgia, serif";
        g.fillText(
          `${activeTheme.lore.villain.toUpperCase()} OF ${activeTheme.lore.faction.toUpperCase()} • ${activeTheme.lore.fortress.toUpperCase()} • ${activeTheme.lore.energy.toUpperCase()}`,
          512,
          398,
        );
        g.restore();
      } else {
        drawCover(g, photos[activeTheme.art.backdrop], 0, 0, c.width, c.height);
        const shade = g.createLinearGradient(0, 0, 0, c.height);
        shade.addColorStop(0, "rgba(12, 15, 16, 0.28)");
        shade.addColorStop(0.48, "rgba(12, 15, 16, 0.54)");
        shade.addColorStop(1, "rgba(10, 12, 10, 0.82)");
        g.fillStyle = shade;
        g.fillRect(0, 0, c.width, c.height);
        if (activeThemeId === "wizard") drawStarfallBackglassMagic(g);
      }
      g.strokeStyle = "rgba(221, 187, 123, 0.95)";
      g.lineWidth = 5;
      g.strokeRect(12, 12, c.width - 24, c.height - 24);
      if (activeThemeId === "space") {
        // Space poster emblems are drawn above with the fleet and warlord art.
      } else {
        drawFramedPhoto(photos[activeTheme.art.left], 58, 220, 186, 142);
        drawFramedPhoto(photos[activeTheme.art.right], 780, 220, 186, 142);
        if (activeThemeId === "wizard") {
          drawStarfallSigil(g, 151, 291, 54, 0.72);
          drawStarfallSigil(g, 873, 291, 54, 0.72);
        }
      }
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
      const titleSize = Math.min(79, 820 / activeTheme.backglassTitle.length);
      g.font = `700 ${titleSize}px Georgia, serif`;
      const titleY = activeThemeId === "space" ? 112 : 164;
      g.strokeText(activeTheme.backglassTitle, 512, titleY);
      g.fillText(activeTheme.backglassTitle, 512, titleY);
      g.shadowBlur = 4;
      g.shadowOffsetY = 2;
      g.fillStyle = "#fff0d1";
      g.font = activeThemeId === "space" ? "700 22px Georgia, serif" : "700 26px Georgia, serif";
      g.fillText(activeTheme.backglassSubtitle, 512, activeThemeId === "space" ? 148 : 205);
      g.restore();
    };
    draw();
    const texture = new THREE.CanvasTexture(c);
    texture.encoding = THREE.sRGBEncoding;
    texture.userData.redraw = draw;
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
  const scorePanelCanvas = document.createElement("canvas");
  scorePanelCanvas.width = 1024;
  scorePanelCanvas.height = 224;
  const scorePanelContext = scorePanelCanvas.getContext("2d");
  const scorePanelTexture = new THREE.CanvasTexture(scorePanelCanvas);
  scorePanelTexture.encoding = THREE.sRGBEncoding;
  const scorePanelWidth = (W * SCALE + 0.6) * (484 / 1024);
  const scorePanelHeight = scorePanelWidth * (224 / 1024);
  const scorePanel = new THREE.Mesh(
    new THREE.PlaneGeometry(scorePanelWidth, scorePanelHeight),
    new THREE.MeshBasicMaterial({ map: scorePanelTexture, depthWrite: false })
  );
  scorePanel.position.set(
    0,
    backglassMesh.position.y + (0.5 - 295 / 420) * 9.4,
    backglassMesh.position.z + 0.045
  );
  scorePanel.renderOrder = 4;
  tableGroup.add(scorePanel);
  let scorePanelLastUpdate = -Infinity;
  let scorePanelLastKey = "";
  function updateBackglassScorePanel() {
    const now = performance.now();
    const displayHighScore = Math.max(score, highScore);
    const flashVisible = now < highScoreFlashUntil && Math.floor(now / 260) % 2 === 0;
    const panelStatus = frenzyRemaining > 0
      ? `${frenzyLabel} ${Math.ceil(frenzyRemaining / 60)}S`
      : finalModeActive
        ? `${activeTheme.finalModeName} ${Math.ceil(finalModeRemaining / 60)}S`
        : `BALL ${Math.min(ballNum, totalBallCount())} / ${totalBallCount()}`;
    const key = `${score}|${displayHighScore}|${ballNum}|${flashVisible}|${panelStatus}`;
    if (key === scorePanelLastKey || now - scorePanelLastUpdate < 100) return;
    scorePanelLastKey = key;
    scorePanelLastUpdate = now;

    const g = scorePanelContext;
    g.clearRect(0, 0, scorePanelCanvas.width, scorePanelCanvas.height);
    g.fillStyle = "#070908";
    g.fillRect(0, 0, scorePanelCanvas.width, scorePanelCanvas.height);
    g.fillStyle = "rgba(255, 171, 44, 0.11)";
    for (let y = 9; y < 224; y += 10) {
      for (let x = 9; x < 1024; x += 10) {
        g.beginPath();
        g.arc(x, y, 1.25, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.strokeStyle = "rgba(241, 166, 54, 0.52)";
    g.lineWidth = 3;
    g.strokeRect(5, 5, 1014, 214);
    g.strokeStyle = "rgba(241, 166, 54, 0.32)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(512, 18);
    g.lineTo(512, 206);
    g.stroke();

    g.textAlign = "center";
    g.textBaseline = "middle";
    g.shadowColor = "rgba(255, 173, 54, 0.7)";
    g.shadowBlur = 10;
    g.fillStyle = "#ffcf68";
    g.font = "700 36px 'Courier New', monospace";
    g.fillText("SCORE", 256, 30);
    g.fillText("HIGH SCORE", 768, 30);
    g.fillStyle = "#ff9b27";
    g.font = "700 102px 'Courier New', monospace";
    const fitScore = (value, centerX) => {
      let fontSize = 102;
      g.font = `700 ${fontSize}px 'Courier New', monospace`;
      const text = value.toLocaleString("en-US");
      while (g.measureText(text).width > 430 && fontSize > 30) {
        fontSize -= 2;
        g.font = `700 ${fontSize}px 'Courier New', monospace`;
      }
      g.fillText(text, centerX, 107);
    };
    fitScore(score, 256);
    fitScore(displayHighScore, 768);
    g.shadowBlur = 0;
    g.fillStyle = "rgba(255, 204, 106, 0.78)";
    g.font = "700 20px 'Courier New', monospace";
    g.fillText(panelStatus, 512, 204, 960);
    if (flashVisible) {
      g.shadowColor = "#ffbd43";
      g.shadowBlur = 12;
      g.fillStyle = "#fff0a3";
      g.font = "700 22px 'Courier New', monospace";
      g.fillText("NEW HIGH SCORE", 768, 190);
      g.shadowBlur = 0;
    }
    scorePanelTexture.needsUpdate = true;
  }
  updateBackglassScorePanel();
  const backglassFlyoverCanvas = document.createElement("canvas");
  backglassFlyoverCanvas.width = 256;
  backglassFlyoverCanvas.height = 80;
  const backglassFlyoverContext = backglassFlyoverCanvas.getContext("2d");
  function drawBackglassFlyover() {
    const g = backglassFlyoverContext;
    g.clearRect(0, 0, 256, 80);
    g.save();
    if (activeThemeId === "hunting") {
      g.fillStyle = "#e1dccb";
      g.strokeStyle = "#2a271f";
      g.lineWidth = 1.6;
      const geese = [[128, 12, 18], [84, 31, 15], [172, 31, 15], [44, 54, 12], [212, 54, 12]];
      for (const [x, y, size] of geese) {
        g.beginPath();
        g.moveTo(x, y - size * 0.35);
        g.quadraticCurveTo(x - size * 0.38, y - size * 0.15, x - size, y - size * 0.72);
        g.quadraticCurveTo(x - size * 0.44, y + size * 0.24, x, y + size * 0.42);
        g.quadraticCurveTo(x + size * 0.44, y + size * 0.24, x + size, y - size * 0.72);
        g.quadraticCurveTo(x + size * 0.38, y - size * 0.15, x, y - size * 0.35);
        g.closePath();
        g.fill();
        g.stroke();
      }
    } else if (activeThemeId === "fishing") {
      const fish = g.createLinearGradient(54, 22, 205, 64);
      fish.addColorStop(0, "#9ed8c9");
      fish.addColorStop(0.48, "#548f9d");
      fish.addColorStop(1, "#254f60");
      g.fillStyle = fish;
      g.beginPath();
      g.ellipse(128, 42, 62, 19, -0.18, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.moveTo(70, 42); g.lineTo(43, 22); g.lineTo(49, 42); g.lineTo(43, 62); g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(126, 26); g.lineTo(146, 8); g.lineTo(147, 29); g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(122, 57); g.lineTo(143, 72); g.lineTo(147, 54); g.closePath();
      g.fill();
      g.fillStyle = "#e5d29a";
      g.beginPath(); g.arc(174, 37, 3.2, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#07141a";
      g.beginPath(); g.arc(175, 37, 1.5, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "rgba(164, 219, 222, 0.8)";
      g.lineWidth = 2;
      g.beginPath(); g.moveTo(106, 61); g.quadraticCurveTo(126, 73, 152, 65); g.stroke();
    } else if (activeThemeId === "space") {
      g.shadowColor = "#43bcff";
      g.shadowBlur = 10;
      g.fillStyle = "#c4edff";
      g.beginPath();
      g.moveTo(127, 8); g.lineTo(139, 31); g.lineTo(180, 47); g.lineTo(137, 44);
      g.lineTo(128, 71); g.lineTo(119, 44); g.lineTo(76, 47); g.lineTo(117, 31);
      g.closePath();
      g.fill();
      g.fillStyle = "#2d85c4";
      g.beginPath(); g.moveTo(122, 34); g.lineTo(134, 34); g.lineTo(128, 53); g.closePath(); g.fill();
      g.strokeStyle = "#ff5946";
      g.lineWidth = 4;
      g.beginPath(); g.moveTo(146, 39); g.lineTo(242, 17); g.stroke();
      g.shadowBlur = 0;
    } else {
      g.fillStyle = "#34213c";
      g.beginPath();
      g.moveTo(128, 6); g.lineTo(115, 27); g.quadraticCurveTo(85, 29, 73, 53);
      g.quadraticCurveTo(98, 69, 128, 67); g.quadraticCurveTo(158, 69, 183, 53);
      g.quadraticCurveTo(171, 29, 141, 27); g.closePath(); g.fill();
      g.fillStyle = "#8a6799";
      g.beginPath(); g.moveTo(112, 39); g.lineTo(60, 24); g.lineTo(92, 56); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(144, 39); g.lineTo(196, 24); g.lineTo(164, 56); g.closePath(); g.fill();
      g.fillStyle = "#e8ca76";
      g.beginPath(); g.arc(119, 39, 4, 0, Math.PI * 2); g.arc(137, 39, 4, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#17121a";
      g.beginPath(); g.arc(119, 39, 1.6, 0, Math.PI * 2); g.arc(137, 39, 1.6, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  }
  drawBackglassFlyover();
  const backglassFlyoverTexture = new THREE.CanvasTexture(backglassFlyoverCanvas);
  backglassFlyoverTexture.encoding = THREE.sRGBEncoding;
  const backglassFlyoverSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: backglassFlyoverTexture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    opacity: 0,
  }));
  const flyoverCenterY = backglassMesh.position.y + (0.5 - 65 / 420) * 9.4;
  backglassFlyoverSprite.position.set(-2.6, flyoverCenterY, backglassMesh.position.z + 0.075);
  backglassFlyoverSprite.scale.set(5.5, 1.72, 1);
  backglassFlyoverSprite.renderOrder = 6;
  backglassFlyoverSprite.visible = false;
  tableGroup.add(backglassFlyoverSprite);
  let backglassFlyoverFrame = -1;
  let backglassFlyoverWait = 18 * 60 + Math.floor(Math.random() * 7 * 60);
  function startBackglassFlyover() {
    backglassFlyoverFrame = 0;
    backglassFlyoverSprite.visible = true;
    backglassFlyoverSprite.material.opacity = 0;
  }
  function updateBackglassFlyover() {
    if (backglassFlyoverFrame < 0) {
      backglassFlyoverWait--;
      if (backglassFlyoverWait <= 0) startBackglassFlyover();
      return;
    }
    const duration = 360;
    const progress = Math.min(1, backglassFlyoverFrame / duration);
    backglassFlyoverSprite.position.x = -2.6 + progress * 5.2;
    backglassFlyoverSprite.position.y = flyoverCenterY + (activeThemeId === "fishing" ? Math.sin(progress * Math.PI) * 0.5 : Math.sin(progress * Math.PI) * 0.12);
    backglassFlyoverSprite.material.opacity = Math.min(1, progress * 7, (1 - progress) * 7) * 0.92;
    backglassFlyoverFrame++;
    if (progress >= 1) {
      backglassFlyoverFrame = -1;
      backglassFlyoverWait = 12 * 60 + Math.floor(Math.random() * 6 * 60);
      backglassFlyoverSprite.visible = false;
    }
  }

  const backglassBorderPositions = [];
  const backglassBorderHalfWidth = (W * SCALE + 0.6) / 2 - 0.28;
  const backglassBorderHalfHeight = 9.4 / 2 - 0.24;
  const backglassBorderZ = backglassMesh.position.z + 0.065;
  const borderDotsAcross = 32;
  const borderDotsSide = 14;
  for (let i = 0; i < borderDotsAcross; i++) {
    const x = -backglassBorderHalfWidth + (2 * backglassBorderHalfWidth * i) / (borderDotsAcross - 1);
    backglassBorderPositions.push(x, backglassMesh.position.y + backglassBorderHalfHeight, backglassBorderZ);
  }
  for (let i = 1; i <= borderDotsSide; i++) {
    const y = backglassMesh.position.y + backglassBorderHalfHeight - (2 * backglassBorderHalfHeight * i) / (borderDotsSide + 1);
    backglassBorderPositions.push(backglassBorderHalfWidth, y, backglassBorderZ);
  }
  for (let i = 0; i < borderDotsAcross; i++) {
    const x = backglassBorderHalfWidth - (2 * backglassBorderHalfWidth * i) / (borderDotsAcross - 1);
    backglassBorderPositions.push(x, backglassMesh.position.y - backglassBorderHalfHeight, backglassBorderZ);
  }
  for (let i = 1; i <= borderDotsSide; i++) {
    const y = backglassMesh.position.y - backglassBorderHalfHeight + (2 * backglassBorderHalfHeight * i) / (borderDotsSide + 1);
    backglassBorderPositions.push(-backglassBorderHalfWidth, y, backglassBorderZ);
  }
  const backglassBorderGeometry = new THREE.BufferGeometry();
  backglassBorderGeometry.setAttribute("position", new THREE.Float32BufferAttribute(backglassBorderPositions, 3));
  const backglassBorderColors = new Float32Array((borderDotsAcross * 2 + borderDotsSide * 2) * 3);
  backglassBorderGeometry.setAttribute("color", new THREE.BufferAttribute(backglassBorderColors, 3));
  const backglassBorderLights = new THREE.Points(
    backglassBorderGeometry,
    new THREE.PointsMaterial({ size: 0.13, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false })
  );
  backglassBorderLights.renderOrder = 5;
  tableGroup.add(backglassBorderLights);
  function updateBackglassLightChase() {
    if (frameCount % 3 !== 0) return;
    const colors = backglassBorderGeometry.attributes.color;
    const count = colors.count;
    const phase = frameCount * 0.055;
    for (let i = 0; i < count; i++) {
      const distance = Math.min((i - phase + count) % count, (phase - i + count) % count);
      const brightness = 0.12 + 0.88 * Math.exp(-(distance * distance) / 7);
      colors.setXYZ(i, 0.22 + brightness * 0.78, 0.1 + brightness * 0.56, 0.035 + brightness * 0.12);
    }
    colors.needsUpdate = true;
  }
  updateBackglassLightChase();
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
    const glow = makeGlowSprite(sp.color, halfW * 3.8, 0.2);
    glow.sprite.position.set(0, -0.58, -0.18);
    flapperPivot.add(glow.sprite);
    flapperPivot.add(plate);
    group.add(flapperPivot);

    tableGroup.add(group);
    spinnerMeshes.push({ pivot: flapperPivot, mat: plateMat, glow });
  }

  // 8. Dedicated Multiball Zone — 3D Montana "TROPHY CABIN BALL LOCK" Scoop!
  const cabinGroup = new THREE.Group();
  cabinGroup.position.set(toWX(cabinLock.x), 0, toWZ(cabinLock.y));
  // Recessed dark scoop pit
  const scoopRimMat = new THREE.MeshStandardMaterial({ color: 0xffc857, emissive: 0xd97a16, emissiveIntensity: 0.9, metalness: 0.8, roughness: 0.2 });
  const scoopRim = new THREE.Mesh(
    new THREE.TorusGeometry(cabinLock.r * SCALE, 0.14, 12, 28),
    scoopRimMat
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
  const cabinChimney = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.54, 0.34), roofMat);
  cabinChimney.position.set(-0.72, 1.94, -0.25);
  cabinGroup.add(cabinChimney);
  tableGroup.add(cabinGroup);
  const cabinMissionIntroCanvas = document.createElement("canvas");
  cabinMissionIntroCanvas.width = 512;
  cabinMissionIntroCanvas.height = 512;
  const cabinMissionIntroContext = cabinMissionIntroCanvas.getContext("2d");
  const cabinMissionIntroTexture = new THREE.CanvasTexture(cabinMissionIntroCanvas);
  cabinMissionIntroTexture.encoding = THREE.sRGBEncoding;
  const cabinMissionIntroSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: cabinMissionIntroTexture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    opacity: 0,
  }));
  cabinMissionIntroSprite.position.set(toWX(cabinLock.x), 5.15, toWZ(188));
  cabinMissionIntroSprite.scale.set(5.5, 5.5, 1);
  cabinMissionIntroSprite.renderOrder = 12;
  cabinMissionIntroSprite.visible = false;
  tableGroup.add(cabinMissionIntroSprite);
  let cabinMissionIntro = null;

  function cabinMissionIntroTitle(mission) {
    if (activeThemeId === "hunting") {
      return ["WHITETAIL HUNT", "ELK HUNT", "GRIZZLY HUNT", "SQUIRREL HUNT"][mission.index] || mission.title.toUpperCase();
    }
    return mission.title.toUpperCase();
  }

  function drawCabinMissionIntro(frame, progress, mission, image) {
    const g = cabinMissionIntroContext;
    g.clearRect(0, 0, 512, 512);
    const color = activeThemeId === "space" ? "#4cb8ff"
      : activeThemeId === "fishing" ? "#68e0df"
        : activeThemeId === "wizard" ? "#c792ff" : "#f2cb72";
    const locked = progress > 0.58;
    const driftScale = Math.max(0.035, 1 - progress * 1.35);
    const crossX = 256 + Math.sin(frame * 0.055) * 76 * driftScale;
    const crossY = 224 + Math.cos(frame * 0.043) * 54 * driftScale;
    const pulse = locked ? 1 + Math.sin(frame * 0.42) * 0.11 : 1;

    g.save();
    g.globalAlpha = 0.92;
    g.fillStyle = "rgba(4, 8, 12, 0.76)";
    g.beginPath();
    g.arc(256, 226, 218, 0, Math.PI * 2);
    g.fill();
    g.save();
    g.beginPath();
    g.arc(256, 226, 184 * pulse, 0, Math.PI * 2);
    g.clip();
    if (image?.complete && image.naturalWidth > 0) {
      drawCover(g, image, 72, 42, 368, 368);
      g.fillStyle = "rgba(3, 7, 9, 0.42)";
      g.fillRect(72, 42, 368, 368);
    } else {
      const backdrop = g.createRadialGradient(256, 220, 18, 256, 220, 192);
      backdrop.addColorStop(0, activeThemeId === "wizard" ? "#543d79" : "#375063");
      backdrop.addColorStop(1, "#071016");
      g.fillStyle = backdrop;
      g.fillRect(64, 34, 384, 384);
    }
    if (activeThemeId === "fishing") {
      g.strokeStyle = "rgba(108, 232, 222, 0.64)";
      g.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.ellipse(256, 250, 50 + i * 30 + Math.sin(frame * 0.04 + i) * 5, 15 + i * 8, 0, 0, Math.PI * 2);
        g.stroke();
      }
      g.fillStyle = "#dfb75f";
      g.beginPath();
      g.ellipse(256, 226 + Math.sin(frame * 0.08) * 8, 11, 19, -0.2, 0, Math.PI * 2);
      g.fill();
    } else if (activeThemeId === "wizard") {
      const glow = g.createRadialGradient(crossX, crossY, 6, crossX, crossY, 140);
      glow.addColorStop(0, "rgba(231, 202, 255, 0.7)");
      glow.addColorStop(0.42, "rgba(166, 102, 226, 0.3)");
      glow.addColorStop(1, "rgba(122, 82, 190, 0)");
      g.fillStyle = glow;
      g.fillRect(64, 34, 384, 384);
      drawStarfallSigil(g, 256, 226, 136, 0.38);
      for (let i = 0; i < 9; i++) {
        const angle = frame * 0.035 + i * 2.4;
        const radius = 58 + (i % 3) * 28;
        const sx = 256 + Math.cos(angle) * radius;
        const sy = 226 + Math.sin(angle * 1.2) * radius;
        g.fillStyle = `rgba(244, 219, 255, ${0.45 + (i % 3) * 0.12})`;
        g.beginPath();
        g.arc(sx, sy, 2 + (i % 2), 0, Math.PI * 2);
        g.fill();
      }
    } else if (activeThemeId === "space") {
      g.strokeStyle = "rgba(69, 185, 255, 0.24)";
      g.lineWidth = 1;
      for (let i = 0; i < 6; i++) {
        const radius = 48 + i * 24;
        g.beginPath();
        g.ellipse(256, 226, radius, radius * 0.45, frame * 0.002, 0, Math.PI * 2);
        g.stroke();
      }
    }
    g.restore();

    g.strokeStyle = color;
    g.lineWidth = locked ? 5 : 3;
    g.shadowColor = color;
    g.shadowBlur = locked ? 22 : 10;
    g.beginPath();
    g.arc(256, 226, 188 * pulse, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.moveTo(crossX - 30, crossY); g.lineTo(crossX - 9, crossY);
    g.moveTo(crossX + 9, crossY); g.lineTo(crossX + 30, crossY);
    g.moveTo(crossX, crossY - 30); g.lineTo(crossX, crossY - 9);
    g.moveTo(crossX, crossY + 9); g.lineTo(crossX, crossY + 30);
    g.stroke();
    g.beginPath();
    g.arc(crossX, crossY, locked ? 13 * pulse : 9, 0, Math.PI * 2);
    g.stroke();
    if (locked) {
      g.lineWidth = 8;
      g.globalAlpha = 0.42;
      g.beginPath();
      g.arc(256, 226, 202 + Math.sin(frame * 0.42) * 5, 0, Math.PI * 2);
      g.stroke();
    }

    g.globalAlpha = 1;
    g.shadowBlur = 0;
    g.fillStyle = "rgba(4, 7, 10, 0.88)";
    g.fillRect(30, 430, 452, 56);
    g.strokeStyle = color;
    g.lineWidth = 2;
    g.strokeRect(30, 430, 452, 56);
    g.fillStyle = "#fff3d3";
    g.font = "700 27px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(cabinMissionIntroTitle(mission), 256, 458, 430);
    g.restore();
    cabinMissionIntroTexture.needsUpdate = true;
  }

  function startCabinMissionIntro(mission) {
    let image = null;
    if (activeThemeId === "space") {
      image = new Image();
      image.src = createSpaceMissionEmblem(mission.index);
    } else {
      const missionPhotoKeys = activeThemeId === "hunting"
        ? ["whitetail", "elk", "grizzly", "muleDeer"]
        : activeThemeId === "fishing"
          ? ["cutthroat", "bass", "walleye", "pike"]
          : [activeTheme.art.left, activeTheme.art.right, "wizardCastle", "wizardCastle"];
      image = photos[missionPhotoKeys[mission.index]] || photos.wizardCastle;
    }
    cabinMissionIntro = { mission, image, frame: 0, duration: 162 };
    cabinMissionIntroSprite.visible = true;
    cabinMissionIntroSprite.material.opacity = 1;
    drawCabinMissionIntro(0, 0, mission, image);
  }

  function updateCabinMissionIntro() {
    if (!cabinMissionIntro) return;
    const intro = cabinMissionIntro;
    intro.frame++;
    const progress = Math.min(1, intro.frame / intro.duration);
    if (intro.frame % 5 === 0) drawCabinMissionIntro(intro.frame, progress, intro.mission, intro.image);
    cabinMissionIntroSprite.material.opacity = progress > 0.72 ? Math.max(0, (1 - progress) / 0.28) : 1;
    cabinMissionIntroSprite.position.y = 5.15 + Math.sin(progress * Math.PI) * 0.08;
    if (intro.frame >= intro.duration) {
      cabinMissionIntroSprite.visible = false;
      cabinMissionIntroSprite.material.opacity = 0;
      cabinMissionIntro = null;
    }
  }
  const cabinSmokeCanvas = document.createElement("canvas");
  cabinSmokeCanvas.width = 128;
  cabinSmokeCanvas.height = 128;
  const cabinSmokeContext = cabinSmokeCanvas.getContext("2d");
  const cabinSmokeGradient = cabinSmokeContext.createRadialGradient(64, 64, 2, 64, 64, 62);
  cabinSmokeGradient.addColorStop(0, "rgba(239, 232, 216, 0.34)");
  cabinSmokeGradient.addColorStop(0.46, "rgba(214, 211, 201, 0.2)");
  cabinSmokeGradient.addColorStop(1, "rgba(195, 195, 189, 0)");
  cabinSmokeContext.fillStyle = cabinSmokeGradient;
  cabinSmokeContext.fillRect(0, 0, 128, 128);
  const cabinSmokeTexture = new THREE.CanvasTexture(cabinSmokeCanvas);
  cabinSmokeTexture.encoding = THREE.sRGBEncoding;
  const cabinSmokeParticles = Array.from({ length: 10 }, () => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: cabinSmokeTexture,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }));
    sprite.scale.set(0.45, 0.45, 1);
    sprite.visible = false;
    tableGroup.add(sprite);
    return { sprite, active: false, age: 0, life: 0, baseOpacity: 0, baseScale: 0, startX: 0, startY: 0, startZ: 0, phase: 0 };
  });
  let nextAmbientSmokeFrame = 80 + Math.floor(Math.random() * 80);
  function spawnCabinSmoke(count = 1, lockBurst = false) {
    for (let i = 0; i < count; i++) {
      const particle = cabinSmokeParticles.find((candidate) => !candidate.active);
      if (!particle) return;
      particle.active = true;
      particle.age = 0;
      particle.life = lockBurst ? 72 : 150;
      particle.baseOpacity = lockBurst ? 0.18 : 0.1;
      particle.baseScale = 0.32 + Math.random() * 0.14;
      particle.startX = cabinGroup.position.x - 0.72 + (Math.random() - 0.5) * 0.26;
      particle.startY = 2.23;
      particle.startZ = cabinGroup.position.z - 0.25 + (Math.random() - 0.5) * 0.2;
      particle.phase = Math.random() * Math.PI * 2;
      particle.sprite.visible = true;
      particle.sprite.material.opacity = particle.baseOpacity;
    }
  }
  function updateCabinSmoke() {
    if ((activeThemeId === "hunting" || activeThemeId === "fishing") && frameCount >= nextAmbientSmokeFrame) {
      spawnCabinSmoke();
      nextAmbientSmokeFrame = frameCount + 170 + Math.floor(Math.random() * 140);
    }
    for (const particle of cabinSmokeParticles) {
      if (!particle.active) continue;
      particle.age++;
      const progress = particle.age / particle.life;
      if (progress >= 1) {
        particle.active = false;
        particle.sprite.visible = false;
        particle.sprite.material.opacity = 0;
        continue;
      }
      particle.sprite.position.set(
        particle.startX + Math.sin(frameCount * 0.035 + particle.phase) * 0.13 * progress,
        particle.startY + progress * 0.82,
        particle.startZ - progress * 0.08
      );
      particle.sprite.scale.setScalar(particle.baseScale + progress * 0.62);
      particle.sprite.material.opacity = particle.baseOpacity * Math.sin(progress * Math.PI);
    }
  }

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
    if (activeThemeId === "space") {
      const spaceBg = bossPhotoContext.createLinearGradient(0, 0, 768, 512);
      spaceBg.addColorStop(0, "#091426");
      spaceBg.addColorStop(1, "#18344b");
      bossPhotoContext.fillStyle = spaceBg;
      bossPhotoContext.fillRect(8, 8, 752, 496);
      drawSpaceStarfield(bossPhotoContext, 8, 8, 752, 496, 82);
      drawEclipseFortress(bossPhotoContext, 384, 226, 170, 42);
      bossPhotoContext.fillStyle = "#e6b55d";
      bossPhotoContext.font = "700 31px Georgia, serif";
      bossPhotoContext.textAlign = "center";
      bossPhotoContext.shadowColor = "#c07625";
      bossPhotoContext.shadowBlur = 13;
      bossPhotoContext.fillText("ECLIPSE FORTRESS", 384, 466);
    } else {
      drawCover(bossPhotoContext, photos[activeTheme.art.right], 8, 8, 752, 496);
    }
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
  let legendLunkerBodyMat = null;
  let legendLunkerGroup = null;
  let bossBearCreature = null;
  const decorativeCreatures = [];
  if (activeThemeId === "hunting") bossPhoto.visible = false;
  if (activeThemeId === "fishing") {
    bossPhoto.visible = false;
    const lunkerGroup = new THREE.Group();
    legendLunkerGroup = lunkerGroup;
    lunkerGroup.position.set(0, 1.68, 0.28);
    const fishBodyMat = new THREE.MeshPhysicalMaterial({
      color: 0x536b45,
      metalness: 0.38,
      roughness: 0.24,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      emissive: 0x13200d,
      emissiveIntensity: 0.12,
    });
    legendLunkerBodyMat = fishBodyMat;
    const fishBody = new THREE.Mesh(new THREE.SphereGeometry(0.68, 32, 22), fishBodyMat);
    fishBody.scale.set(1.25, 0.56, 0.45);
    lunkerGroup.add(fishBody);

    const finMat = new THREE.MeshPhysicalMaterial({
      color: 0x35472f,
      metalness: 0.34,
      roughness: 0.3,
      clearcoat: 0.82,
    });
    const tailShape = new THREE.Shape();
    tailShape.moveTo(-0.78, 0);
    tailShape.quadraticCurveTo(-1.16, 0.38, -1.52, 0.42);
    tailShape.quadraticCurveTo(-1.4, 0.13, -1.28, 0);
    tailShape.quadraticCurveTo(-1.4, -0.13, -1.52, -0.42);
    tailShape.quadraticCurveTo(-1.16, -0.38, -0.78, 0);
    const tailFin = new THREE.Mesh(new THREE.ShapeGeometry(tailShape, 12), finMat);
    tailFin.position.z = -0.015;
    lunkerGroup.add(tailFin);

    const dorsalShape = new THREE.Shape();
    dorsalShape.moveTo(-0.42, 0.25);
    dorsalShape.quadraticCurveTo(-0.12, 0.68, 0.25, 0.31);
    dorsalShape.lineTo(0.05, 0.2);
    dorsalShape.closePath();
    const dorsalFin = new THREE.Mesh(new THREE.ShapeGeometry(dorsalShape, 10), finMat);
    dorsalFin.position.z = 0.01;
    lunkerGroup.add(dorsalFin);

    const pectoralShape = new THREE.Shape();
    pectoralShape.moveTo(0.08, 0.02);
    pectoralShape.quadraticCurveTo(0.35, -0.03, 0.29, -0.3);
    pectoralShape.lineTo(-0.02, -0.1);
    pectoralShape.closePath();
    const pectoralFin = new THREE.Mesh(new THREE.ShapeGeometry(pectoralShape, 8), finMat);
    pectoralFin.position.z = 0.25;
    lunkerGroup.add(pectoralFin);

    const scaleMat = new THREE.MeshStandardMaterial({ color: 0xb29a5e, metalness: 0.55, roughness: 0.32 });
    for (const x of [-0.48, -0.24, 0, 0.24, 0.46]) {
      for (const y of [-0.13, 0.1]) {
        const scale = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 6), scaleMat);
        scale.position.set(x, y, 0.275);
        scale.scale.set(1, 0.74, 0.36);
        lunkerGroup.add(scale);
      }
    }
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xe5d9ad }),
    );
    eye.position.set(0.7, 0.11, 0.23);
    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0x101511 }),
    );
    pupil.position.set(0.73, 0.11, 0.3);
    lunkerGroup.add(eye, pupil);
    grizzlyGroup.add(lunkerGroup);
  }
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

  const animalShadowTexture = (() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const context = canvas.getContext("2d");
    const gradient = context.createRadialGradient(64, 64, 4, 64, 64, 62);
    gradient.addColorStop(0, "rgba(0,0,0,0.38)");
    gradient.addColorStop(0.58, "rgba(0,0,0,0.2)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(canvas);
  })();
  const animalRippleTexture = (() => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 64;
    const context = canvas.getContext("2d");
    for (let index = 0; index < 3; index++) {
      context.beginPath();
      context.ellipse(64, 32, 18 + index * 15, 9 + index * 4, 0, 0, Math.PI * 2);
      context.strokeStyle = `rgba(116,207,225,${0.42 - index * 0.1})`;
      context.lineWidth = 2;
      context.stroke();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.encoding = THREE.sRGBEncoding;
    return texture;
  })();
  animalShadowTexture.encoding = THREE.sRGBEncoding;
  const animalWorldPosition = new THREE.Vector3();

  function createPhotoStandee(parent, position, assetName, height, maxWidth, options = {}) {
    const anchor = new THREE.Group();
    anchor.position.set(...position);
    parent.add(anchor);
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: animalShadowTexture, transparent: true, opacity: 0.32, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;
    anchor.add(shadow);
    const root = new THREE.Group();
    root.position.y = options.baseY ?? 0.04;
    anchor.add(root);
    const imageMaterial = new THREE.MeshStandardMaterial({
      transparent: true,
      alphaTest: 0.4,
      roughness: 0.8,
      side: THREE.DoubleSide,
      depthTest: true,
      depthWrite: false,
      emissive: 0x140c04,
      emissiveIntensity: 0.12,
    });
    const rimMaterial = new THREE.MeshBasicMaterial({
      color: 0xffd28a,
      transparent: true,
      opacity: 0,
      alphaTest: 0.25,
      side: THREE.DoubleSide,
      depthTest: true,
      depthWrite: false,
    });
    const image = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), imageMaterial);
    const rim = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), rimMaterial);
    image.position.z = 0.015;
    rim.position.z = -0.01;
    image.renderOrder = 51;
    rim.renderOrder = 50;
    root.add(rim, image);
    textureLoader.load(`assets/cutout_${assetName}.png`, (texture) => {
      texture.encoding = THREE.sRGBEncoding;
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      imageMaterial.map = texture;
      rimMaterial.map = texture;
      imageMaterial.needsUpdate = true;
      rimMaterial.needsUpdate = true;
      const aspect = texture.image.width / texture.image.height;
      const displayHeight = Math.min(height, maxWidth / aspect);
      const width = displayHeight * aspect;
      const direction = options.flip ? -1 : 1;
      image.scale.set(width * direction, displayHeight, 1);
      rim.scale.set(width * 1.045 * direction, displayHeight * 1.035, 1);
      image.position.y = displayHeight / 2;
      rim.position.y = displayHeight / 2;
      shadow.scale.set(width * 0.88, 0.7, 1);
    });

    const creature = {
      anchor,
      root,
      image,
      imageMaterial,
      rimMaterial,
      shadow,
      bankSide: options.bankSide,
      fish: options.fish === true,
      baseY: options.baseY ?? 0.04,
      tiltX: options.tiltX ?? 0,
      landscapeTiltX: options.landscapeTiltX ?? options.tiltX ?? 0,
      phase: Math.random() * Math.PI * 2,
      reaction: 0,
      hitState: false,
      splashTimer: 0,
      splashParticles: [],
    };
    if (creature.fish) {
      creature.ripple = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ map: animalRippleTexture, transparent: true, opacity: 0.36, depthWrite: false })
      );
      creature.ripple.rotation.x = -Math.PI / 2;
      creature.ripple.position.y = 0.032;
      creature.ripple.position.z = -0.08;
      creature.ripple.scale.set(3.3, 1.1, 1);
      anchor.add(creature.ripple);
      const splashMaterial = new THREE.MeshBasicMaterial({ color: 0x8fe9ff, transparent: true, opacity: 0.85 });
      for (let index = 0; index < 6; index++) {
        const particle = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 4), splashMaterial.clone());
        particle.visible = false;
        anchor.add(particle);
        creature.splashParticles.push(particle);
      }
    }
    return creature;
  }

  function animateAnimal(creature, hit = false) {
    if (hit && !creature.hitState) {
      creature.reaction = 18;
      if (creature.fish) creature.splashTimer = 24;
    }
    creature.hitState = hit;
    if (creature.reaction > 0) creature.reaction--;
    const pulse = creature.reaction > 0 ? Math.sin((18 - creature.reaction) / 18 * Math.PI) : 0;
    const idle = Math.sin(frameCount * 0.035 + creature.phase);
    const leapFrame = (frameCount + creature.phase * 100) % 660;
    const leap = creature.fish && leapFrame < 38 ? Math.sin(leapFrame / 38 * Math.PI) : 0;
    creature.root.position.y = creature.baseY + idle * 0.018 + pulse * 0.2 + leap * 0.42;
    creature.root.scale.setScalar(1 + idle * 0.015);
    const portraitView = window.innerWidth / window.innerHeight < 0.85;
    creature.root.rotation.x = portraitView ? creature.tiltX : creature.landscapeTiltX;
    creature.root.rotation.z = idle * 0.012 + pulse * 0.2 + leap * 0.32;
    creature.anchor.getWorldPosition(animalWorldPosition);
    creature.root.rotation.y = Math.atan2(camera.position.x - animalWorldPosition.x, camera.position.z - animalWorldPosition.z);
    creature.rimMaterial.opacity = pulse * 0.7;
    creature.imageMaterial.emissiveIntensity = 0.12 + pulse * 0.7;
    creature.shadow.material.opacity = 0.32 - leap * 0.12;
    if (creature.ripple) {
      creature.ripple.material.opacity = 0.3 + leap * 0.4;
      creature.ripple.scale.set(3.3 + leap * 0.35, 1.1 + leap * 0.16, 1);
    }
    if (creature.splashTimer > 0) {
      const progress = 1 - creature.splashTimer / 24;
      creature.splashParticles.forEach((particle, index) => {
        const angle = index / creature.splashParticles.length * Math.PI * 2;
        particle.visible = true;
        particle.position.set(Math.cos(angle) * progress * 0.62, 0.08 + Math.sin(progress * Math.PI) * (0.18 + (index % 3) * 0.08), Math.sin(angle) * 0.24);
        particle.material.opacity = 0.85 * (1 - progress);
        particle.scale.setScalar(1 - progress * 0.45);
      });
      creature.splashTimer--;
    } else if (creature.splashParticles.length) {
      creature.splashParticles.forEach((particle) => { particle.visible = false; });
    }
  }

  if (activeThemeId === "hunting") {
    bossBearCreature = createPhotoStandee(grizzlyGroup, [0, 0, 0.32], "grizzly_bear", 2.75, 2.1, { baseY: 0.42 });
    decorativeCreatures.push(createPhotoStandee(tableGroup, [toWX(78.5), 0.925, toWZ(860) + 0.3], "whitetail_buck", 6.8, 6.0, { bankSide: "left", tiltX: -0.3, landscapeTiltX: 0 }));
    decorativeCreatures.push(createPhotoStandee(tableGroup, [toWX(421), 0.925, toWZ(860) + 0.3], "bull_elk", 5.1, 6.0, { bankSide: "right", flip: true, tiltX: -0.3, landscapeTiltX: 0 }));
  } else if (activeThemeId === "fishing") {
    decorativeCreatures.push(createPhotoStandee(tableGroup, [toWX(78.5), 0.925, toWZ(860) + 0.3], "rainbow_trout", 3.2, 6.0, { bankSide: "left", fish: true, flip: true, tiltX: -0.3, landscapeTiltX: 0 }));
    decorativeCreatures.push(createPhotoStandee(tableGroup, [toWX(421), 0.925, toWZ(860) + 0.3], "largemouth_bass", 2.65, 6.0, { bankSide: "right", fish: true, flip: true, tiltX: -0.3, landscapeTiltX: 0 }));
  }

  // 11. 3D Standup Targets and themed top-lane rollover inserts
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
  for (const [index, r] of rollovers.entries()) {
    const color = activeTheme.palette[index % activeTheme.palette.length];
    const unlitMap = makeRolloverTexture(index, false);
    const litMap = makeRolloverTexture(index, true);
    const mat = new THREE.MeshStandardMaterial({
      map: unlitMap,
      color: 0xffffff,
      emissive: color,
      emissiveIntensity: 0.12,
      roughness: 0.28,
    });
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r.r * SCALE, r.r * SCALE, 0.08, 20), mat);
    m.position.set(toWX(r.x), 0.04, toWZ(r.y));
    tableGroup.add(m);
    const glow = makeGlowSprite(color, 0.72, 0.04);
    glow.sprite.position.set(toWX(r.x), 0.18, toWZ(r.y));
    tableGroup.add(glow.sprite);
    rolloverMeshes.push({ r, mat, glow, unlitMap, litMap, lastLit: r.lit });
  }

  // 12. Theme-specific center target on the shared fishingSpot sensor
  const centerRoot = new THREE.Group();
  centerRoot.position.set(toWX(fishingSpot.x), 0, toWZ(fishingSpot.y));
  const centerRingColor = activeThemeId === "hunting" ? 0x6ce8ff : centerAccent;
  const waterRingMat = new THREE.MeshBasicMaterial({
    color: centerRingColor,
    transparent: true,
    opacity: activeThemeId === "hunting" ? 0.45 : 0.42,
    side: THREE.DoubleSide,
  });
  const waterRing = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.88, 28), waterRingMat);
  waterRing.rotation.x = -Math.PI / 2;
  waterRing.position.y = 0.05;
  centerRoot.add(waterRing);

  let bobberGroup = null;
  let bobTop = null;
  let bobBot = null;
  let troutGroup = null;
  let troutTailPivot = null;
  let troutHeadGroup = null;
  let squirrelGroup = null;
  let squirrelTailGroup = null;
  let squirrelHeadGroup = null;
  let squirrelPawsGroup = null;
  let huntingAcornGroup = null;
  let huntingAcornMat = null;
  let huntingAcornCapMat = null;
  let centerModel = null;
  let beaconCrystal = null;
  let beaconOrbitRing = null;
  let potionLiquidMat = null;
  const wizardPotionBubbles = [];
  const centerHintMaterials = [];
  const addCenterHintMaterial = (material, baseIntensity, hintBoost = 2.4) => {
    centerHintMaterials.push({ material, baseIntensity, hintBoost });
  };

  if (activeThemeId === "fishing") {
    // Trophy Waters keeps its bobber and realistic trout centerpiece.
    bobberGroup = new THREE.Group();
    bobTop = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb83024, roughness: 0.35 }));
    bobBot = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd9c69e, roughness: 0.6 }));
    bobberGroup.add(bobTop, bobBot);
    bobberGroup.position.set(-0.48, 0.22, 0);
    centerRoot.add(bobberGroup);

    troutGroup = new THREE.Group();
      const troutCanvas = document.createElement("canvas");
      troutCanvas.width = 512;
      troutCanvas.height = 256;
      const troutContext = troutCanvas.getContext("2d");
      const skinGradient = troutContext.createLinearGradient(0, 0, 512, 0);
      [
        [0, "#cbd4cf"],
        [0.09, "#9eafa3"],
        [0.18, "#64794f"],
        [0.25, "#a9595e"],
        [0.33, "#657a4f"],
        [0.5, "#273a25"],
        [0.67, "#657a4f"],
        [0.75, "#a9595e"],
        [0.82, "#64794f"],
        [0.91, "#9eafa3"],
        [1, "#cbd4cf"],
      ].forEach(([stop, color]) => skinGradient.addColorStop(stop, color));
      troutContext.fillStyle = skinGradient;
      troutContext.fillRect(0, 0, 512, 256);

      for (const centerX of [128, 384]) {
        const bandGradient = troutContext.createLinearGradient(centerX - 48, 0, centerX + 48, 0);
        bandGradient.addColorStop(0, "rgba(188, 64, 77, 0)");
        bandGradient.addColorStop(0.48, "rgba(219, 92, 104, 0.68)");
        bandGradient.addColorStop(0.52, "rgba(219, 92, 104, 0.68)");
        bandGradient.addColorStop(1, "rgba(188, 64, 77, 0)");
        troutContext.fillStyle = bandGradient;
        troutContext.fillRect(centerX - 48, 34, 96, 188);
      }

      for (let row = 0; row < 27; row++) {
        const y = 5 + row * 9;
        for (let column = 0; column < 44; column++) {
          const x = column * 12 + (row % 2) * 6;
          troutContext.beginPath();
          troutContext.ellipse(x, y, 3.2, 1.25, -0.18, 0, Math.PI * 2);
          troutContext.strokeStyle = row % 2 ? "rgba(237, 236, 218, 0.16)" : "rgba(24, 35, 26, 0.12)";
          troutContext.lineWidth = 1;
          troutContext.stroke();
        }
      }

      let troutSpotSeed = 1471;
      const nextTroutSpot = () => {
        troutSpotSeed = (troutSpotSeed * 16807) % 2147483647;
        return (troutSpotSeed - 1) / 2147483646;
      };
      for (let i = 0; i < 150; i++) {
        const x = 92 + nextTroutSpot() * 328;
        const y = 18 + nextTroutSpot() * 220;
        const radiusX = 1 + nextTroutSpot() * 2.6;
        const radiusY = 0.8 + nextTroutSpot() * 1.8;
        troutContext.save();
        troutContext.translate(x, y);
        troutContext.rotate((nextTroutSpot() - 0.5) * 0.8);
        troutContext.beginPath();
        troutContext.ellipse(0, 0, radiusX, radiusY, 0, 0, Math.PI * 2);
        troutContext.fillStyle = `rgba(18, 22, 16, ${0.56 + nextTroutSpot() * 0.34})`;
        troutContext.fill();
        troutContext.restore();
      }

      const troutTexture = new THREE.CanvasTexture(troutCanvas);
      troutTexture.colorSpace = THREE.SRGBColorSpace;
      troutTexture.needsUpdate = true;
      const troutSkinMat = new THREE.MeshPhysicalMaterial({
        map: troutTexture,
        color: 0xd8d9ca,
        metalness: 0.15,
        roughness: 0.35,
        clearcoat: 0.6,
        clearcoatRoughness: 0.22,
      });
      const finMat = new THREE.MeshPhysicalMaterial({
        map: troutTexture,
        color: 0x727e54,
        metalness: 0.04,
        roughness: 0.46,
        clearcoat: 0.18,
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const finSpotMat = new THREE.MeshBasicMaterial({
        color: 0x25291e,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const addFin = (parent, vertices, z = 0) => {
        const shape = new THREE.Shape();
        shape.moveTo(vertices[0][0], vertices[0][1]);
        vertices.slice(1).forEach(([x, y]) => shape.lineTo(x, y));
        shape.closePath();
        const fin = new THREE.Mesh(new THREE.ShapeGeometry(shape), finMat);
        fin.position.z = z;
        parent.add(fin);
        return fin;
      };
      const addFinSpot = (parent, x, y, z = 0.008, radius = 0.014) => {
        const spot = new THREE.Mesh(new THREE.CircleGeometry(radius, 7), finSpotMat);
        spot.position.set(x, y, z);
        parent.add(spot);
      };

      const profile = [
        new THREE.Vector2(0, -0.61),
        new THREE.Vector2(0.035, -0.59),
        new THREE.Vector2(0.062, -0.53),
        new THREE.Vector2(0.1, -0.43),
        new THREE.Vector2(0.16, -0.28),
        new THREE.Vector2(0.21, -0.1),
        new THREE.Vector2(0.235, 0.08),
        new THREE.Vector2(0.24, 0.18),
        new THREE.Vector2(0.215, 0.3),
        new THREE.Vector2(0.17, 0.42),
        new THREE.Vector2(0.12, 0.51),
        new THREE.Vector2(0.075, 0.57),
        new THREE.Vector2(0.035, 0.6),
        new THREE.Vector2(0, 0.61),
      ];
      const troutBodyGeometry = new THREE.LatheGeometry(new THREE.SplineCurve(profile).getPoints(30), 32);
      troutBodyGeometry.rotateZ(-Math.PI / 2);
      const troutBody = new THREE.Mesh(troutBodyGeometry, troutSkinMat);
      troutBody.scale.z = 0.55;
      troutGroup.add(troutBody);

      addFin(troutGroup, [
        [-0.36, 0.14], [-0.27, 0.36], [-0.17, 0.275], [-0.055, 0.42],
        [0.075, 0.285], [0.19, 0.36], [0.31, 0.16], [0.06, 0.19],
      ], 0.004);
      [[-0.28, 0.285], [-0.2, 0.25], [-0.1, 0.32], [0.01, 0.255], [0.12, 0.31]].forEach(([x, y], index) => {
        addFinSpot(troutGroup, x, y, 0.012, index % 2 ? 0.016 : 0.02);
      });
      addFin(troutGroup, [
        [-0.34, -0.145], [-0.24, -0.31], [-0.13, -0.235], [-0.07, -0.27], [-0.01, -0.15],
      ], 0.004);
      addFinSpot(troutGroup, -0.2, -0.24, 0.012, 0.017);
      addFin(troutGroup, [
        [-0.43, 0.15], [-0.34, 0.205], [-0.27, 0.17], [-0.34, 0.14],
      ], 0.003);

      troutTailPivot = new THREE.Group();
      troutTailPivot.position.x = -0.51;
      troutGroup.add(troutTailPivot);
      addFin(troutTailPivot, [
        [0, 0], [-0.14, 0.13], [-0.32, 0.21], [-0.245, 0.018],
        [-0.32, -0.21], [-0.14, -0.13],
      ], 0);
      [[-0.15, 0.1], [-0.22, 0.065], [-0.15, -0.1], [-0.22, -0.065]].forEach(([x, y], index) => {
        addFinSpot(troutTailPivot, x, y, 0.012, index % 2 ? 0.015 : 0.019);
      });

      for (const side of [-1, 1]) {
        const pectoralFin = new THREE.Group();
        pectoralFin.position.set(0.22, -0.015, side * 0.14);
        pectoralFin.rotation.x = side * 0.44;
        troutGroup.add(pectoralFin);
        addFin(pectoralFin, [[0, 0.015], [-0.26, -0.14], [-0.18, -0.035], [-0.12, 0.075]], side * 0.01);
        addFinSpot(pectoralFin, -0.13, -0.035, side * 0.021, 0.014);

        const pelvicFin = new THREE.Group();
        pelvicFin.position.set(-0.18, -0.155, side * 0.074);
        pelvicFin.rotation.x = side * 0.28;
        troutGroup.add(pelvicFin);
        addFin(pelvicFin, [[0, 0.015], [-0.14, -0.09], [-0.09, -0.025], [-0.04, 0.04]], side * 0.004);
      }

      troutHeadGroup = new THREE.Group();
      troutHeadGroup.position.set(0.455, 0.015, 0);
      troutGroup.add(troutHeadGroup);
      const troutIrisMat = new THREE.MeshPhysicalMaterial({ color: 0xc99c45, metalness: 0.22, roughness: 0.23, clearcoat: 0.8 });
      const troutPupilMat = new THREE.MeshPhysicalMaterial({ color: 0x0c100e, roughness: 0.12, clearcoat: 1 });
      const troutEyeShineMat = new THREE.MeshBasicMaterial({ color: 0xf5f3df });
      const gillMat = new THREE.MeshStandardMaterial({ color: 0x9b625c, roughness: 0.48, metalness: 0.05 });
      for (const side of [-1, 1]) {
        const iris = new THREE.Mesh(new THREE.SphereGeometry(0.041, 12, 8), troutIrisMat);
        iris.position.set(0.035, 0.065, side * 0.098);
        troutHeadGroup.add(iris);
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), troutPupilMat);
        pupil.position.set(0.047, 0.069, side * 0.122);
        troutHeadGroup.add(pupil);
        const eyeShine = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), troutEyeShineMat);
        eyeShine.position.set(0.054, 0.08, side * 0.142);
        troutHeadGroup.add(eyeShine);

        const gillArc = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.008, 5, 20, Math.PI * 1.12), gillMat);
        gillArc.position.set(-0.105, -0.012, side * 0.105);
        gillArc.rotation.z = 0.35;
        troutHeadGroup.add(gillArc);
      }
      const mouthCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.14, -0.035, -0.052),
        new THREE.Vector3(0.19, -0.052, 0),
        new THREE.Vector3(0.14, -0.035, 0.052),
      ]);
      const troutMouth = new THREE.Mesh(
        new THREE.TubeGeometry(mouthCurve, 8, 0.005, 5, false),
        new THREE.MeshStandardMaterial({ color: 0x39372b, roughness: 0.56 })
      );
      troutHeadGroup.add(troutMouth);
    troutGroup.position.set(0.38, 0.24, 0);
    centerRoot.add(troutGroup);
  } else if (activeThemeId === "hunting") {
    squirrelGroup = new THREE.Group();
    squirrelGroup.position.set(0.38, 0.22, 0);
    centerRoot.add(squirrelGroup);

    const furCanvas = document.createElement("canvas");
    furCanvas.width = 256;
    furCanvas.height = 256;
    const furContext = furCanvas.getContext("2d");
    const furGradient = furContext.createLinearGradient(0, 0, 256, 0);
    furGradient.addColorStop(0, "#82604d");
    furGradient.addColorStop(0.12, "#a56a43");
    furGradient.addColorStop(0.2, "#b9794c");
    furGradient.addColorStop(0.25, "#e0d3b8");
    furGradient.addColorStop(0.31, "#a96543");
    furGradient.addColorStop(0.5, "#635d56");
    furGradient.addColorStop(0.69, "#a96543");
    furGradient.addColorStop(0.75, "#e0d3b8");
    furGradient.addColorStop(0.8, "#b9794c");
    furGradient.addColorStop(0.9, "#a56a43");
    furGradient.addColorStop(1, "#82604d");
    furContext.fillStyle = furGradient;
    furContext.fillRect(0, 0, 256, 256);
    for (const centerX of [64, 192]) {
      const bellyGradient = furContext.createLinearGradient(centerX - 24, 0, centerX + 24, 0);
      bellyGradient.addColorStop(0, "rgba(229, 216, 188, 0)");
      bellyGradient.addColorStop(0.5, "rgba(232, 220, 194, 0.86)");
      bellyGradient.addColorStop(1, "rgba(229, 216, 188, 0)");
      furContext.fillStyle = bellyGradient;
      furContext.fillRect(centerX - 24, 52, 48, 180);
    }
    let furSeed = 4831;
    for (let i = 0; i < 190; i++) {
      furSeed = (furSeed * 16807) % 2147483647;
      const x = (furSeed % 256);
      furSeed = (furSeed * 16807) % 2147483647;
      const y = (furSeed % 256);
      furContext.strokeStyle = i % 3 ? "rgba(245, 218, 181, 0.16)" : "rgba(43, 29, 25, 0.22)";
      furContext.lineWidth = 0.7 + (i % 3) * 0.35;
      furContext.beginPath();
      furContext.moveTo(x, y);
      furContext.lineTo(x + ((i % 2) ? 3 : -3), y - 5);
      furContext.stroke();
    }
    const furTexture = new THREE.CanvasTexture(furCanvas);
    furTexture.colorSpace = THREE.SRGBColorSpace;
    const squirrelFurMat = new THREE.MeshStandardMaterial({
      map: furTexture,
      color: 0xffffff,
      roughness: 0.82,
      emissive: 0x17100a,
      emissiveIntensity: 0.04,
    });
    const squirrelTailMat = new THREE.MeshStandardMaterial({
      map: furTexture,
      color: 0xffffff,
      roughness: 0.9,
      emissive: 0x17100a,
      emissiveIntensity: 0.03,
    });
    addCenterHintMaterial(squirrelFurMat, 0.04, 1.9);
    addCenterHintMaterial(squirrelTailMat, 0.03, 1.7);

    const squirrelBodyProfile = [
      new THREE.Vector2(0, -0.26),
      new THREE.Vector2(0.1, -0.25),
      new THREE.Vector2(0.17, -0.18),
      new THREE.Vector2(0.205, -0.05),
      new THREE.Vector2(0.2, 0.11),
      new THREE.Vector2(0.16, 0.25),
      new THREE.Vector2(0.11, 0.36),
      new THREE.Vector2(0.07, 0.41),
      new THREE.Vector2(0, 0.43),
    ];
    const squirrelBody = new THREE.Mesh(
      new THREE.LatheGeometry(new THREE.SplineCurve(squirrelBodyProfile).getPoints(24), 24),
      squirrelFurMat
    );
    squirrelBody.scale.z = 0.82;
    squirrelBody.position.y = 0.35;
    squirrelGroup.add(squirrelBody);

    squirrelTailGroup = new THREE.Group();
    squirrelTailGroup.position.set(-0.13, 0.06, -0.08);
    squirrelGroup.add(squirrelTailGroup);
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.25, 0.12, -0.02),
      new THREE.Vector3(-0.4, 0.34, -0.01),
      new THREE.Vector3(-0.34, 0.58, 0.01),
      new THREE.Vector3(-0.16, 0.72, 0.025),
      new THREE.Vector3(0.02, 0.62, 0.035),
    ]);
    const tailTubeSegments = 28;
    const tailRadialSegments = 10;
    const tailFrames = tailCurve.computeFrenetFrames(tailTubeSegments, false);
    const tailPositions = [];
    const tailUvs = [];
    const tailIndices = [];
    for (let i = 0; i <= tailTubeSegments; i++) {
      const t = i / tailTubeSegments;
      const point = tailCurve.getPointAt(t);
      const radius = 0.025 + Math.pow(Math.sin(t * Math.PI), 0.8) * 0.13;
      for (let j = 0; j <= tailRadialSegments; j++) {
        const angle = (j / tailRadialSegments) * Math.PI * 2;
        const normal = tailFrames.normals[i].clone().multiplyScalar(Math.cos(angle));
        const binormal = tailFrames.binormals[i].clone().multiplyScalar(Math.sin(angle));
        const vertex = point.clone().add(normal.add(binormal).multiplyScalar(radius));
        tailPositions.push(vertex.x, vertex.y, vertex.z);
        tailUvs.push(j / tailRadialSegments, t);
        if (i < tailTubeSegments && j < tailRadialSegments) {
          const a = i * (tailRadialSegments + 1) + j;
          const b = a + tailRadialSegments + 1;
          tailIndices.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
    }
    const squirrelTailGeometry = new THREE.BufferGeometry();
    squirrelTailGeometry.setAttribute("position", new THREE.Float32BufferAttribute(tailPositions, 3));
    squirrelTailGeometry.setAttribute("uv", new THREE.Float32BufferAttribute(tailUvs, 2));
    squirrelTailGeometry.setIndex(tailIndices);
    squirrelTailGeometry.computeVertexNormals();
    squirrelTailGroup.add(new THREE.Mesh(squirrelTailGeometry, squirrelTailMat));

    squirrelHeadGroup = new THREE.Group();
    squirrelHeadGroup.position.set(0.01, 0.68, 0.04);
    squirrelGroup.add(squirrelHeadGroup);
    const squirrelHead = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), squirrelFurMat);
    squirrelHead.scale.set(1.02, 0.94, 0.88);
    squirrelHeadGroup.add(squirrelHead);
    const earInnerMat = new THREE.MeshStandardMaterial({ color: 0xc8876b, roughness: 0.86 });
    const eyeMat = new THREE.MeshPhysicalMaterial({ color: 0x17110e, roughness: 0.14, clearcoat: 0.9 });
    const eyeShineMat = new THREE.MeshBasicMaterial({ color: 0xf5e8d1 });
    const muzzleMat = new THREE.MeshStandardMaterial({ color: 0xe0c7a3, roughness: 0.88 });
    const noseMat = new THREE.MeshPhysicalMaterial({ color: 0x3b2c25, roughness: 0.3, clearcoat: 0.5 });
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), squirrelFurMat);
      ear.position.set(side * 0.12, 0.145, -0.005);
      ear.scale.set(0.78, 1.05, 0.55);
      squirrelHeadGroup.add(ear);
      const innerEar = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), earInnerMat);
      innerEar.position.set(side * 0.12, 0.15, 0.035);
      innerEar.scale.set(0.72, 1.05, 0.45);
      squirrelHeadGroup.add(innerEar);
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.095, 5), squirrelFurMat);
      tuft.position.set(side * 0.135, 0.205, -0.005);
      tuft.rotation.z = -side * 0.22;
      squirrelHeadGroup.add(tuft);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), eyeMat);
      eye.position.set(side * 0.105, 0.01, 0.14);
      squirrelHeadGroup.add(eye);
      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), eyeShineMat);
      shine.position.set(side * 0.1, 0.018, 0.163);
      squirrelHeadGroup.add(shine);
    }
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), muzzleMat);
    muzzle.position.set(0, -0.07, 0.14);
    muzzle.scale.set(1.2, 0.7, 0.7);
    squirrelHeadGroup.add(muzzle);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), noseMat);
    nose.position.set(0, -0.055, 0.195);
    squirrelHeadGroup.add(nose);

    squirrelPawsGroup = new THREE.Group();
    squirrelPawsGroup.position.set(0, 0.34, 0.15);
    squirrelGroup.add(squirrelPawsGroup);
    for (const side of [-1, 1]) {
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 8), squirrelFurMat);
      paw.position.set(side * 0.075, 0.01, 0.015);
      paw.scale.set(0.72, 1.1, 0.78);
      squirrelPawsGroup.add(paw);
    }
    const acornMat = new THREE.MeshStandardMaterial({ color: 0x895331, roughness: 0.8 });
    const acorn = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), acornMat);
    acorn.position.set(0, -0.015, 0.03);
    acorn.scale.set(0.75, 1.15, 0.7);
    squirrelPawsGroup.add(acorn);
    const acornCap = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.045, 8), new THREE.MeshStandardMaterial({ color: 0x4f4936, roughness: 0.9 }));
    acornCap.position.set(0, 0.045, 0.03);
    acornCap.rotation.z = Math.PI;
    squirrelPawsGroup.add(acornCap);

    huntingAcornGroup = new THREE.Group();
    huntingAcornGroup.position.set(-0.48, 0.22, 0);
    centerRoot.add(huntingAcornGroup);

    const acornCanvas = document.createElement("canvas");
    acornCanvas.width = 128;
    acornCanvas.height = 256;
    const acornContext = acornCanvas.getContext("2d");
    const acornGradient = acornContext.createLinearGradient(0, 0, 0, 256);
    acornGradient.addColorStop(0, "#5a3023");
    acornGradient.addColorStop(0.16, "#8a4b2a");
    acornGradient.addColorStop(0.5, "#6d3a25");
    acornGradient.addColorStop(0.82, "#9d6034");
    acornGradient.addColorStop(1, "#d4b67f");
    acornContext.fillStyle = acornGradient;
    acornContext.fillRect(0, 0, 128, 256);
    let acornSeed = 3167;
    for (let i = 0; i < 38; i++) {
      acornSeed = (acornSeed * 16807) % 2147483647;
      const x = acornSeed % 128;
      acornSeed = (acornSeed * 16807) % 2147483647;
      const offset = (acornSeed % 13) - 6;
      acornContext.strokeStyle = i % 3 ? "rgba(48, 22, 16, 0.25)" : "rgba(220, 166, 104, 0.16)";
      acornContext.lineWidth = 1 + (i % 3) * 0.4;
      acornContext.beginPath();
      acornContext.moveTo(x, 14);
      acornContext.quadraticCurveTo(x + offset, 128, x - offset * 0.4, 240);
      acornContext.stroke();
    }
    const acornTexture = new THREE.CanvasTexture(acornCanvas);
    acornTexture.colorSpace = THREE.SRGBColorSpace;
    huntingAcornMat = new THREE.MeshPhysicalMaterial({
      map: acornTexture,
      color: 0xffffff,
      metalness: 0.04,
      roughness: 0.35,
      clearcoat: 0.5,
      clearcoatRoughness: 0.22,
      emissive: 0x211009,
      emissiveIntensity: 0.04,
    });
    addCenterHintMaterial(huntingAcornMat, 0.04, 2.1);
    const acornBody = new THREE.Mesh(new THREE.LatheGeometry([
      new THREE.Vector2(0, -0.2),
      new THREE.Vector2(0.045, -0.17),
      new THREE.Vector2(0.085, -0.12),
      new THREE.Vector2(0.12, -0.045),
      new THREE.Vector2(0.14, 0.035),
      new THREE.Vector2(0.135, 0.095),
      new THREE.Vector2(0.105, 0.145),
      new THREE.Vector2(0.065, 0.16),
      new THREE.Vector2(0, 0.16),
    ], 32), huntingAcornMat);
    huntingAcornGroup.add(acornBody);

    const capCanvas = document.createElement("canvas");
    capCanvas.width = 128;
    capCanvas.height = 128;
    const capContext = capCanvas.getContext("2d");
    capContext.fillStyle = "#777061";
    capContext.fillRect(0, 0, 128, 128);
    capContext.strokeStyle = "rgba(46, 42, 34, 0.62)";
    capContext.lineWidth = 1.4;
    for (let offset = -128; offset < 256; offset += 12) {
      capContext.beginPath();
      capContext.moveTo(offset, 0);
      capContext.lineTo(offset + 128, 128);
      capContext.moveTo(offset, 128);
      capContext.lineTo(offset + 128, 0);
      capContext.stroke();
    }
    const capTexture = new THREE.CanvasTexture(capCanvas);
    capTexture.colorSpace = THREE.SRGBColorSpace;
    huntingAcornCapMat = new THREE.MeshStandardMaterial({
      map: capTexture,
      color: 0x8b806b,
      roughness: 0.9,
      emissive: 0x120e08,
      emissiveIntensity: 0.03,
    });
    addCenterHintMaterial(huntingAcornCapMat, 0.03, 1.6);
    const acornCapProfile = [
      new THREE.Vector2(0, 0.105),
      new THREE.Vector2(0.14, 0.105),
      new THREE.Vector2(0.18, 0.125),
      new THREE.Vector2(0.175, 0.16),
      new THREE.Vector2(0.145, 0.195),
      new THREE.Vector2(0.095, 0.215),
      new THREE.Vector2(0, 0.22),
    ];
    const standaloneAcornCap = new THREE.Mesh(new THREE.LatheGeometry(acornCapProfile, 32), huntingAcornCapMat);
    huntingAcornGroup.add(standaloneAcornCap);
    const acornStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.028, 0.065, 8),
      new THREE.MeshStandardMaterial({ color: 0x705039, roughness: 0.8 })
    );
    acornStem.position.set(0, 0.25, 0);
    acornStem.rotation.z = -0.18;
    huntingAcornGroup.add(acornStem);
  } else if (activeThemeId === "space") {
    centerModel = new THREE.Group();
    centerRoot.add(centerModel);

    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: 0xef8d22,
      metalness: 0.28,
      roughness: 0.2,
      clearcoat: 0.95,
      emissive: 0x7d3509,
      emissiveIntensity: 0.4,
    });
    beaconCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), crystalMat);
    beaconCrystal.position.y = 0.82;
    beaconCrystal.rotation.z = 0.18;
    centerModel.add(beaconCrystal);
    addCenterHintMaterial(crystalMat, 0.4, 2.5);

    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xffca58,
      emissive: 0xff741a,
      emissiveIntensity: 1.15,
      roughness: 0.18,
    });
    const beaconCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.25, 0), coreMat);
    beaconCore.position.y = 0.82;
    beaconCore.rotation.set(0.32, 0.2, 0.5);
    centerModel.add(beaconCore);
    addCenterHintMaterial(coreMat, 1.15, 2.8);

    const orbitMat = new THREE.MeshStandardMaterial({
      color: 0x57b9ff,
      emissive: 0x258aff,
      emissiveIntensity: 0.85,
      metalness: 0.48,
      roughness: 0.2,
    });
    beaconOrbitRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.035, 8, 48), orbitMat);
    beaconOrbitRing.position.y = 0.82;
    beaconOrbitRing.rotation.set(0.72, 0.18, 0.46);
    centerModel.add(beaconOrbitRing);
    addCenterHintMaterial(orbitMat, 0.85, 2.3);
  } else {
    centerModel = new THREE.Group();
    centerRoot.add(centerModel);

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe4ede7,
      transparent: true,
      opacity: 0.38,
      roughness: 0.12,
      metalness: 0,
      clearcoat: 1,
      emissive: 0x1c3a25,
      emissiveIntensity: 0.08,
    });
    const flaskBody = new THREE.Mesh(new THREE.SphereGeometry(0.43, 24, 18), glassMat);
    flaskBody.scale.set(0.94, 1.06, 0.8);
    flaskBody.position.y = 0.52;
    centerModel.add(flaskBody);
    addCenterHintMaterial(glassMat, 0.08, 1.5);

    potionLiquidMat = new THREE.MeshPhysicalMaterial({
      color: 0x4de0c7,
      emissive: 0x168b8b,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.05,
    });
    const potionLiquid = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), potionLiquidMat);
    potionLiquid.scale.set(1, 0.68, 0.82);
    potionLiquid.position.y = 0.38;
    centerModel.add(potionLiquid);
    addCenterHintMaterial(potionLiquidMat, 0.85, 2.6);
    if (activeThemeId === "wizard") {
      for (let i = 0; i < 6; i++) {
        const bubbleMaterial = new THREE.MeshBasicMaterial({
          color: i % 3 === 0 ? 0xf2c55a : i % 2 ? 0xb987ff : 0x72f1da,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
        });
        const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.055 + (i % 2) * 0.018, 8, 6), bubbleMaterial);
        centerModel.add(bubble);
        wizardPotionBubbles.push({ mesh: bubble, phase: i / 6, radius: 0.2 + (i % 3) * 0.06 });
      }
    }

    const flaskNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, 0.32, 14), glassMat);
    flaskNeck.position.y = 1.1;
    centerModel.add(flaskNeck);
    const flaskLip = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.035, 8, 20),
      new THREE.MeshPhysicalMaterial({ color: 0xdce8e1, transparent: true, opacity: 0.55, roughness: 0.16, clearcoat: 1 })
    );
    flaskLip.rotation.x = Math.PI / 2;
    flaskLip.position.y = 1.26;
    centerModel.add(flaskLip);
    const cork = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.15, 0.2, 10),
      new THREE.MeshStandardMaterial({ color: 0x8b603b, roughness: 0.88 })
    );
    cork.position.y = 1.4;
    centerModel.add(cork);
  }
  tableGroup.add(centerRoot);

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
      id: ++ballSerial,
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
    if (b) {
      centerHitCounts.delete(b.id);
      frenzyTriggeredBallIds.delete(b.id);
    }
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

  function pumpAwardQueue() {
    if (!awardStackEl) return;
    if (activeAwardRecord || !awardQueue.length) {
      if (activeAwardRecord) {
        const badge = activeAwardRecord.toast.querySelector(".award-queue-count");
        if (awardQueue.length) {
          const queueBadge = badge || document.createElement("span");
          queueBadge.className = "award-queue-count";
          queueBadge.textContent = `+${awardQueue.length}`;
          if (!badge) activeAwardRecord.toast.appendChild(queueBadge);
        } else if (badge) {
          badge.remove();
        }
      }
      return;
    }

    const award = awardQueue.shift();
    const toast = document.createElement("div");
    toast.className = "award-toast visible";
    toast.setAttribute("role", "status");
    if (award.imageSrc) {
      const image = document.createElement("img");
      image.className = "award-image";
      image.src = award.imageSrc;
      image.alt = "";
      toast.appendChild(image);
    }
    const content = document.createElement("div");
    content.className = "award-content";
    const title = document.createElement("strong");
    title.className = "award-title";
    title.textContent = award.title;
    content.appendChild(title);
    let points = null;
    if (award.points !== null) {
      points = document.createElement("span");
      points.className = "award-points";
      points.textContent = `+${award.points.toLocaleString()}`;
      content.appendChild(points);
    }
    toast.appendChild(content);
    awardStackEl.appendChild(toast);
    const record = { award, toast, points };
    activeAwardRecord = record;
    activeAwardToasts.add(toast);
    pumpAwardQueue();

    const displayMs = awardQueue.length >= 2 ? 1100 : 2600;
    const hideTimer = window.setTimeout(() => {
      awardToastTimers.delete(hideTimer);
      if (activeAwardRecord !== record) return;
      toast.classList.remove("visible");
      toast.classList.add("leaving");
      const removeTimer = window.setTimeout(() => {
        awardToastTimers.delete(removeTimer);
        toast.remove();
        activeAwardToasts.delete(toast);
        if (activeAwardRecord === record) activeAwardRecord = null;
        pumpAwardQueue();
      }, 180);
      awardToastTimers.add(removeTimer);
    }, displayMs);
    awardToastTimers.add(hideTimer);
  }

  function showAward(title, points = null, imageSrc = null, mission = false) {
    if (!awardStackEl) return;
    const award = {
      title: String(title),
      points: Number.isFinite(points) ? Math.round(points) : null,
      imageSrc,
      mission,
    };
    const mergeInto = activeAwardRecord && !awardQueue.length && activeAwardRecord.award.title === award.title
      ? activeAwardRecord.award
      : awardQueue[awardQueue.length - 1]?.title === award.title
        ? awardQueue[awardQueue.length - 1]
        : null;
    if (mergeInto) {
      if (mergeInto.points !== null || award.points !== null) {
        mergeInto.points = (mergeInto.points || 0) + (award.points || 0);
      }
      if (award.imageSrc) mergeInto.imageSrc = award.imageSrc;
      if (activeAwardRecord && mergeInto === activeAwardRecord.award) {
        if (!activeAwardRecord.points && mergeInto.points !== null) {
          activeAwardRecord.points = document.createElement("span");
          activeAwardRecord.points.className = "award-points";
          activeAwardRecord.toast.querySelector(".award-content").appendChild(activeAwardRecord.points);
        }
        if (activeAwardRecord.points) {
          activeAwardRecord.points.textContent = `+${mergeInto.points.toLocaleString()}`;
        }
      }
    } else {
      awardQueue.push(award);
      while (awardQueue.length > 6) {
        const oldestNonMission = awardQueue.findIndex((queuedAward) => !queuedAward.mission);
        awardQueue.splice(oldestNonMission >= 0 ? oldestNonMission : 0, 1);
      }
    }
    pumpAwardQueue();
  }

  function clearAwardQueue() {
    awardQueue.length = 0;
    awardToastTimers.forEach((timer) => window.clearTimeout(timer));
    awardToastTimers.clear();
    activeAwardToasts.forEach((toast) => toast.remove());
    activeAwardToasts.clear();
    activeAwardRecord = null;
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

  function matchOpponent(state, index = window.BigSkyMatch.playerIndex(state)) {
    if (index < 0) return null;
    return state.p[1 - index] || null;
  }

  function getMatchSummary(state, index, currentScore = null) {
    if (index < 0) return "This is a read-only match scoreboard.";
    const player = state.p[index];
    const opponent = matchOpponent(state, index);
    const tally = window.BigSkyMatch.series(state, index);
    const latestOpponentGame = [...state.games].reverse().find((game) => game.by !== index);
    const lines = [];
    if (currentScore !== null) lines.push(`YOU ${currentScore.toLocaleString()}`);
    if (latestOpponentGame) {
      lines.push(`${opponent?.n || "OPPONENT"} ${latestOpponentGame.s.toLocaleString()}`);
    } else if (!opponent) {
      lines.push("WAITING FOR A FRIEND");
    }
    const round = window.BigSkyMatch.latestRound(state, index);
    if (round) lines.push(round.result);
    lines.push(`${player.n} ${tally.wins} – ${tally.losses} ${opponent?.n || "FRIEND"} · ${tally.ties} TIE${tally.ties === 1 ? "" : "S"}`);
    return lines.join("\n");
  }

  function renderMatchRounds(state) {
    if (!matchLobbyRoundsEl) return;
    matchLobbyRoundsEl.replaceChildren();
    for (let index = 0; index < state.games.length; index += 2) {
      const row = document.createElement("div");
      const first = state.games[index];
      const second = state.games[index + 1];
      const firstName = state.p[first.by]?.n || "PLAYER";
      const secondName = second ? state.p[second.by]?.n || "PLAYER" : "WAITING";
      row.textContent = `ROUND ${Math.floor(index / 2) + 1} · ${firstName} ${first.s.toLocaleString()}${second ? ` — ${secondName} ${second.s.toLocaleString()}` : ` — ${secondName}`}`;
      matchLobbyRoundsEl.appendChild(row);
    }
    if (state.games.length === 0) {
      const empty = document.createElement("div");
      empty.textContent = "No turns played yet.";
      matchLobbyRoundsEl.appendChild(empty);
    }
  }

  function renderMatchSeatClaims(state, index) {
    if (!matchLobbySeatClaimEl || !matchLobbySeatButtonsEl) return;
    matchLobbySeatButtonsEl.replaceChildren();
    const canClaimSeat = index < 0 && state.p.length === 2;
    matchLobbySeatClaimEl.classList.toggle("hidden", !canClaimSeat);
    if (!canClaimSeat) return;
    state.p.forEach((player, playerIndex) => {
      const button = document.createElement("button");
      button.className = "match-seat-choice";
      button.type = "button";
      button.textContent = player.n;
      button.setAttribute("aria-label", `Play as ${player.n}`);
      button.addEventListener("click", () => {
        if (window.BigSkyMatch.claimSeat(state, playerIndex)) handleIncomingMatch();
      });
      matchLobbySeatButtonsEl.appendChild(button);
    });
  }

  function showMatchLobby(state, mode) {
    if (!matchLobbyEl) return;
    const index = window.BigSkyMatch.playerIndex(state);
    const nextName = state.p[window.BigSkyMatch.nextPlayer(state)]?.n;
    if (matchLobbyTitleEl) {
      matchLobbyTitleEl.textContent = mode === "readonly"
        ? "MATCH SCOREBOARD"
        : state.p.length < 2 && state.games.length > 0
          ? "WAITING FOR A FRIEND"
          : `WAITING ON ${nextName || "YOUR FRIEND"}`;
    }
    if (matchLobbySummaryEl) matchLobbySummaryEl.textContent = getMatchSummary(state, index);
    renderMatchSeatClaims(state, index);
    renderMatchRounds(state);
    matchResendButtonEl?.classList.toggle("hidden", index < 0);
    matchLobbySmsButtonEl?.classList.toggle("hidden", index < 0);
    matchLobbyOwnGameEl?.classList.toggle("hidden", mode !== "readonly");
    matchLobbyLinkBoxEl?.classList.add("hidden");
    matchLobbyEl.classList.remove("hidden");
  }

  function renderMatchInbox() {
    if (!myGamesListEl) return;
    myGamesListEl.replaceChildren();
    const entries = Object.values(window.BigSkyMatch.readInbox()).filter(entry => entry.state.g === "pinball");
    if (entries.length === 0) {
      const empty = document.createElement("p");
      empty.className = "match-inbox-empty";
      empty.textContent = "No matches yet. Start one and send a turn link.";
      myGamesListEl.appendChild(empty);
      return;
    }
    for (const entry of entries) {
      const state = entry.state;
      const index = window.BigSkyMatch.playerIndex(state);
      const opponent = matchOpponent(state, index);
      const tally = window.BigSkyMatch.series(state, index);
      const status = window.BigSkyMatch.status(state);
      const row = document.createElement("button");
      row.className = "match-inbox-item";
      row.type = "button";
      const title = document.createElement("strong");
      title.textContent = opponent?.n || "OPEN MATCH";
      const scoreline = document.createElement("small");
      scoreline.textContent = index < 0
        ? `${state.games.length} turns · read only`
        : `${tally.wins} – ${tally.losses} · ${tally.ties} ties`;
      const badge = document.createElement("span");
      badge.className = `match-inbox-badge ${status === "play" ? "your-turn" : ""}`;
      badge.textContent = status === "play" ? "YOUR TURN" : status === "waiting" ? "WAITING" : "OPEN";
      row.append(title, scoreline, badge);
      row.addEventListener("click", () => window.location.assign(entry.url || window.BigSkyMatch.matchUrl(state)));
      myGamesListEl.appendChild(row);
    }
  }

  function handleIncomingMatch() {
    if (passwordGateActive || !incomingMatchState) return;
    let state = incomingMatchState;
    if (window.BigSkyMatch.playerIndex(state) < 0 && state.p.length === 1) {
      state = window.BigSkyMatch.join(state, getPlayerName()) || state;
    }
    activeMatchState = state;
    const stateUrl = window.BigSkyMatch.matchUrl(state);
    window.BigSkyMatch.saveInbox(state, stateUrl);
    window.history.replaceState(null, "", window.BigSkyMatch.localMatchUrl(state));
    const themeButton = document.getElementById("btn-theme");
    if (themeButton) themeButton.hidden = true;
    const dailyButton = document.getElementById("daily-open");
    if (dailyButton) dailyButton.hidden = true;
    const index = window.BigSkyMatch.playerIndex(state);
    if (index < 0) {
      matchPlaying = false;
      showMatchLobby(state, "readonly");
      return;
    }
    if (window.BigSkyMatch.status(state) !== "play") {
      matchPlaying = false;
      showMatchLobby(state, "waiting");
      return;
    }
    matchPlaying = true;
    matchGameRecorded = false;
    matchLobbyEl?.classList.add("hidden");
    updateHUD();
  }

  function createFriendMatch(themeId) {
    if (passwordGateActive || !validThemeId(themeId)) return;
    const state = window.BigSkyMatch.create(themeId, getPlayerName());
    localStorage.setItem("bsh-theme", themeId);
    const url = window.BigSkyMatch.matchUrl(state);
    window.BigSkyMatch.saveInbox(state, url);
    window.location.assign(url);
  }

  function matchTurnText(state = activeMatchState, currentScore = score) {
    if (!state) return "";
    const index = window.BigSkyMatch.playerIndex(state);
    const player = state.p[index];
    const shownScore = Math.min(1_000_000_000, Math.max(0, Math.trunc(currentScore)));
    const tableTitle = activeTheme.title.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
    return `${player?.n || getPlayerName()} scored ${shownScore.toLocaleString()} on ${tableTitle}. Your turn!`;
  }

  async function shareMatchTurn() {
    if (!activeMatchState) return;
    const result = await window.BigSkyMatch.share(activeMatchState, matchTurnText(), challengeLinkBox);
    if (result.shared) window.BigSkyMatch.saveInbox(activeMatchState, result.url);
    if (gameoverTitleEl) {
      const opponent = matchOpponent(activeMatchState);
      gameoverTitleEl.textContent = `WAITING ON ${opponent?.n || "YOUR FRIEND"}`;
    }
    const challengeButton = document.getElementById("challenge-btn");
    if (challengeButton) {
      challengeButton.textContent = result.shared ? "TURN SENT" : "LINK READY";
      challengeButton.disabled = result.shared;
    }
  }

  function sendMatchBySms(state = activeMatchState, currentScore = score) {
    if (!state) return;
    window.location.href = window.BigSkyMatch.smsUrl(state, matchTurnText(state, currentScore));
  }

  function recordMatchScore() {
    if (!matchPlaying || matchGameRecorded || !activeMatchState) return;
    const recorded = window.BigSkyMatch.record(
      activeMatchState,
      Math.min(1_000_000_000, Math.max(0, Math.trunc(score))),
    );
    if (!recorded) return;
    activeMatchState = recorded;
    matchGameRecorded = true;
    window.BigSkyMatch.saveInbox(recorded);
  }

  function showGameOver() {
    const challengeButton = document.getElementById("challenge-btn");
    const playAgainButton = document.getElementById("play-again-btn");
    recordMatchScore();
    playAgainButton?.classList.toggle("hidden", matchPlaying);
    if (challengeButton) {
      challengeButton.textContent = matchPlaying
        ? "SEND YOUR TURN"
        : incomingChallenge === null ? "CHALLENGE A FRIEND" : "CHALLENGE BACK";
    }
    if (gameoverTitleEl) {
      gameoverTitleEl.textContent = matchPlaying
        ? "YOUR TURN COMPLETE"
        : incomingChallenge === null
          ? activeTheme.gameOverTitle
          : (score > incomingChallenge ? "YOU WIN!" : `${challengerName} WINS!`);
    }
    if (challengeResultEl) {
      challengeResultEl.classList.toggle("hidden", incomingChallenge === null && !matchPlaying);
      challengeResultEl.textContent = matchPlaying
        ? getMatchSummary(activeMatchState, window.BigSkyMatch.playerIndex(activeMatchState), Math.min(score, 1_000_000_000))
        : incomingChallenge === null
          ? ""
          : `YOU ${score.toLocaleString()}  •  ${challengerName.toUpperCase()} ${incomingChallenge.toLocaleString()}`;
    }
    matchSmsButtonEl?.classList.toggle("hidden", !matchPlaying);
    if (finalScoreEl) finalScoreEl.textContent = score.toLocaleString();
    if (finalBestEl) finalBestEl.textContent = highScore.toLocaleString();
    const beaten = [puzzles.deerBeaten, puzzles.elkBeaten, puzzles.bearBeaten, puzzles.fishBeaten, puzzles.grandBeaten].filter(Boolean).length;
    if (finalTrophiesEl) finalTrophiesEl.textContent = `${beaten} / 5`;
    if (finalFishEl) finalFishEl.textContent = String(fishCaught);
    if (finalLoopsEl) finalLoopsEl.textContent = String(loopsRidden);
    gameoverOverlay.classList.remove("hidden");
  }

  function getPlayerName() {
    let name = localStorage.getItem("bsh-player-name");
    if (!name) {
      const answer = window.prompt("Enter your name for the challenge link:", "PLAYER");
      name = safeChallengeName(answer);
      localStorage.setItem("bsh-player-name", name);
    }
    return safeChallengeName(name);
  }

  function getDailyProgress() {
    if (!dailyChallenge) return 0;
    if (dailyChallenge.kind === "score") return score;
    if (dailyChallenge.kind === "missions") return completedMissions.size;
    return frenzyStartsTotal;
  }

  function updateDailyChallengeRecord() {
    if (!dailyMode) return 0;
    const progress = Math.min(dailyChallenge.target, getDailyProgress());
    const previous = dailyBestRecord || readDailyBest(dailyChallenge.seed);
    const record = {
      score: Math.max(previous.score, score),
      progress: Math.max(previous.progress, progress),
      completed: previous.completed || progress >= dailyChallenge.target,
    };
    if (
      record.score !== previous.score
      || record.progress !== previous.progress
      || record.completed !== previous.completed
    ) {
      localStorage.setItem(`bsh-daily-best-${dailyChallenge.seed}`, JSON.stringify(record));
    }
    dailyBestRecord = record;
    if (progress >= dailyChallenge.target && !dailyResultShown) {
      dailyResultShown = true;
      if (dailyResultTitleEl) dailyResultTitleEl.textContent = dailyChallenge.title;
      if (dailyResultCopyEl) {
        dailyResultCopyEl.textContent = `Seed ${dailyChallenge.seed} · BEST ${record.progress}/${dailyChallenge.target} · SCORE ${score.toLocaleString()} · You vs friends via link.`;
      }
      dailyResultCardEl?.classList.remove("hidden");
    }
    return progress;
  }

  function buildChallengeUrl(name = getPlayerName(), includeDaily = dailyMode) {
    const url = new URL(window.location.pathname, window.location.origin);
    url.searchParams.set("theme", activeThemeId);
    url.searchParams.set("challenge", String(Math.max(1, Math.min(1_000_000_000, Math.trunc(score)))));
    url.searchParams.set("from", safeChallengeName(name));
    if (includeDaily && dailyChallenge) url.searchParams.set("daily", dailyChallenge.seed);
    return window.BigSkyMatch.shareUrl(url.toString());
  }

  async function shareChallenge(includeDaily = dailyMode) {
    const name = getPlayerName();
    const dailyShare = Boolean(includeDaily && dailyChallenge);
    const url = buildChallengeUrl(name, dailyShare);
    if (navigator.share) {
      try {
        const title = dailyShare ? "BIG SKY PINBALL DAILY" : activeTheme.title;
        const text = dailyShare
          ? `${name} challenges you to today's daily — you vs friends via link!`
          : `${name} challenges you!`;
        await navigator.share({ title, text, url });
        return;
      } catch (error) {
        if (error && error.name === "AbortError") return;
      }
    }
    const linkBox = dailyShare ? dailyLinkBox : challengeLinkBox;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(url);
      } catch (_) {
        // The selectable link remains available if clipboard permission is denied.
      }
    }
    if (linkBox) {
      linkBox.value = url;
      linkBox.classList.remove("hidden");
      linkBox.focus();
      linkBox.select();
    }
  }

  function addScore(pts, msg = null) {
    const scoreModeMult = puzzles.grandActive || frenzyRemaining > 0 ? 2 : 1;
    score += Math.round(pts * multiplier * scoreModeMult);
    if (score > highScore) {
      highScore = score;
      highScoreFlashUntil = performance.now() + 2400;
      localStorage.setItem(`bigsky_pinball_hi_v3_${activeThemeId}`, String(highScore));
    }
    if (msg) setCallout(msg);
    updateHUD();
  }

  function refreshPlayfieldTexture() {
    if (!playfieldTexture) return;
    playfieldTexture.userData.redraw?.();
    playfieldTexture.needsUpdate = true;
  }

  function showMissionBanner(mission) {
    const huntingMissionArt = ["whitetail", "elk", "grizzly", "cutthroat"];
    const fishingMissionArt = ["cutthroat", "bass", "walleye", "pike"];
    const imageKey = activeThemeId === "hunting"
      ? huntingMissionArt[mission.index]
      : activeThemeId === "fishing" ? fishingMissionArt[mission.index] : activeTheme.art.left;
    let imageSrc = `assets/${photoSources[imageKey] || activeTheme.art.preview}`;
    if (activeThemeId === "space") {
      imageSrc = createSpaceMissionEmblem(mission.index);
    }
    showAward(mission.title, null, imageSrc, true);
  }

  function startNextMission() {
    if (activeMission || completedMissions.size >= activeTheme.missions.length) return false;
    let missionIndex = missionCursor;
    for (let offset = 0; offset < activeTheme.missions.length; offset++) {
      const index = (missionCursor + offset) % activeTheme.missions.length;
      if (!completedMissions.has(activeTheme.missions[index].id)) {
        missionIndex = index;
        break;
      }
    }
    const definition = activeTheme.missions[missionIndex];
    missionCursor = missionIndex;
    activeMission = { ...definition, index: missionIndex, progress: 0, stage: 1 };
    missionRemaining = 45 * 60;
    missionReady = false;
    refreshPlayfieldTexture();
    showMissionBanner(activeMission);
    setCallout(`${definition.title.toUpperCase()} — MISSION START!`);
    updateHUD();
    return true;
  }

  function completeMission() {
    if (!activeMission) return;
    triggerCameraShake(0.12, 20);
    startSlowMotion(900);
    const mission = activeMission;
    const scoreBeforeAward = score;
    addScore(mission.bonus, `${mission.banner} +${mission.bonus.toLocaleString()}!`);
    showAward(
      mission.banner,
      score - scoreBeforeAward,
      activeThemeId === "space" ? createSpaceMissionEmblem(mission.index) : null,
    );
    sound.fanfare();
    completedMissions.add(mission.id);
    missionCursor = (mission.index + 1) % activeTheme.missions.length;
    activeMission = null;
    missionRemaining = 0;
    missionReady = false;
    refreshPlayfieldTexture();
    if (completedMissions.size === activeTheme.missions.length) {
      const scoreBeforeGrandSlam = score;
      const grandSlamText = activeThemeId === "space"
        ? "ECLIPSE FORTRESS DESTROYED!"
        : activeThemeId === "fishing" ? activeTheme.grandSlamText : "GRAND SLAM! +250,000";
      addScore(250000, activeThemeId === "space" || activeThemeId === "fishing" ? `${grandSlamText} +250,000` : grandSlamText);
      showAward(grandSlamText, score - scoreBeforeGrandSlam);
      sound.fanfare();
      startFinalWizardMode();
    }
    updateHUD();
  }

  function recordMissionProgress(event, amount = 1) {
    if (!activeMission || activeMission.stage !== 1 || activeMission.track !== event) return;
    activeMission.progress = Math.min(activeMission.required, activeMission.progress + amount);
    if (activeMission.progress >= activeMission.required) {
      activeMission.stage = 2;
      setCallout(`${activeMission.title.toUpperCase()} — ${activeMission.shotText}`);
      sound.fanfare();
    }
    updateHUD();
  }

  function recordMissionShot(shot) {
    recordFinalModeShot(shot);
    if (!activeMission || activeMission.stage !== 2 || activeMission.shot !== shot) return;
    completeMission();
  }

  function enterCabin(ball) {
    cabinLock.holdBall = ball;
    cabinLock.holdTimer = 46;
    cabinLock.flash = 46;
    triggerCameraShake(0.1, 16);
    spawnCabinSmoke(3, true);
    if (missionReady && !activeMission) {
      if (startNextMission()) {
        cabinLock.holdTimer = 165;
        startCabinMissionIntro(activeMission);
        setCallout(`${activeMission.title.toUpperCase()} — MISSION START!`);
      }
      else missionReady = false;
    } else {
      recordMissionShot("cabin");
      if (!finalModeActive) {
        cabinLocks = Math.min(3, cabinLocks + 1);
        sound.lockChime(cabinLocks);
      }
    }
    spawnSparks(cabinLock.x, cabinLock.y, 0xffd15c, 18, 18);
    if (!activeMission && cabinLocks >= 3) {
      addScore(5000, `★ ${activeTheme.callouts.cabin} 3/3 — MULTIBALL INCOMING! ★`);
    } else if (!activeMission && cabinLocks > 0) {
      addScore(2000, `★ ${activeTheme.callouts.cabin} (${cabinLocks}/3)! ★`);
    }
  }

  function endMissionOnDrain() {
    activeMission = null;
    missionRemaining = 0;
    missionReady = false;
    missionCursor = 0;
    completedMissions.clear();
    refreshPlayfieldTexture();
    updateHUD();
  }

  function completeTargetBank(side) {
    const targets = side === "left" ? deerTargets : rightTargets;
    if (!targets.every((target) => target.hit)) return;
    triggerCameraShake(0.08, 14);
    const level = bankLevels[side];
    const bonus = 5000 * level;
    targets.forEach((target) => {
      target.hit = false;
      target.flash = 72;
    });
    bankLevels[side]++;
    if (side === "left") {
      puzzles.deerStep = 0;
      puzzles.deerBeaten = true;
    }
    if (!activeMission && completedMissions.size < activeTheme.missions.length) {
      missionReady = true;
    }
    const label = activeTheme.bankNames[side];
    const message = `${label} BANK COMPLETE — +${bonus.toLocaleString()}!`;
    const scoreBeforeAward = score;
    addScore(bonus, message);
    const progressionLevel = bankProgressionLevel(side);
    showAward(`${label} BANK LEVEL ${progressionLevel} — ${progressionColorName(progressionLevel)}`, score - scoreBeforeAward);
    if (activeThemeId === "hunting") sound.turkeyGobble();
    sound.fanfare();
    if (missionReady) setCallout(`MISSION READY — SHOOT THE ${activeTheme.shotLabels.cabin}!`);
    refreshPlayfieldTexture();
    if (side === "left") checkGrandSlam();
    updateHUD();
  }

  function hitBankTarget(side, target) {
    const targets = side === "left" ? deerTargets : rightTargets;
    const alreadyLit = target.hit;
    target.hit = true;
    target.flash = 16;
    sound.targetHit();
    const color = progressionColor(bankProgressionLevel(side), activeTheme.palette[0]);
    spawnSparks(target.x, target.y, color, 10);
    if (side === "left") {
      puzzles.deerStep = targets.filter((item) => item.hit).length;
      addScore(alreadyLit ? 350 : 750, `${activeTheme.bankNames.left} TARGET ${target.label} ${alreadyLit ? "+350" : "LIT"}!`);
      recordMissionProgress("leftTarget");
    } else {
      addScore(400, `${activeTheme.bankNames.right} TARGET ${target.label} +400!`);
    }
    completeTargetBank(side);
  }

  function updateBumperPalette() {
    bumpers.forEach((bumper, index) => {
      bumper.color = bumperLevel === 0
        ? bumper.baseColor
        : progressionColor(bumperLevel, bumper.baseColor);
      bumper.hex = `#${bumper.color.toString(16).padStart(6, "0")}`;
      const mesh = bumperMeshes[index];
      if (!mesh) return;
      mesh.bodyMat.emissive.setHex(bumper.color);
      mesh.capMat.color.setHex(bumper.color);
      mesh.capMat.emissive.setHex(bumper.color);
      if (mesh.capMat.map) mesh.capMat.map.dispose();
      mesh.capMat.map = makeCapTexture(bumper.label, bumper.hex);
      mesh.glow.material.color.setHex(bumper.color);
    });
  }

  function updateSpinnerPalette() {
    spinners.forEach((spinner, index) => {
      spinner.color = progressionColor(spinnerLevel, spinner.baseColor);
      const mesh = spinnerMeshes[index];
      if (!mesh) return;
      mesh.mat.color.setHex(spinner.color);
      mesh.mat.emissive.setHex(spinner.color);
      mesh.glow.material.color.setHex(spinner.color);
    });
  }

  function recordBumperHit(bumper) {
    bumper.flash = 15;
    bumperHits++;
    if (bumperHits % 25 === 0) {
      bumperLevel++;
      updateBumperPalette();
      const colorName = progressionColorName(bumperLevel);
      setCallout(`BUMPERS LEVEL ${bumperLevel} — ${colorName}`);
      showAward(`BUMPERS LEVEL ${bumperLevel} — ${colorName}`);
    }
    sound.bumper(bumper.pitch);
    const bumperAward = bumper.points + bumperLevel * 50;
    addScore(bumperAward, `${bumper.label} BUMPER +${bumperAward * multiplier}!`);
    spawnSparks(bumper.x, bumper.y, bumper.color, 10, 18);
  }

  function recordSpinnerSpin() {
    spinnerTotal++;
    recordMissionProgress("spin");
    if (spinnerTotal % 40 === 0) {
      spinnerLevel++;
      updateSpinnerPalette();
      refreshPlayfieldTexture();
      const colorName = progressionColorName(spinnerLevel);
      setCallout(`SPINNERS LEVEL ${spinnerLevel} — ${colorName}`);
      showAward(`SPINNERS LEVEL ${spinnerLevel} — ${colorName}`);
    }
    sound.spinnerClick();
    addScore(150 * (1 + spinnerLevel));
  }

  function centerTargetLabel() {
    return activeThemeId === "hunting" ? "SQUIRREL"
      : activeThemeId === "fishing" ? "TROUT"
        : activeThemeId === "space" ? "BEACON" : "MOON BREW";
  }

  function startFrenzy(durationSeconds = 20, label = "FRENZY", soundCue = "fanfare") {
    const wasActive = frenzyRemaining > 0;
    frenzyRemaining += Math.max(1, Math.floor(durationSeconds * 60));
    if (!wasActive || label !== "FRENZY") frenzyLabel = label;
    frenzyStartsTotal++;
    triggerCameraShake(0.12, 20);
    setCallout(`${label} ${durationSeconds}s — 2X SCORING`);
    showAward(`${label} ${durationSeconds}s · 2X SCORING`);
    if (soundCue === "elkBugle") sound.elkBugle();
    else sound.fanfare();
    updateHUD();
  }

  function awardExtraBall(ball) {
    if (!ball || extraBallAwardedBallIds.has(ball.id)) return false;
    extraBallAwardedBallIds.add(ball.id);
    extraBalls++;
    sound.fanfare();
    setCallout("EXTRA BALL!");
    showAward("EXTRA BALL!");
    updateHUD();
    return true;
  }

  function completeRolloverSet(ball) {
    rolloverSetsCompleted++;
    multiplier = Math.min(5, multiplier + 1);
    rollovers.forEach((rollover) => { rollover.lit = false; });
    refreshPlayfieldTexture();
    sound.fanfare();
    addScore(1500, `★ ${activeTheme.title} MULTIPLIER NOW ${multiplier}X! ★`);
    if (activeThemeId === "hunting") {
      startFrenzy(30, "ELK BUGLE!", "elkBugle");
    } else if (activeThemeId === "fishing") {
      const scoreBeforeReward = score;
      addScore(25000, "LIMIT OUT! +25,000");
      showAward("LIMIT OUT!", score - scoreBeforeReward);
    } else if (activeThemeId === "space") {
      triggerHyperspaceFlash();
      awardExtraBall(ball);
    } else {
      startFrenzy(30, "FULL MOON!");
    }
  }

  function hitRollover(ball, index, force = false) {
    const rollover = rollovers[index];
    if (!ball || !rollover || (!force && rollover.cooldown > 0)) return false;
    rolloverHitCounts[index]++;
    rollover.cooldown = 28;
    rollover.lit = true;
    refreshPlayfieldTexture();
    sound.rollover(index);
    addScore(300, `${activeTheme.rolloverLetters.join("")} LANE ${rollover.label}!`);
    if (rollovers.every((item) => item.lit)) completeRolloverSet(ball);
    return true;
  }

  function syncRolloverVisuals() {
    for (const rolloverMesh of rolloverMeshes) {
      if (rolloverMesh.lastLit !== rolloverMesh.r.lit) {
        rolloverMesh.lastLit = rolloverMesh.r.lit;
        rolloverMesh.mat.map = rolloverMesh.r.lit ? rolloverMesh.litMap : rolloverMesh.unlitMap;
        rolloverMesh.mat.needsUpdate = true;
      }
      rolloverMesh.mat.emissiveIntensity = rolloverMesh.r.lit ? 2.2 : 0.22;
      rolloverMesh.glow.material.opacity = rolloverMesh.r.lit ? 0.88 : 0.025;
    }
  }

  function rotateRolloverLanes(side) {
    if (passwordGateActive || gameOver || (side !== "left" && side !== "right")) return false;
    const previous = rollovers.map((rollover) => rollover.lit);
    const offset = side === "left" ? 1 : -1;
    rollovers.forEach((rollover, index) => {
      rollover.lit = previous[(index + offset + rollovers.length) % rollovers.length];
    });
    refreshPlayfieldTexture();
    syncRolloverVisuals();
    return true;
  }

  function triggerHyperspaceFlash() {
    hyperspaceFlashFrames = 72;
  }

  function recordCenterTargetHit(ball) {
    if (!ball) return false;
    recordFinalModeShot("center");
    const hits = (centerHitCounts.get(ball.id) || 0) + 1;
    centerHitCounts.set(ball.id, hits);
    if (hits >= 5 && !frenzyTriggeredBallIds.has(ball.id)) {
      frenzyTriggeredBallIds.add(ball.id);
      startFrenzy();
    } else {
      updateHUD();
    }
    return true;
  }

  function recordFinalModeShot(shot) {
    if (!finalModeActive || finalModeShots[finalModeShotIndex] !== shot) return false;
    const award = finalModeJackpot;
    const shotLabel = shot === "center" ? centerTargetLabel() : activeTheme.shotLabels[shot];
    finalModeShotIndex = (finalModeShotIndex + 1) % finalModeShots.length;
    finalModeJackpot += 50000;
    const scoreBeforeAward = score;
    addScore(award, `${activeTheme.finalModeName} — ${shotLabel} JACKPOT +${award.toLocaleString()}!`);
    showAward(`${activeTheme.finalModeName} JACKPOT`, score - scoreBeforeAward);
    sound.fanfare();
    updateHUD();
    return true;
  }

  function startFinalWizardMode() {
    if (finalModeTriggered) return false;
    finalModeTriggered = true;
    finalModeActive = true;
    finalModeRemaining = 60 * 60;
    finalModeShotIndex = 0;
    finalModeJackpot = 250000;
    cabinLocks = 0;
    strobeTimer = 180;
    triggerCameraShake(0.14, 24);
    sound.fanfare();
    setCallout(`${activeTheme.finalModeName} — TWO-BALL MULTIBALL!`);
    showAward(`${activeTheme.finalModeName} — 60s MODE`);
    while (balls.length < 2) {
      const direction = balls.length === 0 ? -1 : 1;
      spawnBall(254 + direction * 42, 145, direction * 3.4, 2.5, false);
      spawnSparks(254, 145, 0xffd15c, 18, 22);
    }
    updateHUD();
    return true;
  }

  function triggerCameraShake(strength = 0.1, duration = 16) {
    if (prefersReducedMotion) return;
    const safeDuration = Math.max(1, Math.round(duration));
    if (safeDuration >= shakeTimer) shakeDuration = safeDuration;
    shakeTimer = Math.max(shakeTimer, safeDuration);
    shakeDuration = Math.max(shakeDuration, shakeTimer);
    shakeStrength = Math.max(shakeStrength, Math.min(0.15, Math.max(0, strength)));
  }

  function isBallNearFlipper() {
    const safeDistance = BALL_R * 4;
    return balls.some((ball) => flippers.some((flipper) => {
      const endX = flipper.x + Math.cos(flipper.angle) * flipper.len;
      const endY = flipper.y + Math.sin(flipper.angle) * flipper.len;
      const dx = endX - flipper.x;
      const dy = endY - flipper.y;
      const lengthSq = dx * dx + dy * dy;
      const t = lengthSq > 0
        ? Math.max(0, Math.min(1, ((ball.x - flipper.x) * dx + (ball.y - flipper.y) * dy) / lengthSq))
        : 0;
      return Math.hypot(ball.x - (flipper.x + t * dx), ball.y - (flipper.y + t * dy)) <= safeDistance;
    }));
  }

  function startSlowMotion(durationMs = 900) {
    if (isBallNearFlipper()) return false;
    slowMotionRemainingMs = Math.max(slowMotionRemainingMs, durationMs);
    slowMotionDurationMs = Math.max(slowMotionDurationMs, durationMs);
    slowMotionFlashRemainingMs = 180;
    return true;
  }

  function triggerMultiball(title) {
    strobeTimer = 180;
    triggerCameraShake(0.14, 24);
    sound.fanfare();
    if (finalModeActive) {
      setCallout(`${activeTheme.finalModeName} — MULTIBALL LIGHTS PULSING!`);
      return;
    }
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
      startSlowMotion(900);
      puzzles.grandBeaten = true;
      puzzles.grandActive = true;
      puzzles.grandTimer = 60 * 25;
      const scoreBeforeGrandSlam = score;
      const grandSlamText = activeThemeId === "space"
        ? "ECLIPSE FORTRESS DESTROYED!"
        : activeThemeId === "fishing" ? activeTheme.grandSlamText : `★ ${activeTheme.title} GRAND SLAM! 2X BONUS! ★`;
      addScore(25000, `${grandSlamText} 2X BONUS!`);
      showAward(grandSlamText, score - scoreBeforeGrandSlam);
      triggerMultiball(activeThemeId === "space" ? grandSlamText : "★ GRAND SLAM 3D MULTIBALL! ★");
    }
    updateHUD();
  }

  function updateGoalStrip() {
    if (!goalStripEl || !goalPrimaryEl || !goalSecondaryEl) return;
    let primary;
    let secondary;
    let state;
    if (frenzyRemaining > 0) {
      primary = `${frenzyLabel} ${Math.ceil(frenzyRemaining / 60)}s — 2X SCORING`;
      if (finalModeActive) {
        const nextShot = finalModeShots[finalModeShotIndex];
        const shotName = nextShot === "center" ? centerTargetLabel() : activeTheme.shotLabels[nextShot];
        secondary = `${activeTheme.finalModeName} · NEXT ${shotName} · ${finalModeJackpot.toLocaleString()}`;
      } else {
        secondary = frenzyLabel === "FRENZY"
          ? "Keep the ball alive · center target starts FRENZY again"
          : `${activeTheme.rolloverGoalHint} · 2X MODE LIVE`;
      }
      state = `frenzy:${Math.ceil(frenzyRemaining / 60)}:${finalModeShotIndex}`;
    } else if (finalModeActive) {
      const nextShot = finalModeShots[finalModeShotIndex];
      const shotName = nextShot === "center" ? centerTargetLabel() : activeTheme.shotLabels[nextShot];
      primary = `${activeTheme.finalModeName} ${Math.ceil(finalModeRemaining / 60)}s`;
      secondary = `NEXT: ${shotName} · ${finalModeJackpot.toLocaleString()}`;
      state = `final:${Math.ceil(finalModeRemaining / 60)}:${finalModeShotIndex}`;
    } else if (activeMission) {
      const trackText = activeMission.trackText.replace("{n}", activeMission.progress);
      const stepOne = `Step 1: ${trackText}`;
      const stepTwo = `Step 2: ${activeMission.shotText}`;
      const currentStep = activeMission.stage === 1 ? stepOne : stepTwo;
      primary = `${activeMission.title} ${Math.ceil(missionRemaining / 60)}s · ${currentStep}`;
      secondary = activeMission.stage === 1 ? stepTwo : `Step 1 complete: ${trackText}`;
      state = `mission:${activeMission.id}:${activeMission.stage}:${activeMission.progress}`;
    } else if (missionReady) {
      primary = "MISSION READY";
      secondary = `Shoot the ${activeTheme.shotLabels.cabin}`;
      state = `ready:${missionCursor}`;
    } else {
      const leftDots = deerTargets.map((target) => target.hit ? "●" : "○").join("");
      const rightDots = rightTargets.map((target) => target.hit ? "●" : "○").join("");
      primary = `Hit all 3 ${activeTheme.bankNames.left} or ${activeTheme.bankNames.right} pads`;
      secondary = `L ${leftDots} R ${rightDots} · ${activeTheme.rolloverGoalHint}`;
      state = `banks:${leftDots}:${rightDots}:${completedMissions.size}`;
    }
    goalPrimaryEl.textContent = primary;
    goalSecondaryEl.textContent = secondary;
    goalStripEl.classList.toggle("frenzy-active", frenzyRemaining > 0);
    if (state !== lastGoalState) {
      if (lastGoalState) {
        goalStripEl.classList.remove("step-changed");
        void goalStripEl.offsetWidth;
        goalStripEl.classList.add("step-changed");
        window.clearTimeout(goalPulseTimeout);
        goalPulseTimeout = window.setTimeout(() => goalStripEl.classList.remove("step-changed"), 800);
      }
      lastGoalState = state;
    }
  }

  function renderHowTo() {
    if (!howToThemeEl || !howToPadsEl || !howToMissionsIntroEl || !howToMissionListEl || !howToExtrasEl) return;
    howToThemeEl.textContent = `${activeTheme.title} · ${activeTheme.subtitle}`;
    howToPadsEl.textContent = `Hit all 3 ${activeTheme.bankNames.left} or all 3 ${activeTheme.bankNames.right} pads. A complete bank scores 5,000 × its level; pads change color and the bonus grows.`;
    const missionGuide = `Clear either bank to light MISSION READY, then shoot the ${activeTheme.shotLabels.cabin}. Finish Step 1 and Step 2 within 45 seconds.`;
    howToMissionsIntroEl.textContent = activeTheme.story ? `${activeTheme.story} ${missionGuide}` : missionGuide;
    const grandSlamText = activeTheme.grandSlamText || "GRAND SLAM";
    howToExtrasEl.textContent = `Bumpers level up every 25 hits; spinners level up every 40 spins. Roll the top-lane ${activeTheme.rolloverLetters.join("")} inserts: ${activeTheme.rolloverHowTo} Complete all 4 missions on one ball for ${grandSlamText} +250,000 and ${activeTheme.finalModeName}: 60 seconds of 2-ball multiball, with lit shots starting at 250,000 and growing by 50,000. Hit the center target 5 times on one ball for a 20-second FRENZY; all scoring doubles.`;
    howToMissionListEl.replaceChildren();
    activeTheme.missions.forEach((mission) => {
      const row = document.createElement("li");
      const shot = mission.shotText.replace(/^Shoot the\s+/i, "").replace(/[!?]+$/, "");
      row.className = "howto-mission-line";
      row.textContent = `${mission.title}: ${mission.guideTrack}, then ${shot} — ${mission.bonus.toLocaleString()}`;
      howToMissionListEl.appendChild(row);
    });
  }

  function updateProgressDrawer() {
    if (bankProgressEl) {
      const rows = [
        { side: "left", name: activeTheme.bankNames.left, targets: deerTargets },
        { side: "right", name: activeTheme.bankNames.right, targets: rightTargets },
      ].map(({ side, name, targets }) => {
        const row = document.createElement("div");
        row.className = "bank-progress-row";
        const label = document.createElement("strong");
        label.textContent = `${name} BANK`;
        const progress = document.createElement("span");
        const level = bankProgressionLevel(side);
        const levelLabel = level === 0 ? "BASIC" : `LEVEL ${level} — ${progressionColorName(level)}`;
        progress.textContent = `${levelLabel} · ${targets.map((target) => target.hit ? "●" : "○").join("")}`;
        row.append(label, progress);
        return row;
      });
      bankProgressEl.replaceChildren(...rows);
    }
    if (missionProgressListEl) {
      const rows = activeTheme.missions.map((mission) => {
        const isDone = completedMissions.has(mission.id);
        const isActive = activeMission?.id === mission.id;
        const progress = isDone || (isActive && activeMission.stage === 2)
          ? mission.required
          : isActive ? activeMission.progress : 0;
        const row = document.createElement("div");
        row.className = `mission-progress-row${isDone ? " done" : isActive ? " active" : ""}`;
        const heading = document.createElement("div");
        heading.className = "mission-progress-heading";
        const title = document.createElement("strong");
        title.textContent = mission.title;
        const status = document.createElement("span");
        status.className = "mission-progress-status";
        status.textContent = isDone ? "Done this ball" : isActive ? "Active" : "Available";
        heading.append(title, status);
        const detail = document.createElement("div");
        detail.className = "mission-progress-detail";
        detail.textContent = `Step 1: ${mission.trackText.replace("{n}", progress)} · Step 2: ${mission.shotText} · +${mission.bonus.toLocaleString()}`;
        row.append(heading, detail);
        return row;
      });
      missionProgressListEl.replaceChildren(...rows);
    }
  }

  function showHowTo() {
    if (!howToOverlayEl) return;
    renderHowTo();
    howToOverlayEl.classList.remove("hidden");
  }

  function dismissHowTo() {
    localStorage.setItem(`bsh-howto-${activeThemeId}`, "1");
    if (howToOverlayEl) howToOverlayEl.classList.add("hidden");
  }

  function showHowToIfFirstVisit() {
    if (!showThemePickerOnLoad && !incomingMatchState && localStorage.getItem(`bsh-howto-${activeThemeId}`) !== "1") {
      showHowTo();
    }
  }

  function updateHUD() {
    if (dailyMode) updateDailyChallengeRecord();
    updateBackglassScorePanel();
    document.title = `${activeTheme.title} — ${activeTheme.subtitle}`;
    if (scoreEl) scoreEl.textContent = String(score).padStart(6, "0");
    if (highScoreEl) highScoreEl.textContent = String(highScore).padStart(6, "0");
    if (ballEl) ballEl.textContent = `${Math.min(ballNum, totalBallCount())} / ${totalBallCount()}`;
    if (multEl) multEl.textContent = `${multiplier * (puzzles.grandActive || frenzyRemaining > 0 ? 2 : 1)}X`;
    if (lockEl) lockEl.textContent = `LOCK ${cabinLocks}/3`;
    const levelsEl = document.getElementById("level-display");
    if (levelsEl) {
      levelsEl.textContent = `BUMPERS LEVEL ${bumperLevel} • SPINNERS LEVEL ${spinnerLevel}`;
    }
    updateGoalStrip();
    if (challengeHudEl) {
      const challengeVisible = incomingChallenge !== null || dailyMode || matchPlaying;
      challengeHudEl.classList.toggle("hidden", !challengeVisible);
      if (matchPlaying && activeMatchState) {
        const index = window.BigSkyMatch.playerIndex(activeMatchState);
        const opponent = matchOpponent(activeMatchState, index);
        const round = Math.floor(activeMatchState.games.length / 2) + 1;
        const toBeat = index === 1 && activeMatchState.games.length % 2 === 1
          ? ` · TO BEAT ${activeMatchState.games[activeMatchState.games.length - 1].s.toLocaleString()}`
          : "";
        challengeHudEl.textContent = `VS ${opponent?.n || "FRIEND"} · ROUND ${round}${toBeat}`;
      } else if (dailyMode) {
        const progress = Math.min(dailyChallenge.target, getDailyProgress());
        const best = Math.min(dailyChallenge.target, dailyBestRecord?.progress || 0);
        const opponent = incomingChallenge === null ? "" : ` · TO BEAT ${incomingChallenge.toLocaleString()}`;
        challengeHudEl.textContent = `DAILY · ${dailyChallenge.hud} · ${progress}/${dailyChallenge.target} · BEST ${best}/${dailyChallenge.target}${opponent}`;
      } else {
        challengeHudEl.textContent = incomingChallenge === null ? "" : `TO BEAT: ${incomingChallenge.toLocaleString()}`;
      }
    }
    if (awardStackEl) awardStackEl.classList.toggle("challenge-layout", incomingChallenge !== null || dailyMode || matchPlaying);
    const puzzleHeading = document.getElementById("puzzle-heading");
    const drawerTitle = document.getElementById("drawer-title");
    if (gameoverBadgeEl) gameoverBadgeEl.textContent = `★ ${activeTheme.title} ★`;
    if (puzzleHeading) puzzleHeading.textContent = activeTheme.puzzleHeading;
    if (drawerTitle) drawerTitle.textContent = `${activeTheme.title} CHALLENGES`;
    updateProgressDrawer();
    document.querySelectorAll(".puzzle-item").forEach((item, index) => {
      const puzzle = activeTheme.puzzles[index];
      if (!puzzle) return;
      const title = item.querySelector(".p-title");
      const description = item.querySelector(".p-desc");
      if (title) title.textContent = puzzle[0];
      if (description) description.textContent = puzzle[1];
    });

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
      const centerTargetLabel = activeThemeId === "hunting" ? "SQUIRREL" : activeThemeId === "fishing" ? "TROUT" : activeThemeId === "space" ? "BEACON" : "MOON BREW";
      sFish.textContent = puzzles.fishBeaten
        ? `${centerTargetLabel} ${fishCaught}`
        : puzzles.fishStep === 2 ? `${centerTargetLabel} HIT!` : `${puzzles.fishStep}/3`;
      fFish.style.width = puzzles.fishBeaten ? "100%" : `${(puzzles.fishStep / 3) * 100}%`;
    }
    if (pGrandItem) {
      pGrandItem.classList.toggle("beaten", puzzles.grandBeaten);
      const doneCount = [puzzles.deerBeaten, puzzles.elkBeaten, puzzles.bearBeaten, puzzles.fishBeaten].filter(Boolean).length;
      sGrand.textContent = puzzles.grandBeaten ? "GRAND SLAM ✓" : `${doneCount}/4 READY`;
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
    if (passwordGateActive || gameOver) return;

    // Timers
    if (ballSaveTimer > 0) ballSaveTimer--;
    if (autoLaunchTimer > 0) {
      autoLaunchTimer--;
      if (autoLaunchTimer === 0 && balls.some((ball) => ball.inShooter)) {
        plungerCharge = 0.6;
        releasePlunger();
      }
    }
    if (activeMission && missionRemaining > 0) {
      missionRemaining--;
      if (missionRemaining === 0) {
        const failedMission = activeMission;
        activeMission = null;
        missionReady = false;
        refreshPlayfieldTexture();
        showAward("MISSION FAILED");
        setCallout(`${failedMission.title.toUpperCase()} — MISSION FAILED`);
        updateHUD();
      } else if (missionRemaining % 60 === 0) {
        updateHUD();
      }
    }
    if (strobeTimer > 0) strobeTimer--;
    if (shakeTimer > 0) {
      shakeTimer--;
      if (shakeTimer === 0) shakeStrength = 0;
    }
    if (puzzles.elkComboTimer > 0) puzzles.elkComboTimer--;
    if (puzzles.grandActive && puzzles.grandTimer > 0) {
      puzzles.grandTimer--;
      if (puzzles.grandTimer === 0) {
        puzzles.grandActive = false;
        setCallout(`${activeTheme.title} MODE COMPLETE!`);
        updateHUD();
      }
    }
    if (finalModeActive && finalModeRemaining > 0) {
      finalModeRemaining--;
      if (finalModeRemaining === 0) {
        finalModeActive = false;
        setCallout(`${activeTheme.finalModeName} — MODE COMPLETE!`);
        showAward(`${activeTheme.finalModeName} COMPLETE`);
        updateHUD();
      } else if (finalModeRemaining % 60 === 0) {
        updateHUD();
      }
    }
    if (frenzyRemaining > 0) {
      frenzyRemaining--;
      if (frenzyRemaining === 0) {
        setCallout(`${frenzyLabel} OVER — KEEP THE BALL ALIVE!`);
        showAward(`${frenzyLabel} OVER`);
        updateHUD();
      } else if (frenzyRemaining % 60 === 0) {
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
          recordSpinnerSpin();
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
        if (cabinLocks >= 3 && !finalModeActive) {
          cabinLocks = 0;
          triggerMultiball(`★ ${activeTheme.shotLabels.cabin} 3-BALL MULTIBALL! ★`);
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
              recordBumperHit(b);
            }
          }
        }

        // Centerpiece 3D Grizzly Boss
        if (collideCircle(ball, grizzlyBoss.x, grizzlyBoss.y, grizzlyBoss.r, 1.05, 9.2)) {
          if (grizzlyBoss.flash < 10) {
            grizzlyBoss.flash = 20;
            grizzlyBoss.shake = 18;
            triggerCameraShake(0.09, 12);
            if (activeThemeId === "fishing") sound.fishReel();
            else sound.bearRoar();
            recordMissionProgress("boss");
            spawnSparks(grizzlyBoss.x, grizzlyBoss.y, 0xff5a2b, 18, 28);
            if (!puzzles.bearBeaten) {
              puzzles.bearHits++;
              if (puzzles.bearHits >= 5) {
                puzzles.bearBeaten = true;
                addScore(10000, `★ ${activeTheme.bossName} CHALLENGE COMPLETE! 3-BALL MULTIBALL! ★`);
                triggerMultiball(`★ ${activeTheme.bossName} 3-BALL MULTIBALL! ★`);
                checkGrandSlam();
              } else {
                addScore(1000, `${activeTheme.bossName} HIT! ${puzzles.bearHits}/5!`);
              }
            } else {
              triggerCameraShake(0.12, 18);
              addScore(1500, `${activeTheme.bossName} JACKPOT +1,500!`);
            }
          }
        }

        // Standup target banks accept hits in any order.
        deerTargets.forEach((t) => {
          if (collideCircle(ball, t.x, t.y, t.r, 0.85, 4.8)) {
            if (t.flash === 0) {
              hitBankTarget("left", t);
            }
          }
        });

        // Right Targets (R-A-M)
        for (const t of rightTargets) {
          if (collideCircle(ball, t.x, t.y, t.r, 0.85, 4.8)) {
            if (t.flash === 0) {
              hitBankTarget("right", t);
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

      // 1. Themed top-lane rollover inserts
      rollovers.forEach((r, idx) => {
        if (Math.hypot(ball.x - r.x, ball.y - r.y) < r.r + BALL_R) {
          hitRollover(ball, idx);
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
            setCallout(`${sp.label} RIPPING! +${150 * (1 + spinnerLevel)} / SPIN!`);
          }
        }
      }

      // 3. Left 360° Vertical Loop-de-Loop Entrance
      if (ball.vy < -2.2 && Math.hypot(ball.x - leftLoopGate.x, ball.y - leftLoopGate.y) < leftLoopGate.r) {
        recordMissionShot("leftLoop");
        ball.rampMode = "leftLoop";
        ball.rampT = 0;
        leftLoopGate.flash = 28;
        loopsRidden++;
        puzzles.elkComboTimer = 60 * 14;
        sound.loopWhoosh();
        addScore(2500, activeTheme.callouts.leftLoop);
        spawnSparks(leftLoopGate.x, leftLoopGate.y, 0x2ae8ff, 18, 22);
        updateHUD();
        continue;
      }

      // 4. Right 3D Spinning Corkscrew Spiral Ramp Entrance
      if (ball.vy < -2.2 && Math.hypot(ball.x - rightRampGate.x, ball.y - rightRampGate.y) < rightRampGate.r) {
        recordMissionShot("rightSpiral");
        ball.rampMode = "rightSpiral";
        ball.rampT = 0;
        rightRampGate.flash = 28;
        sound.spiralWhoosh();
        spawnSparks(rightRampGate.x, rightRampGate.y, 0xffae2b, 20, 24);
        if (puzzles.elkComboTimer > 0 && !puzzles.elkBeaten) {
          puzzles.elkBeaten = true;
          puzzles.elkComboTimer = 0;
          sound.elkBugle();
          addScore(7500, `★ ${activeTheme.shotLabels.rightSpiral} COMBO COMPLETE! PUZZLE 2 BEATEN (+7,500)! ★`);
          checkGrandSlam();
        } else {
          addScore(3000, activeTheme.callouts.rightSpiral);
        }
        continue;
      }

      // 5. Trophy Cabin Multiball Lock Scoop!
      if (!cabinLock.holdBall && cabinLock.cooldown === 0 && Math.hypot(ball.x - cabinLock.x, ball.y - cabinLock.y) < cabinLock.r) {
        enterCabin(ball);
        continue;
      }

      // 6. Yellowstone River Fly-Fishing Hole
      if (fishingSpot.cooldown === 0 && Math.hypot(ball.x - fishingSpot.x, ball.y - fishingSpot.y) < fishingSpot.r + BALL_R) {
        fishingSpot.cooldown = 36;
        recordCenterTargetHit(ball);
        const centerMissionName = activeTheme.missions[3].title.toUpperCase();
        recordMissionProgress("bobber");
        fishingSpot.splashTimer = 34;
        fishingSpot.jumpTimer = 58;
        spawnSparks(fishingSpot.x, fishingSpot.y, centerAccent, 14, 14);
        if (puzzles.fishStep === 0) {
          puzzles.fishStep = 1;
          if (activeThemeId === "fishing") sound.splash();
          else if (activeThemeId === "space") sound.bumper(1);
          else sound.targetHit();
          addScore(800, `${centerMissionName} — HIT THE ${activeThemeId === "hunting" ? "SQUIRREL" : "MARKER"} AGAIN!`);
        } else if (puzzles.fishStep === 1) {
          puzzles.fishStep = 2;
          if (activeThemeId === "fishing") sound.fishReel();
          else if (activeThemeId === "space") sound.loopWhoosh();
          else if (activeThemeId === "hunting") sound.targetHit();
          else sound.spinnerClick();
          addScore(1500, `${centerMissionName} — HIT AGAIN TO COMPLETE!`);
        } else {
          fishCaught++;
          puzzles.fishStep = 0;
          sound.fanfare();
          if (activeThemeId === "fishing") sound.splash();
          else if (activeThemeId === "hunting") sound.targetHit();
          if (!puzzles.fishBeaten) {
            puzzles.fishBeaten = true;
            addScore(7500, `★ ${activeTheme.missions[3].banner} PUZZLE 4 BEATEN! ★`);
            checkGrandSlam();
          } else {
            addScore(5000, `★ ${centerMissionName} #${fishCaught} COMPLETE (+5,000)! ★`);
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
        endMissionOnDrain();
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
            showAward("BALL SAVED!");
          } else {
            sound.drain();
            tilted = false;
            tiltWarnings = 0;
            tiltOverlay.classList.add("hidden");
            multiplier = 1;
            ballNum++;
            ballSaveArmed = true;
            autoLaunchTimer = 0;
            if (ballNum > totalBallCount()) {
              gameOver = true;
              const beaten = [puzzles.deerBeaten, puzzles.elkBeaten, puzzles.bearBeaten, puzzles.fishBeaten, puzzles.grandBeaten].filter(Boolean).length;
              finalScoreEl.textContent = score.toLocaleString();
              finalTrophiesEl.textContent = `${beaten} / 5`;
              finalFishEl.textContent = String(fishCaught);
              finalLoopsEl.textContent = String(loopsRidden);
              finalBestEl.textContent = highScore.toLocaleString();
              showGameOver();
            } else {
              spawnBall();
              setCallout(`BALL ${ballNum} READY — HOLD TO LAUNCH!`);
              showDrainBanner(`BALL LOST — BALL ${ballNum} OF ${totalBallCount()}`);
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
    const visibleRect = (element) => {
      if (!element) return null;
      const style = window.getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      if (
        style.display === "none"
        || style.visibility === "hidden"
        || Number(style.opacity) <= 0
        || rect.width <= 0
        || rect.height <= 0
        || rect.bottom <= 0
        || rect.top >= vh
      ) return null;
      return rect;
    };
    const topHudRects = [
      document.querySelector(".floating-hud"),
      document.querySelector(".floating-callout"),
      document.getElementById("goal-strip"),
      document.getElementById("challenge-hud"),
    ].map(visibleRect).filter(Boolean);
    const bottomControlElements = [
      document.getElementById("m-plunger"),
      ...document.querySelectorAll(".touch-controls, [data-bottom-controls]"),
    ];
    const bottomControlRects = bottomControlElements.map(visibleRect).filter(Boolean);
    const hudBottom = topHudRects.reduce((bottom, rect) => Math.max(bottom, rect.bottom), 0);
    const controlsTop = bottomControlRects.reduce((top, rect) => Math.min(top, rect.top), vh);
    const topLimitPixel = Math.max(6, Math.min(vh - 18, hudBottom + 6));
    const bottomLimitPixel = Math.min(
      vh - 6,
      Math.max(topLimitPixel + 12, controlsTop - 6),
    );
    const key = `${vw}x${vh}|${topLimitPixel.toFixed(1)}|${bottomLimitPixel.toFixed(1)}`;
    if (playerFitCache && playerFitCache.key === key) return playerFitCache;
    const aspect = vw / vh;
    const portrait = aspect < 0.85;
    const elev = portrait ? 1.14 : 0.7;
    const hx = W * SCALE / 2 + (portrait ? 0.05 : 0.25);
    const pts = [
      [-hx, 0.9, H * SCALE / 2 + 1.3], [hx, 0.9, H * SCALE / 2 + 1.3],
      [-hx, 0.4, -H * SCALE / 2], [hx, 0.4, -H * SCALE / 2],
      [-hx, 10.8, -H * SCALE / 2 - 0.1], [hx, 10.8, -H * SCALE / 2 - 0.1],
    ].map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const topLimit = 1 - 2 * topLimitPixel / vh;
    const bottomLimit = 1 - 2 * bottomLimitPixel / vh;
    const sideLimit = portrait ? 1.0 : 0.995;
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
        const fits = m.xMax <= sideLimit && m.yMax <= topLimit && m.yMin >= bottomLimit;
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
    if (cameraTestView) {
      camera.position.copy(cameraTestView.position);
      camera.lookAt(cameraTestView.target);
      return;
    }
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
    if (!prefersReducedMotion && shakeTimer > 0) {
      const envelope = Math.min(1, shakeTimer / shakeDuration);
      const amplitude = Math.min(0.15, shakeStrength * envelope);
      targetPos.x += Math.sin(frameCount * 1.9) * amplitude * 0.7;
      targetPos.y += Math.cos(frameCount * 2.3) * amplitude * 0.7;
    }

    if (frameCount <= 2) camera.position.copy(targetPos);
    else camera.position.lerp(targetPos, 0.14);
    camera.lookAt(lookTarget);
  }

  let lastProjectedPlayfieldTop = 0;
  function updateMessageBandLayout() {
    if (!awardStackEl || !drainBannerEl) return;
    camera.updateMatrixWorld(true);
    const railXs = [-W * SCALE / 2 - 0.45, 0, W * SCALE / 2 + 0.45];
    const railY = Math.min(...railXs.map((x) => {
      const point = new THREE.Vector3(x, 0.45, -H * SCALE / 2).project(camera);
      return (1 - point.y) * window.innerHeight * 0.5;
    }));
    if (!Number.isFinite(railY)) return;
    lastProjectedPlayfieldTop = railY;

    const safeTop = Math.max(6, window.visualViewport?.offsetTop || 0);
    const goalBottom = goalStripEl?.getBoundingClientRect().bottom || safeTop + 104;
    const challengeVisible = challengeHudEl && !challengeHudEl.classList.contains("hidden");
    const challengeBottom = challengeVisible ? challengeHudEl.getBoundingClientRect().bottom : 0;
    const preferredTop = Math.max(goalBottom, challengeBottom, safeTop + 104) + 6;
    const awardVisible = Boolean(activeAwardRecord || awardQueue.length);
    const awardHeight = awardVisible ? Math.max(36, awardStackEl.getBoundingClientRect().height) : 0;
    const drainVisible = drainBannerEl.classList.contains("visible");
    const drainHeight = drainVisible ? Math.max(34, drainBannerEl.getBoundingClientRect().height) : 0;
    const gap = awardVisible && drainVisible ? 4 : 0;
    const totalHeight = awardHeight + drainHeight + gap;
    const top = Math.min(preferredTop, railY - totalHeight - 6);
    if (awardVisible) awardStackEl.style.top = `${top}px`;
    if (drainVisible) {
      const drainTop = top + awardHeight + gap;
      drainBannerEl.style.top = `${drainTop}px`;
    }
  }

  function renderHyperspaceFlash() {
    const canvas = document.getElementById("hyperspace-flash");
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(rect.width * pixelRatio));
    const height = Math.max(1, Math.round(rect.height * pixelRatio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const g = canvas.getContext("2d");
    g.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    g.clearRect(0, 0, rect.width, rect.height);
    if (hyperspaceFlashFrames <= 0) return;
    const progress = 1 - hyperspaceFlashFrames / 72;
    const alpha = 0.6 * (1 - progress);
    const centerX = rect.width * 0.5;
    const centerY = rect.height * 0.23;
    const flash = g.createRadialGradient(centerX, centerY, 2, centerX, centerY, rect.width * 0.62);
    flash.addColorStop(0, `rgba(214, 248, 255, ${alpha * 0.72})`);
    flash.addColorStop(0.24, `rgba(57, 177, 255, ${alpha * 0.38})`);
    flash.addColorStop(1, "rgba(10, 44, 103, 0)");
    g.fillStyle = flash;
    g.fillRect(0, 0, rect.width, rect.height);
    g.lineCap = "round";
    for (let i = 0; i < 28; i++) {
      const angle = (i / 28) * Math.PI * 2 + (i % 3) * 0.09;
      const travel = 0.18 + progress * (0.62 + (i % 5) * 0.08);
      const startRadius = 8 + (i % 6) * 5;
      const endRadius = Math.min(rect.width * 0.83, rect.height * 0.82) * travel;
      g.strokeStyle = i % 4 === 0 ? "#fff8d8" : "#7de3ff";
      g.globalAlpha = alpha * (i % 4 === 0 ? 0.95 : 0.62);
      g.lineWidth = i % 4 === 0 ? 2.2 : 1.15;
      g.beginPath();
      g.moveTo(centerX + Math.cos(angle) * startRadius, centerY + Math.sin(angle) * startRadius);
      g.lineTo(centerX + Math.cos(angle) * endRadius, centerY + Math.sin(angle) * endRadius);
      g.stroke();
    }
    g.globalAlpha = 1;
    hyperspaceFlashFrames--;
  }

  function sync3DScene() {
    frameCount++;
    updateBackglassScorePanel();
    updateCabinMissionIntro();
    updateCabinSmoke();
    updateBackglassFlyover();
    updateBackglassLightChase();
    const missionTrackHint = activeMission?.stage === 1 ? activeMission.track : null;
    const missionShotHint = activeMission?.stage === 2 ? activeMission.shot : null;
    const finalShotHint = finalModeActive ? finalModeShots[finalModeShotIndex] : null;
    const frenzyPulse = frenzyRemaining > 0 ? 1.4 + (Math.sin(frameCount * 0.42) + 1) * 1.1 : 0;
    const hintPulse = Math.sin(frameCount * 0.15) > 0;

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
      bm.glow.material.color.setHex(b.color);
    });

    // Sync 3D Grizzly Boss
    const gShake = grizzlyBoss.shake > 0 ? (Math.random() - 0.5) * 0.32 : 0;
    grizzlyGroup.position.set(toWX(grizzlyBoss.x) + gShake, 0, toWZ(grizzlyBoss.y));
    const bossMissionHint = missionTrackHint === "boss";
    bossRingMat.emissiveIntensity = grizzlyBoss.flash > 0 ? 4.8 : bossMissionHint ? (hintPulse ? 3.8 : 0.35) : 0.55 + Math.sin(frameCount * 0.08) * 0.18;
    if (legendLunkerBodyMat) {
      legendLunkerBodyMat.emissiveIntensity = grizzlyBoss.flash > 0 ? 0.85 : 0.12;
      legendLunkerBodyMat.emissive.setHex(grizzlyBoss.flash > 0 ? 0x9b732c : 0x13200d);
    }
    if (legendLunkerGroup) {
      const fishHit = grizzlyBoss.flash > 0;
      legendLunkerGroup.position.y = 1.68 + (fishHit ? 0.18 : Math.sin(frameCount * 0.04) * 0.025);
      legendLunkerGroup.rotation.z = fishHit ? 0.16 : Math.sin(frameCount * 0.025) * 0.025;
      legendLunkerGroup.rotation.y = Math.sin(frameCount * 0.02) * 0.07;
    }
    if (bossBearCreature) animateAnimal(bossBearCreature, grizzlyBoss.flash > 0);
    for (const creature of decorativeCreatures) {
      const targets = creature.bankSide === "left" ? deerTargets : rightTargets;
      animateAnimal(creature, targets.some((target) => target.flash > 0));
    }
    bossRing.scale.set(1.5 + (grizzlyBoss.flash > 0 ? 0.08 : 0), 1.08 + (grizzlyBoss.flash > 0 ? 0.04 : 0), 1);
    bossLight.intensity = grizzlyBoss.flash > 0 ? 4.5 : bossMissionHint && hintPulse ? 3.2 : 1.4;
    bossSegMats.forEach((m, i) => {
      const lit = i < puzzles.bearHits || puzzles.bearBeaten;
      m.emissive.setHex(puzzles.bearBeaten ? 0x3df57a : 0xff3b30);
      m.emissiveIntensity = lit ? 2.4 : 0.1;
    });

    // Sync Mechanical Spinners
    const spinnerMissionHint = missionTrackHint === "spin";
    spinners.forEach((sp, i) => {
      spinnerMeshes[i].pivot.rotation.x = sp.angle;
      const spinning = Math.abs(sp.angVel) > 0.08;
      spinnerMeshes[i].mat.emissiveIntensity = spinning
        ? 1.8
        : spinnerMissionHint ? (hintPulse ? 2.8 : 0.25) : 0.32;
      spinnerMeshes[i].glow.material.opacity = spinning
        ? 0.55
        : spinnerMissionHint ? (hintPulse ? 0.5 : 0.08) : 0.12;
    });

    // Rotate the 3D Corkscrew Spiral Tower Vanes!
    spiralTopVane.rotation.y += 0.035 + (rightRampGate.flash > 0 ? 0.18 : 0);
    spiralTopVane2.rotation.y += 0.035 + (rightRampGate.flash > 0 ? 0.18 : 0);
    const leftShotHint = missionShotHint === "leftLoop" || finalShotHint === "leftLoop";
    const rightShotHint = missionShotHint === "rightSpiral" || finalShotHint === "rightSpiral";
    rightSpiralLedMat.emissiveIntensity = frenzyRemaining > 0
      ? frenzyPulse
      : rightRampGate.flash > 0 ? 3.5 : rightShotHint ? (hintPulse ? 3.6 : 0.35) : 1.15 + Math.sin(frameCount * 0.07) * 0.35;
    leftLoopLedMat.emissiveIntensity = frenzyRemaining > 0
      ? frenzyPulse
      : leftLoopGate.flash > 0 ? 3.5 : leftShotHint ? (hintPulse ? 3.6 : 0.35) : 1.15 + Math.cos(frameCount * 0.07) * 0.35;

    // Sync Trophy Cabin Lock LEDs
    const cabinGoalHint = missionReady || missionShotHint === "cabin" || finalShotHint === "cabin";
    const spinnerProgressionColor = progressionColor(spinnerLevel, activeTheme.palette[1 % activeTheme.palette.length]);
    scoopRimMat.emissive.setHex(spinnerProgressionColor);
    scoopRimMat.emissiveIntensity = frenzyRemaining > 0
      ? frenzyPulse
      : cabinGoalHint
      ? missionReady ? 2.8 + Math.sin(frameCount * 0.15) * 0.9 : (hintPulse ? 3.6 : 0.35)
      : 0.9;
    scoopRimMat.color.setHex(cabinGoalHint ? spinnerProgressionColor : 0xffc857);
    const lockPulse = cabinLock.flash > 0;
    lockLedMeshes.forEach((m, i) => {
      const lit = i < cabinLocks || strobeTimer > 0 || frenzyRemaining > 0 || cabinGoalHint || lockPulse;
      m.emissiveIntensity = frenzyRemaining > 0
        ? frenzyPulse + Math.sin(frameCount * 0.6 + i) * 0.5
        : lockPulse
        ? 3.2 + Math.sin(frameCount * 0.62 + i) * 1.4
        : lit ? (2.5 + Math.sin(frameCount * 0.2 + i) * 0.8) : 0.12;
    });

    // Sync Slingshots, Targets, Rollovers
    slingshots.forEach((s, i) => {
      slingMeshes[i].mesh.material.emissiveIntensity = s.flash > 0 ? 2.2 : 0.35;
      slingMeshes[i].glow.material.opacity = s.flash > 0 ? 0.8 : 0.08;
    });
    for (const tm of targetMeshes) {
      const side = deerTargets.includes(tm.target) ? "left" : "right";
      const color = progressionColor(bankProgressionLevel(side), activeTheme.palette[0]);
      tm.mat.emissive.setHex(tm.target.hit ? color : tm.baseColor);
      if (tm.target.hit) tm.mat.color.setHex(color);
      else tm.mat.color.setHex(0xd8d0bd);
      const defaultPadHint = !activeMission && !missionReady && !tm.target.hit;
      const missionPadHint = missionTrackHint === "leftTarget" && side === "left" && !tm.target.hit;
      const padHint = defaultPadHint || missionPadHint;
      tm.mat.emissiveIntensity = frenzyRemaining > 0
        ? frenzyPulse
        : tm.target.flash > 0
        ? 2.8
        : tm.target.hit ? 1.5 : padHint ? (hintPulse ? 1.7 : 0.2) : 0.45;
    }
    syncRolloverVisuals();

    if (activeThemeId === "fishing") {
      const bobSpeed = puzzles.fishStep === 2 ? 0.38 : 0.09;
      bobberGroup.position.y = 0.22 + Math.sin(frameCount * bobSpeed) * (puzzles.fishStep === 2 ? 0.16 : 0.06);
      const bobberMissionHint = missionTrackHint === "bobber" || finalShotHint === "center";
      const bobberHintIntensity = bobberMissionHint && hintPulse ? 2.5 : 0;
      bobTop.material.emissive.setHex(progressionColor(spinnerLevel, activeTheme.palette[1 % activeTheme.palette.length]));
      bobTop.material.emissiveIntensity = bobberHintIntensity;
      bobBot.material.emissive.setHex(progressionColor(spinnerLevel, activeTheme.palette[1 % activeTheme.palette.length]));
      bobBot.material.emissiveIntensity = bobberHintIntensity * 0.45;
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
      if (troutTailPivot && troutHeadGroup) {
        const swimmingFast = fishingSpot.jumpTimer > 0;
        const swimRate = swimmingFast ? 0.42 : 0.14;
        const tailWag = swimmingFast ? 0.52 : 0.22;
        troutTailPivot.rotation.y = Math.sin(frameCount * swimRate) * tailWag;
        troutTailPivot.rotation.z = Math.sin(frameCount * swimRate + 0.6) * (swimmingFast ? 0.1 : 0.035);
        troutHeadGroup.rotation.y = Math.sin(frameCount * swimRate + Math.PI) * (swimmingFast ? 0.085 : 0.035);
        troutGroup.rotation.y = Math.sin(frameCount * swimRate + 0.8) * (swimmingFast ? 0.055 : 0.02);
      }
    } else if (activeThemeId === "hunting") {
      const centerMissionHint = missionTrackHint === "bobber" || finalShotHint === "center";
      const centerJumpActive = fishingSpot.jumpTimer > 0;
      const centerJumpProgress = centerJumpActive ? 1 - fishingSpot.jumpTimer / 58 : 0;
      const hopLift = Math.sin(centerJumpProgress * Math.PI) * 1.18;
      const nibble = Math.max(0, Math.sin(frameCount * 0.16)) ** 8 * 0.07;
      if (centerJumpActive) {
        squirrelGroup.position.set(-0.6 + centerJumpProgress * 1.4, 0.2 + hopLift, 0);
        squirrelGroup.rotation.z = (0.5 - centerJumpProgress) * 1.2;
        squirrelGroup.rotation.y = centerJumpProgress * 0.8;
      } else {
        squirrelGroup.position.set(0.35 + Math.sin(frameCount * 0.05) * 0.14, 0.2 + Math.sin(frameCount * 0.045) * 0.025, Math.cos(frameCount * 0.05) * 0.08);
        squirrelGroup.rotation.z = Math.sin(frameCount * 0.07) * 0.055;
        squirrelGroup.rotation.y = Math.sin(frameCount * 0.025) * 0.08;
      }
      squirrelTailGroup.rotation.z = Math.sin(frameCount * (centerJumpActive ? 0.34 : 0.085)) * (centerJumpActive ? 0.48 : 0.12);
      squirrelTailGroup.rotation.y = Math.sin(frameCount * (centerJumpActive ? 0.27 : 0.06)) * (centerJumpActive ? 0.3 : 0.07);
      squirrelTailGroup.scale.setScalar(centerJumpActive ? 1.14 : 1 + Math.max(0, Math.sin(frameCount * 0.035)) * 0.025);
      squirrelHeadGroup.rotation.y = Math.sin(frameCount * 0.035) * (centerJumpActive ? 0.32 : 0.11);
      squirrelHeadGroup.rotation.x = -nibble;
      squirrelPawsGroup.rotation.x = centerJumpActive ? Math.sin(frameCount * 0.4) * 0.18 : Math.sin(frameCount * 0.07) * 0.035;
      if (centerJumpActive) {
        huntingAcornGroup.position.set(-0.48, 0.22 + Math.sin(centerJumpProgress * Math.PI) * 0.8, 0);
        huntingAcornGroup.rotation.x = centerJumpProgress * Math.PI * 4;
        huntingAcornGroup.rotation.y = centerJumpProgress * Math.PI * 2;
        huntingAcornGroup.rotation.z = Math.sin(centerJumpProgress * Math.PI) * 0.18;
      } else {
        huntingAcornGroup.position.set(-0.48, 0.22 + Math.sin(frameCount * 0.09) * 0.05, Math.cos(frameCount * 0.05) * 0.025);
        huntingAcornGroup.rotation.x = 0;
        huntingAcornGroup.rotation.y = Math.sin(frameCount * 0.035) * 0.055;
        huntingAcornGroup.rotation.z = Math.sin(frameCount * 0.07) * 0.065;
      }
      const hintGlow = centerMissionHint ? (hintPulse ? 1 : 0.08) : 0;
      for (const { material, baseIntensity, hintBoost } of centerHintMaterials) {
        material.emissiveIntensity = baseIntensity + hintGlow * hintBoost + (centerJumpActive ? 1.4 : 0)
          + (frenzyRemaining > 0 ? frenzyPulse * 0.42 : 0);
      }
      waterRing.scale.setScalar(centerJumpActive ? 1.12 : 0.92 + ((frameCount % 60) / 60) * 0.16);
      waterRingMat.opacity = centerJumpActive ? 0.88
        : frenzyRemaining > 0 ? 0.55 + (Math.sin(frameCount * 0.42) + 1) * 0.16
          : centerMissionHint ? (hintPulse ? 0.82 : 0.2) : 0.38;
    } else {
      const centerMissionHint = missionTrackHint === "bobber" || finalShotHint === "center";
      const centerJumpActive = fishingSpot.jumpTimer > 0;
      const centerJumpProgress = centerJumpActive ? 1 - fishingSpot.jumpTimer / 58 : 0;
      const jumpLift = Math.sin(centerJumpProgress * Math.PI)
        * (activeThemeId === "space" ? 1.5 : activeThemeId === "wizard" ? 1.05 : 0.82);
      const idleBob = Math.sin(frameCount * 0.04) * 0.07;

      centerModel.position.y = 0.08 + idleBob + jumpLift;
      centerModel.rotation.y = frameCount * (centerJumpActive ? 0.12 : 0.012);
      if (activeThemeId === "space") {
        beaconCrystal.rotation.x = Math.sin(frameCount * 0.025) * 0.12;
        beaconCrystal.rotation.y = frameCount * (centerJumpActive ? 0.2 : 0.018);
        beaconOrbitRing.rotation.z = 0.46 + frameCount * (centerJumpActive ? 0.065 : 0.01);
      } else if (potionLiquidMat) {
        const brewPulse = (Math.sin(frameCount * 0.09) + 1) * 0.18;
        potionLiquidMat.emissiveIntensity = 0.85 + brewPulse + (centerJumpActive ? 0.8 : 0);
        wizardPotionBubbles.forEach((bubble, i) => {
          const rate = centerJumpActive ? 0.095 : 0.026;
          const phase = (frameCount * rate / (Math.PI * 2) + bubble.phase) % 1;
          const angle = frameCount * rate + i * Math.PI / 3;
          bubble.mesh.position.set(
            Math.cos(angle) * bubble.radius,
            0.22 + phase * (centerJumpActive ? 1.24 : 0.72),
            Math.sin(angle) * bubble.radius * 0.72,
          );
          bubble.mesh.scale.setScalar(0.65 + Math.sin(phase * Math.PI) * (centerJumpActive ? 1.2 : 0.65));
          bubble.mesh.material.opacity = (0.3 + brewPulse) * (centerJumpActive ? 1 : 1 - phase * 0.48);
        });
      }

      const hintGlow = centerMissionHint ? (hintPulse ? 1 : 0.08) : 0;
      for (const { material, baseIntensity, hintBoost } of centerHintMaterials) {
        const potionPulse = material === potionLiquidMat ? (Math.sin(frameCount * 0.09) + 1) * 0.18 : 0;
        const hitFlare = centerJumpActive ? 1.8 : 0;
        material.emissiveIntensity = baseIntensity + potionPulse + hintGlow * hintBoost + hitFlare
          + (frenzyRemaining > 0 ? frenzyPulse * 0.42 : 0);
      }
      const ringPulse = centerMissionHint && hintPulse ? 0.82 : centerMissionHint ? 0.2 : 0.38;
      waterRing.scale.setScalar(centerJumpActive ? 1.12 : 0.92 + ((frameCount % 60) / 60) * 0.16);
      waterRingMat.opacity = centerJumpActive ? 0.88
        : frenzyRemaining > 0 ? 0.55 + (Math.sin(frameCount * 0.42) + 1) * 0.16
          : ringPulse;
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
    updateMessageBandLayout();
    renderHyperspaceFlash();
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
    // Tuned launch velocity so the ball clears the top arch and enters the back playfield.
    sb.vy = -(19.6 + power * 1.9);
    sb.vx = -0.35 - Math.random() * 0.3;
    if (ballSaveArmed) {
      ballSaveTimer = 60 * 10;
      ballSaveArmed = false;
    }
    sound.plunger(power);
    plungerCharge = 0;
    setCallout(`BALL IN PLAY — ${activeTheme.shotLabels.leftLoop}, ${activeTheme.shotLabels.rightSpiral}, ${activeTheme.shotLabels.cabin}!`);
  }

  function nudgeTable() {
    if (gameOver || tilted) return;
    triggerCameraShake(0.12, 14);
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
    if (matchPlaying && matchGameRecorded) return;
    while (balls.length > 0) removeBallAt(0);
    plungerCharging = false;
    plungerCharge = 0;
    ballSaveTimer = 0;
    ballSaveArmed = true;
    autoLaunchTimer = 0;
    score = 0;
    dailyResultShown = false;
    dailyResultCardEl?.classList.add("hidden");
    dailyLinkBox?.classList.add("hidden");
    ballNum = 1;
    multiplier = 1;
    loopsRidden = 0;
    fishCaught = 0;
    cabinLocks = 0;
    cabinLock.holdBall = null;
    cabinLock.holdTimer = 0;
    cabinMissionIntro = null;
    cabinMissionIntroSprite.visible = false;
    cabinMissionIntroSprite.material.opacity = 0;
    cabinSmokeParticles.forEach((particle) => {
      particle.active = false;
      particle.sprite.visible = false;
      particle.sprite.material.opacity = 0;
    });
    bankLevels.left = 1;
    bankLevels.right = 1;
    bumperLevel = 0;
    bumperHits = 0;
    spinnerLevel = 0;
    spinnerTotal = 0;
    missionReady = false;
    missionCursor = 0;
    activeMission = null;
    missionRemaining = 0;
    completedMissions.clear();
    bumpers.forEach((bumper, index) => {
      bumper.color = bumper.baseColor;
      bumper.hex = `#${bumper.color.toString(16).padStart(6, "0")}`;
    });
    updateBumperPalette();
    updateSpinnerPalette();
    gameOver = false;
    tilted = false;
    tiltWarnings = 0;
    strobeTimer = 0;
    finalModeActive = false;
    finalModeTriggered = false;
    finalModeRemaining = 0;
    finalModeShotIndex = 0;
    finalModeJackpot = 250000;
    frenzyRemaining = 0;
    frenzyLabel = "FRENZY";
    frenzyStartsTotal = 0;
    extraBalls = 0;
    rolloverSetsCompleted = 0;
    rolloverHitCounts.fill(0);
    extraBallAwardedBallIds.clear();
    hyperspaceFlashFrames = 0;
    rollovers.forEach((rollover) => { rollover.cooldown = 0; rollover.lit = false; });
    centerHitCounts.clear();
    frenzyTriggeredBallIds.clear();
    shakeTimer = 0;
    shakeDuration = 1;
    shakeStrength = 0;
    slowMotionRemainingMs = 0;
    slowMotionFlashRemainingMs = 0;
    if (slowMotionVignetteEl) {
      slowMotionVignetteEl.classList.remove("active", "flash");
      slowMotionVignetteEl.style.opacity = "0";
    }
    puzzles.deerStep = 0; puzzles.deerBeaten = false;
    puzzles.elkComboTimer = 0; puzzles.elkBeaten = false;
    puzzles.bearHits = 0; puzzles.bearBeaten = false;
    puzzles.fishStep = 0; puzzles.fishBeaten = false;
    puzzles.grandActive = false; puzzles.grandTimer = 0; puzzles.grandBeaten = false;
    deerTargets.forEach((t) => { t.hit = false; t.flash = 0; });
    rightTargets.forEach((t) => { t.hit = false; t.flash = 0; });
    bumpers.forEach((bumper) => { bumper.flash = 0; });
    rollovers.forEach((r) => (r.lit = false));
    gameoverOverlay.classList.add("hidden");
    tiltOverlay.classList.add("hidden");
    hideDrainBanner();
    clearAwardQueue();
    if (challengeLinkBox) challengeLinkBox.classList.add("hidden");
    refreshPlayfieldTexture();
    spawnBall();
    setCallout(incomingChallenge === null
      ? activeTheme.callouts.newGame
      : `${challengerName} challenges you: beat ${incomingChallenge.toLocaleString()}!`);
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
    playerFitCache = null;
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

  function setFlipperPressed(side, pressed) {
    if (side !== "left" && side !== "right") return false;
    if (pressed && !keys[side]) {
      sound.flipper();
      rotateRolloverLanes(side);
    }
    keys[side] = pressed;
    return true;
  }

  // Keyboard controls (Modern Laptop)
  window.addEventListener("keydown", (e) => {
    if (passwordGateActive || e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === "z" || k === "arrowleft" || e.code === "ShiftLeft") {
      setFlipperPressed("left", true);
    } else if (k === "/" || k === "arrowright" || e.code === "ShiftRight") {
      setFlipperPressed("right", true);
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
    if (passwordGateActive) return;
    const k = e.key.toLowerCase();
    if (k === "z" || k === "arrowleft" || e.code === "ShiftLeft") setFlipperPressed("left", false);
    else if (k === "/" || k === "arrowright" || e.code === "ShiftRight") setFlipperPressed("right", false);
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
    setFlipperPressed("left", l);
    setFlipperPressed("right", r);
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (passwordGateActive) return;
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
      if (passwordGateActive) return;
      plungerCharging = true;
    });
    const endLaunch = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!passwordGateActive && plungerCharging) releasePlunger();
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
  const howToPlayBtn = document.getElementById("howto-play");
  const howToProgressBtn = document.getElementById("howto-progress");
  if (pBtn) pBtn.addEventListener("click", showHowTo);
  if (howToPlayBtn) howToPlayBtn.addEventListener("click", dismissHowTo);
  if (howToProgressBtn && sidePanel) {
    howToProgressBtn.addEventListener("click", () => {
      dismissHowTo();
      sidePanel.classList.add("drawer-open");
    });
  }
  if (closePBtn && sidePanel) closePBtn.addEventListener("click", () => sidePanel.classList.remove("drawer-open"));

  function selectTheme(themeId) {
    if (passwordGateActive || !validThemeId(themeId)) return;
    if (matchSetupMode) {
      createFriendMatch(themeId);
      return;
    }
    if (activeMatchState) return;
    localStorage.setItem("bsh-theme", themeId);
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.delete("challenge");
    nextUrl.searchParams.delete("from");
    nextUrl.searchParams.delete("daily");
    nextUrl.searchParams.delete("m");
    nextUrl.searchParams.delete("c");
    nextUrl.searchParams.delete("theme");
    nextUrl.searchParams.set("play", "1");
    window.location.assign(nextUrl.toString());
  }

  function startDailyChallenge(seed = getLocalDateSeed()) {
    if (passwordGateActive) return;
    const challenge = getDailyChallenge(seed);
    localStorage.setItem("bsh-theme", challenge.themeId);
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.delete("challenge");
    nextUrl.searchParams.delete("from");
    nextUrl.searchParams.delete("m");
    nextUrl.searchParams.delete("c");
    nextUrl.searchParams.set("daily", challenge.seed);
    nextUrl.searchParams.set("theme", challenge.themeId);
    nextUrl.searchParams.set("play", "1");
    window.location.assign(nextUrl.toString());
  }

  if (passwordGateFormEl && passwordGateInputEl) {
    passwordGateFormEl.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!passwordGateActive) return;
      passwordGateErrorEl.textContent = "";
      try {
        const normalized = passwordGateInputEl.value.trim().toLowerCase();
        const digest = await window.crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(normalized),
        );
        const hash = [...new Uint8Array(digest)]
          .map((byte) => byte.toString(16).padStart(2, "0"))
          .join("");
        if (hash === "27a0f645e20497a65f997aef769b2c72324d983a92faac73e9cd467173466641") {
          localStorage.setItem("bsh-unlocked", "1");
          passwordGateActive = false;
          passwordGateEl.classList.add("hidden");
          passwordGateInputEl.value = "";
          handleIncomingMatch();
          return;
        }
        passwordGateErrorEl.textContent = "Wrong password";
        passwordGateInputEl.value = "";
        passwordGateCardEl?.classList.remove("shake");
        void passwordGateCardEl?.offsetWidth;
        passwordGateCardEl?.classList.add("shake");
      } catch {
        passwordGateErrorEl.textContent = "Password verification unavailable";
        passwordGateInputEl.value = "";
      }
    });
    passwordGateInputEl.addEventListener("input", () => {
      passwordGateErrorEl.textContent = "";
    });
  }

  const themeButton = document.getElementById("btn-theme");
  if (themeButton && themePickerEl) {
    themeButton.addEventListener("click", () => themePickerEl.classList.remove("hidden"));
  }
  playFriendButtonEl?.addEventListener("click", () => {
    matchSetupMode = true;
    matchSetupHintEl?.classList.remove("hidden");
    matchSetupCancelEl?.classList.remove("hidden");
    myGamesListEl?.classList.add("hidden");
  });
  matchSetupCancelEl?.addEventListener("click", () => {
    matchSetupMode = false;
    matchSetupHintEl?.classList.add("hidden");
    matchSetupCancelEl?.classList.add("hidden");
  });
  myGamesButtonEl?.addEventListener("click", () => {
    if (!myGamesListEl) return;
    const willOpen = myGamesListEl.classList.contains("hidden");
    if (willOpen) renderMatchInbox();
    myGamesListEl.classList.toggle("hidden", !willOpen);
  });
  matchResendButtonEl?.addEventListener("click", () => {
    if (!activeMatchState) return;
    window.BigSkyMatch.share(
      activeMatchState,
      `${getPlayerName()} is waiting for your turn on ${window.BigSkyMatch.GAMES.pinball.title}.`,
      matchLobbyLinkBoxEl,
    );
  });
  matchLobbySmsButtonEl?.addEventListener("click", () => sendMatchBySms());
  matchLobbyOwnGameEl?.addEventListener("click", () => {
    matchLobbyEl?.classList.add("hidden");
    matchSetupMode = true;
    matchSetupHintEl?.classList.remove("hidden");
    matchSetupCancelEl?.classList.remove("hidden");
    themePickerEl?.classList.remove("hidden");
  });
  document.getElementById("daily-open")?.addEventListener("click", () => startDailyChallenge());
  document.getElementById("daily-choice")?.addEventListener("click", () => startDailyChallenge());
  document.getElementById("daily-share-btn")?.addEventListener("click", () => shareChallenge(true));
  document.getElementById("daily-dismiss-btn")?.addEventListener("click", () => {
    dailyResultCardEl?.classList.add("hidden");
  });
  document.querySelectorAll("[data-theme-select]").forEach((button) => {
    button.addEventListener("click", () => selectTheme(button.dataset.themeSelect));
  });
  if (showThemePickerOnLoad && themePickerEl) themePickerEl.classList.remove("hidden");

  const challengeButton = document.getElementById("challenge-btn");
  if (challengeButton) {
    challengeButton.addEventListener("click", () => {
      if (matchPlaying) shareMatchTurn();
      else shareChallenge(dailyMode);
    });
  }
  matchSmsButtonEl?.addEventListener("click", () => sendMatchBySms());

  // =========================================================================
  // MAIN 60FPS ANIMATION LOOP
  // =========================================================================
  window.__bigSky = {
    get balls() { return balls; },
    get ballNum() { return ballNum; },
    get totalBalls() { return totalBallCount(); },
    get extraBalls() { return extraBalls; },
    get ballSaveArmed() { return ballSaveArmed; },
    get ballSaveTimer() { return ballSaveTimer; },
    get autoLaunchTimer() { return autoLaunchTimer; },
    get score() { return score; },
    get rolloverLights() { return rollovers.map((rollover) => rollover.lit); },
    get rolloverSetsCompleted() { return rolloverSetsCompleted; },
    get rolloverHitCounts() { return rolloverHitCounts.slice(); },
    get hyperspaceFlashFrames() { return hyperspaceFlashFrames; },
    get gameOver() { return gameOver; },
    get theme() { return activeThemeId; },
    get matchState() { return activeMatchState; },
    get matchPlaying() { return matchPlaying; },
    get bankLevels() { return { ...bankLevels }; },
    get targetBanks() {
      return {
        left: deerTargets.map((target) => target.hit),
        right: rightTargets.map((target) => target.hit),
      };
    },
    get targetColors() {
      return {
        left: deerTargets.map((target) => targetMeshes.find((item) => item.target === target)?.mat.color.getHex()),
        right: rightTargets.map((target) => targetMeshes.find((item) => item.target === target)?.mat.color.getHex()),
      };
    },
    get themePalette() { return [...activeTheme.palette]; },
    get bumperColors() { return bumpers.map((bumper) => bumper.color); },
    get bumperLevel() { return bumperLevel; },
    get bumperHits() { return bumperHits; },
    get spinnerLevel() { return spinnerLevel; },
    get spinnerTotal() { return spinnerTotal; },
    get missionReady() { return missionReady; },
    get mission() {
      return activeMission ? {
        id: activeMission.id,
        title: activeMission.title,
        stage: activeMission.stage,
        progress: activeMission.progress,
        required: activeMission.required,
        remaining: missionRemaining,
        shot: activeMission.shot,
      } : null;
    },
    get slowMotionRemainingMs() { return slowMotionRemainingMs; },
    get cameraShakeState() { return { remaining: shakeTimer, strength: shakeStrength }; },
    get finalMode() {
      return {
        active: finalModeActive,
        name: activeTheme.finalModeName,
        remaining: finalModeRemaining,
        nextShot: finalModeShots[finalModeShotIndex],
        jackpot: finalModeJackpot,
      };
    },
    get frenzyRemaining() { return frenzyRemaining; },
    get frenzyLabel() { return frenzyLabel; },
    get frenzyStartsTotal() { return frenzyStartsTotal; },
    get centerHitsOnActiveBall() { return balls[0] ? (centerHitCounts.get(balls[0].id) || 0) : 0; },
    get dailyChallenge() {
      return dailyChallenge
        ? {
          ...dailyChallenge,
          progress: Math.min(dailyChallenge.target, getDailyProgress()),
          best: dailyBestRecord,
        }
        : null;
    },
    get missionsCompleted() { return [...completedMissions]; },
    challenge: { score: incomingChallenge, name: challengerName },
    parseChallenge(raw, from = "FRIEND") {
      return { score: parseChallengeScore(raw), name: safeChallengeName(from) };
    },
    stepPhysics,
    releasePlunger,
    setCharge(v) { plungerCharge = v; },
    flippers,
    test: {
      audioStatus() { return sound.getStatus(); },
      reset: resetGame,
      syncScene: sync3DScene,
      startSlowMotion() { return startSlowMotion(900); },
      startFinalWizardMode,
      recordFinalModeShot,
      hitCenterTarget() { return recordCenterTargetHit(balls[0]); },
      hitRollover(index, ballIndex = 0) {
        return hitRollover(balls[ballIndex], index, true);
      },
      pressFlipper(side) {
        const wasPressed = keys[side];
        const accepted = setFlipperPressed(side, true);
        setFlipperPressed(side, false);
        return accepted && !wasPressed;
      },
      completeRollovers(ballIndex = 0) {
        for (let index = 0; index < rollovers.length; index++) hitRollover(balls[ballIndex], index, true);
        return rolloverSetsCompleted;
      },
      startFrenzy(durationSeconds = 20, label = "FRENZY") {
        startFrenzy(durationSeconds, label);
        return frenzyRemaining;
      },
      awardExtraBall(ballIndex = 0) {
        return awardExtraBall(balls[ballIndex]);
      },
      completeDailyGoal() {
        if (!dailyChallenge) return false;
        if (dailyChallenge.kind === "score") {
          score = Math.max(score, dailyChallenge.target);
        } else if (dailyChallenge.kind === "missions") {
          activeTheme.missions.slice(0, dailyChallenge.target).forEach((mission) => completedMissions.add(mission.id));
        } else {
          frenzyStartsTotal = Math.max(frenzyStartsTotal, dailyChallenge.target);
        }
        updateHUD();
        return true;
      },
      triggerCameraShake() {
        triggerCameraShake(0.12, 18);
        return { remaining: shakeTimer, strength: shakeStrength };
      },
      setBallPosition(x, y) {
        const ball = balls[0];
        if (!ball) return false;
        ball.inShooter = false;
        ball.rampMode = null;
        ball.x = x;
        ball.y = y;
        ball.vx = 0;
        ball.vy = 0;
        return true;
      },
      hitTarget(side, index) {
        const targets = side === "left" ? deerTargets : rightTargets;
        const target = targets[index];
        if (!target) return false;
        hitBankTarget(side, target);
        return true;
      },
      hitBumper(index) {
        const bumper = bumpers[index];
        if (!bumper) return false;
        bumper.flash = 0;
        recordBumperHit(bumper);
        return true;
      },
      spinnerSpin(amount = 1) {
        for (let spin = 0; spin < amount; spin++) recordSpinnerSpin();
      },
      completeBank(side) {
        const targets = side === "left" ? deerTargets : rightTargets;
        targets.forEach((target) => { target.hit = true; });
        completeTargetBank(side);
      },
      forceFlyover() {
        startBackglassFlyover();
        backglassFlyoverFrame = 180;
        return true;
      },
      flyoverState() {
        return {
          frame: backglassFlyoverFrame,
          visible: backglassFlyoverSprite.visible,
          opacity: backglassFlyoverSprite.material.opacity,
          x: backglassFlyoverSprite.position.x,
          y: backglassFlyoverSprite.position.y,
        };
      },
      viewportBounds() {
        camera.updateMatrixWorld(true);
        const project = (x, y, z) => {
          const point = new THREE.Vector3(x, y, z).project(camera);
          return {
            x: (point.x + 1) * window.innerWidth / 2,
            y: (1 - point.y) * window.innerHeight / 2,
          };
        };
        const backglassTop = project(0, 10.8, -H * SCALE / 2 - 2.6);
        const apron = project(0, 0.9, H * SCALE / 2 + 1.3);
        const playfieldLeft = project(-W * SCALE / 2, 0.9, H * SCALE / 2 + 1.3);
        const playfieldRight = project(W * SCALE / 2, 0.9, H * SCALE / 2 + 1.3);
        return {
          backglassTop: backglassTop.y,
          apron: apron.y,
          tableHeight: apron.y - backglassTop.y,
          playfieldLeft: playfieldLeft.x,
          playfieldRight: playfieldRight.x,
          playfieldWidth: playfieldRight.x - playfieldLeft.x,
        };
      },
      showDrainBanner,
      messageBounds() {
        const awardRect = awardStackEl?.getBoundingClientRect();
        const drainRect = drainBannerEl?.getBoundingClientRect();
        return {
          playfieldTop: lastProjectedPlayfieldTop,
          awardBottom: activeAwardRecord ? awardRect.bottom : null,
          drainBottom: drainBannerEl?.classList.contains("visible") ? drainRect.bottom : null,
          queuedAwards: awardQueue.length,
          visibleToasts: activeAwardToasts.size,
        };
      },
      enterCabin() {
        const ball = balls.find((item) => !item.inShooter) || balls[0];
        if (!ball) return false;
        enterCabin(ball);
        return true;
      },
      missionEvent(event, amount = 1) { recordMissionProgress(event, amount); },
      missionShot(shot) { recordMissionShot(shot); },
      startCenterHit() {
        fishingSpot.cooldown = 36;
        fishingSpot.splashTimer = 34;
        fishingSpot.jumpTimer = 58;
        spawnSparks(fishingSpot.x, fishingSpot.y, centerAccent, 14, 14);
        return true;
      },
      focusTrout() {
        if (activeThemeId !== "fishing" || !troutGroup) return false;
        const target = troutGroup.getWorldPosition(new THREE.Vector3());
        target.y += 0.24;
        cameraTestView = {
          position: target.clone().add(new THREE.Vector3(0, 0.85, 2.45)),
          target,
        };
        return true;
      },
      focusFishingLabel() {
        if (activeThemeId !== "fishing" || !troutGroup || !bobberGroup) return false;
        troutGroup.visible = false;
        bobberGroup.visible = false;
        waterRing.visible = false;
        const target = centerRoot.getWorldPosition(new THREE.Vector3());
        target.y = 0.03;
        camera.up.set(0, 0, -1);
        cameraTestView = {
          position: target.clone().add(new THREE.Vector3(0, 8, 0)),
          target,
        };
        return true;
      },
      focusSquirrel(distance = 2.25) {
        if (activeThemeId !== "hunting" || !squirrelGroup) return false;
        const target = squirrelGroup.getWorldPosition(new THREE.Vector3());
        target.x -= 0.18;
        target.y += 0.5;
        cameraTestView = {
          position: target.clone().add(new THREE.Vector3(0, 0.25, distance)),
          target,
        };
        return true;
      },
      resetTestCamera() {
        cameraTestView = null;
        camera.up.set(0, 1, 0);
        if (troutGroup) troutGroup.visible = true;
        if (bobberGroup) bobberGroup.visible = true;
        waterRing.visible = true;
      },
      expireMission() {
        if (!activeMission) return false;
        missionRemaining = 1;
        stepPhysics();
        return activeMission === null;
      },
      drainReset() { endMissionOnDrain(); },
      openGameOver(testScore = score) {
        score = testScore;
        gameOver = true;
        showGameOver();
      },
      renderChallengeName(name) {
        const safeName = safeChallengeName(name);
        setCallout(`${safeName} challenges you!`);
        return safeName;
      },
    },
  };

  resetGame();
  showHowToIfFirstVisit();
  if (incomingMatchState && !passwordGateActive) handleIncomingMatch();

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
    const slowMotionActive = slowMotionRemainingMs > 0 && !isBallNearFlipper();
    accumulator += elapsed * (slowMotionActive ? 0.35 : 1);
    slowMotionRemainingMs = Math.max(0, slowMotionRemainingMs - elapsed);
    slowMotionFlashRemainingMs = Math.max(0, slowMotionFlashRemainingMs - elapsed);
    if (slowMotionVignetteEl) {
      const vignetteOpacity = slowMotionActive
        ? Math.min(0.48, 0.48 * slowMotionRemainingMs / slowMotionDurationMs)
        : 0;
      slowMotionVignetteEl.style.opacity = String(vignetteOpacity);
      slowMotionVignetteEl.classList.toggle("active", slowMotionActive);
      slowMotionVignetteEl.classList.toggle("flash", slowMotionFlashRemainingMs > 0);
    }
    let steps = 0;
    while (accumulator >= FIXED_STEP_MS && steps < MAX_FRAME_STEPS) {
      if (!passwordGateActive) stepPhysics();
      accumulator -= FIXED_STEP_MS;
      steps++;
    }
    if (steps === MAX_FRAME_STEPS && accumulator >= FIXED_STEP_MS) accumulator = 0;
    sync3DScene();
    renderer.render(scene, camera);
  }
  animate();
})();
