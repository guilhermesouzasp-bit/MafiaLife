export type NavTab =
  | 'vida'
  | 'atividades'
  | 'organizacao'
  | 'negocios'
  | 'financas'
  | 'patrimonio'
  | 'loja'
  | 'territorios'
  | 'policia'
  | 'estatisticas';

export type ScreenPhase = 'title' | 'create' | 'playing';

export type MafiaRank =
  | 'Associado'
  | 'Soldado'
  | 'Caporegime'
  | 'Subchefe'
  | 'Conselheiro'
  | 'Chefe';

export type RelationshipRole =
  | 'Pai'
  | 'Mãe'
  | 'Avô'
  | 'Avó'
  | 'Irmão'
  | 'Esposa'
  | 'Namorada'
  | 'Filho(a)'
  | 'Amigo(a)'
  | 'Rival'
  | 'Aliado'
  | 'Membro da Organização';

export type BusinessCategory =
  | 'Restaurante'
  | 'Bar'
  | 'Casa Noturna'
  | 'Cassino'
  | 'Empresa de Transporte'
  | 'Oficina'
  | 'Imobiliária'
  | 'Empresa de Segurança';

export type LawyerTier =
  | 'publico'
  | 'adv_rafael_mendes'
  | 'adv_beatriz_almeida'
  | 'adv_tomas_ribeiro'
  | 'adv_helena_vasconcellos'
  | 'adv_augusto_ferraz'
  | 'adv_valentina_moretti'
  // Identificadores antigos, mantidos apenas para migrar saves existentes.
  | 'criminalista'
  | 'elite'
  | 'sindicato';

export type AccountantTier = 'junior' | 'senior' | 'especialista';
export type AccountantBenefitsLevel = 0 | 1 | 2 | 3;

export type AgencyTierId = 'popular' | 'urbano' | 'prime';
export type DealershipTierId = 'popular' | 'multimarcas' | 'exclusiva' | 'motos';
export type VehicleKind = 'carro' | 'moto';

export type FoodPlanId = 'basica' | 'caseira' | 'executiva' | 'chef';
export type GymPlanId = 'nenhuma' | 'bairro' | 'executivo' | 'privado';
export type HealthPlanId = 'nenhum' | 'essencial' | 'executivo' | 'vip';

export interface LifestylePlans {
  foodPlanId: FoodPlanId;
  gymPlanId: GymPlanId;
  healthPlanId: HealthPlanId;
}

export type IllnessSeverity = 'leve' | 'mediana' | 'grave';

export type MedicalSpecialtyId =
  | 'clinico_geral'
  | 'cardiologista'
  | 'pneumologista'
  | 'gastroenterologista'
  | 'infectologista'
  | 'dermatologista';

export interface ActiveIllness {
  id: string;
  name: string;
  severity: IllnessSeverity;
  specialty: MedicalSpecialtyId;
  description: string;
  monthsActive: number;
  monthlyHealthDrain: number;
  monthlyHappinessDrain: number;
  lethalRisk: number;
}

export interface HealthState {
  activeIllness: ActiveIllness | null;
  lastDoctorVisitStep?: number;
  /** Quando verdadeiro, a escola exigiu acompanhamento psicológico para o menor de idade */
  schoolPsychologistRequired?: boolean;
}

export type TimelineCategory =
  | 'vida'
  | 'crime'
  | 'organizacao'
  | 'negocios'
  | 'financas'
  | 'relacionamentos'
  | 'policia'
  | 'territorio'
  | 'saude';

export type AvatarFaceShape =
  | 'oval'
  | 'quadrado'
  | 'angular'
  | 'arredondado'
  | 'diamante'
  | 'alongado';

export type AvatarEyeShape =
  | 'amendoado'
  | 'arredondado'
  | 'focado'
  | 'profundo'
  | 'expressivo';

export type AvatarEyebrowStyle =
  | 'natural'
  | 'espessa'
  | 'arqueada'
  | 'reta'
  | 'intensa'
  | 'fina';

export type AvatarNoseShape =
  | 'classico'
  | 'aquilino'
  | 'largo'
  | 'arrebitado'
  | 'afilado'
  | 'marcado';

export type AvatarMouthShape =
  | 'natural'
  | 'cheio'
  | 'firme'
  | 'fino'
  | 'sorriso'
  | 'determinado';

export type AvatarEarShape =
  | 'natural'
  | 'pequena'
  | 'grande'
  | 'aberta'
  | 'pontuda'
  | 'arredondada';

export type AvatarHairStyle =
  | 'curto'
  | 'classico'
  | 'pompadour'
  | 'executivo'
  | 'slicked'
  | 'ondulado'
  | 'liso'
  | 'cacheado'
  | 'afro'
  | 'dreads'
  | 'topete'
  | 'franja'
  | 'mullet'
  | 'coque_masc'
  | 'militar'
  | 'raspado'
  | 'calvo'
  | 'careca'
  | 'longo'
  | 'coque'
  | 'chanel';

