import { assetPath } from './assetPath';
import {
  AccountantBenefitsLevel,
  AccountantTier,
  AchievementDef,
  AgencyTierId,
  AvatarConfig,
  BirthEraDef,
  BusinessCategory,
  ClothingCatalogItem,
  ClothingStoreDef,
  DealershipTierId,
  DoctorProfileDef,
  FoodPlanId,
  GiftItemDef,
  GymPlanId,
  HealthPlanId,
  IllnessSeverity,
  KillMethodDef,
  LawyerTier,
  MafiaMissionDef,
  MafiaRank,
  MedicalSpecialtyId,
  OrgCountryCode,
  Organization,
  PsychologistProfileDef,
  Territory,
  UniversityCourse,
  VehicleKind,
} from './types';

/** Versão atual do jogo (fonte única para exibição na interface) */
export const GAME_VERSION = '0.3';
export const GAME_VERSION_LABEL = `v${GAME_VERSION}`;

export const SAVE_STORAGE_KEY = 'mafia_life_imperio_save_v1';
export const SAVES_LIST_STORAGE_KEY = 'mafia_life_imperio_saves_v2';
export const ACTIVE_SAVE_ID_KEY = 'mafia_life_imperio_active_id_v2';

/** Era padrão (1942 -> 18 anos em 1960) e eras selecionáveis na criação do personagem */
export const GAME_START_YEAR = 1942;
export const MIN_GAME_YEAR = 1960;
export const MAX_GAME_YEAR = 2085;

export const BIRTH_ERAS: BirthEraDef[] = [
  {
    id: 'era_1942',
    label: 'Era Clássica (1942)',
    birthYear: 1942,
    adultYear: 1960,
    subtitle: '18 anos em 1960 · Pós-Guerra em New Nort',
    description: 'Cresça na transição industrial do Brasil e entre para a Família no estilo clássico dos anos 60.',
  },
  {
    id: 'era_1952',
    label: 'Era de Ouro (1952)',
    birthYear: 1952,
    adultYear: 1970,
    subtitle: '18 anos em 1970 · Expansão Urbana e Cassinos',
    description: 'Juventude na década de 70 com grandes obras, contrabando rodoviário e novos bancos.',
  },
  {
    id: 'era_1962',
    label: 'Era de Ferro (1962)',
    birthYear: 1962,
    adultYear: 1980,
    subtitle: '18 anos em 1980 · Guerras de Território',
    description: 'Anos 80 turbulentos com disputas ferozes de bairros, inflação e títulos da cidade.',
  },
  {
    id: 'era_1972',
    label: 'Era Moderna (1972)',
    birthYear: 1972,
    adultYear: 1990,
    subtitle: '18 anos em 1990 · Mercado Financeiro e Tecnologia',
    description: 'Entre na maioridade nos anos 90 com fundos imobiliários, telecom e grandes condomínios.',
  },
];

export const NOMINEE_FEE_RATE = 0.12;

export const LARANJA_EXTERNAL_NAMES = [
  'Osvaldo "Despachante" Teixeira',
  'Valdir Nogueira',
  'Cláudia Peixoto',
  'Mário "Cartório" Siqueira',
  'Nélson Bastos',
];

export const MONTH_NAMES_FULL = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
] as const;

export const MAFIA_RANKS: MafiaRank[] = [
  'Associado',
  'Soldado',
  'Caporegime',
  'Subchefe',
  'Conselheiro',
  'Chefe',
];

/** País representado por cada Família da máfia (todas de origem italiana) */
export const ORG_COUNTRY_INFO: Record<string, { code: OrgCountryCode; name: string }> = {
  belladonna: { code: 'IT', name: 'Itália · Sicília' },
  ndrangheta: { code: 'IT', name: 'Itália · Calábria' },
  camorra: { code: 'IT', name: 'Itália · Nápoles' },
};

/**
 * Cargos padronizados da máfia italiana (6 posições idênticas em todas as famílias).
 */
const STANDARD_ITALIAN_MAFIA_RANKS: Record<MafiaRank, string> = {
  Associado: 'Associado',
  Soldado: 'Soldado',
  Caporegime: 'Caporegime',
  Subchefe: 'Subchefe',
  Conselheiro: 'Consigliere',
  Chefe: 'Don',
};

export const ORG_RANK_TITLES: Record<string, Record<MafiaRank, string>> = {
  belladonna: { ...STANDARD_ITALIAN_MAFIA_RANKS },
  ndrangheta: { ...STANDARD_ITALIAN_MAFIA_RANKS },
  camorra: { ...STANDARD_ITALIAN_MAFIA_RANKS },
};

export function getOrgCountryInfo(
  orgId?: string | null,
  fallbackCode?: OrgCountryCode
): { code: OrgCountryCode; name: string } {
  if (orgId && ORG_COUNTRY_INFO[orgId]) {
    return ORG_COUNTRY_INFO[orgId];
  }
  if (fallbackCode) {
    const match = Object.values(ORG_COUNTRY_INFO).find((c) => c.code === fallbackCode);
    if (match) return match;
  }
  return ORG_COUNTRY_INFO.belladonna;
}

export function getOrgRankLabel(rank: MafiaRank, orgId?: string | null): string {
  if (orgId && ORG_RANK_TITLES[orgId]?.[rank]) {
    return ORG_RANK_TITLES[orgId][rank];
  }
  return ORG_RANK_TITLES.belladonna[rank] || rank;
}

export function getOrgRankLadder(
  orgId?: string | null
): Array<{ rank: MafiaRank; label: string }> {
  return MAFIA_RANKS.map((rank) => ({
    rank,
    label: getOrgRankLabel(rank, orgId),
  }));
}

export const RANK_REQUIREMENTS: Record<
  MafiaRank,
  {
    minReputacao: number;
    minLoyalty: number;
    minMissions: number;
    minMonthsInOrg: number;
    minNotoriety: number;
    stipend: number;
  }
> = {
  Associado: { minReputacao: 0, minLoyalty: 0, minMissions: 0, minMonthsInOrg: 0, minNotoriety: 0, stipend: 3600 },
  Soldado: { minReputacao: 35, minLoyalty: 40, minMissions: 14, minMonthsInOrg: 20, minNotoriety: 18, stipend: 11500 },
  Caporegime: { minReputacao: 66, minLoyalty: 68, minMissions: 34, minMonthsInOrg: 60, minNotoriety: 40, stipend: 28000 },
  Subchefe: { minReputacao: 82, minLoyalty: 82, minMissions: 58, minMonthsInOrg: 108, minNotoriety: 65, stipend: 62000 },
  Conselheiro: { minReputacao: 92, minLoyalty: 92, minMissions: 86, minMonthsInOrg: 156, minNotoriety: 84, stipend: 105000 },
  Chefe: { minReputacao: 96, minLoyalty: 95, minMissions: 115, minMonthsInOrg: 192, minNotoriety: 94, stipend: 195000 },
};

/** Porcentagem de tributo cobrada pela máfia sobre todo lucro do jogador */
export const MAFIA_TRIBUTE_RATE: Record<MafiaRank, number> = {
  Associado: 0.3,
  Soldado: 0.20,
  Caporegime: 0.15,
  Subchefe: 0.10,
  Conselheiro: 0.05,
  Chefe: 0,
};

/** Cargo mínimo exigido para operar ações em Territórios */
export const TERRITORY_MIN_RANK: MafiaRank = 'Caporegime';

/** Estilo de operação característico de cada patente na hierarquia */
export const RANK_OPERATION_PROFILE: Record<MafiaRank, { modeTitle: string; modeSummary: string }> = {
  Associado: {
    modeTitle: 'Operações de Rua & Despacho',
    modeSummary: 'Rotas discretas, vigia de viaturas e pequenas cobranças de bairro.',
  },
  Soldado: {
    modeTitle: 'Operações Táticas',
    modeSummary: 'Mira tática, escolta de carga, sabotagens e cobrança armada.',
  },
  Caporegime: {
    modeTitle: 'Comando de Equipe',
    modeSummary: 'Alocação de especialistas em frentes táticas e controle de esquemas.',
  },
  Subchefe: {
    modeTitle: 'Bastidores & Alta Negociação',
    modeSummary: 'Contratos pesados, subornos estratégicos e expurgo de infiltrados.',
  },
  Conselheiro: {
    modeTitle: 'Engenharia Financeira & Tribunais',
    modeSummary: 'Lavagem offshore, acordos sigilosos e mediação entre cúpulas.',
  },
  Chefe: {
    modeTitle: 'Comando Supremo do Império',
    modeSummary: 'Decretos soberanos, monopólio portuário e alianças internacionais.',
  },
};

export const MAFIA_MISSIONS_BY_RANK: Record<MafiaRank, MafiaMissionDef[]> = {
  Associado: [],
  Soldado: [],
  Caporegime: [],
  Subchefe: [],
  Conselheiro: [],
  Chefe: [],
};

export const ACCOUNTANT_TIERS: Record<
  AccountantTier,
  {
    label: string;
    hiringFee: number;
    monthlySalary: number;
    competence: number;
    initialLoyalty: number;
    description: string;
  }
> = {
  junior: {
    label: 'Contador Júnior',
    hiringFee: 850,
    monthlySalary: 320,
    competence: 55,
    initialLoyalty: 58,
    description: 'Custo acessível para pequenos negócios, ideal para iniciar a blindagem fiscal.',
  },
  senior: {
    label: 'Contador Sênior',
    hiringFee: 2200,
    monthlySalary: 780,
    competence: 76,
    initialLoyalty: 66,
    description: 'Excelente custo-benefício entre honorários por rodada e proteção contábil.',
  },
  especialista: {
    label: 'Auditor Especialista',
    hiringFee: 4800,
    monthlySalary: 1500,
    competence: 94,
    initialLoyalty: 75,
    description: 'Mestre em contabilidade paralela com baixíssimo risco ao fisco de New Nort.',
  },
};

export const ACCOUNTANT_BENEFITS: Record<
  AccountantBenefitsLevel,
  { label: string; extraMonthlyCost: number; loyaltyTargetBonus: number }
> = {
  0: { label: 'Apenas Salário', extraMonthlyCost: 0, loyaltyTargetBonus: -10 },
  1: { label: 'Plano de Saúde', extraMonthlyCost: 180, loyaltyTargetBonus: 8 },
  2: { label: 'Plano + Bônus', extraMonthlyCost: 420, loyaltyTargetBonus: 22 },
  3: { label: 'Participação Exclusiva', extraMonthlyCost: 820, loyaltyTargetBonus: 36 },
};

/**
 * Tons de pele do jogo, na numeração original escolhida por Guilherme:
 * ficam o tom 1, o tom 2, o tom 6 e o tom 7. Os tons 3, 4, 5 e 8 foram
 * removidos na décima quarta rodada e saves antigos migram para o tom
 * mantido mais próximo.
 */
export const AVATAR_SKIN_TONE_OPTIONS = [
  { number: 1, color: '#F5D0B5' },
  { number: 2, color: '#E2B493' },
  { number: 6, color: '#EAC0A2' },
  { number: 7, color: '#D19E78' },
] as const;

export const AVATAR_SKIN_TONES: string[] = AVATAR_SKIN_TONE_OPTIONS.map((tone) => tone.color);

