# kartlar ve geciken: devirli ↔ devirsiz (aynı koşu). Kullanım: python3 -I kart-karsi.py <json>
import json, sys
x = json.load(open(sys.argv[1]))
for ad in ["once", "son"]:
    a, b = x[ad]["devirsiz"], x[ad]["devirli"]
    for k in a["kartlar"]:
        if a["kartlar"][k] != b["kartlar"].get(k):
            print(ad, k, "KART devirsiz", a["kartlar"][k], "| devirli", b["kartlar"].get(k))
    ga = sorted(a["geciken"]); gb = sorted(b["geciken"])
    if ga != gb:
        print(ad, "GECIKEN devirsiz", ga, "\n   devirli", gb)
