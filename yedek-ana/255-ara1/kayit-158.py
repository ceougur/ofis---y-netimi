import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
def bir(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:90]); t=t.replace(a,b)
bir('SORULACAK (16:14 UTC 24.12.2026; FREN SORUSU, aynı konu; yanıt BEKLENİR, 5 dk yetkisi uygulanmaz):',
    f'SORULDU (16:15 UTC 24.12.2026, turun son iletisinde, iki eski karar yan yana söylenerek; YANITLANDI {T} UTC = **A** (D BM-255-SORU-YANIT-10); FREN SORUSU):')
bir('**S-255-32 SORULDU 16:02**' if '**S-255-32 SORULDU 16:02**' in t else 'S-255-32 = A (kullanıcı) BİRLEŞTİ','S-255-33 = A (kullanıcı; kilitten sonra fazlası alınmaz) YAZILIYOR · S-255-32 = A (kullanıcı) BİRLEŞTİ')
t+=f"""
- BM-255-SORU-YANIT-10 ({T} UTC 24.12.2026; KULLANICI KARARI, AYNEN: "Önerini uygula"): S-255-33 = **A** (FREN SORUSU yanıtlandı): davalık müşteride, Dönem Kilidi'nden SONRA yazılan ve seçilen faturanın kalanını aşan tahsilat 2.5.4'teki gibi alınmaz, "Tutarı 600,00 TL'ye indirin …" cümlesiyle yol gösterilir. S-255-7 = A bununla DARALDI: yalnız kilitten ÖNCE yazılmış kaydın kilitlenince bozulmaması kalır; "kilitli dönemde de kilitsizdeki gibi" artık yeni kayıt için GEÇERLİ DEĞİL. Uygulama (BAŞ MİMAR): yalnız KABUL ölçüsü 2.5.4'ün hesabını okur; yazılmış kaydın okunuşu (S-255-32) değişmez. İki kâhin: S-255-7'nin yeni kayıt yarısı 2.5.4'e döner (`kb-2` bitince girdisine tek ek; `kb-1`in kilitli tahsilat senaryoları buna göre).
  ÇELİŞKİ DENETİMİ: S-255-31 = A, S181 = B, S155 = A, S168 = B ile AYNI yönde; S-255-7 = A kullanıcı yanıtıyla daraldı (iki karar soruda yan yana gösterildi); S-T4-1-K = A (kilit açığı kadarını bağlar) değişmez.
- BM-255-FATURA-2-BITTI ({T} UTC 24.12.2026): `fatura-2` ajanı BİTTİ (dal claude/ajan-255-fatura-2, 7b1a1ac22; ileti `ana-yanit/fatura-2.md`): 53 / 53 iki saat diliminde, dar liste 707 / 707, mutant 8 / 8; program kodu birleştirdiğimden (409063015) beri DEĞİŞMEDİ. İŞ EMRİ EKSİK dört maddesi baş mimarca okundu, KABUL (arşiv bağı da okunur; iki kapalı kutu cümlesi; makbuz stopajsız). İKİ AÇIK UÇ: (1) aynı müşteride iki ayrı şüpheli kayıt ve farklı KDV oranı: pay yanlış faturadan sayılabiliyor (500 yerine 916,67) → `dk-son-4`ün raporuyla birlikte sorulacak (S-255-34, SORULACAK). (2) `senaryo-degersiz-iptal-m2t2-251`in 4. adımında iki ileti kırmızı, `t255-birlesim-4`te de öyle: nedeni ana oturumda aranır (2.5.4'te yeşildi).
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
