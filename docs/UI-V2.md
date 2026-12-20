# SnowLink 2.0 implementation and verification

## Design and assets

The landing page introduces the synthetic winter-planning prototype. The workspace keeps its existing routes and workflows, with `/dashboard` as the overview. The product tour previews the app's six workspace views and links directly to the selected destination.

The interface uses local Archivo Variable and Manrope fonts. Their SIL Open Font License notices are included in `public/fonts/`. The four winter illustrations in `public/winter/` were generated for SnowLink; the people and scenes are fictional. Product-tour and report screenshots were captured from the running app with synthetic demonstration data. Service diagrams use AWS architecture icons from the [AWS Architecture Icons library](https://aws.amazon.com/architecture/icons/).

## Hosting and deep links

The React app uses browser routes. Amplify currently returns 404 for direct visits to workspace paths such as `/dashboard` and `/allocation`; those routes need to rewrite to `/index.html` with status 200. The proposed rules are in [`amplify-rewrites.json`](amplify-rewrites.json). This file documents the release change only; no Amplify or AWS hosting configuration was modified.

Before release, apply the rules through the authorized hosting workflow, then test direct loading and refresh for every workspace route. Keep the existing API Gateway, Lambda, and DynamoDB configuration unchanged.

## Verification

The final local verification completed:

| Check | Result |
| --- | --- |
| `npm run lint` | Passed |
| `npm test` | 66 passed |
| `npm run test:ui` | 1 browser workflow passed, using an isolated local API mock |
| `npm run build` | Passed |
| `npm run api:build` | Passed |
| `npm run api:package` | Passed; checked all six packaged routes offline |
| Manual browser E2E | 38 checks passed: all eight pages at 375px, 768px and 1440px; main navigation; village create/edit/delete; warehouse edit/readback; risk recalculation; Priority First and Balanced Relief; landing anchors; no console or page errors; and API-offline local fallback |
| API loading state | Passed against the local API router with a delayed response |
| Deployed API Gateway/Lambda | Health, exact-origin preflight, risk, allocation and three-strategy comparison passed; each response identified `aws-lambda` as its source |

The browser save/retrieval/export test uses the local API router and an in-memory repository. It does not contact AWS. A previous work log reported one successful synthetic Lambda/DynamoDB save and readback. The final verification did not create another persistent DynamoDB test item, so that storage round trip was not repeated. Automatic DynamoDB expiry was not verified.

## Release limitations

The public Amplify origin still serves the previous Overview at `/` and returns `Not Found` for direct visits to `/dashboard` and `/allocation`; release readiness is conditional on deploying this branch and applying and verifying the documented SPA rewrites. The live calculation routes reached API Gateway and Lambda, but DynamoDB save/readback and automatic expiry were not re-tested in the final run. Do not treat local mocks, unit tests, or package verification as proof of deployed storage behavior.

SnowLink has no authentication or tenant isolation. Simulation IDs act as retrieval capabilities and should be kept private. The product uses synthetic inputs and deterministic rules; recommendations require human review.
