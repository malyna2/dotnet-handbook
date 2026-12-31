#!/usr/bin/env bash
# Maintainer self-check for the .NET 11 / C# 15 samples in Chapters 1, 4, 5, 9 and 33.
# Needs a .NET 11 SDK as `dotnet` (or DOTNET=/path/to/dotnet) and, for the "before" half of
# WorkerExit, a .NET 10 runtime (DOTNET10=/path/to/dotnet if it lives in another folder).
set -euo pipefail
cd "$(dirname "$0")"
DOTNET=${DOTNET:-dotnet}; DOTNET10=${DOTNET10:-$DOTNET}
export DOTNET_CLI_TELEMETRY_OPTOUT=1 DOTNET_NOLOGO=1
out=$(mktemp -d); api=""
trap '[[ -n "$api" ]] && kill "$api" 2>/dev/null; rm -rf "$out"' EXIT
fail() { echo "FAILED: $*" >&2; exit 1; }
has() { grep -qF -- "$2" "$1" || { cat "$1" >&2; fail "expected: $2"; }; }
build() { "$DOTNET" build "$@" -c Release -v quiet >"$out/build.log" 2>&1 || { cat "$out/build.log"; fail "build $1"; }; }

python3 check_samples.py

build Unions -o "$out/unions"; "$DOTNET" "$out/unions/Unions.dll" >"$out/unions.txt"
has "$out/unions.txt" 'default in the switch: SwitchExpressionException'
has "$out/unions.txt" '{"Sku":"SKU-7"}'
has "$out/unions.txt" 'reading it back: JsonException'
has "$out/unions.txt" 'int case stored as: Int32'
for arm in FORGET_UNION FORGET_CLOSED; do
  if "$DOTNET" build Unions -c Release -p:Forget=$arm -o "$out/$arm" >"$out/$arm.log" 2>&1; then fail "$arm compiled"; fi
  has "$out/$arm.log" 'CS8509'
done
echo "Unions: exhaustive as printed; a forgotten case is CS8509 in both forms"

for mode in false true; do
  build LiveStack --no-incremental -p:RuntimeAsync=$mode -o "$out/stack-$mode"
  "$DOTNET" "$out/stack-$mode/LiveStack.dll" >"$out/stack-$mode.txt"
done
has "$out/stack-false.txt" 'before the first suspension: 13 frames'
has "$out/stack-true.txt" 'before the first suspension: 4 frames'
for mode in false true; do   # after a real wait, no caller is on the stack in either mode
  if sed -n '/after resuming/,$p' "$out/stack-$mode.txt" | grep -q 'HandleAsync'; then fail "caller on the resumed stack"; fi
done
echo "LiveStack: 13 frames without Runtime Async, 4 with it; callers absent after resuming in both"

build WorkerExit
code=0; "$DOTNET10" WorkerExit/bin/Release/net10.0/WorkerExit.dll >"$out/w10.txt" 2>&1 || code=$?
[[ $code == 0 ]] || { cat "$out/w10.txt"; fail "net10.0 exit code $code"; }
has "$out/w10.txt" 'the queue is gone'
code=0; "$DOTNET" WorkerExit/bin/Release/net11.0/WorkerExit.dll >"$out/w11.txt" 2>&1 || code=$?
[[ $code != 0 ]] || fail "net11.0 exited with 0"
echo "WorkerExit: a crashed worker exits 0 on .NET 10 and $code on .NET 11"

build Mcp -o "$out/mcp"; "$DOTNET" "$out/mcp/Mcp.dll" >"$out/mcp.txt" 2>&1
has "$out/mcp.txt" 'protocol 2026-07-28, session id: none'
has "$out/mcp.txt" '1 item(s) in the basket'
has "$out/mcp.txt" 'No such basket.'
echo "Mcp: stateless by default, state handed over by id"

build Api -o "$out/api"
get() { curl -s --noproxy 127.0.0.1 --retry 20 --retry-connrefused --retry-delay 1 "$@"; }
serve() { ASPNETCORE_ENVIRONMENT=Development "$DOTNET" "$out/api/Api.dll" --urls http://127.0.0.1:5198 "$@" >"$out/api.log" 2>&1 & api=$!; }
stop() { kill "$api"; wait "$api" 2>/dev/null || true; api=""; }
post() { get -o /dev/null -w '%{http_code}' -H 'content-type: application/json' -d "{\"email\":\"$1\"}" http://127.0.0.1:5198/users; }
serve
[[ $(post taken@example.com) == 400 ]] || fail "taken email accepted"
[[ $(post new@example.com) == 200 ]] || fail "new email rejected"
[[ $(get -o /dev/null -w '%{http_code}' http://127.0.0.1:5198/value/2) == 200 ]] || fail "union status"
get http://127.0.0.1:5198/openapi/v1.json >"$out/32.json"; has "$out/32.json" '"openapi": "3.2.0"'; has "$out/32.json" 'anyOf'
stop; serve --openapi31
get http://127.0.0.1:5198/openapi/v1.json >"$out/31.json"; has "$out/31.json" '"openapi": "3.1'
stop
echo "Api: async rule answers 400; OpenAPI 3.2 by default, 3.1 when pinned"
