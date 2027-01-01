import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Briefcase, Handshake, Scale, ShieldAlert } from 'lucide-react';
import { formatCurrency } from '../../game/engine';
import {
  PETTY_CRIME_CONFIGS,
  NegotiationTactic,
  computeCrimePayout,
  evaluateNegotiationRound,
  rollCargoPoliceInterception,
} from '../../game/minigames';

interface CargoNegotiationModalProps {
  title: string;
  subtitle?: string;
  orgName?: string;
  baseReward?: number;
  tributeRate?: number;
  onComplete: (result: {
    payoutMultiplier: number;
    suspicionMultiplier: number;
    caughtByPolice?: boolean;
    policeOutcome?: 'flagrante' | 'processo';
  }) => void;
  onClose: () => void;
}

const MAX_ROUNDS = 4;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export const CargoNegotiationModal: React.FC<CargoNegotiationModalProps> = ({
  title,
  subtitle,
  orgName,
  baseReward = PETTY_CRIME_CONFIGS.contrabando.reward,
  tributeRate = 0,
  onComplete,
  onClose,
}) => {
  const [round, setRound] = useState(1);
  const [multiplier, setMultiplier] = useState(0.95);
  const [patience, setPatience] = useState(65);
  const [dealBroken, setDealBroken] = useState(false);
  const [finished, setFinished] = useState(false);
  const [policeIntercepted, setPoliceIntercepted] = useState(false);
  const interceptionRoundRef = useRef<number | null>(
    rollCargoPoliceInterception() ? 1 + Math.floor(Math.random() * MAX_ROUNDS) : null
  );
  const [lastTactic, setLastTactic] = useState<NegotiationTactic | null>(null);
  const [feedback, setFeedback] = useState(
    'O corretor do cais está desconfiado. Alterne suas táticas com cuidado: repetir a mesma abordagem desgasta o acordo e paciência ≤ 10% rompe a carga.'
  );

  // Spring physics state for the animated two-pan brass balance scale
  const [scaleTiltDeg, setScaleTiltDeg] = useState(0);
  const [panSwayDeg, setPanSwayDeg] = useState(0);
  const physicsRef = useRef({
    angle: 0,
    velocity: 0,
    targetAngle: 0,
    panAngle: 0,
    panVelocity: 0,
  });

  // Compute equilibrium angle from current negotiation balance:
  // Left pan = Margem/Lucro (heavier -> negative deg), Right pan = Pressão/Risco (heavier -> positive deg)
  useEffect(() => {
    if (dealBroken) {
      physicsRef.current.targetAngle = 21;
      physicsRef.current.velocity += 75;
      return;
    }
    const profitWeight = (multiplier - 1.0) * 32; // pulls left pan down (-)
    const riskWeight = (80 - patience) * 0.28; // pulls right pan down (+)
    physicsRef.current.targetAngle = clamp(riskWeight - profitWeight, -18, 18);
  }, [multiplier, patience, dealBroken]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const tSec = now / 1000;
      const p = physicsRef.current;

      // Subtle living micro-breathing oscillation so the brass scale feels physically suspended
      const idleBreath = dealBroken ? 0 : Math.sin(tSec * 1.85) * 1.15;
      const desired = p.targetAngle + idleBreath;

      const stiffness = 26;
      const damping = 4.6;
      const accel = (desired - p.angle) * stiffness - p.velocity * damping;
      p.velocity += accel * dt;
      p.angle += p.velocity * dt;

      // Secondary pendulum lag for hanging pans
      const targetPan = clamp(-p.velocity * 0.14, -10, 10);
      const panAccel = (targetPan - p.panAngle) * 34 - p.panVelocity * 6.2;
      p.panVelocity += panAccel * dt;
      p.panAngle += p.panVelocity * dt;

      setScaleTiltDeg(p.angle);
      setPanSwayDeg(p.panAngle);
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [dealBroken]);

  const handleTactic = (tactic: NegotiationTactic) => {
    if (finished) return;
    const res = evaluateNegotiationRound(multiplier, patience, tactic, Math.random, lastTactic);
    setMultiplier(res.newMultiplier);
    setPatience(res.newPatience);
    setLastTactic(tactic);
    if (interceptionRoundRef.current === round) {
      setPoliceIntercepted(true);
      setDealBroken(true);
      setFinished(true);
      setFeedback('A polícia interceptou a negociação no cais e prendeu você em flagrante.');
      return;
    }
    setFeedback(res.feedback);

    // Physical impulse kick on the balance beam depending on tactic aggressiveness
    if (tactic === 'pressure') {
      physicsRef.current.velocity += res.dealBroken ? 95 : 56;
      physicsRef.current.panVelocity -= 34;
    } else if (tactic === 'balanced') {
      physicsRef.current.velocity -= 34;
      physicsRef.current.panVelocity += 18;
    } else {
      physicsRef.current.velocity -= 46;
      physicsRef.current.panVelocity += 24;
    }

    if (res.dealBroken || round >= MAX_ROUNDS) {
      setDealBroken(res.dealBroken);
      setFinished(true);
    } else {
      setRound((r) => r + 1);
    }
  };

  const suspicionMultiplier = policeIntercepted ? 1.6 : dealBroken ? 1.45 : multiplier >= 1.35 ? 0.9 : 1.05;

  // Geometry for the two-pan balance scale SVG (viewBox 0 0 280 116)
  const pivotX = 140;
  const pivotY = 30;
  const halfBeam = 74;
  const tiltRad = (scaleTiltDeg * Math.PI) / 180;
  const leftHookX = pivotX - Math.cos(tiltRad) * halfBeam;
  const leftHookY = pivotY - Math.sin(tiltRad) * halfBeam;
  const rightHookX = pivotX + Math.cos(tiltRad) * halfBeam;
  const rightHookY = pivotY + Math.sin(tiltRad) * halfBeam;

  // Visual load counts on each pan
  const profitBars = multiplier >= 1.36 ? 3 : multiplier >= 1.14 ? 2 : 1;
  const riskWeights = dealBroken || patience < 30 ? 3 : patience < 60 ? 2 : 1;

  const equilibriumStatus = dealBroken
    ? 'Acordo Rompido'
    : Math.abs(scaleTiltDeg) <= 4.5
      ? 'Equilíbrio Firme'
      : scaleTiltDeg < -4.5
        ? 'Margem Favorável'
        : 'Pressão Alta';

  const statusTone = dealBroken
    ? 'text-red-400'
    : Math.abs(scaleTiltDeg) <= 4.5
      ? 'text-[#E5C158]'
      : scaleTiltDeg < -4.5
        ? 'text-emerald-400'
        : 'text-amber-400';

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cargo-negotiation-title"
      data-testid="cargo-negotiation-modal"
      className="animate-backdrop-in fixed inset-0 z-[80] bg-black/85 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
    >
      <div className="animate-modal-pop w-full max-w-[min(95vw,420px)] rounded-2xl border border-[#D4AF37]/45 noir-surface p-3 sm:p-4 shadow-2xl space-y-2.5">
        <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-2">
          <div className="min-w-0">
            <div className="text-[10px] font-semibold text-[#D4AF37] uppercase tracking-wider">
              Negociação no Cais · Rodada {Math.min(round, MAX_ROUNDS)}/{MAX_ROUNDS}
            </div>
            <h3
              id="cargo-negotiation-title"
              className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] leading-tight mt-0.5 break-words"
            >
              {title}
            </h3>
            {subtitle && (
              <p className="text-[11px] text-[#9C978E] leading-snug break-words mt-0.5">{subtitle}</p>
            )}
          </div>
        </div>

        {/* Animated Two-Pan Brass Balance Scale (Balança de Dois Pratos) */}
        <div
          data-testid="cargo-balance-scale"
          className={`relative rounded-xl border px-2 pt-1.5 pb-1 overflow-hidden transition-colors duration-300 ${
            dealBroken
              ? 'border-red-500/45 bg-gradient-to-b from-[#231015] to-[#110B0E]'
              : lastTactic === 'diplomacy'
                ? 'border-emerald-500/35 bg-gradient-to-b from-[#131C18] to-[#0E0E13]'
                : 'border-[#D4AF37]/30 bg-gradient-to-b from-[#1A1711] to-[#0E0E13]'
          }`}
        >
          <div className="flex items-center justify-between px-1.5 text-[9px] uppercase tracking-wider font-semibold">
            <span className="text-[#D4AF37]">Lucro ({Math.round(multiplier * 100)}%)</span>
            <span className={statusTone}>{equilibriumStatus}</span>
            <span className={patience < 35 ? 'text-red-400' : 'text-[#A6A199]'}>
              Risco ({100 - patience}%)
            </span>
          </div>

          <svg
            viewBox="0 0 280 112"
            className="w-full h-[98px] sm:h-[106px] select-none overflow-visible"
            role="img"
            aria-label="Balança de dois pratos da negociação de carga"
          >
            <defs>
              <linearGradient id="brassVertical" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#8E6B1E" />
                <stop offset="35%" stopColor="#F5DC8B" />
                <stop offset="65%" stopColor="#D4AF37" />
                <stop offset="100%" stopColor="#7C5A16" />
              </linearGradient>
              <linearGradient id="brassHorizontal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F8E49D" />
                <stop offset="50%" stopColor="#CFA530" />
                <stop offset="100%" stopColor="#7B5915" />
              </linearGradient>
              <linearGradient id="panBowl" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F2D479" />
                <stop offset="45%" stopColor="#C49A2B" />
                <stop offset="100%" stopColor="#6D4E12" />
              </linearGradient>
              <linearGradient id="riskWeightGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#E05252" />
                <stop offset="55%" stopColor="#991B1B" />
                <stop offset="100%" stopColor="#450A0A" />
              </linearGradient>
              <linearGradient id="goldIngotGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFF0B3" />
                <stop offset="45%" stopColor="#E5B93A" />
                <stop offset="100%" stopColor="#9A7214" />
              </linearGradient>
              <radialGradient id="scaleGlow" cx="50%" cy="45%" r="50%">
                <stop offset="0%" stopColor={dealBroken ? '#EF4444' : '#D4AF37'} stopOpacity="0.18" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Ambient glow behind fulcrum */}
            <ellipse cx={pivotX} cy={52} rx={96} ry={40} fill="url(#scaleGlow)" />

            {/* Subtle calibrated degree arc above pivot */}
            <path
              d="M 118 22 A 24 24 0 0 1 162 22"
              fill="none"
              stroke="rgba(212, 175, 55, 0.28)"
              strokeWidth="1.2"
              strokeDasharray="2 3"
            />
            <line
              x1={pivotX}
              y1={11}
              x2={pivotX}
              y2={17}
              stroke="#D4AF37"
              strokeWidth="1.4"
              strokeLinecap="round"
            />

            {/* Pedestal base */}
            <ellipse cx={pivotX} cy={104} rx={44} ry={4.2} fill="rgba(0,0,0,0.55)" />
            <path
              d="M 106 102 Q 112 94 124 94 L 156 94 Q 168 94 174 102 Z"
              fill="url(#brassHorizontal)"
              stroke="#5A400D"
              strokeWidth="1"
            />
            <rect
              x={116}
              y={91}
              width={48}
              height={4.5}
              rx={2}
              fill="url(#brassHorizontal)"
              stroke="#5A400D"
              strokeWidth="0.8"
            />

            {/* Central fluted brass pillar */}
            <path
              d="M 135 91 L 137 32 L 143 32 L 145 91 Z"
              fill="url(#brassVertical)"
              stroke="#5E430F"
              strokeWidth="0.9"
            />
            {/* Decorative pillar rings */}
            <ellipse cx={pivotX} cy={74} rx={6.5} ry={2.4} fill="url(#brassHorizontal)" stroke="#5A400D" strokeWidth="0.7" />
            <ellipse cx={pivotX} cy={46} rx={5.5} ry={2.1} fill="url(#brassHorizontal)" stroke="#5A400D" strokeWidth="0.7" />
            {/* Top finial */}
            <circle cx={pivotX} cy={19} r={3.6} fill="none" stroke="url(#brassHorizontal)" strokeWidth="1.8" />
            <path d="M 137 29 L 140 22 L 143 29 Z" fill="url(#brassVertical)" />

            {/* Pivoting Balance Beam + Center Pointer Needle */}
            <g transform={`rotate(${scaleTiltDeg.toFixed(2)} ${pivotX} ${pivotY})`}>
              {/* Pointer needle tilting with beam */}
              <polygon
                points={`${pivotX},${pivotY - 15} ${pivotX - 2.4},${pivotY - 2} ${pivotX + 2.4},${pivotY - 2}`}
                fill={dealBroken ? '#F87171' : '#F8E49D'}
                stroke="#5A400D"
                strokeWidth="0.6"
              />
              {/* Main sculpted crossbar */}
              <path
                d={`M ${pivotX - halfBeam} ${pivotY}
                    Q ${pivotX - halfBeam * 0.5} ${pivotY - 4.5} ${pivotX} ${pivotY - 2.2}
                    Q ${pivotX + halfBeam * 0.5} ${pivotY - 4.5} ${pivotX + halfBeam} ${pivotY}
                    Q ${pivotX + halfBeam * 0.5} ${pivotY + 2.5} ${pivotX} ${pivotY + 2.8}
                    Q ${pivotX - halfBeam * 0.5} ${pivotY + 2.5} ${pivotX - halfBeam} ${pivotY} Z`}
                fill="url(#brassHorizontal)"
                stroke="#5A400D"
                strokeWidth="0.95"
              />
              {/* End hooks */}
              <circle cx={pivotX - halfBeam} cy={pivotY} r={3} fill="#F5DC8B" stroke="#6E4E12" strokeWidth="0.9" />
              <circle cx={pivotX + halfBeam} cy={pivotY} r={3} fill="#F5DC8B" stroke="#6E4E12" strokeWidth="0.9" />
            </g>

            {/* Fulcrum medallion */}
            <circle cx={pivotX} cy={pivotY} r={5.4} fill="url(#brassHorizontal)" stroke="#4C350B" strokeWidth="1.1" />
            <circle cx={pivotX} cy={pivotY} r={2} fill="#2A1E08" />

            {/* LEFT PAN — Lucro / Margem (hangs vertically under gravity with pendulum sway) */}
            <g transform={`translate(${leftHookX.toFixed(2)}, ${leftHookY.toFixed(2)}) rotate(${panSwayDeg.toFixed(2)})`}>
              {/* Suspension chains */}
              <line x1={0} y1={2} x2={-22} y2={38} stroke="#CFA530" strokeWidth="1.25" />
              <line x1={0} y1={2} x2={22} y2={38} stroke="#CFA530" strokeWidth="1.25" />
              <line x1={0} y1={2} x2={0} y2={38} stroke="rgba(245, 220, 139, 0.55)" strokeWidth="0.9" />

              {/* Gold ingots stacked according to multiplier */}
              <g transform="translate(0, 38)">
                <polygon
                  points="-13,0 -10,-6 10,-6 13,0"
                  fill="url(#goldIngotGrad)"
                  stroke="#6D4E12"
                  strokeWidth="0.8"
                />
                {profitBars >= 2 && (
                  <polygon
                    points="-10,-6 -7,-12 7,-12 10,-6"
                    fill="url(#goldIngotGrad)"
                    stroke="#6D4E12"
                    strokeWidth="0.8"
                  />
                )}
                {profitBars >= 3 && (
                  <polygon
                    points="-7,-12 -4.5,-17.5 4.5,-17.5 7,-12"
                    fill="url(#goldIngotGrad)"
                    stroke="#6D4E12"
                    strokeWidth="0.8"
                  />
                )}
              </g>

              {/* Brass weighing saucer */}
              <path
                d="M -25 38 Q 0 49 25 38 L 21 36.5 Q 0 43.5 -21 36.5 Z"
                fill="url(#panBowl)"
                stroke="#5A400D"
                strokeWidth="0.95"
              />
              <ellipse cx={0} cy={38} rx={24} ry={2.4} fill="#F3D67B" opacity="0.65" />
            </g>

            {/* RIGHT PAN — Pressão / Risco do Corretor */}
            <g transform={`translate(${rightHookX.toFixed(2)}, ${rightHookY.toFixed(2)}) rotate(${panSwayDeg.toFixed(2)})`}>
              {/* Suspension chains */}
              <line x1={0} y1={2} x2={-22} y2={38} stroke="#CFA530" strokeWidth="1.25" />
              <line x1={0} y1={2} x2={22} y2={38} stroke="#CFA530" strokeWidth="1.25" />
              <line x1={0} y1={2} x2={0} y2={38} stroke="rgba(245, 220, 139, 0.55)" strokeWidth="0.9" />

              {/* Crimson brass-capped counterweight cylinders */}
              <g transform="translate(0, 38)">
                <path
                  d="M -11 0 L -9 -9 L 9 -9 L 11 0 Z"
                  fill="url(#riskWeightGrad)"
                  stroke="#450A0A"
                  strokeWidth="0.8"
                />
                <circle cx={0} cy={-11} r={2.1} fill="#D4AF37" />
                {riskWeights >= 2 && (
                  <>
                    <path
                      d="M -17 0 L -15.5 -7 L -7.5 -7 L -6 0 Z"
                      fill="url(#riskWeightGrad)"
                      stroke="#450A0A"
                      strokeWidth="0.75"
                    />
                    <path
                      d="M 6 0 L 7.5 -7 L 15.5 -7 L 17 0 Z"
                      fill="url(#riskWeightGrad)"
                      stroke="#450A0A"
                      strokeWidth="0.75"
                    />
                  </>
                )}
                {riskWeights >= 3 && (
                  <path
                    d="M -6 -9 L -4.5 -16 L 4.5 -16 L 6 -9 Z"
                    fill="url(#riskWeightGrad)"
                    stroke="#7F1D1D"
                    strokeWidth="0.8"
                  />
                )}
              </g>

              {/* Brass weighing saucer */}
              <path
                d="M -25 38 Q 0 49 25 38 L 21 36.5 Q 0 43.5 -21 36.5 Z"
                fill="url(#panBowl)"
                stroke="#5A400D"
                strokeWidth="0.95"
              />
              <ellipse cx={0} cy={38} rx={24} ry={2.4} fill="#F3D67B" opacity="0.65" />
            </g>
          </svg>
        </div>

        {/* Live Negotiation Gauges */}
        {(() => {
          const livePayout = computeCrimePayout(baseReward, multiplier, tributeRate);
          return (
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-white/10 bg-[#17171D] px-3 py-2">
                <div className="text-[10px] text-[#9C978E]">Margem do Acordo</div>
                <div
                  data-testid="negotiation-multiplier"
                  className="font-mono-num text-lg font-bold text-[#D4AF37] leading-tight mt-0.5"
                >
                  {Math.round(multiplier * 100)}%
                </div>
                <div
                  data-testid="negotiation-net-preview"
                  className="text-[10px] font-mono-num text-emerald-400 font-semibold"
                >
                  Líquido: {formatCurrency(livePayout.netProfit)}
                  {livePayout.tribute > 0 ? ` (-${Math.round(livePayout.tributeRate * 100)}%)` : ''}
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#17171D] px-3 py-2">
                <div className="flex items-center justify-between text-[10px] text-[#9C978E]">
                  <span>Paciência</span>
                  <span className="font-mono-num font-semibold text-[#F4F1EA]">{patience}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden mt-1.5">
                  <div
                    className={`h-full transition-all ${
                      patience >= 55 ? 'bg-emerald-500' : patience >= 30 ? 'bg-amber-400' : 'bg-red-500'
                    }`}
                    style={{ width: `${Math.max(0, Math.min(100, patience))}%` }}
                  />
                </div>
                <div className="text-[10px] text-[#8E8A82] mt-1">
                  {patience >= 55 ? 'Receptivo' : patience >= 30 ? 'Tenso' : 'Por um fio'}
                </div>
              </div>
            </div>
          );
        })()}

        {(!finished || policeIntercepted) && (
          <div className="rounded-xl border border-white/8 bg-[#0E0E13] px-3 py-2 text-[11px] text-[#D6D2CA] leading-snug">
            {feedback}
          </div>
        )}

        {finished ? (() => {
          const finalPayout = computeCrimePayout(baseReward, multiplier, tributeRate);
          return (
            <div className="space-y-2">
              {!policeIntercepted && (<div
                data-testid="cargo-payout-breakdown"
                className="rounded-lg border border-white/10 bg-[#14141B] px-3 py-2 text-[11px] font-mono-num space-y-0.5"
              >
                <div className="flex justify-between gap-2 text-[#A6A199]">
                  <span>Ganho</span>
                  <span>{formatCurrency(finalPayout.grossReward)}</span>
                </div>
                {finalPayout.tribute > 0 && (
                  <div className="flex justify-between gap-2 text-amber-300/90">
                    <span>Tributo ({Math.round(finalPayout.tributeRate * 100)}%)</span>
                    <span>-{formatCurrency(finalPayout.tribute)}</span>
                  </div>
                )}
                <div className="flex justify-between gap-2 text-emerald-400 font-bold pt-0.5 border-t border-white/10">
                  <span>Líquido</span>
                  <span>+{formatCurrency(finalPayout.netProfit)}</span>
                </div>
              </div>)}
              <button
                type="button"
                data-testid="negotiation-confirm-btn"
                onClick={() => onComplete({
                  payoutMultiplier: policeIntercepted ? 0 : multiplier,
                  suspicionMultiplier,
                  caughtByPolice: policeIntercepted,
                  policeOutcome: policeIntercepted ? 'flagrante' : undefined,
                })}
                className="btn-tactile w-full py-2.5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#D4AF37] hover:bg-[#E2BE48] text-[#09090B] text-xs sm:text-sm font-bold cursor-pointer"
              >
                <Briefcase className="w-4 h-4 shrink-0" />
                <span>{policeIntercepted ? 'Enfrentar a Polícia' : `Fechar Carregamento (+${formatCurrency(finalPayout.netProfit)})`}</span>
              </button>
            </div>
          );
        })() : (
          <div className="space-y-1.5">
            <button
              type="button"
              data-testid="negotiation-pressure-btn"
              onClick={() => handleTactic('pressure')}
              className="btn-tactile w-full px-3 py-2 rounded-xl border border-red-800/60 bg-[#241317] hover:bg-[#31181E] text-left cursor-pointer"
            >
              <div className="text-xs font-bold text-[#F4F1EA] flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-red-400 shrink-0" />
                  <span>Pressionar pelo Preço</span>
                </span>
                {lastTactic === 'pressure' && (
                  <span className="text-[9px] font-semibold text-red-300">Repetida</span>
                )}
              </div>
              <div className="text-[10px] text-[#A6A199] leading-tight mt-0.5">
                Risco alto: exige paciência alta, pode falhar e derrubar a margem
              </div>
            </button>

            <button
              type="button"
              data-testid="negotiation-balanced-btn"
              onClick={() => handleTactic('balanced')}
              className="btn-tactile w-full px-3 py-2 rounded-xl border border-[#D4AF37]/45 bg-[#1D1A12] hover:bg-[#272216] text-left cursor-pointer"
            >
              <div className="text-xs font-bold text-[#F4F1EA] flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                  <span>Proposta Firme e Equilibrada</span>
                </span>
                {lastTactic === 'balanced' && (
                  <span className="text-[9px] font-semibold text-amber-300">Repetida</span>
                )}
              </div>
              <div className="text-[10px] text-[#A6A199] leading-tight mt-0.5">
                Ganho moderado (+10%), drena -18% a -32% de paciência
              </div>
            </button>

            <button
              type="button"
              data-testid="negotiation-diplomacy-btn"
              onClick={() => handleTactic('diplomacy')}
              className="btn-tactile w-full px-3 py-2 rounded-xl border border-emerald-700/50 bg-[#122019] hover:bg-[#172B21] text-left cursor-pointer"
            >
              <div className="text-xs font-bold text-[#F4F1EA] flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5">
                  <Handshake className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Garantia Diplomática</span>
                </span>
                {lastTactic === 'diplomacy' && (
                  <span className="text-[9px] font-semibold text-amber-300">Repetida</span>
                )}
              </div>
              <div className="text-[10px] text-[#A6A199] leading-tight mt-0.5">
                Acalma o corretor (+11% paciência) com pequeno avanço (+3%)
              </div>
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};

