# Tradeoff practice scenarios

## D1: How does a service tell other parts of the system about an event?

Options:
- (A) direct synchronous call (HTTP/gRPC)
- (B) message queue / pub-sub (e.g. RabbitMQ, SQS/SNS)
- (C) durable event log (e.g. Kafka, Kinesis)
- (D) database table polled as a queue / transactional outbox

### D1-S1
An internal HR tool lets managers approve time-off requests. When a manager clicks Approve, the payroll system has to register the absence. About 40 approvals happen per day across a 900-person company. The payroll vendor's API answers in about 200 ms and is up during business hours. Managers have complained that they approve something, leave the page, and find out a week later that payroll rejected it. HR wants the manager to see on screen whether payroll accepted the absence before they leave the page. Two engineers maintain the tool part-time.

### D1-S2
A clinic-scheduling product writes each new appointment to a single PostgreSQL database. A reminder service sends an SMS 24 hours before each visit. Last month a bug sent reminders for bookings whose database transaction had failed, and patients showed up for slots that did not exist. Compliance now requires that every confirmed booking gets exactly one reminder and that no reminder is ever sent for a booking that was not saved. Volume is about 2,000 bookings per day. The team of four has no one with experience running message brokers.

### D1-S3
A multiplayer game grants rewards (items, XP, battle-pass progress) when a match ends. The rewards service is owned by another team. Normal load is 1,500 finished matches per minute; on the last two season launches it hit 8,000 per minute and the rewards service fell over both times, losing rewards. Players accept a reward screen that says "arriving shortly" but post angry videos when rewards vanish. Product wants the post-match screen to show the actual rewards whenever possible. The team runs on a cloud provider with managed services and has six backend engineers.

### D1-S4
A media company's upload service accepts videos from creators. Each upload must be transcoded into five resolutions, get thumbnails, and get auto-generated captions; each step takes between 1 and 20 minutes and is done by its own pool of workers. Uploads average 300 per hour but jump to 3,000 per hour on Friday evenings. Once a video is processed, nobody needs to know the history of the processing steps. The platform team is on AWS and prefers managed services over running clusters themselves.

### D1-S5
A wind-farm operator collects about 200,000 sensor readings per second from 4,000 turbines. Today, readings go to a maintenance-alerting service and to long-term storage. The data science team is building a new failure-prediction model and wants to run it against the last 30 days of real turbine readings, exactly as they arrived, before switching alerting over to it. Two more teams have asked for the same feed this year. The company has a five-person platform team and a budget for managed cloud services.

### D1-S6
A B2B analytics SaaS stores customer subscriptions in one PostgreSQL database. When a customer changes plan, three services must react: usage limits, billing, and the analytics warehouse. Plan changes happen about 50 times per hour. Billing must never act on a plan change the database rejected; last year that caused double charges. Finance also wants to reconstruct any account's plan history when a customer disputes an invoice, going back three years. The team is five engineers with nothing but PostgreSQL and a job runner in production today, and the CTO is wary of adding new infrastructure.

### D1-S7
A payment processor handles about 5,000 card transactions per second. Fee rules change several times a year, and auditors regularly ask the company to recompute a past quarter's merchant fees from the original transactions under the rules that applied at the time. Fraud detection, the ledger, and merchant reporting all consume each transaction, and a new risk-scoring team is starting next quarter and wants to begin from a full year of history. The platform team has six engineers with experience operating high-throughput distributed systems.

### D1-S8
A logistics company updates shipment status (picked up, in transit, delivered) about 300 times per second at peak. Four consumers react to each update: customer email, the warehouse dashboard, billing, and a webhook to a large retail partner. The partner's endpoint sometimes goes down for several hours, and when it does, customer emails must keep flowing. Nobody has asked to look at old status updates after they are delivered. The operations team already runs several workloads on SNS and SQS.

## D2: How do we make reads fast for hot data?

Options:
- (A) cache-aside with TTL (e.g. Redis)
- (B) write-through cache
- (C) read replicas of the database
- (D) precomputed / materialized view
- (E) do nothing: index and tune the primary

### D2-S1
A news publisher's article pages are served from a PostgreSQL database. During breaking news, the top 200 articles receive about 50,000 reads per second combined, and database CPU climbs to 85%. Each article is edited a few times per hour at most, usually to fix typos or add a paragraph. Editors are fine with readers seeing an edit up to 60 seconds late. The team has three backend engineers and already runs Redis for user sessions.

### D2-S2
An IoT platform monitors 100,000 refrigerated shipping containers, each sending a temperature reading every 10 seconds (10,000 writes per second) into a time-series table that holds 90 days of data. Fifty operators keep a fleet dashboard open that refreshes every 5 seconds and shows the latest reading for all 100,000 containers on one map. The current query takes 9 seconds. Operators need values no more than about 15 seconds old. The team is four engineers on managed PostgreSQL.

### D2-S3
An internal HR employee directory takes 1.8 seconds to load a person's profile page. The company has 600 employees and the page gets about 2,000 views per day. Database CPU sits at 5%. The query plan shows the database reads every row of the 40,000-row reporting_lines table on each request to find the person's manager chain. Two engineers maintain the tool alongside other work, and the company wants no new infrastructure to support.

### D2-S4
A mobile game loads each player's profile (level, inventory, currency) on almost every screen, about 30,000 reads per second at peak. Profiles change after each match and each purchase, around 2,000 writes per second, and all writes go through one profile service owned by the team. Support tickets spike whenever players finish a match or buy an item and do not see it right away; product wants that complaint gone. The database is at 75% CPU.

### D2-S5
A logistics company's order-entry app and its operations analysts share one PostgreSQL database. During business hours, analysts run heavy ad-hoc queries on the shipments table (different filters and groupings each day, often joining five tables), and order entry slows from 150 ms to 2 seconds per request. Analysts are fine with data a few seconds old. The database is a managed cloud service, and the team of three has no data-engineering capacity this year.

### D2-S6
A healthcare scheduling product shows available appointment slots. When booking opens at 8 a.m., searches reach 1,500 per second; they combine clinic, specialty, date range and insurer, so few searches are identical. Slots are taken constantly at that hour. A booking re-checks the slot at confirmation, but when a patient picks a slot that turns out to be gone, many abandon booking entirely. The primary database is at 70% CPU during the rush. The team of three runs on a managed database service.

### D2-S7
A B2B SaaS analytics product shows customers a dashboard tile with 90-day revenue per region. The query aggregates about 400 million order rows and takes 12 seconds even with good indexes. Customers open the dashboard about 20,000 times per day, and each customer sees only their own data. The product contract says these numbers may be up to 15 minutes old. Database CPU hits 90% during European mornings.

### D2-S8
A payment gateway reads each merchant's configuration (fee rules, payout schedule, risk limits) on every transaction, about 8,000 times per second. Configurations change roughly 10 times per day through an admin tool, and the merchant agreement says changes take effect within 5 minutes. The database connection pool is saturated during peak hours, causing timeouts. The payment team has four engineers and the company already operates a Redis cluster for rate limiting.
