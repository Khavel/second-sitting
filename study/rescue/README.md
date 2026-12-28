# How many bookings could the next volunteer save?

Four of six in each arm. Both teams kept all four feasible bookings at their original times using the minimum 79 extra pieces. Both stopped twice. Both took **111 actions**. The planner removed 12 manual queue entries without improving the rescue count. No people or physical loans were involved.

[Earlier film showing the one-tumbler difference](https://youtu.be/0dOCWOPiEC4?t=97) · [Results](results.csv) · [Inputs](cases.json) · [Protocol](Protocol.md) · [Chrome traces](traces.json) · [Independent check](audit.py)

## What happened on the desk

The school has left. A closure stopped the station before any returns were checked. A fresh operator counts the shelf and has limited spare stock of one type. They must keep the original collection time or hold the pickup. No cancellations, changed promises or undoing the school loan.

| Case | Sets out | Only spare stock allowed | Minimum needed | Feasible queues at limit | Both decisions | Workbook actions | Planner actions |
|---|---:|---|---:|---:|---|---:|---:|
| 1 | 60 | 26 tumblers | 23 | 108 | Serve | 20 | 22 |
| 2 | 55 | 20 plates | 21 | 0 | Hold | 15 | 13 |
| 3 | 42 | 20 tumblers | 20 | 36 | Serve | 23 | 22 |
| 4 | 46 | 32 plates | 32 | 384 | Serve | 21 | 21 |
| 5 | 41 | 19 plates | 21 | 0 | Hold | 12 | 12 |
| 6 | 61 | 9 tumblers | 4 | 112 | Serve | 20 | 21 |

Case 3 was the narrowest rescue. The spreadsheet operator found 1425763. The planner retained 1452736. Each order kept the booking with 20 spares. One fewer tumbler would have blocked every order.

| Work across all six | Prepared workbook | Second Sitting |
|---|---:|---:|
| Import through sharing | 42 | 39 |
| Receive through completion or hold | 69 | 72 |
| Fills including orders | 49 | 36 |
| Control activations | 62 | 75 |
| Total | 111 | 111 |
| Including the planner's desk tab switch | 111 | 117 |
| Manual queue fills, already counted | 12 | 0 |
| Simulated sets issued | 305 | 305 |

## How we tested

Eight fresh GPT-6.3 Astra operators worked in Chrome. Each opened or received three shifts in one arm. The operators had their own tool and task instructions, without solution keys, suggested queues, expected outcomes or the other team's results. We replaced assignments that declined before opening a case. No attempted cases were dropped. Openers pasted identical seven-crate registers, corrected a signed amendment, confirmed stock and issued the maximum school loan. Three blanks and three plausible errors were seeded. Only a source check catches plausible errors. Receivers got the actual shared workbook or generated desk link and the new constraints.

The [prepared workbook](../browser/Prepared.xlsx) used its Excel formulas in a local browser editor with xlsx-calc, a full queue per fill, a dedicated spare field, unlimited manual trials and no search script. Extra stock increased the relevant input before calculation. The planner ran the compiled pages. Both arms used the same local Chrome wrapper. We disabled clipboard writing during the trial and passed displayed links directly. No optional cloud calls. One bulk paste counts as one fill even if Chrome emitted several input events. Opening URLs, reading, switching tabs, agent reasoning, elapsed time and transferring the link were excluded. We counted all accepted fills and activations including redundant ones. Two held desk runs ended after a spare field edit, so the last recorded view is the hold before the edit. The log shows the attempted limit and no release. Independent enumeration verifies infeasibility.

This is a deliberately difficult sample with two cases below threshold, two exactly at threshold and two above. It cannot establish field frequency, volunteer time saved or an advantage over a spreadsheet equipped with search. Agents had no time limit. There were no human participants. For a routine shift I would keep a working spreadsheet. For an interruption, the benefit is an explicit fallback with an exhaustive check and a queue the next person can follow.

## The shorter path, measured separately

In the [original trial](../browser/results.csv), opening took 11 actions and a blocked receipt took 6. Here opening took 6 or 7. One opener also checked the alternative planner box each time. Every receiver pressed Compare manually. The measured build still displayed the manual comparison after automatic comparison and the resume button after an edit. I fixed that visibility issue after the trial. No recorded action was subtracted.

I then replayed [the original shift 3](https://main.d1y5r7za0sxewu.amplifyapp.com/desk#carry=WzEsIld6RXNJbk5sZEhNaUxEYzRNQ3d4TVRrc01USXlMRFE1TENKd1lXbHlJaXhiV3pnMU5pd3hORGdzTVRNM1hWMHNXMXNpWVNJc05qY3NNQ3c0TVRVc01UZGRMRnNpWVNJc016RXNOQ3czT0RZc01UWmRMRnNpWVNJc05URXNOQ3c0TURNc01UWmRMRnNpWWlJc05Ea3NNeXc0TVRrc01UWmRMRnNpWWlJc05EWXNNQ3c0TURnc01URmRMRnNpWWlJc016WXNNeXc0TVRNc01UaGRMRnNpWWlJc05qSXNOQ3czT0Rjc01UbGRYVjAuMTQwMzI1Ni43ODAuNDkiLDAsW10sMixbWyJvIiwtMSwtMSw3ODAsMTE5LDEyMiwtMV0sWyJlIiwtMSwtMSw3ODAsLTQ5LC00OSwtMV0sWyJyIiwxLDc4Niw4MDIsMjcsMCwtMV0sWyJyIiw0LDgwOCw4MTksMCw0NiwtMV0sWyJyIiwwLDgxOSw4MzYsNjcsMCwtMV0sWyJyIiwzLDgzNiw4NTIsMCw0NiwtMV0sWyJmIiwwLC0xLDg1NiwtMTQ4LC0xMzcsLTFdLFsiciIsMiw4NTIsODY4LDQ3LDAsLTFdLFsiciIsNSw4NjgsODg2LDAsMzMsLTFdLFsiciIsNiw4ODYsOTA1LDAsNTgsLTFdXV0) on the final local build. Its two stages took **6 + 4 = 10 actions** instead of **11 + 6 = 17**. I tested opening and receipt separately with the same original record and handover. This is a guided path check, separate from the six blind pairs above.

1. Paste the third CSV from the [original cases](../browser/cases.json), correct C1 Held to zero, verify and start the 49-set checklist, confirm count and time, confirm school collection, copy the link.
2. On receipt, enter 65 plates, 66 tumblers and 13:20. [Confirm the recount](recount.png). Stop on hold.
3. As a separate what-if, try [12 tumblers](twelve.png) and then [13](thirteen.png) with no extra plates. Only 13 meets the 14:16 booking. A four-minute delay needs consent. The [original audit](../browser/audit.py) checks these thresholds.

## Reproduce the checks

From the current repository root use `python -B study/rescue/audit.py --logs-only` for the historical traces and source fixtures. The planner transfer changed the page. For the historical HTML hashes, build [the earlier release](https://github.com/Khavel/second-sitting/tree/3ecb895ed11ebc77cfdba98717e20a3b0f1edd2c) with `node scripts/build.mjs` and run `python -B study/rescue/audit.py` there. The standard-library audit checks the frozen inputs, amended records, approved loans, recorded orders, stock limits, completions, holds and action counts. It independently enumerates 5,040 orders at both stages. If dist is present it removes the one post-trial CSS rule in memory to compare against the [measured hashes](freeze.sha256). The [generator](new.mjs), [recorder](observe.js), [local host](host.cjs) and [Chrome wrapper](trial.ps1) document the test environment. The wrapper requires the original dedicated Chrome tooling. The audit needs neither Chrome nor cloud access.
