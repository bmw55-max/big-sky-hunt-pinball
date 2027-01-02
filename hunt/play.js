import { courseFor, FOCUS_SECONDS, frameAt, scoreShot, speciesFor, zoneLabel } from "./course.js";
import { chaptersFor, finishChapter, hideValue, money, sellHide } from "./campaign.js";
import { loadStand, Scene } from "./scene.js";
import { playSound, unlockAudio } from "./sound.js";
import { openGuide, reviewShots } from "./guide.js";

const ui = id => document.getElementById(id);
const canvas = ui("range");
const scene = new Scene(canvas);
const loading = ui("loading");
const paused = ui("paused");
let run = null;
let frameId;
let lastFrame;

export async function play(options, onFinish, onLeave) {
  unlockAudio();
  const course = courseFor(options.seed, options.round, options.campaign, options.small);
  const weapon = options.campaign?.weapon;
  const chapter = options.campaign && chaptersFor(options.small)[options.campaign.chapter];
  const game = {
    ...options, course, onFinish, onLeave,
    weapon, maxFocus: FOCUS_SECONDS + (weapon?.extraFocus ?? 0),
    earning: Boolean(chapter && !options.state),
    objective: chapter && speciesFor(options.small).find(animal => animal.sprite === chapter.trophy),
    trophyEarned: false, cash: 0,
    reports: [], score: 0, streak: 0, phase: "loading",
  };
  run = game;
  ui("load-progress").max = course.length;
  ui("load-progress").value = 0;
  ui("loading-title").textContent = "Scouting the trail";
  ui("loading-message").textContent = course.length + " locations. Hit every animal in " + course[0].duration + " seconds per area."
    + (options.small ? " Birds take flight after the first shot." : "");
  loading.showModal();
  try {
    const art = await Promise.all(course.map(async stand => {
      const images = await loadStand(stand);
      if (run === game) ui("load-progress").value++;
      return images;
    }));
    if (run !== game) return;
    game.art = art;
  } catch {
    if (run !== game) return;
    ui("loading-title").textContent = "Trail unavailable";
    ui("loading-message").textContent = "Some scenery didn’t load. Check your connection and try again.";
    return;
  }
  loading.close();
  ui("home").hidden = true;
  ui("field").hidden = false;
  scene.resize();
  nextStand();
  resume();
}

export function leave() {
  cancelAnimationFrame(frameId);
  const current = run;
  run = null;
  scene.release();
  loading.close();
  paused.close();
  ui("field").hidden = true;
  ui("home").hidden = false;
  current?.onLeave();
}

function nextStand() {
  const i = run.reports.length;
  if (i === run.course.length) {
    run.phase = "finished";
    playSound("end");
    run.onFinish(run);
    return;
  }
  const stand = run.course[i];
  run.stand = stand;
  run.images = run.art[i];
  run.shots = [];
  run.reactions = [];
  run.active = stand.targets;
  run.time = 0;
  run.motionTime = 0;
  run.speed = 1;
  run.flushAt = undefined;
  run.focus = run.maxFocus;
  run.frame = frameAt(stand, 0);
  run.sight = null;
  run.tracking = null;
  run.shot = null;
  run.effect = null;
  run.feedbackTime = null;
  run.noticeUntil = 0;
  updateScore();
  ui("area-number").textContent = "Area " + (i + 1) + " / " + run.course.length;
  ui("place").textContent = stand.location;
  ui("readout").hidden = false;
  ui("feedback").hidden = true;
  showTip();
  draw();
  playSound(run.weapon?.draw ? "nock" : "load");
  lastFrame = performance.now();
  run.startedAt = lastFrame;
}

function updateScore() {
  ui("score-label").textContent = run.earning ? "Score · " + money(run.cash) : "Score";
  ui("points").textContent = run.score.toLocaleString();
}

