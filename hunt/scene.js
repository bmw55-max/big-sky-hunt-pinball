import { ART_WIDTH, FOCUS_SECONDS, WALK_STRIDE, bodyShift, planShot, zoneAt } from "./course.js";
import { elevation } from "./terrain.js";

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

export function loadAnimal(target) {
  return load(target.sprite);
}

export async function loadStand(stand) {
  const [landscape, cover, animals, down] = await Promise.all([
    load(stand.scene),
    load(stand.scene + "-cover"),
    Promise.all(stand.targets.map(loadAnimal)),
    Promise.all(stand.targets.map(target => load(target.sprite + "-down"))),
  ]);
  return { landscape, cover, animals, down };
}

// Match the fur to the light falling on each hillside. Keep the original
// alpha and the unlit atlas for hit testing and the anatomy guide.
function lightAnimal(image, light) {
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0);
  const shade = ctx.createLinearGradient(0, 0, 0, image.height);
  shade.addColorStop(0, light + "42");
  shade.addColorStop(0.55, light + "15");
  shade.addColorStop(1, "#0d161852");
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, image.width, image.height);
  return ctx.canvas;
}

function circle(ctx, x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
}

// The first part of each step is planted. Advance the foot by exactly the
// distance the body travels, then lift and flex the joint on the return.
function stepAt(target, pose, index) {
  if (target.small) {
    const phase = pose.stride + (index % 2) * Math.PI;
    if (target.wing) {
      const flight = pose.flight ?? 0;
      const swing = Math.sin(phase);
      return {
        offset: Math.cos(phase) * 53 * (1 - flight) + flight * 127,
        lift: Math.max(0, swing) * 36 * (1 - flight) + flight * (target.height - target.cut) * 0.73,
        bend: -18 * Math.max(0, swing),
      };
    }
    const front = index < target.hips.length / 2;
    const reach = front ? -1 : 1;
    return {
      offset: reach * (43 + 80 * Math.sin(pose.stride)) + 18 * Math.cos(phase),
      lift: Math.max(0, reach * Math.cos(pose.stride)) * 30,
      bend: reach * 15,
    };
  }
  const sprint = pose.sprint ?? 0;
  const phase = (pose.stride / TAU + (index % 2) * 0.5 + (index >= 2 ? 0.25 : 0)) % 1;
  const contact = 0.62 - 0.31 * sprint;
  const reach = ART_WIDTH * (WALK_STRIDE + (1 - WALK_STRIDE) * sprint);
  const swing = Math.max(0, (phase - contact) / (1 - contact));
  const offset = swing ? 0.5 * contact * Math.cos(swing * Math.PI) : phase - contact / 2;
  const flex = Math.sin(swing * Math.PI);
  const fold = pose.fold ?? 0;
  const bend = (index < 2 ? -1 : 1) * (flex * 39 + fold * 72);
  return { offset: offset * reach * (1 - fold), lift: flex * (46 + 32 * sprint) * (1 - fold), bend };
}

function drawWing(ctx, target, pose, image, far) {
  const [x, y, size] = target.wing;
  const spread = Math.sin(2 * pose.stride + (far ? 0.42 : 0));
  ctx.save();
  ctx.translate(x, y + bodyShift(target, pose, x));
  ctx.scale(pose.flight, pose.flight);
  ctx.rotate(far ? -0.88 : -0.23);
  ctx.scale(far ? 0.72 : 1, 0.35 + 0.64 * spread);
  ctx.drawImage(image, 0, target.height, 460, 460, -size * 0.15, -size * 0.82, size, size);
  ctx.restore();
}

function legSegment(ctx, image, sx, sy, length, x, y, dx, dy) {
  const strip = ART_WIDTH / 4;
  ctx.save();
  ctx.translate(x, y);
  ctx.transform(1, 0, dx / length, dy / length, 0, 0);
  ctx.drawImage(image, sx, sy, strip, length, -112, 0, strip, length);
  ctx.restore();
}

