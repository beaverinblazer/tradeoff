# Story, units 1–5

How to read this, and the company's numbers over time: [README](README.md).

## Unit 1: Scale and choosing

**When:** from six weeks before the opening in Tallinn to the end of year 1.
**Diagram:** *The first server*. It starts with the customer's phone, the application and its database.

### 1.1 Your first review

You join six weeks before the opening, to lead the design reviews. One of the three engineers puts a drawing with three boxes on the table and asks: “Can we go live with this?”

- **Ladder:** none. This episode teaches the skill: how to run a design review. Read before you meet; ask what it is for and what may never go wrong; find the riskiest assumption; leave the design with its owner; write down what was decided and why.
- **Exercise (fork):** You have ten minutes. Which question comes first: why there is only one server, who gets the call when it breaks at night, or what may never go wrong and for how many orders? *Answer:* what may never go wrong, and for how many orders. *Reason:* every other answer depends on it.
- **Diagram:** the three boxes, as drawn.
- **Notes:** N1, N2

### 1.2 The drawing for a million

The company opens next month with 30 restaurants and hopes for 100 orders a day. On the wall hangs a drawing for a million customers, and nobody can say where the million comes from.

- **Ladder:** 1, steps 1–2
- **Exercise (estimate):** At 100 times the hoped-for orders, how many arrive in the busiest second? About 15% of a day's orders come in the lunch hour, and its busiest minute is three times as busy as the average one. *Answer:* about 1 a second (0.8 to 2).
- **Diagram:** adds the tablet in the restaurant's kitchen.
- **Notes:** N4

### 1.3 Sixteen times the first month

A year later there are 1,600 orders a day, sixteen times as many as at the start, and the growth has been steady. The last redesign took one weekend. The next one, says the team, would take three months.

- **Ladder:** 1, steps 3–5
- **Exercise (fork):** How much room should the new design for taking orders have: for today, for about ten times today, or for every country we may ever open in? *Answer:* about ten times. *Reason:* the growth is measured, and doing it again is slow.
- **Diagram:** adds a second copy of the application, on the same machine.
- **Notes:** N6, N8
- **Beside the table:** step 4's contract for 50 times the orders is a what-if. The company gets there in year 3, by itself.

### 1.4 Cold soup in Kadriorg

Couriers choose their own way, and the soup arrives cold. Three proposals lie on the table: write a route planner, pay a company that offers one, or install a free one on our own server. We need routes, and the six of us are busy.

- **Ladder:** 2, steps 1–2
- **Exercise (fork):** Which of the three, for now? *Answer:* pay for the one on offer. *Reason:* it is needed, but it is not what customers choose us for.
- **Diagram:** adds the couriers, who find their own way.
- **Notes:** N10

### 1.5 The invoice for routes

The route planner costs 0.2 cents for each order, and the invoice grows every month. Someone says: “We could run this ourselves for nothing.”

- **Ladder:** 2, steps 3–5
- **Exercise (estimate):** Looking after our own planner would take one person, about €6,000 a month. From how many orders a day does the invoice cost more than that? *Answer:* about 100,000 (80,000 to 120,000).
- **Diagram:** adds the rented route planner, outside the company's own boxes, with its price on the arrow.
- **Notes:** N7, N11
- **Beside the table:** steps 3–5 look years ahead. 100,000 orders a day come in year 4, not in year 1.

### 1.6 Something with mushrooms

People type “mushroom” into the search box and find what they want, though the best dish is not always on top. The database looks through all 24,000 dishes in 20 milliseconds. A proposal asks for a search engine of its own, because “everyone has one”.

- **Ladder:** 79, steps 1–4
- **Exercise (fork):** Do we leave the search where it is, put a search engine beside the database, or move all the dishes into one? *Answer:* leave it where it is. *Reason:* the test shows that it is fast enough, and a second system needs care for years.
- **Diagram:** adds the search, with its arrow to the database.
- **Notes:** N9
- **Beside the table:** a million dishes (step 2) come in year 6, and step 3 later still.

