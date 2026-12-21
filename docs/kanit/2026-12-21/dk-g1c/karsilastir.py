# dk-g1c: dört koşunun (g1b / g1c × UTC / İstanbul) yan yana karşılaştırması — API alanları ve ekrandaki satır / gösterge / öneri / not / seçenekler AYNI mı, cümle nasıl değişti.
import json, sys, re
N = lambda o: re.sub(r"[a-z]+-[0-9a-f]{8}-[0-9a-f-]{27}", "ID", json.dumps(o, sort_keys=True))
R = {k: json.load(open(f"{k}.json")) for k in ("g1b-UTC", "g1c-UTC", "g1b-IST", "g1c-IST")}
for k, d in R.items():
    print(k, "fatal", d.get("fatal"), "pageErrors", d.get("pageErrors"), "narrow", d.get("narrow"))
def strip(f):
    return None if not f else {x: f[x] for x in ("kpi", "rows", "value", "note", "options")}
for tz in ("UTC", "IST"):
    b, c = R[f"g1b-{tz}"]["cases"], R[f"g1c-{tz}"]["cases"]
    print(f"\n######## {tz}")
    for name in c:
        apis = "AYNI" if N(b[name]["api"]) == N(c[name]["api"]) else "FARKLI"
        line = [f"{name}: API {apis}"]
        for fk in ("form", "editForm"):
            fb, fc = b[name].get(fk), c[name].get(fk)
            if not fc and not fb: continue
            same = "AYNI" if N(strip(fb)) == N(strip(fc)) else "FARKLI"
            line.append(f"{fk} satır/gösterge/öneri/not/seçenek {same}")
            line.append(f"\n     g1b: {fb['sentence'] if fb else '-'}\n     g1c: {fc['sentence'] if fc else '-'}")
        print(" ".join(line))
        if apis == "FARKLI":
            print("   g1b", json.dumps(b[name]["api"])[:600]); print("   g1c", json.dumps(c[name]["api"])[:600])
# saat dilimi: g1c UTC ↔ İstanbul cümleleri
print("\n######## g1c UTC ↔ İstanbul")
for name in R["g1c-UTC"]["cases"]:
    for fk in ("form", "editForm"):
        a, b2 = R["g1c-UTC"]["cases"][name].get(fk), R["g1c-IST"]["cases"][name].get(fk)
        if a or b2: print(name, fk, "AYNI" if N(a) == N(b2) else f"FARKLI\n  {a and a['sentence']}\n  {b2 and b2['sentence']}")
