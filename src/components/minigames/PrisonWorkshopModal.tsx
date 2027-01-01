import React, { useEffect, useRef, useState } from 'react';
import { Hammer, Hand, Sparkles, X } from 'lucide-react';
import {
  PRISON_WORKSHOP_ROCK_HP,
  PRISON_WORKSHOP_TARGET_ROCKS,
  evaluatePrisonRockStrike,
  summarizePrisonWorkshop,
} from '../../game/minigames';
import { playCashGain, playUiClick } from '../../game/sound';
import { PrisonGripHand, PrisonerFigure } from './PrisonerFigure';

interface PrisonWorkshopModalProps {
  onComplete: (result: { stonesBroken: number; perfectStrikes: number }) => void;
  onCancel: () => void;
}

interface RockChip {
  id: number;
  dx: number;
  dy: number;
  rot: number;
  size: number;
  critical: boolean;
}

export const PrisonWorkshopModal: React.FC<PrisonWorkshopModalProps> = ({
  onComplete,
  onCancel,
}) => {
  const [stonesBroken, setStonesBroken] = useState(0);
  const [rockHp, setRockHp] = useState(PRISON_WORKSHOP_ROCK_HP);
  const [perfectStrikes, setPerfectStrikes] = useState(0);
  const [meterPos, setMeterPos] = useState(50);
  const [isSwinging, setIsSwinging] = useState(false);
  const [rockShaking, setRockShaking] = useState(false);
  const [shattered, setShattered] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [feedback, setFeedback] = useState('Toque na pedra no momento dourado para rachar mais rápido.');
  const [lastCritical, setLastCritical] = useState(false);
  const [chips, setChips] = useState<RockChip[]>([]);

  const meterRef = useRef(50);
  const dirRef = useRef(1);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  const chipIdRef = useRef(1);

  const isDone = stonesBroken >= PRISON_WORKSHOP_TARGET_ROCKS;
  const summary = summarizePrisonWorkshop(stonesBroken, perfectStrikes);

  // Oscillating strike-timing meter
  useEffect(() => {
    if (isDone || shattered) return;
    lastTimeRef.current = null;

    const tick = (now: number) => {
      if (lastTimeRef.current === null) {
        lastTimeRef.current = now;
      }
      const dt = Math.min(0.05, (now - lastTimeRef.current) / 1000);
      lastTimeRef.current = now;
      const speed = 78 + stonesBroken * 14;
      let next = meterRef.current + dirRef.current * speed * dt;
      if (next >= 96) {
        next = 96;
        dirRef.current = -1;
      } else if (next <= 4) {
        next = 4;
        dirRef.current = 1;
      }
      meterRef.current = next;
      setMeterPos(next);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isDone, shattered, stonesBroken]);

  const handleStrike = () => {
    if (isDone || shattered || isSwinging) return;
    setHasInteracted(true);
    playUiClick();

    const pos = meterRef.current;
    const isSweetSpot = pos >= 36 && pos <= 64;
    const hit = evaluatePrisonRockStrike(rockHp, isSweetSpot);

    setIsSwinging(true);
    setRockShaking(true);
    setLastCritical(hit.isCritical);
    setFeedback(hit.feedback);
    if (hit.isCritical) {
      setPerfectStrikes((p) => p + 1);
    }

    // Spawn 2D rock fragments
    const count = hit.broken ? 8 : hit.isCritical ? 6 : 4;
    const nextChips: RockChip[] = Array.from({ length: count }).map((_, idx) => ({
      id: chipIdRef.current++,
      dx: (idx % 2 === 0 ? -1 : 1) * (24 + ((idx * 17) % 48)),
      dy: -(18 + ((idx * 23) % 44)),
      rot: (idx % 2 === 0 ? -1 : 1) * (35 + idx * 20),
      size: hit.broken ? 9 : 6 + (idx % 3),
      critical: hit.isCritical,
    }));
    setChips(nextChips);

    window.setTimeout(() => {
      setIsSwinging(false);
      setRockShaking(false);
    }, 180);

    if (hit.broken) {
      setRockHp(0);
      setShattered(true);
      const nextCount = stonesBroken + 1;
      if (nextCount >= PRISON_WORKSHOP_TARGET_ROCKS) {
        playCashGain();
      }
      window.setTimeout(() => {
        setStonesBroken(nextCount);
        setChips([]);
        if (nextCount < PRISON_WORKSHOP_TARGET_ROCKS) {
          setRockHp(PRISON_WORKSHOP_ROCK_HP);
          setShattered(false);
          setFeedback(`Pedra ${nextCount + 1} de ${PRISON_WORKSHOP_TARGET_ROCKS} posicionada. Continue!`);
        } else {
          setShattered(false);
          setFeedback('Todas as pedras do turno foram quebradas!');
        }
      }, 420);
    } else {
      setRockHp(hit.newHp);
    }
  };

  const damageStage = PRISON_WORKSHOP_ROCK_HP - rockHp; // 0..4
  const inSweetZone = meterPos >= 36 && meterPos <= 64;
  const pickaxeTransform = isSwinging
    ? 'translate(226, 118) rotate(-66)'
    : 'translate(262, 86) rotate(-18)';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="prison-workshop-title"
      data-testid="prison-workshop-modal"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
    >
      <div className="w-full max-w-md max-h-[92vh] flex flex-col rounded-2xl border border-[#D4AF37]/40 bg-[#121217] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-white/10 bg-[#16161D] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#231D11] border border-[#D4AF37]/40 flex items-center justify-center shrink-0">
              <Hammer className="w-4 h-4 text-[#D4AF37]" />
            </div>
            <div className="min-w-0">
              <h2
                id="prison-workshop-title"
                className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] break-words"
              >
                Oficina Prisional
              </h2>
              <p className="text-[11px] text-[#A6A199]">
                Pedras quebradas:{' '}
                <span className="font-mono-num text-[#D4AF37] font-semibold">
                  {stonesBroken}/{PRISON_WORKSHOP_TARGET_ROCKS}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-3.5 sm:p-4 space-y-3 overflow-y-auto flex-1 min-h-0">
          {/* 2D Quarry Scene */}
          <button
            type="button"
            data-testid="workshop-rock-hit-btn"
            disabled={isDone}
            onClick={handleStrike}
            className={`relative w-full rounded-xl border overflow-hidden select-none block text-left transition-colors ${
              isDone
                ? 'border-emerald-500/40 bg-[#14171A] cursor-default'
                : 'border-white/12 bg-[#16171C] hover:border-[#D4AF37]/50 active:scale-[0.995] cursor-pointer'
            }`}
          >
            <svg
              viewBox="0 0 360 210"
              className="w-full h-auto block"
              aria-label="Cena 2D da oficina prisional com picareta quebrando pedra"
            >
              <defs>
                <linearGradient id="quarrySky" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1A1B22" />
                  <stop offset="100%" stopColor="#26252B" />
                </linearGradient>
                <linearGradient id="quarryGround" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#35322E" />
                  <stop offset="100%" stopColor="#211F1C" />
                </linearGradient>
                <linearGradient id="stoneMain" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#8E8B84" />
                  <stop offset="55%" stopColor="#65635E" />
                  <stop offset="100%" stopColor="#454440" />
                </linearGradient>
                <linearGradient id="pickSteel" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#D4D4D8" />
                  <stop offset="50%" stopColor="#94A3B8" />
                  <stop offset="100%" stopColor="#52525B" />
                </linearGradient>
                <linearGradient id="workshopPlayerSkin" x1="0" y1="0" x2="1" y2="0.35">
                  <stop offset="0" stopColor="#98633F" />
                  <stop offset="0.42" stopColor="#D4A373" />
                  <stop offset="0.68" stopColor="#F0C59B" />
                  <stop offset="1" stopColor="#A56B48" />
                </linearGradient>
              </defs>

              {/* Background sky & prison wall */}
              <rect x="0" y="0" width="360" height="145" fill="url(#quarrySky)" />
              {/* Concrete penitentiary wall */}
              <rect x="0" y="34" width="360" height="106" fill="#2A2B31" />
              <line x1="0" y1="68" x2="360" y2="68" stroke="#1E1F24" strokeWidth="1.5" />
              <line x1="0" y1="104" x2="360" y2="104" stroke="#1E1F24" strokeWidth="1.5" />
              <line x1="72" y1="34" x2="72" y2="140" stroke="#212228" strokeWidth="1.5" />
              <line x1="180" y1="34" x2="180" y2="140" stroke="#212228" strokeWidth="1.5" />
              <line x1="288" y1="34" x2="288" y2="140" stroke="#212228" strokeWidth="1.5" />

              {/* Barbed wire fence silhouette along wall top */}
              <line x1="0" y1="22" x2="360" y2="22" stroke="#52525B" strokeWidth="1.5" />
              <line x1="0" y1="31" x2="360" y2="31" stroke="#3F3F46" strokeWidth="1" />
              {[30, 90, 150, 210, 270, 330].map((x) => (
                <g key={x}>
                  <line x1={x} y1="16" x2={x} y2="36" stroke="#52525B" strokeWidth="2" />
                  <circle cx={x + 25} cy="22" r="3" fill="none" stroke="#71717A" strokeWidth="1" />
                </g>
              ))}

              {/* Quarry floor */}
              <rect x="0" y="138" width="360" height="72" fill="url(#quarryGround)" />
              <ellipse cx="176" cy="176" rx="84" ry="18" fill="#141311" opacity="0.55" />
              <PrisonerFigure
                x={68}
                y={38}
                scale={0.63}
                skin="#B57D52"
                hair="#27272A"
                shirt="#3A3A42"
                pose="work"
                opacity={0.88}
              />
              <PrisonerFigure
                x={294}
                y={40}
                scale={0.63}
                skin="#8D5524"
                hair="#18181B"
                shirt="#33333B"
                pose="work"
                opacity={0.84}
              />

              {/* Small decorative broken stones pile on left */}
              <polygon points="24,174 44,160 66,166 72,180 28,182" fill="#575550" stroke="#302F2C" strokeWidth="1.5" />
              <polygon points="48,179 68,168 88,176 80,186 52,186" fill="#6E6B65" stroke="#302F2C" strokeWidth="1.5" />

              {/* Boulder (intact / cracked / shattered) */}
              <g
                transform={
                  rockShaking
                    ? 'translate(176, 134) translate(-4, 2) rotate(-2)'
                    : 'translate(176, 134)'
                }
                style={{ transition: 'transform 90ms ease-out' }}
              >
                {!shattered && !isDone ? (
                  <>
                    {/* Main 2D stone polygon */}
                    <polygon
                      points="-64,34 -72,4 -46,-34 10,-42 58,-22 72,14 54,38 -12,42"
                      fill="url(#stoneMain)"
                      stroke="#2B2A28"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                    />
                    {/* Facet highlights */}
                    <polygon
                      points="-46,-34 10,-42 22,-10 -24,-6"
                      fill="#A39F97"
                      opacity="0.45"
                    />
                    <polygon
                      points="10,-42 58,-22 44,12 22,-10"
                      fill="#4B4945"
                      opacity="0.55"
                    />
                    <polygon
                      points="-64,34 -24,-6 22,-10 54,38 -12,42"
                      fill="#3B3935"
                      opacity="0.32"
                    />

                    {/* Progressive Crack Lines */}
                    {damageStage >= 1 && (
                      <path
                        d="M -6,-36 L 2,-16 L -10,-2 L -2,12"
                        fill="none"
                        stroke="#1A1917"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}
                    {damageStage >= 2 && (
                      <path
                        d="M 2,-16 L 24,-8 L 38,8 M -10,-2 L -36,10 L -48,24"
                        fill="none"
                        stroke="#1A1917"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}
                    {damageStage >= 3 && (
                      <path
                        d="M -2,12 L 10,36 M 24,-8 L 46,-14 M -36,10 L -18,32"
                        fill="none"
                        stroke="#11100E"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}

                    {/* Glowing fissure sweet spot cue */}
                    <circle
                      cx="0"
                      cy="-10"
                      r={inSweetZone ? 14 : 9}
                      fill={inSweetZone ? '#D4AF37' : '#A8A29E'}
                      opacity={inSweetZone ? 0.3 : 0.14}
                    />
                    <circle
                      cx="0"
                      cy="-10"
                      r="4"
                      fill={inSweetZone ? '#FDE047' : '#D4D4D8'}
                      opacity={inSweetZone ? 0.95 : 0.45}
                    />
                  </>
                ) : (
                  /* Shattered stone halves */
                  <g>
                    <polygon
                      points="-82,36 -86,8 -58,-18 -18,-6 -24,38"
                      fill="#6C6A64"
                      stroke="#262523"
                      strokeWidth="2"
                    />
                    <polygon
                      points="18,-2 62,-16 84,14 68,38 22,36"
                      fill="#5B5954"
                      stroke="#262523"
                      strokeWidth="2"
                    />
                    <polygon
                      points="-14,24 6,16 16,36 -8,40"
                      fill="#7A7770"
                      stroke="#262523"
                      strokeWidth="1.5"
                    />
                  </g>
                )}

                {/* Flying 2D rock chips & golden sparks */}
                {chips.map((chip) => (
                  <g
                    key={chip.id}
                    transform={`translate(${chip.dx}, ${chip.dy}) rotate(${chip.rot})`}
                  >
                    <polygon
                      points={`0,-${chip.size} ${chip.size},2 -${chip.size * 0.7},${chip.size * 0.8}`}
                      fill={chip.critical ? '#FACC15' : '#A8A29E'}
                      stroke="#27272A"
                      strokeWidth="1"
                    />
                  </g>
                ))}
              </g>

              {/* 2D Animated Pickaxe (Picareta) */}
              <g
                transform={pickaxeTransform}
                style={{ transition: 'transform 115ms cubic-bezier(0.22, 1, 0.36, 1)' }}
              >
                {/* Bare forearms enter from the lower edge and follow the tool. */}
                <path
                  d="M-39,143 C-38,119 -26,87 -7,39 Q-3,30 4,34 L0,48 C-14,91 -22,119 -23,151 Z"
                  fill="url(#workshopPlayerSkin)"
                  stroke="#17181D"
                  strokeOpacity="0.32"
                  strokeWidth="1.2"
                />
                <path
                  d="M38,141 C32,117 18,94 3,69 Q-3,61 4,57 L12,64 C32,87 46,114 52,143 Z"
                  fill="url(#workshopPlayerSkin)"
                  stroke="#17181D"
                  strokeOpacity="0.32"
                  strokeWidth="1.2"
                />
                <path d="M-31,125 Q-26,107 -19,92 M29,123 Q23,106 15,95" fill="none" stroke="#FFF0DC" strokeOpacity="0.38" strokeWidth="2.2" strokeLinecap="round" />
                {/* Wooden handle */}
                <rect
                  x="-5"
                  y="-6"
                  width="10"
                  height="86"
                  rx="4"
                  fill="#8B5A2B"
                  stroke="#3E2510"
                  strokeWidth="2"
                />
                <line x1="-1" y1="6" x2="-1" y2="74" stroke="#A97442" strokeWidth="1.5" opacity="0.65" />
                {/* Grip tape */}
                <rect x="-5.5" y="54" width="11" height="20" rx="2" fill="#27272A" />
                {/* Forged steel collar */}
                <rect x="-9" y="-14" width="18" height="16" rx="3" fill="#52525B" stroke="#18181B" strokeWidth="2" />
                {/* Curved double pickaxe head */}
                <path
                  d="M -60,8 Q -30,-16 0,-12 Q 28,-16 54,4 L 46,12 Q 24,-2 0,0 Q -26,-2 -52,16 Z"
                  fill="url(#pickSteel)"
                  stroke="#18181B"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                {/* Gleam along pick tip */}
                <path d="M -52,9 Q -28,-8 -6,-7" fill="none" stroke="#F8FAFC" strokeWidth="1.8" opacity="0.7" />
                <PrisonGripHand x={0} y={31} skin="#D4A373" scale={0.82} pose="tool" rotation={-5} />
                <PrisonGripHand x={0} y={60} skin="#D4A373" scale={0.84} pose="tool" rotation={4} />
              </g>

              {/* Rock HP pips inside stage top-left */}
              {!isDone && (
                <g transform="translate(14, 14)">
                  <rect x="0" y="0" width="96" height="24" rx="6" fill="#09090B" opacity="0.78" stroke="#3F3F46" />
                  <text x="8" y="15" fill="#D4D4D8" fontSize="9.5" fontWeight="700" fontFamily="monospace">
                    PEDRA {stonesBroken + 1}/{PRISON_WORKSHOP_TARGET_ROCKS}
                  </text>
                </g>
              )}

              {/* Remaining hits badge top-right */}
              {!isDone && (
                <g transform="translate(262, 14)">
                  <rect x="0" y="0" width="84" height="24" rx="6" fill="#09090B" opacity="0.78" stroke="#3F3F46" />
                  {[0, 1, 2, 3].map((pip) => (
                    <rect
                      key={pip}
                      x={10 + pip * 17}
                      y="7"
                      width="13"
                      height="10"
                      rx="2"
                      fill={pip < rockHp ? '#D4AF37' : '#27272A'}
                    />
                  ))}
                </g>
              )}
            </svg>

            {/* Tap Hint Overlay before first hit */}
            {!hasInteracted && !isDone && (
              <div className="pointer-events-none absolute inset-0 flex items-end justify-center pb-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#09090B]/85 border border-[#D4AF37]/60 text-[11px] font-semibold text-[#F4F1EA] animate-pulse">
                  <Hand className="w-3.5 h-3.5 text-[#D4AF37]" />
                  Toque na pedra para bater a picareta
                </span>
              </div>
            )}
          </button>

          {/* Timing Power Bar */}
          {!isDone && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#A6A199]">Acerte a zona dourada para golpe duplo</span>
                <span
                  className={`font-mono-num font-bold ${
                    inSweetZone ? 'text-[#D4AF37]' : 'text-[#9C978E]'
                  }`}
                >
                  {inSweetZone ? 'PONTO IDEAL!' : 'Mire a fissura'}
                </span>
              </div>
              <div className="relative h-4 rounded-lg bg-[#1A1A22] border border-white/10 overflow-hidden">
                {/* Sweet spot zone (36% to 64%) */}
                <div
                  className="absolute top-0 bottom-0 bg-[#D4AF37]/30 border-x border-[#D4AF37]"
                  style={{ left: '36%', width: '28%' }}
                />
                {/* Moving indicator */}
                <div
                  className={`absolute top-0 bottom-0 w-2.5 -ml-1.25 rounded-sm ${
                    inSweetZone ? 'bg-[#FDE047] shadow-[0_0_8px_#FACC15]' : 'bg-[#F4F1EA]'
                  }`}
                  style={{ left: `${meterPos}%` }}
                />
              </div>
            </div>
          )}

          {/* Feedback banner */}
          <div
            className={`rounded-lg border px-3 py-2 text-xs text-center font-medium ${
              isDone
                ? 'border-emerald-500/35 bg-emerald-950/25 text-emerald-200'
                : lastCritical
                ? 'border-[#D4AF37]/45 bg-[#201A0E] text-[#F7DC7F]'
                : 'border-white/10 bg-[#17171F] text-[#D4D0C8]'
            }`}
          >
            {feedback}
          </div>

          {/* Completion Summary */}
          {isDone && (
            <div
              data-testid="workshop-summary-box"
              className="rounded-xl border border-[#D4AF37]/35 bg-[#181510] p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#D4AF37] inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  {summary.ratingLabel}
                </span>
                <span className="font-mono-num text-[11px] text-[#E5E0D5]">
                  {summary.perfectStrikes} golpes certeiros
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
                  <div className="text-[10px] text-[#9C978E]">Pagamento</div>
                  <div className="font-mono-num text-xs font-bold text-[#D4AF37]">
                    +${summary.cashEarned}
                  </div>
                </div>
                <div className="rounded-lg bg-[#111116] border border-white/8 p-2">
                  <div className="text-[10px] text-[#9C978E]">Conduta</div>
                  <div className="font-mono-num text-xs font-bold text-sky-400">
                    +{summary.goodBehaviorGain}%
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-white/10 bg-[#16161D] flex items-center gap-2 shrink-0">
          {!isDone ? (
            <button
              type="button"
              onClick={handleStrike}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#D4AF37] hover:bg-[#E2BE48] text-[#09090B] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Hammer className="w-4 h-4 shrink-0" />
              <span>Bater Picareta</span>
            </button>
          ) : (
            <button
              type="button"
              data-testid="workshop-confirm-btn"
              onClick={() => onComplete({ stonesBroken, perfectStrikes })}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-[#F4F1EA] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>Concluir Oficina Prisional</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
