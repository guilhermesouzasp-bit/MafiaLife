import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  Crown,
  Database,
  Gamepad2,
  ScrollText,
  Search,
  ShieldAlert,
  Skull,
  X,
} from 'lucide-react';
import {
  DOCTOR_PROFILES,
  GIFT_CATALOG,
  INITIAL_ORGANIZATIONS,
  JOBS_CATALOG,
  KILL_METHODS,
  LAWYER_OPTIONS,
  MAFIA_RANKS,
  PROPERTY_CATALOG,
  PSYCHOLOGIST_PROFILES,
  RANK_REQUIREMENTS,
  UNIVERSITY_COURSES,
  VEHICLE_CATALOG,
  getOrgRankLabel,
} from '../game/constants';
import {
  IMPRISONMENT_HAPPINESS_PENALTY,
  formatCurrency,
} from '../game/engine';
import { getAllDecisionEventsCatalog } from '../game/events';
import { EXCLUSIVE_GAME_MAPS } from '../game/mapShapes';
import { playUiClick } from '../game/sound';
import { EventEffects, GameState } from '../game/types';

interface DevManualModalProps {
  state: GameState;
  onClose: () => void;
}

type ManualTab = 'regras' | 'mafia' | 'catalogos' | 'eventos';

function formatEffectsSummary(effects?: EventEffects): string {
  if (!effects) return 'Sem alterações numéricas diretas';
  const parts: string[] = [];
  if (effects.cash) parts.push(`Caixa ${effects.cash > 0 ? '+' : ''}${formatCurrency(effects.cash)}`);
  if (effects.bankBalance) parts.push(`Banco ${effects.bankBalance > 0 ? '+' : ''}${formatCurrency(effects.bankBalance)}`);
  if (effects.saude) parts.push(`Saúde ${effects.saude > 0 ? '+' : ''}${effects.saude}`);
  if (effects.felicidade) parts.push(`Felicidade ${effects.felicidade > 0 ? '+' : ''}${effects.felicidade}`);
  if (effects.inteligencia) parts.push(`Inteligência ${effects.inteligencia > 0 ? '+' : ''}${effects.inteligencia}`);
  if (effects.reputacao) parts.push(`Reputação ${effects.reputacao > 0 ? '+' : ''}${effects.reputacao}`);
  if (effects.lealdade) parts.push(`Lealdade ${effects.lealdade > 0 ? '+' : ''}${effects.lealdade}`);
  if (effects.suspicion) parts.push(`Suspeita ${effects.suspicion > 0 ? '+' : ''}${effects.suspicion}`);
  if (effects.prisonDays) parts.push(`Prisão ${effects.prisonDays} dias (-${IMPRISONMENT_HAPPINESS_PENALTY} Felicidade)`);
  if (effects.expelOrg) parts.push('EXPULSÃO DA FAMÍLIA');
  if (effects.deathChance) parts.push(`Risco de Morte ${Math.round(effects.deathChance * 100)}%`);
  if (effects.relationshipDelta) parts.push(`Relação ${effects.relationshipDelta > 0 ? '+' : ''}${effects.relationshipDelta}`);
  if (effects.trustDelta) parts.push(`Confiança ${effects.trustDelta > 0 ? '+' : ''}${effects.trustDelta}`);
  if (effects.orgRepDelta) parts.push(`Reputação na Família +${effects.orgRepDelta.amount}`);
  if (effects.fatherOrgRepDelta) parts.push(`Reputação na Família do Pai +${effects.fatherOrgRepDelta}`);
  if (effects.addCharge) parts.push(`Processo: ${effects.addCharge}`);
  if (effects.stealVehicle) parts.push('Perde 1 Veículo');
  return parts.length > 0 ? parts.join(' · ') : 'Efeito narrativo / contextual';
}

