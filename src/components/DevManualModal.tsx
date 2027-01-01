import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  Car,
  Crown,
  Database,
  Gamepad2,
  MapPin,
  Scale,
  ScrollText,
  Search,
  Shield,
  ShieldAlert,
  Skull,
  Swords,
  X,
} from 'lucide-react';
import {
  DOCTOR_PROFILES,
  GIFT_CATALOG,
  INITIAL_ORGANIZATIONS,
  KILL_METHODS,
  MAFIA_RANKS,
  MAFIA_TRIBUTE_RATE,
  PROPERTY_CATALOG,
  PSYCHOLOGIST_PROFILES,
  RANK_OPERATION_PROFILE,
  RANK_REQUIREMENTS,
  TERRITORY_MIN_RANK,
  VEHICLE_CATALOG,
  getOrgRankLabel,
} from '../game/constants';
import { IMPRISONMENT_HAPPINESS_PENALTY, formatCurrency } from '../game/engine';
import { getAllDecisionEventsCatalog } from '../game/events';
import {
  BOXING_OPPONENTS,
  DOCUMENT_FRAUD_DURATION_SEC,
  FAMILY_CRIME_TRIBUTE_RATE,
  PETTY_CRIME_CONFIGS,
  SAFE_CRACK_DURATION_SEC,
  SAFE_CRACK_PIN_BONUS_SEC,
  computeCrimePayout,
} from '../game/minigames';
import { NEW_NORT_DISTRICTS } from '../game/newNortMapData';
import { PRISON_FACTIONS } from '../game/sandbox';
import { playUiClick } from '../game/sound';
import { UpdateLogsPanel } from './UpdateLogsPanel';
import { EventEffects, GameState } from '../game/types';
import { CAR_THEFT_TARGETS } from './minigames/CarTheftModal';

interface DevManualModalProps {
  state: GameState;
  onClose: () => void;
}

type ManualTab = 'regras' | 'mafia' | 'catalogos' | 'eventos' | 'logs';

const ACTIVE_CRIMES_ORDERED = [
  {
    name: PETTY_CRIME_CONFIGS.furto.label,
    reward: '$1.000–$10.000 por rodada de proteção',
    risk: PETTY_CRIME_CONFIGS.furto.riskLabel,
    repGain: `+${PETTY_CRIME_CONFIGS.furto.orgRepGain} Reputação`,
    summary: 'Liberada só a partir de Soldado. Escolha o comércio, defina primeiro o valor entre $1.000 e $10.000 e depois converse, ameace ou agrida até a dona ou o dono aceitar a proteção recorrente. O comércio que aceita fica fixado na Extorsão, com barra de tensão no gerenciamento; tensão alta pode quebrar o acordo, deixar pagamento em atraso e gerar denúncia à polícia, com processo e perda de reputação. No gerenciamento, Cancelar e Aplicar dividem o mesmo botão clicado.',
  },
  {
    name: PETTY_CRIME_CONFIGS.fraude.label,
    reward: `${formatCurrency(computeCrimePayout(PETTY_CRIME_CONFIGS.fraude.reward, PETTY_CRIME_CONFIGS.fraude.minMult, FAMILY_CRIME_TRIBUTE_RATE).netProfit)}–${formatCurrency(computeCrimePayout(PETTY_CRIME_CONFIGS.fraude.reward, PETTY_CRIME_CONFIGS.fraude.maxMult, FAMILY_CRIME_TRIBUTE_RATE).netProfit)}`,
    risk: PETTY_CRIME_CONFIGS.fraude.riskLabel,
    repGain: `+${PETTY_CRIME_CONFIGS.fraude.orgRepGain} Reputação`,
    summary: `Prazo inicial de ${DOCUMENT_FRAUD_DURATION_SEC} segundos (+2 segundos por acerto) para conferir protocolos e carimbar.`,
  },
  {
    name: PETTY_CRIME_CONFIGS.roubo_carro.label,
    reward: `${formatCurrency(computeCrimePayout(Math.min(...CAR_THEFT_TARGETS.map((c) => c.baseReward)), PETTY_CRIME_CONFIGS.roubo_carro.minMult, FAMILY_CRIME_TRIBUTE_RATE).netProfit)}–${formatCurrency(computeCrimePayout(Math.max(...CAR_THEFT_TARGETS.map((c) => c.baseReward)), PETTY_CRIME_CONFIGS.roubo_carro.maxMult, FAMILY_CRIME_TRIBUTE_RATE).netProfit)}`,
    risk: PETTY_CRIME_CONFIGS.roubo_carro.riskLabel,
    repGain: `+${PETTY_CRIME_CONFIGS.roubo_carro.orgRepGain} Reputação`,
    summary: 'Escolha do veículo por imagem real e painel de fios coloridos embaralhados.',
  },
  {
    name: PETTY_CRIME_CONFIGS.contrabando.label,
    reward: `${formatCurrency(computeCrimePayout(PETTY_CRIME_CONFIGS.contrabando.reward, PETTY_CRIME_CONFIGS.contrabando.minMult, FAMILY_CRIME_TRIBUTE_RATE).netProfit)}–${formatCurrency(computeCrimePayout(PETTY_CRIME_CONFIGS.contrabando.reward, PETTY_CRIME_CONFIGS.contrabando.maxMult, FAMILY_CRIME_TRIBUTE_RATE).netProfit)}`,
    risk: PETTY_CRIME_CONFIGS.contrabando.riskLabel,
    repGain: `+${PETTY_CRIME_CONFIGS.contrabando.orgRepGain} Reputação`,
    summary: 'Negociação tensa de carga clandestina com balança e limite de risco. Há 5% de chance de a polícia interceptar a negociação e prender você em flagrante.',
  },
  {
    name: PETTY_CRIME_CONFIGS.assalto.label,
    reward: `${formatCurrency(computeCrimePayout(PETTY_CRIME_CONFIGS.assalto.reward, PETTY_CRIME_CONFIGS.assalto.minMult, FAMILY_CRIME_TRIBUTE_RATE).netProfit)}–${formatCurrency(computeCrimePayout(PETTY_CRIME_CONFIGS.assalto.reward, PETTY_CRIME_CONFIGS.assalto.maxMult, FAMILY_CRIME_TRIBUTE_RATE).netProfit)}`,
    risk: PETTY_CRIME_CONFIGS.assalto.riskLabel,
    repGain: `+${PETTY_CRIME_CONFIGS.assalto.orgRepGain} Reputação`,
    summary: `Liberada só a partir de Soldado. Dial com estetoscópio, ${SAFE_CRACK_DURATION_SEC} segundos iniciais (+${SAFE_CRACK_PIN_BONUS_SEC} segundos por trava). Se o tempo zerar, prisão em flagrante e julgamento; fugir faltando pouco tempo deixa provas e abre processo.`,
  },
];