function skinToneChannels(color: string): [number, number, number] | null {
  const match = /^#([0-9a-f]{6})$/i.exec(color.trim());
  if (!match) return null;
  const value = Number.parseInt(match[1], 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** Converte qualquer tom removido ou antigo para o tom mantido mais próximo. */
export function normalizeAvatarSkinTone(color: string | undefined): string {
  if (color && AVATAR_SKIN_TONES.includes(color)) return color;
  const channels = color ? skinToneChannels(color) : null;
  if (!channels) return AVATAR_SKIN_TONES[1];
  let nearest = AVATAR_SKIN_TONES[1];
  let nearestDistance = Number.POSITIVE_INFINITY;
  for (const tone of AVATAR_SKIN_TONES) {
    const candidate = skinToneChannels(tone)!;
    const distance =
      (channels[0] - candidate[0]) ** 2 +
      (channels[1] - candidate[1]) ** 2 +
      (channels[2] - candidate[2]) ** 2;
    if (distance < nearestDistance) {
      nearest = tone;
      nearestDistance = distance;
    }
  }
  return nearest;
}

export const AVATAR_HAIR_COLORS = [
  '#18181B',
  '#3F2A1D',
  '#7C4D2B',
  '#C29B59',
  '#9CA3AF',
  '#6D1D1D',
  '#D6CFC2',
];

export const AVATAR_EYE_COLORS = [
  '#2E2018',
  '#1E3A5F',
  '#2F5233',
  '#5B4636',
  '#8A5A24',
  '#3B76A8',
  '#4C6B3C',
  '#4B5563',
];

export const AVATAR_BG_TONES = ['#16171E', '#1E1618', '#1A1813', '#131A22', '#1B1722'];

export const AVATAR_FACE_SHAPES: { id: NonNullable<AvatarConfig['faceShape']>; label: string }[] = [
  { id: 'oval', label: 'Oval Equilibrado' },
  { id: 'quadrado', label: 'Quadrado Forte' },
  { id: 'angular', label: 'Angular / Marcado' },
  { id: 'arredondado', label: 'Arredondado' },
  { id: 'diamante', label: 'Diamante' },
  { id: 'alongado', label: 'Alongado' },
];

export const AVATAR_EYE_SHAPES: { id: NonNullable<AvatarConfig['eyeShape']>; label: string }[] = [
  { id: 'amendoado', label: 'Amendoados' },
  { id: 'arredondado', label: 'Arredondados' },
  { id: 'focado', label: 'Focados / Semicerrados' },
  { id: 'profundo', label: 'Profundos' },
  { id: 'expressivo', label: 'Expressivos' },
];

export const AVATAR_EYEBROW_STYLES: { id: NonNullable<AvatarConfig['eyebrowStyle']>; label: string }[] = [
  { id: 'natural', label: 'Naturais' },
  { id: 'espessa', label: 'Espessas / Marcadas' },
  { id: 'arqueada', label: 'Arqueadas' },
  { id: 'reta', label: 'Retas' },
  { id: 'intensa', label: 'Franzidas / Intensas' },
  { id: 'fina', label: 'Finas / Definidas' },
];

export const AVATAR_NOSE_SHAPES: { id: NonNullable<AvatarConfig['noseShape']>; label: string }[] = [
  { id: 'classico', label: 'Clássico Reto' },
  { id: 'aquilino', label: 'Aquilino / Romano' },
  { id: 'largo', label: 'Largo' },
  { id: 'arrebitado', label: 'Arrebitado' },
  { id: 'afilado', label: 'Afilado' },
  { id: 'marcado', label: 'Marcado' },
];

export const AVATAR_MOUTH_SHAPES: { id: NonNullable<AvatarConfig['mouthShape']>; label: string }[] = [
  { id: 'natural', label: 'Natural' },
  { id: 'cheio', label: 'Lábios Cheios' },
  { id: 'firme', label: 'Firme / Sério' },
  { id: 'fino', label: 'Lábios Finos' },
  { id: 'sorriso', label: 'Sorriso Discreto' },
  { id: 'determinado', label: 'Determinado' },
];

export const AVATAR_EAR_SHAPES: { id: NonNullable<AvatarConfig['earShape']>; label: string }[] = [
  { id: 'natural', label: 'Natural' },
  { id: 'pequena', label: 'Pequena' },
  { id: 'grande', label: 'Grande' },
  { id: 'aberta', label: 'Abertas' },
  { id: 'pontuda', label: 'Pontuda' },
  { id: 'arredondada', label: 'Arredondada' },
];

export const AVATAR_HAIR_STYLES_MALE: { id: AvatarConfig['hairStyle']; label: string }[] = [
  { id: 'classico', label: 'Clássico Italiano' },
  { id: 'ondulado', label: 'Ondulado Lateral' },
  { id: 'curto', label: 'Curto Arrepiado' },
  { id: 'cacheado', label: 'Cacheado Definido' },
  { id: 'dreads', label: 'Dreads / Tranças' },
  { id: 'pompadour', label: 'Pompadour Volumoso' },
  { id: 'executivo', label: 'Executivo Repartido' },
  { id: 'slicked', label: 'Penteado para Trás' },
  { id: 'topete', label: 'Topete Quiff' },
  { id: 'franja', label: 'Franja / Crop Europeu' },
  { id: 'afro', label: 'Afro / Black Power' },
  { id: 'liso', label: 'Médio Repartido' },
  { id: 'mullet', label: 'Médio para Trás (Anos 70)' },
  { id: 'coque_masc', label: 'Coque Masculino' },
  { id: 'militar', label: 'Corte Militar' },
  { id: 'raspado', label: 'Raspado / Fade' },
];

/** Cabelos femininos: personagem feminina nunca usa corte masculino nem careca. */
export const AVATAR_HAIR_STYLES_FEMALE: AvatarConfig['hairStyle'][] = [
  'longo',
  'ondulado',
  'cacheado',
  'chanel',
  'coque',
  'afro',
  'liso',
  'franja',
  'dreads',
];

const FEMALE_HAIR_FALLBACK: Partial<Record<AvatarConfig['hairStyle'], AvatarConfig['hairStyle']>> = {
  coque_masc: 'coque',
  raspado: 'chanel',
  calvo: 'chanel',
  careca: 'chanel',
  curto: 'chanel',
  militar: 'chanel',
  classico: 'longo',
  pompadour: 'ondulado',
  executivo: 'liso',
  slicked: 'liso',
  topete: 'franja',
  mullet: 'longo',
};

/**
 * Garante cabelo feminino para personagem feminina, inclusive em saves
 * antigos que tragam corte masculino, raspado, calvo ou careca.
 */
export function normalizeHairStyleForGender(
  gender: 'M' | 'F' | undefined,
  hairStyle: AvatarConfig['hairStyle'] | undefined
): AvatarConfig['hairStyle'] {
  if (!hairStyle) return gender === 'F' ? 'longo' : 'classico';
  if (gender !== 'F') return hairStyle;
  if (AVATAR_HAIR_STYLES_FEMALE.includes(hairStyle)) return hairStyle;
  return FEMALE_HAIR_FALLBACK[hairStyle] ?? 'longo';
}

export const AVATAR_OUTFITS_MALE: { id: AvatarConfig['outfit']; label: string }[] = [
  { id: 'casual', label: 'Jaqueta Social Casual' },
  { id: 'polo', label: 'Camisa Polo de Bairro' },
  { id: 'jaqueta_jeans', label: 'Jaqueta Jeans Operária' },
  { id: 'blazer', label: 'Blazer Executivo' },
  { id: 'colete_social', label: 'Colete Social de Alfaiate' },
  { id: 'terno', label: 'Terno Italiano Clássico' },
  { id: 'sobretudo', label: 'Sobretudo da Máfia' },
  { id: 'gala', label: 'Smoking de Gala Imperial' },
  { id: 'terno_seda', label: 'Terno de Seda Don Corleone' },
];

export const AVATAR_OUTFITS_FEMALE: { id: AvatarConfig['outfit']; label: string }[] = [
  { id: 'vestido', label: 'Vestido Carmesim Clássico' },
  { id: 'vestido_esmeralda', label: 'Vestido Verde Esmeralda' },
  { id: 'vestido_azul_noite', label: 'Vestido Azul-Noite' },
  { id: 'blusa_perola', label: 'Blusa de Seda Pérola' },
  { id: 'tailleur_vinho', label: 'Tailleur Bordô Elegante' },
  { id: 'cardiga_lavanda', label: 'Cardigã Lavanda Suave' },
  { id: 'vestido_dourado', label: 'Vestido Champagne Dourado' },
  { id: 'vestido_preto_veludo', label: 'Vestido Veludo Preto' },
  { id: 'blusa_seda_rosa', label: 'Blusa de Seda Rosa' },
  { id: 'sueter_gola_alta_creme', label: 'Suéter Gola Alta Creme' },
  { id: 'jaqueta_couro_bordo', label: 'Jaqueta de Couro Bordô' },
  { id: 'vestido_floral_azul', label: 'Vestido Floral Azul' },
  { id: 'camisa_linho_oliva', label: 'Camisa de Linho Oliva' },
  { id: 'blazer_offwhite', label: 'Blazer Off-White' },
  { id: 'vestido_terracota', label: 'Vestido Transpassado Terracota' },
  { id: 'casaco_trench_caramelo', label: 'Trench Coat Caramelo' },
  { id: 'blusa_ombro_coral', label: 'Blusa Ombro a Ombro Coral' },
  { id: 'vestido_ameixa', label: 'Vestido Ameixa Clássico' },
  { id: 'camisa_xadrez_elegante', label: 'Camisa Xadrez Elegante' },
  { id: 'vestido_turquesa', label: 'Vestido Frente-Única Turquesa' },
  { id: 'colete_alfaiataria_areia', label: 'Colete de Alfaiataria Areia' },
  { id: 'sueter_marinho_lenco', label: 'Suéter Marinho com Lenço' },
];

export const CLOTHING_STORES: ClothingStoreDef[] = [
  {
    id: 'economica',
    name: 'Magazzino Popular do Brás',
    tierLabel: 'Condição Econômica Popular',
    economicCondition: 'Acessível · Roupas do Dia a Dia',
    tagline: 'Confecções acessíveis para trabalhadores, jovens e moradores dos bairros populares.',
    accentColor: '#10B981',
  },
  {
    id: 'executiva',
    name: 'Alfaiataria Executiva Santoro',
    tierLabel: 'Condição Econômica Intermediária',
    economicCondition: 'Classe Média-Alta · Moda Social & Executiva',
    tagline: 'Cortes sociais sob medida para empresários, advogados e homens de negócios respeitados.',
    accentColor: '#3B82F6',
  },
  {
    id: 'luxo',
    name: 'Maison Bellini Alta Costura',
    tierLabel: 'Condição Econômica de Alto Padrão',
    economicCondition: 'Elite & Alta Cúpula · Alfaiataria Italiana de Luxo',
    tagline: 'Tecidos importados de Milão e Nápoles reservados a magnatas, políticos e chefes da máfia.',
    accentColor: '#D4AF37',
  },
];

export const CLOTHING_CATALOG: ClothingCatalogItem[] = [
  // Loja 1: Econômica / Popular
  {
    id: 'roupa_camisa_polo',
    storeId: 'economica',
    outfitId: 'polo',
    name: 'Camisa Polo de Bairro',
    category: 'Casual Popular',
    price: 180,
    repBonus: 0,
    happinessBonus: 2,
    styleDesc: 'Camisa polo de algodão resistente, prática para o cotidiano nas ruas da cidade.',
  },
  {
    id: 'roupa_jaqueta_casual',
    storeId: 'economica',
    outfitId: 'casual',
    name: 'Jaqueta Social Casual',
    category: 'Urbano Acessível',
    price: 340,
    repBonus: 0,
    happinessBonus: 2,
    styleDesc: 'Jaqueta leve sobre camisa aberta, visual discreto para circular pelos bairros.',
  },
  {
    id: 'roupa_jaqueta_jeans',
    storeId: 'economica',
    outfitId: 'jaqueta_jeans',
    name: 'Jaqueta Jeans Operária',
    category: 'Trabalho & Rua',
    price: 520,
    repBonus: 0,
    happinessBonus: 3,
    styleDesc: 'Jaqueta de brim reforçado com gola estruturada, muito popular entre jovens e portuários.',
  },
  // Loja 2: Intermediária / Executiva
  {
    id: 'roupa_blazer_executivo',
    storeId: 'executiva',
    outfitId: 'blazer',
    name: 'Blazer Executivo Santoro',
    category: 'Esporte Fino',
    price: 1450,
    repBonus: 0,
    happinessBonus: 3,
    styleDesc: 'Blazer azul-marinho de corte alinhado com camisa social impecável.',
  },
  {
    id: 'roupa_colete_alfaiate',
    storeId: 'executiva',
    outfitId: 'colete_social',
    name: 'Colete Social de Alfaiate',
    category: 'Alfaiataria Clássica',
    price: 2300,
    repBonus: 0,
    happinessBonus: 4,
    styleDesc: 'Colete estruturado de lã fria com gravata de seda e camisa branca engomada.',
  },
  {
    id: 'roupa_terno_italiano',
    storeId: 'executiva',
    outfitId: 'terno',
    name: 'Terno Italiano Clássico',
    category: 'Social Completo',
    price: 3600,
    repBonus: 0,
    happinessBonus: 4,
    styleDesc: 'Terno completo de corte italiano com gravata bordô, símbolo de respeito nos negócios.',
  },
  // Loja 3: Alto Padrão / Luxo
  {
    id: 'roupa_sobretudo_mafia',
    storeId: 'luxo',
    outfitId: 'sobretudo',
    name: 'Sobretudo da Máfia Siciliana',
    category: 'Alta Cúpula',
    price: 7800,
    repBonus: 1,
    happinessBonus: 5,
    styleDesc: 'Sobretudo pesado de cashmere escuro sobre terno risca-de-giz. Impõe autoridade imediata.',
  },
  {
    id: 'roupa_smoking_gala',
    storeId: 'luxo',
    outfitId: 'gala',
    name: 'Smoking de Gala Imperial',
    category: 'Noite & Cassino',
    price: 12500,
    repBonus: 2,
    happinessBonus: 6,
    styleDesc: 'Smoking de lapela acetinada e gravata-borboleta para recepções em cassinos e mansões.',
  },
  {
    id: 'roupa_terno_seda_don',
    storeId: 'luxo',
    outfitId: 'terno_seda',
    name: 'Terno de Seda Don Corleone',
    category: 'Luxo Supremo',
    price: 18500,
    repBonus: 3,
    happinessBonus: 8,
    styleDesc: 'Terno de seda pura italiana com lapela imperial, gravata dourada e lenço de bolso.',
  },
];

/** Roupa só concede reputação na compra, na Maison Bellini a partir de $7.800, no máximo +3 por peça; vestir não concede nada. */
export const CLOTHING_REPUTATION_MIN_PRICE = 7800;
export const CLOTHING_REPUTATION_MAX_BONUS = 3;

export function clothingReputationBonusForOutfit(outfitId: AvatarConfig['outfit'] | undefined): number {
  const item = CLOTHING_CATALOG.find((c) => c.outfitId === outfitId);
  if (!item || item.storeId !== 'luxo' || item.price < CLOTHING_REPUTATION_MIN_PRICE) return 0;
  return Math.min(CLOTHING_REPUTATION_MAX_BONUS, Math.max(0, item.repBonus));
}

export const AVATAR_FACIAL_HAIRS: { id: AvatarConfig['facialHair']; label: string }[] = [
  { id: 'nenhum', label: 'Rosto Limpo' },
  { id: 'por_fazer', label: 'Barba por Fazer' },
  { id: 'bigode', label: 'Bigode Clássico' },
  { id: 'bigode_chevron', label: 'Bigode Grosso' },
  { id: 'cavanhaque', label: 'Cavanhaque' },
  { id: 'barba_curta', label: 'Barba Curta Aparada' },
  { id: 'barba', label: 'Barba Cheia' },
];

export const AVATAR_FACIAL_MARKS: { id: NonNullable<AvatarConfig['facialMark']>; label: string }[] = [
  { id: 'nenhuma', label: 'Nenhuma' },
  { id: 'cicatriz_olho', label: 'Cicatriz no Olho' },
  { id: 'cicatriz_sobrancelha', label: 'Corte na Sobrancelha' },
  { id: 'cicatriz_bochecha', label: 'Cicatriz na Bochecha' },
  { id: 'cicatriz_labio', label: 'Cicatriz no Lábio' },
  { id: 'sinais', label: 'Sinais / Pintas' },
  { id: 'sardas', label: 'Sardas Suaves' },
  { id: 'olheiras', label: 'Olheiras Marcadas' },
];

export const DEFAULT_AVATAR: AvatarConfig = {
  gender: 'M',
  faceShape: 'oval',
  skinTone: AVATAR_SKIN_TONES[1],
  eyeColor: AVATAR_EYE_COLORS[0],
  eyeShape: 'amendoado',
  eyebrowStyle: 'natural',
  noseShape: 'classico',
  mouthShape: 'natural',
  earShape: 'natural',
  hairStyle: 'classico',
  hairColor: AVATAR_HAIR_COLORS[0],
  facialHair: 'nenhum',
  facialMark: 'nenhuma',
  agingLevel: 'auto',
  outfit: 'neutro',
  accessory: 'nenhum',
  bgTone: AVATAR_BG_TONES[0],
};

export function generateNpcAvatar(
  gender: 'M' | 'F',
  rng: () => number = Math.random
): AvatarConfig {
  const pick = <T,>(arr: T[]) => arr[Math.floor(rng() * arr.length)];
  const maleHair: AvatarConfig['hairStyle'][] = [
    'curto',
    'classico',
    'pompadour',
    'executivo',
    'slicked',
    'topete',
    'franja',
    'ondulado',
    'cacheado',
    'afro',
    'dreads',
    'liso',
    'mullet',
    'coque_masc',
    'militar',
    'raspado',
  ];
  const femaleHair = AVATAR_HAIR_STYLES_FEMALE;
  const maleOutfits: AvatarConfig['outfit'][] = [
    'terno',
    'sobretudo',
    'gala',
    'blazer',
    'casual',
    'polo',
    'jaqueta_jeans',
    'colete_social',
    'terno_seda',
  ];
  const femaleOutfits: AvatarConfig['outfit'][] = AVATAR_OUTFITS_FEMALE.map((o) => o.id);
  const earShapes: NonNullable<AvatarConfig['earShape']>[] = AVATAR_EAR_SHAPES.map((e) => e.id);
  const maleFacial: AvatarConfig['facialHair'][] = [
    'nenhum',
    'nenhum',
    'por_fazer',
    'bigode',
    'bigode_chevron',
    'cavanhaque',
    'barba_curta',
    'barba',
  ];
  const maleFaces: NonNullable<AvatarConfig['faceShape']>[] = [
    'oval',
    'quadrado',
    'angular',
    'arredondado',
    'diamante',
    'alongado',
  ];
  const femaleFaces: NonNullable<AvatarConfig['faceShape']>[] = [
    'oval',
    'diamante',
    'arredondado',
    'alongado',
    'angular',
    'quadrado',
  ];
  const maleEyes: NonNullable<AvatarConfig['eyeShape']>[] = [
    'amendoado',
    'arredondado',
    'focado',
    'profundo',
    'expressivo',
  ];
  const femaleEyes: NonNullable<AvatarConfig['eyeShape']>[] = [
    'amendoado',
    'expressivo',
    'arredondado',
    'focado',
    'profundo',
  ];
  const maleBrows: NonNullable<AvatarConfig['eyebrowStyle']>[] = [
    'natural',
    'espessa',
    'reta',
    'intensa',
    'arqueada',
  ];
  const femaleBrows: NonNullable<AvatarConfig['eyebrowStyle']>[] = [
    'arqueada',
    'fina',
    'natural',
    'reta',
    'intensa',
  ];
  const maleNoses: NonNullable<AvatarConfig['noseShape']>[] = [
    'classico',
    'aquilino',
    'largo',
    'afilado',
    'marcado',
    'arrebitado',
  ];
  const femaleNoses: NonNullable<AvatarConfig['noseShape']>[] = [
    'afilado',
    'arrebitado',
    'classico',
    'aquilino',
    'largo',
  ];
  const maleMouths: NonNullable<AvatarConfig['mouthShape']>[] = [
    'natural',
    'firme',
    'determinado',
    'fino',
    'sorriso',
    'cheio',
  ];
  const femaleMouths: NonNullable<AvatarConfig['mouthShape']>[] = [
    'cheio',
    'sorriso',
    'natural',
    'fino',
    'firme',
    'determinado',
  ];
  const maleMarks: NonNullable<AvatarConfig['facialMark']>[] = [
    'nenhuma',
    'nenhuma',
    'nenhuma',
    'cicatriz_sobrancelha',
    'cicatriz_bochecha',
    'sinais',
    'olheiras',
  ];
  const femaleMarks: NonNullable<AvatarConfig['facialMark']>[] = [
    'nenhuma',
    'nenhuma',
    'nenhuma',
    'sinais',
    'sardas',
  ];

  const chosenMark = gender === 'F' ? pick(femaleMarks) : pick(maleMarks);
  const maleAccessories: AvatarConfig['accessory'][] = [
    'nenhum',
    'nenhum',
    'nenhum',
    'oculos',
    'chapeu',
    'brinco',
  ];
  const femaleAccessories: AvatarConfig['accessory'][] = [
    'brinco',
    'brinco',
    'nenhum',
    'oculos',
  ];

  return {
    gender,
    faceShape: gender === 'F' ? pick(femaleFaces) : pick(maleFaces),
    skinTone: pick(AVATAR_SKIN_TONES),
    eyeColor: pick(AVATAR_EYE_COLORS),
    eyeShape: gender === 'F' ? pick(femaleEyes) : pick(maleEyes),
    eyebrowStyle: gender === 'F' ? pick(femaleBrows) : pick(maleBrows),
    noseShape: gender === 'F' ? pick(femaleNoses) : pick(maleNoses),
    mouthShape: gender === 'F' ? pick(femaleMouths) : pick(maleMouths),
    earShape: pick(earShapes),
    hairStyle: gender === 'F' ? pick(femaleHair) : pick(maleHair),
    hairColor: pick(AVATAR_HAIR_COLORS),
    facialHair: gender === 'F' ? 'nenhum' : pick(maleFacial),
    facialMark: chosenMark,
    agingLevel: 'auto',
    outfit: gender === 'F' ? pick(femaleOutfits) : pick(maleOutfits),
    accessory:
      gender === 'F'
        ? pick(femaleAccessories)
        : chosenMark.startsWith('cicatriz')
        ? 'cicatriz'
        : pick(maleAccessories),
    bgTone: pick(AVATAR_BG_TONES),
  };
}

export const INITIAL_ORGANIZATIONS: Organization[] = [
  {
    id: 'belladonna',
    name: 'Cosa Nostra',
    leader: 'Don Lorenzo Belladonna',
    leaderAvatar: {
      gender: 'M',
      faceShape: 'quadrado',
      skinTone: '#E2B493',
      eyeColor: '#2E2018',
      eyeShape: 'profundo',
      eyebrowStyle: 'espessa',
      noseShape: 'aquilino',
      mouthShape: 'firme',
      hairStyle: 'executivo',
      hairColor: '#9CA3AF',
      facialHair: 'bigode',
      facialMark: 'olheiras',
      agingLevel: 'veterano',
      outfit: 'terno_seda',
      accessory: 'nenhum',
      bgTone: '#1E1618',
    },
    territory: 'Atlantic e Bronx',
    membersCount: 145,
    power: 86,
    reputation: 88,
    specialty: 'Tradição siciliana, jogos de azar e proteção comercial',
    color: '#C83232',
    countryCode: 'IT',
    countryName: 'Itália · Sicília',
    relations: { belladonna: 100, ndrangheta: -25, camorra: 15 },
  },
  {
    id: 'ndrangheta',
    name: "'Ndrangheta",
    leader: 'Don Matteo Calabrese',
    leaderAvatar: {
      gender: 'M',
      faceShape: 'angular',
      skinTone: '#D19E78',
      eyeColor: '#1E3A5F',
      eyeShape: 'focado',
      eyebrowStyle: 'intensa',
      noseShape: 'marcado',
      mouthShape: 'determinado',
      hairStyle: 'slicked',
      hairColor: '#6B7280',
      facialHair: 'barba_curta',
      facialMark: 'cicatriz_bochecha',
      agingLevel: 'maduro',
      outfit: 'sobretudo',
      accessory: 'cicatriz',
      bgTone: '#1A1813',
    },
    territory: 'Orkle',
    membersCount: 128,
    power: 84,
    reputation: 82,
    specialty: 'Clãs calabreses, logística portuária e rotas internacionais',
    color: '#2F6FD6',
    countryCode: 'IT',
    countryName: 'Itália · Calábria',
    relations: { belladonna: -25, ndrangheta: 100, camorra: -30 },
  },
  {
    id: 'camorra',
    name: 'Camorra',
    leader: 'Don Salvatore Esposito',
    leaderAvatar: {
      gender: 'M',
      faceShape: 'diamante',
      skinTone: '#EAC0A2',
      eyeColor: '#2E2018',
      eyeShape: 'amendoado',
      eyebrowStyle: 'reta',
      noseShape: 'classico',
      mouthShape: 'firme',
      hairStyle: 'pompadour',
      hairColor: '#18181B',
      facialHair: 'cavanhaque',
      facialMark: 'nenhuma',
      agingLevel: 'maduro',
      outfit: 'gala',
      accessory: 'nenhum',
      bgTone: '#131A22',
    },
    territory: 'Corino e Nort Dange',
    membersCount: 118,
    power: 81,
    reputation: 84,
    specialty: 'Clãs napolitanos, lavagem financeira, casas noturnas e obras',
    color: '#E5B626',
    countryCode: 'IT',
    countryName: 'Itália · Nápoles',
    relations: { belladonna: 15, ndrangheta: -30, camorra: 100 },
  },
];

// Distritos atuais de New Nort (os mesmos do mapa). Territórios antigos de
// versões anteriores (Cais do Norte, Centro Financeiro etc.) são convertidos
// para estes distritos na migração de save.
export const INITIAL_TERRITORIES: Territory[] = [
  {
    id: 'corino',
    name: 'Corino',
    description: 'O coração financeiro de arranha-céus, bancos centrais, cassinos e tribunais de New Nort.',
    wealth: 95,
    influence: 84,
    dominantOrgId: 'camorra',
    disputeLevel: 32,
    potentialIncome: 110000,
    playerControl: 0,
    svgPath: '',
    labelX: 0,
    labelY: 0,
  },
  {
    id: 'sabar',
    name: 'Nort Dange',
    description: 'Zona norte de depósitos, pátios ferroviários e disputas intensas de rua.',
    wealth: 60,
    influence: 70,
    dominantOrgId: 'camorra',
    disputeLevel: 58,
    potentialIncome: 65000,
    playerControl: 0,
    svgPath: '',
    labelX: 0,
    labelY: 0,
  },
  {
    id: 'orkle',
    name: 'Orkle',
    description: 'Bairros costeiros, cais, ilhas da baía e rotas discretas de contrabando.',
    wealth: 72,
    influence: 72,
    dominantOrgId: 'ndrangheta',
    disputeLevel: 42,
    potentialIncome: 80000,
    playerControl: 0,
    svgPath: '',
    labelX: 0,
    labelY: 0,
  },
  {
    id: 'bronx',
    name: 'Bronx',
    description: 'Distrito populoso de oficinas, cantinas tradicionais e fortalezas de família.',
    wealth: 78,
    influence: 80,
    dominantOrgId: 'belladonna',
    disputeLevel: 38,
    potentialIncome: 85000,
    playerControl: 0,
    svgPath: '',
    labelX: 0,
    labelY: 0,
  },
  {
    id: 'atlantic',
    name: 'Atlantic',
    description: 'Ilha costeira reservada, cais de balsas, propriedades tranquilas e esconderijos seguros.',
    wealth: 82,
    influence: 68,
    dominantOrgId: 'belladonna',
    disputeLevel: 24,
    potentialIncome: 68000,
    playerControl: 0,
    svgPath: '',
    labelX: 0,
    labelY: 0,
  },
];

export const ENVIRONMENT_IMAGES = {
  titleOffice: assetPath('/src/assets/images/title_bg_1795378994135.jpg'),
};

export interface BusinessTemplate {
  category: BusinessCategory;
  defaultNames: string[];
  purchasePrice: number;
  baseRevenue: number;
  baseExpense: number;
  maxStaff: number;
  illicitOperationName: string;
  description: string;
}

export const BUSINESS_TEMPLATES: BusinessTemplate[] = [
  {
    category: 'Restaurante',
    defaultNames: ['Cantina Nonna', 'Trattoria del Porto', 'Bistrô Rubi', 'Osteria Dourada'],
    purchasePrice: 54000,
    baseRevenue: 45000,
    baseExpense: 8200,
    maxStaff: 12,
    illicitOperationName: 'Sala dos fundos para reuniões confidenciais e caixa paralelo',
    description: 'Casa de refeições com salão movimentado, clientela fiel e mesa sempre reservada para quem importa.',
  },
  {
    category: 'Bar',
    defaultNames: ['Bar O Padrinho', 'Velvet Lounge', 'Taverna do Cais', 'Red Cigar Bar'],
    purchasePrice: 38000,
    baseRevenue: 34000,
    baseExpense: 5800,
    maxStaff: 8,
    illicitOperationName: 'Distribuição paralela de bebidas e apostas esportivas informais',
    description: 'Balcão cheio até tarde, conversa baixa nos cantos e gente da cidade inteira passando por ali.',
  },
  {
    category: 'Oficina',
    defaultNames: ['Oficina Ferro Forte', 'Garagem Metropolitana', 'Motores Sul'],
    purchasePrice: 66000,
    baseRevenue: 52000,
    baseExpense: 9200,
    maxStaff: 10,
    illicitOperationName: 'Adulteração de chassis e preparação de frotas blindadas',
    description: 'Galpão de motores e ferramentas, com mecânicos que conhecem cada carro das ruas de New Nort.',
  },
  {
    category: 'Casa Noturna',
    defaultNames: ['Clube Eclipse', 'Boate Obsidiana', 'Salão Império'],
    purchasePrice: 145000,
    baseRevenue: 115000,
    baseExpense: 19500,
    maxStaff: 20,
    illicitOperationName: 'Camarote Exclusivo de lavagem de receita e intermediação de favores',
    description: 'Pista cheia, camarotes disputados e a noite da cidade girando em volta da sua porta.',
  },
  {
    category: 'Empresa de Transporte',
    defaultNames: ['Logística Atlântica', 'Frota Norte Cargo', 'Expresso Meridional'],
    purchasePrice: 215000,
    baseRevenue: 165000,
    baseExpense: 28000,
    maxStaff: 24,
    illicitOperationName: 'Transporte discreto de mercadorias sem manifesto alfandegário',
    description: 'Frota de caminhões cruzando a cidade com entregas para todo tipo de cliente.',
  },
  {
    category: 'Empresa de Segurança',
    defaultNames: ['Escudo Privado', 'Vigilância Sentinela', 'Guarda Real'],
    purchasePrice: 265000,
    baseRevenue: 198000,
    baseExpense: 34000,
    maxStaff: 28,
    illicitOperationName: 'Contratos de proteção territorial sob pressão estratégica',
    description: 'Equipes uniformizadas guardando lojas, galpões e eventos de quem paga pela tranquilidade.',
  },
  {
    category: 'Imobiliária',
    defaultNames: ['Patrimônio Dourado', 'Construtora & Imóveis Vértice', 'Grupo Horizonte'],
    purchasePrice: 430000,
    baseRevenue: 295000,
    baseExpense: 48000,
    maxStaff: 16,
    illicitOperationName: 'Especulação imobiliária para blindagem de patrimônio',
    description: 'Compra, venda e administração de imóveis nos bairros que mais valorizam em New Nort.',
  },
  {
    category: 'Cassino',
    defaultNames: ['Cassino Grand Royale', 'Palácio das Cartas', 'Monte Carlo Sul'],
    purchasePrice: 780000,
    baseRevenue: 540000,
    baseExpense: 86000,
    maxStaff: 40,
    illicitOperationName: 'Mesas privadas de altas apostas e compensação de dívidas das ruas',
    description: 'Mesas de jogo, fichas circulando e apostadores chegando de toda a cidade.',
  },
];

export interface RealEstateAgency {
  id: AgencyTierId;
  name: string;
  tierLabel: string;
  priceRange: string;
  description: string;
}

/** 3 Imobiliárias de arquitetura americana por faixa de preço */
export const REAL_ESTATE_AGENCIES: RealEstateAgency[] = [
  {
    id: 'popular',
    name: 'Liberty Home Realty',
    tierLabel: 'Nível Econômico',
    priceRange: '$112.000 – $238.000',
    description: 'Bangalôs tradicionais, casas acolhedoras e sobrados de tijolos clássicos.',
  },
  {
    id: 'urbano',
    name: 'Mid-Century Heritage Estates',
    tierLabel: 'Nível Intermediário',
    priceRange: '$265.000 – $485.000',
    description: 'Casas térreas suburbanas, bangalôs modernistas e residências coloniais de dois pavimentos.',
  },
  {
    id: 'prime',
    name: 'Bel Air & Colony Prime',
    tierLabel: 'Alto Padrão',
    priceRange: '$540.000 – $1.250.000',
    description: 'Residências modernistas de encosta e mansões suburbanas de alto padrão.',
  },
];

export interface PropertyTemplate {
  variantId: string;
  agencyId: AgencyTierId;
  name: string;
  type: string;
  yearBuilt: number;
  eraMinYear: number;
  garageCapacity: number;
  styleDesc: string;
  value: number;
  annualUpkeep: number;
  annualRentIncome: number;
  image: string;
}

const BASE_PROPERTY_CATALOG: PropertyTemplate[] = [
  {
    variantId: 'us_cape_cod_cottage',
    agencyId: 'popular',
    name: 'Bangalô Craftsman Clássico',
    type: 'Residência Clássica · Térrea',
    yearBuilt: 1932,
    eraMinYear: 1932,
    garageCapacity: 1,
    styleDesc: 'Bangalô clássico com varanda coberta sobre pilares de pedra, chaminé de tijolos, jardim gramado e vaga lateral.',
    value: 128000,
    annualUpkeep: 4600,
    annualRentIncome: 10500,
    image: assetPath('/src/assets/images/us_20c_craftsman_bungalow_1797554033630.jpg'),
  },
  {
    variantId: 'us_suburban_ranch',
    agencyId: 'popular',
    name: 'Casa Suburbana de Madeira',
    type: 'Residência Suburbana · Tradicional',
    yearBuilt: 1948,
    eraMinYear: 1948,
    garageCapacity: 1,
    styleDesc: 'Residência suburbana em madeira clara com águas-furtadas duplas, venezianas verdes, cerca branca e garagem integrada.',
    value: 158000,
    annualUpkeep: 5500,
    annualRentIncome: 12800,
    image: assetPath('/src/assets/images/us_20c_cape_cod_1797554034492.jpg'),
  },
  {
    variantId: 'us_brooklyn_brownstone',
    agencyId: 'popular',
    name: 'Sobrado Urbano de Tijolos',
    type: 'Residência Urbana · Sobrado',
    yearBuilt: 1936,
    eraMinYear: 1936,
    garageCapacity: 2,
    styleDesc: 'Sobrado urbano em tijolo aparente, escadaria frontal de pedra com gradil de ferro forjado e 2 vagas privativas.',
    value: 225000,
    annualUpkeep: 7400,
    annualRentIncome: 18500,
    image: assetPath('/src/assets/images/us_20c_brick_townhouse_1797554035678.jpg'),
  },
  {
    variantId: 'us_american_craftsman',
    agencyId: 'urbano',
    name: 'Casa Ranch Térrea',
    type: 'Residência Térrea · Suburbana',
    yearBuilt: 1958,
    eraMinYear: 1958,
    garageCapacity: 2,
    styleDesc: 'Casa térrea horizontal de subúrbio com revestimento em pedra natural, deck nos fundos e garagem para 2 carros.',
    value: 265000,
    annualUpkeep: 8600,
    annualRentIncome: 22400,
    image: assetPath('/src/assets/images/us_20c_suburban_ranch_1797554037248.jpg'),
  },
  {
    variantId: 'us_colonial_revival',
    agencyId: 'urbano',
    name: 'Bangalô Modernista Mid-Century',
    type: 'Residência Modernista · Térrea',
    yearBuilt: 1964,
    eraMinYear: 1964,
    garageCapacity: 3,
    styleDesc: 'Arquitetura modernista com linhas geométricas limpas, grandes vãos envidraçados e espaço amplo para 3 veículos.',
    value: 320000,
    annualUpkeep: 10200,
    annualRentIncome: 27000,
    image: assetPath('/assets/isometric/prop_bungalo_modernista_1964.png'),
  },
  {
    variantId: 'us_manhattan_penthouse',
    agencyId: 'urbano',
    name: 'Residência Colonial Suburbana',
    type: 'Residência Colonial · Dois Pavimentos',
    yearBuilt: 1976,
    eraMinYear: 1976,
    garageCapacity: 2,
    styleDesc: 'Casa colonial de dois pavimentos em tijolo vermelho e madeira clara, pórtico com colunas brancas e garagem dupla.',
    value: 395000,
    annualUpkeep: 12600,
    annualRentIncome: 33500,
    image: assetPath('/src/assets/images/us_20c_colonial_suburban_1797554038113.jpg'),
  },
  {
    variantId: 'us_hamptons_manor',
    agencyId: 'prime',
    name: 'Residência Modernista da Colina',
    type: 'Residência Contemporânea · Encosta',
    yearBuilt: 1986,
    eraMinYear: 1986,
    garageCapacity: 3,
    styleDesc: 'Casa modernista em concreto claro e painéis de cedro, terraço panorâmico, piscina privativa e garagem para 3 veículos.',
    value: 540000,
    annualUpkeep: 17200,
    annualRentIncome: 44000,
    image: assetPath('/src/assets/images/us_20c_modernist_hillside_1797554039001.jpg'),
  },
  {
    variantId: 'us_beverly_hills_mansion',
    agencyId: 'prime',
    name: 'Mansão Suburbana Clássica',
    type: 'Mansão · Alto Padrão',
    yearBuilt: 1994,
    eraMinYear: 1994,
    garageCapacity: 4,
    styleDesc: 'Residência de alto padrão com pórtico em arco duplo, alameda de ciprestes, piscina nos fundos e garagem para 4 veículos.',
    value: 790000,
    annualUpkeep: 25500,
    annualRentIncome: 62000,
    image: assetPath('/assets/isometric/prop_sobrado_condominio_2003.png'),
  },
  {
    variantId: 'us_veranda_masonry_home',
    agencyId: 'popular',
    name: 'Casa de Alvenaria com Varanda',
    type: 'Residência Térrea · Tradicional',
    yearBuilt: 1972,
    eraMinYear: 1972,
    garageCapacity: 2,
    styleDesc: 'Casa sólida em alvenaria com varanda ampla, quintal murado, acabamento clássico e garagem para 2 veículos.',
    value: 192000,
    annualUpkeep: 6400,
    annualRentIncome: 15800,
    image: assetPath('/assets/isometric/prop_alvenaria_varanda_1972_sem_carro_v2.svg'),
  },
  {
    variantId: 'us_porch_country_estate',
    agencyId: 'urbano',
    name: 'Chácara com Alpendre',
    type: 'Residência Ampla · Refúgio Urbano',
    yearBuilt: 1984,
    eraMinYear: 1984,
    garageCapacity: 3,
    styleDesc: 'Propriedade espaçosa com alpendre sombreado, área verde reservada, portão discreto e garagem para 3 veículos.',
    value: 445000,
    annualUpkeep: 14100,
    annualRentIncome: 36800,
    image: assetPath('/assets/isometric/prop_chacara_alpendre_1984_sem_carro_v2.svg'),
  },
  {
    variantId: 'us_high_wall_fortress_villa',
    agencyId: 'prime',
    name: 'Residência Fortaleza Muro Alto',
    type: 'Mansão Fortificada · Alto Padrão',
    yearBuilt: 1995,
    eraMinYear: 1995,
    garageCapacity: 5,
    styleDesc: 'Mansão de segurança reforçada cercada por muros altos, jardins privados, segurança discreta e garagem para 5 veículos.',
    value: 980000,
    annualUpkeep: 30500,
    annualRentIncome: 76000,
    image: assetPath('/assets/isometric/prop_casa_muro_alto_1995_sem_carro_v2.svg'),
  },
  {
    variantId: 'casa_geminada_esquina_1968',
    agencyId: 'popular',
    name: 'Casa Geminada de Esquina',
    type: 'Residência Geminada · Esquina',
    yearBuilt: 1968,
    eraMinYear: 1968,
    garageCapacity: 1,
    styleDesc: 'Casa geminada de tijolo claro na esquina, varanda pequena, jardim lateral e garagem para 1 veículo. Primeiro endereço próprio sem chamar atenção.',
    value: 112000,
    annualUpkeep: 4300,
    annualRentIncome: 9400,
    image: assetPath('/assets/isometric/prop_casa_geminada_esquina_1968_sem_carro_v2.svg'),
  },
  {
    variantId: 'sobrado_colonial_sacada_1954',
    agencyId: 'popular',
    name: 'Sobrado Colonial com Sacada',
    type: 'Sobrado Colonial · Dois Pavimentos',
    yearBuilt: 1954,
    eraMinYear: 1954,
    garageCapacity: 2,
    styleDesc: 'Sobrado colonial de paredes creme e telha vermelha, sacada de ferro sobre a entrada, jardim frontal e garagem para 2 veículos.',
    value: 238000,
    annualUpkeep: 7600,
    annualRentIncome: 19600,
    image: assetPath('/assets/isometric/prop_sobrado_colonial_sacada_1954_sem_carro_v2.svg'),
  },
  {
    variantId: 'residencia_pedra_torreao_1978',
    agencyId: 'urbano',
    name: 'Residência de Pedra com Torreão',
    type: 'Residência de Pedra · Torreão',
    yearBuilt: 1978,
    eraMinYear: 1978,
    garageCapacity: 3,
    styleDesc: 'Residência de pedra com torreão de canto, telhado de ardósia, terraço reservado e garagem para 3 veículos. Presença de fortaleza discreta.',
    value: 485000,
    annualUpkeep: 15200,
    annualRentIncome: 40200,
    image: assetPath('/assets/isometric/prop_residencia_pedra_torreao_1978_sem_carro_v2.svg'),
  },
  {
    variantId: 'palacete_neoclassico_1992',
    agencyId: 'prime',
    name: 'Palacete Neoclássico com Colunata',
    type: 'Palacete · Alto Padrão',
    yearBuilt: 1992,
    eraMinYear: 1992,
    garageCapacity: 6,
    styleDesc: 'Palacete neoclássico com colunata frontal, jardim simétrico, fonte central e garagem para 6 veículos. Endereço de Don.',
    value: 1250000,
    annualUpkeep: 39200,
    annualRentIncome: 98500,
    image: assetPath('/assets/isometric/prop_palacete_neoclassico_1992_sem_carro_v2.svg'),
  },
];

/** Catálogo de Propriedades no estilo arquitetônico clássico e moderno */
export const PROPERTY_CATALOG: PropertyTemplate[] = BASE_PROPERTY_CATALOG;

/** Métodos de execução selecionáveis ao eliminar qualquer personagem */
export const KILL_METHODS: KillMethodDef[] = [
  {
    id: 'tiros',
    label: 'Matar a tiros',
    shortDesc: 'Emboscada direta com arma de fogo. Alta letalidade, mas faz muito barulho e chama atenção imediata.',
    pastTenseVerb: 'eliminado a tiros',
    cost: 0,
    successModifier: 0.08,
    suspicionModifier: 12,
    retaliationModifier: 0.06,
    scaleStat: 'reputacao',
    stealthLabel: 'Baixo Sigilo',
  },
  {
    id: 'facadas',
    label: 'Matar a facadas',
    shortDesc: 'Ataque corpo a corpo brutal. Não dispara alarmes sonoros, mas expõe você a luta direta.',
    pastTenseVerb: 'executado a facadas',
    cost: 0,
    successModifier: 0.02,
    suspicionModifier: 4,
    retaliationModifier: 0.09,
    scaleStat: 'saude',
    stealthLabel: 'Médio Sigilo',
  },
  {
    id: 'afogamento',
    label: 'Matar afogado',
    shortDesc: 'Execução fria e silenciosa sem deixar projéteis. Exige força física para dominar o alvo.',
    pastTenseVerb: 'eliminado por afogamento',
    cost: 0,
    successModifier: -0.02,
    suspicionModifier: -4,
    retaliationModifier: 0.04,
    scaleStat: 'saude',
    stealthLabel: 'Alto Sigilo',
  },
  {
    id: 'garrote',
    label: 'Estrangular (Garrote)',
    shortDesc: 'Abordagem furtiva pelas costas. Silêncio absoluto, mas fatal se houver escolta por perto.',
    pastTenseVerb: 'estrangulado com garrote',
    cost: 0,
    successModifier: 0.0,
    suspicionModifier: -6,
    retaliationModifier: 0.07,
    scaleStat: 'saude',
    stealthLabel: 'Alto Sigilo',
  },
  {
    id: 'veneno',
    label: 'Envenenar bebida/comida',
    shortDesc: 'Método calculado que usa inteligência e deixa poucos vestígios imediatos. Exige compra de toxina.',
    pastTenseVerb: 'envenenado discretamente',
    cost: 1500,
    successModifier: 0.04,
    suspicionModifier: -9,
    retaliationModifier: -0.05,
    scaleStat: 'inteligencia',
    stealthLabel: 'Alto Sigilo',
  },
  {
    id: 'freios',
    label: 'Sabotar freios do carro',
    shortDesc: 'Simula um acidente fatal na pista. Suspeita mínima, mas depende de precisão técnica e suborno mecânico.',
    pastTenseVerb: 'morto em sabotagem veicular',
    cost: 2200,
    successModifier: 0.01,
    suspicionModifier: -11,
    retaliationModifier: -0.06,
    scaleStat: 'inteligencia',
    stealthLabel: 'Alto Sigilo',
  },
];

export interface VehicleDealership {
  id: DealershipTierId;
  name: string;
  tierLabel: string;
  priceRange: string;
  description: string;
}

/** 3 Lojas de Carros por faixa de preço e nível financeiro (somente carros) */
export const VEHICLE_DEALERSHIPS: VehicleDealership[] = [
  {
    id: 'popular',
    name: 'Garagem Popular Motors',
    tierLabel: 'Nível Econômico',
    priceRange: '$10.900 – $16.800',
    description: 'Carros populares confiáveis, compactos esportivos e primeiras aquisições.',
  },
  {
    id: 'multimarcas',
    name: 'Avenida Multimarcas',
    tierLabel: 'Nível Intermediário',
    priceRange: '$24.000 – $36.500',
    description: 'Sedãs médios, esportivos nacionais e executivos urbanos.',
  },
  {
    id: 'exclusiva',
    name: 'Exclusiva Auto Luxo',
    tierLabel: 'Alto Padrão',
    priceRange: '$36.000 – $98.000',
    description: 'Sedãs executivos de cúpula, motores V8, limusines e esportivos topo de linha.',
  },
];

/** Loja dedicada exclusivamente a Motocicletas */
export const MOTORCYCLE_SHOP: VehicleDealership = {
  id: 'motos',
  name: 'Duas Rodas Clássicas Motos',
  tierLabel: 'Loja Exclusiva de Motos',
  priceRange: '$5.200 – $39.500',
  description: 'Motocicletas urbanas, estradeiras custom e esportivas carenadas de época.',
};

export interface VehicleTemplate {
  variantId: string;
  dealerId: DealershipTierId;
  vehicleKind: VehicleKind;
  name: string;
  category: string;
  yearBuilt: number;
  eraMinYear: number;
  value: number;
  annualUpkeep: number;
  image: string;
}

const BASE_VEHICLE_CATALOG: VehicleTemplate[] = [
  { variantId: 'moto_urbana_1966', dealerId: 'motos', vehicleKind: 'moto', name: 'Moto Urbana 125 Clássica', category: 'Motocicleta Urbana', yearBuilt: 1966, eraMinYear: 1966, value: 5200, annualUpkeep: 480, image: assetPath('/assets/isometric/veh_moto_urbana_1966.png') },
  { variantId: 'fiat_147_racing_1980', dealerId: 'popular', vehicleKind: 'carro', name: '147 Rallye Turbo', category: 'Compacto Esportivo', yearBuilt: 1980, eraMinYear: 1980, value: 11600, annualUpkeep: 980, image: assetPath('/assets/isometric/veh_fiat_147_racing_1980.png') },
  { variantId: 'maverick_1975', dealerId: 'exclusiva', vehicleKind: 'carro', name: 'Maverick V8 GT', category: 'Carro Esportivo', yearBuilt: 1975, eraMinYear: 1975, value: 48000, annualUpkeep: 3400, image: assetPath('/assets/isometric/veh_maverick_1975.png') },
  { variantId: 'chevette_1977', dealerId: 'popular', vehicleKind: 'carro', name: 'Chevette Tubarão SL', category: 'Carro Popular', yearBuilt: 1977, eraMinYear: 1977, value: 13000, annualUpkeep: 1100, image: assetPath('/assets/isometric/veh_chevette_1977.png') },
  { variantId: 'moto_street_1971', dealerId: 'motos', vehicleKind: 'moto', name: 'Moto Clássica 500 Street', category: 'Motocicleta Clássica', yearBuilt: 1971, eraMinYear: 1971, value: 13500, annualUpkeep: 1000, image: assetPath('/assets/isometric/veh_moto_street_1971.png') },
  { variantId: 'moto_cafe_racer_1972', dealerId: 'motos', vehicleKind: 'moto', name: 'Café Racer 500', category: 'Café Racer', yearBuilt: 1972, eraMinYear: 1972, value: 16800, annualUpkeep: 1150, image: assetPath('/assets/isometric/veh_moto_cafe_racer_1972.png') },
  { variantId: 'moto_trail_1985', dealerId: 'motos', vehicleKind: 'moto', name: 'Trail Deserto 600', category: 'Trail Clássica', yearBuilt: 1985, eraMinYear: 1985, value: 19400, annualUpkeep: 1350, image: assetPath('/assets/isometric/veh_moto_trail_1985.png') },
  { variantId: 'moto_custom_1978', dealerId: 'motos', vehicleKind: 'moto', name: 'Motocicleta Clássica 750cc', category: 'Motocicleta Custom', yearBuilt: 1978, eraMinYear: 1978, value: 22000, annualUpkeep: 1650, image: assetPath('/assets/isometric/veh_moto_custom_1978.png') },
  { variantId: 'moto_chopper_1980', dealerId: 'motos', vehicleKind: 'moto', name: 'Chopper Custom V-Twin', category: 'Chopper Custom', yearBuilt: 1980, eraMinYear: 1980, value: 28500, annualUpkeep: 1950, image: assetPath('/assets/isometric/veh_moto_chopper_1980.png') },
  { variantId: 'opala_1979', dealerId: 'exclusiva', vehicleKind: 'carro', name: 'Opala Diplomata 4.1', category: 'Sedã Executivo', yearBuilt: 1979, eraMinYear: 1979, value: 36000, annualUpkeep: 2800, image: assetPath('/assets/isometric/veh_opala_1979.png') },
  { variantId: 'gol_gt_1986', dealerId: 'multimarcas', vehicleKind: 'carro', name: 'Gol Quadrado GT 1.8', category: 'Carro Esportivo', yearBuilt: 1986, eraMinYear: 1986, value: 24000, annualUpkeep: 1900, image: assetPath('/assets/isometric/veh_gol_gt_1986.png') },
  { variantId: 'monza_1989', dealerId: 'multimarcas', vehicleKind: 'carro', name: 'Monza Classic SE', category: 'Sedã', yearBuilt: 1989, eraMinYear: 1989, value: 27000, annualUpkeep: 2100, image: assetPath('/assets/isometric/veh_monza_1989.png') },
  { variantId: 'impala_1967', dealerId: 'multimarcas', vehicleKind: 'carro', name: 'Impala Clássico V8', category: 'Sedã Clássico', yearBuilt: 1967, eraMinYear: 1967, value: 30500, annualUpkeep: 2350, image: assetPath('/assets/isometric/veh_impala_1967.png') },
  { variantId: 'santana_1992', dealerId: 'multimarcas', vehicleKind: 'carro', name: 'Santana Executivo 2000', category: 'Sedã Executivo', yearBuilt: 1992, eraMinYear: 1992, value: 32000, annualUpkeep: 2400, image: assetPath('/assets/isometric/veh_santana_1992.png') },
  { variantId: 'diplomata_coupe_1984', dealerId: 'multimarcas', vehicleKind: 'carro', name: 'Diplomata Coupé 4.1', category: 'Cupê Clássico', yearBuilt: 1984, eraMinYear: 1984, value: 33500, annualUpkeep: 2500, image: assetPath('/assets/isometric/veh_diplomata_coupe_1984.png') },
  { variantId: 'moto_esportiva_1993', dealerId: 'motos', vehicleKind: 'moto', name: 'Superbike 900 RR', category: 'Motocicleta Esportiva', yearBuilt: 1993, eraMinYear: 1993, value: 34000, annualUpkeep: 2300, image: assetPath('/assets/isometric/veh_moto_esportiva_1993.png') },
  { variantId: 'moto_touring_1995', dealerId: 'motos', vehicleKind: 'moto', name: 'Estradeira Grand Tourer 1200', category: 'Touring de Luxo', yearBuilt: 1995, eraMinYear: 1995, value: 39500, annualUpkeep: 2650, image: assetPath('/assets/isometric/veh_moto_touring_1995.png') },
  { variantId: 'uno_1994', dealerId: 'popular', vehicleKind: 'carro', name: 'Uno Mille Eletronic', category: 'Carro Popular', yearBuilt: 1994, eraMinYear: 1994, value: 12000, annualUpkeep: 1000, image: assetPath('/assets/isometric/veh_uno_1994.png') },
  { variantId: 'omega_1996', dealerId: 'exclusiva', vehicleKind: 'carro', name: 'Omega CD 4.1 Austral', category: 'Sedã Executivo', yearBuilt: 1996, eraMinYear: 1996, value: 52000, annualUpkeep: 3800, image: assetPath('/assets/isometric/veh_omega_1996.png') },
  { variantId: 'civic_2001', dealerId: 'exclusiva', vehicleKind: 'carro', name: 'Galaxie Landau Clássico', category: 'Sedã Executivo', yearBuilt: 1982, eraMinYear: 1982, value: 44000, annualUpkeep: 2900, image: assetPath('/assets/isometric/veh_civic_2001.png') },
  { variantId: 'fastback_1969', dealerId: 'exclusiva', vehicleKind: 'carro', name: 'Fastback V8 Mach 302', category: 'Esportivo Clássico', yearBuilt: 1969, eraMinYear: 1969, value: 62000, annualUpkeep: 4200, image: assetPath('/assets/isometric/veh_fastback_1969.png') },
  { variantId: 'cadillac_eldorado_1965', dealerId: 'exclusiva', vehicleKind: 'carro', name: 'Cadillac Eldorado Conversível', category: 'Conversível de Gala', yearBuilt: 1965, eraMinYear: 1965, value: 76000, annualUpkeep: 5100, image: assetPath('/assets/isometric/veh_cadillac_eldorado_1965.png') },
  { variantId: 'lincoln_limo_1977', dealerId: 'exclusiva', vehicleKind: 'carro', name: 'Limusine Presidencial', category: 'Luxo Blindado', yearBuilt: 1977, eraMinYear: 1977, value: 92000, annualUpkeep: 5800, image: assetPath('/assets/isometric/veh_lincoln_limo_1977.png') },
  { variantId: 'perua_rural_1969', dealerId: 'popular', vehicleKind: 'carro', name: 'Perua Rural Clássica', category: 'Perua de Família', yearBuilt: 1969, eraMinYear: 1969, value: 10900, annualUpkeep: 900, image: assetPath('/assets/isometric/veh_perua_rural_1969_v2.svg') },
  { variantId: 'del_rey_guia_1985', dealerId: 'popular', vehicleKind: 'carro', name: 'Del Rey Guia Sedã 1985', category: 'Sedã de Uso Diário', yearBuilt: 1985, eraMinYear: 1985, value: 16800, annualUpkeep: 1320, image: assetPath('/assets/isometric/veh_del_rey_guia_1985.svg') },
  { variantId: 'cupe_gran_turismo_1991', dealerId: 'multimarcas', vehicleKind: 'carro', name: 'Cupê Gran Turismo V6', category: 'Cupê Esportivo', yearBuilt: 1991, eraMinYear: 1991, value: 36500, annualUpkeep: 2650, image: assetPath('/assets/isometric/veh_cupe_gran_turismo_1991_v2.svg') },
  { variantId: 'conversivel_riviera_1962', dealerId: 'exclusiva', vehicleKind: 'carro', name: 'Conversível Riviera', category: 'Conversível Clássico', yearBuilt: 1962, eraMinYear: 1962, value: 88000, annualUpkeep: 5600, image: assetPath('/assets/isometric/veh_conversivel_riviera_1962_v2.svg') },
  { variantId: 'sedan_blindado_1998', dealerId: 'exclusiva', vehicleKind: 'carro', name: 'Sedã Blindado Executivo', category: 'Luxo Blindado', yearBuilt: 1998, eraMinYear: 1998, value: 98000, annualUpkeep: 6100, image: assetPath('/assets/isometric/veh_sedan_blindado_1998_v2.svg') },
];

/** Catálogo de Veículos do Século XX (cada modelo com sua imagem individual) */
export const VEHICLE_CATALOG: VehicleTemplate[] = BASE_VEHICLE_CATALOG;

export interface InvestmentCatalogItem {
  id: string;
  name: string;
  category: string;
  annualYieldRate: number;
  volatility: number;
  minYear: number;
  maxYear?: number;
  description: string;
}

export const INVESTMENT_CATALOG: InvestmentCatalogItem[] = [
  {
    id: 'poupanca',
    name: 'Caderneta de Poupança',
    category: 'Renda Fixa',
    annualYieldRate: 0.05,
    volatility: 0.01,
    minYear: 1900,
    description: 'Aplicação bancária tradicional de baixo risco e liquidez constante.',
  },
  {
    id: 'letras_cambio',
    name: 'Letras de Câmbio',
    category: 'Renda Fixa',
    annualYieldRate: 0.075,
    volatility: 0.03,
    minYear: 1900,
    description: 'Títulos clássicos emitidos por financeiras tradicionais com rentabilidade estável.',
  },
  {
    id: 'ouro_fisico',
    name: 'Barras de Ouro Físico',
    category: 'Metais Preciosos',
    annualYieldRate: 0.07,
    volatility: 0.08,
    minYear: 1900,
    description: 'Reserva de valor clássica em ouro custodiado contra instabilidades econômicas.',
  },
  {
    id: 'industria',
    name: 'Ações Industriais & Portuárias',
    category: 'Bolsa de Valores',
    annualYieldRate: 0.10,
    volatility: 0.14,
    minYear: 1900,
    description: 'Papéis de siderúrgicas, estaleiros e companhias de infraestrutura nacional.',
  },
  {
    id: 'arte',
    name: 'Obras de Arte & Antiguidades',
    category: 'Colecionáveis',
    annualYieldRate: 0.09,
    volatility: 0.11,
    minYear: 1900,
    description: 'Quadros raros, relíquias e peças valorizadas em leilões privados.',
  },
  {
    id: 'ortn',
    name: 'Títulos Públicos (ORTN)',
    category: 'Renda Fixa',
    annualYieldRate: 0.068,
    volatility: 0.02,
    minYear: 1900,
    description: 'Obrigações reajustáveis do tesouro de New Nort negociadas nas mesas bancárias.',
  },
  {
    id: 'commodities',
    name: 'Contratos de Café & Commodities',
    category: 'Commodities',
    annualYieldRate: 0.115,
    volatility: 0.17,
    minYear: 1900,
    description: 'Exportação agrícola e matérias-primas negociadas nas bolsas portuárias.',
  },
  {
    id: 'fundos',
    name: 'Fundos Imobiliários',
    category: 'Imóveis',
    annualYieldRate: 0.09,
    volatility: 0.07,
    minYear: 1900,
    description: 'Cotas de empreendimentos comerciais e edifícios de alto padrão nas capitais.',
  },
  {
    id: 'tecnologia',
    name: 'Telefonia & Energia Elétrica',
    category: 'Infraestrutura',
    annualYieldRate: 0.14,
    volatility: 0.22,
    minYear: 1900,
    description: 'Companhias de telecomunicações, radiodifusão e redes de energia em expansão.',
  },
];

export const UNIVERSITY_COURSES: UniversityCourse[] = [
  {
    id: 'administracao',
    name: 'Administração de Empresas',
    area: 'Gestão Corporativa',
    durationMonths: 24,
    tuition: 420,
    minIntelligence: 40,
    description: 'Forma executivos e administradores respeitados no mercado corporativo.',
  },
  {
    id: 'contabeis',
    name: 'Ciências Contábeis',
    area: 'Auditoria & Finanças',
    durationMonths: 24,
    tuition: 480,
    minIntelligence: 48,
    description: 'Domina balanços fiscais e blindagem contábil para despistar investigações.',
  },
  {
    id: 'economia',
    name: 'Ciências Econômicas',
    area: 'Mercado Financeiro',
    durationMonths: 30,
    tuition: 590,
    minIntelligence: 55,
    description: 'Habilita atuação como economista consultor de grandes grupos empresariais.',
  },
  {
    id: 'engenharia',
    name: 'Engenharia Civil',
    area: 'Obras & Infraestrutura',
    durationMonths: 36,
    tuition: 720,
    minIntelligence: 62,
    description: 'Permite assinar grandes empreendimentos e contratos públicos de fachada.',
  },
  {
    id: 'direito',
    name: 'Direito',
    area: 'Ciências Jurídicas',
    durationMonths: 36,
    tuition: 780,
    minIntelligence: 65,
    description: 'Credencial jurídica de alto prestígio com forte proteção contra a polícia.',
  },
  {
    id: 'medicina',
    name: 'Medicina',
    area: 'Ciências Médicas',
    durationMonths: 48,
    tuition: 1150,
    minIntelligence: 74,
    description: 'Status social impecável e altíssima credibilidade perante autoridades.',
  },
];

export const MAX_RELATIONSHIP_MONEY = 10000;

export const JOBS_CATALOG = [
  // Carreiras sem formação (salários baixos)
  {
    id: 'entregador_bicicleta',
    title: 'Entregador de Bicicleta',
    sector: 'Serviços de Entrega',
    salary: 4200,
    minIntelligence: 0,
    minReputacao: 0,
    requiredDegreeId: '',
    requiredDegreeName: 'Sem formação',
    requiresDegree: false,
    coverPower: 1,
  },
  {
    id: 'faxineiro',
    title: 'Faxineiro',
    sector: 'Limpeza e Conservação',
    salary: 4800,
    minIntelligence: 0,
    minReputacao: 0,
    requiredDegreeId: '',
    requiredDegreeName: 'Sem formação',
    requiresDegree: false,
    coverPower: 1,
  },
  {
    id: 'atendente_balcao',
    title: 'Atendente de Balcão',
    sector: 'Comércio Local',
    salary: 5400,
    minIntelligence: 10,
    minReputacao: 0,
    requiredDegreeId: '',
    requiredDegreeName: 'Sem formação',
    requiresDegree: false,
    coverPower: 1,
  },
  {
    id: 'repositor_mercado',
    title: 'Repositor de Mercado',
    sector: 'Varejo e Estoque',
    salary: 5800,
    minIntelligence: 10,
    minReputacao: 0,
    requiredDegreeId: '',
    requiredDegreeName: 'Sem formação',
    requiresDegree: false,
    coverPower: 1,
  },
  {
    id: 'ajudante_obras',
    title: 'Ajudante de Obras',
    sector: 'Construção Civil',
    salary: 6600,
    minIntelligence: 5,
    minReputacao: 5,
    requiredDegreeId: '',
    requiredDegreeName: 'Sem formação',
    requiresDegree: false,
    coverPower: 1,
  },
  {
    id: 'garcom',
    title: 'Garçom de Restaurante',
    sector: 'Hospitalidade',
    salary: 7200,
    minIntelligence: 15,
    minReputacao: 10,
    requiredDegreeId: '',
    requiredDegreeName: 'Sem formação',
    requiresDegree: false,
    coverPower: 2,
  },
  {
    id: 'vigia_noturno',
    title: 'Vigia Noturno',
    sector: 'Segurança Patrimonial',
    salary: 8400,
    minIntelligence: 20,
    minReputacao: 15,
    requiredDegreeId: '',
    requiredDegreeName: 'Sem formação',
    requiresDegree: false,
    coverPower: 2,
  },
  {
    id: 'motorista_particular',
    title: 'Motorista Particular',
    sector: 'Transporte Urbano',
    salary: 9600,
    minIntelligence: 25,
    minReputacao: 20,
    requiredDegreeId: '',
    requiredDegreeName: 'Sem formação',
    requiresDegree: false,
    coverPower: 2,
  },
  // Carreiras com formação superior
  {
    id: 'administrador',
    title: 'Administrador Executivo',
    sector: 'Gestão Corporativa',
    salary: 38000,
    minIntelligence: 45,
    minReputacao: 30,
    requiredDegreeId: 'administracao',
    requiredDegreeName: 'Administração de Empresas',
    requiresDegree: true,
    coverPower: 3,
  },
  {
    id: 'contador',
    title: 'Contador Corporativo',
    sector: 'Auditoria e Finanças',
    salary: 46000,
    minIntelligence: 52,
    minReputacao: 35,
    requiredDegreeId: 'contabeis',
    requiredDegreeName: 'Ciências Contábeis',
    requiresDegree: true,
    coverPower: 4,
  },
  {
    id: 'economista',
    title: 'Economista Financeiro',
    sector: 'Mercado Financeiro',
    salary: 58000,
    minIntelligence: 58,
    minReputacao: 45,
    requiredDegreeId: 'economia',
    requiredDegreeName: 'Ciências Econômicas',
    requiresDegree: true,
    coverPower: 4,
  },
  {
    id: 'engenheiro',
    title: 'Engenheiro Civil',
    sector: 'Obras e Infraestrutura',
    salary: 70000,
    minIntelligence: 65,
    minReputacao: 45,
    requiredDegreeId: 'engenharia',
    requiredDegreeName: 'Engenharia Civil',
    requiresDegree: true,
    coverPower: 5,
  },
  {
    id: 'advogado',
    title: 'Advogado Empresarial',
    sector: 'Direito',
    salary: 84000,
    minIntelligence: 68,
    minReputacao: 55,
    requiredDegreeId: 'direito',
    requiredDegreeName: 'Direito',
    requiresDegree: true,
    coverPower: 6,
  },
  {
    id: 'medico',
    title: 'Médico Cirurgião',
    sector: 'Saúde Privada',
    salary: 108000,
    minIntelligence: 76,
    minReputacao: 60,
    requiredDegreeId: 'medicina',
    requiredDegreeName: 'Medicina',
    requiresDegree: true,
    coverPower: 7,
  },
];

export const ABUSIVE_LOAN_INTEREST_RATE = 0.36; // 36% ao ano (juros abusivos)

export const ASSAULT_METHODS: Array<{
  id: 'socar' | 'bofetear' | 'chutar' | 'empurrar' | 'cabecada' | 'estrangular';
  label: string;
  pastVerb: string;
  damage: number;
  suspicion: number;
  policeCallBonus: number;
  shortDesc: string;
}> = [
  {
    id: 'bofetear',
    label: 'Bofetear',
    pastVerb: 'deu uma bofetada',
    damage: 6,
    suspicion: 8,
    policeCallBonus: 0.14,
    shortDesc: 'Agressão humilhante e rápida que fere mais a dignidade.',
  },
  {
    id: 'empurrar',
    label: 'Empurrar',
    pastVerb: 'empurrou com força',
    damage: 5,
    suspicion: 6,
    policeCallBonus: 0.1,
    shortDesc: 'Empurrão violento capaz de derrubar o alvo no chão.',
  },
  {
    id: 'socar',
    label: 'Socar',
    pastVerb: 'desferiu um soco',
    damage: 14,
    suspicion: 14,
    policeCallBonus: 0.24,
    shortDesc: 'Golpe direto e forte que deixa marcas visíveis.',
  },
  {
    id: 'chutar',
    label: 'Chutar',
    pastVerb: 'desferiu um chute',
    damage: 16,
    suspicion: 15,
    policeCallBonus: 0.26,
    shortDesc: 'Chute brutal com alto potencial de lesão.',
  },
  {
    id: 'cabecada',
    label: 'Cabeçada',
    pastVerb: 'acertou uma cabeçada',
    damage: 19,
    suspicion: 18,
    policeCallBonus: 0.3,
    shortDesc: 'Golpe violento à curta distância com risco de sangramento.',
  },
  {
    id: 'estrangular',
    label: 'Estrangular',
    pastVerb: 'tentou estrangular',
    damage: 28,
    suspicion: 26,
    policeCallBonus: 0.44,
    shortDesc: 'Agressão gravíssima tratada como tentativa de crime hediondo.',
  },
];

export const BODY_PARTS: Array<{
  id: 'rosto' | 'boca' | 'cabeca' | 'peito' | 'barriga' | 'costelas' | 'bracos' | 'pernas';
  label: string;
  prepLabel: string;
  damageMult: number;
  severityBonus: number;
}> = [
  { id: 'rosto', label: 'Rosto', prepLabel: 'no rosto', damageMult: 1.25, severityBonus: 1 },
  { id: 'boca', label: 'Boca', prepLabel: 'na boca', damageMult: 1.2, severityBonus: 1 },
  { id: 'cabeca', label: 'Cabeça', prepLabel: 'na cabeça', damageMult: 1.45, severityBonus: 2 },
  { id: 'peito', label: 'Peito', prepLabel: 'no peito', damageMult: 1.1, severityBonus: 1 },
  { id: 'barriga', label: 'Barriga', prepLabel: 'na barriga', damageMult: 1.15, severityBonus: 1 },
  { id: 'costelas', label: 'Costelas', prepLabel: 'nas costelas', damageMult: 1.3, severityBonus: 1 },
  { id: 'bracos', label: 'Braços', prepLabel: 'nos braços', damageMult: 0.9, severityBonus: 0 },
  { id: 'pernas', label: 'Pernas', prepLabel: 'nas pernas', damageMult: 0.95, severityBonus: 0 },
];

export interface LawyerProfile {
  id: LawyerTier;
  name: string;
  age: number;
  gender: 'M' | 'F';
  specialty: string;
  /** Nível de conhecimento jurídico, de 0 a 100. Acompanha os honorários. */
  knowledgeLevel: number;
  knowledgeLabel: string;
  /** Honorários cobrados por rodada enquanto o contrato estiver ativo. */
  retainer: number;
  /** Bônus real de defesa usado em tribunal, fiança e liberdade condicional. */
  defenseBonus: number;
  description: string;
  avatar: AvatarConfig;
}

function lawyerAvatar(partial: Partial<AvatarConfig> & Pick<AvatarConfig, 'gender' | 'skinTone' | 'hairStyle' | 'hairColor' | 'outfit'>): AvatarConfig {
  return {
    ...DEFAULT_AVATAR,
    facialHair: 'nenhum',
    facialMark: 'nenhuma',
    accessory: 'nenhum',
    agingLevel: 'auto',
    ...partial,
  };
}

/**
 * Advogados contratáveis, do mais barato ao mais caro. São personagens com
 * retrato no padrão do jogo; o nível de conhecimento cresce junto com os
 * honorários e alimenta o bônus de defesa do motor.
 */
export const LAWYER_PROFILES: LawyerProfile[] = [
  {
    id: 'adv_rafael_mendes',
    name: 'Rafael Mendes',
    age: 29,
    gender: 'M',
    specialty: 'Defesa criminal inicial',
    knowledgeLevel: 28,
    knowledgeLabel: 'Graduado',
    retainer: 800,
    defenseBonus: 8,
    description: 'Advogado jovem e acessível. Resolve acusações simples, mas ainda aprende os caminhos dos tribunais de New Nort.',
    avatar: lawyerAvatar({ gender: 'M', skinTone: AVATAR_SKIN_TONES[1], hairStyle: 'curto', hairColor: AVATAR_HAIR_COLORS[1], outfit: 'blazer', bgTone: AVATAR_BG_TONES[3] }),
  },
  {
    id: 'adv_beatriz_almeida',
    name: 'Beatriz Almeida',
    age: 34,
    gender: 'F',
    specialty: 'Processo penal e audiências',
    knowledgeLevel: 42,
    knowledgeLabel: 'Pós-graduado',
    retainer: 1500,
    defenseBonus: 14,
    description: 'Organizada e firme nas audiências. Conhece bem os juízes das varas criminais e prepara a defesa sem deixar pontas soltas.',
    avatar: lawyerAvatar({ gender: 'F', skinTone: AVATAR_SKIN_TONES[2], hairStyle: 'liso', hairColor: AVATAR_HAIR_COLORS[0], outfit: 'tailleur_vinho', bgTone: AVATAR_BG_TONES[1] }),
  },
  {
    id: 'adv_tomas_ribeiro',
    name: 'Tomás Ribeiro',
    age: 41,
    gender: 'M',
    specialty: 'Provas, escutas e crime organizado',
    knowledgeLevel: 58,
    knowledgeLabel: 'Pós-graduado',
    retainer: 2800,
    defenseBonus: 20,
    description: 'Especialista em desmontar provas frágeis e escutas mal conduzidas. Já tirou muitos associados de acusações pesadas.',
    avatar: lawyerAvatar({ gender: 'M', skinTone: AVATAR_SKIN_TONES[3], hairStyle: 'executivo', hairColor: AVATAR_HAIR_COLORS[0], facialHair: 'barba_curta', outfit: 'terno', bgTone: AVATAR_BG_TONES[0] }),
  },
  {
    id: 'adv_helena_vasconcellos',
    name: 'Helena Vasconcellos',
    age: 47,
    gender: 'F',
    specialty: 'Tribunal, recursos e liberdade condicional',
    knowledgeLevel: 72,
    knowledgeLabel: 'Mestre',
    retainer: 4500,
    defenseBonus: 26,
    description: 'Oradora temida no tribunal e paciente nos recursos. Sabe exatamente quando pedir fiança e quando esperar a condicional.',
    avatar: lawyerAvatar({ gender: 'F', skinTone: AVATAR_SKIN_TONES[0], hairStyle: 'ondulado', hairColor: AVATAR_HAIR_COLORS[2], outfit: 'blazer_offwhite', accessory: 'oculos', bgTone: AVATAR_BG_TONES[4] }),
  },
  {
    id: 'adv_augusto_ferraz',
    name: 'Augusto Ferraz',
    age: 55,
    gender: 'M',
    specialty: 'Defesa de chefes e proteção do patrimônio',
    knowledgeLevel: 85,
    knowledgeLabel: 'Doutor',
    retainer: 6800,
    defenseBonus: 31,
    description: 'Advogado das cúpulas. Protege o cliente, a família e o patrimônio com estratégias montadas antes mesmo da acusação.',
    avatar: lawyerAvatar({ gender: 'M', skinTone: AVATAR_SKIN_TONES[3], hairStyle: 'slicked', hairColor: AVATAR_HAIR_COLORS[4], facialHair: 'bigode', outfit: 'sobretudo', bgTone: AVATAR_BG_TONES[2] }),
  },
  {
    id: 'adv_valentina_moretti',
    name: 'Valentina Moretti',
    age: 61,
    gender: 'F',
    specialty: 'Estratégia penal completa para grandes chefes',
    knowledgeLevel: 96,
    knowledgeLabel: 'Doutor - PhD',
    retainer: 9500,
    defenseBonus: 38,
    description: 'A defesa mais respeitada de New Nort. Conhece cada lei, cada juiz e cada brecha; promotores pensam duas vezes antes de enfrentá-la.',
    avatar: lawyerAvatar({ gender: 'F', skinTone: AVATAR_SKIN_TONES[1], hairStyle: 'cacheado', hairColor: AVATAR_HAIR_COLORS[6], outfit: 'vestido_preto_veludo', bgTone: AVATAR_BG_TONES[1] }),
  },
];

export function getLawyerProfile(tier: LawyerTier): LawyerProfile | null {
  return LAWYER_PROFILES.find((lawyer) => lawyer.id === tier) ?? null;
}

/** Converte identificadores antigos de advogado para o personagem equivalente. */
export function migrateLawyerTier(tier: string | undefined): LawyerTier {
  if (tier === 'criminalista') return 'adv_beatriz_almeida';
  if (tier === 'elite' || tier === 'sindicato') return 'adv_valentina_moretti';
  if (tier && getLawyerProfile(tier as LawyerTier)) return tier as LawyerTier;
  return 'publico';
}

export const LAWYER_OPTIONS: Record<
  LawyerTier,
  { name: string; retainer: number; defenseBonus: number; description: string }
> = {
  publico: {
    name: 'Defensor Público',
    retainer: 0,
    defenseBonus: 2,
    description: 'Atendimento gratuito do Estado, com pouca influência e recursos limitados.',
  },
  ...Object.fromEntries(
    LAWYER_PROFILES.map((lawyer) => [
      lawyer.id,
      {
        name: lawyer.name,
        retainer: lawyer.retainer,
        defenseBonus: lawyer.defenseBonus,
        description: lawyer.description,
      },
    ])
  ),
  // Equivalentes dos identificadores antigos, apenas para saves não migrados.
  criminalista: {
    name: 'Beatriz Almeida',
    retainer: 1500,
    defenseBonus: 14,
    description: 'Organizada e firme nas audiências.',
  },
  elite: {
    name: 'Valentina Moretti',
    retainer: 9500,
    defenseBonus: 38,
    description: 'A defesa mais respeitada de New Nort.',
  },
  sindicato: {
    name: 'Valentina Moretti',
    retainer: 9500,
    defenseBonus: 38,
    description: 'A defesa mais respeitada de New Nort.',
  },
} as Record<LawyerTier, { name: string; retainer: number; defenseBonus: number; description: string }>;

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'primeiro_dinheiro', title: 'Primeiro Pé-de-Meia', description: 'Acumule $10.000 em patrimônio líquido.', category: 'Finanças' },
  { id: 'milionario', title: 'Magnata da Cidade', description: 'Alcance $1.000.000 em patrimônio líquido.', category: 'Finanças' },
  { id: 'imperio_bilionario', title: 'Império Bilionário', description: 'Ultrapasse $10.000.000 de patrimônio.', category: 'Finanças' },
  { id: 'batismo_sangue', title: 'Batismo na Máfia', description: 'Ingresse em uma família da máfia.', category: 'Máfia' },
  { id: 'caporegime_rank', title: 'Comandante de Rua', description: 'Alcance o cargo de Caporegime.', category: 'Máfia' },
  { id: 'chefe_supremo', title: 'Chefe', description: 'Torne-se Chefe de uma família ou funde seu império.', category: 'Máfia' },
  { id: 'traidor_sobrevivente', title: 'Mudança de Lealdade', description: 'Troque de Família e sobreviva.', category: 'Máfia' },
  { id: 'proprietario', title: 'Dono de Negócio', description: 'Compre seu primeiro estabelecimento comercial.', category: 'Negócios' },
  { id: 'conglomerado', title: 'Conglomerado Urbano', description: 'Administre 4 ou mais negócios simultaneamente.', category: 'Negócios' },
  { id: 'dono_distrito', title: 'Senhor do Bairro', description: 'Conquiste o controle dominante de um território.', category: 'Territórios' },
  { id: 'rei_cidade', title: 'Dono da Cidade', description: 'Domine 4 territórios no mapa urbano.', category: 'Territórios' },
  { id: 'ficha_limpa', title: 'Absolvido no Tribunal', description: 'Vença um processo criminal e evite a condenação.', category: 'Justiça' },
  { id: 'rei_cela', title: 'Poder Atrás das Grades', description: 'Conduza operações da máfia enquanto cumpre pena.', category: 'Justiça' },
  { id: 'vida_nova', title: 'Fora do Jogo', description: 'Abandone o crime organizado e reconstrua sua vida.', category: 'Trajetória' },
  { id: 'familia_unida', title: 'Laços de Sangue', description: 'Case-se e tenha pelo menos um filho.', category: 'Família' },
  { id: 'longevidade', title: 'Veterano Lendário', description: 'Chegue aos 80 anos de idade.', category: 'Vida' },
];

