# Course map: the decisions

The course teaches **37 decisions** in 12 units, and unit 13 mixes them. Five more are **never
taught**, so they can show whether judgment carries over. This page fixes the list: ladders,
scenarios and the story build on it.

- **To approve it,** read the proposals and the tables below, about 10 minutes. Everything after them
  is detail.
- **Contested** means experts split even when they see the same facts. The course teaches the split,
  not one right answer.
- A decision's **number becomes fixed on approval**: the result code uses it (`W12.19` means
  decisions 12 and 19). Removed numbers are never used again: 9 and 11 stay empty for good.

## Proposed since the first draft

**Not approved yet.** The tables below already show the list with these changes; it still has 37.

- **Add 38,** what wakes someone at night, and what can wait. It comes up in nearly every review.
- **Add 39,** how to move from the old system to the new one. No other decision asks it.
- **Cut 9,** spreading traffic over servers. It is mostly a platform team's choice. A concept note keeps
  its one trap (see Traffic under Coverage).
- **Fold 11,** which indexes, into option E of 6, which already asked it.
- **Replace control 93.** "What does our code run on?" was given away by 2 and 37. The new one asks what
  to store for a future event. The old question may now appear in the course.
- **Mark 12 as contested,** and no longer 29: its dispute is about one lock algorithm, not the choice.

Still open: is one decision enough for the book's last chapter, on ethics? Only keeping personal data
(33) covers it.

## The list

### Unit 1: Scale and choosing

