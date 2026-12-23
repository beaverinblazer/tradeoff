# The code

For anyone who wants to change the app. To run it, see the
[README](../README.md#run-it-on-your-own-computer).

Most files begin with a comment on what they do, and comments further down say why where it isn't obvious.
Each rule has a test whose name says it. So this page has only what you need to find your way, and what
holds in more than one place.

## Commands

Everything runs through `./tradeoff <task>`, with the tools in the versions that `mise.toml` fixes.

| Task | What it does |
| --- | --- |
| `setup` | Gets the tools and the packages |
| `dev` | The dev server with reload, at <http://localhost:5173> |
| `build`, `preview` | Builds the app into `app/dist`; serves the build |
| `format` | Rewrites files in Prettier's format |
| `lint`, `types`, `test` | ESLint and Prettier's check; TypeScript; all unit tests |
| `check:content` | Refuses content that must not ship, with the file and the reason |
| `check` | Everything: the above, HTML validation, a build with its check, and a search for secrets. Run it before each commit |
| `blind` | Sheets for the AI runs that answer the cards ([the content](../content/README.md)) |
| `days` | Runs the whole course for a made-up learner, about a minute: how long the days are, how many reviews wait. `./tradeoff days 0.6 0.3` is one who gets 60% right and misses 30% of the days. Run it after a change to the schedule or to many cards |
| `replay` | Plays an update from the live version to your commit in Chrome ([releasing](releasing.md)) |
| `exec <command>` | One command with the pinned tools: `./tradeoff exec pnpm why preact` |
| `live-ids`, `deploy`, `wrangler` | Publishing ([releasing](releasing.md)) |

The tools and downloads go into the clone's git folder, not into your system.

## Where things are

| Folder | What is in it |
| --- | --- |
| `content/` | The course as JSON, and its format in `content/schema/`: a package of its own, `@tradeoff/content/schema` |
| `app/src/routes.ts`, `app/src/home.ts` | Every address and its title; where the app lives |
| `app/src/content/` | The one place the app gets the course from, in three files ([why](releasing.md#being-found)) |
| `app/src/schedule/` | What comes back when. Every number is in `rules.ts` |
| `app/src/progress/` | The learner's log: saving, export, import, the reminder to export, the privacy page |
| `app/src/day/` | Today, and the day as it runs |
| `app/src/episode/` | The episode screen |
| `app/src/cards/` | One component for all seven kinds of card, with grading and reading times |
| `app/src/diagram/` | Draws a diagram from its content |
| `app/src/sessions/` | The AI sessions: the prompt, the result code, Defend and Ask why |
| `app/src/measuring/` | The first and the final test |
| `app/src/decisions/`, `app/src/growth/` | The decisions and their pages; the progress screen |
| `app/src/feedback/` | Feedback and the coffee link, with their settings in `setting.ts` ([feedback](feedback.md)) |
| `app/src/help/` | Help, and “How Tradeoff works” |
| `app/src/look/`, `app/src/tokens.css` | Icons and shared parts; colours and sizes |
| `app/src/offline/`, `app/worker/` | Updates and the service worker ([releasing](releasing.md)) |
| `app/preview/` | Pages for trying things out, in the dev server only |
| `app/public/` | Copied into the build as it is |
| `tools/` | The checks, the deploy and the scripts behind the tasks, with their tests |

## Pages to try things on

With `./tradeoff dev` running. All of them use a made-up course or made-up learners, and send no real
message.

| Page | What it shows |
| --- | --- |
| [preview/day.html](http://localhost:5173/preview/day.html) | The app, with buttons for the next day, a month later, a fresh start and the end of the course |
| [preview/cards.html](http://localhost:5173/preview/cards.html) | Every kind of card; `cards.html#fixture-ask` shows one |
| [preview/diagram.html](http://localhost:5173/preview/diagram.html) | Diagrams, step by step |
| [preview/sessions.html](http://localhost:5173/preview/sessions.html) | The AI sessions |
| [preview/course.html](http://localhost:5173/preview/course.html#/decisions) | A course of the real size, with learners at five points of it |
| [preview/progress.html](http://localhost:5173/preview/progress.html) | Saving: record answers, damage an entry, or pretend that a newer version saved the log |
| [preview/feedback.html](http://localhost:5173/preview/feedback.html) | The feedback form, with each answer the service can give |

## The log

The learner's progress is a log of what they did, in the browser's IndexedDB. Everything else is worked out
from it.

- **Entries are only added.** Nothing changes or deletes one, so two open tabs can't overwrite each other.
  What can't be read is counted, told and exported as it is, and the rest works. A log that a newer version
  saved is not written to.
- **Nothing about the schedule or the day is saved.** Both are worked out again after each answer. When a
  rule or the course changes, the log stays, and the next days follow from it.
- **Small things stand apart,** in local storage, and are not in the export: the place in an episode, the
  chat app, what was put off, the card still on the screen after a reload. The app has to get along without
  them.
- **A change to an entry's shape** raises `VERSION` in `app/src/progress/log.ts`, and gets a test that a log
  of the version before still opens (`app/src/progress/released.test.tsx`). An older app can't open a newer
  log.
- **Export** gives a JSON file with nothing that names the learner. **Import** joins two logs, with equal
  entries once.
- **Whatever the app newly saves or sends** goes onto the privacy page (`app/src/progress/Privacy.tsx`) in
  the same commit.

A screen reads the log with `useProgress(store)`, plans a day only when `ready` is true, and records with
`store.record(recordAnswer(emptyHistory(), answer, now))`.

## The course grows under its learners

New episodes may come online while people are in the middle, also before the place they are at.

- Today leads to the first episode that is not done. “After the course” means that every episode online is
  done.
- A decision in practice stays where it stood, also when it gains an episode. One not yet practised waits
  for all of its episodes.
- An AI session waits until its decisions are done. Those that joined behind the learner come one a week at
  most.
- What is online keeps its id and what it stands for, since logs name it. `tools/content/live-ids.json`
  lists all ids, and the content check compares.

## Screens

- **A new screen** gets its address and title in `app/src/routes.ts`, its tab in `tabOf`, and a line in
  `IS_BUSY` (`app/src/offline/updates.ts`): may an update interrupt it? One that finds nothing at its
  address says so with `useMissing` (`app/src/title.ts`).
- **A screen that needs the course** goes inside a `CourseGate`, which handles loading and failure.
- **One main thing on each screen.** Four tabs lead around. Where something runs, such as an episode or a
  test, there are no tabs: a cross, a bar and the time left stand at the top, and leaving loses nothing.
- **First the choice, then the answer.** After the last tap nothing can be changed. No card in a test says
  how it went.
- **Nothing is told early.** A decision has only its name until its ladder is done, and the last unit is not
  named at all before the final test. `app/src/decisions/standing.ts` decides it.
- **No pressure.** A missed day is not named, a break of up to three days keeps the row of days, and the
  export reminder never stands in a lesson.
- **Figures come with a sentence** on what they mean, or that it is too early to say.
- **For everyone:** contrast of at least 4.5:1 for text and 3:1 for controls, in light and dark; a word
  beside each icon; touch targets of 44px; readable at 360px wide; keys on a laptop.
- **Nothing from other sites:** no fonts, icons or scripts. Colours and sizes come from
  `app/src/tokens.css`, and all icons are in `app/src/look/Icon.tsx`.
- **A first visit stays small.** The site check has a limit for what loads before the first screen; the
  course comes after it.

## Code

TypeScript is strict, with no `any`. What comes from outside (content, a saved log, an imported file, a
pasted code) is checked with Zod before it is used. Rules are small pure functions, and what touches the
browser stands at the edge. Few dependencies, each doing real work.