export const CITIES_BY_COUNTRY: Array<{ country: string; cities: string[] }> = [
  {
    country: 'New Nort',
    cities: ['New Nort'],
  },
];

export const MALE_NAMES = [
  'Lorenzo', 'Marco', 'Matteo', 'Lucas', 'Gabriel', 'Rafael', 'Vicente', 'Enzo',
  'Viktor', 'Dante', 'Bruno', 'Leonardo', 'Henrique', 'Sandro', 'Tomás', 'Caio',
];

export const FEMALE_NAMES = [
  'Elena', 'Sofia', 'Valentina', 'Camila', 'Isabella', 'Beatriz', 'Giulia', 'Clara',
  'Laura', 'Helena', 'Mariana', 'Bianca', 'Gabriela', 'Lorena', 'Cecília', 'Lívia',
];

export const FIRST_NAMES = [...MALE_NAMES, ...FEMALE_NAMES];

export const LAST_NAMES = [
  'Moretti', 'Bellini', 'Almeida', 'Santoro', 'Ferraz', 'Vargas', 'Castellano',
  'Ribeiro', 'Costello', 'Volkov', 'Mendes', 'Lombardi', 'Cardoso', 'Delgado',
  'Sato', 'Romano', 'Oliveira', 'Bianchi',
];

