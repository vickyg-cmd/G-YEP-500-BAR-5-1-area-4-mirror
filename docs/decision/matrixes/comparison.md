# Comparison of the decision matrices

Compared on 16/11/2026 in the team chat, after each matrix was posted with its score per criterion. Matrices: [kamal999A](matrix-kamal.md), [AlecBeausoleil](matrix-alec.md), [FranciscooGarciaa](../../../decision/matrix-franciscoogarciaa.md), vickyg-cmd (scores posted in the team chat). Each was filled alone with the [template](template.md): 5 criteria, weights 1 to 3, scores 1 to 5.

## Scores side by side

Each cell: Stack A / Stack B / Stack C.

| Criterion | Weight | kamal999A | AlecBeausoleil | FranciscooGarciaa | vickyg-cmd | Largest gap |
|---|---|---|---|---|---|---|
| Fits the need | ×3 | 4 / 3 / 3 | 4 / 3 / 3 | 4 / 3 / 2 | 4 / 3 / 2 | 1 point (C) |
| Proof of concept | ×2 | 3 / 4 / 4 | 3 / 4 / 4 | 3 / 5 / 4 | 3 / 4 / 4 | 1 point (B) |
| Security | ×2 | 4 / 3 / 3 | 4 / 3 / 3 | 4 / 2 / 2 | 4 / 3 / 3 | 1 point (B and C) |
| Ecosystem | ×1 | 4 / 3 / 4 | 4 / 4 / 4 | 4 / 3 / 4 | 4 / 3 / 4 | 1 point (B) |
| Team strengths | ×1 | 5 / 2 / 2 | 5 / 2 / 1 | 4 / 2 / 2 | 4 / 2 / 3 | **2 points (C)** |
| **Weighted total** (max 45) | | **35 / 28 / 29** | **35 / 29 / 28** | **34 / 28 / 24** | **34 / 28 / 27** | |

## Divergences over 2 points

**None.** No criterion has two members more than 2 points apart. The largest gap is exactly 2 points, on Team strengths for Stack C (see finding 1). All four matrices rank Stack A first, with 34 or 35 points.

## Findings below the threshold

The bootstrap reads a gap as "the two of you are not evaluating the same thing". Our gaps have three causes:

1. **Team strengths: different methods, and survey answers arriving one by one.** This is the largest gap: AlecBeausoleil gives Stack C a 1, vickyg-cmd a 3. kamal999A and AlecBeausoleil turned the survey into points (never used 0, tried 1, shipped 2) and scored from the total. FranciscooGarciaa scored from the table directly, and counted that NestJS was new to him. vickyg-cmd scored the team's experience including her own, and she had shipped Vue and Kotlin, two of Stack C's four technologies. The matrices were also filled with 2, 3 or 4 survey answers: with all four, Stack C has 9 points out of 32, level with B, and kamal999A moved C from 1 to 2. The reading of the data differed, and so did the data itself.
2. **Security: how much a fixable finding costs.** FranciscooGarciaa gives B and C a 2: a root database user and secrets repeated in `.env` count as several risks for him. The other three count them as one real risk (3). The findings themselves are the same in the four matrices.
3. **Proof of concept for B, and Ecosystem for B: how much setup counts.** FranciscooGarciaa gives B a 5 for reaching all five tests fastest. The others keep it at 4 because B has no server tests. AlecBeausoleil gives B's ecosystem a 4, the others a 3 for the Spring Initializr version problem and the deprecated Flutter import.

## Disagreements settled before scoring

| Disagreement | Proposals | How it was settled |
|---|---|---|
| Format of the weights | percentages (30 / 20 / 20 / 15 / 15), or weights from 1 to 3 | 1 to 3, as the bootstrap asks, keeping the same order (3 / 2 / 2 / 1 / 1). Agreed in the chat before anyone scored |
| Meaning of a score | 5 = best of the three and 1 = worst, or 5 = excellent and 1 = could block the project, judged against what AREA needs | the template's scale, judged against AREA's needs, so a weak stack cannot get a 5 just because the others are weaker |

## Known limit of the comparison

Two members had already shipped the four technologies of Stack A, and the bootstrap asks to spike technologies nobody has shipped. The three stacks came from the course's example, and the team compared them with the same protocol anyway. Familiarity is measured openly, in Team strengths, the criterion with the lowest weight. Without it, Stack A still comes first in all four matrices.

## Result for the recommendation

Stack A comes first in all four matrices, by 6 points over the second each time. The criteria that decide it are **Fits the need** (all four give A a 4, B and C at most a 3) and **Security** (A a 4 in every matrix). Stack A's weakest point is the same in all four: Proof of concept, because its mobile app was never run.
