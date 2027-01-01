import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, Gavel, Scale } from 'lucide-react';
import { DEFAULT_AVATAR } from '../game/constants';
import { playGavelStrike, playUiClick } from '../game/sound';
import { AvatarConfig } from '../game/types';
import { AvatarPortrait } from './AvatarPortrait';

export interface CourtroomTrialCutsceneData {
  judgeName: string;
  charge: string;
  /** Todas as acusações julgadas juntas; ausente em dados antigos. */
  charges?: string[];
  lawyerName: string;
  acquitted: boolean;
  sentencedLife: boolean;
  assetsConfiscated: boolean;
  verdictMessage: string;
  penaltyLabel: string;
  bailGranted?: boolean;
  bailAmount?: number;
  /** Crime repetido de condenação anterior. */
  recidivistSameCrime?: string | null;
  /** Crime ligado à máfia. */
  organizedCrime?: boolean;
  plea?: 'innocent' | 'guilty';
  /** Pedido de liberdade condicional: o juiz concede ou nega na mesma cena. */
  parole?: {
    granted: boolean;
  };
}

interface CourtroomCutsceneModalProps {
  data: CourtroomTrialCutsceneData;
  onFinish: () => void;
}

const JUDGE_AVATAR: AvatarConfig = {
  ...DEFAULT_AVATAR,
  gender: 'M',
  faceShape: 'quadrado',
  earShape: 'natural',
  skinTone: '#E2B493',
  eyeColor: '#3B2F2F',
  eyeShape: 'focado',
  eyebrowStyle: 'espessa',
  noseShape: 'classico',
  mouthShape: 'firme',
  hairStyle: 'classico',
  hairColor: '#9CA3AF',
  facialHair: 'bigode',
  facialMark: 'nenhuma',
  outfit: 'terno',
  accessory: 'oculos',
  bgTone: '#181410',
};

