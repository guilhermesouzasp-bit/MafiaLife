import { assetPath } from './assetPath';
const SOUND_MUTE_KEY = 'mafia_life_sound_muted_v1';
const SOUND_AMBIENCE_KEY = 'mafia_life_sound_ambience_v1';

let sharedAudioCtx: AudioContext | null = null;

interface AmbienceNodes {
  masterGain: GainNode;
  noiseSource: AudioBufferSourceNode;
  droneOsc1: OscillatorNode;
  droneOsc2: OscillatorNode;
  droneOsc3: OscillatorNode;
  lfoOsc: OscillatorNode;
}

let activeAmbience: AmbienceNodes | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctor();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function isSoundMuted(): boolean {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(SOUND_MUTE_KEY) === '1';
    }
  } catch {
    // ignore storage errors
  }
  return false;
}

export function setSoundMuted(muted: boolean): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SOUND_MUTE_KEY, muted ? '1' : '0');
    }
  } catch {
    // ignore storage errors
  }
  if (muted) {
    stopAmbienceNodes();
    stopPoliceSiren();
  } else if (isAmbienceEnabled()) {
    startAmbienceNodes();
  }
}

export function toggleSoundMuted(): boolean {
  const next = !isSoundMuted();
  setSoundMuted(next);
  if (!next) {
    playUiClick();
  }
  return next;
}

export function isAmbienceEnabled(): boolean {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(SOUND_AMBIENCE_KEY) === '1';
    }
  } catch {
    // ignore storage errors
  }
  return false;
}

export function setAmbienceEnabled(enabled: boolean): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SOUND_AMBIENCE_KEY, enabled ? '1' : '0');
    }
  } catch {
    // ignore storage errors
  }
  if (enabled && !isSoundMuted()) {
    startAmbienceNodes();
  } else {
    stopAmbienceNodes();
  }
}

export function toggleAmbience(): boolean {
  const next = !isAmbienceEnabled();
  if (next && isSoundMuted()) {
    setSoundMuted(false);
  }
  setAmbienceEnabled(next);
  playUiClick();
  return next;
}

export function syncAmbienceOnInteraction(): void {
  if (isAmbienceEnabled() && !isSoundMuted() && !activeAmbience) {
    startAmbienceNodes();
  }
}

function stopAmbienceNodes(): void {
  if (!activeAmbience) return;
  try {
    const ctx = sharedAudioCtx;
    const nodes = activeAmbience;
    activeAmbience = null;
    if (ctx) {
      const now = ctx.currentTime;
      nodes.masterGain.gain.cancelScheduledValues(now);
      nodes.masterGain.gain.setValueAtTime(Math.max(0.0001, nodes.masterGain.gain.value), now);
      nodes.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      window.setTimeout(() => {
        try {
          nodes.noiseSource.stop();
          nodes.droneOsc1.stop();
          nodes.droneOsc2.stop();
          nodes.droneOsc3.stop();
          nodes.lfoOsc.stop();
          nodes.masterGain.disconnect();
        } catch {
          // already stopped
        }
      }, 400);
    }
  } catch {
    activeAmbience = null;
  }
}

function startAmbienceNodes(): void {
  if (activeAmbience || isSoundMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(0.026, ctx.currentTime + 1.2);
    masterGain.connect(ctx.destination);

    // 1. Soft Noir rain (filtered pink/brown noise loop)
    const bufferSeconds = 3;
    const length = ctx.sampleRate * bufferSeconds;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.03 * white) / 1.03;
      data[i] = lastOut * 2.4;
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = buffer;
    noiseSource.loop = true;

    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 680;
    rainFilter.Q.value = 0.55;

    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.72;

    noiseSource.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(masterGain);

    // 2. Warm distant Noir minor-9th pad (D2, A2, F3) with slow breathing LFO
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 340;
    padFilter.Q.value = 0.8;

    const padGain = ctx.createGain();
    padGain.gain.value = 0.24;

    const droneOsc1 = ctx.createOscillator();
    droneOsc1.type = 'sine';
    droneOsc1.frequency.value = 73.42; // D2

    const droneOsc2 = ctx.createOscillator();
    droneOsc2.type = 'triangle';
    droneOsc2.frequency.value = 110.0; // A2

    const droneOsc3 = ctx.createOscillator();
    droneOsc3.type = 'sine';
    droneOsc3.frequency.value = 174.61; // F3

    const lfoOsc = ctx.createOscillator();
    lfoOsc.type = 'sine';
    lfoOsc.frequency.value = 0.08;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 95;
    lfoOsc.connect(lfoGain);
    lfoGain.connect(padFilter.frequency);

    droneOsc1.connect(padFilter);
    droneOsc2.connect(padFilter);
    droneOsc3.connect(padFilter);
    padFilter.connect(padGain);
    padGain.connect(masterGain);

    noiseSource.start();
    droneOsc1.start();
    droneOsc2.start();
    droneOsc3.start();
    lfoOsc.start();

    activeAmbience = {
      masterGain,
      noiseSource,
      droneOsc1,
      droneOsc2,
      droneOsc3,
      lfoOsc,
    };
  } catch {
    activeAmbience = null;
  }
}

