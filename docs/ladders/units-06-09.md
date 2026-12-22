# Ladders, units 6–9

How to read these: [README](README.md). Options, conditions and sources: the [course map](../course-map.md).

## Unit 6: Who may do what

### 92. Where does the proof that a user is signed in live?

**Setting:** what every request carries after signing in.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | One application checks it, and access must end the moment someone is shut out | **A** session on the server | A lookup on every request | OWASP: session management |
| 2 | Twelve services check it, and asking one store each time is too slow. People sign in once a shift, and it is fine if someone is shut out only when the shift ends | **B** signed token | It can't be taken back before it ends | OWASP: JSON Web Tokens |
| 3 | A stolen courier's account must now be shut within five minutes. People still sign in once a shift | **C** short token plus a stored one | Renewing all the time, and stored tokens to replace at each use | OWASP: JSON Web Tokens; RFC 9700 |
| 4 | It is the page where staff change bank details: one application checks it, and access must end at once | ↩ **A** session on the server | A lookup on every request | OWASP: session management |

### 43. How do people prove who they are when they sign in?

**Setting:** signing in to the delivery company. We are able to run sign-in and account recovery safely. Each step is about other people.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Customers with all kinds of phones, many of them old, and no other account we could rely on | **A** our own passwords, with a second factor | Passwords to guard, and people who can still be tricked into typing them elsewhere | NIST SP 800-63B-4; Mandiant, 2024 |
| 2 | Couriers, who all have recent phones. False sign-in pages have caught several of them | **B** passkeys | A safe way back for everyone who loses a phone | NIST SP 800-63B-4 |
| 3 | The staff of a large chain, which wants to decide itself who gets in, with its company accounts | **C** outside identity provider | We depend on it: when it is down or broken into, so are we. Leaving there does not end a session here | Microsoft Entra: revoke user access; Okta, 2023 |
| 4 | Small restaurants with no company accounts, and one old computer at the till | ↩ **A** our own passwords, with a second factor | Passwords to guard again, for the users who are easiest to trick | NIST SP 800-63B-4 |

### 44. Where is the main permission check?

**Setting:** the services behind the company's apps.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | The rule is only: nobody orders without being signed in | **A** at the gateway | It knows nothing about single records | OWASP: Microservices Security |
| 2 | Customers may open only their own orders | **B** in the service | Every service must do its own check, and any one can forget it | OWASP: Microservices Security |
| 3 | One forgotten filter has shown a restaurant another one's sales. The program doesn't connect as the table's owner | **C** in the database, as a second net under **B** | Rules in two places, and a program that must never connect as the owner | PostgreSQL: Row Security Policies |
| 4 | Five services now carry copies of the same rules, and each change must be made five times | **D** one shared set of rules | If it is a service, every request waits for it; no answer must mean no | OWASP: Authorization Patterns; Zanzibar |
| 5 | The next rule is about the caller alone: only paying plans may use the partner API | ↩ **A** at the gateway | It knows nothing about single records | OWASP: Microservices Security |

### 46. How do we describe who may do what?

**Setting:** the restaurants' back office.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Three clear jobs: cook, cashier, bookkeeper. Each has the same rights over every record of a kind | **A** roles | Each exception asks for one more role | NIST SP 800-162 |
| 2 | Refunds above 50 euros only during opening hours, and only in the person's own country | **B** rules about attributes | Hard to list who can open a given thing | NIST SP 800-162 |
| 3 | An owner of nine restaurants gives the bookkeeper two of them, with everything that belongs to those two | **C** relationships | A store of relationships that every check must ask | Zanzibar |
| 4 | It is the company's own stock tool: three clear jobs, and the same rights over everything | ↩ **A** roles | Exceptions become roles again | NIST SP 800-162 |

### 47. How does one service know that another is allowed to call it?

