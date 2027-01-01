import React, { useState } from 'react';
import { CheckCircle2, Hand, Sparkles, UtensilsCrossed, X } from 'lucide-react';
import {
  PRISON_CAFETERIA_TARGET_PLATES,
  summarizePrisonCafeteria,
} from '../../game/minigames';
import { playCashGain, playUiClick } from '../../game/sound';
import { PrisonGripHand, PrisonerFigure } from './PrisonerFigure';

interface PrisonCafeteriaModalProps {
  onComplete: (result: { servedPlates: number; targetPlates: number; spills: number }) => void;
  onCancel: () => void;
}

const PRISONER_PROFILES = [
  { name: 'Detento da Ala A', skin: '#D4A373', hair: '#27272A', shirt: '#3F3F46', sleeve: '#52525B' },
  { name: 'Detento da Ala B', skin: '#8D5524', hair: '#18181B', shirt: '#374151', sleeve: '#4B5563' },
  { name: 'Detento da Ala C', skin: '#E5B89B', hair: '#44403C', shirt: '#44403C', sleeve: '#57534E' },
  { name: 'Detento do Pátio', skin: '#B57D52', hair: '#1C1917', shirt: '#334155', sleeve: '#475569' },
];

export const PrisonCafeteriaModal: React.FC<PrisonCafeteriaModalProps> = ({
  onComplete,
  onCancel,
}) => {
  const [servedCount, setServedCount] = useState(0);
  const [ladleFull, setLadleFull] = useState(false);
  const [pouring, setPouring] = useState(false);
  const [plateFilled, setPlateFilled] = useState(false);
  const [spills, setSpills] = useState(0);
  const [feedback, setFeedback] = useState(
    '1. Toque no caldeirão para encher a concha. 2. Toque no prato no meio da bandeja.'
  );

  const isDone = servedCount >= PRISON_CAFETERIA_TARGET_PLATES;
  const currentPrisoner =
    PRISONER_PROFILES[Math.min(servedCount, PRISONER_PROFILES.length - 1)];
  const summary = summarizePrisonCafeteria(servedCount, PRISON_CAFETERIA_TARGET_PLATES, spills);

  const handleScoopPot = () => {
    if (isDone || pouring || plateFilled) return;
    playUiClick();
    if (ladleFull) {
      setFeedback('A concha já está cheia! Agora coloque a comida no prato no meio da bandeja.');
      return;
    }
    setLadleFull(true);
    setFeedback('Concha cheia de ensopado! Despeje no prato no meio da bandeja do preso.');
  };

  const handleServePlate = () => {
    if (isDone || pouring || plateFilled) return;
    playUiClick();
    if (!ladleFull) {
      setSpills((s) => s + 1);
      setFeedback('A concha está vazia! Pegue comida no caldeirão primeiro.');
      return;
    }

    setPouring(true);
    setFeedback(`Servindo ${currentPrisoner.name}...`);

    window.setTimeout(() => {
      setPouring(false);
      setLadleFull(false);
      setPlateFilled(true);
      const nextServed = servedCount + 1;
      if (nextServed >= PRISON_CAFETERIA_TARGET_PLATES) {
        playCashGain();
      }
      setFeedback(
        nextServed >= PRISON_CAFETERIA_TARGET_PLATES
          ? 'Todos os presos da fila foram servidos!'
          : `Prato servido para ${currentPrisoner.name}! Próximo preso chegando...`
      );

      window.setTimeout(() => {
        setServedCount(nextServed);
        setPlateFilled(false);
        if (nextServed < PRISON_CAFETERIA_TARGET_PLATES) {
          setFeedback('Pegue mais uma concha no caldeirão para o próximo preso.');
        }
      }, 480);
    }, 240);
  };

  // Ladle SVG position depending on current action state
  const ladleTransform = pouring
    ? 'translate(222, 118) rotate(-32)'
    : ladleFull
    ? 'translate(166, 84) rotate(-8)'
    : 'translate(92, 92) rotate(14)';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="prison-cafeteria-title"
      data-testid="prison-cafeteria-modal"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
    >
      <div className="w-full max-w-md max-h-[92vh] flex flex-col rounded-2xl border border-[#D4AF37]/40 bg-[#121217] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-white/10 bg-[#16161D] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#231D11] border border-[#D4AF37]/40 flex items-center justify-center shrink-0">
              <UtensilsCrossed className="w-4 h-4 text-[#D4AF37]" />
            </div>
            <div className="min-w-0">
              <h2
                id="prison-cafeteria-title"
                className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] break-words"
              >
                Dar Comida aos Presos
              </h2>
              <p className="text-[11px] text-[#A6A199]">
                Bandejas servidas:{' '}
                <span className="font-mono-num text-[#D4AF37] font-semibold">
                  {servedCount}/{PRISON_CAFETERIA_TARGET_PLATES}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-3.5 sm:p-4 space-y-3 overflow-y-auto flex-1 min-h-0">
          {/* 2D Cafeteria Scene */}
          <div className="relative rounded-xl border border-white/12 bg-[#17181E] overflow-hidden select-none">
            <svg
              viewBox="0 0 360 225"
              className="w-full h-auto block"
              aria-label="Cena 2D do refeitório prisional com braços do preso segurando bandeja, prato no meio e concha"
            >
              <defs>
                <linearGradient id="counterSteel" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4B505B" />
                  <stop offset="100%" stopColor="#2C2F36" />
                </linearGradient>
                <linearGradient id="trayMetal" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#CBD5E1" />
                  <stop offset="55%" stopColor="#94A3B8" />
                  <stop offset="100%" stopColor="#64748B" />
                </linearGradient>
                <radialGradient id="stewGrad" cx="50%" cy="45%" r="55%">
                  <stop offset="0%" stopColor="#C26A2D" />
                  <stop offset="65%" stopColor="#8C4218" />
                  <stop offset="100%" stopColor="#5C280D" />
                </radialGradient>
                <linearGradient id="playerSkinGrip" x1="0" y1="0" x2="1" y2="0.35">
                  <stop offset="0" stopColor="#98633F" />
                  <stop offset="0.42" stopColor="#D4A373" />
                  <stop offset="0.68" stopColor="#F0C59B" />
                  <stop offset="1" stopColor="#A56B48" />
                </linearGradient>
              </defs>

              {/* Back tiled cafeteria wall & pass-through bars */}
              <rect x="0" y="0" width="360" height="76" fill="#23252C" />
              {[45, 90, 135, 180, 225, 270, 315].map((x) => (
                <line key={x} x1={x} y1="0" x2={x} y2="76" stroke="#18191E" strokeWidth="1.2" />
              ))}
              <line x1="0" y1="38" x2="360" y2="38" stroke="#18191E" strokeWidth="1.2" />
              {/* Serving window vertical bars above prisoner side */}
              <rect x="160" y="6" width="184" height="62" rx="4" fill="#14151A" stroke="#3F3F46" strokeWidth="2" />
              {[186, 214, 242, 270, 298, 326].map((x) => (
                <line key={x} x1={x} y1="6" x2={x} y2="68" stroke="#52525B" strokeWidth="3.2" />
              ))}
              <PrisonerFigure
                x={250}
                y={8}
                scale={0.78}
                skin={currentPrisoner.skin}
                hair={currentPrisoner.hair}
                shirt={currentPrisoner.shirt}
                pose="serve"
              />

              {/* Stainless steel serving counter */}
              <rect x="0" y="76" width="360" height="149" fill="url(#counterSteel)" />
              <line x1="0" y1="78" x2="360" y2="78" stroke="#717784" strokeWidth="2" />
              {!isDone && (
                <g aria-label="Braços do preso trazendo a bandeja">
                  <path
                    d="M226,46 C216,54 202,66 196,81 L187,99 Q181,116 170,139 L184,146 Q198,127 207,105 L218,78 Q226,62 239,55Z"
                    fill={currentPrisoner.skin}
                  />
                  <path
                    d="M274,46 C284,54 298,66 304,81 L313,99 Q319,116 330,139 L316,146 Q302,127 293,105 L282,78 Q274,62 261,55Z"
                    fill={currentPrisoner.skin}
                  />
                  <path
                    d="M226,46 Q216,54 207,66 L198,84 L214,91 L226,76 Q237,60 244,56Z"
                    fill={currentPrisoner.sleeve}
                    stroke="#27272A"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M274,46 Q284,54 293,66 L302,84 L286,91 L274,76 Q263,60 256,56Z"
                    fill={currentPrisoner.sleeve}
                    stroke="#27272A"
                    strokeWidth="1.2"
                  />
                  <path d="M190,101 Q185,116 178,129 M298,101 Q303,116 310,129" fill="none" stroke="#FFF0DC" strokeOpacity="0.34" strokeWidth="2.2" strokeLinecap="round" />
                  <path d="M180,112 Q186,115 191,118 M308,118 Q314,115 320,112" fill="none" stroke="#633E32" strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round" />
                </g>
              )}

              {/* LEFT STATION: Steaming Cauldron (Caldeirão de Comida) */}
              <g>
                {/* Cauldron shadow */}
                <ellipse cx="78" cy="176" rx="58" ry="18" fill="#111217" opacity="0.55" />
                {/* Cauldron body */}
                <path
                  d="M 24,118 L 28,166 Q 78,186 128,166 L 132,118 Z"
                  fill="#3F434D"
                  stroke="#18181B"
                  strokeWidth="2.2"
                />
                {/* Side handles */}
                <path d="M 24,132 Q 12,138 24,148" fill="none" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
                <path d="M 132,132 Q 144,138 132,148" fill="none" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
                {/* Pot rim */}
                <ellipse
                  cx="78"
                  cy="118"
                  rx="55"
                  ry="20"
                  fill="#64748B"
                  stroke={!ladleFull && !isDone ? '#D4AF37' : '#1E293B'}
                  strokeWidth={!ladleFull && !isDone ? 2.8 : 2}
                />
                {/* Hot stew inside cauldron */}
                <ellipse cx="78" cy="119" rx="47" ry="15" fill="url(#stewGrad)" />
                {/* Stew chunks (carrots, potatoes, herbs) */}
                <circle cx="58" cy="116" r="4" fill="#EA580C" />
                <circle cx="88" cy="122" r="4.5" fill="#D97706" />
                <circle cx="74" cy="113" r="3.5" fill="#FDE68A" />
                <circle cx="101" cy="116" r="3.5" fill="#EA580C" />
                <circle cx="64" cy="124" r="3" fill="#65A30D" />
                <circle cx="90" cy="113" r="2.8" fill="#65A30D" />
                {/* Steam wisps */}
                <path d="M 58,98 Q 52,88 59,78" fill="none" stroke="#E2E8F0" strokeWidth="2" strokeLinecap="round" opacity="0.45" />
                <path d="M 78,94 Q 84,82 77,72" fill="none" stroke="#E2E8F0" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
                <path d="M 98,98 Q 92,88 99,78" fill="none" stroke="#E2E8F0" strokeWidth="2" strokeLinecap="round" opacity="0.4" />
                {/* Label under pot */}
                <text x="78" y="204" textAnchor="middle" fill="#D4D4D8" fontSize="10" fontWeight="700">
                  CALDEIRÃO
                </text>
              </g>

              {/* RIGHT STATION: Prisoner Arms Holding Metal Tray + Center Plate */}
              {!isDone && (
                <g
                  transform={plateFilled ? 'translate(10, -4)' : 'translate(0, 0)'}
                  style={{ transition: 'transform 220ms ease-out' }}
                >
                  {/* Prisoner Left Arm coming from behind the pass-through */}
                  <g>
                    {/* Sleeve */}
                    <path
                      d="M 186,62 L 176,118 L 198,120 L 208,62 Z"
                      fill={currentPrisoner.sleeve}
                      stroke="#18181B"
                      strokeWidth="2"
                    />
                    {/* Wrist & forearm skin */}
                    <path
                      d="M 176,115 L 173,138 L 192,140 L 197,117 Z"
                      fill={currentPrisoner.skin}
                      stroke="#27272A"
                      strokeWidth="1.6"
                    />
                  </g>

                  {/* Prisoner Right Arm coming from behind the pass-through */}
                  <g>
                    {/* Sleeve */}
                    <path
                      d="M 294,62 L 304,118 L 326,116 L 316,62 Z"
                      fill={currentPrisoner.sleeve}
                      stroke="#18181B"
                      strokeWidth="2"
                    />
                    {/* Wrist & forearm skin */}
                    <path
                      d="M 305,117 L 309,140 L 328,138 L 324,115 Z"
                      fill={currentPrisoner.skin}
                      stroke="#27272A"
                      strokeWidth="1.6"
                    />
                  </g>

                  {/* Tray shadow */}
                  <rect x="172" y="128" width="160" height="72" rx="10" fill="#111217" opacity="0.42" />

                  {/* Metal Cafeteria Tray (Bandeja) */}
                  <rect
                    x="170"
                    y="122"
                    width="160"
                    height="72"
                    rx="10"
                    fill="url(#trayMetal)"
                    stroke={ladleFull ? '#D4AF37' : '#334155'}
                    strokeWidth={ladleFull ? 2.8 : 2}
                  />
                  {/* Inner tray rim */}
                  <rect
                    x="177"
                    y="128"
                    width="146"
                    height="60"
                    rx="6"
                    fill="none"
                    stroke="#64748B"
                    strokeWidth="1.4"
                  />

                  {/* Small side compartments on tray */}
                  <rect x="182" y="133" width="24" height="50" rx="4" fill="#94A3B8" stroke="#64748B" strokeWidth="1.2" />
                  <rect x="294" y="133" width="24" height="50" rx="4" fill="#94A3B8" stroke="#64748B" strokeWidth="1.2" />
                  {/* Bread roll in left tray slot & mug in right slot */}
                  <ellipse cx="194" cy="158" rx="8" ry="11" fill="#C69253" stroke="#784C1E" strokeWidth="1.2" />
                  <circle cx="306" cy="158" r="8.5" fill="#475569" stroke="#1E293B" strokeWidth="1.4" />
                  <circle cx="306" cy="158" r="5.5" fill="#1E293B" />

                  {/* CENTER PLATE (Prato no meio da bandeja) */}
                  <ellipse
                    cx="250"
                    cy="158"
                    rx="36"
                    ry="25"
                    fill="#E2E8F0"
                    stroke={ladleFull ? '#F59E0B' : '#64748B'}
                    strokeWidth={ladleFull ? 2.6 : 1.8}
                  />
                  <ellipse cx="250" cy="158" rx="28" ry="19" fill="#CBD5E1" stroke="#94A3B8" strokeWidth="1.2" />

                  {/* Food poured into the center plate */}
                  {(plateFilled || pouring) && (
                    <g>
                      <ellipse
                        cx="250"
                        cy="158"
                        rx={plateFilled ? 24 : 16}
                        ry={plateFilled ? 16 : 10}
                        fill="url(#stewGrad)"
                      />
                      <circle cx="242" cy="156" r="3.5" fill="#EA580C" />
                      <circle cx="258" cy="161" r="3.8" fill="#FDE68A" />
                      <circle cx="251" cy="152" r="3.2" fill="#D97706" />
                      <circle cx="247" cy="164" r="2.6" fill="#65A30D" />
                      <circle cx="261" cy="154" r="2.5" fill="#65A30D" />
                    </g>
                  )}

                  {/* Label under tray */}
                  <text x="250" y="210" textAnchor="middle" fill="#D4D4D8" fontSize="10" fontWeight="700">
                    PRATO DO PRESO ({servedCount + 1}/{PRISON_CAFETERIA_TARGET_PLATES})
                  </text>
                </g>
              )}
              {!isDone && (
                <g>
                  <PrisonGripHand x={174} y={145} skin={currentPrisoner.skin} scale={0.78} pose="tray" rotation={-12} />
                  <PrisonGripHand x={326} y={145} skin={currentPrisoner.skin} scale={0.78} pose="tray" rotation={12} />
                </g>
              )}

              {/* Pouring stream while tilting ladle over plate */}
              {pouring && (
                <path
                  d="M 234,126 Q 244,140 248,154"
                  fill="none"
                  stroke="#B45309"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              )}

              {/* 2D Animated Metal Ladle (Concha) */}
              {!isDone && (
                <g
                  transform={ladleTransform}
                  style={{ transition: 'transform 210ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                >
                  <path
                    d="M 28,153 C 22,124 15,95 5,66 C -2,44 -6,14 -5,-23 L 11,-24 C 11,15 16,42 23,62 C 35,99 42,126 48,148 Z"
                    fill={`url(#playerSkinGrip)`}
                    stroke="#17181D"
                    strokeOpacity="0.3"
                    strokeWidth="1.2"
                  />
                  <path d="M 28,131 Q 33,115 31,101 M 10,34 Q 14,48 18,56" fill="none" stroke="#FFF0DC" strokeOpacity="0.38" strokeWidth="2.2" strokeLinecap="round" />
                  {/* Long metal handle */}
                  <rect
                    x="-4"
                    y="-56"
                    width="7"
                    height="62"
                    rx="3.5"
                    fill="#CBD5E1"
                    stroke="#334155"
                    strokeWidth="1.6"
                  />
                  {/* Handle hook */}
                  <circle cx="-0.5" cy="-53" r="2.2" fill="#475569" />
                  {/* Ladle bowl (Concha) */}
                  <path
                    d="M -18,4 Q -18,22 0,22 Q 18,22 18,4 Z"
                    fill="#94A3B8"
                    stroke="#1E293B"
                    strokeWidth="2"
                  />
                  <ellipse cx="0" cy="4" rx="18" ry="6" fill="#CBD5E1" stroke="#334155" strokeWidth="1.5" />
                  {/* Stew inside ladle when full */}
                  {ladleFull && (
                    <g>
                      <ellipse cx="0" cy="5" rx="15" ry="5" fill="url(#stewGrad)" />
                      <circle cx="-5" cy="4" r="2.4" fill="#EA580C" />
                      <circle cx="5" cy="5" r="2.2" fill="#FDE68A" />
                      <circle cx="1" cy="3" r="1.8" fill="#65A30D" />
                    </g>
                  )}
                  <PrisonGripHand x={3} y={-27} skin="#D4A373" scale={0.84} pose="tool" rotation={-3} />
                </g>
              )}

              {/* Completed scene overlay */}
              {isDone && (
                <g>
                  <rect x="164" y="106" width="176" height="82" rx="10" fill="#101815" stroke="#10B981" strokeWidth="1.8" />
                  <text x="252" y="142" textAnchor="middle" fill="#6EE7B7" fontSize="13" fontWeight="700">
                    FILA CONCLUÍDA!
                  </text>
                  <text x="252" y="164" textAnchor="middle" fill="#D4D4D8" fontSize="10.5">
                    {PRISON_CAFETERIA_TARGET_PLATES} bandejas servidas
                  </text>
                </g>
              )}
            </svg>

            {/* Interactive transparent hit targets directly over the 2D Caldeirão & Prato */}
            {!isDone && (
              <>
                <button
                  type="button"
                  data-testid="cafeteria-pot-btn"
                  onClick={handleScoopPot}
                  aria-label="Pegar comida no caldeirão com a concha"
                  className="absolute left-0 top-[30%] w-[43%] h-[68%] cursor-pointer bg-transparent focus:outline-none"
                >
                  {!ladleFull && !plateFilled && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#09090B]/85 border border-[#D4AF37]/70 text-[10px] font-bold text-[#F4F1EA] animate-pulse">
                      <Hand className="w-3 h-3 text-[#D4AF37]" />
                      Pegar Concha
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  data-testid="cafeteria-plate-btn"
                  onClick={handleServePlate}
                  aria-label="Colocar comida no prato no meio da bandeja"
                  className="absolute right-0 top-[30%] w-[56%] h-[68%] cursor-pointer bg-transparent focus:outline-none"
                >
                  {ladleFull && !pouring && !plateFilled && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#09090B]/85 border border-emerald-400/80 text-[10px] font-bold text-emerald-200 animate-pulse">
                      <Hand className="w-3 h-3 text-emerald-400" />
                      Servir no Prato
                    </span>
                  )}
                </button>
              </>
            )}
          </div>

          {/* Feedback line */}
          <div
            className={`rounded-lg border px-3 py-2 text-xs text-center font-medium ${
              isDone
                ? 'border-emerald-500/35 bg-emerald-950/25 text-emerald-200'
                : ladleFull
                ? 'border-[#D4AF37]/45 bg-[#201A0E] text-[#F7DC7F]'
                : 'border-white/10 bg-[#17171F] text-[#D4D0C8]'
            }`}
          >
            {feedback}
          </div>

          {/* Completion Summary */}
          {isDone && (
            <div
              data-testid="cafeteria-summary-box"
              className="rounded-xl border border-[#D4AF37]/35 bg-[#181510] p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#D4AF37] inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  {summary.ratingLabel}
                </span>
                <span className="font-mono-num text-[11px] text-[#E5E0D5]">
                  {summary.servedPlates}/{summary.targetPlates} pratos
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-[#111116] border border-white/8 p-2">
                  <div className="text-[10px] text-[#9C978E]">Remição</div>
                  <div className="font-mono-num text-xs font-bold text-emerald-400">
                    -{summary.monthsReduced} {summary.monthsReduced === 1 ? 'rodada' : 'rodadas'}
                  </div>
                </div>
                <div className="rounded-lg bg-[#111116] border border-white/8 p-2">
                  <div className="text-[10px] text-[#9C978E]">Conduta</div>
                  <div className="font-mono-num text-xs font-bold text-sky-400">
                    +{summary.goodBehaviorGain}%
                  </div>
                </div>
                <div className="rounded-lg bg-[#111116] border border-white/8 p-2">
                  <div className="text-[10px] text-[#9C978E]">Respeito</div>
                  <div className="font-mono-num text-xs font-bold text-[#D4AF37]">
                    +{summary.respectGain}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Action Controls */}
        <div className="px-4 py-3 border-t border-white/10 bg-[#16161D] shrink-0">
          {!isDone ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleScoopPot}
                disabled={ladleFull || pouring || plateFilled}
                className={`min-h-[44px] py-2.5 px-3 rounded-xl text-xs font-bold transition-colors ${
                  !ladleFull && !pouring && !plateFilled
                    ? 'bg-[#D4AF37] hover:bg-[#E2BE48] text-[#09090B] cursor-pointer'
                    : 'bg-[#1D1D25] text-[#7A756D] border border-white/8 cursor-not-allowed'
                }`}
              >
                1. Pegar Concha
              </button>
              <button
                type="button"
                onClick={handleServePlate}
                disabled={!ladleFull || pouring || plateFilled}
                className={`min-h-[44px] py-2.5 px-3 rounded-xl text-xs font-bold transition-colors ${
                  ladleFull && !pouring && !plateFilled
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-[#F4F1EA] cursor-pointer'
                    : 'bg-[#1D1D25] text-[#7A756D] border border-white/8 cursor-not-allowed'
                }`}
              >
                2. Servir no Prato
              </button>
            </div>
          ) : (
            <button
              type="button"
              data-testid="cafeteria-confirm-btn"
              onClick={() =>
                onComplete({
                  servedPlates: servedCount,
                  targetPlates: PRISON_CAFETERIA_TARGET_PLATES,
                  spills,
                })
              }
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-[#F4F1EA] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>Concluir Refeitório</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