/** Falas do juiz: linguagem de tribunal da vida real, sem mencionar rodadas, painel ou mecânica. */
export function buildCourtroomLines(data: CourtroomTrialCutsceneData): string[] {
  if (data.parole) {
    return data.parole.granted
      ? [
          'Silêncio no plenário. Declaro encerrada a audiência do pedido de liberdade condicional.',
          `Após analisar a conduta do sentenciado durante o cumprimento da pena e a sustentação apresentada por ${data.lawyerName}, este tribunal entende preenchidos os requisitos para a progressão.`,
          'Diante do exposto, CONCEDO a liberdade condicional. O sentenciado deixará o presídio e cumprirá o restante da pena em liberdade, sob as condições fixadas por este tribunal.',
        ]
      : [
          'Silêncio no plenário. Declaro encerrada a audiência do pedido de liberdade condicional.',
          `Após analisar a conduta do sentenciado durante o cumprimento da pena e a sustentação apresentada por ${data.lawyerName}, este tribunal entende que ainda não estão preenchidos os requisitos para a progressão.`,
          'Diante do exposto, NEGO a liberdade condicional neste momento. O sentenciado permanecerá cumprindo a pena no presídio.',
        ];
  }
  const chargeNames = data.charges && data.charges.length > 0 ? data.charges : [data.charge];
  const chargeList =
    chargeNames.length <= 1
      ? chargeNames[0]
      : `${chargeNames.slice(0, -1).join('; ')} e ${chargeNames[chargeNames.length - 1]}`;
  const opening =
    chargeNames.length > 1
      ? `Silêncio no plenário. Declaro encerrado o julgamento referente às acusações de ${chargeList}.`
      : `Silêncio no plenário. Declaro encerrado o julgamento referente à acusação de ${chargeList}.`;
  if (data.acquitted) {
    return [
      opening,
      `Questionado formalmente, o réu declara-se ${data.plea === 'guilty' ? 'CULPADO' : 'INOCENTE'} perante este juízo.`,
      `Após analisar os autos e a sustentação apresentada por ${data.lawyerName}, este tribunal entende não haver provas suficientes para condenação.`,
      `Diante do exposto, declaro o réu ABSOLVIDO de todas as acusações. O processo está arquivado.`,
    ];
  }
  const baseSentence = data.sentencedLife
    ? chargeNames.length > 1
      ? `Considerando a extrema gravidade dos fatos e as provas reunidas nos autos pelo conjunto das acusações de ${chargeList}, condeno o réu à PRISÃO PERPÉTUA.`
      : `Considerando a extrema gravidade dos fatos e as provas reunidas nos autos, condeno o réu à PRISÃO PERPÉTUA.`
    : chargeNames.length > 1
    ? `Diante das provas apresentadas contra a defesa de ${data.lawyerName}, condeno o réu, pelo conjunto das acusações de ${chargeList}, à pena de ${data.penaltyLabel} em regime fechado.`
    : `Diante das provas apresentadas contra a defesa de ${data.lawyerName}, condeno o réu à pena de ${data.penaltyLabel} em regime fechado.`;
  // Adendo formal: reincidência no mesmo crime e ligação com a máfia pesam
  // contra o réu na palavra do juiz.
  const recidivismAddendum =
    data.recidivistSameCrime && data.organizedCrime
      ? `Registro, ainda, que o réu é reincidente no mesmo crime, ${data.recidivistSameCrime}, e que os fatos guardam ligação com a máfia, circunstâncias que pesam contra o réu e afastam qualquer benevolência deste tribunal.`
      : data.recidivistSameCrime
      ? `Registro, ainda, que o réu é reincidente no mesmo crime, ${data.recidivistSameCrime}, circunstância que pesa contra o réu e afasta qualquer benevolência deste tribunal.`
      : data.organizedCrime && !data.assetsConfiscated
      ? `Registro, ainda, que os fatos guardam ligação com a máfia, circunstância que pesa contra o réu e afasta qualquer benevolência deste tribunal.`
      : null;
  const withAddendum = (lines: string[]) =>
    recidivismAddendum ? [lines[0], lines[1], recidivismAddendum, ...lines.slice(2)] : lines;
  if (data.bailGranted) {
    const formattedBail = `$${Math.round(Math.max(0, data.bailAmount || 0)).toLocaleString('pt-BR')}`;
    return withAddendum([
      opening,
      `Questionado formalmente, o réu declara-se ${data.plea === 'guilty' ? 'CULPADO' : 'INOCENTE'} perante este juízo.`,
      baseSentence,
      chargeNames.length > 1
        ? `Contudo, considerando o conjunto das acusações, concedo ao réu o direito de responder em liberdade mediante fiança total de ${formattedBail}, a ser recolhida no prazo fixado por este tribunal. Não recolhida a fiança, a pena será cumprida integralmente.`
        : `Contudo, considerando o tipo do crime, concedo ao réu o direito de responder em liberdade mediante fiança de ${formattedBail}, a ser recolhida no prazo fixado por este tribunal. Não recolhida a fiança, a pena será cumprida integralmente.`,
    ]);
  }
  if (data.assetsConfiscated) {
    return withAddendum([
      opening,
      `Questionado formalmente, o réu declara-se ${data.plea === 'guilty' ? 'CULPADO' : 'INOCENTE'} perante este juízo.`,
      baseSentence,
      `Por tratar-se de crime ligado à máfia, determino ainda o confisco imediato dos bens e contas bancárias. Que os guardas conduzam o sentenciado.`,
    ]);
  }
  return withAddendum([
    opening,
    `Questionado formalmente, o réu declara-se ${data.plea === 'guilty' ? 'CULPADO' : 'INOCENTE'} perante este juízo.`,
    baseSentence,
    `Cumpra-se a sentença imediatamente. Os agentes da corte irão escoltar o réu ao presídio estadual.`,
  ]);
}

