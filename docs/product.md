# Produto

O frame é um diário de evolução física para uso cotidiano. A visão geral conecta treinos, alimentação, sono e peso no mesmo dia e mostra as tendências no período em que fazem sentido. O celular prioriza registrar dados entre séries ou depois de uma refeição. O desktop dá espaço para comparar indicadores e detalhar gráficos.

A v0.2 acrescentou rotinas, sessão ativa, histórico, catálogo e anatomia 3D. Os requisitos e indicadores históricos descritos abaixo registram o recorte da v0.1. [Entrega v0.2](v0.2.md)

## Primeira entrega

- O painel apresenta tendência de peso, calorias e macros do dia, duração recente de sono, consistência semanal, próximo treino, séries diretas por músculo e registros recentes.
- A demonstração abre com o perfil fictício Alex e um recorte fixo de 6 de dezembro de 2026. Os registros pessoais são salvos no navegador e começam vazios. É possível alternar entre as duas visões em Configurações.
- O onboarding permite informar um nome, experimentar as seis cores e escolher a visão inicial do painel. Também pode ser reaberto após a configuração.
- A ação Registrar permite lançar uma pesagem, uma refeição com os macros já conhecidos, a duração da última noite ou um resumo de treino com séries opcionais por grupo. A primeira gravação feita na demonstração entra em Meus registros.
- Os links de módulo abrem recortes do painel. Treinamento mostra sessões e treino previsto. Nutrição traz o dia. Sono mostra durações recentes. Corpo mostra pesagens. Evolução reúne a atividade recente.

## Interpretação dos dados

| Indicador | Como é calculado |
| --- | --- |
| Peso | Última pesagem de cada dia. A variação compara o primeiro e o último dia com pesagem dentro da janela selecionada. O gráfico aparece com dois dias distintos. |
| Nutrição | Soma dos macros de hoje, com 4 kcal/g de proteína, 4 kcal/g de carboidrato e 9 kcal/g de gordura. O anel mostra as parcelas por macro e, quando há meta, o quanto resta para alcançá-la. Acima da meta, o anel mostra a composição do consumo e o percentual informa o excedente. |
| Sono | Minutos registrados na data de despertar. A barra tem base zero. A média usa as noites com registro dentre as últimas sete. A linha pontilhada indica a meta quando disponível. |
| Consistência | Número de sessões concluídas na semana local, de segunda a domingo. Dias futuros recebem contorno tracejado. |
| Volume muscular | Soma das séries diretas explicitamente atribuídas a cada grupo no registro. A intensidade relativa é comparada com o maior volume da semana. |
| Próximo treino | Sessão agendada da demonstração, com data, duração e exercícios. |

As metas de calorias, macros, sono e frequência são valores fictícios do perfil de demonstração. Os gráficos pessoais preenchem apenas as séries com registros. Registro de medidas, fotos, planejamento de rotinas, estimativa de volume indireto, importação e sincronização pertencem às etapas seguintes.
