# Story, units 6–9

How to read this, and the company's numbers over time: [README](README.md).

## Unit 6: Who may do what

**When:** the second half of year 5. Warsaw opens, and the program has become many services.
**Diagram:** *Who gets in*. It starts with the phones, the gateway, the sign-in store and the order service.

### 6.1 Twelve questions at the door

Twelve services now stand behind the gateway. At lunch 15,000 requests a second arrive, each one passes through four services on average, and each service asks the sign-in store who this is.

- **Ladder:** 92, steps 1–2
- **Exercise (estimate):** How many questions a second does the sign-in store get at lunch? *Answer:* about 60,000 (55,000 to 65,000).
- **Diagram:** adds the menu, payment and courier services, each with an arrow to the sign-in store.
- **Notes:** N31

### 6.2 The stolen phone

At 14:05 a courier in Riga reports a stolen phone, and support closes the account. The thief goes on taking orders until the shift ends at 22:00.

- **Ladder:** 92, steps 3–4
- **Exercise (outage):** CircleCI, December 2022. Strangers use keys that customers had stored there. The company's own staff sign in with a password and a second factor, and no password was guessed. How did the intruder get in? *Answer:* malware on one laptop copied a session that was already signed in. *Postmortem:* [CircleCI, 2023](https://circleci.com/blog/jan-4-2023-incident-report/).
- **Diagram:** adds the courier's phone, with the proof it carries.
- **Notes:** N33, N39

### 6.3 The page that looked like ours

Forty couriers got a message: “Your pay is waiting, sign in here.” The page looked exactly like ours, and nine of them typed in their password and the code from their phone. All couriers have a recent phone.

- **Ladder:** 43, steps 1–4
- **Exercise (fork):** What do we change for couriers: a key in the phone instead of the password, a longer password, or a code by SMS as well? *Answer:* the key in the phone. *Reason:* it only answers our own address, so there is nothing left to type into the wrong page.
- **Diagram:** adds the false page, between the courier and the sign-in.
- **Notes:** N36

### 6.4 Somebody else's Friday

A restaurant in Narva opens its sales report and sees the Friday of a competitor. The owner was signed in properly, and had only changed one number in the address of the page.

- **Ladder:** 44, steps 1–3
- **Exercise (flaw):** The gateway checks that people are signed in. Tap the part that should have asked one more question. *Answer:* the sales report service, which never asks whose report this is.
- **Diagram:** adds the sales report service and its table.
- **Notes:** N35

### 6.5 Still there on Monday

Cashiers may no longer see customers' phone numbers. On Friday the rule was changed in the order service and in the back office. On Monday three other services still show the numbers.

- **Ladder:** 44, steps 4–5
- **Exercise (fork):** What do we change: check it at the gateway, keep one set of rules that all five ask, or give each service a test for its own copy? *Answer:* one set of rules that all five ask. *Reason:* the same rule lives in five copies, and the gateway knows nothing about single fields.
- **Diagram:** adds the five services, each with its own copy of the rules.
- **Notes:** N40

### 6.6 The bookkeeper of two

Someone in Tampere owns nine restaurants. The bookkeeper should see two of them, with their orders, invoices and staff, and nothing of the other seven. Today a bookkeeper sees everything the owner sees.

- **Ladder:** 46, steps 1–4
- **Exercise (fork):** How do we write this down: a role of its own, “bookkeeper of two”, a rule that compares the person's data with the restaurant's, or a link from the person to each of the two? *Answer:* a link from the person to each of the two. *Reason:* the right follows from what belongs to what.
- **Diagram:** adds the owner, the nine restaurants and the bookkeeper.
- **Notes:** N38

### 6.7 The chain's server calls

The pizza chain's server wants to fetch its orders from outside. How will we know that it is really theirs?

- **Ladder:** 47, steps 1–2
- **Exercise (outage):** Cloudflare, November 2023. An intruder reads the company's internal wiki and its bug list. Weeks before, another company, which looked after its sign-ins, had been broken into. How did the intruder get in? *Answer:* with one token and three accounts for programs. They had leaked in that break-in, and nobody had replaced them, because they were thought to be unused. *Postmortem:* [Cloudflare, 2023](https://blog.cloudflare.com/thanksgiving-2023-security-incident/).
- **Diagram:** adds the pizza chain's server, outside.
- **Notes:** N32
- **Beside the table:** step 1 is a look back: one small system and one team, as in year 1.

### 6.8 A library for thumbnails