export type AvatarFacialHair =
  | 'nenhum'
  | 'por_fazer'
  | 'bigode'
  | 'bigode_chevron'
  | 'cavanhaque'
  | 'barba_curta'
  | 'barba';

export type AvatarFacialMark =
  | 'nenhuma'
  | 'cicatriz_olho'
  | 'cicatriz_sobrancelha'
  | 'cicatriz_bochecha'
  | 'cicatriz_labio'
  | 'sinais'
  | 'sardas'
  | 'olheiras';

export type AvatarAgingLevel =
  | 'auto'
  | 'jovem'
  | 'adulto'
  | 'maduro'
  | 'veterano';

export type AvatarOutfit =
  | 'neutro'
  | 'casual'
  | 'polo'
  | 'jaqueta_jeans'
  | 'blazer'
  | 'colete_social'
  | 'terno'
  | 'sobretudo'
  | 'gala'
  | 'terno_seda'
  | 'prisao'
  | 'vestido'
  | 'vestido_esmeralda'
  | 'vestido_azul_noite'
  | 'blusa_perola'
  | 'tailleur_vinho'
  | 'cardiga_lavanda'
  | 'vestido_dourado'
  | 'vestido_preto_veludo'
  | 'blusa_seda_rosa'
  | 'sueter_gola_alta_creme'
  | 'jaqueta_couro_bordo'
  | 'vestido_floral_azul'
  | 'camisa_linho_oliva'
  | 'blazer_offwhite'
  | 'vestido_terracota'
  | 'casaco_trench_caramelo'
  | 'blusa_ombro_coral'
  | 'vestido_ameixa'
  | 'camisa_xadrez_elegante'
  | 'vestido_turquesa'
  | 'colete_alfaiataria_areia'
  | 'sueter_marinho_lenco';

export type ClothingStoreTierId = 'economica' | 'executiva' | 'luxo';

export interface ClothingStoreDef {
  id: ClothingStoreTierId;
  name: string;
  tierLabel: string;
  economicCondition: string;
  tagline: string;
  accentColor: string;
}

export interface ClothingCatalogItem {
  id: string;
  storeId: ClothingStoreTierId;
  outfitId: AvatarOutfit;
  name: string;
  category: string;
  price: number;
  repBonus: number;
  happinessBonus: number;
  styleDesc: string;
}

export interface AvatarConfig {
  gender?: 'M' | 'F';
  faceShape?: AvatarFaceShape;
  skinTone: string;
  eyeColor: string;
  eyeShape?: AvatarEyeShape;
  eyebrowStyle?: AvatarEyebrowStyle;
  noseShape?: AvatarNoseShape;
  mouthShape?: AvatarMouthShape;
  earShape?: AvatarEarShape;
  hairStyle: AvatarHairStyle;
  hairColor: string;
  facialHair: AvatarFacialHair;
  facialMark?: AvatarFacialMark;
  agingLevel?: AvatarAgingLevel;
  outfit: AvatarOutfit;
  accessory: 'nenhum' | 'oculos' | 'cicatriz' | 'chapeu' | 'brinco';
  bgTone: string;
}

export interface Attributes {
  /** Saúde (0-100) */
  saude: number;
  /** Felicidade (0-100) */
  felicidade: number;
  /** Inteligência (0-100) */
  inteligencia: number;
  /** Reputação (0-100) */
  reputacao: number;
  /** Lealdade (0-100) */
  lealdade: number;
}

export type BirthEraId = 'era_1942' | 'era_1952' | 'era_1962' | 'era_1972';

export interface BirthEraDef {
  id: BirthEraId;
  label: string;
  birthYear: number;
  adultYear: number;
  subtitle: string;
  description: string;
}

export type NpcInteractionAction =
  | 'talk'
  | 'compliment'
  | 'gift'
  | 'ask_money'
  | 'give_money'
  | 'intimate'
  | 'intimidate'
  | 'fight'
  | 'kill';

export type KillMethodId =
  | 'tiros'
  | 'facadas'
  | 'afogamento'
  | 'veneno'
  | 'garrote'
  | 'freios';

export type AssaultMethodId =
  | 'socar'
  | 'bofetear'
  | 'chutar'
  | 'empurrar'
  | 'cabecada'
  | 'estrangular';

export type BodyPartId =
  | 'rosto'
  | 'boca'
  | 'cabeca'
  | 'peito'
  | 'barriga'
  | 'costelas'
  | 'bracos'
  | 'pernas';

