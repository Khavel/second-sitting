# Should the station start another crate at 14:40?

**If collection can move from 15:30 to 15:35, waiting for cups keeps both orders feasible in 18 of 63 fixed cases. Starting the third plate crate keeps both feasible in 0.** The 18 cases are the six arrival minutes from 14:50 through 14:55 across three plans. In the other 45 cases neither decision meets that cutoff. A later collection still requires agreement.

## Try the 14:51 case

Start with 120 checked pairs, a firm order for 180 and a school reservation for 60. Keep the reservation intact. Cups are due at 14:50. A single station processes 60 pieces of one kind in 20 uninterrupted minutes.

1. Process two plate crates from 14:00 to 14:40. At that point there are 240 plates and 120 cups. The next 120 cups complete the two orders.
2. Wait for cups. If they arrive at 14:51, the two cup crates finish at 15:11 and 15:31. Ask for one extra minute.
3. Replay with a third plate crate already started at 14:40. It runs until 15:00. The cup crates finish at 15:20 and 15:40. This requires ten extra minutes.

At 15:30 both routes are still 60 pairs short. The nine-minute difference matters because only the first route fits a five-minute extension. With a hard 15:30 deadline neither works for this arrival.

## Full comparison

The three plans use (opening pairs, firm order, school order) of (120, 180, 60), (140, 210, 50) and (166, 240, 46). Each needs exactly 120 more pairs. Each is tested with cups scheduled at 14:50 and arriving every whole minute from 14:50 through 15:10 inclusive. Each cell counts cases out of 63. A finish exactly at the cutoff qualifies. The two policy columns include ties.

| Extra minutes allowed | Wait after two | Start third | Both policies fit | Neither fits |
|---:|---:|---:|---:|---:|
| 0 | 3 | 0 | 0 | 60 |
| 1 | 6 | 0 | 0 | 57 |
| 2 | 9 | 0 | 0 | 54 |
| 3 | 12 | 0 | 0 | 51 |
| 4 | 15 | 0 | 0 | 48 |
| 5 | 18 | 0 | 0 | 45 |
| 6 | 21 | 0 | 0 | 42 |
| 7 | 24 | 0 | 0 | 39 |
| 8 | 27 | 0 | 0 | 36 |
| 9 | 30 | 0 | 0 | 33 |
| 10 | 33 | 33 | 33 | 30 |

Waiting finishes earlier in 30 cases, with three cases for each advantage from 1 to 10 minutes. The remaining 33 tie. Once cups arrive at 15:00 or later the third crate is already finished, so both policies can start cups immediately. At a ten-minute tolerance both policies fit the same 33 cases, even though their earliest times can differ.

## Reproduce and inspect

Run `python -B window.py` from this folder with the project's Python environment. [window.py](window.py) uses [station.py](../incident/station.py) to exercise [the Lambda storage and decision code](../../team/handler.py) locally with serialized in-memory records. No AWS calls are made. It checks the reservation and counts, commits the opening run before any late report, reads the result at the other desk and tests issue after simulated agreement when needed. It reads the first sufficient finish from the returned work sequence even when there is no delay proposal.

An independent enumeration simulates distinct permutations of four plate crates and three cup crates. It requires cups immediately after the first two plates for the waiting policy. The Lambda's two-plate commitment alone leaves later choices open. The script checks that the stricter waiting policy attains the same earliest finish in every case. [window.csv](window.csv) records both times, minutes beyond 15:30, the difference and every tied optimal queue for each policy. P means plates and C means cups. Work after the first sufficient finish does not delay collection.

These are deliberately chosen, nonrepresentative cases with one shared shortage pattern. Counts describe the grid and carry no estimated probabilities. This measures feasible collection times under fixed processing assumptions. It excludes later work, the cost of leaving the station idle and actual willingness to move a booking. Nobody was observed. There is no estimate of volunteer time saved or evidence of an advantage over a workbook, which can use the same waiting policy.
