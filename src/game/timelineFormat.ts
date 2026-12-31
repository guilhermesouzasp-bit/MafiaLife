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
 * Remove perdas numéricas de atributos (ex.: "-18 Reputação", "(-14 Saúde)")
 * e avisos desnecessários de reputação máxima com a Família de descrições
 * exibidas na Linha do Tempo, preservando dinheiro e suspeita.
 */
export function stripAttributeLossesFromTimeline(text: string): string {
  if (!text) return text;
  let out = text.replace(ATTR_LOSS_PAREN_RE, (match) => {
    const inner = match.slice(1, -1);
    const parts = inner
      .split(/\s*(?:,|·|;)\s*/)
      .map((p) => p.trim())
      .filter((p) => p && !ATTR_LOSS_TOKEN_RE.test(p));
    return parts.length > 0 ? ` (${parts.join(', ')})` : '';
  });
  out = out.replace(ATTR_LOSS_INLINE_RE, '');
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
