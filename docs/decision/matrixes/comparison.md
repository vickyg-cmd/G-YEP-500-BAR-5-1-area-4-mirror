# Comparison of the decision matrices

Compared on 16/11/2026 in the team chat, after each matrix was posted with its score per criterion. Matrices: [kamal999A](matrix-kamal.md), [AlecBeausoleil](matrix-alec.md), FranciscooGarciaa. Each was filled alone with the [template](template.md): 5 criteria, weights 1 to 3, scores 1 to 5.

## Scores side by side

Each cell: Stack A / Stack B / Stack C.

| Criterion | Weight | kamal999A | AlecBeausoleil | FranciscooGarciaa | Largest gap |
|---|---|---|---|---|---|
| Fits the need | ×3 | 4 / 3 / 3 | 4 / 3 / 3 | 4 / 3 / 2 | 1 point (C) |
| Proof of concept | ×2 | 3 / 4 / 4 | 3 / 4 / 4 | 3 / 5 / 4 | 1 point (B) |
| Security | ×2 | 4 / 3 / 3 | 4 / 3 / 3 | 4 / 2 / 2 | 1 point (B and C) |
| Ecosystem | ×1 | 4 / 3 / 4 | 4 / 4 / 4 | 4 / 3 / 4 | 1 point (B) |
| Team strengths | ×1 | 5 / 2 / 2 | 5 / 2 / 1 | 4 / 2 / 2 | 1 point (A and C) |
| **Weighted total** (max 45) | | **35 / 28 / 29** | **35 / 29 / 28** | **34 / 28 / 24** | |

## Divergences over 2 points

**None.** No criterion has two members more than 2 points apart. All three matrices rank Stack A first, with 34 or 35 points.

## Findings below the threshold

The bootstrap reads a gap as "the two of you are not evaluating the same thing". Our 1-point gaps have three causes:

1. **Team strengths: two methods, and survey answers arriving one by one.** kamal999A and AlecBeausoleil turned the survey into points (never used 0, tried 1, shipped 2) and scored from the total. FranciscooGarciaa scored from the table directly, and counted that NestJS was new to him. The matrices were also filled with 2, 3 or 4 answers: with all four, Stack C has 9 points out of 32, level with B, and kamal999A moved C from 1 to 2. The reading of the data differed, and so did the data itself.
2. **Security: how much a fixable finding costs.** FranciscooGarciaa gives B and C a 2: a root database user and secrets repeated in `.env` count as several risks for him. The other two count them as one real risk (3). The findings themselves are the same in the three matrices.
3. **Proof of concept for B, and Ecosystem for B: how much setup counts.** FranciscooGarciaa gives B a 5 for reaching all five tests fastest. The others keep it at 4 because B has no server tests. AlecBeausoleil gives B's ecosystem a 4, the others a 3 for the Spring Initializr version problem and the deprecated Flutter import.

## Disagreements settled before scoring

| Disagreement | Proposals | How it was settled |
|---|---|---|
| Format of the weights | percentages (30 / 20 / 20 / 15 / 15), or weights from 1 to 3 | 1 to 3, as the bootstrap asks, keeping the same order (3 / 2 / 2 / 1 / 1). Agreed in the chat before anyone scored |
| Meaning of a score | 5 = best of the three and 1 = worst, or 5 = excellent and 1 = could block the project, judged against what AREA needs | the template's scale, judged against AREA's needs, so a weak stack cannot get a 5 just because the others are weaker |

## Known limit of the comparison

Two members had already shipped the four technologies of Stack A, and the bootstrap asks to spike technologies nobody has shipped. The three stacks came from the course's example, and the team compared them with the same protocol anyway. Familiarity is measured openly, in Team strengths, the criterion with the lowest weight. Without it, Stack A still comes first in the three matrices.

## Result for the recommendation

Stack A comes first in all three matrices, by 6 points over the second. The criteria that decide it are **Fits the need** (all three give A a 4, B and C at most a 3) and **Security** (A a 4 in every matrix). Stack A's weakest point is the same in all three: Proof of concept, because its mobile app was never run.
