"""2.5.2 ana oturum (04.12) — DK B3 / B4 / B7 yeniden denemesinin sonuçları: iş listesi D (BM-D4A9-5) + C (S-DERS59-1 SORULACAK) + KAYIT.
Kullanım: T=$(date -u +%H:%M) python3 -I kayit-b347.py"""
import os

T = os.environ["T"]
KOK = "/home/user/ofis---y-netimi/docs/"
IS = KOK + "2.5.2-IS-LISTESI.md"
KY = KOK + "2.5.2-IS-LISTESI-KAYIT.md"

D_SATIR = (
    f"- BAŞ MİMAR KARARI 04.12.2026 {T} UTC — BM-D4A9-5 (DK B3 / B4 / B7 YENİDEN DENEMESİNİN SONUÇLARI — BM-D4A9-4 (5)'in devamı; ana oturum, TUR 9'un ürün kodu e8d6fbd84, "
    "iki TZ (UTC ve İstanbul çıktıları yalnız rastgele kimliklerde ayrışıyor); dar kontrolün betiklerine Aralık KDV mahsubu eklendi; not defteri k252-b347/; kullanıcıya gösterilir, değiştirebilir): "
    "(1) B3 KAPANDI — Aralık mahsupsuzken devir ön denetimde DURUYOR (409, açık Türkçe ileti: 'Ön denetimde devri durduran 1 neden var … Verileriniz değişmedi.' — S-D4A2-1 = A); mahsupla devir "
    "bitti, Mutabakat kırmızısı devirli ve devirsizde boş, 2027 KDV Özeti devirli = devirsiz (iki TZ). Yan gözlem: devirli dosyada Aralık 2026 KDV Özeti sıfır gösteriyor (dönem arşivde) — "
    "B8 ile aynı kök ('geçen yıl seçilince arşiv ipucu yok; Arşivi Aç yok') → D5 girdisi: arşivdeki döneme bakan her raporda 'bu dönem arşivde' notu + Arşivi Aç. "
    "(2) B4 SÜRÜYOR ve bir KABUL ÖLÇÜTÜ HATASIDIR (soru değil): örnek (bugün 05.01.2027) Uzman Müşteri — 10.11.2026 satış faturası 10.000,00 (vade 30.11.2026), 20.12.2026 tahsilat 4.000,00, "
    "31.12.2026 devir 'Borç ve Alacakları Aktar' (devrin varsayılan seçeneği), 02.01.2027 tahsilat 1.000,00, bakiye 5.000,00. Devirsiz: 31–60 gün 5.000,00. Devirli: 1–30 gün 4.000,00 + 31–60 gün "
    "1.000,00 — devir yıl içinde kapanmış borcu 'Devir — Borç Toplamı 4.000,00' ve karşılığını 'Devir — Alacak Toplamı 4.000,00' olarak 01.01.2027 tarihiyle, açık faturayı 6.000,00 (vade "
    "30.11.2026) olarak taşıyor; yaşlandırma kalan bakiyeyi en yeni borç hareketinden başlayarak dağıttığı için 01.01.2027 tarihli Borç Toplamı'nı açık borç sayıyor (ana oturum koddan okudu: "
    "yaşlandırmanın faturasız borç sırası tarih yeniden eskiye; devir açık kalemi asıl vadesiyle, toplam satırı devir günüyle sıralanıyor). 'Sadece Bakiyeyi Aktar'da bu örnekte dilimler doğru "
    "(31–60: 5.000,00). NEDEN SORU DEĞİL: kullanıcının 27.11.2026 15:21 UTC iletisindeki uzmanın İLK KABUL TESTİ (2.5.1 iş listesi, AYNEN: 'Yaşlandırma raporu da faturanın orijinal vadesini "
    "göstermeli.') ve devrin genel 'devirli = devirsiz' ölçütü beklenen sonucu zaten belirliyor (5.000,00 faturanın asıl vadesinde, 31–60); netleştirilecek yeni para / kapama kuralı yok (ders 43 "
    "netleştirme içindir) — BM-D4A9-4 (5)'teki 'kalırsa KULLANICIYA SORULUR' planı bu okumayla değişti (kullanıcı isterse yine soru yapılır). KALICI TESTİN AÇIĞI: uzman testi (2.5.1 kararı (1) ile "
    "kalıcı) vadeyi 20.12.2026 seçmiş — doğru dağıtım (16 gün) ile yanlış dağıtım (devir günü, 4 gün) AYNI 1–30 dilimine düşüyor, hata görünmüyordu. TUR 11 (yanıt beklemez; ders 46 — çalışan TUR 10'a "
    "gönderilmez): (a) yaşlandırma devirli = devirsiz, iki devir seçeneğinde de — devrin Borç / Alacak Toplamı satırları yıl içinde kapanmış hareketlerin özeti sayılır, açık kalem kendi asıl vadesiyle; "
    "yıl içinde kapanmamış faturasız borç (açılış, borç dekontu vb.) de devirsizdeki tarihiyle yaşlanır; çözüm cari ekstresinde görünen devir satırlarını ya da bakiyeleri DEĞİŞTİRECEKSE önce kullanıcıya "
    "sorulur; (b) kalıcı uzman testine ayırt edici veri: vade 30.11.2026 (doğru 31–60, yanlış 1–30) iki seçenekte; (c) yaşlandırma devirli ↔ devirsiz sınıf tablosu (ders 53 (b) gibi): tam açık fatura, "
    "kısmen ödenmiş fatura, faturasız açık borç, alacaklı (karşı yönlü) cari, kartlı cari, evraklı cari × iki seçenek × iki TZ; (d) eski kod kırmızısı (TUR 10'un ucunda) nedeniyle okunur. 'Faturasız' "
    "sütunu: aynı örnekte devirli dosyada 5.000,00 'Faturasız' (devirsizde boş) — B5 ile aynı kök (devir açık kalemi fatura sayılmıyor); S-KD3-3 = a ('Açık Faturalar devirli = devirsiz') gereği "
    "D4c TUR 2 / D5'te birlikte düzelir, ayrıca sorulmuyor. (3) B7 SÜRÜYOR (TUR 9 kodunda) — kapalı kartlı carinin türü değişirken 409 'Gerekirse yönetici dönem kilidini açmalı.' (devirli dosyada "
    "kilit açılamaz); Ocak'ta işlem görmüş evrağın kart notu da '… yönetici dönem kilidini açmalı.'; öteki sondalar (açık kalemli / kartlı / tedarikçi carinin türü, devir kartı, devir satırı, "
    "portföydeki evrak) doğru devir iletisini veriyor — TUR 10'un kapsamında (BM-D4A9-4 (4)); TUR 10'un yeniden koşusunda bu betikle yeniden denenir. (4) DERS ÖNERİSİ (S-DERS59-1, C'de): kabul testinin "
    "verisi ayırt edici seçilir.")

