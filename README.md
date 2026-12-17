# SnowLink

**Deliver Before Disaster** · WeMakeDevs × AWS Winter Hacks 2026

SnowLink is a browser-based planning simulator for relief coordinators. When winter road closures could isolate several villages, coordinators need to compare local supplies with expected use and see where central stock may fall short. Phase 1 makes those gaps visible before anyone approves a delivery.

[Desktop dashboard](docs/overview-1440.png) · [Full overview](docs/overview-full.png) · [Laptop](docs/overview-1366.png) · [Tablet](docs/overview-768.png) · [Mobile](docs/overview-390.png)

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

The test command runs Node's built-in test runner with TypeScript stripping. It checks risk boundaries, scenario overrides, units, coverage, prioritisation, input validation and storage recovery.

## Explore the simulation

| Page | What to try |
| --- | --- |
| Overview | Compare village stock and isolation demand. Change resource to update both charts, the allocation preview, village priorities and alerts. The summary cards keep their food and overall-risk scope. |
| Village Inventory | Edit warehouse stock or create, inspect, edit and delete villages. Search, filter and sort the table. Review resource quantities and daily use for the whole village. |
| Risk Assessment | Select a village, change isolation days and recalculate. Reset restores the saved value. To persist an isolation change, edit the village in Inventory. |
| Smart Allocation | Inspect total requirements, stock, potential coverage and unmet demand separately for each resource. Select a resource for the priority ranking. |
| Action Plans | Review preliminary shortage quantities and the figures behind them. No deliveries are approved or dispatched here. |
| Settings | Check the assumptions and confirm a reset to restore all five demo villages and warehouse stock. |

**All figures are synthetic.** Mana and Harsil in Uttarakhand and Chitkul, Nako and Komic in Himachal Pradesh are real place names. Their sample populations, vulnerable populations, supplies, daily consumption and isolation periods are fictional. The warehouse is fictional too. These scenarios do not describe current conditions.

Edits stay in this browser's local storage under `snowlink.simulation.v1`. Reloading preserves edits on the same origin, including an intentionally empty village list. Unreadable or invalid data falls back to the demo with a warning. Failed writes keep the current session usable and display a warning. Clearing site data, switching browser profiles or changing host or port affects what is available. There is no multi-user sync or backup. Use synthetic data only.

## Calculation assumptions

Every resource is calculated separately. Food uses kilograms, drinking water and heating fuel each use their own litres, and medicines use standard kits. Available kits are whole units. A fractional daily rate can produce fractional kit demand for planning. No kit rounding for dispatch occurs. The model assumes constant daily consumption, no resupply during isolation and no transfers of village surpluses.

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

Overall risk uses the worst resource rating. The resource table and ranking use the selected resource. Action plans rank villages by the largest missing share across resources. Ties use village name. Population and vulnerability are informational in Phase 1. The model does not derive consumption from population or predict snowfall, road closures or actual isolation.

## Code guide

React 19, TypeScript, Vite, Tailwind CSS 4 via its Vite plugin, React Router, Recharts, Lucide and Manrope. Axios is installed for future HTTP integration. Phase 1 makes no backend calls.

| Path | Responsibility |
| --- | --- |
| `src/main.tsx`, `src/App.tsx`, `src/index.css` | Startup, lazy-loaded routes, shared typography and tokens |
| `src/pages/` | Six application screens |
| `src/components/layout/`, `ui/` | Responsive navigation, controls, dialogs and status indicators |
| `src/components/dashboard/`, `charts/`, `inventory/` | Summary, alerts, illustration, Recharts views, reusable table and forms |
| `src/context/`, `src/hooks/` | Shared simulation state and active resource |
| `src/services/simulation.ts` | Local data adapter, validation on load and storage warnings |
| `src/data/`, `src/types/`, `src/utils/` | Demo records, domain contracts, calculations, formatting and validation |
| `tests/`, `docs/` | Calculation and storage tests, responsive screenshots |
| `backend/`, `data/` | Reserved for later server-side work and data preparation |

## Roadmap and limitations

1. **Phase 2** — Agree on allocation objectives with coordinators. Test fairness, vulnerability weighting, kit indivisibility, scarce stock and deterministic ties. Require an explanation for every proposed quantity.
2. **Phase 3** — Introduce an asynchronous adapter for API Gateway and Lambda behind the provider. Define request validation, authentication, failure handling and access controls before using sensitive data.
3. **Phase 4** — Persist versioned records in DynamoDB and handle concurrent edits.
4. **Phase 5** — Develop explainable intervention plans with human approval. Evaluate Amazon Bedrock only if useful for explanations.
5. **Phase 6** — Test deployment through Amplify, review accessibility and performance, and prepare the final submission.

Phase 1 has no cloud deployment, authentication, advanced optimisation, live feeds, maps, real-time alerts or generated AI recommendations.

## Design and development disclosure

The layout takes inspiration from [Amazing UI’s finance dashboard on Dribbble](https://dribbble.com/shots/27696538-Fintech-Finance-Dashboard-Modern-Personal-Finance-Analytics-UI). SnowLink uses its own branding and humanitarian logistics content. OpenAI Codex assisted with the design, implementation, synthetic scenarios, artwork, tests and documentation. Review the assumptions with domain experts before considering operational use.
