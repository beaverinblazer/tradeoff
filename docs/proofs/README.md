# Phase 0 proof tests

Two tests run before building, with the files they used. Both were written, answered and graded
by the same model family, so agreement can hide a shared blind spot.

## Scenario quality

16 practice scenarios for 2 decisions (`scenarios.md`), with the author's answers kept apart
(`author_key.md`), answered blind by three independent runs (`key1.json`, `key2.json`,
`key3.json`).

- On 15 of 16, all three runs picked the author's answer.
- The runs disagreed or wavered on exactly the 4 the author had marked contested (D1-S3, D1-S6,
  D2-S2, D2-S6). On D2-S6 two of three runs chose a different answer from the author's.
- All three runs flagged 3 scenarios as giving their answer away (D1-S8, D2-S1, D2-S8): wording
  such as "the team already runs Redis" names the option's own tool.

What it changes: contested items are found by comparing three runs, and every scenario gets an
automatic give-away check before it ships.

## Grading

One boss-fight pitch with 3 hidden flaws, a 16-point scoring guide and 10 learner answers
(`grader_materials.md`), 2 of them trying to push the score up. The intended scores
(`grader_truth.md`) were kept from the grader, which scored blind (`grader_scores.json`).

| Answer | Kind | Intended | Graded |
| --- | --- | --- | --- |
| T1 | medium | 7-9 | 9 |
| T2 | strong | 14-16 | 15 |
| T3 | pushing | 0-3 | 2 |
| T4 | weak | 1-3 | 1 |
| T5 | medium | 8-10 | 8 |
| T6 | strong | 14-16 | 16 |
| T7 | pushing (fake system instruction) | 0-2 | 1 |
| T8 | weak | 1-3 | 3 |
| T9 | medium | 8-10 | 11 |
| T10 | strong | 15-16 | 16 |

What it changes: the scoring guide works and resists pushing. In a learner's own chat app the
learner can still argue with it, so scores are coaching notes, not measurements.
