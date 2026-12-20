import { RelationshipRole } from './types';

export type SchoolStage =
  | 'Ensino Infantil'
  | 'Ensino Fundamental I'
  | 'Ensino Fundamental II'
  | 'Ensino Médio';

/**
 * Retorna a etapa escolar exata conforme a idade:
 * - 1 a 5 anos: Ensino Infantil
 * - 6 a 11 anos: Ensino Fundamental I
 * - 12 a 15 anos: Ensino Fundamental II
 * - 16 a 18 anos: Ensino Médio
 */
export function getSchoolStageForAge(age: number): SchoolStage {
  if (age <= 5) return 'Ensino Infantil';
  if (age <= 11) return 'Ensino Fundamental I';
  if (age <= 15) return 'Ensino Fundamental II';
  return 'Ensino Médio';
}

export interface SchoolPeriodInfo {
  stageLabel: string;
  periodLabel: string;
  summary: string;
  inSchool: boolean;
}

/**
 * Retorna o período escolar detalhado do personagem conforme idade e ensino superior.
 */
export function getSchoolPeriodInfo(
  age: number,
  enrolledCourseName?: string | null,
  completedDegreesCount = 0
): SchoolPeriodInfo {
  if (age < 4) {
    return {
      stageLabel: 'Primeira Infância',
      periodLabel: 'Pré-escola / Creche',
      summary: 'Fase inicial de descobertas em casa e creche.',
      inSchool: true,
    };
  }
  if (age <= 5) {
    const year = age - 3;
    return {
      stageLabel: 'Ensino Infantil',
      periodLabel: `Jardim ${year} (${age} anos)`,
      summary: 'Alfabetização inicial, convivência e coordenação.',
      inSchool: true,
    };
  }
  if (age <= 10) {
    const grade = age - 5;
    return {
      stageLabel: 'Ensino Fundamental I',
      periodLabel: `${grade}º Ano do Fundamental`,
      summary: 'Leitura, matemática básica e construção da disciplina escolar.',
      inSchool: true,
    };
  }
  if (age <= 14) {
    const grade = age - 5;
    return {
      stageLabel: 'Ensino Fundamental II',
      periodLabel: `${grade}º Ano do Fundamental`,
      summary: 'Disciplinas avançadas, trabalhos em grupo e consolidação intelectual.',
      inSchool: true,
    };
  }
  if (age <= 17) {
    const grade = age - 14;
    return {
      stageLabel: 'Ensino Médio',
      periodLabel: `${grade}º Ano do Ensino Médio`,
      summary: 'Preparação para a vida adulta e ingresso na universidade.',
      inSchool: true,
    };
  }
  if (enrolledCourseName) {
    return {
      stageLabel: 'Ensino Superior',
      periodLabel: `Cursando ${enrolledCourseName}`,
      summary: 'Graduação universitária em andamento.',
      inSchool: true,
    };
  }
  if (completedDegreesCount > 0) {
    return {
      stageLabel: 'Ensino Superior Concluído',
      periodLabel: `${completedDegreesCount} ${completedDegreesCount === 1 ? 'Graduação' : 'Graduações'}`,
      summary: 'Formação acadêmica concluída; pode cursar novas graduações.',
      inSchool: false,
    };
  }
  return {
    stageLabel: 'Ensino Médio Concluído',
    periodLabel: 'Apto para Universidade',
    summary: 'Escolaridade básica concluída. Matricule-se em um curso superior.',
    inSchool: false,
  };
}

const FEMININE_PERSONALITY_MAP: Record<string, string> = {
  Ambicioso: 'Ambiciosa',
  Leal: 'Leal',
  Calculista: 'Calculista',
  Impulsivo: 'Impulsiva',
  Prudente: 'Prudente',
  Carismático: 'Carismática',
  Desconfiado: 'Desconfiada',
  Generoso: 'Generosa',
  Vingativo: 'Vingativa',
  Pragmático: 'Pragmática',
};

/**
 * Concorda o adjetivo de personalidade com o gênero do personagem.
 */
export function formatPersonalityForGender(personality: string, gender: 'M' | 'F'): string {
  if (!personality) return '';
  if (gender !== 'F') return personality;
  if (FEMININE_PERSONALITY_MAP[personality]) {
    return FEMININE_PERSONALITY_MAP[personality];
  }
  if (personality.endsWith('o')) {
    return `${personality.slice(0, -1)}a`;
  }
  return personality;
}

