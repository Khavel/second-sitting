# Prepared spreadsheet comparison

The baseline uses a formula workbook and a synchronous Node writer. Run `node sheet.cjs --prepare` to rebuild Prepared.xlsx and `node sheet-test.cjs` to run the independent smoke tests. For comparison, pipe the JSON array of shifts to `node sheet.cjs`. Each shift starts from a fresh workbook and empty accepted-ID map. The writer emits one nested array of snapshots per shift. The input contract assumes whole-number quantities and minutes, a valid five-field plan, and six numbers per event.

## What gets prefilled

The writer transfers opening pairs, firm pairs, deadline, tumbler arrival and minutes per crate into A2:E2 and requested pairs into K2 in one import. All six can be prefilled. That requires zero manual retyping when a source record exists. L2 checks if the initial request fits the current free stock. It never substitutes the initial request for the quantity in a later reservation event. The station start of 840 minutes and crate size of 60 are template defaults.

IDs, observed revisions, desk identity and operation codes can come from the client. The driver supplies every event, including its original revision, through A14:F14. G14 records the writer's accepted-ID lookup. The workbook calculates availability in I2, validates and prioritises actions in row 20 and projects both desks in rows 23–24. The writer commits those rows and the new revision only on success. A cancellation leaves prior held stock intact. Issued and returned quantities remain unavailable for the shift.

## Decisions and observations still required in real use

| Action | Quantity inputs | Operator judgement |
| --- | --- | --- |
| Reserve | One, potentially prefilled | Confirm the amount and desk |
| Pack | Two | Count plates and tumblers separately |
| Issue | None | Confirm the handover |
| Return | Two | Count cumulative returns separately |
| Reduce or cancel | Two | Choose complete pairs kept, then independently check the released pairs on the shelf. Enter zero kept to cancel |
| Clear a hold | One | Physically verify that many complete pairs at the selected desk |
| Refresh or simulated disconnection | None | No quantity choice |

Unused fields can default to zero. Prefilled values still need review. The scripted comparison involves no human typing or measured decision time. The writer serialises a single in-memory queue, with no cross-process locking, durable journal, real network or simultaneous editors. Offline output hides both desk and hold data and reports revision and availability as −1. The local tests cover two isolated 35-event sequences and six timing boundaries. They use independent examples, without the app, scoring fixtures or reference outputs.