export const PERSONALITIES = [
  'Ambicioso', 'Leal', 'Calculista', 'Impulsivo', 'Prudente',
  'Carismático', 'Desconfiado', 'Generoso', 'Vingativo', 'Pragmático',
];

/* ============================================================================
 * ESTILO DE VIDA (Finanças > Estilo de Vida): Alimentação, Academia e Plano de Saúde
 * ============================================================================ */

export interface FoodPlanDef {
  id: FoodPlanId;
  name: string;
  monthlyCost: number;
  monthlyHealthDelta: number;
  monthlyHappinessDelta: number;
  illnessRiskMultiplier: number;
  tagline: string;
}

export const FOOD_PLANS: FoodPlanDef[] = [
  {
    id: 'basica',
    name: 'Alimentação Básica',
    monthlyCost: 120,
    monthlyHealthDelta: -1,
    monthlyHappinessDelta: 0,
    illnessRiskMultiplier: 1.35,
    tagline: 'Marmitas baratas e lanches rápidos de balcão. Custo mínimo, mas baixa nutrição.',
  },
  {
    id: 'caseira',
    name: 'Refeições Caseiras',
    monthlyCost: 360,
    monthlyHealthDelta: 1,
    monthlyHappinessDelta: 1,
    illnessRiskMultiplier: 0.95,
    tagline: 'Cardápio equilibrado de feira fresca, carnes e massas tradicionais.',
  },
  {
    id: 'executiva',
    name: 'Culinária Executiva',
    monthlyCost: 950,
    monthlyHealthDelta: 2,
    monthlyHappinessDelta: 2,
    illnessRiskMultiplier: 0.72,
    tagline: 'Restaurantes selecionados, ingredientes nobres e rotina nutricional controlada.',
  },
  {
    id: 'chef',
    name: 'Chef Particular & Dieta Exclusiva',
    monthlyCost: 2600,
    monthlyHealthDelta: 3,
    monthlyHappinessDelta: 3,
    illnessRiskMultiplier: 0.5,
    tagline: 'Gastronomia sob medida preparada diariamente com suplementação completa.',
  },
];

