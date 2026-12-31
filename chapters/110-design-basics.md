# Chapter 10: Design Basics

This chapter is about design judgment: the force that pushes you toward a design, the cost the design extracts, and the point at which the cure becomes worse than the disease.

Every rule here is a bet on where the next change will land: it gathers the code that changes for one reason into one place, behind a seam, and the indirection is repaid only if that change actually comes.

The depth of the architecture sections — DDD, CQRS, vertical slices, monoliths and microservices — is [Chapter 21: Architecture](#chapter-21-architecture).

## Principles: The Foundation Under the Patterns

Patterns are specific moves; principles are the strategy that tells you which move to make. If you internalize the principles, most patterns become obvious — and, just as importantly, you learn when *not* to reach for one.

### SOLID

Five principles that together push you toward code that is easy to change.

**S — Single Responsibility Principle.** A class should have one reason to change. Put differently: it should answer to one stakeholder or concern.

```csharp
// BEFORE: this class has three reasons to change — report format,
// business rules, and delivery mechanism all live together.
public class InvoiceService
{
    public decimal CalculateTotal(Invoice inv) { /* business rules */ return 0; }
    public string RenderPdf(Invoice inv) { /* formatting */ return ""; }
    public void SendEmail(Invoice inv) { /* delivery */ }
}

// AFTER: each concern is separable and independently testable.
public class InvoiceCalculator { public decimal CalculateTotal(Invoice inv) => 0; }
public class InvoicePdfRenderer { public string Render(Invoice inv) => ""; }
public class InvoiceEmailSender { public void Send(Invoice inv) { } }
public record Invoice;
```

When the PDF library changes, only the renderer changes. When tax rules change, only the calculator changes. That isolation is the whole point.

**O — Open/Closed Principle.** Software should be open for extension but closed for modification — you should add behavior by adding code, not editing existing, tested code.

```csharp
// BEFORE: every new shipping method edits this switch. Closed for extension.
public decimal Cost(string method, Order o) => method switch
{
    "standard" => 5m,
    "express"  => 15m,
    _ => throw new ArgumentException()
};

// AFTER: the Strategy pattern (below). A new method = a new class.
// The calculator is never touched again.
```

Open/Closed is *why* Strategy, Decorator, and Factory exist. When you add a case to a `switch` for the third time, that's the principle telling you to refactor.

**L — Liskov Substitution Principle.** Subtypes must be usable anywhere their base type is expected, without surprising the caller. A derived class must honor the base class's contract.

```csharp
// VIOLATION: Square "is a" Rectangle mathematically, but overriding the
// setters to keep sides equal breaks code that sets width and height
// independently and expects them to stay independent.
public class Rectangle { public virtual int Width { get; set; } public virtual int Height { get; set; } }
public class Square : Rectangle
{
    public override int Width { set { base.Width = base.Height = value; } }
    public override int Height { set { base.Width = base.Height = value; } }
}
// A test expecting (w=5, set h=4 => area 20) suddenly gets 16. The subtype lied.
```

The fix is usually to rethink the hierarchy (composition, or a shared `IShape` interface) rather than force an "is-a" that isn't behaviorally true. LSP is a warning about inheritance abused for code reuse.

**I — Interface Segregation Principle.** Don't force clients to depend on methods they don't use. Prefer many small, focused interfaces over one fat one.

```csharp
// BEFORE: a printer that only prints is forced to implement scanning and faxing.
public interface IMachine { void Print(); void Scan(); void Fax(); }

// AFTER: split by capability; a class implements only what it truly does.
public interface IPrinter { void Print(); }
public interface IScanner { void Scan(); }
// A simple printer implements IPrinter alone; a multifunction device implements both.
```

Fat interfaces spread coupling: a change to `Fax()` recompiles and re-tests every implementer, even ones that stubbed it with `throw new NotImplementedException()` — itself an LSP violation waiting to happen.

**D — Dependency Inversion Principle.** High-level modules should depend on abstractions, not on low-level concrete details; both depend on abstractions.

```csharp
// BEFORE: the high-level order logic is welded to a concrete SMTP class.
public class OrderProcessor
{
    private readonly SmtpEmailSender _sender = new();  // hard dependency
}

// AFTER: depend on an abstraction, injected in. The concrete type is chosen
// at composition time, and tests substitute a fake freely.
public class OrderProcessor
{
    private readonly IEmailSender _sender;
    public OrderProcessor(IEmailSender sender) => _sender = sender;
}
public interface IEmailSender { void Send(string to, string body); }
```

Dependency Inversion is the principle behind the entire .NET [dependency injection](#dependency-injection) system (Chapter 3). Every constructor that takes an interface instead of a `new`-ed concrete class is applying it. This is the principle that makes all the others practical.

### The Rest of the Toolkit

- **DRY (Don't Repeat Yourself):** Every piece of *knowledge* should have one authoritative representation. Note "knowledge," not "text" — two methods that look identical but change for different reasons are *not* a violation, and merging them creates false coupling. Over-eager DRY is a real senior-level mistake; sometimes a little duplication is cheaper than the wrong abstraction.
- **KISS (Keep It Simple, Stupid):** Prefer the simplest solution that works. The clever one-liner you're proud of is a liability the next reader must decode.
- **YAGNI (You Aren't Gonna Need It):** Don't build for imagined future requirements. The abstraction you add "just in case" is usually the wrong one when the case finally arrives — and pure cost until then. This is the principle that reins in pattern overuse.
- **Separation of Concerns:** Different aspects of a system — UI, business logic, data access — belong in different modules. Layered and clean architectures, at the end of this chapter, are this principle scaled up.
- **Law of Demeter (principle of least knowledge):** A method should talk only to its immediate collaborators, not reach through them. `order.Customer.Address.Country.Code` is a "train wreck" that couples you to the whole object graph; ask the nearest object for what you need instead. (LINQ chains are a deliberate exception — they operate on one pipeline, not a web of distinct objects.)
- **Composition over Inheritance:** Prefer assembling behavior from small, injected parts over deep inheritance trees. Inheritance is rigid — it's decided at compile time, exposes you to fragile-base-class problems, and forces the whole contract of the parent onto the child. Composition (the engine behind Strategy, Decorator, and DI) is flexible and testable. When you're about to write `class X : Y` for code reuse rather than a true "is-a" relationship, stop and ask whether X should instead *have* a Y.

### SRP and Separation of Concerns Are Different Rules

The two are confused because they usually point the same way, but they measure different things. SRP is measured in *reasons to change*: who would ask for an edit to this class? Separation of Concerns is measured in *kinds of work*: are HTTP, business rules and data access kept in different places, so each can be understood and replaced on its own?

| | Single Responsibility Principle | Separation of Concerns |
|---|---|---|
| Unit | A class or module | A system, layer or feature |
| Splits by | Source of change (one stakeholder, one rule set) | Kind of work (presentation, domain, persistence, transport) |
| The question to ask | "Who would ask me to change this, and how many of them are there?" | "Is this code doing two different kinds of job?" |
| How it fails | One class edited for unrelated reasons, each edit risking the others | SQL in a controller, HTTP status codes in the domain, business rules in the UI |
| At a larger scale | Cohesive modules | [Layered](#layered-n-tier-architecture) and [Clean](#clean-onion-and-hexagonal-architecture) architectures |

Code can satisfy one and break the other, which is the quickest way to show you know the difference.

```csharp
// Application layer, no SQL and no HTTP: Separation of Concerns holds.
// Three reasons to change: the discount rule, the loyalty programme and the confirmation email.
public sealed class OrderService(IOrderRepository orders, IEmailSender email)
{
    public async Task PlaceAsync(PlacedOrder order)
    {
        order.Total = order.Lines.Sum(l => l.Price * l.Quantity) * (order.IsFirstOrder ? 0.9m : 1m);
        order.LoyaltyPoints = (int)(order.Total / 10);
        await orders.AddAsync(order);
        await email.SendAsync(order.CustomerEmail, $"Order {order.Id} confirmed");
    }
}
```

```csharp
// One reason to change (how a tax rate is looked up), so SRP holds.
// HTTP, SQL and the not-found rule share one lambda, so SoC does not.
app.MapGet("/tax-rate/{country}", async (string country, NpgsqlConnection db) =>
    await db.QuerySingleOrDefaultAsync<decimal?>(
        "SELECT rate FROM tax_rates WHERE country = @country", new { country })
        is decimal rate ? Results.Ok(rate) : Results.NotFound());
```

The first needs splitting: marketing, the loyalty team and whoever owns the email template will each edit it. The second may be fine as it is. A single read with no business logic is the case [vertical slices](#vertical-slice-architecture) (Chapter 21) accept on purpose, and adding a repository and a service around one query is YAGNI ignored. It becomes a problem when a second rule arrives and lands in the same lambda.

**The one-sentence answer:** SRP keeps one class answerable to one source of change; Separation of Concerns keeps different kinds of work in different places, at every scale from a method to a system.

### Design by Contract: Preconditions, Postconditions, Invariants

Every method has a contract, written down or not, with three parts:

- **Preconditions:** what the caller must guarantee before the call (`seats > 0`, the order isn't already paid).
- **Postconditions:** what the method guarantees when it returns normally (the seat count went up by exactly `seats`).
- **Invariants:** what is true of an object between any two public calls (booked seats never exceed capacity).

The value of naming them is that they assign blame. A broken precondition is the caller's bug; a broken postcondition or invariant is this class's bug. That decides what to throw and where to look. Bertrand Meyer built the idea into the Eiffel language, where contracts are checked at run time.

.NET has no contract checker today. `System.Diagnostics.Contracts` still exists, but its methods are marked `[Conditional("CONTRACTS_FULL")]`, so the compiler removes every call unless that symbol is defined, and the rewriter that made them work was never ported to .NET Core. The contract is expressed with ordinary tools instead:

```csharp
public sealed class Reservation
{
    public int Capacity { get; }
    public int Seats { get; private set; }

    public Reservation(int capacity)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(capacity);   // precondition on the argument
        Capacity = capacity;
    }

    public void Book(int seats)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(seats);      // precondition: the caller's bug
        if (Seats + seats > Capacity)                                  // precondition on the object's state
            throw new InvalidOperationException("Not enough seats left.");

        Seats += seats;

        Debug.Assert(Seats <= Capacity, "Invariant broken: more seats booked than exist.");
    }
}
```

| Contract part | How it's expressed in .NET |
|---|---|
| Precondition on an argument | A [guard clause](#null-object-guard-clauses-brief) throwing `ArgumentException` or one of its subtypes; nullable reference types move the null check to compile time |
| Precondition on the object's state | `InvalidOperationException`: the argument is fine, but the object can't accept the call now |
| Invariant | A type that can't be built invalid: validate in the constructor, no public setters, change state only through methods that keep it true (see [the value object refactoring](#a-worked-refactoring-primitive-obsession-value-object)) |
| Postcondition | Unit tests, which check it from outside; `Debug.Assert` for internal assumptions |

> **Gotcha.** `Debug.Assert` is marked `[Conditional("DEBUG")]`, so Release builds remove the call and its argument entirely. Use it only for "this can't happen unless this class has a bug", never to validate input: in production the check doesn't exist.

Contracts also give Liskov substitution its precise form: a subtype may *weaken* a precondition (accept more) and *strengthen* a postcondition (promise more), never the reverse. The `Square` in [SOLID](#solid) breaks the setter's postcondition: after setting `Width`, `Height` should be unchanged, and it isn't.

### GRASP: Who Should Own This Responsibility?

SOLID tells you whether a design is healthy; GRASP (General Responsibility Assignment Software Patterns, from Craig Larman's *Applying UML and Patterns*) answers the question you face first: *which class should do this?* Most of its nine principles appear elsewhere in this chapter under other names, so GRASP is mainly a vocabulary for decisions you already make.

| Principle | The question it answers | Where you've met it |
|---|---|---|
| Information Expert | Give the work to the class that has the data it needs | A rich domain model: `order.Total`, not a service summing `order.Lines` |
| Creator | B creates A when B contains A, or holds the data to initialize it | `order.AddLine(...)` creates the `OrderLine`; a factory when creation gets complex |
| Controller | Which object first receives a system operation from the UI or the API? | A thin controller or endpoint handing over to an application service or a handler |
| Low Coupling | Assign work so that a change touches few classes | Dependency Inversion, the Law of Demeter |
| High Cohesion | Keep each class's work focused and related | SRP |
| Polymorphism | Behaviour varies by type: let the types carry it, not a `switch` | Open/Closed, [Strategy](#strategy) |
| Pure Fabrication | Invent a class that isn't in the domain when that keeps the domain cohesive | [Repositories](#repository-unit-of-work), `IEmailSender` |
| Indirection | Put an intermediary between two things to decouple them | [Mediator](#mediator), [Adapter](#adapter), every injected interface |
| Protected Variations | Wrap a known point of change behind a stable interface | An adapter around a payment provider, the [Options pattern](#options-pattern) |

```csharp
public sealed class Order
{
    private readonly List<OrderLine> _lines = [];

    // Information Expert: the object that holds the lines computes the total.
    public decimal Total => _lines.Sum(l => l.UnitPrice * l.Quantity);

    // Creator: Order contains its lines, so Order creates them.
    public void AddLine(Product product, int quantity) =>
        _lines.Add(new OrderLine(product.Id, product.Price, quantity));
}

public sealed record OrderLine(int ProductId, decimal UnitPrice, int Quantity);
public sealed record Product(int Id, decimal Price);
```

> **Pitfall:** Protected Variations is YAGNI's opposite number, and the two are reconciled by evidence. Wrap the variation you know is coming (a second payment provider is in the contract, the tax rules change every year), not every variation you can imagine. An interface around something that never changes is indirection you pay for on every read.

## What a Design Pattern Actually Is

A design pattern is a named, reusable solution to a recurring design problem.

A pattern is a *record of a trade-off that someone made enough times to give it a name*. When you say "Strategy pattern," you are not describing a class hierarchy — you are describing a decision to trade a little indirection for the ability to swap an algorithm at runtime. The class hierarchy is just the shape that decision leaves in the code.

This reframing matters because it tells you how to learn patterns. Do not memorize the UML. Memorize the *problem* each pattern solves and the *price* it charges. Then, when you meet that problem in the wild, the pattern will suggest itself.

Patterns also give teams a shared vocabulary. When a colleague says "let's put a decorator around the repository to add caching," a whole design communicates in eight words. That compression is real value — it is the reason patterns are worth learning even for developers who could invent the solutions themselves.

### The Danger of Overusing Patterns

**Most code does not need a pattern, and reaching for one prematurely is a form of harm.**

The failure mode has a name in the community — "pattern-itis" or "architecture astronautics." It looks like this: a developer learns the patterns, gets excited, and starts seeing them everywhere. A simple `if/else` becomes a Strategy with three classes and a factory. A two-method service grows an interface, an abstract base, and a decorator "for flexibility." Six months later, tracing a single request means opening eleven files, and nobody can find where the actual work happens.

The right mental model: patterns are a response to *pain you already feel*, not insurance against pain you imagine. Write the simple version first. When it starts to hurt — when you find yourself editing the same `switch` in five places, when a class has grown three unrelated reasons to change — *then* refactor toward the pattern that relieves that specific pain. This is why patterns are best learned alongside refactoring: they are destinations, and refactoring is the road.

## Creational Patterns

Creational patterns are about *how objects come into existence*. The common thread: they decouple the code that uses an object from the code that decides which concrete object to create and how to wire it up.

### Factory Method

The Factory Method pattern defines a method whose job is to create an object, deferring the decision of *which* concrete type to a subclass or to configuration. The calling code depends only on the abstraction.

The problem it solves: you have code that needs an object, but the exact type depends on context, and you do not want `new SomeConcreteClass()` scattered through your business logic. A raw `new` welds your code to a specific implementation; a factory method inserts a seam.

```csharp
public interface INotification
{
    Task SendAsync(string recipient, string message);
}

public sealed class EmailNotification : INotification
{
    public Task SendAsync(string recipient, string message) =>
        Console.Out.WriteLineAsync($"Email to {recipient}: {message}");
}

public sealed class SmsNotification : INotification
{
    public Task SendAsync(string recipient, string message) =>
        Console.Out.WriteLineAsync($"SMS to {recipient}: {message}");
}

// The factory method encapsulates the choice.
public static class NotificationFactory
{
    public static INotification Create(NotificationChannel channel) => channel switch
    {
        NotificationChannel.Email => new EmailNotification(),
        NotificationChannel.Sms   => new SmsNotification(),
        _ => throw new ArgumentOutOfRangeException(nameof(channel))
    };
}

public enum NotificationChannel { Email, Sms }
```

The caller writes `NotificationFactory.Create(channel)` and receives an `INotification`. It has no idea `SmsNotification` exists. If you later add a `PushNotification`, exactly one place changes.

> **Best practice for .NET:** In an application wired with dependency injection, you rarely write hand-rolled static factories like this. The DI container *is* your factory. For runtime selection among registered services, inject `IEnumerable<INotification>` or use the keyed services introduced in .NET 8 (`services.AddKeyedScoped<INotification, EmailNotification>("email")`). Hand-written factories still earn their place when creation logic is genuinely complex or lives in a library that shouldn't depend on a container.

### Abstract Factory (brief)

Where Factory Method creates one product, Abstract Factory creates *families* of related products that must be used together. The classic example is a cross-platform UI toolkit: a `WindowsWidgetFactory` produces a `WindowsButton` and a `WindowsCheckbox`, while a `MacWidgetFactory` produces the Mac equivalents, and you never accidentally mix a Windows button with a Mac checkbox because a single factory hands you the whole consistent set. In practice this pattern is heavy; you meet it in framework code (ADO.NET's `DbProviderFactory` is a real example) far more than you write it yourself.

### Builder

The Builder pattern separates the *construction* of a complex object from its *representation*, letting you assemble an object step by step. It shines when an object has many optional parameters, when construction order or validation matters, or when you want an immutable result built through a fluent, readable sequence.

The pain it addresses is the "telescoping constructor" — a constructor with eight parameters, half of them optional, where callers write `new Report(null, null, true, null, false, ...)` and nobody can tell what the arguments mean.

```csharp
public sealed class EmailMessage
{
    public string From { get; }
    public IReadOnlyList<string> To { get; }
    public string Subject { get; }
    public string Body { get; }
    public bool IsHtml { get; }
    public IReadOnlyList<string> Attachments { get; }

    private EmailMessage(string from, List<string> to, string subject,
                         string body, bool isHtml, List<string> attachments)
    {
        From = from; To = to; Subject = subject;
        Body = body; IsHtml = isHtml; Attachments = attachments;
    }

    public sealed class Builder
    {
        private string _from = "";
        private readonly List<string> _to = new();
        private string _subject = "";
        private string _body = "";
        private bool _isHtml;
        private readonly List<string> _attachments = new();

        public Builder From(string address) { _from = address; return this; }
        public Builder AddRecipient(string address) { _to.Add(address); return this; }
        public Builder WithSubject(string subject) { _subject = subject; return this; }
        public Builder WithHtmlBody(string html) { _body = html; _isHtml = true; return this; }
        public Builder WithTextBody(string text) { _body = text; _isHtml = false; return this; }
        public Builder Attach(string path) { _attachments.Add(path); return this; }

        public EmailMessage Build()
        {
            if (_from.Length == 0) throw new InvalidOperationException("Sender is required.");
            if (_to.Count == 0) throw new InvalidOperationException("At least one recipient is required.");
            return new EmailMessage(_from, _to, _subject, _body, _isHtml, _attachments);
        }
    }
}

// Usage reads like a sentence:
var email = new EmailMessage.Builder()
    .From("noreply@shop.com")
    .AddRecipient("customer@example.com")
    .WithSubject("Your order shipped")
    .WithHtmlBody("<h1>On its way!</h1>")
    .Attach("invoice.pdf")
    .Build();
```

Each method returns `this`, enabling the fluent chain. `Build()` is the single choke point where invariants are validated, so an `EmailMessage` cannot exist in an invalid state.

> **Modern C# note:** For simple cases, C# often gives you the builder's benefits for free. Object initializers with `required` and `init` properties (`new EmailMessage { From = "...", To = [...] }`) handle optional-and-readable construction without a builder class. Records with `with` expressions cover immutable copies. Reserve a full builder for when construction involves real logic — conditional steps, accumulation, staged validation — not merely for setting properties. You already use builders constantly, by the way: `WebApplication.CreateBuilder(args)` and `StringBuilder` are exactly this pattern.

### Singleton

The Singleton pattern ensures a class has exactly one instance and provides a global point of access to it. It is the most famous pattern and, in modern .NET, the one you should almost never implement by hand.

Here is the classic thread-safe form using `Lazy<T>`, so you recognize it:

```csharp
public sealed class ConfigurationCache
{
    private static readonly Lazy<ConfigurationCache> _instance =
        new(() => new ConfigurationCache());

    public static ConfigurationCache Instance => _instance.Value;

    private ConfigurationCache() { /* expensive one-time load */ }

    public string? Get(string key) => /* ... */ null;
}
```

`Lazy<T>` gives you thread-safe, lazy initialization for free — no double-checked locking to get subtly wrong. The private constructor prevents anyone from calling `new`.

Now the reasons this pattern has a bad reputation:

> **Pitfalls of Singleton:**
> - **It is global mutable state in disguise.** Any code, anywhere, can reach `ConfigurationCache.Instance` and mutate it. That is invisible coupling — the dependency does not appear in any constructor or method signature.
> - **It destroys testability.** You cannot substitute a fake in a unit test, because the dependency is hard-wired via a static property rather than injected. Tests also leak state into one another through the shared instance.
> - **Lifetime is tied to the process, not to a scope.** In a web app you frequently want "one per request," which a static singleton cannot express.

> **Best practice: prefer DI-managed lifetime over the Singleton pattern.** Register the type with singleton *lifetime* ([Service lifetimes](#service-lifetimes) in Chapter 3) and let the container hand it out: `services.AddSingleton<IConfigurationCache, ConfigurationCache>()`. You get the single-instance guarantee, but the dependency is now explicit in constructors, fully mockable, and free of global static access. The *lifetime* is what you wanted; the *global access point* was never a feature — it was a liability. Reserve the hand-rolled Singleton for the rare cases where no container is available.

### Prototype (brief)

The Prototype pattern creates new objects by *cloning* an existing instance rather than constructing from scratch, useful when construction is expensive or when you want a copy of a configured object. In C# this maps to copy constructors, `ICloneable` (best avoided — its shallow/deep contract is ambiguous), or, most idiomatically, [records with `with` expressions](#records-value-equality-and-with-expressions) (Chapter 1): `var modified = original with { Status = "Revised" };` produces a shallow clone with one property changed. That single language feature has made the explicit Prototype pattern nearly invisible in modern C#.

## Structural Patterns

Structural patterns are about *composition* — how you assemble objects and classes into larger structures while keeping those structures flexible.

### Adapter

The Adapter pattern wraps an incompatible interface in one your code expects, letting classes that couldn't otherwise cooperate work together. It is the electrical plug adapter of software: the appliance and the socket are both fine, they just don't fit, so you insert a thin thing between them.

You reach for Adapter constantly when integrating third-party libraries or legacy code. Your application defines the interface it *wants*; the adapter translates that to the interface the external code *offers*.

```csharp
// What our application wants to depend on.
public interface IPaymentGateway
{
    Task<bool> ChargeAsync(decimal amount, string currency, string cardToken);
}

// A third-party SDK we don't control — awkward, differently named API.
public sealed class StripeSdkClient
{
    public Task<StripeChargeResult> CreateChargeAsync(long amountInCents, string curr, string source)
        => Task.FromResult(new StripeChargeResult { Succeeded = true });
}
public sealed class StripeChargeResult { public bool Succeeded { get; set; } }

// The adapter: speaks our language on the outside, Stripe's on the inside.
public sealed class StripePaymentAdapter : IPaymentGateway
{
    private readonly StripeSdkClient _stripe;
    public StripePaymentAdapter(StripeSdkClient stripe) => _stripe = stripe;

    public async Task<bool> ChargeAsync(decimal amount, string currency, string cardToken)
    {
        long cents = (long)(amount * 100);                    // translate units
        var result = await _stripe.CreateChargeAsync(cents, currency, cardToken);
        return result.Succeeded;                              // translate the result shape
    }
}
```

Your domain code depends on `IPaymentGateway` and never sees Stripe. Swap to PayPal by writing a `PayPalPaymentAdapter` — no business logic changes. The adapter also becomes the one place unit conversions and quirks live, keeping that mess quarantined.

### Decorator

The Decorator pattern attaches new behavior to an object by wrapping it in another object that shares the same interface. Because the wrapper implements the same interface, callers can't tell the difference — and you can stack decorators to layer behavior, each one adding a slice of responsibility.

This is one of the most valuable patterns in the .NET world, and it maps directly onto things you already use. It is the answer to "I want to add caching / logging / retries to this service without touching the service itself" — a direct application of the Open/Closed Principle.

```csharp
public interface IProductRepository
{
    Task<Product?> GetByIdAsync(int id);
}

public sealed class SqlProductRepository : IProductRepository
{
    public async Task<Product?> GetByIdAsync(int id)
    {
        // hit the database
        await Task.Delay(50);
        return new Product(id, "Widget");
    }
}

// A decorator: same interface, wraps another instance, adds caching.
public sealed class CachingProductRepository : IProductRepository
{
    private readonly IProductRepository _inner;
    private readonly IMemoryCache _cache;

    public CachingProductRepository(IProductRepository inner, IMemoryCache cache)
    {
        _inner = inner;
        _cache = cache;
    }

    public async Task<Product?> GetByIdAsync(int id)
    {
        if (_cache.TryGetValue(id, out Product? cached))
            return cached;

        var product = await _inner.GetByIdAsync(id);
        if (product is not null)
            _cache.Set(id, product, TimeSpan.FromMinutes(5));
        return product;
    }
}

public record Product(int Id, string Name);
```

The `CachingProductRepository` *has an* `IProductRepository` and *is an* `IProductRepository`. It adds caching and delegates the real work inward. You could wrap that in turn with a `LoggingProductRepository`, then a `RetryingProductRepository`, composing behavior like layers of an onion. Each class has exactly one reason to change.

> **Relate to ASP.NET Core:** The [middleware pipeline](#the-middleware-pipeline-request-lifecycle) (Chapter 5) is the Decorator pattern (combined with Chain of Responsibility) operating on the HTTP request. Each middleware wraps the next, optionally doing work before and after calling `await _next(context)`. When you write authentication, logging, or exception-handling middleware, you are decorating the request pipeline.

> **DI decoration:** The built-in container has no first-class decorator registration, which is why the **Scrutor** library is near-ubiquitous: `services.Decorate<IProductRepository, CachingProductRepository>()`. It registers the decorator so the container injects the inner implementation automatically. This is the idiomatic way to add cross-cutting concerns to a service in .NET without editing the service.

### The Rest, Briefly

- **Facade** provides a single simplified interface over a complicated subsystem. When you write an `OrderService` with a `PlaceOrder` method that internally coordinates inventory, payment, and shipping, that service is a facade. It reduces the surface area callers must understand.
- **Proxy** provides a stand-in that controls access to another object — for lazy loading, access control, or remoting. EF Core's lazy-loading proxies and the `HttpClient`-based typed clients that talk to remote services are proxies. It looks structurally like Decorator, but the *intent* differs: Proxy controls access to the same conceptual object; Decorator adds behavior to it.
- **Composite** lets you treat individual objects and groups of objects uniformly through a shared interface — a file-system tree where a folder and a file both expose `GetSize()`. Reach for it whenever you model recursive part-whole hierarchies.
- **Bridge** separates an abstraction from its implementation so the two can vary independently, avoiding a combinatorial explosion of subclasses. It is rare in application code; think of it when you notice you'd otherwise need `RedButton`, `BlueButton`, `RedCheckbox`, `BlueCheckbox`... and want to split "shape" from "color."
- **Flyweight** shares immutable state between many objects to save memory when you have a huge number of similar instances. .NET's string interning is a flyweight. You'll rarely implement it outside of performance-critical scenarios like rendering or game engines.

## Behavioral Patterns

Behavioral patterns are about *how objects communicate and how responsibility is assigned* — the algorithms and flows of control between collaborating objects.

### Strategy

The Strategy pattern defines a family of interchangeable algorithms behind a common interface and makes them swappable at runtime. It is the antidote to the sprawling `switch` statement that keeps growing new cases.

The problem: you have several ways to do one thing (calculate shipping, compress a file, rank search results), the choice varies, and you don't want that choice tangled into one giant conditional that everyone has to edit.

```csharp
public interface IShippingStrategy
{
    decimal CalculateCost(Order order);
}

public sealed class StandardShipping : IShippingStrategy
{
    public decimal CalculateCost(Order order) => 5.00m + order.Weight * 0.50m;
}

public sealed class ExpressShipping : IShippingStrategy
{
    public decimal CalculateCost(Order order) => 15.00m + order.Weight * 1.20m;
}

public sealed class FreeShipping : IShippingStrategy
{
    public decimal CalculateCost(Order order) => 0m;
}

public sealed class ShippingCalculator
{
    private readonly IShippingStrategy _strategy;
    public ShippingCalculator(IShippingStrategy strategy) => _strategy = strategy;
    public decimal Calculate(Order order) => _strategy.CalculateCost(order);
}

public record Order(decimal Weight);
```

Adding "overnight shipping" means writing one new class — the existing strategies and the calculator are untouched (Open/Closed again). Note that a strategy with a single method is really just a function; in C# you can often pass a `Func<Order, decimal>` instead of defining an interface. Use the interface when the strategy is stateful, has multiple methods, or needs DI registration; use the delegate when it's genuinely one function.

### Observer

The Observer pattern lets an object (the subject) notify a list of dependents (observers) automatically when its state changes, without the subject knowing who they are. It is publish-subscribe at the object level.

You almost never implement raw Observer in C#, because the language and framework give you three built-in expressions of it:

1. **Events and delegates** — the classic `event EventHandler` mechanism is Observer baked into the language. `button.Click += OnClick` subscribes an observer.
2. **`IObservable<T>` / `IObserver<T>`** — the reactive interfaces in the BCL, the foundation of Reactive Extensions (Rx.NET) for composing asynchronous event streams with LINQ-style operators.
3. **Message/event buses** — `INotificationHandler` in MediatR, or a domain-event dispatcher, is Observer at the application level.

```csharp
public sealed class StockTicker
{
    // The 'event' keyword IS the Observer pattern in C#.
    public event Action<string, decimal>? PriceChanged;

    public void UpdatePrice(string symbol, decimal price)
        => PriceChanged?.Invoke(symbol, price);   // notify all observers
}

// Observers subscribe without the ticker knowing anything about them.
var ticker = new StockTicker();
ticker.PriceChanged += (sym, price) => Console.WriteLine($"Logger: {sym} = {price}");
ticker.PriceChanged += (sym, price) => { /* update a dashboard */ };
ticker.UpdatePrice("MSFT", 425.30m);
```

> **Pitfall:** A subject keeps every subscriber alive until it unsubscribes: the classic .NET event leak, explained in [Events: Delegates with Guardrails](#events-delegates-with-guardrails) (Chapter 1). `IObservable<T>` builds the fix into the API: subscribing returns an `IDisposable` you dispose to unsubscribe.

### Mediator

The Mediator pattern introduces an object that encapsulates how a set of objects interact, so those objects no longer refer to each other directly — they talk *through* the mediator. It turns a tangled many-to-many web of dependencies into a tidy hub-and-spoke.

In .NET this pattern is synonymous with the **MediatR** library, which most teams use to implement CQRS-style request handling (CQRS itself is in [Chapter 21](#chapter-21-architecture)). Instead of a controller depending on five services, it depends on one `IMediator` and sends a request; MediatR routes it to the single handler that knows how to process it.

```csharp
// A request (the message) — carries data, knows nothing about its handler.
public record GetCustomerByIdQuery(int CustomerId) : IRequest<CustomerDto>;

// The handler — the only thing that knows how to satisfy this request.
public sealed class GetCustomerByIdHandler : IRequestHandler<GetCustomerByIdQuery, CustomerDto>
{
    private readonly ICustomerRepository _repo;
    public GetCustomerByIdHandler(ICustomerRepository repo) => _repo = repo;

    public async Task<CustomerDto> Handle(GetCustomerByIdQuery request, CancellationToken ct)
    {
        var customer = await _repo.GetByIdAsync(request.CustomerId);
        return new CustomerDto(customer.Id, customer.Name);
    }
}

// The controller depends on ONE thing, the mediator.
[ApiController, Route("customers")]
public sealed class CustomersController : ControllerBase
{
    private readonly IMediator _mediator;
    public CustomersController(IMediator mediator) => _mediator = mediator;

    [HttpGet("{id}")]
    public async Task<CustomerDto> Get(int id) =>
        await _mediator.Send(new GetCustomerByIdQuery(id));
}

public record CustomerDto(int Id, string Name);
```

The controller and handler are fully decoupled — neither references the other's type. MediatR's pipeline behaviors also let you insert cross-cutting concerns (validation, logging, transactions) around every request, which is Chain of Responsibility layered on top of Mediator.

> **Overuse warning:** MediatR is popular to the point of cargo-culting. For a CRUD app with thin controllers, routing everything through an in-memory mediator can add ceremony — an extra request class and handler class per operation — without buying decoupling you actually need. Use it when the indirection pays for itself: many handlers, cross-cutting pipeline behaviors, or a genuine desire to keep the transport (controllers) ignorant of the application layer. A three-endpoint service does not need it.

> **A note on licensing:** In April 2025, MediatR's maintainer (Jimmy Bogard) announced that MediatR and AutoMapper are moving to commercial licensing to fund their maintenance — existing versions remain under their open-source licenses, but new major versions are commercial. The practical consequence: the default of "just add MediatR" now deserves a license check, which only strengthens the advice above to ask whether you need the library at all. Hand-rolled handler interfaces plus DI cover most MediatR use, and a still-free library like **Wolverine** (MIT-licensed as of v4) is a fuller alternative; for mapping, manual code or the MIT-licensed, source-generated **Mapperly** are solid alternatives.

### The Rest, Briefly

- **Command** encapsulates a request as an object, letting you parameterize, queue, log, and undo operations. A MediatR request is a command; so is any `ICommand` you push onto a queue. Undo/redo stacks are the canonical use.
- **Template Method** defines the skeleton of an algorithm in a base class and lets subclasses override specific steps. ASP.NET's `ControllerBase` and many framework base classes use it. It's the inheritance-based cousin of Strategy (which favors composition).
- **Chain of Responsibility** passes a request along a chain of handlers until one handles it. This *is* the ASP.NET Core middleware pipeline: each component decides whether to handle the request, short-circuit, or pass it to the next. It's also how MediatR pipeline behaviors and message-processing pipelines work.
- **State** lets an object alter its behavior when its internal state changes, by delegating to a state object — cleaner than a giant `switch (_state)` scattered across methods. Order lifecycles (Pending → Paid → Shipped) are the classic fit.
- **Visitor** separates an algorithm from the object structure it operates on, letting you add new operations without modifying the objects. It's powerful but notoriously verbose; you meet it in compilers and expression-tree processing. C# pattern matching (`switch` on type) often replaces it more readably.
- **Iterator** provides sequential access to elements without exposing the underlying structure. This is `IEnumerable<T>` / `IEnumerator<T>`, and `yield return` is the language giving you iterators for free. You use this pattern every time you write `foreach`.
- **Memento** captures an object's internal state so it can be restored later, without violating encapsulation. Undo systems and snapshots use it.

## Enterprise & Application Patterns

These aren't in the original GoF catalog, but they dominate day-to-day .NET architecture. The heavier ones, Specification and CQRS, are in [Chapter 21](#chapter-21-architecture).

### Repository & Unit of Work

The Repository pattern abstracts data access behind a collection-like interface (`GetById`, `Add`, `Remove`), so business logic doesn't know whether data lives in SQL, a document store, or memory. Unit of Work tracks a set of changes and commits them as a single atomic transaction.

```csharp
public interface IOrderRepository
{
    Task<Order?> GetByIdAsync(int id);
    Task AddAsync(Order order);
    void Remove(Order order);
}

public interface IUnitOfWork
{
    IOrderRepository Orders { get; }
    Task<int> SaveChangesAsync();   // commit everything atomically
}
```

> **The great Repository-over-EF-Core debate.** EF Core's `DbContext` is *already* a Unit of Work (it tracks changes and commits them via `SaveChanges`, as [DbContext and Change Tracking](#dbcontext-and-change-tracking) in Chapter 7 shows), and `DbSet<T>` is *already* a repository (a queryable collection abstraction). So wrapping EF Core in your own repository and unit-of-work layer often means building an abstraction over an abstraction.

Arguments **against** adding your own repository over EF Core:
- It frequently leaks. To keep things efficient you end up exposing `IQueryable`, which drags EF's semantics right back through your "abstraction."
- Generic `Repository<T>` implementations tend toward a lowest-common-denominator API that either hides EF's powerful features (projections, `Include`, split queries) or re-exposes them awkwardly.
- The stated benefit — "we can swap the database" — almost never happens, and if it did, the query differences would break your abstraction anyway.

Arguments **for**:
- **Testability and boundary clarity** in a clean/hexagonal architecture: the domain layer depends on `IOrderRepository`, not on EF Core, keeping infrastructure out of the core.
- It gives you a home for **named, intention-revealing queries** (`GetOverdueOrdersAsync`) instead of duplicating LINQ across the app.

> **Best practice:** Don't reflexively build a generic repository over EF Core. If you want the boundary, prefer *specific* repositories with meaningful, use-case-driven methods that return materialized results (not `IQueryable`). For many applications, using `DbContext` directly — or the query side going straight through EF while commands go through repositories — is the pragmatic, honest choice. Decide based on your architecture's need for a domain boundary, not out of habit.

### Options Pattern

The Options pattern binds a configuration section to a strongly typed class and injects it where needed, instead of reading magic strings from `IConfiguration` everywhere; [The Options pattern and binding](#the-options-pattern-and-binding) in Chapter 3 has the mechanics (binding, `IOptions<T>` versus `IOptionsSnapshot<T>` versus `IOptionsMonitor<T>`, validation). The design angle is what makes it a pattern rather than a convenience. Each consumer depends on a small options class for its own concern (`SmtpOptions`, not the whole configuration tree), which is Interface Segregation applied to settings; the class is a plain object a test can construct without any configuration at all; and `.ValidateDataAnnotations().ValidateOnStart()` makes a bad setting fail fast at boot instead of as a `NullReferenceException` at 3 a.m. Use it by default: it is simply how configuration is done in modern .NET.

### Result Pattern & Railway-Oriented Programming

The Result pattern makes success and failure *explicit return values* rather than exceptions. A method returns a `Result<T>` that is either a success carrying a value or a failure carrying an error. This is for *expected* failures — validation errors, "not found," business-rule violations — that are part of normal flow, not exceptional.

```csharp
public readonly struct Result<T>
{
    public bool IsSuccess { get; }
    public T? Value { get; }
    public string? Error { get; }

    private Result(bool ok, T? value, string? error)
    {
        IsSuccess = ok; Value = value; Error = error;
    }

    public static Result<T> Success(T value) => new(true, value, null);
    public static Result<T> Failure(string error) => new(false, default, error);

    // The 'bind' that enables railway-oriented programming:
    // chain the next step only if we're still on the success track.
    public Result<TNext> Then<TNext>(Func<T, Result<TNext>> next)
        => IsSuccess ? next(Value!) : Result<TNext>.Failure(Error!);
}
```

**Railway-oriented programming** is the metaphor: picture two parallel train tracks, success and failure. Each operation is a switch. As long as steps succeed, you stay on the success track; the moment one fails, you shunt onto the failure track and every subsequent step is skipped, carrying the original error to the end. `Then` (also called `Bind`) implements the switch.

```csharp
Result<Order> result = ValidateOrder(request)
    .Then(ReserveInventory)
    .Then(ChargePayment)
    .Then(CreateShipment);

return result.IsSuccess
    ? Results.Ok(result.Value)
    : Results.BadRequest(result.Error);
```

> **Result or exception?** A `Result<T>` makes an expected failure part of the contract: you can't tell that `Order Process()` might fail without reading its body, but `Result<Order> Process()` says so. Exceptions stay for the exceptional, where continuing is worse than stopping. [Exceptions vs Result, Settled Properly](#exceptions-vs-result-settled-properly) in Chapter 9 weighs the trade, with measured costs. Libraries such as **FluentResults** and **CSharpFunctionalExtensions** provide production-ready implementations.

> **On .NET 11, name the failures.** `Result<T>` says *that* a call can fail; a C# 15 union says *how*: `union PlaceOrderResult(Order, OutOfStock, PaymentDeclined)` puts each outcome in the signature, and the compiler reports the caller that forgets one. Use it where callers react differently to each failure, and keep `Result<T>` where they only pass the error along, because `Then` chains need one common error type. [Union Types and Closed Hierarchies](#union-types-and-closed-hierarchies-c-15) in Chapter 1 has the mechanism and its traps.

### Null Object & Guard Clauses (brief)

- **Null Object:** Instead of returning `null` and forcing callers to null-check, return a benign object that implements the interface and does nothing. A `NullLogger` that silently discards messages lets callers log unconditionally without `if (logger is not null)`. It replaces scattered null checks with polymorphism — but use it only where "do nothing" is genuinely correct behavior, not to paper over a missing value that callers *should* handle.
- **Guard Clauses:** Validate preconditions at the top of a method and exit early, keeping the happy path unindented. `if (order is null) throw new ArgumentNullException(nameof(order));` up front beats wrapping the whole method body in an `if`. Modern C# and libraries like **Ardalis.GuardClauses** streamline this: `Guard.Against.Null(order);` or `ArgumentNullException.ThrowIfNull(order);`. .NET 8 rounds out the built-in helpers with the range-checking family — `ArgumentOutOfRangeException.ThrowIfNegative(count)`, `ThrowIfZero(...)`, and `ThrowIfGreaterThan(...)` — so most preconditions need no hand-written `if`/`throw` at all. Guard clauses are a small habit with an outsized effect on readability.

## Clean Code & Code Smells

Code is read far more often than it is written, so the reader, not the compiler, is the customer. Messy code taxes every future change and every estimate.

### Naming: the cheapest documentation you will ever write

A good name does the work of a comment for free and never goes stale; a bad name actively lies to you. Aim for **intention-revealing names** — the name should answer why the thing exists and what it does without forcing the reader to hunt elsewhere.

```csharp
// BEFORE — every name forces a mental lookup
public List<int[]> GetThem()
{
    var list1 = new List<int[]>();
    foreach (var x in theList)
        if (x[0] == 4)
            list1.Add(x);
    return list1;
}
```

```csharp
// AFTER — the names carry the meaning
public List<Cell> GetFlaggedCells()
{
    var flaggedCells = new List<Cell>();
    foreach (var cell in gameBoard)
        if (cell.IsFlagged)
            flaggedCells.Add(cell);
    return flaggedCells;
}
```

Nothing about the algorithm changed. What changed is that `cell.IsFlagged` tells you what `x[0] == 4` never could.

A handful of concrete rules cover most cases:

- **No abbreviations or encodings.** `custMgr`, `strName`, `bIsActive` save keystrokes and cost every reader a translation step; in a statically typed language the type is already in the declaration, and the IDE autocompletes.
- **Use searchable names.** A bare `7` cannot be grepped; `MaxRetryAttempts = 7` can be found, understood, and changed in one place.
- **Avoid disinformation.** Do not call something `accountList` if it is actually a `Dictionary`.
- **Classes are nouns, methods are verbs.** `InvoiceGenerator` and `CalculateTotal()`; a class named `Process` breaks the reader's model.
- **One word per concept.** If you `Fetch` in one place, `Retrieve` in another, and `Get` in a third, the reader wonders whether the difference is meaningful. It usually is not — pick one.
- **No mental mapping.** Name loop variables `customerIndex`, not `i`. Single letters earn their keep only in a tiny, conventional scope like a short LINQ lambda.

### Functions: small, focused, honest

The single most reliable structural rule for readable code is that **functions should be small and do one thing**. "One thing" is easier to feel than to define, but a useful test is the **single level of abstraction**: do not mix high-level policy with low-level mechanics. If one line calls `CalculatePricing(order)` and the next is fiddling with string indices, those belong at different levels and probably in different methods.

```csharp
// BEFORE — one function, three levels of abstraction, several responsibilities
public void ProcessOrder(Order order)
{
    if (order.Items.Count == 0) throw new InvalidOperationException("Empty order");

    decimal total = 0;
    foreach (var item in order.Items)
    {
        var line = item.UnitPrice * item.Quantity;
        if (item.Quantity >= 10) line *= 0.9m; // bulk discount
        total += line;
    }
    total += total * 0.2m; // VAT

    var conn = new SqlConnection(_connectionString);
    conn.Open();
    var cmd = new SqlCommand("INSERT INTO Orders ...", conn);
    cmd.ExecuteNonQuery();

    _smtp.Send(new MailMessage("shop@x.com", order.CustomerEmail, "Receipt", $"Total: {total}"));
}
```

```csharp
// AFTER — each function does one thing, all at one level of abstraction
public void ProcessOrder(Order order)
{
    ValidateOrder(order);
    var total = CalculateTotal(order);
    _orderRepository.Save(order, total);
    SendReceipt(order, total);
}

private static void ValidateOrder(Order order)
{
    if (order.Items.Count == 0)
        throw new InvalidOperationException("Cannot process an order with no items.");
}

private static decimal CalculateTotal(Order order)
{
    var subtotal = order.Items.Sum(LineTotal);
    return subtotal * (1 + VatRate);
}

private static decimal LineTotal(OrderItem item)
{
    var line = item.UnitPrice * item.Quantity;
    return item.Quantity >= BulkThreshold ? line * BulkDiscount : line;
}
```

`ProcessOrder` now reads like a table of contents. Notice too that the magic numbers became named constants (`VatRate`, `BulkThreshold`, `BulkDiscount`) — a smell we will return to shortly.

Some hard-won guidelines for function signatures:

- **Few parameters.** Zero to two are easy; more than three is a smell — introduce a *parameter object* that groups related arguments into a named type. It reads better and resists the classic bug of passing arguments in the wrong order.
- **No flag parameters.** `GenerateReport(true)` is unreadable at the call site — true *what*? A boolean parameter almost always means the function does two things; split it in two.
- **Avoid output parameters.** `out` and `ref` parameters that mutate the caller's variables surprise readers; return a value or a small record instead. (The idiomatic `TryParse` pattern is the sanctioned exception.)
- **Command-Query Separation.** A method should either *do* something (change state, return void) or *answer* something (return a value, change nothing) — not both. `if (SetAttribute("x"))` leaves the reader unsure whether it asks or acts.
- **No hidden side effects.** An `IsValid` that quietly initializes a session, or a `GetUser` that also updates a last-seen timestamp, betrays its name — a rich source of bugs.

### Comments: explain the WHY, not the WHAT

A comment is a small failure — an admission that the code could not express intent on its own. Sometimes that is unavoidable and the comment is exactly right; often it is a missed opportunity to rename a variable or extract a well-named method. The distinction that matters is **why versus what**: code already states *what* it does, and a comment restating that is noise that will drift out of date the moment someone edits the code without touching it.

```csharp
// BAD — restates the obvious, and will lie the day the code changes
// increment i by one
i++;

// GOOD — explains a non-obvious business reason the code cannot express
// The payment gateway rejects amounts over 10,000 in a single call,
// so we split large transfers into chunks. See INC-4821.
foreach (var chunk in transfers.Chunk(MaxTransferBatchSize))
    _gateway.Send(chunk);
```

Good comments earn their place: they explain *intent* behind a non-obvious choice, warn about consequences ("this is not thread-safe"), mark honest `// TODO:` and `// HACK:` debts, clarify a gnarly regex or algorithm, or carry required legal/license headers. Bad comments are redundant restatements, misleading or stale descriptions, and — worst of all — **commented-out code**. Delete dead code; version control remembers it, and a graveyard of commented blocks makes readers afraid to touch anything.

For **public APIs**, XML doc comments (`/// <summary>`) are the right kind of comment: they surface in IntelliSense, feed generated documentation, and describe a contract that consumers cannot see the implementation of. Document the public surface; keep private methods self-explanatory instead.

### Formatting, error handling, and everyday discipline

Formatting is not about beauty; it is about reducing the reader's cognitive load, and its single rule is **consistency** — which you should not enforce by hand. Push it into an `.editorconfig` and Roslyn analyzers so CI fails on drift ([Formatting in CI](#formatting-in-ci), Chapter 13); arguing about brace placement in code review wastes expensive human attention a tool settles for free. Beyond that, aim for **locality**: declare variables near first use, keep a private helper just below the method that calls it, and use blank lines as punctuation between distinct thoughts.

Error handling shapes how readable the *success* path is. Prefer exceptions to error codes — returning `-1` or `false` pollutes the happy path and makes ignoring failure the default — and reach for the Result pattern covered earlier when failure is *expected* rather than exceptional. Never swallow exceptions: an empty `catch { }` hides exactly the information you will want later ([Where to Catch](#where-to-catch) in Chapter 9 has the whole rule). Fail fast — validate at the boundary and throw immediately rather than letting a bad value travel deep into the system — and flatten nesting with the guard clauses covered earlier. Finally, **do not return `null`** as a routine result: prefer an empty collection for "no results" (callers just `foreach`), a `Result<T>` for meaningful failure, and nullable reference types so any remaining risk is at least visible to the compiler.

Two closing habits round this out. The **Boy-Scout Rule**: leave the code a little cleaner than you found it — rename one confusing variable, delete one block of commented-out code each time you pass through; small improvement compounds and reverses entropy. And a healthy suspicion of **clever code**: the deeply nested ternary or fifteen-line LINQ trick is satisfying to write and miserable to read. Cleverness that saves a line but costs the reader a minute is a bad trade — this is KISS applied at the keyboard, and the senior move is the boring version your teammates understand instantly.

### Code smells: naming the pain

A **code smell** — the term popularized by Martin Fowler and Kent Beck — is a surface-level symptom that hints at a deeper design problem. A smell is not a bug (the code may work perfectly) and not automatically wrong; it is a *heuristic*, something worth a second look. Its real value is vocabulary: when you can name what bothers you ("this is Feature Envy"), you also know the standard refactorings that address it.

| Smell | The pain you feel | Refactor toward |
|---|---|---|
| **Long Method** | You scroll, lose the plot, can't test the middle | Extract Method; Decompose Conditional |
| **God Class / Large Class** | Every change lands here; constant merge conflicts | Extract Class; move behavior to collaborators |
| **Long Parameter List** | Unreadable call sites; arguments in the wrong order | Parameter Object |
| **Duplicated Code** | You fix a bug twice and miss the third copy | Extract Method/Class — one home per piece of knowledge |
| **Feature Envy** | A method keeps reaching into another class's data | Move Method to where the data lives |
| **Primitive Obsession** | Same validation scattered; invalid values circulate freely | Value Object |
| **Data Clumps** | The same field trio travels everywhere together | Extract Class (an `Address`, a `DateRange`) |
| **Shotgun Surgery** | One small change means edits across many files | Move Method/Field to consolidate the responsibility |
| **Divergent Change** | One class changes for unrelated reasons (SRP violated) | Extract Class along the axes of change |
| **Switch on Type** | The same `switch` duplicated; each new case is a hunt | Replace Conditional with Polymorphism; Strategy |
| **Message Chains** | `a.B().C().D()` breaks when anything in the chain moves | Hide Delegate; ask the nearest object (Demeter) |
| **Temporal Coupling** | Methods only work when called in a secret order | Redesign the API so misuse won't compile |
| **Speculative Generality** | Abstractions nobody uses that everyone pays for | Collapse Hierarchy; delete unused hooks (YAGNI) |
| **Comments as deodorant** | Prose apologizing for code that can't explain itself | Extract Method with a good name; Rename |
| **Magic Numbers / Strings** | Unexplained literals nobody dares to change | Named Constant; enum |

Several of these are the local, code-level face of the principles above: Divergent Change is SRP violated, Duplicated Code is DRY violated, Message Chains break the Law of Demeter, Speculative Generality is YAGNI ignored.

### A worked refactoring: Primitive Obsession → Value Object

Representing a domain concept as a bare primitive scatters its rules across the codebase and lets invalid values exist.

```csharp
// BEFORE — an email is "just a string", so validation lives everywhere and nowhere
public class Customer
{
    public string Email { get; set; } // could be "", "not-an-email", null...
}

// callers must remember to validate, and they won't, consistently
if (!string.IsNullOrEmpty(input) && input.Contains("@"))
    customer.Email = input;
```

```csharp
// AFTER — a value object makes an invalid email unrepresentable
public sealed record EmailAddress
{
    public string Value { get; }

    public EmailAddress(string value)
    {
        if (string.IsNullOrWhiteSpace(value) || !value.Contains('@'))
            throw new ArgumentException($"'{value}' is not a valid email address.");
        Value = value.Trim().ToLowerInvariant();
    }

    public override string ToString() => Value;
}

public class Customer
{
    public EmailAddress Email { get; set; }
}
```

The validation now lives in exactly one place, the type system guarantees that any `EmailAddress` in the system is valid, and the domain reads in domain terms. This is the same move that dissolves Data Clumps — a `street`/`city`/`postcode`/`country` quartet that keeps appearing together wants to become an `Address` value object.

The other two headline refactorings you have already seen in this chapter. **Long Method → Extract Method** is exactly the `ProcessOrder` walkthrough in the Functions section above; Fowler's *Replace Temp with Query* is the same move applied to temporary variables — turn each recomputed temp into a named query method, accepting a little recomputation in exchange for readability. And **Switch on Type → Polymorphism** is the same move as the Strategy/Open-Closed example from earlier in this chapter: each case becomes a class, and a new case becomes a new class instead of another edit to a `switch` that is quietly being duplicated across the codebase.

### Refactor under tests, in tiny steps

The non-negotiable discipline around every move in the smells table's right-hand column: **refactor under test coverage, in tiny steps.** Refactoring by definition preserves behavior, and the only way you *know* behavior is preserved is a green test suite ([Chapter 8: Testing](#chapter-8-testing)). Make one small move, run the tests, commit; make the next. The catastrophic refactor is the one done in a single giant, untested edit — that is not refactoring, that is rewriting with extra confidence and no safety net.

You also do not have to sniff out every smell by hand: **Roslyn analyzers** flag many issues at build time, **SonarQube**/SonarLint track duplication, complexity, and a large smell ruleset across the codebase, and cyclomatic-complexity metrics put a number on "this method is too tangled." Wire them into the pipeline ([Static Analysis Gates in CI](#static-analysis-gates-in-ci), Chapter 13) so smells surface in pull requests rather than in production incidents.

A last pragmatic note: it is entirely possible to over-refactor — to shatter a perfectly readable 30-line method into eight one-line methods that force the reader to jump around the file to reconstruct a single thought, or to extract abstractions so eagerly that you commit Speculative Generality in the name of curing other smells. The goal is never "zero smells." The goals are **readability and changeability**: code a teammate can understand quickly and modify safely. If a refactoring serves those two ends, do it; if it only satisfies a checklist, leave it alone.

> **Further reading:** *Clean Code* (Robert C. Martin), *Refactoring* (Martin Fowler), *The Pragmatic Programmer*.

## Layered / N-Tier Architecture

Scale Separation of Concerns and Dependency Inversion up from classes to projects and you get the two structures found in almost every .NET solution. The oldest and most intuitive is the **layered architecture**. You stack responsibilities and each layer talks only to the one directly below it.

```
+---------------------------------------------+
|          Presentation (Controllers)         |  <- HTTP, UI, JSON
+---------------------------------------------+
|          Business Logic / Services          |  <- rules, workflows
+---------------------------------------------+
|          Data Access (Repositories)         |  <- EF Core, SQL
+---------------------------------------------+
|              Database / External            |
+---------------------------------------------+
```

The rule is simple: dependencies point *downward*. Presentation knows about Business; Business knows about Data Access; nobody points up. A typical .NET solution mirrors this with projects: `MyApp.Web`, `MyApp.Services`, `MyApp.Data`.

This is a perfectly reasonable default for many applications, and dismissing it as outdated is a rookie mistake. It's easy to understand and easy to onboard people into.

> **The pitfall of layered architecture:** the business logic depends *downward* on the data layer. That means your core domain rules are coupled to Entity Framework, to `DbContext`, to the very shape of your tables. Change your persistence and you ripple upward through the "pure" business layer. This inversion of importance — the most valuable code (business rules) depending on the least valuable (infrastructure) — is exactly what the next family of architectures sets out to fix.

## Clean, Onion, and Hexagonal Architecture

> **🎯 Interview · P2.** The dependency rule, and where EF Core and MediatR sit. The usual wrong answer and the questions to expect: [P2-7 in the Interview Priority Map](#p2-7-architecture).

Clean Architecture, Onion Architecture, and Hexagonal Architecture (Ports & Adapters) are three names that arrived from different authors but describe essentially the same idea.

### The Dependency Rule

The single most important idea is the **Dependency Rule**: *source code dependencies point only inward, toward the domain.* Your business rules at the center know nothing about databases, web frameworks, or message queues. The outer rings depend on the inner rings, never the reverse.

```
        +-------------------------------------------+
        |   Infrastructure / UI / DB / External     |   Frameworks & Drivers
        |   +-----------------------------------+   |
        |   |   Interface Adapters              |   |   Controllers, Presenters,
        |   |   (Controllers, Gateways)         |   |   Repository implementations
        |   |   +---------------------------+   |   |
        |   |   |   Application (Use Cases)  |   |   |   Orchestrates the domain
        |   |   |   +-------------------+   |   |   |
        |   |   |   |   Domain Entities  |   |   |   |   Enterprise rules
        |   |   |   |   (the core)       |   |   |   |
        |   |   |   +-------------------+   |   |   |
        |   |   +---------------------------+   |   |
        |   +-----------------------------------+   |
        +-------------------------------------------+
                  Dependencies point INWARD --->
```

How do you point a dependency *inward* when the application layer genuinely needs to save data to a database that lives in the outer ring? Through the **Dependency Inversion Principle** from the start of this chapter. The application layer *defines an interface* — `IOrderRepository` — that expresses what it needs in its own terms. The infrastructure layer *implements* that interface. Now the dependency arrow points from infrastructure inward to the domain's interface, even though the runtime call flows outward. This is the "port" in Ports & Adapters: the interface is a port, the concrete class is an adapter.

- **Hexagonal (Ports & Adapters)** emphasizes symmetry: the application is a hexagon with ports on every side. Driving adapters (UI, tests) push requests in through primary ports; driven adapters (DB, email) are called out through secondary ports. The hexagon shape carries no meaning beyond "many sides, many adapters."
- **Onion** emphasizes concentric rings and the inward dependency direction.
- **Clean** (Robert Martin's synthesis) adds named rings — Entities, Use Cases, Interface Adapters, Frameworks — and the explicit Dependency Rule.

They all deliver the same payoff: **your domain is testable in isolation and swappable at the edges.**

### A .NET Project Structure

```
src/
  Domain/            <- Entities, Value Objects, domain events, interfaces
     (no dependencies on other projects)
  Application/       <- Use cases, DTOs, IOrderRepository, IEmailSender
     (references Domain only)
  Infrastructure/    <- EF Core, repositories, SMTP, Stripe client
     (references Application + Domain)
  Web/               <- ASP.NET controllers, DI wiring
     (references Application; wires up Infrastructure at startup)
```

Notice `Domain` has zero project references. Notice `Web` — the entry point — is the only place that knows about all the concrete pieces, because it's responsible for composition (the "Composition Root" where the DI container is configured).

```csharp
// Domain — pure, no framework types
public interface IOrderRepository
{
    Task<Order?> GetByIdAsync(OrderId id, CancellationToken ct);
    Task AddAsync(Order order, CancellationToken ct);
}

// Application — orchestrates, depends on the interface
public sealed class PlaceOrderHandler
{
    private readonly IOrderRepository _orders;
    public PlaceOrderHandler(IOrderRepository orders) => _orders = orders;

    public async Task<OrderId> Handle(PlaceOrderCommand cmd, CancellationToken ct)
    {
        var order = Order.Place(cmd.CustomerId, cmd.Lines);   // domain rules live in Order
        await _orders.AddAsync(order, ct);
        return order.Id;
    }
}

// Infrastructure — the adapter, references EF Core
public sealed class EfOrderRepository : IOrderRepository { /* ... uses DbContext ... */ }
```

> **Trade-off:** Clean Architecture buys you testability, flexibility, and a domain that reads like the business rather than the database schema. It costs you indirection and ceremony — more projects, more interfaces, more mapping between DTOs and entities. For a CRUD admin tool it is over-engineering. For a system with rich, long-lived business rules it pays for itself many times over. **Match the ceremony to the complexity of the domain, not to fashion.**

## Three questions

**1.** `ReadOnlyOrderRepository` derives from `OrderRepository` and overrides `SaveAsync` to throw `NotSupportedException`, because reports must never write. It compiles, both classes pass their own tests, and a checkout path that was handed the read-only repository throws in production. Why did neither the compiler nor the tests catch it, and what would have?

<details>
<summary>Answer</summary>

- **The compiler checks signatures, not promises.** An override must match the base method's parameters and return type, and this one does. What a caller relies on beyond that, "`SaveAsync` saves", is a behavioural contract the type system can't express, so a subtype can break it and still compile. That is exactly what the Liskov Substitution Principle is about ([SOLID](#solid)).
- **Each test checked a class, not the substitution.** The bug exists only where code written against `OrderRepository` receives the subtype, which happens at composition time, in DI registration, far from either class's tests.
- **The .NET library carries the same shape.** An array implements `ICollection<T>`, and `((ICollection<int>)new int[3]).Add(1)` throws `NotSupportedException` ("Collection was of a fixed size"); `IsReadOnly` exists so that callers can ask first. Every caller that forgets to ask has the same latent failure.

Fix: make the type say what it can do. Split the interface (`IOrderReader` with the queries, `IOrderWriter` with `SaveAsync`) and let the read-only class implement only the reader. The checkout path asks for an `IOrderWriter`, and handing it a reader no longer compiles: Interface Segregation turned a run-time surprise into a compile-time error.
</details>

**2.** To add caching, a developer registers `services.AddScoped<IProductRepository, SqlProductRepository>()` and then `services.AddScoped<IProductRepository, CachingProductRepository>()`, whose constructor takes an `IProductRepository`. The first request fails with *"A circular dependency was detected for the service of type 'IProductRepository'"*. Why, and how does Scrutor's `Decorate` avoid it?

<details>
<summary>Answer</summary>

- **The last registration wins.** Both lines register `IProductRepository`; when one instance is requested, the container uses the last one, `CachingProductRepository` ([Decorator](#decorator)).
- **The decorator asks for the service it is.** To build `CachingProductRepository` the container must resolve its constructor's `IProductRepository`, which is again `CachingProductRepository`. The container tracks the chain it is building, sees the same service twice, and throws instead of recursing forever. `SqlProductRepository` is registered but never reached.
- **The container has no notion of "the previous registration".** Nothing in a plain `AddScoped` says "wrap the one before me", which is why the built-in container needs help.

Fix: `services.Decorate<IProductRepository, CachingProductRepository>()` replaces the existing registration with one that builds the original implementation first and passes it to the decorator's constructor. Without Scrutor, register the inner class as itself and build the decorator in a factory: `services.AddScoped<SqlProductRepository>()` and `services.AddScoped<IProductRepository>(sp => new CachingProductRepository(sp.GetRequiredService<SqlProductRepository>(), sp.GetRequiredService<IMemoryCache>()))`.
</details>

**3.** In a Clean Architecture solution, why does `IOrderRepository` live in the Application (or Domain) project, next to the code that uses it, and not in Infrastructure next to `EfOrderRepository`, which implements it?

<details>
<summary>Answer</summary>

- **A project reference is the dependency, and the compiler enforces it.** Code can only name types from the projects it references. If the interface lived in Infrastructure, Application would have to reference Infrastructure to use it, and through it EF Core: the business rules could then reach `DbContext` directly, and nothing would stop them ([The Dependency Rule](#the-dependency-rule)).
- **The owner of the interface owns its vocabulary.** Defined by the use cases, the interface speaks in their terms (`GetOverdueOrdersAsync`, returning materialized orders). Defined by the database side, it drifts toward the database's: `IQueryable<T>`, includes, tracking options, which carry EF Core's behaviour back into the core.
- **The arrow is inverted, not the call.** At run time Application still calls into Infrastructure. At compile time Infrastructure references Application to implement its interface, so the dependency points inward, and only `Web`, the composition root, knows both.

Fix (or check): the Domain and Application projects reference no infrastructure package. An architecture test (NetArchTest, ArchUnitNET) or simply the project file's reference list makes a violation visible in review.
</details>

## Check at work

**Inspect.** Open the class in your service that changes most often (`git log --format= --name-only | sort | uniq -c | sort -rn | head`). List its reasons to change; more than one is a candidate for Extract Class. Then search for `switch` statements on the same type or enum in more than one file, and for interfaces with exactly one implementation and no test double. Good: each is justified in one sentence. Bad: "we might need it".

**Measure.** In your next three pull requests, name every smell you notice from this chapter's smells table in a review comment, with the refactoring it points to. Count how many the author agreed with; the ones they didn't are where your reasoning needs one more sentence.

## Interview Questions

**What does "a single reason to change" mean in practice?**

<details>
<summary>Answer</summary>

Not "does one thing": a class answers to one source of change, one stakeholder or concern. An `InvoiceService` that calculates totals, renders a PDF and sends email changes when tax rules, the PDF library or the delivery channel change, and each such change risks the other two. Split along those lines and each change touches one class and its tests ([SOLID](#solid)).
</details>

**Give an example of a Liskov violation, and explain why the compiler accepts it.**

<details>
<summary>Answer</summary>

`Square : Rectangle` overriding both setters to keep the sides equal: code that sets width 5 and height 4 expects area 20 and gets 16. The compiler checks only that the overrides match the signatures; the expectation that width and height are independent is a behavioural contract it can't see. The fix is a hierarchy that tells the truth (a shared `IShape`, or composition), not a subtype that refuses part of its base's contract ([SOLID](#solid)).
</details>

**Dependency Inversion and dependency injection: the same thing?**

<details>
<summary>Answer</summary>

No. Dependency Inversion is the design rule: high-level policy depends on an abstraction it owns, and the low-level detail implements it. Dependency injection is one mechanism for supplying the implementation from outside, usually through the constructor, with a container doing the wiring. You can inject a concrete class and invert nothing, and you can invert with a hand-written factory and no container ([SOLID](#solid)).
</details>

**Why is the Singleton pattern considered harmful when "one instance" is often exactly what you want?**

<details>
<summary>Answer</summary>

What you want is the lifetime; the pattern also gives you a global static access point. That access point hides the dependency (it appears in no constructor), makes it impossible to substitute a fake in a test, and shares state between tests. Registering the type with `AddSingleton` keeps the single instance and makes the dependency explicit and replaceable ([Singleton](#singleton)).
</details>

**How does a Decorator add behaviour without changing the class it wraps, and where do you meet it in ASP.NET Core?**

<details>
<summary>Answer</summary>

The decorator implements the same interface and holds an instance of it: it does its own work (caching, logging, retries) before or after delegating the call inward, and callers can't tell the difference. That is Open/Closed in practice, new behaviour as a new class. The middleware pipeline is the same idea, each middleware wrapping `next`, and `services.Decorate<,>()` from Scrutor registers decorators in DI ([Decorator](#decorator)).
</details>

**Should you put your own repository over EF Core?**

<details>
<summary>Answer</summary>

Not by reflex. `DbContext` is already a unit of work and `DbSet<T>` a repository, so a generic `Repository<T>` either hides EF Core's useful features or leaks them through `IQueryable<T>`. A repository earns its place as a domain boundary with specific, intention-named methods returning materialized results (`GetOverdueOrdersAsync`); elsewhere, using `DbContext` directly is the honest choice ([Repository & Unit of Work](#repository-unit-of-work)).
</details>

**When do you return a `Result<T>` and when do you throw?**

<details>
<summary>Answer</summary>

A `Result<T>` for expected failures that are part of the business flow: validation errors, "not found", a rule that refuses the operation. The signature then says the call can fail, and the caller must handle it. Throw for the exceptional, where the caller can't sensibly continue: a broken invariant, a dependency that is down after retries. A `Result` that wraps every exception hides bugs; exceptions used for validation make normal flow expensive and invisible in signatures ([Result Pattern & Railway-Oriented Programming](#result-pattern-railway-oriented-programming)).
</details>

**What does Clean Architecture change compared with a classic layered architecture?**

<details>
<summary>Answer</summary>

The direction of one arrow. In layers, business logic references the data layer, so the rules depend on EF Core and the table shapes. In Clean, Onion or Hexagonal architecture the core defines the interfaces it needs and infrastructure implements them, so every source dependency points inward and the domain can be tested without a database. The price is more projects, interfaces and mapping, which a CRUD tool doesn't repay ([The Dependency Rule](#the-dependency-rule)).
</details>

**SRP and Separation of Concerns: what's the difference?**

<details>
<summary>Answer</summary>

They measure different things. SRP counts reasons to change: a class should answer to one source of change. Separation of Concerns sorts kinds of work: HTTP, business rules and persistence live apart, at every scale. An application service with no SQL in it can still have three reasons to change (SoC holds, SRP doesn't), and a one-query endpoint mixing HTTP and SQL has one (SRP holds, SoC doesn't). See [SRP and Separation of Concerns](#srp-and-separation-of-concerns-are-different-rules).
</details>

**What is design by contract, and how do you do it in .NET without a contracts library?**

<details>
<summary>Answer</summary>

A method's contract is its preconditions (what the caller guarantees), postconditions (what it guarantees on return) and the class's invariants (what is always true between public calls); a broken precondition is the caller's bug, the others are the class's. In .NET: guard clauses throwing `ArgumentException` for arguments and `InvalidOperationException` for state, nullable reference types, types that can't be constructed invalid, and tests for postconditions. `Debug.Assert` is for internal assumptions only, because Release builds remove it. See [Design by Contract](#design-by-contract-preconditions-postconditions-invariants).
</details>

**What is GRASP, and which of its principles do you use most?**

<details>
<summary>Answer</summary>

Nine principles for deciding which class gets a responsibility: Information Expert, Creator, Controller, Low Coupling, High Cohesion, Polymorphism, Pure Fabrication, Indirection and Protected Variations. Information Expert does the most work day to day: putting `Total` on `Order` instead of in a service that reads its lines keeps the logic next to the data it needs. Protected Variations needs the most restraint, because it's justified only for change you have evidence for. See [GRASP](#grasp-who-should-own-this-responsibility).
</details>
