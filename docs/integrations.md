# Integrações

## ChatGPT Plus pessoal

Documentação oficial consultada em 6 de dezembro de 2026. O frame deve manter API e serviços independentes para poder trocar o canal de integração conforme a elegibilidade do plano e da conta.

| Caminho oficial | O que permite avaliar para o frame |
| --- | --- |
| MCP remoto conectado diretamente ao ChatGPT | A OpenAI documenta MCP completo para Business e Enterprise/Edu, sujeito a permissões, e leitura/busca de servidor customizado para Pro. A conexão privada direta com operações de escrita em Plus pessoal permanece sem confirmação. A disponibilidade do menu e das ferramentas varia por superfície e conta. [Conexões MCP e planos](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt) |
| Plugin com app hospedado no ChatGPT Sites | A OpenAI documenta criação em qualquer plano. É uma rota para testar ferramentas de consulta e registro dentro do ChatGPT Plus, condicionada a acesso ao Site, permissões, transporte de dados e funcionamento real das operações. A integração com um banco privado do frame exige validação separada. [Plugins no ChatGPT](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt) · [Hospedagem de um plugin no ChatGPT Sites](https://help.openai.com/en/articles/20001547-hosting-a-plugin-with-chatgpt-sites) |
| Plugin publicado ou local | Plugins do diretório podem chegar a contas pessoais conforme a elegibilidade. Publicação exige submissão e revisão. Um MCP local em `stdio` roda na superfície desktop compatível e a submissão pública de MCP local exige aprovação de parceiro. Validar instalação e uso privado na conta antes de depender desse caminho. [Submissão de plugins](https://developers.openai.com/plugins/deploy/submission) · [Submissão desktop](https://developers.openai.com/plugins/deploy/desktop-only) |
| GPTs e Actions | Actions usam schema OpenAPI e podem autenticar com OAuth em GPTs existentes onde houver acesso. Contas pessoais já estão impedidas de criar ou publicar novos GPTs. A retirada padrão está marcada para 11 de dezembro de 2026 e Actions customizadas exigem reconstrução na migração. [Criação de GPTs](https://help.openai.com/en/articles/8554397-creating-and-editing-gpts) · [Actions](https://help.openai.com/en/articles/9442513-configuring-actions-in-gpts) · [Calendário de migração](https://help.openai.com/en/articles/20001519-custom-gpt-retirement-and-migration-faq) |
| Responses API e Sign in with ChatGPT | A API convencional pode consumir ferramentas MCP e tem cobrança separada da assinatura Plus. Sign in with ChatGPT pode permitir que clientes elegíveis usem a franquia do plano com autorização separada, em apps participantes e projetos locais ou abertos elegíveis. Esse fluxo atende a chamadas iniciadas por um app e a elegibilidade depende da modalidade. [MCP na API](https://developers.openai.com/api/docs/mcp) · [Plus e cobrança](https://help.openai.com/en/articles/6950777-what-is-chatgpt-plus) · [Sign in with ChatGPT](https://developers.openai.com/siwc/quickstart) |

Um teste futuro na conta real deve verificar quais superfícies e opções de plugin ficam disponíveis e executar primeiro uma consulta com dados fictícios. Para testar escrita, começar com um registro reversível em ambiente de teste e observar consentimento, confirmação, idempotência e revogação. O protótipo atual não requer conta nem integração. [Conectar e testar um plugin](https://developers.openai.com/plugins/deploy/connect-chatgpt) · [Permissões de apps](https://help.openai.com/en/articles/20001495-managing-app-permissions-in-chatgpt).

## API e servidor MCP propostos

| Operação | API proposta | Permissão sugerida |
| --- | --- | --- |
| Consultar painel e tendências | `GET /api/v1/dashboard?day=YYYY-MM-DD&range=7` | `dashboard:read` |
| Consultar treinos e séries diretas | `GET /api/v1/workouts?from=YYYY-MM-DD&to=YYYY-MM-DD` | `workouts:read` |
| Registrar refeição, peso ou sono | `POST /api/v1/entries` com `kind`, dados validados e chave idempotente | `nutrition:write`, `body:write` ou `sleep:write` por tipo |
| Consultar e acompanhar metas | `GET /api/v1/goals` | `goals:read` |
| Alterar uma rotina | `PATCH /api/v1/routines/{id}` com versão esperada e confirmação explícita | `routines:write` |

Os serviços de aplicação recebem a identidade autenticada do servidor. O corpo da chamada carrega apenas dados do recurso. Validar formato, unidade, limites, data civil e fuso. Versionar o OpenAPI e os schemas de entrada e saída das ferramentas MCP. Implementar retries idempotentes, controle de versão, tratamento de conflito e logs de auditoria mínimos.

Para o MCP remoto, avaliar Streamable HTTP, HTTPS e OAuth com escopos granulares. O frame verifica emissor, audiência, expiração, escopo e vínculo entre conta e recurso em toda operação. Confirmar separadamente exclusões, alterações de rotina e exportações. A confirmação do cliente complementa a verificação do servidor. O túnel oficial é uma opção de acesso a servidores privados em superfícies elegíveis. [Autenticação de plugins](https://developers.openai.com/plugins/build/auth) · [Secure MCP Tunnel](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels).

## Biblioteca de exercícios

O contrato `ExerciseMedia` prevê GIF, WebP, MP4 e WebM, com dimensões, texto alternativo, origem, prova de licença e atribuição. A biblioteca poderá buscar por exercício e selecionar a representação adequada para a tela e para movimento reduzido. Antes de importar qualquer acervo, verificar permissão para o uso pretendido, armazenamento, adaptação e redistribuição. A autorização do GIF do Treino está pendente. A entrega usa apenas o mapa próprio em SVG e os ícones da interface.
