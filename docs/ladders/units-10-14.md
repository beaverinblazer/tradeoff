# Ladders, units 10–14

How to read these: [README](README.md). Options, conditions and sources: the [course map](../course-map.md).

## Unit 10: Apps and real time

### 53. What do people run: pages from the server, an app in the browser, or an installed app?

**Setting:** the screens of the delivery company. Each step is about another screen.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | People come from a search to read one restaurant's menu | **A** pages from the server | Each click asks the server again | web.dev: Rendering on the web |
| 2 | Restaurant staff keep it open all day and click hundreds of times | **B** app in the browser | A slower first opening, and more code on the device | web.dev: Rendering on the web |
| 3 | Couriers must be followed while their screen is off | **C** installed app | Each update is reviewed first, and old versions stay in use | W3C: Geolocation; Apple: App Review |
| 4 | People come from an advert to read one offer | ↩ **A** pages from the server | Each click asks the server again | web.dev: Rendering on the web |

### 54. What can people do with no connection?

**Setting:** the couriers' app and the customers' app, one action at a time.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | A customer pays | **A** nothing | The customer must wait for a connection | Android: Build an offline-first app; Local-first software |
| 2 | A courier in a lift looks up the address and the floor | **B** read what was saved | It may be old, and it lies on a phone that can be lost | Android: Build an offline-first app |
| 3 | A courier in a cellar must confirm the delivery and go on to the next one | **C** work, and send it later | The server may refuse it later, and then the courier must be told | Android: Build an offline-first app |
| 4 | A courier in a cellar wants to take a new order, which someone else may have taken | ↩ **A** nothing | The courier must go upstairs first | Local-first software |

### 55. Many people watch the same thing live. How does each change reach them?

