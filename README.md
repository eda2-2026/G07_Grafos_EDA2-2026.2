<div align="center">
  <h2>🏟️ Operação Arena — Resgate em Estádio Inundado</h2>
</div>

<div align="center">
  <h3>Estruturas de Dados 2 — Grafos e Árvores</h3>
</div>

<div align="center">

![GitHub repo size](https://img.shields.io/github/repo-size/eda2-2026/G07_Grafos_EDA2-2026.2?style=for-the-badge)
![GitHub issues](https://img.shields.io/github/issues/eda2-2026/G07_Grafos_EDA2-2026.2?style=for-the-badge)
![Status](https://img.shields.io/badge/STATUS-Conclu%C3%ADdo-success?style=for-the-badge)
![Disciplina](https://img.shields.io/badge/DISCIPLINA-EDA2-4f46e5?style=for-the-badge)
![Dados](https://img.shields.io/badge/DADOS-Fict%C3%ADcios-0ea5e9?style=for-the-badge)

</div>

<div align="center">
  <h2>📑 Índice</h2>
</div>

- [🎯 Objetivos](#-objetivos)
- [📖 Sobre o projeto](#-sobre-o-projeto)
- [👩🏾‍💻 Funcionalidades](#-funcionalidades)
- [🛠️ Tecnologias](#️-tecnologias)
- [🤞 Como executar o projeto](#-como-executar-o-projeto)
- [⚙️ Configurações do projeto](#️-configurações-do-projeto)
- [📊 Algoritmos](#-algoritmos)
- [🎥 Apresentação](#-apresentação)
- [👩‍💻 Contribuidores](#-contribuidores)
- [🧑‍💻 Estrutura do projeto](#-estrutura-do-projeto)
- [🧪 Testes](#-testes)

<div align="center">
  <h2>🎯 Objetivos</h2>
</div>

Demonstrar o uso prático de **grafos e árvores balanceadas** na disciplina **Estruturas de Dados 2 (EDA2)** por meio de uma operação de resgate em um estádio inundado.

- 🧠 **Objetivo acadêmico** — implementar AVL, vermelha e preta, BFS, DFS, Flood Fill, componentes fortemente conexas e ordenação topológica.
- 🗂️ **Aplicação prática** — recalcular rotas, liberar tarefas, priorizar chamados e controlar vagas nos abrigos.
- ⚙️ **Algoritmos** — relacionar a propagação da água com a rede de circulação e as dependências da evacuação.
- 📈 **Demonstração** — comparar caminhos, passos de visita, alturas e rotações no laboratório.
- 🎓 **Simplicidade** — executar localmente com Node.js e módulos nativos do navegador.

<div align="center">
  <h2>📖 Sobre o projeto</h2>
</div>

A **Operação Arena** simula o resgate do público na **Arena Horizonte**. A planta fictícia tem **672 células, 16 locais, 23 passagens, três abrigos e quatro chamados**. O avanço da água interdita passagens, modifica as rotas e exige que o plano de evacuação seja atualizado.

O painel reúne mapa, fila de chamados, capacidade dos abrigos e histórico da operação. Em **Coordenação**, quatro equipes partem de bases diferentes, atendem chamados e voltam à base ou ficam disponíveis no abrigo. Em **Cenários**, compare mudanças de nível ou interdições antes de aplicar as condições. O **Laboratório de Algoritmos** recebe o estado da simulação e oferece comparações reproduzíveis com até 4.096 chaves nas árvores.

<div align="center">
  <h2>👩🏾‍💻 Funcionalidades</h2>
</div>

- 🌊 Simulação de alagamento com duas infiltrações, níveis de água e barreiras.
- 🗺️ Mapa com sentidos de circulação, interdições e caminhos recomendados.
- 🚧 Bloqueio manual de passagens e recálculo de rotas ao mudar as condições do estádio.
- 🆘 Chamados ordenados por gravidade e chegada, com mudança de prioridade.
- 🏥 Busca de abrigos com vagas suficientes e atualização de capacidade após a evacuação.
- ✅ Plano com pré-requisitos, etapas paralelas e registro de encaminhamentos.
- 📻 Cadastro de chamados e coordenação de missões com capacidade, trajeto de aproximação, retirada e retorno.
- 📋 Comparação de cenários com bloqueios independentes, rotas previstas e distribuição de vagas por prioridade.
- 🔬 Laboratório com sete painéis, comparação BFS × DFS e navegação pela ordem de visitas.
- 🧭 Camadas de pontes críticas, componentes fortes e grafo condensado.
- ⚖️ Comparação AVL × vermelha e preta com ordens de entrada, remoções e métricas de balanceamento.
- ✨ Layout responsivo, controles por teclado e estados vazios.

<div align="center">
  <h2>🛠️ Tecnologias</h2>
</div>

<div align="center">

![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![JSON](https://img.shields.io/badge/JSON-000000?style=for-the-badge&logo=json&logoColor=white)
![Testes](https://img.shields.io/badge/Testes-node%3Atest-508740?style=for-the-badge&logo=nodedotjs&logoColor=white)

</div>

O servidor e os testes usam módulos nativos do Node.js. A interface usa HTML, CSS, Canvas e módulos JavaScript nativos.

<div align="center">
  <h2>🤞 Como executar o projeto</h2>
</div>

### 1. Pré-requisito

Use **Node.js 22 ou superior**. No Windows, o script opcional verifica a versão instalada e tenta instalar o Node.js LTS via WinGet quando necessário. [Node.js](https://nodejs.org/)

### 2. Iniciar e parar no terminal

Os mesmos comandos funcionam no Windows, macOS e Linux. Na pasta do projeto, inicie o servidor em segundo plano.

```sh
npm run up
```

Abra **http://127.0.0.1:8000** ou o endereço exibido pelo comando. Para parar o servidor, rode na mesma pasta:

```sh
npm run down
```

Também é possível usar `node scripts/arena.mjs up` e `node scripts/arena.mjs down` diretamente. Para rodar em primeiro plano, use `npm start` ou `node server.mjs` e encerre com `Ctrl+C`.

### Opção para Windows

No PowerShell, na pasta do projeto:

```powershell
.\iniciar.ps1
```

O script abre o endereço no navegador. Para encerrar:

```powershell
.\parar.ps1
```

Se o PowerShell bloquear scripts locais, execute `powershell -NoProfile -ExecutionPolicy Bypass -File .\iniciar.ps1` e use o mesmo formato com `parar.ps1` para encerrar.

### Porta alternativa

```sh
npm run up -- --port 8080
```

```powershell
.\iniciar.ps1 -Port 8080
```

Em qualquer plataforma com Node.js, também é possível usar `node server.mjs --port 8080` e encerrar com `Ctrl+C`. Nenhum comando de instalação do npm é necessário.

<div align="center">
  <h2>⚙️ Configurações do projeto</h2>
</div>

| Item | Detalhe |
| --- | --- |
| Servidor | Node.js, endereço local `127.0.0.1`, porta padrão `8000` |
| Interface | HTML, CSS e JavaScript servidos pelo mesmo processo |
| Planta | `web/data/stadium.json` contém locais, passagens, altitudes e infiltrações |
| Operação | `web/data/operations.json` contém abrigos, chamados, equipes e tarefas |
| Estado | Mantido na aba durante a simulação e restaurado ao recarregar |
| Dependências | Node.js 22+ |

| Comando | O que faz |
| --- | --- |
| `npm run up` | Inicia em segundo plano e mostra o endereço |
| `npm run down` | Encerra a instância em segundo plano |
| `.\iniciar.ps1` | Inicia e abre no navegador no Windows |
| `.\iniciar.ps1 -Port 8080 -NoBrowser` | Usa outra porta sem abrir uma aba |
| `.\parar.ps1` | Encerra a instância em segundo plano no Windows |
| `npm start` | Inicia em primeiro plano |
| `node --test` | Executa os testes automatizados |

**Restaurar a demonstração** — use **Reiniciar cenário** na tela de operação. A restauração mantém os dois arquivos JSON intactos.

<div align="center">
  <h2>📊 Algoritmos</h2>
</div>

| Estrutura / algoritmo | Uso | Complexidade |
| --- | --- | --- |
| AVL | Inserção, remoção e mediana por vagas | O(log n) |
| AVL por intervalo | Busca de abrigos com capacidade suficiente | O(log n + k) |
| Vermelha e preta (LLRB) | Inserção, remoção e repriorização de chamados | O(log n) por atualização |
| BFS | Menor rota em quantidade de trechos | O(V + E) por busca |
| DFS | Busca em profundidade e análise de pontes de mão dupla | O(V + E) |
| Flood Fill | Mapa de alagamento a partir de múltiplas infiltrações | O(linhas × colunas) |
| Kosaraju | Componentes fortemente conexas e grafo condensado | O(V + E) |
| Kahn | Ordenação topológica das tarefas e detecção de ciclos | O(V + E) |

`n` é o tamanho do índice, `k` é o número de resultados, `V` é o número de vértices e `E` é o número de arcos. A recomendação consulta a AVL e executa uma BFS por abrigo candidato. Os custos da tabela descrevem os algoritmos isolados.

As estruturas são implementadas em JavaScript e usadas tanto no painel quanto no laboratório. [Detalhes dos algoritmos](docs/algoritmos.md)

<div align="center">
  <h2>🧑‍💻 Estrutura do projeto</h2>
</div>

```text
.
├── iniciar.ps1              # Inicia e abre a aplicação no Windows
├── parar.ps1                # Encerra a execução gerenciada
├── server.mjs               # Servidor HTTP local
├── scripts/                 # Comandos portáveis e apoio ao PowerShell
├── web/
│   ├── algorithms/          # Grafos e árvores balanceadas
│   ├── data/                # Planta e cenário em JSON
│   ├── model/               # Rede de circulação, plano e operação
│   ├── styles/              # Estilos do painel e do laboratório
│   └── ui/                  # Interface, mapa e visualizações
├── docs/                    # Detalhes dos algoritmos
└── tests/                   # Testes de grafos, árvores e operação
```

<div align="center">
  <h2>🧪 Testes</h2>
</div>

```sh
node --test
```

A suíte testa o ciclo completo de inicialização e parada, conflito de portas, carregamento dos arquivos da interface e dados do cenário. Ela compara os caminhos e componentes da planta em todos os níveis de água, testa dependências circulares, coordenação de equipes e projeções, e verifica os invariantes das árvores após cada uma de 3.000 atualizações determinísticas.

## 🎥 Apresentação

<div align="center">
  <a href="https://youtu.be/rCRHLSz4-RE" target="_blank">
    <img src="https://img.shields.io/badge/YouTube-Apresenta%C3%A7%C3%A3o-red?style=for-the-badge&logo=youtube&logoColor=white" alt="Apresentação no YouTube">
  </a>
</div>

<div align="center">
  <h2>👩‍💻 Contribuidores</h2>
</div>

<div align="center">
  <table align="center">
    <tr>
      <td align="center">
        <a href="https://github.com/xGabrielCv">
          <img src="https://github.com/xGabrielCv.png" width="80"/><br/>
          <sub><b>Jésus Gabriel Carvalho Ventura</b></sub>
        </a><br/>
        <sub>jgabrielcv1903@gmail.com</sub>
      </td>
      <td align="center">
        <a href="https://github.com/ArturDCR">
          <img src="https://github.com/ArturDCR.png" width="80"/><br/>
          <sub><b>Artur de Camargos</b></sub>
        </a><br/>
        <sub>arturdecamargos@gmail.com</sub>
      </td>
    </tr>
  </table>
</div>
