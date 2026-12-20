import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Hand, Swords, X } from 'lucide-react';
import { ASSAULT_METHODS } from '../game/constants';
import { playUiClick } from '../game/sound';
import { AssaultMethodId } from '../game/types';

interface AssaultMethodModalProps {
  targetName: string;
  targetSubtitle?: string;
  targetGender: 'M' | 'F';
  isCloseFamily?: boolean;
  onConfirm: (assaultMethod: AssaultMethodId) => void;
  onClose: () => void;
}

export const AssaultMethodModal: React.FC<AssaultMethodModalProps> = ({
  targetName,
  targetSubtitle,
  targetGender,
  isCloseFamily = false,
  onConfirm,
  onClose,
}) => {
  const [selectedMethod, setSelectedMethod] = useState<AssaultMethodId>('socar');

  const actionVerb = targetGender === 'F' ? 'Agredi-la' : 'Agredi-lo';
  const methodDef = ASSAULT_METHODS.find((m) => m.id === selectedMethod) || ASSAULT_METHODS[2];

  const modal = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="assault-method-modal-title"
      data-testid="assault-method-modal"
      className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-4 bg-black/85"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] rounded-2xl border border-red-800/60 bg-[#121014] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-5 py-3.5 border-b border-white/10 bg-[#1C1013] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Swords className="w-5 h-5 text-red-400 shrink-0" />
            <div className="min-w-0">
              <h2
                id="assault-method-modal-title"
                className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] leading-tight break-words"
              >
                {actionVerb}: {targetName}
              </h2>
              {targetSubtitle && (
                <p className="text-[11px] text-[#C5B9B8] break-words">{targetSubtitle}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cancelar agressão"
            className="p-1.5 rounded-lg text-[#9C978E] hover:text-[#F4F1EA] hover:bg-white/5 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
          {isCloseFamily && (
            <div className="rounded-xl border border-amber-600/60 bg-amber-950/35 p-3 flex items-start gap-2.5 text-xs text-amber-100">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong>Atenção:</strong> Agredir um parente próximo pode provocar retaliação da família, grande perda de reputação e chamada imediata à polícia.
              </div>
            </div>
          )}

          {/* Tipo de agressão */}
          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#D4AF37]">
              Escolha o golpe
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ASSAULT_METHODS.map((m) => {
                const active = selectedMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    data-testid={`assault-method-${m.id}`}
                    onClick={() => {
                      playUiClick();
                      setSelectedMethod(m.id);
                    }}
                    className={`text-left rounded-xl border p-2.5 transition-colors cursor-pointer ${
                      active
                        ? 'border-red-500 bg-[#261217] ring-1 ring-red-500/40'
                        : 'border-white/10 bg-[#18161D] hover:border-red-500/45'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#F4F1EA] inline-flex items-center gap-1.5">
                        <Hand className="w-3.5 h-3.5 text-red-400 shrink-0" />
                        <span>{m.label}</span>
                      </span>
                      {m.id === 'estrangular' && (
                        <span className="text-[10px] font-bold text-red-400">Grave</span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#A8A39B] mt-1 leading-snug">{m.shortDesc}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 px-4 sm:px-5 py-3.5 border-t border-white/10 bg-[#151217] flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 px-3 rounded-xl border border-white/15 bg-[#1C1B22] hover:bg-[#25242E] text-xs font-semibold text-[#E4E0D8] cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            data-testid="confirm-assault-btn"
            onClick={() => onConfirm(selectedMethod)}
            className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#991B1B] to-[#7F1D1D] hover:from-[#B91C1C] hover:to-[#991B1B] text-xs font-bold text-[#F4F1EA] inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Swords className="w-3.5 h-3.5 shrink-0" />
            <span>{methodDef.label}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
};
