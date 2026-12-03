# (f) birleşiminin e2e komşu listesi: kendi taramam (Mİ-2 deseni, BKT-1 deseni, geri yükleme / devir deseni) ∪ ajan listeleri ∪ şema kapısı + yedek;
# her senaryo için komut (package.json'da test:<ad> varsa npm run, yoksa node <dosya>) ve süre tahmini (docs/kanit'teki en son kanit kaydı).
# Kullanım: python3 -I e2e-liste.py <ağaç> <çıktı.json>
import json, glob, os, re, subprocess, sys
kok, cikti = sys.argv[1], sys.argv[2]
def grep(desen):
    r = subprocess.run(["git", "-C", kok, "grep", "-lE", desen, "--", "test/e2e"], capture_output=True, text=True)
    return [x for x in r.stdout.split() if x.endswith(".mjs")]
DESEN = {
  "mi2": r"hof-rc|report-center|data-report=",
  "bkt1": r'data-period-from|data-filter="(from|to)"|data-from|data-pos-filter|pos/sales|data-match-date|issueDate|hof-toast-long|data-group-toggle|data-vat-root|hof-rc-summary|data-select-all|waStatement|data-period="range"',
  "dv": r"Geri Yükle|/restore|restoreCompany|stagedRestore|geri-yukle|data-restore|Verisini Sıfırla|/api/devir|bakim-kipi|Devri Geri Al",
}
kaynak = {}
for k, d in DESEN.items():
    for f in grep(d): kaynak.setdefault(f, set()).add(k)
EK = ["test/e2e/sema-kapisi-bs7.mjs", "test/e2e/senaryo-yedeksiz-sil-249.mjs", "test/e2e/senaryo-whatsapp-gonder-248.mjs", "test/e2e/senaryo-mi2-251.mjs",
      "test/e2e/senaryo-225-uyari.mjs", "test/e2e/sirket-canli-yetki-244.mjs", "test/e2e/run.mjs"]
for f in EK: kaynak.setdefault(f, set()).add("ek")
YARDIMCI = {"test/e2e/stil-uyum.mjs"}
pkg = json.load(open(os.path.join(kok, "package.json")))["scripts"]
yol2script = {}
for ad, s in pkg.items():
    m = re.search(r"(test/e2e/[\w.-]+\.mjs)", s)
    if ad.startswith("test:") and m and not m.group(1) in yol2script: yol2script[m.group(1)] = ad
# süre tahmini
sure = {}
for j in sorted(glob.glob(os.path.join(kok, "docs/kanit/**/*.json"), recursive=True), key=os.path.getmtime):
    try: d = json.load(open(j))
    except Exception: continue
    if not isinstance(d, dict) or "sure_sn" not in d: continue
    m = re.search(r"(test/e2e/[\w.-]+\.mjs)", str(d.get("komut", "")))
    if m and (d.get("ozet") or {}).get("basarisiz", 1) == 0: sure[m.group(1)] = d["sure_sn"]
    elif m:
        s = str(d.get("komut", ""))
        for yol, ad in yol2script.items():
            pass
for yol, ad in yol2script.items():
    pass
liste = []
for f in sorted(kaynak):
    if f in YARDIMCI: continue
    if not os.path.exists(os.path.join(kok, f)): continue
    liste.append({"dosya": f, "kaynak": sorted(kaynak[f]), "script": yol2script.get(f, ""), "sure": sure.get(f)})
json.dump(liste, open(cikti, "w"), ensure_ascii=False, indent=1)
bilinmeyen = [x["dosya"] for x in liste if x["sure"] is None]
print("toplam", len(liste), "· script'li", sum(1 for x in liste if x["script"]), "· süresi bilinen", len(liste) - len(bilinmeyen),
      "· bilinen toplam", round(sum(x["sure"] or 0 for x in liste)), "sn")
print("süresi bilinmeyen:", " ".join(os.path.basename(x)[:-4] for x in bilinmeyen))
