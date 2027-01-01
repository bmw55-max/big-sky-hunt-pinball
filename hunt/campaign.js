// Every objective has a guaranteed encounter on this route. Other trails
// still draw their wildlife from the local habitat.
export const CHAPTERS = [
  { title: "Bitterroot Valley", trophy: "buck", scenes: ["valley", "aspen", "canyon"] },
  { title: "Missouri Breaks", trophy: "pronghorn", scenes: ["valley", "prairie", "flats"] },
  { title: "Swan Lake", trophy: "moose", scenes: ["pines", "river", "marsh"] },
  { title: "Logan Pass", trophy: "ram", scenes: ["canyon", "summit", "pass"] },
  { title: "Cedar Canyon", trophy: "cougar", scenes: ["aspen", "pines", "timber"] },
  { title: "Sentinel Ridge", trophy: "elk", scenes: ["flats", "pass", "ridge"] },
];

const SMALL_CHAPTERS = [
  { title: "Bitterroot Orchard", trophy: "rabbit", scenes: ["orchard", "hollow", "sage"] },
  { title: "Gallatin Fields", trophy: "pheasant", scenes: ["orchard", "sage", "barley"] },
  { title: "Ross Creek Cedars", trophy: "squirrel", scenes: ["orchard", "spruce", "hollow"] },
  { title: "Whitefish Pines", trophy: "hare", scenes: ["hollow", "creek", "spruce"] },
  { title: "Stillwater Bend", trophy: "duck", scenes: ["barley", "slough", "creek"] },
  { title: "Aspen Park", trophy: "grouse", scenes: ["sage", "hollow", "quaking"] },
];

export function chaptersFor(small) {
  return small ? SMALL_CHAPTERS : CHAPTERS;
}

const common = { name: "Common", price: 40, pace: 1, vitalScale: 1 };
const uncommon = { name: "Uncommon", price: 80, pace: 1.16, vitalScale: 0.94 };
const rare = { name: "Rare", price: 150, pace: 1.32, vitalScale: 0.88 };
const trophy = { name: "Trophy", price: 260, pace: 1.5, vitalScale: 0.8 };

export const RARITY = {
  buck: common, mule: common, coyote: common,
  pronghorn: uncommon, moose: uncommon, goat: uncommon,
  bison: rare, wolf: rare, bear: rare, ram: rare,
  cougar: trophy, elk: trophy,
  rabbit: common, partridge: common,
  pheasant: uncommon, squirrel: uncommon,
  hare: rare, duck: rare, grouse: trophy,
};

const HIDES = {
  heart: { grade: "Pristine", value: 1 },
  lungs: { grade: "Clean", value: 0.75 },
  head: { grade: "Marked", value: 0.5 },
};

export const GEAR = {
  rifle: {
    name: "Trail rifle", price: 0, zoom: 2.8,
    description: "All-round rifle with a 2.8× scope.",
  },
  recurve: {
    name: "Recurve bow", price: 100, requires: ["buck", "rabbit"],
    draw: 0.8, zoom: 1.6, flight: 1, wind: 1.25, drop: 1,
    description: "Close stalk. Hold 0.8s to draw. Kills pay 25% more.",
  },
  shotgun: {
    name: "Pump shotgun", price: 280, requires: ["pronghorn", "pheasant"],
    zoom: 2, flight: 0.85, wind: 1.3, drop: 1.6, spread: 1.3,
    description: "Wider scoring zones within 120 yd. More drop at range.",
  },
  m1: {
    name: "M1 Garand", price: 480, requires: ["moose", "squirrel"],
    zoom: 2.4, flight: 0.52, wind: 0.85, drop: 0.8,
    description: "Fastest follow-up shots. Nearly half the flight time.",
  },
  compound: {
    name: "Compound bow", price: 700, requires: ["ram", "hare"],
    draw: 0.55, zoom: 2, flight: 0.78, wind: 0.9, drop: 0.65,
    description: "Close stalk. Hold 0.55s for a flatter arc. Kills pay 25% more.",
  },
  summit: {
    name: "Summit .308", price: 1100, requires: ["cougar", "duck"],
    zoom: 4, flight: 0.7, wind: 0.5, drop: 0.55,
    description: "4× scope and half the wind drift for distant targets.",
  },
};

export const UPGRADES = {
  "4x": { name: "4× Timber scope", price: 80, slot: "scope", zoom: 4,
    description: "Magnify the sight picture on any gun to 4×." },
  "6x": { name: "6× Ridge scope", price: 260, slot: "scope", zoom: 6,
    description: "A tighter view for distant animals. Fits all guns." },
  rest: { name: "Shooting rest", price: 150, slot: "rest",
    description: "Adds 1.5 seconds of steady focus per area with any gun." },
  pin: { name: "Bow stabilizer", price: 130, slot: "bow",
    description: "Draw 0.15s faster with 30% less wind drift on either bow." },
};

