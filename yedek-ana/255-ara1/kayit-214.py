import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
def bir(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:80]); t=t.replace(a,b)
bir("| bu farkın tek dar kontrolü (`dk-iade-1`) çalışıyor |","| yok (iade uyarısının geniş hâli kaldı: BM-255-SON-9) |")
bir("| son programla cari'nin bütün senaryoları ve Gider Ödemesi senaryoları koşuyor → İstanbul saatiyle bir kez daha |","| BİTTİ: son programla cari 38.446 + 4.609, muhasebe 335 senaryo (BM-255-SON-9); modelin kendi eksiği (rastgele-3) 2.5.6 bakımına |")
bir("| hız ölçümü (boş makine) · tam kapı (iki saat dilimi) · DOKUNMADAN KAYDET · günlük iş listesinin tamamı · mali müşavir ve ekran incelemesi · CI, Uzun Doğrulama, Windows iki kez · paket |","| ~~hız~~ · ~~günlük iş listesinin tamamı, mali müşavir ve ekran incelemesi~~ · ~~cümle denemesi~~ · tam kapı (iki saat dilimi) KOŞUYOR · 172 ekran adımı · DOKUNMADAN KAYDET · devir + yedek tatbikatı · CI, Uzun Doğrulama, Windows iki kez · paket |")
bir("## A. KAPSAM VE DURUM (00:12 UTC 25.12.2026)",f"## A. KAPSAM VE DURUM ({T} UTC 25.12.2026)")
t+=f"""
- BM-255-SON-9 ({T} UTC 25.12.2026): DAR KONTROL dk-inceleme-2 BİTTİ (8499a3f30 → 1cb3008b8; üç göz, raporlar `2.5.5-DEVAM/dk-inceleme-2-*-rapor.md`): YÜKSEK yok; programda 3, belgede 2 ORTA. Hepsini ana oturum üretti (betikler ana yedekte `255-ara1/dk2/`). DÖNGÜ FRENİ uygulandı, yeni düzeltme denenmedi:
  **İ-1** iade uyarısının daraltması (3383d9259) GERİ ALINDI: iadeden sonra başka alışını tam ödeyen tedarikçide uyarı kayboluyor, Tümünü Seç 360 alacağı gider yazıyordu (770 1.200 → 1.560). · **V-1** ayrılmamış vergi payının daraltması GERİ ALINDI: 2.5.4 ile devredilmiş, Devri Yenile yapılmamış dosyada her ay stopajlı kira ödeyen ofise Mart'tan sonra boş yere "Ödenecek Vergiyi Aşıyor" soruluyordu. `expense-payment.mjs` ve `tax.mjs` 8499a3f30 ile BİREBİR (o hâl iki tam test ve bir dar kontrol gördü); bedelleri (uyarı ilgisiz avansta da çıkabilir; "ayrılmadı" cümlesi kalabilir) BİLİNEN SINIR yazıldı. Yeni hücreler (20'nin "Başka"sı, vergi 7) daraltılmış kodda beklenen nedenle kırmızı, geri alınmışta yeşil.
  **E-1** Avukat rolü devredilmiş dosyada eski cümleyi görüyor (2.5.4'teki gibi, çürütücü de doğruladı): kod değişmedi, BİLİNEN SINIR + çıkış yolu ekranda denendi (şirket seçici → 2026 (Arşiv) → fatura "Ödendi 700"). · **BELGE** kilidi yeniden koymadan önce öbür ürünlerin fiyatı (yoksa 500 yerine 800 devreder) · borcu bitmiş kartta "kartı silin" → Kartı Kapat (silmek 100 tahsilatı Kasa'dan düşüyordu) · davalıkta çek (2.5.4'te de aynı; altı düzen, iki kod) · Gider Ödemesi'nden sonra bakiye de ayrışır · kılavuzda Gelir Tablosu'nda görünen öbür giderler. Commit 869a7c801 (dal claude/ajan-255-duzelt-ana); PDF 37 sayfa, metin 802 / 802, komşu testler 43 / 43.
  İki çürütücü ajan başlayamadı ("not in a git repository"): oturumun klasörü ana oturumun bir komutuyla proje dışına kaymıştı; programla ilgisi yok, bulguları ana oturum kendisi üretti. Kural: Workflow sürerken proje dışı komut alt kabukta.
  ŞİMDİ: tam test a15-utc (869a7c801) · `senaryo-kucuk-255` ve `senaryo-gider-odemesi-255` · son farkın dar kontrolü dk-inceleme-3 (iki göz; Workflow wf_56e65615-f20; dallar claude/ajan-255-dk-inceleme-3-*; yeniden BAŞLATILMAZ).
- BM-255-MODEL-SON ({T} UTC 25.12.2026): BÜTÜN MODELLER aef06d96a ile (869a7c801'den farkı yalnız yukarıdaki iki dosya; o iki dosya 8499a3f30'dakiyle aynı, model sayılarını etkileyen satır yok): cari 38.446 / 38.446 (412'si bilinen sınır) ve rastgele 4.609 / 4.609 · defter 187, tutar 3.559, muhasebe öz testi 516, e-Belge 114 + 27, maliyet 41.306, mobil yazma 56 — hepsi fark 0 · muhasebe (UTC, 335 senaryo): sınıflar dün geceki İstanbul koşusuyla satır satır aynı (21.759 aynı; bunun 19.571'i rapor satırı).
  DÜZELTME (BM-255-MUH-BITTI'deki yanlışım; ders 2 ve 62): "334 senaryonun TAMAMI, koşu hatası 0" doğru değildi. Senaryo 335; `rastgele-3` (817 işlem) modelin KENDİ iç denetimi durdurduğu için hiç karşılaştırılmamıştı. Modelin geçici kopyasında o denetim yalnız not düşecek biçimde koşuldu: 552 satır aynı, program hatası 0, 63 satır ölçülemez. Ayrıca sayım betiğim yalnız rapor satırlarını okuyordu: "son ana" satırlarında 8 sınıfsız fark var (dört rastgele senaryo, 153 ve 590), her biri aynı senaryonun yazılı stok sınırıyla kuruşu kuruşuna aynı; 9 olay 2.5.0'dan beri yazılı (programda tek adımlık bağ düzeltmesi ve tek başına gecikme zammı yok; S44 = A, S79 = A).
- 2.5.6 LİSTESİNE (dk-inceleme-2 ve model): iade uyarısı yalnız iadeden sonra başka borç kapatmış ödemeye de verilsin, ilgisiz avansa verilmesin (deneme: `dk2/`, J1–J4, İ1, İ2) · türsüz vergi devrinde stopaj payı ay sırasıyla (V1, V3a, V3b ikizle aynı; banka ödemeleri de) · devredilmiş dosya bilgisi fatura listesinin yanıtından gelsin (Avukat rolü; karttaki arşiv notu da) · not penceresinin ikinci çakışmasında kaydın adı · sonu boşlukla biten notun kendisiyle çakışması · Değersiz Alacak'ta pay okuması düşünce onay nedenini yazsın · geçen yılın belgesinde Ocak da mahsup edilmişse cümle iki ayı da söylesin · Dönem Kilidi yeniden konunca kart fiyatları o günkü fiyatla donuyor · test eksikleri (alışta büyüyen çek; kullanıcının kaldırdığı işaretle Kaydet; birden çok kopuk satır) · muhasebe modelinin `rastgele-3` denetimi (Açık Faturalar, devirli ↔ devirsiz) ve "son ana" satırlarının sınıfı.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n')
q='2.5.5-DEVAM/taslak/PR-METNI.md'; u=open(K+q,encoding='utf-8').read()
a="cari 43.055 denetim, muhasebe 334 senaryoda 19.571 satır (açıklanamayan fark 0)"; assert u.count(a)==1
u=u.replace(a,"cari 38.446 denetim ve 4.609 rastgele, muhasebe 335 senaryoda 22.300 satır aynı (program hatası 0; ölçülemeyen ve nedeni yazılı satırlar iş listesinde)")
open(K+q,'w',encoding='utf-8').write(u)
s='2.5.5-DEVAM/DURUM.md'
open(K+s,'w',encoding='utf-8').write(f"""# 2.5.5 — KALDIĞIM YER (ana oturum; {T} UTC 25.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` en alttaki D kayıtları (BM-255-SON-9, BM-255-MODEL-SON, "2.5.6 LİSTESİNE"). Son aday kapısının sırası: `SON-ADAY.md` (§4 bitti; §5 sürüyor).

