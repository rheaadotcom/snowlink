# SnowLink

### Deliver Before Disaster

**WeMakeDevs × AWS Winter Hacks 2026**

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white) ![AWS](https://img.shields.io/badge/AWS-Serverless-FF9900) ![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white)

[Repository](https://github.com/rheaadotcom/snowlink) · [Product walkthrough](#product-walkthrough) · [Architecture](#system-architecture) · [Getting started](#getting-started)

<!-- Add the verified AWS Amplify live URL and demo video link here before submission. -->

[![SnowLink landing page](docs/ui-v2/hero.webp)](docs/ui-v2/landing.webp)

## The problem

Heavy snowfall can isolate remote mountain villages for days. Relief coordinators must decide how much food, drinking water, medicine and heating fuel to send before roads become inaccessible. When warehouse supplies are limited, meeting every village's needs may be impossible.

**How can coordinators identify shortages, prioritize vulnerable communities and compare distribution decisions before isolation begins?**

## Our solution

SnowLink is a proactive disaster preparedness and resource allocation simulator. It transforms village inventory, daily consumption, vulnerable population and expected isolation duration into explainable risk assessments and recommended supply allocations.

Rather than waiting for shortages to become emergencies, SnowLink helps coordinators explore what-if scenarios and compare the consequences of different relief strategies.

> **Prototype disclosure:** All demonstration figures are synthetic. SnowLink supports planning; it does not predict snowfall, authorize real deliveries or dispatch supplies.

## Key features

| Feature | What it does |
| --- | --- |
| Operations dashboard | Visualizes shortages, potential coverage, village priorities and alerts. |
| Village and warehouse inventory | Manages village details, vulnerable populations, local stock, daily consumption and central supplies. |
| Risk assessment | Estimates stock duration and shortages for different isolation periods. |
| Smart allocation | Ranks eligible villages and recommends resource distribution using three deterministic strategies. |
| Strategy comparison | Compares coverage, assisted villages, fully covered villages and minimum coverage. |
| Action plans | Saves and reviews local proposals with simulated approval and outdated-snapshot checks. |
| Cloud simulations | Saves immutable results in DynamoDB for seven days and retrieves them by ID. |
| Offline fallback | Runs the shared calculation engine in the browser when the API is unavailable. |
| CSV export | Exports scenario results and explanations with spreadsheet-safe escaping. |
| Responsive interface | Supports desktop and mobile workflows. |

## Product walkthrough

[![Operations dashboard](docs/ui-v2/dashboard.webp)](docs/ui-v2/dashboard.webp)

1. **Enter village data:** population, vulnerable population, expected isolation, available stock and daily use for the entire village.
2. **Enter warehouse stock:** available food, drinking water, medicines and heating fuel.
3. **Assess risk:** identify shortages and vulnerable villages.
4. **Run allocation:** select a resource, strategy and optional scenario overrides.
5. **Compare strategies:** review coverage, fairness trade-offs and remaining shortages.
6. **Review and save:** create a local action plan or save a cloud simulation for later retrieval.

| Screen | Preview |
| --- | --- |
| Landing page | [Desktop](docs/ui-v2/landing.webp) · [Mobile](docs/ui-v2/landing-mobile.webp) |
| Dashboard | [Desktop](docs/ui-v2/dashboard.webp) · [Mobile](docs/ui-v2/dashboard-mobile.webp) |
| Village inventory | [Preview](public/previews/inventory.webp) |
| Risk assessment | [Preview](docs/ui-v2/risk.webp) |
| Smart allocation | [Preview](docs/ui-v2/allocation.webp) |
| Strategy comparison | [Preview](public/previews/comparison.webp) |
| Saved simulations | [Preview](docs/ui-v2/simulations.webp) |

## System architecture

```mermaid
flowchart LR
    G[GitHub main branch] --> H[AWS Amplify Hosting]
    U[Relief coordinator] --> F[React + TypeScript frontend]
    H --> F
    F <--> L[Browser LocalStorage]
    F <--> E[Local calculation engine]
    F <-->|HTTPS / JSON| A[Amazon API Gateway HTTP API v2]
    A <--> B[AWS Lambda / Node.js 22]
    B --> C[Shared risk and allocation engine]
    B <-->|Confirmed snapshot save / retrieve| D[(Amazon DynamoDB)]
    F --> O[Results / action plans / CSV]
```

The frontend is hosted on AWS Amplify and can operate without cloud credentials. When configured, the browser sends calculation requests to API Gateway, which invokes Lambda. Lambda validates inputs and executes the same deterministic calculation functions used by the local engine. Results return through the gateway. Only confirmed cloud snapshot operations persist data in DynamoDB; inventory edits, local plans and simulated approvals remain in browser storage.

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4 | Responsive interface and scenario controls |
| Visualization | Recharts, Lucide | Charts, metrics and icons |
| Hosting | AWS Amplify | Static frontend hosting and deployment |
| API | Amazon API Gateway HTTP API v2 | HTTPS request routing |
| Backend | AWS Lambda, Node.js 22 | Validation, risk analysis and allocation |
| Cloud storage | Amazon DynamoDB, AWS SDK v3 | Immutable simulation snapshots |
| Local storage | Browser LocalStorage | Inventory, local plans and snapshot references |
| Version control | GitHub | Source code and deployment workflow |

## How the decision engine works

### 1. Calculate resource shortages

For each village and each resource:

- Required quantity = daily consumption × expected isolation days
- Shortage = max(0, required quantity − available stock)
- Days of stock = available stock ÷ daily consumption (zero use is displayed as “No usage”)
- Potential coverage = min(warehouse stock, total shortage) ÷ total shortage × 100, when shortage is positive

Food is measured in kilograms, water and fuel in separate litres, and medicines in standard kits. Consumption is entered for the entire village, not inferred from population.

### 2. Assess risk

| Risk | Missing share of required supply |
| --- | --- |
| Critical | ≥ 50% |
| High | ≥ 25% and < 50% |
| Moderate | > 0% and < 25% |
| Sufficient | No shortfall |

Overall village risk is the worst resource rating.

### 3. Calculate allocation priority

| Factor | Maximum points |
| --- | ---: |
| Shortage severity | 40 |
| Stock depletion urgency | 30 |
| Vulnerable population share | 20 |
| Isolation duration | 10 |
| **Total** | **100** |

Each factor is normalized to 0–1. Depletion uses a seven-day reference window and isolation a fourteen-day cap. The engine ranks positive-shortage villages by descending score, then depletion urgency, then village ID. These configurable prototype rules require humanitarian domain validation.

### 4. Compare three allocation strategies

- **Priority First:** satisfies higher-priority allocatable shortages before moving down the queue.
- **Proportional Distribution:** distributes stock according to each village's share of total shortage, with capped quotas and deterministic remainder handling.
- **Balanced Relief:** targets a minimum share of every shortage (default 25%), then distributes remaining stock by priority. If stock cannot cover the targets, it distributes proportionally to the rounded targets.

Recommendations cannot exceed allocatable need or available warehouse stock. Food and liquid quantities use 0.01-unit steps; medicine allocations use whole kits. No strategy guarantees an optimal real-world outcome.

## Example scenario

The fictional demonstration uses five villages: Mana, Chitkul, Harsil, Nako and Komic. Their names refer to real places, but all population, inventory and isolation values are synthetic.

| Metric | Food scenario |
| --- | ---: |
| Total shortage | 4,600 kg |
| Available warehouse stock | 3,400 kg |
| Potential coverage | 73.9% |
| Remaining shortage | 1,200 kg |

| Strategy | Mana (kg) | Chitkul (kg) | Harsil (kg) | Nako (kg) | Villages assisted | Minimum coverage |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Priority First | 1,900 | 1,500 | 0 | 0 | 2 | 0% |
| Proportional Distribution | 1,404.35 | 1,182.61 | 591.30 | 221.74 | 4 | 73.9% |
| Balanced Relief (25%) | 1,900 | 1,225 | 200 | 75 | 4 | 25% |

Komic has no food shortage and receives no food allocation in this example. All three strategies allocate the same total stock, but their distribution differs. SnowLink makes those trade-offs visible rather than hiding them behind a single recommendation.

## Getting started

### Prerequisites

- Node.js 22.13+ on the 22.x line, or a current Node 24 LTS release
- npm and Git

```bash
git clone https://github.com/rheaadotcom/snowlink.git
cd snowlink
npm ci
npm run dev
```

Open the URL printed by Vite and select **Launch Dashboard**. No AWS account, API key or credentials are required for the default local simulation.

### Local API (optional)

In the first PowerShell terminal:

```powershell
$env:SNOWLINK_LOCAL_SNAPSHOTS = 'memory'
npm run api:dev
```

In a second terminal:

```powershell
$env:VITE_API_BASE_URL = 'http://127.0.0.1:8787'
npm run dev
```

The memory snapshot store clears on restart and never writes to AWS. Without the memory flag, local snapshot routes return 503.

### Configuration

| Variable | Location | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Frontend `.env.local` or Amplify build environment | Optional API base URL; blank selects the local engine |
| `ALLOWED_ORIGINS` | Lambda or local API | Exact permitted browser origins |
| `SNOWLINK_TABLE_NAME` | Lambda only | DynamoDB snapshot table (`SnowLinkData` in the documented deployment) |
| `SNOWLINK_LOCAL_SNAPSHOTS` | Local API only | Set to `memory` for temporary local snapshots |
| `PORT` | Local API only | Defaults to 8787 |

See [.env.example](.env.example). Never place AWS credentials in frontend variables or source control.

## API reference

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/health` | Service health and engine source |
| POST | `/api/risk/analyze` | Resource and overall risk assessment |
| POST | `/api/allocation/simulate` | Run a selected allocation strategy |
| POST | `/api/allocation/compare` | Compare all three strategies |
| POST | `/api/simulations` | Save a confirmed synthetic snapshot |
| GET | `/api/simulations/{id}` | Retrieve an unexpired snapshot |

Working request and response fixtures are available in [backend/examples](backend/examples/). Calculation endpoints are stateless. Snapshot retrieval uses an opaque ID; the API does not provide authentication or tenant isolation.

## Testing and deployment

```bash
npm test
npm run test:ui
npm run lint
npm run build
npm run api:package
```

The frontend build produces `dist/`. The Lambda package is generated at `backend/dist/snowlink-api.zip`. UI testing requires a local Chrome installation.

The documented verification run passed 66 unit/contract tests, one isolated browser workflow, 38 manual browser checks, lint, production build, Lambda packaging and live health, preflight, risk, allocation and comparison checks. The final documented run did not repeat DynamoDB save/readback or verify automatic TTL deletion.

For deployment, use the existing Amplify application and configure SPA rewrites so deep links resolve to `index.html`. The previous implementation report recorded deep-link 404s; confirm they are resolved on the deployed URL. Lambda deployment is a separate manual operation. See the detailed guides before changing cloud resources:

- [Implementation and verification report](docs/UI-V2.md)
- [API Gateway deployment guide](docs/API_GATEWAY.md)
- [Snapshot architecture and DynamoDB verification](docs/SIMULATIONS.md)

## Repository structure

```text
snowlink/
├── src/
│   ├── components/     # UI, charts, inventory and allocation
│   ├── pages/          # Landing and workspace screens
│   ├── context/        # Shared simulation state
│   ├── hooks/          # Engine and application hooks
│   ├── services/       # API client, persistence and CSV export
│   ├── data/           # Synthetic demonstration dataset
│   ├── types/          # Domain and API contracts
│   └── utils/          # Risk, priority and allocation logic
├── backend/
│   ├── src/            # Lambda and local HTTP adapter
│   ├── examples/       # JSON request and response fixtures
│   ├── scripts/        # Reproducible Lambda packaging
│   └── tests/          # API and contract tests
├── tests/              # Application and calculation tests
├── public/             # Static assets and previews
└── docs/               # Architecture and verification guides
```

## Impact and future scope

SnowLink demonstrates how proactive planning could help relief coordinators identify resource gaps earlier, compare distribution policies transparently and prepare recommendations before roads close. Its browser-based fallback also demonstrates resilience when connectivity is unreliable.

Potential future work includes verified weather and road-closure feeds, authenticated multi-user workflows, durable audit records, geospatial delivery planning, fresh server-side inventory checks and validation with disaster management professionals. These are proposed extensions, not implemented capabilities.

## Responsible use and limitations

- Use synthetic information only. The API has no authentication or tenant isolation; anyone with a valid snapshot ID can retrieve it while available.
- The engine assumes constant daily consumption, no resupply during isolation and no transfers of village surpluses.
- Risk thresholds and priority weights have not been validated by emergency-management professionals.
- Local approvals are simulation decisions only. They do not reserve or deduct inventory or authorize dispatch.
- SnowLink does not provide live disaster forecasts, real-time road monitoring or physical delivery.
- Cloud usage may incur AWS charges. Verify access controls, TTL configuration and cost controls before operational use.

## Acknowledgements and disclosure

Built for **WeMakeDevs × AWS Winter Hacks 2026**.

Design references: [Emote Agency — Vitalis](https://dribbble.com/shots/27612754-Vitalis-Accessible-Healthcare-Landing-Page) and [Amazing UI — Finance Dashboard](https://dribbble.com/shots/27696538-Fintech-Finance-Dashboard-Modern-Personal-Finance-Analytics-UI). SnowLink uses its own branding and relief-planning content. OpenAI Codex assisted with design, implementation, testing, packaging and documentation. OpenAI image generation produced fictional winter illustrations. Recommendations are generated by deterministic rules, not a trained AI model.

---

**SnowLink — Deliver Before Disaster.**

*Prepare earlier. Allocate transparently. Plan responsibly.*
