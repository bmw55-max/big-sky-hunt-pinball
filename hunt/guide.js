import { ART_WIDTH, SPECIES, ZONES, scoreMultiplier, speciesFor, zoneAt, zoneLabel } from "./course.js";
import { drawAnimal, loadAnimal, shotEffect } from "./scene.js";
import { hideValue, money } from "./campaign.js";

const ui = id => document.getElementById(id);
const guide = ui("guide");
const picker = ui("guide-animal");
const shotPicker = ui("guide-shot");
const canvas = ui("diagram");
const ctx = canvas.getContext("2d", { willReadFrequently: true });
const colors = {
  heart: [255, 89, 47],
  lungs: [255, 203, 58],
  head: [78, 194, 255],
  body: [220, 228, 223],
  rear: [93, 226, 134],
  leg: [198, 147, 255],
};
const zones = Object.keys(colors);
let view;
let replayFrame;

// Fit the shot and the full silhouette, even when the impact missed the animal.
function framing(target, shot, pose) {
  const flipped = (pose.direction ?? target.direction) === 1;
  const pointOnDiagram = point => ({
    x: flipped ? ART_WIDTH - point.x : point.x,
    y: point.y,
  });
  const impact = shot && pointOnDiagram(shot.local);
  const aim = shot && pointOnDiagram(shot.localAim);
  const left = Math.min(-60, impact?.x ?? 0, aim?.x ?? 0);
  const right = Math.max(ART_WIDTH + 60, impact?.x ?? 0, aim?.x ?? 0);
  const top = Math.min(pose.flight ? -230 : 0, impact?.y ?? 0, aim?.y ?? 0);
  const bottom = Math.max(target.height, impact?.y ?? 0, aim?.y ?? 0);
  const scale = Math.min((canvas.width - 80) / (right - left), (canvas.height - 80) / (bottom - top));
  const x = (canvas.width - (right + left) * scale) / 2;
  const y = (canvas.height - (bottom + top) * scale) / 2;
  const screen = point => point && { x: x + point.x * scale, y: y + point.y * scale };
  return { x, y, flipped, scale, impact: screen(impact), aim: screen(aim) };
}

// Sample the same pose, alpha threshold and scoring function used in the field.
function mapZones(target, animal, pose, frame) {
  const { x, y, flipped, scale } = frame;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (flipped) {
    ctx.translate(ART_WIDTH, 0);
    ctx.scale(-1, 1);
  }
  drawAnimal(ctx, target, pose, animal);
  ctx.restore();
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const labels = new Uint8Array(canvas.width * canvas.height);
  for (let i = 0; i < labels.length; i++) {
    if (image.data[i * 4 + 3] <= 100) continue;
    const localX = (i % canvas.width + 0.5 - x) / scale;
    const point = {
      x: flipped ? ART_WIDTH - localX : localX,
      y: (Math.floor(i / canvas.width) + 0.5 - y) / scale,
    };
    labels[i] = zones.indexOf(zoneAt(target, point, true, pose)) + 1;
  }
  return { image, labels };
}

function markShot(frame, elapsed, hit) {
  // Use CSS-sized marks, independent of the animal's magnification.
  const pixel = canvas.width / 360;
  const point = p => ({ x: p.x / pixel, y: p.y / pixel });
  ctx.save();
  ctx.scale(pixel, pixel);
  shotEffect(ctx, point(frame.aim), point(frame.impact), elapsed, 0.45, 360, 240, hit, Boolean(view.target.weapon?.draw));
  ctx.restore();
}

function highlight(zone, animate = false) {
  cancelAnimationFrame(replayFrame);
  const { target, result, frame, image, labels, multiplier } = view;
  const overlay = new ImageData(new Uint8ClampedArray(image.data), image.width, image.height);
  const selected = zones.indexOf(zone) + 1;
  for (let i = 0; i < labels.length; i++) {
    if (!labels[i]) continue;
    const color = colors[zones[labels[i] - 1]];
    const opacity = labels[i] === selected ? 0.78 : 0.23;
    for (let channel = 0; channel < 3; channel++) {
      const offset = i * 4 + channel;
      overlay.data[offset] += (color[channel] - image.data[offset]) * opacity;
    }
  }
  for (const button of ui("zones").children) {
    button.setAttribute("aria-pressed", String(button.dataset.zone === zone));
  }
  const hit = ZONES[zone];
  const points = (hit.points * multiplier).toLocaleString();
  const outcome = hit.kill ? "Kill" : hit.points ? "Escaped" : "No hit";
  const description = [zoneLabel(target, zone), points + " pts", outcome];
  if (target.rarity && hit.kill && (!result || result.cash !== undefined)) {
    const hide = hideValue(target, zone);
    description.push(hide.grade + " " + money(hide.cash));
  }
  ui("guide-status").textContent = description.join(" · ");
  canvas.setAttribute("aria-label", target.animal + " · " + ui("guide-status").textContent);
  const start = performance.now();
  function draw(now) {
    ctx.putImageData(overlay, 0, 0);
    if (!frame.impact) return;
    const elapsed = animate ? (now - start) / 1000 : 1;
    markShot(frame, elapsed, result.points > 0);
    if (elapsed < 1) replayFrame = requestAnimationFrame(draw);
  }
  draw(start);
}

