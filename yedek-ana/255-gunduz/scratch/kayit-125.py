import os
T=os.environ['T']
R='/home/user/ofis---y-netimi/docs/devir/'
def oku(p): return open(R+p,encoding='utf-8').read()
def yaz(p,s): open(R+p,'w',encoding='utf-8').write(s)
def degis(s,a,b):
    assert s.count(a)==1,(s.count(a),a[:80]); return s.replace(a,b)
p='2.5.5-IS-LISTESI.md'; s=oku(p)
s=degis(s,"KOD ve TESTLER BİTTİ = eded8bbdf; ekran senaryosu ve iki saat dilimi koşuyor; sonra komşular, dar kontrol, birleşim) |",f"KOD ve TESTLER BİTTİ = eded8bbdf; iki saat diliminde 46 / 46, ekranda yalnız beklenen kırmızı G9-1) · BİRLEŞTİ (t255-fatura); yeni bağımsız göz `dk-gunluk-2` {T} UTC'den beri |")
s=degis(s,"→ ANA OTURUMDA düzeltildi = d62538ed3 (dal claude/ajan-255-kucuk-ana), koşuları sürüyor, dar kontrolü sırada |",f"→ ANA OTURUMDA düzeltildi = d62538ed3 (dal claude/ajan-255-kucuk-ana; ekran 112 / 112, birim 85 / 85); BİRLEŞTİ (t255-fatura), dar kontrolü `dk-gunluk-2`de ({T} UTC) |")
s=degis(s,"S-255-12 `fatura-1`in ilk adımı (§3.0, D BM-255-SIRA-KORUNUR) |",f"S-255-12 `fatura-1`in ilk adımı (§3.0, D BM-255-SIRA-KORUNUR) · **`fatura-1` AJANI ÇALIŞIYOR** ({T} UTC'den beri; taban t255-fatura = f3391ed58, dal claude/ajan-255-fatura-1); `fatura-2` ondan sonra |")
s=degis(s,"→ `para-2` §3.8; birleşimde `report-center.mjs` çakışması çözülecek |","→ `para-2` §3.8; BİRLEŞTİ (t255-fatura; çakışma yalnız içe aktarma satırlarıydı) |")
s=degis(s,"YÜKSEK / ORTA yok, 3 DÜŞÜK (eksik test); `gunluk`tan sonra birleşir (04:53 UTC 24.12) |","YÜKSEK / ORTA yok, 3 DÜŞÜK (eksik test); BİRLEŞTİ (t255-fatura) |")
s=degis(s,"KALAN: dolu diskin cümlesi, sürücü (Z7 (7)),","KALAN: release.yml'nin 'Testler' işi de bölünecek (Z6b; 2.5.4'te 234 dk sürdü, sınırımız 240), dolu diskin cümlesi, sürücü (Z7 (7)),")
s=s.rstrip('\n')+f'''

- BM-255-FATURA-BASLADI (BAŞ MİMAR KARARI, {T} UTC 24.12.2026; D BM-255-BIRLESIM'in uygulanışı): birleşim ağacı f3391ed58 = `t255-fatura` (gunluk + go + mali tablolar + küçük işler + önizleme; dar test 743 / 743) → `fatura-1` ajanı ondan başladı, `go` ve `para-1`in düzeltme turları beklenmedi. İş emri birleşik koda göre güncellendi; 'Finansman Gideri' türü Gider Ödemesi'nin listesine de girer. ÇELİŞKİ DENETİMİ: S-PG-1 = A ('faturadaki liste + Maaş ve Personel; Demirbaş, Banka Masrafları, POS Komisyonları yok') faturadaki listeye eklenen türü dışarıda bırakmıyor → uyumlu; D BM-255-BASLAMA'daki 'gunluk ve go-sunucu birleşince' şartı tuttu.

- BM-255-K1-COZUM (BAŞ MİMAR KARARI, {T} UTC 24.12.2026; `para-2` §3.9, H29–H33): bankadaki çek ikinci devri durdurmasın diye devrin YAZDIĞI değişmez, OKUYAN iki yer düzelir (arşiv budaması ve çekin yıl sonundaki durumu): çekin bankada oluşunu her zaman tahsile verme kaydı söyler. Neden: 2.5.4 ile Ocak 2027'de yapılacak devirler bu olayı zaten 'bankada' yazacak; yalnız yazan yer düzeltilseydi o dosyalar Ocak 2028'de yine dururdu. ÇELİŞKİ DENETİMİ: BM-D4A4-1 (2) = (a) (tahsile verme kaydı devrin gününe taşınır) aynen.

- BM-255-YAYIN-47 ({T} UTC 24.12.2026): 2.5.4'ün GitHub'daki yayın sonrası koşusu ("Sürüm yayımla" #47) YEŞİL bitti (05:44–09:48 UTC: testler, Windows kurulumu, yayım). Testler işi 234 dk sürdü; İŞ SÜRESİ SINIRI'ndaki 240'a 6 dk kaldı, 2.5.5 test ekliyor → release.yml'nin test işi de Z6'nın düzeniyle ikiye bölünür (hüküm ve test sayısı değişmez).
'''
yaz(p,s)
p='2.5.5-IS-LISTESI-KAYIT.md'; s=oku(p).rstrip('\n')
s+=f'''

- {T} UTC 24.12 — SIKIŞTIRMADAN SONRAKİ BELGE OKUMASI 09:59–10:02'de yapıldı (sayaç 0'landı); ortam: yük 3,4–5,8 / 4, bellek kullanılabilir 14 GB, disk 7,7 → 6,8 GB, dört eski kopya (2.5.1, 2.5.2 ×2, 2.5.3'ün son adayı) silinince 13 GB; kapsayıcı 05:37'den beri aynı. `gunluk-255` + `alis-fiyati-255` iki saat diliminde 46 / 46; ekran senaryosunda yalnız beklenen G9-1; komşular: devir-d3 172 / 172, d4c + 253 matris 158 / 158, d4a 287 / 287 (UTC). BİRLEŞİM: 339 + 404 = 743 / 743 (UTC).

- {T} UTC 24.12 — `senaryo-kucuk-255` İstanbul 112 / 112; UTC'de 111 + F4-5 kırmızı: deneme, tıklamadan önce de seçili olan ilk satırı okuyordu. 600 ms gecikme zorlanınca eski deneme kırmızı, düzeltilmişi yeşil (ad1dbef87; program değişmedi, ders 20 ve 39). Resimler okundu: iki sekmede geçen numarada Kayda Git yok, tek sekmedekinde var; 'Not değişmedi' bildirimi; POS Geçişini Onaylama kutusu 'kaldırıldı' rozetiyle görünüyor.
'''
yaz(p,s)
print('tamam')
