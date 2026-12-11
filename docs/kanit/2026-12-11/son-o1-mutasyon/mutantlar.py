# son-o1 İş 5 — mutantlar (her biri preflight.mjs'te TEK yerde, tam bir kez eşleşmeli).
import sys
M = {
 "m1-azalis-kolu-yok": ("if (pending < 0 && !unoffsetBetween) out.push(", "if (false && pending < 0 && !unoffsetBetween) out.push("),
 "m2-karsilanmis-da-durdurur": ("upToK.reduce((sum, item) => sum + delta(item), 0)", "upToK.reduce((sum, item) => sum + Math.min(0, delta(item)), 0)"),
 "m3-mahsupsuz-ay-yok-sayilir": ("if (pending < 0 && !unoffsetBetween) out.push(", "if (pending < 0) out.push("),
 "m4-onceki-yil-da-durdurur": ("const changed = changedAll.filter(row => String(row.ay).slice(0, 4) === kdvYear);", "const changed = changedAll.filter(row => String(row.ay).slice(0, 4) <= kdvYear);"),
 "m5-tutar-ters-artti": ("out.push(rowOf(last, Number(last.inMinor) + pending, { azalis: true }))", "out.push(rowOf(last, Number(last.inMinor) - pending, { azalis: true }))"),
 "m6-esik-1-tl": ("if (pending < 0 && !unoffsetBetween) out.push(", "if (pending < -100 && !unoffsetBetween) out.push("),
 "m7-K-sonrasi-mahsup-sayilmaz": (" + valid.filter(item => monthLastDay(item.month) > K).reduce((sum, item) => sum + Math.max(0, delta(item)), 0));", ");"),
}
if __name__ == "__main__":
    name, path = sys.argv[1], sys.argv[2]
    old, new = M[name]
    s = open(path, encoding="utf-8").read()
    n = s.count(old)
    if n != 1:
        sys.exit(f"{name}: eşleşme {n}")
    open(path, "w", encoding="utf-8").write(s.replace(old, new))
    print(f"{name}: uygulandı")
