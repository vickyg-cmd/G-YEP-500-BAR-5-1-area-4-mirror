# Moving WBS

Bootstrap exercise "Thirty tasks to move out".

## Scenario

I move out of my studio in three weeks (15 working days) and I hand over the keys on the last Friday. A late handover costs one more month of rent. I do the move myself, with two friends for the moving day.

## How to read it

- **Duration:** working days. `0.25` is two hours and `0.5` is half a day, the longest a task of work may take.
- **wait:** time that passes without any work from me (a letter in the post, buyers coming, paint drying). A wait can be longer than half a day. Waits are counted in working days to keep the model simple.
- **Predecessors:** tasks that must be finished before this one can start.
- **Bold rows** are on the critical path.

## Tasks

| Id | Task | Duration | Predecessors |
|---|---|---|---|
| **T01** | **Read the lease: notice clause, cleaning and inspection rules** | **0.25** | — |
| T02 | Send the notice letter by registered mail | 0.25 | T01 |
| T03 | wait: letter delivered, landlord confirms the handover date | 3 | T02 |
| T04 | Confirm the access date of the new home with the new landlord | 0.25 | — |
| T05 | Choose the moving day (needs both dates) | 0.25 | T03, T04 |
| T06 | Book the van | 0.25 | T05 |
| T07 | Ask two friends to help on moving day | 0.25 | T05 |
| **T08** | **Sort belongings: keep, sell, give, throw** | **0.5** | **T01** |
| **T09** | **Photograph and post the items to sell** | **0.5** | **T08** |
| **T10** | **wait: items sold and collected by the buyers** | **4** | **T09** |
| T11 | Book bulky-waste collection and charity drop-off | 0.5 | T08 |
| T12 | Collect boxes and tape | 0.5 | T08 |
| T13 | Pack rarely used things: books, decoration, off-season clothes | 0.5 | T12 |
| T14 | Pack the kitchen, except the essentials | 0.5 | T12 |
| T15 | Pack the bathroom and the clothes | 0.5 | T12 |
| T16 | Dismantle the bed and the shelves | 0.5 | T13, T14, T15 |
| T17 | Request the internet transfer to the new home | 0.25 | T04 |
| T18 | wait: operator installs the line at the new home | 5 | T17 |
| T19 | Close the electricity, gas and water contracts for the moving day | 0.25 | T05 |
| T20 | Cancel or transfer the home insurance | 0.25 | T05 |
| T21 | Change address: bank, employer, health insurance | 0.5 | T04 |
| T22 | Set up mail forwarding | 0.25 | T04 |
| **T23** | **Moving day: load the van and drive** | **0.5** | **T06, T07, T10, T11, T16** |
| T24 | Unload at the new home | 0.5 | T23 |
| T25 | Buy filler, paint and cleaning products | 0.25 | T01 |
| **T26** | **Patch and paint the holes in the walls** | **0.5** | **T23, T25** |
| **T27** | **wait: paint dries** | **1** | **T26** |
| T28 | Clean the kitchen and the bathroom | 0.5 | T23, T25 |
| **T29** | **Clean the floors and the windows** | **0.5** | **T27, T28** |
| **T30** | **Take the meter readings and photos of every room** | **0.25** | **T29, T19** |
| **T31** | **Final inspection with the landlord** | **0.5** | **T30** |
| **T32** | **Hand over the keys** | **0.25** | **T31** |
| T33 | Ask for the deposit back in writing (after the handover, so not on the critical path) | 0.25 | T32 |

33 tasks: 29 of work and 4 waits (T03, T10, T18, T27).

## Critical path

Earliest start and finish, counted from day 0, with no limit on the people available:

| Id | Start | Finish |
|---|---|---|
| T01 | 0 | 0.25 |
| T08 | 0.25 | 0.75 |
| T09 | 0.75 | 1.25 |
| T10 | 1.25 | 5.25 |
| T23 | 5.25 | 5.75 |
| T26 | 5.75 | 6.25 |
| T27 | 6.25 | 7.25 |
| T29 | 7.25 | 7.75 |
| T30 | 7.75 | 8.0 |
| T31 | 8.0 | 8.5 |
| T32 | 8.5 | 8.75 |

**T01 → T08 → T09 → T10 → T23 → T26 → T27 → T29 → T30 → T31 → T32 = 8.75 days.**

Check: 0.25 + 0.5 + 0.5 + 4 + 0.5 + 0.5 + 1 + 0.5 + 0.25 + 0.5 + 0.25 = 8.75.

I expected the notice letter (T02 → T03) to drive the date, but it has 1.25 days of float. What drives it is selling my things, because the buyers set the pace, and then the paint drying after the van is loaded.

## The three questions

**Which task can slip by two days without moving the key handover date?**
T11, booking the bulky-waste collection and the charity drop-off. It has 4 days of float. T16 (dismantle the bed and the shelves) and the packing tasks T13, T14 and T15 have 3 days each. The internet chain (T17, T18) does not lead to the handover at all.

**Which task moves everything the moment it slips by one hour?**
Every task on the critical path has zero float, but the one I trust least is T10, the buyers collecting the items. It lasts 4 days and depends on strangers: if one buyer does not come, the item is still in the studio on moving day. T27 (paint dries) is the second one, because nothing can speed it up and the floors cannot be cleaned until it is done.

**Where do two tasks fight over the same person on the same day?**
In three places, since I do the work myself:
- T13, T14 and T15 (packing) all start at day 1.25 and last half a day each. That is 1.5 days of work in a half-day window. They have 3 days of float, so they only stretch.
- T06, T07, T19 and T20 all start at day 3.75 and last 0.25 each. That is a full day of work in a two-hour window. T06 and T07 have 1.25 days of float and T19 and T20 have more, so I book the van and ask my friends first.
- T24, T26 and T28 all start at day 5.75 and last half a day each. T26 is on the critical path, so it goes first. But T24 (unloading) cannot move, because the van is rented for one day. I would ask a friend to unload while I patch the walls.

## Resource check

Adding up all the work gives 11 days of hands-on effort for one person, against a critical path of 8.75 days. I cannot do two things at once, so the real plan is closer to 11 days than 8.75. With 15 working days available, the margin is about 4 days.
