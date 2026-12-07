# Design system

A v0.2 leva a anatomia ao primeiro plano, usa uma grade 8/4 seguida de 5/3/4 no desktop e concentra as animações na seleção, mudança de período e confirmação de séries. As seções abaixo registram a direção original e os elementos preservados da v0.1. [Direção visual v0.2](v0.2.md#referências-e-decisões-visuais)

## Referências aplicadas

Foram inspecionados sete quadros do vídeo do Kinora entre 0,15 s e 8,30 s e as três capturas do Hevy. Entre 1,20 s e 2,60 s, o Kinora coloca uma superfície principal larga ao lado de anéis e macros. Em 4,20 s, as amostras de cor ficam no menu. Em 5,70 s e 7,20 s, o ritmo visual muda com o tipo de gráfico. Isso orientou o peso como leitura principal, as formas gráficas por assunto e a personalização acessível por um controle no topo. O Hevy orientou os rótulos curtos na navegação e as superfícies cinza sobre fundo escuro.

## Identidade

O símbolo reúne cantos abertos com um `f` geométrico. A aplicação usa assinatura minúscula com Bricolage Grotesque e um símbolo em contraste. O repositório inclui [wordmark vetorial](../public/brand/wordmark.svg), [símbolo e favicon](../public/brand/mark.svg) e ícones de instalação em PNG de [192 px](../public/brand/icon-192.png) e [512 px](../public/brand/icon-512.png). O mapa muscular usa silhueta esquemática original desenhada em SVG.

## Tokens e tipografia

| Uso | Valor inicial |
| --- | --- |
| Fundo `--canvas` | `#0b0b0c` |
| Superfície `--surface` | `#151517` |
| Elevação `--raised` | `#1d1d20` |
| Borda `--edge` | `#2b2b2e` |
| Texto `--text` | `#f5f5f5` |
| Texto secundário `--muted` | `#aaaab1` |
| Cor padrão `--accent` | `#d0f43c` |

Bricolage Grotesque dá ritmo à saudação, números e títulos dos diálogos. Manrope sustenta navegação, textos, unidades e controles. As fontes são servidas localmente e os ícones de interface vêm de Lucide.

| Acento | Cor |
| --- | --- |
| Electric Lime | `#d0f43c` |
| Crimson | `#ff748b` |
| Blue | `#76b8ff` |
| Violet | `#bb9bff` |
| Amber | `#ffc36d` |
| Monochrome | `#ededee` |

A paleta está em `src/config/preferences.ts`. A variável `--accent` alimenta botões, seleção, foco, um segmento do anel, linha de peso e mapa muscular. `--accent-soft`, `--accent-border` e `--accent-hover` derivam do acento. Erro, alerta e sucesso têm tokens independentes. Os nomes e valores dos gráficos continuam legíveis sem distinguir cores.

## Composição e interação

- Desktop com navegação lateral fixa e grade de 12 colunas. Linha de peso e mapa muscular dominam a primeira faixa. Painéis de nutrição, sono e consistência ocupam a segunda. Treino planejado e atividades fecham a leitura.
- Tablet em duas colunas. Em telas estreitas, nutrição e próximo treino sobem na sequência visual e no DOM. A barra inferior reserva espaço para as safe areas e deixa Registrar no centro.
- Os controles mostram foco, os diálogos usam os comportamentos nativos de teclado e o gráfico de peso responde às setas. Barras de sono e grupos musculares aceitam seleção para revelar detalhes. Em movimento reduzido, o CSS suprime as transições.
- As superfícies são foscas. A área sob a curva e o fundo técnico do mapa usam gradações localizadas. O mapa realça os grupos em proporção às séries registradas.

Veja a [revisão visual e as capturas finais](screenshots/README.md).
