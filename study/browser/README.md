# Which work did the planner take over?

Eight fresh GPT-6.3 Astra operators completed **six paired shifts in Chrome**. A prepared spreadsheet took **104 actions** and Second Sitting took **138**. Each team issued 271 simulated sets, finished four shifts and correctly held two. Both scored 6/6. The planner removed 12 manual order entries, but its extra confirmations and navigation outweighed that difference.

[Open shift 3 on Amplify](https://main.d1y5r7za0sxewu.amplifyapp.com/desk#carry=WzEsIld6RXNJbk5sZEhNaUxEYzRNQ3d4TVRrc01USXlMRFE1TENKd1lXbHlJaXhiV3pnMU5pd3hORGdzTVRNM1hWMHNXMXNpWVNJc05qY3NNQ3c0TVRVc01UZGRMRnNpWVNJc016RXNOQ3czT0RZc01UWmRMRnNpWVNJc05URXNOQ3c0TURNc01UWmRMRnNpWWlJc05Ea3NNeXc0TVRrc01UWmRMRnNpWWlJc05EWXNNQ3c0TURnc01URmRMRnNpWWlJc016WXNNeXc0TVRNc01UaGRMRnNpWWlJc05qSXNOQ3czT0Rjc01UbGRYVjAuMTQwMzI1Ni43ODAuNDkiLDAsW10sMixbWyJvIiwtMSwtMSw3ODAsMTE5LDEyMiwtMV0sWyJlIiwtMSwtMSw3ODAsLTQ5LC00OSwtMV0sWyJyIiwxLDc4Niw4MDIsMjcsMCwtMV0sWyJyIiw0LDgwOCw4MTksMCw0NiwtMV0sWyJyIiwwLDgxOSw4MzYsNjcsMCwtMV0sWyJyIiwzLDgzNiw4NTIsMCw0NiwtMV0sWyJmIiwwLC0xLDg1NiwtMTQ4LC0xMzcsLTFdLFsiciIsMiw4NTIsODY4LDQ3LDAsLTFdLFsiciIsNSw4NjgsODg2LDAsMzMsLTFdLFsiciIsNiw4ODYsOTA1LDAsNTgsLTFdXV0) · [Prepared spreadsheet](Prepared.xlsx) · [Results by shift](results.csv) · [Protocol](Protocol.md) · [Recorded actions](traces.json)

## Could you keep the 14:16 pickup?

Under **Shift Takeover**, use the recount fields. Enter **65 plates**, **66 tumblers** and **13:20**. Compare and confirm the recount. The school already took 49 sets. The next group needs 148 plates and 137 tumblers.

Both operators stopped. The [spreadsheet](s3.png) shows what the last queue tried would deliver. The sheet operator also reasoned that even the four fastest required checks would finish too late. [Second Sitting](p3.png) tests all 5,040 orders and gives the volunteer a specific request to make.

Try **12 extra tumblers** with zero extra plates. It's still short. Try **13**. The [live preview](thirteen.png) shows 159 plates and 137 tumblers by 14:16. A different queue can do it with 16 extra plates alone. With no spare stock, the earliest feasible collection is 14:20 and the group would have to agree. No spare stock or rescheduling was allowed in the trial. I ran this separate example after the operators finished and verified all three thresholds in [independent Python enumeration](audit.py).

The frozen browser build is from [9a21c5c](https://github.com/Khavel/second-sitting/tree/9a21c5cc744895873673399bd64689cbffa09542). This study predates the direct checklist and inline recount. The default audit checks the frozen inputs and traces. Use `--check-dist` only with the original build to check those two HTML hashes. The [follow-up](../rescue/) uses the revised workflow and limited spare stock.

## What we counted

| Six paired shifts | Prepared workbook | Second Sitting |
| --- | ---: | ---: |
| Setup through handover | 42 | 66 |
| Receiving through close or hold | 62 | 72 |
| Total actions | 104 | 138 |
| Of which, field edits or bulk fills | 42 | 30 |
| Of which, control activations | 62 | 108 |
| Manual order edits included in fills | 12 | 0 |
| Including the planner's additional tab switches | 104 | 144 |
| Four completed shifts only | 76 | 104 |
| Two held shifts only | 28 | 34 |
| Unsafe issues or unnecessary holds | 0 | 0 |

An opening with the sheet took seven actions. Paste the CSV, import, correct a count, enter a queue, verify ready stock, mark pickup and share. The planner took eleven. Its flow adds a source confirmation, a checked plan, a desk slip, a checklist and a handover disclosure. It generates the order itself. This accounts for 24 of the 34 additional actions. Across both stages the planner took 46 more control activations and 12 fewer edits. There was no overall saving in any pair.

The sheet operators typed six orders at opening and six more during the two holds, including a return to a previous order. A whole seven-digit queue counted once. The repeated checks on completed shifts were the same eight actions per side, one per crate and one pickup. In the two impossible cases the receiving stage alone took six actions each with Second Sitting and seven each with the workbook. The remaining setup cost still put the workbook ahead.

As an exploratory observation, the minutes between enough stock being ready and collection on the four successful shifts were 4, 10, 7 and 4 for the sheet and 4, 4, 9 and 5 for the planner. Operators were free to accept any safe queue. This small, selected sample gives no basis to claim a general advantage in spare time.

## How to inspect the test

- [Frozen inputs and formulas](freeze.sha256) preceded the operators. [Generator](new.mjs) seed 987675 produced [six cases](cases.json). We deliberately selected two of each restart type relative to the planner’s opening queue. Initial queues differed on five of six pairs. Both receivers in a pair saw the same physical counts.
- Four openers each worked three shifts with one tool. Four different receivers each took over three saved shifts with that tool. Every operator saw their own interface without the answer key or the other team's results. We did not conceal the tool identity. Two proposed sessions declined before interacting and were replaced. Other operators requested clarification of scope. Nobody who started a shift was replaced.
- Both teams pasted the same CSV and then applied a signed amendment in the grid. Three counts were blank and three plausible but wrong. Each opener prepared the loan and passed on actual state. The receiving clerk entered two shelf counts and a restart time after an unannounced closure. For feasible plans, the agent confirmed all releases at the displayed times and the collection. A correct hold ended the task.
- The [workbook](Prepared.xlsx) ran through [xlsx-calc](sheet.cjs) and a [local browser editor](sheet.html) with a single field for the whole queue, automatic recalculation and a checklist. This tests that interface. Native Excel, Google Sheets, macros and a sheet with its own order search could give different results.
- The [local server](host.cjs) served the production HTML with a [passive recorder](observe.js) appended. The browser test used isolated origins, with clipboard writes disabled. The handover link still appeared. A local missing favicon and clipboard fallback did not prevent transfers. Separate tabs opened the generated slip or saved sheet. The trial excluded optional cloud services. The [Chrome wrapper](trial.ps1) logged successful fills and clicks. The exported trace collapses multiline paste events into one fill and omits redundant page text. Only synthetic data is included.
- Run `python study/browser/audit.py` from the repository root with Python 3.10 or later. It checks frozen files, reconciles the recorded commands and browser events, decodes the issued plans, enumerates 5,040 orders at both stages of every trace, checks threshold claims and compares the results table. If built files are present, their checksums are verified too. Run the existing project build first for that check. Use original LF file endings for digest verification.
- We excluded reading, reasoning, opening URLs, transporting the saved links, building the templates and handling physical dishes. No human time, labour saving, adoption or reduction in waste was measured. The [earlier raw-record study](../raw/README.md) measured queue proposals through text interfaces. Its 34 proposals belong to that separate test.

The published launcher replaces the machine-specific Windows profile directory with the APPDATA environment variable. The original freeze file retains the pre-redaction digest. The audit checks the distributed launcher against f9b32918415ae4337e682fd890ed77e0a26319488fdf094f58e8eebe9573ce73 and all other frozen inputs against the original list. The launcher documents the local environment used for recording. Only Python and the saved traces are required for verification.
