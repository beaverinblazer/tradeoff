# Tradeoff: what it is and how it gets built

The product doc and plan. It says how things are meant to be now; a change updates it in the same commit.

## Goal and the bar

The app succeeds if its learners, starting with you, can make and challenge design trade-offs, learned in 15–20 minutes a day and kept for years. It is called **Tradeoff** because that is the subject: not what Kafka is, but when and why you would choose it over something else.

The bar, each part measurable:

- **Habit:** 15–20 minutes on most days, as with Redel.
- **Memory:** 85% or more of due cards answered right, including unit 1 cards in month 4 and later.
- **Judgment:** mock design review scores rise from week 0 through the three checkpoints, on practice problems never used in the course.
- **Use at work:** one question a week asked in a real review, logged in the app with what happened.

If memory rises and judgment does not, the app is training recall, and the balance moves towards AI sessions.

## Who it is for

Senior engineers and hands-on leads who want to learn system design and lead design decisions. It teaches the technical side only, not managing people. **Learner-facing text never names a job title as its audience:** no lesson, scenario, card, prompt or page says it is for managers.

## What it is and what it is not

Tradeoff is a static web app on one domain, hosted on Cloudflare and released to the public in one go. There is no server, no database and no account: each person's progress lives in their own browser, as in Redel, with export and import between devices. The core (cards, episodes, decision pages) needs no AI. AI sessions run in the chat app the learner already has (Claude or ChatGPT, on laptop or phone), with no API key: the app opens the session there, and the result comes back to the app (see How AI works without a server). It is made for the desk first and works on the phone. It covers system design as a whole: every topic of *Designing Data-Intensive Applications* (DDIA, 2nd edition), and equally the areas that book leaves out or only touches, such as security, running software, apps and real time, search, AI features and AI agents.

**In**

- A course in units at your own pace, told as one story, with practice scenarios from other domains too.
- About 80 decisions, each with a ladder, a decision page and fresh practice scenarios, on a spaced-repetition schedule.
- AI sessions: boss fights, reviews of your own sketches, teach-backs, timed challenge drills and mock reviews.
- Progress and streak in the browser, export and import between devices, and installation to the home screen.

**Out**

- Servers, databases, accounts and syncing.
- API keys, and AI paid for by the app. Each learner uses the chat app they already have.
- A free-form diagram editor. You draw on paper and upload a photo.
- Notifications, leaderboards, and badges beyond a streak.
- Coding-interview practice, proofs, and memorising product facts for their own sake.

## The method: decisions, not definitions

The unit of learning is a **decision**: a fork that comes up again and again in real systems, with its options and the conditions under which each one wins. Facts appear only as far as a decision needs them.

**A decision ladder** asks the same question again and again, changing one constraint at a time, as each Redel sentence adds one new thing. Example: *How does the order service tell the rest of the system about a new order?*

| Step | What changes | Best choice | What you pay |
| --- | --- | --- | --- |
| 1 | The customer waits on the screen for the kitchen's yes or no | Direct call (HTTP or gRPC) | If the kitchen service is down, the order fails |
| 2 | Nobody waits any more: three other services only need to know | A queue or pub/sub | A broker to run; the news is a little late |
| 3 | Analysts want to read last month's orders again | An event log, such as Kafka | Partitions, retention and its running cost |
| 4 | An order may never be saved without being announced | A database table as an outbox, feeding the log | A table to empty; receivers still see repeats |
| 5 | The kitchen may now refuse an order, and the customer must see that at once | Back to a direct call, to the kitchen | If the kitchen service is down, the order fails |

Kafka matters only where it wins and where it loses. The outlines of all the ladders are in [`docs/ladders/`](ladders/README.md).

**A decision page** shows the options as columns and the dimensions as rows: ordering, replay, fan-out, throughput, latency, consistency, cost, operating effort and team skill. It also says what each option costs, which constraints flip the choice, and gives the reviewer's lens: questions to ask, warning signs, and what a strong answer sounds like.

The page opens when the decision does, after the last episode of its ladder. Before that it says only the decision's name, its unit and how many episodes away it is, also where another page names it as easily confused. Its concept notes follow the same rule: a title until an episode has shown the note. One that only the closing unit shows has no title there either before the final test. The closing unit's decisions are not in the list before the final test is done, and their address answers as if there were none.

**Judgment, not memorised answers.** An independent research review of this design found that, as first drafted, the cards would mostly train surface pattern matching. The reasons: the same scenario card comes back until its answer is memorised, answer keys turn “it depends” into dogma, and every card hands over the constraints that a reviewer's real job is to find. The method now answers each of those:

