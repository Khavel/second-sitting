# From one plan to two desks

[Try the on-time plan](https://main.d1y5r7za0sxewu.amplifyapp.com/#reordered) · [Film from 01:37](https://youtu.be/fX1xStA1s9M?t=97) · [Planner transfer](../src/bridge.mjs) · [Server](handler.py) · [Client](../src/team.mjs) · [Template](stack.py) · [Test cases](test_team.py)

1. Choose **Open this plan at two desks**. The first six numbers are ready sets, booked sets, deadline, tumbler arrival, check duration and requested sets. The link fragment also carries the best capacity and current queue limit. The receiving page independently checks capacity. If another order fits more, it shows the change. This starts a new rehearsal, with no pending reservation.
2. Use invented counts. Choose **Start shared shift on AWS** and open a second view, or **Practise locally** in one tab. Reserve 60 at A. Test the earlier preview at B. A fresh confirmation needs the current revision.
3. At A check 60 plates and 58 tumblers. Get the school’s agreement before reducing to 58. Leave **Verified on shelf** at zero. Confirm the change and pickup. The two missing sets stay held. Find one tumbler, match it with a plate and release one physically verified pair. B can reserve one. Refresh the second view and check the receipt.
4. To cancel before pickup, keep zero. Only verify complete pairs actually available. A cancellation can leave every item on hold. A pickup cannot be cancelled. Track cumulative returns separately. They do not replenish stock awaiting inspection.

## Faster ways to start

[Paste a register](https://main.d1y5r7za0sxewu.amplifyapp.com/#register) and check every row. If the plan is compatible, **I verified every row · Start two desks on AWS** sends the five shift settings after the team page rechecks capacity. A one-use marker in the same tab expires after 30 seconds. With storage blocked, use the manual start. The optional independent verifier is separate.

[Start with bags packed](https://main.d1y5r7za0sxewu.amplifyapp.com/team.html#call) or [try a refusal](https://main.d1y5r7za0sxewu.amplifyapp.com/team.html#refusal). These exercises use the local desk in one tab. They need no shared requests. Choose **Report delay**. Only choose **Group declined** if the group refuses to move. It locks that booking time on the receipt for the rest of the rehearsal. It does not release stock. The separate cancellation requires the school's consent and a physical check.

When a driver report loses a race, this tab preserves the unsaved arrival for review. Choose **Save reviewed delay** before resuming. Refreshing the page or closing the tab loses that unsaved report. Other desks cannot act on it until the write succeeds. A rate-limited write keeps the original retry in this tab. The hourly reset does not replenish the lifetime cap. Never replace a live receipt with a practice run.

## When the station is already busy

[Two plate crates](https://main.d1y5r7za0sxewu.amplifyapp.com/team.html#call) · [Three plate crates](https://main.d1y5r7za0sxewu.amplifyapp.com/team.html#busy). Report the same 14:51 arrival. The earliest possible pickup for the later group is 15:31 or 15:40. In the second exercise the station is already occupied through 15:00. Even the on-time forecast would have fallen short.

Use **Already checking plates?** before changing the arrival. This optional setting fixes two or three consecutive 20-minute inspections starting at 14:00, with the pieces assumed usable when the checks finish. It requires the first tumblers no earlier than 14:50 and a deadline of 15:00 or later. A shift can record this once. Both services preserve the prefix when replanning. Arbitrary progress, breaks and failed inspections require a separate replan.

## When the driver calls after packing

On the original 60-set plan start a fresh shift, reserve 60 and check 60 plates and 60 tumblers. Open a second view before changing the forecast. Report the 14:51 arrival in the first. The second view may still show the previous pickup button until it refreshes. Try it. The write loses to the newer revision. Both desks now show the shortage and block new pickups. If the pickup had already committed, reapply the driver report after reviewing the new state. Already issued sets stay out.

The booking needs 180 by 15:30. Only 120 would be covered. The new proposal is 15:31. Confirm **Group agreed to 15:31** only with the later group's consent. If they decline, keep the hold or arrange an agreed reduction or cancellation on an uncollected order. Physically recheck any released pairs. The interface records the volunteer's attestation. It does not contact the group.

New arrival reports move later, up to 16:00. Booking changes require the exact suggested time and a confirmation flag. For k pairs of 60-piece crates the earliest finish is the later of two times, opening plus 2k inspections and arrival plus k inspections. Three tumbler crates and a final 17:00 deadline bound the proposal. An impossible remedy leaves collection blocked. A hold includes any unverified shelf stock. The demo plans from 14:00. With n opening plate crates committed, the station bound becomes max(n,k) plate inspections plus k tumbler inspections. It does not infer a live location or measure processing progress.

[Three live races](../study/start/live.txt) · [2,880 timing checks and both serial orders](../study/start/delay.py) · [Browser comparison](../study/start/README.md)

## A case from the comparison

[Open case 21](https://main.d1y5r7za0sxewu.amplifyapp.com/#plan=WzEsInNldHMiLDg0MCwxMDMsMTAzLDU3LCJwYWlyIixbWzkxMiwxMTAsMTEwXV0sW1siYSIsNjAsMCw4NDAsNV0sWyJhIiw2MCwwLDg0MCw1XSxbImEiLDYwLDAsODQwLDVdLFsiYiIsNjAsMCw4NzYsNV0sWyJiIiw2MCwwLDg3Niw1XSxbImIiLDYwLDAsODc2LDVdLFsiYSIsNjAsMCw4NDAsNV1dXQ.best). Choose the two desks and local practice. Reserve 57 at B. Check 8 plates and 57 tumblers. Reduce to 8, verifying 27 spare pairs. Confirm pickup and refresh both desks. A can reserve 73, up from 46. Enter 73 of each, check and confirm. [This receipt](../study/release/example.png) includes both pickups and 22 held. See the [complete comparison](../study/release/README.md).

## Scope

The [bridge](../src/bridge.mjs) accepts immediate, positive-capacity 14:00 plans. One booking for 60–360 sets between 14:40 and 17:00, equal opening stocks of 60–240, a request for up to 240, four plate crates ready at 14:00 and three tumbler crates sharing an arrival between 14:00 and 16:00. Every crate holds 60 unheld pieces and takes the same 5–30 minutes. Unsupported plans link to a labelled separate sample. A working queue is recalculated, with fixed time and no continuous inventory feed. Refresh to see changes. Offline checklist files are independent. Print the receipt for a paper handover.

Only the five scheduling inputs go to AWS at shift creation. The initial school request prefills A on this device up to available stock. Later operations transmit numeric events with the room ID. The server checks all 35 distinct orderings. A conditional DynamoDB write requires the observed revision. Repeating an accepted request ID and payload returns the current state without changing the balance. A different payload under that ID is refused. Each desk supports one reservation at a time. It can rebook after cancellation. A shift can record up to 64 changes.

## Limits

Anyone holding the shift link can edit for 24 hours from creation. The service denies expired links before DynamoDB’s asynchronous TTL cleanup. Keep the link private. No names or customer records. This is a demonstration without staff identities, permanent audit storage or a production inventory feed. Numeric plans and events are stored under a random room ID. The rate limiter uses a salted hourly digest of the connection address.

The Lambda role is restricted to three DynamoDB operations on its own table. The service admits up to 3,000 requests across all shifts including tests, 360 per hour and 120 per source per hour. This is independent of the optional scanner’s budget. Rejected traffic may still incur infrastructure usage. If unavailable, choose local practice. To run the server unit tests with boto3 installed, run `python -B -m unittest discover -s team` from the repository root.
