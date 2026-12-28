# Which numbers can a volunteer stop writing?

[Replay case 1 at handover](https://main.d1y5r7za0sxewu.amplifyapp.com/desk#carry=WzEsIld6RXNJbk5sZEhNaUxEa3dNQ3c1TUN3M01Dd3lNQ3dpY0dGcGNpSXNXMXM1T0RNc09UQXNPVEJkWFN4Yld5SmhJaXd6TUN3d0xEa3dNQ3d4TUYwc1d5SmhJaXcwTlN3d0xEa3pNQ3d4T0Ywc1d5SmlJaXcwTUN3d0xEa3pNQ3d4TlYwc1d5SmhJaXcyTlN3d0xEa3lNQ3d4TlYwc1d5SmhJaXcyTlN3d0xEa3pNQ3d4T0Ywc1d5SmlJaXd6TUN3d0xEa3hOU3c1WFN4YkltSWlMRFF3TERBc09UTTFMREUxWFYxZC4wMTIzNDU2LjkwMC4yMCIsMCxbXSwzLFtbIm8iLC0xLC0xLDkwMCw5MCw3MCwtMV0sWyJlIiwtMSwtMSw5MDAsLTIwLC0yMCwtMV0sWyJyIiwwLDkwMCw5MTAsMzAsMCwtMV0sWyJyIiwxLDkzMCw5NDgsNDUsMCwtMV0sWyJyIiwyLDk0OCw5NjMsMCw0MCwtMV0sWyJyIiwzLDk2Myw5NzgsNjUsMCwtMV0sWyJmIiwwLC0xLDk4MywtOTAsLTkwLC0xXSxbInIiLDQsOTc4LDk5Niw2NSwwLC0xXSxbInIiLDUsOTk2LDEwMDUsMCwzMCwtMV0sWyJyIiw2LDEwMDUsMTAyMCwwLDQwLC0xXV1d) · [All 24 shifts](../evidence/work.csv) · [Every calculated cell](../evidence/work-cells.csv) · [Counting rules and amendment](Work-protocol.md)

**A median of 18 fewer record-keeping actions per completed shift compared with a blank handwritten running ledger.** A volunteer still provides 35 setup inputs and completes ten checks. A spreadsheet with formulas and the right queue needs six fewer actions than the app. No one was timed.

## A shift you can check

Open the replay above. The first group has taken 20 sets. The first crate has cleared. The slip says 100 plates and 50 tumblers. Choose **Shift Takeover**, enter **100**, **38** and **15:12**, compare, then confirm. The next group needs 90 at 16:23.

| At 16:23, before the pickup | Plates | Tumblers | Outcome |
| --- | ---: | ---: | --- |
| Original order after recount | 210 | 78 | Short 12 tumblers |
| Move T2 before P3 | 145 | 108 | All 90 sets fit |

Accept the revised queue in this simulation. Check P2, T1 and T2, mark the pickup, then finish P3, P4 and T3. At 17:00 the desk closes with **185 plates and 58 tumblers**. No spare stock. The first pickup never changes.

The shortcut skips setup for the reader. The count includes it. We also entered this case from a [blank live plan](https://main.d1y5r7za0sxewu.amplifyapp.com/#new) in Chrome and followed every confirmation through “All lines checked”. Enter 15:00, 90 plates, 70 tumblers and a new request for 20 paired sets. Book 90 of each at 16:23. Add one crate per row in this order.

| Desk label | Arrival | Pieces | Minutes |
| --- | --- | ---: | ---: |
| P1 | 15:00 | 30 | 10 |
| P2 | 15:30 | 45 | 18 |
| T1 | 15:30 | 40 | 15 |
| P3 | 15:20 | 65 | 15 |
| P4 | 15:30 | 65 | 18 |
| T2 | 15:15 | 30 | 9 |
| T3 | 15:35 | 40 | 15 |

Choose **Check this plan**, **Open desk slip** and **Open checklist**. Confirm the opening, the 20 sets leaving and P1 at 15:10. Now do the recount above. This case has 49 shared entries and marks. Paper adds 18 forecast results and nine changed results. The desk adds six controls. That gives **76 versus 55**. For example, T2 now finishes at 16:12 instead of 16:45. T3 still finishes at 17:00 so it costs no rewrite. The CSV retains the original trial labels. Its entryMap column translates them to the screen labels.

## What we counted

The same [24 designed cases](../evidence/takeover-cases.json) from the [blind test](Takeover.md) each have seven crates, one station, two pickups and one handover. Neither the volunteers nor the bookings are real. This comparison starts with blank forms and assumes the same device or sheet changes hands. A field, a selection, a mark, a written result and a button each count once. This gives an inspectable count of actions. It puts no value on attention, effort or elapsed time.

Of 24 shifts, 12 kept the original order, six needed a different order and two needed permission to move the booking by 14 and six minutes. We assume agreement in those two. Four stayed on hold because even the entire delivery fell short.

| Work across the 20 completed shifts | Paper | Desk | Formula template |
| --- | ---: | ---: | ---: |
| Seven opening and booking fields plus four inputs per crate | 700 | 700 | 700 |
| Opening, seven crate checks and two pickups | 200 | 200 | 200 |
| Two shelf counts and 16 changed restart times | 56 | 56 | 56 |
| Accept or record the decision | 20 | 20 | 20 |
| Seven finish times, seven affected balances and four pickup balances per forecast | 360 | 0 | 0 |
| Change only results whose values differ | 122 | 0 | 0 |
| Open plan results, slip and checklist, start takeover, compare and confirm recount | 0 | 120 | 0 |
| **Total** | **1,458** | **1,096** | **976** |

The desk handles **482** results and adds **120** controls. The difference is **362 actions**, or **24.8% of the handwritten total**. Per shift the paired difference ranges from 12 to 24 with median 18. Do not subtract the two column medians to obtain the paired median. This is a count of the specified recording tasks only. No washing, packing, physical counts, decisions, calls, reading, typing speed or error corrections are credited as savings. Volunteers must still confirm the latest copy and the day.

## When the result changes

| Alternative assumption | Result against the desk |
| --- | --- |
| Only the 18 pickups that stayed on time | 1,307 paper actions against 987 desk actions, a difference of 320 |
| Paper skips intermediate crate balances | 1,271 versus 1,096, a difference of 175 or 13.8%. Even this log keeps finish times and pickup balances. |
| Paper needs no decision mark | 342 fewer actions with the desk |
| A second device opens a handover link | Add at least three controls per shift to the desk for expanding transfer, copying and opening. Sending and receiving vary. At three, the advantage falls to 302. |
| A paper register already contains all setup facts | 758 remaining actions against 1,096. Retyping costs **338 extra**. At the median, 18 duplicate entries erase the advantage. |
| A prepared spreadsheet calculates all results | 976 against 1,096. The sheet wins on this count by six per shift. It is given the correct queue and revised appointment for free. |
| Four unresolved holds | Cases 4, 21, 23 and 24 stop after the recount. They add 238 paper and 190 desk actions through the hold. Across all 24 starts this makes 1,696 versus 1,286, including incomplete shifts. |
| Add verified spare tumblers only in those four holds | 10, 9, 2 and 4 respectively. All 24 could then finish with 1,742 paper and 1,314 desk actions. This separate scenario assumes spares exist. |

The template is a model of cells filled by formulas, not an observed spreadsheet trial. In both worksheet comparisons the operator is given the best revised queue, with zero charge for finding it or moving rows. Second Sitting searches those orders. We give it no extra credit for doing so. The comparison fits teams starting a handwritten schedule from scratch. It provides no evidence that a team with an existing spreadsheet should retype it.

## Reproduce the audit

Run `node scripts/work.mjs` and `python scripts/verify-work.py` from the repository root. Add `--example` to the Node command for case 1. No service or account required. The Node script rebuilds the plan using production batch, scheduling, handover and recovery functions. It checks every balance against a separate forward ledger. Counts of interface actions use the published rules, with one full browser walkthrough. They are not telemetry.

The Python check independently enumerates 720 remaining permutations for each case, verifies feasibility, the earliest later appointment or absence of one, compares 432 before/after cell pairs and checks the headline totals. For rows marked spares, holdPaper and holdApp describe the original stop. The other fields in these four rows describe the separate spare-stock scenario. The first attempted replay exposed the unresolved cases. The [amendment](Work-protocol.md) explains how they were retained.

These schedules were balanced by outcome for a decision test. They do not estimate how often a shortage or a useful intervention occurs. The earlier experiment found **23/24 exact decisions in both groups**. This audit addresses a different question about writing down the results.