**Setting:** programs that call the order service.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | One small system and one team. Nothing in it is sensitive, and nothing outside can reach it | **A** the private network | Whoever gets in may call everything: a risk taken knowingly | NIST SP 800-207, which advises against it |
| 2 | One restaurant chain's server must call it from outside | **B** a shared key | An owner for each key, and a way to replace it in minutes | Cloudflare, Thanksgiving 2023 |
| 3 | The callers are forty services of six teams, and one that is broken into must not open the rest | **C** an identity of its own | Something that hands out and renews identities, and may not fail | Google Cloud: BeyondProd |
| 4 | The next caller is outside again: one partner, with an old system that can't renew anything by itself | ↩ **B** a shared key | An owner for the key, and a way to replace it in minutes | Cloudflare, Thanksgiving 2023 |

## Unit 7: When things are slow or full

### 24. A call got no answer in time. What do we do?

**Setting:** the order service calls another service and hears nothing for a second.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | It asked for a price. The network drops a call now and then, asking twice is safe, and nobody above us retries | **B** retry with limits | A longer wait, and a little more load | AWS Builders' Library: timeouts and retries |
| 2 | The price service is overloaded | **A** give up | The customer sees “try again later” | AWS Builders' Library: timeouts and retries; Google SRE book, ch. 22 |
| 3 | The call was for the receipt by email. Nobody waits for it, but a customer without one complains | **C** do it later | A queue to run, and a receipt that comes late or twice | [AWS Lambda: asynchronous retries](https://docs.aws.amazon.com/lambda/latest/dg/invocation-async-error-handling.html) |
| 4 | The call reads a menu from one of three equal copies. None is overloaded, but one call in a hundred is very slow | **D** ask a second copy | A few more requests in all | The Tail at Scale |
| 5 | At lunch all three copies are overloaded | ↩ **A** give up | Some menus don't open | The Tail at Scale; Google SRE book, ch. 22 |

### 25. Something we depend on is down. What does the user get?

**Setting:** the page where a customer orders.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | “People also ordered” is down | **B** the page without it | Some extra sales, and a page that must be built to live without its parts | [AWS: graceful degradation](https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_mitigate_interaction_failure_graceful_degradation.html) |
| 2 | The menu service is down. Menus change once or twice a day | **C** an older answer | Now and then a dish that is gone; say how old the menu is | Azure: circuit breaker |
| 3 | The payment provider is down | **A** a clear error | Lost orders | Azure: circuit breaker; [Stripe: low-level errors](https://docs.stripe.com/error-low-level.md) |
| 4 | We add a second provider. It takes a tenth of the payments every day and can carry them all | ↩ **C** another path | Two contracts, two systems, and the work of keeping both in use | AWS Builders' Library: avoiding fallback |
| 5 | To save money, the second provider got no more payments, and that was a year ago | ↩ **A** a clear error | Lost orders | AWS Builders' Library: avoiding fallback |

**Split:** steps 2 and 4. One side doesn't trust a second path at all, since it is rarely tested and can make things worse. The other accepts an older or default answer while the service is down.

### 26. Where does a limit on one caller belong, and what does it count?

**Setting:** the public side of the order system.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Thousands of unknown addresses send junk all day | **A** at the edge | People behind one shared address are shut out together | [Cloudflare: rate limiting parameters](https://developers.cloudflare.com/waf/rate-limiting-rules/parameters/) |
| 2 | The callers are partners. Each has a plan, and many sit behind the same address | **B** at the gateway, per customer | Each caller needs a key, and all gateways must share the count | AWS Builders' Library: fairness; Azure: throttling |
| 3 | One kind of request, a year's report, costs five hundred times as much as the others | **C** inside the service | The request has already got in, and its cost must be measured | AWS Builders' Library: fairness |
| 4 | Reports are now made at night, so all requests cost about the same again | ↩ **B** at the gateway, per customer | Each caller needs a key, and all gateways must share the count | AWS Builders' Library: fairness |

### 27. More work arrives than we can do. What gives?

**Setting:** the 12:00 rush, with every machine we have already running. The work is choosing which dishes to suggest to each person.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | The suggestions go into tomorrow's email, and the rush lasts ten minutes | **A** queue it | Everything in the queue is done later | [Azure: queue-based load leveling](https://learn.microsoft.com/en-us/azure/architecture/patterns/queue-based-load-leveling); [AWS: fail fast and limit queues](https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_mitigate_interaction_failure_fail_fast.html) |
| 2 | They are now for the screen, where people leave after a few seconds | **B** refuse some early | Some are turned away, so decide whom first | AWS Builders' Library: load shedding |
| 3 | In a trial, people ordered just as much when they saw the best sellers | **C** do less for each | A worse page, and a second way of making it to keep in order | Google SRE book, ch. 21 |
| 4 | Even so, twice as many ask as we can serve | ↩ **B** refuse some early | Some are turned away | AWS Builders' Library: load shedding; Google SRE book, ch. 21 |

### 48. How far may one failure spread?

**Setting:** the order system as it grows.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | One small city, and a bad hour for everyone is bearable | **A** everything shared | One fault takes all of it down | AWS: when to use cells |
| 2 | Twice now a slow payment provider has kept every worker busy, so that even menus stopped | **B** separate pools | Room that stands idle in each pool | Azure: bulkhead pattern |
| 3 | A bad release has taken every city down at once, which may not happen again. Nearly all work stays inside one city, and releases can go city by city | **C** separate full copies | A layer that sends each request to its copy, special tooling, and a higher bill | AWS: what is a cell-based architecture; AWS: when to use cells |
| 4 | The part in question is a national chain's live view, which needs every city at once | ↩ **B** separate pools | One fault can again reach everyone who uses this part | [Azure: sharding pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/sharding), only for splitting data |

## Unit 8: Running and changing it

### 50. What does our code run on?

**Setting:** the company's programs, one by one.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | The order service: steady traffic, three engineers, no special needs | **C** a platform that runs containers | Its limits, and a higher price per hour | Azure: choose a compute service |
| 2 | Making small pictures from a restaurant's photo: a few seconds of work, a few times an hour, with nothing kept in between | **D** functions | A slow first start now and then, and a hard time limit | Cloud Programming Simplified; AWS Lambda limits |
| 3 | Photos now pour in all day long | ↩ **C** a platform that runs containers | Paying for it at quiet hours too | [AWS: Fargate or Lambda](https://docs.aws.amazon.com/decision-guides/latest/decision-guides/fargate-or-lambda.html) |
| 4 | Sixty services now need fine control over how they run together, and there is a team for that | **B** containers on a cluster | The cluster itself is work, every week | Azure: choose a compute service |
| 5 | The program is a bought route planner that needs a whole machine and its own version of the system | **A** virtual machines | Looking after the system on each machine | Azure: choose a compute service |

### 36. How does a new version reach users?

**Setting:** a release of the order system.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Only the office uses it, and a short break in the evening is fine | **A** all at once | The break, and a fault reaches everyone | Kubernetes: deployments |
| 2 | Customers now use it day and night. Old and new can run side by side, and faults show quickly | **B** machine by machine | Two versions at once, and going back takes as long as going forward | Kubernetes: deployments |
| 3 | There are now millions of orders a day, and a fault that shows late hurts very many | **C** a small share first | Slower releases, and numbers good enough to compare | Google SRE workbook: canarying; AWS Builders' Library: safe deployments |
| 4 | This release is for a new country with a hundred orders a day: too few to compare. Going back must be instant | **D** two full copies | Two of everything for a while | [AWS: blue/green deployments](https://docs.aws.amazon.com/whitepapers/latest/blue-green-deployments/introduction.html) |
| 5 | The release changes a table so that the old version can't work with it, and that can't be split into smaller steps. A short break at night is fine | ↩ **A** all at once | A closed shop for some minutes at night, and no quick way back | AWS Builders' Library: rollback safety |

**Before step 5:** look hard for smaller steps that both versions can live with (51). Where they exist, **B**, **C** and **D** stay possible.

### 51. How do we change the shape of a table that is in use?

**Setting:** the orders database, in use day and night. Each step is another change.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | A new column that may stay empty. The table is large, but the database adds such a column without rewriting it | **A** one direct change | A short limit on waiting for the lock, and trying again | PostgreSQL: ALTER TABLE; GoCardless, 2015 |
| 2 | The address moves to a table of its own, while old and new code both run | **B** in steps | Weeks in which both places are written | Stripe: Online migrations at scale; [GitLab: avoiding downtime in migrations](https://docs.gitlab.com/development/database/avoiding_downtime_in_migrations/) |
| 3 | A number column must become larger, which locks half a billion rows for hours. Both versions of the code can live with it, and the disk is less than half full | **C** rebuild a copy and swap | Twice the space for a while, and a tool with limits of its own | PostgreSQL: ALTER TABLE; gh-ost |
| 4 | The same change, on the table of 5,000 delivery zones | ↩ **A** one direct change | A lock for a moment | PostgreSQL: ALTER TABLE |

### 45. How do we get data back after someone destroys it?

**Setting:** the company's databases.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Menus, which restaurants can send us again; losing a day is acceptable | **A** nightly copies | Up to a day's changes | PostgreSQL: point-in-time recovery |
| 2 | Orders: an hour lost is too much, and a wrong command may come at any minute | **B** back to any moment | The change log to keep, and good changes after that moment go too | PostgreSQL: point-in-time recovery |
| 3 | One account can destroy the database and its backups together | **C** a copy out of reach, on top of **B** | One more copy, slower to bring back, that must be tested too | CISA: #StopRansomware guide |
| 4 | A database that only holds numbers worked out from the orders; losing a day is fine | ↩ **A** nightly copies | Up to a day's work to do again | [AWS: what to back up](https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_backing_up_data_identified_backups_data.html) |

### 52. What do we record so that we can find the cause of a problem?

**Setting:** the order system, after its first bad week.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | We hear of trouble only from customers. We want to see that something is wrong, how much and since when | **A** numbers | They say nothing about one customer | Google SRE book: monitoring distributed systems |
| 2 | One restaurant says that three of yesterday's orders never came | **B** log lines | Much to store, and personal data to keep out | Prometheus: instrumentation practices; OpenTelemetry |
| 3 | Ordering is slow. It crosses nine services, and every team says that it isn't theirs | **C** traces across services | Code in every service, and only a sample is kept | Dapper |
| 4 | The cause is found. Is it now better for everyone, week by week? | ↩ **A** numbers | They say nothing about one customer | Google SRE book: monitoring distributed systems |

**Split:** step 1. One side builds on **A** and keeps logs and traces beside it. The other records every event in detail, works the numbers out from that, and calls numbers alone a poor base.

### 38. What wakes someone at night, and what can wait?

**Setting:** alarms for the order system, which people use at all hours. Each step is another alarm, or a new fact about it.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Two orders in a hundred fail | **A** what users feel | Someone is woken, and people are already hurt by then | Google SRE book, ch. 6; Google SRE workbook: alerting on SLOs |
| 2 | Nobody feels anything yet, but the database's disk will be full in three hours. That stops all orders | **B** a cause before it hurts | One more alarm that must stay true | Google SRE book, ch. 6 |
| 3 | A server has been busy since midnight. The last twenty alarms about this meant nothing | **C** a ticket | If this one is real, it is found in the morning | Google SRE book, ch. 6 |
| 4 | Since a change in spring, each such alarm was followed by an outage within the hour, and someone could have stopped it | ↩ **B** a cause before it hurts | Someone is woken for something nobody has felt | Google SRE book, ch. 6 |

## Unit 9: Doing it exactly right

### 21. How do we stop two requests from spoiling each other's change?

**Setting:** how many portions a restaurant can still sell today.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | The count of one dish may not fall below zero | **A** one atomic step | The rule must fit into one statement | PostgreSQL: transaction isolation |
| 2 | Our code must now work something out between reading the count and saving it. Two orders for the same dish at once are rare | **C** check a version | The second one must look again and redo it | [RFC 9110: If-Match](https://www.rfc-editor.org/rfc/rfc9110.html#section-13.1.1) |
| 3 | At lunch, dozens of orders for the same dish now arrive in the same second | **B** lock the row | Everyone waits in line, and two locks can block each other | [PostgreSQL: explicit locking](https://www.postgresql.org/docs/current/explicit-locking.html) |
| 4 | The rule is now “at most fifty portions in all”, over the rows of every dish, and many places in the code change them | **D** serializable | Some transactions fail and must run again | PostgreSQL: transaction isolation |
| 5 | The total now has a row of its own, and an order only takes its portions off it | ↩ **A** one atomic step | The rule must fit into one statement | PostgreSQL: transaction isolation; [PostgreSQL: constraints](https://www.postgresql.org/docs/current/ddl-constraints.html) |

### 22. How do we keep one business step correct across several services?

**Setting:** what must happen when an order is placed.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | The order and its items sit in two services that could have one owner, and it must be all or nothing | **A** one database | The two can no longer go separate ways | [Azure: microservice boundaries](https://learn.microsoft.com/en-us/azure/architecture/microservices/model/microservice-boundaries) |
| 2 | The order must also be paid through an outside provider, and then reach the kitchen. The teams want to stay independent | **D** saga by events | Nobody sees the whole, and each step needs a way to undo it | Azure: saga |
| 3 | There are now six steps, and support must see where an order is stuck | **C** saga with a conductor | One more part to build and keep running, and states that are undone later | Azure: saga |
| 4 | The step is between two of our own databases, close together, both on PostgreSQL. Either can refuse, neither can be undone, and a short wait is fine | **B** two-phase commit | Waiting for each other, and locks that stay if the coordinator dies | PostgreSQL: PREPARE TRANSACTION; PostgreSQL wiki: atomic commit |
| 5 | One team takes over both databases | ↩ **A** one database | The two can no longer go separate ways | [Azure: microservice boundaries](https://learn.microsoft.com/en-us/azure/architecture/microservices/model/microservice-boundaries) |

### 23. How do we make sure a retry does not do it twice?

**Setting:** messages and calls that may arrive twice. Each step is a new case.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | “Order 512 is delivered” | **A** safe by nature | It must be written as a state, never as “add one” | AWS Builders' Library: safe retries |
| 2 | “Charge this card 24 euros”, and the app tries again when it hears nothing | **B** key stored with the change | Keys to keep for as long as a repeat can come | AWS Builders' Library: safe retries; Stripe: idempotent requests |
| 3 | “Add this order to the running total”, all inside one streaming platform | **C** the platform's exactly-once mode | It holds only inside that platform | Kafka: design |
| 4 | The total now also starts a payment at the bank | ↩ **B** key stored with the change | Keys to keep, and a bank that must accept them | Kafka: design; Stripe: idempotent requests |
| 5 | “The courier's app took 80 ms to open”, thousands of times a minute | **D** send once, accept loss | Some are lost, and nobody knows which | Kafka: design |

### 29. How do we make sure only one worker does this?

**Setting:** what each restaurant earned today. Several copies of the same program could work it out.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | It goes into one file a day, which people only read | **B** lock with a time limit | Now and then two do it after all | Redis: distributed locks |
| 2 | The bank now pays from the file. A worker froze, woke up after its lock had ended, and wrote over the newer file. The storage can compare a value sent with each write | **C** lock plus rising number | Everything that is written to must check the number | Redis: distributed locks |
| 3 | The result is no longer a file but one database record for each restaurant and day | **A** database rule | It works only where the result is one record | [PostgreSQL: constraints](https://www.postgresql.org/docs/current/ddl-constraints.html) |
| 4 | It is a file again, and the bank no longer pays from it: people only read it | ↩ **B** lock with a time limit | Now and then two do it after all | Redis: distributed locks |

### 49. Must this rule never be broken, or may we break it and repair it?

**Setting:** promises made to customers and restaurants. Each step is another promise.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Each restaurant's web name belongs to one restaurant only | **A** check before confirming | A wait, and no new names while the one place that checks is down | Coordination Avoidance in Database Systems |
| 2 | One of ten places in the 18:00 delivery slot, and the customer needs some minutes to pay | **B** reserve for a while | Places held for people who leave | [Stripe: limited inventory](https://docs.stripe.com/payments/checkout/managing-limited-inventory) |
| 3 | A dish that runs out about once in five hundred orders. Asking the kitchen first loses more orders than that | **C** confirm and repair | Refunds and apologies | Building on Quicksand |
| 4 | The promise is “contains no nuts” | ↩ **A** check before confirming | A wait on every such order | Building on Quicksand |
