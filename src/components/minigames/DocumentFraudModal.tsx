import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Clock, FileCheck2, LogOut, ShieldAlert, Stamp, X } from 'lucide-react';
import { formatCurrency } from '../../game/engine';
import {
  DOCUMENT_FRAUD_DURATION_SEC,
  DOCUMENT_FRAUD_MAX_MISTAKES,
  DocumentFraudOutcome,
  PETTY_CRIME_CONFIGS,
  computeCrimePayout,
  evaluateDocumentFraudStamp,
  generateDocumentFraudSession,
  summarizeDocumentFraud,
} from '../../game/minigames';
import {
  playError,
  playSuccess,
  playUiClick,
} from '../../game/sound';

interface DocumentFraudModalProps {
  orgName?: string;
  baseReward?: number;
  tributeRate?: number;
  onComplete: (outcome: DocumentFraudOutcome) => void;
  onCancel: () => void;
}

export const DocumentFraudModal: React.FC<DocumentFraudModalProps> = ({
  orgName,
  baseReward = PETTY_CRIME_CONFIGS.fraude.reward,
  tributeRate = 0,
  onComplete,
  onCancel,
}) => {
  const cases = useMemo(() => generateDocumentFraudSession(), []);
  const [docIndex, setDocIndex] = useState(0);
  const [step, setStep] = useState<'protocol' | 'stamp'>('protocol');
  const [mistakes, setMistakes] = useState(0);
  const [perfectStamps, setPerfectStamps] = useState(0);
  const [feedback, setFeedback] = useState<{ text: string; tone: 'gold' | 'emerald' | 'red' } | null>(null);
  const [timeLeftMs, setTimeLeftMs] = useState(DOCUMENT_FRAUD_DURATION_SEC * 1000);
  const [cursorPct, setCursorPct] = useState(14);
  const [stampFlash, setStampFlash] = useState<'perfect' | 'good' | 'smudge' | null>(null);
  const [outcome, setOutcome] = useState<DocumentFraudOutcome | null>(null);

  const deadlineRef = useRef<number>(performance.now() + DOCUMENT_FRAUD_DURATION_SEC * 1000);
  const cursorRef = useRef<number>(14);
  const dirRef = useRef<number>(1);
  const stepRef = useRef<'protocol' | 'stamp'>('protocol');
  const docIndexRef = useRef<number>(0);
  const mistakesRef = useRef<number>(0);
  const perfectRef = useRef<number>(0);
  const finishedRef = useRef<boolean>(false);

  stepRef.current = step;
  docIndexRef.current = docIndex;
  mistakesRef.current = mistakes;
  perfectRef.current = perfectStamps;

  const finalize = useCallback(
    (params: { docsCompleted: number; mistakes: number; perfectStamps: number; timedOut: boolean }) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const summary = summarizeDocumentFraud({
        docsCompleted: params.docsCompleted,
        totalDocs: cases.length,
        mistakes: params.mistakes,
        perfectStamps: params.perfectStamps,
        timedOut: params.timedOut,
      });
      if (summary.success) playSuccess();
      else playError();
      setOutcome(summary);
    },
    [cases.length]
  );

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    const tick = (now: number) => {
      if (finishedRef.current) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const rem = Math.max(0, deadlineRef.current - now);
      setTimeLeftMs(rem);
      if (rem <= 0) {
        finalize({
          docsCompleted: docIndexRef.current,
          mistakes: mistakesRef.current,
          perfectStamps: perfectRef.current,
          timedOut: true,
        });
        return;
      }

      if (stepRef.current === 'stamp') {
        const speed = 78 + docIndexRef.current * 14;
        let next = cursorRef.current + dirRef.current * speed * dt;
        if (next >= 94) {
          next = 94;
          dirRef.current = -1;
        } else if (next <= 6) {
          next = 6;
          dirRef.current = 1;
        }
        cursorRef.current = next;
        setCursorPct(next);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [finalize]);

  const currentCase = cases[Math.min(docIndex, cases.length - 1)];

  const handleSelectProtocol = (chosen: string) => {
    if (finishedRef.current || step !== 'protocol') return;
    if (chosen === currentCase.targetProtocol) {
      playUiClick();
      deadlineRef.current += 2000;
      setTimeLeftMs(Math.max(0, deadlineRef.current - performance.now()));
      setFeedback({ text: 'Protocolo idêntico! (+2 segundos) Agora alinhe e pressione o carimbo oficial.', tone: 'emerald' });
      cursorRef.current = 12;
      dirRef.current = 1;
      setCursorPct(12);
      setStep('stamp');
      return;
    }

    playError();
    const nextMistakes = mistakes + 1;
    setMistakes(nextMistakes);
    mistakesRef.current = nextMistakes;
    setFeedback({
      text: `Protocolo divergente! (${nextMistakes}/${DOCUMENT_FRAUD_MAX_MISTAKES} erros)`,
      tone: 'red',
    });
    if (nextMistakes >= DOCUMENT_FRAUD_MAX_MISTAKES) {
      finalize({
        docsCompleted: docIndex,
        mistakes: nextMistakes,
        perfectStamps,
        timedOut: false,
      });
    }
  };

  const handleStamp = useCallback(() => {
    if (finishedRef.current || stepRef.current !== 'stamp') return;
    const activeCase = cases[docIndexRef.current];
    const verdict = evaluateDocumentFraudStamp(
      cursorRef.current,
      activeCase.stampTargetPct,
      activeCase.stampTolerancePct
    );
    setStampFlash(verdict);
    setTimeout(() => setStampFlash(null), 320);

    if (verdict === 'smudge') {
      playError();
      const nextMistakes = mistakesRef.current + 1;
      setMistakes(nextMistakes);
      mistakesRef.current = nextMistakes;
      setFeedback({
        text: `Carimbo borrado fora da marca! (${nextMistakes}/${DOCUMENT_FRAUD_MAX_MISTAKES} erros)`,
        tone: 'red',
      });
      if (nextMistakes >= DOCUMENT_FRAUD_MAX_MISTAKES) {
        finalize({
          docsCompleted: docIndexRef.current,
          mistakes: nextMistakes,
          perfectStamps: perfectRef.current,
          timedOut: false,
        });
      }
      return;
    }

    playSuccess();
    deadlineRef.current += 2000;
    setTimeLeftMs(Math.max(0, deadlineRef.current - performance.now()));
    const nextPerfect = verdict === 'perfect' ? perfectRef.current + 1 : perfectRef.current;
    setPerfectStamps(nextPerfect);
    perfectRef.current = nextPerfect;
    const nextDoc = docIndexRef.current + 1;
    if (nextDoc >= cases.length) {
      finalize({
        docsCompleted: cases.length,
        mistakes: mistakesRef.current,
        perfectStamps: nextPerfect,
        timedOut: false,
      });
      return;
    }

    setFeedback({
      text: verdict === 'perfect' ? 'Selo perfeito! (+2 segundos) Próximo dossiê na mesa.' : 'Selo autenticado! (+2 segundos) Próximo documento.',
      tone: 'gold',
    });
    setDocIndex(nextDoc);
    docIndexRef.current = nextDoc;
    setStep('protocol');
    stepRef.current = 'protocol';
  }, [cases, finalize]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && stepRef.current === 'stamp' && !finishedRef.current) {
        e.preventDefault();
        handleStamp();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleStamp]);

  const timeLeftSec = (timeLeftMs / 1000).toFixed(1);
  const timerPct = Math.max(0, Math.min(100, (timeLeftMs / (DOCUMENT_FRAUD_DURATION_SEC * 1000)) * 100));
  const dangerTime = timeLeftMs <= 2500;
  const fleeLocked = timeLeftMs <= 2000;

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-testid="document-fraud-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-sm p-3 sm:p-4"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#D4AF37]/35 bg-[#121217] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-white/10 bg-[#17161D] flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-[#D4AF37] font-semibold flex items-center gap-1.5">
              <FileCheck2 className="w-3.5 h-3.5" />
              Fraude Documental · Mesa de Falsificação
            </div>
            <h3 className="font-display text-base font-bold text-[#F4F1EA]">
              Dossiê {Math.min(docIndex + 1, cases.length)} de {cases.length}
              {orgName ? <span className="text-xs font-normal text-[#A6A199]"> · {orgName}</span> : null}
            </h3>
          </div>
        </div>

        <div className="p-4 space-y-3.5">
          {!outcome ? (
            <>
              {/* Timer + Mistakes */}
              <div className="rounded-lg border border-white/10 bg-[#181820] px-3 py-2 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[#D5D1C8]">
                    <Clock className={`w-3.5 h-3.5 ${dangerTime ? 'text-red-400' : 'text-[#D4AF37]'}`} />
                    Prazo ({DOCUMENT_FRAUD_DURATION_SEC} segundos · +2 segundos por acerto)
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] text-[#A6A199]">
                      Erros:{' '}
                      <strong className={mistakes > 0 ? 'text-red-400' : 'text-emerald-400'}>
                        {mistakes}/{DOCUMENT_FRAUD_MAX_MISTAKES}
                      </strong>
                    </span>
                    <span className={`font-mono-num font-bold ${dangerTime ? 'text-red-400' : 'text-[#D4AF37]'}`}>
                      {timeLeftSec} segundos
                    </span>
                  </div>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-75 ${dangerTime ? 'bg-red-500' : 'bg-[#D4AF37]'}`}
                    style={{ width: `${timerPct}%` }}
                  />
                </div>
              </div>

              {/* Progress tabs */}
              <div className="grid grid-cols-3 gap-1.5">
                {cases.map((c, idx) => {
                  const done = idx < docIndex;
                  const active = idx === docIndex;
                  return (
                    <div
                      key={c.id}
                      className={`px-2 py-1 rounded-md text-center text-[11px] font-semibold border ${
                        done
                          ? 'border-emerald-500/40 bg-emerald-950/35 text-emerald-300'
                          : active
                            ? 'border-[#D4AF37] bg-[#D4AF37]/12 text-[#F3D77D]'
                            : 'border-white/10 bg-[#17171E] text-[#8E8980]'
                      }`}
                    >
                      #{idx + 1} {c.title.split(' ')[0]}
                    </div>
                  );
                })}
              </div>

              {/* Parchment Dossier */}
              <div className="rounded-xl border border-amber-200/35 bg-gradient-to-br from-[#F7F1E1] to-[#E8DEC4] text-[#221D16] p-3.5 shadow-inner space-y-2.5">
                <div className="flex items-start justify-between gap-2 border-b border-[#221D16]/15 pb-2">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider font-bold text-[#6E5D46]">
                      {currentCase.agency}
                    </div>
                    <div className="font-display text-sm sm:text-base font-bold text-[#1A1510]">
                      {currentCase.title}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] uppercase tracking-wider text-[#6E5D46]">Valor</div>
                    <div className="font-mono-num text-xs sm:text-sm font-bold text-[#1A1510]">
                      {currentCase.declaredValue}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-[#6E5D46]">Outorgado</div>
                    <div className="font-semibold text-[#1E1913] break-words">{currentCase.beneficiary}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-[#6E5D46]">Protocolo Matriz</div>
                    <div className="font-mono-num font-bold tracking-wider text-[#8C1D18]">
                      {currentCase.targetProtocol}
                    </div>
                  </div>
                </div>
              </div>

              {/* Interactive step */}
              {step === 'protocol' ? (
                <div className="space-y-2">
                  <div className="text-xs text-[#D5D1C8] font-medium">
                    1. Selecione a cópia idêntica ao Protocolo Matriz:
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {currentCase.protocolOptions.map((opt, idx) => (
                      <button
                        key={opt}
                        type="button"
                        data-testid={`fraud-protocol-opt-${idx}`}
                        onClick={() => handleSelectProtocol(opt)}
                        className="py-2.5 px-3 rounded-lg border border-white/15 bg-[#191922] hover:border-[#D4AF37] hover:bg-[#22202B] font-mono-num text-xs sm:text-sm font-bold text-[#F4F1EA] tracking-wider transition-colors cursor-pointer"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#D5D1C8] font-medium">
                      2. Pressione o carimbo na faixa dourada ({currentCase.sealLabel}):
                    </span>
                    <span className="text-[11px] text-[#A6A199]">Espaço ou clique</span>
                  </div>
                  <div className="relative h-10 rounded-lg border border-white/15 bg-[#171720] overflow-hidden">
                    <div
                      className="absolute top-0 bottom-0 bg-[#D4AF37]/25 border-x border-[#D4AF37]"
                      style={{
                        left: `${Math.max(0, currentCase.stampTargetPct - currentCase.stampTolerancePct)}%`,
                        width: `${currentCase.stampTolerancePct * 2}%`,
                      }}
                    />
                    <div
                      className="absolute top-0 bottom-0 w-1.5 bg-emerald-400/75"
                      style={{ left: `calc(${currentCase.stampTargetPct}% - 3px)` }}
                    />
                    <div
                      className={`absolute top-1 bottom-1 w-2.5 rounded-full shadow-lg transition-colors ${
                        stampFlash === 'smudge'
                          ? 'bg-red-500'
                          : stampFlash === 'perfect'
                            ? 'bg-emerald-400'
                            : 'bg-[#F4F1EA]'
                      }`}
                      style={{ left: `calc(${cursorPct}% - 5px)` }}
                    />
                  </div>
                  <button
                    type="button"
                    data-testid="fraud-stamp-btn"
                    onClick={handleStamp}
                    className="w-full py-2.5 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Stamp className="w-4 h-4" />
                    Carimbar Selo Oficial
                  </button>
                </div>
              )}

              {feedback && (
                <div
                  className={`text-xs rounded-lg px-3 py-2 border ${
                    feedback.tone === 'red'
                      ? 'border-red-500/35 bg-red-950/35 text-red-200'
                      : feedback.tone === 'emerald'
                        ? 'border-emerald-500/35 bg-emerald-950/35 text-emerald-200'
                        : 'border-[#D4AF37]/35 bg-[#D4AF37]/10 text-[#F3D77D]'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              <button
                type="button"
                data-testid="fraud-cancel-btn"
                disabled={fleeLocked}
                onClick={onCancel}
                className="w-full py-2 rounded-lg border border-white/12 bg-[#171720] hover:bg-[#1E1E28] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium text-[#A6A199] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Fugir da Falsificação
              </button>
            </>
          ) : (
            <div className="space-y-4 text-center py-2">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full border border-white/15 bg-[#1B1B24]">
                {outcome.success ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                ) : (
                  <ShieldAlert className="w-6 h-6 text-red-400" />
                )}
              </div>
              <div>
                <h4 className="font-display text-lg font-bold text-[#F4F1EA]">
                  {outcome.success ? 'Dossiê Autenticado!' : 'Falsificação Descoberta!'}
                </h4>
                {!outcome.success && (
                  <p className="text-xs text-[#C8C3B9] mt-1">{outcome.summaryText}</p>
                )}
              </div>
              {outcome.success ? (
                (() => {
                  const payout = computeCrimePayout(baseReward, outcome.payoutMultiplier, tributeRate);
                  return (
                    <div
                      data-testid="fraud-payout-breakdown"
                      className="rounded-lg border border-white/10 bg-[#14141B] px-3 py-2 text-[11px] font-mono-num space-y-0.5 text-left"
                    >
                      <div className="flex justify-between gap-2 text-[#A6A199]">
                        <span>Ganho</span>
                        <span>{formatCurrency(payout.grossReward)}</span>
                      </div>
                      {payout.tribute > 0 && (
                        <div className="flex justify-between gap-2 text-amber-300/90">
                          <span>Tributo ({Math.round(payout.tributeRate * 100)}%)</span>
                          <span>-{formatCurrency(payout.tribute)}</span>
                        </div>
                      )}
                      <div className="flex justify-between gap-2 text-emerald-400 font-bold pt-0.5 border-t border-white/10">
                        <span>Líquido</span>
                        <span>+{formatCurrency(payout.netProfit)}</span>
                      </div>
                    </div>
                  );
                })()
              ) : (
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="rounded-lg border border-white/10 bg-[#181820] p-2">
                    <div className="text-[10px] text-[#9C978E]">Dossiês</div>
                    <div className="font-mono-num font-bold text-[#F4F1EA]">
                      {outcome.docsCompleted}/{outcome.totalDocs}
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#181820] p-2">
                    <div className="text-[10px] text-[#9C978E]">Precisão</div>
                    <div className="font-mono-num font-bold text-[#D4AF37]">{outcome.accuracyPct}%</div>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#181820] p-2">
                    <div className="text-[10px] text-[#9C978E]">Multiplicador</div>
                    <div className="font-mono-num font-bold text-emerald-400">
                      {outcome.payoutMultiplier.toFixed(2)}x
                    </div>
                  </div>
                </div>
              )}
              <button
                type="button"
                data-testid="fraud-complete-btn"
                onClick={() => onComplete(outcome)}
                className="w-full py-2.5 rounded-lg bg-[#D4AF37] hover:bg-[#E0BE52] text-[#14120F] text-sm font-bold transition-colors cursor-pointer"
              >
                Confirmar Resultado
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
