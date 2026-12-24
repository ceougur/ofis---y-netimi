# Alış Fiyatı kuralının mutantları: her biri ayrı kopyada, alis-fiyati-255 + gunluk-255'in G4 bölümü. Beklenen: her mutant KIRMIZI.
import os, re, subprocess, sys
A = "/root/destek-ortam/ana-yk/ek-tmp/g5/mut"
T = "/root/destek-ortam/ana-yk/ek-tmp/g5"
SP, RN, ST = "server/lib/stock-price.mjs", "server/lib/devir/renew.mjs", "server/routes/stock.mjs"
M = [
 ("taban", None, "", ""),
 ("m1-duzenle-hep-gecer", SP, "was === null || (was >= 0 && near(card, was))", "true"),
 ("m2-bosluk-yok-sayilir", SP, "      if (!near(row.oldPrice, before)) value = row.oldPrice; // arada geçmişe düşmemiş bir değişiklik var: ondan sürer\n", ""),
 ("m3-kart-hep-yazilir", SP, "card: near(card, chain.at(-1)?.newPrice ?? card) ? value : card", "card: value"),
 ("m4-yenile-durmaz", RN, "if (base && live.price !== base.price && session.some(", "if (false && session.some("),
 ("m5-yenile-bosluk", SP, "row.gap ? row.oldPrice : value", "value"),
 ("m6-yenile-silinen-ocak", RN, "session: session.filter(row => !gone.has(row.sourceId))", "session"),
 ("m7-eski-sahip-yok", ST, "    dropPrice(itemId, { user, sourceId }) {\n      this.settlePrices(itemId, sourceId);\n", "    dropPrice(itemId, { user, sourceId }) {\n"),
 ("m8-izin-payi-yok", SP, "const EDIT_MS = 10_000;", "const EDIT_MS = 0;"),
 ("m9-yenile-kart-hep", RN, "if (near(live.price, own.at(-1)?.newPrice ?? base?.price ?? live.price)) store.run", "store.run"),
 ("m10-fiyatsiz-gecer", ST, "const rule = was === null && !(price > 0) ? NEVER : was;", "const rule = was;"),
]
env = dict(os.environ, HUKUK_LICENSE_URL="http://127.0.0.1:9", NODE_NO_WARNINGS="1", TMPDIR=T + "/tmp-mut", TZ="UTC")
kotu = 0
for ad, yol, eski, yeni in M:
    if yol:
        p = f"{A}/{yol}"; asil = open(p, encoding="utf-8", newline="").read()
        if asil.count(eski) != 1: print(ad, "UYGULANMADI", asil.count(eski)); kotu += 1; continue
        open(p, "w", encoding="utf-8", newline="").write(asil.replace(eski, yeni))
    try:
        out = subprocess.run(["timeout", "-k", "5", "300", "node", "--test", "--test-concurrency=2", "--test-reporter=spec", "--test-name-pattern=G4|Alış Fiyatı|adımlar|geçmiş|dizi|alış|giriş", "test/alis-fiyati-255.test.mjs", "test/gunluk-255.test.mjs"], cwd=A, env=env, capture_output=True, text=True)
    finally:
        if yol: open(p, "w", encoding="utf-8", newline="").write(asil)
    s = out.stdout
    g = lambda k: (re.search(rf"^ℹ {k} (\d+)", s, re.M) or [0, "?"])[1]
    red = sorted(set(x.strip()[2:110] for x in re.findall(r"^\s+✖ .*$", s, re.M)))
    print(f"{ad}: çıkış {out.returncode} · geçti {g('pass')} kırmızı {g('fail')} iptal {g('cancelled')} · {'YAKALANDI' if out.returncode == 1 and g('fail') not in ('0','?') else ('YEŞİL' if out.returncode == 0 else 'BELİRSİZ')}")
    for r in red[:4]: print("     ", r)
    sys.stdout.flush()
