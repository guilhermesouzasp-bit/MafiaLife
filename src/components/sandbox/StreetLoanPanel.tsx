import React, { useState } from 'react';
import { AlertTriangle, Banknote, CheckCircle2, Skull } from 'lucide-react';
import { formatCurrency } from '../../game/engine';
import { STREET_LENDERS, getTotalStreetDebt } from '../../game/sandbox';
import { GameState } from '../../game/types';

interface StreetLoanPanelProps {
  state: GameState;
  onBorrow: (lenderId: string, amount: number) => void;
  onRepay: (loanId: string, amount?: number) => void;
}

export const StreetLoanPanel: React.FC<StreetLoanPanelProps> = ({
  state,
  onBorrow,
  onRepay,
}) => {
  const [selectedLenderId, setSelectedLenderId] = useState(STREET_LENDERS[0].id);
  const [amount, setAmount] = useState(5000);
  const blocked = state.police.imprisoned || state.character.age < 18;
  const loans = state.sandbox?.streetLoans ?? [];
  const totalDebt = getTotalStreetDebt(state);
  const activeLender = STREET_LENDERS.find((l) => l.id === selectedLenderId) ?? STREET_LENDERS[0];

  const handleSelectLender = (id: string) => {
    setSelectedLenderId(id);
    const next = STREET_LENDERS.find((l) => l.id === id);
    if (next && amount > next.maxAmount) {
      setAmount(next.maxAmount);
    }
  };

  return (
    <section
      data-testid="street-loan-panel"
      className="rounded-xl border border-[#991B1B]/45 bg-[#151113] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5 min-w-0">
          <h3 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] flex items-center gap-2">
            <Skull className="w-4 h-4 text-red-400 shrink-0" />
            <span>Agiota &amp; Dívidas de Rua</span>
          </h3>
          <p className="text-xs text-[#B5A9AA] leading-relaxed">
            Peça dinheiro aqui, em Finanças → Banco. Sem exigência de renda, mas os juros correm a cada rodada sobre o saldo. Se passar uma rodada sem pagar, a dívida vence: nasce a repercussão “Cobrança sem paciência” (aba Vida) e atrasos maiores geram cobrança violenta. Pague ou quite nesta mesma tela.
          </p>
        </div>
        <div className="text-right font-mono-num shrink-0">
          <div className="text-[11px] text-[#9C978E]">{loans.length}/3 ativas</div>
          {totalDebt > 0 && (
            <div className="text-xs font-bold text-red-400">Total: {formatCurrency(totalDebt)}</div>
          )}
        </div>
      </div>

      {/* Lender choices */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {STREET_LENDERS.map((lender) => {
          const active = lender.id === selectedLenderId;
          return (
            <button
              key={lender.id}
              type="button"
              disabled={blocked}
              data-testid={`street-lender-${lender.id}`}
              onClick={() => handleSelectLender(lender.id)}
              className={`min-h-[44px] text-left rounded-xl border p-3 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                active
                  ? 'border-red-500/75 bg-[#241316]'
                  : 'border-white/10 bg-[#181517] hover:border-white/25'
              }`}
            >
              <div className="text-xs font-bold text-[#F4F1EA] leading-snug">{lender.name}</div>
              <div className="text-[11px] text-[#A69C9D] mt-0.5">
                {lender.label} ·{' '}
                <span className="font-mono-num font-semibold text-red-300">
                  {Math.round(lender.monthlyRate * 100)}% por rodada
                </span>
              </div>
              <div className="text-[11px] font-mono-num text-[#D4AF37] mt-1">
                Até {formatCurrency(lender.maxAmount)}
              </div>
            </button>
          );
        })}
      </div>

      {/* Borrow controls */}
      <div className="space-y-2.5 rounded-xl border border-white/8 bg-[#120F11] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[#C5C0B8]">{activeLender.description}</span>
          <span className="font-mono-num font-bold text-[#D4AF37]">{formatCurrency(amount)}</span>
        </div>

        <input
          type="range"
          min={1000}
          max={activeLender.maxAmount}
          step={1000}
          value={Math.min(amount, activeLender.maxAmount)}
          disabled={blocked}
          onChange={(e) => setAmount(Number(e.target.value))}
          aria-label="Valor do empréstimo com agiota"
          className="w-full accent-[#B91C1C]"
        />

        <div className="flex flex-wrap gap-2">
          {[2000, 5000, 15000, 50000]
            .filter((v) => v <= activeLender.maxAmount)
            .map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={blocked}
                onClick={() => setAmount(preset)}
                className={`min-h-[38px] px-3 rounded-lg border text-xs font-mono-num cursor-pointer disabled:opacity-45 ${
                  amount === preset
                    ? 'border-[#D4AF37] bg-[#221C10] text-[#D4AF37]'
                    : 'border-white/10 bg-[#191619] text-[#B5B0A8]'
                }`}
              >
                {formatCurrency(preset)}
              </button>
            ))}
        </div>

        <button
          type="button"
          data-testid="borrow-street-loan-btn"
          disabled={blocked || loans.length >= 3}
          onClick={() => onBorrow(activeLender.id, amount)}
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-45 disabled:cursor-not-allowed text-xs font-semibold text-[#F4F1EA] cursor-pointer"
        >
          <Banknote className="w-4 h-4 shrink-0" />
          <span>
            Pegar {formatCurrency(amount)} com {activeLender.name}
          </span>
        </button>
      </div>

      {/* Active street debts */}
      <div className="space-y-2 pt-1 border-t border-white/8">
        {loans.length === 0 ? (
          <p className="text-xs text-[#9C978E]">Nenhuma dívida de rua ativa no momento.</p>
        ) : (
          loans.map((loan) => {
            const halfPay = Math.min(loan.principal, Math.max(500, Math.round(loan.principal * 0.5)));
            const urgent = loan.monthsOverdue >= 2;
            return (
              <div
                key={loan.id}
                data-testid="active-street-loan-row"
                className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  urgent ? 'border-red-500/65 bg-[#241013]' : 'border-white/10 bg-[#181416]'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-[#F4F1EA]">
                    {urgent && <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />}
                    <span>{loan.creditorName}</span>
                    <span className="text-[#8E8A82] font-normal">·</span>
                    <span className="font-mono-num text-red-300">
                      {Math.round(loan.monthlyInterestRate * 100)}% por rodada
                    </span>
                  </div>
                  <div className="text-xs font-mono-num text-[#D6D2CA]">
                    Saldo: <strong className="text-red-400">{formatCurrency(loan.principal)}</strong> · Atraso:{' '}
                    {loan.monthsOverdue} {loan.monthsOverdue === 1 ? 'rodada' : 'rodadas'}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={blocked}
                    onClick={() => onRepay(loan.id, halfPay)}
                    className="min-h-[40px] px-3 rounded-lg border border-white/15 bg-[#1D181B] hover:bg-[#282125] disabled:opacity-45 text-xs font-medium text-[#E4E0D8] cursor-pointer"
                  >
                    Pagar {formatCurrency(halfPay)}
                  </button>
                  <button
                    type="button"
                    data-testid="repay-street-loan-btn"
                    disabled={blocked}
                    onClick={() => onRepay(loan.id)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] disabled:opacity-45 text-[#09090B] text-xs font-bold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Quitar Tudo</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
