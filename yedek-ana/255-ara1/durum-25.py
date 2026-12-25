import os
T=os.environ['T']
open('/home/user/ofis---y-netimi/docs/devir/2.5.5-DEVAM/DURUM.md','w',encoding='utf-8').write(f"""# 2.5.5 — KALDIĞIM YER (ana oturum; {T} UTC 25.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` A tablosu ve en alttaki D kayıtları (BM-255-ADAY-1, -TAM-TEST-8, -HIZ, -S-ACILIS, -SON-1, -SON-2, S-255-40, S-255-41). Son aday kapısının sırası: `SON-ADAY.md` (§4'teyiz).

## Kullanıcının süren sözü
- 20:55, AYNEN: "Ekran başında olmadığım sürede soruna 5 dk içinde cevap vermezsem baş mimar kararını, önerini uygula" (sınırlar: master, yayın, canlı servisler, müşteri / kimlik bilgisi, para kuralı ve fren sorusu HARİÇ).
- 05:49, AYNEN: "artık durma devam et, ajanlarıda başlat". "Muhasebe modelinde 2.5.3'ten beri bilinen birkaç farkıda haller" → BİTTİ (BM-255-MUH-BITTI). S-255-39 = A → BİTTİ.
- YANIT BEKLEYEN: S-255-40 (fren sorusu: KDV Payı işareti; öneri A) · S-255-38 (öneri A: 2.5.6'da) · ayrı güvenlik işinin canlıya alınacağı gün · iki yayın metnini GitHub'da yapıştırması (görev #130).

## AĞAÇLAR (`/root/destek-ortam/ana-yk/`)
- `aday9-255` = BİRLEŞİK AĞAÇ, dal claude/ajan-255-aday-ana. Son inceleme bulgularının düzeltmeleri BURAYA giriyor (08d39d735 sonrası). İncelemeciler ayrı kopyada t255-aday'ı (0bd883e47) sınıyor.
- `son-eski` = 400441c28'in kopyası (git yok; docs/kanit silindi): yeni testlerin ESKİ KOD kırmızısı burada koşulur; iş bitince silinir.
- `yerel9` yalnız yerel (gönderilmez; incelemeciler bu ağacı okuyor, DOKUNULMAZ). `kahin-255` = modeller (bbff3edd9), birleşti.

## Süren
1. Son adayın altı incelemecisi (Workflow wdugnu0vd / wf_33407af4-60e; dallar claude/ajan-255-ms-255, -ux-255, -s10-para1, -s10-para2, -s10-ekran1, -s10-ekran2). Yeni YÜKSEK / ORTA taslağını `255-ara1/inceleme-bekcisi.sh` haber verir.
2. Bulguların düzeltmesi: V1 vergi · P1 planlı kredi · L1 liste önbelleği · K1 kapalı kart. Koşular `ana-yk/ek-tmp/son-tur/` (tek.sh birim, e2e.sh ekran; `*-eski.txt` / `*-yeni.txt`). KALAN: V1'in komşuları (360 / KDV / devir testleri, 77 dosya; yük yüzünden durduruldu), P1 ekranı, L1 ve K1'in iki kodda koşusu.

## Sırayla
1. İncelemeciler biter → kalan bulgular → TEK dar kontrol (400441c28 → yeni uç; yeni ajan) → birleşik tam test (İstanbul, 21:00 UTC'den önce).
2. SON-ADAY.md §5: iki saat dilimi, 172 ekran adımı (`yedek-ana/255-kapi/ci-e2e.tsv`; yeni adım yok, var olanlara hücre eklendi), DOKUNMADAN KAYDET üçü, gerçek veri, yedek tatbikatı, modeller (V1 devir açılışına dokunduğu için defter ve muhasebe modeli yeniden) → §6 GitHub → §7 paket (kullanıcı onayıyla).
""")
print('durum',T)
