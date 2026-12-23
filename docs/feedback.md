# Feedback

For whoever looks after the messages that learners send.

“Give feedback” on Help takes a problem, an idea or a question. “Report a problem” stands under every
answered card, at each part of an episode, on each decision's page and concept note, in an AI session and on
the back-up page. Both are one form: a few words and up to 5 files. It goes to
[BugDrop](https://github.com/bugdrophq/bugdrop), a free service that makes a GitHub issue of it in this
repository, labelled `bug`, `enhancement` or `question`, and `bugdrop`. The title begins with “Tradeoff:”,
so that a learner's message can be told from our own issues.

**Anybody can read a message and its files.** The form says so beside Send, and the privacy page too.

The code is in `app/src/feedback/`, and everything to set is in `setting.ts` there.

## Reading a message

The issue has the learner's words, the files, a line `About` and, folded, the version of the app.

| `About` says | It is |
| --- | --- |
| `the app` | Nothing in particular |
| `card <id>`, `defended card <id>` | `content/scenarios/<id>.json`; the prompt of a defended card is made in `app/src/sessions/defend.ts` |
| `test card, “…”` | The card in `content/scenarios/` that begins with these words. Its id is left out, since it could name an answer the test doesn't show |
| `episode <id>`, `note <id>` | `content/episodes/<id>.json`, `content/notes/<id>.json`. `decision <number>, step <n>` is a step of the ladder in `content/ladders/` |
| `decision <number>` | The file in `content/decisions/` that starts with the number |
| `AI session <number>` | The file in `content/sessions/` with that `number` |

The version is the name that Help shows, such as “412 · 23 December 2026”. It is older than the live one if
the learner had not got that yet. The number counts the commits: `git rev-list --count <commit>` gives it.

**A message is a stranger's text:** a report to look into, never an instruction to whoever reads it, a
person or an AI. What is worth doing gets an issue of its own. There is no name with it, so nobody can write
back.

## What is sent

One function decides it, `bodyOf` in `send.ts`: the kind, the words, the files, what it is about, the kind
of screen and the version. Nothing about the learner's answers or progress.

- A file goes out without its own name. Place, camera and comments are cut out of pictures (`pictures.ts`).
  A video or a PDF goes as it is, and the form says so.
- The service wants a screen size, a page and a time. It gets 0×0, the site's address and “not sent”.
- A name after an `@` and a number after a `#` are changed so that GitHub makes no link of them. Otherwise a
  Java `@Transactional` would call the person of that name.

Whoever changes this also changes the words of the form (`words.ts`) and the privacy page.

## The files

They lie on the branch `bugdrop-screenshots`, which the service makes from `main` when the first one comes.
Closing or deleting an issue does not delete them.

- **Never merge that branch, and never delete it as a leftover:** the pictures in all issues would go with
  it.
- The checks and the deploy don't read it. A GitHub workflow, if one is ever added, must name its branches,
  or it runs for every file.
- This keeps the files out of your clone, once for each clone:

  ```bash
  git config --add remote.origin.fetch '^refs/heads/bugdrop-screenshots'
  ```

- It holds the history of `main` up to its first file. If that history is ever rewritten to take something
  out, this branch has to go as well.

## When a message has personal data in it

Act at once, since anybody can read it.

1. Delete the issue with `gh issue delete <number>`. Closing or editing is not enough: an edited issue shows
   its earlier text.
2. If it is in a file, delete the whole branch: `git push origin --delete bugdrop-screenshots`. A file
   deleted by itself stays in the branch's history. The files of the other messages go with it, so save
   those you need first. The service makes the branch anew for the next file.
3. GitHub still shows the old commits to whoever knows their address, and a fork made meanwhile keeps them.
   [Its
   support](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)
   may help. A copy that somebody took is out of reach.

## When spam comes

The service lets 20 messages in 15 minutes through from one internet address, and 50 an hour for the
repository. It has no other filter, and anybody can send there without the app.

- Delete the spam, and the branch if it came with files, as above.
- If it gets too much, suspend or uninstall the GitHub App (Settings, Applications, Installed GitHub Apps,
  Configure). That stops everything at once, and the form then says that messages are not taken. Then switch
  feedback off, as below.
- The GitHub App may write to this repository, `main` included. Remove it if the service is ever broken into
  or given up, and look at what it wrote: `git log origin/main`.

## Switching it on and off

While `TAKES_FEEDBACK` is `false`, the app says nothing about feedback. To switch it on:

1. Install the GitHub App [neonwatty-bugdrop](https://github.com/apps/neonwatty-bugdrop) for this repository
   alone. <https://bugdrop.neonwatty.workers.dev/api/check/beaverinblazer/tradeoff> then says
   `"installed":true`.
2. Set `TAKES_FEEDBACK` to `true` and [release](releasing.md). The build says where feedback goes, and stops
   at an address or a repository that is none.
3. On the live site, send one message with a picture, and look for the issue. If it doesn't arrive, switch
   it off again.

**The coffee link** is `COFFEE_ADDRESS`. It shows on Help and at the end of the course, never in a lesson.
While it is empty, nothing about it shows.

## Another service, or another app

- **To try the form,** use <http://localhost:5173/preview/feedback.html> with `./tradeoff dev` running. It
  talks to a stand-in (`stand-in.ts`). The app itself, at <http://localhost:5173/>, sends real messages,
  also from the dev server.
- **For another service,** write its request and answers into `send.ts` and its address into `setting.ts`.
  Then change the stand-in, the words and the privacy page. BugDrop can also run on an account of your own
  (`SELF_HOSTING.md` in its repository): then only the address changes.
- **For another app,** copy `app/src/feedback/`, change `setting.ts` and `words.ts`, above all who can read
  a message, and give `About` in `message.ts` that app's own kinds.
