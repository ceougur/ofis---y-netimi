# 2.5.2 ana oturum — D4a TUR 2 + 3 + 4 BİRLİKTE yeniden koşusunun MUTASYON ÖRNEKLEMİ (ajanların kendi mutant listelerinden; mutant metinleri AYNEN).
# Kullanım: python3 -I mut234.py <kopya kökü> <parça> <çıktı.json>   parça: MA (D4a4 1–6) · MB (D4a4 7–12) · MC (D4a2 + D4a3 çekirdek örneği)
# Her mutant: dosyada eski metin TAM BİR KEZ olmalı (değilse 'UYGULANAMADI' yazılır, atlanır) → hedef testler iki TZ → dosya özgün içeriğe geri yazılır.
import json, os, subprocess, sys, time
SP = "/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad"
ANA = "/home/user/ofis---y-netimi"
root, parca, out = sys.argv[1], sys.argv[2], sys.argv[3]
KANIT = SP + "/k252-d4a234/kanit"

def yukle(src):
    lines = src.split("\n"); cut = len(lines)
    for i, l in enumerate(lines):
        if l.startswith(("for ", "res = [", "results = ", "out_path", "want =")):
            cut = i; break
    g = {"__name__": "mut234_yukle"}
    eski = sys.argv; sys.argv = ["x", "/dev/null", "UTC", "/dev/null"]
    try:
        exec("\n".join(lines[:cut]), g)
    finally:
        sys.argv = eski
    return g

def git_show(ref):
    return subprocess.run(["git", "-C", ANA, "show", ref], capture_output=True, text=True, check=True).stdout

g2 = yukle(open(SP + "/k252-d4a2/mutant.py", encoding="utf-8").read())
g3 = yukle(git_show("t252-d4a3-uc:docs/kanit/2026-12-03/d4a3/mutasyon.py.txt"))
g4 = yukle(git_show("t252-d4a4-uc:docs/kanit/2026-12-03/d4a4/betik-mutant.py.txt"))
D2 = [("d4a2 " + m[0], m[1], m[2], m[3], g2["TESTS"]) for m in g2["M"]]
D3 = [("d4a3 " + m[0], m[1], m[2], m[3], g3["T"]) for m in g3["M"]]
D4 = [("d4a4 " + m[0], m[1], m[2], m[3], m[4].split()) for m in g4["M"]]
ORNEK = {
    "MA": D4[:6],
    "MB": D4[6:],
    "MC": [m for m in D2 if m[0].split()[1] in ("M05", "M06", "M07")] + [m for m in D3 if m[0].split()[1] in ("M01", "M04", "M13", "M16")],
}
sec = ORNEK[parca]
res = json.load(open(out)) if os.path.exists(out) else []
for name, rel, old, new, tests in sec:
    path = os.path.join(root, rel)
    orig = open(path, encoding="utf-8").read()
    n = orig.count(old)
    if n != 1:
        res.append({"mutant": name, "dosya": rel, "durum": f"UYGULANAMADI (eski metin {n} kez)"})
        print(name, "UYGULANAMADI", n, flush=True)
        json.dump(res, open(out, "w"), ensure_ascii=False, indent=1)
        continue
    try:
        open(path, "w", encoding="utf-8").write(orig.replace(old, new))
        for tz in ("UTC", "Europe/Istanbul"):
            ad = "d4a234-mut-" + name.split()[0] + "-" + name.split()[1] + "-" + tz.replace("/", "-")
            env = dict(os.environ, TZ=tz, HUKUK_LICENSE_URL="http://127.0.0.1:9", KANIT_DIR=KANIT)
            t0 = time.time()
            p = subprocess.run(["timeout", "-k", "5", "600", "node", ANA + "/tools/kanit.mjs", "kos", ad, "--", "node", "--disable-warning=ExperimentalWarning", "--test", "--test-concurrency=1", *tests],
                               cwd=root, env=env, capture_output=True, text=True)
            line = [l for l in p.stdout.splitlines() if l.startswith(f"[kanit] {ad}:")]
            fails = [l.strip() for l in p.stdout.splitlines() if l.lstrip().startswith("not ok")]
            olu = p.returncode != 0
            res.append({"mutant": name, "dosya": rel, "tz": tz, "cikis": p.returncode, "durum": "ÖLDÜ" if olu else "YAŞADI", "ozet": line[-1] if line else "okunamadı", "kirmizi": fails[:6], "sure_sn": round(time.time() - t0, 1)})
            print(name, tz, "ÖLDÜ" if olu else "YAŞADI", (line[-1][:150] if line else "okunamadı"), flush=True)
            json.dump(res, open(out, "w"), ensure_ascii=False, indent=1)
    finally:
        open(path, "w", encoding="utf-8").write(orig)
print("bitti", parca, flush=True)