function showTarget(target) {
  if (target === run.tracking) return;
  run.tracking = target;
  const targets = run.active;
  ui("animal").textContent = target ? target.animal : targets.length + " animals";
  const range = target ? target.range : targets[0].range + "–" + targets.at(-1).range;
  ui("distance").textContent = range + " yd";
  const notes = [];
  const far = target ?? targets.at(-1);
  if (run.earning) {
    if (target) {
      notes.push(target.rarity.name, money(hideValue(target, "heart").cash) + " pristine");
    } else {
      notes.push(run.objective.animal, run.trophyEarned ? "Taken" : "Chapter goal");
    }
  } else {
    if (far.rangeBonus) notes.push((target ? "Kill +" : "Far kill +") + far.rangeBonus);
    if (far.multiplier > 1) notes.push(run.small ? "Grouse ×2" : "Elk ×2");
    if (run.target != null) notes.push("Beat " + run.target.toLocaleString());
    else if (run.streak) notes.push(run.streak + " kill streak");
    else if (run.daily) notes.push("Daily hunt");
  }
  ui("goal").textContent = notes.join(" · ");
  ui("left").textContent = targets.length + (run.speed > 1 ? (run.small ? " spooked" : " running") : " left");
}

function showTip() {
  const tip = ui("tip");
  tip.hidden = false;
  tip.classList.remove("cancel");
  if (run.weapon?.draw) {
    tip.textContent = "Hold " + run.weapon.draw + "s to draw · Lead the animal and release";
  } else {
    const label = run.weapon ? run.weapon.name + " · " + run.weapon.zoom + "×" : "Hit every animal";
    tip.textContent = label + " · Tap to fire or hold to aim";
  }
}

function draw() {
  const { stand, images, frame, sight, shot } = run;
  if (sight) {
    sight.projection = scene.project(stand, images, frame, sight.aim);
    if (sight.held && run.weapon?.draw) {
      sight.draw = Math.min(1, (performance.now() - sight.began) / (1000 * run.weapon.draw));
      if (sight.draw === 1 && !canceled(sight.aim)) ui("tip").textContent = "Full draw · Release to shoot";
    }
  }
  if (run.feedbackTime === null) {
    const only = run.active.length === 1 ? run.active[0] : undefined;
    showTarget(shot?.target ?? sight?.projection.target ?? only);
  } else {
    ui("feedback").hidden = run.feedbackTime < run.revealAt;
    ui("tip").hidden = !ui("feedback").hidden;
  }
  const timeLeft = Math.max(0, stand.duration - run.time);
  ui("time-left").style.transform = "scaleX(" + (timeLeft / stand.duration) + ")";
  ui("remaining").textContent = Math.ceil(timeLeft) + "s";
  ui("breeze").textContent = (frame.wind < 0 ? "← " : "→ ") + Math.round(Math.abs(frame.wind)) + " mph";
  if (run.effect) {
    run.effect.elapsed = run.effect.travelTime + frame.time - run.effect.landsAt;
    if (run.effect.elapsed >= run.effect.travelTime + 0.4) run.effect = null;
  }
  scene.draw(stand, images, frame, sight, shot ?? run.effect);
}

function record(target, result, shot = null) {
  const pose = shot?.arrival ?? run.frame.poses[target.layer];
  if (result.points || result.zone === "timeout") {
    run.reactions[target.layer] = { target, pose, kill: result.kill, start: run.time };
  }
  const entry = { ...result, target, pose, shot };
  if (run.earning) {
    Object.assign(entry, sellHide(target, result.zone));
    run.cash += entry.cash;
    if (result.kill && target.sprite === run.objective.sprite) run.trophyEarned = true;
  }
  run.shots.push(entry);
  run.score += result.points;
  run.streak = result.streak;
  return entry;
}

