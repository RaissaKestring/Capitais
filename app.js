"use strict";

class MinHeap {
  constructor() { this.items = []; }
  get size() { return this.items.length; }

  insert(item) {
    this.items.push(item);
    this.#up(this.items.length - 1);
  }

  extractMin() {
    if (!this.items.length) return null;
    const min = this.items[0];
    const last = this.items.pop();
    if (this.items.length) {
      this.items[0] = last;
      this.#down(0);
    }
    return min;
  }

  #up(index) {
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.items[parent].priority <= this.items[index].priority) break;
      [this.items[parent], this.items[index]] = [this.items[index], this.items[parent]];
      index = parent;
    }
  }

  #down(index) {
    while (true) {
      const left = index * 2 + 1;
      const right = left + 1;
      let smallest = index;
      if (left < this.items.length && this.items[left].priority < this.items[smallest].priority) smallest = left;
      if (right < this.items.length && this.items[right].priority < this.items[smallest].priority) smallest = right;
      if (smallest === index) return;
      [this.items[smallest], this.items[index]] = [this.items[index], this.items[smallest]];
      index = smallest;
    }
  }
}

class Graph {
  constructor() { this.adjacency = new Map(); }

  addVertex(name, toll = 0) {
    if (!this.adjacency.has(name)) this.adjacency.set(name, { toll, neighbors: new Map() });
    else this.adjacency.get(name).toll = toll;
  }

  addEdge(from, to, distance) {
    if (!this.adjacency.has(from)) this.addVertex(from);
    if (!this.adjacency.has(to)) this.addVertex(to);
    this.adjacency.get(from).neighbors.set(to, distance);
    this.adjacency.get(to).neighbors.set(from, distance);
  }

  seed(records) {
    for (const record of records) {
      const [rawName, data] = Object.entries(record)[0];
      this.addVertex(repairText(rawName), Number(data.toll));
    }
    for (const record of records) {
      const [rawName, data] = Object.entries(record)[0];
      const name = repairText(rawName);
      for (const [rawNeighbor, distance] of Object.entries(data.neighbors)) {
        this.addEdge(name, repairText(rawNeighbor), Number(distance));
      }
    }
  }

  show() {
    return [...this.adjacency.entries()]
      .sort(([a], [b]) => a.localeCompare(b, "pt-BR"))
      .map(([name, vertex]) => ({
        name,
        toll: vertex.toll,
        neighbors: [...vertex.neighbors.entries()].sort(([a], [b]) => a.localeCompare(b, "pt-BR"))
      }));
  }

  cheapestPath(origin, destination, fuelPrice, efficiency) {
    if (!this.adjacency.has(origin) || !this.adjacency.has(destination)) return null;
    if (origin === destination) return { path: [origin], cost: 0, distance: 0, fuelCost: 0, tollCost: 0 };

    const costs = new Map([...this.adjacency.keys()].map(name => [name, Infinity]));
    const previous = new Map();
    const heap = new MinHeap();
    costs.set(origin, 0);
    heap.insert({ name: origin, priority: 0, distance: 0, fuelCost: 0, tollCost: 0 });
    const bestDetails = new Map([[origin, { distance: 0, fuelCost: 0, tollCost: 0 }]]);

    while (heap.size) {
      const current = heap.extractMin();
      if (current.priority !== costs.get(current.name)) continue;
      if (current.name === destination) break;

      for (const [neighbor, distance] of this.adjacency.get(current.name).neighbors) {
        const fuelCost = (distance / efficiency) * fuelPrice;
        // O pedágio é cobrado ao entrar em cada capital; a origem não é cobrada.
        const tollCost = this.adjacency.get(neighbor).toll;
        const candidate = current.priority + fuelCost + tollCost;
        if (candidate < costs.get(neighbor)) {
          costs.set(neighbor, candidate);
          previous.set(neighbor, current.name);
          const details = {
            distance: current.distance + distance,
            fuelCost: current.fuelCost + fuelCost,
            tollCost: current.tollCost + tollCost
          };
          bestDetails.set(neighbor, details);
          heap.insert({ name: neighbor, priority: candidate, ...details });
        }
      }
    }

    if (!Number.isFinite(costs.get(destination))) return null;
    const path = [];
    for (let cursor = destination; cursor; cursor = previous.get(cursor)) path.unshift(cursor);
    return { path, cost: costs.get(destination), ...bestDetails.get(destination) };
  }
}