export interface GymPlanDef {
  id: GymPlanId;
  name: string;
  monthlyCost: number;
  monthlyHealthDelta: number;
  monthlyHappinessDelta: number;
  strengthBonusPerSession: number;
  illnessRiskMultiplier: number;
  tagline: string;
}

export const GYM_PLANS: GymPlanDef[] = [
  {
    id: 'nenhuma',
    name: 'Sem Academia (Treino de Rua)',
    monthlyCost: 0,
    monthlyHealthDelta: 0,
    monthlyHappinessDelta: 0,
    strengthBonusPerSession: 0,
    illnessRiskMultiplier: 1.08,
    tagline: 'Apenas exercícios improvisados sem taxa por rodada ou acompanhamento.',
  },
  {
    id: 'bairro',
    name: 'Academia de Bairro',
    monthlyCost: 140,
    monthlyHealthDelta: 1,
    monthlyHappinessDelta: 0,
    strengthBonusPerSession: 2,
    illnessRiskMultiplier: 0.92,
    tagline: 'Anilhas de ferro, sacos de boxe e estrutura direta para manter o ritmo.',
  },
  {
    id: 'executivo',
    name: 'Clube Atlético Executivo',
    monthlyCost: 480,
    monthlyHealthDelta: 2,
    monthlyHappinessDelta: 1,
    strengthBonusPerSession: 4,
    illnessRiskMultiplier: 0.8,
    tagline: 'Equipamentos modernos, sauna, piscina térmica e instrutores dedicados.',
  },
  {
    id: 'privado',
    name: 'Centro Privado & Personal',
    monthlyCost: 1400,
    monthlyHealthDelta: 3,
    monthlyHappinessDelta: 2,
    strengthBonusPerSession: 7,
    illnessRiskMultiplier: 0.68,
    tagline: 'Treinador exclusivo, fisioterapia esportiva e recuperação de alto nível.',
  },
];

