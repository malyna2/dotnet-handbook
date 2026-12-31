#!/usr/bin/env python3
"""The chapters print the code compiled here: every blank-line-separated piece of each block below
must appear in its Program.cs, ignoring whitespace and comments."""
import glob, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
BLOCKS = [  # chapter, text that identifies the block, program
    ("101", "public union PlaceOrderResult", "Unions"),
    ("101", "public closed record DeliveryState", "Unions"),
    ("105", "class UniqueEmailAttribute", "Api"),
    ("233", "class BasketTools", "Mcp"),
]

def norm(code):
    code = re.sub(r"^#.*$", "", code, flags=re.M)           # the #if around a removable arm
    return re.sub(r"\s+", "", re.sub(r"//.*$", "", code, flags=re.M))

bad = 0
for chapter, marker, program in BLOCKS:
    compiled = norm((pathlib.Path(__file__).parent / program / "Program.cs").read_text("utf-8"))
    for folder in ("chapters", "chapters/uk"):
        path = glob.glob(str(ROOT / folder / f"{chapter}-*.md"))[0]
        fences = re.findall(r"```csharp\n(.*?)```", pathlib.Path(path).read_text("utf-8"), re.S)
        hits = [b for b in fences if marker in b]
        if len(hits) != 1:
            print(f"{path}: {len(hits)} blocks contain {marker!r}"); bad += 1; continue
        for piece in hits[0].split("\n\n"):
            if norm(piece) not in compiled:
                print(f"{path}: not the code in {program}/Program.cs:\n{piece}\n"); bad += 1
print(f"samples: {len(BLOCKS)} blocks in two languages, {bad} mismatches")
sys.exit(bool(bad))