export interface KillMethodDef {
  id: KillMethodId;
  label: string;
  shortDesc: string;
  pastTenseVerb: string;
  cost: number;
  successModifier: number; // additive to base chance
  suspicionModifier: number; // additive to suspicion
  retaliationModifier: number; // additive to lethal/counterattack risk
  scaleStat: 'reputacao' | 'saude' | 'inteligencia';
  stealthLabel: 'Baixo Sigilo' | 'Médio Sigilo' | 'Alto Sigilo';
}

export interface GiftItemDef {
  id: string;
  name: string;
  category: 'simples' | 'classico' | 'luxo';
  price: number;
  relationBonus: number;
  trustBonus: number;
  description: string;
  minAge?: number;
}

export interface DoctorProfileDef {
  id: string;
  name: string;
  gender: 'M' | 'F';
  age: number;
  personality: string;
  clinic: string;
  specialtyId: MedicalSpecialtyId;
  specialtyLabel: string;
  efficacy: number; // 0-100 (%)
  baseCost: number;
  requiresHealthPlan: boolean;
  bio: string;
  avatar: AvatarConfig;
}

export interface PsychologistProfileDef {
  id: string;
  name: string;
  gender: 'M' | 'F';
  age: number;
  personality: string;
  clinic: string;
  approach: string;
  efficacy: number; // 0-100 (%)
  cost: number;
  happinessGain: number;
  healthGain: number;
  bio: string;
  avatar: AvatarConfig;
}

export interface NpcInteractionFeedback {
  personId: string;
  personName: string;
  action: NpcInteractionAction;
  actionLabel: string;
  dialogue: string;
  outcomeText: string;
  tone: 'positive' | 'neutral' | 'negative' | 'danger';
  relationDelta: number;
  trustDelta: number;
  cashGain?: number;
  killed?: boolean;
}

export interface UniversityCourse {
  id: string;
  name: string;
  area: string;
  durationMonths: number;
  /** Mensalidade cobrada todos os meses durante a faculdade */
  tuition: number;
  minIntelligence: number;
  description: string;
}

export interface JobInfo {
  id: string;
  title: string;
  sector: string;
  salary: number;
  minIntelligence: number;
  minReputacao: number;
  requiredDegreeId: string;
  requiredDegreeName: string;
  requiresDegree?: boolean;
  coverPower: number;
  yearsWorked: number;
}

export interface CharacterProfile {
  firstName: string;
  lastName: string;
  birthCity: string;
  /** ID da região/território do estado onde o personagem mora */
  homeTerritoryId?: string;
  country: string;
  age: number;
  birthYear: number;
  birthEraId?: BirthEraId;
  currentMonth: number; // 1..12
  currentDay: number;   // 1 (monthly progression)
  alive: boolean;
  deathReason?: string;
  illness?: string;
  educationLevel:
    | 'Ensino Infantil'
    | 'Ensino Fundamental I'
    | 'Ensino Fundamental II'
    | 'Ensino Médio'
    | 'Ensino Superior'
    | 'Pós-Graduação'
    | 'Infância'
    | 'Ensino Fundamental';
  studying: boolean;
  /** Nota escolar do personagem (0 a 100, exibida no menu Educação) */
  schoolGrade?: number;
  enrolledCourseId: string | null;
  courseMonthsCompleted: number;
  coursePerformance: number;
  completedDegrees: string[];
  job: JobInfo | null;
  jobAsCover: boolean;
  formerCriminal: boolean;
  avatar: AvatarConfig;
  attributes: Attributes;
  /** Ponto fixo mínimo relativo definido na criação do personagem */
  baseAttributes?: Attributes;
  /** Pontuação acumulada de força física na academia (Supino) */
  strengthScore?: number;
}

export type OrgCountryCode = 'IT' | 'RU' | 'CN' | 'CO';

export interface Organization {
  id: string;
  name: string;
  leader: string;
  leaderAvatar: AvatarConfig;
  territory: string;
  membersCount: number;
  power: number;
  reputation: number;
  specialty: string;
  color: string;
  countryCode?: OrgCountryCode;
  countryName?: string;
  relations: Record<string, number>;
  isPlayerFounded?: boolean;
}

export interface MafiaMembership {
  orgId: string;
  rank: MafiaRank;
  monthsInOrg: number;
  yearsInOrg: number;
  missionsCompleted: number;
  alias: string;
  notoriety?: number; // 0-100
  totalMafiaProfit?: number;
  totalTributePaid?: number;
}

export type MafiaMissionMinigameType = 'street_patrol';

export interface MafiaMissionDef {
  id: string;
  rank: MafiaRank;
  title: string;
  description: string;
  minigameType: MafiaMissionMinigameType;
  minigameLabel: string;
  baseCash: number;
  repGain: number;
  loyaltyGain: number;
  heat: number;
  failChance: number;
}

export interface BusinessAccountant {
  id: string;
  name: string;
  tier: AccountantTier;
  monthlySalary: number;
  benefitsLevel: AccountantBenefitsLevel;
  loyalty: number; // 0-100
  competence: number; // 0-100
  avatar: AvatarConfig;
}

