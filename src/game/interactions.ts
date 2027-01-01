import {
  AssaultMethodId,
  BodyPartId,
  GiftItemDef,
  KillMethodId,
  MafiaRank,
  NpcInteractionAction,
  Organization,
  RelationshipPerson,
  RelationshipRole,
} from './types';
import { ASSAULT_METHODS, BODY_PARTS, KILL_METHODS, getGiftById, getOrgRankLabel } from './constants';
import {
  formatOrgPreposition,
  formatPersonalityForGender,
  formatRelativeName,
  getSchoolStageForAge,
} from './grammar';

// ============================================================================
// Formatação de moeda em tempo real (estilo bancário brasileiro: centavos -> 1.000,00)
// ============================================================================

/**
 * Formata uma sequência de dígitos brutos (centavos) no padrão monetário brasileiro.
 * Ex: "" -> "0,00", "5" -> "0,05", "100" -> "1,00", "100000" -> "1.000,00"
 */
export function formatCurrencyDigits(rawDigits: string): string {
  const clean = (rawDigits || '').replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  if (!clean) return '0,00';
  const padded = clean.padStart(3, '0');
  const intPartRaw = padded.slice(0, -2);
  const decPart = padded.slice(-2);
  const intPart = intPartRaw.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${intPart},${decPart}`;
}

/**
 * Converte dígitos brutos (centavos) para o valor numérico em cifrões ($) do jogo.
 * Ex: "100000" -> 1000, "25050" -> 250.5
 */
export function parseCurrencyDigits(rawDigits: string): number {
  const clean = (rawDigits || '').replace(/\D/g, '');
  if (!clean) return 0;
  const cents = Number(clean);
  if (!Number.isFinite(cents) || cents <= 0) return 0;
  return Math.round(cents) / 100;
}

/**
 * Converte um valor inteiro/decimal do jogo para dígitos brutos de centavos.
 * Ex: 1000 -> "100000"
 */
export function amountToCurrencyDigits(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '';
  return String(Math.round(amount * 100));
}

// ============================================================================
// Profissões para todos os personagens (NPCs e Líderes)
// ============================================================================

const ADULT_PROFESSIONS_MALE = [
  'Comerciante de Bairro',
  'Mecânico Automotivo',
  'Contador Autônomo',
  'Motorista de Caminhão',
  'Despachante Aduaneiro',
  'Corretor de Imóveis',
  'Advogado Criminalista',
  'Mestre de Obras',
  'Dono de Cantina',
  'Gerente Bancário',
  'Alfaiate Tradicional',
  'Estivador Portuário',
  'Engenheiro Civil',
  'Representante Comercial',
  'Segurança Privado',
  'Joalheiro',
];

const ADULT_PROFESSIONS_FEMALE = [
  'Costureira e Estilista',
  'Professora Primária',
  'Enfermeira Hospitalar',
  'Comerciante de Armarinho',
  'Secretária Executiva',
  'Farmacêutica',
  'Administradora de Imóveis',
  'Contadora',
  'Advogada Cível',
  'Confeiteira Artesanal',
  'Jornalista Local',
  'Gerente de Hotel',
  'Dona de Floricultura',
  'Designer de Interiores',
];

const UNDERWORLD_PROFESSIONS = [
  'Cobrador da Máfia',
  'Operador de Contrabando',
  'Operador de Jogos',
  'Intermediário de Cargas',
  'Agiota de Bairro',
  'Logística Clandestina',
];

const UNDERWORLD_PROFESSIONS_FEMALE = [
  'Cobradora da Máfia',
  'Operadora de Contrabando',
  'Operadora de Jogos',
  'Intermediária de Cargas',
  'Agiota de Bairro',
  'Logística Clandestina',
];

const ALLY_PROFESSIONS_FEMALE = [
  'Despachante Aduaneira',
  'Advogada Criminalista',
  'Corretora de Imóveis',
  'Contadora de Negócios',
  'Gerente de Cassino',
  'Comerciante Influente',
];

export function assignNpcProfession(
  role: RelationshipRole,
  age: number,
  gender: 'M' | 'F',
  orgName?: string,
  mafiaRank?: MafiaRank,
  rng: () => number = Math.random,
  orgId?: string
): string {
  const pick = <T,>(arr: T[]) => arr[Math.floor(rng() * arr.length)];

  if (role === 'Pai') {
    if (orgName || mafiaRank) {
      const rankLabel = getOrgRankLabel(mafiaRank || 'Soldado', orgId);
      return orgName ? `${rankLabel} ${formatOrgPreposition(orgName)}` : `${rankLabel} da Família`;
    }
    return pick(ADULT_PROFESSIONS_MALE);
  }

  if (age < 1) return gender === 'F' ? 'Recém-nascida' : 'Recém-nascido';
  if (age < 18) return getSchoolStageForAge(age);

  if (role === 'Membro da Organização') {
    const rankLabel = getOrgRankLabel(mafiaRank || 'Soldado', orgId);
    return orgName
      ? `${rankLabel} · ${orgName}`
      : pick(gender === 'F' ? UNDERWORLD_PROFESSIONS_FEMALE : UNDERWORLD_PROFESSIONS);
  }
  if (role === 'Rival') {
    return pick(gender === 'F' ? UNDERWORLD_PROFESSIONS_FEMALE : UNDERWORLD_PROFESSIONS);
  }
  if (role === 'Aliado') {
    return gender === 'F'
      ? pick(ALLY_PROFESSIONS_FEMALE)
      : pick([
          'Despachante Aduaneiro',
          'Advogado Criminalista',
          'Corretor de Imóveis',
          'Contador de Negócios',
          'Gerente de Cassino',
          'Comerciante Influente',
        ]);
  }
  if (role === 'Avô') {
    return pick([
      'Alfaiate Aposentado',
      'Relojoeiro Tradicional',
      'Comerciante Aposentado',
      'Marceneiro Veterano',
      'Dono de Padaria Antiga',
      'Contador Aposentado',
    ]);
  }
  if (role === 'Avó') {
    return pick([
      'Costureira Aposentada',
      'Professora Aposentada',
      'Confeiteira Tradicional',
      'Florista Aposentada',
      'Bordadeira Artesanal',
      'Dona de Casa',
    ]);
  }
  if (role === 'Mãe') {
    return pick([
      'Costureira Tradicional',
      'Professora Primária',
      'Comerciante de Bairro',
      'Enfermeira',
      'Confeiteira Tradicional',
      'Administradora Familiar',
    ]);
  }
  return gender === 'F' ? pick(ADULT_PROFESSIONS_FEMALE) : pick(ADULT_PROFESSIONS_MALE);
}

export function evolveProfessionByAge(
  person: RelationshipPerson,
  rng: () => number = Math.random
): string {
  if (person.role === 'Pai' || person.role === 'Membro da Organização') {
    return person.profession;
  }
  if (person.age < 1) return person.gender === 'F' ? 'Recém-nascida' : 'Recém-nascido';
  if (person.age < 18) return getSchoolStageForAge(person.age);
  if (
    !person.profession ||
    person.profession.startsWith('Estudante') ||
    person.profession.startsWith('Ensino ') ||
    person.profession === 'Primeira Infância' ||
    person.profession === 'Recém-nascido' ||
    person.profession === 'Recém-nascida'
  ) {
    return assignNpcProfession(person.role, person.age, person.gender, undefined, undefined, rng);
  }
  return person.profession;
}

export interface ProfessionMoneyRange {
  min: number;
  max: number;
}

/**
 * Retorna a faixa de dinheiro que um personagem pode ceder quando o jogador pede dinheiro,
 * variando diretamente de acordo com a profissão e o cargo na organização.
 */
export function getProfessionMoneyRange(
  profession: string,
  mafiaRank?: MafiaRank
): ProfessionMoneyRange {
  if (mafiaRank) {
    switch (mafiaRank) {
      case 'Chefe':
        return { min: 4500, max: 14000 };
      case 'Subchefe':
      case 'Conselheiro':
        return { min: 2800, max: 8500 };
      case 'Caporegime':
        return { min: 1500, max: 4800 };
      case 'Soldado':
        return { min: 550, max: 1900 };
      case 'Associado':
        return { min: 250, max: 950 };
    }
  }

  const prof = (profession || '').toLowerCase();

  // Escolares e crianças
  if (prof.includes('recém-nascid') || prof.includes('primeira infância') || prof.includes('ensino infantil')) {
    return { min: 0, max: 0 };
  }
  if (prof.includes('ensino fundamental i')) {
    return { min: 10, max: 35 };
  }
  if (prof.includes('ensino fundamental ii')) {
    return { min: 25, max: 90 };
  }
  if (prof.includes('ensino médio') || prof.includes('estudante')) {
    return { min: 50, max: 220 };
  }

  // Alta renda / elite financeira e jurídica
  if (
    prof.includes('gerente bancário') ||
    prof.includes('gerente de cassino') ||
    prof.includes('joalheiro') ||
    prof.includes('comerciante influente')
  ) {
    return { min: 1400, max: 4600 };
  }
  if (
    prof.includes('advogado') ||
    prof.includes('advogada') ||
    prof.includes('engenheiro') ||
    prof.includes('gerente de hotel') ||
    prof.includes('agiota') ||
    prof.includes('contrabando')
  ) {
    return { min: 900, max: 3200 };
  }

  // Renda média-alta / negócios e operação clandestina
  if (
    prof.includes('corretor') ||
    prof.includes('administradora') ||
    prof.includes('contador') ||
    prof.includes('contadora') ||
    prof.includes('despachante') ||
    prof.includes('dono de cantina') ||
    prof.includes('designer') ||
    prof.includes('farmacêutica') ||
    prof.includes('operador de jogos') ||
    prof.includes('operadora de jogos') ||
    prof.includes('intermediário') ||
    prof.includes('intermediária') ||
    prof.includes('logística clandestina')
  ) {
    return { min: 480, max: 1800 };
  }

  // Renda média / comércio local e ofícios qualificados
  if (
    prof.includes('comerciante') ||
    prof.includes('mestre de obras') ||
    prof.includes('representante') ||
    prof.includes('jornalista') ||
    prof.includes('secretária') ||
    prof.includes('cobrador') ||
    prof.includes('floricultura') ||
    prof.includes('alfaiate') ||
    prof.includes('mecânico')
  ) {
    return { min: 240, max: 950 };
  }

  // Renda modesta / profissões operacionais e de base
  if (
    prof.includes('enfermeira') ||
    prof.includes('professora') ||
    prof.includes('motorista') ||
    prof.includes('segurança') ||
    prof.includes('confeiteira') ||
    prof.includes('costureira') ||
    prof.includes('estivador')
  ) {
    return { min: 110, max: 460 };
  }

  // Padrão para profissões genéricas de adultos
  return { min: 180, max: 700 };
}

// ============================================================================
// Sistema completo de interações com NPCs baseado em personalidade
// ============================================================================

export interface ResolvedNpcAction {
  actionLabel: string;
  dialogue: string;
  outcomeText: string;
  tone: 'positive' | 'neutral' | 'negative' | 'danger';
  relationDelta: number;
  trustDelta: number;
  healthDelta: number;
  happinessDelta: number;
  reputationDelta: number;
  intelligenceDelta: number;
  loyaltyDelta: number;
  suspicionDelta: number;
  cashCost: number;
  cashGain?: number;
  killed: boolean;
  turnedRival: boolean;
  retaliationDeathChance: number;
  charge?: string;
  policeCalled?: boolean;
  isHeinous?: boolean;
  nonBailable?: boolean;
  isHomicide?: boolean;
  isAggravated?: boolean;
  diedSelfDefense?: boolean;
  severity?: 1 | 2 | 3;
  timelineTitle: string;
  timelineCategory: 'relacionamentos' | 'crime' | 'organizacao' | 'vida';
}

interface PersonalityProfile {
  talkBonus: number;
  complimentBonus: number;
  giftBonus: number;
  intimidateResist: number; // higher = resists intimidation & pushes back
  fightAggression: number;  // higher = hits back harder
  bribeReceptivity: number; // higher = easier to buy
  killRetaliation: number;  // retaliation risk when attempting murder
  talkLines: string[];
  complimentLines: string[];
  giftLines: string[];
  intimidateSuccessLines: string[];
  intimidateFailLines: string[];
  fightWinLines: string[];
  fightLoseLines: string[];
  bribeAcceptLines: string[];
  bribeRejectLines: string[];
  killLastWords: string[];
}

const PERSONALITY_MAP: Record<string, PersonalityProfile> = {
  Ambicioso: {
    talkBonus: 6,
    complimentBonus: 10,
    giftBonus: 12,
    intimidateResist: 0.48,
    fightAggression: 0.45,
    bribeReceptivity: 0.78,
    killRetaliation: 0.14,
    talkLines: [
      '“Se você quiser chegar ao topo desta cidade, precisa pensar grande. Pequenos acordos só servem para quem aceita migalhas.”',
      '“Estive observando novos pontos comerciais. Quem se antecipa fica com a maior fatia.”',
      '“Respeito quem tem fome de poder. Vamos manter contato — negócios grandes exigem sócios à altura.”',
    ],
    complimentLines: [
      '“Você tem bom olho. Poucos percebem o tamanho do que estou construindo aqui.”',
      '“Elogio bem-vindo — principalmente vindo de alguém que sabe reconhecer ambição de verdade.”',
    ],
    giftLines: [
      '“Bom gosto e investimento certeiro. Gosto de lidar com gente que entende o valor da aparência.”',
      '“Presente de primeira linha. Vou lembrar desse gesto quando surgir uma boa oportunidade.”',
    ],
    intimidateSuccessLines: [
      '“Calma... não vale a pena arruinar meus planos por orgulho. Vamos fazer do seu jeito por enquanto.”',
    ],
    intimidateFailLines: [
      '“Você acha que vai me dobrar no grito? Eu já enfrentei gente muito maior do que você.”',
    ],
    fightWinLines: [
      '“Droga... você bate pesado! Isso não acabou, mas hoje você levou a melhor.”',
    ],
    fightLoseLines: [
      '“Aprendeu a lição? Nunca subestime alguém que luta para não perder o que conquistou!”',
    ],
    bribeAcceptLines: [
      '“Agora estamos falando a mesma língua. Dinheiro na mesa resolve qualquer impasse.”',
    ],
    bribeRejectLines: [
      '“Essa quantia é insultante para alguém da minha posição. Volte quando tiver uma proposta séria.”',
    ],
    killLastWords: [
      '“Você acha que me apagar vai te dar o trono... outros virão cobrar isso...”',
    ],
  },
  Leal: {
    talkBonus: 10,
    complimentBonus: 9,
    giftBonus: 11,
    intimidateResist: 0.52,
    fightAggression: 0.4,
    bribeReceptivity: 0.25,
    killRetaliation: 0.12,
    talkLines: [
      '“Pode contar comigo nos momentos bons e nos momentos difíceis. Palavra empenhada aqui não tem prazo de validade.”',
      '“É bom sentar e conversar sem pressa. Nesse mundo cheio de interesses, confiança vale mais que ouro.”',
      '“Se precisar de alguém para vigiar suas costas, você já sabe onde me encontrar.”',
    ],
    complimentLines: [
      '“Obrigado pelas palavras sinceras. A gente faz o certo por quem caminha junto.”',
      '“Fico honrado de verdade. Respeito recíproco é a base de tudo.”',
    ],
    giftLines: [
      '“Não precisava gastar tanto, mas guardarei com muito apreço. Você sempre lembra dos seus.”',
    ],
    intimidateSuccessLines: [
      '“Nunca esperei esse tom vindo de você... vou recuar, mas isso deixou uma marca.”',
    ],
    intimidateFailLines: [
      '“Ameaça não funciona comigo. Eu não abaixo a cabeça nem sob pressão.”',
    ],
    fightWinLines: [
      '“Que desperdício chegar às vias de fato... você venceu, mas perdeu um aliado sincero.”',
    ],
    fightLoseLines: [
      '“Eu não procuro briga, mas sei defender minha honra quando sou provocado.”',
    ],
    bribeAcceptLines: [
      '“Vou aceitar porque preciso resolver umas contas, mas não pense que minha honra está à venda.”',
    ],
    bribeRejectLines: [
      '“Guarde esse dinheiro! Lealdade não se compra em envelope.”',
    ],
    killLastWords: [
      '“Depois de tudo... você realmente escolheu esse caminho...”',
    ],
  },
  Calculista: {
    talkBonus: 7,
    complimentBonus: 5,
    giftBonus: 10,
    intimidateResist: 0.55,
    fightAggression: 0.35,
    bribeReceptivity: 0.85,
    killRetaliation: 0.16,
    talkLines: [
      '“Cada movimento nesta cidade gera uma reação em cadeia. Antes de agir, sempre avalie quem lucra no silêncio.”',
      '“Interessante seu ponto de vista. Vou anotar esses detalhes — informação certa evita prejuízos caros.”',
      '“Não me importo com barulho, só com resultados concretos e margens seguras.”',
    ],
    complimentLines: [
      '“Adulação raramente me move, mas admito que você escolheu bem os argumentos.”',
    ],
    giftLines: [
      '“Um gesto estratégico bem medido. Reconheço o valor e registro o saldo a seu favor.”',
    ],
    intimidateSuccessLines: [
      '“Analisando o risco agora, ceder é a decisão racional. Você ganhou essa.”',
    ],
    intimidateFailLines: [
      '“Você está blefando e os números não estão do seu lado. Poupe seu fôlego.”',
    ],
    fightWinLines: [
      '“Brutalidade previsível... você venceu no físico, mas pagará caro pela falta de sutileza.”',
    ],
    fightLoseLines: [
      '“Eu já havia previsto seu primeiro golpe antes mesmo de você fechar o punho.”',
    ],
    bribeAcceptLines: [
      '“Proposta perfeitamente racional. Negócio fechado, sem rastros e sem emoção.”',
    ],
    bribeRejectLines: [
      '“O risco supera o valor oferecido. Refaça as contas antes de insistir.”',
    ],
    killLastWords: [
      '“Um erro de cálculo... da minha parte... mas você deixou pontas soltas...”',
    ],
  },
  Impulsivo: {
    talkBonus: 6,
    complimentBonus: 11,
    giftBonus: 13,
    intimidateResist: 0.68,
    fightAggression: 0.72,
    bribeReceptivity: 0.62,
    killRetaliation: 0.24,
    talkLines: [
      '“Ficar esperando demais faz a gente perder a chance! Eu prefiro resolver as coisas na hora, olho no olho!”',
      '“Haha, boa conversa! Se aparecer alguma confusão por aí, me chama que eu não fujo do barulho.”',
    ],
    complimentLines: [
      '“Aí sim! É disso que eu gosto — gente direta que reconhece coragem de verdade!”',
    ],
    giftLines: [
      '“Caramba, sensacional! Você sabe mesmo como animar o astral de alguém!”',
    ],
    intimidateSuccessLines: [
      '“Tsc... tá bom, tá bom! Hoje eu baixo a bola, mas não testa minha paciência de novo!”',
    ],
    intimidateFailLines: [
      '“Tá maluco?! Fala isso de novo na minha cara pra ver o que acontece agora mesmo!”',
    ],
    fightWinLines: [
      '“Argh... que soco maldito! Você tem mão pesada, tenho que admitir...”',
    ],
    fightLoseLines: [
      '“Eu avisei pra não mexer comigo! Levanta daí se ainda tiver coragem!”',
    ],
    bribeAcceptLines: [
      '“Dinheiro vivo na mão? Fechado na hora, nem precisa explicar duas vezes!”',
    ],
    bribeRejectLines: [
      '“Tá tentando me comprar com trocado?! Some da minha frente antes que eu perca a cabeça!”',
    ],
    killLastWords: [
      '“Covarde... se eu tivesse alcançado minha arma...”',
    ],
  },
  Prudente: {
    talkBonus: 8,
    complimentBonus: 7,
    giftBonus: 9,
    intimidateResist: 0.30,
    fightAggression: 0.25,
    bribeReceptivity: 0.55,
    killRetaliation: 0.08,
    talkLines: [
      '“Devagar se vai mais longe. Quem chama atenção demais acaba na mira da polícia ou de inimigos invisíveis.”',
      '“Gosto de conversas calmas assim. É bom manter a cabeça fria enquanto o resto da cidade se apressa.”',
    ],
    complimentLines: [
      '“Agradeço pela consideração. Discernimento e cautela salvam muitas vidas.”',
    ],
    giftLines: [
      '“Muito gentil e discreto da sua parte. Agradeço de coração.”',
    ],
    intimidateSuccessLines: [
      '“Não quero problemas nem escândalo. Farei o que você pediu para manter a paz.”',
    ],
    intimidateFailLines: [
      '“Prefiro evitar conflito, mas também não vou ceder a ameaças sem fundamento.”',
    ],
    fightWinLines: [
      '“Pare! Chega... eu não queria brigar. Você provou seu ponto à força.”',
    ],
    fightLoseLines: [
      '“Mesmo evitando brigas, sempre soube me defender quando encurralado.”',
    ],
    bribeAcceptLines: [
      '“Se isso garantir tranquilidade e discrição absoluta, aceito o acordo.”',
    ],
    bribeRejectLines: [
      '“Isso é arriscado demais para mim. Prefiro dormir tranquilo sem esse dinheiro.”',
    ],
    killLastWords: [
      '“Eu sabia que essa hora acabaria chegando... que Deus tenha piedade...”',
    ],
  },
  Carismático: {
    talkBonus: 11,
    complimentBonus: 12,
    giftBonus: 12,
    intimidateResist: 0.42,
    fightAggression: 0.38,
    bribeReceptivity: 0.7,
    killRetaliation: 0.12,
    talkLines: [
      '“A cidade inteira gira em torno de quem você conhece e de como você entra numa sala. E hoje nossa conversa está excelente!”',
      '“Sabe o segredo de abrir portas fechadas? Sorriso firme, boa história e nunca parecer desesperado.”',
    ],
    complimentLines: [
      '“Ah, você sabe exatamente o que dizer! Com essa lábia, vai conquistar meio mundo.”',
    ],
    giftLines: [
      '“Que classe! Você tem um charme raro para escolher presentes.”',
    ],
    intimidateSuccessLines: [
      '“Ei, ei, sem estragar o clima... entendido o recado. Vamos encerrar o assunto por aqui.”',
    ],
    intimidateFailLines: [
      '“Sério? Ameaça barata? Com um telefonema eu viro metade do bairro contra você.”',
    ],
    fightWinLines: [
      '“Ai... meu rosto! Você não tem um pingo de elegância...”',
    ],
    fightLoseLines: [
      '“Não se engane pelo sorriso — eu cresci na rua antes de aprender a usar terno!”',
    ],
    bribeAcceptLines: [
      '“Um agrado elegante entre cavalheiros. Considere o assunto resolvido.”',
    ],
    bribeRejectLines: [
      '“Ah, meu caro, vamos manter o nível. Essa oferta não combina com nós dois.”',
    ],
    killLastWords: [
      '“Que final sem graça... tantos amigos vão sentir minha falta...”',
    ],
  },
  Desconfiado: {
    talkBonus: 5,
    complimentBonus: 3,
    giftBonus: 7,
    intimidateResist: 0.60,
    fightAggression: 0.50,
    bribeReceptivity: 0.45,
    killRetaliation: 0.22,
    talkLines: [
      '“Hmm... tudo bem conversar, mas prefiro não falar demais em lugar aberto. Paredes têm ouvidos.”',
      '“Você parece sincero hoje, mas eu aprendi a observar atitudes, não só promessas.”',
    ],
    complimentLines: [
      '“Por que tanta gentileza de repente? O que você está querendo em troca?”',
    ],
    giftLines: [
      '“Vou aceitar, mas fique sabendo que não devo favores cegos a ninguém por causa de um presente.”',
    ],
    intimidateSuccessLines: [
      '“Eu sabia que não dava pra confiar em você... vou recuar agora, mas ficarei de olho.”',
    ],
    intimidateFailLines: [
      '“Eu já esperava essa jogada suja. Tente encostar um dedo e vai se arrepender!”',
    ],
    fightWinLines: [
      '“Maldita hora em que baixei a guarda... eu sabia que você trairia.”',
    ],
    fightLoseLines: [
      '“Nunca se pega desprevenido quem vive sempre em alerta!”',
    ],
    bribeAcceptLines: [
      '“Dinheiro na mão eu confio mais do que em palavra. Feito, mas sem envolvimento extra.”',
    ],
    bribeRejectLines: [
      '“Isso tem cheiro de armadilha. Tira esse dinheiro da minha frente!”',
    ],
    killLastWords: [
      '“Eu sempre soube... nunca devia ter confiado em ninguém...”',
    ],
  },
  Generoso: {
    talkBonus: 10,
    complimentBonus: 10,
    giftBonus: 15,
    intimidateResist: 0.28,
    fightAggression: 0.22,
    bribeReceptivity: 0.5,
    killRetaliation: 0.08,
    talkLines: [
      '“É sempre uma alegria te ver! Senta aí, pede um café — a gente precisa cuidar das pessoas que importa.”',
      '“Se estiver passando por algum aperto, não tenha vergonha de falar. A vida é mais leve quando nos ajudamos.”',
    ],
    complimentLines: [
      '“Que bondade a sua! Palavras assim aquecem o coração de verdade.”',
    ],
    giftLines: [
      '“Nossa, você lembrou mesmo de mim! Muito obrigado, vou retribuir esse carinho sempre.”',
    ],
    intimidateSuccessLines: [
      '“Por favor, não precisa disso... eu faço o que você pedir, só não machuque ninguém.”',
    ],
    intimidateFailLines: [
      '“Ser bondoso não significa ser covarde. Não vou aceitar ser humilhado assim.”',
    ],
    fightWinLines: [
      '“Por que tanta violência?! Eu nunca te fiz mal algum...”',
    ],
    fightLoseLines: [
      '“Você me forçou a me defender... espero que agora pense melhor.”',
    ],
    bribeAcceptLines: [
      '“Se esse dinheiro puder ajudar minha família, eu aceito o acordo.”',
    ],
    bribeRejectLines: [
      '“Não quero dinheiro manchado. Prefiro continuar de consciência limpa.”',
    ],
    killLastWords: [
      '“Por quê...? Eu sempre te tratei bem...”',
    ],
  },
  Vingativo: {
    talkBonus: 5,
    complimentBonus: 7,
    giftBonus: 10,
    intimidateResist: 0.66,
    fightAggression: 0.68,
    bribeReceptivity: 0.55,
    killRetaliation: 0.28,
    talkLines: [
      '“Eu tenho memória longa: nunca esqueço quem me estendeu a mão, e muito menos quem me atravessou.”',
      '“Bom manter a paz entre nós. Inimigos meus raramente dormem tranquilos.”',
    ],
    complimentLines: [
      '“É bom saber que você reconhece com quem está lidando. Respeito evita tragédias.”',
    ],
    giftLines: [
      '“Gesto inteligente. Eu sempre lembro de quem me trata com a devida deferência.”',
    ],
    intimidateSuccessLines: [
      '“Vou engolir isso hoje... mas grave bem este momento na memória. Eu não esqueço.”',
    ],
    intimidateFailLines: [
      '“Você acabou de cavar uma guerra pessoal comigo! Vai pagar por cada palavra!”',
    ],
    fightWinLines: [
      '“Cuspo sangue hoje... mas vou me vingar disso quando você menos esperar!”',
    ],
    fightLoseLines: [
      '“Achou que ia me intimidar? Agora você vai sentir o troco dobrado!”',
    ],
    bribeAcceptLines: [
      '“Esse pagamento quita a conta de hoje. Mas não ouse me enganar.”',
    ],
    bribeRejectLines: [
      '“Acha que umas notas apagam a afronta? Vai precisar de muito mais que isso!”',
    ],
    killLastWords: [
      '“Meus homens... vão caçar você até o inferno...”',
    ],
  },
  Pragmático: {
    talkBonus: 8,
    complimentBonus: 6,
    giftBonus: 10,
    intimidateResist: 0.48,
    fightAggression: 0.44,
    bribeReceptivity: 0.82,
    killRetaliation: 0.14,
    talkLines: [
      '“Sem rodeios: o que funciona, fica; o que atrapalha, a gente corta. Simples assim.”',
      '“Boa conversa. É sempre útil trocar informações práticas sobre o que está acontecendo na cidade.”',
    ],
    complimentLines: [
      '“Obrigado. Trabalho bem feito fala por si, mas reconhecimento objetivo é sempre útil.”',
    ],
    giftLines: [
      '“Útil e de boa qualidade. Agradeço pelo gesto prático.”',
    ],
    intimidateSuccessLines: [
      '“Brigar com você agora só me traria prejuízo. Acordo aceito, fim de papo.”',
    ],
    intimidateFailLines: [
      '“Ceder para ameaça vazia é péssimo precedente. Não vai rolar.”',
    ],
    fightWinLines: [
      '“Certo, você venceu. Vou cuidar dos ferimentos e seguir em frente — sem drama.”',
    ],
    fightLoseLines: [
      '“Você subestimou a situação. Da próxima vez, avalie melhor antes de partir pra cima.”',
    ],
    bribeAcceptLines: [
      '“Direto ao ponto e justo para os dois lados. Negócio fechado.”',
    ],
    bribeRejectLines: [
      '“A conta não fecha. Não vale a dor de cabeça por esse valor.”',
    ],
    killLastWords: [
      '“Nada pessoal, certo...? Só negócios...”',
    ],
  },
};

export const FATHER_MAFIA_LESSONS: Array<{
  title: string;
  dialogue: (orgName: string, city: string, rank: string) => string;
  outcome: string;
  rep: number;
  loy: number;
  intel: number;
}> = [
  {
    title: 'O Valor da Discrição',
    dialogue: () =>
      '“Preste atenção, meu filho. Em nossa casa, a regra mais antiga é simples: observe tudo, escute com calma e jamais leve assuntos de porta adentro para a rua. Quem fala pouco evita problemas e protege quem ama.”',
    outcome: 'Seu pai conversou com você sobre o valor do silêncio e da discrição.',
    rep: 2,
    loy: 4,
    intel: 2,
  },
  {
    title: 'Saber Ler as Pessoas',
    dialogue: (_orgName, city) =>
      `“Aqui em ${city}, nem todo sorriso é sincero. Antes de confiar em alguém, olhe para as atitudes, não para as promessas. Quem conhece bem o caráter de quem se senta à mesa raramente é pego de surpresa.”`,
    outcome: 'Você aprendeu com seu pai a observar intenções e agir com cautela.',
    rep: 2,
    loy: 2,
    intel: 4,
  },
  {
    title: 'Respeito se Constrói com Postura',
    dialogue: () =>
      '“Alguém sem cabeça perde o controle por qualquer provocação; um homem sério resolve as coisas com firmeza e palavra cumprida. Quando o bairro sabe que você honra o que promete, ninguém precisa levantar a voz.”',
    outcome: 'Seu pai mostrou como postura e palavra firme geram respeito duradouro.',
    rep: 4,
    loy: 3,
    intel: 2,
  },
  {
    title: 'Ordem e Compromisso',
    dialogue: () =>
      '“No meio em que eu trabalho, cada um conhece o seu lugar e honra os combinados sem reclamar. Quem age por conta própria ou tenta passar a perna nos seus acaba sozinho. Disciplina é o que separa um aventureiro sem futuro de um homem de respeito.”',
    outcome: 'Você compreendeu a importância da disciplina, da lealdade e dos compromissos assumidos.',
    rep: 2,
    loy: 5,
    intel: 2,
  },
  {
    title: 'Cuidado com as Aparências',
    dialogue: (_orgName, city) =>
      `“Nunca chame atenção à toa, filho. Em ${city}, quem ostenta sem medida desperta inveja e curiosidade onde não deve. Negócios sólidos, contas organizadas e vida reservada valem muito mais do que barulho.”`,
    outcome: 'Seu pai aconselhou você sobre prudência financeira e discrição nos negócios.',
    rep: 1,
    loy: 3,
    intel: 5,
  },
  {
    title: 'Cabeça Fria sob Pressão',
    dialogue: () =>
      '“Se em algum momento a situação apertar na rua ou alguém tentar intimidar você, respire fundo, não corra e não dê explicações demais. Mantenha a calma e lembre-se de que nossa gente sempre ampara quem sabe se portar.”',
    outcome: 'Seu pai ensinou você a manter a serenidade em momentos de pressão.',
    rep: 3,
    loy: 3,
    intel: 3,
  },
];

export function resolveNpcInteraction(params: {
  person: RelationshipPerson;
  action: NpcInteractionAction;
  playerAge: number;
  playerReputation: number;
  playerHealth: number;
  playerIntelligence: number;
  playerBirthCity: string;
  fatherOrgName?: string;
  playerOrgId?: string;
  playerMafiaRank?: MafiaRank;
  giftItem?: GiftItemDef;
  killMethod?: KillMethodId;
  assaultMethod?: AssaultMethodId;
  bodyPart?: BodyPartId;
  amount?: number;
  rng?: () => number;
}): ResolvedNpcAction {
  const {
    person,
    action,
    playerAge,
    playerReputation,
    playerHealth,
    playerIntelligence,
    playerOrgId,
    playerMafiaRank,
    giftItem,
    killMethod,
    assaultMethod,
    bodyPart,
    amount,
    rng = Math.random,
  } = params;

  const profile = PERSONALITY_MAP[person.personality] || PERSONALITY_MAP.Pragmático;
  const pick = <T,>(arr: T[]) => arr[Math.floor(rng() * arr.length)];
  const clampDelta = (v: number) => Math.round(v);
  const displayName = formatRelativeName(person);

  const isFamilyRole =
    person.role === 'Pai' ||
    person.role === 'Mãe' ||
    person.role === 'Irmão' ||
    person.role === 'Avô' ||
    person.role === 'Avó' ||
    person.role === 'Filho(a)';
  const isPartnerRole = person.role === 'Namorada' || person.role === 'Esposa';
  const isCloseWarm = isFamilyRole || isPartnerRole;
  const isFemale = person.gender === 'F';

  // Coerência de gênero: falas genéricas de personalidade foram escritas no
  // masculino; quando quem fala é uma mulher, a autorreferência acompanha.
  const adaptLineForGender = (line: string): string =>
    isFemale
      ? line
          .replace(/entre cavalheiros/g, 'entre gente séria')
          .replace(/aprender a usar terno/g, 'aprender a me vestir com classe')
          .replace(/\bmeu caro\b/g, 'minha cara')
          .replace(/\bum aliado sincero\b/g, 'uma aliada sincera')
          .replace(/\bObrigado\b/g, 'Obrigada')
          .replace(/\bobrigado\b/g, 'obrigada')
          .replace(/\bhonrado\b/g, 'honrada')
          .replace(/\bsozinho\b/g, 'sozinha')
          .replace(/\bencurralado\b/g, 'encurralada')
          .replace(/\btranquilo\b/g, 'tranquila')
          .replace(/\bdesesperado\b/g, 'desesperada')
          .replace(/\bdesprevenido\b/g, 'desprevenida')
          .replace(/\bbondoso\b/g, 'bondosa')
          .replace(/\bhumilhado\b/g, 'humilhada')
          .replace(/\bprovocado\b/g, 'provocada')
      : line;
  const pickLine = (lines: string[]): string => adaptLineForGender(pick(lines));

  const getRoleTalkLines = (): string[] => {
    switch (person.role) {
      case 'Pai':
        return [
          '“E aí, meu filho, como é que tão as coisas? Senta aí, toma um café comigo.”',
          '“Tava pensando em você hoje. Como anda a correria? Tudo certo mesmo?”',
          '“Faz tempo que a gente não bate um papo tranquilo. Me conta o que tá rolando.”',
          '“Vai devagar com essa cabeça, hein? Mas e aí, tá precisando de alguma coisa?”',
        ];
      case 'Mãe':
        return [
          '“Ai, que bom te ver! Comeu direito hoje? Tá mais magro, não me engana.”',
          '“Senta aqui um pouquinho, filho. Quero saber de tudo que aconteceu ultimamente.”',
          '“Você some e deixa sua mãe preocupada! Mas vem cá, me conta as novidades.”',
          '“Passei horas fazendo comida boa. Fica mais um pouco pra gente conversar.”',
        ];
      case 'Irmão':
        return person.gender === 'F'
          ? [
              '“E aí, sumido! Finalmente apareceu, hein? Me conta as fofocas.”',
              '“Você não muda mesmo! Mas e aí, tá tudo bem com você?”',
              '“Bora pedir alguma coisa e jogar conversa fora? Tô morrendo de tédio.”',
              '“Fala sério, você tá aprontando alguma coisa que eu tô vendo na sua cara.”',
            ]
          : [
              '“Fala, cara! Sumiu por quê? Me conta o que tá pegando.”',
              '“Bora sentar aí, tomar uma gelada e botar a conversa em ordem.”',
              '“Tava lembrando das besteiras que a gente fazia mais novo. Que fase, hein.”',
              '“Se precisar de uma mão pra qualquer coisa é só falar, você sabe.”',
            ];
      case 'Avô':
        return [
          '“Chega aqui, meu neto! Puxa essa cadeira e conta pro vô como é que tá tudo.”',
          '“Você tá cada vez mais parecido com a família. Me conta suas histórias.”',
          '“Deixa essa pressa de lado um minuto e vem jogar conversa fora com seu velho.”',
          '“No meu tempo a gente não corria tanto assim. E aí, tá feliz de verdade?”',
        ];
      case 'Avó':
        return [
          '“Vem cá dar um abraço na vó! Fiz um café fresquinho agorinha mesmo.”',
          '“Você tá com carinha de cansado, meu filho. Descansa um pouco aqui com a vó.”',
          '“Que saudade de você aqui em casa! Senta e me conta como tá a vida.”',
          '“Lembrei de quando você era pequenininho. Cresceu rápido demais, viu?”',
        ];
      case 'Filho(a)':
        return person.age <= 10
          ? [
              '“Pai, olha o que eu aprendi hoje! Quer brincar comigo agora?”',
              '“Você vai ficar em casa hoje comigo? Conta uma história!”',
              '“Eu fiz um desenho da gente! Quer ver?”',
            ]
          : [
              '“E aí, pai? Hoje foi correria, mas deu tudo certo.”',
              '“Valeu por tirar um tempo pra conversar comigo, faz diferença.”',
              '“Tava querendo pedir sua opinião sobre um negócio que aconteceu.”',
            ];
      case 'Namorada':
      case 'Esposa':
        return [
          '“Que bom ficar um tempinho só com você. Me conta como andam suas coisas.”',
          '“Estava com saudade de conversar sem pressa. Senta aqui pertinho.”',
          '“A gente ri tanto junto que o tempo até voa.”',
        ];
      default:
        return profile.talkLines;
    }
  };

  const getRoleComplimentLines = (): string[] => {
    switch (person.role) {
      case 'Pai':
        return [
          '“Haha, para com isso, rapaz! Mas confesso que eu gostei de ouvir.”',
          '“Obrigado, filho. Fiz o melhor que eu pude pra vocês sempre terem tudo.”',
          '“Assim você deixa seu velho sem graça! Tamo junto, viu?”',
        ];
      case 'Mãe':
        return [
          '“Ah, meu filho, assim você me faz chorar! Vem cá dar um abraço.”',
          '“Obrigada, amor. Você tem um coração muito bom, nunca perca isso.”',
          '“Que lindo ouvir isso de você! Tudo o que eu faço é por vocês.”',
        ];
      case 'Irmão':
        return [
          '“Opa, tá querendo pedir dinheiro ou é elogio de verdade? Valeu!”',
          '“Haha, é isso aí! Bom saber que você lembra quem sempre esteve do seu lado.”',
          '“Valeu demais! A gente briga às vezes, mas você é meu braço direito.”',
        ];
      case 'Avô':
        return [
          '“Ô, meu neto! Isso aí deixou o coração do vô quentinho hoje.”',
          '“Você sabe tratar os mais velhos com carinho, que orgulho!”',
        ];
      case 'Avó':
        return [
          '“Ai, meu anjo, que coisa mais doce! Deus te abençoe muito.”',
          '“A vó derrete toda quando você fala assim! Toma mais um pedaço de bolo.”',
        ];
      case 'Filho(a)':
        return [
          '“Sério mesmo, pai? Obrigado, fiquei muito feliz agora!”',
          '“Valeu, pai! Você sempre me dá força quando eu preciso.”',
        ];
      case 'Namorada':
      case 'Esposa':
        return [
          '“Você sempre sabe o jeito certo de me fazer sorrir.”',
          '“Ai, para que eu fico sem graça! Te amo demais.”',
        ];
      default:
        return profile.complimentLines;
    }
  };

  const getRoleGiftLines = (): string[] => {
    switch (person.role) {
      case 'Pai':
        return [
          '“Poxa, filho, não precisava gastar com isso! Mas vou usar com o maior orgulho.”',
          '“Caramba, que presentão! Você acertou em cheio, hein.”',
          '“Obrigado mesmo, rapaz. Um gesto desses não tem preço.”',
        ];
      case 'Mãe':
        return [
          '“Ah, meu filho, você é um amor! Não precisava, mas eu amei demais!”',
          '“Olha que lindo! Vou mostrar pra todo mundo que foi você quem me deu.”',
          '“Que carinho! Você sempre lembra da sua mãe.”',
        ];
      case 'Irmão':
        return [
          '“Mentira que você comprou isso pra mim! Mandou bem demais, valeu!”',
          '“Cara, que surpresa boa! Agora eu vou ficar te devendo uma.”',
        ];
      case 'Avô':
        return [
          '“Olha só que capricho! Não precisava, meu neto, mas o vô adorou.”',
          '“Vai ficar guardado bem aqui no lugar especial da casa. Obrigado!”',
        ];
      case 'Avó':
        return [
          '“Ai, que alegria! Só de você lembrar da vó eu já fico boba.”',
          '“Que coisa mais bonita! Vou cuidar com todo o carinho do mundo.”',
        ];
      case 'Filho(a)':
        return [
          '“É pra mim mesmo? Que incrível! Obrigado, pai!”',
          '“Melhor presente do mundo! Valeu demais!”',
        ];
      case 'Namorada':
      case 'Esposa':
        return [
          '“Amor, que lindo! Você sempre consegue me surpreender.”',
          '“Eu amei demais! Obrigada por cuidar tão bem de mim.”',
        ];
      default:
        return profile.giftLines;
    }
  };

  if (action === 'talk') {
    const relGain = clampDelta(profile.talkBonus + Math.floor(rng() * 4));
    const trustGain = clampDelta(Math.max(2, Math.floor(profile.talkBonus * 0.6)));
    return {
      actionLabel: 'Conversar',
      dialogue: pickLine(getRoleTalkLines()),
      outcomeText: isCloseWarm
        ? `Você colocou a conversa em ordem com ${displayName} e vocês deram boas risadas.`
        : `Você conversou com ${displayName} (${formatPersonalityForGender(person.personality, person.gender)}) e se aproximou mais.`,
      tone: 'positive',
      relationDelta: relGain,
      trustDelta: trustGain,
      healthDelta: 0,
      happinessDelta: isCloseWarm ? 4 : 3,
      reputationDelta: 0,
      intelligenceDelta: person.personality === 'Calculista' || person.personality === 'Prudente' ? 1 : 0,
      loyaltyDelta: person.role === 'Pai' ? 1 : 0,
      suspicionDelta: 0,
      cashCost: 0,
      killed: false,
      turnedRival: false,
      retaliationDeathChance: 0,
      timelineTitle: `Conversa com ${displayName}`,
      timelineCategory: 'relacionamentos',
    };
  }

  if (action === 'compliment') {
    const suspiciousReject = !isCloseWarm && person.personality === 'Desconfiado' && rng() < 0.45;
    if (suspiciousReject) {
      return {
        actionLabel: 'Elogiar',
        dialogue: pickLine(profile.complimentLines),
        outcomeText: `${displayName} ficou com o pé atrás com o elogio.`,
        tone: 'neutral',
        relationDelta: 1,
        trustDelta: -2,
        healthDelta: 0,
        happinessDelta: 0,
        reputationDelta: 0,
        intelligenceDelta: 0,
        loyaltyDelta: 0,
        suspicionDelta: 0,
        cashCost: 0,
        killed: false,
        turnedRival: false,
        retaliationDeathChance: 0,
        timelineTitle: `Elogio cauteloso a ${displayName}`,
        timelineCategory: 'relacionamentos',
      };
    }
    return {
      actionLabel: 'Elogiar',
      dialogue: pickLine(getRoleComplimentLines()),
      outcomeText: isCloseWarm
        ? `${displayName} abriu um sorrisão e adorou ouvir isso de você.`
        : `${displayName} curtiu muito o seu elogio.`,
      tone: 'positive',
      relationDelta: profile.complimentBonus,
      trustDelta: Math.max(2, Math.floor(profile.complimentBonus * 0.5)),
      healthDelta: 0,
      happinessDelta: 2,
      reputationDelta: 1,
      intelligenceDelta: 0,
      loyaltyDelta: 0,
      suspicionDelta: 0,
      cashCost: 0,
      killed: false,
      turnedRival: false,
      retaliationDeathChance: 0,
      timelineTitle: `Elogio a ${displayName}`,
      timelineCategory: 'relacionamentos',
    };
  }

  if (action === 'gift') {
    const gift = giftItem || getGiftById();
    const personalityMult = person.personality === 'Generoso' || person.personality === 'Carismático' ? 1.15 : 1;
    const relGain = Math.max(4, Math.round(gift.relationBonus * personalityMult));
    const trustGain = Math.max(2, Math.round(gift.trustBonus * personalityMult));
    const formattedPrice = `$${gift.price.toLocaleString('pt-BR')}`;
    return {
      actionLabel: `Presentear (${gift.name})`,
      dialogue: pickLine(getRoleGiftLines()),
      outcomeText: isCloseWarm
        ? `Você deu ${gift.name} (${formattedPrice}) de presente para ${displayName}. Foi só sorriso!`
        : `Você presenteou ${displayName} com ${gift.name} (${formattedPrice}).`,
      tone: 'positive',
      relationDelta: relGain,
      trustDelta: trustGain,
      healthDelta: 0,
      happinessDelta: gift.category === 'luxo' ? 5 : 3,
      reputationDelta: gift.category === 'luxo' ? 2 : 1,
      intelligenceDelta: 0,
      loyaltyDelta: 0,
      suspicionDelta: 0,
      cashCost: gift.price,
      killed: false,
      turnedRival: false,
      retaliationDeathChance: 0,
      timelineTitle: `Presenteou ${displayName}: ${gift.name}`,
      timelineCategory: 'relacionamentos',
    };
  }

  if (action === 'ask_money') {
    const range = getProfessionMoneyRange(person.profession, person.mafiaRank);
    const isRomanticPartner = person.role === 'Namorada' || person.role === 'Esposa';
    const isParents = person.role === 'Pai' || person.role === 'Mãe';
    const isGrandparents = person.role === 'Avô' || person.role === 'Avó';
    const isCloseFamily = isParents || isGrandparents || isRomanticPartner;
    const isFriendlyRole =
      isCloseFamily || person.role === 'Irmão' || person.role === 'Aliado';

    if (person.role === 'Rival' || range.max <= 0) {
      return {
        actionLabel: 'Pedir Dinheiro',
        dialogue:
          person.role === 'Rival'
            ? '“Você perdeu o juízo? Não vou dar um centavo sequer para você.”'
            : '“Não tenho dinheiro guardado para ajudar agora.”',
        outcomeText: `${displayName} recusou imediatamente o seu pedido de dinheiro.`,
        tone: 'negative',
        relationDelta: -6,
        trustDelta: -4,
        healthDelta: 0,
        happinessDelta: -2,
        reputationDelta: -1,
        intelligenceDelta: 0,
        loyaltyDelta: 0,
        suspicionDelta: 0,
        cashCost: 0,
        cashGain: 0,
        killed: false,
        turnedRival: false,
        retaliationDeathChance: 0,
        timelineTitle: `Pedido de dinheiro recusado por ${displayName}`,
        timelineCategory: 'relacionamentos',
      };
    }

    const requestedAmount =
      typeof amount === 'number' && Number.isFinite(amount)
        ? Math.min(10000, Math.max(1, Math.round(amount)))
        : undefined;
    const capacityRatio =
      requestedAmount !== undefined && range.max > 0 ? requestedAmount / range.max : 0.6;
    const amountPenalty =
      requestedAmount === undefined
        ? 0
        : capacityRatio <= 0.6
          ? 0.08
          : Math.min(0.65, (capacityRatio - 0.6) * 0.22);

    const baseChance =
      (isCloseFamily ? 0.58 : isFriendlyRole ? 0.38 : 0.24) +
      (person.relation - 45) * 0.008 +
      (person.trust - 45) * 0.005 -
      amountPenalty -
      (person.personality === 'Desconfiado' || person.personality === 'Calculista' ? 0.1 : 0) +
      (person.personality === 'Leal' || person.personality === 'Carismático' ? 0.08 : 0);
    const acceptChance = Math.min(0.95, Math.max(0.05, baseChance));
    const accepted = rng() < acceptChance;

    if (!accepted) {
      const refuseLines = isRomanticPartner
        ? [
            '“Amor, neste mês meu orçamento está muito apertado. Queria poder ajudar, mas não consigo agora.”',
            '“Eu gosto muito de você, mas prefiro não misturar nosso relacionamento com dívidas neste momento.”',
          ]
        : isGrandparents
          ? [
              '“Minha aposentadoria deste mês foi toda para os remédios, meu neto. No mês que vem eu ajudo.”',
              person.role === 'Avó'
              ? '“Guarde bem o que ganha, querido. Hoje a caixinha dos avós está vazia.”'
              : '“Guarde bem o que ganha, meu neto. Hoje a caixinha dos avós está vazia.”',
            ]
        : isParents
          ? [
              '“Hoje não dá, meu filho. As contas deste mês estão apertadas e precisamos segurar os gastos.”',
              '“Você precisa aprender a controlar melhor o que tem. Desta vez não vou ajudar.”',
            ]
          : [
              '“Sinto muito, mas meu orçamento como ' + person.profession + ' não permite tirar isso agora.”',
              '“Não gosto de misturar amizade com dinheiro. Prefiro não emprestar desta vez.”',
            ];
      return {
        actionLabel: 'Pedir Dinheiro',
        dialogue: pick(refuseLines),
        outcomeText: `${displayName} negou o pedido de dinheiro e a relação ficou um pouco desgastada.`,
        tone: 'neutral',
        relationDelta: -4,
        trustDelta: -3,
        healthDelta: 0,
        happinessDelta: -1,
        reputationDelta: 0,
        intelligenceDelta: 0,
        loyaltyDelta: 0,
        suspicionDelta: 0,
        cashCost: 0,
        cashGain: 0,
        killed: false,
        turnedRival: false,
        retaliationDeathChance: 0,
        timelineTitle: `${displayName} negou dinheiro`,
        timelineCategory: 'relacionamentos',
      };
    }

    const rawAmount = range.min + rng() * Math.max(0, range.max - range.min);
    const ageScale = playerAge < 12 ? 0.25 : playerAge < 18 ? 0.5 : 1;
    const rawScaled = Math.max(10, rawAmount * ageScale);
    const computedAmount =
      rawScaled >= 100
        ? Math.max(100, Math.round(rawScaled / 10) * 10)
        : Math.max(10, Math.round(rawScaled / 5) * 5);
    const finalAmount = Math.min(10000, requestedAmount ?? computedAmount);

    const formatted = `$${finalAmount.toLocaleString('pt-BR')}`;
    const acceptLines = isRomanticPartner
      ? [
          `“Aqui estão ${formatted}, amor. Estamos juntos nessa, use com cuidado.”`,
          `“Separei ${formatted} para te ajudar agora. Sei que você vai dar a volta por cima.”`,
        ]
      : isGrandparents
        ? [
            `“Guarde esses ${formatted} no bolso, mas não conte para ninguém, viu?”`,
            `“Pegue ${formatted} das minhas economias. Cuide-se bem.”`,
          ]
      : isParents
        ? [
            `“Tome ${formatted}. Faça bom uso e não desperdice o fruto do meu trabalho como ${person.profession}.”`,
            `“Aqui estão ${formatted}. Sei que está precisando, então conte comigo.”`,
          ]
        : [
            `“Consigo separar ${formatted} dos meus ganhos como ${person.profession}. Guarde bem e lembre-se da consideração.”`,
            `“Tudo bem, posso ajudar com ${formatted} hoje. Use com cabeça.”`,
          ];

    return {
      actionLabel: 'Pedir Dinheiro',
      dialogue: pick(acceptLines),
      outcomeText: `${displayName} (${person.profession}) ajudou você com ${formatted} em dinheiro.`,
      tone: 'positive',
      relationDelta: isCloseFamily ? -1 : -3,
      trustDelta: -2,
      healthDelta: 0,
      happinessDelta: 2,
      reputationDelta: 0,
      intelligenceDelta: 0,
      loyaltyDelta: 0,
      suspicionDelta: 0,
      cashCost: 0,
      cashGain: finalAmount,
      killed: false,
      turnedRival: false,
      retaliationDeathChance: 0,
      timelineTitle: `Recebeu ${formatted} de ${displayName}`,
      timelineCategory: 'relacionamentos',
    };
  }

  if (action === 'give_money') {
    const giveAmount =
      typeof amount === 'number' && Number.isFinite(amount)
        ? Math.min(10000, Math.max(1, Math.round(amount)))
        : 100;
    const formatted = `$${giveAmount.toLocaleString('pt-BR')}`;
    const relGain = Math.min(30, Math.max(2, Math.round(Math.sqrt(giveAmount) * 0.34)));
    const trustGain = Math.min(22, Math.max(1, Math.round(Math.sqrt(giveAmount) * 0.25)));
    const happinessGain = giveAmount >= 2000 ? 6 : giveAmount >= 500 ? 4 : 2;
    const isRomanticPartner = person.role === 'Namorada' || person.role === 'Esposa';
    const isRival = person.role === 'Rival';

    const lines = isRival
      ? [
          `“${formatted}? Não sei o que você tá querendo com isso, mas também não vou recusar.”`,
          `“Olha só, ${formatted}. Tá bom, dessa vez a gente deixa a poeira baixar.”`,
        ]
      : isRomanticPartner
        ? [
            `“Amor, não precisava! Obrigada mesmo por esses ${formatted}, ajuda demais a gente.”`,
            `“Que carinho! Esses ${formatted} chegaram na melhor hora.”`,
          ]
        : isFamilyRole
          ? [
              `“Ô, filho, não precisava! Muito ${isFemale ? 'obrigada' : 'obrigado'} mesmo por esses ${formatted}, viu?”`,
              `“Poxa, que ajuda boa! Esses ${formatted} vão desafogar bastante aqui em casa.”`,
              `“Você tem um coração enorme! Guarda bem que a família nunca esquece isso.”`,
            ]
          : [
              `“Valeu mesmo por esses ${formatted}! Você me salvou nessa.”`,
              `“Brigadão por esses ${formatted}. Pode contar comigo quando precisar.”`,
            ];

    return {
      actionLabel: 'Dar Dinheiro',
      dialogue: pick(lines),
      outcomeText: isFamilyRole
        ? `Você ajudou ${displayName} com ${formatted} e deixou a família ainda mais unida.`
        : `Você deu ${formatted} para ${displayName}.`,
      tone: 'positive',
      relationDelta: isRival ? Math.max(2, Math.round(relGain * 0.6)) : relGain,
      trustDelta: isRival ? Math.max(1, Math.round(trustGain * 0.5)) : trustGain,
      healthDelta: 0,
      happinessDelta: happinessGain,
      reputationDelta: giveAmount >= 2500 ? 1 : 0,
      intelligenceDelta: 0,
      loyaltyDelta: 0,
      suspicionDelta: 0,
      cashCost: giveAmount,
      killed: false,
      turnedRival: false,
      retaliationDeathChance: 0,
      timelineTitle: `Deu ${formatted} para ${displayName}`,
      timelineCategory: 'relacionamentos',
    };
  }

  if (action === 'intimate') {
    const chance = Math.min(0.96, Math.max(0.12, (person.relation - 20) / 70));
    const accepted = person.relation >= 45 && rng() < chance;
    if (accepted) {
      return {
        actionLabel: 'Transar',
        dialogue: pick([
          '“Foi uma noite inesquecível ao seu lado. Há muito tempo eu não me sentia tão próxima de você.”',
          '“Ficar assim com você me faz esquecer todos os problemas lá fora.”',
          '“Você sabe exatamente como me fazer feliz. Obrigada por esse momento.”',
        ]),
        outcomeText: `Você e ${displayName} compartilharam um momento íntimo especial, elevando muito a felicidade e o vínculo.`,
        tone: 'positive',
        relationDelta: 12,
        trustDelta: 8,
        healthDelta: 1,
        happinessDelta: 16,
        reputationDelta: 0,
        intelligenceDelta: 0,
        loyaltyDelta: 0,
        suspicionDelta: 0,
        cashCost: 0,
        killed: false,
        turnedRival: false,
        retaliationDeathChance: 0,
        timelineTitle: `Momento íntimo com ${displayName}`,
        timelineCategory: 'relacionamentos',
      };
    }
    return {
      actionLabel: 'Transar',
      dialogue: pick([
        '“Hoje não estou no clima para isso, espero que você entenda.”',
        '“Prefiro esperar um pouco mais. Ainda precisamos reconstruir nossa proximidade.”',
      ]),
      outcomeText: `${displayName} recusou o momento íntimo desta vez.`,
      tone: 'neutral',
      relationDelta: -3,
      trustDelta: -1,
      healthDelta: 0,
      happinessDelta: -3,
      reputationDelta: 0,
      intelligenceDelta: 0,
      loyaltyDelta: 0,
      suspicionDelta: 0,
      cashCost: 0,
      killed: false,
      turnedRival: false,
      retaliationDeathChance: 0,
      timelineTitle: `Convite íntimo recusado por ${displayName}`,
      timelineCategory: 'relacionamentos',
    };
  }

  const isDirectRelative =
    person.role === 'Pai' ||
    person.role === 'Mãe' ||
    person.role === 'Avô' ||
    person.role === 'Avó' ||
    person.role === 'Filho(a)';

  const getEmotionalIntimidateLines = (success: boolean): string[] => {
    if (isMafiaPerson) {
      return success
        ? [
            '“Entendido. Não vou esquecer desta conversa, nem do tom que você usou comigo.”',
            '“Você manda hoje. Mas na Família, afronta guardada vira conta cobrada depois.”',
          ]
        : [
            '“Abaixa o tom. Nem dentro da Família aceito ser tratado assim.”',
            '“Você está confundindo cargo com impunidade. Cuidado com o próximo passo.”',
          ];
    }
    if (person.role === 'Mãe') {
      return success
        ? [
            '“Você perdeu o medo de Deus? Levantar a voz pra mulher que te pôs no mundo? Nem o diabo perdoa isso...”',
            '“Eu nunca esperei ouvir uma ameaça saindo da boca do meu próprio filho. Meu coração acabou de partir.”',
          ]
        : [
            '“Abaixa essa voz agora! Eu te carreguei nove meses pra você achar que pode me ameaçar?”',
            '“Pode gritar o quanto quiser, filho, mas eu tenho vergonha da pessoa que você virou.”',
          ];
    }
    if (person.role === 'Pai') {
      return success
        ? [
            '“Você vai se arrepender amargamente de falar assim com o seu pai. Uma hora a vida cobra.”',
            '“Olha pro meu rosto e repete isso se tiver coragem. Você me envergonha.”',
          ]
        : [
            '“Você tá maluco de levantar a voz dentro da minha casa? Baixa a bola antes que eu te dê uma lição!”',
            '“Eu ainda sou seu pai! Nunca mais repita uma ameaça dessas na sua vida.”',
          ];
    }
    if (person.role === 'Avó' || person.role === 'Avô') {
      return [
        `“Meu neto... eu sempre te dei carinho e é assim que você fala comigo? Que dor no peito...”`,
        `“Nem os seus avós você respeita mais? Deus tá vendo o que você tá fazendo.”`,
      ];
    }
    if (person.role === 'Namorada' || person.role === 'Esposa') {
      return success
        ? [
            '“Eu tinha medo de ver esse lado seu... Você não é mais a pessoa por quem eu me apaixonei.”',
            '“Para, por favor... Você está me assustando. Eu não reconheço você falando assim comigo.”',
          ]
        : [
            '“Não levanta a voz pra mim! Se é assim que você trata quem dorme do seu lado, acabou o respeito.”',
            '“Você não vai me intimidar dentro da nossa relação. Ou conversa como gente, ou eu vou embora.”',
          ];
    }
    if (isFemale && !isDirectRelative) {
      return success
        ? [
            '“Tá bom, tá bom... não precisa falar assim comigo. Eu faço o que você pediu, só me deixa em paz.”',
            '“Você me assustou de verdade. Não quero problema com você.”',
          ]
        : [
            '“Não fala assim comigo! Eu vou chamar a polícia se você não sair da minha frente agora.”',
            '“Você acha que gritar com uma mulher te faz respeitado? Sai daqui antes que eu grite por ajuda.”',
          ];
    }
    return success ? profile.intimidateSuccessLines : profile.intimidateFailLines;
  };

  // Código da Família: homem de honra não tolera intimidação nem agressão. A
  // consequência leva em conta o cargo da pessoa, se ela é da mesma Família
  // do jogador e a posição do jogador na hierarquia. Afrontar a cúpula sem
  // estar acima dela é sentença de morte; cargos menores retaliam de forma
  // severa e proporcional. Familiares de sangue e parceiras seguem as
  // reações emocionais próprias, não o código da Família.
  const MAFIA_RANK_ORDER: MafiaRank[] = [
    'Associado',
    'Soldado',
    'Caporegime',
    'Subchefe',
    'Conselheiro',
    'Chefe',
  ];
  const targetRankIndex = person.mafiaRank ? MAFIA_RANK_ORDER.indexOf(person.mafiaRank) : -1;
  const playerRankIndex = playerMafiaRank ? MAFIA_RANK_ORDER.indexOf(playerMafiaRank) : -1;
  const isMafiaPerson =
    !isDirectRelative &&
    !isPartnerRole &&
    (targetRankIndex >= 0 || person.role === 'Membro da Organização' || person.role === 'Rival');
  const isCupula = targetRankIndex >= MAFIA_RANK_ORDER.indexOf('Caporegime');
  const playerAboveTarget = playerRankIndex > targetRankIndex && targetRankIndex >= 0;
  const sameFamily = Boolean(person.orgId && playerOrgId && person.orgId === playerOrgId);
  const mafiaDeathChance = (kind: 'intimidate' | 'fight'): number => {
    if (!isMafiaPerson) return 0;
    if (playerAboveTarget) return kind === 'fight' ? 0.08 : 0.03;
    if (isCupula) {
      // Afrontar a cúpula é quase sempre sentença de morte. Só existe uma
      // chance pequena de escapar quando há um motivo muito específico:
      // vínculo excepcional de respeito e confiança com aquela pessoa, que
      // pode interceder e poupar o jogador uma única vez.
      const exceptionalBond = person.relation >= 85 && person.trust >= 85;
      return exceptionalBond ? 0.8 : 0.97;
    }
    const base =
      targetRankIndex >= MAFIA_RANK_ORDER.indexOf('Soldado')
        ? kind === 'fight'
          ? 0.55
          : 0.35
        : kind === 'fight'
          ? 0.3
          : 0.18;
    return Math.min(0.95, base + (sameFamily ? 0.1 : 0));
  };
  const mafiaRankLabel = person.mafiaRank
    ? getOrgRankLabel(person.mafiaRank, person.orgId)
    : 'integrante da Família';
  // Quem fala é a pessoa: mulher da Família nunca se chama de homem.
  const mafiaMemberLabel = isFemale ? 'uma mulher da Família' : 'um homem da Família';

  if (action === 'intimidate') {
    if (isMafiaPerson && !playerAboveTarget) {
      return {
        actionLabel: 'Intimidar',
        dialogue: isCupula
          ? `“Você ousa levantar a voz para ${mafiaRankLabel} da Família? Isso não é coragem, é a sua sentença de morte.”`
          : `“Acha que ${mafiaMemberLabel} abaixa a cabeça para ameaça? Você acabou de assinar a própria sentença.”`,
        outcomeText: isCupula
          ? `Você tentou intimidar ${displayName}, ${mafiaRankLabel} da cúpula${sameFamily ? ' da sua própria Família' : ''}. Na máfia, afrontar a cúpula é inadmissível: a ordem de execução foi dada na hora.`
          : `Você tentou intimidar ${displayName}, ${mafiaRankLabel}. Nossa família não tolera intimidação: a retaliação veio pesada e sem aviso.`,
        tone: 'danger',
        relationDelta: -70,
        trustDelta: -70,
        healthDelta: isCupula ? -65 : -35,
        happinessDelta: -20,
        reputationDelta: -15,
        intelligenceDelta: 0,
        loyaltyDelta: -40,
        suspicionDelta: 0,
        cashCost: 0,
        killed: false,
        turnedRival: true,
        retaliationDeathChance: mafiaDeathChance('intimidate'),
        timelineTitle: `Afronta à Família: intimidação contra ${displayName}`,
        timelineCategory: 'organizacao',
      };
    }
    const playerPower = 0.42 + (playerReputation / 200) + (playerHealth / 320);
    const successChance = Math.min(0.88, Math.max(0.15, playerPower - profile.intimidateResist * 0.55));
    const ok = rng() < successChance;
    const isClose = isDirectRelative || isPartnerRole;
    if (ok) {
      return {
        actionLabel: 'Intimidar',
        dialogue: pickLine(getEmotionalIntimidateLines(true)),
        outcomeText: isClose
          ? `Você intimidou ${displayName}. O clima na família ficou pesado e ninguém esquece algo assim.`
          : `Você impôs medo a ${displayName}, ganhando respeito nas ruas às custas do vínculo.`,
        tone: 'neutral',
        relationDelta: isClose ? -30 : -18,
        trustDelta: isClose ? -28 : -15,
        healthDelta: 0,
        happinessDelta: isClose ? -8 : 1,
        reputationDelta: isClose ? -4 : 4,
        intelligenceDelta: 0,
        loyaltyDelta: 0,
        suspicionDelta: isClose ? 8 : 5,
        cashCost: 0,
        killed: false,
        turnedRival: person.personality === 'Vingativo' && !isDirectRelative,
        retaliationDeathChance: 0,
        timelineTitle: `Intimidação contra ${displayName}`,
        timelineCategory: 'crime',
      };
    }
    return {
      actionLabel: 'Intimidar',
      dialogue: pickLine(getEmotionalIntimidateLines(false)),
      outcomeText: `${displayName} não recuou e enfrentou sua ameaça de peito aberto.`,
      tone: 'negative',
      relationDelta: -26,
      trustDelta: -24,
      healthDelta: person.personality === 'Impulsivo' ? -6 : 0,
      happinessDelta: -6,
      reputationDelta: -4,
      intelligenceDelta: 0,
      loyaltyDelta: 0,
      suspicionDelta: 7,
      cashCost: 0,
      killed: false,
      turnedRival: !isDirectRelative,
      retaliationDeathChance: 0,
      timelineTitle: `Ameaça fracassada contra ${displayName}`,
      timelineCategory: 'crime',
    };
  }

  if (action === 'fight') {
    if (isMafiaPerson && !playerAboveTarget) {
      const methodLabel =
        ASSAULT_METHODS.find((m) => m.id === assaultMethod)?.label || 'Agressão';
      return {
        actionLabel: `${person.gender === 'F' ? 'Agredi-la' : 'Agredi-lo'} (${methodLabel})`,
        dialogue: isCupula
          ? `“Você levantou a mão para ${mafiaRankLabel} da Família?! Ninguém faz isso e continua respirando.”`
          : `“Você bateu em ${mafiaMemberLabel} e achou que ia ficar por isso mesmo? A Família cobra com sangue.”`,
        outcomeText: isCupula
          ? `Você agrediu ${displayName}, ${mafiaRankLabel} da cúpula${sameFamily ? ' da sua própria Família' : ''}. Na nossa família isso é inadmissível: os homens da Família executaram você sem julgamento.`
          : `Você agrediu ${displayName}, ${mafiaRankLabel}. Nossa família não tolera agressão: a resposta foi uma retaliação brutal, proporcional ao cargo ${isFemale ? 'dela' : 'dele'}.`,
        tone: 'danger',
        relationDelta: -80,
        trustDelta: -80,
        healthDelta: isCupula ? -75 : -45,
        happinessDelta: -25,
        reputationDelta: -20,
        intelligenceDelta: 0,
        loyaltyDelta: -50,
        suspicionDelta: 0,
        cashCost: 0,
        killed: false,
        turnedRival: true,
        retaliationDeathChance: mafiaDeathChance('fight'),
        isAggravated: true,
        severity: 3,
        timelineTitle: `Afronta à Família: agressão contra ${displayName}`,
        timelineCategory: 'organizacao',
      };
    }
    const methodDef = ASSAULT_METHODS.find((m) => m.id === assaultMethod) || ASSAULT_METHODS[2];
    const partDef = bodyPart ? BODY_PARTS.find((b) => b.id === bodyPart) : undefined;
    const partSuffix = partDef ? ` ${partDef.prepLabel}` : '';
    const verbAction = person.gender === 'F' ? 'Agredi-la' : 'Agredi-lo';
    const isMother = person.role === 'Mãe';
    const isFather = person.role === 'Pai';
    const isGrandparent = person.role === 'Avó' || person.role === 'Avô';
    const isClose = isDirectRelative || isPartnerRole;

    const getAssaultDialogue = (): string[] => {
      if (isMafiaPerson) {
        return [
          `“Você levantou a mão para ${mafiaMemberLabel}. Isso fica registrado, e a conta vem.”`,
          '“Pode me bater hoje por causa do seu cargo. Amanhã, quem cobra sou eu.”',
        ];
      }
      if (isMother) {
        return [
          '“Como você pôde bater na sua mãe? Isso nem o diabo permite... Eu te criei com todo o meu amor!”',
          '“Meu Deus... o meu próprio filho levantou a mão pra mim! Que maldição eu coloquei dentro de casa?”',
          '“Você me acertou e arrancou um pedaço da minha alma. Nunca mais me chame de mãe.”',
        ];
      }
      if (isFather) {
        return [
          '“Você levantou a mão pro seu pai?! Hoje você vai aprender na pele o que significa honrar quem te deu a vida!”',
          '“Que vergonha! Eu suei sangue pra te criar e você me paga com agressão? Isso não vai ficar assim!”',
        ];
      }
      if (isGrandparent) {
        return [
          '“Meu próprio neto me agrediu... Meu coração não aguenta tanta crueldade, meu Deus.”',
          '“Você perdeu a alma de vez? Bater numa pessoa velha da própria família é coisa de monstro!”',
        ];
      }
      if (isPartnerRole) {
        return [
          '“Você teve coragem de me bater?! Acabou tudo, eu não vou aceitar viver com um covarde!”',
          '“Olha o que você fez comigo! Eu te amava de verdade e você me tratou como lixo!”',
        ];
      }
      if (person.role === 'Irmão') {
        return isFemale
          ? [
              '“Você bateu na sua própria irmã?! Covarde! Nunca mais chegue perto de mim!”',
              '“Como você teve coragem de levantar a mão pra mim? Eu vou contar pra todo mundo o que você fez!”',
            ]
          : [
              '“Você endoidou de vez? Bater no próprio sangue? Vou quebrar a sua cara!”',
              '“Covarde! Nunca pensei que você fosse capaz de me agredir desse jeito!”',
            ];
      }
      if (isFemale) {
        return [
          '“Você me bateu?! Socorro! Alguém chama a polícia, esse homem me agrediu!”',
          '“Covarde! Bater em mulher é fácil, né? Você vai responder por isso!”',
        ];
      }
      return profile.fightLoseLines.concat(profile.fightWinLines);
    };

    const damageInflicted = Math.round(methodDef.damage * (partDef ? partDef.damageMult : 1.15));
    const totalSeverity = Math.min(
      3,
      Math.max(
        1,
        (methodDef.id === 'estrangular' ? 3 : 1) +
          ((partDef?.severityBonus ?? 0) >= 2 || isMother || isGrandparent ? 1 : 0)
      )
    ) as 1 | 2 | 3;
    const isGrave = methodDef.id === 'estrangular' || (isClose && damageInflicted >= 20);
    const isHeinous = methodDef.id === 'estrangular' && isClose;
    const policeCallChance = Math.min(
      0.92,
      Math.max(
        0.16,
        (isClose ? 0.36 : 0.22) +
          methodDef.policeCallBonus +
          (partDef && (partDef.id === 'rosto' || partDef.id === 'cabeca' || partDef.id === 'boca')
            ? 0.14
            : 0.08)
      )
    );
    const policeCalled = rng() < policeCallChance;
    const retaliateHit = Math.round(
      isMother || isGrandparent ? rng() * 2 : 5 + profile.fightAggression * (methodDef.id === 'estrangular' ? 14 : 10)
    );
    const chargeText = policeCalled
      ? isHeinous
        ? `Tentativa de homicídio por estrangulamento contra ${displayName}`
        : `Agressão física (${methodDef.label}${partSuffix}) contra ${displayName}`
      : undefined;

    return {
      actionLabel: `${verbAction} (${methodDef.label}${partSuffix})`,
      dialogue: pickLine(getAssaultDialogue()),
      outcomeText: policeCalled
        ? `Você ${methodDef.pastVerb} em ${displayName}${partSuffix}. Em choque, ${displayName} chamou a polícia!`
        : `Você ${methodDef.pastVerb} em ${displayName}${partSuffix}. A mágoa e a tensão ficaram enormes.`,
      tone: 'danger',
      relationDelta: isClose ? -45 : -30,
      trustDelta: isClose ? -45 : -28,
      healthDelta: -retaliateHit,
      happinessDelta: isClose ? -14 : -5,
      reputationDelta: isMother || isGrandparent ? -15 : isClose ? -8 : 2,
      intelligenceDelta: 0,
      loyaltyDelta: isFather || isMother ? -25 : 0,
      suspicionDelta: Math.round(methodDef.suspicion + (isClose ? 10 : 0)),
      cashCost: 0,
      killed: false,
      turnedRival: !isDirectRelative,
      retaliationDeathChance: isMafiaPerson ? mafiaDeathChance('fight') : isFather ? 0.04 : 0.015 * profile.fightAggression,
      charge: chargeText,
      policeCalled,
      isHeinous,
      nonBailable: isHeinous,
      isHomicide: false,
      isAggravated: isGrave || isClose,
      severity: totalSeverity,
      timelineTitle: `Agressão (${methodDef.label}${partSuffix}): ${displayName}`,
      timelineCategory: 'crime',
    };
  }

  // action === 'kill'
  const method = KILL_METHODS.find((m) => m.id === killMethod) || KILL_METHODS[0];
  const isMafiaTarget =
    person.role === 'Membro da Organização' || person.role === 'Pai' || person.role === 'Rival';
  const isClose = isDirectRelative || isPartnerRole;

  // Chance real de legítima defesa (sobrevivência da vítima ou morte do jogador em confronto!)
  const selfDefenseBase =
    (method.id === 'veneno' || method.id === 'freios' ? 0.05 : 0.22) +
    (isMafiaTarget ? 0.14 : 0) +
    (person.role === 'Pai' || person.role === 'Irmão' ? 0.08 : 0) -
    playerHealth * 0.0012;
  const selfDefenseChance = Math.max(0.05, Math.min(0.45, selfDefenseBase));
  const triggeredSelfDefense = rng() < selfDefenseChance;

  if (triggeredSelfDefense) {
    const playerDiedSelfDefense = rng() < 0.58;
    if (playerDiedSelfDefense) {
      return {
        actionLabel: method.label,
        dialogue: `“Você achou que ia tirar a minha vida sem reação? Isso foi legítima defesa!”`,
        outcomeText: `${displayName} reagiu rapidamente em legítima defesa e você morreu no local.`,
        tone: 'danger',
        relationDelta: -100,
        trustDelta: -100,
        healthDelta: -100,
        happinessDelta: -100,
        reputationDelta: -10,
        intelligenceDelta: 0,
        loyaltyDelta: 0,
        suspicionDelta: 0,
        cashCost: method.cost,
        killed: false,
        turnedRival: !isDirectRelative,
        retaliationDeathChance: 0,
        diedSelfDefense: true,
        timelineTitle: `Morto em legítima defesa por ${displayName}`,
        timelineCategory: 'crime',
      };
    }
    return {
      actionLabel: method.label,
      dialogue: `“Saia da minha frente antes que eu chame a polícia! Você quase me matou!”`,
      outcomeText: `Sua tentativa contra ${displayName} falhou! A vítima reagiu em legítima defesa, feriu você e acionou a polícia.`,
      tone: 'danger',
      relationDelta: -90,
      trustDelta: -90,
      healthDelta: -Math.round(28 + rng() * 18),
      happinessDelta: -20,
      reputationDelta: -8,
      intelligenceDelta: 0,
      loyaltyDelta: isClose ? -30 : 0,
      suspicionDelta: 30,
      cashCost: method.cost,
      killed: false,
      turnedRival: !isDirectRelative,
      retaliationDeathChance: 0,
      charge: `Tentativa de homicídio (${method.label}) contra ${displayName}`,
      policeCalled: true,
      isHeinous: true,
      nonBailable: true,
      isHomicide: false,
      isAggravated: true,
      timelineTitle: `Tentativa frustrada (${method.label}): ${displayName}`,
      timelineCategory: 'crime',
    };
  }

  const baseRetaliation = profile.killRetaliation * (isMafiaTarget ? 0.55 : 0.25);
  const retaliationRisk = Math.max(
    0.04,
    Math.min(0.4, baseRetaliation + method.retaliationModifier)
  );
  const baseCaught = 0.62 - playerIntelligence / 360 + method.suspicionModifier * 0.014;
  const caughtChance = Math.max(0.2, Math.min(0.92, baseCaught));
  const caught = rng() < caughtChance;
  const suspicionGain = Math.max(18, Math.round(32 + method.suspicionModifier));
  const injuryDmg =
    method.id === 'veneno' || method.id === 'freios'
      ? Math.round(rng() * 3)
      : Math.round(6 + rng() * 12);

  return {
    actionLabel: method.label,
    dialogue:
      person.role === 'Mãe'
        ? '“Meu filho... que Deus te perdoe pelo que você fez comigo...”'
        : person.role === 'Pai'
          ? '“O próprio filho... eu não acredito no monstro que eu criei...”'
          : isPartnerRole
            ? '“Amor... por quê? Eu confiei em você até o fim...”'
            : person.role === 'Irmão'
              ? isFemale
                ? '“Irmão... você fez isso com a sua própria irmã...”'
                : '“Irmão... a gente cresceu junto... por quê...”'
              : person.role === 'Avó' || person.role === 'Avô'
                ? '“Meu neto... que Deus tenha piedade da sua alma...”'
                : person.role === 'Filho(a)'
                  ? '“Pai... eu só queria que você ficasse comigo...”'
                  : pickLine(profile.killLastWords),
    outcomeText: caught
      ? `${displayName} foi ${method.pastTenseVerb}. A polícia foi acionada imediatamente e abriu inquérito por crime hediondo inafiançável.`
      : `${displayName} foi ${method.pastTenseVerb}. As ruas comentaram o crime e a polícia abriu investigação.`,
    tone: 'danger',
    relationDelta: -100,
    trustDelta: -100,
    healthDelta: -injuryDmg,
    happinessDelta: isClose ? -22 : -10,
    reputationDelta: isMafiaTarget ? 8 : isClose ? -12 : 3,
    intelligenceDelta: method.scaleStat === 'inteligencia' ? 1 : 0,
    loyaltyDelta: person.role === 'Pai' || person.role === 'Mãe' || person.role === 'Membro da Organização' ? -25 : 0,
    suspicionDelta: suspicionGain,
    cashCost: method.cost,
    killed: true,
    turnedRival: false,
    retaliationDeathChance: retaliationRisk,
    charge: caught ? `Homicídio doloso (${method.label}) de ${displayName}` : undefined,
    policeCalled: caught,
    isHeinous: true,
    nonBailable: true,
    isHomicide: true,
    isAggravated: isClose || method.id === 'facadas' || method.id === 'afogamento' || method.id === 'veneno',
    timelineTitle: `Execução (${method.label}): ${displayName}`,
    timelineCategory: 'crime',
  };
}

// ============================================================================
// História das Máfias: chegada ao Brasil e raízes na cidade do jogador
// ============================================================================

export interface OrganizationHistoryLore {
  headline: string;
  arrivalBrazil: string;
  cityRoots: string;
  currentEra: string;
}

export function getOrganizationHistory(
  org: Organization,
  birthCity: string
): OrganizationHistoryLore {
  const city = birthCity || 'Valdoro';

  if (org.id === 'belladonna') {
    const familyLabel = org.name || 'Cosa Nostra';
    return {
      headline: `A Travessia da ${familyLabel} — Da Sicília a ${city}`,
      arrivalBrazil:
        `A ${familyLabel} trouxe suas raízes de Palermo e do sul da Sicília há gerações, erguendo importadoras de azeite, cantinas familiares e salões fechados para consolidar seu código rigoroso de silêncio e lealdade.`,
      cityRoots: `Em ${city}, a ${familyLabel} fincou suas bases nos bairros tradicionais e antigos casarões comerciais, construindo uma rede discreta de proteção, mediação de conflitos e controle sobre mesas de jogo e imóveis históricos.`,
      currentEra:
        `Sob a liderança de ${org.leader}, a família preserva rituais antigos de honra, tributos fixos e influência silenciosa sobre o comércio tradicional.`,
    };
  }

  if (org.id === 'ndrangheta' || org.id === 'volkov') {
    return {
      headline: `Os Laços de Sangue da ${org.name} — Da Calábria a ${city}`,
      arrivalBrazil:
        `Originária das montanhas da Calábria, a ${org.name} expandiu suas células portuárias através de laços familiares inquebráveis, combinando disciplina de ferro com domínio absoluto sobre rotas marítimas e galpões logísticos.`,
      cityRoots: `Em ${city}, os clãs calabreses da ${org.name} assumiram o controle de armazéns, transportadoras de carga pesada e terminais portuários, operando com estrutura fechada quase impenetrável à investigação externa.`,
      currentEra:
        `Comandada por ${org.leader}, a Família privilegia contratos portuários milionários, contrabando articulado e retaliação implacável contra traidores.`,
    };
  }

  if (org.id === 'camorra' || org.id === 'mikush') {
    return {
      headline: `A Rede Napolitana da ${org.name} — De Nápoles a ${city}`,
      arrivalBrazil:
        `Vinda das vielas comerciais e portos de Nápoles, a ${org.name} consolidou-se pela agilidade empresarial, combinando casas noturnas sofisticadas, finanças paralelas e investimentos imobiliários de fachada.`,
      cityRoots: `Em ${city}, a ${org.name} infiltrou-se no eixo financeiro, em clubes exclusivos e empresas de serviços, trocando confrontos barulhentos por lavagem de capitais e alianças estratégicas.`,
      currentEra:
        `Guiada por ${org.leader}, a Família domina a engenharia financeira clandestina, o circuito noturno de luxo e contratos comerciais de alto valor.`,
    };
  }

  return {
    headline: `A Ascensão da ${org.name} em ${city}`,
    arrivalBrazil:
      `Fundada sob o código tradicional das famílias italianas em ${city}, esta Família rompeu o monopólio das casas antigas e impôs uma nova ordem nas ruas da cidade.`,
    cityRoots: `Nascida nos bastidores de ${city}, a ${org.name} cresceu unindo negócios de fachada, alianças estratégicas e domínio direto de bairros-chave.`,
    currentEra: `Hoje, sob o comando de ${org.leader}, a Família disputa palmo a palmo o controle econômico e territorial contra as casas históricas.`,
  };
}
