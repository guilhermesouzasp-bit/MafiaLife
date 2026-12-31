import {
  ConsequenceActionId,
  ConsequenceKind,
  EventChoice,
  EventEffects,
  GameEvent,
  GameState,
  LegalCase,
  PendingConsequence,
  TimelineCategory,
} from './types';

/**
 * Sistema de consequências conectadas.
 *
 * Ações e pressões (calor policial, conflito territorial,
 * confiança baixa na Família, família magoada) geram repercussões persistentes
 * com prazo visível. O jogador pode mitigar (pagar, intimidar, sumir, encarar)
 * antes do golpe; se ignorar, o golpe conecta sistemas diferentes e pode
 * gerar a próxima repercussão em cadeia.
 */

const MAX_ACTIVE = 6;

function clamp(val: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, val));
}

function fmtMoney(amount: number): string {
  return `$${Math.round(amount).toLocaleString('pt-BR')}`;
}

function currentRound(state: GameState): number {
  return state.roundNumber ?? state.sandbox?.roundNumber ?? Math.max(1, (state.fortnightsElapsed || 0) + 1);
}

function pushTimeline(
  state: GameState,
  category: TimelineCategory,
  title: string,
  description: string
): void {
  state.timeline.unshift({
    id: `tl_cons_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e6).toString(36)}`,
    age: state.character.age,
    day: state.character.currentDay || 1,
    month: state.character.currentMonth || 1,
    year: state.character.birthYear + state.character.age,
    round: currentRound(state),
    category,
    title,
    description,
  });
  if (state.timeline.length > 280) state.timeline = state.timeline.slice(0, 280);
}

export function ensureConsequences(state: GameState): PendingConsequence[] {
  if (!Array.isArray(state.consequences)) state.consequences = [];
  // Saves antigos/corrompidos: descarta entradas inválidas sem perder o resto.
  state.consequences = state.consequences.filter(
    (c) =>
      c &&
      typeof c.kind === 'string' &&
      c.kind !== ('cobranca' as ConsequenceKind) &&
      c.kind !== 'confianca_org' &&
      typeof c.monthsLeft === 'number'
  );
  if (state.consequencesResolved === undefined) state.consequencesResolved = 0;
  return state.consequences;
}

const KIND_META: Record<
  ConsequenceKind,
  { title: string; category: TimelineCategory; baseCost: number }
> = {
  investigacao: { title: 'Investigação se fechando', category: 'policia', baseCost: 9000 },
  testemunha: { title: 'Testemunha falando demais', category: 'policia', baseCost: 7000 },
  retaliacao: { title: 'Retaliação a caminho', category: 'territorio', baseCost: 8000 },
  confianca_org: { title: 'Confiança da Família em risco', category: 'organizacao', baseCost: 7500 },
  suspeita_morte: { title: 'Suspeito da morte de um membro da Família', category: 'organizacao', baseCost: 15000 },
  familia: { title: 'Família cobrando presença', category: 'relacionamentos', baseCost: 2500 },
};

export interface ScheduleConsequenceInput {
  kind: ConsequenceKind;
  /** Título específico (ex.: nome da vítima); sem ele usa o título do tipo. */
  title?: string;
  description: string;
  sourceLabel: string;
  severity?: 1 | 2 | 3;
  monthsLeft?: number;
  mitigationCost?: number;
  orgId?: string;
  territoryId?: string;
  relationshipId?: string;
  /** Não anuncia na timeline (cadeias já anunciadas pelo golpe que as gerou). */
  silent?: boolean;
}

