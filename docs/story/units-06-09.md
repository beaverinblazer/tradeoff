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

At 14:05 a courier in Riga reports a stolen phone, and support closes the account. The thief goes on taking orders until the shift ends at 22:00. While we look for the reason, someone brings another company's report.

- **Ladder:** 92, steps 3–4
- **Exercise (outage):** CircleCI, December 2022. Strangers use keys that customers had stored there. The company's own staff sign in with a password and a second factor, and no password was guessed. How did the intruder get in? *Answer:* malware on one laptop copied a session that was already signed in. *Postmortem:* [CircleCI, 2023](https://circleci.com/blog/jan-4-2023-incident-report/).
- **Diagram:** adds the courier's phone, with the proof it carries.
- **Notes:** N33, N39

### 6.3 The page that looked like ours

Forty couriers got a message: “Your pay is waiting, sign in here.” The page looked exactly like ours, and nine of them typed in their password and the code from their phone. All couriers have a recent phone.

- **Ladder:** 43, steps 1–4
- **Exercise (fork):** What do we change for couriers: longer passwords, a code by SMS as well, or a key in the phone that only answers our own address? *Answer:* the key in the phone. *Reason:* there is nothing left to type into the wrong page.
- **Diagram:** adds the false page, between the courier and the sign-in.
- **Notes:** N36

### 6.4 Somebody else's Friday

A restaurant in Narva opens its sales report and sees the Friday of a competitor. The owner was signed in properly, and had only changed one number in the address of the page.

- **Ladder:** 44, steps 1–3
- **Exercise (flaw):** The gateway checks that people are signed in. Tap the part that should have asked one more question. *Answer:* the sales report service, which never asks whose report this is.
- **Diagram:** adds the sales report service and its table.
- **Notes:** N35

### 6.5 Five times the same line

Cashiers may no longer see customers' phone numbers. The rule was changed the same day in the order service and in the back office. A week later, three other services still show the numbers.

- **Ladder:** 44, steps 4–5
- **Exercise (fork):** What do we do so that the next change happens once: check it at the gateway, remind the five teams, or write the rules in one place that all five ask? *Answer:* one place that all five ask. *Reason:* the same rule lives in five copies, and the gateway knows nothing about single fields.
- **Diagram:** adds the five services, each with its own copy of the rules.
- **Notes:** N40

### 6.6 The bookkeeper of two

Someone in Tampere owns nine restaurants. The bookkeeper should see two of them, with their orders, invoices and staff, and nothing of the other seven. Today a bookkeeper sees everything the owner sees.

- **Ladder:** 46, steps 1–4
- **Exercise (fork):** How do we write this down: a new role called “bookkeeper of two”, a rule about the time and the country, or a link between this person and these two restaurants? *Answer:* a link between the person and the two restaurants. *Reason:* the right follows from what belongs to what.
- **Diagram:** adds the owner, the nine restaurants and the bookkeeper.
- **Notes:** N38

### 6.7 The chain's server calls

The pizza chain's server wants to fetch its orders from outside. Before we answer, someone brings a report from a careful company.

- **Ladder:** 47, steps 1–2
- **Exercise (outage):** Cloudflare, November 2023. An intruder reads the company's internal wiki and its bug list. Weeks before, another company, which looked after its sign-ins, had been broken into, and the keys that leaked there were meant to be replaced. How did the intruder get in? *Answer:* with one token and three accounts for programs, which had not been replaced because they were thought to be unused. *Postmortem:* [Cloudflare, 2023](https://blog.cloudflare.com/thanksgiving-2023-security-incident/).
- **Diagram:** adds the pizza chain's server, outside.
- **Notes:** N32
- **Beside the table:** step 1 is a look back: one small system and one team, as in year 1.

### 6.8 A library for thumbnails

The service that makes small photos uses a free library, and last night somebody took that library over. The service sits in the same private network as forty others, and one of those pays the couriers.

- **Ladder:** 47, steps 3–4
- **Exercise (fork):** What would have kept the photo service away from the pay: a better wall around the network, one password that all services share, or proof from each service of who it is? *Answer:* proof from each service. *Reason:* the intruder is already inside, so being inside may not be enough.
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

On Sunday the network between two rooms failed for a minute. Some services needed an hour to come back, and nobody understands why. A cloud provider once had the same kind of morning.

