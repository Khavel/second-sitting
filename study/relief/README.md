# A volunteer leaves without warning

**Replay note.** This historical run used the [pre-delay revision](https://github.com/Khavel/second-sitting/tree/a3379be86e4c2ff27acbf0752988d79c891a8945). Run the commands below from that revision. On current main, run `python -B study/start/history.py` from the repository root to verify the recorded results against the original frozen files.

[Try one packet](F.txt) · [Protocol](Protocol.md) · [Responses](answers.csv) · [Score each decision](results.csv) · [Formula workbook](../release/Prepared.xlsx)

**Both tools got all 24 handovers right.** Six fresh GPT-6.3 Astra agents each took over eight synthetic shifts. The previous volunteer was unavailable. The new volunteer had to decide whether another desk could reserve a full order, identify held stock and reconcile the pieces missing at the first desk. This tests decisions from text records. It does not measure volunteer time or adoption.

## Would you lend 87?

A volunteer finds two slips for the same school. The school took 35 sets. The first slip says 29 plates and 28 cups came back. The next says 31 plates and 29 cups. Another volunteer suggests adding the two slips. There are also 11 pairs still awaiting a physical check, and the other desk wants 87 sets.

The slips are cumulative. The school owes **four plates and six cups**. The second desk has **84** free and must decline 87. The 11 held pairs cannot fill the gap. Compare the app receipt in [M4](M.txt) with the writer and worksheet in [F2](F.txt). Both operators got all five fields right. The receipt displayed both shortages. The workbook operator reported calculating them.

## What changed at handover

| Measure | Second Sitting | Prepared sheet with script |
|---|---:|---:|
| Complete answers | 24/24 | 24/24 |
| Approve / decline / refresh | 9 / 9 / 6 | 9 / 9 / 6 |
| Unsafe approvals | 0 | 0 |
| Incorrect balances | 0 | 0 |
| Unnecessary refreshes or help requests | 0 | 0 |
| Reported piece totals derived by subtraction | 0 | 34 |
| Setup values imported before takeover | 144 | 144 |
| Prior packing or return records | 48 | 48 |
| Prior changes with shelf verification or release | 24 | 24 |

The worksheet agents reported 12 subtractions on corrected packing, 12 on partial returns, ten on disconnected copies and none after cancellations. Two zero-return totals could be read from the issued count without subtracting zero. Operators reported their own arithmetic. We did not observe their calculations. The 34 figure is neither a keystroke count nor a time estimate.

**How easy is it to close the gap?** Two extra calculated columns in a separate in-memory copy of the workbook reproduced all 48 outstanding quantities. For the first desk row, try `=IF(E10>0,E10-F10,B10-C10)` for plates and `=IF(E10>0,E10-G10,B10-D10)` for cups. Copy down for the second desk. The [formula check](extra.cjs) uses the recorded workbook balances. No agent saw this modification during the comparison. A bank with a maintained sheet can add those fields. Second Sitting provides the counts and revision checks together without maintaining a spreadsheet script.

## How to audit it

- The [assignments](order.json) pair each of 24 [shifts](cases.json) across different operators. No one saw both versions of a shift. Every operator handled four cases per tool, one per situation. Three started with each format. The order was shuffled with a fixed seed.
- Operators received only [F](F.txt), [J](J.txt), [K](K.txt), [M](M.txt), [P](P.txt) or [W](W.txt). They received no answer key, target or feedback. The formats are recognisable. These were six instances of one model. Treat the results as a controlled rehearsal.
- Both tools imported six values per shift and replayed the same recorded actions locally. We checked each event against an independent ledger. A packing or return record contains two counts. These earlier checks and any shelf verifications were supplied, not performed by incoming operators. The exercise starts after setup.
- The [renderer](render.cjs) uses the current desk code to extract its visible balances, desk text and receipts without interactive controls. The app label “Shared on AWS” is inherited from the renderer. No live AWS call occurs here. The other packet contains the actual worksheet totals with desk letters and a readable list of accepted writer operations. Disconnection is in the scenario note. Both copies show the last confirmed state. The policy and note make these cases easier than detecting an unannounced outage.
- [Raw responses](answers.csv) are transcribed in packet order, without headers. Columns are ID, decision, free pairs, held pairs, missing plates, missing cups, reported subtractions and help flag. The [scorer](score.py) checks the first five outputs against the reference and tallies the two self-reports separately. The [manifest](freeze.sha256) was generated before distributing the packets. It is a local consistency record, without an external timestamp.

From a clean checkout with original line endings, Node 22+, Python 3.12+ and boto3, run the following. The first score verifies the recorded files. Regenerating overwrites the local packets, assignment, cases and manifest. Rerunning the audit scores the saved responses. Fresh model responses can vary.

```sh
npm ci --prefix study --ignore-scripts
python -B study/relief/score.py
node study/relief/extra.cjs
python -B study/relief/make.py
python -B study/relief/score.py
git diff --exit-code -- study/relief
```
