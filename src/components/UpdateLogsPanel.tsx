import React from 'react';
import { ScrollText } from 'lucide-react';
import { UPDATE_LOGS } from '../game/updateLogs';

export const UpdateLogsPanel: React.FC = () => (
  <div className="space-y-4" data-testid="update-logs-panel">
    <div className="rounded-xl border border-[#D4AF37]/35 bg-[#1B170F] px-4 py-3">
      <h3 className="font-display text-sm font-bold text-[#D4AF37] inline-flex items-center gap-1.5">
        <ScrollText className="w-4 h-4 shrink-0" /> Logs
      </h3>
      <p className="text-[11px] text-[#C5B996] leading-relaxed mt-1">
        Registro do que foi atualizado no jogo, dividido em categorias.
      </p>
    </div>
    {UPDATE_LOGS.map((entry) => (
      <article
        key={`${entry.date}-${entry.title}`}
        className="rounded-xl border border-white/10 bg-[#16161E] p-4 space-y-3"
        data-testid="update-log-entry"
      >
        <div>
          <p className="text-[11px] font-semibold text-[#9C978E]">
            {entry.date} · {entry.version}
          </p>
          <h4 className="font-display text-sm font-bold text-[#F4F1EA] leading-snug">{entry.title}</h4>
        </div>
        {entry.categories.map((category) => (
          <section key={category.name} className="space-y-1.5">
            <h5 className="text-xs font-bold text-[#D4AF37]">{category.name}</h5>
            <ul className="list-disc pl-4 space-y-1 text-[11px] leading-relaxed text-[#D6D2CA]">
              {category.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ))}
      </article>
    ))}
  </div>
);