The service that makes small photos uses a free library, and last night somebody took that library over. The service sits in the same private network as forty others, and one of those pays the couriers.

- **Ladder:** 47, steps 3–4
- **Exercise (fork):** Any of the forty may be next. What do we ask of a service that calls another: that it is inside our network, that it has a short-lived identity of its own, or that it knows the secret key of the service it calls? *Answer:* a short-lived identity of its own. *Reason:* the intruder is already inside, and with forty callers nobody can replace the keys quickly.
- **Diagram:** adds the photo service and the pay service, in one network.
- **Notes:** N34, N37

### AI sessions of unit 6

- After 6.6, **your design**: sketch how the staff of a chain with 200 restaurants sign in, and who sees what. Decisions 43, 44 and 46.
- After 6.8, **boss fight**: *A door for partners*. Hidden flaws: a token that lasts a month and can't be taken back (92), a gateway that is the only check on whose order this is (44), and one key for all partners (47).
- Then **mock review 1**, see the [README](README.md#ai-sessions).

## Unit 7: When things are slow or full

**When:** the first half of year 6. Prague opens. Half a million orders a day.
**Diagram:** *Friday, 12:00*. It starts with the phone app, the gateway, the order service and the payment provider.

### 7.1 No answer yet

The payment provider is slow today. The phone app tries up to three times when it hears nothing. So does the gateway, and so does the order service, each for every try it gets.

- **Ladder:** 24, steps 1–2
- **Exercise (estimate):** One customer presses “Pay” once, and no answer ever comes. How many calls does the provider get? *Answer:* 27.
- **Diagram:** adds the number of tries to each arrow.
- **Notes:** N42

### 7.2 One minute, five hours

On Sunday the network between two rooms failed for a minute. Some services needed an hour to come back, and nobody understands why.

- **Ladder:** 24, steps 3–5
- **Exercise (outage):** Amazon DynamoDB, September 2015. After a short network fault, more than half of the requests fail for hours, and the team can't even add new machines. What kept it down? *Answer:* many storage servers asked at the same moment for the lists of what they keep. The lists had grown so long that the answers came too late, so the servers asked again, and took no requests meanwhile. *Postmortem:* [Amazon, 2015](https://aws.amazon.com/message/5467D2/).
- **Diagram:** adds the menu service, with its three equal copies.
- **Notes:** N43

### 7.3 Half a page

The menu service is down for ten minutes. Restaurants change their menus once or twice a day. At the moment every customer gets a white page.

- **Ladder:** 25, steps 1–3
- **Exercise (fork):** What should people see: the last menu we have, marked as old; an error that says what is wrong; or the page without its menu? *Answer:* the last menu we have. *Reason:* it is nearly always still true. Experts split here: some don't trust a second path that is hardly ever used.
- **Diagram:** adds the service behind “people also ordered”, so that all three parts of the page are there.
- **Notes:** N44

### 7.4 The other contract

It is Friday, and the payment provider is down. Somebody remembers a second provider: the contract was signed two years ago, and the last payment went through it a year ago. “Shall we switch over?”

- **Ladder:** 25, steps 4–5
- **Exercise (fork):** Do we switch now, take the orders and charge them tomorrow, or tell people clearly that paying doesn't work? *Answer:* tell people clearly. *Reason:* nobody knows whether the other path still works, and this is the worst hour to find out.
- **Diagram:** adds the second provider.
- **Notes:** none

### 7.5 Strangers at the counter

Since Monday the search answers slowly. Most of the requests come from 2,000 addresses that we have never seen, each asks eight times a second for pages that don't exist, and none of them signs in. They get as far as the order system before anyone says no.

- **Ladder:** 26, steps 1–2
- **Exercise (fork):** Where do we stop them: at the edge of our network, at the gateway by customer, or inside each service? *Answer:* at the edge. *Reason:* they have no customer's name to count by, and each step further in costs us more.
- **Diagram:** adds the edge, with the strangers in front of it.
- **Notes:** none

### 7.6 A year, please

A partner's program has asked for a report over a whole year, eighty times in one minute. Nobody has broken a rule. The database is at its limit, and lunch is getting slow for everyone.

- **Ladder:** 26, steps 3–4
- **Exercise (flaw):** Tap the service in which one more limit would have helped. *Answer:* the report service, the only one that knows what a report costs.
- **Diagram:** adds the partner and the report service. Two parts show their limit: the edge has one for each address, the gateway 100 calls a minute for each partner.
- **Notes:** N41

### 7.7 Eight seconds at noon

It is 12:00, and every machine we have is running. The page that picks dishes for each person takes eight seconds, and people leave after four. In last month's trial 31 people in 100 ordered when they saw their own picks, 31 when they saw the city's best sellers, and 24 when they saw an empty space.

- **Ladder:** 27, steps 1–4
- **Exercise (fork):** What do we do for the next hour: let people wait in line, show everyone the best sellers, or pick for half of them and show the others none? *Answer:* show the best sellers. *Reason:* it costs almost nothing to make, and people order as much.
- **Diagram:** adds the service that picks dishes.
- **Notes:** none

### 7.8 Why did the menus stop?

The payment provider took thirty seconds for each answer. Less than half a minute later no menu opened either, though menus have nothing to do with paying.

- **Ladder:** 48, steps 1–4
- **Exercise (flaw):** Tap the part through which the trouble reached the menus. *Answer:* the 400 workers that all kinds of work share.
- **Diagram:** adds the order system's 400 workers, as one box between the gateway and everything else.
- **Notes:** none
- **Beside the table:** step 1, one small city, is a look back to year 1.

### AI sessions of unit 7

- After 7.4, **challenge drill**, the first of three pitches: “If the menu service is down, the app reads the menus straight from the main database.” Decision 25.
- After 7.8, **boss fight**: *Ready for the big Friday*. Hidden flaws: four layers that each try again (24), a limit that counts calls while one report costs as much as 500 of them (26), and a queue for people who leave after four seconds (27).

## Unit 8: Running and changing it

**When:** the second half of year 6. The company buys a small delivery firm in Lisbon.
**Diagram:** *The road to live*. It starts with the team, the new version and the servers.

### 8.1 Three people in Lisbon

The firm we bought has a hundred orders a day, three engineers and an order service that runs on a computer under a desk. It is an ordinary web program. As functions it would cost €5 a month, on a platform €60, but for functions it would have to be cut up. “Just put it where everything else runs,” says somebody. But the lawyers want the two firms kept apart until spring, so our people may not touch it, and the three look after it on their own.

- **Ladder:** 50, steps 1–4
- **Exercise (fork):** Where does their order service run: on machines they look after, on a cluster they run themselves, on a platform that runs their container for them, or as functions? *Answer:* on the platform. *Reason:* it is an ordinary program that is replaced in spring, and three people have no time for machines or for a rebuild.
- **Diagram:** adds the computer under the desk.
- **Notes:** N46

### 8.2 Four more for the cluster

Our sixty services run on one cluster, and the team that looks after it would like to see everything there. Four more programs are on its list for this month.

- **Ladder:** 50, step 5
- **Exercise (flaw):** Tap the program that we should keep out of the cluster. *Answer:* the route planner from Lisbon, which was made for a whole machine and a system of its own.
- **Diagram:** adds the cluster and the four programs, each with what it needs: the invoices (an hour each night), the photos (more machines at some times than at others), the search (a disk that keeps its index) and the route planner that came with the firm in Lisbon (every core it finds, and an operating system from 2012).
- **Notes:** none

### 8.3 A small change at lunch

On Tuesday a new version took the discounts away in all six countries where our system runs, and we noticed after forty minutes. The change was one line long.

- **Ladder:** 36, steps 1–3
- **Exercise (outage):** Cloudflare, July 2019. At 13:42 one small rule changes. Minutes later, machines all over the world are fully busy, and a large part of the web shows errors for 27 minutes. No attack is found. What happened? *Answer:* checking some texts against the new rule took enormous work, and it had been sent to every machine at the same moment. *Postmortem:* [Cloudflare, 2019](https://blog.cloudflare.com/details-of-the-cloudflare-outage-on-july-2-2019/).
- **Diagram:** adds the countries with their servers: Estonia, Poland and the four more.
- **Notes:** N50
- **Beside the table:** millions of orders a day (step 3) come in year 8. Now there are 800,000. Portugal is the seventh country, and gets our system only in 8.4.

### 8.4 A hundred orders a day

Lisbon gets our order system in place of its own. With a hundred orders a day, a fault that hits one order in fifty would show only twice before evening. If something is wrong, Lisbon wants to be back where it was within a minute.

- **Ladder:** 36, steps 4–5
- **Exercise (fork):** How does the new version reach Lisbon: as a second full system with a switch, one machine after another, or to a few customers first? *Answer:* as a second full system with a switch. *Reason:* there are too few orders to compare, and the way back must be instant.
- **Diagram:** adds Lisbon's own servers.
- **Notes:** N45

### 8.5 A few hundred milliseconds

We want to add one small rule to the table of orders, for new orders only. On a copy of the database it took a few hundred milliseconds. “So nobody will notice,” says somebody.

- **Ladder:** 51, steps 1–4
- **Exercise (outage):** GoCardless (its report gives no year). A change to some empty tables, which nobody expects to take any time, starts on the live database. For fifteen seconds requests to the company time out, and then all is well again. What happened? *Answer:* the change waited for a lock behind a slow query, and every other query waited behind the change. *Postmortem:* [GoCardless](https://gocardless.com/blog/zero-downtime-postgres-migrations-the-hard-parts/).
- **Diagram:** adds the table of orders, which the old and the new version both use.
- **Notes:** N48

### 8.6 The wrong window

At 23:00 somebody tired empties a table in the test system. It was the other window. The menus of Lisbon are gone, and everybody looks at the person who knows about backups.

- **Ladder:** 45, steps 1–4
- **Exercise (outage):** GitLab, January 2017. An engineer empties the wrong database late in the evening. The company has several kinds of copies, and yet it loses about six hours of changes. Why? *Answer:* the regular backups had been failing without a sign, and nobody had the job of trying them out. *Postmortem:* [GitLab, 2017](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/).
- **Diagram:** adds the databases, and the account that can reach them all.
- **Notes:** N47

### 8.7 Lisbon is quiet

Lisbon has been on our system for a week, and it was a bad week. Each time, we learned of the trouble from customers who called. The team there wants to know, before the phone rings, that something is wrong, how bad it is and since when.

- **Ladder:** 52, steps 1–2
- **Exercise (fork):** What do we add first: a few numbers over time, a line of text for everything that happens, or the path of each order through all services? *Answer:* a few numbers over time. Orders are too few to watch by the minute, but each brings about 400 requests. *Reason:* the question is whether, how much and since when, not which customer. Some experts would record every event and work the numbers out from that.
- **Diagram:** adds the person on duty, who has only a telephone.
- **Notes:** N49

### 8.8 Not ours

Placing an order now crosses nine services, one after another. It has become slow, and nine teams have looked at their own graphs: “Only one call in a hundred is slow with us.”

- **Ladder:** 52, steps 3–4
- **Exercise (estimate):** About nine orders in a hundred meet a slow call now. If at most one in a hundred may, and all nine services get the same limit, a service may be slow in one call of how many? *Answer:* about 900 (800 to 1,000).
- **Diagram:** adds the nine services in a row.
- **Notes:** none

### 8.9 Twenty alarms

Last night the phone rang twenty times for the person on duty. Twenty times a server was busy, and twenty times it didn't matter. The next night the phone is switched to silent.

- **Ladder:** 38, steps 1–4
- **Exercise (outage):** Sentry, July 2015. On a Monday the main database suddenly refuses every write, in every table, for most of the working day, also on new machines with more memory. It can still be read. What happened? *Answer:* the database had used up its supply of transaction numbers, because its clean-up had fallen behind for a long time, and it stopped to protect the data. *Postmortem:* [Sentry, 2015](https://blog.sentry.io/transaction-id-wraparound-in-postgres/).
- **Diagram:** adds the alarms, with an arrow to the person on duty.
- **Notes:** none

### AI sessions of unit 8

- After 8.4, **your design**: sketch how Lisbon's customers move to our system without a lost order. Decisions 36 and 39.
- After 8.9, **boss fight**: *One evening for the big table*. Hidden flaws: a change that holds a lock on 300 million rows at dinner time (51), a small share of customers first in a country too small to compare (36), and backups that nobody has ever brought back (45).

## Unit 9: Doing it exactly right

**When:** the first half of year 7. Bucharest opens. 150 orders in the busiest second.
**Diagram:** *One order, many hands*. It starts with two customers, the order service and the database with today's portions.

### 9.1 Minus one soup

The kitchen had one portion of soup left, and two people ordered it in the same second. Now the screen says −1. The order service looks if a portion is left, and then has one taken off.

- **Ladder:** 21, steps 1–2
- **Exercise (fork):** What do we change: check when saving that nothing has changed, and if so start again; let the database take one off in a single step, if one is left; or hold the row while the service works? *Answer:* a single step. *Reason:* the whole rule fits into it, so nothing can happen in between, and nobody has to wait or start again.
- **Diagram:** one arrow from the service to the portions: it looks, then takes.
- **Notes:** N51, N53

### 9.2 Everyone wants the same bun

A video made one burger famous, and dozens of orders for it arrive in the same second. One of the proposals: each order holds the burger's row until it is saved, for 5 milliseconds, and everyone else waits.

- **Ladder:** 21, steps 3–5
- **Exercise (estimate):** With this proposal, how many orders a second can one burger take at most? *Answer:* 200 (180 to 220).
- **Diagram:** adds the crowd of orders for one row.
- **Notes:** N54, N55

### 9.3 Paid, but not cooked

A customer paid, and then the kitchen closed early. The money is with the card provider, the order is in our database, and the kitchen belongs to another team. No single database holds all three.

- **Ladder:** 22, steps 1–2
- **Exercise (fork):** Two teams and an outside provider take part, and all of them want to stay independent. Do we put everything into one database, let each step start the next and be undone if needed, or hold all three until everyone says yes? *Answer:* each step starts the next, and can be undone. *Reason:* the provider can't join our transaction.
- **Diagram:** adds the card provider and the kitchen service.
- **Notes:** none

### 9.4 Where is it stuck?

Placing an order has grown to six steps, and each one starts the next. A customer calls: “I have paid, and nothing has happened for an hour.” Support asks one team after another. The first two say that their step is done, and the third is at lunch.

- **Ladder:** 22, steps 3–5
- **Exercise (fork):** What do we add: more text in the logs of all six steps, a rule that no step may take longer than a minute, or one part that knows the plan and calls each step? *Answer:* one part that knows the plan. *Reason:* today nobody can see the whole of it.
- **Diagram:** the six steps, each with an arrow to the next.
- **Notes:** N56

### 9.5 Pressed once, paid twice

Last night 214 customers paid twice, and all of them say that they pressed once. The phone app had heard nothing for ten seconds and had tried again.

- **Ladder:** 23, steps 1–3
- **Exercise (outage):** Twilio, July 2013. Customers' cards are charged again and again, while their balance stays at zero. Every single charge was correct for what the billing system knew. What did it not know? *Answer:* that it had already charged. The store of balances had come back empty after a restart and refused every write, so each payment was taken and never noted. *Postmortem:* [Twilio, 2013](https://www.twilio.com/en-us/blog/company/communications/billing-incident-post-mortem-breakdown-analysis-and-root-cause-html).
- **Diagram:** adds the second try from the phone, beside the first.
- **Notes:** N57, N58

### 9.6 The total that pays

A streaming platform adds up what each restaurant earned, and its makers promise that each order counts exactly once. This week the total also began to start the payment at the bank. On Thursday the platform restarted, and eleven restaurants were paid twice.

- **Ladder:** 23, steps 4–5
- **Exercise (flaw):** Tap the arrow that the platform's promise doesn't cover. *Answer:* the arrow from the total to the bank.
- **Diagram:** adds the orders, the platform with its total, and the bank.
- **Notes:** N59

### 9.7 Two files for Tuesday

Every night a program works out what each restaurant earned and writes it into a file. It runs on several machines, so that one may fail. On Tuesday morning the file was an early one, without the corrections of the night, although the right one had been there.

- **Ladder:** 29, steps 1–4
- **Exercise (outage):** Amazon DynamoDB, October 2025. The address of a whole region's database suddenly points to nothing, and the system that looks after addresses can't repair it. Several workers there do the same job, so that one may fail. What happened? *Answer:* a worker that had been very slow wrote its old plan over the newer one, and another worker then cleared the old plan away. *Postmortem:* [Amazon, 2025](https://aws.amazon.com/message/101925/).
- **Diagram:** adds the two workers and the file.
- **Notes:** N52

### 9.8 Ten places at six

There are ten places in the delivery slot at 18:00. Fourteen people chose it and typed in their card number for three minutes, and four of them got an apology at the end.

- **Ladder:** 49, steps 1–4
- **Exercise (fork):** What do we do with the ten places: keep a place for some minutes for whoever chose it, check them when the payment arrives, or take all fourteen and apologise? *Answer:* keep a place for some minutes. *Reason:* people need time to pay, and a promise broken at the end costs us the customer.
- **Diagram:** adds the slot with its ten places.
- **Notes:** none

### AI sessions of unit 9

- After 9.4, **teach-back**: explain in two minutes what happens to an order when its fourth step fails. Decision 22.
- After 9.8, **boss fight**: *Vouchers, second try*. Hidden flaws: a check and a change in two steps, so that a voucher counts twice (21), a repeated call that takes the money again (23), and a lock whose holder may have slept past its end (29).