**Setting:** one counter of free pizzas on a match night.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Thirty people in the office watch it, and it changes a few times a minute | **A** every change to everyone | Work that grows with watchers times changes | [Azure SignalR: performance](https://learn.microsoft.com/en-us/azure/azure-signalr/signalr-concept-performance), only for the cost; Discord: Maxjourney |
| 2 | The match begins, and the number changes hundreds of times a second | **B** a summary every moment | The numbers in between are never shown | Lightstreamer: General Concepts |
| 3 | It is now on everyone's phone: a million people watch, and some seconds late is fine | **C** watchers fetch a shared copy | It is always some seconds old, and the same for all | Fastly: Request collapsing |
| 4 | The match is over: only the thirty in the office still watch, and it changes a few times a minute | ↩ **A** every change to everyone | Work that grows with watchers times changes | [Azure SignalR: performance](https://learn.microsoft.com/en-us/azure/azure-signalr/signalr-concept-performance), only for the cost; Discord: Maxjourney |

### 56. How does video reach the people who watch it?

**Setting:** a chef who cooks for the company's app.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | A ten-second clip, which looks good enough in one quality on every phone | **A** one file | One quality for every connection | [Apple: Using HTTP Live Streaming](https://developer.apple.com/library/archive/documentation/NetworkingInternet/Conceptual/StreamingMediaGuide/UsingHTTPLiveStreaming/UsingHTTPLiveStreaming.html), an archived page (2016) |
| 2 | The whole forty minutes, recorded, and watched on the tram | **B** short pieces in several qualities | Every quality must be made and stored | RFC 8216 |
| 3 | The chef now cooks live, and the viewers talk with the chef | **C** a live two-way connection | Servers that hold each connection, and a higher cost for each viewer | Cloudflare Stream: WebRTC |
| 4 | There are now 20,000 viewers, who only watch; ten seconds behind is fine | ↩ **B** short pieces in several qualities | Some seconds of delay | RFC 8216 |

### 94. Which way do large uploads travel?

**Setting:** files that people send us. Each step is another kind of file.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | A restaurant's logo: small, and it must be checked before it is kept | **A** through our servers | Our servers carry every byte | [Vercel: client uploads](https://vercel.com/docs/vercel-blob/client-upload); [Azure: valet key](https://learn.microsoft.com/en-us/azure/architecture/patterns/valet-key) |
| 2 | Thousands of restaurants send large photos of every dish. Our servers do little else, and checking afterwards is fine | **B** straight to file storage | What is stored is unchecked at first, and files are left over from uploads that nobody finished | AWS S3: uploads with presigned URLs |
| 3 | A two-gigabyte film, sent over a phone connection that drops | **C** straight to storage, in parts | More code in the app, and half-sent files to clear away | AWS S3: multipart upload |
| 4 | A photo of a courier's licence: small, and it must be checked before it is kept | ↩ **A** through our servers | Our servers carry every byte | [Vercel: client uploads](https://vercel.com/docs/vercel-blob/client-upload); [Azure: valet key](https://learn.microsoft.com/en-us/azure/architecture/patterns/valet-key) |

## Unit 11: Search, feeds and places

### 57. Do we search by words, by meaning, or both?

**Setting:** the search boxes of the company.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Restaurant staff type dish numbers and exact names | **A** words | Another word for the same thing finds nothing | Microsoft: Hybrid search overview |
| 2 | Customers describe what they want, “something warm without milk”, in three languages. In tests, a model handles our menus well | **B** meaning | Vectors to make and refresh, and no plain reason why something matched | Microsoft: Hybrid search overview; BEIR |
| 3 | The same box now also gets names and dish numbers, and each missed result costs an order | **C** both, then joined | Two indexes to keep up | Microsoft: Hybrid search overview; Elastic: Reciprocal rank fusion |
| 4 | It is the search over invoices: numbers and names, and it must show why each one matched | ↩ **A** words | Another word for the same thing finds nothing | Microsoft: Hybrid search overview |

### 58. How do we find what is nearby?

**Setting:** the map behind the apps. Each step is another question to the map.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | 300 restaurants in one city | **A** check a box | Every place in the box is measured one by one | [PostGIS workshop: spatial indexing](https://postgis.net/workshops/postgis-intro/indexing.html), only one measurement on one machine |
| 2 | Two million addresses in several countries, which hardly ever move | **B** an index for places | An index to keep up, and a database that supports maps | PostGIS manual: Spatial indexes |
| 3 | 80,000 couriers, each sending a position every second | **C** grid cells as keys | Neighbouring cells to check too, and rough edges | Redis: GEOADD; H3: Indexing |
| 4 | The question is which delivery zone an address lies in, and the zones follow rivers and streets | ↩ **B** an index for places | An index to keep up, and a database that supports maps | PostGIS manual: Spatial indexes |

### 40. Do we prepare each person's feed when something is posted, or when they open it?

**Setting:** a feed of new dishes from the restaurants a customer follows.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | People open it every day, restaurants post once a week, the newest is on top, and nobody has more than a few thousand followers | **A** when posted | One post becomes thousands of writes | Feeding Frenzy |
| 2 | A chain with three million followers joins | **C** mixed | Two ways of doing it, joined at every opening | Feeding Frenzy; Twitter, 2013 |
| 3 | The order is now ranked, by what is open, near and liked at that moment, and the ranking changes every week | **B** when opened | Every opening is work, and must still be fast | LinkedIn: FollowFeed (essay only) |
| 4 | The newest is on top again | ↩ **C** mixed | Two ways of doing it, joined at every opening | Feeding Frenzy; Twitter, 2013 |

### 59. What decides the order of results and suggestions?

**Setting:** the list of restaurants a customer sees first.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | A new city: nobody has chosen anything yet | **A** one simple rule | Good places far down the list | Google: Rules of Machine Learning |
| 2 | We now know that distance, opening hours and speed matter, and restaurants ask why they are low | **B** a hand-made score | Weights that someone must choose and defend | Google: Rules of Machine Learning |
| 3 | Millions of choices a week and forty signals. Nobody dares to touch the score any more, and someone has the time to look after something more complex | **C** a trained model | Constant care, and a list that teaches itself from its own suggestions | Google: Rules of Machine Learning; Hidden technical debt; Algorithmic confounding |
| 4 | The next country: the same things matter, but a few hundred orders are too few to learn from | ↩ **B** a hand-made score | Weights that someone must choose and defend | Google: Rules of Machine Learning |

## Unit 12: Copies of the data

### 16. How many copies accept writes?

**Setting:** the company runs in two regions, far apart. Each step is about another kind of data.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | The last portion of a dish may not be sold twice | **A** one leader | The far region waits on every write, and writes stop while the leader is gone | DynamoDB global tables |
| 2 | Couriers' shift notes: each region must go on when the link is cut, and two notes can be merged | **B** a leader per region | Clashes that something must settle | DynamoDB global tables |
| 3 | What people tap in the app: every write must be taken even when machines fail, and “the last one wins” is good enough | **C** any copy | Reads that may disagree, and a write that can vanish behind a later one | Dynamo; Cassandra: Dynamo architecture |
| 4 | Vouchers, each of which may be used once | ↩ **A** one leader | The far region waits on every write | DynamoDB global tables |

### 17. Does a write wait until the copies have it?

**Setting:** a database with a leader and copies.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Which dishes people looked at: losing the last seconds does no harm | **A** don't wait | The last writes, if the leader dies | PostgreSQL: standby servers |
| 2 | Paid orders: once confirmed, one must survive the loss of a machine. A copy stands in the next building | **B** wait for one nearby | A slower write, and none at all while that copy is down | PostgreSQL: standby servers |
| 3 | That one copy has been slow twice, and all orders stopped with it | **C** wait for a majority | A third copy, and a wait for the faster of two | [Raft, 2014](https://raft.github.io/raft.pdf) |
| 4 | Restaurant reviews, whose only other copy is on another continent; losing the last seconds is acceptable | ↩ **A** don't wait | The last writes, if the leader dies | PostgreSQL: standby servers; GitHub, October 2018 |

### 18. How fresh must this read be?

**Setting:** reads that could go to a copy of the database that is some seconds behind. Each step is a new read.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | The number of ratings under a restaurant | **A** any copy | It is sometimes a little behind | DynamoDB: read consistency |
| 2 | “My orders”, opened right after ordering: for three seconds the new order isn't there | **B** at least my own changes | Remembering what each person last wrote, or reading from the leader for a while | MongoDB: causal consistency |
| 3 | The allergy note that the kitchen cooks by: an old one does harm, and nothing checks it later | **C** always the latest | A slower, dearer read that fails when the leader is gone | DynamoDB: read consistency |
| 4 | “3 portions left” on the menu, and the order itself checks the count again | ↩ **A** any copy | Now and then an order is refused at the last step | [DynamoDB: conditional writes](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/WorkingWithItems.html); DynamoDB: read consistency |

### 28. Two places changed the same thing without seeing each other. Which change stays?

**Setting:** data that is changed in two regions, or on two phones. Each step is about another kind of data.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | A person's choice of language: if one of two changes is lost, they set it again | **A** the last one | One change vanishes without a word | Cassandra: Dynamo architecture (from 16) |
| 2 | A family's basket, filled on two phones | **B** merge by a rule | A dish that was taken out can come back | Dynamo |
| 3 | The allergy notes of one customer, changed by two people at once: one wrote “no nuts”, the other “nuts are fine, no milk” | **C** keep both and ask | Someone must decide, and until then there are two | CouchDB: conflicts |
| 4 | A customer's account: it belongs to one country, and a longer trip from elsewhere is fine | **D** one home per record | A slower write from abroad, and none while the home region is cut off | [CockroachDB: regional tables](https://www.cockroachlabs.com/docs/stable/regional-tables); AWS: disaster recovery options (from 35) |
| 5 | A courier's last position: only that courier's phone writes it | ↩ **A** the last one | An older position is gone, which is what we want | Cassandra: Dynamo architecture (from 16) |

### 30. Who decides that the leader is dead?

**Setting:** a database whose leader has stopped answering.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | It holds internal reports. An hour without it is fine, and a second machine would cost more than it saves | **A** nobody: restart or restore | The hour, if a restore that fits into it has been practised | AWS: disaster recovery options (from 35) |
| 2 | It holds orders. The copy is in another region and some seconds behind, so a wrong switch loses orders | **B** a person | The minutes until someone is awake and sure | GitHub, October 2018; PostgreSQL: failover |
| 3 | There are now three copies in three zones of one region, all up to date, so a wrong switch loses nothing. Orders may stop for a minute at most | **C** a majority vote | Three voters at least, and no writes without a majority | etcd: failures |
| 4 | The region closes one zone, so only two places are left to vote from | ↩ **B** a person | The minutes until someone is awake and sure | etcd: failures |

## Unit 13: Splitting the data

### 19. Do we split the database over several machines?

**Setting:** the main database.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | It fills a third of its machine and grows by a few percent a month | **A** not yet | A larger machine now and then, and one that everything depends on | MongoDB: sharding |
| 2 | Couriers' positions now cause most of the writes, soon more than the machine can take, and nothing is joined with them | **B** some tables on their own | No change that covers both databases at once | [Azure: data partitioning](https://learn.microsoft.com/en-us/azure/well-architected/design-guides/partition-data) |
| 3 | Writing orders alone will outgrow the largest sensible machine within months, and most requests are about one restaurant | **C** shard | A long move, questions that must ask every shard, and shards to balance | MongoDB: sharding; Citus: what it is |
| 4 | New orders level off, and people reading old ones now keep the machine busy | ↩ **A** not yet | Copies or a cache to look after instead (see 6) | Azure: PostgreSQL read replicas; MongoDB: sharding, which says that sharding spreads reads too |

**Split:** step 3, if there is still a year of room. One side starts now, since moving under pressure is worse. The other waits, since the price of sharding is paid every day from then on.

### 20. What do we split the data by?

**Setting:** data that no longer fits one machine and will be split. Each step is about another kind of data, or a new fact about it.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Orders: nearly every request is about one restaurant, and none is huge | **A** customer | A question across restaurants asks every shard | Citus: choosing the column |
| 2 | One chain now makes a fifth of all orders, too much for one of our shards, which are all alike | **D** combined key, the chain split further | Reading that chain means gathering its parts | DynamoDB: write sharding |
| 3 | Receipts: each is read alone, by its id | **B** hashed id | No reading of neighbours | [MongoDB: hashed sharding](https://www.mongodb.com/docs/manual/core/hashed-sharding/) |
| 4 | A price list by name of dish: read in stretches, from “pizza a” to “pizza z”, and new names land everywhere | **C** range | Some stretches get busy and must be split again | Bigtable: schema design |
| 5 | The events of each order, read in the order in which they happened. Sorted by time alone, all new ones would land in one place | ↩ **D** combined key: hash the order, sort by time | No stretch of time across all orders | Bigtable: schema design |

### 60. How far apart do we keep our customers' data?

**Setting:** the company now sells its ordering software to other restaurants, each a customer with data of its own.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Two thousand small cafés, and the cost of each one matters most | **A** shared tables | One forgotten filter shows one café another's data, and restoring one alone is hard | Azure: tenancy patterns; Atlassian, April 2022 |
| 2 | Eighty restaurant groups, each of which wants to be restored alone. The upkeep of every database is automated | **B** a database each | Every change of a table, eighty times | Azure: tenancy patterns |
| 3 | The eighty groups have become three thousand, and upgrading their databases is now the team's main work | ↩ **A** shared tables | Restoring one alone gets hard, which they were used to | Citus: designing your SaaS database (essay only); [Azure: multitenant storage](https://learn.microsoft.com/en-us/azure/architecture/guide/multitenant/approaches/storage-data), only for how the work grows with the number of databases |
| 4 | A hospital caterer joins, whose contract says that nothing may be shared | **C** a full copy each | The highest cost, and one more system to release to | Azure Architecture Center: tenancy models |

**Split:** step 3. One side says that thousands of customers call for shared tables. The other keeps **B** at very large numbers, with better automation.

## Unit 14: Surviving, and what it costs

### 35. What happens when a whole region goes down?

**Setting:** what the company runs, and the day its region goes down.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | The restaurants' sales figures: a day without them, and some lost data, is acceptable | **A** restore elsewhere | Hours of work on the day it happens | AWS: disaster recovery options |
| 2 | Ordering: minutes down at most, and seconds of lost data. One region at a time can take the writes | **B** standby region | Machines that mostly wait, and a switch to practise | AWS: disaster recovery options |
| 3 | Nearly no downtime is allowed any more. Each order belongs to one region, so writes don't clash | **C** all regions live | Full cost in each region, and every release in all of them | AWS: disaster recovery options |
| 4 | Vouchers must stay up just as much, but both regions would change the same count, and nobody can say which change stays | ↩ **B** standby region | A switch that takes minutes | AWS: disaster recovery options |

### 37. How do we have enough machines for the peak, and what do we pay for it?

**Setting:** the servers that take orders. The database can follow. Each step is another peak.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Load climbs over an hour in the evening, on a different day each week. A server is ready in a minute | **B** follow the load | Always a little late, and limits to tune | Azure: autoscaling |
| 2 | Lunch comes at 12:00 every working day, faster than new servers can start | **C** follow the clock | A plan to keep right, and idle machines on a quiet day | AWS: predictive scaling; Azure: autoscaling |
| 3 | Football: somewhere there is a match whenever people order. Orders triple within seconds of a goal, and nobody knows when one falls | **A** spare capacity | Machines that stand idle most of the time | AWS Builders' Library: static stability, only for losing a zone |
| 4 | The peak is a different one: rain, which nobody can put in a calendar, and which fills the app over half an hour | ↩ **B** follow the load | Always a little late, and limits to tune | Azure: autoscaling |

### 63. The bill is too high. What do we change?

**Setting:** the monthly bill for running everything.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | It rose by 40% in a year, and orders rose by 60% | **A** nothing | A large number to explain | FinOps Framework: unit economics |
| 2 | A look inside: a third of the machines do nothing at night | **C** use less | Time to find them, and care not to stop something in use | FinOps Framework: usage optimization |
| 3 | What is left runs all day, and will still be there in two years | **B** pay less for the same | A promise for one to three years | FinOps Framework: rate optimization; AWS: Savings Plans |
| 4 | One part, traffic between zones, now makes a third of the bill. Two people could avoid it in four months, and one month later that would have paid for their time | **D** a cheaper design | Four months of engineers' time, and new faults | FinOps Framework: usage optimization |
| 5 | The next idea would take two people half a year and save 300 euros a month | ↩ **A** nothing | A bill that stays as it is | FinOps Framework: usage optimization |
