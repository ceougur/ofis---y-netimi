"""Ç6-ÖN adım 7: düzeltme mutantlarını üretir (commit EDİLMEZ). Kullanım: mutant_uret.py <kaynak financial-statements.mjs> <çıktı klasörü>
M1 koşul devre dışı (eski davranış); M2 KALAN yerine ham fark (yazılmış fişler düşülmez); M3 dönem içi süzgeç kaldırıldı (fiş dönem dışında da KALAN)."""
import sys, os

src, out = sys.argv[1], sys.argv[2]
s = open(src, encoding="utf-8").read()
KOS = "    if (posted?.active.some(voucher => voucher.date >= from)) {\n      const live = ledger.build();"
KAL = "correction = ruleDiffRemainder({ diff: fullRuleDiff(part, [], live, cover), posted, subledger"
assert s.count(KOS) == 1 and s.count(KAL) == 1
M = {
    "M1-kosul-yok": s.replace(KOS, KOS.replace("if (posted?.active.some(voucher => voucher.date >= from))", "if (false && posted?.active.some(voucher => voucher.date >= from))")),
    "M2-ham-fark": s.replace(KAL, KAL.replace(", posted, subledger", ", posted: { ...posted, byYear: new Map() }, subledger")),
    "M3-donem-suzgeci-yok": s.replace(KOS, KOS.replace("posted?.active.some(voucher => voucher.date >= from)", "posted?.active.length")),
}
os.makedirs(out, exist_ok=True)
for ad, t in M.items():
    assert t != s, ad
    open(os.path.join(out, ad + ".mjs"), "w", encoding="utf-8").write(t)
    print(ad, "yazıldı")
