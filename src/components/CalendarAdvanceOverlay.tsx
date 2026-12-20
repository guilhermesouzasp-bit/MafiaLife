import React, { useEffect, useRef, useState } from 'react';
import { ModalPortal } from './ModalPortal';

export interface CalendarTransitionState {
  key: number;
  fromMonthLabel: string;
  toMonthLabel: string;
  fromYear?: number;
  toYear?: number;
}

interface CalendarAdvanceOverlayProps {
  transition: CalendarTransitionState | null;
  onComplete?: () => void;
}

export const CalendarAdvanceOverlay: React.FC<CalendarAdvanceOverlayProps> = ({
  transition,
  onComplete,
}) => {
  const [phase, setPhase] = useState<'idle' | 'enter' | 'flip' | 'exit'>('idle');
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const transitionKey = transition?.key ?? null;

  useEffect(() => {
    if (transitionKey === null) {
      setPhase('idle');
      return;
    }

    setPhase('enter');
    const flipTimer = window.setTimeout(() => setPhase('flip'), 55);
    const exitTimer = window.setTimeout(() => setPhase('exit'), 500);
    const doneTimer = window.setTimeout(() => {
      setPhase('idle');
      onCompleteRef.current?.();
    }, 680);

    return () => {
      window.clearTimeout(flipTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [transitionKey]);

  if (!transition || phase === 'idle') return null;

  const isFlipped = phase === 'flip' || phase === 'exit';
  const isExiting = phase === 'exit';

  return (
    <ModalPortal active>
      <div
        role="presentation"
        data-blocking-overlay="true"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        className={`fixed inset-0 z-[100] pointer-events-auto flex items-center justify-center transition-opacity duration-200 ${
          isExiting ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div className="absolute inset-0 bg-black/35 backdrop-blur-[1.5px]" />

      <div
        className={`relative w-56 sm:w-64 transition-transform duration-200 ${
          isExiting ? 'scale-95 -translate-y-2' : 'scale-100 translate-y-0'
        }`}
        style={{ perspective: '1000px' }}
      >
        {/* Top metallic calendar binder bar */}
        <div className="relative z-20 flex items-center justify-between px-6 py-2.5 rounded-t-xl bg-gradient-to-b from-red-800 via-red-900 to-red-950 border border-amber-300/35 shadow-[0_8px_24px_rgba(0,0,0,0.6)]">
          <span className="w-3 h-3 rounded-full bg-gradient-to-b from-amber-200 to-amber-500 border border-amber-900 shadow-inner" />
          <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-amber-200/90">
            Calendário
          </span>
          <span className="w-3 h-3 rounded-full bg-gradient-to-b from-amber-200 to-amber-500 border border-amber-900 shadow-inner" />
        </div>

        {/* Stacked paper pages container */}
        <div className="relative h-36 sm:h-40 rounded-b-xl bg-[#f3ead8] border-x border-b border-amber-950/30 shadow-[0_20px_50px_rgba(0,0,0,0.65)]">
          {/* Paper thickness bottom deck */}
          <div className="absolute -bottom-1.5 inset-x-1.5 h-2 rounded-b-lg bg-[#d9ccb2] border-x border-b border-amber-950/30" />
          <div className="absolute -bottom-3 inset-x-3 h-1.5 rounded-b-lg bg-[#bfb094] border-x border-b border-amber-950/25" />

          {/* Underlying next-month page */}
          <div className="absolute inset-0 rounded-b-xl bg-gradient-to-b from-[#faf4e6] to-[#efe3cb] flex flex-col items-center justify-center px-4 text-center overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-5 bg-gradient-to-b from-black/15 to-transparent" />
            <span className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight">
              {transition.toMonthLabel}
            </span>
            <div className="mt-3 flex items-center gap-1.5">
              <span className="h-0.5 w-6 rounded-full bg-red-800/40" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-500">
                Novo Mês
              </span>
              <span className="h-0.5 w-6 rounded-full bg-red-800/40" />
            </div>
          </div>

          {/* Flipping previous-month page */}
          <div
            className="absolute inset-0 rounded-b-xl bg-gradient-to-b from-[#fdf8ed] to-[#f1e5ce] flex flex-col items-center justify-center px-4 text-center border-t border-amber-950/15 shadow-lg origin-top transition-all duration-[430ms] ease-[cubic-bezier(0.22,0.88,0.32,1)]"
            style={{
              transform: isFlipped
                ? 'rotateX(128deg) translateY(-4px) scaleY(0.92)'
                : 'rotateX(0deg) translateY(0px) scaleY(1)',
              opacity: isFlipped ? 0 : 1,
              backfaceVisibility: 'hidden',
            }}
          >
            <span className="font-serif text-2xl sm:text-3xl font-bold text-stone-800 tracking-tight">
              {transition.fromMonthLabel}
            </span>
            <div className="mt-3 h-0.5 w-14 rounded-full bg-stone-400/50" />
          </div>
        </div>
      </div>
      </div>
    </ModalPortal>
  );
};
