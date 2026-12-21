# Tradeoff

Learn system design the way it is practised: as trade-offs. Not what Kafka is, but when and why
you would choose it over something else, and the questions to ask when someone else proposes it.

A static web app, 15–20 minutes a day: decision cards on a spaced-repetition schedule, a story
about a company that grows from one server to millions of users, and AI sessions (boss fights,
design reviews, teach-backs) that run in the chat app you already have: Claude, ChatGPT or Gemini.
No account, no API key; your progress stays in your browser.

Planned home: <https://tradeoffapp.pages.dev>. Status: proof tests; the app is not built yet. The one
thing to deploy is the [device test](docs/proofs/README.md#device-test).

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

`./tradeoff` alone lists the tasks. `./tradeoff check` runs every check: HTML validation, the unit
tests and a secrets scan.

## Deploying

The site is the Cloudflare Pages project `tradeoffapp` (direct upload, not connected to GitHub).
Put the deploy token and account id in the clone's gitignored `.env`, never in a worktree or a
commit:

```
CLOUDFLARE_API_TOKEN=...
CLOUDFLARE_ACCOUNT_ID=...
```

Then, on the owner's word, from the clone:

```bash
./tradeoff deploy
```

It runs the checks and publishes `app/public` as the `main` branch, and refuses any other branch or
an uncommitted change. Every worktree of the clone
reads the same `.env`.