const OBSOLETE_STAGE_PATTERN =
  /bebê|infância|adolescência|pai mafioso|família civil|estudante|com emprego/i;
const OBSOLETE_EVENT_ID_PATTERN =
  /^(bebe_|inf_|ado_|escola_|universidade_|carreira_|emprego_|faculdade_|aniversario_17|proc_tpl_(bebe_|crianca_|preadol_|adol_|civil_carreira|civil_job_))/i;

function formatEffectsSummary(effects?: EventEffects): string {
  if (!effects) return 'Sem alterações numéricas diretas';
  const parts: string[] = [];
  if (effects.cash) {
    parts.push(`Caixa ${effects.cash > 0 ? '+' : ''}${formatCurrency(effects.cash)}`);
  }
  if (effects.bankBalance) {
    parts.push(`Banco ${effects.bankBalance > 0 ? '+' : ''}${formatCurrency(effects.bankBalance)}`);
  }
  if (effects.saude) parts.push(`Saúde ${effects.saude > 0 ? '+' : ''}${effects.saude}`);
  if (effects.felicidade) {
    parts.push(`Felicidade ${effects.felicidade > 0 ? '+' : ''}${effects.felicidade}`);
  }
  if (effects.inteligencia) {
    parts.push(`Inteligência ${effects.inteligencia > 0 ? '+' : ''}${effects.inteligencia}`);
  }
  if (effects.reputacao) {
    parts.push(`Reputação ${effects.reputacao > 0 ? '+' : ''}${effects.reputacao}`);
  }
  if (effects.lealdade) {
    parts.push(`Lealdade ${effects.lealdade > 0 ? '+' : ''}${effects.lealdade}`);
  }
  if (effects.suspicion) {
    parts.push(`Suspeita ${effects.suspicion > 0 ? '+' : ''}${effects.suspicion}`);
  }
  if (effects.prisonDays) {
    const rounds = Math.max(1, Math.round(effects.prisonDays / 30));
    parts.push(
      `Prisão ${rounds} ${rounds === 1 ? 'rodada' : 'rodadas'} (-${IMPRISONMENT_HAPPINESS_PENALTY} Felicidade)`
    );
  }
  if (effects.expelOrg) parts.push('Retaliação Interna (-15 Reputação)');
  if (effects.deathChance) parts.push(`Risco de Morte ${Math.round(effects.deathChance * 100)}%`);
  if (effects.relationshipDelta) {
    parts.push(`Relação ${effects.relationshipDelta > 0 ? '+' : ''}${effects.relationshipDelta}`);
  }
  if (effects.trustDelta) {
    parts.push(`Confiança ${effects.trustDelta > 0 ? '+' : ''}${effects.trustDelta}`);
  }
  if (effects.orgRepDelta) parts.push(`Reputação na Família +${effects.orgRepDelta.amount}`);
  if (effects.addCharge) parts.push(`Processo: ${effects.addCharge}`);
  if (effects.stealVehicle) parts.push('Perde 1 Veículo');
  return parts.length > 0 ? parts.join(' · ') : 'Efeito narrativo ou contextual';
}

function cleanDonName(leader: string): string {
  return leader.replace(/^Don\s+/i, '').trim();
}

function formatStageLabelAsRounds(stageLabel: string, minAge?: number, maxAge?: number): string {
  // Replace explicit age references (e.g., "18–25 anos", "30+ anos") with rodada numbers
  if (typeof minAge === 'number' && typeof maxAge === 'number') {
    const startRound = Math.max(1, minAge - 17);
    const endRound = Math.max(startRound, maxAge - 17);
    const base = stageLabel.replace(/\s*\([^)]*anos?[^)]*\)/gi, '').trim();
    return `${base} · Rodadas ${startRound}–${endRound}`;
  }
  if (typeof minAge === 'number' && minAge >= 18) {
    const startRound = Math.max(1, minAge - 17);
    const base = stageLabel.replace(/\s*\([^)]*anos?[^)]*\)/gi, '').trim();
    return `${base} · A partir da rodada ${startRound}`;
  }
  return stageLabel
    .replace(/(\d+)\s*[–-]\s*(\d+)\s*anos?/gi, (_, a, b) => {
      const r1 = Math.max(1, Number(a) - 17);
      const r2 = Math.max(r1, Number(b) - 17);
      return `Rodadas ${r1}–${r2}`;
    })
    .replace(/(\d+)\+?\s*anos?/gi, (_, a) => `A partir da rodada ${Math.max(1, Number(a) - 17)}`);
}

