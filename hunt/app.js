import { AREAS_PER_HUNT, AREA_SECONDS, speciesFor } from "./course.js";
import { play, leave } from "./play.js";
import { openGuide, reviewShots } from "./guide.js";
import { chaptersFor, GEAR, finishChapter, money, progress, sessionOnly, sharedWeapon } from "./campaign.js";
import { openCamp } from "./camp.js";

const match = window.BigSkyMatch;
const ui = id => document.getElementById(id);
const results = ui("results");
const lobby = ui("lobby");
const inbox = ui("inbox");
const send = ui("send");
const form = ui("player-form");
const nickname = ui("player-name");
let small = null;
let soloResult;
let sharedTurn;

const modeName = () => small === null ? "Ridgeline Hunt" : small ? "Small Game" : "Big Game";
const scoreKey = (kind, smallGame) => "ridgeline-" + (smallGame ? "small-" : "") + kind;

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Personal bests and nicknames are optional.
  }
}

function selectMode(smallGame) {
  small = smallGame;
  const choosing = small === null;
  ui("mode-picker").hidden = !choosing;
  ui("brand").hidden = !choosing;
  ui("change-mode").hidden = choosing;
  ui("mode-name").textContent = modeName();
  ui("home-tools").hidden = choosing;
  ui("hunt-menu").hidden = choosing;
  ui("home").classList.toggle("small-game", small === true);
  const cover = small ? "hunt/art/small-" : "hunt/art/";
  if (ui("mobile-cover").srcset !== cover + "mobile.webp") {
    ui("mobile-cover").srcset = cover + "mobile.webp";
    ui("wide-cover").src = cover + "cover.webp";
  }
  const best = Number(read(scoreKey("best", small))) || 0;
  ui("personal").hidden = choosing || !best;
  ui("best").textContent = best.toLocaleString();
}

function refreshHome() {
  selectMode(small);
  const url = new URL(location.href);
  for (const key of ["m", "c", "theme", "play", "friend"]) url.searchParams.delete(key);
  history.replaceState(null, "", url);
}

function randomSeed() {
  return crypto.getRandomValues(new Uint32Array(1))[0];
}

function todaySeed() {
  return Number(new Date().toISOString().slice(0, 10).replaceAll("-", ""));
}

function startSolo(daily = false) {
  const seed = daily ? todaySeed() : randomSeed();
  play({ seed, daily, small }, showResults, refreshHome);
}

function startCampaign(campaign) {
  play({ seed: randomSeed(), campaign, small }, showResults, refreshHome);
}

function row(tag, ...values) {
  const line = document.createElement(tag);
  line.className = "row";
  for (const text of values) {
    const cell = document.createElement("span");
    cell.textContent = text;
    line.append(cell);
  }
  return line;
}

function showResults(game) {
  const animals = game.course.reduce((total, stand) => total + stand.targets.length, 0);
  const kills = game.reports.reduce((total, report) => total + report.kills, 0);
  const hearts = game.reports.flatMap(report => report.shots).filter(shot => shot.zone === "heart").length;
  const campaign = game.earning;
  const bestKey = scoreKey("best", game.small);
  const best = Math.max(Number(read(bestKey)) || 0, game.score);
  if (!game.campaign) save(bestKey, best);
  let record = game.campaign ? game.weapon.name : "Best " + best.toLocaleString();
  if (game.daily && game.seed === todaySeed()) {
    const dailyKey = scoreKey("daily", game.small);
    const last = read(dailyKey)?.split(":");
    const previous = Number(last?.[0]) === game.seed ? Number(last[1]) : 0;
    const dailyBest = Math.max(previous, game.score);
    save(dailyKey, game.seed + ":" + dailyBest);
    record = "Daily best " + dailyBest.toLocaleString();
  }

  ui("result-mode").textContent = modeName() + (game.daily ? " · Daily hunt" : "");
  ui("result-title").textContent = kills === animals ? "Clean sweep" : "Hunt complete";
  ui("total").textContent = game.score.toLocaleString();
  ui("stats").textContent = [kills + "/" + animals + " kills", hearts + (hearts === 1 ? " heart" : " hearts"), record].join(" · ");
  ui("harvest").hidden = !campaign;
  ui("return-camp").hidden = !campaign;
  ui("again").hidden = Boolean(campaign);
  ui("challenge").classList.toggle("primary", !campaign);
  if (campaign) showHarvest(game, kills, animals);
  ui("breakdown").replaceChildren(...game.reports.map(report => {
    const { stand, kills, points, shots } = report;
    const label = kills + "/" + stand.targets.length + " kills";
    const button = row("button", stand.location, label, campaign ? money(report.cash) : points.toLocaleString());
    if (kills === stand.targets.length) button.children[1].className = "win";
    button.onclick = () => reviewShots(shots);
    return button;
  }));
  ui("result-actions").hidden = Boolean(game.state);
  ui("series-result").hidden = true;
  send.hidden = true;
  if (game.state) {
    const state = match.record(game.state, game.score);
    remember(state);
    ui("result-mode").textContent = modeName() + " · Round " + (game.round + 1);
    ui("result-title").textContent = "Turn complete";
    if (game.target != null) {
      ui("result-title").textContent = match.latestRound(state).result;
      ui("series-result").hidden = false;
      ui("series-result").textContent = state.p[0].n + " scored " + game.target.toLocaleString() + " · " + tally(state);
    }
    showShare(state, ui("result-share"));
  } else {
    soloResult = { seed: game.seed, daily: game.daily, score: game.score, campaign: game.campaign };
    ui("again").textContent = game.daily ? "Retry daily hunt" : "Hunt again";
  }
  results.returnValue = "";
  results.showModal();
}

