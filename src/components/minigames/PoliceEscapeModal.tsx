import React, { useMemo, useState } from 'react';
import { Compass, Radio, ShieldCheck, Siren, X } from 'lucide-react';
import {
  ESCAPE_ROUTE_LABELS,
  EscapeRouteKind,
  evaluateEscapeRoute,
} from '../../game/minigames';

interface PoliceEscapeModalProps {
  title?: string;
  subtitle?: string;
  onComplete: (result: { evadedSteps: number; totalSteps: number }) => void;
  onClose: () => void;
}

const TOTAL_STEPS = 4;
const ROUTES: EscapeRouteKind[] = ['alley', 'avenue', 'warehouse'];

function pickRandomHint(stepSeed: number): EscapeRouteKind {
  return ROUTES[Math.floor((Math.random() * 10 + stepSeed) % ROUTES.length)];
}

export const PoliceEscapeModal: React.FC<PoliceEscapeModalProps> = ({
  title = 'Plano de Fuga do Presídio',
  subtitle = 'Acerte as rotas de fuga para romper o perímetro da penitenciária.',
  onComplete,
  onClose,
}) => {
  const [step, setStep] = useState(1);
  const [evadedCount, setEvadedCount] = useState(0);
  const [results, setResults] = useState<Array<'pending' | 'evaded' | 'caught'>>([
    'pending',
    'pending',
    'pending',
    'pending',
  ]);
  const [hintRoute, setHintRoute] = useState<EscapeRouteKind>(() => pickRandomHint(1));
  const [feedback, setFeedback] = useState(
    'As sirenes se aproximam do quarteirão. Evite a rota indicada pelo rádio da patrulha.'
  );
  const [finished, setFinished] = useState(false);

  const hintLabel = useMemo(() => ESCAPE_ROUTE_LABELS[hintRoute], [hintRoute]);

  const handleChooseRoute = (route: EscapeRouteKind) => {
    if (finished) return;
    const outcome = evaluateEscapeRoute(route, hintRoute);
    const nextResults = [...results];
    nextResults[step - 1] = outcome.evaded ? 'evaded' : 'caught';
    setResults(nextResults);
    setFeedback(outcome.feedback);

    const nextEvaded = evadedCount + (outcome.evaded ? 1 : 0);
    setEvadedCount(nextEvaded);

    if (step >= TOTAL_STEPS) {
      setFinished(true);
    } else {
      setStep((s) => s + 1);
      setHintRoute(pickRandomHint(step + 1));
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="police-escape-title"
      data-testid="police-escape-modal"
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
    >
      <div className="w-full max-w-md rounded-xl border border-[#D4AF37]/45 bg-[#121216] p-4 sm:p-5 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-3">
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-[#D4AF37] inline-flex items-center gap-1.5">
              <Siren className="w-3.5 h-3.5 text-red-400 shrink-0" />
              <span>Minigame Tátil · Fuga nas Ruas</span>
            </div>
            <h3 id="police-escape-title" className="font-display text-lg font-bold text-[#F4F1EA] leading-tight mt-0.5">
              {title}
            </h3>
            <p className="text-xs text-[#9C978E] mt-0.5">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar fuga policial"
            className="p-2 rounded-lg text-[#9C978E] hover:text-[#F4F1EA] hover:bg-white/5 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4-Step Evasion Progress */}
        <div className="grid grid-cols-4 gap-2">
          {results.map((r, idx) => (
            <div
              key={idx}
              className={`rounded-lg border py-2 text-center text-[11px] font-mono-num font-semibold ${
                r === 'evaded'
                  ? 'border-emerald-500/60 bg-[#122019] text-emerald-300'
                  : r === 'caught'
                  ? 'border-red-700/60 bg-[#241317] text-red-300'
                  : idx === step - 1 && !finished
                  ? 'border-[#D4AF37] bg-[#1F1B12] text-[#D4AF37]'
                  : 'border-white/10 bg-[#16161C] text-[#8E8A82]'
              }`}
            >
              {idx + 1}/{TOTAL_STEPS}
            </div>
          ))}
        </div>

        {/* Radio Intel Box */}
        {!finished && (
          <div className="rounded-lg border border-amber-500/35 bg-[#1B1710] px-3.5 py-2.5 flex items-center gap-2.5 text-xs">
            <Radio className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <div className="text-[#E6DFD3]">
              Rádio interceptado: patrulha concentra viaturas em{' '}
              <strong className="text-[#D4AF37]">{hintLabel}</strong>.
            </div>
          </div>
        )}

        <div className="rounded-lg border border-white/8 bg-[#0E0E13] p-3 text-xs text-[#D6D2CA] leading-relaxed min-h-[3.25rem]">
          {feedback}
        </div>

        {finished ? (
          <div className="space-y-3">
            <div className="rounded-lg border border-white/10 bg-[#17171D] p-3 text-center">
              <div className="text-xs text-[#9C978E]">Cruzamentos Despistados</div>
              <div className="font-mono-num text-xl font-bold text-[#D4AF37] mt-0.5">
                {evadedCount} / {TOTAL_STEPS}
              </div>
            </div>
            <button
              type="button"
              data-testid="escape-confirm-btn"
              onClick={() => onComplete({ evadedSteps: evadedCount, totalSteps: TOTAL_STEPS })}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] text-[#09090B] text-sm font-bold cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Confirmar Resultado da Fuga</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {ROUTES.map((routeKey) => (
              <button
                key={routeKey}
                type="button"
                data-testid={`escape-route-${routeKey}`}
                onClick={() => handleChooseRoute(routeKey)}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-lg border border-white/12 bg-[#18181F] hover:border-[#D4AF37]/60 hover:bg-[#211E17] text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
              >
                <span className="text-xs font-semibold text-[#F4F1EA] flex items-center gap-2">
                  <Compass className="w-4 h-4 text-[#D4AF37] shrink-0" />
                  <span>{ESCAPE_ROUTE_LABELS[routeKey]}</span>
                </span>
                <span className="text-[11px] text-[#9C978E]">Seguir</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
