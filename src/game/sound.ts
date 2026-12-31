import { assetPath } from './assetPath';
import {
  BOXING_BELL_REAL_DATA_URI,
  JUDGE_GAVEL_REAL_DATA_URI,
  POLICE_SIREN_REAL_DATA_URI,
  PRISON_CELL_DOOR_REAL_DATA_URI,
} from './realSounds';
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

// Sons reais da vida real (gravações livres), sem síntese fictícia.
// Tocam pelo AudioContext compartilhado, decodificando a gravação embutida:
// o elemento <audio> com data URI gigante falhava em silêncio no celular
// (a sirene não tocava), enquanto o contexto já destravado pelos outros
// sons do jogo reproduz a gravação de verdade.
const realSoundBuffers = new Map<string, Promise<AudioBuffer | null>>();
let policeSirenSource: AudioBufferSourceNode | null = null;
let policeSirenStopTimer: number | null = null;

function decodeRealSound(src: string): Promise<AudioBuffer | null> {
  const cached = realSoundBuffers.get(src);
  if (cached) return cached;
  const promise = (async (): Promise<AudioBuffer | null> => {
    const ctx = getAudioContext();
    if (!ctx) return null;
    try {
      const base64 = src.slice(src.indexOf(',') + 1);
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      return await ctx.decodeAudioData(bytes.buffer.slice(0) as ArrayBuffer);
    } catch {
      return null;
    }
  })();
  realSoundBuffers.set(src, promise);
  return promise;
}

async function playRealSound(
  src: string,
  volume: number
): Promise<AudioBufferSourceNode | null> {
  if (isSoundMuted()) return null;
  const ctx = getAudioContext();
  if (!ctx) return null;
  const buffer = await decodeRealSound(src);
  if (!buffer || isSoundMuted()) return null;
  try {
    if (ctx.state === 'suspended') await ctx.resume().catch(() => {});
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(gain);
    gain.connect(ctx.destination);
    source.start();
    return source;
  } catch {
    return null;
  }
}

/** Stops the arrest police siren recording if it is currently playing */
export function stopPoliceSiren(): void {
  if (policeSirenStopTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(policeSirenStopTimer);
    policeSirenStopTimer = null;
  }
  if (!policeSirenSource) return;
  try {
    policeSirenSource.stop();
  } catch {
    // Ignore audio teardown errors
  }
  policeSirenSource = null;
}

/** Volume da sirene real: presente, sem estourar no celular. */
export const POLICE_SIREN_VOLUME = 0.45;
/** Volume da porta de cela real: presente, sem estourar no celular. */
export const PRISON_CELL_DOOR_VOLUME = 0.5;

/** Sirene policial real, só quando o jogador é preso cometendo crime. */
export function playPoliceSiren(): void {
  if (isSoundMuted() || typeof window === 'undefined') return;
  stopPoliceSiren();
  void playRealSound(POLICE_SIREN_REAL_DATA_URI, POLICE_SIREN_VOLUME).then((source) => {
    policeSirenSource = source;
  });
  policeSirenStopTimer = window.setTimeout(stopPoliceSiren, 6500);
}

/** Porta de cela real fechando: condenação no Jurídico, sem sirene. */
export function playPrisonCellDoor(): void {
  if (isSoundMuted() || typeof window === 'undefined') return;
  stopPoliceSiren();
  void playRealSound(PRISON_CELL_DOOR_REAL_DATA_URI, PRISON_CELL_DOOR_VOLUME);
}

/** Martelo de juiz real, quando o juiz decreta a pena. */
export function playJudgeGavel(): void {
  if (isSoundMuted() || typeof window === 'undefined') return;
  void playRealSound(JUDGE_GAVEL_REAL_DATA_URI, 0.95);
}

