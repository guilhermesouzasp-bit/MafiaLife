import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MessageCircle, X } from 'lucide-react';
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
  const [history, setHistory] = useState<Array<{ speaker: 'person' | 'player'; text: string }>>([
    { speaker: 'person', text: script.firstStep.line },
  ]);
  const [deltas, setDeltas] = useState({ relation: 0, trust: 0 });
  const [closingLine, setClosingLine] = useState<string | null>(null);
  const started = history.length > 1;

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

  const content = (
    <div
      data-testid="conversation-modal"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[110] flex items-center justify-center p-3 bg-black/88 backdrop-blur-sm"
    >
      <div className="w-full max-w-sm mx-auto max-h-[90dvh] flex flex-col rounded-2xl border border-[#D4AF37]/40 bg-[#101015] shadow-2xl overflow-hidden">
        <div className="relative shrink-0 px-10 py-3 border-b border-white/10 bg-[#16161D] text-center">
          <h2 className="font-display text-base font-bold text-[#F4F1EA] leading-tight inline-flex items-center justify-center gap-2">
            <MessageCircle className="w-4 h-4 text-[#D4AF37] shrink-0" />
            {title}
          </h2>
          {!started && !closingLine && (
            <button
              type="button"
              aria-label="Fechar"
              data-testid="conversation-close-btn"
              onClick={onClose}
              className="absolute right-2.5 top-2.5 w-9 h-9 inline-flex items-center justify-center rounded-lg border border-white/10 bg-[#17171E] text-[#C5C0B8] hover:border-[#D4AF37]/60 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="overflow-y-auto overscroll-contain p-3.5 space-y-3.5">
          <div className="flex flex-col items-center text-center space-y-1.5">
            <AvatarPortrait
              avatar={person.avatar}
              age={person.age}
              gender={person.gender}
              size={96}
              transparentBg
              className="ring-1 ring-[#D4AF37]/35 rounded-2xl bg-[#100E0A]"
            />
            <p className="font-display text-[clamp(0.95rem,4.6vw,1.125rem)] font-bold text-[#F4F1EA] leading-tight whitespace-nowrap">
              {person.name}
            </p>
            {person.subtitle && (
              <p className="text-xs text-[#9C978E] leading-tight break-words">{person.subtitle}</p>
            )}
          </div>

          <div className="space-y-2" data-testid="conversation-history">
            {history.map((line, index) => {
              const isLatestPersonLine =
                line.speaker === 'person' && index === history.length - 1;
              return (
                <div
                  key={index}
                  data-testid={isLatestPersonLine ? 'conversation-typing-line' : undefined}
                  onClick={isLatestPersonLine && isTyping ? completeTypingNow : undefined}
                  className={`rounded-xl border px-3 py-2.5 ${
                    line.speaker === 'person'
                      ? 'border-white/10 bg-[#17171E] mr-6'
                      : 'border-[#D4AF37]/35 bg-[#1D1A12] ml-6'
                  } ${isLatestPersonLine && isTyping ? 'cursor-pointer' : ''}`}
                >
                  <p className="text-[11px] font-semibold text-[#9C978E] leading-tight">
                    {line.speaker === 'person' ? person.name : 'Você'}
                  </p>
                  <p
                    className="text-sm text-[#F4F1EA] leading-relaxed break-words"
                    aria-label={isLatestPersonLine ? line.text : undefined}
                  >
                    {isLatestPersonLine ? line.text.slice(0, typedCount) : line.text}
                    {isLatestPersonLine && (
                      <span
                        aria-hidden="true"
                        className={`inline-block w-1.5 h-3.5 ml-0.5 align-middle bg-[#D4AF37] ${
                          isTyping ? 'animate-cursor-blink' : 'opacity-0'
                        }`}
                      />
                    )}
                  </p>
                </div>
              );
            })}
          </div>

          {!closingLine ? (
            <div className="space-y-2" data-testid="conversation-choices">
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