async function showAnimal(target, result) {
  cancelAnimationFrame(replayFrame);
  const multiplier = target.multiplier ?? scoreMultiplier(target);
  const current = { target, result, multiplier };
  view = current;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ui("guide-status").textContent = "Loading " + target.animal + "…";
  ui("zones").replaceChildren(...zones.map(zone => {
    const button = document.createElement("button");
    button.dataset.zone = zone;
    button.style.setProperty("--zone", "rgb(" + colors[zone].join(",") + ")");
    const amount = document.createElement("strong");
    amount.textContent = (ZONES[zone].points * multiplier).toLocaleString();
    button.append(zoneLabel(target, zone), amount);
    button.onclick = () => highlight(zone);
    button.disabled = true;
    return button;
  }));
  const tips = [];
  if (result?.shot) tips.push("Crosshair = aim. Orange dot = impact.");
  if (multiplier > 1) tips.push(target.animal + " values include ×2.");
  if (result?.zone === "cover") tips.push("Cover blocked your shot at this point.");
  tips.push("Tap the animal or a zone for points before bonuses.");
  ui("guide-hint").textContent = tips.join(" ");
  let animal;
  try {
    animal = await loadAnimal(target);
  } catch {
    if (view === current) ui("guide-status").textContent = "Image unavailable. Reopen to retry.";
    return;
  }
  if (view !== current) return;
  const pose = result?.pose ?? { stride: 0, top: -target.height, scale: 1 };
  const frame = framing(target, result?.shot, pose);
  Object.assign(current, { frame }, mapZones(target, animal, pose, frame));
  for (const button of ui("zones").children) button.disabled = false;
  highlight(result?.zone ?? "heart", !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}

function breakdown(target, result) {
  if (!result.shot) return "Time ran out before you fired.";
  const parts = [ZONES[result.zone].points.toLocaleString() + " base"];
  if (result.rangeBonus) parts.push(result.rangeBonus + " range");
  if (result.bonus) parts.push(result.bonus + " streak");
  const subtotal = parts.join(" + ");
  const total = target.multiplier === 2 ? "(" + subtotal + ") × 2" : subtotal;
  const reward = result.cash ? " · " + result.grade + " +" + money(result.cash) : "";
  return total + " = " + result.points.toLocaleString() + " pts" + reward;
}

function showGuide(reviewing, onClose) {
  picker.hidden = reviewing;
  shotPicker.hidden = !reviewing;
  ui("shot-math").hidden = !reviewing;
  ui("instructions").hidden = reviewing;
  ui("instructions").open = false;
  ui("guide-done").textContent = onClose ? "Continue hunt" : "Done";
  guide.onclose = () => {
    cancelAnimationFrame(replayFrame);
    shotPicker.onchange = null;
    view = null;
    onClose?.();
  };
  guide.showModal();
  guide.scrollTop = 0;
}

export function openGuide(target = SPECIES[0]) {
  const animals = speciesFor(target.small);
  picker.replaceChildren(...animals.map(animal => new Option(animal.animal, animal.sprite)));
  picker.onchange = () => showAnimal(animals[picker.selectedIndex]);
  ui("guide-mode").textContent = target.small ? "Small Game" : "Big Game";
  ui("flush-rule").hidden = !target.small;
  ui("bonus-animal").textContent = target.small ? "ruffed grouse" : "elk";
  ui("guide-heading").textContent = "Shot guide";
  picker.value = target.sprite;
  showGuide(false);
  showAnimal(target);
}

export function reviewShots(shots, onClose) {
  shotPicker.replaceChildren(...shots.map((result, index) => {
    const prefix = result.shot ? "Shot " + (index + 1) + " · " : "";
    return new Option(prefix + result.target.animal + " · " + zoneLabel(result.target, result.zone), index);
  }));
  const lastShot = shots.findLastIndex(result => result.shot);
  shotPicker.selectedIndex = Math.max(0, lastShot);
  shotPicker.onchange = () => {
    const result = shots[shotPicker.selectedIndex];
    const target = result.target;
    ui("guide-mode").textContent = target.animal + " · " + target.range + " yd";
    ui("guide-heading").textContent = zoneLabel(target, result.zone) + " +" + result.points.toLocaleString();
    ui("shot-math").textContent = breakdown(target, result);
    showAnimal(target, result);
  };
  shotPicker.onchange();
  showGuide(true, onClose);
}

canvas.onclick = event => {
  if (!view?.labels) return;
  const bounds = canvas.getBoundingClientRect();
  const x = Math.floor((event.clientX - bounds.left) / bounds.width * canvas.width);
  const y = Math.floor((event.clientY - bounds.top) / bounds.height * canvas.height);
  const id = view.labels[y * canvas.width + x];
  highlight(zones[id - 1] ?? "miss");
};
