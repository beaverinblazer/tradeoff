# Story, units 10–14

How to read this, and the company's numbers over time: [README](README.md).

## Unit 10: Apps and real time

**When:** the second half of year 7. Berlin opens, and the couriers get a better app.
**Diagram:** *In the hand*. It starts with a customer's phone, a courier's phone and our servers.

### 10.1 Seventy megabytes for a pizza

Someone in Berlin searches for “pizza near me” and taps on our result. A window asks them to install an app of seventy megabytes before they may see the menu. Two out of three go back to the search.

- **Ladder:** 53, steps 1–4
- **Exercise (fork):** What should that tap open: the installed app, a finished page from our server, or an app that runs in the browser? *Answer:* a finished page from our server. *Reason:* they came to read one menu, and the first second decides.
- **Diagram:** adds the search result, with its arrow to our page.
- **Notes:** N60, N64

### 10.2 A cellar in Prague

A courier hands over a dinner in a cellar kitchen and has to confirm it. There is no signal, the button turns grey, and the next dinner gets cold in the bag.

- **Ladder:** 54, steps 1–4
- **Exercise (fork):** What should the button do down there: wait for a signal, show the saved order but change nothing, or take the confirmation and pass it on later? *Answer:* take it and pass it on later. *Reason:* the dinner has been handed over, whatever the server thinks of it.
- **Diagram:** adds what the courier's phone keeps for itself.
- **Notes:** N63

### 10.3 A hundred changes a second

It is match night. A counter on the office wall shows how many free pizzas are left, and thirty people watch it. When the match begins, it changes 100 times a second. “Tomorrow we put it into the app,” says somebody, “for a million people.”

- **Ladder:** 55, steps 1–2
- **Exercise (estimate):** If each change goes to each watcher, how many messages a second would we send tomorrow? *Answer:* about 100 million (80 to 120 million).
- **Diagram:** adds the counter, with the thirty screens.
- **Notes:** N61

### 10.4 A million fans

Tomorrow has come. A million people want to see how many free pizzas are left, everyone sees the same number, and nobody minds if it is five seconds old.

- **Ladder:** 55, steps 3–4
- **Exercise (fork):** How does the number reach them: the phones fetch one common copy every few seconds, we send each phone a summary once a second, or we send every change to every phone? *Answer:* the phones fetch one common copy. *Reason:* the number is the same for all, and a little age does no harm.
- **Diagram:** replaces the thirty screens with a million phones.
- **Notes:** N65

### 10.5 Forty minutes with a chef

A well-known chef cooks for our app, and the film lasts forty minutes. People watch it on the tram home, and at every tunnel the picture stops. At home on a large screen it looks poor.

- **Ladder:** 56, steps 1–4
- **Exercise (fork):** How do we offer the film: as one file in the best quality, as one file in a middling quality, or in short pieces of several qualities? *Answer:* in short pieces of several qualities. *Reason:* the connection changes on the way, and then the next piece can change too.
- **Diagram:** adds the film, in the file storage, and the viewer on the tram.
- **Notes:** none

### 10.6 Every dish has a face

We asked restaurants for large photos of all their dishes, and thousands of them started on the same Monday. Placing an order became slow. The photos are not looked at before they are stored; that happens later.

- **Ladder:** 94, steps 1–4
- **Exercise (flaw):** Tap the part that does work it could leave to others. *Answer:* our application servers, which every photo passes on its way to the file storage.
- **Diagram:** adds the restaurants with their photos, whose arrow goes through our servers to the file storage.
- **Notes:** N62

### AI sessions of unit 10

- After 10.3, **your design**: sketch a courier's working day in the app, from the first order to the last, with two hours in bad reception. Decisions 53 and 54.
- After 10.6, **boss fight**: *Cook with us, live*. Hidden flaws: 20,000 people who only watch, each over a two-way connection (56), a counter of hearts that sends every tap to every viewer (55), and a two-gigabyte film sent in one piece over a phone connection (94).

## Unit 11: Search, feeds and places

**When:** the first half of year 8. Two million orders a day, 80,000 couriers at the peak.
**Diagram:** *What shall we eat?* It starts with the customer, the search box and the search index over the menus.

### 11.1 Something warm without milk

A customer in Košice types “something warm without milk” and gets warm milk with honey. A soup two streets away would have been perfect. Liis has written down 500 such wishes with the right dish: two in three share no word with it, and a language model got along well with our menus.

