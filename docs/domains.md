# The domains scenarios are set in

Practice scenarios are set in these 12 made-up businesses, so that a decision is learned apart from
the story. None of them is food delivery: a courier bringing an order to a door belongs to the story.
The id in each heading is the one scenarios and `course.json` use.

## Using a domain

- Set a decision's scenarios in the domains listed for it below, five or six, and spread them over all of them.
  Another domain of the twelve will do where the trade-off really arises there.
- **A domain is never the reason.** “It is a clinic, so safety first” teaches nothing. Every domain
  has cases where money decides, where safety decides, and where the simplest thing is enough. The
  deciding facts are in the scenario, and the answer changes when they do.
- The reader may know nothing about the business. Say in the scenario whatever the choice rests on,
  in plain words, and leave out trade terms that the choice doesn't need.
- No real company, product or agency. Say “a ticket seller” or give it a made-up name.
- Laws and rules differ between countries. A scenario states the duty it relies on (“these records
  must be kept for seven years”), and never expects the reader to know it.
- Names for people are what they do there (a host, a nurse, a buyer). The reader is never given a job
  title.
- One mock review is set in a domain the course has not used: take it from outside this list.

## The domains

### Payments: `payments`

- **Business:** takes card and bank payments for shops and pays the money out to them.
- **What is hard:** money must add up; banks and card networks are slow, far away or down; shops
  build their own code against its interface; audit, fraud and laws on stored data.
- **Don't assume the reader knows:** that a payment is approved now and the money moves days later;
  what a refund, a disputed charge or a payout run is.
- **Gives away or misleads:** “payment” suggests that nothing may ever be lost or done twice. Much
  here is ordinary: sales charts, help pages, the shop's logo.

### Event tickets: `events`

- **Business:** sells seats for concerts and matches, and checks tickets at the door.
- **What is hard:** most of a year's load comes in minutes; a seat is sold once; bots and resellers;
  door scanners in a crowd where the network is poor.
- **Don't assume the reader knows:** that a seat is held for a few minutes while the buyer pays; that
  organisers, not the ticket seller, set prices and seat plans.
- **Gives away or misleads:** “tickets go on sale at 10:00” points at holding seats, adding machines
  beforehand and queueing buyers. An ordinary weekday has almost no load.

### Holiday stays: `stays`

- **Business:** lists rooms and homes to rent for a few nights; hosts offer them, guests book and pay.
- **What is hard:** search by place, date and price; the same room is also offered elsewhere; strangers
  trust each other with money and a key; photos; local rules on renting.
- **Don't assume the reader knows:** that hosts keep their calendars in other systems too, which report
  late; that money is often held until after arrival.
- **Gives away or misleads:** a double booking looks unforgivable, but it happens and is put right by
  moving the guest. How bad it is depends on the case, so say it.

### Clubs and hobbies: `community`

- **Business:** a social app where clubs post news, chat, share photos and arrange meetings.
- **What is hard:** reading far outweighs writing; a few clubs are huge and most tiny; little money per
  person, so cost matters; abuse and moderation; members who are children.
- **Don't assume the reader knows:** that volunteers run the clubs; that growth can jump or stall with
  no warning.
- **Gives away or misleads:** “social feed” suggests huge scale and eventual consistency. Most of its
  parts are small, and some must be exact: who may see a children's team.

### Video: `video`

- **Business:** hosts recorded and live video that creators publish and viewers watch.
- **What is hard:** bytes to move and store cost more than anything else; uploads are large; a live
  event brings everyone at once; rights that limit who may watch where.
- **Don't assume the reader knows:** that a video is converted into several qualities before most
  people watch it; that a few videos get nearly all the views.
- **Gives away or misleads:** “video” suggests an edge cache and huge scale. Accounts, payouts to
  creators and takedown requests are small, ordinary data.

### Team documents: `documents`

- **Business:** other companies write, share and search their documents in it.
- **What is hard:** several people edit at once; each document has its own readers; one customer's
  data must never reach another; big customers ask for their own terms; people delete by mistake.
- **Don't assume the reader knows:** that the paying customer is a company with its own administrators;
  that guests from outside it are often invited.
