# Release and recovery comparison

Run `python -B generate.py` from this directory with Python 3.12.10 to regenerate the inputs. The frozen cases.json SHA-256 is `27efc54693038ac5b4f59022634c35b7ef90de9f800f4a5127edaa37bd9d6cca`. Only cases.json is input to the two subjects. Keep oracle.py separate until scoring.

Three blocks (1-20, 21-40, 41-60) each have ten starts per desk and four shifts from each family. Within every family per block, one shift each can finish 0, 1, 2 or 3 matched batches by the deadline. The 60 distinct plans give 40 to 229 available pairs and initial requests of 24 to 211 pairs. Each plan uses equal opening counts and equal committed demand for both pieces. Time is in minutes from midnight. There are four plate crates ready at 840 and three tumbler crates with one common arrival. Each holds 60 pieces. One station processes one crate at a time.

| Family | What a shift tests |
|---|---|
| partial | Accept a smaller complete pack, release some or all surplus, issue at both desks, reject decreasing return counts. |
| cancel | Accept cancellation before collection, clear any unverified surplus, reconnect, lend at the other desk and reuse the cancelled desk. |
| recovery | First reject an excessive second request. Recover one pair before pickup and the remainder afterwards. The second desk can then issue the full request. |
| split | Both desks reduce orders. Accumulate holds across two changes at one desk. Verify the desks separately, leaving one pair unresolved. |
| unresolved | Keep every surplus pair restricted. Even a partial return cannot fund the second request. Only the smaller first pickup occurs. |

Events are [id, seen revision, operation, desk, a, b]. Operations 0, 1, 2, 3, 4 and 7 read, reserve, replace packed quantities, issue, record cumulative returns and simulate being offline. Operation 8 records agreement to keep a complete packed pairs and separately confirms b surplus pairs back on the shelf. Zero kept cancels. Unverified surplus remains associated with that desk. Operation 9 verifies a held pairs at that desk with b zero, including after issue. The input supplies agreement and physical verification as assumptions. No physical checks are measured.

Compare every status, revision, available count, both holds and both [reserved, packed plates, packed tumblers, issued quantity, returned plates, returned tumblers] rows. Offline observations have revision and availability -1 and null holds and desks. Only accepted writes consume a revision and request ID. A duplicate accepted payload returns the current snapshot. Changed payloads with accepted IDs conflict before revision checks. Excessive demand gets hold before checking desk occupancy. Returns never restore shelf stock.

The oracle computes earliest finishes for all plate and tumbler crate counts. Generation cross-checks this with a batch bound and checks hand-scripted statuses, revisions and stock deltas. There are 1,299 observations, including 84 accepted reductions or cancellations and 57 accepted recoveries. The workload is synthetic, deterministic and serial. It tests agreement with specified transitions, without measuring user choices, physical counts, live network races or time savings.
