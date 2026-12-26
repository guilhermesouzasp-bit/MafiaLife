import React from 'react';
import { FloatingDelta } from '../game/uiDeltas';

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
            ? 'border-[#D4AF37]/60 bg-[#1B160B]/92 text-[#F3D878]'
            : item.tone === 'positive'
            ? 'border-emerald-500/45 bg-[#0D1C16]/92 text-emerald-300'
            : item.tone === 'negative'
            ? 'border-red-500/45 bg-[#201013]/92 text-red-300'
            : 'border-white/20 bg-[#14141A]/92 text-[#E4E0D8]';

        return (
          <div
            key={item.id}
            style={{ animationDelay: `${idx * 65}ms` }}
            className={`animate-delta-float px-2.5 py-1 rounded-md border shadow-lg backdrop-blur-md font-mono-num text-[11px] sm:text-xs font-bold tracking-tight ${toneClasses}`}
          >
            {item.label}
          </div>
        );
      })}
    </div>
  );
};
