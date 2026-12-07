# frame

O frame reúne treino, nutrição, sono e evolução física em um painel diário. Esta primeira entrega é um protótipo funcional em português do Brasil, com uma demonstração fictícia e um espaço para registros locais.

## Rodar localmente

Use Node.js 22.12 ou superior e npm.

```sh
npm ci
npm run dev
```

Abra [http://127.0.0.1:5173](http://127.0.0.1:5173/). Para conferir o fluxo com seu próprio histórico, abra **Configurar meu painel** ou, no celular, **Mais → Configuração inicial**. Escolha **Meus registros** para ver o estado vazio. O botão **Registrar** salva peso, refeição, sono ou treino neste navegador e abre o espaço pessoal ao sair da demonstração.

## Verificações

```sh
npm run lint
npm run typecheck
npm run test
npm run build
npx playwright install chromium
npm run test:e2e
```

`npm run preview` serve o build local em `127.0.0.1:4173`. O armazenamento do navegador é separado por endereço e porta.

## Organização

| Caminho | Responsabilidade |
| --- | --- |
| `src/domain/` | Tipos, validação, calendário e agregações do painel |
| `src/ui/` | Navegação, telas, gráficos, mapa muscular, formulários e CSS |
| `src/config/` | Paleta e configuração das preferências |
| `src/data/` | Fonte demonstrativa e adaptador de persistência local |
| `src/services/` | Contratos do diário, da leitura do painel e da mídia |
| `public/` | Identidade vetorial, ícones e manifesto de instalação |
| `tests/` | Testes de domínio e navegador real |
| `docs/` | Decisões, integração, roteiro e capturas |

- [Produto](docs/product.md)
- [Arquitetura](docs/architecture.md)
- [Design system](docs/design-system.md)
- [Roteiro](docs/roadmap.md)
- [Integrações oficiais e contratos propostos](docs/integrations.md)
- [Validação e capturas](docs/screenshots/README.md)