- **Ladder:** 24, steps 3–5
- **Exercise (outage):** Amazon DynamoDB, September 2015. After a short network fault, more than half of the requests fail for hours, and the team can't even add new machines. What kept it down? *Answer:* the storage servers had all lost their lists at once and asked for them again and again. The lists had grown so long that the answers came too late, and each late answer led to another request. *Postmortem:* [Amazon, 2015](https://aws.amazon.com/message/5467D2/).
- **Diagram:** adds the menu service, with its three equal copies.
- **Notes:** N43

### 7.3 Half a page

The menu service is down for ten minutes. Restaurants change their menus once or twice a day, and the last menus we saw are still in the app's memory. At the moment every customer gets a white page.

- **Ladder:** 25, steps 1–3
- **Exercise (fork):** What should people see: an error, the page without a menu, or the menu from a few minutes ago with a note that says so? *Answer:* the menu from a few minutes ago. *Reason:* it is nearly always still true. Experts split here: some don't trust a second path that is hardly ever used.
- **Diagram:** adds the page with its three parts: the menu, “people also ordered” and the payment.
- **Notes:** N44

### 7.4 The other contract

It is Friday, and the payment provider is down. Somebody remembers a second provider: the contract was signed two years ago, and the last payment went through it a year ago. “Shall we switch over?”

- **Ladder:** 25, steps 4–5
- **Exercise (fork):** Do we switch now, tell people clearly that paying doesn't work, or take the orders and hope to charge them tomorrow? *Answer:* tell people clearly. *Reason:* nobody knows whether the other path still works, and this is the worst hour to find out.
- **Diagram:** adds the second provider.
- **Notes:** none

### 7.5 Strangers at the counter

Since Monday the search answers slowly. Most of the requests come from thousands of addresses that we have never seen, each asks for pages that don't exist, and none of them signs in. They get as far as the order system before anyone says no.

- **Ladder:** 26, steps 1–2
- **Exercise (fork):** Where do we stop them: at the edge of our network, at the gateway by customer, or inside each service? *Answer:* at the edge. *Reason:* they have no customer's name to count by, and each step further in costs us more.
- **Diagram:** adds the edge, with the strangers in front of it.
- **Notes:** none

### 7.6 A year, please

A partner's program has asked for a report over a whole year, eighty times in one minute. The gateway lets every partner make a hundred calls a minute. The database is at its limit, and lunch is getting slow for everyone.

- **Ladder:** 26, steps 3–4
- **Exercise (flaw):** Tap the part whose limit was kept and still didn't help. *Answer:* the gateway, which counts calls and not what they cost.
- **Diagram:** adds the partner and the report service.
- **Notes:** N41

### 7.7 Something for everyone

It is 12:00, and every machine we have is running. The page that picks dishes for each person takes eight seconds, and people leave after four. Last month, one group saw only the ten best sellers of their city, and it ordered just as much.

- **Ladder:** 27, steps 1–4
- **Exercise (fork):** What do we do for the next hour: let people wait in line, turn half of them away, or show everyone the best sellers? *Answer:* show the best sellers. *Reason:* it costs almost nothing to make, and people order as much.
- **Diagram:** adds the service that picks dishes.
- **Notes:** none

### 7.8 Why did the menus stop?

The payment provider took thirty seconds for each answer. After five minutes no menu opened either, though menus have nothing to do with paying. The order system has 400 workers, and each one does whatever comes next.

- **Ladder:** 48, steps 1–4
- **Exercise (flaw):** Tap the part through which the trouble reached the menus. *Answer:* the 400 workers that all kinds of work share.
- **Diagram:** adds the workers, between the gateway and everything else.
- **Notes:** none
- **Beside the table:** step 1, one small city, is a look back to year 1.

### AI sessions of unit 7

- After 7.4, **challenge drill**: “If the menu service is down, the app reads the menus straight from the main database.” You have 90 seconds. Decision 25.
- After 7.8, **boss fight**: *Ready for the big Friday*. Hidden flaws: four layers that each try again (24), a limit that counts calls while one report costs as much as 500 of them (26), and a queue for people who leave after four seconds (27).

## Unit 8: Running and changing it

**When:** the second half of year 6. The company buys a small delivery firm in Lisbon.
**Diagram:** *The road to live*. It starts with the team, the new version and the servers.

### 8.1 Three people in Lisbon

The firm we bought has a hundred orders a day, three engineers and an order service that runs on a computer under a desk. It is an ordinary web program, busy all day and never very busy. “Just put it where everything else runs,” says somebody.

