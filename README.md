# frame

O frame reúne treino, nutrição, sono e evolução física em um painel diário. A v0.2.1 refina os cards, reúne os treinos num calendário mensal e permite avaliar dois modelos anatômicos atléticos com ativos locais. O fluxo de treinamento inclui 415 exercícios, rotinas, treino ativo, histórico e análise de séries. O painel inicial abre com uma demonstração identificada. O módulo Treinamento já usa o espaço pessoal.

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