- **Ladder:** 57, steps 1–2
- **Exercise (fork):** What should this box compare: the words, what the words mean, or how often a dish is ordered? *Answer:* what the words mean. *Reason:* people describe a wish, and the menu calls it something else.
- **Diagram:** adds the three languages in which people ask.
- **Notes:** N66, N70

### 11.2 Dish 214

Regulars type “214”, the number of their favourite noodles. Since the last change they get 208 and 241 first, which the search finds “similar”. Wishes in whole sentences work better than ever. About a third of all searches are a number or a name.

- **Ladder:** 57, steps 3–4
- **Exercise (fork):** Do we go back to comparing words, ask in both ways and join the two lists, or train the model on our own menus? *Answer:* ask in both ways and join the lists. *Reason:* the same box gets exact numbers and vague wishes, and each way fails at one of them.
- **Diagram:** adds the index of meanings, beside the search box.
- **Notes:** N68

### 11.3 Around the corner

The app shows the restaurants nearest to you. In year 1 it measured the distance to all 300 and sorted them. The code is still the same, but now there are 30,000 restaurants, and 2,000 people ask each second.

- **Ladder:** 58, steps 1–2
- **Exercise (estimate):** One processor core works out 5 million distances a second. How many cores do nothing else? *Answer:* 12 (11 to 13), for 60 million distances a second.
- **Diagram:** adds the customers' start page and the 30,000 restaurants it measures.
- **Notes:** none

### 11.4 Eighty thousand dots

When an order is ready, we look for the couriers nearby. At the peak there are 80,000 of them, and each one's position is new every second. An index for places, tried on them, was busy with nothing but itself at 30,000 changes a second. About 4,000 orders wait at any time, and each asks again every second; roughly near is enough.

- **Ladder:** 58, steps 3–4
- **Exercise (fork):** How do we keep the positions: in the same kind of index as the addresses, as a plain list that we measure each time, or under the name of their square on the map? *Answer:* under the name of the square. *Reason:* a new position is then only one cheap write, and rough is good enough to begin with.
- **Diagram:** adds the couriers, the waiting orders and the store of positions.
- **Notes:** N69

### 11.5 Three million followers

Customers can now follow restaurants. If one posts, we write it into each follower's list; the largest has 6,000. Today a burger chain joins, with the three million people who have its club card, and wants to post its first dish at noon. We can write 50,000 entries a second into people's lists.

- **Ladder:** 40, steps 1–4
- **Exercise (estimate):** If the dish were written into the list of every follower, how long would it take until the last one has it? *Answer:* about 60 seconds (55 to 65).
- **Diagram:** adds the restaurants that post, and the people who follow them.
- **Notes:** none

### 11.6 Why am I at the bottom?

A restaurant in Kraków asks why it is on page four. The list is sorted by distance alone. Customers ask about the list too, and in every city the same: how far, how quick, how long still open. In Kraków somebody is waiting for our answer. What people tap has been saved for a year, but the two people for the start page have no time left over.

- **Ladder:** 59, steps 1–4
- **Exercise (fork):** What should sort the list: distance alone, a score with weights we choose, or a model that learns from what people tap? *Answer:* a score with weights we choose. *Reason:* we know what matters, and we can explain it.
- **Diagram:** adds the step that puts the results in order, the saved taps, and the chain's dishes in one place.
- **Notes:** N67

### AI sessions of unit 11

- After 11.3, **field mission**: at work, ask of one search box “what does it do for someone who types something we didn't think of?”, and bring back what you heard. Decision 57.
- After 11.6, **boss fight**: *Discover*. Hidden flaws: a trained model for a city that opened yesterday (59), every post of a huge chain written to every follower (40), and a search by meaning alone in the box where people type dish numbers (57).

## Unit 12: Copies of the data

**When:** the second half of year 8. Johannesburg opens, far from everything else, with a region of its own.
**Diagram:** *North and south*. It starts with the northern region, the southern region, and a database in each.

### 12.1 Far away

Every write from Johannesburg still goes to the database in the north and back, and that takes 180 milliseconds. Placing an order makes five writes, one after another.

- **Ladder:** 16, steps 1–2
- **Exercise (estimate):** How long does a customer in Johannesburg wait for these five writes? *Answer:* about 0.9 seconds (0.8 to 1).
- **Diagram:** adds the arrow for writes, from south to north.
- **Notes:** N78

### 12.2 One voucher, two dinners

A voucher is good for one dinner. Someone used the same one in the north and in the south within a second, and both regions said yes. Each of them had a list of vouchers of its own.

