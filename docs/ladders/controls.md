# Ladders of the five controls

Taught only in the closing unit, after the final test. Nothing that is taught before it may point here, use these settings or hint at these choices. How to read these: [README](README.md).

### 93. What do we store for the time of a future event?

**Setting:** things in the app that lie ahead.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | A quiz next month, which starts for everyone together in five countries | **A** the exact moment | Each screen must turn it into local time | W3C: dates, times and time zones |
| 2 | A table in Lisbon, booked for 19:00 next June | **B** local time plus zone name | The exact moment must be worked out late, with current zone rules | W3C: dates, times and time zones; RFC 5545 |
| 3 | A birthday voucher, valid on that date wherever the customer is | **C** a plain date | It can't be put in order with exact moments | W3C: dates, times and time zones; RFC 5545 |
| 4 | A payment job that a machine must start ninety minutes after the order | ↩ **A** the exact moment | People must turn it into local time to read it | RFC 5545 |

### 95. Is the code of several services kept in one place, or does each service have its own?

**Setting:** the code of six services that all have to do with prices.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | They are in one place, and every change waits for the tests of all six; a tool that tests only what a change touches takes a week | **A** one for everything | Tools that must stay fast as it grows | Monolithic Codebase; Software Engineering at Google, ch. 16 and 23 |
| 2 | An outside firm takes over one service, and may see only that part | **B** one for each service | Shared code must be published and updated in each | Monolithic Codebase |
| 3 | The firm has left, and each new pricing rule again means changes in four services | ↩ **A** one for everything | Tools that must stay fast as it grows | Monolithic Codebase; Software Engineering at Google, ch. 16 |

Two options, so three steps.

### 96. What happens when a user deletes something?

**Setting:** the delete button in different places.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | A customer clears their search history: nobody will want it back, and keeping it can do harm | **A** gone at once | A mistake is final | GDPR Article 17 |
| 2 | A restaurant deletes a part of its menu, and several have called to ask for theirs back | **B** marked as deleted | Every query must remember to skip it, and a job must erase it later | Google SRE book: data integrity; Google AIP-164 |
| 3 | A restaurant closes its account. For three years somebody can still go to court over one of its orders, and nobody should meet them in daily work | **C** moved to an archive | A second place to guard, and one day to empty | Brandur Leach; GDPR Article 17 |
| 4 | A customer asks us to erase the voice messages they left for couriers, and no law tells us to keep those | ↩ **A** gone at once | A mistake is final | GDPR Article 17 |

Invoices and saved addresses are the examples of ladder 33, so this one has others.

**Split:** step 2. One side takes **B**, as the main defence against mistakes. The other says that nearly nothing is ever brought back, and takes **C**.

### 97. How does someone without an account get to see one thing?

**Setting:** pages that a customer passes on.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | A lunch order that colleagues add dishes to; a stranger who got hold of it could do little harm | **A** a link nobody can guess | Whoever has it can use it; switching it off shuts out everyone | W3C TAG: Capability URLs |
| 2 | The courier's live position on the way to a home, which matters only tonight | **B** a link that ends | Some will open it too late | W3C TAG: Capability URLs; Azure Storage: shared access signatures |
| 3 | A yearly statement for a bookkeeper: we must know who looked | **C** prove who they are | One more step, and some give up | Azure Storage: shared access signatures |
| 4 | A party menu that a customer sends round a whole office; nothing in it is private | ↩ **A** a link nobody can guess | Whoever has it can use it | W3C TAG: Capability URLs |

### 98. What do our tests use in place of a system we depend on?

**Setting:** the tests of the order service.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | It depends on our own price calculator: fast, the same answer every time, nothing to set up | **C** the real thing | A fault there breaks our tests too | Software Engineering at Google: test doubles |
| 2 | It depends on a payment provider: its practice system is slow and sometimes down. The provider also publishes a small program that answers in the same way | **A** a stand-in | It can drift from the real one | Software Engineering at Google: test doubles; larger testing |
| 3 | It depends on the kitchen service of the team next door. They change its answers every month, and would run a check of ours in their build | **B** a recorded agreement | Both teams must keep it up, and it covers only what is in it | Pact: what it is good for |
| 4 | The last two faults lay in how the real database and our code behave together, and a few slow tests are fine | ↩ **C** the real thing | Slower tests, and more to set up | Software Engineering at Google: larger testing |
