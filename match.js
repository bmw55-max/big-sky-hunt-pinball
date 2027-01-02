(() => {
  "use strict";

  const GAMES = Object.freeze({
    pinball: Object.freeze({ title: "Big Sky Pinball", path: "./" }),
    ridgeline: Object.freeze({
      title: "Ridgeline Hunt",
      path: "./hunt.html",
      // Preview recipients need a public build while GitHub Pages is disabled.
      publicBase: "https://rawcdn.githack.com/bmw55-max/big-sky-hunt-pinball/7c598a650b028ec8edffd7655cc45bbd3240f063/",
    }),
  });
  const PUBLIC_BASE = "https://bmw55-max.github.io/big-sky-hunt-pinball/";
  const SALT = "big-sky-static-match-v1";
  const MAX_PAYLOAD_LENGTH = 8192;
  const MAX_GAMES = 40;
  const INBOX_LIMIT_PER_GAME = 30;
  const deviceStorageKey = "bsh-device-id";
  const seatStorageKey = "bsh-match-seats";
  const seatOrderStorageKey = "bsh-match-seat-order";

  // Some in-app browsers block or limit storage. The current turn can still
  // be played and sent using the link alone.
  const temporary = new Map();

  function getStored(key) {
    if (temporary.has(key)) return temporary.get(key);
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function setStored(key, value) {
    try {
      localStorage.setItem(key, value);
      temporary.delete(key);
    } catch {
      temporary.set(key, value);
    }
  }

  function randomId(length = 8) {
    const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
    const bytes = new Uint8Array(length);
    if (window.crypto?.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let index = 0; index < length; index += 1) bytes[index] = Math.floor(Math.random() * 256);
    }
    return [...bytes].map((byte) => alphabet[byte % alphabet.length]).join("");
  }

  function safeName(raw) {
    return String(raw ?? "FRIEND")
      .normalize("NFKC")
      .replace(/[\u0000-\u001f\u007f]/g, "")
      .trim()
      .slice(0, 16) || "FRIEND";
  }

  function deviceId() {
    let id = getStored(deviceStorageKey);
    if (!/^[a-z0-9]{8,32}$/.test(id || "")) {
      id = randomId(16);
      setStored(deviceStorageKey, id);
    }
    return id;
  }

  function bytesToBase64Url(bytes) {
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  function base64UrlToBytes(value) {
    const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "="));
    return Uint8Array.from(binary, (character) => character.charCodeAt(0));
  }

  function encodeJson(value) {
    return bytesToBase64Url(new TextEncoder().encode(JSON.stringify(value)));
  }

  function checksum(payload) {
    let hash = 0x811c9dc5;
    for (const byte of new TextEncoder().encode(`${payload}${SALT}`)) {
      hash ^= byte;
      hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(16).padStart(8, "0");
  }

  function cleanState(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    if (raw.v !== 1 || !Object.hasOwn(GAMES, raw.g)) return null;
    if (typeof raw.id !== "string" || !/^[a-z0-9]{8}$/.test(raw.id)) return null;
    if (typeof raw.t !== "string" || raw.t.length > 32) return null;
    if (!Array.isArray(raw.p) || raw.p.length < 1 || raw.p.length > 2) return null;
    const players = [];
    const seen = new Set();
    for (const player of raw.p) {
      if (!player || typeof player.id !== "string" || !/^[a-z0-9]{8,32}$/.test(player.id) || seen.has(player.id)) return null;
      seen.add(player.id);
      players.push({ id: player.id, n: safeName(player.n) });
    }
    if (!Array.isArray(raw.games) || raw.games.length > MAX_GAMES) return null;
    const games = [];
    for (let index = 0; index < raw.games.length; index += 1) {
      const game = raw.games[index];
      if (!game || game.by !== index % 2 || game.by >= players.length || !Number.isInteger(game.s) || game.s < 0 || game.s > 1_000_000_000) return null;
      games.push({ by: game.by, s: game.s });
    }
    const state = { v: 1, g: raw.g, id: raw.id, t: raw.t, p: players, games };
    if (raw.g === "ridgeline" && raw.r !== undefined) {
      if (!Number.isInteger(raw.r) || raw.r < 0 || raw.r > 1_000_000) return null;
      state.r = raw.r;
    }
    return state;
  }

  function create(themeId, name, game = "pinball") {
    if (!Object.hasOwn(GAMES, game)) throw new TypeError("Unknown game");
    return {
      v: 1,
      g: game,
      id: randomId(8),
      t: String(themeId),
      p: [{ id: deviceId(), n: safeName(name) }],
      games: [],
    };
  }

  function encode(state) {
    const clean = cleanState(state);
    if (!clean) throw new TypeError("Invalid match state");
    const payload = encodeJson(clean);
    return { m: payload, c: checksum(payload) };
  }

  function decode(payload, check) {
    if (typeof payload !== "string" || payload.length < 1 || payload.length > MAX_PAYLOAD_LENGTH) return null;
    if (!/^[A-Za-z0-9_-]+$/.test(payload) || typeof check !== "string" || !/^[a-f0-9]{8}$/.test(check)) return null;
    if (checksum(payload) !== check) return null;
    try {
      return cleanState(JSON.parse(new TextDecoder().decode(base64UrlToBytes(payload))));
    } catch {
      return null;
    }
  }

  function usesPublicBase() {
    const current = new URL(window.location.href);
    return current.hostname.endsWith(".devinapps.com")
      || ((current.hostname === "localhost" || current.hostname === "127.0.0.1")
        && current.searchParams.get("publicLinks") === "1");
  }

  function fromSearch(search = window.location.search) {
    const params = new URLSearchParams(search);
    if (!params.has("m")) return null;
    return decode(params.get("m"), params.get("c"));
  }

  function join(state, name) {
    const clean = cleanState(state);
    if (!clean || clean.p.some((player) => player.id === deviceId()) || clean.p.length !== 1) return null;
    clean.p.push({ id: deviceId(), n: safeName(name) });
    return clean;
  }

  function readSeats() {
    try {
      const rawSeats = JSON.parse(getStored(seatStorageKey) || "{}");
      if (!rawSeats || typeof rawSeats !== "object" || Array.isArray(rawSeats)) return { seats: {}, order: [] };
      const seats = Object.fromEntries(
        Object.entries(rawSeats).filter(([id, index]) =>
          /^[a-z0-9]{8}$/.test(id) && Number.isInteger(index) && (index === 0 || index === 1)),
      );
      let storedOrder = [];
      try {
        storedOrder = JSON.parse(getStored(seatOrderStorageKey) || "[]");
      } catch {
        storedOrder = [];
      }
      const order = [];
      if (Array.isArray(storedOrder)) {
        for (const id of storedOrder) {
          if (typeof id === "string" && Object.hasOwn(seats, id) && !order.includes(id)) order.push(id);
        }
      }
      for (const id of Object.keys(seats)) {
        if (!order.includes(id)) order.push(id);
      }
      const recent = order.slice(-30);
      return {
        seats: Object.fromEntries(recent.map((id) => [id, seats[id]])),
        order: recent,
      };
    } catch {
      return { seats: {}, order: [] };
    }
  }

  function claimSeat(state, index) {
    const clean = cleanState(state);
    if (!clean || clean.p.length !== 2 || !Number.isInteger(index) || index < 0 || index >= clean.p.length) return false;
    const stored = readSeats();
    const seats = { ...stored.seats };
    const order = stored.order.filter((id) => id !== clean.id);
    seats[clean.id] = index;
    order.push(clean.id);
    while (order.length > 30) {
      delete seats[order.shift()];
    }
    setStored(seatStorageKey, JSON.stringify(seats));
    setStored(seatOrderStorageKey, JSON.stringify(order));
    return true;
  }

  function playerIndex(state, id) {
    const seats = readSeats().seats;
    const assigned = state?.id ? seats[state.id] : undefined;
    if (Number.isInteger(assigned) && state?.p?.[assigned]) return assigned;
    const device = id === undefined ? deviceId() : id;
    return state?.p?.findIndex((player) => player.id === device) ?? -1;
  }

  function nextPlayer(state) {
    return state.games.length % 2;
  }

  function status(state) {
    const index = playerIndex(state);
    if (index < 0) return state.p.length < 2 ? "join" : "readonly";
    return nextPlayer(state) === index ? "play" : "waiting";
  }

  function compareScores(first, second) {
    if (first.s === second.s) return -1;
    return first.s > second.s ? first.by : second.by;
  }

  function series(state, index = playerIndex(state)) {
    const tally = { wins: 0, losses: 0, ties: 0, completed: 0 };
    if (index < 0) return tally;
    for (let offset = 0; offset + 1 < state.games.length; offset += 2) {
      const winner = compareScores(state.games[offset], state.games[offset + 1]);
      tally.completed += 1;
      if (winner < 0) tally.ties += 1;
      else if (winner === index) tally.wins += 1;
      else tally.losses += 1;
    }
    return tally;
  }

  function latestRound(state, index = playerIndex(state)) {
    if (index < 0 || state.games.length < 2) return null;
    const completedGames = state.games.length - (state.games.length % 2);
    const first = state.games[completedGames - 2];
    const second = state.games[completedGames - 1];
    const winner = compareScores(first, second);
    return {
      first,
      second,
      winner,
      result: winner < 0 ? "TIE" : winner === index ? "ROUND WON" : "ROUND LOST",
    };
  }

  function record(state, score) {
    const clean = cleanState(state);
    const index = clean ? playerIndex(clean) : -1;
    if (index < 0 || nextPlayer(clean) !== index || !Number.isInteger(score) || score < 0 || score > 1_000_000_000) return null;
    clean.games.push({ by: index, s: score });
    if (clean.games.length > MAX_GAMES) {
      clean.games.splice(0, 2);
      // Preserve the course number when the oldest round rolls off the link.
      if (clean.g === "ridgeline") clean.r = (clean.r || 0) + 1;
    }
    return clean;
  }

  function buildMatchUrl(state, base) {
    const url = new URL(GAMES[state.g].path, base);
    const encoded = encode(state);
    url.searchParams.set("m", encoded.m);
    url.searchParams.set("c", encoded.c);
    url.searchParams.set("theme", state.t);
    url.searchParams.set("play", "1");
    url.searchParams.delete("challenge");
    url.searchParams.delete("from");
    url.searchParams.delete("daily");
    return url.toString();
  }

  function matchUrl(state, base = window.location.href) {
    const publicBase = GAMES[state.g].publicBase ?? PUBLIC_BASE;
    return buildMatchUrl(state, usesPublicBase() ? publicBase : base);
  }

  function localMatchUrl(state, base = window.location.href) {
    const url = new URL(buildMatchUrl(state, base));
    const current = new URL(window.location.href);
    if (
      (current.hostname === "localhost" || current.hostname === "127.0.0.1")
      && current.searchParams.get("publicLinks") === "1"
    ) {
      url.searchParams.set("publicLinks", "1");
    }
    return url.toString();
  }

  function shareUrl(url) {
    const source = new URL(url, window.location.href);
    if (!usesPublicBase()) return source.toString();
    const target = new URL(PUBLIC_BASE);
    target.search = source.search;
    target.hash = source.hash;
    return target.toString();
  }

  function inboxEntries() {
    try {
      const raw = JSON.parse(getStored("bsh-matches") || "{}");
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) return [];
      const entries = [];
      for (const [id, entry] of Object.entries(raw)) {
        const state = cleanState(entry?.state);
        if (!state || state.id !== id) continue;
        entries.push([id, {
          state,
          url: typeof entry.url === "string" ? entry.url : "",
          updatedAt: Number(entry.updatedAt) || 0,
        }]);
      }
      return entries;
    } catch {
      return [];
    }
  }

  function recentInbox(entries) {
    entries.sort((first, second) => second[1].updatedAt - first[1].updatedAt);
    const counts = new Map();
    return Object.fromEntries(entries.filter(([, { state }]) => {
      const count = counts.get(state.g) ?? 0;
      if (count >= INBOX_LIMIT_PER_GAME) return false;
      counts.set(state.g, count + 1);
      return true;
    }));
  }

  function readInbox() {
    return recentInbox(inboxEntries());
  }

  function saveInbox(state, url = matchUrl(state)) {
    const clean = cleanState(state);
    if (!clean) return null;
    const entries = inboxEntries().filter(([id]) => id !== clean.id);
    entries.unshift([clean.id, { state: clean, url, updatedAt: Date.now() }]);
    const limited = recentInbox(entries);
    setStored("bsh-matches", JSON.stringify(limited));
    return limited[clean.id];
  }

  async function share(state, text, linkBox = null) {
    const url = matchUrl(state);
    let shared = false;
    if (navigator.share) {
      try {
        await navigator.share({ title: GAMES[state.g].title, text, url });
        shared = true;
      } catch (error) {
        if (error?.name !== "AbortError") shared = false;
      }
    }
    if (!shared && linkBox) {
      linkBox.value = url;
      linkBox.classList.remove("hidden");
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(url);
        } catch (_) {
          // The selectable URL remains available if clipboard access is denied.
        }
      }
      linkBox.focus();
      linkBox.select();
    }
    return { url, shared };
  }

  function smsUrl(state, text) {
    return `sms:?&body=${encodeURIComponent(`${text} ${matchUrl(state)}`)}`;
  }

  window.BigSkyMatch = Object.freeze({
    GAMES,
    PUBLIC_BASE,
    MAX_GAMES,
    deviceId,
    safeName,
    create,
    encode,
    decode,
    fromSearch,
    join,
    claimSeat,
    playerIndex,
    nextPlayer,
    status,
    series,
    latestRound,
    record,
    matchUrl,
    localMatchUrl,
    shareUrl,
    readInbox,
    saveInbox,
    share,
    smsUrl,
  });
})();
