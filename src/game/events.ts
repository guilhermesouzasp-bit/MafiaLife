import { AvatarConfig, GameEvent, GameState } from './types';
import { DEFAULT_AVATAR, FIRST_NAMES, LAST_NAMES, MAFIA_RANKS, MALE_NAMES } from './constants';
import { formatRelativeName, formatRoleForGender } from './grammar';
import { STORY_ARCS } from './storyArcs';

const HIT_SKIN_TONES = ['#F0C9A9', '#DFB089', '#C88E63', '#A66E45', '#E8BD99'];
const HIT_HAIR_COLORS = ['#1C1917', '#3B281B', '#5C4033', '#27272A', '#6B7280'];
const HIT_HAIR_STYLES: AvatarConfig['hairStyle'][] = ['classico', 'slicked', 'cacheado', 'curto'];
const HIT_EYE_COLORS = ['#3B2F2F', '#2563EB', '#15803D', '#78350F'];

function buildHitTargetAvatar(rng: () => number, gender: 'M' | 'F' = 'M'): AvatarConfig {
  return {
    ...DEFAULT_AVATAR,
    gender,
    skinTone: pickRandom(HIT_SKIN_TONES, rng),
    hairColor: pickRandom(HIT_HAIR_COLORS, rng),
    hairStyle: pickRandom(HIT_HAIR_STYLES, rng),
    eyeColor: pickRandom(HIT_EYE_COLORS, rng),
    outfit: 'terno',
    facialHair: gender === 'M' && rng() < 0.4 ? 'por_fazer' : 'nenhum',
  };
}

const STATIC_EVENTS: GameEvent[] = [
  // ================= BEBÊ (1 - 3 anos) =================
  {
    id: 'bebe_primeiros_passos',
    title: 'Os Primeiros Passos na Sala',
    category: 'vida',
    minAge: 1,
    maxAge: 2,
    narrative:
      'A família colocou você no tapete da sala enquanto conversava à mesa. Você se apoiou na poltrona da sala para tentar caminhar sozinho.',
    choices: [
      {
        id: 'andar_firme',
        label: 'Soltar as mãos e caminhar até sua família',
        outcomeText: 'Você deu seus primeiros passos firmes pela sala, arrancando aplausos e sorrisos da casa inteira.',
        effects: { saude: 3, lealdade: 3, relationshipDelta: 5 },
      },
      {
        id: 'engatinhar_explorar',
        label: 'Engatinhar rápido para explorar os objetos da estante',
        outcomeText: 'Sua curiosidade precoce chamou a atenção da sua mãe, que deu risada ao ver você examinando tudo.',
        effects: { inteligencia: 3, relationshipDelta: 4 },
      },
    ],
  },
  {
    id: 'bebe_visita_padrinho',
    title: 'Visita dos Amigos do Pai',
    category: 'relacionamentos',
    minAge: 1,
    maxAge: 3,
    narrative:
      'Homens de terno escuro visitaram sua casa trazendo presentes e charutos para o seu pai. Um deles se aproximou do seu berço com um relógio dourado brilhando no bolso.',
    choices: [
      {
        id: 'sorrir_pegar',
        label: 'Sorrir e esticar a mãozinha para o relógio dourado',
        outcomeText: 'Os visitantes riram alto: "Esse garoto já sabe reconhecer o que tem valor!".',
        effects: { reputacao: 3, lealdade: 2, relationshipDelta: 5 },
      },
      {
        id: 'encarar_serio',
        label: 'Encarar o visitante em silêncio sem chorar',
        outcomeText: 'Seu pai ficou orgulhoso da sua calma diante de estranhos: "Tem o sangue frio da família".',
        effects: { inteligencia: 3, reputacao: 2, relationshipDelta: 6 },
      },
    ],
  },
  {
    id: 'bebe_primeiras_palavras',
    title: 'Primeiras Palavras à Mesa',
    category: 'vida',
    minAge: 2,
    maxAge: 3,
    narrative:
      'Durante o almoço de domingo em família, todos pararam para ouvir você tentar pronunciar suas primeiras palavras completas.',
    choices: [
      {
        id: 'chamar_pai',
        label: 'Apontar para a cabeceira da mesa e chamar pelo pai',
        outcomeText: 'Seu pai abriu um sorriso raro e ergueu você no colo na frente de toda a família.',
        effects: { lealdade: 4, relationshipDelta: 7 },
      },
      {
        id: 'pedir_comida',
        label: 'Bater a colherzinha na mesa pedindo mais',
        outcomeText: 'A família caiu na gargalhada com sua personalidade decidida desde pequeno.',
        effects: { saude: 3, reputacao: 2, relationshipDelta: 4 },
      },
    ],
  },

  // ================= INFÂNCIA (4 - 11 anos) =================
  {
    id: 'inf_brinquedo_vizinho',
    title: 'Disputa no Pátio',
    category: 'vida',
    minAge: 4,
    maxAge: 8,
    narrative:
      'Uma criança mais velha da vizinhança tomou seu carrinho de madeira à força e desafiou você na frente de outros garotos.',
    choices: [
      {
        id: 'enfrentar',
        label: 'Enfrentar e exigir de volta',
        outcomeText: 'Você não recuou. Recuperou o que era seu e impôs respeito no pátio.',
        effects: { saude: 3, reputacao: 5 },
      },
      {
        id: 'negociar',
        label: 'Propor uma troca vantajosa',
        outcomeText: 'Você convenceu o garoto a devolver o brinquedo em troca de duas figurinhas repetidas.',
        effects: { reputacao: 5, inteligencia: 3 },
      },
      {
        id: 'contar_pais',
        label: 'Observar e relatar aos seus pais',
        outcomeText: 'Seus pais resolveram o conflito com a família vizinha, evitando brigas maiores.',
        effects: { lealdade: 4, inteligencia: 2, reputacao: -2 },
      },
    ],
  },
  {
    id: 'inf_carteira_achada',
    title: 'A Carteira na Calçada',
    category: 'financas',
    minAge: 6,
    maxAge: 12,
    narrative:
      'Voltando da escola, você encontra uma carteira de couro caída perto da padaria com notas dobradas e um documento dentro.',
    choices: [
      {
        id: 'devolver',
        label: 'Devolver ao dono na padaria',
        outcomeText: 'O comerciante agradeceu sua honestidade e elogiou seu caráter.',
        effects: { cash: 40, reputacao: 5, lealdade: 4 },
      },
      {
        id: 'ficar_dinheiro',
        label: 'Guardar o dinheiro e deixar a carteira',
        outcomeText: 'Você embolsou as notas sem que ninguém visse. Foi sua primeira lição sobre oportunidades silenciosas.',
        effects: { cash: 180, reputacao: 2, suspicion: 2, lealdade: -3 },
      },
    ],
  },
  {
    id: 'inf_conselho_pai',
    title: 'Conversa à Mesa',
    category: 'relacionamentos',
    minAge: 7,
    maxAge: 13,
    narrative:
      'Durante o jantar, seu pai observou o movimento da rua pela janela e perguntou o que você pretende construir quando crescer.',
    choices: [
      {
        id: 'estudar_duro',
        label: 'Dizer que vai estudar e vencer pelo mérito',
        outcomeText: 'Ele sorriu com alívio e separou alguns livros antigos para você ler durante a temporada.',
        effects: { inteligencia: 6, relationshipDelta: 6 },
      },
      {
        id: 'poder_respeito',
        label: 'Dizer que ninguém vai mandar em você',
        outcomeText: 'Ele ficou pensativo, mas reconheceu sua ambição precoce e ensinou você a observar as pessoas.',
        effects: { reputacao: 6, lealdade: 2 },
      },
    ],
  },
  {
    id: 'bebe_resfriado_colo',
    title: 'Resfriado no Berço',
    category: 'saude',
    minAge: 1,
    maxAge: 3,
    narrative:
      'Uma mudança brusca de tempo deixou você corado e resfriado em casa. Seus pais prepararam um banho morno, mediram sua febre e ficaram ao lado do berço cuidando de você.',
    choices: [
      {
        id: 'acalmar_no_colo',
        label: 'Acalmar-se no colo enquanto seus pais cuidam de você',
        outcomeText: 'Você adormeceu tranquilo no quarto e amanheceu bem mais disposto.',
        effects: { saude: 1, felicidade: 3, relationshipDelta: 5 },
      },
      {
        id: 'chorar_manhoso',
        label: 'Chorar manhoso até seu pai embalar você pela sala',
        outcomeText: 'Seus pais passaram a noite revezando no quarto até a febre baixar completamente.',
        effects: { saude: -1, felicidade: 2, relationshipDelta: 4 },
      },
    ],
  },
  {
    id: 'inf_febre_estacional',
    title: 'Inverno Rigoroso em Casa',
    category: 'saude',
    minAge: 8,
    maxAge: 15,
    narrative:
      'Uma gripe forte atingiu a escola e você passou algumas rodadas de repouso no quarto com febre, sob os cuidados dos seus pais.',
    choices: [
      {
        id: 'descansar',
        label: 'Ficar de repouso em casa e tomar os remédios que seus pais deram',
        outcomeText: 'Seguindo o repouso direitinho em casa, você se recuperou bem e voltou às aulas.',
        effects: { saude: -2 },
      },
      {
        id: 'teimar',
        label: 'Teimar para sair do quarto e brincar na rua antes da hora',
        outcomeText: 'A recuperação demorou mais do que deveria, deixando seu corpo um pouco debilitado.',
        effects: { saude: -8 },
      },
    ],
  },

  // ================= ADOLESCÊNCIA (12 - 17 anos) =================
  {
    id: 'adol_entregas_noturnas',
    title: 'Bico na Mercearia do Bairro',
    category: 'crime',
    minAge: 13,
    maxAge: 17,
    narrative:
      'O dono da mercearia ofereceu pagamento extra para você entregar encomendas fechadas depois do horário, sem fazer perguntas.',
    choices: [
      {
        id: 'aceitar_bico',
        label: 'Aceitar as entregas sem perguntas',
        outcomeText: 'Você ganhou um bom dinheiro rápido e chamou atenção pela discrição.',
        effects: { cash: 850, reputacao: 6, lealdade: 4, suspicion: 6 },
      },
      {
        id: 'recusar_bico',
        label: 'Recusar e focar nos estudos',
        outcomeText: 'Você preferiu manter o nome limpo e dedicou suas noites às provas escolares.',
        effects: { inteligencia: 6, reputacao: 3 },
      },
    ],
  },
  {
    id: 'adol_briga_escola',
    title: 'Acerto de Contas no Colégio',
    category: 'vida',
    minAge: 12,
    maxAge: 17,
    narrative:
      'Um grupo de veteranos começou a cobrar pedágio dos alunos mais novos na saída da escola e cercou seu amigo.',
    choices: [
      {
        id: 'defender_amigo',
        label: 'Entrar na frente e defender seu amigo',
        outcomeText: 'A confusão rendeu hematomas, mas seu nome passou a ser respeitado nos corredores.',
        effects: { saude: 4, reputacao: 7, lealdade: 5 },
      },
      {
        id: 'negociar_acordo',
        label: 'Conversar com o líder do grupo em particular',
        outcomeText: 'Com lábia e sangue-frio, você evitou o confronto e criou um acordo de convivência.',
        effects: { reputacao: 7, inteligencia: 4 },
      },
      {
        id: 'recuar',
        label: 'Afastar-se e evitar problemas com a diretoria',
        outcomeText: 'Você evitou suspensão, mas seu amigo ficou magoado com a omissão.',
        effects: { inteligencia: 2, relationshipDelta: -8, reputacao: -4 },
      },
    ],
  },
  {
    id: 'adol_convite_clube',
    title: 'O Torneio de Xadrez e Boxe',
    category: 'vida',
    minAge: 14,
    maxAge: 17,
    narrative:
      'O centro comunitário abriu vagas para duas atividades extracurriculares nesta temporada.',
    choices: [
      {
        id: 'boxe',
        label: 'Treinar no ringue de boxe',
        outcomeText: 'Os treinos pesados moldaram sua resistência física e reflexos.',
        effects: { saude: 6 },
      },
      {
        id: 'xadrez',
        label: 'Entrar para o clube de xadrez e debates',
        outcomeText: 'Você aprendeu a antecipar três jogadas à frente dos adversários.',
        effects: { inteligencia: 6, reputacao: 3 },
      },
    ],
  },
  {
    id: 'inf_pai_cantina_omerta',
    title: 'Uma Conversa nos Fundos da Cantina',
    category: 'organizacao',
    minAge: 8,
    maxAge: 13,
    narrative:
      'Seu pai levou você até uma mesa reservada nos fundos de uma cantina tranquila, frequentada por velhos conhecidos dele. Ele apertou seu ombro e comentou em voz baixa: "Repare em quem fala pouco nesta sala — quase sempre são os que mais merecem atenção."',
    choices: [
      {
        id: 'ouvir_em_silencio',
        label: 'Observar em silêncio e guardar cada detalhe',
        outcomeText: 'Seu pai assentiu com discreta aprovação. Você aprendeu o valor de saber ouvir e observar o ambiente.',
        effects: { inteligencia: 4, lealdade: 5, reputacao: 3, fatherOrgRepDelta: 6, relationshipDelta: 8, trustDelta: 8 },
      },
      {
        id: 'perguntar_negocios',
        label: 'Perguntar como ele conquistou o respeito daqueles comerciantes',
        outcomeText: 'Ele baixou a voz e disse apenas que postura firme e palavra cumprida abrem mais portas do que qualquer barulho.',
        effects: { reputacao: 5, lealdade: 4, fatherOrgRepDelta: 5, relationshipDelta: 5 },
      },
    ],
  },
  {
    id: 'adol_pai_ronda_cobranca',
    title: 'Na Carona do Pai Pela Cidade',
    category: 'organizacao',
    minAge: 13,
    maxAge: 17,
    narrative:
      'No fim de tarde, seu pai pediu que você o acompanhasse enquanto passava em três estabelecimentos recolhendo envelopes fechados de antigos clientes. "Preste atenção em como as coisas funcionam de verdade por aqui", disse ele sem pressa.',
    choices: [
      {
        id: 'anotar_valores',
        label: 'Ajudar a conferir os envelopes e observar os comerciantes',
        outcomeText: 'Você acompanhou tudo em silêncio, entendeu a dinâmica daqueles acordos e ganhou ainda mais a confiança do seu pai.',
        effects: { cash: 220, inteligencia: 4, lealdade: 6, reputacao: 4, fatherOrgRepDelta: 8, relationshipDelta: 9 },
      },
      {
        id: 'vigiar_esquina',
        label: 'Ficar atento ao movimento da rua enquanto ele conversa',
        outcomeText: 'Sua atenção evitou um encontro inconveniente na calçada. Seu pai apenas assentiu, elogiando sua calma.',
        effects: { reputacao: 6, lealdade: 5, saude: 2, fatherOrgRepDelta: 8, relationshipDelta: 7 },
      },
      {
        id: 'questionar_metodo',
        label: 'Perguntar se não prefere negócios mais tranquilos',
        outcomeText: 'Ele suspirou e respondeu que estudar e construir negócios próprios sempre será um caminho respeitável.',
        effects: { inteligencia: 5, relationshipDelta: -2 },
      },
    ],
  },
  {
    id: 'adol_feira_negocios',
    title: 'Comércio Improvisado no Pátio',
    category: 'financas',
    minAge: 12,
    maxAge: 16,
    narrative:
      'Colegas da escola estão procurando revistas raras, figurinhas e peças de bicicleta que você sabe onde conseguir barato perto do centro.',
    choices: [
      {
        id: 'revender_margem',
        label: 'Organizar revenda com margem no intervalo',
        outcomeText: 'Você descobriu o gosto pelo lucro próprio e juntou suas primeiras economias.',
        effects: { cash: 190, inteligencia: 3, reputacao: 3 },
      },
      {
        id: 'formar_dupla',
        label: 'Convidar um amigo para dividir as entregas',
        outcomeText: 'O trabalho em equipe rendeu menos no bolso, mas fortaleceu sua rede de confiança.',
        effects: { cash: 110, lealdade: 4, addAlly: true },
      },
    ],
  },

  // ================= JUVENTUDE & VIDA ADULTA COMUM (18+ livre) =================
  {
    id: 'adulto_velho_amigo_oportunidade',
    title: 'Um Velho Amigo Oferece uma Oportunidade',
    category: 'financas',
    minAge: 18,
    requiresFree: true,
    narrative:
      'Um amigo de infância reapareceu com uma proposta para investir juntos em um lote de mercadorias importadas fora do radar fiscal.',
    choices: [
      {
        id: 'investir_junto',
        label: 'Entrar com $2.500 na operação',
        outcomeText: 'O lote foi vendido em poucas rodadas e rendeu lucro expressivo, embora com leve risco fiscal.',
        effects: { cash: 4200, reputacao: 4, suspicion: 8 },
        failChance: 0.28,
        failOutcomeText: 'A carga ficou retida na alfândega e você perdeu parte do capital investido.',
        failEffects: { cash: -2500, suspicion: 12 },
      },
      {
        id: 'oferecer_consultoria',
        label: 'Cobrar apenas pela intermediação de contatos',
        outcomeText: 'Você não arriscou dinheiro próprio e ainda garantiu comissão e confiança.',
        effects: { cash: 1200, reputacao: 4, inteligencia: 3 },
      },
      {
        id: 'recusar_oportunidade',
        label: 'Recusar e manter distância de esquemas',
        outcomeText: 'Você manteve sua ficha imaculada e seguiu sua rotina sem sobressaltos.',
        effects: { lealdade: 2, suspicion: -3 },
      },
    ],
  },
  {
    id: 'adulto_familiar_descobre',
    title: 'Um Familiar Descobre Sua Vida Paralela',
    category: 'relacionamentos',
    minAge: 19,
    requiresOrg: true,
    narrative:
      'Um parente próximo encontrou anotações comprometedoras e confrontou você sobre suas conexões com a máfia.',
    choices: [
      {
        id: 'explicar_protecao',
        label: 'Explicar que faz tudo para proteger a família',
        outcomeText: 'A conversa foi tensa, mas a sinceridade parcial preservou o vínculo entre vocês.',
        effects: { reputacao: 3, relationshipDelta: -4, trustDelta: -5 },
      },
      {
        id: 'negar_tudo',
        label: 'Negar tudo e inventar uma justificativa empresarial',
        outcomeText: 'Você manteve a fachada limpa, ainda que uma sombra de dúvida tenha permanecido.',
        effects: { inteligencia: 3, trustDelta: -10 },
      },
      {
        id: 'presente_silencio',
        label: 'Ajudar financeiramente o familiar e pedir discrição',
        outcomeText: 'O apoio material resolveu problemas urgentes da casa e garantiu silêncio.',
        effects: { cash: -3000, relationshipDelta: 8, trustDelta: 4 },
      },
    ],
  },
  {
    id: 'adulto_chefe_conversa',
    title: 'O Chefe da Máfia Quer Conversar',
    category: 'organizacao',
    minAge: 18,
    requiresOrg: true,
    minOrgRank: 'Caporegime',
    requiresFree: true,
    narrative:
      'Um emissário trouxe um recado selado: a cúpula da sua Família convocou você para uma conversa reservada nos fundos de uma cantina.',
    choices: [
      {
        id: 'aceitar_missao_dificil',
        label: 'Aceitar uma tarefa delicada de cobrança',
        outcomeText: 'Você conduziu a cobrança com firmeza cirúrgica e ganhou elogios diretos da cúpula.',
        effects: { cash: 7500, reputacao: 4, lealdade: 3, suspicion: 14 },
        failChance: 0.27,
        failOutcomeText: 'A operação virou emboscada policial. Você escapou ferido e sua ficha esquentou.',
        failEffects: {
          saude: -15,
          suspicion: 22,
          addCharge: 'Extorsão em associação mafiosa',
          chargeIsOrganizedCrime: true,
        },
      },
      {
        id: 'sugerir_acordo',
        label: 'Sugerir uma estratégia diplomática com rivais',
        outcomeText: 'Sua leitura política impressionou os conselheiros e fortaleceu sua reputação estratégica.',
        effects: { inteligencia: 4, reputacao: 3, lealdade: 2 },
      },
      {
        id: 'pedir_protecao_negocio',
        label: 'Aproveitar para pedir respaldo aos seus negócios',
        outcomeText: 'O chefe autorizou o uso do nome da família em suas negociações locais.',
        effects: { reputacao: 3, cash: 2600, lealdade: 2 },
      },
    ],
  },
  {
    id: 'adulto_rival_ameaca_negocios',
    title: 'Um Rival Ameaça Seus Negócios',
    category: 'negocios',
    minAge: 20,
    requiresBusiness: true,
    requiresFree: true,
    narrative:
      'Homens ligados a um grupo concorrente deixaram um recado na porta de um dos seus estabelecimentos exigindo parte do faturamento.',
    choices: [
      {
        id: 'resistir_forca',
        label: 'Reforçar a segurança e expulsar os cobradores',
        outcomeText: 'Sua equipe intimidou os invasores e mostrou que seus estabelecimentos não pagam pedágio.',
        effects: { cash: -4500, reputacao: 8, saude: 3, suspicion: 8 },
        failChance: 0.25,
        failOutcomeText: 'Houve depredação na fachada antes da chegada dos seguranças.',
        failEffects: { cash: -11000, businessDeltaValue: -8000, saude: -6 },
      },
      {
        id: 'negociar_divisao',
        label: 'Convidar o rival para negociar uma divisão justa',
        outcomeText: 'Um acordo pragmático evitou perdas maiores e garantiu estabilidade operacional.',
        effects: { cash: -2500, inteligencia: 4, reputacao: 5 },
      },
      {
        id: 'acionar_autoridades',
        label: 'Registrar denúncia anônima na delegacia',
        outcomeText: 'A ronda policial afastou os extorsionários, embora as ruas tenham notado a jogada.',
        effects: { suspicion: -6, reputacao: -4, lealdade: -5 },
      },
    ],
  },
  {
    id: 'adulto_funcionario_desvio',
    title: 'Desvio no Caixa da Empresa',
    category: 'negocios',
    minAge: 20,
    requiresBusiness: true,
    narrative:
      'A auditoria interna apontou que um gerente de confiança desviou valores do caixa nas últimas rodadas.',
    choices: [
      {
        id: 'demitir_recuperar',
        label: 'Exigir devolução imediata e demitir por justa causa',
        outcomeText: 'Você recuperou boa parte do valor e impôs disciplina rígida sobre toda a equipe.',
        effects: { cash: 4500, reputacao: 5, inteligencia: 3 },
      },
      {
        id: 'converter_divida',
        label: 'Perdoar a demissão em troca de lealdade absoluta',
        outcomeText: 'O funcionário, em dívida moral com você, tornou-se um informante fiel.',
        effects: { cash: -2000, lealdade: 5, reputacao: 4 },
      },
      {
        id: 'processar_justica',
        label: 'Entregar às autoridades e reforçar controles',
        outcomeText: 'A empresa mostrou conformidade legal irrepreensível perante os órgãos fiscais.',
        effects: { cash: -1500, suspicion: -7, reputacao: 3 },
      },
    ],
  },
  {
    id: 'adulto_concorrente_compra',
    title: 'Proposta de Aquisição',
    category: 'negocios',
    minAge: 22,
    requiresBusiness: true,
    narrative:
      'Um investidor interessado em expandir no setor ofereceu uma quantia generosa para comprar participações em suas operações.',
    choices: [
      {
        id: 'vender_participacao',
        label: 'Aceitar aporte minoritário (+$28.000 em caixa)',
        outcomeText: 'O capital novo injetou fôlego financeiro imediato em sua conta.',
        effects: { cash: 28000, inteligencia: 3, reputacao: 4 },
      },
      {
        id: 'recusar_autonomia',
        label: 'Recusar e manter controle total',
        outcomeText: 'Você preservou 100% da autonomia estratégica e aumentou sua reputação empresarial.',
        effects: { reputacao: 5, businessDeltaValue: 12000 },
      },
    ],
  },
  {
    id: 'adulto_aliado_sociedade',
    title: 'Um Aliado Oferece Sociedade',
    category: 'financas',
    minAge: 21,
    requiresFree: true,
    narrative:
      'Um parceiro influente convidou você para financiar a abertura de uma rota comercial altamente lucrativa.',
    choices: [
      {
        id: 'entrar_socio',
        label: 'Investir $12.000 na sociedade',
        outcomeText: 'A parceria superou as expectativas e multiplicou seu retorno.',
        effects: { cash: 26000, reputacao: 6, addAlly: true },
        failChance: 0.3,
        failOutcomeText: 'Problemas logísticos atrasaram os embarques e reduziram o retorno.',
        failEffects: { cash: -8000, reputacao: 2 },
      },
      {
        id: 'declinar_educadamente',
        label: 'Agradecer e manter foco nos projetos atuais',
        outcomeText: 'Você manteve reserva de caixa segura para emergências.',
        effects: { inteligencia: 2 },
      },
    ],
  },
  {
    id: 'adulto_policia_investiga_org',
    title: 'Força-Tarefa no Calcanhar',
    category: 'policia',
    minAge: 18,
    requiresOrg: true,
    minOrgRank: 'Subchefe',
    requiresFree: true,
    narrative:
      'Fontes internas vazaram que uma força-tarefa federal começou a mapear os fluxos financeiros da sua Família e prepara mandados.',
    choices: [
      {
        id: 'queimar_arquivos',
        label: 'Reorganizar registros e silenciar pontas soltas',
        outcomeText: 'A limpeza rápida atrasou o trabalho dos investigadores por várias rodadas.',
        effects: { cash: -8000, suspicion: -14, inteligencia: 4 },
        failChance: 0.25,
        failOutcomeText: 'Agentes interceptaram parte dos arquivos durante o transporte!',
        failEffects: {
          cash: -8000,
          suspicion: 22,
          addCharge: 'Associação mafiosa e destruição de provas',
          chargeIsOrganizedCrime: true,
        },
      },
      {
        id: 'subornar_informante',
        label: 'Pagar por informações dentro da delegacia',
        outcomeText: 'Você descobriu exatamente quem está sob escuta e reduziu sua exposição.',
        effects: { cash: -14000, suspicion: -20, reputacao: 5 },
        failChance: 0.3,
        failOutcomeText: 'O contato era armadilha de contrainteligência! Mandado expedido imediatamente.',
        failEffects: {
          cash: -14000,
          suspicion: 28,
          addCharge: 'Corrupção ativa e associação criminosa',
          chargeIsOrganizedCrime: true,
        },
      },
      {
        id: 'manter_calma',
        label: 'Seguir operando normalmente com discrição',
        outcomeText: 'A falta de movimentos bruscos manteve sua rotina estável, mas a pressão continua.',
        effects: { suspicion: 8, lealdade: 3 },
      },
    ],
  },

  // ================= EVENTOS NA PRISÃO =================
  {
    id: 'prisao_lider_cela',
    title: 'Hierarquia Atrás das Grades',
    category: 'policia',
    minAge: 18,
    requiresImprisoned: true,
    narrative:
      'Um detento influente no pavilhão testou sua postura durante o banho de sol para saber se você tem respaldo fora dos muros.',
    choices: [
      {
        id: 'impor_postura',
        label: 'Manter postura firme e impor respeito',
        outcomeText: 'Sua frieza convenceu os outros internos. Você conquistou espaço no pavilhão.',
        effects: { saude: 3, reputacao: 7 },
      },
      {
        id: 'negociar_favores',
        label: 'Oferecer contatos e suprimentos de fora',
        outcomeText: 'Com dinheiro circulando na cantina, você garantiu aliados dentro da ala.',
        effects: { cash: -3500, reputacao: 5, lealdade: 4 },
      },
      {
        id: 'ficar_isolado',
        label: 'Ficar na sua e cumprir o tempo em silêncio',
        outcomeText: 'Você evitou confusões e reforçou seu bom comportamento para revisão penal.',
        effects: { inteligencia: 3, suspicion: -4 },
      },
    ],
  },
  {
    id: 'prisao_recado_rua',
    title: 'Bilhete da Família na Prisão',
    category: 'organizacao',
    minAge: 18,
    requiresImprisoned: true,
    requiresOrg: true,
    minOrgRank: 'Caporegime',
    narrative:
      'Um visitante discreto entregou uma mensagem codificada da Família pedindo sua decisão sobre uma disputa de rua.',
    choices: [
      {
        id: 'comandar_de_dentro',
        label: 'Enviar ordens estratégicas da cela',
        outcomeText: 'Mesmo preso, suas instruções foram executadas com precisão e renderam parte dos ganhos.',
        effects: { cash: 12000, reputacao: 7, suspicion: 8 },
      },
      {
        id: 'pedir_protecao_familia',
        label: 'Pedir apenas que protejam sua família lá fora',
        outcomeText: 'A família cumpriu o código de honra e manteve seus parentes em segurança.',
        effects: { lealdade: 8, relationshipDelta: 8 },
      },
    ],
  },

  // ================= EVENTOS DE SAÚDE / MATURIDADE =================
  {
    id: 'adulto_checkup_saude',
    title: 'Ritmo Intenso Demais',
    category: 'saude',
    minAge: 35,
    requiresFree: true,
    narrative:
      'Anos de noites mal dormidas, charutos e tensão cobraram um sinal de alerta no seu corpo.',
    choices: [
      {
        id: 'tratamento_particular',
        label: 'Contratar médico particular e retomar treinos',
        outcomeText: 'O acompanhamento médico e físico estabilizou seu vigor.',
        effects: { cash: -4000, saude: 14 },
      },
      {
        id: 'ignorar_sintomas',
        label: 'Ignorar e continuar no mesmo ritmo',
        outcomeText: 'O cansaço crônico reduziu sua disposição física ao longo das rodadas.',
        effects: { saude: -12 },
      },
    ],
  },
  {
    id: 'adulto_convite_politica',
    title: 'Jantar Beneficente em Atlantic',
    category: 'vida',
    minAge: 28,
    requiresFree: true,
    narrative:
      'Empresários e autoridades locais convidaram você para um jantar de gala para financiar obras culturais da cidade.',
    choices: [
      {
        id: 'doar_generosamente',
        label: 'Fazer doação de $15.000 em nome próprio',
        outcomeText: 'Sua foto saiu nas colunas sociais, reduzindo a desconfiança pública sobre suas fontes de renda.',
        effects: { cash: -15000, reputacao: 8, suspicion: -12 },
      },
      {
        id: 'fazer_contatos',
        label: 'Comparecer apenas para estreitar laços',
        outcomeText: 'Você trocou cartões com juízes e secretários sem abrir o bolso.',
        effects: { cash: -800, reputacao: 4, inteligencia: 3 },
      },
    ],
  },

  // ================= EVENTOS CATALISADORES DA MÁFIA PARA CIVIS (18+ SEM MÁFIA) =================
  {
    id: 'civil_ndrangheta_roubo_carro_garagem',
    title: 'Invasão na Madrugada',
    category: 'crime',
    minAge: 18,
    requiresNoOrg: true,
    requiresFree: true,
    narrative:
      'No meio da madrugada, o barulho do portão arrombado acordou a casa inteira. Homens armados da \'Ndrangheta invadiram a garagem levando o seu carro e avisaram, rindo, que ali quem não tem costas quentes não segura o que conquista.',
    choices: [
      {
        id: 'jurar_camorra_retaliar',
        label: 'Buscar ajuda da Camorra para recuperar o carro',
        outcomeText:
          'Você acompanhou os homens da Camorra até um galpão na zona portuária. O carro voltou para sua garagem ainda naquela noite, e a Família passou a respeitar sua coragem.',
        effects: {
          orgRepDelta: { orgId: 'camorra', amount: 18 },
          reputacao: 8,
          cash: 2000,
          suspicion: 6,
        },
      },
      {
        id: 'negociar_ndrangheta',
        label: 'Ir pessoalmente ao galpão da \'Ndrangheta propor um acordo',
        outcomeText:
          'O encarregado da \'Ndrangheta se surpreendeu com a sua frieza ao aparecer no reduto deles. Depois de você ajudar em um transporte noturno, ele devolveu as chaves do carro e guardou o seu nome.',
        effects: {
          orgRepDelta: { orgId: 'ndrangheta', amount: 18 },
          reputacao: 8,
          cash: 1500,
          suspicion: 7,
        },
      },
      {
        id: 'chamar_policia_civil',
        label: 'Registrar boletim de ocorrência na delegacia e seguir pela lei',
        outcomeText:
          'Na delegacia, o escrivão mal olhou nos seus olhos ao ouvir o nome do clã calabreso. O caso foi engavetado e você amargou o prejuízo sozinho.',
        effects: { stealVehicle: true, cash: -2500, felicidade: -12, reputacao: -4 },
      },
    ],
  },
  {
    id: 'civil_extorsao_ndrangheta',
    title: 'Portas Fechadas na Sua Quadra',
    category: 'organizacao',
    minAge: 18,
    requiresNoOrg: true,
    requiresFree: true,
    narrative:
      'Logo cedo, homens de sobretudo da \'Ndrangheta pararam carros pretos na rua do seu trabalho e começaram a exigir uma taxa mensal de quem quisesse abrir as portas em paz.',
    choices: [
      {
        id: 'servico_ndrangheta',
        label: 'Oferecer-se para recolher os valores dos atrasados no quarteirão',
        outcomeText:
          'Em vez de abaixar a cabeça, você negociou direto com o encarregado da \'Ndrangheta. Recebeu uma comissão generosa e ganhou moral entre os calabreses.',
        effects: {
          orgRepDelta: { orgId: 'ndrangheta', amount: 16 },
          reputacao: 7,
          cash: 1800,
          suspicion: 5,
        },
      },
      {
        id: 'apoio_camorra',
        label: 'Avisar discretamente os contatos da Camorra',
        outcomeText:
          'Em poucas horas, os homens da Camorra apareceram na esquina e os cobradores recuaram. Você foi recompensado pela informação certeira.',
        effects: {
          orgRepDelta: { orgId: 'camorra', amount: 16 },
          reputacao: 6,
          inteligencia: 3,
          cash: 1400,
        },
      },
      {
        id: 'pagar_pedagio_civil',
        label: 'Pagar a quantia exigida para evitar confusão',
        outcomeText:
          'Você entregou o dinheiro sem discutir e voltou para dentro com um nó na garganta, sabendo que a paz naquela rua tinha preço.',
        effects: { cash: -2000, felicidade: -8, reputacao: -3 },
      },
    ],
  },
];

