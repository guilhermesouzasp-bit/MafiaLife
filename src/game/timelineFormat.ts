const ATTR_LOSS_PAREN_RE =
  /\s*\((?:[^()]*?-\d+\s*(?:Saúde|Saude|Felicidade|Inteligência|Inteligencia|Reputação|Reputacao|Rep|Int|Lealdade|Força|Forca)[^()]*?)\)/gi;

const ATTR_LOSS_TOKEN_RE =
  /-\d+\s*(?:Saúde|Saude|Felicidade|Inteligência|Inteligencia|Reputação|Reputacao|Rep|Int|Lealdade|Força|Forca)\b/i;

const ATTR_LOSS_INLINE_RE =
  /(?:,\s*|\s+·\s+|\s+-\s*)?-\d+\s*(?:de\s+)?(?:Saúde|Saude|Felicidade|Inteligência|Inteligencia|Reputação|Reputacao|Rep|Int|Lealdade|Força|Forca)\b/gi;

const MAX_FAMILY_REP_RE =
  /\s*(?:·\s*)?Reputação máxima com [^·.()]+(?:\(\d+\/100\))?/gi;

const FAMILY_REP_DENOM_RE =
  /(\+\d+\s+Reputação com [^·.()]+?)\s*\(\d+\/100\)/gi;

const TRIBUTE_LEGACY_RE = /30%\s+para\s+[^:()·]+(?=:)/gi;

const REP_FRACTION_RE =
  /(\d+)\/100(?=\s+de\s+reputação)/gi;

/**
 * Remove idade de personagem de textos exibidos, incluindo registros antigos
 * gravados no save (ex.: "Aos 40 anos, você faleceu", "Aniversário de 17 Anos",
 * "Maioridade (18 anos)"). Duração de pena e tempo de uso não são idade e ficam.
 */
export function stripCharacterAgeFromText(text: string): string {
  if (!text) return text;
  return text
    .replace(/Aniversário de \d+ Anos/gi, 'Aniversário')
    .replace(/\bAos \d+ anos,\s*/gi, '')
    .replace(/\bfaleceu aos \d+ anos/gi, 'faleceu')
    .replace(/\bterminou aos \d+ anos/gi, 'terminou')
    .replace(/\bcompletou \d+ anos/gi, 'fez aniversário')
    .replace(/\bcompletar \d+ anos/gi, 'atingir a maioridade')
    .replace(/\s*\(\d+ anos?\)/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,;!?])/g, '$1')
    .trim()
    .replace(/^[a-zà-ÿ]/, (letter) => letter.toUpperCase());
}

/**
 * Remove perdas numéricas de atributos (ex.: "-18 Reputação", "(-14 Saúde)")
 * e avisos desnecessários de reputação máxima com a Família de descrições
 * exibidas na Linha do Tempo, preservando dinheiro e suspeita.
 */
export function stripAttributeLossesFromTimeline(text: string): string {
  if (!text) return text;
  let out = stripCharacterAgeFromText(text).replace(ATTR_LOSS_PAREN_RE, (match) => {
    const inner = match.slice(1, -1);
    const parts = inner
      .split(/\s*(?:,|·|;)\s*/)
      .map((p) => p.trim())
      .filter((p) => p && !ATTR_LOSS_TOKEN_RE.test(p));
    return parts.length > 0 ? ` (${parts.join(', ')})` : '';
  });
  out = out.replace(ATTR_LOSS_INLINE_RE, '');
  out = out.replace(
    /(?:,\s*|\s+·\s+|\s+-\s*)?(?:Saúde|Saude|Felicidade|Inteligência|Inteligencia|Reputação|Reputacao|Lealdade|Força|Forca)\s*-\d+\b/gi,
    ''
  );
  out = out.replace(TRIBUTE_LEGACY_RE, '30% Tributo');
  out = out.replace(MAX_FAMILY_REP_RE, '');
  out = out.replace(FAMILY_REP_DENOM_RE, '$1');
  out = out.replace(REP_FRACTION_RE, '$1');
  out = out
    .replace(/\(\s*\)/g, '')
    .replace(/\s*·\s*(?=[.,;!?]|$)/g, '')
    .replace(/^\s*·\s*/g, '')
    .replace(/·\s*·+/g, '·')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,;!?])/g, '$1')
    .replace(/\.{2,}/g, '.')
    .trim();
  return out;
}

/**
 * Remove apenas tokens negativos de atributos do campo `impact` da Linha do Tempo,
 * mantendo valores monetários (+$, -$), ganhos positivos e suspeita policial.
 */