- **Ladder:** 16, steps 3–4
- **Exercise (fork):** Who may cross out a voucher: one place for all of them, both regions, or any copy that is awake? *Answer:* one place for all of them. *Reason:* only one place can see that it was used already.
- **Diagram:** adds the two lists of vouchers.
- **Notes:** N72

### 12.3 Eleven dinners

At 22:00 the machine with the northern orders burned out. Its copy in the next building took over, but it was a second behind: eleven people had paid for dinners that nobody knew about. The next building is one millisecond away.

- **Ladder:** 17, steps 1–4
- **Exercise (fork):** What do we change: make a full copy every hour, keep one more copy in the south, or wait for the next building before we say “paid”? *Answer:* wait for the next building. *Reason:* whatever we have confirmed must exist in two places.
- **Diagram:** adds the copy in the next building.
- **Notes:** N71, N79

### 12.4 Where is my order?

A customer pays, opens “My orders”, and the new order isn't there. Three seconds later it is. Some people have ordered a second time in those three seconds. The page reads from a copy that is a little behind.

- **Ladder:** 18, steps 1–2
- **Exercise (fork):** What do we promise this page: anything a copy has, at least what this customer has just done, or the very latest of everything? *Answer:* at least what this customer has just done. *Reason:* nobody misses other people's orders, only their own.
- **Diagram:** adds the page “My orders”, with its arrow from the copy.
- **Notes:** N77

### 12.5 Some seconds behind

The kitchen's screen shows four things from a copy that is some seconds behind: the photo of the dish, its ratings, the portions left and the customer's note. The order itself checks the portions once more.

- **Ladder:** 18, steps 3–4
- **Exercise (flaw):** Tap the arrow that has to change. *Answer:* the arrow from the copy to the customer's note. It may say “no nuts” since ten seconds ago, and the cook doesn't ask again.
- **Diagram:** adds the kitchen's screen, with an arrow from the copy to each of the four.
- **Notes:** N76

### 12.6 A basket for the family

A family fills one basket on two phones. On the train both phones lose the signal for a while. One adds a curry, the other a cake, and afterwards only the cake is there.

- **Ladder:** 28, steps 1–3
- **Exercise (fork):** What should happen when the two phones are back: both baskets are joined by a rule, the later basket wins, or the family is asked? *Answer:* both are joined by a rule. *Reason:* two people added two things, and neither wanted to take the other's away.
- **Diagram:** adds the two phones and their basket.
- **Notes:** N73

### 12.7 The position that jumped back

A courier's dot jumps back across the river and forward again. Only the courier's phone writes the position, and every position carries the phone's own time.

- **Ladder:** 28, steps 4–5
- **Exercise (outage):** Cloudflare, New Year's night 2017. Exactly at midnight, on a few machines around the world, some lookups of names begin to fail. The program stops with an error about a number below zero. What happened? *Answer:* an extra second was put into the clocks that night, and the program took for granted that a clock never goes back. *Postmortem:* [Cloudflare, 2017](https://blog.cloudflare.com/how-and-why-the-leap-second-affected-cloudflare-dns/).
- **Diagram:** adds the courier's phone, with its arrow to the position.
- **Notes:** N74, N83

### 12.8 Forty-three seconds

At 04:00 the leader of the northern orders stops answering. So does its copy in the next building: a digger has cut the cable to both. The copy that is left is in the south, some seconds behind. The person on duty has a finger over the button.

- **Ladder:** 30, steps 1–2
- **Exercise (outage):** GitHub, October 2018. The link between two sites is cut for 43 seconds. After that, for more than 24 hours, people see old data and pages that don't fit together. What happened in those 43 seconds? *Answer:* a program made the far copy the new leader, though it did not yet have the last writes, and then both sides had something that the other did not. *Postmortem:* [GitHub, 2018](https://blog.github.com/news-insights/company-news/oct21-post-incident-analysis/).
- **Diagram:** adds the copy in the south, the switch and the person on duty.
- **Notes:** N75, N82

### 12.9 A minute at most

The north now has three copies of the orders in three buildings, all of them up to date. Orders may stop for a minute at most. Last time, it took the person on duty eleven minutes to wake up, look and decide.

- **Ladder:** 30, steps 3–4
- **Exercise (fork):** Who should decide that the leader is dead: the person on duty, with a louder phone; a program on a machine of its own; or the three machines, by a vote? *Answer:* the three machines, by a vote. *Reason:* a minute is too short for a person, and a single program can be the one that is cut off.
- **Diagram:** adds the three buildings, with a copy in each.
- **Notes:** N80, N81

