# The story, episode by episode

An outline of the course as one light story, in the order of the [course map](../course-map.md): 138
episodes and 44 AI sessions. The finished episodes are data in `content/episodes/`, in the format of
`content/schema/episode.ts`. The map and the [ladders](../ladders/README.md) are right where this
outline disagrees with them.

| File | Units |
| --- | --- |
| [units-01-05.md](units-01-05.md) | Scale and choosing, APIs, traffic and caching, storing data, services and messages |
| [units-06-09.md](units-06-09.md) | Who may do what, slow or full, running and changing it, exactly right |
| [units-10-14.md](units-10-14.md) | Apps and real time, search and places, copies, splitting, surviving and cost |
| [units-15-20.md](units-15-20.md) | Data that flows, personal data, AI features, AI agents, the capstone, the closing unit |

## The company over time

It has no name yet: the story says “we” and “the company”. The learner joins to lead its design
reviews. Every row is the end of that unit, on a working day; all of it is made up and rounded.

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

The columns follow from the orders a day, so a new number in an episode can be worked out:

- 15% of a day's orders come in the lunch hour, and its busiest minute is three times as busy as the
  average one. So the busiest second has a day's orders divided by 8,000.
- An order comes with about 400 requests: looking, choosing, following the courier. At the peak that
  is a day's orders divided by 20.
- One courier is out for every 25 orders a day. A customer orders about five times a month, and an
  order is worth about €20. A restaurant has about 80 dishes.
- Running it costs about 1 cent an order, and less as the company learns: from unit 12 to unit 14
  orders rise by about 60% and the bill by 40%.

**Who comes back:** the pizza chain (twelve places in unit 2, a fifth of all orders in unit 13), the
rented route planner, the firm in Lisbon that we buy in unit 8, and the southern region that opens in
unit 12.

### Where a ladder leaves the table

A ladder keeps changing one thing, so it can't always stay at the company's size of that day. The
episode's own story and exercise always fit the table; such a step is asked as the review's next
question: “And what if…?” The episode says so under **Beside the table**.

| Decision, step | What it says | In the story |
| --- | --- | --- |
| 1, step 4 | A contract brings 50 times the orders | Never signed: that size comes in year 3 |
| 2, steps 3–5 | Use has become large and steady | Years later: 100,000 orders a day in year 4 |
| 79, steps 2–3 | A million dishes | Year 6; the ladder is in unit 1 |
| 91, step 2 | One chain has two million orders | About what the whole company has taken by then |
| 10, step 2 | Tens of thousands of positions a second | Year 6; 5,000 in unit 4 |
| 10, step 3 | Many millions of menus from all over the world | Never: 41,000 restaurants at the end |
| 11, step 2 | Ten million dishes | Never: about 3.3 million at the end |
| 11, step 4 | Stock changes thousands of times a second | Never quite: about a thousand in year 9 |
| 41, steps 2–3 | 150,000 couriers | The end of year 10; 5,000 in unit 4 |
| 47, step 1 | One small system and one team | A look back to year 1 |
| 48, step 1 | One small city | A look back to year 1 |
| 36, step 3 | Millions of orders a day | Year 8; 800,000 in unit 8 |
| 19, step 4 | New orders level off | They go on growing |
| 60, step 3 | Three thousand restaurant groups | Eighty |

Every ladder's setting is the company, so none had to be left out of the story.

## How to read an episode

- **The paragraph** is what happens at the company. The finished episode may say it better, but adds
  no fact that points at an answer.
- **Ladder:** the decision and the steps it teaches. One episode carries steps of one decision at most.
- **Exercise:** its kind, the question and the answer we expect. Final answers come from the three
  independent runs, like every key.
- **Diagram:** what is new on the unit's picture. It shows the situation *before* the answer; what was
  decided is drawn from the next episode on.
- **Notes:** the concept notes it shows, by their names in the map.

Rules that the outline keeps, and the finished episodes must too:

- No title, story or diagram names the answer of its exercise or of a later step. The company's
  present way of doing something may be one of the options; the story never says that it is right.
- A wrong option is one that wins in another case, taken from the map where it has one. The right one
  is not clearly longer than the others, and its place varies: of the 76 forks it is first in 24, second in
  30, and third in 22.
- A fact that settles the exercise stands on the diagram, among others of its kind, or in the
  explanation after the answer. The story doesn't point at it.
- A real outage is told by its symptoms. The company's name is given, its cause only in the answer.
  “Postmortem” is the report it rests on; all of them were opened on 2026-12-22.
