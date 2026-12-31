import React, { useEffect, useRef, useState } from 'react';
import { Hammer, Hand, Sparkles } from 'lucide-react';
import {
  PRISON_WORKSHOP_ROCK_HP,
  PRISON_WORKSHOP_TARGET_ROCKS,
  evaluatePrisonRockStrike,
  summarizePrisonWorkshop,
} from '../../game/minigames';
import { playCashGain, playUiClick } from '../../game/sound';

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

/**
 * Oficina em primeira pessoa, no estilo do boxe: o jogador vê os próprios
 * braços e mãos em primeiro plano segurando a picareta, a pedra sobre a
 * bancada à frente e os outros presos trabalhando ao fundo. Sem título
 * dentro do layout da cena.
 */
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

    // Fragmentos de pedra voando em direção à câmera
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

  // Picareta na mão direita do jogador: levantada esperando o momento certo
  // ou descendo sobre a pedra. A mão acompanha o cabo.
  const pickaxeTransform = isSwinging
    ? 'translate(228, 104) rotate(-72)'
    : 'translate(268, 86) rotate(-18)';
  const pickaxeGrip = isSwinging ? { x: 289, y: 124 } : { x: 288, y: 147 };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quebrar pedras na oficina prisional"
      data-testid="prison-workshop-modal"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
    >
      <div className="w-full max-w-md max-h-[92vh] flex flex-col rounded-2xl border border-[#D4AF37]/40 bg-[#121217] shadow-2xl overflow-hidden">
        {/* Body */}
        <div className="p-3.5 sm:p-4 space-y-3 overflow-y-auto flex-1 min-h-0">
          {/* Cena em primeira pessoa da oficina */}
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
              viewBox="0 0 360 240"
              className="w-full h-auto block"
              data-first-person-scene="workshop"
              aria-label="Primeira pessoa na oficina prisional: seus braços em primeiro plano segurando a picareta, pedra sobre a bancada à frente e presos trabalhando ao fundo"
            >
              <defs>
                <linearGradient id="workshopSky" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1D1E26" />
                  <stop offset="100%" stopColor="#2A292F" />
                </linearGradient>
                <linearGradient id="benchTop" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#5A4632" />
                  <stop offset="55%" stopColor="#42331F" />
                  <stop offset="100%" stopColor="#2C2114" />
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
                <radialGradient id="workshopLight" cx="50%" cy="14%" r="75%">
                  <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.14" />
                  <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Muro da penitenciária e cerca ao fundo */}
              <rect x="0" y="0" width="360" height="158" fill="url(#workshopSky)" />
              <rect x="0" y="36" width="360" height="112" fill="#2A2B31" />
              <line x1="0" y1="72" x2="360" y2="72" stroke="#1E1F24" strokeWidth="1.5" />
              <line x1="0" y1="110" x2="360" y2="110" stroke="#1E1F24" strokeWidth="1.5" />
              <line x1="72" y1="36" x2="72" y2="148" stroke="#212228" strokeWidth="1.5" />
              <line x1="180" y1="36" x2="180" y2="148" stroke="#212228" strokeWidth="1.5" />
              <line x1="288" y1="36" x2="288" y2="148" stroke="#212228" strokeWidth="1.5" />
              <line x1="0" y1="24" x2="360" y2="24" stroke="#52525B" strokeWidth="1.5" />
              <line x1="0" y1="33" x2="360" y2="33" stroke="#3F3F46" strokeWidth="1" />
              {[30, 90, 150, 210, 270, 330].map((x) => (
                <g key={x}>
                  <line x1={x} y1="18" x2={x} y2="38" stroke="#52525B" strokeWidth="2" />
                  <circle cx={x + 25} cy="24" r="3" fill="none" stroke="#71717A" strokeWidth="1" />
                </g>
              ))}
              <rect x="0" y="0" width="360" height="240" fill="url(#workshopLight)" />

              {/* Presos trabalhando ao fundo, dos lados da bancada */}
              <g opacity="0.6">
                {/* Preso à esquerda, curvado sobre a própria pedra */}
                <rect x="42" y="101" width="12" height="14" fill="#B57D52" />
                <circle cx="48" cy="92" r="15" fill="#B57D52" />
                <path d="M 33,88 Q 48,70 63,88 L 63,81 Q 48,68 33,81 Z" fill="#27272A" />
                <path d="M 24,158 L 32,112 Q 48,102 64,112 L 72,158 Z" fill="#3A3A42" />
                <path d="M 62,118 L 86,142 L 78,150 L 54,128 Z" fill="#3A3A42" />
                <polygon points="76,158 88,142 108,148 112,158" fill="#575550" stroke="#302F2C" strokeWidth="1.4" />
                {/* Preso à direita, de costas para a câmera */}
                <rect x="316" y="97" width="12" height="13" fill="#8D5524" />
                <circle cx="322" cy="88" r="14" fill="#8D5524" />
                <path d="M 308,84 Q 322,67 336,84 L 336,78 Q 322,65 308,78 Z" fill="#18181B" />
                <path d="M 300,158 L 307,108 Q 322,99 337,108 L 344,158 Z" fill="#33333B" />
                <path d="M 306,114 L 286,140 L 294,148 L 314,124 Z" fill="#33333B" />
                <polygon points="262,158 276,144 294,150 296,158" fill="#575550" stroke="#302F2C" strokeWidth="1.4" />
              </g>

              {/* Bancada de trabalho em perspectiva, na frente do jogador */}
              <polygon points="0,158 360,158 360,240 0,240" fill="url(#benchTop)" />
              <line x1="0" y1="159" x2="360" y2="159" stroke="#7A5F40" strokeWidth="2.5" />
              {/* Tábuas da bancada em perspectiva */}
              <line x1="60" y1="158" x2="34" y2="240" stroke="#241A0F" strokeWidth="2" opacity="0.55" />
              <line x1="150" y1="158" x2="140" y2="240" stroke="#241A0F" strokeWidth="2" opacity="0.55" />
              <line x1="240" y1="158" x2="252" y2="240" stroke="#241A0F" strokeWidth="2" opacity="0.55" />
              <line x1="320" y1="158" x2="346" y2="240" stroke="#241A0F" strokeWidth="2" opacity="0.55" />
              <line x1="0" y1="196" x2="360" y2="196" stroke="#241A0F" strokeWidth="2" opacity="0.45" />
              <ellipse cx="180" cy="192" rx="92" ry="17" fill="#171006" opacity="0.55" />

              {/* Pedras já quebradas empilhadas no canto da bancada */}
              <polygon points="16,206 38,192 60,198 66,212 20,214" fill="#575550" stroke="#302F2C" strokeWidth="1.5" />
              <polygon points="42,211 62,200 82,208 74,218 46,218" fill="#6E6B65" stroke="#302F2C" strokeWidth="1.5" />

              {/* Pedra sobre a bancada, à frente do jogador */}
              <g
                transform={
                  rockShaking
                    ? 'translate(180, 146) translate(-4, 2) rotate(-2)'
                    : 'translate(180, 146)'
                }
                style={{ transition: 'transform 90ms ease-out' }}
              >
                {!shattered && !isDone ? (
                  <>
                    <polygon
                      points="-68,42 -76,6 -48,-38 12,-46 62,-24 76,16 56,44 -12,46"
                      fill="url(#stoneMain)"
                      stroke="#2B2A28"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                    />
                    <polygon points="-48,-38 12,-46 24,-10 -26,-6" fill="#A39F97" opacity="0.45" />
                    <polygon points="12,-46 62,-24 46,14 24,-10" fill="#4B4945" opacity="0.55" />
                    <polygon points="-68,42 -26,-6 24,-10 56,44 -12,46" fill="#3B3935" opacity="0.32" />

                    {/* Rachaduras progressivas */}
                    {damageStage >= 1 && (
                      <path
                        d="M -6,-38 L 2,-16 L -10,-2 L -2,14"
                        fill="none"
                        stroke="#1A1917"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}
                    {damageStage >= 2 && (
                      <path
                        d="M 2,-16 L 26,-8 L 40,10 M -10,-2 L -38,12 L -50,26"
                        fill="none"
                        stroke="#1A1917"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}
                    {damageStage >= 3 && (
                      <path
                        d="M -2,14 L 12,40 M 26,-8 L 50,-16 M -38,12 L -18,36"
                        fill="none"
                        stroke="#11100E"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}

                    {/* Fissura dourada do ponto ideal */}
                    <circle
                      cx="0"
                      cy="-10"
                      r={inSweetZone ? 15 : 10}
                      fill={inSweetZone ? '#D4AF37' : '#A8A29E'}
                      opacity={inSweetZone ? 0.3 : 0.14}
                    />
                    <circle
                      cx="0"
                      cy="-10"
                      r="4.5"
                      fill={inSweetZone ? '#FDE047' : '#D4D4D8'}
                      opacity={inSweetZone ? 0.95 : 0.45}
                    />
                  </>
                ) : (
                  /* Pedra partida sobre a bancada */
                  <g>
                    <polygon
                      points="-86,42 -90,10 -60,-20 -18,-6 -24,44"
                      fill="#6C6A64"
                      stroke="#262523"
                      strokeWidth="2"
                    />
                    <polygon
                      points="18,-2 66,-18 88,16 70,44 22,42"
                      fill="#5B5954"
                      stroke="#262523"
                      strokeWidth="2"
                    />
                    <polygon
                      points="-14,28 8,18 18,42 -8,46"
                      fill="#7A7770"
                      stroke="#262523"
                      strokeWidth="1.5"
                    />
                  </g>
                )}

                {/* Fragmentos voando em direção à câmera */}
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

              {/* Braço esquerdo do jogador em primeiro plano, apoiado na bancada */}
              <g>
                <path
                  d="M -6,246 L 30,196 L 62,208 L 42,246 Z"
                  fill="#3F3F46"
                  stroke="#141419"
                  strokeWidth="2.2"
                />
                <path d="M 30,196 L 66,182 L 84,196 L 62,208 Z" fill="#C68863" stroke="#27272A" strokeWidth="1.8" />
                <ellipse cx="82" cy="190" rx="16" ry="10" fill="#C68863" stroke="#27272A" strokeWidth="1.8" transform="rotate(-14 82 190)" />
                <path d="M 70,182 L 76,195 M 81,180 L 86,194 M 92,182 L 96,195" stroke="#00000044" strokeWidth="1.7" strokeLinecap="round" />
              </g>

              {/* Braço direito do jogador segurando a picareta */}
              {!isDone && (
                <g style={{ transition: 'all 115ms cubic-bezier(0.22, 1, 0.36, 1)' }}>
                  <line
                    x1="366"
                    y1="246"
                    x2="322"
                    y2="216"
                    stroke="#3F3F46"
                    strokeWidth="38"
                    strokeLinecap="round"
                  />
                  <line
                    x1="326"
                    y1="218"
                    x2={pickaxeGrip.x + (326 - pickaxeGrip.x) * 0.38}
                    y2={pickaxeGrip.y + (218 - pickaxeGrip.y) * 0.38}
                    stroke="#45454E"
                    strokeWidth="27"
                    strokeLinecap="round"
                  />
                  <line
                    x1={pickaxeGrip.x + (326 - pickaxeGrip.x) * 0.4}
                    y1={pickaxeGrip.y + (218 - pickaxeGrip.y) * 0.4}
                    x2={pickaxeGrip.x + 4}
                    y2={pickaxeGrip.y + 10}
                    stroke="#C68863"
                    strokeWidth="19"
                    strokeLinecap="round"
                  />
                </g>
              )}

              {/* Picareta na mão direita do jogador */}
              {!isDone && (
                <g
                  transform={pickaxeTransform}
                  style={{ transition: 'transform 115ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                >
                  <rect
                    x="-5"
                    y="-6"
                    width="10"
                    height="88"
                    rx="4"
                    fill="#8B5A2B"
                    stroke="#3E2510"
                    strokeWidth="2"
                  />
                  <line x1="-1" y1="6" x2="-1" y2="76" stroke="#A97442" strokeWidth="1.5" opacity="0.65" />
                  <rect x="-5.5" y="56" width="11" height="20" rx="2" fill="#27272A" />
                  <rect x="-9" y="-14" width="18" height="16" rx="3" fill="#52525B" stroke="#18181B" strokeWidth="2" />
                  <path
                    d="M -62,8 Q -30,-16 0,-12 Q 28,-16 56,4 L 48,12 Q 24,-2 0,0 Q -26,-2 -54,16 Z"
                    fill="url(#pickSteel)"
                    stroke="#18181B"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <path d="M -54,9 Q -28,-8 -6,-7" fill="none" stroke="#F8FAFC" strokeWidth="1.8" opacity="0.7" />
                </g>
              )}

              {/* Mão direita do jogador fechada no cabo da picareta */}
              {!isDone && (
                <g style={{ transition: 'all 115ms cubic-bezier(0.22, 1, 0.36, 1)' }}>
                  <ellipse
                    cx={pickaxeGrip.x}
                    cy={pickaxeGrip.y}
                    rx="14"
                    ry="12"
                    fill="#C68863"
                    stroke="#27272A"
                    strokeWidth="1.8"
                    transform={`rotate(-24 ${pickaxeGrip.x} ${pickaxeGrip.y})`}
                  />
                  <path
                    d={`M ${pickaxeGrip.x - 9},${pickaxeGrip.y - 7} L ${pickaxeGrip.x - 5},${pickaxeGrip.y + 8} M ${pickaxeGrip.x - 1},${pickaxeGrip.y - 9} L ${pickaxeGrip.x + 3},${pickaxeGrip.y + 8} M ${pickaxeGrip.x + 7},${pickaxeGrip.y - 7} L ${pickaxeGrip.x + 10},${pickaxeGrip.y + 6}`}
                    stroke="#00000044"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    fill="none"
                  />
                </g>
              )}

              {/* Golpes restantes da pedra, no canto da cena */}
              {!isDone && (
                <g transform="translate(262, 12)">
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

            {/* Contador de pedras, sem título na cena */}
            <span className="absolute left-2 top-2 px-2 py-1 rounded-md bg-[#09090B]/85 border border-white/15 text-[10px] font-bold text-[#F4F1EA]">
              Pedras quebradas:{' '}
              <span className="font-mono-num text-[#D4AF37]">
                {stonesBroken}/{PRISON_WORKSHOP_TARGET_ROCKS}
              </span>
            </span>

            {/* Dica de toque antes do primeiro golpe */}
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
