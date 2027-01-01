import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles, X } from 'lucide-react';
import { playUiClick } from '../game/sound';

export interface TutorialStepDef {
  id: string;
  selector: string;
  title: string;
  description: string;
}

const TUTORIAL_STEPS: TutorialStepDef[] = [
  {
    id: 'header',
    selector: 'header',
    title: 'Painel do Personagem',
    description:
      'Aqui ficam seu retrato, cargo atual, distrito em New Nort, dinheiro vivo e a rodada atual. Toque no retrato para abrir sua ficha completa.',
  },
  {
    id: 'vida',
    selector: '[data-testid="nav-vida"]',
    title: 'Vida e Linha do Tempo',
    description:
      'Acompanhe toda a sua trajetória desde que nasceu e foi criado em New Nort: distrito natal, situação familiar, decisões, eventos e progresso dos seus 4 atributos.',
  },
  {
    id: 'atividades',
    selector: '[data-testid="nav-atividades"]',
    title: 'Atividades e Ações',
    description:
      'Use o seletor de categorias para acessar Atividades, Bem-estar, Relacionamentos, Crimes e Cassino.',
  },
  {
    id: 'avancar',
    selector: '[data-testid="advance-month-btn"]',
    title: 'Avançar Rodada (+)',
    description:
      'Cada toque avança 1 rodada. Suas empresas, aluguéis, honorários e eventos da Família acontecem a cada virada de rodada.',
  },
  {
    id: 'familia',
    selector: '[data-testid="nav-organizacao"]',
    title: 'Menu da Família',
    description:
      'Use o seletor de menus para alternar entre Resumo (promoções e notoriedade), Hierarquia (gráfico de comando e rivais) e Diplomacia (as outras famílias de New Nort).',
  },
  {
    id: 'menus',
    selector: '[data-testid="mobile-menus-btn"]',
    title: 'Menus e Navegação',
    description:
      'Abra para acessar Finanças, Loja, Mapa, Jurídico e Estatísticas.',
  },
  {
    id: 'config',
    selector: '[data-testid="mobile-menus-btn"]',
    title: 'Configurações e Tutorial',
    description:
      'Toque em Menus e selecione Configurações para controlar o áudio, salvar ou exportar seu progresso, acessar o Modo Teste e rever este tutorial quando quiser.',
  },
  {
    id: 'passar-rodada',
    selector: '[data-testid="advance-month-btn"]',
    title: 'Passar uma Rodada',
    description:
      'Para concluir, passe uma rodada e veja a vida em New Nort andar: eventos, contas e oportunidades mudam a cada rodada.',
  },
];

interface TutorialOverlayProps {
  onClose: () => void;
  onAdvanceRound?: () => void;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({ onClose, onAdvanceRound }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState<SpotlightRect | null>(null);

  const step = TUTORIAL_STEPS[stepIdx];
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === TUTORIAL_STEPS.length - 1;

  useEffect(() => {
    const updateRect = () => {
      const el = document.querySelector(step.selector);
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) {
        setRect(null);
        return;
      }
      const pad = 6;
      setRect({
        top: Math.max(4, r.top - pad),
        left: Math.max(4, r.left - pad),
        width: Math.min(window.innerWidth - 8, r.width + pad * 2),
        height: Math.min(window.innerHeight - 8, r.height + pad * 2),
      });
    };

    updateRect();
    window.addEventListener('resize', updateRect);
    window.addEventListener('scroll', updateRect, true);
    const t = window.setTimeout(updateRect, 120);
    return () => {
      window.removeEventListener('resize', updateRect);
      window.removeEventListener('scroll', updateRect, true);
      window.clearTimeout(t);
    };
  }, [step.selector]);

  const placeCardTop = rect ? rect.top + rect.height / 2 > window.innerHeight * 0.52 : false;

  const content = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-step-title"
      data-testid="tutorial-overlay"
      className="fixed inset-0 z-[110] pointer-events-auto"
    >
      {/* Highlight cutout using massive box-shadow spread */}
      {rect ? (
        <div
          aria-hidden="true"
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            boxShadow: '0 0 0 9999px rgba(4, 4, 7, 0.78), 0 0 22px rgba(212, 175, 55, 0.65)',
          }}
          className="fixed rounded-2xl border-2 border-[#E5C158] transition-all duration-300 pointer-events-none"
        />
      ) : (
        <div className="fixed inset-0 bg-black/78 pointer-events-none" />
      )}

      {/* Positioned Explanation Card */}
      <div
        className={`fixed left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[440px] z-[111] transition-all duration-300 ${
          placeCardTop ? 'top-20' : 'bottom-24'
        }`}
      >
        <div className="rounded-2xl border border-[#D4AF37]/55 bg-[#121116]/98 shadow-2xl overflow-hidden">
          <div className="h-px w-full noir-gold-hairline" />
          <div className="p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5 min-w-0">
                <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#D4AF37]">
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span className="tabular-nums">
                    Tutorial · Passo {stepIdx + 1} de {TUTORIAL_STEPS.length}
                  </span>
                </div>
                <h3
                  id="tutorial-step-title"
                  className="font-display text-base font-bold text-[#F4F1EA] leading-snug"
                >
                  {step.title}
                </h3>
              </div>
              <button
                type="button"
                data-testid="tutorial-skip-btn"
                onClick={() => {
                  playUiClick();
                  onClose();
                }}
                aria-label="Pular tutorial"
                className="p-1.5 rounded-lg text-[#9C978E] hover:text-[#F4F1EA] hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-[#D6D2CA] leading-relaxed">
              {step.description}
            </p>

            {/* Step dots */}
            <div className="flex items-center gap-1.5 pt-1">
              {TUTORIAL_STEPS.map((s, i) => (
                <span
                  key={s.id}
                  className={`h-1 rounded-full transition-all ${
                    i === stepIdx
                      ? 'flex-1 bg-[#D4AF37]'
                      : i < stepIdx
                      ? 'w-3 bg-emerald-500/70'
                      : 'w-2 bg-white/15'
                  }`}
                />
              ))}
            </div>

            {/* Footer Controls */}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  playUiClick();
                  onClose();
                }}
                className="text-[11px] font-medium text-[#9C978E] hover:text-[#F4F1EA] px-2 py-1.5 cursor-pointer"
              >
                Pular
              </button>
              <div className="flex items-center gap-2">
                {!isFirst && (
                  <button
                    type="button"
                    data-testid="tutorial-prev-btn"
                    onClick={() => {
                      playUiClick();
                      setStepIdx((i) => Math.max(0, i - 1));
                    }}
                    className="btn-tactile inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-white/15 bg-[#1B1B23] hover:bg-[#252530] text-xs font-semibold text-[#E4E0D8] cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Anterior</span>
                  </button>
                )}
                <button
                  type="button"
                  data-testid="tutorial-next-btn"
                  onClick={() => {
                    playUiClick();
                    if (isLast) { onAdvanceRound?.(); onClose(); }
                    else setStepIdx((i) => Math.min(TUTORIAL_STEPS.length - 1, i + 1));
                  }}
                  className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] text-xs font-bold text-[#09090B] cursor-pointer"
                >
                  {isLast ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Passar uma Rodada</span>
                    </>
                  ) : (
                    <>
                      <span>Próximo</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