function pickRandom<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)];
}

export function getEventTemplateKey(eventId: string): string {
  return eventId.split('__')[0];
}

export function buildProceduralEvents(state: GameState, rng: () => number): GameEvent[] {
  const events: GameEvent[] = [];
  const age = state.character.age;
  const month = state.character.currentMonth || 1;
  const stamp = `${age}_${month}_${Math.floor(rng() * 10000)}`;
  const npcName = `${pickRandom(FIRST_NAMES, rng)} ${pickRandom(LAST_NAMES, rng)}`;
  const aliveRelations = state.relationships.filter((r) => r.alive);
  const pickedRel = aliveRelations.length > 0 ? pickRandom(aliveRelations, rng) : null;
  const playerOrg = state.membership
    ? state.organizations.find((o) => o.id === state.membership?.orgId)
    : null;
  const rivalOrgs = state.organizations.filter((o) => o.id !== state.membership?.orgId);
  const rivalOrg = rivalOrgs.length > 0 ? pickRandom(rivalOrgs, rng) : state.organizations[0];
  const ownedBiz = state.businesses.length > 0 ? pickRandom(state.businesses, rng) : null;
  const territory = pickRandom(state.territories, rng);

  const father = state.relationships.find((r) => r.role === 'Pai' && r.alive);
  const mother = state.relationships.find((r) => r.role === 'Mãe' && r.alive);
  const fatherOrg = father?.orgId
    ? state.organizations.find((o) => o.id === father.orgId)
    : null;
  const fatherProf = father?.profession || 'Trabalhador Autônomo';
  const motherProf = mother?.profession || 'Profissional Liberal';

  // ============================================================================
  // 1-3 ANOS (BEBÊ) — ORIGEM FAMILIAR & PRIMEIROS PASSOS
  // ============================================================================
  if (age >= 1 && age <= 3) {
    const parentName = mother
      ? formatRelativeName(mother)
      : father
      ? formatRelativeName(father)
      : 'sua família';

    events.push(
      {
        id: `proc_tpl_bebe_blocos__${stamp}`,
        title: 'Curiosidade no Berço',
        category: 'vida',
        narrative: `Você está em casa, sobre o tapete da sala de estar, sob o olhar atento de ${parentName}, quando encontra blocos de madeira coloridos e um chaveiro antigo.`,
        choices: [
          {
            id: 'empilhar_blocos',
            label: 'Tentar empilhar os blocos de madeira',
            outcomeText: 'Você montou uma pequena torre antes de derrubá-la rindo, estimulando sua coordenação.',
            effects: { inteligencia: 3, saude: 2 },
          },
          {
            id: 'chamar_atencao',
            label: 'Bater palmas e chamar a atenção da família',
            outcomeText: `${parentName} pegou você no colo com carinho, fortalecendo o afeto em casa.`,
            effects: { lealdade: 3, relationshipDelta: 5, targetRelationshipId: mother?.id || father?.id },
          },
        ],
      },
      {
        id: `proc_tpl_bebe_primeiras_palavras__${stamp}`,
        title: 'Primeiros Sons na Mesa de Jantar',
        category: 'relacionamentos',
        narrative: `Durante o almoço em família com ${parentName}, você tentou repetir as palavras que os adultos falavam à mesa.`,
        choices: [
          {
            id: 'falar_familia',
            label: 'Balbuciar o nome dos pais com entusiasmo',
            outcomeText: 'Toda a mesa comemorou suas primeiras sílabas claras com abraços.',
            effects: { inteligencia: 3, felicidade: 4, relationshipDelta: 6, targetRelationshipId: father?.id || mother?.id },
          },
          {
            id: 'apontar_objetos',
            label: 'Apontar para os objetos da mesa pedindo cada um',
            outcomeText: 'Sua curiosidade precoce chamou a atenção de todos em casa.',
            effects: { inteligencia: 4, saude: 1 },
          },
        ],
      },
      {
        id: `proc_tpl_bebe_passeio_praca__${stamp}`,
        title: 'Manhã de Sol na Praça do Bairro',
        category: 'saude',
        narrative: `${parentName} levou você no carrinho para tomar sol na pracinha perto de casa, onde outros moradores conversavam nos bancos.`,
        choices: [
          {
            id: 'engatinhar_grama',
            label: 'Caminhar com passos firmes pela grama',
            outcomeText: 'O ar puro e o exercício deixaram você mais forte e disposto.',
            effects: { saude: 4, felicidade: 3 },
          },
          {
            id: 'observar_movimento',
            label: 'Observar atentamente os carros e comerciantes',
            outcomeText: 'Você ficou encantado com o movimento urbano ao redor da praça.',
            effects: { inteligencia: 3, felicidade: 2 },
          },
        ],
      },
      {
        id: `proc_tpl_bebe_livro_figuras__${stamp}`,
        title: 'Álbum de Figuras Coloridas',
        category: 'vida',
        narrative: `${mother ? formatRelativeName(mother) : parentName} abriu um livro infantil ilustrado no sofá para ensinar você a reconhecer animais e formas.`,
        choices: [
          {
            id: 'apontar_figuras',
            label: 'Apontar para cada figura que ela pergunta',
            outcomeText: 'Você acertou quase todas as páginas e recebeu muitos elogios.',
            effects: { inteligencia: 4, relationshipDelta: 5, targetRelationshipId: mother?.id },
          },
          {
            id: 'virar_paginas',
            label: 'Folhear o livro inteiro procurando novidades',
            outcomeText: 'Sua memória visual começou a se desenvolver rapidamente.',
            effects: { inteligencia: 3, felicidade: 3 },
          },
        ],
      }
    );

    if (father && fatherOrg) {
      const fatherDisplay = formatRelativeName(father);
      // Origem Familiar Mafiosa (1-3 anos)
      events.push(
        {
          id: `proc_tpl_bebe_mafia_colo_pai__${stamp}`,
          title: `No Colo de ${fatherDisplay}`,
          category: 'organizacao',
          narrative: `Era tarde da noite quando ${fatherDisplay} chegou de uma reunião da ${fatherOrg.name}. Antes mesmo de tirar o paletó, ele pegou você no colo perto da janela enquanto dois homens fumavam em silêncio na calçada.`,
          choices: [
            {
              id: 'rir_segurar_lapela',
              label: 'Rir e segurar o anel dourado na mão dele',
              outcomeText: `${fatherDisplay} abriu um sorriso largo e disse aos amigos lá fora que você já puxou o gosto pelas coisas finas.`,
              effects: {
                saude: 2,
                lealdade: 4,
                fatherOrgRepDelta: 3,
                relationshipDelta: 6,
                targetRelationshipId: father.id,
              },
            },
            {
              id: 'observar_soldados',
              label: 'Ficar quietinho olhando os carros escuros na rua',
              outcomeText: 'Seu pai acariciou sua cabeça e comentou que você já tem o olhar calmo e atento dele.',
              effects: {
                inteligencia: 3,
                fatherOrgRepDelta: 2,
                relationshipDelta: 5,
                targetRelationshipId: father.id,
              },
            },
          ],
        },
        {
          id: `proc_tpl_bebe_mafia_visita_padrinho__${stamp}`,
          title: `Presente de ${fatherOrg.leader}`,
          category: 'organizacao',
          narrative: `Dois conhecidos antigos do seu pai bateram à porta trazendo uma caixa de veludo enviada por ${fatherOrg.leader} para desejar saúde ao caçula da casa.`,
          choices: [
            {
              id: 'estender_mao',
              label: 'Estender a mãozinha sem chorar diante dos visitantes',
              outcomeText: 'Os visitantes trocaram um olhar satisfeito e disseram que você não se assusta fácil.',
              effects: { lealdade: 4, reputacao: 2, fatherOrgRepDelta: 4 },
            },
            {
              id: 'brincar_caixa',
              label: 'Abrir e fechar a tampa de veludo rindo',
              outcomeText: 'O ambiente sério da sala se desfez em risadas sinceras entre os amigos do seu pai.',
              effects: { felicidade: 4, relationshipDelta: 5, targetRelationshipId: father.id },
            },
          ],
        }
      );
    } else {
      // Origem Familiar Civil (1-3 anos)
      events.push(
        {
          id: `proc_tpl_bebe_civil_rotina_pais__${stamp}`,
          title: 'Manhã de Café em Casa',
          category: 'vida',
          narrative: `O cheiro de café passado encheu a cozinha antes do sol nascer. Seu pai se arrumava para o turno como ${fatherProf} enquanto sua mãe separava o material de ${motherProf} sobre a mesa.`,
          choices: [
            {
              id: 'imitar_gestos',
              label: 'Tentar imitar os gestos deles se arrumando',
              outcomeText: 'Os dois caíram na risada com a sua tentativa e começaram a rotina bem mais leves.',
              effects: { inteligencia: 3, felicidade: 4, relationshipDelta: 6, targetRelationshipId: father?.id || mother?.id },
            },
            {
              id: 'pedir_colo_despedida',
              label: 'Esticar os braços pedindo um abraço antes da saída',
              outcomeText: 'Você recebeu um abraço apertado que deixou a manhã inteira cheia de carinho.',
              effects: { lealdade: 4, saude: 2, relationshipDelta: 6, targetRelationshipId: mother?.id || father?.id },
            },
          ],
        },
        {
          id: `proc_tpl_bebe_civil_sirenes_rua__${stamp}`,
          title: 'Luzes e Sirenes na Janela',
          category: 'vida',
          narrative: `De madrugada, motores roncando alto e sirenes cortaram a rua do bairro. Seus pais correram para fechar as venezianas e embalaram você no quarto até o silêncio voltar.`,
          choices: [
            {
              id: 'acalmar_no_colo',
              label: 'Dormir de novo ouvindo a voz calma da sua mãe',
              outcomeText: 'No colo dela, o barulho lá fora ficou distante e você pegou no sono tranquilo.',
              effects: { saude: 3, lealdade: 3, relationshipDelta: 5, targetRelationshipId: mother?.id },
            },
            {
              id: 'espiar_fresta',
              label: 'Ficar olhando o reflexo das luzes na parede',
              outcomeText: 'As luzes azuis e vermelhas passando pela fresta da cortina prenderam sua atenção até você adormecer.',
              effects: { inteligencia: 3, felicidade: 2 },
            },
          ],
        }
      );
    }
  }

  // ============================================================================
  // 4-8 ANOS (CRIANÇA) — INFÂNCIA DEFINIDA PELA ORIGEM FAMILIAR
  // ============================================================================
  if (age >= 4 && age <= 8) {
    events.push(
      {
        id: `proc_tpl_crianca_bolinha_gude__${stamp}`,
        title: `Torneio de Bolinhas de Gude com ${npcName}`,
        category: 'vida',
        narrative: `As crianças da rua organizaram uma disputa de bolinhas de gude na calçada da pracinha, e ${npcName} desafiou você para a rodada principal.`,
        choices: [
          {
            id: 'competir_vencer',
            label: 'Mirar com precisão para vencer a rodada',
            outcomeText: 'Sua mira garantiu vitória e respeito entre os garotos da vizinhança.',
            effects: { saude: 3, reputacao: 3 },
          },
          {
            id: 'organizar_regras',
            label: 'Organizar as regras e guardar as apostas de figurinhas',
            outcomeText: 'Você mostrou liderança precoce e saiu com o bolso cheio de figurinhas raras.',
            effects: { inteligencia: 4, reputacao: 2 },
          },
        ],
      },
      {
        id: `proc_tpl_crianca_bicicleta__${stamp}`,
        title: 'Corrida de Bicicleta sem Rodinhas',
        category: 'saude',
        narrative: `Na ladeira tranquila do bairro, seus colegas apostaram quem conseguia descer equilibrando a bicicleta sem colocar o pé no chão.`,
        choices: [
          {
            id: 'descer_rapido',
            label: 'Descer a ladeira a toda velocidade',
            outcomeText: 'Você manteve o equilíbrio até o fim da rua e comemorou com a turma!',
            effects: { saude: 4, reputacao: 3, felicidade: 3 },
          },
          {
            id: 'treinar_freio',
            label: 'Testar os freios e fazer curvas calculadas',
            outcomeText: 'Você completou o percurso com segurança e controle impecável.',
            effects: { inteligencia: 3, saude: 3 },
          },
        ],
      },
      {
        id: `proc_tpl_crianca_escola_leitura__${stamp}`,
        title: 'Desafio de Leitura e Tabuada na Escola',
        category: 'vida',
        narrative: `A professora propôs um campeonato de perguntas rápidas de matemática e leitura valendo medalha de destaque da turma.`,
        choices: [
          {
            id: 'estudar_vencer',
            label: 'Levantar a mão e responder primeiro',
            outcomeText: 'Você gabaritou as contas no quadro e levou o prêmio da sala.',
            effects: { inteligencia: 5, reputacao: 2, felicidade: 3 },
          },
          {
            id: 'ajudar_colega',
            label: `Sussurrar dicas para ajudar ${npcName}`,
            outcomeText: `${npcName} escapou do castigo e prometeu ser seu aliado fiel no recreio.`,
            effects: { lealdade: 4, reputacao: 3, addAlly: true },
          },
        ],
      },
      {
        id: `proc_tpl_crianca_esconderijo__${stamp}`,
        title: 'Cabana Secreta no Terreno Baldio',
        category: 'vida',
        narrative: `Você e as crianças da quadra encontraram tábuas e lonas para montar um forte secreto nos fundos do quarteirão.`,
        choices: [
          {
            id: 'desenhar_planta',
            label: 'Desenhar o plano do forte e criar uma senha de entrada',
            outcomeText: 'O esconderijo ficou firme e só entrava quem sabia a senha que você criou.',
            effects: { inteligencia: 4, reputacao: 3 },
          },
          {
            id: 'carregar_madeira',
            label: 'Carregar as tábuas mais pesadas para erguer as paredes',
            outcomeText: 'O esforço físico deixou você mais resistente e respeitado pelo grupo.',
            effects: { saude: 4, lealdade: 3 },
          },
        ],
      }
    );

    if (father && fatherOrg) {
      // Origem Familiar Mafiosa (4-8 anos)
      events.push(
        {
          id: `proc_tpl_crianca_mafia_jantar_capos__${stamp}`,
          title: 'Jantar Reservado na Sala de Estar',
          category: 'organizacao',
          narrative: `Três amigos antigos do seu pai, todos ligados à ${fatherOrg.name}, vieram jantar lá em casa. Depois da sobremesa, eles abaixaram a voz para conversar sobre ruas e negócios com ${formatRelativeName(father)}.`,
          choices: [
            {
              id: 'servir_agua_silencio',
              label: 'Cumprimentar cada visita com educação e não interromper',
              outcomeText: `Um dos veteranos colocou uma nota no seu bolso e comentou com ${formatRelativeName(father)} que você já sabe se comportar em uma mesa séria.`,
              effects: {
                cash: 50,
                lealdade: 4,
                reputacao: 3,
                fatherOrgRepDelta: 5,
                relationshipDelta: 6,
                targetRelationshipId: father.id,
              },
            },
            {
              id: 'escutar_nomes_mapas',
              label: 'Prestar atenção nos assuntos que os adultos comentam',
              outcomeText: `Mesmo sem falar nada, você guardou na memória o jeito reservado e calculado como os amigos do seu pai conversam.`,
              effects: {
                inteligencia: 4,
                fatherOrgRepDelta: 4,
                relationshipDelta: 5,
                targetRelationshipId: father.id,
              },
            },
          ],
        },
        {
          id: `proc_tpl_crianca_mafia_sobrenome_escola__${stamp}`,
          title: `O Sobrenome ${state.character.lastName} no Portão`,
          category: 'organizacao',
          narrative: `Na saída da escola, um garoto bem mais velho tentou tomar o seu lanche, mas parou no meio do gesto quando outro aluno cochichou quem era o seu pai, ${formatRelativeName(father)}.`,
          choices: [
            {
              id: 'impor_respeito_cla',
              label: 'Encarar o garoto e mandá-lo deixar sua turma em paz',
              outcomeText: 'Ele deu meia-volta sem dizer uma palavra, e seus colegas passaram a olhar para você com outro respeito.',
              effects: { reputacao: 4, lealdade: 3, fatherOrgRepDelta: 4 },
            },
            {
              id: 'contar_ao_pai',
              label: 'Contar a história para seu pai no jantar',
              outcomeText: `${formatRelativeName(father)} ouviu calado e disse que respeito de verdade se conquista sem precisar gritar.`,
              effects: {
                inteligencia: 4,
                lealdade: 4,
                fatherOrgRepDelta: 4,
                relationshipDelta: 6,
                targetRelationshipId: father.id,
              },
            },
          ],
        },
        {
          id: `proc_tpl_crianca_mafia_relogio_pai__${stamp}`,
          title: `Conversa de Fim de Tarde com ${formatRelativeName(father)}`,
          category: 'organizacao',
          narrative: `Enquanto lustrava o relógio antigo na poltrona da sala antes de sair, seu pai perguntou o que você responderia se algum desconhecido puxasse assunto sobre quem visita a casa.`,
          choices: [
            {
              id: 'responder_omerta',
              label: 'Responder que não viu nada e não comenta assuntos de casa',
              outcomeText: `${formatRelativeName(father)} sorriu de canto e bagunçou seu cabelo: "Muito bem. Assunto de família morre dentro de casa."`,
              effects: {
                lealdade: 5,
                reputacao: 2,
                fatherOrgRepDelta: 5,
                relationshipDelta: 7,
                targetRelationshipId: father.id,
              },
            },
            {
              id: 'mostrar_boletim',
              label: 'Prometer discrição e aproveitar para mostrar o caderno da escola',
              outcomeText: 'Ele elogiou sua cabeça boa e disse que gente inteligente sempre chega mais longe.',
              effects: {
                inteligencia: 4,
                fatherOrgRepDelta: 3,
                relationshipDelta: 5,
                targetRelationshipId: father.id,
              },
            },
          ],
        }
      );
    } else {
      // Origem Familiar Civil (4-8 anos) — adapta se nasceu sem pai
      const hasFatherPresent = Boolean(father);
      const motherDisplay = mother ? formatRelativeName(mother) : 'sua mãe';
      events.push(
        {
          id: `proc_tpl_crianca_civil_oficio_pais__${stamp}`,
          title: hasFatherPresent ? 'Uma Tarde Acompanhando os Pais' : 'Uma Tarde Acompanhando sua Mãe',
          category: 'vida',
          narrative: hasFatherPresent
            ? `Sem aula à tarde, você acompanhou a correria do trabalho do seu pai (${fatherProf}) e da sua mãe (${motherProf}), vendo de perto quanto esforço eles fazem para manter a casa em ordem.`
            : `Sem aula à tarde, você acompanhou a correria do trabalho de ${motherDisplay} (${motherProf}), vendo de perto quanto esforço ela faz sozinha para manter a casa em ordem.`,
          choices: [
            {
              id: 'ajudar_organizar',
              label: 'Ajudar a arrumar as coisas e alcançar ferramentas',
              outcomeText: hasFatherPresent
                ? 'Seus pais ficaram orgulhosos da sua disposição e no fim do turno pagaram um sorvete na esquina.'
                : `${motherDisplay} ficou muito orgulhosa da sua disposição e no fim do turno pagou um sorvete na esquina.`,
              effects: {
                inteligencia: 4,
                lealdade: 4,
                relationshipDelta: 7,
                targetRelationshipId: father?.id || mother?.id,
              },
            },
            {
              id: 'fazer_contas_caixa',
              label: 'Ficar somando os recibos do caixa num caderno',
              outcomeText: 'Você pegou jeito rápido com os números e impressionou todo mundo pela atenção.',
              effects: { inteligencia: 5, felicidade: 3 },
            },
          ],
        },
        {
          id: `proc_tpl_crianca_civil_cobranca_mercearia__${stamp}`,
          title: 'Conversa Tensa na Mercearia da Esquina',
          category: 'organizacao',
          narrative: `Você foi buscar pão a pedido da sua mãe e deu de cara com dois homens de terno da ${rivalOrg.name} no balcão. O dono da mercearia entregou um envelope calado enquanto os clientes desviavam o olhar.`,
          choices: [
            {
              id: 'voltar_contar_pais',
              label: 'Pegar o troco, ir direto para casa e contar o que viu',
              outcomeText: hasFatherPresent
                ? 'Seu pai suspirou e disse que, para quem vive do próprio trabalho, o melhor escudo é estudar e não se meter onde não foi chamado.'
                : `${motherDisplay} suspirou e disse que, para quem vive do próprio trabalho, o melhor escudo é estudar e não se meter onde não foi chamado.`,
              effects: { inteligencia: 4, lealdade: 3, relationshipDelta: 5, targetRelationshipId: father?.id || mother?.id },
            },
            {
              id: 'observar_carros_luxo',
              label: 'Ficar na calçada observando o carro importado deles partir',
              outcomeText: 'Você voltou pensando em como aqueles homens entravam e saíam de qualquer lugar sem ninguém erguer a voz.',
              effects: { inteligencia: 3, reputacao: 2, orgRepDelta: { orgId: rivalOrg.id, amount: 4 } },
            },
          ],
        }
      );
    }
  }

  // ============================================================================
  // 9-13 ANOS (PRÉ-ADOLESCENTE) — ESCOLA, VIZINHANÇA & ORIGEM FAMILIAR
  // ============================================================================
  if (age >= 9 && age <= 13) {
    events.push(
      {
        id: `proc_tpl_preadol_escola_patio__${stamp}`,
        title: 'Domínio da Quadra no Intervalo',
        category: 'vida',
        narrative: `No intervalo das aulas, ${npcName} propôs formar um grupo para controlar a quadra esportiva e organizar campeonatos entre as turmas.`,
        choices: [
          {
            id: 'liderar_grupo',
            label: 'Assumir a liderança e definir quem joga',
            outcomeText: 'Sua postura firme fez os colegas seguirem sua palavra sem discussão.',
            effects: { reputacao: 4, lealdade: 3, saude: 2 },
          },
          {
            id: 'negociar_trocas',
            label: 'Cobrar inscrição em figurinhas e gerenciar o torneio',
            outcomeText: 'Você juntou uns trocados extras e manteve notas altas no boletim.',
            effects: { cash: 95, inteligencia: 4 },
          },
        ],
      },
      {
        id: `proc_tpl_preadol_feira_ciencias__${stamp}`,
        title: 'Projeto da Feira de Ciências do Colégio',
        category: 'vida',
        narrative: `No pátio da escola, sua turma precisa apresentar uma maquete funcional na Feira de Ciências, mas o grupo está indeciso.`,
        choices: [
          {
            id: 'projetar_maquete',
            label: 'Assumir o cálculo e a montagem técnica do projeto',
            outcomeText: 'A banca avaliadora deu nota máxima ao seu projeto pela precisão!',
            effects: { inteligencia: 5, reputacao: 3, felicidade: 3 },
          },
          {
            id: 'apresentar_publico',
            label: 'Ficar responsável pela oratória e persuasão dos jurados',
            outcomeText: 'Sua lábia convenceu todos os professores e garantiu o primeiro lugar.',
            effects: { inteligencia: 3, reputacao: 4 },
          },
        ],
      },
      {
        id: `proc_tpl_preadol_fliperama_bairro__${stamp}`,
        title: 'Tarde no Fliperama do Bairro',
        category: 'vida',
        narrative: 'Depois da aula, a garotada se reuniu no fliperama da esquina, onde veteranos apostavam fichas nas máquinas.',
        choices: [
          {
            id: 'vencer_recorde',
            label: 'Jogar com foco total e bater o recorde da máquina',
            outcomeText: 'Seu nome ficou no topo do placar e a turma toda aplaudiu.',
            effects: { inteligencia: 3, reputacao: 4, felicidade: 4 },
          },
          {
            id: 'revender_fichas',
            label: 'Comprar pacotes de fichas com desconto e revender avulso',
            outcomeText: 'Você dobrou sua mesada do mês usando puro raciocínio comercial.',
            effects: { cash: 110, inteligencia: 4 },
          },
        ],
      },
      {
        id: `proc_tpl_preadol_desafio_armazem__${stamp}`,
        title: `O Desafio de ${npcName} no Armazém`,
        category: 'vida',
        narrative: `Seu colega ${npcName} desafiou você a explorar um galpão antigo perto do campinho antes do anoitecer.`,
        choices: [
          {
            id: 'vigiar_antes',
            label: 'Fazer reconhecimento do local antes de entrar',
            outcomeText: 'Você identificou vigias a tempo, guiou o grupo por outra rota e ganhou fama de estrategista.',
            effects: { inteligencia: 5, reputacao: 4 },
          },
          {
            id: 'entrar_coragem',
            label: 'Entrar na frente e recuperar ferramentas esquecidas',
            outcomeText: 'Sua coragem impressionou a turma e ainda rendeu uns trocados na sucata.',
            effects: { cash: 120, saude: 3, reputacao: 4 },
          },
        ],
      }
    );

    if (father && fatherOrg) {
      // Origem Familiar Mafiosa (9-13 anos)
      events.push(
        {
          id: `proc_tpl_preadol_mafia_recado_pai__${stamp}`,
          title: `O Envelope Lacrado de ${formatRelativeName(father)}`,
          category: 'organizacao',
          narrative: 'Depois do almoço, seu pai pediu que você deixasse um envelope lacrado na alfaiataria de um velho amigo da família, dizendo que ninguém desconfia de um estudante de mochila voltando da aula.',
          choices: [
            {
              id: 'entregar_discreto',
              label: 'Entregar o envelope sem olhar o conteúdo e voltar direto',
              outcomeText: `O alfaiate telefonou para seu pai elogiando sua discrição e postura — seu nome já começa a circular bem dentro da ${fatherOrg.name}.`,
              effects: {
                cash: 150,
                lealdade: 5,
                reputacao: 4,
                fatherOrgRepDelta: 8,
                relationshipDelta: 7,
                targetRelationshipId: father.id,
              },
            },
            {
              id: 'memorizar_rota',
              label: 'Fazer a entrega observando quem vigia a rua ao redor',
              outcomeText: 'Você reparou nos olheiros em cada esquina do caminho e trocou impressões com seu pai quando chegou em casa.',
              effects: {
                inteligencia: 5,
                lealdade: 3,
                fatherOrgRepDelta: 6,
                relationshipDelta: 6,
                targetRelationshipId: father.id,
              },
            },
          ],
        },
        {
          id: `proc_tpl_preadol_mafia_codigo_mesa__${stamp}`,
          title: 'Uma Conversa Séria no Escritório',
          category: 'organizacao',
          narrative: 'Em uma noite de chuva forte, seu pai chamou você até o escritório e conversou com serenidade sobre o peso do sobrenome, o valor da palavra empenhada e o preço de trair quem confia em você.',
          choices: [
            {
              id: 'jurar_honrar_sangue',
              label: 'Dizer que vai honrar a família quando chegar a sua vez',
              outcomeText: `${formatRelativeName(father)} apoiou a mão no seu ombro com firmeza e disse que, quando você atingir a maioridade, saberá escolher o próprio caminho com maturidade.`,
              effects: {
                lealdade: 5,
                reputacao: 3,
                fatherOrgRepDelta: 7,
                relationshipDelta: 7,
                trustDelta: 7,
                targetRelationshipId: father.id,
              },
            },
            {
              id: 'perguntar_financas_cla',
              label: 'Perguntar como os negócios legais sustentam a família',
              outcomeText: 'Ele anotou num papel como comércios, imóveis e boa administração constroem patrimônio sólido sem chamar atenção desnecessária.',
              effects: {
                inteligencia: 5,
                fatherOrgRepDelta: 5,
                relationshipDelta: 5,
                targetRelationshipId: father.id,
              },
            },
          ],
        }
      );
    } else {
      // Origem Familiar Civil (9-13 anos)
      const streetOrg = pickRandom(state.organizations, rng);
      const hasFatherPresent = Boolean(father);
      const motherDisplay = mother ? formatRelativeName(mother) : 'sua mãe';
      events.push(
        {
          id: `proc_tpl_preadol_civil_orcamento_casa__${stamp}`,
          title: 'Contas Apertadas no Fim do Mês',
          category: 'vida',
          narrative: hasFatherPresent
            ? `Tudo ficou mais caro no bairro desde que os comerciantes passaram a repassar as taxas da rua para os preços. À noite, você ouviu seus pais fazendo contas na cozinha para manter as despesas da escola pagas.`
            : `Tudo ficou mais caro no bairro desde que os comerciantes passaram a repassar as taxas da rua para os preços. À noite, você viu ${motherDisplay} fazendo contas sozinha na cozinha para manter sua escola quitada.`,
          choices: [
            {
              id: 'bolsa_estudos_merito',
              label: 'Dedicar-se às provas para tentar uma bolsa por mérito',
              outcomeText: 'Seu boletim saiu impecável e a direção concedeu um desconto que aliviou bastante o orçamento lá de casa.',
              effects: {
                inteligencia: 5,
                felicidade: 4,
                relationshipDelta: 8,
                targetRelationshipId: mother?.id || father?.id,
              },
            },
            {
              id: 'bico_entregas_bairro',
              label: 'Fazer entregas de bicicleta para a farmácia depois da aula',
              outcomeText: 'Você juntou um bom dinheiro com o próprio esforço e ajudou a aliviar as contas da família.',
              effects: { cash: 130, saude: 3, reputacao: 3, lealdade: 4 },
            },
          ],
        },
        {
          id: `proc_tpl_preadol_civil_olheiro_rua__${stamp}`,
          title: `Dinheiro Fácil na Esquina do Colégio`,
          category: 'crime',
          narrative: `Um rapaz ligado à ${streetOrg.name} puxou conversa com você na saída da aula e ofereceu algumas notas para você dar um assobio se alguma viatura dobrasse a esquina.`,
          choices: [
            {
              id: 'aceitar_vigia_rua',
              label: `Ficar de olho na rua para o pessoal da ${streetOrg.name}`,
              outcomeText: `No fim da tarde ele pagou o combinado em notas vivas e os conhecidos dele na ${streetOrg.name} passaram a cumprimentar você pelo nome.`,
              effects: {
                cash: 180,
                reputacao: 3,
                suspicion: 2,
                orgRepDelta: { orgId: streetOrg.id, amount: 8 },
              },
            },
            {
              id: 'recusar_seguir_casa',
              label: 'Recusar a proposta e ir direto para casa',
              outcomeText: 'Você não se envolveu na confusão e passou longe dos problemas quando a patrulha apareceu meia hora depois.',
              effects: { inteligencia: 3, lealdade: 4, relationshipDelta: 5, targetRelationshipId: father?.id || mother?.id },
            },
          ],
        }
      );
    }
  }

  // ============================================================================
  // 14-17 ANOS (ADOLESCENTE) — PREPARAÇÃO PARA OS 18 ANOS & REPUTAÇÃO COM ORGANIZAÇÕES
  // ============================================================================
  if (age >= 14 && age <= 17) {
    const teenTargetOrg = fatherOrg || pickRandom(state.organizations, rng);

    events.push(
      {
        id: `proc_tpl_adol_corrida_noturna__${stamp}`,
        title: 'Encontro de Carros nos Galpões',
        category: 'vida',
        narrative: `Numa sexta-feira à noite, ${npcName} chamou você para ajudar a organizar um racha improvisado nos galpões abandonados da avenida industrial, onde o pessoal do bairro fazia apostas.`,
        choices: [
          {
            id: 'cuidar_caixa',
            label: 'Controlar as inscrições e ficar com uma porcentagem',
            outcomeText: 'Você segurou o caixa sem perder a calma e voltou para casa com dinheiro no bolso.',
            effects: { cash: 320, inteligencia: 4, reputacao: 4 },
          },
          {
            id: 'fazer_seguranca_org',
            label: `Ajudar o pessoal da ${teenTargetOrg.name} a manter a ordem no pátio`,
            outcomeText: `Os caras da ${teenTargetOrg.name} gostaram da sua firmeza e comentaram que você tem perfil para ir longe.`,
            effects: {
              cash: 280,
              saude: 3,
              reputacao: 5,
              suspicion: 3,
              orgRepDelta: { orgId: teenTargetOrg.id, amount: 9 },
            },
          },
          {
            id: 'ir_treinar',
            label: 'Deixar para lá e ficar estudando para as provas',
            outcomeText: 'Você evitou dor de cabeça e ganhou tempo precioso nos estudos.',
            effects: { inteligencia: 5, saude: 3 },
          },
        ],
      },
      {
        id: `proc_tpl_adol_vestibular_simulado__${stamp}`,
        title: 'Simulado Geral do Colégio',
        category: 'vida',
        narrative: `Na sala de aula da escola, o colégio preparou um simulado puxado valendo classificação para as principais faculdades, e toda a turma está tensa com o resultado.`,
        choices: [
          {
            id: 'focar_exatas_leis',
            label: 'Passar a noite revisando a matéria inteira',
            outcomeText: 'O esforço compensou: seu nome apareceu entre as melhores notas da escola.',
            effects: { inteligencia: 6, reputacao: 3, felicidade: 3 },
          },
          {
            id: 'vender_resumos',
            label: 'Montar apostilas caprichadas e vender para a turma',
            outcomeText: 'Você fixou o conteúdo enquanto escrevia e ainda levantou uma boa grana com os colegas.',
            effects: { cash: 290, inteligencia: 4, reputacao: 3 },
          },
        ],
      },
      {
        id: `proc_tpl_adol_academia_boxe__${stamp}`,
        title: 'Luvas no Ginásio do Bairro',
        category: 'saude',
        narrative: `O treinador veterano do ginásio observou seu treino no saco de pancadas e perguntou se você topava subir no ringue para três rounds de sparring com um cara mais velho.`,
        choices: [
          {
            id: 'lutar_vencer',
            label: 'Aceitar o desafio e partir para cima',
            outcomeText: 'Você aguentou o tranco, encaixou um bom golpe e saiu do ringue aplaudido pela academia.',
            effects: { saude: 5, reputacao: 5 },
          },
          {
            id: 'lutar_tecnico',
            label: 'Lutar fechado esperando o erro do adversário',
            outcomeText: 'Sua calma no ringue chamou a atenção do treinador e dos veteranos na arquibancada.',
            effects: { saude: 3, inteligencia: 4, reputacao: 4 },
          },
        ],
      },
      {
        id: `proc_tpl_adol_festa_clandestina__${stamp}`,
        title: 'Festa Reservada no Casarão',
        category: 'relacionamentos',
        narrative: `Uma turma mais velha montou uma festa com som alto em um casarão vazio do bairro, e ${npcName} insistiu para você ir junto.`,
        choices: [
          {
            id: 'fazer_contatos_festa',
            label: 'Ir e conversar com quem manda na noite do bairro',
            outcomeText: 'Você saiu da festa conhecendo metade dos rostos influentes da vizinhança.',
            effects: { reputacao: 5, felicidade: 4, addAlly: true },
          },
          {
            id: 'ficar_de_fora_festa',
            label: 'Agradecer o convite e descansar em casa',
            outcomeText: 'A polícia acabou encerrando a festa de madrugada e você escapou de uma boa dor de cabeça.',
            effects: { saude: 3, inteligencia: 3, suspicion: -2 },
          },
        ],
      }
    );

    if (father && fatherOrg) {
      // Origem Familiar Mafiosa (14-17 anos)
      events.push(
        {
          id: `proc_tpl_adol_mafia_missao_herdeiro__${stamp}`,
          title: `Teste de Confiança com ${formatRelativeName(father)}`,
          category: 'organizacao',
          narrative: `No fim da tarde, seu pai levou você até um clube reservado onde encontra velhos sócios. Um deles quis testar se você já tinha serenidade para conferir uma entrega importante sozinho.`,
          choices: [
            {
              id: 'cumprir_missao_cla',
              label: 'Conferir a encomenda e concluir a entrega sem hesitar',
              outcomeText: 'Você resolveu tudo com calma e discrição. Os conhecidos do seu pai aprovaram sua postura e comentaram que você tem futuro.',
              effects: {
                cash: 480,
                lealdade: 5,
                reputacao: 5,
                suspicion: 4,
                fatherOrgRepDelta: 12,
                relationshipDelta: 8,
                targetRelationshipId: father.id,
              },
            },
            {
              id: 'pedir_vida_civil_pai',
              label: 'Conversar com seu pai e dizer que pensa em fazer faculdade',
              outcomeText: `${formatRelativeName(father)} ficou em silêncio por alguns segundos antes de responder: "Na maioridade a escolha será sua. Apenas nunca se esqueça de onde você veio."`,
              effects: {
                inteligencia: 5,
                relationshipDelta: 3,
                targetRelationshipId: father.id,
              },
            },
          ],
        },
        {
          id: `proc_tpl_adol_mafia_rival_provocacao__${stamp}`,
          title: 'Provocação na Saída da Cantina',
          category: 'organizacao',
          narrative: `Dois rapazes ligados a rivais reconheceram você na saída da cantina do bairro e fecharam a calçada fazendo piadas sobre o nome do seu pai.`,
          choices: [
            {
              id: 'defender_honra_cla',
              label: 'Encarar os dois e colocá-los para correr dali',
              outcomeText: 'O empurra-empurra terminou rápido a seu favor, e a história se espalhou com respeito entre os conhecidos da família.',
              effects: {
                saude: -2,
                reputacao: 6,
                lealdade: 5,
                fatherOrgRepDelta: 10,
              },
            },
            {
              id: 'armar_emboscada_tatica',
              label: 'Sair calmo e avisar os conhecidos da família na quadra seguinte',
              outcomeText: 'Em poucos minutos, os veteranos resolveram a situação discretamente e elogiaram seu sangue-frio.',
              effects: {
                inteligencia: 5,
                reputacao: 4,
                fatherOrgRepDelta: 8,
              },
            },
          ],
        }
      );
    } else {
      // Origem Familiar Civil (14-17 anos)
      const recruitOrg = pickRandom(state.organizations, rng);
      const hasFatherPresent = Boolean(father);
      const motherDisplay = mother ? formatRelativeName(mother) : 'sua mãe';
      events.push(
        {
          id: `proc_tpl_adol_civil_pressao_trabalho_pais__${stamp}`,
          title: hasFatherPresent ? 'Pressão no Trabalho dos Seus Pais' : 'Pressão no Trabalho da Sua Mãe',
          category: 'vida',
          narrative: hasFatherPresent
            ? `Gente ligada à ${recruitOrg.name} começou a controlar o comércio onde seu pai (${fatherProf}) e sua mãe (${motherProf}) trabalham, apertando cada vez mais quem tenta ganhar a vida honestamente.`
            : `Gente ligada à ${recruitOrg.name} começou a controlar o comércio onde ${motherDisplay} (${motherProf}) trabalha, apertando cada vez mais quem tenta ganhar a vida honestamente.`,
          choices: [
            {
              id: 'ajudar_pais_estudar',
              label: 'Ajudar em casa no contraturno e se preparar para a faculdade',
              outcomeText: 'Você segurou a barra com sua família e ganhou maturidade bem antes dos colegas da sua idade.',
              effects: {
                cash: 220,
                inteligencia: 5,
                lealdade: 4,
                relationshipDelta: 7,
                targetRelationshipId: father?.id || mother?.id,
              },
            },
            {
              id: 'fazer_servico_org_proteger_casa',
              label: `Fazer um transporte noturno para a ${recruitOrg.name} em troca de alívio para sua família`,
              outcomeText: `O encarregado da ${recruitOrg.name} cumpriu a palavra: tirou sua família da lista de cobrança, pagou pelo serviço e guardou o seu nome.`,
              effects: {
                cash: 420,
                reputacao: 5,
                suspicion: 4,
                orgRepDelta: { orgId: recruitOrg.id, amount: 12 },
              },
            },
          ],
        },
        {
          id: `proc_tpl_adol_civil_tentacao_crime_rua__${stamp}`,
          title: 'Convite Arriscado no Galpão',
          category: 'crime',
          narrative: `Um conhecido ligado à ${recruitOrg.name} procurou você ao entardecer falando sobre um caminhão mal vigiado no pátio de cargas — serviço rápido para quem quer dinheiro e nome na rua.`,
          choices: [
            {
              id: 'executar_desvio_org',
              label: `Topar o desvio da carga junto com o pessoal da ${recruitOrg.name}`,
              outcomeText: `Tudo correu sem barulho. Você voltou com uma boa quantia no bolso e ganhou moral com o pessoal da ${recruitOrg.name}.`,
              effects: {
                cash: 460,
                reputacao: 5,
                suspicion: 5,
                orgRepDelta: { orgId: recruitOrg.id, amount: 12 },
              },
            },
            {
              id: 'manter_caminho_civil',
              label: 'Recusar e manter o nome limpo longe desse tipo de serviço',
              outcomeText: 'Você dormiu tranquilo naquela noite, sem precisar olhar por cima do ombro na rua.',
              effects: { inteligencia: 4, lealdade: 3, suspicion: -2 },
            },
          ],
        }
      );
    }
  }

  // ============================================================================
  // 18+ ANOS EM VIDA CIVIL (!state.membership) — PROFISSÃO & ROTINA AFETADAS PELA MÁFIA
  // ============================================================================
  if (age >= 18 && !state.membership && !state.police.imprisoned) {
    const offerOrg = pickRandom(state.organizations, rng);
    const secondOrg =
      state.organizations.find((o) => o.id !== offerOrg.id) || state.organizations[0];
    const hasCarInGarage = state.finances.vehicles.length > 0;
    const carLabel = hasCarInGarage
      ? state.finances.vehicles[0].name
      : 'o veículo da sua garagem';
    const currentJob = state.character.job;
    const uniCourse = state.character.enrolledCourseId;

    // 1. Profissão civil diretamente afetada pelo controle da Máfia
    if (currentJob) {
      const monthlyJobSalary = Math.round(currentJob.salary / 12);
      events.push(
        {
          id: `proc_tpl_civil_job_interferencia_mafia__${stamp}`,
          title: `Pressão no Escritório`,
          category: 'financas',
          narrative: `No meio do expediente como ${currentJob.title}, um enviado da ${offerOrg.name} sentou à sua frente sem marcar horário. Eles assumiram os fornecedores do setor de ${currentJob.sector} e querem que você assine relatórios favoráveis aos negócios deles.`,
          choices: [
            {
              id: 'cooperar_no_cargo',
              label: `Assinar a liberação e facilitar para a ${offerOrg.name}`,
              outcomeText: `Você despachou os papéis sem chamar atenção. Mais tarde, um envelope grosso chegou às suas mãos e seu nome ganhou peso junto à ${offerOrg.name}.`,
              effects: {
                cash: Math.round(monthlyJobSalary * 1.4),
                reputacao: 6,
                inteligencia: 3,
                suspicion: 6,
                orgRepDelta: { orgId: offerOrg.id, amount: 15 },
              },
            },
            {
              id: 'resistir_etica_profissional',
              label: 'Recusar e seguir estritamente as regras da profissão',
              outcomeText: `Você manteve a palavra limpa, mas no mês seguinte a diretoria cortou seus bônus para agradar quem manda no setor.`,
              effects: {
                cash: -Math.round(monthlyJobSalary * 0.5),
                inteligencia: 4,
                felicidade: -6,
                suspicion: -4,
              },
            },
            {
              id: 'vazar_para_rival',
              label: `Vazar os detalhes da manobra para a ${secondOrg.name}`,
              outcomeText: `A ${secondOrg.name} atravessou o negócio antes do fechamento e agradeceu a sua dica com um ótimo pagamento por fora.`,
              effects: {
                cash: Math.round(monthlyJobSalary * 1.1),
                inteligencia: 4,
                orgRepDelta: { orgId: secondOrg.id, amount: 14 },
              },
            },
          ],
        },
        {
          id: `proc_tpl_civil_job_pedagio_setor__${stamp}`,
          title: `Expediente Parado em ${currentJob.sector}`,
          category: 'organizacao',
          narrative: `Uma briga entre a ${offerOrg.name} e a ${secondOrg.name} travou as entregas no setor de ${currentJob.sector}. Fiscais ligados às ruas passaram a cobrar um pedágio para deixar quem trabalha como ${currentJob.title} seguir o serviço.`,
          choices: [
            {
              id: 'negociar_liberar_setor',
              label: `Ajudar a destravar a logística da ${offerOrg.name}`,
              outcomeText: `Sua experiência como ${currentJob.title} resolveu o gargalo em horas. Você recebeu uma boa comissão e abriu portas na ${offerOrg.name}.`,
              effects: {
                cash: 3200,
                inteligencia: 4,
                reputacao: 6,
                orgRepDelta: { orgId: offerOrg.id, amount: 14 },
              },
            },
            {
              id: 'pagar_taxa_continuar_civil',
              label: 'Pagar a taxa para manter o trabalho rodando sem atrito',
              outcomeText: `Você tirou do próprio bolso para não perder o cargo, mas o gosto amargo durou o mês todo.`,
              effects: {
                cash: -1600,
                felicidade: -7,
                lealdade: 2,
              },
            },
          ],
        },
        {
          id: `proc_tpl_civil_job_auditoria_submundo__${stamp}`,
          title: `Abordagem no Estacionamento`,
          category: 'crime',
          narrative: `Quando você trancava o escritório depois de um expediente longo como ${currentJob.title}, um operador financeiro da ${offerOrg.name} apareceu no estacionamento pedindo que você escondesse uma movimentação sigilosa.`,
          choices: [
            {
              id: 'executar_operacao_paralela',
              label: `Fazer o ajuste discreto nos papéis para a ${offerOrg.name}`,
              outcomeText: `O trabalho ficou impecável. Você saiu com um pagamento generoso e respeito crescente entre os chefes da ${offerOrg.name}.`,
              effects: {
                cash: 3800,
                inteligencia: 4,
                reputacao: 6,
                suspicion: 7,
                orgRepDelta: { orgId: offerOrg.id, amount: 16 },
              },
            },
            {
              id: 'recusar_blindar_carreira',
              label: 'Recusar com firmeza e reforçar sua segurança pessoal',
              outcomeText: `Você protegeu seu registro profissional, mas precisou gastar com escolta particular por algumas rodadas.`,
              effects: {
                cash: -1400,
                inteligencia: 3,
                suspicion: -5,
              },
            },
          ],
        }
      );
    }

    // 2. Caso esteja cursando Faculdade ou desempregado na vida civil
    if (uniCourse || !currentJob) {
      events.push({
        id: `proc_tpl_civil_carreira_barreira_mafia__${stamp}`,
        title: uniCourse ? 'Vagas Fechadas no Campus' : 'Portas Controladas no Centro',
        category: 'vida',
        narrative: uniCourse
          ? `Nos corredores da faculdade, as melhores vagas de estágio acabam nas mãos de empresas que respondem à ${offerOrg.name}.`
          : `Procurando oportunidades pelos escritórios e comércios do bairro, você percebe rapidamente que quase todas as grandes empresas da região pagam favor à ${offerOrg.name}.`,
        choices: [
          {
            id: 'fazer_favor_organizacao',
            label: `Fazer uma entrega discreta para a ${offerOrg.name}`,
            outcomeText: `Você resolveu o recado sem chamar atenção, ganhou um dinheiro bom e chamou a atenção da ${offerOrg.name}.`,
            effects: {
              cash: 2400,
              reputacao: 5,
              suspicion: 4,
              orgRepDelta: { orgId: offerOrg.id, amount: 14 },
            },
          },
          {
            id: 'competir_merito_civil',
            label: 'Insistir nos estudos e disputar espaço pelo mérito',
            outcomeText: 'Não foi o caminho mais curto, mas sua competência abriu portas sem dever favor a ninguém.',
            effects: { inteligencia: 5, reputacao: 3 },
          },
        ],
      });
    }

    // 3. Eventos variados sobre a vida civil sob influência das famílias italianas
    events.push(
      {
        id: `proc_tpl_civil_invasao_ndrangheta_garagem__${stamp}`,
        title: 'Barulho no Portão da Garagem',
        category: 'crime',
        narrative: `De madrugada, homens da 'Ndrangheta forçaram o portão da garagem da sua casa de olho em ${carLabel}. Sem proteção de nenhuma Família, a vizinhança inteira fingiu não ouvir nada.`,
        choices: [
          {
            id: 'reagir_com_familia_aliada',
            label: `Pedir reforço à ${(fatherOrg && fatherOrg.id !== 'ndrangheta' ? fatherOrg : state.organizations.find((o) => o.id === 'camorra') || state.organizations[0])?.name || 'Camorra'} para retomar o veículo`,
            outcomeText: `Os homens da ${(fatherOrg && fatherOrg.id !== 'ndrangheta' ? fatherOrg : state.organizations.find((o) => o.id === 'camorra') || state.organizations[0])?.name || 'Camorra'} interceptaram o grupo poucas quadras adiante. Você salvou ${carLabel} e ganhou respeito junto à Família.`,
            effects: {
              orgRepDelta: {
                orgId:
                  (fatherOrg && fatherOrg.id !== 'ndrangheta'
                    ? fatherOrg.id
                    : state.organizations.find((o) => o.id === 'camorra')?.id || 'belladonna'),
                amount: 16,
              },
              reputacao: 7,
              cash: 1800,
              suspicion: 5,
            },
          },
          {
            id: 'acertar_com_ndrangheta',
            label: 'Propor um serviço de transporte direto à \'Ndrangheta',
            outcomeText: `Em vez de perder o carro, você fechou uma escolta noturna com eles, manteve ${carLabel} na garagem e abriu conversa com o clã calabreso.`,
            effects: {
              orgRepDelta: { orgId: 'ndrangheta', amount: 16 },
              reputacao: 7,
              cash: 1500,
              suspicion: 6,
            },
          },
          {
            id: 'aceitar_prejuizo_civil',
            label: 'Não se envolver com ninguém e acionar o seguro',
            outcomeText: `Você manteve sua consciência tranquila, mas amargou o prejuízo e viu como a lei demora para chegar na sua rua.`,
            effects: { stealVehicle: true, cash: -1800, felicidade: -10, reputacao: -4 },
          },
        ],
      },
      {
        id: `proc_tpl_civil_toque_recolher_bairro__${stamp}`,
        title: 'Bloqueio Noturno na Avenida',
        category: 'organizacao',
        narrative: `Depois de uma troca de tiros no começo da noite, homens da ${offerOrg.name} fecharam as esquinas do bairro, parando carros e cobrando passagem de quem voltava para casa.`,
        choices: [
          {
            id: 'colaborar_logistica_bloqueio',
            label: `Levar suprimentos no porta-malas para o pessoal da ${offerOrg.name}`,
            outcomeText: `O chefe do ponto liberou sua passagem livre no bairro, pagou pelo favor e guardou o seu nome.`,
            effects: {
              cash: 2200,
              reputacao: 6,
              suspicion: 5,
              orgRepDelta: { orgId: offerOrg.id, amount: 15 },
            },
          },
          {
            id: 'pagar_pedagio_civil',
            label: 'Pagar a cobrança e seguir direto para casa',
            outcomeText: 'Você entregou o dinheiro sem discutir só para encerrar a noite em segurança.',
            effects: { cash: -1200, felicidade: -5 },
          },
        ],
      },
      {
        id: `proc_tpl_civil_restaurante_encontro__${stamp}`,
        title: 'Mesa Vizinha no Restaurante',
        category: 'vida',
        narrative: `Jantando sozinho em uma cantina tranquila do bairro, você acabou ouvindo uma conversa acalorada sobre uma remessa atrasada da ${offerOrg.name} na mesa ao lado.`,
        choices: [
          {
            id: 'fingir_nao_ouvir',
            label: 'Terminar o jantar sem olhar para o lado',
            outcomeText: 'Você saiu sem levantar suspeitas e seguiu sua noite em paz.',
            effects: { inteligencia: 3, felicidade: 3 },
          },
          {
            id: 'vender_dica_rival',
            label: `Repassar o horário da remessa para a ${secondOrg.name}`,
            outcomeText: `A informação valeu ouro: a ${secondOrg.name} agradeceu com um envelope gordo no mês seguinte.`,
            effects: {
              cash: 2800,
              reputacao: 4,
              suspicion: 4,
              orgRepDelta: { orgId: secondOrg.id, amount: 12 },
            },
          },
        ],
      },
      {
        id: `proc_tpl_civil_vizinho_divida__${stamp}`,
        title: `Susto no Corredor do Prédio`,
        category: 'relacionamentos',
        narrative: `Um vizinho seu está devendo dinheiro a cobradores ligados à ${offerOrg.name} e bateu na sua porta desesperado pedindo ajuda para negociar um prazo.`,
        choices: [
          {
            id: 'intermediar_divida',
            label: 'Conversar com os cobradores e organizar um parcelamento',
            outcomeText: 'Sua lábia acalmou os ânimos, o vizinho ficou em dívida de gratidão e até os cobradores elogiaram sua calma.',
            effects: { reputacao: 5, inteligencia: 4, orgRepDelta: { orgId: offerOrg.id, amount: 8 } },
          },
          {
            id: 'nao_se_envolver_vizinho',
            label: 'Dizer que não pode se meter nos assuntos dele',
            outcomeText: 'Você evitou entrar no radar de gente perigosa, embora o clima no prédio tenha ficado pesado.',
            effects: { suspicion: -3, felicidade: -2 },
          },
        ],
      }
    );
  }

  // ============================================================================
  // 18+ ANOS MEMBRO DE ORGANIZAÇÃO (playerOrg) — VARIEDADE DE OPERAÇÕES
  // ============================================================================
  if (age >= 18 && playerOrg && !state.police.imprisoned) {
    const memberRankIdx = state.membership ? MAFIA_RANKS.indexOf(state.membership.rank) : -1;
    const isCapoOrHigher = memberRankIdx >= 2;
    const isTopRank =
      state.membership?.rank === 'Subchefe' ||
      state.membership?.rank === 'Conselheiro' ||
      state.membership?.rank === 'Chefe';

    // Operações táticas de equipe (Caporegime+) e decisões estratégicas de cúpula (Subchefe+)
    if (isCapoOrHigher) {
      events.push(
        {
          id: `proc_tpl_org_carregamento_noturno__${stamp}`,
          minOrgRank: 'Caporegime',
          title: `Escolta de Carga da ${playerOrg.name}`,
          category: 'crime',
          narrative: `Um caminhão com mercadorias de alto valor da ${playerOrg.name} precisa atravessar ${territory.name} sem cair na fiscalização ou em emboscadas da ${rivalOrg.name}.`,
          choices: [
            {
              id: 'rota_alternativa',
              label: 'Traçar rota secundária e subornar fiscais do posto',
              outcomeText: 'A carga chegou intacta ao depósito da Família e você recebeu sua comissão!',
              effects: { cash: isTopRank ? 22000 : 9500, inteligencia: 4, reputacao: 7, lealdade: 4 },
            },
            {
              id: 'comboio_armado',
              label: 'Ir no carro da frente escoltando o comboio pesado',
              outcomeText: 'Sua presença intimidou batedores rivais e garantiu entrega total.',
              effects: { cash: isTopRank ? 25000 : 10500, reputacao: 8, suspicion: 9 },
            },
          ],
        },
        {
          id: `proc_tpl_org_tribunal_interno__${stamp}`,
          minOrgRank: 'Caporegime',
          title: `Conselho de Honra da ${playerOrg.name}`,
          category: 'organizacao',
          narrative: `${playerOrg.leader} convocou os oficiais da ${playerOrg.name} para julgar um associado suspeito de desviar parte da arrecadação em ${playerOrg.territory}.`,
          choices: [
            {
              id: 'exigir_rigor',
              label: 'Defender punição exemplar segundo o código da Família',
              outcomeText: `${playerOrg.leader} aprovou sua firmeza e reforçou sua autoridade na hierarquia.`,
              effects: { reputacao: 8, lealdade: 6 },
            },
            {
              id: 'auditar_contas',
              label: 'Rastrear o caminho do dinheiro antes da sentença',
              outcomeText: 'Você recuperou o valor desviado com juros para o cofre da Família e ganhou comissão!',
              effects: { cash: 12000, inteligencia: 5, lealdade: 5, reputacao: 6 },
            },
          ],
        }
      );
    }

    // Decisões territoriais da cúpula, mudança de sede e armação policial contra rivais: exclusivas da alta cúpula (Subchefe / Consigliere / Don)
    if (isTopRank) {
      events.push(
        {
          id: `proc_tpl_org_disputa_territorio__${stamp}`,
          minOrgRank: 'Subchefe',
          title: `Operação de Cúpula em ${territory.name}`,
          category: 'territorio',
          narrative: `A polícia de New Nort grampeou rotas ligadas à ${rivalOrg.name} em ${territory.name}, e a cúpula da ${playerOrg.name} precisa decidir como proteger as rotas sem expor a Família.`,
          choices: [
            {
              id: 'proteger_rotas',
              label: 'Proteger as rotas e mudar os horários das entregas',
              outcomeText: `A cúpula protegeu as rotas em ${territory.name} sem transformar a tensão em guerra aberta.`,
              effects: {
                cash: 12000,
                reputacao: 6,
                inteligencia: 4,
                suspicion: 6,
                territoryInfluenceDelta: { territoryId: territory.id, amount: 7 },
              },
            },
            {
              id: 'sabotagem_discreta',
              label: 'Recuar e reforçar blindagem jurídica',
              outcomeText: 'Você evitou exposição desnecessária e manteve os registros fora do alcance das escutas.',
              effects: {
                inteligencia: 5,
                suspicion: -8,
              },
            },
          ],
        },
        {
          id: `proc_tpl_org_infiltrado_policia__${stamp}`,
          minOrgRank: 'Subchefe',
          title: `Alerta de Informante em ${playerOrg.territory}`,
          category: 'policia',
          narrative: `Um contato no tribunal avisou que investigadores estão fotografando reuniões da cúpula da ${playerOrg.name} nos restaurantes de ${playerOrg.territory}.`,
          choices: [
            {
              id: 'trocar_qg_rotas',
              label: 'Mudar imediatamente a sede e proteger os livros da Família',
              outcomeText: 'A operação policial deu com os burros n’água e não encontrou nenhuma prova.',
              effects: { inteligencia: 5, suspicion: -12, reputacao: 6, lealdade: 4 },
            },
            {
              id: 'plantar_pista_rival',
              label: `Plantar documentos falsos desviando a polícia para a ${rivalOrg.name}`,
              outcomeText: `As viaturas invadiram os galpões da ${rivalOrg.name} enquanto a ${playerOrg.name} lucrou livremente!`,
              effects: { cash: 14000, inteligencia: 6, reputacao: 8, suspicion: -6 },
            },
          ],
        }
      );
    }

    // ============================================================================
    // TAREFAS DE BASE EXCLUSIVAS PARA ASSOCIADOS (SEM PODER, SEM EXECUÇÕES E SEM CONTATO COM O DON)
    // ============================================================================
    const activeMembership = state.membership;
    if (activeMembership && activeMembership.rank === 'Associado') {
      events.push(
        {
          id: `proc_tpl_assoc_vigia_esquina__${stamp}`,
          requiresOrg: true,
          minOrgRank: 'Associado',
          title: 'Turno de Vigia no Bairro',
          category: 'organizacao',
          narrative: `Um Soldado da ${playerOrg.name} mandou você ficar de olho na esquina da padaria durante a reunião deles e avisar imediatamente se alguma viatura estranha se aproximar.`,
          choices: [
            {
              id: 'vigiar_atento',
              label: 'Cumprir o turno em silêncio até a saída',
              outcomeText: 'Você ficou atento durante todo o encontro e deu o sinal no momento certo. O Soldado pagou sua parte e elogiou sua disciplina.',
              effects: { cash: 1200, reputacao: 4, lealdade: 5 },
            },
            {
              id: 'anotar_placas',
              label: 'Anotar placas suspeitas e reportar ao superior',
              outcomeText: 'Sua atenção extra chamou olhos positivos no grupo e rendeu uma gorjeta maior.',
              effects: { cash: 1700, inteligencia: 2, reputacao: 5, lealdade: 5 },
            },
          ],
        },
        {
          id: `proc_tpl_assoc_entrega_pacote__${stamp}`,
          requiresOrg: true,
          minOrgRank: 'Associado',
          title: 'Entrega Discreta no Centro',
          category: 'crime',
          narrative: `Um encarregado da ${playerOrg.name} entregou um pacote embrulhado em jornal e pediu para deixá-lo com o gerente de uma oficina sem abrir nem fazer perguntas.`,
          choices: [
            {
              id: 'entregar_direto',
              label: 'Fazer a entrega exatamente como pedido',
              outcomeText: 'Você entregou o pacote sem chamar atenção e voltou com o recibo verbal. Ganhou confiança na base da Família.',
              effects: { cash: 1500, lealdade: 5, reputacao: 4, suspicion: 4 },
              failChance: 0.16,
              failOutcomeText: 'Uma blitz parou seu caminho e você precisou despistar a patrulha correndo por um beco.',
              failEffects: { saude: -6, suspicion: 10, cash: 600 },
            },
            {
              id: 'recusar_pacote',
              label: 'Inventar uma desculpa e recusar a corrida',
              outcomeText: 'Você não quis se arriscar como iniciante. Ninguém lhe ameaçou, mas sua reputação caiu entre os associados.',
              effects: { reputacao: -4, lealdade: -4 },
            },
          ],
        },
        {
          id: `proc_tpl_assoc_recado_soldado__${stamp}`,
          requiresOrg: true,
          minOrgRank: 'Associado',
          title: 'Recado para um Comerciante',
          category: 'organizacao',
          narrative: `Como Associado ainda em teste na ${playerOrg.name}, você foi incumbido apenas de levar um aviso verbal para um dono de bar atrasado na parcela do mês.`,
          choices: [
            {
              id: 'entregar_aviso_firme',
              label: 'Entregar o recado com educação e firmeza',
              outcomeText: 'O comerciante entendeu a mensagem e quitou parte do atraso na hora. Você entregou o valor ao seu superior.',
              effects: { cash: 1400, reputacao: 4, lealdade: 4, suspicion: 3 },
            },
            {
              id: 'ouvir_prazo',
              label: 'Ouvir a desculpa e pedir mais um mês de prazo',
              outcomeText: 'O dono do bar agradeceu, mas seu superior achou que você pegou leve demais.',
              effects: { reputacao: -2, felicidade: 2, lealdade: -3 },
            },
          ],
        },
        {
          id: `proc_tpl_assoc_limpeza_garagem__${stamp}`,
          requiresOrg: true,
          minOrgRank: 'Associado',
          title: 'Favor na Garagem da Família',
          category: 'organizacao',
          narrative: `Os veteranos da ${playerOrg.name} pediram que você lavasse dois sedãs da equipe, trocasse as placas guardadas e deixasse tudo pronto antes do anoitecer.`,
          choices: [
            {
              id: 'caprichar_servico',
              label: 'Fazer o serviço completo sem reclamar',
              outcomeText: 'Os carros saíram impecáveis. Na hierarquia, quem cumpre tarefas simples com humildade sobe mais rápido.',
              effects: { cash: 1100, lealdade: 6, reputacao: 3 },
            },
            {
              id: 'cobrar_extra',
              label: 'Pedir pagamento adiantado antes de começar',
              outcomeText: 'Os soldados riram da audácia e mandaram outro novato fazer o favor.',
              effects: { reputacao: -5, lealdade: -5 },
            },
          ],
        }
      );
    }

    // ============================================================================
    // ORDENS DIRETAS DE EXECUÇÃO PARA ASSOCIADO, SOLDADO E CAPOREGIME
    // (Contratos de cúpula / detetive / contador traidor ficam para Caporegime+)
    // ============================================================================
    if (
      activeMembership &&
      (activeMembership.rank === 'Associado' || activeMembership.rank === 'Soldado' || activeMembership.rank === 'Caporegime')
    ) {
      const targetName1 = `${pickRandom(MALE_NAMES, rng)} ${pickRandom(LAST_NAMES, rng)}`;
      const targetName2 = `${pickRandom(MALE_NAMES, rng)} ${pickRandom(LAST_NAMES, rng)}`;
      const targetName3 = `${pickRandom(MALE_NAMES, rng)} ${pickRandom(LAST_NAMES, rng)}`;
      const targetName4 = `${pickRandom(MALE_NAMES, rng)} ${pickRandom(LAST_NAMES, rng)}`;
      const targetAvatar1 = buildHitTargetAvatar(rng);
      const targetAvatar2 = buildHitTargetAvatar(rng);
      const targetAvatar3 = buildHitTargetAvatar(rng);
      const targetAvatar4 = buildHitTargetAvatar(rng);
      const superiorTitle = activeMembership.rank === 'Associado' ? 'Soldado' : activeMembership.rank === 'Soldado' ? 'Caporegime' : 'Subchefe';
      const isAssociado = activeMembership.rank === 'Associado';

      events.push(
        {
          id: `proc_tpl_hitorder_delator__${stamp}`,
          title: 'Ordem Direta: Silenciar Informante',
          category: 'crime',
          narrative: `Seu ${superiorTitle} na ${playerOrg.name} chamou você aos fundos da cantina e entregou uma foto de ${targetName1}. O sujeito foi flagrado passando rotas da Família para a polícia. A ordem é clara: apague o delator hoje à noite.`,
          targetName: targetName1,
          targetRoleLabel: 'Alvo · Informante',
          targetAvatar: targetAvatar1,
          targetGender: 'M',
          targetAge: 36,
          choices: [
            {
              id: 'cumprir_ordem_delator',
              label: `Cumprir a ordem e apagar ${targetName1}`,
              detail: 'Escolha como executar a ordem',
              requiresKillMethod: true,
              killTargetName: targetName1,
              killTargetAvatar: targetAvatar1,
              killTargetGender: 'M',
              killTargetAge: 36,
              outcomeText: `Você cumpriu a ordem contra ${targetName1} antes que ele chegasse à delegacia. O ${superiorTitle} elogiou sua frieza e recompensou o serviço.`,
              effects: { cash: 6500, reputacao: 9, lealdade: 9, suspicion: 18, felicidade: -4 },
              failChance: 0.22,
              failOutcomeText: `${targetName1} reagiu na saída do prédio! Você concluiu o serviço, mas saiu ferido e deixou testemunhas.`,
              failEffects: { cash: 3200, saude: -18, reputacao: 4, suspicion: 28 },
            },
            {
              id: 'execucao_silenciosa_delator',
              label: `Armar uma emboscada e sumir com ${targetName1}`,
              detail: 'Usa Inteligência · Escolha a forma de execução',
              requiresKillMethod: true,
              killTargetName: targetName1,
              killTargetAvatar: targetAvatar1,
              killTargetGender: 'M',
              killTargetAge: 36,
              outcomeText: `${targetName1} desapareceu sem deixar vestígios na rua. A cúpula da ${playerOrg.name} reconheceu sua competência.`,
              effects: { cash: 7800, inteligencia: 3, reputacao: 10, lealdade: 10, suspicion: 10 },
              failChance: 0.26,
              failOutcomeText: 'O plano demorou demais e a escolta policial chegou perto. Você escapou por pouco, mas a família cobrou explicações.',
              failEffects: { saude: -14, reputacao: -6, suspicion: 22 },
            },
            isAssociado
              ? {
                  id: 'recusar_ordem_delator',
                  label: 'Recusar a missão',
                  detail: 'Sem risco de morte · Perde reputação',
                  outcomeText: `Por ser apenas Associado na ${playerOrg.name}, o ${superiorTitle} deixou passar sua recusa sem represália física, mas sua reputação caiu entre os membros.`,
                  effects: {
                    reputacao: -10,
                    lealdade: -10,
                  },
                }
              : {
                  id: 'recusar_ordem_delator',
                  label: 'Recusar a ordem e dizer que não vai sujar as mãos',
                  detail: 'Extremo perigo · Insubordinação na máfia',
                  outcomeText: `Você desafiou o ${superiorTitle} na cara dele. Na mesma madrugada, soldados da ${playerOrg.name} invadiram sua casa, espancaram você brutalmente e decretaram sua expulsão como traidor.`,
                  effects: {
                    saude: -36,
                    felicidade: -28,
                    reputacao: -28,
                    lealdade: -28,
                    expelOrg: true,
                    deathChance: 0.42,
                    deathReason: `Executado pela ${playerOrg.name} após recusar uma ordem direta de eliminação contra um informante.`,
                  },
                },
          ],
        },
        {
          id: `proc_tpl_hitorder_devedor__${stamp}`,
          title: 'Ordem de Cobrança Final',
          category: 'crime',
          narrative: `Um oficial da ${playerOrg.name} entregou uma pasta sobre ${targetName2}, um comerciante que desviou dinheiro da banca da família e ainda zombou dos cobradores. "Quero esse cara apagado para servir de exemplo ao bairro inteiro."`,
          targetName: targetName2,
          targetRoleLabel: 'Alvo · Devedor',
          targetAvatar: targetAvatar2,
          targetGender: 'M',
          targetAge: 42,
          choices: [
            {
              id: 'executar_devedor',
              label: `Executar ${targetName2} para dar o recado da família`,
              detail: 'Escolha como executar a ordem',
              requiresKillMethod: true,
              killTargetName: targetName2,
              killTargetAvatar: targetAvatar2,
              killTargetGender: 'M',
              killTargetAge: 42,
              outcomeText: `O recado foi dado. Na manhã seguinte, todos os devedores da ${playerOrg.name} quitaram suas contas sem atraso.`,
              effects: { cash: 5400, reputacao: 8, lealdade: 8, suspicion: 16, felicidade: -3 },
              failChance: 0.2,
              failOutcomeText: `${targetName2} estava armado atrás do balcão! Você sobreviveu ao confronto e encerrou o serviço, mas levou ferimentos sérios.`,
              failEffects: { cash: 2500, saude: -22, reputacao: 3, suspicion: 25 },
            },
            isAssociado
              ? {
                  id: 'recusar_execucao_devedor',
                  label: 'Recusar o contrato',
                  detail: 'Sem risco de morte · Perde reputação',
                  outcomeText: `Como você ainda é Associado, a ${playerOrg.name} passou o serviço para outro cobrador sem tocar em você, mas sua reputação na família diminuiu.`,
                  effects: {
                    reputacao: -9,
                    lealdade: -9,
                  },
                }
              : {
                  id: 'recusar_execucao_devedor',
                  label: 'Recusar-se a matar o comerciante',
                  detail: 'Traição à hierarquia · Risco de morte',
                  outcomeText: `Na máfia ninguém questiona uma ordem de sangue. Dois soldados interceptaram você no beco, cobraram o preço da desobediência com ferro e anunciaram que você está fora da ${playerOrg.name}.`,
                  effects: {
                    saude: -34,
                    felicidade: -25,
                    reputacao: -26,
                    lealdade: -26,
                    expelOrg: true,
                    deathChance: 0.36,
                    deathReason: `Morto em represália pela ${playerOrg.name} após se recusar a cumprir uma ordem de execução.`,
                  },
                },
          ],
        },
        {
          id: `proc_tpl_hitorder_sem_motivo_capo__${stamp}`,
          title: 'Ordem Seca Sem Explicação',
          category: 'organizacao',
          narrative: `Sem dizer o porquê, seu Caporegime na ${playerOrg.name} deslizou um bilhete com o nome "${targetName3}" e um endereço sobre a mesa. Quando você perguntou o motivo, ele respondeu frio: "Você é ${activeMembership.rank}, não é pago para perguntar. Apague ele hoje."`,
          targetName: targetName3,
          targetRoleLabel: 'Alvo · Contrato Interno',
          targetAvatar: targetAvatar3,
          targetGender: 'M',
          targetAge: 39,
          choices: [
            {
              id: 'obedecer_sem_perguntar',
              label: `Obedecer em silêncio e apagar ${targetName3}`,
              detail: 'Escolha como executar a ordem',
              requiresKillMethod: true,
              killTargetName: targetName3,
              killTargetAvatar: targetAvatar3,
              killTargetGender: 'M',
              killTargetAge: 39,
              outcomeText: `Você cumpriu o serviço sem fazer perguntas. O Caporegime apertou sua mão em silêncio: "Agora sei que posso confiar em você."`,
              effects: { cash: 6000, reputacao: 10, lealdade: 10, suspicion: 15, felicidade: -5 },
              failChance: 0.2,
              failOutcomeText: 'O alvo percebeu a aproximação e houve troca de tiros. Você completou o serviço ferido e sob sirenes ao longe.',
              failEffects: { cash: 2800, saude: -20, reputacao: 4, suspicion: 26 },
            },
            isAssociado
              ? {
                  id: 'recusar_sem_motivo',
                  label: 'Recusar o bilhete',
                  detail: 'Sem risco de morte · Perde reputação',
                  outcomeText: `O Caporegime recolheu o bilhete sem ameaçar você — missões de sangue não são obrigatórias para Associados —, mas sua reputação caiu.`,
                  effects: {
                    reputacao: -11,
                    lealdade: -11,
                  },
                }
              : {
                  id: 'recusar_sem_motivo',
                  label: 'Recusar por não saber quem é o alvo nem o motivo',
                  detail: 'Desobediência grave · Retaliação imediata',
                  outcomeText: `O Caporegime não levantou a voz — apenas acenou para os seguranças na porta. Você levou uma surra brutal e foi expulso da ${playerOrg.name} sob ameaça de morte.`,
                  effects: {
                    saude: -38,
                    felicidade: -30,
                    reputacao: -30,
                    lealdade: -30,
                    expelOrg: true,
                    deathChance: 0.45,
                    deathReason: `Executado na mesa do Caporegime da ${playerOrg.name} por recusar uma ordem sem questionamento.`,
                  },
                },
          ],
        },
        ...(isCapoOrHigher
          ? [
              {
                id: `proc_tpl_hitorder_sem_motivo_cupula__${stamp}`,
                minOrgRank: 'Caporegime' as const,
                title: 'Envelope Lacrado da Cúpula',
                category: 'organizacao' as const,
          narrative: `Um mensageiro de confiança de ${playerOrg.leader} entregou um envelope lacrado contendo apenas uma foto de ${targetName4}, a rotina dele e um recado curto: "Resolva isso antes da meia-noite. Nenhum motivo será dado."`,
          targetName: targetName4,
          targetRoleLabel: 'Alvo · Envelope da Cúpula',
          targetAvatar: targetAvatar4,
          targetGender: 'M' as const,
          targetAge: 46,
          choices: [
            {
              id: 'cumprir_envelope_cupula',
              label: `Cumprir a ordem da cúpula e eliminar ${targetName4}`,
              detail: 'Escolha como executar a ordem',
              requiresKillMethod: true,
              killTargetName: targetName4,
              killTargetAvatar: targetAvatar4,
              killTargetGender: 'M' as const,
              killTargetAge: 46,
              outcomeText: `O trabalho foi feito com precisão cirúrgica. Dias depois, chegou a você um envelope gordo e o reconhecimento direto de ${playerOrg.leader}.`,
              effects: { cash: 8500, reputacao: 12, lealdade: 12, suspicion: 17, felicidade: -5 },
              failChance: 0.24,
              failOutcomeText: `${targetName4} tinha guarda-costas escondidos! Você cumpriu a ordem à força, mas saiu baleado no ombro.`,
              failEffects: { cash: 4000, saude: -24, reputacao: 5, suspicion: 28 },
            },
            isAssociado
              ? {
                  id: 'recusar_envelope_cupula',
                  label: 'Recusar e devolver o envelope',
                  detail: 'Sem risco de morte · Perde reputação',
                  outcomeText: `O mensageiro recolheu o envelope em silêncio. Como Associado você não é obrigado a aceitar execuções, mas o gesto custou reputação na ${playerOrg.name}.`,
                  effects: {
                    reputacao: -12,
                    lealdade: -12,
                  },
                }
              : {
                  id: 'recusar_envelope_cupula',
                  label: 'Devolver o envelope e recusar o serviço',
                  detail: 'Desafiar o Don · Risco altíssimo de execução',
                  outcomeText: `Ninguém devolve um pedido de ${playerOrg.leader} sem pagar em sangue. Você escapou por milagre de uma emboscada da cúpula, gravemente ferido e banido para sempre da ${playerOrg.name}.`,
                  effects: {
                    saude: -44,
                    felicidade: -35,
                    reputacao: -35,
                    lealdade: -35,
                    expelOrg: true,
                    deathChance: 0.55,
                    deathReason: `Executado por ordem direta de ${playerOrg.leader} após recusar o envelope lacrado da cúpula.`,
                  },
                },
              ],
              },
            ]
          : [])
      );

      // Motivos diversos adicionais para ordens de execução da Família
      const diverseHitMotives: Array<{
        slug: string;
        title: string;
        roleLabel: string;
        gender: 'M' | 'F';
        age: number;
        narrative: (name: string) => string;
        choiceLabel: (name: string) => string;
        outcomeText: (name: string) => string;
        failOutcomeText: (name: string) => string;
        cash: number;
        failCash: number;
        failChance: number;
        rep: number;
        suspicion: number;
        refuseDeathChance: number;
        refuseDeathReason: string;
      }> = [
        {
          slug: 'territorio_invadido',
          title: 'Invasão de Ponto de Proteção',
          roleLabel: 'Alvo · Cobrador Rival',
          gender: 'M',
          age: 34,
          narrative: (n) =>
            `${n} vem cobrando comerciantes que pertencem à ${playerOrg.name} e espalhando que a Família perdeu força no bairro. Seu ${superiorTitle} determinou o fim dessa ousadia ainda hoje.`,
          choiceLabel: (n) => `Eliminar ${n} para recuperar o controle do território`,
          outcomeText: (n) =>
            `Com ${n} fora de cena, os comerciantes voltaram a pagar pontualmente à ${playerOrg.name} e ninguém mais ousou atravessar a fronteira.`,
          failOutcomeText: (n) =>
            `${n} estava cercado por comparsas armados na esquina! Você concluiu o serviço, mas escapou ferido com a rua inteira em alerta.`,
          cash: 6800,
          failCash: 3400,
          failChance: 0.24,
          rep: 9,
          suspicion: 17,
          refuseDeathChance: 0.38,
          refuseDeathReason: `Executado pela ${playerOrg.name} por se recusar a defender o território da Família.`,
        },
        {
          slug: 'contador_traidor',
          title: 'Queima de Arquivo Contábil',
          roleLabel: 'Alvo · Contador Corrupto',
          gender: 'M',
          age: 51,
          narrative: (n) =>
            `O antigo contador ${n} guardou cópias do livro-caixa paralelo da ${playerOrg.name} e tentou negociar imunidade com a promotoria. Antes que a pasta chegue ao tribunal, ele precisa desaparecer.`,
          choiceLabel: (n) => `Silenciar ${n} e destruir o livro-caixa`,
          outcomeText: (n) =>
            `Você encerrou o vazamento de ${n} e entregou o livro original ao ${superiorTitle}, evitando uma operação federal inteira contra a ${playerOrg.name}.`,
          failOutcomeText: () =>
            `Ao invadir o escritório, o alarme disparou antes de você localizar todas as folhas. Você concluiu o trabalho, mas deixou rastros.`,
          cash: 8200,
          failCash: 3900,
          failChance: 0.25,
          rep: 11,
          suspicion: 19,
          refuseDeathChance: 0.44,
          refuseDeathReason: `Morto pela ${playerOrg.name} após deixar o contador traidor escapar com os registros da Família.`,
        },
        {
          slug: 'desvio_carga',
          title: 'Acerto por Desvio de Carga',
          roleLabel: 'Alvo · Motorista Infiel',
          gender: 'M',
          age: 40,
          narrative: (n) =>
            `${n} vinha desviando caixas de mercadoria contrabandeada da ${playerOrg.name} nas madrugadas do porto e revendendo por fora. A cúpula descobriu o rombo e ordenou punição definitiva.`,
          choiceLabel: (n) => `Interceptar e executar ${n} no galpão`,
          outcomeText: (n) =>
            `Você recuperou parte do carregamento desviado por ${n} e deu um exemplo cruel a toda a equipe do porto.`,
          failOutcomeText: (n) =>
            `${n} tentou fugir de caminhonete pelo cais e houve troca de tiros. O serviço foi concluído, mas você saiu machucado.`,
          cash: 6100,
          failCash: 2900,
          failChance: 0.21,
          rep: 8,
          suspicion: 15,
          refuseDeathChance: 0.35,
          refuseDeathReason: `Eliminado pela ${playerOrg.name} após se recusar a punir o desvio no porto.`,
        },
        {
          slug: 'testemunha_inconveniente',
          title: 'Testemunha Fora do Tribunal',
          roleLabel: 'Alvo · Testemunha Ocular',
          gender: 'M',
          age: 32,
          narrative: (n) =>
            `${n} presenciou um acerto de contas da ${playerOrg.name} atrás do teatro e se recusou a aceitar o suborno do advogado. Seu depoimento está marcado para o próximo mês.`,
          choiceLabel: (n) => `Impedir que ${n} chegue à audiência`,
          outcomeText: () =>
            `O caso foi arquivado por falta de testemunhas. O ${superiorTitle} elogiou a discrição do serviço.`,
          failOutcomeText: (n) =>
            `Havia patrulha discreta perto do prédio de ${n}. Você cumpriu a ordem às pressas e aumentou a suspeita policial.`,
          cash: 7400,
          failCash: 3500,
          failChance: 0.26,
          rep: 10,
          suspicion: 20,
          refuseDeathChance: 0.4,
          refuseDeathReason: `Executado pela ${playerOrg.name} por colocar os chefes em risco diante do tribunal.`,
        },
        {
          slug: 'tira_chantagista',
          title: 'Policial Ganancioso Demais',
          roleLabel: 'Alvo · Detetive Chantagista',
          gender: 'M',
          age: 45,
          narrative: (n) =>
            `O detetive ${n}, que recebia propina por rodada da ${playerOrg.name}, dobrou o valor da mesada e ameaçou emitir mandados se não recebesse hoje. A ordem de ${playerOrg.leader} é encerrar a chantagem pela raiz.`,
          choiceLabel: (n) => `Armar encontro falso e eliminar ${n}`,
          outcomeText: (n) =>
            `A morte do detetive ${n} fechou o canal de extorsão e mostrou à delegacia que acordos com a ${playerOrg.name} não se rompem.`,
          failOutcomeText: (n) =>
            `${n} percebeu a emboscada no estacionamento e sacou o revólver! Você saiu ferido e com grande atenção da corregedoria.`,
          cash: 9200,
          failCash: 4300,
          failChance: 0.29,
          rep: 12,
          suspicion: 26,
          refuseDeathChance: 0.48,
          refuseDeathReason: `Executado por ordem da cúpula da ${playerOrg.name} após recusar eliminar o detetive chantagista.`,
        },
        {
          slug: 'sabotagem_clube',
          title: 'Vingança pelo Incêndio no Clube',
          roleLabel: 'Alvo · Sabotador Contratado',
          gender: 'M',
          age: 29,
          narrative: (n) =>
            `Foi confirmado que ${n} ateou fogo à sala clandestina de jogos da ${playerOrg.name} a mando de inimigos, destruindo o caixa do mês. A Família quer uma resposta à altura.`,
          choiceLabel: (n) => `Caçar e executar ${n} sem deixar recado`,
          outcomeText: (n) =>
            `A dívida de sangue foi cobrada. Os frequentadores e aliados da ${playerOrg.name} entenderam que ninguém sabota o império impunemente.`,
          failOutcomeText: (n) =>
            `${n} correu pelos telhados e atirou antes de cair. Você finalizou a ordem, mas voltou ferido para o bairro.`,
          cash: 6600,
          failCash: 3100,
          failChance: 0.22,
          rep: 9,
          suspicion: 16,
          refuseDeathChance: 0.37,
          refuseDeathReason: `Morto pela ${playerOrg.name} por covardia após o ataque ao clube da Família.`,
        },
      ];

      for (const motive of diverseHitMotives) {
        const requiresCapo =
          motive.slug === 'contador_traidor' || motive.slug === 'tira_chantagista';
        if (requiresCapo && !isCapoOrHigher) continue;
        const targetName = `${pickRandom(MALE_NAMES, rng)} ${pickRandom(LAST_NAMES, rng)}`;
        const targetAvatar = buildHitTargetAvatar(rng, motive.gender);
        events.push({
          id: `proc_tpl_hitorder_${motive.slug}__${stamp}`,
          requiresOrg: true,
          minOrgRank: requiresCapo ? 'Caporegime' : 'Associado',
          title: motive.title,
          category: 'crime',
          narrative: motive.narrative(targetName),
          targetName,
          targetRoleLabel: motive.roleLabel,
          targetAvatar,
          targetGender: motive.gender,
          targetAge: motive.age,
          choices: [
            {
              id: `cumprir_${motive.slug}`,
              label: motive.choiceLabel(targetName),
              detail: 'Escolha como executar a ordem',
              requiresKillMethod: true,
              killTargetName: targetName,
              killTargetAvatar: targetAvatar,
              killTargetGender: motive.gender,
              killTargetAge: motive.age,
              outcomeText: motive.outcomeText(targetName),
              effects: {
                cash: motive.cash,
                reputacao: motive.rep,
                lealdade: motive.rep,
                suspicion: motive.suspicion,
                felicidade: -4,
              },
              failChance: motive.failChance,
              failOutcomeText: motive.failOutcomeText(targetName),
              failEffects: {
                cash: motive.failCash,
                saude: -20,
                reputacao: Math.max(2, Math.round(motive.rep * 0.4)),
                suspicion: motive.suspicion + 10,
              },
            },
            isAssociado
              ? {
                  id: `recusar_${motive.slug}`,
                  label: 'Recusar a missão',
                  detail: 'Sem risco de morte · Perde reputação',
                  outcomeText: `Por ser Associado na ${playerOrg.name}, o ${superiorTitle} deixou passar sua recusa sem violência, mas sua reputação caiu entre os membros.`,
                  effects: {
                    reputacao: -10,
                    lealdade: -10,
                  },
                }
              : {
                  id: `recusar_${motive.slug}`,
                  label: 'Recusar a ordem de execução',
                  detail: 'Traição à hierarquia · Risco de morte',
                  outcomeText: `Você desafiou o comando da ${playerOrg.name}. Na mesma noite, soldados cercaram sua porta e cobraram a desobediência com sangue e expulsão.`,
                  effects: {
                    saude: -36,
                    felicidade: -28,
                    reputacao: -28,
                    lealdade: -28,
                    expelOrg: true,
                    deathChance: motive.refuseDeathChance,
                    deathReason: motive.refuseDeathReason,
                  },
                },
          ],
        });
      }
    }
  }

  // ============================================================================
  // EVENTOS GERAIS DE NEGÓCIOS, RELACIONAMENTOS, FINANÇAS E PRISÃO
  // ============================================================================
  if (ownedBiz && !state.police.imprisoned) {
    events.push(
      {
        id: `proc_tpl_biz_fornecedor__${stamp}`,
        title: `Oportunidade Comercial em ${ownedBiz.name}`,
        category: 'negocios',
        narrative: `Um fornecedor exclusivo ofereceu parceria de longo prazo para ${ownedBiz.name}, prometendo margem maior, mas exigindo contrato sem notas fiscais completas.`,
        choices: [
          {
            id: 'aceitar_fornecedor',
            label: 'Fechar acordo informal por lucro maior',
            outcomeText: `As margens de ${ownedBiz.name} dispararam este mês e seu caixa agradeceu.`,
            effects: { cash: 16000, businessDeltaValue: 10000, suspicion: 9 },
          },
          {
            id: 'contrato_formal',
            label: 'Exigir documentação 100% regularizada',
            outcomeText: `O lucro foi mais modesto, mas a reputação limpa de ${ownedBiz.name} afastou fiscais.`,
            effects: { cash: 6500, suspicion: -6, reputacao: 4 },
          },
        ],
      },
      {
        id: `proc_tpl_biz_expansao_vip__${stamp}`,
        title: `Clientela de Elite em ${ownedBiz.name}`,
        category: 'negocios',
        narrative: `Empresários e figuras influentes do bairro querem reservar um espaço VIP permanente em ${ownedBiz.name}.`,
        choices: [
          {
            id: 'abrir_sala_reservada',
            label: 'Inaugurar sala VIP exclusiva ($4.000 de investimento)',
            outcomeText: `A nova ala VIP valorizou ${ownedBiz.name} e atraiu contratos de alto padrão!`,
            effects: { cash: 14500, businessDeltaValue: 12000, reputacao: 5 },
          },
          {
            id: 'manter_operacao_padrao',
            label: 'Atender no salão principal sem custos extras',
            outcomeText: 'O movimento extra rendeu bom faturamento sem alterar a rotina da empresa.',
            effects: { cash: 7200, reputacao: 3 },
          },
        ],
      }
    );
  }

  if (pickedRel && age >= 12) {
    const pickedRoleLabel = formatRoleForGender(pickedRel.role, pickedRel.gender);
    const pickedRelDisplay = formatRelativeName(pickedRel);
    const pickedHasKinshipTag = pickedRelDisplay !== pickedRel.name;
    const pickedNarrativeName = pickedHasKinshipTag
      ? pickedRelDisplay
      : `${pickedRel.name} (${pickedRoleLabel})`;
    const aloneWord = pickedRel.gender === 'F' ? 'sozinha' : 'sozinho';
    events.push(
      {
        id: `proc_tpl_rel_pedido_ajuda__${stamp}`,
        title: `Pedido Urgente de ${pickedRelDisplay}`,
        category: 'relacionamentos',
        narrative: `${pickedNarrativeName} procurou você em casa enfrentando um problema delicado e pediu um conselho ou ajuda prática.`,
        choices: [
          {
            id: 'ajudar_total',
            label: age >= 18 ? 'Ajudar com recursos e presença pessoal' : 'Ficar ao lado e ajudar no que puder',
            outcomeText: `Sua atitude fortaleceu profundamente a confiança de ${pickedRelDisplay} em você.`,
            effects: {
              cash: age >= 18 ? -1800 : 0,
              relationshipDelta: 14,
              trustDelta: 15,
              targetRelationshipId: pickedRel.id,
              reputacao: 4,
            },
          },
          {
            id: 'aconselhar',
            label: 'Dar apenas um conselho estratégico',
            outcomeText: `${pickedRelDisplay} ouviu sua análise e conseguiu resolver metade do problema ${aloneWord}.`,
            effects: {
              inteligencia: 3,
              relationshipDelta: 5,
              trustDelta: 4,
              targetRelationshipId: pickedRel.id,
            },
          },
          {
            id: 'recusar_ajuda',
            label: 'Dizer que não pode se envolver agora',
            outcomeText: `${pickedRelDisplay} se retirou em silêncio, deixando o clima frio entre vocês.`,
            effects: {
              relationshipDelta: -12,
              trustDelta: -14,
              targetRelationshipId: pickedRel.id,
            },
          },
        ],
      },
      {
        id: `proc_tpl_rel_celebracao_familia__${stamp}`,
        title: `Encontro Especial com ${pickedRelDisplay}`,
        category: 'relacionamentos',
        narrative: `${pickedNarrativeName} convidou você para um almoço reservado em uma cantina tranquila para conversar sobre o futuro.`,
        choices: [
          {
            id: 'presentear_prestigiar',
            label: age >= 18 ? 'Levar um presente especial e dedicar atenção total' : 'Dedicar atenção total durante todo o almoço',
            outcomeText: `O encontro foi memorável e aproximou ainda mais você e ${pickedRelDisplay}.`,
            effects: {
              cash: age >= 18 ? -900 : 0,
              relationshipDelta: 12,
              trustDelta: 10,
              felicidade: 6,
              targetRelationshipId: pickedRel.id,
            },
          },
          {
            id: 'conversar_planos',
            label: 'Aproveitar para alinhar planos de futuro e carreira',
            outcomeText: 'A conversa franca trouxe ótimas ideias e fortaleceu o respeito mútuo.',
            effects: {
              inteligencia: 4,
              relationshipDelta: 7,
              targetRelationshipId: pickedRel.id,
            },
          },
        ],
      }
    );
  }

  // Eventos diversos baseados na trajetória do personagem (Nota escolar, Amizades, Boxe/Força, Patrimônio)
  const schoolGrade = state.character.schoolGrade ?? 72;
  const livingFriend = state.relationships.find((r) => r.role === 'Amigo(a)' && r.alive);
  if (livingFriend && age >= 5 && age <= 15) {
    const friendRole = formatRoleForGender(livingFriend.role, livingFriend.gender);
    events.push({
      id: `proc_tpl_traj_amigo_convite__${stamp}`,
      title: `${livingFriend.name} (${friendRole}) Chama Você`,
      category: 'relacionamentos',
      narrative: `${livingFriend.name} (${friendRole}) bateu no portão da sua casa convidando você para brincar no quintal e trocar figurinhas na tarde de folga.`,
      choices: [
        {
          id: 'brincar_junto',
          label: 'Aceitar o convite e passar a tarde juntos',
          outcomeText: `Vocês se divertiram muito e a amizade com ${livingFriend.name} ficou ainda mais forte.`,
          effects: { felicidade: 6, saude: 2, relationshipDelta: 10, trustDelta: 6, targetRelationshipId: livingFriend.id },
        },
        {
          id: 'estudar_antes',
          label: 'Convidar para revisar a lição de casa juntos primeiro',
          outcomeText: `Vocês terminaram os exercícios rápido e ainda sobrou tempo para jogar conversa fora.`,
          effects: { inteligencia: 4, felicidade: 3, relationshipDelta: 6, targetRelationshipId: livingFriend.id },
        },
      ],
    });
  }

  if (age >= 6 && age <= 17 && schoolGrade >= 85) {
    events.push({
      id: `proc_tpl_traj_nota_destaque__${stamp}`,
      title: 'Destaque no Quadro de Honra',
      category: 'vida',
      narrative: `Suas notas exemplares chamaram a atenção da diretoria da escola, que convidou você para representar a turma na olimpíada estudantil.`,
      choices: [
        {
          id: 'aceitar_olimpiada',
          label: 'Participar da olimpíada e representar o colégio',
          outcomeText: 'Você conquistou o troféu de honra e recebeu aplausos dos professores e da sua família.',
          effects: { inteligencia: 5, reputacao: 4, felicidade: 5 },
        },
        {
          id: 'dar_monitoria',
          label: 'Oferecer aulas particulares para colegas da turma',
          outcomeText: 'Além de consolidar o conteúdo, você levantou um bom dinheiro com sua dedicação.',
          effects: { cash: 180, inteligencia: 3, reputacao: 3 },
        },
      ],
    });
  } else if (age >= 6 && age <= 17 && schoolGrade < 55) {
    events.push({
      id: `proc_tpl_traj_nota_recuperacao__${stamp}`,
      title: 'Recado da Diretoria no Boletim',
      category: 'vida',
      narrative: `A coordenação da escola mandou um bilhete para sua casa avisando que suas notas caíram bastante neste bimestre.`,
      choices: [
        {
          id: 'prometer_melhorar',
          label: 'Montar um plano de estudos em casa com seus pais',
          outcomeText: 'Você organizou seus cadernos e recuperou o ritmo nas aulas seguintes.',
          effects: { inteligencia: 4, felicidade: -2, relationshipDelta: 4, targetRelationshipId: mother?.id || father?.id },
        },
        {
          id: 'ignorar_bilhete',
          label: 'Dar de ombros e dizer que a rua ensina mais',
          outcomeText: 'Seus pais ficaram chateados, mas você se sentiu mais independente.',
          effects: { reputacao: 2, felicidade: 2, relationshipDelta: -6, targetRelationshipId: mother?.id || father?.id },
        },
      ],
    });
  }

  if (age >= 12 && (state.character.strengthScore ?? 0) >= 10 && !state.police.imprisoned) {
    events.push({
      id: `proc_tpl_traj_ringue_desafio__${stamp}`,
      title: 'Desafio no Clube de Boxe',
      category: 'saude',
      narrative: `Sua forma física e disciplina nos treinos chamaram a atenção no ginásio, e um lutador local propôs uma exibição beneficente no ringue.`,
      choices: [
        {
          id: 'subir_no_ringue',
          label: 'Subir no ringue e mostrar sua técnica',
          requiresBoxingMatch: true,
          outcomeText: 'A plateia vibrou com sua resistência e seu nome ganhou fama no clube.',
          effects: { saude: 4, reputacao: 5, felicidade: 4, cash: age >= 18 ? 900 : 120 },
        },
        {
          id: 'apenas_treinar_corner',
          label: 'Preferir ajudar no treino tático sem arriscar lesão',
          outcomeText: 'Você aperfeiçoou sua leitura de combate e evitou hematomas desnecessários.',
          effects: { inteligencia: 3, saude: 3 },
        },
      ],
    });
  }

  if (age >= 18 && !state.police.imprisoned) {
    events.push(
      {
        id: `proc_tpl_adulto_leilao_fechado__${stamp}`,
        title: 'Leilão Fechado no Salão Comercial',
        category: 'financas',
        narrative: `Um lote de títulos privados e bens apreendidos entrou em leilão reservado em um salão discreto do centro.`,
        choices: [
          {
            id: 'dar_lance',
            label: 'Dar lance competitivo ($5.000)',
            outcomeText: 'Você arrematou os lotes abaixo do valor de mercado e revendeu com ótimo ganho.',
            effects: { cash: 11500, inteligencia: 3 },
            failChance: 0.3,
            failOutcomeText: 'Os papéis tinham pendências judiciais e você recuperou menos do que pagou.',
            failEffects: { cash: -3500 },
          },
          {
            id: 'observar_quem_compra',
            label: 'Apenas mapear os compradores influentes do leilão',
            outcomeText: 'Você descobriu quem realmente detém liquidez na cidade.',
            effects: { inteligencia: 4, reputacao: 3 },
          },
        ],
      },
      {
        id: `proc_tpl_adulto_clube_charutos__${stamp}`,
        title: 'Noite de Contatos no Clube Privado',
        category: 'vida',
        narrative: 'Advogados, empresários e figuras conhecidas reuniram-se em um salão reservado de um clube privado no centro para falar sobre novos negócios.',
        choices: [
          {
            id: 'fechar_consultoria',
            label: 'Sentar à mesa principal e intermediar contatos',
            outcomeText: 'A conversa rendeu uma ótima comissão e novos conhecidos na alta roda.',
            effects: { cash: 4500, reputacao: 5, inteligencia: 3 },
          },
          {
            id: 'sondar_investigacoes',
            label: 'Conversar discretamente com os advogados presentes',
            outcomeText: 'Você ouviu dicas preciosas sobre como proteger seu patrimônio sem chamar atenção.',
            effects: { inteligencia: 4, suspicion: -7 },
          },
        ],
      },
      {
        id: `proc_tpl_adulto_galeria_arte__${stamp}`,
        title: 'Exposição Privada de Relógios',
        category: 'financas',
        narrative: `Um colecionador organizou uma noite fechada em um casarão antigo para vender peças raras e relógios suíços sem passar por leiloeiros oficiais.`,
        choices: [
          {
            id: 'arrematar_relogio',
            label: 'Comprar um relógio raro para revender depois ($3.000)',
            outcomeText: 'No mês seguinte um comprador pagou mais do que o dobro pela peça.',
            effects: { cash: 6800, inteligencia: 3, reputacao: 3 },
            failChance: 0.25,
            failOutcomeText: 'O relógio precisou de restauração cara e acabou saindo no prejuízo.',
            failEffects: { cash: -2400 },
          },
          {
            id: 'apenas_circular_galeria',
            label: 'Apenas circular pelo salão e conhecer os convidados',
            outcomeText: 'Você trocou boas palavras com gente influente sem gastar nada.',
            effects: { reputacao: 4, felicidade: 3 },
          },
        ],
      },
      {
        id: `proc_tpl_adulto_viagem_fim_semana__${stamp}`,
        title: 'Convite para o Litoral',
        category: 'saude',
        narrative: `O cansaço das últimas rodadas começou a pesar, e ${npcName} convidou você para descansar na praia, longe da correria do centro.`,
        choices: [
          {
            id: 'aceitar_viagem',
            label: 'Aceitar o convite e recarregar as energias ($1.200)',
            outcomeText: 'O descanso longe da correria fez maravilhas pelo seu humor e saúde.',
            effects: { cash: -1200, saude: 7, felicidade: 8 },
          },
          {
            id: 'ficar_trabalhando',
            label: 'Ficar na cidade adiantando compromissos',
            outcomeText: 'Você perdeu o descanso, mas fechou pendências que renderam um dinheiro extra.',
            effects: { cash: 2600, saude: -3, inteligencia: 3 },
          },
        ],
      },
      {
        id: `proc_tpl_adulto_imprensa_local__${stamp}`,
        title: 'Repórter Curioso no Café',
        category: 'vida',
        narrative: `Um jornalista de um jornal local reconheceu você em uma cafeteria do centro e puxou assunto sobre o aumento do poder das famílias na cidade.`,
        choices: [
          {
            id: 'responder_evasivo',
            label: 'Mudar de assunto com educação e pagar o café',
            outcomeText: 'Você manteve a compostura e não deixou nenhuma frase comprometida para o jornal.',
            effects: { inteligencia: 4, suspicion: -4 },
          },
          {
            id: 'dar_declaracao_elegante',
            label: 'Falar sobre geração de empregos e projetos da cidade',
            outcomeText: 'A entrevista saiu elogiosa na edição de domingo e melhorou sua imagem pública.',
            effects: { reputacao: 5, suspicion: -5 },
          },
        ],
      }
    );
  }

  if (age >= 18 && state.police.imprisoned) {
    events.push(
      {
        id: `proc_tpl_prisao_patio__${stamp}`,
        title: 'Tensão no Pavilhão Central',
        category: 'policia',
        narrative: `Durante o banho de sol, um grupo liderado por ${npcName} tentou controlar o acesso aos telefones e recados externos da ala.`,
        choices: [
          {
            id: 'impor_respeito_ala',
            label: 'Encarar o grupo e exigir respeito ao seu nome',
            outcomeText: 'Os detentos recuaram ao lembrar das suas conexões fora dos muros.',
            effects: { reputacao: 4, saude: 2 },
          },
          {
            id: 'manter_disciplina',
            label: 'Evitar atrito e manter ficha disciplinar limpa',
            outcomeText: 'A direção anotou sua conduta exemplar para revisão de pena.',
            effects: { inteligencia: 3, suspicion: -4 },
          },
        ],
      },
      {
        id: `proc_tpl_prisao_advogado_revisao__${stamp}`,
        title: 'Audiência da Comissão Disciplinar',
        category: 'policia',
        narrative: 'Um defensor administrativo visitou o bloco carcerário revisando prontuários e avaliando o comportamento dos internos.',
        choices: [
          {
            id: 'apresentar_leitura',
            label: 'Apresentar relatórios de leitura e trabalho interno',
            outcomeText: 'Seu parecer positivo ajudou a reduzir a suspeita das autoridades.',
            effects: { inteligencia: 4, suspicion: -6 },
          },
          {
            id: 'negociar_celas',
            label: 'Usar influência para melhorar as condições da sua cela',
            outcomeText: 'Você conseguiu alimentação e descanso melhores dentro do pavilhão.',
            effects: { cash: -1200, saude: 6, felicidade: 5 },
          },
        ],
      }
    );
  }

  if (age >= 6 && age <= 17 && !state.police.imprisoned && state.character.attributes.felicidade <= 55) {
    const guardianLabel = mother
      ? formatRelativeName(mother)
      : father
      ? formatRelativeName(father)
      : 'seus responsáveis';
    events.push({
      id: `proc_tpl_escola_psicologo_obrigatorio__${stamp}`,
      title: 'Convocação Escolar: Acompanhamento Psicológico',
      category: 'saude',
      narrative: `A coordenação da escola chamou ${guardianLabel} para uma reunião e determinou que você passe por acompanhamento psicológico devido ao seu desânimo recente em sala de aula.`,
      choices: [
        {
          id: 'aceitar_psicologo_escola',
          label: 'Ir ao psicólogo levado pelos seus pais e conversar abertamente',
          outcomeText: `${guardianLabel} acompanhou você ao consultório. A sessão ajudou a aliviar o peso emocional.`,
          effects: {
            felicidade: 10,
            saude: 3,
            relationshipDelta: 4,
            targetRelationshipId: mother?.id || father?.id,
          },
        },
        {
          id: 'resistir_psicologo_escola',
          label: 'Comparecer contrariado e falar o mínimo possível',
          outcomeText: 'Você cumpriu a exigência da escola sem se abrir muito durante a consulta.',
          effects: {
            felicidade: 2,
            relationshipDelta: -3,
            targetRelationshipId: mother?.id || father?.id,
          },
        },
      ],
    });
  }

  return events;
}

