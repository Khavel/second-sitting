# How much time can one more swap buy?

[Try Shift 4 on the phone checklist](https://main.d1y5r7za0sxewu.amplifyapp.com/desk#room) · [Try the spreadsheet](../README.md) · [Protocol](Protocol.md)

The printed order leaves 185 tumblers for 187 people. Put P4 ahead of T2 and the same 195 plates and 225 tumblers are ready at 16:01 instead of 16:08. A one-minute overrun on the last required check would leave six minutes to spare in one order and miss the booking in the other. The 20 sets already collected stay out.

## What the software offers

A [separate exhaustive check](score.py) compared all 5,040 orders on each of 24 shifts with the [production choices](policies.json). On 12 recoverable shifts, minimising adjacent swaps left a median five minutes to spare. Choosing the earliest safe finish left 8.5 minutes. Nine cases offered a strict improvement, at a cost of one to ten additional adjacent swaps. The other three had the same ready time. Four minimum-change orders had zero margin. Every earliest order had at least one minute. The other 12 shifts still required a hold. [All 12 pairs](options.csv).

This measures how soon the goods can be ready in the model. It says nothing about minutes of volunteer work saved. An adjacent swap measures disruption to the plan, not physical effort.

## What operators actually chose

Sixteen fresh GPT-6.3 Astra sessions worked three cases each, eight sessions per condition. We repeated the [original experiment](../README.md) on the same simulated cases after a spreadsheet operator found a faster solution. Both groups received a failed printed forecast and could recalculate the same formula workbook. Only the assisted group saw the desk’s generated text, including both choices when available. Operators could see their aid. They were blind to other answers and the grading key. They were asked to keep every feasible pickup and verify each proposed order. Neither speed nor margin was an assigned goal.

| Measure | Spreadsheet only | Spreadsheet + desk |
| --- | ---: | ---: |
| Correct decisions and balances | 24/24 | 24/24 |
| Verified recoveries | 12/12 | 12/12 |
| Correct holds | 12/12 | 12/12 |
| Additional recalculations | 23 | 24 |
| Failed candidate orders | 11 | 12 |
| Median minutes to spare on recoveries | 8.5 | 6.5 |
| Pickups ready exactly at deadline | 1 | 2 |

The assisted choice was earlier once, tied six times and later five times. With two distinct choices, assisted operators picked the earliest four times and fewest changes five times. Both operators chose 16:01 on Shift 4. We found no accuracy advantage. The assisted group left less time at the median. After this test we changed the phone preview to highlight the earlier option by default when the simpler order leaves no margin. That interface change has not been tested with operators. Both orders still require confirmation.

## Reproduce the comparison

Run these commands from the repository root with Node and Python 3.12.

```sh
node study/second-pass/prepare.mjs
python study/verify-original.py
```

The first command compares the generated cues, [packets](packets.json) and [assignment](allocation.json) with the archived inputs. The second runs the frozen scorer in a temporary directory with the two solver modules from that release in [original](original/). It verifies [input hashes](freeze.sha256), independently checks the policies, and regrades the [answers](answers.json) and [workbook log](calls.csv) to regenerate [scores](scores.csv) and [options](options.csv). Aid 0 means spreadsheet only. For a live recalculation install the dependencies in the parent study folder with `npm ci --ignore-scripts`. From a scratch directory run `node /path/to/study/second-pass/run.cjs R12 1 2376145`. The wrapper logs under the original packet label, translated back to its R label in the published log.

These are selected stress cases with prepared data, one model family, no spreadsheet Solver, and eight matched blocks. The inputs were frozen locally before collecting answers, without external registration. The second endpoint was chosen after seeing the first experiment. Sessions received the overall project request, including the competition score aspiration. Some needed confirmation of file permissions. One session declined before reading its tasks and was replaced. All completed responses are included. No volunteer timing, real bookings or observed failures are implied.
