import { HABITATS, SMALL_HABITATS, elevation } from "./terrain.js";
import { chaptersFor, RARITY, campaignTarget } from "./campaign.js";

export const FOCUS_SECONDS = 2;
export const ART_WIDTH = 900;
export const WALK_STRIDE = 0.34;
export const AREAS_PER_HUNT = 8;
export const AREA_SECONDS = 15;

// Wildlife atlases store the torso above "cut", followed by 225px leg
// strips and, for birds, a wing. Anchors and scoring zones use art pixels.
export const SPECIES = [
  {
    animal: "Whitetail buck", sprite: "buck",
    height: 700, cut: 454, hips: [232, 374, 646, 746], antlers: 163,
    heart: [336, 371], lungs: [380, 330, 126, 86], head: [112, 193, 104, 64],
  },
  {
    animal: "Pronghorn", sprite: "pronghorn",
    height: 739, cut: 470, hips: [259, 323, 636, 763], antlers: 157,
    heart: [324, 373], lungs: [379, 318, 117, 86], head: [103, 187, 105, 76],
  },
  {
    animal: "Bull moose", sprite: "moose",
    height: 627, cut: 395, hips: [252, 405, 668, 793], antlers: 172,
    heart: [367, 306], lungs: [423, 259, 132, 88], head: [131, 202, 120, 69],
  },
  {
    animal: "Bighorn ram", sprite: "ram",
    height: 662, cut: 431, hips: [242, 349, 648, 773], antlers: 117,
    heart: [315, 331], lungs: [370, 276, 128, 96], head: [100, 147, 98, 64],
  },
  {
    animal: "Mule deer", sprite: "mule",
    height: 725, cut: 478, hips: [275, 381, 646, 752], antlers: 194,
    heart: [339, 396], lungs: [395, 347, 117, 89], head: [117, 224, 102, 65],
  },
  {
    animal: "Black bear", sprite: "bear",
    height: 491, cut: 334, hips: [185, 405, 655, 798],
    heart: [348, 233], lungs: [408, 176, 139, 93], head: [88, 151, 90, 68],
  },
  {
    animal: "Plains bison", sprite: "bison",
    height: 562, cut: 399, hips: [265, 433, 731, 843], rear: 630, tail: 850,
    heart: [415, 291], lungs: [478, 214, 142, 103], head: [87, 219, 101, 88],
  },
  {
    animal: "Mountain goat", sprite: "goat",
    height: 638, cut: 425, hips: [251, 386, 652, 783], antlers: 98,
    heart: [323, 326], lungs: [383, 271, 134, 93], head: [71, 171, 84, 78],
  },
  {
    animal: "Coyote", sprite: "coyote",
    height: 529, cut: 352, hips: [216, 338, 594, 711], rear: 514, tail: 735,
    heart: [283, 249, 41, 39], lungs: [332, 202, 98, 70], head: [89, 139, 90, 55],
  },
  {
    animal: "Mountain lion", sprite: "cougar",
    height: 513, cut: 333, hips: [163, 287, 568, 703], rear: 510, tail: 762,
    heart: [282, 278, 46, 42], lungs: [342, 228, 108, 72], head: [69, 171, 82, 65],
  },
  {
    animal: "Gray wolf", sprite: "wolf",
    height: 495, cut: 307, hips: [209, 355, 589, 696], rear: 525, tail: 747,
    heart: [290, 216, 45, 42], lungs: [347, 162, 106, 76], head: [84, 134, 84, 65],
  },
  {
    animal: "Bull elk", sprite: "elk",
    height: 736, cut: 513, hips: [236, 381, 699, 791], antlers: 193,
    heart: [354, 413], lungs: [422, 362, 140, 100], head: [112, 223, 111, 64],
  },
];