C_SATIR = (
    f"- S-DERS59-1 (SORULACAK 04.12.2026 {T} UTC; ders listesi anayasadadır — kullanıcı onayı olmadan eklenmez; para kuralı değil; D BM-D4A9-5 (4)): yeni ders önerisi — '59. KABUL TESTİNİN VERİSİ "
    "AYIRT EDİCİ SEÇİLİR: beklenen her sayı, olası yanlış yolların (dağıtım sırası, tarih yerine vade, devir günü, yuvarlama) her birinde FARKLI çıkacak veriyle seçilir; tek veriyle ayırt "
    "edilemiyorsa ikinci veri eklenir; kalıcı kabul testi yazılırken 'hangi yanlış kod bu testi geçerdi?' sorusu yazılı yanıtlanır (04.12.2026: uzmanın ilk kabul testi vadeyi 20.12 seçtiği için "
    "devirden sonra yaşlandırmanın yanlış dilimi testte görünmedi; dar kontrol vade 30.11 ile buldu).' A (öneri): eklenir. B: eklenmez (ders 7 yeter).")

KAYIT_SATIR = (
    f"- 04.12.2026 {T} UTC — BKT-3 ÇALIŞMA DALINA BİRLEŞTİ (yerelde; t252-bkt3-birlesim = f1a325716; belge dışı ağaç KC-35 + SE2 sınama ağacındaki 6b2b21ebd ile AYNI — fark 0 satır) + kanıt "
    "360f4b2c9 (docs/kanit/2026-12-04/ana-bkt3/; hız ABBA kötüleşme yok — Cari Listesi Bu Yıl +0,8 %, Ödeme Yapanlar +4,4 % oynaklık içinde, Grup Özeti −0,5 % / +1,1 %, toplamlar AYNI). "
    "Kaynak tarayıcılar ve gönderim yük düşünce (yük 10 / 4 çekirdek — TUR 9'un tam test parçası + kâhin cari İstanbul, DY1'in tam test parçası + sürücü, KM kâhin cari, SE2 sürücü; yeni yük "
    "başlatılmadı). DK B3 / B4 / B7 yeniden denemesi bitti → D BM-D4A9-5: B3 kapandı; B4 kabul ölçütü hatası (uzmanın ilk kabul testi; kalıcı testin verisi ayırt edemiyordu) → TUR 11; B7 TUR 10'da; "
    "S-DERS59-1 SORULACAK. D4a TUR 9 ajanı turunu kapattı ama ek koşuları (tam test parça 1, kâhin cari İstanbul) sürüyor — son rapor bekleniyor.")


def oku(yol):
    with open(yol, encoding="utf-8") as f:
        return f.read()


def yaz(yol, metin):
    with open(yol, "w", encoding="utf-8") as f:
        f.write(metin)


satirlar = oku(IS).split("\n")
assert not any("BM-D4A9-5" in s for s in satirlar), "BM-D4A9-5 zaten var"
assert not any("S-DERS59-1" in s for s in satirlar), "S-DERS59-1 zaten var"
d_yer = [i for i, s in enumerate(satirlar) if "BM-D4A9-4 (D4a TUR 9 raporu" in s]
assert len(d_yer) == 1, d_yer
satirlar.insert(d_yer[0] + 1, D_SATIR)
c_yer = [i for i, s in enumerate(satirlar) if s.startswith("## D. KARARLAR")]
assert len(c_yer) == 1, c_yer
assert satirlar[c_yer[0] - 1].startswith("- S-DISK-3"), satirlar[c_yer[0] - 1][:60]
satirlar.insert(c_yer[0], C_SATIR)
yaz(IS, "\n".join(satirlar))

k = oku(KY)
assert k.endswith("\n")
yaz(KY, k + KAYIT_SATIR + "\n")
print("yazıldı", T)
