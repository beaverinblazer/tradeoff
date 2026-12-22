# Tradeoff

Learn system design the way it is practised: as trade-offs. Not what Kafka is, but when and why
you would choose it over something else, and the questions to ask when someone else proposes it.

A static web app, 15–20 minutes a day: decision cards on a spaced-repetition schedule, a story
about a company that grows from one server to millions of users, and AI sessions (boss fights,
design reviews, teach-backs) that run in the chat app you already have: Claude or ChatGPT.
No account, no API key; your progress stays in your browser.

Planned home: <https://tradeoffapp.pages.dev>. Status: the app runs a whole day (reviews, messy
case, episode, new decisions), has a page for each decision and a progress screen, and keeps and
backs up progress; the content and the other features follow. The live site is the
[device test](docs/proofs/README.md#device-test) at `/device-test/`.

- What it is and how it gets built: [`docs/product.md`](docs/product.md)
- Tests run before building: [`docs/proofs/`](docs/proofs/README.md)
- How work is done: [`CLAUDE.md`](CLAUDE.md)

## Set up

```bash
brew install mise
```

mise must be 2026.12.2 or newer (`brew upgrade mise`). An older Homebrew build can't reach
sigstore, so the first pnpm install fails its attestation check. Don't turn verification off.

```bash
./tradeoff setup
```

`./tradeoff` alone lists the tasks. The ones you will use:

| Task | What it does |
| --- | --- |
| `dev` | The dev server with reload, at <http://localhost:5173> |
| `build`, `preview` | Builds the app into `app/dist`; serves the build |
| `format` | Rewrites files in Prettier's format |
| `lint`, `types`, `test` | ESLint and Prettier's check (no `any`); TypeScript; the app's, the tools' and the content check's tests |
| `check:content` | Refuses content that must not ship, with the file and the reason ([`content/README.md`](content/README.md)) |
| `check` | Everything: lint, types, tests, HTML validation, the content check, a build with its site check and a secrets scan, the independent parts at the same time (about 5 seconds) |
| `exec <command>` | A one-off command with the pinned tools: `./tradeoff exec pnpm why preact` |
| `wrangler`, `deploy` | Cloudflare's tool; publishing (below) |

The app is `app/`, a pnpm workspace package: Preact, TypeScript (strict), Vite and Zod. Its
screens are in `app/src/`, its design tokens (light and dark) in `app/src/tokens.css`, and the
scheduler, pure functions with no screen or storage, in `app/src/schedule/`. Everything in
`app/public/` is copied into the build as it is.

`app/src/progress/` keeps the learner's progress: the scheduler's log, in the browser's IndexedDB,
with its export, import and messages. A screen reads it with `useProgress(store)`, plans a day only
when `ready` is true, and records with `store.record(recordAnswer(emptyHistory(), answer, now))`.
Entries are only ever added; nothing changes or deletes one. With `./tradeoff dev` running,
<http://localhost:5173/preview/progress.html> has buttons that record made-up answers, damage an
entry or pretend a newer version saved the log.

`app/src/diagram/` draws a diagram from its content at a step. With `./tradeoff dev` running,
<http://localhost:5173/preview/diagram.html> shows made-up ones to try; `app/preview/` is not in the
build.

`app/src/cards/` is one component, `Card`, for all seven kinds of card. What a card asks
(`question.ts`), how it is graded (`grade.ts`) and what it says after the answer (`feedback.ts`) are
pure functions. Made-up cards to answer: <http://localhost:5173/preview/cards.html>, or one of them
with its id, as in `cards.html#fixture-ask`. Under `Card` is `Asked`, the question with its keys,
focus and feedback; an episode's exercise and its ladder steps are asked through it too.

`app/src/episode/` is the episode screen. `parts.ts` has its parts, questions and grading as pure
functions; `place.ts` keeps where the learner is in it, in local storage, apart from the log.

`app/src/day/` is Today (`#/today`) and the running day (`#/day`). `day.ts` says, as a pure function,
what the day holds, how far it is and what comes next; it is worked out again from the log after each
answer, so nothing about the day itself is saved. `answered.ts` keeps the card whose answer is still on
the screen, in local storage, for a reload. With `./tradeoff dev` running,
<http://localhost:5173/preview/day.html> is the app on the made-up course, with buttons for the next
day, a month later and a fresh start.

`app/src/sessions/` has the AI sessions: the prompt (`prompt.ts`), the result code (`code.ts`), Defend and
Ask why, and their screens: `#/session/7`, `#/sessions` and `#/defend`. `planDay` says which session is
due, in `plan.session`, and the running day leads to its address; the session leads back to `#/day`. The
day gives `Card` its `AfterCard`, with Defend and Ask why, as `more`. What this browser remembers apart
from the log (the chat app, what was put off, a Defend that waits for its result) is in `memo.ts`. To try
them with a made-up course:
<http://localhost:5173/preview/sessions.html>.

`app/src/decisions/` is the list of decisions and the page of each, `app/src/growth/` the progress
screen. Both take the course, the log and the day. What may be seen is decided in `standing.ts`. A
made-up course of the real size, with learners at four points of it:
<http://localhost:5173/preview/course.html#/decisions/1>, and `#/decisions` or `#/progress`.

The course is data in `content/`, with its Zod schemas: a second workspace package, which the app
imports as `@tradeoff/content/schema`. [`content/README.md`](content/README.md) says how to write it.

`app/src/content/` is the one place the app gets the course from. `loadContent()` fetches it in a
chunk of its own, after the shell is drawn, and reads every item with its schema. `App` hands the
promise to each screen; one that needs the course goes inside a `CourseGate`, which says so while it
loads, when `content/` is still empty and when loading failed. What it gives, a `Content`, is also
the scheduler's content and the cards' `library`. `fixture.ts` there is a small made-up course that
passes the content check, for tests and preview pages; the site check refuses a build with any made-up
text in it.

## Deploying

The site is the Cloudflare Pages project `tradeoffapp` (direct upload, not connected to GitHub).
Put the deploy token and account id in the clone's gitignored `.env`, never in a worktree or a
commit:

```
CLOUDFLARE_API_TOKEN=...
CLOUDFLARE_ACCOUNT_ID=...
```

To see what would be sent (the commit and the files), with no token and nothing sent:

```bash
./tradeoff deploy --dry-run
```

Then, on the owner's word, from the clone:

```bash
./tradeoff deploy
```

It runs `./tradeoff check`, builds the checked-out `main` for itself (never an older build), writes
the commit into the build as `version.txt`, checks the build and publishes `app/dist` as the `main`
branch. It then asks `https://tradeoffapp.pages.dev/version.txt`, up to ten times, until it serves
that commit, and fails if it never does: the upload has happened by then, so look at the site.

It sends nothing from another branch, with an uncommitted change, when `main` differs from `main` on
`origin`, when the checks, the build or its check fail, or without the `.env`. It looks at the
checkout again just before the upload, so a change made while it was checking and building stops it
too. A dry run holds the same rules, but needs no `.env`. Every worktree of the clone reads the same `.env`.