function finishArea() {
  const timedOut = run.active.length > 0;
  for (const target of run.active) {
    record(target, scoreShot(target, "timeout", run.streak));
  }
  run.active = [];
  const kills = run.shots.filter(result => result.kill).length;
  const escaped = run.stand.targets.length - kills;
  const points = run.shots.reduce((total, result) => total + result.points, 0);
  const cash = run.shots.reduce((total, result) => total + (result.cash ?? 0), 0);
  run.reports.push({ stand: run.stand, shots: run.shots, points, cash, kills });
  if (run.earning && run.trophyEarned && run.reports.length === run.course.length) {
    finishChapter(run.campaign.chapter, run.small);
  }
  run.feedbackTime = 0;
  run.revealAt = timedOut ? 0 : escaped ? 0.9 : 0.45;
  run.sight = null;
  ui("goal").textContent = "";
  ui("left").textContent = "";
  ui("readout").hidden = true;
  ui("verdict").textContent = timedOut ? "Time’s up" : escaped ? escaped + " escaped" : "Area cleared";
  ui("awarded").textContent = "+" + (run.earning ? money(cash) : points.toLocaleString());
  const outcomes = run.shots.filter(result => result.points || result.zone === "timeout");
  ui("detail").replaceChildren(...outcomes.map(result => {
    const line = document.createElement("div");
    const award = result.cash ? result.grade + " +" + money(result.cash) : "+" + result.points.toLocaleString() + " pts";
    line.textContent = result.target.animal + " · " + zoneLabel(result.target, result.zone) + " · " + award;
    return line;
  }));
  run.frame = frameAt(run.stand, run.time, run);
}

function landShot() {
  const { target, result } = run.shot;
  const entry = record(target, result, run.shot);
  run.effect = run.shot;
  run.shot = null;
  // Each animal can score once. A miss or a shot into cover costs time and
  // startles the animals, but leaves the player a chance to try again.
  if (result.points) run.active = run.active.filter(animal => animal !== target);
  run.flushAt ??= run.motionTime;
  run.speed = Math.min(3.25, run.speed + 0.9);
  run.tracking = null;
  updateScore();
  if (result.zone === "heart") playSound("heart");
  else if (result.points) playSound(result.kill ? "kill" : "hit");
  const message = [target.animal, zoneLabel(target, result.zone), "+" + result.points.toLocaleString()];
  if (entry.cash) message.push(entry.grade + " +" + money(entry.cash));
  if (result.points && !result.kill) message.push("Escaped");
  ui("tip").textContent = message.join(" · ");
  ui("tip").hidden = false;
  run.noticeUntil = run.time + 1.6;
}

// All shots share one clock. Focus slows the animals, never the countdown.
// Split a frame at impact so the new speed only affects the surviving animals.
function advanceArea(now) {
  const shot = run.shot;
  // A shot released before the deadline still lands. Use absolute time so
  // a slow display or a dropped frame cannot stretch the area countdown.
  const end = Math.max(run.stand.duration, shot?.landsAt ?? 0);
  const time = Math.min(end, (now - run.startedAt) / 1000);
  if (shot) {
    const until = Math.min(time, shot.landsAt);
    run.motionTime += (until - run.time) * run.speed;
    run.time = until;
    shot.elapsed = shot.travelTime - (shot.landsAt - until);
    if (until === shot.landsAt) landShot();
  }
  const elapsed = time - run.time;
  const focused = run.sight?.held ? Math.min(elapsed, run.focus) : 0;
  run.focus -= focused;
  if (run.sight) run.sight.focus = run.focus;
  run.motionTime += run.speed * (elapsed - 0.68 * focused);
  run.time = time;
  run.frame = frameAt(run.stand, run.time, run);
  if (!run.shot && (!run.active.length || run.time >= run.stand.duration)) {
    finishArea();
  } else if (run.noticeUntil && run.time >= run.noticeUntil) {
    run.noticeUntil = 0;
    if (!run.sight?.held) showTip();
  }
  draw();
}

function frame(now) {
  if (run?.phase !== "playing") return;
  const dt = Math.max(0, (now - lastFrame) / 1000);
  lastFrame = Math.max(now, lastFrame);
  if (run.feedbackTime !== null) {
    run.feedbackTime += dt;
    if (run.feedbackTime >= 2.8) {
      nextStand();
    } else {
      run.frame = frameAt(run.stand, run.time + run.feedbackTime, run);
      draw();
    }
  } else {
    advanceArea(lastFrame);
  }
  if (run?.phase === "playing") frameId = requestAnimationFrame(frame);
}

function suspend() {
  cancelAnimationFrame(frameId);
  run.phase = "paused";
  run.sight = null;
  if (!run.shot && run.feedbackTime === null) showTip();
}

function pause() {
  if (run?.phase !== "playing") return;
  suspend();
  paused.showModal();
}

function resume() {
  if (!run || run.phase === "finished") return;
  run.phase = "playing";
  if (document.hidden) {
    pause();
    return;
  }
  lastFrame = performance.now();
  run.startedAt = lastFrame - run.time * 1000;
  frameId = requestAnimationFrame(frame);
}

