# SnowLink 2.0

**Deliver Before Disaster** · WeMakeDevs × AWS Winter Hacks 2026

SnowLink is a browser-based planning simulator for relief coordinators. When winter road closures could isolate several villages, coordinators need to compare local supplies with expected use and see where central stock may fall short. The simulator compares three ways to share limited warehouse stock and lets coordinators review the consequences before saving a proposal.

**Synthetic demonstration only.** This prototype illustrates planning decisions. It cannot predict a disaster or authorize a delivery.

[![The SnowLink landing page with an illustrated coordinator and the example food coverage](docs/ui-v2/hero.webp)](docs/ui-v2/landing.webp)

[Full landing page](docs/ui-v2/landing.webp) · [Mobile landing page](docs/ui-v2/landing-mobile.webp) · [Mobile dashboard](docs/ui-v2/dashboard-mobile.webp) · [Implementation report and verification](docs/UI-V2.md)

[![Operations Overview with demand and coverage for five synthetic villages](docs/ui-v2/dashboard.webp)](docs/ui-v2/dashboard.webp)

[Village Inventory](public/previews/inventory.webp) · [Risk Assessment](docs/ui-v2/risk.webp) · [Smart Allocation](docs/ui-v2/allocation.webp) · [Strategy Comparison](public/previews/comparison.webp) · [Saved Simulations](docs/ui-v2/simulations.webp)

## Run locally

Use Node.js 22.13+ on the 22.x line or a current Node 24 LTS release, with npm. The development environment used Node 22.23.2.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. No account, AWS configuration or API key is required to explore the simulation. The landing page at `/` uses the fixed demonstration dataset. Choose **Launch Dashboard** or **Explore SnowLink** to open your browser's workspace at `/dashboard`. Use **Back to Home** from the sidebar or mobile menu to return. The product tour supports the arrow keys, Home and End.