export const SMALL_SPECIES = [
  {
    animal: "Ring-necked pheasant", sprite: "pheasant", size: 1.32,
    height: 351, cut: 259, hips: [207, 312], wing: [202, 134, 322], rear: 368, tail: 503,
    heart: [160, 167, 38, 35], lungs: [217, 135, 84, 51], head: [60, 38, 46, 37],
  },
  {
    animal: "Red squirrel", sprite: "squirrel", size: 0.92,
    height: 658, cut: 602, hips: [117, 242, 529, 658], rear: 458, tail: 696, ears: 312,
    heart: [223, 495, 55, 48], lungs: [303, 433, 108, 76], head: [99, 389, 94, 69],
  },
  {
    animal: "Gray partridge", sprite: "partridge", size: 0.96,
    height: 676, cut: 542, hips: [335, 577], wing: [294, 238, 487], rear: 615, tail: 780,
    heart: [231, 332, 63, 60], lungs: [328, 245, 148, 108], head: [127, 61, 93, 63],
  },
  {
    animal: "Mallard duck", sprite: "duck", size: 1.09,
    height: 636, cut: 521, hips: [290, 500], wing: [319, 287, 502], rear: 640, tail: 809,
    heart: [232, 392, 61, 57], lungs: [323, 323, 141, 96], head: [209, 75, 97, 73],
  },
  {
    animal: "Cottontail rabbit", sprite: "rabbit", size: 1,
    height: 641, cut: 492, hips: [198, 797], rear: 532, tail: 798, ears: 127,
    heart: [216, 383, 60, 53], lungs: [309, 321, 142, 95], head: [111, 212, 106, 76],
  },
  {
    animal: "Snowshoe hare", sprite: "hare", size: 1.1,
    height: 601, cut: 421, hips: [234, 765], rear: 526, tail: 727, ears: 95,
    heart: [204, 316, 61, 51], lungs: [307, 247, 142, 104], head: [102, 155, 102, 69],
  },
  {
    animal: "Ruffed grouse", sprite: "grouse", size: 1.06,
    height: 758, cut: 615, hips: [273, 509], wing: [269, 351, 479], rear: 509, tail: 655,
    heart: [192, 433, 61, 57], lungs: [280, 360, 134, 107], head: [109, 120, 89, 65],
  },
].map(animal => ({ ...animal, small: true, pace: 1.22 }));

export function speciesFor(small) {
  return small ? SMALL_SPECIES : SPECIES;
}

export function scoreMultiplier(target) {
  return target.sprite === "elk" || target.sprite === "grouse" ? 2 : 1;
}

export const ZONES = {
  heart: { label: "Heart", points: 1000, kill: true },
  lungs: { label: "Lungs", points: 600, kill: true },
  head: { label: "Head", points: 400, kill: true },
  body: { label: "Body", points: 250 },
  rear: { label: "Hindquarters", points: 100 },
  leg: { label: "Leg", points: 50 },
  cover: { label: "Blocked", points: 0 },
  miss: { label: "Miss", points: 0 },
  timeout: { label: "Got away", points: 0 },
};

export function zoneLabel(target, zone) {
  if (target.wing && zone === "rear") return "Rump";
  if (target.wing && zone === "body") return "Body / wing";
  return ZONES[zone].label;
}

function shuffle(values, random) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

function fullRoute(pick, random, small) {
  if (small) {
    const middle = Object.keys(SMALL_HABITATS).filter(scene => scene !== "orchard" && scene !== "quaking");
    return ["orchard", ...shuffle(middle, random), "quaking"];
  }
  // Include at least one alpine traverse, open range, shoreline and forest.
  const middle = [
    pick(["pass", "summit"]),
    pick(["flats", "prairie"]),
    pick(["marsh", "river"]),
    pick(["timber", "aspen", "pines"]),
  ];
  const pool = Object.keys(HABITATS).filter(scene =>
    scene !== "valley" && scene !== "ridge" && !middle.includes(scene));
  while (middle.length < AREAS_PER_HUNT - 2) {
    middle.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  }
  return ["valley", ...shuffle(middle, random), "ridge"];
}

export function courseFor(seed, round = 0, campaign, small = false) {
  // Both players use the same seed and round, including the chapter route
  // and equipped weapon when a campaign score is challenged.
  let state = seed + round * 2654435761;
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  const pick = values => values[Math.floor(random() * values.length)];
  const chapters = chaptersFor(small);
  const route = campaign ? chapters[campaign.chapter].scenes : fullRoute(pick, random, small);
  const habitats = small ? SMALL_HABITATS : HABITATS;
  return route.map((scene, index) => {
    const habitat = habitats[scene];
    const progress = index / (route.length - 1);
    const difficulty = campaign ? (campaign.chapter + progress) / chapters.length : progress;
    const duration = AREA_SECONDS;
    const direction = random() < 0.5 ? -1 : 1;
    const nearRange = small ? 21 + Math.round(14 * difficulty + random() * 4)
      : 80 + Math.round(54 * difficulty + random() * 12);
    const targets = habitat.trails.map(({ species, heights }, layer) => {
      const depth = layer / (habitat.trails.length - 1);
      // On shared trails favor the more common of the local species.
      const sprite = campaign && species.length > 1 && random() < 0.5
        ? species.reduce((a, b) => RARITY[a].price < RARITY[b].price ? a : b)
        : pick(species);
      const animal = speciesFor(small).find(entry => entry.sprite === sprite);
      const separation = small ? 24 + random() * 8 : 74 + random() * 14;
      const range = nearRange + Math.round(depth * separation);
      const size = { bison: 1.1, moose: 1.1, elk: 1.15, coyote: 0.8, wolf: 0.9 }[sprite] ?? 1;
      const target = {
        ...animal, scene, heights, layer, range, duration,
        width: small ? animal.size * 134 / (1 + (range - 20) / 58) : size * 186 / (1 + (range - 70) / 104),
        direction: layer === 1 || scene === "prairie" && layer === 2 ? -direction : direction,
        phase: random() * Math.PI * 2,
        rangeBonus: depth * 200,
        multiplier: scoreMultiplier(animal),
      };
      return campaign ? campaignTarget(target, campaign.weapon) : target;
    });
    return {
      scene, targets, duration, location: habitat.location, light: habitat.light,
      wind: (random() < 0.5 ? -1 : 1) * (3 + 9 * difficulty + random() * 3),
      gust: 0.2 + 0.25 * difficulty,
      phase: random() * Math.PI * 2,
    };
  });
}

