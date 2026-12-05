# 📊 Algoritmos

## Grafos e alagamento

A planta armazena 21 linhas e 32 colunas de altitude. O Flood Fill coloca todas as infiltrações elegíveis na fila e visita vizinhos ortogonais cuja altura cabe no nível de água. Células com valor `null` são barreiras. Cada célula recebe a distância mínima, em passos da malha, até uma infiltração. O laboratório usa essa distância para exibir ondas sucessivas.

O simulador aproxima cada passagem por um segmento rasterizado. Qualquer célula alagada no segmento ou uma interdição manual remove a passagem da rede de circulação. O cálculo independe da direção, mas cada passagem habilitada gera um ou dois arcos conforme o cenário.

- **BFS** usa fila e antecessores. A operação consulta a AVL para filtrar abrigos com capacidade suficiente e executa uma BFS por candidato, escolhendo a menor rota em número de trechos. Empates favorecem o menor número de vagas livres e, depois, a ordem do JSON.
- **DFS** usa uma pilha de quadros com cursor de adjacência. O laboratório compara o primeiro caminho encontrado com a menor rota da BFS. A identificação de pontes usa uma DFS distinta, com tempos de descoberta e valores `low`, apenas nas passagens de mão dupla.
- **Kosaraju** percorre a rede dirigida, registra os vértices ao finalizar cada DFS e percorre o grafo transposto nessa ordem invertida. O resultado inclui o índice por vértice e o grafo condensado. As passagens unidirecionais entre componentes aparecem no laboratório junto com uma ordem topológica do condensado.
- **Kahn** calcula graus de entrada e libera as tarefas sem pré-requisitos pendentes em etapas. Quando a ordem produzida não contém todos os vértices, o resíduo inclui as tarefas em ciclos e as que dependem deles. Interditar passagens ou mudar o nível da água invalida as etapas que dependem da vistoria.

Em uma comparação BFS × DFS, uma visita da BFS é uma retirada da fila e uma visita da DFS é uma descoberta. Os arcos examinados contam quantas entradas da lista de adjacência foram lidas durante cada execução, incluindo arcos para vértices já conhecidos.

## Índices de abrigos e chamados

- **AVL** ordena abrigos por `(vagas livres, posição no JSON)`. A consulta por intervalo poda ramos, e cada nó mantém altura e tamanho da subárvore. O tamanho permite selecionar a mediana inferior sem percorrer o índice. Ao evacuar, a chave anterior é removida e a nova capacidade é reinserida.
- **Vermelha e preta** usa a variante LLRB. Os chamados são ordenados pela chave `(-gravidade, ordem de chegada)`. Inserção e remoção mantêm raiz preta, enlaces vermelhos inclinados à esquerda, ausência de vermelhos consecutivos e mesma altura negra em todos os caminhos. Alterar a prioridade remove a chave anterior e insere a atualizada.
- **Experimento controlado** usa as mesmas chaves numéricas nas duas árvores. Escolha a quantidade e a ordem de entrada, e opte por remover os múltiplos de três. O laboratório mede altura, rotações por etapa, inversões de cor e visitas em busca pontual. O embaralhamento tem semente fixa.

Em uma evacuação, o sistema confirma o estado do plano, recalcula a rota, ajusta a capacidade do abrigo e retira o chamado da fila. O registro guarda o destino, a lotação encaminhada e o caminho utilizado.

## Coordenação e comparação de cenários

A seleção de equipes filtra as disponíveis com capacidade suficiente e usa BFS para ordenar os trajetos até o chamado. Após a mobilização, a aproximação e a entrega são confirmadas separadamente. Cada ação consulta a rede atual. Enquanto uma missão está em curso, o chamado fica vinculado à equipe. Ao confirmar a entrega, o grupo ocupa vagas e a equipe fica no abrigo até retornar à base ou retomar o atendimento dali. A BFS verifica a rota de retorno e as componentes fortes indicam se base e abrigo têm acesso mútuo.

O comparador constrói redes independentes para as condições atual e alternativa. Para cada uma, copia as vagas livres para uma AVL temporária e percorre os chamados na ordem da fila vermelha e preta. Cada rota prevista consome vagas nessa cópia antes do próximo chamado. A projeção considera circulação e capacidade dos abrigos. A aba de coordenação trata separadamente a disponibilidade e a capacidade das equipes. Aplicar uma alternativa altera o nível e as interdições em conjunto e invalida as etapas de vistoria no plano.