export interface Business {
  id: string;
  name: string;
  category: BusinessCategory;
  purchasePrice: number;
  value: number;
  baseRevenue: number;
  baseExpense: number;
  staffCount: number;
  maxStaff: number;
  level: number;
  illicitFront: boolean;
  illicitOperationName: string;
  condition: number;
  yearsOwned: number;
  accountant: BusinessAccountant | null;
  nomineeName?: string;
  image?: string;
}

export interface PropertyAsset {
  id: string;
  variantId: string;
  agencyId: AgencyTierId;
  name: string;
  type: string;
  yearBuilt: number;
  eraMinYear: number;
  condition: number;
  forRent: boolean;
  rentToggledThisMonth?: boolean;
  /** Rodada (passo interno) em que o imóvel próprio foi colocado para aluguel. */
  rentPlacedStep?: number;
  /** Imóvel alugado pelo jogador na loja: não é patrimônio dele. */
  rentedFromStore?: boolean;
  /** Aluguel pago por rodada quando rentedFromStore (5% do valor na contratação). */
  rentalCostPerRound?: number;
  /** Rodada (passo interno) em que o aluguel da loja foi contratado. */
  rentalStartedStep?: number;
  garageCapacity: number;
  nomineeName?: string;
  styleDesc: string;
  value: number;
  annualUpkeep: number;
  annualRentIncome: number;
  image: string;
}

export interface VehicleAsset {
  id: string;
  variantId: string;
  dealerId: DealershipTierId;
  vehicleKind: VehicleKind;
  garagePropertyId: string;
  name: string;
  category: string;
  yearBuilt: number;
  eraMinYear: number;
  monthsOwned?: number;
  condition: number;
  irreparable: boolean;
  /** Veículo alugado pelo jogador na loja: não é patrimônio dele. */
  rentedFromStore?: boolean;
  /** Aluguel pago por rodada quando rentedFromStore (5% do valor na contratação). */
  rentalCostPerRound?: number;
  /** Rodada (passo interno) em que o aluguel da loja foi contratado. */
  rentalStartedStep?: number;
  value: number;
  annualUpkeep: number;
  image: string;
}

export interface InvestmentHolding {
  id: string;
  name: string;
  category: string;
  investedAmount: number;
  currentValue: number;
  annualYieldRate: number;
  volatility: number;
}

export interface DebtItem {
  id: string;
  creditor: string;
  principal: number;
  interestRate: number;
  yearsLeft: number;
  monthsLeft?: number;
  createdYear?: number;
  createdMonth?: number;
}

export interface FinancesState {
  cash: number;
  bankBalance: number;
  debts: DebtItem[];
  properties: PropertyAsset[];
  vehicles: VehicleAsset[];
  investments: InvestmentHolding[];
  lastYearIncome: number;
  lastYearExpenses: number;
  inheritanceReceived: number;
  lastMonthlySummary?: MonthlyFinancialSummary | null;
  monthlyHistory?: MonthlyFinancialSummary[];
}

export interface RelationshipPerson {
  id: string;
  name: string;
  role: RelationshipRole;
  gender: 'M' | 'F';
  age: number;
  personality: string;
  profession: string;
  mafiaRank?: MafiaRank;
  relation: number;
  trust: number;
  wealth?: number;
  alive: boolean;
  avatar: AvatarConfig;
  orgId?: string;
  lastInteractedAge?: number;
  lastInteractedStep?: number;
  lastAskMoneyStep?: number;
  /** Último mês em que cada ação individual foi realizada com este contato */
  lastActionSteps?: Partial<Record<NpcInteractionAction | 'propose_marriage', number>>;
  /** Meses consecutivos sem interação com este amigo(a) */
  neglectMonths?: number;
}

export interface SchoolClassState {
  stage: string;
  teacher: RelationshipPerson;
  students: RelationshipPerson[];
  teacherTalkedStep?: number;
  befriendedStudentIds?: string[];
  studentInteractedSteps?: Record<string, number>;
}

/** Uma acusação individual dentro do processo. Crimes novos acumulam acusações aqui. */
export interface LegalCharge {
  charge: string;
  severity: 1 | 2 | 3;
  bailAmount: number;
  isOrganizedCrime?: boolean;
  nonBailable?: boolean;
  isHeinous?: boolean;
  isHomicide?: boolean;
  isAggravated?: boolean;
  caughtInTheAct?: boolean;
}