export function sanitizeTimelineImpact(impact?: string): string | undefined {
  if (!impact) return impact;
  const parts = impact
    .split(/\s*·\s*/)
    .map((p) => p.trim())
    .filter((p) => p && !ATTR_LOSS_TOKEN_RE.test(p));
  return parts.length > 0 ? parts.join(' · ') : undefined;
}

export interface TimelineValuePart {
  kind: 'money' | 'tribute' | 'reputation';
  text: string;
}

const TIMELINE_VALUE_RE =
  /\(\s*30%\s+Tributo\s*:\s*(-\$\d+(?:\.\d{3})*)\s*\)|30%\s+Tributo\s*:\s*(-\$\d+(?:\.\d{3})*)|\(\s*([+-]\$\d+(?:\.\d{3})*(?:\s+(?:líquidos?|brutos?))?)\s*\)|([+-]\$\d+(?:\.\d{3})*(?:\s+(?:líquidos?|brutos?))?)|([+-]\d+)\s+Reputação\b/g;

/**
 * Separa os valores de uma entrada da linha do tempo do texto narrativo:
 * valor em dinheiro, "30% Tributo" e "+N Reputação" (qualquer valor) saem
 * dos parênteses e vão para a linha de valores, um ao lado do outro.
 * Normaliza também registros antigos gravados com parênteses.
 */
export function parseTimelineValues(description: string): {
  text: string;
  values: TimelineValuePart[];
} {
  if (!description) return { text: description, values: [] };
  const values: TimelineValuePart[] = [];
  const text = description
    .replace(TIMELINE_VALUE_RE, (_match, tributeParen, tributePlain, moneyParen, moneyPlain, reputation) => {
      if (tributeParen || tributePlain) {
        values.push({ kind: 'tribute', text: `30% Tributo: ${tributeParen || tributePlain}` });
      } else if (moneyParen || moneyPlain) {
        values.push({ kind: 'money', text: moneyParen || moneyPlain });
      } else if (reputation) {
        values.push({ kind: 'reputation', text: `${reputation} Reputação` });
      }
      return ' ';
    })
    .replace(/\s*·\s*(?=[.,;!?]|$)/g, '')
    .replace(/^\s*·\s*/g, '')
    .replace(/·\s*·+/g, '·')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,;!?])/g, '$1')
    .replace(/\.{2,}/g, '.')
    .trim();
  return { text, values };
}

export interface TimelineTextPart {
  text: string;
  tone?: 'gain' | 'loss' | 'reputation';
}

const TIMELINE_INLINE_VALUE_RE =
  /((?:vendido por|recebeu|ganhou|lucrou|embolsou|prêmio de|recompensa de|rendeu|lucro de)\s+\$\d+(?:\.\d{3})*)|((?:pagou|gastou|custou|perdeu|multa de|prejuízo de|custo de|despesa de)\s+\$\d+(?:\.\d{3})*)|([+-]\$\d+(?:\.\d{3})*)|(\+\d+\s+Reputação\b|Reputação\s*\+\d+)|(-\d+\s+Reputação\b|Reputação\s*-\d+)|([+-]\d+\s+(?:Saúde|Felicidade|Inteligência|Força|Carisma|Respeito|Confiança)\b)/gi;

/**
 * Separa valores que restaram no texto narrativo da linha do tempo para
 * colorir na tela: ganho em verde, perda em vermelho e ganho de reputação
 * em dourado. Inclui valores sem sinal quando o verbo indica ganho ou perda
 * (ex.: "Vendido por $5.000", "pagou $1.000").
 */
export function splitTimelineTextByValue(text: string): TimelineTextPart[] {
  if (!text) return [];
  const parts: TimelineTextPart[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(TIMELINE_INLINE_VALUE_RE)) {
    const index = match.index ?? 0;
    if (index > lastIndex) parts.push({ text: text.slice(lastIndex, index) });
    const [whole, contextualGain, contextualLoss, signedMoney, reputationGain, reputationLoss, attribute] =
      match;
    let tone: TimelineTextPart['tone'];
    if (contextualGain || reputationGain) tone = reputationGain ? 'reputation' : 'gain';
    else if (contextualLoss || reputationLoss) tone = 'loss';
    else if (signedMoney) tone = signedMoney.startsWith('-') ? 'loss' : 'gain';
    else if (attribute) tone = attribute.startsWith('-') ? 'loss' : 'gain';
    parts.push({ text: whole, tone });
    lastIndex = index + whole.length;
  }
  if (lastIndex < text.length) parts.push({ text: text.slice(lastIndex) });
  return parts.length > 0 ? parts : [{ text }];
}
