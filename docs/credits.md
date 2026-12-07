# Fontes, créditos e licenças

## Modelos experimentais da v0.2.1

- “Woman Body Builder Basemesh”, por SA Anatomy, com CC BY 4.0 declarada no GLB. [Sketchfab](https://skfb.ly/px8rU) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- “Anatomy Study - Male Bodybuilder”, por Keegan Watson, com CC BY 4.0 declarada no GLB. A descrição indicada pelo responsável do projeto pede uso não comercial. A divergência permanece pendente de esclarecimento. [Sketchfab](https://skfb.ly/onZKw) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

As adaptações alinham o centro e a altura por escala uniforme, consolidam vértices, descartam a mídia embutida, simplificam a malha feminina, quantizam as coordenadas e normais e comprimem os GLBs com Meshopt. As regiões de superfície e as pranchas WebP são novas adaptações. Os originais, derivados e capturas ficam em `models/`, integralmente excluída do Git e do build. [Procedimento e validação](v0.2.1.md)

## Anatomia

O `male.glb` do Anatomy Atlas inclui geometria baseada em Z-Anatomy e BodyParts3D. O aviso da revisão `1c4185438dec1e6a396c325c6e07655d05a79c0a` abrange o GLB adaptado, os metadados derivados e os mapas de normal e rugosidade produzidos para o atlas. Esses ativos e suas adaptações no frame são **CC BY-SA 4.0**. Os avisos anteriores de Z-Anatomy, do BodyParts3D e de seus colaboradores acompanham os arquivos. [Anatomy Atlas](https://github.com/SirwanAfifi/anatomy-atlas/tree/1c4185438dec1e6a396c325c6e07655d05a79c0a/public/assets/anatomy) · [Z-Anatomy](https://github.com/Z-Anatomy/Models-of-human-anatomy) · [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

Créditos do modelo a Kousaku Okubo e ao Database Center for Life Science, Gauthier Kervyn e colaboradores, Marcin Zielinski e Sirwan Afifi. A revisão do Atlas documenta a exclusão de órgãos e de conjuntos internos com proveniência distinta. O frame adotou o GLB licenciado e escreveu seu próprio visualizador. O repositório do Atlas consultado não apresentava uma licença de código na raiz.

O frame reduziu a geometria, preservou os 126 identificadores de região, reamostrou duas texturas para no máximo 512 px, recomprimiu com Meshopt e gerou pranchas e máscaras WebP. A iluminação e o material do visualizador dão uma leitura em grafite. Capturas e gravações com anatomia trazem adaptações do mesmo modelo. [Aviso local](../public/media/anatomia/NOTICE.txt) · [Licença incluída](../public/media/anatomia/CC-BY-SA-4.0.txt) · [Créditos anteriores](../public/media/anatomia/UPSTREAM-LICENSE.txt)

Para reproduzir o GLB, use glTF Transform CLI 4.5.1 com o `male.glb` dessa revisão:

```sh
gltf-transform optimize male.glb model.glb --join false --flatten false --instance false --palette false --simplify-ratio 0.14 --simplify-error 0.003 --simplify-lock-border true --texture-size 512 --texture-compress webp --compress meshopt --meshopt-level medium
```

| Arquivo | SHA-256 |
| --- | --- |
| `male.glb` original | `ad14e4f0b9d32e497a7594771c1ffb6cb37e8a61404e93dfb3703ecb51220b2b` |
| `model.glb` do frame | `6d640518068120c47479459b79a6172325cc0317dab80365770f232ae1fbddcb` |

## Exercícios

Open Exercise Illustrations, por `hitmanrepo`, distribuído sob **CC0 1.0**. A revisão fixada é `2786aefa4b36a08faeca8114e0d1eb0af3ef6732`. A fonte declara ilustrações geradas por IA e inspecionadas visualmente, com possíveis imprecisões de posição, pegada e aparelho. O aplicativo mantém proporções e quadros originais. Os arquivos do GIF do Treino seguem sujeitos à autorização pendente e estão fora da distribuição. [Fonte fixada](https://github.com/hitmanrepo/open-exercise-illustrations/tree/2786aefa4b36a08faeca8114e0d1eb0af3ef6732) · [CC0 local](../public/media/exercises/CC0.txt)

Importação reproduzível a partir de um checkout limpo no commit acima:

```sh
git clone https://github.com/hitmanrepo/open-exercise-illustrations.git /caminho/oei
git -C /caminho/oei checkout 2786aefa4b36a08faeca8114e0d1eb0af3ef6732
node scripts/import-exercises.mjs /caminho/oei
```

O script preserva IDs da fonte e nome original, aplica o glossário pt-BR e valida os caminhos de quadro, as chaves de músculo, o equipamento e o contêiner WebP. Somente aliases com correspondência sem diferenças de equipamento, músculo ou execução entram na busca. A v0.2 validou o decode e as dimensões dos **796 WebP**, associados a **415 exercícios**, com **415 títulos localizados** e **41 equipamentos da fonte**, além da opção Peso corporal. O acervo fonte não inclui instruções passo a passo para os exercícios-base. O produto oferece notas em exercícios personalizados e guarda a classificação importada. A revisão biomecânica dos 415 movimentos é trabalho futuro.

## Dependências e referências

- Three.js e carregadores GLTF/Meshopt usados na cena sob demanda. A distribuição npm do Three.js tem licença MIT. [Three.js](https://github.com/mrdoob/three.js/blob/dev/LICENSE)
- Manrope e Bricolage Grotesque são distribuídas com SIL Open Font License. Os pacotes Fontsource fornecem os arquivos locais. [Manrope](https://fontsource.org/fonts/manrope) · [Bricolage Grotesque](https://fontsource.org/fonts/bricolage-grotesque)
- Ícones Lucide sob ISC. [Licença Lucide](https://github.com/lucide-icons/lucide/blob/main/LICENSE)
- Kinora e Hevy foram referências de produto. A identidade e a interface do frame têm desenho próprio. [Kinora](https://www.aniq-ui.com/en/templates/next-js-fitness-dashboard-template/docs/dashboard) · [Hevy](https://www.hevyapp.com/features/track-workouts/)

A licença do código próprio fica a cargo do titular antes de uma publicação open source. Os ativos de terceiros continuam regidos pelas licenças indicadas acima.
