# frame

O frame reúne treino, nutrição, sono e evolução física em um painel diário. A versão **v0.2.1** inclui calendário mensal de treinos, 415 exercícios, rotinas, treino ativo, histórico e análise de séries. A visão geral pode usar dados fictícios ou registros pessoais. Treinos e preferências são gravados no navegador.

## Rodar localmente

Use Node.js 22.12 ou superior e npm.

```sh
npm ci
npm run dev
```

Abra **Treinamento → Rotinas** para iniciar um treino livre ou editar a rotina de exemplo. Em **Histórico**, é possível consultar, editar e exportar os treinos. No painel, use **Explorar em 3D** para girar a anatomia. Configurações alterna entre o painel fictício e **Meus registros**. [Endereço local](http://127.0.0.1:5173/)

## Verificações

```sh
npm run lint
npm run typecheck
npm run test
npm run build
npx playwright install chromium
npm run test:e2e
```

`npm run preview` serve o build local em `127.0.0.1:4173`. Visite a aplicação uma vez nessa origem para instalar o cache do shell e testar a abertura offline. O armazenamento do navegador é separado por endereço e porta.

O build usa o atlas licenciado e as ilustrações CC0. Os modelos atléticos, seus derivados e suas capturas ficam na pasta local ignorada `models/`. O projeto permanece privado. [Créditos e licenças](docs/credits.md) · [Prova de conceito local](docs/v0.2.1.md)

A **v0.3** está planejada para backend, autenticação, PostgreSQL, sincronização e preparação da importação do Hevy. [Changelog](CHANGELOG.md) · [Roteiro e pendências](docs/roadmap.md)

## Organização

| Caminho | Responsabilidade |
| --- | --- |
| `src/domain/` | Regras, validação, agenda, treinos e agregações |
| `src/ui/` | Painel, gráficos, visualizador anatômico e módulo de treinamento |
| `src/config/` | Paleta e preferências |
| `src/data/` | Dados fictícios, catálogo normalizado e armazenamento local |
| `src/services/` | Contratos do diário e do repositório de treinamento |
| `public/media/` | Ativos de exercício e anatomia, com respectivos créditos |
| `scripts/` | Importação do catálogo e geração do shell offline |
| `tests/` | Testes de domínio e navegador real |
| `docs/` | Decisões, integração, roteiro, capturas e gravação |

- [Anatomia atlética, refinamento do painel e validação v0.2.1](docs/v0.2.1.md)
- [Entrega v0.2 e validação](docs/v0.2.md)
- [Capturas v0.2](docs/v0.2-capturas/README.md)
- [Fontes, créditos e licenças](docs/credits.md)
- [Produto](docs/product.md)
- [Arquitetura](docs/architecture.md)
- [Design system](docs/design-system.md)
- [Roteiro](docs/roadmap.md)
- [Integrações oficiais e contratos propostos](docs/integrations.md)
- [Validação e capturas históricas da v0.1](docs/screenshots/README.md)
