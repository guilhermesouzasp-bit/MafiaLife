import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Dumbbell, MousePointerClick, Trophy } from 'lucide-react';
import { DEFAULT_AVATAR } from '../../game/constants';
import {
  BenchPressHitResult,
  GYM_TARGET_REPS,
  calculateGymHealthGain,
  benchPressStartsFromRight,
  calculateGymStrengthGain,
  evaluateBenchPressHit,
  getBenchPressBarPosition,
  getArmMuscleFactor,
  getGymRatingLabel,
  getGymStrengthInfo,
} from '../../game/minigames';
import { AvatarConfig } from '../../game/types';
import { playGymLift } from '../../game/sound';
import { Stylized3DHeadContent } from '../AvatarPortrait';

function buildCurvedLimbPath(
  sx: number,
  sy: number,
  ex: number,
  ey: number,
  wStart: number,
  wEnd: number,
  bulgeDir: number,
  bulgeAmt: number
): string {
  const dx = ex - sx;
  const dy = ey - sy;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const midX = (sx + ex) * 0.5;
  const midY = (sy + ey) * 0.5;
  const bX = midX + nx * bulgeDir * bulgeAmt;
  const bY = midY + ny * bulgeDir * bulgeAmt;

  const sTopX = sx + nx * wStart;
  const sTopY = sy + ny * wStart;
  const sBotX = sx - nx * wStart;
  const sBotY = sy - ny * wStart;

  const eTopX = ex + nx * wEnd;
  const eTopY = ey + ny * wEnd;
  const eBotX = ex - nx * wEnd;
  const eBotY = ey - ny * wEnd;

  const c1x = bX + nx * (wStart + wEnd) * 0.52;
  const c1y = bY + ny * (wStart + wEnd) * 0.52;
  const c2x = bX - nx * (wStart + wEnd) * 0.42;
  const c2y = bY - ny * (wStart + wEnd) * 0.42;

  return `M${sTopX.toFixed(1)} ${sTopY.toFixed(1)} Q${c1x.toFixed(1)} ${c1y.toFixed(1)} ${eTopX.toFixed(1)} ${eTopY.toFixed(1)} A${wEnd} ${wEnd} 0 0 0 ${eBotX.toFixed(1)} ${eBotY.toFixed(1)} Q${c2x.toFixed(1)} ${c2y.toFixed(1)} ${sBotX.toFixed(1)} ${sBotY.toFixed(1)} A${wStart} ${wStart} 0 0 0 ${sTopX.toFixed(1)} ${sTopY.toFixed(1)} Z`;
}

function buildLimbHighlightPath(
  sx: number,
  sy: number,
  ex: number,
  ey: number,
  offsetDir: number,
  offsetAmt: number
): string {
  const dx = ex - sx;
  const dy = ey - sy;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const p1x = sx + dx * 0.2 + nx * offsetDir * offsetAmt;
  const p1y = sy + dy * 0.2 + ny * offsetDir * offsetAmt;
  const midX = sx + dx * 0.52 + nx * offsetDir * (offsetAmt * 1.45);
  const midY = sy + dy * 0.52 + ny * offsetDir * (offsetAmt * 1.45);
  const p2x = sx + dx * 0.82 + nx * offsetDir * (offsetAmt * 0.8);
  const p2y = sy + dy * 0.82 + ny * offsetDir * (offsetAmt * 0.8);
  return `M${p1x.toFixed(1)} ${p1y.toFixed(1)} Q${midX.toFixed(1)} ${midY.toFixed(1)} ${p2x.toFixed(1)} ${p2y.toFixed(1)}`;
}

interface GymBenchModalProps {
  avatar?: AvatarConfig;
  age: number;
  gender?: 'M' | 'F';
  characterName: string;
  strengthScore?: number;
  prisonUniform?: boolean;
  onComplete: (result: { gain: number; reps: number; perfectReps: number; rating: string }) => void;
  onClose: () => void;
}

