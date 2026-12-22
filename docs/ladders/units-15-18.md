# Ladders, units 15–18

How to read these: [README](README.md). Options, conditions and sources: the [course map](../course-map.md).

## Unit 15: Data that flows

### 31. Where do reports and live numbers get computed?

**Setting:** questions about the company's orders.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | A few fixed questions a day, over a small table | **A** the main database | A little of its strength | Azure: analytical processing |
| 2 | Analysts now ask heavy questions that change every day, and orders get slower | **B** batch into a warehouse | One more system, and numbers some hours old | Azure: analytical processing |
| 3 | A stolen card must be stopped within seconds | **C** stream | Code that runs all the time, and events that come late | Azure: big data architectures |
| 4 | The number is “orders per district”, and nobody acts on it before the morning meeting | ↩ **B** batch into a warehouse | Numbers some hours old | Azure: big data architectures |

### 61. What runs this big job over our data?

**Setting:** jobs that read very much at once. Each step is another job.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Last month's delivery times: 40 GB once the rest is filtered out | **A** one machine | It must be run again from the start if it fails | Scalability! But at what COST? |
| 2 | Orders per district and month, over all years. Analysts already query this data every day where it lies | **B** a query in the warehouse | A price for each run | [Snowflake: Snowpark](https://docs.snowflake.com/en/developer-guide/snowpark/index) |
| 3 | 200 TB of photos in file storage must go through our own program, which the warehouse can't run | **C** a cluster over files | A cluster that someone must look after | [AWS: when to use Athena](https://docs.aws.amazon.com/athena/latest/ug/when-should-i-use-ate.html) |
| 4 | The cluster's next job reads 60 GB after filtering | ↩ **A** one machine | It must be run again from the start if it fails | Scalability! But at what COST? |

### 32. How do we keep a second copy of the data in step?

**Setting:** the search over menus has a copy of the main database's data.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | 500 restaurants, and yesterday's data is fine | **D** rebuild on a schedule | A copy that is hours old | [PostgreSQL: materialized views](https://www.postgresql.org/docs/current/rules-materializedviews.html) |
| 2 | New dishes must show within a minute. A wrong entry may stay until the nightly rebuild, which is cheap | **A** write both | Copies that drift apart without anyone noticing | AWS: transactional outbox |
| 3 | The rebuild now takes a week, and the copy is found wrong with no way to tell since when. Thirty tables are copied | **B** read the database's log | A pipeline to run, and readers that see raw rows | Debezium: features |
| 4 | The readers are now other teams, which need “order accepted”, not rows. The code is ours | **C** outbox | Events to design and write in our own code | Debezium: outbox |
| 5 | The copy is the list of 40 delivery zones for the printed map | ↩ **D** rebuild on a schedule | A copy that is hours old | [PostgreSQL: materialized views](https://www.postgresql.org/docs/current/rules-materializedviews.html) |

### 62. Events can arrive late. When do we call a total final?

**Setting:** totals over orders and deliveries. Each step is another total.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | A wall screen with orders a minute. It only guides, and we measured that one event in a thousand is late | **C** drop what comes late | A total that is always slightly too low | Apache Flink: Windows; The Dataflow Model |
| 2 | Deliveries per restaurant and day. Couriers' phones are offline for hours, and nobody minds if yesterday's number moves | **B** publish now, correct later | Numbers that change after someone has read them | The Dataflow Model; Apache Flink: Windows |
| 3 | Couriers' weekly pay: a bank transfer can't be called back. What comes after it goes into next week's pay | **A** wait, then publish once | Everyone waits for the slowest phone | The Dataflow Model |
| 4 | A preview of that pay, which couriers look at during the week | ↩ **B** publish now, correct later | Numbers that change after someone has read them | The Dataflow Model |

## Unit 16: Personal data

### 33. How long do we keep personal data, and in what form?

**Setting:** what the company knows about customers and couriers, in the EU. Each step is about another kind of data, or a new use of it.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Couriers' routes: they settle complaints for a month, and after that only totals matter | **B** keep for a time we set, then delete or summarise | A job that finds every copy, and questions we can no longer answer | GDPR, Article 5 |
| 2 | Invoices: the law wants them kept for seven years, and a customer asks us to remove theirs now | **A** keep it as long as the law says | Storage to guard for years, and explaining it to people who ask to be erased | GDPR, Article 17; Estonian Accounting Act, § 12 |
| 3 | Customers' birth dates: “they may be useful one day” | **C** don't collect | An idea that comes later starts with no data | GDPR, Article 5 |
| 4 | A birth date is now needed for orders with alcohol, until the order is handed over | ↩ **B** keep for a time we set, then delete | A job that finds every copy | GDPR, Article 5 |

### 65. We want to use data for something it was not collected for. May we?

**Setting:** delivery addresses and order histories, in the EU.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Addresses that customers gave us for a delivery, used again to plan next week's routes | **A** it fits the old use | Saying so openly, and writing down why it fits | GDPR Article 6(4) |
| 2 | A city wants to know how many meals go to each large district | **C** only totals | Less detail, and small numbers hidden | Working Party: anonymisation; NIST SP 800-188 |
| 3 | The use is about people one by one: offers built from what each person ordered. Whoever says no still gets everything else | **B** ask first | Many will say no, and may change their mind | GDPR Article 6(4) |
| 4 | The people are our couriers: their routes would show who is getting slow, and we decide who gets shifts | **D** don't | We don't learn it | GDPR recital 43; Directive (EU) 2024/2831 on platform work, recital 39 |
| 5 | The use is to call customers who ordered a dish that can make them ill | ↩ **A** it fits the old use | Saying so openly, and writing down why it fits | GDPR Article 6(4) |

### 66. May a machine decide this about a person?

**Setting:** decisions about customers and couriers, in the EU.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Who gets a voucher of 5 euros for a late meal | **A** the machine decides | Some wrong answers, and a way to object | GDPR Article 22, only for where the line is |
| 2 | Closing a courier's account, which ends their income | **B** it suggests, a person decides | People with the time, the facts and the power to say no | GDPR Article 22; Working Party: automated decisions; Directive (EU) 2024/2831, Article 10 |
| 3 | The score used for this can't be explained or shown to be fair, and predicting something else doesn't cure it | **C** no score at all | Open rules, and more work by hand | Obermeyer et al.; Green, 2022 |
| 4 | What is decided is only which support message is read first | ↩ **A** the machine decides | Some people wait longer than they should | GDPR Article 22, only for where the line is |

**Split:** step 2. The law relies on **B**. The other side says that people mostly can't overrule a machine, so **B** protects nobody, and would choose **C** sooner.

### 64. Who holds the key that can read this data?

**Setting:** what the company stores about people. Each step is about other data, or a new need.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | The danger is a disk that is lost or stolen | **A** the storage | It does nothing against someone who gets in through the program | OWASP: Cryptographic Storage |
| 2 | Those who run the database must not see couriers' bank details | **B** our application | Hard to search, and keys to look after | MongoDB: Client-Side Field Level Encryption; AWS Database Encryption SDK |
| 3 | Private messages between couriers, which even we must not be able to read | **C** only the users | We can't help someone who loses every device and recovery key | Apple: iCloud data security |
| 4 | Support must be able to look up any conversation after a complaint, even if neither side sends it in | ↩ **B** our application | We can read it, so we can be made to hand it over | [Apple: legal process guidelines, 2025](https://www.apple.com/legal/privacy/law-enforcement-guidelines-us.pdf) |

## Unit 17: AI features

Moves fast: these six carry the map's dates for 67 to 72.

### 67. Is AI the right tool for this?

**Setting:** jobs in the support team.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Working out refunds from the tables of eleven countries, 140 rules in all, of which about ten change each month; the same case must still give the same sum | **A** ordinary code | Every change is entered by hand | Google, Rules of Machine Learning |
| 2 | Sorting complaints in free text, in four languages. There are no examples yet, and a person notices a wrong label | **C** a large language model | A price for each message, and answers that vary | [Anthropic: ticket routing](https://platform.claude.com/docs/en/about-claude/use-case-guides/ticket-routing); [GPT-3, 2020](https://arxiv.org/abs/2005.14165) |
| 3 | There are now 200,000 sorted examples and one fixed list of labels, volume is high, and someone will look after a model | **B** a small trained model | Fresh examples and new training, for as long as it runs | Hidden Technical Debt in Machine Learning Systems |
| 4 | Customers now tick what went wrong instead of writing it. The label decides a payment that must be right every time, and the rules fit on one page | ↩ **A** ordinary code | Every new rule is written by hand | NIST AI Risk Management Framework |

### 68. Which size of model does this work need?

**Setting:** answering customers' messages with a language model.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | We don't know yet whether any model can do it | **A** the largest | The highest price and the longest wait | OpenAI, A practical guide to building agents |
| 2 | Our own tests now exist, the cheapest one we tried passes them, and there are a million messages a month | **B** a small one | Testing again whenever something changes | OpenAI, A practical guide to building agents; Anthropic, Choosing the right model |
| 3 | One message in ten is a long dispute that the small one fails. The first lines show which ones, and thousands of past ones are marked | **C** small first, large when needed | Two models and the check between them | FrugalGPT |
| 4 | The disputes have changed, and the check can no longer tell them apart | ↩ **A** the largest | The highest price for every message | FrugalGPT |

**Also right at step 1:** start with a small model and move up only where tests show a gap. Vendors advise both.

### 69. Do we call a hosted model, or run one ourselves?

**Setting:** the same helper for customers' messages.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | We want the strongest models, most of which can only be called, and load goes up and down | **A** hosted | A price for each call, and a model that is retired on the provider's date | OpenAI, API deprecations |
| 2 | A new contract says that no message may reach an outside provider. A weaker model, which anyone may use, passes our tests for this | **B** our own servers | Machines to keep busy, and upgrades | Cost-benefit of on-premise LLM deployment |
| 3 | Couriers need short phrases translated in a cellar with no connection. An even weaker model passes our tests for that | **C** on the user's device | A weaker model, and a large download | Chrome for Developers, Client-side AI |
| 4 | The next feature is used a few hundred times a day, and its texts may go to a provider under its terms | ↩ **A** hosted | A price for each call, and a model that is retired on the provider's date | Cost-benefit of on-premise LLM deployment; OpenAI, API deprecations |

### 70. The model's answers fall short. Do we put more in the prompt, look things up, or train it?

**Setting:** a helper that answers restaurants' questions.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | It doesn't know our refund rules, which are three pages long | **A** all in the prompt | Three pages sent with every question | OpenAI, Optimizing LLM accuracy |
| 2 | It also needs the house rules of 40,000 restaurants | **B** look them up | A search that can miss the right page | Retrieval-Augmented Generation; Lost in the Middle |
| 3 | The facts are right now, and trained on 2,000 decided disputes it judges as our support team does. The provider switches this model off. The next one again decides one dispute in four in another way, also with similar cases in the prompt, and it can be trained too | **C** train it in again | Training again when the model changes | OpenAI, Optimizing LLM accuracy; OpenAI, API deprecations |
| 4 | What it lacks is facts again: opening hours, which change every day | ↩ **B** look them up | A search that can miss the right page | Retrieval-Augmented Generation; Does Fine-Tuning LLMs on New Knowledge Encourage Hallucinations? |

### 71. Who judges whether the AI's answers are good enough to release?

**Setting:** the same helper, before each release.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | It is new, and nobody has written down what a good answer is | **C** people judge | Slow, and only a small sample | NIST AI 600-1; OpenAI, Evaluation best practices |
| 2 | There is now a written guide, there are 20,000 free-text answers to score, and in a trial, automatic scoring agreed with the people's | **B** a second model judges | Checking the judge against people again after every change | OpenAI, Evaluation best practices; Judging LLM-as-a-Judge |
| 3 | The fault that people keep finding is a total that doesn't add up | **A** automatic checks, for that fault | It finds only what someone wrote a check for | Judging LLM-as-a-Judge |
| 4 | That fault is gone. After a change of model, the automatic scores for tone no longer agree with the people's | ↩ **C** people judge | Slow, and only a small sample | OpenAI, Evaluation best practices |

### 72. What stands between the model's answer and the person?

**Setting:** texts that the helper writes.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | A first draft of the text for a restaurant's page, which only its owner sees, and rewrites before anything goes online | **A** nothing, but marked as made by AI | A silly draft now and then | [Microsoft: overreliance on AI](https://learn.microsoft.com/en-us/ai/playbook/technology-guidance/overreliance-on-ai/overreliance-on-ai), only for the reverse: the risk rises when mistakes are hard to see |
| 2 | An answer straight to a customer that names a refund. A sum that isn't in our table can be recognised | **B** an automatic check | A safe standard answer when the check says no | [Moffatt v. Air Canada, 2024 BCCRT 149](https://decisions.civilresolutionbc.ca/crt/crtd/en/item/525448/index.do), only for who pays for a wrong answer; [Bedrock: automated reasoning checks](https://docs.aws.amazon.com/bedrock/latest/userguide/integrate-automated-reasoning-checks.html), only for checking first and falling back to a safe answer |
| 3 | An answer in free text about allergies: a mistake is dangerous and hard to see. There are ten a day, and a cook has time for them | **C** a person | Waiting, and the time of someone who knows | [Microsoft: overreliance on AI](https://learn.microsoft.com/en-us/ai/playbook/technology-guidance/overreliance-on-ai/overreliance-on-ai); [Anthropic: usage policy](https://www.anthropic.com/legal/aup) |
| 4 | Such answers may now only repeat lines, word for word, from the ordered dish's own list of ingredients | ↩ **B** an automatic check | A safe standard answer more often | [Bedrock: automated reasoning checks](https://docs.aws.amazon.com/bedrock/latest/userguide/integrate-automated-reasoning-checks.html), only for checking first and falling back to a safe answer; OWASP LLM05:2025 |

## Unit 18: AI agents

Moves fast: these five carry the map's dates for 73 to 77.

### 73. Do we fix the steps, or let the model choose them?

**Setting:** handling complaints. Each step is another task.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Shorten a long complaint to three lines | **A** one call | One try, with nothing looked up | Anthropic, Building effective agents |
| 2 | Handle a refund: find the order, check the rule, write the answer, always in that order | **B** fixed steps | Each new case needs new code | Anthropic, Building effective agents |
| 3 | Untangle disputes over several orders, payments and messages. Nobody can say how many steps it takes, the result can be checked, and payments need approval | **C** an agent | More time and money, and a different path each time | Anthropic, Building effective agents; OpenAI, A practical guide to building agents |
| 4 | The records show that it takes the same five steps every time | ↩ **B** fixed steps | Each new case needs new code | Anthropic, Building effective agents |

### 74. One agent or several?

**Setting:** larger jobs given to agents. Each step is another job.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | Rewrite one restaurant's menu, where each change relies on the ones before | **A** one agent | It does one thing after another, within one memory | Anthropic, multi-agent research system; Cognition |
| 2 | Compare the food rules of twenty cities: independent parts, a lot to read, nothing to change, and an answer that is worth much | **B** a leader with helpers | About 15 times the tokens of a chat (2025) | Anthropic, multi-agent research system |
| 3 | Change the pay rules in our code: again each change relies on the ones before, and a missed mistake is costly | **C** a separate checker | A second run, and remarks that are not all right | [Claude Code: best practices](https://code.claude.com/docs/en/best-practices), only as a vendor's advice. The evidence is weak: a [2026 preprint](https://arxiv.org/html/2603.12123v2) found no clear gain over one review in the same session |
| 4 | Plan one city's launch. Helpers tried it, and their choices don't fit together | ↩ **A** one agent | It does one thing after another, within one memory | Anthropic, multi-agent research system; Why Do Multi-Agent LLM Systems Fail? |

**Split:** step 2. One side reports large gains for broad reading. The other finds that one agent does as well with the same tokens, and stays with **A**. What speaks for the helpers is mostly time.

### 75. What may the agent do without asking a person?

**Setting:** an agent that helps with support. Each step is another act.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | It is new, and nobody knows yet how it behaves | **A** only read | People still do every act themselves | OWASP LLM06:2025 |
| 2 | It has done well for a month, and the next act is a refund. The payment system refuses anything above 20 euros | **B** act within limits | Some wrong refunds, each of them small | OWASP LLM06:2025; OpenAI, A practical guide to building agents |
| 3 | The next act is closing a restaurant's account: costly and public, a few times a week | **C** ask each time | A person's time, and a wait | OWASP LLM06:2025; OpenAI, A practical guide to building agents |
| 4 | The next act is correcting an address. It asks 300 times a day, and every request is approved unread | ↩ **B** act within limits | A few wrong corrections, which can be undone | Anthropic, Claude Code auto mode |

### 76. The agent reads text from strangers. How do we keep that text from steering it?

**Setting:** an agent that reads what customers write.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | It sums up public reviews for our staff. The worst a planted line can do is a poor summary | **D** filter and watch | A silly summary now and then | Meta, Agents Rule of Two |
| 2 | It should now thank reviewers by email. It was given everything we know about them, their orders included | **A** take something away: the orders | A thank-you that knows nothing about the order | Meta, Agents Rule of Two |
| 3 | It must answer questions about orders by email: strangers' text, private data and sending, thousands of times a day. Half of the people can't get into the app; where a link and a sign-in would do, taking the data away is better still. What each message asks for fits a short form, and a poorer answer now and then is acceptable | **B** keep the reader apart | Some questions it can no longer answer | Design Patterns; CaMeL |
| 4 | The questions are now disputes that fit no form, fifteen a day | **C** a person approves | A person reads each one before it goes out | Meta, Agents Rule of Two |
| 5 | There are 900 a day, more than anyone can read. Most fit a form after all, and the rest may get a poorer answer | ↩ **B** keep the reader apart | Some disputes it can no longer answer | Design Patterns; Anthropic, Claude Code auto mode (from 75) |

### 77. What does the agent remember?

**Setting:** the helper for restaurants. Each step is another task.

| Step | What changes | Best choice | What you pay | Rests on |
| --- | --- | --- | --- | --- |
| 1 | “Translate this menu”: done in one go | **A** this conversation | It starts from nothing the next time | Anthropic, Effective context engineering |
| 2 | An owner has to explain the same wishes again every day | **B** notes it writes | Notes to show, correct and delete, which others may try to plant | Anthropic, Effective context engineering; MINJA; GDPR Article 17 |
| 3 | The question is where an order is now, and yesterday's note contradicts the order system | **C** our own records | A lookup each time, and rights to check | Anthropic, Effective context engineering |
| 4 | A menu design that goes on for weeks, with choices that no system of ours records | ↩ **B** notes it writes | Notes to show, correct and delete | Anthropic, Effective context engineering |
