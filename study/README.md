# Can you still serve 187 people?

The first group took 20 sets. The next volunteer finds five fewer tumblers than the slip shows. At 15:04 there are 115 plates and 75 tumblers on the shelf. Seven crates remain. One station. **Can you keep the 16:08 pickup without borrowing any pieces?**

[Try the spreadsheet](https://github.com/Khavel/second-sitting/raw/refs/heads/main/study/Orders.xlsx) · [Open the same handover in Second Sitting](https://main.d1y5r7za0sxewu.amplifyapp.com/desk#carry=WzEsIld6RXNJbk5sZEhNaUxEZzVNQ3d4TURVc01UQXdMREl3TENKd1lXbHlJaXhiV3prMk9Dd3hPRGNzTVRnM1hWMHNXMXNpWVNJc016QXNNQ3c0T1RBc01UQmRMRnNpWVNJc01qVXNNQ3c1TXpjc01UWmRMRnNpWVNJc05qQXNNQ3c1TURZc01UVmRMRnNpWVNJc09EQXNNQ3c1TWprc01UWmRMRnNpWVNJc05UVXNNQ3c1TURBc01UVmRMRnNpWWlJc05qVXNNQ3c1TURRc01UQmRMRnNpWWlJc05EQXNNQ3c1TXpZc01UWmRMRnNpWWlJc05EVXNNQ3c1TURZc01URmRYVjAuMDI1NzQxNjMuODkwLjIwIiwwLFtdLDMsW1sibyIsLTEsLTEsODkwLDEwNSwxMDAsLTFdLFsiZSIsLTEsLTEsODkwLC0yMCwtMjAsLTFdLFsiciIsMCw4OTAsOTAwLDMwLDAsLTFdLFsiciIsMiw5MDYsOTIxLDYwLDAsLTFdLFsiciIsNSw5MjEsOTMxLDAsNjUsLTFdLFsiciIsNyw5MzEsOTQyLDAsNDUsLTFdLFsiciIsNCw5NDIsOTU3LDU1LDAsLTFdLFsiZiIsMCwtMSw5NjgsLTE4NywtMTg3LC0xXSxbInIiLDEsOTU3LDk3MywyNSwwLC0xXSxbInIiLDYsOTczLDk4OSwwLDQwLC0xXSxbInIiLDMsOTg5LDEwMDUsODAsMCwtMV1dXQ)

**Spreadsheet.** Open **Shift 4**. Change the seven numbers in A8:A14. Use every ID exactly once. G3 is your margin, so zero or higher works. Enter a complete permutation before reading it. The workbook assumes valid IDs and does not check duplicates. Negative ready times mean the crate is already there. A crate counts only after its full check. Start the next one at the later of its arrival or the previous finish.

**Desk.** Choose **Shift Takeover**, enter **115**, **75** and **15:04**, then compare and confirm the recount. Check what would be ready at 16:08 before accepting any changes. This is a simulation.

| ID | Crate | Pieces | Ready | Minutes |
| --- | --- | ---: | --- | ---: |
| 1 | P3 | 60 plates | 15:06 | 15 |
| 2 | T1 | 65 tumblers | 15:04 | 10 |
| 3 | T3 | 45 tumblers | 15:06 | 11 |
| 4 | P5 | 55 plates | 15:00 | 15 |
| 5 | P2 | 25 plates | 15:37 | 16 |
| 6 | T2 | 40 tumblers | 15:36 | 16 |
| 7 | P4 | 80 plates | 15:29 | 16 |

<details>
<summary>Reveal the schedule and both agents’ answers</summary>

The original sheet shows **230 plates and 185 tumblers**. Only 24 of 5,040 full permutations work. The first desk version suggested **2367145**. Check T1 and T3 by 15:25. Wait 11 minutes for T2, finish it at 15:52, then finish P4 at 16:08. That gives **195 plates and 225 tumblers**. The first 20 sets never return to stock.

The sheet-only operator found **2376145**. It also works. P4 starts at 15:29 and ends at 15:45. T2 finishes at 16:01. That solution is ready seven minutes earlier. [The current desk offers both orders](https://main.d1y5r7za0sxewu.amplifyapp.com/desk#room). [See the repeat experiment](second-pass/README.md) for all 24 cases. The results below describe the first version. The sheet-only operator tried four orders in this case and the assisted operator checked one. This was the largest difference in favour of the desk. Most cases tied.

</details>

## Matched experiment

**Both groups made 24/24 correct decisions.** Each recovered all 12 recoverable bookings and held all 12 impossible ones. Neither group made an unsafe promise or reported a wrong balance. There was no material difference in the number of submitted trials.

| Result | Formula sheet | Same sheet plus desk recommendation |
| --- | ---: | ---: |
| Correct and complete records | 24/24 | 24/24 |
| Orders tested after the initial sheet | 21 | 20 |
| Median per case | 1 | 1 |
| Candidates missing the deadline | 8 | 8 |
| Tests on the 12 recoverable cases | 15 | 12 |
| Tests on the 12 impossible cases | 6 | 8 |

The assisted side tried fewer orders in three pairs, more in four and the same number in 17. All three of the extra sheet-only trials on recoverable cases came from Shift 4. Every proposed release was checked in the workbook. A hold could be reasoned out without submitting another order. Incorrect candidates during exploration are different from incorrect final commitments.

## How to interpret this

- Each original printed queue was feasible before the interruption and failed after the recount and restart. In the 12 recoverable cases, at most 5% of all orders worked. The other 12 had enough total pieces but too little time. This is a deliberate stress test, not a sample of normal shifts.
- Sixteen fresh GPT-6.3 Astra sessions handled three cases each, in eight matched blocks. Each received the same starting facts and an initial spreadsheet calculation. One session per block also received the recommendation produced from the carried slip by the released desk logic. No researcher supplied a successful sequence. The formula sheet alone had no search function. It recalculated every valid permutation the operator requested. Neither side could use an external solver or scripts to search.
- The operators could see their own tools. They had no case labels indicating feasibility, paired responses or scoring key. They knew the broader task was a competition experiment. Two needed scope clarification before reading their packets. No substantive answer was rerun. A deterministic grader took only case facts and an answer, enumerating all 5,040 orders per case. The packet assignment and scoring rules were fixed locally before answers, without an external registry.
- Agents used a command to recalculate the same spreadsheet formulas as the downloadable workbook, with no Excel interface. A trial is one submitted queue. The counts omit mental arithmetic, reading, time and the cost of the app’s own search. They do not measure key presses, volunteer performance or time saved. The [full shift comparison](../docs/Work.md) measures separate record keeping. Do not combine those two counts.
- The strongest defensible point is that the desk supplies an auditable feasible order or a hold without requiring a volunteer to design a formula sheet or search it. These data do not show better results than a capable operator with a formula sheet.

## Check the evidence

[Protocol](Protocol.md) · [Instructions](Instructions.txt) · [Actual packets](packets.json) · [Inputs](shifts.json) · [Allocation](allocation.json) · [Answers](answers.json) · [Recalculations](calls.csv) · [Scores](scores.csv) · [Frozen hashes](freeze.sha256)

From the repository root run `python study/trial.py` and `python study/check.py` with Python 3.12. The first rebuilds the draw, validates the trials and writes the scores. The second verifies packet matching, operator confirmations and 24 original file hashes. Cases in allocation.json are zero-based. Workbook tabs and score rows start at 1. In scores.csv, aid 0 is the sheet alone and aid 1 adds the released recommendation.

The optional worksheet harness is separate from the deployed site. Inside study run `npm ci --ignore-scripts` and `node sheet.cjs --check` to verify 96 calculations. The sheet uses SheetJS and xlsx-calc, with versions locked in this folder. To regenerate the operator views in an empty scratch folder, run the installed sheet.cjs with `--prepare` from that folder. Prefix each text with Instructions.txt, replacing PACKET with its label. The operator helper logs each valid trial in its working directory. Replaying a different operator’s thought process is outside the scope of the scripts.