// Preserve the other weapon type's attachments when swapping between bow
// and gun. Include only the ones in use in a shared challenge.
export function loadout({ equipped, installed }) {
  const base = GEAR[equipped];
  const parts = installed.filter(id => (UPGRADES[id].slot === "bow") === Boolean(base.draw));
  const weapon = { ...base, code: [equipped, ...parts].join("+") };
  for (const id of parts) {
    const part = UPGRADES[id];
    if (part.zoom) weapon.zoom = part.zoom;
    if (part.slot === "rest") weapon.extraFocus = 1.5;
    if (part.slot === "bow") {
      weapon.draw = Math.round((base.draw - 0.15) * 100) / 100;
      weapon.wind *= 0.7;
    }
  }
  return weapon;
}

export function sharedWeapon(code) {
  const [equipped, ...installed] = code.split("+");
  if (!Object.hasOwn(GEAR, equipped) || installed.some(id => !Object.hasOwn(UPGRADES, id))) return null;
  const slots = new Set(installed.map(id => UPGRADES[id].slot));
  if (slots.size !== installed.length) return null;
  const weapon = loadout({ equipped, installed });
  return weapon.code === code ? weapon : null;
}

export function campaignTarget(target, weapon) {
  const rarity = RARITY[target.sprite];
  // Close the distance on a stalk, keeping each silhouette on its own trail.
  const range = weapon.draw ? Math.round(target.range / (target.small ? 3 : 5)) : target.range;
  const width = weapon.draw ? Math.min(target.width * 1.2, 182 - 32 * target.layer) : target.width;
  const spread = range <= 120 ? weapon.spread ?? 1 : 1;
  return {
    ...target, range, width, rarity, weapon,
    pace: (target.pace ?? 1) * rarity.pace,
    vitalScale: rarity.vitalScale * spread,
  };
}

export function hideValue(target, zone) {
  const hide = HIDES[zone];
  if (!hide) return { grade: "", cash: 0 };
  const value = RARITY[target.sprite].price * hide.value;
  return { grade: hide.grade, cash: Math.round(value * (target.weapon?.draw ? 1.25 : 1)) };
}

export function money(amount) {
  return "$" + amount.toLocaleString("en-US");
}

const saveKey = "ridgeline-campaign-v1";
let sessionSave;

function chapterCount(count, chapters) {
  return Number.isInteger(count) ? Math.max(0, Math.min(count, chapters.length)) : 0;
}

// Read immediately before each change so returning to a second tab doesn't
// replace newer purchases. The balance and inventory share one save.
export function progress() {
  if (sessionSave) return sessionSave;
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(saveKey));
  } catch {
    // The session can still be played with unavailable or damaged storage.
  }
  const owned = new Set(["rifle"]);
  if (Array.isArray(saved?.owned)) {
    for (const id of saved.owned) {
      if (typeof id === "string" && (Object.hasOwn(GEAR, id) || Object.hasOwn(UPGRADES, id))) owned.add(id);
    }
  }
  const installed = new Map();
  if (Array.isArray(saved?.installed)) {
    for (const id of saved.installed) {
      if (owned.has(id) && Object.hasOwn(UPGRADES, id)) installed.set(UPGRADES[id].slot, id);
    }
  }
  const trophies = Array.isArray(saved?.trophies)
    ? saved.trophies.filter(id => Object.hasOwn(RARITY, id)) : [];
  return {
    cash: Number.isSafeInteger(saved?.cash) && saved.cash > 0 ? saved.cash : 0,
    completed: chapterCount(saved?.completed, CHAPTERS),
    smallCompleted: chapterCount(saved?.smallCompleted, SMALL_CHAPTERS),
    owned: [...owned],
    equipped: owned.has(saved?.equipped) && Object.hasOwn(GEAR, saved.equipped) ? saved.equipped : "rifle",
    installed: [...installed.values()],
    trophies,
  };
}

function save(profile) {
  try {
    localStorage.setItem(saveKey, JSON.stringify(profile));
    sessionSave = null;
  } catch {
    sessionSave = profile;
  }
}

export function sessionOnly() {
  return Boolean(sessionSave);
}

export function sellHide(target, zone) {
  const hide = hideValue(target, zone);
  if (!hide.cash) return hide;
  const profile = progress();
  profile.cash += hide.cash;
  if (!profile.trophies.includes(target.sprite)) profile.trophies.push(target.sprite);
  save(profile);
  return hide;
}

export function finishChapter(chapter, small) {
  const profile = progress();
  const key = small ? "smallCompleted" : "completed";
  if (chapter !== profile[key] || chapter >= chaptersFor(small).length) return;
  profile[key]++;
  save(profile);
}

export function unlocked(item, profile) {
  return !item.requires || item.requires.some(id => profile.trophies.includes(id));
}

export function equip(id, remove = false) {
  if (!Object.hasOwn(GEAR, id) && !Object.hasOwn(UPGRADES, id)) return false;
  const profile = progress();
  const item = GEAR[id] ?? UPGRADES[id];
  if (!profile.owned.includes(id)) {
    if (remove || profile.cash < item.price) return false;
    if (!unlocked(item, profile)) return false;
    profile.cash -= item.price;
    profile.owned.push(id);
  }
  if (item.slot) {
    profile.installed = profile.installed.filter(part => UPGRADES[part].slot !== item.slot);
    if (!remove) profile.installed.push(id);
  } else {
    profile.equipped = id;
  }
  save(profile);
  return true;
}