function playTone(
  freq: number,
  duration: number,
  options?: {
    type?: OscillatorType;
    volume?: number;
    endFreq?: number;
    delay?: number;
    attack?: number;
    filterFreq?: number;
  }
): void {
  if (isSoundMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime + (options?.delay ?? 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = options?.type ?? 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (options?.endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, options.endFreq), now + duration);
    }

    const vol = options?.volume ?? 0.055;
    const attack = options?.attack ?? 0.012;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    if (options?.filterFreq) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(options.filterFreq, now);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }

    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.025);
  } catch {
    // Ignore autoplay / AudioContext restrictions
  }
}

/** Subtle crisp tactile tap for UI buttons */
export function playUiClick(): void {
  playTone(540, 0.048, { type: 'triangle', volume: 0.032, endFreq: 390, filterFreq: 1800, attack: 0.005 });
}

/** Velvety double-step navigation chime for switching tabs */
export function playTabSwitch(): void {
  playTone(392, 0.05, { type: 'sine', volume: 0.028, endFreq: 440, attack: 0.006 });
  playTone(587.33, 0.07, { type: 'triangle', volume: 0.024, delay: 0.028, endFreq: 523.25, filterFreq: 1600 });
}

/** Smooth slide sound for mobile bottom-sheet drawer */
export function playDrawerToggle(open: boolean): void {
  if (open) {
    playTone(240, 0.08, { type: 'sine', volume: 0.032, endFreq: 420, attack: 0.008 });
    playTone(480, 0.09, { type: 'triangle', volume: 0.024, delay: 0.04, endFreq: 560, filterFreq: 1700 });
  } else {
    playTone(420, 0.075, { type: 'sine', volume: 0.028, endFreq: 230, attack: 0.006 });
  }
}

/** Subtle glass resonance for opening modals */
export function playModalOpen(): void {
  playTone(330, 0.14, { type: 'sine', volume: 0.032, endFreq: 349.23 });
  playTone(659.25, 0.16, { type: 'sine', volume: 0.02, delay: 0.03 });
}

/** Deep Noir timepiece chime for advancing 1 month (+) */
export function playAdvanceMonth(): void {
  playTone(196, 0.14, { type: 'triangle', volume: 0.05, endFreq: 220, filterFreq: 1200 });
  playTone(293.66, 0.18, { type: 'sine', volume: 0.042, delay: 0.055, endFreq: 329.63 });
  playTone(587.33, 0.12, { type: 'sine', volume: 0.018, delay: 0.095 });
}

/** Celebratory vintage brass arpeggio for birthdays */
export function playBirthdayFanfare(): void {
  playTone(392.0, 0.14, { type: 'triangle', volume: 0.05, filterFreq: 1600 });
  playTone(493.88, 0.15, { type: 'triangle', volume: 0.05, delay: 0.08, filterFreq: 1800 });
  playTone(587.33, 0.18, { type: 'triangle', volume: 0.055, delay: 0.16, filterFreq: 2000 });
  playTone(783.99, 0.34, { type: 'sine', volume: 0.05, delay: 0.24 });
}

/** Regal mafia chord progression for promotions & joining a family */
export function playPromotionFanfare(): void {
  playTone(220, 0.35, { type: 'triangle', volume: 0.055, filterFreq: 1100 });
  playTone(329.63, 0.28, { type: 'triangle', volume: 0.05, delay: 0.07, filterFreq: 1500 });
  playTone(440, 0.3, { type: 'triangle', volume: 0.052, delay: 0.14, filterFreq: 1800 });
  playTone(554.37, 0.42, { type: 'sine', volume: 0.052, delay: 0.21 });
}

/** Bright metallic double-coin clink when earning/receiving money */
export function playCashGain(): void {
  playTone(987.77, 0.09, { type: 'triangle', volume: 0.05, endFreq: 1174.66, filterFreq: 3200 });
  playTone(1318.51, 0.18, { type: 'sine', volume: 0.046, delay: 0.07, endFreq: 1567.98 });
  playTone(1975.53, 0.12, { type: 'sine', volume: 0.02, delay: 0.11 });
}

/** Soft low register note when spending money */
export function playCashSpend(): void {
  playTone(440, 0.08, { type: 'triangle', volume: 0.042, endFreq: 330, filterFreq: 1500 });
  playTone(311, 0.12, { type: 'sine', volume: 0.036, delay: 0.05, endFreq: 246.94 });
}

/** Luxury boutique chime for store & asset purchases */
export function playPurchaseChime(): void {
  playTone(659.25, 0.11, { type: 'triangle', volume: 0.048, filterFreq: 2400 });
  playTone(880, 0.14, { type: 'sine', volume: 0.045, delay: 0.065 });
  playTone(1318.51, 0.22, { type: 'sine', volume: 0.038, delay: 0.13 });
}

