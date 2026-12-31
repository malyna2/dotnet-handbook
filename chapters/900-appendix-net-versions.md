# Appendix: .NET Version Comparison Cheat-Sheet

This appendix is a fast, interview-oriented reference for the modern .NET release line (.NET 5 and later — the unified, cross-platform successor to both .NET Core and .NET Framework). It is deliberately shallow: enough to answer "what changed between versions" crisply in an interview, not a migration guide. Every date and support designation below was verified against Microsoft's official support policy and release documentation (see **Sources**).

> **Last verified: December 2026.** This is the fastest-rotting page in the book — a new .NET version ships every November and support windows close on schedule. Before relying on a date here, cross-check the official support policy at `dotnet.microsoft.com/platform/support/policy`.

## Release cadence: how the versioning actually works

One major version ships every November; even-numbered versions are LTS (3 years of support), odd-numbered ones STS (24 months from .NET 9, 18 months before). How the two tracks work and how to choose between them is in [Chapter 3](#chapter-3-how-net-runs-your-code); keeping a fleet of services on supported versions is the EOL treadmill of [Chapter 24](#chapter-24-working-with-legacy-brownfield-code). This appendix is the per-version detail.

## Main comparison table

| Version | Release | Tier | Support ends | C# | Headline themes |
|---------|---------|------|--------------|-----|-----------------|
| .NET 5  | Nov 2020 | STS | May 10, 2022 (ended) | C# 9  | Unifies .NET Core + Framework into one platform; single BCL; big perf push |
| .NET 6  | Nov 2021 | LTS | Nov 12, 2024 (ended) | C# 10 | Minimal APIs; Hot Reload; unified SDK; global usings; first "one .NET" LTS |
| .NET 7  | Nov 2022 | STS | May 14, 2024 (ended) | C# 11 | Native AOT for console apps; large perf gains; rate limiting; .NET MAUI GA |
| .NET 8  | Nov 2023 | LTS | Nov 10, 2026 (ended) | C# 12 | Native AOT for ASP.NET Core; Blazor full-stack render modes; keyed DI; perf |
| .NET 9  | Nov 2024 | STS | Nov 10, 2026 (ended) | C# 13 | AI building blocks (Microsoft.Extensions.AI); perf; AOT & Blazor refinements |
| .NET 10 | Nov 2025 | LTS | Nov 14, 2028 | C# 14 | C# 14 extension members; JIT/perf; AOT, MAUI, ASP.NET Core maturation |
| .NET 11 | Nov 2026 | STS | Nov 14, 2028 | C# 15 | Union types and closed hierarchies; Runtime Async (preview); async validation; OpenAPI 3.2 |

Notes on a couple of cells that surprise people:
- **An STS release now ends together with the LTS before it.** .NET 9 ended on the same day as .NET 8, and .NET 11 will end on the same day as .NET 10. An LTS gets three years and the STS that follows a year later gets two, so moving from one to the other buys features, not time.
- **Only .NET 10 and .NET 11 are supported.** .NET 8 and .NET 9 have received no patches since November 10, 2026.

## What each version brought

### .NET 6 (LTS)
- **Minimal APIs** — build a working HTTP endpoint in a handful of lines, no controllers or `Startup.cs` ceremony.
- **Hot Reload** — edit code and see changes without restarting the app.
- **Global usings and implicit usings** (via C# 10) and file-scoped namespaces cut boilerplate.
- First LTS of the fully unified platform; the SDK, runtime, and BCL are one story across Windows, Linux, and macOS.
- Broad performance improvements and better single-file/trimmed publishing.

### .NET 7 (STS)
- **Native AOT** debuts for console applications — compile ahead of time to a native binary with no JIT and no runtime install, yielding fast startup and small memory footprint.
- One of the largest raw-performance releases: hundreds of runtime and library optimizations.
- **Built-in rate limiting** (`System.Threading.RateLimiting`) for ASP.NET Core.
- **.NET MAUI** (the cross-platform UI framework, successor to Xamarin.Forms) reaches general availability.
- Minimal API improvements: filters, typed results, better OpenAPI.

### .NET 8 (LTS)
- **Native AOT expands to ASP.NET Core** — you can now AOT-compile certain web APIs, not just console apps.
- **Blazor unifies** into a single full-stack model with **render modes** (server, WebAssembly, auto) and static server-side rendering, so one Blazor app can mix interactivity strategies.
- **Keyed dependency injection** — register and resolve multiple implementations of a service by key.
- Continued performance gains (notably in the JIT, GC, and core types); new primitives like `TimeProvider` for testable time.
- Out of support since November 10, 2026: a service still on it needs an upgrade plan, not a new feature.

### .NET 9 (STS)
- **AI building blocks**: `Microsoft.Extensions.AI` gives a common abstraction for chat/embeddings across providers, reflecting .NET's push into LLM/AI app development.
- Further **performance** work across the runtime and the newer garbage-collection tuning.
- Incremental improvements to **Native AOT** (smaller binaries, wider compatibility) and to **Blazor** (better reconnection, static SSR refinements).
- Improved observability and OpenTelemetry integration.
- Out of support since November 10, 2026, the same day as .NET 8.

### .NET 10 (LTS)
- **C# 14** with **extension members** — extension properties, static extensions, and a new `extension` block syntax that generalizes the old extension-method model.
- Continued **JIT and runtime performance** improvements (loop optimizations, inlining, devirtualization).
- Maturation of **Native AOT**, **ASP.NET Core**, and **.NET MAUI** rather than a single flagship feature — a "polish and consolidate" LTS.
- The newest LTS baseline; the recommended target for greenfield production apps going forward.

### .NET 11 (STS)
- **C# 15** with **union types** and **`closed` hierarchies**, so the compiler can check that a `switch` covers every case ([Chapter 1](#union-types-and-closed-hierarchies-c-15)).
- **Runtime Async** (a preview feature for your own code): the runtime suspends and resumes `async` methods, instead of a compiler-generated state machine ([Chapter 4](#runtime-async-net-11)).
- **Asynchronous validation** in DataAnnotations and Minimal APIs, OpenAPI 3.2 documents by default, and OpenTelemetry attributes on request spans without an extra package.
- **EF Core 11** produces leaner SQL for `Include` with to-one navigations and assumes SQL Server 2022 by default.
- Higher minimum hardware on x64, and several silent behaviour changes: [What an upgrade to .NET 11 changes under you](#what-an-upgrade-to-net-11-changes-under-you).

## Interview answers

**"What's the difference between .NET 6 and .NET 8?"**
Both are LTS releases two years apart. .NET 6 was the first unified LTS and introduced minimal APIs and Hot Reload; .NET 8 built on that with Native AOT for ASP.NET Core, the unified Blazor render-mode model, keyed DI, and substantial performance gains. In short, .NET 8 is a faster, more AOT-capable, and more feature-complete evolution of the same platform Both are now out of support, .NET 6 since November 2024 and .NET 8 since November 2026, so the practical answer ends with a move to .NET 10.

**".NET Framework vs .NET (Core)?"**
.NET Framework (up to 4.8.x) is the legacy, Windows-only runtime that ships with Windows and is in maintenance mode — no new major versions. Modern .NET (Core, then .NET 5+) is the cross-platform, open-source, higher-performance rewrite that receives all new investment. New development should target modern .NET; .NET Framework remains only for existing Windows-bound apps.

**"What is LTS?"**
LTS (Long-Term Support) is the even-numbered annual release that Microsoft supports with fixes and security patches for three years — versus STS (Standard-Term Support), the odd-numbered release supported for a shorter window (historically 18 months, now 24 months starting with .NET 9). LTS is the version you pick when you want stability and a slow, predictable upgrade cadence.

**"Should I use .NET 10 or .NET 11 in production?"**
Both are supported until November 14, 2028, so the choice is about change, not runway. Take **.NET 10** by default: its libraries and tools have had a year longer to settle, and you avoid one upgrade. Take .NET 11 for something specific you will use now, such as union types or async validation, on a team that already upgrades every year. From .NET 8 or .NET 9, which are out of support, go straight to .NET 10; nothing requires a stop at each version in between.

**"What is Native AOT?"**
Native AOT (Ahead-Of-Time) compiles your app directly to a self-contained native executable at build time, eliminating the JIT and the need for a separate runtime install. The payoff is very fast startup, lower memory use, and small deployment size — ideal for containers, serverless, and CLI tools. The trade-offs are reduced runtime reflection and dynamic-code support and a smaller set of compatible libraries. It arrived for console apps in .NET 7 and expanded to ASP.NET Core in .NET 8.

## The one-line takeaway

**For production, default to the latest LTS** (currently **.NET 10**, supported through November 2028). Choose an STS release only when you specifically need its newest features and you are prepared to upgrade within roughly two years.

## Sources

- Microsoft — *.NET and .NET Core official support policy* (dotnet.microsoft.com/platform/support/policy/dotnet-core) — release dates, LTS/STS designations, and end-of-support dates; the .NET 8–11 rows were checked against `releases-index.json` in `github.com/dotnet/core`.
- Microsoft — *The official .NET support policy* (dotnet.microsoft.com/platform/support/policy) — LTS vs STS definitions and annual November cadence.
- .NET Blog — *".NET STS releases supported for 24 months"* (devblogs.microsoft.com/dotnet) — STS support extension from 18 to 24 months, effective .NET 9.
- .NET Blog — *".NET 8 and .NET 9 will reach End of Support on November 10, 2026"* (devblogs.microsoft.com/dotnet) — shared end-of-support date.
- Microsoft Learn — *"What's new in .NET 6 / 7 / 8 / 9 / 10 / 11"* and *"What's new in C# 9 through 15"* documentation pages — headline features and C# version mapping.
- Microsoft Learn — *"Native AOT deployment"* documentation — Native AOT capabilities and version history.