export const GymBenchModal: React.FC<GymBenchModalProps> = ({
  avatar: rawAvatar,
  age,
  gender,
  characterName,
  strengthScore = 0,
  prisonUniform = false,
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
  const [pressProgress, setPressProgress] = useState(0);
  const [lastHit, setLastHit] = useState<BenchPressHitResult | null>(null);

  const animStartRef = useRef<number>(performance.now());
  const finished = reps >= GYM_TARGET_REPS;
  const pressTimerRef = useRef<number | null>(null);
  const pressProgressRef = useRef(0);
  const pressRafRef = useRef<number | null>(null);
  const cycleMs = Math.max(980, 1650 - reps * 55);

  useEffect(() => {
    animStartRef.current = performance.now();
  }, [reps]);

  useEffect(() => {
    const target = isPressing ? 1 : 0;
    const startVal = pressProgressRef.current;
    const startTime = performance.now();
    const duration = isPressing ? 185 : 220;

    if (pressRafRef.current) cancelAnimationFrame(pressRafRef.current);

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      // Smooth ease-out-cubic for pressing, ease-in-out for lowering
      const eased = isPressing
        ? 1 - Math.pow(1 - t, 3)
        : t < 0.5
        ? 2 * t * t
        : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const val = startVal + (target - startVal) * eased;
      pressProgressRef.current = val;
      setPressProgress(val);
      if (t < 1) {
        pressRafRef.current = requestAnimationFrame(step);
      }
    };

    pressRafRef.current = requestAnimationFrame(step);
    return () => {
      if (pressRafRef.current) cancelAnimationFrame(pressRafRef.current);
    };
  }, [isPressing]);

  useEffect(() => {
    return () => {
      if (pressTimerRef.current) window.clearTimeout(pressTimerRef.current);
      if (pressRafRef.current) cancelAnimationFrame(pressRafRef.current);
    };
  }, []);

  const handlePress = useCallback(() => {
    if (finished || isPressing) return;
    const elapsed = performance.now() - animStartRef.current;
    const barPos = getBenchPressBarPosition(elapsed, cycleMs, benchPressStartsFromRight(reps));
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

  const muscleFactor = getArmMuscleFactor(strengthScore);
  const lerpM = (thin: number, muscular: number) => thin + (muscular - thin) * muscleFactor;

  // Connected anatomical joint kinematics (0 = bar near chest, 1 = arms extended overhead)
  const p = pressProgress;
  const lerp = (a: number, b: number) => a + (b - a) * p;
  const barY = lerp(164, 128);

  // Progressive full-body proportions (slim neck/traps/waist/hips/legs at 0 -> athletic V-taper at max)
  const neckHalfW = lerpM(9.2, 13.5); // slim neck proportional to scale(0.55) head
  const trapRiseY = lerpM(131.5, 120.5); // flat relaxed slope when slim, sculpted traps when strong
  const shOuter = lerpM(32.5, 60.0); // distance from center x=220 to outer shoulder edge
  const chestHalfW = lerpM(22.0, 39.5); // underarm/lat width
  const waistHalfW = lerpM(19.0, 27.5); // waist half-width
  const hipHalfW = waistHalfW + lerpM(2.2, 3.8); // shorts & pelvis always flush with waist
  const thighInnerHalfW = lerpM(5.8, 5.2);
  const thighOuterHalfW = hipHalfW - lerpM(0.4, 0.2);
  const thighKneeOuterW = lerpM(18.5, 29.0);
  const thighKneeInnerW = lerpM(7.0, 6.2);
  const shoulderCenterOffset = lerpM(25.0, 45.5);
  const shoulderTopY = lerpM(135.5, 122.5);
  const shoulderMidY = lerpM(150.0, 147.0);
  const shoulderBotY = lerpM(163.5, 168.0);
  const tankStrapInner = lerpM(10.8, 17.5);
  const tankStrapOuter = lerpM(22.5, 36.5);
  const strapClipTopY = trapRiseY - 14;
  const neckScoopY = lerpM(144.0, 141.5);
  const armholeBotY = shoulderBotY + 1.5;
  const torsoPathD = `M ${220 - neckHalfW} 112 C ${220 - neckHalfW} 120 ${220 - neckHalfW - lerpM(1.5, 4.5)} ${trapRiseY - 2} ${220 - shOuter + lerpM(9, 14)} ${shoulderTopY} C ${220 - shOuter + 2} ${shoulderTopY + 4} ${220 - shOuter} ${shoulderMidY - 8} ${220 - shOuter + 1} ${shoulderMidY} C ${220 - shOuter + 2} ${shoulderBotY - 6} ${220 - chestHalfW - 3} ${shoulderBotY - 2} ${220 - chestHalfW} ${shoulderBotY} C ${220 - chestHalfW + 1.5} 176 ${220 - waistHalfW - 1.5} 186 ${220 - waistHalfW} 196 L ${220 + waistHalfW} 196 C ${220 + waistHalfW + 1.5} 186 ${220 + chestHalfW - 1.5} 176 ${220 + chestHalfW} ${shoulderBotY} C ${220 + chestHalfW + 3} ${shoulderBotY - 2} ${220 + shOuter - 2} ${shoulderBotY - 6} ${220 + shOuter - 1} ${shoulderMidY} C ${220 + shOuter} ${shoulderMidY - 8} ${220 + shOuter - 2} ${shoulderTopY + 4} ${220 + shOuter - lerpM(9, 14)} ${shoulderTopY} C ${220 + neckHalfW + lerpM(1.5, 4.5)} ${trapRiseY - 2} ${220 + neckHalfW} 120 ${220 + neckHalfW} 112 Z`;
  const tankNeckPathD = `M ${220 - tankStrapInner} ${strapClipTopY} L ${220 - tankStrapInner} ${shoulderTopY + 1.5} C ${220 - lerpM(9.2, 14.5)} ${neckScoopY} ${220 - lerpM(4.5, 8)} ${neckScoopY} 220 ${neckScoopY} C ${220 + lerpM(4.5, 8)} ${neckScoopY} ${220 + lerpM(9.2, 14.5)} ${neckScoopY} ${220 + tankStrapInner} ${shoulderTopY + 1.5} L ${220 + tankStrapInner} ${strapClipTopY}`;
  const tankLeftArmholeD = `M ${220 - tankStrapOuter} ${strapClipTopY} L ${220 - tankStrapOuter} ${shoulderTopY + 2} C ${220 - tankStrapOuter + lerpM(2.2, 3.0)} ${shoulderMidY - 3} ${220 - chestHalfW + lerpM(2.0, 2.6)} ${armholeBotY - 7} ${220 - chestHalfW - 3.5} ${armholeBotY}`;
  const tankRightArmholeD = `M ${220 + tankStrapOuter} ${strapClipTopY} L ${220 + tankStrapOuter} ${shoulderTopY + 2} C ${220 + tankStrapOuter - lerpM(2.2, 3.0)} ${shoulderMidY - 3} ${220 + chestHalfW - lerpM(2.0, 2.6)} ${armholeBotY - 7} ${220 + chestHalfW + 3.5} ${armholeBotY}`;
  const tankFillPathD = `${tankNeckPathD} L ${220 + tankStrapOuter} ${strapClipTopY} L ${220 + tankStrapOuter} ${shoulderTopY + 2} C ${220 + tankStrapOuter - lerpM(2.2, 3.0)} ${shoulderMidY - 3} ${220 + chestHalfW - lerpM(2.0, 2.6)} ${armholeBotY - 7} ${220 + chestHalfW + 3.5} ${armholeBotY} L ${220 + chestHalfW + 5} 199 L ${220 - chestHalfW - 5} 199 L ${220 - chestHalfW - 3.5} ${armholeBotY} C ${220 - chestHalfW + lerpM(2.0, 2.6)} ${armholeBotY - 7} ${220 - tankStrapOuter + lerpM(2.2, 3.0)} ${shoulderMidY - 3} ${220 - tankStrapOuter} ${shoulderTopY + 2} L ${220 - tankStrapOuter} ${strapClipTopY} Z`;
  const wristWrapW = lerpM(12.5, 20.0);

  const lShoulderX = 220 - shoulderCenterOffset;
  const lShoulderY = lerp(lerpM(146, 143), lerpM(141, 138));
  const rShoulderX = 220 + shoulderCenterOffset;
  const rShoulderY = lerp(lerpM(146, 143), lerpM(141, 138));

  // Natural elbow flare & curvature proportional to shoulder width
  const lElbowX = lerp(lerpM(148, 131), lerpM(158, 150));
  const lElbowY = lerp(lerpM(174, 179), lerpM(140, 136));
  const rElbowX = lerp(lerpM(292, 309), lerpM(282, 290));
  const rElbowY = lerp(lerpM(174, 179), lerpM(140, 136));

  // Wrists stay locked directly inside the gripping hands centered on the barbell at ALL progress values
  const lWristX = lerp(lerpM(148, 140), lerpM(152, 144));
  const lWristY = barY;
  const rWristX = lerp(lerpM(292, 300), lerpM(288, 296));
  const rWristY = barY;

  // Progressive arm thickness: slim at Level 1 (0 score) -> thick & muscular at Level 5 (320 score)
  const upperStartW = lerpM(6.8, 15.8);
  const upperEndW = lerpM(5.3, 12.2);
  const upperBulge = lerpM(0.8, 6.2) + (isPressing ? 0.6 + muscleFactor * 0.9 : 0);
  const forearmStartW = lerpM(5.3, 11.8);
  const forearmEndW = lerpM(4.3, 9.2);
  const forearmBulge = lerpM(0.6, 3.8);
  const deltoidRx = lerpM(7.6, 15.0);
  const deltoidRy = lerpM(8.0, 15.4);
  const elbowR = lerpM(4.8, 8.8);
  const wristR = lerpM(4.6, 9.2);

  const lUpperArmPath = buildCurvedLimbPath(
    lShoulderX,
    lShoulderY,
    lElbowX,
    lElbowY,
    upperStartW,
    upperEndW,
    -1,
    upperBulge
  );
  const rUpperArmPath = buildCurvedLimbPath(
    rShoulderX,
    rShoulderY,
    rElbowX,
    rElbowY,
    upperStartW,
    upperEndW,
    1,
    upperBulge
  );
  const lUpperHi = buildLimbHighlightPath(lShoulderX, lShoulderY, lElbowX, lElbowY, -1, lerpM(1.8, 5.2));
  const rUpperHi = buildLimbHighlightPath(rShoulderX, rShoulderY, rElbowX, rElbowY, 1, lerpM(1.8, 5.2));

  const lForearmPath = buildCurvedLimbPath(
    lElbowX,
    lElbowY,
    lWristX,
    lWristY + 2,
    forearmStartW,
    forearmEndW,
    -1,
    forearmBulge
  );
  const rForearmPath = buildCurvedLimbPath(
    rElbowX,
    rElbowY,
    rWristX,
    rWristY + 2,
    forearmStartW,
    forearmEndW,
    1,
    forearmBulge
  );
  const lForearmHi = buildLimbHighlightPath(lElbowX, lElbowY, lWristX, lWristY + 2, -1, lerpM(1.2, 3.4));
  const rForearmHi = buildLimbHighlightPath(rElbowX, rElbowY, rWristX, rWristY + 2, 1, lerpM(1.2, 3.4));

  const lWristAngle = (Math.atan2(lWristY + 2 - lElbowY, lWristX - lElbowX) * 180) / Math.PI + 90;
  const rWristAngle = (Math.atan2(rWristY + 2 - rElbowY, rWristX - rElbowX) * 180) / Math.PI + 90;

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
              aria-label="Personagem deitado no banco realizando supino"
            >
              <defs>
                <radialGradient id="gymSpotlight" cx="50%" cy="38%" r="62%">
                  <stop offset="0%" stopColor="#32281D" stopOpacity="0.62" />
                  <stop offset="60%" stopColor="#131319" stopOpacity="0.92" />
                  <stop offset="100%" stopColor="#09090D" stopOpacity="1" />
                </radialGradient>
                <linearGradient id="benchLeather" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#191014" />
                  <stop offset="28%" stopColor="#311A21" />
                  <stop offset="50%" stopColor="#3A1E26" />
                  <stop offset="72%" stopColor="#2D181F" />
                  <stop offset="100%" stopColor="#160E12" />
                </linearGradient>
                <linearGradient id="barMetal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FAFAFA" />
                  <stop offset="35%" stopColor="#D4D4D8" />
                  <stop offset="70%" stopColor="#71717A" />
                  <stop offset="100%" stopColor="#3F3F46" />
                </linearGradient>
                <radialGradient id="skinTorso" cx="50%" cy="30%" r="72%">
                  <stop offset="0%" stopColor={avatar.skinTone} />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0.28" />
                </radialGradient>
                <clipPath id="gymTorsoTankClip">
                  <path d={torsoPathD} />
                </clipPath>
                <linearGradient id="singletGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor={prisonUniform ? '#26272D' : '#5B1111'} />
                  <stop offset="28%" stopColor={prisonUniform ? '#44464F' : '#991B1B'} />
                  <stop offset="52%" stopColor={prisonUniform ? '#666873' : '#B42323'} />
                  <stop offset="78%" stopColor={prisonUniform ? '#3A3B43' : '#8A1919'} />
                  <stop offset="100%" stopColor={prisonUniform ? '#1D1E23' : '#4F0F0F'} />
                </linearGradient>
                <linearGradient id="shortsGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#111118" />
                  <stop offset="50%" stopColor="#23232F" />
                  <stop offset="100%" stopColor="#101016" />
                </linearGradient>
                <linearGradient id="plateIron" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#1F1F24" />
                  <stop offset="45%" stopColor="#45454E" />
                  <stop offset="100%" stopColor="#17171B" />
                </linearGradient>
              </defs>

              {/* Gym Floor & Spotlight */}
              <rect width="440" height="280" fill="url(#gymSpotlight)" />
              <g stroke="#FFFFFF" strokeOpacity="0.035" strokeWidth="1">
                <line x1="0" y1="70" x2="440" y2="70" />
                <line x1="0" y1="140" x2="440" y2="140" />
                <line x1="0" y1="210" x2="440" y2="210" />
                <line x1="110" y1="0" x2="110" y2="280" />
                <line x1="220" y1="0" x2="220" y2="280" />
                <line x1="330" y1="0" x2="330" y2="280" />
              </g>

              {/* Steel Rack Uprights */}
              <rect x="130" y="132" width="180" height="12" rx="4" fill="#23232B" stroke="#3F3F4B" strokeWidth="1" />
              <rect x="118" y="102" width="17" height="68" rx="4.5" fill="#1D1D25" stroke="#52525E" strokeWidth="1.2" />
              <rect x="305" y="102" width="17" height="68" rx="4.5" fill="#1D1D25" stroke="#52525E" strokeWidth="1.2" />
              <circle cx="126.5" cy="116" r="3" fill="#D4AF37" />
              <circle cx="313.5" cy="116" r="3" fill="#D4AF37" />

              {/* Padded Leather Bench */}
              <rect
                x="178"
                y="22"
                width="84"
                height="216"
                rx="19"
                fill="url(#benchLeather)"
                stroke="#7F1D1D"
                strokeOpacity="0.58"
                strokeWidth="2"
              />
              <rect
                x="186"
                y="30"
                width="68"
                height="200"
                rx="13"
                fill="none"
                stroke="#D4AF37"
                strokeOpacity="0.16"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              {/* Soft contact shadow cast onto bench */}
              <ellipse cx="220" cy="168" rx="40" ry="74" fill="#000000" fillOpacity="0.38" />

              {/* SCULPTED ATHLETIC CHARACTER BODY */}
              <g data-testid="gym-character-body">
                {/* Left & Right Sculpted Thighs/Knees bent naturally over edge (proportional to hips) */}
                <path
                  d={`M ${220 - thighOuterHalfW} 226 C ${220 - thighOuterHalfW - lerpM(1.0, 2.5)} 238 ${220 - thighKneeOuterW - 1} 252 ${220 - thighKneeOuterW} 268 L ${220 - thighKneeInnerW} 268 C ${220 - thighKneeInnerW + 1} 253 ${220 - thighInnerHalfW - 0.5} 240 ${220 - thighInnerHalfW} 226 Z`}
                  fill={avatar.skinTone}
                  stroke="#000000"
                  strokeOpacity="0.28"
                  strokeWidth="1.2"
                />
                <path
                  d={`M ${220 - thighOuterHalfW} 226 C ${220 - thighOuterHalfW - lerpM(1.0, 2.5)} 238 ${220 - thighKneeOuterW - 1} 252 ${220 - thighKneeOuterW} 268 L ${220 - thighKneeOuterW + lerpM(6, 11)} 268 C ${220 - thighKneeOuterW + lerpM(6, 11)} 252 ${220 - thighOuterHalfW + lerpM(5, 8)} 238 ${220 - thighOuterHalfW + lerpM(5, 8)} 226 Z`}
                  fill="#000000"
                  fillOpacity="0.15"
                />
                <path
                  d={`M ${220 + thighOuterHalfW} 226 C ${220 + thighOuterHalfW + lerpM(1.0, 2.5)} 238 ${220 + thighKneeOuterW + 1} 252 ${220 + thighKneeOuterW} 268 L ${220 + thighKneeInnerW} 268 C ${220 + thighKneeInnerW - 1} 253 ${220 + thighInnerHalfW + 0.5} 240 ${220 + thighInnerHalfW} 226 Z`}
                  fill={avatar.skinTone}
                  stroke="#000000"
                  strokeOpacity="0.28"
                  strokeWidth="1.2"
                />
                <path
                  d={`M ${220 + thighOuterHalfW} 226 C ${220 + thighOuterHalfW + lerpM(1.0, 2.5)} 238 ${220 + thighKneeOuterW + 1} 252 ${220 + thighKneeOuterW} 268 L ${220 + thighKneeOuterW - lerpM(6, 11)} 268 C ${220 + thighKneeOuterW - lerpM(6, 11)} 252 ${220 + thighOuterHalfW - lerpM(5, 8)} 238 ${220 + thighOuterHalfW - lerpM(5, 8)} 226 Z`}
                  fill="#000000"
                  fillOpacity="0.15"
                />

                {/* Athletic Shorts with Curved Leg Cuffs & Gold Piping (flush with waistHalfW) */}
                <path
                  d={`M ${220 - waistHalfW} 196 L ${220 + waistHalfW} 196 C ${220 + hipHalfW + 2.5} 208 ${220 + hipHalfW + 2.5} 224 ${220 + hipHalfW - 0.5} 236 Q ${220 + hipHalfW * 0.55} 240 ${220 + thighInnerHalfW * 0.75} 235 L 220 221 L ${220 - thighInnerHalfW * 0.75} 235 Q ${220 - hipHalfW * 0.55} 240 ${220 - hipHalfW + 0.5} 236 C ${220 - hipHalfW - 2.5} 224 ${220 - hipHalfW - 2.5} 208 ${220 - waistHalfW} 196 Z`}
                  fill="url(#shortsGrad)"
                  stroke="#000000"
                  strokeOpacity="0.45"
                  strokeWidth="1.25"
                />
                {/* Side gold stripes */}
                <path d={`M ${220 - waistHalfW - 0.5} 202 C ${220 - hipHalfW - 1} 214 ${220 - hipHalfW - 0.5} 225 ${220 - hipHalfW + 1.5} 235`} stroke="#D4AF37" strokeOpacity="0.55" strokeWidth="1.8" fill="none" />
                <path d={`M ${220 + waistHalfW + 0.5} 202 C ${220 + hipHalfW + 1} 214 ${220 + hipHalfW + 0.5} 225 ${220 + hipHalfW - 1.5} 235`} stroke="#D4AF37" strokeOpacity="0.55" strokeWidth="1.8" fill="none" />
                {/* Shorts Waistband (exact flush fit to waistHalfW) */}
                <path
                  d={`M ${220 - waistHalfW - 0.8} 193 Q 220 197 ${220 + waistHalfW + 0.8} 193 L ${220 + waistHalfW + 1.2} 202 Q 220 206 ${220 - waistHalfW - 1.2} 202 Z`}
                  fill={prisonUniform ? '#292A31' : '#7F1D1D'}
                  stroke="#D4AF37"
                  strokeOpacity="0.65"
                  strokeWidth="1"
                />
                {/* Drawstring */}
                <path d="M217.5 202 L215 211 M222.5 202 L225 210" stroke="#E5E7EB" strokeOpacity="0.65" strokeWidth="1.05" strokeLinecap="round" />

                {/* Progressive Neck -> Sloped Trapezius -> Deltoid -> Torso Anatomy */}
                <path
                  d={torsoPathD}
                  fill={avatar.skinTone}
                />
                {/* Soft neck shadow under chin (scaled to neckHalfW) */}
                <ellipse cx="220" cy="126" rx={neckHalfW * 0.96} ry="4.5" fill="#000000" fillOpacity="0.26" />
                {/* Natural rounded trapezius-to-deltoid specular shading */}
                <path
                  d={`M ${220 - shOuter + 10} ${shoulderTopY + 7} C ${220 - shOuter + 5} ${shoulderTopY + 11} ${220 - shOuter + 3} ${shoulderMidY - 4} ${220 - shOuter + 5} ${shoulderMidY + 3}`}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity={lerpM(0.08, 0.18)}
                  strokeWidth={lerpM(1.4, 3.2)}
                  strokeLinecap="round"
                />
                <path
                  d={`M ${220 + shOuter - 10} ${shoulderTopY + 7} C ${220 + shOuter - 5} ${shoulderTopY + 11} ${220 + shOuter - 3} ${shoulderMidY - 4} ${220 + shOuter - 5} ${shoulderMidY + 3}`}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity={lerpM(0.08, 0.18)}
                  strokeWidth={lerpM(1.4, 3.2)}
                  strokeLinecap="round"
                />
                {/* Organic deltoid-to-pec crease */}
                {muscleFactor > 0.2 && (
                  <path
                    d={`M ${220 - chestHalfW + 3} 135 C ${220 - chestHalfW - 2} 144 ${220 - chestHalfW - 3} 154 ${220 - chestHalfW + 2} 162 M ${220 + chestHalfW - 3} 135 C ${220 + chestHalfW + 2} 144 ${220 + chestHalfW + 3} 154 ${220 + chestHalfW - 2} 162`}
                    fill="none"
                    stroke="#000000"
                    strokeOpacity={lerpM(0, 0.22)}
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                )}
                {/* Soft collarbone contour */}
                <path
                  d={`M ${220 - lerpM(11, 22)} ${lerpM(133, 126)} Q ${220 - lerpM(4.5, 9)} ${lerpM(136, 131)} 220 ${lerpM(134, 129)} Q ${220 + lerpM(4.5, 9)} ${lerpM(136, 131)} ${220 + lerpM(11, 22)} ${lerpM(133, 126)}`}
                  fill="none"
                  stroke="#000000"
                  strokeOpacity="0.2"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                />

                {/* Complete Crimson Athletic Tank-Top / Regata (clipped cleanly to exact torso silhouette) */}
                <g data-testid="gym-tank-top" clipPath="url(#gymTorsoTankClip)">
                  <path d={tankFillPathD} fill="url(#singletGrad)" />
                  {/* Subtle side-seam shading for tailored athletic drape */}
                  <path
                    d={`M ${220 - chestHalfW + 2} ${armholeBotY} L ${220 - waistHalfW + 1.5} 196 M ${220 + chestHalfW - 2} ${armholeBotY} L ${220 + waistHalfW - 1.5} 196`}
                    fill="none"
                    stroke="#000000"
                    strokeOpacity="0.22"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  {/* Soft inner pectoral shading & sculpted chest curves (grow with strength) */}
                  {muscleFactor > 0.25 && (
                    <>
                      <path
                        d={`M ${220 - lerpM(15, 30)} 151 Q ${220 - lerpM(9, 16)} 161 217 154 M 223 154 Q ${220 + lerpM(9, 16)} 161 ${220 + lerpM(15, 30)} 151`}
                        fill="none"
                        stroke="#000000"
                        strokeOpacity={lerpM(0, 0.32)}
                        strokeWidth={lerpM(1.2, 2.4)}
                        strokeLinecap="round"
                      />
                      <path
                        d={`M ${220 - lerpM(14, 28)} 148 Q ${220 - lerpM(8, 16)} 156 216 151 M 224 151 Q ${220 + lerpM(8, 16)} 156 ${220 + lerpM(14, 28)} 148`}
                        fill="none"
                        stroke="#FFFFFF"
                        strokeOpacity={lerpM(0, 0.1)}
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />
                    </>
                  )}
                  {/* Subtle sternum & core contours (defined at higher strength) */}
                  {muscleFactor > 0.4 && (
                    <>
                      <path
                        d="M220 146 L220 190"
                        stroke="#000000"
                        strokeOpacity={lerpM(0, 0.24)}
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                      <path
                        d="M203 169 Q212 172 218 170 M222 170 Q228 172 237 169 M204 181 Q212 184 218 182 M222 182 Q228 184 236 181"
                        fill="none"
                        stroke="#000000"
                        strokeOpacity={lerpM(0, 0.22)}
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    </>
                  )}
                  {/* Gold athletic piping along scoop neckline and both armholes */}
                  <path
                    d={tankNeckPathD}
                    fill="none"
                    stroke="#D4AF37"
                    strokeOpacity="0.82"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d={tankLeftArmholeD}
                    fill="none"
                    stroke="#D4AF37"
                    strokeOpacity="0.82"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                  <path
                    d={tankRightArmholeD}
                    fill="none"
                    stroke="#D4AF37"
                    strokeOpacity="0.82"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                </g>
                {/* Continuous anatomical torso contour outline framed over tank top */}
                <path
                  d={torsoPathD}
                  fill="none"
                  stroke="#000000"
                  strokeOpacity="0.28"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
                {/* Shorts waistband layered cleanly over the tucked tank-top hem */}
                <path
                  d={`M ${220 - waistHalfW - 0.8} 193 Q 220 197 ${220 + waistHalfW + 0.8} 193 L ${220 + waistHalfW + 1.2} 202 Q 220 206 ${220 - waistHalfW - 1.2} 202 Z`}
                  fill="#7F1D1D"
                  stroke="#D4AF37"
                  strokeOpacity="0.7"
                  strokeWidth="1.05"
                />
                <path d="M217.5 202 L215 211 M222.5 202 L225 210" stroke="#E5E7EB" strokeOpacity="0.65" strokeWidth="1.05" strokeLinecap="round" />
              </g>

              {/* Soft bench shadow under head */}
              <ellipse cx="220" cy="107" rx="28" ry="27" fill="#000000" fillOpacity="0.35" />

              {/* CHARACTER FACE (Stylized 3D Head lying on bench, seated snugly into neck) */}
              <g transform={`translate(176, ${isPressing ? (52 - p * 1.4).toFixed(1) : '52'}) scale(0.55)`}>
                <Stylized3DHeadContent
                  uid="gym_bench_3d"
                  avatar={avatar}
                  age={age}
                  gender={effectiveGender}
                  alive={true}
                  isPressingEffort={isPressing}
                />
                {isPressing && (
                  <g data-testid="gym-effort-overlay">
                    {/* Forehead & temple exertion blush */}
                    <ellipse cx="80" cy="48" rx="34" ry="12" fill="#DC2626" opacity="0.22" />
                    {/* Strained temple vein when pushing heavy load */}
                    <path
                      d="M 116 44 Q 112 52 118 58 M 115 51 L 122 50"
                      fill="none"
                      stroke="#991B1B"
                      strokeWidth="1.6"
                      strokeOpacity="0.62"
                      strokeLinecap="round"
                    />
                    {/* Dynamic sweat droplets sliding down temples */}
                    <g fill="#7DD3FC" opacity="0.92">
                      <path d={`M 24 ${(52 + p * 8).toFixed(1)} Q 19 ${(62 + p * 8).toFixed(1)} 24 ${(66 + p * 8).toFixed(1)} Q 29 ${(62 + p * 8).toFixed(1)} 24 ${(52 + p * 8).toFixed(1)} Z`} />
                      <path d={`M 136 ${(50 + p * 11).toFixed(1)} Q 131 ${(60 + p * 11).toFixed(1)} 136 ${(64 + p * 11).toFixed(1)} Q 141 ${(60 + p * 11).toFixed(1)} 136 ${(50 + p * 11).toFixed(1)} Z`} />
                      <circle cx="34" cy={(46 + p * 5).toFixed(1)} r="2.2" fill="#E0F2FE" />
                    </g>
                    {/* Exertion puff lines near clenched mouth */}
                    <path
                      d="M 16 106 L 8 102 M 16 113 L 7 114 M 144 106 L 152 102 M 144 113 L 153 114"
                      stroke="#FDE68A"
                      strokeWidth="2.1"
                      strokeOpacity="0.55"
                      strokeLinecap="round"
                    />
                  </g>
                )}
              </g>

              {/* Dynamic Barbell Shadow Cast Over Chest */}
              <ellipse
                cx="220"
                cy={lerp(178, 168)}
                rx={lerp(126, 144)}
                ry={lerp(5.5, 9.5)}
                fill="#000000"
                fillOpacity={lerp(0.42, 0.18)}
              />

              {/* CONNECTED CURVED ARMS (Shoulder -> Elbow -> Wrist, never detached) */}
              <g data-testid="gym-arms-group">
                {/* Left & Right Upper Arms */}
                <path
                  d={lUpperArmPath}
                  fill={avatar.skinTone}
                  stroke="#000000"
                  strokeOpacity="0.28"
                  strokeWidth="1.25"
                />
                <path
                  d={lUpperHi}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity="0.16"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <path
                  d={rUpperArmPath}
                  fill={avatar.skinTone}
                  stroke="#000000"
                  strokeOpacity="0.28"
                  strokeWidth="1.25"
                />
                <path
                  d={rUpperHi}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity="0.16"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />

                {/* Smooth Rounded Shoulder Blend Caps over upper-arm socket (scaled by muscleFactor) */}
                <ellipse
                  cx={lShoulderX - lerpM(1.0, 3.0)}
                  cy={lShoulderY + 1}
                  rx={deltoidRx}
                  ry={deltoidRy}
                  fill={avatar.skinTone}
                />
                <path
                  d={`M${lShoulderX - deltoidRx * 0.78} ${lShoulderY - deltoidRy * 0.48} A${(deltoidRx * 0.86).toFixed(1)} ${(deltoidRy * 0.86).toFixed(1)} 0 0 0 ${lShoulderX - deltoidRx * 0.78} ${lShoulderY + deltoidRy * 0.68}`}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity={lerpM(0.1, 0.24)}
                  strokeWidth={lerpM(1.4, 2.8)}
                  strokeLinecap="round"
                />
                <ellipse
                  cx={rShoulderX + lerpM(1.0, 3.0)}
                  cy={rShoulderY + 1}
                  rx={deltoidRx}
                  ry={deltoidRy}
                  fill={avatar.skinTone}
                />
                <path
                  d={`M${rShoulderX + deltoidRx * 0.78} ${rShoulderY - deltoidRy * 0.48} A${(deltoidRx * 0.86).toFixed(1)} ${(deltoidRy * 0.86).toFixed(1)} 0 0 1 ${rShoulderX + deltoidRx * 0.78} ${rShoulderY + deltoidRy * 0.68}`}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity={lerpM(0.1, 0.24)}
                  strokeWidth={lerpM(1.4, 2.8)}
                  strokeLinecap="round"
                />

                {/* Left & Right Curved Forearms (Elbow -> Wrist) */}
                <path
                  d={lForearmPath}
                  fill={avatar.skinTone}
                  stroke="#000000"
                  strokeOpacity="0.28"
                  strokeWidth="1.2"
                />
                <path
                  d={lForearmHi}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity={lerpM(0.08, 0.22)}
                  strokeWidth={lerpM(1.3, 2.8)}
                  strokeLinecap="round"
                />
                <path
                  d={rForearmPath}
                  fill={avatar.skinTone}
                  stroke="#000000"
                  strokeOpacity="0.28"
                  strokeWidth="1.2"
                />
                <path
                  d={rForearmHi}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity={lerpM(0.08, 0.22)}
                  strokeWidth={lerpM(1.3, 2.8)}
                  strokeLinecap="round"
                />

                {/* Muscle definition ridges & subtle vascularity emerging with strength */}
                {muscleFactor > 0.3 && (
                  <g
                    fill="none"
                    stroke="#000000"
                    strokeOpacity={((muscleFactor - 0.3) * 0.32).toFixed(2)}
                    strokeWidth="1.25"
                    strokeLinecap="round"
                  >
                    <path
                      d={buildLimbHighlightPath(lShoulderX, lShoulderY, lElbowX, lElbowY, 1, lerpM(0.6, 3.6))}
                    />
                    <path
                      d={buildLimbHighlightPath(rShoulderX, rShoulderY, rElbowX, rElbowY, -1, lerpM(0.6, 3.6))}
                    />
                    <path
                      d={buildLimbHighlightPath(lElbowX, lElbowY, lWristX, lWristY + 2, 1, lerpM(0.5, 2.2))}
                    />
                    <path
                      d={buildLimbHighlightPath(rElbowX, rElbowY, rWristX, rWristY + 2, -1, lerpM(0.5, 2.2))}
                    />
                  </g>
                )}

                {/* Subtle Elbow Joint Shading */}
                <circle cx={lElbowX} cy={lElbowY} r={elbowR} fill={avatar.skinTone} opacity="0.92" />
                <circle cx={lElbowX} cy={lElbowY + 1} r={elbowR * 0.56} fill="#000000" opacity="0.09" />
                <circle cx={rElbowX} cy={rElbowY} r={elbowR} fill={avatar.skinTone} opacity="0.92" />
                <circle cx={rElbowX} cy={rElbowY + 1} r={elbowR * 0.56} fill="#000000" opacity="0.09" />

                {/* Connected Wrist Joints (centered snugly between forearm end and gripping palm) */}
                <circle cx={lWristX} cy={lWristY + 2} r={wristR} fill={avatar.skinTone} />
                <circle cx={rWristX} cy={rWristY + 2} r={wristR} fill={avatar.skinTone} />

                {/* Wrist Wraps Angled Naturally Along Forearms (scaled to wrist width) */}
                <rect
                  x={lWristX - wristWrapW / 2}
                  y={lWristY - 1}
                  width={wristWrapW}
                  height={lerpM(6.8, 8.5)}
                  rx="3.4"
                  fill="#991B1B"
                  stroke="#D4AF37"
                  strokeWidth="1"
                  transform={`rotate(${lWristAngle.toFixed(1)} ${lWristX.toFixed(1)} ${(lWristY + 3).toFixed(1)})`}
                />
                <rect
                  x={rWristX - wristWrapW / 2}
                  y={rWristY - 1}
                  width={wristWrapW}
                  height={lerpM(6.8, 8.5)}
                  rx="3.4"
                  fill="#991B1B"
                  stroke="#D4AF37"
                  strokeWidth="1"
                  transform={`rotate(${rWristAngle.toFixed(1)} ${rWristX.toFixed(1)} ${(rWristY + 3).toFixed(1)})`}
                />
              </g>

              {/* BARBELL + WEIGHT PLATES + GRIPPING HANDS (exact 1:1 wrist coordinates, never scaled off-axis) */}
              <g>
                {/* Chrome Olympic Barbell Shaft */}
                <rect x="38" y={barY - 5.5} width="364" height="11" rx="5.5" fill="url(#barMetal)" stroke="#27272A" strokeWidth="1" />
                <line x1="125" y1={barY} x2="170" y2={barY} stroke="#3F3F46" strokeWidth="4" strokeDasharray="2 2" opacity="0.55" />
                <line x1="270" y1={barY} x2="315" y2={barY} stroke="#3F3F46" strokeWidth="4" strokeDasharray="2 2" opacity="0.55" />

                {/* Dynamic Weight Plates */}
                <g
                  data-testid="gym-plates-per-side"
                  data-plates-per-side={strengthInfo.platesPerSide}
                >
                  <rect x="98" y={barY - 9.5} width="8" height="19" rx="2" fill="#52525B" />
                  <rect x="334" y={barY - 9.5} width="8" height="19" rx="2" fill="#52525B" />

                  {Array.from({ length: strengthInfo.platesPerSide }).map((_, idx) => {
                    const plateW = Math.max(10, 15 - idx);
                    const plateH = Math.max(46, 84 - idx * 8);
                    const plateY = barY - plateH / 2;
                    const leftX = 83 - idx * 14;
                    const rightX = 342 + idx * 14;
                    // Anilhas de ferro, sem bordinhas coloridas: visual sóbrio.
                    const strokeColor = '#3A3A42';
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

                {/* Gripping Hands & Fingers Wrapped Directly Around Barbell Center */}
                <g data-testid="gym-hand-left">
                  <rect x={lWristX - 12} y={barY - 8.5} width="24" height="17" rx="6" fill={avatar.skinTone} stroke="#000000" strokeOpacity="0.32" strokeWidth="1.2" />
                  <line x1={lWristX - 6} y1={barY - 7.5} x2={lWristX - 6} y2={barY + 7.5} stroke="#000000" strokeOpacity="0.2" strokeWidth="1.2" />
                  <line x1={lWristX} y1={barY - 7.5} x2={lWristX} y2={barY + 7.5} stroke="#000000" strokeOpacity="0.2" strokeWidth="1.2" />
                  <line x1={lWristX + 6} y1={barY - 7.5} x2={lWristX + 6} y2={barY + 7.5} stroke="#000000" strokeOpacity="0.2" strokeWidth="1.2" />
                </g>
                <g data-testid="gym-hand-right">
                  <rect x={rWristX - 12} y={barY - 8.5} width="24" height="17" rx="6" fill={avatar.skinTone} stroke="#000000" strokeOpacity="0.32" strokeWidth="1.2" />
                  <line x1={rWristX - 6} y1={barY - 7.5} x2={rWristX - 6} y2={barY + 7.5} stroke="#000000" strokeOpacity="0.2" strokeWidth="1.2" />
                  <line x1={rWristX} y1={barY - 7.5} x2={rWristX} y2={barY + 7.5} stroke="#000000" strokeOpacity="0.2" strokeWidth="1.2" />
                  <line x1={rWristX + 6} y1={barY - 7.5} x2={rWristX + 6} y2={barY + 7.5} stroke="#000000" strokeOpacity="0.2" strokeWidth="1.2" />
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
                    data-testid="gym-rhythm-indicator"
                    data-starts-from={benchPressStartsFromRight(reps) ? 'direita' : 'esquerda'}
                    className={`pointer-events-none absolute inset-0 ${
                      benchPressStartsFromRight(reps) ? 'gym-bar-sweep-reverse' : 'gym-bar-sweep'
                    }`}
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
