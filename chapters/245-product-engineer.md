# Chapter 45: The Product Engineer — Building Something That Earns Money

Chapters 38–44 are about bringing value to someone else's business: advising it, and then, in [Chapter 44](#chapter-44-the-forward-deployed-engineer), owning a result inside it. This chapter covers the case where the business is the thing you build: a product people pay for. You might build it alone, as an early engineer at a small company, or as the product-minded engineer inside a large one. The chapter answers a question many engineers ask once AI tools make building cheap: *if anyone can produce the code, do I still need deep technical knowledge, or do I need to understand what users want and how to earn from it?*

The short answer is "both, in different places", and this chapter makes that precise. Business sense chooses what to build and makes it pay; technical depth is mandatory wherever a mistake cannot be undone. [Chapter 32](#chapter-32-the-ai-native-developer-thriving-in-the-ai-era) argued that judgment gains value as code gets cheaper. This chapter is the method for pointing that judgment at revenue.

After this chapter you can explain why someone pays for a product in terms of what their problem costs them, and run the loop from a problem to a paying user. You can test demand before you write code and set a first price knowing what it filters. You can name the technical floor no product may skip and say why it sits where it does. You can read the few numbers that say whether a product works, including the churn ceiling. And you can use the same habits as an employee.

[Where money comes from](#where-money-comes-from-by-its-mechanism) sets the frame. [The money loop](#the-money-loop) is the spine, and three of its hardest steps get their own sections: [validation](#validating-before-you-build), [pricing](#pricing-from-the-customers-side) and [measurement](#measuring-whether-it-earns). [The technical floor](#the-technical-floor-you-cannot-skip) answers the question about depth, and [building small](#building-small-on-purpose) covers how to spend the engineering that is left. [Inside a company](#the-same-skills-inside-a-company) translates all of it for employees, and [how product bets fail](#how-product-bets-fail) closes the chapter.

> **A note on scope.** This chapter describes patterns that recur, not the practice of any one company or founder. Cases are labelled composites; numbers are `[placeholders]` or arithmetic marked as illustrative. Company registration, tax, invoicing and payment rules differ by country. Nothing here is legal, tax or financial advice: check those points with a local professional before you charge your first customer.

## Where Money Comes From, by Its Mechanism

Someone pays you when three things are true at once:

1. They have a problem that costs them something they notice: time, money, risk or embarrassment.
2. Your price plus the effort of switching is less than what the problem costs them with the workaround they use today.
3. The person who feels the pain can spend money, or can persuade someone who can.

```
  a job they must get done
          │
          ▼
  what it costs them today  =  time or money per occurrence
                               × how often it happens
                               (using today's workaround)
          │
          ▼
  your price + the effort of switching   <   that cost ?
          │
          ▼
  someone with a budget who feels the pain   ──►   a payment
```

Three consequences follow, and each one cuts against an engineer's instinct.

- **The competitor is usually the workaround, not another product.** A spreadsheet, a part-time assistant, an email thread, or doing nothing. The workaround is free, familiar and already approved, so your product has to beat it by enough to pay for the switch. "There are no competitors" usually means that nobody has the problem, or that the workaround is good enough.
- **Frequency and intensity beat breadth.** A problem every user has once a year is worth less than one that a few people hit every day, at a cost each time. "Everyone needs this" is a warning sign: it usually means nobody needs it urgently.
- **Pain without a budget does not pay.** Students, hobbyists and employees who cannot buy tools may love a product and never pay for it. Ask who signs, as you would in [Chapter 39](#chapter-39-discovery-and-diagnosis).

The framing behind this is *jobs to be done*: people "hire" a product to make progress in a particular situation, so the job, not the demographic, defines the market. In a .NET engineer's terms, the job is the use case, the workaround is the legacy system you have to beat, and the switching effort is the migration.

> **Best practice.** Before you build, write the value in one sentence with numbers: "[Role] at [kind of business] spends [N] hours a week on [job] using [workaround]; at [cost per hour] that is [amount] a month, and the product cuts it to [M] hours for [price]." If you cannot fill the brackets with figures you heard from people who do the job, you have an idea, not a product. [The request is not the need](#the-request-is-not-the-need) in Chapter 39 is the same discipline applied to a client's brief.

## The Money Loop

A product that earns goes around a loop of six steps, and building is only one of them. It is rarely the step that kills a product.

```
  ┌──────────────┐   ┌──────────────┐   ┌──────────────┐
  │ 1. PROBLEM   │──►│ 2. VALIDATE  │──►│ 3. BUILD the │
  │ who has it,  │   │ evidence of  │   │ smallest     │
  │ what it      │   │ demand before│   │ thing that   │
  │ costs them   │   │ the code     │   │ does the job │
  └──────────────┘   └──────────────┘   └──────┬───────┘
         ▲                                     │
         │                                     ▼
  ┌──────┴───────┐   ┌──────────────┐   ┌──────────────┐
  │ 6. RETAIN    │◄──│ 5. CHARGE    │◄──│ 4. REACH the │
  │ learn why    │   │ a price that │   │ people who   │
  │ they stay or │   │ filters for  │   │ have the     │
  │ leave        │   │ real need    │   │ problem      │
  └──────────────┘   └──────────────┘   └──────────────┘
```

Engineers tend to treat step 3 as the work and the rest as somebody else's job. For a product that has to earn, the bottleneck is almost always step 4 or step 6: nobody hears about the product, or people try it and leave. Plenty of products work perfectly and earn nothing.

Each step has an output you can check:

| Step | Output | Done when |
|---|---|---|
| 1. Problem | A value sentence with numbers | The numbers came from conversations, not guesses |
| 2. Validate | Commitments from people who have the problem | [N] strangers gave time, reputation or money ([the next section](#validating-before-you-build)) |
| 3. Build | The smallest version that does the job end to end | A real user finishes the job without your help |
| 4. Reach | One channel that brings the right people again and again | You can say where last week's sign-ups came from |
| 5. Charge | A price and a way to pay | Someone you do not know has paid |
| 6. Retain | A measured reason people stay | You know how many first-month customers still pay in month three |

**Distribution is a design input, not a launch task.** Before you build, decide where the people with the problem already gather: a marketplace, a community, a search query they type, a partner who already sells to them. That choice shapes the product itself, because an add-on for a marketplace has a different scope and price from a standalone service. "Build it and post it" is not a channel. Gabriel Weinberg and Justin Mares (*Traction*) recommend testing several channels cheaply and putting your effort into the one that works. For an engineer, the first channels to try are usually the ones that reward expertise:

- writing that answers the exact question people search for ([Chapter 43](#chapter-43-positioning-and-public-proof) covers writing that takes a position);
- being useful in the communities where the users already are;
- integrating with a platform they already use.

## Validating Before You Build

Validation means buying evidence that people will pay, for much less than it costs to build the product. The trap is that the cheapest evidence to collect, people saying nice things about your idea, is worthless.

### Ask about the past, not the future

People predict their own future behaviour badly, and they are kind to someone with an idea. "Would you use a tool that…?" invites a polite yes. Rob Fitzpatrick's *The Mom Test* gives three rules: talk about their life, not your idea; ask about specific things that happened, not opinions or hypotheticals; and talk less, listen more.

| Instead of | Ask |
|---|---|
| "Would you use an app that reconciles invoices?" | "Tell me about the last time you reconciled invoices. How long did it take? What went wrong?" |
| "Would you pay [price] for this?" | "What do you use for it today? What does that cost you? Have you looked for something better?" |
| "Do you think this is a good idea?" | "Who else deals with this? Could you introduce me?" |

The strongest signal is that they have **already tried to solve it**: they built a spreadsheet, pay for a tool they dislike, or hired someone. A problem nobody has spent effort on is rarely painful enough to pay for.

### Count commitments, not compliments

The second idea in *The Mom Test* is that a conversation has gone well only when it ends in a **commitment**: something that costs the other person time, reputation or money. Rank commitments by what they prove:

```
  compliment   "great idea!"                          proves nothing
  time         a second meeting; a trial on           proves interest
               their own data
  reputation   an introduction to their manager       proves they will
               or to peers with the same problem      stake something on it
  money        a pre-order, a deposit, a paid         proves demand
               pilot, a signed letter of intent
```

### Choose the cheapest test that answers your question

| The question | Cheap test | What it cannot tell you |
|---|---|---|
| Does the problem exist, and does it hurt? | 10–15 problem interviews | Whether they will pay *you* |
| Will they pay for this solution? | A pre-sale or paid pilot with a refund promise | Whether demand goes beyond the first buyers |
| Does the solution actually solve it? | **Concierge**: do the job by hand for a few customers | Whether software can do it as well |
| Can software do it convincingly? | **Wizard of Oz**: a real interface with a person doing the work behind it | What automating it will cost |
| Will strangers find it and try it? | A landing page with a price and a sign-up form, sent to one channel | Whether they will stay |

Concierge and Wizard of Oz tests feel like cheating to engineers, but they are the opposite. They show you what the job really involves (the exceptions, the formats, the edge cases) before you encode it. Everything you do by hand becomes the specification, and if the product has an AI component it also becomes the start of its eval set ([Chapter 44](#chapter-44-the-forward-deployed-engineer) shows how to build one from real cases).

> **Pitfall.** Validating with friends and colleagues. They like you, so every signal is inflated, and they rarely have the problem as intensely as a paying customer. Count only conversations with strangers who have the problem, and only commitments they could have refused.

> **Best practice.** Set the stop criterion before the test: "If fewer than [N] of the [M] people I interview describe this problem without prompting, and fewer than [K] agree to a paid pilot, I stop or change the problem." Written in advance, it stops you from reading a weak result as encouraging, which everyone does with their own idea.

## Pricing From the Customer's Side

Engineers usually set a price from their costs ("hosting is [X], so [Y] is plenty") or copy a competitor. Both ignore the mechanism revenue actually depends on: the price is a share of the **value to the customer**, limited by the **alternatives** they have.

- **Cost sets the floor, not the price.** Your costs tell you the price below which every customer loses you money. They say nothing about what a customer would pay.
- **Value sets the ceiling.** If the product saves a business [amount] a month, a price well below that is an easy decision. If you cannot state the saving, you will end up competing on price.
- **Alternatives set the reference point.** Customers compare you with their workaround and with whatever else they have seen. Madhavan Ramanujam and Georg Tacke (*Monetizing Innovation*) recommend talking about willingness to pay during validation, before the product is designed, because the price shapes what you build.

### Price is a filter

A price chooses your customers. A very low price attracts people with little budget and little need. They still send support requests, and the price leaves no margin to answer them. For a solo builder or a small team, support time is the cost that grows with every customer, while the server bill often stays flat (AI products are the exception; see below). Charging from day one is also part of validation: a free user's enthusiasm proves much less than a paying user's renewal.

### Choose a value metric

What you charge *per* matters as much as how much you charge. A good value metric grows with the value the customer gets:

- **per seat**, when value grows with the number of people using the product;
- **per unit of work** (documents processed, invoices reconciled), when value grows with volume;
- **a flat tier**, when usage is predictable and the value cannot be counted.

| Model | Fits when | Watch out for |
|---|---|---|
| Flat monthly tiers | Value is similar across customers; easy to buy | Heavy users cost more than they pay |
| Per seat | Value grows with the number of people using it | Customers share logins to save money |
| Usage-based | Your cost or their value grows with volume | Unpredictable bills scare buyers; offer caps and alerts |
| One-off licence | A tool used occasionally, with no running cost on your side | No recurring revenue to pay for maintenance |

### When every request costs you money: AI products

In a conventional software service, an extra request costs you almost nothing, so a heavy user is nearly free. A product that calls a language model on each request has a **variable cost of goods sold**: every action costs tokens, and the heaviest users can cost more than they pay. That has two consequences:

- **Measure cost per customer**, not only the total bill.
- **Put a limit into the price**: a quota, a usage tier or a fair-use cap.

The hostile version of the same mechanism, where someone drives up your paid API calls to inflate your bill, is denial of wallet, covered in [Chapter 26](#chapter-26-delivery-and-platform). Budgets and cost alerts are covered in [Chapter 31](#chapter-31-compliance-data-privacy-cloud-cost-finops).

> **Gotcha.** Tax on digital sales. Many jurisdictions charge VAT or sales tax on software sold to consumers according to where the *buyer* is. That can oblige you to register and pay tax in places you have never been. A **merchant of record** is a payment provider that is legally the seller and handles those taxes for you; you pay a higher fee in exchange for that burden. A plain payment processor leaves the taxes to you. Decide which one you are using before you launch, with local advice.

## The Technical Floor You Cannot Skip

Back to the question that opened the chapter: can you build something that earns without deep knowledge of backend, frontend, databases and DevOps? Mostly yes, with one rule about *where* depth is mandatory: **you need depth wherever a mistake cannot be undone.**

Shallow knowledge is fine where a mistake is cheap to notice and to reverse: an ugly page, a slow report, a clumsy deployment script. It is fatal where the mistake is permanent or destroys trust: lost data, leaked data, money taken wrongly, a bill you cannot pay. This is [Chapter 41](#reversibility-matching-rigor-to-the-door)'s one-way door test applied to where you spend engineering effort.

| Area | The minimum you must own | What happens without it | Where it is taught |
|---|---|---|---|
| Data | Automated backups you have *restored* at least once; migrations that never drop data in one step | One bad migration or deleted volume ends the business | [Chapter 7](#chapter-7-data-access), [Chapter 18](#chapter-18-data-in-depth) |
| Access | A proven identity provider instead of a home-made login; every query scoped to the tenant | Customer A sees customer B's invoices | [Chapter 12](#chapter-12-security-essentials), [Chapter 27](#chapter-27-security-in-depth-and-the-supply-chain) |
| Money | Hosted checkout, so you never hold card data; idempotent webhook handling; money stored as integer minor units with its currency | Double charges, access without payment, disputes over rounding | [Chapter 15](#store-money-as-minor-units-and-always-with-its-currency), [Chapter 11](#idempotent-consumers) |
| Cost | A budget alert; a known cost per customer | The bill grows faster than revenue | [Chapter 31](#chapter-31-compliance-data-privacy-cloud-cost-finops) |
| Errors | Error logging, and an alert on the paths that take money or sign people up | Customers leave without telling you | [Chapter 9](#chapter-9-exceptions-logging-and-first-diagnosis), [Chapter 25](#chapter-25-observability-and-testing-at-scale) |
| Deployment | A repeatable deployment and a rollback you have tried | A broken release you cannot undo | [Chapter 13](#chapter-13-git-and-cicd), [Chapter 26](#chapter-26-delivery-and-platform) |
| Personal data | Knowing what you store and why; deleting it on request | Regulatory exposure and lost trust | [Chapter 31](#chapter-31-compliance-data-privacy-cloud-cost-finops) |
| AI output | An eval set, and a human check wherever an error is costly | Fluent wrong answers reach customers | [Chapter 33](#chapter-33-building-ai-powered-systems), [Chapter 44](#chapter-44-the-forward-deployed-engineer) |

Everything outside this table can start shallow and be learned when a real problem calls for it: query tuning when a query is slow, caching when a page is slow, scaling when there is load. That is *just-in-time* depth. It only works if you know the topic exists and can recognise its symptom. [The depth scale](#the-depth-scale-used-understood-built-operated) in Chapter 36 helps you stay honest about which level you are at.

AI tools change the speed, not the rule. A coding assistant will write the checkout and the webhook handler in minutes, usually as the happy path; Chapter 32 calls the model an optimist. For everything in the table, read the generated code as a reviewer, not as a user. [The reviewer's rubric](#judging-ai-generated-code-a-reviewers-rubric) in Chapter 32 exists for this.

> **Pay attention.** **Why a payment webhook grants access twice, or never.**
>
> Payment providers commonly deliver webhook events **at least once**, and they do not guarantee the order. If your endpoint times out, the provider resends an event you have already processed, and "subscription renewed" can arrive before "payment succeeded". A handler that adds a month of access per event grants two months on a resend. A handler that trusts the order can cancel an account that has just paid. And an endpoint that does not verify signatures lets anyone who finds its URL post a fake "paid" event.
>
> The fix has five parts:
>
> - Verify the signature on every request.
> - Record each event ID in the same transaction as its effect, and skip IDs you have already seen. This is an idempotent consumer, as in [Chapter 11](#idempotent-consumers).
> - Treat an event as a *hint*: read the current subscription state from the provider's API before you change anyone's access.
> - Acknowledge quickly and do slow work in the background.
> - Run a daily reconciliation that compares who has access with who has paid.

## Building Small on Purpose

Once the floor is in place, spend the rest of your engineering effort sparingly. The first version's job is to teach you the most for the least cost. Every component you add is something you will run, patch and pay for yourself.

- **Use the stack you know.** A product almost never succeeds or fails because of its framework, and you are fastest in your own. ASP.NET Core, EF Core and PostgreSQL or SQL Server make a perfectly good product stack. Learn a new stack when the product gives you a reason, not for the launch.
- **Ship one deployable.** Run a modular monolith ([Chapter 21](#chapter-21-architecture)) on one managed platform. Microservices and Kubernetes solve team-size and scale problems that a product with [N] customers does not have, and they multiply what one person has to operate.
- **Buy what is not your product.** Identity, payments, email delivery, error tracking and hosting are each a product that someone else runs better than you will. Build only the part customers pay you for. Revisit a purchase when it costs more than replacing it, *including your time*.
- **Do it by hand first; automate on repetition.** Onboarding, refunds, an admin report: do them by hand until the third time hurts, then automate. Doing things by hand is also how you hear from customers.
- **Cut scope, not the floor.** When time is short, remove features. Do not remove backups, authorization checks or webhook idempotency; those are the mistakes you cannot take back.

> **Pitfall.** Building for the scale you hope to have. A product with ten customers that runs on a cluster, a message broker and three services is not ready for growth. It is slow to change, and fast change is what a product with ten customers needs most. Scale problems are a good problem to have, and [Chapter 23](#chapter-23-system-design) will still be there when you have them.

## Measuring Whether It Earns

A few numbers tell you whether a product works. Most others just flatter you.

**Vanity versus actionable.** Total sign-ups, page views and followers only go up, and they change no decision. Alistair Croll and Benjamin Yoskovitz (*Lean Analytics*) argue that a good metric is a ratio or a rate, and that it changes how you act. The ones that matter early:

- **Activation**: the share of new sign-ups who complete the job once, such as the first invoice reconciled or the first report sent. Define the event precisely: it is the moment the product delivers value.
- **Retention by cohort**: of the customers who started in a given month, how many are still active or paying one, two and three months later. A curve that flattens out means some customers found lasting value. A curve that falls to zero means nobody did, whatever the sign-ups say.
- **Revenue and churn**: monthly recurring revenue (MRR), and the share of customers (or revenue) you lose each month.
- **Unit economics**: what it costs to win a customer (customer acquisition cost, CAC) compared with what a customer is worth over their lifetime (lifetime value, LTV).

Assuming a constant churn rate, the lifetime arithmetic is:

```
average customer lifetime (months) ≈ 1 / monthly churn
LTV ≈ revenue per customer per month × gross margin / monthly churn
CAC payback (months) ≈ CAC / (revenue per customer per month × gross margin)

illustrative: 30 per month, gross margin 80%, churn 5% per month
  lifetime ≈ 1 / 0.05          = 20 months
  LTV      ≈ 30 × 0.8 / 0.05   = 480
  CAC 120  → payback ≈ 120 / (30 × 0.8) = 5 months
```

> **Pay attention.** **Why a product with steady sign-ups stops growing: the churn ceiling.**
>
> Suppose [N] new customers arrive each month and a fixed share *c* of existing customers leaves each month. The customer count grows only until monthly losses equal monthly arrivals, which happens at **N / c** customers. With 50 new customers a month and 5% monthly churn, the product levels off at 50 / 0.05 = 1,000 customers, however long you wait. Doubling marketing doubles the ceiling, and so does halving churn, usually for less money. That is how a rising sign-up chart can hide a product that has stopped growing: sign-ups keep climbing while the number of paying customers flattens.
>
> Fix: track churn and cohort retention from your first paying customers, and talk to the people who leave. The reason is usually activation or a missing job, not price. Fix retention before you spend on acquisition: spending to fill a leaking bucket only raises the level at which it leaks.

**Small numbers need conversations, not A/B tests.** An A/B test needs a sample large enough to show the effect. Detecting a conversion change from 5% to 6%, at the usual 5% significance level and 80% power, takes roughly 8,000 visitors per variant (from the standard two-proportion formula). A product with [300] visitors a week would need about a year to finish that one test. Until traffic is large, qualitative evidence works better: watch five users try the product, and ask the ones who left why. [From rollout to experiment](#from-rollout-to-experiment-ab-testing) in Chapter 26 covers the test itself once you have the traffic.

**Decide in advance when to stop.** When you start, write down which result by which date means continue, change course or stop, for example "[N] paying customers and month-three retention above [X]% by [date]". Without that, sunk cost makes the decision, and the product drifts along on evenings for years. A product you stopped, with a clear write-up, is evidence of judgment; [Chapter 37](#chapter-37-the-story-bank-evidence-portfolio) shows how to keep it as a story.

## The Same Skills Inside a Company

Most engineers who care about business value will use it as employees, not founders, and the skills carry over directly. A **product engineer** (or product-minded engineer) owns the *why* of a feature as well as the *how*: who it is for, what it should change, and whether it did. The habits:

1. **Ask for the metric before the design.** "Which number should this change, and by how much?" If nobody knows, the feature is a guess. Say so and propose how to find out. [Chapter 32](#bringing-business-value-outcomes-not-output) makes the case for outcomes over output; this is its daily form.
2. **Size the work before you build it.** Multiply reach (how many users hit this) by the impact per user and by your confidence, then divide by the effort. A rough score is enough to show that the loudest request touches a handful of accounts, while a fix to sign-up touches everyone.
3. **Propose the cheapest test.** A feature flag ([Chapter 26](#chapter-26-delivery-and-platform)), a manual version, or a "fake door" (a button that measures interest before the feature exists, and tells the people who click it what is coming). This is the same validation ladder as above, used inside the company.
4. **Instrument what you ship**, so you can say what it did. Shipping is the middle of the job, not the end.
5. **Talk to users directly**: sit in on support calls, read tickets, join a sales call. Most of the context that the AI does not have (Chapter 32's context moat) is collected this way.
6. **Report what it did in the business's units.** "Cut checkout failures from [X]% to [Y]%, worth about [amount] a month" belongs in your [story bank](#chapter-37-the-story-bank-evidence-portfolio); "refactored the payment module" does not.

There are several roles for an engineer who wants to work close to revenue:

| Role | Where the business sense goes | Technical depth expected | Risk you carry |
|---|---|---|---|
| Product engineer at a product company | Choosing, shaping and measuring features | Solid in the product's stack, broad around it | Low: a salary |
| Founding or early engineer at a startup | Everything; a few people decide a lot | Broad: you run all of it | Medium: the equity may be worth nothing |
| Forward deployed engineer ([Chapter 44](#chapter-44-the-forward-deployed-engineer)) | One customer's outcome, fed back into the product | Integration, data, AI evaluation | Low to medium |
| Founder or independent builder | All of it, including sales | The floor above; the rest just in time | High: your time and your savings |

> **Best practice.** You do not have to choose between technical depth and business sense: the combination is the scarce thing. Go deep in one area so your judgment is trusted (for readers of this book, .NET backend and data). Stay broad enough to ship a whole product, and practise the loop in this chapter. That is the T shape from [Chapter 32](#chapter-32-the-ai-native-developer-thriving-in-the-ai-era), with the crossbar pointing at revenue.

## How Product Bets Fail

Product bets tend to fail in the same few ways. Each one has a mechanism, and a countermeasure you can put in place before you start.

**1. Building before anyone asked.** Months of work, then a launch into silence. The mechanism: building is comfortable and selling is not, so engineers do the comfortable step first and treat the silence as a marketing problem. *Countermeasure:* get commitments before you write code ([validation](#validating-before-you-build)), and set a date for the *test*, not for the product.

**2. Solving only your own problem.** You are the one user you never have to find. The product fits you perfectly, and nobody else has exactly your pain or your tolerance for rough edges. *Countermeasure:* your own problem is a fine place to start, as long as you then find ten strangers who have it and will pay to solve it.

**3. No channel.** The product is good, and the people who need it never hear about it, because reaching them was treated as something to do after the launch. *Countermeasure:* name the channel in step 1, and test it with a landing page before you build.

**4. Free for too long, or too cheap.** Free users give weak evidence and use up support time, and a price too low to fund the work starves the product slowly. *Countermeasure:* charge from the first version, even a little, and raise the price for new customers as the value is proven.

**5. Over-engineering.** Weeks go into infrastructure for a scale the product may never reach, while the questions that decide its fate go unasked. *Countermeasure:* [build small](#building-small-on-purpose), and let a measured problem pull in each new component.

**6. Skipping the floor.** The shortcuts that save a week (no restore test, no tenant check, no idempotent webhook) are invisible until the one incident that destroys trust. *Countermeasure:* use [the floor table](#the-technical-floor-you-cannot-skip) as a launch checklist.

**7. Never deciding.** A product that earns a little is never clearly failing, so nobody stops it or changes it. *Countermeasure:* a written stop criterion and a review date.

All seven have the same root: a step of the loop was skipped because it was uncomfortable or invisible. That step is selling, choosing a channel, charging, securing the floor or deciding. The engineering was usually not the problem.

## Decide

Working evenings, you built a small B2B tool. It has [15] paying customers at [price] a month, found through one online community. About [50]% of customers are still paying three months after they start. Sign-ups have stalled, and you have about ten hours a week. Three plans:

1. Rewrite it as services on Kubernetes so that it is ready to scale, then market it.
2. Build the five features most often requested in the support inbox.
3. Interview the customers who left and the ones who stayed, fix whatever stops new users from finishing the job for the first time, raise the price for new customers, and test a second channel.

<details>
<summary>How a senior engineer weighs it</summary>

**What each costs.**

- *The rewrite:* months of the ten weekly hours with nothing learned about customers, and at the end the product is slower to change. There is no scale problem to solve: [15] customers fit on the smallest server.
- *The five requested features:* this responds to customers, but to the loudest ones. A request is evidence of a problem, not a specification (the Gotcha in [Chapter 44](#chapter-44-the-forward-deployed-engineer)), and none of the five may be the reason half the customers leave.
- *Retention first:* slower to show visible progress, and uncomfortable, because you will hear why people left. It is the only plan that finds where the product actually fails.

**What decides it:** losing half the customers by month three means the problem is not reach. By the churn ceiling, more sign-ups only fill a leaking bucket, and until you know why people leave, any build is a guess.

**The choice.** Option 3, in this order: talk to the customers who left, fix activation, then test the second channel. Raise the price for new customers only and keep existing customers on their current price.

**What would change it.** If the customers who left all name the same missing feature, that feature comes first: option 2, but for one feature, with evidence. If the interviews show that the problem is real but rare, the honest answer may be to stop or to change markets, and a written stop criterion is what makes that decision possible.
</details>

## Exercises

### Find the bug

**1. A launch plan.**

```
Plan for InvoiceBuddy

Validation: I asked 12 friends and colleagues if they would use an app
that reconciles supplier invoices. 11 said yes!

Build: 4 months of evenings. Microservices on Kubernetes so it scales
from day one. My own login system with password hashing.

Pricing: free until we reach 1,000 users, then we'll add paid plans.

Payments: we will store customers' card details so renewals are easy.

Launch: post it on social media when it's finished.

Success metric: number of sign-ups.
```

<details>
<summary>What's wrong, and a fix</summary>

Almost every line is a bet placed without evidence, or a mistake that cannot be undone.

- **The validation** asks friends a hypothetical question about the future. The audience is polite and nobody committed to anything, so 11 yeses out of 12 is no evidence at all.
- **Four months of building** come before any sign that people will pay, with no stop criterion.
- **Microservices on Kubernetes for zero customers** is operational work with no problem to solve.
- **A home-made login system** is an item from the floor done the risky way. A proven identity provider is safer and faster.
- **Free until 1,000 users** gives no evidence that anyone will pay, adds support cost with no revenue, and the switch to paid plans will lose most of those users.
- **Storing card details** brings the system into scope of the card industry's security standard (PCI DSS) and makes a breach catastrophic. The provider's hosted checkout and stored payment methods do the same job.
- **"Post it on social media"** names no channel that reaches the people who reconcile invoices.
- **Sign-ups as the success metric** is a vanity metric: it says nothing about activation, retention or revenue.

A fix keeps the idea and makes it testable. *Validation:* 15 interviews with [role] at [kind of business] about the last time they reconciled invoices; success means [N] describe the problem without prompting and [K] agree to a paid pilot at [price]. *Build:* a concierge pilot first, then one deployable on a managed platform, with a hosted identity provider and hosted checkout. *Pricing:* paid from the pilot onwards. *Channel:* [the community or marketplace where those people are], tested with a landing page before building. *Metrics:* activation (first reconciliation completed), month-three retention and monthly recurring revenue. *Stop rule:* [criteria] by [date].
</details>

### What would you do

**2.** Your product manager asks your team to build a custom dashboard for one large customer who is threatening to leave. It is about three weeks of work. You suspect no other customer would use it, and your team's goal this quarter is to reduce failed sign-ups.

<details>
<summary>How a senior engineer reasons about it</summary>

Neither refusing nor quietly complying is the senior move. Turn it into a decision with numbers.

- **Find the job behind the request.** Ask the account team what the customer wants to *do* with the dashboard. The request is not the need ([Chapter 39](#chapter-39-discovery-and-diagnosis)): a scheduled export or a saved report may solve it in [days].
- **Put both sides in the same units.** On one side, the customer's revenue and how likely they really are to leave. On the other, what three weeks on the sign-up goal is expected to be worth. The product manager may know things you do not, such as a renewal date or a contract clause.
- **Check whether others need it.** Search support tickets and look at how existing reports are used. If several customers need the same job done, it is a product feature, not a favour.
- **Offer options with a recommendation:** A, the full dashboard in three weeks; B, the underlying job in [days]; C, decline and accept the risk. Say which you would choose and what would change your mind.
- **If you build it, keep it separable** and configurable, so it can become a product feature if a second customer asks ([Chapter 44's one-off-or-pattern rule](#the-feedback-loop-to-product)).

What you say to the product manager: "Can we find out what they need the dashboard for? If an export covers it, we keep the customer and most of the sprint for sign-ups."
</details>

**3.** Your independent product has 40 paying customers and loses about 8% of them every month. You could spend [amount] of your savings on ads, and a friend says to spend all of it now, while you have momentum.

<details>
<summary>How a senior engineer reasons about it</summary>

Do the arithmetic before spending anything.

- **The ceiling.** At 8% monthly churn, the customer count levels off at about 12.5 times the monthly inflow (N / 0.08). If ads bring 20 customers a month, the product tops out near 250, and stops growing there however long the ads run.
- **The payback.** An average customer stays about 1 / 0.08 ≈ 12.5 months. At [price] and [margin], that sets the most you can pay per customer. Nobody knows your CAC from ads yet.
- **So test small.** Spend a small part of the budget to measure CAC from one channel. If CAC is above what a customer is worth over their lifetime, every customer the ads bring loses you money.
- **Meanwhile, work on churn.** Interview the customers who left and fix whatever stops new users from reaching the first completed job. Every point of churn removed raises the ceiling for all future spending.

What you tell your friend: "I'll spend [a small amount] to learn what a customer costs from ads and fix churn first. Then I'll know whether the rest is an investment or a leak."
</details>

### Go check

**4.** Pick a feature you shipped in the last six months. Find out what it was meant to change, and whether it did.

<details>
<summary>What to look for</summary>

Most people find that no metric was defined, or that one was defined and never checked. That gap is the habit this chapter asks you to build. For your next feature, write down the metric, its current value and the date you will check it, before you start. If you find a real before-and-after number, it is a story-bank entry ([Chapter 37](#chapter-37-the-story-bank-evidence-portfolio)). Keep anything about a real employer private.
</details>

**5.** Following *The Mom Test*'s rules, run five problem interviews about a problem you have seen at work or in a community. Afterwards, count how many compliments, time commitments, reputation commitments and money commitments you got.

<details>
<summary>What to look for</summary>

Most first interviews drift into pitching, so also estimate how much of each conversation you spent talking. If you got no commitments, either the problem is not painful for these people or you never asked for anything. Both are worth knowing before you write code. Keep your notes in your own portfolio repository, without names.
</details>

## Interview Questions

**What does "product-minded engineer" mean to you?**

<details>
<summary>Answer</summary>

An engineer who owns the *why* of a feature as well as the *how*. They ask which metric it should change before designing it, size it against other work, propose the cheapest way to test it, instrument it, and report what it did in business terms. It does not replace technical depth; it decides where to spend it. See [the same skills inside a company](#the-same-skills-inside-a-company).
</details>

**How do you decide whether a feature is worth building?**

<details>
<summary>Answer</summary>

Name the problem and who has it, the metric it should move and by how much, then estimate reach, impact and confidence against the effort. Look for evidence: support tickets, usage data, conversations about past behaviour rather than opinions. If the evidence is thin, run the cheapest test first (a manual version, a feature flag, a fake door). See [validating before you build](#validating-before-you-build).
</details>

**Your feature shipped and the metric went up. How do you know your change caused it?**

<details>
<summary>Answer</summary>

Compare with a control: an A/B test or a holdout if there is enough traffic. Otherwise, check for other causes, such as seasonality, a marketing campaign or another release in the same week. Compare users who used the feature with similar users who did not, and look for the mechanism in the data (did the users who used it behave differently?). With small numbers, say that the result is suggestive rather than proven. See [measuring whether it earns](#measuring-whether-it-earns).
</details>

**Which shortcuts are acceptable in the first version of a product, and which are not?**

<details>
<summary>Answer</summary>

Shortcuts are fine where a mistake is cheap to notice and reverse: rough UI, manual operations, a simple monolith, no caching. They are not acceptable where a mistake is permanent: untested backups, missing tenant checks, a home-made login, stored card data, non-idempotent payment webhooks, no cost alert. See [the technical floor](#the-technical-floor-you-cannot-skip).
</details>

**Sign-ups are growing, but revenue has flattened. What do you look at?**

<details>
<summary>Answer</summary>

Churn and cohort retention first. With constant inflow N and monthly churn c, the customer count levels off at N / c, so rising sign-ups can sit alongside a flat paying base. Then activation (do new users reach the first completed job?), the plan mix (downgrades, discounts) and which channel the new sign-ups come from, since a channel can bring the wrong people. See [the churn ceiling](#measuring-whether-it-earns).
</details>

**How do you handle payment webhooks?**

<details>
<summary>Answer</summary>

Assume at-least-once delivery in any order. Verify the signature, record the event ID in the same transaction as its effect and skip duplicates, read the current state from the provider's API instead of trusting the event order, acknowledge quickly and do slow work in the background, and reconcile access against payments daily. See [the technical floor](#the-technical-floor-you-cannot-skip).
</details>

## Sources & Further Reading

- **Rob Fitzpatrick, *The Mom Test*** (2013): how to talk to customers about their past behaviour instead of your idea, and how to recognise a real commitment.
- **Eric Ries, *The Lean Startup*** (2011): the build–measure–learn loop, the minimum viable product, and validated learning.
- **Clayton M. Christensen, Taddy Hall, Karen Dillon and David S. Duncan, *Competing Against Luck*** (2016): jobs to be done, the framing behind "the competitor is the workaround".
- **Gabriel Weinberg and Justin Mares, *Traction*** (2015): testing distribution channels cheaply and focusing on the one that works.
- **Madhavan Ramanujam and Georg Tacke, *Monetizing Innovation*** (2016): talking about willingness to pay before you design the product.
- **Alistair Croll and Benjamin Yoskovitz, *Lean Analytics*** (2013): choosing the metric that matters at each stage of a product.
- **Marty Cagan, *Inspired***: product discovery inside a company, and how product teams decide what to build.
- **Your payment provider's webhook documentation.** Retries, ordering and signature verification differ between providers; read the documentation for the one you use.
- **In this book:** [Chapter 32: The AI-Native Developer](#chapter-32-the-ai-native-developer-thriving-in-the-ai-era) (why judgment gains value as code gets cheaper); [Chapter 39: Discovery and Diagnosis](#chapter-39-discovery-and-diagnosis) and [Chapter 41: Recommendations, Proposals and Estimates](#chapter-41-recommendations-proposals-and-estimates) (finding the need, deciding under uncertainty); [Chapter 43: Positioning and Public Proof](#chapter-43-positioning-and-public-proof) (writing that reaches people); [Chapter 44: The Forward Deployed Engineer](#chapter-44-the-forward-deployed-engineer) (owning a customer's outcome); [Chapter 26: Delivery and Platform](#chapter-26-delivery-and-platform) (feature flags and A/B tests); [Chapter 31: Compliance, Data Privacy & Cloud Cost (FinOps)](#chapter-31-compliance-data-privacy-cloud-cost-finops) (cost and personal data); [Chapter 37: The Story Bank & Evidence Portfolio](#chapter-37-the-story-bank-evidence-portfolio) (turning results into stories).