export function drawAnimal(ctx, target, pose, animal) {
  const { cut, height, hips } = target;
  const strip = ART_WIDTH / 4;
  const length = height - cut;
  const ground = -pose.top / pose.scale - (pose.lift ?? 0);
  if (pose.flight) drawWing(ctx, target, pose, animal, true);
  for (let i = 0; i < hips.length; i++) {
    const { offset, lift, bend } = stepAt(target, pose, i);
    let foot = ground - lift;
    if (pose.angle !== undefined) {
      const along = -pose.direction * (hips[i] + offset - ART_WIDTH / 2) * pose.scale;
      const x = pose.x + along * Math.cos(pose.angle);
      const slopeY = pose.y + along * Math.sin(pose.angle);
      foot += (elevation(target.heights, x) - slopeY) / pose.scale;
    }
    const hip = cut - 2 + bodyShift(target, pose, hips[i]);
    const knee = offset * 0.5 + bend;
    const mid = (hip + foot) / 2;
    legSegment(ctx, animal, i * strip, cut, length / 2 + 1, hips[i], hip, knee, mid - hip + 1);
    legSegment(ctx, animal, i * strip, cut + length / 2, length / 2, hips[i] + knee, mid, offset - knee, foot - mid);
  }

  const shoulder = target.heart[0];
  for (const [left, right] of [[0, shoulder + 1], [shoulder, ART_WIDTH]]) {
    const shift = bodyShift(target, pose, left);
    const tilt = (bodyShift(target, pose, right) - shift) / (right - left);
    ctx.save();
    ctx.transform(1, tilt, 0, 1, left, shift);
    ctx.drawImage(animal, left, 0, right - left, cut, 0, 0, right - left, cut);
    ctx.restore();
  }
  if (pose.flight) drawWing(ctx, target, pose, animal, false);
}

