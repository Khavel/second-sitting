# When a school takes fewer dishes

**Replay note.** This historical run used the [pre-delay revision](https://github.com/Khavel/second-sitting/tree/a3379be86e4c2ff27acbf0752988d79c891a8945). Run the commands below from that revision. On current main, run `python -B study/start/history.py` from the repository root to verify the recorded results against the original frozen files.

[Open the plan](https://main.d1y5r7za0sxewu.amplifyapp.com/#reordered) · [Results by shift](results.csv) · [Workbook](Prepared.xlsx) · [Frozen protocol](Protocol.md) · [AWS responses](live.txt)

**Both tools passed all 60 simulated shifts.** In 36 of them the second desk issued more sets than the original reservation would have left available. Across the 60 shifts, at least 1,145 sets at the second desk depended on releasing part of that reservation. This is a result for both tools. The scenarios deliberately include shortages and cancellations. Their frequency tells us nothing about a real bank.

## One example you can check by hand

[Case 21](block2.json) has room to lend 103. The first desk reserves 57. That leaves 46. The school agrees to take eight. The volunteer checks 27 complete spare pairs, leaving 22 pairs unverified. The other desk can now issue 73. Exactly 27 of those 73 would have been blocked if the first 57 stayed reserved. Check the balance by adding 8 issued here, 73 issued there and 22 on hold.

For each shift we subtract the capacity left after the first reservation from the second desk’s final issued quantity, flooring the difference at zero. We count issued sets once even if they later return. This lower bound excludes any gain at the first desk. It compares with leaving the first reservation locked. It does not measure extra users, dishes saved or an advantage over the workbook.

| Metric across the same shifts | Second Sitting | Prepared sheet with script |
|---|---:|---:|
| Complete traces correct | 60/60 | 60/60 |
| Events matching the reference | 1,299 | 1,299 |
| Reductions and cancellations accepted | 84 | 84 |
| Later physical verifications accepted | 57 | 57 |
| Pairs released immediately | 1,404 | 1,404 |
| Pairs released after a later check | 943 | 943 |
| Pairs still held at the end | 534 | 534 |
| Repeated receipts handled once | 84 | 84 |
| Short pickups blocked | 54 | 54 |
| Stale writes blocked | 36 | 36 |

## Work including setup

Each tool imported six numbers per shift, 360 in total. Neither required copying those numbers from the existing record. The 543 accepted changes contained 693 meaningful quantity fields, including 489 count fields and 204 reservation or change choices. The [worksheet notes](sheet-notes.md) describe what the script supplies. A prefilled field can still require a human decision. We did not observe 693 keystrokes or measure labour. Neither arm had a demonstrated work advantage. The earlier [browser trial](../rescue/README.md) measured actions in another workflow.

## What ran

Two independent GPT-6.3 Astra agents designed the [workload and reference](case-notes.md) and [formula workbook](sheet.cjs). Three others ran separate 20-pair blocks. The first block stopped on case 9 before saving a log. The planner’s least-change order covered a request for 118 with room for 142, while another order allowed 202. The [first bridge](initial-bridge.txt) rejected this legitimate difference. The [correction](../../src/bridge.mjs) transfers the optimum and the interface calls out reordering when the limits differ. An additional fresh agent reran that block. The [initial](initial.sha256) and [release](freeze.sha256) manifests differ only for the bridge. All cases stayed fixed. All three final blocks reproduced after correction. The headline describes that corrected replay.

These were local, serial, scripted events. The [runner](run.py) builds a planner state, executes the solver and transfer function, then runs the Lambda transition locally. The spreadsheet imports the same values and uses a synchronous writer and ID journal. The [audit](audit.py) compares status, revision, free stock, both holds and all ledger fields at every step with a [separate scheduling and ledger reference](oracle.py). A physical verification in this test is a supplied observation. The [inputs](cases.json) and logs for [1–20](block1.json), [21–40](block2.json) and [41–60](block3.json) contain no customer records.

## Replay locally

From a checkout with the recorded line endings use Node 22+, Python 3.12+ with boto3 and the locked study dependencies. No AWS credentials are needed.

```sh
npm ci --prefix study --ignore-scripts
node study/release/sheet-test.cjs
python -B study/release/run.py 1
python -B study/release/run.py 2
python -B study/release/run.py 3
python -B study/release/audit.py
```

## Separate live checks

Six new AWS rooms each received a pickup request and either a cancellation or a reduction from the same revision. Two threads started together. In all six, one change committed and one returned stale, with both responses showing the same new state. Pickup won twice, cancellation twice and reduction twice. The [log](live.txt) shows status, revision, free sets, first desk holds and issued sets. The [optional driver](live.py) requires your own TEAM_TEST_URL and TEAM_TEST_ORIGIN and uses 30 requests. These six races do not establish reliability under load.

In connected Chrome we carried the plan over without retyping, stopped an old preview, reduced 60 to 58, confirmed pickup, verified one held pair, retried it, reserved one at B and cancelled it. A second view saw 58 out and one still held after refresh. The first two walkthroughs stopped waiting for an update and then matched hidden help text. The final walkthrough waited for refresh and checked the visible ledger. At 390 px the case 9 example showed 142 and 202, the input held 118, and the page fit the viewport. An inconsistent transferred maximum blocked the exercise.
