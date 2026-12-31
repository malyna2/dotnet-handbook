# verify/net11/ — the .NET 11 and C# 15 samples

Separate from the rest of `verify/`, which targets `net10.0`: these projects need a .NET 11 SDK.

| Project | Chapter | What it proves |
|---|---|---|
| `Unions/` | 1 (and 10) | A `union` and a `closed` hierarchy need no `_` arm; removing an arm is CS8509; a `default` union throws in the `switch`; an `int` case is boxed; two object cases can be written to JSON but not read back |
| `LiveStack/` | 4 | The live stack has 13 frames with compiler state machines and 4 with Runtime Async; after a real wait the callers are absent in both |
| `WorkerExit/` | 9, 24 | A crashed `BackgroundService` exits with 0 on .NET 10 and with a failure code on .NET 11 |
| `Api/` | 5, 24 | `AsyncValidationAttribute` answers `400`; a returned union is `anyOf` with status 200; OpenAPI is 3.2 by default and 3.1 when pinned |
| `Mcp/` | 33 | The C# MCP SDK's HTTP transport has no session id, and state travels as an id argument |

`check_samples.py` checks that the chapters, in both languages, print this code.

```bash
./verify.sh                                                    # .NET 11 SDK and .NET 10 runtime in one folder
DOTNET=/opt/dotnet11/dotnet DOTNET10=/usr/lib/dotnet/dotnet ./verify.sh
```

In a cloud session the SDK isn't in apt; copy it out of the official image:

```bash
c=$(docker create mcr.microsoft.com/dotnet/sdk:11.0) && docker cp "$c:/usr/share/dotnet" /opt/dotnet11 && docker rm "$c"
```

**Not run here**, taken from Microsoft's documentation: the CPU baseline, EF Core 11's compatibility level and migration-snapshot change, SqlClient 7's separate Entra package, and the NuGet restore change.

**Last verified:** 2026-12-31. Ubuntu 24.04 container, .NET SDK 11.0.101 and .NET 10.0.16 runtime, `ModelContextProtocol.AspNetCore` 2.5.0.
