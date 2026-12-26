import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Biohazard,
  BookOpen,
  Brain,
  Building2,
  Calendar,
  ChevronRight,
  Crown,
  Dices,
  Dumbbell,
  Filter,
  GraduationCap,
  Heart,
  HeartPulse,
  MapPin,
  Moon,
  Music,
  Palette,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Swords,
  Wallet,
} from 'lucide-react';
import { getMedicalSpecialist } from '../../game/constants';
import { ensureHealthState } from '../../game/engine';
import { sanitizeTimelineImpact, stripAttributeLossesFromTimeline } from '../../game/timelineFormat';
import {
  getSecurityTierDef,
  getTotalStreetDebt,
} from '../../game/sandbox';
import { playUiClick } from '../../game/sound';
import { AttributeDeltaMap, computeLifeStageMeta } from '../../game/uiDeltas';
import { ConsequenceActionId, GameState, NavTab, TimelineCategory, TimelineEntry } from '../../game/types';

interface VidaTabProps {
  state: GameState;
  recentAttrDeltas?: AttributeDeltaMap;
  onNavigateTab?: (tab: NavTab) => void;
  onOpenWellness?: () => void;
  onConsequenceAction?: (consequenceId: string, action: ConsequenceActionId) => void;
}

const ATTR_CONFIG: Array<{
  key: keyof GameState['character']['attributes'];
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  barClass: string;
  iconClass: string;
  adultOnly?: boolean;
}> = [
  {
    key: 'saude',
    label: 'Saúde',
    icon: Heart,
    barClass: 'bg-gradient-to-r from-rose-700 to-rose-400',
    iconClass: 'text-rose-400',
  },
  {
    key: 'felicidade',
    label: 'Felicidade',
    icon: Smile,
    barClass: 'bg-gradient-to-r from-sky-700 to-sky-400',
    iconClass: 'text-sky-400',
  },
  {
    key: 'inteligencia',
    label: 'Inteligência',
    icon: Brain,
    barClass: 'bg-gradient-to-r from-amber-600 to-amber-400',
    iconClass: 'text-amber-400',
  },
  {
    key: 'reputacao',
    label: 'Reputação',
    icon: Crown,
    barClass: 'bg-gradient-to-r from-[#A5821C] to-[#ECC958]',
    iconClass: 'text-[#D4AF37]',
    adultOnly: true,
  },
];

type TimelineFilterOption =
  | { id: 'todos'; label: string }
  | { id: 'idade_atual'; label: string }
  | { id: TimelineCategory; label: string };

const TIMELINE_FILTERS: TimelineFilterOption[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'vida', label: 'Vida' },
  { id: 'organizacao', label: 'Família' },
  { id: 'negocios', label: 'Negócios' },
  { id: 'financas', label: 'Finanças' },
  { id: 'policia', label: 'Jurídico' },
  { id: 'crime', label: 'Crimes' },
  { id: 'relacionamentos', label: 'Relacionamentos' },
  { id: 'saude', label: 'Saúde' },
  { id: 'territorio', label: 'Mapa' },
];

