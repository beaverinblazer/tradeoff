# Releasing

For whoever puts a new version online, and for changes to offline use and updates.

Learners have the app on their devices, with months of progress. So an update may never lose any of it, and
a bad version must be easy to take back.

## Deploying

The site is the Cloudflare Pages project `tradeoffapp`. It gets its files by upload and is not connected to
GitHub. Learners use <https://tradeoff.beaverinblazer.site>. An upload lands at the project's own address at
Cloudflare, which answers with the same app. A browser keeps progress for each address apart, so point
people to the first one only.

The deploy token and the account id stand in the clone's `.env`, which git ignores. Never put them in a
commit or a worktree. Every worktree of the clone reads that one file.

```
CLOUDFLARE_API_TOKEN=...
CLOUDFLARE_ACCOUNT_ID=...
```

1. **Try the update.** This plays it in Chrome, see [below](#trying-an-update-first):

   ```bash
   ./tradeoff replay
   ```

2. **List the new ids.** From now on they stay, because learners' progress names them. Commit the list and
   push it to `main`:

   ```bash
   ./tradeoff live-ids
   ```

3. **Look at what would be sent.** Nothing is, and no token is needed:

   ```bash
   ./tradeoff deploy --dry-run
   ```

4. **Deploy:**

   ```bash
   ./tradeoff deploy
   ```

The deploy runs `./tradeoff check`, makes a new build of the checked-out `main`, writes the commit into it
as `version.txt`, checks the build and uploads it. Then it asks the project's own address for `version.txt`,
up to ten times, until that commit is there. If it never is, the deploy fails, but the upload has happened:
look at the site.

It sends nothing:

- from another branch, with an uncommitted change, or when `main` differs from `main` on GitHub;
- with an id that is not in the list;
- when a check or the build fails;
- without the `.env` (a dry run needs none).

It looks at the checkout again just before the upload, so a change made meanwhile stops it too.

## Undoing a bad release

1. **Revert the bad commit** on `main` (`git revert <commit>`), and deploy. That is an update like any
   other.
   - Content that was online can't be taken away again, since learners may have it in their progress. The
     content check refuses that: put the content right instead.
   - Leave `tools/content/live-ids.json` as it is, or the check has nothing to compare with.
   - If the page itself was broken, the first opening fetches the good version, and the second shows it.
2. **If the service worker itself does harm,** set `OFFLINE` to `false` in `app/worker/switch.ts` and
   deploy. The site then ships a worker that deletes the app's copies and removes itself, and the app works
   online only. Leave it so until everyone has been there once. Setting it back brings offline use back.

Neither touches anyone's progress. What not to do:

- **Never roll back in Cloudflare to a deployment without a service worker, and never ship a site without
  `sw.js`.** A browser keeps the worker it has when the new one is missing, so its learners would stay on
  the bad version for good. The site check refuses such a build.
- **Don't go back to before a raised `VERSION` of the log** (`app/src/progress/log.ts`). The older app can't
  open the newer log, and has no day for a learner until the site goes forward again. So a revert leaves
  that file and `app/src/schedule/history.ts` as they are, and takes back the rest.

## How an update reaches learners

After the first visit the app opens and runs with no network, and it can be installed. The build writes the
service worker from `app/worker/` as `sw.js`. Its first line names the version and lists the files, with a
hash of each.

- **Its name** is, for example, “412 · 23 December 2026”: how many commits led to it, and the day of the
  last one. The build takes both from git, so every deploy is a new version; without git, or with a shallow
  clone, it says “without a number”. Help and the updating screen show it, and it goes along with a
  learner's report. The hash, not the name, tells versions apart.
- **The worker answers** only for the files in its list and for `assets/`. Everything else goes to the site,
  as if there were no worker: `version.txt`, what is for [search engines](#being-found), or an address where
  nothing is.
- **A version is whole or not used.** It is downloaded beside the one in use, and each file is checked
  against its hash. The page is told by the version it names, since Cloudflare may add a line of its own to
  it. What did not change comes from the copy before it. A download that stops goes on the next time.
- **It takes over as soon as it is whole,** for every page opened after that. So no open tab and no broken
  page can hold it up.
- **When the app opens,** it looks for a new version. If one is on its way, a short updating screen covers
  the app, and the page loads again at the same address. After 10 seconds, or if the download fails, the old
  version goes on. The screen never comes over something the learner has begun: a click, a key or a word is
  enough.
- **While the app is open,** it looks every hour, when it is back online, and when it comes back to the
  front, though not more than once a minute. What it finds opens when the learner moves to another screen.
  It never interrupts a card, an episode or a test, the way between the day and a session, or something
  unsaved.
- **A version is tried once in a tab,** so nothing reloads for ever while a deploy spreads.
- **Progress is out of its reach.** Worker and update touch only the caches named `tradeoff-app-…`, one for
  each version, of which the last two stay, `tradeoff-used`, which says which was in use last, and one line
  in the tab's session storage. Tests hold that none of this code can reach the database or local storage.

An address where nothing is gets `app/public/404.html`, with the status 404. Without that file Pages would
answer with the app for every address.

## Trying an update first

`./tradeoff replay` builds the live version and your commit. A made-up learner in Chrome begins the first
test and the first episode with the old one. Then the new one takes its place, and the command says how it
opened, and fails if anything of theirs is gone. It takes about 20 seconds.

- Changes that are not committed are not in it.
- `./tradeoff replay <commit>` begins at another version.
- It looks for Chrome where a Mac has it; elsewhere set `CHROME`.

The dev server has no worker. To try one by hand, run `./tradeoff build` and `./tradeoff preview`. The
browser then keeps that build for `localhost:4173` until you clear its data for that site.

## Being found

`./tradeoff check` holds all of this on the built site (`tools/search.mjs`).

- **One home.** The page names <https://tradeoff.beaverinblazer.site> as its canonical address, also where
  Cloudflare's own address serves it, so the two don't compete. `app/src/home.ts` has it for the app. At
  the other address one line on Today says where the home is and how progress comes along. Nothing redirects,
  or progress kept there could no longer be exported.
- **One page.** The screens are behind a `#`, which search engines don't tell apart. So `sitemap.xml` lists
  one address. `robots.txt` lets every search engine in. Only `404.html` says `noindex`: its own address,
  `/404`, answers as if it were a page.
- **What they read.** Google runs the app and sees Today as on a first visit. Others read the page as it is
  served: a heading and a few sentences, in `app/index.html`. People see that text only with JavaScript off.
- **No file over 2 MB,** unpacked: [Google reads no
  more](https://developers.google.com/search/docs/crawling-indexing/googlebot), and a script that is cut off
  doesn't run. So the course comes in three files (`app/src/content/files.ts`). When one gets too long, the
  check says so: divide it again.
- **The picture of a shared link** is `app/public/share.png`, made from `app/preview/share.html`, which says
  how.

Registering is done once, by whoever owns the domain:

1. In [Google Search Console](https://search.google.com/search-console) add a property of the kind “Domain”:
   `beaverinblazer.site`. It covers every address under it.
2. Google shows a TXT record. Add it in Cloudflare, under the domain's DNS records, with the name `@`. Then
   press “Verify”, and leave the record there. It may take some hours, at times days.
3. Under “Sitemaps” add `https://tradeoff.beaverinblazer.site/sitemap.xml`.
4. Put `https://tradeoff.beaverinblazer.site/` into the field at the top, press “Test live URL” and look at
   the picture: it should show Today. Then press “Request indexing”.
5. In [Bing Webmaster Tools](https://www.bing.com/webmasters) choose to import from Google Search Console. It
   takes over the site and its sitemap.

Whether and when a search shows the app is up to them. It takes days at least.

## The icons

The manifest and icons are in `app/public/`. The icon is `icons/icon.svg`, and the PNGs are made from it, on
a Mac in that folder with `sips -s format png -z 192 192 icon.svg --out icon-192.png`.
