# The content

For whoever corrects or writes a part of the course. Why it is made the way it is stands in
[How it works](../docs/how-it-works.md).

The course as data: JSON files, one item each, read by the app and checked by
`./tradeoff check:content` (also part of `./tradeoff check`). Nothing ships that fails the check.
Each failure names the file, the place in it and the reason.

`schema/` is the format. The Zod schemas say what each field is for, and the TypeScript types are
inferred from them. The app imports both from `@tradeoff/content/schema`.

| Folder or file | One item is | Its file name |
| --- | --- | --- |
| `course.json` | The units, the [domains](#where-scenarios-are-set) scenarios are set in, the scenarios of the two tests | |
| `decisions/` | A decision and its page | `13-any-words.json`, by its number |
| `ladders/` | A decision's ladder | `13-any-words.json`, by its decision's number |
| `scenarios/` | One card with its answer key: fork, messy, shift, ask, price, compare or note | its `id` |
| `notes/` | A concept note; its practice is the `note` cards that name it | its `id` |
| `episodes/` | One step of the story, with its exercise | its `id` |
| `diagrams/` | A picture that grows: each part says at which step it appears | its `id` |
| `sessions/` | What an AI session's prompt is made of | its `id` |
| `sources/` | A page that was opened, and the day it was | its `id` |

`tools/content/fixture.ts` has a small made-up example of every kind.

**To correct something small,** such as a sum or a sentence, find its file (Report a problem names the id),
change it, and run `./tradeoff check:content`. Look at it with `./tradeoff dev`. If the text of a card
changes, not only its explanation, its answer key needs [new runs](#the-blind-runs).

## What to know when writing

- **Numbers** of decisions and sessions are names, not an order, from 1 to 99: the result code has two
  digits for them. Free for new decisions: 78, 80 to 89 and 99.
- **References.** Whatever an item names must exist, so write the sources first, then the
  decisions. `confusedWith` can name a decision only once its file is there.
- **Sources.** A decision, ladder, note or scenario cites at least one paper, documentation page,
  postmortem or law. An essay can only stand beside one. The book
  *Designing Data-Intensive Applications* (DDIA) is never a source: list its chapters in `ddia`.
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
- **Fast-moving content** has `checked`, the day it was last checked. Decisions and notes in `ai-features`
  and `ai-agents` must have it. It fails once it is more than six months old, even if nothing else changed:
  read the item again with its sources, then set the new date. A decision's date covers its ladder and
  scenarios too. Give one to anything else that moves fast or rests on laws, as 33, 65 and 66 do.
- **The two tests** in `course.json` ask the same scenarios: `final` repeats `weekZero`, or is empty while
  the closing unit has no episode. They need a question on each control and some on taught decisions, all
  written for the tests alone. The more there are on both sides, the less chance decides the result.
- **Controls** are the five decisions of the closing unit. Until then only the tests in `course.json`
  use them: nothing taught may name them, and neither may a mock review. The check sees references, not
  hints in the wording: [what to keep out](#what-the-last-unit-keeps-for-itself).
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

**An order that works, for one decision:** open its sources and note what each one really says; then the
page, the ladder, the cards, and last the episodes with their diagram. Then go through all of it in
`./tradeoff dev`, 360px wide.

### The text

- A scenario is shown as one paragraph, about 50 to 90 words. Stories and notes keep their line breaks (`\n`).
- Begin with who does what, and give one odd, concrete detail (the choir, the brass bands). It keeps two
  cards of a decision apart.
- **Tell what happens, not what it means:** "whoever buys is told at that moment", not "half a minute late
  does no harm". Tell what people did, not why: a survey or a quote that states the reason gives the answer
  away. The learner draws the conclusion.
- Say in plain words what a number leads to in the case, not that it is large.
- "Somebody" and "nobody" come too easily. A clerk, a baker or a driver is better.
- The last sentence of a scenario gives the most away. Often the card is better without it.

### The facts of a case

- Each wrong option has one fact that makes it tempting and is still true at the end, and one that rules it
  out. If all facts point the same way, it is not a scenario. If nothing rules an option out, the blind runs
  call it "nearly as good".
- The one fact that decides is in the text, not only in the `why`, and so is what rules out each other
  option. Write it down for each card and ladder step, and look for it in the text.
- Look for the cheapest form of each rejected option: a check in front, the same thing every hour, one more
  person, a later end date, a note on the person's own device, or "show now, correct later". If the text
  doesn't rule it out, a good learner picks it, and is right. When a `why` rejects an option at one setting
  (every five seconds), try the next one too (every ten).
- "Not yet" is an option too. Work out when it is full and how long the work takes. "Nobody knows when"
  fails if the text gives any window, for a plan for that window is cheaper.
- Hold the winner to the argument that rules out the loser. Often it hits both. Test it also against its
  known weakness and its default setting: search by meaning is bad at "without", and that matters with an
  allergy.
- Give the harm to somebody else than the one who chooses, and ask what it still does under the winner.
- When a fact rules out a way "through X", say that everything goes through X.
- If people leave in a test, say what drove them away. The same sign can speak for either side.
- In a card about what an agent may do, name the act itself. Otherwise "suggest" and "ask first" become the
  same.

### Numbers

- In at least two cards of a decision a number does the ruling out, so that it has to be worked out.
- **A card that makes one stop sets price against price:** both options cost something, and the text has the
  numbers for both. Give the losing side its best case, and a real number: "€50,000 a month", not "sales are
  against it".
- Do every sum again on paper: in `why`, `cost`, `whatFlips` and the last ladder step. A day has about
  100,000 seconds, and growth adds up quickly. Mistakes sit there.
- Follow each number through every group, step and person in the text. Is a sum for each time or for all of
  them? Is somebody counted twice, or left out because they were there already? What does the second time
  cost?
- Work time limits through from end to end: the time to make it, the time it is kept, the time until the
  next look. The same for growth: is the next design ready before this one is full?
- An average is not a limit. Where a card turns on overload, say what comes in and what one server can take.
- Put the changed number of a `whatFlips` into the sum of the `why`. Every other constraint must still hold.
- When a number changes, look for it in the ladders, episodes and AI sessions too.
- Cards made hard by a price drift towards one sum: minutes saved times a wage, against a fee. Count that
  shape for each decision. Count the moral too: if the careful choice always pays, the learner learns the
  wrong thing.

### Choices and reasons

- Exactly one reason decides. A second one that is true and speaks for the answer makes the card unfair:
  turn it into one that is true but beside the point, or that is wrong. No reason argues for another choice
  than its own, and none does the sum for the learner.
- A wrong choice is something a colleague has really said. No jokes. In a compare card, wrong choices are
  true of one of the two cases.
- The right choice is the longest one about as often as chance would have it: a third, and never more than
  two in five. Never the longest is a sign as well. To make a wrong one longer, add a detail, not a
  conclusion.
- Test each *wrong* choice against the source and the card's own numbers too. "Which shortens it most?"
  needs every choice worked out: three blind runs once agreed with a wrong key.
- Two choices that lead to the same act test a word, not a judgment.
- An accepted answer whose own `whatFlips` is already true in the text can't be accepted. `accepted` and
  `contested` are two things: three equal runs may leave an accepted answer, never `contested`.
- When a fix changes the question, all its choices are new. When a `why` is rewritten, or an answer is
  accepted later, read the `why` against every choice and reason again: whoever picked a wrong one reads
  only that text.

### Each kind of card

- **For each decision:** three quick cards, five that need a look, two that make one stop. Note which is
  which. Three blind runs that agree show a clear key, not a good card: they do a sum without noticing it.
- **Shift:** `less` only if the choice still fits most of the case; work out which share, for below half it
  isn't `less`. If it has lost its ground, it is `much-less`, at most one in three. Don't forget `same` and
  `more`. The new fact covers exactly what the reasoning covers, and the old harm stands on the card. An
  easy one gets harder by a second half that cancels the obvious effect.
- **Price:** something happens that makes the cost felt, and it couldn't have happened under the other
  options.
- **Note:** it is read as "It follows that …", so its choices are consequences, about equally long. Of a
  note's four cards at least one has to be worked out, by a number or by a claim that is wrong and sounds
  right. It never uses the note's own numbers.
- **Contested:** the decision has a card on which good engineers really split, or its page says why the
  cards don't.
- **An id** shows in reports and addresses, so it names the topic, never the answer.

### Ladders and pages

- **One thing changes at each step,** and whatever a step doesn't name stays as it was. A step moves to
  other data or another task only where the decision is really made anew for each, and the `setting` says
  so.
- **Three to five steps,** six where the decision has five options. Every option wins at least once, and at
  least one step goes back to an option that won before.
- **No step's wording names its answer.** A second right answer can't be marked: name it in the step's
  `why`, or mark the step as contested if experts really split.
- The first step changes a fact of the episode before it.
- **The strong answer of a page** is one of its options, and survives every step and card of that decision.
  What a page says of “our cards” holds for each of them.

### Sources

- What is said of a source stays inside what it says. "About six hours" is better than a number the page
  doesn't have, and "never", "at once" or "nobody can" is rarely what it says.
- Hold a `for` sentence against the claim it carries, also after making that narrower.
- If a claim rests on one product's page, name the product: the same word means another thing in the next
  one. "Many tools do X" needs more than one tool's page.
- A theorem comes with conditions, and a law with a status. The condition that decides is in the text. The
  status, from the issuer's own site, is in the sentence the learner reads, with its date. A ruling covers
  only the facts it had, a law only the cases that meet its conditions, and each part of a legal sentence
  has its own article.
- A source that is silent doesn't show that something wasn't there.
- A document with tracked changes, such as a draft law, is read as an image, page by page. In its extracted
  text, what was struck out stands there as if it were still valid.
- A page is one source: look for its address in `sources/` before you write a new file.
- An essay shows one side of a split, or what somebody saw. Numbers are marked as approximate, with their
  year.
- No text or figure is copied from a book.

### Twins

Two items that turn on the same thing teach nothing the second time, and a test question that the course has
already asked measures nothing.

- Put a decision's cards, its episodes and the test questions side by side, and write down the one fact that
  decides each. If two are the same, change one, and never the test's.
- Twins hide in the sum and in the shape of a decision, not in the words. The same wrong reason in two items
  is the surest sign. Exercises, estimates and outages count too.
- A figure or a firm that comes back in a ladder, a card and a session has the same facts everywhere.
- After any change of a card's text: blind runs and a direct reader again, the longest choice counted again,
  and the unit searched for the same claim elsewhere. A repair is tested against the same objection as the
  text it replaces.

## Where scenarios are set

In 12 made-up businesses, so that a decision is learned apart from the story. None is food delivery.

- Spread a decision's scenarios over five or six of them, wherever the trade-off really arises.
- **The business is never the reason.** "It is a clinic, so safety first" teaches nothing. Each has cases
  where money decides, where safety decides, and where the simplest thing is enough.
- The reader may know nothing about the business. Say whatever the choice rests on, in plain words. Also
  laws: state the duty ("these records must be kept for seven years"), and never expect the reader to know
  it.
- No real company, product or agency, except in an outage. Names for people are what they do: a host, a
  nurse, a buyer.

| Domain | The business | What readers don't know | What misleads, or gives away |
| --- | --- | --- | --- |
| `payments` | Takes payments for shops and pays the money out | A payment is approved now and the money moves days later | "Nothing may ever be lost": much of it is ordinary, such as sales charts |
| `events` | Sells seats and checks tickets at the door | A seat is held for some minutes while the buyer pays | "On sale at 10:00" points at queues and extra machines; most days have almost no load |
| `stays` | Lists rooms to rent for a few nights | Hosts keep calendars in other systems too, which report late | A double booking looks unforgivable, but is often put right by moving the guest |
| `community` | An app where clubs post, chat and meet | Volunteers run the clubs, and most are tiny | "Social feed" suggests huge scale; some parts must be exact, such as who sees a children's team |
| `video` | Hosts recorded and live video | A video is converted into several qualities; a few get nearly all the views | "Video" suggests an edge cache; accounts and payouts are small, ordinary data |
| `documents` | Companies write, share and search documents in it | The customer is a company with its own administrators; guests from outside are common | "Two people edit" points at merging, "share" at rights that follow links |
| `platform` | Runs the build and release tools of one company's programmers | What a build or a pipeline is; the users are colleagues who can be asked to change | "Internal" suggests that reliability doesn't matter, "programmers" that upkeep is free |
| `energy` | Reads electricity meters, runs car chargers, sends bills | A meter reports every few minutes; what firmware is | "Sensor readings" points at streams; customers and bills are plain records |
| `logistics` | Stores goods and moves pallets between warehouses | What a loading bay or a picking list is for; several companies' goods share a building | "Scanner in a warehouse" points at offline work: say what the signal is like |
| `clinics` | Bookings, records and lab results for clinics | Staff see only patients they treat; records are corrected by adding | "Patient" suggests the strongest option of each pair; reminders are not life and death |
| `public` | An agency's tax returns, permits and benefits | Rules change on a date set by law; not everybody can use the online way | "Government" suggests an old system and an audit trail |
| `assistant` | Sells companies an AI that answers their customers | What a token or a tool call is; the same question can get two answers | "AI company" suggests a model for everything; much of it is rules and records |

## The story and its company

The episodes tell of one food delivery company, from one server in Tallinn to millions of customers. It has
no name: the story says "we". The learner is "you", and leads the design reviews. Liis, one of the first
three engineers, thinks before speaking, and Marek says what others think. Neither has a pronoun or a title
anywhere.

- **No title, story or diagram names the answer** of its exercise or of a later step. The company's present
  way of doing something may be one of the options; the story never says that it is right.
- **The diagram shows the situation before the answer.** What was decided is drawn from the next episode on.
- A fact that settles the exercise stands on the diagram, among others of its kind, or in the explanation
  afterwards.
- **An outage** is told by its symptoms. The company's name is given, its cause only in the answer. Every
  detail is in the report, also what was *not* the matter, and a fact from the report rules out each wrong
  choice.
- **An estimate's** range leaves out the number that the typical mistake gives. In a **flaw** exercise, say
  "box" or "arrow" if only one of them is fully right.
- One exercise an episode, steps of one decision only and four at most, and at most three notes.
- What the company bought, built or found in an earlier episode is still there. Read the episodes before
  yours.

### The company's numbers

Every number in an episode fits this table. Each row is the end of that unit, on a working day; all of it is
made up and rounded.

| Unit | When | New places | Restaurants | Customers a month | Orders a day | Orders in the busiest second | Requests a second at lunch | Couriers at the peak | Services | Servers at the peak | Engineers | Bill for running it, a month |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Opening | month 0 | Tallinn | 30 | 600 | 100 | under 1 | 5 | 4 | 1 | 1 | 3 | €100 |
| 1 | year 1 | | 300 | 10,000 | 1,600 | under 1 | 80 | 60 | 1 | 1 | 6 | €500 |
| 2 | year 2 | all of Estonia | 800 | 50,000 | 8,000 | 1 | 400 | 300 | 2 | 3 | 10 | €2,500 |
| 3 | year 3 | Latvia, Lithuania | 2,500 | 240,000 | 40,000 | 5 | 2,000 | 1,600 | 3 | 15 | 18 | €12,000 |
| 4 | year 4 | Finland | 5,000 | 700,000 | 120,000 | 15 | 6,000 | 5,000 | 4 | 45 | 28 | €36,000 |
| 5 | year 5, first half | | 7,000 | 1.2 million | 200,000 | 25 | 10,000 | 8,000 | 12 | 70 | 45 | €60,000 |
| 6 | year 5, second half | Poland | 9,000 | 1.8 million | 300,000 | 40 | 15,000 | 12,000 | 40 | 100 | 70 | €90,000 |
| 7 | year 6, first half | Czechia | 12,500 | 3 million | 500,000 | 60 | 25,000 | 20,000 | 45 | 170 | 110 | €150,000 |
| 8 | year 6, second half | Portugal | 16,000 | 5 million | 800,000 | 100 | 40,000 | 32,000 | 60 | 280 | 160 | €240,000 |
| 9 | year 7, first half | Romania | 20,000 | 7 million | 1.2 million | 150 | 60,000 | 50,000 | 75 | 400 | 210 | €360,000 |
| 10 | year 7, second half | Germany | 25,000 | 9 million | 1.5 million | 190 | 75,000 | 60,000 | 90 | 500 | 270 | €450,000 |
| 11 | year 8, first half | Slovakia | 30,000 | 12 million | 2 million | 250 | 100,000 | 80,000 | 110 | 600 | 340 | €600,000 |
| 12 | year 8, second half | South Africa, the second region | 32,000 | 13 million | 2.2 million | 275 | 110,000 | 90,000 | 125 | 700 | 400 | €650,000 |
| 13 | year 9, first half | software for other restaurants | 34,000 | 17 million | 2.8 million | 350 | 140,000 | 110,000 | 140 | 900 | 450 | €770,000 |
| 14 | year 9, second half | | 37,000 | 21 million | 3.5 million | 440 | 175,000 | 140,000 | 150 | 1,100 | 500 | €910,000 |
| 15 | year 10, first half | | 38,000 | 21 million | 3.5 million | 440 | 175,000 | 140,000 | 160 | 1,100, and 700 at night | 530 | €700,000 |
| 16 | year 10, second half | | 39,000 | 21 million | 3.6 million | 450 | 180,000 | 145,000 | 165 | 1,100 | 550 | €710,000 |
| 17 | the end of year 10 | | 40,000 | 22 million | 3.7 million | 460 | 185,000 | 150,000 | 175 | 1,150 | 580 | €740,000 |
| 18 to 20 | year 11 | | 41,000 | 23 million | 3.8 million | 475 | 190,000 | 150,000 | 200 | 1,150 | 600 | €760,000 |

The columns follow from the orders a day, so a new number can be worked out:

- 15% of a day's orders come in the lunch hour, and its busiest minute is three times as busy as the average
  one. So the busiest second has a day's orders divided by 8,000.
- An order comes with about 400 requests: looking, choosing, following the courier. At the peak that is a
  day's orders divided by 20.
- One courier is out for every 25 orders a day. A customer orders about five times a month, and an order is
  worth about €20. A restaurant has about 80 dishes.
- Running it costs about 1 cent an order, and less as the company learns: from unit 12 to unit 14 orders
  rise by about 60% and the bill by 40%.

**Who comes back:** the pizza chain (twelve places in unit 2, a fifth of all orders in unit 13), the rented
route planner, the firm in Lisbon that we buy in unit 8, and the southern region that opens in unit 12.

**A ladder may leave the table,** since it goes on changing one thing. The episode asks such a step as "And
what if…?". Its own story and exercise always fit. These steps do it on purpose:

| Decision, step | What it says | In the story |
| --- | --- | --- |
| 1, step 4 | A contract brings 50 times the orders | Never signed: that size comes in year 3 |
| 2, steps 3 to 5 | Three years have passed, then use is large and steady | Years later: 100,000 orders a day in year 4 |
| 79, steps 2 and 3 | A million dishes | Year 6; the ladder is in unit 1 |
| 91, step 2 | One chain has two million orders | About what the whole company has taken by then |
| 10, step 2 | Tens of thousands of positions a second | Year 6; 5,000 in unit 4 |
| 10, step 3 | Many millions of menus | Never: 41,000 restaurants at the end |
| 11, step 2 | Ten million dishes | Never: about 3.3 million at the end |
| 11, step 4 | Portions left change thousands of times a second | Never quite: about a thousand in year 9 |
| 41, steps 2 and 3 | 150,000 couriers | The end of year 10; 5,000 in unit 4 |
| 47, step 1, and 48, step 1 | One small system, one small city | A look back to year 1 |
| 36, step 3 | Millions of orders a day | Year 8; 800,000 in unit 8 |
| 19, step 4 | New orders level off | They go on growing |
| 60, step 3 | Three thousand restaurant groups | Eighty |

## What the last unit keeps for itself

Five decisions are asked in both tests and taught only after them: what they gain without being taught shows
what the rest of the course adds. So nothing before the last unit may teach them, not even by a hint. The
check sees references, not hints. If you want to take the course yourself, this table tells you what is in
the tests.

| Decision | What nothing else may say |
| --- | --- |
| 93, the time of a future event | Nothing on time zones or clock changes. Reports, peaks, work at a set time and the note on clocks stay in one country |
| 95, where the code of several services is kept | Nothing on how many repositories there are (near 14, 15, 36 and the note on infrastructure as files). Notes on shared code don't weigh sharing it between services |
| 96, what happens when a user deletes something | Nothing on marking a record as deleted, a bin, or bringing one record back (near 12, 33, 45, and the notes on files and on tables that only grow). GitLab's report, cited in 45, touches on it: quote only its part on backups |
| 97, how someone without an account sees one thing | Nothing on what makes a link safe to share. 94 uses a signed link for a user we know; 43, 44 and 46 don't use shared links as an example |
| 98, what tests use in place of another system | Nothing on that in 71 or in the notes on breaking things on purpose and on checking a design with a model |

- Read new cards next to the test questions on these five (`scenarios/test-*.json`), and those next to every
  card and episode.
- A test question on them is as hard as one on a taught decision. One that everybody gets right can't show
  anything.
- A mock review doesn't use them either.

## The blind runs

They make the answer keys: three AI agents, each starting fresh, answer every card and exercise without
seeing a key or each other. `./tradeoff blind` does the paperwork; it calls no AI, and git ignores its
folder, `blind/`.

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
5. `./tradeoff blind count` counts over the cards your branch adds, over the ids you name, or with `--all`
   over the whole course: how often the right choice is the longest and where it stands, the directions of
   the shifts, the domains of each decision.

A sheet mixes about twenty items of different decisions, never two cards of one note, and each run has them,
their choices and their reasons in another order. An item is contested only if the runs differ. It is run
again only after its text has changed, and the first three runs on the final text count, also when they
split: runs that are drawn again until they agree say nothing. The second-best answers and the weighing show
weak and easy cards even where all three agree. Estimates and outages have no place for their runs: say in
the commit what they answered. Ladder steps are not on the sheets.

## Checking a diagram

1. `./tradeoff check:content` lays out every step of every diagram as the app does on a phone 360px
   wide, and refuses one that would have to be scrolled sideways. It names the file, the steps, how
   many px too wide they are and the boxes that set each column's width.
2. `./tradeoff dev`, then <http://localhost:5173/preview/diagram.html>: the diagrams in
   `diagrams/` come first, step by step. Make the window 360px wide (or use the browser's device
   toolbar) to see them as on a phone. The page is for the dev server only and is not built.

What makes a diagram fit:

- Put the part with the most arrows in the middle column, and what it reads in the right one.
- Number the steps by the episode's place in its unit, so that episodes written later fit in between.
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

A scenario must make the learner weigh facts. Of the first 16 scenarios ever written for the course, 3 named
the answer's own tool, such as "already runs Redis". The check refuses wording like that, but it compares
words, not meaning, so it is the first of three guards.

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
  quotes them, and why the case needs them. It excuses those words alone, and is refused once it excuses
  nothing. "The check complains" is no reason.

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
4. Judge each quote yourself. **A flag is a place to look, not a verdict**, not even if all three agree: one
   reader flagged 90 of 1,140 items of the course. Of two more readers, both agreed on 60 of them, and only
   one of the two on 13 more. In the end 32 of the 90 were reworded; most of the others were facts that the
   case needs: a price, a trial, how things are done today.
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

- **Test each flaw** against every fact of the case: one stray fact can undo it.
- **The guide scores what a move achieves,** never one particular move. Play the session with a good learner
  whose design is another one, and with a weak one when the guide gets more generous.
- **Every unit ends with a boss fight.** Halfway, the even ones have your design, and the odd ones take
  turns with a drill, a teach-back and a field mission. So no two in a row are of the same kind.
- **A mock review** is set outside the food company and outside the domains above, on a problem that appears
  nowhere else, and has a fork that the course hasn't taught by then.
- **When a session that is online changes,** look at its result page as somebody who did the old version.

Defend and Ask why have no files: their prompts are made from the card. The check measures the longest one
each card can give, which also has to fit 6,000 characters.

## Sources to open again

Every source was last opened on 22 December 2026. What is due next:

- **January 2027: the Estonian Accounting Act, § 12** (`content/sources/estonia-accounting-act.json`). We cite
  the wording in force until 31 December 2026: invoices are kept for seven years from the end of the financial
  year. Open the one in force from January. It is used in decision 33, its ladder, and the scenario
  `keep-the-receipt-on-the-last-page`.
- **Once the EU has decided on the ranking rule** (Regulation 2019/1150, Article 5; [the
  procedure](https://oeil.europarl.europa.eu/oeil/en/procedure-file?reference=2025/0360%28COD%29)). Decision 59
  says that its repeal is proposed and not decided, and the scenario `top-on-page-four` rests on the rule too.
- **By 22 June 2027: everything with a `checked` date.** Read each again with its sources, then set the new
  date. After that day the content check fails, and nothing can be deployed. To list them:
  `git grep -l '"checked"' content`.

A card whose text changes needs three fresh blind runs.

## Adding a rule

A rule about one file goes into its schema. A rule between files, or one that needs today's date, is
a function in `tools/content/rules/`, listed in `tools/content/check.ts`. Either way it gets a test
named after it, in `tools/content/`, that fails without it.
