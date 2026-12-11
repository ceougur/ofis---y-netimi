# ud4586d ana oturum denetleyicisi — hayalet2 JSON satırlarını kararlardan ve 2.5.1'den gelen beklenen sayılarla karşılaştırır (11.12.2026; kodu görmeden önce yazıldı).
# Kaynak: KS35-1 = A (kilit kalkınca kural kalkar, küçülme kurulur), S-KS35-2 = A (kilitliyken kart küçülmez), S-UD4586-3 = A + BM-SORU-38 (4) (yeniden kilitte kart kilitteki hâline döner;
# BAŞ MİMAR KARARI), kilitsiz hâlin sayıları = v2.5.1 (ilk hayalet koşusu + x1 koşusu). Para sütunları (bakiye) hiçbir kilit eyleminde değişmez.
import json, sys
def S(kart, acik, f, d, bakiye, gecikmis): return {"kart": kart, "acikTaksit": acik, "f": f, "d": d, "bakiye": bakiye, "gecikmis": gecikmis}
L = {"B2": S([90000, 90000, 0], "", 0, 70000, 70000, 70000),
     "K2": S([90000, 60000, 30000], "2027-04-01:30000", 30000, 100000, 130000, 100000),
     "x1": S([90000, 70000, 20000], "2027-04-01:20000", 20000, 100000, 120000, 100000)}
U = {"B2": S([30000, 30000, 0], "", 0, 70000, 70000, 70000),
     "K2": S([60000, 30000, 30000], "2027-04-01:30000", 30000, 100000, 130000, 100000),
     "x1": S([60000, 40000, 20000], "2027-04-01:20000", 20000, 100000, 120000, 100000),
     "K2-isaretsiz": S([60000, 30000, 30000], "2027-04-01:30000", 30000, 100000, 130000, 100000)}
L["K2-isaretsiz"] = U["K2-isaretsiz"]
def bekle(surum, veri, eylem, faz):
    kilitli_son = L[veri] if eylem == "kaldir-sonra-31.12" else U[veri]
    if surum == "yeni": return {"kilitli": L[veri], "kilitSonrasi": kilitli_son, "acilisSonrasi": kilitli_son}[faz]
    if surum == "goc": return {"kilitli": L[veri], "kilitSonrasi": None, "acilisSonrasi": kilitli_son}[faz]
    if surum == "v251": return U[veri]   # 2.5.1'de kilit kartı değiştirmez — U'nun kaynağı; tutmazsa beklenen sayı yeniden okunur
    return None
fark = 0; satir_say = 0
for yol in sys.argv[1:]:
    for ham in open(yol, encoding="utf-8"):
        r = json.loads(ham); satir_say += 1
        bas = f"{r['tz'] or '-':<16} {r['surum']:<7} {r['veri']:<13} {r['eylem']:<19}"
        bakiyeler = {r[faz]["bakiye"] for faz in ("kilitli", "kilitSonrasi", "acilisSonrasi") if r.get(faz)}
        notlar = []
        if len(bakiyeler) != 1: notlar.append(f"BAKİYE DEĞİŞTİ {sorted(bakiyeler)}"); fark += 1
        for faz in ("kilitli", "kilitSonrasi", "acilisSonrasi"):
            g = r.get(faz); b = bekle(r["surum"], r["veri"], r["eylem"], faz)
            ozet = f"{g['kart']}|{g['acikTaksit'] or '-'}|f{g['f']}|d{g['d']}|b{g['bakiye']}|g{g['gecikmis']}" if g else "YOK"
            if b is None: notlar.append(f"{faz}={ozet} (kayıt)"); continue
            ayri = [k for k in b if g is None or g.get(k) != b[k]]
            if ayri: fark += 1; notlar.append(f"{faz} FARK {','.join(ayri)}: {ozet} beklenen {b['kart']}|{b['acikTaksit'] or '-'}|f{b['f']}|d{b['d']}|b{b['bakiye']}|g{b['gecikmis']}")
            else: notlar.append(f"{faz} uyuyor")
        print(bas, "isaret", r.get("isaret"), "onarim", json.dumps(r.get("onarim"), ensure_ascii=False), "tahsilatDene", json.dumps(r.get("tahsilatDene"), ensure_ascii=False))
        for n in notlar: print("    ", n)
print(f"SONUÇ: {satir_say} satır, {fark} fark")
sys.exit(1 if fark or satir_say == 0 else 0)