export interface LegalCase {
  id: string;
  /** Lista legível de todas as acusações (compatibilidade com telas e linha do tempo). */
  charge: string;
  /** Gravidade máxima entre as acusações acumuladas. */
  severity: 1 | 2 | 3;
  isOrganizedCrime: boolean;
  evidenceStrength: number;
  /** Fiança total: soma da fiança de todas as acusações acumuladas. */
  bailAmount: number;
  nonBailable?: boolean;
  isHeinous?: boolean;
  isHomicide?: boolean;
  isAggravated?: boolean;
  interrogated: boolean;
  fortnightsPending: number;
  bailGrantedByJudge?: boolean;
  sentencedDays?: number;
  sentencedLife?: boolean;
  caughtInTheAct?: boolean;
  /** Todas as acusações do processo; ausente em saves antigos (normalizado ao carregar). */
  charges?: LegalCharge[];
  /** Rodadas restantes de preparo antes do julgamento automático (flagrante). */
  trialPrepRoundsLeft?: number;
  /** Rodadas restantes para pagar a fiança concedida antes de cumprir a pena. */
  bailRoundsLeft?: number;
  /** Detido aguardando julgamento após prisão em flagrante. */
  detainedAwaitingTrial?: boolean;
  /** Rodadas restantes para iniciar o julgamento de processo aberto sem prisão. */
  trialRoundsLeft?: number;
  /** Fiança concedida e não paga foi revogada por novo crime nesse período. */
  bailRevokedByRecidivism?: boolean;
  /** Preso aguardando iniciar o julgamento do somatório, sem fiança e sem prazo automático. */
  mandatoryTrial?: boolean;
}

/** Cena do julgamento automático aguardando exibição ao jogador. */
export interface PendingTrialCutscene {
  charge: string;
  charges: string[];
  lawyerName: string;
  acquitted: boolean;
  sentencedLife: boolean;
  assetsConfiscated: boolean;
  verdictMessage: string;
  penaltyLabel: string;
  bailGranted?: boolean;
  bailAmount?: number;
  recidivistSameCrime?: string | null;
  organizedCrime?: boolean;
}

export type PoliticalContactRole = 'delegado' | 'juiz' | 'politico';

export interface PoliticalContact {
  id: PoliticalContactRole;
  roleTitle: string;
  name: string;
  age?: number;
  gender?: 'M' | 'F';
  personality?: string;
  department?: string;
  bio?: string;
  avatar?: AvatarConfig;
  influence: number; // 0-100
  bribeCost: number;
  favorCost: number;
  favorLabel: string;
  passiveSummary: string;
  lastActionTick?: number;
  businessShieldMonths?: number;
}

/** Resultado da audiência de condicional, para a cena do juiz (concedida ou negada). */
export interface ParoleOutcome {
  granted: boolean;
  message: string;
  /** Chance estimada da audiência, em porcentagem inteira. */
  chancePct: number;
  /** Pena restante em dias no momento da decisão. */
  daysLeft: number;
  /** Pena restante em rodadas no momento da decisão. */
  roundsLeft: number;
  /** Rodada (fortnightsElapsed) em que a audiência aconteceu. */
  step: number;
}

export interface PoliceState {
  suspicion: number; // 0-100 normal, 200 when fugitive
  fugitive: boolean;
  fugitiveDaysOwed: number;
  underInvestigation: boolean;
  interrogationsCount: number;
  activeCase: LegalCase | null;
  lawyerTier: LawyerTier;
  lawyerChangedThisMonth?: boolean;
  /** Último advogado particular encerrado; recontratar o mesmo só na rodada seguinte. */
  lawyerRescindedTier?: LawyerTier | null;
  /** Rodada (fortnightsElapsed) em que esse contrato foi encerrado. */
  lawyerRescindedStep?: number;
  imprisoned: boolean;
  /** Liberdade condicional ativa: em liberdade, mas com pena restante por cumprir. */
  paroleActive?: boolean;
  /** Pena restante da condicional, em dias (espelha prisonDaysLeft enquanto ativa). */
  paroleDaysLeft?: number;
  /** Pena restante da condicional, em rodadas. */
  paroleRoundsLeft?: number;
  /** Pena total original da qual saiu a condicional. */
  paroleSentenceTotalDays?: number;
  /** Última audiência de condicional, para a tela abrir a cena do juiz. */
  paroleOutcome?: ParoleOutcome | null;
  /** Condicional revogada por novo crime: sem nova condicional, cumpre 100% da pena. */
  paroleRevokedNoParole?: boolean;
  /** Mínimo atual da pena para pedir condicional; começa em 70 e cai com advogado. */
  paroleRequiredPct?: number;
  /** Mantém a redução já obtida se houver prisão durante liberdade condicional. */
  paroleLawyerReductionPreserved?: boolean;
  /** Flagrante durante a condicional sem advogado contratado cancela a redução. */
  paroleLawyerReductionCancelled?: boolean;
  prisonDaysLeft: number;
  prisonSentenceTotalDays: number;
  prisonTotalDaysServed: number;
  isLifeSentence?: boolean;
  prisonRespect: number;
  prisonGoodBehavior: number;
  prisonParoleBonus: number;
  prisonActivitiesDoneThisMonth: string[];
  prisonCrimeSeverity: 1 | 2 | 3;
  prisonConfiscated: boolean;
  lastParoleAttemptStep: number;
  lastBehaviorActionStep: number;
  criminalRecord: string[];
  /** Contatos de influência política e suborno no menu Jurídico */
  politicalContacts?: PoliticalContact[];
  /** Meses restantes de blindagem política sobre negócios */
  politicalBusinessShieldMonths?: number;
  /** Último mês em que o minigame de fuga de batida policial foi realizado */
  lastRaidEscapeTick?: number;
}

