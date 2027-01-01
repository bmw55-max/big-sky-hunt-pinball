import { CHAPTERS, GEAR, RARITY, UPGRADES, equip, hideValue, loadout, money, progress, sessionOnly } from "./campaign.js";
import { AREA_SECONDS, SPECIES } from "./course.js";
import { playSound } from "./sound.js";

const ui = id => document.getElementById(id);
const species = sprite => SPECIES.find(animal => animal.sprite === sprite);
const camp = ui("camp");
let chapter;
let upgrades = false;

function kitLabel(weapon) {
  const parts = [weapon.name, weapon.zoom + "×"];
  if (weapon.draw) parts.push(weapon.draw + "s draw");
  if (weapon.extraFocus) parts.push("Rest");
  return parts.join(" · ");
}

function renderChapter(profile) {
  const route = CHAPTERS[chapter];
  const animal = species(route.trophy);
  const weapon = loadout(profile);
  const locked = chapter > profile.completed;
  const complete = chapter < profile.completed;
  ui("chapter-photo").src = "hunt/art/chapter-" + route.trophy + ".webp";
  ui("chapter-number").textContent = "Chapter " + (chapter + 1) + " / " + CHAPTERS.length;
  ui("chapter-title").textContent = route.title;
  ui("previous").disabled = chapter === 0;
  ui("next").disabled = chapter === CHAPTERS.length - 1;
  ui("chapters").replaceChildren(...CHAPTERS.map((entry, index) => {
    const button = document.createElement("button");
    const state = index < profile.completed ? "Complete" : index > profile.completed ? "Locked" : "Open";
    button.setAttribute("aria-label", entry.title + " · " + state);
    button.setAttribute("aria-current", String(index === chapter));
    button.classList.toggle("complete", index < profile.completed);
    button.onclick = () => selectChapter(index);
    return button;
  }));
  ui("objective").textContent = "Hunt the " + animal.animal.toLowerCase();
  const pristine = hideValue({ ...animal, weapon }, "heart");
  ui("prize").textContent = locked
    ? "Finish " + CHAPTERS[chapter - 1].title + " to unlock."
    : RARITY[animal.sprite].name + " · " + money(pristine.cash) + " for a pristine hide";
  ui("loadout").textContent = kitLabel(weapon);
  const start = ui("hunt-chapter");
  start.disabled = locked;
  start.textContent = locked ? "Locked" : (complete ? "Replay" : "Hunt") + " · " + route.scenes.length + " areas · " + AREA_SECONDS + "s each";
}

function gearRow(id, profile) {
  const item = GEAR[id] ?? UPGRADES[id];
  const owned = profile.owned.includes(id);
  const locked = item.requires && !profile.trophies.includes(item.requires) && !owned;
  const installed = profile.installed.includes(id);
  const incompatible = item.slot && (item.slot === "bow") !== Boolean(GEAR[profile.equipped].draw);
  const equipped = id === profile.equipped;
  const row = document.createElement("div");
  row.className = "gear-row";
  const info = document.createElement("div");
  const title = document.createElement("h3");
  title.textContent = item.name;
  const description = document.createElement("p");
  description.textContent = item.description;
  info.append(title, description);
  if (locked || incompatible || (!owned && profile.cash < item.price)) {
    const requirement = document.createElement("small");
    if (locked) requirement.textContent = "Kill a " + species(item.requires).animal.toLowerCase() + " to unlock";
    else if (incompatible) requirement.textContent = item.slot === "bow" ? "Equip a bow first" : "Equip a gun first";
    else requirement.textContent = "Need " + money(item.price - profile.cash) + " more";
    info.append(requirement);
  }
  const button = document.createElement("button");
  button.disabled = equipped || locked || incompatible || (!owned && profile.cash < item.price);
  button.classList.toggle("equipped", equipped || installed);
  if (equipped) button.textContent = "Equipped";
  else if (installed) button.textContent = "Remove";
  else if (owned) button.textContent = "Equip";
  else button.textContent = (button.disabled ? "" : "Buy ") + money(item.price);
  button.setAttribute("aria-label", item.name + " · " + button.textContent);
  button.onclick = () => {
    if (equip(id, installed)) playSound("load");
    renderCamp();
  };
  row.append(info, button);
  return row;
}

function renderCamp() {
  const profile = progress();
  ui("wallet").textContent = money(profile.cash);
  ui("save-warning").hidden = !sessionOnly();
  if (ui("shop").hidden) {
    renderChapter(profile);
    return;
  }
  ui("weapons").setAttribute("aria-pressed", String(!upgrades));
  ui("upgrades").setAttribute("aria-pressed", String(upgrades));
  ui("equipped").textContent = kitLabel(loadout(profile));
  ui("gear").replaceChildren(...Object.keys(upgrades ? UPGRADES : GEAR).map(id => gearRow(id, profile)));
}

function selectChapter(index) {
  chapter = index;
  renderCamp();
}

function showShop(open) {
  ui("trail").hidden = open;
  ui("shop").hidden = !open;
  renderCamp();
  camp.scrollTop = 0;
}

export function openCamp(startHunt, selected = progress().completed) {
  chapter = Math.min(selected, CHAPTERS.length - 1);
  ui("campaign-rules").open = false;
  showShop(false);
  ui("hunt-chapter").onclick = () => {
    const profile = progress();
    if (chapter > profile.completed) return;
    camp.close();
    startHunt({ chapter, weapon: loadout(profile) });
  };
  camp.showModal();
}

ui("previous").onclick = () => selectChapter(chapter - 1);
ui("next").onclick = () => selectChapter(chapter + 1);
ui("outfitter").onclick = () => showShop(true);
ui("weapons").onclick = () => {
  upgrades = false;
  renderCamp();
};
ui("upgrades").onclick = () => {
  upgrades = true;
  renderCamp();
};
ui("to-trail").onclick = ui("return-equipped").onclick = () => showShop(false);
window.addEventListener("storage", () => {
  if (camp.open) renderCamp();
});
