# Incident worksheet

From `second/study`, run `node incident/sheet.cjs` to test all three cases. Requires Node.js (tested on 24.19.0), `xlsx` 0.18.5, `xlsx-calc` 0.9.2 and `release/Prepared.xlsx`. No connection is needed. Each instance loads its own copy of the workbook in memory. The original stays untouched.

```js
const book = require('./incident/sheet.cjs')([120,180,930,890,20],60)
book.view()                                    // revision 2, no shortage
book.apply({rev:2,op:12,a:905})                // 15:05 arrival, 60 short
book.apply({rev:3,op:13,a:945,b:1})            // customer accepts 15:45
book.apply({rev:4,op:3})                       // issue 60
```

If the customer declines, use `{rev:3,op:8,a:0,b:60}` at revision 3 after checking all 60 sets. Cancellation releases the reservation at A. The sheet recalculates the remaining shortage for the prior booking. For example, with 140 opening sets, 210 already promised and 50 packed at A, a 15:05 arrival leaves a shortage of 10 even after cancellation.

## Workbook calculations

- Shift starts at revision 2 with A reserved and packed, B empty. The supported combinations of opening stock, firm booking and packed sets at A are 120/180/60, 140/210/50 and 166/240/46. Times are minutes after midnight. The shift starts at 14:00, tumblers are initially expected at 14:50, the booking is due at 15:30 and each crate takes 20 minutes.
- The original D5:E7 formulas check when each pair of 60-piece crates can finish. There are four plate crates and three tumbler crates. The fourth plate crate cannot add another complete set. New H5:K5 formulas compute additional pieces needed per type, shortage and earliest feasible deadline. A zero proposal means no shortage or no solution within the horizon.
- K20 and L20 validate a delay and explicit consent to the exact proposed deadline. J20 also requires a single issue without shortage or a full cancellation with every pair rechecked. The original packing, reduction and revision checks remain in place. F20 decides, G20 and I23:J23 give the next revision and times, and B23:H23 give the next counts.
- The adapter validates types and bounds, writes the request into row 14, recalculates and copies approved outputs synchronously in one process. It returns `read`, `ok`, `stale` or `blocked`. Rejections leave committed data unchanged.

## Test coverage and scope

The included test enumerates the 35 crate type orders to cross-check shortages and proposals. It also checks repeated delays, stale revisions, bounds, consent, cancellation and issue. A separate local check compared 5,040 responses against the pure functions in `team/handler.py` for all three fixtures and all 70 arrivals from 14:51 through 16:00, with 24 operations per sequence. All returned fields matched after mapping business rule rejections to `blocked`. The separate comparison is outside the command above.

This comparator combines a prepared workbook with a serial adapter. It does not measure human time, interactive Excel use, distributed collaboration or persistence. It omits replay IDs, partial reductions, returns and actions at B. Consent and physical rechecks are operator attestations.
