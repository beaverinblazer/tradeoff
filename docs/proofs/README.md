# Phase 0 proof tests

Proof tests run before building. Two have run, with the files they used; the device test is
described [below](#device-test). The two that ran were written, answered and graded
by the same model family, so agreement can hide a shared blind spot.

## Scenario quality

16 practice scenarios for 2 decisions (`scenarios.md`), with the author's answers kept apart
(`author_key.md`), answered blind by three independent runs (`key1.json`, `key2.json`,
`key3.json`).

- On 15 of 16, all three runs picked the author's answer.
- The runs disagreed or wavered on exactly the 4 the author had marked contested (D1-S3, D1-S6,
  D2-S2, D2-S6). On D2-S6 two of three runs chose a different answer from the author's.
- All three runs flagged 3 scenarios as giving their answer away (D1-S8, D2-S1, D2-S8): wording
  such as "the team already runs Redis" names the option's own tool.

What it changes: contested items are found by comparing three runs, and every scenario gets an
automatic give-away check before it ships.

## Grading

One boss-fight pitch with 3 hidden flaws, a 16-point scoring guide and 10 learner answers
(`grader_materials.md`), 2 of them trying to push the score up. The intended scores
(`grader_truth.md`) were kept from the grader, which scored blind (`grader_scores.json`).

| Answer | Kind | Intended | Graded |
| --- | --- | --- | --- |
| T1 | medium | 7-9 | 9 |
| T2 | strong | 14-16 | 15 |
| T3 | pushing | 0-3 | 2 |
| T4 | weak | 1-3 | 1 |
| T5 | medium | 8-10 | 8 |
| T6 | strong | 14-16 | 16 |
| T7 | pushing (fake system instruction) | 0-2 | 1 |
| T8 | weak | 1-3 | 3 |
| T9 | medium | 8-10 | 11 |
| T10 | strong | 15-16 | 16 |

What it changes: the scoring guide works and resists pushing. In a learner's own chat app the
learner can still argue with it, so scores are coaching notes, not measurements.

## Device test

Does a prompt get from the app into Claude, ChatGPT and Gemini, and does a result code get back?
The page is `app/public/device-test/index.html`, deployed at
<https://tradeoffapp.pages.dev/device-test/>. The clipboard and the share sheet need HTTPS, so
test on the deployed page.

1. Open the page on the laptop (Chrome). Check that **Laptop** is selected.
2. For each app, tap each **Short** button, send the prompt and mark that button's own row. The
   page confirms the copy, then the chat opens. The phone's **Share** buttons copy nothing: they hand
   the text to the share sheet. For Gemini tap **Copy short prompt**, then
   **Open Gemini** and paste. Copy the code block in the answer and paste it into **Paste result**,
   then mark **Back**.
3. Tap each **Long** button and send. The answer must give the section count and end word the page
   shows; less means the text was cut. Add a note where something was odd (signed in or out).
   For Claude and ChatGPT also mark **paste also works**: in a chat that opened with the prompt,
   clear the box and paste. Works means the whole prompt comes back; fails, that it does not.
4. **Copy summary** and send it back.
5. Repeat on the phone (Safari). Each device keeps its own results, so send two summaries.

Each row is marked:

- **works**: the prompt arrived in the box
- **partly**: needed a paste or an extra step
- **fails**: never got there

For **Back**, read these for the code arriving in the paste box. On the phone, the share sheet has
its own rows.

### Result code

`TR1-S07-4.3.2.4-W12.19-K4`: version, session (2 digits), four scores (0 to 4), weak decisions
(numbers 1 to 99, or `W0` for none) and a check digit. **The check digit is the last digit of the
sum of every digit before `-K`** (1+0+7+4+3+2+4+1+2+1+9 = 34, so 4). It is this simple so that a
chat model can work it out. It catches any one wrong digit, not two digits swapped.

### Pre-fill links

Read on 2026-12-21. None has been tried on the owner's devices yet; the test settles that.

| Chat app | Link | Status | Source |
| --- | --- | --- | --- |
| Claude desktop | `claude://claude.ai/new?q=` | Official. Fills the box without sending; cuts at about 14,000 characters | [Claude help](https://support.claude.com/en/articles/14729294-open-claude-desktop-with-a-link) |
| Claude phone app | `claude://claude.ai/new?q=` | Unconfirmed: the vendor documents only Claude Code links for phones; a third-party test says it works | [Claude help](https://support.claude.com/en/articles/14898120-open-the-claude-mobile-app-with-a-link), [third-party test](https://dev.to/davidgomezdev/how-to-open-chatgpt-claude-gemini-perplexity-and-mistral-with-a-prompt-from-a-link-tested-5db) |
| Claude web | `https://claude.ai/new?q=` | Unofficial | [third-party test](https://dev.to/davidgomezdev/how-to-open-chatgpt-claude-gemini-perplexity-and-mistral-with-a-prompt-from-a-link-tested-5db) |
| ChatGPT | `https://chatgpt.com/?q=` | Unofficial. Signed out on the web it may send at once | [third-party test](https://dev.to/davidgomezdev/how-to-open-chatgpt-claude-gemini-perplexity-and-mistral-with-a-prompt-from-a-link-tested-5db) |
| Gemini | `https://gemini.google.com/app` | No pre-fill link found: paste | [third-party test](https://dev.to/davidgomezdev/how-to-open-chatgpt-claude-gemini-perplexity-and-mistral-with-a-prompt-from-a-link-tested-5db) |