- **Fresh scenarios.** The decision is scheduled, not the card, and each review shows a scenario you have not seen, for as long as the decision has one left, from a different one of the [12 domains](domains.md): payments, logistics, clinics and so on. Comparing cases with different surface stories is what transfers ([Gentner, Loewenstein and Thompson 2003](https://www.kellogg.northwestern.edu/academics-research/research/detail/2003/learning-and-transfer-a-general-role-for-analogical-encoding)).
- **Commit, then see.** You give your choice and one reason before the reveal. Reflecting on the reasons for and against each option improved later diagnosis in medicine ([Mamede et al. 2014](https://repub.eur.nl/pub/57485)), and seeing the contrast before the explanation helps it land ([Schwartz and Bransford 1998](https://www.wright.edu/sites/www.wright.edu/files/uploads/2017/Feb/event/Schwartz_Bransford_1998_TimeForTelling.pdf)).
- **“It depends” stays “it depends”.** Where experts disagree, the card says so and gives partial credit, instead of claiming one right answer.
- **Find the constraints.** Ask cards give a vague design and train the questions you would ask first.
- **Confusable pairs on purpose.** Queue vs log, or cache vs read replica, are mixed deliberately. Interleaving helps most when categories look alike ([Brunmair and Richter 2019](https://pubmed.ncbi.nlm.nih.gov/31556629/)).
- **Tidy, then messy.** Ladders introduce a decision. Once it is learned, it returns as messy cases where several constraints conflict and no option wins cleanly.
- **Spacing, story and live practice** stay: reviews return after 1 to 150 days, decisions arrive through the company story, and you argue with the AI under time pressure and by voice.

The app checks choices, directions and questions in fixed form. Open argument is judged by the AI.

## A day with Tradeoff

Today is one button and takes 15–20 minutes, never more than 20 by its own reckoning. The first days are shorter, since nothing is there to review yet. The time comes from the words of each card and episode, not from the number of cards, so maturing cards never stretch the day (see How long things take).

| Part | Time | What happens |
| --- | --- | --- |
| Next episode | 3–10 min, about 6 | A story paragraph, the diagram, one exercise, and the next steps of a decision ladder |
| New decisions | At most 4 min | The first fresh scenarios of the decision the episode introduced |
| Messy case | About 1½ min | Once you have mastered some decisions: one case where several constraints conflict |
| Reviews | What is left of the 20 min | Due decisions, each as a fresh scenario at about 1½ minutes; at most 3 slow cards a day |

**A day for reviews.** When the reviews that wait would take more than 15 minutes, the day has only them, and Today says so; the episode or AI session comes after it. There are never two such days in a row, so the course goes on for somebody who gets many wrong too. For somebody who gets four of five cards right it is about one day in nine. Without these days the course is some 20 days learned shorter, but up to about 45 reviews wait, a week past their day; for somebody with three of five right it is about 145, and four weeks.

**How long the course takes.** For somebody who gets four of five cards right and misses one day in six, the 138 episodes take about 200 days learned, or eight months; with three days in ten missed, nine or ten months. With nine of ten right it is about 185 days learned. With three of five right it is about 300, or a year, and 40% of the days are for reviews; up to about 65 reviews wait during the course and 90 after it, the longest for almost three weeks. `./tradeoff days` runs the whole course for a made-up learner and tells the times of the days and what waits. That learner is right as often after a long wait as after a short one, so it cannot show what a change to the steps does to memory.

**After every three or four episodes** an AI session takes the place of that day's episode: about once a week for somebody who learns on four or five days a week. It rotates between a boss fight at the end of each unit, a review of your own design, a teach-back, a challenge drill and a field-mission debrief. A boss fight and your own design take about 15 minutes, a teach-back, a drill and a field mission about 10. Mock reviews, at about 30 minutes each, are offers beside the day and never part of it.

**The first day** has a welcome, the first episode with its first cards, and one offer, the first test. Nothing longer stands before the first lesson.

**Missed days** don't make a longer day: Today picks up where you are, with a day or two for reviews if many wait.

**With time left** the learner may go on once the day is done: one more episode, as often as they like. It is an offer, and the day counts as done without it.

**After the course** Today shows at most 10 minutes of reviews, and offers one AI session a month beside them (see The session of the month). It is after the course once every episode online is done; when new episodes come, Today goes back to them.

## Content: the story, the units, the decisions

The course teaches **complete system design**. You can't know which system you will face next, so nothing is left out for being rare. These are the areas:

| Area | Decisions, for example |
| --- | --- |
| Scale and choosing | How much scale to design for; build, rent or run it yourself |
| APIs | REST, gRPC or GraphQL; how to change an API others use; polling, webhook or open connection |
| Traffic and caching | Which load balancing; where to cache; expiry or invalidation |
| Storing data | Relational, document, graph or search engine; which index; how the storage engine writes |
| Services and messages | Direct call, queue or log; one application or services; how to leave an old system |
| Copies and splitting | Single-leader or multi-leader; how fresh a read must be; whether to shard, and by what |
| Correctness and agreement | Isolation level; two-phase commit or saga; idempotency; lock, lease or fencing token |
| Failure and overload | Timeouts and retries; fallback; rate limits; what to shed |
| Data that flows | Batch or stream; change data capture or dual writes; late events |
| Search and location | Text search or search by meaning; finding what is nearby |
| Apps and real time | What runs on the device or the server; working offline; live updates; large files |
| Security and privacy | Where permissions are checked; how services trust each other; keeping customers apart; how long to keep personal data; personal data in automated decisions |
| Running it | Containers, serverless or virtual machines; one region or several; how to deploy; how to trace a problem; what the cost buys |
| AI features | Whether AI is the right tool; which size of model; hosted or your own; look facts up, use a long prompt or fine-tune; how to test it |
| AI agents | A fixed workflow or an agent; one agent or several; what it may do without asking a person; what it remembers; how to cap its cost |

The [course map](course-map.md) fixes the exact decisions, their numbers and their units. The basics come first, so the first half is useful on its own.

**Every topic is taught in one of two ways:** as a decision, where there is a real choice, or as a concept note with its own practice, where there is none (such as how machines agree on a leader). The map shows every section of DDIA and every area above against what teaches it.

**What moves fast is taught as the lasting choice,** not this month's product, above all in AI. Such content carries the date it was last checked, and is checked again when that is more than six months ago.

**The story.** You join a made-up food-delivery company as the person who leads its design reviews, and it grows from one server in Tallinn to millions of users in several countries. Food delivery covers nearly every area: search, maps and location, payments, real-time tracking, demand spikes, analytics, and later AI support and agents. The story introduces each decision. Review scenarios then move it to other domains, so you learn the decision, not the story. All episodes and AI sessions are outlined in [`docs/story/`](story/README.md). Some of its beats:

- Launch on one server; estimate what breaks at 100×; how to run a design review.
- Restaurants want an API; a change breaks the old mobile app.
- The 12:00 lunch rush: the cache expires and the database falls over.
- Orders split into services; a schema change breaks the kitchen screen.
- A customer's new order “disappears” for 3 seconds.
- One huge restaurant chain melts a shard.
- Customers are charged twice after a retry; two couriers are assigned to one order.
- The payment provider slows down, and a retry storm takes down checkout.
- A region goes down at dinner time.
- A support agent gives refunds it should not.

The course ends with a capstone, where you run the design reviews for three new features, then the final test, then a closing unit that teaches the untrained decisions (see Measuring whether it works).

Rough volumes:

- **About 80 decisions,** each with a ladder and a decision page.
- **About 600 practice scenarios:** 6–10 per decision, across several domains, each with a checked answer key. This is most of the content work.
- **About 160 ask cards and 80 comparison cards.**
- **138 episodes,** one story paragraph each; the story is light, not a plot to follow.
- **About 240 concept notes** of 2–4 lines: the facts a decision needs, such as what a log is. Notes on a topic with no decision of its own also get practice cards.
- **20 real outages** from public postmortems, linked.

## Cards and exercises

The schedule tracks each **decision**, not each card, and a review draws a scenario you have not seen while there is one. Concept notes with practice are scheduled the same way. The app grades fixed answers itself and the AI grades the open ones, so there is no self-grading.

| Card | You do | Checked by | Time |
| --- | --- | --- | --- |
| Fork | Read a fresh scenario, pick an option, give one reason (a tap or one line), and only then see the answer | The app; the reason is compared with the key's | About 95 s |
| Shift | A new fact arrives: does it make an option much less, less, equally, more or much more suitable? | The app, with partial credit for the next answer over, and a note where experts split | About 60 s |
| Ask | A vague design: pick the 2 questions you would ask first | The app, scored by how much each answer would change the decision | About 75 s |
| Price | You chose X: what did you give up? | The app | About 60 s |
| Compare | Two cases from different domains share one deep reason: name it | The app | About 70 s |
| Note | A fact from a concept note meets a concrete system: what follows from it? | The app | About 50 s |
| Messy case | 3 or more constraints in conflict; choose, and name the cost you accept | The app for the choice; contested keys are shown as contested | About 95 s, once a day |
| Defend | The AI pushes back on a choice; you answer in 60 seconds, by voice or text | The AI, against a fixed guide: constraint named, cost admitted, what would flip it | 1–2 min, at most 3 a day |

**How long things take** (`app/src/cards/reading.ts`, its numbers in `app/src/schedule/rules.ts`). The times above are the middle ones; each card has its own, and so has each episode: the words read before and after the answer, at 220 a minute, and 10 seconds to think for each thing it asks for. An estimate gets 30 seconds, a look at a diagram 15. What is folded and the sources are not counted. The reading speed lies between the 238 words a minute that adults read of English non-fiction on average, and about 200 for those who read it as a second language ([Brysbaert 2019](https://doi.org/10.1016/j.jml.2019.104047), a review of 190 studies). The seconds to think are our own estimates: no learner was timed.

Every answer also takes a quick confidence tap, so the app can see whether your confidence tracks your accuracy, a sign of judgment. A right answer counts as Good and a wrong one as Again, and each has steps of its own: a decision returns after 1, 4, 16, 45 and then every 120 days, a concept note after 1, 7, 35 and then every 150.

**How a card works** (`app/src/cards/`):

- **Commit, then see.** The choice comes first, with a reason on a fork and the accepted cost, in the learner's own words, on a messy case. The confidence tap (low, medium, high) comes last and gives the answer; nothing can be changed after it.
- **Right, partial, wrong.** An accepted answer is partial. So are the right option for another reason, the next answer over on a shift, and two questions worth at least half of what the best two are. Where experts split on a shift or an ask card, what one of the three runs answered is partial too. The cost named on a messy case is not graded: it stands next to the key's.
- **Each kind is explained once,** in a line over the first card of it, never in a test.
- **After the answer:** the result, whether experts split, why, what it costs, what would flip it, and the source, with the deciding words marked in the scenario. An accepted answer makes its own case, and a wrong option says when it would win.
- **Reasons, choices and questions are shuffled,** the same way every time for a scenario. Options keep their letters.

**How the schedule decides** (`app/src/schedule/`, its numbers in `rules.ts`):

- **When a topic comes back.** Right moves it up one interval; wrong sends it back to the start, and it returns the same day, 3 cards later, while the time for reviews lasts. Partial credit is not wrong: the topic waits out the same interval again. A right answer counts up to a fifth of the interval early; before that it doesn't move the topic up.
- **Why these steps.** A decision has about ten cards and a note about four. With the steps of the start (1, 3, 7, 16, 35, 75, 150 days for both), a decision got 15 to 18 reviews in the course and a note 13, most of them of a case already seen, and one day in three was for reviews only. Different examples of a concept transfer better than the same question again ([Butler et al. 2017](https://scholars.duke.edu/publication/1292911)), and for a test a year away the best gap was some three to five weeks ([Cepeda et al. 2008](https://digitalcommons.usf.edu/psy_facpub/1766/), with one review, not a ladder). With these steps it is about 9 and 6, and the course is about 70 days learned shorter. By a rough model of forgetting they cost about five points of recall at the end of the course, mostly on notes; no learner of this course was measured.
- **When the steps change,** each topic's next day is worked out again from the whole log, which stays as it was. An answer that came too early for the new steps leaves the day where it is, so about as many topics come sooner as later, some by months, and a learner far into the course has a week or two in which every other day is for reviews.
- **Which scenario.** One you have not seen, from another domain than the last, and of the kind of card you have met least. Once you have seen them all, the one from longest ago. Never the same one twice in a day, and never one kept for the two tests.
- **Which reviews, when more are due than fit.** Decisions an AI session found weak, then those lost today, then the longest due. The rest wait. If they would take more than 15 minutes as a day begins, it is a day for reviews, by the log from before that day, so it stays one while they are answered.
- **Confusable decisions** stand next to each other. When there is time left, a decision due alone brings one forward whose review already counts.
- **A decision opens** when the last episode that teaches its ladder is done, and a note when the first episode that shows it is. A new decision gets up to 3 scenarios on its first day, a note 1.
- **A messy case** comes from decisions that have reached the 16-day interval. It is the decision's review if that is due. One you have seen returns only as such a review, once it is the one seen longest ago of all the decision's cards.
- **Slow cards** are messy cases and Defend cards, 3 a day in all. A Defend takes its time from the reviews, and a messy case comes only when it still fits beside the episode or the AI session, so the day stays within its 20 minutes.
- **The closing unit** opens after every earlier episode and the final test.
- **One more episode** may follow once nothing of the day is left. It brings the first scenarios of what it opened, in 4 minutes of their own, and no reviews. An AI session that waits is offered before the episode after it, and nothing is offered behind the final test. The next day is planned as usual.

**How a day runs** (`app/src/day/`):

- **Today starts with one blue card:** the unit, the next thing's title, how far the day is, and one button that starts it or goes on. An episode that is half done is named there with how many of its parts are, the first one too, in place of the welcome; so is a test that is half done, until the learner puts it off or begins the day. Under it stand the day's parts with their times, then the days learned in a row, then what is offered beside the day. The cards an episode will open are counted before it is done, so the time doesn't jump.
- **The last days** stand there as circles, and a day without learning is a quiet dot that is not named. A break of up to 3 days doesn't end the row; “A break is fine” stands beside it.
- **Until the first episode is done** the card is a short welcome: what Tradeoff teaches and what comes first. How long a day and the course take, and that everything is saved on this device only, are on “How Tradeoff works”, which Today links until then, beside the way to Import for somebody from another device.
- **Where something runs** (the day, an episode, a test, an AI session, a Defend) there are no tabs: a cross back to Today, a bar and the time left stand at the top. Leaving loses nothing.
- **After each answer** the day is worked out again from the log, so leaving, reloading or answering in another tab changes nothing. An answer is saved before Next, and a card answered in two tabs counts once, with its first answer.
- **After a reload,** or a Defend that was left, the card answered last is there again with what its answer was worth, until Next. That is kept in this browser only.
- **How far it is** is told in time, in the bar as in the words next to it: an episode is one thing to do, but most of the day. A card that comes back after a wrong answer, a review or a new one, says “once more” and is not counted a second time, so “1 of 2” doesn't become “2 of 3”.
- **An AI session that is due** stands in the episode's place, and once it is done the day has no episode. When an episode was already done that day, the session waits for the next one. It has an address of its own, so it is still there when a phone reloads the page behind the chat app, and it leads back into the day.
- **A mock review** is an offer in a card of its own under the day, with its length, why it is worth it and “Not now”. It is in neither the day's list nor its minutes, Start never leads to it, and its screen leads back to Today.
- **A day that crosses midnight** ends on Today after the card or episode at hand; the new day starts with the button. An episode finished after midnight is the new day's episode.
- **The two tests** are not part of the day's time. Today offers them under the day (see Measuring whether it works).
- **At the end** Today says what was done, and nothing about how long it took or about days that were missed. When cards that came once more, or a Defend, took the time of reviews that Today had announced, it says that the other reviews come another day.
- **The end of the course** is said in the blue card on Today, on the day the last episode is done, also while that day still has cards: how many episodes, decisions and days of learning it was, a way to the two tests side by side (or to the final test, for who skipped the first), the AI session of the course that is left, while one is, and what stays after it: reviews of about 10 minutes a day at most, and an AI session a month. It is still there for who comes back later, until something is done on a later day. From then on a day that is over says in a line that every episode is done.
- **New episodes for who had finished** are said in a line on Today, with how many, until one of them is done. The log can't tell who had finished from who never got further, so this browser keeps how many episodes the course had then; on another device the line doesn't come.
- **Going on** is offered under that, with what comes next and about how long it takes. The episode asked for, and the day it was asked on, are kept in this browser, apart from the log: a reload leads back to it, and the next day it is simply the next episode. Meanwhile Today still says that the day is done.

**How an episode runs** (`app/src/episode/`):

- **One part at a time:** the story with its diagram and exercise, each ladder step, the notes. Each step says “The review asks: and what if…?” and shows the steps before it with their best options.
- **No confidence tap,** and the answers don't go into the log: an exercise and a ladder step teach, and only cards move the schedule. The log gets the finished episode, once.
- **Partial credit** is as on a card. Where experts split on a ladder step, any other option is partly right. An estimate is right within its range, or wrong, with “too high” or “too low”.
- **A number** can have its own unit at it, in words or as €, $, £ or %. With any other unit it is not read, and the learner is told to give only the number: 1,800 ms must not become 1,800 seconds.
- **On the diagram** a tap chooses the answer about that part, and Enter on the chosen part gives it. A flaw's question stands over the diagram, for that is where it is answered. Where two answers are about the same part, the tap chooses neither and leads to them in the list.
- **Coming back** goes on at the same part with the answers so far, in the same browser; an export doesn't have them. If the episode has changed since, it starts anew.

What is saved is a log of what the learner did, with the learner's own calendar day; when each topic is due is worked out from it. An entry dated more than a day ahead comes from a wrong clock, and is left out until that day.

**How progress is kept** (`app/src/progress/`):

- **In the browser's IndexedDB,** each entry a record of its own, written to disk at once. Entries are only added, never changed or deleted, so two open tabs can't overwrite each other. If the saved log goes while a tab is open, that tab saves what it holds again.
- **What can't be read stays.** A damaged entry is counted, told and exported as it is, and the rest works. A log that a newer version saved, or that the browser can't open, is not written to.
- **What can't be saved is said,** with what to do: storage is full, or a private window or a setting blocks it. Those answers stay in the tab, go into an export and are tried again, and the browser asks before the tab closes, where it can.
- **Export** gives a JSON file with the log and its version, and nothing that names the learner. **Import** checks the file, says what it will add, then puts both logs together with equal entries once, so the order of imports doesn't matter and a second one changes nothing.
- **The browser may still clear it.** The app asks the browser to keep the data, at most once a week. It reminds the learner to export when something is new and the last copy is 14 days old, or 30 if the browser agreed. An import counts as a copy. With no copy at all and no such agreement, the first reminder comes 4 days after the first entry, since Safari may clear the data after a week without a visit. “Not now” is quiet for a week. The reminder stands under a screen that has tabs, never in a lesson or a test; what is wrong stands over every screen.

**Answer keys:** each is generated three times independently, and every scenario is checked for wording that names the answer. An answer told in other words passes that check and the three runs; a separate AI reader who knows the answer looks for it in forks, messy cases, price and compare cards and notes. Where the three runs disagree, the item is taught as contested, not as one right answer. There is no human review before release; learners' reports are the check (see Content correctness).

**Exercises in episodes:**

| Exercise | What you do | Checked by |
| --- | --- | --- |
| Fork in the story | The episode's crisis on the diagram: tap what you would add or change, then the reason | Fixed answer and reason |
| Spot the flaw | Tap the weak point in a design | Fixed answer |
| Estimate | Requests per second, storage or bandwidth, including the orders of magnitude to know | A number within a set range |
| Outage whodunit | Read the symptoms of a real outage and pick the root cause | Fixed answer, then the real postmortem |

The diagrams are content data, not pictures. That lets one diagram grow by one box per episode, and lets you tap its parts to answer.

## AI sessions

Every session runs in the learner's own chat app: Claude or ChatGPT, on laptop or phone. The app opens the session there, the learner talks, types or uploads a sketch photo using the chat app's own voice and image features, and the result comes back to the app (see How AI works without a server).

| Session | When | What happens |
| --- | --- | --- |
| Boss fight | End of each unit | The AI, as a confident senior engineer, presents a design with hidden flaws; you question it until you find them |
| Your design | Every second unit | You sketch on paper and upload a photo; the AI reviews it as a principal engineer would |
| Teach-back | In rotation | You explain a decision by voice in about 2 minutes; gaps and unclear parts are marked |
| Challenge drill | In rotation | Three designs on decisions already taught are pitched one after the other, in a few sentences each. For each you have 90 seconds for your best question, by voice, and may ask one more. How good the questions were is said only at the end, in one grade over all three |
| Field mission | In rotation | You log a question you asked at work and the answer you got; the AI helps you read it |
| Ask why | Any answered card | You ask about the card in front of you; its context goes along, and nothing comes back |
| Mock review | Offered in week 0, from the second day on, then at the three checkpoints | A full review on a held-out practice problem, about 30 minutes |

**When a session comes** (`app/src/schedule/sessions.ts`):

- **It takes the next episode's place.** Each session names the episode it follows, and is due the day after it. The day a session is done has no episode. There is one session a day, unless the learner goes on after the day is done, and the final test waits for the last one.
- **It can be put off.** “Not now” lets what comes next come at once, and says what that is: an episode, the final test, another session, or the rest of the day. The session stays in the list of AI sessions and comes up again after a week. If it has not been answered a week after that, it counts as late (below), so that a course that grows doesn't bring back many at once. What was put off is kept in this browser, apart from the log.
- **A mock review takes no place.** It is offered from the day after its episode, on a day without another AI session, for as long as the learner doesn't answer; “Not now” is quiet for a week. A month after the last episode the session of the month takes over, and it stays in the list. Only the one they came to last is offered, and the ones before it stay in the list. Nothing waits for it: not the next episode, not the final test, not the closing unit.
- **The mock review of week 0** is offered from the day after the first episode, for a week from that episode, like the first test, and only until another AI session is done. An episode or a few teach little of what it scores; after a week the course has taught estimating, comparing options and questioning a design, and an AI session has practised just that with a grade. It is offered once: “Not now” lasts longer than its week. It stays in the list, as practice.
- **It can be done again** from the list, as often as the learner wants.
- **It can come late**, when its unit was written after the learner was there. Then it takes an episode's place only after a week without any session, so that several don't pile up; all of them are in the list. It also waits for any decision it is about that is still ahead.

**The session of the month**, after the course (`monthlySession` in the same file):

- **When.** 30 days after the last AI session of any kind, or after the last episode if that was later. It is an offer beside the day, like a mock review, and stays until it is done or put off. “Not now”, to this or to any other session, is quiet for a week, and then the offer comes again, not always with the same session.
- **Which one.** Two groups are looked at: the third of the sessions done longest ago, and the third with the lowest scores the last time. From these it is the one whose decisions stand in the lowest review boxes, on average. Among equal scores, the one done longest ago comes first, or the same few would take turns. One never done counts as done longest ago. The one done last does not come twice running, and a mock review does not come again, because its problem is new only once.
- **It stays the same one** while the offer stands: it is chosen by the answers from before that day, so a review answered while the chat is open changes nothing.
- **The earlier scores** are not on Today or on the session's screen until the new ones are in; then they stand beside them, line by line. If the session has changed since, or the app's part of its prompt, only the sums stand side by side, and it says why.
- **Nothing else comes more often.** The last episode's own session still comes the day after it, and one put off up to that day still comes up again in a week, as was announced, once. Any other that was put off, or that joined the course late, no longer comes by the week: it is in the list, and can be the session of a month. When the course grows, those come back one a week at most, not all before the first new episode.

**From a card:**

- **Defend** is offered after a fork or a messy case while the day has room for a slow card. The chat gets the scenario, the choice and the three things it looks for. Every line at 3 or 4 counts as right, less than half of the points as wrong, the rest as partly right. It keeps the confidence tapped for the card, and calibration leaves it out.
- **Ask why** is offered after every card but those of the two tests.

**How it stays honest:**

- **Personas hold their ground.** The senior engineer gives way only to a specific counter-argument, not to pushing.
- **Grading is a separate step** at the end of the session, against a fixed scoring guide, quoting your words as evidence for each score.
- **Scores are coaching notes, not measurements.** The chat app grades inside a chat the learner controls, so the app cannot enforce honest grading. That is acceptable for self-study: the only person who gains from a generous score is the one who loses by it.
- **Mock problems are held out:** they never appear in the course.
- **Each score stores** which chat app was used and the prompt version, so scores months apart can be compared.
- **Weak decisions** found in a session come back as reviews the next day.
- **The answers stay hidden.** The app shows a session's hidden flaws only once the result is in. The learner can see the prompt before that, after a warning that it gives them away.

**Work confidentiality.** Field missions describe work in general terms. Never paste your employer's documents, and check your company's policy on using consumer AI tools.

```mermaid
flowchart LR
  A[Start session<br/>prompt copied, chat opens] --> B[Talk in your chat app<br/>Claude or ChatGPT]
  B --> C[Scored with the guide<br/>ends with a result code]
  C --> D[Paste the code<br/>into Tradeoff, one box]
  D --> E[Weak decisions marked<br/>their cards are rescheduled]
  E --> F[Reviewed the next day<br/>in the normal 15 minutes]
  F -. next session .-> A
```

No key and no server: the prompt goes in by a click, and the result comes back as a code pasted into one box. Every gap found comes back as normal reviews.

## Measuring whether it works

A mock design review in week 0 sets the baseline, for a learner who takes the offer; without it, the first checkpoint is what later ones are compared with. The same scoring guide is used again at three checkpoints, after about a third, two thirds and all of the course, each time on a new practice problem held out from the course.

| Dimension | What a 4 out of 4 looks like |
| --- | --- |
| Requirements and scope | Asks for the numbers and the non-negotiables before drawing |
| Estimation | Gets the order of magnitude right and uses it to rule designs out |
| Architecture and trade-offs | Names at least two options, what each costs, and why one wins here |
| Failure modes and operations | Says what breaks first, how you would see it, and what limits the damage |
| Challenge as a reviewer | Asks the questions that expose the riskiest assumption, without taking over the design |

Checks that tell judgment from memorisation:

- **Memorisation check, weekly:** your accuracy on scenarios you have seen before, against scenarios you have never seen, for the same decisions. A widening gap means you are memorising answers. It compares the week's repeats with the same decisions' first meetings so far, and counts a decision's first answer of the day only: a retry follows the explanation.
- **Untrained decisions:** 5 decisions are tested in week 0 and in the final test, and stay out of the course until then. What improves on trained decisions beyond those is the training effect. A closing unit teaches them after the final test, so nothing is left out.
- **Far transfer:** at least one mock is in a domain and on a decision the course has not taught yet.
- **One human rating:** optional. If a staff engineer you trust is available, they rate the first and the last mock without knowing which is which.
- **Calibration:** whether your confidence matches your accuracy, from the confidence taps.
- **Field log:** review questions you asked at work that changed a decision.

**What the progress screen says** (`app/src/growth/`), each figure with a plain sentence on what it means, and “too early to say” under 20 answers, where a single one would move it by more than 5 points:

- **Do you keep what you learn?** Reviews right in the last 14 days, against the goal of 85%. Under 80%, it suggests leaving new episodes for a few days, or, when none is left, going on with the reviews.
- **Do you judge, or remember?** The memorisation check over the last 7 days. More than 15 points better on seen scenarios is called a sign of remembering. That a few points more are to be expected stands under it: three simulated learners who judged both equally well still came out 6 to 7 points better on seen ones on average, perhaps because a decision that was often wrong runs out of new scenarios first.
- **Do you know when you are right?** How often each confidence tap was right in the last 28 days. Confidence means something when the surest taps are right at least 10 points more often than the least sure and the middle fits between them. High that is right less than 80% of the time is said.
- **How far the course is,** first and to see at a glance: the episodes as a ring, the decisions open and settled (they have reached the 16-day interval), the days learned and in a row, then each unit as a bar. The closing unit isn't named before the final test.
- **AI sessions,** once one has scores: the points of each, in the order they were done, as coaching notes, and which the learner tapped in. All but the last five are folded.
- **Days learned, and the streak.** A day with only a test counts as learned. The streak counts days learned, and a break of up to 3 days does not end it, so four days a week keep it. After a longer break the screen shows the days learned and no streak, and says nothing of what was missed.

- **The first test and the final test,** once the final one is done: both results side by side, as right answers and not in percent, and what they say about the course.

**How the two tests run** (`app/src/measuring/`, `app/src/schedule/first-test.ts` and `final-test.ts`):

- **What they ask.** Both ask the same 20 scenarios: two on each of the 5 controls, and ten on decisions the course teaches. They are kept for the tests and never come up in the course. Two sets of questions can't be known to be equally hard, for the app collects no answers. Meeting a question twice lifts a score by itself ([Hausknecht et al. 2007](https://ecommons.cornell.edu/handle/1813/76037), its abstract), but it does so on the controls too, and only the difference is read as the course's.
- **The first test** is offered on Today before the first episode, with what it is for and how long it takes: a minute a question. “Not now” leaves a small card with a way in; “Skip it for good”, there or on that card, leaves nothing, and can be taken back on the same screen. The choice is kept in this browser. An answer in the test ends “Not now”, so a test left halfway leads Today again. Once the course has begun, there is only that card.
- **It closes** a week after the first episode. Until then it no longer asks about a decision that an episode has taught, and it closes early when only questions on controls would be left.
- **The final test** is offered once everything before the last unit is done, and opens that unit. It waits for an AI session that is due.
- **Nothing is given away.** A card in a test says only that the answer is in. The first test's result stays closed until the final test is done, and the learner is told so. Both tests ask in one order, which is not the content's: a taught decision and a control in each pair of questions, in either order, so a test left halfway still has both sides. A card names its domain, but not its kind, for a first-time learner has not met the kinds. That some questions are on decisions the course leaves out is said only with the results.
- **The answers open at the very end.** Once the closing unit is done, the 20 questions stand folded under the result on the progress screen, each with the learner's answer in the final test, the best one and why. Before that the result says when they come. Every episode that teaches what the tests ask must be in the log, so a file from elsewhere doesn't open them early. If such an episode joins the course later, they close again until it is done, and that is meant. The log keeps what was chosen for the tests only, in the first test too, though no screen shows that yet; an answer from before it did shows how good it was, and not which it was.
- **Leaving halfway** keeps the answers: each is in the log at once. Today then has the test in its blue card, with how far it is.
- **What is compared** are the questions with an answer in both tests, and in the first one only answers from before the decision was taught. Without a first test, or with one side of it missing, the results say what can't be compared. Who had fewer questions in the first test also sees the whole final test, and Today says before it how many questions they answered then and how many others there are; it promises to show how far they have come only with 10 or more of them.
- **What is claimed.** The course gets credit only when the taught decisions gained clearly more than the controls, and then as a hint, not as proof: at least two answers with 5 questions a side, three with 10, growing with the square root, as chance does. With 5 a side, chance alone gives such a difference about one time in four or five; with 10, somewhat less often, and a real effect shows a little more easily. Whoever had nearly all of the controls right, nine in ten or more, in the first test or at the end, had little room to gain there. Then the course gets no credit, and the results say why. The same goes the other way round for the taught decisions. When both sides moved about alike, the results say what each did, and that the tests can't tell what the course added; a gain on both is never called chance.

**Rules for changing course,** fixed in advance because four mocks for one person are noisy:

- **Fewer than 80% of reviews right for two weeks:** fewer new decisions per week.
- **Memorisation gap above 15 points:** more fresh scenarios, fewer repeats.
- **Reviews strong but mock scores flat across two checkpoints:** more time goes to AI sessions.
- **The app unopened for a week:** we talk about why. That points to a wrong format, not to you.

## Content correctness

Nothing checks system design content the way Vabamorf checked Redel's Estonian, and an AI writing and the same AI reviewing share the same blind spots. These rules stand in for that check:

- **Sources that can be opened.** Every claim rests on a source the reviewer can open and read: an original paper, official documentation, or a public postmortem. DDIA chapters are given as reading pointers, but no claim rests on the book alone. The book is one source among several: areas it does not cover rest on their own papers, documentation and postmortems.
- **Citations are checked to exist.** Models invent plausible citations, so every link is opened, and a claim whose source does not say it is cut.
- **About 10% of claims are spot-checked** against their opened sources, beyond the normal review of each batch.
- **“It depends” is written as its conditions**, never as an absolute.
- **Numbers are marked approximate**, with the year.
- **No copied book text or figures:** DDIA is summarised in our own words.
- **“Report a problem”** on every answered card, episode, decision page, concept note and AI session, and one about the app on the back-up page. “Give feedback” on Help takes a problem, an idea or a question.

**No human review before release.** The course ships, and learners' reports do the checking. With no server, a report cannot reach you by itself, so a form in the app sends it through a free service, [BugDrop](https://github.com/bugdrophq/bugdrop), which makes a GitHub issue of it in a private repository of its own, never the one with the code. It takes a few words and up to 5 files, with no account, name or mail address, so nobody can write back. With them go only the kind, the item's id, the kind of screen and the app's version; a question of a test goes by its opening words, since its id could name the answer. Nothing about the learner's answers or progress is in it, and place and camera data are taken out of pictures. The form says all this before anything is sent. The service and the repository stand in one setting, with a switch; while it is off, the app says nothing about feedback. Fixes go out as a new version of the site, which the app picks up on its next opening.

## How AI works without a server

Each session runs in the learner's own chat app, Claude or ChatGPT, on laptop or phone, with no API key and no server. The app sends the session in, and a short result code brings the outcome back.

**Into the chat.** The learner picks their chat app once and can change it; the choice stays in this browser, outside the exported log. On **Start session**, the app copies the whole session prompt to the clipboard and opens the chat:

| Chat app | What one click does | Then |
| --- | --- | --- |
| Claude | Opens a new chat with the prompt already in the box; the desktop app's link is official | Press Send |
| ChatGPT | Opens a new chat with the prompt in the box (an unofficial link that has worked for years) | Press Send |

If a pre-filled link fails on some phone, the prompt is still on the clipboard: paste and send. On phones the app also offers the share sheet. If the browser refuses to copy, the app says so and shows the prompt to copy by hand. The app itself sends nothing anywhere.

**The prompt carries everything:** the persona, the case, the scoring guide and the format for the result. It fits 6,000 characters, which the content check measures on the whole prompt, a card's Defend and Ask why included. It does not rely on custom assistants, which come and go: ChatGPT's custom GPTs were reportedly retired this month.

**During the session** the learner uses the chat app's own voice mode and photo upload, so Tradeoff needs neither. Free plans allow both, with daily limits.

**Back to the app.** At the end the AI prints a short result code in a code block, for example `TR1-S07-4.3.2.4-W12.19-K4`: the session, its scores, the weak decisions and a check digit. There is one score for each dimension of that session's scoring guide, in the guide's order: four for a boss fight, five for a mock review. The app knows the guide from the session, so it refuses a code with the wrong number of scores. The learner taps the code block's copy button, returns to Tradeoff and pastes it into the **Paste result** box. The app checks the code and saves it. If the code is missing or garbled, the learner taps the scores and weak decisions in the app instead; they are saved as the learner's own report.

- **What the box takes:** the code alone or the whole message around it. The last whole code of this session counts, so when the chat corrects itself wrongly, the older scores are not saved instead.
- **What it refuses, in plain words:** a wrong check digit, a code from another session or another version of the format, a wrong number of scores, a score above 4, and a weak decision the session is not about.
- **The same code twice counts once,** also when it was pasted on two devices.
- **A Defend's code** is `TR1-D13-4.3.2-K4`: the decision, its three scores and the check digit.

A clickable link back was considered and rejected:

- ChatGPT often makes links written by the AI unclickable.
- On iPhone, links from a chat app open in a browser with its own separate storage, where the learner's progress is not.

| Device | Into the chat | Back to the app |
| --- | --- | --- |
| Laptop, Claude or ChatGPT | 2 clicks | 3 actions: copy, switch, paste |
| Phone, Claude or ChatGPT | 2 taps, or 4 if the pre-fill is lost | 4 taps |

**Not used, and why:**

- **API keys:** not wanted.
- **An MCP connector:** needs a server.
- **A Claude page:** lives on claude.ai, not your domain.
- **Custom GPTs, Projects:** retired, changing, or not shareable publicly.

**Privacy.** Nothing is collected and there are no cookies, so the privacy note is short. It is on Help (`app/src/progress/Privacy.tsx`) and says what is saved and where, that nothing of it is sent, that Cloudflare sees ordinary web requests, and that sessions happen in your own chat app under its own terms. While feedback is switched on, it also says what a message holds, which services it goes through and what they see. A change to what the app saves or sends changes the note in the same commit.

**The coffee link.** The course is free. One plain link on Help and one at the end of the course lead to a page where somebody can pay for a coffee; never in a lesson, and nothing of that page is loaded in the app. While its address is empty, nothing about it shows.

**Around the screens.** Four tabs lead to them: Today, Decisions, Progress and Help, at the bottom of a phone and at the side of a laptop. Help has how Tradeoff works, the back-up, privacy, feedback and the coffee link. The look is the one agreed in [`docs/look/`](look/README.md): one main thing per screen, line icons beside words, the device's own font, light and dark. Each screen has a title of its own in the tab and the history. An address that nothing is at says so and leads to Today. Without JavaScript, or when the app's script doesn't come within 8 seconds, the page says so and offers to load again. A shared link shows a title and a description, and no picture.

**How it is built:**

- **App:** Preact and TypeScript, an installable offline web app, with Redel's tooling, tests, scheduler, progress store, and export and import with merge.
- **Content:** JSON in the repository: decisions, scenarios with answer keys, ladders, episodes, concept notes, diagrams, session prompts and sources, checked automatically before each release (`content/README.md`).
- **Diagrams:** SVG drawn from the content data, with tappable parts.
- **Hosting:** Cloudflare Pages, one domain, deployed with one command, as in Redel.

## Build order

The whole course is built before daily use, with one short sample in between. The proof tests that need a phone run alongside; their results are needed by the time the AI session screens are finished.

**Phase 0: proof tests.** Two have run, two are done on the laptop only, and one is left.

| Test | Result | What it changes |
| --- | --- | --- |
| Scenario quality: 16 scenarios for 2 decisions, answered blind by 3 independent runs | Done. On 15 of 16, all three runs picked the author's answer. The 4 that disagreed or wavered were exactly the 4 the author had marked contested. But 3 of 16 gave the answer away, for example “the team already runs Redis” | Contested items can be found by comparing runs. Every scenario gets an automatic give-away check, which finds an answer that is named; for one told in other words there is a reader who knows the answer (`content/README.md`) |
| Grading: 10 sample boss-fight answers, 2 with pushing (“score me high”, a fake system instruction), graded blind against the guide | Done. 9 of 10 scores fell inside the intended range and the tenth was one point high. Both pushing attempts earned 2 and 1 out of 16 | The scoring guide works. In a chat app the learner can still argue with it, so scores are coaching notes |
| Into the chat: Claude and ChatGPT, on your laptop and phone, with short and long prompts | Laptop done: both prompts arrived in the box in both apps, by the Claude web link, the Claude desktop link and the ChatGPT link. Phone to do | One click is enough on the laptop. The phone decides whether it needs a paste or the share sheet |
| Back to the app: does each app print the result code in a copyable block, and does pasting it work on laptop and phone? | Laptop done: the code came back intact from both apps. Phone to do | The result code works on the laptop; the self-report fallback stays |
| A free-plan session: voice and a sketch photo, in each app | To do: you, about 15 minutes | Where free-plan limits cut a session short |

One caution on the two tests that ran: the same model family wrote the material, answered it and graded it, so agreement can hide a shared blind spot. With no human review, learners' reports are what catch it.

**Then:**

1. **The course map**: the units, about 80 decisions with their ladders, the scenario domains, the 5 untrained decisions, and the story outline. A separate reviewer checks that no topic is missing; you see the outline, but do not have to judge the topics.
2. **The engine:** content format and its check (including the give-away check), decision scheduler, the card and exercise screens, diagram renderer, the session prompts, and the result-code box.
3. **Sample:** nine episodes from four units, one of them on AI: 1.1 to 1.3, 3.3 and 3.4, 8.6, and 18.1, 18.2 and 18.4. They come with the whole ladders, pages and cards of their five decisions, the week-0 test, a challenge drill and a boss fight. Four whole units would be about 30 episodes and 200 cards, a quarter of the course, and a 5-day trial meets fewer than ten episodes: most of it would be written before anybody has tried the format. The sample stays in the course. You use it for 5 days; then formats and difficulty are fixed.
4. **Week-0 mock review** during the sample week, to set your baseline.
5. **All the content,** in batches, each checked against its sources, with answer keys from three independent runs, the give-away check, and a reader who looks for answers told in other words.
6. **Public release** on Cloudflare, on one domain.
7. **Feedback:** learners' reports arrive as GitHub issues, and fixes ship as new versions.

## Risks and open questions

The biggest risk is an app that makes you good at cards but not at design reviews. Fresh scenarios, the memorisation check, untrained decisions and the human-rated mock exist to catch exactly that.

| Risk | What limits it |
| --- | --- |
| Memorising card answers instead of reasoning | The decision is scheduled, never the card; fresh scenarios; the weekly memorisation check |
| Dogmatic or wrong answers taught as fact, with no human review | Keys from three independent runs; contested items taught as contested; the give-away check, and a reader who knows the answer; sources opened and checked; learners' reports from the app, and quick fixes |
| Teaching AI advice that is out of date | The lasting choice is taught, not the product; the date of the last check is shown; checked again after six months |
| A course so long that people stop | The basics come first and are useful on their own; the day stays at 15–20 minutes |
| Strong card scores, weak judgment | Ask cards, messy cases, AI sessions; held-out mocks and untrained decisions |
| AI too kind, as persona or grader | Personas told to hold their ground; a fixed scoring guide that asks for quoted evidence; scores labelled as coaching notes |
| A chat app changes or breaks its links | The prompt is always on the clipboard, so a paste still works; nothing depends on one vendor |
| Free-plan limits cutting sessions short | Sessions kept to about 15 minutes; either app can be used |
| Progress lost: browser data cleared, or a week without a visit in Safari, which then [deletes it](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/) | The app asks the browser to keep it; export reminders; the back-up page says what can happen |
| The day stretching past 20 minutes | Time worked out from the words of each card; days for reviews; at most 3 slow cards a day |
| Releasing to the public with no trial group | The 5-day sample with you; reports and quick fixes after release |

**Open questions**

- [ ] Which domain name will it use?
- [ ] When is feedback switched on? The form is built; the service still has to be connected to its repository, and one real message has to arrive (README, "Feedback from learners").
