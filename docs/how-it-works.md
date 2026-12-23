# How it works

For anyone who wants to know what the course does and why. How the code does it is in
[development.md](development.md).

## Decisions, not definitions

The unit of learning is a **decision**: a fork that comes up again and again in real systems, with its
options and the conditions under which each one wins. Facts appear only as far as a decision needs them.

**A ladder** asks one question again and again, and each step changes one thing. For example: *how does the
order service tell the rest of the system about a new order?*

| What changes | Best choice | What you pay |
| --- | --- | --- |
| The customer waits on the screen for the kitchen's yes or no | A direct call | If the kitchen's service is down, the order fails |
| Nobody waits any more: three other services only need to know | A queue | A broker to run; the news is a little late |
| Analysts want to read last month's orders again | An event log, such as Kafka | Its running cost |
| The kitchen may refuse an order, and the customer must see that at once | A direct call again | If the kitchen's service is down, the order fails |

**A decision's page** opens once its ladder is done: the options side by side, what each costs, what flips
the choice, and what to ask when you review somebody else's design.

The danger of such a course is that you learn answers by heart. These rules are there against it:

- **A new case each time.** What comes back is the decision, not the card, in another trade than the last
  time. Comparing cases that look different is what helps to carry an idea over ([Gentner, Loewenstein and
  Thompson
  2003](https://www.kellogg.northwestern.edu/academics-research/research/detail/2003/learning-and-transfer-a-general-role-for-analogical-encoding)).
- **First choose, then see.** You give your choice and a reason before the answer shows. Weighing the
  reasons for and against made later diagnoses in medicine better ([Mamede et al.
  2014](https://repub.eur.nl/pub/57485)), and an explanation helps more after one has met the problem
  ([Schwartz and Bransford
  1998](https://www.wright.edu/sites/www.wright.edu/files/uploads/2017/Feb/event/Schwartz_Bransford_1998_TimeForTelling.pdf)).
- **“It depends” is written as its conditions.** Where experts disagree, the card says so, and more than one
  answer gets credit.
- **Look-alikes stand side by side,** such as a queue and a log. Mixing helps most when things are easily
  confused ([Brunmair and Richter 2019](https://pubmed.ncbi.nlm.nih.gov/31556629/)).
- **First tidy, then messy.** Once a decision sits well, it also comes as a case in which several demands
  conflict and no option wins cleanly.

## What it covers

System design as a whole. Nothing is left out for being rare, since nobody knows which system comes next.

| Area | For example |
| --- | --- |
| Scale and choosing | How much scale to design for; build, rent or run it yourself |
| APIs | REST, gRPC or GraphQL; how to change an API that others use |
| Traffic and caching | Which load balancing; where to cache, and how a copy gets corrected |
| Storing data | Which kind of database; which index; how the storage engine writes |
| Services and messages | One application or several; a direct call, a queue or a log |
| Copies and splitting | Who accepts writes; how fresh a read must be; whether to shard |
| Correctness and agreement | Locks; sagas; how a retry does no harm |
| Failure and overload | Timeouts; fallbacks; limits; what to shed |
| Data that flows | Batch or stream; copies kept in step; late events |
| Search and location | By words or by meaning; finding what is nearby |
| Apps and real time | What runs on the device; working offline; live updates |
| Security and privacy | Where permissions are checked; how long to keep personal data |
| Running it | How to deploy; one region or several; what the bill buys |
| AI features | Whether AI is the right tool; which model; how to test it |
| AI agents | Fixed steps or an agent; what it may do without asking |

A topic with a real choice is a decision. One without, such as how machines agree on a leader, is a short
**concept note** with cards of its own. The course covers every section of *Designing Data-Intensive
Applications* (2nd edition), and names its chapters for further reading. What moves fast, AI above all, is
taught as the lasting choice, not as this month's product.

Left out on purpose: managing people, proofs, coding interviews, and facts about products for their own
sake.

## The cards

| Card | What you do | About |
| --- | --- | --- |
| Fork | Read a case, pick an option and your reason | 95 s |
| Shift | A new fact arrives: does an option now fit better, worse or the same? | 60 s |
| Ask | A vague design: pick the two questions you would ask first | 75 s |
| Price | You chose this: what did you give up? | 60 s |
| Compare | Two cases from different trades share one reason: which? | 70 s |
| Note | A fact meets a real system: what follows? | 50 s |
| Messy case | Demands conflict: choose, and say which cost you accept | 95 s |
| Defend | The AI pushes back on your choice, and you answer in a minute | 90 s |

With each answer you say how sure you are. The app then shows whether you know when you are right.

The times come from the words of each card, at 220 a minute, and some seconds to think. Adults read about
238 words a minute ([Brysbaert 2019](https://doi.org/10.1016/j.jml.2019.104047)), and people reading a
second language somewhat fewer. The seconds to think are our own guess: no learner was timed.

## The schedule

**When a decision comes back.** After 1, 4, 16, 45 and then every 120 days; a concept note after 1, 7, 35
and then every 150. A right answer goes one step up. A partly right one waits the same time again. A wrong
one starts over, and comes once more the same day.

**Why these steps.** With shorter ones a decision came back 15 to 18 times in the course, mostly with cases
already seen, and one day in three was for reviews only. With these it is about nine times. New examples
help more than the same question again ([Butler et al.
2017](https://scholars.duke.edu/publication/1292911)), and for a test a year away the best gap was three to
five weeks ([Cepeda et al. 2008](https://digitalcommons.usf.edu/psy_facpub/1766/)). By a rough model they
cost about five points of recall at the end, and make the course some 70 days shorter.

**A day** has at most 20 minutes, by the app's own estimate: the episode or an AI session, new cards for at
most 4 minutes, a messy case, and reviews in the time that is left. Messy cases and Defends are slow, so
there are at most three of them. If more than 15 minutes of reviews wait, the day is for them alone, but
never two such days running. A break makes no day longer.

**The whole course.** The table shows made-up learners who miss one day in six (`./tradeoff days`):

| Cards right | Days of learning | Time |
| --- | --- | --- |
| 9 of 10 | about 185 | seven to eight months |
| 4 of 5 | about 195 | about eight months |
| 3 of 5 | about 300 | about a year, with two days in five for reviews only |

**After the course** there are at most 10 minutes of reviews a day, and once a month an AI session.

## The AI sessions

Some skills can't be checked by a fixed answer. For those there are 44 sessions with an AI:

| Session | What happens |
| --- | --- |
| Boss fight | A confident engineer presents a design with hidden flaws. You ask until you find them |
| Your design | You sketch on paper, and the AI reviews a photo of it |
| Teach-back | You explain a decision aloud, and hear what was missing |
| Challenge drill | Three short pitches: 90 seconds each for your best question |
| Field mission | You ask a question at work and look at the answer together with the AI |
| Mock review | A whole review on a new problem, about 30 minutes: at the start and at three points of the course |

**There is no server and no key.** The app copies a complete prompt and opens your own chat app, Claude or
ChatGPT. At the end the chat prints a short code, such as `TR1-S07-4.3.2.4-W12.19-K4`: the session, a score
for each line of its guide, the decisions that were weak, and a check digit. You paste it into the app, and
the weak decisions come back as reviews the next day. If the code gets lost, you enter the scores by hand.

- **The code goes by paste,** not by a link. ChatGPT often makes such links unclickable, and on a phone they
  open in a browser that doesn't have your progress.
- **Nothing depends on one vendor.** The prompt holds everything, in at most 6,000 characters, and it is
  always on the clipboard in case a pre-filled link stops working. Of these links only the one into Claude's
  desktop app is
  [official](https://support.claude.com/en/articles/14729294-open-claude-desktop-with-a-link); the others
  worked on a laptop in December 2026.
- **The AI is told to hold its ground,** and to grade in a separate step, with your own words as evidence.
  You could still talk it into a better score. So scores are coaching notes, not measurements.
- **Never paste documents of your employer,** and look up its rules on AI tools.

Any session can be put off, and the course goes on. After nearly every card you can also ask your chat app
why the answer is what it is.

## Does it work?

The app shows you what it can know, and says when it is too early to tell:

- **Memory:** how many reviews you get right. The goal is 85%.
- **Judgment or memory:** cases you have seen against cases you have not, on the same decisions. If those
  you have seen go much better, you remember answers.
- **How sure you are:** whether your surest answers are right more often.
- **The first and the final test** ask the same 20 questions. (If you want to take them without knowing how
  they work, skip the rest of this point.) Half of them are on decisions that the course leaves out until
  the final test is over. Meeting a question twice lifts a score by itself ([Hausknecht et al.
  2007](https://ecommons.cornell.edu/handle/1813/76037)), but it does so on both halves. Only the difference
  between them can be the course's, and with so few questions the app calls it a hint, not a proof.

No figures of any learner are collected, so nobody knows yet how well the course works for others.

## How the content is kept right

- **Every claim has a source you can open:** a paper, official documentation, a law, or a public report of
  an outage. An essay or a book alone is not enough.
- **Three AI runs answer each card without the key.** Where they disagree, the card is taught as contested.
- **No card may give its answer away.** A program looks for the answer's name, and a reader who knows the
  answer looks for it in other words.
- **Fast-moving topics** carry the day they were last checked, and must be checked again within six months.
- **A program checks everything** before it goes online: the links between the items, the sources, the
  wording. See [the content's own page](../content/README.md).

The course was written with AI, and no human expert reviewed it before it went online. An AI that writes and
an AI that checks can share a blind spot. So learners' reports matter: they come in from the app
([how](feedback.md)), and a fix is online with the next version.

## Privacy

There are no accounts, no cookies and no statistics. Answers stay in the browser; an export makes a file to
keep or to take to another device. An AI session runs in your own chat app, under its terms. The app itself
sends only what you write with “Give feedback” or “Report a problem”, after you press Send, and that is
public.
