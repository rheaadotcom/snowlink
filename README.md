# SnowLink

**Deliver Before Disaster** · WeMakeDevs × AWS Winter Hacks 2026

SnowLink is a browser-based planning simulator for relief coordinators. When winter road closures could isolate several villages, coordinators need to compare local supplies with expected use and see where central stock may fall short. The simulator compares three ways to share limited warehouse stock and lets coordinators review the consequences before saving a proposal.

[Desktop dashboard](docs/overview-1440.png) · [Full overview](docs/overview-full.png) · [Laptop](docs/overview-1366.png) · [Tablet](docs/overview-768.png) · [Mobile](docs/overview-390.png)

[Smart Allocation](docs/allocation-1440.png) · [Laptop](docs/allocation-1366.png) · [Tablet](docs/allocation-768.png) · [Mobile](docs/allocation-390.png) · [Priority explanation](docs/allocation-explanation.png) · [Action Plans](docs/action-plans.png)

## Run locally

Use Node.js 22.13+ on the 22.x line or a current Node 24 LTS release, with npm. The development environment used Node 22.23.2.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. No account, AWS configuration or API key is required. Manrope and the artwork are bundled locally. Use `npm run build` for a type-checked production bundle in `dist/`, then `npm run preview` to serve it locally. A future static host must rewrite client routes to `index.html`.

```sh
npm test
npm run lint
npm run build
```

The test command runs Node's built-in test runner with TypeScript stripping. It checks risk boundaries, scenario overrides, units, coverage, prioritisation, input validation, CSV escaping, approvals and storage recovery. A fixed seed exercises conservation and determinism across 300 allocation runs.

## Explore the simulation

| Page | What to try |
| --- | --- |
| Overview | Compare village stock and isolation demand. Change resource to update both charts, the allocation preview, village priorities and alerts. The summary cards keep their food and overall-risk scope. |
| Village Inventory | Edit warehouse stock or create, inspect, edit and delete villages. Search, filter and sort the table. Review resource quantities and daily use for the whole village. |
| Risk Assessment | Select a village, change isolation days and recalculate. Reset restores the saved value. To persist an isolation change, edit the village in Inventory. |
| Smart Allocation | Run and compare three distribution strategies, inspect individual scores and export a scenario. Expand Stored Warehouse Coverage for the original all-resource view. |
| Action Plans | Save, approve or revisit a simulation plan. Expand All Resource Shortages for the preliminary cross-resource review. |
| Settings | Check the assumptions and confirm a reset to restore all five demo villages and warehouse stock. |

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

## AWS integration boundary

The pure functions `allocate(villages, scenario, policy)` and `compareStrategies(villages, scenario, policy)` in `src/utils/allocation.ts` have no browser, storage, clock or React dependencies. They return JSON-compatible data. The browser provider owns scenario state and calls the engine. Plan persistence and CSV downloads are separate services. A future Lambda handler can validate incoming village records, resource, constraints and policy, then call the same functions and return their results via API Gateway. Recheck stock versions server-side before accepting approvals. No AWS resources are provisioned.

## Code guide

React 19, TypeScript, Vite, Tailwind CSS 4 via its Vite plugin, React Router, Recharts, Lucide and Manrope. Axios is installed for future HTTP integration. The simulator makes no backend calls.

| Path | Responsibility |
| --- | --- |
| `src/main.tsx`, `src/App.tsx`, `src/index.css` | Startup, lazy-loaded routes, shared typography and tokens |
| `src/pages/` | Six application screens |
| `src/components/layout/`, `ui/` | Responsive navigation, controls, dialogs and status indicators |
| `src/components/dashboard/`, `charts/`, `inventory/` | Summary, alerts, illustration, Recharts views, reusable table and forms |
| `src/components/allocation/`, `src/components/plans/` | Scenario controls, charts, rankings, approval and saved plan review |
| `src/context/`, `src/hooks/` | Shared simulation state and active resource |
| `src/services/` | Local inventory, plan snapshots and CSV export |
| `src/data/`, `src/types/`, `src/utils/` | Demo records, domain contracts, calculations, formatting and validation |
| `tests/`, `docs/` | Calculation and storage tests, responsive screenshots |
| `backend/`, `data/` | Reserved for later server-side work and data preparation |

## Roadmap and limitations

1. **Phase 2 implemented** — Review the prototype policy, fairness trade-offs, rounding and exclusions with coordinators before considering operational use.
2. **Phase 3** — Introduce an asynchronous adapter for API Gateway and Lambda behind the provider. Define request validation, authentication, failure handling and access controls before using sensitive data.
3. **Phase 4** — Persist versioned records in DynamoDB and handle concurrent edits.
4. **Phase 5** — Develop explainable intervention plans with human approval. Evaluate Amazon Bedrock only if useful for explanations.
5. **Phase 6** — Test deployment through Amplify, review accessibility and performance, and prepare the final submission.

SnowLink has no cloud deployment, authentication, advanced optimisation, live feeds, maps, real-time alerts or generated AI recommendations.

## Design and development disclosure

The layout takes inspiration from [Amazing UI’s finance dashboard on Dribbble](https://dribbble.com/shots/27696538-Fintech-Finance-Dashboard-Modern-Personal-Finance-Analytics-UI). SnowLink uses its own branding and humanitarian logistics content. OpenAI Codex assisted with the design, implementation, synthetic scenarios, artwork, tests and documentation. Review the assumptions with domain experts before considering operational use.
