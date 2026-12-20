import React, { useEffect } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  Calendar,
  Coins,
  Crown,
  Landmark,
  Receipt,
  Wallet,
  X,
} from 'lucide-react';
import { formatCurrency } from '../game/engine';
import { MonthlyFinancialLineItem, MonthlyFinancialSummary } from '../game/types';

interface MonthlySummaryModalProps {
  summary: MonthlyFinancialSummary;
  onClose: () => void;
}

function getCategoryIcon(category: MonthlyFinancialLineItem['category']) {
  switch (category) {
    case 'ativo':
      return Building2;
    case 'trabalho':
      return Wallet;
    case 'banco':
      return Landmark;
    case 'mafia':
      return Crown;
    default:
      return Receipt;
  }
}

export const MonthlySummaryModal: React.FC<MonthlySummaryModalProps> = ({ summary, onClose }) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const isPositiveNet = summary.totalNetResult >= 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="monthly-summary-title"
      data-testid="monthly-summary-modal"
      className="animate-backdrop-in fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="animate-modal-pop w-full max-w-lg max-h-[92vh] flex flex-col rounded-2xl border border-[#D4AF37]/40 noir-surface shadow-2xl overflow-hidden">
        <div className="h-px w-full noir-gold-hairline shrink-0" />

        {/* Header */}
        <div className="px-5 py-3.5 border-b border-white/10 bg-[#15151C]/90 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl border border-[#D4AF37]/40 bg-[#1D1910] flex items-center justify-center shrink-0">
              <Coins className="w-5 h-5 text-[#D4AF37]" />
            </div>
            <div className="min-w-0">
              <h2
                id="monthly-summary-title"
                className="font-display text-[clamp(0.95rem,3.6vw,1.15rem)] font-bold text-[#F4F1EA] whitespace-nowrap"
              >
                Resumo Financeiro Mensal
              </h2>
              <div className="flex items-center gap-1.5 text-[11px] text-[#A6A199] font-mono-num">
                <Calendar className="w-3 h-3 text-[#D4AF37] shrink-0" />
                <span>
                  {summary.age} {summary.age === 1 ? 'ano' : 'anos'} · {summary.dateLabel}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar resumo financeiro"
            className="btn-tactile p-1.5 rounded-lg text-[#9C978E] hover:text-[#F4F1EA] hover:bg-white/5 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 overflow-y-auto space-y-3.5 flex-1 min-h-0">
          {/* Totals Bar */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-white/8 bg-[#17171F] p-2.5">
              <div className="text-[10px] uppercase tracking-wider text-[#9C978E]">Entradas</div>
              <div
                data-testid="monthly-summary-income"
                className="font-mono-num text-sm sm:text-base font-bold text-emerald-400 mt-0.5"
              >
                +{formatCurrency(summary.totalIncome)}
              </div>
            </div>

            <div className="rounded-xl border border-white/8 bg-[#17171F] p-2.5">
              <div className="text-[10px] uppercase tracking-wider text-[#9C978E]">Saídas</div>
              <div
                data-testid="monthly-summary-expenses"
                className="font-mono-num text-sm sm:text-base font-bold text-red-400 mt-0.5"
              >
                -{formatCurrency(summary.totalExpenses)}
              </div>
            </div>

            <div
              className={`rounded-xl border p-2.5 ${
                isPositiveNet
                  ? 'border-emerald-500/35 bg-emerald-950/25'
                  : 'border-red-500/35 bg-red-950/25'
              }`}
            >
              <div className="text-[10px] uppercase tracking-wider text-[#C5C0B8]">Resultado</div>
              <div
                data-testid="monthly-summary-net"
                className={`font-mono-num text-sm sm:text-base font-bold mt-0.5 ${
                  isPositiveNet ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {summary.totalNetResult >= 0 ? '+' : ''}
                {formatCurrency(summary.totalNetResult)}
              </div>
            </div>
          </div>

          {/* Itemized Financial Activities */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#A6A199]">
              Lucros &amp; Atividades Financeiras
            </div>

            {summary.items.length === 0 ? (
              <div
                data-testid="monthly-summary-empty"
                className="rounded-xl border border-white/8 bg-[#17171F] p-4 text-center text-xs text-[#9C978E]"
              >
                Nenhuma atividade financeira ou ativo gerando lucro neste mês.
              </div>
            ) : (
              <div data-testid="monthly-summary-items" className="divide-y divide-white/8 rounded-xl border border-white/8 bg-[#17171F] overflow-hidden">
                {summary.items.map((item) => {
                  const Icon = getCategoryIcon(item.category);
                  const positive = item.amount >= 0;
                  return (
                    <div
                      key={item.id}
                      data-testid={`summary-item-${item.id}`}
                      className="px-3 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            positive ? 'text-[#D4AF37]' : 'text-red-400'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-semibold text-[#F4F1EA] leading-snug">
                            {item.label}
                          </div>
                          {item.detail && (
                            <div className="text-[11px] text-[#9C978E] leading-snug break-words">
                              {item.detail}
                            </div>
                          )}
                        </div>
                      </div>
                      <span
                        className={`font-mono-num text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-0.5 ${
                          positive ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {positive ? (
                          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <ArrowDownRight className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>
                          {positive ? '+' : ''}
                          {formatCurrency(item.amount)}
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-white/10 bg-[#15151C]/90 shrink-0">
          <button
            type="button"
            data-testid="monthly-summary-continue-btn"
            onClick={onClose}
            className="btn-tactile w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-b from-[#DFBD4B] to-[#C8A22B] hover:from-[#ECCB5C] hover:to-[#D4AF37] text-[#09090B] text-xs sm:text-sm font-bold cursor-pointer shadow-md"
          >
            <Coins className="w-4 h-4 shrink-0" />
            <span>Continuar</span>
          </button>
        </div>
      </div>
    </div>
  );
};
