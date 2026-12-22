# Ladders, units 1–5

How to read these: [README](README.md). Options, conditions and sources: the [course map](../course-map.md).

## Unit 1: Scale and choosing

### 1. How much scale do we design for now?

**Setting:** the part that takes orders, in a delivery company that has just opened in one city.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | We open next month. Nobody knows how many will order, and the code is small enough to replace in weeks | **A** today's load | A known limit, and a redesign if we pass it | Sacrificial Architecture (essay only); [Azure: cost optimization](https://learn.microsoft.com/en-us/azure/well-architected/cost-optimization/principles), only for not building past planned growth |
| 2 | Orders have doubled every three months for a year; the code can still be replaced in weeks | **A** still | The same; watch how close the limit is | [Azure: performance efficiency](https://learn.microsoft.com/en-us/azure/well-architected/performance-efficiency/principles), only for waiting with large changes until real use is measured |
| 3 | The code has grown: replacing it would now take three months | **B** about 10× | Work now for load that is not here yet | [Jeff Dean, WSDM 2009 slides](https://static.googleusercontent.com/media/research.google.com/en//people/jeff/WSDM09-keynote.pdf); Sacrificial Architecture |
| 4 | A signed contract brings 50 times the orders on 1 September | **C** the final scale | Months of work before the first extra order, and a costly mistake if the contract falls through | [Google SRE book, ch. 27](https://sre.google/sre-book/reliable-product-launches/), only for asking for capacity well ahead |
| 5 | The part in question is a new page for party orders. Nobody knows whether anyone will open it, and it can be replaced in a week | ↩ **A** today's load | Doing it again later, which is cheap here | Scalability! But at what COST? |

**Also right at step 2:** **B**, since orders that double every three months pass 10 times today's load within a year.

### 2. Do we build it, rent it as a managed service, or run open source ourselves?

**Setting:** software that plans the couriers' routes. One of our engineers has run open source like it before.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | We need routes, as every delivery company does. Use is small and uneven | **B** managed service | A bill that grows with use, and the vendor's limits | Azure: use platform as a service |
| 2 | Customers choose us for hot food from two kitchens on one bike, and nothing on the market plans that | **A** build | A team of our own, for years | [UK GovS 005: Digital](https://www.gov.uk/government/publications/government-functional-standard-govs-005-digital/government-functional-standard-govs-005-digital-html), only for building when no product meets a need |
| 3 | Vendors now sell the same thing, as good as ours, so customers no longer choose us for it | ↩ **B** managed service | Moving over, and one more vendor to depend on | Azure: use platform as a service |
| 4 | Use has become large and steady, and the bill is above what a team to run it would cost | **C** run it ourselves | Being on call, upgrades, spare machines | 37signals (essay only), for the cost; Azure: Kubernetes at the edge, only for needing a team that can run it |
| 5 | The engineer who knew how to run it leaves | ↩ **B** managed service | The higher bill again | Azure: Kubernetes at the edge, only for running it yourself when a team can own it |

**Split:** step 4. One side stays with **B**, because an established company still gets its money's worth from a managed platform. The other takes **C**. Our sources split over machines, not over every managed service.

### 79. Do we bring in a new technology, or use what we already run?

**Setting:** search over all menus. Today the main database does it with its own text search.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Some ten thousand dishes, and in a test the database answers fast enough | **A** use what we run | Clumsier queries, and plainer ranking | PostgreSQL: full-text search (from 10); Choose Boring Technology |
| 2 | A million dishes, and in a test the database is ten times too slow. A named team will look after what comes next | **B** add a new one beside it | A second system to learn, watch and repair for years | “One Size Fits All” |
| 3 | The engine we added can't do what we need next. A newer one can, and it does everything the old one does. Two people have time for it until summer | **C** replace the old one | A move that must be finished; two systems until it is | [Software Engineering at Google, ch. 15](https://abseil.io/resources/swe-book/html/ch15.html); Choose Boring Technology |
| 4 | The search in question is for our own staff: a small list, and in a test the main database is fast enough | ↩ **A** use what we run | A plainer search for staff | PostgreSQL: full-text search (from 10) |

### 34. How reliable does this have to be?

**Setting:** the page with sales figures, and what grows out of it.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Only our own staff use it, and they can wait a day | **A** no promise | Now and then a day without it | Google SRE book, ch. 3 |
| 2 | Restaurants now use it every day. They notice when it is down, but two hours a quarter would not lose them | **B** a modest target | Someone on call, and slower releases once the error budget is spent | Google SRE book, ch. 3 |
| 3 | Restaurants now take their orders on it: each minute down costs more than the engineering that would prevent it, and all it needs can match | **C** a very high target | The next step up may cost 100 times as much (2017), and change gets slower | Google SRE book, ch. 3 |
| 4 | It can no longer work without a partner's system that promises 99.9% | ↩ **B** a modest target | A number a little below the partner's: more spending on our side can't lift it | AWS: availability with dependencies |

## Unit 2: APIs

### 3. What style of API do we offer: REST, gRPC or GraphQL?

**Setting:** the way to read and place orders.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | The callers are restaurants' own programmers, with whatever tools they have | **A** REST | Some screens need several calls, and the contract is looser | Microsoft: gRPC compared with HTTP APIs |
| 2 | The callers are our own services, which call each other all day and stream positions | **B** gRPC | Browsers can't call it directly, and people can't read it as it is | Microsoft: gRPC compared with HTTP APIs |
| 3 | The callers are eight different screens, each with its own mix of data. One team can look after the whole API | **C** GraphQL | No caching by URL, and a limit needed on what one query may cost | GraphQL: caching |
| 4 | It opens to partners we don't know | ↩ **A** REST | Fixed answers again, which fit no screen perfectly | Microsoft: gRPC compared with HTTP APIs |

### 4. How do we change an API that others already use?

**Setting:** the order API. Restaurants' tills and old versions of our phone app call it.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | An order needs a note for the courier; leaving it out is harmless | **A** only add | Fields that stay for ever | Google AIP-180 |
| 2 | All seven amounts in an order change their meaning: they now include tax. An old till must not go on as if nothing had happened (a single price could be put beside the old one) | **B** a new version, the old one kept | Two versions to run, test and one day end | Google AIP-180; Stripe: versioning |
| 3 | The same change, in a part that only two of our own services call, and we can release both at once | **C** change both together | Two releases that must go out as one | [Microsoft: service versioning](https://learn.microsoft.com/en-us/dotnet/framework/wcf/service-versioning), only for the reverse: it can't be done with callers we don't control |
| 4 | A partner's till has started to call that part too | ↩ **B** a new version | Two versions again, for one caller | Stripe: versioning |

### 5. How does an outside system or a screen learn that something changed?

**Setting:** a restaurant chain wants to hear of new orders, the sooner the better.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Its tills sit behind a firewall that lets no call in; a few minutes' delay is bearable | **A** they ask us | Many calls that find nothing, and news as old as the gap between them | GitHub: about webhooks |
| 2 | The chain now has a server with an address | **B** we call them | Repeats, wrong order, and a way to catch up on what was missed | GitHub: about webhooks; Stripe: webhooks |
| 3 | The receiver is a person at a kitchen screen that changes every few seconds | **C** an open connection | Connections to hold, and to open again after every drop | RFC 6455 |
| 4 | The receiver is the tills' server again, but what it waits for is our list of holidays, and hearing of a change a day late does no harm | ↩ **A** they ask us | A change that is seen late | GitHub: about webhooks |

### 91. How does a long list get split into pages?

**Setting:** lists in the restaurants' back office.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | One restaurant's 80 dishes; people jump to page 3 | **A** page numbers | It slows down as lists grow, and shifts when the list changes | PostgreSQL: LIMIT and OFFSET |
| 2 | A chain's orders: two million, with new ones arriving while people read | **B** “after this item” | No jumping to page 40 | PostgreSQL: LIMIT and OFFSET; Google AIP-158 |
| 3 | The reader is the chain's bookkeeping program, which wants all of them every night | **C** a file made in the background | A job and a file to look after, and data as old as the file | [Shopify: bulk operations](https://shopify.dev/docs/apps/build/apis/graphql-admin/bulk-operations/queries) |
| 4 | The list is one closed day's orders, at most a hundred, and people jump about in it | ↩ **A** page numbers | Nothing that matters at this length | PostgreSQL: LIMIT and OFFSET |

## Unit 3: Traffic and caching

### 9. How are requests spread over our servers?

**Setting:** several equal servers behind a balancer. The callers are our own services.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | They open one short HTTP connection for each call, and the calls are all alike | **A** by connection | The balancer can't see how much work each one brings | [Microsoft: gRPC performance](https://learn.microsoft.com/en-us/aspnet/core/grpc/performance) |
| 2 | They now keep a few connections open all day and send every call over them, as gRPC does. Calls still cost about the same | **B** by request, in turn | The balancer must read each request, so encryption ends there | Kubernetes blog: gRPC Load Balancing without Tears |
| 3 | Some requests now take fifty times as long as others | **C** to the least busy | Counting work in progress, and taking out a broken server that answers fast with errors | Google SRE Book: Load Balancing in the Datacenter |
| 4 | What makes a request slow is building a menu. Each server now keeps the menus it has built in memory | **D** by key | A lost server means building its menus again | Consistent Hashing with Bounded Loads |
| 5 | One chain's menu has grown to a third of all requests | ↩ **C** to the least busy | Every server now builds that menu for itself | Consistent Hashing with Bounded Loads |

**Also right at step 5:** stay with **D** and a limit per server that spills over to the next one.

### 6. How do we make reads fast for hot data?

**Setting:** the page that lists a city's restaurants. It is slow because of what it reads from the main database.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | The query plan shows that one query reads the whole table | **E** index and tune | A little more work on every write | PostgreSQL: indexes |
| 2 | Every query is well served now, but at lunch the same few lists are read thousands of times a second. A minute old is fine | **A** cache with expiry | Lists up to a minute old, and a slow read after each expiry | AWS: caching strategies |
| 3 | A restaurant that closes must be gone on the very next read, which must be fast too. All such changes go through one service | **B** write-through cache | Every change is written twice, also for lists that nobody opens | AWS: caching strategies |
| 4 | The page now also shows each restaurant's average delivery time this month, added up from millions of rows. An hour old is fine | **D** precomputed view | A result as old as its last refresh, and the work of refreshing | Azure: materialised view |
| 5 | People can now filter the page, and hardly anyone does it the same way twice. Some seconds old is now fine for all of it | **C** read replicas | Whole copies to pay for, each a little behind | AWS: read replicas |
| 6 | Among the filters is a new one, for which the database reads the whole table | ↩ **E** index and tune | One more index to keep up on every write | PostgreSQL: indexes |

**Also right at step 3:** delete the copy on every write (8 **B**), if one slow read after a change is acceptable.

### 7. Where does the cached copy live?

**Setting:** things that are read far more often than they change, one kind after another. Each step is a new case.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Photos of dishes: the same for everyone, opened on phones far away, and a new photo gets a new name | **A** browser or CDN | A copy that is out can't be called back; a change needs a new name | MDN: HTTP caching |
| 2 | A customer's open basket: personal, and whichever server answers must show the same one | **B** shared cache | A trip over the network each time, and one more system that can fail | AWS Builders' Library: caching; MDN: HTTP caching |
| 3 | The list of 40 delivery zones: read on every request, and servers may differ for a minute | **C** inside each server | Copies that differ for a while, and every new server starts empty | AWS Builders' Library: caching |
| 4 | The list now holds the rules for every street: too big for each server's memory | ↩ **B** shared cache | The trip over the network again | AWS Builders' Library: caching |

### 8. How does a cached copy get corrected when the data changes?

**Setting:** menus in a shared cache. The sooner a sold-out dish disappears the better: each minute costs an angry call or two, and nothing worse.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Chains' own systems write menus straight into our database | **A** expiry | Wrong for up to the set time | AWS: caching strategies (from 6) |
| 2 | All menu changes now go through our own code | **B** delete on write | One slow read after each change; a delete that fails leaves the old menu there, so keep an expiry too | Scaling Memcache at Facebook |
| 3 | At 12:00 thousands ask for the same menu in the second it goes missing, and the database falls over | **D** serve old, refresh behind | Some people see the old menu a moment longer | RFC 5861; Scaling Memcache at Facebook |
| 4 | What is cached is a photo of a dish. Restaurants upload another one now and then | **C** versioned key | Every page must learn the new name, and old files pile up | MDN: HTTP caching (from 7) |
| 5 | It is menus again, in a quiet town, and a partner's system writes them into the database itself | ↩ **A** expiry | Wrong for up to the set time again | AWS: caching strategies (from 6) |

**Also right at step 2:** write-through (6 **B**), when even the first read after a change must be fast.

## Unit 4: Storing data

### 10. Which kind of database holds this data?

**Setting:** the company's data, one kind after another.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Orders: they point to customers, dishes and payments, and must change together with them | **A** relational | A change of shape needs planning, and all writes go to one machine | Azure: data store models |
| 2 | Couriers' positions: tens of thousands of writes a second, always read by the courier's id | **C** wide-column or key-value | No joins, and no questions we didn't plan for | Bigtable |
| 3 | Menus: many millions of them from all over the world, too many for one machine. Each is read and saved whole, nearly every field differs, and each request names its restaurant | **B** document | Questions across menus are hard, and nothing checks the fields for us | Azure: data store models; PostgreSQL: JSON types |
| 4 | The same menus, but people search them by words and want the best match first; the database's own search was tried and falls short | **D** search engine beside it | A second copy to keep in step, and one more system | Azure: data store models; PostgreSQL: full-text search |
| 5 | Accounts linked by shared cards and addresses: fraud checks follow those links all day, for a number of steps nobody knows | **E** graph | One more kind of store, with rarer skills | SQL Server: graph overview |
| 6 | The same question, but asked twice a month | ↩ **A** relational | A slow, harder query now and then | PostgreSQL: recursive queries |

### 11. Which index does this query need?

**Setting:** the table of dishes, which changes slowly.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | The table has 200 rows | **A** none | Every row is read each time, which nobody notices | [PostgreSQL: Examining Index Usage](https://www.postgresql.org/docs/current/indexes-examine.html) |
| 2 | It has ten million rows, and each page asks for one restaurant's dishes | **B** on the filter columns | A little more work on every write | PostgreSQL: Indexes, introduction |
| 3 | This query is now by far the most frequent, and it returns only name and price | **C** covering | A larger index, and gains only while the table changes slowly | PostgreSQL: Index-Only Scans and Covering Indexes |
| 4 | Stock counts move into this table, and now rows change thousands of times a second | ↩ **B** on the filter columns | Each read goes to the table again | PostgreSQL: Index-Only Scans and Covering Indexes |
| 5 | The query is a different one: always the few dishes that wait for approval, one in a thousand | **D** partial | It helps no other query | PostgreSQL: Partial Indexes |

### 42. Do we store a fact once, or copy it to where it is read?

**Setting:** what the list of orders shows beside each order.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | The restaurant's name: it changes now and then, and thousands of orders point to it | **A** once | A lookup on every read | MongoDB: Handle Duplicate Data |
| 2 | The list is opened thousands of times for each change of a name, and measurements show that the lookup is the slow part. A name may be an hour old | **B** copied and kept up to date | One change becomes thousands of writes, and a job repairs what was missed | MongoDB: Handle Duplicate Data |
| 3 | Restaurants now put the dish of the day into the name, so names change about as often as the list is opened | ↩ **A** once | The slower read again | MongoDB: Handle Duplicate Data |
| 4 | What is shown is the price: the customer must see what they agreed to pay | **C** copied and frozen | It never follows a correction; a mistake needs an entry of its own | Data on the Outside vs on the Inside |

### 41. How should the storage engine write to disk?

**Setting:** the store of couriers' positions.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Few couriers so far. Writes are moderate, and people mostly read whole routes | **A** update in place | More disk space, and more written for each small change | Optimizing Space Amplification in RocksDB; MyRocks |
| 2 | Some years on, 150,000 phones send their position each second: 1.2 GB of pages, more than the disk can write | **B** append and merge | Slower range reads, and merging in the background that can stall | MyRocks |
| 3 | Only the newest position of each courier counts now. All of them fit in memory, the smallest delay is worth its price, and losing the last second does no harm | **C** keep it all in memory | The price of memory, and the last second of writes in a crash | Redis: Persistence |
| 4 | Routes are kept again, but phones send only once a minute, and people who read routes feel every uneven delay | ↩ **A** update in place | The larger disk again | MyRocks |

### 12. Do we keep only the current state, or every change?

**Setting:** what the company charges and pays.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Dish prices. Nobody asks what a price used to be | **A** current state | The past is gone | Azure: event sourcing |
| 2 | Restaurants now ask who changed a price, and when | **B** state plus history | A second table, written together with the first | [SQL Server: temporal tables](https://learn.microsoft.com/en-us/sql/relational-databases/tables/temporal/overview) |
| 3 | Couriers' pay: past months must be worked out again whenever the rules change, and the team can carry the extra complexity | **C** events as the source | Old event formats to support for ever, slow rebuilding, and erasing one person gets hard | Azure: event sourcing |
| 4 | New pay rules now count only from the day they start, so nothing past is worked out again. Couriers still ask what changed, and when | ↩ **B** state plus history | Rebuilding the past is no longer possible, only reading it | Azure: event sourcing |

**Split:** step 3. One side takes **C**, since accounts are its strongest case. The other takes **B** even here: entries that never change, with the balances kept beside them.

### 90. What kind of id do new records get?

**Setting:** delivery reports, which staff and couriers read.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | One database hands out the ids, and only our staff see them | **A** a counter | One place must hand them out, and the number tells how many there are | [OWASP: insecure direct object reference](https://community.owasp.org/attacks/insecure_direct_object_reference); RFC 9562 |
| 2 | Couriers' phones now create reports too, with no connection. There are many millions, and showing the time is fine | **C** random, sorts by time | The id shows when it was made | RFC 9562 |
| 3 | The id is now printed where strangers read it, and they must not learn when the report was made | **B** random | Slower inserts and a larger index | RFC 9562 |
| 4 | The id is no longer printed for strangers | ↩ **C** random, sorts by time | The id shows when it was made | RFC 9562 |
| 5 | The records are our delivery zones: added in one database, by our own staff, and shown to nobody | ↩ **A** a counter | One place must hand them out | [OWASP: insecure direct object reference](https://community.owasp.org/attacks/insecure_direct_object_reference); RFC 9562 |

## Unit 5: Services and messages

### 13. How does a service tell other parts of the system about an event?

**Setting:** the order service has a new order.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | The customer waits on the screen for the kitchen's yes or no | **A** direct call | If the kitchen service is down, the order fails | [Azure: interservice communication](https://learn.microsoft.com/en-us/azure/architecture/microservices/design/interservice-communication) |
| 2 | Nobody waits for an answer any more: couriers, messages and loyalty points only need to know, and orders come in bursts | **B** queue or pub/sub | A broker to run, repeats to handle, and news that is a little late | AWS SQS: visibility timeout |
| 3 | Analysts want to read last month's orders again, from the start | **C** event log | Partitions, how long to keep events, and a higher running cost | Kafka: introduction |
| 4 | Now and then an order is saved but never announced, because the service stopped in between. That may not happen | **D** outbox table, feeding **C** | A table to empty, and receivers that still see repeats | AWS: transactional outbox |
| 5 | The kitchen may now refuse an order, and the customer must see that at once | ↩ **A** direct call, to the kitchen | If the kitchen service is down, the order fails; the others still hear through the log | [Azure: interservice communication](https://learn.microsoft.com/en-us/azure/architecture/microservices/design/interservice-communication) |

**Also right at step 4:** the table alone, when there are few orders and nobody reads old events.

### 14. One application or several services?

**Setting:** the company's own code, from the first line on.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | One team, and what belongs together still changes every month | **A** one application | Parts grow into each other if nobody watches | Towards Modern Development of Cloud Applications |
| 2 | Four teams work in it. They can still release together | **B** one with strict modules | Rules between modules that a tool must check, and one release for all | Towards Modern Development of Cloud Applications |
| 3 | Teams now wait a week for each other's releases, and the company knows how to run many services | **C** separate services | Calls that can fail, steps that span services, and much more to run | Azure: microservices |
| 4 | Teams are merged: one team now owns six of the services | ↩ **B** one with strict modules | Putting them back together, and one release again | Azure: microservices, only for keeping together what changes together; Segment: goodbye microservices |

**Split:** step 3. One side takes **C**, because releasing alone is worth its costs. The other stays with **B** and splits only when the program is deployed.

### 15. How strictly do we control the format of messages and stored data?

**Setting:** the messages that say what happened to an order.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | One team writes and reads them, and they live for minutes | **A** free JSON | A mistake shows only when a reader breaks | Confluent: when a registry; Azure: message encoding |
| 2 | They are now kept for a year and read again | **B** schema in code | A schema to maintain, and a check in the build | Protocol Buffers guide |
| 3 | Partners now write them too, from builds we don't control | **C** registry that blocks | One more system that every writer depends on | Confluent: schema evolution |
| 4 | The messages are a different kind: one writer and one reader in the same team, and gone within minutes | ↩ **A** free JSON | A mistake shows only when the reader breaks | Confluent: when a registry; Azure: message encoding |

### 39. How do we move from the old system to the new one?

**Setting:** the company replaces systems it has outgrown, one after another.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | The tool for signing up restaurants: small, unused on Sundays, and easy to switch back | **A** all at once | A short break, and all the risk on one day | Azure: strangler fig |
| 2 | The whole order system: large, and every request to it passes one gateway | **B** piece by piece | Two systems for a long time, with data to keep in step | Azure: strangler fig |
| 3 | The piece that works out couriers' pay. A wrong sum is costly, the old sums are right, and working out a sum moves no money | **C** run both and compare | Everything runs twice, and someone explains every difference | [Software Engineering at Google, ch. 14](https://abseil.io/resources/swe-book/html/ch14.html); GitHub: move fast and fix things |
| 4 | The piece that charges cards: a second run would charge twice, and can't be held back | ↩ **B** piece by piece | Mistakes show only on real payments, so start with few | [Flagger: mirroring](https://docs.flagger.app/usage/deployment-strategies) |
| 5 | The old system will be switched off in six weeks, before the pieces could be done | ↩ **A** all at once | All the risk on one day, so practise the switch and the way back | TSB bank, 2018, only for what a failed move costs |

**Also right at step 3:** **C** inside **B**: compare this piece, then switch it.
