import React from 'react';
import { FloatingDelta } from '../game/uiDeltas';
import { splitValueText, VALUE_TONE_CLASS } from '../game/timelineFormat';

interface FloatingDeltasProps {
  items: FloatingDelta[];
}

export const FloatingDeltas: React.FC<FloatingDeltasProps> = ({ items }) => {
  if (items.length === 0) return null;

  return (
    <div
      data-testid="floating-deltas-hud"
      aria-live="polite"
      className="pointer-events-none fixed top-[56px] sm:top-[60px] right-3 sm:right-6 z-[72] flex flex-col items-end gap-1.5"
    >
      {items.map((item, idx) => {
        const toneClasses =
          item.tone === 'gold'
            ? 'border-[#D4AF37]/60 bg-[#1B160B]/92 text-[#F4F1EA]'
            : item.tone === 'positive' || item.tone === 'health' || item.tone === 'happiness' || item.tone === 'intelligence' || item.tone === 'reputation'
            ? 'border-white/25 bg-[#121216]/92 text-[#F4F1EA]'
            : item.tone === 'negative'
            ? 'border-red-500/45 bg-[#201013]/92 text-[#F4F1EA]'
            : 'border-white/20 bg-[#14141A]/92 text-[#F4F1EA]';

        return (
          <div
            key={item.id}
            style={{ animationDelay: `${idx * 65}ms` }}
            className={`animate-delta-float px-2.5 py-1 rounded-md border shadow-lg backdrop-blur-md font-mono-num text-[11px] sm:text-xs font-bold tracking-tight ${toneClasses}`}
          >
            {item.tone === 'gold'
              ? item.label
              : splitValueText(item.label).map((part, partIdx) =>
                  part.tone ? (
                    <span key={partIdx} className={VALUE_TONE_CLASS[part.tone]}>{part.text}</span>
                  ) : (
                    <span key={partIdx}>{part.text}</span>
                  )
                )}
          </div>
        );
      })}
    </div>
  );
};
