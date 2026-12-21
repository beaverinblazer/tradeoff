# Author key (D1 and D2)

Difficulty mix per decision: 3 clear, 3 moderate, 2 contested.

## D1: How does a service tell other parts of the system about an event?

### D1-S1 (HR time-off → payroll)
- Best: **A** (direct synchronous call)
- Deciding constraint: "HR wants the manager to see on screen whether payroll accepted the absence before they leave the page."
- Acceptable second: none (D possible only if UX changes to "pending" status, which contradicts the need)
- Difficulty: clear
- Cost: approvals fail outright when the payroll vendor is down, and the tool's latency includes the vendor's.

### D1-S2 (clinic booking → SMS reminder)
- Best: **D** (transactional outbox)
- Deciding constraint: "every confirmed booking gets exactly one reminder and that no reminder is ever sent for a booking that was not saved."
- Acceptable second: B fed from an outbox relay (still needs the outbox; a broker alone reintroduces the dual-write bug)
- Difficulty: moderate
- Cost: a polling job and an outbox table to maintain; delivery latency is the poll interval, and the reminder sender must deduplicate (at-least-once).

### D1-S3 (game match end → rewards)
- Best: **B** (queue/pub-sub)
- Deciding constraint: "it hit 8,000 per minute and the rewards service fell over both times, losing rewards."
- Acceptable second: A with timeout and a fallback to a queue (show real rewards when fast, "arriving shortly" otherwise); D if match results already land in a DB the team owns
- Difficulty: contested (product's wish for immediate rewards pulls toward A; experts split between pure async and a hybrid)
- Cost: the post-match screen usually can't show confirmed rewards; requires idempotent grants and dead-letter handling.

### D1-S4 (video upload → processing steps)
- Best: **B** (queue/pub-sub)
- Deciding constraint: "Uploads average 300 per hour but jump to 3,000 per hour on Friday evenings" (with 1–20 minute steps on independent worker pools).
- Acceptable second: none
- Difficulty: clear
- Cost: no history of processing events; need retry/dead-letter handling and visibility-timeout tuning for 20-minute jobs.

### D1-S5 (turbine telemetry → alerting, storage, new model)
- Best: **C** (durable event log)
- Deciding constraint: "wants to run it against the last 30 days of real turbine readings, exactly as they arrived, before switching alerting over to it."
- Acceptable second: B fan-out plus re-reading from long-term storage (works only if storage preserves arrival order/format)
- Difficulty: moderate
- Cost: 30 days of retention at 200k msgs/s is significant storage spend, plus partition/consumer-group management even on a managed service.

### D1-S6 (SaaS plan change → limits, billing, warehouse)
- Best: **D** (transactional outbox, retained as plan-history table)
- Deciding constraint: "Billing must never act on a plan change the database rejected" (at 50 changes/hour, with a CTO wary of new infrastructure).
- Acceptable second: C (log gives multi-consumer history natively, but is heavy for 50 events/hour and still needs an outbox/CDC to avoid dual writes)
- Difficulty: contested (three-year history and three consumers pull toward a log; volume, team, and atomicity pull toward outbox)
- Cost: each consumer polls or a relay is built by hand; adding many more consumers later gets awkward, and the table must be kept for three years.

### D1-S7 (card transactions → fraud, ledger, reporting, new risk team)
- Best: **C** (durable event log)
- Deciding constraint: "auditors regularly ask the company to recompute a past quarter's merchant fees from the original transactions under the rules that applied at the time."
- Acceptable second: none (a queue deletes messages on consumption; a DB-polled table at 5k/s with year-long history is a poor fit)
- Difficulty: clear
- Cost: operating a large partitioned cluster with long retention, schema evolution discipline, and per-consumer offset management.

### D1-S8 (shipment status → email, dashboard, billing, partner webhook)
- Best: **B** (pub-sub fan-out, one queue per consumer)
- Deciding constraint: "The partner's endpoint sometimes goes down for several hours, and when it does, customer emails must keep flowing."
- Acceptable second: C (also isolates consumers, but adds retention/ops nobody asked for)
- Difficulty: moderate
- Cost: no record of past updates; partner queue backlog must be sized and alarmed, and ordering per shipment isn't guaranteed without FIFO queues.

## D2: How do we make reads fast for hot data?

### D2-S1 (news article pages)
- Best: **A** (cache-aside with TTL)
- Deciding constraint: "Editors are fine with readers seeing an edit up to 60 seconds late."
- Acceptable second: B (works, but unnecessary given the tolerance)
- Difficulty: clear
- Cost: up to 60 s stale content, and a stampede on the database when a hot article's key expires unless requests are coalesced.

### D2-S2 (container fleet dashboard, latest reading per device)
- Best: **D** (precomputed latest-reading table/view updated on ingest)
- Deciding constraint: "shows the latest reading for all 100,000 containers on one map" (every 5 s, from a 90-day time-series table).
- Acceptable second: E (a (device_id, ts DESC) index with a lateral/skip-scan query may be enough given only ~10 reads/s)
- Difficulty: contested (read volume is tiny, so tuning may suffice; the per-refresh 100k-row lookup argues for precomputing)
- Cost: 10,000 extra upserts per second on the write path, plus one more structure that can drift from the source if ingest fails mid-way.

### D2-S3 (HR employee directory)
- Best: **E** (index and tune)
- Deciding constraint: "The query plan shows the database reads every row of the 40,000-row reporting_lines table on each request."
- Acceptable second: none
- Difficulty: clear
- Cost: an index adds slight write overhead and needs someone to notice if the query shape changes.

### D2-S4 (game player profile)
- Best: **B** (write-through cache)
- Deciding constraint: "Support tickets spike whenever players finish a match or buy an item and do not see it right away" (and all writes go through one service the team owns).
- Acceptable second: A with explicit invalidation on write (risks stale reads in race windows)
- Difficulty: moderate
- Cost: every write pays the cache write too; the cache and DB can diverge on partial failures, and data that's written but never read still occupies cache.

### D2-S5 (logistics ad-hoc analyst queries)
- Best: **C** (read replica)
- Deciding constraint: "analysts run heavy ad-hoc queries on the shipments table (different filters and groupings each day, often joining five tables)."
- Acceptable second: none (caching and precomputation don't fit unpredictable queries; tuning can't index every ad-hoc shape)
- Difficulty: moderate
- Cost: a second database instance to pay for, replica lag, and long analyst queries can be cancelled by replication conflicts unless configured.

### D2-S6 (healthcare slot search at 8 a.m.)
- Best: **C** (read replicas)
- Deciding constraint: "they combine clinic, specialty, date range and insurer, so few searches are identical" (low cache hit rate), with stale slots causing abandonment.
- Acceptable second: A with a very short TTL keyed on clinic+date (accepting some phantom slots)
- Difficulty: contested (some would cache slot availability per clinic-day and filter in app; others prefer replicas for freshness)
- Cost: sub-second replica lag still shows some taken slots; more instances to pay for, and writes at 8 a.m. still all hit the primary.

### D2-S7 (SaaS 90-day revenue tile)
- Best: **D** (precomputed/materialized view)
- Deciding constraint: "The query aggregates about 400 million order rows and takes 12 seconds even with good indexes."
- Acceptable second: A (caching the 12 s result helps repeat views, but the first view per customer per TTL is still 12 s and still burns CPU)
- Difficulty: clear
- Cost: refresh jobs to run and monitor, up to 15 minutes of staleness, and storage for per-customer aggregates.

### D2-S8 (payment gateway merchant config)
- Best: **A** (cache-aside with TTL)
- Deciding constraint: "the merchant agreement says changes take effect within 5 minutes."
- Acceptable second: B (admin tool writes through; fine but more coupling for 10 changes/day)
- Difficulty: moderate
- Cost: config changes are inconsistent across gateway nodes for up to the TTL, and a Redis outage must fall back without stampeding the saturated pool.