function showHarvest(game, kills, animals) {
  const { chapter, weapon } = game.campaign;
  const chapters = chaptersFor(game.small);
  const route = chapters[chapter];
  const hides = game.reports.flatMap(report => report.shots).filter(shot => shot.kill);
  const success = game.trophyEarned;
  if (success) finishChapter(chapter, game.small);
  const profile = progress();
  const final = chapter === chapters.length - 1;
  ui("result-mode").textContent = route.title + " · " + weapon.name;
  ui("result-title").textContent = success ? (final ? "Campaign complete" : "Chapter complete") : "Trophy escaped";
  ui("total").textContent = "+" + money(game.cash);
  ui("stats").textContent = [kills + "/" + animals + " kills", game.score.toLocaleString() + " pts", money(profile.cash) + " balance"].join(" · ");
  const grades = new Map();
  for (const shot of hides) grades.set(shot.grade, (grades.get(shot.grade) ?? 0) + 1);
  const totals = [...grades].map(([grade, count]) => count + " " + grade.toLowerCase());
  const messages = [totals.join(" · ") || "No kills this hunt"];
  if (!success) messages.push("Retry for the " + game.objective.animal.toLowerCase() + ".");
  const available = Object.entries(GEAR).filter(([id, item]) =>
    !profile.owned.includes(id) && hides.some(shot => item.requires?.includes(shot.target.sprite)));
  if (available.length) messages.push("At the outfitter · " + available.map(([, item]) => item.name).join(", "));
  if (sessionOnly()) messages.push("Storage unavailable. Progress lasts until you refresh or close this page.");
  ui("harvest").replaceChildren(...messages.map(message => {
    const line = document.createElement("span");
    line.textContent = message;
    return line;
  }));
}

function tally(state) {
  const series = match.series(state);
  const scope = state.r ? "Last " + series.completed + " · " : "";
  return scope + series.wins + "W · " + series.losses + "L · " + series.ties + "T";
}

function remember(state) {
  match.saveInbox(state);
  history.replaceState(null, "", match.localMatchUrl(state));
}

function showShare(state, parent) {
  sharedTurn = state;
  const last = state.games.at(-1);
  const name = state.p[last.by].n;
  const text = name + " scored " + last.s.toLocaleString() + " in Ridgeline Hunt · " + modeName() + ". Your turn!";
  parent.append(send);
  send.hidden = false;
  ui("sms").href = match.smsUrl(state, text);
  ui("turn-url").hidden = true;
  ui("turn-url").value = match.matchUrl(state);
  ui("copy-status").textContent = "";
  ui("share").hidden = !navigator.share;
  ui("share").onclick = () => match.share(state, text);
}

ui("copy").addEventListener("click", async () => {
  const box = ui("turn-url");
  const current = sharedTurn;
  try {
    await navigator.clipboard.writeText(box.value);
    if (sharedTurn === current) ui("copy-status").textContent = "Link copied";
  } catch {
    if (sharedTurn !== current) return;
    box.hidden = false;
    box.focus();
    box.select();
    ui("copy-status").textContent = "Copy the selected link";
  }
});

// A campaign challenge lends both players the same equipment. Links carry
// the course and scores only. Money and purchases stay on the player's device.
function courseCode(completed) {
  // Keep existing Big Game links valid. Prefix only Small Game courses.
  const prefix = small ? "x" : "";
  if (!completed) return prefix + "s" + randomSeed();
  if (!completed.campaign) return prefix + (completed.daily ? "d" : "s") + completed.seed;
  const { chapter, weapon } = completed.campaign;
  return prefix + "c" + chapter + "-" + weapon.code + "-" + completed.seed;
}

