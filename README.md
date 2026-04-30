# Blodtrycksjournal

En enkel app för att logga och följa upp blodtrycksmätningar hemma. Data sparas lokalt i webbläsaren och synkroniseras med Cloudflare D1 i molnet.

## Funktioner

- Logga systoliskt och diastoliskt blodtryck samt puls
- 7-dagars medelvärde med kategorisering (Optimalt → Grad 3)
- Historiklogg grupperad per datum
- Synkronisering mot Cloudflare D1 via Workers API
- Fungerar offline — data sparas i localStorage som backup

## Kom igång

### Krav

- Node.js 20+
- Ett Cloudflare-konto med en Workers + D1-databas uppsatt

### Installation

```bash
npm install
```

Kopiera exempelfilen och fyll i dina värden:

```bash
cp .env.local.example .env.local
```

| Variabel | Beskrivning |
|---|---|
| `VITE_API_URL` | URL till din deployade Cloudflare Worker |
| `VITE_API_SECRET` | Hemlighet som matchar `API_SECRET` i Worker |

### Lokal utveckling

Starta frontend och Worker var för sig:

```bash
# Terminal 1 — React-appen
npm run dev

# Terminal 2 — Cloudflare Worker lokalt
npm run worker:dev
```

Öppna `http://localhost:5173` i webbläsaren.

### Deploya Worker till Cloudflare

```bash
# Skapa databasen första gången
npm run db:init:remote

# Deploya Worker
npm run worker:deploy
```

## Köra med Docker

Bygger appen och serverar den med nginx på port 5179.

```bash
# Första gången — bygger imagen
docker compose up --build

# Starta
docker compose up

# Stoppa
docker compose down
```

Öppna `http://localhost:5179` i webbläsaren.

## Blodtryckskategorier

| Kategori | Systoliskt | Diastoliskt |
|---|---|---|
| Optimalt | < 120 | < 80 |
| Normalt | 120–134 | 80–84 |
| Förhöjt | 135–139 | 85–89 |
| Grad 1 | 140–159 | 90–99 |
| Grad 2 | 160–179 | 100–109 |
| Grad 3 | ≥ 180 | ≥ 110 |

Vid hemmätning räknas medelvärde ≥ 135/85 mmHg som hypertoni.

## Teknikstack

- React 18 + Vite
- Tailwind CSS
- Cloudflare Workers + D1 (SQLite)
- Docker + nginx
