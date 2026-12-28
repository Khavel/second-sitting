# One Check Left

**Which record would you check if you had time for only one?** [Try the decision](https://main.d1y5r7za0sxewu.amplifyapp.com/#one-check) or inspect the [formula workbook](Decision.xlsx). Its first sheet lists four offers per case. The next sixteen sheets show the calculations for every order.

## Result

Eight fresh GPT-6.3 Astra operators worked in four blocks of four shifts. Each block had one operator per tool. Both groups followed the [frozen rule](Protocol.md) on 16 of 16 decisions. Every paired shift tied on capacity. Neither arm missed a booking.

| Decision source | Rule matches | Checks | Minutes charged | Sets supported | Full requests | Checks adding nothing | App wins / ties / losses |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Spreadsheet operators | 16 | 8 | 56 | 595 | 7 | 2 | 0 / 16 / 0 |
| Planner operators | 16 | 8 | 56 | 595 | 7 | 2 | 0 / 16 / 0 |
| No extra check | 8 | 0 | 0 | 558 | 4 | 0 | 6 / 10 / 0 |
| Always check the larger usable count | 3 | 16 | 119 | 533 | 4 | 13 | 8 / 8 / 0 |
| Check the larger potential loss in the nominal queue | 7 | 16 | 119 | 545 | 4 | 11 | 5 / 11 / 0 |
| Apply the exact rule to the four offers | 16 | 8 | 56 | 595 | 7 | 2 | 0 / 16 / 0 |

All six approaches went through the same scheduler after the choice. Every proposed booking was covered in the simulation. The rule supported **37 additional sets in six shifts** compared with never making an extra check. It covered three additional requests in full. Both tools achieved that result. The minutes are station time charged in the scenarios. No human work time, actual loans or adoption were measured.

## What was hidden

Four cases each tested lost time, no upside, A better and B better. This deliberately balanced set cannot predict how common those situations are. The operators received plain text with the same four precomputed offers, crate labels, request and check time. The planner also gave its recommendation. Operators had no hidden losses, answer key or grading feedback. They knew what their decision aid showed. The comparison tests whether operators can use the numbers. It does not test the interface, speed, or independent discovery of a schedule.

Each prefilled shift has 37 inputs. Four describe the starting time, stock and request, three the pickup, 25 the five crates, two the flagged positions, two the shortage limits and one the check duration. Importing or configuring these inputs took no operator actions in either arm. A desk still has to establish credible bounds and timing. If a number is unknown or outside the stated limit, stop and check the source.

## Reproduce

Run `python -B study/one/audit.py` from the repository root with Python, Node and the Python dependencies for the [Lambda handler](../../scan/README.md). No AWS requests are made.

1. Check [frozen hashes](freeze.sha256) for the protocol, [generator](draw.py), [cases](cases.json) and [hidden losses](sealed.json). The files are public after scoring. The hashes identify what was frozen and are not an independent time stamp.
2. Compare the four cached spreadsheet offers with the [JavaScript export](export.mjs) and Python enumeration of all 120 queues per shift. The workbook contains formulas. Its cached values were generated in Python, so the check does not establish a native Excel recalculation. [Rebuild the workbook](workbook.py) with XlsxWriter if needed.
3. Score the [locked choices](answers.csv). N skips. A or B pays the minutes and reveals just that record. Keep the unverified count at its lower bound. Optimise the order, verify the calculation with the independent Python handler, then replay both true counts against the commitment.
4. Compare the [96 output rows](results.csv) with the recomputed results. For the loss heuristic, each flagged record is reduced separately in the best original order. Ties in the two simple check heuristics go to A.

This policy protects the immediate conservative offer first. Among checks that preserve that floor even in the worst case, it chooses the highest upside if the record is clean. It skips when neither can improve the offer. It assumes the check can happen before the crate arrives and blocks the station. With reliable probabilities or a different objective a desk might choose differently.