/** Agenda uma repercussão, sem duplicar a mesma ameaça ativa. Retorna a criada ou null. */
export function scheduleConsequence(
  state: GameState,
  input: ScheduleConsequenceInput
): PendingConsequence | null {
  const list = ensureConsequences(state);
  const dupe = list.some(
    (c) =>
      c.kind === input.kind &&
      (c.orgId ?? '') === (input.orgId ?? '') &&
      (c.territoryId ?? '') === (input.territoryId ?? '') &&
      (c.relationshipId ?? '') === (input.relationshipId ?? '')
  );
  if (input.kind === 'confianca_org') return null;
  if (dupe || list.length >= MAX_ACTIVE) return null;

  const severity = input.severity ?? 2;
  const meta = KIND_META[input.kind];
  const consequence: PendingConsequence = {
    id: `cons_${input.kind}_${currentRound(state)}_${Math.floor(Math.random() * 1e6).toString(36)}`,
    kind: input.kind,
    title: input.title ?? meta.title,
    description: input.description,
    sourceLabel: input.sourceLabel,
    severity,
    monthsLeft: Math.max(1, input.monthsLeft ?? 3),
    createdRound: currentRound(state),
    mitigationCost: Math.max(500, Math.round(input.mitigationCost ?? meta.baseCost * severity)),
    orgId: input.orgId,
    territoryId: input.territoryId,
    relationshipId: input.relationshipId,
    delayedCount: 0,
  };
  list.push(consequence);
  if (!input.silent) {
    pushTimeline(
      state,
      meta.category,
      `Repercussão: ${meta.title}`,
      `${input.description} Você tem ${consequence.monthsLeft} ${consequence.monthsLeft === 1 ? 'rodada' : 'rodadas'} para reagir em Família, na área de Diplomacia.`
    );
  }
  return consequence;
}

function orgName(state: GameState, orgId?: string): string {
  return state.organizations.find((o) => o.id === orgId)?.name ?? 'a Família';
}

function addOrgRep(state: GameState, orgId: string | undefined, delta: number): void {
  if (!orgId) return;
  if (!state.orgReputations) state.orgReputations = {};
  const current = state.orgReputations[orgId] ?? 50;
  state.orgReputations[orgId] = clamp(current + delta);
}

function familyTarget(state: GameState, relationshipId?: string) {
  if (relationshipId) {
    const found = state.relationships.find((r) => r.id === relationshipId && r.alive);
    if (found) return found;
  }
  return state.relationships.find(
    (r) => r.alive && (r.role === 'Esposa' || r.role === 'Mãe' || r.role === 'Pai' || r.role === 'Filho(a)')
  );
}

function spend(state: GameState, amount: number): boolean {
  const cash = Math.max(0, state.finances.cash);
  const bank = Math.max(0, state.finances.bankBalance);
  if (cash + bank < amount) return false;
  const fromCash = Math.min(cash, amount);
  state.finances.cash -= fromCash;
  state.finances.bankBalance -= amount - fromCash;
  return true;
}

function seize(state: GameState, amount: number): number {
  const cash = Math.max(0, state.finances.cash);
  const bank = Math.max(0, state.finances.bankBalance);
  const taken = Math.min(cash + bank, amount);
  const fromCash = Math.min(cash, taken);
  state.finances.cash -= fromCash;
  state.finances.bankBalance -= taken - fromCash;
  return taken;
}

/**
 * Abre o processo ou acumula a acusação da repercussão no processo ativo,
 * nas mesmas regras do motor: gravidade máxima, fiança somada, provas mais
 * fortes e julgamento reaberto se já havia fiança concedida. Nenhum crime
 * apaga o anterior. (Cópia local para não criar import circular com o motor.)
 */