export const DevManualModal: React.FC<DevManualModalProps> = ({ state, onClose }) => {
  const [tab, setTab] = useState<ManualTab>('regras');
  const [eventQuery, setEventQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('ALL');

  const allDecisionEvents = useMemo(() => getAllDecisionEventsCatalog(state), [state]);

  const stageOptions = useMemo(() => {
    const unique = Array.from(new Set(allDecisionEvents.map((item) => item.stageLabel)));
    return unique.sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [allDecisionEvents]);

  const filteredEvents = useMemo(() => {
    const q = eventQuery.trim().toLowerCase();
    return allDecisionEvents.filter((entry) => {
      if (stageFilter !== 'ALL' && entry.stageLabel !== stageFilter) return false;
      if (!q) return true;
      const ev = entry.event;
      return (
        ev.title.toLowerCase().includes(q) ||
        ev.narrative.toLowerCase().includes(q) ||
        entry.templateKey.toLowerCase().includes(q) ||
        entry.stageLabel.toLowerCase().includes(q) ||
        ev.choices.some(
          (c) =>
            c.label.toLowerCase().includes(q) ||
            c.outcomeText.toLowerCase().includes(q)
        )
      );
    });
  }, [allDecisionEvents, eventQuery, stageFilter]);

  const modal = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dev-manual-title"
      data-testid="dev-manual-modal"
      className="fixed inset-0 z-[95] bg-black/88 flex items-center justify-center p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] rounded-2xl border border-[#D4AF37]/55 bg-[#0F1015] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 border-b border-white/10 bg-[#17140E] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen className="w-5 h-5 text-[#D4AF37] shrink-0" />
            <div className="min-w-0">
              <h2
                id="dev-manual-title"
                className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] leading-tight break-words"
              >
                Manual Completo do Jogo
              </h2>
              <p className="text-[11px] text-[#C5B996] break-words">
                Mecânicas, fórmulas, catálogos e todos os {allDecisionEvents.length} eventos de decisão
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar Manual"
            className="p-2 rounded-lg border border-white/12 bg-[#1B1B22] hover:bg-[#252530] text-[#E4E0D8] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="shrink-0 px-3 sm:px-5 py-2 border-b border-white/10 bg-[#14141B] flex items-center gap-1.5 overflow-x-auto">
          {[
            { id: 'regras' as ManualTab, label: 'Regras & Sistemas', icon: ShieldAlert },
            { id: 'mafia' as ManualTab, label: 'Máfia & Execuções', icon: Crown },
            { id: 'catalogos' as ManualTab, label: 'Catálogos & Mini-Games', icon: Database },
            { id: 'eventos' as ManualTab, label: `Eventos de Decisão (${allDecisionEvents.length})`, icon: ScrollText },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`manual-tab-${item.id}`}
                onClick={() => {
                  playUiClick();
                  setTab(item.id);
                }}
                className={`flex-1 min-w-fit inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#D4AF37] text-[#09090B]'
                    : 'bg-[#1B1B24] text-[#C5C0B8] hover:text-[#F4F1EA]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5 text-xs text-[#D6D2CA]">
          {/* TAB 1: REGRAS & SISTEMAS */}
          {tab === 'regras' && (
            <div className="space-y-4">
              <section className="rounded-xl border border-white/10 bg-[#16161E] p-4 space-y-2.5">
                <h3 className="font-display text-sm font-bold text-[#D4AF37]">
                  1. Origens Adultas, Rodadas &amp; Modo Sandbox
                </h3>
                <ul className="space-y-1.5 list-disc pl-4 leading-relaxed">
                  <li><strong>Tick mensal (Rodada):</strong> Cada avanço no botão principal progride <strong>1 mês / 1 rodada</strong> (12 rodadas = 1 ano de vida).</li>
                  <li><strong>3 Origens Adultas (20 a 32 anos):</strong> <strong>Civil (Do Zero)</strong>, <strong>Associado de Rua</strong> ou <strong>Herdeiro de Família Mafiosa</strong> — todas com acesso imediato a Finanças, Negócios, Patrimônio, Loja, Família e Jurídico.</li>
                  <li><strong>Agiota &amp; Segurança Pessoal:</strong> Dívidas de rua sem exigência de renda com juros mensais pesados e cobrança violenta; 5 níveis de segurança pessoal (de 0% a 84% de proteção) para reduzir danos.</li>
                  <li><strong>Investigação Interna &amp; X-9:</strong> Dentro de uma Família, surgem suspeitas de infiltrado. Investigue pistas, interrogue, expulse ou elimine antes que o risco de vazamento chegue a 100%.</li>
                  <li><strong>Diplomacia, Guerras &amp; Gangue Própria:</strong> Independentes podem fundar e evoluir uma gangue de rua; membros de Família negociam tréguas, alianças e guerras contra rivais.</li>
                  <li><strong>Prisão Expandida &amp; Vícios:</strong> Facções de pátio, contrabando, visitas, ordens da cela, além de hábitos (álcool, jogatina e festas) com dependência e reabilitação.</li>
                  <li><strong>Testamento &amp; Sucessão:</strong> Ao morrer, escolha um filho vivo para herdar patrimônio, respeito dinástico e dívidas de rua pendentes.</li>
                </ul>
              </section>

              <section className="rounded-xl border border-white/10 bg-[#16161E] p-4 space-y-2.5">
                <h3 className="font-display text-sm font-bold text-[#D4AF37]">
                  2. Atributos, Desgaste de Atividades e Saúde
                </h3>
                <ul className="space-y-1.5 list-disc pl-4 leading-relaxed">
                  <li><strong>4 Atributos Principais:</strong> Saúde, Felicidade, Inteligência e Reputação (unificada com Lealdade). Expressões faciais mudam dinamicamente conforme Saúde e Felicidade.</li>
                  <li><strong>Decaimento por Inatividade:</strong> Felicidade cai com mais facilidade sem lazer; demais atributos caem após meses consecutivos sem atividades correspondentes.</li>
                  <li><strong>Desgaste Mensal (sem limite rígido):</strong> Atividades podem ser repetidas livremente na rodada, mas sofrem rendimento decrescente (100% → 70% → 45% → 25% → 10% → 0%) até virar o mês.</li>
                  <li><strong>Amizades:</strong> Ficar meses seguidos sem interagir com amigos reduz a relação progressivamente até o rompimento da amizade.</li>
                  <li><strong>Saúde &amp; Especialistas:</strong> Escolha médicos e psicólogos no menu <strong>Bem-estar</strong>, cada um com atributo de <strong>Eficácia (%)</strong>.</li>
                </ul>
              </section>

              <section className="rounded-xl border border-white/10 bg-[#16161E] p-4 space-y-2.5">
                <h3 className="font-display text-sm font-bold text-[#D4AF37]">
                  3. Sistema Jurídico, Prisão &amp; Influência Política
                </h3>
                <ul className="space-y-1.5 list-disc pl-4 leading-relaxed">
                  <li><strong>Choque de Prisão:</strong> Sempre que o personagem é preso (flagrante, condenação, mandado, rendição ou atentado fracassado), perde automaticamente <strong>-{IMPRISONMENT_HAPPINESS_PENALTY} pontos de Felicidade</strong>. Crimes hediondos são inafiançáveis e podem chegar a prisão perpétua.</li>
                  <li><strong>Advogados:</strong> Cobrança mensal real de honorários, com defesa máxima de até 30% em julgamentos e condicional.</li>
                  <li><strong>Contatos Políticos:</strong> Delegado Seccional (reduz suspeita passiva a partir de 40% e abafa inquérito), Juiz Criminal (bônus em julgamentos e condicional) e Deputado Estadual (blindagem fiscal). Todos possuem ficha de personagem completa.</li>
                  <li><strong>Mapas Exclusivos ({EXCLUSIVE_GAME_MAPS.length}):</strong> {EXCLUSIVE_GAME_MAPS.map((m) => `${m.cityName} (${m.code})`).join(', ')}.</li>
                </ul>
              </section>
            </div>
          )}

          {/* TAB 2: MÁFIA & EXECUÇÕES */}
          {tab === 'mafia' && (
            <div className="space-y-4">
              <section className="rounded-xl border border-white/10 bg-[#16161E] p-4 space-y-2.5">
                <h3 className="font-display text-sm font-bold text-[#D4AF37]">
                  Famílias Italianas &amp; Hierarquia Padronizada
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {INITIAL_ORGANIZATIONS.map((org) => (
                    <div key={org.id} className="rounded-lg border border-white/10 bg-[#121218] p-3 space-y-1">
                      <div className="font-bold text-[#F4F1EA]">{org.name}</div>
                      <div className="text-[11px] text-[#D4AF37]">Don: {org.leader}</div>
                      <div className="text-[11px] text-[#9C978E]">{org.specialty}</div>
                    </div>
                  ))}
                </div>

                <div className="pt-2 overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead>
                      <tr className="border-b border-white/10 text-[#D4AF37]">
                        <th className="py-1.5 pr-3">Cargo</th>
                        <th className="py-1.5 pr-3">Meses Mínimos</th>
                        <th className="py-1.5 pr-3">Reputação</th>
                        <th className="py-1.5 pr-3">Notoriedade</th>
                        <th className="py-1.5">Missões</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/6">
                      {MAFIA_RANKS.map((rank) => {
                        const req = RANK_REQUIREMENTS[rank];
                        return (
                          <tr key={rank}>
                            <td className="py-1.5 pr-3 font-semibold text-[#F4F1EA]">{getOrgRankLabel(rank, 'belladonna')}</td>
                            <td className="py-1.5 pr-3 font-mono-num">{req.minMonthsInOrg} meses</td>
                            <td className="py-1.5 pr-3 font-mono-num">{req.minReputacao}</td>
                            <td className="py-1.5 pr-3 font-mono-num">{req.minNotoriety}</td>
                            <td className="py-1.5 font-mono-num">{req.minMissions}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <p className="text-[11px] text-[#9C978E]">
                  * Quando o pai pertence a uma família, o jogador só pode conquistar reputação junto à família do pai antes de ingressar.
                </p>
              </section>

              <section className="rounded-xl border border-red-900/50 bg-[#1B1114] p-4 space-y-2.5">
                <h3 className="font-display text-sm font-bold text-red-300 inline-flex items-center gap-1.5">
                  <Skull className="w-4 h-4 text-red-400" />
                  Risco Extremo de Eliminação Interna &amp; Métodos de Execução
                </h3>
                <p className="text-xs text-red-100/90 leading-relaxed">
                  Apagar um membro da própria família na Pirâmide possui chance base drasticamente reduzida (14% contra o Don, 20% Consigliere, 24% Subchefe, 30% Caporegime, 36% demais). Mesmo em caso de sucesso, há risco de suspeita interna (25%–45%). Em caso de falha: ferimentos graves (-28 a -45 Saúde), perda severa de Reputação, risco letal imediato de 18%–68%, expulsão como traidor ou prisão em flagrante (-50 Felicidade).
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {KILL_METHODS.map((m) => (
                    <div key={m.id} className="rounded-lg border border-white/10 bg-[#131015] p-2.5 space-y-0.5">
                      <div className="flex items-center justify-between gap-2 font-bold text-[#F4F1EA]">
                        <span>{m.label}</span>
                        <span className="font-mono-num text-[10px] text-[#D4AF37]">
                          {m.cost > 0 ? formatCurrency(m.cost) : 'Grátis'} · {m.stealthLabel}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#A8A39B]">{m.shortDesc}</p>
                      <div className="text-[10px] font-mono-num text-[#8E8A82]">
                        Chance {m.successModifier >= 0 ? '+' : ''}{Math.round(m.successModifier * 100)}% · Suspeita {m.suspicionModifier >= 0 ? '+' : ''}{m.suspicionModifier} · Retaliação {m.retaliationModifier >= 0 ? '+' : ''}{Math.round(m.retaliationModifier * 100)}% · Escala: {m.scaleStat}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* TAB 3: CATÁLOGOS & MINI-GAMES */}
          {tab === 'catalogos' && (
            <div className="space-y-4">
              <section className="rounded-xl border border-white/10 bg-[#16161E] p-4 space-y-2.5">
                <h3 className="font-display text-sm font-bold text-[#D4AF37] inline-flex items-center gap-1.5">
                  <Gamepad2 className="w-4 h-4" />
                  Mini-Games Interativos (Sem Modo Automático)
                </h3>
                <ul className="space-y-1.5 list-disc pl-4 leading-relaxed">
                  <li><strong>Invasão a Cofre Privado:</strong> Dial giratório com áudio de estetoscópio (barra sem texto de dica), encaixe apenas no pico dourado exato (distância 0), cronômetro estrito de <strong>6 segundos</strong> com prisão em flagrante se zerar e botão para fugir/sair antes.</li>
                  <li><strong>Batedor de Carteiras:</strong> Visão em 1ª pessoa focada no bolso traseiro da calça do NPC; conduza a mão sem encostar nas bordas nem ser visto quando o alvo olhar para trás.</li>
                  <li><strong>Luta de Boxe (1ª Pessoa):</strong> Visão em 1ª pessoa frente a frente com o oponente modelado; luvas em primeiro plano para Jab, Direto, Gancho e Guarda com leitura de golpes telegrafados.</li>
                  <li><strong>Fuga Noturna 2D (Missão de Carro):</strong> Perseguição noturna de alta qualidade em 3 faixas com viaturas, bloqueios, tráfego civil, nitro/turbo, maletas e bônus de quase-colisão.</li>
                  <li><strong>Demais Mini-Games:</strong> Academia (Supino), Leitura de Livros, Dados Clandestinos, Desvio de Carga, Oficina/Refeitório/Fuga da Prisão e operações de cada cargo da Máfia.</li>
                </ul>
              </section>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <section className="rounded-xl border border-white/10 bg-[#16161E] p-3.5 space-y-2">
                  <h4 className="font-bold text-[#D4AF37]">Imóveis ({PROPERTY_CATALOG.length})</h4>
                  <div className="space-y-1 text-[11px]">
                    {PROPERTY_CATALOG.map((p) => (
                      <div key={p.variantId} className="flex justify-between gap-2">
                        <span className="break-words">{p.name} ({p.garageCapacity} {p.garageCapacity === 1 ? 'vaga' : 'vagas'})</span>
                        <span className="font-mono-num text-[#D4AF37] shrink-0">{formatCurrency(p.value)}</span>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-xl border border-white/10 bg-[#16161E] p-3.5 space-y-2">
                  <h4 className="font-bold text-[#D4AF37]">Veículos ({VEHICLE_CATALOG.length})</h4>
                  <div className="space-y-1 text-[11px] max-h-48 overflow-y-auto pr-1">
                    {VEHICLE_CATALOG.map((v) => (
                      <div key={v.variantId} className="flex justify-between gap-2">
                        <span className="break-words">{v.name} ({v.yearBuilt})</span>
                        <span className="font-mono-num text-[#D4AF37] shrink-0">{formatCurrency(v.value)}</span>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-xl border border-white/10 bg-[#16161E] p-3.5 space-y-2">
                  <h4 className="font-bold text-[#D4AF37]">
                    Saúde &amp; Bem-estar ({DOCTOR_PROFILES.length} Médicos · {PSYCHOLOGIST_PROFILES.length} Psicólogos)
                  </h4>
                  <div className="space-y-1 text-[11px] max-h-48 overflow-y-auto pr-1">
                    {DOCTOR_PROFILES.map((d) => (
                      <div key={d.id} className="flex justify-between gap-2">
                        <span className="break-words">{d.name} ({d.specialtyLabel})</span>
                        <span className="font-mono-num text-emerald-400 shrink-0">{d.efficacy}% eficácia</span>
                      </div>
                    ))}
                    {PSYCHOLOGIST_PROFILES.map((ps) => (
                      <div key={ps.id} className="flex justify-between gap-2">
                        <span className="break-words">{ps.name} (Psicólogo)</span>
                        <span className="font-mono-num text-sky-400 shrink-0">{ps.efficacy}% eficácia</span>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-xl border border-white/10 bg-[#16161E] p-3.5 space-y-2">
                  <h4 className="font-bold text-[#D4AF37]">
                    Presentes ({GIFT_CATALOG.length}) · Cursos ({UNIVERSITY_COURSES.length}) · Carreiras ({JOBS_CATALOG.length}) · Advogados ({Object.keys(LAWYER_OPTIONS).length})
                  </h4>
                  <div className="space-y-1 text-[11px] max-h-48 overflow-y-auto pr-1">
                    {GIFT_CATALOG.map((g) => (
                      <div key={g.id} className="flex justify-between gap-2">
                        <span className="break-words">{g.name}</span>
                        <span className="font-mono-num text-[#D4AF37] shrink-0">{formatCurrency(g.price)}</span>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* TAB 4: TODOS OS EVENTOS DE DECISÃO */}
          {tab === 'eventos' && (
            <div className="space-y-3.5">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-[#9C978E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    data-testid="manual-events-search"
                    value={eventQuery}
                    onChange={(e) => setEventQuery(e.target.value)}
                    placeholder="Buscar evento por título, texto, escolha ou ID..."
                    className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#16161E] border border-white/12 text-xs text-[#F4F1EA] placeholder:text-[#7F7A72]"
                  />
                </div>
                <select
                  data-testid="manual-events-stage-filter"
                  value={stageFilter}
                  onChange={(e) => setStageFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#16161E] border border-white/12 text-xs text-[#F4F1EA]"
                >
                  <option value="ALL">Todas as fases ({allDecisionEvents.length})</option>
                  {stageOptions.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="text-[11px] text-[#9C978E] font-mono-num">
                Exibindo <strong className="text-[#D4AF37]">{filteredEvents.length}</strong> de {allDecisionEvents.length} eventos de decisão registrados no motor do jogo.
              </div>

              <div data-testid="manual-events-list" className="space-y-3">
                {filteredEvents.map((entry, idx) => {
                  const ev = entry.event;
                  return (
                    <article
                      key={entry.templateKey}
                      data-testid={`manual-event-card-${entry.templateKey}`}
                      className="rounded-xl border border-white/10 bg-[#15151D] p-3.5 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded bg-white/8 text-[#9C978E]">
                            #{idx + 1}
                          </span>
                          <h4 className="font-display text-sm font-bold text-[#F4F1EA] leading-tight">
                            {ev.title}
                          </h4>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono-num">
                          <span className="px-2 py-0.5 rounded bg-[#D4AF37]/15 text-[#D4AF37] border border-[#D4AF37]/30">
                            {entry.stageLabel}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white/8 text-[#C5C0B8] uppercase">
                            {ev.category}
                          </span>
                          <span className="text-[#7F7A72]">{entry.templateKey}</span>
                        </div>
                      </div>

                      <p className="text-xs text-[#C5C0B8] leading-relaxed">{ev.narrative}</p>

                      <div className="space-y-1.5 pt-1 border-t border-white/8">
                        {ev.choices.map((ch) => (
                          <div
                            key={ch.id}
                            className="rounded-lg bg-[#101016] border border-white/6 px-3 py-2 space-y-1"
                          >
                            <div className="font-semibold text-[#F4F1EA]">{ch.label}</div>
                            <div className="text-[11px] text-emerald-300/90 font-mono-num">
                              Efeito: {formatEffectsSummary(ch.effects)}
                            </div>
                            {ch.failChance && ch.failChance > 0 && (
                              <div className="text-[11px] text-red-300/90 font-mono-num">
                                Falha ({Math.round(ch.failChance * 100)}%): {formatEffectsSummary(ch.failEffects)}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
};
