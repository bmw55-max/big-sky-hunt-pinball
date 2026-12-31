import { ART_WIDTH, FOCUS_SECONDS, STANDS, drift, poseAt, zoneAt } from "./course.js";

const TAU = Math.PI * 2;
const amber = "#ff932e";
const images = new Map();

function load(name) {
  if (images.has(name)) return images.get(name);
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = "hunt/art/" + name + ".webp";
  const ready = img.decode().then(() => img).catch(error => {
    images.delete(name);
    throw error;
  });
  images.set(name, ready);
  return ready;
}

export async function loadStand(stand) {
  const [landscape, animal] = await Promise.all([load(stand.scene), load(stand.sprite)]);
  return { landscape, animal };
}

function circle(ctx, x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
}

// Attach each leg to its hip. Shear swings the foot without opening a seam
// along the belly. Stretch to keep the planted hooves on the ground as it bobs.
function drawAnimal(ctx, stand, pose, animal) {
  const { cut, height, hips } = stand;
  const strip = ART_WIDTH / 4;
  const length = height - cut;
  const ground = -pose.top / pose.scale;
  for (let i = 0; i < hips.length; i++) {
    const angle = pose.stride + (i % 2) * Math.PI + (i >= 2 ? 1.1 : 0);
    const swing = -Math.cos(angle) * 75 + (i % 2 ? 14 : -14);
    const lift = Math.max(0, -Math.sin(angle)) * 30;
    ctx.save();
    ctx.translate(hips[i], cut - 1);
    ctx.transform(1, 0, swing / length, (ground - cut - lift + 1) / length, 0, 0);
    ctx.drawImage(animal, i * strip, cut, strip, length, -112, 0, strip, length);
    ctx.restore();
  }
  ctx.drawImage(animal, 0, 0, ART_WIDTH, cut, 0, 0, ART_WIDTH, cut);
}

export async function drawGuide(canvas) {
  const buck = STANDS[0];
  const animal = await load(buck.sprite);
  const ctx = canvas.getContext("2d");
  const pose = poseAt({ ...buck, width: 1, duration: 10, phase: 0, wind: 0, gust: 0 }, 0);
  drawAnimal(ctx, buck, pose, animal);
  for (const [ellipse, color] of [[buck.lungs, "#ffe6aa"], [[...buck.heart, 53, 48], "#ff691c"]]) {
    ctx.beginPath();
    ctx.ellipse(...ellipse, 0, 0, TAU);
    ctx.fillStyle = color + "99";
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 8;
    ctx.stroke();
  }
}

function drawWeather(ctx, scene, pose, w, h) {
  const rain = scene === "marsh";
  const snow = scene === "pines";
  const dust = scene === "flats" || scene === "pass";
  const count = rain ? 180 : snow ? 110 : 45;
  const wrap = (t, size) => ((t % size) + size) % size;
  ctx.save();
  ctx.fillStyle = snow ? "#fff" : "#ffe09a";
  ctx.strokeStyle = "#d4e6f6";
  for (let i = 0; i < count; i++) {
    const depth = 0.3 + (i * 71 % 101) / 102;
    const speed = rain ? 740 : snow ? 59 : dust ? -14 : -23;
    const y = wrap(i * 317.6 + pose.time * depth * speed, h + 20) - 10;
    const x = wrap(i * 167.8 + pose.time * pose.wind * depth * 6 + Math.sin(i + pose.time) * 4, w);
    ctx.globalAlpha = depth * (rain ? 0.29 : snow ? 0.67 : 0.45);
    if (rain) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + pose.wind * 0.35, y + depth * 16);
      ctx.stroke();
    } else {
      circle(ctx, x, y, depth * (snow ? 2.6 : 1.6));
      ctx.fill();
    }
  }
  ctx.restore();
}

