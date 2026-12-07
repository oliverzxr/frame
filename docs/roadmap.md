# Roteiro

## v0.2.1 encerrada

O painel, o treinamento e a persistência no navegador formam a base da próxima versão. Os modelos atléticos permanecem experimentais e locais até esclarecer a divergência sobre uso não comercial do modelo masculino. O build usa o atlas licenciado. [Estado da entrega](v0.2.1.md) · [Créditos](credits.md)

### Pendências visuais

- Revisar as transições dos mapas de superfície nos ombros e no peitoral feminino. As subdivisões visuais usam os totais dos grupos já registrados.
- Avaliar a legibilidade do painel, o enquadramento do explorador e o uso com uma mão em iPhone físico.

### Pendências técnicas

- Testar instalação, teclado numérico, bloqueio de tela, retomada do descanso e uso com rede instável em iPhone físico.
- Medir a carga do explorador em rede móvel. O chunk Three.js é carregado sob demanda e ainda gera um aviso de tamanho no build.

## v0.3 planejada

1. Definir os contratos do backend e o esquema PostgreSQL com migrações.
2. Introduzir autenticação e isolamento dos dados por conta.
3. Sincronizar os registros locais entre dispositivos, com deduplicação, regras de conflito e testes de migração.
4. Preparar a importação do Hevy com amostras autorizadas para validar o esquema, as unidades, a correspondência de exercícios e uma prévia de importação.

Nutrição, sono, corpo, API pública e integração MCP ficam para etapas posteriores.