- **Gives away or misleads:** “two people edit” points at merging, and “share” at rights that follow
  links between people and folders. Use those words only when the question is something
  else, or when the other facts leave it open.

### Developer platform: `platform`

- **Business:** one company's internal team runs the build, release and monitoring tools its own
  programmers use.
- **What is hard:** few users who all complain directly; a broken tool stops everyone's work; it holds
  the keys to production; logs and measurements grow without end; no one outside pays for it.
- **Don't assume the reader knows:** what a build, a pipeline or a deploy is beyond “turning code into
  a running program”; that the users are colleagues who can be asked to change.
- **Gives away or misleads:** “internal” suggests that reliability and security don't matter, and
  “programmers” that running it yourself is free.

### Energy meters and chargers: `energy`

- **Business:** reads electricity meters and runs car chargers, and sends the bills.
- **What is hard:** hundreds of thousands of devices report around the clock; they drop offline and
  send late; a wrong command can trip a fuse or leave a car empty; old firmware stays for years;
  regulated bills.
- **Don't assume the reader knows:** that a meter sends a reading every few minutes; that prices change
  by the hour; what firmware is.
- **Gives away or misleads:** “sensor readings” points at an append-only store and stream processing.
  The customers, contracts and bills are plain related records.

### Warehouses and freight: `logistics`

- **Business:** stores other companies' goods and moves pallets and containers between them.
- **What is hard:** records and shelves disagree; hand scanners lose signal between racks; partners'
  systems are old and send files; a stopped loading bay costs money by the minute.
- **Don't assume the reader knows:** what a pallet's label, a loading bay, a picking list or a carrier
  is for; that several companies' goods share one building.
- **Gives away or misleads:** “scanner in a warehouse” points at offline working. Say what the signal
  is like. Delivery to people's doors with live courier positions would repeat the story.

### Clinics: `clinics`

- **Business:** software that clinics, single or in groups, rent: bookings, patient records,
  lab results, prescriptions.
- **What is hard:** a wrong or missing record can harm someone; health data is strictly protected;
  work goes on when the network doesn't; old lab systems; every look at a record may be asked about.
- **Don't assume the reader knows:** that staff see only the patients they treat, except in an
  emergency; that records are corrected by adding, and kept for years.
- **Gives away or misleads:** “patient” suggests the strongest option of each pair: most checks, a
  person approving, our own servers. Reminders, opening hours and stock of gloves are not life and
  death.

### Public services: `public`

- **Business:** an agency's online services: tax returns, permits, benefits.
- **What is hard:** everyone files on the last day; old systems that cannot be switched off; fairness
  and appeals; long duties to keep records; money is tight and suppliers are bought by tender.
- **Don't assume the reader knows:** that a rule changes on a date set by law; that not everyone can or
  will use the online way.
- **Gives away or misleads:** “government” suggests an old system, an audit trail and no hosted
  service. Say the duty that applies, or that there is none.

### AI assistant: `assistant`

- **Business:** sells companies an assistant that answers their customers from each company's own
  documents and records, and does small tasks such as changing a booking.
- **What is hard:** answers can be wrong and sound sure; every request costs money and takes seconds;
  it reads text from strangers; one customer's material must never show up for another; model
  providers change and retire models.
- **Don't assume the reader knows:** what a token, a tool call or an embedding is; that the same
  question can get two answers.
- **Gives away or misleads:** “AI company” suggests that a model is the answer to everything. Much of
  the product is rules, records and ordinary code.

## Which domains fit each decision

Five or six for each, by the numbers in the [course map](course-map.md). The last column says how the forces
pull apart, so that the scenarios don't become one case told again and again. It is for the writer: its
words don't belong in a scenario.