/** Warm triumphant brass-like chord for wins & milestones */
export function playSuccess(): void {
  playTone(440, 0.14, { type: 'triangle', volume: 0.05, filterFreq: 1800 });
  playTone(554.37, 0.16, { type: 'triangle', volume: 0.05, delay: 0.065, filterFreq: 2000 });
  playTone(659.25, 0.26, { type: 'sine', volume: 0.054, delay: 0.13 });
}

/** Muted low double thud for blocked actions or failures */
export function playError(): void {
  playTone(175, 0.11, { type: 'sawtooth', volume: 0.034, endFreq: 135, filterFreq: 680 });
  playTone(132, 0.15, { type: 'sawtooth', volume: 0.032, delay: 0.085, endFreq: 102, filterFreq: 580 });
}

/** Moody low crime / mafia operation stinger */
export function playCrimeAction(): void {
  playTone(146.83, 0.17, { type: 'sawtooth', volume: 0.04, endFreq: 130.81, filterFreq: 720 });
  playTone(220, 0.24, { type: 'triangle', volume: 0.045, delay: 0.075, endFreq: 196, filterFreq: 1200 });
}

const POLICE_SIREN_AUDIO_SRC =
  assetPath('/assets/aistudio/freesound_community-police-siren-one-loop-loop-able-104019_08ea79ee.mp3');

let policeSirenAudio: HTMLAudioElement | null = null;
let policeSirenStopTimer: number | null = null;

/** Stops the arrest police siren MP3 if it is currently playing */
export function stopPoliceSiren(): void {
  if (policeSirenStopTimer !== null) {
    window.clearTimeout(policeSirenStopTimer);
    policeSirenStopTimer = null;
  }
  if (!policeSirenAudio) return;
  try {
    policeSirenAudio.pause();
    policeSirenAudio.currentTime = 0;
  } catch {
    // Ignore audio teardown errors
  }
}

let sirenFallbackTimer: number | null = null;

function stopFallbackSiren(): void {
  if (sirenFallbackTimer !== null && typeof window !== 'undefined') {
    window.clearInterval(sirenFallbackTimer);
    sirenFallbackTimer = null;
  }
}

function playFallbackSiren(): void {
  if (isSoundMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    stopFallbackSiren();
    let cycles = 0;
    const triggerWail = () => {
      if (isSoundMuted() || cycles >= 4) {
        stopFallbackSiren();
        return;
      }
      cycles += 1;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1800;
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.55);
      osc.frequency.exponentialRampToValueAtTime(620, now + 1.1);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.028, now + 0.08);
      gain.gain.setValueAtTime(0.028, now + 0.98);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.12);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.15);
    };
    triggerWail();
    sirenFallbackTimer = window.setInterval(triggerWail, 1180);
  } catch {
    // Ignore audio errors
  }
}

/** Plays the attached police siren MP3 strictly when the player is arrested (at a comfortable volume) */
export function playPoliceSiren(): void {
  if (isSoundMuted() || typeof window === 'undefined') return;
  stopPoliceSiren();
  stopFallbackSiren();

  if (typeof Audio === 'undefined') {
    playFallbackSiren();
    return;
  }

  try {
    if (!policeSirenAudio) {
      policeSirenAudio = new Audio(POLICE_SIREN_AUDIO_SRC);
      policeSirenAudio.preload = 'auto';
      policeSirenAudio.loop = false;
    }
    const audio = policeSirenAudio;
    let fallbackStarted = false;
    const startFallbackOnce = () => {
      if (fallbackStarted) return;
      fallbackStarted = true;
      playFallbackSiren();
    };
    audio.onerror = startFallbackOnce;
    try {
      if (audio.readyState > 0) {
        audio.currentTime = 0;
      } else {
        audio.load();
      }
    } catch {
      // Ignore seek error before metadata loads
    }
    audio.volume = 0.16;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        startFallbackOnce();
      });
    }
    // Safety cap so a looping sample never plays endlessly after the arrest alert
    policeSirenStopTimer = window.setTimeout(() => {
      stopPoliceSiren();
      stopFallbackSiren();
    }, 6500);
  } catch {
    playFallbackSiren();
  }
}

/** Dramatic event popup chord (D minor noir sting) */
export function playEventPopup(): void {
  playTone(293.66, 0.24, { type: 'triangle', volume: 0.048, filterFreq: 1400 });
  playTone(349.23, 0.26, { type: 'sine', volume: 0.042, delay: 0.05 });
  playTone(440, 0.3, { type: 'sine', volume: 0.042, delay: 0.1 });
  playTone(146.83, 0.34, { type: 'sine', volume: 0.035, delay: 0.02 });
}

/** Warm gentle bell for romance & family interactions */
export function playHeartChime(): void {
  playTone(523.25, 0.15, { type: 'sine', volume: 0.042 });
  playTone(659.25, 0.22, { type: 'sine', volume: 0.042, delay: 0.075 });
  playTone(783.99, 0.2, { type: 'sine', volume: 0.024, delay: 0.14 });
}

