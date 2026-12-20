# Saved simulations

A coordinator can preserve an allocation for seven days without changing village inventory, deducting warehouse stock or approving dispatch. The live calculation, frozen result and local approval history have separate lifecycles. A previous work log reported one synthetic save and retrieval through the deployed API. The final verification rechecked the deployed calculation routes but did not create another persistent storage record; automatic deletion and table settings were not verified. See the [SnowLink 2.0 verification](UI-V2.md#verification).

## Demonstration

1. Use only fictional data. In **Smart Allocation**, select Balanced Relief and 1,500 kg of food, then choose **Run Allocation**. The source badge describes the calculation. Changing a field alone does not apply it.
2. Select **Save Simulation**. Review the applied scenario and confirm. The server validates inputs and recalculates. Only a confirmed write produces a receipt. **DynamoDB** identifies cloud storage, **Local test storage** identifies a temporary development store. Copy the ID privately.
3. Open **Saved Simulations** in the sidebar. Use **Open** on a remembered reference, or enter the ID and choose **Open by ID** in another browser configured for the same API. No list request runs at page load.
4. Review the original metrics, village recommendations and explanations. **Export CSV** uses the saved run. Changes to live inventory do not alter these results. Neither viewing nor exporting a snapshot writes records.
5. With a blank API URL, calculations and Action Plans remain available locally. With the API down, users can retry calculations or choose the local engine. A failed snapshot save displays an error. It never becomes a local plan automatically.

## Data path

```text
Smart Allocation -> Confirm save -> POST /api/simulations
  -> Lambda validation -> existing allocate() -> conditional PutItem -> receipt
  -> this browser remembers the reference

Saved Simulations -> explicit ID lookup -> GET /api/simulations/{id}
  -> Lambda -> consistent GetItem -> expiry and schema checks
  -> saved results -> read-only review and CSV
```

The browser keeps up to 50 recent references per API base under `snowlink.simulations.v1:<base>`. Each contains an ID, timestamps, storage and calculation source, and the applied scenario. The list omits expired references and deduplicates reopened IDs. It contains no village records, result rows, approval history or warehouse inventory object. Blocked storage can prevent remembering an ID even when the write succeeded. Copy it from the receipt. Clearing site data removes browser references and other local edits. It does not revoke an ID.

## Contract

Use HTTP API payload v2 and the same origin allowlist as the existing routes. Each successful response includes `apiVersion: "1.0"`, `synthetic: true`, `source` and `data`. Responses are non-cacheable.

| Operation | Input | Success |
| --- | --- | --- |
| `POST /api/simulations` | [Example](../backend/examples/snapshot.json). The same `villages`, `warehouse` and `scenario` as simulate, plus `syntheticData: true`. | 201 with `data.id`, `createdAt`, `expiresAt`, applied `scenario`, `source` and `storage` |
| `GET /api/simulations/{id}` | Exactly 32 case-sensitive URL-safe characters from the receipt. No body. | 200 with `data.reference` and `data.run` in the [existing allocation format](../backend/examples/simulate-response.json) |

The ID is 24 bytes from Node's cryptographic random generator, encoded as unpadded base64url. The client never supplies an ID, result, expiry or approval on creation. Unknown fields, including attempted result overrides, are rejected. The 128 KiB body limit, 100-village cap, 0–365-day scenarios and existing numeric constraints still apply. Stored text is limited to synthetic place labels and identifiers. The API accepts the browser's generated village IDs. These checks and the required disclosure cannot determine whether information is fictional.

| Status | Meaning |
| --- | --- |
| 400 | Invalid ID or request, including missing synthetic confirmation |
| 403, 405, 413, 415 | Origin denied, method unsupported, size limit or unsupported media type |
| 404 | Missing, expired or incompatible record, or unknown route |
| 409 | ID collision prevented by the conditional write |
| 429 | Storage throttled. Wait before retrying. |
| 503 | Storage unavailable, including missing configuration, table access or service failure |
| 504 | Database timeout. A write may have completed even if the response was lost. |
| 500 | Unexpected internal error with no exception details |

An explicit retry may create a second record if the original acknowledgement was lost. There is no automatic retry loop, polling, scan, public listing, mutation, revocation or delete endpoint. The handler never logs the payload, ID or underlying SDK exception.

## Existing DynamoDB table

Use the on-demand `SnowLinkData` table in `ap-south-1`. The Lambda reads `SNOWLINK_TABLE_NAME` at runtime. The AWS SDK v3 [default credential chain](https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/setting-credentials-node.html) uses the execution role. No browser credentials, static keys or per-request client creation are needed. A cached DynamoDB document client uses a single SDK attempt with a six-second abort deadline within the ten-second function timeout.

| Stored attributes | Meaning |
| --- | --- |
| `id` | String partition key, opaque access capability |
| `entityType`, `schemaVersion`, `syntheticData` | `Simulation`, numeric 1, true |
| `createdAt`, `expiresAt` | ISO UTC creation time and numeric Unix seconds seven days later |
| `resourceType`, `allocationStrategy`, `warehouseStock`, `isolationScenario` | Resource, strategy, effective stock, override in days or null |
| `validatedScenarioInputs` | Validated synthetic villages, warehouse and resolved scenario |
| `allocationResults` | Ordered result rows referencing village indexes to avoid duplicating records |
| `summaryMetrics` | Original scenario, shortfalls, amounts, coverage, counts and remaining stock |

The repository uses [conditional PutItem](https://docs.aws.amazon.com/amazondynamodb/latest/APIReference/API_PutItem.html) with `attribute_not_exists(id)` and [GetItem](https://docs.aws.amazon.com/amazondynamodb/latest/APIReference/API_GetItem.html) with `ConsistentRead: true` for immediate retrieval. A conservative 300 KiB UTF-8 JSON budget leaves space below the [400 KB DynamoDB item limit](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Constraints.html). Stored results are reconstructed from their original rows and inputs, independent of subsequent inventory or scoring changes.

## Local verification without AWS

From the project root use Node 22.x and run `npm ci`. In a first PowerShell terminal run

```powershell
$env:SNOWLINK_LOCAL_SNAPSHOTS = 'memory'
npm run api:dev
```

In another terminal run

```powershell
$env:VITE_API_BASE_URL = 'http://127.0.0.1:8787'
npm run dev
```

Use the usual localhost or 127.0.0.1 port 5173. The loopback API never selects DynamoDB. Its opt-in memory repository holds at most 100 unexpired records and clears on restart. Without this flag snapshot requests return 503 locally. Lambda never falls back to memory.

Run `npm test` for unit, contract, fake SDK, history and regression tests. `npm run test:ui` uses a local Chrome installation and an isolated browser with mocked HTTP traffic. For Edge set `$env:SNOWLINK_BROWSER = 'msedge'`. The suite exercises pending states, a rejected save, retry, copy, ID lookup, mobile width and CSV download. Run `npm run lint`, `npm run build` and `npm run api:package` before deployment. The Node 22 bundle includes both DynamoDB SDK packages. The packaging test saves nothing.

## Operator checklist and manual deployment

No infrastructure changes are part of the build. Before deployment an authorised operator should confirm the following in Mumbai.

- The existing Lambda `snowlink-api` runs Node.js 22.x, x86_64, 256 MB, 10 seconds, handler `index.handler`. Keep other configuration intact. Set or verify `SNOWLINK_TABLE_NAME=SnowLinkData` and exact `ALLOWED_ORIGINS` including the frontend scheme and port.
- Verify `SnowLinkLambdaExecutionRole` already permits **only** `dynamodb:GetItem` and `dynamodb:PutItem` for DynamoDB on `arn:aws:dynamodb:ap-south-1:<account-id>:table/SnowLinkData`. No Scan, Query, UpdateItem, DeleteItem, table creation or TTL-management permission is required by the function.
- Under the existing table's time-to-live settings, verify or enable [TTL on the exact attribute expiresAt](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/TTL.html). TTL removal is asynchronous and may take days. The application rejects expired IDs immediately even if TTL is disabled. Without TTL the expired records remain stored.
- In `snowlink-http-api`, a forwarding `$default` route needs no new routes. Otherwise add the two explicit methods and paths above to the existing v2 Lambda integration, forward preflights, deploy the stage and check scoped invoke access. Keep Gateway CORS disabled when Lambda handles it. See [Gateway instructions](API_GATEWAY.md). Check log formats for sensitive raw paths before using the service.

**Only after approval**, with an authenticated, authorised AWS CLI v2 session in the intended account, retain the previous ZIP for rollback and run the [manual code update](https://docs.aws.amazon.com/cli/latest/reference/lambda/update-function-code.html) from the repository root.

```powershell
npm run api:package
if ($LASTEXITCODE -ne 0) { throw 'Packaging failed' }
aws lambda update-function-code --region ap-south-1 --function-name snowlink-api --zip-file fileb://backend/dist/snowlink-api.zip --query '{Name:FunctionName,Status:LastUpdateStatus,Hash:CodeSha256}' --output json
if ($LASTEXITCODE -ne 0) { throw 'Code update failed' }
aws lambda wait function-updated --region ap-south-1 --function-name snowlink-api
```

The waiter needs GetFunctionConfiguration permission. Have an already authorised operator confirm success if the developer cannot run it. Stop on any error.

### PowerShell smoke test after deployment

This creates **one** synthetic item in the table. Do not run until approved and deployed. To exercise only the local memory server, substitute `http://127.0.0.1:8787` and expect `memory` and `local-api`. Avoid verbose HTTP output or saving transcripts with identifiers.

```powershell
$base = 'https://ega584rh8i.execute-api.ap-south-1.amazonaws.com'
$created = Invoke-RestMethod -DisableKeepAlive -Method Post -Uri "$base/api/simulations" -ContentType 'application/json' -InFile backend/examples/snapshot.json -ErrorAction Stop
$id = $created.data.id
if ($id -cnotmatch '^[A-Za-z0-9_-]{32}$' -or $created.source -ne 'aws-lambda' -or $created.data.storage -ne 'dynamodb') { throw 'Unconfirmed cloud write' }
$opened = Invoke-RestMethod -DisableKeepAlive -Method Get -Uri "$base/api/simulations/$id" -ErrorAction Stop
if ($opened.data.reference.id -cne $id -or $opened.data.run.allocated -ne 950 -or $opened.data.run.remaining -ne 950) { throw 'Snapshot round trip failed' }
$opened.data.run | Select-Object allocated,remaining,warehouseLeft,coverage
```

Expect 950 kg allocated, 950 kg remaining demand, zero stock left and 50% coverage. Verify the browser flow using `$env:VITE_API_BASE_URL = $base` before starting Vite or building. Test the allowed frontend origin and verify both the Lambda source and DynamoDB receipt. Never report cloud persistence verified based on mocks or packaging alone.

## Security and cost limits

This public demo has no user identity or tenant boundary. Anyone who obtains an ID can retrieve its synthetic data until expiry. Treat IDs as secrets. They are stored in browser storage and appear in the GET request path. Do not include raw paths, request bodies or identifiers in access logs, analytics, screenshots or error reports. Keep the browser origin trusted and use HTTPS. CORS cannot protect against direct clients. Only submit fictional village records. Never include real people, victim information, contact details or credentials.

Every confirmed save is one conditional write and each explicit lookup is one strongly consistent read. On-demand costs vary with item size, including unsuccessful conditional writes, and public calls can be abused. Retain low route throttles, monitor usage and budget alerts, minimise log retention and restrict the demo exposure. Before production, add authentication, server-enforced tenant isolation and ownership checks, quotas, revocation, idempotency for retries and audited approval workflows.
