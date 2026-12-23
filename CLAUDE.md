# Tradeoff: how to work here

Tradeoff is a public, static web app that teaches system design trade-off judgment: when and why to choose
one design over another. It is for senior engineers and hands-on leads who want to lead design decisions; it
teaches the technical side only. It is online at <https://tradeoff.beaverinblazer.site>, and this repository
is public. So everything ships finished: content, tests, docs.

## Where things are
- `README.md`: for visitors, what it is and how to run it. `docs/how-it-works.md`: the method, the schedule
  and its reasons, the AI sessions, the areas the course covers, how the content is kept right.
- `docs/development.md`: every folder of the code, the commands, and the rules that hold in more than one
  place. `docs/releasing.md`: deploying, undoing, offline use and updates; read it before changing
  `app/worker/` or `app/src/offline/`. `docs/feedback.md`: learners' messages, and what to do about personal
  data and spam in them.
- `content/`: the course as data (JSON) and its Zod schemas; `content/README.md` says how to write it, has
  the company's numbers over time, which every episode must fit, the domains scenarios are set in, and what
  nothing may teach before the last unit. `tools/content/`: the content check and its rules; `tools/blind/`:
  the sheets and reports of the blind runs (`./tradeoff blind`).
- `app/`: the web app (Preact, TypeScript, Vite), with its service worker in `app/worker/`; `app/preview/`
  shows made-up examples in the dev server, not built. `app/src/progress/` saves, exports and imports the
  learner's log, and only ever adds to it. `tools/`: the deploy script, the site check, the replay of an
  update and their tests. `mise.toml` and `./tradeoff`: every command.

## Hard rules
- No server, no database, no accounts, no API keys. The site is static on Cloudflare Pages (the
  direct-upload project `tradeoffapp`, not connected to GitHub). Progress lives in the learner's browser
  only.
- The one secret is the Cloudflare deploy token, in the clone's gitignored `.env`: never committed, never
  printed, never in logs.
- AI sessions run in the learner's own chat app (Claude or ChatGPT). The app copies a
  self-contained prompt and opens the chat; the result comes back as a short result code pasted
  into the app. Nothing depends on one vendor or on custom assistants.
- No personal data in the repository, in content or in logs: no learner progress, no names.
- Content is data validated by the content check. Nothing ships that fails it.
- An id that is online (`tools/content/live-ids.json`) stays, and stays what it was: learners' progress names it.
- Once tooling exists, every command runs through mise: `./tradeoff <task>`, or
  `./tradeoff exec <command>` for a one-off. A script worth running twice becomes a task.

## Content rules
- The course is complete system design, not only data: every area in `docs/how-it-works.md`, AI features and
  agents included. A topic is a decision or a concept note with practice, never left out.
- Learner-facing text never names a job title as its audience: no "manager" or "EM".
- The coordinator and a reviewer judge whether the topics are right and complete; the owner is
  the learner, and is asked only what a learner can judge (clear, enjoyable, right length).
- Fast-moving content (AI above all) teaches the lasting choice, carries the date it was last
  checked, and is checked again after six months.
- The unit of learning is a decision, not a concept. Facts appear only as far as a decision needs
  them.
- Every claim rests on a source that can be opened: a paper, official documentation or a public
  postmortem. DDIA (2nd edition) is cited by chapter as a reading pointer, never copied, and no
  claim rests on it alone. Every link is opened before it ships.
- Answer keys come from three independent runs. Where they disagree, the item is taught as
  contested, not as one right answer.
- Every scenario passes the give-away check: no wording that names or points straight at its
  answer (for example "already runs Redis" when the answer is a Redis cache).
- "It depends" is written as its conditions. Numbers are marked approximate, with the year.

## Issues
- Work is tracked as GitHub issues in this repository. Epics are issues labelled `epic`, with their
  work as sub-issues. Milestones are the plan's phases.
- Each issue's body starts with **Current state**: what is done, what is next, open questions. At
  the end of every step, rewrite it and add a comment saying what was done and why.
- An open issue is agreed and buildable; closed means joined. An agreement made in a conversation
  goes onto its issue before it is built.
- The issues are on project board 5 (`gh project item-list 5 --owner beaverinblazer`). Its Status says
  where each issue is: the builder moves its issue to In Progress when it starts; closing it after
  it joins `main` makes it Done.
- Docs say how things are now; a change updates the docs it touches in the same commit.

## Sessions
- **Coordinator**: starts one builder per issue and one reviewer per builder, each with the
  cheapest model and effort that keeps the quality; checks every report against the branch and
  the issue. It stays small: sessions send it a few lines and a pointer to their issue comment.
- **Builder**: builds its issue on its own branch (`issue-<n>-<slug>`, cut from `main`) in its own
  worktree, with tests and docs; keeps Current state; asks its reviewer when the issue's
  agreements are checked one by one and `./tradeoff check` passes.
- **Reviewer**: gets the issue's agreements and the diff, not the history. At most two rounds;
  anything still disputed goes to the owner. Agreed means a commit with the checks passing.
- **Research**: a question that needs reading outside the repository (a vendor's page, a paper)
  goes to a research session or subagent with a narrow brief, and comes back as a conclusion with
  its links.
- **Joining**: after the reviewer agrees, the builder merges `main` into its branch, runs
  `./tradeoff check`, pushes onto `main` (`git push origin HEAD:main`; a rejected push means merge
  again; never force), comments and closes the issue. No pull requests unless the owner asks.
- **Deploying**: the site changes only when the coordinator runs `./tradeoff deploy` in the clone, on the
  owner's word, after `./tradeoff live-ids` and a commit of its list. A bad release is undone by reverting
  it on `main` and deploying again, never by a rollback in Cloudflare (`docs/releasing.md`, "Undoing a bad
  release").
- **Cleaning up**: once an issue is on `main`, the coordinator archives its sessions and deletes
  their merged branches, after checking that nothing in them is uncommitted or missing from `main`.
- Commits: small, Conventional Commits (`feat:`, `fix:`, `content:`, `docs:`) with the issue
  number.
- A session writes only in its own worktree and stops only processes it started.

## Code
- Preact and TypeScript strict, no `any`; Zod at every boundary (content files, stored progress,
  imported files, result codes). Small pure functions; side effects at the edges.
- Few dependencies, each well maintained and doing real work. Plain CSS with design tokens.
- Every rule is held by a test that fails without it, its name saying the rule.
- Code comments say what and, where not obvious, why, in one line. No issue numbers or doc links
  in code.
- Desk first, phone usable: touch targets 44px, readable at 360px wide, keyboard shortcuts on desk.

## Working with the owner
- Explanations are short and plain, gist first.
- A question ("can we…? what do you think?") is not a go: answer, propose, wait for a plain yes.
- Think critically: say what's right in an idea, then disagree where it's wrong. Check a claim
  about a library or service on its own page before offering it.

## Done
Typed; lint, types and tests pass (`./tradeoff check`); new logic tested; content passes the
content check; the docs it touches updated; the issue's agreements checked one by one.