export interface RivalTerritoryConflict {
  id: string;
  territoryId: string;
  rivalOrgId: string;
  kind: 'raid' | 'truce_offer' | 'ambush';
  title: string;
  description: string;
  offeredAmount?: number;
  monthsLeft: number;
}

export interface ActiveStoryArc {
  arcId: string;
  title: string;
  stage: 1 | 2 | 3;
  branch: string;
  monthsUntilNextStage: number;
  startedAge: number;
}

export interface DynastyAncestor {
  id: string;
  generation: number;
  fullName: string;
  ageAtDeath: number;
  peakNetWorth: number;
  highestRank: string;
  orgName?: string;
  deathReason: string;
  avatar: AvatarConfig;
}

export interface DynastyState {
  familyName: string;
  streetRespect: number; // 0-100
  ancestors: DynastyAncestor[];
  inheritedEnemies: string[];
  totalAccumulatedWealth: number;
}

export interface Territory {
  id: string;
  name: string;
  description: string;
  wealth: number;
  influence: number;
  dominantOrgId: string;
  disputeLevel: number;
  potentialIncome: number;
  playerControl: number;
  svgPath: string;
  labelX: number;
  labelY: number;
}

export interface TimelineEntry {
  id: string;
  age: number;
  day: number;
  month: number;
  year: number;
  round?: number;
  category: TimelineCategory;
  title: string;
  description: string;
  impact?: string;
}

export interface EventEffects {
  cash?: number;
  bankBalance?: number;
  inteligencia?: number;
  reputacao?: number;
  saude?: number;
  felicidade?: number;
  lealdade?: number;
  suspicion?: number;
  prisonDays?: number;
  deathChance?: number;
  deathReason?: string;
  joinOrgId?: string;
  promoteOrg?: boolean;
  expelOrg?: boolean;
  relationshipDelta?: number;
  trustDelta?: number;
  targetRelationshipId?: string;
  addRival?: boolean;
  addAlly?: boolean;
  addCharge?: string;
  chargeIsOrganizedCrime?: boolean;
  businessDeltaValue?: number;
  territoryInfluenceDelta?: { territoryId: string; amount: number };
  stealVehicle?: boolean;
  orgRepDelta?: { orgId: string; amount: number };
  fatherOrgRepDelta?: number;
  unlockClothing?: boolean;
  grantOutfit?: AvatarOutfit;
  /** Progressão de arcos narrativos em cadeia (multi-mês) */
  arcNextStage?: 2 | 3;
  arcBranch?: string;
  arcDelayMonths?: number;
  arcComplete?: boolean;
  dynastyRespectDelta?: number;
  /** Execução inevitável (ex.: tentativa de abandonar a Família) */
  lethalBetrayal?: boolean;
}

export interface EventChoice {
  id: string;
  label: string;
  detail?: string;
  outcomeText: string;
  effects: EventEffects;
  failChance?: number;
  failOutcomeText?: string;
  failEffects?: EventEffects;
  /** Quando verdadeiro, aceitar esta escolha abre o seletor de forma de execução */
  requiresKillMethod?: boolean;
  /** Quando verdadeiro, aceitar esta escolha abre o seletor de lutador no clube de boxe */
  requiresBoxingMatch?: boolean;
  killTargetName?: string;
  killTargetAvatar?: AvatarConfig;
  killTargetGender?: 'M' | 'F';
  killTargetAge?: number;
}

export interface GameEvent {
  id: string;
  title: string;
  category: TimelineCategory;
  narrative: string;
  minAge?: number;
  maxAge?: number;
  requiresOrg?: boolean;
  requiresNoOrg?: boolean;
  /** Patente mínima na máfia para decisões internas da Família (ex.: Caporegime) */
  minOrgRank?: MafiaRank;
  requiresBusiness?: boolean;
  requiresImprisoned?: boolean;
  requiresFree?: boolean;
  /** Metadados opcionais para eventos pertencentes a arcos em cadeia */
  arcId?: string;
  arcTitle?: string;
  arcStage?: 1 | 2 | 3;
  arcTotalStages?: number;
  /** Alvo opcional com retrato para missões de execução */
  targetName?: string;
  targetRoleLabel?: string;
  targetAvatar?: AvatarConfig;
  targetGender?: 'M' | 'F';
  targetAge?: number;
  choices: EventChoice[];
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  category: string;
}

