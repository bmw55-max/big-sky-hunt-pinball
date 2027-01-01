// Short procedural effects keep the game playable without streaming audio.
let context;
let output;
let noise;
let muted = false;
try {
  muted = localStorage.getItem("ridgeline-muted") === "1";
} catch {
  // Sound preferences are optional when browser storage is disabled.
}

function tone(start, from, to, duration, level, type = "sine") {
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
  envelope.gain.setValueAtTime(0, start);
  envelope.gain.linearRampToValueAtTime(level, start + 0.008);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(envelope).connect(output);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

function burst(start, duration, frequency, level) {
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const envelope = context.createGain();
  source.buffer = noise;
  filter.type = "lowpass";
  filter.frequency.value = frequency;
  envelope.gain.setValueAtTime(level, start);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.connect(filter).connect(envelope).connect(output);
  source.start(start);
  source.stop(start + duration);
}

function updateButtons() {
  for (const button of document.querySelectorAll("[data-sound]")) {
    button.setAttribute("aria-label", muted ? "Turn sound on" : "Mute sound");
    button.querySelector("use").setAttribute("href", muted ? "#muted" : "#volume");
  }
}

export function unlockAudio() {
  if (muted || !window.AudioContext) return;
  if (!context) {
    context = new AudioContext();
    output = context.createGain();
    output.gain.value = 0.46;
    output.connect(context.destination);
    noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (context.state !== "running") context.resume().catch(() => {});
}

export function playSound(effect) {
  if (!context || muted) return;
  const now = context.currentTime;
  if (effect === "fire") {
    burst(now, 0.19, 7500, 1);
    burst(now, 0.66, 670, 1.4);
    tone(now, 155, 35, 0.34, 0.86);
    burst(now + 0.13, 1.3, 1200, 0.31);
    burst(now + 0.37, 1.25, 850, 0.15);
  } else if (effect === "arrow") {
    tone(now, 265, 78, 0.18, 0.53, "triangle");
    burst(now, 0.14, 4600, 0.4);
    burst(now + 0.06, 0.3, 1300, 0.18);
  } else if (effect === "nock") {
    burst(now, 0.08, 2900, 0.3);
    tone(now, 420, 230, 0.11, 0.09, "triangle");
  } else if (effect === "load") {
    burst(now, 0.12, 3600, 0.32);
    burst(now + 0.13, 0.15, 2100, 0.41);
    tone(now + 0.13, 680, 158, 0.095, 0.13, "triangle");
  } else {
    const chimes = {
      heart: [659, 988, 1318],
      kill: [523, 784],
      hit: [352],
      end: [392, 493, 587, 784],
      focus: [165],
    };
    chimes[effect].forEach((hz, index) => {
      tone(now + index * 0.09, hz, hz, 0.47, 0.23, "triangle");
    });
  }
}

for (const button of document.querySelectorAll("[data-sound]")) {
  button.addEventListener("click", () => {
    muted = !muted;
    unlockAudio();
    if (output) output.gain.value = muted ? 0 : 0.46;
    updateButtons();
    playSound("hit");
    try {
      localStorage.setItem("ridgeline-muted", muted ? "1" : "0");
    } catch {
      // The toggle still works for this visit.
    }
  });
}
updateButtons();
