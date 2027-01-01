import { CLOTHING_CATALOG } from './constants';
import {
  DynastyState,
  GameState,
  PoliticalContact,
  PoliticalContactRole,
  RivalTerritoryConflict,
} from './types';

function clampVal(v: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

/* ============================================================================
 * 1. SISTEMA DE INFLUÊNCIA POLÍTICA & SUBORNO (MENU JURÍDICO)
 * ============================================================================ */

export function createInitialPoliticalContacts(): PoliticalContact[] {
  return [
    {
      id: 'delegado',
      roleTitle: 'Delegado Seccional',
      name: 'Armando Couto',
      age: 48,
      gender: 'M',
      personality: 'Pragmático',
      department: '1ª Delegacia Seccional Metropolitana',
      bio: 'Veterano da polícia judiciária com controle direto sobre inquéritos, escutas telefônicas e relatórios de inteligência.',
      avatar: {
        gender: 'M',
        faceShape: 'quadrado',
        skinTone: '#D19E78',
        eyeColor: '#2B3A42',
        eyeShape: 'focado',
        eyebrowStyle: 'espessa',
        noseShape: 'classico',
        mouthShape: 'firme',
        earShape: 'natural',
        hairStyle: 'executivo',
        hairColor: '#3B3632',
        facialHair: 'bigode',
        facialMark: 'olheiras',
        agingLevel: 'maduro',
        outfit: 'blazer',
        accessory: 'nenhum',
        bgTone: '#1B2230',
      },
      influence: 0,
      bribeCost: 8500,
      favorCost: 14000,
      favorLabel: 'Abafar Inquérito (-28 Suspeita)',
      passiveSummary: 'Reduz suspeita por rodada a partir de 40% de influência.',
    },
    {
      id: 'juiz',
      roleTitle: 'Desembargador',
      name: 'Eurico Nogueira',
      age: 57,
      gender: 'M',
      personality: 'Calculista',
      department: '3ª Vara Criminal & Tribunal de Recursos',
      bio: 'Magistrado influente nos bastidores do Fórum, respeitado por advogados criminalistas e decisivo em julgamentos e condicionais.',
      avatar: {
        gender: 'M',
        faceShape: 'alongado',
        skinTone: '#EAC0A2',
        eyeColor: '#4A4E54',
        eyeShape: 'profundo',
        eyebrowStyle: 'arqueada',
        noseShape: 'afilado',
        mouthShape: 'firme',
        earShape: 'natural',
        hairStyle: 'slicked',
        hairColor: '#9CA3AF',
        facialHair: 'nenhum',
        facialMark: 'nenhuma',
        agingLevel: 'veterano',
        outfit: 'terno',
        accessory: 'oculos',
        bgTone: '#1F1B24',
      },
      influence: 0,
      bribeCost: 16000,
      favorCost: 24000,
      favorLabel: 'Favorecer Processo / Pena',
      passiveSummary: 'Reforça sua defesa em julgamentos e pedidos de condicional.',
    },
    {
      id: 'politico',
      roleTitle: 'Deputado Estadual',
      name: 'Gastão Pinheiro',
      age: 51,
      gender: 'M',
      personality: 'Ambicioso',
      department: 'Assembleia Legislativa · Comissão de Finanças',
      bio: 'Articulador político com trânsito livre na Fazenda e em licitações públicas, sempre aberto a alianças financeiras discretas.',
      avatar: {
        gender: 'M',
        faceShape: 'oval',
        skinTone: '#D19E78',
        eyeColor: '#3E2723',
        eyeShape: 'amendoado',
        eyebrowStyle: 'natural',
        noseShape: 'largo',
        mouthShape: 'sorriso',
        earShape: 'natural',
        hairStyle: 'topete',
        hairColor: '#272320',
        facialHair: 'cavanhaque',
        facialMark: 'sinais',
        agingLevel: 'maduro',
        outfit: 'gala',
        accessory: 'nenhum',
        bgTone: '#241E14',
      },
      influence: 0,
      bribeCost: 12000,
      favorCost: 20000,
      favorLabel: 'Blindar Negócios (3 rodadas)',
      passiveSummary: 'Reduz fiscalização da Receita e amplia sua credibilidade pública.',
    },
  ];
}

export function getPoliticalContacts(state: GameState): PoliticalContact[] {
  const defaults = createInitialPoliticalContacts();
  if (state.police.politicalContacts && state.police.politicalContacts.length === 3) {
    return state.police.politicalContacts.map((saved) => {
      const base = defaults.find((d) => d.id === saved.id);
      if (!base) return saved;
      return {
        ...base,
        ...saved,
        name: base.name,
        roleTitle: base.roleTitle,
        avatar: saved.avatar ?? base.avatar,
        age: saved.age ?? base.age,
        gender: saved.gender ?? base.gender,
        personality: saved.personality ?? base.personality,
        department: saved.department ?? base.department,
        bio: saved.bio ?? base.bio,
      };
    });
  }
  return defaults;
}

export function getContactInfluence(state: GameState, role: PoliticalContactRole): number {
  const contact = getPoliticalContacts(state).find((c) => c.id === role);
  return clampVal(contact?.influence ?? 0, 0, 100);
}

/** Bônus passivo de defesa judicial concedido pelo Juiz da Vara Criminal (0 a +22%) */
export function getPoliticalTrialBonus(state: GameState): number {
  const judgeInf = getContactInfluence(state, 'juiz');
  if (judgeInf < 25) return 0;
  return Math.round((judgeInf / 100) * 22);
}

/** Redução mensal automática de suspeita concedida pelo Delegado Seccional (0 a 5) */
export function getPoliticalMonthlySuspicionRelief(state: GameState): number {
  const inf = getContactInfluence(state, 'delegado');
  if (inf < 40) return 0;
  if (inf >= 80) return 5;
  if (inf >= 60) return 3;
  return 2;
}

/** Multiplicador de risco fiscal concedido pelo Deputado Estadual (0.55 a 1.0) */
export function getPoliticalReceitaMultiplier(state: GameState): number {
  const shieldMonths = state.police.politicalBusinessShieldMonths ?? 0;
  const polInf = getContactInfluence(state, 'politico');
  let mult = 1;
  if (polInf >= 30) {
    mult -= Math.min(0.28, (polInf / 100) * 0.28);
  }
  if (shieldMonths > 0) {
    mult -= 0.25;
  }
  return Math.max(0.45, Number(mult.toFixed(2)));
}

/* ============================================================================
 * 2. ECONOMIA DE ESTILO DE VIDA, PRESTÍGIO SOCIAL & OSTENTAÇÃO
 * ============================================================================ */

export interface LifestyleStatus {
  prestigeScore: number; // 0-100
  prestigeTierLabel: string;
  wardrobeScore: number; // 0-30
  propertyScore: number; // 0-40
  vehicleScore: number; // 0-30
  /** Atributo de Lazer (0-100) adquirido principalmente por veículos e conforto residencial */
  lazerScore: number;
  /** Atributo de Descanso (0-100) adquirido por imóveis e residências próprias */
  descansoScore: number;
  /** Bônus mensal passivo de Felicidade obtido pelo Lazer dos bens */
  monthlyLeisureHappinessGain: number;
  /** Bônus mensal passivo de Saúde obtido pelo Descanso dos imóveis */
  monthlyRestHealthGain: number;
  legalCoverScore: number; // 0-100
  ostentationRisk: number; // 0-100 (luxury without legal cover)
  ostentationLabel: 'Discreto' | 'Chamativo' | 'Exposto';
  monthlyOstentationSuspicion: number; // 0-5
  loanLimitMultiplier: number; // 1.0 - 1.45
  socialCharmBonus: number; // 0 - 14
  summitCredibilityBonus: number; // 0 - 12
}

export interface AssetQualityPurchaseBonus {
  qualityLabel: string;
  saudeGain: number;
  felicidadeGain: number;
}

/** Ganho de Saúde e Felicidade ao comprar um imóvel, proporcional à qualidade do imóvel */
export function getPropertyPurchaseQualityGains(value: number): AssetQualityPurchaseBonus {
  const safeVal = Math.max(0, value);
  if (safeVal >= 400000) {
    return { qualityLabel: 'Luxo', saudeGain: 12, felicidadeGain: 14 };
  }
  if (safeVal >= 180000) {
    return { qualityLabel: 'Alto Padrão', saudeGain: 9, felicidadeGain: 10 };
  }
  if (safeVal >= 75000) {
    return { qualityLabel: 'Confortável', saudeGain: 6, felicidadeGain: 7 };
  }
  return { qualityLabel: 'Simples', saudeGain: 3, felicidadeGain: 4 };
}

/** Ganho de Saúde e Felicidade ao comprar um veículo, proporcional à qualidade do veículo */
export function getVehiclePurchaseQualityGains(value: number): AssetQualityPurchaseBonus {
  const safeVal = Math.max(0, value);
  if (safeVal >= 120000) {
    return { qualityLabel: 'Luxo', saudeGain: 10, felicidadeGain: 14 };
  }
  if (safeVal >= 55000) {
    return { qualityLabel: 'Esportivo', saudeGain: 7, felicidadeGain: 10 };
  }
  if (safeVal >= 20000) {
    return { qualityLabel: 'Intermediário', saudeGain: 4, felicidadeGain: 7 };
  }
  return { qualityLabel: 'Popular', saudeGain: 2, felicidadeGain: 4 };
}

/** Pontos de Descanso (conforto residencial) gerados por um imóvel */
export function getPropertyRestBonus(value: number, forRent = false, condition = 100): number {
  const safeVal = Math.max(0, value);
  const raw = Math.min(45, Math.max(10, Math.round(10 + (safeVal / 420000) * 35)));
  const condMult = Math.max(0.35, Math.min(1, condition / 100));
  const useMult = forRent ? 0.35 : 1;
  return Math.max(3, Math.round(raw * condMult * useMult));
}

/** Pontos de Lazer gerados por um veículo ativo */
export function getVehicleLeisureBonus(value: number, irreparable = false, condition = 100): number {
  if (irreparable) return 0;
  const safeVal = Math.max(0, value);
  const raw = Math.min(40, Math.max(8, Math.round(8 + (safeVal / 160000) * 32)));
  const condMult = Math.max(0.4, Math.min(1, condition / 100));
  return Math.max(3, Math.round(raw * condMult));
}

export function calculateLifestyleStatus(state: GameState): LifestyleStatus {
  const outfitId = state.character.avatar.outfit;
  const outfitItem = CLOTHING_CATALOG.find((c) => c.outfitId === outfitId);

  let wardrobeScore = 4;
  if (outfitItem) {
    if (outfitItem.storeId === 'luxo') wardrobeScore = 28;
    else if (outfitItem.storeId === 'executiva') wardrobeScore = 18;
    else wardrobeScore = 10;
  } else if (outfitId === 'gala' || outfitId === 'terno_seda' || outfitId === 'sobretudo') {
    wardrobeScore = 26;
  } else if (outfitId === 'terno' || outfitId === 'blazer' || outfitId === 'colete_social') {
    wardrobeScore = 16;
  }

  const totalPropertyValue = state.finances.properties.reduce((sum, p) => sum + Math.max(0, p.value), 0);
  const propertyScore = clampVal(Math.round((totalPropertyValue / 850000) * 40), 0, 40);

  const activeVehicles = state.finances.vehicles.filter((v) => !v.irreparable);
  const totalVehicleValue = activeVehicles.reduce((sum, v) => sum + Math.max(0, v.value), 0);
  const vehicleScore = clampVal(Math.round((totalVehicleValue / 280000) * 30), 0, 30);

  // Descanso vem dos imóveis adquiridos (maior peso para residências de uso próprio)
  const rawDescanso = state.finances.properties.reduce(
    (sum, p) => sum + getPropertyRestBonus(p.value, p.forRent, p.condition),
    0
  );
  const descansoScore = clampVal(rawDescanso, 0, 100);

  // Lazer vem principalmente dos veículos ativos + bônus de conforto de imóveis próprios
  const vehicleLeisure = activeVehicles.reduce(
    (sum, v) => sum + getVehicleLeisureBonus(v.value, v.irreparable, v.condition),
    0
  );
  const homeLeisureBonus = Math.round(
    state.finances.properties
      .filter((p) => !p.forRent)
      .reduce((sum, p) => sum + getPropertyRestBonus(p.value, false, p.condition) * 0.25, 0)
  );
  const lazerScore = clampVal(vehicleLeisure + homeLeisureBonus, 0, 100);

  const monthlyLeisureHappinessGain =
    lazerScore >= 75 ? 3 : lazerScore >= 40 ? 2 : lazerScore >= 15 ? 1 : 0;
  const monthlyRestHealthGain =
    descansoScore >= 75 ? 3 : descansoScore >= 40 ? 2 : descansoScore >= 15 ? 1 : 0;

  // Sistema de prestígio e ostentação removido: mantemos apenas descanso/lazer e cobertura legal básica
  const prestigeScore = 0;
  const prestigeTierLabel = '';

  let legalCoverScore = 0;
  if (state.character.job) {
    legalCoverScore += Math.min(40, Math.round(state.character.job.salary / 1600) + (state.character.jobAsCover ? 14 : 6));
  }
  const cleanBusinesses = state.businesses.filter((b) => !b.illicitFront).length;
  const accountedBusinesses = state.businesses.filter((b) => Boolean(b.accountant)).length;
  legalCoverScore += cleanBusinesses * 18 + accountedBusinesses * 10;
  legalCoverScore += Math.round(getContactInfluence(state, 'politico') * 0.25);
  legalCoverScore = clampVal(legalCoverScore, 0, 100);

  const ostentationRisk = 0;
  const ostentationLabel: LifestyleStatus['ostentationLabel'] = 'Discreto';
  const monthlyOstentationSuspicion = 0;
  const loanLimitMultiplier = 1;
  const socialCharmBonus = 0;
  const summitCredibilityBonus = 0;

  return {
    prestigeScore,
    prestigeTierLabel,
    wardrobeScore,
    propertyScore,
    vehicleScore,
    lazerScore,
    descansoScore,
    monthlyLeisureHappinessGain,
    monthlyRestHealthGain,
    legalCoverScore,
    ostentationRisk,
    ostentationLabel,
    monthlyOstentationSuspicion,
    loanLimitMultiplier,
    socialCharmBonus,
    summitCredibilityBonus,
  };
}

/* ============================================================================
 * 3. RIVALIDADES E GUERRAS VIVAS NO MAPA TERRITORIAL
 * ============================================================================ */

export interface RivalMapSimulationResult {
  logs: string[];
  newConflict: RivalTerritoryConflict | null;
  expiredConflictMessage: string | null;
}

export function simulateRivalTerritoryDynamics(
  state: GameState,
  rng: () => number = Math.random
): RivalMapSimulationResult {
  const logs: string[] = [];
  let newConflict: RivalTerritoryConflict | null = null;
  let expiredConflictMessage: string | null = null;

  if (state.character.age < 18 || state.territories.length === 0 || state.organizations.length < 2) {
    return { logs, newConflict, expiredConflictMessage };
  }

  const playerOrgId = state.membership?.orgId ?? null;
  const rivalOrgs = state.organizations.filter((o) => o.id !== playerOrgId);

  // 1) Tick existing active rival conflict countdown; if ignored until expiry, rivals seize advantage
  if (state.activeRivalConflict) {
    state.activeRivalConflict.monthsLeft -= 1;
    if (state.activeRivalConflict.monthsLeft <= 0) {
      const target = state.territories.find((t) => t.id === state.activeRivalConflict?.territoryId);
      const rival = state.organizations.find((o) => o.id === state.activeRivalConflict?.rivalOrgId);
      if (target && state.activeRivalConflict.kind !== 'truce_offer') {
        target.playerControl = clampVal(target.playerControl - 14, 0, 100);
        target.disputeLevel = clampVal(target.disputeLevel + 10, 0, 100);
        if (target.playerControl < 45 && rival) {
          target.dominantOrgId = rival.id;
        }
        expiredConflictMessage = `Sem resposta à ofensiva de ${rival?.name || 'rivais'} em ${target.name}, seu domínio caiu para ${target.playerControl}%.`;
        logs.push(expiredConflictMessage);
      } else if (target && rival) {
        expiredConflictMessage = `A proposta de trégua de ${rival.name} em ${target.name} expirou sem acordo.`;
      }
      state.activeRivalConflict = null;
    }
  }

  // 2) Ambient rival-vs-rival street movements across the state map (every 2 months)
  if (state.fortnightsElapsed % 2 === 0 && rivalOrgs.length >= 2 && rng() < 0.55) {
    const nonPlayerTerritories = state.territories.filter((t) => t.playerControl < 50);
    if (nonPlayerTerritories.length > 0) {
      const pickedTerritory = nonPlayerTerritories[Math.floor(rng() * nonPlayerTerritories.length)];
      const challenger = rivalOrgs.find((o) => o.id !== pickedTerritory.dominantOrgId) || rivalOrgs[0];
      const defender = state.organizations.find((o) => o.id === pickedTerritory.dominantOrgId);

      if (challenger && defender && challenger.id !== defender.id) {
        if (rng() < 0.45) {
          pickedTerritory.dominantOrgId = challenger.id;
          pickedTerritory.disputeLevel = clampVal(pickedTerritory.disputeLevel + 14, 0, 100);
          const msg = `${challenger.name} avançou sobre ${pickedTerritory.name}, desalojando pontos de ${defender.name}.`;
          logs.push(msg);
          state.rivalActivityLog = [msg, ...(state.rivalActivityLog || [])].slice(0, 6);
        } else {
          pickedTerritory.disputeLevel = clampVal(pickedTerritory.disputeLevel + 8, 0, 100);
          const msg = `Tensão elevada em ${pickedTerritory.name}: patrulhas de ${challenger.name} pressionam ${defender.name}.`;
          state.rivalActivityLog = [msg, ...(state.rivalActivityLog || [])].slice(0, 6);
        }
      }
    }
  }

  // 3) Spawn a direct rival conflict against player-controlled or hot turf (only when free, in a Mafia, and no conflict active)
  if (
    !state.activeRivalConflict &&
    state.membership &&
    !state.police.imprisoned &&
    rivalOrgs.length > 0 &&
    rng() < 0.24
  ) {
    const playerTurfs = state.territories.filter((t) => t.playerControl >= 25);
    const hotTurf =
      playerTurfs.find((t) => t.disputeLevel >= 35) ||
      playerTurfs[Math.floor(rng() * playerTurfs.length)] ||
      state.territories.find((t) => t.disputeLevel >= 35);

    if (hotTurf) {
      const rival =
        rivalOrgs.find((o) => o.id === hotTurf.dominantOrgId) ||
        rivalOrgs[Math.floor(rng() * rivalOrgs.length)];
      const roll = rng();
      if (hotTurf.disputeLevel >= 35 && roll < 0.36) {
        newConflict = {
          id: `rival_truce_${state.fortnightsElapsed}_${hotTurf.id}`,
          territoryId: hotTurf.id,
          rivalOrgId: rival.id,
          kind: 'truce_offer',
          title: `Proposta de Trégua em ${hotTurf.name}`,
          description: `Emissários de ${rival.name} propuseram dividir as rotas comerciais de ${hotTurf.name} para encerrar os confrontos e baixar a pressão policial.`,
          offeredAmount: 5000,
          monthsLeft: 3,
        };
      } else if (hotTurf.playerControl >= 30 && roll < 0.72) {
        newConflict = {
          id: `rival_raid_${state.fortnightsElapsed}_${hotTurf.id}`,
          territoryId: hotTurf.id,
          rivalOrgId: rival.id,
          kind: 'raid',
          title: `Incursão Rival em ${hotTurf.name}`,
          description: `Homens armados de ${rival.name} estão testando as fronteiras de ${hotTurf.name}. Defenda o bairro antes que tomem seus pontos de cobrança.`,
          monthsLeft: 2,
        };
      } else {
        newConflict = {
          id: `rival_ambush_${state.fortnightsElapsed}_${hotTurf.id}`,
          territoryId: hotTurf.id,
          rivalOrgId: rival.id,
          kind: 'ambush',
          title: `Emboscada Planejada em ${hotTurf.name}`,
          description: `Informantes avisaram que ${rival.name} montou uma tocaia nas docas e travessas de ${hotTurf.name} contra seus cobradores.`,
          monthsLeft: 2,
        };
      }

      state.activeRivalConflict = newConflict;
      const feedLine = `${newConflict.title} (${rival.name}).`;
      state.rivalActivityLog = [feedLine, ...(state.rivalActivityLog || [])].slice(0, 6);
      logs.push(`Alerta territorial: ${newConflict.title}.`);
    }
  }

  return { logs, newConflict, expiredConflictMessage };
}

/* ============================================================================
 * 4. LEGADO & ÁRVORE GENEALÓGICA DA DINASTIA
 * ============================================================================ */

export function createInitialDynasty(lastName: string): DynastyState {
  return {
    familyName: lastName || 'Bellini',
    streetRespect: 10,
    ancestors: [],
    inheritedEnemies: [],
    totalAccumulatedWealth: 0,
  };
}

export function getDynastyState(state: GameState): DynastyState {
  if (state.dynasty) return state.dynasty;
  return createInitialDynasty(state.character.lastName);
}

/** Calcula o peso narrativo do sobrenome da dinastia na cidade */
export function getDynastyReputationTitle(streetRespect: number, generations: number): string {
  if (streetRespect >= 85 || generations >= 4) return 'Dinastia Lendária';
  if (streetRespect >= 60 || generations >= 3) return 'Sobrenome Temido';
  if (streetRespect >= 35 || generations >= 2) return 'Família Tradicional';
  return 'Nova Linhagem';
}