export const CourtroomCutsceneModal: React.FC<CourtroomCutsceneModalProps> = ({
  data,
  onFinish,
}) => {
  const lines = useMemo(() => buildCourtroomLines(data), [data]);

  const [lineIndex, setLineIndex] = useState(0);
  const [typedCount, setTypedCount] = useState(0);
  const [gavelStrikeKey, setGavelStrikeKey] = useState(1);
  const typingTimerRef = useRef<number | null>(null);

  const currentLine = lines[lineIndex] || '';
  const isTyping = typedCount < currentLine.length;
  const isLastLine = lineIndex >= lines.length - 1;
  const isVerdictLine = data.parole ? lineIndex === 2 : data.acquitted ? lineIndex === 3 : lineIndex === 2;

  // Martelo real só quando o juiz decreta a pena (linha do veredito),
  // nunca no clique em Aceitar Sentença, para não misturar com a cela.
  useEffect(() => {
    if (isVerdictLine) {
      setGavelStrikeKey((k) => k + 1);
      playGavelStrike();
    }
  }, [lineIndex, isVerdictLine]);

  // Letter-by-letter typewriter effect
  useEffect(() => {
    setTypedCount(0);
    if (typingTimerRef.current) window.clearInterval(typingTimerRef.current);
    let idx = 0;
    const total = currentLine.length;
    typingTimerRef.current = window.setInterval(() => {
      idx += 1;
      setTypedCount(idx);
      if (idx >= total && typingTimerRef.current) {
        window.clearInterval(typingTimerRef.current);
        typingTimerRef.current = null;
      }
    }, 24);
    return () => {
      if (typingTimerRef.current) {
        window.clearInterval(typingTimerRef.current);
        typingTimerRef.current = null;
      }
    };
  }, [currentLine]);

  const completeTypingNow = () => {
    if (typingTimerRef.current) {
      window.clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    setTypedCount(currentLine.length);
  };

  const handleAdvance = () => {
    if (isTyping) {
      completeTypingNow();
      return;
    }
    if (!isLastLine) {
      playUiClick();
      setLineIndex((i) => i + 1);
      return;
    }
    onFinish();
  };

  const verdictBadge = !isTyping && isLastLine
    ? data.parole
      ? data.parole.granted
        ? 'Liberdade Condicional'
        : 'Condicional Negada'
      : data.acquitted
      ? 'Absolvido'
      : data.bailGranted
      ? 'Fiança Concedida'
      : data.sentencedLife
      ? 'Prisão Perpétua'
      : `Pena: ${data.penaltyLabel}`
    : null;

  const content = (
    <div
      data-testid="courtroom-cutscene-modal"
      role="dialog"
      aria-modal="true"
      aria-label={data.parole ? 'Audiência de Liberdade Condicional' : 'Julgamento no Tribunal'}
      className="animate-backdrop-in fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 bg-black/92 backdrop-blur-sm"
    >
      <div className="animate-modal-pop relative w-full max-w-[460px] rounded-2xl border border-[#D4AF37]/45 overflow-hidden shadow-2xl bg-[#0D0A09] flex flex-col">
        {/* Courtroom First-Person Scene facing the Judge */}
        <div className="relative h-[300px] sm:h-[330px] w-full overflow-hidden flex flex-col items-center justify-end bg-[radial-gradient(ellipse_at_50%_22%,rgba(212,175,55,0.22),rgba(42,26,18,0.92)_54%,rgba(10,8,7,0.99)_100%)]">
          {/* Wood-paneled background columns */}
          <div className="pointer-events-none absolute inset-0 flex justify-between px-4 opacity-38">
            <div className="w-7 h-full bg-gradient-to-r from-[#1A100C] via-[#3A2419] to-[#120B08] border-x border-[#D4AF37]/15" />
            <div className="w-7 h-full bg-gradient-to-r from-[#1A100C] via-[#3A2419] to-[#120B08] border-x border-[#D4AF37]/15" />
          </div>

          {/* Wall wainscoting behind the bench */}
          <div className="pointer-events-none absolute inset-x-0 bottom-16 h-24 border-t border-[#D4AF37]/15 bg-gradient-to-b from-[#23150E]/40 to-[#140B07]/75" />

          {/* Horizontal molding & courtroom emblem */}
          <div className="pointer-events-none absolute top-3.5 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 opacity-90">
            <div className="w-10 h-10 rounded-full border border-[#D4AF37]/55 bg-[#1B130E]/92 flex items-center justify-center shadow-lg">
              <Scale className="w-5 h-5 text-[#D4AF37]" />
            </div>
          </div>

          {/* Warm overhead light beam */}
          <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-60 h-60 bg-[radial-gradient(circle_at_50%_0%,rgba(255,222,140,0.26),transparent_70%)]" />

          {/* Judge seated behind the bench (transparent background blends directly into courtroom light) */}
          <div className="relative z-10 flex flex-col items-center -mb-6 drop-shadow-[0_12px_22px_rgba(0,0,0,0.72)]">
            <AvatarPortrait
              avatar={JUDGE_AVATAR}
              age={62}
              gender="M"
              happiness={data.parole ? (data.parole.granted ? 58 : 28) : data.acquitted ? 58 : 28}
              size={168}
              transparentBg
            />
          </div>

          {/* Elevated Mahogany Judge Bench */}
          <div className="relative z-20 w-full h-[68px] bg-gradient-to-b from-[#5E3723] via-[#3A2115] to-[#1D100A] border-t-2 border-[#D4AF37]/60 shadow-[0_-14px_26px_rgba(0,0,0,0.72)] flex items-center justify-between px-5">
            {/* Brass molding line inside bench */}
            <div className="pointer-events-none absolute inset-x-3 top-2 bottom-2 rounded border border-[#D4AF37]/15" />

            {/* Nameplate */}
            <div className="relative px-2.5 py-1 rounded border border-[#D4AF37]/55 bg-[#1B130D] text-[9px] font-display font-bold tracking-wider uppercase text-[#F3D878] shadow">
              {data.judgeName}
            </div>

            {/* Animated Wooden Gavel + Sounding Block */}
            <div className="relative flex flex-col items-center">
              <div
                key={gavelStrikeKey}
                className="animate-gavel-strike origin-bottom-right"
              >
                <Gavel className="w-8 h-8 text-[#D4AF37] drop-shadow-[0_3px_6px_rgba(0,0,0,0.75)]" />
              </div>
              <div className="w-10 h-1.5 rounded-sm bg-[#24130C] border border-[#D4AF37]/35 -mt-1" />
            </div>
          </div>

          {/* Verdict stamp badge once sentence finishes typing */}
          {verdictBadge && (
            <div
              data-testid="courtroom-verdict-badge"
              className={`animate-modal-pop absolute top-20 right-4 z-30 px-3 py-1 rounded-md border-2 font-display text-xs font-black uppercase tracking-wider rotate-[-6deg] shadow-xl whitespace-nowrap ${
                data.parole
                  ? data.parole.granted
                    ? 'border-emerald-400 bg-emerald-950/90 text-emerald-300'
                    : 'border-red-500 bg-red-950/92 text-red-300'
                  : data.acquitted
                  ? 'border-emerald-400 bg-emerald-950/90 text-emerald-300'
                  : data.bailGranted
                  ? 'border-[#D4AF37] bg-[#241E10]/95 text-[#F7DC7F]'
                  : 'border-red-500 bg-red-950/92 text-red-300'
              }`}
            >
              {verdictBadge}
            </div>
          )}
        </div>

        {/* Typewriter Dialogue Box */}
        <button
          type="button"
          data-testid="courtroom-dialogue-box"
          onClick={handleAdvance}
          className="relative w-full text-left bg-[#121013] border-t border-[#D4AF37]/35 p-4 sm:p-5 space-y-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#D4AF37]">
              <Gavel className="w-3.5 h-3.5 shrink-0" />
              <span>{data.judgeName} · Juiz</span>
            </span>
            <span className="font-mono-num text-[10px] text-[#8E8A82]">
              {lineIndex + 1}/{lines.length}
            </span>
          </div>

          <p
            data-testid="courtroom-dialogue-text"
            className="min-h-[68px] text-xs sm:text-sm text-[#F4F1EA] leading-relaxed font-medium"
          >
            {currentLine.slice(0, typedCount)}
            <span
              aria-hidden="true"
              className={`inline-block w-1.5 h-3.5 ml-0.5 align-middle bg-[#D4AF37] ${
                isTyping ? 'animate-cursor-blink' : 'opacity-0'
              }`}
            />
          </p>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
            <span className="text-[10.5px] text-[#9C978E]">
              {isTyping
                ? 'Toque para mostrar tudo'
                : isLastLine
                ? data.parole
                  ? 'Decisão concluída'
                  : 'Sentença concluída'
                : 'Toque para continuar'}
            </span>
            <span
              data-testid="courtroom-action-label"
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                isLastLine && !isTyping
                  ? data.parole
                    ? data.parole.granted
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#991B1B] text-[#F4F1EA]'
                    : data.acquitted
                    ? 'bg-emerald-600 text-white'
                    : data.bailGranted
                    ? 'bg-[#D4AF37] text-[#09090B]'
                    : 'bg-[#991B1B] text-[#F4F1EA]'
                  : 'bg-[#D4AF37] text-[#09090B]'
              }`}
            >
              <span>
                {isTyping
                  ? 'Revelar'
                  : isLastLine
                  ? data.parole
                    ? data.parole.granted
                      ? 'Deixar o Tribunal'
                      : 'Voltar ao Presídio'
                    : data.acquitted
                    ? 'Deixar o Tribunal'
                    : data.bailGranted
                    ? 'Decidir Fiança'
                    : 'Aceitar Sentença'
                  : 'Próxima Fala'}
              </span>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            </span>
          </div>
        </button>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
