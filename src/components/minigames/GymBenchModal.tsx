import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Dumbbell, MousePointerClick, Trophy, X } from 'lucide-react';
import { DEFAULT_AVATAR } from '../../game/constants';
import {
  BenchPressHitResult,
  GYM_TARGET_REPS,
  calculateGymHealthGain,
  calculateGymStrengthGain,
  evaluateBenchPressHit,
  getGymRatingLabel,
  getGymStrengthInfo,
} from '../../game/minigames';
import { AvatarConfig } from '../../game/types';
import { playGymLift } from '../../game/sound';
import { Stylized3DHeadContent } from '../AvatarPortrait';

interface GymBenchModalProps {
  avatar?: AvatarConfig;
  age: number;
  gender?: 'M' | 'F';
  characterName: string;
  strengthScore?: number;
  onComplete: (result: { gain: number; reps: number; perfectReps: number; rating: string }) => void;
  onClose: () => void;
}

export const GymBenchModal: React.FC<GymBenchModalProps> = ({
  avatar: rawAvatar,
  age,
  gender,
  characterName,
  strengthScore = 0,
  onComplete,
  onClose,
}) => {
  const avatar: AvatarConfig = { ...DEFAULT_AVATAR, ...(rawAvatar || {}) };
  const effectiveGender = gender || avatar.gender || 'M';
  const strengthInfo = getGymStrengthInfo(strengthScore);

  const [reps, setReps] = useState(0);
  const [totalScore, setTotalScore] = useState(0);
  const [perfectReps, setPerfectReps] = useState(0);
  const [isPressing, setIsPressing] = useState(false);
  const [lastHit, setLastHit] = useState<BenchPressHitResult | null>(null);

  const animStartRef = useRef<number>(performance.now());
  const finished = reps >= GYM_TARGET_REPS;
  const pressTimerRef = useRef<number | null>(null);
  const cycleMs = Math.max(980, 1650 - reps * 55);

  useEffect(() => {
    animStartRef.current = performance.now();
  }, [reps]);

  useEffect(() => {
    return () => {
      if (pressTimerRef.current) window.clearTimeout(pressTimerRef.current);
    };
  }, []);

  const handlePress = useCallback(() => {
    if (finished || isPressing) return;
    const elapsed = (performance.now() - animStartRef.current) % cycleMs;
    const phase = elapsed / cycleMs;
    const barPos = phase <= 0.5 ? 2 + phase * 2 * 96 : 2 + (2 - phase * 2) * 96;
    const hit = evaluateBenchPressHit(barPos);
    const nextReps = reps + 1;
    setIsPressing(true);
    setLastHit(hit);
    setReps(nextReps);
    setTotalScore((prev) => prev + hit.score);
    if (hit.quality === 'perfect') {
      setPerfectReps((prev) => prev + 1);
    }

    playGymLift(nextReps >= GYM_TARGET_REPS ? 'finish' : hit.quality);

    if (pressTimerRef.current) window.clearTimeout(pressTimerRef.current);
    pressTimerRef.current = window.setTimeout(() => {
      setIsPressing(false);
    }, 240);
  }, [cycleMs, finished, isPressing, reps]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        if (!finished) {
          e.preventDefault();
          handlePress();
        }
      } else if (e.code === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finished, handlePress, onClose]);

  const earnedGain = calculateGymHealthGain(totalScore, reps, GYM_TARGET_REPS);
  const earnedStrength = calculateGymStrengthGain(Math.max(1, earnedGain), perfectReps);
  const ratingLabel = getGymRatingLabel(earnedGain);
  const progressPct = Math.round((reps / GYM_TARGET_REPS) * 100);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gym-minigame-title"
      data-testid="gym-minigame-modal"
      className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
    >
      <div
        data-testid="gym-minigame-card"
        className="w-full max-w-xl rounded-xl border border-[#D4AF37]/35 bg-[#121216] shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between gap-2 bg-[#15151B]">
          <div className="flex items-center gap-2 min-w-0">
            <Dumbbell className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <h3
              id="gym-minigame-title"
              className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] leading-tight break-words"
            >
              Academia · Supino Reto
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar mini-game de academia"
            className="p-1.5 rounded-lg border border-white/10 bg-[#1B1B23] hover:bg-[#252530] text-[#D6D2CA] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Fixed No-Scroll Body */}
        <div data-testid="gym-minigame-body" className="p-3 sm:p-4 space-y-2.5">
          {/* Pontuação de Força (sem peso) */}
          <div
            data-testid="gym-strength-hud"
            className="rounded-lg border border-[#D4AF37]/30 bg-[#191610] px-3 py-2 flex items-center justify-between gap-2 text-xs"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Dumbbell className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
              <span className="font-bold text-[#F4F1EA] break-words">
                Força · Nível {strengthInfo.level}
              </span>
            </div>
            <span
              data-testid="gym-strength-score"
              className="font-mono-num font-bold text-[#D4AF37] whitespace-nowrap"
            >
              {strengthInfo.score} pontos
            </span>
          </div>

          {/* Symmetric 3-column Session HUD */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-white/8 bg-[#17171D] py-1.5 px-2">
              <div className="text-[10px] text-[#9C978E]">Repetições</div>
              <div data-testid="gym-reps-count" className="font-mono-num text-sm font-bold text-[#F4F1EA]">
                {reps}/{GYM_TARGET_REPS}
              </div>
            </div>
            <div className="rounded-lg border border-white/8 bg-[#17171D] py-1.5 px-2">
              <div className="text-[10px] text-[#9C978E]">Perfeitas</div>
              <div className="font-mono-num text-sm font-bold text-emerald-400">
                {perfectReps}
              </div>
            </div>
            <div className="rounded-lg border border-white/8 bg-[#17171D] py-1.5 px-2">
              <div className="text-[10px] text-[#9C978E]">Pontuação</div>
              <div className="font-mono-num text-sm font-bold text-[#D4AF37]">
                {totalScore}
              </div>
            </div>
          </div>

          {/* Interactive Bench Press Visual Stage (Tap directly here to lift) */}
          <div
            role="button"
            tabIndex={finished ? -1 : 0}
            aria-label="Toque na tela para levantar o supino e pontuar"
            data-testid="gym-stage-tap-area"
            onClick={() => !finished && handlePress()}
            onKeyDown={(e) => {
              if (!finished && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                handlePress();
              }
            }}
            className={`relative rounded-xl border bg-[#0D0D12] overflow-hidden select-none transition-colors ${
              !finished
                ? 'border-[#D4AF37]/40 hover:border-[#D4AF37]/75 active:scale-[0.995] cursor-pointer'
                : 'border-white/10'
            }`}
          >
            <svg
              viewBox="0 16 440 248"
              className="w-full h-44 sm:h-52 block"
              role="img"
              aria-label="Personagem realizando supino com braços flutuantes"
            >
              <defs>
                <radialGradient id="gymSpotlight" cx="50%" cy="42%" r="60%">
                  <stop offset="0%" stopColor="#2A241A" stopOpacity="0.55" />
                  <stop offset="65%" stopColor="#121218" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#09090D" stopOpacity="1" />
                </radialGradient>
                <linearGradient id="benchLeather" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#1B1316" />
                  <stop offset="50%" stopColor="#2B181E" />
                  <stop offset="100%" stopColor="#181114" />
                </linearGradient>
                <linearGradient id="barMetal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F5F5F7" />
                  <stop offset="45%" stopColor="#A1A1AA" />
                  <stop offset="100%" stopColor="#52525B" />
                </linearGradient>
                <linearGradient id="armShade" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor={avatar.skinTone} />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
                </linearGradient>
                <linearGradient id="plateIron" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#27272A" />
                  <stop offset="45%" stopColor="#3F3F46" />
                  <stop offset="100%" stopColor="#18181B" />
                </linearGradient>
              </defs>

              {/* Gym Floor & Spotlight */}
              <rect width="440" height="280" fill="url(#gymSpotlight)" />
              <g stroke="#FFFFFF" strokeOpacity="0.04" strokeWidth="1">
                <line x1="0" y1="70" x2="440" y2="70" />
                <line x1="0" y1="140" x2="440" y2="140" />
                <line x1="0" y1="210" x2="440" y2="210" />
                <line x1="110" y1="0" x2="110" y2="280" />
                <line x1="220" y1="0" x2="220" y2="280" />
                <line x1="330" y1="0" x2="330" y2="280" />
              </g>

              {/* Bench Press Steel Rack Frame */}
              <rect x="132" y="138" width="176" height="12" rx="4" fill="#27272E" stroke="#3F3F48" strokeWidth="1" />
              <rect x="122" y="114" width="16" height="58" rx="4" fill="#1F1F26" stroke="#52525B" strokeWidth="1.2" />
              <rect x="302" y="114" width="16" height="58" rx="4" fill="#1F1F26" stroke="#52525B" strokeWidth="1.2" />
              <circle cx="130" cy="126" r="3" fill="#D4AF37" />
              <circle cx="310" cy="126" r="3" fill="#D4AF37" />

              {/* Padded Leather Bench */}
              <rect
                x="176"
                y="26"
                width="88"
                height="232"
                rx="18"
                fill="url(#benchLeather)"
                stroke="#7F1D1D"
                strokeOpacity="0.55"
                strokeWidth="2"
              />
              {/* Subtle leather stitching */}
              <rect
                x="184"
                y="34"
                width="72"
                height="216"
                rx="12"
                fill="none"
                stroke="#D4AF37"
                strokeOpacity="0.14"
                strokeWidth="1"
                strokeDasharray="4 4"
              />

              {/* Subtle bench shadow under character head */}
              <ellipse cx="220" cy="112" rx="34" ry="38" fill="#000000" fillOpacity="0.35" />

              {/* CHARACTER FACE (Stylized 3D Cartoon Head lying on bench) */}
              <g transform="translate(174, 46) scale(0.58)">
                <Stylized3DHeadContent
                  uid="gym_bench_3d"
                  avatar={avatar}
                  age={age}
                  gender={effectiveGender}
                  alive={true}
                  isPressingEffort={isPressing}
                />
                {isPressing && (
                  <g fill="#38BDF8" opacity="0.88">
                    <path d="M 22 52 Q 17 62 22 66 Q 27 62 22 52 Z" />
                    <path d="M 138 56 Q 133 66 138 70 Q 143 66 138 56 Z" />
                  </g>
                )}
              </g>

              {/* FLOATING MODELED 2D ARMS + BARBELL GROUP (animated smoothly up & toward viewer on press!) */}
              <g
                style={{
                  transformOrigin: '220px 175px',
                  transform: isPressing ? 'translateY(-26px) scale(1.08)' : 'translateY(8px) scale(0.98)',
                  transition: 'transform 190ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                {/* Drop shadow on bench underneath bar */}
                <ellipse
                  cx="220"
                  cy="198"
                  rx={isPressing ? 155 : 135}
                  ry={isPressing ? 12 : 7}
                  fill="#000000"
                  fillOpacity={isPressing ? 0.25 : 0.48}
                />

                {/* Left Floating Modeled Arm (sculpted deltoid -> bicep -> forearm -> wrist wrap) */}
                <g>
                  {/* Floating upper arm / bicep */}
                  <path
                    d="M116 226 C104 206 112 182 130 176 C146 171 160 184 156 202 C152 218 136 236 116 226 Z"
                    fill={avatar.skinTone}
                    stroke="#000000"
                    strokeOpacity="0.28"
                    strokeWidth="1.5"
                  />
                  {/* Bicep contour highlight */}
                  <path
                    d="M123 190 C130 183 142 184 146 194"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeOpacity="0.26"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  {/* Forearm extending to barbell */}
                  <path
                    d="M132 186 C130 170 135 156 146 154 C157 152 163 166 160 184 C157 195 135 196 132 186 Z"
                    fill={avatar.skinTone}
                    stroke="#000000"
                    strokeOpacity="0.24"
                    strokeWidth="1.4"
                  />
                  {/* Athletic Wrist Wrap */}
                  <rect x="134" y="160" width="24" height="10" rx="4" fill="#991B1B" stroke="#D4AF37" strokeWidth="1" />
                </g>

                {/* Right Floating Modeled Arm */}
                <g>
                  <path
                    d="M324 226 C336 206 328 182 310 176 C294 171 280 184 284 202 C288 218 304 236 324 226 Z"
                    fill={avatar.skinTone}
                    stroke="#000000"
                    strokeOpacity="0.28"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M317 190 C310 183 298 184 294 194"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeOpacity="0.26"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <path
                    d="M308 186 C310 170 305 156 294 154 C283 152 277 166 280 184 C283 195 305 196 308 186 Z"
                    fill={avatar.skinTone}
                    stroke="#000000"
                    strokeOpacity="0.24"
                    strokeWidth="1.4"
                  />
                  <rect x="282" y="160" width="24" height="10" rx="4" fill="#991B1B" stroke="#D4AF37" strokeWidth="1" />
                </g>

                {/* Steel Chrome Barbell Shaft */}
                <rect x="38" y="150" width="364" height="11" rx="5.5" fill="url(#barMetal)" stroke="#27272A" strokeWidth="1" />
                {/* Knurling grip texture */}
                <line x1="125" y1="155.5" x2="170" y2="155.5" stroke="#3F3F46" strokeWidth="4" strokeDasharray="2 2" opacity="0.55" />
                <line x1="270" y1="155.5" x2="315" y2="155.5" stroke="#3F3F46" strokeWidth="4" strokeDasharray="2 2" opacity="0.55" />

                {/* Dynamic Left & Right Weight Plates (Starts with 1 plate per side at Level 1, +1 plate per side per strength level) */}
                <g
                  data-testid="gym-plates-per-side"
                  data-plates-per-side={strengthInfo.platesPerSide}
                >
                  {/* Collar clamps */}
                  <rect x="98" y="146" width="8" height="19" rx="2" fill="#D4AF37" />
                  <rect x="334" y="146" width="8" height="19" rx="2" fill="#D4AF37" />

                  {Array.from({ length: strengthInfo.platesPerSide }).map((_, idx) => {
                    const plateW = Math.max(10, 15 - idx);
                    const plateH = Math.max(46, 84 - idx * 8);
                    const plateY = 155.5 - plateH / 2;
                    const leftX = 83 - idx * 14;
                    const rightX = 342 + idx * 14;
                    const strokeColor =
                      idx === 0
                        ? '#D4AF37'
                        : idx === 1
                        ? '#991B1B'
                        : idx === 2
                        ? '#E5E7EB'
                        : idx === 3
                        ? '#F59E0B'
                        : '#10B981';
                    return (
                      <g key={idx}>
                        <rect
                          data-testid={`gym-plate-left-${idx}`}
                          x={leftX}
                          y={plateY}
                          width={plateW}
                          height={plateH}
                          rx="3.5"
                          fill="url(#plateIron)"
                          stroke={strokeColor}
                          strokeWidth="1.4"
                        />
                        <rect
                          data-testid={`gym-plate-right-${idx}`}
                          x={rightX}
                          y={plateY}
                          width={plateW}
                          height={plateH}
                          rx="3.5"
                          fill="url(#plateIron)"
                          stroke={strokeColor}
                          strokeWidth="1.4"
                        />
                      </g>
                    );
                  })}
                </g>

                {/* Modeled Hands & Fingers Gripping the Bar */}
                {/* Left Hand */}
                <g>
                  <rect x="133" y="145" width="26" height="18" rx="6" fill={avatar.skinTone} stroke="#000000" strokeOpacity="0.3" strokeWidth="1.2" />
                  <line x1="140" y1="146" x2="140" y2="162" stroke="#000000" strokeOpacity="0.18" strokeWidth="1.2" />
                  <line x1="146" y1="146" x2="146" y2="162" stroke="#000000" strokeOpacity="0.18" strokeWidth="1.2" />
                  <line x1="152" y1="146" x2="152" y2="162" stroke="#000000" strokeOpacity="0.18" strokeWidth="1.2" />
                </g>
                {/* Right Hand */}
                <g>
                  <rect x="281" y="145" width="26" height="18" rx="6" fill={avatar.skinTone} stroke="#000000" strokeOpacity="0.3" strokeWidth="1.2" />
                  <line x1="288" y1="146" x2="288" y2="162" stroke="#000000" strokeOpacity="0.18" strokeWidth="1.2" />
                  <line x1="294" y1="146" x2="294" y2="162" stroke="#000000" strokeOpacity="0.18" strokeWidth="1.2" />
                  <line x1="300" y1="146" x2="300" y2="162" stroke="#000000" strokeOpacity="0.18" strokeWidth="1.2" />
                </g>
              </g>
            </svg>

            {/* Initial On-Screen Click/Tap Hint Overlay over the character stage */}
            {!finished && reps === 0 && (
              <div
                data-testid="gym-tap-hint"
                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-black/30"
              >
                <div className="flex flex-col items-center gap-1.5 rounded-xl border border-[#D4AF37]/65 bg-[#0D0D12]/90 px-3.5 py-2.5 shadow-xl">
                  <span className="relative flex h-9 w-9 items-center justify-center">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#D4AF37]/45" />
                    <span className="relative inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#D4AF37]/20 border border-[#D4AF37] text-[#F5D061]">
                      <MousePointerClick className="w-4.5 h-4.5" />
                    </span>
                  </span>
                  <span className="text-[11px] font-bold text-[#F4F1EA] text-center leading-tight">
                    Toque aqui na zona dourada para pontuar
                  </span>
                </div>
              </div>
            )}

            {/* Instant Feedback Floating Badge (non-blocking) */}
            {lastHit && (
              <div className="pointer-events-none absolute top-3 inset-x-0 flex justify-center">
                <span
                  className={`px-3 py-1 rounded-md text-xs font-bold shadow-lg border ${
                    lastHit.quality === 'perfect'
                      ? 'bg-emerald-950/90 border-emerald-500/60 text-emerald-300'
                      : lastHit.quality === 'good'
                      ? 'bg-amber-950/90 border-[#D4AF37]/60 text-[#D4AF37]'
                      : 'bg-red-950/90 border-red-500/60 text-red-200'
                  }`}
                >
                  {lastHit.label} +{lastHit.score} pontos
                </span>
              </div>
            )}
          </div>

          {/* Series Progress Bar */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[#A6A199]">Progresso da Série</span>
              <span className="font-mono-num text-[#D4AF37] font-semibold">{progressPct}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#991B1B] to-[#D4AF37] transition-all duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {!finished ? (
            /* Timing Rhythm Bar + Push CTA */
            <div className="space-y-2">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-[#9C978E]">
                  <span>Ritmo do Supino</span>
                  <span className="text-[#D4AF37]">Zona Ideal: centro dourado</span>
                </div>
                <div className="relative h-6 rounded-lg border border-white/12 bg-[#18181F] overflow-hidden">
                  {/* Good zone 20..80 */}
                  <div
                    className="absolute inset-y-0 bg-amber-500/18"
                    style={{ left: '20%', width: '60%' }}
                  />
                  {/* Perfect sweet spot 36..64 */}
                  <div
                    className="absolute inset-y-0 bg-emerald-500/35 border-x border-[#D4AF37]/70"
                    style={{ left: '36%', width: '28%' }}
                  />
                  {/* Moving indicator (pure CSS GPU compositor sweep, zero JS rAF loop) */}
                  <div
                    key={reps}
                    className="pointer-events-none absolute inset-0 gym-bar-sweep"
                    style={{ animationDuration: `${cycleMs}ms` }}
                  >
                    <div className="absolute top-0.5 bottom-0.5 left-0 w-2.5 -ml-1.25 rounded-full bg-[#F4F1EA] shadow-[0_0_10px_rgba(212,175,55,0.9)]" />
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2 rounded-lg border border-white/12 bg-[#1A1A22] hover:bg-[#23232D] text-xs font-semibold text-[#C5C0B8] cursor-pointer"
              >
                Desistir
              </button>
            </div>
          ) : (
            /* Completion Summary */
            <div className="rounded-xl border border-emerald-500/45 bg-[#101F17] p-3 space-y-2.5">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <div>
                  <div className="text-xs sm:text-sm font-bold text-[#F4F1EA]">{ratingLabel}!</div>
                  <div className="text-[11px] text-emerald-300">
                    {GYM_TARGET_REPS} repetições · {perfectReps} perfeitas · +{earnedStrength} pontos de Força
                  </div>
                </div>
              </div>
              <button
                type="button"
                data-testid="gym-finish-btn"
                onClick={() =>
                  onComplete({
                    gain: earnedGain,
                    reps: GYM_TARGET_REPS,
                    perfectReps,
                    rating: ratingLabel,
                  })
                }
                className="w-full py-2.5 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] text-[#09090B] text-xs sm:text-sm font-bold cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Concluir Treino</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