export interface HealthPlanDef {
  id: HealthPlanId;
  name: string;
  monthlyCost: number;
  unlocksSpecialists: boolean;
  consultationDiscount: number; // 0..1 (1 = 100% coberto)
  illnessRiskMultiplier: number;
  cureBonusChance: number; // extra cure rate
  tagline: string;
}

export const HEALTH_PLANS: HealthPlanDef[] = [
  {
    id: 'nenhum',
    name: 'Sem Plano de Saúde',
    monthlyCost: 0,
    unlocksSpecialists: false,
    consultationDiscount: 0,
    illnessRiskMultiplier: 1.15,
    cureBonusChance: 0,
    tagline: 'Apenas atendimento particular com Clínico Geral. Especialistas bloqueados.',
  },
  {
    id: 'essencial',
    name: 'Plano Essencial',
    monthlyCost: 240,
    unlocksSpecialists: true,
    consultationDiscount: 0.5,
    illnessRiskMultiplier: 0.9,
    cureBonusChance: 0.1,
    tagline: 'Libera escolha de médicos especialistas com 50% de desconto nas consultas.',
  },
  {
    id: 'executivo',
    name: 'Plano Executivo',
    monthlyCost: 720,
    unlocksSpecialists: true,
    consultationDiscount: 0.8,
    illnessRiskMultiplier: 0.78,
    cureBonusChance: 0.18,
    tagline: 'Rede hospitalar de ponta com 80% de cobertura e alta taxa de recuperação.',
  },
  {
    id: 'vip',
    name: 'Plano Hospitalar Exclusivo',
    monthlyCost: 1900,
    unlocksSpecialists: true,
    consultationDiscount: 1,
    illnessRiskMultiplier: 0.65,
    cureBonusChance: 0.28,
    tagline: 'Cobertura total (100%) com os maiores especialistas da cidade sem custo por consulta.',
  },
];