/** Realistic filtered-noise paper page flip rustle for the 2D Book Mini-game */
export function playPageFlip(): void {
  if (isSoundMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const duration = 0.17;
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.sin(Math.PI * t) * (1 - 0.35 * t);
      data[i] = (Math.random() * 2 - 1) * env * 0.45;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(3100, ctx.currentTime + duration * 0.65);
    filter.frequency.exponentialRampToValueAtTime(1100, ctx.currentTime + duration);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
    noise.stop(ctx.currentTime + duration + 0.01);
  } catch {
    // Ignore audio context restrictions
  }
}

/** Barbell iron lift sound for the Gym Bench Press Mini-game */
export function playGymLift(quality: 'perfect' | 'good' | 'weak' | 'finish'): void {
  if (quality === 'finish') {
    playSuccess();
    return;
  }
  if (quality === 'perfect') {
    playTone(540, 0.11, { type: 'triangle', volume: 0.055, endFreq: 660, filterFreq: 2000 });
    playTone(810, 0.09, { type: 'sine', volume: 0.038, delay: 0.04 });
  } else if (quality === 'good') {
    playTone(380, 0.11, { type: 'triangle', volume: 0.05, endFreq: 450, filterFreq: 1500 });
  } else {
    playTone(210, 0.13, { type: 'sine', volume: 0.048, endFreq: 170 });
  }
}

/** Som dramático de morte quando o personagem do jogador morre */
export function playDeathSound(): void {
  playTone(146.83, 1.05, { type: 'triangle', volume: 0.1, endFreq: 110, filterFreq: 900 });
  playTone(73.42, 1.15, { type: 'sine', volume: 0.11, endFreq: 55 });
  playTone(293.66, 0.42, { type: 'sawtooth', volume: 0.045, delay: 0.04, endFreq: 277.18, filterFreq: 800 });
  playTone(220.0, 0.5, { type: 'triangle', volume: 0.06, delay: 0.16, endFreq: 196.0, filterFreq: 900 });
  playTone(174.61, 0.65, { type: 'triangle', volume: 0.065, delay: 0.34, endFreq: 146.83, filterFreq: 850 });
  playTone(110.0, 0.95, { type: 'sawtooth', volume: 0.05, delay: 0.52, endFreq: 82.41, filterFreq: 620 });
  playTone(55.0, 1.1, { type: 'sine', volume: 0.085, delay: 0.58, endFreq: 44.0 });
}

/** Mechanical steel dial tick for the Rotating Safe Cracking mini-game.
 *  proximity01 = 1.0 when on the exact secret number (deep resonant tumbler clunk),
 *  0.6..0.9 when very close, 0 when far away (light metallic click). */
export function playSafeDialTick(proximity01: number): void {
  const p = Math.max(0, Math.min(1, proximity01));
  if (p >= 0.96) {
    // Heavy steel tumbler drop — unmistakable acoustic tell for the exact password number!
    playTone(175, 0.085, { type: 'triangle', volume: 0.075, endFreq: 98, filterFreq: 920 });
    playTone(920, 0.055, { type: 'sine', volume: 0.045, delay: 0.012, endFreq: 640 });
    return;
  }
  if (p >= 0.65) {
    // Warm resonant metallic notch when very close (1-2 ticks away)
    playTone(320 + p * 140, 0.045, { type: 'triangle', volume: 0.044, endFreq: 210, filterFreq: 1400 });
    return;
  }
  // Standard light steel ratchet click
  playTone(760 + p * 180, 0.022, { type: 'triangle', volume: 0.022, endFreq: 520, filterFreq: 2100 });
}

/** Satisfying heavy lock pin engaging when confirming a correct combination number */
export function playSafeTumblerClick(): void {
  playTone(260, 0.08, { type: 'triangle', volume: 0.07, endFreq: 180, filterFreq: 1200 });
  playTone(680, 0.11, { type: 'sine', volume: 0.055, delay: 0.05, endFreq: 880 });
}

/** Vault bolt sliding open when full combination is cracked */
export function playSafeUnlock(): void {
  playTone(220, 0.12, { type: 'triangle', volume: 0.065, endFreq: 165, filterFreq: 900 });
  playTone(523.25, 0.14, { type: 'sine', volume: 0.055, delay: 0.09 });
  playTone(659.25, 0.18, { type: 'sine', volume: 0.055, delay: 0.17 });
  playTone(783.99, 0.25, { type: 'sine', volume: 0.05, delay: 0.25 });
}

/** Boxing punch impact sound (jab vs heavy cross/hook) */
export function playBoxingPunch(heavy = false): void {
  if (heavy) {
    playTone(135, 0.14, { type: 'sawtooth', volume: 0.072, endFreq: 52, filterFreq: 520 });
    playTone(260, 0.07, { type: 'triangle', volume: 0.05, endFreq: 95, filterFreq: 900 });
  } else {
    playTone(210, 0.075, { type: 'triangle', volume: 0.052, endFreq: 88, filterFreq: 850 });
  }
}

/** Boxing glove guard block thud */
export function playBoxingBlock(): void {
  playTone(160, 0.06, { type: 'sine', volume: 0.045, endFreq: 110, filterFreq: 600 });
}