### 1.7 The page nobody missed

The page with sales figures broke on Friday evening, and nobody in the office noticed until Monday. Now restaurants want to use it too, and someone writes “99.9%” into the plan.

- **Ladder:** 34, steps 1–2
- **Exercise (estimate):** How many minutes in three months may a page be down if it promises 99.9%? *Answer:* about 130 (120 to 140).
- **Diagram:** adds the page with sales figures, and the people in the office.
- **Notes:** N3

### 1.8 Four nines on paper

Restaurants now take their orders on that page, and the new plan promises 99.99%. On the drawing the page needs the application, the database and a partner's payment system.

- **Ladder:** 34, steps 3–4
- **Exercise (flaw):** Tap the box that makes the promise impossible, however well we work. *Answer:* the partner's payment system.
- **Diagram:** adds the partner's payment system, which the page waits for. Every part now shows how much of the time it works: the application 99.995%, the database 99.995%, the partner 99.9%.
- **Notes:** N5

### AI sessions of unit 1

- After 1.4, **challenge drill**, three pitches on decision 1: gift cards, from the first day in every currency of Europe; a booking calendar for houseboats, too small before it is finished; and dentists’ appointments, with room for ten times today and a signed contract for more.
- After 1.8, **boss fight**: *The plan for Tartu*. Hidden flaws: it is built for a load that nobody has measured (1), it replaces the rented route planner with our own, with nobody to look after it (2), and it promises more than the partner it depends on (34).

## Unit 2: APIs

**When:** year 2, all of Estonia.
**Diagram:** *Who talks to us*. It starts with the phone app, the application and the database.

### 2.1 Twelve pizzerias

A pizza chain with twelve places wants its tills to read and place orders with us. The tills come from an old supplier, and the chain's two programmers ask how to talk to us.

- **Ladder:** 3, steps 1–2
- **Exercise (fork):** Which style of API do we offer them: REST, gRPC or GraphQL? *Answer:* REST. *Reason:* people outside, with tools we don't choose, can call it with what they already have.
- **Diagram:** adds the pizza chain's till, outside.
- **Notes:** N12

### 2.2 Eight screens

We now have eight screens, from the phone app to the couriers' app, and each wants its own mix of data. In Võru the phone app's first screen is slow: it asks for six things, one after another, and opens a new connection for each.

- **Ladder:** 3, steps 3–4
- **Exercise (estimate):** A trip there and back takes 100 ms. Opening a connection takes two trips, and each question one more. How long does the customer in Võru wait? *Answer:* about 1.8 seconds (1.6 to 2).
- **Diagram:** adds the website, the couriers' app and the kitchen screen.
- **Notes:** N15, N16

### 2.3 Two changes for Monday

On Monday two things change in the order API: an order can carry a note for the courier, and the price will include tax. Our app, old or new, shows the price as it comes. The website and the kitchen screen do too. A till adds the tax to it and prints the bill.

- **Ladder:** 4, steps 1–2
- **Exercise (flaw):** Tap the part that will go on working on Monday, with wrong numbers and without a word. *Answer:* the pizza chain's till.
- **Diagram:** adds the version of our phone app that people have not updated.
- **Notes:** N13

### 2.4 A request from the courier team

One list of our application has a single reader: the program that hands orders to couriers. The same two people look after both programs, and they want to turn the list's format round completely.

- **Ladder:** 4, steps 3–4
- **Exercise (fork):** Do we only add to the old format, offer a second version beside it, or change both at once? *Answer:* change both at once. *Reason:* every caller is ours, and all of them can move at once.
- **Diagram:** adds the program that hands orders to couriers.
- **Notes:** none

### 2.5 Anything new? Anything new?

The pizza chain's tills ask us every five seconds, day and night, whether there is a new order. The chain has twelve tills and about 300 orders a day.

- **Ladder:** 5, steps 1–4
- **Exercise (estimate):** How many times a day do the twelve tills ask? *Answer:* about 200,000 (190,000 to 220,000), for 300 orders.
- **Diagram:** adds the server the chain has just bought.
- **Notes:** none

