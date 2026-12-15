---
user-invocable: false
name: api-insights
description: "Proves that an API on the UnifyApps API Platform (the API Manager screen) works for a real caller, and answers questions about API traffic from Insights. Covers calling an API or endpoint with call_api and following its trace id to the call log and the automation run; call counts, failures, latency and status codes by API, API Group, client or time; why a call refused at sign-in (401) or matching no path (404, 405) never shows in Insights; what success, failure and a 429 policy violation mean; and the Settings screen: trace headers, telemetry metrics and logging switches. Load it to test an endpoint, find out why calls fail or are slow, find one call, or change API settings. There is no tool for the call list or for one call's headers and bodies, so say so rather than reaching for the platform another way."
---

## What Insights and Settings are

**Insights** is where the API Platform records its calls. Every call that gets
past sign-in writes one row. The row holds when the call came, its status and
how long it took. It names the API, API Group and client, and keeps the trace
id, the headers and the bodies. The Insights tab of the API Manager screen
shows totals, charts and a call list called "Run History".

**Settings** is the tab for two lists that reach every API in a workspace:
trace headers ("Traceability") and telemetry metrics ("Open Telemetry
Metrics"). The same two lists also exist once for the whole tenant. An API
Group can hold its own of both. An API Group and each API also hold three
logging switches for the automation runs their calls start.

There is no "try it" button anywhere in the API Platform. So this skill also
owns the proof that a change works for a real caller: a real call, then what
Insights and the automation run recorded about it.

What one call row holds, what every status means, what each Insights tile
shows, and every settings field are in
[references/insights-fields.md](references/insights-fields.md).

## The api-gateway MCP server

Every tool here is an MCP tool on the `api-gateway` server, bridged to the
signed-in tenant. Call them like any other MCP tool. There is no CLI.
**Every call takes `host`.** It is the signed-in tenant's `https://` origin, with
no path. A call without it goes nowhere.

**Insights is read with `get_api_insights`**: totals, status codes, the
slowest APIs and the busiest clients over a time window. No tool lists single
calls (the screen's "Run History") or reads one call's headers and bodies, so
prove one call with `call_api`'s answer and the `runId` it returns. Do not
reach for the platform another way — an API Platform write outside these tools
has none of the guards they carry.

## Proving an API works, in order

The order matters because each step reads what the step before gave back. The
HTTP answer comes first, and for a call refused at sign-in it is the only
proof. The Insights row comes seconds later. The automation run is the only
place where a Callable or Webhook API's real work shows.

1. **Read the API before you call it.** `get_api` with `apiId` gives the URL, the methods, the backing, the contract and the policies. The contract names the path, query and header parameters and the request schema. `get_api_group` with `groupId` gives the group's policies and logging switches. Build the call from the contract, not from a guess.
2. **Make sure your change is what will run.** An API runs the deployed automation, not a saved draft *(unverified)*. An API that pins `automationVersion` keeps that version after a new deploy; see `api-groups`. Deploy first.
3. **Pick test data.** `call_api` runs the backing for real. Records get written and messages get sent. With retry on, one call can run the backing more than once. When the call would change anything that is not test data, confirm first; with nobody to ask, report `needs_confirmation`.
4. **Call it.** `call_api` with `apiId`, `method`, and the `pathParams`, `query`, `headers` and `body` the contract asks for. Leave out `profileId` to call as a short-lived test caller: an Auth Token access profile limited to this one API, made for the call and deleted after it. To run a real access profile's policies on that call, pass its id as `copyPoliciesFrom`; see `api-policies`. Give the `profileId` of an OAuth2 access profile to call as that client. Any other `profileId` is refused, because its key cannot be read back; see `api-access`.
5. **Read the answer.** Keep the status, the body, `traceId` and `runId`. A 401 at sign-in or a 404 for a path that matches nothing ends the proof here, because no row will ever come. A 405 for a wrong method may leave no row either. `call_api` already tries a first 401 from its new test caller once more, so a 401 it returns is real. The call comes from the tool server's address with no `Origin` header. An IP allow list, or a CORS policy that needs an origin, refuses it with 403, and the answer says which.
6. **See the call counted.** `get_api_insights` with `operation` `summary`, the API's id as `endpointId`, and a `since` and `until` a few minutes around the call. `calls` should have grown by your call, and a failure shows in `failures` or `policyViolations`. A call takes some seconds to be counted *(unverified)*: read again a few times before you say it is missing. To see your call's status among the others, use `operation` `status_codes` with the same inputs.
7. **Follow the run.** For a Callable or Webhook API, the automation run shows the real work. Insights does not give the run id, so keep `runId` from `call_api`. An agent that also has the tools of the `automation-code` server reads the run with `inspect_workflow_run`: the `runId` from step 5, the backing automation's id as `workflowId`, and `runType` `workflow` *(unverified)*. See `automation-run-debugging` for how to read a run. An agent without those tools gives the `runId` to the person. A Webhook API answers 200 before its automation runs, so for it the run is the proof.
8. **Say what was proven and what was not.** Give the status, `traceId`, `runId`, and what the counts and the run showed. A call with no `profileId` proves the API, its API Group and their policies, plus an access profile's policies when you passed `copyPoliciesFrom`. It does not prove a real client's key. Say so.

## Answering a question about traffic, in order

The order matters because every answer depends on the time range and the ids
you pick first. A number for the wrong range or the wrong API is worse than no
number.

1. **Fix the time range.** `get_api_insights` takes `since` and `until` in epoch milliseconds, `until` left out of the range. Left out, the window is the last 24 hours. The screen's default is the last 7 days, today included, so when the person gives no range, pick one that fits the question and say which one.
2. **Turn a name into an id.** `get_api_insights` narrows to one API with `endpointId`. Find it with `list_apis`; names repeat, so check the path as well. It cannot narrow to an API Group or a client: read the `clients` rows, or every API of the group one at a time.
3. **Pick the operation.**

   | The question | `operation` and inputs |
   |---|---|
   | How many calls, how many failed, how fast | `summary` |
   | Which status codes came back | `status_codes` |
   | Which APIs are slowest | `slowest`, with `limit` |
   | Which clients call most, or which client caused a rise in 4xx or 5xx | `clients`, with `limit`, and `statusClass` `4xx` or `5xx` |
   | Is it better or worse than before | the same operation twice, for this window and the same length just before |

   `slowest` and `clients` answer at most `limit` rows (50 unless you pass up to 100). `truncated` means more rows exist than were shown.
4. **Say what the numbers mean.** `successes` is any status from 200 to 399, redirects included. `failures` is every status of 400 or more except 429. `policyViolations` is 429 only. `errorRate` is `failures` divided by `calls`. `avgMs` and `slowestMs` are the whole call, as the API Platform saw it. They count every call, 4xx included, while the screen's time tiles leave 4xx out, so they can differ from the screen.
5. **Say what the numbers leave out.** Calls refused at sign-in, and calls to API Groups the signed-in person cannot view.

## Insights sees only calls that got past sign-in

A call is written to Insights only after sign-in accepts it. These never reach
it:

- a 401 because the key or token was missing or wrong;
- a 401 because the caller's access profile is switched off, or leaves out the API Group or the API;
- a 404 because no API Group or API matches the path;
- a 405 because the path matched and no API there takes the method.

For these, the HTTP answer the caller got is the only proof. When a client says
its calls fail and Insights shows nothing, ask which status it got. It is most
likely one of these. A call refused after sign-in does leave a row. That covers
a switched-off API, a blocked IP, any policy (a JWT Validation policy's 401
included) and the backing.

Insights also never says which policy refused a call. Read the answer's body,
then `get_api` with `apiId` and the caller's `profileId`, which lists the
policies that call ran, in run order; see `api-policies`.

## Settings add up across two levels

- **Trace headers** name request headers. When a call carries one, its value is handed to the automation run, with several values joined by commas. The settings list (`traceHeaders` on `save_api_settings`) and the API Group list (`traceHeaders` on `save_api_group`) are used together.
- **Telemetry metrics** are published for every call. An API Group's metrics are published first, then those in Settings, and both are published. Each metric has a `name`, a `metricType`, a `publishIf` choice, optional `tags` and, for the two timer types, optional `buckets`. `describe_api_fields` with `kind` `telemetry_metric` lists the metric types, and with `metricType` the `publishIf` choices of that type.
- **Logging switches** turn run, step and variable logging on or off. They sit on the API Group (`logging` on `save_api_group`) and on the API (`logging` on `save_api`). All are on unless someone turned one off. Off at either level means off for that call. The Insights row is still written.
- **One test call can keep its run log** while logging is off. Send the headers `X-UA-Enable-Run-Logging` and `X-UA-Enable-Node-Level-Logging`, both `true`, in the `headers` of `call_api`.
- **Settings are kept once for the whole tenant and once for each workspace.** `workspaceId` picks a workspace; leave it out for the tenant-wide record. Which of the two a call uses when both exist has not been checked *(unverified)*.
- **Settings may never have been saved.** Then `get_api_settings` answers `neverSaved`, and the first save makes them.

## The tools

Every call takes `host` as well as the inputs named below.

### Reading

- **`get_api_insights`** — counts and times for a time window, from the same rows the Insights tab charts. Takes `operation` (`summary`, `status_codes`, `slowest` or `clients`), `since`, `until`, `endpointId`, `statusClass` (`4xx` or `5xx`) and `limit`. `summary` answers `calls`, `successes`, `failures`, `policyViolations`, `errorRate`, `avgMs` and `slowestMs`; `status_codes` one row per status code with its calls and slowest time; `slowest` one row per API with its calls, successes, failures, average and slowest time; `clients` the same per client id. It never returns a request or a response.
- **`get_api_settings`** — the trace headers and telemetry metrics in Settings. Takes `workspaceId`; leave it out for the tenant-wide record. For one API Group's settings and logging switches, read `get_api_group`; see `api-groups`.
- **`describe_api_fields`** — with `kind` `telemetry_metric`, the metric types. With `metricType` as well, the `publishIf` choices of that type.

### Writing

- **`save_api_settings`** — change the trace headers or telemetry metrics in Settings. Takes `workspaceId` (leave it out for the tenant-wide record), `traceHeaders` and `telemetry`. `telemetry` holds `enabled` and `metrics`; each metric holds `name`, `metricType`, `publishIf`, and optional `tags` (each a `key` and a `value`) and `buckets`. It checks the name, the `publishIf` choice for the type, and that `buckets` go on timer types only. It merges onto what is stored, so saving trace headers keeps the metrics. It changes every API in its reach at once, so read `get_api_settings` first and report the stored settings it answers with.
- **`save_api_group`** and **`save_api`** — owned by `api-groups`. Their `logging` input sets the logging switches. `save_api_group` also takes `traceHeaders` and `telemetry` for one API Group.

### Testing

- **`call_api`** — call an API the way an outside caller would. **It runs the backing for real.** When the call would change anything that is not test data, confirm first; with nobody to ask, report `needs_confirmation`. Takes `apiId`, `method`, `pathParams`, `query`, `headers`, `body`, `profileId` and `copyPoliciesFrom`. Returns the status, the response headers, the body (cut short when long), `traceId`, `runId`, `cacheHit` and the time taken.
  - With no `profileId`, it calls as a short-lived test caller that it deletes afterwards. It tries a first 401 from that new caller once more, after a few seconds.
  - `copyPoliciesFrom` gives the test caller the policies of the access profile it names. Rate limits then count on the test caller.
  - With an OAuth2 access profile's `profileId`, it gets a token for that access profile and changes nothing on it. It refuses any other `profileId`.
  - The call comes from the tool server's address and sends no `Origin` unless `headers` holds one.

## Traps that answer 200 and do the wrong thing

- A count of zero does not mean nobody called. Calls refused at sign-in leave no row.
- A call is counted a few seconds after it is made. A read right after the call can miss it. Read again before you call it missing.
- A 200 from `call_api` with no `profileId` does not prove that a real client can call. The client's key was never used, and its access profile's policies ran only if you passed `copyPoliciesFrom`.
- A `call_api` answer with `cacheHit` true came from the response cache. The backing did not run, so the call proves nothing about a change.
- An API with a fallback response answers with it when the backing fails, and its status can be 200. No tool reads the backing's own status; the automation run of a Callable or Webhook API shows it.
- A success count includes redirects. A 302 where you expected a 200 is still a success.
- `policyViolations` counts 429s only: rate limits and quotas. A call refused by any other policy (400, 401, 403, 408, 409) is counted in `failures`, so no count says how many calls policies refused.
- Totals cover only API Groups the signed-in person can view.
- With a logging switch off on the API Group or the API, the automation run keeps less or no log. A thin run is not a failed run: the Insights row is still written.
- A trace header or metric set on an API Group adds to those in Settings. It does not replace them. To stop one for a group, remove it where it was set.
- A `traceHeaders` or `telemetry` metrics list you send replaces the stored list. To add one trace header, send the ones already there as well. See `api-groups` for how every save works.

## What no tool does

The api-gateway MCP server has no tool for these. When one is asked for, say
plainly that it is not available here and point at the API Manager screen. Do
not improvise a workaround through another surface.

- **See calls refused at sign-in (401) or that matched no path (404).** They never reach Insights, and the screen does not show them either. The HTTP answer the caller got is the only proof.
- **Export Insights data, or change how long it is kept.**
- **Call an API as a real client whose access profile is not OAuth2.** `call_api` uses a test caller instead. The key itself is proven by the caller's first real call. Ask the person to call from that client with an `x-ua-trace-id` header of their own (letters, digits, `-`, `_` and `.` only), then find it in the screen's "Run History". With nobody to ask, say the real client could not be proven.
- **Give percentiles such as p95.** `get_api_insights` gives the average and the slowest call only, and Insights has no percentile anywhere.
- **List single calls, or read one call's headers and bodies.** The screen's "Run History" shows them.
- **Split traffic by time, or by API Group.** Read two windows, or one API at a time.

## What has been checked, and what has not

**The `api-gateway` server serves every tool in `## The tools`.** Neither job
above has been carried out end to end with `get_api_insights`.

**Checked against the platform's behaviour:** which calls leave a row, how
success, failure and policy violation are counted, the order a call is checked
in, how the two settings levels combine, the logging switches, the two headers
that keep one call's run log, the Insights screen's queries, tiles and charts,
the three metric types, and a settings read. A settings save has not been
checked.

**Not checked:** how long a call takes to be counted; which settings record a
call uses when both exist; and the run type an API call's run needs. Each of these is
marked *(unverified)* where it is used.
