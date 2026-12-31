"""Generate cache-safe module URLs from content hashes (static GitHub Pages).
Run before sync-predator-test.py. Preserve external import-map entries."""
import argparse,hashlib,json,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def revision(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()[:12]
def render(source):
    match=re.search(r'(<script type="importmap">)([\s\S]*?)(</script>)',source)
    if not match: raise ValueError("Production import map not found")
    mapping=json.loads(match[2]);imports={k:v for k,v in mapping["imports"].items() if not k.startswith("./src/")}
    for path in sorted((ROOT/"src").rglob("*.js")):
        if path.name.endswith(".test.js") or path.name in {"save-system-predator-test.js"}:continue
        rel="./"+path.relative_to(ROOT).as_posix()
        imports[rel]=rel+"?rev="+revision(path)
    mapping["imports"]=imports
    block="\n"+"\n".join("      "+line for line in json.dumps(mapping,indent=2).splitlines())+"\n    "
    source=source[:match.start(2)]+block+source[match.end(2):]
    for pattern in [r'(src=")(\./src/boot\.js)(?:\?rev=[a-f0-9]+)?(")',r'(href=")(\./src/ui/[^"?#]+\.css)(?:\?rev=[a-f0-9]+)?(")']:
        source=re.sub(pattern,lambda m:m[1]+m[2]+"?rev="+revision(ROOT/m[2][2:])+m[3],source)
    return source
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--check",action="store_true");args=p.parse_args()
    file=ROOT/"index.html";original=file.read_text();generated=render(original)
    if args.check:
        if original!=generated:raise SystemExit("Runtime import map stale; run tools/sync-runtime-importmap.py")
        print("Runtime content hashes match")
    else:file.write_text(generated)
