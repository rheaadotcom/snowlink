# SnowLink HTTP API setup

For the existing `snowlink-http-api` in Mumbai, keep the working integration. Review the new routes in step 2 and follow the [Phase 4 checklist and manual smoke test](SIMULATIONS.md). Do not create a second API. The creation steps below apply only to a fresh setup.

These are manual steps for an authorised operator after the existing Lambda has passed a direct invocation test. No gateway, permissions or AWS resources are created by the build. Use only synthetic data.

## 1. Check the Lambda in Mumbai

- Select the intended account and `ap-south-1`. Confirm `snowlink-api`, Node.js 22.x, x86_64, 256 MB, 10 seconds, `index.handler` and the existing `SnowLinkLambdaExecutionRole`. Follow the [package and upload steps](../README.md#manual-lambda-deployment) if necessary.
- Set the Lambda runtime variable `ALLOWED_ORIGINS` to the exact trusted browser origins. For a temporary local demo, use `http://localhost:5173,http://127.0.0.1:5173`. For a hosted demo, use only your actual HTTPS frontend origin. Include non-default ports. Omit paths, wildcards and trailing slashes. Preserve other variables. Requests with an Origin header are denied by default.
- Use an already authorised operator for configuration. A restricted code updater may lack permission to create an HTTP API or configure invocation. Stop if access is denied. Do not change user or execution-role permissions, create keys or use root.

## 2. Configure the integration and routing

1. In API Gateway in the same region, choose **Create API** and **HTTP API**. Choose an integration with the existing Lambda `snowlink-api` and name the API `snowlink-http-api` or use your team's chosen name.
2. Select the [Lambda proxy integration with payload format 2.0](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-develop-integrations-lambda.html). Preserve the method, raw path, headers and body. The handler reads `requestContext.http.method` and `rawPath`.
3. Use one **`$default` route** pointing to the function. Remove any unintended routes offered by the wizard. SnowLink recognises `GET /health`, `POST /api/risk/analyze`, `POST /api/allocation/simulate`, `POST /api/allocation/compare`, `POST /api/simulations` and `GET /api/simulations/{id}`. This route also forwards preflight OPTIONS, unknown paths and wrong methods so the handler can return its own JSON errors. If using six explicit routes instead, also route `OPTIONS /{proxy+}` to the same integration. Unmatched requests can then return Gateway errors before reaching Lambda.
4. Leave **API Gateway CORS disabled**. [Gateway CORS overrides backend CORS headers](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-cors.html). The Lambda checks the exact origin, method and requested headers and accepts only Content-Type for cross-origin requests. It does not send credentialed CORS headers.
5. Review the [Lambda resource-based invocation permission](https://docs.aws.amazon.com/lambda/latest/dg/services-apigateway.html) with the authorised operator before creating the integration. The console can add it. Limit the service principal to API Gateway and the source ARN to this API in this account and region, with the intended stage and routes. No new execution role is needed.
6. Use a **`$default` stage** with auto-deploy for the demo or deploy to a named stage and include the stage in the base URL. The route and stage are separate settings. Apply low [stage or route throttles](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-throttling.html) to fit the demo traffic. Allow for two parallel POSTs plus preflight requests on allocation. Avoid body, raw path, snapshot ID and header logging and enable only necessary, short-retention diagnostics.

This client has no authentication flow. An unauthenticated invoke URL is public, even with restricted CORS. Use it only for a controlled synthetic demo. Restrict access appropriately before real use. Throttling is best effort and does not cap spend. Disable or remove the demo endpoint when finished through the account's approved process.

## 3. Verify the deployed API

Copy the HTTPS invoke URL without a trailing slash. Run these PowerShell commands from the repository root **only after manual deployment**. Replace the placeholder and use an origin on the allowlist.

```powershell
$base = 'https://YOUR_API_ID.execute-api.ap-south-1.amazonaws.com'
$origin = 'http://localhost:5173'
$headers = @{ Origin = $origin }
Invoke-RestMethod -Uri "$base/health" -Headers $headers
$preflight = @{ Origin = $origin; 'Access-Control-Request-Method' = 'POST'; 'Access-Control-Request-Headers' = 'content-type' }
Invoke-WebRequest -UseBasicParsing -Method Options -Uri "$base/api/risk/analyze" -Headers $preflight
Invoke-RestMethod -Method Post -Uri "$base/api/risk/analyze" -Headers $headers -ContentType 'application/json' -InFile backend/examples/risk.json
Invoke-RestMethod -Method Post -Uri "$base/api/allocation/simulate" -Headers $headers -ContentType 'application/json' -InFile backend/examples/allocation.json
Invoke-RestMethod -Method Post -Uri "$base/api/allocation/compare" -Headers $headers -ContentType 'application/json' -InFile backend/examples/allocation.json
```

Check health for `app = SnowLink`, `status = ok`, version `1.0`, a fresh timestamp and `source = aws-lambda`. Expect OPTIONS 204 with the exact origin. Compare each POST's `data` with the [local response samples](../backend/examples/). The source should now be `aws-lambda`. Verify a disallowed Origin returns 403 without an allow-origin header. With the default route, check a missing route returns 404 and GET on a POST route returns 405.

Set `$env:VITE_API_BASE_URL = $base` and start `npm run dev` in the same shell, or rebuild a static frontend with this variable. Open the allowed origin. Run Risk Assessment and Smart Allocation, verify the network requests and AWS source label, then test Retry and Use local engine with the API unreachable. Only report AWS integration as verified after these live checks pass.

If the browser blocks a request, compare its exact Origin with the allowlist and check the OPTIONS route. For a 404 check the stage prefix. For integration errors check invocation permission, payload version and handler path. Avoid printing payloads, credentials or full request headers when troubleshooting.
