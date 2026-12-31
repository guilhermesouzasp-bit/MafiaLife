import { RelationshipPerson } from './types';

/**
 * Sistema de conversa com escolhas: a pessoa fala, o jogador escolhe a
 * resposta nos botões embaixo e a conversa segue por algumas trocas.
 * As falas respeitam quem a pessoa é — tipo, gênero, papel e relação com o
 * jogador. Ninguém menciona rodadas, painel, menu ou qualquer mecânica:
 * é conversa de vida real.
 */

export type ConversationContext = 'romance' | 'friendship' | 'talk' | 'compliment';

export interface ConversationChoice {
  id: string;
  /** Fala do jogador, mostrada no botão de escolha. */
  label: string;
  /** Resposta da pessoa a essa escolha. */
  reply: string;
  relationDelta: number;
  trustDelta: number;
  /** Próxima troca da conversa; ausente na escolha final. */
  next?: ConversationStep;
}

export interface ConversationStep {
  /** Fala atual da pessoa. */
  line: string;
  choices: ConversationChoice[];
}

export interface ConversationScript {
  context: ConversationContext;
  personName: string;
  firstStep: ConversationStep;
  /** Ambientação da cena casual (amizade/romance): onde se conheceram. */
  sceneIntro?: string;
  /** Quem puxou a conversa: a pessoa conhecida ou o jogador. */
  initiator?: 'person' | 'player';
  /** Tema casual da conversa. */
  theme?: string;
  /** Fala de abertura do jogador, quando é ele quem inicia. */
  playerOpeningLine?: string;
}

export interface ConversationOutcome {
  relationDelta: number;
  trustDelta: number;
  closingLine: string;
}

type PersonKind = 'partner' | 'blood' | 'mafia' | 'friend' | 'civil';

const BLOOD_ROLES = new Set(['Pai', 'Mãe', 'Irmão', 'Avô', 'Avó', 'Filho(a)']);
const LEADERSHIP_RANKS = new Set(['Caporegime', 'Subchefe', 'Conselheiro', 'Chefe']);