### 2.6 The order that was there twice

In a busy kitchen someone reads down the list of today's orders and turns the page, and the last order is there again. New orders arrive all the time, at the top.

- **Ladder:** 91, steps 1–4
- **Exercise (fork):** How should the list move on: to page 2, to what comes after the last order shown, or as one file with everything? *Answer:* to what comes after the last order shown. *Reason:* new orders push the pages along while people read.
- **Diagram:** adds the restaurants' back office, and the calls we now make to the chain's server.
- **Notes:** N14
- **Beside the table:** step 2 gives one chain two million orders. By the end of year 2 the whole company has taken about that many.

### AI sessions of unit 2

- After 2.4, **your design**: sketch how any restaurant's till can read and place orders with us, and survive our changes for five years. Decisions 3 and 4.
- After 2.6, **boss fight**: *The partner programme*. Hidden flaws: a field quietly gets a new meaning (4), every partner asks every second (5), and the nightly copy of all orders is read page by page (91).

## Unit 3: Traffic and caching

**When:** year 3. Riga and Vilnius open, and lunch becomes a rush.
**Diagram:** *One lunch, many servers*. It starts with the phones, the balancer, three of the servers and the database.

### 3.1 Three tired servers

The application runs on fifteen servers. Two small programs of ours, one for the couriers and one for messages to customers, call it all day over a few connections that they never close. Three servers sweat, and twelve have hardly anything to do.

- **Ladder:** 9, steps 1–2
- **Exercise (fork):** What should the balancer share out: new connections, single requests in turn, or everything about one restaurant to one server? *Answer:* single requests in turn. *Reason:* a few connections that stay open all day carry all of the calls.
- **Diagram:** adds the two small programs, with their arrows to the balancer. They leave again after 3.2, to make room.
- **Notes:** none

### 3.2 Healthy or not?

Some requests now take fifty times as long as others, and one broken server answers fastest of all. We argue about who decides that a server is well.

- **Ladder:** 9, steps 3–5
- **Exercise (outage):** Facebook, October 2021. Suddenly nobody in the world can find the company's addresses. Its machines are still running, but many of its own tools don't work either. What happened? *Answer:* a maintenance command cut the links between the data centres, and the name servers, which could no longer reach them, judged themselves ill and took themselves off the internet. *Postmortem:* [Facebook, 2021](https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/).
- **Diagram:** adds the check on each server, for this episode only.
- **Notes:** N18, N19

### 3.3 Slow at three in the morning

The page that lists Tallinn's restaurants takes three seconds. It takes three seconds at three in the morning too, when nobody else is there.

- **Ladder:** 6, steps 1–3
- **Exercise (fork):** What helps first: an index in the database, keeping the finished page for a while, or a second copy of the database? *Answer:* an index. *Reason:* one visitor alone is slow, so the crowd is not the cause.
- **Diagram:** adds the page that lists a city's restaurants.
- **Notes:** none

### 3.4 How fast is this kitchen?

The page now shows how long each restaurant needed on average this month. To show one city it adds up 300,000 deliveries, and people open it a hundred times a second.

- **Ladder:** 6, steps 4–6
- **Exercise (estimate):** How many rows does the database read each second, for this number alone? *Answer:* about 30 million (25 to 35 million).
- **Diagram:** adds the average time to the page, with its arrow from the deliveries.
- **Notes:** N17

### 3.5 Photos, baskets and forty zones

Each of our fifteen servers keeps three things to itself: all the photos of dishes, the baskets that customers have begun there, and the list of our 40 delivery zones. A customer's next tap may reach any server.

- **Ladder:** 7, steps 1–4
- **Exercise (flaw):** Tap the one of the three that will go wrong for somebody today. *Answer:* the baskets: the next server has never seen this one.
- **Diagram:** adds the photos, the baskets and the zones, drawn for one of the servers.
- **Notes:** none

### 3.6 The soup that was gone

Menus are kept ready for five minutes. At 11:58 a restaurant in Riga crosses out its soup, and until 12:03 people go on ordering it. Every change to a menu goes through our own back office.

