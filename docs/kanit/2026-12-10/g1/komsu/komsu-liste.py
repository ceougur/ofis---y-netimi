# G1 komşu listesi (ders 10 / 58 / 60): python3 -I komsu-liste.py <ağaç kökü> <çıktı klasörü> — komsu-hepsi.txt + gruplar + ≤ ~15 dk'lık parçalar (dosya sayısıyla dengeli).
import glob, os, re, subprocess, sys
root, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
T = lambda pat: sorted(os.path.relpath(p, root) for p in glob.glob(os.path.join(root, "test", pat)))
groups = {}
# (1) taramayla: değişen işlevleri / alanları doğrudan anan testler
grep = subprocess.run(["git", "grep", "-l", "-e", "oldRulePinnedPlans", "-e", "pinnedOld", "-e", "ledgerPlansOf", "-e", "ledgerPlansByAccount", "-e", "createAccountLines", "-e", "excelPaid", "-e", "frozenInside", "--", "test"], cwd=root, capture_output=True, text=True).stdout.split()
groups["tarama"] = sorted(p for p in grep if p.endswith(".test.mjs") and not p.startswith("test/bagimsiz/"))
# (2) görev metninin adlandırdıkları: devir, Dönem Kilidi / 2.4.9 dondurması, Kural Farkı Düzeltme, hız eşdeğerliği, cari / plan / Mizan / Ekstre / Yaşlandırma / Açık Faturalar
groups["devir"] = T("devir-*.test.mjs")
groups["kilit-dondurma"] = sorted(set(T("donmus-defter*.test.mjs") + T("donem*.test.mjs") + T("*kilit*.test.mjs")))
groups["kural-farki"] = sorted(set(T("kural-farki*.test.mjs") + T("c6h-*.test.mjs")))
groups["hiz-esdegerlik"] = sorted(set(T("*esdegerlik*.test.mjs")))
rx = re.compile(r"cari|mizan|ekstre|yaslandirma|acik-fatura|taksit|plan-|excel|acilis", re.I)
groups["cari-okuyucular"] = sorted(p for p in T("*.test.mjs") if rx.search(os.path.basename(p)))
# (3) ders 60: BÜTÜN mutabakat ve güvenilirlik testleri; (4) ders 58: beş kaynak tarayıcı
groups["mutabakat-guvenilirlik"] = sorted(set(T("*mutabakat*.test.mjs") + T("guvenilirlik*.test.mjs")))
groups["tarayici"] = ["test/lisans-servisi-izolasyonu.test.mjs", "test/platform-tasinabilirlik.test.mjs", "test/yazim-duzeni.test.mjs", "test/ci-kapi-listesi.test.mjs", "test/kanit-araci.test.mjs"]
seen, allv = set(), []
for name, files in groups.items():
    open(os.path.join(out, f"komsu-{name}.txt"), "w").write("\n".join(files) + "\n")
    for f in files:
        assert os.path.isfile(os.path.join(root, f)), f
        if f not in seen:
            seen.add(f); allv.append(f)
open(os.path.join(out, "komsu-hepsi.txt"), "w").write("\n".join(allv) + "\n")
n = int(sys.argv[3]) if len(sys.argv) > 3 else 6
for i in range(n):
    open(os.path.join(out, f"komsu-parca-{i:02d}.txt"), "w").write("\n".join(allv[i::n]) + "\n")
print({k: len(v) for k, v in groups.items()}, "toplam", len(allv))