function accumulateCase(state: GameState, novoCaso: LegalCase): void {
  const existing = state.police.activeCase;
  if (!existing) {
    novoCaso.charges = [
      {
        charge: novoCaso.charge,
        severity: novoCaso.severity,
        bailAmount: novoCaso.bailAmount,
        isOrganizedCrime: novoCaso.isOrganizedCrime,
      },
    ];
    state.police.activeCase = novoCaso;
    return;
  }
  if (!Array.isArray(existing.charges) || existing.charges.length === 0) {
    existing.charges = [
      {
        charge: existing.charge,
        severity: existing.severity,
        bailAmount: existing.bailAmount,
        isOrganizedCrime: existing.isOrganizedCrime,
        nonBailable: existing.nonBailable,
        isHeinous: existing.isHeinous,
        isHomicide: existing.isHomicide,
        isAggravated: existing.isAggravated,
        caughtInTheAct: existing.caughtInTheAct,
      },
    ];
  }
  existing.charges.push({
    charge: novoCaso.charge,
    severity: novoCaso.severity,
    bailAmount: novoCaso.bailAmount,
    isOrganizedCrime: novoCaso.isOrganizedCrime,
  });
  existing.bailAmount = Math.max(0, existing.bailAmount || 0) + Math.max(0, novoCaso.bailAmount || 0);
  existing.evidenceStrength = Math.min(
    97,
    Math.max(existing.evidenceStrength || 0, novoCaso.evidenceStrength || 0) + 5
  );
  existing.severity = existing.charges.reduce<1 | 2 | 3>(
    (max, ch) => (ch.severity > max ? ch.severity : max),
    1
  );
  existing.isOrganizedCrime = existing.charges.some((ch) => ch.isOrganizedCrime);
  const names = existing.charges.map((ch) => ch.charge);
  existing.charge =
    names.length <= 1
      ? names[0] || existing.charge
      : `${names.slice(0, -1).join('; ')} e ${names[names.length - 1]}`;
  if (existing.bailGrantedByJudge) {
    existing.bailGrantedByJudge = false;
    existing.sentencedDays = undefined;
    existing.sentencedLife = undefined;
    existing.bailRoundsLeft = undefined;
  }
}

/**
 * Aplica o golpe de uma repercussão ignorada (ou encarada, com scale < 1).
 * Conecta sistemas: polícia ↔ organização ↔ família ↔ território ↔ finanças.
 * Retorna a mensagem para log/timeline e agenda a próxima da cadeia.
 */