Use `npm run build` for a type-checked production bundle in `dist/`, then `npm run preview` to serve it locally. A static host must rewrite application paths to `index.html`. **Before release**, resolve the existing Amplify deep-link 404s. See the [proposed rewrite and verification steps](docs/UI-V2.md#hosting-and-deep-links).

```sh
npm test
npm run test:ui
npm run lint
npm run build
npm run api:package
```

The test command runs Node's built-in test runner with TypeScript stripping. It checks risk boundaries, scenario overrides, units, coverage, prioritisation, input validation, CSV escaping, approvals and storage recovery. A fixed seed exercises conservation and determinism across 300 allocation runs.

## Explore the simulation

| Page | What to try |
| --- | --- |
| Overview `/dashboard` | Compare village stock and isolation demand. Change resource to update both charts, the allocation preview, village priorities and alerts. The summary cards keep their food and overall-risk scope. |
| Village Inventory `/inventory` | Edit warehouse stock or create, inspect, edit and delete villages. Search, filter and sort the table. Review resource quantities and daily use for the whole village. |
| Risk Assessment `/risk` | Select a village, change isolation days and recalculate. Reset restores the saved value. To persist an isolation change, edit the village in Inventory. |
| Smart Allocation `/allocation` | Run and compare three distribution strategies, inspect individual scores and export a scenario. Expand Stored Warehouse Coverage for the original all-resource view. |
| Action Plans `/plans` | Save, approve or revisit a simulation plan. Expand All Resource Shortages for the preliminary cross-resource review. |
| Saved Simulations `/simulations` | Open by ID or from this browser’s history, inspect frozen allocations and export CSV. |
| Settings `/settings` | Check the assumptions and confirm a reset to restore all five demo villages and warehouse stock. |

**All figures are synthetic.** Mana and Harsil in Uttarakhand and Chitkul, Nako and Komic in Himachal Pradesh are real place names. Their sample populations, vulnerable populations, supplies, daily consumption and isolation periods are fictional. The warehouse is fictional too. These scenarios do not describe current conditions.

Edits stay in this browser's local storage under `snowlink.simulation.v1`. Reloading preserves edits on the same origin, including an intentionally empty village list. Unreadable or invalid data falls back to the demo with a warning. Failed writes keep the current session usable and display a warning. Clearing site data, switching browser profiles or changing host or port affects what is available. There is no multi-user sync or backup. Use synthetic data only.

## Calculation assumptions

Every resource is calculated separately. Food uses kilograms, drinking water and heating fuel each use their own litres, and medicines use standard kits. Available kits are whole units. A fractional daily rate can produce fractional kit demand for planning. Recommendations cannot exceed a shortage and use whole kits only. The model assumes constant daily consumption, no resupply during isolation and no transfers of village surpluses.

- Required quantity = daily use × expected days of isolation.
- Shortage = max(0, required − local stock).
- Days of stock = local stock ÷ daily use. Zero use displays “No usage”.
- For each resource, total shortage is the sum of village shortages. Potential coverage = 100 × min(warehouse stock, total shortage) ÷ total shortage. Zero shortage displays “No shortage”.
- Unmet demand = max(0, total shortage − warehouse stock).

With the demo data, food deficits are 1,900 kg in Mana, 1,600 kg in Chitkul, 800 kg in Harsil and 300 kg in Nako. Komic has enough. Warehouse stock of 3,400 kg could cover 73.9% of the 4,600 kg shortage, leaving 1,200 kg unmet.

The prototype compares each deficit with that resource’s requirement over the isolation period. Adjust `thresholds` in `src/utils/calculations.ts` to tune the model. These rules have no emergency-management validation.

| Risk | Missing share of required supply |
| --- | --- |
| Critical | At least 50% |
| High | At least 25% and below 50% |
| Moderate | Above 0% and below 25% |
| Sufficient | No shortfall, including zero demand |

Overall risk uses the worst resource rating. Inventory tables show risk for the selected resource. The all-resource review ranks by the largest missing share and breaks ties by village name. Allocation priority uses the separate weighted score below. The model does not derive consumption from population or predict snowfall or road closures.

## How to run an allocation

1. Open Smart Allocation. The first results use Priority First and saved inventory. Choose a resource, simulated stock, strategy and a Balanced Relief target. Blank isolation days keep each village’s saved period. An entry replaces that period for all villages in the scenario.
2. Select **Run Allocation** to apply the controls. Results, comparison, export and plan review always reflect the last applied scenario. **Reset Scenario** reloads the last applied resource’s stored stock and per-village durations, selects Priority First and restores a 25% target. Updating inventory or switching resources elsewhere clears the custom scenario.
3. Select **Explain** for the inputs, score contributions and allocation rationale. Sort or filter the table as needed. **Export CSV** downloads every eligible row in priority order for the applied run, including units, scenario inputs, rationale and simulation disclosure. User text is quoted and spreadsheet formula prefixes are neutralised.
4. Choose **Review Plan** and **Save plan**. After review, choose **Approve plan** and confirm. Only plans with a positive recommendation can be saved. Approval records a local simulation decision. Inventory stays unchanged and no supplies are reserved, dispatched or delivered.

Open **Saved plans** on Action Plans to revisit a saved scenario after a reload. Unsaved controls and active scenarios are temporary. The separate local key `snowlink.plans.v1` stores the scenario, original input snapshot and review timestamps. Results are reconstructed from that version’s validated inputs. Bump the storage version or migrate records when changing the policy or algorithm. Differences from current inventory or village records mark a snapshot outdated and block approval. Inventory reset preserves plan history. There is no identity verification, cross-tab locking, durable audit trail or central approval service.

## Resource priority

Only villages with a positive shortage for the selected resource enter the allocation queue. All others receive zero and are excluded from coverage comparisons. The definitions below use each village’s effective isolation period. Clamp every normalised factor to [0, 1] before weighting. The score is the sum of contributions out of 100.

| Factor | Points | Normalisation |
| --- | ---: | --- |
| Shortage severity | 40 | Shortage ÷ required inventory, or zero if nothing is required |
| Stock depletion urgency | 30 | 1 − days of stock ÷ 7, or zero with no consumption |
| Vulnerability | 20 | Vulnerable population ÷ population, or zero for a zero population |
| Isolation | 10 | Effective isolation days ÷ 14 |

The seven-day window measures near-term depletion separately from the fraction of total demand missing. Fourteen days sets a cap on isolation’s contribution. Both references and all weights are configurable in `src/utils/priority.ts`. Weights must be non-negative and sum to 100. The engine ranks by descending score, then greater depletion urgency, then ascending village ID. Scores use ten decimal places internally and are rounded for display. The prototype assumptions require humanitarian domain review. Risk categories remain based on shortage severity alone.

## Allocation strategies

All three strategies use identical villages, stock, resource and isolation inputs. Each is a deterministic rule with different trade-offs. None guarantees an optimal distribution.

- **Priority First** works down the queue, satisfying each allocatable shortage before moving on. Some villages may receive nothing.
- **Proportional Distribution** divides stock by each village’s share of total shortage. Quotas are capped by allocatable need. The engine assigns whole steps, then gives the spare steps to the largest fractional remainders, breaking ties by priority. A large or urgent deficit may remain only partially covered.
- **Balanced Relief** first targets a configurable 0–100% of every shortage (default 25%). Each target rounds up to the next usable step within the cap. If the targets exceed stock, the first pass distributes proportionally to those rounded targets. Otherwise, it assigns the targets and distributes the balance in priority order.

Quantities use integer steps of 0.01 kg or 0.01 L, or one whole medicine kit. Internal BigInt arithmetic keeps quota products exact. A 2.6-kit shortage can receive at most two kits, leaving 0.6 unmet even if warehouse kits remain. Overview potential coverage is the theoretical stock ceiling. Smart Allocation reports coverage from the quantities actually recommended. Remaining demand equals shortage minus recommended quantity. Post-allocation days equal (available + recommended) ÷ daily use. Minimum coverage includes every eligible village, including those receiving zero. No demand displays “No shortage”.

### Example using the demo food stock

With 3,400 kg available for 4,600 kg of shortages, all strategies recommend 3,400 kg in total, leaving 1,200 kg unmet. Both critical villages receive help in every case.

| Strategy | Mana (kg) | Chitkul (kg) | Harsil (kg) | Nako (kg) | Assisted | Fully covered | Minimum coverage |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Priority First | 1,900 | 1,500 | 0 | 0 | 2 | 1 | 0% |
| Proportional Distribution | 1,404.35 | 1,182.61 | 591.30 | 221.74 | 4 | 0 | 73.9% |
| Balanced Relief at 25% | 1,900 | 1,225 | 200 | 75 | 4 | 1 | 25% |

## Phase 4 saved simulations

**[Snapshot architecture, operator checklist and PowerShell tests](docs/SIMULATIONS.md)**

Smart Allocation can save an immutable synthetic result for seven days. Choose **Run Allocation**, then **Save Simulation** and **Confirm save**. The Lambda revalidates the applied inputs and runs the same allocation engine. After DynamoDB acknowledges the conditional write, copy the receipt ID. In **Saved Simulations**, open a remembered reference or enter an ID from another browser. Review the original allocations, explanations and metrics or export the historical CSV. No action deducts warehouse stock, approves a plan or dispatches supplies.

| Route | Input | Result |
| --- | --- | --- |
| `POST /api/simulations` | [Allocation inputs and syntheticData confirmation](backend/examples/snapshot.json) | 201 with ID, applied scenario, source, storage, save time and expiry |
| `GET /api/simulations/{id}` | 32-character opaque ID | 200 with the receipt and saved allocation run, or 404 for a missing or expired item |

**Only use synthetic data.** Anyone with an ID can read its simulation. The API has no authentication or tenant isolation. Avoid logging identifiers or raw paths. The browser remembers up to 50 references per API base. There is no global listing, scan, record editing or deletion API. Cloud saving occurs only on confirmation. The calculation badge identifies the engine and the receipt separately identifies the storage. A local Action Plan stays in browser storage. A failed cloud write never creates a success receipt.

The AWS SDK v3 document client uses the Lambda execution role. `SNOWLINK_TABLE_NAME=SnowLinkData` belongs in Lambda only. In Mumbai, the existing on-demand table uses a string partition key `id`. A versioned item includes ISO `createdAt`, numeric `expiresAt`, scenario settings, validated inputs, compact allocation rows, summary metrics and a synthetic flag. The function needs only `dynamodb:PutItem` and `dynamodb:GetItem` scoped to that table. **Verify DynamoDB TTL is enabled on `expiresAt`** for automatic cleanup. The API rejects expired records independently of cleanup. Check the two routes and the existing CORS allowlist before testing on AWS.

For a no-cost local demonstration use the following first terminal. The temporary store clears on restart. The local server never writes to AWS.

```powershell
$env:SNOWLINK_LOCAL_SNAPSHOTS = 'memory'
npm run api:dev
```

In another PowerShell terminal

```powershell
$env:VITE_API_BASE_URL = 'http://127.0.0.1:8787'
npm run dev
```

The receipt says **Local test storage**. Without the memory flag the local snapshot routes return 503. With no API URL, the existing offline engine and local plans remain available. Run `npm test` for mocked database and regression tests and `npm run test:ui` for browser checks using a local Chrome installation. A successful local run does not verify the deployed database path.

## Calculation API and deployment

SnowLink runs offline by default. With a configured API URL, Risk Assessment sends the selected supplies, daily consumption and duration. Smart Allocation and live Action Plans send a synthetic village and warehouse snapshot plus the applied scenario. The overview, inventory editing, exports, saved plans and approvals remain local. The calculation routes are stateless. Only the two snapshot routes persist data.

```text
React screens -> useEngine -> browser calculations (default or explicit fallback)
                           -> fetch client -> HTTP API v2 -> Lambda router
                                                              -> validation
                                                              -> shared calculations
```

The local HTTP server uses the same router as Lambda. Both use the TypeScript contracts in `src/types/api.ts` and the same risk, priority and allocation functions as the browser. Only the transport and request limits differ. The priority policy is fixed on the server. The client sends the same payload to simulate and compare, checks the selected strategy's metrics against the run, and drops stale responses. When saving a remote recommendation as a local Action Plan, the browser checks that reopening its input snapshot locally reproduces the allocation.

### Choosing an engine

| Setting | Where to set it | Behaviour |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Vite environment or `.env.local` copied from [the example](.env.example) | Blank uses **Local engine**. For HTTP testing use `http://127.0.0.1:8787`. For AWS use the HTTPS invoke URL including any named stage, without an endpoint path. Restart Vite or rebuild when it changes. |
| `ALLOWED_ORIGINS` | Lambda environment or the local server process | Comma-separated exact origins, including scheme and non-default port. Lambda defaults to no browser origins. Local development allows localhost and 127.0.0.1 on ports 5173 and 4173. |
| `PORT` | Local API process only | Defaults to 8787 on 127.0.0.1. The local server reads process variables directly. |

The client requires HTTPS outside loopback and omits credentials. The API reports **Local API** or **AWS Lambda** via its response source. The Lambda entry point checks the runtime-provided function name. A URL alone never selects the AWS badge. During a request the UI shows a loading state. Failures, including a 12-second timeout, offer **Retry** or **Use local engine**. The latter shows **Local fallback** and a **Retry API** control. Saved plan snapshots always show the local engine on reconstruction.

### Test the API locally on Windows

Run `npm ci` once in the repository root. In the first PowerShell terminal start `npm run api:dev`. In a second one, run the samples below. All example files contain synthetic data.

```powershell
$base = 'http://127.0.0.1:8787'
Invoke-RestMethod -DisableKeepAlive -Uri "$base/health"
Invoke-RestMethod -DisableKeepAlive -Method Post -Uri "$base/api/risk/analyze" -ContentType 'application/json' -InFile backend/examples/risk.json
Invoke-RestMethod -DisableKeepAlive -Method Post -Uri "$base/api/allocation/simulate" -ContentType 'application/json' -InFile backend/examples/allocation.json
Invoke-RestMethod -DisableKeepAlive -Method Post -Uri "$base/api/allocation/compare" -ContentType 'application/json' -InFile backend/examples/allocation.json
$env:VITE_API_BASE_URL = $base
npm run dev
```

Use a local origin on the allowlist. To return to offline mode, stop Vite, set `VITE_API_BASE_URL` to blank in any Vite environment files, run `Remove-Item Env:VITE_API_BASE_URL -ErrorAction SilentlyContinue` in that shell and restart Vite. No AWS credentials are required for any local step.

### API reference

Send POST bodies as UTF-8 `application/json`. The JSON files below are complete working examples captured against the loopback server. The health timestamp varies.

| Method and path | Input | Response |
| --- | --- | --- |
| `GET /health` | No body. [Lambda event](backend/examples/health-event.json) | [Application, status, API version, UTC timestamp and source](backend/examples/health-response.json) |
| `POST /api/risk/analyze` | [Inventory, daily usage and isolation days](backend/examples/risk.json) | [Overall risk and four resource assessments](backend/examples/risk-response.json) |
| `POST /api/allocation/simulate` | [Villages, warehouse and scenario](backend/examples/allocation.json) | [Ranked shortfalls, score components, recommendations, remaining stock and coverage](backend/examples/simulate-response.json) |
| `POST /api/allocation/compare` | [Identical allocation body](backend/examples/allocation.json) | [Metrics in priority, proportional and balanced order](backend/examples/compare-response.json) |

Example risk request

```json
{
  "inventory": { "food": 1300, "water": 14400, "medicines": 30, "fuel": 540 },
  "dailyConsumption": { "food": 320, "water": 2400, "medicines": 4, "fuel": 120 },
  "isolationDays": 10
}
```

Each successful POST includes `apiVersion`, `source`, `synthetic: true` and `data`. For this request the overall rating is Critical. The response's `data.resources.food` field is

```json
{
  "available": 1300, "required": 3200, "shortage": 1900, "days": 4.0625,
  "risk": "Critical", "explanation": "59.4% of the requirement is missing."
}
```

Zero daily use returns `days: null`. Both allocation endpoints require `scenario.resource` (food, water, medicines or fuel) and `scenario.strategy` (priority, proportional or balanced). Optional `stock` overrides the selected warehouse resource, `target` defaults to 25 and null or omitted `isolationDays` retains village durations. Comparison varies only the strategy. The single-village example overrides food stock to 950 kg. It covers 50% of the 1,900 kg deficit, leaving 950 kg unmet and zero simulated stock. The stored warehouse still holds 3,400 kg. A no-demand run has null coverage.

### Validation and safety

- Requests are limited to 128 KiB of decoded JSON and 100 villages. Empty arrays are valid. IDs must be unique. IDs, names and states are 1–80 characters with no outer whitespace or control characters. Population is a whole number from 1 to 10,000,000 and the vulnerable population is a whole number from zero through the population.
- Use 0–365 whole isolation days, 0–100 whole target percentages and quantities from 0 to 1,000,000,000 with at most two decimal places. Medicine stock must be whole kits. Daily consumption may be fractional. The API rejects unknown fields, invalid overrides and out-of-range values. Offline simulations retain the earlier browser limits.
- Errors use a stable envelope such as `{"error":{"code":"NOT_FOUND","message":"Route not found."}}`. Expect 400 for invalid input, 403 for disallowed origins or preflights, 404 for unknown routes, 405 with Allow for wrong methods, 413 for oversized JSON, 415 for unsupported content types and 500 for unexpected failures. The handler omits stack traces, exception details and request data from errors and does not log requests.
- CORS restricts browser access. Direct callers can omit Origin. The API has no authentication or authorisation. Use only synthetic information and trusted endpoints. Add access controls, durable review records and fresh server-side stock checks before any operational use. Human approval is required for real dispatch, which SnowLink cannot perform.
- Keep credentials out of source control and all `VITE_` variables. Use only the existing restricted account and role. Only snapshot operations use the AWS SDK. No browser code needs AWS credentials.

### Build and package

From the root on Node.js 22.x, after `npm ci`

```powershell
npm test
npm run lint
npm run build
npm run api:build
npm run api:package
Get-FileHash backend/dist/snowlink-api.zip -Algorithm SHA256
```

`npm test` runs the earlier suites and the API and client tests. Use `npm run api:test` for the backend and client subset. Tests cover Gateway payloads, validation, preflight, browser parity, strategies, failure handling, timeout and cancellation. `npm run build` creates the static frontend in `dist/`. `api:build` type-checks and bundles the handler for Node 22. `api:package` repeats that build and writes `backend/dist/snowlink-api.zip` with fixed ZIP metadata. It reopens the archive, verifies the single root file `index.mjs` and tests the four calculation and health routes against local examples and checks both snapshot routes with the table disabled. The Node-targeted esbuild bundle includes AWS SDK v3 and rejects unresolved non-builtin imports. Dependencies are bundled. No Lambda layer, separate install, PowerShell compression or Unix zip executable is needed. The generated files are ignored by Git.

### Manual Lambda deployment

**This step updates the existing function and must be run manually.** No deployment runs during install, testing, build or packaging. Confirm the intended AWS CLI v2 session for the restricted developer, region `ap-south-1` and existing function `snowlink-api`. Keep a known-good package for rollback. Verify Node.js 22.x, x86_64, 256 MB, 10 seconds, existing role `SnowLinkLambdaExecutionRole` and [handler setting](https://docs.aws.amazon.com/lambda/latest/dg/nodejs-handler.html) **`index.handler`**. The [ZIP layout](https://docs.aws.amazon.com/lambda/latest/dg/nodejs-package.html) places the module at the archive root.

Run each command only after the preceding step succeeds. From the repository root with a verified ZIP, the [code update](https://docs.aws.amazon.com/cli/latest/reference/lambda/update-function-code.html) is

```powershell
aws lambda update-function-code --region ap-south-1 --function-name snowlink-api --zip-file fileb://backend/dist/snowlink-api.zip --query '{FunctionName:FunctionName,LastUpdateStatus:LastUpdateStatus,CodeSha256:CodeSha256}' --output json
```

If authorised, [wait for the code update](https://docs.aws.amazon.com/cli/latest/reference/lambda/wait/function-updated.html) and [invoke the existing function](https://docs.aws.amazon.com/cli/latest/reference/lambda/invoke.html) with the synthetic v2 health event.

```powershell
aws lambda wait function-updated --region ap-south-1 --function-name snowlink-api
aws lambda invoke --region ap-south-1 --function-name snowlink-api --payload fileb://backend/examples/health-event.json backend/dist/health-response.json
Get-Content -Raw backend/dist/health-response.json
```

Check for no FunctionError, a proxy `statusCode` of 200 and a JSON body containing `status: ok` and `source: aws-lambda`. Waiting requires GetFunctionConfiguration and direct testing requires InvokeFunction. If permissions are restricted, an already authorised operator must verify configuration and test the deployment. Do not broaden IAM permissions.

### API Gateway and cost controls

Follow the separate [manual HTTP API guide and verification checklist](docs/API_GATEWAY.md). Use a Lambda proxy integration with payload 2.0 in Mumbai, origin checks in Lambda, Gateway CORS off and a route that forwards preflights. Set the HTTPS invoke URL when building the frontend. A local test does not verify AWS deployment.

Offline and loopback demos make no AWS calls. A live risk assessment uses one POST and a live allocation uses two parallel POSTs. Initial views, retries and preflights may generate additional requests. Budget for Gateway requests, Lambda invocations and duration, data transfer and log ingestion and retention. Use low throttles, short log retention, usage monitoring and budget alerts where available. Do not assume credits eliminate charges. There is no need for provisioned concurrency, EC2, RDS, NAT gateways, EKS, GPU capacity or a database for these calculations.

## Code guide

React 19, TypeScript, Vite, Tailwind CSS 4 via its Vite plugin, React Router, Recharts and Lucide. The optional API client uses native fetch and AbortSignal. AWS Amplify hosts the frontend. The browser calls Amazon API Gateway, which invokes AWS Lambda. Lambda runs the same deterministic calculations and reads or writes snapshots in Amazon DynamoDB. Responses travel back through the gateway. Inventory edits and approvals remain in the browser.

| Path | Responsibility |
| --- | --- |
| `src/main.tsx`, `src/App.tsx`, `src/index.css` | Startup, lazy-loaded routes, shared typography and tokens |
| `src/pages/`, `src/components/landing/` | Landing page, keyboard-accessible product tour and seven workspace screens |
| `src/components/layout/`, `ui/` | Responsive navigation, controls, dialogs and status indicators |
| `src/components/dashboard/`, `charts/`, `inventory/` | Summary, alerts, illustration, Recharts views, reusable table and forms |
| `src/components/allocation/`, `src/components/plans/` | Scenario controls, charts, rankings, approval and saved plan review |
| `src/context/`, `src/hooks/` | Shared simulation state and active resource |
| `src/services/` | Central API client, local inventory, plans, simulation references and CSV export |
| `src/data/`, `src/types/`, `src/utils/` | Demo records, domain contracts, calculations, formatting and validation |
| `tests/`, `docs/` | Calculation and storage tests, responsive screenshots |
| `backend/src/` | Lambda entry point, local HTTP adapter, routing, validation, HTTP responses and simulation services |
| `backend/scripts/`, `backend/tests/`, `backend/examples/` | Reproducible package, HTTP and client tests, JSON fixtures |

## Design system

Shared tokens live in [src/index.css](src/index.css). Archivo Variable gives large headings a compact shape. Manrope keeps labels and tabular figures legible. Both fonts ship locally. Ivory and white separate reading and working surfaces. Violet identifies actions and lavender groups supporting details. Dark ink, forest green and a restrained citron accent connect the two views. Risk states use text alongside color. See the [design rationale and asset sources](docs/UI-V2.md#design-and-assets).

## Verification and limitations

The final verification passed lint, production build, Lambda packaging, 66 unit/contract tests, one isolated browser workflow and 38 manual browser checks across routes and viewport sizes. Live API Gateway/Lambda health, preflight, risk, allocation and comparison checks passed. The final run did not repeat the DynamoDB save/readback, and automatic deletion after expiry remains unverified. See the [full checks and release limitations](docs/UI-V2.md#verification).

Keep IDs private. Anyone with an ID can retrieve its snapshot while available. There is no authentication or tenant isolation. SnowLink has no live feeds or disaster forecasts. Decisions require human review of the data, assumptions, exclusions and fairness trade-offs.

## Design and development disclosure

Design references were [Emote Agency’s Vitalis landing page](https://dribbble.com/shots/27612754-Vitalis-Accessible-Healthcare-Landing-Page) and [Amazing UI’s finance dashboard](https://dribbble.com/shots/27696538-Fintech-Finance-Dashboard-Modern-Personal-Finance-Analytics-UI). SnowLink uses its own branding and relief planning content. OpenAI Codex assisted with design, implementation, packaging, synthetic scenarios, tests and documentation. OpenAI image generation produced the four winter illustrations. The people and scenes are fictional. The product screenshots show the running app. All recommendations use deterministic rules.
