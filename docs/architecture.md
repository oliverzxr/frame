# Arquitetura

A v0.2 mantém React, TypeScript, Vite e diário local. O treinamento tem domínio, contrato e chaves de armazenamento próprios. A UI de treinamento e o renderizador WebGL são carregados por caminhos separados. O build agora inclui um service worker para a interface e os fluxos essenciais do treinamento. [Arquitetura v0.2](v0.2.md#arquitetura-e-dados)

## Stack do protótipo

| Opção | Decisão |
| --- | --- |
| React + TypeScript | Componentes reutilizáveis para gráficos e registros. Tipos discriminados por tipo de lançamento, regras de domínio independentes de React e checagem estática. |
| Vite | Serve o protótipo e produz arquivos estáticos. A experiência opera na origem local do navegador e usa um servidor de desenvolvimento leve. |
| Next.js | Candidato à etapa com servidor. O App Router, os Route Handlers e a mesma origem para API e sessão podem simplificar a primeira versão do monólito. A decisão final depende dos fluxos offline e da estratégia de hospedagem. |
| CSS nativo e SVG | Classes semânticas, grid responsivo, variáveis para tema e SVG para geometrias pequenas. Esse conjunto dá controle sobre a composição e o contraste de gráficos e controles. Tailwind pode ser reavaliado se a escala da UI justificar uma segunda convenção de estilo. |
| PostgreSQL + Drizzle ORM | Candidatos para tabelas de contas, registros e rotinas, com integridade relacional, migrações revisáveis e transações. Postergar até existir persistência remota. |
| Better Auth | Candidato para a sessão web e integração com o banco. A seleção depende da revisão de sessão, origens, recuperação de conta e escopos do provedor. |
| Playwright, axe-core e `node:test` | Regras de domínio em testes rápidos e fluxos de produto em um navegador real, com auditoria automatizada de acessibilidade. |

Documentação técnica das opções. [Vite](https://vite.dev/guide/) · [Next.js](https://nextjs.org/docs/app) · [Tailwind CSS](https://tailwindcss.com/docs/theme) · [Drizzle PostgreSQL](https://orm.drizzle.team/docs/get-started-postgresql) · [Better Auth com Drizzle](https://better-auth.com/docs/adapters/drizzle).

## Fluxo atual

```text
Interface → validação de domínio → adaptador local → agregações → painel
Dados fictícios ──────────────────────────────────→ agregações → painel
```

- `domain/records.ts` define dias locais, unidades, dados e validação. O domínio recebe registros como argumentos e calcula os indicadores sem consultar navegador, rede ou relógio diretamente.
- `data/demo.ts` guarda a fonte fixa da demonstração. Seus registros seguem o mesmo contrato usado pelo painel e ficam fora do diário pessoal.
- `data/local.ts` versiona preferências e registros. Cada novo registro usa uma chave própria, o que evita sobrescrever entradas diferentes adicionadas em abas simultâneas. O evento de armazenamento atualiza as outras abas. Preferências usam o último estado gravado.
- `services/ports.ts` define os limites do diário e da futura leitura remota. A aplicação usa dados de entrada explícitos tanto no painel quanto nos formulários.
- A v0.1 permitia registro em uma aba já aberta durante uma queda de conexão. Na v0.2, o ambiente de produção também tem shell offline depois da primeira visita online. Fila sincronizável e testes de instalação em dispositivos físicos pertencem a uma fase posterior.

## Monólito modular proposto

Uma aplicação TypeScript com módulos de treinamento, nutrição, sono, corpo e perfil, um PostgreSQL e adaptadores de entrada para web, API e MCP. Evolução consulta projeções dos módulos. Cada módulo mantém seus casos de uso e regras num mesmo processo, e as operações que precisam de consistência compartilham uma transação.

- **Transporte.** API `/api/v1` com OpenAPI, validação dos contratos em runtime e identidade resolvida pela sessão ou pelo token de OAuth. O MCP chama os mesmos serviços de aplicação da API.
- **Dados.** UUID estável por registro, instantes em UTC, data civil e fuso no contexto do usuário. Consultas usam identidade autenticada, filtro de proprietário e chaves estrangeiras. Armazenar fotos em objetos privados com URLs temporárias e metadados no banco.
- **Offline.** IndexedDB para cache e fila de operações essenciais. Cada operação leva chave idempotente. O servidor versiona alterações e retorna conflitos quando há edições incompatíveis. Aplicar service worker versionado ao shell web e testar retomada e atualização.
- **Privacidade.** O armazenamento atual é o do navegador em texto simples. Na etapa multiusuário, prever controle de acesso, consentimento, exportação, exclusão, retenção por tipo de dado e auditoria com campos sensíveis omitidos.
- **Internacionalização.** Extrair textos da interface para catálogos e centralizar preferências de locale, fuso e unidades. Preservar os valores canônicos ao converter as unidades na UI.
- **CI/CD.** Reproduzir `npm ci`, lint, typecheck, build e testes em pull requests. A publicação e a escolha de infraestrutura dependem da aprovação do projeto.
