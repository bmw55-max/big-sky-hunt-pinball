import { AREAS_PER_HUNT, AREA_SECONDS } from "./course.js";
import { play, leave } from "./play.js";
import { openGuide, reviewShots } from "./guide.js";

const match = window.BigSkyMatch;
const ui = id => document.getElementById(id);
const results = ui("results");
const lobby = ui("lobby");
const inbox = ui("inbox");
const send = ui("send");
const form = ui("player-form");
const nickname = ui("player-name");
const bestKey = "ridgeline-best";
let soloResult;
let sharedTurn;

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

function refreshHome() {
  const best = Number(read(bestKey)) || 0;
  ui("personal").hidden = !best;
  ui("best").textContent = best.toLocaleString();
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
  play({ seed, daily }, showResults, refreshHome);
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
  const best = Math.max(Number(read(bestKey)) || 0, game.score);
  save(bestKey, best);
  let record = "Best " + best.toLocaleString();
  if (game.daily && game.seed === todaySeed()) {
    const last = read("ridgeline-daily")?.split(":");
    const previous = Number(last?.[0]) === game.seed ? Number(last[1]) : 0;
    const dailyBest = Math.max(previous, game.score);
    save("ridgeline-daily", game.seed + ":" + dailyBest);
    record = "Daily best " + dailyBest.toLocaleString();
  }

  ui("result-mode").textContent = game.daily ? "Daily hunt" : "Ridgeline Hunt";
  ui("result-title").textContent = kills === animals ? "Clean sweep" : "Hunt complete";
  ui("total").textContent = game.score.toLocaleString();
  ui("stats").textContent = [kills + "/" + animals + " kills", hearts + (hearts === 1 ? " heart" : " hearts"), record].join(" · ");
  ui("breakdown").replaceChildren(...game.reports.map(report => {
    const { stand, kills, points, shots } = report;
    const label = kills + "/" + stand.targets.length + " kills";
    const button = row("button", stand.location, label, points.toLocaleString());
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
    ui("result-mode").textContent = "Play a friend · Round " + (game.round + 1);
    ui("result-title").textContent = "Turn complete";
    if (game.target != null) {
      ui("result-title").textContent = match.latestRound(state).result;
      ui("series-result").hidden = false;
      ui("series-result").textContent = state.p[0].n + " scored " + game.target.toLocaleString() + " · " + tally(state);
    }
    showShare(state, ui("result-share"));
  } else {
    soloResult = { seed: game.seed, daily: game.daily, score: game.score };
    ui("again").textContent = game.daily ? "Retry daily hunt" : "Hunt again";
  }
  results.returnValue = "";
  results.showModal();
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
  const text = name + " scored " + last.s.toLocaleString() + " in Ridgeline Hunt. Your turn!";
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

function validMatch(state) {
  return state?.g === "ridgeline" && /^[sd]\d{1,10}$/.test(state.t) && Number(state.t.slice(1)) <= 0xffffffff;
}

function savedGames() {
  return Object.values(match.readInbox())
    .map(entry => entry.state)
    .filter(validMatch);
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
  const seed = Number(state.t.slice(1));
  const target = match.nextPlayer(state) === 1 ? state.games.at(-1).s : null;
  const daily = state.t.startsWith("d") && round === 0;
  play({ state, seed, round, target, daily }, showResults, refreshHome);
}

function playerName() {
  const name = match.safeName(nickname.value.trim() || "Hunter");
  save("bsh-player-name", name);
  return name;
}

function openLobby(title, summary) {
  if (inbox.open) inbox.close();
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
  const summary = completed
    ? "Challenge a friend to beat " + completed.score.toLocaleString() + " in the same " + AREAS_PER_HUNT + " areas."
    : "Hit every animal in " + AREA_SECONDS + " seconds per area, then text your score. Your friend gets the same animals, wind and distances.";
  openLobby(title, summary);
  askName(completed ? "Create challenge" : "Start my turn", () => {
    const theme = (completed?.daily ? "d" : "s") + (completed?.seed ?? randomSeed());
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
    openLobby(title, "You get the same " + AREAS_PER_HUNT + " areas and " + AREA_SECONDS + " seconds in each. Take your turn, then send the result back.");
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
ui("daily").onclick = () => startSolo(true);
ui("friend").onclick = ui("new-game").onclick = () => newMatch();
ui("games").onclick = showInbox;
ui("challenge").onclick = () => newMatch(soloResult);
ui("again").onclick = () => results.close("retry");
results.addEventListener("close", () => {
  leave();
  if (results.returnValue === "retry") startSolo(soloResult.daily);
});
lobby.addEventListener("close", () => {
  if (!results.open && !ui("loading").open && ui("field").hidden) refreshHome();
});
for (const button of document.querySelectorAll("[data-close]")) {
  button.onclick = () => button.closest("dialog").close();
}
ui("open-guide").onclick = () => openGuide();

const params = new URLSearchParams(location.search);
const incoming = match.fromSearch();
if (params.has("m") || params.has("c")) {
  if (validMatch(incoming)) viewMatch(incoming);
  else openLobby("Incomplete link", "Ask your friend to resend the full link from My games.");
} else {
  refreshHome();
  if (params.get("friend") === "1") newMatch();
}
