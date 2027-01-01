import { getOrgRankLabel } from './constants';
import { calculateNetWorth, formatCurrency } from './engine';
import { Attributes, GameState, MafiaRank, NavTab } from './types';

const MAFIA_RANK_ORDER: MafiaRank[] = [
  'Associado',
  'Soldado',
  'Caporegime',
  'Subchefe',
  'Conselheiro',
  'Chefe',
];

export interface FloatingDelta {
  id: string;
  label: string;
  tone: 'gold' | 'positive' | 'negative' | 'info' | 'health' | 'happiness' | 'intelligence' | 'reputation';
}

export type AttributeDeltaMap = Partial<Record<keyof Attributes, number>>;

export interface StateDeltaSummary {
  floatingItems: Array<Omit<FloatingDelta, 'id'>>;
  attrDeltas: AttributeDeltaMap;
  cashDelta: number;
  agedUp: boolean;
  promoted: boolean;
}

const ATTR_SHORT_LABELS: Record<keyof Attributes, string> = {
  saude: 'Saúde',
  felicidade: 'Felicidade',
  inteligencia: 'Inteligência',
  reputacao: 'Reputação',
  lealdade: 'Reputação',
};

/**
 * Pure diff helper computing user-facing visual feedback deltas between two GameStates.
 */
export function computeStateDeltas(prev: GameState, next: GameState): StateDeltaSummary {
  const floatingItems: Array<Omit<FloatingDelta, 'id'>> = [];
  const attrDeltas: AttributeDeltaMap = {};

  const cashDelta = Math.round(next.finances.cash - prev.finances.cash);
  const agedUp = next.character.age > prev.character.age;
  const prevRankIdx = prev.membership ? MAFIA_RANK_ORDER.indexOf(prev.membership.rank) : -1;
  const nextRankIdx = next.membership ? MAFIA_RANK_ORDER.indexOf(next.membership.rank) : -1;
  const promoted = Boolean(
    next.membership &&
      (!prev.membership ||
        nextRankIdx > prevRankIdx ||
        next.membership.orgId !== prev.membership.orgId)
  );

  if (agedUp) {
    floatingItems.push({
      label: 'Aniversário',
      tone: 'gold',
    });
  }

  if (promoted && next.membership) {
    floatingItems.push({
      label: getOrgRankLabel(next.membership.rank, next.membership.orgId),
      tone: 'gold',
    });
  }

  if (cashDelta !== 0) {
    const sign = cashDelta > 0 ? '+' : '-';
    floatingItems.push({
      label: `${sign}${formatCurrency(Math.abs(cashDelta))}`,
      tone: cashDelta > 0 ? 'positive' : 'negative',
    });
  }

  const keys: Array<keyof Attributes> =
    next.character.age >= 18
      ? ['saude', 'felicidade', 'inteligencia', 'reputacao']
      : ['saude', 'felicidade', 'inteligencia'];

  const attrChanges: Array<{ key: keyof Attributes; diff: number }> = [];
  for (const key of keys) {
    const diff = Math.round(next.character.attributes[key] - prev.character.attributes[key]);
    if (diff !== 0) {
      attrDeltas[key] = diff;
      attrChanges.push({ key, diff });
    }
  }

  // Sort attribute changes by magnitude so the most impactful show first in the floating HUD
  attrChanges.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));

  for (const change of attrChanges) {
    if (floatingItems.length >= 4) break;
    floatingItems.push({
      label: `${change.diff > 0 ? '+' : ''}${change.diff} ${ATTR_SHORT_LABELS[change.key]}`,
      tone:
        change.key === 'saude'
          ? 'health'
          : change.key === 'felicidade'
          ? 'happiness'
          : change.key === 'inteligencia'
          ? 'intelligence'
          : 'reputation',
    });
  }

  return {
    floatingItems,
    attrDeltas,
    cashDelta,
    agedUp,
    promoted,
  };
}

export interface LifeStageMeta {
  stageLabel: string;
  monthIndex: number;
  monthProgressPct: number;
  netWorth: number;
  activeArcTitle: string | null;
  activeArcStageLabel: string | null;
  urgentAlert: {
    label: string;
    detail: string;
    targetTab: NavTab;
    severity: 'danger' | 'warning';
  } | null;
}

/**
 * Pure helper computing structured dossier ribbon metadata for VidaTab.
 */
export function computeLifeStageMeta(state: GameState): LifeStageMeta {
  const { character, police } = state;
  const age = character.age;
  let stageLabel = 'Jovem Adulto';
  if (age >= 60) stageLabel = 'Veterano';
  else if (age >= 40) stageLabel = 'Maturidade';
  else if (age >= 30) stageLabel = 'Ascensão';

  const monthIndex = Math.max(1, Math.min(12, character.currentMonth || 1));
  const monthProgressPct = Math.round((monthIndex / 12) * 100);
  const netWorth = calculateNetWorth(state);

  let urgentAlert: LifeStageMeta['urgentAlert'] = null;
  if (police.imprisoned) {
    const monthsLeft = Math.max(1, Math.ceil((police.prisonDaysLeft || 30) / 30));
    urgentAlert = {
      label: 'Cumprindo Pena',
      detail: `${monthsLeft} ${monthsLeft === 1 ? 'rodada restante' : 'rodadas restantes'}`,
      targetTab: 'policia',
      severity: 'danger',
    };
  } else if (police.fugitive || police.suspicion >= 200) {
    urgentAlert = {
      label: 'Foragido da Justiça',
      detail: 'Atenção máxima policial',
      targetTab: 'policia',
      severity: 'danger',
    };
  } else if (police.activeCase) {
    urgentAlert = {
      label: 'Processo Judicial Ativo',
      detail: police.activeCase.charge,
      targetTab: 'policia',
      severity: 'warning',
    };
  }

  return {
    stageLabel,
    monthIndex,
    monthProgressPct,
    netWorth,
    activeArcTitle: state.activeStoryArc?.title ?? null,
    activeArcStageLabel: state.activeStoryArc ? `Ato ${state.activeStoryArc.stage}/3` : null,
    urgentAlert,
  };
}