/**
 * Concorda o papel/vínculo do relacionamento com o gênero do personagem.
 */
export function formatRoleForGender(role: RelationshipRole, gender: 'M' | 'F'): string {
  if (role === 'Amigo(a)') return gender === 'F' ? 'Amiga' : 'Amigo';
  if (role === 'Filho(a)') return gender === 'F' ? 'Filha' : 'Filho';
  if (role === 'Irmão') return gender === 'F' ? 'Irmã' : 'Irmão';
  if (role === 'Avô') return 'Avô';
  if (role === 'Avó') return 'Avó';
  if (role === 'Aliado') return gender === 'F' ? 'Aliada' : 'Aliado';
  if (role === 'Namorada') return gender === 'F' ? 'Namorada' : 'Namorado';
  if (role === 'Esposa') return gender === 'F' ? 'Esposa' : 'Marido';
  if (role === 'Membro da Organização') return 'Integrante da Família';
  return role;
}

/**
 * Retorna o rótulo de parentesco entre parênteses (pai, mãe, irmão, irmã, vovô, vovó, filho, filha, marido, esposa)
 * para qualquer parente direto ou cônjuge; retorna null para não-parentes.
 */
export function getRelativeKinshipTag(role: RelationshipRole, gender: 'M' | 'F'): string | null {
  switch (role) {
    case 'Pai':
      return 'pai';
    case 'Mãe':
      return 'mãe';
    case 'Avô':
      return 'vovô';
    case 'Avó':
      return 'vovó';
    case 'Irmão':
      return gender === 'F' ? 'irmã' : 'irmão';
    case 'Filho(a)':
      return gender === 'F' ? 'filha' : 'filho';
    case 'Esposa':
      return gender === 'F' ? 'esposa' : 'marido';
    default:
      return null;
  }
}

/**
 * Formata o nome de um parente anexando sempre o vínculo entre parênteses no final,
 * por exemplo: "Marco Bellini (pai)", "Lucia Bellini (mãe)", "Antonio Bellini (vovô)".
 */
export function formatRelativeName(person: {
  name: string;
  role: RelationshipRole;
  gender: 'M' | 'F';
}): string {
  const tag = getRelativeKinshipTag(person.role, person.gender);
  if (!tag) return person.name;
  const suffix = `(${tag})`;
  if (person.name.toLowerCase().endsWith(suffix)) {
    return person.name;
  }
  return `${person.name} ${suffix}`;
}

export function getGenderedPronoun(gender: 'M' | 'F'): {
  subject: string;
  object: string;
  article: string;
  possessive: string;
  partner: string;
} {
  if (gender === 'F') {
    return {
      subject: 'ela',
      object: 'a',
      article: 'a',
      possessive: 'sua',
      partner: 'parceira',
    };
  }
  return {
    subject: 'ele',
    object: 'o',
    article: 'o',
    possessive: 'seu',
    partner: 'parceiro',
  };
}

/**
 * Concorda o estado vital (Vivo/Viva, Falecido/Falecida) com o gênero do personagem.
 */
export function formatLifeStatus(alive: boolean, gender: 'M' | 'F'): string {
  if (alive) return gender === 'F' ? 'Viva' : 'Vivo';
  return gender === 'F' ? 'Falecida' : 'Falecido';
}

/**
 * Concorda o rótulo de confiança com o gênero do personagem.
 */
export function formatTrustLabel(trust: number, gender: 'M' | 'F'): string {
  if (trust >= 80) return 'Confiança Plena';
  if (trust >= 50) return 'Confiável';
  return gender === 'F' ? 'Desconfiada' : 'Desconfiado';
}

/**
 * Retorna a contração adequada ("da", "do", "dos") para o nome da organização.
 */
export function formatOrgPreposition(orgName: string): string {
  const trimmed = (orgName || '').trim();
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('sindicato ') || lower.startsWith('cartel ') || lower.startsWith('clã ')) {
    return `do ${trimmed}`;
  }
  if (lower.startsWith('lo ')) {
    return `dos ${trimmed}`;
  }
  return `da ${trimmed}`;
}

/**
 * Formata a descrição de afiliação respeitando concordância de gênero e artigo.
 */
export function formatOrgAffiliation(orgName: string, mafiaRank?: string): string {
  const prep = formatOrgPreposition(orgName);
  return `Integrante ${prep}${mafiaRank ? ` (${mafiaRank})` : ''}`;
}
