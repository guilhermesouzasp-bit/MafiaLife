import { MAFIA_RANKS } from './constants';
import { ActiveStoryArc, GameEvent, GameState } from './types';

export interface StoryArcDefinition {
  arcId: string;
  title: string;
  isEligible: (state: GameState) => boolean;
  buildStage: (state: GameState, stage: 1 | 2 | 3, branch: string) => GameEvent;
}

export const STORY_ARCS: StoryArcDefinition[] = [
  /* ==========================================================================
   * ARCO 1: O INFORMANTE INFILTRADO (3 etapas)
   * ========================================================================== */
  {
    arcId: 'informante_infiltrado',
    title: 'O Informante na Família',
    isEligible: (state) =>
      Boolean(state.membership) &&
      MAFIA_RANKS.indexOf(state.membership!.rank) >= MAFIA_RANKS.indexOf('Caporegime') &&
      !state.police.imprisoned &&
      state.character.age >= 20,
    buildStage: (state, stage, branch) => {
      const orgName =
        state.organizations.find((o) => o.id === state.membership?.orgId)?.name || 'a Família';
      const city = state.character.birthCity;

      if (stage === 1) {
        return {
          id: 'arc_informante_s1',
          title: 'Sussurros no Depósito',
          category: 'organizacao',
          arcId: 'informante_infiltrado',
          arcTitle: 'O Informante na Família',
          arcStage: 1,
          arcTotalStages: 3,
          narrative: `Dois carregamentos discretos de ${orgName} em ${city} foram interceptados exatamente na hora marcada. Os veteranos suspeitam de um informante infiltrado dentro do próprio círculo.`,
          choices: [
            {
              id: 'investigar_silencio',
              label: 'Investigar em silêncio',
              detail: 'Observar telefonemas e encontros nos cafés do centro',
              outcomeText:
                'Você anotou discretamente os horários dos suspeitos sem levantar alarme. Em breve terá uma pista concreta.',
              effects: {
                inteligencia: 2,
                lealdade: 2,
                arcNextStage: 2,
                arcBranch: 'silencio',
                arcDelayMonths: 2,
              },
            },
            {
              id: 'pressionar_associados',
              label: 'Pressionar os associados locais',
              detail: 'Impor respeito imediato nos pontos de carga',
              outcomeText:
                'Sua postura firme assustou os novatos e fez um entregador deixar escapar o nome de um contato suspeito.',
              effects: {
                reputacao: 3,
                suspicion: 4,
                arcNextStage: 2,
                arcBranch: 'pressao',
                arcDelayMonths: 2,
              },
            },
          ],
        };
      }

      if (stage === 2) {
        return {
          id: 'arc_informante_s2',
          title: 'Encontro no Café Central',
          category: 'organizacao',
          arcId: 'informante_infiltrado',
          arcTitle: 'O Informante na Família',
          arcStage: 2,
          arcTotalStages: 3,
          narrative:
            branch === 'silencio'
              ? `Sua vigilância discreta deu resultado: você flagrou um contador ligado a ${orgName} entregando um envelope a um detetive à paisana no fundo de uma confeitaria tradicional.`
              : `A pressão nas ruas cercou o traidor. Um recado anônimo revelou que o vazamento parte de um cobrador que se reúne todas as quintas perto da estação ferroviária.`,
          choices: [
            {
              id: 'armar_isca',
              label: 'Plantar uma rota falsa (isca)',
              detail: 'Pegar o traidor em flagrante com prova irrefutável',
              outcomeText:
                'Você espalhou um horário falso para o próximo comboio e aguardou o movimento do infiltrado.',
              effects: {
                inteligencia: 3,
                reputacao: 2,
                arcNextStage: 3,
                arcBranch: 'isca',
                arcDelayMonths: 2,
              },
            },
            {
              id: 'levar_cupula',
              label: 'Levar o dossiê direto à cúpula',
              detail: 'Demonstrar lealdade total ao comando da Família',
              outcomeText:
                'A liderança agradeceu sua disciplina e ordenou que você acompanhe pessoalmente o acerto final.',
              effects: {
                lealdade: 5,
                arcNextStage: 3,
                arcBranch: 'cupula',
                arcDelayMonths: 2,
              },
            },
          ],
        };
      }

      return {
        id: 'arc_informante_s3',
        title: 'Acerto de Contas no Cais',
        category: 'organizacao',
        arcId: 'informante_infiltrado',
        arcTitle: 'O Informante na Família',
        arcStage: 3,
        arcTotalStages: 3,
        narrative:
          branch === 'isca'
            ? `O infiltrado mordeu a isca no galpão vazio. Cercado sem saída, ele confessou os nomes dos agentes que o pressionavam e implorou por misericórdia.`
            : `A cúpula de ${orgName} reuniu os envolvidos no escritório fechado. Cabe a você recomendar o destino do traidor e encerrar o vazamento.`,
        choices: [
          {
            id: 'virar_agente_duplo',
            label: 'Forçá-lo a passar informações falsas',
            detail: 'Despistar a polícia e lucrar com a manobra',
            outcomeText:
              'A contra-informação confundiu completamente o inquérito policial, rendendo elogios da cúpula e uma bela bonificação.',
            effects: {
              cash: 18000,
              reputacao: 6,
              lealdade: 5,
              suspicion: -14,
              dynastyRespectDelta: 4,
              arcComplete: true,
            },
          },
          {
            id: 'expulsar_cidade',
            label: 'Exigir que desapareça da cidade',
            detail: 'Encerrar o problema sem chamar atenção da imprensa',
            outcomeText:
              'O informante embarcou no primeiro trem da madrugada e nunca mais voltou. As operações voltaram ao normal com segurança.',
            effects: {
              cash: 10000,
              lealdade: 6,
              felicidade: 3,
              suspicion: -8,
              dynastyRespectDelta: 3,
              arcComplete: true,
            },
          },
        ],
      };
    },
  },

  /* ==========================================================================
   * ARCO 2: ROMANCE EM TERRITÓRIO RIVAL (3 etapas)
   * ========================================================================== */
  {
    arcId: 'romance_proibido',
    title: 'Romance Proibido',
    isEligible: (state) =>
      !state.police.imprisoned &&
      state.character.age >= 19 &&
      state.character.age <= 55,
    buildStage: (state, stage, branch) => {
      const rivalOrg =
        state.organizations.find((o) => o.id !== state.membership?.orgId) || state.organizations[0];
      const city = state.character.birthCity;

      if (stage === 1) {
        return {
          id: 'arc_romance_s1',
          title: 'Olhares no Salão de Baile',
          category: 'relacionamentos',
          arcId: 'romance_proibido',
          arcTitle: 'Romance Proibido',
          arcStage: 1,
          arcTotalStages: 3,
          narrative: `Durante uma noite de gala em um clube clássico de ${city}, você encantou alguém fascinante — só descobrindo depois que se trata de um parente próximo da liderança da ${rivalOrg.name}.`,
          choices: [
            {
              id: 'manter_encontros',
              label: 'Manter encontros discretos',
              detail: 'Arriscar um vínculo secreto fora dos bairros vigiados',
              outcomeText:
                'Vocês passaram a se encontrar em cafés afastados, trocando segredos e olhares cúmplices longe dos olheiros.',
              effects: {
                felicidade: 6,
                arcNextStage: 2,
                arcBranch: 'secreto',
                arcDelayMonths: 2,
              },
            },
            {
              id: 'usar_contato',
              label: 'Aproximar-se por estratégia',
              detail: 'Ouvir informações valiosas sobre os planos rivais',
              outcomeText:
                'Entre taças de vinho e conversas elegantes, você começou a compreender os bastidores da família adversária.',
              effects: {
                inteligencia: 3,
                reputacao: 2,
                arcNextStage: 2,
                arcBranch: 'estrategia',
                arcDelayMonths: 2,
              },
            },
          ],
        };
      }

      if (stage === 2) {
        return {
          id: 'arc_romance_s2',
          title: 'O Olheiro na Esquina',
          category: 'relacionamentos',
          arcId: 'romance_proibido',
          arcTitle: 'Romance Proibido',
          arcStage: 2,
          arcTotalStages: 3,
          narrative: `Um fotógrafo de tabloide e um olheiro da ${rivalOrg.name} flagraram vocês saindo juntos de um teatro no centro. O assunto pode virar escândalo ainda nesta rodada.`,
          choices: [
            {
              id: 'subornar_olheiro',
              label: 'Comprar o silêncio do olheiro ($6.000)',
              detail: 'Garantir discrição total e proteger ambos os lados',
              outcomeText:
                'Os negativos foram destruídos no ato e o assunto morreu antes de chegar aos ouvidos dos chefes.',
              effects: {
                cash: -6000,
                felicidade: 4,
                arcNextStage: 3,
                arcBranch: 'protegido',
                arcDelayMonths: 2,
              },
            },
            {
              id: 'encarar_rumor',
              label: 'Não ceder a chantagens',
              detail: 'Manter a postura firme e enfrentar as consequências',
              outcomeText:
                'A notícia correu nos bastidores da cidade, elevando a tensão para uma conversa decisiva.',
              effects: {
                reputacao: 4,
                arcNextStage: 3,
                arcBranch: 'exposto',
                arcDelayMonths: 2,
              },
            },
          ],
        };
      }

      return {
        id: 'arc_romance_s3',
        title: 'Mesa de Negociação à Meia-Noite',
        category: 'relacionamentos',
        arcId: 'romance_proibido',
        arcTitle: 'Romance Proibido',
        arcStage: 3,
        arcTotalStages: 3,
        narrative:
          branch === 'protegido'
            ? `Graças à sua discrição, o vínculo amadureceu e abriu um canal reservado de respeito com emissários da ${rivalOrg.name}.`
            : `O assunto chegou à mesa da ${rivalOrg.name}. Um enviado pediu uma conversa particular para decidir se a história termina em pacto de respeito ou inimizade declarada.`,
        choices: [
          {
            id: 'selar_alianca',
            label: 'Selar um pacto de respeito mútuo',
            detail: 'Transformar a aproximação em um aliado influente',
            outcomeText:
              'Você conduziu a conversa com classe e conquistou um aliado valioso nos círculos influentes da cidade.',
            effects: {
              addAlly: true,
              reputacao: 5,
              felicidade: 5,
              dynastyRespectDelta: 4,
              arcComplete: true,
            },
          },
          {
            id: 'romper_com_orgulho',
            label: 'Encerrar o romance sem baixar a cabeça',
            detail: 'Priorizar sua independência acima de qualquer laço',
            outcomeText:
              'Você se despediu com frieza elegante. A cidade respeitou sua postura firme, mesmo com a tensão residual.',
            effects: {
              reputacao: 6,
              lealdade: 4,
              addRival: branch === 'exposto',
              arcComplete: true,
            },
          },
        ],
      };
    },
  },

  /* ==========================================================================
   * ARCO 3: OPERAÇÃO DOSSIÊ OCULTO (INVESTIGAÇÃO SILENCIOSA - 3 etapas)
   * ========================================================================== */
  {
    arcId: 'investigacao_federal',
    title: 'Operação Dossiê Oculto',
    isEligible: (state) =>
      !state.police.imprisoned &&
      state.character.age >= 21 &&
      (state.police.suspicion >= 20 ||
        state.businesses.length > 0 ||
        (Boolean(state.membership) &&
          MAFIA_RANKS.indexOf(state.membership!.rank) >= MAFIA_RANKS.indexOf('Caporegime'))),
    buildStage: (state, stage, branch) => {
      const city = state.character.birthCity;
      if (stage === 1) {
        return {
          id: 'arc_dossie_s1',
          title: 'O Promotor Obstinado',
          category: 'policia',
          arcId: 'investigacao_federal',
          arcTitle: 'Operação Dossiê Oculto',
          arcStage: 1,
          arcTotalStages: 3,
          narrative: `Um promotor recém-chegado a ${city} abriu um inquérito sigiloso cruzando movimentações bancárias, recibos de restaurantes e contratos antigos ligados ao seu nome.`,
          choices: [
            {
              id: 'organizar_papelada',
              label: 'Blindar os livros contábeis',
              detail: 'Revisar recibos e ajustar declarações antes da intimação',
              outcomeText:
                'Você passou noites organizando recibos e notas fiscais para eliminar contradições evidentes.',
              effects: {
                inteligencia: 3,
                suspicion: -5,
                arcNextStage: 2,
                arcBranch: 'contabil',
                arcDelayMonths: 2,
              },
            },
            {
              id: 'buscar_padrinho',
              label: 'Acionar contatos nos bastidores',
              detail: 'Descobrir o que há na pasta do promotor',
              outcomeText:
                'Um informante do fórum confirmou que o inquérito ainda depende de uma única testemunha-chave.',
              effects: {
                cash: -5000,
                reputacao: 2,
                arcNextStage: 2,
                arcBranch: 'bastidores',
                arcDelayMonths: 2,
              },
            },
          ],
        };
      }

      if (stage === 2) {
        return {
          id: 'arc_dossie_s2',
          title: 'A Testemunha do Cartório',
          category: 'policia',
          arcId: 'investigacao_federal',
          arcTitle: 'Operação Dossiê Oculto',
          arcStage: 2,
          arcTotalStages: 3,
          narrative:
            branch === 'contabil'
              ? `Sua contabilidade resistiu à primeira checagem, mas o promotor convocou um ex-despachante para depor na próxima audiência.`
              : `Seu informante no fórum entregou a lista de testemunhas: um despachante endividado pretende confirmar assinaturas antigas contra você.`,
          choices: [
            {
              id: 'quitar_divida_testemunha',
              label: 'Ajudar o despachante a quitar suas dívidas ($8.000)',
              detail: 'Conquistar silêncio voluntário sem ameaças',
              outcomeText:
                'Aliviado por sair do sufoco financeiro, o despachante pediu transferência para o interior e não compareceu.',
              effects: {
                cash: -8000,
                suspicion: -12,
                arcNextStage: 3,
                arcBranch: 'acordo',
                arcDelayMonths: 2,
              },
            },
            {
              id: 'desacreditar_provas',
              label: 'Preparar defesa técnica impecável',
              detail: 'Apontar falhas formais no inquérito perante a imprensa',
              outcomeText:
                'Seus advogados protocolaram um pedido de nulidade que abalou a confiança do promotor.',
              effects: {
                inteligencia: 3,
                suspicion: -6,
                arcNextStage: 3,
                arcBranch: 'juridico',
                arcDelayMonths: 2,
              },
            },
          ],
        };
      }

      return {
        id: 'arc_dossie_s3',
        title: 'Sessão de Arquivamento',
        category: 'policia',
        arcId: 'investigacao_federal',
        arcTitle: 'Operação Dossiê Oculto',
        arcStage: 3,
        arcTotalStages: 3,
        narrative: `Chegou a rodada do parecer final sobre a Operação Dossiê Oculto. O juiz avalia se arquiva definitivamente os autos ou autoriza buscas aprofundadas.`,
        choices: [
          {
            id: 'encerrar_discreto',
            label: 'Acompanhar o arquivamento com discrição',
            detail: 'Sair limpo e manter perfil baixo nas rodadas seguintes',
            outcomeText:
              'Por falta de provas consistentes, o processo foi arquivado definitivamente! Sua ficha permanece intacta e a pressão policial despencou.',
            effects: {
              suspicion: -25,
              reputacao: 5,
              felicidade: 5,
              dynastyRespectDelta: 4,
              arcComplete: true,
            },
          },
          {
            id: 'declaracao_imprensa',
            label: 'Dar nota firme à imprensa local',
            detail: 'Transformar a vitória jurídica em prestígio público',
            outcomeText:
              'Os jornais noticiaram o arquivamento como um erro da promotoria, fortalecendo sua imagem de cidadão intocável.',
            effects: {
              suspicion: -18,
              reputacao: 8,
              dynastyRespectDelta: 6,
              arcComplete: true,
            },
          },
        ],
      };
    },
  },

  /* ==========================================================================
   * ARCO 4: A DOENÇA DO PATRIARCA (DISPUTA DE SUCESSÃO - 3 etapas)
   * ========================================================================== */
  {
    arcId: 'sucessao_do_chefe',
    title: 'A Sucessão na Cúpula',
    isEligible: (state) =>
      Boolean(state.membership) &&
      MAFIA_RANKS.indexOf(state.membership!.rank) >= MAFIA_RANKS.indexOf('Caporegime') &&
      state.membership!.rank !== 'Chefe' &&
      !state.police.imprisoned &&
      state.character.age >= 24,
    buildStage: (state, stage, branch) => {
      const org = state.organizations.find((o) => o.id === state.membership?.orgId);
      const orgName = org?.name || 'a Família';
      const leaderName = org?.leader || 'o Patriarca';

      if (stage === 1) {
        return {
          id: 'arc_sucessao_s1',
          title: 'Saúde Frágil na Liderança',
          category: 'organizacao',
          arcId: 'sucessao_do_chefe',
          arcTitle: 'A Sucessão na Cúpula',
          arcStage: 1,
          arcTotalStages: 3,
          narrative: `Nos bastidores da ${orgName}, comenta-se que ${leaderName} reduziu suas aparições por questões de saúde. Dois grupos internos começaram a disputar espaço silenciosamente.`,
          choices: [
            {
              id: 'apoiar_velha_guarda',
              label: 'Apoiar a velha guarda tradicional',
              detail: 'Garantir estabilidade e conquistar a confiança dos veteranos',
              outcomeText:
                'Os conselheiros antigos viram sua lealdade com bons olhos e passaram a chamá-lo para reuniões fechadas.',
              effects: {
                lealdade: 5,
                reputacao: 3,
                arcNextStage: 2,
                arcBranch: 'tradicao',
                arcDelayMonths: 2,
              },
            },
            {
              id: 'articular_base',
              label: 'Articular sua própria base de aliados',
              detail: 'Reunir jovens ambiciosos em torno do seu nome',
              outcomeText:
                'Seu prestígio cresceu rapidamente entre os soldados e operadores de rua da Família.',
              effects: {
                reputacao: 6,
                arcNextStage: 2,
                arcBranch: 'ambicao',
                arcDelayMonths: 2,
              },
            },
          ],
        };
      }

      if (stage === 2) {
        return {
          id: 'arc_sucessao_s2',
          title: 'Conselho a Portas Fechadas',
          category: 'organizacao',
          arcId: 'sucessao_do_chefe',
          arcTitle: 'A Sucessão na Cúpula',
          arcStage: 2,
          arcTotalStages: 3,
          narrative:
            branch === 'tradicao'
              ? `Um caporegime ambicioso tentou desviar tributos aproveitando o afastamento temporário de ${leaderName}. Os veteranos esperam uma resposta firme.`
              : `Sua ascensão incomodou um subchefe rival, que questionou sua disciplina diante de outros membros da ${orgName}.`,
          choices: [
            {
              id: 'financiar_aliados',
              label: 'Cobrir o caixa e garantir apoio ($10.000)',
              detail: 'Mostrar capacidade financeira de liderança',
              outcomeText:
                'Ao equilibrar as contas da facção do próprio bolso, você calou os críticos e ganhou votos decisivos.',
              effects: {
                cash: -10000,
                lealdade: 5,
                reputacao: 5,
                arcNextStage: 3,
                arcBranch: 'respaldo',
                arcDelayMonths: 2,
              },
            },
            {
              id: 'expor_rival_interno',
              label: 'Expor os erros do rival na mesa',
              detail: 'Vencer o debate com inteligência e sangue-frio',
              outcomeText:
                'Com argumentos precisos e provas de má gestão, você isolou o adversário interno perante o conselho.',
              effects: {
                inteligencia: 3,
                reputacao: 6,
                arcNextStage: 3,
                arcBranch: 'debate',
                arcDelayMonths: 2,
              },
            },
          ],
        };
      }

      return {
        id: 'arc_sucessao_s3',
        title: 'Novo Equilíbrio de Poder',
        category: 'organizacao',
        arcId: 'sucessao_do_chefe',
        arcTitle: 'A Sucessão na Cúpula',
        arcStage: 3,
        arcTotalStages: 3,
        narrative: `${leaderName} recuperou forças o bastante para reorganizar a cúpula da ${orgName} — e sua atuação durante a crise não passou despercebida.`,
        choices: [
          {
            id: 'aceitar_recompensa',
            label: 'Assumir fatia dos negócios da cúpula',
            detail: 'Consolidar poder financeiro e respeito duradouro',
            outcomeText:
              'Você foi homenageado diante dos líderes da Família, recebendo bônus substancial e respeito permanente para o seu sobrenome.',
            effects: {
              cash: 28000,
              reputacao: 7,
              lealdade: 6,
              dynastyRespectDelta: 8,
              arcComplete: true,
            },
          },
          {
            id: 'pedir_reconhecimento',
            label: 'Exigir voz ativa nas decisões da Família',
            detail: 'Ampliar sua autoridade interna e prestígio',
            outcomeText:
              'Seu assento nas deliberações estratégicas foi garantido, acelerando sua escalada ao topo da Família.',
            effects: {
              cash: 12000,
              reputacao: 10,
              lealdade: 8,
              dynastyRespectDelta: 10,
              arcComplete: true,
            },
          },
        ],
      };
    },
  },
];

