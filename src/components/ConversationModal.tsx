import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import {
  ConversationChoice,
  ConversationContext,
  ConversationOutcome,
  ConversationStep,
  buildConversation,
} from '../game/conversation';
import { playUiClick } from '../game/sound';
import { AvatarConfig, RelationshipPerson } from '../game/types';
import { AvatarPortrait } from './AvatarPortrait';

export interface ConversationPersonView {
  name: string;
  age: number;
  gender: 'M' | 'F';
  role: RelationshipPerson['role'];
  mafiaRank?: RelationshipPerson['mafiaRank'];
  orgId?: string;
  avatar: AvatarConfig;
  subtitle?: string;
}

interface ConversationModalProps {
  person: ConversationPersonView;
  context: ConversationContext;
  title: string;
  onFinish: (outcome: ConversationOutcome) => void;
  onClose: () => void;
}

/**
 * Cena de conversa: a pessoa fala no centro e o jogador escolhe a resposta
 * nos botões embaixo, por algumas trocas, até o encerramento.
 */
export const ConversationModal: React.FC<ConversationModalProps> = ({
  person,
  context,
  title,
  onFinish,
  onClose,
}) => {
  const script = useMemo(
    () =>
      buildConversation(
        {
          name: person.name,
          gender: person.gender,
          role: person.role,
          mafiaRank: person.mafiaRank,
          orgId: person.orgId,
        },
        context
      ),
    [person, context]
  );
  const [step, setStep] = useState<ConversationStep>(script.firstStep);
  const [history, setHistory] = useState<Array<{ speaker: 'person' | 'player'; text: string }>>(
    script.playerOpeningLine
      ? [
          { speaker: 'player', text: script.playerOpeningLine },
          { speaker: 'person', text: script.firstStep.line },
        ]
      : [{ speaker: 'person', text: script.firstStep.line }]
  );
  const [deltas, setDeltas] = useState({ relation: 0, trust: 0 });
  const [closingLine, setClosingLine] = useState<string | null>(null);
  const started = history.length > (script.playerOpeningLine ? 2 : 1);

  // Animação letra por letra na fala da pessoa, igual à fala do juiz.
  const latestPersonLine = [...history].reverse().find((line) => line.speaker === 'person')?.text ?? '';
  const [typedCount, setTypedCount] = useState(0);
  const typingTimerRef = useRef<number | null>(null);
  const isTyping = typedCount < latestPersonLine.length;

  useEffect(() => {
    setTypedCount(0);
    if (typingTimerRef.current) window.clearInterval(typingTimerRef.current);
    let idx = 0;
    const total = latestPersonLine.length;
    typingTimerRef.current = window.setInterval(() => {
      idx += 1;
      setTypedCount(idx);
      if (idx >= total && typingTimerRef.current) {
        window.clearInterval(typingTimerRef.current);
        typingTimerRef.current = null;
      }
    }, 24);
    return () => {
      if (typingTimerRef.current) {
        window.clearInterval(typingTimerRef.current);
        typingTimerRef.current = null;
      }
    };
  }, [latestPersonLine, history.length]);

  const completeTypingNow = () => {
    if (typingTimerRef.current) {
      window.clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    setTypedCount(latestPersonLine.length);
  };

  const handleChoice = (choice: ConversationChoice) => {
    playUiClick();
    const nextDeltas = {
      relation: deltas.relation + choice.relationDelta,
      trust: deltas.trust + choice.trustDelta,
    };
    setDeltas(nextDeltas);
    if (choice.next) {
      setHistory((lines) => [
        ...lines,
        { speaker: 'player', text: choice.label },
        { speaker: 'person', text: choice.next!.line },
      ]);
      setStep(choice.next);
      return;
    }
    setHistory((lines) => [
      ...lines,
      { speaker: 'player', text: choice.label },
      { speaker: 'person', text: choice.reply },
    ]);
    setClosingLine(choice.reply);
  };

  const lastPlayerLine = [...history].reverse().find((line) => line.speaker === 'player')?.text;

  const content = (
    <div
      data-testid="conversation-modal"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="animate-backdrop-in fixed inset-0 z-[110] flex items-center justify-center p-3 bg-black/92 backdrop-blur-sm"
    >
      <div className="animate-modal-pop relative w-full max-w-[460px] max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain rounded-2xl border border-[#D4AF37]/45 bg-[#0D0A09] shadow-2xl flex flex-col">
        {/* Cena da pessoa, igual ao diálogo com o juiz: retrato grande sob luz radial */}
        <div className="relative shrink-0 h-[280px] sm:h-[310px] w-full overflow-hidden flex flex-col items-center justify-end bg-[radial-gradient(ellipse_at_50%_22%,rgba(212,175,55,0.22),rgba(42,26,18,0.92)_54%,rgba(10,8,7,0.99)_100%)]">
          <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-60 h-60 bg-[radial-gradient(circle_at_50%_0%,rgba(255,222,140,0.26),transparent_70%)]" />
          <div className="pointer-events-none absolute top-3.5 left-1/2 -translate-x-1/2 opacity-90">
            <span className="text-[9px] uppercase tracking-[0.26em] text-[#D4AF37]/85 font-semibold whitespace-nowrap">
              {title}
            </span>
          </div>
          {!started && !closingLine && (
            <button
              type="button"
              aria-label="Fechar"
              data-testid="conversation-close-btn"
              onClick={onClose}
              className="absolute right-2.5 top-2.5 z-30 w-9 h-9 inline-flex items-center justify-center rounded-lg border border-white/10 bg-[#17171E]/90 text-[#C5C0B8] hover:border-[#D4AF37]/60 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <div className="relative z-10 flex flex-col items-center -mb-5 drop-shadow-[0_12px_22px_rgba(0,0,0,0.72)]">
            <AvatarPortrait
              avatar={person.avatar}
              age={person.age}
              gender={person.gender}
              size={190}
              transparentBg
            />
          </div>
          {/* Placa com o nome, como a do juiz */}
          <div className="relative z-20 w-full bg-gradient-to-b from-[#3A2115] to-[#1D100A] border-t-2 border-[#D4AF37]/60 shadow-[0_-14px_26px_rgba(0,0,0,0.72)] px-4 py-2.5 flex flex-col items-center gap-0.5">
            <p className="font-display text-[clamp(0.95rem,4.6vw,1.125rem)] font-bold text-[#F3D878] leading-tight whitespace-nowrap">
              {person.name}
            </p>
            {person.subtitle && (
              <p className="text-[11px] text-[#C8C3BA] leading-tight text-center break-words">{person.subtitle}</p>
            )}
          </div>
        </div>

        {/* Caixa de diálogo embaixo, fala letra por letra */}
        <div className="relative w-full text-left bg-[#121013] border-t border-[#D4AF37]/35 p-4 sm:p-5 space-y-3">
          {script.sceneIntro && (
            <p
              data-testid="conversation-scene-intro"
              className="text-[11px] italic text-[#C8C3BA] leading-relaxed break-words border-l-2 border-[#D4AF37]/50 pl-2.5"
            >
              {script.sceneIntro}
            </p>
          )}
          {lastPlayerLine && (
            <p className="text-[11px] italic text-[#9C978E] leading-relaxed break-words">
              Você: {lastPlayerLine}
            </p>
          )}
          <div
            data-testid="conversation-typing-line"
            onClick={isTyping ? completeTypingNow : undefined}
            className={isTyping ? 'cursor-pointer' : undefined}
          >
            <p
              className="min-h-[68px] text-sm text-[#F4F1EA] leading-relaxed font-medium break-words"
              aria-label={latestPersonLine}
            >
              {latestPersonLine.slice(0, typedCount)}
              <span
                aria-hidden="true"
                className={`inline-block w-1.5 h-3.5 ml-0.5 align-middle bg-[#D4AF37] ${
                  isTyping ? 'animate-cursor-blink' : 'opacity-0'
                }`}
              />
            </p>
          </div>

          {!closingLine ? (
            <div className="space-y-2 pt-1" data-testid="conversation-choices">
              {step.choices.map((choice) => (
                <button
                  key={choice.id}
                  type="button"
                  data-testid={`conversation-choice-${choice.id}`}
                  disabled={isTyping}
                  onClick={() => handleChoice(choice)}
                  className="btn-tactile w-full min-h-[44px] rounded-xl border border-white/12 bg-[#17171E] hover:border-[#D4AF37]/65 text-sm font-semibold text-[#F4F1EA] cursor-pointer transition-colors px-3 py-2.5 text-left break-words disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {choice.label}
                </button>
              ))}
            </div>
          ) : (
            <button
              type="button"
              data-testid="conversation-finish-btn"
              disabled={isTyping}
              onClick={() => {
                playUiClick();
                onFinish({
                  relationDelta: deltas.relation,
                  trustDelta: deltas.trust,
                  closingLine,
                });
              }}
              className="btn-tactile w-full min-h-[44px] rounded-xl border border-[#D4AF37]/60 bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 text-sm font-bold text-[#D4AF37] cursor-pointer transition-colors px-3 py-2 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              Encerrar conversa
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