| No. | Domains | How they differ |
| --- | --- | --- |
| **1** | events, community, public, energy, assistant, logistics | a sale with a date; growth that is only a guess |
| **2** | payments, video, platform, assistant, public, clinics | our edge or a commodity; who can be on call |
| **79** | community, documents, logistics, platform, stays, energy | a small team's upkeep; a job the present store can't do |
| **34** | payments, events, platform, clinics, energy, community | money by the minute; a tool that can wait for morning |
| **3** | payments, platform, community, stays, energy, logistics | outside callers; chatty internal ones; small devices |
| **4** | payments, logistics, energy, community, platform, public | partners we can't move; colleagues we can ask |
| **5** | payments, logistics, events, public, energy, video | a server to call back; a person watching; a slow case |
| **91** | payments, community, logistics, video, stays, platform | a feed that grows; a full export; a short list |
| **9** | video, assistant, documents, events, platform, energy | equal requests; very uneven ones; long connections |
| **6** | events, stays, community, video, public, logistics | a figure read by all; a report nobody else opens |
| **7** | video, stays, public, community, events, assistant | same bytes for all; personal data; tiny shared tables |
| **8** | stays, events, assistant, video, public, platform | stale is harmless; stale sells a seat twice |
| **10** | payments, documents, assistant, energy, stays, clinics | linked records; floods of readings; free text |
| **11** | logistics, events, clinics, public, stays, platform | write-heavy tables; rare searches; only open items |
| **42** | payments, stays, logistics, community, clinics, documents | a receipt that must not change; a name that must |
| **41** | energy, platform, logistics, community, video, events | heavy appends; range reads; holds that fit in memory |
| **12** | payments, documents, clinics, logistics, public, events | audit; undo; nobody will ever ask |
| **90** | payments, documents, energy, logistics, public, community | one issuer; devices issuing; ids outsiders see |
| **13** | payments, events, logistics, video, platform, stays | an answer on screen; many listeners; replay |
| **14** | community, documents, assistant, stays, video, events | one small team; many teams; one part that scales apart |
| **15** | platform, energy, logistics, payments, community, video | both ends ours; many builds we don't control |
| **39** | public, clinics, stays, logistics, energy, documents | an old system that can't stop; a small one that can |
| **92** | clinics, stays, platform, community, video, events | shut out now; a day's delay is fine |
| **43** | stays, public, clinics, community, platform, documents | company accounts; everyone; high-value logins |
| **44** | documents, clinics, payments, platform, assistant, public | a rule about the caller; a rule about the record |
| **46** | documents, clinics, platform, public, stays, community | a few jobs; per-record sharing; facts of the moment |
| **47** | platform, payments, clinics, assistant, energy, logistics | one small system; many services with secrets |
| **24** | payments, logistics, energy, assistant, stays, clinics | charging; a slow model; a device that may be asleep |
| **25** | events, video, clinics, payments, community, stays | an extra to drop; a dose that must not be guessed |
| **26** | payments, assistant, events, platform, public, documents | paying customers; anonymous bots; costly requests |
| **27** | events, video, public, energy, assistant, platform | late is still useful; late is worthless |
| **48** | payments, documents, energy, assistant, platform, events | one heavy customer; a fault that must not reach all |
| **50** | platform, video, assistant, public, community, logistics | bursts of short work; steady load; old software |
| **36** | community, energy, payments, clinics, events, platform | plenty of traffic; devices; no safe moment |
| **51** | documents, payments, community, logistics, stays, video | a huge live table; a small one with a quiet night |
| **45** | documents, clinics, platform, payments, community, public | a day's loss is fine; an account that can delete all |
| **52** | platform, payments, video, assistant, energy, documents | all traffic; one customer; many services |
| **38** | energy, clinics, events, platform, video, logistics | night shifts; office hours; a few requests an hour |
| **21** | events, stays, payments, logistics, documents, energy | hot rows; long human edits; rules across rows |
| **22** | stays, events, payments, logistics, public, clinics | outside parties; our own services; steps to follow |
| **23** | payments, events, energy, public, logistics, clinics | a second charge; a repeated reading; a repeated command |
| **29** | logistics, energy, platform, video, payments, public | wasted work; real harm from two at once |
| **49** | events, stays, payments, logistics, assistant, energy | repair with an apology; harm that can't be undone |
| **53** | stays, public, documents, clinics, logistics, community | a visit from a search; all-day work; a sleeping phone |
| **54** | logistics, clinics, events, documents, energy, public | a cellar or a field visit; money that must wait |
| **55** | events, video, community, documents, energy, platform | a few editors; a huge audience; numbers that change fast |
| **56** | video, community, stays, clinics, public, events | short clips; a long broadcast; two people talking |
| **94** | video, clinics, logistics, community, stays, public | small files to check first; huge ones on a phone |
| **57** | documents, stays, public, community, video, assistant | exact codes; vague descriptions |
| **58** | stays, energy, logistics, events, clinics, community | a few fixed places; many moving things; zones |
| **40** | community, video, documents, events, platform | accounts with millions of followers; a few colleagues |
| **59** | stays, community, video, events, documents, assistant | a rule people expect; much data on choices |
| **16** | documents, energy, community, payments, events, logistics | one place decides; a site cut off from the rest |
| **17** | payments, energy, video, community, documents, events | a confirmed sale; a reading or a like that may go |
| **18** | events, payments, stays, assistant, clinics, energy | acting on an old value; only looking at it |
| **28** | documents, clinics, logistics, energy, community, stays | counters to merge; notes where both must survive |
| **30** | payments, platform, energy, events, logistics, clinics | an hour down is fine; a minute is not |
| **19** | payments, community, documents, energy, video, logistics | headroom for years; writes outgrowing one machine |
| **20** | documents, community, energy, payments, video, logistics | one giant customer; readings by time |
| **60** | documents, assistant, clinics, payments, events, logistics | many small customers; one that demands its own |
| **35** | payments, video, clinics, documents, public, energy | restore next day; no pause allowed |
| **37** | events, public, video, energy, assistant, payments | a known hour; a sudden jump; a slow climb |
| **63** | video, assistant, platform, documents, energy, community | idle machines; bytes moved; a bill worth paying |
| **31** | payments, energy, logistics, video, community, events | a morning report; action within seconds |
| **61** | video, energy, payments, logistics, public, assistant | fits one machine; own code over many files |
| **32** | stays, documents, logistics, assistant, clinics, community | a cheap rebuild; a copy that must not drift |
| **62** | energy, video, logistics, payments, events, platform | a bill paid once; a dashboard that can be corrected |
| **33** | clinics, public, assistant, payments, video, stays | a duty to keep; nobody can say what it is for |
| **65** | clinics, community, public, energy, documents, assistant | totals about groups; a use that would surprise |
| **66** | public, payments, clinics, stays, community, events | someone's home or income; the order of a queue |
| **64** | clinics, documents, assistant, community, public, platform | a lost disk; our own staff; nobody but the users |
| **67** | payments, logistics, clinics, public, community, stays | exact rules; labelled history; free text |
| **68** | assistant, video, documents, public, clinics, community | huge volume; a few hard cases |
| **69** | assistant, clinics, public, logistics, documents, platform | data that may not leave; uneven load; no signal |
| **70** | assistant, documents, public, clinics, platform, stays | too much to send; a wrong tone or format |
| **71** | assistant, clinics, video, public, documents, stays | code can check it; only an expert can |
| **72** | assistant, clinics, payments, public, community, documents | a draft someone edits; a promise made to a customer |
| **73** | assistant, platform, logistics, public, payments, stays | known steps to explain; steps nobody can list |
| **74** | assistant, platform, documents, public, logistics, video | parts that stand alone; choices that depend |
| **75** | assistant, platform, payments, clinics, events, logistics | a small refund; an act that can't be undone |
| **76** | assistant, documents, stays, platform, payments, community | strangers' text beside private data and a send button |
| **77** | assistant, platform, clinics, stays, energy, events | work over days; records that already hold the truth |

## The controls

Their scenarios are used only in the two tests and the closing unit, and follow the course map's
“Watch for” lines.

| No. | Domains | How they differ |
| --- | --- | --- |
| **93** | events, clinics, stays, public, energy, video | a clock on a wall; one moment for everyone; a plain date |
| **95** | platform, payments, assistant, documents, video, logistics | much shared code; teams that may not see it all |
| **96** | documents, community, clinics, public, stays, video | mistakes to undo; a duty to erase or to keep |
| **97** | documents, events, clinics, stays, public, logistics | a leak that hardly matters; one that harms |
| **98** | payments, logistics, platform, energy, public, assistant | a supplier we can't ask; a team next door |
