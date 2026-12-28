# When does a recount change the loan?

The desk already has a good queue. Somebody finds more pieces that cannot go out. How often does changing the queue help beyond simply correcting the count?

## Results

| After the recount | Scenarios |
| --- | ---: |
| The original offer still fits the original queue | 171 |
| The offer must fall and changing order cannot help | 27 |
| Changing order recovers part of the loss | 4 |
| Changing order recovers the full loss | 8 |
| Total | 210 |

Keeping the original queue after correcting the count cost 187 sets of capacity across the grid. Replanning recovered 42 of those 187 across 12 scenarios from five registers. In the other 198 scenarios the original order already gave the maximum corrected offer. All 210 revised queues protected the booking. Every revised loan survived a round trip through the actual desk slip and a line-by-line stock check.

Look at [the raw rows](results.csv) for register 8. Hold nine more pieces in C1 and the original 57 drops to 49. Reordering brings it back to 57. Hold five more in C2 instead and 57 drops to 52 either way. That distinction matters when somebody is waiting at the counter.

## Test design

1. Start with the [blind exercise](../import/README.md). Apply the clerk notes first. Leave out the two unresolved stops. The [film example](https://youtu.be/cPcqFgJ2lKE?t=121) corrects a source error before this test begins. Its eight recovered sets are separate from the totals here.
2. Take each of the ten resolved registers. Hold back an additional 1, 5 or 9 pieces in each of seven crates in turn. Change only one cell per scenario. The resulting 210 variations are related and equally weighted. They are neither independent shifts nor a forecast of the frequency of recounts.
3. [Run the production importer and planner](replay.mjs). Record the original offer, capacity of the original queue with the new count, and best revised offer with that same count. Use the original request as a ceiling. Create a desk slip for the revised queue, reopen it and apply every line. The one-based numbers identify register rows C1 to C7.
4. [Audit](audit.py) all three quantities using the separate [Python calculation](../../scan/handler.py). It counts stock at pickup deadlines and checks all 5,040 orders. The browser uses a JavaScript event ledger. The two implementations share the same assumptions, including release before pickup in the same minute. The comparison cannot verify source counts or predict delays.

This is an offline stress test designed after the blind exercise. It measures modeled capacity. No staff were timed and no real loans were issued. The baseline already has the planner’s original queue. An operator with a formula sheet who finds the same revised order can reach the same result.

## Repeat

Use Node 22 or newer and Python 3.12 with boto3 installed. From the repository root run `python -B study/recheck/audit.py`. It invokes Node, checks the calculations and compares the complete CSV. It uses no credentials, AWS requests or inference. Use `--write` only to regenerate the CSV.