export function pickNextYearlyEvent(state: GameState, rng: () => number = Math.random): GameEvent | null {
  const age = state.character.age;
  const usedSet = new Set(state.usedEventIds);
  const father = state.relationships.find((r) => r.role === 'Pai' && r.alive);
  const hasMafiaFather = Boolean(father?.orgId);

  const activeIllness = state.health?.activeIllness || null;
  const isSeverelySick =
    Boolean(activeIllness && activeIllness.severity === 'grave') || state.character.attributes.saude < 28;
  const isImprisoned = Boolean(state.police.imprisoned);

  const isConditionCompatible = (ev: GameEvent): boolean => {
    const id = ev.id.toLowerCase();
    // Presos só devem receber eventos compatíveis com a prisão
    if (isImprisoned && !ev.requiresImprisoned && !id.includes('prisao')) {
      return false;
    }
    // Bebês e crianças menores de 6 anos nunca recebem eventos escolares/aulas ou de rua noturna
    if (age < 6 && (id.includes('escola') || id.includes('feira_ciencias') || id.includes('vestibular'))) {
      return false;
    }
    // Personagem gravemente doente/acamado não recebe eventos de festas, corridas ou esforço físico intenso
    if (
      isSeverelySick &&
      (id.includes('corrida') ||
        id.includes('bicicleta') ||
        id.includes('boxe') ||
        id.includes('festa') ||
        id.includes('viagem') ||
        id.includes('clube') ||
        id.includes('quadra'))
    ) {
      return false;
    }
    // Se já está com gripe/doença ativa, evita repetir o evento estacional de gripe
    if (activeIllness && (id === 'inf_febre_estacional' || id === 'bebe_resfriado_colo')) {
      return false;
    }
    return true;
  };

  const eligibleStatic = STATIC_EVENTS.filter((ev) => {
    if (usedSet.has(ev.id) || usedSet.has(getEventTemplateKey(ev.id))) return false;
    if (ev.minAge !== undefined && age < ev.minAge) return false;
    if (ev.maxAge !== undefined && age > ev.maxAge) return false;
    if (ev.requiresOrg && !state.membership) return false;
    if (ev.minOrgRank) {
      if (!state.membership) return false;
      if (MAFIA_RANKS.indexOf(state.membership.rank) < MAFIA_RANKS.indexOf(ev.minOrgRank)) {
        return false;
      }
    }
    if (ev.requiresNoOrg && state.membership) return false;
    if (ev.requiresBusiness && state.businesses.length === 0) return false;
    if (ev.requiresImprisoned && !state.police.imprisoned) return false;
    if (ev.requiresFree && state.police.imprisoned) return false;
    if (
      (ev.id === 'bebe_visita_padrinho' ||
        ev.id === 'inf_pai_cantina_omerta' ||
        ev.id === 'adol_pai_ronda_cobranca') &&
      !hasMafiaFather
    ) {
      return false;
    }
    return isConditionCompatible(ev);
  });

  const allProcedural = buildProceduralEvents(state, rng);
  // Never repeat any procedural template that already happened in this lifetime, and enforce rank/org gating uniformly
  const freshProcedural = allProcedural.filter((ev) => {
    if (usedSet.has(getEventTemplateKey(ev.id))) return false;
    if (ev.requiresOrg && !state.membership) return false;
    if (ev.minOrgRank) {
      if (!state.membership) return false;
      if (MAFIA_RANKS.indexOf(state.membership.rank) < MAFIA_RANKS.indexOf(ev.minOrgRank)) {
        return false;
      }
    }
    return isConditionCompatible(ev);
  });
  const proceduralPool = freshProcedural;

  const combined = [...eligibleStatic, ...proceduralPool];
  if (combined.length === 0) return null;

  // Prioritize trajectory-specific events first (~45% chance) so every character's path feels unique
  const trajectoryEvents = combined.filter((ev) => ev.id.includes('_traj_'));
  if (trajectoryEvents.length > 0 && rng() < 0.45) {
    return pickRandom(trajectoryEvents, rng);
  }

  // Childhood & Adolescence (1-17): blend procedural & family-origin events with high variety
  if (age >= 1 && age <= 17) {
    const familyOriginEvents = combined.filter(
      (ev) =>
        ev.id.includes('_mafia_') ||
        ev.id.includes('_civil_') ||
        ev.id.startsWith('infancia_pai_') ||
        ev.id.startsWith('adol_pai_')
    );
    if (familyOriginEvents.length > 0 && rng() < 0.4) {
      return pickRandom(familyOriginEvents, rng);
    }
    return pickRandom(combined, rng);
  }

  // Associados recebem tarefas de base; Soldados e Caporegimes têm maior chance de ordens diretas compatíveis com seu cargo
  if (state.membership && !state.police.imprisoned) {
    if (state.membership.rank === 'Associado') {
      const hitOrderEvents = combined.filter((ev) => ev.id.startsWith('proc_tpl_hitorder_'));
      if (hitOrderEvents.length > 0 && rng() < 0.4) {
        return pickRandom(hitOrderEvents, rng);
      }
      const assocErrands = combined.filter((ev) => ev.id.startsWith('proc_tpl_assoc_'));
      if (assocErrands.length > 0 && rng() < 0.45) {
        return pickRandom(assocErrands, rng);
      }
    } else if (state.membership.rank === 'Soldado') {
      const hitOrderEvents = combined.filter((ev) => ev.id.startsWith('proc_tpl_hitorder_'));
      if (hitOrderEvents.length > 0 && rng() < 0.4) {
        return pickRandom(hitOrderEvents, rng);
      }
    }
  }

  // Adult Civilian Life (18+ without Mafia membership): prioritize events where Mafia control affects civilian life & profession
  if (age >= 18 && !state.membership && !state.police.imprisoned) {
    const mafiaCatalystEvents = combined.filter(
      (ev) =>
        ev.requiresNoOrg ||
        ev.id.startsWith('civil_') ||
        ev.id.startsWith('proc_tpl_civil_')
    );
    if (mafiaCatalystEvents.length > 0 && rng() < 0.6) {
      return pickRandom(mafiaCatalystEvents, rng);
    }
  }

  return pickRandom(combined, rng);
}

