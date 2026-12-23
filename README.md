# Tradeoff

**Learn system design as trade-offs, in 15 to 20 minutes a day: <https://tradeoff.beaverinblazer.site>**

Tradeoff teaches judgment, not definitions: not what Kafka is, but when and why you would choose it over
something else, what that choice costs, and which questions to ask when someone else proposes it. It is for
senior engineers and hands-on leads who want to lead design decisions.

It is free and needs no account. Your progress stays in your browser, and the app works offline once you
have opened it.

<p>
  <img src="docs/screenshots/today.webp" width="250" alt="The Today screen: about 17 minutes, with 4 reviews, a messy case, the next episode and 3 cards on a new decision.">
  <img src="docs/screenshots/card.webp" width="250" alt="A card: a team rents a log search for 3,400 euros a month. Build, rent or run open source yourself? You pick an option and your main reason.">
  <img src="docs/screenshots/progress.webp" width="250" alt="The Progress screen: 20 of 138 episodes done, 11 decisions open, 25 days learned, and a bar for each unit.">
</p>

## What a day looks like

- **Reviews.** Decisions you have met come back after longer and longer times, with a new case as long as
  there is one: a clinic, a ticket seller, a video site.
- **An episode.** One light story runs through the whole course: a food delivery company grows from one
  server to millions of customers. Each episode brings a problem and asks what you would do.
- **New cards** on the decision that the episode opened.
- **About once a week, an AI session** takes the episode's place: you question a confident engineer's
  design, or explain a decision aloud. It runs in your own chat app, Claude or ChatGPT. Everything else
  needs no AI.

There are 138 episodes and more than 80 decisions, from APIs, caching and databases to security, running
software, AI features and agents. If you learn on most days, that takes eight to ten months. The basics come
first and are useful on their own.

## Something is wrong, or missing?

Under every card you have answered, and on every decision's page, is “Report a problem”; “Give feedback” is
on Help. Both need no account, and make a public issue here. You can also [open an
issue](https://github.com/beaverinblazer/tradeoff/issues) yourself.

## Run it on your own computer

You need git and [mise](https://mise.jdx.dev), which fetches the right Node and pnpm. On a Mac with
Homebrew:

```bash
brew install mise
git clone https://github.com/beaverinblazer/tradeoff.git
cd tradeoff
./tradeoff setup
./tradeoff dev
```

Then open <http://localhost:5173>. A message sent with “Give feedback” there is a real one, and public.

mise must be 2026.12.2 or newer (`brew upgrade mise`). With an older one from Homebrew the first setup can
fail while it verifies pnpm; don't turn that check off.

`./tradeoff` alone lists every command. `./tradeoff check` runs all checks and tests.

## Read more

| Page | For whom |
| --- | --- |
| [How it works](docs/how-it-works.md) | You want to know the method, its reasons, and how the content is kept right |
| [The content](content/README.md) | You want to correct a card or write one |
| [The code](docs/development.md) | You want to change the app |
| [Releasing](docs/releasing.md) | You put a new version online |
| [Feedback](docs/feedback.md) | You look after the messages that learners send |

The app is a static site made with Preact and TypeScript. It has no server and no database.
[`CLAUDE.md`](CLAUDE.md) has the working rules for AI coding sessions in this repository.