| No. | Decision | Options |
| --- | --- | --- |
| [1](#1-how-much-scale-do-we-design-for-now) | How much scale do we design for now? | today's load / about 10× / the final scale |
| [2](#2-do-we-build-it-rent-it-as-a-managed-service-or-run-open-source-ourselves) | Do we build it, rent it as a managed service, or run open source ourselves? **Contested** | build / managed service / run it ourselves |

### Unit 2: APIs

| No. | Decision | Options |
| --- | --- | --- |
| [3](#3-what-style-of-api-do-we-offer-rest-grpc-or-graphql) | What style of API do we offer: REST, gRPC or GraphQL? | REST / gRPC / GraphQL |
| [4](#4-how-do-we-change-an-api-that-others-already-use) | How do we change an API that others already use? | only add / keep versions / change together |
| [5](#5-how-does-an-outside-system-or-a-screen-learn-that-something-changed) | How does an outside system or a screen learn that something changed? | ask repeatedly / webhook / open connection |

### Unit 3: Caching

| No. | Decision | Options |
| --- | --- | --- |
| [6](#6-how-do-we-make-reads-fast-for-hot-data) | How do we make reads fast for hot data? | cache with expiry / write-through cache / read replicas / precomputed view / tune the database |
| [7](#7-where-does-the-cached-copy-live) | Where does the cached copy live? | browser or CDN / shared cache / inside each server |
| [8](#8-how-does-a-cached-copy-get-corrected-when-the-data-changes) | How does a cached copy get corrected when the data changes? | expiry / delete on write / versioned key / serve old, refresh behind |

### Unit 4: Storing data

| No. | Decision | Options |
| --- | --- | --- |
| [10](#10-which-kind-of-database-holds-this-data) | Which kind of database holds this data? | relational / document / wide-column or key-value / search engine beside it |
| [12](#12-do-we-keep-only-the-current-state-or-every-change) | Do we keep only the current state, or every change? **Contested** | current state / state plus history / events as the source |

### Unit 5: Services and messages

| No. | Decision | Options |
| --- | --- | --- |
| [13](#13-how-does-a-service-tell-other-parts-of-the-system-about-an-event) | How does a service tell other parts of the system about an event? | direct call / queue or pub/sub / event log / outbox table |
| [14](#14-one-application-or-several-services) | One application or several services? **Contested** | one application / one with strict modules / separate services |
| [15](#15-how-strictly-do-we-control-the-format-of-messages-and-stored-data) | How strictly do we control the format of messages and stored data? | free JSON / schema in code / registry that blocks |
| [39](#39-how-do-we-move-from-the-old-system-to-the-new-one) | How do we move from the old system to the new one? | all at once / piece by piece / run both and compare |

### Unit 6: Copies of the data

| No. | Decision | Options |
| --- | --- | --- |
| [16](#16-how-many-copies-accept-writes) | How many copies accept writes? | one leader / a leader per region / any copy |
| [17](#17-does-a-write-wait-until-the-copies-have-it) | Does a write wait until the copies have it? | don't wait / wait for one / wait for a majority |
| [18](#18-how-fresh-must-this-read-be) | How fresh must this read be? | any copy / at least my own writes / always the latest |

### Unit 7: Splitting the data

| No. | Decision | Options |
| --- | --- | --- |
| [19](#19-do-we-split-the-database-over-several-machines) | Do we split the database over several machines? **Contested** | a bigger machine / some tables in their own database / shard |
| [20](#20-what-do-we-split-the-data-by) | What do we split the data by? | customer / hashed id / range / combined key |

### Unit 8: Doing it exactly right

| No. | Decision | Options |
| --- | --- | --- |
| [21](#21-how-do-we-stop-two-requests-from-spoiling-each-others-change) | How do we stop two requests from spoiling each other's change? | one atomic step / lock the row / check a version / serializable |
| [22](#22-how-do-we-keep-one-business-step-correct-across-several-services) | How do we keep one business step correct across several services? | one database / two-phase commit / saga with a conductor / saga by events |
| [23](#23-how-do-we-make-sure-a-retry-does-not-do-it-twice) | How do we make sure a retry does not do it twice? | safe by nature / key stored with the change / platform's exactly-once mode / send once, accept loss |

### Unit 9: When things are slow or full

| No. | Decision | Options |
| --- | --- | --- |
| [24](#24-a-call-got-no-answer-in-time-what-do-we-do) | A call got no answer in time. What do we do? | give up / retry with limits / do it later / ask a second copy |
| [25](#25-something-we-depend-on-is-down-what-does-the-user-get) | Something we depend on is down. What does the user get? **Contested** | an error / the page without it / another path or an older answer |
| [26](#26-where-does-a-limit-on-one-caller-belong-and-what-does-it-count) | Where does a limit on one caller belong, and what does it count? | at the edge / at the gateway per customer / inside the service |
| [27](#27-more-work-arrives-than-we-can-do-what-gives) | More work arrives than we can do. What gives? | queue it / refuse some early / do less for each |

### Unit 10: Agreeing across machines

| No. | Decision | Options |
| --- | --- | --- |
| [28](#28-two-places-changed-the-same-thing-without-seeing-each-other-which-change-stays) | Two places changed the same thing without seeing each other. Which change stays? | the last / merge / keep both and ask / one home per record |
| [29](#29-how-do-we-make-sure-only-one-worker-does-this) | How do we make sure only one worker does this? | database rule / lock with a time limit / lock plus rising number |
| [30](#30-who-decides-that-the-leader-is-dead) | Who decides that the leader is dead? | no one: restart or restore / a person / a majority vote |

### Unit 11: Data that flows

| No. | Decision | Options |
| --- | --- | --- |
| [31](#31-where-do-reports-and-live-numbers-get-computed) | Where do reports and live numbers get computed? | the main database / batch into a warehouse / stream |
| [32](#32-how-do-we-keep-a-second-copy-of-the-data-in-step) | How do we keep a second copy of the data in step? | write both / read the database's log / outbox / rebuild |
| [33](#33-how-long-do-we-keep-personal-data-and-in-what-form) | How long do we keep personal data, and in what form? | keep it / keep, then delete or summarise / don't collect |

### Unit 12: Running it

| No. | Decision | Options |
| --- | --- | --- |
| [34](#34-how-reliable-does-this-have-to-be) | How reliable does this have to be? | best effort / a modest target / a very high target |
| [35](#35-what-happens-when-a-whole-region-goes-down) | What happens when a whole region goes down? | restore elsewhere / standby region / all regions live |
| [36](#36-how-does-a-new-version-reach-users) | How does a new version reach users? | all at once / machine by machine / a small share first / two full copies |
| [37](#37-how-do-we-have-enough-machines-for-the-peak-and-what-do-we-pay-for-it) | How do we have enough machines for the peak, and what do we pay for it? | spare capacity / follow the load / follow the clock |
| [38](#38-what-wakes-someone-at-night-and-what-can-wait) | What wakes someone at night, and what can wait? | what users feel / a cause before it hurts / a ticket or dashboard |

### Unit 13: Capstone

No new decision. The learner reviews three designs that mix the 37.

### Never taught: the control

Tested in week 0 and week 13 only. They must not appear in episodes, concept notes, cards or AI
sessions.

| No. | Decision | Options |
| --- | --- | --- |
| [90](#90-what-kind-of-id-do-new-records-get) | What kind of id do new records get? | a counter from the database / a random id / a random id that sorts by time |
| [91](#91-how-does-a-long-list-get-split-into-pages) | How does a long list get split into pages? | page numbers / “after this item” / a file made in the background |
| [92](#92-where-does-the-proof-that-a-user-is-signed-in-live) | Where does the proof that a user is signed in live? | a session kept on the server / a signed token that carries everything / a short token plus a stored one to renew it |
| [93](#93-what-do-we-store-for-the-time-of-a-future-event) | What do we store for the time of a future event? | the exact moment / the local time plus the name of its time zone / a plain date or time |
| [94](#94-which-way-do-large-uploads-travel) | Which way do large uploads travel? | through our servers / straight to file storage / straight to storage in parts that can resume |

## Coverage

*Designing Data-Intensive Applications*, 2nd edition, chapter by chapter. Chapters are reading
pointers: no claim here rests on the book.

| Chapter | Decisions | Gaps |
| --- | --- | --- |
| 1. Trade-Offs in Data Systems Architecture | 1, 2, 14, 19, 31, 33 | None found |
| 2. Defining Nonfunctional Requirements | 1, 6, 24, 27, 34, 35, 37, 38 | None found |
| 3. Data Models and Query Languages | 3, 10, 12 | Graph databases and query languages: too rare in reviews to be a decision; a concept note |
| 4. Storage and Retrieval | 6, 10, 31 | Covering and partial indexes, how storage engines write (B-tree or log-structured), and vector search: concept notes for 6 and 10 |
| 5. Encoding and Evolution | 3, 4, 5, 13, 14, 15, 22, 36 | The formats' inner workings; workflow engines, only as a way to run 22's conductor |
| 6. Replication | 6, 16, 17, 18, 28, 30, 35 | Software that works offline first, only as a case in 28 |
| 7. Sharding | 19, 20 | Indexes across shards, moving data between shards and routing: named as costs of 19 and 20 |
| 8. Transactions | 21, 22, 23 | How databases implement isolation |
| 9. The Trouble with Distributed Systems | 24, 25, 27, 28, 29, 30 | Clocks, only through 28 and 29; machines that lie (Byzantine faults) |
| 10. Consistency and Consensus | 17, 18, 28, 29, 30 | How consensus works inside. Id generators are left out on purpose: control 90 tests ids |
| 11. Batch Processing | 31 | **Thin: one decision.** How batch engines work inside |
| 12. Stream Processing | 5, 13, 23, 31, 32 | Time windows and joining streams, only as costs of 31 |
| 13. A Philosophy of Streaming Systems | 12, 23, 31, 32 | The chapter argues for one style of system; the course teaches its forks, not the argument |
| 14. Doing the Right Thing | 33 | **Thin: only how long data is kept.** Bias and fairness in automated decisions have no decision |

The other topics:

| Topic | Decisions | Gaps |
| --- | --- | --- |
| APIs | 3, 4, 5 | Paging and sign-in are controls 91 and 92, so the course must not teach them |
| Traffic | 26, 27, 37 | Spreading requests over servers: a concept note, with its trap. A balancer that spreads connections sends everything on one long connection, such as [gRPC's](https://grpc.io/blog/grpc-load-balancing/), to one server. DNS and routing between regions, only through 35 |
| Caching | 6, 7, 8 | None found |
| Resilience | 24, 25, 27, 30, 35 | Practising failures on purpose |
| Rate limiting | 26 | The counting methods (such as token bucket): a concept note |
| Operations | 2, 34, 36, 37, 38, 39 | Who is on call, and what is learned after an outage: about people, not design |

Security is outside the course's scope.

**How the chapter titles were checked.** O'Reilly's contents page refused to open for our tools
(2026-12-21). The titles come from a search engine's copy of O'Reilly's own pages. The topics named
as gaps were checked against the
[authors' reference lists](https://github.com/ept/ddia2-references) for each chapter.

## The decisions in detail

Each entry gives the options with the condition under which each wins, what decides, what flips the
choice, and the decisions it is easily confused with.

**About the sources.** Each was opened on 2026-12-21 and says what it is cited for. They are papers,
official documentation (including the engineering guides vendors publish), public postmortems and
the text of a law. An **essay** only shows one side of a split or a first-hand account; no decision
rests on one alone. A condition with no source cited for it is our own judgment: ladders and answer
keys must find a source for each one they use.

### 1. How much scale do we design for now?

| Option | Wins when |
| --- | --- |
| **A.** The simplest thing that carries today's load, with its limit written down | Growth is a guess, and replacing the design later is cheap |
| **B.** Room for about 10×, and a planned rewrite after that | Growth is visible in the numbers, and a rewrite takes months |
| **C.** The final scale from day one | The load is contracted or has a fixed date, or the choice is nearly impossible to undo |

- **What decides:** how sure the growth is; what a change costs later; what an overload costs; team size.
- **What flips it:** a signed contract or launch date moves A to C; a choice that is easy to reverse moves C back to A.
- **Easily confused with:** 19 (sharding is one way to get scale; this asks whether you need it); 37 (capacity adds machines to the same design).
- **Sources:**
  - [Scalability! But at what COST?, 2015](https://www.usenix.org/system/files/conference/hotos15/hotos15-paper-mcsherry.pdf) (paper): of the systems it surveyed, many needed hundreds of cores to beat one thread, or never did.
  - [Sacrificial Architecture](https://martinfowler.com/bliki/SacrificialArchitecture.html) (essay): quotes Google's rule: design for about 10×, plan to rewrite before about 100×.
- **DDIA:** chapters 1, 2.

### 2. Do we build it, rent it as a managed service, or run open source ourselves?

| Option | Wins when |
| --- | --- |
| **A.** Build our own | It is what customers choose us for, or nothing on the market fits |
| **B.** Rent a managed service | It is needed but not special to us, load varies a lot, or nobody can be on call for it |
| **C.** Run open source ourselves | Load is large and steady, the skills are in the team, and the bill or the vendor's limits hurt |

- **What decides:** is it our advantage; steady or spiky load; who is on call; cost at our size; how hard it is to leave.
- **What flips it:** a bill that outgrows the cost of a team moves B to C; losing the one expert moves C to B.
- **Easily confused with:** 14 (splitting services is about our own code, not whose code).
- **Contested:** Microsoft's guide says to prefer a managed platform unless you need the control. 37signals expected to save at least $1.5 million a year (its own rough estimate, 2023) by moving to machines it owns, with a team of the same size, and still sees the cloud as right for young companies and very uneven load. They split on whether an established company gets its money's worth. This covers renting against owning the machines, not every managed service against running the same software ourselves.
- **Sources:**
  - [Azure: use platform as a service](https://learn.microsoft.com/en-us/azure/architecture/guide/design-principles/managed-services) (docs): prefer a managed platform when you don't need control of the infrastructure.
  - [37signals: we have left the cloud](https://world.hey.com/dhh/we-have-left-the-cloud-251760fb) (essay): the opposite case for owned machines, with expected savings, and when it does not hold.
- **DDIA:** chapter 1.

### 3. What style of API do we offer: REST, gRPC or GraphQL?

| Option | Wins when |
| --- | --- |
| **A.** REST: JSON over HTTP | Outsiders or browsers call it, and reach, plain tooling and HTTP caching matter |
| **B.** gRPC | Our own services call each other often, need streaming, and share generated clients |
| **C.** GraphQL | Many different screens each need their own mix of data, and one team can own the graph |

- **What decides:** who calls it; browser or server; how varied the reads are; caching; tooling the callers have.
- **What flips it:** opening an internal API to partners moves B to A; a growing number of clients with different needs moves A to C.
- **Easily confused with:** 4 (style is chosen once; changing the API comes up every month); 5 (this is how to ask; that is how to be told).
- **Sources:**
  - [Microsoft: gRPC compared with HTTP APIs](https://learn.microsoft.com/en-us/aspnet/core/grpc/comparison) (docs): where gRPC fits, and that browsers cannot call it directly.
  - [GraphQL: caching](https://graphql.org/learn/caching/) (docs): GraphQL has no URL per object, so URL-based HTTP caching does not carry over.
- **DDIA:** chapters 3, 5.

### 4. How do we change an API that others already use?

| Option | Wins when |
| --- | --- |
| **A.** Only add; never remove or rename | The change can be made as an addition with a safe default |
| **B.** Publish a new version and keep the old one running | The change must break something, and callers are outside our control |
| **C.** Change both sides together | We own every caller and can release them at once |

- **What decides:** who owns the callers; can they be made to upgrade (old mobile apps cannot); does the change remove or change meaning; cost of running two versions.
- **What flips it:** the first outside caller rules out C; too many leftovers from additions moves A to B.
- **Easily confused with:** 3 (the style sets which changes are easy); 15 (that is about stored and queued data, which cannot ask for an older version); 36 (a safe rollout does not make a breaking change safe); 39 (the whole system changes behind the contract).
- **Sources:**
  - [Google AIP-180](https://google.aip.dev/180) (docs): adding is compatible under conditions; removing and renaming are not.
  - [Stripe: versioning](https://docs.stripe.com/api/versioning) (docs): each account has a default version, and breaking changes come only in named major releases.
- **DDIA:** chapter 5.

### 5. How does an outside system or a screen learn that something changed?

| Option | Wins when |
| --- | --- |
| **A.** It asks us every so often (polling) | Minutes of delay are fine, changes are few, or the other side cannot receive calls |
| **B.** We call it (webhook) | The other side is a server with an address, news should arrive soon, and asking would mostly find nothing new |
| **C.** A connection stays open (WebSocket or streaming) | A person is watching a screen and updates come every few seconds |

- **What decides:** how fresh it must be; can the receiver be called; how often things change; how many receivers; what happens to a missed event.
- **What flips it:** a receiver behind a firewall moves B to A; a live map moves A to C.
- **Easily confused with:** 3 (style of request, not direction); 13 (that is between our own systems, where we can run a broker).
- **Keep in mind:** whatever wins, a missed event needs a way to catch up, usually by asking.
- **Sources:**
  - [GitHub: about webhooks](https://docs.github.com/en/webhooks/about-webhooks) (docs): webhooks need less effort than polling, and when calling the API is fine.
  - [Stripe: webhooks](https://docs.stripe.com/webhooks) (docs): events can repeat and arrive out of order.
  - [RFC 6455, WebSocket](https://www.rfc-editor.org/rfc/rfc6455) (docs): one two-way connection as the alternative to HTTP polling.
- **DDIA:** chapters 5, 12.

### 6. How do we make reads fast for hot data?

| Option | Wins when |
| --- | --- |
| **A.** Cache-aside with expiry (such as Redis) | The same few items are read again and again, and slightly old is fine |
| **B.** Write-through cache | The same items are read again and again, a change must be there on the very next read, that read must be fast too, and all writes go through one place |
| **C.** Read replicas | Reads vary too much to cache, and slightly old is fine |
| **D.** Precomputed (materialised) view | The query is slow because it combines a lot of data, and its shape is known |
| **E.** No new part: index and tune the main database | The pain comes from a few badly served queries, whatever the load, and the table can bear the extra work each index adds to every write |

- **What decides:** how often the same thing is read; how old it may be; are a few queries slow or is the total load high; who writes.
- **What flips it:** a query plan that reads the whole table moves anything to E; “it must be there, and fast, on the very next read” moves A to B; varied filters move A to C.
- **Easily confused with:** 7 (where the copy lives); 8 (how the copy is corrected); 10 (a slow read is not yet a reason to change databases); 18 (what the reader may see, not how fast); 19 (copies help reads; splitting helps writes); 31 (analysts' questions belong here only when a replica is enough, as in Phase 0's D2-S5).
- **Also accepted:** write-through (6 B) and deleting on write (8 B) both answer “a change must show soon”. Write-through wins when the first read after a change must be fast, deleting when one slow read is fine. An answer key that picks one accepts the other as second best.
- **Phase 0:** this was D2, with the same options and 8 scenarios. The author marked 2 of them contested, and the blind runs wavered on the same 2.
- **Sources:**
  - [AWS: caching strategies](https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/Strategies.html) (docs): lazy loading, write-through and expiry, with the cost of each.
  - [PostgreSQL: indexes](https://www.postgresql.org/docs/current/indexes-intro.html) (docs): indexes speed up reads but add work to every change; unused ones should go.
  - [Azure: materialised view](https://learn.microsoft.com/en-us/azure/architecture/patterns/materialized-view) (docs): when a precomputed view fits and when it doesn't.
  - [AWS: read replicas](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_ReadRepl.html) (docs): for read-heavy load, updated asynchronously.
- **DDIA:** chapters 2, 4, 6.

### 7. Where does the cached copy live?

| Option | Wins when |
| --- | --- |
| **A.** In the browser or at the edge (CDN) | Many people get the same bytes, far away, and a link can carry a version |
| **B.** In a shared cache next to the services | Servers must agree on the value, or the data is too big for each server's memory |
| **C.** In each server's own memory | The data is small, read on nearly every request, and may differ between servers for a while |

- **What decides:** is it the same for everyone or personal; size; must servers agree; distance to the user; what happens when the cache is empty.
- **What flips it:** personal data rules out a shared edge copy; adding servers makes C hit the source harder.
- **Easily confused with:** 6 (whether to cache at all); 8 (how the copy is corrected).
- **Sources:**
  - [AWS Builders' Library: caching](https://builder.aws.com/content/3K9TeXp6strMiJ4vhakpRD7BQWO/caching-challenges-and-strategies) (docs): in-process against shared caches: differing copies, cold starts, load that grows with the fleet.
  - [MDN: HTTP caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching) (docs): private and shared caches, and versioned links that can be kept for long.

### 8. How does a cached copy get corrected when the data changes?

| Option | Wins when |
| --- | --- |
| **A.** It expires after a set time | Being wrong for that long is harmless, or writes come from places we don't control |
| **B.** The writer deletes it | A change must show soon, every write goes through our code, and one slow read after it is fine: the usual choice for a cache-aside copy |
| **C.** It never changes: a new version gets a new key | Files, images and published documents |
| **D.** Serve the old copy while one request refreshes it | The item is so hot that everyone missing at once would take the database down |

- **What decides:** harm of a stale value; do we see every write; how many readers miss at once.
- **What flips it:** a second system that writes to the database breaks B; a lunch-rush stampede moves A to D.
- **Easily confused with:** 6 (whether to cache, and write-through); 7 (where the copy lives); 32 (a cache may be thrown away; a second store may not).
- **Also accepted:** write-through (6 B) and deleting on write (8 B) both answer “a change must show soon”. Write-through wins when the first read after a change must be fast, deleting when one slow read is fine. An answer key that picks one accepts the other as second best.
- **Sources:**
  - [Scaling Memcache at Facebook, 2013](https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf) (paper): delete rather than update on write; leases against stale values and stampedes.
  - [RFC 5861](https://www.rfc-editor.org/rfc/rfc5861) (docs): serving stale content while refreshing, or when the source fails.

### 10. Which kind of database holds this data?

| Option | Wins when |
| --- | --- |
| **A.** Relational | Records refer to each other, must change together, or questions are not known yet |
| **B.** Document | Each record is read and saved whole, fields vary across most of the data, and it must spread over machines by that record's key; for less than that, a JSON column in A is enough |
| **C.** Wide-column or key-value | Writes are very many, and every read is by a known key |
| **D.** A search engine beside the main database | People search text by relevance, and the database's own search is not enough |

- **What decides:** the questions asked; what must change together; write volume; how much the shape varies; one more system to run.
- **What flips it:** a new need for reports across records moves B or C to A; writes beyond one machine, with every read by a known key, move A to C.
- **Easily confused with:** 6 (a slow read may only need a cache or an index); 19 (splitting the database you have, or changing its kind); 31 (questions for analysts belong elsewhere).
- **Sources:**
  - [Azure: data store models](https://learn.microsoft.com/en-us/azure/architecture/data-guide/technology-choices/understand-data-store-models) (docs): which model suits which work, and that one store rarely suits all.
  - [Bigtable, 2006](https://static.googleusercontent.com/media/research.google.com/en//archive/bigtable-osdi06.pdf) (paper): no full relational model and, as published, no general transactions across rows.
  - [PostgreSQL: JSON types](https://www.postgresql.org/docs/current/datatype-json.html) (docs): a relational table can hold JSON documents; changing one locks its whole row.
  - [PostgreSQL: full-text search](https://www.postgresql.org/docs/current/textsearch-intro.html) (docs): a relational database has its own text search.
- **DDIA:** chapters 3, 4.

### 12. Do we keep only the current state, or every change?

| Option | Wins when |
| --- | --- |
| **A.** Only the current state | Nobody will ask how it got there |
| **B.** Current state plus a history table that is only added to | People ask who changed what, but the program works from the current state |
| **C.** The events are the truth, and state is worked out from them | Past states must be rebuilt, often under new rules, and the team can carry the extra complexity |

- **What decides:** who asks about the past; must history be complete or just helpful; how often event formats change; team experience; duty to erase.
- **What flips it:** an audit duty moves A to B; having to recompute the past under new rules moves B to C.
- **Easily confused with:** 13 (a log carries events between systems; it need not be the truth); 33 (keeping every change collides with erasing personal data).
- **Contested:** Microsoft's guide says most systems don't need C. Martin Fowler calls accounting a strong case for it. Square's ledger only ever adds entries and keeps the balances next to them, which is close to B. They split on whether even a ledger needs C.
- **Sources:**
  - [Azure: event sourcing](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing) (docs): full history, but costly to move to or from, and more than most systems need.
  - [Fowler: event sourcing](https://martinfowler.com/eaaDev/EventSourcing.html) (essay): the case for it, strongest in accounting, and that many find it awkward.
  - [Square: Books, 2019](https://developer.squareup.com/blog/books-an-immutable-double-entry-accounting-database-service/) (essay): a ledger whose entries never change, with stored balances.
- **DDIA:** chapters 3, 13.

### 13. How does a service tell other parts of the system about an event?

| Option | Wins when |
| --- | --- |
| **A.** Direct call (HTTP or gRPC) | The user must see the other side's answer now |
| **B.** Message queue or pub/sub | Work can wait, comes in bursts, or goes to several consumers, and nobody needs it again |
| **C.** Durable event log (such as Kafka) | Consumers must read old events again, or new ones will want the history |
| **D.** Database table as a queue (outbox) | The message must exist exactly when the saved record does; with modest volume the table is the whole queue, with more it feeds B or C |

- **What decides:** does the sender need the answer; how many consumers; replay; volume; must message and record agree; team size.
- **What flips it:** “show the result on screen” moves B to A; “run it on last month's events” moves B to C; a second and third consumer moves A to B; a strict save-and-send rule puts D in front of B or C.
- **Easily confused with:** 5 (outsiders cannot read our broker); 12 (what is the truth, not how it travels); 14 (whether to split at all); 22 (one message, not a whole business step); 24 (a queue can also be the answer to a slow call); 32 (the same outbox, chosen there to keep two stores in step).
- **Also accepted:** D together with B or C, when the save-and-send rule is strict and volume is high.
- **Phase 0:** this was D1, with the same options and 8 scenarios. The author marked 2 of them contested, and the blind runs wavered on the same 2.
- **Sources:**
  - [Kafka: introduction](https://kafka.apache.org/intro) (docs): events stay after they are read, for a set time, for any number of consumers.
  - [AWS SQS: visibility timeout](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html) (docs): a queue message is deleted once processed and comes back if it is not.
  - [AWS: transactional outbox](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html) (docs): solves the double write; consumers must still handle repeats.
- **DDIA:** chapters 5, 12.

### 14. One application or several services?

| Option | Wins when |
| --- | --- |
| **A.** One application | One or two teams, and the boundaries are still moving |
| **B.** One application with strict modules inside | Several teams share it, but they can release together |
| **C.** Separate services | Teams block each other's releases, or parts need very different scaling or isolation, and the company can run many services |

- **What decides:** number of teams; how settled the boundaries are; need to release or scale apart; what must change together; operating skill.
- **What flips it:** release queues between teams move B to C; one team owning many small services moves C to B.
- **Easily confused with:** 2 (whose code it is, not how it is cut up); 13 (services come first, then how they talk); 22 (the price: steps that span services); 39 (the way there, not the shape to end up with).
- **Contested:** Independent release is the gain, and everyone lists the same costs. They split on whether the network split is worth it: a Google research paper argues for writing one application and splitting only at deployment, while Microsoft's guide sets out when services pay off.
- **Sources:**
  - [Azure: microservices](https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/microservices) (docs): independent releases, against more moving parts and harder consistency.
  - [Towards Modern Development of Cloud Applications, 2023](https://sigops.org/s/conferences/hotos/2023/papers/ghemawat.pdf) (paper): five costs of splitting by service, and the alternative.
  - [Segment: goodbye microservices](https://www.twilio.com/en-us/blog/developers/best-practices/goodbye-microservices) (essay): a team that went back to one service.
- **DDIA:** chapters 1, 5.

### 15. How strictly do we control the format of messages and stored data?

| Option | Wins when |
| --- | --- |
| **A.** Free-form JSON, agreed by word | One team owns both ends, and the data is short-lived |
| **B.** A schema in code, checked by tests (such as Protobuf) | A few teams share it, and a compatibility check in the build stops a bad change; this holds for replay too |
| **C.** A registry that refuses incompatible formats | Many teams write it from builds we don't control, so only the registry sees every change |

- **What decides:** number of teams reading; how long the data lives; who upgrades first; cost of one bad message.
- **What flips it:** keeping events for replay rules out A; producers outside our builds move B to C; one producer and one consumer move C to A.
- **Easily confused with:** 4 (API callers can stay on an old version; stored data cannot).
- **Sources:**
  - [Confluent: schema evolution](https://docs.confluent.io/platform/current/schema-registry/fundamentals/schema-evolution.html) (docs): kinds of compatibility, and which side upgrades first in each.
  - [Protocol Buffers guide](https://protobuf.dev/programming-guides/proto3/) (docs): never reuse a field number; reserve deleted ones.
- **DDIA:** chapter 5.

### 16. How many copies accept writes?

| Option | Wins when |
| --- | --- |
| **A.** One leader | The default: one place decides the order, so rules such as “never sell the last one twice” hold |
| **B.** A leader in each region | Users far apart need fast local writes, or a region must work when cut off, and conflicts are rare or can be merged |
| **C.** Any copy (leaderless) | Writes must be accepted even when machines fail, and the data can live with simple rules for conflicts |

- **What decides:** may a write ever be refused; distance to users; can two writes conflict, and who settles it; does order matter.
- **What flips it:** a rule such as “never sell the last one twice” moves B or C to A; working through a cut link moves A to B.
- **Easily confused with:** 17 (how long a write waits, not where it goes); 19 (too many writes means splitting, with one leader per part; several leaders for the same data each still apply every write); 28 (what happens once two leaders disagree); 35 (regions for survival, not for writes).
- **Sources:**
  - [Dynamo, 2007](https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf) (paper): never refusing a write, and paying with conflicts settled at read.
  - [Cassandra: Dynamo architecture](https://cassandra.apache.org/doc/latest/cassandra/architecture/dynamo.html) (docs): any replica takes writes; last write wins; consistency chosen per operation.
  - [DynamoDB global tables](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/V2globaltables_HowItWorks.html) (docs): writes in several regions, with an asynchronous mode and a strongly consistent one.
- **DDIA:** chapter 6.

### 17. Does a write wait until the copies have it?

| Option | Wins when |
| --- | --- |
| **A.** Don't wait (asynchronous) | Losing the last moments of writes in a crash is acceptable, and speed matters |
| **B.** Wait for one other copy nearby | A confirmed write must survive one machine, and the copy is close |
| **C.** Wait for a majority | A confirmed write must survive, and one slow or dead copy must not stop writing |

- **What decides:** what a lost write costs; distance between copies; delay allowed; what happens when a copy is down.
- **What flips it:** money or legal records move A to B or C; a copy on another continent moves B to A.
- **Easily confused with:** 16 (where writes go); 18 (what readers see while copies lag); 30 (what is lost when the leader dies).
- **Sources:**
  - [PostgreSQL: standby servers](https://www.postgresql.org/docs/current/warm-standby.html) (docs): asynchronous by default and can lose commits; synchronous is slower and can stall.
  - [GitHub, October 2018](https://blog.github.com/news-insights/company-news/oct21-post-incident-analysis/) (postmortem): writes made just before the failover had not been copied, so neither coast had everything.
- **DDIA:** chapters 6, 10.

### 18. How fresh must this read be?

| Option | Wins when |
| --- | --- |
| **A.** Any copy, maybe seconds old | Nobody acts on the exact value: feeds, counts, catalogues |
| **B.** At least my own changes | People check what they just did: a new order, an edited profile |
| **C.** Always the latest | Acting on an old value does harm, and no later write checks it again: a price shown as final, a safety limit |

- **What decides:** what the reader does next; is the value checked again when writing; harm of an old value; cost and delay of a fresh one.
- **What flips it:** “my order disappeared” moves A to B; a value people act on with no later check moves B to C; when a write follows, the check goes inside the write (21), and A or B is enough.
- **Easily confused with:** 6 (speed, not freshness); 17 (waiting at write time instead of read time); 21 (money left and the last seat belong there: a fresh read can be old by the time you write).
- **Sources:**
  - [DynamoDB: read consistency](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/HowItWorks.ReadConsistency.html) (docs): eventual reads may miss a recent write and cost half as much.
  - [MongoDB: causal consistency](https://www.mongodb.com/docs/manual/core/read-isolation-consistency-recency/) (docs): a session can read its own writes, with majority reads and writes.
- **DDIA:** chapters 6, 10.

### 19. Do we split the database over several machines?

| Option | Wins when |
| --- | --- |
| **A.** Not yet: a bigger machine, tuning, archiving old rows | There is headroom on one machine for the growth we can see |
| **B.** Move whole tables or features to their own database | One or two features cause the load, and they are rarely joined with the rest |
| **C.** Shard the same tables over many machines, by hand or with a database that does it (such as Citus) | Writes or data outgrow the biggest sensible machine, and most requests fit in one shard |

- **What decides:** is it reads or writes that hurt; months of headroom; do requests cross the split; time the move takes; team.
- **What flips it:** a read problem moves C back to 6; a year of headroom shrinking to months moves A to C.
- **Easily confused with:** 1 (the general question of scale); 6 (read load needs copies, not splits); 10 (a different kind of database may split by itself); 16 (more leaders for the same data add no write capacity); 20 (what to split by, once you do).
- **Contested:** Sharding late means doing it under pressure, and sharding early means paying for it for years. Notion says it waited too long, but also lists the risks of doing it too soon.
- **Sources:**
  - [MongoDB: sharding](https://www.mongodb.com/docs/manual/sharding/) (docs): bigger machine against many, the added complexity, and queries that must ask every shard.
  - [Citus: what it is](https://docs.citusdata.com/en/stable/get_started/what_is_citus.html) (docs): PostgreSQL that shards tables over machines by itself.
  - [Notion: sharding Postgres, 2021](https://www.notion.com/blog/sharding-postgres-at-notion) (essay): why it became necessary, and the wish to have done it sooner.
- **DDIA:** chapters 1, 7.

### 20. What do we split the data by?

| Option | Wins when |
| --- | --- |
| **A.** Customer or tenant | Nearly every request is about one customer, and no customer is huge |
| **B.** A hash of the record's id | Records are read one by one, and load must be even |
| **C.** A range, such as dates or names in order | Reads ask for neighbours, and new writes do not all land at the end |
| **D.** A combined key: hash one part, sort by the other; big customers split further | One customer's records are read in order, or one customer is too big for a shard |

- **What decides:** what nearly every request knows; the biggest key's share; need for ranges; do keys grow with time.
- **What flips it:** one giant customer moves A to D; a key that starts with the time breaks C.
- **Easily confused with:** 19 (whether to split at all); 33 (splitting by date makes deleting old data easy, but that is a separate reason).
- **Sources:**
  - [Citus: choosing the column](https://docs.citusdata.com/en/stable/sharding/data_modeling.html) (docs): split by tenant; splitting by time is a common mistake.
  - [DynamoDB: write sharding](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-sharding.html) (docs): adding a suffix spreads a hot key, and reads must gather the parts.
  - [Bigtable: schema design](https://docs.cloud.google.com/bigtable/docs/schema-design) (docs): keys in order allow range reads; keys that start with a time make a hot spot.
- **DDIA:** chapter 7.

### 21. How do we stop two requests from spoiling each other's change?

| Option | Wins when |
| --- | --- |
| **A.** One atomic statement or a database constraint | The rule fits in one row or one unique value |
| **B.** Lock the rows first | Conflicts are common, and the work inside is short |
| **C.** Check a version when saving, and retry or tell the user | Conflicts are rare, or a person edits for minutes |
| **D.** Serializable transactions, with retries | The rule spans several rows, and the team cannot find every case by hand |

- **What decides:** does the rule span rows; how often requests collide; how long the work takes; can the code retry.
- **What flips it:** a rule across rows (“at least one courier on duty”) moves A to D; heavy collisions move C to B.
- **Easily confused with:** 18 (fresh reads alone don't stop this); 28 (the same clash, but in two copies that cannot see each other); 29 (a lock across machines, not rows).
- **Sources:**
  - [PostgreSQL: transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html) (docs): what each level allows, and that serializable needs retries.
- **DDIA:** chapter 8.

### 22. How do we keep one business step correct across several services?

| Option | Wins when |
| --- | --- |
| **A.** Avoid it: put the data in one database | The services could share one owner, and the step must be all or nothing |
| **B.** Two-phase commit | Two or more parts can each still refuse and can't be undone, so no order of steps is safe; all parts support it and are close together, and waiting on each other is acceptable |
| **C.** A saga run by one conductor | There are many steps, or people must see where an order is stuck |
| **D.** A saga where each service reacts to events | There are two or three steps, and teams want to stay independent |

- **What decides:** can the step be undone; number of steps; are outside companies involved; who watches it.
- **What flips it:** an outside payment provider rules out A and B; between our own services, a second step that can refuse and can't be undone moves C or D to A or B; a single one goes last, or before steps that can be retried until they succeed; a fourth and fifth step move D to C.
- **Easily confused with:** 13 (how one message travels); 14 (steps that span services exist only after a split); 23 (each saga step still needs this); 32 (copies of the same data, not different steps).
- **Keep in mind:** two-phase commit makes every part commit or none. By itself it does not stop a reader from seeing one part before another, but that gap is short and the result is final. A saga can show a state that is undone later.
- **Sources:**
  - [Azure: saga](https://learn.microsoft.com/en-us/azure/architecture/patterns/saga) (docs): undo steps, no isolation, one step that can't be undone (the pivot), and when to use a conductor or events.
  - [PostgreSQL wiki: atomic commit](https://wiki.postgresql.org/wiki/Atomic_Commit_of_Distributed_Transactions) (docs): two-phase commit gives atomic commit, not atomic visibility: a reader can see one part before the other.
  - [PostgreSQL: PREPARE TRANSACTION](https://www.postgresql.org/docs/current/sql-prepare-transaction.html) (docs): meant for transaction managers; a forgotten one keeps its locks.
- **DDIA:** chapters 5, 8.

### 23. How do we make sure a retry does not do it twice?

| Option | Wins when |
| --- | --- |
| **A.** Make the action safe to repeat (set a value, or a unique record) | The action can be written as “make it so”, not “add one” |
| **B.** Store a key from the caller together with the change | The action creates or charges something, and callers retry |
| **C.** Use the platform's exactly-once mode | Everything stays inside one streaming platform |
| **D.** Never repeat: send once, accept a loss | One lost message is harmless, such as a metric |

- **What decides:** harm of twice against harm of never; does an outside system take part; how late a repeat can come.
- **What flips it:** a call to a payment provider breaks C; a repeat after days breaks a key kept for one day.
- **Easily confused with:** 22 (many steps, not one step repeated); 24 (whether to retry); 29 (one worker at a time does not stop a repeat).
- **Sources:**
  - [AWS Builders' Library: safe retries](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/) (docs): the caller's id is saved in the same transaction as the change.
  - [Stripe: idempotent requests](https://docs.stripe.com/api/idempotent_requests) (docs): the first answer is saved and replayed; v1 keys may go after 24 hours (2026).
  - [Kafka: design](https://kafka.apache.org/41/design/design/) (docs): at most once, at least once, exactly once.
- **DDIA:** chapters 8, 12, 13.

### 24. A call got no answer in time. What do we do?

| Option | Wins when |
| --- | --- |
| **A.** Give up quickly and say so | The caller above will retry, or a late answer is worthless |
| **B.** Retry a few times, with growing random waits and a limit | The fault is brief, the action is safe to repeat, and nobody above retries too |
| **C.** Put it in a queue and finish later | It must happen, but not now |
| **D.** Ask a second copy after a short wait | Reads are cheap, the slowest few are the problem, and the other side is not overloaded |

- **What decides:** is it safe to repeat; is the other side slow or overloaded; who else retries; how long the user waits.
- **What flips it:** an overloaded dependency moves B to A; an action that cannot be repeated safely sends you to 23 first.
- **Easily confused with:** 13 (a queue by design, not as a rescue); 23 (makes the retry safe); 25 (many failed calls, not one).
- **Sources:**
  - [AWS Builders' Library: timeouts and retries](https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter) (docs): retries at every layer multiply (its example is 243×, 2019); retry in one place, with a limit.
  - [Google SRE book, ch. 22](https://sre.google/sre-book/addressing-cascading-failures/) (docs): retry budgets, deadlines and short queues.
  - [The Tail at Scale, 2013](https://www.barroso.org/publications/TheTailAtScale.pdf) (paper): a second request after a short wait: in its test, 2% more requests cut the slowest from 1,800 to 74 ms.
- **DDIA:** chapters 2, 9.

### 25. Something we depend on is down. What does the user get?

| Option | Wins when |
| --- | --- |
| **A.** A clear error | A wrong answer is worse than none: a payment, a medicine dose |
| **B.** The page without that feature | The feature is an extra, and people can finish without it |
| **C.** Another path or an older answer | The other path carries real traffic every day, or an old answer is truly fine |

- **What decides:** is the feature essential; is an old or default answer honest; is the other path used and tested; can it carry the full load.
- **What flips it:** a backup path nobody has used moves C to A or B.
- **Easily confused with:** 24 (one call, not an outage); 27 (we are the ones overloaded); 35 (a whole region is gone).
- **Contested:** Amazon's engineers avoid fallback because it is rarely tested and can make an outage worse. Microsoft's guide accepts a default answer while the breaker is open. They split on whether the second path can be trusted.
- **Keep in mind:** a circuit breaker, which stops calling for a while, goes with all three.
- **Sources:**
  - [AWS Builders' Library: avoiding fallback](https://builder.aws.com/content/3EuS9Sakq7L3VLQIF3qzfMfke1Y/avoiding-fallback-in-distributed-systems) (docs): why, and what they do instead.
  - [Azure: circuit breaker](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker) (docs): when it fits, and a default answer while open.
- **DDIA:** chapter 9.

### 26. Where does a limit on one caller belong, and what does it count?

| Option | Wins when |
| --- | --- |
| **A.** At the edge, by address | The traffic is anonymous or hostile, and should never reach us |
| **B.** At the API gateway, by customer key | Customers share the system, and plans or contracts set their share |
| **C.** Inside the service, by cost or work in progress | Requests differ hugely in cost, or the callers are our own services |

- **What decides:** who the caller is; do requests cost the same; must the count be exact over all servers; what a refused caller does next.
- **What flips it:** one customer behind many addresses, or many customers behind one, moves A to B; one very expensive kind of request moves B to C.
- **Easily confused with:** 27 (overload even when every caller behaves).
- **Keep in mind:** real systems use all three layers. The question is where this one limit belongs.
- **Sources:**
  - [AWS Builders' Library: fairness](https://builder.aws.com/content/3Eupj3d2bo4fEvlzYbICMZNhQ3B/fairness-in-multi-tenant-systems) (docs): quotas per tenant, enforced at several layers, with token buckets.
  - [Azure: throttling](https://learn.microsoft.com/en-us/azure/architecture/patterns/throttling) (docs): limits per user, and how they work with autoscaling.

### 27. More work arrives than we can do. What gives?

| Option | Wins when |
| --- | --- |
| **A.** Let it wait in a queue | The burst is short, and late work is still useful |
| **B.** Refuse some work early, the least important first if it can be ranked | People are waiting, and late answers are useless |
| **C.** Do less for each request | A simpler answer is good enough: fewer results, no personal touches |

- **What decides:** is late work still useful; can requests be ranked; how long the overload lasts; is there a cheaper answer.
- **What flips it:** a queue that never empties moves A to B; a simpler answer that people accept moves B to C.
- **Easily confused with:** 25 (a dependency failed, not us); 26 (one caller sends too much); 37 (adding capacity takes minutes; this acts now).
- **Sources:**
  - [AWS Builders' Library: load shedding](https://builder.aws.com/content/3Eun1EEyX6p2e3VYNyRLSJzLuMV/using-load-shedding-to-avoid-overload) (docs): refuse the excess early so accepted work stays fast.
  - [Google SRE book, ch. 21](https://sre.google/sre-book/handling-overload/) (docs): four levels of importance, and cheaper answers.
- **DDIA:** chapters 2, 9.

### 28. Two places changed the same thing without seeing each other. Which change stays?

| Option | Wins when |
| --- | --- |
| **A.** The last one wins | Losing a change is harmless, or each record has one writer |
| **B.** Merge by a rule | Changes can be combined: items in a cart, counters, sets |
| **C.** Keep both and let a person or the program choose | Both matter and no rule is safe: documents, medical notes |
| **D.** Prevent it: each record has a home region that takes all its writes | Records clearly belong to one place, and a longer trip from elsewhere is fine |

- **What decides:** cost of silently losing a change; can changes be combined; is there someone to ask; may the write wait.
- **What flips it:** records that belong to one region, such as a customer's account, move A or B to D; offline editing rules out D.
- **Easily confused with:** 16 (allows the clash in the first place; a rule such as “never below zero” is settled there); 21 (one database sees both changes and can stop one).
- **Sources:**
  - [Dynamo, 2007](https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf) (paper): merging carts in the application, or last write wins in the store.
  - [CouchDB: conflicts](https://docs.couchdb.org/en/stable/replication/conflicts.html) (docs): keeps both versions, picks a winner the same way everywhere, and leaves merging to the application.
- **DDIA:** chapters 6, 9, 10.

### 29. How do we make sure only one worker does this?

| Option | Wins when |
| --- | --- |
| **A.** Let the database refuse the second one | The result is one record, such as one courier per order |
| **B.** A lock with a time limit (lease) | Doing it twice only wastes work |
| **C.** A lease plus a rising number that the target checks (fencing token) | Doing it twice does harm, and the target can refuse an old number |

- **What decides:** harm of two at once; where the result is written; can the target check a number; how long a worker can freeze.
- **What flips it:** a pause longer than the lease breaks B; a target that cannot check numbers moves C to 23.
- **Easily confused with:** 21 (rows in one database); 23 (repeats by the same caller); 30 (choosing the one that leads for long).
- **Keep in mind:** the known dispute is about Redlock, one way to build a lock, not about this choice. Redis's author accepted the point about clocks, and Redis's documentation now advises fencing tokens (2026).
- **Sources:**
  - [Redis: distributed locks](https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/) (docs): Redlock, its limits, and the advice to use fencing tokens.
  - [Kleppmann: how to do distributed locking](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html) (essay): locks for saving work against locks for correctness.
  - [antirez: is Redlock safe?](https://antirez.com/news/101) (essay): the other side.
- **DDIA:** chapters 9, 10.

### 30. Who decides that the leader is dead?

| Option | Wins when |
| --- | --- |
| **A.** Nobody: restart it, or restore a backup | An hour of downtime is acceptable, and two copies cost more than they save |
| **B.** A person promotes the copy | The switch is between regions, or copies lag, and a wrong switch would lose or split data |
| **C.** The machines, by majority vote | Downtime must be under a minute or so, and there are at least three voters, well placed |

- **What decides:** downtime allowed; do copies lag; number and place of voters; is anyone awake; cost of two leaders.
- **What flips it:** voters in only two places move C to B; a strict uptime target moves B to C.
- **Easily confused with:** 17 (decides how much a switch can lose); 29 (short jobs, not a long-lived leader); 34 (the target says whether a person is fast enough); 35 (moving a whole region).
- **Keep in mind:** a common answer uses both: machines decide inside a region, a person between regions.
- **Sources:**
  - [GitHub, October 2018](https://blog.github.com/news-insights/company-news/oct21-post-incident-analysis/) (postmortem): a 43-second cut set off an automatic failover, then about 24 hours of degraded service.
  - [etcd: failures](https://etcd.io/docs/v3.5/op-guide/failures/) (docs): a new leader is elected by itself; without a majority, writes stop.
  - [PostgreSQL: failover](https://www.postgresql.org/docs/current/warm-standby-failover.html) (docs): PostgreSQL does not detect a dead primary, and the old one must be told.
- **DDIA:** chapters 6, 9, 10.

### 31. Where do reports and live numbers get computed?

| Option | Wins when |
| --- | --- |
| **A.** A query on the main database or its replica | Data is small, questions are few, and one extra system is too much |
| **B.** Load it into a warehouse on a schedule | Analysts ask heavy, changing questions, and data minutes to hours old is fine, depending on the schedule |
| **C.** Compute it continuously from a stream | Someone or something acts within seconds: fraud, delivery times |

- **What decides:** how fast someone acts on it; size and variety of questions; harm to the main database; late and corrected data; team.
- **What flips it:** “it slows down orders” moves A to B; nobody acting on it before morning moves C to B.
- **Easily confused with:** 6 (enough when a copy of the database does the job; this asks where analysis should live); 10 (the store for the product itself); 32 (how the data gets there).
- **Sources:**
  - [Azure: analytical processing](https://learn.microsoft.com/en-us/azure/architecture/data-guide/relational-data/online-analytical-processing) (docs): heavy questions away from the transaction database, with older data.
  - [Azure: big data architectures](https://learn.microsoft.com/en-us/azure/architecture/databases/guide/big-data-architectures) (docs): batch for data at rest, streams for data in motion.
- **DDIA:** chapters 1, 4, 11, 12, 13.

### 32. How do we keep a second copy of the data in step?

| Option | Wins when |
| --- | --- |
| **A.** The program writes to both | The copy may be wrong until the next rebuild, and a rebuild is cheap |
| **B.** Read the database's own change log (change data capture) | Many tables must be copied, or the program cannot be changed |
| **C.** Write an event in the same transaction (outbox) | Others need business events, not raw rows, and we own the code |
| **D.** Rebuild the copy on a schedule | The data is small, and hours-old is fine |

- **What decides:** harm when the copies differ; can we change the program; how fresh; do readers need rows or events; who runs the pipeline.
- **What flips it:** the first copy found wrong with no way to tell since when moves A to B or C.
- **Easily confused with:** 8 (a cache can simply expire); 13 (telling, not copying; its outbox is the same tool); 22 (different steps, not the same data); 31 (what the copy is for); 39 (moving house, not keeping two homes).
- **Keep in mind:** C is the same outbox as 13 D, and often feeds a broker.
- **Sources:**
  - [Debezium: features](https://debezium.io/documentation/reference/stable/features.html) (docs): reading the log catches every change, quickly, with no change to the data model.
  - [Debezium: outbox](https://debezium.io/documentation/reference/stable/transformations/outbox-event-router.html) (docs): avoids a service's data and its events disagreeing.
  - [AWS: transactional outbox](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html) (docs): the double-write problem.
- **DDIA:** chapters 12, 13.

### 33. How long do we keep personal data, and in what form?

| Option | Wins when |
| --- | --- |
| **A.** Keep it in full | A law or an open contract requires it, such as invoices |
| **B.** Keep it for a stated time, then delete or summarise it | It is useful now, but only totals matter later |
| **C.** Don't collect it, or remove the person at the start | Nobody can name what it is for |

- **What decides:** the stated purpose; legal duties both ways; harm if it leaks; can every copy be found and deleted.
- **What flips it:** a legal duty to keep moves B to A; “it may be useful one day” moves A to C.
- **Easily confused with:** 12 (history as a design choice); 20 (splitting by date helps deletion).
- **Sources:**
  - [GDPR, Article 5](https://gdpr-info.eu/art-5-gdpr/) (law): collect the minimum, and keep it no longer than necessary.
  - [GDPR, Article 17](https://gdpr-info.eu/art-17-gdpr/) (law): the right to erasure, and its exceptions, such as a legal duty.
- **DDIA:** chapters 1, 14.

### 34. How reliable does this have to be?

| Option | Wins when |
| --- | --- |
| **A.** No promise: fix it in working hours | It is internal, and people can wait a day |
| **B.** A modest target, such as 99.9%, with an error budget | Customers notice, but about two hours of downtime a quarter does not lose them |
| **C.** A very high target, such as 99.99% or more | Each minute costs more than the extra engineering, and everything it can't work without can match |

- **What decides:** cost of a minute down; what users can notice; reliability of what we depend on; speed of change we give up.
- **What flips it:** a dependency at 99.9% that we can't work without rules out C; unspent error budget says release faster.
- **Easily confused with:** 30 (one way to reach a target); 35 (the most expensive way to reach it); 38 (what tells us that we miss it).
- **Sources:**
  - [Google SRE book, ch. 3](https://sre.google/sre-book/embracing-risk/) (docs): 100% is the wrong target; the next step up may cost 100× (2017); error budgets.
- **DDIA:** chapter 2.

### 35. What happens when a whole region goes down?

| Option | Wins when |
| --- | --- |
| **A.** Rebuild elsewhere from backups | Hours of downtime and some lost data are acceptable |
| **B.** A standby region, small or full size | Downtime must be minutes, and one region at a time can take the writes |
| **C.** Several regions live at once | Nearly no downtime is allowed, or users are far apart, and conflicting writes are solved |

- **What decides:** downtime and data loss allowed; cost of idle machines; can writes conflict; is the switch practised.
- **What flips it:** a data-loss limit of seconds rules out A; no answer to 28 rules out C.
- **Easily confused with:** 16 (copies that take writes, for speed); 25 (one dependency, not everything); 30 (one leader, not a region); 34 (sets the target first).
- **Sources:**
  - [AWS: disaster recovery options](https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html) (docs): four strategies, from backups to several live regions near zero recovery time.
- **DDIA:** chapters 2, 6.

### 36. How does a new version reach users?

| Option | Wins when |
| --- | --- |
| **A.** Stop, replace, start | A short break is fine, or two versions must never run together |
| **B.** Machine by machine (rolling) | Both versions can run side by side, and faults show quickly |
| **C.** A small share of traffic first (canary) | There is enough traffic to compare, and a bad release hurts many |
| **D.** Two full copies and a switch (blue-green) | Going back must be instant, and paying for both for a while is fine |

- **What decides:** can versions run together; traffic to learn from; how fast to go back; does the release change data; cost.
- **What flips it:** a database change the old version can't live with rules out B, C and D until it is split into compatible steps; too little traffic moves C to B or D.
- **Easily confused with:** 4 (whether callers survive the change); 38 (what wakes someone after a release); 39 (months and two systems, not hours and two versions).
- **Sources:**
  - [Google SRE workbook: canarying](https://sre.google/workbook/canarying-releases/) (docs): a partial, time-limited release compared with the rest.
  - [AWS Builders' Library: safe deployments](https://builder.aws.com/content/3ErTKQOTKc5NIw031UePBPxTQ6I/automating-safe-hands-off-deployments) (docs): growing waves, waiting time and automatic rollback.
  - [AWS Builders' Library: rollback safety](https://builder.aws.com/content/3F04j2yRAAMBuPSPs50xwXZqg01/ensuring-rollback-safety-during-deployments) (docs): splitting a format change into two compatible releases, so going back stays safe.
  - [Kubernetes: deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) (docs): replacing gradually or all at once.
- **DDIA:** chapter 5.

### 37. How do we have enough machines for the peak, and what do we pay for it?

| Option | Wins when |
| --- | --- |
| **A.** Pay for spare capacity all the time | Load jumps faster than machines start, or we must survive losing a zone |
| **B.** Add machines as load rises | Load climbs over many minutes, and machines start quickly |
| **C.** Add machines before a known peak | The peak has a time: lunch, payday, a match |

- **What decides:** how fast load rises; how fast a machine is ready; is the peak predictable; cost of idle; can the database follow.
- **What flips it:** slow-starting servers move B to C or A; a database at its limit makes all three useless.
- **Easily confused with:** 1 (a new design, not more machines); 27 (what gives until capacity arrives).
- **Sources:**
  - [AWS: predictive scaling](https://docs.aws.amazon.com/autoscaling/ec2/userguide/ec2-auto-scaling-predictive-scaling.html) (docs): for repeating peaks and slow starts, against reacting to load.
  - [AWS: scheduled scaling](https://docs.aws.amazon.com/autoscaling/ec2/userguide/ec2-auto-scaling-scheduled-scaling.html) (docs): for load changes known in advance.
  - [AWS Builders' Library: static stability](https://builder.aws.com/content/3K9SiqiJ369TGkkGzqPM95BuYWI/static-stability-using-availability-zones) (docs): machines already running when a zone fails: 50% extra over three zones (2019).
- **DDIA:** chapter 2.

### 38. What wakes someone at night, and what can wait?

| Option | Wins when |
| --- | --- |
| **A.** Wake someone for what users feel: errors, slow answers | People depend on it at all hours, and there is enough traffic to tell a fault from noise |
| **B.** Wake someone for a cause, before users feel it: a disk nearly full | The cause always ends in harm, soon, and someone can still stop it |
| **C.** A ticket or a dashboard, and nobody wakes | It can wait until morning, or nobody could do anything at night |

- **What decides:** are users hurt now, or certain to be soon; can someone act on it; can it wait; how many alarms the team already ignores; enough traffic to see a pattern.
- **What flips it:** a cause alarm that people have learned to ignore moves B to C; a noisy alarm on what users feel needs a better threshold, not a ticket; a cause that has led to an outage every time moves C to B; with a few requests an hour, A needs help, such as artificial traffic or grouping small services.
- **Easily confused with:** 34 (sets the target; this watches it); 36 (a bad release is caught by comparing, often before anyone is woken).
- **Sources:**
  - [Google SRE book, ch. 6](https://sre.google/sre-book/monitoring-distributed-systems/) (docs): put most effort into symptoms; for causes, only very definite and very imminent ones.
  - [Google SRE workbook: alerting on SLOs](https://sre.google/workbook/alerting-on-slos/) (docs): fast loss of the error budget pages someone, slow loss makes a ticket; low traffic needs other methods.
- **DDIA:** chapter 2.

### 39. How do we move from the old system to the new one?

| Option | Wins when |
| --- | --- |
| **A.** All at once, on a set date | The system is small, or old and new can't both be live, and a failed switch can be undone or borne |
| **B.** Piece by piece, with old and new both serving | The system is large or risky, requests can be sent to either side, and the old one may live on for a long time |
| **C.** Run both on the same requests and compare, then switch | A wrong result is costly, the old answers can be trusted, and running the work twice does no harm |

- **What decides:** size; can requests be sent to either side; what a failed switch costs, and can it be undone; are old answers right; cost of running both.
- **What flips it:** requests that can't be redirected or copied rule out B and C; work that charges or sends something rules out C unless the second run is held back; an old system that must go soon moves B to A.
- **Easily confused with:** 4 (the callers stay and the contract changes; here the system behind it changes); 14 (the shape to end up with, not the way there); 32 (keeps old and new data in step on the way); 36 (a new version of the same system, over hours, not months).
- **Also accepted:** C inside B, comparing each piece before it switches, when the system is large and a wrong result is costly.
- **Sources:**
  - [Azure: strangler fig](https://learn.microsoft.com/en-us/azure/architecture/patterns/strangler-fig) (docs): replacing piece by piece, and when it doesn't fit: small systems, or requests that can't be intercepted.
  - [GitHub: move fast and fix things](https://blog.github.com/engineering/engineering-principles/move-fast/) (essay): old and new code run on live requests; users always get the old answer, and differences are logged.
  - [TSB bank, 2018 (UK regulator, 2022)](https://www.fca.org.uk/news/press-releases/tsb-fined-48m-operational-resilience-failings) (postmortem): what a failed move costs: the new platform failed at once, and normal business returned only in December. It does not say the move was all at once, so it is no proof against A.

## The control decisions in detail

Never taught. They are here so that no episode or note teaches them by accident.

### 90. What kind of id do new records get?

| Option | Wins when |
| --- | --- |
| **A.** A counter from the database | One database hands them out, and ids are not shown outside |
| **B.** A random id (UUID version 4) | Many places create ids, and an id must reveal nothing |
| **C.** A random id that sorts by time (UUID version 7) | Many places create ids, the table is large, and showing the creation time is fine |

- **What decides:** who creates ids; table size and write rate; may an id reveal order or time.
- **Watch for:** 20 teaches that a key which grows with time makes a hot spot, which is close to option C. So 6, 20 and 23 must not compare kinds of ids.
- **Sources:**
  - [RFC 9562](https://www.rfc-editor.org/rfc/rfc9562) (docs): version 4 is poor for database indexes; version 7 sorts by time.

### 91. How does a long list get split into pages?

| Option | Wins when |
| --- | --- |
| **A.** Page numbers (offset) | Lists are short, and people jump to a page |
| **B.** “After this item” (cursor) | Lists are long or change while being read |
| **C.** A file made in the background | Someone wants everything |

- **What decides:** list length; does it change; jumping or scrolling; person or program.
- **Watch for:** 3, 4 and 6 must not use paging as an example.
- **Sources:**
  - [PostgreSQL: LIMIT and OFFSET](https://www.postgresql.org/docs/current/queries-limit.html) (docs): a large offset may be slow, because skipped rows are still computed.

### 92. Where does the proof that a user is signed in live?

| Option | Wins when |
| --- | --- |
| **A.** A session kept on the server | Access must end at once, and one system checks it |
| **B.** A signed token that carries everything (such as JWT) | Many services check it, and waiting some minutes for it to expire is fine |
| **C.** A short token plus a stored one to renew it | Many services check it, and access must end within minutes |

- **What decides:** how fast access must end; how many services check; cost of a lookup.
- **Watch for:** 7, 8, 18 and 25 must not use sessions, tokens or access rights as examples.
- **Sources:**
  - [OWASP: JSON Web Tokens](https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_Cheat_Sheet.html) (docs): ending a token early needs a stored list, which gives up being stateless.

### 93. What do we store for the time of a future event?

| Option | Wins when |
| --- | --- |
| **A.** The exact moment (UTC) | The moment is the same for everyone: a live broadcast, a job a machine runs |
| **B.** The local time plus the name of its time zone | People turn up by the clock on the wall there: an appointment, a class |
| **C.** A plain date or time, with no zone | It means the same reading of the clock wherever you are: a birthday, a public holiday |

- **What decides:** is it tied to one place; what should happen when that place changes its clock rules; do people or machines act on it.
- **Watch for:** pre-ordered meals and opening hours in the story must not explain time zones or clock changes. 31's daily reports and 37's scheduled peaks stay in one country.
- **Sources:**
  - [W3C: dates, times and time zones](https://www.w3.org/TR/timezone/) (docs): a future event needs its zone, not only the offset, to work out the local time; zone rules can change; when to use a time without a zone.
  - [RFC 5545, calendars](https://www.rfc-editor.org/rfc/rfc5545) (docs): the same three forms: without a zone, in UTC, and local time with a zone.

### 94. Which way do large uploads travel?

| Option | Wins when |
| --- | --- |
| **A.** Through our servers | Files are small, or must be checked before they are stored |
| **B.** Straight to file storage, with a signed link | Files are large or many, and checking afterwards is fine |
| **C.** Straight to storage in parts that can resume | Files are very large, or connections drop |

- **What decides:** file size; must it be checked first; connection quality; server cost.
- **Sources:**
  - [AWS S3: uploads with presigned URLs](https://docs.aws.amazon.com/AmazonS3/latest/userguide/PresignedUrlUploadObject.html) (docs): a client can upload without credentials, for a limited time.
  - [AWS S3: multipart upload](https://docs.aws.amazon.com/AmazonS3/latest/userguide/mpuoverview.html) (docs): parts can be paused, resumed and sent again; advised from 100 MB (2026).