/* ============================================================================
 * SISTEMA DE SAÚDE, DOENÇAS (LEVE / MEDIANA / GRAVE) E ESPECIALISTAS MÉDICOS
 * ============================================================================ */

export interface IllnessTemplate {
  id: string;
  name: string;
  severity: IllnessSeverity;
  specialty: MedicalSpecialtyId;
  description: string;
  monthlyHealthDrain: number;
  monthlyHappinessDrain: number;
  lethalRisk: number; // chance per month if untreated & low health
  minAge?: number;
}

export const ILLNESS_CATALOG: IllnessTemplate[] = [
  // Leves
  {
    id: 'gripe_comum',
    name: 'Gripe Forte',
    severity: 'leve',
    specialty: 'clinico_geral',
    description: 'Febre baixa, coriza e fadiga muscular que derrubam seu ritmo por rodada.',
    monthlyHealthDrain: 3,
    monthlyHappinessDrain: 2,
    lethalRisk: 0,
  },
  {
    id: 'gastrite_leve',
    name: 'Gastrite Nervosa',
    severity: 'leve',
    specialty: 'gastroenterologista',
    description: 'Queimação estomacal e desconforto após as refeições.',
    monthlyHealthDrain: 3,
    monthlyHappinessDrain: 3,
    lethalRisk: 0,
  },
  {
    id: 'dermatite_alergica',
    name: 'Dermatite Alérgica',
    severity: 'leve',
    specialty: 'dermatologista',
    description: 'Irritação cutânea persistente causada por estresse e ambiente urbano.',
    monthlyHealthDrain: 2,
    monthlyHappinessDrain: 3,
    lethalRisk: 0,
  },
  {
    id: 'sinusite_aguda',
    name: 'Sinusite Aguda',
    severity: 'leve',
    specialty: 'pneumologista',
    description: 'Pressão facial e dores de cabeça recorrentes que atrapalham a concentração.',
    monthlyHealthDrain: 3,
    monthlyHappinessDrain: 2,
    lethalRisk: 0,
  },
  // Medianas
  {
    id: 'bronquite_aguda',
    name: 'Bronquite Aguda',
    severity: 'mediana',
    specialty: 'pneumologista',
    description: 'Tosse intensa, chiado no peito e falta de ar em esforços moderados.',
    monthlyHealthDrain: 6,
    monthlyHappinessDrain: 4,
    lethalRisk: 0.015,
  },
  {
    id: 'infeccao_bacteriana',
    name: 'Infecção Bacteriana',
    severity: 'mediana',
    specialty: 'infectologista',
    description: 'Febre alta persistente que exige antibióticos prescritos por especialista.',
    monthlyHealthDrain: 7,
    monthlyHappinessDrain: 5,
    lethalRisk: 0.02,
  },
  {
    id: 'ulcera_gastrica',
    name: 'Úlcera Gástrica',
    severity: 'mediana',
    specialty: 'gastroenterologista',
    description: 'Dores abdominais severas agravadas por alimentação irregular e tensão.',
    monthlyHealthDrain: 6,
    monthlyHappinessDrain: 5,
    lethalRisk: 0.015,
    minAge: 16,
  },
  {
    id: 'hipertensao_arterial',
    name: 'Hipertensão Arterial',
    severity: 'mediana',
    specialty: 'cardiologista',
    description: 'Pressão elevada constante que sobrecarrega o coração sem acompanhamento.',
    monthlyHealthDrain: 6,
    monthlyHappinessDrain: 3,
    lethalRisk: 0.025,
    minAge: 22,
  },
  // Graves
  {
    id: 'pneumonia_severa',
    name: 'Pneumonia Severa',
    severity: 'grave',
    specialty: 'pneumologista',
    description: 'Comprometimento pulmonar sério com febre alta e risco imediato sem tratamento.',
    monthlyHealthDrain: 12,
    monthlyHappinessDrain: 7,
    lethalRisk: 0.08,
  },
  {
    id: 'arritmia_grave',
    name: 'Arritmia Cardíaca Grave',
    severity: 'grave',
    specialty: 'cardiologista',
    description: 'Alteração severa nos batimentos que exige intervenção cardiológica urgente.',
    monthlyHealthDrain: 13,
    monthlyHappinessDrain: 7,
    lethalRisk: 0.095,
    minAge: 24,
  },
  {
    id: 'sepse_infecciosa',
    name: 'Infecção Sistêmica Grave',
    severity: 'grave',
    specialty: 'infectologista',
    description: 'Quadro infeccioso agressivo que ameaça múltiplos órgãos se não tratado.',
    monthlyHealthDrain: 14,
    monthlyHappinessDrain: 8,
    lethalRisk: 0.11,
  },
  {
    id: 'hepatite_severa',
    name: 'Hepatite Aguda Grave',
    severity: 'grave',
    specialty: 'gastroenterologista',
    description: 'Inflamação hepática grave acompanhada de fraqueza extrema e icterícia.',
    monthlyHealthDrain: 11,
    monthlyHappinessDrain: 7,
    lethalRisk: 0.08,
    minAge: 14,
  },
];

export interface MedicalSpecialistDef {
  id: MedicalSpecialtyId;
  name: string;
  area: string;
  baseCost: number;
  requiresHealthPlan: boolean;
  description: string;
}