function triggerConsequence(
  state: GameState,
  c: PendingConsequence,
  scale = 1
): string {
  const sev = c.severity;
  const attr = state.character.attributes;
  const orgId = c.orgId ?? state.membership?.orgId;
  let message = '';

  switch (c.kind) {
    case 'investigacao': {
      const heat = Math.round((10 + sev * 5) * scale);
      state.police.suspicion = clamp(state.police.suspicion + heat, 0, state.police.fugitive ? 200 : 100);
      state.police.underInvestigation = true;
      if (sev >= 3 && scale >= 1 && !state.police.imprisoned) {
        accumulateCase(state, {
          id: `case_cons_${currentRound(state)}`,
          charge: 'Associação criminosa (investigação prolongada)',
          severity: 2,
          isOrganizedCrime: Boolean(state.membership),
          evidenceStrength: 58,
          bailAmount: 30000,
          interrogated: false,
          fortnightsPending: 0,
        });
      }
      addOrgRep(state, orgId, -Math.round(4 * sev * scale));
      const fam = familyTarget(state);
      if (fam) fam.trust = clamp(fam.trust - Math.round(3 * sev * scale));
      message = `A investigação apertou: suspeita +${heat}, ${orgName(state, orgId)} sente a exposição e a família percebe o cerco.`;
      if (scale >= 1 && sev >= 2) {
        scheduleConsequence(state, {
          kind: 'testemunha',
          description: 'Com a investigação quente, alguém que viu demais começou a falar.',
          sourceLabel: 'Cadeia da investigação',
          severity: sev,
          monthsLeft: 2,
          orgId,
        });
      }
      break;
    }
    case 'testemunha': {
      const heat = Math.round(8 * sev * scale);
      state.police.suspicion = clamp(state.police.suspicion + heat, 0, state.police.fugitive ? 200 : 100);
      state.police.underInvestigation = true;
      if (scale >= 1 && !state.police.imprisoned) {
        accumulateCase(state, {
          id: `case_wit_${currentRound(state)}`,
          charge: 'Depoimento de testemunha',
          severity: sev >= 3 ? 3 : 2,
          isOrganizedCrime: Boolean(state.membership),
          evidenceStrength: 45 + sev * 8,
          bailAmount: sev >= 3 ? 65000 : 25000,
          interrogated: false,
          fortnightsPending: 0,
        });
      } else if (state.police.activeCase) {
        state.police.activeCase.evidenceStrength = clamp(
          state.police.activeCase.evidenceStrength + Math.round(12 * sev * scale)
        );
      }
      const fam = familyTarget(state, c.relationshipId);
      if (fam) fam.trust = clamp(fam.trust - Math.round(4 * sev * scale));
      addOrgRep(state, orgId, -Math.round(3 * sev * scale));
      message = `A testemunha depôs: suspeita +${heat} e o caso contra você ganhou força.`;
      if (scale >= 1) {
        scheduleConsequence(state, {
          kind: 'confianca_org',
          description: `${orgName(state, orgId)} quer saber por que seu nome está na boca da polícia.`,
          sourceLabel: 'Cadeia da testemunha',
          severity: sev,
          monthsLeft: 2,
          orgId,
        });
      }
      break;
    }
    case 'retaliacao': {
      const territory = c.territoryId
        ? state.territories.find((t) => t.id === c.territoryId)
        : state.territories
            .filter((t) => t.playerControl > 0)
            .sort((a, b) => b.disputeLevel - a.disputeLevel)[0];
      if (territory) {
        territory.disputeLevel = clamp(territory.disputeLevel + Math.round(12 * scale));
        territory.playerControl = clamp(territory.playerControl - Math.round(6 * sev * scale));
      }
      const loss = seize(state, Math.round(c.mitigationCost * 0.8 * scale));
      attr.saude = clamp(attr.saude - Math.round(4 * sev * scale), 1, 100);
      if (state.businesses.length > 0) {
        const biz = state.businesses[0];
        biz.value = Math.max(10000, biz.value - Math.round(biz.value * 0.05 * sev * scale));
      }
      message = `A retaliação veio${territory ? ` em ${territory.name}` : ''}: território abalado, ${fmtMoney(loss)} perdidos e você escapou machucado.`;
      if (scale >= 1) {
        scheduleConsequence(state, {
          kind: 'familia',
          description: 'Depois do ataque, quem mora com você não dorme mais tranquilo.',
          sourceLabel: 'Cadeia da retaliação',
          severity: Math.min(3, sev) as 1 | 2 | 3,
          monthsLeft: 2,
        });
      }
      break;
    }
    case 'confianca_org': {
      addOrgRep(state, orgId, -Math.round(8 * sev * scale));
      attr.reputacao = clamp(attr.reputacao - Math.round(4 * scale));
      attr.lealdade = attr.reputacao;
      if (state.membership && orgId === state.membership.orgId) {
        state.membership.notoriety = clamp((state.membership.notoriety || 0) + Math.round(3 * scale));
      }
      message = `${orgName(state, orgId)} perdeu confiança em você. Na Família, isso se paga caro e devagar.`;
      if (scale >= 1) {
        scheduleConsequence(state, {
          kind: 'familia',
          description: 'A tensão com a Família atravessou a porta de casa.',
          sourceLabel: 'Cadeia da confiança',
          severity: 1,
          monthsLeft: 2,
        });
      }
      break;
    }
    case 'suspeita_morte': {
      // A Família concluiu a apuração interna: julgamento, perda de
      // confiança e cobrança física proporcional à gravidade.
      addOrgRep(state, orgId, -Math.round(12 * sev * scale));
      attr.reputacao = clamp(attr.reputacao - Math.round(6 * sev * scale));
      attr.lealdade = attr.reputacao;
      attr.saude = clamp(attr.saude - Math.round(9 * sev * scale), 1, 100);
      if (state.membership && orgId === state.membership.orgId) {
        state.membership.notoriety = clamp((state.membership.notoriety || 0) + Math.round(6 * scale));
      }
      message = `A apuração interna terminou: ${orgName(state, orgId)} te julga responsável pela morte e cobrou caro — confiança destruída e uma lição que deixou marcas.`;
      if (scale >= 1) {
        scheduleConsequence(state, {
          kind: 'confianca_org',
          description: 'Depois do julgamento interno, ninguém na Família olha para você do mesmo jeito.',
          sourceLabel: 'Cadeia da suspeita de morte',
          severity: Math.min(3, sev) as 1 | 2 | 3,
          monthsLeft: 3,
          orgId,
        });
      }
      break;
    }
    case 'familia': {
      const fam = familyTarget(state, c.relationshipId);
      if (fam) {
        fam.relation = clamp(fam.relation - Math.round(10 * sev * scale));
        fam.trust = clamp(fam.trust - Math.round(8 * sev * scale));
      }
      attr.felicidade = clamp(attr.felicidade - Math.round(8 * scale));
      message = fam
        ? `${fam.name} cansou de esperar: a relação esfriou de verdade.`
        : 'A ausência cobrou seu preço em casa.';
      if (scale >= 1 && fam && fam.trust <= 20) {
        scheduleConsequence(state, {
          kind: 'testemunha',
          description: 'Desabafo em casa vira fofoca na rua — e fofoca chega à polícia.',
          sourceLabel: 'Cadeia da família',
          severity: 1,
          monthsLeft: 3,
          relationshipId: fam.id,
        });
      }
      break;
    }
  }

  pushTimeline(state, KIND_META[c.kind].category, `Consequência: ${c.title}`, message);
  return message;
}

