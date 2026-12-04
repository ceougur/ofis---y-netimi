"""2.5.2 ana oturum (04.12) — S-DERS59-1 = A (kullanıcı AYNEN: "önerini uygula"): CLAUDE.md ders 59 + DURUM 53 SORU kaydı + iş listesi C / D + KAYIT.
Kullanım: T=<SS:DD> python3 -I ders59.py"""
import os

T = os.environ["T"]
KOK = "/home/user/ofis---y-netimi/"
CL = KOK + "CLAUDE.md"
IS = KOK + "docs/2.5.2-IS-LISTESI.md"
KY = KOK + "docs/2.5.2-IS-LISTESI-KAYIT.md"


def oku(yol):
    with open(yol, encoding="utf-8") as f:
        return f.read()


def yaz(yol, metin):
    with open(yol, "w", encoding="utf-8") as f:
        f.write(metin)


DERS = (
    "59. KABUL TESTİNİN VERİSİ AYIRT EDİCİ SEÇİLİR: beklenen her sayı, olası yanlış yolların (dağıtım sırası, tarih yerine vade ya da devir günü, yuvarlama) her birinde FARKLI "
    "çıkacak veriyle seçilir; tek veriyle ayırt edilemiyorsa ikinci veri eklenir; kalıcı kabul testi yazılırken 'hangi yanlış kod bu testi geçerdi?' sorusu yazılı yanıtlanır "
    "(04.12.2026: devir kabul testinin seçtiği vade doğru ve yanlış yaşlandırmayı aynı dilime düşürüyordu, hata ancak dar kontrolün başka vadeli verisinde göründü — kullanıcı "
    f"04.12.2026 {T} UTC, AYNEN: \"önerini uygula\")."
)

# 1) CLAUDE.md — ders 59 (58'in hemen ardına) + DURUM 53'e SORU kaydı
c = oku(CL)
assert "\n59. " not in c, "ders 59 zaten var"
satir = c.split("\n")
yer = [i for i, s in enumerate(satir) if s.startswith("58. YENİ TEST DOSYASI KAYNAK TARAYICILARIN KOMŞUSUDUR")]
assert len(yer) == 1, yer
assert satir[yer[0] + 1].startswith("### Verimlilik"), satir[yer[0] + 1][:40]
satir.insert(yer[0] + 1, DERS)
c = "\n".join(satir)
eski = "(BM-SORU-5). AÇIK SORU YOK (04.12 06:18 UTC). ÖNCEKİ DURUM 52"
assert c.count(eski) == 1, c.count(eski)
c = c.replace(eski, "(BM-SORU-5). AÇIK SORU YOK (04.12 06:18 UTC). "
              f"SORU (04.12 {T} UTC, kullanıcı AYNEN: \"önerini uygula\"): S-DERS59-1 = A — ders 59 eklendi (kabul testinin verisi ayırt edici seçilir) — iş listesi C / D (BM-SORU-6). "
              f"AÇIK SORU YOK (04.12 {T} UTC). ÖNCEKİ DURUM 52")
yaz(CL, c)

# 2) İş listesi — C'deki soru YANITLANDI, D'ye kullanıcı kararı
s = oku(IS).split("\n")
c_yer = [i for i, x in enumerate(s) if x.startswith("- S-DERS59-1 (SORULACAK 04.12.2026 08:03 UTC;")]
assert len(c_yer) == 1, c_yer
s[c_yer[0]] = s[c_yer[0]].replace(
    "- S-DERS59-1 (SORULACAK 04.12.2026 08:03 UTC;",
    "- S-DERS59-1 (SORULACAK 04.12.2026 08:03 UTC; SORULDU 04.12.2026 08:04 UTC — turun son iletisinde (A / B + öneri A), saat başı raporun sonunda yinelendi; "
    f"YANITLANDI 04.12.2026 {T} UTC = A (öneri; kullanıcı AYNEN: \"önerini uygula\" — D BM-SORU-6);", 1)
d_yer = [i for i, x in enumerate(s) if "BM-D4A9-5 (DK B3 / B4 / B7 YENİDEN DENEMESİNİN SONUÇLARI" in x]
assert len(d_yer) == 1, d_yer
s.insert(d_yer[0] + 1,
         f"- KULLANICI KARARI 04.12.2026 {T} UTC — BM-SORU-6 (kullanıcı AYNEN: \"önerini uygula\"; ders listesi anayasadadır, para kuralı değil — 5 dk yetkisi KULLANILMADI; o an C'de açık TEK "
         "soru vardı, S-DERS59-1, SORULDU durumundaydı (08:04 UTC turun son iletisi; saat başı raporda yinelendi)): S-DERS59-1 = A. UYGULANDI: CLAUDE.md ders listesine 59. madde eklendi "
         "(öneri metni; olay ve onay parantezde) + DURUM 53'e SORU kaydı. Etkisi (baş mimar): bundan sonra yazılan her kalıcı kabul testi 'hangi yanlış kod bu testi geçerdi?' sorusunu "
         "yazılı yanıtlar — D4a TUR 11'in görev metnine (B4'ün kalıcı testi, BM-D4A9-5 (2)(b): vade 30.11.2026, doğru 31–60 / yanlış 1–30) ve bundan sonraki dar kontrol görev "
         "metinlerinin 'NE ARA' bölümüne ('kabul testlerinin verisi yanlış yolu ayırt ediyor mu') girer; çalışan ajanlara GÖNDERİLMEZ (ders 46).")
yaz(IS, "\n".join(s))

# 3) KAYIT
k = oku(KY)
assert k.endswith("\n")
yaz(KY, k + f"- 04.12.2026 {T} UTC — S-DERS59-1 = A YANITLANDI (kullanıcı AYNEN: \"önerini uygula\"; D BM-SORU-6) → CLAUDE.md'ye ders 59 eklendi (kabul testinin verisi ayırt edici "
    "seçilir). Saat başı ara rapor 08:07 UTC'de verildi (07:52 tetiklemesi; yük 11,3 / 4 — yeni yük başlatılmadı). KM zinciri (KC-35 + SE2 sınama ağacında kâhin cari + defter iki TZ + "
    "kaynak tarayıcılar) bitti — sonuç ayrı kayıtta.\n")
print("yazıldı", T)