export interface DecisionEventCatalogEntry {
  templateKey: string;
  source: 'static' | 'procedural' | 'arc';
  stageLabel: string;
  event: GameEvent;
}

function resolveStageLabel(ev: GameEvent, fallbackStage: string): string {
  if (ev.id.startsWith('proc_tpl_hitorder_')) return 'Máfia (Associado / Soldado)';
  if (ev.requiresImprisoned || ev.id.includes('prisao')) return 'Presídio';
  if (ev.requiresBusiness || ev.id.includes('_biz_')) return 'Empresário / Negócios';
  if (ev.requiresOrg || ev.id.includes('_org_')) return 'Máfia (Membro)';
  if (ev.requiresNoOrg || ev.id.includes('_civil_')) return 'Vida Civil (Adulto)';
  if (ev.minAge !== undefined || ev.maxAge !== undefined) {
    const min = ev.minAge ?? 1;
    const max = ev.maxAge ?? 90;
    if (max <= 3) return 'Bebê (1–3 anos)';
    if (max <= 12) return `Infância (${min}–${max} anos)`;
    if (max <= 17) return `Adolescência (${min}–${max} anos)`;
    return `Adulto (a partir de ${min} anos)`;
  }
  return fallbackStage;
}

/**
 * Retorna o catálogo completo e deduplicado de TODOS os eventos de decisão do jogo
 * (estáticos + procedurais de todas as fases da vida, carreiras, máfia, ordens de execução e prisão)
 * para consulta no Manual do Desenvolvedor (Modo Teste).
 */