## Kullanıcının süren sözü
- 24.12 20:55, AYNEN: "Ekran başında olmadığım sürede soruna 5 dk içinde cevap vermezsem baş mimar kararını, önerini uygula" (sınırlar: master, yayın, canlı servisler, müşteri / kimlik bilgisi, para kuralı ve fren sorusu HARİÇ). 05:49, AYNEN: "artık durma devam et, ajanlarıda başlat".
- Verilen tahmin (TSİ): yerel son testler ≈ 17.00 · GitHub gece yarısına doğru · paket 26 Aralık sabahı, onayıyla. Kayarsa hemen yazılır.
- SÖZ: devredilmiş BÜYÜK dosyayla devir → yedek → geri yükleme tatbikatının sonucu ayrıca yazılır (SON-ADAY §5 madde 15).
- YANIT BEKLEYEN (acele değil): S-255-38 (öneri A: 2.5.6'da) · ayrı güvenlik işinin canlıya alınacağı gün · iki yayın metnini GitHub'da yapıştırması (görev #130).

## AĞAÇLAR (`/root/destek-ortam/ana-yk/`)
- `duzelt-255` = son kod, dal claude/ajan-255-duzelt-ana, uç 869a7c801. `aday9-255` = ADAY (dal claude/ajan-255-aday-ana, uç hâlâ 8499a3f30): dk-inceleme-3 temizse `git merge --ff-only`, gönderilir.
- `model-255`, `dar-aef` (aef06d96a), `eski-8499`: karşılaştırma kopyaları; iş bitince `git worktree remove`. `para254-kapi` tam testin ağacı.

## Süren (arka plan)
1. Tam test a15-utc (869a7c801; `para254-tmp/kapi/a15-utc/ozet-a15-utc.txt`; ≈ 80 dk). Ardından aynı commit'in İstanbul koşusu (`tam-ist`, 21:00 UTC'yi geçmez).
2. `senaryo-kucuk-255`, `senaryo-gider-odemesi-255` tamamı (`ek-tmp/dk2/e2e/`).
3. dk-inceleme-3 (Workflow wf_56e65615-f20; dallar claude/ajan-255-dk-inceleme-3-<geri|belge>); yeniden BAŞLATILMAZ.

## Sırayla
1. dk-inceleme-3: yalnız yanlış cümle çıkarsa cümle düzelir (kılavuzsa PDF yeniden); kod DEĞİŞMEZ.
2. SON-ADAY §5: 172 ekran adımı (`255-kapi/ci-e2e.tsv`) + dış senaryolar · DOKUNMADAN KAYDET üçü · banka planlı e2e'leri · komşular (şema kapısı, geri yükleme) · gerçek veri ve zincirleme göç · yedek tatbikatı + devredilmiş büyük dosya · arıza · ekran yürüyüşü.
3. §6 GitHub (CI, UD, windows.yml ×2) → §7 PR ve paket (kullanıcı onayıyla).
""")
print('yazıldı',T)
