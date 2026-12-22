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
- **The two tests** in `course.json` ask the same scenarios: `final` repeats `weekZero`, or is empty while
  the closing unit has no episode. They need a question on each control and some on taught decisions, all
  written for the tests alone. The more there are on both sides, the less chance decides the result.
- **Controls** are the five decisions of the closing unit. Until then only the tests in
  `course.json` use them: nothing taught may name them, and neither may a mock review. The check sees
  references, not hints in the wording.
- **Diagrams** are placed by hand on a grid of `column` and `row`; the app routes the arrows and
  leaves out rows and columns that are empty at a step. [Checking a diagram](#checking-a-diagram) says
  how to see one and what is refused.
- **The audience** is never a job title. "As a manager, …", "you are the tech lead" and "the learner
  is an engineer" are refused everywhere. "For tech leads:", "a guide for managers" and "engineers
  must know" are refused in text that teaches, but allowed where a scene is told or
  explained (a scenario with its key, a ladder's steps, a story, a session's case), since they can be
  about its own people. An AI session's `persona` speaks to the AI, so there "you" may have a title.

- **What is online stays.** A learner's progress names scenarios, episodes and notes by id, decisions and
  sessions by number. So nothing listed in `tools/content/live-ids.json` is removed, renamed or made to stand
  for something else (another kind of card, another decision for a card or an episode, a test's question as
  practice). Text, keys, an episode's place and its steps may change. To replace a card, rewrite it under its
  id, or add a new one beside it.
- **A session that is online keeps its `after`** if it can. Somebody may have it open in their chat, and with a
  later `after` they can't paste its result until that episode is done. The check does not ask for this.

- **Give-aways** have [their own part](#wording-that-gives-the-answer-away) below.

Not checked: whether the course is complete.

## Writing an item

Learnt from the sample, the first content written.

**An order that works, for one decision:** open its sources and note what each one really says; then the
page, the ladder, the cards, and last the episodes with their diagram. Then go through all of it in
`./tradeoff dev`, 360px wide, before the next decision.

**Text**

- A scenario is shown as one paragraph, about 50 to 90 words. Stories and notes keep their line breaks (`\n`).
- Begin with who does what, and give one odd, concrete detail (the choir, the brass bands). It is what
  keeps two cards of a decision apart.
- Say in plain words what a number leads to in the case, not that it is large.
- Do the sums of each `why` again on paper: a day has about 100,000 seconds, and growth adds up quickly.
- What is said of a source stays inside what it says. "About six hours" and "about 50 cases" are better
  than a number the page doesn't have.
- Hold a `for` sentence against the visible claim it carries, also after making it narrower: what the page
  no longer covers needs another source, or goes.
- A document with tracked changes (a position of the EU's Council or Parliament, a draft law) is read as an
  image, page by page. In its extracted text, what was struck out stands there as if it were still valid.

**Cards**

- A fork has one fact for each wrong option that makes it tempting, and one that rules it out. If the
  second is missing, the blind runs call that option "nearly as good".
- Exactly one reason decides. A second reason that is true and also speaks for the answer makes the card
  unfair: turn it into one that is true but beside the point, or that is wrong.
- A shift is `less` only if the choice still fits most of the case. If it has lost its ground, it is
  `much-less`, and the runs will say so. Spread the directions: `same` and `more` are easily forgotten.
- A note card is read as "It follows that …", so its choices are consequences, about equally long.
- The last sentence of a scenario gives the most away. Often the card is better without it.
- Read all new cards once more next to the week-0 tests of the five controls (`scenarios/test-*.json`).
  The check can't see that a card teaches the same thing in another trade; one in the sample did.
- A ladder step can't hold a second right answer. Name it in the step's `why`, or mark the step as
  contested if experts really split.

**Diagrams**

- Steps are numbered by the episode's place in its unit, so that episodes written later fit in between.
- Put the part with the most arrows in the middle column, and what it reads in the right one.

**The story's people** in the episodes written so far: Liis, one of the first three engineers, who thinks
before speaking, and Marek, who says what others think. Neither has a pronoun or a title anywhere. The
learner is "you", and leads the reviews.

**Ten rules, from the review of the sample**

1. Every fork has one fact that speaks for a wrong option and is still true at the end. If all facts point
   the same way, it is not a scenario.
2. Tell what happens, not what it means: "whoever buys is told at that moment", not "half a minute late
   does no harm". The learner draws the conclusion.
3. In at least two cards of a decision a number does the ruling out, so that it has to be worked out.
4. For each decision: three quick cards, five that need a look, two that make you stop. Note which is which.
   Three blind runs that agree show a clear key, not a good card.
5. The right choice is the longest one about as often as chance would have it: a third, and never more than
   two in five. Count it over reasons, notes, prices and compare cards. Never the longest is a sign as well.
6. A wrong choice is something a colleague has really said. No jokes among choices or questions. In a compare
   card, wrong choices are true of one of the two cases.
7. At most one shift in three is `much-less`.
8. No twins. Put a decision's cards, its episode and its week-0 test side by side, and write down the one
   fact that decides each. If two are the same, change one, and never the test.
9. Work time limits through from end to end: the time to make it, plus the time it is kept, plus the time
   until the next look. The same for growth: is the next design ready before this one is full?
10. In a card about what an agent may do, name the act itself. Otherwise "suggest" and "ask first" become the
    same thing.

And a habit to watch: "somebody" and "nobody". A clerk, a baker or a driver is better.

**And from the reviews of units 1 to 4**

11. The one fact that decides a card is in its text, not only in its `why`, and so is the fact that rules out
    each other option. Write it down for each card and ladder step, and look for it in the text.
12. Give the losing side a real number too: "€50,000 a month", not "sales are against it". It is the easiest
    way to a card that makes you stop. Work out what the rejected option could do at its best.
13. Tell what people did, not why. A survey or a quote that states the reason gives the answer away. In a price
    card, let something happen that makes the cost felt.
14. Of a note's four cards at least one has to be worked out, by a number or by a claim that is wrong and
    sounds right. It never uses the note's own numbers.
15. Twins hide in the sum and in the shape of a decision, not in the words. Compare those, within the unit and
    with the units on `main`.
16. Do the sums of `why`, `cost`, `whatFlips` and the last ladder step once more. The mistakes were there.
17. An average is not a limit: where a card turns on overload, say what comes in and what one server can take.
    And "never", "at once" or "nobody can" is rarely what the source says.
18. In a shift, the new fact covers exactly what the reasoning covers, and the old harm stands on the card.
19. In a flaw exercise, say "box" or "arrow" if only one of them is fully right.
20. After any change of a card's text: blind runs and a direct reader again, the longest choice counted again, and the unit
    searched for the same claim elsewhere.
21. A contested decision has a card on which good engineers really split, or its page says why the cards don't.

**And from the reviews of units 5 to 9**

22. **A card that makes one stop sets price against price:** both options cost something, and the text has the
    numbers for both. The runs do a sum without noticing it, so they can't tell how hard a card is. You can.
23. Look for the cheapest form of each rejected option: a check in front, the same thing done every hour, one
    more person. If the text doesn't rule it out, a good learner picks it, and is right. When a `why` rejects an
    option at one setting (every five seconds), try the next one too (every ten).
24. An accepted answer whose own `whatFlips` is already true in the text can't be accepted.
25. The exercises of episodes, estimates and outages count when you look for twins, as cards do.
26. Follow each number through every group, step and person in the text, and say if a sum is for each time or for
    all of them. Check a "per minute" or "all day" of the story against the company's size at that point.
27. When a number changes, look for it in the ladders and AI sessions too.
28. In an outage every detail is in the report, also what was *not* the matter. A fact from the report rules
    out each wrong choice.
29. If a claim rests on one product's page, name the product. The same word means another thing in the next one.
30. An easy shift gets harder by a second half of the new fact that cancels the obvious effect.
31. Test each hidden flaw of an AI session against every fact of its case. One stray fact can undo it.
32. A page is one source: look for its address in `sources/` before you write a new file.

**And from the reviews of units 10 to 14**

33. "Not yet" is an option too. Work out when it is full and how long the work takes, and test every "act now"
    against waiting. "Nobody knows when" fails if the text gives any window: a plan for that window is cheaper.
34. Hold the winner to the argument that rules out the loser. Often it hits both.
35. Put the changed number of a `whatFlips` into the sum of the `why`. Every other constraint must still hold.
36. A price card shows a loss that couldn't happen under the other options.
37. No reason argues for another choice than its own, and none does the sum for the learner. When you make a wrong
    one longer, add a detail, not a conclusion.
38. When a `why` is rewritten, or an answer is accepted later, read it against every choice and reason again. Whoever
    picked a wrong one reads only that text.
39. A theorem comes with conditions, and a law with a status. The condition that decides is in the text; the status,
    from the issuer's own site, is in the sentence the learner reads, with its date.
40. Test an example against the known weakness of the chosen option, and against the default setting of the source.
    Search by meaning is bad at "without", and that matters with an allergy.
41. What the company bought, built or found in an earlier episode is still there. Read the episodes before yours, also
    those of a unit that is still being written.
42. The guide of an AI session scores what a move achieves, never one particular move. Play it with a good learner
    whose design is another one.
43. A figure or a firm that comes back in a ladder, a card and a session has the same facts everywhere.
44. When a fact rules out a way "through X", say that everything goes through X. A repair, also one the reviewer
    proposed, is tested against the same objection as the text it replaces.
45. Cards made hard by a price drift towards one sum: minutes saved times a wage, against a fee. Count that shape for
    each decision, as you count the longest choice.
46. Units written at the same time are compared card by card, by shape and not by words, before they are reviewed.

**And from the reviews of units 15 to 18**

47. Test each *wrong* choice against the cited source and the card's own numbers too. "Which shortens it most?" needs
    every choice worked out: three blind runs once agreed with a wrong key, and ten lines of code found it.
48. When a fix changes the question, all its choices are new: each was written to be wrong for the old one.
49. An estimate's range leaves out the number that the typical mistake gives.
50. For a shift, work out which share of the new case the choice still fits. Below half it isn't `less`.
51. Count what is there already, not only what comes in; ask who is counted twice; ask what the second time costs.
52. Give the harm to the other one of two people, and ask what it still does under the winner. A note on the person's
    own device is the cheapest memory, and "show now, correct later" the cheapest check.
53. If people leave in a test, say what drove them away. The same sign can speak for either side.
54. Two choices that lead to the same act test a word, not a judgment.
55. A source that is silent doesn't show that something wasn't there. A ruling covers only the facts it had, a law only
    the cases that meet its conditions, and each part of a legal sentence has its own article.
56. "Many tools do X" needs more than one tool's page. A sentence about "our cards" is checked against each card.
57. The strong answer of a page is one of its options: it must survive every step and card of that decision. The first
    ladder step changes a fact of the episode before it.
58. Count the moral of the sums. If the careful choice always pays, the learner learns the wrong thing.
59. `accepted` and `contested` are two things: three equal runs may leave an accepted answer, never `contested`.
60. When a session that is online changes, open its result page as somebody who did the old version.

**And from the reviews of units 19, 20 and the tests**

61. Compare a test question with the episodes too, and with every card of the course. The same wrong reason in two
    items is the surest sign of a twin.
62. A control is as hard as the questions on taught decisions. One that everybody gets right at the start can't show
    anything, and neither can one that everybody gets right at the end.
63. An id shows in reports and addresses, so it names the topic, never the answer.
64. When a session's scoring guide gets more generous, play a weak learner against it, not only a good one.
65. The cheapest forms people forget to rule out: a later end date, one view that hides what is marked, a program that
    offers each update to everybody.

**The blind runs** make the answer keys: three fresh agents answer every card and exercise without seeing
a key or each other. `./tradeoff blind` does the paperwork; it calls no AI, and git ignores its folder, `blind/`.

1. Write the cards with `"runs": []`. The content check refuses that until the runs are in, the sheets don't.
2. `./tradeoff blind` puts on sheets every card and episode that your branch adds, committed or not. What is
   on an earlier sheet as it is now is left out, so after rewording a card the same command takes just that
   one. `./tradeoff blind <id> <id>` takes the items you name, new or not.
3. It lists the files, `blind/<batch>/sheet-<n>-run-<1 to 3>.md`: give each to a fresh agent of its own, which
   reads that file only and saves its answers next to it, under the name the sheet gives. Never show it
   `not-for-the-runs.json`, which says what the numbers stand for.
4. `./tradeoff blind report` reads the answers of the newest batch (or `report <batch>`) and shows each item
   next to its key: what differs, the second-best answer and why, how much weighing it took (1 to 3) and
   between which two, and the phrases that all three quote as giving the answer away (they miss most: see
   [below](#what-the-check-cannot-see)). It names answers that are
   missing or can't be read. First come the items to look at, and each has the `"runs"` to copy into its key.
5. `./tradeoff blind count` counts what the ten rules ask for over the cards your branch adds, over the ids you
   name, or with `--all` over the whole course: how often the right choice is the longest and where it
   stands, the directions of the shifts, the domains of each decision.

A sheet mixes about twenty items of different decisions, never two cards of one note, and each run has them,
their choices and their reasons in another order. An item is contested only if the runs differ. It is run
again only after its text has changed, and the first three runs on the final text count, also when they
split: runs that are drawn again until they agree say nothing. The second-best answers and the weighing show
weak and easy cards even where all three agree. Estimates and outages have no place for their runs: say on
the issue what they answered. Ladder steps are not on the sheets.

## Checking a diagram

1. `./tradeoff check:content` lays out every step of every diagram as the app does on a phone 360px
   wide, and refuses one that would have to be scrolled sideways. It names the file, the steps, how
   many px too wide they are and the boxes that set each column's width.
2. `./tradeoff dev`, then <http://localhost:5173/preview/diagram.html>: the diagrams in
   `diagrams/` come first, step by step. Make the window 360px wide (or use the browser's device
   toolbar) to see them as on a phone. The page is for the dev server only and is not built.

What makes a diagram fit:

- A phone has room for about three boxes side by side, with short words: the longest words of three
  columns together have about 27 letters, or nine each. A label can break at a space or after a
  hyphen, never inside a word. The app draws the grid on its side if that fits and it does not fit
  as written, so then it is the rows that stand side by side.
- An arrow that has to go round the outside takes room too.
- An arrow's label stays on its arrow where it fits. On a phone with three columns, nearly every
  label on a sideways arrow becomes a number, even a short one, with the text under the diagram.
- A box with arrows on all four sides leaves no way round it: another arrow may run behind a label
  there. Place the boxes differently, or draw fewer arrows.

The check knows the letter widths of iPhone's and Android's own fonts at the learner's default text
size. Larger text, or another font, can still make a diagram scroll inside its frame.

## Wording that gives the answer away

A scenario must make the learner weigh facts. In Phase 0, 3 of 16 named the answer's own tool, such as
"already runs Redis". The check refuses wording like that, but it compares words, not meaning, so it
is the first of three guards.

### What the check refuses

In a fork's or messy case's `text`:

- **The answer's name**, or anything its option lists in `givenAwayBy`. Case, hyphens and endings
  don't hide it, but it counts only as a whole: "Don't wait (asynchronous)" is not found in "the
  copying is asynchronous". Naming another option is fine, also when its name holds the answer's, as
  "React Native" holds "React".
- **A hint after a telling phrase**, such as "already runs" or "experienced with": one word from the
  answer's names, or a name with a capital letter that no option lists.
- **Somebody proposing what to do**, where the words have "could", "should" or the like ("asks whether
  copies could be kept nearby") or "why not", "better to", "the best way". Not when the proposal names
  another option. A plain "suggests a second copy" passes: refusing it hit more clean scenarios than
  spoiled ones.
- **Four or more words in one sentence** that, of all the options, only the answer's name,
  `givenAwayBy` and `winsWhen` have.

In a price, compare or note card: two or more words in one sentence that only the right choice has.
Shift and ask cards, and the story's episodes, are not checked.

### What to write

- **`givenAwayBy`**, on every option of a decision, once: product names, abbreviations, and phrases
  that say it outright, about five to eight. Always list the short forms of the option's name, those
  in brackets too ("asynchronous", "async"): most names are too long to ever turn up whole. A
  product that fits two options goes under both. Leave out ordinary words any scenario on the
  decision needs, such as "customer". It may be `[]`, but not missing.
- **An option's name** is never one everyday word: "Don't" would be found in half the scenarios.
- **A refused scenario is reworded.** Say what the fact does, not what it is called: "three engineers,
  no one free to run something new" instead of "already runs Redis".
- **`namesAnswer`**, only where the scenario can't do without the words: the words exactly as the check
  quotes them, and why the case needs them. It excuses those words alone, and is refused once it
  excuses nothing. "The check complains" is no reason: the reviewer of the batch reads each one.

### What the check cannot see

The answer in other words. On 69 cards written after the rule was finished
(`tools/content/give-away-fixtures/set-c.json`), it caught 6 of 21 spoiled forks and 3 of 10 spoiled price
and compare cards. It refused none of 28 clean forks and 1 of 10 clean cards. What it missed:

- the solution described without its name ("each hospital gets a setup of its own");
- a tool the team already has, told by what it does;
- somebody proposing it plainly ("asks for that one shop's printing to be given servers of its own");
- the option's own reason, reworded, so that nothing is left to weigh;
- the cost of a price card, told in the text in other words.

So a pass says only that the answer is not named. The other two guards:

1. **The writer** reads each scenario once more with the answer in hand and strikes any sentence that
   says what to build, or what the choice will cost, instead of a fact about the case. Then the test: is there a
   fact in it that speaks for another option? If not, it gives itself away.
2. **The direct reader** is a fresh agent that has the right answer in hand too, and is asked one thing: does a
   sentence give it away? It found 10 to 12 of 12 spoiled forks that the check misses, and flagged 2 to 4 of
   15 clean ones. All counts: `tools/content/give-away-fixtures/README.md`.

**The blind runs are no guard here.** They are good for the key, and say if a card can be solved. Asked for a
phrase that gives the answer away, three runs found none in 15 forks spoiled in other words. Whoever doesn't
know the answer can't see that it was told. A phrase that they do quote is still worth a look.

How to use the direct reader:

1. `./tradeoff blind direct` writes sheets of up to thirty cards that your branch adds, with the right answer
   marked. It takes forks, messy cases, the forks of episodes, price and compare cards and notes; on other
   kinds the reader was not measured. `./tradeoff blind direct <id> <id>` takes the items you name.
2. Give each file in `blind/direct-<batch>/` to a fresh agent of its own. Claude Sonnet is enough, and the only
   model that was measured.
3. `./tradeoff blind direct report` shows every flag with its quote, over all batches, for the cards as they are
   now. It prints the command that gives the flagged ones to two more readers.
4. Judge each quote yourself. **A flag is a place to look, not a verdict**, not even if all three agree: on units
   1 to 18 one reader flagged 90 of 1,140 items. Of two more readers, both agreed on 60 of them and one on 13. In
   the end 32 of the 90 were reworded; most of the others were facts that the case needs: a price, a trial, how
   things are done today.
5. The test: put the sentence beside the key's reason and beside the right choice. If it says the same, it goes.
   Often an event can stand in its place, from which the learner gets there. Keep a fact that decides, and
   say it as a fact. Then `decidedBy` and `constraints` must match, and the card gets three new blind runs and
   one direct reader. If the runs now leave the key, a fact is gone that the case needs.

## Writing an AI session

A file in `sessions/` holds the parts of the prompt that are its own. The app adds how that kind of session
goes, the grading step and the format of the result code (`app/src/sessions/prompt.ts`).

- **Its place.** `after` names the episode it follows; only the mock review of week 0 has none. Two sessions
  can't follow the same episode, but a mock review may stand beside one. A session's `unit` is that of its
  episode, and the mock reviews come in the order of their checkpoints.
- **`decisions`** are those it can find weak. The learner must have done their whole ladders by then, so the
  mock review of week 0 names none.
- **Length.** The whole prompt fits 6,000 characters. The app's part takes about 2,000 of them (a drill's
  about 2,300), and the rest is for the persona, the case or pitches, the flaws and the guide.
- **`case`** is on the learner's screen before the start in a `your-design`, a `teach-back` and a
  `field-mission`, so write it to the learner, with nothing that gives the grading away. In the other kinds
  only the chat reads it, and it tells the case itself.
- **A drill has `pitches` and no `case`:** three designs, each from another business, in the order they are
  told. Each is three or four sentences, then “If I ask:” with the facts a good question brings out, about
  600 characters in all. Let the best question differ: in one the size is too large, in the next too
  small. A fact that settles the matter at once says when it may be told (“only if I ask what is signed”).
- **`hiddenFlaws`** are shown to the learner once the result is in: write each as a sentence that also
  teaches. What gives a flaw away belongs here, never in `title` or a `dimension`. A drill has one
  for each pitch, in the same order, and each begins with what it is about (“The houseboats: …”).
- **`guide`** has four lines in a boss fight and five in a mock review. The learner reads its words next to
  the scores, so they describe what was said, not the person.
- **`version`** goes up with any change to the file. It is saved with each score, and a result from an
  older version is shown without the new words and the new flaws.

- **A mock review's `case`** has the numbers and the awkward facts too: the chat opens with the task alone
  and gives each of them only when it is asked. Say what the task is first.

Defend and Ask why have no files: their prompts are made from the card. The check measures the longest one
each card can give, which also has to fit 6,000 characters.

## Adding a rule

A rule about one file goes into its schema. A rule between files, or one that needs today's date, is
a function in `tools/content/rules/`, listed in `tools/content/check.ts`. Either way it gets a test
named after it, in `tools/content/`, that fails without it.
