// Web Audio arcade pinball synthesizer (flippers, bumpers, loop-de-loop whoosh, grizzly roar, elk bugle, fanfare)
class PinballSound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.theme = "hunting";
    this.themeAudioActive = false;
    this.ambientGain = null;
    this.musicGain = null;
    this.ambientNodes = [];
    this.musicNodes = [];
    this.musicTimer = null;
    this.duckTimer = null;
    this.musicBaseGain = 0.04;
    this.musicLevel = 0;
    this.musicStep = 0;
    this.unlocked = false;
    const unlock = () => {
      this.unlocked = true;
      if (this.ctx && !this.muted) this.ensure();
    };
    window.addEventListener("pointerdown", unlock, { once: true, capture: true });
    window.addEventListener("touchstart", unlock, { once: true, capture: true });
    window.addEventListener("keydown", unlock, { once: true, capture: true });
  }

  setTheme(theme) {
    if (this.theme === theme) return;
    this.theme = theme;
    if (this.ctx && this.themeAudioActive && !this.muted) this.startThemeAudio();
  }

  ensure() {
    if (this.muted || !this.unlocked) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state !== "running" && this.ctx.state !== "closed") {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.themeAudioActive) this.startThemeAudio();
    else if (this.ctx) this.duckMusic();
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopThemeAudio();
    else this.ensure();
    return this.muted;
  }

  stopThemeAudio() {
    if (this.musicTimer !== null) window.clearTimeout(this.musicTimer);
    if (this.duckTimer !== null) window.clearTimeout(this.duckTimer);
    this.musicTimer = null;
    this.duckTimer = null;
    for (const node of [...this.ambientNodes, ...this.musicNodes]) {
      try {
        if (typeof node.stop === "function") node.stop();
      } catch {}
      try {
        node.disconnect();
      } catch {}
    }
    this.ambientNodes = [];
    this.musicNodes = [];
    for (const bus of [this.ambientGain, this.musicGain]) {
      try {
        bus?.disconnect();
      } catch {}
    }
    this.ambientGain = null;
    this.musicGain = null;
    this.themeAudioActive = false;
    this.musicLevel = 0;
    this.musicStep = 0;
  }

  startThemeAudio() {
    if (!this.ctx || this.muted) return;
    this.stopThemeAudio();
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const music = {
      hunting: { gain: 0.042, beatMs: 620, wave: "sine", notes: [146.83, 196, 220, 261.63, 220, 196, 174.61, 196] },
      fishing: { gain: 0.045, beatMs: 570, wave: "triangle", notes: [174.61, 220, 261.63, 329.63, 293.66, 261.63, 220, 196] },
      space: { gain: 0.035, beatMs: 500, wave: "sawtooth", notes: [110, 146.83, 164.81, 220, 196, 164.81, 146.83, 130.81] },
      wizard: { gain: 0.04, beatMs: 610, wave: "sine", notes: [174.61, 220, 261.63, 349.23, 293.66, 261.63, 220, 196] },
    }[this.theme] || { gain: 0.04, beatMs: 600, wave: "sine", notes: [146.83, 196, 220, 261.63, 220, 196, 174.61, 196] };
    this.musicBaseGain = music.gain;
    this.ambientGain = ctx.createGain();
    this.ambientGain.gain.setValueAtTime(0.0001, now);
    this.ambientGain.gain.linearRampToValueAtTime(this.theme === "space" ? 0.027 : 0.034, now + 1.1);
    this.ambientGain.connect(ctx.destination);
    this.musicGain = ctx.createGain();
    this.musicLevel = this.musicBaseGain;
    this.musicGain.gain.setValueAtTime(this.musicLevel, now);
    this.musicGain.connect(ctx.destination);
    this.themeAudioActive = true;

    if (this.theme === "hunting" || this.theme === "fishing") {
      const length = Math.floor(ctx.sampleRate * 2);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        const edge = Math.min(1, i / 512, (length - 1 - i) / 512);
        data[i] = (Math.random() * 2 - 1) * Math.max(0, edge);
      }
      const water = this.theme === "fishing";
      const noise = ctx.createBufferSource();
      const filter = ctx.createBiquadFilter();
      const bedGain = ctx.createGain();
      noise.buffer = buffer;
      noise.loop = true;
      filter.type = water ? "bandpass" : "lowpass";
      filter.frequency.setValueAtTime(water ? 780 : 430, now);
      filter.Q.value = water ? 0.58 : 0.7;
      bedGain.gain.value = water ? 0.46 : 0.34;
      noise.connect(filter);
      filter.connect(bedGain);
      bedGain.connect(this.ambientGain);
      noise.start(now);
      this.ambientNodes.push(noise, filter, bedGain);
    } else if (this.theme === "space") {
      const engineFilter = ctx.createBiquadFilter();
      const engineGain = ctx.createGain();
      engineFilter.type = "lowpass";
      engineFilter.frequency.value = 165;
      engineGain.gain.value = 0.28;
      engineFilter.connect(engineGain);
      engineGain.connect(this.ambientGain);
      this.ambientNodes.push(engineFilter, engineGain);
      [43.65, 65.41].forEach((frequency, index) => {
        const engine = ctx.createOscillator();
        engine.type = index ? "triangle" : "sawtooth";
        engine.frequency.value = frequency;
        engine.connect(engineFilter);
        engine.start(now);
        this.ambientNodes.push(engine);
      });
    } else {
      [174.61, 261.63].forEach((frequency, index) => {
        const shimmer = ctx.createOscillator();
        const shimmerGain = ctx.createGain();
        shimmer.type = index ? "triangle" : "sine";
        shimmer.frequency.value = frequency;
        shimmerGain.gain.value = 0.08;
        shimmer.connect(shimmerGain);
        shimmerGain.connect(this.ambientGain);
        shimmer.start(now);
        this.ambientNodes.push(shimmer, shimmerGain);
      });
    }
    this.scheduleMusicNote(music);
  }

  scheduleMusicNote(profile) {
    if (!this.ctx || !this.themeAudioActive || this.muted) return;
    if (this.ctx.state !== "running") {
      this.musicTimer = window.setTimeout(() => this.scheduleMusicNote(profile), profile.beatMs);
      return;
    }
    const now = this.ctx.currentTime;
    const note = profile.notes[this.musicStep % profile.notes.length];
    const oscillator = this.ctx.createOscillator();
    const envelope = this.ctx.createGain();
    const duration = profile.beatMs / 1000 * 0.86;
    oscillator.type = profile.wave;
    oscillator.frequency.setValueAtTime(note, now);
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.linearRampToValueAtTime(0.62, now + 0.07);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(envelope);
    envelope.connect(this.musicGain);
    oscillator.onended = () => {
      try {
        oscillator.disconnect();
        envelope.disconnect();
      } catch {}
      this.musicNodes = this.musicNodes.filter((node) => node !== oscillator && node !== envelope);
    };
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
    this.musicNodes.push(oscillator, envelope);
    this.musicStep++;
    if (this.musicStep % 4 === 0) {
      const bass = this.ctx.createOscillator();
      const bassGain = this.ctx.createGain();
      bass.type = "sine";
      bass.frequency.setValueAtTime(note / 2, now);
      bassGain.gain.setValueAtTime(0.0001, now);
      bassGain.gain.linearRampToValueAtTime(0.18, now + 0.1);
      bassGain.gain.exponentialRampToValueAtTime(0.0001, now + profile.beatMs / 1000 * 2.7);
      bass.connect(bassGain);
      bassGain.connect(this.musicGain);
      bass.onended = () => {
        try {
          bass.disconnect();
          bassGain.disconnect();
        } catch {}
        this.musicNodes = this.musicNodes.filter((node) => node !== bass && node !== bassGain);
      };
      bass.start(now);
      bass.stop(now + profile.beatMs / 1000 * 2.72);
      this.musicNodes.push(bass, bassGain);
    }
    this.musicTimer = window.setTimeout(() => this.scheduleMusicNote(profile), profile.beatMs);
  }

  duckMusic() {
    if (!this.musicGain || !this.ctx || this.muted) return;
    if (this.duckTimer !== null) window.clearTimeout(this.duckTimer);
    const gain = this.musicGain.gain;
    const now = this.ctx.currentTime;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(this.musicLevel, now);
    this.musicLevel = this.musicBaseGain * 0.28;
    gain.linearRampToValueAtTime(this.musicLevel, now + 0.04);
    this.duckTimer = window.setTimeout(() => {
      if (!this.musicGain || !this.ctx || this.muted) return;
      const restoreAt = this.ctx.currentTime;
      gain.cancelScheduledValues(restoreAt);
      gain.setValueAtTime(this.musicLevel, restoreAt);
      gain.linearRampToValueAtTime(this.musicBaseGain, restoreAt + 0.28);
      this.musicLevel = this.musicBaseGain;
      this.duckTimer = null;
    }, 380);
  }

  getStatus() {
    return {
      theme: this.theme,
      muted: this.muted,
      unlocked: this.unlocked,
      contextState: this.ctx?.state || "not-created",
      musicActive: this.themeAudioActive,
      musicNodes: this.musicNodes.length,
      ambientNodes: this.ambientNodes.length,
      musicGain: Number(this.musicLevel.toFixed(4)),
    };
  }

  flipper() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.055);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  bumper(pitchIndex = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (this.theme === "fishing") {
      this.splash();
      return;
    }
    if (this.theme === "space") {
      const pew = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      pew.type = "sawtooth";
      pew.frequency.setValueAtTime(1040 + pitchIndex * 85, now);
      pew.frequency.exponentialRampToValueAtTime(150, now + 0.105);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2800, now);
      filter.frequency.exponentialRampToValueAtTime(620, now + 0.105);
      gain.gain.setValueAtTime(0.19, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      pew.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      pew.start(now);
      pew.stop(now + 0.115);
      return;
    }
    const flavors = {
      hunting: { freqs: [587.33, 698.46, 880.0], wave: "sine", thump: "square" },
      space: { freqs: [440, 622.25, 830.61], wave: "triangle", thump: "sawtooth" },
      fishing: { freqs: [392, 523.25, 659.25], wave: "sine", thump: "triangle" },
      wizard: { freqs: [392, 587.33, 783.99], wave: "triangle", thump: "square" },
    };
    const flavor = flavors[this.theme] || flavors.hunting;
    const freqs = flavor.freqs;
    const base = freqs[pitchIndex % freqs.length];

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = flavor.wave;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.03, now + 0.14);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);

    const thump = ctx.createOscillator();
    const tGain = ctx.createGain();
    thump.type = flavor.thump;
    thump.frequency.setValueAtTime(140, now);
    thump.frequency.exponentialRampToValueAtTime(48, now + 0.05);
    tGain.gain.setValueAtTime(0.14, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    thump.connect(tGain);
    tGain.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.06);
  }

  slingshot() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(125, now + 0.08);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  rollover(index = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(notes[index % notes.length], now);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  targetHit() {
    if (this.theme === "space") {
      this.laserShot();
      return;
    }
    if (this.theme === "wizard") {
      this.wizardChime();
      return;
    }
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(740, now);
    osc.frequency.setValueAtTime(1046.5, now + 0.045);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  laserShot(variant = Math.floor(Math.random() * 4)) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const shots = [
      { type: "sawtooth", start: 1420, end: 230 },
      { type: "square", start: 620, end: 1880 },
      { type: "triangle", start: 980, end: 340 },
      { type: "sawtooth", start: 420, end: 1320 },
    ];
    const shot = shots[Math.abs(variant) % shots.length];
    const oscillator = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const envelope = ctx.createGain();
    oscillator.type = shot.type;
    oscillator.frequency.setValueAtTime(shot.start, now);
    oscillator.frequency.exponentialRampToValueAtTime(shot.end, now + 0.095);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2600, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + 0.1);
    envelope.gain.setValueAtTime(0.16, now);
    envelope.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    oscillator.connect(filter);
    filter.connect(envelope);
    envelope.connect(ctx.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.12);
  }

  wizardChime(noteIndex = Math.floor(Math.random() * 4)) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const base = notes[Math.abs(noteIndex) % notes.length];
    [base, base * 1.5].forEach((frequency, index) => {
      const oscillator = ctx.createOscillator();
      const envelope = ctx.createGain();
      oscillator.type = index ? "sine" : "triangle";
      oscillator.frequency.setValueAtTime(frequency, now);
      envelope.gain.setValueAtTime(0.0001, now);
      envelope.gain.linearRampToValueAtTime(index ? 0.07 : 0.11, now + 0.025);
      envelope.gain.exponentialRampToValueAtTime(0.0001, now + (index ? 0.42 : 0.29));
      oscillator.connect(envelope);
      envelope.connect(ctx.destination);
      oscillator.start(now);
      oscillator.stop(now + (index ? 0.44 : 0.31));
    });
  }

  // Rising whoosh + elk bugle sweep for the 360° Loop-de-Loop!
  loopWhoosh() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (this.theme === "space") {
      const length = Math.floor(ctx.sampleRate * 0.72);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        const fade = Math.sin((i / length) * Math.PI) ** 0.7;
        data[i] = (Math.random() * 2 - 1) * fade;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = "bandpass";
      noiseFilter.frequency.setValueAtTime(320, now);
      noiseFilter.frequency.exponentialRampToValueAtTime(2400, now + 0.65);
      noiseFilter.Q.value = 0.7;
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.12, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.73);

      const sweep = ctx.createOscillator();
      const sweepFilter = ctx.createBiquadFilter();
      const sweepGain = ctx.createGain();
      sweep.type = "sawtooth";
      sweep.frequency.setValueAtTime(74, now);
      sweep.frequency.exponentialRampToValueAtTime(720, now + 0.62);
      sweepFilter.type = "lowpass";
      sweepFilter.frequency.setValueAtTime(440, now);
      sweepFilter.frequency.exponentialRampToValueAtTime(2600, now + 0.62);
      sweepGain.gain.setValueAtTime(0.09, now);
      sweepGain.gain.exponentialRampToValueAtTime(0.001, now + 0.69);
      sweep.connect(sweepFilter);
      sweepFilter.connect(sweepGain);
      sweepGain.connect(ctx.destination);
      sweep.start(now);
      sweep.stop(now + 0.7);
      return;
    }
    if (this.theme === "wizard") {
      this.wizardChime(2);
      const sweep = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const envelope = ctx.createGain();
      sweep.type = "sine";
      sweep.frequency.setValueAtTime(180, now);
      sweep.frequency.exponentialRampToValueAtTime(740, now + 0.52);
      sweep.frequency.exponentialRampToValueAtTime(360, now + 0.82);
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(950, now);
      filter.Q.value = 0.8;
      envelope.gain.setValueAtTime(0.08, now);
      envelope.gain.exponentialRampToValueAtTime(0.001, now + 0.86);
      sweep.connect(filter);
      filter.connect(envelope);
      envelope.connect(ctx.destination);
      sweep.start(now);
      sweep.stop(now + 0.88);
      return;
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.42);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.8);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(900, now);
    filter.Q.value = 2.5;
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.82);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.85);
  }

  // Grizzly Boss bash growl!
  bearRoar() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (this.theme === "space") {
      const boom = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      boom.type = "sine";
      boom.frequency.setValueAtTime(108, now);
      boom.frequency.exponentialRampToValueAtTime(29, now + 0.42);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(480, now);
      filter.frequency.exponentialRampToValueAtTime(95, now + 0.42);
      gain.gain.setValueAtTime(0.34, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
      boom.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      boom.start(now);
      boom.stop(now + 0.47);
      return;
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.28);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  elkBugle() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const vibrato = ctx.createOscillator();
    const gain = ctx.createGain();
    const vibratoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    osc.type = "sine";
    osc.frequency.setValueAtTime(390, now);
    osc.frequency.exponentialRampToValueAtTime(1120, now + 0.4);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.88);
    vibrato.type = "sine";
    vibrato.frequency.setValueAtTime(5.4, now);
    vibratoGain.gain.setValueAtTime(16, now);
    vibrato.connect(vibratoGain);
    vibratoGain.connect(osc.frequency);
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1450, now);
    filter.Q.value = 1.15;
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    vibrato.start(now);
    vibrato.stop(now + 0.92);
    osc.start(now);
    osc.stop(now + 0.92);
  }

  turkeyGobble() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 5; i++) {
      const start = now + i * 0.072;
      const gobble = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const envelope = ctx.createGain();
      gobble.type = "sawtooth";
      gobble.frequency.setValueAtTime(690 - i * 50, start);
      gobble.frequency.exponentialRampToValueAtTime(330 + i * 22, start + 0.052);
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(840, start);
      filter.Q.value = 1.8;
      envelope.gain.setValueAtTime(0.11, start);
      envelope.gain.exponentialRampToValueAtTime(0.001, start + 0.06);
      gobble.connect(filter);
      filter.connect(envelope);
      envelope.connect(ctx.destination);
      gobble.start(start);
      gobble.stop(start + 0.065);
    }
  }

  // Yellowstone River water splash when casting or trout leaps
  splash() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.22);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + 0.2);
    filter.Q.value = 1.2;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  // Fly-fishing reel z-z-z-z-z! click burst when hooking a trout
  fishReel() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 8; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.032;
      osc.type = "square";
      osc.frequency.setValueAtTime(920 + i * 45, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.022);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.025);
    }
  }

  plunger(power = 0.8) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(110 + power * 80, now);
    osc.frequency.exponentialRampToValueAtTime(360 + power * 180, now + 0.13);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  kickout() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(170, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.24);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  fanfare() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (this.theme === "space") {
      const notes = [293.66, 369.99, 466.16, 622.25];
      notes.forEach((frequency, index) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        const start = now + index * 0.105;
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(frequency, start);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1450, start);
        filter.Q.value = 0.8;
        gain.gain.setValueAtTime(0.15, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.35);
      });
      return;
    }
    const seq = [392.0, 523.25, 659.25, 783.99, 1046.5];
    seq.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      const t = now + i * 0.075;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }

  drain() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const seq = [330, 277.18, 220, 164.81];
    seq.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      const t = now + i * 0.09;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  spinnerClick() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (this.theme === "fishing") {
      this.fishReel();
      return;
    }
    if (this.theme === "space") {
      for (let i = 0; i < 6; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + i * 0.026;
        osc.type = "square";
        osc.frequency.setValueAtTime(1780 - i * 115 + Math.random() * 70, start);
        osc.frequency.exponentialRampToValueAtTime(670 + i * 22, start + 0.018);
        gain.gain.setValueAtTime(0.07, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.022);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.024);
      }
      return;
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1400 + Math.random() * 260, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.025);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.032);
  }

  spiralWhoosh() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.55);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.95);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.98);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.0);
  }

  lockChime(lockNum = 1) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const base = 392 * (1 + lockNum * 0.18);
    [base, base * 1.25, base * 1.5].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      const t = now + i * 0.08;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  tilt() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(92, now);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.46);
  }
}

window.PinballSound = PinballSound;