function repairText(value) {
  if (!value.includes("Ã")) return value;
  const simplified = value.replaceAll("ÃƒÂ", "Ã").replaceAll("Ãƒ", "Ã");
  try { return decodeURIComponent(escape(simplified)); } catch { return simplified; }
}

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const graph = new Graph();
const elements = {
  form: document.querySelector("#route-form"), origin: document.querySelector("#origin"),
  destination: document.querySelector("#destination"), fuel: document.querySelector("#fuel-price"),
  efficiency: document.querySelector("#efficiency"), result: document.querySelector("#result"),
  status: document.querySelector("#graph-status"), graphView: document.querySelector("#graph-view"),
  swap: document.querySelector("#swap")
};

async function initialize() {
  try {
    const response = await fetch("capitais.json");
    if (!response.ok) throw new Error("Não foi possível abrir capitais.json.");
    graph.seed(await response.json());
    populateCities();
    renderGraph();
    elements.status.textContent = `${graph.adjacency.size} capitais carregadas`;
    elements.status.classList.add("ready");
  } catch (error) {
    elements.status.textContent = "Erro ao carregar os dados";
    showError(`${error.message} Execute a aplicação por um servidor local.`);
  }
}

function populateCities() {
  const cities = [...graph.adjacency.keys()].sort((a, b) => a.localeCompare(b, "pt-BR"));
  for (const city of cities) {
    elements.origin.add(new Option(city, city));
    elements.destination.add(new Option(city, city));
  }
}

function renderGraph() {
  elements.graphView.innerHTML = graph.show().map(vertex => `
    <article class="vertex">
      <header><b>${vertex.name}</b><span>Pedágio: ${money.format(vertex.toll)}</span></header>
      <p>${vertex.neighbors.length ? vertex.neighbors.map(([city, km]) => `${city} (${number.format(km)} km)`).join(" · ") : "Sem cidades adjacentes"}</p>
    </article>`).join("");
}

function showError(message) {
  elements.result.hidden = false;
  elements.result.className = "result error";
  elements.result.innerHTML = `<strong>Não foi possível calcular a rota.</strong><br>${message}`;
  elements.result.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function showResult(route) {
  const path = route.path.map(city => `<span>${city}</span>`).join('<i aria-hidden="true">→</i>');
  elements.result.hidden = false;
  elements.result.className = "result";
  elements.result.innerHTML = `
    <div class="result-header">
      <div><p class="result-label">ROTA MAIS BARATA ENCONTRADA</p><h2>${route.path[0]} → ${route.path.at(-1)}</h2></div>
      <div class="total"><small>Custo total</small><strong>${money.format(route.cost)}</strong></div>
    </div>
    <div class="route-line">${path}</div>
    <div class="metrics">
      <div class="metric"><small>Distância percorrida</small><b>${number.format(route.distance)} km</b></div>
      <div class="metric"><small>Gasto com combustível</small><b>${money.format(route.fuelCost)}</b></div>
      <div class="metric"><small>Gasto com pedágios</small><b>${money.format(route.tollCost)}</b></div>
    </div>`;
  elements.result.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

elements.form.addEventListener("submit", event => {
  event.preventDefault();
  if (!elements.form.reportValidity()) return;
  const fuel = Number(elements.fuel.value);
  const efficiency = Number(elements.efficiency.value);
  if (fuel <= 0 || efficiency <= 0) return showError("Preço e autonomia devem ser maiores que zero.");
  const route = graph.cheapestPath(elements.origin.value, elements.destination.value, fuel, efficiency);
  if (!route) return showError(`Não existe uma rota entre ${elements.origin.value} e ${elements.destination.value}.`);
  showResult(route);
});

elements.swap.addEventListener("click", () => {
  [elements.origin.value, elements.destination.value] = [elements.destination.value, elements.origin.value];
});

initialize();

// Exposto para testes e para facilitar a apresentação acadêmica no console.
window.Graph = Graph;
window.MinHeap = MinHeap;
window.capitalsGraph = graph;
