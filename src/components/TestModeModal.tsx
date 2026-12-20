import React, { useState } from 'react';
import {
  BookOpen,
  Building2,
  Crown,
  FlaskConical,
  Heart,
  Plus,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { DevManualModal } from './DevManualModal';
import {
  ACCOUNTANT_TIERS,
  BUSINESS_TEMPLATES,
  DEFAULT_AVATAR,
  ILLNESS_CATALOG,
  JOBS_CATALOG,
  LAWYER_OPTIONS,
  MAFIA_RANKS,
  MONTH_NAMES_FULL,
  PROPERTY_CATALOG,
  UNIVERSITY_COURSES,
  VEHICLE_CATALOG,
  getOrgRankLabel,
} from '../game/constants';
import {
  ageUpOneYear,
  clampAllGameStateBounds,
  contractIllnessById,
  createTestLife,
  ensureHealthState,
  formatCurrency,
} from '../game/engine';
import { pickNextYearlyEvent } from '../game/events';
import { EXCLUSIVE_GAME_MAPS } from '../game/mapShapes';
import {
  PRISON_FACTIONS,
  SECURITY_TIERS,
  STREET_LENDERS,
  ensureSandboxState,
  spawnMoleInvestigation,
} from '../game/sandbox';
import { playSuccess, playUiClick } from '../game/sound';
import {
  AccountantBenefitsLevel,
  AccountantTier,
  Business,
  BusinessCategory,
  GameState,
  HabitId,
  LawyerTier,
  MafiaRank,
  PrisonFactionId,
  RelationshipRole,
  SecurityTierId,
  StartingOriginId,
} from '../game/types';

interface TestModeModalProps {
  state: GameState;
  onUpdateState: (nextState: GameState) => void;
  onClose: () => void;
}

type EditorTab = 'personagem' | 'financas' | 'mafia' | 'policia' | 'relacoes' | 'sandbox';

const EDITOR_TABS: Array<{ id: EditorTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'personagem', label: 'Personagem', icon: User },
  { id: 'financas', label: 'Finanças & Bens', icon: Wallet },
  { id: 'mafia', label: 'Máfia & Mapa', icon: Crown },
  { id: 'policia', label: 'Jurídico & Prisão', icon: ShieldAlert },
  { id: 'relacoes', label: 'Relações & Mundo', icon: Heart },
  { id: 'sandbox', label: 'Sandbox', icon: Sparkles },
];