/** Avança prazos, avisa na véspera e dispara o que venceu. Retorna logs do mês. */
export function tickConsequences(state: GameState): string[] {
  const logs: string[] = [];
  const list = ensureConsequences(state);
  const originalIds = new Set(list.map((c) => c.id));
  const remaining: PendingConsequence[] = [];
  for (const c of list) {
    c.monthsLeft -= 1;
    if (c.monthsLeft <= 0) {
      logs.push(triggerConsequence(state, c));
      state.consequencesResolved = (state.consequencesResolved ?? 0) + 1;
    } else {
      if (c.monthsLeft === 1) {
        logs.push(`Última chance: ${c.title.toLowerCase()} cobra na próxima rodada. Reaja em Família, na área de Diplomacia.`);
      }
      remaining.push(c);
    }
  }
  // Cadeias agendadas durante os golpes entram em state.consequences via
  // scheduleConsequence (que lê a lista atual); preserva as novas.
  const chained = (state.consequences ?? []).filter((c) => !originalIds.has(c.id));
  state.consequences = [...remaining, ...chained];
  return logs;
}

/**
 * Pressões do estado atual viram repercussões com prazo. Chamado depois do
 * tick, para a ameaça nova não perder um mês no nascimento.
 */
export function seedMonthlyConsequences(state: GameState): string[] {
  const logs: string[] = [];
  if (!state.character.alive) return logs;
  const age = state.character.age;
  const orgId = state.membership?.orgId;

  if (age >= 18 && !state.police.imprisoned && state.police.suspicion >= 55) {
    const created = scheduleConsequence(state, {
      kind: 'investigacao',
      description: `A polícia está juntando peças sobre você (suspeita ${Math.round(state.police.suspicion)}). Sem esfriar, vira caso.`,
      sourceLabel: 'Calor policial acumulado',
      severity: state.police.suspicion >= 80 ? 3 : 2,
      monthsLeft: 3,
      orgId,
    });
    if (created) logs.push('Uma investigação começou a se fechar sobre você. Veja a Diplomacia em Família.');
  }

  if (age >= 18 && state.activeRivalConflict) {
    const created = scheduleConsequence(state, {
      kind: 'retaliacao',
      description: `O conflito com rivais em ${state.activeRivalConflict.title.toLowerCase()} não vai ficar só na ameaça.`,
      sourceLabel: 'Conflito territorial ativo',
      severity: 2,
      monthsLeft: 2,
      territoryId: state.activeRivalConflict.territoryId,
      orgId: state.activeRivalConflict.rivalOrgId,
    });
    if (created) logs.push('Rivais preparam uma resposta. Veja a Diplomacia em Família.');
  }

  if (age >= 18 && state.membership && orgId) {
    const rep = state.orgReputations?.[orgId] ?? 50;
    if (rep < 35) {
      const created = scheduleConsequence(state, {
        kind: 'confianca_org',
        description: `Sua reputação com ${orgName(state, orgId)} está em ${Math.round(rep)}. A Família está observando cada passo.`,
        sourceLabel: 'Reputação baixa na organização',
        severity: rep < 20 ? 3 : 2,
        monthsLeft: 3,
        orgId,
      });
      if (created) logs.push('A Família está de olho em você. Veja a Diplomacia em Família.');
    }
  }

  const strained = state.relationships.find(
    (r) =>
      r.alive &&
      (r.role === 'Esposa' || r.role === 'Mãe' || r.role === 'Pai') &&
      r.trust <= 25
  );
  if (strained) {
    const created = scheduleConsequence(state, {
      kind: 'familia',
      description: `${strained.name} não confia mais no que você diz. Isso uma hora explode.`,
      sourceLabel: 'Confiança familiar no limite',
      severity: strained.trust <= 12 ? 3 : 2,
      monthsLeft: 3,
      relationshipId: strained.id,
    });
    if (created) logs.push('Em casa, a confiança está por um fio. Veja a Diplomacia em Família.');
  }

  return logs;
}