// The field, motion and shot all use the same scene coordinates, including
// after an orientation change. The screen camera only scales and translates.
export function poseAt(target, motionTime, flushAt) {
  const span = 294 - target.width * 0.65;
  const pace = (14 + target.width * 0.11) * (target.pace ?? 1);
  const progress = motionTime * pace / span;
  const phase = progress * Math.PI * 2;
  // Ease into each turn, with an independent cadence for each animal.
  const travel = progress - 0.074 * Math.sin(phase)
    + 0.017 * (Math.sin(phase + target.phase) - Math.sin(target.phase));
  // A spooked animal can traverse the same ledge several times. Reverse its
  // facing at each end so it stays on the visible trail for the whole area.
  const crossing = Math.floor(travel);
  const direction = crossing % 2 ? -target.direction : target.direction;
  const x = 420 + direction * (travel - crossing - 0.5) * span;
  const step = target.small ? (target.wing ? 0.22 : 0.55) : WALK_STRIDE;
  const stride = travel * span / (target.width * step) * 2 * Math.PI + target.phase;
  if (target.small) {
    const pose = trailPose(target, x, direction, stride, 0);
    return smallPose(target, pose, motionTime - flushAt);
  }
  const bob = 9 * Math.sin(2 * stride) + 3 * Math.sin(motionTime * 2.5);
  const pitch = 0.026 * Math.cos(2 * stride);
  const nod = 0.065 + 0.07 * Math.sin(2 * stride - 0.7) + 0.04 * Math.cos(motionTime * 1.7);
  return { ...trailPose(target, x, direction, stride, bob), pitch, nod };
}

// Movement uses the same focus-adjusted time for drawing and shot prediction.
// Birds flush on the first impact. Mammals bound with both feet off the trail.
function smallPose(target, pose, sinceShot) {
  const flight = target.wing && sinceShot > 0 ? Math.min(1, sinceShot / 0.85) : 0;
  const swing = Math.sin(pose.stride);
  const lift = target.wing
    ? flight * (296 + 55 * swing) : Math.max(0, swing) ** 2 * 108;
  const pitch = target.wing ? 0.02 * swing - 0.09 * flight : -0.083 * Math.cos(pose.stride);
  const nod = target.wing ? 0.09 * (1 + swing) * (1 - flight) : 0.05 * swing;
  return { ...pose, top: pose.top - lift * pose.scale, pitch, nod, lift, flight };
}

function trailPose(target, x, direction, stride, bob) {
  const y = elevation(target.heights, x);
  // Average the slope between the feet so the torso eases over changes of grade.
  const half = target.width * 0.23;
  const rise = elevation(target.heights, x + half) - elevation(target.heights, x - half);
  const angle = Math.atan2(rise, 2 * half);
  const scale = target.width / ART_WIDTH;
  return { x, y, angle, direction, top: (bob - target.height) * scale, scale, stride };
}

// Hinge the neck at the shoulder. The art, leg joints, scoring mask and
// replay diagram must all use the same vertical displacement.
export function bodyShift(target, pose, x) {
  const pitch = (pose.pitch ?? 0) + (pose.fold ?? 0) * 0.24;
  return (ART_WIDTH / 2 - x) * pitch + Math.max(0, target.heart[0] - x) * (pose.nod ?? 0);
}

