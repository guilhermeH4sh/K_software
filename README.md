# Descrição do projeto

Eu criei o K Database com a visão de trazer ordem e eficiência para a gestão das licenças de software da nossa empresa. Minha motivação foi substituir a complexidade das planilhas por uma plataforma intuitiva e centralizada, resolvendo de forma direta o problema de perdermos o controle sobre os vencimentos de licenças importantes.

A arquitetura que escolhi é totalmente focada em performance. Eu desenvolvi o sistema como uma aplicação web client-side, o que significa que ele carrega e roda incrivelmente rápido no navegador de qualquer usuário. Isso foi possível utilizando JavaScript puro para a lógica principal, manipulando o nosso catálogo de softwares que está estruturado em um arquivo JSON.

O coração do sistema é a capacidade de nos alertar. Eu implementei uma lógica de análise que não apenas lista os softwares, mas também calcula a validade de cada um em tempo real. Assim, podemos filtrar e visualizar de forma imediata quais licenças estão em um período crítico de expiração (nos próximos seis meses) ou quais já venceram. Essa funcionalidade transforma o K Database em um parceiro estratégico para o planejamento de renovações. Além disso, fiz questão de incluir um design responsivo e a opção de tema escuro, pensando no conforto e na usabilidade de quem trabalha com o sistema diariamente.

Tecnologias do Front-end

- HTML5, CSS3 (com theming e responsividade)
- JavaScript puro (Vanilla JS)
- JSON para armazenamento do catálogo

Funcionalidades principais

- Busca e filtros em tempo real
- Alertas visuais para licenças próximas do vencimento
- Tema claro/escuro com persistência
- Ordenação por nome ou validade
- Interface responsiva com sidebar de filtros

No Back-end, desenvolvi um utilitário em Node.js (com gerador.js) para automatizar a criação e expansão da base JSON. Ele integra a API Gemini (Google AI) para gerar novos registros técnicos seguindo um schema definido.

Esse script realiza:
- Leitura e mesclagem da base existente
- Geração automatizada de novos softwares
- Escrita final da base baseDeConhecimento.json
- Usando módulos como fs/promises e variáveis de ambiente via dotenv.