export function getStoryArcById(arcId: string): StoryArcDefinition | undefined {
  return STORY_ARCS.find((a) => a.arcId === arcId);
}

/**
 * Avança um arco narrativo em andamento ou inicia um novo arco elegível.
 * Retorna o próximo GameEvent do arco caso deva disparar neste mês, ou null.
 */
export function tickStoryArcs(
  state: GameState,
  rng: () => number = Math.random
): GameEvent | null {
  if (state.pendingEvent || state.pendingMafiaChoice || !state.character.alive) {
    return null;
  }

  // 1) Continue active multi-month story arc
  if (state.activeStoryArc) {
    const arcDef = getStoryArcById(state.activeStoryArc.arcId);
    if (!arcDef) {
      state.activeStoryArc = null;
      return null;
    }
    if (state.activeStoryArc.monthsUntilNextStage > 0) {
      state.activeStoryArc.monthsUntilNextStage -= 1;
      return null;
    }
    if (state.police.imprisoned) {
      return null;
    }
    // Se o jogador perdeu o cargo ou saiu da Família no meio de um arco mafioso, encerra o arco de forma coerente
    if (
      (arcDef.arcId === 'informante_infiltrado' || arcDef.arcId === 'sucessao_do_chefe') &&
      (!state.membership ||
        MAFIA_RANKS.indexOf(state.membership.rank) < MAFIA_RANKS.indexOf('Caporegime'))
    ) {
      state.activeStoryArc = null;
      return null;
    }
    return arcDef.buildStage(state, state.activeStoryArc.stage, state.activeStoryArc.branch);
  }

  // 2) Chance to initiate a new multi-month story arc (adults only, not imprisoned)
  if (state.character.age < 19 || state.police.imprisoned) {
    return null;
  }
  const completed = state.completedStoryArcIds || [];
  const eligible = STORY_ARCS.filter(
    (arc) => !completed.includes(arc.arcId) && arc.isEligible(state)
  );
  if (eligible.length === 0) return null;

  // Natural cadence (~16% chance per eligible month when idle)
  if (rng() > 0.16) return null;

  const picked = eligible[Math.floor(rng() * eligible.length)];
  const newArc: ActiveStoryArc = {
    arcId: picked.arcId,
    title: picked.title,
    stage: 1,
    branch: 'inicio',
    monthsUntilNextStage: 0,
    startedAge: state.character.age,
  };
  state.activeStoryArc = newArc;
  return picked.buildStage(state, 1, 'inicio');
}
