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
 * Remove valor bruto de ganho de textos exibidos, incluindo registros
 * antigos do save: só o ganho líquido e o tributo aparecem.
 */
export function stripGrossGainFromText(text: string): string {
  if (!text) return text;
  return text
    .replace(/\s*\(ganho bruto:\s*[+-]?\$[\d.]+(?:\s+brutos?)?\)/gi, '')
    .replace(/\s*\(\s*[+-]\$[\d.]+\s+brutos?\s*\)/gi, '')
    .replace(/\s*[+-]\$[\d.]+\s+brutos?\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,;!?])/g, '$1')
    .trim();
}

/**
 * Remove perdas numéricas de atributos (ex.: "-18 Reputação", "(-14 Saúde)")
 * e avisos desnecessários de reputação máxima com a Família de descrições
 * exibidas na Linha do Tempo, preservando dinheiro e suspeita.
 */
export function stripAttributeLossesFromTimeline(text: string): string {
  if (!text) return text;
  let out = stripGrossGainFromText(stripCharacterAgeFromText(text)).replace(ATTR_LOSS_PAREN_RE, (match) => {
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
  const text = stripGrossGainFromText(description)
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

export type ValueTone =
  | 'moneyGain'
  | 'moneyLoss'
  | 'reputation'
  | 'health'
  | 'happiness'
  | 'intelligence'
  | 'price';

export interface TimelineTextPart {
  text: string;
  tone?: ValueTone;
}

export const VALUE_TONE_CLASS: Record<ValueTone, string> = {
  moneyGain: 'text-emerald-400',
  moneyLoss: 'text-red-400',
  reputation: 'text-[#D4AF37]',
  health: 'text-red-400',
  happiness: 'text-sky-400',
  intelligence: 'text-amber-400',
  price: 'text-emerald-400',
};

const ATTR_TONE: Record<string, ValueTone> = {
  'saúde': 'health', saude: 'health',
  felicidade: 'happiness',
  'inteligência': 'intelligence', inteligencia: 'intelligence',
  'reputação': 'reputation', reputacao: 'reputation', rep: 'reputation',
};
const ATTR_NAMES = 'Saúde|Saude|Felicidade|Inteligência|Inteligencia|Reputação|Reputacao|Rep';
const MONEY = '\\$\\d+(?:\\.\\d{3})*(?:,\\d+)?';
const VALUE_RE = new RegExp(
  [
    // Negação / ganho de terceiro: valor sem cor de perda
    `(?<neg>(?:não|nao)\\s+(?:pagou|perdeu|gastou)\\s+)(?<negMoney>${MONEY})`,
    `(?<thirdGain>(?:dono|dona|comércio|comercio)\\s+pagou\\s+)(?<thirdMoney>${MONEY})`,
    // Atributo: só o valor colorido, rótulo branco
    `(?<attrValue>[+-]\\d+)(?<attrSep>\\s+(?:de\\s+)?)(?<attrName>${ATTR_NAMES})\\b`,
    `(?<attrNameFirst>${ATTR_NAMES})(?<attrSepFirst>\\s*(?:de\\s+)?)(?<attrValueFirst>[+-]\\d+)\\b`,
    // Dinheiro com sinal
    `(?<signedMoney>[+-]${MONEY})`,
    // Dinheiro com verbo de ganho
    `(?<gainVerb>(?:ganhou|recebeu|recebendo|lucrou|embolsou|prêmio de|premio de|recompensa de|vendido por|vendeu por|rendeu|lucro de|herdou|levantou|resgatou|resgatado|depositou|depositado|enviou|enviara)\\s+)(?<gainMoney>${MONEY})`,
    // Dinheiro com verbo de perda realizada
    `(?<lossVerb>(?:pagou|gastou|custou|perdeu|perdidos?|multa de|prejuízo de|prejuizo de|despesa de|sacou|sacado|aplicou|aplicado)\\s+)(?<lossMoney>${MONEY})`,
    // Preço informado: valor verde
    `(?<priceVerb>(?:custa|custo de|preço de|preco de|fiança de|fianca de|honorários de|honorarios de|aluguel de|saldo insuficiente\\s*\\(|adquirido por|comprado por|aceitou pagar|por)\\s*)(?<priceMoney>${MONEY})`,
    // Qualquer outro valor informado é preço
    `(?<bareMoney>${MONEY})`,
  ].join('|'),
  'gi'
);

/**
 * Parser único de valores para notificação temporária e linha do tempo.
 * Só o valor muda de cor: dinheiro ganho verde, perdido vermelho,
 * reputação dourada, saúde vermelha, felicidade azul, inteligência
 * amarela e preço verde. Todo o resto do texto fica branco.
 */
export function splitValueText(text: string): TimelineTextPart[] {
  if (!text) return [];
  const parts: TimelineTextPart[] = [];
  let last = 0;
  for (const m of text.matchAll(VALUE_RE)) {
    const g = m.groups ?? {};
    const idx = m.index ?? 0;
    if (idx > last) parts.push({ text: text.slice(last, idx) });
    if (g.neg) {
      parts.push({ text: g.neg }, { text: g.negMoney });
    } else if (g.thirdGain) {
      parts.push({ text: g.thirdGain }, { text: g.thirdMoney, tone: 'moneyGain' });
    } else if (g.attrValue) {
      parts.push(
        { text: g.attrValue, tone: ATTR_TONE[g.attrName.toLowerCase()] },
        { text: g.attrSep + g.attrName }
      );
    } else if (g.attrNameFirst) {
      parts.push(
        { text: g.attrNameFirst + g.attrSepFirst },
        { text: g.attrValueFirst, tone: ATTR_TONE[g.attrNameFirst.toLowerCase()] }
      );
    } else if (g.signedMoney) {
      parts.push({ text: g.signedMoney, tone: g.signedMoney.startsWith('-') ? 'moneyLoss' : 'moneyGain' });
    } else if (g.gainVerb) {
      parts.push({ text: g.gainVerb }, { text: g.gainMoney, tone: 'moneyGain' });
    } else if (g.lossVerb) {
      parts.push({ text: g.lossVerb }, { text: g.lossMoney, tone: 'moneyLoss' });
    } else if (g.priceVerb) {
      parts.push({ text: g.priceVerb }, { text: g.priceMoney, tone: 'price' });
    } else if (g.bareMoney) {
      parts.push({ text: g.bareMoney, tone: 'price' });
    }
    last = idx + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts.length ? parts : [{ text }];
}

export function splitTimelineTextByValue(text: string): TimelineTextPart[] {
  return splitValueText(text);
}