/** Sino de boxe real de fim de luta, ganhando ou perdendo. */
export function playBoxingBellReal(): void {
  if (isSoundMuted() || typeof window === 'undefined') return;
  void playRealSound(BOXING_BELL_REAL_DATA_URI, 0.95);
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

/** Sino de boxe: gravação real de sino de luta de verdade. */
export function playBoxingBell(): void {
  playBoxingBellReal();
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

/** Duração da música de fundo enquanto o relógio da atividade gira. */
export const LISTENING_MUSIC_DURATION_MS = 9000;

/**
 * Estilos instrumentais do século XX tocados em Ouvir Música.
 * Frases originais compostas para o jogo, sem voz e sem gravação protegida:
 * piano, contrabaixo e vassourinha sintetizados na hora pelo navegador.
 */
export const LISTENING_MUSIC_STYLES = [
  { id: 'jazz', label: 'Jazz de salão' },
  { id: 'blues', label: 'Blues de bar' },
  { id: 'ragtime', label: 'Ragtime de piano' },
  { id: 'tango', label: 'Tango de cabaré' },
] as const;

export type ListeningMusicStyleId = (typeof LISTENING_MUSIC_STYLES)[number]['id'];

interface MusicBar {
  bass: number[];
  chord: number[];
  melody: Array<[number, number, number]>;
}

interface MusicArrangement {
  bpm: number;
  swing: number;
  bars: MusicBar[];
}

const MUSIC_ARRANGEMENTS: Record<ListeningMusicStyleId, MusicArrangement> = {
  jazz: {
    bpm: 112,
    swing: 0.62,
    bars: [
      { bass: [43, 47, 50, 53], chord: [58, 62, 65], melody: [[0, 70, 0.7], [1, 74, 0.7], [2, 72, 0.7], [3, 69, 0.9]] },
      { bass: [48, 52, 55, 58], chord: [64, 67, 70], melody: [[0, 72, 0.7], [1, 76, 0.7], [2, 74, 0.7], [3, 72, 0.9]] },
      { bass: [41, 45, 48, 52], chord: [57, 60, 64], melody: [[0, 69, 0.7], [1, 72, 0.7], [2, 76, 0.7], [3, 74, 0.9]] },
      { bass: [43, 47, 50, 55], chord: [58, 62, 65], melody: [[0, 70, 0.7], [1, 69, 0.7], [2, 65, 1.6]] },
    ],
  },
  blues: {
    bpm: 92,
    swing: 0.6,
    bars: [
      { bass: [38, 45, 42, 45], chord: [54, 57, 60], melody: [[0, 62, 0.8], [1, 65, 0.8], [2, 63, 0.8], [3, 62, 1]] },
      { bass: [43, 50, 47, 50], chord: [59, 62, 65], melody: [[0, 67, 0.8], [1, 65, 0.8], [2, 62, 0.8], [3, 60, 1]] },
      { bass: [38, 45, 42, 45], chord: [54, 57, 60], melody: [[0, 62, 0.8], [1, 69, 0.8], [2, 67, 0.8], [3, 65, 1]] },
      { bass: [45, 43, 42, 38], chord: [57, 61, 64], melody: [[0, 63, 0.8], [1, 62, 0.8], [2, 57, 1.8]] },
    ],
  },
  ragtime: {
    bpm: 132,
    swing: 0.5,
    bars: [
      { bass: [36, 48, 43, 48], chord: [60, 64, 67], melody: [[0, 72, 0.45], [0.5, 76, 0.45], [1, 79, 0.45], [1.5, 76, 0.45], [2, 72, 0.45], [3, 74, 0.9]] },
      { bass: [41, 53, 48, 53], chord: [65, 69, 72], melody: [[0, 77, 0.45], [0.5, 76, 0.45], [1, 72, 0.45], [1.5, 74, 0.45], [2, 76, 0.45], [3, 72, 0.9]] },
      { bass: [43, 55, 50, 55], chord: [67, 71, 74], melody: [[0, 79, 0.45], [0.5, 76, 0.45], [1, 74, 0.45], [1.5, 71, 0.45], [2, 74, 0.45], [3, 79, 0.9]] },
      { bass: [36, 48, 43, 48], chord: [60, 64, 67], melody: [[0, 76, 0.45], [0.5, 74, 0.45], [1, 72, 0.45], [1.5, 69, 0.45], [2, 67, 0.45], [3, 72, 1.4]] },
    ],
  },
  tango: {
    bpm: 104,
    swing: 0.5,
    bars: [
      { bass: [38, 38, 45, 38], chord: [57, 62, 65], melody: [[0, 74, 0.7], [1, 72, 0.7], [2, 69, 0.7], [3, 65, 0.9]] },
      { bass: [41, 41, 48, 41], chord: [60, 65, 69], melody: [[0, 72, 0.7], [1, 74, 0.7], [2, 72, 0.7], [3, 69, 0.9]] },
      { bass: [45, 45, 52, 45], chord: [61, 64, 69], melody: [[0, 76, 0.7], [1, 73, 0.7], [2, 69, 0.7], [3, 64, 0.9]] },
      { bass: [38, 38, 45, 50], chord: [57, 62, 65], melody: [[0, 69, 0.7], [1, 65, 0.7], [2, 62, 1.8]] },
    ],
  },
};

function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

let lastListeningMusicStyle: ListeningMusicStyleId | null = null;

/**
 * Ouvir Música: música instrumental de fundo, sem voz, tocando enquanto o
 * relógio da atividade gira. Cada vez toca um estilo do século XX diferente
 * do anterior. Retorna o rótulo do estilo para mostrar na tela do relógio.
 */
export function playVinylMusic(): string {
  const candidates = LISTENING_MUSIC_STYLES.filter((style) => style.id !== lastListeningMusicStyle);
  const chosen = candidates[Math.floor(Math.random() * candidates.length)] ?? LISTENING_MUSIC_STYLES[0];
  lastListeningMusicStyle = chosen.id;
  if (isSoundMuted()) return chosen.label;

  const arrangement = MUSIC_ARRANGEMENTS[chosen.id];
  const beatSeconds = 60 / arrangement.bpm;
  const swingOffset = (beat: number) =>
    Number.isInteger(beat) ? 0 : (arrangement.swing - 0.5) * beatSeconds;

  playNoiseBurst(0, 0.4, 'highpass', 3200, 2400, 0.7, 0.012, 'sin');
  arrangement.bars.forEach((bar, barIndex) => {
    const barStart = barIndex * 4 * beatSeconds;
    bar.bass.forEach((midi, beatIndex) => {
      playTone(midiToFrequency(midi), beatSeconds * 0.92, {
        type: 'sine',
        volume: 0.062,
        delay: barStart + beatIndex * beatSeconds,
        attack: 0.008,
        filterFreq: 720,
      });
      playNoiseBurst(barStart + beatIndex * beatSeconds, 0.05, 'highpass', 5200, 4200, 0.7, 0.008, 'sin');
    });
    [0.5, 2.5].forEach((beat) => {
      bar.chord.forEach((midi) => {
        playTone(midiToFrequency(midi), beatSeconds * 0.85, {
          type: 'triangle',
          volume: 0.02,
          delay: barStart + beat * beatSeconds + swingOffset(beat),
          attack: 0.01,
          filterFreq: 1650,
        });
      });
    });
    bar.melody.forEach(([beat, midi, lengthBeats]) => {
      playTone(midiToFrequency(midi), beatSeconds * lengthBeats, {
        type: 'triangle',
        volume: 0.042,
        delay: barStart + beat * beatSeconds + swingOffset(beat),
        attack: 0.012,
        filterFreq: 2100,
      });
    });
  });
  return chosen.label;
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
export function playActivitySound(activityType: string): string | undefined {
  if (isSoundMuted() && activityType !== 'dev_music') return undefined;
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
      return playVinylMusic();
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
/** Martelo do juiz: gravação real, ao decretar a pena. */
export function playGavelStrike(): void {
  playJudgeGavel();
}