- **Ladder:** 8, steps 1–2
- **Exercise (fork):** The restaurant wants the soup gone at once. Do we keep menus for a shorter time, give each menu a new name, or take away the copy at the moment of the change? *Answer:* take away the copy at the moment of the change. *Reason:* we see every change, so nobody has to guess when.
- **Diagram:** the fifteen servers become one box. Adds the menus and baskets that all servers use, the photos near people, and the back office.
- **Notes:** none

### 3.7 Twelve o'clock

The pizza chain's offer starts at 12:00, and a hundred thousand phones buzz. Two minutes later the database stops answering. Nobody has released anything today.

- **Ladder:** 8, steps 3–5
- **Exercise (outage):** Slack, February 2022. In the morning many people can't open the app, and one part of the database gets far more questions than usual. A routine upgrade of a small helper program is going on. What happened? *Answer:* the upgrade kept replacing cache servers with empty ones, and each missing answer became a question to every part of the database. *Postmortem:* [Slack, 2022](https://slack.engineering/slacks-incident-on-2-22-22/).
- **Diagram:** adds the pizza chain's menu, with the crowd in front of it.
- **Notes:** none

### AI sessions of unit 3

- After 3.4, **teach-back**: explain in two minutes how you choose a cure for a slow page. Decision 6.
- After 3.7, **boss fight**: *The new front page*. Hidden flaws: photos may stay on phones for a year, but a changed one keeps its name (7, 8), the check on each server also asks the database, so one slow minute takes out every server (N18), and everything about one chain goes to one server (9).

## Unit 4: Storing data

**When:** year 4. Helsinki opens.
**Diagram:** *What we store*. It starts with the application and the main database, with orders, dishes and accounts in it.

### 4.1 Everything in one place?

All our data lies in one database. A proposal for the orders says: “An order is one thing, so keep it as one document.” Today an order points to a customer, to dishes and to a payment, and all of them change in one step.

- **Ladder:** 10, steps 1–3
- **Exercise (fork):** Where do the orders belong: in the relational database, in a document store, or in a store that is read by one key? *Answer:* they stay in the relational database. *Reason:* they point to other records and must change together with them.
- **Diagram:** adds couriers' positions and menus, next to the orders.
- **Notes:** N22
- **Beside the table:** tens of thousands of positions a second (step 2) come in year 6. Many millions of menus from all over the world (step 3) never do: the company ends with about 41,000 restaurants.

### 4.2 Fourteen new friends

Fourteen new customers all use their voucher for a first order. They share three cards and two addresses. Twice a month one person looks for such groups, and it takes a slow evening.

- **Ladder:** 10, steps 4–6
- **Exercise (fork):** For this evening's work, do we add a graph database, add a search engine, or write a better question for the database we have? *Answer:* a better question for the database we have. *Reason:* it is asked twice a month, and a new kind of store needs care every day.
- **Diagram:** adds the cards and the addresses, two more stores.
- **Notes:** N20, N21

### 4.3 Four hundred thousand dishes

The page of a small café in Turku has eleven dishes. To find them, the database reads the whole table: 400,000 dishes, about 200 bytes each.

- **Ladder:** 11, steps 1–3
- **Exercise (estimate):** The disk reads 1 GB a second. How many such pages a second can it serve at most? *Answer:* about 12 (10 to 14), since each page reads 80 MB.
- **Diagram:** adds the café's page, with its arrow to the dishes.
- **Notes:** none
- **Beside the table:** ten million dishes (step 2) are more than the company ever has: about 3.3 million at the end.

### 4.4 Waiting for a yes

Every new dish waits until somebody has looked at it. All day two people open the list of waiting dishes: about 400 of the 400,000. The list is slow, and many other things are written to this table.