/** Classic brass boxing ring bell */
export function playBoxingBell(): void {
  if (isSoundMuted()) return;
  // Sino do ringue: três batidas de ferro, ganhando ou perdendo a luta.
  for (const delay of [0, 0.32, 0.64]) {
    playTone(880, 0.45, { type: 'sine', volume: 0.06, delay, endFreq: 872 });
    playTone(1320, 0.35, { type: 'triangle', volume: 0.036, delay: delay + 0.01, endFreq: 1310, filterFreq: 2600 });
    playTone(1760, 0.28, { type: 'sine', volume: 0.02, delay: delay + 0.02 });
  }
}

/** Porta de cela de metal fechando: condenação no Jurídico, sem sirene. */
export function playPrisonCellDoor(): void {
  if (isSoundMuted()) return;
  stopPoliceSiren();
  // Deslize pesado das grades e batida metálica final com trava.
  playNoiseBurst(0, 0.32, 'bandpass', 900, 320, 1.1, 0.055, 'sin');
  playTone(118, 0.28, { type: 'sawtooth', volume: 0.075, delay: 0.3, endFreq: 46, filterFreq: 620 });
  playTone(740, 0.16, { type: 'square', volume: 0.028, delay: 0.31, endFreq: 210, filterFreq: 1800 });
  playTone(1560, 0.1, { type: 'triangle', volume: 0.02, delay: 0.42, endFreq: 980, filterFreq: 2800 });
  playTone(96, 0.2, { type: 'triangle', volume: 0.06, delay: 0.46, endFreq: 52, filterFreq: 420 });
}

/** Realistic ivory casino die impact on wool felt over mahogany table */
export function playDiceBounce(intensity = 0.7): void {
  if (isSoundMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const clamped = Math.max(0.12, Math.min(1, intensity));
    const jitter = 0.9 + Math.random() * 0.22;

    // 1. Crisp ivory-resin transient click (short filtered noise burst)
    const clickDur = 0.022;
    const clickLen = Math.max(1, Math.floor(ctx.sampleRate * clickDur));
    const clickBuf = ctx.createBuffer(1, clickLen, ctx.sampleRate);
    const clickData = clickBuf.getChannelData(0);
    for (let i = 0; i < clickLen; i++) {
      const env = Math.exp(-i / (clickLen * 0.22));
      clickData[i] = (Math.random() * 2 - 1) * env;
    }
    const clickSrc = ctx.createBufferSource();
    clickSrc.buffer = clickBuf;

    const clickBp = ctx.createBiquadFilter();
    clickBp.type = 'bandpass';
    clickBp.frequency.setValueAtTime((2400 + clamped * 950) * jitter, now);
    clickBp.Q.value = 2.6;

    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.14 * clamped, now);
    clickGain.gain.exponentialRampToValueAtTime(0.0008, now + clickDur);

    clickSrc.connect(clickBp);
    clickBp.connect(clickGain);
    clickGain.connect(ctx.destination);
    clickSrc.start(now);
    clickSrc.stop(now + clickDur + 0.005);

    // 2. Felt-damped mahogany table thud (hollow wood body)
    const woodOsc = ctx.createOscillator();
    woodOsc.type = 'triangle';
    woodOsc.frequency.setValueAtTime((225 + clamped * 95) * jitter, now);
    woodOsc.frequency.exponentialRampToValueAtTime(86 * jitter, now + 0.042);

    const woodLp = ctx.createBiquadFilter();
    woodLp.type = 'lowpass';
    woodLp.frequency.setValueAtTime(760 + clamped * 380, now);

    const woodGain = ctx.createGain();
    woodGain.gain.setValueAtTime(0.0001, now);
    woodGain.gain.linearRampToValueAtTime(0.095 * clamped, now + 0.003);
    woodGain.gain.exponentialRampToValueAtTime(0.0006, now + 0.048);

    woodOsc.connect(woodLp);
    woodLp.connect(woodGain);
    woodGain.connect(ctx.destination);
    woodOsc.start(now);
    woodOsc.stop(now + 0.055);

    // 3. Extra wooden rail clack on hard bounce
    if (clamped >= 0.65) {
      const railOsc = ctx.createOscillator();
      railOsc.type = 'sine';
      railOsc.frequency.setValueAtTime(1180 * jitter, now + 0.004);
      railOsc.frequency.exponentialRampToValueAtTime(640 * jitter, now + 0.026);
      const railGain = ctx.createGain();
      railGain.gain.setValueAtTime(0.04 * clamped, now + 0.004);
      railGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.028);
      railOsc.connect(railGain);
      railGain.connect(ctx.destination);
      railOsc.start(now + 0.004);
      railOsc.stop(now + 0.032);
    }
  } catch {
    // Ignore audio context restrictions
  }
}

/** Realistic dice cup shake & launch rattle before the die hits the felt */
export function playDiceRollShake(): void {
  if (isSoundMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const offsets = [0, 0.048, 0.092, 0.145];
    offsets.forEach((delay, idx) => {
      const now = ctx.currentTime + delay;
      const intensity = 0.42 + idx * 0.14;
      const dur = 0.024;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1750 + idx * 340 + Math.random() * 220, now);
      bp.Q.value = 3.0;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.09 * intensity, now);
      gain.gain.exponentialRampToValueAtTime(0.0006, now + dur);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + dur + 0.005);
    });
  } catch {
    // Ignore audio context restrictions
  }
}