export function getAllDecisionEventsCatalog(baseState: GameState): DecisionEventCatalogEntry[] {
  const entries: DecisionEventCatalogEntry[] = [];
  const seen = new Set<string>();

  const pushUnique = (ev: GameEvent, source: 'static' | 'procedural' | 'arc', fallbackStage: string) => {
    const key = getEventTemplateKey(ev.id);
    if (seen.has(key)) return;
    seen.add(key);
    entries.push({
      templateKey: key,
      source,
      stageLabel: resolveStageLabel(ev, fallbackStage),
      event: ev,
    });
  };

  for (const ev of STATIC_EVENTS) {
    pushUnique(ev, 'static', 'Evento Geral');
  }

  // Gera todos os eventos procedurais simulando cenários representativos de cada fase/trajetória
  const fixedRng = () => 0.15;
  const clone = (s: GameState): GameState => JSON.parse(JSON.stringify(s));
  const firstOrgId = baseState.organizations[0]?.id || 'belladonna';

  const scenarios: Array<{ label: string; mutate: (d: GameState) => void }> = [
    {
      label: 'Bebê (1–3 anos)',
      mutate: (d) => {
        d.character.age = 2;
        d.membership = null;
        d.police.imprisoned = false;
      },
    },
    {
      label: 'Infância · Pai Mafioso',
      mutate: (d) => {
        d.character.age = 8;
        d.character.schoolGrade = 92;
        d.membership = null;
        d.police.imprisoned = false;
        const pai = d.relationships.find((r) => r.role === 'Pai');
        if (pai) {
          pai.alive = true;
          pai.orgId = firstOrgId;
        }
        if (!d.relationships.some((r) => r.role === 'Amigo(a)' && r.alive)) {
          d.relationships.push({
            id: 'manual_sample_friend',
            name: 'Lucas Ferreira',
            role: 'Amigo(a)',
            gender: 'M',
            age: 8,
            personality: 'Leal',
            profession: 'Estudante',
            relation: 70,
            trust: 65,
            alive: true,
            avatar: d.character.avatar,
          });
        }
      },
    },
    {
      label: 'Infância · Família Civil',
      mutate: (d) => {
        d.character.age = 9;
        d.character.schoolGrade = 42;
        d.membership = null;
        d.police.imprisoned = false;
        const pai = d.relationships.find((r) => r.role === 'Pai');
        if (pai) {
          pai.alive = true;
          pai.orgId = undefined;
        }
      },
    },
    {
      label: 'Adolescência · Pai Mafioso',
      mutate: (d) => {
        d.character.age = 15;
        d.character.strengthScore = 60;
        d.membership = null;
        d.police.imprisoned = false;
        const pai = d.relationships.find((r) => r.role === 'Pai');
        if (pai) {
          pai.alive = true;
          pai.orgId = firstOrgId;
        }
      },
    },
    {
      label: 'Adolescência · Família Civil',
      mutate: (d) => {
        d.character.age = 16;
        d.membership = null;
        d.police.imprisoned = false;
        const pai = d.relationships.find((r) => r.role === 'Pai');
        if (pai) {
          pai.alive = true;
          pai.orgId = undefined;
        }
      },
    },
    {
      label: 'Adulto Civil (Com Emprego)',
      mutate: (d) => {
        d.character.age = 24;
        d.membership = null;
        d.police.imprisoned = false;
        d.character.job = {
          id: 'manual_job',
          title: 'Advogado Empresarial',
          sector: 'Jurídico',
          salary: 72000,
          minIntelligence: 60,
          minReputacao: 30,
          requiredDegreeId: 'direito',
          requiredDegreeName: 'Direito',
          coverPower: 4,
          yearsWorked: 1,
        };
      },
    },
    {
      label: 'Adulto Civil (Estudante / Sem Emprego)',
      mutate: (d) => {
        d.character.age = 20;
        d.membership = null;
        d.police.imprisoned = false;
        d.character.job = null;
        d.character.enrolledCourseId = 'direito';
      },
    },
    {
      label: 'Máfia · Associado / Soldado',
      mutate: (d) => {
        d.character.age = 26;
        d.police.imprisoned = false;
        d.membership = {
          orgId: firstOrgId,
          rank: 'Associado',
          alias: 'Il Corvo',
          missionsCompleted: 3,
          yearsInOrg: 2,
          monthsInOrg: 24,
          notoriety: 25,
          totalMafiaProfit: 15000,
        };
      },
    },
    {
      label: 'Máfia · Cúpula & Negócios',
      mutate: (d) => {
        d.character.age = 38;
        d.police.imprisoned = false;
        d.membership = {
          orgId: firstOrgId,
          rank: 'Caporegime',
          alias: 'Il Capo',
          missionsCompleted: 14,
          yearsInOrg: 10,
          monthsInOrg: 120,
          notoriety: 70,
          totalMafiaProfit: 120000,
        };
        if (d.businesses.length === 0) {
          d.businesses.push({
            id: 'manual_biz',
            name: 'Trattoria Bellini',
            category: 'Restaurante',
            purchasePrice: 80000,
            value: 95000,
            baseRevenue: 45000,
            baseExpense: 18000,
            staffCount: 6,
            maxStaff: 12,
            level: 2,
            illicitFront: false,
            illicitOperationName: 'Lavagem Discreta',
            condition: 90,
            yearsOwned: 2,
            accountant: null,
          });
        }
      },
    },
    {
      label: 'Presídio',
      mutate: (d) => {
        d.character.age = 29;
        d.police.imprisoned = true;
      },
    },
  ];

  for (const sc of scenarios) {
    const sample = clone(baseState);
    sc.mutate(sample);
    const procEvents = buildProceduralEvents(sample, fixedRng);
    for (const ev of procEvents) {
      pushUnique(ev, 'procedural', sc.label);
    }
  }

  // Arcos narrativos ativos: todas as etapas e ramificações aparecem no
  // manual, junto dos demais eventos.
  const arcSample = clone(baseState);
  arcSample.character.age = Math.max(30, arcSample.character.age);
  arcSample.police.imprisoned = false;
  arcSample.membership = {
    orgId: firstOrgId,
    rank: 'Caporegime',
    alias: 'Il Capo',
    missionsCompleted: 20,
    yearsInOrg: 10,
    monthsInOrg: 120,
    notoriety: 70,
    totalMafiaProfit: 120000,
  };
  for (const arc of STORY_ARCS) {
    let branches = ['inicio'];
    for (const stage of [1, 2, 3] as const) {
      const nextBranches = new Set<string>();
      for (const branch of branches) {
        const ev = arc.buildStage(arcSample, stage, branch);
        pushUnique(ev, 'arc', `Arco · ${arc.title} · Etapa ${stage} de 3`);
        for (const choice of ev.choices) {
          const next = choice.effects?.arcBranch || choice.failEffects?.arcBranch;
          if (next) nextBranches.add(next);
        }
      }
      branches = nextBranches.size > 0 ? Array.from(nextBranches) : branches;
    }
  }

  return entries;
}
