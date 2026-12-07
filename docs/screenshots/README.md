# Validação visual

Capturas em PNG feitas em Chromium 159, com escala 1 e idioma pt-BR. Cada imagem da matriz foi aberta e inspecionada individualmente depois dos ajustes.

| Viewport | Revisão visual |
| --- | --- |
| [375 × 812](painel-375x812.png) | Peso e nutrição cabem acima da navegação fixa. A saudação e o contexto do dia ficam legíveis em uma coluna. |
| [390 × 844](painel-390x844.png) | O próximo treino começa após os indicadores do dia. A ação de registrar fica no centro da navegação inferior. |
| [768 × 1024](painel-768x1024.png) | A grade de duas colunas mantém peso e anatomia em evidência, com o dock disponível. |
| [1280 × 800](painel-1280x800.png) | O cabeçalho mais compacto dá espaço às duas primeiras faixas de dados. |
| [1440 × 900](painel-1440x900.png) | A vista muscular e seus controles ficam inteiros. O início de planejamento e atividade aparece após o resumo. |
| [1920 × 1080](painel-1920x1080.png) | A grade aproveita a tela larga, mantendo navegação lateral e leitura das séries. |

## Página inteira e estados

- [Desktop completo](painel-desktop-completo.png)
- [Mobile completo](painel-mobile-completo.png), com o dock posicionado no fim da captura para preservar todo o conteúdo
- [Estado vazio](estado-vazio-desktop.png)
- [Onboarding mobile com prévia Violet](onboarding-mobile.png)
- [Comparativo das seis cores](cores-de-destaque.png)

## Ajustes da revisão

No primeiro passe, o SVG muscular avançava sobre os controles de frente e costas. A ilustração passou a ocupar uma área com altura explícita. Ajustei a densidade do cabeçalho e dos painéis para que o espaço útil em 1280 × 800 se aproximasse mais do ritmo do Kinora. No celular, aumentei áreas de toque e alinhei a ordem de navegação por teclado à ordem dos cards.

O Kinora usa arte 3D dominante, superfícies mais brilhantes e várias métricas de atividade em destaque. O frame usa uma ilustração funcional ligada às séries, superfícies foscas e uma leitura principal centrada na tendência de peso. O anel, as barras e o controle de cor preservam o ritmo das referências com uma hierarquia própria.

## Verificações de navegador

- A matriz de seis viewports passou sem erros de console, falhas HTTP ou rolagem horizontal.
- Foram verificados teclado no gráfico de peso, detalhes de sono, troca de vista muscular, modal de treino, onboarding, persistência das preferências, registros pessoais e isolamento da demonstração.
- O axe-core não apontou violações nos estados automatizados de painel e seletor de cor, para as regras WCAG 2.0 A/AA e WCAG 2.1 AA selecionadas.
- O manifesto e os ícones responderam no servidor local. Um registro foi salvo com a aba já aberta em modo offline e persistiu após reconexão e recarga.
- No WebKit 27.2, o painel abriu em 390 × 844 e a ação de registro abriu por toque sem rolagem horizontal. Foram usadas as versões de navegador do Playwright em Windows.

Lint, typecheck e build passaram. A suíte de domínio passou com 8 testes e o Playwright passou com 12.
