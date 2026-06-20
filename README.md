# Caminho Mais Barato — TD 02

Aplicação web que modela as capitais brasileiras como um grafo não direcionado em lista de adjacências e utiliza o algoritmo de Dijkstra com Min Heap para encontrar a rota de menor custo.

O custo de cada trecho é calculado por:

```text
custo = (distância / autonomia) × preço do combustível + pedágio da capital de chegada
```

A capital de origem não cobra pedágio; capitais intermediárias e a capital de destino cobram. Essa convenção representa a cobrança ao entrar/passar por um vértice.

## Como executar

O JSON é carregado com `fetch`, portanto a página deve ser servida por HTTP. Na pasta do projeto, execute:

```powershell
python -m http.server 8000
```

Depois, acesse `http://localhost:8000` no navegador.

## Estrutura

- `index.html`: interface da aplicação.
- `styles.css`: layout responsivo e identidade visual.
- `app.js`: grafo, Min Heap, Dijkstra, seed, show e interação da interface.
- `capitais.json`: dados fornecidos para o trabalho.

Macapá não possui adjacências no arquivo fornecido; ela permite demonstrar o tratamento de rota inexistente.