function readCourse(code) {
  const small = code.startsWith("x");
  if (small) code = code.slice(1);
  const fields = /^(?:([sd])|c(\d+)-([a-z0-9+]+)-)(\d{1,10})$/.exec(code);
  if (!fields || Number(fields[4]) > 0xffffffff) return null;
  const seed = Number(fields[4]);
  if (fields[1]) return { seed, small, daily: fields[1] === "d" };
  const chapter = Number(fields[2]);
  const weapon = sharedWeapon(fields[3]);
  if (!chaptersFor(small)[chapter] || !weapon) return null;
  return { seed, small, campaign: { chapter, weapon } };
}

function validMatch(state) {
  return state?.g === "ridgeline" && Boolean(readCourse(state.t));
}

function savedGames() {
  return Object.values(match.readInbox())
    .map(entry => entry.state)
    .filter(state => validMatch(state) && readCourse(state.t).small === small);
}

function turns(state) {
  return (state.r || 0) * 2 + state.games.length;
}

// Reopening an earlier text must not undo the turn already played here.
function mostRecent(incoming) {
  const saved = savedGames().find(state => state.id === incoming.id && state.t === incoming.t);
  if (saved && (turns(saved) > turns(incoming) ||
      (turns(saved) === turns(incoming) && saved.p.length > incoming.p.length))) return saved;
  return incoming;
}

function playTurn(state) {
  remember(state);
  const round = Math.floor(turns(state) / 2);
  const { seed, daily, campaign, small } = readCourse(state.t);
  const target = match.nextPlayer(state) === 1 ? state.games.at(-1).s : null;
  play({ state, seed, round, target, campaign, small, daily: daily && round === 0 }, showResults, refreshHome);
}

function playerName() {
  const name = match.safeName(nickname.value.trim() || "Hunter");
  save("bsh-player-name", name);
  return name;
}

function openLobby(title, summary) {
  if (inbox.open) inbox.close();
  ui("lobby-mode").textContent = modeName() + " · Play a friend";
  ui("lobby-title").textContent = title;
  ui("lobby-summary").textContent = summary;
  ui("rounds").replaceChildren();
  ui("seats").hidden = true;
  send.hidden = true;
  form.hidden = true;
  if (!lobby.open) lobby.showModal();
}

function askName(button, onSubmit, showName = true) {
  form.hidden = false;
  nickname.value = read("bsh-player-name") || "";
  nickname.hidden = !showName;
  form.querySelector("label").hidden = !showName;
  ui("submit-turn").textContent = button;
  form.onsubmit = event => {
    event.preventDefault();
    onSubmit();
  };
}

function newMatch(completed = null) {
  const title = completed ? "Send your score" : "Play a friend";
  const course = completed?.campaign;
  const challenge = course ? chaptersFor(small)[course.chapter].title + " with the " + course.weapon.name : "the same " + AREAS_PER_HUNT + " areas";
  const summary = completed
    ? "Challenge a friend to beat " + completed.score.toLocaleString() + " in " + challenge + "."
    : "Hit every animal in " + AREA_SECONDS + " seconds per area, then text your score. Your friend gets the same animals, wind and distances.";
  openLobby(title, summary);
  askName(completed ? "Create challenge" : "Start my turn", () => {
    const theme = courseCode(completed);
    const state = match.create(theme, playerName(), "ridgeline");
    if (completed) {
      const recorded = match.record(state, completed.score);
      // Keep the scorecard underneath the sharing options.
      remember(recorded);
      openLobby("Challenge ready", "Send the link so your friend can take the next turn.");
      showShare(recorded, ui("lobby-share"));
      return;
    }
    lobby.close();
    playTurn(state);
  });
}

