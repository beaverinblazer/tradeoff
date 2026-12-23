# Cards that give their answer away, on purpose

For measuring whatever is to notice an answer given away: the content check, or a reader. None of it is
course content. Measure again when the question on the reader's sheets (`tools/blind/direct.ts`) or the kind
of model changes.

| Set | What it holds | Fair to whom |
|---|---|---|
| `first-set.json` | the first 16 scenarios written for the course, on two decisions; three name their answer without meaning to | nobody any more: the content check was made because of them |
| `set-a.json`, `set-b.json` | forks, price and compare cards, spoiled and clean; the content check was shaped on them | the direct reader |
| `set-c.json` | the same, written after the check was finished | the check. Kinder to the direct reader, whose question was written with the list of what the check misses here in mind |
| `notes.json` | twelve note cards of the course, each spoiled by one sentence, written by an agent that didn't know the reader's question | the direct reader |

What the content check finds is held by `tools/content/give-away.test.ts`.

## What readers found, December 2026

All of them were fresh agents on Claude Sonnet 5.6. The spoiled forks are the ones that the check misses.

**Blind runs**, with the sheets of `./tradeoff blind`: three runs over 15 spoiled forks of set C, 15 sound forks
of the course and 30 other cards of it. No run quoted a phrase on any of them, so 0 of 15 were found. All 90
answers on the forks were as the key.

**Direct readers**, who have the right answer in hand. Counted is every card they flag, whether "comes close"
or "gives it away". One number for each reader:

| Cards | Spoiled, found | Sound, flagged |
|---|---|---|
| Forks, set C | 14, 13, 14 of 15 | |
| Forks, sets A and B | 10, 11, 12 of 12 | 4, 3, 2 of 15 |
| Forks of the course | | 0, 0, 0 of 15 |
| Price cards, sets A to C | 21, 21 of 21 | 1, 1 of 21 |
| Price cards of the course | | 0, 0 of 15 |
| Compare cards, sets A to C | 9, 9 of 9 | 4, 7 of 9 |
| Compare cards of the course | | 0, 2 of 15 |
| Notes, `notes.json` | 10, 12 of 12 | |
| Notes of the course | | 0, 0 of 15 |

- Over units 1 to 18, one reader each flagged 90 of 1,140 items. Of two more readers, who got only those 90, both
  agreed on 60 and one on 13. The writer and the reviewer reworded 32 of the 90. So the further readers confirm more than they sort out.
- A flag on a compare card says the least: readers often flag the fact that both cases share, and the card
  needs that one.
- Shift and ask cards, estimates, outages and weak points of a drawing were not measured, so
  `./tradeoff blind direct` doesn't take them.