export function conversationPersonKind(
  person: Pick<RelationshipPerson, 'role' | 'mafiaRank' | 'orgId'>
): PersonKind {
  if (person.role === 'Namorada' || person.role === 'Esposa') return 'partner';
  if (BLOOD_ROLES.has(person.role)) return 'blood';
  if (person.mafiaRank || person.orgId || person.role === 'Membro da Organização') return 'mafia';
  if (person.role === 'Amigo(a)') return 'friend';
  return 'civil';
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

interface LineSet {
  opening: string[];
  warmReply: string[];
  curiousReply: string[];
  distantReply: string[];
  closeWarm: string[];
  closeNeutral: string[];
  closeDistant: string[];
}

function lineSet(
  person: Pick<RelationshipPerson, 'name' | 'gender' | 'role' | 'mafiaRank'>,
  context: ConversationContext
): LineSet {
  const kind = conversationPersonKind(person);
  const nome = firstName(person.name);
  const mulher = person.gender === 'F';
  const cupula = Boolean(person.mafiaRank && LEADERSHIP_RANKS.has(person.mafiaRank));

  if (context === 'compliment') {
    const agradecimento = mulher ? 'Obrigada' : 'Obrigado';
    if (kind === 'partner') {
      return {
        opening: [
          'Oi, amor. Você ficou me olhando assim... o que foi?',
          'Chega mais perto. Adoro quando você vem falar comigo desse jeito.',
        ],
        warmReply: [
          `${agradecimento}, amor. Você sempre sabe me deixar feliz.`,
          'Assim você me conquista de novo. Fica aqui comigo mais um pouco.',
        ],
        curiousReply: [
          'Você reparou mesmo? Conta mais, adoro ouvir isso de você.',
          `${agradecimento}. E você, como está se sentindo hoje?`,
        ],
        distantReply: [
          'Só isso? Achei que você fosse falar mais alguma coisa...',
          'Está bem. Mas eu prefiro quando você fala com o coração.',
        ],
        closeWarm: ['Te amo. Obrigada por me fazer sentir tão bem.', 'Você é o melhor presente da minha vida.'],
        closeNeutral: ['Foi bom ouvir isso. Depois a gente conversa mais.', 'Cuide-se lá fora, amor.'],
        closeDistant: ['Tudo bem... mas não some de mim.', 'Vou ficar esperando você voltar para conversar direito.'],
      };
    }
    if (kind === 'blood') {
      return {
        opening: [
          'Você veio falar comigo? Senta aqui, quero ouvir.',
          'Que bom te ver. O que você queria me dizer?',
        ],
        warmReply: [
          mulher
            ? 'Obrigada. Ouvir isso de você me deixa orgulhosa da nossa família.'
            : 'Obrigado. Ouvir isso de você me deixa orgulhoso da nossa família.',
          'Palavra bonita de quem é de casa vale mais que qualquer presente.',
        ],
        curiousReply: [
          'Você reparou nisso? Família de verdade presta atenção um no outro.',
          `${agradecimento}. E me conta, como você está de verdade?`,
        ],
        distantReply: [
          'Só veio dizer isso e já vai embora? Fica mais um pouco.',
          'Está bem. Mas aparece mais aqui em casa.',
        ],
        closeWarm: ['Isso aí. Família unida ninguém derruba.', 'Aparece mais aqui. A porta está sempre aberta para você.'],
        closeNeutral: ['Está bem. Não some, ouviu?', 'Cuide-se lá fora. E ligue para casa.'],
        closeDistant: ['Um dia você entende o valor da família.', 'Vai com Deus, então.'],
      };
    }
    if (kind === 'mafia') {
      return {
        opening: cupula
          ? [
              'Você pediu para falar comigo. Diga o que tem a dizer.',
              'Estou escutando. Fale com respeito e sem rodeios.',
            ]
          : [
              'E aí. Veio falar comigo? Pode falar.',
              'Boa te ver. O que você tem para me dizer?',
            ],
        warmReply: cupula
          ? [
              'Reconhecimento com respeito é bem-vindo. Continue honrando esta Família.',
              'Boa postura. Quem reconhece o valor dos outros sabe o seu lugar.',
            ]
          : [
              mulher
                ? 'Obrigada. Sou uma mulher da Família e valorizo quem fala com respeito.'
                : 'Obrigado. Respeito entre a nossa gente vale muito.',
              'Palavra firme de um dos nossos sempre é bem recebida.',
            ],
        curiousReply: cupula
          ? [
              'Você observou bem. Atenção aos detalhes mantém um homem vivo.',
              'Interessante. Continue prestando atenção no que importa.',
            ]
          : [
              'Você reparou mesmo? Nossa gente precisa estar sempre atenta.',
              `${agradecimento}. E nas ruas, como andam as coisas?`,
            ],
        distantReply: cupula
          ? [
              'Elogio sem convicção não impressiona ninguém. Pense antes de falar.',
              'Se veio só por obrigação, pode ir. Respeito não se finge.',
            ]
          : [
              'Falou por falar, né? Aqui dentro a gente percebe.',
              'Se não era de verdade, nem precisava dizer.',
            ],
        closeWarm: cupula
          ? ['Muito bem. Pode ir e continue fazendo por merecer.', 'Conversamos o bastante. Honre o nome desta Família.']
          : mulher
            ? ['Fechado. A gente se vê nas ruas.', 'Valeu. Um cuida do outro aqui dentro.']
            : ['Fechado. A gente se vê nas ruas, irmão.', 'Valeu. Um cuida do outro aqui dentro.'],
        closeNeutral: cupula
          ? ['Está dispensado. Não me decepcione.', 'Pode ir. E lembre-se do que foi dito.']
          : ['Beleza. Qualquer coisa, me procura.', 'Falou. Fica esperto lá fora.'],
        closeDistant: cupula
          ? ['Vou lembrar dessa atitude. Pode sair.', 'Saia e pense em como se dirigir a mim.']
          : ['Sei... fica esperto, então.', 'Cada um sabe de si.'],
      };
    }
    if (kind === 'friend') {
      return {
        opening: [
          mulher ? 'E aí! Que bom te ver. O que você queria me dizer?' : 'E aí, meu amigo! Que bom te ver. Fala aí.',
          'Boa te ver! Senta aqui e me conta.',
        ],
        warmReply: [
          mulher
            ? 'Obrigada! Amiga de verdade sabe levantar o astral da gente.'
            : 'Obrigado! Amigo de verdade sabe levantar o astral da gente.',
          'Aí sim. É por isso que a nossa amizade vale tanto.',
        ],
        curiousReply: [
          'Você reparou? Conta mais, quero ouvir.',
          `${agradecimento}. E você, como anda a vida?`,
        ],
        distantReply: [
          'Só isso? Achei que a conversa fosse render mais.',
          'Beleza. Quando quiser conversar de verdade, me chama.',
        ],
        closeWarm: ['Valeu demais. A gente marca alguma coisa essa semana.', 'Amizade assim não tem preço. Até logo.'],
        closeNeutral: ['Foi bom conversar. A gente se fala.', 'Até mais, se cuida.'],
        closeDistant: ['Beleza... se cuida.', 'Falou, então.'],
      };
    }
    return {
      opening: [
        `Oi, eu sou ${nome}. Posso ajudar em alguma coisa?`,
        'Boa tarde. Você queria falar comigo?',
      ],
      warmReply: [
        mulher
          ? 'Obrigada pela gentileza. É raro ouvir uma palavra bonita assim.'
          : 'Obrigado pela gentileza. É raro ouvir uma palavra bonita assim.',
        'Que simpático da sua parte. Gostei de conversar com você.',
      ],
      curiousReply: [
        'Você reparou mesmo? Que gentileza a sua.',
        `${agradecimento}. E você, mora aqui no bairro?`,
      ],
      distantReply: [
        'Entendi. Tenha um bom dia, então.',
        'Tudo bem, não quero tomar seu tempo.',
      ],
      closeWarm: ['Foi um prazer conversar com você. Até a próxima!', 'Apareça mais por aqui.'],
      closeNeutral: ['Até logo. Cuide-se.', 'Boa tarde para você.'],
      closeDistant: ['Certo... boa tarde.', 'Até mais, então.'],
    };
  }

  if (context === 'romance' && kind !== 'partner') {
    return {
      opening: [
        `Oi. Eu sou ${nome}. Você sempre vem aqui ou foi sorte minha te encontrar hoje?`,
        `Boa noite. Reparei em você assim que entrou. Posso saber seu nome?`,
      ],
      warmReply: [
        'Gostei do seu jeito de falar. Sem pressa, sem pose. Fica mais um pouco?',
        'Você tem um sorriso que desarma. Me conta mais de você.',
      ],
      curiousReply: [
        'Curioso, você. Gosto disso. Pergunta o que quiser, eu respondo.',
        'Quer saber de mim? Então senta aqui e conversa direito comigo.',
      ],
      distantReply: [
        'Tudo bem, não vou te prender. Se mudar de ideia, sabe onde me encontrar.',
        'Entendi. Foi bom te conhecer, mesmo que rapidinho.',
      ],
      closeWarm: [
        'Então está combinado: a gente se vê de novo. Não some, ouviu?',
        'Adorei conversar com você. Da próxima vez, você escolhe o lugar.',
      ],
      closeNeutral: [
        'Foi uma boa conversa. Quem sabe a gente se cruza de novo por aí.',
        'Gostei de te conhecer. A cidade é pequena, a gente se encontra.',
      ],
      closeDistant: [
        'Certo. Cuide-se por aí.',
        'Sem ressentimento. Boa noite para você.',
      ],
    };
  }

  if (context === 'friendship' && kind !== 'friend') {
    return {
      opening: [
        `E aí, sou ${nome}. Você é daqui do bairro? Seu rosto não me é estranho.`,
        'Boa. Estava mesmo precisando de uma boa conversa hoje. Senta aí.',
      ],
      warmReply: [
        'Aí sim. Gente boa a gente reconhece na primeira conversa.',
        'Você fala a minha língua. Isso aqui pode virar amizade de verdade.',
      ],
      curiousReply: [
        'Pergunta boa. Pouca gente se interessa de verdade pelos outros.',
        'Quer saber? Eu conto. Mas depois você conta a sua parte também.',
      ],
      distantReply: [
        'Beleza, sem forçar nada. Se precisar de alguma coisa, estou por aqui.',
        'Tranquilo. Cada um no seu ritmo.',
      ],
      closeWarm: [
        'Fechado então: quando quiser tomar alguma coisa, me chama.',
        'Amizade nova é assim mesmo, começa numa conversa boa. A gente se fala.',
      ],
      closeNeutral: ['Foi bom conversar. A gente se esbarra por aí.', 'Valeu pela conversa. Até mais.'],
      closeDistant: ['Falou. Se cuida.', 'Até qualquer dia, então.'],
    };
  }

  switch (kind) {
    case 'partner':
      return {
        opening: [
          'Oi, amor. Senta aqui comigo um pouco, estava com saudade de conversar com você.',
          'Você chegou bem na hora. Me conta como foi seu dia, sem esconder nada.',
        ],
        warmReply: [
          'É por isso que eu gosto de você. Você sabe me ouvir de verdade.',
          mulher
            ? 'Você me faz sentir segura, sabia? Obrigada por estar aqui.'
            : 'Você sempre sabe o que dizer. Fica pertinho de mim.',
        ],
        curiousReply: [
          'Quer saber mesmo? Então escuta: eu penso muito na gente, no futuro.',
          'Adoro quando você se interessa por mim assim. Pergunta mais.',
        ],
        distantReply: [
          'Você está longe hoje... aconteceu alguma coisa? Pode me contar.',
          'Não gosto quando você fica assim, calado. Estou aqui para você.',
        ],
        closeWarm: [
          'Te amo. Não demora para voltar para casa, ouviu?',
          'Essa conversa me fez bem. A gente está bem, amor.',
        ],
        closeNeutral: ['Está bem. Depois a gente conversa com calma.', 'Cuide-se lá fora, por favor.'],
        closeDistant: [
          'Tudo bem... mas não me deixa de fora da sua vida.',
          'Vou fingir que não doeu. Boa noite.',
        ],
      };
    case 'blood':
      return {
        opening: [
          'Senta aqui, quero conversar com você com calma, como família.',
          'Você anda sumido. Me conta como estão as coisas de verdade.',
        ],
        warmReply: [
          'Assim que eu gosto de ver. Família é para isso, um cuidar do outro.',
          mulher
            ? 'Você me deixa orgulhosa quando fala assim. Continua nesse caminho.'
            : 'Você me deixa orgulhoso quando fala assim. Continua nesse caminho.',
        ],
        curiousReply: [
          'Pergunta, que eu respondo. Nessa casa a gente não esconde nada um do outro.',
          'Quer saber? Então escuta com atenção, que isso é importante.',
        ],
        distantReply: [
          'Não vira as costas para a sua família. A gente só quer o seu bem.',
          'Esse seu silêncio me preocupa. Fala comigo direito.',
        ],
        closeWarm: [
          'Isso aí. Aparece mais aqui em casa, a porta está sempre aberta.',
          'Que bom conversar assim. Família unida ninguém derruba.',
        ],
        closeNeutral: ['Está bem. Mas não some, ouviu?', 'Cuide-se lá fora. E ligue para casa.'],
        closeDistant: ['Um dia você vai entender. A família sempre estará aqui.', 'Vai com Deus, então.'],
      };
    case 'mafia':
      return {
        opening: cupula
          ? [
              'Sente-se. Quero ouvir o que você tem a dizer, sem rodeios.',
              'Você veio falar comigo. Então fale, estou escutando.',
            ]
          : [
              'E aí. Senta aqui, vamos conversar como gente da mesma casa.',
              'Boa te ver. As ruas andam agitadas, me conta o que você ouviu.',
            ],
        warmReply: cupula
          ? [
              'Respeito se reconhece de longe. Continue assim e terá futuro aqui.',
              'Boa postura. É assim que um homem ganha confiança nesta Família.',
            ]
          : [
              mulher
                ? 'É bom conversar com alguém que entende como as coisas funcionam. Sou uma mulher da Família e valorizo lealdade.'
                : 'É bom conversar com alguém que entende como as coisas funcionam. Lealdade vale mais que dinheiro.',
              'Você é dos nossos, dá para ver. Conta comigo quando precisar.',
            ],
        curiousReply: cupula
          ? [
              'Perguntas têm hora e lugar. A sua foi bem colocada, então respondo.',
              'Curiosidade demais mata, mas a sua é do tipo certo. Escute.',
            ]
          : [
              'Quer saber das ruas? Então escuta, mas isso fica entre a gente.',
              'Pergunta boa. Nossa gente precisa estar sempre um passo à frente.',
            ],
        distantReply: cupula
          ? [
              'Distância demais levanta suspeita. Lembre-se de onde você está.',
              'Não confunda silêncio com fraqueza. Mostre mais respeito da próxima vez.',
            ]
          : [
              'Você anda estranho, distante. Nossa gente percebe essas coisas.',
              'Se tem algum problema, fala logo. Guardar segredo aqui dentro é perigoso.',
            ],
        closeWarm: cupula
          ? ['Muito bem. Pode ir, e continue honrando o nome desta Família.', 'Conversamos o bastante. Faça o que tem que ser feito.']
          : mulher
            ? ['Fechado. A gente se vê nas ruas.', 'Valeu a conversa. Um cuida do outro aqui dentro.']
            : ['Fechado. A gente se vê nas ruas, irmão.', 'Valeu a conversa. Um cuida do outro aqui dentro.'],
        closeNeutral: cupula
          ? ['Está dispensado. Não me decepcione.', 'Pode ir. E lembre-se do que foi dito aqui.']
          : ['Beleza. Qualquer coisa, me procura.', 'Falou. Fica esperto lá fora.'],
        closeDistant: cupula
          ? ['Vou lembrar dessa sua atitude. Pode sair.', 'Saia. E pense bem em como fala comigo da próxima vez.']
          : ['Sei... fica esperto, então.', 'Cada um sabe de si. Mas aqui dentro, sozinho ninguém dura.'],
      };
    case 'friend':
      return {
        opening: mulher
          ? [
              'E aí. Senta aqui e me conta as novidades.',
              'Boa te ver! Estava mesmo querendo conversar com você.',
            ]
          : [
              'E aí, meu amigo. Senta aqui e me conta as novidades.',
              'Boa te ver! Estava mesmo querendo conversar com você.',
            ],
        warmReply: mulher
          ? [
              'É por isso que a nossa amizade vale tanto. Sempre presente quando importa.',
              'Conversa boa assim só com quem a gente confia.',
            ]
          : [
              'É por isso que você é meu amigo. Sempre presente quando importa.',
              'Conversa boa assim só com quem a gente confia.',
            ],
        curiousReply: [
          'Quer saber de tudo, né? Então escuta essa história...',
          'Pergunta que eu respondo, sem segredo entre a gente.',
        ],
        distantReply: [
          'Você está meio longe hoje. Aconteceu alguma coisa?',
          mulher
            ? 'Amiga de verdade percebe quando o outro não está bem. Fala comigo.'
            : 'Amigo de verdade percebe quando o outro não está bem. Fala comigo.',
        ],
        closeWarm: ['Valeu demais. A gente marca alguma coisa essa semana.', 'Amizade assim não tem preço. Até logo.'],
        closeNeutral: ['Foi bom conversar. A gente se fala.', 'Até mais, se cuida.'],
        closeDistant: ['Beleza... quando quiser conversar de verdade, me chama.', 'Falou, então.'],
      };
    default:
      return {
        opening: [
          `Oi, eu sou ${nome}. A gente já se viu por aqui, não foi?`,
          'Boa tarde. Dia bonito hoje, não acha?',
        ],
        warmReply: [
          mulher
            ? 'Que gentileza a sua. É raro encontrar alguém educado assim hoje em dia.'
            : 'Obrigado pela conversa. Gente boa ainda existe nesta cidade.',
          'Gostei de conversar com você. Passa aqui mais vezes.',
        ],
        curiousReply: [
          'Você pergunta bastante, mas de um jeito simpático. Pode perguntar.',
          'Quer saber de mim? Moro aqui há anos, conheço todo mundo do bairro.',
        ],
        distantReply: [
          'Tudo bem, não quero incomodar. Tenha um bom dia.',
          'Entendi, você está com pressa. Até logo, então.',
        ],
        closeWarm: ['Foi um prazer conversar com você. Até a próxima!', 'Que conversa boa. Apareça mais por aqui.'],
        closeNeutral: ['Até logo. Cuide-se.', 'Boa tarde para você.'],
        closeDistant: ['Certo... boa tarde.', 'Até mais, então.'],
      };
  }
}

function pick(lines: string[], rng: () => number): string {
  return lines[Math.floor(rng() * lines.length)] || lines[0];
}

function playerChoices(
  person: Pick<RelationshipPerson, 'role' | 'mafiaRank' | 'orgId'>,
  context: ConversationContext
): { warm: string; curious: string; distant: string } {
  const kind = conversationPersonKind(person);
  if (context === 'compliment') {
    if (kind === 'partner') {
      return {
        warm: 'Você está linda hoje. Tenho sorte de ter você comigo.',
        curious: 'Reparei no seu sorriso. O que te deixou tão feliz hoje?',
        distant: 'Você está bem hoje. Só queria dizer isso.',
      };
    }
    if (kind === 'blood') {
      return {
        warm: 'Tenho orgulho de você e de tudo que fez pela nossa família.',
        curious: 'Você sempre cuidou de todo mundo. Como você está de verdade?',
        distant: 'Você está bem. Era só isso que eu queria dizer.',
      };
    }
    if (kind === 'mafia') {
      return {
        warm: 'Tenho respeito pelo seu trabalho e pela sua postura.',
        curious: 'Reparei como você conduz as coisas. Como aprendeu a ter tanta calma?',
        distant: 'Bom trabalho. Era só isso.',
      };
    }
    if (kind === 'friend') {
      return {
        warm: 'Você é uma pessoa incrível. Tenho sorte de ter sua amizade.',
        curious: 'Você sempre levanta o astral de todo mundo. Como consegue?',
        distant: 'Você está bem hoje. Só isso.',
      };
    }
    return {
      warm: 'Você tem um jeito muito gentil. Foi bom te conhecer.',
      curious: 'Reparei na sua simpatia. Você mora aqui no bairro?',
      distant: 'Bom dia. Só queria cumprimentar.',
    };
  }
  if (context === 'romance' && kind !== 'partner') {
    return {
      warm: 'Você também chamou minha atenção. Posso te acompanhar?',
      curious: 'Me conta de você. O que faz aqui em New Nort?',
      distant: 'Foi só coincidência. Preciso ir.',
    };
  }
  if (context === 'friendship' && kind !== 'friend') {
    return {
      warm: 'Sou daqui sim. Prazer em te conhecer.',
      curious: 'E você, mora aqui há muito tempo?',
      distant: 'Estou só de passagem, foi mal.',
    };
  }
  switch (kind) {
    case 'partner':
      return {
        warm: 'Também estava com saudade. Me conta tudo.',
        curious: 'Quero saber como você está de verdade.',
        distant: 'Hoje não estou para conversa.',
      };
    case 'blood':
      return {
        warm: 'Claro. Família vem primeiro, sempre.',
        curious: 'Me conta como estão as coisas aqui em casa.',
        distant: 'Agora não dá, estou com pressa.',
      };
    case 'mafia':
      return {
        warm: 'É uma honra conversar com você. Estou à disposição.',
        curious: 'Como andam as coisas nas ruas?',
        distant: 'Não tenho nada para dizer agora.',
      };
    case 'friend':
      return {
        warm: 'Sempre bom te ver. Me conta as novidades.',
        curious: 'E aí, como anda a sua vida?',
        distant: 'Hoje estou sem cabeça para conversa.',
      };
    default:
      return {
        warm: 'Prazer em conversar com você.',
        curious: 'Você mora aqui no bairro?',
        distant: 'Preciso ir, com licença.',
      };
  }
}

function closingChoices(
  person: Pick<RelationshipPerson, 'role' | 'mafiaRank' | 'orgId'>,
  context: ConversationContext
): { warm: string; neutral: string; distant: string } {
  const kind = conversationPersonKind(person);
  if (context === 'compliment') {
    if (kind === 'partner') {
      return {
        warm: 'Te amo. Fica mais um pouco comigo.',
        neutral: 'Depois a gente continua essa conversa.',
        distant: 'Preciso sair agora.',
      };
    }
    if (kind === 'mafia') {
      return {
        warm: 'Conte comigo para o que precisar.',
        neutral: 'Entendido. Até logo.',
        distant: 'Vou indo.',
      };
    }
    return {
      warm: 'Fico feliz de ter falado com você. A gente se vê de novo.',
      neutral: 'Foi bom conversar. Até logo.',
      distant: 'Preciso ir agora.',
    };
  }
  if (context === 'romance' && kind !== 'partner') {
    return {
      warm: 'Quero te ver de novo. Amanhã, no mesmo lugar?',
      neutral: 'Foi bom te conhecer. Até qualquer dia.',
      distant: 'Melhor eu ir embora agora.',
    };
  }
  if (context === 'friendship' && kind !== 'friend') {
    return {
      warm: 'Vamos marcar de tomar alguma coisa qualquer dia.',
      neutral: 'Valeu a conversa. A gente se esbarra.',
      distant: 'Preciso ir. Até mais.',
    };
  }
  if (kind === 'mafia') {
    return {
      warm: 'Conte comigo para o que precisar.',
      neutral: 'Entendido. Até logo.',
      distant: 'Vou indo.',
    };
  }
  if (kind === 'partner') {
    return {
      warm: 'Te amo. Fica mais um pouco comigo.',
      neutral: 'Depois a gente continua essa conversa.',
      distant: 'Preciso sair agora.',
    };
  }
  return {
    warm: 'Adorei conversar. A gente se vê de novo.',
    neutral: 'Foi bom conversar. Até logo.',
    distant: 'Preciso ir agora.',
  };
}


/**
 * Cenas casuais de amizade e romance: duas pessoas se conhecendo na vida
 * real, num lugar comum, conversando sobre temas do dia a dia. Existem dois
 * tipos de cena — a pessoa conhecida puxa a conversa ou o jogador puxa.
 */
interface CasualScene {
  intro: string;
  initiator: 'person' | 'player';
  theme: string;
  opening: string;
  playerOpeningLine?: string;
  warm: string;
  curious: string;
  distant: string;
}

function casualScene(
  person: Pick<RelationshipPerson, 'name' | 'gender'>,
  context: 'romance' | 'friendship',
  rng: () => number
): CasualScene {
  const nome = firstName(person.name);
  const mulher = person.gender === 'F';
  const venues = [
    { place: 'um bar do bairro', detail: 'o movimento estava tranquilo e a música, baixa' },
    { place: 'um café perto da praça', detail: 'o cheiro de café tomava a rua' },
    { place: 'praça central', detail: 'o fim de tarde estava bonito' },
    { place: 'uma livraria antiga', detail: 'você folheava um livro sem pressa' },
    { place: 'um restaurante pequeno', detail: 'quase todas as mesas estavam ocupadas' },
    { place: 'uma festa de bairro', detail: 'a vizinhança inteira parecia estar lá' },
  ];
  const venue = venues[Math.floor(rng() * venues.length)];
  const intro =
    context === 'romance'
      ? `Você foi ${venue.place.startsWith('praça') ? 'à' : 'a'} ${venue.place}, onde ${venue.detail}, e conheceu ${nome}.`
      : `Você passou ${venue.place.startsWith('praça') ? 'pela' : 'por'} ${venue.place}, onde ${venue.detail}, e conheceu ${nome}.`;
  const initiator: 'person' | 'player' = rng() < 0.5 ? 'person' : 'player';

  const themes: Array<Omit<CasualScene, 'intro' | 'initiator'>> = [
    {
      theme: 'como você está',
      opening: mulher
        ? `Oi, eu sou ${nome}. Como você está? Parece que o dia foi longo para todo mundo hoje.`
        : `E aí, eu sou ${nome}. Como você está? O dia foi puxado, né?`,
      playerOpeningLine: 'Oi, como você está? Posso sentar aqui um pouco?',
      warm: 'Estou bem, melhor agora com uma boa conversa. E você?',
      curious: 'Estou bem. E você, vem sempre aqui?',
      distant: 'Estou bem. Só passei rapidinho.',
    },
    {
      theme: 'uma bebida',
      opening: `Boa noite, sou ${nome}. Você quer uma bebida? Eu estava mesmo querendo companhia.`,
      playerOpeningLine: 'Boa noite. Você quer uma bebida? Pago a primeira.',
      warm: 'Aceito. E a próxima é por minha conta.',
      curious: 'Aceito. O que você costuma pedir aqui?',
      distant: mulher ? 'Obrigada, mas já estou de saída.' : 'Obrigado, mas já estou de saída.',
    },
    {
      theme: 'negócios e trabalho',
      opening: `Prazer, ${nome}. E você, trabalha com o quê aqui em New Nort?`,
      playerOpeningLine: 'Prazer. Você trabalha aqui por perto? Tenho alguns negócios na região.',
      warm: 'Trabalho com um pouco de tudo. Negócio bom é o que se faz com gente de confiança.',
      curious: 'Trabalho por aqui mesmo. E você, o que faz da vida?',
      distant: 'Prefiro não falar de trabalho hoje.',
    },
    {
      theme: 'a cidade',
      opening: `Sou ${nome}. Você é daqui de New Nort mesmo ou chegou há pouco tempo?`,
      playerOpeningLine: 'Você é daqui de New Nort? Seu rosto não me é estranho.',
      warm: mulher
        ? 'Nasci e fui criada aqui. Conheço cada rua desta cidade.'
        : 'Nasci e fui criado aqui. Conheço cada rua desta cidade.',
      curious: 'Sou daqui sim. E você, mora em que parte da cidade?',
      distant: 'Sou daqui. Mas agora preciso ir.',
    },
    {
      theme: 'música',
      opening: mulher
        ? `Oi, ${nome}. Essa música que está tocando é das minhas favoritas. Você gosta?`
        : `E aí, ${nome}. Essa música é boa demais, né? Você conhece quem canta?`,
      playerOpeningLine: 'Essa música é muito boa. Você vem aqui por causa dela também?',
      warm: 'Gosto muito. Música boa e conversa boa combinam demais.',
      curious: 'Conheço sim. Que tipo de música você costuma ouvir?',
      distant: 'Nem reparei na música, para falar a verdade.',
    },
    {
      theme: 'o fim de semana',
      opening: `Prazer, ${nome}. E aí, o que você costuma fazer no fim de semana por aqui?`,
      playerOpeningLine: 'E aí, o que você costuma fazer no fim de semana em New Nort?',
      warm: 'Gosto de sair, ver gente, aproveitar a cidade. E você?',
      curious: 'Depende da semana. Você tem algum lugar favorito?',
      distant: 'Quase nada. Fico mais em casa.',
    },
  ];
  const theme = themes[Math.floor(rng() * themes.length)];

  if (initiator === 'player') {
    const response = mulher
      ? `Oi, prazer. Eu sou ${nome}. Senta aqui, estava mesmo querendo conversar com alguém.`
      : `E aí, prazer. Eu sou ${nome}. Senta aí, boa conversa nunca é demais.`;
    return {
      intro,
      initiator,
      theme: theme.theme,
      opening: response,
      playerOpeningLine: theme.playerOpeningLine,
      warm: theme.warm,
      curious: theme.curious,
      distant: theme.distant,
    };
  }
  return { intro, initiator, ...theme, playerOpeningLine: undefined };
}

/**
 * Monta a conversa em duas trocas: fala de abertura, três escolhas de
 * resposta, réplica da pessoa e três escolhas finais com o encerramento.
 */
export function buildConversation(
  person: Pick<RelationshipPerson, 'name' | 'gender' | 'role' | 'mafiaRank' | 'orgId'>,
  context: ConversationContext,
  rng: () => number = Math.random
): ConversationScript {
  const lines = lineSet(person, context);
  const kindForScene = conversationPersonKind(person);
  const scene =
    (context === 'romance' && kindForScene !== 'partner') ||
    (context === 'friendship' && kindForScene !== 'friend')
      ? casualScene(person, context, rng)
      : null;
  const first = scene
    ? { warm: scene.warm, curious: scene.curious, distant: scene.distant }
    : playerChoices(person, context);
  const last = closingChoices(person, context);
  const kind = conversationPersonKind(person);
  const cupula = Boolean(person.mafiaRank && LEADERSHIP_RANKS.has(person.mafiaRank));

  const finalStep = (tone: 'warm' | 'curious' | 'distant'): ConversationStep => ({
    line: pick(
      tone === 'warm' ? lines.warmReply : tone === 'curious' ? lines.curiousReply : lines.distantReply,
      rng
    ),
    choices: [
      {
        id: 'close_warm',
        label: last.warm,
        reply: pick(lines.closeWarm, rng),
        relationDelta: cupula ? 2 : 3,
        trustDelta: 2,
      },
      {
        id: 'close_neutral',
        label: last.neutral,
        reply: pick(lines.closeNeutral, rng),
        relationDelta: 1,
        trustDelta: 0,
      },
      {
        id: 'close_distant',
        label: last.distant,
        reply: pick(lines.closeDistant, rng),
        relationDelta: cupula ? -3 : -2,
        trustDelta: cupula ? -3 : -1,
      },
    ],
  });

  return {
    context,
    personName: person.name,
    sceneIntro: scene?.intro,
    initiator: scene?.initiator,
    theme: scene?.theme,
    playerOpeningLine: scene?.playerOpeningLine,
    firstStep: {
      line: scene ? scene.opening : pick(lines.opening, rng),
      choices: [
        {
          id: 'warm',
          label: first.warm,
          reply: '',
          relationDelta: cupula ? 2 : 3,
          trustDelta: 2,
          next: finalStep('warm'),
        },
        {
          id: 'curious',
          label: first.curious,
          reply: '',
          relationDelta: 2,
          trustDelta: 1,
          next: finalStep('curious'),
        },
        {
          id: 'distant',
          label: first.distant,
          reply: '',
          relationDelta: cupula ? -3 : -2,
          trustDelta: cupula ? -2 : -1,
          next: finalStep('distant'),
        },
      ],
    },
  };
}

/** Contexto padrão ao conversar com alguém já conhecido. */
export function conversationContextForPerson(
  person: Pick<RelationshipPerson, 'role' | 'mafiaRank' | 'orgId'>
): ConversationContext {
  const kind = conversationPersonKind(person);
  if (kind === 'partner') return 'romance';
  if (kind === 'friend') return 'friendship';
  return 'talk';
}
