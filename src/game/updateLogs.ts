export interface UpdateLogEntry {
  date: string;
  version: string;
  title: string;
  categories: Array<{ name: string; items: string[] }>;
}

/**
 * Registro permanente das atualizações do jogo.
 * Em toda nova atualização, acrescente uma entrada no topo desta lista;
 * ela aparece automaticamente nos Logs das configurações de teste e
 * dentro do manual.
 */
export const UPDATE_LOGS: UpdateLogEntry[] = [
  {
    date: '31 de dezembro de 2026',
    version: 'v0.3',
    title: 'Atualização de conduta, condicional, Extorsão, presídio, teste e Logs',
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
];
