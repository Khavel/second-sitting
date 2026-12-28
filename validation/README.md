# How many bookings survive a late check?

## Five minutes with the fewest changes

[Try the first shift](https://main.d1y5r7za0sxewu.amplifyapp.com/desk#five). At 14:23 you find 90 tumblers instead of 115. The first group has already taken 25 sets. You owe 223 sets at 15:41. One swap gets there exactly on time. Two swaps leave eight minutes to spare. Getting the maximum 24 minutes takes five swaps.

The new option first filters for orders with at least five minutes of margin on the next pickup, then minimises adjacent swaps and breaks ties by readiness. If no such order works, the desk reports the best available margin. It keeps completed work locked and still checks every later booking at its stated time. If two objectives yield the same queue, the desk shows that queue once. The existing default is unchanged outside the new guided example.

| Sample | Recoveries / 240 | Ready after a five-minute overrun with either policy | Total swaps for earliest finish | Total swaps with five-minute target |
| --- | ---: | ---: | ---: | ---: |
| 827144 · design sample | 224 | 209 | 1,610 | 668 |
| 827145 · second sample | 225 | 214 | 1,660 | 695 |

The second sample had already been used for a feasibility calculation before the production feature was built. Both rows are engineering checks. Equal protection follows from the optimisation objective. The practical difference in the second row is **965 fewer adjacent swaps**, 58% fewer changes in the written order. This does not measure work time, physical moves or what a volunteer will choose.

Run `python validation/five.py` from the repository root. [The verifier](five.py) regenerates both samples and checks the production engine against 2,419,200 permutations. See [all 480 results](five.csv). The original policies and comparison follow below.

## Original stress test

[Try the seven-minute example](https://main.d1y5r7za0sxewu.amplifyapp.com/desk#room) · [Results by shift](holdout.csv) · [Totals](holdout.json)

A volunteer has a printed order that fails after a shelf recount. The easiest repair might be ready just as the van arrives. How much does a larger buffer cost in changes to the plan?

We generated 240 new simulated handovers after choosing the phone’s default. All started with a failed queue and enough total stock. No order worked for 16 bookings. The other 224 could be kept as planned. The desk offered two distinct readiness times in 209 of them.

| Policy followed on all 224 recoverable shifts | On time | One minute late | Five minutes late | Total adjacent swaps |
| --- | ---: | ---: | ---: | ---: |
| Fewest changes | 224 | 200 | 92 | 502 |
| Phone preview | 224 | 224 | 113 | 625 |
| Most time to spare | 224 | 224 | 209 | 1,610 |

Each column counts bookings still met when the **last check needed for that pickup** finishes as planned, one minute late or five minutes late. The deadline stays fixed. A finish at the deadline counts. We never replan during the delay. All policies must protect the booking before the delay. The 16 holds stay out of every column.

If the fewest-change order has zero minutes to spare, the phone previews the earlier order when available. That changes 24 queues and adds 123 adjacent swaps in total. With a one-minute delay it protects 24 additional bookings. With five minutes it protects 21 more. Always choosing the earliest order protects another 96 at five minutes but requires another 985 swaps. A swap measures the distance from the printed order. It costs no modelled time and does not necessarily mean moving physical crates.

This is a deterministic stress test, separate from the [blind operator comparison](../study/second-pass/README.md). Nobody chose a queue in this test. The results assume the volunteer accepts the displayed plan. They do not measure disruption rates, labour saved or real pickups.

## Reproduce

From the repository root with Python 3.12 and Node 24, run `python validation/holdout.py`. No dependencies or network access are needed. The script regenerates both result files.

[Python](holdout.py) follows the [original generator](../study/trial.py) with seed 827144 and takes the first 240 distinct eligible shifts outside the original 24. It drops the original limits on how many orders can work and the quotas for holds and recoveries. Of the 240, 186 have more than 252 solutions. These are new draws from one synthetic model, with seven outstanding crates, one station, one outstanding pickup and a prior issue. They do not represent the frequency of shortages in a real bank.

[Node](holdout.mjs) creates each slip, calls the production recovery engine and mirrors the preview rule in [the desk](../src/desk.mjs). Python checks all 1,209,600 permutations independently, including feasibility, the fewest swaps, the earliest readiness and tie-breaking on the earliest option. It also checks the chosen queues and their balances against the required quantities. This tests the scheduling policy separately from the browser controls.
