import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Car,
  Crosshair,
  Droplets,
  FlaskConical,
  Link2,
  Skull,
  Swords,
  X,
} from 'lucide-react';
import { KILL_METHODS } from '../game/constants';
import { formatCurrency } from '../game/engine';
import { playUiClick } from '../game/sound';
import { AvatarConfig, KillMethodId } from '../game/types';
import { AvatarPortrait } from './AvatarPortrait';

interface KillMethodModalProps {
  targetName: string;
  targetSubtitle?: string;
  targetAvatar?: AvatarConfig;
  targetGender?: 'M' | 'F';
  targetAge?: number;
  isFamilyMember?: boolean;
  availableFunds: number;
  onConfirm: (method: KillMethodId) => void;
  onClose: () => void;
}

const METHOD_ICONS: Record<KillMethodId, React.ComponentType<{ className?: string }>> = {
  tiros: Crosshair,
  facadas: Swords,
  afogamento: Droplets,
  garrote: Link2,
  veneno: FlaskConical,
  freios: Car,
};

export const KillMethodModal: React.FC<KillMethodModalProps> = ({
  targetName,
  targetSubtitle,
  targetAvatar,
  targetGender = 'M',
  targetAge = 38,
  isFamilyMember = false,
  availableFunds,
  onConfirm,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<KillMethodId>('tiros');

  const selectedMethod = KILL_METHODS.find((m) => m.id === selectedId) || KILL_METHODS[0];
  const canAffordSelected = availableFunds >= selectedMethod.cost;

  const modal = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="kill-method-modal-title"
      data-testid="kill-method-modal"
      className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-4 bg-black/85"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] rounded-2xl border border-red-800/60 bg-[#121014] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-5 py-3.5 border-b border-white/10 bg-[#1C1013] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {targetAvatar ? (
              <div className="rounded-full p-[1.5px] bg-gradient-to-b from-red-500 to-red-900 shrink-0">
                <AvatarPortrait
                  avatar={targetAvatar}
                  age={targetAge}
                  gender={targetGender}
                  size={44}
                  className="rounded-full"
                />
              </div>
            ) : (
              <Skull className="w-5 h-5 text-red-400 shrink-0" />
            )}
            <div className="min-w-0">
              <h2
                id="kill-method-modal-title"
                className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] leading-tight break-words"
              >
                Como apagar {targetName}?
              </h2>
              {targetSubtitle && (
                <p className="text-[11px] text-[#C5B9B8] break-words">{targetSubtitle}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cancelar execução"
            className="p-1.5 rounded-lg text-[#9C978E] hover:text-[#F4F1EA] hover:bg-white/5 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-3.5">
          {isFamilyMember && (
            <div
              data-testid="family-kill-extreme-risk-banner"
              className="rounded-xl border border-red-600/70 bg-red-950/45 p-3 flex items-start gap-2.5 text-xs text-red-100"
            >
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-red-300 uppercase tracking-wide">Risco Extremo · Lei da Omertà:</strong>{' '}
                Apagar um membro da própria família tem altíssima chance de fracasso, emboscada letal pela escolta, prisão imediata ou expulsão definitiva da família.
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2">
            {KILL_METHODS.map((method) => {
              const Icon = METHOD_ICONS[method.id];
              const active = selectedId === method.id;
              const affordable = availableFunds >= method.cost;
              const statLabel =
                method.scaleStat === 'inteligencia'
                  ? 'Inteligência'
                  : method.scaleStat === 'saude'
                  ? 'Saúde / Força'
                  : 'Reputação';

              return (
                <button
                  key={method.id}
                  type="button"
                  data-testid={`kill-method-option-${method.id}`}
                  disabled={!affordable}
                  onClick={() => {
                    playUiClick();
                    setSelectedId(method.id);
                  }}
                  className={`text-left rounded-xl border p-3 transition-colors ${
                    !affordable
                      ? 'border-white/5 bg-[#151318] opacity-45 cursor-not-allowed'
                      : active
                      ? 'border-red-500 bg-[#261217] ring-1 ring-red-500/40 cursor-pointer'
                      : 'border-white/10 bg-[#18161D] hover:border-red-500/45 cursor-pointer'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#F4F1EA]">
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-red-400' : 'text-[#D4AF37]'}`} />
                      <span>{method.label}</span>
                    </span>
                    <div className="flex items-center gap-2 shrink-0 text-[11px] font-mono-num">
                      <span
                        className={
                          method.stealthLabel === 'Alto Sigilo'
                            ? 'text-emerald-400'
                            : method.stealthLabel === 'Médio Sigilo'
                            ? 'text-amber-300'
                            : 'text-red-400'
                        }
                      >
                        {method.stealthLabel}
                      </span>
                      {method.cost > 0 && (
                        <span className="text-emerald-400 font-bold">
                          {formatCurrency(method.cost)}
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-[#A8A39B] mt-1 leading-snug">
                    {method.shortDesc}
                  </p>
                  <div className="mt-1.5 text-[10px] text-[#8E8A82] font-mono-num">
                    Escala com: <span className="text-[#E4E0D8]">{statLabel}</span>
                    {method.suspicionModifier > 0
                      ? ` · +${method.suspicionModifier} Suspeita extra`
                      : ` · ${method.suspicionModifier} Suspeita`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 px-4 sm:px-5 py-3.5 border-t border-white/10 bg-[#151217] flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 px-3 rounded-xl border border-white/15 bg-[#1C1B22] hover:bg-[#25242E] text-xs font-semibold text-[#E4E0D8] cursor-pointer"
          >
            Recuar
          </button>
          <button
            type="button"
            data-testid="confirm-kill-method-btn"
            disabled={!canAffordSelected}
            onClick={() => onConfirm(selectedId)}
            className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#991B1B] to-[#7F1D1D] hover:from-[#B91C1C] hover:to-[#991B1B] disabled:opacity-45 text-xs font-bold text-[#F4F1EA] inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Skull className="w-3.5 h-3.5 shrink-0" />
            <span>Executar</span>
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
};