/** Escolhas de evento geram repercussões atrasadas, não só efeito imediato. */
export function deriveConsequencesFromEvent(
  state: GameState,
  ev: GameEvent,
  choice: EventChoice,
  effects: EventEffects,
  failed: boolean
): void {
  if (!state.character.alive || state.character.age < 16) return;
  const orgId = state.membership?.orgId;

  if (choice.requiresKillMethod || ev.id.includes('hitorder')) {
    scheduleConsequence(state, {
      kind: 'testemunha',
      description: 'Execução sempre deixa rastro: alguém viu, alguém ouviu, alguém vai falar.',
      sourceLabel: ev.title,
      severity: failed ? 3 : 2,
      monthsLeft: 2,
      orgId,
    });
  } else if (effects.addCharge) {
    scheduleConsequence(state, {
      kind: 'testemunha',
      description: 'Com acusação formal, a polícia procura quem confirme a história.',
      sourceLabel: ev.title,
      severity: 2,
      monthsLeft: 2,
      orgId,
    });
  } else if ((effects.suspicion ?? 0) >= 10) {
    scheduleConsequence(state, {
      kind: 'investigacao',
      description: 'O barulho que você fez chamou atenção de quem não devia.',
      sourceLabel: ev.title,
      severity: (effects.suspicion ?? 0) >= 20 ? 3 : 2,
      monthsLeft: 3,
      orgId,
    });
  }

  if ((effects.territoryInfluenceDelta?.amount ?? 0) > 0) {
    scheduleConsequence(state, {
      kind: 'retaliacao',
      description: 'Território tomado não fica quieto: quem perdeu está contando os dias.',
      sourceLabel: ev.title,
      severity: 2,
      monthsLeft: 2,
      territoryId: effects.territoryInfluenceDelta?.territoryId,
      orgId,
    });
  }

  if (effects.expelOrg || (effects.orgRepDelta && effects.orgRepDelta.amount <= -8)) {
    scheduleConsequence(state, {
      kind: 'confianca_org',
      description: 'A Família não esquece desrespeito — ela anota e cobra depois.',
      sourceLabel: ev.title,
      severity: effects.expelOrg ? 3 : 2,
      monthsLeft: 2,
      orgId: effects.orgRepDelta?.orgId ?? orgId,
    });
  }

  if ((effects.relationshipDelta ?? 0) <= -12 || (effects.trustDelta ?? 0) <= -12) {
    scheduleConsequence(state, {
      kind: 'familia',
      description: 'A mágoa que você plantou vai crescer em silêncio.',
      sourceLabel: ev.title,
      severity: 2,
      monthsLeft: 3,
      relationshipId: effects.targetRelationshipId,
    });
  }

  if ((effects.cash ?? 0) >= 30000 && (ev.category === 'crime' || ev.category === 'organizacao')) {
    scheduleConsequence(state, {
      kind: 'retaliacao',
      description: 'Dinheiro grande faz barulho. Rivais já sabem que você faturou.',
      sourceLabel: ev.title,
      severity: 1,
      monthsLeft: 3,
      orgId,
    });
  }
}

