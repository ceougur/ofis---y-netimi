import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
def bir(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:90]); t=t.replace(a,b)
bir('S-255-33 = A (kullanıcı; kilitten sonra fazlası alınmaz) YAZILIYOR','S-255-33 = A (kullanıcı; kilitten sonra fazlası alınmaz) YAZILDI (f1c49b805, dal claude/ajan-255-s33-ana; birleşmedi)')
bir("S-255-32'nin iki bağımsız gözü (`dk-o5-a`, `dk-o5-b`) ÇALIŞIYOR","S-255-32 ve S-255-33'ün iki bağımsız gözü (`dk-s33-a`, `dk-s33-b`) ÇALIŞIYOR")
t+=f"""
- BM-255-KILITLIYKEN-FAZLASI ({T} UTC 24.12.2026): S-255-33 = A YAZILDI (4cd8fc6d6, f1c49b805; dal claude/ajan-255-s33-ana, tabanı `t255-birlesim-7`). KURAL TEK YERDE: kesintiyi yapan kilit, bağ kurulurken zaten yürürlükteyse (bağın yazım anı ↔ kilit izi; devrin kilidi dahil) kesinti şüpheliden düşmez → nakit, çek, POS, havale ve düzeltme kendiliğinden 2.5.4'teki gibi reddedilir; tahsilat formunun kabul ölçüsü de aynı. Kilitten önce yazılmış kayıt dokunulmadan kaydedilir, silinip geri yüklenir, büyütülemez. EK DÜZELTME: düzeltme reddinde önerilen tutar kaydın önceki tutarını sayar (2.5.4'te "Tutarı 0,00 TL'ye indirin" yazabiliyordu). KANIT: on iki sıra (`o5.mjs`), devir (`s5.mjs`), yeni hücreler 12 / 12, önceki kodda beklenen nedenle kırmızı; komşular İstanbul 209 (iki eski beklenti P24 / P25 karara göre değişti), UTC koşusu `s33-k1` sürüyor; üreteç 120 müşteri, bozulan 0. `dk-o5-a` / `dk-o5-b` DURDURULDU (kod kararla değişti), yerine `dk-s33-a` / `dk-s33-b` temiz bağlamla başladı (iş akışı wf_67496182-582, görev w217k7ciw; metin e082ce347).
  KALAN BİLİNEN SINIR: kilitten önce yazılmış böyle bir tahsilattan sonra 31 Aralık ile birlikte Ocak da kilitlenirse 2026 devri durur (2.5.4'te de durur; yol denendi: kilit 31 Aralık'a alınınca devir tamam). Kök neden: yeni yıl kopyasında 31 Aralık kilidinin izi yok, kesinti hesaplanmıyor. Sürüm belgesinde yazılı → SONRAKİ SÜRÜME.
- BM-255-M2T2 ({T} UTC): `fatura-2`nin gördüğü iki ekran kırmızısı (`senaryo-degersiz-iptal-m2t2-251`, 4. adım) güncel birleşik kodda YOK: 41 / 41. `t255-birlesim-4`teki neden, S-255-31 = A ile geri alınan cümleydi.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
