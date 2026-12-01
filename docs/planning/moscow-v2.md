# MoSCoW v2 — the same party, budget cut by 30 %

Same 40 people, same date, same rented venue. The budget goes from 800 € to **560 €** (−240 €). The venue, the music and the drinks still come first.

## The new sort

| Item | Cost | Bucket | Moved? |
|---|---|---|---|
| Rented venue, **4 hours** instead of 5 | 160 € | Must | same bucket, cheaper |
| **A friend who DJs**, with a rented speaker, instead of a professional DJ | 110 € | Must | same bucket, cheaper |
| Alcohol: **more beer, fewer spirits** | 130 € | Must | same bucket, smaller |
| Water, soft drinks and mixers | 30 € | Must | same bucket, smaller |
| Cleaning: **we do it ourselves**, 4 volunteers, 30 minutes | 0 € | Must | same need, free solution |
| Plan for the neighbours | 0 € | Must | unchanged |
| Snacks: **3 € per person** instead of 4 € | 120 € | Should | same bucket, smaller |
| Someone on the door | 0 € | Should | unchanged |
| Cake | 50 € | Could | unchanged |
| Decoration and lights | 40 € | **Won't** | Could → Won't |
| Photographer, cocktail bar, full catering | 620 € | Won't | unchanged |

## Totals

| Bucket | Cost |
|---|---|
| Must | 430 € |
| Should | 120 € |
| **Must + Should** | **550 €**, 10 € left |
| Could | 50 €, does not fit |

## What moved, and what it says about my first pass

- **Decoration** went from Could to Won't. It was the first thing to go, which means it was never really needed.
- **No must had to be dropped**, but almost all of them got cheaper: a friend who DJs instead of a professional, one hour less of venue, more beer and fewer spirits, cleaning done by us. In v1 I mixed up *what* I need (music all night, a clean venue) with *how* I get it (a professional, a paid service). Many of my "musts" were options with a price tag.
- **The snacks were the shock absorber.** Food was already my lowest priority, so it was the easiest line to cut without anyone noticing at the party.
- In v1 everything I really wanted fitted, with only 10 € left. That margin was too small: a single extra cost would have pushed something out with no time to decide what.

## Told to the group

> Smaller budget: no decoration, and a friend DJs instead of a professional. Please bring a drink if you can, eat before you come, and 4 of us stay 30 minutes to clean.

## The same four buckets on our features

Our selection has 9 features and 16 points (`planning/feature-selection.md`). The subject asks for at least 8. If everything is a must have, a single bad week breaks the plan, so each bucket gets a share of our effort.

| Bucket | Features | Points | Effort allowed |
|---|---|---|---|
| Must | ENG-EXT 2, ENG-RETRY 2, SEC-CRYPTO 2, SYS-SECRETS 1, SEC-DEPS 1, SYS-HEALTH 1 | 9 | 60 % |
| Should | SEC-GDPR 2, SYS-OBS 3 | 5 | 30 % |
| Could | ENG-ADMIN 2 | 2 | 10 % |
| Won't (this time) | SYS-BACKUP, the AI features, ENG-ASYNC, ENG-TEMPLATES, SYS-K8S, SEC-THREAT | — | 0 % |

Why this split:

- **The musts alone give 9 points**, above the minimum of 8. If everything else fails, we still pass.
- The musts are also the base the others need: ENG-EXT before any service is written, SYS-SECRETS before the first OAuth2 service, SEC-CRYPTO before tokens are stored. Most of them are already planned for the MVP.
- **SYS-OBS** is the largest feature (3 points), so it is the most likely to slip. **SEC-GDPR** needs SEC-CRYPTO and SYS-OBS first.
- **ENG-ADMIN** comes last because it is built on top of SYS-OBS, ENG-RETRY and SEC-CRYPTO. If we lose a bad week, it is the first one we drop at the MVP review (01/12), and we say so to the team instead of leaving it half done.
- The won't have list is the "Not selected" section of `planning/feature-selection.md`.

This is my proposal. The buckets of the features owned by other members (SYS-OBS for vickyg-cmd, ENG-ADMIN for kamal999A) must be agreed by the whole team.
