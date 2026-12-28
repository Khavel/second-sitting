# Can the next volunteer finish the shift with one link?

[Updated receipt](r8.png) · [Earlier receipt](b8.png) · [Workbook receipt](a9.png) · [Full interaction records](traces.json) · [Test plan](Protocol.md)

The first volunteer records the group's answer and closes the browser context. A different, isolated Chrome context opens the link. The replacement needs to finish a pickup or cancel with consent, enter the physical recount and identify any gap. Both tools carried the decision through every changeover. Both required **63 browser inputs across six shifts** after a small change to Second Sitting. The app saved one disclosure click on each of its three cancellations compared with its original version.

The clearest operational difference came from [when to start the next crate](window.md). The same driver call can require a one-minute or ten-minute extension. Either team can adopt the waiting policy. The tests below measure how much work it takes to pass the decision on.

## Matched browser runs

| Across six shifts | App · job 18 | Prepared worksheet | App · job 19 |
|---|---:|---:|---:|
| Confirmed after handover and final refresh | 6/6 | 6/6 | 6/6 |
| Initial setup and recording through response | 48 | 48 | 48 |
| Inputs by replacement, including final refresh | 18 | 15 | 15 |
| Inputs total | 66 | 63 | 63 |
| Register entries repeated by replacement | 0 | 0 | 0 |
| Extra attempts | 0 | 0 | 0 |
| Navigations, counted separately | 12 | 12 | 12 |
| Link transfers by harness | 6 | 6 | 6 |
| Local server starts under this protocol | 0 | 6 | 0 |
| Operator accounts required | 0 | 0 | 0 |

Job 18 and the prepared worksheet alternated first position by matched pair. After reviewing the first results I changed only the app's front end. Job 19 opens the adjustment fields when a refusal leaves a shortage. The physical count starts at zero and the operator still confirms the cancellation. A handover summary identifies the school at the top. I repeated all six app cases with the same instructions. The workbook column is the original matched control.

| School request | Later group's decision | After transfer | Gap | First app / sheet / updated app trace IDs |
|---|---|---|---:|---|
| 60 | Accept | Issue 60, cover 180 at 15:31 | 0 | j3 / u5 / e2 |
| 50 | Decline | Cancel 50, cover 200 of 210 at 15:30 | 10 | b8 / a9 / r8 |
| 46 | Accept | Issue 46, cover 240 at 15:31 | 0 | h1 / z2 / k7 |
| 60 | Decline | Cancel 60, cover 180 at 15:30 | 0 | f4 / s6 / i6 |
| 50 | Accept | Issue 50, cover 210 at 15:31 | 0 | n7 / m3 / w4 |
| 46 | Decline | Cancel 46, cover 226 of 240 at 15:30 | 14 | p8 / t5 / v9 |

Each outgoing operator pasted once, confirmed opening, reserved, entered two counts, checked packing, reported the delay and recorded a response. Each incoming operator confirmed pickup or entered a recount and confirmed cancellation, then refreshed. The first app required opening **Reduce or cancel** too. No fresh account, installation or deployment was timed. Each browser context started empty. The worksheet process stayed running after the original browser closed. Each new shift used a fresh process by design. With an existing host, neither operator would have a start command. Human link distribution was simulated in memory. The app has an internet-accessible shared link and the workbook used loopback on the same machine. Neither physical device separation nor simultaneous independent users were tested.

## What did a replacement understand?

Six fresh GPT-6.3 Astra readers saw two full mobile screenshots each, without the input register, expected results, other responses or feedback. Reader pairs in presentation order were j3/a9, u5/p8, h1/s6, z2/b8, n7/t5 and m3/f4. The tools were identifiable. Readers saw the final result after the scripted action, separate from the browser operations.

All twelve answers identified the correct deadline, quantity owed, gap, transaction and size. **All six readers qualified the earlier app's attribution to the school.** The receipt said only Desk A. Using a strict requirement to identify the school unambiguously, the original app had zero unqualified readings and the worksheet six. All four screens with a residual gap led to advice to arrange outside cover.

For the follow-up, three different readers saw the updated app only, in pairs e2/r8, i6/k7 and w4/v9. All six readings identified the school, its transaction, the promised quantity, deadline and gap without qualification about identity. Both shortages led to instructions to find the required sets elsewhere. One reader used conservative hold language even for a covered booking pending inspection. This small, nonrandom interpretation check cannot establish a change in human error rates.

## Reproduce

From the repository root with the study dependencies installed, run:

```sh
node study/link/book.cjs --test
python -B study/link/window.py
python -B study/link/check.py
```

[check.py](check.py) audits the saved logs, timing counts and protocol hash. [book.md](book.md) explains the workbook. For an independent live repeat use your own deployment and one fresh loopback process per sheet case. [trial.js](trial.js) is a Playwright CLI run-code function for an existing Chrome connection. Provide the configuration object at the INPUT marker, with app and yes booleans, base set to the planner register URL or local workbook root, numeric q, synthetic csv, a short alphanumeric id and retest true for job 19. Supply [register 1](../start/1.csv), [register 2](../start/2.csv) or [register 3](3.csv). Create work/link for output. The original run always opened the app disclosure on refusal. The published runner checks whether the field is visible first so it can also replay the update. The follow-up also captures the handover summary. Do not log or publish a live edit link.

This is a scripted browser comparison with a custom XLSX adapter, followed by a separate screenshot reading exercise. It provides no estimate of human time saved, deployment labour or superiority over a hosted spreadsheet service.