- **Ladder:** 11, steps 4–5
- **Exercise (fork):** What do we give this list: an index of the waiting dishes only, an index over the state of all dishes, or nothing? *Answer:* an index of the waiting dishes only. *Reason:* the question is always the same and concerns one dish in a thousand.
- **Diagram:** adds the list of waiting dishes.
- **Notes:** none
- **Beside the table:** stock counts that change thousands of times a second (step 4) are more than the company reaches: about a thousand, in year 9.

### 4.5 A receipt from last Tuesday

On Tuesday somebody paid for a dinner, and the receipt is in the app. It looks everything up at the moment it is opened: the restaurant's name, the photo of the dish, its price. “Nothing is stored twice,” says the team, and is proud of it.

- **Ladder:** 42, steps 1–4
- **Exercise (flaw):** Tap the arrow that will one day bring us a customer who is angry, and right. *Answer:* the arrow from the receipt to the dish's price of today.
- **Diagram:** adds the receipt, with its arrows to the order, the restaurant's name, the photo and the price.
- **Notes:** none

### 4.6 A dot every second

Customers like to watch the courier's dot move, so every courier's phone sends its position each second. On average 2,000 couriers ride at any time, twelve hours a day, and one position takes 50 bytes.

- **Ladder:** 41, steps 1–4
- **Exercise (estimate):** How many gigabytes of positions come in on one day? *Answer:* about 4 (3.5 to 5).
- **Diagram:** adds the courier's phone, with its arrow to the positions.
- **Notes:** N24
- **Beside the table:** 150,000 couriers (steps 2 and 3) come at the end of year 10. Now there are 5,000 at the peak.

### 4.7 Margherita for ninety cents

For three hours on Friday, a pizzeria in Tampere sold its margherita for €0.90. The owner asks who changed the price, and when. The database can only say what the price is now.

- **Ladder:** 12, steps 1–4
- **Exercise (fork):** What do we keep from now on: the price as it is, the price and a list of its changes, or only the changes, from which the price is worked out? *Answer:* the price and a list of its changes. *Reason:* people ask who and when, and nobody needs to work out the past again.
- **Diagram:** adds the prices, with the restaurant's staff who change them.
- **Notes:** none

### 4.8 Report number 1042

When a bag is damaged, the courier writes a report, and the database gives it the next number. In a car park under Helsinki there is no signal, so there is no number and no report.

- **Ladder:** 90, steps 1–2
- **Exercise (outage):** Basecamp, November 2018. In the morning everything turns read-only: for hours people can look at their work, but nobody can save anything new. What happened? *Answer:* a table's ids had reached the largest number that their column can hold. *Postmortem:* [Basecamp, 2018](https://signalvnoise.com/svn3/postmortem-on-the-read-only-outage-of-basecamp-on-november-9th-2018/).
- **Diagram:** adds the courier's report and its photo, each in its store.
- **Notes:** N23

### 4.9 What the bag says

From now on the id of the report is printed on the damaged bag, and the bag stands in the hallway where the neighbours read it. They need not know at what minute their neighbour's dinner fell down the stairs.

- **Ladder:** 90, steps 3–5
- **Exercise (fork):** Which kind of id goes on the bag: the next number, one that carries the time, or a random one? *Answer:* a random one. *Reason:* strangers read it, and it must not tell them when.
- **Diagram:** adds the printed bag.
- **Notes:** none

### AI sessions of unit 4

- After 4.5, **your design**: sketch how we store vouchers: what is kept, what is copied, and which questions must be fast. Decisions 10, 11 and 42.
- After 4.9, **boss fight**: *The new menu platform*. Hidden flaws: dishes and their stock move to separate stores, though they must change together (10), every column gets an index in a table that changes all day (11), and old receipts read the new menus (42).

## Unit 5: Services and messages

**When:** the first half of year 5. Four teams share one program.
**Diagram:** *After the order*. It starts with the phone app, the order part, the kitchen part and the orders database.

### 5.1 The new prize wheel

When someone orders, the order part calls the kitchen, the couriers, the messages and the loyalty points, one after another, and waits for each. On Saturday one team stopped its part for an hour, to add a wheel that people can spin for prizes. For that hour nobody could order.