export const MEDICAL_SPECIALISTS: MedicalSpecialistDef[] = [
  {
    id: 'clinico_geral',
    name: 'Clínico Geral',
    area: 'Triagem & Doenças Comuns',
    baseCost: 1200,
    requiresHealthPlan: false,
    description: 'Atendimento geral sem necessidade de plano. Eficaz em quadros leves e prevenção.',
  },
  {
    id: 'pneumologista',
    name: 'Pneumologista',
    area: 'Pulmões & Vias Respiratórias',
    baseCost: 1600,
    requiresHealthPlan: true,
    description: 'Especialista em sinusite, bronquite aguda e pneumonia severa.',
  },
  {
    id: 'cardiologista',
    name: 'Cardiologista',
    area: 'Coração & Pressão Arterial',
    baseCost: 1900,
    requiresHealthPlan: true,
    description: 'Especialista em hipertensão e arritmias cardíacas graves.',
  },
  {
    id: 'gastroenterologista',
    name: 'Gastroenterologista',
    area: 'Sistema Digestivo & Fígado',
    baseCost: 1650,
    requiresHealthPlan: true,
    description: 'Especialista em gastrite, úlcera gástrica e hepatite aguda.',
  },
  {
    id: 'infectologista',
    name: 'Infectologista',
    area: 'Infecções & Imunidade',
    baseCost: 1850,
    requiresHealthPlan: true,
    description: 'Especialista em infecções bacterianas e quadros infecciosos graves.',
  },
  {
    id: 'dermatologista',
    name: 'Dermatologista',
    area: 'Pele & Alergias',
    baseCost: 1400,
    requiresHealthPlan: true,
    description: 'Especialista em dermatites, alergias e cuidados cutâneos.',
  },
];

export function getFoodPlan(id?: FoodPlanId): FoodPlanDef {
  return FOOD_PLANS.find((f) => f.id === id) || FOOD_PLANS[1]; // Padrão: Refeições Caseiras ou Básica
}

export function getGymPlan(id?: GymPlanId): GymPlanDef {
  return GYM_PLANS.find((g) => g.id === id) || GYM_PLANS[0];
}

export function getHealthPlan(id?: HealthPlanId): HealthPlanDef {
  return HEALTH_PLANS.find((h) => h.id === id) || HEALTH_PLANS[0];
}

export function getMedicalSpecialist(id?: MedicalSpecialtyId): MedicalSpecialistDef {
  return MEDICAL_SPECIALISTS.find((m) => m.id === id) || MEDICAL_SPECIALISTS[0];
}

/* ============================================================================
 * CATÁLOGO DE PRESENTES (INTERAÇÕES COM PERSONAGENS)
 * ============================================================================ */

export const GIFT_CATALOG: GiftItemDef[] = [
  {
    id: 'caixa_bombons',
    name: 'Caixa de Bombons Artesanais',
    category: 'simples',
    price: 45,
    relationBonus: 6,
    trustBonus: 2,
    description: 'Doce tradicional embrulhado à mão. Gestual simples e sempre bem-vindo.',
  },
  {
    id: 'buque_rosas',
    name: 'Buquê de Rosas Vermelhas',
    category: 'simples',
    price: 90,
    relationBonus: 9,
    trustBonus: 3,
    description: 'Arranjo clássico de floricultura que aquece qualquer conversa.',
  },
  {
    id: 'livro_capa_dura',
    name: 'Livro Edição Capa Dura',
    category: 'simples',
    price: 140,
    relationBonus: 10,
    trustBonus: 5,
    description: 'Clássico encadernado em couro para presentes refinados.',
  },
  {
    id: 'disco_vinil_raro',
    name: 'Disco de Vinil Importado',
    category: 'classico',
    price: 260,
    relationBonus: 13,
    trustBonus: 5,
    description: 'Prensagem rara de jazz e ópera italiana muito cobiçada.',
  },
  {
    id: 'perfume_italiano',
    name: 'Perfume Italiano Clássico',
    category: 'classico',
    price: 650,
    relationBonus: 16,
    trustBonus: 7,
    description: 'Fragrância importada de Milão com frasco de cristal lapidado.',
  },
  {
    id: 'vinho_safra_antiga',
    name: 'Vinho Barolo Safra Reserva',
    category: 'classico',
    price: 1200,
    relationBonus: 19,
    trustBonus: 9,
    description: 'Garrafa numerada da Toscana para ocasiões de respeito.',
    minAge: 16,
  },
  {
    id: 'relogio_suico',
    name: 'Relógio Suíço em Ouro',
    category: 'luxo',
    price: 4800,
    relationBonus: 26,
    trustBonus: 13,
    description: 'Cronógrafo mecânico de precisão que impõe prestígio imediato.',
    minAge: 18,
  },
  {
    id: 'colar_joia',
    name: 'Colar de Ouro e Esmeralda',
    category: 'luxo',
    price: 9500,
    relationBonus: 34,
    trustBonus: 17,
    description: 'Peça exclusiva de alta joalheria capaz de selar laços profundos.',
    minAge: 18,
  },
];

export function getGiftById(id?: string): GiftItemDef {
  return GIFT_CATALOG.find((g) => g.id === id) || GIFT_CATALOG[0];
}

/* ============================================================================
 * BEM-ESTAR: MÉDICOS E PSICÓLOGOS COM ATRIBUTO DE EFICÁCIA
 * ============================================================================ */

export const DOCTOR_PROFILES: DoctorProfileDef[] = [
  {
    id: 'doc_clinico_barato',
    name: 'Doutor Mário Ferretti',
    gender: 'M',
    age: 54,
    personality: 'Prático',
    clinic: 'Posto Clínico da Rua 9',
    specialtyId: 'clinico_geral',
    specialtyLabel: 'Clínico Geral',
    efficacy: 66,
    baseCost: 420,
    requiresHealthPlan: false,
    bio: 'Médico de bairro experiente em triagem rápida e consultas acessíveis.',
    avatar: {
      gender: 'M',
      skinTone: '#D19E78',
      hairStyle: 'calvo',
      hairColor: '#52525B',
      eyeColor: '#4A3525',
      faceShape: 'arredondado',
      eyebrowStyle: 'natural',
      eyeShape: 'arredondado',
      noseShape: 'largo',
      mouthShape: 'natural',
      facialHair: 'bigode',
      facialMark: 'nenhuma',
      outfit: 'colete_social',
      accessory: 'oculos',
      bgTone: '#1B2228',
    },
  },
  {
    id: 'doc_clinico_senior',
    name: 'Doutora Helena Lombardi',
    gender: 'F',
    age: 43,
    personality: 'Metódica',
    clinic: 'Clínica Santa Helena',
    specialtyId: 'clinico_geral',
    specialtyLabel: 'Clínico Geral Sênior',
    efficacy: 84,
    baseCost: 1150,
    requiresHealthPlan: false,
    bio: 'Clínica renomada com diagnóstico preciso para quadros leves e prevenção.',
    avatar: {
      gender: 'F',
      skinTone: '#EAC0A2',
      hairStyle: 'coque',
      hairColor: '#3B2314',
      eyeColor: '#2E5E4E',
      faceShape: 'oval',
      eyebrowStyle: 'arqueada',
      eyeShape: 'amendoado',
      noseShape: 'afilado',
      mouthShape: 'sorriso',
      facialHair: 'nenhum',
      facialMark: 'nenhuma',
      outfit: 'blazer_offwhite',
      accessory: 'oculos',
      bgTone: '#1E2429',
    },
  },
  {
    id: 'doc_pneumo',
    name: 'Doutor Augusto Conti',
    gender: 'M',
    age: 49,
    personality: 'Analítico',
    clinic: 'Instituto Pulmonar Central',
    specialtyId: 'pneumologista',
    specialtyLabel: 'Pneumologista',
    efficacy: 91,
    baseCost: 1600,
    requiresHealthPlan: false,
    bio: 'Especialista em vias respiratórias, bronquite aguda e pneumonias.',
    avatar: {
      gender: 'M',
      skinTone: '#D19E78',
      hairStyle: 'executivo',
      hairColor: '#27272A',
      eyeColor: '#334155',
      faceShape: 'alongado',
      eyebrowStyle: 'espessa',
      eyeShape: 'focado',
      noseShape: 'aquilino',
      mouthShape: 'firme',
      facialHair: 'cavanhaque',
      facialMark: 'nenhuma',
      outfit: 'blazer',
      accessory: 'nenhum',
      bgTone: '#19212A',
    },
  },
  {
    id: 'doc_cardio',
    name: 'Doutora Beatrice Santoro',
    gender: 'F',
    age: 46,
    personality: 'Precisa',
    clinic: 'Hospital Cardiológico Valdoria',
    specialtyId: 'cardiologista',
    specialtyLabel: 'Cardiologista',
    efficacy: 94,
    baseCost: 1950,
    requiresHealthPlan: false,
    bio: 'Referência hospitalar em coração, hipertensão e arritmias graves.',
    avatar: {
      gender: 'F',
      skinTone: '#E2B493',
      hairStyle: 'chanel',
      hairColor: '#1C1917',
      eyeColor: '#3D2B1F',
      faceShape: 'diamante',
      eyebrowStyle: 'arqueada',
      eyeShape: 'amendoado',
      noseShape: 'classico',
      mouthShape: 'firme',
      facialHair: 'nenhum',
      facialMark: 'sinais',
      outfit: 'tailleur_vinho',
      accessory: 'nenhum',
      bgTone: '#25181F',
    },
  },
  {
    id: 'doc_gastro',
    name: 'Doutor Rafael Moretti',
    gender: 'M',
    age: 39,
    personality: 'Atencioso',
    clinic: 'Centro Médico São Lucas',
    specialtyId: 'gastroenterologista',
    specialtyLabel: 'Gastroenterologista',
    efficacy: 89,
    baseCost: 1650,
    requiresHealthPlan: false,
    bio: 'Especialista em gastrite, úlcera e complicações hepáticas.',
    avatar: {
      gender: 'M',
      skinTone: '#D19E78',
      hairStyle: 'ondulado',
      hairColor: '#1E1B18',
      eyeColor: '#4A3222',
      faceShape: 'oval',
      eyebrowStyle: 'natural',
      eyeShape: 'amendoado',
      noseShape: 'classico',
      mouthShape: 'natural',
      facialHair: 'por_fazer',
      facialMark: 'nenhuma',
      outfit: 'terno',
      accessory: 'nenhum',
      bgTone: '#1B2421',
    },
  },
  {
    id: 'doc_infecto',
    name: 'Doutora Clara Visconti',
    gender: 'F',
    age: 37,
    personality: 'Rigorosa',
    clinic: 'Laboratório de Infectologia',
    specialtyId: 'infectologista',
    specialtyLabel: 'Infectologista',
    efficacy: 95,
    baseCost: 1900,
    requiresHealthPlan: false,
    bio: 'Pesquisadora de doenças infecciosas com altíssima taxa de cura.',
    avatar: {
      gender: 'F',
      skinTone: '#F5D0B5',
      hairStyle: 'longo',
      hairColor: '#6D3B1E',
      eyeColor: '#2563EB',
      faceShape: 'oval',
      eyebrowStyle: 'fina',
      eyeShape: 'expressivo',
      noseShape: 'afilado',
      mouthShape: 'natural',
      facialHair: 'nenhum',
      facialMark: 'sardas',
      outfit: 'blusa_perola',
      accessory: 'oculos',
      bgTone: '#18222B',
    },
  },
  {
    id: 'doc_dermato',
    name: 'Doutor Dante Rossi',
    gender: 'M',
    age: 35,
    personality: 'Elegante',
    clinic: 'Clínica Dermis & Estética',
    specialtyId: 'dermatologista',
    specialtyLabel: 'Dermatologista',
    efficacy: 88,
    baseCost: 1350,
    requiresHealthPlan: false,
    bio: 'Cuidados especializados para pele, alergias e dermatites urbanas.',
    avatar: {
      gender: 'M',
      skinTone: '#E2B493',
      hairStyle: 'topete',
      hairColor: '#292524',
      eyeColor: '#15803D',
      faceShape: 'angular',
      eyebrowStyle: 'arqueada',
      eyeShape: 'amendoado',
      noseShape: 'afilado',
      mouthShape: 'sorriso',
      facialHair: 'nenhum',
      facialMark: 'nenhuma',
      outfit: 'blazer',
      accessory: 'nenhum',
      bgTone: '#1F1F26',
    },
  },
];

export const PSYCHOLOGIST_PROFILES: PsychologistProfileDef[] = [
  {
    id: 'psy_acolhimento',
    name: 'Doutora Sofia Marchetti',
    gender: 'F',
    age: 34,
    personality: 'Empática',
    clinic: 'Espaço Terapêutico Horizonte',
    approach: 'Psicoterapia de Apoio',
    efficacy: 72,
    cost: 380,
    happinessGain: 10,
    healthGain: 2,
    bio: 'Escuta acolhedora para aliviar estresse cotidiano e recuperar o equilíbrio.',
    avatar: {
      gender: 'F',
      skinTone: '#D19E78',
      hairStyle: 'ondulado',
      hairColor: '#4A2B18',
      eyeColor: '#5C3A21',
      faceShape: 'arredondado',
      eyebrowStyle: 'natural',
      eyeShape: 'expressivo',
      noseShape: 'classico',
      mouthShape: 'sorriso',
      facialHair: 'nenhum',
      facialMark: 'nenhuma',
      outfit: 'cardiga_lavanda',
      accessory: 'nenhum',
      bgTone: '#211B2B',
    },
  },
  {
    id: 'psy_cognitiva',
    name: 'Doutor Enrico Valenti',
    gender: 'M',
    age: 44,
    personality: 'Sereno',
    clinic: 'Consultório Valenti de Psicologia',
    approach: 'Terapia Cognitivo-Comportamental',
    efficacy: 85,
    cost: 850,
    happinessGain: 16,
    healthGain: 4,
    bio: 'Sessões estruturadas que reduzem ansiedade, pressão e desgaste emocional.',
    avatar: {
      gender: 'M',
      skinTone: '#D19E78',
      hairStyle: 'curto',
      hairColor: '#18181B',
      eyeColor: '#2E231C',
      faceShape: 'quadrado',
      eyebrowStyle: 'natural',
      eyeShape: 'profundo',
      noseShape: 'largo',
      mouthShape: 'natural',
      facialHair: 'barba',
      facialMark: 'nenhuma',
      outfit: 'blazer',
      accessory: 'oculos',
      bgTone: '#1B1E28',
    },
  },
  {
    id: 'psy_psicanalise',
    name: 'Doutora Vittoria De Luca',
    gender: 'F',
    age: 56,
    personality: 'Perspicaz',
    clinic: 'Instituto Psicanalítico da Avenida',
    approach: 'Psicanálise Clássica de Alto Padrão',
    efficacy: 94,
    cost: 1750,
    happinessGain: 24,
    healthGain: 6,
    bio: 'Consultório reservado de referência para lidar com traumas e grandes decisões.',
    avatar: {
      gender: 'F',
      skinTone: '#EAC0A2',
      hairStyle: 'chanel',
      hairColor: '#71717A',
      eyeColor: '#334155',
      faceShape: 'angular',
      eyebrowStyle: 'fina',
      eyeShape: 'focado',
      noseShape: 'afilado',
      mouthShape: 'firme',
      facialHair: 'nenhum',
      facialMark: 'nenhuma',
      outfit: 'blazer_offwhite',
      accessory: 'oculos',
      bgTone: '#231D27',
    },
  },
];

export function getDoctorProfileById(id?: string): DoctorProfileDef {
  return DOCTOR_PROFILES.find((d) => d.id === id) || DOCTOR_PROFILES[0];
}

export function getPsychologistProfileById(id?: string): PsychologistProfileDef {
  return PSYCHOLOGIST_PROFILES.find((p) => p.id === id) || PSYCHOLOGIST_PROFILES[0];
}