export const DevManualModal: React.FC<DevManualModalProps> = ({ state, onClose }) => {
  const [tab, setTab] = useState<ManualTab>('regras');
  const [eventQuery, setEventQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('ALL');

  // Filter out removed baby/childhood/adolescence/school/university/career events
  const activeDecisionEvents = useMemo(() => {
    const all = getAllDecisionEventsCatalog(state);
    return all
      .filter((entry) => {
        if (OBSOLETE_STAGE_PATTERN.test(entry.stageLabel)) return false;
        if (OBSOLETE_EVENT_ID_PATTERN.test(entry.templateKey)) return false;
        if (entry.event.maxAge !== undefined && entry.event.maxAge < 18) return false;
        return true;
      })
      .map((entry) => ({
        ...entry,
        roundStageLabel: formatStageLabelAsRounds(
          entry.stageLabel,
          entry.event.minAge,
          entry.event.maxAge
        ),
      }));
  }, [state]);

  const stageOptions = useMemo(() => {
    const unique = Array.from(new Set(activeDecisionEvents.map((item) => item.roundStageLabel)));
    return unique.sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [activeDecisionEvents]);

  const filteredEvents = useMemo(() => {
    const q = eventQuery.trim().toLowerCase();
    return activeDecisionEvents.filter((entry) => {
      if (stageFilter !== 'ALL' && entry.roundStageLabel !== stageFilter) return false;
      if (!q) return true;
      const ev = entry.event;
      return (
        ev.title.toLowerCase().includes(q) ||
        ev.narrative.toLowerCase().includes(q) ||
        entry.templateKey.toLowerCase().includes(q) ||
        entry.roundStageLabel.toLowerCase().includes(q) ||
        ev.choices.some(
          (c) =>
            c.label.toLowerCase().includes(q) ||
            c.outcomeText.toLowerCase().includes(q)
        )
      );
    });
  }, [activeDecisionEvents, eventQuery, stageFilter]);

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
                Versão atual de New Nort · regras, distritos, mini-games, catálogos e {activeDecisionEvents.length} eventos ativos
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
            { id: 'regras' as ManualTab, label: 'Regras e Sistemas', icon: ShieldAlert },
            { id: 'mafia' as ManualTab, label: 'Máfia e Execuções', icon: Crown },
            { id: 'catalogos' as ManualTab, label: 'Catálogos e Mini-Games', icon: Database },
            { id: 'logs' as ManualTab, label: 'Logs', icon: ScrollText },
            {
              id: 'eventos' as ManualTab,
              label: `Eventos Ativos (${activeDecisionEvents.length})`,
              icon: ScrollText,
            },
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
          {/* TAB 1: REGRAS E SISTEMAS */}
          {tab === 'regras' && (
            <div className="space-y-4">
              <section className="rounded-xl border border-white/10 bg-[#16161E] p-4 space-y-2.5">
                <h3 className="font-display text-sm font-bold text-[#D4AF37]">
                  1. Início Solo e Rodadas
                </h3>
                <ul className="space-y-1.5 list-disc pl-4 leading-relaxed">
                  <li>
                    <strong>Avanço por rodada:</strong> Cada toque no botão principal avança{' '}
                    <strong>1 rodada</strong> em <strong>New Nort</strong>. Surge pelo menos um evento a cada rodada. Quando um evento de decisão ou
                    tela de morte surge na rodada, qualquer notificação ainda aberta é encerrada na hora. A notificação temporária também pode ser removida arrastando para o lado.
                  </li>
                  <li>
                    <strong>Família de sangue:</strong> Toda nova vida surge com pais, irmãos e avós
                    semelhantes ao personagem, com <strong>Saúde em 100</strong>, <strong>Felicidade de pelo menos 30</strong> e <strong>Inteligência de pelo menos 10</strong>,{' '}
                    <strong>Reputação em 0</strong> e <strong>Notoriedade em 0</strong>.
                  </li>
                  <li>
                    <strong>Cargo inicial único:</strong> Todo personagem começa diretamente como{' '}
                    <strong>Associado</strong> (Caixa $500), sem seleção de origem
                    de nascimento e sem patente de Cidadão.
                  </li>
                  <li>
                    <strong>Família definida pelo Distrito:</strong> Você não escolhe a família em uma
                    lista separada — o distrito inicial escolhido no mapa define automaticamente a família
                    à qual você pertence.
                  </li>
                  <li>
                    <strong>Tutorial reiniciado:</strong> Toda vez que você cria uma nova vida, o tutorial
                    interativo reinicia do passo 1.
                  </li>
                  <li>
                    <strong>Sistemas removidos:</strong> Faculdades, carreiras profissionais,
                    o empréstimo com agiota e todo o sistema de repercussões foram removidos do jogo.
                    O período escolar aparece somente na ficha do personagem menor de idade.
                    Também foram removidos a opção de abandonar a família e a opção de extraviar
                    dossiê do Jurídico.
                  </li>
                  <li>
                    <strong>Créditos de som:</strong> Sino de boxe: "Boxing Bell.wav" por Benboncan
                    (Freesound), licença Creative Commons Attribution 4.0. Sirene e porta de cela são gravações reais livres. Martelo do juiz: “Judge Hammer Courtroom”, de Moulaythami (Freesound), domínio público.
                  </li>
                  <li>
                    <strong>Diplomacia na Família:</strong> As outras famílias de New Nort ficam na Diplomacia, no menu Família.
                    A diplomacia entre famílias, as guerras de rua, a investigação interna e a segurança pessoal com
                    guarda-costas estão desativadas por enquanto.
                  </li>
                  <li>
                    <strong>Sucessão:</strong> Caso forme família e tenha filhos vivos durante a partida,
                    poderá escolher um herdeiro ao morrer para dar continuidade ao patrimônio.
                  </li>
                </ul>
              </section>

              <section className="rounded-xl border border-white/10 bg-[#16161E] p-4 space-y-2.5">
                <h3 className="font-display text-sm font-bold text-[#D4AF37] inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" />
                  <span>2. Mapa de New Nort e os 5 Distritos</span>
                </h3>
                <p className="text-xs text-[#C5C0B8] leading-relaxed">
                  New Nort é a única cidade do jogo: não existem outras cidades nem territórios
                  com nomes antigos. O mapa ocupa a área inteira do painel com balões interativos
                  para ações como <strong>Fazer Viagem</strong> (exibe animação de relógio indicando
                  o deslocamento entre distritos), <strong>Investir</strong> e{' '}
                  <strong>Fortificar</strong>. As guerras de rua e a diplomacia estão desativadas
                  por enquanto. Distritos ainda restritos para Associados ficam visíveis com
                  cadeado até liberar o cargo <strong>{TERRITORY_MIN_RANK}</strong>.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {NEW_NORT_DISTRICTS.map((dist) => (
                    <div
                      key={dist.id}
                      className="rounded-lg border border-white/10 bg-[#121218] p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-bold text-[#F4F1EA]">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: dist.color }}
                          />
                          <span>{dist.name}</span>
                        </span>
                        <span className="text-[11px] font-semibold text-[#D4AF37]">
                          {dist.ownerOrgName}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#A8A39B] leading-snug">
                        {dist.specialty}
                      </div>
                      <div className="text-[10px] text-[#8E8A82]">
                        Economia: {dist.economy} · Segurança: {dist.security}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-xl border border-white/10 bg-[#16161E] p-4 space-y-2.5">
                <h3 className="font-display text-sm font-bold text-[#D4AF37]">
                  3. Atributos e Relacionamentos
                </h3>
                <ul className="space-y-1.5 list-disc pl-4 leading-relaxed">
                  <li>
                    <strong>4 Atributos Principais:</strong> Saúde, Felicidade, Inteligência e Reputação
                    (unificada com Lealdade). O retrato reage dinamicamente à Saúde e à Felicidade.
                  </li>
                  <li>
                    <strong>Falhas em crimes e Reputação:</strong> Falhar em um crime ou ser preso
                    reduz diretamente a sua <strong>Reputação</strong> (escala de 0 a 100 pontos,
                    sem porcentagem).
                  </li>
                  <li>
                    <strong>Ações sociais vivas:</strong> As atividades descrevem cenas concretas do
                    cotidiano (bar com amigos, café, encontros), evitando mensagens genéricas.
                  </li>
                  <li>
                    <strong>Desgaste por rodada:</strong> Repetir atividades na mesma rodada reduz o
                    rendimento progressivamente (100% → 70% → 45% → 25% → 10% → 0%) até avançar a rodada.
                  </li>
                  <li>
                    <strong>Relacionamentos:</strong> Cada personagem exibe os atributos um abaixo do
                    outro, incluindo o atributo <strong>Riqueza</strong>. Deixar contatos sem interação por
                    várias rodadas reduz o vínculo progressivamente. A seção <em>Conflito e Risco</em>{' '}
                    reúne as ações de conflito em botões lado a lado, com <em>Romper Vínculo</em>{' '}
                    separado abaixo, em largura total. O botão{' '}
                    <strong>Pedir em Casamento</strong> fica em Interações Sociais, no mesmo tamanho
                    dos outros botões, e só aparece para a namorada do jogador.
                  </li>
                  <li>
                    <strong>Saúde e Bem-estar:</strong> Consulte médicos e psicólogos no menu{' '}
                    <strong>Bem-estar</strong>; cada especialista possui um índice de <strong>Eficácia (%)</strong>.
                  </li>
                </ul>
              </section>

              <section className="rounded-xl border border-white/10 bg-[#16161E] p-4 space-y-2.5">
                <h3 className="font-display text-sm font-bold text-[#D4AF37] inline-flex items-center gap-1.5">
                  <Shield className="w-4 h-4" />
                  <span>4. Segurança Pessoal Desativada</span>
                </h3>
                <p className="leading-relaxed">
                  A segurança pessoal e os guarda-costas estão desativados por enquanto e não
                  aparecem como opção de contratação na versão atual.
                </p>
              </section>

              <section className="rounded-xl border border-white/10 bg-[#16161E] p-4 space-y-2.5">
                <h3 className="font-display text-sm font-bold text-[#D4AF37] inline-flex items-center gap-1.5">
                  <Scale className="w-4 h-4" />
                  <span>5. Jurídico e Prisão por Rodadas</span>
                </h3>
                <ul className="space-y-1.5 list-disc pl-4 leading-relaxed">
                  <li>
                    <strong>Pena em rodadas:</strong> Toda sentença e aviso de prisão usa{' '}
                    <strong>rodadas</strong> (sem referência a meses). As atividades de visita e comando
                    de dentro da cela foram removidas.
                  </li>
                  <li>
                    <strong>Choque de prisão e sirene:</strong> Ser preso aplica{' '}
                    <strong>-{IMPRISONMENT_HAPPINESS_PENALTY} de Felicidade</strong> e toca o áudio da
                    sirene policial <strong>exclusivamente no momento da prisão</strong>.
                  </li>
                  <li>
                    <strong>Liberdade condicional:</strong> Quando ainda não está disponível, o botão
                    permanece inativo e tocar nele exibe o aviso explicando o motivo. Pedir a
                    condicional abre a cena do juiz concedendo ou negando o pedido. Manter um
                    advogado contratado durante a pena aumenta a chance de condicional, e quanto
                    maior o grau de formação do advogado, maior o aumento. A conduta na prisão é
                    Ruim, Boa ou Excelente. Crime durante a condicional revoga o benefício, impede
                    nova condicional e exige cumprir 100% da pena.
                  </li>
                  <li>
                    <strong>Advogados e fiança:</strong> Os advogados são personagens com grau de formação e honorários por rodada para
                    ampliar a defesa no tribunal, sem idade no painel e sem informação abaixo do nome.
                    Somente um advogado pode estar contratado por vez; outros candidatos só
                    aparecem depois de rescindir o contrato atual, e o mesmo advogado só pode ser
                    recontratado na rodada seguinte. A opção de extraviar dossiê foi
                    removida do Jurídico. A fiança só fica disponível após o julgamento, caso o
                    juiz conceda esse direito na sentença. Quem já tem condenações anteriores é
                    reincidente e tem chance menor de conseguir fiança, principalmente repetindo
                    o mesmo crime. Todo crime que resultar em prisão é levado a julgamento.
                  </li>
                </ul>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  {PRISON_FACTIONS.map((fac) => (
                    <div
                      key={fac.id}
                      className="rounded-lg border border-white/10 bg-[#121218] p-2.5 space-y-0.5"
                    >
                      <div className="font-bold text-[#F4F1EA]">{fac.name}</div>
                      <p className="text-[11px] text-[#9C978E] leading-snug">{fac.summary}</p>
                    </div>
                  ))}
                </div>
              </section>
              <section className="rounded-xl border border-white/10 bg-[#16161E] p-4 space-y-2.5">
                <h3 className="font-display text-sm font-bold text-[#D4AF37]">
                  6. Patrimônio, Roupas e Negócios
                </h3>
                <ul className="space-y-1.5 list-disc pl-4 leading-relaxed">
                  <li>
                    <strong>Patrimônio:</strong> Casas, Veículos e Roupas mostram somente o que
                    pertence ao jogador. Em Veículos, o valor do veículo e a manutenção por
                    rodada ficam cada um em uma linha; na garagem dentro da casa, os dois
                    continuam em cards lado a lado.
                  </li>
                  <li>
                    <strong>Roupa e reputação:</strong> Roupa concede atributo somente na
                    compra. Na <strong>Maison Bellini Alta Costura</strong>, a partir de{' '}
                    <strong>$7.800</strong>, a reputação é no máximo <strong>+3</strong> por
                    peça: Sobretudo da Máfia Siciliana +1, Smoking de Gala Imperial +2 e
                    Terno de Seda Don Corleone +3. Depois da compra, vestir ou trocar de
                    roupa não concede nem retira atributo. As demais roupas não concedem
                    reputação.
                  </li>
                  <li>
                    <strong>Guarda-roupa vazio:</strong> Sem nenhuma roupa comprada, o
                    Patrimônio em Roupas avisa que você não possui roupas e indica a Loja.
                  </li>
                  <li>
                    <strong>Negócios:</strong> Cada negócio mostra situação, financeiro por
                    rodada, equipe e operação, contabilidade e fisco e as ações, com uma
                    informação por linha e somente a descrição escrita de cada ramo, sem
                    imagem. Lavar dinheiro aumenta a receita em 55% e exige contador
                    contratado; o risco no fisco de New Nort aparece por rodada enquanto a
                    operação estiver ativa.
                  </li>
                </ul>
              </section>
            </div>
          )}

          {/* TAB 2: MÁFIA E EXECUÇÕES */}
          {tab === 'mafia' && (
            <div className="space-y-4">
              <section className="rounded-xl border border-white/10 bg-[#16161E] p-4 space-y-3">
                <h3 className="font-display text-sm font-bold text-[#D4AF37]">
                  Famílias de New Nort e Cargos
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {INITIAL_ORGANIZATIONS.map((org) => (
                    <div
                      key={org.id}
                      className="rounded-lg border border-white/10 bg-[#121218] p-3 space-y-1"
                    >
                      <div className="flex items-center gap-2 font-bold text-[#F4F1EA]">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: org.color }}
                        />
                        <span>{org.name}</span>
                      </div>
                      <div className="text-[11px] text-[#D4AF37]">
                        Don: {cleanDonName(org.leader)}
                      </div>
                      <div className="text-[11px] text-[#C5C0B8]">
                        Distritos de New Nort: {org.territory} · Membros: {org.membersCount}
                      </div>
                      <div className="text-[11px] text-[#9C978E]">{org.specialty}</div>
                    </div>
                  ))}
                </div>

                <div className="pt-1 overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead>
                      <tr className="border-b border-white/10 text-[#D4AF37]">
                        <th className="py-1.5 pr-3">Cargo</th>
                        <th className="py-1.5 pr-3">Rodadas</th>
                        <th className="py-1.5 pr-3">Reputação</th>
                        <th className="py-1.5 pr-3">Lealdade</th>
                        <th className="py-1.5 pr-3">Notoriedade</th>
                        <th className="py-1.5 pr-3">Missões</th>
                        <th className="py-1.5 pr-3">Tributo</th>
                        <th className="py-1.5">Ajuda Anual</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/6">
                      {MAFIA_RANKS.map((rank) => {
                        const req = RANK_REQUIREMENTS[rank];
                        const tribute = Math.round((MAFIA_TRIBUTE_RATE[rank] ?? 0) * 100);
                        return (
                          <tr key={rank}>
                            <td className="py-1.5 pr-3 font-semibold text-[#F4F1EA] whitespace-nowrap">
                              {getOrgRankLabel(rank, 'belladonna')}
                            </td>
                            <td className="py-1.5 pr-3 font-mono-num whitespace-nowrap">
                              {req.minMonthsInOrg} rodadas
                            </td>
                            <td className="py-1.5 pr-3 font-mono-num">{req.minReputacao}</td>
                            <td className="py-1.5 pr-3 font-mono-num">{req.minLoyalty}</td>
                            <td className="py-1.5 pr-3 font-mono-num">{req.minNotoriety}</td>
                            <td className="py-1.5 pr-3 font-mono-num">{req.minMissions}</td>
                            <td className="py-1.5 pr-3 font-mono-num">{tribute}%</td>
                            <td className="py-1.5 font-mono-num text-[#D4AF37]">
                              {formatCurrency(req.stipend)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <ul className="space-y-1 list-disc pl-4 text-[11px] text-[#B8B3AA] leading-relaxed">
                  <li>
                    Use o botão <strong>Pedir Promoção</strong> no menu da Família. Os requisitos
                    exibidos são Tempo na Família, Reputação e Missões (o contador de Missões também
                    contabiliza <strong>crimes concluídos</strong>; Notoriedade aparece em pontos
                    0–100 junto aos <strong>Lucros da Família:</strong>).
                  </li>
                  <li>
                    <strong>Tributo da Família:</strong> Todo crime e missão da organização recolhe{' '}
                    <strong>30% fixo</strong> para a Família. Demais lucros aplicam a taxa da patente
                    na tabela acima. <strong>Apostas e vitórias no Cassino são isentas de tributo</strong>.
                  </li>
                  <li>
                    A opção <strong>Disputar Liderança</strong> fica visível somente a partir do cargo
                    de <strong>Subchefe</strong>.
                  </li>
                  <li>
                    Missões de execução também ficam ativas para <strong>Associado</strong>,
                    além de Soldado e Caporegime; contratos de cúpula continuam restritos
                    aos cargos maiores.
                  </li>
                  <li>
                    Não existe opção de <strong>abandonar a família</strong>: o objetivo do jogo é
                    viver uma vida de mafioso dentro da Família.
                  </li>
                  <li>
                    As outras famílias ficam na <strong>Diplomacia</strong>, no menu Família. A investigação interna, a
                    diplomacia entre famílias e as guerras de rua estão desativadas por enquanto.
                  </li>
                </ul>
              </section>

              <section className="rounded-xl border border-white/10 bg-[#16161E] p-4 space-y-2.5">
                <h3 className="font-display text-sm font-bold text-[#D4AF37]">
                  Operações por Cargo
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {MAFIA_RANKS.map((rank) => {
                    const prof = RANK_OPERATION_PROFILE[rank];
                    return (
                      <div
                        key={rank}
                        className="rounded-lg border border-white/10 bg-[#121218] p-2.5 space-y-0.5"
                      >
                        <div className="font-bold text-[#F4F1EA]">
                          {getOrgRankLabel(rank, 'belladonna')} · {prof.modeTitle}
                        </div>
                        <p className="text-[11px] text-[#9C978E] leading-snug">
                          {prof.modeSummary}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-xl border border-red-900/50 bg-[#1B1114] p-4 space-y-2.5">
                <h3 className="font-display text-sm font-bold text-red-300 inline-flex items-center gap-1.5">
                  <Skull className="w-4 h-4 text-red-400" />
                  <span>Eliminação e Execuções</span>
                </h3>
                <p className="text-xs text-red-100/90 leading-relaxed">
                  Eliminar membros da própria Família tem risco elevado (chance base de 14% contra o
                  Don, 20% Conselheiro, 24% Subchefe, 30% Caporegime e 36% demais cargos). Ao concluir
                  uma execução em missão ou operação da Família, o retrato do alvo recebe uma animação
                  de <strong>X vermelho</strong>. Se a tentativa falhar, o personagem é{' '}
                  <strong>imediatamente emboscado e morto por traição</strong>.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {KILL_METHODS.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-lg border border-white/10 bg-[#131015] p-2.5 space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2 font-bold text-[#F4F1EA]">
                        <span>{m.label}</span>
                        <span className="font-mono-num text-[10px]">
                          <span className="text-emerald-400">{m.cost > 0 ? formatCurrency(m.cost) : 'Grátis'}</span> · {m.stealthLabel}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#A8A39B]">{m.shortDesc}</p>
                      <div className="text-[10px] font-mono-num text-[#8E8A82]">
                        Chance {m.successModifier >= 0 ? '+' : ''}
                        {Math.round(m.successModifier * 100)}% · Suspeita{' '}
                        {m.suspicionModifier >= 0 ? '+' : ''}
                        {m.suspicionModifier} · Retaliação {m.retaliationModifier >= 0 ? '+' : ''}
                        {Math.round(m.retaliationModifier * 100)}% · Escala: {m.scaleStat}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* TAB 3: CATÁLOGOS E MINI-GAMES */}
          {tab === 'catalogos' && (
            <div className="space-y-4">
              <section className="rounded-xl border border-white/10 bg-[#16161E] p-4 space-y-2.5">
                <h3 className="font-display text-sm font-bold text-[#D4AF37] inline-flex items-center gap-1.5">
                  <Gamepad2 className="w-4 h-4" />
                  <span>Crimes (em Ordem de Lucro)</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ACTIVE_CRIMES_ORDERED.map((cr) => (
                    <div
                      key={cr.name}
                      className="rounded-lg border border-white/10 bg-[#121218] p-2.5 space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2 font-bold text-[#F4F1EA]">
                        <span>{cr.name}</span>
                        <span className="font-mono-num text-[11px] text-emerald-400">
                          {cr.reward}
                        </span>
                      </div>
                      <div className="text-[10px] text-[#D4AF37]">
                        {cr.risk} · {cr.repGain}
                      </div>
                      <p className="text-[11px] text-[#9C978E] leading-snug">{cr.summary}</p>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-[#B8B3AA] leading-relaxed">
                  <strong>Regras gerais de fuga e sirene:</strong> Em mini-games com tempo, o botão{' '}
                  <strong>Fugir</strong> fica inativo quando restam <strong>2 segundos ou menos</strong>.
                  Se fugir, o desafio só pode ser tentado novamente na próxima rodada. Não há sirene
                  durante a contagem regressiva — a sirene policial toca somente quando o jogador é preso.
                </p>
              </section>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <section className="rounded-xl border border-white/10 bg-[#16161E] p-3.5 space-y-2">
                  <h4 className="font-bold text-[#D4AF37] inline-flex items-center gap-1.5">
                    <Car className="w-4 h-4" />
                    <span>Roubo de Carros · Alvos ({CAR_THEFT_TARGETS.length})</span>
                  </h4>
                  <div className="space-y-1 text-[11px]">
                    {CAR_THEFT_TARGETS.map((car) => (
                      <div key={car.id} className="flex justify-between gap-2">
                        <span className="break-words">
                          {car.name} ({car.year}) · {car.district} · {car.wireCount} fios ·{' '}
                          {car.timeLimitSec} segundos
                        </span>
                        <span className="font-mono-num text-emerald-400 shrink-0">
                          {formatCurrency(car.baseReward)}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-xl border border-white/10 bg-[#16161E] p-3.5 space-y-2">
                  <h4 className="font-bold text-[#D4AF37] inline-flex items-center gap-1.5">
                    <Swords className="w-4 h-4" />
                    <span>Luta de Boxe · Adversários ({BOXING_OPPONENTS.length})</span>
                  </h4>
                  <div className="space-y-1.5 text-[11px]">
                    {BOXING_OPPONENTS.map((op) => (
                      <div
                        key={op.id}
                        className="rounded-lg border border-white/8 bg-[#121218] px-2.5 py-2 space-y-0.5"
                      >
                        <div className="flex justify-between gap-2 font-semibold text-[#F4F1EA]">
                          <span>
                            {op.tierLabel} · {op.name}
                          </span>
                          <span className="font-mono-num text-[#D4AF37] shrink-0">
                            {formatCurrency(op.cashPrize)}
                          </span>
                        </div>
                        <div className="text-[10px] text-[#9C978E]">
                          Esquiva: {Math.round(op.dodgeChance * 100)}%
                          {op.tierLabel === 'Profissional' ? ' (contra-ataca em toda esquiva)' : ''} ·
                          Ataque: {op.attackPower} · Vida: {op.maxHp}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              <section className="rounded-xl border border-white/10 bg-[#16161E] p-4 space-y-1.5">
                <h4 className="font-bold text-[#D4AF37]">Outros Mini-Games Ativos</h4>
                <ul className="space-y-1 list-disc pl-4 text-[11px] leading-relaxed">
                  <li>
                    <strong>Academia (Supino):</strong> Treino de força com barra olímpica e execução
                    no ritmo ideal. O físico evolui de forma proporcional (pescoço, trapézio, ombros,
                    peitoral, cintura, quadril, braços e pernas acompanham a sua força).
                  </li>
                  <li>
                    <strong>Luta de Boxe:</strong> Combate equilibrado por energia (estamina), guarda
                    com tempo de recarga, hematomas progressivos realistas, lutadores com anatomia
                    orgânica e opções para sair ou encerrar a luta sem botão de fechar.
                  </li>
                  <li>
                    <strong>Leitura de Livros (tridimensional):</strong> Livro modelado em três dimensões com capa dura,
                    pilha de folhas dinâmica e animação realista de virar cada folha (1 clique = 1
                    página) para evoluir Inteligência.
                  </li>
                  <li>
                    <strong>Clube de Xadrez:</strong> Partidas completas em tabuleiro 8×8 contra 3
                    níveis de inteligência artificial (Amador do Bar, Enxadrista do Clube e Mestre de New Nort) para
                    evoluir <strong>Inteligência</strong>.
                  </li>
                  <li>
                    <strong>Cassino e Prisão:</strong> O cassino reúne dados e roleta
                    tridimensionais e o caça-níquel bidimensional, com apostas 100% isentas de tributo da Máfia,
                    além da oficina e do refeitório dentro da prisão. Nenhum mini-game utiliza
                    botão de fechar no canto superior direito.
                  </li>
                </ul>
              </section>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <section className="rounded-xl border border-white/10 bg-[#16161E] p-3.5 space-y-2">
                  <h4 className="font-bold text-[#D4AF37]">
                    Imóveis ({PROPERTY_CATALOG.length})
                  </h4>
                  <div className="space-y-1 text-[11px]">
                    {PROPERTY_CATALOG.map((p) => (
                      <div key={p.variantId} className="flex justify-between gap-2">
                        <span className="break-words">
                          {p.name} ({p.garageCapacity} {p.garageCapacity === 1 ? 'vaga' : 'vagas'})
                        </span>
                        <span className="font-mono-num text-emerald-400 shrink-0">
                          {formatCurrency(p.value)}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-xl border border-white/10 bg-[#16161E] p-3.5 space-y-2">
                  <h4 className="font-bold text-[#D4AF37]">
                    Veículos ({VEHICLE_CATALOG.length})
                  </h4>
                  <div className="space-y-1 text-[11px] max-h-48 overflow-y-auto pr-1">
                    {VEHICLE_CATALOG.map((v) => (
                      <div key={v.variantId} className="flex justify-between gap-2">
                        <span className="break-words">
                          {v.name} ({v.yearBuilt})
                        </span>
                        <span className="font-mono-num text-emerald-400 shrink-0">
                          {formatCurrency(v.value)}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-xl border border-white/10 bg-[#16161E] p-3.5 space-y-2">
                  <h4 className="font-bold text-[#D4AF37]">
                    Saúde e Bem-estar
                  </h4>
                  <div className="space-y-1 text-[11px] max-h-48 overflow-y-auto pr-1">
                    {DOCTOR_PROFILES.map((d) => (
                      <div key={d.id} className="flex justify-between gap-2">
                        <span className="break-words">
                          {d.name} ({d.specialtyLabel})
                        </span>
                        <span className="font-mono-num text-emerald-400 shrink-0">
                          {d.efficacy}% eficácia
                        </span>
                      </div>
                    ))}
                    {PSYCHOLOGIST_PROFILES.map((ps) => (
                      <div key={ps.id} className="flex justify-between gap-2">
                        <span className="break-words">{ps.name} (Psicólogo)</span>
                        <span className="font-mono-num text-sky-400 shrink-0">
                          {ps.efficacy}% eficácia
                        </span>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-xl border border-white/10 bg-[#16161E] p-3.5 space-y-2">
                  <h4 className="font-bold text-[#D4AF37]">
                    Presentes ({GIFT_CATALOG.length})
                  </h4>
                  <div className="space-y-1 text-[11px] max-h-48 overflow-y-auto pr-1">
                    {GIFT_CATALOG.map((g) => (
                      <div key={g.id} className="flex justify-between gap-2">
                        <span className="break-words">{g.name}</span>
                        <span className="font-mono-num text-emerald-400 shrink-0">
                          {formatCurrency(g.price)}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-xl border border-white/10 bg-[#16161E] p-3.5 space-y-2 md:col-span-2">
                  <h4 className="font-bold text-[#D4AF37]">Advogados</h4>
                  <p className="text-[11px] leading-relaxed">
                    Os advogados são personagens, cada um com grau de formação e honorários por rodada,
                    sem idade no painel e sem informação abaixo do nome. Somente um advogado pode
                    estar contratado por vez; outros candidatos só aparecem depois de rescindir o
                    contrato atual, e o mesmo só volta na rodada seguinte.
                  </p>
                </section>
              </div>
            </div>
          )}

          {tab === 'logs' && <UpdateLogsPanel />}

          {/* TAB 4: EVENTOS ATIVOS DE DECISÃO */}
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
                    placeholder="Buscar evento por título, texto, escolha ou código"
                    className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#16161E] border border-white/12 text-xs text-[#F4F1EA] placeholder:text-[#7F7A72]"
                  />
                </div>
                <select
                  data-testid="manual-events-stage-filter"
                  value={stageFilter}
                  onChange={(e) => setStageFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#16161E] border border-white/12 text-xs text-[#F4F1EA]"
                >
                  <option value="ALL">Todas as fases ({activeDecisionEvents.length})</option>
                  {stageOptions.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="text-[11px] text-[#9C978E] font-mono-num">
                Exibindo <strong className="text-[#D4AF37]">{filteredEvents.length}</strong> de{' '}
                {activeDecisionEvents.length} eventos ativos da versão atual (eventos antigos de
                infância, escola, faculdade e carreira foram omitidos).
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
                            {entry.roundStageLabel}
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
                            className="rounded-lg bg-[#101016] border border-white/6 px-3 py-2 space-y-1.5"
                          >
                            <div className="font-semibold text-[#F4F1EA]">{ch.label}</div>
                            <div className="rounded bg-white/[0.03] border border-white/6 px-2.5 py-1.5 text-[11px] text-[#E4E0D8] leading-snug">
                              <span className="text-[#D4AF37] font-semibold">Notificação na linha do tempo: </span>
                              {ch.outcomeText}
                            </div>
                            <div className="text-[11px] text-emerald-300/90 font-mono-num">
                              Efeito: {formatEffectsSummary(ch.effects)}
                            </div>
                            {ch.failChance && ch.failChance > 0 && (
                              <div className="space-y-1 pt-1 border-t border-red-500/15">
                                {ch.failOutcomeText && (
                                  <div className="rounded bg-red-950/25 border border-red-500/20 px-2.5 py-1.5 text-[11px] text-red-100 leading-snug">
                                    <span className="text-red-400 font-semibold">
                                      Notificação de falha ({Math.round(ch.failChance * 100)}%):{' '}
                                    </span>
                                    {ch.failOutcomeText}
                                  </div>
                                )}
                                <div className="text-[11px] text-red-300/90 font-mono-num">
                                  Efeito da falha ({Math.round(ch.failChance * 100)}%):{' '}
                                  {formatEffectsSummary(ch.failEffects)}
                                </div>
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