/** Subtle final felt settle tap when the die stops flat on the table */
export function playDiceSettle(): void {
  playDiceBounce(0.24);
}

let babyLaughAudio: HTMLAudioElement | null = null;
const BABY_LAUGH_AUDIO_SRC = assetPath('/assets/aistudio/risada_de_bb_46b6e8c0.mp3');

function playBabyGiggleSynth(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const syllables = [
      { delay: 0.0, start: 640, peak: 980, end: 760, dur: 0.085 },
      { delay: 0.1, start: 720, peak: 1120, end: 840, dur: 0.09 },
      { delay: 0.205, start: 680, peak: 1060, end: 800, dur: 0.085 },
      { delay: 0.305, start: 780, peak: 1240, end: 940, dur: 0.115 },
    ];
    syllables.forEach((s) => {
      const now = ctx.currentTime + s.delay;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      overtone.type = 'sine';

      osc.frequency.setValueAtTime(s.start, now);
      osc.frequency.exponentialRampToValueAtTime(s.peak, now + s.dur * 0.48);
      osc.frequency.exponentialRampToValueAtTime(s.end, now + s.dur);

      overtone.frequency.setValueAtTime(s.start * 1.98, now);
      overtone.frequency.exponentialRampToValueAtTime(s.peak * 1.96, now + s.dur * 0.48);
      overtone.frequency.exponentialRampToValueAtTime(s.end * 1.95, now + s.dur);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1450, now);
      filter.Q.value = 1.6;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.068, now + 0.016);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + s.dur);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.value = 0.28;

      osc.connect(filter);
      overtone.connect(overtoneGain);
      overtoneGain.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + s.dur + 0.02);
      overtone.stop(now + s.dur + 0.02);
    });
  } catch {
    // Ignore audio context restrictions
  }
}

/** Efeito sonoro alegre de risada de bebê para ações que deixam o bebê feliz */
export function playBabyGiggle(): void {
  if (isSoundMuted()) return;
  if (typeof window === 'undefined' || typeof Audio === 'undefined') {
    playBabyGiggleSynth();
    return;
  }
  try {
    if (!babyLaughAudio) {
      babyLaughAudio = new Audio(BABY_LAUGH_AUDIO_SRC);
      babyLaughAudio.preload = 'auto';
    }
    babyLaughAudio.currentTime = 0;
    babyLaughAudio.volume = 0.22;
    const playPromise = babyLaughAudio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        playBabyGiggleSynth();
      });
    }
  } catch {
    playBabyGiggleSynth();
  }
}

/** Efeito sonoro suave de soninho / canção de ninar para Tirar Soneca */
export function playSleepyLullaby(): void {
  if (isSoundMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    // Soft descending music-box lullaby notes (G5 -> E5 -> C5 -> G4)
    const notes = [
      { delay: 0.0, freq: 783.99, dur: 0.24, vol: 0.036 },
      { delay: 0.16, freq: 659.25, dur: 0.26, vol: 0.034 },
      { delay: 0.34, freq: 523.25, dur: 0.32, vol: 0.032 },
      { delay: 0.52, freq: 392.0, dur: 0.42, vol: 0.026 },
    ];
    notes.forEach((n) => {
      playTone(n.freq, n.dur, {
        type: 'sine',
        volume: n.vol,
        delay: n.delay,
        attack: 0.035,
        filterFreq: 1350,
      });
    });

    // Gentle sleepy sigh breeze
    const now = ctx.currentTime + 0.18;
    const dur = 0.45;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      data[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * t) * 0.25;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520, now);
    lp.frequency.exponentialRampToValueAtTime(240, now + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.028, now);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + dur);
    noise.connect(lp);
    lp.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur + 0.02);
  } catch {
    // Ignore audio context restrictions
  }
}

/** Som realista de folha de calendário virando/rasgando ao avançar o mês */
export function playCalendarFlip(): void {
  if (isSoundMuted()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const duration = 0.22;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.pow(Math.sin(Math.PI * t), 1.3) * (1 - 0.25 * t);
      data[i] = (Math.random() * 2 - 1) * env * 0.6;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(3400, now + duration * 0.55);
    filter.frequency.exponentialRampToValueAtTime(1150, now + duration);
    filter.Q.value = 1.25;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.095, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration + 0.02);

    // Subtle desk calendar click when the new sheet settles
    playTone(420, 0.045, { type: 'triangle', volume: 0.026, delay: 0.16, endFreq: 260, filterFreq: 1300 });
  } catch {
    // Ignore audio context restrictions
  }
}

