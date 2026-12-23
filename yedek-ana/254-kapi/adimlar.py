# adimlar.py <ağaç> <çıktı.tsv> — ci.yml'nin uçtan uca işindeki bütün ekran senaryoları (ad \t komut) + CI'de olmayan e2e dosyalarının dökümü (yardımcı / senaryo ayrımı okunur)
import re, sys, os, json, yaml
A, C = sys.argv[1:3]
y = yaml.safe_load(open(f"{A}/.github/workflows/ci.yml", encoding="utf-8")); pk = json.load(open(f"{A}/package.json", encoding="utf-8"))["scripts"]
def coz(c, d=0):
    m = re.match(r"npm run (?:-s |--silent )?(\S+)", c)
    return coz(pk.get(m.group(1), "?"), d + 1) if m and d < 4 else c
sat, kull = [], set()
for x in y["jobs"]["e2e"]["steps"]:
    r = (x.get("run") or "").strip()
    m = re.match(r"node tools/kanit\.mjs kos (\S+) (.+)$", r, re.S)
    if not m: continue
    ad, kom = m.group(1), m.group(2).strip()
    assert "\n" not in kom, (ad, kom[:200])
    dos = re.findall(r"test/e2e/\S+?\.mjs", coz(kom)); kull.update(dos)
    if ad.startswith("kahin"): continue
    env = " ".join(f"{k}={v}" for k, v in (x.get("env") or {}).items())
    sat.append((ad, (env + " " if env else "") + kom, ",".join(os.path.basename(d) for d in dos)))
open(C, "w", encoding="utf-8").write("".join("\t".join(s) + "\n" for s in sat))
al = sorted(f for f in os.listdir(f"{A}/test/e2e") if f.endswith(".mjs") and f"test/e2e/{f}" not in kull)
ice = {}
for f in os.listdir(f"{A}/test/e2e"):
    if f.endswith(".mjs"):
        for g in re.findall(r"""from ["']\./([^"']+\.mjs)["']|import\(["']\./([^"']+\.mjs)["']\)""", open(f"{A}/test/e2e/{f}", encoding="utf-8").read()): ice.setdefault(g[0] or g[1], []).append(f)
print("CI ekran adımı", len(sat), "· dosyasız adım", [s[0] for s in sat if not s[2]][:10])
print("CI dışı dosya", len(al))
print("  başka senaryonun içe aldığı (yardımcı):", " ".join(f for f in al if f in ice))
print("  bağımsız:", " ".join(f for f in al if f not in ice))