function hasTimelineKeyword(text: string, words: string): boolean {
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${words})(?![\\p{L}\\p{N}])`, 'u').test(text);
}

function getTimelineCategoryMeta(entry: TimelineEntry): {
  icon: React.ComponentType<{ className?: string }>;
  dotClass: string;
  iconClass: string;
} {
  const cat = entry.category;
  const text = `${entry.title} ${entry.description}`.toLowerCase();

  // Categorias principais têm prioridade absoluta sobre palavras-chave genéricas do texto
  switch (cat) {
    case 'organizacao':
      return { icon: Crown, dotClass: 'border-[#D4AF37]/60 bg-[#241E0E]', iconClass: 'text-[#D4AF37]' };
    case 'crime':
      return { icon: Swords, dotClass: 'border-red-500/60 bg-[#251014]', iconClass: 'text-red-400' };
    case 'policia':
      return { icon: ShieldAlert, dotClass: 'border-rose-500/60 bg-[#241016]', iconClass: 'text-rose-400' };
    case 'negocios':
      return { icon: Building2, dotClass: 'border-amber-500/50 bg-[#1F1A10]', iconClass: 'text-amber-400' };
    case 'financas':
      return { icon: Wallet, dotClass: 'border-emerald-500/50 bg-[#0F1E18]', iconClass: 'text-emerald-400' };
    case 'relacionamentos':
      return { icon: Heart, dotClass: 'border-pink-400/50 bg-[#21121A]', iconClass: 'text-pink-300' };
    case 'territorio':
      return { icon: MapPin, dotClass: 'border-orange-500/50 bg-[#22160F]', iconClass: 'text-orange-400' };
    case 'saude': {
      if (hasTimelineKeyword(text, 'academia|supino|boxe|treino físico|condicionamento|musculação|educação física|esporte|esportes')) {
        return { icon: Dumbbell, dotClass: 'border-orange-400/55 bg-[#24160F]', iconClass: 'text-orange-300' };
      }
      if (hasTimelineKeyword(text, 'soneca|cochilo')) {
        return { icon: Moon, dotClass: 'border-indigo-400/55 bg-[#141626]', iconClass: 'text-indigo-300' };
      }
      if (hasTimelineKeyword(text, 'meditação|meditacao|meditar|respiração|mindfulness')) {
        return { icon: Sparkles, dotClass: 'border-cyan-400/55 bg-[#101F24]', iconClass: 'text-cyan-300' };
      }
      return { icon: HeartPulse, dotClass: 'border-teal-500/50 bg-[#101F1E]', iconClass: 'text-teal-300' };
    }
    default: {
      // Subcategorias de 'vida' usando limites Unicode (evita falso positivo como "operação" -> "opera")
      if (hasTimelineKeyword(text, 'música|musica|vinil|jazz|ópera|melodia|concerto|disco')) {
        return { icon: Music, dotClass: 'border-violet-400/55 bg-[#1B1326]', iconClass: 'text-violet-300' };
      }
      if (hasTimelineKeyword(text, 'cassino|dado|dados|aposta|apostou')) {
        return { icon: Dices, dotClass: 'border-[#D4AF37]/60 bg-[#241E0E]', iconClass: 'text-[#D4AF37]' };
      }
      if (hasTimelineKeyword(text, 'academia|supino|boxe|treino físico|condicionamento|musculação|educação física|esporte|esportes|futebol')) {
        return { icon: Dumbbell, dotClass: 'border-orange-400/55 bg-[#24160F]', iconClass: 'text-orange-300' };
      }
      if (hasTimelineKeyword(text, 'soneca|cochilo')) {
        return { icon: Moon, dotClass: 'border-indigo-400/55 bg-[#141626]', iconClass: 'text-indigo-300' };
      }
      if (hasTimelineKeyword(text, 'meditação|meditacao|meditar|respiração|mindfulness')) {
        return { icon: Sparkles, dotClass: 'border-cyan-400/55 bg-[#101F24]', iconClass: 'text-cyan-300' };
      }
      if (hasTimelineKeyword(text, 'hobby|passatempo|pintura|fotografia|artesanato|coleção')) {
        return { icon: Palette, dotClass: 'border-amber-400/55 bg-[#221A10]', iconClass: 'text-amber-300' };
      }
      if (hasTimelineKeyword(text, 'livro|leitura|biblioteca|leu|histórias|historinhas')) {
        return { icon: BookOpen, dotClass: 'border-amber-500/50 bg-[#211A10]', iconClass: 'text-amber-300' };
      }
      if (
        hasTimelineKeyword(
          text,
          'faculdade|universidade|diploma|formatura|aula|prova|professor|trabalho em grupo|estudo'
        )
      ) {
        return { icon: GraduationCap, dotClass: 'border-blue-400/55 bg-[#111928]', iconClass: 'text-blue-300' };
      }
      if (hasTimelineKeyword(text, 'lazer|descanso|círculos sociais|circulos sociais|encontros sociais|alegria|felicidade')) {
        return { icon: Smile, dotClass: 'border-sky-400/55 bg-[#101D26]', iconClass: 'text-sky-300' };
      }
      return { icon: Calendar, dotClass: 'border-white/20 bg-[#181820]', iconClass: 'text-[#C8C3BA]' };
    }
  }
}

export const VidaTab: React.FC<VidaTabProps> = ({ state, recentAttrDeltas, onNavigateTab, onOpenWellness, onConsequenceAction }) => {
  const [filterIndex, setFilterIndex] = useState(0);
  const timelineScrollRef = useRef<HTMLDivElement | null>(null);
  const { character } = state;
  const isAdult = character.age >= 18;

  const meta = computeLifeStageMeta(state);
  const healthState = ensureHealthState(state);
  const activeIllness = healthState.activeIllness;
  const illnessDoctor = activeIllness ? getMedicalSpecialist(activeIllness.specialty) : null;
  const visibleAttrConfig = ATTR_CONFIG.filter((item) => !item.adultOnly || isAdult);

  const activeFilter = TIMELINE_FILTERS[filterIndex] || TIMELINE_FILTERS[0];
  const isAllActive = activeFilter.id === 'todos';

  const filteredTimeline = state.timeline
    .filter((item) => {
      if (activeFilter.id === 'todos') return true;
      if (activeFilter.id === 'idade_atual') return item.age === character.age;
      return item.category === activeFilter.id;
    })
    .slice()
    .reverse();

  const latestEntryId = state.timeline[0]?.id ?? '';

  const hasMountedRef = useRef(false);
  useEffect(() => {
    const isInitialMount = !hasMountedRef.current;
    hasMountedRef.current = true;
    const scrollBottom = (behavior: ScrollBehavior) => {
      const el = timelineScrollRef.current;
      if (el) {
        el.scrollTo({ top: el.scrollHeight, behavior });
      }
    };
    const raf = window.requestAnimationFrame(() =>
      scrollBottom(isInitialMount ? 'auto' : 'smooth')
    );
    const timer = window.setTimeout(() => scrollBottom('auto'), 120);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [state.fortnightsElapsed, latestEntryId, filteredTimeline.length, filterIndex]);

  const handleCycleFilter = () => {
    playUiClick();
    setFilterIndex((prev) => (prev + 1) % TIMELINE_FILTERS.length);
  };

  const handleResetFilter = () => {
    playUiClick();
    setFilterIndex(0);
  };

  return (
    <div className="flex flex-col gap-3.5">
      <div className="space-y-3">
      {/* Urgent Alerts (active illness / urgent alert / sandbox alerts) */}
      {(() => {
        const streetDebt = getTotalStreetDebt(state);
        const moleActive = Boolean(state.sandbox?.mole?.active);
        const secDef = getSecurityTierDef(state.sandbox?.securityTier || 'nenhuma');
        const roundNum = state.roundNumber ?? Math.max(1, (state.fortnightsElapsed || 0) + 1);
        const showBox = activeIllness || meta.urgentAlert || streetDebt > 0 || moleActive || secDef.monthlyCost > 0;
        if (!showBox) return null;
        return (
          <section
            data-testid="vida-status-ribbon"
            className="noir-surface rounded-2xl border border-white/10 overflow-hidden"
          >
            <div className="h-px w-full noir-gold-hairline opacity-75" />
            <div className="px-3.5 py-2.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#A6A199]">
                <span className="font-mono-num">
                  Rodada <strong className="text-[#D4AF37]">{roundNum}</strong> · New Nort
                </span>
                {secDef.monthlyCost > 0 && (
                  <span className="text-emerald-400 font-medium">
                    Segurança ativa: {secDef.protectionPct}%
                  </span>
                )}
              </div>
              {moleActive && (
                <button
                  type="button"
                  onClick={() => onNavigateTab?.('organizacao')}
                  className="btn-tactile w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-red-500/45 bg-red-950/30 hover:bg-red-950/50 text-left text-xs text-red-100 cursor-pointer"
                >
                  <span className="flex flex-wrap items-center gap-x-2 min-w-0">
                    <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
                    <span className="font-bold text-red-300">Alerta de X-9</span>
                    <span className="text-white/30">·</span>
                    <span>Possível infiltrado na Família ({state.sandbox?.mole?.exposureRisk ?? 0}/100)</span>
                  </span>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </button>
              )}
              {streetDebt > 0 && (
                <button
                  type="button"
                  onClick={() => onNavigateTab?.('financas')}
                  className="btn-tactile w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-amber-500/40 bg-amber-950/25 hover:bg-amber-950/40 text-left text-xs text-amber-100 cursor-pointer"
                >
                  <span className="flex flex-wrap items-center gap-x-2 min-w-0">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="font-bold text-amber-300">Dívida com Agiota</span>
                    <span className="text-white/30">·</span>
                    <span className="font-mono-num">${streetDebt.toLocaleString('pt-BR')}</span>
                  </span>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </button>
              )}
            {activeIllness && (
              <button
                type="button"
                data-testid="vida-sick-alert-btn"
                onClick={() => (onOpenWellness ? onOpenWellness() : onNavigateTab?.('atividades'))}
                className="btn-tactile w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-lime-500/45 bg-lime-950/30 hover:bg-lime-950/50 text-left text-xs text-lime-200 cursor-pointer"
              >
                <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                  <Biohazard className="w-4 h-4 text-lime-400 shrink-0" />
                  <span className="font-bold text-lime-300 shrink-0">
                    Doente ({activeIllness.severity === 'grave' ? 'Grave' : activeIllness.severity === 'mediana' ? 'Mediana' : 'Leve'})
                  </span>
                  <span className="text-white/30 shrink-0">·</span>
                  <span className="break-words">
                    {activeIllness.name}
                    {illnessDoctor ? ` — Procure ${illnessDoctor.name}` : ' — Acesse Bem-estar'}
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 shrink-0 text-lime-300" />
              </button>
            )}

            {meta.urgentAlert && (
              <button
                type="button"
                data-testid="vida-urgent-alert-btn"
                onClick={() => onNavigateTab?.(meta.urgentAlert!.targetTab)}
                className={`btn-tactile w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left text-xs cursor-pointer ${
                  meta.urgentAlert.severity === 'danger'
                    ? 'border-red-500/45 bg-red-950/35 hover:bg-red-950/55 text-red-100'
                    : 'border-[#D4AF37]/45 bg-[#231C0D]/80 hover:bg-[#2E2410] text-[#F5DF98]'
                }`}
              >
                <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                  <AlertTriangle
                    className={`w-3.5 h-3.5 shrink-0 ${
                      meta.urgentAlert.severity === 'danger' ? 'text-red-400' : 'text-[#D4AF37]'
                    }`}
                  />
                  <span className="font-semibold shrink-0">{meta.urgentAlert.label}</span>
                  <span className="text-white/30 shrink-0">·</span>
                  <span className="break-words opacity-85">{meta.urgentAlert.detail}</span>
                </span>
                <ChevronRight className="w-4 h-4 shrink-0 opacity-80" />
              </button>
            )}
            </div>
          </section>
        );
      })()}


      {/* Repercussões ativas: o mundo lembra e cobra com prazo visível */}
      {(state.consequences?.length ?? 0) > 0 && (
        <section
          data-testid="vida-consequences-panel"
          className="noir-surface rounded-2xl border border-red-500/35 overflow-hidden"
        >
          <div className="h-px w-full bg-gradient-to-r from-transparent via-red-500/70 to-transparent" />
          <div className="px-3.5 py-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xs sm:text-sm font-bold text-red-200 uppercase tracking-wider inline-flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-red-400" />
                Repercussões
              </h2>
              <span className="text-[10px] text-[#A6A199]">
                {state.consequences!.length} ativa{state.consequences!.length > 1 ? 's' : ''} · reaja antes do prazo
              </span>
            </div>
            {state.consequences!.map((c) => (
              <article
                key={c.id}
                data-testid="consequence-card"
                className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#F4F1EA]">{c.title}</p>
                    <p className="text-[11px] leading-snug text-[#C8C3BA]">{c.description}</p>
                    <p className="text-[10px] text-[#8E8A82] mt-0.5">Origem: {c.sourceLabel}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className={`text-[11px] font-bold ${c.monthsLeft <= 1 ? 'text-red-300' : 'text-amber-300'}`}>
                      {c.monthsLeft <= 1 ? 'Cobra na próxima rodada' : `${c.monthsLeft} rodadas`}
                    </p>
                    <p className="text-[10px] text-red-400" aria-label={`Gravidade ${c.severity} de 3`}>
                      {'●'.repeat(c.severity)}
                      <span className="text-white/20">{'●'.repeat(3 - c.severity)}</span>
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    onClick={() => { playUiClick(); onConsequenceAction?.(c.id, 'pagar'); }}
                    className="btn-tactile rounded-lg border border-[#D4AF37]/50 bg-[#231C0D] px-1 py-1.5 text-[10px] font-bold text-[#F5DF98] cursor-pointer"
                  >
                    Pagar
                    <span className="block font-mono-num font-medium">${c.mitigationCost.toLocaleString('pt-BR')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { playUiClick(); onConsequenceAction?.(c.id, 'intimidar'); }}
                    className="btn-tactile rounded-lg border border-red-500/45 bg-red-950/30 px-1 py-1.5 text-[10px] font-bold text-red-100 cursor-pointer"
                  >
                    Intimidar
                    <span className="block font-medium opacity-75">arriscado</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { playUiClick(); onConsequenceAction?.(c.id, 'sumir'); }}
                    className="btn-tactile rounded-lg border border-white/15 bg-white/5 px-1 py-1.5 text-[10px] font-bold text-[#E4E0D8] cursor-pointer"
                  >
                    Sumir
                    <span className="block font-mono-num font-medium opacity-75">${Math.round(c.mitigationCost / 2).toLocaleString('pt-BR')} · +2</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { playUiClick(); onConsequenceAction?.(c.id, 'encarar'); }}
                    className="btn-tactile rounded-lg border border-white/15 bg-white/5 px-1 py-1.5 text-[10px] font-bold text-[#E4E0D8] cursor-pointer"
                  >
                    Encarar
                    <span className="block font-medium opacity-75">golpe menor</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Upgraded Core Attributes Card */}
      <section
        data-testid="vida-attributes-card"
        className="noir-surface rounded-2xl border border-white/10 px-3.5 py-3 sm:px-4 sm:py-3.5"
      >
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <SlidersHorizontal
              data-testid="atributos-header-icon"
              className="w-4 h-4 text-[#D4AF37] shrink-0"
            />
            <h2 className="font-display text-xs sm:text-sm font-bold text-[#F4F1EA] uppercase tracking-wider">
              Atributos
            </h2>
          </div>
          <span className="text-[10px] font-mono-num text-[#8E8A82]">0–100</span>
        </div>

        <div className="grid grid-cols-2 gap-x-3.5 gap-y-2.5">
          {visibleAttrConfig.map((item) => {
            const isSickHealth = item.key === 'saude' && Boolean(activeIllness);
            const Icon = isSickHealth ? Biohazard : item.icon;
            const val = character.attributes[item.key];
            const delta = recentAttrDeltas?.[item.key];
            const isCritical = val < 25;
            const iconColorClass = isSickHealth
              ? 'text-lime-400'
              : isCritical
              ? 'text-red-400'
              : item.iconClass;
            const barColorClass = isSickHealth
              ? 'bg-gradient-to-r from-lime-600 to-green-400'
              : isCritical
              ? 'bg-gradient-to-r from-red-700 to-red-400'
              : item.barClass;

            return (
              <div key={item.key} data-testid={`attr-${item.key}`} className="space-y-1.5">
                <div className="flex items-center justify-between gap-1 text-[11px] leading-snug">
                  <span
                    className={`inline-flex items-center gap-1 font-medium min-w-0 ${
                      isSickHealth ? 'text-lime-300' : 'text-[#E4E0D8]'
                    }`}
                  >
                    <span
                      data-testid={item.key === 'saude' ? 'health-attr-icon' : undefined}
                      data-sick={item.key === 'saude' ? (isSickHealth ? 'true' : 'false') : undefined}
                      className="inline-flex shrink-0"
                    >
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${iconColorClass}`} />
                    </span>
                    <span className="break-words py-[1px]">{item.label}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 shrink-0 font-mono-num">
                    {delta !== undefined && delta !== 0 && (
                      <span
                        className={`text-[10px] font-bold ${
                          delta > 0 ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {delta > 0 ? `+${delta}` : delta}
                      </span>
                    )}
                    <span
                      className={`font-bold ${
                        isSickHealth
                          ? 'text-lime-400'
                          : isCritical
                          ? 'text-red-400'
                          : 'text-[#D4AF37]'
                      }`}
                    >
                      {val}
                    </span>
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden p-[1px]">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ease-out ${barColorClass}`}
                    style={{ width: `${Math.max(2, val)}%` }}
                  />
                </div>
                {isSickHealth && activeIllness ? (
                  <div className="text-[10px] text-lime-400 font-semibold leading-snug break-words">
                    Doente · {activeIllness.name}
                  </div>
                ) : isCritical ? (
                  <div className="text-[10px] text-red-400 font-medium leading-none">
                    Nível crítico
                  </div>
                ) : null}
              </div>
            );
          })}

        </div>
      </section>
      </div>

      {/* Upgraded Chronological Timeline with Visual Thread */}
      <section className="noir-surface rounded-2xl border border-white/10 p-3.5 sm:p-5 space-y-3 min-w-0">
        <div className="flex flex-nowrap items-center justify-between gap-1.5 sm:gap-2 min-w-0">
          <div className="flex items-center gap-1 sm:gap-2 min-w-0">
            <Calendar className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <h3 className="font-display text-xs sm:text-base font-bold text-[#F4F1EA] truncate">
              Linha do Tempo
            </h3>
            <span className="font-mono-num text-[11px] text-[#8E8A82] whitespace-nowrap shrink-0">
              ({filteredTimeline.length})
            </span>
          </div>

          {/* Single Cycling Filter Button + Reset Icon */}
          <div
            data-testid="timeline-compact-filters"
            className="flex items-center gap-1 sm:gap-1.5 shrink-0"
          >
            <button
              type="button"
              data-testid="timeline-filter-todos"
              onClick={handleCycleFilter}
              title="Clique para alternar o filtro da linha do tempo"
              className={`btn-tactile inline-flex items-center justify-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg text-[10.5px] sm:text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                isAllActive
                  ? 'bg-[#991B1B] text-[#F4F1EA] ring-1 ring-[#D4AF37]/60 shadow-sm hover:bg-[#B02020]'
                  : 'bg-[#211C10] text-[#D4AF37] ring-1 ring-[#D4AF37]/60 hover:bg-[#2C2515]'
              }`}
            >
              <Filter className="w-3 h-3 shrink-0" />
              <span>{activeFilter.label}</span>
            </button>

            <button
              type="button"
              data-testid="timeline-filter-reset-btn"
              onClick={handleResetFilter}
              disabled={isAllActive}
              aria-label="Resetar filtro para Todos"
              title="Voltar filtro para Todos"
              className={`btn-tactile p-1.5 rounded-lg border shrink-0 ${
                isAllActive
                  ? 'border-white/8 bg-[#15151B] text-[#5C5852] cursor-not-allowed'
                  : 'border-white/15 bg-[#1B1B23] text-[#D4AF37] hover:bg-[#262632] hover:border-[#D4AF37]/50 cursor-pointer'
              }`}
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div
          ref={timelineScrollRef}
          data-testid="timeline-list"
          className="max-h-[420px] sm:max-h-[480px] overflow-y-auto pr-1 space-y-0.5"
        >
          {filteredTimeline.length === 0 ? (
            <p className="text-xs sm:text-sm text-[#8E8A82] py-6 text-center">
              Nenhum acontecimento encontrado com o filtro &ldquo;{activeFilter.label}&rdquo;.
            </p>
          ) : (
            filteredTimeline.map((entry, idx) => {
              const isLatest = entry.id === latestEntryId;
              const isLastRendered = idx === filteredTimeline.length - 1;
              const catMeta = getTimelineCategoryMeta(entry);
              const CatIcon = catMeta.icon;

              const cleanImpact = sanitizeTimelineImpact(entry.impact);
              const cleanDescription = stripAttributeLossesFromTimeline(entry.description);

              return (
                <div
                  key={entry.id}
                  className={`relative flex items-start gap-2.5 sm:gap-3.5 py-2.5 sm:py-3 rounded-xl px-2 -mx-1 transition-colors ${
                    isLatest ? 'animate-timeline-in bg-white/[0.03]' : 'hover:bg-white/[0.02]'
                  }`}
                >
                  {/* Vertical Timeline Node & Connector */}
                  <div className="relative flex flex-col items-center self-stretch shrink-0 pt-0.5">
                    <div
                      className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 ${catMeta.dotClass}`}
                    >
                      <CatIcon className={`w-3 h-3 ${catMeta.iconClass}`} />
                    </div>
                    {!isLastRendered && (
                      <div
                        aria-hidden="true"
                        className="w-px flex-1 min-h-[20px] bg-gradient-to-b from-white/18 to-white/6 mt-1.5"
                      />
                    )}
                  </div>

                  {/* Round Column */}
                  <div className="font-mono-num text-[10px] sm:text-[11px] text-[#D4AF37] font-semibold w-14 sm:w-16 shrink-0 pt-0.5 leading-tight">
                    <div>
                      Rodada {entry.round ?? Math.max(1, entry.month || 1)}
                    </div>
                  </div>

                  {/* Narrative Content */}
                  <div className="flex-1 min-w-0 space-y-0.5 pt-0.5">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA]">
                        {entry.title}
                      </span>
                      {cleanImpact && (
                        <span
                          className={`font-mono-num text-[11px] sm:text-xs shrink-0 ${
                            cleanImpact.includes('+$')
                              ? 'text-emerald-400 font-semibold'
                              : cleanImpact.includes('-$')
                              ? 'text-red-400 font-semibold'
                              : 'text-[#D4AF37]'
                          }`}
                        >
                          {cleanImpact}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#B8B3AB] leading-snug sm:leading-relaxed">
                      {cleanDescription}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
};
