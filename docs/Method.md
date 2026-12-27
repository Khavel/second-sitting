# Why an empty station can be useful

## What comes from practice

[Let’s Be The Change in Bengaluru](https://www.letsbethechange.in/cutlery-bank) describes lending stainless steel plates and tumblers, arranging collections and returns, checking returned pieces and dealing with late or missing items. [Adamya Chetana](https://adamyachetana.org/plate-bank/) also runs a plate bank. The [Party Kit Network FAQ](https://www.partykitnetwork.org/about/faqs) describes differing washing arrangements. Include whatever inspection, cleaning, packing and transfer work is actually required in the time to release a crate.

[Enviroschools’ report from South End School in Carterton, New Zealand](https://enviroschools.org.nz/creating-change/stories/waste-free-fundraising-habits-at-south-end-school/) describes a festival that ran out of reusable dishes despite work at washing stations. Some cups were too small for smoothies. This inspired a second question about two sizes of cup and one stall with a strict requirement.

Does tableware really go back out on the same day? The [Remarkables Market case study, page 6](https://reuseaotearoa.org.nz/wp-content/uploads/2023/12/Reusable-serviceware-at-markets-December-2023.pdf#page=6) describes staff returning clean dishes to vendors during market hours in Queenstown. The operator expanded to a second industrial dishwasher. [Page 8](https://reuseaotearoa.org.nz/wp-content/uploads/2023/12/Reusable-serviceware-at-markets-December-2023.pdf#page=8) explains how to check staffing, cycle times, tray capacity and collection time. Model a single bottleneck only when that matches the actual work.

The school scenarios, work times, staffing limits, confirmed bookings and incidents are fictional. They illustrate a planning problem. The linked accounts do not establish that a specific desk makes this decision daily or uses the scheduling policy shown. No organisation has supplied transaction records.

### Where a volunteer might use this

The [Government of India’s Siddipet case presentation](https://swachhbharatmission.ddws.gov.in/sites/default/files/communication-material/SBM_conference_barthanbank_siddipet_telangana.pdf#page=5) describes self-help groups maintaining, cleaning and renting steel tableware. Its Ponnala example on page 7 reports 60 orders in 18 months. That is a reason to include a simple shelf check. A bank may have no returns to reuse that day.

In a separate [2018 report on Eco Frenz in Yelahanka, Bengaluru](https://timesofindia.indiatimes.com/city/bengaluru/no-to-plasic-these-banks-lend-steel-cutlery-to-reduce-waste/articleshow/65447000.cms), the group had bought 1,000 dinner plates and 2,000 water glasses. The report mentions 150 tumblers for a marathon and 600 plates for a celebration. [The shelf example](shelf.jpg) treats those glasses as compatible tumblers, assumes all the original pieces are ready, overlaps the two loans on one day and adds a request for 450 sets. We chose the times. We leave bowls and other items out.

Under those assumptions there are 400 free plates and 1,850 free tumblers. Each extra set needs one of each. The 50-plate gap is **a hypothetical result**, never a reported shortage. Try [the local shelf check](http://127.0.0.1:3201/#shelf).

### Three groups and 100 steel glasses

In [a first-person account](https://changestarted.com/crockery-bank-for-everyone-a-free-initiative-by-sameera-satija/), Sameera Satija describes buying 100 steel glasses in 2018 and giving 30 to each of three groups distributing water. The glasses were washed and reused at the event. [An early interview](https://gurgaonmoms.com/meet-sameera-satija-the-woman-behind-the-crockery-bank/) locates the initiative in Gurugram.

[Try the reported allocation](http://127.0.0.1:3201/#glasses) or inspect [the calculation](gurugram.jpg). For the reconstruction, assume all 100 start ready, treat the glasses as tumblers, reserve 60 for the first two groups, then test the third group’s 30. The assumed pickup minute is 09:00. No intervening returns are credited. That leaves ten *in the model*. The interview does not establish that ten clean glasses were available for another loan. The [fourth request](fourthPhone.jpg) for 11 is invented. The [test](../test/field.test.mjs) checks the rejected full request and the ten-tumbler offer separately. Changing a quantity or a time removes the source label.

### A batch that came back too late to count

The [NSW waste guide, Manly Food and Wine Festival](https://www.goulburn.nsw.gov.au/files/content/public/v/28/services/waste-management/commercial-event-waste/wastewise-events-guide-nsw.pdf#page=66) reports two batches from Pages Hire. The first 2,386 washed plates came back on Sunday morning. Another 8,115 came back after the festival. Those are two different availability windows. The event also had other plates, including dishes washed at three hotels.

[Try the Sunday scenario](http://127.0.0.1:3201/#manly). We isolate only the first supplier batch and assume all 2,386 are available at noon. Reserving 2,000 leaves 386 against a new request for 400. Neither demand nor the 14-plate shortage is historical. The three source-based examples can be inspected as plain inputs in [Gurugram.json](../examples/Gurugram.json), [Fourth.json](../examples/Fourth.json) and [Manly.json](../examples/Manly.json).

The [Planet Bluegrass reusables handbook, pages 6–7](https://bluegrass.com/assets/img/uploads/pbg-reusables-handbook-with-addendum.pdf#page=7) describes segregating washed items by type for redistribution. [A Kanpur operator](https://reasonstobecheerful.world/reuse-reimagining-indian-weddings/) describes washing and drying even items returned clean. These operating details explain the distinction between a return and a usable release. They supply no timings for our simulation.

### A published example you can check separately

Section 8 of [MyJucas’ catering guide](https://myjucas.com/blog/catering-crockery-management-calculate-requirements-and-track-returns) gives an illustrative same-day allocation of 1,000 plates across requests for 650 and 400. Open [the local example](http://127.0.0.1:3201/#plan=WzEsInNldHMiLDg0MCwxMDAwLDAsNDAwLCJhIixbWzkzMCw2NTAsMF1dLFtdXQ.list.) or import [Catering.json](../examples/Catering.json) via **Share plan**. I assigned the times and protected the larger request. With no returns there are 350 left for the second event, matching the guide’s 50-plate shortfall.

Now add one 50-plate crate arriving at 15:15 with a 15-minute check. All 400 can go. Hold a single plate and the new maximum is 399. These two changes are mine. [The test](../test/replay.test.mjs) covers all three results. The source provides a worked example. There are no transaction records or measured outcomes behind this test.

## What is distinctive

[Rentman](https://rentman.io/solutions/equipment-scheduling) already handles shortages. [Pokutsoft’s rental extension](https://pokutsoft.com/apps/gb_rent_party_bulk_quantities/) addresses bulk stock and turnaround buffers. [Business Central](https://learn.microsoft.com/en-us/dynamics365/business-central/sales-how-to-calculate-order-promising-dates) documents available-to-promise calculations. Scheduling with release times is established work.

The contribution here is a decision a volunteer can check. Leave a ready crate untouched for ten minutes, point to the exact booking this protects, see what a late return would cost and carry one feasible sequence to the desk. A single missing piece changes the answer. No novel mathematical algorithm or industry first is claimed.

## Reconstruct the opening example

The desk starts at 14:00 with 120 plates and 120 tumblers. A school requests 60 pairs. A booked collection needs 180 pairs at 15:30. Giving the school 60 leaves 60 of each type, so the desk needs two more crates of each. Each contains 60 pieces and occupies the station for 20 minutes. Four plate crates are already there. Three tumbler crates arrive together at 14:50.

| Time | Always start a ready crate | Wait for the tumblers |
| --- | --- | --- |
| 14:00 | Lend 60, keep 60 of each | Same withdrawal |
| 14:20 | P1 clears | P1 clears |
| 14:40 | P2 clears, start P3 | P2 clears, pause |
| 14:50 | P3 still occupies the desk | Start T1 |
| 15:00 | P3 clears, start T1 | T1 in progress |
| 15:10 | T1 in progress | T1 clears, start T2 |
| 15:20 | T1 clears, start T2 | T2 in progress |
| 15:30, before the booked pickup | 240 plates and 120 tumblers | 180 plates and 180 tumblers |

The second plan uses every available minute after 14:50. A return at 14:51 rules out the full loan at 14:00. With the new loan held back, 120 original tumblers plus one returned crate cover the booked collection. The second returned crate allows 60 sets to go at 15:31. These are mutually exclusive choices made before handover. Replay [the delay](late.jpg) and [the later offer](later.jpg).

## Modelling decisions

- Use local whole minutes. Entries start on one day. A completion after midnight displays `+1`. A confirmed pickup at the opening minute precedes a new withdrawal then.
- The [blank planner](http://127.0.0.1:3201/#new) accepts [groups of identical incoming crates](deliveriesPhone.jpg). Each row expands into [individual jobs](../src/batches.mjs) with the same arrival, count and duration. Separately timed checks can be interleaved. The displayed work total excludes waiting. The entry order can break a tie after the last pickup. [Tests](../test/batches.test.mjs) cover the limits and the school offer.
- One station handles zero to eight crates. Each contains a single type, has a fixed arrival time and occupies the station for 1 to 90 uninterrupted minutes. Only cleared pieces appear at completion. Held pieces stay out.
- Include all handling in the duration. A crate completed in the pickup minute is available that minute. If the counter needs five minutes, include them or set an earlier deadline. The opening example has **zero spare time**.
- One to three confirmed collections remove fixed quantities. Outgoing stock never reappears. A new request may need pairs, just one type or any fixed mix of two cup sizes. Never treat a loan as another incoming crate.
- The planner compares forecasts before the first handover. The checklist can recalculate from the first unchecked line. A person must verify the date, arrival, count, hygiene and each release. Stop if the real situation differs from the supported inputs, including a partly processed crate or changes to several crates at once. When one crate finishes, its actual time and cleared count can be entered together.
- A collection can coincide with a crate check. Allow for staff time in the durations and deadlines. If checking and handing over need the same person at the same time and that person cannot do both, this model may be too optimistic.

## How to verify the result

[The scheduler](../src/solver.mjs) tries each distinct crate order. For a fixed sequence start each job at the later of its arrival and the previous finish. Induction on the job index shows no other run of that sequence releases any crate earlier. A queue can therefore include a deliberate pause simply by putting a future crate next. Exchanging equal jobs changes no release, so keep equal jobs in listed order. Seven identical-by-type crates in the opening case give 35 orders. Eight distinct jobs give at most 40,320.

First subtract every firm collection at its time. Discard a schedule with any negative balance. For a proposed collection time, take the minimum remaining count of each type over the entire future, including that minute. Removing a fixed quantity now reduces every later balance by the same amount. Consequently those two minima are necessary and sufficient limits. For pairs take the smaller one. For flexible cups add the two separate minima. The minimum of the combined stock can be misleading if each type reaches its low point at a different time.

For a full request now, prefer the fewest adjacent changes to the listed order. Otherwise find the highest partial offer now and separately the earliest full offer in any order. Only releases can create more stock. If no order meets the existing bookings the planner blocks lending. Ledger rows can show a negative balance to explain a rejected proposal. A [desk slip](../src/handoff.mjs) always rechecks a single feasible alternative.

### Allow for a delay

The return dial changes one group of crates with a shared type and arrival. Searching from the current minute through the final booking gives its last viable arrival, if any. Earlier arrival can never make a fixed sequence worse. A queue that works with the selected delay also works for that delivery arriving anywhere earlier, holding all other inputs fixed. No probability is assigned to the delay.

The [delay check](../src/view.mjs) asks a second question. See [the five-minute example](delay.jpg). Suppose the best immediate offer at the original time were handed over anyway. Freeze its exact composition, subtract it from opening stock and recompute every order for the delayed return. For each type, the largest shortfall over time is exactly the additional ready stock needed at opening. The smallest sum across queues is a lower bound achieved by the displayed replacement mix, assuming those extras are available from the beginning. Other mixes may tie. The app does not source those pieces.

For a five-minute delay in the opening case, offer the school 15:35 instead. If both groups must collect at their original times, the desk needs 60 extra tumblers. For a thirty-minute delay even the original pickup is in trouble. This analysis cannot undo a real pickup or change processing already underway.

### Which number can the volunteer promise?

The [one-piece check](http://127.0.0.1:3201/#margin) compares separate conditions. It applies to paired sets on a **fixed displayed queue** before lending. Start with the maximum offer capped by the request. For each type, note the last time the balance after already booked pickups equals that offer. A usable piece lost at or before that time would make the offer fail. A loss after it leaves enough. If either type has a vulnerable crate, reduce the offer by one. One lost piece can never reduce the paired capacity by more than one.

In [the reordered example](margin.jpg), P1, P2, T1 and T2 are critical. P3, T3 and P4 clear after the booking. Sixty sets can leave if the counts hold. A 59-set slip still works if any **one** of all seven crates is one usable piece short. For instance, hand over 59, count only 59 in P1 and clear the remaining crates on time. Just before pickup the shelf holds 180 plates and 181 tumblers. The later booking fits.

A five-minute delay is a separate scenario. With full counts, the original booking uses all the tumblers available by 15:30 and the school can take zero now. The 59-set option does not cover that delay. [The implementation](../src/margin.mjs) and [independent enumeration](../test/margin.test.mjs) test the fixed order, including multi-pickup cases and already held stock. Every single missing piece is replayed on the opening slip.

### When the last check can stay open

[Try line 5512](http://127.0.0.1:3201/#last) or [see the decision](lastCheck.jpg). As in the opening story, the school takes 60 sets from 120 and another group is owed 180. Here the tumblers arrive at **14:45** and the booking is at **15:45**. The station can finish five checks. It cannot finish six.

| Finish | Check | If P2 is one short | If T2 is one short |
| --- | --- | --- | --- |
| 14:20 | P1 | 120 plates, 60 tumblers | 120 plates, 60 tumblers |
| 14:40 | P2 | 179 plates, 60 tumblers | 180 plates, 60 tumblers |
| 14:45 | End of wait | No change | No change |
| 15:05 | T1 | 179 plates, 120 tumblers | 180 plates, 120 tumblers |
| 15:25 | T2 | 179 plates, 180 tumblers | 180 plates, 179 tumblers |
| 15:45 | Choose P3 or T3 | P3 gives 239 plates, 180 tumblers | T3 gives 180 plates, 239 tumblers |

A fixed sequence protecting 60 against an unknown loss would need three checks of **each** type. Two crates supply exactly 120 and a single missing piece would leave 119. With 59 out instead, two checks per type suffice. For 60 out, the fifth slot can cover either shortage **if its use follows the count**. If the single missing piece is in a later crate, the first four checks have already covered the booking. There is no reserve time. A second loss or a delay is outside the result.

The [planner](../src/reserve.mjs) examines distinct starting orders for the displayed immediate paired offer. It excludes any order that would miss a booking with full counts. At each zero balance after a booking, a missing piece from an earlier release of that type would matter. For each completed sequence, including the just-counted crate, record whether any valid continuation would absorb that one loss. Such a continuation must match **all** earlier checks in order. With fixed release times and durations, this also fixes the timing and all earlier handovers. Only the unfinished part may change.

Choose the starting sequence with the fewest unresolvable shortages, then the fewest needing changes, then the fewest adjacent changes from the initial list. If no sequence covers every single loss, reduce the offer by one set. This leaves an extra plate and tumbler at every later pickup. The [actual desk calculation](../src/recovery.mjs) independently replays the chosen sequence for each positive crate at the scheduled finish. The [seven responses](reservePlan.jpg) include two that [switch to T3](reserveDesk.jpg). The slip starts at 14:00 and carries the initial order. The person must record a mismatch before marking that crate ready.

The [reference rows](../evidence/last-check.csv) compare the same 2,882 successful forecasts. A shift counts only when the full immediate loan and all bookings fit in **every** one of its seven separate short-count tests. Each test removes one usable piece from a different crate, with no extras or time changes. There are 20,174 test combinations.

| How the volunteer chooses the queue | Shifts covering every single loss |
| --- | ---: |
| Keep the ordinary forecast order | 1,702 |
| Choose the best fixed order before starting | 1,704 |
| Start with the ordinary forecast and change the remaining order after a shortage | 1,766 |
| Choose the starting order for flexibility and change the remaining order after a shortage | 1,777 |

The final approach covers **73 more** than the best fixed order and **11 more** than allowing changes from the ordinary starting order. Nine shifts occur in both differences. On lines 7282 and 7285 a better fixed order also works. The discovery study below asks about one identified crate. None of these counts should be added together or interpreted as field rates.

[Check the grid](../scripts/check-reserve.mjs) with an independent count of remaining plate and tumbler slots. It spells out the 35 type sequences for four plate and three tumbler crates. After a loss, the remaining checks must fit the time, the available crates and the remaining time after tumbler arrival. Checking needed plates first attains this bound. A [separate test](../test/reserve.test.mjs) enumerates physical crates and all permissible continuations on 160 mixed cases with up to three bookings. No slot shortcut is assumed for custom plans.

## Checking two risks before dispatch

[Try the five-minute call](https://main.d1y5r7za0sxewu.amplifyapp.com/#both). The revised time applies only to the named delivery. The planner recomputes the maximum immediate paired loan, then looks for a starting order that can respond to any one missing piece. The proposed slip uses the revised arrival and protected quantity. The [joint experiment](Combined.md) explains the 56 differences and compares the ordinary and flexible starting queues.

The [deadline tests](../test/deadline.test.mjs) select 191 cases independently by counting available work slots. In [the previous release](https://github.com/Khavel/second-sitting/blob/52ee927/src/view.mjs#L119-L125), only the named example showed a conditional headline. All 191 now show the condition and include the deadline in the first sentence. Rebuilding the shift with four plate crates followed by three tumbler crates gives the same advice. A delivery without a binding deadline has no cutoff button, even if its arrival coincides with another delivery.

## When the school has already left

[Pause the practice shift](http://127.0.0.1:3201/desk#drill). The opening count, the school’s 60 sets and two plate releases are fixed. There are now 180 plates and 60 tumblers. At 14:55, only one 20-minute check fits before 15:30. Every one of the ten distinct remaining queues leaves a gap of at least 60 tumblers. Counting 60 extra ready pieces covers it. If the second group agrees, two consecutive tumbler checks finish at 15:15 and 15:35. The [screen](drillHold.jpg) offers exactly those two options. The school’s pickup can no longer move.

[Try the no-spares shift](http://127.0.0.1:3201/desk#swap). It uses line 7,536 of [grid.csv](../evidence/grid.csv), counting the header as line 1. This is a different day. Thirty sets left at 14:00, two plate crates cleared and T1 returned 59 usable tumblers at 14:45. There are 240 plates and 179 tumblers. Two more checks fit before 15:15. Checking T2 then P3 would give 239 tumblers. Checking T2 then T3 gives 299. That leaves 59 after collection. The [revised queue](drillSwap.jpg) needs neither a later pickup nor a spare.

### When spare plates cover a tumbler shortage

In the [two-crate practice shift](http://127.0.0.1:3201/desk#spares), the school has taken 60 sets. The shelf holds 30 tumblers and no plates. The station opens at 14:05, five minutes late. The pickup needs 60 sets at 14:40. Only one 20-minute check will finish by then.

| First check | Shelf before extras at 14:40 | Additional ready pieces needed |
| --- | --- | --- |
| P1, the plate crate | 60 plates and 30 tumblers | 30 tumblers |
| T1, the tumbler crate | 90 tumblers | 60 plates |

If the spare box has 73 plates and no tumblers, count 60 and leave 13 outside the slip. The other check starts at 14:25 but ends at 14:45. None of its contents count towards 14:40. With no spare pieces the group would have to agree to 14:45. This invented two-crate shift is separate from the seven-crate study below.

### Why these remedies work

1. [Recovery](../src/recovery.mjs) accepts a corrected opening count, an actual finish with a revised usable count or a later station start before an unchecked crate. An observed finish can be up to 180 minutes late and no later than the end of the next day. Enter elapsed minutes after the scheduled finish. The remaining queue must also finish by then. Already checked events are fixed. Every remaining pickup retains its exact quantities, including agreed partial offers and the precise cup sizes chosen for flexible requests.
2. Enumerate the distinct orders of unfinished crates. Begin at the supplied free time and respect any later arrivals. Add all releases in a minute before subtracting pickups. Stock already handed out cannot reappear.
3. For each sequence the biggest deficit of each type is exactly what must be available as extras at the restart to keep every pickup. Keep every mix for which no other option needs at most as many pieces of each kind and strictly fewer of one. For an identical mix prefer fewer adjacent changes. Among mixes that fit the actual spares, minimise total pieces and then adjacent changes. No extra stock can repair a missed deadline retroactively.
4. To avoid extras, the desk can ask to move **one** collection later. Moving it only adds its contents back between the old and new times. Its quantities must cover both maximum deficits. It must come no later than the first shortage. Choose the first time at or after restart when the original balances are nonnegative and stay nonnegative. One overdue collection must be the one moved. Two overdue collections are outside this remedy. Search all eligible choices for the fewest minutes of delay. Apply a change only after confirmation and check the full sequence again.

An [actual finish](../test/finished.test.mjs) differs from an unstarted crate. If T1 finishes at 15:11 with all 60, the second tumbler crate can finish at 15:31. If only 59 clear at 15:11, the station must also check T3. The next group would have to agree to 15:51 to avoid using 61 extra tumblers. Only the time of the already checked T1 is corrected, and the original start is retained.

The desk assumes the additional pieces are counted and ready at the restart. It offers an on-time plan with extras or a separate one-delay plan with no extras. It does not optimise combinations of delays, new arrivals and extra pieces. The [alternative-stock tests](../test/spares.test.mjs) compare the choices with an independently enumerated set of queues. An unconfirmed proposal has no handover key or accepted change. A confirmed change records only the quantities used. The receiving desk recalculates the queue before showing it.

### Passing on the shift

[Shift Takeover](Takeover.md) compares a physical count to the saved balance between checks. A shortfall is a separate ledger entry. Unexplained surplus is outside the plan. The restarted queue uses the time after the recount. Before resuming, confirm the prior copy has been retired and no crate is in progress.

A saved planner file describes a choice still under consideration. A [shift file](../src/checkpoint.mjs) carries a particular checklist, the number of completed steps and its agreed changes. A receiving browser reconstructs the schedule from the original inputs, replays the changes, compares the resulting rows and asks the person on duty to verify the handover. Earlier verified lines cannot be unchecked from that copy.

If supported, the browser saves this same information in the current history entry. After a reload, [the restored view](restored.jpg) requires a person to confirm the copy. A pending delay or recount stays on hold and proposed actions still require confirmation. Typed form values that were never checked must be entered again. A pickup correction is separate from undoing a routine count. The pieces can only be restored after the volunteer confirms they never left. See the [restoration and correction tests](../test/restore.test.mjs).

This checks consistency only. A link or file is readable and can be copied or replaced. It carries no proof of identity, freshness or approval. Keep one current copy. Changes do not sync. Check the date and actual shelf together. Transfer supports at most twelve revisions. Stop and use reconciled written notes if the shift no longer fits. [Handover tests](../test/handover.test.mjs) and [incident tests](../test/recovery.test.mjs) cover these transitions.

## Compare the three queue policies

The [complete grid](../evidence/grid.csv) and [generator](../scripts/sweep.mjs) hold four plate crates, three tumbler crates and 60 usable pieces per crate constant. Each row has a single confirmed pickup. The request starts at 14:00. Equal stock of the two types is ready.

| Variable | Values |
| --- | --- |
| Ready pairs | 60, 90, 120, 150 |
| New pairs requested | 30, 60, 90, 120 |
| Confirmed pairs | 180, 210, 240, 270 |
| Confirmed time | 15:00 to 16:00 every 15 minutes |
| Tumblers arrive | 14:15 to 15:00 every 5 minutes |
| Minutes per crate | 10, 15, 20 |

The cross product contains 9,600 equally counted cases. Each success requires the **entire** extra collection immediately, with every firm collection protected.

| Rule | Successful cases | Definition |
| --- | ---: | --- |
| All plates first | 2,127 | Four plate crates, then three tumbler crates |
| Keep busy | 2,861 | Start a ready crate whenever possible, prefer the scarcer type and break ties in listed order |
| Search every distinct queue | 2,882 | Permit waiting for a future crate |

The default example starts with the stronger busy rule. The CSV column `listed_yes` always refers to the all-plates-first reference. In 3,168 cases no schedule covers even the existing booking. Looking only at the shelf would say yes 7,800 times, including 4,918 requests the model cannot honour. These totals count design points. They cannot estimate actual demand, saved time, additional loans or waste avoided.

### Two checks independent of the optimiser

1. Let `D` be minutes from opening to the booking, `R` minutes from tumbler arrival to the booking and `m` minutes per crate. The maximum number of new paired crates is `k = min(3, floor(D / (2m)), max(0, floor(R / m)))`. Each pair takes two checks and the second type can only start after arrival. Checking exactly `k` plates then `k` tumblers attains the bound. Cap the resulting surplus by opening stock. A negative surplus means the booking is already impossible. [The build](../scripts/build.mjs) verifies this formula for every cell and compares the entire CSV.
2. [A separate test](../test/replay.test.mjs) enumerates both choices whenever either type could be started. It allows forced idle time and forbids voluntary waiting. This best possible continuously busy policy gives the same yes/no results as the scarcity rule in every grid cell. Filter `search_yes = 1` and `balanced_yes = 0` to find all **21** genuinely wait-dependent full loans. Launch any of them from the [comparison view](comparison.jpg). The 755-case advantage over all plates first is a weaker comparison.

The [independent minute-by-minute oracle](../test/oracle.test.mjs) covers 150 seeded small cases including flexible cup allocations. Another [120 seeded cases](../test/decision.test.mjs) check the threshold and reconcile the slips in each view. [Delay tests](../test/delay.test.mjs) verify the fixed mix, early arrival guarantee and minimum replacement count on controlled examples. See the [run log](../evidence/build.txt).

## Two interruptions after a successful forecast

For every successful full request in the grid, [the replay script](../scripts/shift-replay.mjs) starts from its selected feasible order. It separately delays the start of the first tumbler crate by five minutes or reduces its usable count to 59 at its original finish. These are **two separate runs per case**. The first handover cannot be recalled.

| Incident | Original order still works | Only a reorder needed | One agreed delay could avoid extras | Extra stock required even with one delay |
| --- | ---: | ---: | ---: | ---: |
| Five minutes late | 2,172 | 0 | 710 | 0 |
| One missing tumbler | 1,702 | 64 | 180 | 936 |

Each row totals 2,882. In the last two columns, the original time requires extra stock even after the best reorder. The [complete results](../evidence/shift-replay.csv) point back to the original grid line. The unchanged order can have revised start times after a delay.

All remaining crates in this grid are present at restart. Each has the same duration and adds 60 pieces. As a separate check, count how many work slots remain before the booking and try every attainable split of those slots between the two types. The smallest total deficit must equal the solver’s extra-stock result. Round each outstanding type up to whole crates. Their combined work gives the earliest delayed pickup, provided enough crates exist. A [separate exhaustive test](../test/recovery-oracle.test.mjs) checks more varied small shifts. The replay counts describe designed examples only.

### Checking every spare option

[Open the incident browser](http://127.0.0.1:3201/#replay) and choose an interruption, a result and a grid line. The [phone view](replayPhone.jpg) links to a practice shift. The line number includes the header. Each desk URL carries only the grid line and the incident type. [The desk](../src/checkpoint.mjs) recovers the six inputs, solves the original queue, freezes all lines up to the first tumbler crate and applies that interruption. [The index](../src/incidents.mjs) selects rows for browsing. It cannot supply an answer to the desk.

The independent slot calculation also checks the **full set of useful combinations** for every incident. It compares all feasible splits of remaining slots, discards options for which another needs less of one type and no more of the other and compares the surviving set with the desk. A single smaller total would miss the distinction. There are 273 late starts with either 30 plates or 30 tumblers (123 cases), or either 60 plates or 60 tumblers (150 cases). In 18 short counts the alternatives have unequal totals. One extra tumbler and 60 extra plates each preserve the booking under different queues.

[spare-options.csv](../evidence/spare-options.csv) contains 582 options across those 291 incidents, ordered by piece count and queue changes. Join by `grid_line` and `incident` to [shift-replay.csv](../evidence/shift-replay.csv). They are a subset of its 5,764 rows. They do not represent 291 additional successful loans. The data do not establish which spare pieces a real volunteer would have on hand.

**[Line 5403, short by one](http://127.0.0.1:3201/desk#trial.5403.short1).** A 14:00 issue of 60 sets from 120 leaves 60 sets. P1 contributes 60 plates. T1 contributes only 59 tumblers. At 14:30 the desk has 120 plates and 119 tumblers for a 15:00 booking of 180. P2 and T2 plus one extra tumbler reach 180 of each. With 60 spare plates instead, T2 then T3 reach 180 plates and 239 tumblers. [Preview this option](spares.jpg). Without extras the earliest full pickup is 15:15.

### Does the time of discovery change the answer?

[Compare the two timelines](http://127.0.0.1:3201/#timing) or [view a screenshot](timing.jpg). Keep the original issue, stock, arrivals, station, durations and deadline fixed. Find the first tumbler crate in the original successful order. Take one usable piece from **that same identified crate** in both runs. In the first run a driver accurately identifies it before the first check. The desk still has to inspect every crate. In the second run it learns the count when that crate clears. No completed work can be changed. Neither run gets extra pieces or a later deadline.

| On-time result | Grid rows |
| --- | ---: |
| Original order works with the short crate | 1,702 |
| Reordering works even after discovery | 64 |
| Reordering works only with advance notice | 180 |
| Neither reorder works | 936 |

The [2,882 comparisons](../evidence/early-count.csv) reuse the successful forecasts above. Among 1,180 misses on the original order, 244 can be recovered with advance information and 64 after discovery. These totals count simulations, never additional loans or estimated field rates. The [paired calculation](../src/timing.mjs) compares the actual shelf at pickup after issuing the full request, even on runs where it would be unwise to do so. [Tests](../test/timing.test.mjs) verify the example and the distinction between the two runs.

**An independent bound for the early run.** With equal opening quantities, equal work times and one paired booking, let each whole check take `m` minutes. A pair of crates needs two slots overall, one of them after the tumblers arrive. Thus the number of crate pairs `k` is the minimum of three, the whole pairs of slots before pickup and the whole slots after the tumblers arrive. This is attainable by checking the plates first and finishing with the tumblers. For up to two pairs use the two intact tumbler crates. With three, only 179 tumblers clear. The paired contribution is `min(60 × k, 179)`. Add that to the opening stock and subtract the booking. If negative, the booking alone is infeasible. Otherwise cap the result at opening stock. The replay script checks this figure against every early maximum. This shortcut depends on the grid design.

Run `npm run replay` to compare all four saved replay tables, check all 9,600 input mappings and recreate all 5,764 desk links. It compares each proposed order with its confirmed event list. Only use `node scripts/shift-replay.mjs --csv` and `node scripts/check-reserve.mjs --csv` for a deliberate refresh after reviewing the methodology.

## Further checks worth doing

Try a real desk with anonymised records before making an operational claim. Record when crates are ready at the counter, timing error, the staffing pattern, the decision actually made and the outcome. Include ordinary days where waiting changes nothing. If simultaneous stations, overnight loans, sanitation requirements or uncertain release times dominate, revise the model before trusting any offer.
