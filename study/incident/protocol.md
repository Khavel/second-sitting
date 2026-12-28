# Transport incident · protocol fixed before execution

Equivalent English translation prepared after the first run. The original Spanish protocol was frozen before execution with SHA-256 6d7f5ad09ae876df1647ce0bed191ab2ebe78ca3b0d0c1b77d2110ce2a0e8e2d.

Local, deterministic paired comparison. Each method starts 240 fresh shifts. We compare Lambda rules (initial and apply, without networking or storage) with a spreadsheet adapter. The test does not measure human skill, time, real synchronization, ability to detect a delay or financial savings. Calls are serialized for both methods. Both receive the same starting revision and driver notice.

## Matrix and sequence

- Desks A and B. Only A has a checked and packed reservation at revision 2. Triples (opening stock, firm commitment, A reservation) in order are (120,180,60), (140,210,50), (166,240,46). Deadline 930, original arrival 890, duration 20. Times in minutes after midnight.
- For each triple and each integer arrival from 891 to 910 inclusive, cross both orders D and P with both answers S and N. No sampling or exclusions.
- D reports the delay then attempts pickup with stale revision 2. P issues first and attempts to record the delay at revision 2. If the notice is missing, report it once more with the returned revision. Both original messages start from revision 2.
- Blind handoff via a fresh read. Check the complete snapshot against the reference. The decision receives only this read and the external answer. It has no access to the history, original plan or oracle.
- If there is a shortage and a pending reservation, try issuing at the current revision as a negative test. S accepts the exact proposed deadline when there is a shortage and an offer. N declines the extension but authorizes cancellation of the unissued reservation and certifies a full recount of its pairs. Never cancel issued items. Without a shortage, keep the deadline and reservation. After the decision, issue any pending reservation if there is no remaining shortage. If an issue is recorded, attempt to repeat it once with a fresh identifier and the current revision. Take a separate final read.
- Operations are 3 issue, 12 notice, 13 extension with consent and 8 cancellation with verified release. Each Lambda attempt uses a new identifier. Normalize risk and invalid action rejections to blocked, keeping stale distinct. Negative tests count as attempts.

## Reference and metrics

Enumerate all orders of four plate loads and three cup loads, 60 pieces each, one station from 840 and cups available only from the revised arrival. Count pairs completed on time, find the minimum shortage against the firm commitment plus the reservation (including issued pairs) and the first sufficient completion time up to 1020, or zero when there is no shortage. The reference follows the scripted transitions independently of both methods.

For each case compare revision, arrival, deadline, reservation, issued, held, shortage, remedy and status after each call. Count cases with any discrepancy and retain their details. Count exact handoff and final reads, exact handoff remedy (shortage and minute), stale and blocked rejections, write attempts excluding setup and reads, issues accepted under an objective shortage given already recorded information, accepted second issues and missing notices at handoff or end. Do not attribute a delay still unknown to an earlier pickup. Report the number of shifts with a final shortage and sum of missing pairs by branch. A correct residual shortage is not a failure. Also report cancellations leaving a shortage and those clearing it. No weighted score or winning threshold.

Run node run.cjs in this folder. No calls to AWS. Results describe only these simulated sequences.
