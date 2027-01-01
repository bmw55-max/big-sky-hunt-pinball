import { HABITATS, elevation } from "./terrain.js";
import { CHAPTERS, RARITY, campaignTarget } from "./campaign.js";

export const FOCUS_SECONDS = 2;
export const ART_WIDTH = 900;
export const WALK_STRIDE = 0.34;
export const AREAS_PER_HUNT = 8;
export const AREA_SECONDS = 15;

// Each wildlife atlas has a torso above "cut" and four equal leg strips
// below it. The landing zones and the hip anchors use the original art pixels.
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

function fullRoute(pick, random) {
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
  for (let i = middle.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [middle[i], middle[j]] = [middle[j], middle[i]];
  }

  return ["valley", ...middle, "ridge"];
}

export function courseFor(seed, round = 0, campaign) {
  // Both players use the same seed and round, including the chapter route
  // and equipped weapon when a campaign score is challenged.
  let state = seed + round * 2654435761;
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  const pick = values => values[Math.floor(random() * values.length)];
  const route = campaign ? CHAPTERS[campaign.chapter].scenes : fullRoute(pick, random);
  return route.map((scene, index) => {
    const habitat = HABITATS[scene];
    const progress = index / (route.length - 1);
    const difficulty = campaign ? (campaign.chapter + progress) / CHAPTERS.length : progress;
    const duration = AREA_SECONDS;
    const direction = random() < 0.5 ? -1 : 1;
    const nearRange = 80 + Math.round(54 * difficulty + random() * 12);
    const targets = habitat.trails.map(({ species, heights }, layer) => {
      const depth = layer / (habitat.trails.length - 1);
      // On shared trails favor the more common of the local species.
      const sprite = campaign && species.length > 1 && random() < 0.5
        ? species.reduce((a, b) => RARITY[a].price < RARITY[b].price ? a : b)
        : pick(species);
      const animal = SPECIES.find(entry => entry.sprite === sprite);
      const range = nearRange + Math.round(depth * (74 + random() * 14));
      const size = { bison: 1.1, moose: 1.1, elk: 1.15, coyote: 0.8, wolf: 0.9 }[sprite] ?? 1;
      const target = {
        ...animal, scene, heights, layer, range, duration,
        width: size * 186 / (1 + (range - 70) / 104),
        direction: layer === 1 || scene === "prairie" && layer === 2 ? -direction : direction,
        phase: random() * Math.PI * 2,
        rangeBonus: depth * 200,
        multiplier: sprite === "elk" ? 2 : 1,
      };
      return campaign ? campaignTarget(target, campaign.weapon) : target;
    });
    return {
      scene, targets, duration, location: habitat.location,
      wind: (random() < 0.5 ? -1 : 1) * (3 + 9 * difficulty + random() * 3),
      gust: 0.2 + 0.25 * difficulty,
      phase: random() * Math.PI * 2,
    };
  });
}

// The field, motion and shot all use the same scene coordinates, including
// after an orientation change. The screen camera only scales and translates.
export function poseAt(target, motionTime) {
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
  const stride = travel * span / (target.width * WALK_STRIDE) * 2 * Math.PI + target.phase;
  const bob = 9 * Math.sin(2 * stride) + 3 * Math.sin(motionTime * 2.5);
  const pitch = 0.026 * Math.cos(2 * stride);
  const nod = 0.065 + 0.07 * Math.sin(2 * stride - 0.7) + 0.04 * Math.cos(motionTime * 1.7);
  return { ...trailPose(target, x, direction, stride, bob), pitch, nod };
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
  const bob = (pose.top / pose.scale + target.height) * (1 - sprint) - 26 * sprint * Math.sin(stride);
  const pitch = pose.pitch * (1 - sprint) + 0.055 * sprint * Math.cos(stride);
  const nod = pose.nod * (1 - sprint);
  return { ...trailPose(target, x, pose.direction, stride, bob), sprint, opacity, pitch, nod };
}

export function frameAt(stand, time, { active = stand.targets, motionTime = time, speed = 1, reactions = [] } = {}) {
  const wind = stand.wind * (1 + stand.gust * Math.sin(1.9 * time + stand.phase));
  const poses = stand.targets.map(target => active.includes(target) ? poseAt(target, motionTime) : null);
  const scenery = reactions.map(reaction => reactionAt(reaction, time));
  return { time, motionTime, speed, wind, poses, scenery };
}

export function drift(target, wind) {
  const weapon = target.weapon;
  const bow = weapon?.draw;
  const distance = target.range / (bow ? 28 : 140);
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
  const arrival = poseAt(target, frame.motionTime + frame.speed * offset.flight);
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
  if (point.y < target.antlers) return "miss";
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
