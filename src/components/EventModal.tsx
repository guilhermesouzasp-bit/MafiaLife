import React from 'react';
import { ChevronRight, Scale, Sparkles } from 'lucide-react';
import { GameEvent } from '../game/types';

interface EventModalProps {
  event: GameEvent;
  age: number;
  onChoose: (choiceIndex: number) => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  vida: 'Acontecimento de Vida',
  crime: 'Oportunidade nas Ruas',
  organizacao: 'Assunto da Família',
  negocios: 'Decisão Empresarial',
  financas: 'Movimento Financeiro',
  relacionamentos: 'Laços Pessoais',
  policia: 'Jurídico',
  territorio: 'Disputa Territorial',
  saude: 'Saúde & Bem-Estar',
};

export const EventModal: React.FC<EventModalProps> = ({ event, age, onChoose }) => {
  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
    >
      <div className="animate-modal-pop relative w-full max-w-xl rounded-2xl border border-[#D4AF37]/40 noir-surface overflow-hidden shadow-2xl">
        <div className="h-px w-full noir-gold-hairline" />

        <div className="p-5 sm:p-7 space-y-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs text-[#D4AF37]">
              <span className="inline-flex items-center gap-1.5 font-semibold tracking-wide min-w-0 break-words">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {event.arcTitle && event.arcStage
                    ? `Arco: ${event.arcTitle} · Parte ${event.arcStage}/${event.arcTotalStages || 3}`
                    : CATEGORY_LABELS[event.category] || 'Evento de Vida'}
                </span>
              </span>
              <span className="font-mono-num text-[#A6A199] shrink-0">
                {age} {age === 1 ? 'ano' : 'anos'}
              </span>
            </div>

            <h2 id="event-modal-title" className="font-display text-xl sm:text-2xl font-bold text-[#F4F1EA] text-balance leading-snug">
              {event.title}
            </h2>
          </div>

          <p className="text-sm sm:text-base text-[#D6D2CA] leading-relaxed">{event.narrative}</p>

          <div className="space-y-2.5 pt-2 border-t border-white/8">
            <div className="text-xs text-[#9C978E] flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Escolha sua ação:</span>
            </div>
            {event.choices.map((choice, idx) => (
              <button
                key={choice.id}
                type="button"
                onClick={() => onChoose(idx)}
                className="btn-tactile w-full text-left px-4 py-3.5 rounded-xl border border-white/12 bg-[#181820]/95 hover:bg-[#24181D] hover:border-[#D4AF37]/55 hover:shadow-md cursor-pointer group focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-[#F4F1EA] group-hover:text-[#F3D878] transition-colors">
                    {choice.label}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-[#8E8A82] group-hover:text-[#D4AF37] shrink-0 transition-colors">
                    <span>Decidir</span>
                    <ChevronRight className="w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
                {choice.failChance !== undefined && (
                  <div className="text-[11px] text-[#A6A199] mt-1">
                    Envolve risco calculado ({Math.round((1 - choice.failChance) * 100)}% de êxito estimado)
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
