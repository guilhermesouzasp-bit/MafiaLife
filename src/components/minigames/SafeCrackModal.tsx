import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Clock,
  Lock,
  LogOut,
  ShieldAlert,
  Unlock,
  Volume2,
  X,
} from 'lucide-react';
import { formatCurrency } from '../../game/engine';
import {
  PETTY_CRIME_CONFIGS,
  SAFE_CRACK_DURATION_SEC,
  SAFE_CRACK_PIN_BONUS_SEC,
  SafeCrackSummary,
  computeCrimePayout,
  generateSafeCombination,
  getSafeDialDistance,
  getSafeDialProximity,
  isSafeDialHit,
  summarizeSafeCrack,
  summarizeSafeCrackLateFlee,
} from '../../game/minigames';
import { playError, playSuccess } from '../../game/sound';

interface SafeCrackModalProps {
  title: string;
  subtitle?: string;
  orgName?: string;
  baseReward?: number;
  tributeRate?: number;
  onComplete: (summary: SafeCrackSummary) => void;
  onClose: () => void;
}

const TOTAL_PINS = 3;

function playSafeDialAudio(proximity: number, isClickLock = false) {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;

    if (isClickLock) {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(170, now + 0.09);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
    } else {
      const isExact = proximity >= 0.99;
      const isNear = proximity >= 0.6;
      osc.type = isExact ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(isExact ? 660 : isNear ? 380 : 210, now);
      osc.frequency.exponentialRampToValueAtTime(isExact ? 260 : 120, now + (isExact ? 0.075 : 0.04));
      const vol = isExact ? 0.22 : isNear ? 0.12 : 0.045;
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (isExact ? 0.08 : 0.045));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    }
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 180);
  } catch {
    // Ignore audio context restriction
  }
}