function reticle(ctx, x, y, radius, scoped) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = scoped ? "#171910" : "#fff9e8";
  ctx.lineWidth = scoped ? 1.5 : 2;
  ctx.shadowColor = scoped ? "#fff9e8" : "#161609";
  ctx.shadowBlur = 3;
  circle(ctx, 0, 0, scoped ? radius * 0.26 : radius * 0.68);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(0, radius);
    if (scoped) {
      for (let j = 1; j <= 4; j++) {
        const step = j * radius * 0.18;
        ctx.moveTo(-3, step);
        ctx.lineTo(3, step);
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}

function dot(ctx, x, y) {
  circle(ctx, x, y, 4.2);
  ctx.fillStyle = "#ff701b";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#291e0a";
  ctx.stroke();
}

// Place the magnified view away from the finger. Centre the glass on the
// wind-corrected dot so a strong crosswind cannot push it outside the lens.
function scope(ctx, w, h, aim, projected, focus) {
  const radius = Math.min(116, Math.min(w, h) * 0.205);
  const margin = radius + 10;
  const clamp = (value, edge) => Math.max(margin, Math.min(edge - margin, value));
  let x = clamp(aim.x, w);
  let y = aim.y - radius - 60;
  if (y < margin && w > h) {
    x = clamp(aim.x + (aim.x < w / 2 ? 1 : -1) * (radius + 68), w);
    y = clamp(aim.y, h);
  } else if (y < margin) {
    y = clamp(aim.y + radius + 70, h);
  }
  ctx.save();
  circle(ctx, x, y, radius);
  ctx.clip();
  const zoom = 2.1;
  ctx.drawImage(ctx.canvas, x - projected.x * zoom, y - projected.y * zoom, w * zoom, h * zoom);
  const glass = ctx.createRadialGradient(x, y, radius * 0.58, x, y, radius);
  glass.addColorStop(0, "#00151100");
  glass.addColorStop(1, "#081310aa");
  ctx.fillStyle = glass;
  ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
  reticle(ctx, x, y, radius, true);
  dot(ctx, x, y);
  ctx.restore();
  circle(ctx, x, y, radius);
  ctx.strokeStyle = "#101715";
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, radius + 1, -Math.PI / 2, -Math.PI / 2 + TAU * focus / FOCUS_SECONDS);
  ctx.strokeStyle = amber;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function shotEffect(ctx, aim, impact, elapsed, travelTime, w, h, hit) {
  const t = Math.min(1, elapsed / travelTime);
  ctx.save();
  ctx.strokeStyle = "#ffffffc9";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(aim.x, aim.y);
  ctx.lineTo(impact.x, impact.y);
  ctx.stroke();
  ctx.setLineDash([]);
  reticle(ctx, aim.x, aim.y, 15, false);
  if (t < 1) {
    const flash = 1 - t;
    ctx.globalAlpha = flash * 0.22;
    ctx.fillStyle = "#ffefd1";
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 0.9;
    ctx.shadowColor = amber;
    ctx.shadowBlur = 12;
    ctx.strokeStyle = "#ffedb4";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (const step of [Math.max(0, t - 0.18), t]) {
      const x = (1 - step) * w / 2 + aim.x * step + (impact.x - aim.x) * step ** 2;
      const y = (1 - step) * h + impact.y * step;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  } else {
    const pulse = Math.min(1, (elapsed - travelTime) * 2.5);
    ctx.shadowColor = "#10160c";
    ctx.shadowBlur = 4;
    ctx.strokeStyle = hit ? amber : "#fff";
    ctx.lineWidth = 3;
    circle(ctx, impact.x, impact.y, 9);
    ctx.stroke();
    dot(ctx, impact.x, impact.y);
    ctx.globalAlpha = 1 - pulse;
    ctx.strokeStyle = "#fff5ce";
    circle(ctx, impact.x, impact.y, 10 + 42 * pulse);
    ctx.stroke();
  }
  ctx.restore();
}

export class Scene {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    // Only inspect the impact pixel, using the same transforms as the shot.
    const mask = document.createElement("canvas");
    mask.width = mask.height = 1;
    this.mask = mask.getContext("2d", { willReadFrequently: true });
  }

  resize() {
    const { width, height } = this.canvas.getBoundingClientRect();
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(height * ratio);
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.w = width;
    this.h = height;
    this.lane = Math.min(width, height * 1.03);
    this.floor = height * (height > width ? 0.655 : 0.72);
  }

  fromPointer(event) {
    const bounds = this.canvas.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left - this.w / 2) / this.lane,
      y: (event.clientY - bounds.top - this.floor) / this.lane,
    };
  }

  screen(point) {
    return { x: this.w / 2 + point.x * this.lane, y: this.floor + point.y * this.lane };
  }

  resolve(stand, art, shot) {
    const ctx = this.mask;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, 1, 1);
    ctx.translate(0.5 - shot.local.x, 0.5 - shot.local.y);
    drawAnimal(ctx, stand, shot.arrival, art.animal);
    return zoneAt(stand, shot.local, ctx.getImageData(0, 0, 1, 1).data[3] > 100);
  }

  draw(stand, art, pose, sight, shot) {
    const { ctx, w, h, lane, floor } = this;
    const { landscape, animal } = art;
    const scale = Math.max(w / landscape.width, h / landscape.height);
    const bgW = landscape.width * scale;
    const bgH = landscape.height * scale;
    ctx.drawImage(landscape, (w - bgW) / 2, (h - bgH) * 0.53, bgW, bgH);

    ctx.save();
    ctx.translate(w / 2 + pose.x * lane, floor);
    ctx.scale(-stand.direction * lane * pose.scale, lane * pose.scale);
    ctx.save();
    ctx.scale(1, 0.086);
    const shadow = ctx.createRadialGradient(55, 0, 0, 55, 0, 420);
    shadow.addColorStop(0, "#16130d9e");
    shadow.addColorStop(1, "#0c160d00");
    ctx.fillStyle = shadow;
    ctx.fillRect(-370, -420, 850, 840);
    ctx.restore();
    ctx.translate(-ART_WIDTH / 2, pose.top / pose.scale);
    drawAnimal(ctx, stand, pose, animal);
    ctx.restore();
    drawWeather(ctx, stand.scene, pose, w, h);

    if (shot) {
      shotEffect(ctx, this.screen(shot.aim), this.screen(shot.impact), shot.elapsed,
        shot.travelTime, w, h, shot.result.points > 0);
    } else if (sight) {
      const aim = this.screen(sight.aim);
      if (sight.held) {
        const offset = drift(stand, pose.wind);
        const projected = this.screen({ x: sight.aim.x + offset.x, y: sight.aim.y + offset.y });
        scope(ctx, w, h, aim, projected, sight.focus);
        dot(ctx, projected.x, projected.y);
      }
      reticle(ctx, aim.x, aim.y, 24, false);
    }
  }
}