/** Helper interno para rajadas de ruído filtrado (efeitos foley orgânicos) */
function playNoiseBurst(
  delay: number,
  duration: number,
  filterType: BiquadFilterType,
  freqStart: number,
  freqEnd: number,
  q: number,
  volume: number,
  shape: 'exp' | 'sin' = 'exp'
): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = shape === 'sin' ? Math.sin(Math.PI * t) : Math.exp(-t * 5.2);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(40, freqStart), now);
    if (freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    filter.Q.value = q;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0.0005, volume), now);
    gain.gain.exponentialRampToValueAtTime(0.0004, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.015);
  } catch {
    // Ignore audio context restrictions
  }
}

/** Futebol / brincar na rua / educação física: chute em bola de couro + quiques no chão */
export function playSoccerKick(): void {
  if (isSoundMuted()) return;
  // Chute forte na bola de couro
  playTone(175, 0.13, { type: 'sine', volume: 0.11, endFreq: 56, attack: 0.004 });
  playTone(95, 0.11, { type: 'triangle', volume: 0.07, endFreq: 42, attack: 0.003, filterFreq: 380 });
  playNoiseBurst(0, 0.055, 'bandpass', 950, 320, 1.4, 0.09);
  // Quique 1
  playTone(148, 0.09, { type: 'sine', volume: 0.068, delay: 0.24, endFreq: 58, attack: 0.003 });
  playNoiseBurst(0.24, 0.04, 'bandpass', 720, 280, 1.6, 0.045);
  // Quique 2 (mais leve)
  playTone(136, 0.075, { type: 'sine', volume: 0.045, delay: 0.42, endFreq: 62, attack: 0.003 });
  playNoiseBurst(0.42, 0.032, 'bandpass', 640, 260, 1.6, 0.03);
}

/** Ouvir música: chiado suave de agulha no vinil + acorde quente de jazz */
export function playVinylMusic(): void {
  if (isSoundMuted()) return;
  playNoiseBurst(0, 0.35, 'highpass', 3200, 2400, 0.7, 0.016, 'sin');
  // Acorde Dm9 suave estilo piano elétrico vintage
  const chord = [293.66, 349.23, 440.0, 523.25, 659.25];
  chord.forEach((f, idx) => {
    playTone(f, 0.52, {
      type: idx === 0 ? 'triangle' : 'sine',
      volume: 0.024,
      delay: 0.06 + idx * 0.045,
      attack: 0.03,
      filterFreq: 1650,
    });
  });
}

/** Meditação: tigela tibetana ressonante com harmônicos lentos e respiração suave */
export function playMeditationBowl(): void {
  if (isSoundMuted()) return;
  playTone(256, 0.95, { type: 'sine', volume: 0.046, attack: 0.06, endFreq: 254 });
  playTone(258.5, 0.9, { type: 'sine', volume: 0.026, attack: 0.07, delay: 0.01 });
  playTone(768, 0.65, { type: 'sine', volume: 0.018, attack: 0.04, delay: 0.02 });
  playNoiseBurst(0.12, 0.65, 'lowpass', 480, 260, 0.9, 0.022, 'sin');
}

/** Círculos sociais: brinde de taças de cristal */
export function playSocialToast(): void {
  if (isSoundMuted()) return;
  // Toque principal de taça de cristal
  playTone(2340, 0.34, { type: 'sine', volume: 0.036, attack: 0.002, endFreq: 2320 });
  playTone(3510, 0.24, { type: 'sine', volume: 0.02, attack: 0.002 });
  playTone(4680, 0.14, { type: 'sine', volume: 0.012, attack: 0.002 });
  // Segundo toque leve
  playTone(2490, 0.22, { type: 'sine', volume: 0.022, delay: 0.14, attack: 0.002 });
  playTone(3735, 0.16, { type: 'sine', volume: 0.012, delay: 0.14, attack: 0.002 });
}

/** Lazer e descanso: arpejo calmo de violão + brisa leve */
export function playLeisureBreeze(): void {
  if (isSoundMuted()) return;
  const notes = [261.63, 329.63, 392.0, 493.88];
  notes.forEach((f, idx) => {
    playTone(f, 0.36, {
      type: 'triangle',
      volume: 0.03,
      delay: idx * 0.065,
      attack: 0.012,
      filterFreq: 1400,
    });
  });
  playNoiseBurst(0.08, 0.45, 'bandpass', 620, 340, 0.9, 0.018, 'sin');
}

/** Estudo / aula / lição de casa: folhear caderno + risco suave de lápis no papel */
export function playStudyWrite(): void {
  if (isSoundMuted()) return;
  playPageFlip();
  playNoiseBurst(0.18, 0.075, 'bandpass', 2600, 3600, 1.9, 0.034, 'sin');
  playNoiseBurst(0.28, 0.065, 'bandpass', 2400, 3300, 2.0, 0.028, 'sin');
  playNoiseBurst(0.37, 0.085, 'bandpass', 2700, 3700, 1.8, 0.03, 'sin');
}

/** Atividades escolares / trabalho em grupo: xilofone alegre de madeira */
export function playKidsPlayful(): void {
  if (isSoundMuted()) return;
  const melody = [523.25, 659.25, 783.99, 1046.5];
  melody.forEach((f, idx) => {
    playTone(f, 0.14, { type: 'sine', volume: 0.038, delay: idx * 0.068, attack: 0.005 });
    playTone(f * 2, 0.06, { type: 'triangle', volume: 0.012, delay: idx * 0.068, attack: 0.004 });
  });
}

