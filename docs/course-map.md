# Course map: the decisions

The course teaches complete system design in **82 decisions** over 18 units, with **118 concept
notes with practice** for topics that have no fork of their own, or one too small for a decision. Unit
19 mixes them, and a closing unit teaches five more that nobody mentions before the final test. This
page fixes the list: the [ladders](ladders/README.md), scenarios and the story build on it.

- **The basics come first.** Units 1–9 hold 43 decisions and are useful on their own: with them
  you can follow and question the design of an ordinary system.
- **Contested** means experts split even when they see the same facts. The course teaches the split,
  not one right answer.
- **Numbers** are names, not an order: the result code uses them (`W12.19` means decisions 12 and 19).
  They are fixed once this page is on `main`. Free numbers: 78, 80–89 and 99.
- **Notes** are named N1, N2 and so on, for this page only: the result code never carries them. Each
  comes back in reviews with its own practice; the table shows one example. A note with no source here
  has only the book as its pointer, or none: it must find a source of its own before it is written.
  “Only for” marks a source that covers one part of its note: the rest needs another.
- **What moves fast,** all of units 17 and 18, carries the date it was last checked, and is checked
  again after six months. So do 33, 65 and 66, which rest on laws.

## The list

### Unit 1: Scale and choosing

| No. | Decision | Options |
| --- | --- | --- |
| [1](#1-how-much-scale-do-we-design-for-now) | How much scale do we design for now? | today's load / about 10× / the final scale |
| [2](#2-do-we-build-it-rent-it-as-a-managed-service-or-run-open-source-ourselves) | Do we build it, rent it as a managed service, or run open source ourselves? **Contested** | build / managed service / run it ourselves |
| [79](#79-do-we-bring-in-a-new-technology-or-use-what-we-already-run) | Do we bring in a new technology, or use what we already run? | use what we run / add the new one beside it / replace the old one |
| [34](#34-how-reliable-does-this-have-to-be) | How reliable does this have to be? | best effort / a modest target / a very high target |

| Note | Concept note with practice | Practice, for example |
| --- | --- | --- |
| N1 | What to ask before drawing anything ([Google SRE book, ch. 4](https://sre.google/sre-book/service-level-objectives/), only for what users need) | “Build us a booking system”: which three answers would change the design most? |
| N2 | Challenging a design, and writing down why it was chosen ([Microsoft](https://learn.microsoft.com/en-us/azure/well-architected/architect-role/architecture-decision-record), only for writing the decision down) | Which one assumption, if wrong, ruins this design, and how could we test it this week? |
| N3 | What an average hides ([The Tail at Scale, 2013](https://www.barroso.org/publications/TheTailAtScale.pdf); [Google SRE book, ch. 4](https://sre.google/sre-book/service-level-objectives/)) | A page makes 20 calls and 1 in 100 is slow: how many page views are slow? |
| N4 | Estimating with round numbers | Orders a day to requests per second at the peak, and to a year of storage |
| N5 | A fault is not yet a failure: disks, software, people ([Why Do Internet Services Fail, 2003](https://www.usenix.org/legacy/event/usits03/tech/full_papers/oppenheimer/oppenheimer_html/index.html); [Google storage, 2010](https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/36737.pdf)) | Two copies on machines bought and updated together: what can still stop both? |
| N6 | How machines share work: memory, disk or nothing | Why does a second machine on the same disk not help when the disk is the limit? |
| N7 | Easy to run ([Designing Internet-Scale Services, 2007](https://www.usenix.org/legacy/event/lisa07/tech/full_papers/hamilton/hamilton_html/index.html)) | Which of two designs can someone new keep running on a bad night? |
| N8 | Simple, and easy to change | Two designs do the same: which one can be explained in five minutes, and which one is easier to undo? |
| N9 | The original and what is worked out from it ([Azure: materialized view](https://learn.microsoft.com/en-us/azure/architecture/patterns/materialized-view)) | Two stores disagree: which one is right, and which can be built again? |
| N10 | Cloud databases that keep storage and computing apart ([Aurora](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/Aurora.Overview.StorageReliability.html); [Neon](https://neon.com/docs/introduction/architecture-overview)) | What can now grow by itself, and what must now cross the network? |
| N11 | Leaving a vendor, or using several clouds ([UK regulator, 2025](https://assets.publishing.service.gov.uk/media/688b20e6ff8c05468cb7b120/summary_of_final_decision.pdf)) | Which parts of this design would have to be rewritten to move? |

### Unit 2: APIs

| No. | Decision | Options |
| --- | --- | --- |
| [3](#3-what-style-of-api-do-we-offer-rest-grpc-or-graphql) | What style of API do we offer: REST, gRPC or GraphQL? | REST / gRPC / GraphQL |
| [4](#4-how-do-we-change-an-api-that-others-already-use) | How do we change an API that others already use? | only add / keep versions / change together |
| [5](#5-how-does-an-outside-system-or-a-screen-learn-that-something-changed) | How does an outside system or a screen learn that something changed? | ask repeatedly / webhook / open connection |
| [91](#91-how-does-a-long-list-get-split-into-pages) | How does a long list get split into pages? | page numbers / “after this item” / a file made in the background |

| Note | Concept note with practice | Practice, for example |
| --- | --- | --- |
| N12 | Text and binary formats, and formats tied to one language ([RFC 8259, JSON](https://www.rfc-editor.org/rfc/rfc8259), [Python: pickle](https://docs.python.org/3/library/pickle.html)) | A number with 20 digits is sent as JSON: what might the other side read? |
| N13 | How old and new readers still understand each other ([Protobuf](https://protobuf.dev/programming-guides/proto3/), [Avro](https://avro.apache.org/docs/1.12.0/specification/)) | An old reader meets a new field: what happens in JSON, Protobuf and Avro? |
| N14 | Slow work: answer at once with a job to ask about ([Azure](https://learn.microsoft.com/en-us/azure/architecture/patterns/asynchronous-request-reply)) | A report takes four minutes: what does the first answer contain? |
| N15 | One front door, or one for each kind of app ([Azure: backends for frontends](https://learn.microsoft.com/en-us/azure/architecture/patterns/backends-for-frontends)) | The phone app needs a smaller answer: who changes what? |
| N16 | What a connection costs before the first byte ([RFC 9000, QUIC](https://www.rfc-editor.org/rfc/rfc9000.html)) | A phone 200 ms away opens a new connection for each picture: where does the time go? |

### Unit 3: Traffic and caching

| No. | Decision | Options |
| --- | --- | --- |
| [9](#9-how-are-requests-spread-over-our-servers) | How are requests spread over our servers? | by connection / by request, in turn / to the least busy / by key |
| [6](#6-how-do-we-make-reads-fast-for-hot-data) | How do we make reads fast for hot data? | cache with expiry / write-through cache / read replicas / precomputed view / tune the database |
| [7](#7-where-does-the-cached-copy-live) | Where does the cached copy live? | browser or CDN / shared cache / inside each server |
| [8](#8-how-does-a-cached-copy-get-corrected-when-the-data-changes) | How does a cached copy get corrected when the data changes? | expiry / delete on write / versioned key / serve old, refresh behind |

| Note | Concept note with practice | Practice, for example |
| --- | --- | --- |
| N17 | What a full cache throws away ([Redis](https://redis.io/docs/latest/develop/reference/eviction/)) | A nightly report reads everything once: what does it push out of the cache? |
| N18 | What a health check should test ([AWS Builders' Library](https://builder.aws.com/content/3Ev53O39izHCtWLzp4XU6t8PC1O/implementing-health-checks)) | The check also asks the shared database, which is slow today: how many servers leave at once? |
| N19 | How a request finds a healthy region ([Google SRE book, ch. 19](https://sre.google/sre-book/load-balancing-frontend/)) | A region dies, and the old address lives on in caches: who is still sent there? |

### Unit 4: Storing data

| No. | Decision | Options |
| --- | --- | --- |
| [10](#10-which-kind-of-database-holds-this-data) | Which kind of database holds this data? | relational / document / wide-column or key-value / search engine beside it / graph |
| [11](#11-which-index-does-this-query-need) | Which index does this query need? | none / one for this filter / one that answers the whole query / partial |
| [42](#42-do-we-store-a-fact-once-or-copy-it-to-where-it-is-read) | Do we store a fact once, or copy it to where it is read? | once / copied and kept up to date / copied and frozen |
| [41](#41-how-should-the-storage-engine-write-to-disk) | How should the storage engine write to disk? | update in place / append and merge / keep it all in memory |
| [12](#12-do-we-keep-only-the-current-state-or-every-change) | Do we keep only the current state, or every change? **Contested** | current state / state plus history / events as the source |
| [90](#90-what-kind-of-id-do-new-records-get) | What kind of id do new records get? | a counter from the database / a random id / a random id that sorts by time |

| Note | Concept note with practice | Practice, for example |
| --- | --- | --- |
| N20 | Things and links: graph databases and their questions | “Friends of friends who like this”: what is a point here, and what is a link? |
| N21 | Following links in SQL, or with rules | The number of steps isn't known: how does a query call itself, and what stops it? |
| N22 | Facts in three parts | “Tallinn is in Estonia”: what are the three parts, and what does that make easy to join? |
| N23 | Files: in the database, or beside it ([To BLOB or not to BLOB, 2006](https://arxiv.org/pdf/cs/0701168)) | A menu photo sits in the row, or only its address does: what does each do to backups and to deleting? |
| N24 | Tables that only grow ([PostgreSQL](https://www.postgresql.org/docs/current/ddl-partitioning.html)) | Nobody reads rows older than a year: what makes removing them take a second instead of a night? |

### Unit 5: Services and messages

| No. | Decision | Options |
| --- | --- | --- |
| [13](#13-how-does-a-service-tell-other-parts-of-the-system-about-an-event) | How does a service tell other parts of the system about an event? | direct call / queue or pub/sub / event log / outbox table |
| [14](#14-one-application-or-several-services) | One application or several services? **Contested** | one application / one with strict modules / separate services |
| [15](#15-how-strictly-do-we-control-the-format-of-messages-and-stored-data) | How strictly do we control the format of messages and stored data? | free JSON / schema in code / registry that blocks |
| [39](#39-how-do-we-move-from-the-old-system-to-the-new-one) | How do we move from the old system to the new one? | all at once / piece by piece / run both and compare |

| Note | Concept note with practice | Practice, for example |
| --- | --- | --- |
| N25 | How an event log keeps order, place and history | Three partitions and four consumers of one group: what does the fourth do? |
| N26 | A message that keeps failing: stop, skip or set aside ([Amazon SQS](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html)) | Order matters for this customer, and message 7 can't be read: what happens to message 8? |
| N27 | Processes that survive a crash halfway | The program dies after step 3 of 5: what must be stored for step 4 to run once? |
| N28 | Work that must start at a set time ([Google SRE book, ch. 24](https://sre.google/sre-book/distributed-periodic-scheduling/)) | The machine that starts the nightly job was down at that moment: does the job run late, or not at all? |
| N29 | Where retries, encryption and tracing between services live ([Azure: sidecar](https://learn.microsoft.com/en-us/azure/architecture/patterns/sidecar)) | Six services in three languages each need the same retry rule: one library each, or a helper beside each service? |
| N30 | How services find each other ([Envoy](https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/upstream/service_discovery)) | A server is gone but still in the list: who notices, and how soon? |

### Unit 6: Who may do what

| No. | Decision | Options |
| --- | --- | --- |
| [92](#92-where-does-the-proof-that-a-user-is-signed-in-live) | Where does the proof that a user is signed in live? | a session kept on the server / a signed token that carries everything / a short token plus a stored one |
| [43](#43-how-do-people-prove-who-they-are-when-they-sign-in) | How do people prove who they are when they sign in? | our own passwords / passkeys / an outside identity provider |
| [44](#44-where-is-the-main-permission-check) | Where is the main permission check? | at the gateway / in the service / in the database / one shared set of rules |
| [46](#46-how-do-we-describe-who-may-do-what) | How do we describe who may do what? | roles / rules about attributes / relationships |
| [47](#47-how-does-one-service-know-that-another-is-allowed-to-call-it) | How does one service know that another is allowed to call it? | the private network / a shared key / an identity of its own |

| Note | Concept note with practice | Practice, for example |
| --- | --- | --- |
| N31 | Hashing, encrypting, signing: what each one promises ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html)) | The list of passwords leaked: why does it matter that they were hashed slowly and not encrypted? |
| N32 | Letting another company's app act for a user ([RFC 6749, OAuth](https://www.rfc-editor.org/rfc/rfc6749.html)) | A restaurant's till wants to read its orders from us: why must the owner never type our password into it? |
| N33 | Where secrets live and how they are replaced ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)) | A key leaked an hour ago: what must be true for replacing it to take minutes? |
| N34 | Thinking like an attacker before building ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html)) | For one new form field: what could someone type that we did not plan for? |
| N35 | Input that turns into a command ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Injection_Prevention_Cheat_Sheet.html)) | A search box takes any text: what keeps that text from being run by the database, or by the next reader's browser? |
| N36 | Bots and abuse ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Credential_Stuffing_Prevention_Cheat_Sheet.html), only for stolen passwords) | A thousand sign-ins a minute, each with another name and a right password from somewhere else: what is happening? |
| N37 | Code we did not write ([SLSA](https://slsa.dev/spec/v1.2/threats-overview)) | A small library we use is taken over: which of our systems run it? |
| N38 | Proof of who did what ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)) | An administrator can edit the log of what administrators did: what is it worth? |
| N39 | Noticing a break-in, and the first day after it ([NIST SP 800-61, 2025](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-61r3.pdf)) | A key was used from an unknown place last night: what do we shut, what do we keep as proof, and who must be told? |
| N40 | How our own people get to see customers' data ([Microsoft](https://learn.microsoft.com/en-us/azure/security/fundamentals/customer-lockbox-overview)) | Someone in support can open any account at any time: what should have to happen first? |

### Unit 7: When things are slow or full

| No. | Decision | Options |
| --- | --- | --- |
| [24](#24-a-call-got-no-answer-in-time-what-do-we-do) | A call got no answer in time. What do we do? | give up / retry with limits / do it later / ask a second copy |
| [25](#25-something-we-depend-on-is-down-what-does-the-user-get) | Something we depend on is down. What does the user get? **Contested** | an error / the page without it / another path or an older answer |
| [26](#26-where-does-a-limit-on-one-caller-belong-and-what-does-it-count) | Where does a limit on one caller belong, and what does it count? | at the edge / at the gateway per customer / inside the service |
| [27](#27-more-work-arrives-than-we-can-do-what-gives) | More work arrives than we can do. What gives? | queue it / refuse some early / do less for each |
| [48](#48-how-far-may-one-failure-spread) | How far may one failure spread? | everything shared / separate pools / separate full copies (cells) |

| Note | Concept note with practice | Practice, for example |
| --- | --- | --- |
| N41 | Ways to count for a limit ([AWS Builders' Library](https://builder.aws.com/content/3Eupj3d2bo4fEvlzYbICMZNhQ3B/fairness-in-multi-tenant-systems)) | 100 a minute, counted per clock minute: how many can pass in two seconds? |
| N42 | Why silence tells you so little | No answer came: list what may have happened to the request |
| N43 | What a connection promises, and why delay has no upper limit | Everything sent was confirmed as received: has the other program done the work? |
| N44 | Part of it works, part does not | Why can a supercomputer stop and start again, but a shop can't? |

### Unit 8: Running and changing it

| No. | Decision | Options |
| --- | --- | --- |
| [50](#50-what-does-our-code-run-on) | What does our code run on? | virtual machines / containers on a cluster / a platform that runs containers / functions |
| [36](#36-how-does-a-new-version-reach-users) | How does a new version reach users? | all at once / machine by machine / a small share first / two full copies |
| [51](#51-how-do-we-change-the-shape-of-a-table-that-is-in-use) | How do we change the shape of a table that is in use? | one direct change / in steps, old and new together / rebuild a copy and swap |
| [45](#45-how-do-we-get-data-back-after-someone-destroys-it) | How do we get data back after someone destroys it? | nightly copies / back to any moment / either, plus a copy out of reach |
| [52](#52-what-do-we-record-so-that-we-can-find-the-cause-of-a-problem) | What do we record so that we can find the cause of a problem? **Contested** | numbers / log lines / traces across services |
| [38](#38-what-wakes-someone-at-night-and-what-can-wait) | What wakes someone at night, and what can wait? | what users feel / a cause before it hurts / a ticket or dashboard |

| Note | Concept note with practice | Practice, for example |
| --- | --- | --- |
| N45 | Switching a feature on is not releasing code ([Google Cloud, June 2025](https://status.cloud.google.com/incidents/ow5i3PPK96RduMcb1SsW)) | A flag from two years ago is used again: what could wake up? |
| N46 | Environments written down as code ([Microsoft](https://learn.microsoft.com/en-us/devops/deliver/what-is-infrastructure-as-code)) | Someone fixed the live system by hand: what will the next automatic change do? |
| N47 | Breaking it on purpose ([Principles of Chaos Engineering, 2019](https://principlesofchaos.org/)) | Which failure do we expect to survive but have never tried? |
| N48 | Checking a design before it is built: models and random faults ([Amazon, 2014](https://lamport.azurewebsites.net/tla/formal-methods-amazon.pdf)) | Two steps can happen in either order: how would a program find the one order that breaks our rule? |
| N49 | Learning from an outage without blame ([Google SRE book, ch. 15](https://sre.google/sre-book/postmortem-culture/)) | “The engineer typed the wrong command”: what is the next question? |
| N50 | Did the change help? Comparing two groups ([Controlled Experiments on the Web, 2007](https://exp-platform.com/Documents/GuideControlledExperiments.pdf)) | Sales rose after the release, and so did the holidays: what do we compare with? |

### Unit 9: Doing it exactly right

| No. | Decision | Options |
| --- | --- | --- |
| [21](#21-how-do-we-stop-two-requests-from-spoiling-each-others-change) | How do we stop two requests from spoiling each other's change? | one atomic step / lock the row / check a version / serializable |
| [22](#22-how-do-we-keep-one-business-step-correct-across-several-services) | How do we keep one business step correct across several services? | one database / two-phase commit / saga with a conductor / saga by events |
| [23](#23-how-do-we-make-sure-a-retry-does-not-do-it-twice) | How do we make sure a retry does not do it twice? | safe by nature / key stored with the change / platform's exactly-once mode / send once, accept loss |
| [29](#29-how-do-we-make-sure-only-one-worker-does-this) | How do we make sure only one worker does this? | database rule / lock with a time limit / lock plus rising number |
| [49](#49-must-this-rule-never-be-broken-or-may-we-break-it-and-repair-it) | Must this rule never be broken, or may we break it and repair it? | check before confirming / reserve for a while / confirm and repair |

| Note | Concept note with practice | Practice, for example |
| --- | --- | --- |
| N51 | What the weaker isolation levels let through | Each statement sees only finished changes: how can a report still add up to the wrong total? |
| N52 | Reading from a picture of one moment | A backup runs for an hour while orders come in: what must it see, and who pays for that? |
| N53 | One at a time, for real | All changes run one after another on one core: what must be true of each of them? |
| N54 | Acting as if one at a time, by waiting | Two people read, then both want to write: who waits, and how do they end up waiting for each other? |
| N55 | Acting as if one at a time, by checking at the end | Nobody waits, but some must start again: when does that get slower than waiting? |
| N56 | Two-phase commit from the inside | The coordinator dies after everyone said yes: who may do what? |
| N57 | A guarantee must reach from end to end | The network never sends twice, but the person presses twice: who catches it? |
| N58 | Money: amounts, currencies and card numbers ([Stripe, on currencies](https://docs.stripe.com/currencies); [Stripe, on card numbers](https://docs.stripe.com/security/guide)) | A price of 1000 arrives: which currency is it, and is it ten or a thousand? |
| N59 | Checking that the data is still right | Payments and orders should add up: how soon would we know that they don't? |

### Unit 10: Apps and real time

| No. | Decision | Options |
| --- | --- | --- |
| [53](#53-what-do-people-run-pages-from-the-server-an-app-in-the-browser-or-an-installed-app) | What do people run: pages from the server, an app in the browser, or an installed app? | pages from the server / app in the browser / installed app |
| [54](#54-what-can-people-do-with-no-connection) | What can people do with no connection? | nothing / read what was saved / work, and send it later |
| [55](#55-many-people-watch-the-same-thing-live-how-does-each-change-reach-them) | Many people watch the same thing live. How does each change reach them? | every change to everyone / a summary every moment / watchers fetch a shared copy |
| [56](#56-how-does-video-reach-the-people-who-watch-it) | How does video reach the people who watch it? | one file / short pieces in several qualities / a live two-way connection |
| [94](#94-which-way-do-large-uploads-travel) | Which way do large uploads travel? | through our servers / straight to file storage / straight to storage, in parts that can resume |

| Note | Concept note with practice | Practice, for example |
| --- | --- | --- |
| N60 | What a device may decide ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html)) | The app says the discount is 90%: what does the server check, and what can it leave to the app? |
| N61 | Holding a million open connections ([Slack, a first-hand account](https://slack.engineering/real-time-messaging/), only for which server holds whom) | One of twenty servers restarts: where do its 50,000 people go, and all in the same second? |
| N62 | One picture in many sizes ([web.dev](https://web.dev/articles/image-cdns)) | Four sizes for each picture, and most pictures are never opened: make them all now, or when asked? |
| N63 | Merging edits by several people ([Conflict-free replicated data types, 2018](https://arxiv.org/abs/1805.06358)) | Two people type in the same sentence offline: what must both screens show later? |
| N64 | One app for each kind of phone, or one shared code base ([Shopify, 2025, a first-hand account](https://shopify.engineering/five-years-of-react-native-at-shopify)) | Two small teams keep building the same screen twice: what would sharing gain, and what would it cost? |
| N65 | Reaching a person: push, SMS or email ([Apple](https://developer.apple.com/documentation/usernotifications/sending-notification-requests-to-apns)) | The push message never came: what does the app do the next time it opens, and what deserves an SMS? |

### Unit 11: Search, feeds and places

| No. | Decision | Options |
| --- | --- | --- |
| [57](#57-do-we-search-by-words-by-meaning-or-both) | Do we search by words, by meaning, or both? | words / meaning / both, then joined |
| [58](#58-how-do-we-find-what-is-nearby) | How do we find what is nearby? | check a box / an index for places / grid cells as keys |
| [40](#40-do-we-prepare-each-persons-feed-when-something-is-posted-or-when-they-open-it) | Do we prepare each person's feed when something is posted, or when they open it? | when posted / when opened / mixed |
| [59](#59-what-decides-the-order-of-results-and-suggestions) | What decides the order of results and suggestions? | one simple rule / a hand-made score / a trained model |

| Note | Concept note with practice | Practice, for example |
| --- | --- | --- |
| N66 | How text search finds and ranks ([BM25 and beyond, 2009](https://www.staff.city.ac.uk/~sbrp622/papers/foundations_bm25_review.pdf)) | Why does a rare word count for more than a common one? |
| N67 | Find candidates first, then order them ([Google](https://developers.google.com/machine-learning/recommendation/overview/types)) | A million dishes, and 200 ms: what may a slow, clever score be spent on? |
| N68 | Suggestions while typing ([Elastic](https://www.elastic.co/docs/reference/elasticsearch/mapping-reference/search-as-you-type)) | Someone types “piz”: what was prepared before they came? |
| N69 | Match now, or wait a few seconds and match many ([Uber, a first-hand account](https://www.uber.com/us/en/marketplace/matching/)) | The nearest courier is free now, but a better pairing exists for three orders together: how long do we wait? |
| N70 | Nearest match: exact or good enough ([pgvector](https://github.com/pgvector/pgvector)) | A faster index misses 5 in 100: when does nobody notice? |

### Unit 12: Copies of the data

| No. | Decision | Options |
| --- | --- | --- |
| [16](#16-how-many-copies-accept-writes) | How many copies accept writes? | one leader / a leader per region / any copy |
| [17](#17-does-a-write-wait-until-the-copies-have-it) | Does a write wait until the copies have it? | don't wait / wait for one / wait for a majority |
| [18](#18-how-fresh-must-this-read-be) | How fresh must this read be? | any copy / at least my own writes / always the latest |
| [28](#28-two-places-changed-the-same-thing-without-seeing-each-other-which-change-stays) | Two places changed the same thing without seeing each other. Which change stays? | the last / merge / keep both and ask / one home per record |
| [30](#30-who-decides-that-the-leader-is-dead) | Who decides that the leader is dead? | no one: restart or restore / a person / a majority vote |

| Note | Concept note with practice | Practice, for example |
| --- | --- | --- |
| N71 | How a copy is made and catches up | A new copy is added to a live database: where does it start reading? |
| N72 | Counting votes for reads and writes | Three copies, write to two, read from two: which stale read can still happen? |
| N73 | Telling “later” from “at the same time” | Two carts, neither built on the other: how would the store know? |
| N74 | Two kinds of clock, and how wrong they are | A clock is set back by two seconds: which of our timeouts and “latest wins” rules break? |
| N75 | A program that stops and does not notice | It freezes for 15 seconds and wakes up: what does it still believe? |
| N76 | Order without a clock | Message B answers A: how can its number be higher on every machine? |
| N77 | Acting as if there were one copy, and who needs that | One reader has seen the new value: may the next reader still see the old one? |
| N78 | What acting as one copy costs | The link between two regions is cut: what must one side refuse? |
| N79 | How machines agree by vote | Five machines, two lost: can they decide? And with three lost? |
| N80 | One problem in many dresses | A lock, a leader, one order for all messages: why does solving one of them solve the others? |
| N81 | A small, careful store for shared decisions | Which of these belongs in it: the leader's name, or every order? |
| N82 | What we assume about machines and networks | Which assumption does this design break first: about delay, or about crashes? |
| N83 | Machines that lie | A phone sends a false position: is that this problem, or one that a check on the server solves? |

### Unit 13: Splitting the data

| No. | Decision | Options |
| --- | --- | --- |
| [19](#19-do-we-split-the-database-over-several-machines) | Do we split the database over several machines? **Contested** | a bigger machine / some tables in their own database / shard |
| [20](#20-what-do-we-split-the-data-by) | What do we split the data by? | customer / hashed id / range / combined key |
| [60](#60-how-far-apart-do-we-keep-our-customers-data) | How far apart do we keep our customers' data? **Contested** | shared tables / a database each / a full copy of the system each |

| Note | Concept note with practice | Practice, for example |
| --- | --- | --- |
| N84 | Moving shards, and finding them again | A shard moved a second ago: what happens to a request sent to the old place? |
| N85 | One record that everybody changes ([DynamoDB](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-sharding.html)) | A counter of likes for one post: how do ten smaller counters help, and what do they cost the reader? |
| N86 | An index over data that is split | A search by email, but split by customer: ask every shard, or keep a second index? |

### Unit 14: Surviving, and what it costs

| No. | Decision | Options |
| --- | --- | --- |
| [35](#35-what-happens-when-a-whole-region-goes-down) | What happens when a whole region goes down? | restore elsewhere / standby region / all regions live |
| [37](#37-how-do-we-have-enough-machines-for-the-peak-and-what-do-we-pay-for-it) | How do we have enough machines for the peak, and what do we pay for it? | spare capacity / follow the load / follow the clock |
| [63](#63-the-bill-is-too-high-what-do-we-change) | The bill is too high. What do we change? | nothing / pay less for the same / use less / a cheaper design |

| Note | Concept note with practice | Practice, for example |
| --- | --- | --- |
| N87 | Load testing: finding what breaks first ([Google SRE book, ch. 22](https://sre.google/sre-book/addressing-cascading-failures/)) | Friday brings ten times the orders: what do we send at the system on Tuesday, and what do we watch until it breaks? |
| N88 | The database runs out of connections ([AWS](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/rds-proxy.html)) | Two hundred new servers start at once, and each opens 20 connections: what does the database do, and what can stand in between? |

### Unit 15: Data that flows

| No. | Decision | Options |
| --- | --- | --- |
| [31](#31-where-do-reports-and-live-numbers-get-computed) | Where do reports and live numbers get computed? | the main database / batch into a warehouse / stream |
| [61](#61-what-runs-this-big-job-over-our-data) | What runs this big job over our data? | one machine / a query in the warehouse / a cluster over files |
| [32](#32-how-do-we-keep-a-second-copy-of-the-data-in-step) | How do we keep a second copy of the data in step? | write both / read the database's log / outbox / rebuild |
| [62](#62-events-can-arrive-late-when-do-we-call-a-total-final) | Events can arrive late. When do we call a total final? | after a fixed wait / publish now, correct later / drop what comes late |

| Note | Concept note with practice | Practice, for example |
| --- | --- | --- |
| N89 | Counting roughly ([Redis](https://redis.io/docs/latest/develop/data-types/probabilistic/hyperloglogs/)) | Unique visitors over a year, within 1 in 100: what no longer has to be kept? |
| N90 | Facts and their descriptions: tables for analysis | Which numbers go in the fact table, and what is one row? |
| N91 | Storing by column | A sum over one of 100 columns: how much is read each way? |
| N92 | Running one question over a billion rows | Why is handling a thousand values at a time faster than one row at a time? |
| N93 | Tables turned into grids of numbers | Ratings by person and film: why does a grid of mostly empty cells need care? |
| N94 | Shared storage for very large files | A million tiny files: why does the job crawl? |
| N95 | Who runs the pieces of a big job | One of 200 pieces dies in the last minute: what is done again? |
| N96 | From MapReduce to newer engines | Five steps, each writing its result to disk: what does an engine that sees all five save? |
| N97 | Bringing rows with the same key together | One key holds half of the rows: which machine finishes last? |
| N98 | Putting a job's results in front of users | The nightly job writes straight into the live database: who feels it? |
| N99 | Working out the past again | The formula was wrong for a month: from what do we compute it again? |
| N100 | Joining a stream with something else | Yesterday's order meets today's price list: which price is used? |
| N101 | A stream job that crashes and goes on | It restarts from its last saved point: which outputs appear twice? |
| N102 | Building a system out of kept-up-to-date views | A search index, a cache and a report all follow the same log: what can be thrown away and built again? |
| N103 | Work done when writing, or when reading | Move work from reading to writing: what gets faster, and what gets stale? |

### Unit 16: Personal data

| No. | Decision | Options |
| --- | --- | --- |
| [33](#33-how-long-do-we-keep-personal-data-and-in-what-form) | How long do we keep personal data, and in what form? | keep it as long as a law or contract says / keep it for a time we set, then delete or summarise / don't collect |
| [65](#65-we-want-to-use-data-for-something-it-was-not-collected-for-may-we) | We want to use data for something it was not collected for. May we? | it fits the old use / ask first / only totals / don't |
| [66](#66-may-a-machine-decide-this-about-a-person) | May a machine decide this about a person? **Contested** | the machine decides / it suggests, a person decides / no score at all |
| [64](#64-who-holds-the-key-that-can-read-this-data) | Who holds the key that can read this data? | the storage / our application / only the users |

| Note | Concept note with practice | Practice, for example |
| --- | --- | --- |
| N104 | Which country the data may live in ([GDPR, Article 44](https://gdpr-info.eu/art-44-gdpr/)) | Support staff in another country open a customer's record: did the data move? |
| N105 | Being watched | Every step on the map is kept “for quality”: what could someone else use it for in ten years? |
| N106 | Really agreeing | The only choice is “accept” or no service: what is that consent worth? |
| N107 | Results that make themselves true | We check one area more, find more there, and check it more: what do the numbers show? |

### Unit 17: AI features

| No. | Decision | Options |
| --- | --- | --- |
| [67](#67-is-ai-the-right-tool-for-this) | Is AI the right tool for this? | ordinary code / a small trained model / a large language model |
| [68](#68-which-size-of-model-does-this-work-need) | Which size of model does this work need? | the largest / a small one / small first, large when needed |
| [69](#69-do-we-call-a-hosted-model-or-run-one-ourselves) | Do we call a hosted model, or run one ourselves? | hosted / our own servers / on the user's device |
| [70](#70-the-models-answers-fall-short-do-we-put-more-in-the-prompt-look-things-up-or-train-it) | The model's answers fall short. Do we put more in the prompt, look things up, or train it? | all in the prompt / look them up / train them in |
| [71](#71-who-judges-whether-the-ais-answers-are-good-enough-to-release) | Who judges whether the AI's answers are good enough to release? | automatic checks / a second model judges / people judge |
| [72](#72-what-stands-between-the-models-answer-and-the-person) | What stands between the model's answer and the person? | nothing / an automatic check / a person |

| Note | Concept note with practice | Practice, for example |
| --- | --- | --- |
| N108 | How a language model works, as far as a design needs ([Anthropic](https://platform.claude.com/docs/en/about-claude/glossary)) | The same question gives two answers: which parts of the design must allow for that? |
| N109 | Why looking things up fails ([Ragas, 2023](https://arxiv.org/abs/2309.15217); [Anthropic, on cutting documents](https://www.anthropic.com/news/contextual-retrieval)) | The answer is wrong: did we fail to find the page, cut it in the wrong place, or misread it? |
| N110 | Predictions made ahead, or on request ([Google](https://developers.google.com/machine-learning/crash-course/production-ml-systems/static-vs-dynamic-inference)) | Which can be computed last night, and which needs what happened a second ago? |
| N111 | Watching AI in use ([NIST AI 600-1, 2024](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf)) | Nobody complained this week: how many answers did we read ourselves, and what happens when the provider is down? |
| N112 | Models grow old ([Google](https://developers.google.com/machine-learning/crash-course/production-ml-systems/monitoring)) | Nothing in the code changed, but results got worse: what did? |
| N113 | A new version of the model arrives ([How Is ChatGPT's Behavior Changing over Time?, 2023](https://arxiv.org/abs/2307.09009)) | The provider changes the model under the same name: how would we notice, and what do we go back to? |

### Unit 18: AI agents

| No. | Decision | Options |
| --- | --- | --- |
| [73](#73-do-we-fix-the-steps-or-let-the-model-choose-them) | Do we fix the steps, or let the model choose them? | one call / fixed steps / an agent |
| [74](#74-one-agent-or-several) | One agent or several? **Contested** | one / a leader with helpers / a separate checker |
| [75](#75-what-may-the-agent-do-without-asking-a-person) | What may the agent do without asking a person? | only read / act within limits / ask each time |
| [76](#76-the-agent-reads-text-from-strangers-how-do-we-keep-that-text-from-steering-it) | The agent reads text from strangers. How do we keep that text from steering it? | take something away / keep the reader apart / a person approves / filter and watch |
| [77](#77-what-does-the-agent-remember) | What does the agent remember? | this conversation / notes it writes / our own records |

| Note | Concept note with practice | Practice, for example |
| --- | --- | --- |
| N114 | Giving an agent tools, and whose rights it uses ([OWASP](https://genai.owasp.org/llm2026/llm032026-excessive-agency/)) | It runs with an administrator's rights for a customer's question: what can go wrong? |
| N115 | Where the agent's code runs ([Anthropic](https://www.anthropic.com/engineering/claude-code-sandboxing)) | It may run any command: what can that command reach? |
| N116 | Judging a whole run: the result, and the way there ([Anthropic](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)) | It says “booked”: where do we look to see whether it is true, and does it matter how it got there? |
| N117 | A run that lasts for hours ([Anthropic](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)) | It stops in the middle of step 7: what must be written down so that a new start does not pay twice? |
| N118 | Capping what a run may cost, next to 26 and 68 ([OWASP](https://genai.owasp.org/llmrisk/llm102025-unbounded-consumption/)) | One run went round in circles all night: which limit would have stopped it, and what does it leave half done? |

### Unit 19: Capstone

No new decision. The learner reviews three designs that mix the 82. The final test follows.

### Unit 20: Closing unit, the five controls

Tested in week 0 and in the final test, and taught only after it. Until then they must not appear in
episodes, concept notes, cards or AI sessions.

| No. | Decision | Options |
| --- | --- | --- |
| [93](#93-what-do-we-store-for-the-time-of-a-future-event) | What do we store for the time of a future event? | the exact moment / the local time plus the name of its time zone / a plain date or time |
| [95](#95-is-the-code-of-several-services-kept-in-one-place-or-does-each-service-have-its-own) | Is the code of several services kept in one place, or does each service have its own? | one for everything / one for each service |
| [96](#96-what-happens-when-a-user-deletes-something) | What happens when a user deletes something? **Contested** | gone at once / marked as deleted / moved to an archive |
| [97](#97-how-does-someone-without-an-account-get-to-see-one-thing) | How does someone without an account get to see one thing? | a link nobody can guess / a link that ends / prove who they are |
| [98](#98-what-do-our-tests-use-in-place-of-a-system-we-depend-on) | What do our tests use in place of a system we depend on? | a stand-in / a recorded agreement / the real thing |

## Coverage

What teaches each topic: a number is a decision, N and a number is a concept note with practice.

### The book, section by section

*Designing Data-Intensive Applications*, 2nd edition (O'Reilly, February 2026). The list follows the
book's own table of contents down to its last level, without the chapter summaries, and was compared
with it by a script on 2026-12-22: no section is missing. The headings are reading pointers; no claim
on this page rests on the book.

#### 1. Trade-Offs in Data Systems Architecture

| Section | Taught by |
| --- | --- |
| **Operational Versus Analytical Systems** | [31](#31-where-do-reports-and-live-numbers-get-computed) |
| Characterizing Transaction Processing and Analytics | [31](#31-where-do-reports-and-live-numbers-get-computed) |
| Data Warehousing | [31](#31-where-do-reports-and-live-numbers-get-computed), [61](#61-what-runs-this-big-job-over-our-data), [N90](#unit-15-data-that-flows) |
| Systems of Record and Derived Data | [32](#32-how-do-we-keep-a-second-copy-of-the-data-in-step), [N9](#unit-1-scale-and-choosing) |
| **Cloud Versus Self-Hosting** | [2](#2-do-we-build-it-rent-it-as-a-managed-service-or-run-open-source-ourselves) |
| Pros and Cons of Cloud Services | [2](#2-do-we-build-it-rent-it-as-a-managed-service-or-run-open-source-ourselves), [N11](#unit-1-scale-and-choosing) |
| Cloud Native System Architecture | [N10](#unit-1-scale-and-choosing) |
| Operations in the Cloud Era | [2](#2-do-we-build-it-rent-it-as-a-managed-service-or-run-open-source-ourselves), [50](#50-what-does-our-code-run-on), [63](#63-the-bill-is-too-high-what-do-we-change) |
| **Distributed Versus Single-Node Systems** | [1](#1-how-much-scale-do-we-design-for-now), [19](#19-do-we-split-the-database-over-several-machines) |
| Problems with Distributed Systems | [14](#14-one-application-or-several-services), [52](#52-what-do-we-record-so-that-we-can-find-the-cause-of-a-problem), [N44](#unit-7-when-things-are-slow-or-full) |
| Microservices and Serverless | [14](#14-one-application-or-several-services), [50](#50-what-does-our-code-run-on) |
| Cloud Computing Versus Supercomputing | [N44](#unit-7-when-things-are-slow-or-full) |
| **Data Systems, Law, and Society** | [33](#33-how-long-do-we-keep-personal-data-and-in-what-form), [65](#65-we-want-to-use-data-for-something-it-was-not-collected-for-may-we), [N104](#unit-16-personal-data) |

#### 2. Defining Nonfunctional Requirements

| Section | Taught by |
| --- | --- |
| **Case Study: Social Network Home Timelines** | [40](#40-do-we-prepare-each-persons-feed-when-something-is-posted-or-when-they-open-it) |
| Representing Users, Posts, and Follows | [40](#40-do-we-prepare-each-persons-feed-when-something-is-posted-or-when-they-open-it) |
| Materializing and Updating Timelines | [40](#40-do-we-prepare-each-persons-feed-when-something-is-posted-or-when-they-open-it), [6](#6-how-do-we-make-reads-fast-for-hot-data) |
| **Describing Performance** | [N3](#unit-1-scale-and-choosing) |
| Latency and Response Time | [27](#27-more-work-arrives-than-we-can-do-what-gives), [N3](#unit-1-scale-and-choosing) |
| Average, Median, and Percentiles | [N3](#unit-1-scale-and-choosing) |
| Use of Response Time Metrics | [34](#34-how-reliable-does-this-have-to-be), [24](#24-a-call-got-no-answer-in-time-what-do-we-do), [N3](#unit-1-scale-and-choosing) |
| **Reliability and Fault Tolerance** | [34](#34-how-reliable-does-this-have-to-be), [N5](#unit-1-scale-and-choosing) |
| Fault Tolerance | [N5](#unit-1-scale-and-choosing), [N47](#unit-8-running-and-changing-it) |
| Hardware and Software Faults | [48](#48-how-far-may-one-failure-spread), [N5](#unit-1-scale-and-choosing) |
| Humans and Reliability | [36](#36-how-does-a-new-version-reach-users), [45](#45-how-do-we-get-data-back-after-someone-destroys-it), [N49](#unit-8-running-and-changing-it) |
| **Scalability** | [1](#1-how-much-scale-do-we-design-for-now) |
| Understanding Load | [1](#1-how-much-scale-do-we-design-for-now), [N4](#unit-1-scale-and-choosing) |
| Shared-Memory, Shared-Disk, and Shared-Nothing Architectures | [19](#19-do-we-split-the-database-over-several-machines), [N6](#unit-1-scale-and-choosing) |
| Principles for Scalability | [1](#1-how-much-scale-do-we-design-for-now) |
| **Maintainability** | [N7](#unit-1-scale-and-choosing), [N8](#unit-1-scale-and-choosing) |
| Operability: Making Life Easy for Operations | [38](#38-what-wakes-someone-at-night-and-what-can-wait), [52](#52-what-do-we-record-so-that-we-can-find-the-cause-of-a-problem), [N7](#unit-1-scale-and-choosing) |
| Simplicity: Managing Complexity | [N8](#unit-1-scale-and-choosing) |
| Evolvability: Making Change Easy | [39](#39-how-do-we-move-from-the-old-system-to-the-new-one), [N8](#unit-1-scale-and-choosing) |

#### 3. Data Models and Query Languages

| Section | Taught by |
| --- | --- |
| **Relational Versus Document Models** | [10](#10-which-kind-of-database-holds-this-data) |
| The Object-Relational Mismatch | [10](#10-which-kind-of-database-holds-this-data) |
| Normalization, Denormalization, and Joins | [42](#42-do-we-store-a-fact-once-or-copy-it-to-where-it-is-read) |
| Many-to-One and Many-to-Many Relationships | [10](#10-which-kind-of-database-holds-this-data), [42](#42-do-we-store-a-fact-once-or-copy-it-to-where-it-is-read) |
| Stars and Snowflakes: Schemas for Analytics | [N90](#unit-15-data-that-flows) |
| When to Use Which Model | [10](#10-which-kind-of-database-holds-this-data), [51](#51-how-do-we-change-the-shape-of-a-table-that-is-in-use) |
| **Graph-Like Data Models** | [10](#10-which-kind-of-database-holds-this-data), [N20](#unit-4-storing-data) |
| Property Graphs | [N20](#unit-4-storing-data) |
| The Cypher Query Language | [N20](#unit-4-storing-data) |
| Graph Queries in SQL | [N21](#unit-4-storing-data) |
| Triple Stores and SPARQL | [N22](#unit-4-storing-data) |
| Datalog: Recursive Relational Queries | [N21](#unit-4-storing-data) |
| GraphQL | [3](#3-what-style-of-api-do-we-offer-rest-grpc-or-graphql) |
| **Event Sourcing and CQRS** | [12](#12-do-we-keep-only-the-current-state-or-every-change), [6](#6-how-do-we-make-reads-fast-for-hot-data) |
| **DataFrames, Matrices, and Arrays** | [N93](#unit-15-data-that-flows) |

#### 4. Storage and Retrieval

| Section | Taught by |
| --- | --- |
| **Storage and Indexing for OLTP** | [11](#11-which-index-does-this-query-need), [41](#41-how-should-the-storage-engine-write-to-disk) |
| Log-Structured Storage | [41](#41-how-should-the-storage-engine-write-to-disk) |
| B-Trees | [41](#41-how-should-the-storage-engine-write-to-disk) |
| Comparing B-Trees and LSM-Trees | [41](#41-how-should-the-storage-engine-write-to-disk) |
| Multicolumn and Secondary Indexes | [11](#11-which-index-does-this-query-need) |
| Storing Values Within the Index | [11](#11-which-index-does-this-query-need) |
| Keeping Everything in Memory | [41](#41-how-should-the-storage-engine-write-to-disk) |
| **Data Storage for Analytics** | [31](#31-where-do-reports-and-live-numbers-get-computed), [N91](#unit-15-data-that-flows) |
| Cloud Data Warehouses | [61](#61-what-runs-this-big-job-over-our-data), [N10](#unit-1-scale-and-choosing) |
| Column-Oriented Storage | [N91](#unit-15-data-that-flows) |
| Query Execution: Compilation and Vectorization | [N92](#unit-15-data-that-flows) |
| Materialized Views and Data Cubes | [6](#6-how-do-we-make-reads-fast-for-hot-data) |
| **Multidimensional and Full-Text Indexes** | [58](#58-how-do-we-find-what-is-nearby), [57](#57-do-we-search-by-words-by-meaning-or-both) |
| Full-Text Search | [57](#57-do-we-search-by-words-by-meaning-or-both), [N66](#unit-11-search-feeds-and-places) |
| Vector Embeddings | [57](#57-do-we-search-by-words-by-meaning-or-both), [N70](#unit-11-search-feeds-and-places) |

#### 5. Encoding and Evolution

| Section | Taught by |
| --- | --- |
| **Formats for Encoding Data** | [15](#15-how-strictly-do-we-control-the-format-of-messages-and-stored-data), [N12](#unit-2-apis), [N13](#unit-2-apis) |
| Language-Specific Formats | [N12](#unit-2-apis) |
| JSON, XML, and Binary Variants | [3](#3-what-style-of-api-do-we-offer-rest-grpc-or-graphql), [N12](#unit-2-apis) |
| Protocol Buffers | [15](#15-how-strictly-do-we-control-the-format-of-messages-and-stored-data), [N13](#unit-2-apis) |
| Avro | [15](#15-how-strictly-do-we-control-the-format-of-messages-and-stored-data), [N13](#unit-2-apis) |
| The Merits of Schemas | [15](#15-how-strictly-do-we-control-the-format-of-messages-and-stored-data) |
| **Modes of Dataflow** | [13](#13-how-does-a-service-tell-other-parts-of-the-system-about-an-event) |
| Dataflow Through Databases | [51](#51-how-do-we-change-the-shape-of-a-table-that-is-in-use) |
| Dataflow Through Services: REST and RPC | [3](#3-what-style-of-api-do-we-offer-rest-grpc-or-graphql), [4](#4-how-do-we-change-an-api-that-others-already-use), [9](#9-how-are-requests-spread-over-our-servers), [N30](#unit-5-services-and-messages) |
| Durable Execution and Workflows | [22](#22-how-do-we-keep-one-business-step-correct-across-several-services), [N27](#unit-5-services-and-messages) |
| Event-Driven Architectures | [13](#13-how-does-a-service-tell-other-parts-of-the-system-about-an-event) |

#### 6. Replication

| Section | Taught by |
| --- | --- |
| **Single-Leader Replication** | [16](#16-how-many-copies-accept-writes) |
| Synchronous Versus Asynchronous Replication | [17](#17-does-a-write-wait-until-the-copies-have-it) |
| Setting Up New Followers | [N71](#unit-12-copies-of-the-data) |
| Handling Node Outages | [30](#30-who-decides-that-the-leader-is-dead) |
| Implementation of Replication Logs | [32](#32-how-do-we-keep-a-second-copy-of-the-data-in-step), [N71](#unit-12-copies-of-the-data) |
| Problems with Replication Lag | [18](#18-how-fresh-must-this-read-be) |
| Solutions for Replication Lag | [18](#18-how-fresh-must-this-read-be) |
| **Multi-Leader Replication** | [16](#16-how-many-copies-accept-writes) |
| Geographically Distributed Operation | [16](#16-how-many-copies-accept-writes), [35](#35-what-happens-when-a-whole-region-goes-down) |
| Sync Engines and Local-First Software | [54](#54-what-can-people-do-with-no-connection), [N63](#unit-10-apps-and-real-time) |
| Dealing with Conflicting Writes | [28](#28-two-places-changed-the-same-thing-without-seeing-each-other-which-change-stays), [N63](#unit-10-apps-and-real-time) |
| **Leaderless Replication** | [16](#16-how-many-copies-accept-writes) |
| Writing to the Database When a Node Is Down | [N72](#unit-12-copies-of-the-data) |
| Single-Leader Versus Leaderless Replication Performance | [16](#16-how-many-copies-accept-writes), [N72](#unit-12-copies-of-the-data) |
| Multi-Region Operation | [16](#16-how-many-copies-accept-writes), [35](#35-what-happens-when-a-whole-region-goes-down) |
| Detecting Concurrent Writes | [28](#28-two-places-changed-the-same-thing-without-seeing-each-other-which-change-stays), [N73](#unit-12-copies-of-the-data) |

#### 7. Sharding

| Section | Taught by |
| --- | --- |
| **Pros and Cons of Sharding** | [19](#19-do-we-split-the-database-over-several-machines) |
| **Sharding for Multitenancy** | [60](#60-how-far-apart-do-we-keep-our-customers-data), [20](#20-what-do-we-split-the-data-by) |
| **Sharding of Key-Value Data** | [20](#20-what-do-we-split-the-data-by) |
| Sharding by Key Range | [20](#20-what-do-we-split-the-data-by) |
| Sharding by Hash of Key | [20](#20-what-do-we-split-the-data-by), [N84](#unit-13-splitting-the-data) |
| Skewed Workloads and Relieving Hot Spots | [20](#20-what-do-we-split-the-data-by), [N85](#unit-13-splitting-the-data) |
| Operations: Automatic Versus Manual Rebalancing | [N84](#unit-13-splitting-the-data) |
| **Request Routing** | [N84](#unit-13-splitting-the-data) |
| **Sharding and Secondary Indexes** | [N86](#unit-13-splitting-the-data) |
| Local Secondary Indexes | [N86](#unit-13-splitting-the-data) |
| Global Secondary Indexes | [N86](#unit-13-splitting-the-data) |

#### 8. Transactions

| Section | Taught by |
| --- | --- |
| **What Exactly Is a Transaction?** | [21](#21-how-do-we-stop-two-requests-from-spoiling-each-others-change) |
| The Meaning of ACID | [21](#21-how-do-we-stop-two-requests-from-spoiling-each-others-change), [N51](#unit-9-doing-it-exactly-right) |
| Single-Object and Multi-Object Operations | [21](#21-how-do-we-stop-two-requests-from-spoiling-each-others-change), [24](#24-a-call-got-no-answer-in-time-what-do-we-do) |
| **Weak Isolation Levels** | [21](#21-how-do-we-stop-two-requests-from-spoiling-each-others-change), [N51](#unit-9-doing-it-exactly-right), [N52](#unit-9-doing-it-exactly-right) |
| Read Committed | [N51](#unit-9-doing-it-exactly-right) |
| Snapshot Isolation and Repeatable Read | [N52](#unit-9-doing-it-exactly-right) |
| Preventing Lost Updates | [21](#21-how-do-we-stop-two-requests-from-spoiling-each-others-change) |
| Write Skew and Phantoms | [21](#21-how-do-we-stop-two-requests-from-spoiling-each-others-change), [N51](#unit-9-doing-it-exactly-right) |
| **Serializability** | [21](#21-how-do-we-stop-two-requests-from-spoiling-each-others-change), [N53](#unit-9-doing-it-exactly-right), [N54](#unit-9-doing-it-exactly-right), [N55](#unit-9-doing-it-exactly-right) |
| Actual Serial Execution | [N53](#unit-9-doing-it-exactly-right) |
| Two-Phase Locking | [N54](#unit-9-doing-it-exactly-right) |
| Serializable Snapshot Isolation | [N55](#unit-9-doing-it-exactly-right) |
| **Distributed Transactions** | [22](#22-how-do-we-keep-one-business-step-correct-across-several-services) |
| Two-Phase Commit | [22](#22-how-do-we-keep-one-business-step-correct-across-several-services), [N56](#unit-9-doing-it-exactly-right) |
| Distributed Transactions Across Different Systems | [22](#22-how-do-we-keep-one-business-step-correct-across-several-services), [N56](#unit-9-doing-it-exactly-right) |
| Database-Internal Distributed Transactions | [19](#19-do-we-split-the-database-over-several-machines), [N56](#unit-9-doing-it-exactly-right) |
| Exactly-Once Message Processing Revisited | [23](#23-how-do-we-make-sure-a-retry-does-not-do-it-twice) |

#### 9. The Trouble with Distributed Systems

| Section | Taught by |
| --- | --- |
| **Faults and Partial Failures** | [N44](#unit-7-when-things-are-slow-or-full) |
| **Unreliable Networks** | [24](#24-a-call-got-no-answer-in-time-what-do-we-do), [N42](#unit-7-when-things-are-slow-or-full), [N43](#unit-7-when-things-are-slow-or-full) |
| The Limitations of TCP | [N43](#unit-7-when-things-are-slow-or-full) |
| Network Faults in Practice | [25](#25-something-we-depend-on-is-down-what-does-the-user-get), [N42](#unit-7-when-things-are-slow-or-full) |
| Fault Detection | [30](#30-who-decides-that-the-leader-is-dead), [N42](#unit-7-when-things-are-slow-or-full) |
| Timeouts and Unbounded Delays | [24](#24-a-call-got-no-answer-in-time-what-do-we-do), [N43](#unit-7-when-things-are-slow-or-full) |
| Synchronous Versus Asynchronous Networks | [N43](#unit-7-when-things-are-slow-or-full) |
| **Unreliable Clocks** | [N74](#unit-12-copies-of-the-data), [N75](#unit-12-copies-of-the-data) |
| Monotonic Versus Time-of-Day Clocks | [N74](#unit-12-copies-of-the-data) |
| Clock Synchronization and Accuracy | [N74](#unit-12-copies-of-the-data) |
| Relying on Synchronized Clocks | [28](#28-two-places-changed-the-same-thing-without-seeing-each-other-which-change-stays), [N74](#unit-12-copies-of-the-data) |
| Process Pauses | [29](#29-how-do-we-make-sure-only-one-worker-does-this), [N75](#unit-12-copies-of-the-data) |
| **Knowledge, Truth, and Lies** | [30](#30-who-decides-that-the-leader-is-dead), [N82](#unit-12-copies-of-the-data), [N83](#unit-12-copies-of-the-data) |
| The Majority Rules | [30](#30-who-decides-that-the-leader-is-dead), [N79](#unit-12-copies-of-the-data) |
| Distributed Locks and Leases | [29](#29-how-do-we-make-sure-only-one-worker-does-this) |
| Byzantine Faults | [N83](#unit-12-copies-of-the-data) |
| System Model and Reality | [N82](#unit-12-copies-of-the-data) |
| Formal Methods and Randomized Testing | [N48](#unit-8-running-and-changing-it), [N47](#unit-8-running-and-changing-it) |

#### 10. Consistency and Consensus

| Section | Taught by |
| --- | --- |
| **Linearizability** | [18](#18-how-fresh-must-this-read-be), [N77](#unit-12-copies-of-the-data), [N78](#unit-12-copies-of-the-data) |
| What Makes a System Linearizable? | [N77](#unit-12-copies-of-the-data) |
| Relying on Linearizability | [29](#29-how-do-we-make-sure-only-one-worker-does-this), [49](#49-must-this-rule-never-be-broken-or-may-we-break-it-and-repair-it), [N77](#unit-12-copies-of-the-data) |
| Implementing Linearizable Systems | [16](#16-how-many-copies-accept-writes), [N78](#unit-12-copies-of-the-data) |
| The Cost of Linearizability | [18](#18-how-fresh-must-this-read-be), [N78](#unit-12-copies-of-the-data) |
| **ID Generators and Logical Clocks** | [90](#90-what-kind-of-id-do-new-records-get), [N76](#unit-12-copies-of-the-data) |
| Logical Clocks | [N76](#unit-12-copies-of-the-data) |
| Linearizable ID Generators | [90](#90-what-kind-of-id-do-new-records-get), [N76](#unit-12-copies-of-the-data) |
| **Consensus** | [N79](#unit-12-copies-of-the-data), [N80](#unit-12-copies-of-the-data) |
| The Many Faces of Consensus | [N80](#unit-12-copies-of-the-data) |
| Consensus in Practice | [30](#30-who-decides-that-the-leader-is-dead), [N79](#unit-12-copies-of-the-data) |
| Coordination Services | [29](#29-how-do-we-make-sure-only-one-worker-does-this), [N81](#unit-12-copies-of-the-data) |

#### 11. Batch Processing

| Section | Taught by |
| --- | --- |
| **Batch Processing with Unix Tools** | [61](#61-what-runs-this-big-job-over-our-data) |
| Simple Log Analysis | [61](#61-what-runs-this-big-job-over-our-data) |
| Chain of Commands Versus Custom Program | [61](#61-what-runs-this-big-job-over-our-data) |
| Sorting Versus In-Memory Aggregation | [61](#61-what-runs-this-big-job-over-our-data), [N97](#unit-15-data-that-flows) |
| **Batch Processing in Distributed Systems** | [61](#61-what-runs-this-big-job-over-our-data), [N94](#unit-15-data-that-flows) |
| Distributed Filesystems | [N94](#unit-15-data-that-flows) |
| Object Stores | [N94](#unit-15-data-that-flows) |
| Distributed Job Orchestration | [N95](#unit-15-data-that-flows) |
| **Batch Processing Models** | [N96](#unit-15-data-that-flows), [N97](#unit-15-data-that-flows) |
| MapReduce | [N96](#unit-15-data-that-flows) |
| Dataflow Engines | [N96](#unit-15-data-that-flows) |
| Shuffling Data | [N97](#unit-15-data-that-flows) |
| Joins and Grouping | [N97](#unit-15-data-that-flows) |
| Query Languages | [61](#61-what-runs-this-big-job-over-our-data) |
| DataFrames | [61](#61-what-runs-this-big-job-over-our-data), [N93](#unit-15-data-that-flows) |
| **Batch Use Cases** | [61](#61-what-runs-this-big-job-over-our-data), [31](#31-where-do-reports-and-live-numbers-get-computed) |
| Extract–Transform–Load | [31](#31-where-do-reports-and-live-numbers-get-computed), [61](#61-what-runs-this-big-job-over-our-data) |
| Analytics | [31](#31-where-do-reports-and-live-numbers-get-computed) |
| Machine Learning | [61](#61-what-runs-this-big-job-over-our-data), [N110](#unit-17-ai-features) |
| Serving Derived Data | [N98](#unit-15-data-that-flows) |

#### 12. Stream Processing

| Section | Taught by |
| --- | --- |
| **Transmitting Event Streams** | [13](#13-how-does-a-service-tell-other-parts-of-the-system-about-an-event) |
| Messaging Systems | [13](#13-how-does-a-service-tell-other-parts-of-the-system-about-an-event), [27](#27-more-work-arrives-than-we-can-do-what-gives), [N26](#unit-5-services-and-messages) |
| Log-Based Message Brokers | [13](#13-how-does-a-service-tell-other-parts-of-the-system-about-an-event), [N25](#unit-5-services-and-messages) |
| **Databases and Streams** | [32](#32-how-do-we-keep-a-second-copy-of-the-data-in-step) |
| Keeping Systems in Sync | [32](#32-how-do-we-keep-a-second-copy-of-the-data-in-step) |
| Change Data Capture | [32](#32-how-do-we-keep-a-second-copy-of-the-data-in-step) |
| State, Streams, and Immutability | [12](#12-do-we-keep-only-the-current-state-or-every-change), [N102](#unit-15-data-that-flows) |
| **Processing Streams** | [31](#31-where-do-reports-and-live-numbers-get-computed) |
| Uses of Stream Processing | [31](#31-where-do-reports-and-live-numbers-get-computed) |
| Reasoning About Time | [62](#62-events-can-arrive-late-when-do-we-call-a-total-final) |
| Stream Joins | [N100](#unit-15-data-that-flows) |
| Fault Tolerance | [23](#23-how-do-we-make-sure-a-retry-does-not-do-it-twice), [N101](#unit-15-data-that-flows) |

#### 13. A Philosophy of Streaming Systems

| Section | Taught by |
| --- | --- |
| **Data Integration** | [32](#32-how-do-we-keep-a-second-copy-of-the-data-in-step) |
| Combining Specialized Tools by Deriving Data | [32](#32-how-do-we-keep-a-second-copy-of-the-data-in-step), [N9](#unit-1-scale-and-choosing) |
| Batch and Stream Processing | [31](#31-where-do-reports-and-live-numbers-get-computed), [N99](#unit-15-data-that-flows) |
| **Unbundling Databases** | [N102](#unit-15-data-that-flows), [N103](#unit-15-data-that-flows) |
| Composing Data Storage Technologies | [32](#32-how-do-we-keep-a-second-copy-of-the-data-in-step), [N102](#unit-15-data-that-flows) |
| Designing Applications Around Dataflow | [N103](#unit-15-data-that-flows), [N100](#unit-15-data-that-flows) |
| Observing Derived State | [6](#6-how-do-we-make-reads-fast-for-hot-data), [55](#55-many-people-watch-the-same-thing-live-how-does-each-change-reach-them), [N103](#unit-15-data-that-flows) |
| **Aiming for Correctness** | [49](#49-must-this-rule-never-be-broken-or-may-we-break-it-and-repair-it), [N57](#unit-9-doing-it-exactly-right) |
| The End-to-End Argument for Databases | [23](#23-how-do-we-make-sure-a-retry-does-not-do-it-twice), [N57](#unit-9-doing-it-exactly-right) |
| Enforcing Constraints | [49](#49-must-this-rule-never-be-broken-or-may-we-break-it-and-repair-it) |
| Timeliness and Integrity | [49](#49-must-this-rule-never-be-broken-or-may-we-break-it-and-repair-it), [18](#18-how-fresh-must-this-read-be) |
| Trust, but Verify | [N59](#unit-9-doing-it-exactly-right) |

#### 14. Doing the Right Thing

| Section | Taught by |
| --- | --- |
| **Predictive Analytics** | [66](#66-may-a-machine-decide-this-about-a-person) |
| Bias and Discrimination | [66](#66-may-a-machine-decide-this-about-a-person), [N107](#unit-16-personal-data) |
| Responsibility and Accountability | [66](#66-may-a-machine-decide-this-about-a-person) |
| Feedback Loops | [59](#59-what-decides-the-order-of-results-and-suggestions), [N107](#unit-16-personal-data) |
| **Privacy and Tracking** | [65](#65-we-want-to-use-data-for-something-it-was-not-collected-for-may-we), [33](#33-how-long-do-we-keep-personal-data-and-in-what-form), [N105](#unit-16-personal-data) |
| Surveillance | [N105](#unit-16-personal-data) |
| Consent and Freedom of Choice | [65](#65-we-want-to-use-data-for-something-it-was-not-collected-for-may-we), [N106](#unit-16-personal-data) |
| Privacy and Use of Data | [65](#65-we-want-to-use-data-for-something-it-was-not-collected-for-may-we) |
| Data as Assets and Power | [33](#33-how-long-do-we-keep-personal-data-and-in-what-form), [N105](#unit-16-personal-data) |
| Remembering the Industrial Revolution | [N105](#unit-16-personal-data) |
| Legislation and Self-Regulation | [33](#33-how-long-do-we-keep-personal-data-and-in-what-form), [65](#65-we-want-to-use-data-for-something-it-was-not-collected-for-may-we) |

### Area by area

| Area | Decisions | Concept notes |
| --- | --- | --- |
| Scale and choosing | [1](#1-how-much-scale-do-we-design-for-now), [2](#2-do-we-build-it-rent-it-as-a-managed-service-or-run-open-source-ourselves), [79](#79-do-we-bring-in-a-new-technology-or-use-what-we-already-run), [34](#34-how-reliable-does-this-have-to-be) | [N1](#unit-1-scale-and-choosing), [N2](#unit-1-scale-and-choosing), [N3](#unit-1-scale-and-choosing), [N4](#unit-1-scale-and-choosing), [N5](#unit-1-scale-and-choosing), [N6](#unit-1-scale-and-choosing), [N7](#unit-1-scale-and-choosing), [N8](#unit-1-scale-and-choosing), [N9](#unit-1-scale-and-choosing), [N10](#unit-1-scale-and-choosing), [N11](#unit-1-scale-and-choosing) |
| APIs | [3](#3-what-style-of-api-do-we-offer-rest-grpc-or-graphql), [4](#4-how-do-we-change-an-api-that-others-already-use), [5](#5-how-does-an-outside-system-or-a-screen-learn-that-something-changed), [91](#91-how-does-a-long-list-get-split-into-pages) | [N12](#unit-2-apis), [N13](#unit-2-apis), [N16](#unit-2-apis), [N14](#unit-2-apis), [N15](#unit-2-apis) |
| Traffic and caching | [9](#9-how-are-requests-spread-over-our-servers), [6](#6-how-do-we-make-reads-fast-for-hot-data), [7](#7-where-does-the-cached-copy-live), [8](#8-how-does-a-cached-copy-get-corrected-when-the-data-changes) | [N17](#unit-3-traffic-and-caching), [N18](#unit-3-traffic-and-caching), [N19](#unit-3-traffic-and-caching) |
| Storing data | [10](#10-which-kind-of-database-holds-this-data), [11](#11-which-index-does-this-query-need), [42](#42-do-we-store-a-fact-once-or-copy-it-to-where-it-is-read), [41](#41-how-should-the-storage-engine-write-to-disk), [12](#12-do-we-keep-only-the-current-state-or-every-change), [90](#90-what-kind-of-id-do-new-records-get) | [N20](#unit-4-storing-data), [N21](#unit-4-storing-data), [N22](#unit-4-storing-data), [N23](#unit-4-storing-data), [N24](#unit-4-storing-data) |
| Services and messages | [13](#13-how-does-a-service-tell-other-parts-of-the-system-about-an-event), [14](#14-one-application-or-several-services), [15](#15-how-strictly-do-we-control-the-format-of-messages-and-stored-data), [39](#39-how-do-we-move-from-the-old-system-to-the-new-one) | [N25](#unit-5-services-and-messages), [N26](#unit-5-services-and-messages), [N27](#unit-5-services-and-messages), [N28](#unit-5-services-and-messages), [N30](#unit-5-services-and-messages), [N29](#unit-5-services-and-messages) |
| Copies and splitting | [16](#16-how-many-copies-accept-writes), [17](#17-does-a-write-wait-until-the-copies-have-it), [18](#18-how-fresh-must-this-read-be), [28](#28-two-places-changed-the-same-thing-without-seeing-each-other-which-change-stays), [30](#30-who-decides-that-the-leader-is-dead), [19](#19-do-we-split-the-database-over-several-machines), [20](#20-what-do-we-split-the-data-by), [60](#60-how-far-apart-do-we-keep-our-customers-data) | [N71](#unit-12-copies-of-the-data), [N72](#unit-12-copies-of-the-data), [N73](#unit-12-copies-of-the-data), [N84](#unit-13-splitting-the-data), [N85](#unit-13-splitting-the-data), [N86](#unit-13-splitting-the-data) |
| Correctness and agreement | [21](#21-how-do-we-stop-two-requests-from-spoiling-each-others-change), [22](#22-how-do-we-keep-one-business-step-correct-across-several-services), [23](#23-how-do-we-make-sure-a-retry-does-not-do-it-twice), [29](#29-how-do-we-make-sure-only-one-worker-does-this), [49](#49-must-this-rule-never-be-broken-or-may-we-break-it-and-repair-it) | [N51](#unit-9-doing-it-exactly-right), [N52](#unit-9-doing-it-exactly-right), [N53](#unit-9-doing-it-exactly-right), [N54](#unit-9-doing-it-exactly-right), [N55](#unit-9-doing-it-exactly-right), [N56](#unit-9-doing-it-exactly-right), [N57](#unit-9-doing-it-exactly-right), [N59](#unit-9-doing-it-exactly-right), [N58](#unit-9-doing-it-exactly-right), [N74](#unit-12-copies-of-the-data), [N75](#unit-12-copies-of-the-data), [N76](#unit-12-copies-of-the-data), [N77](#unit-12-copies-of-the-data), [N78](#unit-12-copies-of-the-data), [N79](#unit-12-copies-of-the-data), [N80](#unit-12-copies-of-the-data), [N81](#unit-12-copies-of-the-data), [N82](#unit-12-copies-of-the-data), [N83](#unit-12-copies-of-the-data) |
| Failure and overload | [24](#24-a-call-got-no-answer-in-time-what-do-we-do), [25](#25-something-we-depend-on-is-down-what-does-the-user-get), [26](#26-where-does-a-limit-on-one-caller-belong-and-what-does-it-count), [27](#27-more-work-arrives-than-we-can-do-what-gives), [48](#48-how-far-may-one-failure-spread) | [N41](#unit-7-when-things-are-slow-or-full), [N42](#unit-7-when-things-are-slow-or-full), [N43](#unit-7-when-things-are-slow-or-full), [N44](#unit-7-when-things-are-slow-or-full), [N87](#unit-14-surviving-and-what-it-costs), [N88](#unit-14-surviving-and-what-it-costs) |
| Data that flows | [31](#31-where-do-reports-and-live-numbers-get-computed), [61](#61-what-runs-this-big-job-over-our-data), [32](#32-how-do-we-keep-a-second-copy-of-the-data-in-step), [62](#62-events-can-arrive-late-when-do-we-call-a-total-final) | [N90](#unit-15-data-that-flows), [N89](#unit-15-data-that-flows), [N91](#unit-15-data-that-flows), [N92](#unit-15-data-that-flows), [N93](#unit-15-data-that-flows), [N94](#unit-15-data-that-flows), [N95](#unit-15-data-that-flows), [N96](#unit-15-data-that-flows), [N97](#unit-15-data-that-flows), [N98](#unit-15-data-that-flows), [N99](#unit-15-data-that-flows), [N100](#unit-15-data-that-flows), [N101](#unit-15-data-that-flows), [N102](#unit-15-data-that-flows), [N103](#unit-15-data-that-flows) |
| Search and location | [57](#57-do-we-search-by-words-by-meaning-or-both), [58](#58-how-do-we-find-what-is-nearby), [40](#40-do-we-prepare-each-persons-feed-when-something-is-posted-or-when-they-open-it), [59](#59-what-decides-the-order-of-results-and-suggestions) | [N66](#unit-11-search-feeds-and-places), [N67](#unit-11-search-feeds-and-places), [N68](#unit-11-search-feeds-and-places), [N69](#unit-11-search-feeds-and-places), [N70](#unit-11-search-feeds-and-places) |
| Apps and real time | [53](#53-what-do-people-run-pages-from-the-server-an-app-in-the-browser-or-an-installed-app), [54](#54-what-can-people-do-with-no-connection), [55](#55-many-people-watch-the-same-thing-live-how-does-each-change-reach-them), [56](#56-how-does-video-reach-the-people-who-watch-it), [94](#94-which-way-do-large-uploads-travel), [5](#5-how-does-an-outside-system-or-a-screen-learn-that-something-changed) | [N64](#unit-10-apps-and-real-time), [N60](#unit-10-apps-and-real-time), [N61](#unit-10-apps-and-real-time), [N62](#unit-10-apps-and-real-time), [N63](#unit-10-apps-and-real-time), [N65](#unit-10-apps-and-real-time) |
| Security and privacy | [92](#92-where-does-the-proof-that-a-user-is-signed-in-live), [43](#43-how-do-people-prove-who-they-are-when-they-sign-in), [44](#44-where-is-the-main-permission-check), [46](#46-how-do-we-describe-who-may-do-what), [47](#47-how-does-one-service-know-that-another-is-allowed-to-call-it), [60](#60-how-far-apart-do-we-keep-our-customers-data), [64](#64-who-holds-the-key-that-can-read-this-data), [33](#33-how-long-do-we-keep-personal-data-and-in-what-form), [65](#65-we-want-to-use-data-for-something-it-was-not-collected-for-may-we), [66](#66-may-a-machine-decide-this-about-a-person) | [N31](#unit-6-who-may-do-what), [N33](#unit-6-who-may-do-what), [N34](#unit-6-who-may-do-what), [N35](#unit-6-who-may-do-what), [N36](#unit-6-who-may-do-what), [N32](#unit-6-who-may-do-what), [N37](#unit-6-who-may-do-what), [N38](#unit-6-who-may-do-what), [N39](#unit-6-who-may-do-what), [N40](#unit-6-who-may-do-what), [N104](#unit-16-personal-data), [N105](#unit-16-personal-data), [N106](#unit-16-personal-data), [N107](#unit-16-personal-data) |
| Running it | [50](#50-what-does-our-code-run-on), [36](#36-how-does-a-new-version-reach-users), [51](#51-how-do-we-change-the-shape-of-a-table-that-is-in-use), [52](#52-what-do-we-record-so-that-we-can-find-the-cause-of-a-problem), [38](#38-what-wakes-someone-at-night-and-what-can-wait), [35](#35-what-happens-when-a-whole-region-goes-down), [45](#45-how-do-we-get-data-back-after-someone-destroys-it), [37](#37-how-do-we-have-enough-machines-for-the-peak-and-what-do-we-pay-for-it), [63](#63-the-bill-is-too-high-what-do-we-change) | [N45](#unit-8-running-and-changing-it), [N46](#unit-8-running-and-changing-it), [N47](#unit-8-running-and-changing-it), [N48](#unit-8-running-and-changing-it), [N49](#unit-8-running-and-changing-it), [N50](#unit-8-running-and-changing-it) |
| AI features | [67](#67-is-ai-the-right-tool-for-this), [68](#68-which-size-of-model-does-this-work-need), [69](#69-do-we-call-a-hosted-model-or-run-one-ourselves), [70](#70-the-models-answers-fall-short-do-we-put-more-in-the-prompt-look-things-up-or-train-it), [71](#71-who-judges-whether-the-ais-answers-are-good-enough-to-release), [72](#72-what-stands-between-the-models-answer-and-the-person) | [N108](#unit-17-ai-features), [N109](#unit-17-ai-features), [N110](#unit-17-ai-features), [N111](#unit-17-ai-features), [N112](#unit-17-ai-features), [N113](#unit-17-ai-features) |
| AI agents | [73](#73-do-we-fix-the-steps-or-let-the-model-choose-them), [74](#74-one-agent-or-several), [75](#75-what-may-the-agent-do-without-asking-a-person), [76](#76-the-agent-reads-text-from-strangers-how-do-we-keep-that-text-from-steering-it), [77](#77-what-does-the-agent-remember) | [N114](#unit-18-ai-agents), [N116](#unit-18-ai-agents), [N117](#unit-18-ai-agents), [N118](#unit-18-ai-agents), [N115](#unit-18-ai-agents) |

Every area in the product plan is here, and the areas of the book as well. **Not taught,** because the
plan puts it out of scope: managing people (how teams are organised, who is on call), proofs, and facts
about particular products. Some topics sit inside a decision: planning routes and drawing maps is
usually rented (2), and so is training a large model from nothing (2 and 69).

## The decisions in detail

Each entry gives the options with the condition under which each wins, what decides, what flips the
choice, and the decisions it is easily confused with.

**About the sources.** Each was opened on 2026-12-21 or 2026-12-22 and says what it is cited for. They
are papers, official documentation (including the engineering guides vendors publish), public
postmortems, and laws or rulings. An **essay** only shows one side of a split or a first-hand account;
no decision rests on one alone. A condition with no source cited for it is our own judgment: ladders
and answer keys must find a source for each one they use.

### 1. How much scale do we design for now?

| Option | Wins when |
| --- | --- |
| **A.** The simplest thing that carries today's load, with its limit written down | Growth is a guess, and replacing the design later is cheap |
| **B.** Room for about 10×, and a planned rewrite after that | Growth is visible in the numbers, and a rewrite takes months |
| **C.** The final scale from day one | The load is contracted or has a fixed date, or the choice is nearly impossible to undo |

- **What decides:** how sure the growth is; what a change costs later; what an overload costs; team size.
- **What flips it:** a signed contract or launch date moves A to C; a choice that is easy to reverse moves C back to A.
- **Easily confused with:** 19 (sharding is one way to get scale; this asks whether you need it); 37 (capacity adds machines to the same design); 61 (the same question about one job over data).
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
- **What flips it:** a bill that outgrows the cost of a team moves B to C; no longer having people who can run it moves C to B.
- **Easily confused with:** 14 (splitting services is about our own code, not whose code); 50 (whose software it is, not what it runs on); 63 (a lower bill without changing who runs it); 69 (the same question for a model, where quality differs too); 79 (whether we need another system at all).
- **Contested:** Microsoft's guide says to prefer a managed platform unless you need the control. 37signals expected to save at least $1.5 million a year (its own rough estimate, 2023) by moving to machines it owns, with a team of the same size, and still sees the cloud as right for young companies and very uneven load. They split on whether an established company gets its money's worth. This covers renting against owning the machines, not every managed service against running the same software ourselves.
- **Sources:**
  - [Azure: use platform as a service](https://learn.microsoft.com/en-us/azure/architecture/guide/design-principles/managed-services) (docs): prefer a managed platform when you don't need control of the infrastructure.
  - [Azure: Kubernetes at the edge](https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/choose-kubernetes-edge-compute-option) (docs): run it yourself when you need the control and your team can own its operations.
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
- **Easily confused with:** 4 (style is chosen once; changing the API comes up every month); 5 (this is how to ask; that is how to be told); 53 (where the screen is made).
- **Sources:**
  - [Microsoft: gRPC compared with HTTP APIs](https://learn.microsoft.com/en-us/aspnet/core/grpc/comparison) (docs): where gRPC fits, and that browsers cannot call it directly.
  - [GraphQL: caching](https://graphql.org/learn/caching/) (docs): GraphQL has no URL per object, so URL-based HTTP caching does not carry over.
  - [GraphQL: security](https://graphql.org/learn/security/) (docs): a query's depth and cost need a limit.
- **DDIA:** chapters 3, 5.

### 4. How do we change an API that others already use?

| Option | Wins when |
| --- | --- |
| **A.** Only add; never remove or rename | The change can be made as an addition with a safe default |
| **B.** Publish a new version and keep the old one running | The change must break something, and callers are outside our control |
| **C.** Change both sides together | We own every caller and can release them at once |

- **What decides:** who owns the callers; can they be made to upgrade (old mobile apps cannot); does the change remove or change meaning; cost of running two versions.
- **What flips it:** the first outside caller rules out C; too many leftovers from additions moves A to B.
- **Easily confused with:** 3 (the style sets which changes are easy); 15 (that is about stored and queued data, which cannot ask for an older version); 36 (a safe rollout does not make a breaking change safe); 39 (the whole system changes behind the contract); 51 (our own table, not a promise to others); 91 (the way a list is paged is part of the promise).
- **Sources:**
  - [Google AIP-180](https://google.aip.dev/180) (docs): adding is compatible under conditions; removing and renaming are not.
  - [Stripe: versioning](https://docs.stripe.com/api/versioning) (docs): each account has a default version, and breaking changes come only in named major releases.
- **DDIA:** chapter 5.

### 5. How does an outside system or a screen learn that something changed?

| Option | Wins when |
| --- | --- |
| **A.** It asks us every so often (polling) | A long delay is fine, few ask and seldom, or the other side cannot receive calls |
| **B.** We call it (webhook) | The other side is a server with an address, news should arrive soon, and asking would mostly find nothing new |
| **C.** A connection stays open (WebSocket or streaming) | News must arrive within seconds and the receiver can't be called: a screen that a person watches, or a device behind a router |

- **What decides:** how fresh it must be; can the receiver be called; how often things change; how many receivers; what happens to a missed event.
- **What flips it:** a receiver behind a firewall moves B to A; a live map moves A to C.
- **Easily confused with:** 3 (style of request, not direction); 13 (that is between our own systems, where we can run a broker); 55 (the same change for thousands at once).
- **Keep in mind:** whatever wins, a missed event needs a way to catch up, usually by asking.
- **Sources:**
  - [GitHub: about webhooks](https://docs.github.com/en/webhooks/about-webhooks) (docs): webhooks need less effort than polling, and when calling the API is fine.
  - [Stripe: webhooks](https://docs.stripe.com/webhooks) (docs): events can repeat and arrive out of order.
  - [RFC 6455, WebSocket](https://www.rfc-editor.org/rfc/rfc6455) (docs): one two-way connection as the alternative to HTTP polling.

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
- **Easily confused with:** 7 (where the copy lives); 8 (how the copy is corrected); 10 (a slow read is not yet a reason to change databases); 11 (an index is one cure; that asks which one); 18 (what the reader may see, not how fast); 19 (copies help reads; splitting helps writes); 31 (analysts' questions belong here only when a replica is enough, as in Phase 0's D2-S5); 40 (one feed per person, where the writer does the work); 42 (a cached copy, not a second field we must keep right).
- **Also accepted:** write-through (6 B) and deleting on write (8 B) both answer “a change must show soon”. Write-through wins when the first read after a change must be fast, deleting when one slow read is fine. An answer key that picks one accepts the other as second best.
- **Phase 0:** this was D2, with the same options and 8 scenarios. The author marked 2 of them contested, and the blind runs wavered on the same 2.
- **Sources:**
  - [AWS: caching strategies](https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/Strategies.html) (docs): lazy loading, write-through and expiry, with the cost of each.
  - [PostgreSQL: indexes](https://www.postgresql.org/docs/current/indexes-intro.html) (docs): indexes speed up reads but add work to every change; unused ones should go.
  - [Azure: materialised view](https://learn.microsoft.com/en-us/azure/architecture/patterns/materialized-view) (docs): when a precomputed view fits and when it doesn't.
  - [AWS: read replicas](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_ReadRepl.html) (docs): for read-heavy load, updated asynchronously.
- **DDIA:** chapters 2, 3, 4, 13.

### 7. Where does the cached copy live?

| Option | Wins when |
| --- | --- |
| **A.** In the browser or at the edge (CDN) | Many people get the same bytes, far away, and a link can carry a version |
| **B.** In a shared cache next to the services | Servers must agree on the value, or the data is too big for each server's memory |
| **C.** In each server's own memory | The data is small, read on nearly every request, and may differ between servers for a while |

- **What decides:** is it the same for everyone or personal; size; must servers agree; distance to the user; what happens when the cache is empty.
- **What flips it:** personal data rules out a shared edge copy; adding servers makes C hit the source harder.
- **Easily confused with:** 6 (whether to cache at all); 8 (how the copy is corrected); 9 (sending one user to one server keeps its memory useful).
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

### 9. How are requests spread over our servers?

| Option | Wins when |
| --- | --- |
| **A.** By connection, without looking inside | The balancer can't or needn't read each request: it is not HTTP, or it must stay encrypted up to the server, or connections are short and alike |
| **B.** By request, each server in turn | Requests cost about the same, and servers are alike |
| **C.** By request, to the server with the least in progress | Requests differ in cost, or servers differ in speed, and a broken server that quickly answers with errors is taken out |
| **D.** By key, so the same user or item reaches the same server | Each server keeps something useful for that key, such as a warm cache, losing it only costs time, and no single key is a large share of the traffic |

- **What decides:** can the balancer read each request; how long connections live; how much requests differ in cost; does a server hold anything worth returning to; the biggest key's share.
- **What flips it:** a few long connections, as gRPC makes, move A to B or C; one very popular key means D needs a limit per server that spills over to the next one, or moves to C.
- **Easily confused with:** 7 (a cache that all servers share makes D unnecessary); 37 (more servers, not how work is spread over them).
- **Sources:**
  - [Google SRE Book: Load Balancing in the Datacenter](https://sre.google/sre-book/load-balancing-datacenter/) (docs): taking turns can leave servers unevenly loaded when request costs or machines differ.
  - [Kubernetes blog: gRPC Load Balancing without Tears, 2018](https://kubernetes.io/blog/2018/11/07/grpc-load-balancing-on-kubernetes-without-tears/) (docs): long-lived gRPC connections defeat balancing by connection, so requests must be balanced.
  - [Consistent Hashing with Bounded Loads, 2016](https://arxiv.org/pdf/1608.01350) (paper): keys can be kept with their server while no server is allowed to go far above the average load.
- **DDIA:** chapter 5.

### 10. Which kind of database holds this data?

| Option | Wins when |
| --- | --- |
| **A.** Relational | Records refer to each other, must change together, or questions are not known yet |
| **B.** Document | Each record is read and saved whole, fields vary across most of the data, and it must spread over machines by that record's key; for less than that, a JSON column in A is enough |
| **C.** Wide-column or key-value | Writes are very many, and every read is by a known key |
| **D.** A search engine beside the main database | People search text by relevance, and the database's own search is not enough |
| **E.** Graph | The main questions follow links whose number of steps isn't known, again and again; for a few such questions, a recursive query in A is enough |

- **What decides:** the questions asked; what must change together; write volume; how much the shape varies; one more system to run.
- **What flips it:** a new need for reports across records moves B or C to A; writes beyond one machine, with every read by a known key, move A to C.
- **Easily confused with:** 6 (a slow read may only need a cache or an index); 11 (a slow query may only need the right index); 19 (splitting the database you have, or changing its kind); 31 (questions for analysts belong elsewhere); 41 (two stores of the same kind can write in opposite ways); 57 (what the search compares, words or meaning, wherever it runs); 79 (the best store on paper may not repay running one more).
- **Keep in mind:** measurements over time fit A, split by date, up to a point; with very many a second, a store made for them (time series) is the usual answer.
- **Sources:**
  - [Azure: data store models](https://learn.microsoft.com/en-us/azure/architecture/data-guide/technology-choices/understand-data-store-models) (docs): which model suits which work, and that one store rarely suits all.
  - [Bigtable, 2006](https://static.googleusercontent.com/media/research.google.com/en//archive/bigtable-osdi06.pdf) (paper): no full relational model and, as published, no general transactions across rows.
  - [PostgreSQL: JSON types](https://www.postgresql.org/docs/current/datatype-json.html) (docs): a relational table can hold JSON documents; changing one locks its whole row.
  - [PostgreSQL: full-text search](https://www.postgresql.org/docs/current/textsearch-intro.html) (docs): a relational database has its own text search.
  - [PostgreSQL: recursive queries](https://www.postgresql.org/docs/current/queries-with.html) (docs): a relational database can follow links to any depth, and must be kept from going in circles.
  - [SQL Server: graph overview](https://learn.microsoft.com/en-us/sql/relational-databases/graphs/sql-graph-overview) (docs): a relational database can do what a graph one can; a graph one makes some questions easier to write.
- **DDIA:** chapter 3.

### 11. Which index does this query need?

| Option | Wins when |
| --- | --- |
| **A.** None | The table is small, the query matches a large share of it, or the query is rare and can wait |
| **B.** An index on the columns it filters by, in the right order | It picks a few rows out of many, and reads them often |
| **C.** An index that also holds the columns it returns (covering) | The query is very frequent, returns few columns, and the table changes slowly |
| **D.** An index over only some of the rows (partial) | The query always asks for the same small part, known in advance, such as open orders |

- **What decides:** share of rows it matches; how often it runs; write load; which columns are always given; how often rows change.
- **What flips it:** a filter that skips the first column of B needs another order or another index; every new index slows each write, so a write-heavy table moves C to B, and B to A only when the query is rare.
- **Easily confused with:** 6 (whether an index is the cure at all); 10 (a query no index can serve may need another store); 41 (how every write reaches the disk, not what is indexed); 58 (an index for two directions at once).
- **Sources:**
  - [PostgreSQL: Indexes, introduction](https://www.postgresql.org/docs/current/indexes-intro.html) (docs): every index must be kept up to date on writes, so seldom used ones should be removed.
  - [PostgreSQL: Multicolumn Indexes](https://www.postgresql.org/docs/current/indexes-multicolumn.html) (docs): column order matters, though the database can sometimes skip the first column when it has few different values.
  - [PostgreSQL: Index-Only Scans and Covering Indexes](https://www.postgresql.org/docs/current/indexes-index-only-scans.html) (docs): adding returned columns to an index pays off only when the table changes slowly.
  - [PostgreSQL: Partial Indexes](https://www.postgresql.org/docs/current/indexes-partial.html) (docs): an index over part of the rows avoids indexing common values, when you know which they are.
- **DDIA:** chapter 4.

### 12. Do we keep only the current state, or every change?

| Option | Wins when |
| --- | --- |
| **A.** Only the current state | Nobody will ask how it got there |
| **B.** Current state plus a history table that is only added to | People ask who changed what, but the program works from the current state |
| **C.** The events are the truth, and state is worked out from them | Past states must be rebuilt, often under new rules, and the team can carry the extra complexity |

- **What decides:** who asks about the past; must history be complete or just helpful; how often event formats change; team experience; duty to erase.
- **What flips it:** an audit duty moves A to B; having to recompute the past under new rules moves B to C.
- **Easily confused with:** 13 (a log carries events between systems; it need not be the truth); 33 (keeping every change collides with erasing personal data); 42 (one frozen copy can be all the history a receipt needs).
- **Contested:** Microsoft's guide says most systems don't need C. Martin Fowler calls accounting a strong case for it. Square's ledger only ever adds entries and keeps the balances next to them, which is close to B. They split on whether even a ledger needs C.
- **Keep in mind:** keeping one form for writing and others for reading (CQRS) often comes with this, but can be used without it.
- **Sources:**
  - [Azure: event sourcing](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing) (docs): full history, but costly to move to or from, and more than most systems need.
  - [Fowler: event sourcing](https://martinfowler.com/eaaDev/EventSourcing.html) (essay): the case for it, strongest in accounting, and that many find it awkward.
  - [Square: Books, 2019](https://developer.squareup.com/blog/books-an-immutable-double-entry-accounting-database-service/) (essay): a ledger whose entries never change, with stored balances.
- **DDIA:** chapters 3, 12.

### 13. How does a service tell other parts of the system about an event?

| Option | Wins when |
| --- | --- |
| **A.** Direct call (HTTP or gRPC) | The user must see the other side's answer now |
| **B.** Message queue or pub/sub | Work can wait, comes in bursts, or goes to several consumers, and nobody needs it again |
| **C.** Durable event log (such as Kafka) | Consumers must read old events again, or new ones will want the history |
| **D.** Database table as a queue (outbox) | The message must exist exactly when the saved record does; with modest volume the table is the whole queue, with more it feeds B or C |

- **What decides:** does the sender need the answer; how many consumers; replay; volume; must message and record agree; team size.
- **What flips it:** “show the result on screen” moves B to A; “run it on last month's events” moves B to C; a second and third consumer moves A to B; a strict save-and-send rule puts D in front of B or C.
- **Easily confused with:** 5 (outsiders cannot read our broker); 12 (what is the truth, not how it travels); 14 (whether to split at all); 22 (one message, not a whole business step); 24 (a queue can also be the answer to a slow call); 32 (the same outbox, chosen there to keep two stores in step); 79 (a table we already have may be queue enough).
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
- **Easily confused with:** 2 (whose code it is, not how it is cut up); 13 (services come first, then how they talk); 22 (the price: steps that span services); 39 (the way there, not the shape to end up with); 50 (containers do not ask for many services).
- **Contested:** Independent release is the gain, and everyone lists the same costs. They split on whether the network split is worth it: a Google research paper argues for writing one application and splitting only at deployment, while Microsoft's guide sets out when services pay off.
- **Sources:**
  - [Azure: microservices](https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/microservices) (docs): independent releases, against more moving parts and harder consistency.
  - [Towards Modern Development of Cloud Applications, 2023](https://sigops.org/s/conferences/hotos/2023/papers/ghemawat.pdf) (paper): five costs of splitting by service, and the alternative.
  - [Segment: goodbye microservices](https://www.twilio.com/en-us/blog/developers/best-practices/goodbye-microservices) (essay): a team that went back to one service.
- **DDIA:** chapter 1.

### 15. How strictly do we control the format of messages and stored data?

| Option | Wins when |
| --- | --- |
| **A.** Free-form JSON, agreed by word | One team owns both ends, and the data is short-lived |
| **B.** A schema in code, checked by tests (such as Protobuf) | A few teams share it, and a compatibility check in the build stops a bad change; this holds for replay too |
| **C.** A registry that refuses incompatible formats | Many teams write it from builds we don't control, so only the registry sees every change |

- **What decides:** number of teams reading; how long the data lives; who upgrades first; cost of one bad message.
- **What flips it:** keeping events for replay rules out A; producers outside our builds move B to C; one producer and one consumer move C to A.
- **Easily confused with:** 4 (API callers can stay on an old version; stored data cannot); 51 (rows in a table can be rewritten).
- **Sources:**
  - [Confluent: schema evolution](https://docs.confluent.io/platform/current/schema-registry/fundamentals/schema-evolution.html) (docs): kinds of compatibility, and which side upgrades first in each.
  - [Confluent: when a registry](https://docs.confluent.io/platform/current/schema-registry/why.html) (docs): a registry is for systems that aren't released together, which is why one team with one release can do without.
  - [Azure: message encoding](https://learn.microsoft.com/en-us/azure/architecture/best-practices/message-encode) (docs): JSON can be read without a schema; keeping schemas in a store of their own has a price.
  - [Buf: breaking changes](https://buf.build/docs/breaking/) (docs): the check in the build that compares a schema with its past version.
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
- **DDIA:** chapters 6, 10.

### 17. Does a write wait until the copies have it?

| Option | Wins when |
| --- | --- |
| **A.** Don't wait (asynchronous) | Losing the last moments of writes in a crash is acceptable, and speed matters |
| **B.** Wait for one other copy nearby | A confirmed write must survive one machine, and the copy is close |
| **C.** Wait for a majority | A confirmed write must survive, and one slow or dead copy must not stop writing |

- **What decides:** what a lost write costs; distance between copies; delay allowed; what happens when a copy is down.
- **What flips it:** money or legal records move A to B or C; a copy on another continent moves B to A.
- **Easily confused with:** 16 (where writes go); 18 (what readers see while copies lag); 30 (what is lost when the leader dies); 45 (a copy is no backup).
- **Sources:**
  - [PostgreSQL: standby servers](https://www.postgresql.org/docs/current/warm-standby.html) (docs): asynchronous by default and can lose commits; synchronous is slower and can stall.
  - [GitHub, October 2018](https://blog.github.com/news-insights/company-news/oct21-post-incident-analysis/) (postmortem): writes made just before the failover had not been copied, so neither coast had everything.
- **DDIA:** chapter 6.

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
- **DDIA:** chapters 6, 10, 13.

### 19. Do we split the database over several machines?

| Option | Wins when |
| --- | --- |
| **A.** Not yet: a bigger machine, tuning, moving old rows out | There is headroom on one machine for the growth we can see |
| **B.** Move whole tables or features to their own database | One or two features cause the load, and they are rarely joined with the rest |
| **C.** Shard the same tables over many machines, by hand or with a database that does it (such as Citus) | Writes or data outgrow the biggest sensible machine, and most requests fit in one shard |

- **What decides:** is it reads or writes that hurt; months of headroom; do requests cross the split; time the move takes; team.
- **What flips it:** a read problem moves C back to 6: copies and caches are the cheaper way to spread reads, though sharding spreads them too when each read names its shard key; a year of headroom shrinking to months moves A to C.
- **Easily confused with:** 1 (the general question of scale); 6 (read load needs copies, not splits); 10 (a different kind of database may split by itself); 16 (more leaders for the same data add no write capacity); 20 (what to split by, once you do); 60 (splitting for separation, even when the data is small).
- **Contested:** Sharding late means doing it under pressure, and sharding early means paying for it for years. Notion says it waited too long, but also lists the risks of doing it too soon.
- **Sources:**
  - [MongoDB: sharding](https://www.mongodb.com/docs/manual/sharding/) (docs): bigger machine against many, the added complexity, and queries that must ask every shard.
  - [Azure: PostgreSQL read replicas](https://learn.microsoft.com/en-us/azure/postgresql/read-replica/concepts-read-replicas) (docs): copies for heavy reading where some delay is fine; not for heavy writing.
  - [Citus: what it is](https://docs.citusdata.com/en/stable/get_started/what_is_citus.html) (docs): PostgreSQL that shards tables over machines by itself.
  - [Notion: sharding Postgres, 2021](https://www.notion.com/blog/sharding-postgres-at-notion) (essay): why it became necessary, and the wish to have done it sooner.
- **DDIA:** chapters 1, 2, 7, 8.

### 20. What do we split the data by?

| Option | Wins when |
| --- | --- |
| **A.** Customer or tenant | Nearly every request is about one customer, and no customer is huge |
| **B.** A hash of the record's id | Records are read one by one, and load must be even |
| **C.** A range, such as dates or names in order | Reads ask for neighbours, and new writes do not all land at the end |
| **D.** A combined key: hash one part, sort by the other; big customers split further | One customer's records are read in order, or one customer is too big for a shard |

- **What decides:** what nearly every request knows; the biggest key's share; need for ranges; do keys grow with time.
- **What flips it:** one giant customer moves A to D; a key that starts with the time breaks C.
- **Easily confused with:** 19 (whether to split at all); 33 (splitting by date makes deleting old data easy, but that is a separate reason); 58 (cells of a map can also be the key to split by); 60 (a wall between customers, not a key); 90 (an id that grows with time makes a poor key to split by).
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
- **Easily confused with:** 18 (fresh reads alone don't stop this); 28 (the same clash, but in two copies that cannot see each other); 29 (a lock across machines, not rows); 49 (first ask whether the rule must be checked before confirming at all).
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
- **Easily confused with:** 13 (how one message travels); 14 (steps that span services exist only after a split); 23 (each saga step still needs this); 32 (copies of the same data, not different steps); 49 (undoing a promise to a customer); 73 (steps nobody can list in advance).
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
- **Easily confused with:** 22 (many steps, not one step repeated); 24 (whether to retry); 29 (one worker at a time does not stop a repeat); 54 (work without a connection sends things twice, and then this counts); 90 (a name for the record, not for the attempt).
- **Sources:**
  - [AWS Builders' Library: safe retries](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/) (docs): the caller's id is saved in the same transaction as the change.
  - [Stripe: idempotent requests](https://docs.stripe.com/api/idempotent_requests) (docs): the first answer is saved and replayed; v1 keys may go after 24 hours (2026).
  - [Kafka: design](https://kafka.apache.org/44/design/design/) (docs): at most once, at least once, exactly once.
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
- **DDIA:** chapters 2, 8, 9.

### 25. Something we depend on is down. What does the user get?

| Option | Wins when |
| --- | --- |
| **A.** A clear error | A wrong answer is worse than none: a payment, a medicine dose |
| **B.** The page without that feature | The feature is an extra, and people can finish without it |
| **C.** Another path or an older answer | The other path carries real traffic every day, or an old answer is truly fine |

- **What decides:** is the feature essential; is an old or default answer honest; is the other path used and tested; can it carry the full load.
- **What flips it:** a backup path nobody has used moves C to A or B.
- **Easily confused with:** 24 (one call, not an outage); 27 (we are the ones overloaded); 35 (a whole region is gone); 48 (keeping the damage in one part, whatever the user sees).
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
- **DDIA:** chapters 2, 12.

### 28. Two places changed the same thing without seeing each other. Which change stays?

| Option | Wins when |
| --- | --- |
| **A.** The last one wins | Losing a change is harmless, or each record has one writer |
| **B.** Merge by a rule | Changes can be combined: items in a cart, counters, sets |
| **C.** Keep both and let a person or the program choose | Both matter and no rule is safe: documents, medical notes |
| **D.** Prevent it: each record has a home region that takes all its writes | Records clearly belong to one place, and a longer trip from elsewhere is fine |

- **What decides:** cost of silently losing a change; can changes be combined; is there someone to ask; may the write wait.
- **What flips it:** records that belong to one region, such as a customer's account, move A or B to D; offline editing rules out D.
- **Easily confused with:** 16 (allows the clash in the first place; a rule such as “never below zero” is settled there); 21 (one database sees both changes and can stop one); 49 (merging can still break a rule about the total); 54 (offline work makes such clashes normal).
- **Sources:**
  - [Dynamo, 2007](https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf) (paper): merging carts in the application, or last write wins in the store.
  - [CouchDB: conflicts](https://docs.couchdb.org/en/stable/replication/conflicts.html) (docs): keeps both versions, picks a winner the same way everywhere, and leaves merging to the application.
- **DDIA:** chapters 6, 9.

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
  - [etcd: failures](https://etcd.io/docs/latest/op-guide/failures/) (docs): a new leader is elected by itself; without a majority, writes stop.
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
- **Easily confused with:** 6 (enough when a copy of the database does the job; this asks where analysis should live); 10 (the store for the product itself); 32 (how the data gets there); 61 (what runs the job, not how fresh the answer is); 62 (once we do, when a number is done).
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
- **Easily confused with:** 8 (a cache can simply expire); 13 (telling, not copying; its outbox is the same tool); 22 (different steps, not the same data); 31 (what the copy is for); 39 (moving house, not keeping two homes); 42 (the same fact twice in one database, where one transaction can fix both).
- **Keep in mind:** C is the same outbox as 13 D, and often feeds a broker.
- **Sources:**
  - [Debezium: features](https://debezium.io/documentation/reference/stable/features.html) (docs): reading the log catches every change, quickly, with no change to the data model.
  - [Debezium: outbox](https://debezium.io/documentation/reference/stable/transformations/outbox-event-router.html) (docs): avoids a service's data and its events disagreeing.
  - [AWS: transactional outbox](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html) (docs): the double-write problem.
- **DDIA:** chapters 1, 6, 12, 13.

### 33. How long do we keep personal data, and in what form?

| Option | Wins when |
| --- | --- |
| **A.** Keep it in full for as long as a law or contract says | A law or an open contract requires it, such as invoices |
| **B.** Keep it for a time we set ourselves, then delete or summarise it | It is useful now, but only totals matter later |
| **C.** Don't collect it, or remove the person at the start | Nobody can name what it is for |

- **What decides:** the stated purpose; legal duties both ways; harm if it leaks; can every copy be found and deleted.
- **What flips it:** a legal duty to keep moves B to A; “it may be useful one day” moves A to C.
- **Easily confused with:** 12 (history as a design choice); 20 (splitting by date helps deletion); 64 (deleting the key can count as deleting the data only if no other copy exists); 65 (a new purpose, not a longer time); 77 (an agent's notes are personal data too).
- **Laws change:** last checked on 2026-12-22; check again by 2027-06-22.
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
  - [AWS: availability with dependencies](https://docs.aws.amazon.com/whitepapers/latest/availability-and-beyond-improving-resilience/availability-with-dependencies.html) (docs): a part it can't work without limits what it can promise; one it can do without for a while does not.
- **DDIA:** chapter 2.

### 35. What happens when a whole region goes down?

| Option | Wins when |
| --- | --- |
| **A.** Rebuild elsewhere from backups | Hours of downtime and some lost data are acceptable |
| **B.** A standby region, small or full size | Downtime must be minutes, and one region at a time can take the writes |
| **C.** Several regions live at once | Nearly no downtime is allowed, or users are far apart, and conflicting writes are solved |

- **What decides:** downtime and data loss allowed; cost of idle machines; can writes conflict; is the switch practised.
- **What flips it:** a data-loss limit of seconds rules out A; no answer to 28 rules out C.
- **Easily confused with:** 16 (copies that take writes, for speed); 25 (one dependency, not everything); 30 (one leader, not a region); 34 (sets the target first); 45 (a standby copies the mistake too); 48 (a fault that travels: a release, a request).
- **Sources:**
  - [AWS: disaster recovery options](https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html) (docs): four strategies, from backups to several live regions near zero recovery time.
- **DDIA:** chapter 6.

### 36. How does a new version reach users?

| Option | Wins when |
| --- | --- |
| **A.** Stop, replace, start | A short break is fine, or two versions must never run together |
| **B.** Machine by machine (rolling) | Both versions can run side by side, and faults show quickly |
| **C.** A small share of traffic first (canary) | There is enough traffic to compare, and a bad release hurts many |
| **D.** Two full copies and a switch (blue-green) | Going back must be instant, and paying for both for a while is fine |

- **What decides:** can versions run together; traffic to learn from; how fast to go back; does the release change data; cost.
- **What flips it:** a database change the old version can't live with rules out B, C and D until it is split into compatible steps; too little traffic moves C to B or D.
- **Easily confused with:** 4 (whether callers survive the change); 38 (what wakes someone after a release); 39 (months and two systems, not hours and two versions); 51 (the table changes on its own schedule, before or after the code); 71 (a test before any user sees it).
- **Keep in mind:** a change of settings can break as much as new code, and deserves the same care: a small share first, and a way back.
- **Sources:**
  - [Google SRE workbook: canarying](https://sre.google/workbook/canarying-releases/) (docs): a partial, time-limited release compared with the rest.
  - [AWS Builders' Library: safe deployments](https://builder.aws.com/content/3ErTKQOTKc5NIw031UePBPxTQ6I/automating-safe-hands-off-deployments) (docs): growing waves, waiting time and automatic rollback.
  - [AWS Builders' Library: rollback safety](https://builder.aws.com/content/3F04j2yRAAMBuPSPs50xwXZqg01/ensuring-rollback-safety-during-deployments) (docs): splitting a format change into two compatible releases, so going back stays safe.
  - [Kubernetes: deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) (docs): replacing gradually or all at once.
- **DDIA:** chapter 2.

### 37. How do we have enough machines for the peak, and what do we pay for it?

| Option | Wins when |
| --- | --- |
| **A.** Pay for spare capacity all the time | Load jumps faster than machines start, or we must survive losing a zone |
| **B.** Add machines as load rises | Load climbs over many minutes, and machines start quickly |
| **C.** Add machines before a known peak | The peak has a time: lunch, payday, a match |

- **What decides:** how fast load rises; how fast a machine is ready; is the peak predictable; cost of idle; can the database follow.
- **What flips it:** slow-starting servers move B to C or A; a database at its limit makes all three useless.
- **Easily confused with:** 1 (a new design, not more machines); 9 (new servers help only when requests reach them); 27 (what gives until capacity arrives); 50 (some kinds start in seconds, some in minutes); 63 (paying for them, once there are enough).
- **Sources:**
  - [AWS: predictive scaling](https://docs.aws.amazon.com/autoscaling/ec2/userguide/ec2-auto-scaling-predictive-scaling.html) (docs): for repeating peaks and slow starts, against reacting to load.
  - [Azure: autoscaling](https://learn.microsoft.com/en-us/azure/architecture/best-practices/auto-scaling) (docs): for load that can be predicted, add machines on a schedule; otherwise react to measurements.
  - [AWS Builders' Library: static stability](https://builder.aws.com/content/3K9SiqiJ369TGkkGzqPM95BuYWI/static-stability-using-availability-zones) (docs): machines already running when a zone fails: 50% extra over three zones (2019).

### 38. What wakes someone at night, and what can wait?

| Option | Wins when |
| --- | --- |
| **A.** Wake someone for what users feel: errors, slow answers | People depend on it at all hours, and there is enough traffic to tell a fault from noise |
| **B.** Wake someone for a cause, before users feel it: a disk nearly full | The cause always ends in harm, soon, and someone can still stop it |
| **C.** A ticket or a dashboard, and nobody wakes | It can wait until morning, or nobody could do anything at night |

- **What decides:** are users hurt now, or certain to be soon; can someone act on it; can it wait; how many alarms the team already ignores; enough traffic to see a pattern.
- **What flips it:** a cause alarm that people have learned to ignore moves B to C; a noisy alarm on what users feel needs a better threshold, not a ticket; a cause that has led to an outage every time moves C to B; with a few requests an hour, A needs help, such as artificial traffic or grouping small services.
- **Easily confused with:** 34 (sets the target; this watches it); 36 (a bad release is caught by comparing, often before anyone is woken); 52 (what is there to look at once someone is awake).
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
- **Easily confused with:** 4 (the callers stay and the contract changes; here the system behind it changes); 14 (the shape to end up with, not the way there); 32 (keeps old and new data in step on the way); 36 (a new version of the same system, over hours, not months); 51 (one table inside the same system); 79 (whether to replace anything at all).
- **Also accepted:** C inside B, comparing each piece before it switches, when the system is large and a wrong result is costly.
- **Sources:**
  - [Azure: strangler fig](https://learn.microsoft.com/en-us/azure/architecture/patterns/strangler-fig) (docs): replacing piece by piece, and when it doesn't fit: small systems, or requests that can't be intercepted.
  - [GitHub: move fast and fix things](https://blog.github.com/engineering/engineering-principles/move-fast/) (essay): old and new code run on live requests; users always get the old answer, and differences are logged.
  - [TSB bank, 2018 (UK regulator, 2022)](https://www.fca.org.uk/news/press-releases/tsb-fined-48m-operational-resilience-failings) (postmortem): what a failed move costs: the new platform failed at once, and normal business returned only in December. It does not say the move was all at once, so it is no proof against A.
- **DDIA:** chapter 2.

### 40. Do we prepare each person's feed when something is posted, or when they open it?

| Option | Wins when |
| --- | --- |
| **A.** When posted: write it into every follower's list | People open their feed more often than the accounts they follow post, the order is simple, such as newest first, and nobody has a huge number of followers |
| **B.** When opened: gather it from everyone they follow | Feeds are opened rarely compared with how much is posted to them, or the ranking changes often and prepared feeds would have to be made again |
| **C.** Mixed: prepare most, and gather the huge accounts, or a rare visitor's whole feed, when opened | Numbers of followers, or how often people visit, differ enormously |

- **What decides:** opened against posted; the largest number of followers; share of people who come back; how soon a post must appear; is the order ranked, and how often does the ranking change.
- **What flips it:** one account with millions of followers moves A to C; a ranking that changes every week moves A to B; many people who never return move A to C.
- **Easily confused with:** 6 (one shared answer for all, not one per person); 59 (what is on top, not when it is prepared).
- **Sources:**
  - [Feeding Frenzy (Silberstein et al.), 2010](https://jeffterrace.com/docs/feeding-frenzy-sigmod10-web.pdf) (paper): preparing or gathering is best chosen per reader and sender, by how often one posts against how often the other looks.
  - [The Architecture Twitter Uses (talk write-up), 2013](http://highscalability.com/blog/2013/7/8/the-architecture-twitter-uses-to-deal-with-150m-active-users.html) (essay): Twitter prepared timelines on posting, and began gathering the biggest accounts at read time.
  - [LinkedIn: FollowFeed, 2016](https://www.linkedin.com/blog/engineering/feed/followfeed-linkedin-s-feed-made-faster-and-smarter) (essay): LinkedIn chose gathering on read, for less stored data and easier changes to ranking.
- **DDIA:** chapter 2.

### 41. How should the storage engine write to disk?

| Option | Wins when |
| --- | --- |
| **A.** Update pages in place (B-tree) | Reads matter most, above all reads of ranges, and writes are moderate |
| **B.** Append, and merge in the background (log-structured, LSM) | Writes are very many, or disk space and write volume cost most, and slower range reads and merging in the background are acceptable |
| **C.** Keep all the data in memory, with a log on disk | The data fits in memory, the smallest delay is worth its price, and we accept losing the last moment of writes in a crash or pay for a disk write on every change |

- **What decides:** writes against reads; how steady the delays must be; data size against memory; cost of disk; range reads.
- **What flips it:** uneven delays from merging that users feel move B to A; writes that the disk can't keep up with move A to B; if neither keeps up, see 19.
- **Easily confused with:** 10 (which questions a store can answer comes first); 11 (each index is one more thing to write).
- **Sources:**
  - [Optimizing Space Amplification in RocksDB, 2017](https://www.cidrdb.org/cidr2017/papers/p82-dong-cidr17.pdf) (paper): at Facebook, a log-structured store used under half the disk space of a B-tree store on the same work.
  - [MyRocks: LSM-Tree Database Storage Engine, 2020](https://www.vldb.org/pvldb/vol13/p3217-matsunobu.pdf) (paper): log-structured storage brings costs: slower range reads, more memory for filters, and possible stalls from merging.
  - [Redis: Persistence](https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/) (docs): keeping data in memory with a log can still lose the last second of writes at the default setting.
- **DDIA:** chapter 4.

### 42. Do we store a fact once, or copy it to where it is read?

| Option | Wins when |
| --- | --- |
| **A.** Once, and look it up (normalised) | The fact changes, many records point to it, and looking it up is fast enough |
| **B.** Copied next to each reader, and updated everywhere (denormalised) | It is read far more often than it changes, looking it up is what makes the read slow, and we can say how old a copy may be and repair one that missed a change |
| **C.** Kept as it was: the value used at the time | The record must show how it was then: the price and address on an old order |

- **What decides:** how often it changes; how many copies, and can that number grow without limit; how old a copy may be; is the lookup really the slow part; should old records follow the change.
- **What flips it:** a copied value that starts to change often moves B to A; “the receipt must not change” moves A to C.
- **Easily confused with:** 6 (a cache may be thrown away; a copied field is part of the record); 12 (every change is kept, not one moment); 32 (two stores, not two places in one).
- **Keep in mind:** C is not a copy made for speed. The price that was agreed is a fact of its own.
- **Sources:**
  - [MongoDB: Handle Duplicate Data](https://www.mongodb.com/docs/manual/data-modeling/handle-duplicate-data/) (docs): copying pays when updates are rare; frequent updates of copies cost a lot.
  - [Data on the Outside vs on the Inside (Helland), 2005](https://www.cidrdb.org/cidr2005/papers/P12.pdf) (paper): data kept as fixed, numbered versions always reads the same, however late it is read.
- **DDIA:** chapter 3.

### 43. How do people prove who they are when they sign in?

| Option | Wins when |
| --- | --- |
| **A.** Our own password sign-in, with a second factor | People have no account elsewhere that we can rely on, not everyone can use passkeys, and we can run sign-in and account recovery safely |
| **B.** Passkeys, kept on the person's device or synced by their phone or password manager | Stolen, reused or phished passwords are the main danger, people have recent devices, and there is a safe way back for someone who loses them |
| **C.** An identity provider signs them in (OpenID Connect or SAML) | Staff or business customers already have company accounts, or we don't want to hold passwords |

- **What decides:** who the users are; harm of a stolen account; do they have a company account; how an account is recovered; who runs it.
- **What flips it:** business customers who want to decide themselves who gets in move A to C; a wave of phishing moves A to B.
- **Easily confused with:** 47 (programs, not people); 92 (who checks the person, not what they carry afterwards).
- **Keep in mind:** A and B are often offered side by side; the question is what people use by default. With C, signing a leaver out at the provider does not by itself end their session in our app (see 92).
- **Sources:**
  - [NIST SP 800-63B-4: Authentication (2025)](https://pages.nist.gov/800-63-4/sp800-63b.html) (docs): passwords are not phishing-resistant; services at the middle assurance level must offer at least one phishing-resistant way to sign in.
  - [Mandiant: theft from Snowflake customer accounts (2024)](https://cloud.google.com/blog/topics/threat-intelligence/unc5537-snowflake-data-theft-extortion) (postmortem): passwords stolen by malware years earlier still opened accounts that had no second factor.
  - [Microsoft Entra: revoke user access](https://learn.microsoft.com/en-us/entra/identity/users/users-revoke-access) (docs): signing someone out at the identity provider does not by itself end a session the application issued.
  - [Okta support system breach, root cause (2023)](https://sec.okta.com/articles/2023/11/unauthorized-access-oktas-support-case-management-system-root-cause/) (postmortem): an identity provider can itself be breached and its customers' sessions taken over.

### 44. Where is the main permission check?

| Option | Wins when |
| --- | --- |
| **A.** At the gateway, before any service | The rule is coarse and is about the caller only: signed in, a paying plan, an admin area |
| **B.** Inside the service that owns the data | The rule depends on the record: this order belongs to this customer |
| **C.** In the database, row by row | One forgotten filter would show one customer's data to another, and the program does not connect as an administrator or the owner of the table, who skip these rules |
| **D.** By one shared set of rules, kept in one place (a service or a library), which every service asks and obeys | Many services share the same rules, and the rules must change in one place |

- **What decides:** does the rule depend on the record; how many services share it; harm of one forgotten check; delay allowed per request; what happens when the checker gives no answer.
- **What flips it:** “only your own orders” moves A to B; one forgotten filter that already leaked data adds C under B; the same rule copied into a fifth service moves B to D.
- **Easily confused with:** 46 (how the rules are written, not where they run); 47 (may this service call at all; then, may this user); 60 (how far the data is apart, whatever the check does); 75 (what is allowed is one thing; what needs a question first is another); 92 (proof of who it is, not of what they may do).
- **Keep in mind:** these stack. A is a good early check but never the only one for records, and C is a second net under B. When the checker gives no answer, refuse.
- **Sources:**
  - [OWASP: Authorization Patterns Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Patterns_Cheat_Sheet.html) (docs): shared rules owned in one place do not require one central running service; a check with no valid answer should refuse.
  - [OWASP: Microservices Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Microservices_Security_Cheat_Sheet.html) (docs): the gateway is an early coarse check; each service still checks access to its own records.
  - [PostgreSQL: Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) (docs): row rules filter every normal query, but admins and usually the table owner bypass them.
  - [Zanzibar: Google's authorization system (2019)](https://www.usenix.org/system/files/atc19-pang.pdf) (paper): a shared permission service is on the path of user requests, so it must answer fast and stay up.

### 45. How do we get data back after someone destroys it?

| Option | Wins when |
| --- | --- |
| **A.** A full copy every night | Losing up to a day is acceptable |
| **B.** A full copy plus the change log, so we can rebuild the data as it was at any moment | Losing hours of work is too much, or we must get back to just before a bad command or release |
| **C.** A or B, plus a copy out of reach: one that nobody with normal rights can change or delete, or that is offline | An attacker, or a mistake with a powerful account, could destroy the data and the backups together |

- **What decides:** how much work may be lost; how long a restore may take; who can delete the backups; who owns the test restore, and when it last worked.
- **What flips it:** a day of lost orders moves A to B; a mistake noticed days later needs B, with a log kept for that long; an account that can delete everything, or ransomware, adds C to either.
- **Easily confused with:** 17 (copies guard against a dead machine, not against a wrong command); 35 (a lost region, not lost data: every live copy repeats a deletion at once).
- **Keep in mind:** copies that follow the live database are not backups, and going back in time takes back the good changes made since, too.
- **Sources:**
  - [GitLab: database outage of January 31 (2017)](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/) (postmortem): backups had been failing without anyone noticing, because nobody owned testing them.
  - [PostgreSQL: point-in-time recovery](https://www.postgresql.org/docs/current/continuous-archiving.html) (docs): a full copy plus the change log restores to any moment, but only the whole database cluster at once.
  - [CISA: #StopRansomware guide](https://www.cisa.gov/stopransomware/ransomware-guide) (docs): keep backups offline and test restoring them, because ransomware looks for backups to destroy.
- **DDIA:** chapter 2.

### 46. How do we describe who may do what?

| Option | Wins when |
| --- | --- |
| **A.** Roles: a person gets a role, a role gets rights | There are a few clear jobs, and the same rights hold for every record of a kind |
| **B.** Rules over attributes: country, amount, time, department | Rights depend on facts about the person, the record or the moment, and we can live without an easy list of who may open each thing |
| **C.** Relationships: owner, member, shared with | People share single items with each other, and rights pass down through folders, teams or accounts |

- **What decides:** do rights differ per record; who grants them; can we list who has access; how often new roles are invented.
- **What flips it:** a new role for every customer or exception moves A to B or C; “share this with a colleague” moves A to C.
- **Easily confused with:** 44 (where the rule is checked, whatever its form).
- **Keep in mind:** they mix. OWASP's guide prefers B or C for applications, because roles are easy at first but multiply as a product grows; the price of B is that it is hard to list who can open a given thing.
- **Sources:**
  - [NIST SP 800-162: Attribute-Based Access Control (2014)](https://nvlpubs.nist.gov/nistpubs/specialpublications/nist.sp.800-162.pdf) (docs): roles can multiply ('role explosion'); attribute rules make it hard to list who can open a given thing.
  - [Zanzibar: Google's authorization system (2019)](https://www.usenix.org/system/files/atc19-pang.pdf) (paper): relationships express owners, viewers, groups and rights passed down from folders, and can be expanded to see who has access.
  - [OWASP: Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) (docs): OWASP advises preferring attribute or relationship rules over roles for applications.

### 47. How does one service know that another is allowed to call it?

| Option | Wins when |
| --- | --- |
| **A.** It trusts everything inside the private network | It is one small system with one team, nothing in it is sensitive, and nothing outside can reach it: a risk taken knowingly |
| **B.** A secret key that the caller sends | There are few callers, often outside, and every key has an owner and can be replaced quickly |
| **C.** Each service has its own short-lived identity (mutual TLS or a workload token) | Many services call each other, and one broken into must not open the rest |

- **What decides:** harm if one service is broken into; number of services; who owns each key.
- **What flips it:** a second team or outside code in the same network moves A to C; keys that nobody can replace quickly move B to C.
- **Easily confused with:** 43 (people, not programs); 44 (this service may call; may this user see the record?).
- **Keep in mind:** this proves which service is calling, not for which user. When the answer depends on the user, the caller also passes proof of the user that the next service can check, on top of B or C. A bare user id in the request proves nothing.
- **Sources:**
  - [NIST SP 800-207: Zero Trust Architecture (2020)](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-207.pdf) (docs): being on the private network should earn no trust by itself.
  - [Google Cloud: BeyondProd](https://cloud.google.com/docs/security/beyondprod) (docs): each service has its own identity; a separate short-lived ticket carries the end user's identity; this limits what one broken-into service can do.
  - [Cloudflare: Thanksgiving 2023 security incident](https://blog.cloudflare.com/thanksgiving-2023-security-incident/) (postmortem): attackers got in with a token and service accounts that were not replaced after a leak because they were believed unused.
  - [OWASP: Microservices Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Microservices_Security_Cheat_Sheet.html) (docs): the user's identity is passed in a form each service can check, and the calling service is identified separately.
  - [RFC 8693: OAuth 2.0 Token Exchange (2020)](https://www.rfc-editor.org/rfc/rfc8693.html) (docs): a service can exchange a token for a new one to call another on a user's behalf.

### 48. How far may one failure spread?

| Option | Wins when |
| --- | --- |
| **A.** Everything is shared | An outage for everyone is bearable, and splitting would cost more than it saves |
| **B.** Separate pools for each dependency, kind of work or group of customers | One slow dependency, heavy job or heavy customer uses up what the rest needs |
| **C.** Several complete copies that share nothing, each taking part of the traffic (cells) | An outage for everyone is unacceptable, and the work can be split by one key, such as the customer, with little crossing between copies |

- **What decides:** how many customers one fault may hit; can the work be split; cost of idle room in each part; who sends each request to its copy, and can that fail.
- **What flips it:** a bad release or a harmful request that still takes everyone down moves B to C, as long as releases go out one copy at a time; work that spans all customers moves C back to B.
- **Easily confused with:** 25 (what the user sees when it fails); 35 (a lost region, not a bad release or request); 60 (parts for the customers' sake: law, contract, privacy).
- **Sources:**
  - [AWS: what is a cell-based architecture](https://docs.aws.amazon.com/wellarchitected/latest/reducing-scope-of-impact-with-cell-based-architecture/what-is-a-cell-based-architecture.html) (docs): cells are independent copies that share no state, so a bad release or a harmful request stays in one.
  - [AWS: when to use cells](https://docs.aws.amazon.com/wellarchitected/latest/reducing-scope-of-impact-with-cell-based-architecture/when-to-use-a-cell-based-architecture.html) (docs): cells cost more and need a routing layer and special tooling, so they suit the most critical systems.
  - [Azure: bulkhead pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/bulkhead) (docs): separate pools per dependency or per group of callers stop one from using up what others need, at some cost in efficiency.
  - [Slack: migration to a cellular architecture (2023)](https://slack.engineering/slacks-migration-to-a-cellular-architecture/) (essay): Slack's cells are one per availability zone, so a sick zone can be drained; they are not split by customer.
- **DDIA:** chapter 2.

### 49. Must this rule never be broken, or may we break it and repair it?

| Option | Wins when |
| --- | --- |
| **A.** Check it in one place before we confirm | A break can't be made good at a price we accept: a user name, money that can't be got back |
| **B.** Set it aside for some minutes, then confirm it or let it go | The person needs time to finish: tickets, a delivery slot |
| **C.** Confirm at once, and repair the few breaks | A break is rare, we will notice it, we can make it good with a refund or an apology, and waiting loses more |

- **What decides:** can a break be made good, and at what price; how often it would happen; what waiting costs; is this one large enough to check; can the real world break it anyway.
- **What flips it:** a break that harms someone or breaks a law moves C to A; stock that is miscounted or damaged in the real world anyway makes C cheaper to accept.
- **Easily confused with:** 21 (how to check it, once we decide to); 22 (undoing steps of one process); 28 (two copies that disagree, not a rule that is broken); 62 (a number corrected later, not a promise broken).
- **Keep in mind:** setting something aside is itself checked in one place, so B is A with a time limit. Checking the large ones and repairing the small ones is common.
- **Sources:**
  - [Building on Quicksand (Helland, Campbell), 2009](https://arxiv.org/pdf/0909.1788) (paper): either wait to check before confirming, or confirm at once and be ready to apologise; the business decides.
  - [Coordination Avoidance in Database Systems, 2014](https://arxiv.org/pdf/1402.2237) (paper): some changes can never break a rule when done apart (adding to a balance with a floor); others can (taking from it).
  - [US 14 CFR 250.5: oversold flights](https://www.law.cornell.edu/cfr/text/14/250.5) (law): airlines may sell more seats than they have and pay passengers who cannot board.
- **DDIA:** chapters 10, 13.

### 50. What does our code run on?

| Option | Wins when |
| --- | --- |
| **A.** Virtual machines | The software needs the whole machine or a special system, there are a few steady servers, or old software moves as it is |
| **B.** Containers on a cluster we manage (such as Kubernetes) | We need fine control over how many services run together, and a team exists to look after it |
| **C.** A platform that runs our code or containers for us | We don't need control of the machines or the cluster |
| **D.** Functions that run on demand | Work comes in bursts or rarely, each piece is short and keeps nothing between calls, and a slow first start now and then is fine or worth paying to avoid |

- **What decides:** number of services; is there a platform team; steady or bursty load; how long one piece of work runs; slow starts; need for control.
- **What flips it:** steady heavy load moves D to B or C; a cluster that takes more care than the services on it moves B to C.
- **Easily confused with:** 2 (the kind of machine, not who runs the software); 14 (how the code is divided); 37 (how many, not which kind).
- **Keep in mind:** one system can use several of these; decide for each part.
- **Sources:**
  - [Azure: choose a compute service](https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/compute-decision-tree) (docs): more control means more to manage; take a managed Kubernetes cluster when you need access to Kubernetes itself.
  - [Cloud Programming Simplified: a Berkeley view on serverless (2019)](https://arxiv.org/abs/1902.03383) (paper): functions suit stateless work; starting new ones can be slow, and state must live elsewhere.
  - [AWS Lambda limits](https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html) (docs): one function run has a hard time limit.
  - [AWS Lambda: provisioned concurrency](https://docs.aws.amazon.com/lambda/latest/dg/provisioned-concurrency.html) (docs): slow first starts can be removed by paying to keep instances ready.
- **DDIA:** chapter 1.

### 51. How do we change the shape of a table that is in use?

| Option | Wins when |
| --- | --- |
| **A.** Change it directly | The table is small, or the database makes this change without rewriting or reading through the table |
| **B.** In steps: add the new, write both, copy the old rows, switch reads, remove the old | The meaning or place of data changes, and old and new code run at the same time |
| **C.** A tool builds a changed copy of the table and swaps it in | The table is large, the direct change would lock it for too long, there is room for a second copy, and the tool can handle this table |

- **What decides:** size of the table; does this change lock it; does code of two versions run at once; is there disk space for a copy; how to go back.
- **What flips it:** old code that can't read the new shape rules out a change in one step, A or C, and calls for B; a table too large to lock moves A to C.
- **Easily confused with:** 4 (callers outside; here only our own code reads the table); 15 (messages already sent can't be rewritten; rows can); 36 (code can go back in minutes; changed data often can't); 39 (a whole system, not one table).
- **Keep in mind:** on a busy table even an instant change can stop all traffic while it waits for a lock. Whatever wins, give it a short limit on waiting, and try again.
- **Sources:**
  - [PostgreSQL: ALTER TABLE](https://www.postgresql.org/docs/current/sql-altertable.html) (docs): some changes are instant even on large tables; others rewrite the whole table and its indexes.
  - [GoCardless: Zero-downtime Postgres migrations](https://gocardless.com/blog/zero-downtime-postgres-migrations-the-hard-parts/) (postmortem): a quick change that waits for a lock blocks every query behind it.
  - [Stripe: Online migrations at scale, 2017](https://stripe.com/blog/online-migrations) (essay): moving data in steps: write both, copy old rows, move reads, then writes, then remove the old.
  - [gh-ost: requirements and limitations](https://raw.githubusercontent.com/github/gh-ost/master/doc/requirements-and-limitations.md) (docs): a copy-and-swap tool has limits, such as no foreign keys.
- **DDIA:** chapters 3, 5.

### 52. What do we record so that we can find the cause of a problem?

| Option | Wins when |
| --- | --- |
| **A.** Numbers over time (metrics) | We need to see that something is wrong, how much and since when, cheaply and for all traffic |
| **B.** A log line with details for each event | The question is about one customer or one request |
| **C.** A trace that follows one request through every service | A request crosses many services, and nobody can tell where the time went |

- **What decides:** one service or many; do we ask about all traffic or one request; how many different values, such as customer ids; cost of storing; keeping personal data out of it.
- **What flips it:** “it is slow, but every team says it isn't us” moves A or B to C; wanting the numbers split by customer moves that question from A to B.
- **Easily confused with:** 38 (who is told, and when).
- **Contested:** Everyone agrees that each kind helps. They split on which is the base. Google's SRE book builds on numbers, with alerts and dashboards, and keeps logs and traces beside them. Charity Majors argues that detailed event records should be the one source, and numbers a poor base; her company sells that approach.
- **Keep in mind:** most systems start with A and add the others. Usually only a sample of traces is kept, so the one a customer complains about may be missing.
- **Sources:**
  - [Dapper, Google's tracing system (2010)](https://static.googleusercontent.com/media/research.google.com/en//archive/papers/dapper-2010-1.pdf) (paper): traces follow a request across services; they are sampled to keep the cost down and leave out message contents for privacy.
  - [Google SRE book: monitoring distributed systems](https://sre.google/sre-book/monitoring-distributed-systems/) (docs): metrics with alerts and dashboards work well on their own; keep other inspection tools separate and loosely linked.
  - [Prometheus: instrumentation practices](https://prometheus.io/docs/practices/instrumentation/) (docs): labels with many different values do not belong in metrics; analyse those elsewhere.
  - [OpenTelemetry: handling sensitive data](https://opentelemetry.io/docs/security/handling-sensitive-data/) (docs): whoever records telemetry is responsible for keeping personal data out of it.
  - [Charity Majors: is it time to version observability? (2024)](https://charity.wtf/p/is-it-time-to-version-observability-signs-point-to-yes) (essay): argues wide, detailed event records should be the main store, and numbers are a poor base.
- **DDIA:** chapters 1, 2.

### 53. What do people run: pages from the server, an app in the browser, or an installed app?

| Option | Wins when |
| --- | --- |
| **A.** Pages built on the server, or built ahead | People mostly arrive from a search or a link, read or do one short thing, and the first view must be fast |
| **B.** An app that runs in the browser | People work in it for a long time, and each click should answer at once; it can still be installed from the browser and work offline |
| **C.** An installed app on the phone or computer | It needs what a browser does not give: position while the screen is off, work that goes on while the app is closed, or a place in the app store |

- **What decides:** reading or working; first view against later clicks; what it needs from the device; how fast a fix must reach everyone.
- **What flips it:** tracking a position while the screen is off moves A or B to C; a fix that must reach everyone within the hour moves C to A or B.
- **Easily confused with:** 3 (how the screen asks for data); 54 (work without a connection, whichever kind of app it is).
- **Sources:**
  - [web.dev: Rendering on the web (2019, updated 2026)](https://web.dev/articles/rendering-on-the-web) (docs): building pages on the server or ahead of time shows content sooner and sends less code than building them in the browser.
  - [W3C: Geolocation](https://www.w3.org/TR/geolocation/) (docs): a web page gets position updates only while it is visible.
  - [Apple: App Review](https://developer.apple.com/distribute/app-review/) (docs): every app update is reviewed first: on average at least half within a day and 90% within two days.

### 54. What can people do with no connection?

| Option | Wins when |
| --- | --- |
| **A.** Nothing: say that they are offline | The data is worthless when old, or acting without the server is unsafe |
| **B.** Read what was saved last time | People need to look things up on the move, and seldom change anything |
| **C.** Work as usual, and send the changes later | The work must go on in cellars and lifts, clashes are rare or can be merged, and it is all right if the server refuses a change later and the person is told |

- **What decides:** how often the connection drops; reading or changing; can two people change the same thing; what may be kept on a device that can be lost; can the device throw the saved copy away.
- **What flips it:** a courier who must confirm a delivery in a cellar moves B to C; money or the last seat must wait for the server, for that one action.
- **Easily confused with:** 23 (what was saved offline may be sent twice); 28 (what to do once two changes clash); 53 (long offline work is one reason to install an app).
- **Keep in mind:** this is decided for each action, not once for the whole app.
- **Sources:**
  - [Android: Build an offline-first app](https://developer.android.com/topic/architecture/data-layer/offline-first) (docs): some writes must happen online (a bank transfer); others can be saved on the device and sent later, which brings conflicts.
  - [Kleppmann et al.: Local-first software (2019)](https://www.inkandswitch.com/essay/local-first/) (paper): working on a local copy suits documents and personal data, not banking, shopping or ride-sharing, which a central server serves well.
  - [MDN: Storage quotas and eviction criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) (docs): a browser may delete what a web app saved; Safari does so after seven days of browser use without a visit to that site.
- **DDIA:** chapter 6.

### 55. Many people watch the same thing live. How does each change reach them?

| Option | Wins when |
| --- | --- |
| **A.** Push every change to every watcher | Watchers are few, or each person must get each message soon: a chat |
| **B.** Push a joined-up update every second or so | Changes come faster than people can see them, so many can be sent as one, or only the newest kept: positions, counts, reactions |
| **C.** Watchers fetch a copy that the edge keeps for a few seconds | There are very many watchers, all see the same, and seconds of delay are fine |

- **What decides:** number of watchers of one thing; changes per second; may an older change be dropped once a newer one exists; how late it may be; do all see the same.
- **What flips it:** one match with a million watchers moves A to B or C; where every message must be seen, B may join messages but not drop any.
- **Easily confused with:** 5 (which way one receiver hears of a change); 56 (sound and picture, not changes in data).
- **Sources:**
  - [Lightstreamer: General Concepts](https://lightstreamer.com/distros/ls-server/7.4.9/docs/General%20Concepts.pdf) (docs): when values change faster than needed, a server can drop older ones and send only the latest.
  - [Fastly: Request collapsing](https://www.fastly.com/documentation/guides/concepts/cache/request-collapsing/) (docs): the edge can turn many requests for the same thing into one request to the server.
  - [Discord: Maxjourney, a million users in one server (2023)](https://discord.com/blog/maxjourney-pushing-discords-limits-with-a-million-plus-online-users-in-a-single-server) (essay): the work of pushing each message grows with the number online, and activity grows with it too.
- **DDIA:** chapter 13.

### 56. How does video reach the people who watch it?

| Option | Wins when |
| --- | --- |
| **A.** One file they download as it plays | Clips are short, one quality plays well enough for everyone, and nothing is live |
| **B.** Short pieces in several qualities (such as HLS), through the edge | Connections vary or videos are long, and a delay of some seconds is fine, live or not |
| **C.** A live connection for sound and picture (WebRTC) | People talk to each other, bid or steer something, and delay must stay under about a second |

- **What decides:** delay allowed; number of watchers; length; how much connections vary; cost of preparing each quality.
- **What flips it:** watchers who must answer by voice move B to C; a large audience that only watches, and can be some seconds behind, moves C to B.
- **Easily confused with:** 55 (small changes in data, not a stream of pictures); 94 (the way in).
- **Sources:**
  - [RFC 8216: HTTP Live Streaming (2017)](https://www.rfc-editor.org/rfc/rfc8216.html) (docs): video is cut into pieces in several qualities; the player switches between them and starts some pieces behind the live edge.
  - [Apple: Enabling Low-Latency HLS](https://developer.apple.com/documentation/http-live-streaming/enabling-low-latency-http-live-streaming-hls) (docs): a low-delay form of HLS brings live delay to about that of television while still using the edge.
  - [Cloudflare Stream: WebRTC](https://developers.cloudflare.com/stream/webrtc/) (docs): a live WebRTC connection can reach many viewers with under half a second of delay.

### 57. Do we search by words, by meaning, or both?

| Option | Wins when |
| --- | --- |
| **A.** By words (full-text) | People type names, codes or exact terms, and must see why something matched |
| **B.** By meaning (vectors made by a model) | People describe what they want in their own words, or in another language than the text, and tests show that the model handles our kind of text |
| **C.** Both, with the two lists joined | Questions come in both kinds, and a missed result costs more than a second index |

- **What decides:** what people type; exact terms or descriptions; must a match be explained; cost of making and refreshing the vectors; do we have test questions from real searches.
- **What flips it:** product codes that B can't find move B to C; searches that find nothing though the item exists move A to C, once spelling and synonyms are taken care of.
- **Easily confused with:** 10 (whether a separate search engine is needed); 59 (which results come back, not their order); 70 (whether a model looks things up at all); 79 (the database we have may already search well enough).
- **Sources:**
  - [Thakur et al.: BEIR (2021)](https://arxiv.org/abs/2104.08663) (paper): on text unlike what the model learned from, search by meaning can do clearly worse than plain word search (BM25).
  - [Microsoft: Hybrid search overview](https://learn.microsoft.com/en-us/azure/search/hybrid-search-overview) (docs): codes, jargon, dates and names are found better by word search; similar ideas with no shared words by vector search.
  - [Elastic: Reciprocal rank fusion](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion) (docs): two result lists with unrelated scores can be joined by their ranks, with no tuning.
- **DDIA:** chapter 4.

### 58. How do we find what is nearby?

| Option | Wins when |
| --- | --- |
| **A.** Filter by a box of coordinates, then measure the distance | There are few enough places to check one by one, some thousands, or the database has no support for maps |
| **B.** A spatial index in the database | There are many places that seldom move, or shapes such as delivery zones |
| **C.** Divide the map into cells, and look things up by cell | Very many positions change every second, or the map is split over machines or counted by area |

- **What decides:** how many things; how many position changes a second in total; points or shapes; do we also count by area.
- **What flips it:** more position changes a second than the database can take move B to C; zones with odd borders move C to B.
- **Easily confused with:** 11 (ordinary columns have one order; places have two); 20 (splitting data by area puts the busy city on one machine).
- **Keep in mind:** distance by road needs a route service on top of any of the three.
- **Sources:**
  - [PostGIS manual: Spatial indexes](https://postgis.net/docs/using_postgis_dbmanagement.html) (docs): without a spatial index a search checks every record; the database offers one for points and shapes.
  - [Redis: GEOADD](https://redis.io/docs/latest/commands/geoadd/) (docs): an in-memory store can keep positions in a sorted set, keyed by a code for the map cell (geohash).
  - [H3: Indexing](https://h3geo.org/docs/highlights/indexing/) (docs): a grid of cells gives each place a key; a large cell only roughly contains its small ones.
- **DDIA:** chapter 4.

### 59. What decides the order of results and suggestions?

| Option | Wins when |
| --- | --- |
| **A.** One simple rule: newest, nearest, best text match | The rule is what people expect, or there is no data about what they choose |
| **B.** A score we make by hand from a few signals | A few known things matter, and people ask why something is on top |
| **C.** A model trained on what people chose | There is plenty of data on what people chose, many signals, and someone to watch the model and retrain it |

- **What decides:** how much data on choices; how many signals; must we explain the order; will new items ever be seen if what is on top gets all the clicks; who looks after it.
- **What flips it:** a hand-made score that nobody dares to change any more moves B to C; too few choices to learn from moves C to B.
- **Easily confused with:** 40 (when the list is made, not its order); 57 (the order of what was found); 67 (whether a model is needed for a task at all).
- **Sources:**
  - [Google: Rules of Machine Learning](https://developers.google.com/machine-learning/guides/rules-of-ml) (docs): start with simple rules while data is thin; once rules grow complex and there is data, a trained model is easier to keep up.
  - [Chaney et al.: Algorithmic confounding in recommendation (2018)](https://arxiv.org/abs/1710.11214) (paper): a system trained on choices its own suggestions shaped makes people's choices more alike without serving them better (shown in simulation).
  - [Sculley et al.: Hidden technical debt in ML systems (2015)](https://proceedings.neurips.cc/paper_files/paper/2015/file/86df7dcfd896fcaf2674f757a2463eba-Paper.pdf) (paper): a trained model brings large ongoing upkeep, including hidden feedback loops.
- **DDIA:** chapter 14.

### 60. How far apart do we keep our customers' data?

| Option | Wins when |
| --- | --- |
| **A.** Shared tables, with the customer's id on every row | There are many small customers, cost per customer matters most, and we accept that restoring one customer alone is hard |
| **B.** A database for each customer | Customers want their own restore or keys, and we can automate the upkeep of every database |
| **C.** A full, separate copy of the system for each | A few large customers pay for it, or a law or contract demands it |

- **What decides:** number and size of customers; what contracts demand; harm of one leak between them; can we restore one customer alone; can one slow down the others; cost of running many copies.
- **What flips it:** one large customer with a strict contract moves A to C for that customer; when upgrading many small databases becomes the team's main work, B moves to A.
- **Easily confused with:** 19 (splitting for size, not for separation); 20 (splitting by customer is a key, not a wall); 44 (a check that holds even when tables are shared); 48 (parts for safety's sake: any customer may land in any part); 64 (who holds the key, not where the data lies).
- **Contested:** They split on how many customers a database each can carry. Microsoft describes very large numbers of them, with its tools for automation. Citus, which sells the other way, says thousands of customers call for shared tables.
- **Keep in mind:** mixing is normal: most customers share, and a few large ones are kept apart.
- **Sources:**
  - [Azure: tenancy patterns for SaaS databases](https://learn.microsoft.com/en-us/azure/azure-sql/database/saas-tenancy-app-design-patterns) (docs): a database per customer can be restored alone and can reach very large counts with automation; shared tables are cheapest but restoring one customer is hard.
  - [Azure Architecture Center: tenancy models](https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/considerations/tenancy-models) (docs): isolation is a spectrum that can differ per layer; a full copy per customer isolates best and costs most.
  - [Atlassian April 2022 outage review](https://www.atlassian.com/engineering/post-incident-review-april-2022-outage) (postmortem): a deletion script hit 775 customers on shared stores, and restoring a subset of them took up to 14 days.
  - [Citus: designing your SaaS database for scale (2016)](https://www.citusdata.com/blog/2016/10/03/designing-your-saas-database-for-high-scalability/) (essay): a vendor's case that separate databases suit 5 to 50 customers and thousands call for shared tables.
- **DDIA:** chapter 7.

### 61. What runs this big job over our data?

| Option | Wins when |
| --- | --- |
| **A.** A program on one machine | The part of the data the job needs fits on one machine, and it finishes in time |
| **B.** A query in the warehouse | The data is already in the warehouse, and SQL, or the code the warehouse can run, can express the job |
| **C.** A cluster that works over files in shared storage | The job needs our own code over files and is too big for one machine, or the warehouse can't run it or charges too much |

- **What decides:** real size of the data after filtering; where the data already is; can the warehouse express it; how often it runs; who can look after a cluster.
- **What flips it:** a job that outgrows its night moves A to B or C; a cluster busy moving little data moves C to A.
- **Easily confused with:** 1 (the same question about the whole system); 31 (where analysis lives and how fresh it is).
- **Sources:**
  - [Scalability! But at what COST? (McSherry et al.), 2015](https://www.usenix.org/system/files/conference/hotos15/hotos15-paper-mcsherry.pdf) (paper): some cluster systems were beaten by one well-written program on a single machine.
  - [Big Data is Dead (Tigani, MotherDuck), 2023](https://motherduck.com/blog/big-data-is-dead/) (essay): most teams have less data than they think and query only a small part (the author sells a one-machine database).
  - [BigQuery: Spark stored procedures](https://docs.cloud.google.com/bigquery/docs/spark-procedures) (docs): a warehouse can also run code in Python or Java, not only SQL.
- **DDIA:** chapters 1, 4, 11.

### 62. Events can arrive late. When do we call a total final?

| Option | Wins when |
| --- | --- |
| **A.** Wait a set time, then publish once | The reader can act only once and can wait, and there is a rule for what still arrives later, such as an adjustment next month |
| **B.** Publish now, and correct it when late events come | People want the number early, and whoever reads it can take a correction |
| **C.** Publish now, and ignore what comes late | The total only guides, and the late share is small and measured |

- **What decides:** how late events really come; can the reader take a correction; cost of waiting; cost of a wrong total.
- **What flips it:** phones that were offline for hours move A to B; money that is paid once and can't be adjusted moves B or C to A.
- **Easily confused with:** 31 (whether to compute from a stream at all); 49 (a broken rule, not an unfinished number).
- **Keep in mind:** some tools drop late events unless told otherwise, so C can happen without anyone choosing it.
- **Sources:**
  - [The Dataflow Model (Akidau et al.), 2015](https://www.vldb.org/pvldb/vol8/p1792-Akidau.pdf) (paper): the right mix of correctness, delay and cost depends on the use.
  - [Apache Flink: Windows, late elements](https://nightlies.apache.org/flink/flink-docs-stable/docs/dev/datastream/operators/windows/) (docs): Flink drops late events by default, and can keep a window open longer or set late events aside.
- **DDIA:** chapter 12.

### 63. The bill is too high. What do we change?

| Option | Wins when |
| --- | --- |
| **A.** Nothing: the cost is worth it | The cost per order is flat or falling, or the rise buys something worth it, and saving more would not repay the engineers' time |
| **B.** Pay less for the same (a commitment for one to three years) | Part of the load runs all the time and will still be there, after what is about to be cut or redesigned is taken out |
| **C.** Use less: smaller machines, less stored, cheaper storage for old data, nothing left running | Much of what we pay for sits idle |
| **D.** Change the design | One part of the design causes much of the cost, such as traffic between zones, and the saving repays the work of changing it |

- **What decides:** cost per order, not the total; steady or changing load; share that sits idle; which part causes it; engineers' time.
- **What flips it:** a planned redesign or move makes a long commitment risky, so B waits; a saving smaller than the work it takes moves D to A.
- **Easily confused with:** 2 (whose service it is, before the bill is tuned); 37 (enough machines for the peak).
- **Keep in mind:** B, C and D add up. The usual order is to cut waste, then commit, and to judge a redesign on its own.
- **Sources:**
  - [FinOps Framework: unit economics](https://www.finops.org/framework/capabilities/unit-economics/) (docs): rising cost is not always bad if value rises with it, so judge cost per unit of value.
  - [FinOps Framework: rate optimization](https://www.finops.org/framework/capabilities/rate-optimization/) (docs): a commitment discount covers steadily running resources and affects what later cuts and redesigns are worth.
  - [FinOps Framework: usage optimization](https://www.finops.org/framework/capabilities/usage-optimization/) (docs): weigh each saving against engineers' time, and switch things off when not needed.
  - [AWS: Savings Plans](https://docs.aws.amazon.com/savingsplans/latest/userguide/what-is-savings-plans.html) (docs): the discount is bought by promising an amount of use for one or three years.
- **DDIA:** chapter 1.

### 64. Who holds the key that can read this data?

| Option | Wins when |
| --- | --- |
| **A.** The storage encrypts it, with keys kept by the provider or us | The danger is a lost or stolen disk; anyone who gets in through the program or the database still reads everything |
| **B.** Our application encrypts the few sensitive fields | People who run the database, or read its backups, must not see a few fields, such as health notes or bank details, and we rarely need to search them |
| **C.** Only the users' own devices hold the keys (end to end) | Even we must not be able to read it, the server only has to store it and pass it on, and users accept that losing every device and recovery key loses the data |

- **What decides:** whom we protect it from; must the server search or change it; what happens when a key is lost; who may be forced to hand it over.
- **What flips it:** a need to search, scan or restore it for the user moves C to B; database staff who must not see it move A to B.
- **Easily confused with:** 33 (data not kept needs no key); 60 (separate places, whoever holds the keys).
- **Sources:**
  - [OWASP: Cryptographic Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html) (docs): which layer encrypts depends on the threat; hardware-level encryption does nothing against a remote break-in.
  - [Apple: iCloud data security overview](https://support.apple.com/en-us/102651) (docs): when only the user's devices hold the keys, the provider cannot help recover lost data.
  - [AWS Database Encryption SDK: searchable encryption](https://docs.aws.amazon.com/database-encryption-sdk/latest/devguide/searchable-encryption.html) (docs): encrypted fields can be searched in limited ways, at the price of revealing something about how values are spread.
  - [MongoDB: Client-Side Field Level Encryption](https://www.mongodb.com/docs/manual/core/csfle/) (docs): the application encrypts fields before sending them, so the database product never sees them in the clear.

### 65. We want to use data for something it was not collected for. May we?

| Option | Wins when |
| --- | --- |
| **A.** Use it, and say so: the new use fits the old one | It is close to why we got the data, people would expect it, nothing sensitive is involved, and little can go wrong for them |
| **B.** Ask the people first, and take no for an answer | It is about them one by one, or goes beyond what they would expect, and they can really refuse and change their mind |
| **C.** Use only totals | The question is about groups, and nobody can be picked out or worked out from the result |
| **D.** Don't | People would not expect it, and would be harmed or upset |

- **What decides:** how close it is to the first purpose; would people expect it; persons or groups; can they really refuse; harm if it goes wrong; can a person be found again in the result.
- **What flips it:** a small group in which one person stands out moves C to B or D; where people can't freely refuse, such as staff, a yes does not count, so B falls away.
- **Easily confused with:** 33 (how long, for the purpose it was collected for); 66 (what is decided with the data).
- **Keep in mind:** this follows EU law; other places differ, and data such as health records has stricter rules.
- **Laws change:** last checked on 2026-12-22; check again by 2027-06-22.
- **Sources:**
  - [GDPR Article 6(4): new purposes](https://gdpr-info.eu/art-6-gdpr/) (law): without consent or a law, a new use is allowed only if it is compatible with the original purpose, judged by the link, the context, the kind of data, the consequences and safeguards.
  - [GDPR recital 43: freely given consent](https://gdpr-info.eu/recitals/no-43/) (law): consent is not a valid ground where there is a clear imbalance of power.
  - [EU Article 29 Working Party: anonymisation techniques (2014)](https://ec.europa.eu/justice/article-29/documentation/opinion-recommendation/files/2014/wp216_en.pdf) (docs): totals can be anonymous if people can no longer be picked out, linked or inferred; anonymising is itself a further use of personal data.
  - [NIST SP 800-188: De-Identifying Government Datasets (2023)](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-188.pdf) (docs): small counts in tables can identify people and are hidden below a threshold.
  - [GDPR Article 5: principles](https://gdpr-info.eu/art-5-gdpr/) (law): data may not be used in ways incompatible with why it was collected; statistics and research with safeguards are not counted as incompatible.
- **DDIA:** chapters 1, 14.

### 66. May a machine decide this about a person?

| Option | Wins when |
| --- | --- |
| **A.** The machine decides, and people can object | A wrong answer costs little and is put right quickly: a voucher, the order of a queue |
| **B.** The machine suggests, and a person decides | It touches someone's income, home, credit or health, and that person sees the facts and has the time and the power to overrule |
| **C.** No score: decide by open rules or not at all | We can't show that the score is fair or explain it, and changing what it predicts does not cure that; some uses are banned outright |

- **What decides:** harm of a wrong answer to that person; can it be put right; what exactly the score predicts, and is that what we care about; can we explain it; are some groups wrong more often; do its results become its next training data.
- **What flips it:** a loan, a job or an account closed for good moves A to B; people who approve every suggestion without reading turn B into A; a score that can't be shown to be fair moves B to C.
- **Easily confused with:** 65 (whether the data may be used for this at all); 67 (whether AI can do it well); 72 (the reader of an answer); 75 (what a program does for us).
- **Contested:** EU law relies on a person who can really overrule the machine. Ben Green's review of the evidence says people mostly can't do that job, and that the rule gives false comfort. They split on whether B protects anyone, not on whether the harm matters.
- **Keep in mind:** in the EU, a serious decision may be fully automatic only for a contract, with clear consent, or under a law that has its own safeguards. With a contract or consent, the person can always have a human look at it. A score that others simply follow counts as the decision.
- **Laws change:** last checked on 2026-12-22; check again by 2027-06-22.
- **Sources:**
  - [GDPR Article 22: automated decisions](https://gdpr-info.eu/art-22-gdpr/) (law): a solely automated decision with legal or similarly serious effect is allowed only for a contract, with explicit consent, or under a law with its own safeguards; with a contract or consent, people can get a person involved and contest it (unofficial copy of the law).
  - [EU Article 29 Working Party: automated decisions guidelines (2018)](https://ec.europa.eu/newsroom/article29/redirection/document/49826) (docs): a person who approves without real influence does not count; the reviewer needs the authority and competence to change the decision.
  - [Obermeyer et al.: racial bias in a health algorithm (2019)](https://chmi.berkeley.edu/news/dissecting-racial-bias-in-an-algorithm-used-to-manage-the-health-of-populations) (paper): a score that predicted cost instead of need rated Black patients healthier than they were; changing what it predicts removed the bias.
  - [Green: flaws of human oversight policies (2022)](https://arxiv.org/abs/2109.05067) (paper): evidence suggests people cannot do the oversight that policies expect of them.
  - [EU AI Act Annex III: high-risk uses](https://artificialintelligenceact.eu/annex/3/) (law): scoring for credit, hiring and public benefits is classed as high-risk (unofficial copy of the law).
  - [Lewis Silkin: the Digital Omnibus on AI enters into force (2026)](https://www.lewissilkin.com/insights/2026/07/27/the-digital-omnibus-on-ai-enters-into-force-today-102nedo) (essay): the AI Act's duties for these high-risk uses now start on 2 December 2027.
  - [EU Court of Justice, C-634/21 SCHUFA (2023), press release](https://curia.europa.eu/jcms/upload/docs/application/pdf/2023-12/cp230186en.pdf) (law): a credit score that a lender relies on heavily is itself an automated decision.
- **DDIA:** chapter 14.

### 67. Is AI the right tool for this?

| Option | Wins when |
| --- | --- |
| **A.** Ordinary code and rules | The rules can be written down and stay few enough to keep up to date, or the answer must be exactly the same every time |
| **B.** A model trained for this one task | There are many labelled examples, the answer is a number or a category, volume is high, and someone will keep its data fresh and retrain it |
| **C.** A large language model | The input is free text or pictures, the tasks vary or there are too few examples to train on, and a wrong answer can be caught |

- **What decides:** can the rules be written down; labelled examples; harm of a wrong answer, and who catches it; volume and delay; must it explain itself.
- **What flips it:** a steady stream of one narrow task with many examples moves C to B; an answer that must always be exact moves C to A; rules that need a new exception every week move A to B or C.
- **Easily confused with:** 59 (ordering is the usual first task for a small trained model); 66 (whether a machine should do it at all); 73 (how much freedom the model gets, once we use one).
- **Keep in mind:** they combine: rules for the easy and the forbidden cases, a model for the rest.
- **Moves fast:** last checked on 2026-12-22; check again by 2027-06-22.
- **Sources:**
  - [Google, Rules of Machine Learning](https://developers.google.com/machine-learning/guides/rules-of-ml) (docs): a simple rule is a fine first version; once a rule set grows complex, a learned model is easier to maintain.
  - [Hidden Technical Debt in Machine Learning Systems (2015)](https://proceedings.neurips.cc/paper_files/paper/2015/file/86df7dcfd896fcaf2674f757a2463eba-Paper.pdf) (paper): a trained model is cheap to build and expensive to keep running.
  - [NIST AI Risk Management Framework 1.0 (2023)](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.100-1.pdf) (docs): alternatives without AI must be weighed when managing the risk.

### 68. Which size of model does this work need?

| Option | Wins when |
| --- | --- |
| **A.** The largest model | We don't yet know what is possible, our tests show that only the largest passes, or volume is too low for saving to repay the work |
| **B.** A small model | Our own tests show it is good enough, and volume or speed matters |
| **C.** A small one first, and the large one for the hard cases | Most requests are easy, we can tell cheaply which are not, and there is enough traffic and enough checked examples to tune that split |

- **What decides:** result on our own test cases; cost per request; delay; share of hard cases; can we tell them apart; how long the model may think, a second dial on many models.
- **What flips it:** a small model that passes the tests moves A to B; a check that can't tell hard cases moves C to A or B.
- **Easily confused with:** 69 (where it runs, not how large it is).
- **Keep in mind:** vendors advise different starting points: the largest model first, to see what is possible, or a small one first for simple work at high volume. Either way, our own tests decide where it ends.
- **Moves fast:** last checked on 2026-12-22; check again by 2027-06-22.
- **Sources:**
  - [OpenAI, A practical guide to building agents](https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf) (docs): set the bar with the most capable model, then swap in smaller ones where results stay acceptable.
  - [Anthropic, Choosing the right model](https://platform.claude.com/docs/en/about-claude/models/choosing-a-model) (docs): starting with the small cheap model and upgrading only for proven gaps is also a sound route; how hard the model is told to think is a second dial.
  - [FrugalGPT (2023)](https://arxiv.org/abs/2305.05176) (paper): trying a cheap model first can save much, but needs labelled examples that resemble real traffic.

### 69. Do we call a hosted model, or run one ourselves?

| Option | Wins when |
| --- | --- |
| **A.** Call a provider's model | We want the strongest models, load varies, or nobody can run the machines; and we can test again and move when the provider retires a model |
| **B.** Run an open model on our own servers | Data may not go to any outside provider, load is large and steady enough to keep the machines busy, or we must decide when the model changes; and an open model passes our tests |
| **C.** Run a small model on the user's device | It must work offline, or the data should never leave the device, and a small model that these devices can run passes our tests |

- **What decides:** may the data leave; quality needed; steady or uneven load; who runs the machines; what happens when the provider retires a model.
- **What flips it:** machines that stand idle most of the day move B to A; data that may not reach any outside party moves A to B or C, but first check whether the provider's terms on training and region are enough.
- **Easily confused with:** 2 (the same question for any other service); 68 (a small enough model opens the way to running it ourselves).
- **Moves fast:** last checked on 2026-12-22; check again by 2027-06-22.
- **Sources:**
  - [OpenAI, API deprecations](https://developers.openai.com/api/docs/deprecations) (docs): hosted models are retired; this vendor promises at least 6 months' notice for generally available ones, unless safety or compliance needs faster.
  - [Cost-benefit of on-premise LLM deployment (2025, preprint)](https://arxiv.org/abs/2509.18101) (paper): own servers pay off mainly at very high volume or under strict data-location rules; small models can break even within months, larger ones take years (approx., 2025).
  - [Chrome for Developers, Client-side AI](https://developer.chrome.com/docs/ai/client-side) (docs): on-device AI keeps data local, but its models are inherently smaller.

### 70. The model's answers fall short. Do we put more in the prompt, look things up, or train it?

| Option | Wins when |
| --- | --- |
| **A.** Put everything in the prompt | Everything this request may need, for this person, is small enough to send each time |
| **B.** Look up the relevant parts for each question (retrieval) | The material is too large to send each time; it is found by a search or by asking our own database |
| **C.** Train the model on examples (fine-tuning) | The facts are there but the style, the format or the judgement is still wrong, or a cheaper model must learn one task; and we have good examples |

- **What decides:** are facts missing, or behaviour; size of the material; how often it changes; must the answer show its source; may this model be trained at all, and can we still train and run it when the vendor changes.
- **What flips it:** a collection that outgrows the prompt, or makes each request too slow or dear, moves A to B; a wish for current facts moves C to B; retrieval that keeps missing the right part of a small collection moves B to A.
- **Easily confused with:** 57 (how the looking up is done); 77 (what it learned while working for us).
- **Keep in mind:** they are often combined. In A and B alike, our own code must check what this person may see before it reaches the model.
- **Moves fast:** last checked on 2026-12-22; check again by 2027-06-22.
- **Sources:**
  - [Retrieval-Augmented Generation (2020)](https://arxiv.org/abs/2005.11401) (paper): looking facts up in an outside store gave more factual output than the model's memory alone, and the store can be updated.
  - [Lost in the Middle (2023)](https://arxiv.org/abs/2307.03172) (paper): models can miss facts placed in the middle of a long prompt.
  - [Does Fine-Tuning LLMs on New Knowledge Encourage Hallucinations? (2024)](https://arxiv.org/abs/2405.05904) (paper): training in new facts is slow to take and raises made-up answers.
  - [OpenAI, Optimizing LLM accuracy](https://developers.openai.com/api/docs/guides/optimizing-llm-accuracy) (docs): separate two problems: missing context (prompt or retrieval) and inconsistent behaviour (fine-tuning).
  - [OpenAI, API deprecations](https://developers.openai.com/api/docs/deprecations) (docs): an offer to train can end. Customers there can no longer start training themselves since 15 December 2026, and a trained model ends with its base model. Others still offer it, [Google](https://docs.cloud.google.com/gemini/platform/models/capabilities/tuning) among them.

### 71. Who judges whether the AI's answers are good enough to release?

| Option | Wins when |
| --- | --- |
| **A.** Checks in code against known answers | The right answer can be checked: a category, a number, valid output, a passing test |
| **B.** A second model scores it against a written guide | Answers are free text, there are too many for people, and its scores have been compared with people's, again whenever the judge or the input changes |
| **C.** People who know the subject read a sample | It is new, the harm of an error is high, or nobody has yet written down what good means |

- **What decides:** can right be checked by code; how many cases; harm of a missed error; does the judge agree with people; are the cases like real use.
- **What flips it:** a judge that disagrees with the experts moves B to C; a mistake that people keep finding, and that code can recognise, moves C to A.
- **Easily confused with:** 36 (real users, a few at a time); 72 (each answer in use, not the system before release).
- **Keep in mind:** most releases mix all three. People are always needed, to write the guide and to check the judge.
- **Moves fast:** last checked on 2026-12-22; check again by 2027-06-22.
- **Sources:**
  - [OpenAI, Evaluation best practices](https://developers.openai.com/api/docs/guides/evaluation-best-practices) (docs): a model used as judge must be checked against human labels before being relied on.
  - [Judging LLM-as-a-Judge (2023)](https://arxiv.org/abs/2306.05685) (paper): strong judges agreed with people over 80% of the time on chat answers, but favour position, length and their own style, and are weak at checking maths.
  - [NIST AI 600-1, Generative AI Profile (2024)](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf) (docs): do not judge real-world performance from narrow tests and anecdotes.

### 72. What stands between the model's answer and the person?

| Option | Wins when |
| --- | --- |
| **A.** Nothing: show it, marked as made by AI | The reader can easily see a mistake, and it costs little: a draft the person edits |
| **B.** An automatic check, with a safe answer when it fails | The bad cases can be recognised: a price not in the list, a claim with no source, unsafe content |
| **C.** A person approves it first | A mistake is costly and hard to see, volume is low enough to read each one, and that person has the time and the knowledge to disagree |

- **What decides:** can the reader see a mistake; harm of one; can a program recognise it; volume; delay allowed; does it go to a screen, or to another system that will act on it.
- **What flips it:** a wrong answer that the company would have to pay for moves A to B or C; approvals given without reading move C to B.
- **Easily confused with:** 66 (the person the decision is about, who may never see the answer); 71 (a test on many cases before release); 75 (what it does, not what it says).
- **Keep in mind:** a label that says “made by AI” tells who wrote it, not whether it is right. In 2024 a Canadian tribunal made an airline pay for what its chatbot had said; the decision mentions no such label, so it does not tell what one would change. In the EU, people must be told that they are dealing with an AI, unless it is obvious. What goes on to another system is always checked in code.
- **Moves fast:** last checked on 2026-12-22; check again by 2027-06-22.
- **Sources:**
  - [Moffatt v. Air Canada, 2024 BCCRT 149](https://decisions.civilresolutionbc.ca/crt/crtd/en/item/525448/index.do) (law): an airline had to pay for its website chatbot's wrong statement about fares (British Columbia, a small claim, 14 February 2024; the page opens in a browser, and refuses scripts).
  - [OWASP LLM05:2025 Improper Output Handling](https://genai.owasp.org/llmrisk/llm052025-improper-output-handling/) (docs): model output must be validated before it goes on to other systems.
  - [Anthropic, How we built Claude Code auto mode (2026)](https://www.anthropic.com/engineering/claude-code-auto-mode) (docs): people asked to approve many things stop looking.
  - [EU AI Act, Article 50](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-50) (law): people must be told that they are dealing with an AI; [Article 113](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-113) (law): that applies since 2 August 2026.

### 73. Do we fix the steps, or let the model choose them?

| Option | Wins when |
| --- | --- |
| **A.** One call to a model | One good prompt, perhaps with looked-up facts, does the job |
| **B.** Fixed steps in code, with a model inside some of them (a workflow) | The steps are known, and each must be checked, repeated or explained, even if one of them needs judgement |
| **C.** An agent that picks its next step until it is done | The number and order of steps can't be known, the result can be checked, and risky steps can be undone or need approval |

- **What decides:** are the steps known; can the result be checked; harm of a wrong step; cost and delay allowed; must every run take the same path.
- **What flips it:** an agent that takes the same path every time moves C to B; new exceptions coded every week move B to C.
- **Easily confused with:** 22 (steps known in advance, with undo); 67 (whether to use a model at all); 74 (how many agents, once one is needed).
- **Moves fast:** last checked on 2026-12-22; check again by 2027-06-22.
- **Sources:**
  - [Anthropic, Building effective agents (2024)](https://www.anthropic.com/engineering/building-effective-agents) (docs): use the simplest thing that works; agents are for open-ended problems where the number of steps can't be predicted.
  - [OpenAI, A practical guide to building agents](https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf) (docs): agents suit work that resisted rules: nuanced judgement, unmanageable rule sets, much free text; otherwise plain automation may do.

### 74. One agent or several?

| Option | Wins when |
| --- | --- |
| **A.** One agent | Steps depend on each other, each change relies on earlier choices, or one agent with enough time does it as well |
| **B.** A leading agent that gives parts to helpers | The parts are independent, mostly read and report rather than change things, need much reading, and the answer is worth several times the cost |
| **C.** One agent works, and another checks it with fresh eyes | A second look from a clean start can find real faults, the first agent can weigh what it says, and a miss is costly |

- **What decides:** do the parts depend on each other; how much each part must read; value of the task against its cost; is there a standard to check against.
- **What flips it:** helpers that make choices which don't fit together move B to A; a job too large for one agent's memory moves A to B, above all when time is short.
- **Easily confused with:** 73 (whether an agent is needed at all).
- **Contested:** Everyone agrees that several agents which each change things are fragile. They split on how much the rest gains. Anthropic reports large gains for broad research, at about 15 times the tokens of a chat (2025). A study of 260 set-ups finds anything from +81% to −70%, by the kind of task. Another finds that one agent does as well when it may spend the same tokens (both 2026).
- **Moves fast:** last checked on 2026-12-22; check again by 2027-06-22.
- **Sources:**
  - [Anthropic, How we built our multi-agent research system (2025)](https://www.anthropic.com/engineering/multi-agent-research-system) (docs): helpers win on broad, parallel, high-value research; they used about 15 times the tokens of a chat (approx., 2025) and fit poorly where parts depend on each other.
  - [Cognition, Multi-Agents: What's Actually Working (2026)](https://cognition.com/blog/multi-agents-working) (essay): extra agents work when only one of them makes changes; a reviewer with a clean context finds real bugs.
  - [Kim et al.: Towards a science of scaling agent systems (2026)](https://arxiv.org/abs/2512.08296) (paper): gains for tasks that fall into independent parts, losses for plans that build up step by step.
  - [Tran and Kiela: Single agents against several, with the same budget for thinking (2026)](https://arxiv.org/abs/2604.02460) (paper): with the same thinking tokens, one agent matches or beats several.
  - [Claude Code: Best practices](https://code.claude.com/docs/en/best-practices) (docs): a vendor's advice to have work checked by an agent that hasn't seen how it was made.
  - [Why Do Multi-Agent LLM Systems Fail? (2025)](https://arxiv.org/abs/2503.13657) (paper): failures come from poor design, agents misaligned with each other and weak checking; gains over one agent are often small.

### 75. What may the agent do without asking a person?

| Option | Wins when |
| --- | --- |
| **A.** Only read and suggest | It is new, or a wrong act can't be undone and no fixed limit or approver can hold it |
| **B.** Act alone within set limits, enforced by code outside the model | The act is small or can be undone, and a limit can be stated: refunds up to 20 euros |
| **C.** Ask a person before each act of this kind | The act is costly, public or final, and there are few enough to be read |

- **What decides:** can it be undone; cost of one wrong act, and of a thousand; can the limit be enforced outside the model; how many requests a person would see.
- **What flips it:** a person who approves everything without reading moves C to B with tighter limits; one costly wrong act moves B to a tighter limit or to C.
- **Easily confused with:** 44 (the check itself, which agents must pass too); 66 (what is decided about someone); 72 (what it says, not what it does); 76 (text that tries to change what it does).
- **Keep in mind:** a second model that judges each act is a third kind of check, for acts too varied for a written limit and too many for a person. It misses some, so it does not replace B or C where the harm is high.
- **Moves fast:** last checked on 2026-12-22; check again by 2027-06-22.
- **Sources:**
  - [OWASP LLM03:2026 Excessive Agency](https://genai.owasp.org/llm2026/llm032026-excessive-agency/) (docs): give the fewest tools and rights, have the tool, the system acted on or a check in between enforce permission, not the model, and require a person for high-impact actions; easily undone ones may go alone.
  - [Anthropic, How we built Claude Code auto mode (2026)](https://www.anthropic.com/engineering/claude-code-auto-mode) (docs): people approve 93% of prompts; a model that judges each action cuts interruptions but missed 17% of real overeager actions (this product, 2026).
  - [OpenAI, A practical guide to building agents](https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf) (docs): rate each tool by read or write, reversibility and money, and pause or escalate on the high-risk ones.

### 76. The agent reads text from strangers. How do we keep that text from steering it?

| Option | Wins when |
| --- | --- |
| **A.** Take one thing away: strangers' text, private data, or the power to send or change anything | The job can be done without all three together |
| **B.** Keep the part that reads apart from the part that acts | All three are needed, what passes between the parts can be a fixed form or a plan made beforehand, and doing some tasks worse is acceptable |
| **C.** A person approves each thing it sends or changes | All three are needed, and such acts are few enough to be read |
| **D.** Filters and warnings, and someone watching | The worst it could do is harmless or easily undone |

- **What decides:** does it read text that others wrote; does it reach private data; can it send or change anything; how many such acts there are; the worst single result.
- **What flips it:** a new tool that can send messages moves D to A, B or C; an inbox or a web page added to the input does the same; more approvals than a person can read move C to A or B.
- **Easily confused with:** 75 (limits still hold when the agent has been fooled); 77 (a stranger's text that has got into the agent's notes).
- **Keep in mind:** filters are a good extra layer on A, B and C. Researchers who adapted their attacks got past all 12 published defences they tried, most of them more than 90% of the time (2025).
- **Moves fast:** last checked on 2026-12-22; check again by 2027-06-22.
- **Sources:**
  - [Design Patterns for Securing LLM Agents against Prompt Injections (2025)](https://arxiv.org/abs/2506.08837) (paper): once an agent has read untrusted text it must be constrained; general-purpose agents are unlikely to be reliably safe, and each pattern trades away usefulness.
  - [CaMeL: Defeating Prompt Injections by Design (2025)](https://arxiv.org/abs/2503.18813) (paper): fixing the plan from the trusted request stops stranger text changing it, at some loss of tasks done (77% against 84% on one benchmark).
  - [Meta, Agents Rule of Two (2025)](https://ai.meta.com/blog/practical-ai-agent-security/) (docs): have at most two of: untrusted input, private data, power to change things or send out; with all three, a person's approval or another reliable check is needed.
  - [The Attacker Moves Second (2025)](https://arxiv.org/abs/2510.09023) (paper): attackers who adapt got past 12 published defences, mostly over 90% of the time.

### 77. What does the agent remember?

| Option | Wins when |
| --- | --- |
| **A.** Only the current conversation, shortened when it grows | Tasks are finished in one go, and starting fresh is fine |
| **B.** Notes that it writes and reads again later | Work goes on over days, it should learn a person's preferences, or something is dear to find out again |
| **C.** Nothing of its own: it looks up our records each time | The truth lives in a system already, such as orders or bookings, and an old note would be wrong |

- **What decides:** does work outlive one conversation; is the truth already stored somewhere; who else can write to this memory; harm of an old or planted note; personal data and the duty to delete it.
- **What flips it:** a note that contradicts the order system moves B to C; a user who must explain everything again each day moves A to B.
- **Easily confused with:** 33 (how long notes about a person may stay); 70 (facts that were written down for everyone); 76 (the stranger's text while the agent reads it, before it is a note).
- **Keep in mind:** C often goes with A or B. Notes are kept per person, can be seen and deleted, and are read as claims, never as instructions, because others may have planted them.
- **Moves fast:** last checked on 2026-12-22; check again by 2027-06-22.
- **Sources:**
  - [Anthropic, Effective context engineering for AI agents (2025)](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) (docs): shorten long conversations by summarising; keep notes outside for long work; or fetch data when needed instead of copying it.
  - [MINJA: Memory Injection Attacks on LLM Agents (2025)](https://arxiv.org/abs/2503.03704) (paper): a user can plant harmful records in an agent's memory just by talking to it.
  - [GDPR Article 17, right to erasure (unofficial consolidated copy)](https://gdpr-info.eu/art-17-gdpr/) (law): people can require their personal data to be erased, so stored notes must be findable and deletable.

### 79. Do we bring in a new technology, or use what we already run?

| Option | Wins when |
| --- | --- |
| **A.** Use what we run, even if it is a little clumsy here | It can do the job at the size we can see |
| **B.** Add the new one beside it | What we run can't do this job, or only at many times the cost, and a named team will look after the new one for years |
| **C.** Replace the old one with it | What we run falls short, the new one can take over all of its work, and we will finish the move, so that we don't run two for the same job |

- **What decides:** can what we run do it at all, shown by a test; how much worse; who will learn, watch and repair one more system; how many the team looks after already; who is woken when it breaks; will the old one really go.
- **What flips it:** a test in which what we run is ten times too slow moves A to B; two systems that do the same job move B to C, or back to A.
- **Easily confused with:** 2 (who runs it, once we have chosen it); 10 (which kind of store suits the data, if we were starting fresh); 13 (which way to send, not whether to add a system for it); 39 (how to move, once we decide to replace); 57 (what kind of search people need).
- **Keep in mind:** first ask how we would solve this without adding anything. Often it turns out to be possible.
- **Sources:**
  - [“One Size Fits All”: An Idea Whose Time Has Come and Gone, 2005](https://cs.brown.edu/~ugur/fits_all.pdf) (paper): for some jobs a general database is far slower than an engine made for them: about ten times on one stream benchmark (tested by engineers of a company that sold the faster engine).
  - [Azure: data store models](https://learn.microsoft.com/en-us/azure/architecture/data-guide/technology-choices/understand-data-store-models) (docs): one kind of store rarely suits every job in a system.
  - [Choose Boring Technology, 2015](https://mcfunley.com/choose-boring-technology) (essay): the cost of keeping a system running for years is far greater than the trouble of building with what you have; if the new one replaces something, commit to the move.

### 90. What kind of id do new records get?

| Option | Wins when |
| --- | --- |
| **A.** A counter from the database | One database hands them out, and ids are not shown outside |
| **B.** A random id (UUID version 4) | Many places create ids, and an id must reveal nothing |
| **C.** A random id that sorts by time (UUID version 7) | Many places create ids, the table is large, and showing the creation time is fine |

- **What decides:** who creates ids; table size and write rate; may an id reveal order or time.
- **What flips it:** a second place that creates records moves A to B or C; a large table with many new rows a second moves B to C; an id that must not show when it was made moves C to B.
- **Easily confused with:** 20 (which id the data is split by); 23 (a key the caller makes, to recognise a repeat).
- **Keep in mind:** whatever an id looks like, 44 still applies.
- **Sources:**
  - [RFC 9562](https://www.rfc-editor.org/rfc/rfc9562) (docs): version 4 is poor for database indexes; version 7 sorts by time.
- **DDIA:** chapter 10.

### 91. How does a long list get split into pages?

| Option | Wins when |
| --- | --- |
| **A.** Page numbers (offset) | Lists are short, and people jump to a page |
| **B.** “After this item” (cursor) | Lists are long or change while being read |
| **C.** A file made in the background | Someone wants everything |

- **What decides:** list length; does it change; jumping or scrolling; person or program.
- **What flips it:** a list that grows or changes while people read it moves A to B; a partner who wants everything each night moves B to C.
- **Easily confused with:** 4 (changing the way a list is paged breaks every caller).
- **Sources:**
  - [PostgreSQL: LIMIT and OFFSET](https://www.postgresql.org/docs/current/queries-limit.html) (docs): a large offset may be slow, because skipped rows are still computed.
  - [Google AIP-158: pagination](https://google.aip.dev/158) (docs): page by a token the caller can't read, and from the start: adding pages to an existing call breaks its callers.

### 92. Where does the proof that a user is signed in live?

| Option | Wins when |
| --- | --- |
| **A.** A session kept on the server | Access must end at once, and one system checks it |
| **B.** A signed token that carries everything (such as JWT) | Many services check it, and waiting until it expires, such as the end of a shift, is fine |
| **C.** A short token plus a stored one to renew it | Many services check it, access must end within minutes, and nobody will sign in that often |

- **What decides:** how fast access must end; how many services check; cost of a lookup.
- **What flips it:** “shut this person out now” moves B to C or A; a fifth service that must ask the session store on every request moves A to C.
- **Easily confused with:** 43 (the first check; this is what every later request shows); 44 (what this person may do, once we know who it is).
- **Sources:**
  - [OWASP: JSON Web Tokens](https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_Cheat_Sheet.html) (docs): ending a token early needs a stored list, which gives up being stateless.
  - [OWASP: session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) (docs): a session is ended on the server; deleting the cookie does not stop a stolen copy.
  - [RFC 9700, OAuth security, 2025](https://www.rfc-editor.org/rfc/rfc9700.html) (docs): a token used to renew must be replaced at each use, or tied to its owner, when the client is public.

### 94. Which way do large uploads travel?

| Option | Wins when |
| --- | --- |
| **A.** Through our servers | Files are small, or must be checked before they are stored |
| **B.** Straight to file storage, with a signed link | Files are large or many, and checking afterwards is fine |
| **C.** Straight to storage in parts that can resume | Files are very large, or connections drop |

- **What decides:** file size; must it be checked first; connection quality; server cost.
- **What flips it:** uploads that keep our servers busy move A to B; a film sent over a phone connection moves B to C.
- **Easily confused with:** 56 (the way out to many viewers).
- **Sources:**
  - [AWS S3: uploads with presigned URLs](https://docs.aws.amazon.com/AmazonS3/latest/userguide/PresignedUrlUploadObject.html) (docs): the client can send the file to storage itself, not through our servers.
  - [AWS S3: multipart upload](https://docs.aws.amazon.com/AmazonS3/latest/userguide/mpuoverview.html) (docs): parts can be paused, resumed and sent again; advised from 100 MB (2026).

## The control decisions in detail

Taught only in the closing unit. They are here so that nothing before it teaches them by accident.
Their ladders are in a [file of their own](ladders/controls.md).

### 93. What do we store for the time of a future event?

| Option | Wins when |
| --- | --- |
| **A.** The exact moment (UTC) | The moment is the same for everyone: a live broadcast, a job a machine runs |
| **B.** The local time plus the name of its time zone | People turn up by the clock on the wall there: an appointment, a class |
| **C.** A plain date or time, with no zone | It means the same reading of the clock wherever you are: a birthday, a public holiday |

- **What decides:** is it tied to one place; what should happen when that place changes its clock rules; do people or machines act on it.
- **Watch for:** pre-ordered meals and opening hours in the story must not explain time zones or clock changes. 31's daily reports, 37's known peaks, the note on work at a set time (N28) and the note on clocks (N74) stay in one country.
- **Sources:**
  - [W3C: dates, times and time zones](https://www.w3.org/TR/timezone/) (docs): a future event needs its zone, not only the offset, to work out the local time; zone rules can change; when to use a time without a zone.
  - [RFC 5545, calendars](https://www.rfc-editor.org/rfc/rfc5545) (docs): the same three forms: without a zone, in UTC, and local time with a zone.

### 95. Is the code of several services kept in one place, or does each service have its own?

| Option | Wins when |
| --- | --- |
| **A.** One repository for all of it | Code is shared a lot, one change often touches several services, and we can keep the tools fast as it grows |
| **B.** One repository for each service | Services rarely share code, each needs its own tools or releases, or some people may see only a part |

- **What decides:** how much code is shared; how often one change crosses services; who may see what; who looks after the tools; must everything use the same version of a library.
- **Watch for:** 14, 15, 36 and the note on infrastructure as files (N46) must not say where code is kept, or how many repositories there are. The note on one shared code base stays about phones (N64), and the one on retries between services about where the code runs (N29): neither may weigh sharing code between services.
- **Sources:**
  - [Advantages and Disadvantages of a Monolithic Repository](https://storage.googleapis.com/gweb-research2023-media/pubtools/4479.pdf) (paper): engineers value one repository for seeing and reusing code and for dependencies kept in one place; many repositories give freedom of tools, control of access, and dependencies that stay as they are until their owner takes a new version.
  - [Software Engineering at Google, ch. 16](https://abseil.io/resources/swe-book/html/ch16.html) (docs): one repository makes it easy to keep one version of everything, but is not the right answer for everyone; separate ones can work when the work is disconnected enough.
  - [Software Engineering at Google, ch. 23](https://abseil.io/resources/swe-book/html/ch23.html) (docs): in one large place, a tool works out from what depends on a change which tests have to run.

### 96. What happens when a user deletes something?

| Option | Wins when |
| --- | --- |
| **A.** It is gone at once | Keeping it does harm, or nobody will want it back |
| **B.** It is marked as deleted, can come back for a set time, and is then erased | People, or our own code, delete by mistake |
| **C.** It moves to a separate archive | A law or a legal claim says keep it, or we must look it up later, and it must not slow down or leak into daily use |

- **What decides:** do people want it back; what points to it; duty to erase or to keep; can every query remember to skip it.
- **Contested:** Google's SRE book calls marking as deleted, then erasing after a delay, the main defence against mistakes. Brandur Leach says bringing things back was never used where they worked, and prefers moving them to a separate table. In a footnote, Leach adds that a former colleague remembers customer records being brought back now and then.
- **Watch for:** 12, 33, 45 and the notes on files (N23) and on tables that only grow (N24) come close. None of them may mention marking a record as deleted, a bin, or bringing one record back. GitLab's report, cited in 45, touches on it in one follow-up, so quote only its part on backups.
- **Sources:**
  - [Google SRE book: data integrity](https://sre.google/sre-book/data-integrity/) (docs): marking as deleted, then destroying after a delay, protects against user and programmer mistakes.
  - [Brandur Leach: soft deletion probably isn't worth it](https://brandur.org/soft-deletion) (essay): marked rows are easy to forget to filter out, and the database can no longer guard links between records.
  - [GDPR Article 17: right to erasure](https://gdpr-info.eu/art-17-gdpr/) (law): personal data must be erased without undue delay when asked on listed grounds, unless a duty or legal claim requires keeping it.
  - [Google AIP-164: soft delete](https://google.aip.dev/164) (docs): an interface with soft delete offers undelete and records when the item will be purged.

### 97. How does someone without an account get to see one thing?

| Option | Wins when |
| --- | --- |
| **A.** A long link nobody could guess, which we can switch off | A leak does little harm, and it should be easy to pass on |
| **B.** A link that also stops working after a set time | It is private, but only for now |
| **C.** They prove who they are first, for example with a code sent to their email | It matters who looked, or a link passed on would do real harm |

- **What decides:** harm if the link is passed on; must we know who looked; must access end; how much trouble the person will accept.
- **Watch for:** 94 uses a signed link to let a known user upload. It must not say what makes a link safe to share. 43, 44 and 46 must not use shared links as an example.
- **Sources:**
  - [W3C TAG: Good Practices for Capability URLs (2014)](https://www.w3.org/TR/capability-urls/) (docs): secret links should not be the default, should expire and be revocable, and revoking a shared one affects everyone who had it.
  - [Azure Storage: shared access signatures](https://learn.microsoft.com/en-us/azure/storage/common/storage-sas-overview) (docs): anyone who gets the link can use it, and there is no direct way to tell who did.
  - [Amazon S3: presigned URLs](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html) (docs): a time-limited link works repeatedly until it expires.

### 98. What do our tests use in place of a system we depend on?

| Option | Wins when |
| --- | --- |
| **A.** A stand-in for it, ours or one its owner provides | The real thing is slow, unreliable or costly, and we check now and then that the stand-in still behaves like it |
| **B.** A recorded agreement that both sides test against | The other side is a team we can talk to, and it will run the agreement against its own code |
| **C.** The real thing, or its test version | It is fast, answers the same way every time and is easy to set up; or the danger is in how the two really behave together, and a few slow tests are fine |

- **What decides:** how well we know the other side; will they take part; speed; what a wrong stand-in would hide.
- **Watch for:** the notes on breaking things on purpose (N47), on checking a design with a model (N48) and 71 must not say what a test may use in place of another system.
- **Sources:**
  - [Software Engineering at Google: test doubles (2020)](https://abseil.io/resources/swe-book/html/ch13.html) (docs): prefer the real thing when it is fast, predictable and easy to set up; a fake should be kept by the owners of the real thing and checked against it.
  - [Software Engineering at Google: larger testing (2020)](https://abseil.io/resources/swe-book/html/ch14.html) (docs): a stand-in can drift from the real service; contract tests or recorded traffic keep it honest.
  - [Pact: what it is good for](https://docs.pact.io/getting_started/what_is_pact_good_for) (docs): recorded agreements work when both teams take part; they do not suit public APIs.
