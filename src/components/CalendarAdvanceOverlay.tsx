import React, { useEffect, useRef, useState } from 'react';
import { ModalPortal } from './ModalPortal';

export interface CalendarTransitionState {
  key: number;
  fromRound: number;
  toRound: number;
}

interface CalendarAdvanceOverlayProps {
  transition: CalendarTransitionState | null;
  onComplete?: () => void;
}

export const CalendarAdvanceOverlay: React.FC<CalendarAdvanceOverlayProps> = ({
  transition,
  onComplete,
}) => {
  const [phase, setPhase] = useState<'idle' | 'active' | 'exit'>('idle');
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const transitionKey = transition?.key ?? null;

  useEffect(() => {
    if (transitionKey === null) {
      setPhase('idle');
      return;
    }

    setPhase('active');
    const exitTimer = window.setTimeout(() => setPhase('exit'), 580);
    const doneTimer = window.setTimeout(() => {
      setPhase('idle');
      onCompleteRef.current?.();
    }, 760);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [transitionKey]);

  if (!transition || phase === 'idle') return null;

  const isExiting = phase === 'exit';

  return (
    <ModalPortal active>
      <div
        role="presentation"
        data-blocking-overlay="true"
        data-testid="round-advance-overlay"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        className={`fixed inset-0 z-[100] pointer-events-auto flex items-center justify-center transition-opacity duration-200 ${
          isExiting ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" />

        <div
          key={transition.key}
          className={`relative flex flex-col items-center justify-center animate-round-emblem transition-transform duration-200 ${
            isExiting ? 'scale-95 -translate-y-2' : 'scale-100 translate-y-0'
          }`}
        >
          {/* Expanding pulse halo */}
          <div className="pointer-events-none absolute w-48 h-48 rounded-full border border-[#D4AF37]/50 animate-round-halo" />

          {/* Dark Mafia Noir Brass Medallion */}
          <div className="relative w-44 h-44 rounded-full flex items-center justify-center shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
            {/* Rotating golden sweep ring */}
            <div
              className="pointer-events-none absolute inset-0 rounded-full p-[3px] animate-round-ring"
              style={{
                background:
                  'conic-gradient(from 0deg, rgba(212,175,55,0.08) 0deg, #E5C158 95deg, #991B1B 165deg, rgba(212,175,55,0.08) 250deg, #F7DF8D 330deg, rgba(212,175,55,0.08) 360deg)',
                WebkitMask:
                  'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
                WebkitMaskComposite: 'xor',
                maskComposite: 'exclude',
              }}
            />

            {/* Inner dark obsidian dial */}
            <div className="absolute inset-[6px] rounded-full bg-[radial-gradient(circle_at_35%_28%,#231C18_0%,#121116_62%,#0A090D_100%)] border border-[#D4AF37]/30 flex flex-col items-center justify-center text-center px-3 overflow-hidden">
              <span className="text-[9px] font-bold uppercase tracking-[0.26em] text-[#D4AF37]/90">
                Rodada
              </span>

              <div className="relative h-12 w-full flex items-center justify-center my-0.5 overflow-hidden">
                <span className="absolute font-display font-mono-num text-4xl font-bold text-[#9C978E] animate-round-num-out">
                  {transition.fromRound}
                </span>
                <span className="absolute font-display font-mono-num text-4xl font-bold text-[#F7DF8D] drop-shadow-[0_0_12px_rgba(212,175,55,0.45)] animate-round-num-in">
                  {transition.toRound}
                </span>
              </div>

              <div className="w-16 h-[1.5px] bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent animate-round-divider" />

              <span className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#B8B3AB]">
                Nova Rodada
              </span>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
