# Deploy da API Mafia Life

O GitHub Pages hospeda o cliente web; a API e o PostgreSQL são serviços separados no Render.

1. Crie um Blueprint no Render usando `render.yaml` deste repositório. O blueprint provisiona a API e um PostgreSQL persistente; os planos configurados são pagos.
2. No GitHub, adicione a variável de Actions `MAFIALIFE_API_URL` com a URL HTTPS pública real da API Render (sem barra final). Ela não é um segredo.
3. Execute novamente o workflow **Deploy MafiaLife to GitHub Pages**. O build falha intencionalmente se a variável não estiver configurada.
4. Verifique `https://<url-da-api>/api/health` e depois acesse o jogo pelo GitHub Pages.

O Render injeta `DATABASE_URL`; não copie essa URL para o repositório nem para variáveis públicas do frontend. `FRONTEND_ORIGINS` no blueprint restringe chamadas do navegador ao domínio GitHub Pages. Se o domínio do cliente mudar, atualize essa variável no serviço da API.

Contas armazenam senhas com hash e o progresso fica no banco. Não há migração de saves locais, verificação de e-mail nem recuperação de senha nesta versão. Resultados de dado, roleta, caça-níquel, treino, crimes, extorsão, oficina, refeitório, fuga, xadrez, boxe e missões são calculados pelo servidor; as animações locais desses minijogos são apenas visuais e a pontuação do navegador não define ganhos nem sucesso. A extorsão valida os comércios e resolve as escolhas de pressão no servidor antes de criar uma proteção recorrente.
