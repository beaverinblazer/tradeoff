# Content

The course as data: JSON files, one item each, read by the app and checked by
`./tradeoff check:content` (also part of `./tradeoff check`). Nothing ships that fails the check.
Each failure names the file, the place in it and the reason.

`schema/` is the format. The Zod schemas say what each field is for, and the TypeScript types are
inferred from them. The app imports both from `@tradeoff/content/schema`.

| Folder or file | One item is | Its file name |
| --- | --- | --- |
| `course.json` | The units, the [domains](../docs/domains.md) scenarios are set in, the scenarios of the two tests | |
| `decisions/` | A decision and its page | `13-any-words.json`, by its number |
| `ladders/` | A decision's ladder | `13-any-words.json`, by its decision's number |
| `scenarios/` | One card with its answer key: fork, messy, shift, ask, price, compare or note | its `id` |
| `notes/` | A concept note; its practice is the `note` cards that name it | its `id` |
| `episodes/` | One step of the story, with its exercise | its `id` |
| `diagrams/` | A picture that grows: each part says at which step it appears | its `id` |
| `sessions/` | What an AI session's prompt is made of | its `id` |
| `sources/` | A page that was opened, and the day it was | its `id` |

`tools/content/fixture.ts` has a small made-up example of every kind.

## What to know when writing

- **Ladders** start from their outline in `docs/ladders/`, which says what each step rests on and which
  steps still need a source.
- **References.** Whatever an item names must exist, so write the sources first, then the
  decisions. `confusedWith` can name a decision only once its file is there.
- **Sources.** A decision, ladder, note or scenario cites at least one paper, documentation page,
  postmortem or law. An essay can only stand beside one. DDIA is never a source: list its chapters
  in `ddia`.
- **Answer keys** hold what the three independent runs answered. If a run differs from the answer,
  the item needs `contested` with the reason experts split, and the other answer goes in
  `accepted`, for partial credit. For a shift, only another direction counts as differing; for an ask
  card, only questions worth less; neither has an `accepted` list, and what a run answered earns
  partial credit there once the item is contested.
- **An accepted answer makes its own case.** It has the same fields as the answer itself: why, and
  on a fork its reason, deciding words, cost and what flips it. A learner who picks it and gives its
  reason is right about the reason, and a Defend card on it is judged by its own cost.
- **Order.** The app shuffles reasons, choices and questions, so none may lean on its place ("all of
  the above"). A fork's right option with another reason earns only partial credit, so exactly one
  reason must be the one that decides.
- **Quotes.** `decidedBy` and a messy case's `constraints` repeat the scenario's words exactly.
- **Fast-moving content** has `checked`, the day it was last checked. Decisions and notes in
  `ai-features` and `ai-agents` must have it. It fails once it is more than six months old, even if
  nothing else changed: read the item again with its sources, then set the new date. A decision's date
  covers its ladder and scenarios too.
- **Controls** are the five decisions of the closing unit. Until then only the tests in
  `course.json` use them: nothing taught may name them, and neither may a mock review. The check sees
  references, not hints in the wording.
- **Diagrams** are placed by hand on a grid of `column` and `row`; the app routes the arrows and
  leaves out rows and columns that are empty at a step. More than three columns and more than three
  rows at the same step is refused: a phone has room for three boxes side by side, and the app turns
  the grid on its side if need be.
  - Three columns fit a phone only with short words, which is not checked: the longest words of the
    three columns together have about 27 letters, or nine each. A label can break at a space or after
    a hyphen, never inside a word. An arrow that has to go round the outside takes room too. What
    does not fit scrolls sideways.
  - An arrow's label stays on its arrow where it fits. On a phone with three columns, nearly every
    label on a sideways arrow becomes a number, even a short one, with the text under the diagram.
  - A box with arrows on all four sides leaves no way round it: another arrow may run behind a label
    there. Place the boxes differently, or draw fewer arrows.
- **The audience** is never a job title. "As a manager, …", "you are the tech lead" and "the learner
  is an engineer" are refused everywhere. "For tech leads:", "a guide for managers" and "engineers
  must know" are refused in text that teaches, but allowed where a scene is told or
  explained (a scenario with its key, a ladder's steps, a story, a session's case), since they can be
  about its own people. An AI session's `persona` speaks to the AI, so there "you" may have a title.

Not checked: wording that gives an answer away, and whether the course is complete.

## Adding a rule

A rule about one file goes into its schema. A rule between files, or one that needs today's date, is
a function in `tools/content/rules/`, listed in `tools/content/check.ts`. Either way it gets a test
named after it, in `tools/content/`, that fails without it.
