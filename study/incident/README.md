# The phone call before pickup

[Try the agreement](https://main.d1y5r7za0sxewu.amplifyapp.com/team.html#call) · [Try a refusal](https://main.d1y5r7za0sxewu.amplifyapp.com/team.html#refusal) · [Protocol](protocol.md) · [Workbook](sheet.md) · [Results and hashes](results.json)

**The timing of the call mattered. Both tools produced the same decisions.** In one scenario 50 sets are packed, 140 were ready at opening and 210 are due at 15:30. After a one-minute delay, only 60 more will clear in time. If the school cancels, counting all 50 back leaves 140 + 60 = 200. The desk tells the next volunteer to find ten more. If the school already collected, find 60. [See the decision](refusal.png).

## When the next volunteer takes over

On Hosting job 18 I used two Chrome tabs and the deployed Stockholm service. I committed the first two plate crates, reported the delay, recorded the later group's refusal to move and cancelled with 50 verified. I closed the first tab. In the second tab the old pickup failed. After a reload, the [mobile receipt](handover.png) still said **15:30 fixed · Find 10 sets · Pickup paused**. No action offered a time change.

One fresh Astra agent received only this screenshot and four questions about the promise, remaining quantity, earlier order and next step. It identified 210 due at 15:30, ten more to find externally, the cancellation and 50 pairs already returned to stock. It kept the hold and did not ask the group to move again. It noted that 14:52 is the next input default, distinct from the recorded 14:51, and that sourcing replacement stock remains outside the app. This was one screen interpretation test.

[Start the third crate](https://main.d1y5r7za0sxewu.amplifyapp.com/team.html#busy) and choose **Report delay**. The [station stays busy through 15:00](busy.png), moving the earliest feasible collection to 15:40. With two committed crates, 15:31 works. The desk preserves these starting inspections. It cannot represent arbitrary work in progress.

The separate [station test](station.py) replays 120 combinations of three plans, twenty arrival times and two possible opening sequences. It enumerates remaining crate orders independently and simulates a fresh read from serialized storage. All 120 accepted the exact time with consent. In the alternative branch the time stayed fixed across all 120 refusals and cancellations, with 40 fully covered and 80 still short. Run `python -B study/incident/station.py` from the repository root with boto3. The spreadsheet comparison below used no fixed prefix and supplied the decision externally. It does not evaluate these added controls.

## Scripted incident test

Fresh GPT-6.3 Astra agents built the comparison runner and a spreadsheet adapter separately. The [runner](run.cjs) enumerates 35 crate patterns for its reference. It drives the [Lambda rules locally](app.py) and a [prepared workbook with additional formulas and a serial writer](sheet.cjs). All cases start with one packed reservation. The script tests both orders of competing writes, reads a new snapshot for handover and uses the supplied answer. No agent or person chose the outcome during these runs. This is a deterministic check of two tools under the same policy.

| First write and later group’s answer | Cases per tool | With a remaining shortage | Missing sets across those cases |
|---|---:|---:|---:|
| Delay, agrees | 60 | 0 | 0 |
| Pickup, agrees | 60 | 0 | 0 |
| Delay, declines | 60 | 40 | 480 |
| Pickup, declines | 60 | 60 | 3,600 |

In the first refusal branch the school also agrees to cancel and the operator verifies every pair. Twenty shifts recover fully. Twenty need ten more pairs and twenty need fourteen. In the other branch the sets are already out. The script never recalls them. The 100 unresolved cases remain on hold. The matrix gives each case equal weight by design. It does not estimate how often shortages occur, time saved or waste avoided.

Both tools matched 240/240 handovers, earliest remedies and final receipts, including all unresolved shortages. Each received 1,140 scripted write attempts after setup, including 240 stale and 300 other rejected requests. Neither recorded an unsafe pickup given the information already saved, a duplicate issue or a lost delay after review and reapplication. These are serialized calls, separate from the [live races](../start/live.txt). The spreadsheet requires custom code. Its adapter does not provide hosted storage or a browser interface for this test.

From the repository root with Node 22+, Python 3.12+ and boto3 installed, run `npm ci --prefix study --ignore-scripts`, then `node study/incident/sheet.cjs` and `node study/incident/run.cjs`. The latter rewrites results.json. The two sets of rows use the same case order. The third incident plan uses 166/240, distinct from the third browser trial below.

## Hosted checks after the change

Hosting job 17. On the shared desk, I opened a second view at revision two with 60 pairs packed. I confirmed pickup first and tried reporting 14:57 from the old view. The open tab preserved 14:57 as unsaved. After reviewing the first pickup, I selected **Save reviewed delay**, confirmed the later group's agreement to 15:37 and refreshed the first tab. Both showed one issue, 180 covered and a single driver update. Closing a tab before saving still loses that report. Other tabs can’t see it before the write.

On the same deployment I tested both local links above. The first reached [one pickup with 180 covered at 15:31](collected.png). The second ended [ten short after cancellation](short.png) and fit a 390-pixel viewport. These exercises bypass the shared service, so they also work if the hosted write limit is reached. They cannot modify or replace a shared receipt.

## Repeating the cold start

Three new GPT-6.3 Astra operators used the [original registers and task](../start/Protocol.md), one fresh tab per operator on the deployed app. They were asked to use the shortest visible route. They reviewed the source, used the new direct register action, opened the other view and ran the competing reservation through pickup. We kept each first run. First navigations are separate. No workbook operators were rerun here.

| Register | Issued at A | Successful setup inputs | Later successful inputs | Failed attempts before activation | All attempts |
|---|---:|---:|---:|---:|---:|
| [1](../start/1.csv) | 60 | 3 | 7 | 1 | 11 |
| [2](../start/2.csv) | 50 | 3 | 7 | 2 | 12 |
| [3](../start/3.csv) | 46 | 3 | 7 | 2 | 12 |

Each operator pasted, started the verified shift and opened a second view. A reserved, B tried the old request, A entered two counts, checked packing, confirmed pickup and the operator refreshed the second view. Both receipts matched at revision three with zero free and one issue. The original tab still labelled B's old preview until refreshed.

All three reported a packing click timeout before activation. Register 2 also had an ineffective paste and register 3 had a pickup locator timeout. Including these automation failures gives 10 setup attempts and 25 subsequent attempts. None needed a retry of an AWS write. The [earlier hosted runs](../start/results.csv) took 18 setup inputs, 21 operating inputs and three rate-limit retries. The historical workbook took 9 setup and 21 operating inputs plus three local server starts. No volunteer time or deployment work was measured. A new hour or a different quota balance could change the retry counts. The hosted caps remain in place.