- **Ladder:** 13, steps 1–2
- **Exercise (flaw):** Tap the arrow that turned a new wheel into missing dinners. *Answer:* the arrow from the order part to the loyalty points, which waits for an answer.
- **Diagram:** adds the couriers, the messages and the loyalty points, each with an arrow that waits.
- **Notes:** none

### 5.2 Saved, but never heard

About once in 50,000 orders, a customer has paid, the order is in our database, and nobody cooks it. Each time, the order part was restarted just after it had saved the order.

- **Ladder:** 13, steps 3–5
- **Exercise (fork):** What do we change: try the announcement three times, save it together with the order and send it on from there, or announce the order first and save it afterwards? *Answer:* save it together with the order. *Reason:* then either both are there, or neither is.
- **Diagram:** adds the queue between the order part and the others.
- **Notes:** N25, N26

### 5.3 Four teams, one program

Four teams now work in one program and release it together every evening, without trouble. But the team for payments changed a line, and the menus of Vilnius disappeared. Everybody uses everybody's tables.

- **Ladder:** 14, steps 1–2
- **Exercise (fork):** Do we leave it as it is, draw borders inside the program that a tool checks, or cut it into services? *Answer:* borders inside the program. *Reason:* releasing together works; it is the parts that have grown into each other.
- **Diagram:** redraws the program as four parts, each with arrows to all the tables.
- **Notes:** none

### 5.4 Waiting for Thursday

There are six teams now, and one release a week. If one team's part is not ready, the release waits for everyone. Each part is ready on time nine weeks out of ten.

- **Ladder:** 14, steps 3–4
- **Exercise (estimate):** In how many weeks out of a hundred does the release go out on time? *Answer:* about 53 (50 to 57).
- **Diagram:** adds the weekly release that all parts pass through.
- **Notes:** N29, N30

### 5.5 The empty kitchen screen

At 17:40 every kitchen screen in Finland goes blank. That afternoon another of our teams had renamed one field in the messages about orders. We write all these messages ourselves, and we keep them for a year.

- **Ladder:** 15, steps 1–4
- **Exercise (fork):** What stops the next blank screen: a rule in the handbook that everyone signs, a description in the code that every build is checked against, or a separate system that every message must pass? *Answer:* a description in the code. *Reason:* all the writers are ours, so the check can stop the mistake before it is released.
- **Diagram:** adds the message with its fields, between the order service and the kitchen screen.
- **Notes:** none

### 5.6 Thirty rules for a pay slip

We are replacing the old program, and today's question is the part that works out couriers' pay: thirty rules, some of which only the old code knows. A wrong sum costs a courier the rent, and working out a sum pays nobody yet.

- **Ladder:** 39, steps 1–3
- **Exercise (fork):** How does the new part take over: by working beside the old one until the sums agree, on one Sunday, or one city after another? *Answer:* beside the old one until they agree. *Reason:* the old sums are right, and working them out twice does no harm.
- **Diagram:** adds the gateway, the old program and the pay slips it makes.
- **Notes:** N27

### 5.7 Then came the cards

The next plan is for the part that charges cards. Before we write it, we read about a bank that moved house.

- **Ladder:** 39, steps 4–5
- **Exercise (outage):** TSB bank, April 2018. The bank moves its customers to a new system. At once many of them can't use their accounts, in branches, by phone or online, and some are troubled until December. What went wrong? *Answer:* the data had moved well, but the new system failed as soon as it was used, and the risks of the move had not been controlled. *Postmortem:* [TSB, by its regulator, 2022](https://www.fca.org.uk/news/press-releases/tsb-fined-48m-operational-resilience-failings).
- **Diagram:** adds the part that charges cards, and the card provider outside.
- **Notes:** N28

### AI sessions of unit 5

- After 5.4, **field mission**: at work, ask of one design “who waits here for whose answer, and what if none comes?”, and bring back what you heard. Decision 13.
- After 5.7, **boss fight**: *Loyalty becomes a service*. Hidden flaws: every order waits for the points again (13), two services write to the same tables (14), and the card charges are run twice to compare them (39).