export const TestModeModal: React.FC<TestModeModalProps> = ({
  state,
  onUpdateState,
  onClose,
}) => {
  const [tab, setTab] = useState<EditorTab>('personagem');
  const [showManual, setShowManual] = useState(false);
  const [selectedPropIdx, setSelectedPropIdx] = useState(0);
  const [selectedVehIdx, setSelectedVehIdx] = useState(0);
  const [selectedBizCat, setSelectedBizCat] = useState<BusinessCategory>('Restaurante');

  const { character, finances, police, membership } = state;

  const patch = (updater: (draft: GameState) => void) => {
    const clone: GameState = JSON.parse(JSON.stringify(state));
    updater(clone);
    clampAllGameStateBounds(clone);
    onUpdateState(clone);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="test-mode-modal-title"
      data-testid="test-mode-modal"
      className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-2.5 sm:p-4"
    >
      <div className="w-full max-w-5xl max-h-[94dvh] rounded-xl border border-[#D4AF37]/50 bg-[#111116] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-white/10 bg-[#17140E] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <FlaskConical className="w-5 h-5 text-[#D4AF37] shrink-0" />
            <div className="min-w-0">
              <h2
                id="test-mode-modal-title"
                className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] leading-tight break-words"
              >
                Modo Teste · Controle Total
              </h2>
              <p className="text-[11px] text-[#C5B996] break-words">
                Controle total do sandbox adulto · Rodada {state.roundNumber ?? Math.max(1, (state.fortnightsElapsed || 0) + 1)} · {character.age} anos ·{' '}
                {MONTH_NAMES_FULL[Math.max(0, Math.min(11, (character.currentMonth || 1) - 1))]}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="open-dev-manual-btn"
              onClick={() => {
                playUiClick();
                setShowManual(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D4AF37]/55 bg-[#251F10] hover:bg-[#322914] text-xs font-bold text-[#F3D878] cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>Manual</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playUiClick();
                onClose();
              }}
              aria-label="Fechar Modo Teste"
              className="p-2 rounded-lg border border-white/12 bg-[#1B1B22] hover:bg-[#252530] text-[#E4E0D8] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        {showManual && (
          <DevManualModal state={state} onClose={() => setShowManual(false)} />
        )}

        {/* Section Tabs */}
        <div className="px-3 sm:px-5 py-2 border-b border-white/10 bg-[#14141A] grid grid-cols-3 sm:grid-cols-6 gap-1.5">
          {EDITOR_TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                data-testid={`test-tab-${t.id}`}
                onClick={() => {
                  playUiClick();
                  setTab(t.id);
                }}
                className={`flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-[clamp(0.66rem,2.6vw,0.75rem)] leading-tight text-center font-semibold transition-colors cursor-pointer min-w-0 ${
                  active
                    ? 'bg-[#D4AF37] text-[#09090B]'
                    : 'bg-[#1B1B23] text-[#C5C0B8] hover:text-[#F4F1EA]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-xs">
          {/* TAB 1: PERSONAGEM & TEMPO */}
          {tab === 'personagem' && (
            <div className="space-y-5">
              {/* Identity & Time */}
              <section className="rounded-lg border border-white/10 bg-[#17171E] p-4 space-y-3">
                <h3 className="font-display text-sm font-bold text-[#D4AF37]">Identidade &amp; Tempo</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="space-y-1 block">
                    <span className="text-[#A6A199]">Nome</span>
                    <input
                      type="text"
                      value={character.firstName}
                      onChange={(e) => patch((d) => { d.character.firstName = e.target.value; })}
                      className="w-full rounded-md bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#F4F1EA]"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-[#A6A199]">Sobrenome</span>
                    <input
                      type="text"
                      value={character.lastName}
                      onChange={(e) => patch((d) => { d.character.lastName = e.target.value; })}
                      className="w-full rounded-md bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#F4F1EA]"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-[#A6A199]">Mapa / Cidade Natal</span>
                    <select
                      value={character.birthCity}
                      onChange={(e) => patch((d) => { d.character.birthCity = e.target.value; })}
                      className="w-full rounded-md bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#F4F1EA]"
                    >
                      {EXCLUSIVE_GAME_MAPS.map((m) => (
                        <option key={m.key} value={m.cityName}>
                          {m.cityName} ({m.code})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1 block">
                    <span className="text-[#A6A199]">Idade (18–95 anos)</span>
                    <input
                      type="number"
                      data-testid="test-input-age"
                      min={18}
                      max={95}
                      value={character.age}
                      onChange={(e) => {
                        const val = Math.max(18, Math.min(95, Number(e.target.value) || 24));
                        patch((d) => {
                          d.character.age = val;
                        });
                      }}
                      className="w-full rounded-md bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#F4F1EA] font-mono-num"
                    />
                  </label>

                  <label className="space-y-1 block">
                    <span className="text-[#A6A199]">Mês Atual</span>
                    <select
                      data-testid="test-select-month"
                      value={character.currentMonth}
                      onChange={(e) => patch((d) => { d.character.currentMonth = Number(e.target.value); })}
                      className="w-full rounded-md bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#F4F1EA]"
                    >
                      {MONTH_NAMES_FULL.map((monthName, idx) => (
                        <option key={idx + 1} value={idx + 1}>
                          {monthName}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* Quick Age Presets */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {[
                    { label: '20 anos', age: 20 },
                    { label: '24 anos', age: 24 },
                    { label: '32 anos', age: 32 },
                    { label: '45 anos', age: 45 },
                    { label: '60 anos', age: 60 },
                  ].map((p) => (
                    <button
                      key={p.age}
                      type="button"
                      onClick={() => {
                        playUiClick();
                        patch((d) => {
                          d.character.age = p.age;
                        });
                      }}
                      className="px-2.5 py-1 rounded bg-[#22222C] hover:bg-[#2C2C38] text-[#E4E0D8] cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      playSuccess();
                      patch((d) => {
                        d.monthlyDevActionsUsed = 0;
                        d.monthlyActivityCounts = {};
                        d.monthlyCheckupUsed = false;
                        d.monthlyLeisureUsed = false;
                        d.character.alive = true;
                        d.character.illness = undefined;
                        d.health = { activeIllness: null };
                      });
                    }}
                    className="px-2.5 py-1 rounded bg-emerald-900/60 hover:bg-emerald-800/70 text-emerald-200 cursor-pointer font-semibold"
                  >
                    Resetar Limites do Mês &amp; Curar
                  </button>
                </div>

                {/* Condição Clínica / Doenças (Teste) */}
                <div className="pt-2 border-t border-white/8 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 block">
                    <span className="text-[#A6A199]">Condição Clínica (Doença)</span>
                    <select
                      data-testid="test-select-illness"
                      value={ensureHealthState(state).activeIllness?.id || ''}
                      onChange={(e) => {
                        const illnessId = e.target.value;
                        patch((d) => {
                          if (!illnessId) {
                            d.health = { activeIllness: null };
                            d.character.illness = undefined;
                          } else {
                            contractIllnessById(d, illnessId);
                          }
                        });
                      }}
                      className="w-full rounded-md bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#F4F1EA]"
                    >
                      <option value="">Saudável (Sem Doença)</option>
                      {ILLNESS_CATALOG.map((ill) => (
                        <option key={ill.id} value={ill.id}>
                          {ill.name} ({ill.severity.toUpperCase()})
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </section>

              {/* Attributes */}
              <section className="rounded-lg border border-white/10 bg-[#17171E] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#D4AF37]">Atributos (0–100)</h3>
                  <button
                    type="button"
                    onClick={() => {
                      playSuccess();
                      patch((d) => {
                        d.character.attributes = {
                          saude: 100,
                          felicidade: 100,
                          inteligencia: 100,
                          reputacao: 100,
                          lealdade: 100,
                        };
                      });
                    }}
                    className="px-2.5 py-1 rounded bg-[#D4AF37] text-[#09090B] font-bold cursor-pointer"
                  >
                    Tudo 100
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(
                    [
                      ['saude', 'Saúde'],
                      ['felicidade', 'Felicidade'],
                      ['inteligencia', 'Inteligência'],
                      ['reputacao', 'Reputação'],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="space-y-1 block">
                      <div className="flex justify-between">
                        <span className="text-[#E4E0D8] font-medium">{label}</span>
                        <span className="font-mono-num text-[#D4AF37] font-bold">
                          {character.attributes[key]}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={character.attributes[key]}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          patch((d) => {
                            d.character.attributes[key] = v;
                            if (key === 'reputacao') {
                              d.character.attributes.lealdade = v;
                            }
                          });
                        }}
                        className="w-full accent-[#D4AF37]"
                      />
                    </label>
                  ))}
                </div>
              </section>

              {/* Education & Career */}
              <section className="rounded-lg border border-white/10 bg-[#17171E] p-4 space-y-3">
                <h3 className="font-display text-sm font-bold text-[#D4AF37]">Faculdade, Diplomas &amp; Carreira</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="space-y-1 block">
                    <span className="text-[#A6A199]">Curso Matriculado</span>
                    <select
                      value={character.enrolledCourseId || ''}
                      onChange={(e) => {
                        const cid = e.target.value || null;
                        patch((d) => {
                          d.character.enrolledCourseId = cid;
                          d.character.studying = Boolean(cid);
                          d.character.courseMonthsCompleted = cid ? d.character.courseMonthsCompleted : 0;
                          d.character.coursePerformance = cid ? Math.max(60, d.character.coursePerformance || 70) : 0;
                        });
                      }}
                      className="w-full rounded-md bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#F4F1EA]"
                    >
                      <option value="">Nenhum</option>
                      {UNIVERSITY_COURSES.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-[#A6A199]">Meses no Curso</span>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={character.courseMonthsCompleted}
                      onChange={(e) => patch((d) => { d.character.courseMonthsCompleted = Math.max(0, Number(e.target.value) || 0); })}
                      className="w-full rounded-md bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#F4F1EA] font-mono-num"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-[#A6A199]">Desempenho Faculdade</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={character.coursePerformance ?? 0}
                      onChange={(e) => patch((d) => { d.character.coursePerformance = Math.max(0, Math.min(100, Number(e.target.value) || 0)); })}
                      className="w-full rounded-md bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#F4F1EA] font-mono-num"
                    />
                  </label>
                </div>

                {/* Toggle completed degrees */}
                <div className="space-y-1.5">
                  <span className="text-[#A6A199] block">Diplomas Concluídos (clique para alternar)</span>
                  <div className="flex flex-wrap gap-1.5">
                    {UNIVERSITY_COURSES.map((c) => {
                      const has = character.completedDegrees.includes(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            playUiClick();
                            patch((d) => {
                              if (d.character.completedDegrees.includes(c.id)) {
                                d.character.completedDegrees = d.character.completedDegrees.filter((x) => x !== c.id);
                              } else {
                                d.character.completedDegrees.push(c.id);
                                d.character.educationLevel = 'Ensino Superior';
                              }
                            });
                          }}
                          className={`px-2.5 py-1 rounded border cursor-pointer ${
                            has
                              ? 'border-emerald-500/60 bg-emerald-950/50 text-emerald-300 font-semibold'
                              : 'border-white/10 bg-[#121218] text-[#A6A199]'
                          }`}
                        >
                          {has ? '✓ ' : '+ '}
                          {c.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <label className="space-y-1 block">
                    <span className="text-[#A6A199]">Profissão Atual</span>
                    <select
                      value={character.job?.id || ''}
                      onChange={(e) => {
                        const j = JOBS_CATALOG.find((x) => x.id === e.target.value) || null;
                        patch((d) => {
                          d.character.job = j ? { ...j, yearsWorked: 1 } : null;
                          if (!j) d.character.jobAsCover = false;
                        });
                      }}
                      className="w-full rounded-md bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#F4F1EA]"
                    >
                      <option value="">Sem emprego formal</option>
                      {JOBS_CATALOG.map((j) => (
                        <option key={j.id} value={j.id}>
                          {j.title} ({formatCurrency(j.salary)}/ano)
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex items-center gap-2 pt-5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(character.jobAsCover)}
                      disabled={!character.job}
                      onChange={(e) => patch((d) => { d.character.jobAsCover = e.target.checked; })}
                      className="accent-[#D4AF37]"
                    />
                    <span className="text-[#E4E0D8]">Usar Profissão como Fachada Policial</span>
                  </label>
                </div>
              </section>
            </div>
          )}

          {/* TAB 2: FINANÇAS, IMÓVEIS, VEÍCULOS & EMPRESAS */}
          {tab === 'financas' && (
            <div className="space-y-5">
              {/* Cash & Bank */}
              <section className="rounded-lg border border-white/10 bg-[#17171E] p-4 space-y-3">
                <h3 className="font-display text-sm font-bold text-[#D4AF37]">Dinheiro Vivo &amp; Banco</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 block">
                    <span className="text-[#A6A199]">Dinheiro Vivo ($)</span>
                    <input
                      type="number"
                      data-testid="test-input-cash"
                      value={finances.cash}
                      onChange={(e) => patch((d) => { d.finances.cash = Number(e.target.value) || 0; })}
                      className="w-full rounded-md bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#D4AF37] font-mono-num font-bold"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-[#A6A199]">Saldo Bancário ($)</span>
                    <input
                      type="number"
                      value={finances.bankBalance}
                      onChange={(e) => patch((d) => { d.finances.bankBalance = Number(e.target.value) || 0; })}
                      className="w-full rounded-md bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#F4F1EA] font-mono-num font-bold"
                    />
                  </label>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[50000, 500000, 5000000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        playSuccess();
                        patch((d) => { d.finances.cash += amt; });
                      }}
                      className="px-2.5 py-1.5 rounded bg-emerald-950/60 border border-emerald-600/40 text-emerald-300 font-mono-num font-semibold cursor-pointer"
                    >
                      +{formatCurrency(amt)} Vivo
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => patch((d) => { d.finances.debts = []; })}
                    className="px-2.5 py-1.5 rounded bg-[#22222C] text-[#E4E0D8] cursor-pointer"
                  >
                    Zerar Dívidas ({finances.debts.length})
                  </button>
                </div>
              </section>

              {/* Properties */}
              <section className="rounded-lg border border-white/10 bg-[#17171E] p-4 space-y-3">
                <h3 className="font-display text-sm font-bold text-[#D4AF37]">
                  Imóveis ({finances.properties.length})
                </h3>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={selectedPropIdx}
                    onChange={(e) => setSelectedPropIdx(Number(e.target.value))}
                    className="flex-1 min-w-[200px] rounded-md bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#F4F1EA]"
                  >
                    {PROPERTY_CATALOG.map((p, i) => (
                      <option key={p.variantId} value={i}>
                        {p.name} ({p.garageCapacity}v · {formatCurrency(p.value)})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const t = PROPERTY_CATALOG[selectedPropIdx];
                      if (!t) return;
                      playSuccess();
                      patch((d) => {
                        d.finances.properties.push({
                          id: `prop_test_${Date.now()}`,
                          variantId: t.variantId,
                          agencyId: t.agencyId,
                          name: t.name,
                          type: t.type,
                          yearBuilt: t.yearBuilt,
                          eraMinYear: t.eraMinYear,
                          condition: 100,
                          forRent: false,
                          garageCapacity: t.garageCapacity,
                          styleDesc: t.styleDesc,
                          value: t.value,
                          annualUpkeep: t.annualUpkeep,
                          annualRentIncome: t.annualRentIncome,
                          image: t.image,
                        });
                      });
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA] font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Adicionar Imóvel
                  </button>
                </div>
                {finances.properties.length > 0 && (
                  <div className="space-y-1.5">
                    {finances.properties.map((p) => (
                      <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded bg-[#111117] px-3 py-2 border border-white/8">
                        <span className="font-semibold text-[#F4F1EA]">
                          {p.name} ({p.garageCapacity}v)
                        </span>
                        <div className="flex items-center gap-2">
                          <label className="flex items-center gap-1 text-[#A6A199]">
                            Cond:
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={p.condition}
                              onChange={(e) => patch((d) => {
                                const target = d.finances.properties.find((x) => x.id === p.id);
                                if (target) target.condition = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                              })}
                              className="w-14 rounded bg-[#181822] px-1.5 py-0.5 text-[#D4AF37] font-mono-num"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => patch((d) => {
                              const target = d.finances.properties.find((x) => x.id === p.id);
                              if (target) target.forRent = !target.forRent;
                            })}
                            className="px-2 py-0.5 rounded bg-[#22222C] text-[#E4E0D8] cursor-pointer"
                          >
                            {p.forRent ? 'Alugado' : 'Próprio'}
                          </button>
                          <button
                            type="button"
                            onClick={() => patch((d) => {
                              d.finances.properties = d.finances.properties.filter((x) => x.id !== p.id);
                              d.finances.vehicles = d.finances.vehicles.filter((v) => v.garagePropertyId !== p.id);
                            })}
                            className="p-1 text-red-400 hover:text-red-300 cursor-pointer"
                            aria-label={`Remover ${p.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Vehicles */}
              <section className="rounded-lg border border-white/10 bg-[#17171E] p-4 space-y-3">
                <h3 className="font-display text-sm font-bold text-[#D4AF37]">
                  Veículos &amp; Motos ({finances.vehicles.length})
                </h3>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={selectedVehIdx}
                    onChange={(e) => setSelectedVehIdx(Number(e.target.value))}
                    className="flex-1 min-w-[200px] rounded-md bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#F4F1EA]"
                  >
                    {VEHICLE_CATALOG.map((v, i) => (
                      <option key={v.variantId} value={i}>
                        [{v.vehicleKind === 'moto' ? 'Moto' : 'Carro'}] {v.name} ({formatCurrency(v.value)})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const v = VEHICLE_CATALOG[selectedVehIdx];
                      if (!v) return;
                      playSuccess();
                      patch((d) => {
                        // Ensure at least one garage exists when spawning in test mode
                        if (d.finances.properties.length === 0) {
                          const p0 = PROPERTY_CATALOG[0];
                          d.finances.properties.push({
                            id: `prop_auto_${Date.now()}`,
                            variantId: p0.variantId,
                            agencyId: p0.agencyId,
                            name: p0.name,
                            type: p0.type,
                            yearBuilt: p0.yearBuilt,
                            eraMinYear: p0.eraMinYear,
                            condition: 100,
                            forRent: false,
                            garageCapacity: 5,
                            styleDesc: p0.styleDesc,
                            value: p0.value,
                            annualUpkeep: p0.annualUpkeep,
                            annualRentIncome: p0.annualRentIncome,
                            image: p0.image,
                          });
                        }
                        d.finances.vehicles.push({
                          id: `veh_test_${Date.now()}`,
                          variantId: v.variantId,
                          dealerId: v.dealerId,
                          vehicleKind: v.vehicleKind,
                          garagePropertyId: d.finances.properties[0].id,
                          name: v.name,
                          category: v.category,
                          yearBuilt: v.yearBuilt,
                          eraMinYear: v.eraMinYear,
                          monthsOwned: 0,
                          condition: 100,
                          irreparable: false,
                          value: v.value,
                          annualUpkeep: v.annualUpkeep,
                          image: v.image,
                        });
                      });
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA] font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Adicionar Veículo
                  </button>
                </div>
                {finances.vehicles.length > 0 && (
                  <div className="space-y-1.5">
                    {finances.vehicles.map((v) => (
                      <div key={v.id} className="flex flex-wrap items-center justify-between gap-2 rounded bg-[#111117] px-3 py-2 border border-white/8">
                        <span className="font-semibold text-[#F4F1EA]">
                          {v.name}
                        </span>
                        <div className="flex items-center gap-2">
                          <label className="flex items-center gap-1 text-[#A6A199]">
                            Cond:
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={v.condition}
                              onChange={(e) => patch((d) => {
                                const target = d.finances.vehicles.find((x) => x.id === v.id);
                                if (target) {
                                  const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                                  target.condition = val;
                                  target.irreparable = val === 0;
                                }
                              })}
                              className="w-14 rounded bg-[#181822] px-1.5 py-0.5 text-[#D4AF37] font-mono-num"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => patch((d) => {
                              d.finances.vehicles = d.finances.vehicles.filter((x) => x.id !== v.id);
                            })}
                            className="p-1 text-red-400 hover:text-red-300 cursor-pointer"
                            aria-label={`Remover ${v.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Businesses */}
              <section className="rounded-lg border border-white/10 bg-[#17171E] p-4 space-y-3">
                <h3 className="font-display text-sm font-bold text-[#D4AF37] flex items-center gap-1.5">
                  <Building2 className="w-4 h-4" />
                  Negócios ({state.businesses.length})
                </h3>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={selectedBizCat}
                    onChange={(e) => setSelectedBizCat(e.target.value as BusinessCategory)}
                    className="flex-1 min-w-[200px] rounded-md bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#F4F1EA]"
                  >
                    {BUSINESS_TEMPLATES.map((b) => (
                      <option key={b.category} value={b.category}>
                        {b.category} ({formatCurrency(b.purchasePrice)})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const tpl = BUSINESS_TEMPLATES.find((b) => b.category === selectedBizCat);
                      if (!tpl) return;
                      playSuccess();
                      patch((d) => {
                        const biz: Business = {
                          id: `biz_test_${Date.now()}`,
                          name: `${tpl.category} Teste`,
                          category: tpl.category,
                          purchasePrice: tpl.purchasePrice,
                          value: tpl.purchasePrice,
                          baseRevenue: tpl.baseRevenue,
                          baseExpense: tpl.baseExpense,
                          staffCount: 4,
                          maxStaff: tpl.maxStaff,
                          level: 1,
                          illicitFront: false,
                          illicitOperationName: tpl.illicitOperationName,
                          condition: 100,
                          yearsOwned: 0,
                          accountant: {
                            id: `acc_test_${Date.now()}`,
                            name: 'Doutor Contábil Teste',
                            tier: 'senior' as AccountantTier,
                            monthlySalary: ACCOUNTANT_TIERS.senior.monthlySalary,
                            benefitsLevel: 2 as AccountantBenefitsLevel,
                            loyalty: 85,
                            competence: 85,
                            avatar: { ...DEFAULT_AVATAR },
                          },
                        };
                        d.businesses.push(biz);
                      });
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA] font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Criar Empresa (c/ Contador)
                  </button>
                </div>
                {state.businesses.length > 0 && (
                  <div className="space-y-1.5">
                    {state.businesses.map((b) => (
                      <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded bg-[#111117] px-3 py-2 border border-white/8">
                        <span className="font-semibold text-[#F4F1EA]">{b.name} ({b.category})</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => patch((d) => {
                              const target = d.businesses.find((x) => x.id === b.id);
                              if (target) target.illicitFront = !target.illicitFront;
                            })}
                            className={`px-2 py-0.5 rounded cursor-pointer ${
                              b.illicitFront ? 'bg-[#991B1B] text-[#F4F1EA]' : 'bg-[#22222C] text-[#C5C0B8]'
                            }`}
                          >
                            {b.illicitFront ? 'Fachada ON' : 'Fachada OFF'}
                          </button>
                          <button
                            type="button"
                            onClick={() => patch((d) => {
                              d.businesses = d.businesses.filter((x) => x.id !== b.id);
                            })}
                            className="p-1 text-red-400 hover:text-red-300 cursor-pointer"
                            aria-label={`Remover ${b.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB 3: MÁFIA & TERRITÓRIOS */}
          {tab === 'mafia' && (
            <div className="space-y-5">
              <section className="rounded-lg border border-white/10 bg-[#17171E] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#D4AF37]">Filiação &amp; Hierarquia</h3>
                  <button
                    type="button"
                    onClick={() => {
                      playUiClick();
                      patch((d) => {
                        d.pendingMafiaChoice = true;
                      });
                      onClose();
                    }}
                    className="px-2.5 py-1 rounded bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[#D4AF37] font-semibold cursor-pointer"
                  >
                    Abrir Tela de Escolha de Família
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="space-y-1 block">
                    <span className="text-[#A6A199]">Família</span>
                    <select
                      value={membership?.orgId || ''}
                      onChange={(e) => {
                        const oid = e.target.value;
                        patch((d) => {
                          if (!oid) {
                            d.membership = null;
                          } else if (d.membership) {
                            d.membership.orgId = oid;
                          } else {
                            d.membership = {
                              orgId: oid,
                              rank: 'Associado',
                              monthsInOrg: 0,
                              yearsInOrg: 0,
                              missionsCompleted: 0,
                              alias: 'O Sombra',
                              notoriety: 10,
                              totalMafiaProfit: 0,
                              totalTributePaid: 0,
                            };
                          }
                        });
                      }}
                      className="w-full rounded-md bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#F4F1EA]"
                    >
                      <option value="">Sem Família</option>
                      {state.organizations.map((org) => (
                        <option key={org.id} value={org.id}>{org.name}</option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1 block">
                    <span className="text-[#A6A199]">Cargo na Máfia</span>
                    <select
                      data-testid="test-select-rank"
                      disabled={!membership}
                      value={membership?.rank || 'Associado'}
                      onChange={(e) => patch((d) => {
                        const nextRank = e.target.value as MafiaRank;
                        if (d.membership) {
                          d.membership.rank = nextRank;
                          if (nextRank === 'Chefe') {
                            const targetOrg = d.organizations.find((o) => o.id === d.membership?.orgId);
                            if (targetOrg) {
                              targetOrg.leader = `${d.character.firstName} ${d.character.lastName}`.trim();
                              targetOrg.leaderAvatar = { ...d.character.avatar };
                            }
                          }
                        }
                      })}
                      className="w-full rounded-md bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#F4F1EA] disabled:opacity-50"
                    >
                      {MAFIA_RANKS.map((r) => (
                        <option key={r} value={r}>
                          {getOrgRankLabel(r, membership?.orgId)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1 block">
                    <span className="text-[#A6A199]">Codinome</span>
                    <input
                      type="text"
                      disabled={!membership}
                      value={membership?.alias || ''}
                      onChange={(e) => patch((d) => {
                        if (d.membership) d.membership.alias = e.target.value;
                      })}
                      className="w-full rounded-md bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#F4F1EA] disabled:opacity-50"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-[#A6A199]">Vínculo Familiar (Família do Pai)</span>
                    <select
                      data-testid="test-select-father-org"
                      value={state.relationships.find((r) => r.role === 'Pai')?.orgId || ''}
                      onChange={(e) => {
                        const nextOrgId = e.target.value || undefined;
                        patch((d) => {
                          const father = d.relationships.find((r) => r.role === 'Pai');
                          if (father) {
                            father.orgId = nextOrgId;
                            const orgObj = nextOrgId
                              ? d.organizations.find((o) => o.id === nextOrgId)
                              : undefined;
                            father.mafiaRank = nextOrgId ? father.mafiaRank || 'Soldado' : undefined;
                            father.profession = orgObj
                              ? `${getOrgRankLabel(father.mafiaRank || 'Soldado', orgObj.id)} da ${orgObj.name}`
                              : 'Comerciante';
                          }
                          if (!d.orgReputations) d.orgReputations = {};
                          if (nextOrgId && (d.orgReputations[nextOrgId] ?? 0) < 35) {
                            d.orgReputations[nextOrgId] = 35;
                          }
                        });
                      }}
                      className="w-full rounded-md bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#F4F1EA]"
                    >
                      <option value="">Sem Vínculo (Família Civil)</option>
                      {state.organizations.map((org) => (
                        <option key={org.id} value={org.id}>
                          {org.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1 block">
                    <span className="text-[#A6A199]">Meses na Máfia</span>
                    <input
                      type="number"
                      min={0}
                      disabled={!membership}
                      value={membership?.monthsInOrg ?? 0}
                      onChange={(e) => {
                        const m = Math.max(0, Number(e.target.value) || 0);
                        patch((d) => {
                          if (d.membership) {
                            d.membership.monthsInOrg = m;
                            d.membership.yearsInOrg = Math.floor(m / 12);
                          }
                        });
                      }}
                      className="w-full rounded-md bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#F4F1EA] font-mono-num"
                    />
                  </label>

                  <label className="space-y-1 block">
                    <span className="text-[#A6A199]">Missões Concluídas</span>
                    <input
                      type="number"
                      min={0}
                      disabled={!membership}
                      value={membership?.missionsCompleted ?? 0}
                      onChange={(e) => patch((d) => {
                        if (d.membership) d.membership.missionsCompleted = Math.max(0, Number(e.target.value) || 0);
                      })}
                      className="w-full rounded-md bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#F4F1EA] font-mono-num"
                    />
                  </label>

                  <label className="space-y-1 block">
                    <span className="text-[#A6A199]">Notoriedade (0-100)</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      disabled={!membership}
                      value={membership?.notoriety ?? 0}
                      onChange={(e) => patch((d) => {
                        if (d.membership) d.membership.notoriety = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                      })}
                      className="w-full rounded-md bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#D4AF37] font-mono-num font-bold"
                    />
                  </label>
                </div>
              </section>

              <section className="rounded-lg border border-white/10 bg-[#17171E] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#D4AF37]">Territórios ({state.territories.length})</h3>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playSuccess();
                        patch((d) => {
                          const myOrg = d.membership?.orgId || d.organizations[0].id;
                          d.territories.forEach((t) => {
                            t.playerControl = 100;
                            t.disputeLevel = 0;
                            t.dominantOrgId = myOrg;
                          });
                        });
                      }}
                      className="px-2.5 py-1 rounded bg-[#D4AF37] text-[#09090B] font-bold cursor-pointer"
                    >
                      Dominar Todos 100%
                    </button>
                    <button
                      type="button"
                      onClick={() => patch((d) => {
                        d.territories.forEach((t) => { t.disputeLevel = 0; });
                      })}
                      className="px-2.5 py-1 rounded bg-[#22222C] text-[#E4E0D8] cursor-pointer"
                    >
                      Zerar Disputas
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {state.territories.map((t) => (
                    <div key={t.id} className="rounded bg-[#111117] border border-white/8 p-3 space-y-2">
                      <div className="font-semibold text-[#F4F1EA]">{t.name}</div>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="space-y-0.5 block">
                          <span className="text-[11px] text-[#A6A199]">Controle: {t.playerControl}%</span>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={t.playerControl}
                            onChange={(e) => patch((d) => {
                              const target = d.territories.find((x) => x.id === t.id);
                              if (target) target.playerControl = Number(e.target.value);
                            })}
                            className="w-full accent-[#D4AF37]"
                          />
                        </label>
                        <label className="space-y-0.5 block">
                          <span className="text-[11px] text-[#A6A199]">Disputa: {t.disputeLevel}%</span>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={t.disputeLevel}
                            onChange={(e) => patch((d) => {
                              const target = d.territories.find((x) => x.id === t.id);
                              if (target) target.disputeLevel = Number(e.target.value);
                            })}
                            className="w-full accent-[#991B1B]"
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* TAB 4: POLÍCIA & PRISÃO */}
          {tab === 'policia' && (
            <div className="space-y-4">
              <section className="rounded-lg border border-white/10 bg-[#17171E] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#D4AF37]">Estado Jurídico &amp; Penal</h3>
                  <button
                    type="button"
                    onClick={() => {
                      playSuccess();
                      patch((d) => {
                        d.police.imprisoned = false;
                        d.police.fugitive = false;
                        d.police.fugitiveDaysOwed = 0;
                        d.police.suspicion = 0;
                        d.police.activeCase = null;
                        d.police.prisonDaysLeft = 0;
                        d.police.criminalRecord = [];
                      });
                    }}
                    className="px-3 py-1 rounded bg-emerald-700 hover:bg-emerald-600 text-white font-semibold cursor-pointer"
                  >
                    Soltar &amp; Limpar Ficha
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="space-y-1 block">
                    <span className="text-[#A6A199]">Suspeita ({police.suspicion}%)</span>
                    <input
                      type="range"
                      min={0}
                      max={police.fugitive ? 200 : 100}
                      value={Math.min(police.fugitive ? 200 : 100, police.suspicion)}
                      onChange={(e) =>
                        patch((d) => {
                          const cap = d.police.fugitive ? 200 : 100;
                          d.police.suspicion = Math.max(0, Math.min(cap, Number(e.target.value) || 0));
                        })
                      }
                      className="w-full accent-[#991B1B]"
                    />
                  </label>

                  <label className="flex items-center gap-2 pt-4 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={police.imprisoned}
                      onChange={(e) => patch((d) => {
                        d.police.imprisoned = e.target.checked;
                        if (e.target.checked) {
                          d.police.fugitive = false;
                          d.police.prisonDaysLeft = Math.max(90, d.police.prisonDaysLeft || 180);
                          d.police.prisonSentenceTotalDays = Math.max(d.police.prisonDaysLeft, d.police.prisonSentenceTotalDays || 300);
                        }
                      })}
                      className="accent-[#991B1B]"
                    />
                    <span className="text-[#F4F1EA] font-semibold">Preso na Penitenciária</span>
                  </label>

                  <label className="flex items-center gap-2 pt-4 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={police.fugitive}
                      onChange={(e) => patch((d) => {
                        d.police.fugitive = e.target.checked;
                        if (e.target.checked) {
                          d.police.imprisoned = false;
                          d.police.suspicion = 200;
                          d.police.fugitiveDaysOwed = Math.max(180, d.police.fugitiveDaysOwed || 360);
                        } else {
                          d.police.suspicion = Math.min(100, d.police.suspicion);
                          d.police.fugitiveDaysOwed = 0;
                        }
                      })}
                      className="accent-[#991B1B]"
                    />
                    <span className="text-red-300 font-semibold">Foragido (Sirene 200%)</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  <label className="space-y-1 block">
                    <span className="text-[#A6A199]">Meses Restantes</span>
                    <input
                      type="number"
                      min={0}
                      value={Math.ceil((police.prisonDaysLeft || 0) / 30)}
                      onChange={(e) =>
                        patch((d) => {
                          const m = Math.max(0, Number(e.target.value) || 0);
                          d.police.prisonDaysLeft = m * 30;
                        })
                      }
                      className="w-full rounded bg-[#101015] border border-white/12 px-2 py-1 text-[#F4F1EA] font-mono-num"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-[#A6A199]">Pena Total (meses)</span>
                    <input
                      type="number"
                      min={1}
                      value={Math.max(1, Math.ceil((police.prisonSentenceTotalDays || 30) / 30))}
                      onChange={(e) =>
                        patch((d) => {
                          const m = Math.max(1, Number(e.target.value) || 1);
                          d.police.prisonSentenceTotalDays = m * 30;
                        })
                      }
                      className="w-full rounded bg-[#101015] border border-white/12 px-2 py-1 text-[#F4F1EA] font-mono-num"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-[#A6A199]">Bom Comport. (0–100)</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={police.prisonGoodBehavior}
                      onChange={(e) => patch((d) => { d.police.prisonGoodBehavior = Math.max(0, Math.min(100, Number(e.target.value) || 0)); })}
                      className="w-full rounded bg-[#101015] border border-white/12 px-2 py-1 text-[#F4F1EA] font-mono-num"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-[#A6A199]">Gravidade Crime</span>
                    <select
                      value={police.prisonCrimeSeverity}
                      onChange={(e) => patch((d) => { d.police.prisonCrimeSeverity = Number(e.target.value) as 1 | 2 | 3; })}
                      className="w-full rounded bg-[#101015] border border-white/12 px-2 py-1 text-[#F4F1EA]"
                    >
                      <option value={1}>1 (Condicional 50%)</option>
                      <option value={2}>2 (Condicional 60%)</option>
                      <option value={3}>3 (Condicional 70%)</option>
                    </select>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <label className="flex items-center gap-2">
                    <span className="text-[#A6A199]">Advogado:</span>
                    <select
                      value={police.lawyerTier}
                      onChange={(e) => patch((d) => { d.police.lawyerTier = e.target.value as LawyerTier; })}
                      className="rounded bg-[#101015] border border-white/12 px-2 py-1 text-[#F4F1EA]"
                    >
                      {(Object.keys(LAWYER_OPTIONS) as LawyerTier[]).map((tier) => (
                        <option key={tier} value={tier}>
                          {LAWYER_OPTIONS[tier].name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={() => patch((d) => {
                      d.police.activeCase = d.police.activeCase
                        ? null
                        : {
                            id: `case_test_${Date.now()}`,
                            charge: 'Investigação de Lavagem e Extorsão (Teste)',
                            severity: 2,
                            isOrganizedCrime: false,
                            evidenceStrength: 55,
                            bailAmount: 25000,
                            interrogated: false,
                            fortnightsPending: 1,
                          };
                    })}
                    className="px-2.5 py-1 rounded bg-[#22222C] text-[#E4E0D8] cursor-pointer"
                  >
                    {police.activeCase ? 'Arquivar Processo Ativo' : 'Criar Processo Ativo'}
                  </button>
                  <button
                    type="button"
                    onClick={() => patch((d) => { d.police.prisonActivitiesDoneThisMonth = []; })}
                    className="px-2.5 py-1 rounded bg-[#22222C] text-[#E4E0D8] cursor-pointer"
                  >
                    Resetar Atividades Prisionais
                  </button>
                </div>
              </section>
            </div>
          )}

          {/* TAB 5: RELAÇÕES & MUNDO */}
          {tab === 'relacoes' && (
            <div className="space-y-5">
              {/* World Controls */}
              <section className="rounded-lg border border-white/10 bg-[#17171E] p-4 space-y-3">
                <h3 className="font-display text-sm font-bold text-[#D4AF37]">Avanço Rápido &amp; Eventos</h3>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playUiClick();
                      const res = ageUpOneYear(state);
                      onUpdateState({ ...res.nextState, isTestMode: true });
                    }}
                    className="px-3 py-1.5 rounded bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA] font-semibold cursor-pointer"
                  >
                    Avançar +1 Ano
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playUiClick();
                      let cur = state;
                      for (let i = 0; i < 5; i++) {
                        cur = ageUpOneYear(cur).nextState;
                        cur.pendingEvent = null;
                        cur.pendingMafiaChoice = false;
                      }
                      onUpdateState({ ...cur, isTestMode: true });
                    }}
                    className="px-3 py-1.5 rounded bg-[#22222C] hover:bg-[#2C2C38] text-[#F4F1EA] font-semibold cursor-pointer"
                  >
                    Avançar +5 Anos
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const ev = pickNextYearlyEvent({ ...state, usedEventIds: [] });
                      if (!ev) return;
                      patch((d) => { d.pendingEvent = ev; });
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#D4AF37] text-[#09090B] font-bold cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Disparar Evento Aleatório
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playUiClick();
                      onUpdateState(createTestLife());
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-red-700/60 bg-red-950/40 text-red-200 font-semibold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reiniciar RPG Teste
                  </button>
                </div>
              </section>

              {/* Relationships */}
              <section className="rounded-lg border border-white/10 bg-[#17171E] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#D4AF37]">
                    Relacionamentos ({state.relationships.length})
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { role: 'Namorada' as RelationshipRole, name: 'Isabela Moretti', gender: 'F' as const, profession: 'Estilista' },
                        { role: 'Esposa' as RelationshipRole, name: 'Valentina Conti', gender: 'F' as const, profession: 'Empresária' },
                        { role: 'Filho(a)' as RelationshipRole, name: 'Matteo Santoro', gender: 'M' as const, profession: 'Estudante' },
                        { role: 'Aliado' as RelationshipRole, name: 'Bruno Ferraz', gender: 'M' as const, profession: 'Corretor de Câmbio' },
                      ]
                    ).map((preset) => (
                      <button
                        key={preset.role}
                        type="button"
                        onClick={() => {
                          playSuccess();
                          patch((d) => {
                            d.relationships.push({
                              id: `rel_test_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                              name: preset.name,
                              role: preset.role,
                              gender: preset.gender,
                              age: preset.role === 'Filho(a)' ? 6 : Math.max(18, d.character.age - 1),
                              personality: 'Leal',
                              profession: preset.profession,
                              relation: 85,
                              trust: 85,
                              alive: true,
                              avatar: { ...DEFAULT_AVATAR, gender: preset.gender },
                            });
                          });
                        }}
                        className="px-2 py-1 rounded bg-[#22222C] hover:bg-[#2C2C38] text-[#E4E0D8] cursor-pointer"
                      >
                        + {preset.role}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  {state.relationships.map((person) => (
                    <div
                      key={person.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded bg-[#111117] border border-white/8 px-3 py-2"
                    >
                      <div>
                        <span className="font-semibold text-[#F4F1EA]">{person.name}</span>
                        <span className="text-[#9C978E] ml-2">
                          {person.role} · {person.age} {person.age === 1 ? 'ano' : 'anos'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="flex items-center gap-1 text-[#A6A199]">
                          Relação:
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={person.relation}
                            onChange={(e) => patch((d) => {
                              const p = d.relationships.find((x) => x.id === person.id);
                              if (p) p.relation = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                            })}
                            className="w-12 rounded bg-[#181822] px-1 py-0.5 text-[#D4AF37] font-mono-num"
                          />
                        </label>
                        <label className="flex items-center gap-1 text-[#A6A199]">
                          Confiança:
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={person.trust}
                            onChange={(e) => patch((d) => {
                              const p = d.relationships.find((x) => x.id === person.id);
                              if (p) p.trust = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                            })}
                            className="w-12 rounded bg-[#181822] px-1 py-0.5 text-[#F4F1EA] font-mono-num"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => patch((d) => {
                            const p = d.relationships.find((x) => x.id === person.id);
                            if (p) p.alive = !p.alive;
                          })}
                          className={`px-2 py-0.5 rounded cursor-pointer ${
                            person.alive ? 'bg-emerald-950/60 text-emerald-300' : 'bg-red-950/60 text-red-300'
                          }`}
                        >
                          {person.alive ? 'Vivo' : 'Falecido'}
                        </button>
                        <button
                          type="button"
                          onClick={() => patch((d) => {
                            d.relationships = d.relationships.filter((x) => x.id !== person.id);
                          })}
                          className="p-1 text-red-400 hover:text-red-300 cursor-pointer"
                          aria-label={`Remover ${person.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
          {/* TAB 6: SANDBOX (NOVOS SISTEMAS) */}
          {tab === 'sandbox' && (() => {
            const sb = ensureSandboxState(state);
            const habitLabels: Record<HabitId, string> = {
              alcool: 'Álcool',
              jogatina: 'Jogatina Clandestina',
              festas: 'Festas de Luxo',
            };
            return (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Rodada & Origem */}
                <section className="rounded-lg border border-white/10 bg-[#17171E] p-4 space-y-3">
                  <h3 className="font-display text-sm font-bold text-[#D4AF37]">Rodada &amp; Origem</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="space-y-1 block">
                      <span className="text-[#A6A199]">Rodada Atual</span>
                      <input
                        type="number"
                        data-testid="test-input-round"
                        min={1}
                        value={state.roundNumber ?? sb.roundNumber ?? 1}
                        onChange={(e) => {
                          const r = Math.max(1, Number(e.target.value) || 1);
                          patch((d) => {
                            d.roundNumber = r;
                            ensureSandboxState(d).roundNumber = r;
                          });
                        }}
                        className="w-full rounded bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#D4AF37] font-mono-num font-bold"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="text-[#A6A199]">Origem Inicial</span>
                      <select
                        value={state.startingOrigin || 'civil'}
                        onChange={(e) => patch((d) => {
                          d.startingOrigin = e.target.value as StartingOriginId;
                        })}
                        className="w-full rounded bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#F4F1EA]"
                      >
                        <option value="civil">Civil (Do Zero)</option>
                        <option value="associado">Associado de Rua</option>
                        <option value="herdeiro">Herdeiro de Família</option>
                      </select>
                    </label>
                  </div>
                </section>

                {/* Segurança Pessoal */}
                <section className="rounded-lg border border-white/10 bg-[#17171E] p-4 space-y-3">
                  <h3 className="font-display text-sm font-bold text-[#D4AF37]">Segurança &amp; Facção Prisional</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="space-y-1 block">
                      <span className="text-[#A6A199]">Nível de Segurança</span>
                      <select
                        value={sb.securityTier}
                        onChange={(e) => patch((d) => {
                          ensureSandboxState(d).securityTier = e.target.value as SecurityTierId;
                        })}
                        className="w-full rounded bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#F4F1EA]"
                      >
                        {SECURITY_TIERS.map((sec) => (
                          <option key={sec.id} value={sec.id}>
                            {sec.name} ({sec.protectionPct}%)
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1 block">
                      <span className="text-[#A6A199]">Facção na Prisão</span>
                      <select
                        value={sb.prisonExtra.faction}
                        onChange={(e) => patch((d) => {
                          ensureSandboxState(d).prisonExtra.faction = e.target.value as PrisonFactionId;
                        })}
                        className="w-full rounded bg-[#101015] border border-white/12 px-2.5 py-1.5 text-[#F4F1EA]"
                      >
                        {PRISON_FACTIONS.map((pf) => (
                          <option key={pf.id} value={pf.id}>
                            {pf.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </section>

                {/* Agiota & Dívidas de Rua */}
                <section className="rounded-lg border border-white/10 bg-[#17171E] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-[#D4AF37]">
                      Agiota ({sb.streetLoans.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => patch((d) => { ensureSandboxState(d).streetLoans = []; })}
                      className="px-2 py-1 rounded bg-[#22222C] text-[#E4E0D8] cursor-pointer"
                    >
                      Quitar Todas
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {STREET_LENDERS.map((lender) => (
                      <button
                        key={lender.id}
                        type="button"
                        onClick={() => {
                          playSuccess();
                          patch((d) => {
                            const targetSb = ensureSandboxState(d);
                            targetSb.streetLoans.push({
                              id: `loan_test_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                              creditorName: lender.name,
                              creditorLabel: lender.label,
                              principal: 10000,
                              monthlyInterestRate: lender.monthlyRate,
                              monthsOverdue: 0,
                              createdRound: targetSb.roundNumber || 1,
                              lastPaidRound: targetSb.roundNumber || 1,
                              retaliationLevel: 0,
                            });
                          });
                        }}
                        className="px-2.5 py-1 rounded bg-[#2B1517] border border-red-700/50 text-red-200 cursor-pointer"
                      >
                        +$10 mil ({lender.name})
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={sb.streetLoans.length === 0}
                      onClick={() => patch((d) => {
                        ensureSandboxState(d).streetLoans.forEach((l) => { l.monthsOverdue += 2; });
                      })}
                      className="px-2.5 py-1 rounded bg-amber-950/60 border border-amber-600/45 text-amber-200 disabled:opacity-40 cursor-pointer"
                    >
                      +2 Rodadas Atraso
                    </button>
                  </div>
                </section>

                {/* X-9 & Hábitos */}
                <section className="rounded-lg border border-white/10 bg-[#17171E] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-[#D4AF37]">X-9 &amp; Infiltrado</h3>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          playSuccess();
                          patch((d) => { spawnMoleInvestigation(d); });
                        }}
                        className="px-2.5 py-1 rounded bg-[#991B1B] text-[#F4F1EA] font-semibold cursor-pointer"
                      >
                        Gerar X-9
                      </button>
                      <button
                        type="button"
                        onClick={() => patch((d) => {
                          const targetSb = ensureSandboxState(d);
                          targetSb.mole.active = false;
                          targetSb.mole.exposureRisk = 0;
                          targetSb.mole.suspects = [];
                        })}
                        className="px-2.5 py-1 rounded bg-[#22222C] text-[#E4E0D8] cursor-pointer"
                      >
                        Limpar
                      </button>
                    </div>
                  </div>
                  <label className="space-y-1 block">
                    <div className="flex justify-between">
                      <span className="text-[#A6A199]">Risco de Vazamento</span>
                      <span className="font-mono-num text-red-300 font-bold">
                        {sb.mole.exposureRisk}/100
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={sb.mole.exposureRisk}
                      onChange={(e) => patch((d) => {
                        ensureSandboxState(d).mole.exposureRisk = Number(e.target.value);
                      })}
                      className="w-full accent-[#991B1B]"
                    />
                  </label>
                </section>

                {/* Hábitos & Vícios */}
                <section className="md:col-span-2 rounded-lg border border-white/10 bg-[#17171E] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-[#D4AF37]">Hábitos &amp; Vícios (0–100)</h3>
                    <button
                      type="button"
                      onClick={() => patch((d) => {
                        const targetSb = ensureSandboxState(d);
                        targetSb.habits.alcool.level = 0;
                        targetSb.habits.jogatina.level = 0;
                        targetSb.habits.festas.level = 0;
                      })}
                      className="px-2.5 py-1 rounded bg-emerald-900/60 text-emerald-200 cursor-pointer"
                    >
                      Zerar Vícios
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {(['alcool', 'jogatina', 'festas'] as HabitId[]).map((hid) => (
                      <label key={hid} className="space-y-1 block">
                        <div className="flex justify-between">
                          <span className="text-[#E4E0D8]">{habitLabels[hid]}</span>
                          <span className="font-mono-num text-[#D4AF37] font-bold">
                            {sb.habits[hid].level}/100
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={sb.habits[hid].level}
                          onChange={(e) => patch((d) => {
                            ensureSandboxState(d).habits[hid].level = Number(e.target.value);
                          })}
                          className="w-full accent-[#D4AF37]"
                        />
                      </label>
                    ))}
                  </div>
                </section>
              </div>
            );
          })()}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-white/10 bg-[#14141A] flex items-center justify-between gap-3">
          <span className="text-[11px] text-[#9C978E]">
            Alterações salvas automaticamente no slot isolado de RPG TESTE (seu jogo normal permanece intacto).
          </span>
          <button
            type="button"
            data-testid="close-test-editor-btn"
            onClick={() => {
              playUiClick();
              onClose();
            }}
            className="px-4 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] text-[#09090B] text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            Aplicar e Voltar ao Jogo
          </button>
        </div>
      </div>
    </div>
  );
};