// Scored animals are scenery. Keep the impact pose for review and animate
// a separate copy, independent of focus and subsequent shots.
function reactionAt({ target, pose, kill, start }, time) {
  const elapsed = Math.max(0, time - start);
  if (kill) return { ...pose, fall: Math.min(1, elapsed / 0.38) };

  // Break into a gallop and follow the same hillside past the normal turn.
  const sprint = Math.min(1, elapsed / 0.12);
  const distance = (100 + 2 * target.width) * (elapsed - 0.06 * sprint * (2 - sprint));
  const x = pose.x + pose.direction * distance;
  const opacity = Math.min(1, (280 - Math.abs(x - 420)) / 90);
  if (opacity <= 0) return null;
  const stride = pose.stride + distance / target.width * Math.PI * 2;
  if (target.small) {
    const running = trailPose(target, x, pose.direction, stride, 0);
    return { ...smallPose(target, running, pose.flight * 0.85 + elapsed * 2), sprint, opacity };
  }
  const bob = (pose.top / pose.scale + target.height) * (1 - sprint) - 26 * sprint * Math.sin(stride);
  const pitch = pose.pitch * (1 - sprint) + 0.055 * sprint * Math.cos(stride);
  const nod = pose.nod * (1 - sprint);
  return { ...trailPose(target, x, pose.direction, stride, bob), sprint, opacity, pitch, nod };
}

export function frameAt(stand, time, { active = stand.targets, motionTime = time, speed = 1, reactions = [], flushAt } = {}) {
  const wind = stand.wind * (1 + stand.gust * Math.sin(1.9 * time + stand.phase));
  const poses = stand.targets.map(target => active.includes(target) ? poseAt(target, motionTime, flushAt) : null);
  const scenery = reactions.map(reaction => reactionAt(reaction, time));
  return { time, motionTime, speed, wind, poses, scenery, flushAt };
}

export function drift(target, wind) {
  const weapon = target.weapon;
  const bow = weapon?.draw;
  const normalRange = target.small ? 50 : 140;
  const bowRange = target.small ? 16 : 28;
  const distance = target.range / (bow ? bowRange : normalRange);
  const flight = bow ? 0.23 + 0.23 * distance : 0.1 + 0.12 * distance;
  const drop = target.scene === "marsh" ? 5.8 : 4.2;
  return {
    x: wind * 1.15 * distance ** 1.45 * (weapon?.wind ?? 1),
    y: drop * distance ** 2 * (bow ? 2.4 : 1) * (weapon?.drop ?? 1),
    flight: flight * (weapon?.flight ?? 1),
  };
}

// Invert the rotation and facing used to draw the animal. Review uses these
// same two points, even when the shot was taken on a steep, moving slope.
function onSprite(pose, point) {
  const dx = point.x - pose.x;
  const dy = point.y - pose.y;
  const cos = Math.cos(pose.angle);
  const sin = Math.sin(pose.angle);
  return {
    x: ART_WIDTH / 2 - pose.direction * (dx * cos + dy * sin) / pose.scale,
    y: (dy * cos - dx * sin - pose.top) / pose.scale,
  };
}

export function planShot(target, frame, aim) {
  const offset = drift(target, frame.wind);
  const impact = { x: aim.x + offset.x, y: aim.y + offset.y };
  const arrival = poseAt(target, frame.motionTime + frame.speed * offset.flight, frame.flushAt);
  const local = onSprite(arrival, impact);
  const localAim = onSprite(arrival, aim);
  return { target, aim, impact, local, localAim, arrival, offset };
}

function inside(point, [x, y, rx = 53, ry = 48], scale = 1) {
  return ((point.x - x) / rx) ** 2 + ((point.y - y) / ry) ** 2 <= scale ** 2;
}

export function zoneAt(target, point, onAnimal, pose) {
  if (!onAnimal) return "miss";
  if (pose) point = { x: point.x, y: point.y - bodyShift(target, pose, point.x) };
  if (inside(point, target.heart, target.vitalScale)) return "heart";
  if (inside(point, target.lungs, target.vitalScale)) return "lungs";
  if (inside(point, target.head, target.vitalScale)) return "head";
  if (point.y < (target.antlers ?? target.ears)) return "miss";
  if (target.wing && pose?.flight && point.y < 0) return "body";
  if (point.y >= target.cut) return "leg";
  if (point.x > target.tail) return "miss";
  if (point.x > (target.rear ?? 580)) return "rear";
  return "body";
}

export function scoreShot(target, zone, previousStreak) {
  const hit = ZONES[zone];
  const streak = hit.kill ? previousStreak + 1 : 0;
  const bonus = Math.min(3, Math.max(0, streak - 1)) * 100;
  const rangeBonus = hit.kill ? target.rangeBonus : 0;
  return {
    zone, streak, bonus, rangeBonus,
    kill: Boolean(hit.kill),
    points: (hit.points + bonus + rangeBonus) * target.multiplier,
  };
}
