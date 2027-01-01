export interface UpdateLogEntry {
  date: string;
  version: string;
  title: string;
  categories: Array<{ name: string; items: string[] }>;
}

/**
 * Registro permanente das atualizações do jogo, das mais antigas para as
 * mais recentes. Em toda nova atualização, acrescente uma entrada no fim
 * desta lista; ela aparece automaticamente nos Logs das configurações de
 * teste e dentro do manual.
 */
export const UPDATE_LOGS: UpdateLogEntry[] = [
  {
    date: '26 de dezembro de 2026',
    version: 'v0.1',
    title: 'Primeira atualização: Família, Jurídico, advogados e cassino',
    categories: [
      {
        name: 'Família e Jurídico',
        items: [
          'Diplomacia, guerras de rua e investigação interna desativadas por enquanto.',
          'Servir dossiê removido do Jurídico e opção de abandonar a família removida.',
          'Card da Família com Don, sede, membros e tributo; hierarquia com menu de interações.',
          'Sistema de advogados criado, com honorários por rodada e bônus real de defesa.',
          'Empréstimo com agiota removido do jogo.',
          'Segurança pessoal e guarda-costas desativados por enquanto.',
        ],
      },
      {
        name: 'Cassino e Publicação',
        items: [
          'Roleta Europeia e Caça-Níquel entraram no Cassino das Atividades.',
          'Jogo publicado com atualização automática a cada publicação.',
          'Casas e veículos novos no padrão visual do jogo, sem halo branco de recorte.',
          'Casas sem carros na garagem.',
        ],
      },
    ],
  },
  {
    date: '26 de dezembro de 2026',
    version: 'v0.1',
    title: 'Diplomacia, tributo, Código da Família e advogados',
    categories: [
      {
        name: 'Família',
        items: [
          'A seção voltou a se chamar Diplomacia.',
          'Tributo exibido somente como 30%.',
          'Card da Família com cargo e ganho por rodada.',
          'Afrontar a cúpula tem consequência mortal, sem aviso prévio.',
        ],
      },
      {
        name: 'Jurídico',
        items: [
          'Título somente Advogados, com Saldo insuficiente quando falta dinheiro.',
          'Grau de formação dos advogados e barra de conhecimento sem número.',
        ],
      },
    ],
  },
  {
    date: '26 de dezembro de 2026',
    version: 'v0.1',
    title: 'Falas coerentes, casamento, cassino e Extorsão',
    categories: [
      {
        name: 'Personagens',
        items: [
          'Personagem da Família nunca se chama de mafioso.',
          'Pedir em Casamento padronizado e somente para a namorada.',
          'Morte por afrontar a cúpula vai direto para a tela de morte.',
        ],
      },
      {
        name: 'Crimes e Cassino',
        items: [
          'Batedor de Carteiras substituído pelo mini-game Extorsão.',
          'Roleta Europeia tridimensional com resultado combinando com a bolinha.',
          'Patrimônio com uma informação por linha e Supino sem bordas coloridas.',
        ],
      },
    ],
  },
  {
    date: '26 de dezembro de 2026',
    version: 'v0.2',
    title: 'Versão v0.2: Extorsão compacta, eventos e cassino',
    categories: [
      {
        name: 'Interface',
        items: [
          'Versão exibida atualizada para v0.2.',
          'Tela de morte com uma informação por linha.',
          'Extorsão somente com Medo e Riqueza, um embaixo do outro.',
          'Eventos com botão Decidir junto ao card.',
          'Patrimônio sem valores somados ao lado de cada item.',
        ],
      },
      {
        name: 'Cassino e Academia',
        items: [
          'Roleta vista de cima sobre fundo escuro.',
          'Supino alternando o lado inicial do ritmo.',
        ],
      },
    ],
  },
  {
    date: '26 de dezembro de 2026',
    version: 'v0.2',
    title: 'Falas por personagem e caça-níquel em duas dimensões',
    categories: [
      {
        name: 'Personagens',
        items: [
          'Respostas coerentes com tipo, gênero, papel e relação do personagem.',
          'Suspeito de morte em Diplomacia ao matar membro da Família.',
        ],
      },
      {
        name: 'Crimes e Cassino',
        items: [
          'Extorsão somente com a descrição de proteção para a Família.',
          'Roubo de Carros com botão de fechar sem iniciar.',
          'Caça-Níquel de volta ao modo em duas dimensões; a roleta continua tridimensional.',
          'Decidir dos eventos em barra larga mesclada ao card.',
        ],
      },
    ],
  },
  {
    date: '27 de dezembro de 2026',
    version: 'v0.2',
    title: 'Crimes acumulativos, flagrante e fiança',
    categories: [
      {
        name: 'Jurídico',
        items: [
          'Crimes acumulativos julgados em conjunto, com o juiz enumerando as acusações.',
          'Preso em flagrante detido com duas rodadas para se preparar.',
          'Fiança com duas rodadas para pagar antes de a pena começar.',
          'Botões somente Pagar Fiança e Cumprir Pena, em uma linha.',
        ],
      },
      {
        name: 'Cassino e Advogados',
        items: [
          'Roleta sem informações sobrepondo a roda.',
          'Caça-Níquel sem alavanca.',
          'Advogados um por vez, com setas para alternar.',
        ],
      },
    ],
  },
  {
    date: '27 de dezembro de 2026',
    version: 'v0.2',
    title: 'Vida real nas falas, conversa social e valores dos crimes',
    categories: [
      {
        name: 'Mundo e Falas',
        items: [
          'Personagens falam como na vida real, sem mencionar rodadas nem painel.',
          'Status do jogador detido somente como Detido.',
          'História inicial de quem nasceu na cidade e entrou pelo dinheiro e pelo poder.',
          'Conversa social com respostas para o jogador escolher.',
        ],
      },
      {
        name: 'Crimes',
        items: [
          'Roubo de Carros com teto de $10.000 conforme a dificuldade.',
          'Reputação e dinheiro dos crimes em ordem crescente, da Fraude Documental ao Cofre Privado.',
          'Falha em mini-game de crime: processo aberto ou prisão em flagrante.',
          'Negócios sem imagens, somente com a descrição escrita.',
          'Linha do tempo sem parênteses e com cores de ganho, perda e reputação.',
        ],
      },
    ],
  },
  {
    date: '30 de dezembro de 2026',
    version: 'v0.2',
    title: 'Fiança não paga, cores, sons e Cassino com Como jogar',
    categories: [
      {
        name: 'Jurídico',
        items: [
          'Fiança concedida e ainda não paga: novo crime leva a prisão automática e julgamento do somatório, sem fiança.',
          'Prazo mostrado somente como duas rodadas.',
          'Bônus de defesa do advogado somente com símbolo e número.',
        ],
      },
      {
        name: 'Família, Sons e Cassino',
        items: [
          'Diplomacia sem conflitos, confiança e risco; outras famílias ficam em Diplomacia.',
          'Ganho verde, perda vermelha e reputação dourada.',
          'Sirene ao ser preso, porta de cela ao ser condenado e sino de boxe ao fim da luta.',
          'Trabalho no Presídio somente em Atividades.',
          'Cassino com tela Como jogar antes de cada jogo e interior limpo.',
          'Títulos em uma linha só, com a frase inteira.',
          'Conversa social com a fala aparecendo letra por letra.',
        ],
      },
    ],
  },
  {
    date: '30 de dezembro de 2026',
    version: 'v0.2',
    title: 'Como jogar redesenhado, conversa em cena e sons reais',
    categories: [
      {
        name: 'Cassino e Conversa',
        items: [
          'Como jogar com layout detalhado e bonito.',
          'Valor da aposta dentro de cada jogo.',
          'Cada botão Jogar com cor própria.',
          'Conversa social na mesma cena do juiz, sem cara de aplicativo de mensagem.',
        ],
      },
      {
        name: 'Sons e Interface',
        items: [
          'Sirene e porta de cela com gravações reais.',
          'Livros da biblioteca com traços simulando o texto.',
          'Barra superior um pouco mais para baixo, longe da borda.',
        ],
      },
    ],
  },
  {
    date: '30 de dezembro de 2026',
    version: 'v0.2',
    title: 'Repercussões removidas e acabamento geral',
    categories: [
      {
        name: 'Sistemas',
        items: [
          'Sistema de repercussões removido por inteiro.',
          'Conversa de amizade e romance casual e ambientada, como gente se conhecendo.',
        ],
      },
      {
        name: 'Cassino, Sons e Livros',
        items: [
          'Descrições do cassino na cor de cada botão.',
          'Cronômetro do boxe curto, como 30s e 29s.',
          'Cofre sem dizer que o tempo de seis segundos esgotou.',
          'Martelo do juiz real ao decretar a pena e sino de boxe real.',
          'Livro com letra à mão e numeração das páginas sem corte.',
          'Família com informações duas por linha, cada uma no seu quadro.',
        ],
      },
    ],
  },
  {
    date: '31 de dezembro de 2026',
    version: 'v0.3',
    title: 'Mega debug e versão v0.3',
    categories: [
      {
        name: 'Correções',
        items: [
          'Versão exibida atualizada para v0.3.',
          'Territórios e cidades antigas removidos; ficaram Corino, Nort Dange, Orkle, Bronx e Atlantic.',
          'Condicional não solta detido aguardando julgamento.',
          'Honorários de advogado sem cobrança duplicada e empréstimo bancário amortizando até zerar.',
          'Save inválido não derruba os outros saves e código sem uso removido.',
        ],
      },
    ],
  },
  {
    date: '31 de dezembro de 2026',
    version: 'v0.3',
    title: 'Família de sangue, atributos iniciais e cenas sem título',
    categories: [
      {
        name: 'Personagem',
        items: [
          'Jogador surge com família de sangue: pelo menos um dos pais, irmãos e avós, semelhantes a ele.',
          'Saúde inicial sempre 100, felicidade mínima de 30 e inteligência mínima de 10.',
          'Aparência dos personagens com acabamento mais detalhado.',
        ],
      },
      {
        name: 'Cenas',
        items: [
          'Nenhuma cena de interação mostra título dentro do layout.',
          'Frase da Família: Nossa família não tolera afronta.',
        ],
      },
    ],
  },
  {
    date: '31 de dezembro de 2026',
    version: 'v0.3',
    title: 'Sombra, bebê, cabelos e personalização',
    categories: [
      {
        name: 'Aparência',
        items: [
          'Sombra proporcional e na posição certa.',
          'Bebê com rosto de bebê, nariz de botão e cabelo curto e ralinho.',
          'Cabelo cacheado definido e corte raspado realista.',
          'Fios somente dentro do corte, sem invadir a testa.',
        ],
      },
      {
        name: 'Personalização',
        items: [
          'Menu limpo, com setas para alternar opções e nenhuma palavra abreviada.',
        ],
      },
    ],
  },
  {
    date: '31 de dezembro de 2026',
    version: 'v0.3',
    title: 'Cabelos femininos, Extorsão gerenciável e música',
    categories: [
      {
        name: 'Personagens e Extorsão',
        items: [
          'Personagens femininas somente com cabelos femininos.',
          'Comércio pagador fixado, com Gerenciar para aumentar, diminuir ou encerrar a cobrança.',
          'Negociação da Extorsão em cena de conversa.',
          'Resultado da Extorsão sem ícone e sem título, indicado pela cor do card.',
          'Bolinha de vínculo ao lado do nome em relacionamentos.',
        ],
      },
      {
        name: 'Sons e Visual',
        items: [
          'Sino de boxe no início e no final da luta.',
          'Ouvir Música com música instrumental tocando durante a atividade.',
          'Visual geral mais bonito, com efeitos modernos em telas, cards e botões.',
        ],
      },
    ],
  },
  {
    date: '31 de dezembro de 2026',
    version: 'v0.3',
    title: 'Extorsão compacta, tensão e atraso de pagamento',
    categories: [
      {
        name: 'Extorsão',
        items: [
          'Valor escolhido primeiro e cena de negociação compacta.',
          'Nome do comércio sem categoria no nome.',
          'Barra de tensão do pagador e pagamento em atraso quando o acordo quebra.',
        ],
      },
      {
        name: 'Crimes e Sons',
        items: [
          'Desvio de Carga com chance de a polícia interceptar a negociação.',
          'Cofre: sem fugir é flagrante; fugir no limite abre processo.',
          'Martelo do juiz com gravação real nova.',
          'Bolinha de vínculo menor.',
        ],
      },
    ],
  },
  {
    date: '31 de dezembro de 2026',
    version: 'v0.3',
    title: 'Elogiar em cena, tons de pele e vitrola',
    categories: [
      {
        name: 'Interações e Personalização',
        items: [
          'Elogiar em cena de conversa e Pedir em Casamento em uma linha.',
          'Tom de pele com opções clicáveis, sem setas.',
          'Tons de pele mantidos: 1, 2, 6 e 7, com migração dos saves.',
        ],
      },
      {
        name: 'Extorsão e Música',
        items: [
          'Resultado sem as descrições pagador fixo e cuidado.',
          'Disco de vinil girando na vitrola em Ouvir Música.',
        ],
      },
    ],
  },
  {
    date: '31 de dezembro de 2026',
    version: 'v0.3',
    title: 'Cofre variável, reincidência e condicional',
    categories: [
      {
        name: 'Crimes e Jurídico',
        items: [
          'Conteúdo do Cofre Privado variável a cada invasão.',
          'Reincidente com menos chance de fiança e registro formal do juiz.',
          'Penitenciária com pena cumprida e conduta somente em número e símbolo.',
          'Advogado contratado aumenta a chance de liberdade condicional.',
        ],
      },
      {
        name: 'Extorsão e Família',
        items: [
          'Depois de operar, Extorsão continua ativa para gerenciar proteções.',
          'Filiação com nome da família maior e sem missões concluídas repetidas.',
        ],
      },
    ],
  },
  {
    date: '31 de dezembro de 2026',
    version: 'v0.3',
    title: 'Condicional com juiz, presídio em primeira pessoa e música real',
    categories: [
      {
        name: 'Jurídico e Presídio',
        items: [
          'Pedir liberdade condicional abre a cena do juiz.',
          'Condicional mantém o restante da pena; crime novo revoga e condenação nova soma.',
          'Refeitório e Oficina do presídio em primeira pessoa.',
          'Grau de formação no lugar de grau de faculdade e advogados sem idade no painel.',
          'Mesmo advogado só pode ser recontratado na próxima rodada.',
        ],
      },
      {
        name: 'Música, Extorsão e Finanças',
        items: [
          'Músicas reais instrumentais em domínio público, de jazz, blues, ragtime e tango antigos.',
          'Tensão crítica pode levar o dono do comércio a denunciar à polícia.',
          'Eventos da família mostram o ganho além do tributo.',
          'Finanças sem citar alimentação; o valor fica no custo de vida.',
          'Sirene e sino de boxe com metade do volume.',
          'Conversa de romance e amizade casual, sem chamar de amor ao conhecer.',
        ],
      },
    ],
  },
  {
    date: '31 de dezembro de 2026',
    version: 'v0.3',
    title: 'Conduta, condicional, Extorsão, presídio, teste e Logs',
    categories: [
      {
        name: 'Jurídico e Presídio',
        items: [
          'A conduta na prisão agora é Ruim, Boa ou Excelente.',
          'Crime durante a liberdade condicional revoga o benefício, impede nova condicional e exige cumprir 100% da pena.',
          'A informação abaixo do nome do advogado foi removida.',
          'Oficina e Refeitório em primeira pessoa foram refeitos com personagens no estilo da luta de boxe, padrão visual daqui para frente.',
        ],
      },
      {
        name: 'Extorsão',
        items: [
          'Cancelar fica à esquerda e Aplicar à direita dentro do mesmo botão clicado.',
          'A tela de escolha do comércio mostra somente Pagamento.',
          'Depois de operar, o aviso é somente: Você já operou nesta rodada. Gerencie as proteções ativas.',
          'Valor dourado e reputação verde permanecem nas cores nativas mesmo inativos.',
        ],
      },
      {
        name: 'Eventos',
        items: ['Títulos longos de eventos usam fonte menor para caber no layout.'],
      },
      {
        name: 'Teste e Manual',
        items: [
          'Menu de teste atualizado, sem informações antigas e com controles de conduta e condicional.',
          'Novo menu Logs nas configurações de teste e dentro do manual.',
          'Esta atualização foi registrada nos Logs para as próximas também serem registradas.',
        ],
      },
    ],
  },
  {
    date: '31 de dezembro de 2026',
    version: 'v0.3',
    title: 'Aluguel, Logs completo, sem idade e acabamento geral',
    categories: [
      {
        name: 'Aluguel e Patrimônio',
        items: [
          'Aluguel recebido de imóvel próprio equivalente a 5% do valor do imóvel por rodada.',
          'Lojas de imóveis, carros e motocicletas com opção de alugar, pagando 5% do valor por rodada.',
          'Botão das lojas dividido em metade Comprar e metade Alugar, com cores diferentes.',
          'Imóvel colocado para aluguel: tirar do aluguel ou vender somente na próxima rodada, com aviso no botão inativo.',
          'Patrimônio mostrando somente Garagem e Vaga livre, sem número.',
        ],
      },
      {
        name: 'Extorsão e Cofre',
        items: [
          'Cancelar em vermelho e Aplicar em verde, cada um em metade do mesmo botão.',
          'Opções da negociação da Extorsão com uso único: clicou, desativa.',
          'Comércio que não pagou aparece no status acima dos atributos, sem notificação temporária.',
          'Pino do cofre acertado mostra +5s.',
          'Sucesso no cofre mostra somente o card de ganho, tributo e líquido, com Recolher dinheiro do cofre embaixo.',
        ],
      },
      {
        name: 'Personagens e Conversa',
        items: [
          'Nenhuma informação de idade de qualquer personagem no jogo.',
          'Última frase da conversa vira notificação temporária com barrinha de tempo, fora da ficha.',
          'Interagir com parentesco em cima e somente o nome embaixo.',
          'Personagens do presídio em primeira pessoa refinados no padrão da luta de boxe.',
        ],
      },
      {
        name: 'Interface, Família e Eventos',
        items: [
          'Setas das lojas dentro da área da imagem, centralizadas à esquerda e à direita, incluindo roupas.',
          'Família com Don, sede, membros, tributos, cargo e ganho um em cada linha.',
          'Reputação e missões param no limite do requisito de promoção, sem acumular além.',
          'Texto da ação dos eventos centralizado, com ganho e porcentagem de êxito lado a lado e barra reta no meio.',
          'Linha do tempo com até três notificações visíveis e o resto rolando dentro do card.',
          'Valor ganho em verde e valor perdido em vermelho na linha do tempo e nas notificações.',
        ],
      },
      {
        name: 'Sons, Música e Logs',
        items: [
          'Sirene, sino de boxe e cela em volume mais saudável.',
          'Músicas de Ouvir Música em volume menor.',
          'Logs com o histórico completo das atualizações, das mais antigas para as mais recentes.',
        ],
      },
    ],
  },
  {
    date: '31 de dezembro de 2026',
    version: 'v0.3',
    title: 'Soldado, cores por atributo, Patrimônio e preços verdes',
    categories: [
      {
        name: 'Crimes e Família',
        items: [
          'Extorsão liberada somente a partir de Soldado; proteções antigas continuam gerenciáveis.',
          'Invasão a Cofre Privado liberada somente a partir de Soldado.',
          'Botão Ler História da família do jogador no lugar da Pirâmide da Cúpula, sem descrição da família no resumo.',
          'Opção usada da Extorsão fica somente inativa, sem texto de já usada.',
        ],
      },
      {
        name: 'Cores, Preços e Conduta',
        items: [
          'Notificações temporárias e linha do tempo com texto branco e somente o valor colorido.',
          'Dinheiro ganho verde, dinheiro perdido vermelho, reputação dourada, saúde vermelha, felicidade azul e inteligência amarela.',
          'Preço informado sempre com o valor em verde.',
          'Conduta sempre Ruim, Boa ou Excelente, nunca em porcentagem.',
          'Card da última frase na posição da notificação temporária padrão.',
        ],
      },
      {
        name: 'Aluguel, Loja e Roupas',
        items: [
          'Aluguel de casa em 5% do valor dos dois lados, pagando e recebendo.',
          'Loja de casas mostra somente o valor para alugar à direita, na mesma linha do valor integral.',
          'Não é possível comprar ou alugar a mesma casa duas vezes.',
          'Roupas com botão Comprar e, depois de comprar, botão Vestir.',
          'Itens alugados da loja podem ser devolvidos na própria loja.',
        ],
      },
      {
        name: 'Patrimônio',
        items: [
          'Alternador Casas, Veículos e Roupas no mesmo modelo do Jurídico, somente com o que pertence ao jogador.',
          'Card de casas, veículos e roupas com setas esquerda e direita e informações redistribuídas de forma compacta.',
          'Card de nenhum imóvel no patrimônio centralizado.',
          'Veículo na garagem com valor e manutenção por rodada em cards separados lado a lado.',
          'Aviso de disponível na próxima rodada como notificação, não no texto do botão.',
        ],
      },
    ],
  },
  {
    date: '31 de dezembro de 2026',
    version: 'v0.3',
    title: 'Patrimônio, reputação de roupa da Maison Bellini e Negócios redesenhado',
    categories: [
      {
        name: 'Patrimônio',
        items: [
          'Imagem da casa no Patrimônio de volta ao tamanho original, maior.',
          'Em Veículos do Patrimônio, valor do veículo e manutenção por rodada cada um em uma linha.',
          'Na garagem dentro da casa, valor e manutenção continuam em cards lado a lado.',
          'Sem nenhuma roupa comprada, o Patrimônio em Roupas avisa que você não possui roupas.',
        ],
      },
      {
        name: 'Roupas e Reputação',
        items: [
          'Roupa só concede reputação na Maison Bellini Alta Costura, a partir de $7.800, no máximo +3.',
          'Sobretudo da Máfia Siciliana +1, Smoking de Gala Imperial +2 e Terno de Seda Don Corleone +3, somente enquanto a roupa está vestida.',
          'Comprar a roupa não concede reputação e trocar de roupa ajusta somente a diferença, sem acumular.',
          'Loja e Patrimônio mostram a reputação enquanto vestir somente nas roupas da Maison Bellini.',
        ],
      },
      {
        name: 'Negócios',
        items: [
          'Menu de Negócios redesenhado: resumo, situação, financeiro por rodada, equipe e operação, contabilidade e fisco e ações, com uma informação por linha e respiro entre os blocos.',
          'Somente a descrição escrita de cada ramo, sem imagem, com preço e valores nas cores certas e somente o valor colorido.',
          'Botões de Negócios no tamanho padrão, sem esticar, incluindo abrir negócio, contador, benefícios e ações do negócio.',
          'Opções de novo negócio com preço, receita, despesas e lucro estimado por rodada, cada um em uma linha.',
          'Aviso de lavar dinheiro corrigido para o aumento real de receita de 55%.',
        ],
      },
    ],
  },
  {
    date: '1 de janeiro de 2027',
    version: 'v0.3',
    title: 'Roupas, Soldado, eventos, livros e missões de execução',
    categories: [
      {
        name: 'Roupas e Linha do Tempo',
        items: [
          'Roupa concede atributo somente na compra; depois disso, vestir ou trocar não concede nem retira nada.',
          'Reputação da Maison Bellini somente na compra: sobretudo +1, smoking +2 e terno de seda +3.',
          'Removido o valor duplicado no canto direito superior da linha do tempo.',
          'Notificação temporária pode ser removida arrastando para o lado.',
        ],
      },
      {
        name: 'Família e Eventos',
        items: [
          'Requisitos para Soldado: 20 rodadas, 35 de reputação e 40 de lealdade.',
          'Pelo menos um evento a cada rodada, sem intervalo de espera.',
          'Missões de execução ativas também para Associado.',
        ],
      },
      {
        name: 'Biblioteca e Jurídico',
        items: [
          'Mais cinco opções de livros na biblioteca.',
          'Aviso de julgamento somente como última rodada para ir a julgamento, sem informar julgamento automático na próxima rodada.',
        ],
      },
    ],
  },
  {
    date: '1 de janeiro de 2027',
    version: 'v0.3',
    title: 'Condicional, advogado da Família, tutorial, manual e biblioteca',
    categories: [
      {
        name: 'Jurídico e Condicional',
        items: [
          'Corrigido o retorno preso ao cometer crime em liberdade condicional: não aparece mais aviso de não preso nem prazo de quatro rodadas em liberdade.',
          'Mínimo para pedir condicional começa em 70% da pena e cai 5 pontos por rodada de honorários pagos, até o piso do advogado; Valentina Moretti, Doutor - PhD, chega a 30%.',
          'Chance de condicional mostra a porcentagem base mais o bônus como +X% Advogado, sem dupla contagem.',
          'A partir de 50 de notoriedade, a Família coloca advogado no processo e na prisão; de 50 a 100, o nível sobe com a notoriedade.',
          'No prazo para pagar a fiança, a Vida mostra a notificação permanente Você está sendo monitorado pela polícia.',
        ],
      },
      {
        name: 'Família, Manual e Tutorial',
        items: [
          'Lealdade removida dos requisitos de promoção e do manual; reputação é o atributo único.',
          'Manual auditado: removidas informações de sistemas que não existem mais e corrigido o ganho por rodada dos cargos.',
          'Última etapa do tutorial é passar uma rodada.',
          'Confiança do contador renomeada nos Negócios e nas mensagens.',
        ],
      },
      {
        name: 'Execução e Biblioteca',
        items: [
          'Alvo de missão de execução com nome e perfil combinando.',
          'Opções de execução sem descrição, somente o nome da ação e os dados de custo e sigilo.',
          'Biblioteca refeita em grade de capas de livro, com título e autor na capa e páginas e inteligência abaixo, sem informação sobreposta.',
        ],
      },
    ],
  },
  {
    date: '1 de janeiro de 2027',
    version: 'v0.3',
    title: 'Manual completo, biblioteca, presídio e fichas',
    categories: [
      {
        name: 'Manual e Eventos',
        items: [
          'Manual auditado linha a linha: descrição abaixo do título removida e informações que não existem mais fora do manual, incluindo Vida Civil.',
          'Todos os eventos ativos aparecem no manual, incluindo os arcos narrativos com todas as etapas e ramificações; eventos que não existem mais não aparecem.',
          'Títulos das descrições do manual podem passar de uma linha.',
        ],
      },
      {
        name: 'Notificações e Social',
        items: [
          'Valor bruto de ganho não é mais informado na notificação nem na linha do tempo, incluindo registros antigos; ficam o ganho líquido e o tributo.',
          'A última frase do personagem em Procurar Romance e Fazer Amizade não entra mais na notificação.',
          'Círculos Sociais removidos do jogo.',
        ],
      },
      {
        name: 'Biblioteca e Presídio',
        items: [
          'Título de cada livro inteiro dentro da capa, com fonte menor quando necessário e podendo passar de uma linha.',
          'O menor livro da biblioteca tem 50 páginas; cada virada de folha avança várias páginas.',
          'Preso, em Lazer e Mente, a opção Ir à Palestra de assistência aumenta conduta, felicidade e inteligência.',
          'Ler livro preso também aumenta a conduta.',
        ],
      },
      {
        name: 'Execução e Fichas',
        items: [
          'Corrigido o bug das opções gratuitas de execução inativas com saldo negativo: método gratuito fica sempre disponível.',
          'Título de toda ficha completa em uma linha só, sem abreviar.',
          'Autoridade aparece somente pelo nome, com o cargo em Cargo Público: Eurico Nogueira, Desembargador.',
        ],
      },
    ],
  },
  {
    date: '1 de janeiro de 2027',
    version: 'v0.4',
    title: 'Versão v0.4: mãos detalhadas nos minijogos do presídio',
    categories: [
      {
        name: 'Versão',
        items: ['Versão exibida atualizada para v0.4.'],
      },
      {
        name: 'Refeitório',
        items: [
          'Pegada do jogador na concha com palma, polegar e dedos definidos.',
          'Mãos dos presos com dedos detalhados ao segurar a bandeja.',
        ],
      },
      {
        name: 'Oficina',
        items: [
          'Pegada do jogador na picareta com palma, polegar e linhas dos dedos.',
          'Mãos dos presos com dedos detalhados nas poses de trabalho.',
        ],
      },
      {
        name: 'Jogabilidade',
        items: ['Mecânicas e controles dos dois minijogos preservados.'],
      },
    ],
  },
];