export interface ConsequenceActionResult {
  nextState: GameState;
  message: string;
  success: boolean;
}

/** Mitigação com agência: pagar, intimidar, sumir (adiar) ou encarar. */
export function performConsequenceAction(
  prevState: GameState,
  consequenceId: string,
  action: ConsequenceActionId,
  rng: () => number = Math.random
): ConsequenceActionResult {
  const state = JSON.parse(JSON.stringify(prevState)) as GameState;
  const list = ensureConsequences(state);
  const c = list.find((item) => item.id === consequenceId);
  if (!c || !state.character.alive) {
    return { nextState: state, message: 'Essa repercussão não está mais ativa.', success: false };
  }
  const attr = state.character.attributes;
  const orgId = c.orgId ?? state.membership?.orgId;
  const resolve = () => {
    state.consequences = list.filter((item) => item.id !== c.id);
    state.consequencesResolved = (state.consequencesResolved ?? 0) + 1;
  };

  if (action === 'pagar') {
    if (!spend(state, c.mitigationCost)) {
      return {
        nextState: prevState,
        message: `Você precisa de ${fmtMoney(c.mitigationCost)} para resolver isso no dinheiro.`,
        success: false,
      };
    }
    resolve();
    let extra = '';
    if (c.kind === 'investigacao' || c.kind === 'testemunha') {
      state.police.suspicion = clamp(state.police.suspicion - 12, 0, state.police.fugitive ? 200 : 100);
      if (state.police.suspicion < 40) state.police.underInvestigation = false;
      extra = ' Advogado e contatos esfriaram o caso.';
    } else if (c.kind === 'confianca_org' || c.kind === 'retaliacao' || c.kind === 'suspeita_morte') {
      addOrgRep(state, orgId, 6);
      extra =
        c.kind === 'suspeita_morte'
          ? ' A indenização e os contatos certos enterraram a apuração interna.'
          : ` ${orgName(state, orgId)} registrou o gesto.`;
    } else if (c.kind === 'familia') {
      const fam = familyTarget(state, c.relationshipId);
      if (fam) {
        fam.relation = clamp(fam.relation + 12);
        fam.trust = clamp(fam.trust + 10);
      }
      extra = ' Presença e apoio de verdade, não só promessa.';
    }
    const message = `Você resolveu "${c.title.toLowerCase()}" por ${fmtMoney(c.mitigationCost)}.${extra}`;
    pushTimeline(state, KIND_META[c.kind].category, 'Repercussão resolvida', message);
    return { nextState: state, message, success: true };
  }

  if (action === 'intimidar') {
    const chance = clamp(0.35 + (attr.reputacao - 50) * 0.004 + (attr.inteligencia - 50) * 0.002, 0.15, 0.8);
    if (rng() < chance) {
      resolve();
      attr.reputacao = clamp(attr.reputacao + 2);
      attr.lealdade = attr.reputacao;
      // Intimidação funciona, mas deixa testemunha do recado.
      scheduleConsequence(state, {
        kind: 'testemunha',
        description: 'Quem recebeu seu recado contou para alguém. O silêncio comprado no medo vaza.',
        sourceLabel: 'Intimidação',
        severity: 1,
        monthsLeft: 3,
        orgId,
        silent: true,
      });
      const message = `Seu recado foi entendido. "${c.title}" morreu no medo — mas alguém viu você dar o recado.`;
      pushTimeline(state, KIND_META[c.kind].category, 'Repercussão intimidada', message);
      return { nextState: state, message, success: true };
    }
    c.severity = Math.min(3, c.severity + 1) as 1 | 2 | 3;
    c.mitigationCost = Math.round(c.mitigationCost * 1.4);
    c.monthsLeft = Math.max(1, c.monthsLeft);
    state.police.suspicion = clamp(state.police.suspicion + 6, 0, state.police.fugitive ? 200 : 100);
    const message = `A intimidação falhou: agora "${c.title.toLowerCase()}" ficou mais grave e mais cara de resolver.`;
    pushTimeline(state, KIND_META[c.kind].category, 'Intimidação falhou', message);
    return { nextState: state, message, success: false };
  }

  if (action === 'sumir') {
    if ((c.delayedCount ?? 0) >= 2) {
      return {
        nextState: prevState,
        message: 'Você já sumiu demais. Não há mais onde se esconder dessa.',
        success: false,
      };
    }
    const cost = Math.round(c.mitigationCost / 2);
    if (!spend(state, cost)) {
      return {
        nextState: prevState,
        message: `Sumir por um tempo custa ${fmtMoney(cost)} e você não tem isso agora.`,
        success: false,
      };
    }
    c.delayedCount = (c.delayedCount ?? 0) + 1;
    c.monthsLeft += 2;
    attr.felicidade = clamp(attr.felicidade - 4);
    if (c.kind === 'investigacao' || c.kind === 'testemunha') {
      state.police.suspicion = clamp(state.police.suspicion - 8, 0, state.police.fugitive ? 200 : 100);
    }
    const message = `Você sumiu do mapa por ${fmtMoney(cost)}. "${c.title}" foi adiada, não resolvida.`;
    pushTimeline(state, KIND_META[c.kind].category, 'Repercussão adiada', message);
    return { nextState: state, message, success: true };
  }

  // encarar: golpe reduzido agora, sem cadeia
  resolve();
  const message = triggerConsequence(state, c, 0.5);
  return {
    nextState: state,
    message: `Você encarou de frente, nos seus termos. ${message}`,
    success: true,
  };
}

/**
 * Matar um membro da Família abre apuração interna: repercussão de suspeita
 * em Diplomacia, com prazo e mitigações (pagar indenização, intimidar quem
 * apura, sumir ou encarar o julgamento reduzido). Uma por vítima.
 */
export function scheduleFamilyMurderSuspicion(
  state: GameState,
  victim: { id: string; name: string; orgId?: string; rankLabel?: string; severity: 1 | 2 | 3 }
): PendingConsequence | null {
  return scheduleConsequence(state, {
    kind: 'suspeita_morte',
    title: `Suspeito da morte de ${victim.name}`,
    description: `${victim.name}${victim.rankLabel ? `, ${victim.rankLabel} da Família,` : ''} apareceu morto e os olhares se voltaram para você. A apuração interna já começou: sem reagir, o julgamento da Família vem no prazo.`,
    sourceLabel: `Morte de ${victim.name}`,
    severity: victim.severity,
    monthsLeft: 3,
    orgId: victim.orgId ?? state.membership?.orgId,
    relationshipId: victim.id,
  });
}
