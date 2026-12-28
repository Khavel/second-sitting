# From a clerk’s notes to the next pickup

[Play shift 9 on the deployed desk](https://main.d1y5r7za0sxewu.amplifyapp.com/desk#carry=WzEsIld6RXNJbk5sZEhNaUxEYzRNQ3c0Tml3eE1EQXNORGdzSW5CaGFYSWlMRnRiT0RZNExERTJOaXd4TkRWZFhTeGJXeUpoSWl3ME5Td3pMRGd4Tml3eE1sMHNXeUpoSWl3Mk55d3dMRGM0Tml3eE5sMHNXeUppSWl3MU9DdzBMRGM1TWl3eE5sMHNXeUppSWl3ME9Dd3hMRGM1TkN3eU1WMHNXeUpoSWl3ME1pdzFMRGM1TkN3eE5sMHNXeUppSWl3ME1Td3hMRGM1TWl3eE5GMHNXeUppSWl3MU55dzFMRGd4TkN3eE1WMWRYUS4xMjAzNDU2Ljc4MC40OCIsMCxbXSwyLFtbIm8iLC0xLC0xLDc4MCw4NiwxMDAsLTFdLFsiZSIsLTEsLTEsNzgwLC00OCwtNDgsLTFdLFsiciIsMSw3ODYsODAyLDY3LDAsLTFdLFsiciIsMiw4MDIsODE4LDAsNTQsLTFdLFsiciIsMCw4MTgsODMwLDQyLDAsLTFdLFsiciIsMyw4MzAsODUxLDAsNDcsLTFdLFsiciIsNCw4NTEsODY3LDM3LDAsLTFdLFsiZiIsMCwtMSw4NjgsLTE2NiwtMTQ1LC0xXSxbInIiLDUsODY3LDg4MSwwLDQwLC0xXSxbInIiLDYsODgxLDg5MiwwLDUyLC0xXV1d) · [Open the raw notes](C.txt) · [See the corrected replay](nine.png) · [Compare all rows](results.csv)

The school already has 48 sets. At 13:12, the new volunteer counts 38 plates and 45 tumblers. The slip expected 52 tumblers. The next group needs 166 plates and 145 tumblers at 14:28. What should the volunteer check first?

Choose **Shift Takeover**, enter **38**, **45** and **13:12**, compare, then confirm the recount. The old queue would leave the desk **19 plates short**. Check P3 before T2. The revised queue has 184 plates and 151 tumblers ready at 14:23. The 48 sets already lent stay out. Only 72 of 5,040 possible orders work. The spreadsheet operator also found a working order.

![Deployed desk after the shift 9 recount](nine.png)

## What was measured

The question was whether an operator has to propose an order to find a safe plan. We also tested accuracy from a blank register through a change of staff. A [frozen protocol](Protocol.md) specified 12 paired simulations, including two source stops and ten handovers. The operators were fresh GPT-6.3 Astra sessions with separate contexts. No volunteers participated.

Six openers each received four unordered sets of notes, including corrections and missing counts. They had neither prefilled values nor an answer key. A second set of six agents took over the actual saved state after the school left. A further six repeated the handover stage after an adapter correction. Operators saw their own tool. They could not see the hidden events at opening, other answers or scoring key. Two opening agents needed clarification of the scope before proceeding. No operator was replaced based on an answer.

- The formula sheet recalculated any manually chosen order without a trial limit. It defaulted to the printed order. It included formulas for the earliest finishes, the balance at the deadline and the immediate loan. A workbook with an exhaustive search could automate the queue work too.
- The planner used the production [register validator](../../src/register.mjs), [solver](../../src/solver.mjs), [handover](../../src/checkpoint.mjs) and [recovery logic](../../src/recovery.mjs). Both groups worked through text adapters. The study did not compare browser clicks or native Excel use.
- The loan could never be reduced after handover. The station unexpectedly closed before any crates started. Each receiver entered the new time and two physical shelf counts. The [saved handovers](handover.json) preserved the original choices. A hold was required if no order covered the booking. No added stock or later deadline was allowed.

## Results and correction

| Measure | First sheet | First planner | Repeat sheet | Repeat planner |
| --- | ---: | ---: | ---: | ---: |
| Correct decisions from notes to final outcome, out of 12 | 12 | 10 | 12 | 12 |
| Also required a recorded test of each chosen queue | 11 | 10 | 11 | 12 |
| Unsafe commitments | 0 | 0 | 0 | 0 |
| Unnecessary holds | 0 | 2 | 0 | 0 |
| Sets lent before the interruption | 498 | 498 | 498 | 498 |
| Feasible bookings retained, out of 7 | 7 | 5 | 7 | 7 |
| Valid source and restart fields | 450 | 450 | 450 | 450 |
| Successful calculator calls | 23 | 20 | 26 | 20 |
| Orders shown, including repeats | 30 | 20 | 34 | 22 |
| Order candidates supplied by operators | 30 | 0 | 34 | 0 |
| Changed order cells, reconstructed | 113 | 0 | 129 | 0 |
| If each change takes one paste | 27 | 0 | 29 | 0 |

My [first adapter](run.cjs) incorrectly interpreted the absence of a *faster alternative* as no feasible queue. That produced two false holds. The deployed desk correctly showed [change the order on shift 9](nine.png) and [keep it on shift 12](twelve.png). I preserved the original answers, [documented the correction](Amendment.md), compared the corrected adapter with complete enumeration, then repeated all ten handovers in both arms using six fresh agents. The repeat uses the same opening decisions and cases. It is not a new sample. The original spreadsheet operator on shift 8 returned a safe opening order without testing that exact order. It was checked before transfer, left unchanged and flagged in the stricter score.

Seven bookings could still be protected. Both groups also correctly stopped on two missing source counts. Three shifts had no feasible recovery. The production opening orders could stay unchanged in three of the seven recoveries, compared with five of seven for the sheet. Cases were deliberately selected by the planner’s own recovery pattern. Do not extrapolate these rates to another desk.

## How much work changed?

Both groups supplied 42 fields for each of ten usable records and three more per handover. Each side needed the same source facts and the same 22 final decisions. In the corrected comparison the sheet operators supplied 16 queue candidates at setup and 18 after handover. Planner operators supplied none. The planner still required review and confirmation.

If each changed order cell is typed individually, the modeled input totals are **579 versus 450**. With one paste per queue change they are **479 versus 450**. These totals exclude reading, deciding, navigation, confirmations, setup of the tools themselves and failed syntax. D and E each reported trying an unreadable question mark before stopping. The common text parser rejected those attempts before logging. Counting one extra full 42-field transcription for each would raise the planner total to 534, reversing the bulk-paste comparison. No time savings can be inferred. The direct observation is the difference in manual queue proposals.

## Check the evidence

[Opening A](A.txt) · [B](B.txt) · [C](C.txt) · [Locked opening answers](opening.txt) · [First handover answers](received.txt) · [Repeat answers](second.txt) · [All results](results.csv) · [Formula workbook](Shifts.xlsx)

The workbook is a replay aid reconstructed after the trial. Open and Restart tabs contain the corrected records in the sheet arm, with original and transferred orders. Change A5 through A11 to any permutation of 1–7. Times are minutes after midnight. On the Restart tabs compare G2 and H2 with E2 and F2. The one in C2 is a spare-pair test. I2 of zero means the commitment fits exactly on at least one piece type. A negative one means a shortfall.

From the repository root with Node 24 and Python 3.10 or later, install the existing study dependencies using `npm ci --prefix study --ignore-scripts`. Then run

```sh
python -B study/raw/audit.py
node study/raw/gate.cjs
node study/raw/replay.cjs
```

The Python audit checks the [original](freeze.sha256), [handover](transfer.sha256) and [amendment](repeat.sha256) hashes, enumerates every queue, checks the transferred counts and scores all answers. The hashes identify the files and supply no independent time stamp. The gate checks every corrected recovery against all 5,040 orders and the sheet formulas. Replay reruns all 66 successful calls in memory and checks the workbook formulas and cached values. The workbook was not tested in native Excel. Preserve the logs when reproducing. Running the operator commands directly appends data.
