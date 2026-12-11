# BM-UD4586D-G34 (BAŞ MİMAR KARARI): test/ud4586b-iade-kart-252.test.mjs içindeki (g3) / (g4) hücreleri ud4586d davranışına göre değiştirilir.
# Kullanım: python3 -I g34-uygula.py <test dosyası>   (dosya yerinde değişir; her değiştirme tam bir kez eşleşmezse durur)
import sys

yol = sys.argv[1]
metin = open(yol, encoding="utf-8").read()


def degistir(eski, yeni):
    global metin
    adet = metin.count(eski)
    if adet != 1:
        sys.exit(f"EŞLEŞME {adet} (1 bekleniyordu): {eski[:120]!r}")
    metin = metin.replace(eski, yeni)


degistir(
    "//     (kilitsizken yazılıp kilitten sonra düzenlenen iade — ölçü ilk yazılış), kilit kalkınca / geri alınınca kural düşer. Bu satırların beklenen sayısı tabanın (t252-ud4586-taban) GERÇEK\n"
    "//     kodundan (fark testi — kararlar o sınıfı değiştirmez; ana oturumun tablosu); işaretsizde v2.5.1'in gerçek koduyla eski ↔ yeni.\n",
    "//     (kilitsizken yazılıp kilitten sonra düzenlenen iade — ölçü ilk yazılış), kilit kalkınca / geri alınınca kural düşer (ud4586d: kart HEMEN 2.5.1'deki gibi kurulur — S-UD4586-3 = A,\n"
    "//     KS35-1 = A; g3 / g4 kurgusu BM-UD4586D-G34). Bu satırların beklenen sayısı tabanın (t252-ud4586-taban) GERÇEK kodundan (fark testi — kararlar o sınıfı değiştirmez; ana oturumun\n"
    "//     tablosu); g3 / g4'te 2.5.1'in kilitsiz sayıları; işaretsizde v2.5.1'in gerçek koduyla eski ↔ yeni.\n",
)
degistir(
    "//   (g) DEĞİŞMEYENLER: \"uzantı kural dışı iadeye de uygulanır\" (m10) → B2 verisinde F / D tabandan farklı (kırmızı).\n",
    "//   (g) DEĞİŞMEYENLER: \"uzantı kural dışı iadeye de uygulanır\" (m10) → B2 verisinde F / D tabandan farklı (kırmızı).\n"
    "//   (g3) / (g4) \"kilit değişince kartı yeniden kurmayan\" (e8f58a955) → kart 900 kalır, 12.01 tahsilatı yazılır (409 yerine 201) ve F / D / gecikmiş hayaletle farklı (kırmızı).\n",
)
degistir(
    "// g3 / g4: kilit kalkınca / geri alınınca kart yeniden hesaplanınca (kart tahsilatı düzenlemesi) kural düşer; kartın TUTARI ve bütün para sayıları tabanla aynı. Kartın taksit GÜNLERİ\n"
    "// karşılaştırılmaz: tabanda kart iade anında 600'e kesilmişti (01.03 taksiti silinmiş), yenide iade anında 900 kaldı (kural) — kural düşüp kart 350'ye inince kalan taksit tabanda 01.04,\n"
    "// yenide 01.03 günlü (ikisi de ödenmiş; açık taksit yok — kartın kesim sırası AYNEN, en son taksitten). Günlüğe yazılır.\n",
    "// g3 / g4 (ud4586d — BM-UD4586D-G34, BAŞ MİMAR KARARI; S-UD4586-3 = A, KS35-1 = A): kilit kaldırılınca / geri alınınca kart HEMEN güncel kilide göre kurulur — 2.5.1 ile aynı sayılar\n"
    "// (kart 300 / 300 / 0, F 0, D 700, gecikmiş 700). Kart ödendiği için 12.01 kart tahsilatı 2.5.1'deki gibi REDDEDİLİR (409 plan-paid; reddedilen istek veri yazmaz). Kartın taksit\n"
    "// GÜNLERİ karşılaştırılmaz (gunsuz; tutar ve açık taksit karşılaştırılır). Eski beklenti (kart 350 / 350 / 0, D 650) kilit kalktıktan sonra da 900 kalan karta (hayalet) dayanıyordu.\n",
)
degistir(
    "const B2_KURAL_DUSER = { db: [35000], kart: [35000, 35000, 0], acikTaksit: \"\", f: 0, d: 65000, bakiye: 65000, gecikmis: 65000 };\n",
    "const B2_KILITSIZ_GUNSUZ = { ...B2_KILITSIZ, db: [B2_KILITSIZ.db[0]] };\n"
    "// Ödenmiş karta tahsilat 2.5.1'deki gibi reddedilir (routes/plans.mjs K8 \"plan-paid\") — yanıt kodu + gövde okunur (ders 3); sayılar sonra oku()'dan.\n"
    "async function kartTahsilatiReddedilir(api, ids) {\n"
    "  const res = await api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: \"in\", amount: \"100\", method: \"cash\", date: \"2027-01-12\", cashForce: true });\n"
    "  assert.equal(res.status, 409, `ödenmiş karta 12.01 tahsilatı: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);\n"
    "  assert.equal(res.data?.code, \"plan-paid\", `ret nedeni: ${JSON.stringify(res.data).slice(0, 400)}`);\n"
    "}\n",
)
degistir(
    "  degismez(\"(g3) kilit kaldırılır, kart tahsilatı düzenlenir: kural düşer — tabanla aynı para sayıları\", B2_KURAL_DUSER, async ctx => {\n"
    "    const ids = await kur(ctx.api, { diger: 1000 });\n"
    "    await lockTo(ctx.api, \"\");\n"
    "    await editTahsilat(ctx.api, ids);\n",
    "  degismez(\"(g3) kilit kaldırılır: kart hemen 2.5.1 gibi (300 / 300 / 0, F 0, D 700, gecikmiş 700); ödenmiş karta 12.01 tahsilatı reddedilir (409 plan-paid)\", B2_KILITSIZ_GUNSUZ, async ctx => {\n"
    "    const ids = await kur(ctx.api, { diger: 1000 });\n"
    "    await lockTo(ctx.api, \"\");\n"
    "    await kartTahsilatiReddedilir(ctx.api, ids);\n",
)
degistir(
    "  degismez(\"(g4) kilit geri alınır (30.11 — fatura artık kilitli dönemde değil), kart tahsilatı düzenlenir: kural düşer — tabanla aynı para sayıları\", B2_KURAL_DUSER, async ctx => {\n"
    "    const ids = await kur(ctx.api, { diger: 1000 });\n"
    "    await lockTo(ctx.api, \"2026-11-30\");\n"
    "    await editTahsilat(ctx.api, ids);\n",
    "  degismez(\"(g4) kilit geri alınır (30.11 — fatura artık kilitli dönemde değil): kart hemen 2.5.1 gibi; ödenmiş karta 12.01 tahsilatı reddedilir (409 plan-paid)\", B2_KILITSIZ_GUNSUZ, async ctx => {\n"
    "    const ids = await kur(ctx.api, { diger: 1000 });\n"
    "    await lockTo(ctx.api, \"2026-11-30\");\n"
    "    await kartTahsilatiReddedilir(ctx.api, ids);\n",
)
# editTahsilat artık kullanılmıyorsa tanımı da kalkar (kullanılmayan yardımcı bırakılmaz).
if metin.count("editTahsilat(") == 1:
    bas = metin.index("// Kart tahsilatı (12.01) girilip düzenlenir (100 → 50)")
    son = metin.index("\n}\n", bas) + 3
    metin = metin[:bas] + metin[son:]
open(yol, "w", encoding="utf-8").write(metin)
print("G34 uygulandı:", yol)
