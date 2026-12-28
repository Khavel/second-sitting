# Two Desks, One Promise

[Open the rehearsal](https://main.d1y5r7za0sxewu.amplifyapp.com/team.html) · [Server](handler.py) · [Client](../src/team.mjs) · [CloudFormation generator](stack.py) · [Tests](test_team.py) · [Comparison](../study/tandem/README.md)

1. Choose **The last 60** and **Start shared shift on AWS**. Use invented counts. Open a second view before reserving. Both desks see the same 60 available.
2. Reserve 60 at A. Try B’s old preview. No second reservation. The original 180 are still covered by 60 left on the shelf plus 120 forecast from returns.
3. Enter 60 plates and 58 tumblers at A. Check packing. Only 58 pairs are ready. Change the tumblers to 60, check again, confirm pickup and retry the receipt. The revision stays the same on retry.
4. Record 59 plates and 60 tumblers returned. Refresh the second view. One plate is still owed. **Count Once, Prove Twice** keeps each correction and the pickup on the receipt. Returned dishes stay separate pending inspection.

## What is shared?

This is a separate rehearsal with one fixed clock, one booking, one station, two requests, four plate crates and three tumbler crates with one common arrival. It does not synchronise the general planner or offline checklist. Practise locally for a single-tab exercise without the service. In shared mode refresh before relying on another desk’s changes. A disconnected screen cannot confirm a new reservation.

The Stockholm Lambda validates numeric events and recalculates how many pairs can leave. A conditional DynamoDB write requires the current revision. A repeated operation with the same ID and fields returns the current balance without posting again. Changing a previously committed ID’s fields is rejected. Each desk can reserve once per shift, with up to 64 changes across the room. A physical count and a human release decision remain essential.

## Limits

Anyone holding the shift link can edit for 24 hours from creation. The service denies expired links before DynamoDB’s asynchronous TTL cleanup. Keep the link private. No names or customer records. This is a demonstration without staff identities, permanent audit storage or a production inventory feed. Numeric plans and events are stored under a random room ID. The rate limiter uses a salted hourly digest of the connection address.

The Lambda role is restricted to three DynamoDB operations on its own table. The service admits up to 3,000 requests across all shifts including tests, 360 per hour and 120 per source per hour. This is independent of the optional scanner’s budget. Rejected traffic may still incur infrastructure usage. If unavailable, choose local practice. To run the server unit tests with boto3 installed, run `python -B -m unittest discover -s team` from the repository root.
