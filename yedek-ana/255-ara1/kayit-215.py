import os
K='/home/user/ofis---y-netimi/'; T=os.environ['T']
p='docs/devir/2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
def bir(m,a,b):
    assert m.count(a)==1,(m.count(a),a[:90]); return m.replace(a,b)
t=bir(t,"| canlıya alma günü SORULDU; o gün onayla |","| CANLIDA (25.12.2026 06:36–06:40 UTC, kullanıcı onayıyla); program parçası 2.5.5'in son adayında; kalan yalnız paneldeki isteğe bağlı ayar (kullanıcı) |")
t+=f"""
- BM-255-KAPI-CANLI ({T} UTC 25.12.2026): AYRI GÜVENLİK İŞİ CANLIYA ALINDI. KULLANICI (≈ 06:31 UTC, AYNEN: "… canlıya yalnız sizin söyleyeceğiniz gün- bunu yayınlayalım hazırsa"). Sıra: yalnız okuyan denetim (canlı = kaynak, geri dönüş dosyası canlının aynısı) → lisans servisi → yönetim ekranı (ceougur/destekofis#39, 249229ea3) → mobil kapı. Her adımdan sonra canlıdan okundu: parmak izleri, yetkiler, dosyalar ve kod beklenenle birebir; adresler yanıt veriyor. Eksik kalan sınama kapatıldı: 2.1.0, 2.4.0, 2.4.5, 2.4.9, 2.5.1, 2.5.3 ve 2.5.4'ün gerçek lisans kodu, önceki ve yeni servisle yan yana — geçerli müşterinin hiçbir adımı değişmiyor. Site testleri 78 / 78. Geri dönüş yolları ve ayrıntı yalnız özel notta. Son 24 saatte doğrulama yapan 8 kurulum var; yayından sonraki ilk gerçek doğrulamalar ayrıca okunacak.
  KAYNAK: site ana dalda; mobil kapının kaynağı b3072f060 (dal claude/ajan-255-duzelt-ana). SON ADAY artık yerelde 869a7c801 + b3072f060 + program parçası; tam test a16-utc bununla koşuyor (a15-utc 10. dakikada, bu yüzden durduruldu). Program parçası GitHub'a 2.5.5'in koduyla birlikte, yerel kapı temiz bitince gider.
  KULLANICI SORDU (≈ 06:41 UTC, AYNEN: "siteye girdiğimde neyi farklı göreceğim bu işlemden sonra? bende denetleyim") → yanıtlandı: görünen tek fark Operatör Merkezi › e-Belge Kullanımı.
- BM-255-DK3-GERI ({T} UTC): son farkın birinci gözü BİTTİ (`dk-inceleme-3-geri`): YÜKSEK / ORTA yok; geri alma bayt bayt doğru, üç hücre ekranda ve API'de geçti (80 denetim). Bir DÜŞÜK: Vergi Ödemesi sınırının cümlesi, bu yılın stopajının KDV satırında görünebileceğini de söylemeli → cümle ikinci göz bitince düzelir.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n')
c='CLAUDE.md'; u=open(K+c,encoding='utf-8').read()
u=bir(u,"Artık sırası gelen iki ayrı iş: kapı düzeltmeleri (onaylı) ve eski kayıtlardaki müşteri bilgisi (yazma adımı o gün ayrıca onay).","Kapı düzeltmeleri CANLIDA (25.12.2026, kullanıcı onayıyla); kalan ayrı iş: eski kayıtlardaki müşteri bilgisi (yazma adımı o gün ayrıca onay).")
open(K+c,'w',encoding='utf-8').write(u)
s='docs/devir/2.5.5-DEVAM/DURUM.md'; d=open(K+s,encoding='utf-8').read()
d=bir(d," · ayrı güvenlik işinin canlıya alınacağı gün"," · Cloudflare panelinde istek sınırı (isteğe bağlı, kullanıcı yapar)")
d=bir(d,"- `duzelt-255` = son kod, dal claude/ajan-255-duzelt-ana, uç 869a7c801.","- `aday-son` = SON ADAY (yalnız YEREL, 285c4bd35 = 869a7c801 + mobil kapı b3072f060 + program parçası; program parçası 2.5.5 GitHub'a giderken gönderilir). `duzelt-255` = dal claude/ajan-255-duzelt-ana, uç b3072f060.")
d=bir(d,"1. Tam test a15-utc (869a7c801; `para254-tmp/kapi/a15-utc/ozet-a15-utc.txt`; ≈ 80 dk).","1. Tam test a16-utc (285c4bd35; `para254-tmp/kapi/a16-utc/ozet-a16-utc.txt`; 06:33 UTC'de başladı, ≈ 80 dk).")
d=bir(d,"2. `senaryo-kucuk-255`, `senaryo-gider-odemesi-255` tamamı (`ek-tmp/dk2/e2e/`).","2. Yedek tatbikatı, 2.5.5 devri yolu (`ek-tmp/tatbikat/a255.txt`; betik ana yedekte `255-ara1/tatbikat/`); sonra 2.5.4 devri yolu (`kos.sh a254 <duzelt-255> <v254-agac>`). `senaryo-kucuk-255` 188 / 188 ve `senaryo-gider-odemesi-255` 123 / 123 BİTTİ.")
open(K+s,'w',encoding='utf-8').write(d)
print('yazıldı',T)