function viewMatch(incoming) {
  selectMode(readCourse(incoming.t).small);
  const state = mostRecent(incoming);
  const status = match.status(state);
  const last = state.games.at(-1);
  const title = last ? state.p[last.by].n + " scored " + last.s.toLocaleString() : "Ready to hunt?";
  const round = Math.floor(turns(state) / 2) + 1;
  if (status === "readonly") {
    openLobby("Which player are you?", "Choose your name to continue this match on this device.");
    const seats = ui("seats");
    seats.hidden = false;
    seats.replaceChildren(...state.p.map((player, index) => {
      const button = document.createElement("button");
      button.className = "action";
      button.textContent = player.n;
      button.onclick = () => {
        if (match.claimSeat(state, index)) viewMatch(state);
      };
      return button;
    }));
  } else if (status === "join") {
    if (!last) {
      openLobby("Waiting for a score", "Ask your friend to send the link after finishing their turn.");
      return;
    }
    const { campaign } = readCourse(state.t);
    const course = campaign
      ? chaptersFor(small)[campaign.chapter].title + " with the " + campaign.weapon.name
      : "the same " + AREAS_PER_HUNT + " areas";
    openLobby(title, "You get " + course + " and " + AREA_SECONDS + " seconds in each area. Take your turn, then send the result back.");
    askName("Play my turn", () => {
      const joined = match.join(state, playerName());
      if (!joined) return;
      lobby.close();
      playTurn(joined);
    });
  } else {
    remember(state);
    const opponent = state.p[1 - match.playerIndex(state)]?.n || "a friend";
    if (status === "waiting") {
      openLobby("Waiting on " + opponent, "Send your latest turn link. Open the reply to update the series.");
      showShare(state, ui("lobby-share"));
    } else {
      const prior = match.latestRound(state);
      openLobby(prior?.result || title, "Your turn · Round " + round + " against " + opponent);
      askName("Play round " + round, () => {
        lobby.close();
        playTurn(state);
      }, false);
    }
  }
  if (state.p.length === 2 && last) {
    const rounds = ui("rounds");
    rounds.append(row("div", "Round", state.p[0].n, state.p[1].n));
    for (let i = 0; i < state.games.length; i += 2) {
      const first = state.games[i].s;
      const second = state.games[i + 1]?.s;
      const line = row("div", (state.r || 0) + i / 2 + 1, first.toLocaleString(), second?.toLocaleString() ?? "—");
      if (second != null && first !== second) line.children[first > second ? 1 : 2].className = "win";
      rounds.append(line);
    }
    if (match.playerIndex(state) >= 0) ui("lobby-summary").textContent += " · " + tally(state);
  }
}

function showInbox() {
  ui("inbox-mode").textContent = modeName();
  const list = ui("history-list");
  list.replaceChildren();
  for (const state of savedGames()) {
    const other = state.p[1 - match.playerIndex(state)];
    const button = document.createElement("button");
    button.className = "match-row";
    const name = document.createElement("span");
    name.textContent = other?.n || "Open challenge";
    const scores = document.createElement("small");
    scores.textContent = tally(state);
    name.append(scores);
    const status = document.createElement("span");
    status.textContent = { play: "Your turn", waiting: "Resend", join: "Join", readonly: "View" }[match.status(state)];
    button.append(name, status);
    button.onclick = () => viewMatch(state);
    list.append(button);
  }
  if (!list.children.length) list.textContent = "Friend matches you play on this device will appear here.";
  inbox.showModal();
}

ui("start").onclick = () => startSolo();
ui("campaign").onclick = () => openCamp(startCampaign, small);
ui("return-camp").onclick = () => results.close("camp");
ui("daily").onclick = () => startSolo(true);
ui("friend").onclick = ui("new-game").onclick = () => newMatch();
ui("games").onclick = showInbox;
ui("challenge").onclick = () => newMatch(soloResult);
ui("again").onclick = () => results.close("retry");
results.addEventListener("close", () => {
  leave();
  if (results.returnValue === "retry") startSolo(soloResult.daily);
  if (results.returnValue === "camp") openCamp(startCampaign, small);
});
lobby.addEventListener("close", () => {
  if (!results.open && !ui("loading").open && ui("field").hidden) refreshHome();
});
for (const button of document.querySelectorAll("[data-close]")) {
  button.onclick = () => button.closest("dialog").close();
}
ui("open-guide").onclick = () => openGuide(speciesFor(small)[0]);
ui("change-mode").onclick = () => selectMode(null);

function enterGame() {
  const params = new URLSearchParams(location.search);
  const incoming = match.fromSearch();
  let friend = params.get("friend") === "1";
  function choose(smallGame) {
    selectMode(smallGame);
    if (friend) newMatch();
    friend = false;
  }
  ui("choose-big").onclick = () => choose(false);
  ui("choose-small").onclick = () => choose(true);
  if (params.has("m") || params.has("c")) {
    friend = false;
    if (validMatch(incoming)) viewMatch(incoming);
    else {
      refreshHome();
      openLobby("Incomplete link", "Ask your friend to resend the full link from My games.");
    }
  } else refreshHome();
}

if (!window.BigSkyGate(enterGame)) enterGame();