### AI sessions of unit 12

- After 12.5, **your design**: sketch the couriers' shift plan for north and south: who may change what, and what each side sees when the link is cut. Decisions 16 and 18.
- After 12.9, **boss fight**: *One account, everywhere*. Hidden flaws: both regions change the balance of gift cards (16), an order is confirmed before any copy has it (17), and a program may switch between regions although the far copy is behind (30).
- Then **mock review 2**, see the [README](README.md#ai-sessions).

## Unit 13: Splitting the data

**When:** the first half of year 9. 2.8 million orders a day, and a new business: software for other restaurants.
**Diagram:** *Too much for one*. It starts with the southern region's database, with everything in it.

### 13.1 The south grows up

Like Tallinn long ago, the south began with one database for everything. It has grown fast, and its machine is nearly full of writes.

- **Ladder:** 19, steps 1–2
- **Exercise (fork):** What do we do in the south: buy the next larger machine, move the positions out, or cut all tables into pieces? *Answer:* move the positions out. *Reason:* most of the writes go with them, and no page reads them together with anything else.
- **Diagram:** adds the tables inside the one database, each with its writes a second: the couriers' positions 12,000, the orders 1,500, the accounts 300. The pages have arrows to the tables they read: the map to the positions, “My orders” to the orders and the accounts.
- **Notes:** none

### 13.2 The largest machine there is

In the north the orders alone cause 14,000 writes a second at lunch. The largest machine we can sensibly buy takes 20,000. Orders grow by 60% a year.

- **Ladder:** 19, steps 3–4
- **Exercise (estimate):** In how many months will that machine be full? *Answer:* about 9 (7 to 11).
- **Diagram:** adds the northern database, with the orders in it.
- **Notes:** N84
- **Beside the table:** in step 4 new orders level off. In the story they go on growing.

### 13.3 Which drawer?

The northern orders will be spread over sixteen machines. The pages that read most are the kitchen's screen, the back office and the monthly bill. No restaurant has even one order in a thousand.

- **Ladder:** 20, step 1
- **Exercise (fork):** What decides on which machine an order lies: its day, its customer, its restaurant, or its own number? *Answer:* its restaurant. *Reason:* all three pages ask about one restaurant, so nearly every question goes to one machine.
- **Diagram:** adds four of the sixteen machines, and the restaurant's screen.
- **Notes:** N86

### 13.4 A fifth of everything

The pizza chain has bought two others and runs all its places under one account. For our split it is one customer. It now makes a fifth of all orders, and one of our sixteen machines is glowing. Each of them takes 2,000 writes a second. They are all alike, so that any spare can take the place of any other.

- **Ladder:** 20, steps 2–5
- **Exercise (fork):** What do we do with this one customer: split its orders once more, by place; give it a machine of its own, like the others; or spread everybody's orders by chance? *Answer:* split its orders once more. *Reason:* a fifth of 14,000 writes a second is more than one machine takes, and the other customers are fine as they are.
- **Diagram:** adds the pizza chain, all of whose arrows end at one machine.
- **Notes:** N85

### 13.5 Two thousand cafés

We now sell our ordering software to others. The first customers are two thousand small cafés, each with a few orders a day, and each pays €9 a month.

- **Ladder:** 60, steps 1–2
- **Exercise (fork):** Where does their data live: together in the same tables, in a database for each café, or in a full copy of the system for each? *Answer:* together in the same tables. *Reason:* at €9 a month, a database of its own for each café would cost more than it brings. Experts split over where the limit lies.
- **Diagram:** adds the cafés' ordering software, with three cafés.
- **Notes:** none

### 13.6 How long until we are back?

Eighty restaurant groups have joined. One of them asks before it signs: “If you lose everything of ours, and only ours, how long until we have it back?” We look for somebody who had to find out.

- **Ladder:** 60, steps 3–4
- **Exercise (outage):** Atlassian, April 2022. Within half an hour, 775 customers lose access to everything they have with the company. It takes up to two weeks until the last ones have their data back. What happened? *Answer:* a script that should have removed one small app got the numbers of whole customers, and removed those. Bringing back some customers out of shared stores was slow work by hand. *Postmortem:* [Atlassian, 2022](https://www.atlassian.com/blog/how-we-build/post-incident-review-april-2022-outage).
- **Diagram:** adds the restaurant groups, each with a database.
- **Notes:** none
- **Beside the table:** three thousand groups (step 3) are a what-if. In the story there are eighty.

### AI sessions of unit 13

- After 13.4, **challenge drill**, the first of three pitches: “We split all accounts by the first letter of the customer's email.” Decision 20. The other two: a database cut up although only reading fills it (19), and parcels split by their number though every page asks for one shop's list (20).
- After 13.6, **boss fight**: *Software for everyone*. Hidden flaws: a split into sixteen parts for data that fills a tenth of a machine (19), orders split by day, so that today's machine does all the work (20), and one table for all customers, though a contract forbids it (60).

## Unit 14: Surviving, and what it costs

**When:** the second half of year 9. 3.5 million orders a day, 440 in the busiest second.
**Diagram:** *Dinner time*. It starts with the northern region, the southern region and the customers of both.

### 14.1 Dark at 18:40

At 18:40 the whole northern region goes dark, and it stays dark for three hours. Hundreds of thousands of dinners are not ordered. The copy of the northern orders in the south (12.9) and its button are of no use, for no machines are there to work with it. The next morning the question is on the table: what do we want next time? A few minutes without orders would be bearable, and so would losing the last seconds.

- **Ladder:** 35, steps 1–2
- **Exercise (fork):** What do we prepare for ordering: copies from which we build everything anew elsewhere, a second region that is ready and takes over, or two regions that both take orders all the time? *Answer:* a second region that is ready. *Reason:* building anew takes hours, and working in both all the time costs more than a few minutes are worth.
- **Diagram:** adds the northern customers, whose arrows lead nowhere.
- **Notes:** none

### 14.2 Both at once

“With the second region for the north we have three,” says the plan, “and they will never all fail at the same time.” Each can take orders without the other two.

- **Ladder:** 35, steps 3–4
- **Exercise (outage):** Datadog, March 2023. Within the hour the same service fails in five regions, at several cloud providers, on different continents. The regions were built to stand alone. What did they have in common? *Answer:* an automatic update of the operating system, which reached all of them between six and seven in the morning and broke the network between their programs. *Postmortem:* [Datadog, 2023](https://www.datadoghq.com/blog/2023-03-08-multiregion-infrastructure-connectivity-issue/).
- **Diagram:** adds the third region that the plan asks for.
- **Notes:** none

### 14.3 Goal!

A goal falls, and within seconds the orders triple. New servers are asked for at once, and after a minute they are ready. By then the queue has grown, and people have closed the app.

- **Ladder:** 37, steps 1–4
- **Exercise (outage):** Slack, January 2021. It is the first working day of the year. When everyone is back, pages load slowly and then not at all. The system asks for 1,200 more servers, and hardly any of them starts to work. What happened? *Answer:* the network between the systems had not grown with the crowd and lost messages. So requests waited, more servers were called for, and the program that prepares new servers broke down under so many at once. *Postmortem:* [Slack, 2021](https://slack.engineering/slacks-outage-on-january-4th-2021/).
- **Diagram:** adds the servers that take orders, their database, and the part that asks for more servers.
- **Notes:** N87, N88

### 14.4 Forty percent more

The monthly bill for running everything has risen from €650,000 to €910,000 in a year, and there is a meeting about it. Orders went from 2.2 to 3.5 million a day.

- **Ladder:** 63, steps 1–3
- **Exercise (estimate):** How many percent of last year's cost does one order cost now? *Answer:* about 88% (84 to 90): it has become cheaper.
- **Diagram:** adds the bill and its parts: servers €330,000, traffic €300,000, databases €190,000, all the rest €90,000.
- **Notes:** none

### 14.5 A third of the bill

A third of the bill is now traffic. Our region stands in three buildings: inside a building traffic is free, and from one to the next every byte costs.

- **Ladder:** 63, steps 4–5
- **Exercise (flaw):** Tap the arrow that costs us most. *Answer:* the arrow from the servers in one building to the menu store in another.
- **Diagram:** adds the three buildings, and on each arrow its traffic in a month: from the servers to the cache in their own building 40,000 terabytes, to the one menu store 14,000, to the orders 2,000, and from the orders to their copies in the two other buildings 1,000.
- **Notes:** none

### AI sessions of unit 14

- After 14.3, **your design**: sketch the evening of the cup final: what is ready before the first whistle, what grows during the match, and what we switch off if it isn't enough. Decisions 37 and, from unit 7, 27.
- After 14.5, **boss fight**: *Never again*. Hidden flaws: a second region that nobody has ever switched to (35), new servers that are asked for only when the goal has fallen (37), and a three-year contract for machines of which a third are idle at night (63).