/** Trabalho / recados / matrícula: carimbo mecânico em mesa de escritório */
export function playWorkStamp(): void {
  if (isSoundMuted()) return;
  playTone(185, 0.075, { type: 'triangle', volume: 0.072, endFreq: 78, attack: 0.003, filterFreq: 680 });
  playNoiseBurst(0, 0.045, 'bandpass', 1400, 620, 1.4, 0.06);
  playTone(580, 0.055, { type: 'sine', volume: 0.025, delay: 0.08, endFreq: 420 });
}

/** Consulta médica / psicólogo: batida calma de estetoscópio ("tum-tum") */
export function playMedicalCheckup(): void {
  if (isSoundMuted()) return;
  playTone(92, 0.11, { type: 'sine', volume: 0.085, endFreq: 46, attack: 0.008 });
  playTone(76, 0.1, { type: 'sine', volume: 0.07, delay: 0.16, endFreq: 40, attack: 0.008 });
  playTone(94, 0.1, { type: 'sine', volume: 0.068, delay: 0.44, endFreq: 45, attack: 0.008 });
  playTone(78, 0.09, { type: 'sine', volume: 0.054, delay: 0.6, endFreq: 40, attack: 0.008 });
}

/** Academia / musculação: choque metálico realista de anilhas de ferro */
export function playGymClank(): void {
  if (isSoundMuted()) return;
  playTone(420, 0.12, { type: 'triangle', volume: 0.052, endFreq: 195, attack: 0.002, filterFreq: 1800 });
  playTone(1120, 0.16, { type: 'sine', volume: 0.036, attack: 0.002, endFreq: 980 });
  playTone(1680, 0.11, { type: 'sine', volume: 0.022, delay: 0.015 });
  playNoiseBurst(0, 0.055, 'highpass', 1600, 900, 1.3, 0.055);
  playTone(1040, 0.1, { type: 'sine', volume: 0.024, delay: 0.16 });
}

/** Treino de boxe: soco seco no saco de couro + gongo leve */
export function playBoxingWorkout(): void {
  if (isSoundMuted()) return;
  playNoiseBurst(0, 0.07, 'bandpass', 540, 180, 1.1, 0.1);
  playTone(145, 0.12, { type: 'triangle', volume: 0.078, endFreq: 55, attack: 0.003, filterFreq: 520 });
  playNoiseBurst(0.18, 0.075, 'bandpass', 520, 160, 1.1, 0.095);
  playTone(132, 0.13, { type: 'triangle', volume: 0.072, delay: 0.18, endFreq: 48, attack: 0.003, filterFreq: 480 });
}

/** Seleciona automaticamente o efeito sonoro realista conforme a atividade executada */
export function playActivitySound(activityType: string): void {
  if (isSoundMuted()) return;
  switch (activityType) {
    case 'baby_play_blocks':
    case 'baby_storytime':
    case 'school_daycare_play':
      playBabyGiggle();
      return;
    case 'baby_nap_care':
      playSleepyLullaby();
      return;
    case 'youth_street_play':
    case 'school_pe_sports':
      playSoccerKick();
      return;
    case 'dev_music':
      playVinylMusic();
      return;
    case 'dev_meditate':
      playMeditationBowl();
      return;
    case 'practice_prestige':
      playSocialToast();
      return;
    case 'relax_happiness':
      playLeisureBreeze();
      return;
    case 'study_intel':
    case 'youth_school_study':
    case 'school_class_focus':
    case 'school_extra_tutoring':
    case 'study_course':
      playStudyWrite();
      return;
    case 'school_group_project':
    case 'school_recess_friends':
      playKidsPlayful();
      return;
    case 'school_talk_teacher':
    case 'school_interact_student':
    case 'school_befriend_student':
      playHeartChime();
      return;
    case 'youth_errands':
    case 'youth_apprentice':
    case 'apply_job':
    case 'enroll_course':
    case 'toggle_job_cover':
      playWorkStamp();
      return;
    case 'medical_checkup':
    case 'psychologist_visit':
    case 'ask_parents_doctor':
    case 'ask_parents_psychologist':
      playMedicalCheckup();
      return;
    case 'train_vitality':
      playGymClank();
      return;
    case 'youth_boxing':
    case 'boxing_match':
      playBoxingWorkout();
      return;
    case 'drop_course':
    case 'quit_job':
      playCashSpend();
      return;
    default:
      playSuccess();
  }
}

/** Wooden courtroom gavel strike sound for trials and sentences */
export function playGavelStrike(): void {
  if (isSoundMuted()) return;
  playTone(170, 0.14, { type: 'triangle', volume: 0.22, endFreq: 52, attack: 0.004 });
  playTone(620, 0.045, { type: 'square', volume: 0.06, endFreq: 190, attack: 0.002, filterFreq: 1200 });
  playTone(165, 0.12, { type: 'triangle', volume: 0.16, endFreq: 48, delay: 0.19, attack: 0.004 });
}