function drawWeather(ctx, scene, pose, w, h) {
  const rain = scene === "marsh";
  const snow = ["pines", "summit", "river", "spruce", "creek"].includes(scene);
  const dust = scene === "flats" || scene === "pass" || scene === "canyon";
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
function scope(ctx, w, h, aim, projected, sight, drawField) {
  const weapon = sight.projection.target.weapon;
  const zoom = weapon?.zoom ?? 2.8;
  const radius = Math.min(116, Math.min(w, h) * 0.205);
  const margin = radius + 10;
  const clamp = (value, edge) => Math.max(margin, Math.min(edge - margin, value));
  let x = clamp(aim.x, w);
  let y = aim.y - radius - 60;
  if (w <= h) {
    y = clamp(aim.y + (aim.y < h / 2 ? 1 : -1) * (radius + 60), h);
  } else if (y < margin + 85) {
    x = clamp(aim.x + (aim.x < w / 2 ? 1 : -1) * (radius + 68), w);
    y = clamp(aim.y, h);
  }
  ctx.save();
  circle(ctx, x, y, radius);
  ctx.clip();
  // Draw from the source art so stronger scopes reveal fine details.
  ctx.save();
  ctx.translate(x - projected.x * zoom, y - projected.y * zoom);
  ctx.scale(zoom, zoom);
  drawField();
  ctx.restore();
  const glass = ctx.createRadialGradient(x, y, radius * 0.58, x, y, radius);
  glass.addColorStop(0, "#00151100");
  glass.addColorStop(1, "#081310aa");
  ctx.fillStyle = glass;
  ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
  if (weapon?.draw) {
    ctx.strokeStyle = "#161b12";
    ctx.lineWidth = 3;
    for (const dy of [0, 14, 28]) {
      ctx.beginPath();
      ctx.moveTo(x - radius, y + dy);
      ctx.lineTo(x, y + dy);
      ctx.stroke();
    }
  } else if (weapon?.spread) {
    ctx.strokeStyle = "#fff7dd";
    ctx.lineWidth = 2;
    circle(ctx, x, y, radius * 0.32);
    ctx.stroke();
  } else {
    reticle(ctx, x, y, radius, true);
  }
  dot(ctx, x, y);
  if (weapon) {
    ctx.fillStyle = "#061510ca";
    ctx.fillRect(x - 25, y - radius + 7, 50, 18);
    ctx.fillStyle = "#fff7dd";
    ctx.font = "600 13px Barlow, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(zoom + "×", x, y - radius + 20);
  }
  ctx.restore();
  circle(ctx, x, y, radius);
  ctx.strokeStyle = "#101715";
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.beginPath();
  const focus = sight.focus / (FOCUS_SECONDS + (weapon?.extraFocus ?? 0));
  ctx.arc(x, y, radius + 1, -Math.PI / 2, -Math.PI / 2 + TAU * focus);
  ctx.strokeStyle = amber;
  ctx.lineWidth = 3;
  ctx.stroke();
  if (weapon?.draw) {
    ctx.beginPath();
    ctx.arc(x, y, radius - 4, -Math.PI / 2, -Math.PI / 2 + TAU * sight.draw);
    ctx.strokeStyle = sight.draw === 1 ? "#acff8c" : "#fff7dd";
    ctx.lineWidth = 4;
    ctx.stroke();
  }
}

export function shotEffect(ctx, aim, impact, elapsed, travelTime, w, h, hit, arrow = false) {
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
    ctx.globalAlpha = arrow ? 0 : flash * 0.22;
    ctx.fillStyle = "#ffefd1";
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 0.9;
    ctx.shadowColor = amber;
    ctx.shadowBlur = 12;
    ctx.strokeStyle = arrow ? "#ffe2a3" : "#ffedb4";
    ctx.lineWidth = arrow ? 2.5 : 3;
    ctx.beginPath();
    for (const step of [Math.max(0, t - (arrow ? 0.09 : 0.18)), t]) {
      const x = (1 - step) * w / 2 + aim.x * step + (impact.x - aim.x) * step ** 2;
      const arc = arrow ? h * 0.58 * step * (1 - step) : 0;
      const y = (1 - step) * h + impact.y * step - arc;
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

// The far bank, middle rise and near slope each have their own cut-out of
// the photograph. Draw the same cut-out over the animal and the impact pixel.
function drawCover(ctx, art, layer) {
  const strip = art.cover.height / art.animals.length;
  const top = 210 * (1 - layer / (art.animals.length - 1));
  ctx.drawImage(art.cover, 0, layer * strip, art.cover.width, strip, 210, top, 420, 280);
}

function drawFall(ctx, target, pose, image, down) {
  // The forelegs give way first. Pitch the shoulders toward the ground,
  // then settle onto the matching side-on pose along the original slope.
  const fold = Math.min(1, pose.fall / 0.78) ** 1.6;
  const blend = Math.max(0, Math.min(1, (pose.fall - 0.67) / 0.1));
  if (blend < 1) {
    const lift = (pose.lift ?? 0) * (1 - fold);
    const drop = (target.height - target.cut) * 0.68 + (pose.lift ?? 0);
    const top = pose.top + drop * pose.scale * fold;
    ctx.save();
    ctx.globalAlpha *= 1 - blend ** 2;
    ctx.translate(-ART_WIDTH / 2, top / pose.scale);
    drawAnimal(ctx, target, { ...pose, top, fold, lift, flight: (pose.flight ?? 0) * (1 - fold) }, image);
    ctx.restore();
  }
  if (blend > 0) {
    const width = ART_WIDTH * 1.05;
    const height = width * down.height / down.width;
    const settle = Math.min(1, (pose.fall - 0.61) / 0.39);
    ctx.globalAlpha *= Math.sqrt(blend);
    ctx.translate(-width / 2, 0);
    ctx.rotate(-0.16 * (1 - settle) ** 2);
    ctx.drawImage(down, 0, -height, width, height);
  }
}

function drawTarget(ctx, target, pose, image, down) {
  ctx.save();
  ctx.globalAlpha *= pose.opacity ?? 1;
  ctx.translate(pose.x, pose.y);
  ctx.rotate(pose.angle);
  ctx.scale(-pose.direction * pose.scale, pose.scale);
  ctx.save();
  ctx.globalAlpha *= 1 - 0.7 * (pose.flight ?? 0);
  ctx.translate(0, -22);
  ctx.scale(1.08, 0.17);
  const shadow = ctx.createRadialGradient(55, 0, 0, 55, 0, 420);
  shadow.addColorStop(0, "#110f09c4");
  shadow.addColorStop(1, "#0c160d00");
  ctx.fillStyle = shadow;
  ctx.fillRect(-370, -420, 850, 840);
  ctx.restore();
  ctx.globalAlpha *= target.range > 160 ? 0.95 : 0.99;
  ctx.imageSmoothingQuality = "high";
  if (pose.fall !== undefined) {
    drawFall(ctx, target, pose, image, down);
  } else {
    ctx.translate(-ART_WIDTH / 2, pose.top / pose.scale);
    drawAnimal(ctx, target, pose, image);
  }
  ctx.restore();
}

function lakeReflection(ctx, target, pose, image, down) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(210, 272, 420, 98);
  ctx.clip();
  ctx.globalAlpha = 0.2;
  ctx.translate(0, 272);
  ctx.scale(1, -0.75);
  ctx.translate(0, -272);
  drawTarget(ctx, target, pose, image, down);
  ctx.restore();
}

export class Scene {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    const mask = document.createElement("canvas");
    mask.width = mask.height = 1;
    this.mask = mask.getContext("2d", { willReadFrequently: true });
  }

  release() {
    // Release the decoded landscapes and tinted atlases between hunts.
    images.clear();
    this.art = null;
    this.animals = null;
    this.down = null;
  }

  resize() {
    const { width, height } = this.canvas.getBoundingClientRect();
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(height * ratio);
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.w = width;
    this.h = height;
    this.unit = Math.min(width / 320, height / 560);
    this.left = (width - 840 * this.unit) / 2;
    this.top = (height - 560 * this.unit) / 2;
  }

  fromPointer(event) {
    const bounds = this.canvas.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left - this.left) / this.unit,
      y: (event.clientY - bounds.top - this.top) / this.unit,
    };
  }

  screen(point) {
    return { x: this.left + point.x * this.unit, y: this.top + point.y * this.unit };
  }

  resolve(art, shot) {
    const { target, arrival, local, impact } = shot;
    const ctx = this.mask;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, 1, 1);
    ctx.translate(0.5 - local.x, 0.5 - local.y);
    drawAnimal(ctx, target, arrival, art.animals[target.layer]);
    const zone = zoneAt(target, local, ctx.getImageData(0, 0, 1, 1).data[3] > 100, arrival);
    if (zone === "miss") return zone;

    ctx.setTransform(1, 0, 0, 1, 0.5 - impact.x, 0.5 - impact.y);
    ctx.clearRect(impact.x - 1, impact.y - 1, 2, 2);
    for (let layer = target.layer; layer >= 0; layer--) drawCover(ctx, art, layer);
    return ctx.getImageData(0, 0, 1, 1).data[3] > 127 ? "cover" : zone;
  }

  // Test the projected flight at each depth, nearest first. Keep the closest
  // range for the scope and miss review even when aiming into open space.
  project(stand, art, frame, aim) {
    let nearest;
    let distance = Infinity;
    for (const target of stand.targets) {
      if (!frame.poses[target.layer]) continue;
      const shot = planShot(target, frame, aim);
      const { x, y } = shot.local;
      const dx = Math.max(0, -x, x - ART_WIDTH);
      const dy = Math.max(0, -y, y - target.height);
      const gap = Math.hypot(dx, dy) * shot.arrival.scale;
      if (gap < distance) {
        nearest = shot;
        distance = gap;
      }
      if ((gap === 0 || shot.arrival.flight) && this.resolve(art, shot) !== "miss") return shot;
    }
    return nearest;
  }

  // Keep the playable area at a uniform scale. Extend only sky, foreground
  // or side margins to cover taller phones and wide landscape displays.
  landscape(photo) {
    const { ctx, left, top, unit } = this;
    ctx.drawImage(photo, 0, 0, 840, 560);
    if (top > 0) {
      const padding = top / unit;
      const strip = photo.height / 8;
      ctx.drawImage(photo, 0, 0, photo.width, strip, 0, -padding, 840, 70 + padding);
      ctx.drawImage(photo, 0, photo.height - strip, photo.width, strip, 0, 490, 840, 70 + padding);
    }
    if (left > 0) {
      const padding = left / unit;
      const strip = photo.width / 4;
      ctx.drawImage(photo, 0, 0, strip, photo.height, -padding, 0, 210 + padding, 560);
      ctx.drawImage(photo, photo.width - strip, 0, strip, photo.height, 630, 0, 210 + padding, 560);
    }
  }

  drawField(stand, art, frame) {
    const { ctx, unit } = this;
    ctx.save();
    ctx.translate(this.left, this.top);
    ctx.scale(unit, unit);
    this.landscape(art.landscape);
    for (let i = stand.targets.length - 1; i >= 0; i--) {
      const pose = frame.poses[i] ?? frame.scenery[i];
      if (pose) {
        if (stand.scene === "marsh" && i === 1) {
          lakeReflection(ctx, stand.targets[i], pose, this.animals[i], this.down[i]);
        }
        drawTarget(ctx, stand.targets[i], pose, this.animals[i], this.down[i]);
      }
      drawCover(ctx, art, i);
    }
    ctx.restore();
  }

  draw(stand, art, frame, sight, shot) {
    const { ctx, w, h } = this;
    if (this.art !== art) {
      this.art = art;
      const { light } = stand;
      this.animals = art.animals.map(image => lightAnimal(image, light));
      this.down = art.down.map(image => lightAnimal(image, light));
    }
    this.drawField(stand, art, frame);
    drawWeather(ctx, stand.scene, frame, w, h);

    if (shot) {
      shotEffect(ctx, this.screen(shot.aim), this.screen(shot.impact), shot.elapsed,
        shot.travelTime, w, h, shot.result.points > 0, Boolean(shot.target.weapon?.draw));
    } else if (sight) {
      const aim = this.screen(sight.aim);
      if (sight.held) {
        const projected = this.screen(sight.projection.impact);
        scope(ctx, w, h, aim, projected, sight, () => this.drawField(stand, art, frame));
        dot(ctx, projected.x, projected.y);
      }
      reticle(ctx, aim.x, aim.y, 24, false);
    }
  }
}
