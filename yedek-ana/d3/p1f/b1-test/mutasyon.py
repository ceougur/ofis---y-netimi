# P1f B1 mutasyon koşusu (ana oturum): her mutasyon tek tek uygulanır, dar test kümesi koşulur, dosya geri yüklenir.
# Kullanım: python3 -I mutasyon.py <mutasyon ağacı> <çıktı klasörü>
import json, os, subprocess, sys

W, OUT = sys.argv[1], sys.argv[2]
ACC = "server/routes/accounts.mjs"
TESTS = ["test/p1f-whatsapp-gecikmis-253.test.mjs", "test/whatsapp-onizleme-olcek-248.test.mjs"]
WA_DETAIL = "...waOverdueOf(planList, views), overdueInstallments: ledger.totals.overdue, ...tykTotals(tyk), ...(shown"
WA_FACTS = "...waOverdueOf(planList, views), overdueInstallments: ledger.totals.overdue, ...tykTotals(tyk) } : ledger.totals };"
MUT = [
    ("M0-mutasyonsuz", ACC, None, None),
    ("MB1-taksitsiz-kalan-dahil", ACC, "const late = view ? roundMoney((Number(view.totals.overdue) || 0) - (Number(view.totals.overdueRest) || 0)) : Number(plan.totals?.overdue) || 0;", "const late = view ? roundMoney(Number(view.totals.overdue) || 0) : Number(plan.totals?.overdue) || 0;"),
    ("MB2-adet-kendi-hesabindan", ACC, "overdueCount += Number((view ? view.totals : plan.totals)?.overdueCount) || 0;", "overdueCount += Number(plan.totals?.overdueCount) || 0;"),
    ("MB3-tutar-kendi-hesabindan", ACC, "const late = view ? roundMoney((Number(view.totals.overdue) || 0) - (Number(view.totals.overdueRest) || 0)) : Number(plan.totals?.overdue) || 0;", "const late = Number(plan.totals?.overdue) || 0;"),
    ("MB4-cekirdek-siradaki-kendi", ACC, "return planSummaryOf(view ? { ...plan, next: view.next } : plan);", "return planSummaryOf(plan);"),
    ("MB5-tam-okuma-siradaki-kendi", ACC, ": { ...plan, next: view.next });", ": plan);"),
    ("MB6-tam-okuma-gecikmis-eski", ACC, WA_DETAIL, "overdueInstallments: ledger.totals.overdue, ...tykTotals(tyk), ...(shown"),
    ("MB7-cekirdek-gecikmis-eski", ACC, WA_FACTS, "overdueInstallments: ledger.totals.overdue, ...tykTotals(tyk) } : ledger.totals };"),
    ("MB8-kapali-kart-sayilir", ACC, "      if (plan.status === \"closed\") continue;\n      const view = views?.get(plan.id);", "      const view = views?.get(plan.id);"),
    ("MB9-eksi-kirpilmaz", ACC, "overdue = roundMoney(overdue + Math.max(0, late));", "overdue = roundMoney(overdue + late);"),
]
env = dict(os.environ, HUKUK_LICENSE_URL="http://127.0.0.1:9", TZ="Europe/Istanbul")
res = []
for name, rel, old, new in MUT:
    path = os.path.join(W, rel)
    src = open(path, encoding="utf-8").read()
    if old is not None and src.count(old) != 1:
        res.append({"mutasyon": name, "durum": f"UYGULANAMADI ({src.count(old)} eşleşme)"})
        print(json.dumps(res[-1], ensure_ascii=False), flush=True)
        continue
    if old is not None:
        open(path, "w", encoding="utf-8").write(src.replace(old, new))
    try:
        log = os.path.join(OUT, f"{name}.txt")
        with open(log, "w", encoding="utf-8") as fh:
            code = subprocess.run(["timeout", "1800", "bash", "/root/destek-ortam/yuk-kilit.sh", "node", "--test", "--test-concurrency=1", "--test-reporter=tap", *TESTS], cwd=W, env=env, stdout=fh, stderr=subprocess.STDOUT).returncode
        text = open(log, encoding="utf-8").read()
        count = {k: next((line.split()[2] for line in text.splitlines() if line.startswith(f"# {k} ")), "?") for k in ("tests", "pass", "fail", "cancelled", "skipped")}
        failed = [line.strip()[:150] for line in text.splitlines() if line.lstrip().startswith("not ok")][:8]
        if old is None:
            durum = "TEMEL YEŞİL" if code == 0 and count["fail"] == "0" else "TEMEL KIRMIZI"
        else:
            durum = "OLDU" if code != 0 and count["fail"] not in ("0", "?") else "YASADI"
        res.append({"mutasyon": name, "cikis": code, **count, "durum": durum, "kirmizi": failed})
    finally:
        open(path, "w", encoding="utf-8").write(src)
    print(json.dumps(res[-1], ensure_ascii=False), flush=True)
json.dump(res, open(os.path.join(OUT, "mutasyon-ozet.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