- **Ladder:** 50, steps 1–4
- **Exercise (fork):** Where does their order service run: on machines they look after, on a cluster they run themselves, on a platform that runs their container for them, or as functions? *Answer:* on the platform. *Reason:* it is steady and ordinary work, and three people have no time to look after machines.
- **Diagram:** adds the computer under the desk.
- **Notes:** N46

### 8.2 The box under the stairs

The Lisbon firm also bought a route planner, long ago. It wants a whole machine for itself and an old version of the operating system. Our sixty services run on one cluster, and the team that looks after the cluster would like to see everything there.

- **Ladder:** 50, step 5
- **Exercise (fork):** Where does the old planner go: into the cluster, onto a machine of its own, or into functions? *Answer:* a machine of its own. *Reason:* it was made for a system that it doesn't share.
- **Diagram:** adds the cluster and the old planner.
- **Notes:** none

### 8.3 A small change at lunch

On Tuesday a new version took the discounts away in all seven countries, and we noticed after forty minutes. The change was one line long. We are not the first to whom this happened.

- **Ladder:** 36, steps 1–3
- **Exercise (outage):** Cloudflare, July 2019. At 13:42 one small rule changes. Minutes later, machines all over the world are fully busy, and a large part of the web shows errors for 27 minutes. No attack is found. What happened? *Answer:* checking some texts against the new rule took enormous work, and it had been sent to every machine at the same moment. *Postmortem:* [Cloudflare, 2019](https://blog.cloudflare.com/details-of-the-cloudflare-outage-on-july-2-2019/).
- **Diagram:** adds the seven countries, each with its servers.
- **Notes:** N50
- **Beside the table:** millions of orders a day (step 3) come in year 8. Now there are 800,000.

### 8.4 A hundred orders a day

Lisbon gets our order system in place of its own. With a hundred orders a day, a fault that hits one order in fifty would show only twice before evening. If something is wrong, Lisbon wants to be back where it was within a minute.

- **Ladder:** 36, steps 4–5
- **Exercise (fork):** How does the new version reach Lisbon: one machine after another, to a few customers first, or as a second full system beside the first, with a switch between them? *Answer:* a second full system with a switch. *Reason:* there are too few orders to compare, and the way back must be instant.
- **Diagram:** adds Lisbon's own servers.
- **Notes:** N45

### 8.5 A few hundred milliseconds

We want to add one small rule to the table of orders. On a copy of the database it took a few hundred milliseconds. Another company was just as sure.

- **Ladder:** 51, steps 1–4
- **Exercise (outage):** GoCardless, 2015. A change to a table, tried out before on a copy, starts on the live database. For fifteen seconds every request to the company times out, and then all is well again. What happened? *Answer:* the change waited for a lock behind a slow query, and every other query waited behind the change. *Postmortem:* [GoCardless, 2015](https://gocardless.com/blog/zero-downtime-postgres-migrations-the-hard-parts/).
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
- **Exercise (fork):** What do we add first: a few numbers over time, a line of text for everything that happens, or the path of each order through all services? *Answer:* a few numbers over time. *Reason:* the question is whether, how much and since when, not which customer. Some experts would record every event and work the numbers out from that.
- **Diagram:** adds the person on duty, who has only a telephone.
- **Notes:** N49

### 8.8 Not ours

Placing an order now crosses nine services, one after another. It has become slow, and nine teams have looked at their own graphs: “Only one call in a hundred is slow with us.”

- **Ladder:** 52, steps 3–4
- **Exercise (estimate):** How many orders in a hundred meet at least one slow call? *Answer:* about 9 (8 to 10).
- **Diagram:** adds the nine services in a row.
- **Notes:** none

### 8.9 Twenty alarms

Last night the phone rang twenty times for the person on duty. Twenty times a server was busy, and twenty times it didn't matter. The next night the phone is switched to silent.

- **Ladder:** 38, steps 1–4
- **Exercise (outage):** Sentry, July 2015. On a Monday the main database suddenly refuses every write, for most of the working day. It can still be read. What happened? *Answer:* the database had used up its supply of transaction numbers, because its clean-up had fallen behind for a long time, and it stopped to protect the data. *Postmortem:* [Sentry, 2015](https://blog.sentry.io/transaction-id-wraparound-in-postgres/).
- **Diagram:** adds the alarms, with an arrow to the person on duty.
- **Notes:** none

### AI sessions of unit 8

- After 8.4, **your design**: sketch how Lisbon's customers move to our system without a lost order. Decisions 36, 50 and, from unit 5, 39.
- After 8.9, **boss fight**: *One evening for the big table*. Hidden flaws: a change that holds a lock on half a billion rows at dinner time (51), a small share of customers first in a country too small to compare (36), and backups that nobody has ever brought back (45).

## Unit 9: Doing it exactly right

**When:** the first half of year 7. Bucharest opens. 150 orders in the busiest second.
**Diagram:** *One order, many hands*. It starts with two customers, the order service and the database with today's portions.

### 9.1 Minus one soup

The kitchen had one portion of soup left, and two people ordered it. Now the screen says −1. The order service reads the number, takes one off and saves the result.

- **Ladder:** 21, steps 1–2
- **Exercise (fork):** What do we change: read the number twice, let the database take one off in a single step if there is one left, or give each customer a turn? *Answer:* let the database do it in a single step. *Reason:* then nothing can happen between reading and saving.
- **Diagram:** adds the two arrows, read and save, for both customers.
- **Notes:** N51, N53

### 9.2 Everyone wants the same bun

A video made one burger famous, and dozens of orders for it arrive in the same second. One of the proposals: each order holds the burger's row until it is saved, for 50 milliseconds, and everyone else waits.

- **Ladder:** 21, steps 3–5
- **Exercise (estimate):** With this proposal, how many orders a second can one burger take at most? *Answer:* 20 (18 to 22).
- **Diagram:** adds the crowd of orders for one row.
- **Notes:** N54, N55

### 9.3 Paid, but not cooked

A customer paid, and then the kitchen closed early. The money is with the card provider, the order is in our database, and the kitchen belongs to another team. No single database holds all three.

- **Ladder:** 22, steps 1–2
- **Exercise (fork):** Two teams and an outside provider take part, and all of them want to stay independent. Do we put everything into one database, hold all three until everyone says yes, or let each step tell the next, with a way to undo each one? *Answer:* each step tells the next, with a way to undo it. *Reason:* the provider can't join our transaction.
- **Diagram:** adds the card provider and the kitchen service.
- **Notes:** none

### 9.4 Where is it stuck?

Placing an order has grown to six steps, and each one starts the next. A customer calls: “I have paid, and nothing has happened for an hour.” Support asks four teams, and each one says that its step is done.

- **Ladder:** 22, steps 3–5
- **Exercise (fork):** What do we add: more text in the logs of all six steps, one part that knows the plan and calls each step in turn, or a rule that no step may take longer than a minute? *Answer:* one part that knows the plan. *Reason:* today nobody can see the whole of it.
- **Diagram:** adds three more steps, each with an arrow to the next.
- **Notes:** N56

### 9.5 Pressed once, paid twice

Last night 214 customers paid twice, and all of them say that they pressed once. The phone app had heard nothing for ten seconds and had tried again. Another company's customers had a worse night.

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

Every night a program works out what each restaurant earned and writes it into a file. It runs on several machines, so that one may fail. On Tuesday morning the file held Monday's numbers again, although the right ones had been there at night.

- **Ladder:** 29, steps 1–4
- **Exercise (outage):** Amazon DynamoDB, October 2025. The address of a whole region's database suddenly points to nothing, and the system that looks after addresses can't repair it. Several workers there do the same job, so that one may fail. What happened? *Answer:* a worker that had been very slow wrote its old plan over the newer one, and another worker then cleared the old plan away. *Postmortem:* [Amazon, 2025](https://aws.amazon.com/message/101925/).
- **Diagram:** adds the two workers and the file.
- **Notes:** N52

### 9.8 Ten places at six

There are ten places in the delivery slot at 18:00. Fourteen people chose it and typed in their card number for three minutes, and four of them got an apology at the end.

- **Ladder:** 49, steps 1–4
- **Exercise (fork):** What do we do with the ten places: check them when the payment arrives, keep a place for some minutes for whoever chose it, or take all fourteen and apologise? *Answer:* keep a place for some minutes. *Reason:* people need time to pay, and a promise broken at the end costs us the customer.
- **Diagram:** adds the slot with its ten places.
- **Notes:** none

### AI sessions of unit 9

- After 9.4, **teach-back**: explain in two minutes what happens to an order when its fourth step fails. Decision 22.
- After 9.8, **boss fight**: *Vouchers, second try*. Hidden flaws: a check and a change in two steps, so that a voucher counts twice (21), a repeated call that takes the money again (23), and a lock whose holder may have slept past its end (29).