- One exercise an episode, four ladder steps at most, and three notes at most.
- What the map says under “Watch for” holds here: nothing before unit 20 shows or hints at a control.

## AI sessions

Each unit's file says which sessions it has, after which episode, and about what. Mid-unit, units 2, 4 and
so on to 18 and the capstone have **your design**; the odd units take turns with a **challenge
drill**, a **teach-back** and a **field mission**, and the closing unit has a teach-back. A session is
only about decisions whose ladder is done by then. Every unit ends with a **boss fight**. So no two sessions in a
row are of the same kind.

A challenge drill pitches three designs. The units' files name the first; the other two are found when it is
written, on decisions whose ladder is done by then, and each hides something else.

That makes 40 sessions and 138 episodes. A session takes the place of that day's episode, so this is
once a week for somebody who learns on four or five days a week.

**Mock reviews** are extra: offers beside the day, which nothing waits for. Each is set outside the food company and outside the
domains of the practice scenarios, on a problem that appears nowhere else in the course, and each has
a fork that the course has not taught by then.

| Mock review | When | The problem | Not taught yet |
| --- | --- | --- | --- |
| 0 | Week 0, from the day after 1.1 | Cars rented by the minute: 3,000 cars in one city, opened with a phone, also in underground garages | Every decision |
| 1 | After unit 6 | An insurer on the morning after a storm: 60,000 claims with photos in a day, instead of 900 | What gives when more comes than we can do (27), where large photos travel (94), machines for the peak (37) |
| 2 | After unit 12 | A weather service that warns 4 million people of floods, from 9,000 gauges that often report late | When a number is final (62), what happens when a region is lost (35), may a machine send the warning alone (66) |
| 3 | After unit 19, before the final test | Greenhouses run from afar: 700 of them, with valves, heating and lamps that must go on when the line is dead | A fork that the course doesn't have: when a valve hears nothing, does it close, stay as it is or follow its last plan? |

By the third checkpoint all 82 decisions are taught, and a control may not appear in a mock review. So
its new fork comes from outside the map.

## Counts

| Unit | Episodes | Decisions | Ladder steps | Notes | Fork | Flaw | Estimate | Outage | Sessions |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 8 | 4 | 18 | 11 | 4 | 1 | 3 | 0 | 2 |
| 2 | 6 | 4 | 16 | 5 | 3 | 1 | 2 | 0 | 2 |
| 3 | 7 | 4 | 20 | 3 | 3 | 1 | 1 | 2 | 2 |
| 4 | 9 | 6 | 28 | 5 | 5 | 1 | 2 | 1 | 2 |
| 5 | 7 | 4 | 18 | 6 | 4 | 1 | 1 | 1 | 2 |
| 6 | 8 | 5 | 21 | 10 | 4 | 1 | 1 | 2 | 2 |
| 7 | 8 | 5 | 22 | 4 | 4 | 2 | 1 | 1 | 2 |
| 8 | 9 | 6 | 26 | 6 | 3 | 1 | 1 | 4 | 2 |
| 9 | 8 | 5 | 23 | 9 | 4 | 1 | 1 | 2 | 2 |
| 10 | 6 | 5 | 20 | 6 | 4 | 1 | 1 | 0 | 2 |
| 11 | 6 | 4 | 16 | 5 | 4 | 0 | 2 | 0 | 2 |
| 12 | 9 | 5 | 21 | 13 | 5 | 1 | 1 | 2 | 2 |
| 13 | 6 | 3 | 13 | 3 | 4 | 0 | 1 | 1 | 2 |
| 14 | 5 | 3 | 13 | 2 | 1 | 1 | 1 | 2 | 2 |
| 15 | 8 | 4 | 17 | 15 | 6 | 0 | 2 | 0 | 2 |
| 16 | 6 | 4 | 17 | 4 | 4 | 2 | 0 | 0 | 2 |
| 17 | 7 | 6 | 24 | 6 | 4 | 0 | 1 | 2 | 2 |
| 18 | 7 | 5 | 21 | 5 | 5 | 1 | 1 | 0 | 2 |
| 19 | 3 | 0 | 0 | 0 | 1 | 1 | 1 | 0 | 2 |
| 20 | 5 | 5 | 19 | 0 | 4 | 1 | 0 | 0 | 2 |
| **All** | 138 | 87 | 373 | 118 | 76 | 18 | 24 | 20 | 40 |

The checkpoints come after 45, 91 and 133 of the 138 episodes: a third, two thirds, and everything
but the closing unit.