export interface CareerStats {
  crimesCommitted: number;
  mafiaMissions: number;
  businessesBought: number;
  businessesSold: number;
  marriages: number;
  childrenCount: number;
  territoriesCaptured: number;
  arrests: number;
  lawsuitsWon: number;
  peakNetWorth: number;
  generation: number;
}

export interface MonthlyActivityTracker {
  studiedOrRead: boolean;
  trainedHealth: boolean;
  hadLeisureOrSocial: boolean;
  boostedReputation: boolean;
  boostedLoyalty: boolean;
}

export interface MonthlyFinancialLineItem {
  id: string;
  label: string;
  detail?: string;
  amount: number;
  category: 'ativo' | 'trabalho' | 'despesa' | 'banco' | 'mafia';
}

export interface MonthlyAttributeChange {
  key: keyof Attributes;
  label: string;
  delta: number;
  value: number;
  floor: number;
}

export interface MonthlyFinancialSummary {
  dateLabel: string;
  age: number;
  items: MonthlyFinancialLineItem[];
  totalIncome: number;
  totalExpenses: number;
  netCashChange: number;
  netBankChange: number;
  netInvestmentChange: number;
  totalNetResult: number;
  attributeChanges: MonthlyAttributeChange[];
}

export type StartingOriginId = 'classic' | 'civil' | 'associado' | 'herdeiro';

export type AssociadoFamilyMode = 'aleatorio' | 'solteiro' | 'casado' | 'casado_filhos';

export type SecurityTierId =
  | 'nenhuma'
  | 'alarme'
  | 'vigia_armado'
  | 'escolta_blindada'
  | 'equipe_tatica';

export interface MoleSuspect {
  id: string;
  name: string;
  roleLabel: string;
  alibi: string;
  suspicionScore: number; // 0-100 player-visible clue level
  isActualMole: boolean;
  interrogated: boolean;
  gender: 'M' | 'F';
  age: number;
}

export interface MoleInvestigationState {
  active: boolean;
  exposureRisk: number; // 0-100; at 100 mole leaks to police
  cluesFound: number;
  suspects: MoleSuspect[];
  resolvedCount: number;
  lastSpawnRound: number;
}

export type PrisonFactionId = 'nenhuma' | 'irmaos_patio' | 'velha_guarda' | 'independentes';

export type PrisonContrabandId = 'cigarros' | 'celular' | 'suborno_guarda' | 'estilete';

export interface PrisonExpansionState {
  faction: PrisonFactionId;
  contrabandOwned: PrisonContrabandId[];
  lastVisitRound: number;
  lastOrderRound: number;
  lastContrabandRound: number;
}

export type HabitId = 'alcool' | 'jogatina' | 'festas';

export interface HabitLevel {
  id: HabitId;
  level: number; // 0-100 dependency
  timesUsed: number;
  lastUsedRound: number;
}

export interface StreetGangMember {
  id: string;
  name: string;
  role: string;
  loyalty: number; // 0-100
  strength: number; // 1-100
}

export interface StreetGangState {
  name: string;
  neighborhood: string;
  tier: 1 | 2 | 3; // 1: Bando, 2: Quadrilha, 3: Sindicato
  clout: number; // 0-100
  treasury: number;
  members: StreetGangMember[];
  lastOpRound: number;
  foundedRound: number;
}

export interface FamilyDiplomacyTreaty {
  targetOrgId: string;
  status: 'truce' | 'alliance' | 'war';
  monthsLeft: number; // 0 means indefinite until changed (war)
}

export interface SandboxState {
  startingOrigin: StartingOriginId;
  roundNumber: number;
  startingDistrict?: string;
  currentDistrict?: string;
  securityTier: SecurityTierId;
  mole: MoleInvestigationState;
  prisonExtra: PrisonExpansionState;
  habits: Record<HabitId, HabitLevel>;
  streetGang: StreetGangState | null;
  diplomacy: Record<string, FamilyDiplomacyTreaty>;
  lastHabitLogRound: number;
}

/** Personalidade do dono de comércio alvo de extorsão. */
export type ExtortionOwnerPersonality =
  | 'medroso'
  | 'pragmatico'
  | 'teimoso'
  | 'orgulhoso'
  | 'protegido_por_outra_familia'
  | 'parente_de_policial';