function acceptingAim() {
  return run?.phase === "playing" && !run.shot && run.feedbackTime === null;
}

function canceled(aim) {
  const { x, y } = scene.screen(aim);
  return y > scene.h - Math.min(68, scene.h * 0.14) || y < 0 || x < 0 || x > scene.w;
}

function updateAim(event) {
  const aim = scene.fromPointer(event);
  const cancel = canceled(aim);
  const tip = ui("tip");
  tip.classList.toggle("cancel", cancel);
  const action = run.weapon?.draw ? "Draw until the ring fills" : "Release to fire at the dot";
  tip.textContent = cancel ? "Release to cancel" : action + " · Slide down to cancel";
  run.effect = null;
  const began = run.sight?.began ?? performance.now();
  run.sight = { aim, held: true, focus: run.focus, pointerId: event.pointerId, began };
}

canvas.addEventListener("pointerdown", event => {
  if (run?.phase !== "playing" || !event.isPrimary || event.button !== 0) return;
  if (run.feedbackTime !== null) {
    if (run.feedbackTime > Math.max(0.55, run.revealAt)) nextStand();
    return;
  }
  if (!acceptingAim() || run.sight?.held) return;
  canvas.setPointerCapture(event.pointerId);
  updateAim(event);
  if (run.focus > 0) playSound("focus");
});

canvas.addEventListener("pointermove", event => {
  if (!acceptingAim() || !event.isPrimary) return;
  if (run.sight?.pointerId === event.pointerId) updateAim(event);
  else if (event.pointerType === "mouse" && !run.sight?.held) {
    run.sight = { aim: scene.fromPointer(event), held: false };
  }
});

canvas.addEventListener("pointerup", event => {
  if (!acceptingAim() || run.sight?.pointerId !== event.pointerId) return;
  const now = performance.now();
  if (now >= run.startedAt + run.stand.duration * 1000) {
    advanceArea(now);
    return;
  }
  const aim = scene.fromPointer(event);
  const held = (now - run.sight.began) / 1000;
  run.sight = null;
  if (canceled(aim)) {
    showTip();
    return;
  }
  if (run.weapon?.draw && held < run.weapon.draw) {
    ui("tip").textContent = "Too soon · Hold for " + run.weapon.draw + "s to draw";
    run.noticeUntil = run.time + 1.4;
    return;
  }
  ui("tip").hidden = true;
  run.noticeUntil = 0;
  const shot = scene.project(run.stand, run.images, run.frame, aim);
  const zone = scene.resolve(run.images, shot);
  run.shot = {
    ...shot, elapsed: 0, travelTime: shot.offset.flight, landsAt: run.time + shot.offset.flight,
    result: scoreShot(shot.target, zone, run.streak),
  };
  playSound(run.weapon?.draw ? "arrow" : "fire");
});

canvas.addEventListener("lostpointercapture", event => {
  if (acceptingAim() && run.sight?.pointerId === event.pointerId) {
    run.sight = null;
    showTip();
  }
});
canvas.addEventListener("pointerleave", () => {
  if (acceptingAim() && !run.sight?.held) run.sight = null;
});
canvas.addEventListener("contextmenu", event => event.preventDefault());
ui("pause").addEventListener("click", pause);
ui("pause-guide").addEventListener("click", () => openGuide(run.tracking ?? run.active[0] ?? run.stand.targets[0]));
ui("review-shot").addEventListener("click", () => {
  if (run?.phase !== "playing" || run.feedbackTime === null) return;
  suspend();
  reviewShots(run.shots, () => {
    run.feedbackTime = 2.8;
    resume();
  });
});
paused.addEventListener("close", () => {
  if (run?.phase === "paused") resume();
});
ui("quit").addEventListener("click", leave);
ui("load-cancel").addEventListener("click", leave);
loading.addEventListener("cancel", leave);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && run?.phase === "playing") {
    event.preventDefault();
    pause();
  }
});
window.addEventListener("resize", () => {
  if (!run?.stand || ui("field").hidden) return;
  scene.resize();
  run.sight = null;
  draw();
});
