// All distances on the shooting lane are fractions of one field width. Keep
// the course and shot simulation independent of screen size and frame rate.
export const FOCUS_SECONDS = 2;
export const ART_WIDTH = 900;

// Each wildlife atlas has a torso above "cut" and four equal leg strips
// below it. The landing zones and the hip anchors use the original art pixels.
export const STANDS = [
  {
    animal: "Whitetail buck", sprite: "buck", location: "Bitterroot Valley", scene: "valley",
    height: 700, cut: 454, hips: [232, 374, 646, 746],
    heart: [336, 371], lungs: [380, 330, 126, 86], head: [112, 193, 104, 64],
  },
  {
    animal: "Pronghorn", sprite: "pronghorn", location: "Missouri Breaks", scene: "flats",
    height: 739, cut: 470, hips: [259, 323, 636, 763],
    heart: [324, 373], lungs: [379, 318, 117, 86], head: [103, 187, 105, 76],
  },
  {
    animal: "Bull moose", sprite: "moose", location: "Swan Lake", scene: "marsh",
    height: 627, cut: 395, hips: [252, 405, 668, 793],
    heart: [367, 306], lungs: [423, 259, 132, 88], head: [131, 202, 120, 69],
  },
  {
    animal: "Bighorn ram", sprite: "ram", location: "Logan Pass", scene: "pass",
    height: 662, cut: 431, hips: [242, 349, 648, 773],
    heart: [315, 331], lungs: [370, 276, 128, 96], head: [100, 147, 98, 64],
  },
  {
    animal: "Mule deer", sprite: "mule", location: "Glacier Pines", scene: "pines",
    height: 725, cut: 478, hips: [275, 381, 646, 752],
    heart: [339, 396], lungs: [395, 347, 117, 89], head: [117, 224, 102, 65],
  },
  {
    animal: "Bull elk", sprite: "elk", location: "Sentinel Ridge", scene: "ridge",
    height: 736, cut: 513, hips: [236, 381, 699, 791],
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
  miss: { label: "Miss", points: 0 },
  timeout: { label: "Got away", points: 0 },
};

export function courseFor(seed, round = 0) {
  // A return link carries the seed and the turn count. Pair up consecutive
  // turns before advancing the generator to the next round.
  let state = seed + round * 2654435761;
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  }

  const order = STANDS.slice();
  // Open on a close whitetail and save the trophy elk for last.
  for (let i = order.length - 2; i > 1; i--) {
    const j = 1 + Math.floor(random() * i);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order.map((stand, i) => {
    const range = 85 + 22 * i + Math.round(random() * 16);
    return {
      ...stand, range,
      duration: [11, 10, 9, 8, 7, 7][i],
      width: 0.59 - (range - 85) * 0.0018 + (stand.sprite === "elk" ? 0.06 : 0),
      direction: random() < 0.5 ? -1 : 1,
      wind: (random() < 0.5 ? -1 : 1) * (3 + 1.8 * i + random() * 3),
      gust: 0.2 + 0.05 * i,
      phase: random() * 2 * Math.PI,
      multiplier: i === order.length - 1 ? 2 : 1,
    };
  });
}

export function poseAt(stand, time) {
  const progress = time / stand.duration;
  const angle = stand.phase + progress * Math.PI * 2;
  // A walking animal slows to look around, then picks up speed again.
  const travel = progress + 0.13 * (Math.sin(angle) - Math.sin(stand.phase));
  const x = stand.direction * (travel - 0.5) * 0.72;
  const stride = travel * 0.72 / (stand.width * 0.52) * 2 * Math.PI;
  const scale = stand.width / ART_WIDTH;
  const bob = 5 * Math.sin(2 * stride) + 2.5 * Math.sin(time * 3);
  const wind = stand.wind * (1 + stand.gust * Math.sin(1.9 * time + stand.phase));
  return { x, top: (bob - stand.height) * scale, scale, stride, wind, time };
}

export function drift(stand, wind) {
  // Exaggerated arcade ballistics. The scope and the projectile use the
  // same wind sample at release. Target movement continues during flight.
  const distance = stand.range / 140;
  return {
    x: wind * 0.0036 * distance ** 1.45,
    y: (stand.scene === "marsh" ? 0.018 : 0.013) * distance ** 2,
    flight: 0.12 * distance,
  };
}

export function planShot(stand, pose, aim) {
  const offset = drift(stand, pose.wind);
  const impact = { x: aim.x + offset.x, y: aim.y + offset.y };
  const arrival = poseAt(stand, pose.time + offset.flight);
  const local = {
    x: ART_WIDTH / 2 - stand.direction * (impact.x - arrival.x) / arrival.scale,
    y: (impact.y - arrival.top) / arrival.scale,
  };
  return { aim, impact, local, arrival, offset };
}

function inside(point, [x, y, rx, ry]) {
  return ((point.x - x) / rx) ** 2 + ((point.y - y) / ry) ** 2 <= 1;
}

export function zoneAt(stand, point, onAnimal) {
  if (!onAnimal) return "miss";
  if (inside(point, [...stand.heart, 53, 48])) return "heart";
  if (inside(point, stand.lungs)) return "lungs";
  if (inside(point, stand.head)) return "head";
  if (point.y < stand.head[1] - 30) return "miss"; // Antlers
  if (point.y >= stand.cut) return "leg";
  if (point.x > 580) return "rear";
  return "body";
}

export function scoreShot(stand, zone, previousStreak) {
  const hit = ZONES[zone];
  const streak = hit.kill ? previousStreak + 1 : 0;
  const bonus = Math.min(3, Math.max(0, streak - 1)) * 100;
  return {
    zone, streak, bonus,
    kill: Boolean(hit.kill),
    points: (hit.points + bonus) * stand.multiplier,
  };
}