export const SafeCrackModal: React.FC<SafeCrackModalProps> = ({
  title,
  subtitle,
  orgName,
  baseReward = PETTY_CRIME_CONFIGS.assalto.reward,
  tributeRate = 0,
  onComplete,
  onClose,
}) => {
  const combination = useMemo(() => generateSafeCombination(), []);
  const [pinIndex, setPinIndex] = useState(0);
  const [dial, setDial] = useState(0);
  const [isDangerTime, setIsDangerTime] = useState(false);
  const [pinResults, setPinResults] = useState<Array<'pending' | 'hit'>>([
    'pending',
    'pending',
    'pending',
  ]);
  const [unlockedCount, setUnlockedCount] = useState(0);
  const [perfectCount, setPerfectCount] = useState(0);
  const [summary, setSummary] = useState<SafeCrackSummary | null>(null);
  const [pulseShake, setPulseShake] = useState(false);
  const [timeBonusFlash, setTimeBonusFlash] = useState(false);

  const dialRef = useRef(0);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const timerBarRef = useRef<HTMLDivElement | null>(null);
  const timerTextRef = useRef<HTMLSpanElement | null>(null);
  const dangerFlagRef = useRef(false);
  const deadlineRef = useRef<number>(0);
  const barMaxMsRef = useRef<number>(SAFE_CRACK_DURATION_SEC * 1000);
  const dragAngleRef = useRef<number | null>(null);
  const dialRemainderRef = useRef(0);
  const pinIndexRef = useRef(0);
  const unlockedRef = useRef(0);
  const perfectRef = useRef(0);
  const summaryRef = useRef<SafeCrackSummary | null>(null);

  dialRef.current = dial;
  pinIndexRef.current = pinIndex;
  unlockedRef.current = unlockedCount;
  perfectRef.current = perfectCount;
  summaryRef.current = summary;

  const activeTarget = combination.targets[Math.min(pinIndex, TOTAL_PINS - 1)];
  const activeDirection = combination.directions[Math.min(pinIndex, TOTAL_PINS - 1)];
  const acousticLevel = summary ? 0 : getSafeDialProximity(dial, activeTarget);
  const isExactPeak = !summary && getSafeDialDistance(dial, activeTarget) === 0;

  // Cronômetro em 60fps suave via GPU transform (+5s extras a cada trava destravada)
  useEffect(() => {
    if (summary) return;
    const initialMs = SAFE_CRACK_DURATION_SEC * 1000;
    const startTs = performance.now();
    deadlineRef.current = startTs + initialMs;
    barMaxMsRef.current = initialMs;
    dangerFlagRef.current = false;
    setIsDangerTime(false);
    let lastTenths = Math.ceil(SAFE_CRACK_DURATION_SEC * 10);
    let rafId = 0;

    if (timerBarRef.current) {
      timerBarRef.current.style.transform = 'scaleX(1)';
    }
    if (timerTextRef.current) {
      timerTextRef.current.textContent = `${SAFE_CRACK_DURATION_SEC.toFixed(1)} segundos`;
    }

    const tick = (now: number) => {
      if (summaryRef.current) {
        return;
      }
      const remaining = Math.max(0, deadlineRef.current - now);
      const ratio = Math.max(0, Math.min(1, remaining / Math.max(1000, barMaxMsRef.current)));

      if (timerBarRef.current) {
        timerBarRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }

      const tenths = Math.ceil(remaining / 100);
      if (tenths !== lastTenths) {
        lastTenths = tenths;
        if (timerTextRef.current) {
          timerTextRef.current.textContent = `${(tenths / 10).toFixed(1)} segundos`;
        }
      }

      if (!dangerFlagRef.current && remaining <= 2200) {
        dangerFlagRef.current = true;
        setIsDangerTime(true);
      } else if (dangerFlagRef.current && remaining > 2200) {
        dangerFlagRef.current = false;
        setIsDangerTime(false);
      }

      if (remaining <= 0) {
        if (timerBarRef.current) {
          timerBarRef.current.style.transform = 'scaleX(0)';
        }
        if (timerTextRef.current) {
          timerTextRef.current.textContent = '0.0 segundos';
        }
        playError();
        const caughtSummary = summarizeSafeCrack(
          unlockedRef.current,
          perfectRef.current,
          TOTAL_PINS,
          true
        );
        summaryRef.current = caughtSummary;
        setSummary(caughtSummary);
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [summary]);

  const stepDial = useCallback(
    (delta: number) => {
      if (summaryRef.current) return;
      const next = (((dialRef.current + delta) % 100) + 100) % 100;
      dialRef.current = next;
      setDial(next);
      const target = combination.targets[Math.min(pinIndexRef.current, TOTAL_PINS - 1)];
      const prox = getSafeDialProximity(next, target);
      playSafeDialAudio(prox, false);
    },
    [combination.targets]
  );

  // Arrastar diretamente o disco giratório com o dedo/mouse
  const handleDialPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (summaryRef.current || !svgRef.current) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic pointer events
    }
    const rect = svgRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    dragAngleRef.current = Math.atan2(e.clientY - cy, e.clientX - cx);
    dialRemainderRef.current = 0;
  };

  const handleDialPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (summaryRef.current || dragAngleRef.current === null || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const angle = Math.atan2(e.clientY - cy, e.clientX - cx);
    let diff = angle - dragAngleRef.current;
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    dragAngleRef.current = angle;

    // 1 volta completa (2*PI) = 100 marcas no mostrador
    const ticksFloat = (diff / (Math.PI * 2)) * 100 + dialRemainderRef.current;
    const wholeTicks = ticksFloat > 0 ? Math.floor(ticksFloat) : Math.ceil(ticksFloat);
    dialRemainderRef.current = ticksFloat - wholeTicks;

    if (wholeTicks !== 0) {
      stepDial(wholeTicks);
    }
  };

  const handleDialPointerUp = () => {
    dragAngleRef.current = null;
    dialRemainderRef.current = 0;
  };

  // Trava SOMENTE quando a distância é 0 (pico dourado exato). Barra verde NÃO encaixa!
  const handleLockAttempt = useCallback(() => {
    if (summaryRef.current) return;
    const idx = pinIndexRef.current;
    const target = combination.targets[idx];
    const hitExact = isSafeDialHit(dialRef.current, target, 0);

    if (hitExact) {
      playSafeDialAudio(1, true);
      playSuccess();
      const nextUnlocked = unlockedRef.current + 1;
      const nextPerfect = perfectRef.current + 1;
      unlockedRef.current = nextUnlocked;
      perfectRef.current = nextPerfect;
      setUnlockedCount(nextUnlocked);
      setPerfectCount(nextPerfect);
      setPinResults((prev) => {
        const copy = [...prev];
        copy[idx] = 'hit';
        return copy;
      });

      if (idx + 1 >= TOTAL_PINS) {
        const winSummary = summarizeSafeCrack(nextUnlocked, nextPerfect, TOTAL_PINS, false);
        summaryRef.current = winSummary;
        setSummary(winSummary);
      } else {
        // Bônus de +5s ao acertar cada código da trava
        const bonusMs = SAFE_CRACK_PIN_BONUS_SEC * 1000;
        deadlineRef.current += bonusMs;
        const newRemaining = Math.max(0, deadlineRef.current - performance.now());
        barMaxMsRef.current = Math.max(barMaxMsRef.current, newRemaining);
        if (newRemaining > 2200 && dangerFlagRef.current) {
          dangerFlagRef.current = false;
          setIsDangerTime(false);
        }
        setTimeBonusFlash(true);
        window.setTimeout(() => setTimeBonusFlash(false), 900);

        pinIndexRef.current = idx + 1;
        setPinIndex(idx + 1);
      }
    } else {
      // Barra verde ou fora do pico: não destrava!
      playError();
      setPulseShake(true);
      window.setTimeout(() => setPulseShake(false), 220);
    }
  }, [combination.targets]);

  // Atalhos de teclado
  useEffect(() => {
    if (summary) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepDial(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepDial(-1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        stepDial(5);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        stepDial(-5);
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handleLockAttempt();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [summary, stepDial, handleLockAttempt]);

  // Tempo agora é atualizado diretamente no DOM em 60fps (zero travamento de re-render)

  // Se o tempo já zerou (flagrante), fechar o X também confirma a prisão (sem bypass)
  const handleTopClose = () => {
    if (summary?.caughtByPolice) {
      onComplete(summary);
      return;
    }
    handleFlee();
  };

  const handleFlee = () => {
    if (summaryRef.current) return;
    const remaining = Math.max(0, deadlineRef.current - performance.now());
    if (remaining <= 2200) {
      const lateSummary = summarizeSafeCrackLateFlee(
        unlockedRef.current,
        perfectRef.current,
        TOTAL_PINS
      );
      summaryRef.current = lateSummary;
      setSummary(lateSummary);
      playError();
      return;
    }
    onClose();
  };

  const isSuccess = Boolean(
    summary && !summary.caughtByPolice && summary.pinsUnlocked >= summary.totalPins
  );
  const rotationDeg = -(dial * 3.6);
  const dialTicks = useMemo(() => {
    const arr: Array<{ n: number; major: boolean }> = [];
    for (let i = 0; i < 100; i += 2) {
      arr.push({ n: i, major: i % 10 === 0 });
    }
    return arr;
  }, []);

  // Barra do Estetoscópio: verde = próximo (NÃO encaixa), dourado no topo = pico exato (ENCAIXA!)
  const stethoscopeBarClass = isExactPeak
    ? 'bg-gradient-to-r from-[#D4AF37] to-[#FEF08A] shadow-[0_0_12px_rgba(212,175,55,0.85)]'
    : acousticLevel >= 0.6
    ? 'bg-emerald-500'
    : acousticLevel >= 0.25
    ? 'bg-sky-500'
    : 'bg-white/25';

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="safe-crack-title"
      data-testid="safe-crack-modal"
      className="fixed inset-0 z-[80] bg-black/90 flex items-center justify-center p-2.5 sm:p-4"
    >
      <div className={`animate-modal-pop w-full max-w-[min(95vw,420px)] rounded-2xl border border-[#D4AF37]/45 noir-surface p-3 sm:p-4 shadow-2xl space-y-2.5 ${isSuccess ? 'flex flex-col justify-center min-h-[280px]' : ''}`}>
        {/* Sucesso: o minigame some e fica só o card de valores com o botão. */}
        {!isSuccess && (
        <>
        {/* Header + Cronômetro de 6s */}
        <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-2">
          <div className="min-w-0">
            <div className="text-[10px] font-semibold text-[#D4AF37] uppercase tracking-wider inline-flex items-center gap-1.5">
              <Lock className="w-3 h-3 shrink-0" />
              <span>Cofre Giratório · 3 Códigos</span>
            </div>
            <h3
              id="safe-crack-title"
              className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] leading-tight mt-0.5 break-words"
            >
              {title}
            </h3>
            {subtitle && (
              <p className="text-[11px] text-[#9C978E] leading-snug break-words mt-0.5">{subtitle}</p>
            )}
          </div>
        </div>

        {/* Barra de Tempo (6.0s antes da chegada da polícia) */}
        <div className="rounded-xl border border-white/10 bg-[#121218] px-3 py-2 space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1 text-[#C5C0B8] font-medium">
              <Clock className={`w-3.5 h-3.5 ${isDangerTime ? 'text-red-400 animate-pulse' : 'text-[#D4AF37]'}`} />
              <span>Tempo até a Polícia</span>
            </span>
            <div className="inline-flex items-center gap-1.5">
              {timeBonusFlash && (
                <span
                  data-testid="safe-crack-time-bonus"
                  className="text-[11px] font-bold text-emerald-300 bg-emerald-500/20 border border-emerald-400/40 px-1.5 py-0.5 rounded whitespace-nowrap"
                >
                  +{SAFE_CRACK_PIN_BONUS_SEC}s
                </span>
              )}
              <span
                ref={timerTextRef}
                data-testid="safe-crack-timer"
                className={`font-mono-num text-sm font-black tabular-nums whitespace-nowrap ${
                  isDangerTime ? 'text-red-400' : 'text-[#D4AF37]'
                }`}
              >
                {SAFE_CRACK_DURATION_SEC.toFixed(1)} segundos
              </span>
            </div>
          </div>
          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              ref={timerBarRef}
              className={`h-full w-full origin-left will-change-transform ${
                isDangerTime ? 'bg-red-500' : 'bg-[#D4AF37]'
              }`}
              style={{ transform: 'scaleX(1)' }}
            />
          </div>
          <div className="text-[10px] text-[#9C978E]">
            Cada trava destravada concede <span className="text-emerald-400 font-semibold">+{SAFE_CRACK_PIN_BONUS_SEC} segundos</span> extras.
          </div>
        </div>

        {/* Status dos 3 Pinos */}
        <div className="grid grid-cols-3 gap-1.5">
          {pinResults.map((r, i) => (
            <div
              key={i}
              className={`rounded-lg border py-1.5 text-center text-[11px] font-mono-num font-semibold flex items-center justify-center gap-1 ${
                r === 'hit'
                  ? 'border-emerald-500/60 bg-[#122019] text-emerald-300'
                  : i === pinIndex
                  ? 'border-[#D4AF37] bg-[#1F1B12] text-[#D4AF37]'
                  : 'border-white/10 bg-[#16161C] text-[#8E8A82]'
              }`}
            >
              {r === 'hit' ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
              <span>
                #{i + 1} {combination.directions[i] === 'R' ? '↻' : '↺'}
              </span>
            </div>
          ))}
        </div>

        {/* Mostrador Metálico Giratório (arrastável diretamente no disco) */}
        <div
          className={`rounded-xl border border-white/10 bg-[#0D0E13] p-3 flex flex-col items-center gap-2 transition-transform ${
            pulseShake ? 'translate-x-1 border-red-500/70' : ''
          }`}
        >
          <div className="relative w-[178px] h-[178px] sm:w-[192px] sm:h-[192px] flex items-center justify-center">
            <div className="absolute -top-1 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-t-[11px] border-t-[#D4AF37]" />

            <svg
              ref={svgRef}
              viewBox="0 0 220 220"
              onPointerDown={handleDialPointerDown}
              onPointerMove={handleDialPointerMove}
              onPointerUp={handleDialPointerUp}
              onPointerCancel={handleDialPointerUp}
              className="w-full h-full select-none touch-none cursor-grab active:cursor-grabbing"
              aria-label="Mostrador giratório do cofre"
            >
              <defs>
                <radialGradient id="safeDialMetal" cx="50%" cy="35%" r="65%">
                  <stop offset="0%" stopColor="#3B3D4A" />
                  <stop offset="70%" stopColor="#1A1B23" />
                  <stop offset="100%" stopColor="#0D0E13" />
                </radialGradient>
              </defs>

              <circle
                cx="110"
                cy="110"
                r="102"
                fill="#111218"
                stroke={isExactPeak ? '#D4AF37' : '#323442'}
                strokeWidth={isExactPeak ? '4' : '2.5'}
              />

              <g transform={`rotate(${rotationDeg} 110 110)`}>
                <circle cx="110" cy="110" r="92" fill="url(#safeDialMetal)" stroke="#484B5C" strokeWidth="1.5" />
                {dialTicks.map(({ n, major }) => {
                  const angleRad = ((n * 3.6 - 90) * Math.PI) / 180;
                  const rOuter = 89;
                  const rInner = major ? 76 : 82;
                  const x1 = 110 + Math.cos(angleRad) * rInner;
                  const y1 = 110 + Math.sin(angleRad) * rInner;
                  const x2 = 110 + Math.cos(angleRad) * rOuter;
                  const y2 = 110 + Math.sin(angleRad) * rOuter;
                  const tx = 110 + Math.cos(angleRad) * 65;
                  const ty = 110 + Math.sin(angleRad) * 65;
                  return (
                    <g key={n}>
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke={major ? '#E5E2DC' : '#717486'}
                        strokeWidth={major ? 2 : 1}
                      />
                      {major && (
                        <text
                          x={tx}
                          y={ty}
                          fill="#D6D2CA"
                          fontSize="9"
                          fontWeight="700"
                          textAnchor="middle"
                          dominantBaseline="central"
                        >
                          {n}
                        </text>
                      )}
                    </g>
                  );
                })}
                <circle cx="110" cy="110" r="44" fill="#14151C" stroke="#D4AF37" strokeOpacity="0.45" strokeWidth="1.5" />
                <circle cx="110" cy="110" r="34" fill="#1C1D26" stroke="#3F4252" strokeWidth="1" />
              </g>

              <text
                x="110"
                y="108"
                fill={isExactPeak ? '#F3D878' : '#F4F1EA'}
                fontSize="24"
                fontWeight="800"
                textAnchor="middle"
                dominantBaseline="central"
                fontFamily="monospace"
              >
                {String(dial).padStart(2, '0')}
              </text>
              <text
                x="110"
                y="128"
                fill="#9C978E"
                fontSize="8.5"
                fontWeight="600"
                textAnchor="middle"
              >
                {activeDirection === 'R' ? 'HORÁRIO ↻' : 'ANTI-HORÁRIO ↺'}
              </text>
            </svg>
          </div>

          {!summary && (
            <div className="text-[10px] text-[#8E8A82]">
              Arraste o disco para girar até o pico dourado.
            </div>
          )}

          {/* Estetoscópio: título mantido, SEM texto de status — somente a barra crescendo/diminuindo */}
          <div className="w-full space-y-1" data-testid="safe-stethoscope-box">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#C5C0B8]">
                <Volume2 className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Estetoscópio</span>
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                data-testid="safe-acoustic-bar"
                data-exact-peak={isExactPeak ? 'true' : 'false'}
                className={`h-full transition-all duration-75 ${stethoscopeBarClass}`}
                style={{ width: `${Math.max(4, Math.round(acousticLevel * 100))}%` }}
              />
            </div>
          </div>
        </div>

        </>
        )}

        {/* Controles ou Resumo Final */}
        {summary ? (
          <div className="space-y-2.5" data-testid="safe-crack-summary">
            <div
              className={`rounded-xl border p-3.5 text-center space-y-2 ${
                summary.caughtByPolice
                  ? 'border-red-600/60 bg-[#241115]'
                  : 'border-[#D4AF37]/40 bg-[#1B1810]'
              }`}
            >
              {summary.caughtByPolice ? (
                <>
                  <ShieldAlert className="w-6 h-6 text-red-400 mx-auto" />
                  <div className="font-display text-sm sm:text-base font-bold text-[#F4F1EA]">
                    {summary.fledLate ? 'Fuga no Limite — Processo Aberto' : 'Tempo Esgotado — Preso em Flagrante!'}
                  </div>
                </>
              ) : null}
              {!summary.caughtByPolice && summary.pinsUnlocked >= summary.totalPins ? (
                (() => {
                  const payout = computeCrimePayout(Math.round(baseReward * summary.lootMultiplier), summary.payoutMultiplier, tributeRate);
                  return (
                    <div
                      data-testid="safe-payout-breakdown"
                      className="rounded-lg border border-white/10 bg-[#141210] px-3 py-2.5 text-xs font-mono-num space-y-1 text-left"
                    >
                      <div className="flex justify-between gap-2 text-emerald-400">
                        <span>Ganho</span>
                        <span>+{formatCurrency(payout.grossReward)}</span>
                      </div>
                      {payout.tribute > 0 && (
                        <div className="flex justify-between gap-2 text-red-400">
                          <span>Tributo ({Math.round(payout.tributeRate * 100)}%)</span>
                          <span>-{formatCurrency(payout.tribute)}</span>
                        </div>
                      )}
                      <div className="flex justify-between gap-2 text-emerald-400 font-bold text-sm pt-1 border-t border-white/10">
                        <span>Líquido</span>
                        <span>+{formatCurrency(payout.netProfit)}</span>
                      </div>
                    </div>
                  );
                })()
              ) : (
                <p className="text-xs text-[#C5C0B8] leading-snug">{summary.summaryText}</p>
              )}
            </div>
            <button
              type="button"
              data-testid="safe-crack-confirm-btn"
              onClick={() => onComplete(summary)}
              className={`btn-tactile w-full py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer ${
                summary.caughtByPolice
                  ? 'bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA]'
                  : 'bg-[#D4AF37] hover:bg-[#E2BE48] text-[#09090B]'
              }`}
            >
              {summary.fledLate ? 'Responder ao Processo' : summary.caughtByPolice ? 'Enfrentar a Polícia' : 'Recolher dinheiro do cofre'}
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <button
              type="button"
              data-testid="safe-crack-stop-btn"
              onClick={handleLockAttempt}
              className="btn-tactile w-full py-2.5 rounded-xl bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA] text-xs sm:text-sm font-bold cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <Unlock className="w-4 h-4" />
              <span>Travar Código #{pinIndex + 1}</span>
            </button>

            <button
              type="button"
              data-testid="safe-crack-flee-btn"
              onClick={handleFlee}
              className="btn-tactile w-full py-2 rounded-xl border border-white/15 bg-[#16161D] hover:bg-[#22222C] disabled:opacity-40 disabled:cursor-not-allowed text-[11px] font-semibold text-[#D6D2CA] cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5 text-amber-400" />
              <span>{isDangerTime ? 'Fugir Agora (Polícia Reúne Provas)' : 'Fugir Agora (Evitar Prisão)'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