/** Proteção recorrente firmada com um comércio extorquido. */
export interface ExtortionProtection {
  id: string;
  /** Tipo do comércio, por exemplo "Padaria". */
  businessType: string;
  /** Nome do estabelecimento, por exemplo "Padaria do Bairro". */
  businessName: string;
  ownerName: string;
  /** Gênero de quem é dono do comércio (ausente em saves antigos). */
  ownerGender?: 'M' | 'F';
  /** Idade de quem é dono do comércio (ausente em saves antigos). */
  ownerAge?: number;
  /** Retrato de quem é dono do comércio (ausente em saves antigos). */
  ownerAvatar?: AvatarConfig;
  /** Valor cobrado por rodada. */
  monthlyAmount: number;
  /** Medo do dono (0 a 100); arrefece aos poucos a cada rodada. */
  fear: number;
  /** Rancor do dono (0 a 100); sobe quando o valor é abusivo. */
  resentment: number;
  /** Riqueza do comércio (0 a 100). */
  wealth: number;
  personality: ExtortionOwnerPersonality;
  /** Verdadeiro quando o comércio quebrou ou denunciou e parou de pagar. */
  broken?: boolean;
  /** Quantas rodadas de proteção já foram pagas. */
  monthsPaid?: number;
  /** Rodadas em atraso depois de quebrar o acordo; zero ou ausente quando paga em dia. */
  overdueRounds?: number;
}

export interface GameState {
  lifeId?: string;
  version: number;
  fortnightsElapsed: number; // Tracks monthly progression ticks
  /** Número da rodada sandbox (começa em 1 e avança +1 a cada mês) */
  roundNumber?: number;
  /** Origem escolhida na criação do personagem */
  startingOrigin?: StartingOriginId;
  /** Estado consolidado dos sistemas sandbox (prisão, vícios, gangue e sistemas temporariamente desativados) */
  sandbox?: SandboxState;
  monthlyDevActionsUsed: number;
  /** Contador individual de usos mensais por atividade (limite de 1 uso por atividade/mês) */
  monthlyActivityCounts?: Record<string, number>;
  monthlyCheckupUsed: boolean;
  monthlyLeisureUsed: boolean;
  monthlyFatherLessonUsed?: boolean;
  monthlyYouthActionUsed?: boolean;
  monthlyActivityTracker?: MonthlyActivityTracker;
  /** Contador de meses consecutivos sem realizar atividades de cada atributo */
  attributeInactivityMonths?: Record<keyof Attributes, number>;
  /** Indica se a personalização de vestimentas e a Loja de Roupas foram desbloqueadas (aos 17 anos) */
  clothingUnlocked?: boolean;
  /** Lista de trajes/vestimentas adquiridos pelo jogador */
  ownedOutfits?: AvatarOutfit[];
  /** Bônus de reputação da roupa vestida já aplicado ao atributo (0 a 3, Maison Bellini) */
  clothingReputationBonus?: number;
  character: CharacterProfile;
  membership: MafiaMembership | null;
  /** Reputação específica do jogador (0-100%) com cada organização criminosa */
  orgReputations?: Record<string, number>;
  /** Contador de eliminações por vaga na pirâmide hierárquica (chave: orgId:rank:slotIdx) */
  eliminatedHierarchySlots?: Record<string, number>;
  organizations: Organization[];
  businesses: Business[];
  finances: FinancesState;
  relationships: RelationshipPerson[];
  police: PoliceState;
  territories: Territory[];
  /** Conflito territorial ativo iniciado por uma família rival (incursão, trégua ou emboscada) */
  activeRivalConflict?: RivalTerritoryConflict | null;
  /** Registro curto de movimentações recentes entre famílias rivais no mapa */
  rivalActivityLog?: string[];
  /** Arco narrativo multi-mês em andamento */
  activeStoryArc?: ActiveStoryArc | null;
  /** IDs de arcos narrativos já concluídos nesta vida */
  completedStoryArcIds?: string[];
  /** Histórico geracional da dinastia familiar */
  dynasty?: DynastyState;
  timeline: TimelineEntry[];
  unlockedAchievements: Record<string, number>;
  usedEventIds: string[];
  careerStats: CareerStats;
  pendingEvent: GameEvent | null;
  /** Espera antes do próximo evento: zero, pelo menos um evento a cada rodada */
  monthsUntilNextEvent?: number;
  pendingMafiaChoice?: boolean;
  /** Julgamento automático já resolvido, aguardando a cena do juiz na tela. */
  pendingTrialCutscene?: PendingTrialCutscene | null;
  isTestMode?: boolean;
  /** Planos mensais de Estilo de Vida (Alimentação, Academia e Plano de Saúde) */
  lifestylePlans?: LifestylePlans;
  /** Sistema clínico de saúde e doenças ativas (leve, mediana, grave) */
  health?: HealthState;
  /** Turma escolar ativa (professor e colegas) durante o período escolar */
  schoolClass?: SchoolClassState;
  currentSituationSummary: string;
  actionsTakenThisYear: number;
  /** Proteções recorrentes de comércios extorquidos (ausente em saves antigos) */
  extortionProtections?: ExtortionProtection[];
}
