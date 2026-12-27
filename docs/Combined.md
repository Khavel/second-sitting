# When two separate checks pass

**56 shifts pass both checks separately but fail when the risks coincide.** Lending one fewer set protects the booking in all 56. The desk replay verifies all seven possible shortage locations per shift, even with the revised queue held fixed.

The [synthetic grid](../evidence/grid.csv) contains 9,600 shifts. In 2,882 the full request fits now with normal counts and scheduled arrivals. Every number below uses those same 2,882 shifts. These counts describe the grid and cannot estimate real-world failure rates.

| Test | Full request protected | What the desk can do |
| --- | ---: | --- |
| Best fixed | 1,704 | Choose any feasible queue before work starts. Keep it unchanged for every possible single missing piece. |
| Ordinary replanning | 1,766 | Start with the normal solver's queue. Reorder remaining crates only after a short count. |
| Flexible | 1,777 | Choose the starting queue for resilience. Reorder remaining crates only after a short count. |
| Delay only | 2,691 | Plan with all tumblers five minutes late and every crate full. |
| Separate | 1,699 | Pass both the on-time flexible test and the delay-only test independently. |
| Combined | 1,643 | Run the flexible test with all tumblers five minutes late. |

The first three tests use on-time arrivals. Each shortage test removes one piece from one crate at a time. The operator learns which crate is short when its check finishes. Completed work stays fixed. The revised arrival is known **before planning** in every delay test. A delay discovered mid-shift would be a different experiment.

## Three rows to inspect

Look up the original grid line in the first column of [combined.csv](../evidence/combined.csv).

- **5512** — Lend 60 of 120 sets and keep 180 booked for 15:45. On time, the fifth check can replace whichever type comes up short. With tumblers at 14:50, three plate checks and two tumbler checks still cover full counts. A missing tumbler leaves 179. Lending 59 keeps the extra tumbler available.
- **7536** — Lend all 30 requested sets. Even at 14:25 the tumblers arrive before the first two plate checks finish at 14:30. The final check can still cover either shortage by 15:15.
- **5485** — Lend zero after the delay. Tumblers arriving at 14:55 leave time for just one 20-minute tumbler check by 15:30. Its 60 pieces plus the opening 120 all belong to the booking.

## Reproduce

Run `node scripts/check-combined.mjs` from the project root. It regenerates the results in memory, checks totals and example classifications, and compares every row with the saved CSV. Use `--csv` to refresh the file after reviewing changes.

An `_ok` value of 1 means the entire request passes. P denotes plates and T denotes tumblers. The delayed maximum assumes full counts, with −1 reserved for an impossible booking. Delayed queue fields are empty when the full request already fails with full counts. The uncovered crate list refers to that selected queue. The final column records a successful one-set reduction only for the 56 separate passes that failed together. Blanks elsewhere mean the reduction was outside that test.
