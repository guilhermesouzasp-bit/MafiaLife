import React, { useState } from 'react';
import { CheckCircle2, Hand, Sparkles } from 'lucide-react';
import {
  PRISON_CAFETERIA_TARGET_PLATES,
  summarizePrisonCafeteria,
} from '../../game/minigames';
import { playCashGain, playUiClick } from '../../game/sound';

interface PrisonCafeteriaModalProps {
  onComplete: (result: { servedPlates: number; targetPlates: number; spills: number }) => void;
  onCancel: () => void;
}

const PRISONER_PROFILES = [
  { name: 'Detento da Ala A', skin: '#D4A373', sleeve: '#52525B', hair: '#27272A', shirt: '#3F3F46' },
  { name: 'Detento da Ala B', skin: '#8D5524', sleeve: '#4B5563', hair: '#18181B', shirt: '#374151' },
  { name: 'Detento da Ala C', skin: '#E5B89B', sleeve: '#57534E', hair: '#44403C', shirt: '#44403C' },
  { name: 'Detento do Pátio', skin: '#B57D52', sleeve: '#475569', hair: '#1C1917', shirt: '#334155' },
];

/**
 * Refeitório em primeira pessoa, no estilo do boxe: o jogador vê os próprios
 * braços e mãos em primeiro plano, o caldeirão à esquerda, a bandeja com o
 * pratinho no meio sobre o balcão e o preso à frente, segurando a bandeja e
 * esperando ser servido. Sem título dentro do layout da cena.
 */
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
    setFeedback(`Servindo ${currentPrisoner.name}`);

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
          : `Prato servido para ${currentPrisoner.name}! Próximo preso chegando`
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

  // Concha na mão direita do jogador: dentro do caldeirão, levantada cheia
  // no caminho, ou virada sobre o pratinho despejando.
  const ladleTransform = pouring
    ? 'translate(232, 176) rotate(-34)'
    : ladleFull
      ? 'translate(168, 138) rotate(-8)'
      : 'translate(88, 164) rotate(16)';
  // Ponta do cabo da concha, onde a mão direita do jogador segura.
  const ladleGrip = pouring
    ? { x: 210, y: 140 }
    : ladleFull
      ? { x: 162, y: 96 }
      : { x: 99, y: 122 };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Servir comida aos presos no refeitório"
      data-testid="prison-cafeteria-modal"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
    >
      <div className="w-full max-w-md max-h-[92vh] flex flex-col rounded-2xl border border-[#D4AF37]/40 bg-[#121217] shadow-2xl overflow-hidden">
        {/* Body */}
        <div className="p-3.5 sm:p-4 space-y-3 overflow-y-auto flex-1 min-h-0">
          {/* Cena em primeira pessoa do refeitório */}
          <div className="relative rounded-xl border border-white/12 bg-[#17181E] overflow-hidden select-none">
            <svg
              viewBox="0 0 360 260"
              className="w-full h-auto block"
              data-first-person-scene="cafeteria"
              aria-label="Primeira pessoa no refeitório prisional: seus braços em primeiro plano, caldeirão à esquerda, bandeja com prato no meio e o preso à frente esperando"
            >
              <defs>
                <linearGradient id="cafeteriaWall" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#26272F" />
                  <stop offset="100%" stopColor="#1B1C22" />
                </linearGradient>
                <linearGradient id="counterSteel" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#565D69" />
                  <stop offset="55%" stopColor="#3A3F49" />
                  <stop offset="100%" stopColor="#26292F" />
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
                <radialGradient id="cafeteriaLight" cx="50%" cy="18%" r="75%">
                  <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Parede de azulejos do refeitório ao fundo */}
              <rect x="0" y="0" width="360" height="152" fill="url(#cafeteriaWall)" />
              {[45, 90, 135, 180, 225, 270, 315].map((x) => (
                <line key={x} x1={x} y1="0" x2={x} y2="152" stroke="#14151A" strokeWidth="1.2" />
              ))}
              {[38, 76, 114].map((y) => (
                <line key={y} x1="0" y1={y} x2="360" y2={y} stroke="#14151A" strokeWidth="1.2" />
              ))}
              {/* Janela de servir com grades atrás do preso */}
              <rect x="150" y="8" width="196" height="104" rx="5" fill="#121318" stroke="#3F3F46" strokeWidth="2" />
              {[182, 214, 246, 278, 310].map((x) => (
                <line key={x} x1={x} y1="8" x2={x} y2="112" stroke="#45454E" strokeWidth="3.2" />
              ))}
              <rect x="0" y="0" width="360" height="260" fill="url(#cafeteriaLight)" />

              {/* Presos da fila ao fundo, dos lados */}
              <g opacity="0.55">
                <rect x="45" y="84" width="14" height="16" fill="#B57D52" />
                <circle cx="52" cy="74" r="17" fill="#B57D52" />
                <path d="M 35,70 Q 52,50 69,70 L 69,62 Q 52,48 35,62 Z" fill="#27272A" />
                <path d="M 28,152 L 34,98 Q 52,88 70,98 L 76,152 Z" fill="#3A3A42" />
                <rect x="324" y="89" width="12" height="15" fill="#8D5524" />
                <circle cx="330" cy="80" r="15" fill="#8D5524" />
                <path d="M 315,76 Q 330,58 345,76 L 345,69 Q 330,56 315,69 Z" fill="#18181B" />
                <path d="M 308,152 L 314,104 Q 330,95 346,104 L 352,152 Z" fill="#33333B" />
              </g>

              {/* Preso à frente, de frente para o jogador, esperando a bandeja */}
              {!isDone && (
                <g
                  transform={plateFilled ? 'translate(8, -3)' : 'translate(0, 0)'}
                  style={{ transition: 'transform 220ms ease-out' }}
                >
                  {/* Tronco do uniforme */}
                  <path
                    d="M 196,158 L 202,102 Q 240,88 278,102 L 284,158 Z"
                    fill={currentPrisoner.shirt}
                    stroke="#141419"
                    strokeWidth="2"
                  />
                  <path d="M 228,96 L 240,116 L 252,96 L 244,92 L 236,92 Z" fill="#26262E" />
                  {/* Pescoço e cabeça */}
                  <rect x="231" y="76" width="18" height="20" rx="5" fill={currentPrisoner.skin} />
                  <ellipse cx="240" cy="58" rx="25" ry="28" fill={currentPrisoner.skin} stroke="#27272A" strokeWidth="1.6" />
                  {/* Cabelo */}
                  <path
                    d="M 215,54 Q 216,28 240,28 Q 264,28 265,54 Q 254,40 240,41 Q 226,40 215,54 Z"
                    fill={currentPrisoner.hair}
                  />
                  {/* Rosto olhando para o jogador */}
                  <circle cx="231" cy="58" r="2.6" fill="#18181B" />
                  <circle cx="249" cy="58" r="2.6" fill="#18181B" />
                  <path d="M 225,51 Q 231,48 237,51" fill="none" stroke="#27272A" strokeWidth="2" strokeLinecap="round" />
                  <path d="M 243,51 Q 249,48 255,51" fill="none" stroke="#27272A" strokeWidth="2" strokeLinecap="round" />
                  <path d="M 240,60 L 238,68 Q 240,70 243,68" fill="none" stroke="#00000055" strokeWidth="1.8" strokeLinecap="round" />
                  <path
                    d={plateFilled ? 'M 231,76 Q 240,82 249,76' : 'M 232,77 Q 240,80 248,77'}
                    fill="none"
                    stroke="#3F2A1D"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  {/* Braços do preso vindo em direção à câmera, segurando a bandeja */}
                  <path
                    d="M 204,108 L 150,186 L 172,196 L 216,122 Z"
                    fill={currentPrisoner.sleeve}
                    stroke="#141419"
                    strokeWidth="2"
                  />
                  <path
                    d="M 276,108 L 330,186 L 308,196 L 264,122 Z"
                    fill={currentPrisoner.sleeve}
                    stroke="#141419"
                    strokeWidth="2"
                  />
                </g>
              )}

              {/* Balcão de servir em perspectiva, na frente do jogador */}
              <polygon points="0,152 360,152 360,260 0,260" fill="url(#counterSteel)" />
              <line x1="0" y1="153" x2="360" y2="153" stroke="#7C8494" strokeWidth="2.5" />
              <line x1="0" y1="238" x2="360" y2="238" stroke="#1D1F24" strokeWidth="2" opacity="0.6" />

              {/* Bandeja sobre o balcão, com o pratinho no meio */}
              {!isDone && (
                <g
                  transform={plateFilled ? 'translate(8, -3)' : 'translate(0, 0)'}
                  style={{ transition: 'transform 220ms ease-out' }}
                >
                  <polygon points="146,182 336,182 352,238 130,238" fill="#101014" opacity="0.45" />
                  <polygon
                    points="142,176 332,176 348,232 126,232"
                    fill="url(#trayMetal)"
                    stroke={ladleFull ? '#D4AF37' : '#334155'}
                    strokeWidth={ladleFull ? 3 : 2}
                    strokeLinejoin="round"
                  />
                  <polygon
                    points="152,183 322,183 334,225 140,225"
                    fill="none"
                    stroke="#64748B"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                  {/* Compartimentos laterais: pãozinho e caneca */}
                  <polygon points="156,188 182,188 186,220 152,220" fill="#94A3B8" stroke="#64748B" strokeWidth="1.2" />
                  <polygon points="292,188 318,188 322,220 288,220" fill="#94A3B8" stroke="#64748B" strokeWidth="1.2" />
                  <ellipse cx="169" cy="204" rx="9" ry="12" fill="#C69253" stroke="#784C1E" strokeWidth="1.2" />
                  <path d="M 163,196 Q 169,192 175,196" fill="none" stroke="#784C1E" strokeWidth="1.4" />
                  <circle cx="305" cy="204" r="10" fill="#475569" stroke="#1E293B" strokeWidth="1.4" />
                  <circle cx="305" cy="204" r="6.5" fill="#1E293B" />

                  {/* Pratinho no meio da bandeja */}
                  <ellipse
                    cx="237"
                    cy="204"
                    rx="47"
                    ry="25"
                    fill="#E2E8F0"
                    stroke={ladleFull ? '#F59E0B' : '#64748B'}
                    strokeWidth={ladleFull ? 3 : 2}
                  />
                  <ellipse cx="237" cy="204" rx="37" ry="19" fill="#CBD5E1" stroke="#94A3B8" strokeWidth="1.2" />
                  {(plateFilled || pouring) && (
                    <g>
                      <ellipse
                        cx="237"
                        cy="204"
                        rx={plateFilled ? 31 : 20}
                        ry={plateFilled ? 15 : 10}
                        fill="url(#stewGrad)"
                      />
                      <circle cx="226" cy="201" r="4" fill="#EA580C" />
                      <circle cx="248" cy="208" r="4.2" fill="#FDE68A" />
                      <circle cx="238" cy="197" r="3.6" fill="#D97706" />
                      <circle cx="232" cy="211" r="3" fill="#65A30D" />
                      <circle cx="253" cy="200" r="2.8" fill="#65A30D" />
                    </g>
                  )}

                  {/* Mãos do preso segurando as bordas da bandeja */}
                  <ellipse cx="140" cy="196" rx="10" ry="14" fill={currentPrisoner.skin} stroke="#27272A" strokeWidth="1.6" />
                  <ellipse cx="334" cy="196" rx="10" ry="14" fill={currentPrisoner.skin} stroke="#27272A" strokeWidth="1.6" />
                  <path d="M 133,188 L 133,204 M 140,186 L 140,206 M 147,188 L 147,204" stroke="#00000044" strokeWidth="1.6" strokeLinecap="round" />
                  <path d="M 327,188 L 327,204 M 334,186 L 334,206 M 341,188 L 341,204" stroke="#00000044" strokeWidth="1.6" strokeLinecap="round" />
                </g>
              )}

              {/* Caldeirão em primeiro plano, à esquerda do jogador */}
              <g>
                <ellipse cx="80" cy="238" rx="66" ry="16" fill="#101014" opacity="0.55" />
                <path
                  d="M 18,182 L 26,228 Q 80,246 134,228 L 142,182 Z"
                  fill="#3F434D"
                  stroke="#141419"
                  strokeWidth="2.4"
                />
                <path d="M 18,198 Q 4,206 18,218" fill="none" stroke="#94A3B8" strokeWidth="3.4" strokeLinecap="round" />
                <path d="M 142,198 Q 156,206 142,218" fill="none" stroke="#94A3B8" strokeWidth="3.4" strokeLinecap="round" />
                <ellipse
                  cx="80"
                  cy="182"
                  rx="63"
                  ry="23"
                  fill="#64748B"
                  stroke={!ladleFull && !isDone ? '#D4AF37' : '#1E293B'}
                  strokeWidth={!ladleFull && !isDone ? 3 : 2.2}
                />
                <ellipse cx="80" cy="183" rx="54" ry="18" fill="url(#stewGrad)" />
                <circle cx="56" cy="179" r="4.6" fill="#EA580C" />
                <circle cx="94" cy="188" r="5" fill="#D97706" />
                <circle cx="76" cy="176" r="4" fill="#FDE68A" />
                <circle cx="108" cy="180" r="4" fill="#EA580C" />
                <circle cx="62" cy="190" r="3.4" fill="#65A30D" />
                <circle cx="98" cy="176" r="3.2" fill="#65A30D" />
                {/* Vapor subindo do caldeirão */}
                <path d="M 56,158 Q 49,146 57,134" fill="none" stroke="#E2E8F0" strokeWidth="2.4" strokeLinecap="round" opacity="0.45" />
                <path d="M 80,152 Q 87,138 79,126" fill="none" stroke="#E2E8F0" strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
                <path d="M 104,158 Q 97,146 105,134" fill="none" stroke="#E2E8F0" strokeWidth="2.4" strokeLinecap="round" opacity="0.4" />
              </g>

              {/* Fio de ensopado despejando no pratinho */}
              {pouring && (
                <path
                  d="M 218,192 Q 228,198 234,203"
                  fill="none"
                  stroke="#B45309"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
              )}

              {/* Braço esquerdo do jogador em primeiro plano, apoiado no balcão */}
              <g>
                <path
                  d="M -6,266 L 16,222 L 44,232 L 36,266 Z"
                  fill="#3F3F46"
                  stroke="#141419"
                  strokeWidth="2.2"
                />
                <path d="M 16,222 L 34,202 L 52,212 L 44,232 Z" fill="#C68863" stroke="#27272A" strokeWidth="1.8" />
                <ellipse cx="42" cy="206" rx="14" ry="10" fill="#C68863" stroke="#27272A" strokeWidth="1.8" transform="rotate(-18 42 206)" />
                <path d="M 33,198 L 38,210 M 43,196 L 47,209 M 52,198 L 55,210" stroke="#00000044" strokeWidth="1.7" strokeLinecap="round" />
              </g>

              {/* Braço direito do jogador segurando a concha: manga do
                  uniforme até o pulso, cotovelo baixo para não cobrir o
                  pratinho no meio da bandeja */}
              {!isDone && (
                <g style={{ transition: 'all 210ms cubic-bezier(0.22, 1, 0.36, 1)' }}>
                  <line
                    x1="366"
                    y1="266"
                    x2="254"
                    y2="254"
                    stroke="#3F3F46"
                    strokeWidth="38"
                    strokeLinecap="round"
                  />
                  <line
                    x1="256"
                    y1="254"
                    x2={ladleGrip.x + (254 - ladleGrip.x) * 0.2}
                    y2={ladleGrip.y + (254 - ladleGrip.y) * 0.2}
                    stroke="#45454E"
                    strokeWidth="25"
                    strokeLinecap="round"
                  />
                  <line
                    x1={ladleGrip.x + (254 - ladleGrip.x) * 0.22}
                    y1={ladleGrip.y + (254 - ladleGrip.y) * 0.22}
                    x2={ladleGrip.x + 3}
                    y2={ladleGrip.y + 5}
                    stroke="#C68863"
                    strokeWidth="17"
                    strokeLinecap="round"
                  />
                </g>
              )}

              {/* Concha na mão direita do jogador */}
              {!isDone && (
                <g
                  transform={ladleTransform}
                  style={{ transition: 'transform 210ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                >
                  <rect
                    x="-4"
                    y="-58"
                    width="8"
                    height="64"
                    rx="4"
                    fill="#CBD5E1"
                    stroke="#334155"
                    strokeWidth="1.6"
                  />
                  <circle cx="0" cy="-54" r="2.4" fill="#475569" />
                  <path
                    d="M -20,4 Q -20,25 0,25 Q 20,25 20,4 Z"
                    fill="#94A3B8"
                    stroke="#1E293B"
                    strokeWidth="2.2"
                  />
                  <ellipse cx="0" cy="4" rx="20" ry="7" fill="#CBD5E1" stroke="#334155" strokeWidth="1.6" />
                  {ladleFull && (
                    <g>
                      <ellipse cx="0" cy="5" rx="17" ry="6" fill="url(#stewGrad)" />
                      <circle cx="-6" cy="4" r="2.7" fill="#EA580C" />
                      <circle cx="6" cy="6" r="2.5" fill="#FDE68A" />
                      <circle cx="1" cy="3" r="2" fill="#65A30D" />
                    </g>
                  )}
                </g>
              )}

              {/* Mão direita do jogador fechada no cabo da concha */}
              {!isDone && (
                <g style={{ transition: 'all 210ms cubic-bezier(0.22, 1, 0.36, 1)' }}>
                  <ellipse
                    cx={ladleGrip.x}
                    cy={ladleGrip.y}
                    rx="13"
                    ry="11"
                    fill="#C68863"
                    stroke="#27272A"
                    strokeWidth="1.8"
                    transform={`rotate(-24 ${ladleGrip.x} ${ladleGrip.y})`}
                  />
                  <path
                    d={`M ${ladleGrip.x - 8},${ladleGrip.y - 6} L ${ladleGrip.x - 4},${ladleGrip.y + 7} M ${ladleGrip.x - 1},${ladleGrip.y - 8} L ${ladleGrip.x + 3},${ladleGrip.y + 7} M ${ladleGrip.x + 6},${ladleGrip.y - 6} L ${ladleGrip.x + 9},${ladleGrip.y + 5}`}
                    stroke="#00000044"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    fill="none"
                  />
                </g>
              )}

              {/* Fila concluída */}
              {isDone && (
                <g>
                  <rect x="164" y="120" width="176" height="82" rx="10" fill="#101815" stroke="#10B981" strokeWidth="1.8" />
                  <text x="252" y="156" textAnchor="middle" fill="#6EE7B7" fontSize="13" fontWeight="700">
                    FILA CONCLUÍDA!
                  </text>
                  <text x="252" y="178" textAnchor="middle" fill="#D4D4D8" fontSize="10.5">
                    {PRISON_CAFETERIA_TARGET_PLATES} bandejas servidas
                  </text>
                </g>
              )}
            </svg>

            {/* Contador de bandejas, sem título na cena */}
            <span className="absolute left-2 top-2 px-2 py-1 rounded-md bg-[#09090B]/85 border border-white/15 text-[10px] font-bold text-[#F4F1EA]">
              Bandejas servidas:{' '}
              <span className="font-mono-num text-[#D4AF37]">
                {servedCount}/{PRISON_CAFETERIA_TARGET_PLATES}
              </span>
            </span>

            {/* Áreas de toque sobre o caldeirão e sobre o pratinho */}
            {!isDone && (
              <>
                <button
                  type="button"
                  data-testid="cafeteria-pot-btn"
                  onClick={handleScoopPot}
                  aria-label="Pegar comida no caldeirão com a concha"
                  className="absolute left-0 top-[42%] w-[42%] h-[58%] cursor-pointer bg-transparent focus:outline-none"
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
                  className="absolute right-0 top-[42%] w-[58%] h-[58%] cursor-pointer bg-transparent focus:outline-none"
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
