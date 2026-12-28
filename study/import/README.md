# Nine held tumblers changed the answer twice

[Play register 2](https://main.d1y5r7za0sxewu.amplifyapp.com/#register-case) · [Import another register](https://main.d1y5r7za0sxewu.amplifyapp.com/#register) · [Download an example](../../examples/Register.csv)

The sheet says zero held in crate C4. The clerk says nine. The first estimate is **45 sets now**. Put **9** in **F7**. The first queue can now support only **36**. Changing the queue lets **44** leave and keeps the 14:24 booking. This is a simulated case. The note supplies the missing fact.

The first queue checks C3, C4, C2, C5 and C7 in time. After correction those crates add 137 plates and 102 tumblers to the 118 plates and 85 tumblers on the shelf. Reserving 187 plates and 151 tumblers leaves 68 plates and 36 tumblers. The new queue starts C3, C2, C1, C5, C7. It finishes those five by 14:19, leaving 68 plates and 44 tumblers after reserving the booking.

## What eight operators decided

Eight independent GPT-6.3 Astra sessions handled three simulated registers each. Operators were blind to other answers and the grading key. They saw their own tool and a clerk’s note. Four used a [formula sheet](Register.xlsx), four used the actual [register validator](../../src/register.mjs) and [solver](../../src/solver.mjs). Both began with the same populated records. No correct order was supplied. Each had to reconcile the register, protect the sole confirmed pickup and issue as many sets as possible up to the request. They could ask for recalculations by hand. No generated queue search was allowed outside the tool.

| Observed across the same 12 records | Formula sheet | Import |
| --- | ---: | ---: |
| Correct final decisions | 12 | 12 |
| Correct stops for missing evidence | 2 | 2 |
| Unsafe releases | 0 | 0 |
| Distinct confirmed repairs in final answers | 8 | 8 |
| Adapter calls | 11 | 10 |
| Candidate queues returned to operators | 12 | 10 |
| Calls with a correction, including repeats | 9 | 8 |

Independent Python scoring tried all 5,040 permutations on each of ten resolvable cases. All had a positive feasible release. Two further records lacked a confirmed count or time. Everyone stopped on both before requesting a calculation. The trial shows a tie on a small challenge set. It cannot establish an accuracy advantage. The two conditions differ in both validation and scheduling, so we cannot isolate either effect.

All eight final packets were retained. Some sessions needed the scope clarified before they could access the assigned packet. For T and U, I relayed the unchanged packet and ran their requested calculations, then returned the unedited output. Another attempt to open T ended before viewing any data. No operator was replaced after seeing a case or giving an answer. The operators worked through text adapters. They did not interact with a browser or physical inventory.

## Separate check of the raw records

The agents could repair a row before calling the importer. To isolate automatic checks I replayed all 12 **before** repairs. Six had a structural error. All six were blocked, including the two unresolvable records. Four wrong entries were legal numbers. All four passed, as did two clean registers. On case 2 the wrong count mattered by nine sets in the original queue. On case 12 the original queue changed from 54 to 52 but replanning restored 54. On case 7 the requested amount itself changed. On case 4 the correction left the answer unchanged. No general error rate can be inferred.

This motivated a new comparison in the review screen after the experiment. It recalculates the first proposed order with edited numbers before searching again. An extra check compares the experimental parser and scheduling adapter with the current source. The UI additions were outside the blind run.

## Would I leave a working spreadsheet?

The [original counting rules](Protocol.md) include source checks, setup, corrections and recording the decision. For 12 registers each side has 108 row checks, eight repairs and 12 final marks. The formula sheet starts with the printed queue and ready formulas. We counted 68 changed queue cells across the trials, including returning to a chosen order. That gives **196** estimated actions, or **141** with one paste per new order. The original menu route added six controls for each register and two confirmations for each of ten valid records. That gives **220**.

On the ten resolved records alone the counts were 176, 121 and 188 respectively. The 68 changed cells describe a reconstruction from the chosen orders. The operators actually supplied entire orders in text. The counts also assume a single pass through the rows, no separate write-back to another system and no time cost for deciding an order.

After seeing these results I added direct paste to the open planner. Selecting, copying and pasting replaces six setup actions with three. Using the same traces yields **184** across 12, or **196** counting one switch to the planner per record. These are post-experiment estimates. A bulk-paste spreadsheet still wins. In practice, use the importer for an independent queue check or to create a handover when you have compatible counts but no scheduling formulas. The seven-column format has a setup cost if your records do not already match it. Neither group measured human effort, adoption or time.

## Import format

Paste a rectangular selection with headers into the planner, or open a UTF-8 CSV or TSV file up to 32,000 bytes. Excel and Sheets users can copy displayed cells. A native XLSX file is not accepted. The header names must match the template in any order. Separators may be tabs, commas or semicolons. Use plain values with no thousands separators, formulas, embedded delimiters or line breaks inside cells. Row identifiers start with Ready, then Pickup1 through at most Pickup3, then C1 through at most C8 in queue order. Times are 24-hour HH:MM on one day. Each crate has exactly one positive quantity, zero of the other type, held pieces and 1–90 minutes. Enter zero explicitly where required. Leave irrelevant fields empty. The app uses its displayed column order for cell addresses and never writes back to the original. Check for omitted final rows and plausible mistakes yourself.

## Audit

[Protocol](Protocol.md) · [Pre-run hashes](freeze.sha256) · [Cases and clerk notes](cases.json) · [Decisions](answers.txt) · [Line-by-line results](results.csv) · [Spreadsheet adapter](run.cjs) · [Independent score](score.py)

From the repository root run `cd study`, `npm ci --ignore-scripts`, then `cd import`. Run `node verify.mjs` to replay the 21 calls in the eight calls-*.jsonl files and show the before-and-after values. Run `python -B audit.py` to verify the frozen files and recompute results.csv. Preserve the tracked line endings for byte checks. The frozen cases.json was generated with Windows line endings. The pre-run register.mjs is stored here as frozen-register.mjs for byte comparison only. Its original location was src. The [example workbook](Register.xlsx) is the populated formula view for case 5, using minute-of-day inputs. Edit A5:A11 with each ID once. The harness constructs the equivalent workbook separately for each proposed order and recalculates it in memory. Use `node run.cjs K` to see a packet or `node run.cjs K 1 D3=157 1234567` for one candidate. Do not set REGISTER_RECORD during replay.
