import React from 'react';
import { ChevronRight, Crosshair, Scale, Sparkles } from 'lucide-react';
import { formatCurrency } from '../game/engine';
import { GameEvent } from '../game/types';
import { AvatarPortrait } from './AvatarPortrait';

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
  const titleLength = event.title.length;
  const titleFontSize =
    titleLength > 52
      ? 'clamp(0.68rem, 3vw, 0.9rem)'
      : titleLength > 40
        ? 'clamp(0.74rem, 3.3vw, 1rem)'
        : titleLength > 28
          ? 'clamp(0.86rem, 3.9vw, 1.2rem)'
          : undefined;
  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
    >
      <div className="animate-modal-pop relative w-full max-w-xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2rem)] flex flex-col rounded-2xl border border-[#D4AF37]/40 noir-surface overflow-hidden shadow-2xl">
        <div className="h-px w-full noir-gold-hairline shrink-0" />

        <div className="overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs text-[#D4AF37]">
              <span className="inline-flex items-center gap-1.5 font-semibold tracking-wide min-w-0 break-words">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {event.arcTitle && event.arcStage
                    ? `Arco: ${event.arcTitle} · Parte ${event.arcStage}/${event.arcTotalStages || 3}`
                    : CATEGORY_LABELS[event.category] || 'Evento de Vida'}
                </span>
              </span>
            </div>

            <h2 id="event-modal-title" data-testid="event-modal-title" style={{ fontSize: titleFontSize }} className="font-display text-lg sm:text-2xl font-bold text-[#F4F1EA] leading-tight whitespace-nowrap overflow-hidden">
              {event.title}
            </h2>
          </div>

          {event.targetAvatar && (
            <div
              data-testid="event-target-dossier"
              className="flex items-center gap-3 rounded-xl border border-red-700/50 bg-[#1B1114] p-2.5 sm:p-3"
            >
              <div className="rounded-full p-[2px] bg-gradient-to-b from-red-500 to-red-950 shrink-0 shadow-md">
                <AvatarPortrait
                  avatar={event.targetAvatar}
                  age={event.targetAge ?? 38}
                  gender={event.targetGender ?? 'M'}
                  size={52}
                  className="rounded-full"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-red-400">
                  <Crosshair className="w-3 h-3 shrink-0" />
                  <span>Alvo Marcado</span>
                </div>
                <div className="font-display text-[clamp(0.72rem,3.4vw,1rem)] font-bold text-[#F4F1EA] leading-tight whitespace-nowrap">
                  {event.targetName || 'Alvo Desconhecido'}
                </div>
                {event.targetRoleLabel && (
                  <div className="text-[11px] text-[#C8BEB8] leading-snug break-words">
                    {event.targetRoleLabel}
                  </div>
                )}
              </div>
            </div>
          )}

          <p className="text-xs sm:text-sm text-[#D6D2CA] leading-relaxed">{event.narrative}</p>

          <div className="space-y-2 pt-2 border-t border-white/8">
            <div className="text-xs text-[#9C978E] flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Escolha sua ação:</span>
            </div>
            {event.choices.map((choice, idx) => (
              <div
                key={choice.id}
                className="rounded-xl border border-white/12 bg-[#181820]/95 overflow-hidden"
              >
                <div className="px-3.5 py-3 space-y-2">
                {/* Decisão escrita em cima, centralizada no card */}
                <p className="text-center text-xs sm:text-sm font-medium text-[#F4F1EA] leading-snug break-words">
                  {choice.label}
                </p>
                {/* Ganho e porcentagem de êxito lado a lado, separados por
                    uma barra reta vertical no meio */}
                {choice.failChance !== undefined && (
                  <div className="flex items-center justify-center gap-3 text-[11px] text-center">
                    {choice.effects.cash !== undefined && choice.effects.cash !== 0 && (
                      <>
                        <p
                          className={`font-mono-num font-semibold ${
                            choice.effects.cash > 0 ? 'text-emerald-400' : 'text-red-400'
                          }`}
                        >
                          {choice.effects.cash > 0 ? 'Ganho' : 'Perda'} de{' '}
                          {formatCurrency(Math.abs(choice.effects.cash))}
                        </p>
                        <span aria-hidden="true" className="h-4 w-px shrink-0 bg-white/30" />
                      </>
                    )}
                    <p className="font-semibold text-red-400">
                      {Math.round((1 - choice.failChance) * 100)}% de êxito estimado
                    </p>
                  </div>
                )}
                </div>
                {/* Decidir mesclado ao card: barra embaixo cobrindo toda a
                    largura do layout, em contraste com o card */}
                <button
                  type="button"
                  data-testid="event-decide-bar"
                  onClick={() => onChoose(idx)}
                  className="btn-tactile flex w-full items-center justify-center gap-1 border-t border-white/15 bg-[#0B0B10] hover:bg-[#060609] px-4 py-2.5 text-xs font-bold text-[#F5D77A] cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[#F5D77A]"
                >
                  <span>Decidir</span>
                  <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
