import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
def satir(bas, yeni):
    global t
    i=t.index('\n'+bas)+1; j=t.index('\n',i); t=t[:i]+yeni+t[j:]
satir('| kb-1, mb-1, kb-2, mb-2, ekler | ',"| kb-1, mb-1, kb-2, mb-2, ekler | cari ve muhasebe kâhini bakımı (kodu görmez) | AJANLARI BİTTİ: `kb-2` (6d722bb0c), `kb-3` (96011c850; öz test UTC 24.344 / 24.344), `mb-2` (35ce8e5a1). İkisi ayrı ağaçta birleşti: `ana-yk/kahin-255`, dal claude/ajan-255-kahin-ana (1c908a8d4) · cari ↔ program KOŞUYOR (altı parça + rastgele) | farkların listeye işlenmesi (`BILINEN.json`), İstanbul saati, mutasyon; muhasebe sürücüsü ve `test:kahin-defter` iki saat diliminde; sonra birleşik ağaca |")
t+=f"""

- BM-255-KB-3 ({T} UTC 24.12.2026): `kb-3` BİTTİ (96011c850; ileti `ana-yanit/kb-3.md`); bağımsızlık taraması temiz (üç vuruş: kapsam dışı bırakma satırı ve kendi 'açılmadı' beyanı). BAŞ MİMAR YANITLARI: "kartın kalanı" = silindiği andaki Kalan (kâhinin okuması doğru) · d62 A14 / A15 SUS kalır · k50-05 XA'nın sayıları programla AYNI çıktı.
- BM-255-KAHIN-SURUCU ({T} UTC): cari sürücüsü Gider Ödemesi adımlarını artık programa gönderiyor (1c908a8d4; `255-ara1/kos-go.py`); 2.5.2'den beri 'program özelliği yok' diye bekleyen 245 kayıt kapanıyor. gp01–gp04, gp06 modelle AYNI (kutu, düzeltme, silme, kilit, Karşılığını Yaz, cari değişimi). Kalan farklar ve SINIFI: (a) `hatirlatma` anahtarları — sürücü okumuyor (iç iş, SONRAKİ SÜRÜM; davranış gizli kabulde denendi) · (b) k49-08…-10 `mizan:120 / 600` — kâhin 'Yeni Borç' kartının 120 / 600 maddesini yazmıyor (kâhinin eksiği; program doğru) · (c) gp05, gp07 — şüpheli yalnız Müşteri'de, Gider Ödemesi yalnız Tedarikçi / Diğer'de: kurgu programda kurulamaz · (d) k51-05 → aşağıda. Rastgele tohumlar 4.609 / 4.609.
- BM-255-KART-GERI-YUKLE ({T} UTC; kâhinin bulgusu, ana oturum iki sürümde üretti, `255-ara1/kart-geri.mjs`): Mevcut Borç kartının bir kısmı KART SEÇMEDEN alınan parayla (ya da Alacak Yaz ile) kapanmışken kart yanlışlıkla silinirse Silinenler'den geri yüklenmiyor ("borç bu arada azaldı" diyor, oysa azalmadı): fatura 900, kart 900, cariden 300 → sil → geri yükle RET. 2.5.4'te de AYNI (2.0.23'ten beri; kartın KENDİ tahsilatına bakıyor). Borç ve Kasa doğru; çıkış yolu var (kalan borca yeni kart). → 2.5.5'te DÜZELTİLMEZ (önceden var; kural baştan ölçülmeli) → BİLİNEN SINIR + SONRAKİ SÜRÜME: ölçü, kartın silindiği andaki Kalan'ı olmalı.
- BM-255-TAM-TEST-3 ({T} UTC; a9-tam, fc70db6ae sürüyor): tek kırmızı `tyk-kapanis-250` S129 'NETLEŞME' hücresi, eski beklenti ('karar yok — bugünkü gibi') → S-254-KART-KALAN = B'ye göre güncellendi (177509ab7; 35 / 35).
- BM-255-KABUL-A9-3 ({T} UTC): beklentisi güncellenen beş set son ağaçta: go para 68 / 68, go ekran 30 / 30 (V2 hücresi yük altında betiğin yarışıydı; yavaş ağla zorla üretildi, bekleme düzeltildi), günlük 50 / 50 ve 33 / 33, fatura ekran 20 / 20.
- KULLANICI ({T} UTC, AYNEN: "Sıkıştırma hazırlığı yap ve sıkıştırma için bir an ver") → kaydedildi, gönderildi; KALDIĞIM YER `2.5.5-DEVAM/DURUM.md`.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
