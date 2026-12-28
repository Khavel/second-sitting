# From an empty tab to the first pickup

[Run the hosted desk](https://main.d1y5r7za0sxewu.amplifyapp.com/#register) · [Watch the interruption](https://youtu.be/iTdG4DAD9BY?t=104) · [Protocol](Protocol.md) · [Observed results](results.csv) · [Workbook instructions](sheet-notes.md)

**The prepared workbook took fewer browser actions.** Six fresh GPT-6.3 Astra operators opened blank tabs in connected Chrome. Three imported a synthetic register into the deployed app. Three different operators imported the same registers into a prepared workbook through a custom browser interface. All six blocked an outdated request and eventually completed one pickup each. One hosted shift needed retries after hitting the demo request limit.

| Across three trials each | Hosted Second Sitting | Local workbook and script |
|---|---:|---:|
| Initial page visits, counted separately | 3 | 3 |
| Local server starts, counted separately | 0 | 3 |
| Accounts required of operators | 0 | 0 |
| Browser actions to open both desks | 18 | 9 |
| Actions for the first pass through pickup and refresh | 21 | 21 |
| Additional retry actions | 3 | 0 |
| Total browser actions after navigation | 42 | 30 |
| Quantities entered by hand, included above | 6 | 6 |
| Stale reservations stopped | 3/3 | 3/3 |
| Completed without retrying a request | 2/3 | 3/3 |
| Completed in the original shift after any retries | 3/3 | 3/3 |

## Trace of the six attempts

The input registers are [one](1.csv), [two](2.csv) and [three](3.csv). Every count is invented. Pairs one through three requested 60, 50 and 46 sets respectively. All started with exactly enough free stock for one request. A second request was both stale and too large. Both interfaces reported the stale revision. The test does not show how often this conflict occurs.

- A1, A2, A3 each used one paste, the source verification checkbox, Open checked plan, Open this plan at two desks, Start shared shift on AWS and Open second view. The extra steps include a row-attestation step and review of the transfer.
- S1, S2, S3 each required a local process. Each operator pasted the register once, chose Confirm opening, then Open desk B. The [adapter](sheet.cjs) reads the [prepared workbook](../release/Prepared.xlsx), including two additional shortage formulas in memory, and serialises changes. Both tabs use the same local process. Closing it loses the shift.
- All six operators opened both views at revision zero. The first seven operating inputs were reserve at A, try the old request at B, fill plates, fill tumblers, save packing, confirm pickup and refresh B. The stale attempt left revision one intact. The packed count produced revision two. Each final receipt showed revision three with zero free, A issued once, and B issued nothing.
- In A3 both the pickup and refresh received the demo limit warning. A retry of the identical pickup also hit the limit. After the UTC hour changed, repeating that request and refreshing via the same retry control succeeded. The two tabs still showed one pickup. This is one interrupted trial, without restarting it. The limit is shared with other demo testing. The test cannot attribute it to normal usage.
- Actions count actual control activations, fills and pastes, including rejected requests. A1 had one stability timeout. A2 had a locator timeout. S2 initially targeted a link as a button. S3 had an inspection timeout. No input was dispatched on these attempts. Two combined process launches were blocked by the test environment before execution. The direct commands worked. No tool failed to start. Session focus, waits and inspection were excluded.
- The [protocol](Protocol.md) called for alternating assignment. Actual agent dispatch was S1, S2, A1, A2, S3, A3, with parallel work. No operator ran both tools. The reports were transcribed and checked for arithmetic and ledger consistency. They are not automatic click telemetry. The [audit](audit.py) replays the logical states and verifies totals. It cannot certify what a person would do.

This is a volunteer-side start from a blank tab. The Chrome profile and software were already available. Making the app link available required an AWS account, hosting, a role, Lambda and DynamoDB. Running the local comparator required Node, study dependencies, a prepared spreadsheet and a browser adapter built for this test. Nobody installed a clean system or provisioned cloud resources as part of the measured task. No volunteer time, maintenance or deployment cost comparison was made.

## Separate live disruption test

[See the hold](hold.png) · [See the resolved receipt](receipt.png) · [Three live races](live.txt) · [Rehearsal steps](../../team/README.md)

After packing 60 sets, the arrival changed from 14:50 to 14:51. The later booking dropped to 120 covered out of 180. A stale browser attempted collection. The server stopped it. A volunteer recorded the simulated group's agreement to 15:31. The pickup went through once. Both tabs showed the agreed time after refresh. A 390 px view fit the viewport.

We also sent a pickup (operation 3) and delay (12) simultaneously against revision two. The [driver](races.py) records status, revision, shortage, proposed time in minutes and issued sets. The pickup committed first twice. In those cases the stale delay had to be re-entered after reviewing the committed pickup. The delay committed first once and a fresh pickup remained blocked. All three rooms reached revision five after consent, with one pickup. This small test does not establish reliability under load. The workbook adapter implements the cold-start task only. No advantage over it was measured for delays.

## Reproduce the checks

Install the study dependencies with `npm ci --prefix study --ignore-scripts`. Use Node 22+, Python 3.12+ and boto3. These checks do not require AWS credentials.

```sh
node study/start/sheet.cjs --test
python -B study/start/audit.py
python -B study/start/delay.py
python -B study/start/history.py
```

The timing check uses an independent earliest-finish table across 2,880 input combinations and both possible serial orders. The history check copies the [original files](original/) into a temporary directory to verify earlier frozen manifests. To replay the three live races use your own deployment and set TEAM_TEST_URL and TEAM_TEST_ORIGIN. The driver uses at most 24 requests on a successful run. Do not direct it at the limited public demo.
