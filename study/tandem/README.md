# Two desks ask for the last sets

**Replay note.** This historical run used the [pre-delay revision](https://github.com/Khavel/second-sitting/tree/a3379be86e4c2ff27acbf0752988d79c891a8945). Run the commands below from that revision. On current main, run `python -B study/start/history.py` from the repository root to verify the recorded results against the original frozen files.

[Try the two desks](https://main.d1y5r7za0sxewu.amplifyapp.com/team.html) · [Watch from 01:37](https://youtu.be/IOJ9IomsUZ0?t=97) · [Results by shift](results.csv) · [Live responses](live.txt)

**A tie on all 60 shifts.** Both the Second Sitting booking logic and a [prepared workbook](Prepared.xlsx) with a [single-writer script](sheet.cjs) matched the independent reference after each of 1,152 events per tool. We scored the status, revision and sets still available. A shift passed only if every step matched.

## What was being tested?

A volunteer reserves stock. Another acts on a preview made one revision earlier. After a successful pickup, the acknowledgement goes missing. Can a second attempt mistakenly issue the dishes twice? Can a second volunteer tell a short pack from a partial return?

| Event in the simulation | Second Sitting | Scripted sheet |
| --- | ---: | ---: |
| Complete traces correct | 60/60 | 60/60 |
| Stale updates stopped | 60 | 60 |
| Short pickups blocked | 60 | 60 |
| Repeated receipts without another change | 140 | 140 |
| Changed requests reusing an ID rejected | 60 | 60 |
| Backwards return totals rejected | 60 | 60 |
| Commits | 600 | 600 |

The other responses were 130 reads, 22 holds and 20 offline attempts per arm. Each arm simulated the same 5,342 sets going out. These are test quantities. The trial measures neither demand nor dishes saved.

Two fresh GPT-6.3 Astra agents independently built the [cases](cases.json) and [reference](oracle.py) on one side and the workbook on the other. Three more each ran a separate block of 20 pairs under the [protocol](Protocol.md). The [driver](paired.py) had no answer key. The [audit](audit.py) scored the [first](block1.json), [second](block2.json) and [third](block3.json) logs afterwards. Ten cases each covered competing requests, compatible loans, changed counts, changed deadlines, retries and reconnects. Both arms received scripted events in the same order. Nobody chose answers during replay.

This is a local software comparison. The app ran the Python transition used by Lambda. The workbook had formulas, revision checks, an ID journal and a script that processed one event at a time in memory. An unaided spreadsheet would be a different comparison. Neither arm had network contention. The separately written reference also enumerates the 35 positions for the three identical tumbler crates. Shared assumptions can hide errors. The test says nothing about speed, actual borrowing, usability or whether staff would adopt either tool.

## Reproduce without cloud access

Use Node 22+, Python 3.13 with boto3 and a checkout with LF line endings. From the repository root, install [study dependencies](../package.json) and run the saved workbook against the frozen inputs.

```sh
npm ci --prefix study --ignore-scripts
python -B study/tandem/paired.py 1
python -B study/tandem/paired.py 2
python -B study/tandem/paired.py 3
python -B study/tandem/audit.py
```

The first [manifest](before-storage-fix.sha256) predates the live storage fixes below. Only the handler digest changed in the [original release manifest](v1.sha256). We reran all three blocks and compared with the original logs. Every response matched. The [current replay manifest](freeze.sha256) updates just the handler digest for the extension that supports reductions. The original cases and recorded logs remain unchanged. The [earlier code](https://github.com/Khavel/second-sitting/tree/3ecb895ed11ebc77cfdba98717e20a3b0f1edd2c) remains available.

## What actually ran on AWS?

A first deployment failed to create a shift because DynamoDB required an attribute alias. A subsequent run hit a counter transaction conflict. After fixing the alias and adding bounded retries for contention, we repeated the live test from the beginning. [Final output](live.txt) covers six new rooms, one pair of simultaneous requests per room from two threads. Each requested 60 against the same revision. Three rooms could spare 60, three could spare 90. **One request committed and the other returned stale in all six races.** Both saw revision 1. In room two a fresh request for the remaining 30 succeeded. Room one also exercised a held request, a short pack, correction, receipt replays and cumulative returns. This small test does not estimate reliability under load.

The [race driver](live.py) requires your own deployed test stack. Set TEAM_TEST_URL to its /team endpoint and TEAM_TEST_ORIGIN to its configured site origin. It sends 29 requests on a successful run. Do not run it against the capped demo. For an interactive check, follow the [handover exercise](../../team/README.md).
